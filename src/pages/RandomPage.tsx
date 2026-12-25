"use client";

import { Suspense, use, useEffect, useState } from "react";
import { navigateFromRandom } from "../random/navigateFromRandom.ts";
import { pickRandom } from "../random/pickRandom.ts";
import { useRegistry } from "../registry/RegistryProvider.tsx";

export function RandomPage() {
  return (
    <Suspense fallback={<p>Picking a random package…</p>}>
      <PickAndGo />
    </Suspense>
  );
}

/** Waits for the whole registry (so early, alphabetical entries aren't favoured), then picks one. */
function PickAndGo() {
  const all = use(useRegistry().complete);
  const [pick] = useState(() => pickRandom(all));
  useEffect(() => navigateFromRandom(pick.name), [pick]);
  return <p>Picking a random package…</p>;
}
