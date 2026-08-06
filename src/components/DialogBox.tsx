// src/components/DialogBox.tsx
//
// ============================================================
// 【对话框组件】
// 显示角色名字、逐字打出对话文字、点击继续
//
// ⛔ 不需要改这个文件
// ✅ 调整打字速度 → 去 src/config.ts 的 GAME_CONFIG.textSpeed
// ============================================================
import { useEffect, useState, useRef } from 'react';
import { motion } from 'framer-motion';
import type { CharacterId } from '../types/game';
import { CHARACTERS } from '../engine/GameEngine';
import { GAME_CONFIG } from '../config';

interface DialogBoxProps {
  characterId: CharacterId;
  text: string;
  playerName: string;
  displayName?: string; // ??? 语法：显示这个名字而不是角色真名
  onAdvance: () => void;
  isWaitingChoice: boolean;
}

export default function DialogBox({
  characterId, text, playerName, displayName, onAdvance, isWaitingChoice,
}: DialogBoxProps) {
  const [displayedText, setDisplayedText] = useState('');
  const [isFinished, setIsFinished] = useState(false);
  const indexRef = useRef(0);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const character = CHARACTERS[characterId];
  const isNarrator = characterId === 'narrator';
  const isInner = characterId === 'inner';
  const isPlayer = characterId === 'player'; // 玩家"你"：显示玩家输入的名字
  // 显示名优先级：displayName（??? 语法）> 玩家名（你）> 角色真名
  const shownName = displayName ?? (isPlayer ? playerName : character?.name ?? '');
  const processedText = text.replace(/\{player\}/g, playerName);
  const finalText = isInner ? `*${processedText}*` : processedText;

  useEffect(() => {
    setDisplayedText('');
    setIsFinished(false);
    indexRef.current = 0;
    const tick = () => {
      if (indexRef.current < finalText.length) {
        indexRef.current += 1;
        setDisplayedText(finalText.slice(0, indexRef.current));
        timerRef.current = setTimeout(tick, GAME_CONFIG.textSpeed);
      } else {
        setIsFinished(true);
      }
    };
    timerRef.current = setTimeout(tick, GAME_CONFIG.textSpeed);
    return () => { if (timerRef.current) clearTimeout(timerRef.current); }; // 组件卸载时清除定时器
  }, [finalText]);

  const handleClick = () => {
    if (!isFinished) {
      if (timerRef.current) clearTimeout(timerRef.current);
      setDisplayedText(finalText);
      setIsFinished(true);
      return;
    }
    if (!isWaitingChoice) onAdvance();
  };

  return (
    <motion.div
      style={{ position: 'absolute', bottom: '24px', left: '24px', right: '24px' }}
      initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
    >
      <div style={{ display: 'flex', justifyContent: 'center' }}>
        <div
          style={{
            width: '100%', maxWidth: '800px', height: '200px',
            display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
            padding: '20px 28px',
            background: 'rgba(255,255,255,0.35)',
            backdropFilter: 'blur(20px)',
            WebkitBackdropFilter: 'blur(20px)',
            border: '1px solid rgba(255,255,255,0.6)',
            borderRadius: '24px',
            boxShadow: '0 4px 24px rgba(0,0,0,0.08), inset 0 1px 0 rgba(255,255,255,0.8)',
            cursor: 'pointer', userSelect: 'none',
          }}
          onClick={handleClick}
          role="button" tabIndex={0}
          onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') ? handleClick() : null}
          aria-label="点击继续"
        >
          {/* 角色名 */}
          {!isNarrator && !isInner && (
            <div style={{ display: 'flex', justifyContent: 'center' }}>
              <div style={{
                fontSize: '13px', fontWeight: 'bold',
                padding: '3px 16px', borderRadius: '999px',
                color: character.color,
                background: `${character.color}22`,
                border: `1px solid ${character.color}55`,
              }}>
                {shownName}
              </div>
            </div>
          )}

          {/* 文字：内容变多时在框内滚动，而非溢出屏外 */}
          <div style={{ flex: 1, display: 'flex', alignItems: 'flex-start', justifyContent: 'center', minHeight: 0, overflow: 'hidden' }}>
            <p style={{
              color: 'rgba(0,0,0,0.75)',
              lineHeight: '1.9', margin: 0,
              fontSize: isNarrator || isInner ? '14px' : '16px',
              textAlign: 'center',
              fontStyle: isNarrator || isInner ? 'italic' : 'normal',
              maxHeight: '100%',
              overflowY: 'auto',
            }}>
              {displayedText}
              {!isFinished && (
                <span style={{
                  display: 'inline-block', width: '2px', height: '14px',
                  background: 'rgba(0,0,0,0.4)', marginLeft: '2px',
                  verticalAlign: 'middle', animation: 'pulse 1s infinite',
                }} />
              )}
            </p>
          </div>

          {/* 继续提示 */}
          {!isWaitingChoice && (
            <div style={{
              display: 'flex', justifyContent: 'center',
              opacity: isFinished ? 0.5 : 0.2, transition: 'opacity 0.3s',
            }}>
              <span style={{ color: 'rgba(0,0,0,0.6)', fontSize: '12px', letterSpacing: '1px' }}>
                {isFinished ? '▶ 点击继续' : '▶ 点击跳过'}
              </span>
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}