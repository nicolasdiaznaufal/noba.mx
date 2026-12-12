-- Leads captured by POST /api/lead. No IP and no user agent are stored.
CREATE TABLE leads (
  id            TEXT PRIMARY KEY,           -- uuid
  created_at    INTEGER NOT NULL,           -- unix seconds
  nombre        TEXT NOT NULL,
  whatsapp      TEXT NOT NULL,              -- normalized 10 digits MX
  tipo          TEXT NOT NULL CHECK (tipo IN ('casa','empresa')),
  recibo_mxn    REAL NOT NULL,
  paneles       INTEGER NOT NULL,
  kwp           REAL NOT NULL,
  inv_min       REAL NOT NULL,
  inv_max       REAL NOT NULL,
  consent_at    INTEGER NOT NULL,           -- unix seconds
  aviso_version TEXT NOT NULL               -- YYYY-MM-DD of the privacy notice accepted
);
CREATE INDEX idx_leads_created_at ON leads (created_at);
CREATE INDEX idx_leads_whatsapp ON leads (whatsapp);
