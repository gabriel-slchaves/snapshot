import type { ReactNode } from 'react';
import { Header } from './Header';
import { Footer } from './Footer';

export function SiteLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <a className="skip-link" href="#main">Pular para o conteúdo</a>
      <Header />
      <main id="main" tabIndex={-1}>{children}</main>
      <Footer />
    </>
  );
}
