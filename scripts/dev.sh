#!/bin/bash
set -e

# Setup cleanup on exit
cleanup() {
    echo -e "\n🛑 Shutting down..."
    pkill -P $$ || true
    rm -f "$TUNNEL_LOG"
    exit 0
}
trap cleanup SIGINT SIGTERM EXIT

echo "🚀 Starting Web API (coordinator-web)..."
pnpm --filter coordinator-web dev > /dev/null 2>&1 &
WEB_PID=$!

echo "🚇 Starting localhost.run tunnel..."
TUNNEL_LOG=$(mktemp)
ssh -o StrictHostKeyChecking=no -R 80:localhost:3000 nokey@localhost.run > "$TUNNEL_LOG" 2>&1 &
SSH_PID=$!

echo "⏳ Waiting for tunnel URL..."
TUNNEL_URL=""

while true; do
    if grep -q "https://.*\.lhr\.life" "$TUNNEL_LOG"; then
        TUNNEL_URL=$(grep -o "https://[a-zA-Z0-9-]*\.lhr\.life" "$TUNNEL_LOG" | head -n 1)
        break
    fi
    if ! kill -0 $SSH_PID 2>/dev/null; then
        echo "❌ Tunnel failed to start. Log output:"
        cat "$TUNNEL_LOG"
        exit 1
    fi
    sleep 1
done

echo "✅ Tunnel active at: $TUNNEL_URL"

echo "📱 Starting Native App (nurse-mobile)..."
export EXPO_PUBLIC_API_URL=$TUNNEL_URL
pnpm --filter nurse-mobile start --tunnel

wait $WEB_PID
