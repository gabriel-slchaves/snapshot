import React from 'react';
import { motion } from 'framer-motion';
import { ShieldCheck } from 'lucide-react';
import WhatsButton from './Button.jsx';
import { fadeUp, imageReveal, staggerContainer } from '../motion/variants.js';

export default function FinalCTA() {
  return (
    <section className="cta-section section" id="contato">
      <div className="container">
        <motion.div
          className="final-cta glass-card animated-border"
          variants={staggerContainer}
          initial="hidden"
          animate="visible"
        >
          <motion.div className="cta-copy" variants={staggerContainer}>
            <motion.p className="section-kicker" variants={fadeUp}>
              Atendimento com tranquilidade
            </motion.p>
            <motion.h2 variants={fadeUp}>
              Agende seu atendimento com mais <span>conforto e tranquilidade.</span>
            </motion.h2>
            <motion.p variants={fadeUp}>
              Atendimento sujeito à disponibilidade de agenda e avaliação da modalidade mais adequada para cada caso.
            </motion.p>
            <motion.div className="cta-actions" variants={fadeUp}>
              <WhatsButton>Quero agendar pelo WhatsApp</WhatsButton>
            </motion.div>
            <motion.small variants={fadeUp}>
              <ShieldCheck size={17} />
              Em casos de urgência ou emergência, procure um serviço de pronto atendimento.
            </motion.small>
          </motion.div>
          <motion.div className="cta-image" variants={imageReveal}>
            <img src="/assets/doctor-cta-cutout.png" alt="Dr. Leonardo Valadão segurando o estetoscópio" />
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}
