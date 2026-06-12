'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { AlertCircle, AlertTriangle, Info, X, Zap } from 'lucide-react';
import { formatRelativeTime, getSeverityColor } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import type { Alert } from '@/types';

interface AlertBannerProps {
  alerts: Alert[];
  onDismiss: (id: string) => void;
}

const severityConfig = {
  critical: {
    icon: AlertCircle,
    color: 'text-red-400',
    bg: 'bg-red-500/10',
    border: 'border-red-500/30',
    dot: 'bg-red-500',
  },
  high: {
    icon: AlertTriangle,
    color: 'text-orange-400',
    bg: 'bg-orange-500/10',
    border: 'border-orange-500/30',
    dot: 'bg-orange-500',
  },
  medium: {
    icon: AlertTriangle,
    color: 'text-yellow-400',
    bg: 'bg-yellow-500/10',
    border: 'border-yellow-500/30',
    dot: 'bg-yellow-500',
  },
  low: {
    icon: Info,
    color: 'text-blue-400',
    bg: 'bg-blue-500/10',
    border: 'border-blue-500/30',
    dot: 'bg-blue-500',
  },
};

export default function AlertBanner({ alerts, onDismiss }: AlertBannerProps) {
  const unreadAlerts = alerts.filter((a) => !a.is_read).slice(0, 5);

  if (unreadAlerts.length === 0) return null;

  return (
    <div className="glass rounded-xl border border-border overflow-hidden">
      <div className="flex items-center justify-between px-5 py-3 border-b border-border">
        <div className="flex items-center gap-2">
          <Zap className="w-4 h-4 text-primary" />
          <h3 className="text-sm font-semibold text-white">Active Alerts</h3>
          <span className="text-xs bg-red-500/20 text-red-400 px-2 py-0.5 rounded-full font-medium">
            {unreadAlerts.length} unread
          </span>
        </div>
      </div>

      <div className="max-h-64 overflow-y-auto divide-y divide-border/50">
        <AnimatePresence mode="popLayout">
          {unreadAlerts.map((alert) => {
            const config = severityConfig[alert.severity] || severityConfig.low;
            const Icon = config.icon;

            return (
              <motion.div
                key={alert.id}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 10, height: 0 }}
                transition={{ duration: 0.2 }}
                className={`flex items-start gap-3 px-5 py-3 ${config.bg} border-l-2 ${config.border} group`}
              >
                <div className={`mt-0.5 p-1.5 rounded-md ${config.bg}`}>
                  <Icon className={`w-4 h-4 ${config.color}`} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-0.5">
                    <span
                      className={`text-xs font-semibold uppercase tracking-wide ${config.color}`}
                    >
                      {alert.severity}
                    </span>
                    <span className="text-xs text-gray-500">
                      {alert.battery?.vehicle
                        ? `${alert.battery.vehicle.make} ${alert.battery.vehicle.model}`
                        : `Battery ${alert.battery_id.slice(-4)}`}
                    </span>
                    <span className="text-xs text-gray-600 ml-auto">
                      {formatRelativeTime(alert.created_at)}
                    </span>
                  </div>
                  <p className="text-sm text-gray-300 line-clamp-2">{alert.message}</p>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => onDismiss(alert.id)}
                  className="w-7 h-7 opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
                >
                  <X className="w-3.5 h-3.5 text-gray-500" />
                </Button>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </div>
  );
}
