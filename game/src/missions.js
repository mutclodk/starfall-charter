// STARFALL CHARTER — missions.js
// 24 contracts, win/fail conditions and the pirate raider. Contracts are
// generated deterministically from CONTRACT_DEFS; progress is checked every
// tick against live cargo, survey counts and mined totals.

import { CONTRACT_DEFS, WIN_PLANETS, WIN_CONTRACTS, PIRATE_NAME, TUNE } from './config.js';
import { dist } from './world.js';

export function generateContracts(rng, planets) {
  const shuffledPlanets = rng.shuffle(planets.map((p) => p.name));
  return CONTRACT_DEFS.map((def, i) => {
    const dest = shuffledPlanets[i % shuffledPlanets.length];
    const c = {
      id: i,
      type: def.type,
      resource: def.resource || null,
      amount: def.amount || 0,
      count: def.count || 0,
      reward: def.reward,
      dest,
      status: 'open', // open | accepted | done
      progress: 0,
    };
    c.title = contractTitle(c);
    return c;
  });
}

export function contractTitle(c) {
  if (c.type === 'deliver') return `Deliver ${c.amount} ${c.resource} to ${c.dest}`;
  if (c.type === 'survey') return `Survey ${c.count} sites anywhere in the Reach`;
  if (c.type === 'mine') return `Mine ${c.amount} ${c.resource} from the belts`;
  return 'Charter contract';
}

// Progress check for accepted contracts. Mutates contract status; returns
// a list of contracts completed on this tick (for log + payout).
export function updateContracts(game) {
  const done = [];
  const surveyedSites = game.world.sites.filter((s) => s.surveyed).length;
  for (const c of game.contracts) {
    if (c.status !== 'accepted') continue;
    if (c.type === 'deliver') {
      c.progress = Math.min(game.ship.cargo[c.resource] || 0, c.amount);
      const near = game.nearestPlanet && game.nearestPlanet.planet;
      if (c.progress >= c.amount && near && near.name === c.dest) {
        completeContract(game, c);
        done.push(c);
      }
    } else if (c.type === 'survey') {
      c.progress = Math.min(surveyedSites, c.count);
      if (c.progress >= c.count) {
        completeContract(game, c);
        done.push(c);
      }
    } else if (c.type === 'mine') {
      c.progress = Math.min(game.ship.mined[c.resource] || 0, c.amount);
      if (c.progress >= c.amount) {
        completeContract(game, c);
        done.push(c);
      }
    }
  }
  return done;
}

function completeContract(game, c) {
  c.status = 'done';
  if (c.type === 'deliver') {
    game.ship.cargo[c.resource] -= c.amount; // cargo handed over
  }
  game.ship.credits += c.reward;
  game.contractsDone += 1;
  game.log.add(`Contract complete: ${c.title} — +${c.reward} CR`, game.tick);
  game.banner = { text: `CONTRACT COMPLETE +${c.reward} CR`, ticks: 150, color: '#ffd94a' };
}

export function acceptContract(game, id) {
  const c = game.contracts[id];
  if (!c || c.status !== 'open') return false;
  c.status = 'accepted';
  game.log.add(`Accepted: ${c.title}`, game.tick);
  return true;
}

// --- Win / fail ------------------------------------------------------------
export function checkEnd(game) {
  const surveyedPlanets = game.world.planets.filter((p) => p.surveyed).length;
  if (surveyedPlanets >= WIN_PLANETS || game.contractsDone >= WIN_CONTRACTS) {
    return { end: true, win: true, reason: surveyedPlanets >= WIN_PLANETS
      ? 'ALL 12 WORLDS SURVEYED — CHARTER COMPLETE'
      : '8 CONTRACTS COMPLETE — CHARTER COMPLETE' };
  }
  if (game.ship.hull <= 0) return { end: true, win: false, reason: 'HULL DESTROYED — THE REACH KEEPS YOUR WRECK' };
  if (game.ship.fuel <= 0) return { end: true, win: false, reason: 'OUT OF FUEL — ADRIFT IN THE DARK' };
  return { end: false };
}

// --- Pirate raider ----------------------------------------------------------
// One named enemy: The Hollow Corsair. Chases when the ship comes close,
// bumps the hull and steals credits on contact. Deterministic steering.
export function createPirate(world) {
  const anchor = world.planets[9]; // Nadir Gate, the corsair's hunting ground
  return {
    name: PIRATE_NAME,
    x: anchor.x + 420,
    y: anchor.y - 260,
    vx: 0,
    vy: 0,
    angle: 0,
    state: 'patrol', // patrol | chasing
    patrolAngle: 0,
    cooldownTicks: 0,
  };
}

export function updatePirate(pirate, ship, dt, tick) {
  const d = dist(pirate.x, pirate.y, ship.x, ship.y);
  const chase = d < 520;
  pirate.state = chase ? 'chasing' : 'patrol';
  let tx;
  let ty;
  if (chase) {
    tx = ship.x;
    ty = ship.y;
  } else {
    pirate.patrolAngle += dt * 0.25;
    tx = pirate.x + Math.cos(pirate.patrolAngle) * 200;
    ty = pirate.y + Math.sin(pirate.patrolAngle) * 140;
  }
  const want = Math.atan2(ty - pirate.y, tx - pirate.x);
  let diff = want - pirate.angle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  pirate.angle += Math.max(-2.2 * dt, Math.min(2.2 * dt, diff));
  const speed = chase ? 235 : 90;
  pirate.vx = Math.cos(pirate.angle) * speed;
  pirate.vy = Math.sin(pirate.angle) * speed;
  pirate.x += pirate.vx * dt;
  pirate.y += pirate.vy * dt;
  if (pirate.cooldownTicks > 0) pirate.cooldownTicks -= 1;
  return d;
}

// Pirate contact: hull damage + credit theft, once per cooldown.
export function pirateContact(game) {
  const p = game.pirate;
  if (p.cooldownTicks > 0) return;
  p.cooldownTicks = 120;
  game.ship.hull = Math.max(0, game.ship.hull - TUNE.pirateDamage);
  const stolen = Math.min(game.ship.credits, TUNE.pirateSteal);
  game.ship.credits -= stolen;
  game.log.add(`${PIRATE_NAME} struck! -${TUNE.pirateDamage} HULL, -${stolen} CR stolen`, game.tick);
  game.banner = { text: `${PIRATE_NAME} HIT YOU -${TUNE.pirateDamage} HULL`, ticks: 120, color: '#ff5a4a' };
}
