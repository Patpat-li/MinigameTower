export type TowerType = 'arc' | 'cannon' | 'frost' | 'wing' | 'ballista';
export type EnemyType = 'grunt' | 'runner' | 'tank' | 'necromancer' | 'boss';
export type TargetPriority = 'first' | 'strongest' | 'closest';

export interface Tower {
  id: number;
  type: TowerType;
  x: number;
  z: number;
  nodeId: number;
  level: number;
  cooldown: number;
  invested: number;
  targetPriority: TargetPriority;
}

export interface Enemy {
  id: number;
  type: EnemyType;
  x: number;
  z: number;
  previousX: number;
  previousZ: number;
  heading: number;
  previousHeading: number;
  progress: number;
  laneOffset: number;
  hp: number;
  maxHp: number;
  speed: number;
  reward: number;
  armor: number;
  bossStage: number;
  slowTimer: number;
  slowFactor: number;
  burnTimer: number;
  burnTick: number;
  burnDamage: number;
  healTimer: number;
}

export interface Projectile {
  id: number;
  x: number;
  z: number;
  previousX: number;
  previousZ: number;
  targetId: number;
  damage: number;
  speed: number;
  color: string;
  type: TowerType;
  startX: number;
  startZ: number;
  flightDistance: number;
  progress: number;
  splashRadius: number;
  chainTargets: number;
  slowFactor: number;
  dotDamage: number;
  dotDuration: number;
  critChance: number;
  critMultiplier: number;
  armorPiercing: boolean;
}

export interface GameState {
  started: boolean;
  gameOver: boolean;
  paused: boolean;
  health: number;
  coins: number;
  kills: number;
  wave: number;
  enemies: Enemy[];
  towers: Tower[];
  projectiles: Projectile[];
  selectedTower: number | null;
  selectedType: TowerType;
  nextId: number;
  spawnTimer: number;
  waveEnemiesLeft: number;
  waveCountdown: number;
  barricadeTime: number;
  gateVolleyCooldown: number;
  waveRewardPending: boolean;
}
