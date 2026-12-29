import { useState } from 'react';
import { methodPhases } from '../../content/method-phases';

export function MethodTimeline() {
  const [active, setActive] = useState(0);
  const phase = methodPhases[active]!;

  return (
    <div className="method-module">
      <ol className="method-steps" aria-label="Etapas do método de engenharia">
        {methodPhases.map((item, index) => (
          <li key={item.title} className={active === index ? 'is-active' : ''}>
            <button type="button" aria-pressed={active === index} onClick={() => setActive(index)}>
              <span className="method-index">{String(index + 1).padStart(2, '0')}</span>
              <span className="method-step-line" aria-hidden="true" />
              <span className="method-label">{item.label}</span>
              <strong>{item.title}</strong>
            </button>
          </li>
        ))}
      </ol>
      <div className="method-detail" aria-live="polite" aria-atomic="true">
        <span className="mono-label">ETAPA {String(active + 1).padStart(2, '0')} / 05</span>
        <div><p className="eyebrow">{phase.label}</p><h3>{phase.title}</h3><p>{phase.text}</p></div>
        <span className="method-active-mark" aria-hidden="true">↗</span>
      </div>
    </div>
  );
}
