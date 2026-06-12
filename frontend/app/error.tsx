'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const router = useRouter();

  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center text-center p-6">
      <div className="w-20 h-20 rounded-full bg-red-500/10 flex items-center justify-center mb-6">
        <span className="text-4xl">⚡</span>
      </div>
      <h2 className="text-2xl font-bold text-white mb-3">Something went wrong</h2>
      <p className="text-gray-400 text-sm max-w-sm mb-6">
        An unexpected error occurred. Please try refreshing the page.
      </p>
      <div className="flex gap-3">
        <button
          onClick={() => reset()}
          className="px-4 py-2 rounded-lg bg-primary text-black font-medium text-sm hover:bg-primary-light transition-colors"
        >
          Try again
        </button>
        <button
          onClick={() => router.push('/')}
          className="px-4 py-2 rounded-lg border border-border text-white text-sm hover:bg-muted transition-colors"
        >
          Go home
        </button>
      </div>
    </div>
  );
}
