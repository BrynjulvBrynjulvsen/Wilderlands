#!/bin/sh
set -eu

# Colima and Lima both resolve their state relative to this private home.
export HOME="$HOME/code/.wilderlands-vm"
export PATH="/opt/homebrew/opt/docker/bin:$PATH"
case "${1:-}" in
  start)
    mkdir -p "$HOME"
    exec colima start wilderlands --activate=false --mount none --disk 16 --memory 3
    ;;
  status|stop)
    exec colima "$1" wilderlands
    ;;
  *)
    echo 'Usage: pnpm colima start|status|stop' >&2
    exit 2
    ;;
esac
