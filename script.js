(() => {
  const canvas = document.getElementById("c");
  const ctx = canvas.getContext("2d", { alpha: true });

  const gravityEl = document.getElementById("gravity");
  const speedEl = document.getElementById("speed");
  const countEl = document.getElementById("count");

  let W = 0,
    H = 0,
    dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1));

  function resize() {
    W = Math.floor(window.innerWidth);
    H = Math.floor(window.innerHeight);
    canvas.width = Math.floor(W * dpr);
    canvas.height = Math.floor(H * dpr);
    canvas.style.width = W + "px";
    canvas.style.height = H + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  window.addEventListener("resize", resize, { passive: true });
  resize();

  // Black hole state
  const bh = {
    x: W * 0.5,
    y: H * 0.55,
    mass: 1,
  };

  // Particles (energy-like particles pulled into a hole)
  let particles = [];
  let lastT = performance.now();

  function rand(min, max) {
    return min + Math.random() * (max - min);
  }

  function clamp(v, a, b) {
    return Math.max(a, Math.min(b, v));
  }

  function spawnParticle(near = false) {
    // Spawn around the screen center/edges for variety.
    const edge = Math.floor(Math.random() * 4);
    let x, y;

    if (near) {
      x = bh.x + rand(-30, 30);
      y = bh.y + rand(-30, 30);
    } else {
      if (edge === 0) {
        x = rand(0, W);
        y = rand(-40, 0);
      }
      if (edge === 1) {
        x = rand(W, W + 40);
        y = rand(0, H);
      }
      if (edge === 2) {
        x = rand(0, W);
        y = rand(H, H + 40);
      }
      if (edge === 3) {
        x = rand(-40, 0);
        y = rand(0, H);
      }
    }

    const angle = rand(0, Math.PI * 2);
    const speed = rand(0.2, 1.6);

    const hue = rand(190, 240);

    return {
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      r: rand(0.6, 2.2),
      hue,
      life: rand(0.6, 1.0),
    };
  }

  function rebuildParticles() {
    const target = Number(countEl?.value ?? 900);
    particles = Array.from({ length: target }, () => spawnParticle(false));
  }

  rebuildParticles();

  let targetCount = Number(countEl.value);
  countEl.addEventListener("input", () => {
    const next = Number(countEl.value);
    // Soft rebuild for performance.
    if (Math.abs(next - targetCount) > 200) {
      targetCount = next;
      rebuildParticles();
    }
  });

  // Aim with mouse; click to reposition
  let mouse = { x: bh.x, y: bh.y, active: false };

  window.addEventListener(
    "mousemove",
    (e) => {
      const rect = canvas.getBoundingClientRect();
      mouse.x = e.clientX - rect.left;
      mouse.y = e.clientY - rect.top;
      mouse.active = true;
    },
    { passive: true },
  );

  // Touch support (mobile aim + click to reposition)
  window.addEventListener(
    "touchmove",
    (e) => {
      if (!e.touches || e.touches.length === 0) return;
      const rect = canvas.getBoundingClientRect();
      const t = e.touches[0];
      mouse.x = t.clientX - rect.left;
      mouse.y = t.clientY - rect.top;
      mouse.active = true;
    },
    { passive: true },
  );

  window.addEventListener("touchend", () => {
    mouse.active = false;
  });

  window.addEventListener(
    "touchstart",
    (e) => {
      if (!e.touches || e.touches.length === 0) return;
      const rect = canvas.getBoundingClientRect();
      const t = e.touches[0];
      bh.x = t.clientX - rect.left;
      bh.y = t.clientY - rect.top;
    },
    { passive: true },
  );

  window.addEventListener("mouseleave", () => {
    mouse.active = false;
  });

  window.addEventListener("blur", () => {
    mouse.active = false;
  });

  window.addEventListener("mousedown", (e) => {
    const rect = canvas.getBoundingClientRect();
    bh.x = e.clientX - rect.left;
    bh.y = e.clientY - rect.top;
  });

  window.addEventListener("keydown", (e) => {
    if (e.key.toLowerCase() === "r") {
      bh.x = W * 0.5;
      bh.y = H * 0.55;
      lastT = performance.now();
      rebuildParticles();
    }
  });

  function drawBlackHole() {
    // Event horizon + glow + subtle accretion disk rings.
    const radius = 18 + gravityEl.value * 2; // in CSS pixels

    // Glow
    const grad = ctx.createRadialGradient(
      bh.x,
      bh.y,
      0,
      bh.x,
      bh.y,
      radius * 6,
    );
    grad.addColorStop(0, "rgba(109,125,255,0.35)");
    grad.addColorStop(0.25, "rgba(41,211,255,0.12)");
    grad.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(bh.x, bh.y, radius * 6, 0, Math.PI * 2);
    ctx.fill();

    // Disk rings
    const ringCount = 6;
    for (let i = 0; i < ringCount; i++) {
      const t = i / (ringCount - 1);
      const rr = radius * (1.05 + t * 1.7);
      const alpha = (1 - t) * 0.22;
      ctx.strokeStyle = `rgba(109,125,255,${alpha})`;
      ctx.lineWidth = 1.2 + (1 - t) * 0.8;
      ctx.beginPath();
      // Elliptical ring effect
      ctx.ellipse(bh.x, bh.y, rr * 1.8, rr * 0.75, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Horizon
    ctx.fillStyle = "rgba(0,0,0,0.65)";
    ctx.beginPath();
    ctx.arc(bh.x, bh.y, radius, 0, Math.PI * 2);
    ctx.fill();

    // Core
    ctx.fillStyle = "rgba(10,12,20,0.95)";
    ctx.beginPath();
    ctx.arc(bh.x, bh.y, radius * 0.55, 0, Math.PI * 2);
    ctx.fill();
  }

  function respawn(p) {
    const np = spawnParticle(false);
    p.x = np.x;
    p.y = np.y;
    p.vx = np.vx;
    p.vy = np.vy;
    p.r = np.r;
    p.hue = np.hue;
    p.life = np.life;
  }

  function step(now) {
    const dt = clamp((now - lastT) / 16.6667, 0.25, 2.5);
    lastT = now;

    // Optional: pull BH slightly toward mouse when active.
    if (mouse.active) {
      const mx = mouse.x;
      const my = mouse.y;
      bh.x += (mx - bh.x) * 0.02;
      bh.y += (my - bh.y) * 0.02;
    }

    // Clear with slight trail.
    ctx.fillStyle = "rgba(5,6,10,0.18)";
    ctx.fillRect(0, 0, W, H);

    const gravity = Number(gravityEl.value);
    const speed = Number(speedEl.value);

    // Particle physics
    const horizon = 18 + gravity * 2;
    const softening = 40; // prevents singularities

    // Draw subtle background stars
    if (Math.random() < 0.03) {
      // very light; avoids persistent star management
    }

    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];

      const dx = bh.x - p.x;
      const dy = bh.y - p.y;
      const dist2 = dx * dx + dy * dy + softening * softening;
      const invDist = 1 / Math.sqrt(dist2);

      // Gravity force; also add a tangential component for swirl.
      const strength = (gravity * 2200) / dist2;

      const ax = dx * invDist * strength;
      const ay = dy * invDist * strength;

      // Swirl component
      const swirl = (0.12 + gravity * 0.02) * strength;
      const tx = -dy * invDist * swirl;
      const ty = dx * invDist * swirl;

      p.vx += (ax + tx) * dt * 0.02;
      p.vy += (ay + ty) * dt * 0.02;

      // Damping
      p.vx *= 0.996;
      p.vy *= 0.996;

      p.x += p.vx * dt * (0.6 + speed);
      p.y += p.vy * dt * (0.6 + speed);

      // Accretion / event horizon capture
      const d = Math.sqrt(dx * dx + dy * dy);
      if (d < horizon) {
        respawn(p);
        continue;
      }

      // If far away, respawn
      if (p.x < -100 || p.x > W + 100 || p.y < -100 || p.y > H + 100) {
        respawn(p);
        continue;
      }

      // Draw particle with motion glow
      const sp = Math.sqrt(p.vx * p.vx + p.vy * p.vy);
      const alpha = clamp(0.18 + sp * 0.06, 0.08, 0.55) * p.life;

      const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 6);
      grad.addColorStop(0, `hsla(${p.hue}, 95%, 65%, ${alpha})`);
      grad.addColorStop(0.35, `hsla(${p.hue}, 95%, 60%, ${alpha * 0.45})`);
      grad.addColorStop(1, `hsla(${p.hue}, 95%, 60%, 0)`);

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * 3.4, 0, Math.PI * 2);
      ctx.fill();

      // Tiny core
      ctx.fillStyle = `hsla(${p.hue}, 100%, 80%, ${alpha})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }

    drawBlackHole();

    requestAnimationFrame(step);
  }

  // Initial background fill
  ctx.fillStyle = "rgba(5,6,10,1)";
  ctx.fillRect(0, 0, W, H);

  requestAnimationFrame(step);
})();
