import React from 'react';
import type { DeviceStatus, AlertLevel } from '@/types';
import { DEVICE_STATUS_LABEL, DEVICE_STATUS_COLOR, ALERT_LEVEL_LABEL, ALERT_LEVEL_COLOR } from '@/utils/constants';

interface StatusBadgeProps {
  status: DeviceStatus;
  showDot?: boolean;
  size?: 'sm' | 'md';
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, showDot = true, size = 'sm' }) => {
  const colorClass = DEVICE_STATUS_COLOR[status];
  const label = DEVICE_STATUS_LABEL[status];
  const dotColor: Record<DeviceStatus, string> = {
    normal: 'bg-ctrl-success',
    warning: 'bg-ctrl-warning animate-pulse-slow',
    fault: 'bg-ctrl-danger animate-blink',
    offline: 'bg-ctrl-muted',
  };
  return (
    <span className={`ctrl-badge border ${colorClass} ${size === 'sm' ? 'text-[11px]' : 'text-xs'}`}>
      {showDot && <span className={`w-1.5 h-1.5 rounded-full ${dotColor[status]}`} />}
      {label}
    </span>
  );
};

interface AlertLevelBadgeProps {
  level: AlertLevel;
  size?: 'sm' | 'md';
}

export const AlertLevelBadge: React.FC<AlertLevelBadgeProps> = ({ level, size = 'sm' }) => {
  const colorClass = ALERT_LEVEL_COLOR[level];
  const label = ALERT_LEVEL_LABEL[level];
  const icons: Record<AlertLevel, string> = {
    urgent: '🚨',
    important: '⚠️',
    normal: 'ℹ️',
  };
  return (
    <span className={`ctrl-badge border ${colorClass} ${size === 'sm' ? 'text-[11px]' : 'text-xs'}`}>
      <span>{icons[level]}</span>
      {label}
    </span>
  );
};

interface KpiCardProps {
  label: string;
  value: React.ReactNode;
  suffix?: string;
  trend?: { value: number; label: string };
  accent?: 'blue' | 'green' | 'orange' | 'red' | 'cyan' | 'purple';
  icon?: React.ReactNode;
  onClick?: () => void;
}

const accentStyles: Record<string, string> = {
  blue: 'from-blue-500/15 to-transparent border-blue-500/30 text-blue-400',
  green: 'from-emerald-500/15 to-transparent border-emerald-500/30 text-emerald-400',
  orange: 'from-orange-500/15 to-transparent border-orange-500/30 text-orange-400',
  red: 'from-rose-500/15 to-transparent border-rose-500/30 text-rose-400',
  cyan: 'from-cyan-500/15 to-transparent border-cyan-500/30 text-cyan-400',
  purple: 'from-purple-500/15 to-transparent border-purple-500/30 text-purple-400',
};

export const KpiCard: React.FC<KpiCardProps> = ({ label, value, suffix, trend, accent = 'blue', icon, onClick }) => {
  return (
    <div
      onClick={onClick}
      className={`ctrl-card p-4 relative overflow-hidden corner-decoration bg-gradient-to-br ${accentStyles[accent]} ${onClick ? 'cursor-pointer hover:shadow-glow-blue transition-shadow' : ''}`}
    >
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <div className="text-ctrl-text-dim text-xs mb-2 tracking-wide">{label}</div>
          <div className="flex items-baseline gap-1">
            <span className="font-tech text-3xl font-bold text-ctrl-text tracking-tight">{value}</span>
            {suffix && <span className="text-sm text-ctrl-text-dim">{suffix}</span>}
          </div>
          {trend && (
            <div className={`mt-2 text-xs flex items-center gap-1 ${trend.value >= 0 ? 'text-rose-400' : 'text-emerald-400'}`}>
              <span>{trend.value >= 0 ? '▲' : '▼'}</span>
              <span>{Math.abs(trend.value)}% {trend.label}</span>
            </div>
          )}
        </div>
        {icon && <div className="opacity-70 text-2xl">{icon}</div>}
      </div>
    </div>
  );
};

interface DataTableColumn<T> {
  key: string;
  title: string;
  width?: string;
  render?: (row: T, index: number) => React.ReactNode;
}

interface DataTableProps<T> {
  columns: DataTableColumn<T>[];
  data: T[];
  rowKey: (row: T) => string;
  emptyText?: string;
  onRowClick?: (row: T) => void;
  highlightRow?: (row: T) => boolean;
}

export function DataTable<T>({ columns, data, rowKey, emptyText = '暂无数据', onRowClick, highlightRow }: DataTableProps<T>) {
  return (
    <div className="w-full overflow-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="bg-ctrl-bg/60 text-ctrl-text-dim text-xs uppercase tracking-wider">
            {columns.map((c) => (
              <th key={c.key} style={{ width: c.width }} className="text-left px-3 py-2.5 font-medium border-b border-ctrl-border/70">
                {c.title}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.length === 0 ? (
            <tr>
              <td colSpan={columns.length} className="text-center py-12 text-ctrl-muted text-sm">
                {emptyText}
              </td>
            </tr>
          ) : (
            data.map((row, i) => (
              <tr
                key={rowKey(row)}
                onClick={() => onRowClick?.(row)}
                className={`border-b border-ctrl-border/30 transition-colors ${
                  onRowClick ? 'cursor-pointer hover:bg-ctrl-accent/10' : ''
                } ${highlightRow?.(row) ? 'bg-ctrl-warning/10' : ''} ${i % 2 === 1 ? 'bg-ctrl-bg/20' : ''}`}
              >
                {columns.map((c) => (
                  <td key={c.key} className="px-3 py-2.5 text-ctrl-text">
                    {(c.render ? c.render(row, i) : String((row as Record<string, unknown>)[c.key] ?? '')) as React.ReactNode}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

export const Modal: React.FC<{
  open: boolean;
  onClose: () => void;
  title: React.ReactNode;
  children: React.ReactNode;
  width?: string;
  footer?: React.ReactNode;
}> = ({ open, onClose, title, children, width = 'max-w-2xl', footer }) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
      <div
        onClick={(e) => e.stopPropagation()}
        className={`relative w-full ${width} ctrl-card animate-slide-down shadow-2xl overflow-hidden`}
      >
        <div className="absolute inset-0 pointer-events-none scanline opacity-30" />
        <div className="flex items-center justify-between px-5 py-3 border-b border-ctrl-border bg-ctrl-bg/50">
          <div className="font-tech text-lg text-ctrl-text tracking-wide">{title}</div>
          <button onClick={onClose} className="text-ctrl-muted hover:text-ctrl-danger transition-colors text-xl leading-none">
            ×
          </button>
        </div>
        <div className="p-5 max-h-[70vh] overflow-auto">{children}</div>
        {footer && <div className="px-5 py-3 border-t border-ctrl-border bg-ctrl-bg/30 flex justify-end gap-2">{footer}</div>}
      </div>
    </div>
  );
};

interface TooltipProps {
  content: React.ReactNode;
  children: React.ReactNode;
}

export const Tooltip: React.FC<TooltipProps> = ({ content, children }) => {
  return (
    <div className="relative group inline-block">
      {children}
      <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2 py-1 rounded text-xs bg-black/90 text-white whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50 border border-ctrl-border">
        {content}
      </div>
    </div>
  );
};
