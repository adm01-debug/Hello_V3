CREATE TABLE audit_logs (
  id UUID PRIMARY KEY,
  action TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
