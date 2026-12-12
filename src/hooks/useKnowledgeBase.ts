import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { KB_ARTICLE_HISTORY_QUERY_KEY } from '@/hooks/useKbArticleHistory';
import { logger } from '@/lib/logger';
import { toast } from 'sonner';

export interface KbCategory {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  icon: string;
  parent_id: string | null;
  sort_order: number;
  is_published: boolean;
}

export interface KbArticle {
  id: string;
  category_id: string | null;
  title: string;
  slug: string;
  content: string;
  excerpt: string | null;
  tags: string[] | null;
  status: 'draft' | 'published' | 'archived';
  view_count: number;
  helpful_count: number;
  not_helpful_count: number;
  author_email: string | null;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

export function useKbCategories() {
  return useQuery({
    queryKey: ['kb-categories'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('kb_categories')
        .select('*')
        .eq('is_published', true)
        .order('sort_order', { ascending: true });
      if (error) {
        logger.error('useKbCategories.fetch', { error });
        throw error;
      }
      return (data ?? []) as KbCategory[];
    },
  });
}

 export function useKbArticles(params: {
   categoryId?: string;
   search?: string;
   // 'all' desliga o filtro de status: a RLS de kb_articles ja separa quem pode
   // ler rascunho (so admin/supervisor). Ausente = so publicados.
   status?: KbArticle['status'] | 'all';
   useSemantic?: boolean;
 } = {}) {
   return useQuery({
     queryKey: ['kb-articles', params],
     queryFn: async () => {
       // Se for busca semântica e houver termo de busca
       if (params.useSemantic && params.search && params.search.trim().length > 2) {
         try {
           // 1. Obter embedding do termo de busca via Edge Function (que chama Lovable AI Gateway)
           const { data: embeddingData, error: embedError } = await supabase.functions.invoke('embed-kb-article', {
             body: { text: params.search } // Precisaremos ajustar a function para aceitar texto puro além de record
           });
 
           if (embedError) throw embedError;
 
           // 2. Chamar RPC match_kb_articles
           const { data, error } = await supabase.rpc('match_kb_articles', {
             query_embedding: embeddingData.embedding,
             match_threshold: 0.5,
             match_count: 20,
             filter_category_id: (params.categoryId === 'all' || !params.categoryId) ? undefined : params.categoryId
           });
 
           if (error) throw error;
           const semantic = (data ?? []) as unknown as KbArticle[];

           // match_kb_articles fixa status='published' por dentro. Quando a tela
           // pede todos os status (editor procurando o proprio rascunho), completa
           // com o que a busca por palavra-chave encontra, senao rascunho nunca
           // aparece na busca semantica.
           if (params.status === 'all') {
             let extra = supabase
               .from('kb_articles')
               .select('*')
               .order('updated_at', { ascending: false })
               .limit(200);
             if (params.categoryId && params.categoryId !== 'all') {
               extra = extra.eq('category_id', params.categoryId);
             }
             const { data: resto } = await extra.textSearch('search_vector', params.search, {
               type: 'websearch',
               config: 'portuguese',
             });
             const vistos = new Set(semantic.map((a) => a.id));
             return [...semantic, ...((resto ?? []) as KbArticle[]).filter((a) => !vistos.has(a.id))];
           }

           return semantic;
         } catch (err) {
           // Fallback intencional: a busca por palavra-chave logo abaixo cobre
           // o caso (embedding indisponivel, edge fora, RPC recusada).
           logger.error('Semantic search failed, falling back to keyword search', err);
         }
       }
 
       // Fallback para busca por palavra-chave (TSVector)
       let q = supabase
         .from('kb_articles')
         .select('*')
         .order('updated_at', { ascending: false })
         .limit(200);
 
       // 'all' = sem filtro de status; qualquer outro valor filtra; ausente mantem
       // o comportamento historico (somente publicados).
       if (params.status && params.status !== 'all') q = q.eq('status', params.status);
       else if (!params.status) q = q.eq('status', 'published');
 
       if (params.categoryId && params.categoryId !== 'all') q = q.eq('category_id', params.categoryId);
       
       if (params.search && params.search.trim().length > 1) {
         q = q.textSearch('search_vector', params.search, {
           type: 'websearch',
           config: 'portuguese',
         });
       }
 
       const { data, error } = await q;
       if (error) {
         logger.error('useKbArticles.fetch', { error });
         throw error;
       }
       return (data ?? []) as KbArticle[];
     },
   });
 }

export function useKbArticle(id: string | null) {
  return useQuery({
    queryKey: ['kb-article', id],
    enabled: !!id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('kb_articles')
        .select('*')
        .eq('id', id!)
        .maybeSingle();
      if (error) {
        logger.error('useKbArticle.fetch', { error });
        throw error;
      }
      return data as KbArticle | null;
    },
  });
}

export function useUpsertArticle() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (article: Partial<KbArticle> & { title: string; slug: string; content: string }) => {
      const payload = {
        ...article,
        published_at:
          article.status === 'published' && !article.published_at
            ? new Date().toISOString()
            : article.published_at,
      };
      const { data, error } = await supabase
        .from('kb_articles')
        .upsert(payload as never)
        .select()
        .single();
      if (error) throw error;
      return data as KbArticle;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['kb-articles'] });
      // O artigo aberto vem de useKbArticle -> ['kb-article', id]; sem isso a tela segue com o texto antigo.
      queryClient.invalidateQueries({ queryKey: ['kb-article'] });
      // O trigger kb_article_history_trigger grava a versao; sem isso o historico so apareceria no reload.
      queryClient.invalidateQueries({ queryKey: KB_ARTICLE_HISTORY_QUERY_KEY });
      toast.success('Artigo salvo');
    },
    onError: (err) => {
      logger.error('useUpsertArticle.error', { err });
      toast.error('Falha ao salvar artigo');
    },
  });
}

export function useRecordKbView() {
  return useMutation({
    mutationFn: async (params: {
      articleId: string;
      conversationId?: string;
      wasHelpful?: boolean;
    }) => {
      const userRes = await supabase.auth.getUser();
      const userData = userRes?.data;
      const insertRes = await supabase.from('kb_article_views').insert({
        article_id: params.articleId,
        viewer_id: userData?.user?.id ?? null,
        viewer_type: 'agent',
        conversation_id: params.conversationId ?? null,
        was_helpful: params.wasHelpful ?? null,
      });
      if (insertRes?.error) {
        logger.error('useRecordKbView.error', { error: insertRes.error });
      }
    },
  });
}

/**
 * Gera o embedding dos artigos que ainda não têm vetor.
 * Sem isso o `match_kb_articles` nunca devolve nada: a busca semântica existe
 * no código mas a coluna `embedding` fica nula em artigo criado pela tela.
 */
export function useReindexKbEmbeddings() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase
        .from('kb_articles')
        .select('id, title, excerpt, content')
        .is('embedding', null)
        .eq('status', 'published')
        .limit(50);
      if (error) throw error;

      const pendentes = (data ?? []) as Array<{
        id: string;
        title: string;
        excerpt: string | null;
        content: string;
      }>;

      let ok = 0;
      const falhas: string[] = [];
      for (const artigo of pendentes) {
        const { error: embedError } = await supabase.functions.invoke('embed-kb-article', {
          body: { record: artigo },
        });
        if (embedError) falhas.push(artigo.title);
        else ok += 1;
      }
      return { pendentes: pendentes.length, ok, falhas };
    },
    onSuccess: ({ pendentes, ok, falhas }) => {
      queryClient.invalidateQueries({ queryKey: ['kb-articles'] });
      if (pendentes === 0) {
        toast.info('Todos os artigos publicados já estão indexados');
      } else if (falhas.length === 0) {
        toast.success(`Busca semântica reindexada: ${ok} artigo(s)`);
      } else {
        toast.warning(`${ok} de ${pendentes} artigos reindexados; ${falhas.length} falharam`);
      }
    },
    onError: (err) => {
      logger.error('useReindexKbEmbeddings.error', { err });
      toast.error('Falha ao reindexar a busca semântica');
    },
  });
}
