// src/components/minigames/MultiTrackRhythmGame.tsx
//
// ============================================================
// 【多轨音游】小游戏本体（4 轨下落式 · 类 Phigros / 节奏大师）
//
// 玩法：
//   - 4 条竖直轨道（D / F / J / K；触屏直接点下方轨道区域）
//   - 音符从屏幕顶部一路下落，到【判定线】（约 78% 高度）时按键
//   - 【点按音符】：
//       ✅ 贴线 ±100px 内按中 → 完美 +2 分（青色扩散环 + 判定线闪光 + 清脆打击音）
//       ✅ 离线 ±175px 内按中 → 良   +1 分（淡青小环 + 闪光）
//       ⚠️ 判定窗口内没有音符就按（太早按）→ 直接 MISS（扣分，不消耗音符）
//       ⚠️ 音符落过判定线没按 → MISS
//       💫 命中后音符【不消失】→ 继续下坠并淡出（仿 Phigros 判定后音符穿过判定线）
//   - 【长按音符】（约 18% 概率出现，长度随机 0.4~1.6 秒）：【头部】到判定线时按住不放
//       （提前一点点在宽容范围内允许），一直按到【尾部】到判定线 → +2 分；
//       中途松手 / 没按住 = MISS
//   - 分数最低 0：扣分不会把分数扣成负数；积分 ≥ targetScore → 本轮达标
//   - 音符按节拍生成（约每 0.7 秒一个），随机落向 4 轨、
//     尽量不与上一枚同轨（避免连续同轨难按），偶尔出长按
//   - 打击音效仿 Phigros：短促清脆"嗒"，MISS 无打击音
//
// 暂停：顶栏 ⏸ 或按 P / Esc（音符冻结、音乐暂停）
// 教学：进入后【始终】先显示【操作说明】教程卡，点「开始训练」才开玩
//       （也可「跳过小游戏」结束本轮）；⭐ 弹出后 1 秒内防误触
//       （按钮灰显，Enter/空格 忽略，避免刚弹出就被不小心关掉）
// 音乐：🔊/🔇 可静音；BGM 为 Web Audio 现场合成钢琴（无需素材文件），
//       约 120BPM 与音符节拍对齐，听着节拍就能踩点
// ⭐ 达标后不自动跳转：通知外层（App）把聊天框变成「▶ 点击继续」，
//   玩家点击聊天框后才进入下一场（剧本 UI 全程保留）。
//
// 💾 存档/读档：实时进度（分数/音符列表/生成游标/完成态）通过 onProgress
//   写回 gameState.minigame.data（JSON 字符串），存档会带上；
//   读档后回到小游戏继续，不会跳过。读档恢复后同样【先显示教程】再开玩
//   （达标态除外，直接显示达标弹窗）。
//
// 交互：
//   电脑：D / F / J / K = 四条轨道（按住=长按），P / Esc = 暂停
//   触屏：点按下方对应轨道区域（按住=长按）
// ============================================================

import { useEffect, useRef, useState, useCallback, memo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { createPortal } from 'react-dom';
import type { MinigameDef, MinigameRuntime } from '../../types/game';
import { PianoPlayer } from './pianoPlayer';

interface MultiTrackRhythmGameProps {
  def: MinigameDef;
  targetScore: number; // 目标积分，达标即结束本轮（剧本调用行传入）
  penalty: number;     // 没按中扣的分（剧本调用行传入，0=不扣分）
  speed: number;       // 音符下落速度 px/秒（剧本调用行传入）
  nextScene: string;   // 达标后跳回剧本的场景（调用行优先，谱面兑底）
  onCompleted: (nextScene: string) => void; // 达标通知（不自动跳转，等玩家点聊天框）
  initialProgress?: MinigameRuntime | null; // 读档恢复：上次的实时进度
  onProgress?: (progress: Partial<MinigameRuntime>) => void; // 进度回写（存档用）
}

// 音符尺寸（px）
const TAP_W = 72;           // ⭐ 点按音符宽（px）——矮方形（宽 > 高）
const TAP_H = 34;           // ⭐ 点按音符高（px）——矮方形
const HOLD_W = 62;          // ⭐ 长按音符宽（px）——高方形（窄而高），高度=按住时长行程
const HOLD_MIN_SEC = 0.4;   // ⭐ 长按音符最短长度（秒，随机）
const HOLD_MAX_SEC = 1.6;   // ⭐ 长按音符最长长度（秒，随机）
const SPEED_FACTOR = 1.15;  // ⭐ 下落速度整体加快（约 1.15 倍，更带感）

// 轨道布局：⭐ 轨道与音符一样大（单轨宽 = 点按音符宽 TAP_W = 72px），4 轨紧凑居中
const LANES = 4;
const KEY_LABELS = ['D', 'F', 'J', 'K'];
const CANVAS_W_PX = 1280;   // 16:9 画布逻辑宽（固定，见 index.css：1% = 12.8px）
const TRACK_W_PX = TAP_W;   // 单轨宽 = 音符宽（轨道与音符同宽）
const TRACK_GAP_PX = 30;    // 相邻轨道间距（px）
const TRACK_BLOCK_W_PX = LANES * TRACK_W_PX + (LANES - 1) * TRACK_GAP_PX; // 整组宽（px）
// 轨道 i 中心（%）：整组水平居中（组宽 ≈ 30%，比之前 68% 小很多）
const laneCenterPct = (i: number) =>
  50 - (TRACK_BLOCK_W_PX / 2 / CANVAS_W_PX) * 100
  + ((i * (TRACK_W_PX + TRACK_GAP_PX) + TRACK_W_PX / 2) / CANVAS_W_PX) * 100;

// 判定参数
const JUDGE_PCT = 0.78;     // 判定线高度比例（打音游时聊天框隐藏，底部空间释放）
const PERFECT_ZONE = 100;   // ⭐ 完美窗口（px）→ +2（大幅放宽，贴线 ±100px 都算完美）
const GOOD_ZONE = 175;      // ⭐ 良窗口（px）→ +1（大幅放宽，±175px 内都算良）
const HOLD_EARLY_GRACE = 90;// ⭐ 长按宽容提前量（px）：头部还差一大截到线就按住 → 允许
const SPAWN_GAP = 0.7;      // 音符生成间隔（秒）≈85BPM 一拍一个（更稀疏、更简单）
const HOLD_CHANCE = 0.18;   // 长按音符概率（更低）

// 音符
interface MTNote {
  id: number;
  lane: number;        // 0-3
  type: 'tap' | 'hold';
  y: number;           // 头部 y（px，相对容器）
  len: number;         // 长按长度（px），点按=0
  holdHeld: boolean;   // 长按：是否正在正确按住
  hit: boolean;        // 💫 已命中：不删除，继续下坠并淡出（仿 Phigros 判定后穿过判定线）
  missed: boolean;     // 💫 已 MISS：同样下坠淡出
}

// 液态玻璃卡片（与 DialogBox / TitleScreen / 蹲起音游同款设计语言）
const glassCard: React.CSSProperties = {
  display: 'flex', alignItems: 'center',
  padding: '8px 20px',
  background: 'linear-gradient(135deg, rgba(255,255,255,0.28), rgba(255,255,255,0.10))',
  backdropFilter: 'blur(28px) saturate(1.7)',
  WebkitBackdropFilter: 'blur(28px) saturate(1.7)',
  border: '1px solid rgba(255,255,255,0.42)',
  borderRadius: '14px',
  boxShadow: '0 4px 20px rgba(0,0,0,0.12), inset 0 1px 0 rgba(255,255,255,0.65), inset 0 -6px 14px rgba(255,255,255,0.10)',
  color: 'rgba(255,255,255,0.96)',
  fontSize: 'clamp(13px, calc(2 * var(--cvw)), 15px)',
  fontWeight: 'bold',
};

const chipStyle: React.CSSProperties = {
  display: 'inline-block', padding: '3px 12px', borderRadius: '12px',
  background: 'rgba(255,255,255,0.28)',
  backdropFilter: 'blur(16px)',
  WebkitBackdropFilter: 'blur(16px)',
  border: '1px solid rgba(255,255,255,0.5)',
  color: 'rgba(255,255,255,0.95)',
  fontSize: 'clamp(11px, calc(1.7 * var(--cvw)), 13px)', fontWeight: 'bold',
  boxShadow: '0 2px 10px rgba(0,0,0,0.12), inset 0 1px 0 rgba(255,255,255,0.5)',
};

// 长按音符的“按住/未按住”视觉（⚡ 由 rAF 直写 DOM，避免每帧 React 重渲染）
const holdStyle = (held: boolean) => ({
  background: held
    ? 'linear-gradient(180deg, rgba(129,212,116,0.55), rgba(76,175,125,0.85))'
    : 'linear-gradient(180deg, rgba(255,255,255,0.16), rgba(255,255,255,0.05))',
  border: held ? '2px solid rgba(178,255,178,0.95)' : '1.5px solid rgba(255,255,255,0.4)',
  boxShadow: held
    ? '0 4px 18px rgba(0,0,0,0.18), 0 0 26px rgba(102,187,106,0.7), inset 0 2px 6px rgba(255,255,255,0.35)'
    : '0 3px 14px rgba(0,0,0,0.12), 0 0 16px rgba(79,195,247,0.2), inset 0 1px 4px rgba(255,255,255,0.28)',
});

interface FloatItem { id: number; text: string; color: string; x: number; y: number }
interface BurstItem { id: number; x: number; y: number; kind: 'perfect' | 'good' | 'miss'; lineY?: number; particles: { dx: number; dy: number }[] }

// 小游戏设置（教程卡内 ⚙ 调整，localStorage 记忆）
interface MiniSettings { sfx: boolean; vibe: boolean }
const DEFAULT_SETTINGS: MiniSettings = { sfx: true, vibe: true };
const SETTINGS_KEY = 'omg-bingo-minigame-settings';

function RuleRow({ icon, color, children }: { icon: string; color: string; children: React.ReactNode }) {
  return (
    <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
      <span style={{
        flexShrink: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
        width: '26px', height: '26px', borderRadius: '50%', background: color, color: '#fff',
        fontWeight: 'bold', fontSize: '15px', boxShadow: '0 2px 8px rgba(0,0,0,0.2)',
      }}>
        {icon}
      </span>
      <span>{children}</span>
    </div>
  );
}

function Toggle({ label, on, onClick }: { label: string; on: boolean; onClick: () => void }) {
  return (
    <button
      onClick={(e) => { e.stopPropagation(); onClick(); }}
      style={{
        display: 'inline-flex', alignItems: 'center', gap: '7px', cursor: 'pointer',
        padding: '6px 14px', borderRadius: '12px',
        border: '1px solid rgba(255,255,255,0.55)',
        background: on ? 'rgba(255,255,255,0.5)' : 'rgba(255,255,255,0.16)',
        color: on ? '#1a3a6b' : 'rgba(255,255,255,0.7)',
        fontWeight: 'bold', fontSize: 'clamp(13px, calc(2 * var(--cvw)), 15px)',
        boxShadow: '0 2px 8px rgba(0,0,0,0.12), inset 0 1px 0 rgba(255,255,255,0.6)',
      }}
    >
      <span style={{
        width: '18px', height: '18px', borderRadius: '50%', display: 'inline-flex',
        alignItems: 'center', justifyContent: 'center', fontSize: '11px', color: '#fff',
        background: on ? '#4CAF7D' : 'rgba(255,255,255,0.3)',
      }}>
        {on ? '✓' : '✕'}
      </span>
      {label}
    </button>
  );
}

// ⚡ 单个音符：React.memo 隔离——音符对象引用不变时跳过重渲染。
//    位置 & 长按高亮由 rAF 直写 DOM，React 只负责挂载/卸载（生成/命中/落空）。
const Note = memo(function Note({ n, registerEl }: { n: MTNote; registerEl: (id: number, el: HTMLDivElement | null) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    registerEl(n.id, el); // ⚡ 注册进父级 noteElsRef，rAF 才能直写位置（修复音符不动）
    if (n.type === 'hold') {
      const hs = holdStyle(n.holdHeld);
      el.style.background = hs.background;
      el.style.border = hs.border;
      el.style.boxShadow = hs.boxShadow;
    }
    return () => registerEl(n.id, null); // 卸载时注销
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [n, registerEl]);
  return (
    <div
      ref={ref}
      style={{
        position: 'absolute',
        left: `${laneCenterPct(n.lane)}%`,
        top: 0,
        width: n.type === 'hold' ? HOLD_W : TAP_W, // ⭐ 方形：tap=矮方形；hold=高方形
        height: n.type === 'hold' ? Math.max(TAP_H, n.len) : TAP_H,
        transform: `translate(-50%, ${n.y}px)`,
        zIndex: 4, pointerEvents: 'none',
        borderRadius: '8px', // ⭐ 方形（小圆角）：tap=矮方形；hold=高方形
        background: n.type === 'hold'
          ? 'linear-gradient(180deg, rgba(255,255,255,0.16), rgba(255,255,255,0.05))'
          : 'linear-gradient(135deg, rgba(255,255,255,0.8), rgba(255,255,255,0.42))',
        border: n.type === 'hold' ? '1.5px solid rgba(255,255,255,0.4)' : '1.5px solid rgba(255,255,255,0.85)',
        boxShadow: n.type === 'hold'
          ? '0 3px 14px rgba(0,0,0,0.12), 0 0 16px rgba(79,195,247,0.2), inset 0 1px 4px rgba(255,255,255,0.28)'
          : '0 4px 14px rgba(0,0,0,0.15), inset 0 2px 5px rgba(255,255,255,0.9)',
      }}
    />
  );
});

export default function MultiTrackRhythmGame({
  def, targetScore, penalty, speed, nextScene, onCompleted, initialProgress, onProgress,
}: MultiTrackRhythmGameProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  // 回调用 ref 保存，主循环（只初始化一次）里永远调用最新的
  const onCompletedRef = useRef(onCompleted);
  useEffect(() => { onCompletedRef.current = onCompleted; }, [onCompleted]);
  const onProgressRef = useRef(onProgress);
  useEffect(() => { onProgressRef.current = onProgress; }, [onProgress]);

  // 可变游戏状态：rAF 循环里直接读写，避免闭包读到旧值
  const stateRef = useRef({
    started: false,          // 是否真正开始过
    score: 0,
    combo: 0,
    maxCombo: 0,
    finished: false,         // 达标后置 true：音符停止，只等玩家点聊天框
    completed: false,        // 达标通知是否已发出（防重复）
    skipped: false,          // 跳过小游戏（达标弹窗文案区分用）
    elapsed: 0,              // 游戏已进行时间（秒）
    spawnAccum: 0,           // 生成计时器
    noteId: 0,
    lastLane: -1,            // 上一枚音符所在轨（尽量错开）
    notes: [] as MTNote[],   // 当前活跃音符
  });

  // 几何引用（measure 时更新）
  const lineYRef = useRef(0);
  const laneCenterPxRef = useRef<number[]>([0, 0, 0, 0]);
  const containerHRef = useRef(0); // 💫 容器高度：已判定音符下坠淡出后移除的阈值

  const rafRef = useRef(0);
  const pianoRef = useRef<PianoPlayer | null>(null);
  const startedRef = useRef(false);
  const tutorialRef = useRef(true);
  const tutorialLockedRef = useRef(true); // 🔒 教程卡弹出后 1 秒防误触
  const initializedRef = useRef(false);
  const pausedRef = useRef(false);
  const pianoStartedRef = useRef(false);
  const laneHeldRef = useRef<boolean[]>([false, false, false, false]); // 每轨是否被按住
  // ⚡ 性能：音符 DOM 元素表 + 长按高亮已渲染状态（位置/高亮由 rAF 直写，React 不参与）
  const noteElsRef = useRef(new Map<number, HTMLDivElement>());
  const holdShownRef = useRef(new Map<number, boolean>());
  // ⚡ 音符 DOM 注册回调：Note 挂载时登记、卸载时注销（供 rAF 直写位置）
  const registerNoteEl = useCallback((id: number, el: HTMLDivElement | null) => {
    if (el) noteElsRef.current.set(id, el);
    else noteElsRef.current.delete(id);
  }, []);

  // ⭐ 教程卡 portal 目标：16:9 画布（.landscape-canvas），随画布一起 scale 缩放
  const [canvasRoot, setCanvasRoot] = useState<HTMLElement | null>(null);
  useEffect(() => {
    setCanvasRoot(document.querySelector('.landscape-canvas'));
  }, []);

  // 🔒 教程卡防误触：弹出后 1 秒内锁定，禁止 Enter/空格/点按钮直接关掉
  useEffect(() => {
    const t = setTimeout(() => {
      tutorialLockedRef.current = false;
      setTutorialLocked(false);
    }, 1000);
    return () => clearTimeout(t);
  }, []);

  // 渲染用 state
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [finished, setFinished] = useState(false);
  const [skipped, setSkipped] = useState(false);
  const [tutorial, setTutorial] = useState(true);
  const [tutorialLocked, setTutorialLocked] = useState(true);
  const [started, setStarted] = useState(false);
  const [muted, setMuted] = useState(false);
  const [paused, setPaused] = useState(false);
  const [renderNotes, setRenderNotes] = useState<MTNote[]>([]);
  const [floats, setFloats] = useState<FloatItem[]>([]);
  const [bursts, setBursts] = useState<BurstItem[]>([]);
  const floatIdRef = useRef(0);
  const burstIdRef = useRef(0);

  // ⚙ 小游戏设置（打击音效 / 振动反馈），localStorage 记忆
  const [settings, setSettings] = useState<MiniSettings>(() => {
    try {
      const raw = localStorage.getItem(SETTINGS_KEY);
      if (raw) return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) as Partial<MiniSettings> };
    } catch { /* 忽略损坏数据 */ }
    return DEFAULT_SETTINGS;
  });
  const settingsRef = useRef(settings);
  useEffect(() => { settingsRef.current = settings; }, [settings]);

  const toggleSetting = useCallback((key: keyof MiniSettings) => {
    setSettings((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      settingsRef.current = next;
      try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(next)); } catch { /* ignore */ }
      return next;
    });
  }, []);

  // 判定浮字（+2 / +1 / MISS）
  const addFloat = useCallback((text: string, color: string, lane: number, y: number) => {
    const id = ++floatIdRef.current;
    setFloats((list) => [...list, { id, text, color, x: laneCenterPxRef.current[lane], y }]);
    setTimeout(() => setFloats((list) => list.filter((f) => f.id !== id)), 900);
  }, []);

  // 打击特效：完美=青色扩散环+星屑；良=淡青小环；MISS=弱化淡红✗（无打击音）
  const addBurst = useCallback((lane: number, y: number, kind: 'perfect' | 'good' | 'miss', lineY?: number) => {
    const id = ++burstIdRef.current;
    const particles = Array.from({ length: kind === 'perfect' ? 6 : kind === 'good' ? 3 : 0 }, () => ({
      dx: (Math.random() * 2 - 1) * 62,
      dy: (Math.random() * 2 - 1) * 62 - 10,
    }));
    setBursts((list) => [...list, { id, x: laneCenterPxRef.current[lane], y, kind, lineY, particles }]);
    setTimeout(() => setBursts((list) => list.filter((b) => b.id !== id)), 600);
  }, []);

  // 设备振动
  const vibrate = useCallback((pattern: number | number[]) => {
    try {
      if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        navigator.vibrate(pattern);
      }
    } catch { /* 不支持就忽略 */ }
  }, []);

  // 把当前进度回写（存档时 gameState.minigame.data 会带上）
  const pushProgress = useCallback(() => {
    const s = stateRef.current;
    onProgressRef.current?.({
      started: s.started,
      score: s.score,
      finished: s.finished,
      completed: s.completed,
      data: JSON.stringify({
        elapsed: s.elapsed,
        spawnAccum: s.spawnAccum,
        noteId: s.noteId,
        lastLane: s.lastLane,
        maxCombo: s.maxCombo,
        notes: s.notes.map((n) => ({ ...n })),
      }),
    });
  }, []);

  // ⚠️ MISS：重置连击、扣分（最低 0），弱化特效 + 可选振动
  const doMiss = useCallback((lane: number, y: number) => {
    const s = stateRef.current;
    s.combo = 0;
    setCombo(0);
    addBurst(lane, y, 'miss', lineYRef.current);
    if (settingsRef.current.vibe) vibrate([25, 40, 25]);
    if (penalty > 0) {
      if (s.score > 0) {
        s.score = Math.max(0, s.score - penalty);
        addFloat(s.score === 0 ? '-0（到 0）' : `-${penalty}`, '#E57373', lane, y);
        setScore(s.score);
      } else {
        addFloat('MISS（已到 0）', '#E57373', lane, y);
      }
    } else {
      addFloat('MISS', '#E57373', lane, y);
    }
    pushProgress();
  }, [penalty, addFloat, addBurst, vibrate, pushProgress]);

  // ✅ 命中公共：加分、连击、特效、音效、振动
  const addHit = useCallback((lane: number, y: number, points: number, kind: 'perfect' | 'good') => {
    const s = stateRef.current;
    s.score += points;
    s.combo += 1;
    if (s.combo > s.maxCombo) s.maxCombo = s.combo;
    setScore(s.score);
    setCombo(s.combo);
    setMaxCombo(s.maxCombo);
    addFloat(kind === 'perfect' ? '+2' : '+1', kind === 'perfect' ? '#4FC3F7' : '#9CCC65', lane, y);
    addBurst(lane, y, kind, lineYRef.current);
    if (settingsRef.current.sfx) pianoRef.current?.hitSound();
    if (settingsRef.current.vibe) vibrate(s.combo >= 8 ? [10, 25, 10] : [8]);
    pushProgress();
  }, [addFloat, addBurst, pushProgress, vibrate]);

  // 生成一枚音符：随机选轨（避开上一轨与顶部拥挤的轨），偶尔长按
  const spawnNote = useCallback(() => {
    const s = stateRef.current;
    const busy = new Set(
      s.notes.filter((n) => n.y < 160 && n.y > -20).map((n) => n.lane)
    );
    let lane = s.lastLane < 0 ? Math.floor(Math.random() * LANES) : s.lastLane;
    for (let i = 0; i < LANES; i++) {
      lane = (lane + 1) % LANES;
      if (!busy.has(lane)) break;
    }
    s.lastLane = lane;
    const isHold = Math.random() < HOLD_CHANCE;
    // ⭐ 长按长度【随机】：0.4~1.6 秒的行程（随减速匹配），不再固定半秒
    const holdSec = HOLD_MIN_SEC + Math.random() * (HOLD_MAX_SEC - HOLD_MIN_SEC);
    const len = isHold ? Math.max(48, Math.round((speed || 420) * SPEED_FACTOR * holdSec)) : 0;
    s.notes.push({ id: ++s.noteId, lane, type: isHold ? 'hold' : 'tap', y: -40, len, holdHeld: false, hit: false, missed: false });
  }, [speed]);

  // 尝试按中一轨：D/F/J/K 或触屏轨道
  const pressLane = useCallback((lane: number) => {
    const s = stateRef.current;
    if (s.finished || !startedRef.current || pausedRef.current || tutorialRef.current) return;
    laneHeldRef.current[lane] = true; // 先记录按住（长按用）
    ensureMusicRef.current();
    const line = lineYRef.current;

    // 找这一轨里最接近判定线的点按音符（窗口内）
    let best: MTNote | null = null;
    let bestDist = Infinity;
    for (const n of s.notes) {
      if (n.lane !== lane || n.type !== 'tap' || n.hit || n.missed) continue;
      const dist = Math.abs(n.y - line);
      if (dist <= GOOD_ZONE && dist < bestDist) { best = n; bestDist = dist; }
    }

    // 这一轨是否有长按音符的头部即将到线（宽容提前范围内）→ 由主循环接管开始长按
    const upcomingHold = s.notes.some(
      (n) => n.lane === lane && n.type === 'hold' && !n.hit && !n.missed && n.y >= line - HOLD_EARLY_GRACE - 20 && n.y <= line + 10
    );

    if (best) {
      if (bestDist <= PERFECT_ZONE) {
        addHit(lane, best.y, 2, 'perfect');
      } else {
        addHit(lane, best.y, 1, 'good');
      }
      best.hit = true; // 💫 命中后【不删除】：继续下坠 + 淡出（仿 Phigros 判定后音符穿过判定线）
      pushProgress();
    } else if (!upcomingHold) {
      doMiss(lane, line); // 窗口内没有可按的音符（太早/空按）→ MISS
    }
  }, [addHit, doMiss, pushProgress]);

  const releaseLane = useCallback((lane: number) => {
    laneHeldRef.current[lane] = false;
  }, []);

  // 惰性启动钢琴：首次按键 / 开始训练时解锁音频
  // ⭐ 约 120BPM 与音符节拍（每 0.5 秒一个）对齐
  const ensureMusic = useCallback(() => {
    if (pianoStartedRef.current) return;
    pianoStartedRef.current = true;
    pianoRef.current = pianoRef.current ?? new PianoPlayer();
    pianoRef.current.start(120);
  }, []);
  const ensureMusicRef = useRef(ensureMusic);
  useEffect(() => { ensureMusicRef.current = ensureMusic; }, [ensureMusic]);

  // 开始训练：关教程、解锁音频、启动 BGM
  const startGame = useCallback(() => {
    if (tutorialLockedRef.current) return; // 🔒 弹出后 1 秒内防误触
    setTutorial(false);
    tutorialRef.current = false;
    setStarted(true);
    startedRef.current = true;
    stateRef.current.started = true;
    pushProgress();
    ensureMusic();
  }, [ensureMusic, pushProgress]);

  // ⭐ 跳过小游戏：直接结束本轮 → 走与达标相同的完成流程
  const skipGame = useCallback(() => {
    if (tutorialLockedRef.current) return; // 🔒 弹出后 1 秒内防误触
    const s = stateRef.current;
    if (s.finished) return;
    setTutorial(false);
    tutorialRef.current = false;
    s.finished = true;
    s.completed = true;
    s.skipped = true;
    setFinished(true);
    setSkipped(true);
    pushProgress();
    pianoRef.current?.stop();
    onCompletedRef.current(nextScene);
  }, [nextScene, pushProgress]);

  // 暂停 / 继续
  const togglePause = useCallback(() => {
    const s = stateRef.current;
    if (s.finished || !startedRef.current || tutorialRef.current) return;
    setPaused((p) => {
      const next = !p;
      pausedRef.current = next;
      if (next) pianoRef.current?.pause();
      else pianoRef.current?.resume();
      return next;
    });
  }, []);

  const toggleMute = useCallback(() => {
    setMuted((m) => {
      const next = !m;
      pianoRef.current?.setMuted(next);
      return next;
    });
  }, []);

  // 测量几何 + 恢复存档
  const measure = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    const w = el.clientWidth;
    const h = el.clientHeight;
    lineYRef.current = h * JUDGE_PCT;
    containerHRef.current = h;
    for (let i = 0; i < LANES; i++) {
      laneCenterPxRef.current[i] = (laneCenterPct(i) / 100) * w;
    }

    if (!initializedRef.current) {
      initializedRef.current = true;
      const s = stateRef.current;
      if (initialProgress) {
        s.score = initialProgress.score ?? 0;
        s.started = !!initialProgress.started;
        s.finished = initialProgress.finished ?? false;
        s.completed = initialProgress.completed ?? false;
        if (initialProgress.data) {
          try {
            const d = JSON.parse(initialProgress.data);
            if (d && Array.isArray(d.notes)) {
              s.notes = d.notes;
              s.elapsed = d.elapsed ?? 0;
              s.spawnAccum = d.spawnAccum ?? 0;
              s.noteId = d.noteId ?? 0;
              s.lastLane = d.lastLane ?? -1;
              s.maxCombo = d.maxCombo ?? 0;
            }
          } catch { /* 旧存档数据损坏，忽略 */ }
        }
        setScore(s.score);
        setMaxCombo(s.maxCombo);
        setFinished(s.finished);
        // ⭐ 读档回来同样【先显示教程】（达标态除外），点「开始训练」再从存档位置继续
      }
      setRenderNotes([...s.notes]);
    }
  }, [initialProgress]);

  // 主循环 + 键盘监听（组件挂载即初始化，只初始化一次）
  useEffect(() => {
    measure();
    window.addEventListener('resize', measure);

    const onKeyDown = (e: KeyboardEvent) => {
      // 教程阶段：Enter / 空格 开始训练（弹出后 1 秒内防误触，锁定期间忽略）
      if (tutorialRef.current && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        if (!tutorialLockedRef.current) startGame();
        return;
      }
      // 游戏阶段：P / Esc 暂停；D/F/J/K 对应四条轨道
      if (startedRef.current && !stateRef.current.finished) {
        if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') {
          e.preventDefault();
          togglePause();
          return;
        }
        if (pausedRef.current) return;
        const k = e.key.toLowerCase();
        const idx = k === 'd' ? 0 : k === 'f' ? 1 : k === 'j' ? 2 : k === 'k' ? 3 : -1;
        if (idx >= 0) {
          e.preventDefault();
          if (!e.repeat) pressLane(idx); // 长按期间键盘自动重复不重复判空按
        }
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      const idx = k === 'd' ? 0 : k === 'f' ? 1 : k === 'j' ? 2 : k === 'k' ? 3 : -1;
      if (idx >= 0) releaseLane(idx);
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    const s = stateRef.current;
    let last = performance.now();
    let lastPush = 0;

    const loop = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05); // 防止切后台后时间大跳
      last = now;

      if (startedRef.current && !s.finished && !pausedRef.current) {
        s.elapsed += dt;
        const line = lineYRef.current;
        const spd = (speed || 420) * SPEED_FACTOR; // ⭐ 慢一点（约 7 折）

        // 生成音符（生成后刷新挂载列表，位置由 rAF 直写 DOM）
        s.spawnAccum += dt;
        let spawned = false;
        while (s.spawnAccum >= SPAWN_GAP) {
          s.spawnAccum -= SPAWN_GAP;
          spawnNote();
          spawned = true;
        }
        if (spawned) setRenderNotes([...s.notes]);

        // 下落 + 判定
        const removeIds = new Set<number>();
        const h = containerHRef.current;
        for (const n of s.notes) {
          const head = n.y;
          const tail = n.y + n.len;

          // 💫 已判定（命中/MISS）音符：不再参与判定，加速下坠 + 淡出，落到屏幕外后移除
          if (n.hit || n.missed) {
            n.y += spd * 6 * dt;
            if (n.y > h + 140) removeIds.add(n.id);
            continue;
          }

          n.y += spd * dt;

          if (n.type === 'tap') {
            // 落过判定线（超出良窗口）没按 → MISS（下坠淡出）
            if (head > line + GOOD_ZONE) {
              n.missed = true;
              doMiss(n.lane, line);
            }
          } else {
            // 长按音符
            if (n.holdHeld) {
              if (tail >= line) {
                // ✅ 一直按到尾部到线 → +2 分（addHit 已播完成打击音；音符继续下坠淡出）
                n.hit = true;
                addHit(n.lane, line, 2, 'perfect');
              } else if (!laneHeldRef.current[n.lane]) {
                // 中途松手 → MISS
                n.missed = true;
                doMiss(n.lane, line);
              }
            } else {
              if (head >= line - HOLD_EARLY_GRACE && laneHeldRef.current[n.lane]) {
                // ✅ 头部到线（含宽容提前）且正按住 → 开始长按
                n.holdHeld = true;
                if (settingsRef.current.sfx) pianoRef.current?.holdStartSound();
              } else if (head > line + 10) {
                // 头部已过线没按住 → MISS
                n.missed = true;
                doMiss(n.lane, line);
              }
            }
          }
        }
        if (removeIds.size > 0) {
          s.notes = s.notes.filter((n) => !removeIds.has(n.id));
          setRenderNotes([...s.notes]);
          pushProgress();
        }

        // ⚡ 位置直写 DOM（transform，compositor 合成，60fps）；长按高亮变化时同步
        const els = noteElsRef.current;
        const shown = holdShownRef.current;
        for (const n of s.notes) {
          const el = els.get(n.id);
          if (!el) continue;
          el.style.transform = `translate(-50%, ${n.y}px)`;
          if (n.type === 'hold' && shown.get(n.id) !== n.holdHeld) {
            shown.set(n.id, n.holdHeld);
            const hs = holdStyle(n.holdHeld);
            el.style.background = hs.background;
            el.style.border = hs.border;
            el.style.boxShadow = hs.boxShadow;
          }
          // 💫 已判定音符：随下坠淡出（过判定线 30px 后开始变透明，240px 内完全消失）
          if (n.hit || n.missed) {
            const past = n.y - line;
            const op = Math.max(0, 1 - Math.max(0, past - 30) / 240);
            el.style.opacity = String(op);
          } else {
            el.style.opacity = '1';
          }
        }

        // 达标检测：积分达到目标 → 本轮达标（音符停止，通知外层，等玩家点聊天框继续）
        if (s.score >= targetScore && !s.finished) {
          s.finished = true;
          setFinished(true);
          pushProgress();
          pianoRef.current?.stop();
          pianoRef.current?.fanfare();
          if (!s.completed) {
            s.completed = true;
            onCompletedRef.current(nextScene);
          }
        }

        // 定期回写进度（约每 0.6s），保证随时存档都能恢复
        if (now - lastPush > 600) {
          lastPush = now;
          pushProgress();
        }
      }

      // ⚡ 音符挂载列表只在增删时 set；位置已由上面 rAF 直写 DOM，不再每帧触发 React 渲染
      rafRef.current = requestAnimationFrame(loop);
    };
    rafRef.current = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafRef.current);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('resize', measure);
      pianoRef.current?.stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      ref={containerRef}
      style={{
        position: 'absolute',
        inset: 0,
        overflow: 'hidden',
        userSelect: 'none', touchAction: 'none',
        background: 'rgba(8,20,45,0.20)',
      }}
    >
      {/* 轨道区背景（4 条半透明竖条）——⭐ 轨道宽 = 音符宽（72px），紧凑居中，音符沿轨道中心下落 */}
      {Array.from({ length: LANES }).map((_, i) => (
        <div
          key={`lane-${i}`}
          style={{
            position: 'absolute', top: '10%', bottom: 0,
            left: `${laneCenterPct(i)}%`, width: TRACK_W_PX,
            transform: 'translateX(-50%)',
            background: 'rgba(255,255,255,0.05)',
            pointerEvents: 'none',
          }}
        />
      ))}
      {/* 轨道间分隔线（3 条）——⭐ 画在两轨正中，与下方按键区分隔线/键位对齐（跟随轨道） */}
      {Array.from({ length: LANES - 1 }).map((_, i) => (
        <div
          key={`lane-div-${i}`}
          style={{
            position: 'absolute', top: '10%', bottom: 0,
            left: `${(laneCenterPct(i) + laneCenterPct(i + 1)) / 2}%`,
            width: 1,
            background: 'rgba(255,255,255,0.14)',
            pointerEvents: 'none',
          }}
        />
      ))}

      {/* 顶部信息栏 */}
      <div style={{
        position: 'absolute', top: 'max(58px, calc(8 * var(--cvh)))', left: 'max(12px, calc(3 * var(--cvw)))', right: 'max(12px, calc(3 * var(--cvw)))',
        display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', zIndex: 12,
      }}>
        <div style={glassCard}>
          <span style={{ marginRight: '6px' }}>🎵</span>
          {def.title}
        </div>
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
          {combo >= 2 && (
            <motion.div
              key={`combo-${combo}`}
              initial={{ scale: 0.6, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 300, damping: 14 }}
              style={{ ...glassCard, color: '#FFB300' }}
            >
              🔥 {combo} 连击
            </motion.div>
          )}
          <div style={{ ...glassCard, gap: '8px' }}>
            <span style={{ opacity: 0.75 }}>目标</span>
            <b style={{ fontSize: 'clamp(18px, calc(2.8 * var(--cvw)), 24px)' }}>{targetScore}</b>
            <span style={{ opacity: 0.45 }}>｜</span>
            <span style={{ opacity: 0.75 }}>当前</span>
            <b style={{ fontSize: 'clamp(18px, calc(2.8 * var(--cvw)), 24px)', color: '#FFD54F' }}>{score}</b>
          </div>
          {started && !finished && (
            <motion.button
              onClick={(e) => { e.stopPropagation(); togglePause(); }}
              whileTap={{ scale: 0.9 }}
              style={{ ...glassCard, cursor: 'pointer', padding: '8px 12px', fontSize: 'clamp(14px, calc(2.2 * var(--cvw)), 17px)' }}
              title={paused ? '继续（P）' : '暂停（P / Esc）'}
            >
              {paused ? '▶' : '⏸'}
            </motion.button>
          )}
          {started && !finished && (
            <motion.button
              onClick={(e) => { e.stopPropagation(); skipGame(); }}
              whileTap={{ scale: 0.9 }}
              style={{ ...glassCard, cursor: 'pointer', padding: '8px 12px', fontSize: 'clamp(14px, calc(2.2 * var(--cvw)), 17px)' }}
              title="跳过本轮小游戏（不拿分，直接进入下一场）"
            >
              ⏭ 跳过
            </motion.button>
          )}
          <motion.button
            onClick={(e) => { e.stopPropagation(); toggleMute(); }}
            whileTap={{ scale: 0.9 }}
            style={{ ...glassCard, cursor: 'pointer', padding: '8px 12px', fontSize: 'clamp(14px, calc(2.2 * var(--cvw)), 17px)' }}
            title={muted ? '开启音乐' : '静音'}
          >
            {muted ? '🔇' : '🔊'}
          </motion.button>
        </div>
      </div>

      {/* 判定线 — 78%（音符到此按键判定） */}
      <div style={{ position: 'absolute', left: '3%', right: '3%', top: `${JUDGE_PCT * 100}%`, zIndex: 2, pointerEvents: 'none' }}>
        <div style={{ height: '3px', borderRadius: '2px', background: 'rgba(255,255,255,0.9)', boxShadow: '0 0 14px rgba(255,255,255,0.5)' }} />
        <div style={{ ...chipStyle, position: 'absolute', right: '1%', top: '10px' }}>
          <span style={{ color: '#4FC3F7' }}>◆</span> 判定线
        </div>
      </div>

      {/* 音符：tap=矮方形；hold=高方形（按住变亮）
          ⚡ memo(Note)：位置/长按高亮由 rAF 直写 DOM，React 只负责挂载/卸载 */}
      {renderNotes.map((n) => <Note key={n.id} n={n} registerEl={registerNoteEl} />)}

      {/* 判定浮字（+2 / +1 / MISS） */}
      <AnimatePresence>
        {floats.map((f) => (
          <motion.div
            key={f.id}
            initial={{ opacity: 0, y: 0, scale: 0.8 }}
            animate={{ opacity: 1, y: -44, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.8 }}
            style={{
              position: 'absolute', left: f.x, top: f.y - 46,
              transform: 'translateX(-50%)', zIndex: 7, pointerEvents: 'none',
              padding: '3px 14px', borderRadius: '12px',
              background: 'rgba(255,255,255,0.9)',
              color: f.color, fontWeight: 'bold',
              fontSize: 'clamp(16px, calc(2.4 * var(--cvw)), 20px)',
              boxShadow: '0 4px 14px rgba(0,0,0,0.15)',
            }}
          >
            {f.text}
          </motion.div>
        ))}
      </AnimatePresence>

      {/* 打击特效：完美=扩散环；良=淡青小环；MISS=淡红✗ */}
      <AnimatePresence>
        {bursts.map((b) => (
          <motion.div
            key={`ring-${b.id}`}
            initial={{ scale: 0.25, opacity: 0.95 }}
            animate={{ scale: b.kind === 'perfect' ? 2.6 : b.kind === 'good' ? 2.0 : 1.6, opacity: 0 }}
            transition={{ duration: b.kind === 'perfect' ? 0.5 : 0.42, ease: 'easeOut' }}
            style={{
              position: 'absolute', left: b.x, top: b.y - 16,
              width: 32, height: 32, transform: 'translateX(-50%)', zIndex: 5, pointerEvents: 'none',
              borderRadius: '50%',
              border: `2.5px solid ${b.kind === 'perfect' ? '#4FC3F7' : b.kind === 'good' ? 'rgba(156,204,101,0.8)' : 'rgba(229,115,115,0.5)'}`,
              boxShadow: `0 0 22px ${b.kind === 'perfect' ? 'rgba(79,195,247,0.95)' : b.kind === 'good' ? 'rgba(156,204,101,0.5)' : 'rgba(229,115,115,0.35)'}`,
            }}
          />
        ))}
      </AnimatePresence>
      {/* 💫 判定线闪光（仿 Phigros）：命中瞬间整条判定线横向扩散亮光 */}
      <AnimatePresence>
        {bursts.filter((b) => b.kind !== 'miss' && b.lineY != null).map((b) => (
          <motion.div
            key={`flash-${b.id}`}
            initial={{ opacity: 0.9, scaleX: 0.35 }}
            animate={{ opacity: 0, scaleX: 1.15 }}
            transition={{ duration: 0.3, ease: 'easeOut' }}
            style={{
              position: 'absolute', left: 0, right: 0, top: (b.lineY ?? 0) - 3,
              height: 6, zIndex: 4, pointerEvents: 'none', transformOrigin: 'center',
              background: 'linear-gradient(90deg, transparent, rgba(129,212,250,0.95), transparent)',
              borderRadius: '6px',
            }}
          />
        ))}
      </AnimatePresence>
      <AnimatePresence>
        {bursts.filter((b) => b.kind === 'perfect').map((b) => (
          <motion.div
            key={`core-${b.id}`}
            initial={{ scale: 0.4, opacity: 1 }}
            animate={{ scale: 1.35, opacity: 0 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
            style={{
              position: 'absolute', left: b.x, top: b.y - 5,
              width: 10, height: 10, transform: 'translateX(-50%)', zIndex: 5, pointerEvents: 'none',
              borderRadius: '50%', background: '#ffffff',
              boxShadow: '0 0 16px rgba(255,255,255,1)',
            }}
          />
        ))}
      </AnimatePresence>
      <AnimatePresence>
        {bursts.filter((b) => b.kind === 'perfect').map((b) =>
          b.particles.map((p, i) => (
            <motion.div
              key={`p-${b.id}-${i}`}
              initial={{ opacity: 1, x: 0, y: 0, scale: 1 }}
              animate={{ opacity: 0, x: p.dx, y: p.dy, scale: 0 }}
              transition={{ duration: 0.4, ease: 'easeOut' }}
              style={{
                position: 'absolute', left: b.x, top: b.y - 3,
                width: 6, height: 6, borderRadius: '50%', zIndex: 5, pointerEvents: 'none',
                background: i % 2 === 0 ? '#ffffff' : '#81D4FA',
                boxShadow: i % 2 === 0 ? '0 0 8px rgba(255,255,255,0.95)' : '0 0 8px rgba(129,212,250,0.95)',
              }}
            />
          ))
        )}
      </AnimatePresence>
      <AnimatePresence>
        {bursts.filter((b) => b.kind === 'miss').map((b) => (
          <motion.div
            key={`x-${b.id}`}
            initial={{ opacity: 0, scale: 0.5 }}
            animate={{ opacity: 0.85, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            style={{
              position: 'absolute', left: b.x, top: b.y - 24,
              transform: 'translateX(-50%)', zIndex: 6, pointerEvents: 'none',
              fontSize: 'clamp(20px, calc(3 * var(--cvw)), 26px)', fontWeight: 'bold', color: '#E57373',
              textShadow: '0 0 8px rgba(229,115,115,0.4)',
            }}
          >
            ✗
          </motion.div>
        ))}
      </AnimatePresence>

      {/* 底部按键区：判定线到屏幕底——⭐ 点击区分界 = 相邻轨道中心的中点（全宽仍可点、就近轨道），
          分隔线在两轨正中、D/F/J/K 键位落在各轨道中心 → 与上方轨道/分隔线完全对齐 */}
      <div style={{
        position: 'absolute', left: 0, right: 0, top: `${JUDGE_PCT * 100}%`, bottom: 0,
        zIndex: 6, touchAction: 'none', // 📱 多点触控：touch-action 不继承，须在每个可点元素上声明
      }}>
        {Array.from({ length: LANES }).map((_, i) => (
          <div
            key={`zone-${i}`}
            onPointerDown={(e) => { e.preventDefault(); pressLane(i); }}
            onPointerUp={() => releaseLane(i)}
            onPointerLeave={() => releaseLane(i)}
            onPointerCancel={() => releaseLane(i)}
            style={{
              position: 'absolute', top: 0, bottom: 0,
              left: i === 0 ? 0 : `${(laneCenterPct(i - 1) + laneCenterPct(i)) / 2}%`,
              right: i === LANES - 1 ? 0 : `${100 - (laneCenterPct(i) + laneCenterPct(i + 1)) / 2}%`,
              background: 'rgba(255,255,255,0.05)',
              borderRight: i < LANES - 1 ? '1px solid rgba(255,255,255,0.14)' : 'none',
              cursor: 'pointer',
              touchAction: 'none', // 📱 每个轨道区独立声明，手机才能同时多指按下（互不抢手势）
            }}
          />
        ))}
        {/* 键位提示：独立定位，精确落在各轨道中心 */}
        {Array.from({ length: LANES }).map((_, i) => (
          <div
            key={`key-${i}`}
            style={{
              position: 'absolute', bottom: 'calc(14px + env(safe-area-inset-bottom, 0px))',
              left: `${laneCenterPct(i)}%`, transform: 'translateX(-50%)',
              pointerEvents: 'none',
            }}
          >
            <span style={{
              ...chipStyle, fontSize: 'clamp(15px, calc(2.6 * var(--cvw)), 19px)',
              background: 'rgba(255,255,255,0.22)', border: '1px solid rgba(255,255,255,0.55)',
              boxShadow: '0 2px 10px rgba(0,0,0,0.12), inset 0 1px 0 rgba(255,255,255,0.5)',
            }}>
              {KEY_LABELS[i]}
            </span>
          </div>
        ))}
      </div>

      {/* 底部操作提示 */}
      {started && !finished && (
        <div style={{
          position: 'absolute', bottom: 'calc(58px + env(safe-area-inset-bottom, 0px))',
          left: 'max(10px, calc(3 * var(--cvw)))', right: 'max(10px, calc(3 * var(--cvw)))',
          zIndex: 6, pointerEvents: 'none',
          display: 'flex', justifyContent: 'center', flexWrap: 'wrap', textAlign: 'center', ...glassCard,
        }}>
          D / F / J / K 或点轨道 · 贴线=完美+2 · 稍偏=良+1 · 长按音符按住不放+2 · P 暂停
        </div>
      )}

      {/* 暂停遮罩 */}
      <AnimatePresence>
        {paused && started && !finished && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            style={{
              position: 'absolute', inset: 0, zIndex: 11,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              background: 'rgba(8,20,45,0.40)',
              backdropFilter: 'blur(8px)',
              WebkitBackdropFilter: 'blur(8px)',
            }}
          >
            <motion.div
              initial={{ scale: 0.85, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 220, damping: 16 }}
              style={{
                padding: '30px 44px', textAlign: 'center',
                background: 'linear-gradient(135deg, rgba(255,255,255,0.24), rgba(255,255,255,0.08))',
                backdropFilter: 'blur(32px) saturate(1.8)',
                WebkitBackdropFilter: 'blur(32px) saturate(1.8)',
                border: '1px solid rgba(255,255,255,0.45)',
                borderRadius: '24px',
                boxShadow: '0 8px 40px rgba(0,0,0,0.25), inset 0 1px 0 rgba(255,255,255,0.7), inset 0 -8px 20px rgba(255,255,255,0.08)',
              }}
            >
              <div style={{ fontSize: 'clamp(22px, calc(4 * var(--cvw)), 30px)', fontWeight: 'bold', color: '#fff', textShadow: '0 2px 12px rgba(0,0,0,0.2)', marginBottom: '6px' }}>
                ⏸ 已暂停
              </div>
              <div style={{ fontSize: 'clamp(13px, calc(2 * var(--cvw)), 15px)', color: 'rgba(255,255,255,0.85)', marginBottom: '16px' }}>
                音乐与音符都已暂停，放松一下～
              </div>
              <motion.button
                onClick={(e) => { e.stopPropagation(); togglePause(); }}
                whileHover={{ scale: 1.04 }}
                whileTap={{ scale: 0.96 }}
                style={{
                  width: '100%', padding: '12px 0', borderRadius: '12px',
                  border: '1px solid rgba(255,255,255,0.7)',
                  background: 'rgba(255,255,255,0.55)',
                  color: '#1a3a6b', fontWeight: 'bold',
                  fontSize: 'clamp(15px, calc(2.4 * var(--cvw)), 17px)', cursor: 'pointer',
                  boxShadow: '0 4px 18px rgba(0,0,0,0.15), inset 0 1px 0 rgba(255,255,255,0.9)',
                }}
              >
                继续 ▶
              </motion.button>
              <div style={{ marginTop: '10px', fontSize: '12px', opacity: 0.7 }}>
                （按 P / Esc 也可以继续）
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 达标弹窗：提示已达标，去点聊天框继续（不 portal，聊天框浮在其上） */}
      <AnimatePresence>
        {finished && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            style={{
              position: 'absolute', inset: 0, zIndex: 100,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              background: 'rgba(8,20,45,0.45)',
              backdropFilter: 'blur(8px)',
              WebkitBackdropFilter: 'blur(8px)',
              pointerEvents: 'none',
            }}
          >
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 220, damping: 16 }}
              style={{
                padding: '30px 44px', textAlign: 'center', pointerEvents: 'none',
                background: 'rgba(255,255,255,0.22)',
                backdropFilter: 'blur(32px) saturate(1.6)',
                WebkitBackdropFilter: 'blur(32px) saturate(1.6)',
                border: '1px solid rgba(255,255,255,0.65)',
                borderRadius: '24px',
                boxShadow: '0 8px 40px rgba(0,0,0,0.25), inset 0 1px 0 rgba(255,255,255,0.85)',
              }}
            >
              <div style={{ fontSize: 'clamp(26px, calc(5 * var(--cvw)), 40px)', fontWeight: 'bold', color: '#fff', textShadow: '0 2px 12px rgba(0,0,0,0.2)', marginBottom: '8px' }}>
                {skipped ? '已跳过本轮 ⏭' : '目标达成！🎉'}
              </div>
              <div style={{ fontSize: 'clamp(15px, calc(2.4 * var(--cvw)), 18px)', color: 'rgba(255,255,255,0.9)' }}>
                {skipped ? (
                  <>本轮小游戏未计分，直接进入下一场～</>
                ) : (
                  <>最终积分 <b style={{ color: '#FFD54F' }}>{score}</b> / {targetScore}
                  {maxCombo >= 2 && <>　·　🔥 最高连击 {maxCombo}</>}</>
                )}
              </div>
              <div style={{ marginTop: '10px', fontSize: 'clamp(13px, calc(2 * var(--cvw)), 15px)', color: 'rgba(255,255,255,0.8)' }}>
                ▼ 点击下方聊天框继续
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 教程卡：进入/读档后【始终】先教操作（达标态除外）；
          点「开始训练」/「跳过小游戏」或按 Enter/空格 开始；
          ⭐ portal 到 16:9 画布 + zIndex 2000（随画布 scale 缩放） */}
      {canvasRoot && createPortal(
        <AnimatePresence>
          {tutorial && !finished && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              style={{
                position: 'absolute', inset: 0, zIndex: 2000,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                background: 'rgba(8,20,45,0.45)',
                backdropFilter: 'blur(8px)',
                WebkitBackdropFilter: 'blur(8px)',
              }}
            >
              <motion.div
                initial={{ scale: 0.85, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: 'spring', stiffness: 220, damping: 16 }}
                style={{
                  maxWidth: 'min(560px, calc(88 * var(--cvw)))',
                  padding: '30px 36px', borderRadius: '24px',
                  background: 'rgba(255,255,255,0.4)',
                  backdropFilter: 'blur(24px)',
                  WebkitBackdropFilter: 'blur(24px)',
                  border: '1px solid rgba(255,255,255,0.6)',
                  boxShadow: '0 8px 40px rgba(0,0,0,0.25), inset 0 1px 0 rgba(255,255,255,0.8)',
                  color: 'rgba(255,255,255,0.95)',
                }}
              >
                <div style={{ fontSize: 'clamp(20px, calc(3.4 * var(--cvw)), 26px)', fontWeight: 'bold', textAlign: 'center', marginBottom: '16px', textShadow: '0 2px 10px rgba(0,0,0,0.25)' }}>
                  🎵 {def.title} · 操作说明
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: 'clamp(13px, calc(2 * var(--cvw)), 15px)', lineHeight: 1.55 }}>
                  <RuleRow icon="D" color="#4FC3F7">
                    <b>四条轨道</b>从上到下掉音符：<b>D / F / J / K</b> 各管一条
                    （<b>触屏</b>直接点下方对应的轨道区域）
                  </RuleRow>
                  <RuleRow icon="◆" color="#9CCC65">
                    <b>点按音符</b>（矮方形）落到<b>判定线</b>时按：贴线 ±100px 内 → <b>完美 +2</b>；
                    稍偏 ±175px 内 → <b>良 +1</b>（判定很宽松）
                  </RuleRow>
                  <RuleRow icon="🤚" color="#AB47BC">
                    <b>长按音符</b>（高方形，偶尔出现）：<b>头部</b>到判定线时<b>按住不放</b>
                    （提前一点点在宽容范围内允许），一直按到<b>尾部</b>到线 → <b>+2 分</b>；
                    中途松手 / 没按住 = MISS
                  </RuleRow>
                  <RuleRow icon="⚠️" color="#E57373">
                    判定窗口内没有音符就按（太早按）、或音符<b>落过判定线</b>没按 → <b>MISS</b>
                    （重置连击 {penalty > 0 ? <>并扣 <b>-{penalty}</b> 分</> : <>（不扣分）</>}；分数最低 0）
                  </RuleRow>
                  <RuleRow icon="🔥" color="#FFB300">
                    连续按中累积<b>连击</b>：清脆打击音 + 扩散特效 + 手机振动
                    （音效/振动可在下方 ⚙ 设置里关闭）
                  </RuleRow>
                  <div>🎯 目标 <b>{targetScore}</b> 分，完美 <b>+2</b> / 良 <b>+1</b> / 长按 <b>+2</b>，攒够即完成本轮（进度可存档）</div>
                </div>
                <div style={{
                  marginTop: '14px', paddingTop: '12px',
                  borderTop: '1px solid rgba(255,255,255,0.35)',
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 'bold', marginBottom: '8px', fontSize: 'clamp(14px, calc(2.2 * var(--cvw)), 16px)' }}>
                    ⚙️ 小游戏设置
                  </div>
                  <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                    <Toggle label="打击音效" on={settings.sfx} onClick={() => toggleSetting('sfx')} />
                    <Toggle label="振动反馈" on={settings.vibe} onClick={() => toggleSetting('vibe')} />
                  </div>
                </div>
                <div style={{ marginTop: '20px', display: 'flex', gap: '10px' }}>
                  <motion.button
                    onClick={(e) => { e.stopPropagation(); startGame(); }}
                    whileHover={tutorialLocked ? undefined : { scale: 1.04 }}
                    whileTap={tutorialLocked ? undefined : { scale: 0.96 }}
                    disabled={tutorialLocked}
                    style={{
                      flex: 1.4, padding: '12px 0', borderRadius: '12px',
                      border: '1px solid rgba(255,255,255,0.7)',
                      background: 'rgba(255,255,255,0.55)',
                      color: '#1a3a6b', fontWeight: 'bold',
                      fontSize: 'clamp(15px, calc(2.4 * var(--cvw)), 17px)',
                      cursor: tutorialLocked ? 'not-allowed' : 'pointer',
                      opacity: tutorialLocked ? 0.55 : 1,
                      boxShadow: '0 4px 18px rgba(0,0,0,0.15), inset 0 1px 0 rgba(255,255,255,0.9)',
                    }}
                  >
                    {tutorialLocked ? '🔒 即将就绪…' : '开始训练 ▶'}
                  </motion.button>
                  <motion.button
                    onClick={(e) => { e.stopPropagation(); skipGame(); }}
                    whileHover={tutorialLocked ? undefined : { scale: 1.04 }}
                    whileTap={tutorialLocked ? undefined : { scale: 0.96 }}
                    disabled={tutorialLocked}
                    style={{
                      flex: 1, padding: '12px 0', borderRadius: '12px',
                      border: '1px solid rgba(255,255,255,0.5)',
                      background: 'rgba(255,255,255,0.22)',
                      color: '#fff', fontWeight: 'bold',
                      fontSize: 'clamp(14px, calc(2.2 * var(--cvw)), 16px)',
                      cursor: tutorialLocked ? 'not-allowed' : 'pointer',
                      opacity: tutorialLocked ? 0.55 : 1,
                      boxShadow: '0 4px 14px rgba(0,0,0,0.12)',
                    }}
                  >
                    {tutorialLocked ? '🔒 即将就绪…' : '跳过小游戏 ⏭'}
                  </motion.button>
                </div>
                <div style={{ textAlign: 'center', marginTop: '10px', fontSize: '12px', opacity: 0.7 }}>
                  {tutorialLocked
                    ? '🔒 弹窗 1 秒内防误触，马上就能开始…'
                    : '（Enter / 空格 开始 · D/F/J/K 打歌 · P / Esc 暂停 · 音乐可静音 · 打击音效/振动可关）'}
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>,
        // ⭐ portal 到 16:9 画布（随画布 scale 缩放）
        canvasRoot,
      )}
    </div>
  );
}
