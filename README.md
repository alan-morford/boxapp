# Box for webOS

A revival of the official Box app (`com.box.webos`, last shipped as v1.0.21) for the HP
TouchPad, running [WebOS Ports LunaCE](https://github.com/webOSArchive) on real hardware.
The original app spoke to Box's long-defunct v1.0 REST API with ticket-based auth; this
brings it up to Box's current v2.0 API with OAuth 2.0, and fixes upload/download, which were
both silently broken on this device.

**Status: personal build, not packaged for general use yet.** Login currently depends on a
relay server the developer runs on their own machine (see "OAuth login" below) — it works,
but it isn't something another user can just install and use out of the box. A proper
general-purpose OAuth method is planned for a future update.

## What's in this repo

- `app/com.box.webos/` — the Enyo 1.0 UI application
- `app/com.box.webos.service/` — the companion webOS Node.js service (file I/O, curl-based
  network operations, OAuth redirect handling)
- `app/com.box.webos.package/` — package metadata, `postinst`/`prerm` install scripts
- `build.sh` — builds the IPK, including injecting `postinst`/`prerm` (`palm-package` doesn't
  do this on its own)
- `index.html` — a static OAuth-callback fallback page (GitHub Pages), not currently used by
  the active login flow

## Building

```
cp app/com.box.webos/source/api/api.js.example app/com.box.webos/source/api/api.js
# edit api.js: fill in your own Box developer app credentials + redirect URI
./build.sh
```

Install the resulting `.ipk` via **webOS Quick Install**, not `palm-install` — the latter
skips the `postinst` script this app now depends on for service registration.

## The three problems this revival had to solve

### OAuth login
Box's post-login "Grant access" consent screen requires JS/CSS neither the device's built-in
WebView nor a newer installed browser (QupZilla, Chromium ~56) can render — both go blank
white at that exact step, confirmed by testing the identical URL in a real desktop browser
(which renders it fine). Rather than fight an unwinnable rendering battle, login happens in
*any* external browser instead, redirecting to a small relay server that the device polls for
the resulting code. Not a general solution yet — see the status note above.

### Upload / download
Both were silently broken:
- The native `palm://com.palm.downloadmanager` service (what the original app used) has a
  broken/outdated TLS stack on this device — every request failed with a signature matching
  libcurl's `SSL_CONNECT_ERROR`.
- The app's own webOS service turned out to be blocked from making *any* outbound network
  connection at all, independent of that.
- A spawned `curl` process, however, reaches Box fine — so upload/download now shell out to
  curl directly (`child_process.execFile`), which also sidesteps binary-data-through-XHR
  encoding problems entirely, since libcurl handles file I/O natively in C.
- Getting curl to work at all required re-registering the service to run via
  `run-homebrew-js-service` (a different, unsandboxed service runner) instead of the default —
  handled by `postinst`, hence the webOS Quick Install requirement above.

### Debugging without a console
This device has no accessible developer console in this workflow. `/media/internal/boxlog.txt`
(written via the service's `AppendLog` command) became the standing debug log for the whole
project — worth knowing about if you're picking this back up later.

## Credits

Community references that were genuinely useful while figuring this out:
[webOSArchive/instapaper-auth](https://github.com/webOSArchive/instapaper-auth),
[codepoet80/webos-urlassist](https://github.com/codepoet80/webos-urlassist), and
[codepoet80/webos-webdavclient](https://github.com/codepoet80/webos-webdavclient) (the curl +
service-runner approach upload/download ended up using).
