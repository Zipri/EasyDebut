#!/usr/bin/env bash
set -euo pipefail
test "${GITHUB_REPOSITORY:?}" = Zipri/EasyDebut
export GH_REPO="$GITHUB_REPOSITORY"
bash scripts/verify-release.sh release/EasyDebut.apk
node scripts/metadata.mjs release
version=$(node -p "require('./app.json').expo.version")
tag="v$version"
test "$(gh api "repos/$GH_REPO/commits/main" --jq .sha)" = "$GITHUB_SHA"
# Never replace a release, target a stale branch or move an existing tag.
if gh release view "$tag" >/dev/null 2>&1; then
  echo "Release $tag already exists" >&2
  exit 1
fi
previous=$(gh api "repos/$GH_REPO/releases" --jq '[.[]|select(.draft==false and .prerelease==false)][0].tag_name // ""')
if [[ -n "$previous" ]]; then
  gh release download "$previous" -p update.json -O "$RUNNER_TEMP/previous.json"
  node -e 'const a=require(process.argv[1]), b=require("./release/update.json"); if(!(b.versionCode>a.versionCode))throw Error("versionCode must increase")' "$RUNNER_TEMP/previous.json"
fi
if [[ "$GITHUB_REF_TYPE" == tag ]]; then
  test "$GITHUB_REF_NAME" = "$tag"
else
  test "$GITHUB_REF" = refs/heads/main
  gh api -X POST "repos/$GH_REPO/git/refs" -f ref="refs/tags/$tag" -f sha="$GITHUB_SHA" --silent
fi
test "$(gh api "repos/$GH_REPO/commits/$tag" --jq .sha)" = "$GITHUB_SHA"
gh release create "$tag" --verify-tag --latest --title "EasyDebut $version" \
  --notes-file "releases/$version.md" release/{EasyDebut.apk,update.json,SHA256SUMS}
