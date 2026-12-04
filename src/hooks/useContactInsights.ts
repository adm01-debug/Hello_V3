import { useState, useEffect, useMemo } from 'react';
import { useContacts, Contact, ContactInteraction } from '@/hooks/useContacts';
import { supabase } from '@/integrations/supabase/client';
import { logger } from '@/lib/logger';

/** Janela padrao dos agregados de interacao (mesma dos 90 dias do plano). */
const INTERACTION_METRICS_WINDOW_DAYS = 90;

interface InteractionMetrics {
  total: number;
  distinct_contacts: number;
  window_days: number;
  por_tipo: Record<string, number>;
  por_dia: Array<{ date: string; count: number }>;
  sentimento: Record<string, number>;
}

interface PersonalityProfile {
  personality_traits: string[];
  communication_style: string;
  preferred_contact_time: string;
  interests: string[];
  pain_points: string[];
  buying_signals: string[];
  relationship_status: string;
  engagement_level: string;
  sentiment_trend: string;
  recommendations: string[];
  summary: string;
}

export interface DashboardMetrics {
  totalContacts: number;
  contactsWithProfile: number;
  totalInteractions: number;
  avgInteractionsPerContact: number;
  sentimentDistribution: { name: string; value: number; color: string }[];
  engagementDistribution: { name: string; value: number; color: string }[];
  relationshipDistribution: { name: string; value: number; color: string }[];
  topInterests: { name: string; count: number }[];
  topPainPoints: { name: string; count: number }[];
  topBuyingSignals: { name: string; count: number }[];
  allRecommendations: { recommendation: string; contactName: string; contactId: string }[];
  interactionsTrend: { date: string; count: number }[];
  vipContacts: Contact[];
  atRiskContacts: Contact[];
}

const COLORS = {
  positive: '#22c55e',
  neutral: '#f59e0b',
  negative: '#ef4444',
  high: '#22c55e',
  medium: '#f59e0b',
  low: '#ef4444',
  novo: '#3b82f6',
  em_desenvolvimento: '#f59e0b',
  estabelecido: '#22c55e',
  vip: '#a855f7'
};

export function useContactInsights() {
  const { contacts, isLoading: loadingContacts, fetchContacts } = useContacts();
  const [interactionMetrics, setInteractionMetrics] = useState<InteractionMetrics | null>(null);
  const [loadingInteractions, setLoadingInteractions] = useState(true);

  useEffect(() => {
    // Etapa 239: antes era `select('*')` em `contact_interactions` sem limite
    // nem janela — o painel ficava mais lento a cada mes e, passando do teto
    // do PostgREST, mostrava numero truncado como se fosse completo.
    // Agora o banco devolve so os agregados da janela (`get_contact_interaction_metrics`).
    const fetchInteractionMetrics = async () => {
      setLoadingInteractions(true);
      try {
        const { data, error } = await supabase.rpc('get_contact_interaction_metrics', {
          p_days: INTERACTION_METRICS_WINDOW_DAYS,
        });
        if (error) throw error;
        setInteractionMetrics((data ?? null) as unknown as InteractionMetrics | null);
      } catch (err) {
        logger.error('Error fetching interaction metrics:', err);
        setInteractionMetrics(null);
      } finally {
        setLoadingInteractions(false);
      }
    };
    fetchInteractionMetrics();
  }, []);

  const metrics: DashboardMetrics = useMemo(() => {
    const contactsWithProfile = contacts.filter(c =>
      c.personality_insights && Object.keys(c.personality_insights).length > 0
    );

    const sentimentCounts = { positivo: 0, neutro: 0, negativo: 0, melhorando: 0, piorando: 0 };
    const engagementCounts = { alto: 0, médio: 0, baixo: 0 };
    const relationshipCounts: Record<string, number> = { novo: 0, em_desenvolvimento: 0, estabelecido: 0, vip: 0 };
    const interestsCounts: Record<string, number> = {};
    const painPointsCounts: Record<string, number> = {};
    const buyingSignalsCounts: Record<string, number> = {};
    const allRecs: { recommendation: string; contactName: string; contactId: string }[] = [];

    contactsWithProfile.forEach(c => {
      const profile = c.personality_insights as unknown as PersonalityProfile;
      const sentiment = profile.sentiment_trend?.toLowerCase() || 'neutro';
      if (sentiment in sentimentCounts) sentimentCounts[sentiment as keyof typeof sentimentCounts]++;
      const engagement = profile.engagement_level?.toLowerCase() || 'médio';
      if (engagement in engagementCounts) engagementCounts[engagement as keyof typeof engagementCounts]++;
      const status = profile.relationship_status || 'novo';
      if (status in relationshipCounts) relationshipCounts[status]++;
      profile.interests?.forEach(i => { interestsCounts[i] = (interestsCounts[i] || 0) + 1; });
      profile.pain_points?.forEach(p => { painPointsCounts[p] = (painPointsCounts[p] || 0) + 1; });
      profile.buying_signals?.forEach(s => { buyingSignalsCounts[s] = (buyingSignalsCounts[s] || 0) + 1; });
      profile.recommendations?.forEach(rec => {
        allRecs.push({ recommendation: rec, contactName: c.name, contactId: c.id });
      });
    });

    const sortByCount = (counts: Record<string, number>) =>
      Object.entries(counts).map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count).slice(0, 5);

    const interactionsTrend = (interactionMetrics?.por_dia ?? [])
      .map((d) => ({ date: d.date, count: Number(d.count) }))
      .slice(-30);
    const totalInteractions = Number(interactionMetrics?.total ?? 0);

    const vipContacts = contactsWithProfile.filter(c => {
      const p = c.personality_insights as unknown as PersonalityProfile;
      return p.relationship_status === 'vip' || p.engagement_level?.toLowerCase() === 'alto';
    });

    const atRiskContacts = contactsWithProfile.filter(c => {
      const p = c.personality_insights as unknown as PersonalityProfile;
      return p.sentiment_trend?.toLowerCase() === 'negativo' || p.sentiment_trend?.toLowerCase() === 'piorando' || p.engagement_level?.toLowerCase() === 'baixo';
    });

    return {
      totalContacts: contacts.length,
      contactsWithProfile: contactsWithProfile.length,
      totalInteractions,
      avgInteractionsPerContact: contacts.length > 0 ? Math.round((totalInteractions / contacts.length) * 10) / 10 : 0,
      sentimentDistribution: [
        { name: 'Positivo', value: sentimentCounts.positivo + sentimentCounts.melhorando, color: COLORS.positive },
        { name: 'Neutro', value: sentimentCounts.neutro, color: COLORS.neutral },
        { name: 'Negativo', value: sentimentCounts.negativo + sentimentCounts.piorando, color: COLORS.negative },
      ].filter(s => s.value > 0),
      engagementDistribution: [
        { name: 'Alto', value: engagementCounts.alto, color: COLORS.high },
        { name: 'Médio', value: engagementCounts.médio, color: COLORS.medium },
        { name: 'Baixo', value: engagementCounts.baixo, color: COLORS.low },
      ].filter(s => s.value > 0),
      relationshipDistribution: [
        { name: 'Novo', value: relationshipCounts.novo, color: COLORS.novo },
        { name: 'Em Desenvolvimento', value: relationshipCounts.em_desenvolvimento, color: COLORS.em_desenvolvimento },
        { name: 'Estabelecido', value: relationshipCounts.estabelecido, color: COLORS.estabelecido },
        { name: 'VIP', value: relationshipCounts.vip, color: COLORS.vip },
      ].filter(s => s.value > 0),
      topInterests: sortByCount(interestsCounts),
      topPainPoints: sortByCount(painPointsCounts),
      topBuyingSignals: sortByCount(buyingSignalsCounts),
      allRecommendations: allRecs.slice(0, 10),
      interactionsTrend,
      vipContacts: vipContacts.slice(0, 5),
      atRiskContacts: atRiskContacts.slice(0, 5),
    };
  }, [contacts, interactionMetrics]);

  const isLoading = loadingContacts || loadingInteractions;
  const profileCoverage = metrics.totalContacts > 0 ? Math.round((metrics.contactsWithProfile / metrics.totalContacts) * 100) : 0;

  return { metrics, isLoading, profileCoverage, fetchContacts };
}
