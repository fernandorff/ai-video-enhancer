import {
  registerNewServerSentEventsClient,
  removeDisconnectedServerSentEventsClient,
  broadcastConnectionHeartbeatPing,
  broadcastHardwareResourceStatsUpdated,
} from '@/lib/server-sent-events-broadcast-manager';
import { queryCurrentHardwareResourceStats } from '@/lib/gpu-hardware-stats-monitor';

let hardwareStatsPollingIntervalId: ReturnType<typeof setInterval> | null = null;
let heartbeatIntervalId: ReturnType<typeof setInterval> | null = null;

function ensureBackgroundPollingIsRunning(): void {
  if (!hardwareStatsPollingIntervalId) {
    hardwareStatsPollingIntervalId = setInterval(async () => {
      try {
        const hardwareStats = await queryCurrentHardwareResourceStats();
        broadcastHardwareResourceStatsUpdated(hardwareStats);
      } catch {
        // Ignore polling errors
      }
    }, 3000);
  }

  if (!heartbeatIntervalId) {
    heartbeatIntervalId = setInterval(() => {
      broadcastConnectionHeartbeatPing();
    }, 15000);
  }
}

export async function GET() {
  ensureBackgroundPollingIsRunning();

  const responseStream = new ReadableStream({
    start(controller) {
      const encoder = new TextEncoder();

      const writeEventToStream = (eventType: string, eventDataJson: string) => {
        try {
          controller.enqueue(encoder.encode(`event: ${eventType}\ndata: ${eventDataJson}\n\n`));
        } catch {
          // Stream closed
        }
      };

      const clientId = registerNewServerSentEventsClient(writeEventToStream);

      // Send initial connection confirmation
      writeEventToStream('connection_heartbeat_ping', JSON.stringify({ serverTimestamp: new Date().toISOString() }));

      // Cleanup on cancel
      const checkInterval = setInterval(() => {
        try {
          controller.enqueue(encoder.encode(':\n\n')); // SSE comment as keep-alive
        } catch {
          clearInterval(checkInterval);
          removeDisconnectedServerSentEventsClient(clientId);
        }
      }, 30000);
    },
  });

  return new Response(responseStream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
    },
  });
}
