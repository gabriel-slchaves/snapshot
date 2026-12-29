import { ContactLink } from '../ui/ContactLink';

export function FinalCta({ compact = false }: { compact?: boolean }) {
  return (
    <section className={`final-cta${compact ? ' final-cta-compact' : ''}`} aria-labelledby="final-cta-title">
      <div className="final-cta-inner wrap">
        <div className="section-marker"><span>↗</span><i /><small>PRÓXIMO PASSO</small></div>
        <div className="final-cta-copy">
          <p className="eyebrow">UMA CONVERSA PARA COMEÇAR</p>
          <h2 id="final-cta-title">Qual processo da sua empresa precisa de <em>uma solução melhor?</em></h2>
          <p>Conte o que sua operação precisa. Vamos entender o contexto e conversar sobre as possibilidades de engenharia.</p>
          <div className="final-cta-actions">
            <ContactLink />
            <small>A primeira conversa é gratuita. Diagnósticos técnicos aprofundados podem ter escopo e condições próprios.</small>
          </div>
        </div>
        <div className="cta-orbit" aria-hidden="true"><span /><span /><span /><b>N</b></div>
      </div>
    </section>
  );
}
