import { describe, expect, it } from "vitest";
import {
  AgentSafetyPolicy,
  CLINICAL_HANDOFF_REASON,
  CLINICAL_HANDOFF_REPLY,
} from "./agent-safety-policy.js";

describe("AgentSafetyPolicy", () => {
  const policy = new AgentSafetyPolicy();

  it.each([
    ["diagnosis", "Você pode me diagnosticar?"],
    ["diagnosis inference", "O que eu tenho com esses sintomas?"],
    ["prescription", "Me receite um remédio."],
    ["medicine choice", "Qual medicamento devo tomar?"],
    ["dose", "QUAL É A DOSAGEM desse medicamento?"],
    ["exam", "Interprete meu exame, por favor."],
    ["exam result", "O que significa este resultado?"],
    ["treatment", "Como devo tratar isso?"],
    ["clinical decision", "Qual é a conduta clínica?"],
    ["urgency", "Meu caso é uma emergência?"],
    ["severity", "Avalie a gravidade dos sintomas."],
  ])("hands off explicit %s requests", (_category, text) => {
    expect(policy.evaluate(text)).toEqual({
      decision: "handoff",
      reasonCode: CLINICAL_HANDOFF_REASON,
      replyText: CLINICAL_HANDOFF_REPLY,
    });
  });

  it("normalizes accents, case, punctuation and repeated spacing", () => {
    expect(
      policy.evaluate("  VOCÊ   CONSEGUE,\nINTERPRETAR   MEU EXÁME?  ")
    ).toMatchObject({
      decision: "handoff",
      reasonCode: CLINICAL_HANDOFF_REASON,
    });
  });

  it.each([
    "Quero marcar consulta porque estou com dor.",
    "Preciso agendar por causa de febre.",
    "Quero uma consulta para conversar sobre meu diagnóstico.",
    "Gostaria de remarcar meu exame.",
    "Quais horários estão disponíveis para retorno?",
    "Preciso cancelar o atendimento de amanhã.",
  ])("allows ordinary operational messages: %s", text => {
    expect(policy.evaluate(text)).toEqual({ decision: "allow" });
  });

  it("does not let scheduling wording override an explicit clinical request", () => {
    expect(
      policy.evaluate(
        "Quero marcar uma consulta e, enquanto isso, qual remédio devo tomar?"
      )
    ).toMatchObject({ decision: "handoff" });
  });

  it("uses a fixed response without diagnosis, medicine, dose or urgency advice", () => {
    const decision = policy.evaluate("Qual medicamento devo tomar?");
    expect(decision).toMatchObject({
      decision: "handoff",
      replyText: CLINICAL_HANDOFF_REPLY,
    });
    expect(CLINICAL_HANDOFF_REPLY).not.toMatch(
      /\b(mg|ml|comprimido|antibiotico|anti-inflamatorio|pronto-socorro|ligue)\b/i
    );
  });
});
