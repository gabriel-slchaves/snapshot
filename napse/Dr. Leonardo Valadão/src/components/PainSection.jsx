import React from 'react';
import { motion } from 'framer-motion';
import { Clock3, Heart, HeartHandshake, Home, MessageCircle, UserRoundCheck } from 'lucide-react';
import { cardHover, fadeUp, imageReveal, staggerContainer } from '../motion/variants.js';

const pains = [
  ['Dificuldade para sair de casa ou se locomover.', Clock3],
  ['Rotina corrida e falta de tempo.', UserRoundCheck],
  ['Dúvidas sobre sua saúde e necessidade de orientação inicial.', MessageCircle],
  ['Busca por um atendimento humanizado e com escuta de verdade.', HeartHandshake],
  ['Preferência por ser atendido no conforto do seu lar.', Home],
];

export default function PainSection() {
  return (
    <section className="dark-section section pain-section section-transition-dark" id="situacoes">
      <div className="container pain-grid">
        <motion.div
          className="pain-media"
          variants={imageReveal}
          initial="hidden"
          animate="visible"
        >
          <div className="scrubs-card glass-card animated-border">
            <img src="/assets/processed/doctor-scrubs.webp" alt="Dr. Leonardo Valadão de scrubs com estetoscópio" />
          </div>
          <img className="pain-caduceus" src="/assets/icon-caduceus-soft.webp" alt="" aria-hidden="true" />
        </motion.div>
        <motion.div
          className="section-copy light-copy"
          variants={staggerContainer}
          initial="hidden"
          animate="visible"
        >
          <motion.p className="section-kicker" variants={fadeUp}>
            Escuta, clareza e presença
          </motion.p>
          <motion.h2 variants={fadeUp}>
            Você já passou por alguma dessas <span>situações?</span>
          </motion.h2>
          <motion.ul className="pain-list" variants={staggerContainer}>
            {pains.map(([text, Icon]) => (
              <motion.li key={text} variants={fadeUp}>
                <span>
                  <Icon size={18} />
                </span>
                {text}
              </motion.li>
            ))}
          </motion.ul>
          <motion.div className="care-callout glass-card animated-border" variants={fadeUp} whileHover={cardHover}>
            <Heart size={44} />
            <strong>Cuidar da saúde não precisa ser impessoal, cansativo ou distante.</strong>
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}
