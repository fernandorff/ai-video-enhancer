'use client';

import type { ProcessingLogEntry } from '@/context/processing-log-entries-context';

const LOG_LEVEL_COLOR_MAP: Record<string, string> = {
  info: 'text-primary',
  success: 'text-green-400',
  error: 'text-destructive',
  warning: 'text-yellow-500',
};

const LOG_MESSAGE_COLOR_MAP: Record<string, string> = {
  error: 'text-red-300',
  success: 'text-green-300',
};

interface LogEntryLineItemProps {
  logEntry: ProcessingLogEntry;
}

export function LogEntryLineItem({ logEntry }: LogEntryLineItemProps) {
  const levelColor = LOG_LEVEL_COLOR_MAP[logEntry.logEntryLevel] || 'text-primary';
  const messageColor = LOG_MESSAGE_COLOR_MAP[logEntry.logEntryLevel] || 'text-muted-foreground';

  return (
    <div className="flex gap-2 py-px">
      <span className="text-muted-foreground min-w-[52px] text-[11px]">
        {logEntry.logEntryTimestamp}
      </span>
      <span className={`min-w-[52px] font-semibold text-[10px] uppercase ${levelColor}`}>
        {logEntry.logEntryLevel}
      </span>
      <span className="text-muted-foreground text-[10px] min-w-[20px]">
        {logEntry.relatedEnhancementJobId ? `#${logEntry.relatedEnhancementJobId}` : ''}
      </span>
      <span className={`flex-1 break-words text-[11px] ${messageColor}`}>
        {logEntry.logEntryMessage}
      </span>
    </div>
  );
}
