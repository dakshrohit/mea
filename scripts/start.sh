#!/data/data/com.termux/files/usr/bin/sh
# Starts mea (or restarts it if it's already running).
. ~/mea/scripts/env.sh

termux-wake-lock
cd ~/mea

if pm2 describe mea > /dev/null 2>&1; then
  pm2 restart mea
else
  pm2 start src/server.js --name mea
fi
