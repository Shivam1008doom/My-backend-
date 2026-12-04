import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useEffect, useState } from 'react';

interface EntranceFlashProps {
  triggerKey?: string | number;
}

export function EntranceFlash({ triggerKey = 'initial' }: EntranceFlashProps) {
  const prefersReducedMotion = useReducedMotion();
  const [visible, setVisible] = useState(!prefersReducedMotion);

  useEffect(() => {
    if (prefersReducedMotion) {
      setVisible(false);
      return;
    }
    setVisible(true);
    const timer = window.setTimeout(() => {
      setVisible(false);
    }, 950);
    return () => window.clearTimeout(timer);
  }, [triggerKey, prefersReducedMotion]);

  if (prefersReducedMotion) return null;

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key={triggerKey}
          initial={{ opacity: 1 }}
          animate={{ opacity: 0 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.75, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
          className="fixed inset-0 z-50 pointer-events-none flex items-center justify-center bg-[#050309]"
          aria-hidden="true"
        >
          <motion.div
            initial={{ scale: 0.65, opacity: 0.35 }}
            animate={{ scale: 1.85, opacity: 0 }}
            transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
            className="w-72 h-72 rounded-full bg-radial from-purple-500/45 via-fuchsia-600/20 to-transparent blur-2xl"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.94, letterSpacing: '0.32em' }}
            animate={{ opacity: [0, 1, 0], scale: 1.02, letterSpacing: '0.22em' }}
            transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
            className="absolute font-display text-xl sm:text-2xl font-semibold text-purple-100 uppercase tracking-[0.22em]"
          >
            Vespera Vault
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
