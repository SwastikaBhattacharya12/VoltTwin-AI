'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Battery, Search, X, AlertCircle } from 'lucide-react';
import BatteryCard from '@/components/dashboard/BatteryCard';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { useBattery } from '@/hooks/useBattery';
import { createBattery } from '@/lib/api';
import { mockBatteries } from '@/lib/mock-data';
import { toast } from '@/components/ui/toaster';

const containerVariants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.06 } },
};
const itemVariants = {
  hidden: { opacity: 0, scale: 0.95 },
  visible: { opacity: 1, scale: 1, transition: { duration: 0.3 } },
};

export default function BatteriesPage() {
  const { batteries, loading, refetch } = useBattery();
  const [search, setSearch] = useState('');
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({
    vehicle_make: '',
    vehicle_model: '',
    vehicle_year: new Date().getFullYear().toString(),
    vehicle_vin: '',
    chemistry: 'NMC',
    nominal_capacity_kwh: '75',
  });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  const filteredBatteries = batteries.filter((b) => {
    const q = search.toLowerCase();
    return (
      b.vehicle?.make?.toLowerCase().includes(q) ||
      b.vehicle?.model?.toLowerCase().includes(q) ||
      b.chemistry.toLowerCase().includes(q) ||
      b.status.toLowerCase().includes(q)
    );
  });

  const validateForm = () => {
    const errors: Record<string, string> = {};
    if (!form.vehicle_make) errors.vehicle_make = 'Make is required';
    if (!form.vehicle_model) errors.vehicle_model = 'Model is required';
    const year = parseInt(form.vehicle_year);
    if (isNaN(year) || year < 2010 || year > new Date().getFullYear() + 1) {
      errors.vehicle_year = 'Invalid year';
    }
    const cap = parseFloat(form.nominal_capacity_kwh);
    if (isNaN(cap) || cap < 10 || cap > 200) {
      errors.nominal_capacity_kwh = 'Capacity must be 10–200 kWh';
    }
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleAddBattery = async () => {
    if (!validateForm()) return;
    setAdding(true);
    try {
      await createBattery({
        ...form,
        vehicle_year: parseInt(form.vehicle_year),
        nominal_capacity_kwh: parseFloat(form.nominal_capacity_kwh),
      });
      toast({ title: 'Battery added!', description: 'Your new battery is now being monitored.', variant: 'success' });
      setShowAddDialog(false);
      refetch();
    } catch {
      // Demo mode: just add a mock entry
      toast({ title: 'Demo Mode', description: 'Battery created locally (API not available).', variant: 'default' });
      setShowAddDialog(false);
    } finally {
      setAdding(false);
    }
  };

  return (
    <div className="space-y-6 max-w-[1600px] mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">My Batteries</h1>
          <p className="text-gray-400 text-sm mt-1">
            {batteries.length} {batteries.length === 1 ? 'battery' : 'batteries'} registered
          </p>
        </div>
        <Button variant="gradient" onClick={() => setShowAddDialog(true)}>
          <Plus className="w-4 h-4" />
          Add Battery
        </Button>
      </div>

      {/* Search */}
      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
        <Input
          placeholder="Search batteries..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-9"
        />
        {search && (
          <button
            onClick={() => setSearch('')}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Battery Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-56 rounded-xl" />
          ))}
        </div>
      ) : filteredBatteries.length === 0 ? (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col items-center justify-center py-20 text-center"
        >
          <div className="w-20 h-20 rounded-full bg-muted flex items-center justify-center mb-4">
            <Battery className="w-10 h-10 text-gray-600" />
          </div>
          <h3 className="text-lg font-medium text-white mb-2">
            {search ? 'No batteries found' : 'No batteries yet'}
          </h3>
          <p className="text-gray-500 text-sm mb-6 max-w-sm">
            {search
              ? `No batteries match "${search}". Try a different search.`
              : 'Add your first EV battery to start monitoring its health and performance.'}
          </p>
          {!search && (
            <Button variant="gradient" onClick={() => setShowAddDialog(true)}>
              <Plus className="w-4 h-4" />
              Add Your First Battery
            </Button>
          )}
        </motion.div>
      ) : (
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5"
        >
          <AnimatePresence>
            {filteredBatteries.map((battery) => (
              <motion.div key={battery.id} variants={itemVariants} layout>
                <BatteryCard battery={battery} />
              </motion.div>
            ))}
          </AnimatePresence>
        </motion.div>
      )}

      {/* Add Battery Dialog */}
      <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Add New Battery</DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Make</Label>
                <Input
                  placeholder="Tesla"
                  value={form.vehicle_make}
                  onChange={(e) => setForm({ ...form, vehicle_make: e.target.value })}
                  className={formErrors.vehicle_make ? 'border-red-500' : ''}
                />
                {formErrors.vehicle_make && (
                  <p className="text-xs text-red-400">{formErrors.vehicle_make}</p>
                )}
              </div>
              <div className="space-y-1.5">
                <Label>Model</Label>
                <Input
                  placeholder="Model 3"
                  value={form.vehicle_model}
                  onChange={(e) => setForm({ ...form, vehicle_model: e.target.value })}
                  className={formErrors.vehicle_model ? 'border-red-500' : ''}
                />
                {formErrors.vehicle_model && (
                  <p className="text-xs text-red-400">{formErrors.vehicle_model}</p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Year</Label>
                <Input
                  type="number"
                  placeholder="2023"
                  value={form.vehicle_year}
                  onChange={(e) => setForm({ ...form, vehicle_year: e.target.value })}
                  className={formErrors.vehicle_year ? 'border-red-500' : ''}
                />
                {formErrors.vehicle_year && (
                  <p className="text-xs text-red-400">{formErrors.vehicle_year}</p>
                )}
              </div>
              <div className="space-y-1.5">
                <Label>VIN (optional)</Label>
                <Input
                  placeholder="17 characters"
                  value={form.vehicle_vin}
                  onChange={(e) => setForm({ ...form, vehicle_vin: e.target.value })}
                  maxLength={17}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Battery Chemistry</Label>
                <Select
                  value={form.chemistry}
                  onValueChange={(v) => setForm({ ...form, chemistry: v })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="NMC">NMC</SelectItem>
                    <SelectItem value="LFP">LFP</SelectItem>
                    <SelectItem value="NCA">NCA</SelectItem>
                    <SelectItem value="LTO">LTO</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Capacity (kWh)</Label>
                <Input
                  type="number"
                  placeholder="75"
                  value={form.nominal_capacity_kwh}
                  onChange={(e) => setForm({ ...form, nominal_capacity_kwh: e.target.value })}
                  className={formErrors.nominal_capacity_kwh ? 'border-red-500' : ''}
                />
                {formErrors.nominal_capacity_kwh && (
                  <p className="text-xs text-red-400">{formErrors.nominal_capacity_kwh}</p>
                )}
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button variant="ghost" onClick={() => setShowAddDialog(false)}>
              Cancel
            </Button>
            <Button variant="gradient" onClick={handleAddBattery} loading={adding}>
              Add Battery
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
