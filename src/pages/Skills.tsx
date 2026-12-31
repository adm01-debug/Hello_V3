import { useState } from 'react';
import { useSkills } from '@/hooks/useSkills';
import { NeonPageLayout } from '@/components/layout/NeonPageLayout';
import { NeonPageHeader } from '@/components/layout/NeonPageHeader';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Star, Plus, Award } from 'lucide-react';
import { usePageTitle } from '@/hooks/usePageTitle';

export default function Skills() {
  usePageTitle('Habilidades');
  const { skills, agentSkills, agents, createSkill, upsertAgentSkill } = useSkills();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: '', category: 'general', description: '' });
  const [creating, setCreating] = useState(false);

  const handleCreate = () => {
    if (creating || !form.name.trim()) return;
    setCreating(true);
    createSkill({ ...form, is_active: true }, { onSettled: () => setCreating(false) });
    setForm({ name: '', category: 'general', description: '' });
    setOpen(false);
  };

  const grouped: Record<string, typeof skills> = {};
  skills.forEach((s) => {
    grouped[s.category] = grouped[s.category] || [];
    grouped[s.category].push(s);
  });

  const handleProficiency = (agentName: string, skillId: string, value: string) => {
    const proficiency = Number(value);
    if (!Number.isInteger(proficiency) || proficiency < 1 || proficiency > 5) return;
    const existing = agentSkills.find(
      (as) => as.agent_name === agentName && as.skill_id === skillId
    );
    upsertAgentSkill({
      agent_name: agentName,
      skill_id: skillId,
      proficiency,
      ...(existing?.certified_at ? { certified_at: existing.certified_at } : {}),
    });
  };

  const agentMap: Record<string, Record<string, number>> = {};
  agents.forEach((agent) => {
    agentMap[agent.name] = {};
  });
  agentSkills.forEach((as) => {
    agentMap[as.agent_name] = agentMap[as.agent_name] || {};
    agentMap[as.agent_name][as.skill_id] = as.proficiency;
  });
  const agentNames = Object.keys(agentMap).sort((a, b) => a.localeCompare(b));

  return (
    <NeonPageLayout>
      <NeonPageHeader
        title="Habilidades"
        description="Catálogo e proficiência por agente"
        icon={<Award className="h-5 w-5" />}
      />

      <Tabs defaultValue="catalog">
        <TabsList>
          <TabsTrigger value="catalog">Catálogo ({skills.length})</TabsTrigger>
          <TabsTrigger value="matrix">Matriz por Agente</TabsTrigger>
        </TabsList>

        <TabsContent value="catalog" className="space-y-4 mt-4">
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button size="sm">
                <Plus className="h-4 w-4 mr-1" />
                Nova Habilidade
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Nova Habilidade</DialogTitle>
              </DialogHeader>
              <div className="space-y-3">
                <div>
                  <Label htmlFor="skills-nome">Nome</Label>
                  <Input id="skills-nome"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                  />
                </div>
                <div>
                  <Label htmlFor="skills-categoria">Categoria</Label>
                  <Input id="skills-categoria"
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                  />
                </div>
                <div>
                  <Label htmlFor="skills-descricao">Descrição</Label>
                  <Input id="skills-descricao"
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                  />
                </div>
              </div>
              <DialogFooter>
                <Button onClick={handleCreate} disabled={creating}>
                  Criar
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          {Object.entries(grouped).map(([cat, items]) => (
            <Card key={cat}>
              <CardHeader className="pb-2">
                <CardTitle className="text-base capitalize">{cat}</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-wrap gap-2">
                {items.map((s) => (
                  <Badge key={s.id} variant="outline" className="gap-1">
                    <Star className="h-3 w-3" />
                    {s.name}
                  </Badge>
                ))}
              </CardContent>
            </Card>
          ))}
        </TabsContent>

        <TabsContent value="matrix" className="mt-4">
          <Card>
            <CardContent className="p-0 overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-accent/30">
                  <tr>
                    <th className="p-2 text-left">Agente</th>
                    {skills.map((s) => (
                      <th key={s.id} className="p-2 text-center text-xs">
                        {s.name}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {agentNames.map((agent) => {
                    const skillMap = agentMap[agent];
                    return (
                      <tr key={agent} className="border-t border-border">
                        <td className="p-2 font-medium">{agent}</td>
                        {skills.map((s) => (
                          <td key={s.id} className="p-2 text-center">
                            <Select
                              value={skillMap[s.id] ? String(skillMap[s.id]) : undefined}
                              onValueChange={(value) => handleProficiency(agent, s.id, value)}
                            >
                              <SelectTrigger
                                className="mx-auto h-7 w-16 text-xs"
                                aria-label={`Profici?ncia de ${agent} em ${s.name}`}
                              >
                                <SelectValue placeholder="-" />
                              </SelectTrigger>
                              <SelectContent>
                                {[1, 2, 3, 4, 5].map((level) => (
                                  <SelectItem key={level} value={String(level)}>
                                    {level}/5
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </td>
                        ))}
                      </tr>
                    );
                  })}
                  {agentNames.length === 0 && (
                    <tr>
                      <td
                        colSpan={skills.length + 1}
                        className="p-8 text-center text-muted-foreground"
                      >
                        Nenhuma proficiência cadastrada
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </NeonPageLayout>
  );
}
