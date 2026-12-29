import React from 'react';
import { Instagram, Mail, MessageCircle } from 'lucide-react';
import Logo from './Logo.jsx';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container footer-grid">
        <div className="footer-brand">
          <Logo compact />
          <p>Cuidar de pessoas com presença, respeito e atenção é o que me move todos os dias.</p>
        </div>
        <div className="footer-center">
          <strong>CRM 278975</strong>
          <div className="socials" aria-label="Canais de contato">
            <a href="#agendamento" aria-label="WhatsApp">
              <MessageCircle size={20} />
            </a>
            <a href="#agendamento" aria-label="Instagram">
              <Instagram size={20} />
            </a>
            <a href="#agendamento" aria-label="E-mail">
              <Mail size={20} />
            </a>
          </div>
        </div>
        <div className="legal">
          <p>© 2025 Dr. Leonardo. Todos os direitos reservados.</p>
          <p>
            Este site tem caráter informativo e não substitui consulta médica. Responsável técnico: Dr. Leonardo CRM
            278975.
          </p>
        </div>
      </div>
    </footer>
  );
}
