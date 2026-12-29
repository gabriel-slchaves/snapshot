import { useState, type CSSProperties } from 'react';

const nodes = [
  { id: 'entrada', label: 'Entrada', meta: '01 / SINAL', x: 2, y: 10, detail: 'Uma solicitação entra pelo canal acordado e recebe uma estrutura que permite tratar seus dados relevantes.' },
  { id: 'contexto', label: 'Contexto', meta: '02 / DADOS', x: 20, y: 10, detail: 'As informações necessárias são reunidas a partir das fontes disponíveis e autorizadas para aquele processo.' },
  { id: 'politicas', label: 'Políticas', meta: '03 / CONTROLE', x: 38, y: 10, detail: 'Regras de negócio, permissões e limites definem o que pode seguir e quando uma decisão pede revisão.' },
  { id: 'runtime', label: 'Runtime', meta: '04 / ORQUESTRAÇÃO', x: 56, y: 10, detail: 'O runtime coordena o fluxo e o uso de ferramentas segundo a arquitetura definida para o projeto.' },
  { id: 'ferramentas', label: 'Ferramentas', meta: '05 / AÇÃO', x: 74, y: 10, detail: 'APIs e sistemas podem ser acionados conforme acesso, documentação e viabilidade técnica.' },
  { id: 'revisao', label: 'Revisão humana', meta: '06 / EXCEÇÃO', x: 74, y: 68, detail: 'Casos ambíguos ou fora dos limites definidos podem ser encaminhados a uma pessoa para avaliação.' },
  { id: 'avaliacao', label: 'Avaliação', meta: '07 / APRENDIZADO', x: 38, y: 68, detail: 'Critérios acordados ajudam a avaliar o comportamento e orientar ajustes durante o ciclo do projeto.' },
];

export function ArchitectureDiagram() {
  const [selected, setSelected] = useState(nodes[0]!);

  return (
    <div className="architecture-module">
      <div className="architecture-stage" aria-label="Fluxo conceitual de um sistema agêntico">
        <svg className="architecture-routes" viewBox="0 0 1000 420" preserveAspectRatio="none" aria-hidden="true">
          <path d="M100 108H830 C875 108 890 128 890 172V262 C890 292 870 308 830 308H470" />
          <path className="route-return" d="M470 308 C390 308 340 278 340 236V162 C340 132 320 108 280 108" />
          <circle cx="100" cy="108" r="4" /><circle cx="830" cy="308" r="4" />
        </svg>
        {nodes.map((node, index) => (
          <button
            className={`architecture-node${selected.id === node.id ? ' is-selected' : ''}`}
            key={node.id}
            type="button"
            style={{ '--node-x': `${node.x}%`, '--node-y': `${node.y}%` } as CSSProperties}
            aria-pressed={selected.id === node.id}
            onClick={() => setSelected(node)}
          >
            <span className="architecture-node-index">{String(index + 1).padStart(2, '0')}</span>
            <span className="architecture-node-copy"><small>{node.meta}</small><strong>{node.label}</strong></span>
            <span className="architecture-node-port" aria-hidden="true" />
          </button>
        ))}
      </div>
      <div className="architecture-detail" aria-live="polite" aria-atomic="true">
        <span className="mono-label">CAMADA {String(nodes.indexOf(selected) + 1).padStart(2, '0')}</span>
        <div><h3>{selected.label}</h3><p>{selected.detail}</p></div>
        <span className="architecture-status"><i /> VISÃO CONCEITUAL</span>
      </div>
      <p className="diagram-caption">A estrutura visual é conceitual. Componentes, conexões e controles variam conforme os requisitos e a viabilidade de cada projeto.</p>
    </div>
  );
}
