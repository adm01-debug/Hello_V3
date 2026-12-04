-- Tabela de contatos com perfil completo
-- A base de contacts vem de 20250102000000_hello_production.sql, que nao tem
-- external_id/position/preferences/personality_insights/source. Em banco novo o
-- CREATE abaixo e ignorado (IF NOT EXISTS) e as colunas faltariam.
ALTER TABLE public.contacts ADD COLUMN IF NOT EXISTS external_id text;
ALTER TABLE public.contacts ADD COLUMN IF NOT EXISTS position text;
ALTER TABLE public.contacts ADD COLUMN IF NOT EXISTS preferences jsonb DEFAULT '{}';
ALTER TABLE public.contacts ADD COLUMN IF NOT EXISTS personality_insights jsonb DEFAULT '{}';
ALTER TABLE public.contacts ADD COLUMN IF NOT EXISTS source text DEFAULT 'manual';

CREATE TABLE IF NOT EXISTS public.contacts (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  external_id TEXT, -- ID do Bitrix24 ou outro CRM
  name TEXT NOT NULL,
  phone TEXT,
  email TEXT,
  company TEXT,
  position TEXT,
  notes TEXT,
  tags TEXT[],
  preferences JSONB DEFAULT '{}',
  personality_insights JSONB DEFAULT '{}',
  source TEXT DEFAULT 'manual', -- manual, bitrix24, import
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Índices para busca eficiente
DO $$ BEGIN
  IF to_regclass('public.contacts') IS NOT NULL THEN
    CREATE INDEX IF NOT EXISTS idx_contacts_phone ON public.contacts(phone);
  END IF;
END $$;
DO $$ BEGIN
  IF to_regclass('public.contacts') IS NOT NULL THEN
    CREATE INDEX IF NOT EXISTS idx_contacts_email ON public.contacts(email);
  END IF;
END $$;
DO $$ BEGIN
  IF to_regclass('public.contacts') IS NOT NULL THEN
    CREATE INDEX IF NOT EXISTS idx_contacts_external_id ON public.contacts(external_id);
  END IF;
END $$;

-- Habilitar RLS
ALTER TABLE public.contacts ENABLE ROW LEVEL SECURITY;

-- Políticas de acesso público (sistema interno)
DROP POLICY IF EXISTS "Allow public read on contacts" ON public.contacts;
DROP POLICY IF EXISTS "Allow public read on contacts" ON public.contacts;
CREATE POLICY "Allow public read on contacts" ON public.contacts 
FOR SELECT 
USING (true);

DROP POLICY IF EXISTS "Allow public insert on contacts" ON public.contacts;
DROP POLICY IF EXISTS "Allow public insert on contacts" ON public.contacts;
CREATE POLICY "Allow public insert on contacts" ON public.contacts 
FOR INSERT 
WITH CHECK (true);

DROP POLICY IF EXISTS "Allow public update on contacts" ON public.contacts;
DROP POLICY IF EXISTS "Allow public update on contacts" ON public.contacts;
CREATE POLICY "Allow public update on contacts" ON public.contacts 
FOR UPDATE 
USING (true);

DROP POLICY IF EXISTS "Allow public delete on contacts" ON public.contacts;
DROP POLICY IF EXISTS "Allow public delete on contacts" ON public.contacts;
CREATE POLICY "Allow public delete on contacts" ON public.contacts 
FOR DELETE 
USING (true);

-- Trigger para atualizar updated_at
DROP TRIGGER IF EXISTS update_contacts_updated_at ON public.contacts;
DROP TRIGGER IF EXISTS update_contacts_updated_at ON contacts;
CREATE TRIGGER update_contacts_updated_at
BEFORE UPDATE ON public.contacts
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Tabela de histórico de interações (todas as conversas/chamadas por contato)
CREATE TABLE IF NOT EXISTS public.contact_interactions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  contact_id UUID NOT NULL REFERENCES public.contacts(id) ON DELETE CASCADE,
  call_session_id UUID REFERENCES public.call_sessions(id) ON DELETE SET NULL,
  interaction_type TEXT NOT NULL DEFAULT 'call', -- call, chat, email, note
  direction TEXT, -- inbound, outbound
  summary TEXT,
  transcript TEXT,
  sentiment TEXT,
  topics TEXT[],
  duration_seconds INTEGER,
  agent_name TEXT,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Índices para histórico
DO $$ BEGIN
  IF to_regclass('public.contact_interactions') IS NOT NULL THEN
    CREATE INDEX IF NOT EXISTS idx_contact_interactions_contact ON public.contact_interactions(contact_id);
  END IF;
END $$;
DO $$ BEGIN
  IF to_regclass('public.contact_interactions') IS NOT NULL THEN
    CREATE INDEX IF NOT EXISTS idx_contact_interactions_created ON public.contact_interactions(created_at DESC);
  END IF;
END $$;
DO $$ BEGIN
  IF to_regclass('public.contact_interactions') IS NOT NULL THEN
    CREATE INDEX IF NOT EXISTS idx_contact_interactions_type ON public.contact_interactions(interaction_type);
  END IF;
END $$;

-- Habilitar RLS
DO $$ BEGIN
  IF to_regclass('public.contact_interactions') IS NOT NULL THEN
    ALTER TABLE public.contact_interactions ENABLE ROW LEVEL SECURITY;
  END IF;
END $$;

-- Políticas de acesso
DROP POLICY IF EXISTS "Allow public read on contact_interactions" ON public.contact_interactions;
DROP POLICY IF EXISTS "Allow public read on contact_interactions" ON public.contact_interactions;
CREATE POLICY "Allow public read on contact_interactions" ON public.contact_interactions 
FOR SELECT 
USING (true);

DROP POLICY IF EXISTS "Allow public insert on contact_interactions" ON public.contact_interactions;
DROP POLICY IF EXISTS "Allow public insert on contact_interactions" ON public.contact_interactions;
CREATE POLICY "Allow public insert on contact_interactions" ON public.contact_interactions 
FOR INSERT 
WITH CHECK (true);

DROP POLICY IF EXISTS "Allow public update on contact_interactions" ON public.contact_interactions;
DROP POLICY IF EXISTS "Allow public update on contact_interactions" ON public.contact_interactions;
CREATE POLICY "Allow public update on contact_interactions" ON public.contact_interactions 
FOR UPDATE 
USING (true);

-- Vincular call_sessions a contacts
ALTER TABLE public.call_sessions 
ADD COLUMN IF NOT EXISTS contact_id UUID REFERENCES public.contacts(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_call_sessions_contact ON public.call_sessions(contact_id);