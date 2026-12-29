# `naf-cli`

Developer CLI for the internal NAF SDK.

Initial cut uses Python stdlib `argparse` only. The CLI reads shared contracts
from core packages and does not own orchestration logic.

## Agentes plugáveis

```powershell
naf agents list --root .
naf agents show local_assistant_v0 --root .
naf agents run local_assistant_v0 `
  --catalog-root . `
  --workspace-root .. `
  --prompt "Analise o contexto aprovado." `
  --provider lm_studio `
  --model google/gemma-4-e4b
```

`--provider` e `--model` são escolhas por execução. Os perfis atualmente
declarados são `lm_studio` e `ollama`; ambos permanecem restritos a loopback.
