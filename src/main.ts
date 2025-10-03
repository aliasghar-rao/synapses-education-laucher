import { app, BrowserWindow, ipcMain, dialog } from 'electron';
import * as path from 'path';
import { crashLogger } from './utils/crashLogger';
import { errorHandler } from './utils/errorHandler';
import { StartupDiagnostics } from './utils/startupDiagnostics';
import { healthCheck } from './utils/healthCheck';

// Enable debug mode via environment variable
const DEBUG_MODE = process.env.DEBUG === 'true';

class SynapsesEducationLauncher {
  private mainWindow: BrowserWindow | null = null;
  private diagnostics: StartupDiagnostics;

  constructor() {
    this.diagnostics = new StartupDiagnostics();
    this.initialize();
  }

  private async initialize(): Promise<void> {
    try {
      crashLogger.logStartupStep('Application initialization started', {
        debug: DEBUG_MODE,
        platform: process.platform,
        arch: process.arch,
        version: app.getVersion()
      });

      // Initialize error handlers FIRST
      errorHandler.initialize();

      // Wait for app to be ready
      await app.whenReady();
      crashLogger.logStartupStep('Electron app ready');

      // Run diagnostics
      const diagnosticResults = await this.diagnostics.runAll();
      
      if (this.diagnostics.hasFailures()) {
        const failures = diagnosticResults.filter(r => !r.passed);
        crashLogger.logStartupStep('Diagnostics failed', failures);
        
        if (DEBUG_MODE) {
          const message = `Startup diagnostics found issues:\n\n${
            failures.map(f => `❌ ${f.name}: ${f.message}`).join('\n')
          }`;
          
          dialog.showErrorBox('Diagnostics Failed', message);
        }
      }

      // Perform health check
      const health = await healthCheck.perform();
      if (!health.healthy) {
        crashLogger.logStartupStep('Health check warnings detected', health);
      }

      // Start continuous health monitoring in debug mode
      if (DEBUG_MODE) {
        healthCheck.monitorContinuously(30000);
      }

      // Setup IPC handlers
      this.setupIpcHandlers();

      // Create main window
      await this.createMainWindow();

      crashLogger.logStartupStep('Application started successfully');

    } catch (error) {
      crashLogger.logStartupStep('Startup failed', error);
      errorHandler.handleStartupError(error as Error, 'Application initialization');
    }
  }

  private setupIpcHandlers(): void {
    crashLogger.logStartupStep('Setting up IPC handlers');

    // Get diagnostics
    ipcMain.handle('get-diagnostics', async () => {
      return this.diagnostics.getResults();
    });

    // Get health status
    ipcMain.handle('get-health', async () => {
      return await healthCheck.perform();
    });

    // Get last crash
    ipcMain.handle('get-last-crash', () => {
      return crashLogger.getLastCrash();
    });

    // Clear logs
    ipcMain.handle('clear-logs', () => {
      crashLogger.clearLogs();
      return { success: true };
    });

    // Get log directory
    ipcMain.handle('get-log-directory', () => {
      return crashLogger.getLogDirectory();
    });

    // Simulate crash (debug only)
    if (DEBUG_MODE) {
      ipcMain.handle('simulate-crash', () => {
        throw new Error('Simulated crash for testing');
      });
    }
  }

  private async createMainWindow(): Promise<void> {
    crashLogger.logStartupStep('Creating main window');

    this.mainWindow = new BrowserWindow({
      width: 1200,
      height: 800,
      webPreferences: {
        nodeIntegration: false,
        contextIsolation: true,
        preload: path.join(__dirname, 'preload.js')
      },
      show: false // Don't show until ready
    });

    // Show window when ready
    this.mainWindow.once('ready-to-show', () => {
      crashLogger.logStartupStep('Main window ready to show');
      this.mainWindow?.show();
    });

    // Handle window closed
    this.mainWindow.on('closed', () => {
      crashLogger.logStartupStep('Main window closed');
      this.mainWindow = null;
    });

    // Load the app
    try {
      // Try to load index.html if it exists
      const indexPath = path.join(__dirname, '../index.html');
      await this.mainWindow.loadFile(indexPath);
      crashLogger.logStartupStep('Loaded index.html');
    } catch (error) {
      // If no index.html, load a default debug page
      crashLogger.logStartupStep('No index.html found, loading debug page');
      await this.loadDebugPage();
    }

    // Open DevTools in debug mode
    if (DEBUG_MODE) {
      this.mainWindow.webContents.openDevTools();
    }
  }

  private async loadDebugPage(): Promise<void> {
    const diagnostics = this.diagnostics.getResults();
    const health = await healthCheck.perform();
    const lastCrash = crashLogger.getLastCrash();

    const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta http-equiv="Content-Security-Policy" content="default-src 'self'; style-src 'self' 'unsafe-inline';">
  <title>Synapses Education Launcher - Debug</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: #fff;
      padding: 40px;
      min-height: 100vh;
    }
    .container {
      max-width: 1200px;
      margin: 0 auto;
      background: rgba(255,255,255,0.1);
      backdrop-filter: blur(10px);
      border-radius: 20px;
      padding: 40px;
      box-shadow: 0 8px 32px rgba(0,0,0,0.3);
    }
    h1 { font-size: 2.5em; margin-bottom: 10px; }
    h2 { font-size: 1.8em; margin-top: 30px; margin-bottom: 15px; border-bottom: 2px solid rgba(255,255,255,0.3); padding-bottom: 10px; }
    .status { display: inline-block; padding: 5px 15px; border-radius: 20px; font-size: 0.9em; font-weight: bold; margin-bottom: 20px; }
    .status.ok { background: #10b981; }
    .status.warning { background: #f59e0b; }
    .status.error { background: #ef4444; }
    .check-item {
      background: rgba(255,255,255,0.1);
      padding: 15px;
      margin: 10px 0;
      border-radius: 10px;
      border-left: 4px solid;
    }
    .check-item.passed { border-left-color: #10b981; }
    .check-item.failed { border-left-color: #ef4444; }
    .check-name { font-weight: bold; margin-bottom: 5px; }
    .check-message { opacity: 0.9; font-size: 0.95em; }
    .crash-report {
      background: rgba(239, 68, 68, 0.2);
      padding: 20px;
      border-radius: 10px;
      border: 2px solid #ef4444;
      margin-top: 15px;
    }
    pre {
      background: rgba(0,0,0,0.3);
      padding: 15px;
      border-radius: 8px;
      overflow-x: auto;
      font-size: 0.85em;
      margin-top: 10px;
    }
    .info-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
      gap: 15px;
      margin-top: 15px;
    }
    .info-card {
      background: rgba(255,255,255,0.1);
      padding: 15px;
      border-radius: 10px;
    }
    .info-label { opacity: 0.8; font-size: 0.85em; margin-bottom: 5px; }
    .info-value { font-size: 1.2em; font-weight: bold; }
    button {
      background: rgba(255,255,255,0.2);
      border: 2px solid rgba(255,255,255,0.3);
      color: white;
      padding: 10px 20px;
      border-radius: 8px;
      cursor: pointer;
      font-size: 1em;
      margin: 5px;
      transition: all 0.3s;
    }
    button:hover {
      background: rgba(255,255,255,0.3);
      transform: translateY(-2px);
    }
  </style>
</head>
<body>
  <div class="container">
    <h1>🧠 Synapses Education Launcher</h1>
    <div class="status ${health.healthy ? 'ok' : 'error'}">
      ${health.healthy ? '✓ System Healthy' : '✗ System Issues Detected'}
    </div>

    <h2>📊 System Diagnostics</h2>
    ${diagnostics.map(check => `
      <div class="check-item ${check.passed ? 'passed' : 'failed'}">
        <div class="check-name">${check.passed ? '✓' : '✗'} ${check.name}</div>
        <div class="check-message">${check.message}</div>
      </div>
    `).join('')}

    <h2>💊 Health Status</h2>
    <div class="info-grid">
      ${Object.entries(health.checks).map(([key, check]) => `
        <div class="info-card">
          <div class="info-label">${key}</div>
          <div class="info-value">${check.message}</div>
          <div class="status ${check.status}">${check.status.toUpperCase()}</div>
        </div>
      `).join('')}
    </div>

    ${lastCrash ? `
    <h2>💥 Last Crash Report</h2>
    <div class="crash-report">
      <p><strong>Time:</strong> ${lastCrash.timestamp}</p>
      <p><strong>Context:</strong> ${lastCrash.context}</p>
      <p><strong>Error:</strong> ${lastCrash.error.message}</p>
      <pre>${lastCrash.error.stack}</pre>
    </div>
    ` : '<h2>✓ No Previous Crashes</h2>'}

    <h2>🔧 Debug Actions</h2>
    <button onclick="window.api.getLogs()">Open Log Directory</button>
    <button onclick="window.api.clearLogs()">Clear Logs</button>
    <button onclick="window.api.refresh()">Refresh Diagnostics</button>
    ${DEBUG_MODE ? '<button onclick="window.api.simulateCrash()">Simulate Crash</button>' : ''}

    <h2>ℹ️ System Information</h2>
    <pre>${JSON.stringify({
      platform: process.platform,
      arch: process.arch,
      nodeVersion: process.version,
      electronVersion: process.versions.electron,
      appVersion: app.getVersion(),
      debug: DEBUG_MODE
    }, null, 2)}</pre>
  </div>

  <script>
    window.api = {
      refresh: () => location.reload(),
      getLogs: async () => {
        const dir = await window.electronAPI.getLogDirectory();
        alert('Logs location: ' + dir);
      },
      clearLogs: async () => {
        await window.electronAPI.clearLogs();
        alert('Logs cleared');
        location.reload();
      },
      simulateCrash: async () => {
        if (confirm('This will crash the app. Continue?')) {
          await window.electronAPI.simulateCrash();
        }
      }
    };
  </script>
</body>
</html>`;

    await this.mainWindow?.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(html)}`);
  }
}

// Handle app lifecycle events
app.on('window-all-closed', () => {
  crashLogger.logStartupStep('All windows closed');
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  crashLogger.logStartupStep('App activated');
});

app.on('before-quit', () => {
  crashLogger.logStartupStep('App quitting');
});

// Start the application
new SynapsesEducationLauncher();
