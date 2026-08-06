// src/components/StatusPanel.tsx
// ============================================================
// 【状态面板】分为「自我状态」和「好感度」两大部分 —— 纯数值显示
// 悬浮在屏幕左侧中部，默认展开显示，点击 ✕ 收起后显示「状态」按钮再展开。
//   - 自我状态：自我值 / 饱食度 / 水合度（主角自身数值，颜色分级）
//   - 好感度：已经互动过（好感度≠0）的角色，按好感度从高到低排
// 数值变化时，App.tsx 会自动弹出浮窗提示
// ============================================================
import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { GameState, CharacterId } from '../types/game';
import { CHARACTERS } from '../engine/GameEngine';

interface StatusPanelProps {
  gameState: GameState;
}

// 自我值颜色（可正可负）：>=30 绿 / 11~30 蓝 / -10~10 黑 / -30~-11 橙 / <-30 红
function selfColor(v: number): string {
  if (v >= 30) return '#4CAF7D';
  if (v > 10) return '#4A90D9';
  if (v >= -10) return '#000000';
  if (v >= -30) return '#FFB300';
  return '#E57373';
}

// 好感度颜色（与自我值同档）：>=30 绿 / 11~30 蓝 / -10~10 黑 / -30~-11 橙 / <-30 红
function affinityColor(v: number): string {
  if (v >= 30) return '#4CAF7D';
  if (v > 10) return '#4A90D9';
  if (v >= -10) return '#000000';
  if (v >= -30) return '#FFB300';
  return '#E57373';
}

// 饱食度颜色：>=60 绿（很饱）/ 30~59 蓝（还行）/ 0~29 橙（有点饿）/ <0 红（饿坏了）
function satietyColor(v: number): string {
  return v >= 60 ? '#4CAF7D' : v >= 30 ? '#4A90D9' : v >= 0 ? '#FFB300' : '#E57373';
}

// 水合度颜色：>=60 绿（水分足）/ 30~59 青（还行）/ 0~29 橙（有点渴）/ <0 红（严重缺水）
function hydrationColor(v: number): string {
  return v >= 60 ? '#4CAF7D' : v >= 30 ? '#26C6DA' : v >= 0 ? '#FFB300' : '#E57373';
}

// 通用：一行「标签 + 数值」
function StatRow({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '8px' }}>
      <span style={{ fontSize: 'clamp(11px, calc(1.8 * var(--cvw)), 13px)', color: 'rgba(0,0,0,0.6)', flexShrink: 0 }}>{label}</span>
      <span style={{ fontSize: 'clamp(15px, calc(2.4 * var(--cvw)), 18px)', fontWeight: 'bold', color, fontVariantNumeric: 'tabular-nums' }}>
        {value}
      </span>
    </div>
  );
}

export default function StatusPanel({ gameState }: StatusPanelProps) {
  const [open, setOpen] = useState(true); // 默认展开

  // 好感度不为 0 的角色（已经互动过），按好感度从高到低排列
  const activeChars = Object.entries(CHARACTERS)
    .filter(([id]) => id !== 'narrator' && id !== 'inner' && id !== 'player')
    .map(([id, c]) => ({
      id: id as CharacterId,
      name: c.name,
      color: c.color,
      affinity: gameState.affinity[id as CharacterId] ?? 0,
    }))
    .filter((c) => c.affinity !== 0)
    .sort((a, b) => b.affinity - a.affinity);

  const selfValue = gameState.selfValue; // 不钳制，允许显示负数
  const satiety = gameState.satiety;
  const hydration = gameState.hydration;

  return (
    <div
      style={{
        position: 'absolute', left: 'clamp(6px, calc(1.5 * var(--cvw)), 16px)', top: '50%', transform: 'translateY(-50%)',
        zIndex: 25, display: 'flex', flexDirection: 'column', alignItems: 'flex-start',
        maxWidth: 'min(165px, calc(58 * var(--cvw)))',
      }}
    >
      {/* 折叠时的小按钮 */}
      {!open && (
        <motion.button
          onClick={() => setOpen(true)}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          style={{
            padding: '8px 14px',
            background: 'rgba(255,255,255,0.35)',
            backdropFilter: 'blur(20px)',
            WebkitBackdropFilter: 'blur(20px)',
            border: '1px solid rgba(255,255,255,0.6)',
            borderRadius: '12px',
            fontSize: 'clamp(11px, calc(1.8 * var(--cvw)), 13px)', cursor: 'pointer',
            color: 'rgba(0,0,0,0.65)',
            boxShadow: '0 2px 8px rgba(0,0,0,0.06), inset 0 1px 0 rgba(255,255,255,0.9)',
          }}
        >
          状态
        </motion.button>
      )}

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, x: -24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -24 }}
            transition={{ duration: 0.2 }}
            style={{
              width: 'min(190px, calc(62 * var(--cvw)))',
              maxHeight: 'min(calc(70 * var(--cvh)), 520px)', overflowY: 'auto',
              padding: 'clamp(10px, calc(2 * var(--cvw)), 16px) clamp(12px, calc(2.4 * var(--cvw)), 18px)',
              background: 'rgba(255,255,255,0.5)',
              backdropFilter: 'blur(24px)',
              WebkitBackdropFilter: 'blur(24px)',
              border: '1px solid rgba(255,255,255,0.7)',
              borderRadius: '18px',
              boxShadow: '0 4px 24px rgba(0,0,0,0.08), inset 0 1px 0 rgba(255,255,255,0.9)',
            }}
          >
            {/* 标题 + 收起 */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
              <span style={{ fontSize: 'clamp(12px, calc(2 * var(--cvw)), 14px)', fontWeight: 'bold', color: 'rgba(0,0,0,0.75)' }}>状态</span>
              <button
                onClick={() => setOpen(false)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 'clamp(12px, calc(2 * var(--cvw)), 14px)', color: 'rgba(0,0,0,0.4)' }}
                aria-label="收起"
              >
                ✕
              </button>
            </div>

            {/* ═══ 第一部分：自我状态（主角自身数值）═══ */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <div style={{ fontSize: 'clamp(10px, calc(1.6 * var(--cvw)), 12px)', fontWeight: 'bold', letterSpacing: '2px', color: 'rgba(0,0,0,0.35)', borderBottom: '1px solid rgba(0,0,0,0.08)', paddingBottom: '6px' }}>
                自我状态
              </div>
              <StatRow label="自我值" value={selfValue} color={selfColor(selfValue)} />
              <StatRow label="饱食度" value={satiety} color={satietyColor(satiety)} />
              <StatRow label="水合度" value={hydration} color={hydrationColor(hydration)} />
            </div>

            {/* ═══ 第二部分：好感度（互动过的角色）═══ */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', borderTop: '1px solid rgba(0,0,0,0.08)', marginTop: '14px', paddingTop: '12px' }}>
              <div style={{ fontSize: 'clamp(10px, calc(1.6 * var(--cvw)), 12px)', fontWeight: 'bold', letterSpacing: '2px', color: 'rgba(0,0,0,0.35)', borderBottom: '1px solid rgba(0,0,0,0.08)', paddingBottom: '6px' }}>
                好感度
              </div>
              {activeChars.length > 0 ? (
                activeChars.map((c) => (
                  <div key={c.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '8px' }}>
                    <span style={{ fontSize: 'clamp(11px, calc(1.8 * var(--cvw)), 13px)', fontWeight: 'bold', color: c.color, flexShrink: 0 }}>{c.name}</span>
                    <span style={{ fontSize: 'clamp(15px, calc(2.4 * var(--cvw)), 18px)', fontWeight: 'bold', color: affinityColor(c.affinity), fontVariantNumeric: 'tabular-nums' }}>
                      {c.affinity}
                    </span>
                  </div>
                ))
              ) : (
                <span style={{ fontSize: 'clamp(11px, calc(1.8 * var(--cvw)), 13px)', color: 'rgba(0,0,0,0.3)' }}>暂无</span>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
