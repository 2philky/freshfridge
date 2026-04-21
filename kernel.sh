#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
KERNEL_BIN="$ROOT_DIR/.kernel-cli/node_modules/.bin/kernel"

if [[ ! -x "$KERNEL_BIN" ]]; then
  echo "Kernel CLI is not installed at $KERNEL_BIN" >&2
  exit 1
fi

exec "$KERNEL_BIN" "$@"
