# Catalog pagination
TD-002 approves changing only the fallback in src/catalog/defaults.ts to 30. Preserve current ownership, explicit inputs 1–100, and bounded read mechanism. Query semantics change; no schema, migration or backfill is required. Update planned test expectations and handler documentation; implementation remains future work.
