---
id: 01MAWZN3P1KWAW2A0P0EPSEBQ9
anchor: function pnpmAddCommand
created: 2026-12-28T00:08:55Z
norm: '1'
---

pnpm (12.30.1) names an aqua: dependency after the package name's last segment (cli/cli -> 'cli') but links binaries by their own names (gh), for -D and -g alike; '<alias>@aqua:<name>' renames the dependency and pnpm accepts any case. Probed 2026-12-28 with real installs in a scratch dir. Outside this repo pnpm's shim loops between aqua and mise: run it as 'mise x pnpm@12.30.1 -- pnpm'.
