'use client';

import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { useRouter } from 'next/navigation';
import {
  Battery,
  Heart,
  AlertTriangle,
  Zap,
  Plus,
  Activity,
  Sliders,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import StatsCard from '@/components/dashboard/StatsCard';
import BatteryCard from '@/components/dashboard/BatteryCard';
import AlertBanner from '@/components/dashboard/AlertBanner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useBattery } from '@/hooks/useBattery';
import { useAlerts } from '@/hooks/useAlerts';
import { useAuth } from '@/hooks/useAuth';
import { Skeleton } from '@/components/ui/skeleton';
import { formatRelativeTime, getSeverityColor } from '@/lib/utils';
import { format } from 'date-fns';

const containerVariants = {
  hidden: {},
  visible: {
    transition: { staggerChildren: 0.08 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.4 } },
};

export default function DashboardPage() {
  const { batteries, loading: batteriesLoading } = useBattery();
  const { alerts, dismiss } = useAlerts();
  const { user } = useAuth();
  const router = useRouter();

  const now = new Date();
  const hour = now.getHours();
  const greeting =
    hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  const userName = user?.name || user?.email?.split('@')[0] || 'User';

  const stats = useMemo(() => {
    const totalBatteries = batteries.length;
    const avgHealth =
      batteries.length > 0
        ? batteries.reduce((sum, b) => sum + b.health_score, 0) / batteries.length
        : 0;
    const activeAlerts = alerts.filter((a) => !a.is_read).length;
    const critical = batteries.filter((b) => b.health_score < 60).length;
    return { totalBatteries, avgHealth, activeAlerts, critical };
  }, [batteries, alerts]);

  // Health distribution for bar chart
  const healthDistribution = useMemo(() => {
    const ranges = [
      { label: '0-40%', count: 0, color: '#EF4444' },
      { label: '40-60%', count: 0, color: '#F97316' },
      { label: '60-80%', count: 0, color: '#F59E0B' },
      { label: '80-90%', count: 0, color: '#84CC16' },
      { label: '90-100%', count: 0, color: '#00D68F' },
    ];
    batteries.forEach((b) => {
      if (b.health_score < 40) ranges[0].count++;
      else if (b.health_score < 60) ranges[1].count++;
      else if (b.health_score < 80) ranges[2].count++;
      else if (b.health_score < 90) ranges[3].count++;
      else ranges[4].count++;
    });
    return ranges;
  }, [batteries]);

  const recentAlerts = alerts.slice(0, 5);

  return (
    <div className="space-y-6 max-w-[1600px] mx-auto">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-start justify-between"
      >
        <div>
          <h1 className="text-2xl font-bold text-white">
            {greeting},{' '}
            <span className="gradient-text">{userName}</span> 👋
          </h1>
          <p className="text-gray-400 mt-1 text-sm">
            {format(now, 'EEEE, MMMM d, yyyy • h:mm a')} · Your battery fleet overview
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => router.push('/simulator')}
          >
            <Sliders className="w-4 h-4" />
            Simulator
          </Button>
          <Button
            variant="gradient"
            size="sm"
            onClick={() => router.push('/batteries')}
          >
            <Plus className="w-4 h-4" />
            Add Battery
          </Button>
        </div>
      </motion.div>

      {/* Stats Row */}
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="grid grid-cols-2 lg:grid-cols-4 gap-4"
      >
        <motion.div variants={itemVariants}>
          <StatsCard
            title="Total Batteries"
            value={stats.totalBatteries}
            icon={<Battery className="w-6 h-6" />}
            trend="neutral"
            color="green"
          />
        </motion.div>
        <motion.div variants={itemVariants}>
          <StatsCard
            title="Average Health"
            value={Math.round(stats.avgHealth * 10) / 10}
            unit="%"
            icon={<Heart className="w-6 h-6" />}
            trend={stats.avgHealth >= 80 ? 'up' : 'down'}
            trendValue={stats.avgHealth >= 80 ? 'Healthy fleet' : 'Needs attention'}
            color={stats.avgHealth >= 80 ? 'green' : stats.avgHealth >= 60 ? 'yellow' : 'red'}
          />
        </motion.div>
        <motion.div variants={itemVariants}>
          <StatsCard
            title="Active Alerts"
            value={stats.activeAlerts}
            icon={<AlertTriangle className="w-6 h-6" />}
            trend={stats.activeAlerts === 0 ? 'neutral' : 'down'}
            trendValue={stats.activeAlerts === 0 ? 'All clear' : 'Requires action'}
            color={stats.activeAlerts === 0 ? 'green' : stats.activeAlerts > 3 ? 'red' : 'yellow'}
          />
        </motion.div>
        <motion.div variants={itemVariants}>
          <StatsCard
            title="Critical Batteries"
            value={stats.critical}
            icon={<Zap className="w-6 h-6" />}
            trend={stats.critical > 0 ? 'down' : 'neutral'}
            trendValue={stats.critical > 0 ? 'Immediate attention' : 'None critical'}
            color={stats.critical > 0 ? 'red' : 'green'}
          />
        </motion.div>
      </motion.div>

      {/* Alert Banner */}
      {alerts.some((a) => !a.is_read) && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          <AlertBanner alerts={alerts} onDismiss={dismiss} />
        </motion.div>
      )}

      {/* Battery Grid + Charts Row */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Battery Cards */}
        <div className="xl:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-white">Your Batteries</h2>
            <Button variant="ghost" size="sm" onClick={() => router.push('/batteries')}>
              View all →
            </Button>
          </div>

          {batteriesLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-52 rounded-xl" />
              ))}
            </div>
          ) : (
            <motion.div
              variants={containerVariants}
              initial="hidden"
              animate="visible"
              className="grid grid-cols-1 md:grid-cols-2 gap-4"
            >
              {batteries.slice(0, 4).map((battery) => (
                <motion.div key={battery.id} variants={itemVariants}>
                  <BatteryCard battery={battery} />
                </motion.div>
              ))}
            </motion.div>
          )}
        </div>

        {/* Right Column */}
        <div className="space-y-6">
          {/* Health Distribution Chart */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm flex items-center gap-2">
                <Activity className="w-4 h-4 text-primary" />
                Health Distribution
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={180}>
                <BarChart data={healthDistribution} margin={{ top: 5, right: 10, left: -25, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1E1E2E" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fill: '#6B7280', fontSize: 10 }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    tick={{ fill: '#6B7280', fontSize: 10 }}
                    tickLine={false}
                    axisLine={false}
                    allowDecimals={false}
                  />
                  <Tooltip
                    contentStyle={{
                      background: '#12121A',
                      border: '1px solid #1E1E2E',
                      borderRadius: '8px',
                      color: '#fff',
                      fontSize: '12px',
                    }}
                    formatter={(value) => [`${value} batteries`, 'Count']}
                  />
                  <Bar
                    dataKey="count"
                    radius={[4, 4, 0, 0]}
                    fill="#00D68F"
                  />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Recent Alerts */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-yellow-400" />
                Recent Alerts
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {recentAlerts.length === 0 ? (
                <p className="text-sm text-gray-500 text-center py-4">No alerts yet</p>
              ) : (
                recentAlerts.map((alert) => (
                  <div
                    key={alert.id}
                    className="flex items-start gap-3 text-sm"
                  >
                    <div
                      className="w-2 h-2 rounded-full mt-1.5 shrink-0"
                      style={{ background: getSeverityColor(alert.severity) }}
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-gray-300 text-xs line-clamp-2">{alert.message}</p>
                      <p className="text-gray-600 text-xs mt-0.5">
                        {formatRelativeTime(alert.created_at)}
                      </p>
                    </div>
                  </div>
                ))
              )}
              <Button
                variant="ghost"
                size="sm"
                className="w-full mt-2 text-xs"
                onClick={() => router.push('/alerts')}
              >
                View all alerts →
              </Button>
            </CardContent>
          </Card>

          {/* Quick Actions */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm">Quick Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {[
                {
                  label: 'Add Battery',
                  icon: <Plus className="w-4 h-4" />,
                  onClick: () => router.push('/batteries'),
                  color: 'text-primary',
                },
                {
                  label: 'Run Predictions',
                  icon: <Activity className="w-4 h-4" />,
                  onClick: () => router.push('/batteries'),
                  color: 'text-secondary',
                },
                {
                  label: 'View Simulator',
                  icon: <Sliders className="w-4 h-4" />,
                  onClick: () => router.push('/simulator'),
                  color: 'text-purple-400',
                },
              ].map((action) => (
                <button
                  key={action.label}
                  onClick={action.onClick}
                  className="w-full flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-muted transition-colors text-left group"
                >
                  <span className={action.color}>{action.icon}</span>
                  <span className="text-sm text-gray-400 group-hover:text-white transition-colors">
                    {action.label}
                  </span>
                </button>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
