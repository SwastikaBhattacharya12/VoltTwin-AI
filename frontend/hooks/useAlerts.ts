'use client';

import { useState, useEffect, useCallback } from 'react';
import { getAlerts, markAlertRead, dismissAlert } from '@/lib/api';
import { mockAlerts } from '@/lib/mock-data';
import type { Alert } from '@/types';

export function useAlerts() {
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchAlerts = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getAlerts();
      setAlerts(data);
    } catch {
      setAlerts(mockAlerts);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAlerts();
  }, [fetchAlerts]);

  const unreadCount = alerts.filter((a) => !a.is_read).length;

  const markRead = useCallback(async (id: string) => {
    setAlerts((prev) =>
      prev.map((a) => (a.id === id ? { ...a, is_read: true } : a))
    );
    try {
      await markAlertRead(id);
    } catch {
      // optimistic update already applied
    }
  }, []);

  const markAllRead = useCallback(async () => {
    setAlerts((prev) => prev.map((a) => ({ ...a, is_read: true })));
    try {
      const unread = alerts.filter((a) => !a.is_read);
      await Promise.all(unread.map((a) => markAlertRead(a.id)));
    } catch {
      // optimistic update already applied
    }
  }, [alerts]);

  const dismiss = useCallback(async (id: string) => {
    setAlerts((prev) => prev.filter((a) => a.id !== id));
    try {
      await dismissAlert(id);
    } catch {
      // optimistic update already applied
    }
  }, []);

  return { alerts, unreadCount, loading, markRead, markAllRead, dismiss, refetch: fetchAlerts };
}
