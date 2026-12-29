import React, { useEffect } from 'react';
import GlobalBackground from './components/GlobalBackground.jsx';
import Header from './components/Header.jsx';
import Hero from './components/Hero.jsx';
import PainSection from './components/PainSection.jsx';
import ValueBanner from './components/ValueBanner.jsx';
import Modalities from './components/Modalities.jsx';
import AboutDoctor from './components/AboutDoctor.jsx';
import HowItWorks from './components/HowItWorks.jsx';
import FinalCTA from './components/FinalCTA.jsx';
import Footer from './components/Footer.jsx';

export default function App() {
  useEffect(() => {
    const cards = Array.from(document.querySelectorAll('.animated-border'));

    const moveGlow = (event) => {
      const card = event.currentTarget;
      const rect = card.getBoundingClientRect();
      const x = ((event.clientX - rect.left) / rect.width) * 100;
      const y = ((event.clientY - rect.top) / rect.height) * 100;
      card.style.setProperty('--x', `${x}%`);
      card.style.setProperty('--y', `${y}%`);
      card.style.setProperty('--mouse-x', `${x}%`);
      card.style.setProperty('--mouse-y', `${y}%`);
    };

    const resetGlow = (event) => {
      event.currentTarget.style.setProperty('--x', '50%');
      event.currentTarget.style.setProperty('--y', '50%');
      event.currentTarget.style.setProperty('--mouse-x', '50%');
      event.currentTarget.style.setProperty('--mouse-y', '50%');
    };

    cards.forEach((card) => {
      card.addEventListener('pointermove', moveGlow);
      card.addEventListener('pointerleave', resetGlow);
    });

    return () => {
      cards.forEach((card) => {
        card.removeEventListener('pointermove', moveGlow);
        card.removeEventListener('pointerleave', resetGlow);
      });
    };
  }, []);

  return (
    <>
      <GlobalBackground />
      <Header />
      <main className="site-main">
        <Hero />
        <PainSection />
        <ValueBanner />
        <Modalities />
        <AboutDoctor />
        <HowItWorks />
        <FinalCTA />
      </main>
      <Footer />
    </>
  );
}
