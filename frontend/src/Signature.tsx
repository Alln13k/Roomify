import { createContext, lazy, Suspense, useContext } from "react";
import { Layers } from "lucide-react";
const Orb = lazy(() => import("./Orb"));
export const VisualContext = createContext(false);
export function Signature() {
  const enabled = useContext(VisualContext);
  const icon = <Layers className="layers" aria-hidden />;
  return enabled ? (
    <Suspense fallback={icon}>
      <Orb />
    </Suspense>
  ) : (
    icon
  );
}
