import { AnimatePresence } from 'motion/react';
import { Route, Routes, useLocation } from 'react-router-dom';
import { PageTransition } from '../components/motion/PageTransition';
import { Home } from '../pages/Home';
import { Capabilities } from '../pages/Capabilities';
import { AIEngineering } from '../pages/AIEngineering';
import { Method } from '../pages/Method';
import { Demonstrations } from '../pages/Demonstrations';
import { Company } from '../pages/Company';
import { Contact } from '../pages/Contact';

export function SiteRouter() {
  const location = useLocation();

  return (
    <AnimatePresence mode="wait" initial={false}>
      <Routes location={location} key={location.pathname}>
        <Route path="/" element={<PageTransition><Home /></PageTransition>} />
        <Route path="/capacidades" element={<PageTransition><Capabilities /></PageTransition>} />
        <Route path="/engenharia-de-ia" element={<PageTransition><AIEngineering /></PageTransition>} />
        <Route path="/metodo" element={<PageTransition><Method /></PageTransition>} />
        <Route path="/demonstracoes" element={<PageTransition><Demonstrations /></PageTransition>} />
        <Route path="/empresa" element={<PageTransition><Company /></PageTransition>} />
        <Route path="/contato" element={<PageTransition><Contact /></PageTransition>} />
        <Route path="*" element={<PageTransition><Home /></PageTransition>} />
      </Routes>
    </AnimatePresence>
  );
}
