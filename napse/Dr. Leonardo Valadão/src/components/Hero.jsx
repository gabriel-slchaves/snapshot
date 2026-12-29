import React from 'react';
import { motion } from 'framer-motion';
import { CalendarDays, CheckCircle2, HeartHandshake, LockKeyhole, ShieldCheck, Sparkles } from 'lucide-react';
import WhatsButton from './Button.jsx';
import { fadeUp, floatingBadge, imageReveal, scaleSoft, staggerContainer } from '../motion/variants.js';

const trustBadges = [
  [HeartHandshake, 'Atendimento humanizado'],
  [ShieldCheck, 'Consulta segura'],
  [LockKeyhole, 'Sigilo médico e privacidade'],
];

export default function Hero() {
  return (
    <section className="hero" id="inicio">
      <div className="medical-lines hero-lines" aria-hidden="true" />
      <div className="container hero-grid">
        <motion.div className="hero-copy" variants={staggerContainer} initial="hidden" animate="visible">
          <motion.p className="eyebrow" variants={fadeUp}>
            <Sparkles size={16} />
            Dr. Leonardo Valadão • CRM 278975
          </motion.p>
          <motion.h1 className="hero-title" variants={fadeUp}>
            Medicina humanizada no <span>conforto do seu lar.</span>
          </motion.h1>
          <motion.p className="hero-text" variants={fadeUp}>
            Atendimento médico domiciliar e online com acolhimento, praticidade e orientação clara para cuidar da sua
            saúde com presença e tranquilidade.
          </motion.p>
          <motion.div className="hero-actions" variants={fadeUp}>
            <WhatsButton />
            <a className="btn btn-secondary animated-border" href="#modalidades">
              Conhecer modalidades
            </a>
          </motion.div>

          <motion.form className="appointment-card glass-light animated-border" variants={scaleSoft} id="agendamento">
            <div className="form-heading">
              <span className="icon-tile">
                <CalendarDays size={22} />
              </span>
              <div>
                <h3>Agende sua consulta</h3>
                <p>Preencha seus dados e retornaremos com a melhor orientação.</p>
              </div>
            </div>
            <div className="form-grid">
              <input aria-label="Nome completo" placeholder="Nome completo" />
              <input aria-label="WhatsApp" placeholder="WhatsApp" />
              <select aria-label="Escolha a modalidade de atendimento" defaultValue="">
                <option value="" disabled>
                  Escolha a modalidade de atendimento
                </option>
                <option>Atendimento domiciliar</option>
                <option>Atendimento online</option>
              </select>
            </div>
            <button type="button" className="btn btn-primary btn-form">
              Quero agendar minha consulta
            </button>
          </motion.form>

          <motion.div className="trust-badges" variants={fadeUp}>
            {trustBadges.map(([Icon, label]) => (
              <span key={label} className="glass-light animated-border">
                <Icon size={21} />
                {label}
              </span>
            ))}
          </motion.div>
        </motion.div>

        <motion.div className="hero-visual" variants={imageReveal} initial="hidden" animate="visible">
          <motion.div className="hero-doctor-card" whileHover={{ y: -4 }}>
            <div className="hero-note glass-light animated-border">
              <CheckCircle2 size={18} />
              <span>Domiciliar e online</span>
            </div>
            <img
              className="hero-doctor"
              src="/assets/processed/dr-hero-cutout.png"
              alt="Dr. Leonardo Valadão sorrindo de jaleco branco"
            />
            <motion.div className="crm-card glass-light animated-border" animate={floatingBadge}>
              <ShieldCheck size={34} />
              <span>CRM</span>
              <strong>278975</strong>
            </motion.div>
            <motion.img
              className="hero-heart floating-icon"
              src="/assets/processed/icon-heart-stethoscope-approved.png"
              alt=""
              aria-hidden="true"
              animate={floatingBadge}
            />
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}
