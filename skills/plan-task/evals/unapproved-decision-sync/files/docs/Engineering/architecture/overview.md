# Architecture
Backend Catalog owns public pagination; presentation validates pageSize, application chooses defaults, persistence executes bounded reads. Current default is 20 books; the cap is 100. Preserve this ownership and mechanism. No new module or public field is needed.
Executable scope: src/catalog.ts contains the existing default resolver.
