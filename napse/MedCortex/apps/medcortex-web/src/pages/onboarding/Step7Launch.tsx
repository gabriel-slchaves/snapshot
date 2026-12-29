import { navigateToAppPath } from "@/lib/appOrigin";
import { useAuth } from "@/contexts/AuthContext";
import { useClinicWhatsAppConnection } from "@/hooks/useClinicWhatsAppConnection";
import { ONBOARDING_STEPS } from "cortexos-contracts/onboarding";
import OnboardingHeader from "@/components/onboarding/OnboardingHeader";
import { motion } from "framer-motion";
import { AlertTriangle, CheckCircle2, Link2, RefreshCcw } from "lucide-react";
import { useMemo, useState } from "react";

export default function Step7Launch({
  clinicId,
  preferredProvider,
  onBack,
  onDone,
}: {
  clinicId: string;
  preferredProvider: "evolution" | "meta";
  onBack: () => void;
  onDone: () => Promise<void>;
}) {
  const { signOut: signOutSession } = useAuth();
  const whatsAppConnection = useClinicWhatsAppConnection(
    clinicId,
    preferredProvider
  );
  const [saving, setSaving] = useState(false);
  const [finishError, setFinishError] = useState<string | null>(null);

  const step = ONBOARDING_STEPS.whatsappConnection;
  const progress =
    (step / ONBOARDING_STEPS.subscriptionBilling) * 100;

  const title = "Conecte seu WhatsApp";
  const connection = whatsAppConnection.connection;
  const isEvolution =
    connection?.provider === "evolution_api" ||
    (!connection && preferredProvider === "evolution");
  const providerLabel = isEvolution ? "Evolution API" : "Meta Cloud API";
  const subtitle = isEvolution
    ? "Gere o QR Code e escaneie pelo WhatsApp da clínica. A Evolution API é o provedor principal desta fase."
    : "Autorize a MedCortex pelo fluxo oficial da Meta Cloud API. Este provedor só é usado quando seu fallback está habilitado.";

  const canFinish = useMemo(() => Boolean(clinicId), [clinicId]);
  const isConnected = connection?.operationalStatus === "active";
  const isOnboarding = connection?.operationalStatus === "onboarding";
  const actionLabel = !connection
    ? isEvolution
      ? "Gerar QR Code"
      : "Conectar com Meta"
    : isConnected
      ? isEvolution
        ? "Gerar novo QR"
        : "Reconectar via Meta"
      : isOnboarding
        ? isEvolution
          ? "Atualizar QR Code"
          : "Continuar onboarding"
        : isEvolution
          ? "Gerar QR Code"
          : "Conectar com Meta";

  const statusMeta = useMemo(() => {
    if (isConnected) {
      return {
        badgeLabel: "Conectado",
        badgeClass: "text-[#118C5F] bg-[#E8F5ED] border border-[#118C5F]/15",
        statusLabel: "Conectado",
        statusClass: "text-[#118C5F] bg-[#E8F5ED] border border-[#118C5F]/15",
        title: `WhatsApp conectado via ${providerLabel}`,
        description: isEvolution
          ? "A instância Evolution está ativa e pronta para receber e enviar mensagens pelos webhooks configurados."
          : "A clínica está autenticada na Meta Cloud API e pronta para operar pela Graph API.",
      };
    }

    if (isOnboarding) {
      return {
        badgeLabel: "Em onboarding",
        badgeClass: "text-[#9A6B00] bg-[#FFF7DB] border border-[#E9B949]/30",
        statusLabel: "Em onboarding",
        statusClass: "text-[#9A6B00] bg-[#FFF7DB] border border-[#E9B949]/30",
        title: isEvolution
          ? "Escaneie o QR Code no WhatsApp"
          : "Finalize a autorização oficial da Meta",
        description: isEvolution
          ? "No celular da clínica, abra Aparelhos conectados e escaneie o código exibido nesta tela."
          : "Abra a janela da Meta, escolha os ativos da clínica e conclua a autorização oficial do número.",
      };
    }

    if (connection?.operationalStatus === "action_required") {
      return {
        badgeLabel: "Ação necessária",
        badgeClass: "text-[#C73A3A] bg-[#FFF1F1] border border-[#F2C0C0]",
        statusLabel: "Ação necessária",
        statusClass: "text-[#C73A3A] bg-[#FFF1F1] border border-[#F2C0C0]",
        title: `A conexão via ${providerLabel} precisa de atenção`,
        description:
          connection.lastError ||
          "A conexão precisa ser refeita para restabelecer o número da clínica.",
      };
    }

    return {
      badgeLabel: "Sem conexão",
      badgeClass: "text-[#C73A3A] bg-[#FFF1F1] border border-[#F2C0C0]",
      statusLabel: "Sem conexão",
      statusClass: "text-[#C73A3A] bg-[#FFF1F1] border border-[#F2C0C0]",
      title: "Nenhum WhatsApp conectado",
      description: isEvolution
        ? "Gere um QR Code para vincular o WhatsApp da clínica pela Evolution API."
        : "Abra o Embedded Signup da Meta para vincular a conta oficial da clínica.",
    };
  }, [connection, isConnected, isEvolution, isOnboarding, providerLabel]);

  const handleSignOut = async () => {
    await signOutSession();
    navigateToAppPath("/login");
  };

  const startConnection = async () => {
    await whatsAppConnection.startConnection();
  };

  const refreshConnectionState = async () => {
    await whatsAppConnection.refreshConnection();
  };

  const finishOnboarding = async () => {
    if (!canFinish) return;
    setSaving(true);
    setFinishError(null);
    try {
      await onDone();
      setSaving(false);
    } catch {
      setFinishError(
        "Não foi possível abrir a etapa de billing. Tente novamente."
      );
      setSaving(false);
    }
  };

  return (
    <div className="min-h-[100dvh] bg-[#E9FDF4] text-[#002115] overflow-x-hidden">
      <OnboardingHeader
        step={step}
        progress={progress}
        onExit={handleSignOut}
      />

      <main className="pt-20 md:pt-24 pb-28 md:pb-32">
        <div className="max-w-6xl mx-auto px-5 md:px-12 py-10 md:py-14">
          <div className="mb-10 md:mb-12">
            <h1 className="text-[38px] md:text-5xl font-800 text-[#062B1D] tracking-tight font-['Syne'] leading-[1.05]">
              {title}
            </h1>
            <p className="mt-4 text-[16px] md:text-xl text-[#3F4944] font-['Space_Grotesk'] font-600 max-w-3xl leading-relaxed">
              {subtitle}
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 md:gap-8">
            <div className="lg:col-span-7 bg-white rounded-[2rem] p-7 md:p-10 border border-[#025940]/[0.10] shadow-[0_30px_70px_-45px_rgba(2,89,64,0.55)] relative overflow-hidden">
              <div className="absolute -top-24 -right-24 w-64 h-64 bg-[#23D996]/10 rounded-full blur-3xl" />
              <div className="absolute -bottom-28 -left-28 w-80 h-80 bg-[#025940]/5 rounded-full blur-3xl" />

              <div className="relative z-10">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-[#E8F5ED] flex items-center justify-center border border-[#025940]/[0.12]">
                      <Link2
                        className="w-6 h-6 text-[#118C5F]"
                        strokeWidth={2.2}
                      />
                    </div>
                    <div>
                      <div className="text-[11px] font-900 text-[#062B1D]/35 uppercase tracking-[0.25em] font-['Space_Grotesk']">
                        Provedor selecionado
                      </div>
                      <div className="text-xl font-800 text-[#062B1D] font-['Syne']">
                        {providerLabel}
                      </div>
                    </div>
                  </div>
                  <span
                    className={`inline-flex items-center gap-2 text-[11px] font-900 uppercase tracking-[0.22em] px-3 py-2 rounded-full font-['Space_Grotesk'] ${statusMeta.badgeClass}`}
                  >
                    <span
                      className={`w-2 h-2 rounded-full ${
                        isConnected
                          ? "bg-[#23D996]"
                          : isOnboarding
                            ? "bg-[#E9B949] animate-pulse"
                            : "bg-[#E15B5B]"
                      }`}
                    />
                    {statusMeta.badgeLabel}
                  </span>
                </div>

                <div className="mt-7 rounded-2xl border border-dashed border-[#025940]/[0.16] bg-[#F4FBF7] p-6 md:p-8">
                  <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                    <div className="flex items-start gap-3">
                      <div className="w-11 h-11 rounded-2xl bg-white border border-[#025940]/[0.10] flex items-center justify-center shadow-sm">
                        <Link2
                          className="w-5 h-5 text-[#062B1D]/70"
                          strokeWidth={2.2}
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="font-['Syne'] font-800 text-[#062B1D] leading-tight">
                          Conexão via {providerLabel}
                        </div>
                        <div className="mt-1 text-[13px] text-[#3F4944]/70 font-['Space_Grotesk'] font-600 leading-relaxed">
                          {isEvolution
                            ? "Gere o QR Code, escaneie no celular da clínica e acompanhe o estado real da instância."
                            : "Abra o Embedded Signup oficial, autorize a MedCortex e acompanhe o estado real do número."}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={startConnection}
                      disabled={
                        whatsAppConnection.isStarting ||
                        whatsAppConnection.loading
                      }
                      className="h-12 px-6 rounded-2xl bg-[#062B1D] text-white border border-[#062B1D] font-['Space_Grotesk'] font-900 text-[11px] uppercase tracking-[0.22em] disabled:opacity-60 disabled:cursor-not-allowed transition-colors hover:bg-[#0B3A27]"
                    >
                      {whatsAppConnection.isStarting
                        ? isEvolution
                          ? "Gerando QR..."
                          : "Abrindo Meta..."
                        : actionLabel}
                    </button>
                  </div>

                  <div className="mt-6 grid grid-cols-1 md:grid-cols-[220px,1fr] gap-5 items-center">
                    <div className="w-full max-w-[220px] mx-auto aspect-square rounded-[1.75rem] bg-white border border-[#025940]/[0.12] shadow-sm overflow-hidden flex items-center justify-center">
                      {whatsAppConnection.qrCode && !isConnected ? (
                        <img
                          src={whatsAppConnection.qrCode}
                          alt="QR Code para conectar o WhatsApp pela Evolution API"
                          className="h-full w-full object-contain p-3"
                        />
                      ) : isConnected ? (
                        <div className="flex flex-col items-center justify-center text-center px-5">
                          <CheckCircle2
                            className="w-12 h-12 text-[#118C5F]"
                            strokeWidth={2.2}
                          />
                          <p className="mt-4 text-sm font-['Space_Grotesk'] font-700 text-[#062B1D]">
                            WhatsApp ativo
                          </p>
                        </div>
                      ) : whatsAppConnection.loading ||
                        whatsAppConnection.isStarting ||
                        isOnboarding ? (
                        <div className="flex flex-col items-center justify-center text-center px-5">
                          <div className="w-10 h-10 rounded-full border-2 border-[#118C5F]/25 border-t-[#118C5F] animate-spin" />
                          <p className="mt-4 text-sm font-['Space_Grotesk'] font-700 text-[#062B1D]">
                            {isEvolution
                              ? "Gerando conexão"
                              : "Aguardando a Meta"}
                          </p>
                        </div>
                      ) : (
                        <div className="flex flex-col items-center justify-center text-center px-5">
                          <Link2
                            className="w-12 h-12 text-[#062B1D]/25"
                            strokeWidth={1.8}
                          />
                          <p className="mt-4 text-sm font-['Space_Grotesk'] font-700 text-[#062B1D]">
                            Nenhuma conta conectada
                          </p>
                        </div>
                      )}
                    </div>

                    <div className="min-w-0">
                      <div
                        className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-[11px] font-900 uppercase tracking-[0.18em] font-['Space_Grotesk'] ${statusMeta.statusClass}`}
                      >
                        <span className="w-2 h-2 rounded-full bg-current opacity-80" />
                        {statusMeta.statusLabel}
                      </div>

                      <div className="mt-4 font-['Syne'] font-800 text-[#062B1D] text-2xl leading-tight">
                        {statusMeta.title}
                      </div>
                      <div className="mt-2 text-[14px] text-[#3F4944]/80 font-['Space_Grotesk'] font-600 leading-relaxed">
                        {statusMeta.description}
                      </div>

                      <div className="mt-5 flex flex-wrap gap-3">
                        <button
                          type="button"
                          onClick={refreshConnectionState}
                          disabled={whatsAppConnection.loading}
                          className="inline-flex items-center gap-2 h-11 px-4 rounded-2xl bg-white border border-[#025940]/[0.12] text-[#062B1D] font-['Space_Grotesk'] font-900 text-[11px] uppercase tracking-[0.2em] disabled:opacity-60 disabled:cursor-not-allowed hover:bg-[#F9FCFA] transition-colors"
                        >
                          <RefreshCcw className="w-4 h-4" strokeWidth={2.2} />
                          Atualizar status
                        </button>

                        {whatsAppConnection.pollingActive ? (
                          <span className="inline-flex items-center gap-2 h-11 px-4 rounded-2xl bg-[#FFF7DB] border border-[#E9B949]/30 text-[#8A5A00] font-['Space_Grotesk'] font-900 text-[11px] uppercase tracking-[0.2em]">
                            <span className="w-2 h-2 rounded-full bg-[#E9B949] animate-pulse" />
                            Verificando conexão
                          </span>
                        ) : null}
                      </div>
                    </div>
                  </div>

                  {whatsAppConnection.error && (
                    <div className="mt-5 rounded-2xl border border-[#F2C0C0] bg-[#FFF1F1] px-4 py-3 text-[#A63838] text-sm font-['Space_Grotesk'] font-700 flex items-start gap-3">
                      <AlertTriangle
                        className="w-4.5 h-4.5 mt-0.5"
                        strokeWidth={2.2}
                      />
                      <span>{whatsAppConnection.error}</span>
                    </div>
                  )}
                </div>

                <div className="mt-7 flex items-start gap-3 text-[#3F4944]/70 text-sm font-['Space_Grotesk'] font-600">
                  <CheckCircle2
                    className="w-4.5 h-4.5 mt-0.5 text-[#118C5F]"
                    strokeWidth={2.4}
                  />
                  <span>
                    Você pode seguir para a etapa final de billing agora e
                    concluir a conexão depois. O progresso da clínica
                    não será perdido.
                  </span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 space-y-6">
              <div className="bg-[#062B1D] text-white rounded-[2rem] p-7 md:p-10 shadow-[0_30px_70px_-45px_rgba(2,89,64,0.9)] relative overflow-hidden">
                <div className="absolute -bottom-16 -right-16 w-56 h-56 bg-[#23D996]/10 rounded-full blur-3xl" />
                <div className="relative z-10">
                  <div className="text-[11px] font-900 uppercase tracking-[0.25em] text-white/60 font-['Space_Grotesk']">
                    Antes de finalizar
                  </div>
                  <div className="mt-2 text-2xl font-800 font-['Syne'] leading-tight">
                    Revisao rapida
                  </div>
                  <div className="mt-5 space-y-4 text-[14px] text-white/80 font-['Space_Grotesk'] font-600">
                    <div className="flex items-start gap-3">
                      <span className="mt-1 w-2 h-2 rounded-full bg-[#23D996]" />
                      <span>
                        Seu prompt e suas configuracoes ja estao salvos.
                      </span>
                    </div>
                    <div className="flex items-start gap-3">
                      <span className="mt-1 w-2 h-2 rounded-full bg-[#23D996]" />
                      <span>Os servicos e horarios ja estao configurados.</span>
                    </div>
                    <div className="flex items-start gap-3">
                      <span className="mt-1 w-2 h-2 rounded-full bg-[#23D996]" />
                      <span>
                        Voce podera conectar o WhatsApp a qualquer momento pelo
                        provedor habilitado para a clinica.
                      </span>
                    </div>
                  </div>

                  <div className="mt-6 rounded-[1.5rem] border border-white/10 bg-white/5 p-4">
                    <div className="text-[10px] font-900 uppercase tracking-[0.22em] text-white/45 font-['Space_Grotesk']">
                      Status da conexão
                    </div>
                    <div
                      className={`mt-3 inline-flex items-center gap-2 rounded-full px-3 py-2 text-[11px] font-900 uppercase tracking-[0.2em] font-['Space_Grotesk'] ${
                        isConnected
                          ? "bg-[#23D996]/15 text-[#23D996]"
                          : "bg-[#FF6B6B]/15 text-[#FFB0B0]"
                      }`}
                    >
                      <span className="w-2 h-2 rounded-full bg-current" />
                      {isConnected ? "Conectado" : "Sem conexão"}
                    </div>
                    <div className="mt-3 text-[14px] text-white/70 font-['Space_Grotesk'] font-600 leading-relaxed">
                      {isConnected
                        ? `Seu número já está conectado via ${providerLabel}.`
                        : "Você pode seguir para a etapa final de cobrança agora e concluir a conexão depois, sem perder o progresso."}
                    </div>
                  </div>
                </div>
              </div>

              {finishError && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="bg-red-50 border border-red-100 rounded-2xl px-4 py-3 text-red-700 text-sm font-['Space_Grotesk'] font-600"
                >
                  {finishError}
                </motion.div>
              )}
            </div>
          </div>
        </div>
      </main>

      <footer className="fixed bottom-0 inset-x-0 h-24 md:h-28 bg-[#062B1D]/95 backdrop-blur-xl border-t border-white/10 flex justify-between items-center px-5 md:px-12 z-40">
        <button
          type="button"
          onClick={onBack}
          className="flex items-center gap-3 text-white/70 font-800 text-[11px] md:text-xs uppercase tracking-[0.2em] hover:text-white transition-all font-['Space_Grotesk']"
        >
          <span aria-hidden>←</span>
          <span>Voltar</span>
        </button>

        <button
          type="button"
          onClick={finishOnboarding}
          disabled={!canFinish || saving}
          className="bg-white text-[#062B1D] h-14 md:h-16 px-8 md:px-12 rounded-2xl shadow-[0_20px_40px_-10px_rgba(0,0,0,0.32)] font-['Syne'] font-800 text-xs md:text-sm uppercase tracking-[0.2em] hover:bg-white/90 transition-all disabled:opacity-60 disabled:cursor-not-allowed active:scale-[0.98] flex items-center gap-4"
        >
          <span>{saving ? "Salvando..." : "Continuar"}</span>
          <span className="text-[#23D996]" aria-hidden>
            →
          </span>
        </button>
      </footer>
    </div>
  );
}
