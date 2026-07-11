#!/bin/bash
#
# Build script for Box webOS.
#
# palm-package doesn't include postinst/prerm in the control archive, so
# this manually injects them after the initial packaging — same approach as
# https://github.com/codepoet80/webos-webdavclient's build.sh, needed here
# so the service's roles.json (outbound network permission) actually gets
# installed to /var/palm/ls2/roles/ on install.

set -e

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$SCRIPT_DIR"

APP_ID="com.box.webos"
VERSION=$(grep -o '"version"[[:space:]]*:[[:space:]]*"[^"]*"' app/com.box.webos/appinfo.json | cut -d'"' -f4)
IPK_FILE="${APP_ID}_${VERSION}_all.ipk"
TEMP_DIR="/tmp/box_ipk_build_$$"

echo "Building version: $VERSION"

rm -f "$IPK_FILE"
palm-package app/com.box.webos.package app/com.box.webos app/com.box.webos.service

if [ ! -f "$IPK_FILE" ]; then
	echo "ERROR: palm-package failed - IPK not created"
	exit 1
fi

echo "Injecting postinst/prerm into package..."
mkdir -p "$TEMP_DIR"
cp "$IPK_FILE" "$TEMP_DIR/"
cd "$TEMP_DIR"

ar -x "$IPK_FILE"
tar -xzf control.tar.gz
cp "$SCRIPT_DIR/app/com.box.webos.package/postinst" ./postinst
cp "$SCRIPT_DIR/app/com.box.webos.package/prerm" ./prerm
chmod 755 ./postinst ./prerm
tar -czf control.tar.gz ./control ./postinst ./prerm

ar -r "$IPK_FILE" debian-binary control.tar.gz data.tar.gz

mv "$IPK_FILE" "$SCRIPT_DIR/"
cd "$SCRIPT_DIR"
rm -rf "$TEMP_DIR"

echo ""
echo "Build successful: $IPK_FILE"
ls -lh "$IPK_FILE"
echo ""
echo "Install using webOS Quick Install (not palm-install) so postinst actually runs."
