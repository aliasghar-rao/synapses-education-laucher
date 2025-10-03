# 🚀 Post-App Creation Debugging Features

This document describes the comprehensive debugging mechanism built into the Synapses Education Launcher.

## 📋 Overview

The debugging system is designed to catch, log, and help diagnose startup crashes and runtime issues. It consists of multiple layers that work together to provide detailed insights into application health.

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────┐
│                  Main Process                       │
│  ┌───────────────────────────────────────────────┐ │
│  │         Error Handler (Global)                │ │
│  │  • Uncaught Exceptions                        │ │
│  │  • Unhandled Rejections                       │ │
│  │  • GPU/Renderer Crashes                       │ │
│  └───────────────────────────────────────────────┘ │
│                        ▼                            │
│  ┌───────────────────────────────────────────────┐ │
│  │          Crash Logger                         │ │
│  │  • File-based logging                         │ │
│  │  • Structured crash reports                   │ │
│  │  • Startup sequence tracking                  │ │
│  └───────────────────────────────────────────────┘ │
│                        ▼                            │
│  ┌───────────────────────────────────────────────┐ │
│  │      Startup Diagnostics                      │ │
│  │  • Environment checks                         │ │
│  │  • Dependency validation                      │ │
│  │  • Permission verification                    │ │
│  └───────────────────────────────────────────────┘ │
│                        ▼                            │
│  ┌───────────────────────────────────────────────┐ │
│  │         Health Monitor                        │ │
│  │  • Memory usage                               │ │
│  │  • Event loop lag                             │ │
│  │  • Continuous monitoring                      │ │
│  └───────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────┘
```

## 🔍 Core Components

### 1. Crash Logger (`src/utils/crashLogger.ts`)

**Purpose:** Captures and persists all crash information to disk.

**Features:**
- ✅ Automatic crash log creation in user data directory
- ✅ Detailed error stack traces
- ✅ System information capture (platform, arch, versions)
- ✅ Environment variable logging
- ✅ Startup sequence tracking
- ✅ Historical crash retrieval

**API:**
```typescript
// Log a startup step
crashLogger.logStartupStep('Initializing window', { width: 800, height: 600 });

// Log a crash
crashLogger.logCrash(error, 'Window creation');

// Get last crash
const lastCrash = crashLogger.getLastCrash();

// Clear all logs
crashLogger.clearLogs();
```

**Log Location:**
- Linux: `~/.config/synapses-education-launcher/logs/`
- Windows: `%APPDATA%\synapses-education-launcher\logs\`
- macOS: `~/Library/Application Support/synapses-education-launcher/logs/`

### 2. Startup Diagnostics (`src/utils/startupDiagnostics.ts`)

**Purpose:** Validates environment before full application startup.

**Checks Performed:**

| Check | Description | Critical? |
|-------|-------------|-----------|
| Node Version | Ensures Node.js >= 16 | ✅ Yes |
| Electron Version | Verifies Electron installation | ✅ Yes |
| File System Access | Tests read/write permissions | ✅ Yes |
| User Data Directory | Validates app data location | ✅ Yes |
| Display Server | Checks DISPLAY/WAYLAND (Linux) | ⚠️ Linux only |
| Memory | Reports available memory | ℹ️ Informational |
| Disk Space | Checks available disk space | ℹ️ Informational |

**Usage:**
```typescript
const diagnostics = new StartupDiagnostics();
const results = await diagnostics.runAll();

if (diagnostics.hasFailures()) {
  // Handle failures
}
```

### 3. Global Error Handler (`src/utils/errorHandler.ts`)

**Purpose:** Catches all unhandled errors and prevents silent failures.

**Handles:**
- ✅ `uncaughtException` - Any uncaught error in Node.js
- ✅ `unhandledRejection` - Promises without catch handlers
- ✅ `warning` - Node.js process warnings
- ✅ `gpu-process-crashed` - GPU renderer failures
- ✅ `renderer-process-crashed` - Web content crashes
- ✅ `child-process-gone` - Child process termination

**Features:**
- Shows user-friendly error dialogs
- Includes stack traces in debug mode
- Points users to log directory
- Attempts graceful shutdown on critical errors

**Initialization:**
```typescript
import { errorHandler } from './utils/errorHandler';
errorHandler.initialize();
```

### 4. Health Check System (`src/utils/healthCheck.ts`)

**Purpose:** Monitors application health during runtime.

**Metrics Monitored:**

| Metric | Threshold | Action |
|--------|-----------|--------|
| Heap Usage | > 90% | Warning logged |
| Event Loop Lag | > 100ms | Warning logged |
| Process Uptime | N/A | Informational |
| RSS Memory | > 1GB | Warning logged |

**Features:**
- One-time health checks on demand
- Continuous monitoring (configurable interval)
- Detailed metrics collection
- Integration with crash logger

**Usage:**
```typescript
import { healthCheck } from './utils/healthCheck';

// Single check
const result = await healthCheck.perform();

// Continuous monitoring (every 30 seconds)
await healthCheck.monitorContinuously(30000);
```

## 🎮 User-Facing Features

### Debug Dashboard

The application includes a built-in debug dashboard that displays:

1. **System Status** - Overall health indicator
2. **Diagnostic Results** - All pre-flight checks with pass/fail status
3. **Health Metrics** - Real-time performance metrics
4. **Last Crash Report** - Details of previous crashes (if any)
5. **System Information** - Platform, versions, and environment
6. **Debug Actions** - Buttons to refresh, clear logs, etc.

**Access:**
- Automatically shown if no `index.html` exists
- Available in debug mode: `npm run start:debug`

### IPC API

The renderer process can access debugging features via IPC:

```javascript
// Get diagnostic results
const diagnostics = await window.electronAPI.getDiagnostics();

// Get health status
const health = await window.electronAPI.getHealth();

// Get last crash
const crash = await window.electronAPI.getLastCrash();

// Clear logs
await window.electronAPI.clearLogs();

// Get log directory
const logDir = await window.electronAPI.getLogDirectory();

// Simulate crash (debug mode only)
await window.electronAPI.simulateCrash();
```

## 🛠️ CLI Tools

### Diagnostic Script

**Command:** `npm run diagnose`

**Features:**
- Checks Node.js and npm installation
- Verifies project setup (node_modules, build)
- Tests display server (Linux)
- Checks file permissions
- Examines system resources
- Attempts to run the app in debug mode
- Shows crash reports if available

**Output:**
- Color-coded status indicators (✓ green, ✗ red)
- Actionable suggestions for fixing issues
- Links to relevant documentation

### Debug Mode

**Command:** `npm run start:debug`

**Features:**
- Sets `DEBUG=true` environment variable
- Opens DevTools automatically
- Enables verbose logging
- Shows detailed error messages
- Enables crash simulation
- Activates continuous health monitoring

## 📊 Logging Strategy

### Log Files

1. **startup.log**
   - Contains step-by-step startup sequence
   - Timestamps for each operation
   - Includes diagnostic results

2. **crash.log**
   - Structured crash reports in JSON
   - Full error stack traces
   - System context at time of crash
   - Separated by dividers for readability

### Log Format

```json
{
  "timestamp": "2025-10-03T10:15:30.000Z",
  "context": "Window creation",
  "error": {
    "name": "Error",
    "message": "Failed to create window",
    "stack": "Error: Failed to create window\n    at ..."
  },
  "platform": "linux",
  "arch": "x64",
  "nodeVersion": "v18.17.0",
  "electronVersion": "27.0.0",
  "appVersion": "1.0.0",
  "env": {
    "DEBUG": "true",
    "NODE_ENV": "development"
  }
}
```

## 🔄 Startup Flow

```mermaid
graph TD
    A[App Start] --> B[Initialize Error Handlers]
    B --> C[Wait for App Ready]
    C --> D[Run Diagnostics]
    D --> E{All Checks Passed?}
    E -->|Yes| F[Perform Health Check]
    E -->|No| G[Log Failures]
    G --> H{Critical Failure?}
    H -->|Yes| I[Show Error Dialog & Exit]
    H -->|No| F
    F --> J[Setup IPC Handlers]
    J --> K[Create Main Window]
    K --> L{Debug Mode?}
    L -->|Yes| M[Open DevTools & Start Monitoring]
    L -->|No| N[Normal Operation]
    M --> N
    N --> O[App Running]
```

## 🧪 Testing Crashes

In debug mode, you can simulate crashes to test the error handling:

```javascript
// From renderer process
await window.electronAPI.simulateCrash();
```

This will:
1. Trigger an uncaught exception
2. Activate the error handler
3. Create a crash log
4. Show an error dialog
5. Gracefully shut down the app

## 📈 Metrics and Monitoring

### Performance Metrics

The health check system tracks:

```typescript
{
  memory: {
    heapUsed: 45,      // MB
    heapTotal: 120,    // MB
    rss: 150,          // MB
    external: 5        // MB
  },
  eventLoop: {
    lag: 12            // milliseconds
  },
  uptime: 45.3         // seconds
}
```

### Warning Thresholds

- **High Heap Usage:** > 90% of heap total
- **Event Loop Lag:** > 100ms
- **Low Memory:** < 512MB available
- **Low Disk Space:** < 100MB available

## 🔐 Security Considerations

1. **Log Sanitization:** Sensitive data (tokens, passwords) should not be logged
2. **CSP Policies:** Content Security Policy prevents XSS in debug UI
3. **IPC Validation:** All IPC calls are validated and type-checked
4. **Production Mode:** Debug features are disabled in production by default

## 📚 Documentation

- **README.md** - Quick start and basic usage
- **DEBUGGING_GUIDE.md** - Comprehensive troubleshooting guide
- **FEATURES.md** - This document
- **Inline Comments** - All code is documented

## 🚀 Future Enhancements

Potential additions to the debugging system:

- [ ] Remote crash reporting
- [ ] Performance profiling integration
- [ ] Memory leak detection
- [ ] Automated crash analysis
- [ ] Email notifications for critical errors
- [ ] Integration with Sentry/Rollbar
- [ ] Network request logging
- [ ] Database query logging (if applicable)
- [ ] User session recording
- [ ] A/B test framework for fixes

## 🤝 Contributing

When adding new debugging features:

1. Follow the existing architecture
2. Add comprehensive logging
3. Update documentation
4. Test failure scenarios
5. Consider cross-platform compatibility

## 📄 License

Same as main project (MIT)
