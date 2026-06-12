'use client';

import { useEffect, useState } from 'react';
import {
  Toast,
  ToastClose,
  ToastDescription,
  ToastProvider,
  ToastTitle,
  ToastViewport,
} from '@/components/ui/toast';

type ToastVariant = 'default' | 'destructive' | 'success';

interface ToastItem {
  id: string;
  title?: string;
  description?: string;
  variant?: ToastVariant;
  open: boolean;
}

let toastStore: ToastItem[] = [];
let listeners: Array<(toasts: ToastItem[]) => void> = [];

function notify(listeners: Array<(t: ToastItem[]) => void>, toasts: ToastItem[]) {
  listeners.forEach((l) => l([...toasts]));
}

export function toast({
  title,
  description,
  variant = 'default',
}: {
  title?: string;
  description?: string;
  variant?: ToastVariant;
}) {
  const id = Math.random().toString(36).slice(2);
  toastStore = [...toastStore, { id, title, description, variant, open: true }];
  notify(listeners, toastStore);

  setTimeout(() => {
    toastStore = toastStore.map((t) => (t.id === id ? { ...t, open: false } : t));
    notify(listeners, toastStore);
    setTimeout(() => {
      toastStore = toastStore.filter((t) => t.id !== id);
      notify(listeners, toastStore);
    }, 300);
  }, 4000);
}

export function Toaster() {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  useEffect(() => {
    listeners.push(setToasts);
    return () => {
      listeners = listeners.filter((l) => l !== setToasts);
    };
  }, []);

  return (
    <ToastProvider>
      {toasts.map(({ id, title, description, variant, open }) => (
        <Toast key={id} open={open} variant={variant}>
          <div className="grid gap-1">
            {title && <ToastTitle>{title}</ToastTitle>}
            {description && <ToastDescription>{description}</ToastDescription>}
          </div>
          <ToastClose />
        </Toast>
      ))}
      <ToastViewport />
    </ToastProvider>
  );
}
