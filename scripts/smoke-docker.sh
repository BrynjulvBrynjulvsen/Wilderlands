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
fi
docker info >/dev/null || {
  echo 'Start a local Docker engine first. See README.md for Colima setup.' >&2
  exit 1
}
pnpm build
# Send only the production bundle, smoke test and installation inputs.
image=$(COPYFILE_DISABLE=1 tar -cf - package.json pnpm-lock.yaml pnpm-workspace.yaml \
  playwright.config.ts e2e/Dockerfile e2e/walk.spec.ts dist | docker build -q -f e2e/Dockerfile -)
container=$(docker create --network none --shm-size=1g "$image")
trap 'docker rm -f "$container" >/dev/null' EXIT
status=0
docker start -a "$container" || status=$?
mkdir -p test-results/docker
docker cp "$container:/game/test-results/." test-results/docker/
exit "$status"
