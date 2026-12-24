import { Link } from "@tanstack/react-router";
import type { User } from "@supabase/supabase-js";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Images,
  LifeBuoy,
  LogIn,
  LogOut,
  Menu,
  Moon,
  Settings,
  ShieldCheck,
  Sun,
} from "lucide-react";
import logoDark from "@/assets/logo.webp";
import logoLight from "@/assets/logo-light.webp";
import { FeedbackWidget } from "@/components/FeedbackWidget";
import { AccountSettingsDialog } from "@/components/AccountSettingsDialog";
import { useTheme } from "@/hooks/use-theme";

type Props = {
  user: User | null | undefined;
  isAdmin: boolean;
  onSignOut: () => void;
};

export function AppHeader({ user, isAdmin, onSignOut }: Props) {
  const [open, setOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const { theme, toggle } = useTheme();
  const logoUrl = theme === "light" ? logoLight : logoDark;
  const initial = user?.email?.[0]?.toUpperCase() ?? "?";
  const close = () => setOpen(false);

  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-background/70 backdrop-blur-xl supports-[backdrop-filter]:bg-background/50 pt-safe">
      <div className="mx-auto max-w-7xl px-3 sm:px-6 py-2.5 sm:py-3 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 sm:gap-3">
        <Link
          to="/"
          className="flex min-w-0 items-center gap-2 sm:gap-2.5 group focus-visible:outline-none"
          aria-label="Ir para a página inicial"
        >
          <span
            className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-background/40 shadow-glow overflow-hidden transition-transform group-hover:scale-105"
            aria-hidden
          >
            <img src={logoUrl} alt="" width={36} height={36} decoding="async" fetchPriority="high" className="h-full w-full object-contain" />
          </span>
          <span className="min-w-0">
            <span className="block truncate text-sm sm:text-lg font-semibold leading-tight">
              <span className="text-gradient">LuAI</span>
            </span>
            <span className="hidden sm:block text-[11px] text-muted-foreground leading-none">
              Sua marca, novas possibilidades
            </span>
          </span>
        </Link>

        {/* Desktop nav */}
        <nav className="hidden sm:flex items-center gap-1 sm:gap-2" aria-label="Navegação principal">
          <Button variant="ghost" size="sm" asChild><Link to="/planos">Planos</Link></Button>
          {user && <Button variant="ghost" size="sm" asChild><Link to="/minha-assinatura">Minha assinatura</Link></Button>}
          {user ? (
            <>
              {isAdmin && (
                <Button variant="ghost" size="sm" asChild className="gap-1.5 min-h-10">
                  <Link to="/admin">
                    <ShieldCheck className="w-4 h-4" />
                    <span className="hidden md:inline">Admin</span>
                  </Link>
                </Button>
              )}
              <Button variant="ghost" size="sm" asChild className="gap-1.5 min-h-10">
                <Link to="/meus-logos">
                  <Images className="w-4 h-4" />
                  <span className="hidden md:inline">Meus logos</span>
                </Link>
              </Button>
              {!isAdmin && (
                <Button variant="ghost" size="sm" asChild className="gap-1.5 min-h-10">
                  <Link to="/tickets">
                    <LifeBuoy className="w-4 h-4" />
                    <span className="hidden md:inline">Tickets</span>
                  </Link>
                </Button>
              )}
              <FeedbackWidget />

              {/* Account menu */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    className="flex items-center gap-2 rounded-full border border-border/60 bg-card/60 pl-1 pr-2.5 py-1 hover:border-primary/50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    aria-label="Abrir menu da conta"
                    title={user.email ?? ""}
                  >
                    <span
                      aria-hidden
                      className="grid h-7 w-7 place-items-center rounded-full bg-brand-gradient text-xs font-semibold text-primary-foreground"
                    >
                      {initial}
                    </span>
                    <span className="hidden lg:block text-xs text-muted-foreground max-w-[160px] truncate">
                      {user.email}
                    </span>
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-64">
                  <DropdownMenuLabel className="flex items-center gap-2">
                    <span
                      aria-hidden
                      className="grid h-8 w-8 place-items-center rounded-full bg-brand-gradient text-sm font-semibold text-primary-foreground"
                    >
                      {initial}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-medium truncate">{user.email}</span>
                      <span className="block text-[11px] text-muted-foreground font-normal">
                        {isAdmin ? "Administrador" : "Conta"}
                      </span>
                    </span>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => setSettingsOpen(true)}>
                    <Settings className="w-4 h-4 mr-2" /> Configurações da conta
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={toggle}>
                    {theme === "dark" ? (
                      <>
                        <Sun className="w-4 h-4 mr-2" /> Tema claro
                      </>
                    ) : (
                      <>
                        <Moon className="w-4 h-4 mr-2" /> Tema escuro
                      </>
                    )}
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={onSignOut} className="text-destructive focus:text-destructive">
                    <LogOut className="w-4 h-4 mr-2" /> Sair da conta
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          ) : (
            <Button
              size="sm"
              asChild
              className="bg-brand-gradient text-primary-foreground shadow-glow hover:brightness-110 min-h-10"
            >
              <Link to="/auth">
                <LogIn className="w-4 h-4 mr-1.5" /> Entrar
              </Link>
            </Button>
          )}
        </nav>

        {/* Mobile nav */}
        <div className="sm:hidden flex items-center gap-1">
          {!user && (
            <Button
              size="sm"
              asChild
              className="bg-brand-gradient text-primary-foreground shadow-glow hover:brightness-110 h-10 px-3"
            >
              <Link to="/auth">
                <LogIn className="w-4 h-4 mr-1" /> Entrar
              </Link>
            </Button>
          )}
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Abrir menu"
                className="h-11 w-11 rounded-full"
              >
                <Menu className="w-5 h-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-[85vw] max-w-sm p-0 flex flex-col">
              <SheetHeader className="border-b p-5 text-left">
                <SheetTitle className="flex items-center gap-2">
                  <img src={logoUrl} alt="" width={32} height={32} loading="lazy" decoding="async" className="h-8 w-8" />
                  <span>Menu</span>
                </SheetTitle>
                <SheetDescription>
                  {user ? user.email : "Você não está conectado"}
                </SheetDescription>
              </SheetHeader>
              <nav className="flex-1 p-3 space-y-1" aria-label="Menu principal">
                {user ? (
                  <>
                    <MobileLink to="/" onClick={close} icon={<Images className="w-5 h-5" />}>
                      Gerar logotipos
                    </MobileLink>
                    <MobileLink
                      to="/meus-logos"
                      onClick={close}
                      icon={<Images className="w-5 h-5" />}
                    >
                      Meus logos
                    </MobileLink>
                    {!isAdmin && (
                      <MobileLink
                        to="/tickets"
                        onClick={close}
                        icon={<LifeBuoy className="w-5 h-5" />}
                      >
                        Meus tickets
                      </MobileLink>
                    )}
                    {isAdmin && (
                      <MobileLink
                        to="/admin"
                        onClick={close}
                        icon={<ShieldCheck className="w-5 h-5" />}
                      >
                        Painel Admin
                      </MobileLink>
                    )}
                    <button
                      type="button"
                      onClick={() => { close(); setSettingsOpen(true); }}
                      className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-base font-medium text-foreground hover:bg-accent transition-colors min-h-[48px]"
                    >
                      <Settings className="w-5 h-5" /> Configurações da conta
                    </button>
                    <button
                      type="button"
                      onClick={toggle}
                      className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-base font-medium text-foreground hover:bg-accent transition-colors min-h-[48px]"
                    >
                      {theme === "dark" ? (
                        <><Sun className="w-5 h-5" /> Tema claro</>
                      ) : (
                        <><Moon className="w-5 h-5" /> Tema escuro</>
                      )}
                    </button>
                    <div className="px-1 pt-1">
                      <FeedbackWidget />
                    </div>
                  </>
                ) : (
                  <MobileLink to="/auth" onClick={close} icon={<LogIn className="w-5 h-5" />}>
                    Entrar / Criar conta
                  </MobileLink>
                )}
              </nav>
              {user && (
                <div className="border-t p-3 pb-safe-4">
                  <Button
                    variant="ghost"
                    onClick={() => {
                      close();
                      onSignOut();
                    }}
                    className="w-full justify-start gap-3 h-12 text-base"
                  >
                    <LogOut className="w-5 h-5" /> Sair da conta
                  </Button>
                </div>
              )}
            </SheetContent>
          </Sheet>
        </div>
      </div>

      {user && (
        <AccountSettingsDialog open={settingsOpen} onOpenChange={setSettingsOpen} user={user} />
      )}
    </header>
  );
}

function MobileLink({
  to,
  onClick,
  icon,
  children,
}: {
  to: "/" | "/meus-logos" | "/admin" | "/auth" | "/tickets";
  onClick: () => void;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <Link
      to={to}
      onClick={onClick}
      className="flex items-center gap-3 rounded-xl px-3 py-3 text-base font-medium text-foreground hover:bg-accent transition-colors min-h-[48px]"
    >
      {icon}
      {children}
    </Link>
  );
}
