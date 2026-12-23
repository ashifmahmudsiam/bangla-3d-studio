-- 003: টাকার কাজ আর লম্বা কাজ। ticket_json = provider এর দেওয়া রসিদ, gateway বন্ধ হয়ে খুললেও ফল আনা যায়
ALTER TABLE attempts ADD COLUMN ticket_json TEXT;
CREATE INDEX attempts_started ON attempts(started_at);
CREATE INDEX approvals_open ON approvals(provider_id, model_id, task);
