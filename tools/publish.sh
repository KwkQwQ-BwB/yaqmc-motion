#!/usr/bin/env bash
# Publishes the plugin: GitHub repo (topic yaqmc-plugin), push, and Release v<version> with the package and
# the host/docs patches. Needs an authenticated GitHub CLI (`gh auth status`) and Node.js >= 22.2. Safe to re-run.
set -euo pipefail
cd "$(dirname "$0")/.."
REPO_NAME="${1:-yaqmc-motion}"
VERSION="$(node -p "require('./package.json').version")"
TAG="v$VERSION"

gh auth status >/dev/null
OWNER="$(gh api user --jq .login)"
URL="https://github.com/$OWNER/$REPO_NAME"
[ "$(node -p "require('./package.json').homepage")" = "$URL" ] || { echo "package.json homepage must be $URL" >&2; exit 1; }
node tools/build.mjs
node --test
git diff --quiet && git diff --cached --quiet || { echo "commit your changes first" >&2; exit 1; }

if ! gh repo view "$OWNER/$REPO_NAME" >/dev/null 2>&1; then
  gh repo create "$OWNER/$REPO_NAME" --public --source . --remote origin \
    --description "Configurable transitions plugin for YAQMC: pages, lyrics, tabs, menus, dialogs, drawers, lists, presses and toggles"
fi
git remote get-url origin >/dev/null 2>&1 || git remote add origin "$URL.git"
git push -u origin main
gh repo edit "$OWNER/$REPO_NAME" --add-topic yaqmc-plugin --add-topic yaqmc --homepage "$URL"

PKG="dist/dev.motion.yaqmc-$VERSION.yaqmc-plugin"
PATCHES=(docs/host-change/*.patch)
SHA="$(sha256sum "$PKG" | cut -d' ' -f1)"
HOST_BASE="$(sed -n 's/^Host base: //p' docs/host-change/README.md)"
NOTES="$(mktemp)"
sed -e "s/{{OWNER}}/$OWNER/g" -e "s/{{REPO}}/$REPO_NAME/g" -e "s/{{SHA}}/$SHA/g" -e "s/{{VERSION}}/$VERSION/g" \
  -e "s|{{HOST_BASE}}|$HOST_BASE|g" docs/release-notes.md > "$NOTES"
if gh release view "$TAG" >/dev/null 2>&1; then
  gh release upload "$TAG" "$PKG" "${PATCHES[@]}" --clobber
  gh release edit "$TAG" --notes-file "$NOTES"
else
  gh release create "$TAG" "$PKG" "${PATCHES[@]}" --title "Motion $VERSION" --notes-file "$NOTES" --target main
fi
echo "Repository: $URL"
echo "Release:    $URL/releases/tag/$TAG"
