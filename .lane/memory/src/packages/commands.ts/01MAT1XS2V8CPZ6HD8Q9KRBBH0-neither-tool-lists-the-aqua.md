---
id: 01MAT1XS2V8CPZ6HD8Q9KRBBH0
anchor: function canInstall
created: 2026-12-26T20:50:53Z
norm: '1'
sig: 0fb7b4a276049208
body_hash: d03248e5cbe5f9ff
raw_hash: aea04aeceed99931
lines: 54-64
---

Neither tool lists the aqua types it takes: mise's aqua backend doc only says cargo/go_install/go_build fail; pnpm says so only in errors ('tools of type X are not supported', http: 'has no repository to list versions from, so its version has to be given exactly'). mise ls-remote succeeding proves nothing: cargo/go types list versions but fail at install. Probed by real installs 2026-12-27 with mise 2026.11.12 and pnpm 12.30.1 (MISE_DATA_DIR in a scratch dir).
