export const formatDateTime = (iso: string): string => {
  const d = new Date(iso);
  const pad = (n: number) => n.toString().padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
};

export const formatDate = (iso: string): string => {
  const d = new Date(iso);
  const pad = (n: number) => n.toString().padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

export const formatTime = (iso: string): string => {
  const d = new Date(iso);
  const pad = (n: number) => n.toString().padStart(2, '0');
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

export const formatClock = (d: Date): string => {
  const pad = (n: number) => n.toString().padStart(2, '0');
  return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
};

export const timeAgo = (iso: string): string => {
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return '刚刚';
  if (m < 60) return `${m} 分钟前`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} 小时前`;
  const d = Math.floor(h / 24);
  return `${d} 天前`;
};

export const genId = (prefix = 'id'): string => {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
};

export const randomInRange = (min: number, max: number, decimals = 0): number => {
  const v = Math.random() * (max - min) + min;
  return Number(v.toFixed(decimals));
};

export const pick = <T>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];

export const formatKWh = (n: number): string => {
  if (n >= 10000) return `${(n / 10000).toFixed(2)} 万kWh`;
  return `${n.toFixed(0)} kWh`;
};

export const formatTon = (n: number): string => {
  if (n >= 10000) return `${(n / 10000).toFixed(2)} 万吨`;
  return `${n.toFixed(0)} 吨`;
};

export const formatRMB = (n: number): string => {
  return `¥ ${n.toLocaleString('zh-CN', { maximumFractionDigits: 2 })}`;
};
