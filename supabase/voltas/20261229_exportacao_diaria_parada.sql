-- Volta de 20261229120000_exportacao_diaria_parada.sql: religa a exportacao diaria.
--
-- NAO e migration e nenhum workflow roda este arquivo. So com ordem do dono.
select cron.alter_job(jobid, active := true) from cron.job where jobname = 'data-lake-flush-daily';
