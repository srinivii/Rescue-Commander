"use strict";

const canvas = document.querySelector("#game-canvas");

if (!(canvas instanceof HTMLCanvasElement)) {
  throw new Error("The tactical map canvas could not be found.");
}

const context = canvas.getContext("2d");

if (!context) {
  throw new Error("A 2D canvas context is not available in this browser.");
}

const map = {
  columns: 15,
  rows: 10,
  width: 1200,
  height: 800,
};
const unitRadius = 18;
const unitCollisionDistance = unitRadius * 2;
const emergencyZoneRadius = 54;
const arrivalRadius = 46;
const unitSpeed = 150;

const incidents = [
  {
    id: "eastbank-flood",
    x: 690,
    y: 330,
    color: "#ff766c",
    label: "FLOOD RESCUE",
    detail: "P1 · EASTBANK 04",
    icon: "!",
    title: "Eastbank Flood Rescue",
    category: "FLOOD RESPONSE",
    code: "NR-2048",
    priority: "P1",
    severity: "CRITICAL",
    summary: "Flash flooding reported across the east bank. Rescue teams are coordinating evacuations.",
    report: "Flash flooding is moving across the east bank. Rescue requests are active near Mill Road.",
    location: "Eastbank & Mill Road",
    grid: "North River District · Grid 04-NR",
    peopleAtRisk: "24",
    openRequests: "06",
    requiredTeamTypes: ["DISASTER", "MEDICAL"],
    suitableTeamTypes: ["DISASTER", "MEDICAL"],
    conditionLabel: "WATER LEVEL",
    conditionValue: "RISING",
    requirements: ["Swift-water rescue", "Evacuation boat", "Medical support"],
  },
  {
    id: "riverside-distress",
    x: 175,
    y: 410,
    color: "#f19a64",
    label: "WATER RESCUE",
    detail: "P2 · RIVERSIDE 02",
    icon: "!",
    title: "Riverside Distress Call",
    category: "WATER RESCUE",
    code: "NR-2051",
    priority: "P2",
    severity: "HIGH",
    summary: "Two people are stranded near the westbank river access. A rescue unit is required.",
    report: "Two people are cut off by fast-moving water at the riverside access.",
    location: "Westbank River Access",
    grid: "North River District · Grid 03-NW",
    peopleAtRisk: "02",
    openRequests: "01",
    requiredTeamTypes: ["DISASTER"],
    suitableTeamTypes: ["DISASTER", "MEDICAL"],
    conditionLabel: "RIVER LEVEL",
    conditionValue: "HIGH",
    requirements: ["Swift-water team", "Life jackets", "Two-person pickup"],
  },
  {
    id: "mill-road-fire",
    x: 1020,
    y: 365,
    color: "#ff766c",
    label: "FIRE ALERT",
    detail: "P1 · MILL ROAD 03",
    icon: "F",
    title: "Mill Road Structure Fire",
    category: "STRUCTURE FIRE",
    code: "NR-2054",
    priority: "P1",
    severity: "CRITICAL",
    summary: "A fire is spreading through the warehouse district. Nearby blocks need a safety check.",
    report: "Structure fire reported in the Mill Road warehouse block. Search teams are needed on scene.",
    location: "Mill Road Warehouse Block",
    grid: "North River District · Grid 05-ER",
    peopleAtRisk: "08",
    openRequests: "03",
    requiredTeamTypes: ["FIRE", "MEDICAL"],
    suitableTeamTypes: ["FIRE", "MEDICAL", "SEARCH"],
    conditionLabel: "FIRE STATUS",
    conditionValue: "ACTIVE",
    requirements: ["Fire crew", "Thermal search", "Medical standby"],
  },
  {
    id: "south-clinic-evacuation",
    x: 650,
    y: 125,
    color: "#f19a64",
    label: "MEDICAL",
    detail: "P2 · SOUTH CLINIC",
    icon: "+",
    title: "South Clinic Evacuation",
    category: "MEDICAL EVACUATION",
    code: "NR-2060",
    priority: "P2",
    severity: "HIGH",
    summary: "Flooding has delayed a clinic transfer. Patients need urgent assisted transport.",
    report: "Patients at the south clinic need assisted evacuation as access routes flood.",
    location: "South Clinic, Southbank",
    grid: "Southbank District · Grid 06-SE",
    peopleAtRisk: "06",
    openRequests: "02",
    requiredTeamTypes: ["MEDICAL"],
    suitableTeamTypes: ["MEDICAL", "DISASTER"],
    conditionLabel: "ACCESS",
    conditionValue: "FLOODED",
    requirements: ["Ambulance", "Medical team", "Priority transport"],
  },
  {
    id: "north-access-collapse",
    x: 150,
    y: 190,
    color: "#f4bd63",
    label: "ROAD BLOCKED",
    detail: "P3 · NORTH ACCESS",
    icon: "X",
    title: "North Access Road Collapse",
    category: "ROAD COLLAPSE",
    code: "NR-2063",
    priority: "P3",
    severity: "MODERATE",
    summary: "A road collapse has cut off the north access route. No injuries are confirmed.",
    report: "North Access is blocked by a partial road collapse. Check for trapped occupants and clear a route.",
    location: "North Access & Ridge Road",
    grid: "North River District · Grid 02-N",
    peopleAtRisk: "05",
    openRequests: "01",
    requiredTeamTypes: ["DISASTER"],
    suitableTeamTypes: ["DISASTER", "FIRE", "SEARCH"],
    conditionLabel: "ROAD STATUS",
    conditionValue: "BLOCKED",
    requirements: ["Heavy rescue", "Debris clearance", "Route survey"],
  },
];

const rescueZones = [
  { x: 340, y: 250, radiusX: 92, radiusY: 72, color: "#f4bd63", label: "STAGING ZONE" },
  { x: 1000, y: 150, radiusX: 90, radiusY: 68, color: "#65c8bd", label: "SAFE ZONE" },
];

const units = [
  {
    id: "medical-team",
    name: "Medical Team",
    teamType: "MEDICAL",
    specialty: "Medical response",
    capabilities: ["Triage", "Stabilization", "Medical transport"],
    availability: "AVAILABLE",
    dispatchable: true,
    x: 430,
    y: 130,
    color: "#65c8bd",
    label: "MEDICAL",
    icon: "M",
  },
  {
    id: "fire-rescue-team",
    name: "Fire Rescue Team",
    teamType: "FIRE",
    specialty: "Fire rescue",
    capabilities: ["Fire suppression", "Extrication", "Hazard control"],
    availability: "STAGED",
    dispatchable: true,
    x: 500,
    y: 425,
    color: "#ff766c",
    label: "FIRE RESCUE",
    icon: "F",
  },
  {
    id: "disaster-response-team",
    name: "Disaster Response Team",
    teamType: "DISASTER",
    specialty: "Disaster response",
    capabilities: ["Debris clearance", "Route restoration", "Emergency logistics"],
    availability: "ON CALL",
    dispatchable: true,
    x: 600,
    y: 470,
    color: "#f4bd63",
    label: "DISASTER RESPONSE",
    icon: "D",
  },
  {
    id: "search-rescue-team",
    name: "Search & Rescue Team",
    teamType: "SEARCH",
    specialty: "Search & rescue",
    capabilities: ["Thermal search", "Technical rescue", "Missing-person tracking"],
    availability: "DEPLOYED",
    dispatchable: false,
    x: 900,
    y: 490,
    color: "#80aef2",
    label: "SEARCH & RESCUE",
    icon: "S",
  },
];

let selectedIncidentId = incidents[0].id;
let selectedUnitId = null;
let draggedUnit = null;
let movementFrame = null;
let previousMovementTime = 0;

function clampUnitPosition(unit, x, y) {
  unit.x = Math.max(unitRadius, Math.min(map.width - unitRadius, x));
  unit.y = Math.max(unitRadius, Math.min(map.height - unitRadius, y));
}

function resolveUnitCollision(unit) {
  units.forEach((other) => {
    if (other === unit) {
      return;
    }

    let deltaX = unit.x - other.x;
    let deltaY = unit.y - other.y;
    let distance = Math.hypot(deltaX, deltaY);
    if (distance >= unitCollisionDistance) {
      return;
    }

    if (distance === 0) {
      const angle = (units.indexOf(unit) / units.length) * Math.PI * 2;
      deltaX = Math.cos(angle);
      deltaY = Math.sin(angle);
      distance = 1;
    }

    const overlap = unitCollisionDistance - distance;
    clampUnitPosition(
      unit,
      unit.x + (deltaX / distance) * overlap,
      unit.y + (deltaY / distance) * overlap,
    );
  });
}

function getMapPoint(clientX, clientY) {
  const bounds = canvas.getBoundingClientRect();
  if (!bounds.width || !bounds.height) {
    return null;
  }
  return {
    x: ((clientX - bounds.left) / bounds.width) * map.width,
    y: ((clientY - bounds.top) / bounds.height) * map.height,
  };
}

function findUnitAt(x, y) {
  return [...units].reverse().find((unit) => Math.hypot(unit.x - x, unit.y - y) <= unitRadius + 8) || null;
}

function findIncidentInEmergencyZone(x, y) {
  return incidents.find((incident) => {
    const horizontalDistance = (incident.x - x) / emergencyZoneRadius;
    const verticalDistance = (incident.y - y) / (emergencyZoneRadius * 0.72);
    return horizontalDistance ** 2 + verticalDistance ** 2 <= 1;
  }) || null;
}

function getUnitDestination(unit, incident) {
  const unitIndex = units.indexOf(unit);
  const angle = (unitIndex / units.length) * Math.PI * 2;
  return {
    x: Math.max(unitRadius, Math.min(map.width - unitRadius, incident.x + Math.cos(angle) * 34)),
    y: Math.max(unitRadius, Math.min(map.height - unitRadius, incident.y + Math.sin(angle) * 34)),
  };
}

function startUnitMovement() {
  if (movementFrame !== null) {
    return;
  }
  previousMovementTime = 0;
  movementFrame = window.requestAnimationFrame(updateUnitMovement);
}

function updateUnitMovement(timestamp) {
  const elapsed = previousMovementTime ? Math.min((timestamp - previousMovementTime) / 1000, 0.05) : 0;
  previousMovementTime = timestamp;
  let moving = false;
  let arrivedUnit = null;

  units.forEach((unit) => {
    if (!unit.assignedIncidentId || unit === draggedUnit) {
      return;
    }

    const incident = incidents.find((item) => item.id === unit.assignedIncidentId);
    if (!incident) {
      throw new Error(`Unit "${unit.id}" references an unknown incident.`);
    }
    if (unit.onScene) {
      return;
    }

    if (Math.hypot(unit.x - incident.x, unit.y - incident.y) <= arrivalRadius) {
      unit.onScene = true;
      arrivedUnit = unit;
      return;
    }

    const destination = getUnitDestination(unit, incident);
    const deltaX = destination.x - unit.x;
    const deltaY = destination.y - unit.y;
    const distance = Math.hypot(deltaX, deltaY);
    const step = unitSpeed * elapsed;
    if (distance <= step || distance <= 2) {
      clampUnitPosition(unit, destination.x, destination.y);
      resolveUnitCollision(unit);
      if (Math.hypot(unit.x - incident.x, unit.y - incident.y) <= arrivalRadius) {
        unit.onScene = true;
        arrivedUnit = unit;
      } else {
        moving = true;
      }
      return;
    }

    clampUnitPosition(
      unit,
      unit.x + (deltaX / distance) * step,
      unit.y + (deltaY / distance) * step,
    );
    resolveUnitCollision(unit);
    moving = true;
  });

  drawMap();
  if (arrivedUnit) {
    const incident = getIncident(arrivedUnit.assignedIncidentId);
    assignmentFeedback = `${arrivedUnit.name} arrived in the ${incident.title} emergency zone.`;
    renderDashboard();
  }

  if (moving) {
    movementFrame = window.requestAnimationFrame(updateUnitMovement);
  } else {
    movementFrame = null;
    previousMovementTime = 0;
  }
}

function drawRoad(points, width) {
  context.beginPath();
  context.moveTo(points[0][0], points[0][1]);
  points.slice(1).forEach(([x, y]) => context.lineTo(x, y));
  context.lineJoin = "round";
  context.lineCap = "round";
  context.strokeStyle = "rgba(12, 27, 33, 0.76)";
  context.lineWidth = width + 8;
  context.stroke();
  context.strokeStyle = "rgba(172, 190, 169, 0.34)";
  context.lineWidth = width;
  context.stroke();
  context.strokeStyle = "rgba(212, 217, 186, 0.18)";
  context.lineWidth = 2;
  context.setLineDash([12, 14]);
  context.stroke();
  context.setLineDash([]);
}

function drawRoute(points, color, lineWidth = 3) {
  context.beginPath();
  context.moveTo(points[0][0], points[0][1]);
  points.slice(1).forEach(([x, y]) => context.lineTo(x, y));
  context.lineJoin = "round";
  context.lineCap = "round";
  context.strokeStyle = "rgba(12, 27, 33, 0.72)";
  context.lineWidth = lineWidth + 8;
  context.stroke();
  context.setLineDash([10, 10]);
  context.strokeStyle = color;
  context.lineWidth = lineWidth;
  context.stroke();
  context.setLineDash([]);
}

function drawRescueZone({ x, y, radiusX, radiusY, color, label }) {
  const uiScale = Math.max(1, Math.min(2.4, 840 / canvas.getBoundingClientRect().width));

  context.save();
  context.beginPath();
  context.ellipse(x, y, radiusX, radiusY, 0, 0, Math.PI * 2);
  context.fillStyle = `${color}12`;
  context.fill();
  context.setLineDash([10, 8]);
  context.strokeStyle = `${color}a8`;
  context.lineWidth = 2;
  context.stroke();
  context.setLineDash([]);

  context.font = `700 ${9 * uiScale}px ui-monospace, monospace`;
  const labelWidth = context.measureText(label).width + 16 * uiScale;
  const labelX = x - labelWidth / 2;
  const labelY = y + radiusY + 9 * uiScale;
  context.fillStyle = "rgba(13, 26, 32, 0.86)";
  context.beginPath();
  context.roundRect(labelX, labelY, labelWidth, 18 * uiScale, 4 * uiScale);
  context.fill();
  context.fillStyle = color;
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText(label, x, labelY + 9 * uiScale);
  context.restore();
}

function drawMarker({ x, y, color, label, detail, icon, selected = false }) {
  const uiScale = Math.max(1, Math.min(2.4, 840 / canvas.getBoundingClientRect().width));

  if (selected) {
    context.beginPath();
    context.arc(x, y, 31 * uiScale, 0, Math.PI * 2);
    context.setLineDash([6 * uiScale, 5 * uiScale]);
    context.strokeStyle = color;
    context.lineWidth = 2 * uiScale;
    context.stroke();
    context.setLineDash([]);
  }

  context.save();
  context.shadowColor = color;
  context.shadowBlur = 22 * uiScale;
  context.beginPath();
  context.arc(x, y, 22 * uiScale, 0, Math.PI * 2);
  context.fillStyle = `${color}30`;
  context.fill();
  context.restore();

  context.beginPath();
  context.arc(x, y, 13 * uiScale, 0, Math.PI * 2);
  context.fillStyle = color;
  context.fill();
  context.lineWidth = 3 * uiScale;
  context.strokeStyle = "rgba(238, 246, 238, 0.9)";
  context.stroke();
  context.fillStyle = "#102027";
  context.font = `700 ${12 * uiScale}px ui-sans-serif, system-ui, sans-serif`;
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText(icon, x, y + 0.5);

  const labelY = y - 37 * uiScale;
  context.font = `700 ${12 * uiScale}px ui-sans-serif, system-ui, sans-serif`;
  const labelWidth = Math.max(context.measureText(label).width, context.measureText(detail).width) + 22 * uiScale;
  context.fillStyle = "rgba(13, 26, 32, 0.92)";
  context.beginPath();
  context.roundRect(x - labelWidth / 2, labelY - 21 * uiScale, labelWidth, 36 * uiScale, 6 * uiScale);
  context.fill();
  context.strokeStyle = "rgba(199, 215, 200, 0.18)";
  context.lineWidth = uiScale;
  context.stroke();
  context.textAlign = "left";
  context.textBaseline = "alphabetic";
  context.fillStyle = color;
  context.font = `700 ${10 * uiScale}px ui-monospace, monospace`;
  context.fillText(label, x - labelWidth / 2 + 10 * uiScale, labelY - 7 * uiScale);
  context.fillStyle = "#d2ded7";
  context.font = `500 ${10 * uiScale}px ui-sans-serif, system-ui, sans-serif`;
  context.fillText(detail, x - labelWidth / 2 + 10 * uiScale, labelY + 7 * uiScale);
}

function drawMap() {
  const bounds = canvas.getBoundingClientRect();
  const pixelRatio = window.devicePixelRatio || 1;
  const pixelWidth = Math.round(bounds.width * pixelRatio);
  const pixelHeight = Math.round(bounds.height * pixelRatio);

  if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
    canvas.width = pixelWidth;
    canvas.height = pixelHeight;
  }

  context.setTransform(
    canvas.width / map.width,
    0,
    0,
    canvas.height / map.height,
    0,
    0,
  );
  context.fillStyle = "#1c3439";
  context.fillRect(0, 0, map.width, map.height);

  const terrain = context.createLinearGradient(0, 0, map.width, map.height);
  terrain.addColorStop(0, "rgba(74, 105, 78, 0.17)");
  terrain.addColorStop(0.52, "rgba(35, 67, 63, 0.08)");
  terrain.addColorStop(1, "rgba(104, 116, 72, 0.15)");
  context.fillStyle = terrain;
  context.fillRect(0, 0, map.width, map.height);

  context.strokeStyle = "rgba(165, 195, 164, 0.07)";
  context.lineWidth = 1;
  for (let index = 0; index <= map.columns; index += 1) {
    const x = (index * map.width) / map.columns;
    context.beginPath();
    context.moveTo(x, 0);
    context.lineTo(x, map.height);
    context.stroke();
  }
  for (let index = 0; index <= map.rows; index += 1) {
    const y = (index * map.height) / map.rows;
    context.beginPath();
    context.moveTo(0, y);
    context.lineTo(map.width, y);
    context.stroke();
  }

  context.fillStyle = "rgba(123, 154, 117, 0.07)";
  [
    [120, 110, 150, 70],
    [1080, 610, 190, 110],
    [520, 80, 125, 45],
    [430, 680, 180, 90],
    [1100, 250, 110, 60],
  ].forEach(([x, y, radiusX, radiusY]) => {
    context.beginPath();
    context.ellipse(x, y, radiusX, radiusY, -0.3, 0, Math.PI * 2);
    context.fill();
  });

  context.fillStyle = "rgba(67, 130, 143, 0.48)";
  context.beginPath();
  context.moveTo(0, 505);
  context.bezierCurveTo(170, 465, 250, 505, 390, 490);
  context.bezierCurveTo(535, 475, 550, 540, 665, 565);
  context.bezierCurveTo(790, 594, 835, 680, 930, 800);
  context.lineTo(760, 800);
  context.bezierCurveTo(690, 710, 650, 655, 555, 628);
  context.bezierCurveTo(420, 588, 390, 555, 300, 555);
  context.bezierCurveTo(180, 550, 100, 588, 0, 580);
  context.closePath();
  context.fill();
  context.strokeStyle = "rgba(117, 183, 184, 0.31)";
  context.lineWidth = 3;
  context.stroke();

  const blocks = [
    [520, 110, 78, 38], [630, 104, 62, 44], [920, 100, 76, 43],
    [1035, 116, 84, 36], [545, 185, 90, 38], [670, 177, 69, 49],
    [860, 197, 92, 40], [1000, 192, 88, 52], [520, 250, 70, 40],
    [900, 278, 80, 34], [1030, 290, 92, 42], [115, 205, 86, 38],
    [120, 285, 96, 42], [475, 370, 72, 35], [335, 420, 84, 40],
    [960, 450, 88, 43], [1080, 490, 65, 36], [90, 390, 78, 39],
  ];
  blocks.forEach(([x, y, width, height], index) => {
    context.fillStyle = index % 3 === 0 ? "rgba(168, 164, 124, 0.12)" : "rgba(167, 183, 146, 0.09)";
    context.fillRect(x, y, width, height);
    context.strokeStyle = "rgba(190, 204, 169, 0.12)";
    context.lineWidth = 1;
    context.strokeRect(x, y, width, height);
    context.fillStyle = "rgba(205, 199, 157, 0.16)";
    context.fillRect(x + 8, y + 7, Math.max(12, width * 0.42), 2);
    context.fillRect(x + 8, y + 14, Math.max(10, width * 0.25), 2);
  });

  [
    [[[-30, 145], [220, 174], [470, 160], [720, 207], [960, 170], [1230, 218]], 16],
    [[[-25, 365], [230, 346], [470, 377], [720, 350], [960, 393], [1230, 365]], 13],
    [[[270, -25], [302, 180], [335, 350], [288, 520], [350, 825]], 13],
    [[[815, -25], [790, 170], [830, 350], [775, 535], [820, 825]], 16],
    [[[430, 225], [540, 250], [620, 310], [730, 327], [840, 315]], 8],
    [[[960, 410], [890, 500], [850, 620], [790, 805]], 9],
  ].forEach(([points, width]) => drawRoad(points, width));

  context.fillStyle = "rgba(223, 91, 77, 0.13)";
  context.strokeStyle = "rgba(242, 119, 96, 0.82)";
  context.lineWidth = 2;
  context.setLineDash([9, 8]);
  context.beginPath();
  context.moveTo(625, 270);
  context.lineTo(780, 248);
  context.lineTo(895, 315);
  context.lineTo(855, 425);
  context.lineTo(700, 448);
  context.lineTo(620, 365);
  context.closePath();
  context.fill();
  context.stroke();
  context.fillStyle = "rgba(241, 134, 89, 0.12)";
  context.strokeStyle = "rgba(241, 154, 100, 0.78)";
  context.beginPath();
  context.moveTo(930, 285);
  context.lineTo(1067, 270);
  context.lineTo(1120, 345);
  context.lineTo(1083, 425);
  context.lineTo(958, 431);
  context.lineTo(914, 363);
  context.closePath();
  context.fill();
  context.stroke();
  context.setLineDash([]);

  drawRoute([[340, 250], [465, 278], [560, 298], [675, 322]], "#f4c56f");

  context.font = "600 11px ui-monospace, monospace";
  context.fillStyle = "rgba(193, 212, 189, 0.48)";
  context.fillText("MILL ROAD", 400, 333);
  context.fillText("EASTBANK AVE", 840, 236);
  context.fillText("WAREHOUSE DISTRICT", 930, 500);
  context.fillStyle = "rgba(161, 206, 204, 0.7)";
  context.save();
  context.translate(205, 535);
  context.rotate(-0.08);
  context.fillText("NORTH RIVER", 0, 0);
  context.restore();

  rescueZones.forEach(drawRescueZone);
  incidents.forEach((incident) => {
    context.beginPath();
    context.ellipse(incident.x, incident.y, emergencyZoneRadius, emergencyZoneRadius * 0.72, 0, 0, Math.PI * 2);
    context.fillStyle = `${incident.color}08`;
    context.fill();
    context.setLineDash([6, 8]);
    context.strokeStyle = `${incident.color}${incident.id === selectedIncidentId ? "aa" : "55"}`;
    context.lineWidth = incident.id === selectedIncidentId ? 2 : 1;
    context.stroke();
    context.setLineDash([]);
  });
  drawMarker({ x: 340, y: 250, color: "#f4bd63", label: "COMMAND", detail: "FIELD HQ", icon: "C" });
  drawMarker({ x: 1000, y: 150, color: "#65c8bd", label: "MEDICAL", detail: "SAFE SHELTER", icon: "+" });
  units.forEach((unit) => {
    const assignedIncident = incidents.find((incident) => incident.id === unit.assignedIncidentId);
    if (unit.assignedIncidentId && !assignedIncident) {
      throw new Error(`Unit "${unit.id}" references an unknown incident.`);
    }

    if (assignedIncident) {
      drawRoute([[unit.x, unit.y], [assignedIncident.x, assignedIncident.y]], unit.color, 2);
    }

    drawMarker({
      x: unit.x,
      y: unit.y,
      color: unit.color,
      label: unit.label,
      detail: unit.onScene ? "ON SCENE" : assignedIncident ? `TO ${assignedIncident.code}` : unit.availability,
      icon: unit.icon,
      selected: unit.id === selectedUnitId,
    });
  });
  incidents.forEach((incident) => {
    drawMarker({ ...incident, selected: incident.id === selectedIncidentId });
  });

  context.strokeStyle = "rgba(219, 232, 209, 0.42)";
  context.lineWidth = 1;
  context.strokeRect(12, 12, map.width - 24, map.height - 24);
}

const resizeObserver = new ResizeObserver(drawMap);
resizeObserver.observe(canvas);

let assignmentFeedback = "Start with priority 01, then assign an available team with a suitable match.";

function getIncident(incidentId) {
  const incident = incidents.find((item) => item.id === incidentId);
  if (!incident) {
    throw new Error(`Incident "${incidentId}" does not exist.`);
  }
  return incident;
}

function getPriorityQueue() {
  const priorityOrder = { P1: 0, P2: 1, P3: 2 };
  return [...incidents].sort((first, second) =>
    priorityOrder[first.priority] - priorityOrder[second.priority]
    || Number(second.peopleAtRisk) - Number(first.peopleAtRisk)
    || Number(second.openRequests) - Number(first.openRequests),
  );
}

function isUnitSuitable(unit, incident) {
  return incident.suitableTeamTypes.includes(unit.teamType);
}

function setText(selector, text) {
  const element = document.querySelector(selector);
  if (!(element instanceof HTMLElement)) {
    throw new Error(`The required interface element "${selector}" could not be found.`);
  }
  element.textContent = text;
}

function renderDashboard() {
  const selectedIncident = getIncident(selectedIncidentId);
  const priorityQueue = getPriorityQueue();
  const selectedRank = priorityQueue.findIndex((incident) => incident.id === selectedIncident.id) + 1;
  setText("#incident-total", `${String(incidents.length).padStart(2, "0")} ACTIVE LOCATIONS`);
  setText("#incident-category", selectedIncident.category);
  setText("#incident-title", selectedIncident.title);
  setText("#incident-summary", selectedIncident.summary);
  setText("#incident-severity", selectedIncident.severity);
  setText("#incident-code", selectedIncident.code);
  setText("#incident-priority", selectedIncident.priority);
  setText("#priority-rank", `PRIORITY ${String(selectedRank).padStart(2, "0")} / ${String(priorityQueue.length).padStart(2, "0")}`);
  setText("#incident-report", selectedIncident.report);
  setText("#incident-location", selectedIncident.location);
  setText("#incident-grid", selectedIncident.grid);
  setText("#people-at-risk", selectedIncident.peopleAtRisk);
  setText("#requests-open", selectedIncident.openRequests);
  setText("#condition-label", selectedIncident.conditionLabel);
  setText("#condition-value", selectedIncident.conditionValue);

  const requirementList = document.querySelector("#incident-requirements");
  if (!(requirementList instanceof HTMLElement)) {
    throw new Error("The incident requirements list is missing from the command panel.");
  }
  requirementList.replaceChildren(...selectedIncident.requirements.map((requirement) => {
    const chip = document.createElement("span");
    chip.className = "requirement-chip";
    chip.textContent = requirement;
    return chip;
  }));
  setText("#requirement-count", `${selectedIncident.requirements.length} REQUIRED`);

  const incidentPicker = document.querySelector(".incident-picker");
  if (!(incidentPicker instanceof HTMLElement)) {
    throw new Error("The incident priority queue is missing from the command panel.");
  }
  const optionsByIncident = new Map(
    Array.from(incidentPicker.querySelectorAll(".incident-option")).map((option) => {
      if (!(option instanceof HTMLButtonElement)) {
        throw new Error("An incident selector must be a button.");
      }
      return [option.dataset.incidentId, option];
    }),
  );
  priorityQueue.forEach((incident, index) => {
    const option = optionsByIncident.get(incident.id);
    if (!option) {
      throw new Error(`The priority queue selector for "${incident.id}" is missing.`);
    }

    const rank = option.querySelector(".option-rank");
    if (!(rank instanceof HTMLElement)) {
      throw new Error(`The priority rank for "${incident.id}" is missing.`);
    }
    rank.textContent = String(index + 1).padStart(2, "0");
    option.dataset.priorityRank = String(index + 1);
    incidentPicker.append(option);
  });

  const priorityCard = document.querySelector(".incident-priority");
  const locationIcon = document.querySelector(".location-icon");
  const priorityPill = document.querySelector("#incident-priority");
  if (!(priorityCard instanceof HTMLElement) || !(locationIcon instanceof HTMLElement) || !(priorityPill instanceof HTMLElement)) {
    throw new Error("Incident priority elements are missing from the command panel.");
  }
  priorityCard.dataset.severity = selectedIncident.severity;
  locationIcon.dataset.severity = selectedIncident.severity;
  priorityPill.dataset.severity = selectedIncident.severity;

  document.querySelectorAll(".incident-option").forEach((option) => {
    if (!(option instanceof HTMLButtonElement)) {
      throw new Error("An incident selector must be a button.");
    }

    const incident = getIncident(option.dataset.incidentId);
    const assignedCount = units.filter((unit) => unit.assignedIncidentId === incident.id).length;
    const count = option.querySelector(`[data-incident-count="${incident.id}"]`);
    const priority = option.querySelector(".option-code b");
    if (!(count instanceof HTMLElement)) {
      throw new Error(`The assignment count for "${incident.id}" is missing.`);
    }
    if (!(priority instanceof HTMLElement)) {
      throw new Error(`The priority indicator for "${incident.id}" is missing.`);
    }

    option.classList.toggle("is-selected", incident.id === selectedIncident.id);
    option.dataset.severity = incident.severity;
    option.setAttribute("aria-pressed", String(incident.id === selectedIncident.id));
    option.setAttribute(
      "aria-label",
      `Priority ${option.dataset.priorityRank}, ${incident.priority} ${incident.severity}: ${incident.title}, ${incident.peopleAtRisk} people at risk, ${assignedCount} teams assigned`,
    );
    count.textContent = `${assignedCount} ${assignedCount === 1 ? "UNIT" : "UNITS"}`;
    priority.textContent = incident.priority;
  });

  const requiredTeamMatch = selectedIncident.requiredTeamTypes.map((teamType) => {
    const unit = units.find((item) => item.teamType === teamType);
    if (!unit) {
      throw new Error(`No response team exists for required team type "${teamType}".`);
    }
    const assignedIncident = unit.assignedIncidentId ? getIncident(unit.assignedIncidentId) : null;
    const assignedHere = assignedIncident?.id === selectedIncident.id;
    const status = assignedHere
      ? "IN POSITION"
      : assignedIncident
        ? "OTHER CALL"
        : unit.dispatchable
          ? "AVAILABLE"
          : "UNAVAILABLE";
    return { unit, assignedHere, assignedIncident, status };
  });
  const coveredTeamTypes = requiredTeamMatch.filter((match) => match.assignedHere).length;
  const matchList = document.querySelector("#incident-team-match");
  if (!(matchList instanceof HTMLElement)) {
    throw new Error("The required team coverage list is missing from the command panel.");
  }
  matchList.replaceChildren(...requiredTeamMatch.map(({ unit, assignedHere, status }) => {
    const chip = document.createElement("span");
    chip.className = `team-match-chip${assignedHere ? " is-covered" : ""}`;
    chip.textContent = `${unit.name} · ${status}`;
    return chip;
  }));
  setText("#response-plan-status", `${coveredTeamTypes} / ${requiredTeamMatch.length} COVERED`);

  units.forEach((unit) => {
    const button = document.querySelector(`[data-unit-id="${unit.id}"]`);
    if (!(button instanceof HTMLButtonElement)) {
      throw new Error(`The response team button for "${unit.id}" is missing.`);
    }

    const assignedIncident = unit.assignedIncidentId ? getIncident(unit.assignedIncidentId) : null;
    const assignedHere = assignedIncident?.id === selectedIncident.id;
    const details = button.querySelector(".team-details small");
    const state = button.querySelector(".team-state");
    const fit = button.querySelector(".team-fit");
    if (!(details instanceof HTMLElement) || !(state instanceof HTMLElement) || !(fit instanceof HTMLElement)) {
      throw new Error(`The response team details for "${unit.id}" are incomplete.`);
    }

    const suitable = isUnitSuitable(unit, selectedIncident);
    const required = selectedIncident.requiredTeamTypes.includes(unit.teamType);
    details.textContent = assignedIncident
      ? `${unit.capabilities.slice(0, 2).join(" · ")} · ${assignedIncident.title}`
      : unit.capabilities.join(" · ");
    fit.textContent = suitable ? (required ? "REQUIRED MATCH" : "SUITABLE") : "NOT A MATCH";
    fit.className = `team-fit ${suitable ? (required ? "is-required" : "is-suitable") : "is-mismatch"}`;
    state.textContent = assignedHere
      ? unit.onScene ? "ON SCENE" : "EN ROUTE"
      : assignedIncident
        ? "OTHER CALL"
        : unit.availability;
    state.className = "team-state";
    if (assignedHere) {
      state.classList.add("state-ready");
    } else if (assignedIncident) {
      state.classList.add("state-unavailable");
    } else if (unit.availability === "AVAILABLE") {
      state.classList.add("state-ready");
    } else if (unit.availability === "STAGED") {
      state.classList.add("state-enroute");
    } else if (unit.availability === "ON CALL") {
      state.classList.add("state-limited");
    } else {
      state.classList.add("state-deployed");
    }
    button.classList.toggle("is-assigned", assignedHere);
    button.classList.toggle("is-unavailable", !unit.dispatchable && !assignedIncident);
    button.classList.toggle("is-mismatch", !suitable && !assignedHere);
    button.disabled = !assignedHere && (
      !suitable
      || (!unit.dispatchable && !assignedIncident)
    );
    button.setAttribute("aria-pressed", String(assignedHere));
    button.setAttribute(
      "aria-label",
      assignedHere
        ? `${unit.name}, assigned to ${selectedIncident.title}. Click to unassign.`
        : !suitable
          ? `${unit.name} is not suitable for ${selectedIncident.title}. Suitable team types: ${selectedIncident.suitableTeamTypes.join(", ")}.`
          : assignedIncident
          ? `${unit.name}, assigned to ${assignedIncident.title}. Click to reassign to ${selectedIncident.title}.`
          : unit.dispatchable
            ? `${unit.name}, ${unit.availability.toLowerCase()} and suitable for ${selectedIncident.title}. Capabilities: ${unit.capabilities.join(", ")}. Click to assign.`
            : `${unit.name}, currently deployed and unavailable. Capabilities: ${unit.capabilities.join(", ")}.`,
    );
  });

  const availableCount = units.filter((unit) => unit.dispatchable && !unit.assignedIncidentId).length;
  setText("#team-total", `${availableCount} DISPATCHABLE / ${units.length}`);
  setText("#assignment-feedback", assignmentFeedback);

  setText(
    "#action-title",
    coveredTeamTypes === requiredTeamMatch.length
      ? "Required teams in position"
      : selectedRank === 1
        ? "Respond to highest priority"
        : `Prioritize incident ${String(selectedRank).padStart(2, "0")}`,
  );
  setText(
    "#action-copy",
    coveredTeamTypes === requiredTeamMatch.length
      ? `${selectedIncident.title} has all required team types assigned.`
      : `${coveredTeamTypes} of ${requiredTeamMatch.length} required team types covered at this ${selectedIncident.priority} incident. Dispatch a suitable team.`,
  );
}

function selectIncident(incidentId) {
  const incident = getIncident(incidentId);
  selectedIncidentId = incident.id;
  const rank = getPriorityQueue().findIndex((item) => item.id === incident.id) + 1;
  assignmentFeedback = `Priority ${String(rank).padStart(2, "0")} · ${incident.priority} · ${incident.title}. Cover higher-priority calls first and check team matches.`;
  renderDashboard();
  drawMap();
}

function findIncidentAt(clientX, clientY) {
  const point = getMapPoint(clientX, clientY);
  if (!point) {
    return null;
  }

  let closestIncident = null;
  let closestDistance = 48;
  incidents.forEach((incident) => {
    const distance = Math.hypot(point.x - incident.x, point.y - incident.y);
    if (distance < closestDistance) {
      closestIncident = incident;
      closestDistance = distance;
    }
  });
  return closestIncident;
}

function assignUnit(unitId) {
  const unit = units.find((item) => item.id === unitId);
  if (!unit) {
    throw new Error(`Response team "${unitId}" does not exist.`);
  }

  const selectedIncident = getIncident(selectedIncidentId);
  if (!isUnitSuitable(unit, selectedIncident)) {
    assignmentFeedback = `${unit.name} is not a suitable match for ${selectedIncident.title}.`;
    renderDashboard();
    return;
  }
  if (!unit.dispatchable && !unit.assignedIncidentId) {
    assignmentFeedback = `${unit.name} is currently deployed and unavailable for reassignment.`;
    renderDashboard();
    drawMap();
    return;
  }

  if (unit.assignedIncidentId === selectedIncident.id) {
    unit.assignedIncidentId = null;
    unit.onScene = false;
    assignmentFeedback = `${unit.name} removed from ${selectedIncident.title}.`;
  } else {
    const previousIncident = unit.assignedIncidentId ? getIncident(unit.assignedIncidentId) : null;
    unit.onScene = false;
    unit.assignedIncidentId = selectedIncident.id;
    assignmentFeedback = previousIncident
      ? `${unit.name} reassigned from ${previousIncident.title} to ${selectedIncident.title}.`
      : `${unit.name} assigned to ${selectedIncident.title}.`;
  }

  renderDashboard();
  drawMap();
  if (unit.assignedIncidentId) {
    startUnitMovement();
  }
}

document.querySelectorAll(".incident-option").forEach((button) => {
  button.addEventListener("click", () => selectIncident(button.dataset.incidentId));
});

document.querySelectorAll(".team-row[data-unit-id]").forEach((button) => {
  button.addEventListener("click", () => assignUnit(button.dataset.unitId));
});

canvas.addEventListener("pointerdown", (event) => {
  const point = getMapPoint(event.clientX, event.clientY);
  if (!point) {
    return;
  }

  const unit = findUnitAt(point.x, point.y);
  if (unit) {
    selectedUnitId = unit.id;
    draggedUnit = { unit, startX: unit.x, startY: unit.y, pointerId: event.pointerId, moved: false };
    canvas.setPointerCapture(event.pointerId);
    canvas.style.cursor = "grabbing";
    renderDashboard();
    drawMap();
    return;
  }

  const incident = findIncidentAt(event.clientX, event.clientY);
  if (incident) {
    selectIncident(incident.id);
  } else {
    selectedUnitId = null;
    drawMap();
  }
});

canvas.addEventListener("pointermove", (event) => {
  if (draggedUnit?.pointerId === event.pointerId) {
    const point = getMapPoint(event.clientX, event.clientY);
    if (!point) {
      return;
    }
    if (Math.hypot(draggedUnit.unit.x - point.x, draggedUnit.unit.y - point.y) > 3) {
      draggedUnit.moved = true;
      draggedUnit.unit.onScene = false;
    }
    clampUnitPosition(draggedUnit.unit, point.x, point.y);
    resolveUnitCollision(draggedUnit.unit);
    drawMap();
    return;
  }

  const point = getMapPoint(event.clientX, event.clientY);
  if (!point) {
    return;
  }
  canvas.style.cursor = findUnitAt(point.x, point.y)
    ? "grab"
    : findIncidentAt(event.clientX, event.clientY)
      ? "pointer"
      : "crosshair";
});

function finishUnitDrag(event) {
  if (!draggedUnit || draggedUnit.pointerId !== event.pointerId) {
    return;
  }

  const { unit, startX, startY, moved } = draggedUnit;
  if (event.type === "pointercancel") {
    draggedUnit = null;
    clampUnitPosition(unit, startX, startY);
    resolveUnitCollision(unit);
    canvas.style.cursor = "crosshair";
    drawMap();
    if (unit.assignedIncidentId && !unit.onScene) {
      startUnitMovement();
    }
    return;
  }

  draggedUnit = null;
  canvas.style.cursor = "crosshair";

  if (!moved) {
    drawMap();
    return;
  }

  const incident = findIncidentInEmergencyZone(unit.x, unit.y);
  if (incident) {
    selectedIncidentId = incident.id;
    if (isUnitSuitable(unit, incident) && (unit.dispatchable || unit.assignedIncidentId)) {
      if (unit.assignedIncidentId !== incident.id) {
        const previousIncident = unit.assignedIncidentId ? getIncident(unit.assignedIncidentId) : null;
        unit.assignedIncidentId = incident.id;
        unit.onScene = false;
        assignmentFeedback = previousIncident
          ? `${unit.name} reassigned from ${previousIncident.title} to ${incident.title}.`
          : `${unit.name} deployed to ${incident.title}.`;
      } else {
        unit.onScene = true;
        assignmentFeedback = `${unit.name} is in the ${incident.title} emergency zone.`;
      }
      if (Math.hypot(unit.x - incident.x, unit.y - incident.y) <= arrivalRadius) {
        unit.onScene = true;
      }
      renderDashboard();
      drawMap();
      if (!unit.onScene) {
        startUnitMovement();
      }
    } else {
      clampUnitPosition(unit, startX, startY);
      resolveUnitCollision(unit);
      assignmentFeedback = !isUnitSuitable(unit, incident)
        ? `${unit.name} is not suitable for ${incident.title}. Move it to a compatible emergency zone.`
        : `${unit.name} is currently unavailable.`;
      renderDashboard();
      drawMap();
    }
    return;
  }

  if (!unit.assignedIncidentId) {
    assignmentFeedback = `${unit.name} repositioned. Drop it in a compatible emergency zone to dispatch.`;
  } else {
    unit.onScene = false;
    startUnitMovement();
  }
  drawMap();
}

canvas.addEventListener("pointerup", finishUnitDrag);
canvas.addEventListener("pointercancel", finishUnitDrag);

canvas.addEventListener("keydown", (event) => {
  const direction = ["ArrowRight", "ArrowDown"].includes(event.key) ? 1 : -1;
  if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key)) {
    return;
  }

  event.preventDefault();
  const currentIndex = incidents.findIndex((incident) => incident.id === selectedIncidentId);
  const nextIndex = (currentIndex + direction + incidents.length) % incidents.length;
  selectIncident(incidents[nextIndex].id);
});

renderDashboard();
drawMap();

const appScreens = Array.from(document.querySelectorAll(".app-screen"));
let activeScreen = appScreens.find((screen) => screen.classList.contains("is-active"));

if (!activeScreen) {
  throw new Error("The application needs an active screen to start.");
}

appScreens.forEach((screen) => {
  const isActive = screen === activeScreen;
  screen.inert = !isActive;
  screen.setAttribute("aria-hidden", String(!isActive));
});

function navigateTo(screenId) {
  const nextScreen = document.getElementById(screenId);

  if (!(nextScreen instanceof HTMLElement) || !nextScreen.classList.contains("app-screen")) {
    throw new Error(`The requested screen "${screenId}" does not exist.`);
  }

  if (nextScreen === activeScreen) {
    return;
  }

  activeScreen.classList.remove("is-active");
  activeScreen.inert = true;
  activeScreen.setAttribute("aria-hidden", "true");

  nextScreen.inert = false;
  nextScreen.setAttribute("aria-hidden", "false");
  nextScreen.classList.add("is-active");
  activeScreen = nextScreen;

  const heading = activeScreen.querySelector("h1");
  if (heading) {
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
  }
}

document.querySelectorAll("[data-screen]").forEach((button) => {
  button.addEventListener("click", () => navigateTo(button.dataset.screen));
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && activeScreen.id !== "menu-screen") {
    navigateTo("menu-screen");
  }
});
