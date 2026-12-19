import { Link } from "react-router-dom";
import { Home, ArrowLeft, CircleAlert } from "lucide-react";

export default function NotFound() {
  return (
    <div className="flex min-h-[70vh] flex-col
                    items-center justify-center
                    text-center animate-fade-in">

      <div className="mb-6 rounded-3xl
                      bg-primary-500/10 p-6">

        <CircleAlert
          size={56}
          className="text-primary-500"
        />

      </div>

      <h1 className="text-7xl font-bold
                     text-primary-500">
        404
      </h1>

      <h2 className="mt-4 text-2xl font-semibold">
        Page Not Found
      </h2>

      <p className="mt-3 max-w-md text-muted">
        The page you are looking for does not exist
        or may have been moved.
      </p>

      <div className="mt-8 flex flex-wrap
                      justify-center gap-3">

        <Link to="/" className="btn-primary">
          <Home size={18} />
          Go to Dashboard
        </Link>

        <Link to="/history" className="btn-secondary">
          <ArrowLeft size={18} />
          Task History
        </Link>

      </div>

    </div>
  );
}