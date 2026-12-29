const canvas = document.getElementById("snowCanvas");
const ctx = canvas.getContext("2d");

const FLAKE_COUNT = 60;
const BASE_PATH = "./snowflake/";
const FILE_NAMES = Array.from({ length: 8 }, (_, i) => `${BASE_PATH}snow_${i + 1}.png`);

const MAX_SNOW_RATIO = 0.2;
const ACCUMULATE_HOURS = 1.0;
const ACCUMULATE_DURATION_MS = ACCUMULATE_HOURS * 60 * 60 * 1000;
const STORAGE_KEY = "snow_start_time_ms";

let images = [];
let flakes = [];
let snowHeight = 0;
let startTimeMs = null;

function loadImages(srcs) {
  const promises = srcs.map((src) => new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  }));

  return Promise.all(promises).then((results) => results.filter(Boolean));
}

function resizeCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}

function createFlake(randomY = false) {
  const img = images[Math.floor(Math.random() * images.length)];
  const size = 10 + Math.random() * 15;
  return {
    img,
    x: Math.random() * canvas.width,
    y: randomY ? Math.random() * canvas.height : -size,
    vx: (Math.random() - 0.5) * 0.8,
    vy: 1 + Math.random() * 2,
    size,
    angle: Math.random() * Math.PI * 2,
    vAngle: (Math.random() - 0.5) * 0.04,
  };
}

function updateAndDrawFlake(flake) {
  flake.x += flake.vx;
  flake.y += flake.vy;
  flake.angle += flake.vAngle;

  const groundY = canvas.height - snowHeight;
  if (flake.y + flake.size >= groundY) {
    Object.assign(flake, createFlake(false));
    return;
  }

  ctx.save();
  ctx.translate(flake.x + flake.size / 2, flake.y + flake.size / 2);
  ctx.rotate(flake.angle);
  ctx.drawImage(flake.img, -flake.size / 2, -flake.size / 2, flake.size, flake.size);
  ctx.restore();
}

function drawGround() {
  if (snowHeight <= 0) return;
  ctx.fillStyle = "rgba(255, 255, 255, 0.9)";
  ctx.fillRect(0, canvas.height - snowHeight, canvas.width, snowHeight);
}

function initStartTime() {
  const saved = Number(localStorage.getItem(STORAGE_KEY));
  if (Number.isFinite(saved) && saved > 0) {
    startTimeMs = saved;
    return;
  }
  startTimeMs = Date.now();
  localStorage.setItem(STORAGE_KEY, String(startTimeMs));
}

function step() {
  const elapsed = Math.max(0, Date.now() - startTimeMs);
  const progress = Math.min(1, elapsed / ACCUMULATE_DURATION_MS);
  snowHeight = canvas.height * MAX_SNOW_RATIO * progress;

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  for (const flake of flakes) {
    updateAndDrawFlake(flake);
  }
  drawGround();

  requestAnimationFrame(step);
}

(async () => {
  resizeCanvas();
  window.addEventListener("resize", resizeCanvas);

  initStartTime();
  images = await loadImages(FILE_NAMES);
  if (images.length === 0) return;

  flakes = Array.from({ length: FLAKE_COUNT }, () => createFlake(true));
  requestAnimationFrame(step);
})();