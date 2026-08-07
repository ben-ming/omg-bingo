// src/main.tsx
//
// ============================================================
// 【程序入口】
// Vite + React 应用真正开始运行的地方。
// 这一行把 <App />（整个游戏）挂载到 index.html 里的
// <div id="root"> 上，游戏从这里启动。
// 外面包了一层 StrictMode，帮助在开发时提前暴露问题。
//
// ⛔ 完全不需要改这个文件。
// ============================================================
import { StrictMode, useState, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
// 🛡️ 兼容模式：模块加载即检测并给 <html> 加 .compat 类（配合 index.html 内联脚本首帧生效）
import './utils/compatMode';
import App from './App';

// ════════════════════════════════════════════════════════
// 💎 强制横屏 16:9 适配层（覆盖手机 / 平板 / PC）
//
// 核心思路：把整个游戏当作一张「固定的 16:9 画布」（逻辑尺寸 1280×720），
// 再用 transform: scale() 等比缩放到适应当前屏幕，居中显示。
// 这样：
//   - 游戏内部所有 100vw / 100vh / dvh 等相对单位，都基于这张固定画布
//     计算（100vw = 1280 逻辑宽、100vh = 720 逻辑高），布局永远自洽，
//     与任何设备的分辨率/比例无关 → 彻底解决手机/平板「画面不兼容」。
//   - 手机横屏、平板横屏、竖屏（尚未旋转）都能完整放入 16:9 画面，
//     上下或左右用深色背景填充居中，画面不拉伸、不错位。
//     玩家转一下手机就是标准 16:9 横屏。
//   - App.tsx 内所有 phase 分支（标题/游戏/结局/开发者）都渲染在这张
//     画布里，全部统一强制横屏 16:9。
// ════════════════════════════════════════════════════════
const LOGICAL_W = 1280;
const LOGICAL_H = 720;

function ScreenWrapper() {
  const [scale, setScale] = useState(1);

  useEffect(() => {
    const layout = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      // contain：等比缩放，确保 16:9 画布完整放进屏幕
      const s = Math.min(vw / LOGICAL_W, vh / LOGICAL_H);
      setScale(s);
    };
    layout();
    window.addEventListener('resize', layout);
    window.addEventListener('orientationchange', layout);
    return () => {
      window.removeEventListener('resize', layout);
      window.removeEventListener('orientationchange', layout);
    };
  }, []);

  return (
    <div className="landscape-shell">
      <div
        className="landscape-canvas"
        style={{
          width: LOGICAL_W,
          height: LOGICAL_H,
          // 纯 scale：flex 已居中，transform-origin:center → 缩放后保持居中
          transform: `scale(${scale})`,
        }}
      >
        <App />
      </div>
    </div>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ScreenWrapper />
  </StrictMode>
);
