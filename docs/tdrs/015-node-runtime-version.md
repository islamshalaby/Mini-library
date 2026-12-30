# Node.js Version and Security Updates

Document: TDR-015.

Last source review: 2026-12-29.

Last documentation update: 2026-12-29.

Related decision: TD-040.

## Approved Policy

Use the latest stable supported Node.js at project setup, including security patches. Exclude Alpha/Beta/RC/Nightly, other prereleases, and unsupported releases.

Do not adopt an old example or another project's number without verifying support/updates. Node.js itself is already selected; this document defines release policy.

## Historical Review Snapshot: 2026-11-24

The recorded review described official Node.js `26.13.1` as latest LTS, series `27` as Alpha, and `26.13.1` as a security update.

This is a historical reference, not an installed project version or a claim about today's latest release. Recheck official releases at scaffolding and select the latest compatible stable supported release under TD-040/TD-058.

## Approved Upgrade: 2026-12-29

Owner answer, 2026-12-29 conversation: apply the latest-stable policy to the existing pin, and upgrade before frontend work starts. [T011](../Engineering/Tasks/backend/T011-node-runtime-upgrade.md) is its separate backend task. It moved the pin from 26.13.1 to 26.15.1 on 2026-12-29; see the [setup record](../Engineering/setup/backend-scaffold.md#node-runtime-upgrade--t011).

| Release | Date | Relevance |
| --- | --- | --- |
| 26.13.1 | 2026-11-10 | Project pin before T011 |
| 26.15.0 | December 2026 | Security release with fixes rated High, including TLS and HTTP/2 |
| 26.15.1 | 2026-12-17 | Current project pin; latest stable release when delivered, and LTS |

The official release list was rechecked when the task started, and 26.15.1 was still the latest stable supported release.

## Stable Versus LTS

Stable does not always mean long-term support. Node.js recommends Active LTS or Maintenance LTS for production. The historical review found the latest stable aligned with latest LTS, so there was no conflict then.

If these differ at implementation, explain the distinction/impact before selecting. A higher-numbered prerelease does not meet the stable-release requirement.

## Setup Plan

- Check official releases, security notices, framework/data-tool/frontend-build compatibility, and native dependencies such as hashing.
- Pin the verified runtime in project version management; align development/test/build/deployment.
- Do not use floating latest runtime tags that impair reproducibility or diverge environments.
- Review/apply security patches with appropriate checks; major upgrades need compatibility review, not random resolution during build.
- Document dependency conflicts and discuss resolution; do not silently downgrade Node.js.

This is a future setup/operations plan. This document created no runtime installation, host version change, or runtime files; the actual pin (Node 26.13.1) was applied later under T001 and upgraded to 26.15.1 under T011. Both are recorded in the backend setup record.

## References

- [Official Node.js download](https://nodejs.org/en/download).
- [Releases and support stages](https://nodejs.org/en/about/previous-releases).
- [Historical 26.13.1 security release](https://nodejs.org/en/blog/release/v26.13.1).
- [26.15.0 security release](https://nodejs.org/en/blog/release/v26.15.0) and [release list](https://nodejs.org/dist/index.json), reviewed on 2026-12-29.

Documentation update 2026-11-27: [TDR-019](019-dependency-version-policy.md) extends latest-stable policy to all libraries/tools. This update changes neither the host runtime nor an actual project pin.
