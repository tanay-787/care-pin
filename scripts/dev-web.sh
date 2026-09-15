#!/bin/bash
ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
TUNNEL_FILE="$ROOT_DIR/.env.tunnel"

cleanup() {
    echo -e "\n🛑 Shutting down web and tunnel..."
    pkill -P $$ 2>/dev/null || true
    rm -f "$TUNNEL_LOG" "$TUNNEL_FILE"
    exit 0
}
trap cleanup SIGINT SIGTERM EXIT

# Kill any existing server on port 3000
lsof -ti:3000 | xargs -r kill -9 2>/dev/null || true

echo "🚀 Starting Web API (coordinator-web)..."
pnpm --filter coordinator-web dev 2>&1 | sed -e 's/^/[WEB] /' &
WEB_PID=$!

echo "🚇 Starting localhost.run tunnel on port 3000..."
TUNNEL_LOG=$(mktemp)
ssh -tt -o StrictHostKeyChecking=no -o UserKnownHostsFile=/dev/null -R 80:localhost:3000 nokey@localhost.run < /dev/null > "$TUNNEL_LOG" 2>&1 &
SSH_PID=$!

echo "⏳ Waiting for tunnel URL..."
TUNNEL_URL=""
for i in {1..30}; do
    if grep -q "https://.*\.lhr\.life" "$TUNNEL_LOG" 2>/dev/null; then
        TUNNEL_URL=$(grep -o "https://[a-zA-Z0-9-]*\.lhr\.life" "$TUNNEL_LOG" | head -n 1)
        break
    fi
    sleep 1
done

if [ -z "$TUNNEL_URL" ]; then
    echo "❌ Failed to acquire tunnel URL. Tunnel log:"
    cat "$TUNNEL_LOG"
    exit 1
fi

echo "EXPO_PUBLIC_API_URL=$TUNNEL_URL" > "$TUNNEL_FILE"
echo "✅ Web Server and Tunnel active at: $TUNNEL_URL"
echo "📁 Tunnel URL saved to .env.tunnel"
echo "Press Ctrl+C to stop."

wait $WEB_PID
