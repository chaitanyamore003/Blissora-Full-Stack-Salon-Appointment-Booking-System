export default function Card({
  as: Tag = "div",
  className = "",
  children,
  ...props
}) {
  return (
    <Tag
      {...props}
      className={`
        min-w-0 rounded-card
        border border-line
        bg-surface text-ink
        shadow-card
        transition-colors duration-200
        motion-reduce:transition-none
        ${className}
      `}
    >
      {children}
    </Tag>
  );
}
