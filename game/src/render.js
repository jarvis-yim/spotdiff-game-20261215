// Canvas 2D painting for Twinlight scenes. Every object is drawn
// from its descriptor with plain shapes — no images, no assets.

import { PANEL_W, PANEL_H } from './engine.js';
import { Rng } from './rng.js';

function shade(hex, amount) {
  const n = parseInt(hex.slice(1), 16);
  const clamp = (v) => Math.max(0, Math.min(255, v));
  const r = clamp((n >> 16) + amount);
  const g = clamp(((n >> 8) & 0xff) + amount);
  const b = clamp((n & 0xff) + amount);
  return 'rgb(' + r + ',' + g + ',' + b + ')';
}

function ellipse(ctx, x, y, rx, ry, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function circle(ctx, x, y, r, color) {
  ellipse(ctx, x, y, r, r, color);
}

function rect(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

function rrect(ctx, x, y, w, h, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
}

function tri(ctx, x1, y1, x2, y2, x3, y3, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.lineTo(x3, y3);
  ctx.closePath();
  ctx.fill();
}

function line(ctx, x1, y1, x2, y2, width, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function starPath(ctx, x, y, r, color, points) {
  ctx.fillStyle = color;
  ctx.beginPath();
  const n = points || 5;
  for (let i = 0; i < n * 2; i++) {
    const rad = i % 2 === 0 ? r : r * 0.45;
    const a = -Math.PI / 2 + (i * Math.PI) / n;
    const px = x + Math.cos(a) * rad;
    const py = y + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

// Soft drop shadow so objects sit in the scene instead of floating.
function shadow(ctx, obj, width) {
  ellipse(ctx, obj.x, obj.y + 4, width * obj.s, 7 * obj.s, 'rgba(20,16,40,0.18)');
}

export function drawBackdrop(ctx, theme, seedText) {
  const grad = ctx.createLinearGradient(0, 0, 0, PANEL_H);
  grad.addColorStop(0, theme.sky[0]);
  grad.addColorStop(0.55, theme.sky[1]);
  grad.addColorStop(1, theme.sky[2]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, PANEL_W, PANEL_H);

  const rng = new Rng(seedText + ':backdrop:' + theme.id);
  const horizon = 392;

  if (theme.backdrop === 'stars' || theme.backdrop === 'kelp') {
    for (let i = 0; i < 90; i++) {
      const x = rng.range(0, PANEL_W);
      const y = rng.range(0, horizon);
      circle(ctx, x, y, rng.range(0.8, 2.2), 'rgba(255,255,255,0.55)');
    }
  }
  if (theme.backdrop === 'hills' || theme.backdrop === 'dunes' || theme.backdrop === 'mountains') {
    for (let layer = 0; layer < 2; layer++) {
      ctx.fillStyle = shade(theme.ground, layer === 0 ? 46 : 22);
      ctx.globalAlpha = layer === 0 ? 0.45 : 0.65;
      ctx.beginPath();
      ctx.moveTo(0, horizon);
      const base = horizon - 70 + layer * 34;
      for (let x = 0; x <= PANEL_W; x += 76) {
        const peak = theme.backdrop === 'mountains'
          ? base - rng.range(30, 105)
          : base - rng.range(6, 52);
        ctx.lineTo(x + 38, peak);
        ctx.lineTo(x + 76, base + rng.range(-8, 14));
      }
      ctx.lineTo(PANEL_W, horizon);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }
  if (theme.backdrop === 'skyline') {
    let x = -10;
    while (x < PANEL_W) {
      const w = rng.range(52, 96);
      const h = rng.range(90, 210);
      rect(ctx, x, horizon - h, w, h, 'rgba(90,52,66,0.45)');
      for (let wy = horizon - h + 14; wy < horizon - 16; wy += 24) {
        for (let wx = x + 9; wx < x + w - 12; wx += 20) {
          if (rng.chance(0.55)) rect(ctx, wx, wy, 9, 12, 'rgba(255,220,150,0.75)');
        }
      }
      x += w + rng.range(2, 14);
    }
  }
  if (theme.backdrop === 'shelves') {
    for (let row = 0; row < 2; row++) {
      const y = 118 + row * 128;
      rect(ctx, 26, y, PANEL_W - 52, 10, 'rgba(125,79,48,0.55)');
      let x = 48;
      while (x < PANEL_W - 80) {
        const w = rng.range(20, 38);
        const h = rng.range(34, 62);
        rrect(ctx, x, y - h, w, h, 5, 'rgba(255,248,231,0.5)');
        x += w + rng.range(16, 44);
      }
    }
    // Chequered wall tiles, very faint.
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    for (let ty = 0; ty < 6; ty++) {
      for (let tx = 0; tx < 12; tx++) {
        if ((tx + ty) % 2 === 0) ctx.fillRect(tx * 64, ty * 64, 64, 64);
      }
    }
  }
  if (theme.backdrop === 'kelp') {
    for (let i = 0; i < 14; i++) {
      const x = rng.range(10, PANEL_W - 10);
      const h = rng.range(90, 230);
      ctx.strokeStyle = 'rgba(18,128,145,0.5)';
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(x, horizon + 60);
      ctx.quadraticCurveTo(x + rng.range(-26, 26), horizon + 60 - h / 2, x + rng.range(-16, 16), horizon + 60 - h);
      ctx.stroke();
    }
  }

  // Ground band with a lit rim along the horizon.
  rect(ctx, 0, horizon, PANEL_W, PANEL_H - horizon, theme.ground);
  rect(ctx, 0, horizon, PANEL_W, 5, theme.groundLine);
  for (let i = 0; i < 46; i++) {
    const x = rng.range(0, PANEL_W);
    const y = rng.range(horizon + 16, PANEL_H - 8);
    ellipse(ctx, x, y, rng.range(8, 30), rng.range(2.5, 5), 'rgba(255,255,255,0.10)');
  }

  // Vignette to pull the eye inward.
  const vig = ctx.createRadialGradient(
    PANEL_W / 2, PANEL_H / 2, PANEL_H * 0.42,
    PANEL_W / 2, PANEL_H / 2, PANEL_H * 0.95);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(10,8,30,0.22)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, PANEL_W, PANEL_H);
}

// ---- individual object painters ------------------------------------
// Each receives the resolved view (already mutated for the twin
// panel) and draws centred on (x, y) at scale s, mirrored if flip.

const PAINTERS = {
  cloud(ctx, o) {
    const c = shade(o.color, 96);
    ellipse(ctx, o.x, o.y, 46 * o.s, 17 * o.s, c);
    ellipse(ctx, o.x - 24 * o.s, o.y + 4 * o.s, 28 * o.s, 13 * o.s, c);
    ellipse(ctx, o.x + 26 * o.s, o.y + 5 * o.s, 30 * o.s, 12 * o.s, c);
    ellipse(ctx, o.x + 2 * o.s, o.y - 12 * o.s, 28 * o.s, 16 * o.s, c);
  },
  bird(ctx, o) {
    const d = o.flip ? -1 : 1;
    ellipse(ctx, o.x, o.y, 18 * o.s, 10 * o.s, o.color);
    circle(ctx, o.x + 15 * d * o.s, o.y - 7 * o.s, 8 * o.s, o.color);
    tri(ctx, o.x + 21 * d * o.s, o.y - 8 * o.s,
      o.x + 31 * d * o.s, o.y - 5 * o.s,
      o.x + 21 * d * o.s, o.y - 2 * o.s, '#f2a541');
    tri(ctx, o.x - 15 * d * o.s, o.y - 2 * o.s,
      o.x - 30 * d * o.s, o.y - 11 * o.s,
      o.x - 28 * d * o.s, o.y + 5 * o.s, shade(o.color, -34));
    ellipse(ctx, o.x - 2 * d * o.s, o.y - 2 * o.s, 11 * o.s, 6 * o.s, shade(o.color, 30));
    circle(ctx, o.x + 17 * d * o.s, o.y - 9 * o.s, 2 * o.s, '#1c1c2e');
  },
  seagull(ctx, o) {
    PAINTERS.bird(ctx, { ...o, color: shade(o.color, 74) });
  },
  star(ctx, o) {
    starPath(ctx, o.x, o.y, 14 * o.s, o.color);
    circle(ctx, o.x, o.y, 3.4 * o.s, 'rgba(255,255,255,0.85)');
  },
  starfish(ctx, o) {
    starPath(ctx, o.x, o.y, 19 * o.s, o.color);
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + (i * Math.PI * 2) / 5;
      circle(ctx, o.x + Math.cos(a) * 9 * o.s, o.y + Math.sin(a) * 9 * o.s, 2.2 * o.s, 'rgba(255,255,255,0.8)');
    }
  },
  moon(ctx, o) {
    // Crescent from two arcs, so the sky behind stays untouched.
    ctx.fillStyle = shade(o.color, 58);
    ctx.beginPath();
    ctx.arc(o.x, o.y, 24 * o.s, Math.PI * 0.32, Math.PI * 1.68);
    ctx.quadraticCurveTo(o.x + 4 * o.s, o.y, o.x + 17 * o.s, o.y + 17 * o.s);
    ctx.closePath();
    ctx.fill();
    circle(ctx, o.x - 11 * o.s, o.y + 7 * o.s, 3.4 * o.s, 'rgba(190,160,90,0.55)');
    circle(ctx, o.x - 15 * o.s, o.y - 7 * o.s, 2.4 * o.s, 'rgba(190,160,90,0.55)');
    starPath(ctx, o.x + 26 * o.s, o.y - 16 * o.s, 7 * o.s, '#ffe9a8');
  },
  sun(ctx, o) {
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      line(ctx, o.x + Math.cos(a) * 32 * o.s, o.y + Math.sin(a) * 32 * o.s,
        o.x + Math.cos(a) * 44 * o.s, o.y + Math.sin(a) * 44 * o.s,
        5 * o.s, o.color);
    }
    circle(ctx, o.x, o.y, 29 * o.s, '#ffd97a');
    circle(ctx, o.x, o.y, 23 * o.s, '#ffe9a8');
    circle(ctx, o.x - 8 * o.s, o.y - 3 * o.s, 3 * o.s, '#8a5a1e');
    circle(ctx, o.x + 8 * o.s, o.y - 3 * o.s, 3 * o.s, '#8a5a1e');
    ctx.strokeStyle = '#8a5a1e';
    ctx.lineWidth = 3 * o.s;
    ctx.beginPath();
    ctx.arc(o.x, o.y + 3 * o.s, 10 * o.s, 0.25, Math.PI - 0.25);
    ctx.stroke();
  },
  butterfly(ctx, o) {
    const flap = 0.82 + 0.18 * Math.sin(o.seed);
    ellipse(ctx, o.x - 13 * o.s * flap, o.y - 7 * o.s, 13 * o.s, 9 * o.s, o.color);
    ellipse(ctx, o.x + 13 * o.s * flap, o.y - 7 * o.s, 13 * o.s, 9 * o.s, o.color);
    ellipse(ctx, o.x - 11 * o.s * flap, o.y + 8 * o.s, 10 * o.s, 7 * o.s, shade(o.color, 36));
    ellipse(ctx, o.x + 11 * o.s * flap, o.y + 8 * o.s, 10 * o.s, 7 * o.s, shade(o.color, 36));
    ellipse(ctx, o.x, o.y, 4 * o.s, 13 * o.s, '#2b2b3d');
    line(ctx, o.x, o.y - 12 * o.s, o.x - 9 * o.s, o.y - 21 * o.s, 2 * o.s, '#2b2b3d');
    line(ctx, o.x, o.y - 12 * o.s, o.x + 9 * o.s, o.y - 21 * o.s, 2 * o.s, '#2b2b3d');
  },
  lantern(ctx, o) {
    line(ctx, o.x, o.y - 30 * o.s, o.x, o.y - 17 * o.s, 2.5 * o.s, 'rgba(40,30,50,0.7)');
    ellipse(ctx, o.x, o.y, 16 * o.s, 20 * o.s, o.color);
    ellipse(ctx, o.x, o.y, 9 * o.s, 20 * o.s, shade(o.color, 34));
    rect(ctx, o.x - 8 * o.s, o.y - 23 * o.s, 16 * o.s, 6 * o.s, '#8a5a1e');
    rect(ctx, o.x - 8 * o.s, o.y + 17 * o.s, 16 * o.s, 6 * o.s, '#8a5a1e');
    line(ctx, o.x, o.y + 23 * o.s, o.x, o.y + 33 * o.s, 3 * o.s, '#d1495b');
  },
  planet(ctx, o) {
    circle(ctx, o.x, o.y, 27 * o.s, o.color);
    ellipse(ctx, o.x - 8 * o.s, o.y - 8 * o.s, 10 * o.s, 6 * o.s, shade(o.color, 40));
    ellipse(ctx, o.x + 9 * o.s, o.y + 10 * o.s, 8 * o.s, 5 * o.s, shade(o.color, -30));
    ctx.strokeStyle = shade(o.color, 62);
    ctx.lineWidth = 6 * o.s;
    ctx.beginPath();
    ctx.ellipse(o.x, o.y + 4 * o.s, 46 * o.s, 12 * o.s, -0.32, 0, Math.PI * 2);
    ctx.stroke();
  },
  satellite(ctx, o) {
    const d = o.flip ? -1 : 1;
    rrect(ctx, o.x - 13 * o.s, o.y - 10 * o.s, 26 * o.s, 20 * o.s, 4 * o.s, '#cfd8e6');
    rect(ctx, o.x - 44 * d * o.s - (d < 0 ? 0 : 0), o.y - 8 * o.s, 28 * o.s, 16 * o.s, '#35507a');
    rect(ctx, o.x + 16 * d * o.s - (d < 0 ? 28 * o.s : 0), o.y - 8 * o.s, 28 * o.s, 16 * o.s, '#35507a');
    for (let i = 1; i < 4; i++) {
      line(ctx, o.x - 44 * d * o.s + i * 7 * d * o.s, o.y - 8 * o.s,
        o.x - 44 * d * o.s + i * 7 * d * o.s, o.y + 8 * o.s, 1.6 * o.s, '#7ea8c9');
    }
    circle(ctx, o.x, o.y, 5 * o.s, o.color);
    line(ctx, o.x, o.y - 10 * o.s, o.x + 8 * d * o.s, o.y - 24 * o.s, 2.5 * o.s, '#cfd8e6');
    circle(ctx, o.x + 8 * d * o.s, o.y - 25 * o.s, 3.4 * o.s, '#e4572e');
  },
  comet(ctx, o) {
    const d = o.flip ? -1 : 1;
    for (let i = 0; i < 4; i++) {
      line(ctx, o.x - 6 * d * o.s, o.y + (i - 1.5) * 5 * o.s,
        o.x - (44 + i * 7) * d * o.s, o.y + (i - 1.5) * 9 * o.s - 12 * o.s,
        (5 - i) * o.s, 'rgba(160,220,255,0.75)');
    }
    circle(ctx, o.x, o.y, 12 * o.s, shade(o.color, 52));
    circle(ctx, o.x - 3 * o.s, o.y - 3 * o.s, 5 * o.s, '#ffffff');
  },
  fish(ctx, o) {
    const d = o.flip ? -1 : 1;
    ellipse(ctx, o.x, o.y, 25 * o.s, 14 * o.s, o.color);
    tri(ctx, o.x - 20 * d * o.s, o.y,
      o.x - 38 * d * o.s, o.y - 14 * o.s,
      o.x - 38 * d * o.s, o.y + 14 * o.s, shade(o.color, -30));
    if (o.variant === 0) {
      for (let i = -1; i <= 1; i++) {
        rect(ctx, o.x + i * 11 * d * o.s - 3 * o.s, o.y - 13 * o.s, 6 * o.s, 26 * o.s, 'rgba(255,255,255,0.55)');
      }
    } else if (o.variant === 1) {
      for (let i = 0; i < 5; i++) {
        circle(ctx, o.x + (i * 9 - 14) * d * o.s, o.y + (i % 2 ? -5 : 5) * o.s, 3.4 * o.s, 'rgba(255,255,255,0.75)');
      }
    } else {
      ellipse(ctx, o.x + 2 * d * o.s, o.y + 5 * o.s, 17 * o.s, 7 * o.s, 'rgba(255,255,255,0.5)');
    }
    tri(ctx, o.x - 2 * d * o.s, o.y - 12 * o.s,
      o.x + 9 * d * o.s, o.y - 21 * o.s,
      o.x + 11 * d * o.s, o.y - 9 * o.s, shade(o.color, 28));
    circle(ctx, o.x + 15 * d * o.s, o.y - 4 * o.s, 3.4 * o.s, '#12303f');
  },
  bubble(ctx, o) {
    ctx.strokeStyle = shade(o.color, 44);
    ctx.lineWidth = 2.4 * o.s;
    ctx.beginPath();
    ctx.arc(o.x, o.y, 12 * o.s, 0, Math.PI * 2);
    ctx.stroke();
    circle(ctx, o.x - 4 * o.s, o.y - 5 * o.s, 3 * o.s, 'rgba(255,255,255,0.9)');
  },
  jellyfish(ctx, o) {
    ctx.fillStyle = o.color;
    ctx.beginPath();
    ctx.arc(o.x, o.y - 6 * o.s, 21 * o.s, Math.PI, 0);
    ctx.quadraticCurveTo(o.x + 12 * o.s, o.y + 8 * o.s, o.x, o.y + 3 * o.s);
    ctx.quadraticCurveTo(o.x - 12 * o.s, o.y + 8 * o.s, o.x - 21 * o.s, o.y - 6 * o.s);
    ctx.fill();
    for (let i = -2; i <= 2; i++) {
      ctx.strokeStyle = shade(o.color, 26);
      ctx.lineWidth = 3.4 * o.s;
      ctx.beginPath();
      ctx.moveTo(o.x + i * 8 * o.s, o.y + 4 * o.s);
      ctx.quadraticCurveTo(o.x + i * 11 * o.s, o.y + 18 * o.s, o.x + i * 7 * o.s, o.y + 31 * o.s);
      ctx.stroke();
    }
    circle(ctx, o.x - 6 * o.s, o.y - 13 * o.s, 3.4 * o.s, 'rgba(255,255,255,0.75)');
    circle(ctx, o.x + 7 * o.s, o.y - 9 * o.s, 2.6 * o.s, 'rgba(255,255,255,0.75)');
  },
  turtle(ctx, o) {
    const d = o.flip ? -1 : 1;
    ellipse(ctx, o.x, o.y, 29 * o.s, 18 * o.s, o.color);
    ellipse(ctx, o.x, o.y - 2 * o.s, 20 * o.s, 12 * o.s, shade(o.color, -34));
    for (let i = -1; i <= 1; i++) {
      circle(ctx, o.x + i * 12 * o.s, o.y - 3 * o.s, 5 * o.s, shade(o.color, 22));
    }
    circle(ctx, o.x + 32 * d * o.s, o.y - 4 * o.s, 8 * o.s, shade(o.color, 34));
    circle(ctx, o.x + 35 * d * o.s, o.y - 7 * o.s, 2 * o.s, '#12303f');
    ellipse(ctx, o.x + 18 * d * o.s, o.y + 16 * o.s, 11 * o.s, 5 * o.s, shade(o.color, 20));
    ellipse(ctx, o.x - 18 * d * o.s, o.y + 16 * o.s, 11 * o.s, 5 * o.s, shade(o.color, 20));
  },
  balloon(ctx, o) {
    for (let i = -2; i <= 2; i++) {
      ctx.fillStyle = i % 2 === 0 ? o.color : '#f6f0e6';
      ctx.beginPath();
      ctx.ellipse(o.x + i * 10 * o.s, o.y - 12 * o.s, 11 * o.s, 27 * o.s, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    if (o.variant === 1) starPath(ctx, o.x, o.y - 14 * o.s, 11 * o.s, '#ffd166');
    line(ctx, o.x - 13 * o.s, o.y + 10 * o.s, o.x - 8 * o.s, o.y + 28 * o.s, 2 * o.s, '#6d4c41');
    line(ctx, o.x + 13 * o.s, o.y + 10 * o.s, o.x + 8 * o.s, o.y + 28 * o.s, 2 * o.s, '#6d4c41');
    rrect(ctx, o.x - 11 * o.s, o.y + 27 * o.s, 22 * o.s, 15 * o.s, 3 * o.s, '#a9714b');
  },
  house(ctx, o) {
    const d = o.flip ? -1 : 1;
    shadow(ctx, { ...o, y: o.y + 44 * o.s }, 54);
    rect(ctx, o.x - 42 * o.s, o.y - 8 * o.s, 84 * o.s, 54 * o.s, '#f6f0e6');
    rect(ctx, o.x - 42 * o.s, o.y - 8 * o.s, 84 * o.s, 10 * o.s, shade(o.color, 44));
    tri(ctx, o.x - 52 * o.s, o.y - 6 * o.s, o.x + 52 * o.s, o.y - 6 * o.s,
      o.x, o.y - 52 * o.s, o.color);
    rect(ctx, o.x + 24 * d * o.s, o.y - 46 * o.s, 12 * o.s, 26 * o.s, '#9a6a52');
    rrect(ctx, o.x - 11 * d * o.s - 10 * o.s, o.y + 12 * o.s, 20 * o.s, 34 * o.s, 8 * o.s, shade(o.color, -26));
    circle(ctx, o.x - 11 * d * o.s + 5 * d * o.s, o.y + 30 * o.s, 2.6 * o.s, '#ffd166');
    const wins = o.variant === 0 ? [-30, 22] : o.variant === 1 ? [-30, 0, 30] : [26];
    for (const wx of wins) {
      rect(ctx, o.x + wx * d * o.s - 9 * o.s, o.y + 6 * o.s, 18 * o.s, 18 * o.s, '#ffe9a8');
      rect(ctx, o.x + wx * d * o.s - 1.5 * o.s, o.y + 6 * o.s, 3 * o.s, 18 * o.s, '#8a5a1e');
      rect(ctx, o.x + wx * d * o.s - 9 * o.s, o.y + 13.5 * o.s, 18 * o.s, 3 * o.s, '#8a5a1e');
    }
    if (o.variant === 2) {
      circle(ctx, o.x, o.y - 24 * o.s, 9 * o.s, '#ffe9a8');
      ctx.strokeStyle = '#8a5a1e';
      ctx.lineWidth = 3 * o.s;
      ctx.beginPath();
      ctx.arc(o.x, o.y - 24 * o.s, 9 * o.s, 0, Math.PI * 2);
      ctx.stroke();
    }
  },
  shop(ctx, o) {
    const d = o.flip ? -1 : 1;
    shadow(ctx, { ...o, y: o.y + 52 * o.s }, 60);
    rect(ctx, o.x - 50 * o.s, o.y - 34 * o.s, 100 * o.s, 88 * o.s, '#f2e3c9');
    rect(ctx, o.x - 50 * o.s, o.y - 34 * o.s, 100 * o.s, 16 * o.s, o.color);
    // Striped awning; variant changes the stripe count.
    const stripes = o.variant === 0 ? 6 : o.variant === 1 ? 4 : 8;
    for (let i = 0; i < stripes; i++) {
      ctx.fillStyle = i % 2 === 0 ? o.color : '#f6f0e6';
      const ax = o.x - 54 * o.s + (i * 108 * o.s) / stripes;
      ctx.beginPath();
      ctx.moveTo(ax, o.y - 14 * o.s);
      ctx.lineTo(ax + (108 * o.s) / stripes, o.y - 14 * o.s);
      ctx.lineTo(ax + (108 * o.s) / stripes - 4 * o.s, o.y + 6 * o.s);
      ctx.lineTo(ax + 4 * o.s, o.y + 6 * o.s);
      ctx.closePath();
      ctx.fill();
    }
    rect(ctx, o.x - 40 * d * o.s - 16 * o.s, o.y + 14 * o.s, 34 * o.s, 30 * o.s, '#bfe3ea');
    rrect(ctx, o.x + 26 * d * o.s - 12 * o.s, o.y + 12 * o.s, 24 * o.s, 42 * o.s, 4 * o.s, shade(o.color, -30));
    circle(ctx, o.x + 26 * d * o.s + 6 * d * o.s, o.y + 34 * o.s, 2.6 * o.s, '#ffd166');
    circle(ctx, o.x, o.y - 26 * o.s, 6 * o.s, '#ffd166');
  },
  church(ctx, o) {
    shadow(ctx, { ...o, y: o.y + 66 * o.s }, 48);
    rect(ctx, o.x - 38 * o.s, o.y - 6 * o.s, 76 * o.s, 72 * o.s, '#f6f0e6');
    tri(ctx, o.x - 46 * o.s, o.y - 4 * o.s, o.x + 46 * o.s, o.y - 4 * o.s,
      o.x, o.y - 44 * o.s, o.color);
    rect(ctx, o.x - 13 * o.s, o.y - 74 * o.s, 26 * o.s, 44 * o.s, '#f6f0e6');
    tri(ctx, o.x - 18 * o.s, o.y - 72 * o.s, o.x + 18 * o.s, o.y - 72 * o.s,
      o.x, o.y - 104 * o.s, shade(o.color, -18));
    line(ctx, o.x, o.y - 104 * o.s, o.x, o.y - 118 * o.s, 3.4 * o.s, '#ffd166');
    line(ctx, o.x - 7 * o.s, o.y - 112 * o.s, o.x + 7 * o.s, o.y - 112 * o.s, 3.4 * o.s, '#ffd166');
    const wins = o.variant === 0 ? [-22, 22] : o.variant === 1 ? [0] : [-22, 0, 22];
    for (const wx of wins) {
      rrect(ctx, o.x + wx * o.s - 8 * o.s, o.y + 12 * o.s, 16 * o.s, 30 * o.s, 8 * o.s, '#ffe9a8');
    }
    rrect(ctx, o.x - 10 * o.s, o.y + 34 * o.s, 20 * o.s, 32 * o.s, 9 * o.s, shade(o.color, -26));
  },
  boat(ctx, o) {
    const d = o.flip ? -1 : 1;
    ellipse(ctx, o.x, o.y + 34 * o.s, 52 * o.s, 8 * o.s, 'rgba(255,255,255,0.25)');
    ctx.fillStyle = o.color;
    ctx.beginPath();
    ctx.moveTo(o.x - 50 * d * o.s, o.y + 8 * o.s);
    ctx.lineTo(o.x + 52 * d * o.s, o.y + 8 * o.s);
    ctx.lineTo(o.x + 36 * d * o.s, o.y + 32 * o.s);
    ctx.lineTo(o.x - 34 * d * o.s, o.y + 32 * o.s);
    ctx.closePath();
    ctx.fill();
    if (o.variant === 0) rect(ctx, o.x - 46 * o.s, o.y + 15 * o.s, 94 * o.s, 6 * o.s, 'rgba(255,255,255,0.65)');
    if (o.variant === 1) {
      for (let i = -2; i <= 2; i++) circle(ctx, o.x + i * 18 * o.s, o.y + 19 * o.s, 4 * o.s, '#f6f0e6');
    }
    line(ctx, o.x, o.y + 8 * o.s, o.x, o.y - 58 * o.s, 4.5 * o.s, '#6d4c41');
    tri(ctx, o.x + 4 * d * o.s, o.y - 56 * o.s, o.x + 4 * d * o.s, o.y + 2 * o.s,
      o.x + 42 * d * o.s, o.y + 2 * o.s, '#f6f0e6');
    tri(ctx, o.x - 4 * d * o.s, o.y - 48 * o.s, o.x - 4 * d * o.s, o.y + 2 * o.s,
      o.x - 30 * d * o.s, o.y + 2 * o.s, shade(o.color, 52));
    tri(ctx, o.x, o.y - 58 * o.s, o.x, o.y - 44 * o.s,
      o.x + 20 * d * o.s, o.y - 51 * o.s, '#d1495b');
  },
  lighthouse(ctx, o) {
    shadow(ctx, { ...o, y: o.y + 72 * o.s }, 34);
    for (let i = 0; i < 4; i++) {
      const wTop = (30 - i * 2.4) * o.s;
      const wBot = (33 - i * 2.4) * o.s;
      const yTop = o.y + 70 * o.s - (i + 1) * 30 * o.s;
      const yBot = o.y + 70 * o.s - i * 30 * o.s;
      ctx.fillStyle = i % 2 === 0 ? o.color : '#f6f0e6';
      ctx.beginPath();
      ctx.moveTo(o.x - wBot, yBot);
      ctx.lineTo(o.x + wBot, yBot);
      ctx.lineTo(o.x + wTop, yTop);
      ctx.lineTo(o.x - wTop, yTop);
      ctx.closePath();
      ctx.fill();
    }
    rect(ctx, o.x - 20 * o.s, o.y - 62 * o.s, 40 * o.s, 14 * o.s, '#2b2b3d');
    rect(ctx, o.x - 13 * o.s, o.y - 80 * o.s, 26 * o.s, 19 * o.s, '#ffe9a8');
    tri(ctx, o.x - 18 * o.s, o.y - 79 * o.s, o.x + 18 * o.s, o.y - 79 * o.s,
      o.x, o.y - 98 * o.s, '#2b2b3d');
    rrect(ctx, o.x - 8 * o.s, o.y + 40 * o.s, 16 * o.s, 30 * o.s, 7 * o.s, '#2b2b3d');
  },
  lamp(ctx, o) {
    shadow(ctx, { ...o, y: o.y + 50 * o.s }, 22);
    line(ctx, o.x, o.y + 50 * o.s, o.x, o.y - 34 * o.s, 6 * o.s, '#2b2b3d');
    ellipse(ctx, o.x, o.y + 52 * o.s, 15 * o.s, 5 * o.s, '#2b2b3d');
    circle(ctx, o.x, o.y - 44 * o.s, 17 * o.s, 'rgba(255,233,168,0.35)');
    circle(ctx, o.x, o.y - 44 * o.s, 11 * o.s, o.color);
    tri(ctx, o.x - 15 * o.s, o.y - 50 * o.s, o.x + 15 * o.s, o.y - 50 * o.s,
      o.x, o.y - 64 * o.s, '#2b2b3d');
  },
  tree(ctx, o) {
    shadow(ctx, { ...o, y: o.y + 58 * o.s }, 40);
    rect(ctx, o.x - 6 * o.s, o.y + 16 * o.s, 12 * o.s, 42 * o.s, '#7d4f30');
    circle(ctx, o.x, o.y - 22 * o.s, 34 * o.s, o.color);
    circle(ctx, o.x - 26 * o.s, o.y + 2 * o.s, 24 * o.s, shade(o.color, -16));
    circle(ctx, o.x + 26 * o.s, o.y + 2 * o.s, 24 * o.s, shade(o.color, 14));
    circle(ctx, o.x, o.y - 4 * o.s, 27 * o.s, shade(o.color, 6));
    const rng = new Rng('fruit' + o.seed);
    for (let i = 0; i < 7; i++) {
      circle(ctx, o.x + rng.range(-30, 30) * o.s, o.y + rng.range(-38, 14) * o.s,
        4.4 * o.s, '#e4572e');
    }
  },
  pine(ctx, o) {
    shadow(ctx, { ...o, y: o.y + 60 * o.s }, 34);
    rect(ctx, o.x - 5 * o.s, o.y + 34 * o.s, 10 * o.s, 26 * o.s, '#6d4c41');
    for (let i = 0; i < 3; i++) {
      const w = (40 - i * 10) * o.s;
      const yBase = o.y + 40 * o.s - i * 30 * o.s;
      tri(ctx, o.x - w, yBase, o.x + w, yBase, o.x, yBase - 44 * o.s,
        i % 2 ? shade(o.color, 12) : o.color);
      ellipse(ctx, o.x, yBase - 40 * o.s, 9 * o.s, 4.5 * o.s, 'rgba(255,255,255,0.85)');
    }
  },
  palm(ctx, o) {
    shadow(ctx, { ...o, y: o.y + 64 * o.s }, 38);
    ctx.strokeStyle = '#8a5a3b';
    ctx.lineWidth = 11 * o.s;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(o.x, o.y + 64 * o.s);
    ctx.quadraticCurveTo(o.x + 6 * o.s, o.y + 10 * o.s, o.x + 22 * o.s, o.y - 34 * o.s);
    ctx.stroke();
    for (let i = 0; i < 6; i++) {
      const a = Math.PI * (0.08 + i * 0.17);
      const tipX = o.x + 22 * o.s + Math.cos(a) * 52 * o.s * (i < 3 ? 1 : -1) * 0.9;
      const tipY = o.y - 34 * o.s - Math.sin(a) * 26 * o.s + 16 * o.s;
      ctx.strokeStyle = o.color;
      ctx.lineWidth = 7 * o.s;
      ctx.beginPath();
      ctx.moveTo(o.x + 22 * o.s, o.y - 34 * o.s);
      ctx.quadraticCurveTo(o.x + 22 * o.s + (tipX - o.x) * 0.5, o.y - 62 * o.s, tipX, tipY);
      ctx.stroke();
    }
    circle(ctx, o.x + 16 * o.s, o.y - 28 * o.s, 7 * o.s, '#6d4c41');
    circle(ctx, o.x + 29 * o.s, o.y - 26 * o.s, 7 * o.s, '#6d4c41');
  },
  tent(ctx, o) {
    const d = o.flip ? -1 : 1;
    shadow(ctx, { ...o, y: o.y + 38 * o.s }, 58);
    tri(ctx, o.x - 56 * o.s, o.y + 38 * o.s, o.x + 56 * o.s, o.y + 38 * o.s,
      o.x, o.y - 42 * o.s, o.color);
    if (o.variant === 0) {
      tri(ctx, o.x - 56 * o.s, o.y + 38 * o.s, o.x, o.y - 42 * o.s,
        o.x, o.y + 38 * o.s, shade(o.color, -26));
    } else if (o.variant === 1) {
      for (let i = 1; i <= 3; i++) {
        const t = i / 4;
        line(ctx, o.x - 56 * o.s + 56 * t * o.s, o.y + 38 * o.s - 80 * t * o.s,
          o.x + 56 * o.s - 56 * t * o.s, o.y + 38 * o.s - 80 * t * o.s,
          5 * o.s, 'rgba(246,240,230,0.8)');
      }
    }
    tri(ctx, o.x - 17 * d * o.s, o.y + 38 * o.s, o.x + 17 * d * o.s, o.y + 38 * o.s,
      o.x, o.y - 6 * o.s, '#3d2b1f');
    tri(ctx, o.x, o.y - 42 * o.s, o.x, o.y - 58 * o.s,
      o.x + 22 * d * o.s, o.y - 50 * o.s, '#ffd166');
  },
  cactus(ctx, o) {
    shadow(ctx, { ...o, y: o.y + 46 * o.s }, 26);
    rrect(ctx, o.x - 11 * o.s, o.y - 46 * o.s, 22 * o.s, 92 * o.s, 11 * o.s, o.color);
    rrect(ctx, o.x - 30 * o.s, o.y - 22 * o.s, 13 * o.s, 34 * o.s, 6 * o.s, shade(o.color, -12));
    rrect(ctx, o.x + 17 * o.s, o.y - 32 * o.s, 13 * o.s, 40 * o.s, 6 * o.s, shade(o.color, 10));
    rect(ctx, o.x - 30 * o.s, o.y + 4 * o.s, 20 * o.s, 11 * o.s, shade(o.color, -12));
    rect(ctx, o.x + 10 * o.s, o.y, 20 * o.s, 11 * o.s, shade(o.color, 10));
    circle(ctx, o.x, o.y - 50 * o.s, 7 * o.s, '#ef476f');
    circle(ctx, o.x, o.y - 50 * o.s, 3.4 * o.s, '#ffd166');
  },
  rocket(ctx, o) {
    shadow(ctx, { ...o, y: o.y + 66 * o.s }, 36);
    ellipse(ctx, o.x, o.y + 62 * o.s, 30 * o.s, 9 * o.s, 'rgba(255,255,255,0.35)');
    ctx.fillStyle = '#e8f1ff';
    ctx.beginPath();
    ctx.moveTo(o.x - 19 * o.s, o.y + 44 * o.s);
    ctx.quadraticCurveTo(o.x - 21 * o.s, o.y - 30 * o.s, o.x, o.y - 72 * o.s);
    ctx.quadraticCurveTo(o.x + 21 * o.s, o.y - 30 * o.s, o.x + 19 * o.s, o.y + 44 * o.s);
    ctx.closePath();
    ctx.fill();
    tri(ctx, o.x - 18 * o.s, o.y + 16 * o.s, o.x - 38 * o.s, o.y + 52 * o.s,
      o.x - 16 * o.s, o.y + 50 * o.s, o.color);
    tri(ctx, o.x + 18 * o.s, o.y + 16 * o.s, o.x + 38 * o.s, o.y + 52 * o.s,
      o.x + 16 * o.s, o.y + 50 * o.s, o.color);
    rect(ctx, o.x - 19 * o.s, o.y + 34 * o.s, 38 * o.s, 10 * o.s, o.color);
    circle(ctx, o.x, o.y - 18 * o.s, 11 * o.s, '#4ea5d9');
    circle(ctx, o.x, o.y - 18 * o.s, 11 * o.s, 'rgba(0,0,0,0)');
    ctx.strokeStyle = '#35507a';
    ctx.lineWidth = 3.4 * o.s;
    ctx.beginPath();
    ctx.arc(o.x, o.y - 18 * o.s, 11 * o.s, 0, Math.PI * 2);
    ctx.stroke();
    circle(ctx, o.x - 4 * o.s, o.y - 22 * o.s, 3.6 * o.s, 'rgba(255,255,255,0.9)');
    if (o.variant === 1) starPath(ctx, o.x, o.y + 14 * o.s, 9 * o.s, '#ffd166');
  },
  dome(ctx, o) {
    shadow(ctx, { ...o, y: o.y + 38 * o.s }, 58);
    ctx.fillStyle = 'rgba(190,225,245,0.55)';
    ctx.beginPath();
    ctx.arc(o.x, o.y + 38 * o.s, 56 * o.s, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = o.color;
    ctx.lineWidth = 4 * o.s;
    ctx.beginPath();
    ctx.arc(o.x, o.y + 38 * o.s, 56 * o.s, Math.PI, 0);
    ctx.stroke();
    line(ctx, o.x - 56 * o.s, o.y + 38 * o.s, o.x + 56 * o.s, o.y + 38 * o.s, 5 * o.s, o.color);
    const wins = o.variant === 0 ? [-30, 0, 30] : o.variant === 1 ? [-18, 18] : [0];
    for (const wx of wins) {
      circle(ctx, o.x + wx * o.s, o.y + 8 * o.s, 9 * o.s, '#ffe9a8');
    }
    rrect(ctx, o.x - 11 * o.s, o.y + 12 * o.s, 22 * o.s, 26 * o.s, 9 * o.s, shade(o.color, -20));
    circle(ctx, o.x + 30 * o.s, o.y - 26 * o.s, 5 * o.s, 'rgba(255,255,255,0.85)');
  },
  tower(ctx, o) {
    shadow(ctx, { ...o, y: o.y + 66 * o.s }, 30);
    rect(ctx, o.x - 20 * o.s, o.y - 40 * o.s, 40 * o.s, 106 * o.s, '#aebbd2');
    rect(ctx, o.x - 20 * o.s, o.y - 40 * o.s, 40 * o.s, 14 * o.s, o.color);
    for (let i = 0; i < 3; i++) {
      rect(ctx, o.x - 11 * o.s, o.y - 16 * o.s + i * 28 * o.s, 22 * o.s, 15 * o.s, '#ffe9a8');
    }
    line(ctx, o.x, o.y - 40 * o.s, o.x, o.y - 76 * o.s, 4 * o.s, '#cfd8e6');
    circle(ctx, o.x, o.y - 79 * o.s, 5.4 * o.s, '#e4572e');
    ctx.strokeStyle = 'rgba(232,241,255,0.65)';
    ctx.lineWidth = 3 * o.s;
    for (let i = 1; i <= 2; i++) {
      ctx.beginPath();
      ctx.arc(o.x, o.y - 79 * o.s, i * 13 * o.s, -0.9, 0.9);
      ctx.stroke();
    }
  },
  coral(ctx, o) {
    shadow(ctx, { ...o, y: o.y + 42 * o.s }, 38);
    ctx.strokeStyle = o.color;
    ctx.lineCap = 'round';
    const branch = (x, y, len, angle, width, depth) => {
      const x2 = x + Math.cos(angle) * len;
      const y2 = y + Math.sin(angle) * len;
      line(ctx, x, y, x2, y2, width, depth % 2 ? shade(o.color, 18) : o.color);
      circle(ctx, x2, y2, width * 0.62, shade(o.color, 34));
      if (depth <= 0) return;
      branch(x2, y2, len * 0.72, angle - 0.55, width * 0.72, depth - 1);
      branch(x2, y2, len * 0.72, angle + 0.5, width * 0.72, depth - 1);
    };
    branch(o.x, o.y + 42 * o.s, 34 * o.s, -Math.PI / 2, 11 * o.s, 3);
  },
  castle(ctx, o) {
    shadow(ctx, { ...o, y: o.y + 50 * o.s }, 52);
    rect(ctx, o.x - 44 * o.s, o.y - 16 * o.s, 88 * o.s, 66 * o.s, '#e8dcc4');
    rect(ctx, o.x - 50 * o.s, o.y - 44 * o.s, 26 * o.s, 94 * o.s, '#dcc9a4');
    rect(ctx, o.x + 24 * o.s, o.y - 44 * o.s, 26 * o.s, 94 * o.s, '#dcc9a4');
    tri(ctx, o.x - 55 * o.s, o.y - 42 * o.s, o.x - 19 * o.s, o.y - 42 * o.s,
      o.x - 37 * o.s, o.y - 72 * o.s, o.color);
    tri(ctx, o.x + 19 * o.s, o.y - 42 * o.s, o.x + 55 * o.s, o.y - 42 * o.s,
      o.x + 37 * o.s, o.y - 72 * o.s, o.color);
    rrect(ctx, o.x - 13 * o.s, o.y + 14 * o.s, 26 * o.s, 36 * o.s, 12 * o.s, '#5b4632');
    circle(ctx, o.x - 37 * o.s, o.y - 20 * o.s, 6 * o.s, '#ffe9a8');
    circle(ctx, o.x + 37 * o.s, o.y - 20 * o.s, 6 * o.s, '#ffe9a8');
    circle(ctx, o.x, o.y - 2 * o.s, 7 * o.s, '#ffe9a8');
  },
  kelp(ctx, o) {
    for (let i = -1; i <= 1; i++) {
      ctx.strokeStyle = i === 0 ? o.color : shade(o.color, -22);
      ctx.lineWidth = 8 * o.s;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(o.x + i * 13 * o.s, o.y + 62 * o.s);
      ctx.quadraticCurveTo(o.x + i * 22 * o.s, o.y, o.x + i * 10 * o.s, o.y - 62 * o.s);
      ctx.stroke();
      ellipse(ctx, o.x + i * 16 * o.s, o.y - 24 * o.s, 10 * o.s, 5 * o.s, shade(o.color, 26));
    }
  },
  rock(ctx, o) {
    shadow(ctx, { ...o, y: o.y + 22 * o.s }, 40);
    ctx.fillStyle = o.color;
    ctx.beginPath();
    ctx.moveTo(o.x - 38 * o.s, o.y + 22 * o.s);
    ctx.lineTo(o.x - 26 * o.s, o.y - 12 * o.s);
    ctx.lineTo(o.x - 4 * o.s, o.y - 24 * o.s);
    ctx.lineTo(o.x + 24 * o.s, o.y - 16 * o.s);
    ctx.lineTo(o.x + 38 * o.s, o.y + 22 * o.s);
    ctx.closePath();
    ctx.fill();
    tri(ctx, o.x - 26 * o.s, o.y - 12 * o.s, o.x - 4 * o.s, o.y - 24 * o.s,
      o.x - 2 * o.s, o.y + 20 * o.s, shade(o.color, 26));
  },
  window(ctx, o) {
    rrect(ctx, o.x - 44 * o.s, o.y - 52 * o.s, 88 * o.s, 104 * o.s, 8 * o.s, o.color);
    rect(ctx, o.x - 36 * o.s, o.y - 44 * o.s, 72 * o.s, 88 * o.s, '#bfe3ea');
    circle(ctx, o.x + 16 * o.s, o.y - 24 * o.s, 12 * o.s, '#ffd97a');
    ellipse(ctx, o.x - 14 * o.s, o.y - 18 * o.s, 20 * o.s, 8 * o.s, 'rgba(255,255,255,0.9)');
    ellipse(ctx, o.x, o.y + 38 * o.s, 44 * o.s, 14 * o.s, '#7fb069');
    line(ctx, o.x, o.y - 44 * o.s, o.x, o.y + 44 * o.s, 5 * o.s, '#7d4f30');
    line(ctx, o.x - 36 * o.s, o.y, o.x + 36 * o.s, o.y, 5 * o.s, '#7d4f30');
    rect(ctx, o.x - 48 * o.s, o.y + 50 * o.s, 96 * o.s, 8 * o.s, '#9a6a52');
  },
  clock(ctx, o) {
    circle(ctx, o.x, o.y, 27 * o.s, o.color);
    circle(ctx, o.x, o.y, 21 * o.s, '#fff8e7');
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      circle(ctx, o.x + Math.cos(a) * 16.5 * o.s, o.y + Math.sin(a) * 16.5 * o.s,
        1.8 * o.s, '#5b4632');
    }
    const rng = new Rng('clock' + o.seed);
    const ha = rng.range(0, Math.PI * 2);
    const ma = rng.range(0, Math.PI * 2);
    line(ctx, o.x, o.y, o.x + Math.cos(ha) * 11 * o.s, o.y + Math.sin(ha) * 11 * o.s, 4 * o.s, '#2b2b3d');
    line(ctx, o.x, o.y, o.x + Math.cos(ma) * 16 * o.s, o.y + Math.sin(ma) * 16 * o.s, 3 * o.s, '#2b2b3d');
    circle(ctx, o.x, o.y, 3 * o.s, o.color);
  },
  shelf(ctx, o) {
    shadow(ctx, { ...o, y: o.y + 40 * o.s }, 60);
    rect(ctx, o.x - 58 * o.s, o.y + 30 * o.s, 116 * o.s, 9 * o.s, '#7d4f30');
    rect(ctx, o.x - 58 * o.s, o.y - 16 * o.s, 116 * o.s, 9 * o.s, '#7d4f30');
    const rng = new Rng('shelf' + o.seed + ':' + o.variant);
    for (const shelfY of [o.y + 30 * o.s, o.y - 16 * o.s]) {
      let x = o.x - 50 * o.s;
      while (x < o.x + 38 * o.s) {
        const w = rng.range(11, 19) * o.s;
        const h = rng.range(24, 40) * o.s;
        rrect(ctx, x, shelfY - h, w, h, 3 * o.s,
          rng.pick([o.color, shade(o.color, 40), '#f6f0e6', '#2a9d8f', '#e9c46a']));
        x += w + rng.range(3, 9) * o.s;
      }
    }
  },
  stove(ctx, o) {
    shadow(ctx, { ...o, y: o.y + 44 * o.s }, 46);
    rrect(ctx, o.x - 42 * o.s, o.y - 30 * o.s, 84 * o.s, 74 * o.s, 7 * o.s, '#e8e2d4');
    rect(ctx, o.x - 42 * o.s, o.y - 30 * o.s, 84 * o.s, 16 * o.s, '#2b2b3d');
    for (let i = 0; i < 4; i++) {
      circle(ctx, o.x + (i * 21 - 31) * o.s, o.y - 22 * o.s, 5 * o.s, o.color);
    }
    rrect(ctx, o.x - 30 * o.s, o.y - 4 * o.s, 60 * o.s, 36 * o.s, 6 * o.s, '#3d3d52');
    rect(ctx, o.x - 30 * o.s, o.y - 10 * o.s, 60 * o.s, 6 * o.s, '#9aa3b2');
    ellipse(ctx, o.x, o.y - 40 * o.s, 22 * o.s, 9 * o.s, o.color);
    rect(ctx, o.x - 20 * o.s, o.y - 52 * o.s, 40 * o.s, 13 * o.s, shade(o.color, -20));
    circle(ctx, o.x, o.y - 56 * o.s, 5 * o.s, '#2b2b3d');
  },
  fridge(ctx, o) {
    shadow(ctx, { ...o, y: o.y + 66 * o.s }, 40);
    rrect(ctx, o.x - 36 * o.s, o.y - 66 * o.s, 72 * o.s, 132 * o.s, 9 * o.s, o.color);
    line(ctx, o.x - 36 * o.s, o.y - 22 * o.s, o.x + 36 * o.s, o.y - 22 * o.s, 4 * o.s, shade(o.color, -34));
    line(ctx, o.x + 26 * o.s, o.y - 56 * o.s, o.x + 26 * o.s, o.y - 32 * o.s, 5 * o.s, shade(o.color, -44));
    line(ctx, o.x + 26 * o.s, o.y - 12 * o.s, o.x + 26 * o.s, o.y + 20 * o.s, 5 * o.s, shade(o.color, -44));
    const magnets = o.variant === 0 ? 3 : o.variant === 1 ? 6 : 1;
    const rng = new Rng('magnet' + o.seed);
    for (let i = 0; i < magnets; i++) {
      circle(ctx, o.x + rng.range(-24, 14) * o.s, o.y + rng.range(-56, 44) * o.s,
        5 * o.s, rng.pick(['#ef476f', '#ffd166', '#06d6a0', '#118ab2']));
    }
    if (o.variant === 2) rect(ctx, o.x - 22 * o.s, o.y - 8 * o.s, 30 * o.s, 40 * o.s, '#fff8e7');
  },
  table(ctx, o) {
    shadow(ctx, { ...o, y: o.y + 30 * o.s }, 60);
    rect(ctx, o.x - 48 * o.s, o.y + 4 * o.s, 9 * o.s, 28 * o.s, '#7d4f30');
    rect(ctx, o.x + 39 * o.s, o.y + 4 * o.s, 9 * o.s, 28 * o.s, '#7d4f30');
    rrect(ctx, o.x - 58 * o.s, o.y - 8 * o.s, 116 * o.s, 13 * o.s, 5 * o.s, '#a9714b');
    ellipse(ctx, o.x - 26 * o.s, o.y - 12 * o.s, 17 * o.s, 5 * o.s, '#f6f0e6');
    circle(ctx, o.x - 26 * o.s, o.y - 15 * o.s, 7 * o.s, o.color);
    rrect(ctx, o.x + 16 * o.s, o.y - 30 * o.s, 15 * o.s, 22 * o.s, 4 * o.s, '#2a9d8f');
    circle(ctx, o.x + 38 * o.s, o.y - 16 * o.s, 8 * o.s, '#e4572e');
    line(ctx, o.x + 38 * o.s, o.y - 23 * o.s, o.x + 42 * o.s, o.y - 30 * o.s, 3 * o.s, '#5a9367');
  },
  fence(ctx, o) {
    shadow(ctx, { ...o, y: o.y + 22 * o.s }, 56);
    rect(ctx, o.x - 54 * o.s, o.y - 6 * o.s, 108 * o.s, 7 * o.s, shade(o.color, -10));
    rect(ctx, o.x - 54 * o.s, o.y + 10 * o.s, 108 * o.s, 7 * o.s, shade(o.color, -10));
    for (let i = 0; i < 6; i++) {
      const x = o.x + (i * 20 - 50) * o.s;
      rect(ctx, x, o.y - 20 * o.s, 11 * o.s, 42 * o.s, o.color);
      tri(ctx, x, o.y - 20 * o.s, x + 11 * o.s, o.y - 20 * o.s, x + 5.5 * o.s, o.y - 29 * o.s, o.color);
    }
  },
  wave(ctx, o) {
    ctx.strokeStyle = shade(o.color, 66);
    ctx.lineWidth = 5 * o.s;
    ctx.lineCap = 'round';
    for (let row = 0; row < 2; row++) {
      ctx.beginPath();
      for (let i = 0; i <= 4; i++) {
        const x = o.x + (i * 17 - 34) * o.s;
        const y = o.y + row * 13 * o.s + (i % 2 ? -6 : 3) * o.s;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.quadraticCurveTo(x - 8 * o.s, y - 9 * o.s, x, y);
      }
      ctx.stroke();
    }
  },
  buoy(ctx, o) {
    ellipse(ctx, o.x, o.y + 24 * o.s, 22 * o.s, 6 * o.s, 'rgba(255,255,255,0.3)');
    tri(ctx, o.x - 16 * o.s, o.y + 22 * o.s, o.x + 16 * o.s, o.y + 22 * o.s,
      o.x + 8 * o.s, o.y - 8 * o.s, o.color);
    tri(ctx, o.x - 16 * o.s, o.y + 22 * o.s, o.x - 8 * o.s, o.y - 8 * o.s,
      o.x + 8 * o.s, o.y - 8 * o.s, shade(o.color, -24));
    rect(ctx, o.x - 12 * o.s, o.y + 6 * o.s, 24 * o.s, 7 * o.s, '#f6f0e6');
    line(ctx, o.x, o.y - 8 * o.s, o.x, o.y - 24 * o.s, 4 * o.s, '#2b2b3d');
    circle(ctx, o.x, o.y - 28 * o.s, 6 * o.s, '#ffd166');
  },
  crate(ctx, o) {
    shadow(ctx, { ...o, y: o.y + 24 * o.s }, 28);
    rect(ctx, o.x - 24 * o.s, o.y - 24 * o.s, 48 * o.s, 48 * o.s, o.color);
    rect(ctx, o.x - 24 * o.s, o.y - 24 * o.s, 48 * o.s, 9 * o.s, shade(o.color, 30));
    line(ctx, o.x - 24 * o.s, o.y - 24 * o.s, o.x + 24 * o.s, o.y + 24 * o.s, 5 * o.s, shade(o.color, -34));
    line(ctx, o.x + 24 * o.s, o.y - 24 * o.s, o.x - 24 * o.s, o.y + 24 * o.s, 5 * o.s, shade(o.color, -34));
    ctx.strokeStyle = shade(o.color, -44);
    ctx.lineWidth = 4 * o.s;
    ctx.strokeRect(o.x - 24 * o.s, o.y - 24 * o.s, 48 * o.s, 48 * o.s);
  },
  shell(ctx, o) {
    ctx.fillStyle = o.color;
    ctx.beginPath();
    ctx.arc(o.x, o.y + 8 * o.s, 19 * o.s, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    for (let i = -2; i <= 2; i++) {
      line(ctx, o.x, o.y + 8 * o.s, o.x + i * 8 * o.s, o.y - 9 * o.s + Math.abs(i) * 3 * o.s,
        3 * o.s, shade(o.color, -30));
    }
    ellipse(ctx, o.x, o.y + 10 * o.s, 12 * o.s, 5 * o.s, shade(o.color, 34));
  },
  flower(ctx, o) {
    line(ctx, o.x, o.y + 26 * o.s, o.x, o.y - 2 * o.s, 4.5 * o.s, '#3f7050');
    ellipse(ctx, o.x - 9 * o.s, o.y + 14 * o.s, 10 * o.s, 5 * o.s, '#5a9367');
    ellipse(ctx, o.x + 9 * o.s, o.y + 18 * o.s, 10 * o.s, 5 * o.s, '#5a9367');
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      ellipse(ctx, o.x + Math.cos(a) * 11 * o.s, o.y - 10 * o.s + Math.sin(a) * 11 * o.s,
        8 * o.s, 8 * o.s, o.color);
    }
    circle(ctx, o.x, o.y - 10 * o.s, 7 * o.s, '#ffd166');
  },
  mushroom(ctx, o) {
    shadow(ctx, { ...o, y: o.y + 24 * o.s }, 24);
    rrect(ctx, o.x - 8 * o.s, o.y - 2 * o.s, 16 * o.s, 26 * o.s, 6 * o.s, '#f6f0e6');
    ctx.fillStyle = o.color;
    ctx.beginPath();
    ctx.arc(o.x, o.y - 2 * o.s, 22 * o.s, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    const spots = o.variant === 0 ? 4 : o.variant === 1 ? 2 : 7;
    const rng = new Rng('shroom' + o.seed);
    for (let i = 0; i < spots; i++) {
      circle(ctx, o.x + rng.range(-15, 15) * o.s, o.y - rng.range(5, 18) * o.s,
        rng.range(2.6, 4.6) * o.s, 'rgba(255,255,255,0.9)');
    }
  },
  bush(ctx, o) {
    shadow(ctx, { ...o, y: o.y + 20 * o.s }, 36);
    circle(ctx, o.x - 20 * o.s, o.y + 4 * o.s, 19 * o.s, shade(o.color, -14));
    circle(ctx, o.x + 20 * o.s, o.y + 4 * o.s, 19 * o.s, shade(o.color, 10));
    circle(ctx, o.x, o.y - 8 * o.s, 23 * o.s, o.color);
    const rng = new Rng('berry' + o.seed);
    for (let i = 0; i < 6; i++) {
      circle(ctx, o.x + rng.range(-26, 26) * o.s, o.y + rng.range(-20, 12) * o.s,
        3.6 * o.s, '#ef476f');
    }
  },
  cat(ctx, o) {
    const d = o.flip ? -1 : 1;
    shadow(ctx, { ...o, y: o.y + 20 * o.s }, 30);
    ctx.strokeStyle = o.color;
    ctx.lineWidth = 7 * o.s;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(o.x - 20 * d * o.s, o.y + 12 * o.s);
    ctx.quadraticCurveTo(o.x - 38 * d * o.s, o.y - 6 * o.s, o.x - 30 * d * o.s, o.y - 24 * o.s);
    ctx.stroke();
    ellipse(ctx, o.x, o.y + 6 * o.s, 24 * o.s, 15 * o.s, o.color);
    circle(ctx, o.x + 20 * d * o.s, o.y - 8 * o.s, 13 * o.s, o.color);
    tri(ctx, o.x + 11 * d * o.s, o.y - 17 * o.s, o.x + 16 * d * o.s, o.y - 29 * o.s,
      o.x + 20 * d * o.s, o.y - 16 * o.s, o.color);
    tri(ctx, o.x + 22 * d * o.s, o.y - 18 * o.s, o.x + 30 * d * o.s, o.y - 28 * o.s,
      o.x + 32 * d * o.s, o.y - 14 * o.s, o.color);
    circle(ctx, o.x + 24 * d * o.s, o.y - 9 * o.s, 2.2 * o.s, '#1c1c2e');
    ellipse(ctx, o.x + 31 * d * o.s, o.y - 3 * o.s, 3 * o.s, 2.2 * o.s, '#ef476f');
    rect(ctx, o.x - 14 * o.s, o.y + 14 * o.s, 7 * o.s, 12 * o.s, shade(o.color, -18));
    rect(ctx, o.x + 10 * o.s, o.y + 14 * o.s, 7 * o.s, 12 * o.s, shade(o.color, -18));
    if (o.variant === 1) {
      for (let i = -1; i <= 1; i++) {
        line(ctx, o.x + i * 10 * o.s, o.y - 6 * o.s, o.x + i * 10 * o.s, o.y + 8 * o.s,
          4 * o.s, shade(o.color, -36));
      }
    }
  },
  stone(ctx, o) {
    shadow(ctx, { ...o, y: o.y + 13 * o.s }, 26);
    ellipse(ctx, o.x, o.y, 23 * o.s, 14 * o.s, o.color);
    ellipse(ctx, o.x - 7 * o.s, o.y - 5 * o.s, 12 * o.s, 7 * o.s, shade(o.color, 30));
  },
  barrel(ctx, o) {
    shadow(ctx, { ...o, y: o.y + 30 * o.s }, 24);
    rrect(ctx, o.x - 20 * o.s, o.y - 30 * o.s, 40 * o.s, 60 * o.s, 9 * o.s, o.color);
    rect(ctx, o.x - 20 * o.s, o.y - 16 * o.s, 40 * o.s, 7 * o.s, shade(o.color, -40));
    rect(ctx, o.x - 20 * o.s, o.y + 12 * o.s, 40 * o.s, 7 * o.s, shade(o.color, -40));
    ellipse(ctx, o.x, o.y - 30 * o.s, 20 * o.s, 6 * o.s, shade(o.color, 34));
  },
  plant(ctx, o) {
    shadow(ctx, { ...o, y: o.y + 30 * o.s }, 24);
    tri(ctx, o.x - 17 * o.s, o.y + 6 * o.s, o.x + 17 * o.s, o.y + 6 * o.s,
      o.x + 11 * o.s, o.y + 30 * o.s, '#c1663e');
    tri(ctx, o.x - 17 * o.s, o.y + 6 * o.s, o.x - 11 * o.s, o.y + 30 * o.s,
      o.x + 11 * o.s, o.y + 30 * o.s, '#a9502f');
    rect(ctx, o.x - 19 * o.s, o.y, 38 * o.s, 8 * o.s, '#d97b4f');
    for (let i = -2; i <= 2; i++) {
      ctx.strokeStyle = o.color;
      ctx.lineWidth = 5.5 * o.s;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(o.x, o.y);
      ctx.quadraticCurveTo(o.x + i * 9 * o.s, o.y - 20 * o.s,
        o.x + i * 13 * o.s, o.y - (30 - Math.abs(i) * 5) * o.s);
      ctx.stroke();
      ellipse(ctx, o.x + i * 13 * o.s, o.y - (30 - Math.abs(i) * 5) * o.s,
        7 * o.s, 4.4 * o.s, shade(o.color, 24));
    }
  },
  sign(ctx, o) {
    shadow(ctx, { ...o, y: o.y + 34 * o.s }, 20);
    rect(ctx, o.x - 3.5 * o.s, o.y - 6 * o.s, 7 * o.s, 40 * o.s, '#6d4c41');
    rrect(ctx, o.x - 24 * o.s, o.y - 34 * o.s, 48 * o.s, 30 * o.s, 5 * o.s, o.color);
    starPath(ctx, o.x, o.y - 19 * o.s, 9 * o.s, '#f6f0e6');
  },
  antenna(ctx, o) {
    shadow(ctx, { ...o, y: o.y + 44 * o.s }, 20);
    line(ctx, o.x, o.y + 44 * o.s, o.x, o.y - 34 * o.s, 5 * o.s, '#cfd8e6');
    for (let i = 0; i < 3; i++) {
      const y = o.y - 30 * o.s + i * 16 * o.s;
      const w = (24 - i * 6) * o.s;
      line(ctx, o.x - w, y, o.x + w, y, 4 * o.s, '#cfd8e6');
    }
    circle(ctx, o.x, o.y - 40 * o.s, 6 * o.s, o.color);
    ellipse(ctx, o.x, o.y + 46 * o.s, 17 * o.s, 5 * o.s, '#39415e');
  },
  rover(ctx, o) {
    const d = o.flip ? -1 : 1;
    shadow(ctx, { ...o, y: o.y + 24 * o.s }, 42);
    rrect(ctx, o.x - 34 * o.s, o.y - 14 * o.s, 68 * o.s, 26 * o.s, 6 * o.s, '#cfd8e6');
    rect(ctx, o.x - 34 * o.s, o.y - 14 * o.s, 68 * o.s, 9 * o.s, o.color);
    line(ctx, o.x + 18 * d * o.s, o.y - 14 * o.s, o.x + 26 * d * o.s, o.y - 38 * o.s, 4.5 * o.s, '#9aa3b2');
    rrect(ctx, o.x + 16 * d * o.s - 10 * o.s, o.y - 50 * o.s, 22 * o.s, 14 * o.s, 4 * o.s, '#e8f1ff');
    circle(ctx, o.x + 22 * d * o.s, o.y - 43 * o.s, 4 * o.s, '#12303f');
    for (const wx of [-24, 0, 24]) {
      circle(ctx, o.x + wx * o.s, o.y + 16 * o.s, 11 * o.s, '#2b2b3d');
      circle(ctx, o.x + wx * o.s, o.y + 16 * o.s, 4.6 * o.s, '#9aa3b2');
    }
  },
  flag(ctx, o) {
    const d = o.flip ? -1 : 1;
    shadow(ctx, { ...o, y: o.y + 40 * o.s }, 18);
    line(ctx, o.x, o.y + 40 * o.s, o.x, o.y - 40 * o.s, 5 * o.s, '#cfd8e6');
    ctx.fillStyle = o.color;
    ctx.beginPath();
    ctx.moveTo(o.x, o.y - 40 * o.s);
    ctx.quadraticCurveTo(o.x + 20 * d * o.s, o.y - 46 * o.s, o.x + 38 * d * o.s, o.y - 36 * o.s);
    ctx.quadraticCurveTo(o.x + 20 * d * o.s, o.y - 28 * o.s, o.x, o.y - 20 * o.s);
    ctx.closePath();
    ctx.fill();
    starPath(ctx, o.x + 15 * d * o.s, o.y - 33 * o.s, 6 * o.s, '#f6f0e6');
    ellipse(ctx, o.x, o.y + 42 * o.s, 16 * o.s, 5 * o.s, 'rgba(20,16,40,0.25)');
  },
  snowman(ctx, o) {
    shadow(ctx, { ...o, y: o.y + 42 * o.s }, 32);
    circle(ctx, o.x, o.y + 22 * o.s, 24 * o.s, '#ffffff');
    circle(ctx, o.x, o.y - 8 * o.s, 18 * o.s, '#ffffff');
    circle(ctx, o.x, o.y - 32 * o.s, 13 * o.s, '#ffffff');
    rect(ctx, o.x - 13 * o.s, o.y - 52 * o.s, 26 * o.s, 6 * o.s, '#2b2b3d');
    rect(ctx, o.x - 9 * o.s, o.y - 68 * o.s, 18 * o.s, 17 * o.s, '#2b2b3d');
    rect(ctx, o.x - 9 * o.s, o.y - 56 * o.s, 18 * o.s, 5 * o.s, o.color);
    circle(ctx, o.x - 4.5 * o.s, o.y - 35 * o.s, 2 * o.s, '#1c1c2e');
    circle(ctx, o.x + 4.5 * o.s, o.y - 35 * o.s, 2 * o.s, '#1c1c2e');
    tri(ctx, o.x, o.y - 31 * o.s, o.x + 15 * o.s, o.y - 28 * o.s, o.x, o.y - 26 * o.s, '#e67e22');
    rect(ctx, o.x - 14 * o.s, o.y - 22 * o.s, 28 * o.s, 8 * o.s, o.color);
    rect(ctx, o.x + 6 * o.s, o.y - 16 * o.s, 8 * o.s, 18 * o.s, shade(o.color, -20));
    line(ctx, o.x - 15 * o.s, o.y - 12 * o.s, o.x - 34 * o.s, o.y - 26 * o.s, 4 * o.s, '#6d4c41');
    line(ctx, o.x + 15 * o.s, o.y - 12 * o.s, o.x + 34 * o.s, o.y - 22 * o.s, 4 * o.s, '#6d4c41');
    circle(ctx, o.x, o.y - 2 * o.s, 2.6 * o.s, '#1c1c2e');
    circle(ctx, o.x, o.y + 8 * o.s, 2.6 * o.s, '#1c1c2e');
  },
  crab(ctx, o) {
    const d = o.flip ? -1 : 1;
    ellipse(ctx, o.x, o.y, 22 * o.s, 14 * o.s, o.color);
    circle(ctx, o.x + 26 * d * o.s, o.y - 12 * o.s, 11 * o.s, o.color);
    tri(ctx, o.x + 30 * d * o.s, o.y - 20 * o.s, o.x + 42 * d * o.s, o.y - 26 * o.s,
      o.x + 34 * d * o.s, o.y - 10 * o.s, shade(o.color, 24));
    circle(ctx, o.x - 26 * d * o.s, o.y - 12 * o.s, 9 * o.s, shade(o.color, -14));
    for (let i = 0; i < 3; i++) {
      line(ctx, o.x - 14 * o.s + i * 12 * o.s, o.y + 10 * o.s,
        o.x - 24 * o.s + i * 14 * o.s, o.y + 22 * o.s, 4.5 * o.s, shade(o.color, -24));
      line(ctx, o.x + 14 * o.s - i * 12 * o.s, o.y + 10 * o.s,
        o.x + 24 * o.s - i * 14 * o.s, o.y + 22 * o.s, 4.5 * o.s, shade(o.color, -24));
    }
    line(ctx, o.x - 6 * o.s, o.y - 12 * o.s, o.x - 8 * o.s, o.y - 22 * o.s, 3.4 * o.s, o.color);
    line(ctx, o.x + 6 * o.s, o.y - 12 * o.s, o.x + 8 * o.s, o.y - 22 * o.s, 3.4 * o.s, o.color);
    circle(ctx, o.x - 8 * o.s, o.y - 24 * o.s, 4 * o.s, '#12303f');
    circle(ctx, o.x + 8 * o.s, o.y - 24 * o.s, 4 * o.s, '#12303f');
  },
  stool(ctx, o) {
    shadow(ctx, { ...o, y: o.y + 26 * o.s }, 28);
    rect(ctx, o.x - 18 * o.s, o.y - 2 * o.s, 7 * o.s, 28 * o.s, '#7d4f30');
    rect(ctx, o.x + 11 * o.s, o.y - 2 * o.s, 7 * o.s, 28 * o.s, '#7d4f30');
    ellipse(ctx, o.x, o.y - 8 * o.s, 26 * o.s, 10 * o.s, o.color);
    ellipse(ctx, o.x, o.y - 12 * o.s, 26 * o.s, 10 * o.s, shade(o.color, 26));
  },
  rug(ctx, o) {
    ellipse(ctx, o.x, o.y, 54 * o.s, 15 * o.s, o.color);
    ellipse(ctx, o.x, o.y, 42 * o.s, 11 * o.s, shade(o.color, 36));
    if (o.variant === 0) {
      ellipse(ctx, o.x, o.y, 28 * o.s, 7.5 * o.s, o.color);
    } else if (o.variant === 1) {
      for (let i = -2; i <= 2; i++) {
        circle(ctx, o.x + i * 18 * o.s, o.y, 3.6 * o.s, '#f6f0e6');
      }
    } else {
      starPath(ctx, o.x, o.y, 9 * o.s, '#f6f0e6');
    }
  },
};

// Draw a full panel. `views` is the resolved object list for this
// side (nulls already filtered by the caller).
export function drawScene(ctx, theme, views, seedText) {
  drawBackdrop(ctx, theme, seedText);
  const sorted = views.slice().sort((a, b) => a.y - b.y);
  for (const view of sorted) {
    const painter = PAINTERS[view.type];
    if (painter) painter(ctx, view);
    else circle(ctx, view.x, view.y, 18 * view.s, view.color);
  }
}

export function drawRing(ctx, x, y, r, color, width) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width || 5;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, r + 4, 0, Math.PI * 2);
  ctx.stroke();
}
