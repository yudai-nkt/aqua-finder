---
id: 01MANZSM6QH5PNWMZ0TNNRCH6V
anchor: const PACKAGE_FILE_PATH
created: 2026-12-25T06:56:42Z
norm: '1'
sig: 0b872f7d0010caea
body_hash: e3b0c44298fc1c14
raw_hash: bf4ebadf738d39dd
lines: 12-12
---

All of raw.githubusercontent.com is routed in one handler (unknown paths aborted), so a per-package request can neither hit the real network nor match the whole-registry route. e2e/fixtures/pkgs files are byte-identical to upstream pkgs/<name>/registry.yaml (as of 2026-12-25) and to the fixture's entries.
