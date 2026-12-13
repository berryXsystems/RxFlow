#!/usr/bin/env bash
# Build for GitHub Pages and publish dist/ to the gh-pages branch.
set -euo pipefail
cd "$(dirname "$0")/.."
GITHUB_PAGES=true npm run build
cp dist/index.html dist/404.html
touch dist/.nojekyll
cd dist
git init -q -b gh-pages
git add -A
git -c user.name="$(git -C .. config user.name || echo RxFlow)" -c user.email="$(git -C .. config user.email || echo noreply@example.com)" commit -qm "Deploy $(git -C .. rev-parse --short HEAD)"
git push -f "$(git -C .. remote get-url origin)" gh-pages
rm -rf .git
