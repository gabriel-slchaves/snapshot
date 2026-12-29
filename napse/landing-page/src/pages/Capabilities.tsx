import { Link } from 'react-router-dom';
import { Reveal } from '../components/motion/Reveal';
import { PageHero } from '../components/sections/PageHero';
import { FinalCta } from '../components/sections/FinalCta';
import { Arrow } from '../components/ui/Arrow';

const capabilities = [
  { n: '01', code: 'INTELLIGENCE / AGENTS', title: 'Agentes inteligentes', text: 'Agentes delimitados que consultam contexto, seguem regras e acionam ferramentas conforme as permissões definidas para o projeto.', from: 'Contexto, políticas e avaliação', to: 'Ações delimitadas e rastreáveis', href: '/engenharia-de-ia' },
  { n: '02', code: 'PROCESS / AUTOMATION', title: 'Automação de processos', text: 'Fluxos que coordenam etapas, condições e tarefas recorrentes entre pessoas e sistemas, com tratamento previsto para exceções.', from: 'Etapas e condições de negócio', to: 'Fluxos coordenados e avaliáveis', href: '/metodo' },
  { n: '03', code: 'SYSTEMS / INTEGRATION', title: 'Integrações e workflows', text: 'Conexões entre aplicações, APIs, dados e canais, conforme acessos, documentação e viabilidade técnica.', from: 'Aplicações e fontes disponíveis', to: 'Sistemas conectados ao processo', href: '/engenharia-de-ia' },
  { n: '04', code: 'SOFTWARE / PRODUCT', title: 'Software sob medida', text: 'Interfaces, serviços e sistemas específicos quando as ferramentas existentes não atendem ao processo.', from: 'Requisitos e contexto operacional', to: 'Componentes construídos para o uso', href: '/contato' },
];

export function Capabilities() {
  return <>
    <PageHero className="page-hero-capabilities" index="02 / 07" eyebrow="CAPACIDADES DE ENGENHARIA" title={<>Tecnologia moldada pelo <em>trabalho que precisa acontecer.</em></>} lead="A Napse combina software, inteligência artificial, automação e integração para atender processos reais de empresas." />
    <section className="section capability-page-section" aria-label="Disciplinas de engenharia"><div className="wrap">
      <div className="capability-page-lede"><span className="mono-label">04 DISCIPLINAS / UMA ABORDAGEM</span><p>O ponto de partida é a necessidade da operação. A solução pode combinar uma ou mais capacidades, de acordo com o processo e as condições do projeto.</p></div>
      <div className="capability-entries">{capabilities.map((item, index) => <Reveal key={item.n} delay={index * 0.04}><article className="capability-entry" id={`capability-${item.n}`}><span className="capability-entry-index">{item.n}</span><div className="capability-entry-main"><p className="eyebrow">{item.code}</p><h2>{item.title}</h2><p className="capability-entry-text">{item.text}</p><Link className="text-link" to={item.href}>Saiba mais <Arrow diagonal /></Link></div><div className="capability-transformation"><span className="mono-label">DE</span><p>{item.from}</p><i /><span className="mono-label">PARA</span><p>{item.to}</p></div></article></Reveal>)}</div>
    </div></section>
    <section className="surface-paper capability-principle"><div className="wrap capability-principle-inner"><span className="mono-label">PRINCÍPIO DE ENGENHARIA</span><p>A abordagem técnica começa pelo processo e pelas suas regras. Ferramentas entram quando são adequadas ao problema.</p></div></section>
    <FinalCta compact />
  </>;
}
