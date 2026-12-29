import { Arrow } from './Arrow';

export const WHATSAPP_URL = 'https://wa.me/5518991657817';

export function ContactLink({ className = 'button button-primary', children = 'Conversar sobre meu projeto' }: { className?: string; children?: string }) {
  return (
    <a className={className} href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer">
      <span>{children}</span><Arrow />
    </a>
  );
}
