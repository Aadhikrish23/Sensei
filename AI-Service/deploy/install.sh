#!/usr/bin/env bash
# Installs or updates Sensei's AI service for the current user. Needs no sudo.
# Needs python3 with venv (Debian: sudo apt install python3-venv).
# Run again after filling in ~/.config/sensei-ai/env, and after every update.
# --voice also installs the question-reading voice; updates keep it.
set -euo pipefail
source_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
target="$HOME/.local/share/sensei-ai"
config="$HOME/.config/sensei-ai"
units="$HOME/.config/systemd/user"

# The copy below replaces $target/app, which would be the source itself.
if [ -d "$target" ] && [ "$source_dir" -ef "$target" ]; then
  echo "Run this from the folder you downloaded, not from $target."
  exit 1
fi

mkdir -p "$target" "$config" "$units"
[ "${1:-}" = --voice ] && touch "$config/voice"
rm -rf "$target/app"
cp -r "$source_dir/app" "$source_dir"/requirements*.txt "$target/"
# A virtual environment only works with the Python that made it.
python="$(python3 -c 'import sys; print("%d.%d" % sys.version_info[:2])')"
if [ ! -x "$target/venv/bin/pip" ] || [ "$(cat "$target/venv/.python" 2>/dev/null)" != "$python" ]; then
  python3 -m venv --clear "$target/venv"
  echo "$python" >"$target/venv/.python"
fi
requirements=requirements.txt
[ -f "$config/voice" ] && requirements=requirements-voice.txt
"$target/venv/bin/pip" install --quiet -r "$target/$requirements"
cp "$source_dir/deploy/sensei-ai.service" "$units/"
# The voice needs about 330 MB more than the service alone.
[ -f "$config/voice" ] && sed -i 's/^MemoryMax=.*/MemoryMax=1G/' "$units/sensei-ai.service"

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
# Long enough for a start that fails to have failed.
sleep 8
if ! systemctl --user is-active --quiet sensei-ai.service; then
  echo "The service did not stay up. See: journalctl --user -u sensei-ai"
  exit 1
fi
echo "Running on 127.0.0.1:8101. Logs: journalctl --user -u sensei-ai"
echo "To keep it running after you sign out: sudo loginctl enable-linger ${USER:-$(id -un)}"
