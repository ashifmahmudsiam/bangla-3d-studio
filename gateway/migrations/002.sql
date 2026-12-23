-- 002: কাজ চালানো। সীমা এখন attempts থেকে সরাসরি গোনা হয় (শেষ ১ মিনিট, শেষ ২৪ ঘণ্টা), তাই আলাদা ঘর লাগে না
DROP TABLE usage_windows;
CREATE INDEX attempts_recent ON attempts(provider_id, model_id, started_at);
CREATE INDEX jobs_created ON jobs(created_at);
CREATE UNIQUE INDEX provider_versions_sha ON provider_versions(provider_id, sha256);
