#!/usr/bin/env bash
# generated-content-danger-will-robinson
# Verifies the PNW Powder Chase mirror is complete, unmodified, and free of
# host-injected Cloudflare content. Hashes pinned from the 2026-12-29 snapshot.
set -euo pipefail
cd "$(dirname "$0")/.."
fail=0

if [ ! -d mirror ]; then
  echo "FAIL mirror/ directory missing"
  exit 1
fi

check() { # $1=path-under-mirror, $2=expected-sha256
  local f="mirror/$1" want="$2" actual
  if [ ! -f "$f" ]; then echo "FAIL $f (missing)"; fail=1; return; fi
  actual=$(sha256sum "$f" | cut -d' ' -f1)
  if [ "$actual" = "$want" ]; then echo "OK   $f"
  else echo "FAIL $f (hash mismatch: got $actual)"; fail=1; fi
}

# index.html: CF-injection stripped (see Task 1.3)
check index.html    ebefb0f97e5f066580614e508bd7523fe687fcb1f672ad9b44b4b4b2995cc683
check park.js       3f60ef524d57406038a7de329b70186d7de5b93ffdbf91311905cd17382b92ab
check alaska.js     a4f7718e3a38be7e4b44436eaece5318941c94058b66baa84684a75c0b3ecc1f
check main.js       ee1d50108e08227f17efd3f92265fc3ddb9d4b63e2e93490556d91323d07cc23
check game.ttf      53550669f93c07de6221e051905462f862066459eb50148268b5628104a58a30
check sunset.webp   9c1ed8a06fe92f0ecf6d232413232808b5b278e5b208d244f6e39cbaa85f5a38
check chugach.webp  3bc7338ac8f3f192916a5180f1f2182ae2e3384539373fd014daf1fa69d5a469
check face.webp     c990777c6ed54154de3a803ffbb5a08c2d41b84ba4b4b97eece302e3cb1bbc36
check sendit.webp   278d6d5f1bb9184c0eb6aaa0f0eae649212a444e674141f220376d43cd3e3740
# apres/ postcard images (referenced dynamically at main.js:230,244 — missed in the original 9-file inventory)
check apres/snoqualmie.webp  00d3ec25a689246c0c706828c0ad0913a2491f21bc992c54238bda54794faa1b
check apres/crystal.webp     11942a977f1d9b5e983581feaa11125d633c7c98cb871450c6501b2a7967ab43
check apres/stevens.webp     ba0e09c2cf20af8b443f96826ecb39a42be9f28a64e62b830b6a43b6da0bcaac
check apres/mission.webp     5651a2c61e1b84310db0f1c22dd94cc8e22934eb5be582bc3134b65499ce25b7
check apres/whistler.webp    6df8f17e324faa40246476b30d54fd967c34bc14e2bacca20ece4338bd18531a
check apres/revelstoke.webp  9991e44eed685ac9fa9adcd4fe28d14d8429fb870b9295974cebc7e36c5bf174
check apres/baker.webp       a5c518136c42f4fccd95307c075f9924eb81249b54450794d4237e9917261004

if grep -rqF '__CF' mirror/ || grep -rqF 'cdn-cgi' mirror/; then
  echo "FAIL host-injected Cloudflare content remains"
  fail=1
else
  echo "OK   no host injection"
fi

if [ "$fail" = 0 ]; then echo "MIRROR VERIFIED"; else echo "MIRROR FAILED"; exit 1; fi