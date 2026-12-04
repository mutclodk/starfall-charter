// Discovery log: a short, visible feed of finds. New entries push older
// ones down; the panel keeps the last 6.
export function makeLog() {
  return { entries: [] };
}

export function logAdd(log, text, tag) {
  log.entries.unshift({ text, tag: tag || 'INFO', t: 0 });
  if (log.entries.length > 6) log.entries.length = 6;
}

export function logTick(log, dt) {
  for (const e of log.entries) e.t += dt;
}
