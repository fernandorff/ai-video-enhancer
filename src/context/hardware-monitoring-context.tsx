'use client';

import { createContext, useCallback, useContext, useState } from 'react';
import type { HardwareResourceStats } from '@/types/video-enhancement-types';

interface HardwareMonitoringContextValue {
  currentHardwareStats: HardwareResourceStats | null;
  handleHardwareStatsUpdateFromSse: (stats: HardwareResourceStats) => void;
}

const HardwareMonitoringContext = createContext<HardwareMonitoringContextValue | null>(null);

export function useHardwareMonitoringContext(): HardwareMonitoringContextValue {
  const context = useContext(HardwareMonitoringContext);
  if (!context) throw new Error('useHardwareMonitoringContext must be inside HardwareMonitoringProvider');
  return context;
}

export function HardwareMonitoringProvider({ children }: { children: React.ReactNode }) {
  const [currentHardwareStats, setCurrentHardwareStats] = useState<HardwareResourceStats | null>(null);

  const handleHardwareStatsUpdateFromSse = useCallback((stats: HardwareResourceStats) => {
    setCurrentHardwareStats(stats);
  }, []);

  return (
    <HardwareMonitoringContext.Provider value={{ currentHardwareStats, handleHardwareStatsUpdateFromSse }}>
      {children}
    </HardwareMonitoringContext.Provider>
  );
}
