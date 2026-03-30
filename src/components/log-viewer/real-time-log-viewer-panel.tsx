'use client';

import { useEffect, useRef, useState } from 'react';
import { useProcessingLogEntriesContext } from '@/context/processing-log-entries-context';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { LogEntryLineItem } from '@/components/log-viewer/log-entry-line-item';

const LOG_LEVEL_FILTER_OPTIONS = [
  { value: 'all', label: 'Todos' },
  { value: 'error', label: 'Erros' },
  { value: 'success', label: 'Sucesso' },
  { value: 'warning', label: 'Avisos' },
  { value: 'info', label: 'Info' },
];

export function RealTimeLogViewerPanel() {
  const { processingLogEntries, clearAllProcessingLogEntries } = useProcessingLogEntriesContext();
  const [selectedLogLevelFilter, setSelectedLogLevelFilter] = useState('all');
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const filteredLogEntries =
    selectedLogLevelFilter === 'all'
      ? processingLogEntries
      : processingLogEntries.filter((entry) => entry.logEntryLevel === selectedLogLevelFilter);

  useEffect(() => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = scrollContainerRef.current.scrollHeight;
    }
  }, [processingLogEntries]);

  return (
    <div className="rounded-xl border border-border bg-card mb-4">
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-border">
        <span className="text-primary font-semibold text-sm">Log de Atividades</span>
        <div className="flex items-center gap-2">
          <Select
            value={selectedLogLevelFilter}
            onValueChange={(value) => { if (value) setSelectedLogLevelFilter(value); }}
          >
            <SelectTrigger size="sm">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {LOG_LEVEL_FILTER_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button variant="outline" size="xs" onClick={clearAllProcessingLogEntries}>
            Limpar
          </Button>
        </div>
      </div>
      <div
        ref={scrollContainerRef}
        className="max-h-[200px] overflow-y-auto font-mono text-xs leading-relaxed px-4 py-2"
      >
        {filteredLogEntries.length === 0 && (
          <span className="text-muted-foreground">Nenhum log.</span>
        )}
        {filteredLogEntries.map((entry, index) => (
          <LogEntryLineItem key={index} logEntry={entry} />
        ))}
      </div>
    </div>
  );
}
