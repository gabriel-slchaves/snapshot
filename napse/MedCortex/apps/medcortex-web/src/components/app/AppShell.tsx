import AppSidebar from "@/components/app/AppSidebar";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import medcortexLogo from "@/assets/medcortex-logo-v2.png";
import { cn } from "@/lib/utils";
import { Menu } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Link } from "wouter";

const SIDEBAR_COLLAPSED_STORAGE_KEY = "medcortex:sidebar-collapsed";

function readSidebarCollapsedPreference() {
  if (typeof window === "undefined") return false;

  try {
    return (
      window.localStorage.getItem(SIDEBAR_COLLAPSED_STORAGE_KEY) === "true"
    );
  } catch {
    return false;
  }
}

export default function AppShell({ children }: { children: ReactNode }) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(
    readSidebarCollapsedPreference
  );
  const [mobileNavigationOpen, setMobileNavigationOpen] = useState(false);

  const toggleSidebar = () => {
    setSidebarCollapsed(current => {
      const next = !current;
      try {
        window.localStorage.setItem(
          SIDEBAR_COLLAPSED_STORAGE_KEY,
          String(next)
        );
      } catch {
        // The shell still works when storage is unavailable.
      }
      return next;
    });
  };

  return (
    <div className="min-h-screen">
      <AppSidebar
        className="hidden lg:flex"
        collapsed={sidebarCollapsed}
        onToggleCollapsed={toggleSidebar}
      />

      <Sheet open={mobileNavigationOpen} onOpenChange={setMobileNavigationOpen}>
        <header className="fixed inset-x-0 top-0 z-40 flex h-16 items-center justify-between border-b border-[color:var(--cc-border-mid)] bg-[var(--cc-sidebar-bg)] px-4 shadow-sm lg:hidden">
          <Link
            href="/dashboard"
            className="inline-flex min-w-0 items-center"
            aria-label="Ir para o Dashboard"
          >
            <img
              src={medcortexLogo}
              alt="MedCortex"
              className="h-9 w-auto max-w-[11rem] object-contain"
              loading="eager"
            />
          </Link>

          <SheetTrigger asChild>
            <button
              type="button"
              className="inline-flex size-11 items-center justify-center rounded-2xl border border-[color:var(--cc-sidebar-border)] bg-[var(--cc-sidebar-active-bg)] text-[var(--cc-sidebar-fg)] transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cc-sidebar-accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--cc-sidebar-bg)]"
              aria-label="Abrir navegação"
            >
              <Menu className="size-5" aria-hidden="true" />
            </button>
          </SheetTrigger>
        </header>

        <SheetContent
          side="left"
          className="w-[min(20rem,calc(100vw-2rem))] gap-0 border-none bg-[var(--cc-sidebar-bg)] p-0 [&>button]:right-3 [&>button]:top-3 [&>button]:z-[60] [&>button]:size-10 [&>button]:rounded-xl [&>button]:text-[var(--cc-sidebar-fg)]"
        >
          <SheetHeader className="sr-only">
            <SheetTitle>Navegação principal</SheetTitle>
            <SheetDescription>
              Acesse as áreas disponíveis do MedCortex.
            </SheetDescription>
          </SheetHeader>
          <AppSidebar
            className="static flex h-full w-full border-r-0"
            onNavigate={() => setMobileNavigationOpen(false)}
          />
        </SheetContent>
      </Sheet>

      <div
        className={cn(
          "min-h-screen pt-16 transition-[padding-left] duration-200 motion-reduce:transition-none lg:pt-0",
          sidebarCollapsed ? "lg:pl-24" : "lg:pl-80"
        )}
      >
        {children}
      </div>
    </div>
  );
}
