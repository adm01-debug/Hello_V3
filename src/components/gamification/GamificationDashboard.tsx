import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BadgesShowcase } from "./BadgesShowcase";
import { GerenciarMedalhas } from "./GerenciarMedalhas";
import { WeeklyRanking } from "./WeeklyRanking";
import { AgentGoalsProgress } from "./AgentGoalsProgress";
import { Trophy, Target, Medal, RefreshCw } from "lucide-react";
import { useAgentStatus } from "@/hooks/useAgentStatus";
import { useGamification } from "@/hooks/useGamification";

export function GamificationDashboard() {
  const { agents, currentAgent } = useAgentStatus();
  const [agenteId, setAgenteId] = useState<string>();
  // Muda a cada "Atualizar": ranking e metas buscam os proprios dados ao montar.
  const [rodada, setRodada] = useState(0);
  const { badges, agentBadges, isLoading, falhaAoConsultar, refetch, awardBadge, revokeBadge } = useGamification(agenteId);

  useEffect(() => {
    if (currentAgent?.id) setAgenteId((atual) => atual ?? currentAgent.id);
  }, [currentAgent?.id]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Trophy className="h-7 w-7 text-primary-text" />
          <h2 className="text-2xl font-bold text-foreground">Gamificação</h2>
        </div>
        <div className="flex items-center gap-2">
          <Select value={agenteId ?? ""} onValueChange={setAgenteId}>
            <SelectTrigger className="w-52" aria-label="Agente"><SelectValue placeholder="Escolha um agente" /></SelectTrigger>
            <SelectContent>
              {agents.map((agente) => <SelectItem key={agente.id} value={agente.id}>{agente.name}</SelectItem>)}
            </SelectContent>
          </Select>
          <Button
            variant="outline"
            size="icon"
            aria-label="Atualizar"
            onClick={() => { refetch(); setRodada((r) => r + 1); }}
          >
            <RefreshCw className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <Tabs defaultValue="ranking" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="ranking" className="flex items-center gap-2">
            <Medal className="h-4 w-4" />
            Ranking Semanal
          </TabsTrigger>
          <TabsTrigger value="badges" className="flex items-center gap-2">
            <Trophy className="h-4 w-4" />
            Badges
          </TabsTrigger>
          <TabsTrigger value="goals" className="flex items-center gap-2">
            <Target className="h-4 w-4" />
            Metas
          </TabsTrigger>
        </TabsList>

        <TabsContent value="ranking">
          <Card>
            <CardHeader>
              <CardTitle>Ranking Semanal de Agentes</CardTitle>
            </CardHeader>
            <CardContent>
              <WeeklyRanking key={rodada} currentAgentId={agenteId} />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="badges">
          {agenteId ? (
            <div className="space-y-4">
              <BadgesShowcase
                badges={badges}
                agentBadges={agentBadges}
                isLoading={isLoading}
                falhaAoConsultar={falhaAoConsultar}
                onTentarDeNovo={() => { void refetch(); }}
              />
              {!isLoading && !falhaAoConsultar && badges.length > 0 && (
                <GerenciarMedalhas
                  key={agenteId}
                  badges={badges}
                  agentBadges={agentBadges}
                  nomeDoAgente={agents.find((a) => a.id === agenteId)?.name ?? currentAgent?.name ?? "esta pessoa"}
                  onDar={awardBadge}
                  onTirar={revokeBadge}
                />
              )}
            </div>
          ) : (
            <p className="py-8 text-center text-muted-foreground">Escolha um agente para ver as conquistas.</p>
          )}
        </TabsContent>

        <TabsContent value="goals">
          <Card>
            <CardHeader>
              <CardTitle>Metas da Semana</CardTitle>
            </CardHeader>
            <CardContent>
              <AgentGoalsProgress key={rodada} />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
