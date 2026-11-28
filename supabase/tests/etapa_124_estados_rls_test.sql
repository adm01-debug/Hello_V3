-- Sonda somente leitura: estados reais de conversations (etapa 124).
DO $$
DECLARE r record; total int := 0;
BEGIN
  FOR r IN SELECT status, count(*) AS qtd FROM conversations GROUP BY 1 ORDER BY 2 DESC LOOP
    RAISE NOTICE 'CONV status=% qtd=%', r.status, r.qtd;
    total := total + r.qtd;
  END LOOP;
  RAISE NOTICE 'CONV total=%', total;
END $$;
