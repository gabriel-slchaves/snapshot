import { AlertTriangle } from "lucide-react";

type AppErrorBannerProps = {
  title: string;
  message: string;
  onRetry?: () => void;
  retryLabel?: string;
};

export default function AppErrorBanner({
  title,
  message,
  onRetry,
  retryLabel = "Tentar novamente",
}: AppErrorBannerProps) {
  return (
    <div
      role="alert"
      className="cc-card rounded-3xl p-5 border-[#BE123C]/15 bg-[#FFF1F2]"
    >
      <div className="flex flex-col sm:flex-row sm:items-center gap-4">
        <div className="flex items-start gap-3 min-w-0 flex-1">
          <AlertTriangle
            className="w-5 h-5 text-[#BE123C] mt-0.5 shrink-0"
            aria-hidden="true"
          />
          <div className="min-w-0">
            <div className="text-[13px] font-900 text-[var(--cc-text-primary)] font-['Space_Grotesk']">
              {title}
            </div>
            <div className="mt-1 text-[12px] text-[var(--cc-text-muted)] opacity-80 font-['Space_Grotesk'] font-600">
              {message}
            </div>
          </div>
        </div>
        {onRetry ? (
          <button
            type="button"
            onClick={onRetry}
            className="cc-btn-outline px-4 py-2.5 rounded-2xl text-[12px] shrink-0"
          >
            {retryLabel}
          </button>
        ) : null}
      </div>
    </div>
  );
}
