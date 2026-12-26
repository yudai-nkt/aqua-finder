---
id: 01MANWX9R2BXADX7C0FGZ9F7GX
anchor: const routes
created: 2026-12-25T06:06:16Z
norm: '1'
sig: 5eb10a6cc35532a7
body_hash: a43aa7999955539a
raw_hash: c66ce2a1d44142b7
vouched: 2026-12-26T04:26:59Z
lines: 18-39
---

Routes are defined in this server component. Interactive pages must be passed as component references (component: HomePage) from "use client" modules: on the client they resolve to functions and get params/state/setStateSync. Server components can only be passed as elements (component: <PrivacyPage />) and receive no route props. Moving routes back into a client module would force PrivacyPage/NotFoundPage back into the client bundle.
