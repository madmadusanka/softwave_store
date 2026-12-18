#!/usr/bin/env bash
set -euo pipefail

SWAP_FILE=/swapfile

if ! swapon --show=NAME --noheadings | grep -Fxq "$SWAP_FILE"; then
  if [ ! -f "$SWAP_FILE" ]; then
    dd if=/dev/zero of="$SWAP_FILE" bs=1M count=1024 status=none
    chmod 600 "$SWAP_FILE"
    mkswap "$SWAP_FILE"
  fi
  swapon "$SWAP_FILE"
fi

if ! grep -qE '^/swapfile[[:space:]]' /etc/fstab; then
  echo '/swapfile none swap sw 0 0' >> /etc/fstab
fi
