---
id: 01MANZSM6QH5PNWMZ0TNNRCH6V
anchor: const PACKAGE_FILE_PATH
created: 2026-12-25T06:56:42Z
norm: '1'
---

All of raw.githubusercontent.com is routed in one handler (unknown paths aborted), so a per-package request can neither hit the real network nor match the whole-registry route. e2e/fixtures/pkgs files are byte-identical to upstream pkgs/<name>/registry.yaml (as of 2026-12-25) and to the fixture's entries.
