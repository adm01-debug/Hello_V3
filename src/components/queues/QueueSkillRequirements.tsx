import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { AlertTriangle, Loader2, Plus, Trash2 } from 'lucide-react';
import {
  MIN_PROFICIENCY_RANGE,
  WEIGHT_RANGE,
  type QueueSkillRequirement,
} from '@/hooks/useQueueSkillRequirements';

export interface QueueSkillRequirementsProps {
  queueName: string;
  requirements: readonly QueueSkillRequirement[];
  skillOptions: readonly { id: string; name: string; category: string }[];
  canManage: boolean;
  loading?: boolean;
  error?: boolean;
  saving?: boolean;
  onAdd: (input: { skill_id: string; min_proficiency: number; weight: number }) => void;
  onRemove: (id: string) => void;
}

const NO_SKILL = '__none__';

/**
 * Requisitos que a fila exige para distribuir por habilidade.
 * Sem nenhum requisito, `strategy = 'skillbased'` nao tem efeito.
 */
export function QueueSkillRequirements({
  queueName,
  requirements,
  skillOptions,
  canManage,
  loading = false,
  error = false,
  saving = false,
  onAdd,
  onRemove,
}: QueueSkillRequirementsProps) {
  const [skillId, setSkillId] = useState<string>(NO_SKILL);
  const [minProficiency, setMinProficiency] = useState('3');
  const [weight, setWeight] = useState('1');

  const usedIds = new Set(requirements.map((requirement) => requirement.skill_id));
  const available = skillOptions.filter((skill) => !usedIds.has(skill.id));
  const nameById = new Map(skillOptions.map((skill) => [skill.id, skill] as const));

  const handleAdd = () => {
    if (skillId === NO_SKILL) return;
    onAdd({
      skill_id: skillId,
      min_proficiency: Number(minProficiency),
      weight: Number(weight),
    });
    setSkillId(NO_SKILL);
    setMinProficiency('3');
    setWeight('1');
  };

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base">Habilidades exigidas por &quot;{queueName}&quot;</CardTitle>
        <p className="text-sm text-muted-foreground">
          Usado quando a estrategia e &quot;Por habilidade&quot;. Sem requisito, a fila nao filtra
          ninguem por competencia.
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        {error && (
          <Alert variant="destructive">
            <AlertTriangle className="h-4 w-4" aria-hidden="true" />
            <AlertDescription>Nao foi possivel carregar os requisitos.</AlertDescription>
          </Alert>
        )}

        {loading ? (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            Carregando...
          </div>
        ) : requirements.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Nenhuma habilidade exigida ainda.
          </p>
        ) : (
          <ul className="divide-y divide-border rounded-md border border-border">
            {requirements.map((requirement) => {
              const skill = nameById.get(requirement.skill_id);
              return (
                <li key={requirement.id} className="flex items-center justify-between gap-3 p-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">
                      {skill?.name ?? 'Habilidade removida'}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {skill ? `${skill.category} - ` : ''}
                      proficiencia minima {requirement.min_proficiency}/5 - peso{' '}
                      {requirement.weight}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="secondary">{requirement.min_proficiency}/5</Badge>
                    {canManage && (
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button variant="ghost" size="sm" aria-label={`Remover requisito de ${skill?.name ?? 'habilidade'}`}>
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Remover requisito de habilidade?</AlertDialogTitle>
                            <AlertDialogDescription>
                              O requisito de {skill?.name ?? 'habilidade'} deixará de ser exigido na fila {queueName}.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancelar</AlertDialogCancel>
                            <AlertDialogAction className="h-9" onClick={() => onRemove(requirement.id)}>Remover</AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        {canManage && (
          <div className="grid gap-3 sm:grid-cols-[2fr_1fr_1fr_auto] sm:items-end">
            <div>
              <Label htmlFor="skill-requirement-skill">Habilidade</Label>
              <Select value={skillId} onValueChange={setSkillId}>
                <SelectTrigger id="skill-requirement-skill">
                  <SelectValue placeholder="Escolha a habilidade" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NO_SKILL}>Escolha a habilidade</SelectItem>
                  {available.map((skill) => (
                    <SelectItem key={skill.id} value={skill.id}>
                      {skill.name} ({skill.category})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="skill-requirement-min">Minimo</Label>
              <Input
                id="skill-requirement-min"
                type="number"
                min={MIN_PROFICIENCY_RANGE.min}
                max={MIN_PROFICIENCY_RANGE.max}
                value={minProficiency}
                onChange={(event) => setMinProficiency(event.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="skill-requirement-weight">Peso</Label>
              <Input
                id="skill-requirement-weight"
                type="number"
                step="0.1"
                min={WEIGHT_RANGE.min}
                max={WEIGHT_RANGE.max}
                value={weight}
                onChange={(event) => setWeight(event.target.value)}
              />
            </div>
            <Button
              onClick={handleAdd}
              disabled={skillId === NO_SKILL || saving}
            >
              <Plus className="mr-2 h-4 w-4" aria-hidden="true" />
              Adicionar
            </Button>
          </div>
        )}

        {canManage && available.length === 0 && skillOptions.length > 0 && requirements.length > 0 && (
          <p className="text-xs text-muted-foreground">
            Todas as habilidades do catalogo ja foram exigidas por esta fila.
          </p>
        )}

        {canManage && skillOptions.length === 0 && (
          <p className="text-xs text-muted-foreground">
            O catalogo de habilidades esta vazio. Cadastre habilidades na pagina Habilidades.
          </p>
        )}
      </CardContent>
    </Card>
  );
}