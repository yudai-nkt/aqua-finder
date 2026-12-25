import { Router } from "@funstack/router";
import { route } from "@funstack/router/server";
import { HomePage } from "./pages/HomePage.tsx";

const routes = [route({ path: "/", component: <HomePage /> })];

export default function App() {
  return <Router routes={routes} />;
}
