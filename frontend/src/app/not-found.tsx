import Link from "next/link";
import { ArrowLeft, Home } from "lucide-react";

export default function NotFound() {
  return (
    <div className="fixed inset-0 z-[100] flex min-h-screen flex-col items-center justify-center bg-navy px-6 text-center text-white">
      <p className="font-condensed text-xs font-bold uppercase tracking-[0.22em] text-yellow">
        Dhangadhi FC · 404
      </p>
      <h1 className="display mt-3 text-[clamp(3.5rem,12vw,7.5rem)] leading-none text-white">
        Page Not Found
      </h1>
      <p className="mt-4 max-w-md text-sm leading-relaxed text-white/70 sm:text-base">
        The page you are looking for does not exist or has been moved.
      </p>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Link href="/" className="btn btn-yellow">
          <Home className="h-4 w-4" aria-hidden="true" />
          Back to Home
        </Link>
        <Link href="/shop" className="btn btn-outline-light">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Visit Club Shop
        </Link>
      </div>
    </div>
  );
}
