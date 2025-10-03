#!/bin/bash

# Synapses Education Launcher - Diagnostic Script
# This script runs comprehensive diagnostics to help identify startup issues

set -e

echo "🔍 Synapses Education Launcher - Diagnostic Tool"
echo "================================================"
echo ""

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Detect OS
OS="$(uname -s)"
case "${OS}" in
    Linux*)     PLATFORM=Linux;;
    Darwin*)    PLATFORM=Mac;;
    CYGWIN*)    PLATFORM=Windows;;
    MINGW*)     PLATFORM=Windows;;
    *)          PLATFORM="UNKNOWN:${OS}"
esac

echo "Platform: $PLATFORM"
echo ""

# Function to check command exists
command_exists() {
    command -v "$1" >/dev/null 2>&1
}

# Function to print status
print_status() {
    if [ $1 -eq 0 ]; then
        echo -e "${GREEN}✓${NC} $2"
    else
        echo -e "${RED}✗${NC} $2"
    fi
}

# Check Node.js
echo "📦 Checking Dependencies..."
echo "----------------------------"

if command_exists node; then
    NODE_VERSION=$(node --version)
    print_status 0 "Node.js installed: $NODE_VERSION"
    
    # Check if version is >= 16
    NODE_MAJOR=$(echo $NODE_VERSION | cut -d. -f1 | sed 's/v//')
    if [ "$NODE_MAJOR" -ge 16 ]; then
        print_status 0 "Node.js version is compatible (>= 16)"
    else
        print_status 1 "Node.js version is too old (< 16)"
        echo -e "${YELLOW}  → Please upgrade Node.js to version 16 or higher${NC}"
    fi
else
    print_status 1 "Node.js not installed"
    echo -e "${YELLOW}  → Please install Node.js from https://nodejs.org${NC}"
fi

if command_exists npm; then
    NPM_VERSION=$(npm --version)
    print_status 0 "npm installed: $NPM_VERSION"
else
    print_status 1 "npm not installed"
fi

echo ""

# Check if node_modules exists
echo "📚 Checking Project Setup..."
echo "----------------------------"

if [ -d "node_modules" ]; then
    print_status 0 "node_modules directory exists"
else
    print_status 1 "node_modules directory not found"
    echo -e "${YELLOW}  → Run: npm install${NC}"
fi

if [ -f "package.json" ]; then
    print_status 0 "package.json found"
else
    print_status 1 "package.json not found"
fi

if [ -d "dist" ]; then
    print_status 0 "Build directory (dist) exists"
else
    print_status 1 "Build directory (dist) not found"
    echo -e "${YELLOW}  → Run: npm run build${NC}"
fi

echo ""

# Check Display (Linux only)
if [ "$PLATFORM" = "Linux" ]; then
    echo "🖥️  Checking Display Server..."
    echo "----------------------------"
    
    if [ -n "$DISPLAY" ]; then
        print_status 0 "DISPLAY environment variable set: $DISPLAY"
    elif [ -n "$WAYLAND_DISPLAY" ]; then
        print_status 0 "WAYLAND_DISPLAY environment variable set: $WAYLAND_DISPLAY"
    else
        print_status 1 "No display server detected"
        echo -e "${YELLOW}  → Set DISPLAY: export DISPLAY=:0${NC}"
        echo -e "${YELLOW}  → Or use Xvfb for headless mode${NC}"
    fi
    
    echo ""
fi

# Check Permissions
echo "🔐 Checking Permissions..."
echo "----------------------------"

CONFIG_DIR=""
if [ "$PLATFORM" = "Linux" ]; then
    CONFIG_DIR="$HOME/.config/synapses-education-launcher"
elif [ "$PLATFORM" = "Mac" ]; then
    CONFIG_DIR="$HOME/Library/Application Support/synapses-education-launcher"
elif [ "$PLATFORM" = "Windows" ]; then
    CONFIG_DIR="$APPDATA/synapses-education-launcher"
fi

if [ -n "$CONFIG_DIR" ]; then
    echo "Config directory: $CONFIG_DIR"
    
    if [ -d "$CONFIG_DIR" ]; then
        print_status 0 "Config directory exists"
        
        if [ -w "$CONFIG_DIR" ]; then
            print_status 0 "Config directory is writable"
        else
            print_status 1 "Config directory is not writable"
            echo -e "${YELLOW}  → Fix with: chmod -R 755 '$CONFIG_DIR'${NC}"
        fi
        
        # Check logs
        if [ -d "$CONFIG_DIR/logs" ]; then
            LOG_COUNT=$(find "$CONFIG_DIR/logs" -type f 2>/dev/null | wc -l)
            echo -e "${GREEN}✓${NC} Found $LOG_COUNT log file(s)"
            
            if [ -f "$CONFIG_DIR/logs/crash.log" ]; then
                CRASH_COUNT=$(grep -c "\"timestamp\"" "$CONFIG_DIR/logs/crash.log" 2>/dev/null || echo 0)
                if [ "$CRASH_COUNT" -gt 0 ]; then
                    echo -e "${RED}⚠${NC}  Found $CRASH_COUNT crash report(s)"
                    echo -e "${YELLOW}  → View with: cat '$CONFIG_DIR/logs/crash.log'${NC}"
                fi
            fi
        fi
    else
        print_status 0 "Config directory doesn't exist yet (will be created on first run)"
    fi
fi

echo ""

# Check System Resources
echo "💻 Checking System Resources..."
echo "----------------------------"

if command_exists free; then
    MEM_AVAIL=$(free -m | awk 'NR==2{printf "%.0f", $7}')
    print_status 0 "Available memory: ${MEM_AVAIL}MB"
    
    if [ "$MEM_AVAIL" -lt 512 ]; then
        echo -e "${YELLOW}  ⚠ Warning: Low available memory${NC}"
    fi
fi

if command_exists df; then
    DISK_AVAIL=$(df -h . | awk 'NR==2{print $4}')
    print_status 0 "Available disk space: $DISK_AVAIL"
fi

echo ""

# Try to run diagnostics if app is built
if [ -f "dist/main.js" ]; then
    echo "🧪 Running Built-in Diagnostics..."
    echo "----------------------------"
    echo "Starting app in debug mode..."
    echo ""
    
    DEBUG=true npm start &
    APP_PID=$!
    
    echo "App started with PID: $APP_PID"
    echo "Check the app window for diagnostic results"
    echo ""
    echo "Press Ctrl+C to stop monitoring..."
    
    # Wait a bit for the app to start
    sleep 5
    
    # Check if still running
    if ps -p $APP_PID > /dev/null; then
        echo -e "${GREEN}✓${NC} App is running"
        echo ""
        echo "If the app opened successfully, check the debug page for details."
        echo "Logs are available at: $CONFIG_DIR/logs/"
    else
        echo -e "${RED}✗${NC} App crashed during startup"
        echo ""
        if [ -f "$CONFIG_DIR/logs/crash.log" ]; then
            echo "Last crash report:"
            echo "----------------------------"
            tail -50 "$CONFIG_DIR/logs/crash.log"
        fi
    fi
    
    # Wait for user
    wait $APP_PID
else
    echo "⚠️  App not built yet"
    echo "----------------------------"
    echo "Run these commands to build and start:"
    echo ""
    echo "  npm install    # Install dependencies"
    echo "  npm run build  # Build TypeScript"
    echo "  npm start      # Start application"
    echo ""
fi

echo ""
echo "================================================"
echo "Diagnostic scan complete!"
echo ""
echo "For more help, see:"
echo "  - README.md"
echo "  - DEBUGGING_GUIDE.md"
echo "  - Logs in: $CONFIG_DIR/logs/"
echo "================================================"
