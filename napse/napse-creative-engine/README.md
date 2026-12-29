# Napse Creative Studio

Estúdio de criação assistido por IA. A entrada principal é uma URL de site ou perfil público: o sistema investiga a presença da empresa, compõe briefing e direção criativa automaticamente e gera os entregáveis selecionados.

## Experiência

1. Cole o endereço do site ou Instagram público.
2. Selecione identidade visual, landing page, mockups e/ou PDF.
3. Opcionalmente escolha referências visuais da biblioteca.
4. Gere. O backend executa três chamadas LLM sequenciais: auditoria da identidade existente e das referências; redesign da marca com decisões sobre logo, paleta, tipografia e DNA visual; produção da landing page e dos prompts das aplicações escolhidas.
5. Revise a proposta, refine por linguagem natural e exporte os materiais. A direção-mestre é fixa durante cada execução, mas só é aprovada por você na revisão.

A biblioteca de referências é independente das criações. O histórico e os arquivos gerados são armazenados localmente no navegador por IndexedDB.

## Capacidades de IA

- LLM principal configurável, com fallback sequencial opcional para Groq e OpenRouter.
- Gemini e outros provedores OpenAI-compatible para pesquisa sintetizada, estratégia, direção criativa e HTML da landing page.
- Cloudflare Workers AI com FLUX.1 Schnell para gerar mockups sem depender de `/images/generations`.
- Catálogo selecionável de aplicações de marca: papelaria, produtos, sinalização/ambiente e digital, incluindo cartões, papel timbrado, cadernos, livros, garrafas, canecas, tote bags, embalagens, fachadas, placas, outdoors, veículos e dispositivos.
- Prompts intermediários separados para auditoria, redesign e produção; a geração dos prompts de mockup usa cada aplicação selecionada e a direção-mestre.
- Mockup SVG local como contingência quando o provedor de imagem falha ou esgota sua cota. A interface registra um aviso distinguindo mockup vetorial local de imagem fotográfica gerada.
- Skills internas ativadas automaticamente de acordo com os entregáveis: Business Researcher, Visual Researcher, Brand Strategist, Art Director, Visual Identity Designer, Web Designer, Mockup Designer, Presentation Designer e Creative Critic.
- Playwright para captura do site e renderização do PDF.

O sistema não finge que uma integração está funcional: páginas, formulários e ações que dependem de serviços externos devem ser configurados pelo responsável da empresa. Não inventa dados comerciais, prêmios, avaliações ou funcionalidades.

## Configuração

Requer Node.js 24.x.

```bash
cp .env.example .env.local
npm install
npx playwright install chromium
npm run dev
```

Preencha as chaves no `.env.local`. O exemplo mantém Gemini como principal, com provedores alternativos opcionais:

| Variável | Finalidade |
|---|---|
| `CREATIVE_ENGINE_LLM_BASE_URL` | Base URL do provedor principal, compatível com `/chat/completions`. |
| `CREATIVE_ENGINE_LLM_API_KEY` | Chave do provedor principal (Google AI Studio no exemplo). |
| `CREATIVE_ENGINE_LLM_MODEL` | ID exato do modelo principal. |
| `CREATIVE_ENGINE_LLM_RESPONSE_FORMAT` | `json_schema` ou `json_object`. |
| `CREATIVE_ENGINE_LLM_FALLBACK_1_*` | Fallback opcional, configurado como Groq no exemplo. |
| `CREATIVE_ENGINE_LLM_FALLBACK_2_*` | Segundo fallback opcional, configurado como OpenRouter no exemplo. |
| `CREATIVE_ENGINE_IMAGE_PROVIDER` | `cloudflare` ou `openai-compatible`. |
| `CLOUDFLARE_ACCOUNT_ID` | Account ID necessário para Workers AI. |
| `CLOUDFLARE_API_TOKEN` | Token Cloudflare com permissões Workers AI Read e Workers AI Edit. |
| `CREATIVE_ENGINE_IMAGE_MODEL` | Modelo de imagem; por padrão `@cf/black-forest-labs/flux-1-schnell`. |
| `CREATIVE_ENGINE_IMAGE_STEPS` | Passos FLUX, limitados pelo backend a 1–8; padrão 4. |

### Chaves dos provedores

- Gemini: [Google AI Studio API keys](https://aistudio.google.com/apikey).
- Groq: [Groq API keys](https://console.groq.com/keys).
- OpenRouter: [OpenRouter API keys](https://openrouter.ai/settings/keys).
- Cloudflare: [Workers AI no painel Cloudflare](https://dash.cloudflare.com/?to=/:account/ai). Crie um token que permita executar Workers AI e copie o Account ID da conta.

As chaves são lidas somente no backend e não são expostas ao navegador. Nunca as envie ao Git ou inclua em arquivos versionados.

### Estratégia de cotas

- O Gemini permanece como provedor principal. A cota gratuita varia por modelo, conta e projeto.
- Groq e OpenRouter são fallbacks opcionais: só são ativados quando suas chaves e modelos estão preenchidos. Os limites gratuitos são específicos por modelo e podem mudar; consulte os painéis antes de uma produção grande.
- Cloudflare Workers AI oferece uma franquia gratuita diária de Neurons. FLUX.1 Schnell consome essa franquia conforme modelo, dimensões e passos; não é ilimitado.
- Não existe fallback que garanta disponibilidade gratuita permanente. Se todos os provedores LLM falharem, a geração informa as falhas. Se o provedor de imagem falhar, o sistema entrega mockups vetoriais locais, sem fingir que são fotografias.
- Modelos de geração fotográfica podem distorcer logotipos, letras e detalhes vetoriais mesmo quando recebem instruções precisas. Para fidelidade geométrica total, mockups fotográficos ainda precisam de composição/perspectiva com o ativo vetorial ou de templates editáveis preparados para a aplicação; o prompt sozinho não garante reprodução pixel a pixel.

Veja [docs/ai-providers.md](docs/ai-providers.md) para detalhes de configuração e diagnóstico de cotas.

## Limitações atuais

- O Instagram pode bloquear ou limitar leitura automatizada. Perfis privados, páginas de login, conteúdo protegido e stories não são extraídos. Quando a captura falha, a geração ainda pode usar URL e referências adicionadas, mas o resultado terá menos contexto.
- A biblioteca antiga é reutilizada para referências e imagens locais; ela não precisa ser associada a um projeto.
- Os dados são locais ao perfil/origem do navegador; não existe sincronização entre dispositivos.
- O PDF é renderizado com Playwright/Chromium. Instale o Chromium antes de executar.
- O redesign parte dos sinais visuais observados da própria empresa. O logo pode ser redesenhado, a paleta pode ser harmonizada com cores preservadas, derivadas e complementares, e a tipografia pode ganhar uma nova combinação; a continuidade deve estar documentada nas âncoras de DNA, não em cópia literal de cada ativo.
- A captura pública de sites mantém a validação de destinos e bloqueio de endereços privados/reservados já existentes.
- A landing page é um protótipo estático gerado por IA. Formulários, autenticação, busca, pagamentos, CRM e integrações precisam ser conectados antes de prometer operação real.

## Testes

```bash
npm test
npm run typecheck
npm run build
npm run test:e2e
```
