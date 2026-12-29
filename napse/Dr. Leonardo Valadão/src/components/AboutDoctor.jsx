import React from 'react';
import { motion } from 'framer-motion';
import { ClipboardCheck, HeartHandshake, Phone } from 'lucide-react';
import { cardHover, fadeUp, floatingBadge, imageReveal, staggerContainer } from '../motion/variants.js';

const qualities = [
  [Phone, 'Escuta ativa'],
  [ClipboardCheck, 'Clareza na orientação'],
  [HeartHandshake, 'Cuidado individualizado'],
];

export default function AboutDoctor() {
  return (
    <section className="about-section section" id="sobre">
      <div className="section-ornaments" aria-hidden="true" />
      <div className="container about-grid">
        <motion.div
          className="about-photo"
          variants={imageReveal}
          initial="hidden"
          animate="visible"
        >
          <img src="/assets/processed/doctor-about-clean.png" alt="Dr. Leonardo Valadão de jaleco com os braços cruzados" />
        </motion.div>
        <motion.img
          className="about-caduceus floating-icon"
          src="/assets/processed/icon-caduceus-clean.png"
          alt=""
          aria-hidden="true"
          animate={floatingBadge}
        />
        <motion.div
          className="about-copy"
          variants={staggerContainer}
          initial="hidden"
          animate="visible"
        >
          <motion.p className="section-kicker" variants={fadeUp}>
            Sobre o médico
          </motion.p>
          <motion.h2 variants={fadeUp}>Sobre o Dr. Leonardo Valadão</motion.h2>
          <motion.p variants={fadeUp}>
            Médico com foco em atendimento humanizado, domiciliar e online. Acredito na escuta ativa, no acolhimento e
            na clareza nas orientações para cuidar da sua saúde com atenção individualizada em cada etapa.
          </motion.p>
          <motion.strong className="crm-line" variants={fadeUp}>
            CRM 278975
          </motion.strong>
          <motion.div className="quality-row" variants={staggerContainer}>
            {qualities.map(([Icon, label]) => (
              <motion.div key={label} className="quality-item glass-light animated-border small" variants={fadeUp} whileHover={cardHover}>
                <span>
                  <Icon size={24} />
                </span>
                <strong>{label}</strong>
              </motion.div>
            ))}
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}
