import "./glass-orb.css";
export default function GlassOrb({
  small,
  calm,
}: {
  small?: boolean;
  calm?: boolean;
}) {
  return (
    <span
      aria-hidden
      className="glassOrb"
      data-small={!!small}
      data-calm={!!calm}
    >
      <span>
        <i />
        <i />
        <i />
      </span>
    </span>
  );
}
