import { Router } from "@funstack/router";
import { route } from "@funstack/router/server";
import { HomePage } from "./pages/HomePage.tsx";
import { RegistryProvider } from "./registry/RegistryProvider.tsx";

const routes = [route({ path: "/", component: <HomePage /> })];

export default function App() {
  return (
    <RegistryProvider>
      <Router routes={routes} />
    </RegistryProvider>
  );
}
