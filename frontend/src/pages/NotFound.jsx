/**
 * NotFound — 404 page.
 */

import { Link } from 'react-router-dom';
import { Home, ArrowLeft } from 'lucide-react';
import { t } from '../i18n';

export default function NotFound() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center px-4">
      <div className="text-center">
        <p className="text-6xl font-bold text-primary-600">404</p>
        <h1 className="mt-4 text-2xl font-semibold text-gray-900">
          Page Not Found
        </h1>
        <p className="mt-2 text-gray-600 max-w-md mx-auto">
          {t('errors.notFound')}
        </p>
        <div className="mt-8 flex items-center justify-center gap-4">
          <Link to="/" className="btn-primary gap-2">
            <Home size={18} />
            {t('nav.home')}
          </Link>
          <button
            onClick={() => window.history.back()}
            className="btn-secondary gap-2"
          >
            <ArrowLeft size={18} />
            {t('common.back')}
          </button>
        </div>
      </div>
    </div>
  );
}
