# Napse Digital Solutions Landing Page

Landing page institucional da Napse Digital Solutions, reconstruída em React, TypeScript e Vite. A aplicação organiza a comunicação em sete páginas institucionais, preservando posicionamento, conteúdo, paleta e ativos de marca já presentes no repositório.

## Rotas

- /, início
- /capacidades
- /engenharia-de-ia
- /metodo
- /demonstracoes
- /empresa
- /contato

## Executar localmente

Instale as dependências com npm install e inicie o desenvolvimento com npm run dev. O servidor Vite informa o endereço local. Para criar o build, use npm run build. Em seguida, confira o build com npm run preview -- --host 127.0.0.1 --port 4174.

## Validação

Use npm run typecheck, npm run lint e npm run validate. Para QA no navegador, mantenha o preview na porta 4174 e execute npm run qa:browser. O runner usa Playwright e o Chrome instalado; defina CHROME_PATH quando o executável estiver em outro local. Os screenshots e resultados são registrados em review/captures/ e review/browser-qa-results.json.

## Identidade, assets e conteúdo

A paleta e as famílias tipográficas ficam em src/styles/tokens.css. O logo original, o personagem, as ondas, o favicon e a capa social foram copiados sem processamento para public/assets, com hashes comparáveis às fontes em assets. Consulte assets/asset-manifest.json e docs/design/COMPONENT-INVENTORY.md para procedência e uso.

O CTA mantém o destino existente do WhatsApp: https://wa.me/5518991657817. A primeira conversa continua indicada como gratuita, e diagnósticos técnicos aprofundados podem ter escopo e condições próprios. A empresa cliente mantém as regras e a operação de negócio; manutenção técnica segue o que for contratado. Demonstrações permanecem identificadas como simulações.

## Documentos de design

O playbook de design, as decisões, o sistema de movimento, o inventário de componentes e o relatório de QA ficam em docs/design/.

## Estado de publicação

A meta noindex,nofollow foi mantida enquanto o site está em revisão. Não foram alterados domínio nem publicação. Nenhum commit, push ou deploy foi realizado.

Os arquivos estáticos da V5 original, incluindo script.js e styles/homepage-v5.css, permanecem no repositório como referência histórica e não entram no build React.
