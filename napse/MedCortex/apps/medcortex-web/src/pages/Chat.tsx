import AppContainer from "@/components/app/AppContainer";
import {
  CalendarClock,
  MessageCircle,
  SendHorizontal,
  ShieldCheck,
} from "lucide-react";

export default function Chat() {
  return (
    <div className="min-h-screen bg-[var(--cc-bg-base)] text-[var(--cc-text-body)]">
      <AppContainer width="wide" className="space-y-6 md:space-y-8">
        <header className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div className="max-w-3xl">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[var(--cc-border-mid)] bg-[var(--cc-bg-subtle)] px-3 py-1.5 text-xs font-700 uppercase tracking-[0.16em] text-[var(--cc-primary)]">
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              Chat interno
            </div>
            <h1 className="font-['Syne'] text-3xl font-800 tracking-tight text-[var(--cc-text-primary)] md:text-5xl">
              Converse com a CortexAI
            </h1>
            <p className="mt-3 max-w-2xl font-['Space_Grotesk'] text-sm leading-6 text-[var(--cc-text-muted)] md:text-base">
              Uma experiência separada da configuração do agente para dúvidas
              operacionais e ações de agenda com confirmação.
            </p>
          </div>

          <div className="inline-flex w-fit items-center gap-2 rounded-2xl border border-[var(--cc-border)] bg-[var(--cc-bg-white)] px-4 py-3 text-sm text-[var(--cc-text-muted)]">
            <span
              className="h-2.5 w-2.5 rounded-full bg-[var(--cc-text-muted)] opacity-50"
              aria-hidden="true"
            />
            Serviço de conversa em conexão
          </div>
        </header>

        <section
          className="cc-card overflow-hidden rounded-[2rem]"
          aria-labelledby="chat-conversation-title"
        >
          <div className="flex flex-col gap-3 border-b border-[var(--cc-border)] px-5 py-5 sm:flex-row sm:items-center sm:justify-between md:px-7">
            <div>
              <h2
                id="chat-conversation-title"
                className="font-['Syne'] text-lg font-700 text-[var(--cc-text-primary)]"
              >
                Nova conversa
              </h2>
              <p className="mt-1 text-sm text-[var(--cc-text-muted)]">
                O histórico aparecerá aqui quando o serviço for ativado.
              </p>
            </div>
            <div className="inline-flex w-fit items-center gap-2 rounded-xl bg-[var(--cc-bg-subtle)] px-3 py-2 text-xs font-600 text-[var(--cc-text-muted)]">
              <CalendarClock className="h-4 w-4" aria-hidden="true" />
              Agenda compartilhada em preparação
            </div>
          </div>

          <div
            role="log"
            aria-live="polite"
            aria-label="Mensagens do Chat"
            className="flex min-h-[24rem] items-center justify-center bg-[var(--cc-bg-subtle)] px-6 py-12 md:min-h-[32rem]"
          >
            <div className="max-w-md text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-[var(--cc-border-mid)] bg-[var(--cc-bg-white)] text-[var(--cc-primary)]">
                <MessageCircle className="h-8 w-8" aria-hidden="true" />
              </div>
              <h3 className="mt-5 font-['Syne'] text-xl font-700 text-[var(--cc-text-primary)]">
                Nenhuma mensagem nesta conversa
              </h3>
              <p className="mt-2 text-sm leading-6 text-[var(--cc-text-muted)]">
                O envio e o histórico serão habilitados quando o núcleo
                conversacional estiver conectado. Nenhuma mensagem é armazenada
                nesta tela por enquanto.
              </p>
            </div>
          </div>

          <form
            className="border-t border-[var(--cc-border)] bg-[var(--cc-bg-white)] p-4 md:p-6"
            aria-label="Compositor do Chat"
          >
            <label
              htmlFor="chat-message"
              className="mb-2 block text-sm font-700 text-[var(--cc-text-primary)]"
            >
              Mensagem
            </label>
            <div className="flex items-end gap-3">
              <textarea
                id="chat-message"
                rows={2}
                disabled
                aria-describedby="chat-message-help"
                placeholder="O envio será habilitado na próxima etapa."
                className="min-h-20 flex-1 resize-none rounded-2xl border border-[var(--cc-border-mid)] bg-[var(--cc-bg-subtle)] px-4 py-3 text-sm text-[var(--cc-text-body)] placeholder:text-[var(--cc-text-muted)] disabled:cursor-not-allowed disabled:opacity-70"
              />
              <button
                type="submit"
                disabled
                aria-label="Enviar mensagem"
                className="inline-flex h-12 w-12 shrink-0 cursor-not-allowed items-center justify-center rounded-2xl bg-[var(--cc-primary)] text-[var(--cc-text-on-primary)] opacity-50"
              >
                <SendHorizontal className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <p
              id="chat-message-help"
              className="mt-3 flex items-start gap-2 text-xs leading-5 text-[var(--cc-text-muted)]"
            >
              <ShieldCheck
                className="mt-0.5 h-4 w-4 shrink-0"
                aria-hidden="true"
              />
              Pedidos de diagnóstico, prescrição ou orientação clínica serão
              encaminhados para atendimento humano.
            </p>
          </form>
        </section>
      </AppContainer>
    </div>
  );
}
