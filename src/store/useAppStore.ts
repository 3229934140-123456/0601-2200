import { create } from 'zustand';
import type { MaintenanceTask, EnergyRecord, EnergySchedule, DeviceType, EnergyMode } from '@/types';
import { mockMaintenance, mockEnergyRecords, mockEnergySchedules } from '@/data/mockMaintenance';
import { genId } from '@/utils/formatters';

interface AppState {
  maintenance: MaintenanceTask[];
  energyRecords: EnergyRecord[];
  energySchedules: EnergySchedule[];

  getTodayTasks: () => MaintenanceTask[];
  getPendingTasks: () => MaintenanceTask[];
  getTasksByDate: (date: string) => MaintenanceTask[];
  getTasksByMonth: (year: number, month: number) => MaintenanceTask[];
  completeTask: (id: string, completedItems: string[], remark: string) => void;
  rescheduleTask: (id: string, newDate: string) => void;
  createTask: (task: Omit<MaintenanceTask, 'id' | 'status'>) => void;

  getRecordsRange: (days: number) => EnergyRecord[];
  getTotalElectricity: (days: number) => { peak: number; flat: number; valley: number; total: number };
  getTotalWater: (days: number) => { daytime: number; nighttime: number; total: number };
  getDayComparison: () => { label: string; elec: number; water: number }[];

  toggleSchedule: (id: string) => void;
  addSchedule: (s: Omit<EnergySchedule, 'id'>) => void;
  removeSchedule: (id: string) => void;
  updateSchedule: (id: string, patch: Partial<EnergySchedule>) => void;

  generateMonthlyBriefing: (month?: number, year?: number) => {
    period: string;
    totalElec: number;
    totalWater: number;
    elecCompare: number;
    waterCompare: number;
    totalCost: number;
    alertsCount: number;
    mtTasks: { total: number; done: number; pending: number };
    faultTop: { name: string; count: number }[];
    savingPotential: number;
    highlights: string[];
    suggestions: string[];
  };
}

const sum = (arr: number[]) => arr.reduce((a, b) => a + b, 0);

export const useAppStore = create<AppState>((set, get) => ({
  maintenance: mockMaintenance,
  energyRecords: mockEnergyRecords,
  energySchedules: mockEnergySchedules,

  getTodayTasks: () => {
    const today = new Date().toISOString().slice(0, 10);
    return get().maintenance.filter((t) => t.scheduledDate.slice(0, 10) === today);
  },
  getPendingTasks: () => get().maintenance.filter((t) => t.status === 'pending'),
  getTasksByDate: (date) =>
    get().maintenance.filter((t) => t.scheduledDate.slice(0, 10) === date),
  getTasksByMonth: (year, month) =>
    get().maintenance.filter((t) => {
      const d = new Date(t.scheduledDate);
      return d.getFullYear() === year && d.getMonth() === month;
    }),
  completeTask: (id, completedItems, remark) =>
    set({
      maintenance: get().maintenance.map((t) =>
        t.id === id
          ? { ...t, status: 'completed', completedItems, completedDate: new Date().toISOString(), remark }
          : t
      ),
    }),
  rescheduleTask: (id, newDate) =>
    set({
      maintenance: get().maintenance.map((t) =>
        t.id === id ? { ...t, scheduledDate: new Date(newDate).toISOString() } : t
      ),
    }),
  createTask: (task) =>
    set({
      maintenance: [...get().maintenance, { ...task, id: genId('mt'), status: 'pending' }],
    }),

  getRecordsRange: (days) => get().energyRecords.slice(-days),
  getTotalElectricity: (days) => {
    const recs = get().getRecordsRange(days);
    return {
      peak: sum(recs.map((r) => r.electricity.peak)),
      flat: sum(recs.map((r) => r.electricity.flat)),
      valley: sum(recs.map((r) => r.electricity.valley)),
      total: sum(recs.map((r) => r.electricity.total)),
    };
  },
  getTotalWater: (days) => {
    const recs = get().getRecordsRange(days);
    return {
      daytime: sum(recs.map((r) => r.water.daytime)),
      nighttime: sum(recs.map((r) => r.water.nighttime)),
      total: sum(recs.map((r) => r.water.total)),
    };
  },
  getDayComparison: () => {
    const recs = get().getRecordsRange(7);
    return recs.map((r) => ({
      label: r.date.slice(5),
      elec: r.electricity.total,
      water: r.water.total,
    }));
  },

  toggleSchedule: (id) =>
    set({
      energySchedules: get().energySchedules.map((s) =>
        s.id === id ? { ...s, enabled: !s.enabled } : s
      ),
    }),
  addSchedule: (s) => set({ energySchedules: [...get().energySchedules, { ...s, id: genId('sch') }] }),
  removeSchedule: (id) => set({ energySchedules: get().energySchedules.filter((s) => s.id !== id) }),
  updateSchedule: (id, patch) =>
    set({
      energySchedules: get().energySchedules.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    }),

  generateMonthlyBriefing: (month, year) => {
    const now = new Date();
    const y = year ?? now.getFullYear();
    const m = month ?? now.getMonth();
    const recs = get().energyRecords.filter((r) => {
      const d = new Date(r.date);
      return d.getFullYear() === y && d.getMonth() === m;
    });
    const prev = get().energyRecords.filter((r) => {
      const d = new Date(r.date);
      return d.getFullYear() === y && d.getMonth() === Math.max(0, m - 1);
    });

    const totalElec = sum(recs.map((r) => r.electricity.total));
    const totalWater = sum(recs.map((r) => r.water.total));
    const prevElec = sum(prev.map((r) => r.electricity.total)) || totalElec;
    const prevWater = sum(prev.map((r) => r.water.total)) || totalWater;
    const elecCompare = Number((((totalElec - prevElec) / prevElec) * 100).toFixed(1));
    const waterCompare = Number((((totalWater - prevWater) / prevWater) * 100).toFixed(1));

    const tasks = get().getTasksByMonth(y, m);
    const alertsCount = 0;

    const deviceMap: Record<string, number> = {};
    get().maintenance.forEach((t) => {
      if (t.status !== 'completed') return;
      deviceMap[t.deviceName] = (deviceMap[t.deviceName] || 0) + 1;
    });
    const faultTop = Object.entries(deviceMap)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    const saving = get().energySchedules
      .filter((s) => s.enabled)
      .reduce((acc, s) => acc + s.savingRate * totalElec * 0.02, 0);

    return {
      period: `${y}年${m + 1}月`,
      totalElec,
      totalWater,
      elecCompare,
      waterCompare,
      totalCost: Math.round(totalElec * 0.85 + totalWater * 4.5),
      alertsCount: 0,
      mtTasks: {
        total: tasks.length,
        done: tasks.filter((t) => t.status === 'completed').length,
        pending: tasks.filter((t) => t.status === 'pending').length,
      },
      faultTop,
      savingPotential: Math.round(saving),
      highlights: [
        `本月共消耗电能 ${(totalElec / 10000).toFixed(2)} 万 kWh`,
        `电梯与水泵维保完成率 ${tasks.length ? Math.round(tasks.filter(t=>t.status==='completed').length / tasks.length * 100) : 0}%`,
        `已启用节能策略 ${get().energySchedules.filter(s=>s.enabled).length} 项`,
      ],
      suggestions: [
        elecCompare > 0 ? `能耗环比上升 ${elecCompare}%，建议检查高能耗时段空调温度设定` : `能耗环比下降 ${-elecCompare}%，节能策略成效良好`,
        '建议下个月重点关注水泵压力稳定性',
        '地下层照明可增设人体感应传感器进一步节电',
      ],
    };
  },
}));

// re-export unused
export type { DeviceType, EnergyMode };
