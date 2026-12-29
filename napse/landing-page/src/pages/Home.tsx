import { Link } from 'react-router-dom';
import { Reveal } from '../components/motion/Reveal';
import { FinalCta } from '../components/sections/FinalCta';
import { SectionIntro } from '../components/ui/SectionIntro';
import { ContactLink } from '../components/ui/ContactLink';
import { Arrow } from '../components/ui/Arrow';

const capabilityRows = [
  { number: '01', title: 'Agentes inteligentes', text: 'Agentes delimitados que consultam contexto, seguem regras e acionam ferramentas conforme as permissões definidas para o projeto.', to: '/engenharia-de-ia' },
  { number: '02', title: 'Automação de processos', text: 'Fluxos que coordenam etapas, condições e tarefas recorrentes entre pessoas e sistemas.', to: '/capacidades' },
  { number: '03', title: 'Integrações e workflows', text: 'Conexões entre aplicações, APIs, dados e canais, conforme acessos, documentação e viabilidade técnica.', to: '/capacidades' },
  { number: '04', title: 'Software sob medida', text: 'Interfaces, serviços e sistemas específicos quando as ferramentas existentes não atendem ao processo.', to: '/capacidades' },
];

const questions = [
  ['O que a Napse desenvolve?', 'A Napse desenvolve e implanta agentes de IA, automações, integrações, workflows e sistemas sob medida para necessidades operacionais de empresas.'],
  ['A solução é feita para os processos da minha empresa?', 'Sim. O trabalho parte do contexto, dos processos, das regras e dos sistemas existentes para definir a abordagem técnica adequada à necessidade apresentada.'],
  ['É possível integrar os sistemas que já utilizamos?', 'A possibilidade é avaliada durante o entendimento e a arquitetura. A viabilidade depende das interfaces disponíveis, documentação, permissões e condições técnicas de cada sistema.'],
  ['A Napse oferece uma plataforma de agentes pronta?', 'A oferta atual é baseada em engenharia e implantação de soluções. Não estamos apresentando um catálogo fechado ou uma plataforma multiagente como produto já disponível.'],
  ['Quem opera a solução depois da implantação?', 'A empresa continua responsável pela operação do negócio e pelas decisões do processo. A Napse responde pela parte técnica e pode assumir manutenção e evolução conforme o contrato.'],
  ['Como começa um projeto e quando há custo?', 'O primeiro passo é uma conversa gratuita para compreender a necessidade. Quando for necessária uma investigação técnica mais aprofundada, o escopo e as condições são apresentados separadamente.'],
] as const;

export function Home() {
  return (
    <>
      <section className="home-hero" aria-labelledby="home-title">
        <div className="hero-atmosphere" aria-hidden="true"><img src="/assets/waves.webp" alt="" /></div>
        <div className="hero-character-wrap" aria-hidden="true">
          <div className="character-light" />
          <img src="/assets/hero-character.webp" alt="" width="1024" height="1536" fetchPriority="high" />
          <div className="character-floor" />
        </div>
        <div className="hero-grid wrap">
          <div className="hero-copy">
            <Reveal>
              <p className="eyebrow hero-eyebrow"><i /> ESTRATÉGIA · ENGENHARIA · IMPLANTAÇÃO DE IA</p>
              <h1 id="home-title">Engenharia de IA para transformar processos em <em>capacidades operacionais.</em></h1>
              <p className="hero-lead">Unimos entendimento do negócio e engenharia para projetar, desenvolver e implantar agentes de IA, automações e integrações conectados aos processos, dados, regras e sistemas que sua empresa já utiliza.</p>
              <div className="hero-actions"><ContactLink /><Link className="button button-quiet" to="/metodo">Como trabalhamos <Arrow diagonal /></Link></div>
              <p className="hero-note">A primeira conversa é gratuita. Diagnósticos técnicos aprofundados podem ter escopo e condições próprios.</p>
            </Reveal>
          </div>
          <div className="hero-visual-caption" aria-hidden="true">
            <span className="mono-label">NAPSE / ENGINEERING</span>
            <span className="hero-visual-rule" />
            <span>Da necessidade à solução em produção</span>
          </div>
          <div className="hero-aside" aria-hidden="true"><span>01 — 07</span><i /><span>IA APLICADA À OPERAÇÃO</span></div>
        </div>
        <a className="scroll-cue" href="#contexto"><span>CONTINUE EXPLORANDO</span><i /></a>
      </section>

      <section className="section context-section surface-paper" id="contexto" aria-labelledby="context-title">
        <div className="wrap">
          <Reveal><SectionIntro index="01" eyebrow="O ponto de partida" titleId="context-title" title="O trabalho da sua empresa não acontece em uma única ferramenta." lead="Imagine um pedido que chega por um canal, exige consulta de informações, validação de regras e atualização de outro sistema. A engenharia está em conectar essas etapas sem perder contexto, controle ou tratamento de exceções." tone="dark" /></Reveal>
          <div className="process-strip" aria-label="Etapas de uma solicitação operacional">
            {[
              ['01', 'Entrada', 'Uma solicitação chega por um canal e precisa ser registrada com os dados relevantes.'],
              ['02', 'Contexto', 'Informações são reunidas a partir de fontes e sistemas disponíveis para aquele processo.'],
              ['03', 'Regras e decisão', 'Condições, permissões e critérios definem o que pode acontecer automaticamente.'],
              ['04', 'Ação e exceção', 'Uma ferramenta é atualizada; casos fora das regras seguem para avaliação humana.'],
            ].map(([index, title, text], i) => (
              <Reveal key={index} delay={i * 0.045}><article className="process-strip-item"><span className="mono-label">{index} / {i === 0 ? 'RECEBER' : i === 3 ? 'ENCAMINHAR' : 'PROCESSAR'}</span><h3>{title}</h3><p>{text}</p></article></Reveal>
            ))}
          </div>
          <div className="section-endnote"><span /> SISTEMAS CONECTADOS A UM PROCESSO, COM REGRAS E CONTROLE <span /></div>
        </div>
      </section>

      <section className="section capabilities-section" aria-labelledby="capabilities-title">
        <div className="wrap">
          <Reveal><SectionIntro index="02" eyebrow="O que construímos" titleId="capabilities-title" title="A solução certa depende do que a operação precisa." lead="A Napse combina as disciplinas de engenharia necessárias para desenvolver uma solução adequada ao processo, sem partir de um catálogo fechado." /></Reveal>
          <div className="capability-editorial">
            <div className="capability-side-note"><span className="mono-label">CAPACIDADES / 04</span><p>Engenharia sob medida<br />Integração ao contexto<br />Implantação responsável</p><Link className="text-link" to="/capacidades">Conheça as capacidades <Arrow diagonal /></Link></div>
            <div className="capability-rows">
              {capabilityRows.map((row) => (
                <Link className="capability-row" to={row.to} key={row.number}>
                  <span className="capability-number">{row.number}</span><span className="capability-row-copy"><h3>{row.title}</h3><p>{row.text}</p></span><Arrow diagonal />
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="architecture-teaser" aria-labelledby="architecture-teaser-title">
        <div className="wrap architecture-teaser-inner">
          <Reveal className="architecture-teaser-copy">
            <div className="section-marker"><span>03</span><i /><small>ARQUITETURA EM CONTEXTO</small></div>
            <p className="eyebrow">INTEGRAÇÃO E ORQUESTRAÇÃO</p>
            <h2 id="architecture-teaser-title">Inteligência que funciona <em>dentro do ambiente da empresa.</em></h2>
            <p>A arquitetura conecta processo, contexto, agentes e sistemas existentes. Integrações, permissões e regras são definidas conforme os requisitos e a viabilidade de cada projeto.</p>
            <Link className="text-link" to="/engenharia-de-ia">Explorar a arquitetura <Arrow diagonal /></Link>
          </Reveal>
          <Reveal className="teaser-diagram" delay={0.1}>
            <div className="teaser-orbit teaser-orbit-outer" /><div className="teaser-orbit teaser-orbit-inner" />
            <div className="teaser-core"><span>N</span><strong>AGENTES</strong><small>CONTEXTO + REGRAS</small></div>
            <span className="teaser-node teaser-node-top">PROCESSO</span><span className="teaser-node teaser-node-left">DADOS</span><span className="teaser-node teaser-node-right">SISTEMAS</span><span className="teaser-node teaser-node-bottom">AVALIAÇÃO</span>
            <svg viewBox="0 0 460 360" aria-hidden="true"><path d="M230 45V120 M65 180H155 M305 180H395 M230 240V315 M230 120V240" /></svg>
            <span className="diagram-label">ARQUITETURA CONCEITUAL</span>
          </Reveal>
        </div>
      </section>

      <section className="section method-preview surface-mint" aria-labelledby="method-preview-title">
        <div className="wrap method-preview-inner">
          <Reveal className="method-preview-heading">
            <div className="section-marker section-marker-dark"><span>04</span><i /><small>COMO TRABALHAMOS</small></div>
            <p className="eyebrow">PROCESSO DE ENGENHARIA</p>
            <h2 id="method-preview-title">Da necessidade à <em>solução em produção.</em></h2>
            <p>A jornada combina entendimento do negócio, estratégia de solução e engenharia. Cada etapa produz decisões e artefatos que orientam a próxima, conforme o escopo contratado.</p>
            <Link className="button button-dark" to="/metodo">Conheça o método <Arrow /></Link>
          </Reveal>
          <ol className="method-preview-list">
            {['Discovery', 'Estratégia e arquitetura', 'Build e integração', 'Go-live e avaliação', 'Operação e evolução'].map((item, index) => <Reveal key={item} delay={index * 0.035}><li><span className="mono-label">{String(index + 1).padStart(2, '0')}</span><span>{item}</span><i /></li></Reveal>)}
          </ol>
        </div>
      </section>

      <section className="section responsibility-section" aria-labelledby="responsibility-title">
        <div className="wrap">
          <Reveal><SectionIntro index="05" eyebrow="Autonomia e responsabilidade" titleId="responsibility-title" title="O negócio continua nas suas mãos. A engenharia fica com a Napse." lead="A solução é construída em conjunto com quem conhece a operação. Cada parte mantém responsabilidades claras antes, durante e depois da implantação." /></Reveal>
          <div className="responsibility-ledger">
            <article><span className="mono-label">01 / SUA EMPRESA</span><h3>O contexto e as decisões do negócio.</h3><ul><li>Define regras, prioridades e decisões.</li><li>Mantém o contexto e a responsabilidade pela operação empresarial.</li><li>Utiliza e administra a solução conforme o modelo acordado.</li></ul></article>
            <article><span className="mono-label">02 / NAPSE</span><h3>A construção e a responsabilidade técnica.</h3><ul><li>Investiga a necessidade e projeta a arquitetura.</li><li>Desenvolve, integra, avalia e implanta a solução.</li><li>Assume manutenção e evolução técnica quando contratadas.</li></ul></article>
          </div>
          <p className="responsibility-footnote">Operação de negócio e engenharia técnica têm papéis distintos, definidos com clareza desde o início do trabalho.</p>
        </div>
      </section>

      <section className="section faq-section surface-paper" aria-labelledby="faq-title">
        <div className="wrap faq-layout">
          <Reveal><div className="section-marker section-marker-dark"><span>06</span><i /><small>ANTES DE COMEÇAR</small></div><p className="eyebrow">PERGUNTAS FREQUENTES</p><h2 id="faq-title">O que você precisa saber <em>antes de conversar.</em></h2><p className="lead-copy">A primeira conversa é um espaço para entender a necessidade, o contexto e os próximos passos possíveis.</p></Reveal>
          <div className="faq-list">
            {questions.map(([question, answer], index) => <Reveal key={question} delay={index * 0.03}><details className="faq-item"><summary><span>{question}</span><i aria-hidden="true" /></summary><div className="faq-answer"><p>{answer}</p></div></details></Reveal>)}
          </div>
        </div>
      </section>
      <FinalCta />
    </>
  );
}
