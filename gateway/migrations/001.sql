-- 001: ভিত্তি। একবার প্রকাশ হলে এই ফাইল আর বদলাবে না; নতুন বদল = 002.sql
-- সময় মিলিসেকেন্ডে, টাকা micro-USD পূর্ণসংখ্যায়।
CREATE TABLE schema_migrations (version INTEGER PRIMARY KEY, applied_at INTEGER NOT NULL);
CREATE TABLE settings (key TEXT PRIMARY KEY, value_json TEXT NOT NULL, updated_at INTEGER NOT NULL);

-- provider ও তার সব version; version একবার লেখা হলে বদলায় না, ফেরানো = active_version বদলানো
CREATE TABLE providers (
  id TEXT PRIMARY KEY, source TEXT NOT NULL CHECK (source IN ('builtin','custom')),
  active_version INTEGER, enabled INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL);
CREATE TABLE provider_versions (
  provider_id TEXT NOT NULL REFERENCES providers(id), version INTEGER NOT NULL,
  manifest_json TEXT NOT NULL, sha256 TEXT NOT NULL,
  state TEXT NOT NULL CHECK (state IN ('draft','tested','active','retired')),
  note TEXT, created_at INTEGER NOT NULL, PRIMARY KEY (provider_id, version));
CREATE TRIGGER provider_versions_fixed BEFORE UPDATE OF provider_id, version, manifest_json, sha256 ON provider_versions
BEGIN SELECT RAISE(ABORT, 'provider version cannot change'); END;

CREATE TABLE credentials (
  id TEXT PRIMARY KEY, provider_id TEXT NOT NULL REFERENCES providers(id), label TEXT NOT NULL,
  ciphertext BLOB NOT NULL, iv BLOB NOT NULL, tag BLOB NOT NULL, key_version INTEGER NOT NULL,
  last4 TEXT NOT NULL,
  billing TEXT NOT NULL DEFAULT 'unknown' CHECK (billing IN ('none','enabled','unknown')),
  status TEXT NOT NULL DEFAULT 'unchecked', enabled INTEGER NOT NULL DEFAULT 1,
  checked_at INTEGER, created_at INTEGER NOT NULL);

CREATE TABLE models (
  provider_id TEXT NOT NULL, provider_version INTEGER NOT NULL, model_id TEXT NOT NULL, task TEXT NOT NULL,
  cost_class TEXT NOT NULL DEFAULT 'unknown' CHECK (cost_class IN ('free','paid','unknown')),
  price_json TEXT, limits_json TEXT, capabilities_json TEXT NOT NULL,
  enabled INTEGER NOT NULL DEFAULT 0, verified_at INTEGER,
  PRIMARY KEY (provider_id, provider_version, model_id, task),
  FOREIGN KEY (provider_id, provider_version) REFERENCES provider_versions(provider_id, version));

CREATE TABLE routes (
  task TEXT NOT NULL, version INTEGER NOT NULL, active INTEGER NOT NULL DEFAULT 0,
  steps_json TEXT NOT NULL, created_at INTEGER NOT NULL, PRIMARY KEY (task, version));
CREATE UNIQUE INDEX one_active_route ON routes(task) WHERE active = 1;

CREATE TABLE approvals (
  id TEXT PRIMARY KEY, scope TEXT NOT NULL CHECK (scope IN ('once','session','month')),
  provider_id TEXT NOT NULL, model_id TEXT NOT NULL, task TEXT NOT NULL,
  max_microusd INTEGER NOT NULL CHECK (max_microusd >= 0),
  reserved_microusd INTEGER NOT NULL DEFAULT 0 CHECK (reserved_microusd >= 0),
  spent_microusd INTEGER NOT NULL DEFAULT 0 CHECK (spent_microusd >= 0),
  expires_at INTEGER NOT NULL, revoked_at INTEGER, created_at INTEGER NOT NULL);

-- যারা ঢুকতে পারে; token নয়, শুধু তার hash
CREATE TABLE clients (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, token_hash TEXT NOT NULL UNIQUE, origin TEXT,
  scopes_json TEXT NOT NULL, expires_at INTEGER NOT NULL, revoked_at INTEGER, created_at INTEGER NOT NULL);

CREATE TABLE jobs (
  id TEXT PRIMARY KEY, client_id TEXT NOT NULL REFERENCES clients(id), task TEXT NOT NULL,
  idempotency_key TEXT NOT NULL, fingerprint TEXT NOT NULL,
  state TEXT NOT NULL CHECK (state IN ('queued','needs_approval','running','done','failed','cancelled','unknown')),
  approval_id TEXT REFERENCES approvals(id), result_path TEXT, error_code TEXT,
  created_at INTEGER NOT NULL, finished_at INTEGER, expires_at INTEGER,
  UNIQUE (client_id, idempotency_key));
CREATE TABLE attempts (
  job_id TEXT NOT NULL REFERENCES jobs(id), n INTEGER NOT NULL,
  provider_id TEXT NOT NULL, provider_version INTEGER NOT NULL, model_id TEXT NOT NULL, credential_id TEXT,
  outcome TEXT NOT NULL, http_status INTEGER, duration_ms INTEGER, units_json TEXT,
  cost_microusd INTEGER NOT NULL DEFAULT 0, started_at INTEGER NOT NULL, PRIMARY KEY (job_id, n));

CREATE TABLE usage_windows (
  credential_id TEXT NOT NULL, model_id TEXT NOT NULL, metric TEXT NOT NULL,
  window_start INTEGER NOT NULL, used INTEGER NOT NULL DEFAULT 0, resets_at INTEGER NOT NULL,
  PRIMARY KEY (credential_id, model_id, metric, window_start));
CREATE TABLE cooldowns (
  credential_id TEXT NOT NULL, model_id TEXT NOT NULL, until INTEGER NOT NULL, reason TEXT NOT NULL,
  PRIMARY KEY (credential_id, model_id));
CREATE TABLE audit_log (
  id INTEGER PRIMARY KEY, at INTEGER NOT NULL, actor TEXT NOT NULL, action TEXT NOT NULL,
  target TEXT, detail_json TEXT);

INSERT INTO settings VALUES ('mode', '"free"', 0), ('monthly_cap_microusd', '0', 0), ('origins', '[]', 0);
