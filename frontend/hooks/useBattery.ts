'use client';

import { useState, useEffect, useCallback } from 'react';
import { getBatteries } from '@/lib/api';
import { mockBatteries } from '@/lib/mock-data';
import type { Battery } from '@/types';

const isApiAvailable = (): boolean => {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL;
  return !!(apiUrl && apiUrl !== 'http://localhost:8000');
};

export function useBattery() {
  const [batteries, setBatteries] = useState<Battery[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchBatteries = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getBatteries();
      setBatteries(data);
    } catch (err) {
      console.warn('API unavailable, using mock data:', err);
      setBatteries(mockBatteries);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBatteries();
  }, [fetchBatteries]);

  return { batteries, loading, error, refetch: fetchBatteries };
}
