const snowToggle = document.querySelector("#snow-toggle");
const snowCanvas = document.createElement("canvas");
const snowContext = snowCanvas.getContext("2d");
let snowflakes = [];
let snowAnimationFrame = 0;
let snowWidth = 0;
let snowHeight = 0;
let snowPixelRatio = 1;

if (!snowContext) {
  throw new Error("Не удалось создать canvas-контекст для эффекта снега.");
}

snowCanvas.className = "snow-canvas";
snowCanvas.setAttribute("aria-hidden", "true");
snowCanvas.hidden = true;
document.body.append(snowCanvas);

function createSnowflake(startAnywhere) {
  return {
    x: Math.random() * snowWidth,
    y: startAnywhere ? Math.random() * snowHeight : -4,
    radius: 0.7 + Math.random() * 1.5,
    fallSpeed: 0.45 + Math.random() * 1.05,
    drift: (Math.random() - 0.5) * 0.35,
    phase: Math.random() * Math.PI * 2,
    opacity: 0.35 + Math.random() * 0.5
  };
}

function resizeSnowCanvas() {
  snowWidth = window.innerWidth;
  snowHeight = window.innerHeight;
  snowPixelRatio = Math.min(window.devicePixelRatio || 1, 2);
  snowCanvas.width = Math.round(snowWidth * snowPixelRatio);
  snowCanvas.height = Math.round(snowHeight * snowPixelRatio);
  snowContext.setTransform(snowPixelRatio, 0, 0, snowPixelRatio, 0, 0);

  if (!snowCanvas.hidden) {
    const flakeCount = Math.min(140, Math.max(40, Math.round((snowWidth * snowHeight) / 16000)));
    snowflakes = Array.from({ length: flakeCount }, () => createSnowflake(true));
  }
}

function animateSnow() {
  snowContext.clearRect(0, 0, snowWidth, snowHeight);
  snowContext.fillStyle = "#fff";

  snowflakes.forEach((flake, index) => {
    flake.phase += 0.012;
    flake.x += flake.drift + Math.sin(flake.phase) * 0.18;
    flake.y += flake.fallSpeed;

    if (flake.y > snowHeight + flake.radius) {
      snowflakes[index] = createSnowflake(false);
      return;
    }
    if (flake.x < -flake.radius) {
      flake.x = snowWidth + flake.radius;
    } else if (flake.x > snowWidth + flake.radius) {
      flake.x = -flake.radius;
    }

    snowContext.globalAlpha = flake.opacity;
    snowContext.beginPath();
    snowContext.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2);
    snowContext.fill();
  });

  snowContext.globalAlpha = 1;
  snowAnimationFrame = window.requestAnimationFrame(animateSnow);
}

function setSnowEnabled(enabled) {
  snowToggle.setAttribute("aria-pressed", String(enabled));
  snowToggle.setAttribute("aria-label", enabled ? "Выключить снег" : "Включить снег");
  snowToggle.title = enabled ? "Выключить снег" : "Включить снег";

  if (enabled) {
    snowCanvas.hidden = false;
    resizeSnowCanvas();
    snowAnimationFrame = window.requestAnimationFrame(animateSnow);
    return;
  }

  window.cancelAnimationFrame(snowAnimationFrame);
  snowAnimationFrame = 0;
  snowflakes = [];
  snowContext.clearRect(0, 0, snowWidth, snowHeight);
  snowCanvas.hidden = true;
}

snowToggle.addEventListener("click", () => {
  const enabled = snowToggle.getAttribute("aria-pressed") !== "true";
  setSnowEnabled(enabled);
});

window.addEventListener("resize", resizeSnowCanvas);
