import { CANDY_META } from '../engine/constants.js';

export class ParticleSystem {
  constructor() {
    this.particles = [];
    this.rings = [];
    this.beams = [];
    this.bolts = [];
    this.popups = [];
    this.confetti = [];
  }

  clear() {
    this.particles = [];
    this.rings = [];
    this.beams = [];
    this.bolts = [];
    this.popups = [];
    this.confetti = [];
  }

  spawnCandyExplosion(x, y, color, count = 14) {
    const meta = CANDY_META[color] || { hex: '#ffffff', light: '#fff8c9', dark: '#ff66b2' };
    // Shockwave ring
    this.rings.push({
      x,
      y,
      radius: 8,
      maxRadius: 42,
      alpha: 0.85,
      color: meta.light,
      lineWidth: 4,
    });

    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
      const speed = 75 + Math.random() * 165;
      const size = 3 + Math.random() * 5.5;
      const shapes = ['circle', 'star', 'shard'];
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 40,
        gravity: 380,
        size,
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 10,
        alpha: 1,
        life: 0.42 + Math.random() * 0.25,
        maxLife: 0.67,
        color: i % 3 === 0 ? meta.light : i % 3 === 1 ? meta.hex : '#ffffff',
        shape: shapes[i % shapes.length],
      });
    }
  }

  spawnBigBlast(x, y, color = 'yellow') {
    this.spawnCandyExplosion(x, y, color, 28);
    this.rings.push({
      x,
      y,
      radius: 12,
      maxRadius: 115,
      alpha: 0.95,
      color: '#fff6b0',
      lineWidth: 7,
    });
  }

  spawnBeam(x1, y1, x2, y2, color = '#ffffff') {
    this.beams.push({
      x1,
      y1,
      x2,
      y2,
      color: CANDY_META[color]?.light || '#ffffff',
      alpha: 1,
      width: 24,
      life: 0.28,
      maxLife: 0.28,
    });
  }

  spawnRainbowBolt(x1, y1, x2, y2, color) {
    this.bolts.push({
      x1,
      y1,
      x2,
      y2,
      color: CANDY_META[color]?.hex || '#ff66cc',
      alpha: 1,
      life: 0.34,
      maxLife: 0.34,
      seed: Math.random() * 100,
    });
  }

  spawnPopup(x, y, text, color = '#ffffff', scale = 1) {
    this.popups.push({
      x,
      y,
      vy: -58,
      text,
      color,
      scale,
      alpha: 1,
      life: 0.85,
      maxLife: 0.85,
    });
  }

  spawnConfettiBurst(width, height, count = 90) {
    const palette = ['#ff3b5c', '#26a6ff', '#2cd464', '#ffd426', '#b347ff', '#ff8224', '#ffffff'];
    for (let i = 0; i < count; i++) {
      this.confetti.push({
        x: width * (0.15 + Math.random() * 0.7),
        y: height * (0.15 + Math.random() * 0.35),
        vx: (Math.random() - 0.5) * 260,
        vy: -120 - Math.random() * 220,
        gravity: 340,
        w: 6 + Math.random() * 7,
        h: 4 + Math.random() * 5,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 12,
        color: palette[i % palette.length],
        life: 2.0 + Math.random() * 1.1,
        maxLife: 3.1,
      });
    }
  }

  update(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rotation += p.vRot * dt;
      p.alpha = Math.max(0, p.life / p.maxLife);
    }

    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.radius += (r.maxRadius - r.radius) * Math.min(1, dt * 11);
      r.alpha -= dt * 2.7;
      if (r.alpha <= 0) this.rings.splice(i, 1);
    }

    for (let i = this.beams.length - 1; i >= 0; i--) {
      const b = this.beams[i];
      b.life -= dt;
      if (b.life <= 0) {
        this.beams.splice(i, 1);
        continue;
      }
      b.alpha = b.life / b.maxLife;
      b.width = 24 * b.alpha;
    }

    for (let i = this.bolts.length - 1; i >= 0; i--) {
      const b = this.bolts[i];
      b.life -= dt;
      if (b.life <= 0) {
        this.bolts.splice(i, 1);
        continue;
      }
      b.alpha = b.life / b.maxLife;
    }

    for (let i = this.popups.length - 1; i >= 0; i--) {
      const p = this.popups[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.popups.splice(i, 1);
        continue;
      }
      p.y += p.vy * dt;
      p.vy *= 0.94;
      p.alpha = Math.min(1, (p.life / p.maxLife) * 1.6);
    }

    for (let i = this.confetti.length - 1; i >= 0; i--) {
      const c = this.confetti[i];
      c.life -= dt;
      if (c.life <= 0) {
        this.confetti.splice(i, 1);
        continue;
      }
      c.vy += c.gravity * dt;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.rot += c.vRot * dt;
    }
  }

  render(ctx) {
    // Beams
    for (const b of this.beams) {
      ctx.save();
      ctx.globalAlpha = b.alpha;
      ctx.strokeStyle = b.color;
      ctx.lineWidth = b.width;
      ctx.lineCap = 'round';
      ctx.shadowColor = '#ffffff';
      ctx.shadowBlur = 16;
      ctx.beginPath();
      ctx.moveTo(b.x1, b.y1);
      ctx.lineTo(b.x2, b.y2);
      ctx.stroke();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = Math.max(2, b.width * 0.45);
      ctx.beginPath();
      ctx.moveTo(b.x1, b.y1);
      ctx.lineTo(b.x2, b.y2);
      ctx.stroke();
      ctx.restore();
    }

    // Rainbow lightning bolts
    for (const b of this.bolts) {
      ctx.save();
      ctx.globalAlpha = b.alpha;
      ctx.strokeStyle = b.color;
      ctx.lineWidth = 4;
      ctx.shadowColor = '#ffffff';
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.moveTo(b.x1, b.y1);
      const mx = (b.x1 + b.x2) / 2 + Math.sin(b.seed + b.life * 25) * 16;
      const my = (b.y1 + b.y2) / 2 + Math.cos(b.seed + b.life * 25) * 16;
      ctx.quadraticCurveTo(mx, my, b.x2, b.y2);
      ctx.stroke();
      ctx.restore();
    }

    // Shockwave rings
    for (const r of this.rings) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, r.alpha);
      ctx.strokeStyle = r.color;
      ctx.lineWidth = r.lineWidth;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Candy explosion shards & stars
    for (const p of this.particles) {
      ctx.save();
      ctx.globalAlpha = p.alpha;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation);
      ctx.fillStyle = p.color;

      if (p.shape === 'circle') {
        ctx.beginPath();
        ctx.arc(0, 0, p.size * 0.7, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.shape === 'shard') {
        ctx.beginPath();
        ctx.roundRect(-p.size * 0.7, -p.size * 0.45, p.size * 1.4, p.size * 0.9, 2);
        ctx.fill();
      } else {
        // 4-point sparkle star
        ctx.beginPath();
        const s = p.size * 1.15;
        ctx.moveTo(0, -s);
        ctx.quadraticCurveTo(0, 0, s, 0);
        ctx.quadraticCurveTo(0, 0, 0, s);
        ctx.quadraticCurveTo(0, 0, -s, 0);
        ctx.quadraticCurveTo(0, 0, 0, -s);
        ctx.fill();
      }
      ctx.restore();
    }

    // Confetti
    for (const c of this.confetti) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, c.life * 1.2);
      ctx.translate(c.x, c.y);
      ctx.rotate(c.rot);
      ctx.fillStyle = c.color;
      ctx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h);
      ctx.restore();
    }

    // Floating score / combo popups
    for (const p of this.popups) {
      ctx.save();
      ctx.globalAlpha = p.alpha;
      ctx.translate(p.x, p.y);
      ctx.scale(p.scale, p.scale);
      ctx.font = '900 18px "Fredoka", "Nunito", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(62, 14, 58, 0.85)';
      ctx.strokeText(p.text, 0, 0);
      ctx.fillStyle = p.color;
      ctx.fillText(p.text, 0, 0);
      ctx.restore();
    }
  }
}
