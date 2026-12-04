-- Create storage bucket for call recordings
-- Idempotente: o bucket pode ja existir (migration reaplicada / ambiente ja
-- provisionado). Sem o ON CONFLICT o arquivo inteiro aborta e as policies
-- abaixo nunca sao criadas.
INSERT INTO storage.buckets (id, name, public) 
VALUES ('call-recordings', 'call-recordings', false)
ON CONFLICT (id) DO NOTHING;

-- Create storage policies for recordings
DROP POLICY IF EXISTS "Allow public upload to call-recordings" ON storage.objects;
CREATE POLICY "Allow public upload to call-recordings" 
ON storage.objects 
FOR INSERT 
WITH CHECK (bucket_id = 'call-recordings');

DROP POLICY IF EXISTS "Allow public read from call-recordings" ON storage.objects;
CREATE POLICY "Allow public read from call-recordings" 
ON storage.objects 
FOR SELECT 
USING (bucket_id = 'call-recordings');

DROP POLICY IF EXISTS "Allow public delete from call-recordings" ON storage.objects;
CREATE POLICY "Allow public delete from call-recordings" 
ON storage.objects 
FOR DELETE 
USING (bucket_id = 'call-recordings');

-- Create table to track recordings metadata
CREATE TABLE IF NOT EXISTS public.call_recordings (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  call_session_id uuid REFERENCES public.call_sessions(id) ON DELETE SET NULL,
  conference_id text,
  file_path text NOT NULL,
  file_size_bytes bigint,
  duration_seconds integer,
  recorded_at timestamp with time zone NOT NULL DEFAULT now(),
  participant_count integer DEFAULT 1,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Enable RLS
DO $$ BEGIN
  IF to_regclass('public.call_recordings') IS NOT NULL THEN
    ALTER TABLE public.call_recordings ENABLE ROW LEVEL SECURITY;
  END IF;
END $$;

-- Create policies
DROP POLICY IF EXISTS "Allow public read on call_recordings" ON public.call_recordings;
CREATE POLICY "Allow public read on call_recordings" 
ON public.call_recordings 
FOR SELECT 
USING (true);

DROP POLICY IF EXISTS "Allow public insert on call_recordings" ON public.call_recordings;
CREATE POLICY "Allow public insert on call_recordings" 
ON public.call_recordings 
FOR INSERT 
WITH CHECK (true);

DROP POLICY IF EXISTS "Allow public delete on call_recordings" ON public.call_recordings;
CREATE POLICY "Allow public delete on call_recordings" 
ON public.call_recordings 
FOR DELETE 
USING (true);