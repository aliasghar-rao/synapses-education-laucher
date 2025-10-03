# 🐛 Comprehensive Debugging Guide

This guide will help you diagnose and fix startup crashes in the Synapses Education Launcher.

## 🎯 Quick Diagnosis

### Step 1: Enable Debug Mode

```bash
npm run build && npm run start:debug
```

This opens DevTools and enables verbose logging.

### Step 2: Check What Failed

The app will automatically show you a debug page with:
- ✅ Passed diagnostics (green)
- ❌ Failed diagnostics (red)
- ⚠️ Health warnings (yellow)

## 📋 Common Crash Scenarios

### Scenario 1: App Crashes Before Window Opens

**Symptoms:**
- App exits immediately
- No window appears
- Terminal shows error

**Diagnosis:**
```bash
# Check startup log
cat ~/.config/synapses-education-launcher/logs/startup.log

# Check crash log
cat ~/.config/synapses-education-launcher/logs/crash.log
```

**Common Causes:**

#### 1. Display Server Not Available (Linux)
```
Error: Cannot open display
```

**Solution:**
```bash
# Check if display is available
echo $DISPLAY

# If empty, set it
export DISPLAY=:0

# Or use Xvfb for headless
Xvfb :99 -screen 0 1024x768x24 &
export DISPLAY=:99
npm start
```

#### 2. Electron Not Installed
```
Error: Cannot find module 'electron'
```

**Solution:**
```bash
rm -rf node_modules package-lock.json
npm install
```

#### 3. Permissions Issue
```
Error: EACCES: permission denied
```

**Solution:**
```bash
# Fix config directory permissions
chmod -R 755 ~/.config/synapses-education-launcher

# Or clear and recreate
rm -rf ~/.config/synapses-education-launcher
```

### Scenario 2: App Opens But Immediately Crashes

**Symptoms:**
- Window flashes briefly
- Immediately closes
- Error dialog may appear

**Diagnosis:**
Check the crash log for the error context.

**Common Causes:**

#### 1. GPU Process Crash
```
GPU process crashed
```

**Solution:**
```bash
# Disable GPU acceleration
npm start -- --disable-gpu --disable-software-rasterizer
```

Or add to main.ts:
```typescript
app.disableHardwareAcceleration();
```

#### 2. Renderer Process Crash
```
Renderer process crashed
```

**Solution:**
Check the renderer console (DevTools) for JavaScript errors. Common issues:
- Missing preload script
- CSP violations
- Failed resource loading

#### 3. Uncaught Exception in Startup
```
Uncaught Exception: ...
```

**Solution:**
The crash log will show the exact error and stack trace. Debug from there.

### Scenario 3: App Hangs on Startup

**Symptoms:**
- Window appears but is unresponsive
- Loading forever
- CPU usage high

**Diagnosis:**
```bash
# Run with performance profiling
npm start -- --enable-logging --trace-warnings
```

**Common Causes:**

#### 1. Infinite Loop in Startup Code
Check `startup.log` to see which step it's stuck on.

#### 2. Deadlock in IPC
Check if IPC handlers are waiting on each other.

#### 3. Resource Loading Timeout
Check if external resources (URLs, files) are timing out.

**Solution:**
Add timeout to resource loading:
```typescript
const timeout = setTimeout(() => {
  throw new Error('Startup timeout');
}, 10000);

// Clear timeout when startup completes
clearTimeout(timeout);
```

## 🔬 Advanced Debugging

### Enable All Electron Logging

```bash
DEBUG=true ELECTRON_ENABLE_LOGGING=1 npm start -- --enable-logging --v=1 2>&1 | tee electron.log
```

### Memory Profiling

```bash
# Run with memory profiling
node --inspect dist/main.js

# Or in package.json
"start:profile": "node --inspect-brk dist/main.js"
```

Then open `chrome://inspect` in Chrome.

### Trace Warnings and Deprecations

```bash
node --trace-warnings --trace-deprecation dist/main.js
```

### Network Debugging

If app makes network requests on startup:

```bash
# Set proxy for debugging
export HTTP_PROXY=http://localhost:8888
export HTTPS_PROXY=http://localhost:8888
npm start
```

Use Burp Suite or Charles Proxy to inspect traffic.

## 🛠️ Debugging Tools

### 1. DevTools Console
Access via:
- Debug mode: Opens automatically
- Manual: `Ctrl+Shift+I` (Linux/Windows) or `Cmd+Opt+I` (Mac)

### 2. Startup Log Analysis

```bash
# Show startup sequence
grep "STARTUP:" ~/.config/synapses-education-launcher/logs/startup.log

# Show only errors
grep -i "error\|fail" ~/.config/synapses-education-launcher/logs/startup.log

# Show last 20 lines
tail -20 ~/.config/synapses-education-launcher/logs/startup.log
```

### 3. Crash Pattern Analysis

```bash
# Count crash occurrences by context
grep -o "\"context\": \"[^\"]*\"" ~/.config/synapses-education-launcher/logs/crash.log | sort | uniq -c
```

### 4. System Resource Monitoring

```bash
# Watch CPU and memory during startup
watch -n 0.5 'ps aux | grep electron'

# Or use htop
htop -p $(pgrep electron)
```

## 🎛️ Debug Configuration

### Enable Specific Debug Features

Edit `src/main.ts` to customize:

```typescript
// Enable source maps
process.env.ELECTRON_ENABLE_STACK_DUMPING = 'true';

// Enable more verbose logging
app.commandLine.appendSwitch('enable-logging');
app.commandLine.appendSwitch('v', '1');

// Disable features that might cause issues
app.disableHardwareAcceleration();
app.commandLine.appendSwitch('disable-gpu');
app.commandLine.appendSwitch('disable-software-rasterizer');
```

### Add Custom Diagnostics

Add to `startupDiagnostics.ts`:

```typescript
private async checkCustomDependency(): Promise<void> {
  try {
    // Your custom check here
    const result = await someCheck();
    
    this.results.push({
      name: 'Custom Check',
      passed: result.success,
      message: result.message
    });
  } catch (error) {
    this.results.push({
      name: 'Custom Check',
      passed: false,
      message: 'Check failed',
      error
    });
  }
}
```

## 📊 Diagnostic Interpretation

### Understanding Diagnostic Results

| Check | Failure Impact | Fix Priority |
|-------|----------------|--------------|
| Node Version | Critical - May not start | High |
| Electron Version | Critical - May not start | High |
| File System Access | Critical - Can't save data | High |
| User Data Directory | High - Can't persist settings | High |
| Display Server | Critical on Linux | High |
| Memory | Medium - May crash later | Medium |
| Disk Space | Low - Warnings only | Low |

### Understanding Health Status

| Metric | OK Range | Warning Range | Action Required |
|--------|----------|---------------|-----------------|
| Heap Usage | 0-80% | 80-90% | >90% |
| Event Loop Lag | 0-50ms | 50-100ms | >100ms |
| Memory RSS | <500MB | 500-1000MB | >1000MB |

## 🔄 Recovery Procedures

### Full Reset

```bash
# Stop all instances
pkill -9 electron

# Clear all app data
rm -rf ~/.config/synapses-education-launcher

# Reinstall dependencies
rm -rf node_modules package-lock.json
npm install

# Rebuild
npm run build

# Start fresh
npm start
```

### Partial Reset (Keep Logs)

```bash
# Move logs to backup
mv ~/.config/synapses-education-launcher/logs ~/synapses-logs-backup

# Clear app data
rm -rf ~/.config/synapses-education-launcher

# Restore logs
mkdir -p ~/.config/synapses-education-launcher/logs
mv ~/synapses-logs-backup/* ~/.config/synapses-education-launcher/logs/
```

### Downgrade Recovery

If a new version is crashing:

```bash
# Checkout previous version
git log --oneline
git checkout <previous-working-commit>

# Rebuild
npm install
npm run build
npm start
```

## 📞 Getting Help

When reporting issues, include:

1. **System Info:**
```bash
npm run build && node -e "console.log(process.platform, process.arch, process.version)"
```

2. **Logs:**
```bash
cat ~/.config/synapses-education-launcher/logs/crash.log
cat ~/.config/synapses-education-launcher/logs/startup.log
```

3. **Diagnostic Output:**
Run in debug mode and screenshot the diagnostic page.

4. **Reproduction Steps:**
Exact commands that cause the crash.

## 🎓 Best Practices

1. **Always run in debug mode first** when troubleshooting
2. **Check logs before and after** each attempted fix
3. **Make one change at a time** to isolate the issue
4. **Document what worked** for future reference
5. **Keep backups** of working configurations

## 🔗 Useful Resources

- [Electron Debugging Guide](https://www.electronjs.org/docs/latest/tutorial/debugging-main-process)
- [Node.js Debugging Guide](https://nodejs.org/en/docs/guides/debugging-getting-started/)
- [Chrome DevTools](https://developers.google.com/web/tools/chrome-devtools)
