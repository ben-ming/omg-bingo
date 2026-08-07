// src/utils/compatMode.ts
// ============================================================
// 【兼容模式（Compat Mode）】
// 用于规避部分安卓 WebView / 国产浏览器 的 GPU 合成层 bug：
//   - 症状：局部黑屏、元素内容扩散/渗出、玻璃模糊(backdrop-filter)渲染异常
//   - 触发源：大元素强制合成层(will-change) + 大阴影 + 圆角裁切 + backdrop-filter 组合
//
// 开启方式（优先级从高到低）：
//   1. URL 参数 ?compat=1 / ?compat=0  —— 本次会话强制（调试/远程排查用）
//   2. 开发者菜单手动开关（localStorage 记忆）—— 持久生效
//   3. 自动检测：安卓 + WebView / 套壳 / 国产系统浏览器 标记 → 自动开
//
// 开启后给 <html> 加 .compat 类，index.css 会：
//   - 关闭所有 backdrop-filter（避免整屏重光栅 / blur 渲染 bug）
//   - 把带 backdrop-filter 的元素统一降级为深色实底 + 白字（保证可读）
// 音游（MultiTrackRhythmGame）也会据此关闭粒子/高亮特效、降低特效并发。
// ============================================================

const COMPAT_KEY = 'omg-bingo-compat-mode';
const COMPAT_EVENT = 'omg-bingo:compat-change';

/** 自动检测：安卓 + WebView / 套壳 / 国产系统浏览器（基于安卓 WebView 内核，合成层 bug 高发） */
function detectCompatAuto(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent;
  if (!/Android/i.test(ua)) return false;
  return /(wv|WebView|MicroMessenger|TBS|X5|HUAWEI|OPPO|vivo|XiaoMi|MiuiBrowser|Redmi|honor|baiduboxapp|UCBrowser|Quark|SamsungBrowser)/i.test(ua);
}

/** URL 参数强制值（?compat=1 / ?compat=0） */
function readUrlForce(): boolean | null {
  try {
    const v = new URLSearchParams(window.location.search).get('compat');
    if (v === '1') return true;
    if (v === '0') return false;
  } catch { /* ignore */ }
  return null;
}

/** localStorage 手动开关 */
function readStored(): boolean | null {
  try {
    const v = localStorage.getItem(COMPAT_KEY);
    if (v === '1') return true;
    if (v === '0') return false;
  } catch { /* ignore */ }
  return null;
}

/** 计算当前是否兼容模式（优先级：URL > localStorage > 自动检测） */
function compute(): boolean {
  const url = readUrlForce();
  if (url !== null) return url;
  const stored = readStored();
  if (stored !== null) return stored;
  return detectCompatAuto();
}

let current = compute();

/** 应用 .compat 类到 <html>（React 挂载前后都生效） */
function applyClass() {
  if (typeof document === 'undefined') return;
  document.documentElement.classList.toggle('compat', current);
}

// 模块加载即应用（配合 index.html 内联脚本，首帧渲染前已生效）
applyClass();

/** 读取当前是否兼容模式 */
export function isCompatMode(): boolean {
  return current;
}

/** 手动开关兼容模式（写入 localStorage 持久化，并广播变化） */
export function setCompatEnabled(v: boolean): void {
  try { localStorage.setItem(COMPAT_KEY, v ? '1' : '0'); } catch { /* ignore */ }
  current = v;
  applyClass();
  try { window.dispatchEvent(new CustomEvent(COMPAT_EVENT)); } catch { /* ignore */ }
}

/** 订阅兼容模式变化（返回取消订阅函数） */
export function subscribeCompat(fn: () => void): () => void {
  window.addEventListener(COMPAT_EVENT, fn);
  return () => window.removeEventListener(COMPAT_EVENT, fn);
}
