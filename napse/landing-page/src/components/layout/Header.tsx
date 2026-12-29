import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Navigation } from './Navigation';
import { ContactLink } from '../ui/ContactLink';

const logo = '/assets/brand-lockup-original.png';

export function Header() {
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [openedAt, setOpenedAt] = useState(location.pathname);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const reducedMotion = useReducedMotion();
  const menuOpen = open && openedAt === location.pathname;

  useEffect(() => {
    if (!menuOpen) return;
    document.querySelector<HTMLAnchorElement>('#mobile-navigation a')?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        toggleRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [menuOpen]);

  return (
    <header className="site-header" id="top">
      <div className="header-inner wrap">
        <Link className="brand" to="/" aria-label="Napse Digital Solutions, início">
          <img src={logo} alt="Napse Digital Solutions" width="2048" height="682" />
        </Link>
        <Navigation />
        <ContactLink className="header-contact">Conversar</ContactLink>
        <button
          className="menu-toggle"
          ref={toggleRef}
          type="button"
          aria-expanded={menuOpen}
          aria-controls="mobile-navigation"
          aria-label={menuOpen ? 'Fechar menu' : 'Abrir menu'}
          onClick={() => {
            if (menuOpen) setOpen(false);
            else {
              setOpenedAt(location.pathname);
              setOpen(true);
            }
          }}
        >
          <span /><span />
        </button>
      </div>
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            id="mobile-navigation"
            className="mobile-navigation-panel"
            initial={reducedMotion ? false : { opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: reducedMotion ? 0 : 0.24, ease: [0.32, 0.72, 0, 1] }}
          >
            <Navigation mobile onNavigate={() => setOpen(false)} />
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
