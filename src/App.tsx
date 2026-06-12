import { useEffect } from 'react';
import { Sidebar, StatusBar } from '@/components/layout/Layout';
import { useUIStore, useDeviceStore } from '@/store/useDeviceStore';
import { useAlertStore } from '@/store/useAlertStore';
import { FloorPlanPage } from '@/pages/FloorPlan';
import { DeviceListPage } from '@/pages/DeviceList';
import { AlertCenterPage } from '@/pages/AlertCenter';
import { MaintenancePage } from '@/pages/Maintenance';
import { EnergyAnalysisPage } from '@/pages/EnergyAnalysis';

const WINDOW_MAP = {
  floor: FloorPlanPage,
  devices: DeviceListPage,
  alerts: AlertCenterPage,
  maintenance: MaintenancePage,
  energy: EnergyAnalysisPage,
};

function App() {
  const activeWindow = useUIStore((s) => s.activeWindow);
  const startSim = useDeviceStore((s) => s.startSimulation);
  const startAlertSim = useAlertStore((s) => s.startAlertSimulation);
  const setActiveWindow = useUIStore((s) => s.setActiveWindow);

  useEffect(() => {
    const stop1 = startSim();
    const stop2 = startAlertSim();
    return () => { stop1(); stop2(); };
  }, [startSim, startAlertSim]);

  const ActivePage = WINDOW_MAP[activeWindow];

  return (
    <div className="h-full w-full flex flex-col bg-ctrl-bg text-ctrl-text overflow-hidden">
      <StatusBar />
      <div className="flex-1 min-h-0 flex overflow-hidden relative">
        <div className="absolute inset-0 pointer-events-none opacity-60">
          <div className="absolute inset-0 bg-gradient-to-br from-blue-950/30 via-transparent to-purple-950/20" />
          <div className="absolute -top-40 -left-40 w-96 h-96 rounded-full bg-ctrl-accent/5 blur-3xl" />
          <div className="absolute -bottom-40 -right-40 w-96 h-96 rounded-full bg-purple-500/5 blur-3xl" />
        </div>
        <Sidebar />
        <div className="flex-1 min-w-0 flex flex-col relative z-10">
          <div className="flex-1 min-h-0 flex overflow-hidden">
            <ActivePage />
          </div>

          {/* 底部快捷切换栏 */}
          <div className="h-9 shrink-0 border-t border-ctrl-border bg-ctrl-panel/90 backdrop-blur flex items-center px-3 gap-1.5">
            {(Object.keys(WINDOW_MAP) as Array<keyof typeof WINDOW_MAP>).map((key, idx) => (
              <button
                key={key}
                onClick={() => setActiveWindow(key)}
                className={`px-3 py-1 rounded text-xs flex items-center gap-1.5 transition-all ${
                  activeWindow === key
                    ? 'bg-ctrl-accent text-white shadow-glow-blue'
                    : 'text-ctrl-text-dim hover:bg-ctrl-card hover:text-ctrl-text'
                }`}
              >
                <span className="w-4 h-4 rounded-sm bg-ctrl-muted/30 text-[10px] flex items-center justify-center font-mono">
                  F{idx + 1}
                </span>
                {key === 'floor' && '楼层平面'}
                {key === 'devices' && '设备列表'}
                {key === 'alerts' && '告警中心'}
                {key === 'maintenance' && '维保计划'}
                {key === 'energy' && '能耗分析'}
              </button>
            ))}
            <div className="flex-1" />
            <span className="text-[11px] text-ctrl-muted font-mono">
              SYS: 运行正常 · DB: 已连接 · LAST SYNC: {new Date().toLocaleTimeString('zh-CN', { hour12: false })}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;
