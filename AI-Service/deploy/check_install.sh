#!/usr/bin/env bash
# Runs install.sh against stand-ins for python3 and systemctl, in a throwaway HOME.
set -u
here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
failed=0

check() { # check "what" command...
  local what="$1"
  shift
  if "$@"; then echo "ok   $what"; else echo "FAIL $what"; failed=1; fi
}

mkdir -p "$work/bin" "$work/home/.config/sensei-ai"
# "python3 -m venv [--clear] DIR" makes a venv that remembers its Python version.
cat >"$work/bin/python3" <<'EOF'
#!/usr/bin/env bash
if [ "$1" = -c ]; then echo "${STUB_PYTHON:-3.11}"; exit 0; fi
dir="${*: -1}"
case " $* " in *" --clear "*) rm -rf "$dir" ;; esac
mkdir -p "$dir/bin"
printf '#!/usr/bin/env bash\necho "%s"\n' "${STUB_PYTHON:-3.11}" >"$dir/bin/python"
printf '#!/usr/bin/env bash\necho "$*" >>"$HOME/pip.log"\n' >"$dir/bin/pip"
chmod +x "$dir/bin/python" "$dir/bin/pip"
EOF
cat >"$work/bin/systemctl" <<'EOF'
#!/usr/bin/env bash
case " $* " in *" is-active "*) [ -z "${STUB_CRASH:-}" ]; exit ;; esac
exit 0
EOF
printf '#!/usr/bin/env bash\nexit 0\n' >"$work/bin/sleep"
chmod +x "$work/bin/"*
printf 'OPENAI_API_KEY=x\nAI_SERVICE_SECRET=x\n' >"$work/home/.config/sensei-ai/env"

install() { HOME="$work/home" PATH="$work/bin:$PATH" bash "$@" >"$work/out" 2>&1; }
target="$work/home/.local/share/sensei-ai"

check "installs" install "$here/install.sh"
check "installs the basic packages only" grep -q 'requirements.txt' "$work/home/pip.log"
check "leaves the voice packages alone" sh -c "! grep -q requirements-voice '$work/home/pip.log'"

STUB_PYTHON=3.12 install "$here/install.sh"
check "rebuilds the environment after a Python upgrade" grep -q 3.12 "$target/venv/bin/python"

check "adds the voice when asked" install "$here/install.sh" --voice
check "installs the voice packages" grep -q requirements-voice "$work/home/pip.log"
check "gives the voice more memory" grep -q '^MemoryMax=1G' "$work/home/.config/systemd/user/sensei-ai.service"
: >"$work/home/pip.log"
install "$here/install.sh"
check "keeps the voice on an update" grep -q requirements-voice "$work/home/pip.log"

STUB_CRASH=1 install "$here/install.sh"
status=$?
check "fails when the service does not stay up" test "$status" -ne 0
check "does not say Running then" sh -c "! grep -q '^Running' '$work/out'"

# Run from the folder it installs into.
mkdir -p "$target/deploy"
cp "$here/install.sh" "$here/sensei-ai.service" "$here/sensei-ai.env.example" "$target/deploy/"
install "$target/deploy/install.sh"
status=$?
check "refuses to run from the install folder" test "$status" -ne 0
check "keeps the source there" test -d "$target/app"

exit "$failed"
