'use client';

import Link from 'next/link';
import { Bell } from 'lucide-react';
import { useAlerts } from '@/hooks/useAlerts';
import { useAuth } from '@/hooks/useAuth';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';

interface NavbarProps {
  title: string;
}

export default function Navbar({ title }: NavbarProps) {
  const { unreadCount } = useAlerts();
  const { user } = useAuth();

  const initials = user?.name
    ? user.name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2)
    : user?.email?.[0]?.toUpperCase() || 'U';

  return (
    <header className="glass border-b border-border px-6 py-4 flex items-center justify-between sticky top-0 z-20">
      <h1 className="text-xl font-semibold text-white">{title}</h1>

      <div className="flex items-center gap-4">
        {/* Alerts Bell */}
        <Link
          href="/alerts"
          className="relative p-2 rounded-lg hover:bg-muted transition-colors"
          title="Alerts"
        >
          <Bell className="w-5 h-5 text-gray-400 hover:text-white transition-colors" />
          {unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 flex items-center justify-center w-5 h-5 text-[10px] font-bold bg-red-500 text-white rounded-full pulse-green">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </Link>

        {/* User Avatar */}
        <Avatar className="w-8 h-8 cursor-pointer">
          <AvatarFallback className="text-xs">{initials}</AvatarFallback>
        </Avatar>
      </div>
    </header>
  );
}
