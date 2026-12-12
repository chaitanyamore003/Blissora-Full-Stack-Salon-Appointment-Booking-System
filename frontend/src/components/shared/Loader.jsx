const SIZES = {
  sm: "h-4 w-4 border-2",
  md: "h-6 w-6 border-2",
  lg: "h-9 w-9 border-[3px]",
};

export default function Loader({
  size = "md",
  fullScreen = false,
  message = "",
  className = "",
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={message || "Loading"}
      className={[
        "flex flex-col items-center justify-center gap-4",
        fullScreen ? "min-h-screen w-full bg-canvas" : "w-full py-8",
        className,
      ].join(" ")}
    >
      {/* Loading spinner */}

      <span
        aria-hidden="true"
        className={[
          SIZES[size] || SIZES.md,
          `
            inline-block shrink-0 rounded-full
            border-line-strong border-t-brand
            animate-spin motion-reduce:animate-none
          `,
        ].join(" ")}
      />

      {/* Optional loading message */}

      {message && <p className="text-sm font-medium text-muted">{message}</p>}
    </div>
  );
}
