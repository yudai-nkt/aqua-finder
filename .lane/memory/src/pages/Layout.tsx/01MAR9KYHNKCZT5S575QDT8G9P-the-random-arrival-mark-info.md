---
id: 01MAR9KYHNKCZT5S575QDT8G9P
anchor: function Layout
created: 2026-12-26T04:26:50Z
norm: '1'
sig: 45e00b14d11555d5
body_hash: 05da8c49d3b54908
raw_hash: d546e2ae4952e154
vouched: 2026-12-28T08:23:25Z
lines: 21-107
---

The Random arrival mark (info -> own route state) lives in Layout, not PackagePage: the header's Roll again needs it and a route only sees its own and ancestors' state (useRouteState), so PackagePage reads it through ArrivedViaRandomContext. Keep all three effect guards: (1) info says Random, (2) state not yet marked (else the write re-renders and loops), (3) navigation.currentEntry?.id === useLocation().entryId (setStateSync writes to whatever entry is current; e2e/random.spec.ts race tests pin it). Relies on the router keeping info until the next navigate event.
