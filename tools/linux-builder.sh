#!/usr/bin/env bash
# Start or stop the on-demand macOS Linux builder.
set -euo pipefail

flake="path:$(cd "$(dirname "$0")/.." && pwd)"
dir=~/.local/share/linux-builder
# Keep the raw VZ data disk separate from QEMU's identically named qcow2.
state="$dir/vz"
launcher="$state/run-builder"
label=org.frc581.spot-linux-builder

loaded() { launchctl list "$label" >/dev/null 2>&1; }
# Check the listener without connecting and waking the guest.
listening() { lsof -nP -a -c vzvm -iTCP:31022 -sTCP:LISTEN >/dev/null; }

if [ "${1:-start}" = stop ]; then
  if loaded; then
    launchctl remove "$label"
    while listening; do sleep 1; done
  fi
  exit
fi

if loaded && [ ! -x "$launcher/bin/run-builder" ] && ! listening; then
  echo "Recreating the VZ Linux builder launcher; the previous launcher is missing." >&2
  launchctl remove "$label"
fi

if ! loaded; then
  if lsof -nP -iTCP:31022 -sTCP:LISTEN >/dev/null; then
    echo "Port 31022 is in use; stop the existing builder before starting VZ." >&2
    exit 1
  fi
  echo "Preparing the VZ Linux builder." >&2
  cert_file=${NIX_SSL_CERT_FILE:-$(nix config show ssl-cert-file)}
  if [ ! -r "$cert_file" ] || [ ! -s "$cert_file" ]; then
    echo "The linux-builder VM needs a readable CA bundle; check Nix's ssl-cert-file setting." >&2
    exit 1
  fi
  # Installs the VM's SSH key with sudo on the first run.
  KEYS="$dir/keys" nix run "$flake#linux-builder.add-keys"
  install -d -m 700 "$state/vm"
  # Root the launcher and guest closure so host GC cannot break the next boot.
  nix build "$flake#linux-builder.run-builder" --out-link "$launcher"
  launchctl submit -l "$label" -o "$state/launcher.log" -e "$state/launcher.log" -- \
    /usr/bin/env "NIX_SSL_CERT_FILE=$cert_file" "TMPDIR=$state/vm" \
    "VZVM_STATE_DIR=$state" "KEYS=$dir/keys" "$launcher/bin/run-builder"
fi

if listening; then exit; fi
echo "Waiting for the VZ Linux builder to listen on port 31022; see $state/launcher.log" >&2
for _ in $(seq 180); do
  sleep 1
  if listening; then exit; fi
done
echo "The VZ Linux builder didn't start; see $state/launcher.log" >&2
exit 1
