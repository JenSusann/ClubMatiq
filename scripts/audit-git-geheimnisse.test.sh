#!/usr/bin/env bash
set -euo pipefail
audit="$(cd "$(dirname "$0")" && pwd)/audit-git-geheimnisse.sh"
tmp="$(mktemp -d)"
trap 'rm -rf -- "$tmp"' EXIT
mkdir "$tmp/repo"
git -C "$tmp/repo" init -q
git -C "$tmp/repo" config user.name "Synthetic Test"
git -C "$tmp/repo" config user.email "test@example.invalid"
printf 'synthetisch\n' > "$tmp/repo/fixture.txt"
git -C "$tmp/repo" add fixture.txt
git -C "$tmp/repo" commit -qm "synthetischer Test"
cat > "$tmp/scanner" <<'SCANNER'
#!/usr/bin/env bash
set -eu
report=""
while (( $# )); do
  if [[ "$1" == --report-path ]]; then report="$2"; shift; fi
  shift
done
case "$TEST_SCANNER_MODE" in
  clean) printf '[]\n' > "$report"; exit 0;;
  finding)
    printf '[{"RuleID":"fixture","File":"fixture.txt","StartLine":1,"Commit":"-","Secret":"SYNTHETISCHER-WERT-NICHT-AUSGEBEN","Match":"SYNTHETISCHER-WERT-NICHT-AUSGEBEN"}]\n' > "$report"
    echo "SYNTHETISCHER-WERT-NICHT-AUSGEBEN"
    exit 23;;
  broken) echo "SYNTHETISCHER-WERT-NICHT-AUSGEBEN"; exit 2;;
  missing) exit 0;;
  malformed) printf 'kein json\n' > "$report"; exit 0;;
  inconsistent) printf '[{"RuleID":"fixture","File":"fixture.txt"}]\n' > "$report"; exit 0;;
esac
SCANNER
chmod +x "$tmp/scanner"
cd "$tmp/repo"
TEST_SCANNER_MODE=clean bash "$audit" "$tmp/scanner" > "$tmp/out" 2>&1
grep -q 'historie: 0 Kandidaten' "$tmp/out"
grep -q 'quellstand: 0 Kandidaten' "$tmp/out"
for mode in finding broken missing malformed inconsistent; do
  if TEST_SCANNER_MODE="$mode" bash "$audit" "$tmp/scanner" > "$tmp/out" 2>&1; then
    echo "Fehler: Scan wurde trotz $mode als erfolgreich gemeldet."
    exit 1
  fi
  if grep -q 'SYNTHETISCHER-WERT-NICHT-AUSGEBEN' "$tmp/out"; then
    echo 'Fehler: Scannerinhalt wurde ausgegeben.'
    exit 1
  fi
done
git clone --depth=1 -q "file://$tmp/repo" "$tmp/shallow"
cd "$tmp/shallow"
if TEST_SCANNER_MODE=clean bash "$audit" "$tmp/scanner" > "$tmp/out" 2>&1; then
  echo 'Fehler: Shallow-Checkout akzeptiert.'
  exit 1
fi
echo '7 Secret-Audit-Selbsttests bestanden.'
