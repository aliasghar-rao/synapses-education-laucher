import { crashLogger } from './crashLogger';

export interface HealthCheckResult {
  healthy: boolean;
  checks: {
    [key: string]: {
      status: 'ok' | 'warning' | 'error';
      message: string;
      details?: any;
    };
  };
  timestamp: string;
}

export class HealthCheck {
  async perform(): Promise<HealthCheckResult> {
    crashLogger.logStartupStep('Performing health check');

    const result: HealthCheckResult = {
      healthy: true,
      checks: {},
      timestamp: new Date().toISOString()
    };

    // Check process health
    try {
      const memUsage = process.memoryUsage();
      const heapUsedPercent = (memUsage.heapUsed / memUsage.heapTotal) * 100;
      
      result.checks.memory = {
        status: heapUsedPercent > 90 ? 'warning' : 'ok',
        message: `Heap usage: ${heapUsedPercent.toFixed(2)}%`,
        details: {
          heapUsed: Math.round(memUsage.heapUsed / 1024 / 1024),
          heapTotal: Math.round(memUsage.heapTotal / 1024 / 1024),
          rss: Math.round(memUsage.rss / 1024 / 1024),
          external: Math.round(memUsage.external / 1024 / 1024)
        }
      };
    } catch (error) {
      result.checks.memory = {
        status: 'error',
        message: 'Failed to check memory',
        details: error
      };
      result.healthy = false;
    }

    // Check uptime
    try {
      const uptimeSeconds = process.uptime();
      result.checks.uptime = {
        status: 'ok',
        message: `Uptime: ${uptimeSeconds.toFixed(2)}s`,
        details: { seconds: uptimeSeconds }
      };
    } catch (error) {
      result.checks.uptime = {
        status: 'error',
        message: 'Failed to check uptime',
        details: error
      };
    }

    // Check event loop lag
    try {
      const eventLoopLag = await this.measureEventLoopLag();
      result.checks.eventLoop = {
        status: eventLoopLag > 100 ? 'warning' : 'ok',
        message: `Event loop lag: ${eventLoopLag}ms`,
        details: { lag: eventLoopLag }
      };
    } catch (error) {
      result.checks.eventLoop = {
        status: 'error',
        message: 'Failed to measure event loop lag',
        details: error
      };
    }

    // Check for warnings
    const hasWarnings = Object.values(result.checks).some(c => c.status === 'warning');
    const hasErrors = Object.values(result.checks).some(c => c.status === 'error');

    result.healthy = !hasErrors;

    crashLogger.logStartupStep('Health check complete', result);

    return result;
  }

  private measureEventLoopLag(): Promise<number> {
    return new Promise((resolve) => {
      const start = Date.now();
      setImmediate(() => {
        const lag = Date.now() - start;
        resolve(lag);
      });
    });
  }

  async monitorContinuously(intervalMs: number = 30000): Promise<void> {
    setInterval(async () => {
      const result = await this.perform();
      
      if (!result.healthy) {
        console.warn('Health check failed:', result);
        crashLogger.logStartupStep('Health check warning', result);
      }
    }, intervalMs);
  }
}

export const healthCheck = new HealthCheck();
