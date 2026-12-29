# `web-scraper` — Agente de Web Scraping

Agente especializado em raspar dados de websites usando o NAF SDK.

## Arquitetura

Este agente utiliza o padrão `CLASSIFY_AND_ACT` do NAF SDK para:

1. **Classificar** a solicitação de scraping
2. **Rotear** para o handler apropriado
3. **Executar** o scraping com as ferramentas necessárias
4. **Armazenar** os resultados na memória

## Estrutura

```
agents/web-scraper/
├── README.md                    # Documentação
├── agent/                       # Código do agente
│   ├── __init__.py
│   ├── spec.py                  # Spec do agente (AgentSpec)
│   ├── workflow.py              # Workflow de scraping
│   └── tools/                   # Ferramentas específicas
│       ├── __init__.py
│       ├── http_client.py       # Cliente HTTP para requisições
│       └── html_parser.py       # Parser HTML/CSS
├── contracts/                   # Contratos de entrada/saída
│   ├── __init__.py
│   └── models.py                # Modelos Pydantic
└── tests/                       # Testes
    └── test_web_scraper.py
```

## Funcionalidades

- Scraping de páginas web estáticas
- Extração de dados via selectors CSS/XPath
- Tratamento de erros e retry
- Armazenamento em memória com embeddings
- Exportação para múltiplos formatos (JSON, CSV)

## Uso

```python
from naf_sdk.runtime import create_classify_and_act_graph
from web_scraper.agent.workflow import create_scraping_agent

# Criar o agente
agent = create_scraping_agent()

# Executar scraping
result = agent.invoke({"task": "Scrape https://example.com for product prices"})
```

## Status

🚧 Em desenvolvimento - Fase 1 (F0)

## Próximos passos

- [ ] Implementar cliente HTTP com timeout e retry
- [ ] Criar parser HTML com BeautifulSoup/LXML
- [ ] Definir contratos de entrada e saída
- [ ] Integrar com NAF Memory para persistência
- [ ] Criar testes unitários e de integração