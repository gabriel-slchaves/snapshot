import { Reveal } from '../components/motion/Reveal';
import { PageHero } from '../components/sections/PageHero';
import { FinalCta } from '../components/sections/FinalCta';

export function Company() {
  return <>
    <PageHero className="page-hero-company" index="06 / 07" eyebrow="EMPRESA" title={<>Engenharia digital para <em>necessidades reais de operação.</em></>} lead="A Napse Digital Solutions atua em engenharia de software, inteligência artificial, automação e integração de sistemas para empresas." />
    <section className="section company-statement" aria-label="Nosso ponto de vista"><div className="wrap company-statement-inner"><Reveal><span className="mono-label">NOSSO PONTO DE VISTA</span><p>Transformar regras de negócio em sistemas operacionais exige compreender o trabalho, desenhar a arquitetura e construir com responsabilidade.</p></Reveal></div></section>
    <section className="section responsibility-page surface-paper" aria-labelledby="company-model-title"><div className="wrap">
      <Reveal><div className="company-model-heading"><div><p className="eyebrow">MODELO DE TRABALHO</p><h2 id="company-model-title">Responsabilidades claras <em>em cada lado.</em></h2></div><p>A solução é construída em conjunto com quem conhece a operação. A empresa mantém as decisões do negócio, enquanto a Napse responde pela parte técnica conforme o escopo acordado.</p></div></Reveal>
      <div className="responsibility-ledger responsibility-ledger-page"><Reveal><article><span className="mono-label">01 / A EMPRESA</span><h3>Contexto, regras e operação.</h3><ul><li>Define regras, prioridades e decisões.</li><li>Mantém a responsabilidade pela operação empresarial.</li><li>Utiliza e administra a solução conforme o modelo acordado.</li></ul></article></Reveal><Reveal delay={0.08}><article><span className="mono-label">02 / NAPSE</span><h3>Engenharia, integração e avaliação.</h3><ul><li>Investiga a necessidade e projeta a arquitetura.</li><li>Desenvolve, integra, avalia e implanta a solução.</li><li>Assume manutenção e evolução técnica quando contratadas.</li></ul></article></Reveal></div>
    </div></section>
    <section className="company-principles"><div className="wrap company-principles-inner"><span className="mono-label">COMO PENSAMOS O TRABALHO</span><div><p>Começamos pela necessidade, não por um catálogo.</p><p>Integrações dependem de acesso, documentação e viabilidade técnica.</p><p>Manutenção e evolução técnica seguem condições contratadas.</p></div></div></section>
    <FinalCta compact />
  </>;
}
