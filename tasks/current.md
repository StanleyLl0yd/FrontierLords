# M2 delegated task: settlement construction and recruitment
Return only complete JavaScript ES module source for src/settlement.mjs. No markdown, tools, dependencies, network or file access.
Implement pure functions operating on a settlement object {buildings:{farm:0,lumberMill:0,barracks:0},troops:0} and resources {food,wood,gold}.
Exports:
- createSettlement(): fresh object with initial values above.
- build(settlement,resources,type): returns {settlement,resources,ok} without mutation. Allowed types farm, lumberMill, barracks. Farm costs 5 wood and 2 gold; lumberMill 4 wood and 3 gold; barracks 8 wood and 5 gold. Max 3 levels per type. Reject unknown type, insufficient resources or cap with ok:false and unchanged inputs.
- recruit(settlement,resources): same result shape. Requires barracks level >=1; costs 2 food and 2 gold per troop; capacity 3 troops per barracks level.
- settlementProduction(settlement): returns {food:3+2*farm,wood:2+2*lumberMill,gold:1}.
- settlementUpkeep(settlement): returns {food:4+Math.ceil(troops/2),wood:0,gold:0}.
Validate state and resources as nonnegative safe integers, enforce level and troop bounds, throw RangeError for invalid numeric state. Avoid prototype property lookup for untrusted type. No global mutable state. Keep code small. Independent review and tests follow. Do not modify other modules.
