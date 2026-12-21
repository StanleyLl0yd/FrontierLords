const MAX_LEVEL = 3;

const isObject = (value) => value !== null && typeof value === 'object';

function checkInteger(value, max = Number.MAX_SAFE_INTEGER) {
  if (!Number.isSafeInteger(value) || value < 0 || value > max) {
    throw new RangeError('Invalid numeric value');
  }
  return value;
}

function validateSettlement(settlement) {
  if (!isObject(settlement) || !isObject(settlement.buildings)) {
    throw new RangeError('Invalid settlement');
  }

  const { farm, lumberMill, barracks } = settlement.buildings;
  checkInteger(farm, MAX_LEVEL);
  checkInteger(lumberMill, MAX_LEVEL);
  checkInteger(barracks, MAX_LEVEL);
  checkInteger(settlement.troops, 3 * barracks);
}

function validateResources(resources) {
  if (!isObject(resources)) {
    throw new RangeError('Invalid resources');
  }

  checkInteger(resources.food);
  checkInteger(resources.wood);
  checkInteger(resources.gold);
}

export function createSettlement() {
  return {
    buildings: { farm: 0, lumberMill: 0, barracks: 0 },
    troops: 0,
  };
}

export function build(settlement, resources, type) {
  validateSettlement(settlement);
  validateResources(resources);

  let cost;
  let key;

  switch (type) {
    case 'farm':
      cost = { wood: 5, gold: 2 };
      key = 'farm';
      break;
    case 'lumberMill':
      cost = { wood: 4, gold: 3 };
      key = 'lumberMill';
      break;
    case 'barracks':
      cost = { wood: 8, gold: 5 };
      key = 'barracks';
      break;
    default:
      return { settlement, resources, ok: false };
  }

  const level = settlement.buildings[key];

  if (
    level >= MAX_LEVEL ||
    resources.wood < cost.wood ||
    resources.gold < cost.gold
  ) {
    return { settlement, resources, ok: false };
  }

  return {
    settlement: {
      ...settlement,
      buildings: { ...settlement.buildings, [key]: level + 1 },
    },
    resources: {
      ...resources,
      wood: resources.wood - cost.wood,
      gold: resources.gold - cost.gold,
    },
    ok: true,
  };
}

export function recruit(settlement, resources) {
  validateSettlement(settlement);
  validateResources(resources);

  const capacity = 3 * settlement.buildings.barracks;

  if (
    settlement.troops >= capacity ||
    resources.food < 2 ||
    resources.gold < 2
  ) {
    return { settlement, resources, ok: false };
  }

  return {
    settlement: {
      ...settlement,
      troops: settlement.troops + 1,
    },
    resources: {
      ...resources,
      food: resources.food - 2,
      gold: resources.gold - 2,
    },
    ok: true,
  };
}

export function settlementProduction(settlement) {
  validateSettlement(settlement);

  const { farm, lumberMill } = settlement.buildings;

  return {
    food: 3 + 2 * farm,
    wood: 2 + 2 * lumberMill,
    gold: 1,
  };
}

export function settlementUpkeep(settlement) {
  validateSettlement(settlement);

  return {
    food: 4 + Math.ceil(settlement.troops / 2),
    wood: 0,
    gold: 0,
  };
}
