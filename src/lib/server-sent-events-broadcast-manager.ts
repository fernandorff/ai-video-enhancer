type ServerSentEventsWriteCallback = (eventType: string, eventDataJson: string) => void;

interface RegisteredServerSentEventsClient {
  clientIdentifier: string;
  writeEventCallback: ServerSentEventsWriteCallback;
}

const connectedSseClients: Map<string, RegisteredServerSentEventsClient> = new Map();
let clientAutoIncrementCounter = 0;

export function registerNewServerSentEventsClient(
  writeEventCallback: ServerSentEventsWriteCallback
): string {
  clientAutoIncrementCounter += 1;
  const clientIdentifier = `sse-client-${clientAutoIncrementCounter}`;
  connectedSseClients.set(clientIdentifier, {
    clientIdentifier,
    writeEventCallback,
  });
  return clientIdentifier;
}

export function removeDisconnectedServerSentEventsClient(clientIdentifier: string): void {
  connectedSseClients.delete(clientIdentifier);
}

export function broadcastEventToAllConnectedClients(eventType: string, eventPayload: object): void {
  const serializedEventData = JSON.stringify(eventPayload);
  const disconnectedClientIds: string[] = [];

  for (const [clientId, registeredClient] of connectedSseClients) {
    try {
      registeredClient.writeEventCallback(eventType, serializedEventData);
    } catch {
      disconnectedClientIds.push(clientId);
    }
  }

  for (const disconnectedId of disconnectedClientIds) {
    connectedSseClients.delete(disconnectedId);
  }
}

export function broadcastVideoEnhancementJobStateUpdated(updatedJobData: object): void {
  broadcastEventToAllConnectedClients('video_enhancement_job_state_updated', updatedJobData);
}

export function broadcastProcessingLogEntryEmitted(
  logEntryLevel: string,
  logEntryMessage: string,
  relatedEnhancementJobId: number | null = null
): void {
  broadcastEventToAllConnectedClients('processing_log_entry_emitted', {
    logEntryTimestamp: new Date().toLocaleTimeString('pt-BR', { hour12: false }),
    logEntryLevel,
    logEntryMessage,
    relatedEnhancementJobId,
  });
}

export function broadcastHardwareResourceStatsUpdated(hardwareStats: object): void {
  broadcastEventToAllConnectedClients('hardware_resource_stats_updated', hardwareStats);
}

export function broadcastConnectionHeartbeatPing(): void {
  broadcastEventToAllConnectedClients('connection_heartbeat_ping', {
    serverTimestamp: new Date().toISOString(),
  });
}

export function getConnectedClientCount(): number {
  return connectedSseClients.size;
}
