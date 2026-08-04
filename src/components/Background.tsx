// src/components/Background.tsx
import { motion } from 'framer-motion';

interface BackgroundProps {
  src?: string;
}

export default function Background({ src: _ }: BackgroundProps) {
  return (
    <motion.div
      style={{
        position: 'absolute',
        inset: 0,
        background: 'linear-gradient(to bottom, #0391fd 0%, #3bb1ff 60%, #0391fd 100%)',
      }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5 }}
    />
  );
}