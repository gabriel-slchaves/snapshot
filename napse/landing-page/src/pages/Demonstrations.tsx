import { useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Reveal } from '../components/motion/Reveal';
import { PageHero } from '../components/sections/PageHero';
import { FinalCta } from '../components/sections/FinalCta';

const simulationSteps = [
  { name: 'Solicitação recebida', detail: 'Dados estruturados para análise local.', state: 'RECEBIDO' },
  { name: 'Contexto reunido', detail: 'Informações de exemplo associadas ao pedido simulado.', state: 'CONTEXTO' },
  { name: 'Políticas verificadas', detail: 'Regras de demonstração avaliadas sem sistemas externos.', state: 'VERIFICADO' },
  { name: 'Revisão humana', detail: 'Uma pessoa confirma a próxima ação para este cenário.', state: 'AGUARDANDO' },
];

export function Demonstrations() {
  const [running, setRunning] = useState(false);
  const reducedMotion = useReducedMotion();
  return <>
    <PageHero className="page-hero-demo" index="05 / 07" eyebrow="DEMONSTRAÇÕES" title={<>Uma ideia de fluxo, <em>tornada visível.</em></>} lead="Demonstrações conceituais mostram como uma sequência pode funcionar. São simulações locais para ilustrar o comportamento, sem conexão com sistemas ou dados de produção." note="AMBIENTE DEMONSTRATIVO · DADOS FICTÍCIOS" />
    <section className="section demonstration-section" aria-labelledby="simulation-title"><div className="wrap">
      <Reveal><div className="demo-heading"><div><p className="eyebrow">SIMULAÇÃO 01 / TRIAGEM OPERACIONAL</p><h2 id="simulation-title">Solicitação recebida.<br /><em>Próximo passo orientado.</em></h2></div><div className="demo-disclaimer"><i /><p>Simulação local. Nenhum serviço externo é consultado ou atualizado.</p></div></div></Reveal>
      <Reveal><div className="demo-workbench"><div className="demo-topbar"><span className="demo-window-dots"><i /><i /><i /></span><span>NAPSE / PROCESS SIMULATOR</span><span className="demo-mode"><i /> MODO SIMULADO</span></div>
        <div className="demo-workbench-body"><div className="demo-input-panel"><span className="mono-label">ENTRADA / EXEMPLO</span><div className="demo-request"><span>REQ-001</span><p>Cliente solicita atualização cadastral e informa um novo endereço de entrega.</p><small>CANAL: FORMULÁRIO · PRIORIDADE: NORMAL</small></div><button className="button button-primary demo-run" type="button" onClick={() => setRunning((value) => !value)}>{running ? 'Reiniciar simulação' : 'Executar demonstração'}<span aria-hidden="true">↗</span></button><p className="demo-button-note">O exemplo roda apenas nesta página.</p></div>
          <div className="demo-log-panel" aria-live="polite"><div className="demo-log-head"><span className="mono-label">REGISTRO DE EVENTOS</span><span>{running ? 'EXECUÇÃO CONCLUÍDA' : 'AGUARDANDO EXECUÇÃO'}</span></div><ol className="demo-log">{simulationSteps.map((step, index) => <motion.li key={step.name} className={running ? 'is-complete' : ''} initial={false} animate={{ opacity: running ? 1 : 0.46, x: running ? 0 : -4 }} transition={{ duration: reducedMotion ? 0 : 0.22, delay: running ? index * 0.09 : 0 }}><span className="demo-log-index">0{index + 1}</span><span className="demo-log-copy"><strong>{step.name}</strong><small>{running ? step.detail : 'Será exibido quando a simulação começar.'}</small></span><span className="demo-log-state">{running ? step.state : '—'}</span></motion.li>)}</ol><div className="demo-review"><span className="review-mark">H</span><div><small>PONTO DE CONTROLE</small><p>Confirmação humana antes da ação no sistema.</p></div><span className="demo-review-state">{running ? 'REVISÃO' : 'PENDENTE'}</span></div></div>
        </div><div className="demo-bottomline"><span>AMOSTRA CONCEITUAL / 001</span><span>SEM DADOS DE PRODUÇÃO · SEM INTEGRAÇÕES REAIS</span></div>
      </div></Reveal>
      <p className="demo-legal-note">Os nomes, solicitações, eventos e resultados exibidos são fictícios. Esta página não representa uma integração, produto pronto ou serviço conectado.</p>
    </div></section>
    <FinalCta compact />
  </>;
}
