#!/bin/sh
# Lead-only convenience check for local fast-forwards. Git notes record
# independent review, but cannot authenticate the person who wrote them.
set -eu

stop() {
  echo "$*" >&2
  exit 1
}

[ "$#" -eq 1 ] || stop "Usage: sh scripts/promote.sh <integration-branch>"
[ "$(git symbolic-ref HEAD)" = refs/heads/main ] || stop "Run from main"
changes=$(git status --porcelain --untracked-files=all)
[ -z "$changes" ] || stop "Commit or set aside working changes first"

base=$(git rev-parse HEAD)
candidate=$(git show-ref --verify --hash "refs/heads/$1") || stop "Unknown local branch"
[ "$candidate" != "$base" ] || stop "Already at candidate"
git merge-base --is-ancestor "$base" "$candidate" || stop "Integrate the current main first"
review=$(git notes --ref=wilderlands-review show "$candidate") || stop "Missing review"
case "$review" in
  "Approved $base $candidate by "?*) ;;
  *) stop "Review must name the current base, candidate and independent reviewer" ;;
esac
git diff --check "$base" "$candidate"
echo "$review"
git merge --ff-only "$candidate"
