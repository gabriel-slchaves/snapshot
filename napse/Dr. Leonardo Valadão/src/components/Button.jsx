import React from 'react';
import { MessageCircle } from 'lucide-react';

export default function WhatsButton({ children = 'Agendar pelo WhatsApp', className = '', small = false }) {
  return (
    <a className={`btn btn-primary ${small ? 'btn-small' : ''} ${className} animated-border`} href="#agendamento">
      <MessageCircle size={small ? 16 : 19} />
      <span>{children}</span>
    </a>
  );
}
