import {
  ArrowUpCircle, Coins, Crosshair, Flame, Heart, Pause, Play, Shield, Skull, Snowflake,
  Sparkles, Sun, Swords, Trash2, Waves, Zap
} from 'lucide-react';
import type { GameState, TowerType } from '../types';
import { GAME_CONFIG, TOWER_DATA } from '../gameData';

interface Props {
  game: GameState;
  onSelectType: (type: TowerType) => void;
  onPause: () => void;
  onUpgrade: () => void;
  onSell: () => void;
  onCyclePriority: () => void;
  onStartWave: () => void;
  onReinforce: () => void;
  onGateVolley: () => void;
}

const icons = { arc: Zap, cannon: Flame, frost: Sparkles, wing: Sun, ballista: Crosshair };

export default function GameUI({
  game, onSelectType, onPause, onUpgrade, onSell, onCyclePriority, onStartWave, onReinforce, onGateVolley
}: Props) {
  const selected = game.towers.find(tower => tower.id === game.selectedTower);
  const upgradeCost = selected ? TOWER_DATA[selected.type].upgradeCost * selected.level : 0;
  return <div className="game-ui">
    <header className="top-bar">
      <div className="brand"><Shield size={25}/><div><strong>VOID DEFENSE</strong><small>LAST FRONTIER</small></div></div>
      <div className="stats">
        <div className="stat"><Heart color="#ff506c"/><div><small>CASTLE HP</small><strong>{game.health}%</strong></div><div className="health-track"><div style={{ width: `${game.health}%` }}/></div></div>
        <div className="stat"><Coins color="#ffc857"/><div><small>SOUL / GOLD</small><strong>{game.coins}</strong></div></div>
        <div className="stat"><Skull color="#ed5874"/><div><small>ELIMINATED</small><strong>{game.kills}</strong></div></div>
        <div className="stat"><Waves color="#54d9ff"/><div><small>WAVE</small><strong>{game.wave}</strong></div></div>
      </div>
      <button className="pause-button" onClick={onPause}>{game.paused ? <Play/> : <Pause/>}{game.paused ? 'RESUME' : 'PAUSE'}</button>
    </header>

    <aside className="tower-shop">
      <div className="panel-heading"><span>DEFENSE SYSTEMS</span><small>BUILD</small></div>
      {(Object.keys(TOWER_DATA) as TowerType[]).map(type => {
        const tower = TOWER_DATA[type];
        const Icon = icons[type];
        return <button key={type} className={`tower-option ${game.selectedType === type && !selected ? 'active' : ''}`} onClick={() => onSelectType(type)} disabled={game.coins < tower.cost}>
          <span className="tower-icon" style={{ color: tower.color }}><Icon size={22}/></span>
          <span className="tower-info"><strong>{tower.name}</strong><small>{tower.description}</small><small>DMG {tower.damage} · RNG {tower.range}</small></span>
          <span className="tower-price">{tower.cost}</span>
        </button>;
      })}
      <div className="shop-tip">SELECT A DEFENSE, THEN PLACE IT ON A GLOWING PATH NODE.</div>
      {game.waveCountdown > 0 && <button className="early-wave-button" onClick={onStartWave}>START WAVE NOW <span>+{GAME_CONFIG.earlyStartBonus} SOULS</span></button>}
      <div className="ability-actions">
        <button onClick={onReinforce} disabled={game.coins < GAME_CONFIG.barricadeCost || game.barricadeTime > 0}>
          <Swords size={16}/><span>REINFORCE PALISADE<small>{game.barricadeTime > 0 ? `${Math.ceil(game.barricadeTime)}s ACTIVE` : `${GAME_CONFIG.barricadeCost} SOULS`}</small></span>
        </button>
        <button onClick={onGateVolley} disabled={game.coins < GAME_CONFIG.gateVolleyCost || game.gateVolleyCooldown > 0}>
          <Flame size={16}/><span>GATE VOLLEY<small>{game.gateVolleyCooldown > 0 ? `${Math.ceil(game.gateVolleyCooldown)}s COOLDOWN` : `${GAME_CONFIG.gateVolleyCost} SOULS`}</small></span>
        </button>
      </div>
    </aside>

    <aside className={`tower-details ${selected ? 'tower-details-selected' : 'tower-details-empty'}`}>
      {selected ? <>
        <div className="panel-heading"><span>UNIT CONFIGURATION</span><small>LVL {selected.level} / 3</small></div>
        <h3>{TOWER_DATA[selected.type].name}</h3>
        <p className="detail-description">{TOWER_DATA[selected.type].description}. Upgrade to improve combat performance and torchlight coverage.</p>
        <div className="detail-row"><span>Attack damage</span><strong>{(TOWER_DATA[selected.type].damage * (1 + (selected.level - 1) * 0.58)).toFixed(1)}</strong></div>
        <div className="detail-row"><span>Target priority</span><strong>{selected.targetPriority.toUpperCase()}</strong></div>
        <button className="priority-button" onClick={onCyclePriority}><Crosshair size={16}/>CHANGE TARGET PRIORITY</button>
        <div className="detail-row"><span>Upgrade cost</span><strong>{selected.level < 3 ? upgradeCost : 'MAX'}</strong></div>
        <button className="upgrade-button" onClick={onUpgrade} disabled={selected.level >= 3 || game.coins < upgradeCost}><ArrowUpCircle size={17}/>UPGRADE DEFENSE</button>
        <button className="sell-button" onClick={onSell}><Trash2 size={16}/>SELL · REFUND 65%</button>
      </> : <>
        <div className="panel-heading"><span>TACTICAL COMMAND</span><small>{game.waveCountdown > 0 ? 'INTERMISSION' : 'BATTLE'}</small></div>
        <h3>Defend the Gate</h3>
        <p className="detail-description">Build on glowing nodes inside the route bends. Light reveals the path and restores full tower range.</p>
        <div className="detail-row"><span>Active towers</span><strong>{game.towers.length} / 10</strong></div>
        <div className="detail-row"><span>Threat remaining</span><strong>{game.waveEnemiesLeft + game.enemies.length}</strong></div>
        {game.waveCountdown > 0 && <div className="countdown-note"><span>Next wave in</span><strong>{Math.ceil(game.waveCountdown)}s</strong></div>}
      </>}
    </aside>

    <footer className="bottom-bar">
      <div><span className="live-dot"/>BATTLE SYSTEM ONLINE</div>
      <div>{game.waveCountdown > 0 ? `NEXT WAVE IN ${Math.ceil(game.waveCountdown)}s · EARLY START BONUS +${GAME_CONFIG.earlyStartBonus}` : game.barricadeTime > 0 ? 'PALISADE REINFORCED · CHOKE POINTS HELD' : 'UNDEAD THREAT APPROACHING'}</div>
    </footer>
  </div>;
}
