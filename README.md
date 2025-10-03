# Synapses Education Launcher

An Electron-based education launcher with comprehensive post-creation debugging mechanisms.

## 🐛 Debugging Features

This application includes a robust debugging system to help diagnose and resolve startup crashes:

### 1. **Crash Logger** (`src/utils/crashLogger.ts`)
- Automatically logs all crashes to disk
- Captures full error stack traces
- Records system information at time of crash
- Logs startup sequence for debugging initialization issues

### 2. **Startup Diagnostics** (`src/utils/startupDiagnostics.ts`)
Automatically checks:
- ✓ Node.js version compatibility
- ✓ Electron version
- ✓ File system access
- ✓ User data directory permissions
- ✓ Display server (Linux)
- ✓ Memory availability
- ✓ Disk space

### 3. **Global Error Handler** (`src/utils/errorHandler.ts`)
Catches and logs:
- Uncaught exceptions
- Unhandled promise rejections
- GPU process crashes
- Renderer process crashes
- Child process failures

### 4. **Health Check System** (`src/utils/healthCheck.ts`)
Monitors:
- Memory usage
- Event loop lag
- Process uptime
- Continuous health monitoring in debug mode

## 🚀 Quick Start

### Installation

```bash
npm install
```

### Running the Application

**Normal Mode:**
```bash
npm run build
npm start
```

**Debug Mode (recommended for troubleshooting):**
```bash
npm run build
npm run start:debug
```

### Development Mode

```bash
npm run dev
```

## 📋 Debugging a Startup Crash

If your app crashes immediately on startup, follow these steps:

### Step 1: Run in Debug Mode
```bash
npm run start:debug
```

This will:
- Open DevTools automatically
- Show verbose logging
- Display detailed error messages
- Enable crash simulation tools

### Step 2: Check the Logs

Logs are stored in:
- **Linux:** `~/.config/synapses-education-launcher/logs/`
- **Windows:** `%APPDATA%\synapses-education-launcher\logs\`
- **macOS:** `~/Library/Application Support/synapses-education-launcher/logs/`

Log files:
- `startup.log` - Step-by-step startup sequence
- `crash.log` - Detailed crash reports with stack traces

### Step 3: View Diagnostics

When the app starts (even if it crashes), it will:
1. Run all diagnostic checks
2. Display a debug page showing system status
3. Show the last crash report if available

### Step 4: Common Issues and Fixes

#### Issue: Display Server Error (Linux)
```
Error: No DISPLAY or WAYLAND_DISPLAY environment variable
```
**Fix:**
```bash
export DISPLAY=:0
npm run start:debug
```

#### Issue: Permission Errors
```
Error: EACCES: permission denied
```
**Fix:**
```bash
# Linux/Mac
sudo chown -R $USER ~/.config/synapses-education-launcher

# Or run with proper permissions
```

#### Issue: GPU Process Crashed
```
Error: GPU process crashed
```
**Fix:**
```bash
# Disable GPU acceleration
npm start -- --disable-gpu
```

#### Issue: Out of Memory
**Fix:** Increase Node.js memory limit:
```bash
export NODE_OPTIONS="--max-old-space-size=4096"
npm start
```

## 🔍 Debug API

The app exposes several debugging functions via IPC:

```javascript
// Get system diagnostics
await window.electronAPI.getDiagnostics()

// Get current health status
await window.electronAPI.getHealth()

// Get last crash report
await window.electronAPI.getLastCrash()

// Clear all logs
await window.electronAPI.clearLogs()

// Get log directory path
await window.electronAPI.getLogDirectory()

// Simulate a crash (debug mode only)
await window.electronAPI.simulateCrash()
```

## 📊 Monitoring

### Continuous Health Monitoring

In debug mode, the app automatically monitors:
- Memory usage every 30 seconds
- Event loop performance
- System resources

Warnings are logged when:
- Heap usage exceeds 90%
- Event loop lag exceeds 100ms

## 🛠️ Building for Production

```bash
npm run build
npm run dist
```

**Note:** Debug features are automatically disabled in production builds unless `DEBUG=true` is set.

## 📝 Environment Variables

- `DEBUG=true` - Enable debug mode with verbose logging
- `NODE_ENV=production` - Production mode (disables some debug features)

## 🔧 Troubleshooting Commands

```bash
# Check if TypeScript compiles
npm run build

# View recent logs
cat ~/.config/synapses-education-launcher/logs/startup.log

# Clear all app data (including logs)
rm -rf ~/.config/synapses-education-launcher

# Run with Electron debug flags
npm start -- --enable-logging --v=1
```

## 📖 Architecture

```
src/
├── main.ts                      # Main process entry point
├── preload.ts                   # Preload script for IPC
└── utils/
    ├── crashLogger.ts           # Crash logging system
    ├── errorHandler.ts          # Global error handler
    ├── startupDiagnostics.ts    # Startup checks
    └── healthCheck.ts           # Health monitoring
```

## 🤝 Contributing

When reporting crashes, please include:
1. Contents of `crash.log` and `startup.log`
2. Output from running with `npm run start:debug`
3. System information (OS, Node version, Electron version)

## 📄 License

MIT
