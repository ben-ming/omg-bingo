// src/components/minigames/SquatRhythmGame.tsx
//
// ============================================================
// 【蹲起音游】小游戏本体（单音符来回反弹 × 蹲起）
//
// 玩法：
//   - 屏幕上始终只有【一个】音符，在【上方判定线】（屏幕顶下方一点）与【下方判定线】之间来回反弹
//     （上边界=屏幕内约 12%，音符不再飞出屏幕）
//   - 【下方判定线 = 站起】音符压到下方线时按 ↑ / 点击屏幕 → +1 分（命中时显示「起」大字特效）
//   - 【上方判定线 = 蹲】纯视觉提示线（【无判定功能】，与下方线同款式），
//     音符到达上方线反弹时显示「蹲」大字特效
//   - 每次触线只有一次得分机会：
//       ✅ 音符【压到判定线】附近（中心距线 ≤ 44px）按中 → +1 分（连击+1，Phigros 式清脆打击音、
//          扩散环+星屑+判定线闪光特效、手机同步振动）
//       ⚠️ 离判定线还很远就按（超出命中范围） → 直接 MISS（消耗本次机会 + 扣分，提前按机制保留）
//       ⚠️ 一直没按 → 音符反弹离开窗口后同样判 MISS 扣分
//   - 打击音效仿 Phigros：短促清脆"嗒"，固定音色；MISS 无打击音
//   - ⭐ 分数最低 0：扣分不会把分数扣成负数
//   - 音符永不消失，一直来回反弹，直到积分 ≥ targetScore → 本轮达标
//   - ⭐【长按音符】每次命中反弹时有概率（约 22%）触发（长按【成功命中】时显示「偷懒」大字特效）：
//     普通音符消失，透明玻璃长条从屏幕最上方缓缓落下（速度比点击音符慢一半），
//     【底端】压到下方判定线时按住 ↑ 或 ↓（提前太早按住 = MISS，提前一点在宽容范围内允许），
//     一直按到【顶端】到判定线 → +2 分并变回普通音符向上反弹；中途松手 / 没按住 = MISS
//     （未按住=透明玻璃，按住=绿色玻璃）
//
// 暂停：顶栏 ⏸ 按钮 或按 P / Esc（音符冻结、音乐暂停）
// 教学：进入后【始终】先显示【操作说明】教程卡（首次进入、读档回来都会显示，
//       仅达标态除外），点「开始训练」才开玩（也可直接「跳过小游戏」结束本轮）；
//       ⭐ 弹出后 1 秒内防误触（按钮灰显，Enter/空格 忽略），避免刚弹出就被不小心关掉；
//       卡内带 ⚙ 小游戏设置
//       （打击音效 / 振动反馈开关，localStorage 记忆）
//       （同时解锁音频 → 启动钢琴 BGM，Web Audio 合成，无需素材文件）
// 音乐：🔊/🔇 可静音；⭐ BGM 节拍按音符实际飞行时间对齐（速度越快 BPM 越高），
//       每 2 拍一个重音正好落在音符触线时刻 → 听着节拍就能踩点按键
// ⭐ 达标后不自动跳转：通知外层（App）把聊天框变成「▶ 点击继续」，
//   玩家点击聊天框后才进入下一场（剧本 UI 全程保留）。
//
// 💾 存档/读档：实时进度（分数/音符位置/方向/完成态）通过 onProgress
//   写回 gameState.minigame，存档会带上；读档后回到小游戏继续，不会跳过。
//   读档恢复后同样【先显示教程】再开玩（达标态除外，直接显示达标弹窗）；
//   音乐等第一次按键/点开始后再解锁启动。
//
// 交互：
//   电脑：↑ = 站起（下方线）、P / Esc = 暂停（↑ / ↓ 都可在下方线判定）
//   触屏：点击屏幕（音符压到下方判定线时按）
//   上方线【无判定】：音符到达时只显示「蹲」提示，无需按键
//   ⭐ 长按音符：底端压到下方判定线时按住 ↑ 或 ↓ / 长按屏幕
//     （提前太早按住 = MISS，提前一点在宽容范围内允许），
//     一直按到顶端到判定线 → +2 分（松手即结束长按）
// ============================================================

import { useEffect, useRef, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { createPortal } from 'react-dom';
import type { MinigameDef, MinigameRuntime } from '../../types/game';
import { PianoPlayer } from './pianoPlayer';

interface SquatRhythmGameProps {
  def: MinigameDef;
  targetScore: number; // 目标积分，达标即结束本轮（剧本调用行传入）
  penalty: number;     // 没按中扣的分（剧本调用行传入，0=不扣分）
  speed: number;       // 音符移动速度 px/秒（剧本调用行传入）
  nextScene: string;   // 达标后跳回剧本的场景（调用行优先，谱面兑底）
  onCompleted: (nextScene: string) => void; // 达标通知（不自动跳转，等玩家点聊天框）
  initialProgress?: MinigameRuntime | null; // 读档恢复：上次的实时进度
  onProgress?: (progress: Partial<MinigameRuntime>) => void; // 进度回写（存档用）
}

// 警告窗口：音符进入该范围后按键才会被判定（px）
//   ⭐ 已放宽：60 → 72，进入判定窗口更早、反应时间更多
const HIT_ZONE = 72;
// ⭐ 命中窗口：音符中心距判定线 ≤ 该值即算命中；
//    进了警告窗口但离判定线还远就按 → 直接 MISS（提前按机制保留）
//    ⭐ 已放宽：26 → 44，命中范围约翻倍，稍早/稍晚按都能中；
//      真正「太早」按（超出 44px）依然 MISS
const PERFECT_ZONE = 44;
// ⭐ 长按音符：宽容提前量（px）
//    ——底端【远没到】判定线（超出该范围）就按住 → 仍判 MISS（机制保留）；
//      但在【宽容范围内】提前一点按住 → 允许，不计 MISS，等压线后视为正确开始
const HOLD_EARLY_GRACE = 40;
// ⭐ 长按音符：命中反弹后触发概率
const HOLD_CHANCE = 0.22;
// 音符半径
const NOTE_RADIUS = 30;
// ⭐ 长按音符：竖直【透明玻璃长条】（更宽；未按住透明、按住变绿色玻璃）
const HOLD_BAR_W = 56;   // 长条宽度（比普通音符宽，更醒目）
const HOLD_BAR_H = 170;  // 长条高度（顶端=noteY 向下延伸；底端=noteY+H 先到判定线）

// 液态玻璃卡片（与 DialogBox / TitleScreen 同款设计语言）：
// 更透的渐变底 + 大 blur 与 saturate 增色 + 顶部高光与底部微弱反光 → 真实"液体玻璃"质感
const glassCard: React.CSSProperties = {
  display: 'flex', alignItems: 'center',
  padding: '8px 20px',
  background: 'linear-gradient(135deg, rgba(255,255,255,0.28), rgba(255,255,255,0.10))',
  backdropFilter: 'blur(28px) saturate(1.7)',
  WebkitBackdropFilter: 'blur(28px) saturate(1.7)',
  border: '1px solid rgba(255,255,255,0.42)',
  // ⭐ 与全局 UI 统一：方形 + 圆角（DialogBox/ChoicePanel/TitleScreen 同款风格），
  //    不再是胶囊/方圆形（999px）
  borderRadius: '14px',
  boxShadow: '0 4px 20px rgba(0,0,0,0.12), inset 0 1px 0 rgba(255,255,255,0.65), inset 0 -6px 14px rgba(255,255,255,0.10)',
  color: 'rgba(255,255,255,0.96)',
  fontSize: 'clamp(13px, calc(2 * var(--cvw)), 15px)',
  fontWeight: 'bold',
};

// 判定线标签（方形+圆角，与全局 UI 统一）
const chipStyle: React.CSSProperties = {
  display: 'inline-block', padding: '3px 12px', borderRadius: '12px', // ⭐ 方形+圆角（去掉方圆形）
  background: 'rgba(255,255,255,0.28)',
  backdropFilter: 'blur(16px)',
  WebkitBackdropFilter: 'blur(16px)',
  border: '1px solid rgba(255,255,255,0.5)',
  color: 'rgba(255,255,255,0.95)',
  fontSize: 'clamp(11px, calc(1.7 * var(--cvw)), 13px)', fontWeight: 'bold',
  boxShadow: '0 2px 10px rgba(0,0,0,0.12), inset 0 1px 0 rgba(255,255,255,0.5)',
};

interface FloatItem { id: number; text: string; color: string; y: number }
interface ActionWord { id: number; word: string; y: number; color: string } // ⭐ 蹲/起 大字动作特效
interface Particle { dx: number; dy: number }
interface BurstItem { id: number; y: number; kind: 'hit' | 'miss'; lineY?: number; particles: Particle[] }

// 小游戏设置（教程卡内 ⚙ 调整，localStorage 记忆）
interface MiniSettings { sfx: boolean; vibe: boolean }
const DEFAULT_SETTINGS: MiniSettings = { sfx: true, vibe: true };
const SETTINGS_KEY = 'omg-bingo-minigame-settings';

// 教程里的图标行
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

// 设置开关（教程卡内 ⚙ 小游戏设置用）
function Toggle({ label, on, onClick }: { label: string; on: boolean; onClick: () => void }) {
  return (
    <button
      onClick={(e) => { e.stopPropagation(); onClick(); }}
      style={{
        display: 'inline-flex', alignItems: 'center', gap: '7px', cursor: 'pointer',
        padding: '6px 14px', borderRadius: '12px', // ⭐ 方形+圆角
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

export default function SquatRhythmGame({
  def, targetScore, penalty, speed, nextScene, onCompleted, initialProgress, onProgress,
}: SquatRhythmGameProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  // 回调用 ref 保存，主循环（只初始化一次）里永远调用最新的
  const onCompletedRef = useRef(onCompleted);
  useEffect(() => { onCompletedRef.current = onCompleted; }, [onCompleted]);
  const onProgressRef = useRef(onProgress);
  useEffect(() => { onProgressRef.current = onProgress; }, [onProgress]);

  // 可变游戏状态：rAF 循环里直接读写，避免闭包读到旧值
  const stateRef = useRef({
    noteY: 0,                       // 音符中心 y（相对容器）
    dir: 1 as 1 | -1,               // 1=向下（奔下方判定线/站起） -1=向上（奔反弹上边界）
    pending: null as 'bottom' | null, // 当前正在判定的是下方判定线的触线
    scored: false,                  // 本次触线是否已得分
    score: 0,
    combo: 0,                       // 连击数（命中+1，MISS 归零）
    finished: false,                // 达标后置 true：音符停止，只等玩家点聊天框
    completed: false,               // 达标通知是否已发出（防重复）
    started: !!(initialProgress?.started), // 是否真正开始过（存档兼容，不再控制教程显隐）
    mode: (initialProgress?.mode ?? 'bounce') as 'bounce' | 'hold', // ⭐ 音符形态：bounce=普通反弹 / hold=长按
    holdOk: false,       // 长按：底端压线后是否正按着（正确开始，提前按会 MISS）
    holdFailed: false,   // 长按：是否已判失败（防重复结算）
    skipped: false,      // 跳过小游戏（达标弹窗文案区分用）
  });

  const topLineRef = useRef(0);     // 音符反弹上边界 y（屏幕顶下方一点；有视觉线，无判定功能）
  const bottomLineRef = useRef(0);  // 下方判定线 y（站起 · 判定）
  const rafRef = useRef(0);
  const pianoRef = useRef<PianoPlayer | null>(null);
  const startedRef = useRef(false);
  const tutorialRef = useRef(true);
  const tutorialLockedRef = useRef(true); // 🔒 教程卡弹出后 1 秒防误触（刚弹出瞬间忽略 Enter/空格/按钮）
  const initializedRef = useRef(false);
  const pausedRef = useRef(false);
  const pianoStartedRef = useRef(false);
  const holdingRef = useRef(false); // 长按输入是否被按住（↑ 键 / 长按屏幕）

  // ⭐ 教程卡 portal 目标：16:9 画布（.landscape-canvas），而不是 document.body。
  //    教程卡必须留在画布内、随画布一起被 scale 等比缩放，才能和其余 UI 完全对齐；
  //    若 portal 到 body + position:fixed，会脱离强制横屏适配层，在非 16:9 屏幕
  //    上「占满全屏、显示不全」且卡片宽高比例失真。
  //    画布级 zIndex:2000 仍 > 聊天框(30)/顶部按钮(20)，无需定点到 body 也能盖过一切。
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
  const [noteY, setNoteY] = useState(0);
  const [noteDir, setNoteDir] = useState<1 | -1>(1);
  const [noteMode, setNoteMode] = useState<'bounce' | 'hold'>('bounce');
  const [holdOk, setHoldOk] = useState(false); // 渲染用：长按是否已正确按住
  const [finished, setFinished] = useState(false);
  const [skipped, setSkipped] = useState(false); // 跳过小游戏：达标弹窗显示「已跳过」
  const [tutorial, setTutorial] = useState(true);
  const [tutorialLocked, setTutorialLocked] = useState(true); // 🔒 教程卡弹出后 1 秒内锁定（按钮灰显+防误触）
  const [started, setStarted] = useState(false);
  const [muted, setMuted] = useState(false);
  const [paused, setPaused] = useState(false);
  const [combo, setCombo] = useState(0);
  const [floats, setFloats] = useState<FloatItem[]>([]);
  const [bursts, setBursts] = useState<BurstItem[]>([]);
  const [actionWords, setActionWords] = useState<ActionWord[]>([]); // ⭐ 蹲/起 大字动作特效
  const floatIdRef = useRef(0);
  const burstIdRef = useRef(0);
  const actionIdRef = useRef(0);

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

  // 判定浮字（+1 / -扣分 / MISS）
  const addFloat = useCallback((text: string, color: string, y: number) => {
    const id = ++floatIdRef.current;
    setFloats((list) => [...list, { id, text, color, y }]);
    setTimeout(() => setFloats((list) => list.filter((f) => f.id !== id)), 900);
  }, []);

  // ⭐ 蹲/起 大字动作特效：音符到达对应判定线时的动作提示字（蹲=上方线 / 起=下方线命中）
  const addActionWord = useCallback((word: string, color: string, y: number) => {
    const id = ++actionIdRef.current;
    setActionWords((list) => [...list, { id, word, y, color }]);
    setTimeout(() => setActionWords((list) => list.filter((w) => w.id !== id)), 650);
  }, []);

  // 打击特效（Phigros 风格）：命中=青色扩散环+中心闪光+星屑+判定线闪光；
  // MISS=弱化淡红✗（无打击音）；坐标/粒子偏移在创建时固定，避免每帧抖动
  const addBurst = useCallback((y: number, kind: 'hit' | 'miss', lineY?: number) => {
    const id = ++burstIdRef.current;
    const particles: Particle[] = Array.from({ length: kind === 'hit' ? 8 : 0 }, () => ({
      dx: (Math.random() * 2 - 1) * 62,
      dy: (Math.random() * 2 - 1) * 62 - 10,
    }));
    setBursts((list) => [...list, { id, y, kind, lineY, particles }]);
    setTimeout(() => setBursts((list) => list.filter((b) => b.id !== id)), 600);
  }, []);

  // 设备振动（手机/平板同步振动；桌面浏览器无此能力则自动忽略）
  const vibrate = useCallback((pattern: number | number[]) => {
    try {
      if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        navigator.vibrate(pattern);
      }
    } catch {
      /* 不支持就忽略 */
    }
  }, []);

  // 把当前进度回写（存档时 gameState.minigame 会带上它）
  const pushProgress = useCallback(() => {
    const s = stateRef.current;
    const top = topLineRef.current;
    const bottom = bottomLineRef.current;
    const range = bottom - top || 1;
    const ratio = Math.max(0, Math.min(1, (s.noteY - top) / range));
    onProgressRef.current?.({
      started: s.started,
      score: s.score,
      noteYRatio: ratio,
      dir: s.dir,
      mode: s.mode,
      finished: s.finished,
      completed: s.completed,
    });
  }, []);

  // ⚠️ 未按中 / 早按 → MISS：重置连击、扣分（最低 0）
  //    Phigros 风格：MISS 无打击音，保留弱化特效 + 可选振动（设置里可关）
  const onMiss = useCallback((y: number) => {
    const s = stateRef.current;
    s.combo = 0;
    setCombo(0);
    addBurst(y, 'miss');
    if (settingsRef.current.vibe) vibrate([25, 40, 25]);
    if (penalty > 0) {
      if (s.score > 0) {
        s.score = Math.max(0, s.score - penalty);
        addFloat(s.score === 0 ? '-0（到 0）' : `-${penalty}`, '#E57373', y);
        setScore(s.score);
      } else {
        addFloat('MISS（已到 0）', '#E57373', y);
      }
    } else {
      addFloat('MISS', '#E57373', y);
    }
    pushProgress();
  }, [penalty, addFloat, addBurst, vibrate, pushProgress]);

  // ⭐ 触发【长按音符】：命中反弹时概率触发——当前音符消失，透明玻璃长条
  //    （顶端=noteY）从屏幕【最上方】（y=0）缓缓落下，而不是从上方判定线落下；
  //    判定：底端压线时按住（提前按=MISS）→ 顶端到线成功 +2 分
  const spawnHoldNote = useCallback(() => {
    const s = stateRef.current;
    s.mode = 'hold';
    s.dir = 1;
    s.noteY = 0; // ⭐ 头部=顶端=屏幕最上方（长条向下延伸，缓缓滑入）
    s.pending = null;
    s.scored = false;
    s.holdOk = false;
    s.holdFailed = false;
  }, []);

  // 尝试击中：音符压到【下方判定线】时按 ↑ / 点击屏幕 → +1 分（站起）
  const tryHit = useCallback(() => {
    const s = stateRef.current;
    if (s.finished || !startedRef.current || pausedRef.current) return;
    const line = bottomLineRef.current;
    if (s.pending !== 'bottom') return;                // 音符此刻不在下方判定线判定中
    if (s.scored) return;                              // 本次触线已得过分
    const dist = Math.abs(s.noteY - line);
    if (dist <= PERFECT_ZONE) {
      // ✅ 音符已压线 → 命中：+1 分、连击+1、Phigros 式清脆打击音、扩散特效、振动
      s.scored = true;
      s.score += 1;
      s.combo += 1;
      setScore(s.score);
      setCombo(s.combo);
      addFloat('+1', '#4FC3F7', s.noteY);
      addActionWord('起', '#4FC3F7', line); // ⭐ 命中下判定线（站起）→ 显示「起」大字特效
      addBurst(s.noteY, 'hit', line);
      if (settingsRef.current.sfx) pianoRef.current?.hitSound();
      if (settingsRef.current.vibe) vibrate(s.combo >= 8 ? [10, 25, 10] : [8]);
      // ⭐ 命中反弹时：小概率触发长按音符（当前音符消失，换成长按音符从上方落下）
      if (Math.random() < HOLD_CHANCE) spawnHoldNote();
      pushProgress();
    } else {
      // ⚠️ 离判定线很近但还没到 → 直接 MISS（消耗本次触线机会，不再给分）
      s.scored = true;
      onMiss(s.noteY);
    }
  }, [addFloat, addActionWord, addBurst, onMiss, spawnHoldNote, pushProgress, vibrate]);

  // 触屏/鼠标按下：普通音符=点击判定；长按音符=开始按住（与 ↑ 键等效）
  const handlePointerDown = (e: React.PointerEvent) => {
    const t = e.target as HTMLElement;
    if (t.closest('button')) return; // 顶栏/教程里的按钮不触发判定
    const s = stateRef.current;
    if (s.finished || !startedRef.current || pausedRef.current || tutorialRef.current) return;
    if (s.mode === 'hold') {
      holdingRef.current = true; // 长按音符：按住屏幕 = 正在长按
      return;
    }
    if (s.pending === 'bottom') tryHit(); // 下方判定线：音符压线时点击 = 站起判定
  };

  // 惰性启动钢琴：首次按键 / 开始训练时解锁音频（keydown / click 属于用户手势）
  // ⭐ 节拍对齐：音符飞行一个单程 = 2 拍 → 每 2 拍一个重音正好落在触线时刻
  const ensureMusic = useCallback(() => {
    if (pianoStartedRef.current) return;
    pianoStartedRef.current = true;
    const dist = (bottomLineRef.current || 1) - topLineRef.current;
    const travel = Math.max(0.2, dist / (speed || 360));
    const bpm = Math.max(90, Math.min(190, Math.round(120 / travel)));
    pianoRef.current = pianoRef.current ?? new PianoPlayer();
    pianoRef.current.start(bpm);
  }, [speed]);

  // 开始训练：关教程、解锁音频、启动钢琴 BGM（BPM 已按音符飞行时间对齐）
  const startGame = useCallback(() => {
    if (tutorialLockedRef.current) return; // 🔒 弹出后 1 秒内防误触，忽略
    setTutorial(false);
    tutorialRef.current = false;
    setStarted(true);
    startedRef.current = true;
    stateRef.current.started = true;
    pushProgress();
    ensureMusic();
  }, [ensureMusic, pushProgress]);

  // ⭐ 跳过小游戏：不玩了直接结束本轮 → 走与达标相同的完成流程，
  //    聊天框变「▶ 点击继续」，点一下即进入剧本下一场（不拿分）
  const skipGame = useCallback(() => {
    if (tutorialLockedRef.current) return; // 🔒 弹出后 1 秒内防误触，忽略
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

  // 暂停 / 继续：音符冻结、音乐暂停（P / Esc 或顶栏按钮）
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

  // 按容器实际高度测量两根判定线的位置（比例固定），并初始化存档恢复的进度
  const measure = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    const h = el.clientHeight;
    // ⭐ 打音游时聊天框【隐藏】（底部空间完全释放）→ 可玩区域拉大：
    //    ⭐ 反弹上边界设在【屏幕顶下方一点】（屏幕内约 12%）→ 音符在两条线之间来回反弹，
    //       不再飞出屏幕；上方线【无判定功能】（纯视觉，到达时显示「蹲」），
    //       下方线 = 判定线（站起，命中显示「起」）
    const topPct = 0.12;  // ⭐ 上边界：屏幕顶下方一点（在此反弹；有视觉线但无判定功能）
    const bottomPct = 0.80;
    topLineRef.current = h * topPct;
    bottomLineRef.current = h * bottomPct;
    const s = stateRef.current;

    if (!initializedRef.current) {
      initializedRef.current = true;
      if (initialProgress) {
        const top = topLineRef.current;
        const bottom = bottomLineRef.current;
        const ratio = initialProgress.noteYRatio ?? 0;
        s.noteY = top + ratio * (bottom - top);
        s.dir = initialProgress.dir ?? 1;
        s.score = initialProgress.score ?? 0;
        s.finished = initialProgress.finished ?? false;
        s.completed = initialProgress.completed ?? false;
        s.mode = initialProgress.mode === 'hold' ? 'hold' : 'bounce';
        if (s.mode === 'hold') s.dir = 1; // 长按音符读档后继续下落
        setScore(s.score);
        setFinished(s.finished);
        // ⭐ 读档回来【同样先显示教程】（达标态除外），点「开始训练」再从存档位置继续；
        //    started 字段仅存档兼容，不再控制教程显隐
      } else {
        s.noteY = topLineRef.current; // 首次：从上方反弹上边界出发（屏幕内顶部，向下弹）
      }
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
      // 游戏阶段：P / Esc 暂停，↑ ↓ 判定
      if (startedRef.current && !stateRef.current.finished) {
        if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') {
          e.preventDefault();
          togglePause();
          return;
        }
        if (pausedRef.current) return;
        if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
          e.preventDefault();
          ensureMusic();
          // 长按音符：按住 ↑ 或 ↓ 都可以（松开即结束）；普通音符 ↑/↓ = 下方线站起判定
          if (stateRef.current.mode === 'hold') holdingRef.current = true;
          else tryHit();
        }
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowUp' || e.key === 'ArrowDown') holdingRef.current = false; // 松开 = 长按结束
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
        const top = topLineRef.current;
        const bottom = bottomLineRef.current;
        const spd = speed || 360;

        if (s.mode === 'hold') {
          // ⭐【长按音符】长条从屏幕最上方一路下落，穿过下方判定线（不反弹）：
          //    顶端=noteY（渲染 top:noteY），底端=noteY+HOLD_BAR_H；
          //    看【底端】压到判定线时按住（提前按住 = MISS），
          //    一直按到【顶端】到判定线 → 成功 +2 分
          s.noteY += spd * 0.5 * dt; // ⭐ 长按音符速度 = 点击音符的一半
          const line = bottom;
          const topEdge = s.noteY;                 // 顶端（渲染 top:noteY）
          const bottomEdge = s.noteY + HOLD_BAR_H; // 底端（先到判定线）

          // ⚠️ 提前按住：底端【远没到】判定线（超出宽容范围）就按 → 直接 MISS
          //    （提前按 = MISS 的机制保留，只是放宽了宽容度）
          if (!s.holdOk && !s.holdFailed && holdingRef.current && bottomEdge < line - HOLD_EARLY_GRACE) {
            s.holdFailed = true;
            s.mode = 'bounce'; s.dir = -1;
            s.pending = null; s.scored = false;
            onMiss(s.noteY);
          }

          // ⭐ 宽容提前：底端已进入宽容区（离判定线 ≤ 宽容值）就按住 →
          //    允许提前一点开始，不计 MISS（等压线后自动进入正确按住）
          if (!s.holdOk && !s.holdFailed && holdingRef.current && bottomEdge >= line - HOLD_EARLY_GRACE && bottomEdge < line) {
            s.holdOk = true;
          }

          // ✅ 正确按住窗口：底端已压线、顶端未到线 → 此刻按住 = 正确开始（播放开始提示音）
          if (!s.holdOk && !s.holdFailed && holdingRef.current && bottomEdge >= line && topEdge < line) {
            s.holdOk = true;
            if (settingsRef.current.sfx) pianoRef.current?.holdStartSound();
          }

          // 已正确开始但成功前松手 → MISS（变回普通音符向上反弹）
          if (s.holdOk && !holdingRef.current && !s.holdFailed && topEdge < line) {
            s.holdFailed = true;
            s.mode = 'bounce'; s.dir = -1;
            s.pending = null; s.scored = false;
            onMiss(s.noteY);
          }

          // 顶端到判定线 → 结算（一直按着 = 成功 +2 分；没按住错过 = MISS）
          if (topEdge >= line && !s.holdFailed) {
            if (s.holdOk) {
              // ✅ 长按成功：+2 分、连击+1、特效/音效/振动，变回普通音符向上反弹
              s.holdFailed = true;
              s.mode = 'bounce'; s.dir = -1;
              s.pending = null; s.scored = false;
              s.holdOk = false;
              s.score += 2;
              s.combo += 1;
              setScore(s.score);
              setCombo(s.combo);
              addFloat('+2', '#CE93D8', s.noteY);
              addBurst(s.noteY, 'hit', line);
              addActionWord('偷懒', '#AB47BC', line); // ⭐ 长按【成功命中】时显示「偷懒」大字特效（与「起」同在下判定线）
              if (settingsRef.current.sfx) pianoRef.current?.holdEndSound(); // 长按结束音
              if (settingsRef.current.vibe) vibrate([12]);
              pushProgress();
            } else {
              // 没按住（错过按住窗口）→ MISS（变回普通音符向上反弹）
              s.holdFailed = true;
              s.mode = 'bounce'; s.dir = -1;
              s.pending = null; s.scored = false;
              onMiss(s.noteY);
            }
          }
        } else {
          // 移动
          s.noteY += s.dir * spd * dt;

          // 碰到判定线 → 反弹（音符中心压线即弹，永不消失）
          if (s.dir === 1 && s.noteY >= bottom) { s.noteY = bottom; s.dir = -1; }
          else if (s.dir === -1 && s.noteY <= top) {
            s.noteY = top; s.dir = 1;
            addActionWord('蹲', '#FFB300', top); // ⭐ 到达上判定线（蹲）→ 显示「蹲」大字特效（无判定功能）
          }

          // 完全离开下方判定线的判定窗口 → 本次触线结算（没得分就 MISS）
          if (s.pending === 'bottom' && s.noteY < bottom - HIT_ZONE) {
            if (!s.scored) onMiss(bottom);
            s.pending = null; s.scored = false;
          }

          // 进入下方判定线的判定窗口 → 开始一次新的触线判定（站起）
          if (s.pending === null && s.dir === 1 && s.noteY >= bottom - HIT_ZONE && s.noteY <= bottom) {
            s.pending = 'bottom';
          }
        }

        // 达标检测：积分达到目标 → 本轮达标（音符停止，通知外层，等玩家点聊天框继续）
        if (s.score >= targetScore) {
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

        // 定期回写进度（约每 0.6s），保证随时存档都能恢复当前位置
        if (now - lastPush > 600) {
          lastPush = now;
          pushProgress();
        }
      }

      // 每帧同步渲染状态（暂停/达标后音符定格在原地）
      setNoteY(s.noteY);
      setNoteDir(s.dir);
      setNoteMode(s.mode);
      setHoldOk(s.mode === 'hold' && s.holdOk && holdingRef.current);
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
      onPointerDown={handlePointerDown}
      onPointerUp={() => { holdingRef.current = false; }}
      onPointerCancel={() => { holdingRef.current = false; }}
      onPointerLeave={() => { holdingRef.current = false; }}
      style={{
        position: 'absolute',
        inset: 0,
        overflow: 'hidden',
        userSelect: 'none', cursor: 'pointer', touchAction: 'none',
        // 淡深蓝遮罩让毛玻璃 UI 在浅色背景图上清晰
        background: 'rgba(8,20,45,0.20)',
      }}
    >
      {/* 顶部信息栏：液态玻璃卡片（与对话框同款质感），避开右上角剧本按钮
          ⭐ zIndex 12 > 暂停遮罩(11)：暂停时顶栏【浮在遮罩之上】，分数/继续/跳过按钮
          保持清晰可见可点，不会被遮罩压暗遮挡 */}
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

      {/* 上方判定线（蹲） — 12%（纯视觉，无判定功能；与下方线同款式，音符到达时显示「蹲」特效；无标签） */}
      <div style={{ position: 'absolute', left: '6%', right: '6%', top: '12%', zIndex: 2, pointerEvents: 'none' }}>
        <div style={{ height: '3px', borderRadius: '2px', background: 'rgba(255,255,255,0.85)', boxShadow: '0 0 14px rgba(255,255,255,0.45)' }} />
      </div>

      {/* 下方判定线（站起 · ↑） — 80%（判定线；命中显示「起」；打音游时聊天框隐藏，底部空间完全释放给音游） */}
      <div style={{ position: 'absolute', left: '6%', right: '6%', top: '80%', zIndex: 2, pointerEvents: 'none' }}>
        <div style={{ height: '3px', borderRadius: '2px', background: 'rgba(255,255,255,0.85)', boxShadow: '0 0 14px rgba(255,255,255,0.45)' }} />
        <div style={{ ...chipStyle, position: 'absolute', right: '2%', top: '10px' }}>
          <span style={{ color: '#7CB342' }}>↑</span> 判定线 · 站起
        </div>
      </div>

      {/* 音符：bounce=毛玻璃圆球来回反弹；hold=紫色长按音符从上方穿过判定线 */}
      {noteMode === 'hold' ? (
        <motion.div
          key="hold-note"
          initial={{ scale: 0.85, opacity: 0 }}
          animate={{ scale: 1, opacity: finished ? 0.65 : 1 }}
          transition={{ duration: 0.25 }}
          style={{
            // ⭐ 长按音符：竖直【透明玻璃长条】（更宽），顶端=noteY 向下延伸、底端先到判定线；
            //    未按住时【透明玻璃】（隐约可见），按住时整条变【绿色玻璃】；无文字标注
            position: 'absolute', left: '50%', top: noteY, // ⭐ 顶端=noteY，向下延伸到底端
            width: HOLD_BAR_W, height: HOLD_BAR_H,
            transform: 'translateX(-50%)', zIndex: 4, pointerEvents: 'none',
            borderRadius: '999px', // ⭐ 长按音条：保留之前的【两端全圆胶囊形】（不随其他 UI 改方形）
            background: holdOk
              ? 'linear-gradient(180deg, rgba(129,212,116,0.55), rgba(76,175,125,0.85))'
              : 'linear-gradient(180deg, rgba(255,255,255,0.16), rgba(255,255,255,0.05))', // ⭐ 透明玻璃
            backdropFilter: 'blur(14px)',
            WebkitBackdropFilter: 'blur(14px)',
            border: holdOk ? '2px solid rgba(178,255,178,0.95)' : '1.5px solid rgba(255,255,255,0.4)',
            boxShadow: holdOk
              ? '0 6px 22px rgba(0,0,0,0.18), 0 0 28px rgba(102,187,106,0.7), inset 0 2px 6px rgba(255,255,255,0.35)'
              : '0 4px 16px rgba(0,0,0,0.12), 0 0 18px rgba(171,71,188,0.22), inset 0 1px 4px rgba(255,255,255,0.28)',
          }}
        />
      ) : (
        <motion.div
          key="note"
          initial={{ scale: 0.85, opacity: 0, y: noteDir * 3 }} // 入场时沿运动方向轻移（无 ↑↓ 标注）
          animate={{ scale: 1, opacity: finished ? 0.65 : 1 }}
          transition={{ duration: 0.25 }}
          style={{
            // ⭐ 普通音符：纯玻璃圆球，不标注 ↑/↓（方向由运动本身表达）
            position: 'absolute', left: '50%', top: noteY - NOTE_RADIUS,
            width: NOTE_RADIUS * 2, height: NOTE_RADIUS * 2,
            transform: 'translateX(-50%)', zIndex: 4, pointerEvents: 'none',
            borderRadius: '50%',
            background: 'rgba(255,255,255,0.55)',
            backdropFilter: 'blur(16px)',
            WebkitBackdropFilter: 'blur(16px)',
            border: '1.5px solid rgba(255,255,255,0.85)',
            boxShadow: '0 6px 22px rgba(0,0,0,0.18), inset 0 2px 6px rgba(255,255,255,0.9)',
          }}
        />
      )}

      {/* 判定浮字（+1 / -扣分 / MISS） */}
      <AnimatePresence>
        {floats.map((f) => (
          <motion.div
            key={f.id}
            initial={{ opacity: 0, y: 0, scale: 0.8 }}
            animate={{ opacity: 1, y: -44, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.8 }}
            style={{
              position: 'absolute', left: '50%', top: f.y - 46,
              transform: 'translateX(-50%)', zIndex: 7, pointerEvents: 'none',
              padding: '3px 14px', borderRadius: '12px', // ⭐ 方形+圆角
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

      {/* ⭐ 蹲/起 大字动作特效：音符到达对应判定线时的动作提示（蹲=上方线 / 起=下方线命中） */}
      <AnimatePresence>
        {actionWords.map((w) => (
          <motion.div
            key={w.id}
            initial={{ opacity: 0, scale: 0.5, y: 0 }}
            animate={{ opacity: [0, 1, 1, 0], scale: [0.6, 1.15, 1, 1.1], y: -56 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.62, times: [0, 0.2, 0.7, 1] }}
            style={{
              position: 'absolute', left: '50%', top: w.y - 30,
              transform: 'translateX(-50%)', zIndex: 8, pointerEvents: 'none',
              fontSize: 'clamp(30px, calc(5 * var(--cvw)), 44px)', fontWeight: 'bold',
              color: w.color, lineHeight: 1,
              textShadow: `0 0 24px ${w.color}cc, 0 3px 10px rgba(0,0,0,0.35)`,
            }}
          >
            {w.word}
          </motion.div>
        ))}
      </AnimatePresence>

      {/* 打击特效（Phigros 风格）：命中=青色扩散环+中心闪光+星屑+判定线闪光；MISS=淡红✗ */}
      <AnimatePresence>
        {bursts.map((b) => (
          <motion.div
            key={`ring-${b.id}`}
            initial={{ scale: 0.25, opacity: 0.95 }}
            animate={{ scale: 2.2, opacity: 0 }}
            transition={{ duration: 0.42, ease: 'easeOut' }}
            style={{
              position: 'absolute', left: '50%', top: b.y - 16,
              width: 32, height: 32, transform: 'translateX(-50%)', zIndex: 5, pointerEvents: 'none',
              borderRadius: '50%',
              border: `2.5px solid ${b.kind === 'hit' ? '#4FC3F7' : 'rgba(229,115,115,0.5)'}`,
              boxShadow: `0 0 22px ${b.kind === 'hit' ? 'rgba(79,195,247,0.95)' : 'rgba(229,115,115,0.35)'}`,
            }}
          />
        ))}
      </AnimatePresence>
      <AnimatePresence>
        {bursts.filter((b) => b.kind === 'hit').map((b) => (
          <motion.div
            key={`core-${b.id}`}
            initial={{ scale: 0.4, opacity: 1 }}
            animate={{ scale: 1.35, opacity: 0 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
            style={{
              position: 'absolute', left: '50%', top: b.y - 5,
              width: 10, height: 10, transform: 'translateX(-50%)', zIndex: 5, pointerEvents: 'none',
              borderRadius: '50%', background: '#ffffff',
              boxShadow: '0 0 16px rgba(255,255,255,1)',
            }}
          />
        ))}
      </AnimatePresence>
      <AnimatePresence>
        {bursts.filter((b) => b.kind === 'hit' && b.lineY != null).map((b) => (
          <motion.div
            key={`flash-${b.id}`}
            initial={{ opacity: 0.9, scaleX: 0.35 }}
            animate={{ opacity: 0, scaleX: 1.15 }}
            transition={{ duration: 0.3, ease: 'easeOut' }}
            style={{
              position: 'absolute', left: 0, right: 0, top: (b.lineY ?? 0) - 3,
              height: 6, zIndex: 4, pointerEvents: 'none', transformOrigin: 'center',
              background: 'linear-gradient(90deg, transparent, rgba(129,212,250,0.95), transparent)',
              borderRadius: '6px', // ⭐ 判定线闪光：细横条小圆角
            }}
          />
        ))}
      </AnimatePresence>
      <AnimatePresence>
        {bursts.filter((b) => b.kind === 'hit').map((b) =>
          b.particles.map((p, i) => (
            <motion.div
              key={`p-${b.id}-${i}`}
              initial={{ opacity: 1, x: 0, y: 0, scale: 1 }}
              animate={{ opacity: 0, x: p.dx, y: p.dy, scale: 0 }}
              transition={{ duration: 0.4, ease: 'easeOut' }}
              style={{
                position: 'absolute', left: '50%', top: b.y - 3,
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
              position: 'absolute', left: '50%', top: b.y - 24,
              transform: 'translateX(-50%)', zIndex: 6, pointerEvents: 'none',
              fontSize: 'clamp(20px, calc(3 * var(--cvw)), 26px)', fontWeight: 'bold', color: '#E57373',
              textShadow: '0 0 8px rgba(229,115,115,0.4)',
            }}
          >
            ✗
          </motion.div>
        ))}
      </AnimatePresence>

      {/* 底部操作提示（毛玻璃卡片）：放在聊天框上方，不遮挡剧本聊天框 */}
      {started && !finished && (
        <div style={{
          // ⭐ 打音游时聊天框隐藏 → 操作提示直接贴近底部安全区
          position: 'absolute', bottom: 'calc(14px + env(safe-area-inset-bottom, 0px))',
          left: 'max(10px, calc(3 * var(--cvw)))', right: 'max(10px, calc(3 * var(--cvw)))',
          zIndex: 6, pointerEvents: 'none',
          display: 'flex', justifyContent: 'center',
          flexWrap: 'wrap', textAlign: 'center', ...glassCard,
        }}>
          「蹲」上方线（无判定）·「起」下方线：到下方判定线按 ↑ / 点击屏幕　·　偷懒长按 +2　·　P 暂停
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
              // ⭐ 遮罩盖住【游戏画面/音符】，但顶栏(12)浮在其上 → 层级正确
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
                // ⭐ 暂停卡片：液态玻璃（渐变透光 + 大 blur 与 saturate + 顶部高光 + 底部反光）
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
                  width: '100%', padding: '12px 0', borderRadius: '12px', // ⭐ 方形+圆角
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

      {/* 达标弹窗（毛玻璃卡片）：提示已达标，去点聊天框继续
          ⭐ 与教程卡不同：达标弹窗【不能】portal 到 body。
          原因：聊天框也在 body 根层做 portal 时会盖住弹窗，而这里要求【聊天框浮在遮罩上方】。
          聊天框渲染在画布内（zIndex 2100），而小游戏容器 zIndex 5，二者同在画布层叠上下文内直接比较；
          因此达标弹窗只要渲染在【容器内】，聊天框(2100)自然盖过容器(5) → 聊天框永远浮在遮罩之上、
          始终可见可点（「▼ 点击下方聊天框继续」才有效）。遮罩/卡片 backdrop-filter 采样的是
          容器背后已绘制的整幅游戏画面，毛玻璃效果不受影响。 */}
      <AnimatePresence>
        {finished && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            style={{
              position: 'absolute', inset: 0, zIndex: 100, // ⭐ 容器内最高层：盖过容器内所有内容；
              //    但聊天框在同层叠上下文的画布级 2100 > 容器 5 → 聊天框仍浮在其上
              display: 'flex', alignItems: 'center', justifyContent: 'center', // ⭐ 屏幕中部
              // ⭐ 全屏遮罩：压暗 + 轻微模糊背后画面，聚焦弹窗内容；
              //    不遮聊天框（聊天框在画布级更高层），聊天框照常可见可点
              background: 'rgba(8,20,45,0.45)',
              backdropFilter: 'blur(8px)',
              WebkitBackdropFilter: 'blur(8px)',
              // ⭐ 纯视觉提示：pointerEvents none → 不拦截任何点击，聊天框照常可点
              pointerEvents: 'none',
            }}
          >
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 220, damping: 16 }}
              style={{
                padding: '30px 44px', textAlign: 'center', pointerEvents: 'none',
                // ⭐ 真正的毛玻璃：低不透明度 + 大模糊 + 饱和增强 + 高光描边，
                //    背后的游戏画面/背景图会被明显虚化，透过玻璃能看到色彩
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
                  {combo >= 2 && <>　·　🔥 最高连击 {combo}</>}</>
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
          点「开始训练」/「跳过小游戏」或按 Enter/空格 开始，同时启动钢琴乐；
          卡内 ⚙ 小游戏设置可调打击音效 / 振动反馈
          ⭐ portal 到 16:9 画布 + zIndex 2000：
          教程卡必须【留在画布内】随画布一起 scale 缩放（否则在非 16:9 屏幕上
          会占满全屏、显示不全）。画布级 zIndex 2000 > 聊天框(30)/顶部按钮(20)，
          故不需要脱离画布也能盖过一切。 */}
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
                <RuleRow icon="↑" color="#7CB342">
                  音符压到【下方判定线】= <b>站起</b> → 按 ↑ / 点击屏幕 → <b>+1 分</b>（显示<b>「起」</b>特效）
                </RuleRow>
                <RuleRow icon="↓" color="#FFB300">
                  <b>上方判定线</b>（屏幕顶下方一点）<b>纯视觉提示</b>：<b>无判定功能</b>，
                  音符到达时显示<b>「蹲」</b>特效，<b>无需按键</b>
                </RuleRow>
                <RuleRow icon="⚠️" color="#E57373">
                  离判定线还有一段距离（超出命中范围）就按 → <b>直接 MISS</b>（消耗本次机会并扣分）；
                  贴线附近（≤ 命中范围）按即中
                </RuleRow>
                <RuleRow icon="🤚" color="#AB47BC">
                  <b>长按音符</b>（命中后<b>小概率触发</b>，<b>成功按完</b>时弹出<b>「偷懒」</b>提示）：
                  普通音符消失，<b>透明玻璃长条</b>从<b>屏幕最上方</b>缓缓落下（<b>速度减半</b>），
                  看它<b>底端</b>压到下方判定线时<b>按住 ↑ 或 ↓ / 长按屏幕</b>
                  （<b>提前太早按住 = MISS</b>，稍微提前一点在宽容范围内允许），一直按到<b>顶端</b>到判定线 → <b>+2 分</b>
                  并变回普通音符向上反弹；<b>中途松手 / 没按住 = MISS</b>
                </RuleRow>
                <RuleRow icon="🔥" color="#FFB300">
                  连续按中累积 <b>连击</b>：清脆打击音 + 扩散特效 + 手机振动
                  （音效/振动可在下方 ⚙ 设置里关闭）
                </RuleRow>
                <div>🎯 目标 <b>{targetScore}</b> 分，按中 <b>+1</b> 分；
                  {penalty > 0 ? <>没按中 <b>-{penalty}</b> 分</> : <>没按中不扣分</>}；
                  分数最低 0，不会扣成负数</div>
                <div>⏱ 音符在【上方判定线（蹲，纯视觉）】与【下方判定线（站起判定）】之间来回反弹：到达上方线显示<b>「蹲」</b>、命中下方线显示<b>「起」</b>，攒够目标分即完成本轮（进度可存档）</div>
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
                    flex: 1.4, padding: '12px 0', borderRadius: '12px', // ⭐ 方形+圆角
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
                    flex: 1, padding: '12px 0', borderRadius: '12px', // ⭐ 方形+圆角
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
                  : '（Enter / 空格 开始 · P / Esc 暂停 · 手机端有振动反馈 · 音乐可静音 · 打击音效/振动可关）'}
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
