ALTER TABLE pipeline_runs DROP CONSTRAINT IF EXISTS pipeline_runs_provider_check;
ALTER TABLE pipeline_runs ADD CONSTRAINT pipeline_runs_provider_check CHECK(provider IN ('bedrock','openrouter','anthropic'));
