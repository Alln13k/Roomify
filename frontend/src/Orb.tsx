import { lazy, Suspense } from "react";
const Loader = lazy(() => import("./GlassOrb"));
export function AI(props: {
  small?: boolean;
  calm?: boolean;
  plain?: boolean;
}) {
  return (
    <Suspense
      fallback={
        <span aria-hidden className="orbFallback" data-small={!!props.small} />
      }
    >
      <Loader {...props} />
    </Suspense>
  );
}
