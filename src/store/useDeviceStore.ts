import { create } from 'zustand';
import type { WindowKey, Device, InspectionRecord } from '@/types';
import { mockDevices } from '@/data/mockDevices';
import { pick, randomInRange, genId } from '@/utils/formatters';

interface UIState {
  activeWindow: WindowKey;
  selectedFloor: number;
  selectedDeviceId: string | null;
  activeAlertToast: string | null;
  openWindows: WindowKey[];
  setActiveWindow: (w: WindowKey) => void;
  setSelectedFloor: (f: number) => void;
  setSelectedDeviceId: (id: string | null) => void;
  showAlertToast: (id: string) => void;
  dismissAlertToast: () => void;
  toggleWindow: (w: WindowKey) => void;
}

interface DeviceState {
  devices: Device[];
  inspections: InspectionRecord[];
  getDevice: (id: string) => Device | undefined;
  getByFloor: (floor: number) => Device[];
  getByType: (type: Device['type']) => Device[];
  setDeviceStatus: (id: string, status: Device['status']) => void;
  markInspection: (deviceId: string, result: InspectionRecord['result'], remark?: string) => void;
  startSimulation: () => () => void;
}

export const useUIStore = create<UIState>((set, get) => ({
  activeWindow: 'floor',
  selectedFloor: 1,
  selectedDeviceId: null,
  activeAlertToast: null,
  openWindows: ['floor', 'alerts'],
  setActiveWindow: (w) => set({ activeWindow: w, openWindows: Array.from(new Set([...get().openWindows, w])) }),
  setSelectedFloor: (f) => set({ selectedFloor: f }),
  setSelectedDeviceId: (id) => set({ selectedDeviceId: id }),
  showAlertToast: (id) => set({ activeAlertToast: id }),
  dismissAlertToast: () => set({ activeAlertToast: null }),
  toggleWindow: (w) => {
    const open = get().openWindows;
    if (open.includes(w)) {
      set({ openWindows: open.filter((x) => x !== w) });
    } else {
      set({ openWindows: [...open, w], activeWindow: w });
    }
  },
}));

export const useDeviceStore = create<DeviceState>((set, get) => ({
  devices: mockDevices,
  inspections: [],
  getDevice: (id) => get().devices.find((d) => d.id === id),
  getByFloor: (floor) => get().devices.filter((d) => d.floor === floor),
  getByType: (type) => get().devices.filter((d) => d.type === type),
  setDeviceStatus: (id, status) =>
    set({
      devices: get().devices.map((d) =>
        d.id === id ? { ...d, status } : d
      ),
    }),
  markInspection: (deviceId, result, remark = '') =>
    set({
      inspections: [
        ...get().inspections,
        {
          deviceId,
          timestamp: new Date().toISOString(),
          inspector: '值班员-李工',
          result,
          remark,
        },
      ],
      devices: get().devices.map((d) =>
        d.id === deviceId ? { ...d, lastInspection: new Date().toISOString(),
          status: result === 'abnormal' ? 'warning' : result === 'recheck' ? d.status : 'normal' } : d
      ),
    }),
  startSimulation: () => {
    const timer = setInterval(() => {
      const { devices } = get();
      const picks = devices
        .filter((_, i) => i % 7 === Math.floor(Math.random() * 7))
        .slice(0, 3);
      if (picks.length === 0) return;

      const newDevices = [...devices];
      picks.forEach((p) => {
        const idx = newDevices.findIndex((d) => d.id === p.id);
        if (idx === -1) return;
        const r = Math.random();
        let newStatus: Device['status'];
        if (r < 0.68) newStatus = 'normal';
        else if (r < 0.85) newStatus = 'warning';
        else if (r < 0.96) newStatus = 'fault';
        else newStatus = 'offline';

        const params = { ...newDevices[idx].params };
        if (p.type === 'ac') {
          params.temperature = Number((Number(params.temperature) + randomInRange(-1, 1, 1)).toFixed(1));
        } else if (p.type === 'pump') {
          params.pressure = Number((Number(params.pressure) + randomInRange(-0.03, 0.03, 3)).toFixed(3));
        } else if (p.type === 'elevator') {
          params.currentFloor = pick([...Array(24).keys()].map((x) => x - 3));
        }

        newDevices[idx] = {
          ...newDevices[idx],
          status: newStatus,
          params,
          faultCount: newStatus === 'fault' ? newDevices[idx].faultCount + 0.3 : newDevices[idx].faultCount,
        };
      });
      set({ devices: newDevices });
    }, 6000);
    return () => clearInterval(timer);
  },
}));

export { genId };
