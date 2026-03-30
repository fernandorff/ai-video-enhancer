'use client';

import { createContext, useCallback, useContext, useState } from 'react';

export interface ProcessingLogEntry {
  logEntryTimestamp: string;
  logEntryLevel: string;
  logEntryMessage: string;
  relatedEnhancementJobId: number | null;
}

const MAXIMUM_LOG_ENTRIES_TO_KEEP = 200;

interface ProcessingLogEntriesContextValue {
  processingLogEntries: ProcessingLogEntry[];
  handleNewLogEntryFromSse: (logEntry: ProcessingLogEntry) => void;
  clearAllProcessingLogEntries: () => void;
}

const ProcessingLogEntriesContext = createContext<ProcessingLogEntriesContextValue | null>(null);

export function useProcessingLogEntriesContext(): ProcessingLogEntriesContextValue {
  const context = useContext(ProcessingLogEntriesContext);
  if (!context) throw new Error('useProcessingLogEntriesContext must be inside ProcessingLogEntriesProvider');
  return context;
}

export function ProcessingLogEntriesProvider({ children }: { children: React.ReactNode }) {
  const [processingLogEntries, setProcessingLogEntries] = useState<ProcessingLogEntry[]>([]);

  const handleNewLogEntryFromSse = useCallback((logEntry: ProcessingLogEntry) => {
    setProcessingLogEntries((previousEntries) => {
      const updatedEntries = [...previousEntries, logEntry];
      if (updatedEntries.length > MAXIMUM_LOG_ENTRIES_TO_KEEP) {
        return updatedEntries.slice(-MAXIMUM_LOG_ENTRIES_TO_KEEP);
      }
      return updatedEntries;
    });
  }, []);

  const clearAllProcessingLogEntries = useCallback(() => {
    setProcessingLogEntries([]);
  }, []);

  return (
    <ProcessingLogEntriesContext.Provider value={{ processingLogEntries, handleNewLogEntryFromSse, clearAllProcessingLogEntries }}>
      {children}
    </ProcessingLogEntriesContext.Provider>
  );
}
