export default function FormError({ message }) {
  return (
    <div
      role="alert"
      className="flex items-start gap-2 rounded-lg border border-charcoal/20 bg-charcoal/5 px-3.5 py-2.5 text-sm text-charcoal"
    >
      <svg
        viewBox="0 0 16 16"
        fill="none"
        className="mt-0.5 h-4 w-4 shrink-0 text-charcoal/60"
        aria-hidden="true"
      >
        <path
          d="M8 2.5L14.5 14H1.5L8 2.5z"
          stroke="currentColor"
          strokeWidth="1.3"
          strokeLinejoin="round"
        />
        <path
          d="M8 6.5v3"
          stroke="currentColor"
          strokeWidth="1.3"
          strokeLinecap="round"
        />
        <circle cx="8" cy="11.8" r="0.7" fill="currentColor" />
      </svg>
      <span>{message}</span>
    </div>
  );
}
