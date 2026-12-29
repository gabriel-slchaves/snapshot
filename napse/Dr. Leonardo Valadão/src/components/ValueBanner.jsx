import React from 'react';
import { motion } from 'framer-motion';
import { cardHover, fadeUp, floatingBadge } from '../motion/variants.js';

export default function ValueBanner() {
  return (
    <section className="value-band section-transition-moss">
      <div className="container">
        <motion.div
          className="value-card glass-card-light animated-border"
          variants={fadeUp}
          initial="hidden"
          animate="visible"
          whileHover={cardHover}
        >
          <div className="value-icon-wrap" aria-hidden="true">
            <div className="wind-layer icon-wind" />
            <motion.img
              className="value-icon-3d floating-icon"
              src="/assets/processed/icon-caduceus-clean.png"
              alt=""
              animate={floatingBadge}
            />
          </div>
          <div className="value-copy">
            <h2>Atendimento médico com presença, escuta e cuidado onde você estiver.</h2>
            <p>Unimos o conforto do seu ambiente com a atenção e a praticidade que você merece.</p>
          </div>
          <div className="value-detail" aria-hidden="true" />
        </motion.div>
      </div>
    </section>
  );
}
