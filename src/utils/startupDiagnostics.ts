import * as fs from 'fs';
import * as path from 'path';
import { app } from 'electron';
import { crashLogger } from './crashLogger';

export interface DiagnosticResult {
  name: string;
  passed: boolean;
  message: string;
  error?: any;
}

export class StartupDiagnostics {
  private results: DiagnosticResult[] = [];

  async runAll(): Promise<DiagnosticResult[]> {
    crashLogger.logStartupStep('Running startup diagnostics');

    this.results = [];

    await this.checkNodeVersion();
    await this.checkElectronVersion();
    await this.checkFileSystemAccess();
    await this.checkUserDataDirectory();
    await this.checkDisplayServer();
    await this.checkMemory();
    await this.checkDiskSpace();

    const allPassed = this.results.every(r => r.passed);
    crashLogger.logStartupStep('Diagnostics complete', {
      passed: allPassed,
      results: this.results
    });

    return this.results;
  }

  private async checkNodeVersion(): Promise<void> {
    try {
      const version = process.version;
      const major = parseInt(version.split('.')[0].substring(1));
      const passed = major >= 16;
      
      this.results.push({
        name: 'Node Version',
        passed,
        message: `Node.js version: ${version} ${passed ? '✓' : '✗ (requires >= 16)'}`
      });
    } catch (error) {
      this.results.push({
        name: 'Node Version',
        passed: false,
        message: 'Failed to check Node version',
        error
      });
    }
  }

  private async checkElectronVersion(): Promise<void> {
    try {
      const version = process.versions.electron;
      this.results.push({
        name: 'Electron Version',
        passed: !!version,
        message: `Electron version: ${version || 'not detected'}`
      });
    } catch (error) {
      this.results.push({
        name: 'Electron Version',
        passed: false,
        message: 'Failed to check Electron version',
        error
      });
    }
  }

  private async checkFileSystemAccess(): Promise<void> {
    try {
      const testPath = path.join(app.getPath('temp'), 'synapses-test.tmp');
      fs.writeFileSync(testPath, 'test');
      fs.unlinkSync(testPath);
      
      this.results.push({
        name: 'File System Access',
        passed: true,
        message: 'File system read/write: OK'
      });
    } catch (error) {
      this.results.push({
        name: 'File System Access',
        passed: false,
        message: 'File system access denied',
        error
      });
    }
  }

  private async checkUserDataDirectory(): Promise<void> {
    try {
      const userDataPath = app.getPath('userData');
      
      if (!fs.existsSync(userDataPath)) {
        fs.mkdirSync(userDataPath, { recursive: true });
      }

      const canWrite = fs.existsSync(userDataPath);
      
      this.results.push({
        name: 'User Data Directory',
        passed: canWrite,
        message: `User data path: ${userDataPath} ${canWrite ? '✓' : '✗'}`
      });
    } catch (error) {
      this.results.push({
        name: 'User Data Directory',
        passed: false,
        message: 'Failed to access user data directory',
        error
      });
    }
  }

  private async checkDisplayServer(): Promise<void> {
    try {
      const platform = process.platform;
      
      if (platform === 'linux') {
        const display = process.env.DISPLAY || process.env.WAYLAND_DISPLAY;
        const passed = !!display;
        
        this.results.push({
          name: 'Display Server',
          passed,
          message: passed 
            ? `Display: ${display}` 
            : 'No DISPLAY or WAYLAND_DISPLAY environment variable found'
        });
      } else {
        this.results.push({
          name: 'Display Server',
          passed: true,
          message: `Platform: ${platform} (display check not required)`
        });
      }
    } catch (error) {
      this.results.push({
        name: 'Display Server',
        passed: false,
        message: 'Failed to check display server',
        error
      });
    }
  }

  private async checkMemory(): Promise<void> {
    try {
      const memoryUsage = process.memoryUsage();
      const heapUsedMB = Math.round(memoryUsage.heapUsed / 1024 / 1024);
      const heapTotalMB = Math.round(memoryUsage.heapTotal / 1024 / 1024);
      
      this.results.push({
        name: 'Memory',
        passed: true,
        message: `Heap: ${heapUsedMB}MB / ${heapTotalMB}MB`
      });
    } catch (error) {
      this.results.push({
        name: 'Memory',
        passed: false,
        message: 'Failed to check memory usage',
        error
      });
    }
  }

  private async checkDiskSpace(): Promise<void> {
    try {
      const userDataPath = app.getPath('userData');
      const stats = fs.statfsSync ? fs.statfsSync(userDataPath) : null;
      
      if (stats) {
        const availableGB = Math.round((stats.bavail * stats.bsize) / 1024 / 1024 / 1024);
        const passed = availableGB > 0.1; // At least 100MB
        
        this.results.push({
          name: 'Disk Space',
          passed,
          message: `Available: ${availableGB}GB ${passed ? '✓' : '✗'}`
        });
      } else {
        this.results.push({
          name: 'Disk Space',
          passed: true,
          message: 'Disk space check not available on this platform'
        });
      }
    } catch (error) {
      this.results.push({
        name: 'Disk Space',
        passed: true,
        message: 'Could not check disk space (non-critical)'
      });
    }
  }

  getResults(): DiagnosticResult[] {
    return this.results;
  }

  hasFailures(): boolean {
    return this.results.some(r => !r.passed);
  }
}
