'use client';

import { useState, useEffect, useCallback } from 'react';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import type { User } from '@/types';

const DEMO_USER: User = {
  id: 'demo-user-001',
  email: 'demo@volttwin.ai',
  name: 'Demo User',
  role: 'EV Owner',
};

export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const initAuth = async () => {
      // Check for demo session in localStorage
      if (typeof window !== 'undefined') {
        const demoSession = localStorage.getItem('volttwin_session');
        if (demoSession) {
          try {
            const sessionData = JSON.parse(demoSession);
            setUser(sessionData.user);
            setLoading(false);
            return;
          } catch {
            localStorage.removeItem('volttwin_session');
          }
        }
      }

      if (!isSupabaseConfigured()) {
        setLoading(false);
        return;
      }

      // Real Supabase session
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (session?.user) {
          setUser({
            id: session.user.id,
            email: session.user.email || '',
            name: session.user.user_metadata?.full_name || session.user.email?.split('@')[0],
            role: session.user.user_metadata?.role,
          });
          if (session.access_token) {
            localStorage.setItem('volttwin_token', session.access_token);
          }
        }
      } catch (err) {
        console.error('Auth error:', err);
      } finally {
        setLoading(false);
      }

      // Listen to auth changes
      const { data: { subscription } } = supabase.auth.onAuthStateChange(
        async (_event, session) => {
          if (session?.user) {
            setUser({
              id: session.user.id,
              email: session.user.email || '',
              name: session.user.user_metadata?.full_name || session.user.email?.split('@')[0],
              role: session.user.user_metadata?.role,
            });
            if (session.access_token) {
              localStorage.setItem('volttwin_token', session.access_token);
            }
          } else {
            setUser(null);
            localStorage.removeItem('volttwin_token');
          }
        }
      );

      return () => subscription.unsubscribe();
    };

    initAuth();
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    if (!isSupabaseConfigured()) {
      // Demo mode: simulate login
      const mockUser: User = {
        id: 'demo-user-001',
        email,
        name: email.split('@')[0],
        role: 'EV Owner',
      };
      const session = { user: mockUser, token: 'demo-token' };
      localStorage.setItem('volttwin_session', JSON.stringify(session));
      localStorage.setItem('volttwin_token', 'demo-token');
      setUser(mockUser);
      return { user: mockUser, error: null };
    }

    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (data.user) {
      const u: User = {
        id: data.user.id,
        email: data.user.email || '',
        name: data.user.user_metadata?.full_name,
        role: data.user.user_metadata?.role,
      };
      setUser(u);
    }
    return { user: data.user, error };
  }, []);

  const signUp = useCallback(async (
    email: string,
    password: string,
    metadata?: { full_name?: string; role?: string }
  ) => {
    if (!isSupabaseConfigured()) {
      const mockUser: User = {
        id: 'demo-user-' + Date.now(),
        email,
        name: metadata?.full_name || email.split('@')[0],
        role: metadata?.role || 'EV Owner',
      };
      const session = { user: mockUser, token: 'demo-token' };
      localStorage.setItem('volttwin_session', JSON.stringify(session));
      localStorage.setItem('volttwin_token', 'demo-token');
      setUser(mockUser);
      return { user: mockUser, error: null };
    }

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: metadata },
    });
    return { user: data.user, error };
  }, []);

  const signOut = useCallback(async () => {
    localStorage.removeItem('volttwin_session');
    localStorage.removeItem('volttwin_token');
    setUser(null);

    if (isSupabaseConfigured()) {
      await supabase.auth.signOut();
    }

    window.location.href = '/login';
  }, []);

  return { user, loading, signIn, signUp, signOut, demoUser: DEMO_USER };
}
