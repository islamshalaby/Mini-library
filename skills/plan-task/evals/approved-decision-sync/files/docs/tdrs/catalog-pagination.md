# Catalog pagination
Current technical choice: backend Catalog substitutes 20 when pageSize is absent, leaving the approved 1–100 bounds unchanged. This maps to a bounded database query take of 20 by default. Example: resolvePageSize(undefined) === 20.
Source: TD-001.
