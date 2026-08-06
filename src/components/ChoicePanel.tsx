// src/components/ChoicePanel.tsx
//
// ============================================================
// 【选项面板组件】
// 当剧情走到「选择：」时，把玩家可选的选项显示成一排按钮，
// 点击某个选项后回调给上层（gameStore 的 makeChoice），
// 触发选项效果并跳转到对应场景。
//
// ⛔ 通常不需要改这个文件。
// ✅ 想要加/删选项 → 在剧本 .txt 里的「选择：」下面加/删
//    "- 选项文字 → 场景名 [效果]" 行即可。
// ============================================================
import { motion } from 'framer-motion';
import type { Choice } from '../types/game';

interface ChoicePanelProps {
  choices: Choice[];
  onChoice: (choice: Choice) => void;
}

export default function ChoicePanel({ choices, onChoice }: ChoicePanelProps) {
  // 选项个数 → 面板高度：避免手机上选项太多溢出（每个选项约 44px）
  const boxH = `clamp(160px, ${Math.max(2, choices.length) * 56 + 40}px, calc(46 * var(--cvh)))`;
  return (
    <motion.div
      style={{ position: 'absolute', bottom: '24px', left: 'max(10px, calc(3 * var(--cvw)))', right: 'max(10px, calc(3 * var(--cvw)))', paddingBottom: 'env(safe-area-inset-bottom, 0px)', display: 'flex', justifyContent: 'center' }}
      initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
    >
      <div style={{
        width: '100%', maxWidth: '800px', height: boxH,
        display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
        minHeight: '0',
        padding: '16px 18px',
        background: 'rgba(255,255,255,0.35)',
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)',
        border: '1px solid rgba(255,255,255,0.6)',
        borderRadius: '24px',
        boxShadow: '0 4px 24px rgba(0,0,0,0.08), inset 0 1px 0 rgba(255,255,255,0.8)',
      }}>
        <p style={{
          color: 'rgba(0,0,0,0.35)', fontSize: '12px', flexShrink: 0,
          textAlign: 'center', letterSpacing: '2px', margin: 0,
        }}>
          — 请做出选择 —
        </p>
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: '8px', padding: '8px 0', minHeight: 0, overflowY: 'auto' }}>
          {choices.map((choice, index) => (
            <motion.button
              key={index}
              style={{
                width: '100%', textAlign: 'center', padding: '9px 20px',
                borderRadius: '12px',
                background: 'rgba(255,255,255,0.4)',
                backdropFilter: 'blur(8px)',
                WebkitBackdropFilter: 'blur(8px)',
                color: 'rgba(0,0,0,0.7)',
                fontSize: '14px',
                border: '1px solid rgba(255,255,255,0.7)',
                cursor: 'pointer',
                boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.9)',
              }}
              onClick={() => onChoice(choice)}
              initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.08, duration: 0.2 }}
              whileHover={{ scale: 1.02, background: 'rgba(255,255,255,0.6)' }}
              whileTap={{ scale: 0.98 }}
            >
              <span style={{ color: 'rgba(0,0,0,0.25)', marginRight: '8px', fontSize: '12px' }}>{index + 1}.</span>
              {choice.text}
            </motion.button>
          ))}
        </div>
      </div>
    </motion.div>
  );
}