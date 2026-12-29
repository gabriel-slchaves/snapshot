# Decisões de design

Data: 7 de dezembro de 2026

## Auditoria da versão anterior

A homepage V5 em HTML, CSS e JavaScript já tinha uma hierarquia útil: posicionamento no hero, contexto do processo, quatro disciplinas, arquitetura conceitual, método em cinco etapas, responsabilidades, FAQ e CTA. O logo oficial, a personagem com transparência e a paleta escura davam unidade de marca. A captura inicial está em `review/captures/baseline-v5-1440.png`.

Os principais limites eram a experiência concentrada numa única rota, o movimento de scroll discreto e a arquitetura apresentada apenas como ilustração não selecionável. A navegação apontava para âncoras, sem páginas próprias para explicar capacidade, arquitetura, método e empresa. Parte da sequência era tecnicamente correta, mas não oferecia feedback nem contexto interativo.

## Divergência de direção

| Direção | Ganho | Custo ou risco |
|---|---|---|
| A. Engineering Editorial | Tipografia, conteúdo e diagramas ajudam a comunicar rigor sem competir com o conteúdo. | Sozinha poderia reduzir a presença do personagem e perder a energia de campanha que diferencia a marca. |
| B. Living Systems | Fluxos e conexões tornam visíveis orquestração, regras e integração. | Repetir diagramas em todas as páginas faria a experiência parecer uma demonstração de produto pronta. |
| C. Cinematic Intelligence | O ativo de personagem da Napse permite um hero distintivo, com atmosfera e profundidade. | Se extrapolada, a estética vira espetáculo de IA e enfraquece a clareza operacional. |

## Direção escolhida

**Cinematic Technology Editorial** combina A e C na homepage, usando B apenas onde a arquitetura do conteúdo pede. A fotografia participa do hero escuro e deixa a área esquerda ao texto; superfícies de papel iluminam informação e dão pausa visual. Páginas internas preservam o mesmo cabeçalho, grid tipográfico e ritmo de índice, mas escolhem um corpo específico: lista editorial para capacidades, diagrama interativo para engenharia de IA, timeline para método, bancada simulada para demonstrações, statement e ledger para empresa, composição direta para contato.

Essa distribuição faz a página parecer uma campanha proprietária sem atribuir à Napse um produto ou integrações que ela não afirma possuir. Linhas e estados são funcionais: ordenam disciplinas, conectam etapas, registram a simulação e revelam contexto.

## Identidade e hierarquia

- Foram usados os nove tokens oficiais fornecidos neste trabalho, incluindo fundos e superfícies V2. Isso prevalece sobre a palette do Design Kit V1 nas instruções antigas do repositório.
- Verde luminoso identifica ações, linhas, estados selecionados e a voz visual da Napse. Fundos permanecem em ink/forest; superfícies claras seguem `paper` e as duas variantes pale.
- Manrope governa display, Inter governa leitura e controles, DM Mono aparece em índices e metadados.
- O lockup horizontal original foi servido sem crop nem filtro. A personagem e ondas continuam sem alteração de arquivo.
- Display expressivo fica reservado a títulos de entrada de página e momentos narrativos; conteúdo operacional usa corpo e linhas compactas.

## Decisões de conteúdo e interação

- As sete rotas pedidas recebem corpo e título próprios, sem inventar histórico, clientes, resultados, certificações ou capacidade de produção.
- O mapa de arquitetura lista entrada, contexto, políticas, runtime, ferramentas, revisão humana e avaliação. Os botões atualizam uma explicação adjacente, de forma que o diagrama também faz sentido sem animação.
- A simulação é local, contém exemplos fictícios e termina em um ponto de revisão humana. Não faz chamadas nem declara uma integração real.
- O método preserva as cinco etapas e as qualificações contratuais.
- O destino de WhatsApp é o mesmo link usado pela versão anterior; precisa ser conferido pelo responsável antes da publicação.
- `noindex,nofollow` permanece no documento da aplicação.

## Referências visuais consultadas

O levantamento combinou as metodologias documentadas no playbook com a leitura de experiências atuais como [Creative Technology Studio](https://creativetechnology.studio/) e [E2T Code](https://e2tcode.com/en/). Os princípios aproveitados são o vínculo explícito entre engenharia e experiência, a tipografia editorial e o uso de movimento para orientar. Os layouts não foram copiados.
