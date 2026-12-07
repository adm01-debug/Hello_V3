import { useCallback } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { QueueSkillRequirements } from '@/components/queues/QueueSkillRequirements';
import { useQueueSkillRequirements } from '@/hooks/useQueueSkillRequirements';
import { useSkills } from '@/hooks/useSkills';
import type { CallQueue } from '@/lib/call-queue';

export interface QueueSkillDialogProps {
  queue: CallQueue | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  canManage: boolean;
}

/** Gerencia os requisitos de habilidade de uma fila `skillbased`. */
export function QueueSkillDialog({ queue, open, onOpenChange, canManage }: QueueSkillDialogProps) {
  const {
    byQueueName,
    isLoading,
    isError,
    upsertRequirement,
    removeRequirement,
  } = useQueueSkillRequirements();
  const { skills } = useSkills();
  const queueName = queue?.name ?? '';
  const requirements = queueName ? (byQueueName[queueName] ?? []) : [];

  const handleAdd = useCallback(
    (input: { skill_id: string; min_proficiency: number; weight: number }) => {
      if (!queueName) return;
      upsertRequirement.mutate({ queue_name: queueName, ...input });
    },
    [queueName, upsertRequirement],
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Habilidades exigidas</DialogTitle>
          <DialogDescription>
            Defina o que um agente precisa ter para receber chamadas desta fila quando a
            estrategia e &quot;Por habilidade&quot;.
          </DialogDescription>
        </DialogHeader>

        <QueueSkillRequirements
          queueName={queueName}
          requirements={requirements}
          skillOptions={skills.map((skill) => ({
            id: skill.id,
            name: skill.name,
            category: skill.category,
          }))}
          canManage={canManage}
          loading={isLoading}
          error={isError}
          saving={upsertRequirement.isPending}
          onAdd={handleAdd}
          onRemove={(id) => removeRequirement.mutate(id)}
        />
      </DialogContent>
    </Dialog>
  );
}