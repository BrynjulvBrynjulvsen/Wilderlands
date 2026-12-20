#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
if ! command -v docker >/dev/null && [ -x /opt/homebrew/opt/docker/bin/docker ]; then
  PATH="/opt/homebrew/opt/docker/bin:$PATH"
fi
# Prefer the dedicated local VM without changing the user's active Docker context.
socket="$HOME/code/.wilderlands-vm/.colima/wilderlands/docker.sock"
if [ -z "${DOCKER_HOST:-}${DOCKER_CONTEXT:-}" ] && [ -S "$socket" ]; then
  export DOCKER_HOST="unix://$socket"
  # The agent can execute Homebrew plugins but cannot run plugins under ~/.docker.
  if [ -z "${DOCKER_CONFIG:-}" ] && [ -x /opt/homebrew/lib/docker/cli-plugins/docker-buildx ]; then
    export DOCKER_CONFIG="$HOME/code/.wilderlands-vm/docker-cli"
    mkdir -p "$DOCKER_CONFIG"
    if [ ! -f "$DOCKER_CONFIG/config.json" ]; then
      printf '%s\n' '{"cliPluginsExtraDirs":["/opt/homebrew/lib/docker/cli-plugins"]}' > "$DOCKER_CONFIG/config.json"
    fi
  fi
fi
docker info >/dev/null || {
  if [ "${DOCKER_HOST:-}" = "unix://$socket" ]; then
    echo 'The Wilderlands socket exists. Check pnpm colima status and socket access from this session.' >&2
  else
    echo 'Docker is unavailable. On this Mac, run pnpm colima start in a normal terminal.' >&2
  fi
  exit 1
}
pnpm build
# Send only the production bundle, smoke test and installation inputs.
context=$(mktemp -d)
cleanup() {
  if [ -n "${container:-}" ]; then docker rm -f "$container" >/dev/null; fi
  rm -rf "$context"
}
container=
trap cleanup EXIT
mkdir "$context/e2e"
cp package.json pnpm-lock.yaml pnpm-workspace.yaml playwright.config.ts "$context/"
cp e2e/Dockerfile "$context/e2e/"
if [ "${HEX_STUDY:-}" = 1 ]; then
  cp e2e/study/hex.study.ts "$context/e2e/hex.spec.ts"
else
  cp e2e/*.spec.ts e2e/hex-camera.ts "$context/e2e/"
fi
cp -R dist "$context/"
# Local inputs may be owner-only. The image runs Playwright as the node user.
chmod -R a+rX "$context"/*
image=$(docker build -q -f "$context/e2e/Dockerfile" "$context")
container=$(docker create --network none --shm-size=1g "$image")
status=0
docker start -a "$container" || status=$?
mkdir -p test-results/docker
docker cp "$container:/game/test-results/." test-results/docker/
exit "$status"
