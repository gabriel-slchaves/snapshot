# Inventário de componentes e rotas

## Rotas

| Rota | Página | Composição principal |
|---|---|---|
| `/` | `Home` | Hero cinematográfico, contexto operacional, capacidades em lista, teaser de arquitetura, método, responsabilidades, FAQ e conversão. |
| `/capacidades` | `Capabilities` | Quatro disciplinas como entradas editoriais com relação de origem/destino. |
| `/engenharia-de-ia` | `AIEngineering` | Diagrama conceitual interativo com explicações de cada camada e governança. |
| `/metodo` | `Method` | Cinco etapas selecionáveis com explicação e qualificações de escopo. |
| `/demonstracoes` | `Demonstrations` | Simulação local fictícia, eventos e ponto de revisão humana. |
| `/empresa` | `Company` | Posicionamento institucional e registro de responsabilidades. |
| `/contato` | `Contact` | Conversa inicial, destino conhecido de WhatsApp e orientação de pauta. |

## Componentes compartilhados

- **Layout:** `Header`, `Navigation`, `Footer`, `SiteLayout`, `PageTransition`.
- **Movimento:** `Reveal` e transição de rota reduzida conforme preferência do sistema.
- **Seções:** `PageHero`, `FinalCta`, `ArchitectureDiagram`, `MethodTimeline`.
- **UI:** `Arrow`, `SectionIntro`, `ContactLink`.

## Estados interativos

- Cabeçalho: rota atual, menu recolhido/aberto, link em hover/focus e botão com resposta de estado.
- Arquitetura: sete camadas selecionáveis e detalhe textual adjacente.
- Método: cinco etapas com `aria-pressed` e detalhe contextual.
- Demonstração: aguarda/execução concluída e confirmação humana pendente de decisão.
- FAQ: perguntas colapsadas e expandidas usando elemento nativo.
- Links: CTA de WhatsApp mantém o destino utilizado na homepage V5.

## Ativos servidos pelo build

| Arquivo | Uso | Procedência e preservação |
|---|---|---|
| `brand-lockup-original.png` | Header e footer | PNG original transparente; não recortado nem reconstruído. |
| `hero-character.webp` | Composição do hero | Derivado transparente descrito no manifesto do repositório. |
| `waves.webp` | Atmosfera do hero | Arte de ondas existente, servida como fundo compositivo. |
| `favicon.png` | Ícone de navegador | Emblema Napse listado no manifesto. |
| `og-cover.jpg` | Compartilhamento social | Capa existente; a URL absoluta continua pendente do domínio de publicação. |

Os cinco arquivos em `public/assets/` são cópias byte a byte de `assets/`. `assets/asset-manifest.json` e `assets/SOURCE-CHECKSUMS.sha256.txt` permanecem intactos.
