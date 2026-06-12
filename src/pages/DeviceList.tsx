import React, { useState, useMemo } from 'react';
import {
  Filter, Search, CheckSquare, AlertTriangle, CheckCircle2,
  Clock, FileText, Download, RefreshCw, MapPin, Hash, ChevronDown
} from 'lucide-react';
import { WindowFrame } from '@/components/layout/Layout';
import { useDeviceStore } from '@/store/useDeviceStore';
import { useAlertStore } from '@/store/useAlertStore';
import { DataTable, StatusBadge, KpiCard, Modal } from '@/components/common/UIComponents';
import { FLOORS, FLOOR_LABEL, DEVICE_TYPE_LABEL, MAINTENANCE_STAFF } from '@/utils/constants';
import { formatDateTime, timeAgo } from '@/utils/formatters';
import type { Device, DeviceType, DeviceStatus, InspectionRecord } from '@/types';

export const DeviceListPage: React.FC = () => {
  const devices = useDeviceStore((s) => s.devices);
  const markInspection = useDeviceStore((s) => s.markInspection);
  const getByType = useDeviceStore((s) => s.getByType);
  const createWorkOrder = useAlertStore((s) => s.createWorkOrder);

  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState<DeviceType | 'all'>('all');
  const [filterStatus, setFilterStatus] = useState<DeviceStatus | 'all'>('all');
  const [filterFloor, setFilterFloor] = useState<number | 'all'>('all');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [inspecting, setInspecting] = useState<Device | null>(null);
  const [inspectResult, setInspectResult] = useState<InspectionRecord['result']>('normal');
  const [inspectRemark, setInspectRemark] = useState('');
  const [showWorkOrderForm, setShowWorkOrderForm] = useState(false);
  const [woDevice, setWoDevice] = useState<Device | null>(null);
  const [woPriority, setWoPriority] = useState<'normal' | 'important' | 'urgent'>('important');
  const [woAssignee, setWoAssignee] = useState(MAINTENANCE_STAFF[0]);
  const [woDescription, setWoDescription] = useState('');

  const filtered = useMemo(() => {
    return devices.filter((d) => {
      if (filterType !== 'all' && d.type !== filterType) return false;
      if (filterStatus !== 'all' && d.status !== filterStatus) return false;
      if (filterFloor !== 'all' && d.floor !== filterFloor) return false;
      if (search) {
        const s = search.toLowerCase();
        if (!d.name.toLowerCase().includes(s) && !d.code.toLowerCase().includes(s) && !d.zone.includes(s)) return false;
      }
      return true;
    });
  }, [devices, filterType, filterStatus, filterFloor, search]);

  const totalStats = {
    total: devices.length,
    normal: devices.filter((d) => d.status === 'normal').length,
    warning: devices.filter((d) => d.status === 'warning').length,
    fault: devices.filter((d) => d.status === 'fault').length,
    needCheck: devices.filter((d) => {
      const diff = (Date.now() - new Date(d.lastInspection).getTime()) / 86400000;
      return diff > 3 || d.status === 'warning';
    }).length,
  };

  const toggleSelect = (id: string) => {
    const next = new Set(selectedIds);
    if (next.has(id)) next.delete(id); else next.add(id);
    setSelectedIds(next);
  };
  const toggleSelectAll = () => {
    if (selectedIds.size === filtered.length) setSelectedIds(new Set());
    else setSelectedIds(new Set(filtered.map((d) => d.id)));
  };

  const handleMarkInspection = () => {
    if (!inspecting) return;
    markInspection(inspecting.id, inspectResult, inspectRemark);
    setInspecting(null);
    setInspectResult('normal');
    setInspectRemark('');
  };

  const handleBatchInspect = (result: InspectionRecord['result']) => {
    selectedIds.forEach((id) => markInspection(id, result, `批量巡检标记: ${result === 'normal' ? '正常' : result === 'abnormal' ? '异常' : '待复查'}`));
    setSelectedIds(new Set());
  };

  const handleCreateWorkOrder = () => {
    if (!woDevice) return;
    createWorkOrder({
      deviceId: woDevice.id,
      title: `${DEVICE_TYPE_LABEL[woDevice.type]}维修工单 - ${woDevice.name}`,
      priority: woPriority,
      assignee: woAssignee,
      description: woDescription || `设备${woDevice.name}存在异常，需检修`,
    });
    setShowWorkOrderForm(false);
    setWoDevice(null);
    setWoDescription('');
  };

  return (
    <WindowFrame
      title="DEVICE LIST 设备列表"
      subtitle={`共 ${filtered.length} / ${totalStats.total} 台设备`}
      actions={
        <div className="flex items-center gap-2">
          <button className="ctrl-btn-ghost flex items-center gap-1"><RefreshCw size={14} /> 刷新</button>
          <button className="ctrl-btn-ghost flex items-center gap-1"><Download size={14} /> 导出清单</button>
          {selectedIds.size > 0 && (
            <div className="flex items-center gap-1 pl-2 border-l border-ctrl-border">
              <span className="text-xs text-ctrl-muted mr-1">批量 ({selectedIds.size})</span>
              <button onClick={() => handleBatchInspect('normal')} className="ctrl-btn-success text-xs flex items-center gap-1"><CheckCircle2 size={12} /> 正常</button>
              <button onClick={() => handleBatchInspect('recheck')} className="ctrl-btn-warning text-xs flex items-center gap-1"><Clock size={12} /> 待复查</button>
              <button onClick={() => handleBatchInspect('abnormal')} className="ctrl-btn-danger text-xs flex items-center gap-1"><AlertTriangle size={12} /> 异常</button>
            </div>
          )}
        </div>
      }
    >
      <div className="flex flex-col h-full min-h-0">
        {/* KPI 卡片 */}
        <div className="grid grid-cols-5 gap-3 p-4 border-b border-ctrl-border">
          <KpiCard label="设备总数" value={totalStats.total} suffix="台" accent="blue" icon={<Hash size={20} />} />
          <KpiCard label="运行正常" value={totalStats.normal} suffix="台" accent="green" icon={<CheckCircle2 size={20} />}
            trend={{ value: 1.2, label: '较昨日' }} />
          <KpiCard label="预警设备" value={totalStats.warning} suffix="台" accent="orange" icon={<AlertTriangle size={20} />}
            onClick={() => setFilterStatus('warning')} />
          <KpiCard label="故障设备" value={totalStats.fault} suffix="台" accent="red" icon={<AlertTriangle size={20} />}
            onClick={() => setFilterStatus('fault')} />
          <KpiCard label="待巡检" value={totalStats.needCheck} suffix="台" accent="purple" icon={<CheckSquare size={20} />} />
        </div>

        {/* 筛选栏 */}
        <div className="px-4 py-3 border-b border-ctrl-border bg-ctrl-bg/30 flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5 text-ctrl-muted text-xs"><Filter size={13} />筛选</div>
          <div className="relative flex-1 min-w-0 max-w-xs">
            <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-ctrl-muted" />
            <input
              placeholder="搜索设备名称、编号、区域..."
              className="ctrl-input w-full pl-8"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select className="ctrl-select" value={filterType} onChange={(e) => setFilterType(e.target.value as DeviceType | 'all')}>
            <option value="all">全部类型</option>
            {(['ac', 'elevator', 'lighting', 'pump'] as DeviceType[]).map((t) => (
              <option key={t} value={t}>{DEVICE_TYPE_LABEL[t]} ({getByType(t).length})</option>
            ))}
          </select>
          <select className="ctrl-select" value={filterStatus} onChange={(e) => setFilterStatus(e.target.value as DeviceStatus | 'all')}>
            <option value="all">全部状态</option>
            <option value="normal">运行正常</option>
            <option value="warning">预警</option>
            <option value="fault">故障</option>
            <option value="offline">离线</option>
          </select>
          <select className="ctrl-select" value={String(filterFloor)} onChange={(e) => setFilterFloor(e.target.value === 'all' ? 'all' : Number(e.target.value))}>
            <option value="all">全部楼层</option>
            {FLOORS.map((f) => (
              <option key={f.value} value={f.value}>{f.label}</option>
            ))}
          </select>
          <button
            onClick={() => { setSearch(''); setFilterType('all'); setFilterStatus('all'); setFilterFloor('all'); }}
            className="ctrl-btn-ghost text-xs"
          >清除筛选</button>
        </div>

        {/* 表格 */}
        <div className="flex-1 min-h-0 overflow-auto">
          <DataTable<Device>
            rowKey={(d) => d.id}
            data={filtered}
            highlightRow={(d) => d.status === 'fault'}
            columns={[
              {
                key: 'select', title: '', width: '40px',
                render: (d) => (
                  <input
                    type="checkbox"
                    checked={selectedIds.has(d.id)}
                    onChange={() => toggleSelect(d.id)}
                    className="w-4 h-4 accent-ctrl-accent"
                  />
                ),
              },
              {
                key: 'select_all', title: '', width: '40px',
                render: (_, i) => i === 0 ? (
                  <button onClick={toggleSelectAll} title="全选">
                    <CheckSquare size={16} className={`${selectedIds.size === filtered.length && filtered.length > 0 ? 'text-ctrl-accent' : 'text-ctrl-muted'}`} />
                  </button>
                ) : null,
              },
              { key: 'code', title: '设备编号', width: '150px', render: (d) => <span className="font-mono text-xs text-ctrl-accent">{d.code}</span> },
              {
                key: 'name', title: '设备名称',
                render: (d) => (
                  <div>
                    <div className="font-medium text-ctrl-text">{d.name}</div>
                    <div className="text-xs text-ctrl-muted flex items-center gap-2 mt-0.5">
                      <span className="flex items-center gap-0.5"><MapPin size={10} />{FLOOR_LABEL(d.floor)} · {d.zone}</span>
                    </div>
                  </div>
                ),
              },
              { key: 'type', title: '类型', width: '80px', render: (d) => <span className="text-xs px-2 py-0.5 rounded bg-ctrl-accent/15 text-ctrl-accent">{DEVICE_TYPE_LABEL[d.type]}</span> },
              {
                key: 'status', title: '运行状态', width: '110px',
                render: (d) => <StatusBadge status={d.status} />,
              },
              {
                key: 'params', title: '关键参数',
                render: (d) => {
                  const keys = Object.keys(d.params).slice(0, 3);
                  return (
                    <div className="flex flex-wrap gap-2">
                      {keys.map((k) => (
                        <span key={k} className="text-[11px] bg-ctrl-bg/60 px-2 py-0.5 rounded font-mono text-ctrl-text-dim">
                          {k}: <span className="text-ctrl-text">{String(d.params[k])}</span>
                        </span>
                      ))}
                    </div>
                  );
                },
              },
              {
                key: 'lastInspection', title: '上次巡检', width: '160px',
                render: (d) => (
                  <div>
                    <div className="text-xs font-mono text-ctrl-text">{formatDateTime(d.lastInspection)}</div>
                    <div className="text-[11px] text-ctrl-muted flex items-center gap-0.5">
                      <Clock size={9} />{timeAgo(d.lastInspection)}
                    </div>
                  </div>
                ),
              },
              {
                key: 'actions', title: '操作', width: '220px',
                render: (d) => (
                  <div className="flex gap-1.5">
                    <button
                      onClick={() => { setInspecting(d); setInspectResult(d.status === 'normal' ? 'normal' : d.status === 'warning' ? 'recheck' : 'abnormal'); }}
                      className="ctrl-btn-primary text-xs py-1"
                    >
                      <CheckSquare size={12} /> 巡检
                    </button>
                    <button
                      onClick={() => { setWoDevice(d); setShowWorkOrderForm(true); }}
                      className="ctrl-btn-warning text-xs py-1"
                    >
                      <FileText size={12} /> 派单
                    </button>
                  </div>
                ),
              },
            ]}
          />
        </div>
      </div>

      {/* 巡检 Modal */}
      <Modal
        open={!!inspecting}
        onClose={() => setInspecting(null)}
        title={
          <div>
            <div className="flex items-center gap-2">巡检确认</div>
            <div className="text-xs text-ctrl-muted font-mono mt-0.5">{inspecting?.name} · {inspecting?.code}</div>
          </div>
        }
        footer={
          <>
            <button className="ctrl-btn-ghost" onClick={() => setInspecting(null)}>取消</button>
            <button className="ctrl-btn-primary" onClick={handleMarkInspection}>确认提交</button>
          </>
        }
      >
        <div className="space-y-4">
          {inspecting && (
            <div className="ctrl-card p-3 text-sm">
              <div className="flex justify-between mb-2">
                <span className="text-ctrl-muted">当前状态</span>
                <StatusBadge status={inspecting.status} />
              </div>
              <div className="flex justify-between mb-2">
                <span className="text-ctrl-muted">所在位置</span>
                <span className="text-ctrl-text">{FLOOR_LABEL(inspecting.floor)} · {inspecting.zone}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-ctrl-muted">上次巡检</span>
                <span className="text-ctrl-text">{timeAgo(inspecting.lastInspection)}</span>
              </div>
            </div>
          )}
          <div>
            <label className="block text-sm text-ctrl-text mb-2">巡检结果 <span className="text-ctrl-danger">*</span></label>
            <div className="grid grid-cols-3 gap-2">
              {([
                { v: 'normal', label: '正常', cls: 'border-ctrl-success hover:bg-ctrl-success/10', icon: CheckCircle2 },
                { v: 'recheck', label: '待复查', cls: 'border-ctrl-warning hover:bg-ctrl-warning/10', icon: Clock },
                { v: 'abnormal', label: '异常', cls: 'border-ctrl-danger hover:bg-ctrl-danger/10', icon: AlertTriangle },
              ] as const).map(({ v, label, cls, icon: Icon }) => (
                <button
                  key={v}
                  onClick={() => setInspectResult(v)}
                  className={`p-3 rounded border transition-all flex flex-col items-center gap-1 ${
                    inspectResult === v ? cls + ' bg-ctrl-accent/10 border-ctrl-accent' : 'border-ctrl-border bg-ctrl-bg/40'
                  }`}
                >
                  <Icon size={20} className={inspectResult === v ? 'text-ctrl-accent' : 'text-ctrl-muted'} />
                  <span className="text-xs">{label}</span>
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="block text-sm text-ctrl-text mb-2">备注说明</label>
            <textarea
              rows={3}
              className="ctrl-input w-full resize-none"
              placeholder="填写巡检详情，如异常现象、处理建议等..."
              value={inspectRemark}
              onChange={(e) => setInspectRemark(e.target.value)}
            />
          </div>
          <div className="text-xs text-ctrl-muted flex items-center gap-1.5">
            <ChevronDown size={12} /> 巡检人：值班员-李工 · {new Date().toLocaleString('zh-CN')}
          </div>
        </div>
      </Modal>

      {/* 派单 Modal */}
      <Modal
        open={showWorkOrderForm}
        onClose={() => setShowWorkOrderForm(false)}
        title={
          <div>
            <div className="flex items-center gap-2"><FileText size={16} className="text-ctrl-accent" /> 生成维修工单</div>
            <div className="text-xs text-ctrl-muted font-mono mt-0.5">{woDevice?.name}</div>
          </div>
        }
        footer={
          <>
            <button className="ctrl-btn-ghost" onClick={() => setShowWorkOrderForm(false)}>取消</button>
            <button className="ctrl-btn-primary" onClick={handleCreateWorkOrder}>创建工单</button>
          </>
        }
      >
        <div className="space-y-4 text-sm">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-ctrl-text-dim mb-1">优先级</label>
              <select className="ctrl-select w-full" value={woPriority} onChange={(e) => setWoPriority(e.target.value as typeof woPriority)}>
                <option value="normal">一般</option>
                <option value="important">重要</option>
                <option value="urgent">紧急</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-ctrl-text-dim mb-1">指派人员</label>
              <select className="ctrl-select w-full" value={woAssignee} onChange={(e) => setWoAssignee(e.target.value)}>
                {MAINTENANCE_STAFF.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs text-ctrl-text-dim mb-1">故障描述 / 维修要求</label>
            <textarea
              rows={4}
              className="ctrl-input w-full resize-none"
              placeholder="描述故障现象、要求完成时间等..."
              value={woDescription}
              onChange={(e) => setWoDescription(e.target.value)}
            />
          </div>
        </div>
      </Modal>
    </WindowFrame>
  );
};
