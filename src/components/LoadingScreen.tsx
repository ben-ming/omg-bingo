// src/components/LoadingScreen.tsx
//
// ============================================================
// 【开机加载画面】
// 游戏一打开最先显示这屏：把所有外链资源（背景图/立绘）下载并缓存，
// 全部就绪后才进入标题画面 → 之后完全离线运行。
//
// 渲染在 16:9 画布内（App 里 assetsReady=false 时返回本组件），
// 风格与全局统一：液态玻璃卡片 + 进度条 + 状态文字。
// ============================================================

import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';

interface LoadingScreenProps {
  loaded: number; // 已下载资源数
  total: number;  // 资源总数
  done: boolean;  // 是否全部就绪
}

export default function LoadingScreen({ loaded, total, done }: LoadingScreenProps) {
  const pct = total > 0 ? Math.round((loaded / total) * 100) : 0;

  // 平滑进度：内部从 0 滚动到目标 pct（缓存命中秒加载时也能看到进度条走动）
  const [displayPct, setDisplayPct] = useState(0);
  useEffect(() => {
    if (done) { setDisplayPct(100); return; }
    if (displayPct >= pct) return;
    const timer = setInterval(() => {
      setDisplayPct((prev) => {
        const step = Math.max(1, Math.round((pct - prev) / 10));
        return Math.min(pct, prev + step);
      });
    }, 30);
    return () => clearInterval(timer);
  }, [pct, displayPct, done]);

  return (
    <div style={{
      width: '100%', height: '100%', overflow: 'hidden', position: 'relative',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: 'linear-gradient(to bottom, #0391fd 0%, #3bb1ff 60%, #0391fd 100%)',
    }}>
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.4 }}
        style={{
          width: 'min(440px, calc(70 * var(--cvw)))',
          padding: '30px 36px', textAlign: 'center', borderRadius: '24px',
          // 液态玻璃卡片（与 DialogBox / TitleScreen 同款设计语言）
          background: 'linear-gradient(135deg, rgba(255,255,255,0.30), rgba(255,255,255,0.12))',
          backdropFilter: 'blur(32px) saturate(1.8)',
          WebkitBackdropFilter: 'blur(32px) saturate(1.8)',
          border: '1px solid rgba(255,255,255,0.6)',
          boxShadow: '0 8px 40px rgba(0,0,0,0.25), inset 0 1px 0 rgba(255,255,255,0.85)',
        }}
      >
        {/* 加载动画：旋转圆环（未完成时显示） */}
        {!done && (
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ repeat: Infinity, duration: 1.1, ease: 'linear' }}
            style={{
              width: 'clamp(28px, calc(4 * var(--cvw)), 40px)',
              height: 'clamp(28px, calc(4 * var(--cvw)), 40px)',
              margin: '0 auto 16px',
              border: '3px solid rgba(255,255,255,0.35)',
              borderTopColor: '#ffffff',
              borderRadius: '50%',
            }}
          />
        )}

        {/* 游戏名 */}
        <div style={{
          fontSize: 'clamp(26px, calc(5 * var(--cvw)), 40px)',
          fontWeight: 'bold', color: '#fff', textShadow: '0 2px 12px rgba(0,0,0,0.25)',
          marginBottom: '6px',
        }}>
          秋日之交
        </div>

        {/* 状态文字 */}
        <div style={{
          fontSize: 'clamp(13px, calc(2 * var(--cvw)), 15px)',
          color: 'rgba(255,255,255,0.92)', marginBottom: '20px',
        }}>
          {done
            ? '✅ 全部就绪，可完全离线游玩'
            : `正在下载资源 ${Math.min(loaded, total)} / ${total}`}
        </div>

        {/* 进度条 */}
        <div style={{
          height: '12px', borderRadius: '999px', overflow: 'hidden',
          background: 'rgba(255,255,255,0.25)',
          border: '1px solid rgba(255,255,255,0.45)',
        }}>
          <motion.div
            animate={{ width: `${done ? 100 : displayPct}%` }}
            transition={{ type: 'spring', stiffness: 120, damping: 20 }}
            style={{
              height: '100%', borderRadius: '999px',
              background: 'linear-gradient(90deg, #81D4FA, #ffffff)',
            }}
          />
        </div>

        {/* 进度数字 + 说明 */}
        <div style={{
          marginTop: '10px',
          fontSize: 'clamp(12px, calc(1.8 * var(--cvw)), 14px)',
          color: 'rgba(255,255,255,0.78)',
        }}>
          {done
            ? '现在可完全离线游玩（断网刷新也能打开）'
            : `正在从图床下载图片 ${pct}% · 仅首次需要联网，之后离线`}
        </div>
      </motion.div>
    </div>
  );
}
