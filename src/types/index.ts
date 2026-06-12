export type DeviceType = 'ac' | 'elevator' | 'lighting' | 'pump';
export type DeviceStatus = 'normal' | 'warning' | 'fault' | 'offline';

export interface Device {
  id: string;
  code: string;
  name: string;
  type: DeviceType;
  floor: number;
  zone: string;
  x: number;
  y: number;
  status: DeviceStatus;
  lastInspection: string;
  params: Record<string, number | string>;
  faultCount: number;
  installDate: string;
}

export type AlertType = 'high_temp' | 'water_leak' | 'shutdown';
export type AlertLevel = 'urgent' | 'important' | 'normal';
export type AlertStatus = 'pending' | 'confirmed' | 'dispatched' | 'resolved';

export interface Alert {
  id: string;
  deviceId: string;
  deviceName: string;
  floor: number;
  type: AlertType;
  level: AlertLevel;
  status: AlertStatus;
  timestamp: string;
  description: string;
  value?: number;
  threshold?: number;
  workOrderId?: string;
  handler?: string;
  resolvedAt?: string;
  resolveNote?: string;
}

export interface ProcessLog {
  id: string;
  timestamp: string;
  operator: string;
  action: string;
  remark: string;
}

export type WorkOrderStatus = 'pending' | 'processing' | 'completed';

export interface WorkOrder {
  id: string;
  alertId?: string;
  deviceId: string;
  deviceName: string;
  title: string;
  priority: AlertLevel;
  assignee: string;
  status: WorkOrderStatus;
  createdAt: string;
  processedAt?: string;
  completedAt?: string;
  description: string;
  processLog: ProcessLog[];
  photos: string[];
}

export type MaintenanceType = 'daily' | 'weekly' | 'monthly' | 'quarterly';
export type MaintenanceStatus = 'pending' | 'completed';

export interface MaintenanceTask {
  id: string;
  deviceId: string;
  deviceName: string;
  type: MaintenanceType;
  scheduledDate: string;
  assignee: string;
  status: MaintenanceStatus;
  checklist: string[];
  completedItems?: string[];
  completedDate?: string;
  remark?: string;
}

export interface EnergyRecord {
  date: string;
  electricity: {
    peak: number;
    flat: number;
    valley: number;
    total: number;
  };
  water: {
    daytime: number;
    nighttime: number;
    total: number;
  };
  temp: number;
  occupancy: number;
}

export type EnergyMode = 'power_save' | 'shutdown' | 'reduced';

export interface EnergySchedule {
  id: string;
  name: string;
  startTime: string;
  endTime: string;
  weekdays: number[];
  deviceTypes: DeviceType[];
  mode: EnergyMode;
  enabled: boolean;
  savingRate: number;
}

export type WindowKey = 'floor' | 'devices' | 'alerts' | 'maintenance' | 'energy';

export interface InspectionRecord {
  deviceId: string;
  timestamp: string;
  inspector: string;
  result: 'normal' | 'abnormal' | 'recheck';
  remark: string;
}
