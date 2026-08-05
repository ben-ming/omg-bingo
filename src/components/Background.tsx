// src/components/Background.tsx
//
// ============================================================
// 【背景组件】
// 显示游戏背景图片
//
// ⛔ 不需要改这个文件
// ✅ 添加/更换背景图 → 去 src/config.ts 的 BACKGROUNDS_CONFIG
// ============================================================
import { motion, AnimatePresence } from 'framer-motion';

interface BackgroundProps {
  src?: string; // 图片 URL，undefined 时显示默认蓝色渐变
}

export default function Background({ src }: BackgroundProps) {
  return (
    <div style={{ position: 'absolute', inset: 0 }}>
      {/* 默认蓝色渐变（永远在最底层，没图时就看这个）*/}
      <div style={{
        position: 'absolute', inset: 0,
        background: 'linear-gradient(to bottom, #0391fd 0%, #3bb1ff 60%, #0391fd 100%)',
      }} />

      {/* 背景图片层（有图才显示，切换时淡入淡出）*/}
      <AnimatePresence>
        {src && (
          <motion.img
            key={src}
            src={src}
            alt="游戏背景"
            style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5 }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
