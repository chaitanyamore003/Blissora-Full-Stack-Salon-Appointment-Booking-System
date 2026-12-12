import BrandIcon from "../brand/BrandIcon";

export default function FormError({ message }) {
  if (!message) return null;

  return (
    <div
      role="alert"
      className="
        flex min-w-0 items-start gap-3
        rounded-xl border border-danger/20
        bg-danger-soft px-4 py-3
        text-sm leading-6 text-danger
      "
    >
      <BrandIcon name="info" size={19} className="mt-0.5 shrink-0" />

      <span className="min-w-0 break-words font-medium">{message}</span>
    </div>
  );
}
