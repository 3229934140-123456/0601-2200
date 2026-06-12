import type { DeviceType, DeviceStatus, AlertType, AlertLevel, MaintenanceType } from '@/types';

export const DEVICE_TYPE_LABEL: Record<DeviceType, string> = {
  ac: '空调',
  elevator: '电梯',
  lighting: '照明',
  pump: '水泵',
};

export const DEVICE_STATUS_LABEL: Record<DeviceStatus, string> = {
  normal: '运行正常',
  warning: '预警',
  fault: '故障',
  offline: '离线',
};

export const DEVICE_STATUS_COLOR: Record<DeviceStatus, string> = {
  normal: 'bg-ctrl-success/20 text-ctrl-success border-ctrl-success/40',
  warning: 'bg-ctrl-warning/20 text-ctrl-warning border-ctrl-warning/40',
  fault: 'bg-ctrl-danger/20 text-ctrl-danger border-ctrl-danger/40',
  offline: 'bg-ctrl-muted/20 text-ctrl-muted border-ctrl-muted/40',
};

export const DEVICE_STATUS_DOT: Record<DeviceStatus, string> = {
  normal: 'bg-ctrl-success shadow-glow-green',
  warning: 'bg-ctrl-warning shadow-glow-orange animate-pulse-slow',
  fault: 'bg-ctrl-danger shadow-glow-red animate-blink',
  offline: 'bg-ctrl-muted',
};

export const ALERT_TYPE_LABEL: Record<AlertType, string> = {
  high_temp: '高温告警',
  water_leak: '漏水告警',
  shutdown: '停机告警',
};

export const ALERT_LEVEL_LABEL: Record<AlertLevel, string> = {
  urgent: '紧急',
  important: '重要',
  normal: '一般',
};

export const ALERT_LEVEL_COLOR: Record<AlertLevel, string> = {
  urgent: 'bg-ctrl-danger/20 text-ctrl-danger border-ctrl-danger/50',
  important: 'bg-ctrl-warning/20 text-ctrl-warning border-ctrl-warning/50',
  normal: 'bg-ctrl-info/20 text-ctrl-info border-ctrl-info/50',
};

export const ALERT_LEVEL_STRIP: Record<AlertLevel, string> = {
  urgent: 'bg-ctrl-danger',
  important: 'bg-ctrl-warning',
  normal: 'bg-ctrl-info',
};

export const MAINTENANCE_TYPE_LABEL: Record<MaintenanceType, string> = {
  daily: '日检',
  weekly: '周检',
  monthly: '月检',
  quarterly: '季检',
};

export const MAINTENANCE_TYPE_COLOR: Record<MaintenanceType, string> = {
  daily: 'bg-ctrl-info/20 text-ctrl-info',
  weekly: 'bg-ctrl-accent/20 text-ctrl-accent',
  monthly: 'bg-ctrl-warning/20 text-ctrl-warning',
  quarterly: 'bg-purple-500/20 text-purple-400',
};

export const FLOORS = [
  { label: 'B3', value: -3 },
  { label: 'B2', value: -2 },
  { label: 'B1', value: -1 },
  { label: '1F', value: 1 },
  { label: '2F', value: 2 },
  { label: '3F', value: 3 },
  { label: '4F', value: 4 },
  { label: '5F', value: 5 },
  { label: '6F', value: 6 },
  { label: '7F', value: 7 },
  { label: '8F', value: 8 },
  { label: '9F', value: 9 },
  { label: '10F', value: 10 },
  { label: '11F', value: 11 },
  { label: '12F', value: 12 },
  { label: '13F', value: 13 },
  { label: '14F', value: 14 },
  { label: '15F', value: 15 },
  { label: '16F', value: 16 },
  { label: '17F', value: 17 },
  { label: '18F', value: 18 },
  { label: '19F', value: 19 },
  { label: '20F', value: 20 },
];

export const MAINTENANCE_STAFF = [
  '张建国', '李伟强', '王海涛', '赵志明', '陈文华', '刘大勇',
];

export const FLOOR_LABEL = (f: number): string => {
  if (f < 0) return `B${Math.abs(f)}`;
  return `${f}F`;
};
