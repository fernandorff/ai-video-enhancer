import { app, BrowserWindow } from 'electron';
import { spawn } from 'node:child_process';
import type { ChildProcess } from 'node:child_process';
import path from 'node:path';
import fs from 'node:fs';
import http from 'node:http';

let mainApplicationWindow: BrowserWindow | null = null;
let nextJsServerProcess: ChildProcess | null = null;
let selectedServerPort = 0;

const isPackagedApplication = app.isPackaged;

function resolveStandaloneServerPath(): string {
  if (isPackagedApplication) {
    // When packaged, asarUnpack extracts to app.asar.unpacked/
    const unpackedPath = path.join(
      process.resourcesPath,
      'app.asar.unpacked',
      '.next',
      'standalone',
      'server.js'
    );
    if (fs.existsSync(unpackedPath)) return unpackedPath;

    // Fallback: try directly in resources
    const directPath = path.join(
      process.resourcesPath,
      '.next',
      'standalone',
      'server.js'
    );
    if (fs.existsSync(directPath)) return directPath;

    throw new Error(`Next.js server.js not found. Tried:\n  ${unpackedPath}\n  ${directPath}`);
  }

  // Development mode: server.js is in .next/standalone/ at project root
  return path.join(__dirname, '..', '.next', 'standalone', 'server.js');
}

function resolveStaticFilesDirectory(): string {
  if (isPackagedApplication) {
    const unpackedStaticPath = path.join(
      process.resourcesPath,
      'app.asar.unpacked',
      '.next',
      'static'
    );
    if (fs.existsSync(unpackedStaticPath)) return unpackedStaticPath;
    return path.join(process.resourcesPath, '.next', 'static');
  }
  return path.join(__dirname, '..', '.next', 'static');
}

function resolvePublicDirectory(): string {
  if (isPackagedApplication) {
    const unpackedPublicPath = path.join(
      process.resourcesPath,
      'app.asar.unpacked',
      'public'
    );
    if (fs.existsSync(unpackedPublicPath)) return unpackedPublicPath;
    return path.join(process.resourcesPath, 'public');
  }
  return path.join(__dirname, '..', 'public');
}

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

function waitForServerReadiness(serverPort: number, maxAttempts: number = 60): Promise<void> {
  return new Promise((resolve, reject) => {
    let attemptCount = 0;
    const healthCheckInterval = setInterval(() => {
      attemptCount++;
      http.get(`http://localhost:${serverPort}`, (response) => {
        if (response.statusCode && response.statusCode < 500) {
          clearInterval(healthCheckInterval);
          resolve();
        }
      }).on('error', () => {
        if (attemptCount >= maxAttempts) {
          clearInterval(healthCheckInterval);
          reject(new Error(`Next.js server failed to start after ${maxAttempts} attempts`));
        }
      });
    }, 1000);
  });
}

async function spawnNextJsStandaloneServer(): Promise<void> {
  selectedServerPort = await findAvailableServerPort();

  const standaloneServerPath = resolveStandaloneServerPath();
  const standaloneServerDirectory = path.dirname(standaloneServerPath);

  console.log(`[Electron] Starting Next.js server...`);
  console.log(`[Electron] Server path: ${standaloneServerPath}`);
  console.log(`[Electron] Port: ${selectedServerPort}`);
  console.log(`[Electron] Packaged: ${isPackagedApplication}`);

  // Next.js standalone needs .next/static and public to be available
  // Set up the correct paths via environment variables
  const staticFilesDir = resolveStaticFilesDirectory();
  const publicDir = resolvePublicDirectory();

  // Copy static files to standalone/.next/static if they don't exist there
  const standaloneStaticDir = path.join(standaloneServerDirectory, '.next', 'static');
  if (!fs.existsSync(standaloneStaticDir) && fs.existsSync(staticFilesDir)) {
    console.log(`[Electron] Linking static files from ${staticFilesDir}`);
    fs.mkdirSync(path.dirname(standaloneStaticDir), { recursive: true });
    try {
      fs.symlinkSync(staticFilesDir, standaloneStaticDir, 'junction');
    } catch {
      // If symlink fails (permissions), try copy
      copyDirectoryRecursive(staticFilesDir, standaloneStaticDir);
    }
  }

  // Same for public directory
  const standalonePublicDir = path.join(standaloneServerDirectory, 'public');
  if (!fs.existsSync(standalonePublicDir) && fs.existsSync(publicDir)) {
    console.log(`[Electron] Linking public files from ${publicDir}`);
    try {
      fs.symlinkSync(publicDir, standalonePublicDir, 'junction');
    } catch {
      copyDirectoryRecursive(publicDir, standalonePublicDir);
    }
  }

  // Electron's own binary runs the server, so the user does not need Node installed.
  nextJsServerProcess = spawn(process.execPath, [standaloneServerPath], {
    cwd: standaloneServerDirectory,
    env: {
      ...process.env,
      ELECTRON_RUN_AS_NODE: '1',
      APPLICATION_DATA_DIRECTORY: app.getPath('userData'),
      PORT: String(selectedServerPort),
      HOSTNAME: 'localhost',
      NODE_ENV: 'production',
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  nextJsServerProcess.stdout?.on('data', (data: Buffer) => {
    console.log(`[Next.js] ${data.toString().trim()}`);
  });

  nextJsServerProcess.stderr?.on('data', (data: Buffer) => {
    console.error(`[Next.js ERROR] ${data.toString().trim()}`);
  });

  nextJsServerProcess.on('error', (error) => {
    console.error('[Electron] Failed to start Next.js server:', error);
  });

  nextJsServerProcess.on('exit', (code) => {
    console.log(`[Electron] Next.js server exited with code ${code}`);
  });

  console.log(`[Electron] Waiting for server readiness...`);
  await waitForServerReadiness(selectedServerPort);
  console.log(`[Electron] Server ready at http://localhost:${selectedServerPort}`);
}

function copyDirectoryRecursive(source: string, destination: string): void {
  fs.mkdirSync(destination, { recursive: true });
  const entries = fs.readdirSync(source, { withFileTypes: true });
  for (const entry of entries) {
    const srcPath = path.join(source, entry.name);
    const destPath = path.join(destination, entry.name);
    if (entry.isDirectory()) {
      copyDirectoryRecursive(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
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
    console.error('[Electron] Failed to initialize application:', error);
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
