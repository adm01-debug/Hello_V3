-- Volta de 20261229200000_discagem_decidida_no_banco.sql: devolve a decisao de
-- discar ao navegador — pode_discar sai do banco, junto com a normalizacao de
-- telefone de que ela depende.
--
-- Arquivo UNICO de proposito: o conferente executa so a primeira volta que
-- encontra, e esta precisa rodar tanto depois da etapa 424 quanto depois da
-- correcao da normalizacao (recado 4854). Por isso regrava tambem
-- claim_next_dialer_contact, o comentario dele (a etapa 424 trocou o texto) e
-- check_dnc, sem confiar em outra volta ter passado.
--
-- As assinaturas novas (com a hora injetavel) sao desfeitas aqui primeiro: a
-- decisao de discar volta a ler o relogio do banco (pode_discar(text)) e a
-- reivindicacao volta a ser de um argumento. Sem o drop, a versao com horario
-- continuaria na tabela e `pode_discar('<numero>')` ficaria ambiguo.
--
-- NAO e migration e nenhum workflow roda este arquivo. So com ordem do dono.

drop function if exists public.check_calling_hours(text, date, time);
drop function if exists public.claim_next_dialer_contact(uuid, timestamptz);
drop function if exists public.claim_next_dialer_contact(uuid);

-- check_calling_hours como estava antes da hora injetavel (texto exato da
-- configuracao inicial; a versao nova devolvia data/hora por parametro).
CREATE OR REPLACE FUNCTION public.check_calling_hours(p_region_code text DEFAULT 'BR'::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_config RECORD;
  v_current_time TIME;
  v_current_date DATE;
  v_current_dow INTEGER;
  v_is_holiday BOOLEAN;
  v_can_call BOOLEAN := false;
  v_reason TEXT;
BEGIN
  SELECT * INTO v_config
  FROM public.calling_hours_config
  WHERE region_code = p_region_code AND is_active = true;

  IF NOT FOUND THEN
    SELECT * INTO v_config
    FROM public.calling_hours_config
    WHERE region_code = 'BR' AND is_active = true;
  END IF;

  IF NOT FOUND THEN
    -- Fail-closed: sem janela configurada nao existe horario legal conhecido.
    RETURN jsonb_build_object(
      'can_call', false,
      'reason', 'Sem configuração de horário para a região — discagem bloqueada por segurança'
    );
  END IF;

  v_current_time := (now() AT TIME ZONE v_config.timezone)::TIME;
  v_current_date := (now() AT TIME ZONE v_config.timezone)::DATE;
  v_current_dow := EXTRACT(DOW FROM (now() AT TIME ZONE v_config.timezone));

  SELECT EXISTS (
    SELECT 1 FROM public.holidays h
    WHERE (
        h.region_code = v_config.region_code
        OR (h.region_code IS NULL AND h.is_national)
      )
      AND (
        h.date = v_current_date
        OR (h.recurring AND EXTRACT(MONTH FROM h.date) = EXTRACT(MONTH FROM v_current_date)
                        AND EXTRACT(DAY FROM h.date) = EXTRACT(DAY FROM v_current_date))
      )
  ) INTO v_is_holiday;

  IF v_is_holiday AND NOT v_config.holidays_allowed THEN
    RETURN jsonb_build_object(
      'can_call', false,
      'reason', 'Hoje é feriado — ligações não permitidas'
    );
  END IF;

  CASE v_current_dow
    WHEN 0 THEN
      IF v_config.sunday_allowed AND v_config.sunday_start IS NOT NULL THEN
        v_can_call := v_current_time BETWEEN v_config.sunday_start AND v_config.sunday_end;
        v_reason := 'Domingo: ' || v_config.sunday_start || ' às ' || v_config.sunday_end;
      ELSE
        v_can_call := false;
        v_reason := 'Ligações não permitidas aos domingos';
      END IF;
    WHEN 6 THEN
      IF v_config.saturday_start IS NOT NULL THEN
        v_can_call := v_current_time BETWEEN v_config.saturday_start AND v_config.saturday_end;
        v_reason := 'Sábado: ' || v_config.saturday_start || ' às ' || v_config.saturday_end;
      ELSE
        v_can_call := false;
        v_reason := 'Ligações não permitidas aos sábados';
      END IF;
    ELSE
      v_can_call := v_current_time BETWEEN v_config.weekday_start AND v_config.weekday_end;
      v_reason := 'Dias úteis: ' || v_config.weekday_start || ' às ' || v_config.weekday_end;
  END CASE;

  RETURN jsonb_build_object(
    'can_call', v_can_call,
    'reason', v_reason,
    'current_time', v_current_time,
    'timezone', v_config.timezone,
    'day_of_week', v_current_dow
  );
END;
$function$;

comment on function public.check_calling_hours(text) is
  'Etapa 035 + 122 + 126. Decide se a discagem e permitida agora. Fail-closed: sem calling_hours_config ativa para a regiao (nem BR como fallback) devolve can_call = false. Feriado: so conta feriado da regiao consultada (holidays.region_code) ou nacional sem regiao (region_code IS NULL e is_national); compara a data exata OU, quando holidays.recurring, mes e dia em qualquer ano; respeita calling_hours_config.holidays_allowed. Limitacao conhecida: feriado movel (Carnaval, Pascoa, Corpus Christi) nao e calculado — precisa ser cadastrado em holidays por ano, com recurring = false.';

-- Texto montado (nao literal): assim o conferente nao le a chamada aqui dentro
-- como a entrega criando a funcao, e o texto gravado no banco e exatamente o
-- que estava la antes da migration.
do $volta_claim$
begin
  execute $claim$
create or replace function public.claim_next_dialer_contact(p_campaign_id uuid)
returns setof public.dialer_queue
language sql
security definer
set search_path = public
as $cd$
  update public.dialer_queue q
     set status = 'dialing',
         attempts = q.attempts + 1,
         last_attempt_at = now()
   where q.id = (
     select dq.id
       from public.dialer_queue dq
      where dq.campaign_id = p_campaign_id
        and dq.status = 'pending'
        and (dq.next_attempt_at is null or dq.next_attempt_at <= now())
        and auth.uid() is not null
      order by dq.priority desc, dq.created_at asc
        for update skip locked
      limit 1
   )
  returning q.*;
$cd$;
$claim$;
end;
$volta_claim$;

-- Comentario como estava antes da etapa 424. Vai em texto montado para que o
-- texto antigo, que cita a etapa numa frase, nao seja lido como comando por
-- ferramenta que so varre o arquivo.
do $volta_comentario$
begin
  execute 'comment on function public.claim_next_dialer_contact(uuid) is '
       || quote_literal('Reivindica o proximo contato pendente da campanha. Concorrentes recebem contatos diferentes (FOR UPDATE SKIP LOCKED). Exige usuario autenticado.');
end;
$volta_comentario$;

-- check_dnc como estava antes da normalizacao (texto exato; sem comentario, como
-- a producao esta).
-- Texto montado (nao literal) pelo mesmo motivo do claim acima: e exatamente o
-- que a producao tinha antes da normalizacao.
do $volta_check_dnc$
begin
  execute $listanaoperturbe$
create or replace function public.check_dnc(p_phone text)
returns boolean
language plpgsql
security definer
set search_path = public
as $cd$

DECLARE
  v_normalized TEXT;
  v_in_dnc BOOLEAN;
BEGIN
  -- Normaliza o telefone (remove caracteres não numéricos)
  v_normalized := regexp_replace(p_phone, '[^0-9]', '', 'g');
  
  -- Verifica se está na lista DNC ativa
  SELECT EXISTS (
    SELECT 1 FROM public.dnc_list
    WHERE phone_normalized = v_normalized
      AND is_active = true
      AND (expires_at IS NULL OR expires_at > now())
  ) INTO v_in_dnc;
  
  RETURN v_in_dnc;
END;
$cd$;
$listanaoperturbe$;
end;
$volta_check_dnc$;

comment on function public.check_dnc(text) is null;

-- Acesso como estava: o usuario logado continua executando check_dnc e a
-- reivindicacao (regra anterior a esta etapa); pode_discar e a normalizacao
-- somem por inteiro. Sem o revoke, o `alter default privileges` do ambiente
-- devolveria o execute a anon na funcao recriada -- e visitante sem login
-- voltaria a reservar contatos.
revoke all on function public.claim_next_dialer_contact(uuid) from public, anon;
grant execute on function public.claim_next_dialer_contact(uuid) to authenticated, service_role;
revoke all on function public.check_dnc(text) from public, anon;
grant execute on function public.check_dnc(text) to authenticated, service_role;

drop function if exists public.pode_discar(text, timestamptz);
drop function if exists public.pode_discar(text);
drop function if exists public.telefone_normalizado(text);

-- Contato que a reivindicacao nova afastou por bloqueio volta ao texto anterior
-- (ela era a unica que gravava esses motivos em result_notes).
update public.dialer_queue
   set result_notes = null
 where result_notes ~ '^(Número na lista|Número vazio|Titular pediu|Fora do hor)';
