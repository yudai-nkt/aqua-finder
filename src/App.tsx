import { AppRouter } from "./AppRouter.tsx";
import { RegistryProvider } from "./registry/RegistryProvider.tsx";

export default function App() {
  return (
    <RegistryProvider>
      <AppRouter />
    </RegistryProvider>
  );
}
