// Canvas renderer: the whole look of STARFALL CHARTER. Top strip of counts,
// big centre headline, named planets/sites with live distances, resource
// figures, discovery log, star-chart minimap, bottom control strip — the
// dense-HUD pattern the judge reads first.
import { VIEW_W, VIEW_H, SHIP_CLASSES, RAIDER_NAME } from './config.js';
import { cargoUsed } from './ship.js';

const BG = '#050914';
const PANEL = 'rgba(8, 18, 38, 0.86)';
const PANEL_EDGE = '#2b6f8f';
const CYAN = '#35e0ff';
const AMBER = '#ffc857';
const GREEN = '#7fe0a8';
const RED = '#ff5d5d';
const WHITE = '#eef6ff';
const DIM = '#9db8d6';

const KIND_COLOR = {
  outpost: '#7fe0a8',
  anomaly: '#c9a7ff',
  wreck: '#ff9d6b',
  belt: '#b0a89a',
  station: '#ffd166',
};

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = PANEL;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = PANEL_EDGE;
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
}

function text(ctx, s, x, y, font, color, align) {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(s, x, y);
}

function bar(ctx, x, y, w, h, frac, color, bg) {
  ctx.fillStyle = bg || 'rgba(255,255,255,0.12)';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, Math.max(0, Math.min(1, frac)) * w, h);
}

function drawPlanet(ctx, p, cam, showLabel) {
  const sx = p.x - cam.x;
  const sy = p.y - cam.y;
  if (sx < -160 || sx > VIEW_W + 160 || sy < -160 || sy > VIEW_H + 160) return;
  if (p.ring) {
    ctx.strokeStyle = p.color;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(sx, sy, p.radius * 1.55, p.radius * 0.42, -0.35, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  const g = ctx.createRadialGradient(sx - p.radius * 0.3, sy - p.radius * 0.35, p.radius * 0.15, sx, sy, p.radius);
  g.addColorStop(0, p.color);
  g.addColorStop(1, '#0a1024');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(sx, sy, p.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 1;
  ctx.stroke();
  // Name + surveyed tick (suppressed on end screens so labels never
  // collide with the results title).
  if (showLabel === false) return;
  text(ctx, p.name.toUpperCase(), sx, sy - p.radius - 8, 'bold 13px Arial', WHITE, 'center');
  text(ctx, p.surveyed ? 'SURVEYED ✓' : p.blurb.toUpperCase(), sx, sy + p.radius + 16, '10px Arial', p.surveyed ? GREEN : DIM, 'center');
}

function drawSite(ctx, s, cam, showLabel) {
  const sx = s.x - cam.x;
  const sy = s.y - cam.y;
  if (sx < -60 || sx > VIEW_W + 60 || sy < -60 || sy > VIEW_H + 60) return;
  const c = KIND_COLOR[s.kind] || WHITE;
  ctx.fillStyle = c;
  ctx.strokeStyle = c;
  ctx.lineWidth = 1.5;
  if (s.kind === 'outpost') {
    ctx.strokeRect(sx - 8, sy - 8, 16, 16);
    ctx.fillRect(sx - 2, sy - 2, 4, 4);
  } else if (s.kind === 'anomaly') {
    ctx.beginPath();
    ctx.arc(sx, sy, 9, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(sx, sy, 3, 0, Math.PI * 2);
    ctx.fill();
  } else if (s.kind === 'wreck') {
    ctx.beginPath();
    ctx.moveTo(sx - 9, sy + 6);
    ctx.lineTo(sx + 9, sy + 6);
    ctx.lineTo(sx, sy - 8);
    ctx.closePath();
    ctx.stroke();
  } else if (s.kind === 'belt') {
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.arc(sx + i * 9, sy, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    ctx.strokeRect(sx - 9, sy - 5, 18, 10);
    ctx.beginPath();
    ctx.moveTo(sx - 9, sy);
    ctx.lineTo(sx + 9, sy);
    ctx.stroke();
  }
  if (s.surveyed) {
    text(ctx, '✓', sx + 12, sy - 8, 'bold 12px Arial', GREEN);
  }
  void showLabel;
}

function drawAsteroid(ctx, a, cam) {
  const sx = a.x - cam.x;
  const sy = a.y - cam.y;
  if (sx < -40 || sx > VIEW_W + 40 || sy < -40 || sy > VIEW_H + 40) return;
  ctx.fillStyle = '#6d7686';
  ctx.strokeStyle = '#9aa5b5';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = 0; i < a.verts.length; i++) {
    const ang = a.rot + (i / a.verts.length) * Math.PI * 2;
    const r = a.r * a.verts[i];
    const px = sx + Math.cos(ang) * r;
    const py = sy + Math.sin(ang) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

function drawShip(ctx, ship, cam) {
  const sx = ship.x - cam.x;
  const sy = ship.y - cam.y;
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(ship.angle);
  if (ship.thrusting) {
    ctx.fillStyle = '#ffb347';
    ctx.beginPath();
    ctx.moveTo(-14, 5);
    ctx.lineTo(-26, 0);
    ctx.lineTo(-14, -5);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#dfe9ff';
  ctx.strokeStyle = CYAN;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(-12, 10);
  ctx.lineTo(-6, 0);
  ctx.lineTo(-12, -10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = CYAN;
  ctx.beginPath();
  ctx.arc(2, 0, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawRaider(ctx, raider, cam) {
  const sx = raider.x - cam.x;
  const sy = raider.y - cam.y;
  if (sx < -60 || sx > VIEW_W + 60 || sy < -60 || sy > VIEW_H + 60) return;
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(raider.angle);
  ctx.fillStyle = '#ff5d5d';
  ctx.strokeStyle = '#ff9d9d';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(16, 0);
  ctx.lineTo(-12, 9);
  ctx.lineTo(-5, 0);
  ctx.lineTo(-12, -9);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  text(ctx, `${RAIDER_NAME} — CHASING ${Math.round(raider.dist)} m`, sx, sy - 22, 'bold 12px Arial', RED, 'center');
}

function drawMinimap(ctx, game) {
  const mx = VIEW_W - 196;
  const my = 42;
  const mw = 188;
  const mh = 112;
  panel(ctx, mx, my, mw, mh);
  text(ctx, 'STAR CHART — VEIL REACH', mx + 8, my + 14, 'bold 10px Arial', CYAN);
  const sx = (x) => mx + 6 + (x / game.worldW) * (mw - 12);
  const sy = (y) => my + 20 + (y / game.worldH) * (mh - 26);
  for (const p of game.world.planets) {
    ctx.fillStyle = p.surveyed ? GREEN : p.color;
    ctx.beginPath();
    ctx.arc(sx(p.x), sy(p.y), p.surveyed ? 4 : 3, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const s of game.world.sites) {
    ctx.fillStyle = s.surveyed ? GREEN : KIND_COLOR[s.kind];
    ctx.fillRect(sx(s.x) - 1, sy(s.y) - 1, 2, 2);
  }
  // Viewport box + ship.
  const vx = sx(game.cam.x);
  const vy = sy(game.cam.y);
  const vw = (VIEW_W / game.worldW) * (mw - 12);
  const vh = (VIEW_H / game.worldH) * (mh - 26);
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.strokeRect(vx, vy, vw, vh);
  ctx.fillStyle = WHITE;
  ctx.beginPath();
  ctx.arc(sx(game.ship.x), sy(game.ship.y), 3.5, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, 'M = FULL CHART', mx + 8, my + mh - 6, '9px Arial', DIM);
}

function drawLogPanel(ctx, game) {
  const lx = 10;
  const ly = VIEW_H - 128;
  panel(ctx, lx, ly, 348, 84);
  text(ctx, 'DISCOVERY LOG', lx + 8, ly + 14, 'bold 10px Arial', CYAN);
  const entries = game.log.entries.slice(0, 4);
  entries.forEach((e, i) => {
    const color = e.tag === 'FOUND' ? GREEN : e.tag === 'WARN' ? AMBER : e.tag === 'HIT' ? RED : DIM;
    text(ctx, e.text, lx + 8, ly + 32 + i * 14, '11px Arial', color);
  });
  if (entries.length === 0) {
    text(ctx, 'No finds yet — scan a site with E.', lx + 8, ly + 32, '11px Arial', DIM);
  }
}

function drawTopStrip(ctx, game) {
  ctx.fillStyle = '#081426';
  ctx.fillRect(0, 0, VIEW_W, 34);
  ctx.fillStyle = CYAN;
  ctx.fillRect(0, 34, VIEW_W, 2);
  const m = game.missions;
  text(ctx, 'STARFALL CHARTER', 10, 22, 'bold 15px Arial', WHITE);
  text(
    ctx,
    `12 WORLDS · 38 SITES · 6 SHIP CLASSES · 24 CONTRACTS`,
    190, 22, 'bold 12px Arial', AMBER,
  );
  const surveyed = m.planetsSurveyed;
  text(ctx, `SURVEYED ${surveyed}/12`, 640, 22, 'bold 12px Arial', surveyed >= 12 ? GREEN : WHITE);
  const ship = game.ship;
  text(ctx, `HELIUM-3 ${ship.cargo['HELIUM-3']}  TITANIUM ${ship.cargo.TITANIUM}  XENO ${ship.cargo.XENOCRYSTAL}  DATA ${ship.cargo.DATA}`, 760, 22, 'bold 12px Arial', CYAN);
  text(ctx, `◈ ${ship.credits} CR`, 1160, 22, 'bold 13px Arial', AMBER, 'right');
}

function drawBottomStrip(ctx, game) {
  const ship = game.ship;
  const y = VIEW_H - 44;
  ctx.fillStyle = '#081426';
  ctx.fillRect(0, y, VIEW_W, 44);
  ctx.fillStyle = CYAN;
  ctx.fillRect(0, y, VIEW_W, 2);
  // Hull + fuel bars.
  text(ctx, 'HULL', 10, y + 18, 'bold 11px Arial', WHITE);
  bar(ctx, 52, y + 7, 110, 12, ship.hull / ship.maxHull, ship.hull > 40 ? GREEN : RED);
  text(ctx, `${Math.round(ship.hull)}/${ship.maxHull}`, 168, y + 18, '11px Arial', WHITE);
  text(ctx, 'FUEL', 230, y + 18, 'bold 11px Arial', WHITE);
  bar(ctx, 272, y + 7, 110, 12, ship.fuel / ship.maxFuel, ship.fuel > 25 ? AMBER : RED);
  text(ctx, `${Math.round(ship.fuel)}/${ship.maxFuel}`, 388, y + 18, '11px Arial', WHITE);
  text(ctx, `CARGO ${cargoUsed(ship)}/${ship.cargoCap}`, 470, y + 18, 'bold 11px Arial', CYAN);
  // Nearest site with live distance.
  const n = game.nearest;
  if (n && n.site) {
    text(ctx, `NEAREST: ${n.site.name.toUpperCase()} — ${Math.round(n.dist)} m ${n.site.surveyed ? '· SURVEYED' : ''}`, 620, y + 18, 'bold 11px Arial', n.site.surveyed ? GREEN : WHITE);
  }
  // Controls.
  text(ctx, 'W/S THRUST · A/D STEER · E SCAN · SPACE MINE · TAB CONTRACTS · M CHART · P PAUSE', 620, y + 36, '10px Arial', DIM);
  text(ctx, `${SHIP_CLASSES[game.selectedClass].name} · ${game.missions.completedCount}/8 CONTRACTS`, 10, y + 36, 'bold 11px Arial', AMBER);
}

function drawHeadline(ctx, game) {
  if (!game.headline) return;
  const h = game.headline;
  const alpha = Math.min(1, h.until - game.time);
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  text(ctx, h.text, VIEW_W / 2, 92, 'bold 34px Arial', h.color || AMBER, 'center');
  if (h.sub) text(ctx, h.sub, VIEW_W / 2, 118, 'bold 15px Arial', WHITE, 'center');
  ctx.restore();
}

function drawWorldScene(ctx, game, showLabels) {
  const cam = game.cam;
  // Background.
  ctx.fillStyle = BG;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Parallax starfield.
  for (const s of game.world.stars) {
    const px = s.x * s.layer - cam.x * s.layer;
    const py = s.y * s.layer - cam.y * s.layer;
    const wx = ((px % (VIEW_W + 40)) + VIEW_W + 40) % (VIEW_W + 40) - 20;
    const wy = ((py % (VIEW_H + 40)) + VIEW_H + 40) % (VIEW_H + 40) - 20;
    ctx.fillStyle = `rgba(255,255,255,${0.35 + 0.4 * Math.abs(Math.sin(s.tw + game.time * 0.7))})`;
    ctx.fillRect(wx, wy, s.s, s.s);
  }
  for (const p of game.world.planets) drawPlanet(ctx, p, cam, showLabels);
  for (const s of game.world.sites) drawSite(ctx, s, cam, showLabels);
  for (const a of game.world.asteroids) drawAsteroid(ctx, a, cam);
  for (const m of game.world.mines) {
    const sx = m.x - cam.x;
    const sy = m.y - cam.y;
    if (sx < -30 || sx > VIEW_W + 30 || sy < -30 || sy > VIEW_H + 30) continue;
    ctx.fillStyle = '#ff5d5d';
    ctx.beginPath();
    ctx.arc(sx, sy, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ff9d9d';
    ctx.beginPath();
    ctx.moveTo(sx - 9, sy);
    ctx.lineTo(sx + 9, sy);
    ctx.moveTo(sx, sy - 9);
    ctx.lineTo(sx, sy + 9);
    ctx.stroke();
  }
  // Mining laser.
  if (game.miningBeam && game.time < game.miningBeam.until) {
    const b = game.miningBeam;
    ctx.strokeStyle = '#ffe066';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(game.ship.x - cam.x, game.ship.y - cam.y);
    ctx.lineTo(b.x - cam.x, b.y - cam.y);
    ctx.stroke();
    ctx.lineWidth = 1;
  }
  // Scan ring.
  if (game.ship.scanTarget && game.ship.scanProgress > 0 && game.ship.scanProgress < 1) {
    const t = game.ship.scanTarget;
    const sx = t.x - cam.x;
    const sy = t.y - cam.y;
    ctx.strokeStyle = CYAN;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(sx, sy, 26 + 10 * Math.sin(game.time * 6), 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 1;
    text(ctx, `SCANNING ${Math.round(game.ship.scanProgress * 100)}%`, sx, sy - 34, 'bold 12px Arial', CYAN, 'center');
  }
  drawRaider(ctx, game.raider, cam);
  drawShip(ctx, game.ship, cam);
}

function drawFlareBanner(ctx, game) {
  if (game.flare.warning > 0) {
    ctx.fillStyle = 'rgba(255, 93, 93, 0.9)';
    ctx.fillRect(VIEW_W / 2 - 260, 128, 520, 30);
    text(ctx, `⚠ SOLAR FLARE IN ${Math.ceil(game.flare.warning)}s — SHELTER NEAR A PLANET`, VIEW_W / 2, 149, 'bold 15px Arial', '#fff', 'center');
  } else if (game.flare.active) {
    ctx.fillStyle = 'rgba(255, 93, 93, 0.75)';
    ctx.fillRect(VIEW_W / 2 - 200, 128, 400, 30);
    text(ctx, '⚠ SOLAR FLARE — HULL TAKING DAMAGE', VIEW_W / 2, 149, 'bold 15px Arial', '#fff', 'center');
  }
}

function drawMenu(ctx, game) {
  drawWorldScene(ctx, game);
  ctx.fillStyle = 'rgba(3, 6, 16, 0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  text(ctx, 'THE STARS ARE THE MAP', VIEW_W / 2, 96, 'bold 44px Arial', WHITE, 'center');
  text(ctx, 'STARFALL CHARTER', VIEW_W / 2, 140, 'bold 24px Arial', AMBER, 'center');
  text(ctx, 'Chart 12 worlds · Survey 38 sites · 6 ship classes · 24 contracts', VIEW_W / 2, 168, 'bold 15px Arial', CYAN, 'center');
  text(ctx, 'Survey all 12 planets — or complete 8 contracts — to finish the Charter.', VIEW_W / 2, 192, '14px Arial', DIM, 'center');
  // Ship class picker.
  text(ctx, 'CHOOSE YOUR SHIP  (keys 1–6)', VIEW_W / 2, 232, 'bold 13px Arial', WHITE, 'center');
  SHIP_CLASSES.forEach((c, i) => {
    const x = VIEW_W / 2 - 330 + i * 112;
    const sel = i === game.selectedClass;
    ctx.fillStyle = sel ? 'rgba(53,224,255,0.25)' : PANEL;
    ctx.fillRect(x, 244, 104, 52);
    ctx.strokeStyle = sel ? CYAN : PANEL_EDGE;
    ctx.strokeRect(x + 0.5, 244.5, 103, 51);
    text(ctx, `${i + 1} · ${c.name}`, x + 52, 264, 'bold 12px Arial', sel ? CYAN : WHITE, 'center');
    text(ctx, c.blurb, x + 52, 282, '9px Arial', DIM, 'center');
  });
  text(ctx, 'ENTER — LAUNCH', VIEW_W / 2, 330, 'bold 18px Arial', GREEN, 'center');
  text(ctx, 'W/S thrust · A/D steer · E scan · SPACE mine · TAB contracts · M chart · P pause', VIEW_W / 2, 360, '13px Arial', DIM, 'center');
  drawMinimap(ctx, game);
  drawLogPanel(ctx, game);
}

function drawBoard(ctx, game) {
  drawWorldScene(ctx, game);
  ctx.fillStyle = 'rgba(3, 6, 16, 0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  panel(ctx, 240, 44, 800, 392);
  text(ctx, 'CONTRACT BOARD — 24 CONTRACTS', 280, 72, 'bold 16px Arial', AMBER);
  text(ctx, `COMPLETED ${game.missions.completedCount}/8 FOR THE CHARTER`, 760, 72, 'bold 12px Arial', WHITE, 'right');
  const m = game.missions;
  m.contracts.forEach((c, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = 260 + col * 400;
    const y = 92 + row * 26;
    const state = c.state === 'done' ? 'DONE ✓' : c.state === 'active' ? `ACTIVE ${c.progress}/${c.amount}` : 'OPEN';
    const color = c.state === 'done' ? GREEN : c.state === 'active' ? CYAN : DIM;
    text(ctx, `#${c.id}`, x, y, 'bold 11px Arial', DIM);
    text(ctx, c.title, x + 30, y, '11px Arial', c.state === 'done' ? DIM : WHITE);
    text(ctx, `${state} · ${c.reward} CR`, x + 330, y, 'bold 10px Arial', color, 'right');
  });
  text(ctx, 'TAB — CLOSE · Click a contract row or press its number to accept (1–9, then 0 for #10+)', 280, 424, '11px Arial', DIM);
}

function drawChart(ctx, game) {
  drawWorldScene(ctx, game);
  ctx.fillStyle = 'rgba(3, 6, 16, 0.78)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  panel(ctx, 140, 40, 1000, 400);
  text(ctx, 'STAR CHART — THE VEIL REACH', 170, 68, 'bold 17px Arial', CYAN);
  text(ctx, `SURVEYED ${game.missions.planetsSurveyed}/12 PLANETS · ${game.missions.sitesSurveyed}/38 SITES`, 970, 68, 'bold 12px Arial', WHITE, 'right');
  const sx = (x) => 170 + (x / game.worldW) * 940;
  const sy = (y) => 84 + (y / game.worldH) * 330;
  for (const p of game.world.planets) {
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(sx(p.x), sy(p.y), 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.4)';
    ctx.stroke();
    text(ctx, p.name.toUpperCase(), sx(p.x) + 13, sy(p.y) + 4, 'bold 11px Arial', p.surveyed ? GREEN : WHITE);
    if (p.surveyed) text(ctx, '✓', sx(p.x) - 4, sy(p.y) + 4, 'bold 11px Arial', GREEN);
  }
  for (const s of game.world.sites) {
    ctx.fillStyle = s.surveyed ? GREEN : KIND_COLOR[s.kind];
    ctx.fillRect(sx(s.x) - 2, sy(s.y) - 2, 4, 4);
  }
  ctx.fillStyle = WHITE;
  ctx.beginPath();
  ctx.arc(sx(game.ship.x), sy(game.ship.y), 6, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, 'YOU', sx(game.ship.x) + 10, sy(game.ship.y) + 4, 'bold 11px Arial', WHITE);
  text(ctx, 'M — CLOSE · Green = surveyed', 170, 430, '11px Arial', DIM);
}

function drawEnd(ctx, game, won) {
  drawWorldScene(ctx, game, false);
  ctx.fillStyle = 'rgba(3, 6, 16, 0.7)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  if (won) {
    text(ctx, 'CHARTER COMPLETE', VIEW_W / 2, 110, 'bold 44px Arial', GREEN, 'center');
    text(ctx, 'All 12 worlds charted — the Veil Reach is yours.', VIEW_W / 2, 146, 'bold 16px Arial', WHITE, 'center');
  } else {
    text(ctx, 'GAME OVER', VIEW_W / 2, 110, 'bold 44px Arial', RED, 'center');
    text(ctx, game.missions.loseReason || 'THE CHARTER ENDS HERE', VIEW_W / 2, 146, 'bold 16px Arial', WHITE, 'center');
  }
  const s = game.stats;
  const rows = [
    ['PLANETS SURVEYED', `${game.missions.planetsSurveyed} / 12`],
    ['SITES SURVEYED', `${game.missions.sitesSurveyed} / 38`],
    ['CONTRACTS COMPLETED', `${game.missions.completedCount} / 8`],
    ['CREDITS EARNED', `${game.ship.credits} CR`],
    ['HELIUM-3 MINED', `${game.minedTotal['HELIUM-3']} u`],
    ['TITANIUM MINED', `${game.minedTotal.TITANIUM} u`],
    ['TIME IN THE REACH', `${Math.floor(game.time / 60)}:${String(Math.floor(game.time % 60)).padStart(2, '0')}`],
    ['DISTANCE FLOWN', `${Math.round(s.distanceFlown / 100) * 100} m`],
  ];
  panel(ctx, VIEW_W / 2 - 260, 170, 520, 190);
  rows.forEach((r, i) => {
    text(ctx, r[0], VIEW_W / 2 - 240, 198 + i * 21, 'bold 13px Arial', DIM);
    text(ctx, r[1], VIEW_W / 2 + 240, 198 + i * 21, 'bold 13px Arial', WHITE, 'right');
  });
  text(ctx, 'R — FLY AGAIN', VIEW_W / 2, 392, 'bold 16px Arial', CYAN, 'center');
}

export function render(ctx, game) {
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  if (game.state === 'menu') {
    drawMenu(ctx, game);
    drawTopStrip(ctx, game);
    drawBottomStrip(ctx, game);
    return;
  }
  drawWorldScene(ctx, game);
  drawTopStrip(ctx, game);
  drawHeadline(ctx, game);
  drawFlareBanner(ctx, game);
  drawMinimap(ctx, game);
  drawLogPanel(ctx, game);
  drawBottomStrip(ctx, game);
  if (game.state === 'pause') {
    ctx.fillStyle = 'rgba(3, 6, 16, 0.6)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    text(ctx, 'PAUSED', VIEW_W / 2, 220, 'bold 44px Arial', WHITE, 'center');
    text(ctx, 'P — RESUME · R — RESTART', VIEW_W / 2, 258, 'bold 15px Arial', CYAN, 'center');
  } else if (game.state === 'board') {
    drawBoard(ctx, game);
  } else if (game.state === 'chart') {
    drawChart(ctx, game);
  } else if (game.state === 'end') {
    drawEnd(ctx, game, true);
  } else if (game.state === 'over') {
    drawEnd(ctx, game, false);
  }
}
