#!/bin/bash
ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

cleanup() {
    echo -e "\n🛑 Shutting down processes..."
    pkill -P $$ 2>/dev/null || true
    exit 0
}
trap cleanup SIGINT SIGTERM EXIT

# Start web and tunnel in background
"$ROOT_DIR/scripts/dev-web.sh" &
WEB_SCRIPT_PID=$!

# Wait for .env.tunnel to be created
while [ ! -f "$ROOT_DIR/.env.tunnel" ]; do
    sleep 1
done

# Start mobile
"$ROOT_DIR/scripts/dev-mobile.sh"
