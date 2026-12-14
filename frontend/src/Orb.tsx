export default function Orb() {
  return (
    <span aria-hidden className="orb">
      {[0, 60, 120].map((angle) => (
        <i
          key={angle}
          style={{ transform: "rotateY(" + angle + "deg) rotateX(32deg)" }}
        />
      ))}
    </span>
  );
}
