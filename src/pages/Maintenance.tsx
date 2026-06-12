import React, { useState, useMemo } from 'react';
import {
  Calendar, Wrench, Users, Clock, CheckCircle2, ChevronLeft, ChevronRight,
  List, BarChart3, AlertCircle, FileCheck, Plus, Check, X, Star
} from 'lucide-react';
import { WindowFrame } from '@/components/layout/Layout';
import { useAppStore } from '@/store/useAppStore';
import { useAlertStore } from '@/store/useAlertStore';
import { useDeviceStore } from '@/store/useDeviceStore';
import { KpiCard, Modal } from '@/components/common/UIComponents';
import { MAINTENANCE_TYPE_LABEL, MAINTENANCE_TYPE_COLOR, MAINTENANCE_STAFF, DEVICE_TYPE_LABEL } from '@/utils/constants';
import { formatDate, formatDateTime, timeAgo } from '@/utils/formatters';
import type { MaintenanceTask, MaintenanceType } from '@/types';

export const MaintenancePage: React.FC = () => {
  const maintenance = useAppStore((s) => s.maintenance);
  const completeTask = useAppStore((s) => s.completeTask);
  const workOrders = useAlertStore((s) => s.workOrders);
  const devices = useDeviceStore((s) => s.devices);

  const [view, setView] = useState<'calendar' | 'list' | 'stats'>('calendar');
  const [cursor, setCursor] = useState(new Date());
  const [selectedTask, setSelectedTask] = useState<MaintenanceTask | null>(null);
  const [completedItems, setCompletedItems] = useState<string[]>([]);
  const [remark, setRemark] = useState('');

  const today = new Date();
  const year = cursor.getFullYear();
  const month = cursor.getMonth();

  const monthTasks = useMemo(
    () => maintenance.filter((t) => {
      const d = new Date(t.scheduledDate);
      return d.getFullYear() === year && d.getMonth() === month;
    }),
    [maintenance, year, month],
  );

  const todayTasks = useMemo(
    () => maintenance.filter((t) => formatDate(t.scheduledDate) === formatDate(today.toISOString())),
    [maintenance, today],
  );

  const pendingTasks = useMemo(
    () => maintenance.filter((t) => t.status === 'pending').sort((a, b) => +new Date(a.scheduledDate) - +new Date(b.scheduledDate)).slice(0, 50),
    [maintenance],
  );

  const completedThisMonth = monthTasks.filter((t) => t.status === 'completed').length;
  const completionRate = monthTasks.length ? Math.round((completedThisMonth / monthTasks.length) * 100) : 0;

  // 故障统计
  const faultByDevice = useMemo(() => {
    const map: Record<string, { count: number; name: string; type: string }> = {};
    devices.forEach((d) => {
      if (d.faultCount > 0) {
        map[d.id] = { count: Math.round(d.faultCount * 10) / 10, name: d.name, type: d.type };
      }
    });
    return Object.values(map).sort((a, b) => b.count - a.count).slice(0, 10);
  }, [devices]);

  const staffWorkload = useMemo(() => {
    const map: Record<string, { total: number; done: number }> = {};
    MAINTENANCE_STAFF.forEach((s) => (map[s] = { total: 0, done: 0 }));
    monthTasks.forEach((t) => {
      if (map[t.assignee]) {
        map[t.assignee].total++;
        if (t.status === 'completed') map[t.assignee].done++;
      }
    });
    return Object.entries(map).map(([name, v]) => ({ name, ...v }));
  }, [monthTasks]);

  const faultByType = useMemo(() => {
    const map: Record<string, number> = {};
    devices.forEach((d) => (map[d.type] = (map[d.type] || 0) + Math.round(d.faultCount * 10) / 10));
    return Object.entries(map).map(([type, count]) => ({ type, count }));
  }, [devices]);

  const maxFault = Math.max(...faultByDevice.map((d) => d.count), 1);
  const maxTypeFault = Math.max(...faultByType.map((d) => d.count), 1);

  const weekStart = new Date(year, month, 1);
  while (weekStart.getDay() !== 1) weekStart.setDate(weekStart.getDate() - 1);
  const days = Array.from({ length: 42 }, (_, i) => new Date(weekStart.getTime() + i * 86400000));
  const weekdays = ['一', '二', '三', '四', '五', '六', '日'];

  const getTasksForDay = (d: Date): MaintenanceTask[] =>
    monthTasks.filter((t) => formatDate(t.scheduledDate) === formatDate(d.toISOString()));

  const handleOpenTask = (t: MaintenanceTask) => {
    setSelectedTask(t);
    setCompletedItems(t.completedItems || []);
    setRemark(t.remark || '');
  };

  const toggleItem = (item: string) => {
    setCompletedItems((prev) =>
      prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item],
    );
  };

  const submitComplete = () => {
    if (!selectedTask) return;
    completeTask(selectedTask.id, completedItems, remark);
    setSelectedTask(null);
  };

  const changeMonth = (delta: number) => {
    const d = new Date(year, month + delta, 1);
    setCursor(d);
  };

  return (
    <WindowFrame
      title="MAINTENANCE 维保计划"
      subtitle={`${year}年${month + 1}月 · 完成率 ${completionRate}%`}
      actions={
        <div className="flex items-center gap-2">
          <div className={`flex rounded overflow-hidden border border-ctrl-border text-xs`}>
            <button onClick={() => setView('calendar')}
              className={`px-3 py-1.5 ${view === 'calendar' ? 'bg-ctrl-accent text-white' : 'text-ctrl-text-dim hover:bg-ctrl-card'}`}>
              <Calendar size={12} className="inline mr-1" />日历
            </button>
            <button onClick={() => setView('list')}
              className={`px-3 py-1.5 ${view === 'list' ? 'bg-ctrl-accent text-white' : 'text-ctrl-text-dim hover:bg-ctrl-card'}`}>
              <List size={12} className="inline mr-1" />任务列表
            </button>
            <button onClick={() => setView('stats')}
              className={`px-3 py-1.5 ${view === 'stats' ? 'bg-ctrl-accent text-white' : 'text-ctrl-text-dim hover:bg-ctrl-card'}`}>
              <BarChart3 size={12} className="inline mr-1" />故障统计
            </button>
          </div>
          <button className="ctrl-btn-primary text-xs flex items-center gap-1"><Plus size={12} />新建计划</button>
        </div>
      }
    >
      <div className="flex h-full min-h-0">
        {/* 主内容区 */}
        <div className="flex-1 min-w-0 flex flex-col">
          {/* KPI */}
          <div className="grid grid-cols-5 gap-3 p-4 border-b border-ctrl-border">
            <KpiCard label="本月计划" value={monthTasks.length} suffix="项" accent="blue" icon={<Calendar size={18} />} />
            <KpiCard label="已完成" value={completedThisMonth} suffix="项" accent="green" icon={<CheckCircle2 size={18} />}
              trend={{ value: completionRate - 70, label: '完成率' }} />
            <KpiCard label="待处理" value={monthTasks.length - completedThisMonth} suffix="项" accent="orange" icon={<Clock size={18} />} />
            <KpiCard label="今日任务" value={todayTasks.length} suffix="项" accent="cyan" icon={<FileCheck size={18} />} />
            <KpiCard label="维修工单" value={workOrders.filter((w) => w.status !== 'completed').length} suffix="单" accent="purple" icon={<Wrench size={18} />} />
          </div>

          <div className="flex-1 min-h-0 overflow-auto p-4">
            {view === 'calendar' && (
              <div className="ctrl-card p-4">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-tech text-lg tracking-wide">{year}年{month + 1}月</h3>
                  <div className="flex items-center gap-2">
                    <button onClick={() => changeMonth(-1)} className="ctrl-btn-ghost p-1.5"><ChevronLeft size={14} /></button>
                    <button onClick={() => setCursor(new Date())} className="ctrl-btn-ghost text-xs">今天</button>
                    <button onClick={() => changeMonth(1)} className="ctrl-btn-ghost p-1.5"><ChevronRight size={14} /></button>
                  </div>
                </div>

                <div className="grid grid-cols-7 gap-1 text-center text-xs text-ctrl-muted mb-2">
                  {weekdays.map((w, i) => (
                    <div key={w} className={`py-2 ${i >= 5 ? 'text-ctrl-warning' : ''}`}>周{w}</div>
                  ))}
                </div>
                <div className="grid grid-cols-7 gap-1">
                  {days.map((d, i) => {
                    const tasks = getTasksForDay(d);
                    const isCur = d.getMonth() !== month;
                    const isToday = formatDate(d.toISOString()) === formatDate(today.toISOString());
                    return (
                      <div key={i}
                        className={`min-h-[110px] rounded border p-1.5 transition-colors ${
                          isCur ? 'bg-ctrl-bg/30 border-ctrl-border/30 opacity-50' :
                          'bg-ctrl-card/40 border-ctrl-border/50 hover:border-ctrl-accent/50'
                        } ${isToday ? 'ring-2 ring-ctrl-accent/50' : ''}`}
                      >
                        <div className={`text-xs mb-1 flex items-center justify-between ${
                          isToday ? 'text-ctrl-accent font-bold' : isCur ? 'text-ctrl-muted' :
                          d.getDay() >= 6 ? 'text-ctrl-warning' : 'text-ctrl-text'
                        }`}>
                          <span>{d.getDate()}</span>
                          {tasks.some((t) => t.status === 'pending') &&
                            <span className="w-1.5 h-1.5 rounded-full bg-ctrl-warning animate-pulse-slow" />}
                        </div>
                        <div className="space-y-0.5">
                          {tasks.slice(0, 3).map((t) => (
                            <button key={t.id}
                              onClick={() => handleOpenTask(t)}
                              className={`w-full text-left text-[10px] px-1.5 py-1 rounded truncate border ${
                                t.status === 'completed'
                                  ? 'bg-ctrl-success/10 border-ctrl-success/30 text-ctrl-success/80 line-through'
                                  : `${MAINTENANCE_TYPE_COLOR[t.type]} border-transparent hover:border-current`
                              }`}
                              title={t.deviceName}>
                              <span className="font-medium">[{MAINTENANCE_TYPE_LABEL[t.type]}]</span> {t.deviceName.slice(0, 6)}
                            </button>
                          ))}
                          {tasks.length > 3 && (
                            <div className="text-[10px] text-ctrl-muted px-1">+{tasks.length - 3} 更多</div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {view === 'list' && (
              <div className="ctrl-card overflow-hidden">
                <div className="px-4 py-3 border-b border-ctrl-border bg-ctrl-bg/30 text-xs uppercase tracking-wider text-ctrl-muted">
                  待办任务清单 · 按计划时间升序
                </div>
                <div className="divide-y divide-ctrl-border/40">
                  {pendingTasks.map((t) => (
                    <div key={t.id} onClick={() => handleOpenTask(t)}
                      className="p-4 flex items-center gap-4 hover:bg-ctrl-accent/5 cursor-pointer transition-colors">
                      <button onClick={(e) => { e.stopPropagation(); completeTask(t.id, t.checklist, '快速标记完成'); }}
                        className="w-6 h-6 rounded border-2 border-ctrl-border hover:border-ctrl-success text-transparent hover:text-ctrl-success flex items-center justify-center transition-all">
                        <Check size={14} />
                      </button>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className={`ctrl-badge ${MAINTENANCE_TYPE_COLOR[t.type]}`}>{MAINTENANCE_TYPE_LABEL[t.type]}</span>
                          <span className="text-sm font-medium text-ctrl-text truncate">{t.deviceName}</span>
                        </div>
                        <div className="text-xs text-ctrl-muted flex items-center gap-3">
                          <span className="flex items-center gap-0.5"><Calendar size={10} />{formatDate(t.scheduledDate)}</span>
                          <span className="flex items-center gap-0.5"><Users size={10} />{t.assignee}</span>
                          <span className="flex items-center gap-0.5"><List size={10} />{t.checklist.length}项步骤</span>
                        </div>
                      </div>
                      <div className={`text-xs font-mono ${
                        new Date(t.scheduledDate).getTime() < today.getTime() ? 'text-ctrl-danger' : 'text-ctrl-text-dim'
                      }`}>
                        {timeAgo(t.scheduledDate)}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {view === 'stats' && (
              <div className="grid grid-cols-2 gap-4">
                {/* 故障设备排名 */}
                <div className="ctrl-card p-4">
                  <h4 className="font-tech text-sm tracking-wide mb-4 flex items-center gap-2">
                    <AlertCircle size={16} className="text-ctrl-danger" /> 故障次数 Top 10 设备
                  </h4>
                  <div className="space-y-2.5">
                    {faultByDevice.map((d, i) => (
                      <div key={d.name} className="flex items-center gap-3">
                        <span className={`w-6 h-6 rounded flex items-center justify-center text-xs font-mono ${
                          i === 0 ? 'bg-yellow-500/20 text-yellow-400' :
                          i === 1 ? 'bg-slate-400/20 text-slate-300' :
                          i === 2 ? 'bg-orange-600/20 text-orange-400' : 'bg-ctrl-muted/20 text-ctrl-muted'
                        }`}>
                          {i < 3 && <Star size={11} />}{i >= 3 && i + 1}
                        </span>
                        <div className="flex-1 min-w-0">
                          <div className="flex justify-between text-xs mb-1">
                            <span className="text-ctrl-text truncate">{d.name}</span>
                            <span className="text-ctrl-warning font-mono ml-2">{d.count.toFixed(1)} 次</span>
                          </div>
                          <div className="h-2 bg-ctrl-bg rounded overflow-hidden">
                            <div className="h-full bg-gradient-to-r from-ctrl-warning to-ctrl-danger rounded transition-all"
                              style={{ width: `${(d.count / maxFault) * 100}%` }} />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* 按类型故障 */}
                <div className="ctrl-card p-4">
                  <h4 className="font-tech text-sm tracking-wide mb-4 flex items-center gap-2">
                    <BarChart3 size={16} className="text-ctrl-accent" /> 设备类型故障分布
                  </h4>
                  <div className="space-y-5 mt-6">
                    {faultByType.map((f) => (
                      <div key={f.type} className="flex items-end gap-4">
                        <div className="w-16 shrink-0 text-center">
                          <div className={`h-24 relative w-14 mx-auto rounded-t bg-ctrl-bg/60 overflow-hidden border border-ctrl-border`}>
                            <div className={`absolute bottom-0 left-0 right-0 rounded-t transition-all ${
                              f.type === 'ac' ? 'bg-gradient-to-t from-blue-600 to-blue-400' :
                              f.type === 'elevator' ? 'bg-gradient-to-t from-emerald-600 to-emerald-400' :
                              f.type === 'lighting' ? 'bg-gradient-to-t from-amber-600 to-amber-400' :
                              'bg-gradient-to-t from-cyan-600 to-cyan-400'
                            }`} style={{ height: `${(f.count / maxTypeFault) * 100}%` }}>
                              <span className="block text-[10px] text-white pt-1 text-center font-mono font-bold">
                                {f.count.toFixed(0)}
                              </span>
                            </div>
                          </div>
                          <div className="text-xs text-ctrl-muted mt-1">{DEVICE_TYPE_LABEL[f.type as keyof typeof DEVICE_TYPE_LABEL]}</div>
                        </div>
                      </div>
                    ))}
                    <div className="flex justify-around items-start">
                      {/* empty spacer to help vertical bars stand with space */}
                    </div>
                  </div>
                </div>

                {/* 人员工作量 */}
                <div className="ctrl-card p-4 col-span-2">
                  <h4 className="font-tech text-sm tracking-wide mb-4 flex items-center gap-2">
                    <Users size={16} className="text-ctrl-success" /> 本月人员工作负荷
                  </h4>
                  <div className="grid grid-cols-6 gap-3">
                    {staffWorkload.map((s) => {
                      const rate = s.total ? Math.round((s.done / s.total) * 100) : 0;
                      return (
                        <div key={s.name} className="ctrl-card p-3 relative overflow-hidden corner-decoration">
                          <div className="text-xs text-ctrl-muted mb-1">{s.name}</div>
                          <div className="font-tech text-2xl text-ctrl-text mb-2 tabular-nums">
                            {s.done}<span className="text-xs text-ctrl-muted">/{s.total}</span>
                          </div>
                          <div className="h-1.5 bg-ctrl-bg rounded overflow-hidden">
                            <div className={`h-full rounded ${
                              rate >= 90 ? 'bg-ctrl-success' : rate >= 70 ? 'bg-ctrl-accent' : 'bg-ctrl-warning'
                            }`} style={{ width: `${rate}%` }} />
                          </div>
                          <div className="text-[10px] text-ctrl-muted mt-1 text-right">完成率 {rate}%</div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* 右侧今日任务面板 */}
        <div className="w-80 shrink-0 border-l border-ctrl-border bg-ctrl-bg/40 flex flex-col">
          <div className="px-4 py-3 border-b border-ctrl-border flex items-center justify-between">
            <h3 className="font-tech text-sm tracking-wide text-ctrl-text flex items-center gap-2">
              <Calendar size={14} className="text-ctrl-accent" /> 今日任务
            </h3>
            <span className="text-xs text-ctrl-muted">
              {todayTasks.filter((t) => t.status === 'completed').length}/{todayTasks.length}
            </span>
          </div>
          <div className="flex-1 min-h-0 overflow-y-auto p-3 space-y-2">
            {todayTasks.length === 0 && (
              <div className="text-center py-12 text-ctrl-muted text-xs">
                <CheckCircle2 size={36} className="mx-auto mb-2 opacity-40" />
                <div>今日无维保任务</div>
              </div>
            )}
            {todayTasks.map((t) => (
              <div key={t.id}
                onClick={() => handleOpenTask(t)}
                className={`ctrl-card p-3 cursor-pointer transition-all ${
                  t.status === 'completed' ? 'opacity-70' : 'hover:border-ctrl-accent/40'
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <span className={`ctrl-badge ${MAINTENANCE_TYPE_COLOR[t.type]}`}>{MAINTENANCE_TYPE_LABEL[t.type]}</span>
                  {t.status === 'completed' && <CheckCircle2 size={14} className="text-ctrl-success" />}
                </div>
                <div className={`text-xs font-medium mb-1 ${t.status === 'completed' ? 'line-through text-ctrl-muted' : 'text-ctrl-text'}`}>
                  {t.deviceName}
                </div>
                <div className="text-[11px] text-ctrl-muted flex items-center gap-2">
                  <Users size={9} /> {t.assignee}
                  <span className="mx-0.5">·</span>
                  <Clock size={9} /> {formatDateTime(t.scheduledDate).slice(11, 16)}
                </div>
                <div className="mt-2 text-[10px] text-ctrl-muted">
                  清单进度: {t.completedItems?.length || 0}/{t.checklist.length}
                </div>
                <div className="h-1 bg-ctrl-bg rounded mt-1 overflow-hidden">
                  <div className="h-full bg-ctrl-accent rounded"
                    style={{ width: `${t.checklist.length ? ((t.completedItems?.length || 0) / t.checklist.length) * 100 : 0}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 任务详情 Modal */}
      <Modal
        open={!!selectedTask}
        onClose={() => setSelectedTask(null)}
        title={<div className="flex items-center gap-2"><Wrench size={16} className="text-ctrl-accent" /> 维保任务详情</div>}
        width="max-w-lg"
        footer={
          selectedTask && selectedTask.status === 'pending' ? (
            <>
              <button className="ctrl-btn-ghost" onClick={() => setSelectedTask(null)}>关闭</button>
              <button className="ctrl-btn-success flex items-center gap-1" onClick={submitComplete}>
                <CheckCircle2 size={14} /> 提交完成
              </button>
            </>
          ) : undefined
        }
      >
        {selectedTask && (
          <div className="space-y-4 text-sm">
            <div className="grid grid-cols-2 gap-3">
              <div className="ctrl-card p-3"><div className="text-xs text-ctrl-muted mb-1">设备名称</div><div className="text-ctrl-text">{selectedTask.deviceName}</div></div>
              <div className="ctrl-card p-3"><div className="text-xs text-ctrl-muted mb-1">任务类型</div>
                <span className={`ctrl-badge ${MAINTENANCE_TYPE_COLOR[selectedTask.type]}`}>{MAINTENANCE_TYPE_LABEL[selectedTask.type]}</span>
              </div>
              <div className="ctrl-card p-3"><div className="text-xs text-ctrl-muted mb-1">计划时间</div><div>{formatDateTime(selectedTask.scheduledDate)}</div></div>
              <div className="ctrl-card p-3"><div className="text-xs text-ctrl-muted mb-1">负责人员</div><div className="flex items-center gap-1"><Users size={12} />{selectedTask.assignee}</div></div>
            </div>

            <div>
              <h4 className="text-xs text-ctrl-muted uppercase tracking-wider mb-2">检查清单 ({completedItems.length}/{selectedTask.checklist.length})</h4>
              <div className="ctrl-card p-3 space-y-2">
                {selectedTask.checklist.map((item, i) => {
                  const checked = completedItems.includes(item);
                  return (
                    <label key={i} className={`flex items-center gap-2 cursor-pointer p-2 rounded transition-colors ${
                      checked ? 'bg-ctrl-success/10 text-ctrl-success' : 'bg-ctrl-bg/40 hover:bg-ctrl-accent/10'
                    }`}>
                      <div onClick={() => selectedTask.status === 'pending' && toggleItem(item)}
                        className={`w-5 h-5 rounded border-2 flex items-center justify-center transition-all ${
                          checked ? 'bg-ctrl-success border-ctrl-success text-white' : 'border-ctrl-border'
                        }`}>
                        {checked && <Check size={12} />}
                      </div>
                      <span className={`text-xs ${checked ? 'line-through' : 'text-ctrl-text'}`}>{item}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            {selectedTask.status === 'completed' && selectedTask.remark && (
              <div>
                <h4 className="text-xs text-ctrl-muted uppercase tracking-wider mb-2">完成备注</h4>
                <div className="ctrl-card p-3 text-xs text-ctrl-text">{selectedTask.remark}</div>
              </div>
            )}
            {selectedTask.status === 'pending' && (
              <div>
                <h4 className="text-xs text-ctrl-muted uppercase tracking-wider mb-2">备注说明</h4>
                <textarea rows={2} className="ctrl-input w-full resize-none" placeholder="填写保养情况、遗留问题..."
                  value={remark} onChange={(e) => setRemark(e.target.value)} />
              </div>
            )}
          </div>
        )}
      </Modal>
    </WindowFrame>
  );
};
