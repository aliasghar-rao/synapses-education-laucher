# ⚡ Quick Start Guide

Get the Synapses Education Launcher up and running in 3 minutes!

## 🎯 Prerequisites

- **Node.js** >= 16.x ([Download](https://nodejs.org/))
- **npm** (comes with Node.js)
- **Display server** (Linux users need X11 or Wayland)

## 📦 Installation

```bash
# 1. Clone the repository (if not already done)
git clone https://github.com/aliasghar-rao/synapses-education-laucher.git
cd synapses-education-laucher

# 2. Install dependencies
npm install

# 3. Build the application
npm run build
```

## 🚀 Running the App

### Normal Mode
```bash
npm start
```

### Debug Mode (Recommended for First Run)
```bash
npm run start:debug
```

This will:
- Open DevTools automatically
- Show detailed diagnostic information
- Enable verbose logging
- Display any issues clearly

## 🐛 If the App Crashes

### Step 1: Run Diagnostics
```bash
npm run diagnose
```

This automated tool will:
- Check your environment
- Verify dependencies
- Test file permissions
- Show system status
- Identify common issues

### Step 2: Check the Logs

Logs are saved to:
- **Linux:** `~/.config/synapses-education-launcher/logs/`
- **Windows:** `%APPDATA%\synapses-education-launcher\logs\`
- **macOS:** `~/Library/Application Support/synapses-education-launcher/logs/`

View the latest crash:
```bash
# Linux/Mac
cat ~/.config/synapses-education-launcher/logs/crash.log

# Or use the diagnose tool
npm run diagnose
```

## 🔧 Common Issues & Quick Fixes

### Issue: "Cannot open display" (Linux)

```bash
export DISPLAY=:0
npm start
```

### Issue: "EACCES: permission denied"

```bash
# Linux/Mac
chmod -R 755 ~/.config/synapses-education-launcher

# Or clear and restart
rm -rf ~/.config/synapses-education-launcher
npm start
```

### Issue: "electron: command not found"

```bash
# Reinstall dependencies
rm -rf node_modules package-lock.json
npm install
```

### Issue: "GPU process crashed"

```bash
npm start -- --disable-gpu
```

## 📚 Next Steps

- Read the full [README.md](README.md) for detailed documentation
- Check [DEBUGGING_GUIDE.md](DEBUGGING_GUIDE.md) for troubleshooting
- Explore [FEATURES.md](FEATURES.md) for debugging capabilities

## 🎓 Usage Tips

1. **Always use debug mode when troubleshooting:** `npm run start:debug`
2. **Check logs after crashes:** They contain detailed error information
3. **Run diagnostics regularly:** `npm run diagnose`
4. **Keep Node.js updated:** Older versions may cause issues

## 💡 Debug Dashboard

When you run the app, you'll see a debug dashboard showing:

- ✅ System diagnostics (all checks with pass/fail status)
- 📊 Health metrics (memory, event loop, uptime)
- 💥 Last crash report (if any)
- 🔧 Debug actions (refresh, clear logs, etc.)
- ℹ️ System information (platform, versions)

## 🆘 Getting Help

If you're still having issues:

1. **Collect information:**
   ```bash
   npm run diagnose > diagnosis.txt 2>&1
   cat ~/.config/synapses-education-launcher/logs/crash.log >> diagnosis.txt
   ```

2. **Create an issue** on GitHub with:
   - The `diagnosis.txt` file
   - Steps to reproduce the crash
   - Your system information (OS, Node version)

## 📞 Support

- 📖 Documentation: See README.md and DEBUGGING_GUIDE.md
- 🐛 Bug Reports: Create a GitHub issue
- 💬 Questions: Open a discussion on GitHub

---

**Happy Learning! 🎓**
