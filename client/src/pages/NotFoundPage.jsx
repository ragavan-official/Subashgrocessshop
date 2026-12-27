import { Link } from 'react-router-dom';
import { Home } from 'lucide-react';
import SEO from '../components/SEO';
import PageTransition from '../components/common/PageTransition';
import BackButton from '../components/common/BackButton';

export default function NotFoundPage() {
  return (
    <PageTransition>
      <SEO title="Page Not Found | Subash Groceries Shop" path="/404" noindex />
      <div className="mx-auto max-w-lg px-4 py-24 text-center">
        <p className="text-7xl font-extrabold text-brand-600">404</p>
        <h1 className="mt-3 text-2xl font-extrabold text-slate-900">Page not found</h1>
        <p className="mt-2 text-sm text-slate-500">
          The aisle you are looking for does not exist. Let us take you back to the fresh produce!
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <BackButton fallback="/" label="Go Back" variant="pill" className="px-6 py-3 text-sm" />
          <Link
            to="/"
            className="inline-flex items-center gap-2 rounded-full bg-brand-600 px-6 py-3 text-sm font-bold text-white shadow-glow"
          >
            <Home className="h-4 w-4" /> Back to Home
          </Link>
        </div>
      </div>
    </PageTransition>
  );
}
