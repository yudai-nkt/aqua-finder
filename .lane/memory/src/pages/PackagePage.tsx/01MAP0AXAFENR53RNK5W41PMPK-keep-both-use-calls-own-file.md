---
id: 01MAP0AXAFENR53RNK5W41PMPK
anchor: function PackageResolver
created: 2026-12-25T07:06:08Z
norm: '1'
sig: ffbf093cec310202
body_hash: 90f9d190ff3e67f5
raw_hash: 336368d2b442fde5
lines: 57-69
---

Keep both use() calls (own file, then complete) inside PackageResolver so PackageDetail has a single tree position: rendering it from a child component for the fast path remounts the page when the stream catches up (lost focus, Copied state). A miss on the own file must fall through to use(complete), never to NotFound: aliases have no pkgs/ dir.
