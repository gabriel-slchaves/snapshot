import { useQueryClient } from "@tanstack/react-query";
import medcortexLogoImg from "@/assets/medcortex-logo-img.png";
import medcortexLogo from "@/assets/medcortex-logo-v2.png";
import { useAuth } from "@/contexts/AuthContext";
import { useAppEntryGate } from "@/hooks/useAppEntryGate";
import { prefetchCortexAIPageData } from "@/hooks/useCortexAIConfig";
import { prefetchDashboardPageData } from "@/hooks/useDashboardOverview";
import { prefetchAgendaPageData } from "@/hooks/useAppointments";
import { prefetchPatientsPageData } from "@/hooks/usePatientsDirectory";
import { prefetchServicesPageData } from "@/hooks/useServicesPageData";
import { prefetchSettingsPageData } from "@/hooks/useSettingsPageData";
import { cn } from "@/lib/utils";
import { isCapabilityAvailable } from "@/lib/capabilitiesApi";
import { CHAT_MODULE } from "@/lib/chatModule";
import {
  Bot,
  BriefcaseMedical,
  CalendarDays,
  CircleDollarSign,
  LayoutDashboard,
  LogOut,
  MessageCircle,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  Users,
} from "lucide-react";
import type { CapabilityKey } from "cortexos-contracts/capabilities";
import type { ComponentType } from "react";
import { Link, useLocation } from "wouter";

type NavItem = {
  href: string;
  label: string;
  icon: ComponentType<{ className?: string }>;
  capability?: CapabilityKey;
};

const NAV_ITEMS: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/pacientes", label: "Pacientes", icon: Users },
  { href: "/agenda", label: "Agenda", icon: CalendarDays },
  { href: "/servicos", label: "Serviços", icon: BriefcaseMedical },
  {
    href: CHAT_MODULE.route,
    label: "Chat",
    icon: MessageCircle,
    capability: CHAT_MODULE.capability,
  },
  {
    href: "/financeiro",
    label: "Financeiro",
    icon: CircleDollarSign,
    capability: "finance",
  },
  {
    href: "/cortexai",
    label: "CortexAI",
    icon: Bot,
    capability: "ai_agent",
  },
  { href: "/configuracoes", label: "Configurações", icon: Settings },
];

function isActivePath(currentPath: string, href: string) {
  if (href === "/dashboard")
    return currentPath === "/" || currentPath === "/dashboard";
  return currentPath === href || currentPath.startsWith(`${href}/`);
}

export default function AppSidebar({
  className,
  collapsed = false,
  onNavigate,
  onToggleCollapsed,
}: {
  className?: string;
  collapsed?: boolean;
  onNavigate?: () => void;
  onToggleCollapsed?: () => void;
}) {
  const [location, setLocation] = useLocation();
  const { user, signOut } = useAuth();
  const queryClient = useQueryClient();
  const entryQuery = useAppEntryGate(user?.id || null);
  const visibleItems = NAV_ITEMS.filter(
    item =>
      !item.capability ||
      isCapabilityAvailable(entryQuery.data?.capabilities, item.capability)
  );

  const handlePrefetch = (href: string) => {
    if (!user?.id) return;

    const viewer = {
      userId: user.id,
      email: String(user.email || "").trim(),
      fullName:
        String((user as any)?.user_metadata?.full_name || "").trim() || null,
    };

    if (href === "/configuracoes") {
      void prefetchSettingsPageData({ queryClient, viewer });
      return;
    }
    if (href === "/pacientes") {
      void prefetchPatientsPageData({ queryClient, userId: user.id });
      return;
    }
    if (href === "/dashboard") {
      void prefetchDashboardPageData({ queryClient, userId: user.id });
      return;
    }
    if (href === "/cortexai") {
      void prefetchCortexAIPageData({ queryClient, userId: user.id });
      return;
    }
    if (href === "/agenda") {
      void prefetchAgendaPageData({ queryClient, userId: user.id });
      return;
    }
    if (href === "/servicos") {
      void prefetchServicesPageData({ queryClient, userId: user.id });
    }
  };

  const handleSignOut = async () => {
    await signOut();
    setLocation("/");
    onNavigate?.();
  };

  return (
    <aside
      className={cn(
        "fixed left-0 top-0 z-50 flex h-screen flex-col border-r border-[color:var(--cc-sidebar-border)] bg-[var(--cc-sidebar-bg)] py-8 text-[var(--cc-sidebar-fg)] transition-[width] duration-200 motion-reduce:transition-none",
        collapsed ? "w-24" : "w-80",
        className
      )}
      aria-label="Navegação principal"
    >
      <div className={cn("mb-10", collapsed ? "px-4" : "px-6")}>
        <div
          className={cn(
            "flex gap-3",
            collapsed ? "flex-col items-center" : "items-center justify-between"
          )}
        >
          <Link
            href="/dashboard"
            onClick={() => onNavigate?.()}
            className={cn(
              "inline-flex min-w-0 items-center rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cc-sidebar-accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--cc-sidebar-bg)]",
              collapsed ? "justify-center" : "flex-1"
            )}
            aria-label="Ir para o Dashboard"
          >
            <img
              src={collapsed ? medcortexLogoImg : medcortexLogo}
              alt="MedCortex"
              className={cn(
                "object-contain",
                collapsed
                  ? "size-11 rounded-xl border border-[color:var(--cc-sidebar-border)] bg-[var(--cc-sidebar-active-bg)] p-1.5"
                  : "h-12 w-auto max-w-[12.5rem]"
              )}
              loading="eager"
            />
          </Link>

          {onToggleCollapsed ? (
            <button
              type="button"
              onClick={onToggleCollapsed}
              className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl border border-[color:var(--cc-sidebar-border)] bg-[var(--cc-sidebar-active-bg)] text-[var(--cc-sidebar-muted)] transition-colors hover:text-[var(--cc-sidebar-fg)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cc-sidebar-accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--cc-sidebar-bg)]"
              aria-label={
                collapsed ? "Expandir navegação" : "Recolher navegação"
              }
              title={collapsed ? "Expandir navegação" : "Recolher navegação"}
            >
              {collapsed ? (
                <PanelLeftOpen className="size-5" aria-hidden="true" />
              ) : (
                <PanelLeftClose className="size-5" aria-hidden="true" />
              )}
            </button>
          ) : null}
        </div>
      </div>

      <nav className="flex-1">
        <ul className="space-y-1">
          {visibleItems.map(item => {
            const active = isActivePath(location, item.href);
            const Icon = item.icon;

            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={() => onNavigate?.()}
                  onMouseEnter={() => handlePrefetch(item.href)}
                  onFocus={() => handlePrefetch(item.href)}
                  className={cn(
                    "flex min-h-12 items-center py-3.5 transition-colors font-['Space_Grotesk'] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--cc-sidebar-accent)]",
                    collapsed ? "justify-center px-3" : "gap-4 px-8",
                    active
                      ? "text-[var(--cc-sidebar-accent)] bg-[var(--cc-sidebar-active-bg)] font-800 border-r-4 border-[color:var(--cc-sidebar-accent)]"
                      : "text-[var(--cc-sidebar-muted)] hover:text-[var(--cc-sidebar-fg)] hover:bg-[var(--cc-sidebar-active-bg)]"
                  )}
                  aria-current={active ? "page" : undefined}
                  aria-label={collapsed ? item.label : undefined}
                  title={collapsed ? item.label : undefined}
                >
                  <Icon
                    className={cn(
                      "w-5 h-5",
                      active
                        ? "text-[var(--cc-sidebar-accent)]"
                        : "text-current"
                    )}
                  />
                  <span
                    className={cn(
                      "text-[13px]",
                      collapsed && "sr-only",
                      active ? "font-800" : "font-700"
                    )}
                  >
                    {item.label}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div
        className={cn(
          "border-t border-[color:var(--cc-sidebar-border)] pt-6",
          collapsed ? "px-3" : "px-6"
        )}
      >
        <div
          className={cn(
            "flex items-center gap-3",
            collapsed ? "justify-center" : "justify-between"
          )}
        >
          <div className={cn("min-w-0", collapsed && "sr-only")}>
            <p className="text-[11px] font-700 text-[var(--cc-sidebar-muted)] truncate font-['Space_Grotesk']">
              {user?.email || ""}
            </p>
            <p className="text-[10px] font-800 uppercase tracking-[0.18em] text-[var(--cc-sidebar-muted)] opacity-60 font-['Space_Grotesk']">
              Conta
            </p>
          </div>
          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex items-center justify-center w-10 h-10 rounded-2xl bg-[var(--cc-sidebar-active-bg)] hover:brightness-110 border border-[color:var(--cc-sidebar-border)] transition-all"
            aria-label="Sair"
            title="Sair"
          >
            <LogOut className="w-5 h-5 text-[var(--cc-sidebar-fg)] opacity-90" />
          </button>
        </div>
      </div>
    </aside>
  );
}
