import { StudioShell } from "./components/StudioShell";
import { StudioProvider } from "./store/studioStore";

export function App() {
  return (
    <StudioProvider>
      <StudioShell />
    </StudioProvider>
  );
}
