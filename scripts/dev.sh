#!/bin/bash

# Setup cleanup on exit
cleanup() {
    echo -e "\n🛑 Shutting down processes..."
    pkill -P $$ || true
    rm -f "$TUNNEL_LOG"
    exit 0
}
trap cleanup SIGINT SIGTERM EXIT

echo "🚀 Starting Web API (coordinator-web)..."
# We stream Next.js logs directly to the terminal with a [WEB] prefix
pnpm --filter coordinator-web dev 2>&1 | sed -e 's/^/[WEB] /' &
WEB_PID=$!

echo "🚇 Starting localhost.run tunnel..."
TUNNEL_LOG=$(mktemp)
ssh -tt -o StrictHostKeyChecking=no -R 80:localhost:3000 nokey@localhost.run < /dev/null > "$TUNNEL_LOG" 2>&1 &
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

# Start Expo using npx to capture the REAL exit code (pnpm sometimes swallows OOM exit codes as 0).
# We also increase Node's memory limit to 4GB because bundling Tailwind v4 can cause OOM crashes at 97%.
cd apps/nurse-mobile
NODE_OPTIONS="--max-old-space-size=4096" npx expo start --tunnel --clear < /dev/tty
EXPO_EXIT=$?

if [ "$EXPO_EXIT" -ne 0 ]; then
    echo -e "\n❌ Expo Native App crashed or exited with code $EXPO_EXIT."
else
    echo -e "\n✅ Expo Native App exited normally."
fi

# Wait for the web server (it will keep running until you Ctrl+C)
wait $WEB_PID
