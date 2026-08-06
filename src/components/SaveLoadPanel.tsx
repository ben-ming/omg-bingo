// src/components/SaveLoadPanel.tsx
//
// ============================================================
// 【存档 / 读档面板组件】
// 游戏中按保存/读取键时弹出的界面。
// 通过 mode 区分两种用途：
//   mode='save'  → 显示 10 个槽位，点某个槽就把当前进度存进去
//   mode='load'  → 显示 10 个槽位，点某个槽就读取那次的进度
// 每个槽位会显示存档时间、档案名、所属天数等。
//
// ⛔ 通常不需要改这个文件。
// ✅ 改存档槽数量     → src/engine/SaveManager.ts 的 MAX_SLOTS
// ✅ 存档/读档逻辑   → src/engine/SaveManager.ts
// ============================================================
import { motion } from 'framer-motion';
import type { SaveData } from '../types/game';

interface SaveLoadPanelProps {
  mode: 'save' | 'load';
  slots: (SaveData | null)[];
  onSave?: (slot: number) => void;
  onLoad?: (slot: number) => void;
  onClose: () => void;
  message?: string;
}

export default function SaveLoadPanel({ mode, slots, onSave, onLoad, onClose, message }: SaveLoadPanelProps) {
  return (
    <motion.div
      style={{
        position: 'absolute', inset: 0,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: 'rgba(0,0,0,0.15)',
        zIndex: 50,
      }}
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      transition={{ duration: 0.15 }}
      onClick={onClose}
    >
      <motion.div
        style={{
          background: 'rgba(255,255,255,0.35)',
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
          border: '1px solid rgba(255,255,255,0.6)',
          borderRadius: '24px',
          padding: '24px',
          width: 'min(320px, calc(92 * var(--cvw)))',
          maxHeight: 'calc(80 * var(--cvh))',
          overflowY: 'auto',
          scrollbarWidth: 'thin',
          scrollbarColor: 'rgba(0,0,0,0.15) transparent',
          boxShadow: '0 4px 24px rgba(0,0,0,0.08), inset 0 1px 0 rgba(255,255,255,0.8)',
        }}
        initial={{ scale: 0.95, opacity: 0, y: 12 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.95, opacity: 0, y: 12 }}
        transition={{ duration: 0.15 }}
        onClick={(e) => e.stopPropagation()}
      >
        <h2 style={{
          color: 'rgba(0,0,0,0.65)', textAlign: 'center',
          fontSize: '16px', fontWeight: 'bold',
          marginBottom: '16px', letterSpacing: '4px',
        }}>
          存  档  列  表
        </h2>

        {message && (
          <p style={{ color: '#14532d', fontSize: '12px', textAlign: 'center', marginBottom: '12px' }}>
            {message}
          </p>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {slots.map((slot, index) => {
            const canClick = mode === 'save' || (mode === 'load' && !!slot);
            return (
              <motion.button
                key={index}
                style={{
                  width: '100%', padding: '12px 14px', textAlign: 'left',
                  background: slot ? 'rgba(255,255,255,0.45)' : 'rgba(255,255,255,0.15)',
                  backdropFilter: 'blur(8px)',
                  WebkitBackdropFilter: 'blur(8px)',
                  border: '1px solid rgba(255,255,255,0.6)',
                  borderRadius: '12px',
                  color: canClick ? 'rgba(0,0,0,0.7)' : 'rgba(0,0,0,0.25)',
                  cursor: canClick ? 'pointer' : 'default',
                  boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.8)',
                }}
                onClick={() => {
                  if (!canClick) return;
                  if (mode === 'save') onSave?.(index);
                  else onLoad?.(index);
                }}
                whileHover={canClick ? { background: 'rgba(255,255,255,0.65)', scale: 1.01 } : {}}
                whileTap={canClick ? { scale: 0.99 } : {}}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <div style={{ fontSize: '13px' }}>
                      {slot?.customName ?? `存档槽 ${index + 1}`}
                    </div>
                    {slot?.customName && (
                      <div style={{ fontSize: '10px', color: 'rgba(0,0,0,0.3)', marginTop: '1px' }}>
                        槽位 {index + 1}
                      </div>
                    )}
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    {slot ? (
                      <>
                        <div style={{ fontSize: '11px', color: 'rgba(0,0,0,0.5)' }}>{slot.dayLabel}</div>
                        <div style={{ fontSize: '10px', color: 'rgba(0,0,0,0.3)', marginTop: '1px' }}>{slot.savedAt}</div>
                      </>
                    ) : (
                      <span style={{ fontSize: '11px', color: 'rgba(0,0,0,0.25)' }}>空</span>
                    )}
                  </div>
                </div>
              </motion.button>
            );
          })}
        </div>

        <button
          style={{
            width: '100%', marginTop: '12px', padding: '10px',
            background: 'rgba(255,255,255,0.25)',
            backdropFilter: 'blur(20px)',
            WebkitBackdropFilter: 'blur(20px)',
            border: '1px solid rgba(255,255,255,0.5)',
            borderRadius: '12px',
            color: 'rgba(0,0,0,0.4)',
            fontSize: '13px', cursor: 'pointer', letterSpacing: '2px',
          }}
          onClick={onClose}
        >
          关闭
        </button>
      </motion.div>
    </motion.div>
  );
}