import { create } from 'zustand';
import type { Alert, WorkOrder, AlertStatus, AlertLevel } from '@/types';
import { mockAlerts, mockWorkOrders } from '@/data/mockAlerts';
import { mockDevices } from '@/data/mockDevices';
import { pick, genId } from '@/utils/formatters';

interface AlertState {
  alerts: Alert[];
  workOrders: WorkOrder[];
  getPendingCount: () => number;
  getByLevel: (level: AlertLevel) => Alert[];
  confirmAlert: (id: string, handler?: string) => void;
  resolveAlert: (id: string, note: string) => void;
  createWorkOrder: (params: {
    alertId?: string;
    deviceId: string;
    title: string;
    priority: AlertLevel;
    assignee: string;
    description: string;
  }) => WorkOrder;
  dispatchWorkOrder: (orderId: string) => void;
  completeWorkOrder: (orderId: string, log: string, photos?: string[]) => void;
  addProcessLog: (orderId: string, action: string, remark: string, operator: string) => void;
  injectRandomAlert: () => Alert | null;
  startAlertSimulation: () => () => void;
}

export const useAlertStore = create<AlertState>((set, get) => ({
  alerts: mockAlerts,
  workOrders: mockWorkOrders,
  getPendingCount: () => get().alerts.filter((a) => a.status === 'pending').length,
  getByLevel: (level) => get().alerts.filter((a) => a.level === level),
  confirmAlert: (id, handler = '值班员') => {
    const alert = get().alerts.find((a) => a.id === id);
    if (!alert) return;
    set({
      alerts: get().alerts.map((a) =>
        a.id === id ? { ...a, status: 'confirmed' as AlertStatus, handler } : a
      ),
    });
  },
  resolveAlert: (id, note) => {
    set({
      alerts: get().alerts.map((a) =>
        a.id === id ? { ...a, status: 'resolved' as AlertStatus, resolvedAt: new Date().toISOString(), resolveNote: note } : a
      ),
    });
  },
  createWorkOrder: ({ alertId, deviceId, title, priority, assignee, description }) => {
    const device = mockDevices.find((d) => d.id === deviceId);
    const order: WorkOrder = {
      id: `WO-${Date.now().toString().slice(-6)}`,
      alertId,
      deviceId,
      deviceName: device?.name || '未知设备',
      title,
      priority,
      assignee,
      status: 'pending',
      createdAt: new Date().toISOString(),
      description,
      processLog: [{
        id: genId('log'),
        timestamp: new Date().toISOString(),
        operator: '中控室',
        action: '工单创建',
        remark: description,
      }],
      photos: [],
    };
    set({ workOrders: [order, ...get().workOrders] });
    if (alertId) {
      set({
        alerts: get().alerts.map((a) =>
          a.id === alertId ? { ...a, status: 'dispatched' as AlertStatus, workOrderId: order.id, handler: assignee } : a
        ),
      });
    }
    return order;
  },
  dispatchWorkOrder: (orderId) => {
    set({
      workOrders: get().workOrders.map((w) =>
        w.id === orderId
          ? { ...w, status: 'processing', processedAt: new Date().toISOString(),
              processLog: [...w.processLog, {
                id: genId('log'),
                timestamp: new Date().toISOString(),
                operator: w.assignee,
                action: '接单处理',
                remark: '已出发前往现场',
              }]
            }
          : w
      ),
    });
  },
  completeWorkOrder: (orderId, log, photos = []) => {
    set({
      workOrders: get().workOrders.map((w) => {
        if (w.id !== orderId) return w;
        const alert = get().alerts.find((a) => a.workOrderId === orderId);
        if (alert) {
          get().resolveAlert(alert.id, log);
        }
        return {
          ...w,
          status: 'completed',
          completedAt: new Date().toISOString(),
          photos: [...w.photos, ...photos],
          processLog: [...w.processLog, {
            id: genId('log'),
            timestamp: new Date().toISOString(),
            operator: w.assignee,
            action: '处理完成',
            remark: log,
          }],
        };
      }),
    });
  },
  addProcessLog: (orderId, action, remark, operator) => {
    set({
      workOrders: get().workOrders.map((w) =>
        w.id === orderId
          ? {
              ...w,
              processLog: [...w.processLog, {
                id: genId('log'),
                timestamp: new Date().toISOString(),
                operator,
                action,
                remark,
              }],
            }
          : w
      ),
    });
  },
  injectRandomAlert: () => {
    const atRisk = mockDevices.filter((d) => d.status === 'warning' || d.status === 'normal');
    if (atRisk.length === 0) return null;
    const d = pick(atRisk);
    const types: Alert['type'][] = ['high_temp', 'water_leak', 'shutdown'];
    const type = pick(types);
    const level: Alert['level'] = pick(['urgent', 'important', 'important', 'normal']);
    const descriptions = {
      high_temp: ['传感器检测到温度异常升高', '电流过高导致设备升温', '冷却系统效率下降'],
      water_leak: ['检测到区域湿度异常', '压力骤降疑似管路泄漏', '防水感应区水浸信号'],
      shutdown: ['通讯中断，疑似停机', '心跳包丢失', '电源状态异常'],
    };
    const alert: Alert = {
      id: genId('alt'),
      deviceId: d.id,
      deviceName: d.name,
      floor: d.floor,
      type,
      level,
      status: 'pending',
      timestamp: new Date().toISOString(),
      description: pick(descriptions[type]),
    };
    set({ alerts: [alert, ...get().alerts] });
    return alert;
  },
  startAlertSimulation: () => {
    const timer = setInterval(() => {
      if (Math.random() < 0.3) {
        const a = get().injectRandomAlert();
        if (a) {
          // UI 触发可通过订阅
        }
      }
    }, 20000);
    return () => clearInterval(timer);
  },
}));
