(() => {
  "use strict";

  const canvas = document.getElementById("art");
  const ctx = canvas.getContext("2d", { alpha: false });
  const stageMessage = document.getElementById("stageMessage");
  const modeCaption = document.getElementById("modeCaption");
  const styleCaption = document.getElementById("styleCaption");
  const textStatus = document.getElementById("textStatus");

  const CONFIG = {
    image: "assets/portrait.svg",
    text: "message.txt",
    maxParticles: 15000,
    mobileMaxParticles: 8500,
    asciiChars: " .,:;irsXA253hMHGS#9B&@"
  };

  let width = 0, height = 0, dpr = 1;
  let image = new Image();
  let imageReady = false;
  let message = "DREAM BIG\nNEVER STOP EXPLORING";
  let mode = "portrait";
  let style = "dots";
  let particles = [];
  let pointer = { x: -9999, y: -9999, active: false };
  let lastFrame = 0;
  let rebuildQueued = false;

  const sizeInput = document.getElementById("particleSize");
  const densityInput = document.getElementById("density");
  const forceInput = document.getElementById("force");

  function fitCanvas() {
    const rect = canvas.getBoundingClientRect();
    width = Math.max(1, rect.width);
    height = Math.max(1, rect.height);
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    queueRebuild();
  }

  function queueRebuild() {
    if (rebuildQueued) return;
    rebuildQueued = true;
    requestAnimationFrame(() => {
      rebuildQueued = false;
      buildParticles();
    });
  }

  function makeSampleCanvas() {
    const sample = document.createElement("canvas");
    sample.width = Math.max(1, Math.floor(width));
    sample.height = Math.max(1, Math.floor(height));
    const sctx = sample.getContext("2d", { willReadFrequently: true });
    sctx.fillStyle = "#000";
    sctx.fillRect(0, 0, sample.width, sample.height);
    return { sample, sctx };
  }

  function drawImageToSample(sctx) {
    if (!imageReady) return;
    const scale = Math.min(width * .78 / image.naturalWidth, height * .88 / image.naturalHeight);
    const w = image.naturalWidth * scale;
    const h = image.naturalHeight * scale;
    sctx.drawImage(image, (width - w) / 2, (height - h) / 2 - 4, w, h);
  }

  function drawTextToSample(sctx) {
    const lines = message.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
    if (!lines.length) return;
    const maxChars = Math.max(...lines.map(line => line.length));
    const fontSize = Math.min(76, width * .82 / Math.max(5, maxChars), height * .56 / lines.length);
    const lineHeight = fontSize * 1.28;
    sctx.textAlign = "center";
    sctx.textBaseline = "middle";
    sctx.fillStyle = "#fff";
    sctx.font = `700 ${fontSize}px Arial, sans-serif`;
    const totalH = lineHeight * lines.length;
    const startY = (height - totalH) / 2 + lineHeight / 2;
    lines.forEach((line, i) => sctx.fillText(line, width / 2, startY + i * lineHeight, width * .88));
  }

  function buildParticles() {
    if (!width || !height) return;
    const { sample, sctx } = makeSampleCanvas();
    if (mode === "portrait" || mode === "both") drawImageToSample(sctx);
    if (mode === "text") drawTextToSample(sctx);
    if (mode === "both") {
      // Keep the portrait prominent; text is positioned in a lower band.
      const textCanvas = document.createElement("canvas");
      textCanvas.width = sample.width;
      textCanvas.height = sample.height;
      const tctx = textCanvas.getContext("2d");
      drawTextToSample(tctx);
      sctx.drawImage(textCanvas, 0, 0);
    }

    let pixels;
    try { pixels = sctx.getImageData(0, 0, sample.width, sample.height).data; }
    catch (_) { return; }

    const step = Number(densityInput.value);
    const maxCount = matchMedia("(max-width: 650px)").matches ? CONFIG.mobileMaxParticles : CONFIG.maxParticles;
    const candidates = [];
    for (let y = 0; y < sample.height; y += step) {
      for (let x = 0; x < sample.width; x += step) {
        const i = (y * sample.width + x) * 4;
        const brightness = (pixels[i] + pixels[i + 1] + pixels[i + 2]) / 3;
        if (brightness > 36) {
          const strength = Math.min(1, brightness / 220);
          candidates.push({ x: x + (Math.random() - .5) * .8, y: y + (Math.random() - .5) * .8, strength });
        }
      }
    }

    const stride = Math.max(1, Math.ceil(candidates.length / maxCount));
    particles = candidates.filter((_, i) => i % stride === 0).map((p, i) => ({
      ox: p.x, oy: p.y,
      x: p.x + (Math.random() - .5) * 3,
      y: p.y + (Math.random() - .5) * 3,
      vx: 0, vy: 0,
      strength: p.strength,
      char: CONFIG.asciiChars[Math.min(CONFIG.asciiChars.length - 1, Math.floor(p.strength * (CONFIG.asciiChars.length - 1)))]
    }));
    stageMessage.style.display = "none";
    modeCaption.textContent = mode.toUpperCase();
    styleCaption.textContent = style === "dots" ? "DOT MATRIX" : "ASCII";
  }

  function render(time) {
    const dt = Math.min(2, (time - (lastFrame || time)) / 16.67 || 1);
    lastFrame = time;
    ctx.fillStyle = "#050608";
    ctx.fillRect(0, 0, width, height);

    const repelRadius = Math.min(180, Math.max(80, width * .17));
    const force = Number(forceInput.value);
    const dotSize = Number(sizeInput.value);
    const asciiSize = Math.max(5, Number(densityInput.value) * 1.18);

    for (const p of particles) {
      let dx = p.x - pointer.x;
      let dy = p.y - pointer.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (pointer.active && dist < repelRadius && dist > .01) {
        const power = (1 - dist / repelRadius) * force * 1.35;
        p.vx += (dx / dist) * power * 2.4 * dt;
        p.vy += (dy / dist) * power * 2.4 * dt;
      }

      // Spring force pulls every particle back to its image/text location.
      p.vx += (p.ox - p.x) * .018 * dt;
      p.vy += (p.oy - p.y) * .018 * dt;
      p.vx *= Math.pow(.88, dt);
      p.vy *= Math.pow(.88, dt);
      p.x += p.vx * dt;
      p.y += p.vy * dt;

      const alpha = .42 + p.strength * .58;
      if (style === "dots") {
        ctx.globalAlpha = alpha;
        ctx.fillStyle = "#f3f7ff";
        ctx.beginPath();
        ctx.arc(p.x, p.y, dotSize * (.55 + p.strength * .5), 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.globalAlpha = alpha;
        ctx.fillStyle = "#f3f7ff";
        ctx.font = `600 ${asciiSize}px "DM Mono", monospace`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(p.char, p.x, p.y);
      }
    }
    ctx.globalAlpha = 1;
    requestAnimationFrame(render);
  }

  function setPointer(clientX, clientY, active) {
    const rect = canvas.getBoundingClientRect();
    pointer.x = clientX - rect.left;
    pointer.y = clientY - rect.top;
    pointer.active = active;
  }
  canvas.addEventListener("pointermove", e => setPointer(e.clientX, e.clientY, true));
  canvas.addEventListener("pointerdown", e => {
    canvas.setPointerCapture?.(e.pointerId);
    setPointer(e.clientX, e.clientY, true);
  });
  canvas.addEventListener("pointerup", () => { pointer.active = false; });
  canvas.addEventListener("pointercancel", () => { pointer.active = false; });
  canvas.addEventListener("pointerleave", () => { pointer.active = false; });

  document.querySelectorAll("[data-mode]").forEach(button => button.addEventListener("click", () => {
    mode = button.dataset.mode;
    document.querySelectorAll("[data-mode]").forEach(b => b.classList.toggle("active", b === button));
    queueRebuild();
  }));
  document.querySelectorAll("[data-style]").forEach(button => button.addEventListener("click", () => {
    style = button.dataset.style;
    document.querySelectorAll("[data-style]").forEach(b => b.classList.toggle("active", b === button));
    styleCaption.textContent = style === "dots" ? "DOT MATRIX" : "ASCII";
  }));

  sizeInput.addEventListener("input", () => document.getElementById("sizeValue").textContent = Number(sizeInput.value).toFixed(1));
  densityInput.addEventListener("input", () => {
    document.getElementById("densityValue").textContent = densityInput.value;
    queueRebuild();
  });
  forceInput.addEventListener("input", () => document.getElementById("forceValue").textContent = Number(forceInput.value).toFixed(1) + "×");
  document.getElementById("resetButton").addEventListener("click", () => {
    for (const p of particles) { p.x = p.ox; p.y = p.oy; p.vx = 0; p.vy = 0; }
    pointer.active = false;
  });

  async function loadMessage() {
    try {
      const response = await fetch(CONFIG.text, { cache: "no-store" });
      if (!response.ok) throw new Error("message file not found");
      const content = (await response.text()).trim();
      if (content) message = content;
      textStatus.textContent = "TEXT LOADED · message.txt";
    } catch (_) {
      textStatus.textContent = "USING BUILT-IN TEXT · ADD message.txt";
    }
  }

  image.onload = () => { imageReady = true; queueRebuild(); };
  image.onerror = () => {
    imageReady = false;
    stageMessage.textContent = "ADD YOUR PHOTO TO assets/portrait.jpg";
    stageMessage.style.display = "grid";
    queueRebuild();
  };

  async function init() {
    fitCanvas();
    await loadMessage();
    image.src = CONFIG.image;
    window.addEventListener("resize", fitCanvas, { passive: true });
    if (document.fonts?.ready) document.fonts.ready.then(queueRebuild);
    requestAnimationFrame(render);
  }
  init();
})();
