import { useState } from "react";
import { Loader2 } from "lucide-react";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { AgentBadge, Badge } from "@/hooks/useGamification";

interface GerenciarMedalhasProps {
  badges: Badge[];
  agentBadges: AgentBadge[];
  nomeDoAgente: string;
  onDar: (badgeId: string) => Promise<boolean>;
  onTirar: (badgeId: string) => Promise<boolean>;
}

export function GerenciarMedalhas({ badges, agentBadges, nomeDoAgente, onDar, onTirar }: GerenciarMedalhasProps) {
  const [gravando, setGravando] = useState<string | null>(null);
  const [aTirar, setATirar] = useState<Badge | null>(null);
  const possui = new Set(agentBadges.map((ab) => ab.badge_id));

  const gravar = async (badge: Badge, acao: (id: string) => Promise<boolean>) => {
    setGravando(badge.id);
    try {
      await acao(badge.id);
    } finally {
      setGravando(null);
    }
  };

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-lg">Dar ou tirar medalha</CardTitle>
        <CardDescription>Para {nomeDoAgente}. Vale para o gestor direto da pessoa e para o administrador.</CardDescription>
      </CardHeader>
      <CardContent>
        <ul className="divide-y divide-border">
          {badges.map((badge) => {
            const tem = possui.has(badge.id);
            return (
              <li key={badge.id} className="flex items-center justify-between gap-3 py-2">
                <div className="min-w-0">
                  <p className="text-sm font-medium">{badge.name}</p>
                  <p className="text-xs text-muted-foreground">{badge.description} • +{badge.points} pontos</p>
                </div>
                <Button
                  size="sm"
                  variant={tem ? "outline" : "default"}
                  disabled={gravando !== null}
                  aria-label={`${tem ? "Tirar" : "Dar"} a medalha ${badge.name}`}
                  onClick={() => (tem ? setATirar(badge) : void gravar(badge, onDar))}
                >
                  {gravando === badge.id && <Loader2 className="mr-1 h-3.5 w-3.5 animate-spin" />}
                  {tem ? "Tirar" : "Dar"}
                </Button>
              </li>
            );
          })}
        </ul>
      </CardContent>

      <AlertDialog open={aTirar !== null} onOpenChange={(aberto) => { if (!aberto) setATirar(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Tirar a medalha {aTirar?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              {nomeDoAgente} perde a medalha e os pontos que ela somou na semana em que foi dada.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={() => { if (aTirar) void gravar(aTirar, onTirar); }}>Tirar medalha</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}
