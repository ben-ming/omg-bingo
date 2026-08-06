// src/App.tsx
//
// ============================================================
// 【根组件】
// 控制整个游戏的「当前画面」：标题/游戏/结局/存档面板/开发者板块
// 你通常不需要改这里
// ✅ 改结局标题 → src/config.ts
// ✅ 改剧情     → 游戏里「开发者」板块（标题画面 → 开发者）
// ============================================================
import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useGameStore } from './store/gameStore';
import { SaveManager } from './engine/SaveManager';
import { ENDINGS_CONFIG, BACKGROUNDS_CONFIG, SPRITES_CONFIG } from './config';
import TitleScreen from './components/TitleScreen';
import Background from './components/Background';
import CharacterSprite from './components/CharacterSprite';
import DialogBox from './components/DialogBox';
import ChoicePanel from './components/ChoicePanel';
import SaveLoadPanel from './components/SaveLoadPanel';
import DeveloperMode from './components/DeveloperMode';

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
  } = useGameStore();

  const currentLine = getCurrentLine();
  const currentScene = getCurrentScene();
  const slots = getSaveSlots();

  // 背景跨行保持：当前行设置了背景就更新，没设置就保持上一个
  const [currentBackground, setCurrentBackground] = useState<string | undefined>(undefined);
  useEffect(() => {
    if (currentLine?.background) setCurrentBackground(currentLine.background);
  }, [currentLine]);

  // 从 config 读取当前行的背景图 URL（没图就是 undefined，显示默认渐变）
  const backgroundUrl = currentBackground ? BACKGROUNDS_CONFIG[currentBackground] : undefined;

  // 从 config 读取当前角色的立绘图 URL
  const spriteUrl = currentLine && currentLine.character !== 'narrator' && currentLine.character !== 'inner' && currentLine.character !== 'player'
    ? SPRITES_CONFIG[currentLine.character]?.[currentLine.expression ?? 'normal']
    : undefined;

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

  // 键盘快捷键
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (phase === 'playing') {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); advance(); }
        if (e.key === 's') handleQuickSave();
        if (e.key === 'l') setPhase('loading');
      }
      if (e.key === 'Escape') {
        if (phase === 'loading') setPhase('playing');
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [phase, advance, setPhase, gameState]);

  // 开发者板块
  if (phase === 'developer') {
    return (
      <div style={{ width: '100vw', height: '100vh', overflow: 'hidden' }}>
        <DeveloperMode onBack={() => setPhase('title')} />
      </div>
    );
  }

  // 标题页
  if (phase === 'title') {
    return (
      <div style={{ width: '100vw', height: '100vh', overflow: 'hidden' }}>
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
        width: '100vw', height: '100vh', overflow: 'hidden',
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

  // 游戏主界面
  return (
    <div style={{ width: '100vw', height: '100vh', overflow: 'hidden', position: 'relative' }}>
      {/* 背景（图片从 config.ts 的 BACKGROUNDS_CONFIG 配置，没图就显示蓝色渐变）*/}
      <Background src={backgroundUrl} />

      {/* 角色立绘（图片从 config.ts 的 SPRITES_CONFIG 配置，没图就显示占位灰块）*/}
      {currentLine && currentLine.character !== 'narrator' && currentLine.character !== 'inner' && currentLine.character !== 'player' && (
        <CharacterSprite src={spriteUrl} expression={currentLine.expression} position="center" visible={true} />
      )}

      {/* 顶部按钮 */}
      <div style={{ position: 'absolute', top: '16px', right: '16px', display: 'flex', gap: '8px', zIndex: 20 }}>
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
              position: 'absolute', top: '52px', right: '16px', zIndex: 30,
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

      {/* 对话框 */}
      {currentLine && phase === 'playing' && (
        <DialogBox
          characterId={currentLine.character}
          text={replacePlayerName(currentLine.text)}
          playerName={gameState?.playerName ?? ''}
          displayName={currentLine.displayName}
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
            onClose={() => setPhase('playing')}
          />
        )}
      </AnimatePresence>
    </div>
  );
}