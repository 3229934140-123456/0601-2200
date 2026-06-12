import React, { useEffect, useState } from 'react';
import {
  LayoutDashboard, Building2, ClipboardList, AlertTriangle, Wrench, LineChart,
  Bell, Wifi, User, ChevronDown, LogOut, X
} from 'lucide-react';
import { formatClock } from '@/utils/formatters';
import { useUIStore } from '@/store/useDeviceStore';
import { useAlertStore } from '@/store/useAlertStore';
import type { WindowKey } from '@/types';

interface MenuItem {
  key: WindowKey;
  label: string;
  shortcut: string;
  icon: React.ReactNode;
}

const MENU: MenuItem[] = [
  { key: 'floor', label: '楼层平面', shortcut: 'F1', icon: <Building2 size={22} /> },
  { key: 'devices', label: '设备列表', shortcut: 'F2', icon: <ClipboardList size={22} /> },
  { key: 'alerts', label: '告警中心', shortcut: 'F3', icon: <AlertTriangle size={22} /> },
  { key: 'maintenance', label: '维保计划', shortcut: 'F4', icon: <Wrench size={22} /> },
  { key: 'energy', label: '能耗分析', shortcut: 'F5', icon: <LineChart size={22} /> },
];

export const Sidebar: React.FC = () => {
  const { activeWindow, setActiveWindow, openWindows } = useUIStore();
  const pendingCount = useAlertStore((s) => s.getPendingCount());

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const idx = parseInt(e.key.replace('F', ''), 10);
      if (idx >= 1 && idx <= 5 && e.key.startsWith('F')) {
        setActiveWindow(MENU[idx - 1].key);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [setActiveWindow]);

  return (
    <aside className="w-[72px] shrink-0 bg-ctrl-panel border-r border-ctrl-border flex flex-col items-center py-4 gap-2 relative">
      <div className="w-11 h-11 rounded-lg bg-gradient-to-br from-ctrl-accent to-blue-700 flex items-center justify-center shadow-glow-blue mb-4">
        <LayoutDashboard size={22} className="text-white" />
      </div>

      {MENU.map((item) => {
        const active = activeWindow === item.key;
        const opened = openWindows.includes(item.key);
        const withBadge = item.key === 'alerts' && pendingCount > 0;
        return (
          <button
            key={item.key}
            onClick={() => setActiveWindow(item.key)}
            className={`relative w-14 h-14 rounded-lg flex flex-col items-center justify-center gap-0.5 transition-all group ${
              active
                ? 'bg-ctrl-accent/20 text-ctrl-accent shadow-glow-blue'
                : 'text-ctrl-text-dim hover:bg-ctrl-card hover:text-ctrl-text'
            }`}
          >
            {active && <span className="absolute left-0 top-2 bottom-2 w-0.5 bg-ctrl-accent rounded-r" />}
            <div className="relative">
              {item.icon}
              {withBadge && (
                <span className="absolute -top-2 -right-2 w-4 h-4 rounded-full bg-ctrl-danger text-white text-[10px] flex items-center justify-center animate-pulse-slow shadow-glow-red">
                  {pendingCount > 9 ? '9+' : pendingCount}
                </span>
              )}
            </div>
            <span className="text-[10px] tracking-wide font-medium">{item.label.slice(0, 4)}</span>
            <span className="absolute right-1 top-1 text-[9px] text-ctrl-muted/60 font-mono">{item.shortcut}</span>
            {opened && !active && (
              <span className="absolute left-1 top-1 w-1.5 h-1.5 rounded-full bg-ctrl-success/70" />
            )}
          </button>
        );
      })}

      <div className="flex-1" />
      <div className="w-10 h-px bg-ctrl-border mb-3" />
      <button className="w-10 h-10 rounded-md text-ctrl-text-dim hover:bg-ctrl-card hover:text-ctrl-text flex items-center justify-center relative">
        <Bell size={18} />
        {pendingCount > 0 && (
          <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-ctrl-danger animate-blink" />
        )}
      </button>
    </aside>
  );
};

export const StatusBar: React.FC = () => {
  const [now, setNow] = useState(new Date());
  const pendingCount = useAlertStore((s) => s.getPendingCount());
  const toast = useUIStore((s) => s.activeAlertToast);
  const dismissToast = useUIStore((s) => s.dismissAlertToast);
  const latestAlert = useAlertStore((s) => s.alerts.find((a) => a.id === toast));

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const weekdays = ['日', '一', '二', '三', '四', '五', '六'];

  return (
    <>
      <header className="h-10 shrink-0 bg-ctrl-panel border-b border-ctrl-border flex items-center justify-between px-5 relative z-20">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-ctrl-success animate-pulse-slow shadow-glow-green" />
            <span className="font-tech text-sm tracking-widest text-ctrl-text">
              SMART BUILDING CMS <span className="text-ctrl-accent">v2.4</span>
            </span>
          </div>
          <span className="text-ctrl-border">|</span>
          <span className="text-xs text-ctrl-text-dim">智慧楼宇中控管理系统 · 星河中心大厦</span>
        </div>

        <div className="flex items-center gap-2 font-mono text-ctrl-text">
          <span className="text-xs text-ctrl-text-dim mr-1">
            {now.getFullYear()}-{String(now.getMonth() + 1).padStart(2, '0')}-{String(now.getDate()).padStart(2, '0')}
          </span>
          <span className="text-xs text-ctrl-muted">周{weekdays[now.getDay()]}</span>
          <span className="font-tech text-lg text-ctrl-accent ml-2 tracking-wider tabular-nums">{formatClock(now)}</span>
        </div>

        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1.5 text-xs">
            <Wifi size={14} className="text-ctrl-success" />
            <span className="text-ctrl-text-dim">设备在线 98%</span>
          </div>
          <div className={`flex items-center gap-1.5 text-xs ${pendingCount > 0 ? 'text-ctrl-danger' : 'text-ctrl-text-dim'}`}>
            <AlertTriangle size={14} className={pendingCount > 0 ? 'animate-pulse-slow' : ''} />
            <span>待处理告警 {pendingCount}</span>
          </div>
          <div className="h-5 w-px bg-ctrl-border mx-1" />
          <div className="flex items-center gap-2 cursor-pointer group">
            <div className="w-7 h-7 rounded-full bg-gradient-to-br from-ctrl-accent to-indigo-600 flex items-center justify-center text-white text-xs font-medium">
              李
            </div>
            <div className="flex items-center gap-1">
              <span className="text-sm text-ctrl-text">值班员-李工</span>
              <ChevronDown size={14} className="text-ctrl-muted group-hover:text-ctrl-text" />
            </div>
            <div className="hidden group-hover:flex absolute right-4 top-10 ctrl-card py-2 w-36 flex-col text-sm z-50 animate-slide-down">
              <button className="px-3 py-2 text-left text-ctrl-text-dim hover:bg-ctrl-accent/10 hover:text-ctrl-text flex items-center gap-2">
                <User size={14} /> 个人信息
              </button>
              <button className="px-3 py-2 text-left text-ctrl-text-dim hover:bg-ctrl-accent/10 hover:text-ctrl-text flex items-center gap-2 text-ctrl-danger">
                <LogOut size={14} /> 切换值班
              </button>
            </div>
          </div>
        </div>
      </header>

      {latestAlert && (
        <div className="fixed top-12 right-5 z-50 animate-slide-down animate-shake max-w-md">
          <div className={`ctrl-card border-l-4 ${
            latestAlert.level === 'urgent' ? 'border-l-ctrl-danger shadow-glow-red' :
            latestAlert.level === 'important' ? 'border-l-ctrl-warning shadow-glow-orange' :
            'border-l-ctrl-info'
          } p-4 bg-ctrl-card/95 backdrop-blur`}>
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <span className={`text-xs px-2 py-0.5 rounded font-medium ${
                    latestAlert.level === 'urgent' ? 'bg-ctrl-danger/20 text-ctrl-danger' :
                    latestAlert.level === 'important' ? 'bg-ctrl-warning/20 text-ctrl-warning' :
                    'bg-ctrl-info/20 text-ctrl-info'
                  }`}>
                    {latestAlert.level === 'urgent' ? '🚨 紧急告警' : latestAlert.level === 'important' ? '⚠️ 重要告警' : 'ℹ️ 一般告警'}
                  </span>
                  <span className="text-xs text-ctrl-muted font-mono">{latestAlert.timestamp.slice(11, 19)}</span>
                </div>
                <div className="text-sm font-medium text-ctrl-text">{latestAlert.deviceName}</div>
                <div className="text-xs text-ctrl-text-dim mt-0.5">{latestAlert.description}</div>
              </div>
              <button onClick={dismissToast} className="text-ctrl-muted hover:text-ctrl-text">
                <X size={16} />
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export const WindowFrame: React.FC<{
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
  onClose?: () => void;
}> = ({ title, subtitle, actions, children, onClose }) => {
  return (
    <div className="flex-1 flex flex-col min-h-0 ctrl-card m-3 overflow-hidden relative corner-decoration">
      <div className="absolute inset-0 pointer-events-none grid-bg opacity-40" />
      <div className="relative shrink-0 flex items-center justify-between px-5 py-3 border-b border-ctrl-border bg-ctrl-bg/50">
        <div className="flex items-center gap-3">
          <div className="flex gap-1.5">
            <span className="w-3 h-3 rounded-full bg-rose-500/80" />
            <span className="w-3 h-3 rounded-full bg-amber-400/80" />
            <span className="w-3 h-3 rounded-full bg-emerald-500/80" />
          </div>
          <h2 className="font-tech text-base tracking-wider text-ctrl-text">{title}</h2>
          {subtitle && <span className="text-xs text-ctrl-muted border-l border-ctrl-border pl-3">{subtitle}</span>}
        </div>
        <div className="flex items-center gap-2">
          {actions}
          {onClose && (
            <button onClick={onClose} className="ml-2 w-6 h-6 rounded text-ctrl-muted hover:bg-ctrl-danger/20 hover:text-ctrl-danger flex items-center justify-center">
              <X size={14} />
            </button>
          )}
        </div>
      </div>
      <div className="relative flex-1 min-h-0 overflow-auto">{children}</div>
    </div>
  );
};
