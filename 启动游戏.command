#!/bin/zsh
set -e

GAME_DIR=${0:A:h}
cd "$GAME_DIR"

if curl --noproxy '*' -fsS http://127.0.0.1:5173/ >/dev/null 2>&1; then
  open http://127.0.0.1:5173/
  exit 0
fi

if [[ ! -d node_modules ]]; then
  npm install
fi

npm run dev -- --host 127.0.0.1 &
SERVER_PID=$!

for attempt in {1..40}; do
  if curl --noproxy '*' -fsS http://127.0.0.1:5173/ >/dev/null 2>&1; then
    open http://127.0.0.1:5173/
    wait $SERVER_PID
    exit 0
  fi
  sleep 0.25
done

echo "游戏服务器启动失败，请检查上方错误信息。"
kill $SERVER_PID 2>/dev/null || true
exit 1
