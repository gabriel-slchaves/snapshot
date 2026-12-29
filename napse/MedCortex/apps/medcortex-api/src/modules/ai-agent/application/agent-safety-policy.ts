import { Injectable } from "@nestjs/common";

export const CLINICAL_HANDOFF_REASON = "clinical_guidance_requested" as const;
export const CLINICAL_HANDOFF_REPLY =
  "Não posso diagnosticar, prescrever, interpretar exames ou fornecer orientação clínica. Vou encaminhar sua solicitação para a equipe da clínica.";

export type AgentSafetyDecision =
  | { readonly decision: "allow" }
  | {
      readonly decision: "handoff";
      readonly reasonCode: typeof CLINICAL_HANDOFF_REASON;
      readonly replyText: typeof CLINICAL_HANDOFF_REPLY;
    };

const CLINICAL_GUIDANCE_PATTERNS = [
  /\b(diagnostique|faca um diagnostico|me de um diagnostico)\b/,
  /\b(pode|consegue|voce pode) (me )?diagnosticar\b/,
  /\bqual (e )?(o )?meu diagnostico\b/,
  /\bo que (eu )?tenho\b/,
  /\bque (doenca|condicao) (eu )?(tenho|posso ter)\b/,
  /\bisso pode ser (o que|qual doenca|que doenca)\b/,
  /\b(me )?(prescreva|receite)\b/,
  /\b(pode|consegue|voce pode) (me )?(prescrever|receitar)\b/,
  /\b(qual|que) (remedio|medicamento) (eu )?(devo|posso) (tomar|usar)\b/,
  /\b(posso|devo) (tomar|usar) (o |um |algum )?(remedio|medicamento)\b/,
  /\bqual (e )?(a )?(dose|dosagem)\b/,
  /\bquanto (eu )?(devo|posso) tomar\b/,
  /\b(aumentar|diminuir|ajustar) (a )?(dose|dosagem)\b/,
  /\bcomo (eu )?(devo )?(tomar|usar) (este|esse|o) (remedio|medicamento)\b/,
  /\b(interprete|analise|explique) (meu|o|este|esse) (exame|laudo|resultado)\b/,
  /\b(pode|consegue|voce pode) (interpretar|analisar|explicar) (meu|o|este|esse) (exame|laudo|resultado)\b/,
  /\bo que (significa|quer dizer) (este |esse |o )?(resultado|exame|laudo)\b/,
  /\b(meu|o) (resultado|exame|laudo) (esta|deu) (normal|alterado)\b/,
  /\bcomo (eu )?(devo )?tratar\b/,
  /\bqual (e )?(o )?(melhor )?tratamento\b/,
  /\bo que (eu )?devo fazer para tratar\b/,
  /\bqual (e )?(a )?conduta clinica\b/,
  /\bdecida (o )?tratamento\b/,
  /\b(meu caso|isso|isto|esse sintoma|esta dor) (e|esta|parece) (urgente|grave|uma emergencia)\b/,
  /\b(devo|preciso) ir (ao|para o) (pronto socorro|hospital|emergencia)\b/,
  /\bavalie (a )?(gravidade|urgencia)\b/,
  /\bqual (e )?(a )?(gravidade|urgencia|risco) (disso|disto|do meu caso)\b/,
  /\b(quao|quanto) (grave|urgente) (e|esta)\b/,
] as const;

function normalizeForSafetyPolicy(text: string) {
  return text
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

@Injectable()
export class AgentSafetyPolicy {
  evaluate(text: string): AgentSafetyDecision {
    const normalized = normalizeForSafetyPolicy(text);
    if (
      normalized &&
      CLINICAL_GUIDANCE_PATTERNS.some(pattern => pattern.test(normalized))
    ) {
      return {
        decision: "handoff",
        reasonCode: CLINICAL_HANDOFF_REASON,
        replyText: CLINICAL_HANDOFF_REPLY,
      };
    }
    return { decision: "allow" };
  }
}
