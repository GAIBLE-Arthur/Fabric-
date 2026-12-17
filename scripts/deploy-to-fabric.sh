#!/usr/bin/env bash
# One-shot setup + deploy of the GE Vernova Component Intelligence POC into the
# existing Fabric App project of the Codespace (/workspaces/test/app).
#
# Run from VS Code on a computer, connected to the Codespace:
#   bash <(curl -fsSL https://raw.githubusercontent.com/GAIBLE-Arthur/Fabric-/main/scripts/deploy-to-fabric.sh)
set -euo pipefail

APP_DIR="${APP_DIR:-/workspaces/test/app}"
WORKSPACE_ID="af93c237-8013-4d2b-8739-266ba032e872"
DB_ITEM_ID="a1e2a322-a9bf-401c-a47e-92c87a3717b0"
SRC=/tmp/gv
export RAYFIN_ENCRYPTION_FALLBACK_ENABLED=true   # approved by the owner: no OS keychain in Codespaces

step() { printf '\n\033[1;32m==> %s\033[0m\n' "$*"; }

cd "$APP_DIR"
pkill -f "rayfin login" 2>/dev/null || true

step "1/7 Backup of the current project"
[ -f /workspaces/app-backup.tgz ] || tar czf /workspaces/app-backup.tgz --exclude=node_modules -C "$(dirname "$APP_DIR")" "$(basename "$APP_DIR")"
echo "Backup: /workspaces/app-backup.tgz"

step "2/7 Download the finished app"
rm -rf "$SRC" && git clone -q --depth 1 https://github.com/GAIBLE-Arthur/Fabric- "$SRC"

step "3/7 Connectors capability"
npm run pack:add -- connectors || echo "(already applied)"

step "4/7 Sign in to Fabric"
if npx rayfin login status 2>&1 | grep -qi "not signed in"; then
  npx rayfin login --encryption-fallback-enabled
fi
npx rayfin login status

step "5/7 Connect dbo.ComponentsPOC (database DB)"
npx rayfin connector add --type fabric-sqldatabase \
  --workspace-id "$WORKSPACE_ID" --item-id "$DB_ITEM_ID" \
  --name components --operations read,create,update,delete --yes
CONN=rayfin/connectors/components
node -e '
const m = require(process.argv[1]);
const t = JSON.stringify(m).includes("ComponentsPOC");
console.log(t ? "metadata.json contains ComponentsPOC" : "WARNING: ComponentsPOC not found in metadata.json");
' "$PWD/$CONN/metadata.json"

step "6/7 Install the app code"
rm -rf packages/frontend/src
cp -r "$SRC/packages/frontend/src" packages/frontend/src
cp "$SRC/packages/frontend/index.html" packages/frontend/index.html
cp "$SRC/$CONN/ComponentsPOC.ts" "$SRC/$CONN/schema.ts" "$CONN/"
grep -o '"[A-Za-z]*"' "$CONN/metadata.json" | tr -d '"' | sort -u > /tmp/meta-words.txt
for col in ComponentID PartNumber Description Category Manufacturer Distributor Country LeadTimeDays UnitPrice StockQty DemandQty RiskLevel Status; do
  grep -qx "$col" /tmp/meta-words.txt || echo "WARNING: column $col not found in metadata.json"
done
npm install
npm run typecheck
npm run build
npm test

step "7/7 Deploy to Fabric (workspace salut, app 'app')"
npx rayfin up --dry-run
read -r -p "Deploy now? Check above that the target is workspace 'salut' and the existing app 'app'. [y/N] " ok
if [ "${ok:-n}" = "y" ] || [ "${ok:-n}" = "Y" ]; then
  npx rayfin up
  npx rayfin up status
  echo; echo "DONE. Open the App URL shown above."
else
  echo "Deployment skipped. Run 'npx rayfin up' when ready."
fi
