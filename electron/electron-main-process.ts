import { app, BrowserWindow } from 'electron';
import { spawn } from 'node:child_process';
import type { ChildProcess } from 'node:child_process';
import path from 'node:path';
import http from 'node:http';

let mainApplicationWindow: BrowserWindow | null = null;
let nextJsServerProcess: ChildProcess | null = null;
let selectedServerPort = 0;

function findAvailableServerPort(): Promise<number> {
  return new Promise((resolve) => {
    const tempServer = http.createServer();
    tempServer.listen(0, () => {
      const address = tempServer.address();
      const port = typeof address === 'object' && address ? address.port : 3000;
      tempServer.close(() => resolve(port));
    });
  });
}

function waitForServerReadiness(serverPort: number, maxAttempts: number = 30): Promise<void> {
  return new Promise((resolve, reject) => {
    let attemptCount = 0;
    const healthCheckInterval = setInterval(() => {
      attemptCount++;
      http.get(`http://localhost:${serverPort}`, (response) => {
        if (response.statusCode === 200 || response.statusCode === 304) {
          clearInterval(healthCheckInterval);
          resolve();
        }
      }).on('error', () => {
        if (attemptCount >= maxAttempts) {
          clearInterval(healthCheckInterval);
          reject(new Error('Next.js server failed to start'));
        }
      });
    }, 1000);
  });
}

async function spawnNextJsStandaloneServer(): Promise<void> {
  selectedServerPort = await findAvailableServerPort();

  const standaloneServerPath = path.join(__dirname, '..', '.next', 'standalone', 'server.js');

  nextJsServerProcess = spawn('node', [standaloneServerPath], {
    env: {
      ...process.env,
      PORT: String(selectedServerPort),
      HOSTNAME: 'localhost',
    },
    stdio: 'inherit',
  });

  nextJsServerProcess.on('error', (error) => {
    console.error('Failed to start Next.js server:', error);
  });

  await waitForServerReadiness(selectedServerPort);
}

async function createMainApplicationWindow(): Promise<void> {
  mainApplicationWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 900,
    minHeight: 600,
    title: 'AI Video Enhancer',
    webPreferences: {
      preload: path.join(__dirname, 'electron-preload-script.js'),
      nodeIntegration: false,
      contextIsolation: true,
    },
  });

  await mainApplicationWindow.loadURL(`http://localhost:${selectedServerPort}`);

  mainApplicationWindow.on('closed', () => {
    mainApplicationWindow = null;
  });
}

app.on('ready', async () => {
  try {
    await spawnNextJsStandaloneServer();
    await createMainApplicationWindow();
  } catch (error) {
    console.error('Failed to initialize application:', error);
    app.quit();
  }
});

app.on('window-all-closed', () => {
  if (nextJsServerProcess) {
    nextJsServerProcess.kill();
    nextJsServerProcess = null;
  }
  app.quit();
});

app.on('before-quit', () => {
  if (nextJsServerProcess) {
    nextJsServerProcess.kill();
    nextJsServerProcess = null;
  }
});
