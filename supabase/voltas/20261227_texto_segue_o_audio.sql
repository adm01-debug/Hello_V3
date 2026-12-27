-- Volta de 20261227030000_texto_segue_o_audio.sql.
--
-- NAO e migration e nenhum workflow roda este arquivo: e para uma emergencia, com decisao do dono.
-- ATENCAO: a parte 1 devolve ao gestor o texto ao vivo de TODAS as equipes. Use so se a regra nova esconder
-- texto de quem deveria ver, e corrija antes o vinculo login-ramal-pessoa, que costuma ser a causa.
-- Fica como esta: fax e arquivo dele, exportacao, chamada estacionada, trava do controle de transcricao, motivo
-- para arquivar e auditoria.
-- Papel ja desativado nao volta sozinho: reative em Papeis.
begin;

-- 1. texto ao vivo
do $texto$
declare
  v_tabela text;
begin
  foreach v_tabela in array array['call_transcripts_searchable', 'call_summaries', 'call_analyses', 'call_key_moments',
                                  'call_translations', 'live_assist_signals', 'call_transcriptions'] loop
    execute format('drop policy if exists texto_segue_o_audio on public.%I', v_tabela);
  end loop;
end
$texto$;

-- 3. papel de gestor deixa de sair sozinho com o desligamento
drop trigger if exists gestor_desligado_perde_papel   on public.rh_colaboradores_espelho;
drop trigger if exists gestor_desligado_perde_papel   on public.user_profiles;
drop trigger if exists gestor_desligado_perde_papel   on public.agents;
drop trigger if exists z_gestor_desligado_perde_papel on public.user_roles;

commit;
