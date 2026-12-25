---
id: 01MAP73Y1DPTEMEKH6M5Z081DS
anchor: function parseEntry
created: 2026-12-25T09:04:39Z
norm: '1'
sig: 7cc477927f82ba88
body_hash: 7c7187ecd8fe2414
raw_hash: 1fb7bf2b136a2940
lines: 43-77
---

commands (search) and latestCommands (detail page) differ on purpose: commands is the union across versions with the repo_name fallback, kept so search ranking does not change; latestCommands follows aqua's defaultCmdName (last segment of name when name is set). Do not unify them without re-checking search ranking.
