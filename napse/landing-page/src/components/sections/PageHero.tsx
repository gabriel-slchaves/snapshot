import type { ReactNode } from 'react';

type PageHeroProps = {
  eyebrow: string;
  title: ReactNode;
  lead: string;
  action?: ReactNode;
  index?: string;
  note?: string;
  className?: string;
};

export function PageHero({ eyebrow, title, lead, action, index, note, className = '' }: PageHeroProps) {
  return (
    <section className={`page-hero ${className}`} aria-labelledby="page-title" data-page-number={index?.slice(0, 2) ?? '01'}>
      <div className="page-hero-inner wrap">
        <div className="page-hero-meta"><span>{index ?? 'NAPSE / DIGITAL SOLUTIONS'}</span><i /><span>{eyebrow}</span></div>
        <div className="page-hero-copy">
          <p className="eyebrow">{eyebrow}</p>
          <h1 id="page-title">{title}</h1>
          <p className="page-hero-lead">{lead}</p>
          {note && <p className="page-hero-note">{note}</p>}
          {action && <div className="page-hero-action">{action}</div>}
        </div>
      </div>
      <div className="page-hero-footer wrap" aria-hidden="true"><span>ENGENHARIA APLICADA</span><span>{index ?? '01 / 07'}</span></div>
    </section>
  );
}
