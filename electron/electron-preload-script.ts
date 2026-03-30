// Minimal preload — no heavy IPC needed since all communication goes through Next.js HTTP
import { contextBridge } from 'electron';

contextBridge.exposeInMainWorld('electronApi', {
  isElectron: true,
});
