"use client";

import { Suspense, use, useEffect, useState } from "react";
import { RegistryGate } from "../components/RegistryGate.tsx";
import { navigateFromRandom } from "../random/navigateFromRandom.ts";
import { pickRandom } from "../random/pickRandom.ts";
import { useRegistry } from "../registry/RegistryProvider.tsx";

export function RandomPage() {
  return (
    <RegistryGate>
      <Suspense fallback={<p>Picking a random package…</p>}>
        <PickAndGo />
      </Suspense>
    </RegistryGate>
  );
}

/** Waits for the whole registry (so early, alphabetical entries aren't favoured), then picks one. */
function PickAndGo() {
  const all = use(useRegistry().complete);
  const [pick] = useState(() => pickRandom(all));
  useEffect(() => navigateFromRandom(pick.name), [pick]);
  return <p>Picking a random package…</p>;
}
