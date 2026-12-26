const select = (selector, root = document) => root.querySelector(selector);
const selectAll = (selector, root = document) => Array.from(root.querySelectorAll(selector));
const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");

const progress = select(".progress span");
const navLinks = selectAll(".rail a");
const chapters = navLinks.map((link) => document.getElementById(link.hash.slice(1)));
const rail = select(".rail");
let pageUpdateQueued = false;
let activeChapter;

function updatePage() {
  pageUpdateQueued = false;
  const scrollable = document.documentElement.scrollHeight - window.innerHeight;
  progress.style.transform = "scaleX(" + (scrollable > 0 ? Math.max(0, Math.min(1, window.scrollY / scrollable)) : 0) + ")";
  const threshold = rail.offsetHeight + Math.min(120, window.innerHeight * .18);
  const nextChapter = chapters.findLastIndex((chapter) => chapter.getBoundingClientRect().top <= threshold);
  if (nextChapter === activeChapter) return;

  activeChapter = Math.max(0, nextChapter);
  navLinks.forEach((link, index) => {
    link.classList.toggle("active", index === activeChapter);
    if (index === activeChapter) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  });
}

function queuePageUpdate() {
  if (pageUpdateQueued) return;
  pageUpdateQueued = true;
  requestAnimationFrame(updatePage);
}

window.addEventListener("scroll", queuePageUpdate, { passive: true });
window.addEventListener("resize", queuePageUpdate);
updatePage();

if ("IntersectionObserver" in window && !motionPreference.matches) {
  const revealObserver = new IntersectionObserver((entries, observer) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add("visible");
      observer.unobserve(entry.target);
    }
  }, { threshold: .05, rootMargin: "0px 0px -5% 0px" });
  document.documentElement.classList.add("motion-ready");
  selectAll(".reveal, .divider").forEach((element) => revealObserver.observe(element));
}

function setPressed(buttons, activeIndex) {
  buttons.forEach((button, index) => {
    button.classList.toggle("active", index === activeIndex);
    button.setAttribute("aria-pressed", String(index === activeIndex));
  });
}

const captions = [
  "Browsing creates the first behavioural signal.",
  "A like marks interest and feeds preference data into the system.",
  "Watch time suggests attention depth and possible trend strength.",
  "Purchase behaviour confirms demand and helps prioritize similar products.",
  "The system recommends related products to keep the cycle moving.",
  "Successful signals can inform testing, production, and scaling decisions."
];
const stepButtons = selectAll(".step-buttons button");
const nodes = selectAll(".native-loop .node");
const stepCaption = select(".step-caption");
setPressed(stepButtons, 0);
stepButtons.forEach((button, index) => button.addEventListener("click", () => {
  setPressed(stepButtons, index);
  nodes.forEach((node, nodeIndex) => node.classList.toggle("active", nodeIndex === index));
  stepCaption.textContent = captions[index];
}));

const gallery = select("#haulGallery");
function moveGallery(direction) {
  gallery.scrollBy({
    left: gallery.clientWidth * .85 * direction,
    behavior: motionPreference.matches ? "auto" : "smooth"
  });
}
select("#nextGallery").addEventListener("click", () => moveGallery(1));
select("#prevGallery").addEventListener("click", () => moveGallery(-1));

const routeCaptions = [
  "Stage 1: small-batch production responds to detected demand.",
  "Stage 2: export hubs consolidate goods and prepare cross-border movement.",
  "Stage 3: freight corridors move inventory through air or ocean networks.",
  "Stage 4: regional distribution and last-mile delivery complete the journey."
];
const routeOffsets = [760, 520, 260, 0];
const routeButtons = selectAll(".route-steps button");
const routePath = select(".route-path");
const routePoints = selectAll(".route-point");
const routeCaption = select(".route-caption");
function setRoute(index) {
  setPressed(routeButtons, index);
  routePath.style.strokeDashoffset = routeOffsets[index];
  routePoints.forEach((point, pointIndex) => point.classList.toggle("active", pointIndex <= index));
  routeCaption.textContent = routeCaptions[index];
}
routeButtons.forEach((button, index) => button.addEventListener("click", () => setRoute(index)));
setRoute(0);

const compareRange = select("#compareRange");
const compareMask = select(".compare-box .mask");
compareRange.addEventListener("input", () => {
  compareMask.style.width = (100 - Number(compareRange.value)) + "%";
});

selectAll("[data-modal]").forEach((button) => {
  button.addEventListener("click", () => document.getElementById(button.dataset.modal).showModal());
});
selectAll("dialog .close").forEach((button) => {
  button.addEventListener("click", () => button.closest("dialog").close());
});
selectAll("dialog").forEach((dialog) => dialog.addEventListener("click", (event) => {
  if (event.target === dialog) dialog.close();
}));

const garment = select("[data-garment]");
const model = select("model-viewer", garment);
const poster = select(".garment-poster", garment);
const canvas = select(".garment-turntable", garment);
const orbitLabel = select("[data-orbit-label]", garment);
const controls = select("[data-garment-controls]", garment);
const angleInput = select("#garment-angle", garment);
const angleOutput = select("[data-garment-angle]", garment);
const spinButton = select("[data-garment-spin]", garment);
const caption = select("[data-viewer-error]", garment);
const frameCount = 72;
const atlasColumns = 9;
const step = 360 / frameCount;
let viewMode = "pending";
let viewAngle = Number(angleInput.value);
let spinFrame = 0;
let lastSpinTime = null;
let lastRenderedFrame = -1;
let fallbackStarted = false;
let loadTimer;
let atlas;
let ctx;
let drag;

function displayAngle(degrees) {
  angleInput.value = degrees;
  angleOutput.value = degrees + "°";
}

function syncModelAngle() {
  if (viewMode !== "model" || spinFrame) return;
  let degrees = (Math.round(model.getCameraOrbit().theta * 180 / Math.PI) % 360 + 360) % 360;
  if (degrees === 0 && angleInput.value === "360") degrees = 360;
  viewAngle = degrees;
  displayAngle(degrees);
}

function drawTurntable(degrees) {
  const frame = Math.round(degrees / step) % frameCount;
  if (frame === lastRenderedFrame) return;
  lastRenderedFrame = frame;
  const width = canvas.width;
  const height = canvas.height;
  const x = (frame % atlasColumns) * width;
  const y = Math.floor(frame / atlasColumns) * height;
  ctx.clearRect(0, 0, width, height);
  ctx.drawImage(atlas, x, y, width, height, 0, 0, width, height);
}

function turnTo(degrees) {
  viewAngle = (degrees % 360 + 360) % 360;
  if (viewMode === "model") {
    const orbit = model.getCameraOrbit();
    model.cameraOrbit = viewAngle + "deg " + orbit.phi + "rad " + orbit.radius + "m";
    model.jumpCameraToGoal();
    displayAngle(degrees === 360 ? 360 : Math.round(viewAngle) % 360);
  }
  if (viewMode === "turntable") {
    drawTurntable(viewAngle);
    displayAngle(degrees === 360 ? 360 : Math.round(viewAngle / step) * step % 360);
  }
}

function setSpin(active) {
  cancelAnimationFrame(spinFrame);
  spinFrame = active ? requestAnimationFrame(spin) : 0;
  lastSpinTime = null;
  spinButton.setAttribute("aria-pressed", String(active));
  spinButton.textContent = active ? "Pause rotation" : "Auto-rotate";
}

function spin(time) {
  if (lastSpinTime !== null) {
    turnTo(viewAngle + Math.min(64, time - lastSpinTime) * .045);
  }
  lastSpinTime = time;
  spinFrame = requestAnimationFrame(spin);
}

function showFrontOnly() {
  orbitLabel.textContent = "Front view";
  caption.hidden = false;
}

function useRenderedTurntable() {
  if (fallbackStarted) return;
  fallbackStarted = true;
  clearTimeout(loadTimer);
  setSpin(false);
  garment.classList.remove("model-ready");
  model.setAttribute("aria-hidden", "true");
  poster.removeAttribute("aria-hidden");
  controls.hidden = true;
  ctx = canvas.getContext("2d");
  if (!ctx) {
    showFrontOnly();
    return;
  }

  atlas = new Image();
  atlas.onload = () => {
    viewMode = "turntable";
    angleInput.step = step;
    turnTo(viewAngle);
    garment.classList.add("turntable-ready");
    poster.setAttribute("aria-hidden", "true");
    canvas.setAttribute("aria-hidden", "false");
    controls.hidden = false;
    orbitLabel.textContent = "360° turntable";
  };
  atlas.onerror = showFrontOnly;
  atlas.src = "assets/prism-turntable.webp";
}

model.addEventListener("load", () => {
  if (fallbackStarted) return;
  clearTimeout(loadTimer);
  viewMode = "model";
  garment.classList.add("model-ready");
  model.removeAttribute("aria-hidden");
  poster.setAttribute("aria-hidden", "true");
  controls.hidden = false;
  syncModelAngle();
});
model.addEventListener("error", useRenderedTurntable);
model.addEventListener("camera-change", syncModelAngle);
model.addEventListener("pointerdown", () => setSpin(false));
canvas.addEventListener("pointerdown", (event) => {
  if (viewMode !== "turntable" || !event.isPrimary || event.button !== 0) return;
  setSpin(false);
  canvas.setPointerCapture(event.pointerId);
  drag = { id: event.pointerId, x: event.clientX, angle: viewAngle };
});
canvas.addEventListener("pointermove", (event) => {
  if (drag?.id === event.pointerId) turnTo(drag.angle + (drag.x - event.clientX) * .85);
});
canvas.addEventListener("lostpointercapture", () => { drag = null; });

angleInput.addEventListener("input", () => {
  setSpin(false);
  turnTo(Number(angleInput.value));
});
spinButton.addEventListener("click", () => setSpin(!spinFrame));
select("[data-garment-front]", garment).addEventListener("click", () => {
  setSpin(false);
  turnTo(0);
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden) setSpin(false);
});

function loadViewer() {
  const probe = document.createElement("canvas").getContext("webgl2");
  if (!probe) {
    useRenderedTurntable();
    return;
  }
  probe.getExtension("WEBGL_lose_context")?.loseContext();
  loadTimer = setTimeout(useRenderedTurntable, 16000);
  import("./assets/model-viewer.min.js").catch(useRenderedTurntable);
}

if ("IntersectionObserver" in window) {
  const modelLoader = new IntersectionObserver((entries, observer) => {
    if (!entries[0].isIntersecting) return;
    observer.disconnect();
    loadViewer();
  }, { rootMargin: "320px 0px" });
  modelLoader.observe(garment);
  const spinWatcher = new IntersectionObserver((entries) => {
    if (!entries[0].isIntersecting && spinFrame) setSpin(false);
  });
  spinWatcher.observe(garment);
} else {
  loadViewer();
}
