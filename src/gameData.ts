import type { EnemyType, TowerType } from './types';

export const GAME_CONFIG = {
  startingHealth: 100,
  startingSouls: 320,
  firstWaveEnemies: 6,
  enemiesPerWave: 2,
  spawnInterval: 1.05,
  waveBreak: 8,
  earlyStartBonus: 20,
  waveReward: 30,
  gateVolleyCost: 35,
  gateVolleyCooldown: 16,
  barricadeCost: 45,
  barricadeDuration: 18,
  fixedStep: 1 / 60,
  publishInterval: 1 / 30,
  maxEnemies: 512,
  maxProjectiles: 1024,
  maxParticles: 32
} as const;

export const TOWER_DATA: Record<TowerType, {
  name: string;
  cost: number;
  damage: number;
  range: number;
  cooldown: number;
  color: string;
  description: string;
  upgradeCost: number;
  projectileSpeed: number;
  splashRadius: number;
  chainTargets: number;
  slowFactor: number;
  dotDamage: number;
  dotDuration: number;
  critChance: number;
  critMultiplier: number;
  armorPiercing: boolean;
  auraRadius: number;
}> = {
  arc: {
    name: 'Arc Crystal', cost: 55, damage: 4, range: 4.7, cooldown: 0.9, color: '#00d9ff',
    description: 'Chains lightning and slows', upgradeCost: 80, projectileSpeed: 14, splashRadius: 0,
    chainTargets: 3, slowFactor: 0.68, dotDamage: 0, dotDuration: 0, critChance: 0, critMultiplier: 1,
    armorPiercing: true, auraRadius: 0
  },
  cannon: {
    name: 'Brass Cannon', cost: 110, damage: 13, range: 5.2, cooldown: 2.1, color: '#ff8a32',
    description: 'Explosive area damage', upgradeCost: 130, projectileSpeed: 7, splashRadius: 1.85,
    chainTargets: 0, slowFactor: 1, dotDamage: 0, dotDuration: 0, critChance: 0, critMultiplier: 1,
    armorPiercing: false, auraRadius: 0
  },
  frost: {
    name: 'Purple Energy Spire', cost: 90, damage: 5, range: 4.6, cooldown: 1.2, color: '#a68cff',
    description: 'Armor-piercing shadow burn', upgradeCost: 110, projectileSpeed: 10, splashRadius: 0,
    chainTargets: 0, slowFactor: 1, dotDamage: 1.6, dotDuration: 3, critChance: 0, critMultiplier: 1,
    armorPiercing: true, auraRadius: 0
  },
  wing: {
    name: 'Golden Winged Bastion', cost: 135, damage: 7, range: 4.5, cooldown: 1.65, color: '#ffd36e',
    description: 'Smites and buffs nearby towers', upgradeCost: 155, projectileSpeed: 11, splashRadius: 0.6,
    chainTargets: 0, slowFactor: 1, dotDamage: 0, dotDuration: 0, critChance: 0, critMultiplier: 1,
    armorPiercing: true, auraRadius: 4.5
  },
  ballista: {
    name: 'Dread Ballista', cost: 105, damage: 18, range: 7.1, cooldown: 1.8, color: '#ff5364',
    description: 'Long-range critical sniper', upgradeCost: 125, projectileSpeed: 19, splashRadius: 0,
    chainTargets: 0, slowFactor: 1, dotDamage: 1, dotDuration: 2, critChance: 0.25, critMultiplier: 2.1,
    armorPiercing: false, auraRadius: 0
  }
};

export const ENEMY_DATA: Record<EnemyType, {
  hp: number;
  speed: number;
  reward: number;
  color: string;
  scale: number;
  armor: number;
}> = {
  grunt: { hp: 11, speed: 0.7, reward: 10, color: '#d83c55', scale: 0.75, armor: 0 },
  runner: { hp: 7, speed: 1.25, reward: 14, color: '#f3a52c', scale: 0.58, armor: 0 },
  tank: { hp: 34, speed: 0.38, reward: 26, color: '#8b45bd', scale: 1.05, armor: 0.4 },
  necromancer: { hp: 42, speed: 0.48, reward: 38, color: '#8261bc', scale: 0.95, armor: 0.12 },
  boss: { hp: 135, speed: 0.27, reward: 110, color: '#ff253f', scale: 1.5, armor: 0.24 }
};

export const TORCH_POSITIONS: ReadonlyArray<readonly [number, number]> = [
  [9.55, -2.65], [9.55, 2.65], [10.2, -6.5], [10.2, 6.5]
];

export const BARRICADE_ZONES: ReadonlyArray<readonly [number, number]> = [
  [0.2, 0.28], [0.48, 0.56], [0.78, 0.86]
];
