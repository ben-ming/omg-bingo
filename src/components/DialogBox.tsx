// src/components/DialogBox.tsx
//
// ============================================================
// 【对话框组件】
// 显示角色名字、逐字打出对话文字、点击继续
//
// ✅ 调整打字速度 → 去 src/config.ts 的 GAME_CONFIG.textSpeed
// ✅ 调整聊天框字体大小 → 改下面的 fontSize（正文 / 名字 / 提示均已用响应式单位）
//
// ⭐ 小游戏空聊天框模式（empty=true）：
//   保留同一套毛玻璃框体，但不显示角色名/正文，只显示可选的占位提示。
//   用于小游戏界面：游戏进行中聊天框保持空白，达标后显示「▶ 点击继续」。
// ============================================================
import { useEffect, useState, useRef } from 'react';
import { motion } from 'framer-motion';
import type { CharacterId, Expression } from '../types/game';
import { CHARACTERS } from '../engine/GameEngine';
import { GAME_CONFIG } from '../config';

interface DialogBoxProps {
  characterId: CharacterId;
  text: string;
  playerName: string;
  displayName?: string; // ??? 语法：显示这个名字而不是角色真名
  expression?: Expression; // 当前台词的表情（开心/难过/生气/惊讶/害羞）
  onAdvance: () => void;
  isWaitingChoice: boolean;
  empty?: boolean;       // ⭐ 小游戏空聊天框：不显示角色名/正文，只保留毛玻璃框体
  placeholder?: string;  // empty 时框中央的提示文字（不填则完全空白）
  zIndex?: number;       // 层级（小游戏时置顶到聊天框层，避免被小游戏盖住）
}

export default function DialogBox({
  characterId, text, playerName, displayName, expression, onAdvance, isWaitingChoice,
  empty = false, placeholder = '', zIndex,
}: DialogBoxProps) {
  // 表情 → 文字标注（平常不显示，其余表情以「（开心）」形式显示在名字前）
  const EXPRESSION_TEXT: Record<Expression, string> = {
    normal: '', happy: '开心', sad: '难过', angry: '生气', surprised: '惊讶', shy: '害羞',
  };
  const expressionText = expression && expression !== 'normal' ? EXPRESSION_TEXT[expression] : '';

  const [displayedText, setDisplayedText] = useState('');
  const [isFinished, setIsFinished] = useState(false);
  const indexRef = useRef(0);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const character = CHARACTERS[characterId];
  const isNarrator = characterId === 'narrator';
  const isInner = characterId === 'inner';
  const isPlayer = characterId === 'player'; // 玩家"你"：显示玩家输入的名字
  // 旁白/OS 专属显示名与颜色（这两个角色不在 CHARACTERS_CONFIG 里，这里兜底）
  const specialName = isNarrator ? '旁白' : isInner ? 'OS' : undefined;
  const specialColor = isNarrator ? '#9E9E9E' : isInner ? '#607D8B' : undefined;
  // 显示名优先级：displayName（??? 语法）> 旁白/OS > 玩家名（你）> 角色真名
  const shownName = displayName ?? (isPlayer ? playerName : specialName ?? character?.name ?? '');
  const shownColor = specialColor ?? character?.color ?? '#9E9E9E';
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

  // ⭐ 小游戏空聊天框：框体样式与正常聊天框完全一致（同一套毛玻璃设计语言），
  //    但中间不显示角色名和对话内容，只显示可选的占位提示（如达标后的「▶ 点击继续」）
  if (empty) {
    return (
      <motion.div
        style={{ position: 'absolute', bottom: 'max(10px, calc(2 * var(--cvh)))', paddingBottom: 'env(safe-area-inset-bottom, 0px)', left: 'max(10px, calc(3 * var(--cvw)))', right: 'max(10px, calc(3 * var(--cvw)))', zIndex }}
        initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
      >
        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <div
            onClick={onAdvance}
            role="button" tabIndex={0}
            onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') ? onAdvance() : null}
            aria-label={placeholder || '聊天框'}
            style={{
              width: '100%', maxWidth: '800px',
              height: 'clamp(140px, calc(26 * var(--cvh)), 210px)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              background: 'rgba(255,255,255,0.35)',
              backdropFilter: 'blur(20px)',
              WebkitBackdropFilter: 'blur(20px)',
              border: '1px solid rgba(255,255,255,0.6)',
              borderRadius: '24px',
              boxShadow: '0 4px 24px rgba(0,0,0,0.08), inset 0 1px 0 rgba(255,255,255,0.8)',
              cursor: placeholder ? 'pointer' : 'default', userSelect: 'none',
            }}
          >
            {placeholder && (
              <span style={{
                color: 'rgba(0,0,0,0.65)', fontSize: 'clamp(15px, calc(2 * var(--cvw)), 17px)',
                letterSpacing: '1px', fontWeight: 'bold',
                animation: placeholder.includes('继续') ? 'pulse 1.2s infinite' : undefined,
              }}>
                {placeholder}
              </span>
            )}
          </div>
        </div>
      </motion.div>
    );
  }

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
      style={{ position: 'absolute', bottom: 'max(10px, calc(2 * var(--cvh)))', paddingBottom: 'env(safe-area-inset-bottom, 0px)', left: 'max(10px, calc(3 * var(--cvw)))', right: 'max(10px, calc(3 * var(--cvw)))' }}
      initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
    >
      <div style={{ display: 'flex', justifyContent: 'center' }}>
        <div
          style={{
            width: '100%', maxWidth: '800px',
            height: 'clamp(140px, calc(26 * var(--cvh)), 210px)',
            display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
            padding: '12px 22px',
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
          {/* 角色名：旁白显示「旁白」，OS 显示「OS」，其余显示角色名/玩家名 */}
          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <div style={{
              fontSize: 'clamp(16px, calc(2.2 * var(--cvw)), 18px)', fontWeight: 'bold',
              padding: '5px 20px', borderRadius: '999px',
              color: shownColor,
              background: `${shownColor}22`,
              border: `1px solid ${shownColor}55`,
            }}>
              {expressionText && (
                <span style={{ marginRight: '6px', fontSize: 'clamp(13px, calc(1.8 * var(--cvw)), 15px)', fontWeight: 'normal', opacity: 0.7 }}>
                  （{expressionText}）
                </span>
              )}
              {shownName}
            </div>
          </div>

          {/* 文字：内容变多时在框内滚动，而非溢出屏外 */}
          <div style={{ flex: 1, display: 'flex', alignItems: 'flex-start', justifyContent: 'center', minHeight: 0, overflow: 'hidden' }}>
            <p style={{
              color: 'rgba(0,0,0,0.75)',
              lineHeight: '1.8', margin: 0,
              fontSize: isNarrator || isInner ? 'clamp(19px, calc(2.6 * var(--cvw)), 22px)' : 'clamp(20px, calc(2.9 * var(--cvw)), 24px)',
              textAlign: 'center',
              fontStyle: isNarrator || isInner ? 'italic' : 'normal',
              maxHeight: '100%',
              overflowY: 'auto',
            }}>
              {displayedText}
              {!isFinished && (
                <span style={{
                  display: 'inline-block', width: '2px', height: '22px',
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
              <span style={{ color: 'rgba(0,0,0,0.6)', fontSize: 'clamp(15px, calc(2 * var(--cvw)), 17px)', letterSpacing: '1px' }}>
                {isFinished ? '▶ 点击继续' : '▶ 点击跳过'}
              </span>
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}
