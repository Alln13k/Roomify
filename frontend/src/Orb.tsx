import { lazy, Suspense } from "react";
const Loader = lazy(() =>
  import("./components/uiverse/AI").then((module) => ({ default: module.AI })),
);
export function AI(props: React.ComponentProps<typeof Loader>) {
  return (
    <Suspense fallback={null}>
      <Loader {...props} />
    </Suspense>
  );
}
