import { useGame } from './hooks/useGame';
import GameScene from './components/GameScene'; import GameUI from './components/GameUI';
import { Shield, Play, RotateCcw, Skull } from 'lucide-react';
import cjImage from '../cj.jpg';
export default function App() {
  const {
    game, startGame, pauseGame, selectType, selectTower, placeTower, upgradeTower, sellTower,
    cycleTargetPriority, startNextWave, reinforceBarricades, triggerGateVolley
  } = useGame();
  return <main className="app">{!game.started ? <section className="menu-screen"><div className="menu-background"/><div className="menu-portrait"><img src={cjImage} alt="Portrait photograph" /></div><div className="menu-content"><div className="menu-logo"><Shield size={55}/><span>PROJECT VOID</span></div><div className="menu-title"><span className="eyebrow">THE LAST FRONTIER</span><h1>VOID<br/><span>DEFENSE</span></h1><p>THE DARKNESS IS COMING.<br/>BUILD YOUR DEFENSE. PROTECT THE CORE.</p></div><button className="start-button" onClick={startGame}><Play size={20} fill="currentColor"/>DEPLOY DEFENSE</button><div className="menu-footer">SINGLE PLAYER · STRATEGY · SURVIVAL</div></div></section> : <section className="game-screen">
    <GameScene towers={game.towers} enemies={game.enemies} projectiles={game.projectiles} selectedTower={game.selectedTower} onSelectTower={selectTower} onPlaceTower={placeTower}/>
    <GameUI
      game={game}
      onSelectType={selectType}
      onPause={pauseGame}
      onUpgrade={upgradeTower}
      onSell={sellTower}
      onCyclePriority={cycleTargetPriority}
      onStartWave={startNextWave}
      onReinforce={reinforceBarricades}
      onGateVolley={triggerGateVolley}
    />
    {game.paused && !game.gameOver && <div className="overlay"><div className="overlay-card"><Shield size={45} color="#42d9ff"/><h1>GAME PAUSED</h1><p>Your battlefield is waiting.</p><button className="start-button" onClick={pauseGame}><Play size={18}/>RESUME GAME</button></div></div>}
    {game.gameOver && <div className="overlay"><div className="overlay-card"><Skull size={55} color="#ff506c"/><h1>CORE DESTROYED</h1><p>The darkness has consumed your base.</p><div className="result-stats"><div><small>WAVE REACHED</small><strong>{game.wave}</strong></div><div><small>ENEMIES ELIMINATED</small><strong>{game.kills}</strong></div></div><button className="start-button" onClick={startGame}><RotateCcw size={18}/>PLAY AGAIN</button></div></div>}
  </section>}</main>;
}
