import React, { useState, useMemo } from 'react';
import {
  Thermometer, Droplets, Wind, Lightbulb, Settings, Search, CheckCircle,
  ChevronUp, ChevronDown, Clock, Calendar, AlertCircle
} from 'lucide-react';
import { WindowFrame } from '@/components/layout/Layout';
import { useUIStore, useDeviceStore } from '@/store/useDeviceStore';
import { FLOORS, FLOOR_LABEL, DEVICE_TYPE_LABEL, DEVICE_STATUS_DOT } from '@/utils/constants';
import { formatDateTime } from '@/utils/formatters';
import type { Device, DeviceType } from '@/types';
import { StatusBadge, Modal } from '@/components/common/UIComponents';

const DEVICE_ICONS: Record<DeviceType, React.ReactNode> = {
  ac: <Wind size={16} />,
  elevator: <ChevronUp size={16} />,
  lighting: <Lightbulb size={16} />,
  pump: <Droplets size={16} />,
};

const ROOM_TEMPLATES: Record<string, { x: number; y: number; w: number; h: number; label: string; color: string }[]> = {
  default: [
    { x: 2, y: 2, w: 28, h: 40, label: '大堂/接待', color: '#1e3a8a' },
    { x: 32, y: 2, w: 32, h: 28, label: '办公区A', color: '#0c4a6e' },
    { x: 66, y: 2, w: 32, h: 28, label: '办公区B', color: '#0c4a6e' },
    { x: 32, y: 32, w: 18, h: 20, label: '会议室1', color: '#164e63' },
    { x: 52, y: 32, w: 18, h: 20, label: '会议室2', color: '#164e63' },
    { x: 72, y: 32, w: 26, h: 20, label: '休闲区', color: '#134e4a' },
    { x: 2, y: 44, w: 14, h: 22, label: '设备间', color: '#3f3f46' },
    { x: 18, y: 44, w: 14, h: 22, label: '卫生间', color: '#3f3f46' },
    { x: 34, y: 54, w: 28, h: 28, label: '开放办公区', color: '#0c4a6e' },
    { x: 64, y: 54, w: 18, h: 28, label: '机房', color: '#3f3f46' },
    { x: 84, y: 54, w: 14, h: 28, label: '仓储', color: '#3f3f46' },
    { x: 2, y: 68, w: 14, h: 30, label: '茶水间', color: '#134e4a' },
    { x: 18, y: 68, w: 14, h: 30, label: '楼梯间', color: '#3f3f46' },
  ],
};

export const FloorPlanPage: React.FC = () => {
  const selectedFloor = useUIStore((s) => s.selectedFloor);
  const setSelectedFloor = useUIStore((s) => s.setSelectedFloor);
  const devices = useDeviceStore((s) => s.devices);
  const [typeFilter, setTypeFilter] = useState<DeviceType | 'all'>('all');
  const [selectedDevice, setSelectedDevice] = useState<Device | null>(null);
  const [searchText, setSearchText] = useState('');

  const floorDevices = useMemo(() => {
    return devices.filter((d) => {
      if (d.floor !== selectedFloor) return false;
      if (typeFilter !== 'all' && d.type !== typeFilter) return false;
      if (searchText && !d.name.includes(searchText) && !d.code.includes(searchText)) return false;
      return true;
    });
  }, [devices, selectedFloor, typeFilter, searchText]);

  const stats = useMemo(() => {
    const fd = devices.filter((d) => d.floor === selectedFloor);
    return {
      total: fd.length,
      normal: fd.filter((d) => d.status === 'normal').length,
      warning: fd.filter((d) => d.status === 'warning').length,
      fault: fd.filter((d) => d.status === 'fault').length,
      offline: fd.filter((d) => d.status === 'offline').length,
    };
  }, [devices, selectedFloor]);

  const templates = ROOM_TEMPLATES.default;

  return (
    <WindowFrame
      title="FLOOR PLAN 楼层平面"
      subtitle={`当前楼层: ${FLOOR_LABEL(selectedFloor)}`}
      actions={
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-ctrl-muted" />
            <input
              placeholder="搜索设备名称/编号..."
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              className="ctrl-input pl-8 w-48"
            />
          </div>
          <div className="flex rounded overflow-hidden border border-ctrl-border">
            {(['all', 'ac', 'elevator', 'lighting', 'pump'] as const).map((t) => (
              <button
                key={t}
                onClick={() => setTypeFilter(t)}
                className={`px-3 py-1.5 text-xs transition-colors ${
                  typeFilter === t ? 'bg-ctrl-accent text-white' : 'bg-ctrl-bg text-ctrl-text-dim hover:bg-ctrl-card'
                }`}
              >
                {t === 'all' ? '全部' : DEVICE_TYPE_LABEL[t]}
              </button>
            ))}
          </div>
        </div>
      }
    >
      <div className="flex h-full min-h-0">
        {/* 楼层导航 */}
        <div className="w-20 shrink-0 border-r border-ctrl-border bg-ctrl-bg/40 flex flex-col overflow-y-auto py-2">
          {[...FLOORS].reverse().map((f) => {
            const hasFault = devices.some((d) => d.floor === f.value && d.status === 'fault');
            const hasWarning = devices.some((d) => d.floor === f.value && d.status === 'warning');
            return (
              <button
                key={f.value}
                onClick={() => setSelectedFloor(f.value)}
                className={`group px-2 py-2 mx-1 my-0.5 rounded flex flex-col items-center gap-0.5 text-xs transition-all ${
                  selectedFloor === f.value
                    ? 'bg-ctrl-accent text-white shadow-glow-blue'
                    : 'text-ctrl-text-dim hover:bg-ctrl-card hover:text-ctrl-text'
                }`}
              >
                <span className="font-tech text-sm tracking-wide">{f.label}</span>
                <div className="flex gap-0.5">
                  {hasFault && <span className="w-1.5 h-1.5 rounded-full bg-ctrl-danger animate-blink" />}
                  {hasWarning && !hasFault && <span className="w-1.5 h-1.5 rounded-full bg-ctrl-warning animate-pulse-slow" />}
                  {!hasFault && !hasWarning && <span className="w-1.5 h-1.5 rounded-full bg-ctrl-success/70" />}
                </div>
              </button>
            );
          })}
        </div>

        {/* 中间主画布 */}
        <div className="flex-1 min-w-0 flex flex-col">
          {/* 统计条 */}
          <div className="flex items-center gap-5 px-5 py-3 border-b border-ctrl-border bg-ctrl-bg/30 text-sm">
            <div className="flex items-center gap-2"><span className="text-ctrl-text-dim">设备总数</span><span className="font-tech text-base text-ctrl-accent">{stats.total}</span></div>
            <div className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-ctrl-success" /><span className="text-ctrl-text-dim">正常</span><span className="font-mono text-ctrl-success">{stats.normal}</span></div>
            <div className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-ctrl-warning animate-pulse-slow" /><span className="text-ctrl-text-dim">预警</span><span className="font-mono text-ctrl-warning">{stats.warning}</span></div>
            <div className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-ctrl-danger animate-blink" /><span className="text-ctrl-text-dim">故障</span><span className="font-mono text-ctrl-danger">{stats.fault}</span></div>
            <div className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-ctrl-muted" /><span className="text-ctrl-text-dim">离线</span><span className="font-mono text-ctrl-muted">{stats.offline}</span></div>
          </div>

          <div className="flex-1 relative p-4 overflow-hidden">
            <div className="absolute inset-4 ctrl-card overflow-hidden">
              {/* SVG 平面图 */}
              <svg viewBox="0 0 1000 1000" className="w-full h-full" preserveAspectRatio="xMidYMid meet">
                <defs>
                  <pattern id="minigrid" width="25" height="25" patternUnits="userSpaceOnUse">
                    <path d="M 25 0 L 0 0 0 25" fill="none" stroke="#1e293b" strokeWidth="0.5" />
                  </pattern>
                  <linearGradient id="roomFill" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#1e293b" stopOpacity="0.6" />
                    <stop offset="100%" stopColor="#0f172a" stopOpacity="0.6" />
                  </linearGradient>
                </defs>
                <rect width="1000" height="1000" fill="url(#minigrid)" />

                {/* 房间轮廓 */}
                {templates.map((r, i) => (
                  <g key={i}>
                    <rect
                      x={r.x * 10}
                      y={r.y * 10}
                      width={r.w * 10}
                      height={r.h * 10}
                      fill={`${r.color}33`}
                      stroke={r.color}
                      strokeWidth="1.5"
                      rx="4"
                    />
                    <text
                      x={r.x * 10 + (r.w * 10) / 2}
                      y={r.y * 10 + (r.h * 10) / 2}
                      textAnchor="middle"
                      dominantBaseline="middle"
                      fill="#94a3b8"
                      fontSize="13"
                      fontFamily="PingFang SC"
                    >
                      {r.label}
                    </text>
                  </g>
                ))}

                {/* 设备点 */}
                {floorDevices.map((d) => (
                  <g
                    key={d.id}
                    transform={`translate(${d.x * 10}, ${d.y * 10})`}
                    className="cursor-pointer"
                    onClick={() => setSelectedDevice(d)}
                  >
                    <circle r="22" fill="#0f172a" stroke="#334155" strokeWidth="1.5" />
                    <circle r="19" fill={`${
                      d.status === 'normal' ? '#10b981' :
                      d.status === 'warning' ? '#f97316' :
                      d.status === 'fault' ? '#ef4444' : '#64748b'
                    }22`}>
                      {(d.status === 'warning' || d.status === 'fault') && (
                        <animate attributeName="r" values="16;22;16" dur="2s" repeatCount="indefinite" />
                      )}
                    </circle>
                    <g fill={`${
                      d.status === 'normal' ? '#10b981' :
                      d.status === 'warning' ? '#f97316' :
                      d.status === 'fault' ? '#ef4444' : '#64748b'
                    }`}>
                      {d.type === 'ac' && (
                        <path d="M -8,-6 L 8,-6 L 10,-2 L -10,-2 Z M -10,2 L 10,2 L 8,6 L -8,6 Z" />
                      )}
                      {d.type === 'elevator' && (
                        <g>
                          <rect x="-9" y="-9" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.5" />
                          <path d="M 0,-5 L 5,0 L 0,5 M 0,-5 L -5,0 L 0,5" fill="currentColor" />
                        </g>
                      )}
                      {d.type === 'lighting' && (
                        <g>
                          <circle cx="0" cy="-2" r="7" />
                          <path d="M -5,6 L -3,4 M 5,6 L 3,4 M 0,7 L 0,4" stroke="currentColor" strokeWidth="1.5" />
                        </g>
                      )}
                      {d.type === 'pump' && (
                        <g>
                          <circle cx="0" cy="0" r="8" fill="none" stroke="currentColor" strokeWidth="2" />
                          <path d="M -5,5 Q 0,-3 5,5" fill="none" stroke="currentColor" strokeWidth="1.5" />
                        </g>
                      )}
                    </g>
                    <text y="38" textAnchor="middle" fill="#cbd5e1" fontSize="11" fontFamily="JetBrains Mono">
                      {d.code.slice(-8)}
                    </text>
                  </g>
                ))}

                {/* 指北针 */}
                <g transform="translate(940, 60)">
                  <circle r="30" fill="#0f172a" stroke="#334155" strokeWidth="1" />
                  <path d="M 0,-22 L 7,0 L 0,22 L -7,0 Z" fill="#3b82f6" />
                  <text y="-32" textAnchor="middle" fill="#94a3b8" fontSize="12">N</text>
                </g>
              </svg>
            </div>
          </div>
        </div>

        {/* 右侧图例和设备列表 */}
        <div className="w-64 shrink-0 border-l border-ctrl-border bg-ctrl-bg/30 flex flex-col">
          <div className="p-4 border-b border-ctrl-border">
            <h4 className="text-xs uppercase tracking-wider text-ctrl-muted mb-3">状态图例</h4>
            <div className="space-y-2">
              {(Object.keys(DEVICE_STATUS_DOT) as Array<keyof typeof DEVICE_STATUS_DOT>).map((s) => (
                <div key={s} className="flex items-center gap-2 text-xs text-ctrl-text-dim">
                  <span className={`w-3 h-3 rounded-full ${DEVICE_STATUS_DOT[s]}`} />
                  {s === 'normal' && '正常运行'}
                  {s === 'warning' && '预警/异常'}
                  {s === 'fault' && '故障告警'}
                  {s === 'offline' && '离线/失联'}
                </div>
              ))}
            </div>
            <h4 className="text-xs uppercase tracking-wider text-ctrl-muted mt-5 mb-3">设备类型</h4>
            <div className="space-y-2">
              {(Object.keys(DEVICE_ICONS) as DeviceType[]).map((t) => (
                <div key={t} className="flex items-center gap-2 text-xs text-ctrl-text-dim">
                  <span className="text-ctrl-accent w-4 h-4 flex items-center justify-center">{DEVICE_ICONS[t]}</span>
                  {DEVICE_TYPE_LABEL[t]}
                </div>
              ))}
            </div>
          </div>
          <div className="flex-1 min-h-0 overflow-y-auto">
            <div className="px-3 py-2 sticky top-0 bg-ctrl-bg/80 backdrop-blur text-xs uppercase tracking-wider text-ctrl-muted flex items-center justify-between">
              <span>本层设备 ({floorDevices.length})</span>
              <button className="text-[10px] text-ctrl-accent hover:underline">刷新</button>
            </div>
            <div className="p-2 space-y-1.5">
              {floorDevices.slice(0, 30).map((d) => (
                <button
                  key={d.id}
                  onClick={() => setSelectedDevice(d)}
                  className={`w-full text-left p-2 rounded border transition-colors ${
                    selectedDevice?.id === d.id
                      ? 'bg-ctrl-accent/15 border-ctrl-accent/50'
                      : 'bg-ctrl-card/50 border-ctrl-border/50 hover:bg-ctrl-card hover:border-ctrl-border'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className={`w-2 h-2 rounded-full shrink-0 ${DEVICE_STATUS_DOT[d.status]}`} />
                      <span className="text-xs text-ctrl-text truncate">{d.name}</span>
                    </div>
                    <span className="text-[10px] text-ctrl-accent shrink-0 ml-1">{DEVICE_TYPE_LABEL[d.type]}</span>
                  </div>
                  <div className="text-[10px] text-ctrl-muted mt-0.5 font-mono">{d.code}</div>
                </button>
              ))}
              {floorDevices.length === 0 && (
                <div className="text-center py-8 text-xs text-ctrl-muted">该楼层无符合条件的设备</div>
              )}
            </div>
          </div>
        </div>
      </div>

      <Modal
        open={!!selectedDevice}
        onClose={() => setSelectedDevice(null)}
        title={
          <div className="flex items-center gap-3">
            <span className="text-ctrl-accent">{DEVICE_ICONS[selectedDevice?.type || 'ac']}</span>
            <div>
              <div>{selectedDevice?.name}</div>
              <div className="text-xs text-ctrl-muted font-mono">{selectedDevice?.code}</div>
            </div>
            {selectedDevice && <StatusBadge status={selectedDevice.status} />}
          </div>
        }
        width="max-w-lg"
        footer={
          selectedDevice ? (
            <>
              <button className="ctrl-btn-ghost" onClick={() => setSelectedDevice(null)}>关闭</button>
              <button
                className="ctrl-btn-primary"
                onClick={() => {
                  useUIStore.getState().setActiveWindow('devices');
                  setSelectedDevice(null);
                }}
              >
                查看详细档案
              </button>
            </>
          ) : null
        }
      >
        {selectedDevice && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="ctrl-card p-3">
                <div className="text-xs text-ctrl-muted mb-1">所在位置</div>
                <div className="text-ctrl-text">{FLOOR_LABEL(selectedDevice.floor)} · {selectedDevice.zone}</div>
              </div>
              <div className="ctrl-card p-3">
                <div className="text-xs text-ctrl-muted mb-1">设备类型</div>
                <div className="text-ctrl-text">{DEVICE_TYPE_LABEL[selectedDevice.type]}</div>
              </div>
              <div className="ctrl-card p-3">
                <div className="text-xs text-ctrl-muted mb-1 flex items-center gap-1"><Clock size={11} /> 上次巡检</div>
                <div className="text-ctrl-text text-xs font-mono">{formatDateTime(selectedDevice.lastInspection)}</div>
              </div>
              <div className="ctrl-card p-3">
                <div className="text-xs text-ctrl-muted mb-1 flex items-center gap-1"><Calendar size={11} /> 投运日期</div>
                <div className="text-ctrl-text text-xs font-mono">{selectedDevice.installDate.slice(0, 10)}</div>
              </div>
            </div>

            <div>
              <h4 className="text-sm text-ctrl-text font-medium mb-2 flex items-center gap-1.5"><Settings size={14} className="text-ctrl-accent" /> 运行参数</h4>
              <div className="ctrl-card p-3">
                <div className="grid grid-cols-2 gap-x-4 gap-y-2">
                  {Object.entries(selectedDevice.params).map(([k, v]) => (
                    <div key={k} className="flex justify-between items-center border-b border-ctrl-border/40 py-1.5 last:border-0">
                      <span className="text-xs text-ctrl-text-dim">
                        {k === 'temperature' && <span className="flex items-center gap-1"><Thermometer size={11} />温度</span>}
                        {k === 'humidity' && <span className="flex items-center gap-1"><Droplets size={11} />湿度</span>}
                        {k === 'setpoint' && '设定温度'}
                        {k === 'power' && '功率 (kW)'}
                        {k === 'mode' && '运行模式'}
                        {k === 'runtime' && '累计运行 (h)'}
                        {k === 'currentFloor' && '当前楼层'}
                        {k === 'load' && '载重率 (%)'}
                        {k === 'speed' && '运行速度 (m/s)'}
                        {k === 'doorStatus' && '门状态'}
                        {k === 'direction' && '运行方向'}
                        {k === 'brightness' && '亮度 (%)'}
                        {k === 'zone' && '所在分区'}
                        {k === 'scheduled' && '定时控制'}
                        {k === 'pressure' && '压力 (MPa)'}
                        {k === 'flow' && '流量 (m³/h)'}
                        {k === 'rpm' && '转速 (RPM)'}
                        {k === 'current' && '电流 (A)'}
                        {k === 'tankLevel' && '液位 (%)'}
                        {!['temperature', 'humidity', 'setpoint', 'power', 'mode', 'runtime', 'currentFloor', 'load', 'speed', 'doorStatus', 'direction', 'brightness', 'zone', 'scheduled', 'pressure', 'flow', 'rpm', 'current', 'tankLevel'].includes(k) && k}
                      </span>
                      <span className={`text-xs font-mono ${
                        (k === 'temperature' && Number(v) > 30) ? 'text-ctrl-danger' :
                        (k === 'load' && Number(v) > 80) ? 'text-ctrl-warning' :
                        'text-ctrl-text'
                      }`}>
                        {v}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex gap-3 text-xs">
              <div className="flex items-center gap-1.5 text-ctrl-muted"><AlertCircle size={12} />历史故障次数</div>
              <span className="font-mono text-ctrl-warning">{Math.floor(selectedDevice.faultCount)} 次</span>
            </div>
          </div>
        )}
      </Modal>
    </WindowFrame>
  );
};
