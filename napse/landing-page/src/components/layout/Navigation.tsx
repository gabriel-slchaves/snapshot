import { NavLink } from 'react-router-dom';
import { navigationItems } from './navigation-items';

type NavigationProps = { onNavigate?: () => void; mobile?: boolean };

export function Navigation({ onNavigate, mobile = false }: NavigationProps) {
  return (
    <nav className={mobile ? 'navigation navigation-mobile' : 'navigation'} aria-label={mobile ? 'Navegação mobile' : 'Navegação principal'}>
      {navigationItems.map((item) => (
        <NavLink key={item.to} to={item.to} end={'end' in item && item.end} onClick={onNavigate}>
          {item.label}
        </NavLink>
      ))}
    </nav>
  );
}
