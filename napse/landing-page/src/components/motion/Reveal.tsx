import { motion, useReducedMotion } from 'motion/react';
import type { ReactNode } from 'react';

type RevealProps = {
  children: ReactNode;
  className?: string;
  delay?: number;
  once?: boolean;
};

export function Reveal({ children, className, delay = 0, once = true }: RevealProps) {
  const reducedMotion = useReducedMotion();
  const canRevealOnScroll = typeof window !== 'undefined'
    && 'IntersectionObserver' in window
    && !reducedMotion;
  return (
    <motion.div
      className={className}
      initial={canRevealOnScroll ? { opacity: 0, y: 18 } : false}
      whileInView={canRevealOnScroll ? { opacity: 1, y: 0 } : undefined}
      viewport={{ once, amount: 0.12, margin: '0px 0px -5% 0px' }}
      transition={{ duration: reducedMotion ? 0 : 0.58, delay: reducedMotion ? 0 : delay, ease: [0.23, 1, 0.32, 1] }}
    >
      {children}
    </motion.div>
  );
}
