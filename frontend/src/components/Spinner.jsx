/**
 * Spinner — loading indicator component.
 */

import { Loader2 } from 'lucide-react';

export default function Spinner({ size = 24, className = '' }) {
  return (
    <Loader2
      size={size}
      className={`animate-spin text-primary-600 ${className}`}
      aria-label="Loading"
    />
  );
}
