/**
 * Subtle, restrained interactive Botanical & Mother Earth Particle Layer.
 * Renders gentle floating leaves, blossoms, sprouts, and minimal Earth globe silhouettes
 * on a non-blocking canvas overlay with calm cursor airflow repulsion and click ripples.
 */

const PALETTE = [
  'rgba(36, 76, 58, 0.30)',   // Forest green
  'rgba(95, 130, 99, 0.32)',  // Moss sage
  'rgba(143, 175, 145, 0.38)',// Soft sage
  'rgba(182, 146, 86, 0.28)', // Warm earth / pollen gold
  'rgba(44, 94, 107, 0.28)'   // Mother Earth ocean teal
];

const TYPES = ['leaf', 'leaf', 'blossom', 'sprout', 'earth'];

function drawLeaf(ctx, size) {
  ctx.beginPath();
  ctx.moveTo(0, -size);
  ctx.bezierCurveTo(size * 0.72, -size * 0.45, size * 0.72, size * 0.45, 0, size);
  ctx.bezierCurveTo(-size * 0.72, size * 0.45, -size * 0.72, -size * 0.45, 0, -size);
  ctx.fill();

  ctx.save();
  ctx.globalAlpha *= 0.65;
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(0, -size * 0.72);
  ctx.lineTo(0, size * 0.78);
  ctx.stroke();
  ctx.restore();
}

function drawBlossom(ctx, size) {
  const petalR = size * 0.42;
  for (let i = 0; i < 5; i += 1) {
    const angle = (i * Math.PI * 2) / 5;
    const px = Math.cos(angle) * size * 0.46;
    const py = Math.sin(angle) * size * 0.46;
    ctx.beginPath();
    ctx.ellipse(px, py, petalR, petalR * 0.62, angle, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.save();
  ctx.fillStyle = 'rgba(182, 146, 86, 0.45)';
  ctx.beginPath();
  ctx.arc(0, 0, size * 0.22, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawSprout(ctx, size) {
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(0, size * 0.8);
  ctx.quadraticCurveTo(0, 0, 0, -size * 0.2);
  ctx.stroke();

  ctx.beginPath();
  ctx.ellipse(-size * 0.42, -size * 0.35, size * 0.44, size * 0.22, -0.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.ellipse(size * 0.42, -size * 0.42, size * 0.44, size * 0.22, 0.5, 0, Math.PI * 2);
  ctx.fill();
}

function drawEarth(ctx, size) {
  const r = size * 0.78;
  ctx.lineWidth = 1.0;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.stroke();

  // Subtle equator & meridian curves symbolizing Mother Earth
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 0.45, r, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(-r * 0.92, 0);
  ctx.lineTo(r * 0.92, 0);
  ctx.stroke();
}

export function drawParticleShape(ctx, p) {
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.angle);
  ctx.globalAlpha = p.alpha;
  ctx.fillStyle = p.color;
  ctx.strokeStyle = p.color;

  switch (p.type) {
    case 'blossom':
      drawBlossom(ctx, p.size);
      break;
    case 'sprout':
      drawSprout(ctx, p.size);
      break;
    case 'earth':
      drawEarth(ctx, p.size);
      break;
    case 'leaf':
    default:
      drawLeaf(ctx, p.size);
      break;
  }
  ctx.restore();
}

let activeController = null;

/**
 * Creates a particle descriptor inside viewport bounds (W x H).
 */
export function createAmbientParticle(width, height, initial = false) {
  const w = Math.max(320, width || 1280);
  const h = Math.max(320, height || 800);
  return {
    x: Math.random() * w,
    y: initial ? Math.random() * h : h + 16,
    vx: (Math.random() - 0.5) * 0.22,
    vy: -(0.14 + Math.random() * 0.22),
    size: 6.5 + Math.random() * 5.5,
    angle: Math.random() * Math.PI * 2,
    spin: (Math.random() - 0.5) * 0.008,
    swayPhase: Math.random() * Math.PI * 2,
    swayAmp: 0.14 + Math.random() * 0.16,
    alpha: 0.72 + Math.random() * 0.28,
    type: TYPES[Math.floor(Math.random() * TYPES.length)],
    color: PALETTE[Math.floor(Math.random() * PALETTE.length)]
  };
}

/**
 * Mounts and runs the restrained botanical particle system if enabled & Canvas 2D is supported.
 */
export function initBotanicalParticles({ enabled = true } = {}) {
  if (activeController) {
    activeController.setEnabled(enabled);
    return activeController;
  }
  if (typeof document === 'undefined' || typeof window === 'undefined') {
    return null;
  }

  let canvas = document.getElementById('botanical-particles-canvas');
  if (!canvas) {
    canvas = document.createElement('canvas');
    canvas.id = 'botanical-particles-canvas';
    canvas.className = 'botanical-particles-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    document.body.appendChild(canvas);
  }

  const ctx = typeof canvas.getContext === 'function' ? canvas.getContext('2d') : null;
  if (!ctx) {
    // Graceful no-op in JSDOM or environments without Canvas 2D
    return {
      setEnabled() {},
      destroy() {
        canvas.remove();
      },
      getStats: () => ({ ambientCount: 0, burstCount: 0, rippleCount: 0 })
    };
  }

  const prefersReduced =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let isEnabled = Boolean(enabled) && !prefersReduced;
  let width = window.innerWidth || 1280;
  let height = window.innerHeight || 800;
  let rafId = null;
  let frameTick = 0;

  const targetCount = () => (width < 768 ? 9 : 17);
  let particles = [];
  const bursts = [];
  const ripples = [];
  const pointer = { x: -9999, y: -9999, active: false };

  const resizeCanvas = () => {
    width = window.innerWidth || 1280;
    height = window.innerHeight || 800;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const desired = targetCount();
    while (particles.length < desired) {
      particles.push(createAmbientParticle(width, height, true));
    }
    if (particles.length > desired) {
      particles = particles.slice(0, desired);
    }
  };

  const onMouseMove = (e) => {
    pointer.x = e.clientX;
    pointer.y = e.clientY;
    pointer.active = true;
  };

  const onMouseLeave = () => {
    pointer.active = false;
  };

  const onPointerClick = (e) => {
    if (!isEnabled) return;
    const cx = typeof e.clientX === 'number' ? e.clientX : width / 2;
    const cy = typeof e.clientY === 'number' ? e.clientY : height / 2;

    if (ripples.length < 4) {
      ripples.push({ x: cx, y: cy, radius: 4, maxRadius: 46, alpha: 0.38 });
    }

    // Gentle local breeze nudge on nearby ambient leaves/blossoms
    for (const p of particles) {
      const dx = p.x - cx;
      const dy = p.y - cy;
      const dist = Math.hypot(dx, dy);
      if (dist > 0 && dist < 150) {
        const push = (1 - dist / 150) * 1.4;
        p.vx += (dx / dist) * push;
        p.vy += (dy / dist) * push;
      }
    }

    // Spawn 4 subtle, tiny ephemeral botanical motes at click point (capped cleanly)
    for (let i = 0; i < 4; i += 1) {
      if (bursts.length >= 24) bursts.shift();
      const theta = (Math.PI * 2 * i) / 4 + Math.random() * 0.6;
      const speed = 0.55 + Math.random() * 0.65;
      bursts.push({
        x: cx,
        y: cy,
        vx: Math.cos(theta) * speed,
        vy: Math.sin(theta) * speed - 0.35,
        size: 5 + Math.random() * 4,
        angle: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 0.04,
        alpha: 0.68,
        life: 1.0,
        type: i % 3 === 0 ? 'blossom' : 'leaf',
        color: PALETTE[Math.floor(Math.random() * PALETTE.length)]
      });
    }
  };

  const tick = () => {
    if (!isEnabled) {
      ctx.clearRect(0, 0, width, height);
      rafId = null;
      return;
    }

    frameTick += 1;
    ctx.clearRect(0, 0, width, height);

    // 1. Update & draw ambient floating flora/Earth motes
    for (const p of particles) {
      p.swayPhase += 0.015;
      const swayX = Math.sin(p.swayPhase) * p.swayAmp;

      if (pointer.active) {
        const dx = p.x - pointer.x;
        const dy = p.y - pointer.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 1 && dist < 110) {
          const force = (1 - dist / 110) * 0.11;
          p.vx += (dx / dist) * force;
          p.vy += (dy / dist) * force;
        }
      }

      // Gentle damping back to natural breeze speed
      p.vx = p.vx * 0.96 + swayX * 0.04;
      p.vy = p.vy * 0.96 - 0.008;
      if (p.vy < -0.9) p.vy = -0.9;
      if (p.vy > 0.6) p.vy = 0.6;

      p.x += p.vx + swayX * 0.35;
      p.y += p.vy;
      p.angle += p.spin;

      if (p.y < -22) {
        p.y = height + 18;
        p.x = Math.random() * width;
      } else if (p.y > height + 24) {
        p.y = -18;
      }
      if (p.x < -22) p.x = width + 18;
      else if (p.x > width + 22) p.x = -18;

      drawParticleShape(ctx, p);
    }

    // 2. Update & draw expanding soft Earth-sage click ripples
    for (let i = ripples.length - 1; i >= 0; i -= 1) {
      const rp = ripples[i];
      rp.radius += 1.45;
      rp.alpha *= 0.94;
      if (rp.radius >= rp.maxRadius || rp.alpha < 0.02) {
        ripples.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.strokeStyle = `rgba(36, 76, 58, ${rp.alpha.toFixed(3)})`;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.arc(rp.x, rp.y, rp.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 3. Update & draw ephemeral click petals/leaves
    for (let i = bursts.length - 1; i >= 0; i -= 1) {
      const b = bursts[i];
      b.x += b.vx;
      b.y += b.vy;
      b.vx *= 0.97;
      b.vy = b.vy * 0.97 + 0.006;
      b.angle += b.spin;
      b.life -= 0.018;
      b.alpha = Math.max(0, b.life * 0.65);
      if (b.life <= 0) {
        bursts.splice(i, 1);
        continue;
      }
      drawParticleShape(ctx, b);
    }

    rafId = typeof window.requestAnimationFrame === 'function' ? window.requestAnimationFrame(tick) : null;
  };

  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);
  window.addEventListener('mousemove', onMouseMove, { passive: true });
  window.addEventListener('mouseleave', onMouseLeave, { passive: true });
  window.addEventListener('click', onPointerClick, { passive: true });

  if (isEnabled) {
    tick();
  }

  activeController = {
    setEnabled(nextEnabled) {
      const targetState = Boolean(nextEnabled) && !prefersReduced;
      if (targetState === isEnabled) return;
      isEnabled = targetState;
      canvas.hidden = !isEnabled;
      if (isEnabled && !rafId) {
        tick();
      } else if (!isEnabled && rafId && typeof window.cancelAnimationFrame === 'function') {
        window.cancelAnimationFrame(rafId);
        rafId = null;
        ctx.clearRect(0, 0, width, height);
      }
    },
    triggerClickAt(x, y) {
      onPointerClick({ clientX: x, clientY: y });
    },
    destroy() {
      isEnabled = false;
      if (rafId && typeof window.cancelAnimationFrame === 'function') {
        window.cancelAnimationFrame(rafId);
      }
      window.removeEventListener('resize', resizeCanvas);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseleave', onMouseLeave);
      window.removeEventListener('click', onPointerClick);
      canvas.remove();
      activeController = null;
    },
    getStats() {
      return {
        enabled: isEnabled,
        ambientCount: particles.length,
        burstCount: bursts.length,
        rippleCount: ripples.length,
        frameTick
      };
    }
  };

  return activeController;
}
