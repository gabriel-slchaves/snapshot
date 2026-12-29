import { Reveal } from '../components/motion/Reveal';
import { ArchitectureDiagram } from '../components/sections/ArchitectureDiagram';
import { PageHero } from '../components/sections/PageHero';
import { FinalCta } from '../components/sections/FinalCta';

export function AIEngineering() {
  return <>
    <PageHero className="page-hero-ai" index="03 / 07" eyebrow="ENGENHARIA DE IA" title={<>Sistemas agênticos com <em>contexto, limites e avaliação.</em></>} lead="Inteligência artificial aplicada exige mais do que um modelo. É preciso conectar contexto e políticas às ferramentas, com critérios de avaliação e pontos de revisão adequados ao processo." />
    <section className="section ai-architecture-section" aria-labelledby="ai-architecture-title"><div className="wrap">
      <Reveal><div className="architecture-page-heading"><div><p className="eyebrow">UM SISTEMA OPERACIONAL</p><h2 id="ai-architecture-title">Do sinal à ação, com <em>controle em cada camada.</em></h2></div><p>Explore os componentes. Esta visualização descreve uma arquitetura possível, não uma integração ativa nem uma configuração padrão.</p></div></Reveal>
      <Reveal><ArchitectureDiagram /></Reveal>
    </div></section>
    <section className="section governance-section surface-paper" aria-labelledby="governance-title"><div className="wrap governance-layout"><Reveal><div className="section-marker section-marker-dark"><span>02</span><i /><small>OPERAÇÃO RESPONSÁVEL</small></div><p className="eyebrow">POLÍTICAS E GOVERNANÇA</p><h2 id="governance-title">Capacidade sem perder <em>limites e supervisão.</em></h2><p className="lead-copy">Regras do negócio, permissões, critérios de revisão e avaliação são parte do desenho do sistema. O escopo final depende das necessidades e dos requisitos acordados.</p></Reveal><div className="governance-list">{[
      ['CONTEXTO', 'Dados e informações disponíveis para o fluxo definido.'],
      ['POLÍTICAS', 'Regras, permissões e limites acordados para o projeto.'],
      ['REVISÃO', 'Encaminhamento humano para exceções ou casos definidos.'],
      ['AVALIAÇÃO', 'Critérios para examinar o comportamento esperado e orientar ajustes.'],
    ].map(([label, text], i) => <Reveal key={label} delay={i * 0.04}><div className="governance-row"><span className="mono-label">0{i + 1} / {label}</span><p>{text}</p></div></Reveal>)}</div></div></section>
    <FinalCta compact />
  </>;
}
