# Database query design
Catalog uses a read-only bounded query. The default query window is 20 rows and maximum is 100. Changing the default window changes query semantics, without requiring a schema change, migration, or backfill. No stored paging preference or default exists. Keep the existing selection/index/query mechanism.
