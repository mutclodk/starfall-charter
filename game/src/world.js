// World generation for the Veil Reach: planets, sites, asteroid fields,
// drifting mines and the background starfield — all placed with the seeded
// RNG so the sector is identical on every load.
import { PLANETS, SITES, WORLD_W, WORLD_H } from './config.js';
import { makeRng } from './rng.js';

export function buildWorld(seed) {
  const rng = makeRng(seed);

  // Planets: jittered grid cells so no two planets crowd each other.
  const cols = 4;
  const rows = 3;
  const cellW = WORLD_W / cols;
  const cellH = WORLD_H / rows;
  const planets = PLANETS.map((p, i) => {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const x = col * cellW + cellW * 0.5 + rng.range(-cellW * 0.28, cellW * 0.28);
    const y = row * cellH + cellH * 0.5 + rng.range(-cellH * 0.28, cellH * 0.28);
    return { ...p, index: i, x, y, surveyed: false };
  });

  // Sites: outposts orbit their planet; everything else scatters with a
  // minimum gap from planets so icons never overlap a planet.
  const sites = SITES.map((s, i) => {
    let x;
    let y;
    if (s.kind === 'outpost') {
      const p = planets[s.near];
      const ang = rng.range(0, Math.PI * 2);
      const dist = p.radius + rng.range(150, 240);
      x = p.x + Math.cos(ang) * dist;
      y = p.y + Math.sin(ang) * dist;
    } else {
      let tries = 0;
      do {
        x = rng.range(240, WORLD_W - 240);
        y = rng.range(240, WORLD_H - 240);
        tries++;
      } while (tries < 40 && planets.some((p) => Math.hypot(p.x - x, p.y - y) < p.radius + 170));
    }
    return { ...s, index: i, x, y, surveyed: false, scanned: 0 };
  });

  // Asteroid fields: 5 clusters of 10–16 rocks each.
  const asteroids = [];
  for (let f = 0; f < 5; f++) {
    const cx = rng.range(500, WORLD_W - 500);
    const cy = rng.range(500, WORLD_H - 500);
    const count = rng.int(10, 16);
    for (let k = 0; k < count; k++) {
      const a = rng.range(0, Math.PI * 2);
      const d = rng.range(0, 260);
      asteroids.push({
        x: cx + Math.cos(a) * d,
        y: cy + Math.sin(a) * d,
        r: rng.range(10, 26),
        rot: rng.range(0, Math.PI * 2),
        spin: rng.range(-0.02, 0.02),
        verts: Array.from({ length: 7 }, () => rng.range(0.75, 1.2)),
      });
    }
  }

  // Drifting mines: 26, kept clear of the spawn planet.
  const mines = [];
  for (let i = 0; i < 26; i++) {
    const x = rng.range(300, WORLD_W - 300);
    const y = rng.range(300, WORLD_H - 300);
    if (Math.hypot(x - planets[0].x, y - planets[0].y) < 500) continue;
    mines.push({ x, y, r: 12, armed: true, drift: rng.range(0, Math.PI * 2) });
  }

  // Background stars (two parallax layers, world-locked).
  const stars = [];
  for (let i = 0; i < 420; i++) {
    stars.push({
      x: rng.range(0, WORLD_W),
      y: rng.range(0, WORLD_H),
      s: rng.range(0.6, 2.2),
      layer: rng.next() < 0.5 ? 0.35 : 0.7,
      tw: rng.range(0, Math.PI * 2),
    });
  }

  return { planets, sites, asteroids, mines, stars, seed };
}

// Nearest site of any kind to a point, with distance.
export function nearestSite(world, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const s of world.sites) {
    const d = Math.hypot(s.x - x, s.y - y);
    if (d < bestD) {
      bestD = d;
      best = s;
    }
  }
  return { site: best, dist: bestD };
}

// Nearest planet to a point, with distance to its surface.
export function nearestPlanet(world, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const p of world.planets) {
    const d = Math.hypot(p.x - x, p.y - y) - p.radius;
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return { planet: best, dist: bestD };
}
