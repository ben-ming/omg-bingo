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
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);