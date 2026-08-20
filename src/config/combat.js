/**
 * Data-only combat definitions. Timings are expressed in seconds and damage is
 * resolved independently from rendering so keyboard and gesture input can share
 * exactly the same rules.
 */
const moves = {
  punch: {
    actor: 'player', animation: 'attack_punch', damageKind: 'melee',
    startup: 0.12, active: [[0.12, 0.2]], recovery: 0.22, cooldown: 0.38,
    damage: 8, powerDamage: 4, range: 6.4, energyCost: 0,
    poiseDamage: 12, knockback: 0.65, hitStop: 0.065,
    destruction: { power: 0.45, radius: 1.8, debris: 7 },
    tags: ['melee', 'chain'],
  },
  punchFinisher: {
    actor: 'player', animation: 'attack_punch_finisher', damageKind: 'melee',
    startup: 0.2, active: [[0.2, 0.31]], recovery: 0.37, cooldown: 0.62,
    damage: 15, powerDamage: 6, range: 6.4, energyCost: 0,
    poiseDamage: 28, knockback: 1.15, hitStop: 0.105,
    destruction: { power: 1.05, radius: 3.1, debris: 16 },
    tags: ['melee', 'chain-finisher', 'launch'],
  },
  rush: {
    actor: 'player', animation: 'attack_rush', damageKind: 'melee',
    startup: 0.08, active: [[0.08, 0.17]], recovery: 0.19, cooldown: 0.34,
    damage: 5, powerDamage: 13, range: 7.3, energyCost: 0,
    poiseDamage: 9, knockback: 0.5, hitStop: 0.055,
    destruction: { power: 0.55, powerScale: 0.55, radius: 2.1, debris: 8 },
    tags: ['melee', 'gesture-scaled', 'chain'],
  },
  projectile: {
    actor: 'player', animation: 'attack_light_bolt', damageKind: 'projectile',
    startup: 0.09, active: [[0.09, 0.11]], recovery: 0.12, cooldown: 0.2,
    damage: 5, powerDamage: 12, range: 22, energyCost: 0,
    poiseDamage: 5, knockback: 0.22, hitStop: 0.035,
    destruction: { power: 0.3, powerScale: 0.35, radius: 1.35, debris: 5 },
    tags: ['ranged', 'gesture-scaled', 'intercept'],
  },
  beam: {
    actor: 'player', animation: 'attack_beam', damageKind: 'beam',
    startup: 0.36, active: [[0.36, 0.71]], recovery: 0.39, cooldown: 1.1,
    damage: 18, powerDamage: 0, range: 22, energyCost: 35,
    poiseDamage: 22, knockback: 0.35, hitStop: 0.08,
    destruction: { power: 1.15, radius: 3.5, debris: 18 },
    tags: ['ranged', 'beam', 'armor-pierce'],
  },
  dart: {
    actor: 'player', animation: 'attack_dart', damageKind: 'dart',
    startup: 0.11, active: [[0.11, 0.13]], recovery: 0.22, cooldown: 0.72,
    damage: 9, powerDamage: 7, range: 24, energyCost: 8,
    poiseDamage: 7, knockback: 0.08, hitStop: 0.025,
    destruction: { power: 0.42, powerScale: 0.25, radius: 1.6, debris: 6 },
    tags: ['ranged', 'gesture-scaled', 'intercept'],
  },
  spiral: {
    actor: 'player', animation: 'attack_spiral', damageKind: 'spiral',
    startup: 0.28, active: [[0.28, 0.48]], recovery: 0.44, cooldown: 4.8,
    damage: 42, powerDamage: 12, range: 9.2, energyCost: 35,
    poiseDamage: 55, knockback: 1.2, hitStop: 0.09,
    bossDamageMultiplier: 0.58,
    destruction: { power: 1.75, powerScale: 0.45, radius: 5.2, debris: 28 },
    tags: ['melee', 'gesture-scaled', 'guard-break', 'armor-break'],
  },
  tornado: {
    actor: 'player', animation: 'attack_tornado', damageKind: 'control',
    startup: 0.31, active: [[0.31, 2.5]], recovery: 0.51, cooldown: 7,
    damage: 0, powerDamage: 0, range: 24, energyCost: 22,
    poiseDamage: 40, knockback: 0, hitStop: 0,
    status: { id: 'tornado-stun', duration: 3.2, bossDuration: 2.15 },
    destruction: { power: 0.8, powerScale: 0.45, radius: 4.5, debris: 20 },
    tags: ['ranged', 'control', 'setup'],
  },
  poop: {
    actor: 'player', animation: 'attack_stink', damageKind: 'poop',
    startup: 0.38, active: [[0.38, 2.7]], recovery: 0.48, cooldown: 8.5,
    damage: 31, powerDamage: 0, range: 24, energyCost: 28,
    poiseDamage: 34, knockback: 0.12, hitStop: 0.075,
    status: { id: 'stink-stun', duration: 4.8, bossDuration: 3.2, stage3Duration: 6.2 },
    destruction: { power: 0.68, radius: 3.2, debris: 10 },
    tags: ['ranged', 'control', 'setup'],
  },
  launchFinisher: {
    actor: 'player', animation: 'attack_launch_finisher', damageKind: 'melee',
    startup: 0.24, active: [[0.24, 0.34]], recovery: 0.44, cooldown: 0.82,
    damage: 34, powerDamage: 16, range: 8.2, energyCost: 0,
    poiseDamage: 80, knockback: 2.4, hitStop: 0.12,
    destruction: { power: 2.2, powerScale: 0.5, radius: 6.2, debris: 34 },
    tags: ['melee', 'finisher', 'launch'],
  },
  enemyMelee: {
    actor: 'enemy', animation: 'enemy_melee', damageKind: 'enemy-melee',
    startup: 0.46, active: [[0.46, 0.55]], recovery: 0.3, cooldown: 1.18,
    damage: 8, powerDamage: 5, range: 5.4, energyCost: 0,
    poiseDamage: 18, knockback: 0.4, hitStop: 0.07,
    destruction: { power: 0.72, radius: 2.5, debris: 11 },
    tags: ['enemy', 'melee'],
  },
  enemySmash: {
    actor: 'enemy', animation: 'enemy_smash', damageKind: 'enemy-smash',
    startup: 0.72, active: [[0.72, 0.84]], recovery: 0.42, cooldown: 1.5,
    damage: 13, powerDamage: 7, range: 6.2, energyCost: 0,
    poiseDamage: 42, knockback: 0.9, hitStop: 0.11,
    destruction: { power: 1.55, radius: 4.8, debris: 25 },
    tags: ['enemy', 'melee', 'heavy', 'unblockable-late'],
  },
  enemyTailSweep: {
    actor: 'enemy', animation: 'enemy_tail_sweep', damageKind: 'enemy-tail',
    startup: 0.64, active: [[0.64, 0.76]], recovery: 0.38, cooldown: 1.45,
    damage: 10, powerDamage: 6, range: 6.6, energyCost: 0,
    poiseDamage: 30, knockback: 0.8, hitStop: 0.09,
    destruction: { power: 1.25, radius: 4.2, debris: 20 },
    tags: ['enemy', 'melee', 'sweep'],
  },
  enemyCharge: {
    actor: 'enemy', animation: 'enemy_charge', damageKind: 'enemy-charge',
    startup: 0.72, active: [[0.72, 0.84]], recovery: 0.32, cooldown: 1.55,
    damage: 11, powerDamage: 7, range: 6.2, energyCost: 0,
    poiseDamage: 36, knockback: 1, hitStop: 0.1,
    destruction: { power: 1.4, radius: 4.5, debris: 23 },
    tags: ['enemy', 'melee', 'charge'],
  },
  enemyRock: {
    actor: 'enemy', animation: 'enemy_throw', damageKind: 'enemy-projectile',
    startup: 1.02, active: [[1.02, 1.05]], recovery: 0.3, cooldown: 4.7,
    damage: 8, powerDamage: 5, range: 30, energyCost: 0,
    poiseDamage: 24, knockback: 0.75, hitStop: 0.08,
    destruction: { power: 1, radius: 3.4, debris: 15 },
    tags: ['enemy', 'ranged', 'interceptable'],
  },
};

function deepFreeze(value) {
  if (!value || typeof value !== 'object' || Object.isFrozen(value)) return value;
  Object.values(value).forEach(deepFreeze);
  return Object.freeze(value);
}

export const COMBAT_MOVES = deepFreeze(moves);

export function getCombatMove(id) {
  const move = COMBAT_MOVES[id];
  if (!move) throw new Error(`Unknown combat move: ${id}`);
  return move;
}

export function getMoveDuration(id) {
  const move = getCombatMove(id);
  return move.startup + (move.active.at(-1)?.[1] ?? move.startup) - move.startup + move.recovery;
}

/** Resolve only stable scalar values; status, hitboxes and presentation remain data. */
export function resolveCombatMove(id, options = {}) {
  const move = getCombatMove(id);
  const power = Math.min(1, Math.max(0, options.power ?? 0));
  const statMultiplier = options.statMultiplier ?? 1;
  const difficultyMultiplier = options.difficultyMultiplier ?? 1;
  let damage = (move.damage + move.powerDamage * power) * statMultiplier * difficultyMultiplier;
  if (options.isBoss) damage *= move.bossDamageMultiplier ?? 1;
  const destruction = move.destruction ?? { power: 0, radius: 0, debris: 0 };
  return {
    ...move,
    id,
    damage: Math.round(damage),
    cooldown: move.cooldown * (options.cooldownMultiplier ?? 1),
    destructionPower: destruction.power + (destruction.powerScale ?? 0) * power,
  };
}

export const COMBAT_LIMITS = deepFreeze({
  maxEnergy: 100,
  gesturePowerMin: 0,
  gesturePowerMax: 1,
  maxHitStop: 0.14,
  attackBuffer: 0.14,
  perfectBlockWindow: 0.16,
});
