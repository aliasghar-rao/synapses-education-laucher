import { app, dialog } from 'electron';
import { crashLogger } from './crashLogger';

export class GlobalErrorHandler {
  private static instance: GlobalErrorHandler;

  private constructor() {}

  static getInstance(): GlobalErrorHandler {
    if (!GlobalErrorHandler.instance) {
      GlobalErrorHandler.instance = new GlobalErrorHandler();
    }
    return GlobalErrorHandler.instance;
  }

  initialize(): void {
    crashLogger.logStartupStep('Initializing global error handlers');

    // Handle uncaught exceptions
    process.on('uncaughtException', (error: Error) => {
      crashLogger.logCrash(error, 'Uncaught Exception');
      this.showErrorDialog('Uncaught Exception', error);
      
      // Attempt graceful shutdown
      setTimeout(() => {
        app.quit();
        process.exit(1);
      }, 1000);
    });

    // Handle unhandled promise rejections
    process.on('unhandledRejection', (reason: any) => {
      const error = reason instanceof Error ? reason : new Error(String(reason));
      crashLogger.logCrash(error, 'Unhandled Promise Rejection');
      this.showErrorDialog('Unhandled Promise Rejection', error);
    });

    // Handle warnings
    process.on('warning', (warning: Error) => {
      crashLogger.logStartupStep('Warning detected', {
        name: warning.name,
        message: warning.message,
        stack: warning.stack
      });
    });

    // Handle Electron-specific errors
    app.on('gpu-process-crashed', (event, killed) => {
      const error = new Error('GPU process crashed');
      crashLogger.logCrash(error, `GPU Process Crashed (killed: ${killed})`);
    });

    app.on('renderer-process-crashed', (event, webContents, killed) => {
      const error = new Error('Renderer process crashed');
      crashLogger.logCrash(error, `Renderer Process Crashed (killed: ${killed})`);
    });

    app.on('child-process-gone', (event, details) => {
      const error = new Error(`Child process gone: ${details.type}`);
      crashLogger.logCrash(error, `Child Process Gone - Reason: ${details.reason}`);
    });

    crashLogger.logStartupStep('Error handlers initialized successfully');
  }

  private showErrorDialog(title: string, error: Error): void {
    const isDebug = process.env.DEBUG === 'true';
    
    const message = isDebug
      ? `${error.message}\n\nStack:\n${error.stack}\n\nLogs: ${crashLogger.getLogDirectory()}`
      : `An error occurred: ${error.message}\n\nThe application will now close.\n\nLogs: ${crashLogger.getLogDirectory()}`;

    try {
      dialog.showErrorBox(title, message);
    } catch (dialogError) {
      console.error('Failed to show error dialog:', dialogError);
      console.error('Original error:', error);
    }
  }

  handleStartupError(error: Error, context: string): void {
    crashLogger.logCrash(error, `Startup Error: ${context}`);
    
    const lastCrash = crashLogger.getLastCrash();
    let message = `Failed to start: ${error.message}\n\n`;
    
    if (lastCrash) {
      message += `Last crash: ${lastCrash.timestamp}\n`;
      message += `Context: ${lastCrash.context}\n\n`;
    }
    
    message += `Log directory: ${crashLogger.getLogDirectory()}`;

    dialog.showErrorBox('Startup Failed', message);
    app.quit();
    process.exit(1);
  }
}

export const errorHandler = GlobalErrorHandler.getInstance();
