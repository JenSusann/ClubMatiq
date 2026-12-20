#!/usr/bin/env bash
# Ausschliesslich lesender Scan. Rohberichte bleiben lokal und werden gelöscht.
# Exit 23 des Scanners steht für ungeprüfte Kandidaten, nicht bestätigte Leaks.
set -euo pipefail
umask 077
scanner="${1:-gitleaks}"
root="$(git rev-parse --show-toplevel)"
cd "$root"
if [[ "$(git rev-parse --is-shallow-repository)" != false ]]; then
  echo "Secret-Audit abgebrochen: unvollständiger Git-Checkout."
  exit 1
fi
tmp="$(mktemp -d)"
trap 'rm -rf -- "$tmp"' EXIT
mkdir "$tmp/snapshot"
git archive HEAD | tar -xf - -C "$tmp/snapshot"
printf 'Erreichbare Git-Commits: %s\n' "$(git rev-list --count --all HEAD)"

# Konfigurationsdatei ausserhalb des geprüften Repos: bewusst unveränderte
# Upstream-Regeln, ohne lokale Ignore-Kommentare. Keine Rohberichte als Artefakt.
cat > "$tmp/config.toml" <<'EOF'
[extend]
useDefault = true
EOF
touch "$tmp/ignore"

run_scan() {
  local label="$1"; shift
  local rc=0 report="$tmp/$label.json"
  "$scanner" "$@" --config "$tmp/config.toml" --gitleaks-ignore-path "$tmp/ignore" \
    --ignore-gitleaks-allow --redact=100 --exit-code 23 --no-banner --max-archive-depth 2 --max-decode-depth 2 \
    --report-format json --report-path "$report" > "$tmp/$label.log" 2>&1 || rc=$?
  if [[ "$rc" != 0 && "$rc" != 23 ]]; then
    printf '%s: Scannerfehler (Exit %s); keine Freigabe.\n' "$label" "$rc"
    return 1
  fi
  if [[ ! -f "$report" ]]; then
    printf '%s: fehlender Bericht; keine Freigabe.\n' "$label"
    return 1
  fi

  # Nur Regel, Dateipfad, Zeile und Git-Commit. Niemals Secret, Match,
  # Nachricht, Autor, E-Mail, Rohlog oder Rohbericht ausgeben.
  python3 - "$report" "$label" "$tmp/snapshot/" <<'PY' || return 1
import collections, json, re, sys
filename, label, prefix = sys.argv[1:]
with open(filename, encoding="utf-8") as f:
    rows = json.load(f) or []
if not isinstance(rows, list):
    raise SystemExit("Unerwartetes Berichtsformat.")
print(f"{label}: {len(rows)} Kandidaten.")
for rule, amount in sorted(collections.Counter(str(x.get("RuleID", "")) for x in rows).items()):
    if re.fullmatch(r"[a-zA-Z0-9_-]{1,100}", rule):
        print(f"  {rule}: {amount}")
for row in rows[:100]:
    rule = str(row.get("RuleID", ""))
    path = str(row.get("File", "")).removeprefix(prefix)
    commit = str(row.get("Commit", ""))
    line = row.get("StartLine", 0)
    # Auffällige Steuerzeichen oder URLs in Pfad/Regel nicht ausgeben.
    if not re.fullmatch(r"[a-zA-Z0-9_./\[\] -]{1,250}", path):
        path = "[Pfad ausgeblendet]"
    if not re.fullmatch(r"[a-zA-Z0-9_-]{1,100}", rule):
        rule = "[Regel ausgeblendet]"
    if not re.fullmatch(r"[a-f0-9]{40,64}", commit):
        commit = "-"
    if not isinstance(line, int):
        line = 0
    print(f"  {rule} | {path}:{line} | {commit}")
if len(rows) > 100:
    print("Weitere Kandidaten nur lokal zu prüfen; keine automatische Ausnahme.")
PY
  if [[ "$rc" == 23 ]]; then
    printf '%s: ungeprüfte Kandidaten – manuelle Klassifikation erforderlich.\n' "$label"
    return 1
  fi
  # Ein inkonsistenter Exitcode mit Kandidaten darf nie als grün gelten.
  python3 - "$report" <<'PY'
import json, sys
with open(sys.argv[1], encoding="utf-8") as f:
    if json.load(f):
        raise SystemExit("Unerwartete Kandidaten trotz erfolgreichem Scanner-Exit.")
PY
}
status=0
run_scan historie git --log-opts="--all HEAD --full-history -m" "$root" || status=1
run_scan quellstand dir "$tmp/snapshot" || status=1
exit "$status"
