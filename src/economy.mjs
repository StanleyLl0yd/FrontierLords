export function resolveProduction(resources, production, upkeep) {
  const next = {};
  for (const key of ["food", "wood", "gold"]) {
    const values = [resources[key], production[key], upkeep[key]];
    if (!values.every(value => Number.isSafeInteger(value) && value >= 0)) {
      throw new RangeError("Invalid resource quantity");
    }
    const total = values[0] + values[1] - values[2];
    if (!Number.isSafeInteger(total)) throw new RangeError("Resource overflow");
    next[key] = Math.max(0, total);
  }
  return next;
}
