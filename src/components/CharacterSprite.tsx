// src/components/CharacterSprite.tsx
//
// ============================================================
// 【角色立绘组件】
// 显示角色的立绘图片，支持淡入淡出动画
//
// ⛔ 不需要改这个文件
// ✅ 添加/更换立绘图片 → 去 src/config.ts 的 SPRITES_CONFIG
// ============================================================
import { motion, AnimatePresence } from 'framer-motion';
import type { Expression } from '../types/game';

interface CharacterSpriteProps {
  src?: string;
  expression?: Expression;
  position?: 'left' | 'center' | 'right';
  visible?: boolean;
}

const positionClass = {
  left: 'left-[10%]',
  center: 'left-1/2 -translate-x-1/2',
  right: 'right-[10%]',
};

export default function CharacterSprite({
  src,
  expression = 'normal',
  position = 'center',
  visible = true,
}: CharacterSpriteProps) {
  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key={`${src}-${expression}`}
          className={`absolute ${positionClass[position]} flex items-end`}
          style={{ bottom: 'calc(18 * var(--cvh))', height: '62%', maxHeight: 'calc(70 * var(--cvh))' }}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 20 }}
          transition={{ duration: 0.3 }}
        >
          {src ? (
            <img
              src={src}
              alt="角色立绘"
              className="h-full object-contain drop-shadow-lg"
            />
          ) : (
            // 占位立绘
            <div className="w-48 h-full bg-gray-300 bg-opacity-50 rounded-t-full flex items-center justify-center">
              <span className="text-gray-500 text-sm">立绘占位</span>
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}