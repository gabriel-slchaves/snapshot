import React from 'react';
import { motion } from 'framer-motion';
import { cardHover, fadeUp, staggerContainer } from '../motion/variants.js';

const steps = [
  ['/assets/processed/icon-heart-stethoscope-approved.png', 'Contato pelo WhatsApp', 'Você inicia o contato e nos conta a sua necessidade.'],
  ['/assets/processed/icon-clipboard-3d.png', 'Triagem inicial', 'Fazemos algumas perguntas para entender seu caso e indicar a melhor modalidade.'],
  ['/assets/processed/icon-preview-check.png', 'Agendamento', 'Definimos o melhor dia e horário para sua consulta.'],
  ['/assets/processed/icon-doctor-clean.png', 'Atendimento e acompanhamento', 'Consulta com atenção e orientações claras, com acompanhamento quando necessário.'],
];

const stepIcons = [
  '/assets/processed/icon-step-whatsapp.png',
  '/assets/processed/icon-step-triage.webp',
  '/assets/processed/icon-step-calendar.png',
  '/assets/processed/icon-doctor-clean.png',
];

export default function HowItWorks() {
  return (
    <section className="steps-section section" id="como-funciona">
      <motion.div
        className="container"
        variants={staggerContainer}
        initial="hidden"
        animate="visible"
      >
        <motion.p className="section-kicker center" variants={fadeUp}>
          Jornada simples
        </motion.p>
        <motion.h2 className="center-title" variants={fadeUp}>
          Como funciona
        </motion.h2>
        <div className="steps-grid">
          {steps.map(([icon, title, text], index) => (
            <motion.article className="step-card animated-border" key={title} variants={fadeUp} whileHover={cardHover}>
              <span className="step-number">{index + 1}</span>
              <img className="step-icon floating-icon" src={stepIcons[index] ?? icon} alt="" aria-hidden="true" />
              <h3>{title}</h3>
              <p>{text}</p>
            </motion.article>
          ))}
        </div>
      </motion.div>
    </section>
  );
}
