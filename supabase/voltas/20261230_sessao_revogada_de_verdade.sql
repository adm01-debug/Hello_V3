-- Volta de 20261230130000_sessao_revogada_de_verdade.sql
drop trigger if exists z_sessao_encerrada_no_gotrue on public.active_sessions;
drop trigger if exists z_sessao_apagada_no_gotrue on public.active_sessions;
drop function if exists public.encerrar_sessoes_do_token();
drop function if exists public.apagar_sessao_do_gotrue(text, text);
drop function if exists public.apagar_sessao_do_gotrue_agora(text, text);
