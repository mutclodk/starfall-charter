// Contracts (missions): accept from the board, track progress against the
// live game state, complete for credits. Win = survey all 12 planets or
// complete 8 contracts. Fail = hull 0 or fuel 0 while adrift.
import { CONTRACTS } from './config.js';

export function makeMissions() {
  return {
    contracts: CONTRACTS.map((c) => ({ ...c, state: 'open', progress: 0, mined: 0 })),
    accepted: [],
    completedCount: 0,
    planetsSurveyed: 0,
    sitesSurveyed: 0,
    won: false,
    lost: false,
    loseReason: '',
  };
}

export function acceptContract(missions, id) {
  const c = missions.contracts.find((x) => x.id === id);
  if (!c || c.state !== 'open') return false;
  c.state = 'active';
  missions.accepted.push(id);
  return true;
}

export function contractProgress(missions, c) {
  if (c.kind === 'survey') return c.progress;
  if (c.kind === 'mine') return c.mined;
  return c.progress;
}

// Recompute every active contract against the current state. Returns the
// contracts completed by this tick (for log + payout).
export function tickMissions(missions, game) {
  const done = [];
  for (const c of missions.contracts) {
    if (c.state !== 'active') continue;
    if (c.kind === 'survey') {
      if (c.siteKind === 'planet') c.progress = missions.planetsSurveyed;
      else if (c.siteKind === 'any') c.progress = missions.sitesSurveyed;
      else c.progress = game.surveyedByKind[c.siteKind] || 0;
    } else if (c.kind === 'mine') {
      c.mined = game.minedTotal[c.res] || 0;
    } else if (c.kind === 'deliver') {
      c.progress = game.delivered[c.id] || 0;
    }
    if (contractProgress(missions, c) >= c.amount) {
      c.state = 'done';
      missions.completedCount++;
      game.ship.credits += c.reward;
      done.push(c);
    }
  }
  return done;
}

// Deliver cargo at a planet/outpost: any active delivery contract whose
// destination matches takes what it needs from the hold.
export function tryDeliver(missions, game, planetIndex) {
  const took = [];
  for (const c of missions.contracts) {
    if (c.state !== 'active' || c.kind !== 'deliver' || c.planet !== planetIndex) continue;
    const need = c.amount - (game.delivered[c.id] || 0);
    const have = game.ship.cargo[c.res] || 0;
    const give = Math.min(need, have);
    if (give > 0) {
      game.ship.cargo[c.res] -= give;
      game.delivered[c.id] = (game.delivered[c.id] || 0) + give;
      took.push({ contract: c, amount: give });
    }
  }
  return took;
}

export function checkWinLose(missions, game) {
  if (missions.planetsSurveyed >= 12 || missions.completedCount >= 8) {
    missions.won = true;
    return 'win';
  }
  if (game.ship.hull <= 0) {
    missions.lost = true;
    missions.loseReason = 'HULL DESTROYED';
    return 'lose';
  }
  if (game.ship.fuel <= 0 && Math.hypot(game.ship.vx, game.ship.vy) < 4) {
    missions.lost = true;
    missions.loseReason = 'ADRIFT — OUT OF FUEL';
    return 'lose';
  }
  return null;
}
