export const easePremium = [0.22, 1, 0.36, 1];

export const fadeUp = {
  hidden: { opacity: 0, y: 32, filter: 'blur(8px)' },
  visible: {
    opacity: 1,
    y: 0,
    filter: 'blur(0px)',
    transition: { duration: 0.8, ease: easePremium },
  },
};

export const fadeIn = {
  hidden: { opacity: 0, filter: 'blur(8px)' },
  visible: {
    opacity: 1,
    filter: 'blur(0px)',
    transition: { duration: 0.72, ease: easePremium },
  },
};

export const staggerContainer = {
  hidden: { opacity: 1 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
      delayChildren: 0.15,
    },
  },
};

export const scaleSoft = {
  hidden: { opacity: 0, scale: 0.96, filter: 'blur(10px)' },
  visible: {
    opacity: 1,
    scale: 1,
    filter: 'blur(0px)',
    transition: { duration: 0.9, ease: easePremium },
  },
};

export const imageReveal = {
  hidden: { opacity: 0, y: 38, scale: 0.975, filter: 'blur(12px)' },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    filter: 'blur(0px)',
    transition: { duration: 0.95, ease: easePremium },
  },
};

export const cardHover = {
  y: -6,
  scale: 1.015,
  transition: { duration: 0.35, ease: easePremium },
};

export const floatingBadge = {
  y: [0, -8, 0],
  transition: { duration: 5.8, repeat: Infinity, ease: 'easeInOut' },
};
