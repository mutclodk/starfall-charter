// STARFALL CHARTER — ship.js
// Ship physics, fuel, hull and cargo. Pure step function: given input and
// a fixed dt it advances state deterministically (no clock, no Math.random).

import { SHIP_CLASSES, TUNE } from './config.js';

export function createShip(classIndex, startX, startY) {
  const cls = SHIP_CLASSES[classIndex] || SHIP_CLASSES[0];
  return {
    classIndex,
    className: cls.name,
    x: startX,
    y: startY,
    angle: -Math.PI / 2, // nose up
    vx: 0,
    vy: 0,
    thrust: cls.thrust,
    turn: cls.turn,
    hullMax: cls.hull,
    hull: cls.hull,
    fuelMax: cls.fuel,
    fuel: cls.fuel,
    cargoMax: cls.cargo,
    cargo: { 'HELIUM-3': 0, TITANIUM: 0, XENOCRYSTAL: 0, DATA: 0 },
    mined: { 'HELIUM-3': 0, TITANIUM: 0, XENOCRYSTAL: 0, DATA: 0 },
    credits: TUNE.startCredits,
    thrusting: false,
    scanProgress: 0,
    scanTarget: null, // {kind:'planet'|'site', ref}
    mineProgress: 0,
    invulnTicks: 0, // brief grace after a hit so one rock is one hit
  };
}

export function cargoUsed(ship) {
  return ship.cargo['HELIUM-3'] + ship.cargo.TITANIUM + ship.cargo.XENOCRYSTAL + ship.cargo.DATA;
}

export function cargoFree(ship) {
  return Math.max(0, ship.cargoMax - cargoUsed(ship));
}

// One fixed-dt physics step. input: {thrust, reverse, left, right} booleans.
export function updateShip(ship, input, dt, worldW, worldH) {
  const cls = SHIP_CLASSES[ship.classIndex];
  const scanRate = cls.name === 'Surveyor' ? 1.67 : 1;

  if (input.left) ship.angle -= TUNE.turnRate * ship.turn * dt;
  if (input.right) ship.angle += TUNE.turnRate * ship.turn * dt;

  ship.thrusting = false;
  if (ship.fuel > 0) {
    if (input.thrust) {
      const a = TUNE.thrustAccel * ship.thrust;
      ship.vx += Math.cos(ship.angle) * a * dt;
      ship.vy += Math.sin(ship.angle) * a * dt;
      ship.fuel = Math.max(0, ship.fuel - TUNE.fuelBurn * dt);
      ship.thrusting = true;
    } else if (input.reverse) {
      const a = TUNE.thrustAccel * 0.55 * ship.thrust;
      ship.vx -= Math.cos(ship.angle) * a * dt;
      ship.vy -= Math.sin(ship.angle) * a * dt;
      ship.fuel = Math.max(0, ship.fuel - TUNE.fuelBurn * 0.6 * dt);
      ship.thrusting = true;
    }
  }
  ship.fuel = Math.max(0, ship.fuel - TUNE.fuelIdle * dt);

  // Drag + soft speed cap.
  const damp = Math.exp(-TUNE.drag * dt);
  ship.vx *= damp;
  ship.vy *= damp;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > TUNE.maxSpeed) {
    ship.vx = (ship.vx / speed) * TUNE.maxSpeed;
    ship.vy = (ship.vy / speed) * TUNE.maxSpeed;
  }

  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  // Soft world edge: bounce back in-bounds.
  if (ship.x < 60) { ship.x = 60; ship.vx = Math.abs(ship.vx) * 0.5; }
  if (ship.x > worldW - 60) { ship.x = worldW - 60; ship.vx = -Math.abs(ship.vx) * 0.5; }
  if (ship.y < 60) { ship.y = 60; ship.vy = Math.abs(ship.vy) * 0.5; }
  if (ship.y > worldH - 60) { ship.y = worldH - 60; ship.vy = -Math.abs(ship.vy) * 0.5; }

  if (ship.invulnTicks > 0) ship.invulnTicks -= 1;
  return scanRate;
}

export function damageShip(ship, amount, game) {
  if (ship.invulnTicks > 0) return false;
  ship.hull = Math.max(0, ship.hull - amount);
  ship.invulnTicks = 45; // 0.75 s grace
  if (game) game.banner = { text: `HULL HIT -${amount}`, ticks: 90, color: '#ff5a4a' };
  return true;
}

// Add resource to cargo, respecting capacity. Returns units actually stored.
export function addCargo(ship, resource, amount) {
  const free = cargoFree(ship);
  const take = Math.max(0, Math.min(amount, free));
  if (take > 0) {
    ship.cargo[resource] += take;
    ship.mined[resource] += take;
  }
  return take;
}
