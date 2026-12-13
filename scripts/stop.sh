#!/data/data/com.termux/files/usr/bin/sh
# Stops mea and lets the tablet sleep normally again.
. ~/mea/scripts/env.sh

pm2 stop mea
termux-wake-unlock
