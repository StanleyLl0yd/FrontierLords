import {MAX_BUILDING_LEVEL,TROOPS_PER_BARRACKS,BUILD_COSTS,RECRUIT_COST,LIVING_PROFILE} from './rules.mjs';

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
  checkInteger(farm, MAX_BUILDING_LEVEL);
  checkInteger(lumberMill, MAX_BUILDING_LEVEL);
  checkInteger(barracks, MAX_BUILDING_LEVEL);
  checkInteger(settlement.troops, TROOPS_PER_BARRACKS * barracks);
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

  if (typeof type!=='string' || !Object.hasOwn(BUILD_COSTS,type)) return { settlement, resources, ok: false };
  const key=type,cost=BUILD_COSTS[key];

  const level = settlement.buildings[key];

  if (
    level >= MAX_BUILDING_LEVEL ||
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

  const capacity = TROOPS_PER_BARRACKS * settlement.buildings.barracks;

  if (
    settlement.troops >= capacity ||
    resources.food < RECRUIT_COST.food ||
    resources.gold < RECRUIT_COST.gold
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
      food: resources.food - RECRUIT_COST.food,
      gold: resources.gold - RECRUIT_COST.gold,
    },
    ok: true,
  };
}

export function settlementProduction(settlement,profile) {
  validateSettlement(settlement);

  const { farm, lumberMill } = settlement.buildings;

  return {
    food: 3 + 2 * farm,
    wood: 2 + 2 * lumberMill,
    gold: 1 + (profile===LIVING_PROFILE ? farm+lumberMill+settlement.buildings.barracks : 0),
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
