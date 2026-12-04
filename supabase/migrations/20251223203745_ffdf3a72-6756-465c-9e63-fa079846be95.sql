-- Create agents table for call transfers
-- A base de agents vem de 20250102000000_hello_production.sql (sem
-- department/avatar_url/updated_at). Ver o mesmo motivo em contacts.
ALTER TABLE public.agents ADD COLUMN IF NOT EXISTS department text;
ALTER TABLE public.agents ADD COLUMN IF NOT EXISTS avatar_url text;
ALTER TABLE public.agents ADD COLUMN IF NOT EXISTS updated_at timestamptz DEFAULT now();

CREATE TABLE IF NOT EXISTS public.agents (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name text NOT NULL,
  extension text NOT NULL UNIQUE,
  email text,
  status text NOT NULL DEFAULT 'available',
  avatar_url text,
  department text,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.agents ENABLE ROW LEVEL SECURITY;

-- Create policies for public access (no auth required for this demo)
DROP POLICY IF EXISTS "Allow public read on agents" ON public.agents;
CREATE POLICY "Allow public read on agents" ON public.agents 
FOR SELECT 
USING (true);

DROP POLICY IF EXISTS "Allow public insert on agents" ON public.agents;
CREATE POLICY "Allow public insert on agents" ON public.agents 
FOR INSERT 
WITH CHECK (true);

DROP POLICY IF EXISTS "Allow public update on agents" ON public.agents;
CREATE POLICY "Allow public update on agents" ON public.agents 
FOR UPDATE 
USING (true);

-- Create trigger for automatic timestamp updates
DROP TRIGGER IF EXISTS update_agents_updated_at ON public.agents;
CREATE TRIGGER update_agents_updated_at
BEFORE UPDATE ON public.agents
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Dados de exemplo de agentes retirados: usavam 'available'/'busy', que nao
-- existem no agents_status_check (o vocabulario valido e definido em
-- 20261204150000_agents_status_vocabulario.sql: online/offline/busy/away/break)
-- e por isso abortavam o arquivo num banco novo. A tabela de producao nao tem
-- esses registros; cadastro de agente e feito pela tela.