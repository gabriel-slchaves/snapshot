import { motion, useReducedMotion } from 'motion/react';
import type { ReactNode } from 'react';
import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

export function PageTransition({ children }: { children: ReactNode }) {
  const reducedMotion = useReducedMotion();
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: reducedMotion ? 'instant' : 'smooth' });
    document.title = pageTitles[pathname] ?? pageTitles['/'];
    document.getElementById('main')?.focus();
  }, [pathname, reducedMotion]);

  return (
    <motion.div
      className="route-page"
      initial={reducedMotion ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={reducedMotion ? { opacity: 1 } : { opacity: 0, y: -4 }}
      transition={{ duration: reducedMotion ? 0 : 0.24, ease: [0.23, 1, 0.32, 1] }}
    >
      {children}
    </motion.div>
  );
}

const pageTitles: Record<string, string> = {
  '/': 'Engenharia de IA para capacidades operacionais | Napse',
  '/capacidades': 'Capacidades de engenharia | Napse',
  '/engenharia-de-ia': 'Engenharia de IA | Napse',
  '/metodo': 'Método de trabalho | Napse',
  '/demonstracoes': 'Demonstrações conceituais | Napse',
  '/empresa': 'Empresa | Napse Digital Solutions',
  '/contato': 'Contato | Napse Digital Solutions',
};
