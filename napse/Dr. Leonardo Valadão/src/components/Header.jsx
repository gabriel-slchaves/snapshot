import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Menu } from 'lucide-react';
import Logo from './Logo.jsx';
import WhatsButton from './Button.jsx';
import { staggerContainer } from '../motion/variants.js';

const navLinks = [
  ['Início', '#inicio'],
  ['Sobre', '#sobre'],
  ['Modalidades', '#modalidades'],
  ['Como funciona', '#como-funciona'],
  ['Contato', '#contato'],
];

export default function Header() {
  const [hidden, setHidden] = useState(false);
  const lastScrollY = useRef(0);

  useEffect(() => {
    const handleScroll = () => {
      const currentScrollY = window.scrollY;
      const scrollingDown = currentScrollY > lastScrollY.current;

      setHidden(scrollingDown && currentScrollY > 90);
      lastScrollY.current = Math.max(currentScrollY, 0);
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <motion.header
      className={`site-header${hidden ? ' is-hidden' : ''}`}
      initial={{ opacity: 0, y: -16, filter: 'blur(8px)' }}
      animate={hidden ? { opacity: 0, y: -28, filter: 'blur(8px)' } : { opacity: 1, y: 0, filter: 'blur(0px)' }}
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
    >
      <motion.div className="container header-inner" variants={staggerContainer}>
        <Logo />
        <nav className="nav-links" aria-label="Navegação principal">
          {navLinks.map(([label, href]) => (
            <a key={label} href={href}>
              {label}
            </a>
          ))}
        </nav>
        <WhatsButton small />
        <button className="menu-button" aria-label="Abrir menu">
          <Menu size={22} />
        </button>
      </motion.div>
    </motion.header>
  );
}
