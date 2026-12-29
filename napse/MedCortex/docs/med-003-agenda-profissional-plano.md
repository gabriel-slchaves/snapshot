# MED-003 — Profissional na agenda

## Implementado

- A migration `0002_agenda_profissional.sql` criou
  `appointments.professional_member_id`, a FK composta de mesma clínica e o
  índice parcial por profissional e horário.
- Profissional = `clinic_members` ativo com role `owner` ou `doctor`. Não há
  tabela paralela.
- A API aceita, persiste e retorna `professional_member_id`, valida vínculo com
  a mesma clínica e expõe `GET :clinicId/professionals`.
- No plano Essencial, o único profissional elegível é atribuído
  automaticamente. No plano Professional ou quando há mais de um elegível, a
  seleção é explícita.
- A Agenda oferece o seletor de profissional, respeita a duração exata do
  serviço e apresenta o fuso IANA efetivo da clínica.
- O backend valida transições de status, intervalo, duração, expediente,
  intervalo de descanso e sobreposição. Um advisory lock por
  clínica/profissional serializa a verificação antes da escrita.

## Compatibilidade com dados legados

- Agendamentos existentes podem continuar com `professional_member_id null`.
- Uma alteração de agenda em registro legado exige e persiste um profissional;
  alterações não relacionadas podem preservar o vínculo nulo até a atribuição.
- A FK composta existente continua sendo a barreira final contra vínculo
  cross-clinic.

## Próxima evolução

Os casos de uso idempotentes da tarefa 6.3 devem substituir o acesso direto do
controller ao adapter e preparar as ferramentas do agente sem expor SQL,
repository ou provider.
