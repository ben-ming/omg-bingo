// src/components/ChoicePanel.tsx
import { motion } from 'framer-motion';
import type { Choice } from '../types/game';

interface ChoicePanelProps {
  choices: Choice[];
  onChoice: (choice: Choice) => void;
}

export default function ChoicePanel({ choices, onChoice }: ChoicePanelProps) {
  return (
    <motion.div
      style={{ position: 'absolute', bottom: '24px', left: '24px', right: '24px', display: 'flex', justifyContent: 'center' }}
      initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
    >
      <div style={{
        width: '100%', maxWidth: '800px', height: '200px',
        display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
        padding: '16px 24px',
        background: 'rgba(255,255,255,0.35)',
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)',
        border: '1px solid rgba(255,255,255,0.6)',
        borderRadius: '24px',
        boxShadow: '0 4px 24px rgba(0,0,0,0.08), inset 0 1px 0 rgba(255,255,255,0.8)',
      }}>
        <p style={{
          color: 'rgba(0,0,0,0.35)', fontSize: '12px',
          textAlign: 'center', letterSpacing: '2px', margin: 0,
        }}>
          — 请做出选择 —
        </p>
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: '8px', padding: '8px 0' }}>
          {choices.map((choice, index) => (
            <motion.button
              key={index}
              style={{
                width: '100%', textAlign: 'center', padding: '9px 20px',
                borderRadius: '12px',
                background: 'rgba(255,255,255,0.4)',
                backdropFilter: 'blur(8px)',
                WebkitBackdropFilter: 'blur(8px)',
                color: 'rgba(0,0,0,0.7)',
                fontSize: '14px',
                border: '1px solid rgba(255,255,255,0.7)',
                cursor: 'pointer',
                boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.9)',
              }}
              onClick={() => onChoice(choice)}
              initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.08, duration: 0.2 }}
              whileHover={{ scale: 1.02, background: 'rgba(255,255,255,0.6)' }}
              whileTap={{ scale: 0.98 }}
            >
              <span style={{ color: 'rgba(0,0,0,0.25)', marginRight: '8px', fontSize: '12px' }}>{index + 1}.</span>
              {choice.text}
            </motion.button>
          ))}
        </div>
      </div>
    </motion.div>
  );
}