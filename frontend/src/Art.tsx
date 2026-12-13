import {
  Component,
  lazy,
  Suspense,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
const Scene = lazy(() => import("./Scene"));
class Boundary extends Component<{ children: ReactNode }> {
  state = { broken: false };
  static getDerivedStateFromError() {
    return { broken: true };
  }
  render() {
    return this.state.broken ? null : this.props.children;
  }
}
export function Crystal({
  small = false,
  state = "idle",
}: {
  small?: boolean;
  state?: "idle" | "success" | "error" | "thinking";
}) {
  const host = useRef<HTMLDivElement>(null);
  const [active, set] = useState(false),
    [slow, stop] = useState(false);
  useEffect(() => {
    const el = host.current;
    if (!el || !window.WebGL2RenderingContext || !window.IntersectionObserver)
      return;
    let visible = false;
    function check() {
      set(
        visible &&
          !document.hidden &&
          document.hasFocus() &&
          !el?.closest('[data-still="true"]'),
      );
    }
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      check();
    });
    io.observe(el);
    const observer = new MutationObserver(check);
    observer.observe(el.closest(".app") ?? el, {
      attributes: true,
      attributeFilter: ["data-still"],
    });
    window.addEventListener("focus", check);
    window.addEventListener("blur", check);
    document.addEventListener("visibilitychange", check);
    return () => {
      io.disconnect();
      observer.disconnect();
      window.removeEventListener("focus", check);
      window.removeEventListener("blur", check);
      document.removeEventListener("visibilitychange", check);
    };
  }, []);
  return (
    <div ref={host} className={"crystal " + (small ? "tiny" : "")} aria-hidden>
      {active && !slow && (
        <Boundary>
          <Suspense fallback={null}>
            <Scene state={state} stop={() => stop(true)} />
          </Suspense>
        </Boundary>
      )}
    </div>
  );
}
