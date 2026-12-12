import { Link } from "react-router-dom";
import Card from "../components/shared/Card";

export default function NotFoundPage() {
  return (
    <div className="mx-auto flex min-h-[70vh] w-full max-w-md flex-col justify-center px-4 py-12">
      <Card className="border border-line p-8 text-center">
        <h1 className="font-display text-3xl font-bold tracking-tight text-ink">
          404 - Page not found
        </h1>
        <p className="mt-3 text-sm text-muted">
          The page you are looking for doesn&apos;t exist or has been moved.
        </p>
        <Link
          to="/"
          className="mt-6 inline-flex items-center justify-center rounded-full bg-brand px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-hover"
        >
          Back to home
        </Link>
      </Card>
    </div>
  );
}
