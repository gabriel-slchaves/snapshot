import { Reveal } from '../components/motion/Reveal';
import { PageHero } from '../components/sections/PageHero';
import { ContactLink } from '../components/ui/ContactLink';

export function Contact() {
  return <>
    <PageHero className="page-hero-contact" index="07 / 07" eyebrow="CONTATO" title={<>Vamos entender o processo que precisa de <em>uma solução melhor.</em></>} lead="Conte um pouco sobre a necessidade da sua empresa. A primeira conversa é gratuita e serve para compreender o contexto e discutir próximos passos." action={<ContactLink>Conversar pelo WhatsApp</ContactLink>} />
    <section className="section contact-section"><div className="wrap contact-layout"><Reveal><div className="contact-primary"><span className="mono-label">CONVERSA INICIAL / SEM CUSTO</span><h2>Comece pelo desafio <em>da operação.</em></h2><p>Falamos sobre o processo, as regras envolvidas e os sistemas existentes. Se for necessário um diagnóstico técnico mais aprofundado, seu escopo e suas condições são apresentados separadamente.</p><ContactLink>Conversar pelo WhatsApp</ContactLink><p className="contact-destination">O botão abre uma conversa com a Napse no WhatsApp.</p></div></Reveal><Reveal delay={0.08}><aside className="contact-aside"><span className="mono-label">PARA A CONVERSA</span><h3>O que ajuda a começar</h3><ul><li>Qual processo está envolvido?</li><li>Em que etapa há mais esforço ou espera?</li><li>Quais ferramentas participam hoje?</li><li>Que resultado operacional você procura?</li></ul><p>Não é necessário ter a solução definida. O entendimento do contexto faz parte do primeiro passo.</p></aside></Reveal></div></section>
  </>;
}
