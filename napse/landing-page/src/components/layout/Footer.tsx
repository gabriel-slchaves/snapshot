import { Link } from 'react-router-dom';
import { navigationItems } from './navigation-items';

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="footer-main wrap">
        <div className="footer-branding">
          <Link className="brand footer-brand" to="/" aria-label="Napse Digital Solutions, início">
            <img src="/assets/brand-lockup-original.png" alt="Napse Digital Solutions" width="2048" height="682" loading="lazy" />
          </Link>
          <p>Engenharia de IA, agentes inteligentes e soluções para ampliar a capacidade operacional de empresas.</p>
        </div>
        <nav className="footer-nav" aria-label="Navegação do rodapé">
          {navigationItems.map(({ to, label }) => <Link key={to} to={to}>{label}</Link>)}
        </nav>
      </div>
      <div className="footer-bottom wrap">
        <span>© {new Date().getFullYear()} Napse Digital Solutions</span>
        <span>Inteligência em movimento. Engenharia com precisão.</span>
        <a href="#top">Voltar ao topo ↑</a>
      </div>
    </footer>
  );
}
