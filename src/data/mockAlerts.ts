import type { Alert, WorkOrder, AlertLevel, AlertType } from '@/types';
import { mockDevices } from './mockDevices';
import { pick, randomInRange, genId, formatDate } from '@/utils/formatters';

const ALERT_DESCRIPTIONS: Record<AlertType, string[]> = {
  high_temp: [
    '回风温度超过阈值，制冷效率异常',
    '机房温度持续偏高，请检查散热系统',
    '设备外壳温度异常，可能过载',
    '冷冻水出水温度高于设定值',
  ],
  water_leak: [
    '检测到地面积水，请立即检查管路',
    '天花板有水渍渗透迹象',
    '卫生间防水区域积水传感器触发',
    '泵房集水坑水位异常上升',
  ],
  shutdown: [
    '设备意外停机，无报警信号',
    '紧急停机按钮被触发',
    '电源中断导致设备停机',
    '过载保护动作，设备停机',
  ],
};

const genAlertValue = (type: AlertType): { value: number; threshold: number } => {
  switch (type) {
    case 'high_temp':
      const threshold = pick([28, 30, 32, 35, 40]);
      return { value: randomInRange(threshold + 0.5, threshold + 6, 1), threshold };
    case 'water_leak':
      return { value: randomInRange(5, 80, 1), threshold: 3 };
    case 'shutdown':
      return { value: 0, threshold: 1 };
  }
};

const genLevel = (type: AlertType): AlertLevel => {
  if (type === 'water_leak') return pick(['urgent', 'urgent', 'important']);
  if (type === 'shutdown') return pick(['urgent', 'important', 'important']);
  return pick(['important', 'important', 'normal']);
};

export const generateAlerts = (): Alert[] => {
  const alerts: Alert[] = [];
  const faultDevices = mockDevices.filter((d) => d.status === 'fault' || d.status === 'warning');
  const types: AlertType[] = ['high_temp', 'water_leak', 'shutdown'];

  faultDevices.forEach((d, i) => {
    const type = pick(types);
    const level = genLevel(type);
    const statusChoice = pick(['pending', 'confirmed', 'dispatched', 'resolved', 'pending', 'confirmed']) as Alert['status'];
    const minsAgo = randomInRange(2, 48 * 60, 0);
    const ts = new Date(Date.now() - minsAgo * 60000).toISOString();
    const { value, threshold } = genAlertValue(type);

    const alert: Alert = {
      id: genId('alt'),
      deviceId: d.id,
      deviceName: d.name,
      floor: d.floor,
      type,
      level,
      status: statusChoice,
      timestamp: ts,
      description: pick(ALERT_DESCRIPTIONS[type]),
      value,
      threshold,
    };

    if (statusChoice === 'dispatched' || statusChoice === 'resolved') {
      alert.handler = pick(['张建国', '李伟强', '王海涛']);
      alert.workOrderId = `WO-${Date.now().toString().slice(-6)}${i}`;
    }
    if (statusChoice === 'resolved') {
      alert.resolvedAt = new Date(new Date(ts).getTime() + randomInRange(30, 360, 0) * 60000).toISOString();
      alert.resolveNote = pick([
        '更换故障部件后恢复正常',
        '调整参数，关闭误报',
        '清理过滤器，排除堵塞',
        '紧固接线端子，重启设备',
      ]);
    }

    alerts.push(alert);
  });

  for (let i = 0; i < 40; i++) {
    const type = pick(types);
    const d = pick(mockDevices);
    const level = genLevel(type);
    const daysAgo = randomInRange(1, 60, 0);
    const ts = new Date(Date.now() - daysAgo * 86400000).toISOString();
    const { value, threshold } = genAlertValue(type);
    alerts.push({
      id: genId('alt_hist'),
      deviceId: d.id,
      deviceName: d.name,
      floor: d.floor,
      type,
      level,
      status: 'resolved',
      timestamp: ts,
      description: pick(ALERT_DESCRIPTIONS[type]),
      value,
      threshold,
      resolvedAt: new Date(new Date(ts).getTime() + randomInRange(20, 300, 0) * 60000).toISOString(),
      resolveNote: '历史记录-已处理完毕',
      handler: pick(['张建国', '李伟强', '王海涛', '赵志明']),
    });
  }

  return alerts.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
};

export const generateWorkOrders = (alerts: Alert[]): WorkOrder[] => {
  const orders: WorkOrder[] = [];
  alerts.filter((a) => a.workOrderId).forEach((a, i) => {
    const created = new Date(a.timestamp);
    const status = a.status === 'resolved' ? 'completed' : (a.status === 'dispatched' ? 'processing' : 'pending');
    const assignee = a.handler || pick(['张建国', '李伟强', '王海涛', '赵志明']);

    const processLog = [
      {
        id: genId('log'),
        timestamp: created.toISOString(),
        operator: '系统自动',
        action: '工单创建',
        remark: a.description,
      },
    ];
    if (status !== 'pending') {
      processLog.push({
        id: genId('log'),
        timestamp: new Date(created.getTime() + 10 * 60000).toISOString(),
        operator: assignee,
        action: '接单出发',
        remark: '已收到工单，携带工具前往现场',
      });
    }
    if (status === 'completed') {
      processLog.push({
        id: genId('log'),
        timestamp: new Date(created.getTime() + randomInRange(60, 300, 0) * 60000).toISOString(),
        operator: assignee,
        action: '修复完成',
        remark: a.resolveNote || '故障已排除，设备恢复运行',
      });
    }

    orders.push({
      id: a.workOrderId || `WO-${i.toString().padStart(4, '0')}`,
      alertId: a.id,
      deviceId: a.deviceId,
      deviceName: a.deviceName,
      title: `${pick(['紧急抢修', '故障排查', '设备维修', '异常处理'])} - ${a.deviceName}`,
      priority: a.level,
      assignee,
      status,
      createdAt: created.toISOString(),
      processedAt: status !== 'pending' ? new Date(created.getTime() + 8 * 60000).toISOString() : undefined,
      completedAt: status === 'completed' ? a.resolvedAt : undefined,
      description: a.description,
      processLog,
      photos: status === 'completed' ? [
        `https://picsum.photos/seed/wo${i}a/400/300`,
        `https://picsum.photos/seed/wo${i}b/400/300`,
      ].slice(0, randomInRange(0, 2, 0)) : [],
    });
  });

  for (let i = 0; i < 8; i++) {
    const d = pick(mockDevices);
    const scheduled = new Date(Date.now() + randomInRange(1, 14, 0) * 86400000);
    orders.push({
      id: `WO-PLAN-${(i + 1).toString().padStart(3, '0')}`,
      deviceId: d.id,
      deviceName: d.name,
      title: `${pick(['定期保养', '季度检修', '滤芯更换', '润滑维护'])} - ${d.name}`,
      priority: pick(['normal', 'normal', 'important']),
      assignee: pick(['张建国', '李伟强', '王海涛', '陈文华']),
      status: 'pending',
      createdAt: new Date(Date.now() - randomInRange(1, 5, 0) * 86400000).toISOString(),
      description: `按计划于${formatDate(scheduled.toISOString())}进行${pick(['预防性维护', '常规保养', '性能检测'])}`,
      processLog: [{
        id: genId('log'),
        timestamp: new Date(Date.now() - randomInRange(1, 5, 0) * 86400000).toISOString(),
        operator: '物业主管',
        action: '计划创建',
        remark: '周期保养任务自动排程',
      }],
      photos: [],
    });
  }

  return orders.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
};

export const mockAlerts = generateAlerts();
export const mockWorkOrders = generateWorkOrders(mockAlerts);
