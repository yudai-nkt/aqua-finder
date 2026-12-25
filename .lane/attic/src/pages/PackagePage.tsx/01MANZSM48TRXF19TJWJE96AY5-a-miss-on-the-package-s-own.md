---
id: 01MANZSM48TRXF19TJWJE96AY5
anchor: function ResolveAfterLoad
created: 2026-12-25T06:56:42Z
norm: '1'
---

A miss on the package's own file (404, network error, name mismatch) must fall through to use(complete), never to NotFound: aliases and some names (e.g. go_install names with '#') have no pkgs/ dir. The race with the streamed registry is not a Promise.race: PackageResolver re-renders on each snapshot and renders the package as soon as the list contains it.
