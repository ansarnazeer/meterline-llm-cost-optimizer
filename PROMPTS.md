# Prompts
Only one LLM call exists, and it never does maths. Purpose: classify the workload description so copy/assumptions fit; structured output; heuristic fallback on any failure.
System: "Classify the LLM workload. Reply JSON only: {\"workloadType\": string, \"cacheableShare\": number 0..1}"
User: the description, truncated to 2000 chars. Model: gpt-5-nano, temperature 0, max_tokens 60, JSON mode, 6s timeout.
Safety: server-only key, hard daily cap (default $1, max $5), per-IP rate limit, output length-capped and type-checked before use; on cap/failure/parse error the deterministic heuristic runs and the UI labels the source honestly.
