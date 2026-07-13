#!/bin/bash
#
# Build script for Box webOS (Enyo app + companion Node service, one package).
#
# palm-package bundles the app AND the service together on its own when you
# hand it the app dir, the service dir, and the package dir — that is the
# whole build. (See webOSArchive/webos-bluebubbles-synergy, which ships an
# app + a network-using service with nothing more than
# `palm-package app service package accounts`.)
#
# An earlier version of this script unpacked the .ipk with `ar`, injected a
# postinst/prerm, and repacked it. That step turned out to be the reason the
# package would not install: WOSQI runs an injected postinst during install,
# and this device fails/hangs the install when it does. palm-package already
# registers the service correctly without it, so the surgery is gone.
#
# See "Service network access" in README.md if you need the service to run
# under the unsandboxed run-homebrew-js-service runner; that is a runtime
# concern handled separately, NOT by rewriting the .ipk at build time.

set -e

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$SCRIPT_DIR"

# api.js holds the broker config and is git-ignored (created from the example).
# Without it the app has no BoxNet.Api and silently won't work, so make sure it
# exists before packaging. Seed it from the example (whose defaults point at the
# shared oauth.wosa.link broker) and tell the user to review it.
API_JS="app/com.box.webos/source/api/api.js"
API_EXAMPLE="app/com.box.webos/source/api/api.js.example"
if [ ! -f "$API_JS" ]; then
	if [ ! -f "$API_EXAMPLE" ]; then
		echo "ERROR: neither $API_JS nor $API_EXAMPLE exists — cannot build."
		exit 1
	fi
	echo "NOTE: $API_JS was missing; created it from api.js.example."
	echo "      >>> Review it and set BROKER_BASE_URL / APP_NAME if you are not"
	echo "      >>> using the shared https://oauth.wosa.link broker. <<<"
	echo ""
	cp "$API_EXAMPLE" "$API_JS"
fi

APP_ID="com.box.webos"
VERSION=$(grep -o '"version"[[:space:]]*:[[:space:]]*"[^"]*"' app/com.box.webos/appinfo.json | cut -d'"' -f4)
IPK_FILE="${APP_ID}_${VERSION}_all.ipk"

echo "Building version: $VERSION"

rm -f com.box.webos_*.ipk
palm-package app/com.box.webos.package app/com.box.webos app/com.box.webos.service

if [ ! -f "$IPK_FILE" ]; then
	echo "ERROR: palm-package failed - IPK not created"
	exit 1
fi

echo ""
echo "Build successful: $IPK_FILE"
ls -lh "$IPK_FILE"
echo ""
echo "Install with webOS Quick Install (WOSQI), or: palm-install \"$IPK_FILE\""
