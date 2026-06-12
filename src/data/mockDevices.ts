import type { Device, DeviceType, DeviceStatus } from '@/types';
import { FLOORS } from '@/utils/constants';
import { pick, randomInRange } from '@/utils/formatters';

const TYPE_AC_PARAMS = () => ({
  temperature: randomInRange(18, 32, 1),
  setpoint: randomInRange(24, 26, 1),
  humidity: randomInRange(40, 70, 0),
  power: randomInRange(2, 18, 1),
  mode: pick(['制冷', '制热', '送风', '自动']),
  runtime: randomInRange(100, 8000, 0),
});

const TYPE_ELEVATOR_PARAMS = () => ({
  currentFloor: randomInRange(-3, 20, 0),
  load: randomInRange(0, 100, 0),
  speed: randomInRange(0, 2.5, 1),
  doorStatus: pick(['关闭', '开启中', '开启']),
  direction: pick(['上行', '下行', '停止']),
  runtime: randomInRange(500, 12000, 0),
});

const TYPE_LIGHTING_PARAMS = () => ({
  brightness: randomInRange(0, 100, 0),
  zone: pick(['办公区', '走廊', '大厅', '会议室', '车库']),
  power: randomInRange(0.5, 8, 1),
  scheduled: pick(['是', '否']),
});

const TYPE_PUMP_PARAMS = () => ({
  pressure: randomInRange(0.2, 0.8, 2),
  flow: randomInRange(10, 200, 1),
  rpm: randomInRange(800, 2800, 0),
  current: randomInRange(5, 45, 1),
  tankLevel: randomInRange(15, 95, 0),
});

const genDeviceName = (type: DeviceType, floor: number, idx: number): string => {
  const floorLabel = floor < 0 ? `B${Math.abs(floor)}` : `${floor}F`;
  const names: Record<DeviceType, string[]> = {
    ac: [`${floorLabel}空调-${idx.toString().padStart(2, '0')}`, `${floorLabel}VRV主机-${idx}`],
    elevator: [`${floor < 0 ? '地下' : ''}电梯-${idx}号`],
    lighting: [`${floorLabel}照明回路-${idx.toString().padStart(2, '0')}`],
    pump: [`${floor < 0 ? '地下' : ''}水泵-${idx}号`],
  };
  return pick(names[type]);
};

const genStatus = (type: DeviceType): DeviceStatus => {
  const r = Math.random();
  if (r < 0.78) return 'normal';
  if (r < 0.90) return 'warning';
  if (r < 0.96) return 'fault';
  return 'offline';
};

const ZONES = ['东区', '西区', '南区', '北区', '中区', '核心筒'];
const POSITIONS = [
  { x: 15, y: 20 }, { x: 45, y: 18 }, { x: 75, y: 22 }, { x: 22, y: 50 },
  { x: 50, y: 48 }, { x: 80, y: 52 }, { x: 18, y: 78 }, { x: 48, y: 75 },
  { x: 78, y: 80 }, { x: 62, y: 35 }, { x: 35, y: 65 }, { x: 88, y: 65 },
];

export const generateDevices = (): Device[] => {
  const devices: Device[] = [];
  let idx = 0;

  FLOORS.forEach(({ value: floor }) => {
    const counts: Record<DeviceType, number> = {
      ac: floor < 0 ? 2 : 4,
      elevator: floor < 0 ? 2 : (floor === 1 ? 4 : 3),
      lighting: floor < 0 ? 3 : 5,
      pump: floor < 0 ? 2 : (floor === 1 ? 1 : 0),
    };

    (Object.keys(counts) as DeviceType[]).forEach((type) => {
      for (let i = 0; i < counts[type]; i++) {
        const pos = POSITIONS[(idx + i) % POSITIONS.length];
        const jitterX = randomInRange(-6, 6, 0);
        const jitterY = randomInRange(-6, 6, 0);
        const status = genStatus(type);
        const paramsGen: Record<DeviceType, () => Record<string, string | number>> = {
          ac: TYPE_AC_PARAMS,
          elevator: TYPE_ELEVATOR_PARAMS,
          lighting: TYPE_LIGHTING_PARAMS,
          pump: TYPE_PUMP_PARAMS,
        };

        const daysAgo = randomInRange(0, 14, 0);
        const lastInsp = new Date(Date.now() - daysAgo * 86400000 - randomInRange(0, 86400) * 1000).toISOString();

        devices.push({
          id: `dev_${floor}_${type}_${i}`,
          code: `EQ-${type.toUpperCase()}-${floor.toString().replace('-', 'B')}-${(i + 1).toString().padStart(3, '0')}`,
          name: genDeviceName(type, floor, i + 1),
          type,
          floor,
          zone: pick(ZONES),
          x: Math.min(95, Math.max(5, pos.x + jitterX)),
          y: Math.min(95, Math.max(5, pos.y + jitterY)),
          status,
          lastInspection: lastInsp,
          params: paramsGen[type](),
          faultCount: status === 'fault' ? randomInRange(1, 8, 0) : randomInRange(0, 4, 0),
          installDate: new Date(Date.now() - randomInRange(365, 2500, 0) * 86400000).toISOString(),
        });
        idx++;
      }
    });
  });

  return devices;
};

export const mockDevices = generateDevices();
