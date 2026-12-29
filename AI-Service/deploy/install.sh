#!/usr/bin/env bash
# Installs or updates Sensei's AI service for the current user. Needs no sudo.
# Needs python3 with venv (Debian: sudo apt install python3-venv).
# Run again after filling in ~/.config/sensei-ai/env, and after every update.
set -euo pipefail
source_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
target="$HOME/.local/share/sensei-ai"
config="$HOME/.config/sensei-ai"
units="$HOME/.config/systemd/user"

mkdir -p "$target" "$config" "$units"
rm -rf "$target/app"
cp -r "$source_dir/app" "$source_dir/requirements.txt" "$target/"
[ -x "$target/venv/bin/pip" ] || python3 -m venv "$target/venv"
"$target/venv/bin/pip" install --quiet -r "$target/requirements.txt"
cp "$source_dir/deploy/sensei-ai.service" "$units/"

if [ ! -f "$config/env" ]; then
  install -m 600 "$source_dir/deploy/sensei-ai.env.example" "$config/env"
fi
if ! grep -q '^OPENAI_API_KEY=.' "$config/env" || ! grep -q '^AI_SERVICE_SECRET=.' "$config/env"; then
  echo "Fill in OPENAI_API_KEY and AI_SERVICE_SECRET in $config/env, then run this again."
  exit 0
fi

systemctl --user daemon-reload
systemctl --user enable sensei-ai.service
systemctl --user restart sensei-ai.service
echo "Running on 127.0.0.1:8101. Logs: journalctl --user -u sensei-ai"
echo "To keep it running after you sign out: sudo loginctl enable-linger $USER"
