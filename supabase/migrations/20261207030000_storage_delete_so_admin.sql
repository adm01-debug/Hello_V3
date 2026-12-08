-- Etapa 145 (sonda storage_objects_policies_rls_test): qualquer usuario autenticado
-- podia APAGAR gravacoes de ligacao, exports do data-lake e documentos de fax.
--
-- A policy `storage_delete_authenticated` foi criada em 20261122360000 com
-- `USING (bucket_id IN (...))` e nada mais. Como policies permissivas se somam
-- por OR, ela ANULOU as duas restritas que ja existiam:
--   * "Authenticated admins can delete call-recordings" (20260403173838) -> is_admin_or_supervisor()
--   * "queue_audio_delete_staff"                        (20260726201157) -> is_admin_or_supervisor()
-- Resultado: um usuario comum apagava o audio original de qualquer chamada pelo
-- Storage API. A sonda nao pegava porque o DELETE por SQL e barrado pelo trigger
-- do storage, nao pela RLS.
--
-- Recria a mesma policy exigindo admin/supervisor, que e o que o nome das duas
-- policies anteriores ja pretendia. Idempotente.
DROP POLICY IF EXISTS "storage_delete_authenticated" ON storage.objects;
CREATE POLICY storage_delete_authenticated
  ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id IN ('call-recordings','queue-audio','data-lake-exports','virtual-fax-docs')
    AND public.is_admin_or_supervisor()
  );