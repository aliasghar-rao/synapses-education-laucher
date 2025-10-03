import * as fs from 'fs';
import * as path from 'path';
import { app } from 'electron';

export class CrashLogger {
  private logDir: string;
  private crashLogPath: string;
  private startupLogPath: string;

  constructor() {
    // Create logs directory in user data
    this.logDir = app ? path.join(app.getPath('userData'), 'logs') : path.join(process.cwd(), 'logs');
    this.crashLogPath = path.join(this.logDir, 'crash.log');
    this.startupLogPath = path.join(this.logDir, 'startup.log');
    this.initializeLogDirectory();
  }

  private initializeLogDirectory(): void {
    try {
      if (!fs.existsSync(this.logDir)) {
        fs.mkdirSync(this.logDir, { recursive: true });
      }
    } catch (error) {
      console.error('Failed to create log directory:', error);
    }
  }

  logStartupStep(step: string, details?: any): void {
    const timestamp = new Date().toISOString();
    const logEntry = `[${timestamp}] STARTUP: ${step}\n${details ? JSON.stringify(details, null, 2) : ''}\n`;
    
    try {
      fs.appendFileSync(this.startupLogPath, logEntry);
      console.log(`✓ ${step}`);
    } catch (error) {
      console.error('Failed to write startup log:', error);
    }
  }

  logCrash(error: Error, context?: string): void {
    const timestamp = new Date().toISOString();
    const crashReport = {
      timestamp,
      context: context || 'Unknown',
      error: {
        name: error.name,
        message: error.message,
        stack: error.stack,
      },
      platform: process.platform,
      arch: process.arch,
      nodeVersion: process.version,
      electronVersion: process.versions.electron,
      appVersion: app?.getVersion() || 'unknown',
      env: {
        DEBUG: process.env.DEBUG,
        NODE_ENV: process.env.NODE_ENV,
      }
    };

    const logEntry = `\n${'='.repeat(80)}\n${JSON.stringify(crashReport, null, 2)}\n${'='.repeat(80)}\n`;

    try {
      fs.appendFileSync(this.crashLogPath, logEntry);
      console.error('Crash logged to:', this.crashLogPath);
    } catch (writeError) {
      console.error('Failed to write crash log:', writeError);
    }
  }

  getLastCrash(): any | null {
    try {
      if (!fs.existsSync(this.crashLogPath)) {
        return null;
      }
      const content = fs.readFileSync(this.crashLogPath, 'utf-8');
      const crashes = content.split('='.repeat(80)).filter(s => s.trim());
      if (crashes.length === 0) return null;
      
      const lastCrash = crashes[crashes.length - 1];
      return JSON.parse(lastCrash.trim());
    } catch (error) {
      console.error('Failed to read crash log:', error);
      return null;
    }
  }

  clearLogs(): void {
    try {
      if (fs.existsSync(this.crashLogPath)) {
        fs.unlinkSync(this.crashLogPath);
      }
      if (fs.existsSync(this.startupLogPath)) {
        fs.unlinkSync(this.startupLogPath);
      }
      console.log('Logs cleared');
    } catch (error) {
      console.error('Failed to clear logs:', error);
    }
  }

  getLogDirectory(): string {
    return this.logDir;
  }
}

export const crashLogger = new CrashLogger();
