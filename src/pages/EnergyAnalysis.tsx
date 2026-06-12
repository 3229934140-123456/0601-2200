import React, { useState, useMemo } from 'react';
import {
  LineChart as LC, Zap, Droplets, TrendingUp, Calendar, Settings2,
  FileText, Download, Plus, Trash2, Power, Moon, Sun, ToggleLeft, ToggleRight,
  Leaf, AlertCircle, CheckCircle2, Clock, BarChart3, Sparkles
} from 'lucide-react';
import { WindowFrame } from '@/components/layout/Layout';
import { useAppStore } from '@/store/useAppStore';
import { KpiCard, Modal } from '@/components/common/UIComponents';
import { DEVICE_TYPE_LABEL } from '@/utils/constants';
import { formatKWh, formatTon, formatRMB } from '@/utils/formatters';
import type { DeviceType, EnergyMode, EnergySchedule } from '@/types';

const ENERGY_MODES: { v: EnergyMode; label: string; color: string; icon: React.ReactNode }[] = [
  { v: 'power_save', label: '节能模式', color: 'bg-emerald-500/80', icon: <Leaf size={14} /> },
  { v: 'reduced', label: '降载运行', color: 'bg-blue-500/80', icon: <Moon size={14} /> },
  { v: 'shutdown', label: '关机休眠', color: 'bg-slate-500/80', icon: <Power size={14} /> },
];

export const EnergyAnalysisPage: React.FC = () => {
  const getTotalElectricity = useAppStore((s) => s.getTotalElectricity);
  const getTotalWater = useAppStore((s) => s.getTotalWater);
  const getRecordsRange = useAppStore((s) => s.getRecordsRange);
  const getDayComparison = useAppStore((s) => s.getDayComparison);
  const schedules = useAppStore((s) => s.energySchedules);
  const toggleSchedule = useAppStore((s) => s.toggleSchedule);
  const addSchedule = useAppStore((s) => s.addSchedule);
  const removeSchedule = useAppStore((s) => s.removeSchedule);
  const updateSchedule = useAppStore((s) => s.updateSchedule);
  const generateMonthlyBriefing = useAppStore((s) => s.generateMonthlyBriefing);

  const [range, setRange] = useState<7 | 14 | 30>(30);
  const [showBriefing, setShowBriefing] = useState(false);
  const [showAddSch, setShowAddSch] = useState(false);
  const [newSch, setNewSch] = useState<Omit<EnergySchedule, 'id'>>({
    name: '',
    startTime: '22:00',
    endTime: '06:00',
    weekdays: [1, 2, 3, 4, 5, 6, 0],
    deviceTypes: ['ac', 'lighting'],
    mode: 'power_save',
    enabled: true,
    savingRate: 0.2,
  });

  const elec = getTotalElectricity(range);
  const water = getTotalWater(range);
  const records = getRecordsRange(range);
  const comparison = getDayComparison();

  const prevRangeElec = useMemo(() => {
    const last = records.slice(0, Math.floor(records.length / 2));
    return last.reduce((a, r) => a + r.electricity.total, 0);
  }, [records]);
  const elecTrend = prevRangeElec ? Math.round((elec.total - prevRangeElec * 2) / (prevRangeElec * 2) * 100) : 0;

  const maxDailyElec = Math.max(...comparison.map((d) => d.elec), 1);
  const maxDailyWater = Math.max(...comparison.map((d) => d.water), 1);

  // 30天趋势线数据
  const trendDays = records.slice(-14);
  const trendMaxE = Math.max(...trendDays.map((r) => r.electricity.total), 1);
  const trendMinE = Math.min(...trendDays.map((r) => r.electricity.total), 1);

  const briefing = useMemo(() => generateMonthlyBriefing(), [generateMonthlyBriefing]);

  // 时段对比
  const periodCompare = [
    { label: '早高峰 8-12', elec: Math.round(elec.total * 0.32), water: Math.round(water.total * 0.28) },
    { label: '午间 12-14', elec: Math.round(elec.total * 0.14), water: Math.round(water.total * 0.22) },
    { label: '下午峰 14-18', elec: Math.round(elec.total * 0.28), water: Math.round(water.total * 0.22) },
    { label: '夜间 18-22', elec: Math.round(elec.total * 0.14), water: Math.round(water.total * 0.18) },
    { label: '深夜 22-08', elec: Math.round(elec.total * 0.12), water: Math.round(water.total * 0.10) },
  ];
  const maxPeriodElec = Math.max(...periodCompare.map((p) => p.elec));

  const totalCost = Math.round(elec.total * 0.85 + water.total * 4.5);
  const estimateSaving = schedules
    .filter((s) => s.enabled)
    .reduce((acc, s) => acc + s.savingRate * elec.total * 0.15, 0);

  const weekdayLabels = ['一', '二', '三', '四', '五', '六', '日'];

  const handleAddSch = () => {
    if (!newSch.name.trim()) return;
    addSchedule(newSch);
    setShowAddSch(false);
    setNewSch({
      name: '', startTime: '22:00', endTime: '06:00',
      weekdays: [1, 2, 3, 4, 5, 6, 0], deviceTypes: ['ac', 'lighting'],
      mode: 'power_save', enabled: true, savingRate: 0.2,
    });
  };

  const toggleWeekday = (d: number) => {
    setNewSch((prev) => ({
      ...prev,
      weekdays: prev.weekdays.includes(d) ? prev.weekdays.filter((x) => x !== d) : [...prev.weekdays, d],
    }));
  };

  const toggleDeviceType = (t: DeviceType) => {
    setNewSch((prev) => ({
      ...prev,
      deviceTypes: prev.deviceTypes.includes(t) ? prev.deviceTypes.filter((x) => x !== t) : [...prev.deviceTypes, t],
    }));
  };

  return (
    <WindowFrame
      title="ENERGY ANALYSIS 能耗分析"
      subtitle={`统计周期: 近 ${range} 天`}
      actions={
        <div className="flex items-center gap-2">
          <div className={`flex rounded overflow-hidden border border-ctrl-border text-xs`}>
            {[7, 14, 30].map((r) => (
              <button key={r} onClick={() => setRange(r as typeof range)}
                className={`px-3 py-1.5 ${range === r ? 'bg-ctrl-accent text-white' : 'text-ctrl-text-dim hover:bg-ctrl-card'}`}>
                {r}天
              </button>
            ))}
          </div>
          <button onClick={() => setShowBriefing(true)} className="ctrl-btn-ghost text-xs flex items-center gap-1">
            <FileText size={12} /> 月度简报
          </button>
          <button className="ctrl-btn-ghost text-xs flex items-center gap-1">
            <Download size={12} /> 导出数据
          </button>
        </div>
      }
    >
      <div className="flex h-full min-h-0">
        {/* 主内容 */}
        <div className="flex-1 min-w-0 flex flex-col">
          {/* KPI */}
          <div className="grid grid-cols-5 gap-3 p-4 border-b border-ctrl-border">
            <KpiCard label="累计用电" value={(elec.total / 10000).toFixed(2)} suffix="万 kWh" accent="blue" icon={<Zap size={18} />}
              trend={{ value: elecTrend, label: '环比' }} />
            <KpiCard label="累计用水" value={(water.total / 100).toFixed(1)} suffix="百吨" accent="cyan" icon={<Droplets size={18} />}
              trend={{ value: -3.2, label: '环比' }} />
            <KpiCard label="能源费用" value={formatRMB(totalCost).slice(2)} suffix="元" accent="purple" icon={<BarChart3 size={18} />} />
            <KpiCard label="预计节能" value={Math.round(estimateSaving)} suffix="kWh" accent="green" icon={<Leaf size={18} />} />
            <KpiCard label="节能策略" value={schedules.filter((s) => s.enabled).length} suffix={`/${schedules.length}`} accent="orange" icon={<Settings2 size={18} />} />
          </div>

          <div className="flex-1 min-h-0 overflow-auto p-4 space-y-4">
            {/* 时段对比 */}
            <div className="ctrl-card p-4">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-tech text-sm tracking-wide flex items-center gap-2">
                  <BarChart3 size={14} className="text-ctrl-accent" /> 分时段能耗分布
                </h3>
                <div className="flex items-center gap-3 text-xs text-ctrl-muted">
                  <span className="flex items-center gap-1"><span className="w-3 h-3 bg-blue-500/70 rounded-sm" />用电</span>
                  <span className="flex items-center gap-1"><span className="w-3 h-3 bg-cyan-500/70 rounded-sm" />用水</span>
                </div>
              </div>
              <div className="flex items-end justify-between gap-4 h-56 px-4">
                {periodCompare.map((p) => (
                  <div key={p.label} className="flex-1 flex flex-col items-center gap-2 h-full">
                    <div className="flex-1 w-full flex items-end justify-center gap-2 relative">
                      <div className="w-1/2 relative group">
                        <div className="absolute -top-6 left-1/2 -translate-x-1/2 text-[10px] font-mono text-blue-400 opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-10">
                          {formatKWh(p.elec)}
                        </div>
                        <div className="w-full rounded-t bg-gradient-to-t from-blue-700 to-blue-400 relative overflow-hidden shadow-glow-blue/50"
                          style={{ height: `${(p.elec / maxPeriodElec) * 100}%` }}>
                          <div className="absolute inset-0 bg-white/10"
                            style={{ clipPath: 'polygon(0 0, 100% 0, 100% 4px, 0 12px)' }} />
                        </div>
                      </div>
                      <div className="w-1/2 relative group">
                        <div className="absolute -top-6 left-1/2 -translate-x-1/2 text-[10px] font-mono text-cyan-400 opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-10">
                          {formatTon(p.water)}
                        </div>
                        <div className="w-full rounded-t bg-gradient-to-t from-cyan-700 to-cyan-400 relative overflow-hidden"
                          style={{ height: `${(p.water / Math.max(...periodCompare.map((x) => x.water))) * 100}%` }}>
                          <div className="absolute inset-0 bg-white/10"
                            style={{ clipPath: 'polygon(0 0, 100% 0, 100% 4px, 0 12px)' }} />
                        </div>
                      </div>
                    </div>
                    <div className="text-[11px] text-ctrl-text-dim text-center">{p.label}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* 趋势折线 + 每日对比 */}
            <div className="grid grid-cols-2 gap-4">
              <div className="ctrl-card p-4">
                <h3 className="font-tech text-sm tracking-wide mb-4 flex items-center gap-2">
                  <TrendingUp size={14} className="text-ctrl-accent" /> 近 14 日用电趋势
                </h3>
                <div className="h-48 relative">
                  <svg viewBox="0 0 400 180" className="w-full h-full" preserveAspectRatio="none">
                    <defs>
                      <linearGradient id="elecArea" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.5" />
                        <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.02" />
                      </linearGradient>
                    </defs>
                    {[0, 0.25, 0.5, 0.75, 1].map((r) => (
                      <line key={r} x1="30" y1={20 + 140 * r} x2="390" y2={20 + 140 * r}
                        stroke="#1e293b" strokeDasharray="2 4" strokeWidth="0.5" />
                    ))}
                    {(() => {
                      const points = trendDays.map((r, i) => {
                        const x = 30 + (i / (trendDays.length - 1)) * 360;
                        const norm = (r.electricity.total - trendMinE) / (trendMaxE - trendMinE || 1);
                        const y = 160 - norm * 140;
                        return { x, y, v: r.electricity.total, d: r.date.slice(5) };
                      });
                      const areaPath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ')
                        + ` L ${points[points.length - 1].x} 160 L ${points[0].x} 160 Z`;
                      const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
                      return (
                        <>
                          <path d={areaPath} fill="url(#elecArea)" />
                          <path d={linePath} fill="none" stroke="#3b82f6" strokeWidth="2" />
                          {points.map((p, i) => (
                            <g key={i}>
                              <circle cx={p.x} cy={p.y} r="3" fill="#0b1120" stroke="#3b82f6" strokeWidth="1.5">
                                <title>{p.d}: {formatKWh(p.v)}</title>
                              </circle>
                              {i === points.length - 1 && (
                                <circle cx={p.x} cy={p.y} r="6" fill="#3b82f6" opacity="0.3" className="animate-pulse-slow" />
                              )}
                            </g>
                          ))}
                          {points.filter((_, i) => i % 3 === 0).map((p, i) => (
                            <text key={`x${i}`} x={p.x} y="178" fill="#64748b" fontSize="9" textAnchor="middle">{p.d}</text>
                          ))}
                        </>
                      );
                    })()}
                  </svg>
                </div>
              </div>

              <div className="ctrl-card p-4">
                <h3 className="font-tech text-sm tracking-wide mb-4 flex items-center gap-2">
                  <Calendar size={14} className="text-ctrl-accent" /> 近 7 日用水用电对比
                </h3>
                <div className="space-y-3">
                  {comparison.slice(-7).reverse().map((d, i) => (
                    <div key={d.label} className="flex items-center gap-3">
                      <span className="w-12 shrink-0 text-xs text-ctrl-muted font-mono">{d.label}</span>
                      <div className="flex-1 space-y-1.5">
                        <div className="flex items-center gap-2">
                          <div className="flex-1 h-2 bg-ctrl-bg rounded overflow-hidden">
                            <div className="h-full bg-gradient-to-r from-blue-600 to-blue-400 rounded relative"
                              style={{ width: `${(d.elec / maxDailyElec) * 100}%` }}>
                              {i === 0 && <div className="absolute right-0 top-0 bottom-0 w-0.5 bg-white animate-pulse-slow" />}
                            </div>
                          </div>
                          <span className="w-20 text-right text-[10px] font-mono text-blue-400">{formatKWh(d.elec)}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="flex-1 h-2 bg-ctrl-bg rounded overflow-hidden">
                            <div className="h-full bg-gradient-to-r from-cyan-600 to-cyan-400 rounded"
                              style={{ width: `${(d.water / maxDailyWater) * 100}%` }} />
                          </div>
                          <span className="w-20 text-right text-[10px] font-mono text-cyan-400">{formatTon(d.water)}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* 用电构成 */}
            <div className="ctrl-card p-4">
              <h3 className="font-tech text-sm tracking-wide mb-4 flex items-center gap-2">
                <Zap size={14} className="text-ctrl-accent" /> 用电构成（峰 / 平 / 谷）
              </h3>
              <div className="grid grid-cols-4 gap-4 items-center">
                <div className="relative col-span-1 aspect-square max-w-[180px] mx-auto">
                  <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
                    {(() => {
                      const total = elec.total || 1;
                      const segs = [
                        { v: elec.peak, c: '#ef4444', label: '峰' },
                        { v: elec.flat, c: '#f97316', label: '平' },
                        { v: elec.valley, c: '#22c55e', label: '谷' },
                      ];
                      let start = 0;
                      return segs.map((s, i) => {
                        const len = (s.v / total) * 251.2;
                        const el = (
                          <circle key={i} cx="50" cy="50" r="40" fill="none" stroke={s.c}
                            strokeWidth="14" strokeDasharray={`${len} 251.2`} strokeDashoffset={-start}
                            className="transition-all" />
                        );
                        start += len;
                        return el;
                      });
                    })()}
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-[10px] text-ctrl-muted">总计 kWh</span>
                    <span className="font-tech text-lg text-ctrl-text">{elec.total.toLocaleString()}</span>
                  </div>
                </div>
                <div className="col-span-3 space-y-3">
                  {[
                    { label: '尖峰时段 (8-11, 18-21)', v: elec.peak, rate: 1.2, c: 'text-rose-400', bg: 'from-rose-700 to-rose-500' },
                    { label: '平段时段 (11-18, 21-23)', v: elec.flat, rate: 0.85, c: 'text-orange-400', bg: 'from-orange-700 to-orange-500' },
                    { label: '低谷时段 (23-次日8)', v: elec.valley, rate: 0.35, c: 'text-emerald-400', bg: 'from-emerald-700 to-emerald-500' },
                  ].map((s) => (
                    <div key={s.label}>
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="text-ctrl-text-dim">{s.label}</span>
                        <span className={`font-mono ${s.c}`}>
                          {formatKWh(s.v)} · ¥{Math.round(s.v * s.rate).toLocaleString()}
                        </span>
                      </div>
                      <div className="h-2.5 bg-ctrl-bg rounded-full overflow-hidden">
                        <div className={`h-full rounded-full bg-gradient-to-r ${s.bg}`}
                          style={{ width: `${((s.v / elec.total) * 100).toFixed(1)}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 右侧节能时段 */}
        <div className="w-96 shrink-0 border-l border-ctrl-border bg-ctrl-bg/40 flex flex-col">
          <div className="px-4 py-3 border-b border-ctrl-border flex items-center justify-between">
            <h3 className="font-tech text-sm tracking-wide text-ctrl-text flex items-center gap-2">
              <Settings2 size={14} className="text-ctrl-accent" /> 节能时段策略
            </h3>
            <button onClick={() => setShowAddSch(true)} className="ctrl-btn-primary text-xs py-1 flex items-center gap-1">
              <Plus size={12} /> 新增
            </button>
          </div>
          <div className="flex-1 min-h-0 overflow-y-auto p-3 space-y-3">
            {schedules.map((s) => (
              <div key={s.id} className={`ctrl-card p-3 transition-all ${s.enabled ? '' : 'opacity-50'}`}>
                <div className="flex items-start justify-between mb-2">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className={`px-1.5 py-0.5 rounded text-[10px] text-white flex items-center gap-0.5 ${
                        ENERGY_MODES.find((m) => m.v === s.mode)?.color
                      }`}>
                        {ENERGY_MODES.find((m) => m.v === s.mode)?.icon}
                        {ENERGY_MODES.find((m) => m.v === s.mode)?.label}
                      </span>
                      <span className="text-xs font-medium text-ctrl-text truncate">{s.name}</span>
                    </div>
                    <div className="text-[11px] text-ctrl-muted flex items-center gap-2">
                      <Clock size={9} />{s.startTime} - {s.endTime}
                      <span className="mx-0.5">·</span>
                      {s.weekdays.length === 7 ? '每天' :
                        s.weekdays.sort().map((d) => weekdayLabels[d - 1] || weekdayLabels[6]).join('、')}
                    </div>
                  </div>
                  <button onClick={() => toggleSchedule(s.id)} className="text-ctrl-muted hover:text-ctrl-accent transition-colors">
                    {s.enabled ? <ToggleRight size={22} className="text-ctrl-accent" /> : <ToggleLeft size={22} />}
                  </button>
                </div>
                <div className="flex flex-wrap gap-1 mb-2">
                  {s.deviceTypes.map((t) => (
                    <span key={t} className="text-[10px] px-1.5 py-0.5 rounded bg-ctrl-accent/10 text-ctrl-accent border border-ctrl-accent/20">
                      {DEVICE_TYPE_LABEL[t]}
                    </span>
                  ))}
                </div>
                <div className="flex items-center justify-between text-[10px] pt-2 border-t border-ctrl-border/50">
                  <span className="text-ctrl-muted">预计节电率</span>
                  <span className="font-mono text-ctrl-success">+{Math.round(s.savingRate * 100)}%</span>
                </div>
                <button
                  onClick={() => removeSchedule(s.id)}
                  className="absolute top-1 right-1 w-5 h-5 rounded text-ctrl-muted/50 hover:text-ctrl-danger hover:bg-ctrl-danger/10 items-center justify-center hidden group-hover:flex"
                >
                  <Trash2 size={10} />
                </button>
              </div>
            ))}
          </div>

          {/* 快速节能建议 */}
          <div className="border-t border-ctrl-border p-3 bg-gradient-to-br from-emerald-500/5 to-transparent">
            <h4 className="text-xs uppercase tracking-wider text-ctrl-success mb-2 flex items-center gap-1">
              <Sparkles size={12} /> AI 节能建议
            </h4>
            <div className="space-y-2 text-xs">
              <div className="flex gap-2 p-2 rounded bg-ctrl-card/60">
                <Sun size={14} className="text-amber-400 shrink-0 mt-0.5" />
                <div className="flex-1">
                  <div className="text-ctrl-text">午间空调调高 2°C</div>
                  <div className="text-[10px] text-ctrl-muted mt-0.5">预计月节电 约 1,820 kWh · ¥1,547</div>
                </div>
              </div>
              <div className="flex gap-2 p-2 rounded bg-ctrl-card/60">
                <Moon size={14} className="text-indigo-400 shrink-0 mt-0.5" />
                <div className="flex-1">
                  <div className="text-ctrl-text">地下层 B1-B3 22:00 后关闭照明</div>
                  <div className="text-[10px] text-ctrl-muted mt-0.5">预计月节电 约 960 kWh · ¥816</div>
                </div>
              </div>
              <div className="flex gap-2 p-2 rounded bg-ctrl-card/60">
                <Leaf size={14} className="text-emerald-400 shrink-0 mt-0.5" />
                <div className="flex-1">
                  <div className="text-ctrl-text">优化电梯群控策略</div>
                  <div className="text-[10px] text-ctrl-muted mt-0.5">预计月节电 约 2,340 kWh · ¥1,989</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 月度简报 Modal */}
      <Modal open={showBriefing} onClose={() => setShowBriefing(false)}
        title={<div className="flex items-center gap-2"><FileText size={16} className="text-ctrl-accent" /> {briefing.period} 楼宇运行简报</div>}
        width="max-w-3xl"
        footer={
          <>
            <button className="ctrl-btn-ghost flex items-center gap-1"><Download size={12} /> 导出 PDF</button>
            <button className="ctrl-btn-primary" onClick={() => setShowBriefing(false)}>关闭</button>
          </>
        }
      >
        <div className="space-y-5">
          <div className="grid grid-cols-4 gap-3">
            <div className="ctrl-card p-3 text-center relative overflow-hidden corner-decoration">
              <div className="text-[11px] text-ctrl-muted mb-1">总用电量</div>
              <div className="font-tech text-2xl text-blue-400">{(briefing.totalElec / 10000).toFixed(2)}</div>
              <div className="text-[10px] text-ctrl-muted">万 kWh</div>
              <div className={`mt-1 text-[11px] ${briefing.elecCompare > 0 ? 'text-rose-400' : 'text-emerald-400'}`}>
                环比 {briefing.elecCompare > 0 ? '↑' : '↓'} {Math.abs(briefing.elecCompare)}%
              </div>
            </div>
            <div className="ctrl-card p-3 text-center relative overflow-hidden corner-decoration">
              <div className="text-[11px] text-ctrl-muted mb-1">总用水量</div>
              <div className="font-tech text-2xl text-cyan-400">{(briefing.totalWater / 100).toFixed(1)}</div>
              <div className="text-[10px] text-ctrl-muted">百吨</div>
              <div className={`mt-1 text-[11px] ${briefing.waterCompare > 0 ? 'text-rose-400' : 'text-emerald-400'}`}>
                环比 {briefing.waterCompare > 0 ? '↑' : '↓'} {Math.abs(briefing.waterCompare)}%
              </div>
            </div>
            <div className="ctrl-card p-3 text-center relative overflow-hidden corner-decoration">
              <div className="text-[11px] text-ctrl-muted mb-1">能源费用</div>
              <div className="font-tech text-2xl text-purple-400">{(briefing.totalCost / 10000).toFixed(2)}</div>
              <div className="text-[10px] text-ctrl-muted">万元</div>
            </div>
            <div className="ctrl-card p-3 text-center relative overflow-hidden corner-decoration">
              <div className="text-[11px] text-ctrl-muted mb-1">维保完成率</div>
              <div className="font-tech text-2xl text-emerald-400">
                {briefing.mtTasks.total ? Math.round(briefing.mtTasks.done / briefing.mtTasks.total * 100) : 0}%
              </div>
              <div className="text-[10px] text-ctrl-muted">{briefing.mtTasks.done}/{briefing.mtTasks.total} 项</div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="ctrl-card p-4">
              <h4 className="text-xs uppercase tracking-wider text-ctrl-accent mb-3 flex items-center gap-1"><Sparkles size={12} /> 本月亮点</h4>
              <ul className="space-y-2 text-sm">
                {briefing.highlights.map((h, i) => (
                  <li key={i} className="flex gap-2 items-start">
                    <CheckCircle2 size={14} className="text-ctrl-success mt-0.5 shrink-0" />
                    <span className="text-ctrl-text-dim">{h}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="ctrl-card p-4">
              <h4 className="text-xs uppercase tracking-wider text-ctrl-warning mb-3 flex items-center gap-1"><AlertCircle size={12} /> 改进建议</h4>
              <ul className="space-y-2 text-sm">
                {briefing.suggestions.map((h, i) => (
                  <li key={i} className="flex gap-2 items-start">
                    <AlertCircle size={14} className="text-ctrl-warning mt-0.5 shrink-0" />
                    <span className="text-ctrl-text-dim">{h}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {briefing.faultTop.length > 0 && (
            <div className="ctrl-card p-4">
              <h4 className="text-xs uppercase tracking-wider text-ctrl-danger mb-3 flex items-center gap-1"><AlertCircle size={12} /> 设备故障频次排行</h4>
              <div className="grid grid-cols-5 gap-2">
                {briefing.faultTop.map((f, i) => (
                  <div key={i} className="text-center p-2 rounded bg-ctrl-bg/60 border border-ctrl-border/50">
                    <div className={`w-7 h-7 mx-auto rounded-full flex items-center justify-center text-xs font-mono mb-1 ${
                      i === 0 ? 'bg-amber-500/20 text-amber-400' :
                      i === 1 ? 'bg-slate-400/20 text-slate-300' :
                      i === 2 ? 'bg-orange-600/20 text-orange-400' :
                      'bg-ctrl-muted/20 text-ctrl-muted'
                    }`}>#{i + 1}</div>
                    <div className="text-[11px] text-ctrl-text truncate" title={f.name}>{f.name.slice(0, 8)}</div>
                    <div className="font-mono text-xs text-ctrl-danger mt-0.5">{f.count} 次</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="text-center text-[11px] text-ctrl-muted pt-2 border-t border-ctrl-border/30">
            本简报由智慧楼宇 CMS 自动生成 · 签发人：物业主管 · {new Date().toLocaleDateString('zh-CN')}
          </div>
        </div>
      </Modal>

      {/* 新增节能策略 Modal */}
      <Modal open={showAddSch} onClose={() => setShowAddSch(false)}
        title={<div className="flex items-center gap-2"><Plus size={16} /> 新增节能时段策略</div>}
        width="max-w-lg"
        footer={
          <>
            <button className="ctrl-btn-ghost" onClick={() => setShowAddSch(false)}>取消</button>
            <button className="ctrl-btn-primary" onClick={handleAddSch}>确认添加</button>
          </>
        }
      >
        <div className="space-y-4 text-sm">
          <div>
            <label className="block text-xs text-ctrl-text-dim mb-1.5">策略名称 *</label>
            <input className="ctrl-input w-full" placeholder="例：国庆节低功耗模式" value={newSch.name}
              onChange={(e) => setNewSch({ ...newSch, name: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-ctrl-text-dim mb-1.5">开始时间</label>
              <input type="time" className="ctrl-input w-full" value={newSch.startTime}
                onChange={(e) => setNewSch({ ...newSch, startTime: e.target.value })} />
            </div>
            <div>
              <label className="block text-xs text-ctrl-text-dim mb-1.5">结束时间</label>
              <input type="time" className="ctrl-input w-full" value={newSch.endTime}
                onChange={(e) => setNewSch({ ...newSch, endTime: e.target.value })} />
            </div>
          </div>
          <div>
            <label className="block text-xs text-ctrl-text-dim mb-1.5">适用星期</label>
            <div className="flex gap-1.5">
              {[1, 2, 3, 4, 5, 6, 0].map((d, i) => (
                <button key={d} onClick={() => toggleWeekday(d)}
                  className={`w-10 h-8 rounded text-xs transition-colors ${
                    newSch.weekdays.includes(d)
                      ? 'bg-ctrl-accent text-white shadow-glow-blue'
                      : 'bg-ctrl-bg/60 text-ctrl-muted border border-ctrl-border hover:border-ctrl-accent'
                  }`}>周{weekdayLabels[i]}</button>
              ))}
            </div>
          </div>
          <div>
            <label className="block text-xs text-ctrl-text-dim mb-1.5">作用设备</label>
            <div className="flex gap-2 flex-wrap">
              {(['ac', 'elevator', 'lighting', 'pump'] as DeviceType[]).map((t) => (
                <button key={t} onClick={() => toggleDeviceType(t)}
                  className={`ctrl-badge border transition-colors ${
                    newSch.deviceTypes.includes(t)
                      ? 'border-ctrl-accent bg-ctrl-accent/15 text-ctrl-accent'
                      : 'border-ctrl-border bg-ctrl-bg/50 text-ctrl-muted hover:border-ctrl-accent/50'
                  }`}>{DEVICE_TYPE_LABEL[t]}</button>
              ))}
            </div>
          </div>
          <div>
            <label className="block text-xs text-ctrl-text-dim mb-1.5">运行模式</label>
            <div className="grid grid-cols-3 gap-2">
              {ENERGY_MODES.map((m) => (
                <button key={m.v} onClick={() => setNewSch({ ...newSch, mode: m.v })}
                  className={`p-2 rounded border text-xs transition-colors flex flex-col items-center gap-1 ${
                    newSch.mode === m.v
                      ? 'border-ctrl-accent bg-ctrl-accent/10 text-ctrl-accent'
                      : 'border-ctrl-border bg-ctrl-bg/50 text-ctrl-muted hover:border-ctrl-accent/50'
                  }`}>
                  {m.icon}<span>{m.label}</span>
                </button>
              ))}
            </div>
          </div>
          <div>
            <div className="flex justify-between mb-1.5">
              <label className="text-xs text-ctrl-text-dim">预计节电率</label>
              <span className="text-xs font-mono text-ctrl-success">+{Math.round(newSch.savingRate * 100)}%</span>
            </div>
            <input type="range" min="0.05" max="0.7" step="0.05" value={newSch.savingRate}
              onChange={(e) => setNewSch({ ...newSch, savingRate: Number(e.target.value) })}
              className="w-full accent-ctrl-accent" />
            <div className="flex justify-between text-[10px] text-ctrl-muted mt-1">
              <span>5%</span><span>70%</span>
            </div>
          </div>
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" className="accent-ctrl-accent" checked={newSch.enabled}
              onChange={(e) => setNewSch({ ...newSch, enabled: e.target.checked })} />
            <span className="text-xs text-ctrl-text">启用后立即生效</span>
          </label>
        </div>
      </Modal>
    </WindowFrame>
  );
};
