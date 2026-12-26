---
id: 01MAP0AXAFENR53RNK5W41PMPK
anchor: function PackageResolver
created: 2026-12-25T07:06:08Z
norm: '1'
sig: 578c6d59ed35beb9
body_hash: 3958eea7db6c3c43
raw_hash: 5eb53c1331129f13
vouched: 2026-12-26T04:26:55Z
lines: 57-69
---

Keep both use() calls (own file, then complete) inside PackageResolver so PackageDetail has a single tree position: rendering it from a child component for the fast path remounts the page when the stream catches up (lost focus, Copied state). A miss on the own file must fall through to use(complete), never to NotFound: aliases have no pkgs/ dir.
