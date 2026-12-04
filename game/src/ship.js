// Ship state and physics: thrust, steering, fuel burn, hull damage,
// cargo holds. Pure arithmetic on the game state — no randomness here.
import { WORLD_W, WORLD_H } from './config.js';

export function makeShip(shipClass, spawnX, spawnY) {
  return {
    cls: shipClass,
    x: spawnX,
    y: spawnY,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    hull: shipClass.hull,
    maxHull: shipClass.hull,
    fuel: shipClass.fuel,
    maxFuel: shipClass.fuel,
    cargo: { 'HELIUM-3': 0, TITANIUM: 0, XENOCRYSTAL: 0, DATA: 0 },
    cargoCap: shipClass.cargo,
    credits: 120,
    thrusting: false,
    mining: false,
    miningTarget: null,
    scanProgress: 0,
    scanTarget: null,
    invuln: 0,
  };
}

export function cargoUsed(ship) {
  return Object.values(ship.cargo).reduce((a, b) => a + b, 0);
}

export function cargoFree(ship) {
  return Math.max(0, ship.cargoCap - cargoUsed(ship));
}

// One fixed physics tick (dt in seconds). Returns events for the log/audio.
export function stepShip(ship, input, dt) {
  const events = [];
  const accel = 260 * ship.cls.speed;
  const turnRate = 3.4;

  if (input.left) ship.angle -= turnRate * dt;
  if (input.right) ship.angle += turnRate * dt;

  ship.thrusting = false;
  if ((input.up || input.thrust) && ship.fuel > 0) {
    ship.vx += Math.cos(ship.angle) * accel * dt;
    ship.vy += Math.sin(ship.angle) * accel * dt;
    ship.fuel = Math.max(0, ship.fuel - 2.2 * dt);
    ship.thrusting = true;
  }
  if (input.down && ship.fuel > 0) {
    ship.vx -= Math.cos(ship.angle) * accel * 0.55 * dt;
    ship.vy -= Math.sin(ship.angle) * accel * 0.55 * dt;
    ship.fuel = Math.max(0, ship.fuel - 1.4 * dt);
  }

  // Drag and speed cap.
  ship.vx *= 0.995;
  ship.vy *= 0.995;
  const maxSpeed = 340 * ship.cls.speed;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > maxSpeed) {
    ship.vx = (ship.vx / speed) * maxSpeed;
    ship.vy = (ship.vy / speed) * maxSpeed;
  }

  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  ship.x = Math.max(40, Math.min(WORLD_W - 40, ship.x));
  ship.y = Math.max(40, Math.min(WORLD_H - 40, ship.y));
  if (ship.invuln > 0) ship.invuln -= dt;

  if (ship.fuel <= 0 && speed < 4) events.push('adrift');
  return events;
}

export function damageHull(ship, amount, cause) {
  if (ship.invuln > 0) return null;
  ship.hull = Math.max(0, ship.hull - amount);
  ship.invuln = 0.9;
  return { amount, cause };
}

export function refuel(ship) {
  const need = ship.maxFuel - ship.fuel;
  if (need <= 0.5) return 0;
  const cost = Math.ceil(need * 0.6);
  if (ship.credits < cost) return 0;
  ship.credits -= cost;
  ship.fuel = ship.maxFuel;
  return cost;
}
