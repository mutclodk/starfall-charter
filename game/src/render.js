// STARFALL CHARTER — render.js
// All canvas drawing: sector, ship, hazards, HUD, minimap, log, panels,
// title / pause / board / end screens. Canvas is 1280x480; the HUD is dense
// by design (Gate 0.5): counts, named entities with live distances, banners,
// three bottom stat panels and a controls strip.

import { CANVAS_W, CANVAS_H, HEADLINE, SHIP_CLASSES, PIRATE_NAME } from './config.js';
import { dist } from './world.js';

const W = CANVAS_W;
const H = CANVAS_H;

function mod(n, m) {
  return ((n % m) + m) % m;
}

function fmt(n) {
  return Math.round(n).toLocaleString('en-US');
}

function bar(ctx, x, y, w, h, frac, fill, bg) {
  ctx.fillStyle = bg || 'rgba(255,255,255,0.14)';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, Math.max(0, Math.min(1, frac)) * w, h);
}

function text(ctx, s, x, y, size, color, align, weight) {
  ctx.font = `${weight || 'bold'} ${size}px 'Segoe UI', Arial, sans-serif`;
  ctx.fillStyle = color || '#e8f0ff';
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

function panel(ctx, x, y, w, h, alpha) {
  ctx.fillStyle = `rgba(8, 14, 28, ${alpha === undefined ? 0.78 : alpha})`;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(120, 180, 255, 0.35)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
}

// --- World -----------------------------------------------------------------
function drawWorld(ctx, game, camX, camY, tick) {
  const world = game.world;
  // Deep space background.
  ctx.fillStyle = '#04060f';
  ctx.fillRect(0, 0, W, H);

  // Nebula washes (parallax 0.3).
  for (const n of world.nebulae) {
    const sx = mod(n.x - camX * 0.3, W + n.r * 2) - n.r;
    const sy = mod(n.y - camY * 0.3, H + n.r * 2) - n.r;
    const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, n.r);
    g.addColorStop(0, n.color + '55');
    g.addColorStop(1, n.color + '00');
    ctx.fillStyle = g;
    ctx.fillRect(sx - n.r, sy - n.r, n.r * 2, n.r * 2);
  }

  // Stars (parallax 0.45), twinkle from the deterministic tick.
  for (const s of world.stars) {
    const sx = mod(s.x - camX * 0.45, W);
    const sy = mod(s.y - camY * 0.45, H);
    const a = 0.45 + 0.4 * Math.sin(tick * 0.02 + s.tw);
    ctx.fillStyle = s.warm ? `rgba(255, 220, 160, ${a})` : `rgba(200, 225, 255, ${a})`;
    ctx.fillRect(sx, sy, s.r, s.r);
  }

  const toScreen = (x, y) => [x - camX, y - camY];

  // Solar flare wash.
  if (game.flare && game.flare.active) {
    const [fx, fy] = toScreen(game.flare.x, game.flare.y);
    const g = ctx.createRadialGradient(fx, fy, 0, fx, fy, game.flare.r);
    g.addColorStop(0, 'rgba(255, 90, 40, 0.28)');
    g.addColorStop(1, 'rgba(255, 90, 40, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(fx - game.flare.r, fy - game.flare.r, game.flare.r * 2, game.flare.r * 2);
  }

  // Planets.
  for (const p of world.planets) {
    const [sx, sy] = toScreen(p.x, p.y);
    if (sx < -p.radius - 160 || sx > W + p.radius + 160 || sy < -p.radius - 80 || sy > H + p.radius + 80) continue;
    if (p.ring) {
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(p.ringTilt);
      ctx.strokeStyle = 'rgba(220, 200, 160, 0.55)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.ellipse(0, 0, p.radius * 1.7, p.radius * 0.42, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    const g = ctx.createRadialGradient(sx - p.radius * 0.35, sy - p.radius * 0.4, p.radius * 0.1, sx, sy, p.radius);
    g.addColorStop(0, p.color);
    g.addColorStop(1, '#0a0d18');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(sx, sy, p.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = p.surveyed ? '#7dffa8' : 'rgba(255,255,255,0.35)';
    ctx.lineWidth = p.surveyed ? 3 : 1.5;
    ctx.stroke();
    // Atmosphere glow.
    ctx.strokeStyle = p.color + '44';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(sx, sy, p.radius + 4, 0, Math.PI * 2);
    ctx.stroke();
    text(ctx, p.name.toUpperCase(), sx, sy - p.radius - 14, 13, p.surveyed ? '#7dffa8' : '#e8f0ff', 'center');
    if (p.surveyed) text(ctx, 'SURVEYED ✓', sx, sy + p.radius + 14, 11, '#7dffa8', 'center');
  }

  // Sites: diamond markers with kind glyphs.
  for (const s of world.sites) {
    const [sx, sy] = toScreen(s.x, s.y);
    if (sx < -40 || sx > W + 40 || sy < -40 || sy > H + 40) continue;
    const colors = { anomaly: '#e8a7ff', wreck: '#ffb36a', outpost: '#7dffa8', belt: '#ffd94a', station: '#8fd0ff' };
    const c = colors[s.kind] || '#fff';
    const near = game.nearestSite && game.nearestSite.site === s;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = s.surveyed ? 'rgba(125,255,168,0.9)' : c;
    ctx.globalAlpha = near ? 1 : 0.75;
    const sz = near ? 9 : 7;
    ctx.fillRect(-sz / 2, -sz / 2, sz, sz);
    ctx.restore();
    ctx.globalAlpha = 1;
    if (near || s.surveyed) {
      text(ctx, s.name.toUpperCase(), sx, sy - 16, 11, s.surveyed ? '#7dffa8' : c, 'center');
    }
    if (s.kind === 'outpost') text(ctx, '⛽ REFUEL', sx, sy + 16, 10, '#7dffa8', 'center');
  }

  // Asteroids.
  for (const a of world.asteroids) {
    const [sx, sy] = toScreen(a.x, a.y);
    if (sx < -40 || sx > W + 40 || sy < -40 || sy > H + 40) continue;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(a.rot + tick * 0.001 * a.spin);
    ctx.fillStyle = '#6b6258';
    ctx.strokeStyle = '#9a8f7d';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-a.r, -a.r * 0.4);
    ctx.lineTo(-a.r * 0.4, -a.r);
    ctx.lineTo(a.r * 0.6, -a.r * 0.7);
    ctx.lineTo(a.r, 0);
    ctx.lineTo(a.r * 0.5, a.r * 0.8);
    ctx.lineTo(-a.r * 0.5, a.r * 0.9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Mines: pulsing red spiked circles.
  for (const m of world.mines) {
    if (!m.armed) continue;
    const [sx, sy] = toScreen(m.x, m.y);
    if (sx < -40 || sx > W + 40 || sy < -40 || sy > H + 40) continue;
    const pulse = 0.6 + 0.4 * Math.sin(tick * 0.06 + m.pulse);
    ctx.fillStyle = `rgba(255, 70, 50, ${0.25 * pulse})`;
    ctx.beginPath();
    ctx.arc(sx, sy, m.r + 10 * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff4632';
    ctx.beginPath();
    ctx.arc(sx, sy, m.r * 0.55, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffb0a0';
    ctx.lineWidth = 1.5;
    for (let k = 0; k < 8; k++) {
      const an = (k / 8) * Math.PI * 2 + m.pulse;
      ctx.beginPath();
      ctx.moveTo(sx + Math.cos(an) * m.r * 0.5, sy + Math.sin(an) * m.r * 0.5);
      ctx.lineTo(sx + Math.cos(an) * m.r, sy + Math.sin(an) * m.r);
      ctx.stroke();
    }
  }

  // Pirate raider.
  const p = game.pirate;
  const [px, py] = toScreen(p.x, p.y);
  if (px > -60 && px < W + 60 && py > -60 && py < H + 60) {
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(p.angle);
    ctx.fillStyle = p.state === 'chasing' ? '#ff2e4a' : '#a33';
    ctx.beginPath();
    ctx.moveTo(18, 0);
    ctx.lineTo(-12, -11);
    ctx.lineTo(-6, 0);
    ctx.lineTo(-12, 11);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#ff8090';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
    text(ctx, PIRATE_NAME.toUpperCase() + (p.state === 'chasing' ? ' — CHASING ' : ' — PATROL ') + fmt(dist(p.x, p.y, game.ship.x, game.ship.y)) + ' m', px, py - 26, 12, '#ff8090', 'center');
  }

  drawShip(ctx, game, camX, camY, tick);
}

function drawShip(ctx, game, camX, camY, tick) {
  const ship = game.ship;
  const sx = ship.x - camX;
  const sy = ship.y - camY;
  ctx.save();
  ctx.translate(sx, sy);
  // Mining laser / scan beam. Endpoints are relative to the ship: the
  // context is translated to the ship's screen position, so the target
  // offset is (target world pos - ship world pos), not minus screen pos.
  if (game.mining) {
    ctx.strokeStyle = 'rgba(255, 217, 74, 0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(game.mining.tx - ship.x, game.mining.ty - ship.y);
    ctx.stroke();
    ctx.fillStyle = '#ffd94a';
    ctx.beginPath();
    ctx.arc(game.mining.tx - ship.x, game.mining.ty - ship.y, 5 + 2 * Math.sin(tick * 0.3), 0, Math.PI * 2);
    ctx.fill();
  }
  if (game.scanning) {
    ctx.strokeStyle = 'rgba(125, 255, 168, 0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 26 + 6 * Math.sin(tick * 0.2), 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(game.scanning.tx - ship.x, game.scanning.ty - ship.y);
    ctx.stroke();
  }
  // Thrust flame.
  if (ship.thrusting) {
    const fl = 12 + 6 * Math.sin(tick * 0.5);
    ctx.fillStyle = '#ff9a3a';
    ctx.beginPath();
    ctx.moveTo(-10, -5);
    ctx.lineTo(-10 - fl, 0);
    ctx.lineTo(-10, 5);
    ctx.closePath();
    ctx.fill();
  }
  ctx.rotate(ship.angle);
  const blink = ship.invulnTicks > 0 && Math.floor(tick / 6) % 2 === 0;
  ctx.fillStyle = blink ? 'rgba(232,240,255,0.4)' : '#e8f0ff';
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(-12, -11);
  ctx.lineTo(-6, 0);
  ctx.lineTo(-12, 11);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#57d8e8';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#57d8e8';
  ctx.beginPath();
  ctx.arc(2, 0, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  text(ctx, 'YOU · ' + ship.className.toUpperCase(), sx, sy + 30, 11, '#e8f0ff', 'center');
}

// --- HUD -------------------------------------------------------------------
function drawTopStrip(ctx, game) {
  const surveyedPlanets = game.world.planets.filter((p) => p.surveyed).length;
  const surveyedSites = game.world.sites.filter((s) => s.surveyed).length;
  const accepted = game.contracts.filter((c) => c.status === 'accepted').length;
  panel(ctx, 0, 0, W, 36, 0.92);
  text(ctx, 'STARFALL CHARTER', 12, 19, 16, '#ffd94a', 'left', '900');
  text(ctx, `${surveyedPlanets}/12 WORLDS · ${surveyedSites}/38 SITES · 6 SHIP CLASSES · ${game.contractsDone}/24 CONTRACTS`, 210, 19, 13, '#e8f0ff');
  const res = game.ship.cargo;
  const resText = `HELIUM-3 ${fmt(res['HELIUM-3'])}   TITANIUM ${fmt(res.TITANIUM)}   XENOCRYSTAL ${fmt(res.XENOCRYSTAL)}   DATA ${fmt(res.DATA)}   ◆ ${fmt(game.ship.credits)} CR`;
  text(ctx, resText, W - 12, 19, 13, '#7dffa8', 'right');
}

function drawMinimap(ctx, game) {
  const mx = W - 252;
  const my = 44;
  const mw = 240;
  const mh = 118;
  panel(ctx, mx, my, mw, mh, 0.8);
  text(ctx, 'STAR CHART — VEIL REACH', mx + 8, my + 12, 10, '#8fb8ff');
  const sx = (x) => mx + 8 + (x / 6400) * (mw - 16);
  const sy = (y) => my + 20 + (y / 4200) * (mh - 30);
  for (const p of game.world.planets) {
    ctx.fillStyle = p.surveyed ? '#7dffa8' : p.color;
    ctx.beginPath();
    ctx.arc(sx(p.x), sy(p.y), p.surveyed ? 3.5 : 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const s of game.world.sites) {
    ctx.fillStyle = s.surveyed ? 'rgba(125,255,168,0.8)' : 'rgba(255,255,255,0.45)';
    ctx.fillRect(sx(s.x) - 1, sy(s.y) - 1, 2, 2);
  }
  const p = game.pirate;
  ctx.fillStyle = '#ff2e4a';
  ctx.beginPath();
  ctx.arc(sx(p.x), sy(p.y), 3, 0, Math.PI * 2);
  ctx.fill();
  // Ship marker + view box.
  const ship = game.ship;
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(sx(ship.x), sy(ship.y), 5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(sx(ship.x), sy(ship.y), 2, 0, Math.PI * 2);
  ctx.fill();
  if (game.nearestPlanet && game.nearestPlanet.planet) {
    text(ctx, `NEAREST: ${game.nearestPlanet.planet.name.toUpperCase()} ${fmt(game.nearestPlanet.gap)} m`, mx + 8, my + mh - 8, 10, '#e8f0ff');
  }
}

function drawLogPanel(ctx, game) {
  const lx = 12;
  const ly = 44;
  const lw = 330;
  const entries = game.log.recent(5);
  const lh = 22 + entries.length * 17;
  panel(ctx, lx, ly, lw, lh, 0.72);
  text(ctx, 'DISCOVERY LOG', lx + 10, ly + 12, 11, '#ffd94a');
  entries.forEach((e, i) => {
    text(ctx, e.text, lx + 10, ly + 32 + i * 17, 12, '#dfe9ff');
  });
  if (entries.length === 0) text(ctx, 'No discoveries yet — fly to a world and press E.', lx + 10, ly + 32, 12, '#9fb0cc');
}

function drawBottomPanels(ctx, game) {
  const y = 392;
  const h = 76;
  const ship = game.ship;
  const surveyedPlanets = game.world.planets.filter((p) => p.surveyed).length;
  const surveyedSites = game.world.sites.filter((s) => s.surveyed).length;
  const accepted = game.contracts.filter((c) => c.status === 'accepted').length;

  // Panel 1 — SHIP.
  panel(ctx, 12, y, 400, h);
  text(ctx, 'SHIP — ' + ship.className.toUpperCase(), 24, y + 14, 12, '#8fd0ff');
  text(ctx, `HULL ${fmt(ship.hull)}/${fmt(ship.hullMax)}`, 24, y + 34, 13, ship.hull < 30 ? '#ff5a4a' : '#e8f0ff');
  bar(ctx, 150, y + 27, 120, 10, ship.hull / ship.hullMax, ship.hull < 30 ? '#ff5a4a' : '#7dffa8');
  text(ctx, `FUEL ${fmt(ship.fuel)}/${fmt(ship.fuelMax)}`, 24, y + 56, 13, ship.fuel < 25 ? '#ff5a4a' : '#e8f0ff');
  bar(ctx, 150, y + 49, 120, 10, ship.fuel / ship.fuelMax, ship.fuel < 25 ? '#ff9a3a' : '#57d8e8');
  text(ctx, `SPEED ${fmt(Math.hypot(ship.vx, ship.vy) * 3.6)} km/h`, 290, y + 34, 12, '#9fb0cc');
  // Unformatted coords: "SECTOR 3,874, 2,090" with thousands separators
  // runs past the panel edge (x=412); plain integers fit.
  text(ctx, `SECTOR ${Math.round(ship.x)}, ${Math.round(ship.y)}`, 286, y + 56, 12, '#9fb0cc');

  // Panel 2 — CARGO.
  panel(ctx, 424, y, 400, h);
  text(ctx, `CARGO ${fmt(cargoUsed(ship))}/${fmt(ship.cargoMax)}`, 436, y + 14, 12, '#ffd94a');
  const c = ship.cargo;
  text(ctx, `HELIUM-3 ${fmt(c['HELIUM-3'])}`, 436, y + 34, 13, '#e8f0ff');
  text(ctx, `TITANIUM ${fmt(c.TITANIUM)}`, 596, y + 34, 13, '#e8f0ff');
  text(ctx, `XENOCRYSTAL ${fmt(c.XENOCRYSTAL)}`, 436, y + 56, 13, '#e8f0ff');
  text(ctx, `DATA ${fmt(c.DATA)}`, 596, y + 56, 13, '#e8f0ff');
  text(ctx, `◆ ${fmt(ship.credits)} CR`, 716, y + 34, 13, '#7dffa8');
  text(ctx, `MINED ${fmt(ship.mined['HELIUM-3'] + ship.mined.TITANIUM + ship.mined.XENOCRYSTAL + ship.mined.DATA)}`, 716, y + 56, 12, '#9fb0cc');

  // Panel 3 — CHARTER.
  panel(ctx, 836, y, 432, h);
  text(ctx, `CHARTER ${surveyedPlanets}/12 WORLDS · ${surveyedSites}/38 SITES`, 848, y + 14, 12, '#e8a7ff');
  const next = game.contracts.find((ct) => ct.status === 'accepted');
  text(ctx, next ? `ACTIVE: ${next.title}` : 'NO ACTIVE CONTRACT — TAB FOR BOARD', 848, y + 34, 12, '#e8f0ff');
  if (next) {
    const goal = next.type === 'deliver' ? next.amount : next.type === 'survey' ? next.count : next.amount;
    text(ctx, `PROGRESS ${fmt(next.progress)}/${fmt(goal)}  ·  REWARD ${fmt(next.reward)} CR`, 848, y + 56, 12, '#ffd94a');
  } else {
    text(ctx, `${game.contractsDone} DONE · ${game.contracts.filter((ct) => ct.status === 'open').length} OPEN ON BOARD`, 848, y + 56, 12, '#9fb0cc');
  }

  // Controls strip along the bottom edge.
  ctx.fillStyle = 'rgba(8, 14, 28, 0.92)';
  ctx.fillRect(0, H - 12, W, 12);
  text(ctx, 'W/S THRUST · A/D STEER · E SCAN · SPACE MINE · TAB CONTRACTS · M CHART · P PAUSE · R RESTART', W / 2, H - 6, 10, '#9fb0cc', 'center');
}

function cargoUsed(ship) {
  return ship.cargo['HELIUM-3'] + ship.cargo.TITANIUM + ship.cargo.XENOCRYSTAL + ship.cargo.DATA;
}

function drawBigChart(ctx, game) {
  ctx.fillStyle = 'rgba(4, 6, 15, 0.88)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, 190, 30, 900, 400, 0.95);
  text(ctx, 'STAR CHART — VEIL REACH (M TO CLOSE)', 640, 56, 16, '#ffd94a', 'center', '900');
  const mx = 210;
  const my = 70;
  const mw = 860;
  const mh = 330;
  const sx = (x) => mx + (x / 6400) * mw;
  const sy = (y) => my + (y / 4200) * mh;
  for (const p of game.world.planets) {
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(sx(p.x), sy(p.y), p.surveyed ? 9 : 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = p.surveyed ? '#7dffa8' : 'rgba(255,255,255,0.4)';
    ctx.lineWidth = 2;
    ctx.stroke();
    text(ctx, p.name.toUpperCase() + (p.surveyed ? ' ✓' : ''), sx(p.x) + 12, sy(p.y), 11, p.surveyed ? '#7dffa8' : '#e8f0ff');
  }
  for (const s of game.world.sites) {
    ctx.fillStyle = s.surveyed ? '#7dffa8' : 'rgba(255,255,255,0.5)';
    ctx.fillRect(sx(s.x) - 2, sy(s.y) - 2, 4, 4);
  }
  const ship = game.ship;
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(sx(ship.x), sy(ship.y), 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffd94a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(sx(ship.x), sy(ship.y), 11, 0, Math.PI * 2);
  ctx.stroke();
  text(ctx, 'WHITE = YOU · RED = THE HOLLOW CORSAIR · GREEN ✓ = SURVEYED', 640, 416, 11, '#9fb0cc', 'center');
}

function drawBanner(ctx, game) {
  if (game.banner && game.banner.ticks > 0) {
    const a = Math.min(1, game.banner.ticks / 30);
    ctx.globalAlpha = a;
    text(ctx, game.banner.text, W / 2, 62, 22, game.banner.color || '#ffd94a', 'center', '900');
    ctx.globalAlpha = 1;
  }
  if (game.flare && game.flare.warnTicks > 0) {
    const pulse = Math.floor(game.tick / 20) % 2 === 0;
    text(ctx, `⚠ SOLAR FLARE INBOUND — ${game.flare.planetName.toUpperCase()} — ${Math.ceil(game.flare.warnTicks / 60)}s`, W / 2, 88, 16, pulse ? '#ff5a4a' : '#ffb0a0', 'center', '900');
  } else if (game.flare && game.flare.active) {
    text(ctx, `☀ SOLAR FLARE ACTIVE — ${game.flare.planetName.toUpperCase()} — GET CLEAR`, W / 2, 88, 16, '#ff5a4a', 'center', '900');
  }
}

function drawScanPrompt(ctx, game) {
  const ship = game.ship;
  if (game.scanning) {
    const pct = Math.round(ship.scanProgress * 100);
    text(ctx, `SCANNING ${game.scanning.label.toUpperCase()} — ${pct}%`, W / 2, H - 100, 16, '#7dffa8', 'center', '900');
    bar(ctx, W / 2 - 130, H - 86, 260, 8, ship.scanProgress, '#7dffa8');
    return;
  }
  if (game.mining) {
    text(ctx, `MINING ${game.mining.label.toUpperCase()} — ${fmt(game.mining.remaining)} LEFT`, W / 2, H - 100, 16, '#ffd94a', 'center', '900');
    return;
  }
  const np = game.nearestPlanet;
  const ns = game.nearestSite;
  if (np && np.gap < 170 && !np.planet.surveyed) {
    text(ctx, `HOLD E — SURVEY ${np.planet.name.toUpperCase()}`, W / 2, H - 100, 15, '#7dffa8', 'center', '900');
  } else if (ns && ns.gap < 130 && !ns.site.surveyed) {
    text(ctx, `HOLD E — SURVEY ${ns.site.name.toUpperCase()}`, W / 2, H - 100, 15, '#7dffa8', 'center', '900');
  } else if (ns && ns.gap < 150 && ns.site.remaining > 0 && ns.site.kind !== 'outpost') {
    text(ctx, `HOLD SPACE — MINE ${ns.site.name.toUpperCase()} (${ns.site.resource})`, W / 2, H - 100, 15, '#ffd94a', 'center', '900');
  } else if (ns && ns.site.kind === 'outpost' && ns.gap < 150) {
    text(ctx, `HOLD E AT ${ns.site.name.toUpperCase()} — REFUEL + REPAIR`, W / 2, H - 100, 15, '#7dffa8', 'center', '900');
  }
}

// --- Screens ----------------------------------------------------------------
function drawTitle(ctx, game) {
  const cx = W / 2;
  ctx.fillStyle = 'rgba(4, 6, 15, 0.55)';
  ctx.fillRect(0, 0, W, H);
  text(ctx, '12 WORLDS · 38 SITES · 6 SHIP CLASSES · 24 CONTRACTS', cx, 74, 15, '#8fd0ff', 'center', '900');
  text(ctx, 'STARFALL', cx, 140, 64, '#ffd94a', 'center', '900');
  text(ctx, 'CHARTER', cx, 196, 64, '#e8f0ff', 'center', '900');
  text(ctx, HEADLINE, cx, 240, 20, '#7dffa8', 'center', '900');
  text(ctx, 'Survey all 12 worlds of the Veil Reach — or complete 8 contracts — before your hull or your fuel gives out.', cx, 268, 14, '#dfe9ff', 'center');
  // Ship classes.
  SHIP_CLASSES.forEach((cls, i) => {
    const x = 180 + i * 165;
    const sel = game.menuClass === i;
    panel(ctx, x, 296, 150, 64, sel ? 0.95 : 0.6);
    if (sel) {
      ctx.strokeStyle = '#ffd94a';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 0.5, 296.5, 149, 63);
    }
    text(ctx, `${i + 1} · ${cls.name.toUpperCase()}`, x + 75, 312, 12, sel ? '#ffd94a' : '#e8f0ff', 'center', '900');
    text(ctx, `HULL ${cls.hull} · FUEL ${cls.fuel}`, x + 75, 330, 11, '#9fb0cc', 'center');
    text(ctx, cls.blurb, x + 75, 348, 10, '#9fb0cc', 'center');
  });
  const blink = Math.floor(game.tick / 30) % 2 === 0;
  text(ctx, blink ? 'PRESS ENTER OR CLICK TO LAUNCH' : ' ', cx, 392, 18, '#fff', 'center', '900');
  text(ctx, 'W/S THRUST · A/D STEER · E SCAN · SPACE MINE · TAB CONTRACTS · M CHART · P PAUSE', cx, 424, 12, '#9fb0cc', 'center');
  text(ctx, 'A 2D canvas space exploration game — no assets, no network, seeded sector 20261204.', cx, 446, 11, '#6f7f9e', 'center');
}

function drawPause(ctx, game) {
  ctx.fillStyle = 'rgba(4, 6, 15, 0.72)';
  ctx.fillRect(0, 0, W, H);
  text(ctx, 'PAUSED', W / 2, 180, 48, '#e8f0ff', 'center', '900');
  text(ctx, 'P resume · R restart · M star chart · TAB contracts', W / 2, 232, 15, '#9fb0cc', 'center');
  text(ctx, `${game.world.planets.filter((p) => p.surveyed).length}/12 worlds surveyed · ${game.contractsDone} contracts done · ${fmt(game.ship.credits)} CR`, W / 2, 262, 14, '#ffd94a', 'center');
}

function drawBoard(ctx, game) {
  ctx.fillStyle = 'rgba(4, 6, 15, 0.82)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, 140, 40, 1000, 380, 0.95);
  text(ctx, 'CONTRACT BOARD — 24 CHARTER CONTRACTS', 640, 66, 18, '#ffd94a', 'center', '900');
  text(ctx, 'Click a contract to accept it · TAB or ESC to close · deliver contracts complete at their destination world', 640, 90, 12, '#9fb0cc', 'center');
  const cols = 2;
  const colW = 480;
  game.contracts.forEach((c, i) => {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const x = 160 + col * (colW + 20);
    const y = 108 + row * 26;
    const statusColor = c.status === 'done' ? '#7dffa8' : c.status === 'accepted' ? '#ffd94a' : '#9fb0cc';
    const status = c.status === 'done' ? 'DONE ✓' : c.status === 'accepted' ? 'ACCEPTED' : 'OPEN';
    const goal = c.type === 'deliver' ? c.amount : c.type === 'survey' ? c.count : c.amount;
    const prog = c.status === 'accepted' ? `  ${fmt(c.progress)}/${fmt(goal)}` : '';
    text(ctx, `${String(i + 1).padStart(2, '0')}`, x, y, 12, '#6f7f9e');
    text(ctx, c.title, x + 28, y, 12, c.status === 'done' ? '#7dffa8' : '#e8f0ff');
    text(ctx, `${fmt(c.reward)} CR${prog} · ${status}`, x + colW - 10, y, 12, statusColor, 'right');
  });
  text(ctx, `ACCEPTED ${game.contracts.filter((c) => c.status === 'accepted').length} · DONE ${game.contractsDone} · CREDITS ${fmt(game.ship.credits)}`, 640, 404, 13, '#e8f0ff', 'center');
}

function drawEnd(ctx, game) {
  const e = game.endState;
  ctx.fillStyle = e.win ? 'rgba(6, 20, 12, 0.82)' : 'rgba(24, 6, 8, 0.82)';
  ctx.fillRect(0, 0, W, H);
  text(ctx, e.win ? 'CHARTER COMPLETE' : 'GAME OVER', W / 2, 110, 52, e.win ? '#7dffa8' : '#ff5a4a', 'center', '900');
  text(ctx, e.reason, W / 2, 158, 17, '#e8f0ff', 'center', '900');
  const sp = game.world.planets.filter((p) => p.surveyed).length;
  const ss = game.world.sites.filter((s) => s.surveyed).length;
  const mined = game.ship.mined['HELIUM-3'] + game.ship.mined.TITANIUM + game.ship.mined.XENOCRYSTAL + game.ship.mined.DATA;
  const stats = [
    [`WORLDS SURVEYED`, `${sp}/12`],
    [`SITES SURVEYED`, `${ss}/38`],
    [`CONTRACTS DONE`, `${game.contractsDone}/24`],
    [`RESOURCES MINED`, fmt(mined)],
    [`CREDITS EARNED`, fmt(game.ship.credits)],
    [`HULL REMAINING`, `${fmt(game.ship.hull)}/${fmt(game.ship.hullMax)}`],
    [`FUEL REMAINING`, `${fmt(game.ship.fuel)}/${fmt(game.ship.fuelMax)}`],
    [`TIME IN THE REACH`, `${fmt(game.tick / 60)}s`],
  ];
  stats.forEach(([label, value], i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = 380 + col * 320;
    const y = 200 + row * 30;
    text(ctx, label, x, y, 13, '#9fb0cc');
    text(ctx, value, x + 300, y, 13, '#ffd94a', 'right');
  });
  const blink = Math.floor(game.tick / 30) % 2 === 0;
  text(ctx, blink ? 'PRESS R TO FLY AGAIN' : ' ', W / 2, 380, 18, '#fff', 'center', '900');
  // Tagline sits above the prompt: y=414 collided with the bottom HUD panels.
  text(ctx, 'STARFALL CHARTER — the stars are the map.', W / 2, 350, 12, '#6f7f9e', 'center');
}

// --- Main entry ---------------------------------------------------------------
export function render(ctx, game) {
  const ship = game.ship;
  const camX = Math.max(0, Math.min(6400 - W, ship.x - W / 2));
  const camY = Math.max(0, Math.min(4200 - H, ship.y - H / 2));

  if (game.state === 'menu') {
    // Attract mode: slow drift across the sector behind the title.
    const driftX = 1400 + Math.sin(game.tick * 0.001) * 500;
    const driftY = 1500 + Math.cos(game.tick * 0.0008) * 300;
    drawWorld(ctx, game, driftX, driftY, game.tick);
    drawTitle(ctx, game);
    drawTopStrip(ctx, game);
    return;
  }

  drawWorld(ctx, game, camX, camY, game.tick);
  drawTopStrip(ctx, game);
  drawLogPanel(ctx, game);
  drawMinimap(ctx, game);
  drawBottomPanels(ctx, game);
  drawBanner(ctx, game);
  drawScanPrompt(ctx, game);

  if (game.state === 'pause') drawPause(ctx, game);
  if (game.state === 'board') drawBoard(ctx, game);
  if (game.state === 'end') drawEnd(ctx, game);
  if (game.chartBig && game.state === 'play') drawBigChart(ctx, game);
}
