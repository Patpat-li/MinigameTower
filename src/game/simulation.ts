import { BARRICADE_ZONES, ENEMY_DATA, GAME_CONFIG, TORCH_POSITIONS, TOWER_DATA } from '../gameData';
import { BUILD_NODES, PATH_LENGTH, PathPoint, samplePath } from './path';
import { ObjectPool } from './ObjectPool';
import type { Enemy, EnemyType, GameState, Projectile, TargetPriority, Tower, TowerType } from '../types';

interface RenderPosition { x: number; z: number; heading: number; }

export interface SimulationRuntime {
  game: GameState;
  enemyPool: ObjectPool<Enemy>;
  projectilePool: ObjectPool<Projectile>;
  renderPositions: Map<number, RenderPosition>;
  pathPoint: PathPoint;
  auraScratch: { range: number; speed: number };
}

const makeEnemy = (): Enemy => ({
  id: 0, type: 'grunt', x: 0, z: 0, previousX: 0, previousZ: 0, heading: 0, previousHeading: 0,
  progress: 0, laneOffset: 0, hp: 1, maxHp: 1, speed: 0, reward: 0, armor: 0, bossStage: 0,
  slowTimer: 0, slowFactor: 1, burnTimer: 0, burnTick: 0, burnDamage: 0, healTimer: 0
});

const makeProjectile = (): Projectile => ({
  id: 0, x: 0, z: 0, previousX: 0, previousZ: 0, targetId: 0, damage: 0, speed: 0, color: '#ffffff',
  type: 'arc', startX: 0, startZ: 0, flightDistance: 1, progress: 0, splashRadius: 0, chainTargets: 0,
  slowFactor: 1, dotDamage: 0, dotDuration: 0, critChance: 0, critMultiplier: 1, armorPiercing: false
});

function waveSize(wave: number): number {
  return GAME_CONFIG.firstWaveEnemies + wave * GAME_CONFIG.enemiesPerWave;
}

export function createRuntime(started = false): SimulationRuntime {
  const game: GameState = {
    started,
    gameOver: false,
    paused: false,
    health: GAME_CONFIG.startingHealth,
    coins: GAME_CONFIG.startingSouls,
    kills: 0,
    wave: 1,
    enemies: [],
    towers: [],
    projectiles: [],
    selectedTower: null,
    selectedType: 'arc',
    nextId: 1,
    spawnTimer: 0,
    waveEnemiesLeft: started ? waveSize(1) : 0,
    waveCountdown: 0,
    barricadeTime: 0,
    gateVolleyCooldown: 0,
    waveRewardPending: false
  };
  return {
    game,
    enemyPool: new ObjectPool(makeEnemy, GAME_CONFIG.maxEnemies),
    projectilePool: new ObjectPool(makeProjectile, GAME_CONFIG.maxProjectiles),
    renderPositions: new Map(),
    pathPoint: { x: 0, z: 0, tangentX: 0, tangentZ: 0, heading: 0 },
    auraScratch: { range: 0, speed: 1 }
  };
}

function snapshotEnemy(runtime: SimulationRuntime, enemy: Enemy): Enemy {
  const previous = runtime.renderPositions.get(enemy.id);
  const snapshot = {
    ...enemy,
    previousX: previous?.x ?? enemy.x,
    previousZ: previous?.z ?? enemy.z,
    previousHeading: previous?.heading ?? enemy.heading
  };
  if (previous) {
    previous.x = enemy.x;
    previous.z = enemy.z;
    previous.heading = enemy.heading;
  } else {
    runtime.renderPositions.set(enemy.id, { x: enemy.x, z: enemy.z, heading: enemy.heading });
  }
  return snapshot;
}

function snapshotProjectile(runtime: SimulationRuntime, projectile: Projectile): Projectile {
  const previous = runtime.renderPositions.get(projectile.id);
  const snapshot = {
    ...projectile,
    previousX: previous?.x ?? projectile.x,
    previousZ: previous?.z ?? projectile.z
  };
  if (previous) {
    previous.x = projectile.x;
    previous.z = projectile.z;
  } else {
    runtime.renderPositions.set(projectile.id, { x: projectile.x, z: projectile.z, heading: 0 });
  }
  return snapshot;
}

export function createSnapshot(runtime: SimulationRuntime): GameState {
  const game = runtime.game;
  return {
    ...game,
    enemies: game.enemies.map(enemy => snapshotEnemy(runtime, enemy)),
    towers: game.towers.map(tower => ({ ...tower })),
    projectiles: game.projectiles.map(projectile => snapshotProjectile(runtime, projectile))
  };
}

function getEnemyType(game: GameState): { type: EnemyType; bossStage: number } {
  if (game.wave % 5 === 0 && game.waveEnemiesLeft === 1) return { type: 'boss', bossStage: 1 };
  const roll = Math.random();
  if (game.wave >= 4 && roll < 0.1) return { type: 'necromancer', bossStage: 0 };
  if (game.wave >= 3 && roll < 0.27) return { type: 'tank', bossStage: 0 };
  if (game.wave >= 2 && roll < 0.5) return { type: 'runner', bossStage: 0 };
  return { type: 'grunt', bossStage: 0 };
}

function spawnEnemy(runtime: SimulationRuntime): void {
  const game = runtime.game;
  const selected = getEnemyType(game);
  const data = ENEMY_DATA[selected.type];
  const enemy = runtime.enemyPool.tryAcquire();
  if (!enemy) return;
  const waveScale = 1 + (game.wave - 1) * 0.16;
  const laneOffset = ((game.nextId % 3) - 1) * 0.24;
  enemy.id = game.nextId++;
  enemy.type = selected.type;
  enemy.progress = 0;
  enemy.laneOffset = laneOffset;
  enemy.hp = Math.round(data.hp * waveScale);
  enemy.maxHp = enemy.hp;
  enemy.speed = data.speed * (1 + (game.wave - 1) * 0.025);
  enemy.reward = data.reward;
  enemy.armor = data.armor;
  enemy.bossStage = selected.bossStage;
  enemy.slowTimer = 0;
  enemy.slowFactor = 1;
  enemy.burnTimer = 0;
  enemy.burnTick = 0;
  enemy.burnDamage = 0;
  enemy.healTimer = 2.4;
  const pathPoint = runtime.pathPoint;
  samplePath(0, pathPoint);
  enemy.x = pathPoint.x + pathPoint.tangentZ * laneOffset;
  enemy.z = pathPoint.z - pathPoint.tangentX * laneOffset;
  enemy.heading = pathPoint.heading;
  enemy.previousX = enemy.x;
  enemy.previousZ = enemy.z;
  enemy.previousHeading = enemy.heading;
  game.enemies.push(enemy);
  game.waveEnemiesLeft--;
}

function isIlluminated(x: number, z: number, towers: Tower[]): boolean {
  for (const [torchX, torchZ] of TORCH_POSITIONS) {
    if ((x - torchX) ** 2 + (z - torchZ) ** 2 <= 5.2 ** 2) return true;
  }
  for (const source of towers) {
    const radius = 4.6 + (source.level - 1) * 0.75;
    if ((x - source.x) ** 2 + (z - source.z) ** 2 <= radius * radius) return true;
  }
  return false;
}

function auraBonuses(tower: Tower, towers: Tower[], result: { range: number; speed: number }): void {
  result.range = 0;
  result.speed = 1;
  for (const support of towers) {
    if (support.type !== 'wing' || support.id === tower.id) continue;
    const radius = TOWER_DATA.wing.auraRadius + (support.level - 1) * 0.5;
    if ((tower.x - support.x) ** 2 + (tower.z - support.z) ** 2 <= radius * radius) {
      result.range = Math.max(result.range, 0.6 + (support.level - 1) * 0.35);
      result.speed = Math.min(1.7, result.speed + 0.2 + (support.level - 1) * 0.08);
    }
  }
}

function chooseTarget(game: GameState, tower: Tower, range: number): Enemy | null {
  let chosen: Enemy | null = null;
  let best = tower.targetPriority === 'closest' ? Number.POSITIVE_INFINITY : Number.NEGATIVE_INFINITY;
  for (const enemy of game.enemies) {
    const dx = enemy.x - tower.x;
    const dz = enemy.z - tower.z;
    const distanceSquared = dx * dx + dz * dz;
    const effectiveRange = range * (isIlluminated(enemy.x, enemy.z, game.towers) ? 1 : 0.72);
    if (distanceSquared > effectiveRange * effectiveRange) continue;
    const score = tower.targetPriority === 'first'
      ? enemy.progress
      : tower.targetPriority === 'strongest'
        ? enemy.hp
        : distanceSquared;
    if (tower.targetPriority === 'closest' ? score < best : score > best) {
      best = score;
      chosen = enemy;
    }
  }
  return chosen;
}

function fireProjectile(runtime: SimulationRuntime, tower: Tower, target: Enemy, damage: number): void {
  const game = runtime.game;
  const data = TOWER_DATA[tower.type];
  const projectile = runtime.projectilePool.tryAcquire();
  if (!projectile) return;
  const dx = target.x - tower.x;
  const dz = target.z - tower.z;
  projectile.id = game.nextId++;
  projectile.x = tower.x;
  projectile.z = tower.z;
  projectile.previousX = tower.x;
  projectile.previousZ = tower.z;
  projectile.targetId = target.id;
  projectile.damage = damage;
  projectile.speed = data.projectileSpeed;
  projectile.color = data.color;
  projectile.type = tower.type;
  projectile.startX = tower.x;
  projectile.startZ = tower.z;
  projectile.flightDistance = Math.hypot(dx, dz);
  projectile.progress = 0;
  projectile.splashRadius = data.splashRadius;
  projectile.chainTargets = data.chainTargets;
  projectile.slowFactor = data.slowFactor;
  projectile.dotDamage = data.dotDamage;
  projectile.dotDuration = data.dotDuration;
  projectile.critChance = data.critChance;
  projectile.critMultiplier = data.critMultiplier;
  projectile.armorPiercing = data.armorPiercing;
  game.projectiles.push(projectile);
}

function updateTowers(runtime: SimulationRuntime, dt: number): void {
  const game = runtime.game;
  for (const tower of game.towers) {
    const data = TOWER_DATA[tower.type];
    const bonuses = runtime.auraScratch;
    auraBonuses(tower, game.towers, bonuses);
    tower.cooldown = Math.max(0, tower.cooldown - dt * bonuses.speed);
    if (tower.cooldown > 0) continue;
    const range = data.range + (tower.level - 1) * 0.55 + bonuses.range;
    const target = chooseTarget(game, tower, range);
    if (!target) continue;
    const levelDamage = 1 + (tower.level - 1) * 0.58;
    fireProjectile(runtime, tower, target, data.damage * levelDamage);
    tower.cooldown = data.cooldown / bonuses.speed;
  }
}

function dealDamage(enemy: Enemy, damage: number, armorPiercing: boolean): void {
  enemy.hp -= damage * (armorPiercing ? 1 : 1 - enemy.armor);
}

function applySlow(enemy: Enemy, factor: number): void {
  enemy.slowTimer = Math.max(enemy.slowTimer, 1.15);
  enemy.slowFactor = Math.min(enemy.slowFactor, factor);
}

function impactProjectile(game: GameState, projectile: Projectile, target: Enemy): void {
  if (projectile.splashRadius > 0) {
    const radiusSquared = projectile.splashRadius * projectile.splashRadius;
    for (const enemy of game.enemies) {
      const dx = enemy.x - target.x;
      const dz = enemy.z - target.z;
      const distanceSquared = dx * dx + dz * dz;
      if (distanceSquared > radiusSquared) continue;
      const falloff = Math.max(0.45, 1 - Math.sqrt(distanceSquared) / (projectile.splashRadius * 1.8));
      dealDamage(enemy, projectile.damage * falloff, projectile.armorPiercing);
    }
  } else {
    let damage = projectile.damage;
    if (Math.random() < projectile.critChance) damage *= projectile.critMultiplier;
    dealDamage(target, damage, projectile.armorPiercing);
  }

  if (projectile.chainTargets > 1) {
    let previous = target;
    for (let chain = 1; chain < projectile.chainTargets; chain++) {
      let next: Enemy | null = null;
      let nearest = 2.25 * 2.25;
      for (const candidate of game.enemies) {
        if (candidate.id === target.id || candidate.id === previous.id) continue;
        const distance = (candidate.x - previous.x) ** 2 + (candidate.z - previous.z) ** 2;
        if (distance < nearest) {
          nearest = distance;
          next = candidate;
        }
      }
      if (!next) break;
      dealDamage(next, projectile.damage * 0.58, true);
      applySlow(next, projectile.slowFactor);
      previous = next;
    }
    applySlow(target, projectile.slowFactor);
  }

  if (projectile.dotDuration > 0) {
    target.burnTimer = Math.max(target.burnTimer, projectile.dotDuration);
    target.burnTick = Math.min(target.burnTick, 0.2);
    target.burnDamage = Math.max(target.burnDamage, projectile.dotDamage);
  }
}

function spawnKind(game: GameState): void {
  const count = waveSize(game.wave);
  game.wave += 1;
  game.waveEnemiesLeft = count;
  game.spawnTimer = 0;
  game.waveCountdown = 0;
  game.waveRewardPending = false;
}

export function startNextWave(runtime: SimulationRuntime): boolean {
  const game = runtime.game;
  if (!game.started || game.paused || game.gameOver || game.waveCountdown <= 0) return false;
  game.coins += GAME_CONFIG.earlyStartBonus;
  spawnKind(game);
  return true;
}

export function reinforceBarricades(runtime: SimulationRuntime): boolean {
  const game = runtime.game;
  if (!game.started || game.paused || game.gameOver || game.coins < GAME_CONFIG.barricadeCost) return false;
  game.coins -= GAME_CONFIG.barricadeCost;
  game.barricadeTime = GAME_CONFIG.barricadeDuration;
  return true;
}

export function triggerGateVolley(runtime: SimulationRuntime): boolean {
  const game = runtime.game;
  if (!game.started || game.paused || game.gameOver || game.coins < GAME_CONFIG.gateVolleyCost || game.gateVolleyCooldown > 0) return false;
  game.coins -= GAME_CONFIG.gateVolleyCost;
  game.gateVolleyCooldown = GAME_CONFIG.gateVolleyCooldown;
  const gateStart = PATH_LENGTH * 0.84;
  for (const enemy of game.enemies) {
    if (enemy.progress >= gateStart) enemy.hp -= 22 * (1 - enemy.armor);
  }
  return true;
}

export function cycleTargetPriority(runtime: SimulationRuntime): void {
  const game = runtime.game;
  const tower = game.towers.find(item => item.id === game.selectedTower);
  if (!tower) return;
  const order: TargetPriority[] = ['first', 'strongest', 'closest'];
  tower.targetPriority = order[(order.indexOf(tower.targetPriority) + 1) % order.length];
}

export function placeTower(runtime: SimulationRuntime, x: number, z: number): boolean {
  const game = runtime.game;
  if (!game.started || game.paused || game.gameOver) return false;
  let chosenNode = BUILD_NODES[0];
  let closestDistance = Number.POSITIVE_INFINITY;
  for (const node of BUILD_NODES) {
    const distance = (node.x - x) ** 2 + (node.z - z) ** 2;
    if (distance < closestDistance) {
      closestDistance = distance;
      chosenNode = node;
    }
  }
  if (closestDistance > 2.8 * 2.8 || game.towers.some(tower => tower.nodeId === chosenNode.id)) return false;
  const data = TOWER_DATA[game.selectedType];
  if (game.coins < data.cost) return false;
  const tower: Tower = {
    id: game.nextId++,
    type: game.selectedType,
    x: chosenNode.x,
    z: chosenNode.z,
    nodeId: chosenNode.id,
    level: 1,
    cooldown: 0,
    invested: data.cost,
    targetPriority: 'first'
  };
  game.towers.push(tower);
  game.coins -= data.cost;
  game.selectedTower = tower.id;
  return true;
}

export function upgradeSelectedTower(runtime: SimulationRuntime): boolean {
  const game = runtime.game;
  const tower = game.towers.find(item => item.id === game.selectedTower);
  if (!tower || tower.level >= 3) return false;
  const cost = TOWER_DATA[tower.type].upgradeCost * tower.level;
  if (game.coins < cost) return false;
  game.coins -= cost;
  tower.invested += cost;
  tower.level++;
  tower.cooldown = 0;
  return true;
}

export function sellSelectedTower(runtime: SimulationRuntime): boolean {
  const game = runtime.game;
  const index = game.towers.findIndex(item => item.id === game.selectedTower);
  if (index < 0) return false;
  const [tower] = game.towers.splice(index, 1);
  game.coins += Math.floor(tower.invested * 0.65);
  game.selectedTower = null;
  return true;
}

function updateEnemies(runtime: SimulationRuntime, dt: number): void {
  const game = runtime.game;
  const point = runtime.pathPoint;
  for (let index = 0; index < game.enemies.length;) {
    const enemy = game.enemies[index];
    if (enemy.slowTimer > 0) enemy.slowTimer = Math.max(0, enemy.slowTimer - dt);
    if (enemy.burnTimer > 0) {
      enemy.burnTimer = Math.max(0, enemy.burnTimer - dt);
      enemy.burnTick -= dt;
      if (enemy.burnTick <= 0) {
        enemy.hp -= enemy.burnDamage;
        enemy.burnTick = 0.7;
      }
    }
    if (enemy.type === 'necromancer') {
      enemy.healTimer -= dt;
      if (enemy.healTimer <= 0) {
        enemy.healTimer = 2.6;
        for (const ally of game.enemies) {
          if (ally.id !== enemy.id && (ally.x - enemy.x) ** 2 + (ally.z - enemy.z) ** 2 <= 3.8 * 3.8) {
            ally.hp = Math.min(ally.maxHp, ally.hp + 4 + game.wave * 0.35);
          }
        }
      }
    }
    const speedFactor = enemy.slowTimer > 0 ? enemy.slowFactor : 1;
    const normalized = enemy.progress / PATH_LENGTH;
    let barricadeFactor = 1;
    if (game.barricadeTime > 0) {
      for (const [start, end] of BARRICADE_ZONES) {
        if (normalized >= start && normalized <= end) {
          barricadeFactor = 0.5;
          break;
        }
      }
    }
    enemy.progress += enemy.speed * speedFactor * barricadeFactor * dt;
    if (enemy.progress >= PATH_LENGTH) {
      game.health = Math.max(0, game.health - (enemy.type === 'boss' ? 22 : 10));
      runtime.renderPositions.delete(enemy.id);
      runtime.enemyPool.release(enemy);
      game.enemies[index] = game.enemies[game.enemies.length - 1];
      game.enemies.pop();
      continue;
    }
    samplePath(enemy.progress, point);
    enemy.x = point.x + point.tangentZ * enemy.laneOffset;
    enemy.z = point.z - point.tangentX * enemy.laneOffset;
    enemy.heading = point.heading;
    index++;
  }
}

function updateProjectiles(runtime: SimulationRuntime, dt: number): void {
  const game = runtime.game;
  for (let index = 0; index < game.projectiles.length;) {
    const projectile = game.projectiles[index];
    let target: Enemy | undefined;
    for (const enemy of game.enemies) {
      if (enemy.id === projectile.targetId) {
        target = enemy;
        break;
      }
    }
    if (!target) {
      runtime.renderPositions.delete(projectile.id);
      runtime.projectilePool.release(projectile);
      game.projectiles[index] = game.projectiles[game.projectiles.length - 1];
      game.projectiles.pop();
      continue;
    }
    const dx = target.x - projectile.x;
    const dz = target.z - projectile.z;
    const distance = Math.hypot(dx, dz);
    const movement = projectile.speed * dt;
    if (distance <= movement + 0.15) {
      impactProjectile(game, projectile, target);
      runtime.renderPositions.delete(projectile.id);
      runtime.projectilePool.release(projectile);
      game.projectiles[index] = game.projectiles[game.projectiles.length - 1];
      game.projectiles.pop();
      continue;
    }
    projectile.previousX = projectile.x;
    projectile.previousZ = projectile.z;
    projectile.x += dx / distance * movement;
    projectile.z += dz / distance * movement;
    projectile.progress = Math.min(1, projectile.progress + movement / Math.max(projectile.flightDistance, 0.001));
    index++;
  }
}

function resolveDefeats(runtime: SimulationRuntime): void {
  const game = runtime.game;
  for (let index = 0; index < game.enemies.length;) {
    const enemy = game.enemies[index];
    if (enemy.hp > 0) {
      index++;
      continue;
    }
    if (enemy.type === 'boss' && enemy.bossStage === 1) {
      enemy.bossStage = 2;
      enemy.maxHp = Math.max(1, Math.round(enemy.maxHp * 0.68));
      enemy.hp = enemy.maxHp;
      enemy.armor = Math.max(0.08, enemy.armor - 0.08);
      continue;
    }
    game.coins += enemy.reward;
    game.kills++;
    runtime.renderPositions.delete(enemy.id);
    runtime.enemyPool.release(enemy);
    game.enemies[index] = game.enemies[game.enemies.length - 1];
    game.enemies.pop();
  }
}

export function stepRuntime(runtime: SimulationRuntime, dt: number): void {
  const game = runtime.game;
  if (!game.started || game.paused || game.gameOver) return;
  game.barricadeTime = Math.max(0, game.barricadeTime - dt);
  game.gateVolleyCooldown = Math.max(0, game.gateVolleyCooldown - dt);

  if (game.waveEnemiesLeft > 0) {
    game.spawnTimer += dt;
    const interval = Math.max(0.48, GAME_CONFIG.spawnInterval - game.wave * 0.018);
    if (game.spawnTimer >= interval) {
      game.spawnTimer -= interval;
      spawnEnemy(runtime);
    }
  }

  updateEnemies(runtime, dt);
  updateTowers(runtime, dt);
  updateProjectiles(runtime, dt);
  resolveDefeats(runtime);

  if (game.waveEnemiesLeft === 0 && game.enemies.length === 0) {
    if (!game.waveRewardPending) {
      game.coins += GAME_CONFIG.waveReward;
      game.waveCountdown = GAME_CONFIG.waveBreak;
      game.waveRewardPending = true;
    } else {
      game.waveCountdown = Math.max(0, game.waveCountdown - dt);
      if (game.waveCountdown === 0) spawnKind(game);
    }
  }
  if (game.health <= 0) game.gameOver = true;
}
