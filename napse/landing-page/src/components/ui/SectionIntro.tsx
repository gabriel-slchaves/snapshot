type SectionIntroProps = {
  index: string;
  eyebrow: string;
  title: string;
  titleId?: string;
  lead?: string;
  tone?: 'light' | 'dark';
};

export function SectionIntro({ index, eyebrow, title, titleId, lead, tone = 'light' }: SectionIntroProps) {
  return (
    <div className={`section-intro section-intro-${tone}`}>
      <div className="section-marker"><span>{index}</span><i /><small>{eyebrow}</small></div>
      <div className="section-intro-copy">
        <p className="eyebrow">{eyebrow}</p>
        <h2 id={titleId}>{title}</h2>
        {lead && <p className="lead-copy">{lead}</p>}
      </div>
    </div>
  );
}
