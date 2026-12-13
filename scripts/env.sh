# Makes pm2 and node work from widgets and boot scripts.
export PREFIX=/data/data/com.termux/files/usr
export PATH="$PREFIX/bin:$PATH"

# Widget/boot scripts don't load termux-exec, so pm2's
# "#!/usr/bin/env node" line fails. Run it with node directly.
pm2() {
  node "$PREFIX/lib/node_modules/pm2/bin/pm2" "$@"
}
