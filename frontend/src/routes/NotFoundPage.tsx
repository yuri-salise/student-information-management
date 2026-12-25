import type { FC } from 'react';
import { Link } from 'react-router-dom';

export const NotFoundPage: FC = () => (
  <div className="mx-auto max-w-md py-20">
    <h1 className="text-2xl font-semibold tracking-tight">This page does not exist</h1>
    <p className="mt-2 text-muted">The address may be mistyped, or the page has moved.</p>
    <Link to="/dashboard" className="mt-5 inline-block font-medium text-accent-text underline">
      Go to the dashboard
    </Link>
  </div>
);
