-- Volta da normalizacao unica de telefone (recado 4854).
--
-- A migration 20261229200000_discagem_decidida_no_banco.sql e uma so e traz os
-- dois assuntos (etapa 424 e normalizacao do 55). Por isso a volta tambem e uma
-- so, em 20261229_discagem_decidida_no_banco.sql: ela regrava claim_next_dialer_contact
-- e check_dnc, apaga pode_discar e telefone_normalizado, e devolve o texto de
-- result_notes. Este arquivo fica de proposito sem comando: o conferente roda
-- apenas a primeira volta que encontra, e duas voltas que mexem nas mesmas
-- funcoes se atropelam.
--
-- NAO e migration e nenhum workflow roda este arquivo. So com ordem do dono.

select 1;
