import { ReactNode, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Phone, Menu } from "lucide-react";

const SITE_URL = "https://callcenterpro.app";

const NAV_LINKS = [
  { to: "/landing#solucoes", label: "Soluções" },
  { to: "/pricing", label: "Planos" },
  { to: "/vs/3cplus", label: "Comparativo" },
  { to: "/marketplace", label: "Integrações" },
  { to: "/status", label: "Status" },
  { to: "/landing#faq", label: "FAQ" },
] as const;

interface MarketingLayoutProps {
  children: ReactNode;
  title: string;
  description: string;
}

/**
 * Layout público para páginas de marketing (landing, pricing, comparativos).
 * Header/footer próprios — não usa AppLayout autenticado.
 */
export function MarketingLayout({ children, title, description }: MarketingLayoutProps) {
  const [menuAberto, setMenuAberto] = useState(false);

  useEffect(() => {
    document.title = title;
    const desc = document.querySelector('meta[name="description"]');
    if (desc) desc.setAttribute("content", description);

    // Achado 39: o preview dos links compartilhados (WhatsApp, LinkedIn) e a URL
    // canonica ficavam sempre os da home; agora seguem a pagina de marketing.
    const canonica = `${SITE_URL}${window.location.pathname}`;
    const ajustarMeta = (tag: "name" | "property", chave: string, valor: string) => {
      let meta = document.head.querySelector<HTMLMetaElement>(`meta[${tag}="${chave}"]`);
      if (!meta) {
        meta = document.createElement("meta");
        meta.setAttribute(tag, chave);
        document.head.appendChild(meta);
      }
      meta.setAttribute("content", valor);
    };
    ajustarMeta("property", "og:title", title);
    ajustarMeta("property", "og:description", description);
    ajustarMeta("property", "og:url", canonica);
    ajustarMeta("name", "twitter:title", title);
    ajustarMeta("name", "twitter:description", description);
    ajustarMeta("name", "twitter:url", canonica);

    let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!link) {
      link = document.createElement("link");
      link.setAttribute("rel", "canonical");
      document.head.appendChild(link);
    }
    link.setAttribute("href", canonica);

    // Ao sair da pagina de marketing o canonical/og:url voltam para a home.
    return () => {
      const home = `${SITE_URL}/`;
      document.head.querySelector('meta[property="og:url"]')?.setAttribute("content", home);
      document.head.querySelector('meta[name="twitter:url"]')?.setAttribute("content", home);
      document.head.querySelector('link[rel="canonical"]')?.setAttribute("href", home);
    };
  }, [title, description]);

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-border/40 glass backdrop-blur-xl">
        <div className="container mx-auto flex h-16 items-center justify-between px-4">
          <Link to="/landing" className="flex items-center gap-2 font-bold">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 border border-primary/30">
              <Phone className="h-5 w-5 text-primary-text" />
            </div>
            <span className="text-lg tracking-tight">CallCenter Pro</span>
          </Link>

          <nav className="hidden items-center gap-8 md:flex">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                className="text-sm text-muted-foreground hover:text-foreground transition-colors"
              >
                {link.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex">
              <Link to="/login">Entrar</Link>
            </Button>
            <Button asChild size="sm" className="shadow-[0_0_20px_hsl(var(--primary)/0.3)]">
              <Link to="/landing#demo">Agendar demo</Link>
            </Button>
            <Sheet open={menuAberto} onOpenChange={setMenuAberto}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="md:hidden" aria-label="Abrir menu">
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="w-72">
                <SheetHeader>
                  <SheetTitle>CallCenter Pro</SheetTitle>
                </SheetHeader>
                <nav className="mt-4 flex flex-col gap-1">
                  {NAV_LINKS.map((link) => (
                    <Link
                      key={link.to}
                      to={link.to}
                      onClick={() => setMenuAberto(false)}
                      className="rounded-md px-2 py-2 text-sm text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
                    >
                      {link.label}
                    </Link>
                  ))}
                  <Link
                    to="/login"
                    onClick={() => setMenuAberto(false)}
                    className="mt-2 rounded-md px-2 py-2 text-sm text-muted-foreground hover:bg-muted hover:text-foreground transition-colors sm:hidden"
                  >
                    Entrar
                  </Link>
                </nav>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </header>

      <main>{children}</main>

      {/* Footer */}
      <footer className="mt-24 border-t border-border/40 bg-muted/20">
        <div className="container mx-auto grid grid-cols-2 gap-8 px-4 py-12 md:grid-cols-4">
          <div className="col-span-2 md:col-span-1">
            <div className="flex items-center gap-2 font-bold">
              <Phone className="h-5 w-5 text-primary-text" />
              CallCenter Pro
            </div>
            <p className="mt-3 text-sm text-muted-foreground">
              Plataforma unificada de VoIP, omnichannel e inteligência de conversa para operações que exigem excelência.
            </p>
          </div>

          <div>
            <h4 className="mb-3 text-sm font-semibold">Produto</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li><Link to="/landing#solucoes" className="hover:text-foreground">Discador</Link></li>
              <li><Link to="/landing#solucoes" className="hover:text-foreground">Omnichannel</Link></li>
              <li><Link to="/landing#solucoes" className="hover:text-foreground">Receptivo</Link></li>
              <li><Link to="/landing#ia" className="hover:text-foreground">Inteligência de Conversa</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="mb-3 text-sm font-semibold">Empresa</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li><Link to="/pricing" className="hover:text-foreground">Planos</Link></li>
              <li><Link to="/vs/3cplus" className="hover:text-foreground">vs. 3C Plus</Link></li>
              <li><Link to="/landing#faq" className="hover:text-foreground">FAQ</Link></li>
              <li><Link to="/login" className="hover:text-foreground">Entrar</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="mb-3 text-sm font-semibold">Legal</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>LGPD & Privacidade</li>
              <li>Termos de uso</li>
              <li>Segurança</li>
            </ul>
          </div>
        </div>
        <div className="border-t border-border/40 py-6 text-center text-xs text-muted-foreground">
          © {new Date().getFullYear()} CallCenter Pro — Todos os direitos reservados.
        </div>
      </footer>
    </div>
  );
}
