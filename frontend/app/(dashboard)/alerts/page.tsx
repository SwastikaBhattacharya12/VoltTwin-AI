'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  AlertCircle,
  AlertTriangle,
  Info,
  Bell,
  Check,
  CheckCheck,
  Trash2,
  Filter,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { useAlerts } from '@/hooks/useAlerts';
import { formatRelativeTime, getSeverityColor } from '@/lib/utils';
import { cn } from '@/lib/utils';

const severityConfig = {
  critical: {
    icon: AlertCircle,
    color: 'text-red-400',
    bg: 'bg-red-500/10',
    border: 'border-l-red-500',
    badgeVariant: 'critical' as const,
  },
  high: {
    icon: AlertTriangle,
    color: 'text-orange-400',
    bg: 'bg-orange-500/10',
    border: 'border-l-orange-500',
    badgeVariant: 'high' as const,
  },
  medium: {
    icon: AlertTriangle,
    color: 'text-yellow-400',
    bg: 'bg-yellow-500/10',
    border: 'border-l-yellow-500',
    badgeVariant: 'medium' as const,
  },
  low: {
    icon: Info,
    color: 'text-blue-400',
    bg: 'bg-blue-500/10',
    border: 'border-l-blue-500',
    badgeVariant: 'low' as const,
  },
};

const alertTypeLabels: Record<string, string> = {
  CRITICAL_SOH: 'Critical SOH',
  HIGH_TEMPERATURE: 'High Temp',
  FAST_DEGRADATION: 'Fast Degradation',
  LOW_SOC: 'Low SOC',
  MAINTENANCE_DUE: 'Maintenance Due',
  CYCLE_LIMIT: 'Cycle Limit',
};

export default function AlertsPage() {
  const { alerts, unreadCount, markRead, markAllRead, dismiss } = useAlerts();
  const [activeTab, setActiveTab] = useState('all');
  const [unreadOnly, setUnreadOnly] = useState(false);

  const severities = ['all', 'critical', 'high', 'medium', 'low'];

  const filteredAlerts = alerts.filter((alert) => {
    const severityMatch = activeTab === 'all' || alert.severity === activeTab;
    const unreadMatch = !unreadOnly || !alert.is_read;
    return severityMatch && unreadMatch;
  });

  const countBySeverity = (sev: string) =>
    alerts.filter((a) => sev === 'all' ? true : a.severity === sev).length;

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-white">Alert Center</h1>
            {unreadCount > 0 && (
              <span className="flex items-center justify-center px-2.5 py-1 text-sm font-bold bg-red-500 text-white rounded-full">
                {unreadCount}
              </span>
            )}
          </div>
          <p className="text-gray-400 text-sm mt-1">
            {alerts.length} total alerts · {unreadCount} unread
          </p>
        </div>
        {unreadCount > 0 && (
          <Button variant="outline" size="sm" onClick={markAllRead}>
            <CheckCheck className="w-4 h-4 mr-1" />
            Mark All Read
          </Button>
        )}
      </div>

      {/* Filter Controls */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="flex-wrap gap-1">
            {severities.map((sev) => (
              <TabsTrigger key={sev} value={sev} className="capitalize text-xs">
                {sev === 'all' ? 'All' : sev}
                <span className="ml-1.5 text-[10px] px-1.5 rounded-full bg-muted">
                  {countBySeverity(sev)}
                </span>
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>

        <div className="flex items-center gap-2">
          <Switch
            id="unread-only"
            checked={unreadOnly}
            onCheckedChange={setUnreadOnly}
          />
          <Label htmlFor="unread-only" className="text-sm cursor-pointer">
            Unread only
          </Label>
        </div>
      </div>

      {/* Alert List */}
      {filteredAlerts.length === 0 ? (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col items-center justify-center py-20 text-center glass rounded-xl border border-border"
        >
          <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-4">
            <CheckCheck className="w-8 h-8 text-primary" />
          </div>
          <h3 className="text-lg font-medium text-white">All clear!</h3>
          <p className="text-gray-500 text-sm mt-2 max-w-sm">
            {unreadOnly
              ? 'No unread alerts matching your filter.'
              : 'No alerts match the selected filter.'}
          </p>
        </motion.div>
      ) : (
        <div className="space-y-2">
          <AnimatePresence mode="popLayout">
            {filteredAlerts.map((alert) => {
              const config = severityConfig[alert.severity] || severityConfig.low;
              const Icon = config.icon;
              const typeLabel = alertTypeLabels[alert.alert_type] || alert.alert_type;

              return (
                <motion.div
                  key={alert.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: 20, height: 0 }}
                  transition={{ duration: 0.2 }}
                  className={cn(
                    'glass rounded-xl border border-border border-l-4 p-4 transition-all duration-200',
                    config.border,
                    !alert.is_read && config.bg
                  )}
                >
                  <div className="flex items-start gap-3">
                    <div className={cn('p-2 rounded-lg mt-0.5', config.bg)}>
                      <Icon className={cn('w-4 h-4', config.color)} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1 flex-wrap">
                        <Badge variant={config.badgeVariant} className="text-[10px]">
                          {alert.severity.toUpperCase()}
                        </Badge>
                        <span className="text-xs text-gray-400 font-medium">{typeLabel}</span>
                        {alert.battery?.vehicle && (
                          <span className="text-xs text-gray-500">
                            • {alert.battery.vehicle.make} {alert.battery.vehicle.model}
                          </span>
                        )}
                        {!alert.is_read && (
                          <span className="ml-auto flex items-center gap-1 text-[10px] font-semibold text-primary">
                            <span className="w-1.5 h-1.5 rounded-full bg-primary inline-block pulse-green" />
                            NEW
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-gray-200 leading-relaxed">{alert.message}</p>
                      <p className="text-xs text-gray-500 mt-1.5">
                        {formatRelativeTime(alert.created_at)}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      {!alert.is_read && (
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => markRead(alert.id)}
                          className="w-8 h-8 text-gray-500 hover:text-primary"
                          title="Mark as read"
                        >
                          <Check className="w-4 h-4" />
                        </Button>
                      )}
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => dismiss(alert.id)}
                        className="w-8 h-8 text-gray-500 hover:text-red-400"
                        title="Dismiss"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}
