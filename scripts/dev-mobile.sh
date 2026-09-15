#!/bin/bash
ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
TUNNEL_FILE="$ROOT_DIR/.env.tunnel"

if [ -f "$TUNNEL_FILE" ]; then
    source "$TUNNEL_FILE"
    echo "🔗 Loaded API URL from .env.tunnel: $EXPO_PUBLIC_API_URL"
else
    echo "⚠️ .env.tunnel not found! Make sure 'pnpm dev:web' is running first."
    echo "Falling back to EXPO_PUBLIC_API_URL=${EXPO_PUBLIC_API_URL:-http://localhost:3000}"
fi

export EXPO_PUBLIC_API_URL
export EXPO_TUNNEL_SUBDOMAIN="carepin"

echo "📱 Starting Native App (nurse-mobile)..."
echo "🔗 API URL set to: $EXPO_PUBLIC_API_URL"

# We increase Node's memory limit to 4GB because bundling Tailwind v4 can cause OOM crashes at 97%.
cd "$ROOT_DIR/apps/nurse-mobile"
NODE_OPTIONS="--max-old-space-size=4096" npx expo start --tunnel --clear < /dev/tty
EXPO_EXIT=$?

if [ "$EXPO_EXIT" -ne 0 ]; then
    echo -e "\n❌ Expo Native App crashed or exited with code $EXPO_EXIT."
else
    echo -e "\n✅ Expo Native App exited normally."
fi
