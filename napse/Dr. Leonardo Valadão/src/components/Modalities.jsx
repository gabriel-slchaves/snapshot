import React from 'react';
import { motion } from 'framer-motion';
import { cardHover, fadeUp, staggerContainer } from '../motion/variants.js';

const modalities = [
  {
    icon: '/assets/processed/icon-house-approved.png',
    title: 'Atendimento domiciliar',
    text: 'Consulta médica no conforto do seu lar, ideal para idosos, famílias e pessoas com dificuldade de locomoção.',
    tags: ['Idosos', 'Famílias', 'Dificuldade de locomoção'],
  },
  {
    icon: '/assets/icon-online-care.webp',
    title: 'Atendimento online',
    text: 'Consulta por videochamada, com praticidade e segurança. Ideal para retornos, dúvidas e análise de exames.',
    tags: ['Retornos', 'Análise de exames', 'Praticidade'],
  },
];

export default function Modalities() {
  return (
    <section className="dark-section section modalities-section section-transition-dark" id="modalidades">
      <motion.div
        className="container"
        variants={staggerContainer}
        initial="hidden"
        animate="visible"
      >
        <motion.p className="section-kicker center" variants={fadeUp}>
          Modalidades
        </motion.p>
        <motion.h2 className="center-title" variants={fadeUp}>
          Como você pode ser atendido
        </motion.h2>
        <div className="modalities-grid">
          {modalities.map(({ icon, title, text, tags }) => (
            <motion.article className="service-card glass-card animated-border" key={title} variants={fadeUp} whileHover={cardHover}>
              <div className="service-icon-wrap">
                <span className="icon-orbit" aria-hidden="true" />
                <img className="service-icon floating-icon" src={icon} alt="" aria-hidden="true" />
              </div>
              <h3>{title}</h3>
              <p>{text}</p>
              <div className="tags">
                {tags.map((tag) => (
                  <span key={tag}>{tag}</span>
                ))}
              </div>
            </motion.article>
          ))}
        </div>
      </motion.div>
    </section>
  );
}
