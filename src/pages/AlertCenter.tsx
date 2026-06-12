import React, { useState, useMemo } from 'react';
import {
  AlertTriangle, Thermometer, Droplets, PowerOff, Bell, CheckCircle2,
  Clock, FileText, Filter, Search, Calendar, User, Send, ChevronRight,
  History, CircleDot, PlayCircle, CheckSquare, X, Flame
} from 'lucide-react';
import { WindowFrame } from '@/components/layout/Layout';
import { useAlertStore } from '@/store/useAlertStore';
import { useUIStore } from '@/store/useDeviceStore';
import { DataTable, AlertLevelBadge, KpiCard, Modal } from '@/components/common/UIComponents';
import { FLOOR_LABEL, ALERT_TYPE_LABEL, ALERT_LEVEL_LABEL, ALERT_LEVEL_STRIP, MAINTENANCE_STAFF } from '@/utils/constants';
import { formatDateTime, timeAgo } from '@/utils/formatters';
import type { Alert, AlertLevel, AlertType, AlertStatus, WorkOrder } from '@/types';

const ALERT_ICONS: Record<AlertType, React.ReactNode> = {
  high_temp: <Thermometer size={16} />,
  water_leak: <Droplets size={16} />,
  shutdown: <PowerOff size={16} />,
};

export const AlertCenterPage: React.FC = () => {
  const alerts = useAlertStore((s) => s.alerts);
  const workOrders = useAlertStore((s) => s.workOrders);
  const confirmAlert = useAlertStore((s) => s.confirmAlert);
  const createWorkOrder = useAlertStore((s) => s.createWorkOrder);
  const injectRandomAlert = useAlertStore((s) => s.injectRandomAlert);
  const showAlertToast = useUIStore((s) => s.showAlertToast);

  const [tab, setTab] = useState<'active' | 'history'>('active');
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState<AlertType | 'all'>('all');
  const [filterLevel, setFilterLevel] = useState<AlertLevel | 'all'>('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [selectedAlert, setSelectedAlert] = useState<Alert | null>(null);
  const [showWoForm, setShowWoForm] = useState(false);
  const [woPriority, setWoPriority] = useState<AlertLevel>('important');
  const [woAssignee, setWoAssignee] = useState(MAINTENANCE_STAFF[0]);
  const [woDescription, setWoDescription] = useState('');
  const [selectedOrder, setSelectedOrder] = useState<WorkOrder | null>(null);
  const [completeLog, setCompleteLog] = useState('');
  const [processNote, setProcessNote] = useState('');
  const addProcessLog = useAlertStore((s) => s.addProcessLog);
  const dispatchWorkOrder = useAlertStore((s) => s.dispatchWorkOrder);
  const completeWorkOrder = useAlertStore((s) => s.completeWorkOrder);

  const urgentCount = alerts.filter((a) => a.level === 'urgent' && a.status !== 'resolved').length;
  const pendingCount = alerts.filter((a) => a.status === 'pending').length;
  const todayCount = alerts.filter((a) => new Date(a.timestamp).toDateString() === new Date().toDateString()).length;
  const resolvedRate = alerts.length
    ? Math.round((alerts.filter((a) => a.status === 'resolved').length / alerts.length) * 100)
    : 0;

  const activeAlerts = useMemo(() =>
    alerts.filter((a) => {
      if (a.status === 'resolved') return false;
      if (filterType !== 'all' && a.type !== filterType) return false;
      if (filterLevel !== 'all' && a.level !== filterLevel) return false;
      if (search && !a.deviceName.includes(search) && !a.description.includes(search)) return false;
      return true;
    }),
  [alerts, filterType, filterLevel, search]);

  const historyAlerts = useMemo(() =>
    alerts.filter((a) => {
      if (tab === 'active') return false;
      if (a.status !== 'resolved') return false;
      if (filterType !== 'all' && a.type !== filterType) return false;
      if (filterLevel !== 'all' && a.level !== filterLevel) return false;
      if (dateFrom && new Date(a.timestamp) < new Date(dateFrom)) return false;
      if (dateTo && new Date(a.timestamp) > new Date(dateTo + 'T23:59:59')) return false;
      if (search && !a.deviceName.includes(search) && !a.description.includes(search)) return false;
      return true;
    }),
  [alerts, tab, filterType, filterLevel, dateFrom, dateTo, search]);

  const dispatchAlert = (alert: Alert) => {
    setSelectedAlert(alert);
    setShowWoForm(true);
    setWoPriority(alert.level);
    setWoDescription(`【${ALERT_TYPE_LABEL[alert.type]}】${alert.description}`);
  };

  const handleCreateWorkOrder = () => {
    if (!selectedAlert) return;
    createWorkOrder({
      alertId: selectedAlert.id,
      deviceId: selectedAlert.deviceId,
      title: `${ALERT_TYPE_LABEL[selectedAlert.type]}处置 - ${selectedAlert.deviceName}`,
      priority: woPriority,
      assignee: woAssignee,
      description: woDescription,
    });
    setShowWoForm(false);
    setSelectedAlert(null);
    setWoDescription('');
  };

  const simulateAlert = () => {
    const a = injectRandomAlert();
    if (a) showAlertToast(a.id);
  };

  return (
    <WindowFrame
      title="ALERT CENTER 告警中心"
      subtitle={`未处理 ${pendingCount} · 紧急 ${urgentCount}`}
      actions={
        <div className="flex items-center gap-2">
          <button onClick={simulateAlert} className="ctrl-btn-danger flex items-center gap-1 text-xs">
            <Bell size={12} /> 模拟新告警
          </button>
          <div className={`flex rounded overflow-hidden border border-ctrl-border text-xs`}>
            <button
              onClick={() => setTab('active')}
              className={`px-4 py-1.5 ${tab === 'active' ? 'bg-ctrl-accent text-white' : 'text-ctrl-text-dim hover:bg-ctrl-card'}`}
            >
              <CircleDot size={11} className="inline mr-1" /> 实时告警
            </button>
            <button
              onClick={() => setTab('history')}
              className={`px-4 py-1.5 ${tab === 'history' ? 'bg-ctrl-accent text-white' : 'text-ctrl-text-dim hover:bg-ctrl-card'}`}
            >
              <History size={11} className="inline mr-1" /> 历史记录
            </button>
          </div>
        </div>
      }
    >
      <div className="flex h-full min-h-0">
        {/* 左侧主内容 */}
        <div className="flex-1 min-w-0 flex flex-col">
          {/* KPI */}
          <div className="grid grid-cols-4 gap-3 p-4 border-b border-ctrl-border">
            <KpiCard label="待处理告警" value={pendingCount} suffix="条" accent="red" icon={<AlertTriangle size={18} />} />
            <KpiCard label="紧急告警" value={urgentCount} suffix="条" accent="orange" icon={<Flame size={18} />} />
            <KpiCard label="今日产生" value={todayCount} suffix="条" accent="cyan" icon={<Calendar size={18} />} />
            <KpiCard label="处置率" value={resolvedRate} suffix="%" accent="green" icon={<CheckCircle2 size={18} />} />
          </div>

          {/* 筛选栏 */}
          <div className="px-4 py-3 border-b border-ctrl-border bg-ctrl-bg/30 flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1.5 text-ctrl-muted text-xs"><Filter size={13} />筛选</div>
            <div className="relative">
              <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-ctrl-muted" />
              <input className="ctrl-input pl-8 w-48" placeholder="设备名/描述" value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
            <select className="ctrl-select" value={filterType} onChange={(e) => setFilterType(e.target.value as AlertType | 'all')}>
              <option value="all">全部类型</option>
              {(['high_temp', 'water_leak', 'shutdown'] as AlertType[]).map((t) => (
                <option key={t} value={t}>{ALERT_TYPE_LABEL[t]}</option>
              ))}
            </select>
            <select className="ctrl-select" value={filterLevel} onChange={(e) => setFilterLevel(e.target.value as AlertLevel | 'all')}>
              <option value="all">全部等级</option>
              {(['urgent', 'important', 'normal'] as AlertLevel[]).map((l) => (
                <option key={l} value={l}>{ALERT_LEVEL_LABEL[l]}</option>
              ))}
            </select>
            {tab === 'history' && (
              <>
                <input type="date" className="ctrl-input" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} />
                <span className="text-ctrl-muted">至</span>
                <input type="date" className="ctrl-input" value={dateTo} onChange={(e) => setDateTo(e.target.value)} />
              </>
            )}
          </div>

          {/* 告警列表 */}
          <div className="flex-1 min-h-0 overflow-auto p-4 space-y-3">
            {(tab === 'active' ? activeAlerts : historyAlerts).map((a) => (
              <div
                key={a.id}
                onClick={() => setSelectedAlert(a)}
                className={`ctrl-card overflow-hidden relative cursor-pointer transition-all hover:shadow-glow-blue/40 ${
                  selectedAlert?.id === a.id ? 'ring-2 ring-ctrl-accent/50' : ''
                } ${a.status === 'pending' && a.level === 'urgent' ? 'animate-pulse-slow' : ''}`}
              >
                <div className={`absolute left-0 top-0 bottom-0 w-1 ${ALERT_LEVEL_STRIP[a.level]}`} />
                <div className="p-4 pl-5 flex items-start gap-4">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
                    a.level === 'urgent' ? 'bg-ctrl-danger/20 text-ctrl-danger shadow-glow-red' :
                    a.level === 'important' ? 'bg-ctrl-warning/20 text-ctrl-warning shadow-glow-orange' :
                    'bg-ctrl-info/20 text-ctrl-info'
                  } ${a.status === 'pending' ? 'animate-blink' : ''}`}>
                    {ALERT_ICONS[a.type]}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1.5">
                      <AlertLevelBadge level={a.level} />
                      <span className={`ctrl-badge border text-[11px] ${
                        a.type === 'high_temp' ? 'border-orange-500/40 bg-orange-500/10 text-orange-400' :
                        a.type === 'water_leak' ? 'border-blue-500/40 bg-blue-500/10 text-blue-400' :
                        'border-slate-500/40 bg-slate-500/10 text-slate-400'
                      }`}>
                        {ALERT_TYPE_LABEL[a.type]}
                      </span>
                      <span className={`ctrl-badge border ${
                        a.status === 'pending' ? 'border-rose-500/40 bg-rose-500/10 text-rose-400' :
                        a.status === 'confirmed' ? 'border-amber-500/40 bg-amber-500/10 text-amber-400' :
                        a.status === 'dispatched' ? 'border-blue-500/40 bg-blue-500/10 text-blue-400' :
                        'border-emerald-500/40 bg-emerald-500/10 text-emerald-400'
                      }`}>
                        {a.status === 'pending' ? '待确认' : a.status === 'confirmed' ? '已确认' :
                         a.status === 'dispatched' ? '已派单' : '已解决'}
                      </span>
                      {a.status === 'pending' && <span className="w-1.5 h-1.5 rounded-full bg-ctrl-danger animate-blink" />}
                    </div>
                    <div className="text-sm font-medium text-ctrl-text mb-1">{a.deviceName}</div>
                    <div className="text-xs text-ctrl-text-dim mb-2">{a.description}</div>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-ctrl-muted">
                      <span className="flex items-center gap-1"><Clock size={10} />{timeAgo(a.timestamp)}</span>
                      <span>FLOOR {FLOOR_LABEL(a.floor)}</span>
                      {a.value !== undefined && a.threshold !== undefined && (
                        <span className="font-mono">当前值 {a.value} / 阈值 {a.threshold}</span>
                      )}
                      {a.workOrderId && (
                        <span className="text-ctrl-accent flex items-center gap-1"><FileText size={10} />工单 {a.workOrderId}</span>
                      )}
                      {a.handler && <span className="flex items-center gap-1"><User size={10} />{a.handler}</span>}
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1.5 shrink-0">
                    {a.status === 'pending' && (
                      <>
                        <button onClick={(e) => { e.stopPropagation(); confirmAlert(a.id); }}
                          className="ctrl-btn-primary text-xs py-1 flex items-center gap-1"><CheckCircle2 size={12} /> 确认</button>
                        <button onClick={(e) => { e.stopPropagation(); dispatchAlert(a); }}
                          className="ctrl-btn-warning text-xs py-1 flex items-center gap-1"><Send size={12} /> 派单</button>
                      </>
                    )}
                    {a.status === 'confirmed' && (
                      <button onClick={(e) => { e.stopPropagation(); dispatchAlert(a); }}
                        className="ctrl-btn-warning text-xs py-1 flex items-center gap-1"><Send size={12} /> 派单处理</button>
                    )}
                    {a.status === 'dispatched' && a.workOrderId && (
                      <button onClick={(e) => { e.stopPropagation(); setSelectedOrder(workOrders.find(w => w.id === a.workOrderId) || null); }}
                        className="ctrl-btn-ghost text-xs py-1 flex items-center gap-1"><FileText size={12} /> 查看工单</button>
                    )}
                    {a.status === 'resolved' && (
                      <span className="text-xs text-ctrl-success flex items-center gap-1"><CheckSquare size={12} /> 已关闭</span>
                    )}
                    <ChevronRight size={14} className="text-ctrl-muted mt-2" />
                  </div>
                </div>
              </div>
            ))}
            {(tab === 'active' ? activeAlerts.length : historyAlerts.length) === 0 && (
              <div className="text-center py-16 text-ctrl-muted">
                <Bell size={40} className="mx-auto mb-3 opacity-40" />
                <div className="text-sm">{tab === 'active' ? '当前无未处理告警，系统运行良好 🎉' : '暂无匹配的历史告警记录'}</div>
              </div>
            )}
          </div>
        </div>

        {/* 右侧工单面板 */}
        <div className="w-80 shrink-0 border-l border-ctrl-border bg-ctrl-bg/40 flex flex-col">
          <div className="px-4 py-3 border-b border-ctrl-border flex items-center justify-between">
            <h3 className="font-tech text-sm tracking-wide text-ctrl-text flex items-center gap-2">
              <FileText size={14} className="text-ctrl-accent" /> 维修工单
            </h3>
            <span className="text-xs text-ctrl-muted">共 {workOrders.length} 条</span>
          </div>
          <div className="flex-1 min-h-0 overflow-y-auto p-3 space-y-2">
            {workOrders.slice(0, 25).map((w) => (
              <div
                key={w.id}
                onClick={() => setSelectedOrder(w)}
                className={`ctrl-card p-3 cursor-pointer transition-all ${
                  selectedOrder?.id === w.id ? 'ring-2 ring-ctrl-accent/60' : 'hover:border-ctrl-accent/40'
                }`}
              >
                <div className="flex items-start justify-between mb-1.5">
                  <span className="font-mono text-[11px] text-ctrl-accent">{w.id}</span>
                  <AlertLevelBadge level={w.priority} size="sm" />
                </div>
                <div className="text-xs font-medium text-ctrl-text mb-1 truncate">{w.title}</div>
                <div className="flex items-center justify-between text-[11px] text-ctrl-muted">
                  <span className="flex items-center gap-0.5"><User size={9} /> {w.assignee}</span>
                  <span className={`ctrl-badge border ${
                    w.status === 'completed' ? 'border-emerald-500/30 text-emerald-400' :
                    w.status === 'processing' ? 'border-blue-500/30 text-blue-400' :
                    'border-amber-500/30 text-amber-400'
                  }`}>
                    {w.status === 'completed' ? '已完成' : w.status === 'processing' ? '处理中' : '待处理'}
                  </span>
                </div>
                <div className="text-[10px] text-ctrl-muted mt-1 font-mono">{w.createdAt.slice(0, 16).replace('T', ' ')}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 派单表单 */}
      <Modal
        open={showWoForm}
        onClose={() => setShowWoForm(false)}
        title={<div className="flex items-center gap-2"><Send size={16} /> 生成维修工单</div>}
        footer={
          <>
            <button className="ctrl-btn-ghost" onClick={() => setShowWoForm(false)}>取消</button>
            <button className="ctrl-btn-primary" onClick={handleCreateWorkOrder}>创建并派单</button>
          </>
        }
      >
        {selectedAlert && (
          <div className="space-y-4 text-sm">
            <div className="ctrl-card p-3">
              <div className="flex items-center justify-between mb-2">
                <span className="text-ctrl-muted">告警设备</span>
                <span className="text-ctrl-text font-medium">{selectedAlert.deviceName}</span>
              </div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-ctrl-muted">告警类型</span>
                <span>{ALERT_TYPE_LABEL[selectedAlert.type]}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-ctrl-muted">告警描述</span>
                <span className="text-xs text-ctrl-text-dim max-w-[60%] text-right">{selectedAlert.description}</span>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-ctrl-text-dim mb-1">优先级</label>
                <select className="ctrl-select w-full" value={woPriority} onChange={(e) => setWoPriority(e.target.value as AlertLevel)}>
                  <option value="normal">一般</option>
                  <option value="important">重要</option>
                  <option value="urgent">紧急</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-ctrl-text-dim mb-1">指派给</label>
                <select className="ctrl-select w-full" value={woAssignee} onChange={(e) => setWoAssignee(e.target.value)}>
                  {MAINTENANCE_STAFF.map((p) => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs text-ctrl-text-dim mb-1">处理要求</label>
              <textarea rows={4} className="ctrl-input w-full resize-none" value={woDescription}
                onChange={(e) => setWoDescription(e.target.value)} />
            </div>
          </div>
        )}
      </Modal>

      {/* 工单详情 */}
      <Modal
        open={!!selectedOrder}
        onClose={() => setSelectedOrder(null)}
        title={<div className="flex items-center gap-2"><FileText size={16} className="text-ctrl-accent" /> 工单详情 · {selectedOrder?.id}</div>}
        width="max-w-xl"
        footer={
          selectedOrder && selectedOrder.status !== 'completed' ? (
            <>
              <button className="ctrl-btn-ghost" onClick={() => setSelectedOrder(null)}>关闭</button>
              {selectedOrder.status === 'pending' && (
                <button className="ctrl-btn-primary flex items-center gap-1" onClick={() => {
                  dispatchWorkOrder(selectedOrder.id);
                  setSelectedOrder({ ...selectedOrder, status: 'processing' });
                }}>
                  <PlayCircle size={14} /> 开始处理
                </button>
              )}
              {selectedOrder.status === 'processing' && (
                <button className="ctrl-btn-success flex items-center gap-1" onClick={() => {
                  if (!completeLog.trim()) return;
                  completeWorkOrder(selectedOrder.id, completeLog);
                  setSelectedOrder(null);
                  setCompleteLog('');
                }}>
                  <CheckCircle2 size={14} /> 完成工单
                </button>
              )}
            </>
          ) : undefined
        }
      >
        {selectedOrder && (
          <div className="space-y-4 text-sm">
            <div className="grid grid-cols-2 gap-3">
              <div className="ctrl-card p-3"><div className="text-xs text-ctrl-muted mb-1">设备名称</div><div>{selectedOrder.deviceName}</div></div>
              <div className="ctrl-card p-3"><div className="text-xs text-ctrl-muted mb-1">状态</div>
                <span className={`ctrl-badge border ${
                  selectedOrder.status === 'completed' ? 'border-emerald-500/30 text-emerald-400' :
                  selectedOrder.status === 'processing' ? 'border-blue-500/30 text-blue-400' :
                  'border-amber-500/30 text-amber-400'
                }`}>
                  {selectedOrder.status === 'completed' ? '已完成' : selectedOrder.status === 'processing' ? '处理中' : '待处理'}
                </span>
              </div>
              <div className="ctrl-card p-3"><div className="text-xs text-ctrl-muted mb-1">优先级</div><AlertLevelBadge level={selectedOrder.priority} /></div>
              <div className="ctrl-card p-3"><div className="text-xs text-ctrl-muted mb-1">指派人员</div><div className="flex items-center gap-1"><User size={12} />{selectedOrder.assignee}</div></div>
            </div>

            <div>
              <h4 className="text-xs text-ctrl-muted uppercase tracking-wider mb-2">处理过程记录</h4>
              <div className="ctrl-card p-4 relative">
                <div className="absolute left-5 top-4 bottom-4 w-px bg-ctrl-border" />
                <div className="space-y-4">
                  {selectedOrder.processLog.map((log) => (
                    <div key={log.id} className="relative pl-8">
                      <div className="absolute left-3.5 -translate-x-1/2 top-1 w-3 h-3 rounded-full bg-ctrl-accent border-2 border-ctrl-card shadow-glow-blue" />
                      <div className="flex items-baseline justify-between mb-1">
                        <span className="font-medium text-ctrl-text">{log.action}</span>
                        <span className="text-[11px] text-ctrl-muted font-mono">{formatDateTime(log.timestamp)}</span>
                      </div>
                      <div className="text-xs text-ctrl-text-dim mb-0.5">操作人：{log.operator}</div>
                      <div className="text-xs text-ctrl-text">{log.remark}</div>
                    </div>
                  ))}
                </div>
                {selectedOrder.status === 'processing' && (
                  <div className="mt-4 pt-4 border-t border-ctrl-border flex gap-2">
                    <input
                      className="ctrl-input flex-1"
                      placeholder="添加处理进度备注..."
                      value={processNote}
                      onChange={(e) => setProcessNote(e.target.value)}
                    />
                    <button
                      className="ctrl-btn-primary text-xs"
                      onClick={() => {
                        if (!processNote.trim()) return;
                        addProcessLog(selectedOrder.id, '进度更新', processNote, '值班员-李工');
                        setSelectedOrder({
                          ...selectedOrder,
                          processLog: [...selectedOrder.processLog, {
                            id: 'tmp_' + Date.now(),
                            timestamp: new Date().toISOString(),
                            operator: '值班员-李工',
                            action: '进度更新',
                            remark: processNote,
                          }],
                        });
                        setProcessNote('');
                      }}
                    >添加</button>
                  </div>
                )}
                {selectedOrder.status === 'processing' && (
                  <div className="mt-3 pt-3 border-t border-dashed border-ctrl-border">
                    <label className="block text-xs text-ctrl-text-dim mb-2">完成说明</label>
                    <textarea
                      rows={3}
                      className="ctrl-input w-full resize-none"
                      placeholder="填写故障原因、处理措施、后续建议等..."
                      value={completeLog}
                      onChange={(e) => setCompleteLog(e.target.value)}
                    />
                  </div>
                )}
              </div>
            </div>

            {selectedOrder.photos.length > 0 && (
              <div>
                <h4 className="text-xs text-ctrl-muted uppercase tracking-wider mb-2">现场照片</h4>
                <div className="grid grid-cols-4 gap-2">
                  {selectedOrder.photos.map((p, i) => (
                    <img key={i} src={p} className="w-full aspect-video object-cover rounded border border-ctrl-border" />
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>
    </WindowFrame>
  );
};
