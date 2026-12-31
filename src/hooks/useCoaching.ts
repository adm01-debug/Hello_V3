import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { logger } from '@/lib/logger';
import { motivoDaEdge } from '@/lib/edgeError';

export interface CoachingRecommendation {
  id: string;
  agent_id: string;
  category: string;
  priority: 'high' | 'medium' | 'low';
  title: string;
  description: string;
  action_items: string[];
  metrics_snapshot: {
    totalCalls?: number;
    avgSatisfaction?: number;
    avgPerformance?: number;
    avgDuration?: number;
  } & Record<string, unknown>;
  status: 'pending' | 'in_progress' | 'completed' | 'dismissed';
  created_at: string;
  reviewed_at: string | null;
  completed_at: string | null;
}

export function useCoaching(agentId?: string) {
  // Achado 2/3/4: canal nomeado por instancia evita colidir quando o hook monta duas vezes.
  const idInstancia = useRef(Math.random().toString(36).slice(2));
  const [recommendations, setRecommendations] = useState<CoachingRecommendation[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  

  const fetchRecommendations = useCallback(async () => {
    if (!agentId) return;

    setIsLoading(true);
    const { data, error } = await supabase
      .from('coaching_recommendations')
      .select('*')
      .eq('agent_id', agentId)
      .order('created_at', { ascending: false });

    if (error) {
      logger.error('Error fetching recommendations:', error);
    } else {
      setRecommendations(data as CoachingRecommendation[]);
    }
    setIsLoading(false);
  }, [agentId]);

  const generateRecommendations = async () => {
    if (!agentId) return;

    setIsGenerating(true);
    try {
      const { data, error } = await supabase.functions.invoke('generate-coaching', {
        body: { agentId }
      });

      if (error) {
        throw error;
      }

      toast.success('🎯 Recomendações Geradas', { description: `${data.recommendations?.length || 0} novas recomendações de coaching foram criadas.` });

      await fetchRecommendations();
    } catch (error: unknown) {
      logger.error('Error generating recommendations:', error);
      toast.error('Não foi possível gerar as recomendações.', ...(await motivoDaEdge(error)));
    } finally {
      setIsGenerating(false);
    }
  };

  const updateStatus = async (id: string, status: CoachingRecommendation['status']) => {
    // O tipo gerado recusa excesso de propriedade; o cast e o mesmo que os
    // outros hooks usam para montar update parcial dinamico.
    const updates: Record<string, string> = { status };
    
    if (status === 'in_progress') {
      updates.reviewed_at = new Date().toISOString();
    } else if (status === 'completed') {
      updates.completed_at = new Date().toISOString();
    }

    const { error } = await supabase
      .from('coaching_recommendations')
      .update(updates as never)
      .eq('id', id);

    if (error) {
      logger.error('Error updating recommendation:', error);
      toast.error('Erro', { description: 'Não foi possível atualizar o status.' });
    } else {
      await fetchRecommendations();
      
      if (status === 'completed') {
        toast.success('✅ Recomendação Concluída', { description: 'A recomendação foi marcada como concluída.' });
      }
    }
  };

  const deleteRecommendation = async (id: string) => {
    const { error } = await supabase
      .from('coaching_recommendations')
      .delete()
      .eq('id', id);

    if (error) {
      logger.error('Error deleting recommendation:', error);
    } else {
      await fetchRecommendations();
    }
  };

  useEffect(() => {
    fetchRecommendations();
  }, [fetchRecommendations]);

  // Real-time subscription
  useEffect(() => {
    if (!agentId) return;

    // Canal inerte pela publicação vazia (A-393/A-394): relê as recomendações a cada 60 s.
    const poll = setInterval(() => { void fetchRecommendations(); }, 60_000);

    const channel = supabase
      .channel(`coaching-updates-${idInstancia.current}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'coaching_recommendations',
          filter: `agent_id=eq.${agentId}`,
        },
        () => {
          fetchRecommendations();
        }
      )
      .subscribe();

    return () => {
      clearInterval(poll);
      supabase.removeChannel(channel);
    };
  }, [agentId, fetchRecommendations]);

  return {
    recommendations,
    isLoading,
    isGenerating,
    generateRecommendations,
    updateStatus,
    deleteRecommendation,
    refetch: fetchRecommendations,
  };
}
