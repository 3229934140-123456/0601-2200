import type { MaintenanceTask, EnergyRecord, EnergySchedule, DeviceType } from '@/types';
import { mockDevices } from './mockDevices';
import { pick, randomInRange, genId } from '@/utils/formatters';
import { MAINTENANCE_STAFF } from '@/utils/constants';

const CHECKLISTS: Record<string, string[]> = {
  ac: ['清洁过滤网', '检查制冷剂压力', '测试温控功能', '紧固电气连接', '检测运行噪音', '校验温湿度传感器'],
  elevator: ['检查钢丝绳磨损', '测试紧急制动', '清洁轿箱照明', '验证门机系统', '检查平衡系数', '测试对讲系统'],
  lighting: ['检查灯具亮度', '测试感应开关', '紧固接线端子', '检查应急照明'],
  pump: ['检查轴承温度', '测试压力仪表', '清洁过滤器', '检查密封件', '测试自动启停'],
};

const TYPE_CHECKLIST = (type: string) => CHECKLISTS[type] || ['外观检查', '功能测试', '清洁保养'];

export const generateMaintenance = (): MaintenanceTask[] => {
  const tasks: MaintenanceTask[] = [];

  mockDevices.forEach((d) => {
    const frequencies: { type: MaintenanceTask['type']; days: number }[] = [
      { type: 'monthly', days: 30 },
      { type: 'quarterly', days: 90 },
    ];
    if (d.type === 'elevator' || d.type === 'pump') {
      frequencies.unshift({ type: 'weekly', days: 7 });
    }
    if (d.type === 'elevator') {
      frequencies.unshift({ type: 'daily', days: 1 });
    }

    frequencies.forEach(({ type, days }) => {
      // 最近两次的历史记录 + 未来两次的计划
      for (let offset = -2; offset < 2; offset++) {
        const baseDay = offset >= 0 ? offset * days : (offset + 1) * days;
        const schDate = new Date();
        schDate.setDate(schDate.getDate() + baseDay + randomInRange(-1, 1, 0));

        const list = TYPE_CHECKLIST(d.type);
        const completed = baseDay < 0;
        const task: MaintenanceTask = {
          id: genId('mt'),
          deviceId: d.id,
          deviceName: d.name,
          type,
          scheduledDate: schDate.toISOString(),
          assignee: pick(MAINTENANCE_STAFF),
          status: completed ? 'completed' : 'pending',
          checklist: list,
        };

        if (completed) {
          task.completedItems = list.slice(0, randomInRange(Math.floor(list.length * 0.7), list.length, 0));
          task.completedDate = new Date(schDate.getTime() + randomInRange(1, 5, 0) * 3600 * 1000).toISOString();
          task.remark = pick(['运行正常', '已更换易损件', '部分指标偏差，已调整', '正常保养完成']);
        }

        tasks.push(task);
      }
    });
  });

  return tasks.sort((a, b) =>
    new Date(a.scheduledDate).getTime() - new Date(b.scheduledDate).getTime()
  );
};

export const generateEnergyRecords = (): EnergyRecord[] => {
  const records: EnergyRecord[] = [];
  const today = new Date();

  for (let i = 29; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);

    const dow = d.getDay();
    const weekend = dow === 0 || dow === 6;

    const base = weekend ? 0.7 : 1.0;
    const summerFactor = 1.15;
    const temp = randomInRange(22, 35, 1);
    const occupancy = weekend ? randomInRange(35, 60, 0) : randomInRange(70, 95, 0);

    const peak = randomInRange(1800, 2600, 0) * base * (temp > 30 ? 1.2 : 1) * summerFactor;
    const flat = randomInRange(1400, 2000, 0) * base * summerFactor;
    const valley = randomInRange(600, 1000, 0) * 0.9;

    records.push({
      date: d.toISOString().slice(0, 10),
      electricity: {
        peak: Math.round(peak),
        flat: Math.round(flat),
        valley: Math.round(valley),
        total: Math.round(peak + flat + valley),
      },
      water: {
        daytime: Math.round(randomInRange(80, 140, 0) * base),
        nighttime: Math.round(randomInRange(20, 60, 0)),
        total: 0,
      },
      temp,
      occupancy,
    });
    const last = records[records.length - 1];
    last.water.total = last.water.daytime + last.water.nighttime;
  }

  return records;
};

export const generateEnergySchedules = (): EnergySchedule[] => {
  const types: DeviceType[] = ['ac', 'lighting', 'pump'];
  return [
    {
      id: 'sch_worknight',
      name: '夜间全设备休眠',
      startTime: '22:00',
      endTime: '06:00',
      weekdays: [1, 2, 3, 4, 5, 6, 0],
      deviceTypes: ['ac', 'lighting'],
      mode: 'power_save',
      enabled: true,
      savingRate: 0.35,
    },
    {
      id: 'sch_lunch',
      name: '午间降低功耗',
      startTime: '12:00',
      endTime: '13:30',
      weekdays: [1, 2, 3, 4, 5],
      deviceTypes: ['ac'],
      mode: 'reduced',
      enabled: true,
      savingRate: 0.2,
    },
    {
      id: 'sch_weekend',
      name: '周末低功耗模式',
      startTime: '00:00',
      endTime: '23:59',
      weekdays: [6, 0],
      deviceTypes: types,
      mode: 'reduced',
      enabled: true,
      savingRate: 0.5,
    },
    {
      id: 'sch_holiday',
      name: '节假日关闭非必要设备',
      startTime: '08:00',
      endTime: '22:00',
      weekdays: [6, 0],
      deviceTypes: ['pump'],
      mode: 'power_save',
      enabled: false,
      savingRate: 0.15,
    },
  ];
};

export const mockMaintenance = generateMaintenance();
export const mockEnergyRecords = generateEnergyRecords();
export const mockEnergySchedules = generateEnergySchedules();
