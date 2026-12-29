import { Reveal } from '../components/motion/Reveal';
import { MethodTimeline } from '../components/sections/MethodTimeline';
import { PageHero } from '../components/sections/PageHero';
import { FinalCta } from '../components/sections/FinalCta';

export function Method() {
  return <>
    <PageHero className="page-hero-method" index="04 / 07" eyebrow="MÉTODO DE ENGENHARIA" title={<>Da necessidade à <em>solução em produção.</em></>} lead="A jornada combina entendimento do negócio, estratégia de solução e engenharia. Cada etapa produz decisões e artefatos que orientam a próxima, conforme o escopo contratado." />
    <section className="section method-page-section" aria-labelledby="method-title"><div className="wrap"><Reveal><div className="method-page-heading"><div><p className="eyebrow">CICLO DE VIDA</p><h2 id="method-title">Cinco etapas, <em>um processo conectado.</em></h2></div><p>Selecione uma etapa para ver seu papel no percurso. Entregáveis e atividades variam conforme o escopo acordado.</p></div></Reveal><Reveal><MethodTimeline /></Reveal></div></section>
    <section className="surface-paper method-output-section"><div className="wrap method-output-inner"><div><span className="mono-label">AO LONGO DO TRABALHO</span><h2>Decisões claras antes de avançar.</h2></div><p>Objetivos, dependências, responsabilidades técnicas e critérios são considerados ao definir cada etapa. O go-live segue os requisitos e as condições estabelecidos para o projeto.</p></div></section>
    <FinalCta compact />
  </>;
}
