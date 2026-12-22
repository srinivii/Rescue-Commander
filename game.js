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
  columns: 12,
  rows: 8,
  width: 960,
  height: 640,
};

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
  context.clearRect(0, 0, map.width, map.height);
  context.strokeStyle = "rgba(172, 194, 179, 0.13)";
  context.lineWidth = 1;
  context.beginPath();

  for (let column = 0; column <= map.columns; column += 1) {
    const x = (column * map.width) / map.columns;
    context.moveTo(x, 0);
    context.lineTo(x, map.height);
  }

  for (let row = 0; row <= map.rows; row += 1) {
    const y = (row * map.height) / map.rows;
    context.moveTo(0, y);
    context.lineTo(map.width, y);
  }

  context.stroke();
}

const resizeObserver = new ResizeObserver(drawMap);
resizeObserver.observe(canvas);
drawMap();
