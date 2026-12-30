-- Tudo o que foi dito numa ligacao segue a regra de quem pode ouvi-la, gravado ou ao vivo. O fax tambem.
--
-- Regra do dono (26/12/2026): atendente o proprio, gestor o da equipe, administrador tudo. A 20261227010000 fez
-- isso para o audio, o texto da gravacao, o resumo de reuniao e o alerta de palavra. Aqui entram:
--   1. o texto ao vivo e o que sai dele: transcricao, busca, resumo, analise, momentos, traducao e dica;
--   2. o fax e o arquivo dele, o arquivo de exportacao e a chamada estacionada;
--   3. pessoa desligada no DP perde o papel de gestor em tudo, nao so no audio;
--   4. arquivar ligacao exige motivo e autor tambem do servidor, e fica na auditoria;
--   5. o controle de transcricao das gravacoes nao se esvazia.
--
-- Nada e apagado. Producao em 27/12/2026: 0 linhas nas tabelas 1, 2 e 5, e nenhum login ligado a pessoa do DP.
-- Depende da 20261227010000. Idempotente. Volta: supabase/voltas/20261227_texto_segue_o_audio.sql.

-- ---------------------------------------------------------------------------
-- 1. Texto ao vivo e o que sai dele
--    Restritiva: vale por cima das policies que ja existem. So a entrada fica livre, para quem atende nao
--    perder o texto da propria ligacao por falta de vinculo.
-- ---------------------------------------------------------------------------
do $texto$
declare
  v_tabela text;
begin
  foreach v_tabela in array array['call_transcripts_searchable', 'call_summaries', 'call_analyses',
                                  'call_key_moments', 'call_translations', 'live_assist_signals'] loop
    -- Ja existe em producao; escrito aqui para nao depender do privilegio padrao do projeto.
    execute format('grant select, insert, update, delete on public.%I to authenticated', v_tabela);
    execute format('drop policy if exists texto_segue_o_audio on public.%I', v_tabela);
    execute format($q$
      create policy texto_segue_o_audio on public.%I as restrictive for all to authenticated
        using ((select public.gravacao_ve_todas()) or exists (
          select 1 from public.call_sessions cs
           where cs.id = %I.call_session_id
             and cs.atendente_ref in (select public.gravacao_atendentes_visiveis())))
        with check (true) $q$, v_tabela, v_tabela);
  end loop;
end
$texto$;

-- A transcricao de gravacao ja segue o audio dela (transcricao_segue_a_ligacao); aqui, a feita ao vivo.
drop policy if exists texto_segue_o_audio on public.call_transcriptions;
create policy texto_segue_o_audio on public.call_transcriptions
  as restrictive for all to authenticated
  using (gravacao_id is not null or (select public.gravacao_ve_todas()) or exists (
    select 1 from public.call_sessions cs
     where cs.id = call_transcriptions.call_session_id
       and cs.atendente_ref in (select public.gravacao_atendentes_visiveis())))
  with check (true);

-- ---------------------------------------------------------------------------
-- 2. Fax: do autor, do gestor dele e do administrador. O arquivo nao se apaga pelo cliente.
-- ---------------------------------------------------------------------------
create or replace function public.pessoa_visivel(p_usuario text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $fn$
  select public.gravacao_ve_todas()
      or (p_usuario = auth.uid()::text and public.gravacao_papel() is not null)
      or exists (
        select 1 from public.user_profiles p
          left join public.agents a on a.id = p.agent_id
         where p.id::text = p_usuario
           and coalesce(p.colaborador_origem_id, a.colaborador_origem_id)
               in (select public.gravacao_colaboradores_visiveis()))
$fn$;
comment on function public.pessoa_visivel(text) is
  'O que e desta pessoa pode ser visto por quem esta logado: ela mesma, o gestor dela ou administrador.';
revoke all on function public.pessoa_visivel(text) from public, anon;
grant execute on function public.pessoa_visivel(text) to authenticated, service_role;

-- A tela nao informa o autor: o banco preenche. Sem autor (fax recebido), so administrador ve.
alter table public.virtual_fax alter column created_by set default (auth.uid())::text;

-- Ja existe em producao, como acima.
grant select, insert, update, delete on public.virtual_fax to authenticated;
drop policy if exists fax_segue_o_audio on public.virtual_fax;
create policy fax_segue_o_audio on public.virtual_fax
  as restrictive for all to authenticated
  using (public.pessoa_visivel(created_by)) with check (true);

-- Nao existe na producao, mas o repositorio a cria num banco novo.
drop policy if exists "Admin/Supervisor manage fax docs" on storage.objects;
drop policy if exists storage_select_authenticated on storage.objects;
create policy storage_select_authenticated on storage.objects
  for select to authenticated
  using (
    bucket_id = 'queue-audio'
    or (bucket_id = 'data-lake-exports' and (select public.is_admin()))
    or (bucket_id = 'virtual-fax-docs' and public.pessoa_visivel(owner_id))
  );

-- Exportacao: so administrador envia e le; ninguem apaga pelo cliente. As funcoes gravam pelo servidor.
-- A entrada repete a regra da 20261227010000, com `data-lake-exports` so para administrador.
drop policy if exists "Admins manage data lake files" on storage.objects; -- como a do fax, so existe no repositorio
drop policy if exists storage_insert_authenticated on storage.objects;
create policy storage_insert_authenticated on storage.objects
  for insert to authenticated
  with check (
    bucket_id in ('queue-audio', 'virtual-fax-docs')
    or (bucket_id = 'data-lake-exports' and (select public.is_admin()))
    or case when bucket_id = 'call-recordings' and name like 'recordings/%'
                 and public.gravacao_caminho_valido(name) then
         -- na raiz (conferencia) ou na pasta de uma ligacao que a pessoa pode gravar
         (storage.foldername(name))[2] is null
         or (select public.is_admin_or_supervisor())
         or exists (select 1 from public.call_sessions cs
                     where cs.id::text = (storage.foldername(name))[2]
                       and cs.agent_name = public.get_user_agent_name())
       else false end
  );
drop policy if exists storage_delete_authenticated on storage.objects;
create policy storage_delete_authenticated on storage.objects
  for delete to authenticated
  using (bucket_id = 'queue-audio' and (select public.is_admin_or_supervisor()));

-- Chamada estacionada: enquanto espera, qualquer pessoa que atende precisa ve-la para puxar. Depois, so quem
-- estacionou, quem puxou, o gestor deles e administrador. O registro nao se apaga.
grant select, insert, update on public.parked_calls to authenticated; -- ja existe em producao
drop policy if exists parked_calls_delete_admin on public.parked_calls;
revoke delete, truncate on public.parked_calls from anon, authenticated;
drop policy if exists estacionada_de_quem_atende on public.parked_calls;
create policy estacionada_de_quem_atende on public.parked_calls
  as restrictive for all to authenticated
  using ((status = 'parked' and (select public.gravacao_papel()) is not null)
         or public.pessoa_visivel(parked_by::text) or public.pessoa_visivel(retrieved_by::text))
  with check (true);

-- ---------------------------------------------------------------------------
-- 3. Desligado no DP deixa de ser gestor em tudo
--    O papel fica inativo em user_roles, que e onde todas as regras, funcoes e telas olham. O DP avisa pelo
--    espelho, atualizado de hora em hora. Quem voltar a empresa recebe o papel de novo em Papeis.
-- ---------------------------------------------------------------------------
create or replace function public.gestor_desligado_perde_papel()
returns trigger
language plpgsql
security definer
set search_path = ''
as $fn$
begin
  update public.user_roles ur
     set is_active = false
    from public.user_profiles p
    left join public.agents a on a.id = p.agent_id
    join public.rh_colaboradores_espelho e
      on e.origem_id = coalesce(p.colaborador_origem_id, a.colaborador_origem_id)
   where ur.user_id = p.id
     and ur.role = 'supervisor'
     and ur.is_active is not false
     and (lower(e.status) ~ '^(deslig|inativ|demit)' or e.data_desligamento <= current_date);
  return null;
end;
$fn$;
revoke all on function public.gestor_desligado_perde_papel() from public, anon, authenticated;

drop trigger if exists gestor_desligado_perde_papel on public.rh_colaboradores_espelho;
create trigger gestor_desligado_perde_papel
  after insert or update on public.rh_colaboradores_espelho
  for each statement execute function public.gestor_desligado_perde_papel();

-- Ligar o login a quem ja saiu, ou devolver o papel a quem saiu, da no mesmo.
drop trigger if exists gestor_desligado_perde_papel on public.user_profiles;
create trigger gestor_desligado_perde_papel
  after insert or update of colaborador_origem_id, agent_id on public.user_profiles
  for each statement execute function public.gestor_desligado_perde_papel();
drop trigger if exists gestor_desligado_perde_papel on public.agents;
create trigger gestor_desligado_perde_papel
  after update of colaborador_origem_id on public.agents
  for each statement execute function public.gestor_desligado_perde_papel();
drop trigger if exists z_gestor_desligado_perde_papel on public.user_roles;
create trigger z_gestor_desligado_perde_papel
  after insert or update of role, is_active, expires_at on public.user_roles
  for each statement when (pg_trigger_depth() = 0)
  execute function public.gestor_desligado_perde_papel();

-- Unica regra que olhava o papel de gestor sem conferir se ele esta ativo.
-- O privilegio ja existe em producao, como acima.
grant select on public.call_control_audit_logs to authenticated;
drop policy if exists "Admins can view call control audit" on public.call_control_audit_logs;
create policy "Admins can view call control audit" on public.call_control_audit_logs
  for select to authenticated using ((select public.is_admin_or_supervisor()));

-- ---------------------------------------------------------------------------
-- 4. Arquivar ligacao: motivo e autor para todos, inclusive o servidor
-- ---------------------------------------------------------------------------
alter table public.call_sessions drop constraint if exists ligacao_arquivada_com_motivo;
alter table public.call_sessions add constraint ligacao_arquivada_com_motivo check (
  case when arquivada_em is null then arquivada_por is null and arquivo_motivo is null
       else arquivada_por is not null and arquivo_motivo is not null
            and char_length(btrim(arquivo_motivo)) between 5 and 500 end);

-- Pelas funcoes ligacao_arquivar e ligacao_reabrir a auditoria ja sai com o motivo. Direto na tabela, sai daqui.
create or replace function public.ligacao_arquivo_auditado()
returns trigger
language plpgsql
security definer
set search_path = ''
as $fn$
begin
  if coalesce(current_setting('app.arquivando_ligacao', true), '') <> new.id::text then
    perform public.log_audit_event(
      case when new.arquivada_em is null then 'ligacao_reaberta' else 'ligacao_arquivada' end,
      'call_session', new.id::text,
      jsonb_build_object('motivo', new.arquivo_motivo, 'arquivada_por', new.arquivada_por, 'direto_na_tabela', true,
                         'motivo_anterior', old.arquivo_motivo, 'arquivada_por_anterior', old.arquivada_por));
  end if;
  return null;
end;
$fn$;
revoke all on function public.ligacao_arquivo_auditado() from public, anon, authenticated;
drop trigger if exists ligacao_arquivo_auditado on public.call_sessions;
create trigger ligacao_arquivo_auditado
  after update of arquivada_em, arquivada_por, arquivo_motivo on public.call_sessions
  for each row when (row(old.arquivada_em, old.arquivada_por, old.arquivo_motivo)
                     is distinct from row(new.arquivada_em, new.arquivada_por, new.arquivo_motivo))
  execute function public.ligacao_arquivo_auditado();

-- ---------------------------------------------------------------------------
-- 5. Controle de transcricao das gravacoes: nao se apaga nem se esvazia
-- ---------------------------------------------------------------------------
drop trigger if exists gravacao_transcricao_nao_apaga on public.gravacao_transcricoes;
create trigger gravacao_transcricao_nao_apaga
  before delete on public.gravacao_transcricoes
  for each row execute function public.gravacao_recusa_apagar();
drop trigger if exists gravacao_transcricao_nao_trunca on public.gravacao_transcricoes;
create trigger gravacao_transcricao_nao_trunca
  before truncate on public.gravacao_transcricoes
  for each statement execute function public.gravacao_recusa_apagar();
-- O projeto da tudo ao servidor em tabela nova; aqui fica so o que a funcao usa.
revoke delete, truncate on public.gravacao_transcricoes from service_role;
revoke insert, update, delete, truncate on public.gravacoes_lista from service_role;
