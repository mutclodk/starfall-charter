// STARFALL CHARTER — world.js
// Deterministic sector generation from the fixed seed: planet positions,
// the 38 named sites, asteroid fields, drifting mines and the starfield.

import { PLANETS, SITES, WORLD_W, WORLD_H } from './config.js';

export function generateWorld(rng) {
  const cx = WORLD_W / 2;
  const cy = WORLD_H / 2;

  // Planets on fixed orbits around the sector centre, with a seeded wobble
  // so the map is hand-tuned but never random between runs.
  const planets = PLANETS.map((p, i) => {
    const wobble = rng.range(-90, 90);
    const wobbleY = rng.range(-70, 70);
    const x = cx + Math.cos(p.angle) * (p.orbitR + wobble);
    const y = cy + Math.sin(p.angle) * (p.orbitR * 0.72 + wobbleY);
    return {
      id: i,
      name: p.name,
      color: p.color,
      radius: p.radius,
      x: Math.max(220, Math.min(WORLD_W - 220, x)),
      y: Math.max(200, Math.min(WORLD_H - 200, y)),
      blurb: p.blurb,
      surveyed: false,
      ring: i % 3 === 0, // every third world gets a ring system
      ringTilt: rng.range(-0.5, 0.5),
    };
  });

  // The 38 named sites, each anchored near a planet (or in deep space).
  const sites = SITES.map((s, i) => {
    const [kind, name, resource, baseYield] = s;
    const anchor = planets[i % planets.length];
    const ang = rng.range(0, Math.PI * 2);
    const dist = kind === 'outpost'
      ? anchor.radius + rng.range(150, 240)
      : anchor.radius + rng.range(260, 560);
    return {
      id: i,
      kind,
      name,
      resource,
      baseYield,
      x: Math.max(120, Math.min(WORLD_W - 120, anchor.x + Math.cos(ang) * dist)),
      y: Math.max(120, Math.min(WORLD_H - 120, anchor.y + Math.sin(ang) * dist)),
      planet: anchor.name,
      surveyed: false,
      mined: 0,
      remaining: baseYield,
    };
  });

  // Asteroid fields: 5 clusters of 14 rocks each, seeded positions.
  const asteroids = [];
  for (let c = 0; c < 5; c++) {
    const ax = rng.range(600, WORLD_W - 600);
    const ay = rng.range(500, WORLD_H - 500);
    for (let k = 0; k < 14; k++) {
      asteroids.push({
        x: ax + rng.range(-260, 260),
        y: ay + rng.range(-200, 200),
        r: rng.range(9, 26),
        rot: rng.range(0, Math.PI * 2),
        spin: rng.range(-0.4, 0.4),
        vx: rng.range(-6, 6),
        vy: rng.range(-6, 6),
      });
    }
  }

  // Drifting mines: 18 of them, scattered away from the homeworld.
  const mines = [];
  for (let i = 0; i < 18; i++) {
    let x = rng.range(300, WORLD_W - 300);
    let y = rng.range(300, WORLD_H - 300);
    const dx = x - planets[0].x;
    const dy = y - planets[0].y;
    if (dx * dx + dy * dy < 500 * 500) { x += 700; y += 500; }
    mines.push({
      x: Math.max(120, Math.min(WORLD_W - 120, x)),
      y: Math.max(120, Math.min(WORLD_H - 120, y)),
      r: 12,
      armed: true,
      pulse: rng.range(0, Math.PI * 2),
    });
  }

  // Starfield: 420 background stars in world space (parallax layer 0.5).
  const stars = [];
  for (let i = 0; i < 420; i++) {
    stars.push({
      x: rng.range(0, WORLD_W),
      y: rng.range(0, WORLD_H),
      r: rng.range(0.6, 2.2),
      tw: rng.range(0, Math.PI * 2),
      warm: rng.float() < 0.3,
    });
  }

  // Nebula blobs: 9 soft colour washes for depth.
  const nebulae = [];
  const nebColors = ['#1d3a5f', '#3a1d5f', '#0f4a3a', '#5f2a1d', '#2a1d4a'];
  for (let i = 0; i < 9; i++) {
    nebulae.push({
      x: rng.range(0, WORLD_W),
      y: rng.range(0, WORLD_H),
      r: rng.range(320, 640),
      color: nebColors[i % nebColors.length],
    });
  }

  return { planets, sites, asteroids, mines, stars, nebulae, cx, cy };
}

// Distance helpers shared by ship, missions and render.
export function dist(ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  return Math.sqrt(dx * dx + dy * dy);
}

export function nearestPlanet(world, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const p of world.planets) {
    const d = dist(x, y, p.x, p.y) - p.radius;
    if (d < bestD) { bestD = d; best = p; }
  }
  return { planet: best, gap: bestD };
}

export function nearestSite(world, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const s of world.sites) {
    const d = dist(x, y, s.x, s.y);
    if (d < bestD) { bestD = d; best = s; }
  }
  return { site: best, gap: bestD };
}
