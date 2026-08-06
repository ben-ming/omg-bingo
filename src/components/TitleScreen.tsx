// src/components/TitleScreen.tsx
//
// ============================================================
// 【标题画面组件】
// 游戏打开时看到的第一个界面。
// 负责：
//   - 显示游戏标题《秋日之交》
//   - 输入/记住玩家名字（新游戏时）
//   - 展示存档列表（读档 / 删档 / 重命名）
//   - 提供「迁移码」导入导出（跨设备转移存档）
//   - 入口进入「开发者」板块（内置两本教程）
//
// ⛔ 通常不需要改这个文件。
// ✅ 改游戏标题/副标题 → src/config.ts 的 GAME_CONFIG
// ✅ 改存档槽数量     → src/engine/SaveManager.ts 的 MAX_SLOTS
// ✅ 改教程内容       → 游戏内开发者板块（或本组件里的教程文案）
// ============================================================
import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { SaveData } from '../types/game';
import { SaveManager } from '../engine/SaveManager';

interface TitleScreenProps {
  onNewGame: (name: string) => void;
  onLoadGame: (slot: number) => void;
  slots: (SaveData | null)[];
  onOpenDeveloper: () => void; // 打开开发者板块
}

type Phase = 'main' | 'nameInput' | 'saveList' | 'slotAction' | 'exportCode' | 'importCode' | 'renaming';

const glass: React.CSSProperties = {
  background: 'rgba(255,255,255,0.35)',
  backdropFilter: 'blur(20px)',
  WebkitBackdropFilter: 'blur(20px)',
  border: '1px solid rgba(255,255,255,0.6)',
  borderRadius: '20px',
  boxShadow: '0 4px 24px rgba(0,0,0,0.08), inset 0 1px 0 rgba(255,255,255,0.8)',
};

const btnStyle: React.CSSProperties = {
  width: '100%', padding: '12px 24px',
  background: 'rgba(255,255,255,0.35)',
  backdropFilter: 'blur(20px)',
  WebkitBackdropFilter: 'blur(20px)',
  color: 'rgba(0,0,0,0.65)',
  border: '1px solid rgba(255,255,255,0.6)',
  borderRadius: '12px',
  fontSize: '14px', letterSpacing: '4px', cursor: 'pointer',
  boxShadow: '0 2px 12px rgba(0,0,0,0.06), inset 0 1px 0 rgba(255,255,255,0.9)',
};

const smallBtn: React.CSSProperties = {
  width: '100%', padding: '10px 20px',
  background: 'rgba(255,255,255,0.25)',
  backdropFilter: 'blur(20px)',
  WebkitBackdropFilter: 'blur(20px)',
  color: 'rgba(0,0,0,0.5)',
  border: '1px solid rgba(255,255,255,0.5)',
  borderRadius: '10px',
  fontSize: '13px', cursor: 'pointer', letterSpacing: '1px',
  boxShadow: '0 2px 8px rgba(0,0,0,0.05), inset 0 1px 0 rgba(255,255,255,0.8)',
};

const inputStyle: React.CSSProperties = {
  width: '100%', padding: '12px 16px',
  background: 'rgba(255,255,255,0.4)',
  backdropFilter: 'blur(20px)',
  WebkitBackdropFilter: 'blur(20px)',
  border: '1px solid rgba(255,255,255,0.6)',
  borderRadius: '12px',
  color: 'rgba(0,0,0,0.7)', fontSize: '15px',
  textAlign: 'center', outline: 'none',
};

const textareaStyle: React.CSSProperties = {
  width: '100%', height: '120px',
  background: 'rgba(255,255,255,0.3)',
  backdropFilter: 'blur(20px)',
  WebkitBackdropFilter: 'blur(20px)',
  border: '1px solid rgba(255,255,255,0.6)',
  borderRadius: '12px',
  color: 'rgba(0,0,0,0.7)', fontSize: '11px',
  padding: '10px', resize: 'none', outline: 'none',
  wordBreak: 'break-all', fontFamily: 'monospace',
};

export default function TitleScreen({ onNewGame, onLoadGame, slots, onOpenDeveloper }: TitleScreenProps) {
  const [phase, setPhase] = useState<Phase>('main');
  const [playerName, setPlayerName] = useState('');
  const [nameError, setNameError] = useState('');
  const [selectedSlot, setSelectedSlot] = useState<number | null>(null);
  const [exportCode, setExportCode] = useState('');
  const [importCode, setImportCode] = useState('');
  const [importError, setImportError] = useState('');
  const [importSuccess, setImportSuccess] = useState('');
  const [copyHint, setCopyHint] = useState('');
  const [deleteConfirm, setDeleteConfirm] = useState(false);
  const [renameValue, setRenameValue] = useState('');
  const [localSlots, setLocalSlots] = useState<(SaveData | null)[]>(slots);

  const refreshSlots = () => setLocalSlots(SaveManager.getAllSlots());

  const handleStartNewGame = () => {
    const name = playerName.trim();
    if (!name) { setNameError('请输入你的名字'); return; }
    if (name.length > 8) { setNameError('名字最多8个字'); return; }
    onNewGame(name);
  };

  const handleSlotClick = (index: number) => {
    setSelectedSlot(index);
    setDeleteConfirm(false);
    setPhase('slotAction');
  };

  const handleExport = () => {
    if (selectedSlot === null) return;
    const code = SaveManager.exportCode(selectedSlot);
    if (code) { setExportCode(code); setPhase('exportCode'); }
  };

  const handleDelete = () => {
    if (selectedSlot === null) return;
    if (!deleteConfirm) { setDeleteConfirm(true); return; }
    SaveManager.delete(selectedSlot);
    refreshSlots();
    setDeleteConfirm(false);
    setPhase('saveList');
  };

  const handleRename = () => {
    if (selectedSlot === null) return;
    const name = renameValue.trim();
    if (!name) return;
    SaveManager.rename(selectedSlot, name);
    refreshSlots();
    setPhase('slotAction');
  };

  const handleCopyCode = () => {
    navigator.clipboard.writeText(exportCode).then(() => {
      setCopyHint('已复制！');
      setTimeout(() => setCopyHint(''), 2000);
    });
  };

  const handleImport = () => {
    if (!importCode.trim()) { setImportError('请输入迁移码'); return; }
    const emptySlot = localSlots.findIndex(s => s === null);
    const targetSlot = emptySlot >= 0 ? emptySlot : 0;
    const ok = SaveManager.importToSlot(targetSlot, importCode.trim());
    if (ok) {
      setImportSuccess(`已导入到存档槽 ${targetSlot + 1}`);
      setImportError(''); setImportCode('');
      refreshSlots();
      setTimeout(() => { setImportSuccess(''); setPhase('saveList'); }, 1500);
    } else {
      setImportError('迁移码无效，请检查后重试');
    }
  };

  const currentSlotData = selectedSlot !== null ? localSlots[selectedSlot] : null;

  return (
    <div style={{
      width: '100%', height: '100%',
      display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
      background: 'linear-gradient(to bottom, #0391fd 0%, #3bb1ff 60%, #0391fd 100%)',
      position: 'relative', overflow: 'hidden',
    }}>
      <AnimatePresence mode="wait">

        {/* 主界面 */}
        {phase === 'main' && (
          <motion.div key="main"
            style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '24px', zIndex: 10 }}
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.2 }}
          >
            <div style={{ textAlign: 'center', marginBottom: '8px' }}>
              <h1 style={{ fontSize: 'clamp(32px, calc(9 * var(--cvw)), 48px)', fontWeight: 'bold', color: 'white', marginBottom: '8px', letterSpacing: '8px', textShadow: '0 2px 16px rgba(0,0,0,0.15)' }}>
                秋日之交
              </h1>
              <p style={{ color: 'rgba(255,255,255,0.75)', fontSize: '13px', letterSpacing: '6px' }}>
                Omg! Bingo!
              </p>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', width: 'min(220px, calc(80 * var(--cvw)))' }}>
              <motion.button style={btnStyle} onClick={() => setPhase('nameInput')}
                whileHover={{ scale: 1.03, background: 'rgba(255,255,255,0.55)' }} whileTap={{ scale: 0.97 }}>
                新  游  戏
              </motion.button>
              <motion.button style={btnStyle} onClick={() => { refreshSlots(); setPhase('saveList'); }}
                whileHover={{ scale: 1.03, background: 'rgba(255,255,255,0.55)' }} whileTap={{ scale: 0.97 }}>
                存  档  列  表
              </motion.button>
              <motion.button style={{ ...btnStyle, background: 'rgba(99,102,241,0.25)', color: 'rgba(255,255,255,0.95)', border: '1px solid rgba(255,255,255,0.45)' }}
                onClick={onOpenDeveloper}
                whileHover={{ scale: 1.03, background: 'rgba(99,102,241,0.45)' }} whileTap={{ scale: 0.97 }}>
                开  发  者
              </motion.button>
            </div>
          </motion.div>
        )}

        {/* 输入名字 */}
        {phase === 'nameInput' && (
          <motion.div key="nameInput"
            style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '20px', zIndex: 10, width: 'min(280px, calc(88 * var(--cvw)))' }}
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.2 }}
          >
            <h2 style={{ color: 'white', fontSize: '20px', fontWeight: 'bold', textShadow: '0 1px 8px rgba(0,0,0,0.15)' }}>
              你叫什么名字？
            </h2>
            <input type="text" value={playerName}
              onChange={(e) => { setPlayerName(e.target.value); setNameError(''); }}
              onKeyDown={(e) => e.key === 'Enter' && handleStartNewGame()}
              placeholder="输入你的名字" maxLength={8} autoFocus aria-label="输入玩家名字"
              style={inputStyle}
            />
            {nameError && <p style={{ color: '#7f1d1d', fontSize: '13px' }}>{nameError}</p>}
            <div style={{ display: 'flex', gap: '12px', width: '100%' }}>
              <motion.button style={btnStyle} onClick={() => setPhase('main')}
                whileHover={{ scale: 1.02, background: 'rgba(255,255,255,0.55)' }} whileTap={{ scale: 0.97 }}>
                返回
              </motion.button>
              <motion.button style={{ ...btnStyle, background: 'rgba(99,102,241,0.3)', letterSpacing: '2px' }}
                onClick={handleStartNewGame}
                whileHover={{ scale: 1.02, background: 'rgba(99,102,241,0.5)' }} whileTap={{ scale: 0.97 }}>
                开始
              </motion.button>
            </div>
          </motion.div>
        )}

        {/* 存档列表 */}
        {phase === 'saveList' && (
          <motion.div key="saveList"
            style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '14px', zIndex: 10, width: 'min(340px, calc(92 * var(--cvw)))' }}
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.2 }}
          >
            <h2 style={{ color: 'white', fontSize: '20px', fontWeight: 'bold', letterSpacing: '2px', textShadow: '0 1px 8px rgba(0,0,0,0.15)' }}>
              存档列表
            </h2>
            <div style={{
              ...glass, width: '100%', padding: '12px',
              maxHeight: '380px', overflowY: 'auto',
              scrollbarWidth: 'thin',
              scrollbarColor: 'rgba(0,0,0,0.15) transparent',
            }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {localSlots.map((slot, index) => (
                  <motion.button key={index}
                    style={{
                      width: '100%', padding: '12px 14px', textAlign: 'left',
                      background: slot ? 'rgba(255,255,255,0.45)' : 'rgba(255,255,255,0.15)',
                      backdropFilter: 'blur(8px)', WebkitBackdropFilter: 'blur(8px)',
                      border: '1px solid rgba(255,255,255,0.6)',
                      borderRadius: '12px',
                      color: slot ? 'rgba(0,0,0,0.7)' : 'rgba(0,0,0,0.3)',
                      cursor: slot ? 'pointer' : 'default',
                      boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.8)',
                    }}
                    onClick={() => slot && handleSlotClick(index)}
                    whileHover={slot ? { background: 'rgba(255,255,255,0.65)', scale: 1.01 } : {}}
                    whileTap={slot ? { scale: 0.99 } : {}}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div>
                        <div style={{ fontSize: '13px' }}>{slot?.customName ?? `存档槽 ${index + 1}`}</div>
                        {slot?.customName && (
                          <div style={{ fontSize: '10px', color: 'rgba(0,0,0,0.3)', marginTop: '1px' }}>槽位 {index + 1}</div>
                        )}
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        {slot ? (
                          <>
                            <div style={{ fontSize: '11px', color: 'rgba(0,0,0,0.5)' }}>{slot.dayLabel}</div>
                            <div style={{ fontSize: '10px', color: 'rgba(0,0,0,0.3)', marginTop: '1px' }}>{slot.savedAt}</div>
                          </>
                        ) : (
                          <span style={{ fontSize: '11px' }}>空</span>
                        )}
                      </div>
                    </div>
                  </motion.button>
                ))}
              </div>
            </div>
            <motion.button style={smallBtn}
              onClick={() => { setImportCode(''); setImportError(''); setImportSuccess(''); setPhase('importCode'); }}
              whileHover={{ background: 'rgba(255,255,255,0.5)' }}>
              通过迁移码导入
            </motion.button>
            <motion.button style={{ ...smallBtn, opacity: 0.7 }} onClick={() => setPhase('main')}
              whileHover={{ background: 'rgba(255,255,255,0.4)' }}>
              返回
            </motion.button>
          </motion.div>
        )}

        {/* 存档操作 */}
        {phase === 'slotAction' && selectedSlot !== null && currentSlotData && (
          <motion.div key="slotAction"
            style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px', zIndex: 10, width: 'min(300px, calc(92 * var(--cvw)))' }}
            initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.2 }}
          >
            <div style={{ ...glass, width: '100%', padding: '16px 20px', textAlign: 'center' }}>
              <p style={{ color: 'rgba(0,0,0,0.35)', fontSize: '11px', marginBottom: '4px' }}>槽位 {selectedSlot + 1}</p>
              <p style={{ color: 'rgba(0,0,0,0.75)', fontSize: '15px', fontWeight: 'bold', marginBottom: '4px' }}>
                {currentSlotData.customName ?? `存档槽 ${selectedSlot + 1}`}
              </p>
              <p style={{ color: 'rgba(0,0,0,0.5)', fontSize: '12px' }}>{currentSlotData.dayLabel}</p>
              <p style={{ color: 'rgba(0,0,0,0.3)', fontSize: '10px', marginTop: '2px' }}>{currentSlotData.savedAt}</p>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', width: '100%' }}>
              <motion.button style={{ ...btnStyle, background: 'rgba(99,102,241,0.25)', letterSpacing: '3px' }}
                onClick={() => onLoadGame(selectedSlot)}
                whileHover={{ scale: 1.02, background: 'rgba(99,102,241,0.45)' }} whileTap={{ scale: 0.98 }}>
                读取存档
              </motion.button>
              <motion.button style={{ ...btnStyle, letterSpacing: '3px' }}
                onClick={() => { setRenameValue(currentSlotData.customName ?? ''); setPhase('renaming'); }}
                whileHover={{ scale: 1.02, background: 'rgba(255,255,255,0.55)' }} whileTap={{ scale: 0.98 }}>
                重命名
              </motion.button>
              <motion.button style={{ ...btnStyle, letterSpacing: '3px' }}
                onClick={handleExport}
                whileHover={{ scale: 1.02, background: 'rgba(255,255,255,0.55)' }} whileTap={{ scale: 0.98 }}>
                存档迁移
              </motion.button>
              <motion.button
                style={{
                  ...btnStyle, letterSpacing: '3px',
                  background: deleteConfirm ? 'rgba(239,68,68,0.25)' : 'rgba(255,255,255,0.2)',
                  border: deleteConfirm ? '1px solid rgba(239,68,68,0.4)' : '1px solid rgba(255,255,255,0.6)',
                  color: deleteConfirm ? 'rgba(180,0,0,0.7)' : 'rgba(0,0,0,0.5)',
                }}
                onClick={handleDelete}
                whileHover={{ scale: 1.02, background: deleteConfirm ? 'rgba(239,68,68,0.4)' : 'rgba(239,68,68,0.15)' }}
                whileTap={{ scale: 0.98 }}>
                {deleteConfirm ? '确认删除' : '删除存档'}
              </motion.button>
              {deleteConfirm && (
                <p style={{ color: 'rgba(0,0,0,0.4)', fontSize: '11px', textAlign: 'center', margin: 0 }}>
                  再点一次确认，此操作不可撤销
                </p>
              )}
            </div>
            <motion.button style={{ ...smallBtn, opacity: 0.7 }}
              onClick={() => { setDeleteConfirm(false); setPhase('saveList'); }}
              whileHover={{ background: 'rgba(255,255,255,0.4)' }}>
              返回
            </motion.button>
          </motion.div>
        )}

        {/* 重命名 */}
        {phase === 'renaming' && selectedSlot !== null && (
          <motion.div key="renaming"
            style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '16px', zIndex: 10, width: 'min(280px, calc(88 * var(--cvw)))' }}
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.2 }}
          >
            <h2 style={{ color: 'white', fontSize: '18px', fontWeight: 'bold', textShadow: '0 1px 8px rgba(0,0,0,0.15)' }}>
              重命名存档
            </h2>
            <input type="text" value={renameValue}
              onChange={(e) => setRenameValue(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleRename()}
              placeholder="输入存档名称" maxLength={16} autoFocus
              style={inputStyle}
            />
            <div style={{ display: 'flex', gap: '12px', width: '100%' }}>
              <motion.button style={btnStyle} onClick={() => setPhase('slotAction')}
                whileHover={{ scale: 1.02, background: 'rgba(255,255,255,0.55)' }} whileTap={{ scale: 0.97 }}>
                取消
              </motion.button>
              <motion.button style={{ ...btnStyle, background: 'rgba(99,102,241,0.3)', letterSpacing: '2px' }}
                onClick={handleRename}
                whileHover={{ scale: 1.02, background: 'rgba(99,102,241,0.5)' }} whileTap={{ scale: 0.97 }}>
                确认
              </motion.button>
            </div>
          </motion.div>
        )}

        {/* 迁移码展示 */}
        {phase === 'exportCode' && (
          <motion.div key="exportCode"
            style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '16px', zIndex: 10, width: 'min(320px, calc(92 * var(--cvw)))' }}
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.2 }}
          >
            <h2 style={{ color: 'white', fontSize: '18px', fontWeight: 'bold', textShadow: '0 1px 8px rgba(0,0,0,0.15)' }}>
              存档迁移码
            </h2>
            <p style={{ color: 'rgba(255,255,255,0.8)', fontSize: '12px', textAlign: 'center' }}>
              复制下方代码，在其他设备的「通过迁移码导入」中粘贴即可
            </p>
            <textarea readOnly value={exportCode} style={textareaStyle}
              onClick={(e) => (e.target as HTMLTextAreaElement).select()} />
            <motion.button style={{ ...btnStyle, background: 'rgba(99,102,241,0.3)', letterSpacing: '3px' }}
              onClick={handleCopyCode}
              whileHover={{ scale: 1.02, background: 'rgba(99,102,241,0.5)' }} whileTap={{ scale: 0.98 }}>
              {copyHint || '复制代码'}
            </motion.button>
            <motion.button style={{ ...smallBtn, opacity: 0.7 }} onClick={() => setPhase('slotAction')}
              whileHover={{ background: 'rgba(255,255,255,0.4)' }}>
              返回
            </motion.button>
          </motion.div>
        )}

        {/* 迁移码导入 */}
        {phase === 'importCode' && (
          <motion.div key="importCode"
            style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '16px', zIndex: 10, width: 'min(320px, calc(92 * var(--cvw)))' }}
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.2 }}
          >
            <h2 style={{ color: 'white', fontSize: '18px', fontWeight: 'bold', textShadow: '0 1px 8px rgba(0,0,0,0.15)' }}>
              通过迁移码导入
            </h2>
            <p style={{ color: 'rgba(255,255,255,0.8)', fontSize: '12px', textAlign: 'center' }}>
              粘贴迁移码，将自动写入第一个空槽（无空槽则覆盖槽位1）
            </p>
            <textarea value={importCode}
              onChange={(e) => { setImportCode(e.target.value); setImportError(''); }}
              placeholder="在此粘贴迁移码"
              style={{ ...textareaStyle, border: `1px solid ${importError ? 'rgba(239,68,68,0.5)' : 'rgba(255,255,255,0.6)'}` }}
            />
            {importError && <p style={{ color: '#7f1d1d', fontSize: '12px' }}>{importError}</p>}
            {importSuccess && <p style={{ color: '#14532d', fontSize: '12px' }}>{importSuccess}</p>}
            <motion.button style={{ ...btnStyle, background: 'rgba(99,102,241,0.3)', letterSpacing: '3px' }}
              onClick={handleImport}
              whileHover={{ scale: 1.02, background: 'rgba(99,102,241,0.5)' }} whileTap={{ scale: 0.98 }}>
              确认导入
            </motion.button>
            <motion.button style={{ ...smallBtn, opacity: 0.7 }} onClick={() => setPhase('saveList')}
              whileHover={{ background: 'rgba(255,255,255,0.4)' }}>
              返回
            </motion.button>
          </motion.div>
        )}

      </AnimatePresence>
    </div>
  );
}