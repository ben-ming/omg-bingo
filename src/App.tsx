// src/App.tsx
//
// ============================================================
// 【根组件】
// 控制整个游戏的「当前画面」：标题/游戏/结局/存档面板/开发者板块
// 你通常不需要改这里
// ✅ 改结局标题 → src/config.ts
// ✅ 改剧情     → 游戏里「开发者」板块（标题画面 → 开发者）
// ============================================================
import { useEffect, useRef, useState, useCallback } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useGameStore } from './store/gameStore';
import { SaveManager } from './engine/SaveManager';
import { assetLoader } from './engine/AssetLoader';
import { CHARACTERS } from './engine/GameEngine';
import type { GameState, CharacterId } from './types/game';
import { ENDINGS_CONFIG, BACKGROUNDS_CONFIG, SPRITES_CONFIG } from './config';
import TitleScreen from './components/TitleScreen';
import LoadingScreen from './components/LoadingScreen';
import Background from './components/Background';
import CharacterSprite from './components/CharacterSprite';
import DialogBox from './components/DialogBox';
import ChoicePanel from './components/ChoicePanel';
import StatusPanel from './components/StatusPanel';
import SaveLoadPanel from './components/SaveLoadPanel';
import DeveloperMode from './components/DeveloperMode';
import MinigameHost from './components/MinigameHost';

// ============================================================
// ⭐ 剧情加载：游戏自动读取 src/data/scripts/ 里的所有 .txt 剧本
// 改剧情 → 把 .txt 放进 src/data/scripts/ 文件夹，刷新即可生效
// ============================================================
import './data';

export default function App() {
  const {
    phase,
    setPhase,
    gameState,
    currentEnding,
    startNewGame,
    getCurrentScene,
    getCurrentLine,
    advance,
    makeChoice,
    loadGame,
    getSaveSlots,
    replacePlayerName,
    returnToTitle,
    currentMinigame,
    finishMinigame,
    updateMinigameProgress,
  } = useGameStore();

  const currentLine = getCurrentLine();
  const currentScene = getCurrentScene();
  const slots = getSaveSlots();

  // ⭐ 离线资源预加载：进入游戏前先把图床上的所有图片下载并缓存，
  //    全部就绪后才显示标题/游戏 → 之后完全离线运行（断网刷新也能玩）
  const [assetsReady, setAssetsReady] = useState(false);
  const [assetProgress, setAssetProgress] = useState({ loaded: 0, total: 0 });

  // ⭐ 加载画面【最短展示时长】：即使资源已在缓存（秒加载），也保证加载画面
  //    至少展示 0.9 秒 → 避免一闪而过，玩家总能看清「正在下载 / 已就绪」的状态
  useEffect(() => {
    let mounted = true;
    const MIN_SHOW_MS = 900;

    const start = Date.now();
    assetLoader.ensureLoaded((loaded, total) => {
      if (mounted) setAssetProgress({ loaded, total });
    }).then(() => {
      if (!mounted) return;
      const wait = Math.max(0, MIN_SHOW_MS - (Date.now() - start));
      setTimeout(() => { if (mounted) setAssetsReady(true); }, wait);
    });

    return () => { mounted = false; };
  }, []);

  // ⭐ 注册 Service Worker（仅生产环境）：离线时页面本身也从缓存加载，
  //    断网刷新浏览器依然能打开游戏
  useEffect(() => {
    if (import.meta.env.PROD && 'serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => { /* 注册失败不影响游戏 */ });
    }
  }, []);

  // 背景跨行保持：当前行设置了背景就更新，没设置就保持上一个
  const [currentBackground, setCurrentBackground] = useState<string | undefined>(undefined);
  useEffect(() => {
    if (currentLine?.background) setCurrentBackground(currentLine.background);
  }, [currentLine]);

  // 从 config 读取当前行的背景图 URL，并换成【已下载的本地地址】
  // （没图就是 undefined，显示默认渐变；未下载成功则回退原外链）
  const backgroundUrl = currentBackground ? assetLoader.resolve(BACKGROUNDS_CONFIG[currentBackground]) : undefined;

  // 从 config 读取当前角色的立绘图 URL，同样换成【已下载的本地地址】
  const spriteUrl = currentLine && currentLine.character !== 'narrator' && currentLine.character !== 'inner' && currentLine.character !== 'player'
    ? assetLoader.resolve(SPRITES_CONFIG[currentLine.character]?.[currentLine.expression ?? 'normal'])
    : undefined;

  // ⭐ 属性变化浮窗：对比前后状态，好感度/自我值变化时自动弹提示
  const prevStateRef = useRef<GameState | null>(null);
  const [statToasts, setStatToasts] = useState<{ id: number; text: string; color: string }[]>([]);
  const statToastIdRef = useRef(0);

  useEffect(() => {
    const prev = prevStateRef.current;
    prevStateRef.current = gameState;
    if (!prev || !gameState) return;

    const pops: { text: string; color: string }[] = [];

    // 自我值变化
    if (gameState.selfValue !== prev.selfValue) {
      const delta = gameState.selfValue - prev.selfValue;
      pops.push({
        text: `自我值 ${delta > 0 ? '+' : ''}${delta}`,
        color: delta > 0 ? '#4CAF7D' : '#E57373',
      });
    }

    // 饱食度变化
    if (gameState.satiety !== prev.satiety) {
      const delta = gameState.satiety - prev.satiety;
      pops.push({
        text: `饱食度 ${delta > 0 ? '+' : ''}${delta}`,
        color: delta > 0 ? '#4CAF7D' : '#E57373',
      });
    }

    // 水合度变化
    if (gameState.hydration !== prev.hydration) {
      const delta = gameState.hydration - prev.hydration;
      pops.push({
        text: `水合度 ${delta > 0 ? '+' : ''}${delta}`,
        color: delta > 0 ? '#4CAF7D' : '#E57373',
      });
    }

    // 好感度变化（逐一对比所有角色）
    (Object.keys(gameState.affinity) as CharacterId[]).forEach((id) => {
      const before = prev.affinity[id] ?? 0;
      const after = gameState.affinity[id] ?? 0;
      if (after === before) return;
      const delta = after - before;
      const name = CHARACTERS[id]?.name ?? id;
      pops.push({
        text: `${name} 好感度 ${delta > 0 ? '+' : ''}${delta}`,
        color: delta > 0 ? '#4CAF7D' : '#E57373',
      });
    });

    if (pops.length === 0) return;
    const baseId = ++statToastIdRef.current;
    const items = pops.map((p, i) => ({ id: baseId + i, ...p }));
    setStatToasts((list) => [...list, ...items]);
    // 3 秒后自动消失
    setTimeout(() => {
      setStatToasts((list) => list.filter((x) => !items.some((it) => it.id === x.id)));
    }, 3000);
  }, [gameState]);

  // 存档 toast
  const [saveToast, setSaveToast] = useState('');

  const handleQuickSave = () => {
    if (!gameState) return;
    const dayLabel = `第${gameState.currentDay}天`;
    const allSlots = SaveManager.getAllSlots();
    const emptySlot = allSlots.findIndex(s => s === null);
    const targetSlot = emptySlot >= 0 ? emptySlot : 0;
    const success = SaveManager.save(targetSlot, gameState, dayLabel);
    if (success) {
      const savedAt = new Date().toLocaleString('zh-CN');
      setSaveToast(`已存入槽位 ${targetSlot + 1}　${dayLabel} · ${savedAt}`);
    } else {
      setSaveToast('存档失败');
    }
    setTimeout(() => setSaveToast(''), 3000);
  };

  const handleReturnToTitle = () => {
    if (gameState) {
      SaveManager.autoSave(gameState, `第${gameState.currentDay}天`);
    }
    returnToTitle();
  };

  // ⭐ 小游戏完成态：达标后不自动跳转，等玩家点击聊天框进入下一场
  // （完成态存进 gameState.minigame，存档/读档后依然能恢复「▶ 点击继续」）
  const [minigameActive, setMinigameActive] = useState(false);
  const minigameRuntime = gameState?.minigame ?? null;
  const minigameDone = phase === 'minigame' && !!minigameRuntime?.finished;
  const pendingNextScene = minigameRuntime?.resolvedNextScene || minigameRuntime?.call.nextScene || '';

  // 进入小游戏 → 记录「当前在小游戏中」（存档列表面板关闭时回到小游戏）
  useEffect(() => { setMinigameActive(phase === 'minigame'); }, [phase]);

  // 小游戏达标 → 把完成态写进游戏状态（存档可保存；读档后聊天框仍是「▶ 点击继续」）
  const handleMinigameCompleted = useCallback((nextScene: string) => {
    updateMinigameProgress({ finished: true, completed: true, resolvedNextScene: nextScene });
  }, [updateMinigameProgress]);

  // 点击聊天框 / 按回车 → 跳回剧本下一场
  const handleMinigameContinue = useCallback(() => {
    if (!minigameDone || !pendingNextScene) return;
    finishMinigame(pendingNextScene);
  }, [minigameDone, pendingNextScene, finishMinigame]);

  // 键盘快捷键
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (phase === 'playing') {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); advance(); }
        if (e.key === 's') handleQuickSave();
        if (e.key === 'l') setPhase('loading');
      }
      // 小游戏里：存档/存档列表快捷键照常；达标后回车/空格=点击聊天框继续
      if (phase === 'minigame') {
        if (e.key === 's') handleQuickSave();
        if (e.key === 'l') setPhase('loading');
        if (minigameDone && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); handleMinigameContinue(); }
      }
      if (e.key === 'Escape') {
        if (phase === 'loading') setPhase(minigameActive ? 'minigame' : 'playing');
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [phase, advance, setPhase, gameState, minigameDone, handleMinigameContinue, minigameActive]);

  // 资源未就绪 → 先显示【开机加载画面】（在 16:9 画布内），
  // 所有图片下载并缓存完成后才进入标题画面
  if (!assetsReady) {
    return (
      <div style={{ width: '100%', height: '100%', overflow: 'hidden' }}>
        <LoadingScreen
          loaded={assetProgress.loaded}
          total={assetProgress.total}
          done={false}
        />
      </div>
    );
  }

  // 开发者板块
  if (phase === 'developer') {
    // 100% = 填满外层 16:9 画布（强制横屏适配层），不用视口单位，跨设备尺寸一致
    return (
      <div style={{ width: '100%', height: '100%', overflow: 'hidden' }}>
        <DeveloperMode onBack={() => setPhase('title')} />
      </div>
    );
  }

  // 标题页
  if (phase === 'title') {
    return (
      <div style={{ width: '100%', height: '100%', overflow: 'hidden' }}>
        <TitleScreen
          onNewGame={startNewGame}
          onLoadGame={loadGame}
          slots={slots}
          onOpenDeveloper={() => setPhase('developer')}
        />
      </div>
    );
  }

  // 结局页
  if (phase === 'ending') {
    return (
      <div style={{
        width: '100%', height: '100%', overflow: 'hidden',
        background: 'linear-gradient(to bottom, #0391fd 0%, #3bb1ff 60%, #0391fd 100%)',
        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '24px',
      }}>
        <p style={{ color: 'white', fontSize: '24px', fontWeight: 'bold', textShadow: '0 2px 12px rgba(0,0,0,0.2)' }}>
          {/* 结局标题从 config.ts 的 ENDINGS_CONFIG 里读取 */}
          {ENDINGS_CONFIG[currentEnding as keyof typeof ENDINGS_CONFIG]?.title ?? currentEnding}
        </p>
        <p style={{ color: 'rgba(255,255,255,0.5)', fontSize: '14px' }}>感谢游玩 秋日之交</p>
        <motion.button
          style={{
            marginTop: '16px', padding: '10px 28px',
            background: 'rgba(255,255,255,0.1)',
            backdropFilter: 'blur(40px) saturate(200%) brightness(1.1)',
            WebkitBackdropFilter: 'blur(40px) saturate(200%) brightness(1.1)',
            color: 'white',
            border: '1px solid rgba(255,255,255,0.3)',
            borderTop: '1px solid rgba(255,255,255,0.5)',
            borderRadius: '12px',
            fontSize: '14px', cursor: 'pointer',
            boxShadow: '0 8px 40px rgba(0,0,0,0.2), inset 0 1px 0 rgba(255,255,255,0.3)',
          }}
          onClick={handleReturnToTitle}
          whileHover={{ scale: 1.03, background: 'rgba(255,255,255,0.18)' }}
          whileTap={{ scale: 0.97 }}
        >
          返回标题
        </motion.button>
      </div>
    );
  }

  // 游戏主界面（小游戏时也走这里：剧本 UI 完整保留，小游戏叠加上去）
  return (
    <div style={{ width: '100%', height: '100%', overflow: 'hidden', position: 'relative' }}>
      {/* 背景（图片从 config.ts 的 BACKGROUNDS_CONFIG 配置，没图就显示蓝色渐变）*/}
      <Background src={backgroundUrl} />

      {/* 角色立绘（图片从 config.ts 的 SPRITES_CONFIG 配置，没图就显示占位灰块）*/}
      {currentLine && currentLine.character !== 'narrator' && currentLine.character !== 'inner' && currentLine.character !== 'player' && (
        <CharacterSprite src={spriteUrl} expression={currentLine.expression} position="center" visible={true} />
      )}

      {/* 状态面板：好感度/自我值可视化 */}
      {gameState && <StatusPanel gameState={gameState} />}

      {/* 顶部按钮 */}
      <div style={{ position: 'absolute', top: 'calc(8px + env(safe-area-inset-top, 0px))', right: 'calc(8px + env(safe-area-inset-right, 0px))', display: 'flex', flexWrap: 'wrap', gap: '8px', zIndex: 20, justifyContent: 'flex-end' }}>
        {[
          { label: '存档 S', onClick: handleQuickSave },
          { label: '存档列表 L', onClick: () => setPhase('loading') },
          { label: '标题', onClick: handleReturnToTitle },
        ].map(({ label, onClick }) => (
          <motion.button
            key={label}
            style={{
                padding: '5px 13px',
                background: 'rgba(255,255,255,0.35)',
                backdropFilter: 'blur(20px)',
                WebkitBackdropFilter: 'blur(20px)',
                color: 'rgba(0,0,0,0.6)',
                border: '1px solid rgba(255,255,255,0.6)',
                borderRadius: '10px',
                fontSize: '12px', cursor: 'pointer',
                boxShadow: '0 2px 8px rgba(0,0,0,0.06), inset 0 1px 0 rgba(255,255,255,0.9)',
            }}
            onClick={onClick}
            whileHover={{ background: 'rgba(255,255,255,0.18)' }}
            whileTap={{ scale: 0.97 }}
          >
            {label}
          </motion.button>
        ))}
      </div>

      {/* 存档 toast */}
      <AnimatePresence>
        {saveToast && (
          <motion.div
            style={{
              position: 'absolute', top: 'calc(52px + env(safe-area-inset-top, 0px))', right: '16px', zIndex: 30,
              background: 'rgba(255,255,255,0.08)',
              backdropFilter: 'blur(40px) saturate(200%) brightness(1.1)',
              WebkitBackdropFilter: 'blur(40px) saturate(200%) brightness(1.1)',
              border: '1px solid rgba(255,255,255,0.2)',
              borderTop: '1px solid rgba(255,255,255,0.4)',
              borderRadius: '10px',
              padding: '8px 14px',
              color: '#86efac',
              fontSize: '12px',
              boxShadow: '0 4px 20px rgba(0,0,0,0.15), inset 0 1px 0 rgba(255,255,255,0.2)',
            }}
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
          >
            ✓ {saveToast}
          </motion.div>
        )}
      </AnimatePresence>

      {/* 属性变化浮窗：好感度 / 自我值变化提示 */}
      <div style={{ position: 'absolute', right: '16px', top: '50%', transform: 'translateY(-50%)', zIndex: 30, display: 'flex', flexDirection: 'column', gap: '8px', alignItems: 'flex-end', pointerEvents: 'none' }}>
        <AnimatePresence>
          {statToasts.map((t) => (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 24 }}
              transition={{ duration: 0.25 }}
              style={{
                // ⭐ 液态玻璃：低不透明度 + 大模糊 + 饱和增强 + 顶部高光，
                //    背后的背景图/角色立绘透过玻璃清晰可见（好感度/自我值变化提示）
                background: 'rgba(255,255,255,0.18)',
                backdropFilter: 'blur(28px) saturate(1.7) brightness(1.08)',
                WebkitBackdropFilter: 'blur(28px) saturate(1.7) brightness(1.08)',
                border: '1px solid rgba(255,255,255,0.6)',
                borderTop: '1px solid rgba(255,255,255,0.85)',
                borderRadius: '999px',
                padding: '7px 16px',
                fontSize: '13px',
                fontWeight: 'bold',
                color: t.color,
                textShadow: '0 1px 1px rgba(255,255,255,0.4)',
                boxShadow: '0 4px 20px rgba(0,0,0,0.18), inset 0 1px 0 rgba(255,255,255,0.7)',
              }}
            >
              {t.text}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* 小游戏区域：叠在剧本界面上（背景/状态面板/顶部按钮/聊天框全部保留） */}
      {phase === 'minigame' && currentMinigame && (
        <div style={{ position: 'absolute', inset: 0, zIndex: 5 }}>
          <MinigameHost
            currentMinigame={currentMinigame}
            onCompleted={handleMinigameCompleted}
            onReturnToTitle={handleReturnToTitle}
            initialProgress={minigameRuntime}
            onProgress={updateMinigameProgress}
          />
        </div>
      )}

      {/* 对话框 */}
      {phase === 'minigame' ? (
        /* ⭐ 打音游时聊天框【完全隐藏】（不占屏幕空间，底部完全让给音游，判定线距离可拉远）；
            达标后聊天框重新出现，显示「▶ 点击继续」 */
        minigameDone && (
          <DialogBox
            characterId="narrator"
            text=""
            playerName={gameState?.playerName ?? ''}
            onAdvance={handleMinigameContinue}
            isWaitingChoice={false}
            empty
            placeholder="▶ 点击继续"
            // ⭐ zIndex 2100 → 浮在达标弹窗遮罩之上：聊天框始终可见可点
            zIndex={2100}
          />
        )
      ) : (
        currentLine && phase === 'playing' && (
          <DialogBox
            characterId={currentLine.character}
            text={replacePlayerName(currentLine.text)}
            playerName={gameState?.playerName ?? ''}
            displayName={currentLine.displayName}
            expression={currentLine.expression}
            onAdvance={advance}
            isWaitingChoice={
              currentScene
                ? currentScene.choices !== undefined &&
                  currentScene.choices.length > 0 &&
                  gameState !== null &&
                  gameState.currentLineIndex >= currentScene.lines.length - 1
                : false
            }
          />
        )
      )}

      {/* 选项面板 */}
      <AnimatePresence>
        {phase === 'choice' && currentScene?.choices && (
          <ChoicePanel choices={currentScene.choices} onChoice={makeChoice} />
        )}
      </AnimatePresence>

      {/* 存档列表面板 */}
      <AnimatePresence>
        {phase === 'loading' && (
          <SaveLoadPanel
            mode="load"
            slots={slots}
            onLoad={loadGame}
            onClose={() => setPhase(minigameActive ? 'minigame' : 'playing')}
          />
        )}
      </AnimatePresence>
    </div>
  );
}