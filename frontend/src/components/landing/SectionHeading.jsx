export default function SectionHeading({
  eyebrow,
  title,
  description,
  centered = false,
}) {
  return (
    <header
      className={`lp-section-heading ${centered ? "lp-heading-centered" : ""}`}
    >
      {eyebrow && <p className="lp-kicker">{eyebrow}</p>}

      <h2>{title}</h2>

      {description && <p className="lp-description">{description}</p>}
    </header>
  );
}
