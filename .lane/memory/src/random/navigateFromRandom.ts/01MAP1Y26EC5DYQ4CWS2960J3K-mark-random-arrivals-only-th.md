---
id: 01MAP1Y26EC5DYQ4CWS2960J3K
anchor: function navigateFromRandom
created: 2026-12-25T07:34:04Z
norm: '1'
sig: 065f128113dfc412
body_hash: d113c1e27a6f27c4
raw_hash: 58633d363c6eea22
lines: 12-15
---

Mark Random arrivals only through the public navigate info. Never write the router's internal __routeStates from outside a route: it is indexed by the route's match position and breaks silently when routes are nested differently. The detail page copies the mark into its own state with setStateSync.
