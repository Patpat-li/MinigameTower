import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameState, TowerType } from '../types';
import { GAME_CONFIG } from '../gameData';
import {
  createRuntime,
  createSnapshot,
  cycleTargetPriority as cyclePriority,
  placeTower as placeSelectedTower,
  reinforceBarricades as reinforce,
  sellSelectedTower,
  startNextWave as startWave,
  stepRuntime,
  triggerGateVolley as gateVolley,
  upgradeSelectedTower,
  type SimulationRuntime
} from '../game/simulation';

export function useGame() {
  const runtimeRef = useRef<SimulationRuntime | null>(null);
  if (!runtimeRef.current) runtimeRef.current = createRuntime();
  const getRuntime = useCallback(() => {
    if (!runtimeRef.current) throw new Error('Game runtime was not initialized.');
    return runtimeRef.current;
  }, []);
  const [game, setGame] = useState<GameState>(() => createSnapshot(getRuntime()));
  const publish = useCallback(() => setGame(createSnapshot(getRuntime())), [getRuntime]);

  const startGame = useCallback(() => {
    runtimeRef.current = createRuntime(true);
    publish();
  }, [publish]);

  const pauseGame = useCallback(() => {
    const runtime = getRuntime();
    runtime.game.paused = !runtime.game.paused;
    publish();
  }, [getRuntime, publish]);

  const selectType = useCallback((type: TowerType) => {
    const runtime = getRuntime();
    runtime.game.selectedType = type;
    runtime.game.selectedTower = null;
    publish();
  }, [getRuntime, publish]);

  const selectTower = useCallback((id: number) => {
    getRuntime().game.selectedTower = id;
    publish();
  }, [getRuntime, publish]);

  const placeTower = useCallback((x: number, z: number) => {
    const runtime = getRuntime();
    if (placeSelectedTower(runtime, x, z)) publish();
  }, [getRuntime, publish]);

  const upgradeTower = useCallback(() => {
    const runtime = getRuntime();
    if (upgradeSelectedTower(runtime)) publish();
  }, [getRuntime, publish]);

  const sellTower = useCallback(() => {
    const runtime = getRuntime();
    if (sellSelectedTower(runtime)) publish();
  }, [getRuntime, publish]);

  const cycleTargetPriority = useCallback(() => {
    cyclePriority(getRuntime());
    publish();
  }, [getRuntime, publish]);

  const startNextWave = useCallback(() => {
    const runtime = getRuntime();
    if (startWave(runtime)) publish();
  }, [getRuntime, publish]);

  const reinforceBarricades = useCallback(() => {
    const runtime = getRuntime();
    if (reinforce(runtime)) publish();
  }, [getRuntime, publish]);

  const triggerGateVolley = useCallback(() => {
    const runtime = getRuntime();
    if (gateVolley(runtime)) publish();
  }, [getRuntime, publish]);

  useEffect(() => {
    if (!game.started || game.paused || game.gameOver) return;
    const runtime = getRuntime();
    let frame = 0;
    let previousTime = performance.now();
    let accumulator = 0;
    let publishAccumulator = 0;
    const maxStepsPerFrame = 8;

    const advance = (time: number) => {
      const elapsed = Math.min((time - previousTime) / 1000, 0.1);
      previousTime = time;
      accumulator += elapsed;
      publishAccumulator += elapsed;
      let steps = 0;
      while (accumulator >= GAME_CONFIG.fixedStep && steps < maxStepsPerFrame) {
        stepRuntime(runtime, GAME_CONFIG.fixedStep);
        accumulator -= GAME_CONFIG.fixedStep;
        steps++;
      }
      if (steps === maxStepsPerFrame && accumulator >= GAME_CONFIG.fixedStep) accumulator = 0;
      if (runtime.game.gameOver) {
        publish();
        return;
      }
      if (publishAccumulator >= GAME_CONFIG.publishInterval) {
        publish();
        publishAccumulator %= GAME_CONFIG.publishInterval;
      }
      frame = window.requestAnimationFrame(advance);
    };

    frame = window.requestAnimationFrame(advance);
    return () => window.cancelAnimationFrame(frame);
  }, [game.started, game.paused, game.gameOver, getRuntime, publish]);

  return {
    game,
    startGame,
    pauseGame,
    selectType,
    selectTower,
    placeTower,
    upgradeTower,
    sellTower,
    cycleTargetPriority,
    startNextWave,
    reinforceBarricades,
    triggerGateVolley
  };
}
