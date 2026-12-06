# Box for webOS

A revival of the official Box app (`com.box.webos`, last shipped as v1.0.21) for the HP
TouchPad. The original app spoke to Box's long-defunct v1.0 REST API with ticket-based auth; this
brings it up to Box's current v2.0 API with OAuth 2.0, and fixes upload/download, which were
both silently broken on this device.

**Status: login is now brokered by a shared, reusable OAuth helper** —
[oauth.wosa.link](https://oauth.wosa.link) (a separate project — the "webOS OAuth broker").
No more per-developer relay server: the device shows a short code, the user finishes signing in
on any modern phone/computer, and the device polls the broker for the resulting tokens. The
client secret lives only on the broker, never in the app.

## Download

Prebuilt `.ipk` releases are published on the
[Releases page](https://github.com/alan-morford/boxapp/releases) — grab the latest one and
install it with webOS Quick Install or `palm-install`, no build step required.

## What's in this repo

- `app/com.box.webos/` — the Enyo 1.0 UI application
- `app/com.box.webos/dashboard-window/` — an **app-local** copy of the Enyo dashboard window
  (used for upload/download notifications). The framework's own dashboard window lives under a
  different `file://` origin, which this old WebKit rejects with a flood of "Unsafe JavaScript
  attempt to access frame" errors; loading it from the app's own directory makes it same-origin.
  `BoxNet.Dashboard` (`source/Dashboard.js`) just points the framework `Dashboard` at it. (Same
  approach ReadOnTouch uses.)
- `app/com.box.webos.service/` — the companion webOS Node.js service (file I/O, curl-based
  network operations)
- `app/com.box.webos.package/` — package metadata. Also contains `postinst`/`prerm` scripts,
  kept for reference only — **the build no longer injects them** (see "Building" below).
- `build.sh` — builds the IPK with `palm-package` (app + service in one package); seeds `api.js`
  from the example if missing
- `index.html` — a static "authorized" landing page (GitHub Pages). The active login flow uses
  the broker's own success page; this is just a friendly fallback.

Screens of any size (TouchPad, or a phone running LuneOS): the file and search browsers use
static columns, like Preware 2 — `BoxNet.Widgets.ColumnPane` (`source/controls/column_pane.js`)
instead of Enyo's `SlidingPane`. On a wide screen the open file/folder takes the rest of the
width with as many parent folders as fit shown as 320px columns to its left; below 700px only
one pane is shown. The grabber at the left of a pane's toolbar works like Preware 2's: on a
wide screen tapping it closes the panes to its right, on a phone it goes back one pane (as
does the back gesture). The
login screen is a centered card with a QR code of the sign-in address, and stacks the QR above
the code on a narrow screen.

Downloads all go into one folder, `/media/internal/downloads/box/` (`BoxNet.DOWNLOAD_PATH`), with no
subfolders. If a file with the same name is already there, the app asks before replacing it
(single downloads, Open, and multi-select downloads alike).

Notifications follow the webOS pattern: each upload/download event fires a short **banner**
(the attention-grabbing pop) *and* updates a **dashboard** layer (the persistent entry in the
notification bar) — a banner alone can't persist, and a dashboard alone doesn't pop.

## Building

```
cp app/com.box.webos/source/api/api.js.example app/com.box.webos/source/api/api.js
# edit api.js: set BROKER_BASE_URL (your oauth.wosa.link broker) and APP_NAME ("box").
# No Box client id/secret goes here — those live on the broker.
./build.sh
```

You'll also need to configure the `box` app on the broker (its Box client id/secret + the
`https://oauth.wosa.link/callback.php` redirect URI) — that lives in the separate OAuth broker
project, not this repo.

Install the resulting `.ipk` with **webOS Quick Install** or `palm-install` — either works.

> **Note on the build:** an earlier `build.sh` unpacked the `.ipk` with `ar` and injected a
> `postinst`/`prerm`, then repacked it. That was the cause of "app could not be installed":
> WOSQI runs an injected `postinst` during install, and this device fails/hangs the install when
> it does. `palm-package` bundles and registers the app + service on its own with no such step
> (as webOSArchive/webos-bluebubbles-synergy demonstrates), so the injection is gone.

### Service network access (upload/download)

The `postinst` used to re-register the service under the unsandboxed
`run-homebrew-js-service` runner, on the theory the default runner blocked outbound curl.
**That turned out to be unnecessary** — confirmed on-device by the boot diagnostics:

- the service's own Node `https`/`net` *is* blocked (`TestHttps` → `ECONNREFUSED`), but
- a spawned `curl` (curl 7.88.1 / OpenSSL 1.1.1w) reaches Box fine under the **standard**
  service runner (`TestCurl` → `http_code=401`, i.e. it connected and got a real HTTP reply),
  and both upload and download work on the plain `palm-package` build.

So the homebrew runner and its `postinst` are not needed, and the install-breaking `.ipk`
surgery is gone. The `postinst`/`prerm` remain in `app/com.box.webos.package/` for reference
only, in case a future device/OS version proves to need the unsandboxed runner.

## The three problems this revival had to solve

### OAuth login
Box's post-login "Grant access" consent screen requires JS/CSS neither the device's built-in
WebView nor a newer installed browser (QupZilla, Chromium ~56) can render — both go blank
white at that exact step, confirmed by testing the identical URL in a real desktop browser
(which renders it fine). On top of that, the device's 2009-era TLS stack can't even complete a
handshake with Box's OAuth endpoints.

The fix is to move *all* of OAuth off the device. Login is brokered by
[oauth.wosa.link](https://oauth.wosa.link) using a code-based hand-off (the same pattern
[instapaper-auth](https://github.com/webOSArchive/instapaper-auth) pioneered, generalized to
any service):

1. the app asks the broker for a short code and shows it, alongside `oauth.wosa.link/box`;
2. the user opens that URL on any modern device, enters the code, and approves access on Box's
   consent screen there (a browser that can actually render it);
3. the broker exchanges the authorization code for tokens **server-side** and parks them
   against the code;
4. the app polls the broker and picks up the tokens — then refreshes them later via the broker
   too, so the Box client secret never ships inside the IPK.

This replaced the earlier developer-run relay server and the on-device
`127.0.0.1:9080` redirect listener, both now removed. The broker is a separate project.

### Upload / download
Both were silently broken:
- The native `palm://com.palm.downloadmanager` service (what the original app used) has a
  broken/outdated TLS stack on this device — every request failed with a signature matching
  libcurl's `SSL_CONNECT_ERROR`.
- The app's own webOS service turned out to be blocked from making *any* outbound network
  connection at all, independent of that.
- A spawned `curl` process, however, reaches Box fine — so upload/download now shell out to
  curl directly (`child_process.execFile`), which also sidesteps binary-data-through-XHR
  encoding problems entirely, since libcurl handles file I/O natively in C. This works under the
  **standard** service runner (see "Service network access" above) — no `postinst` needed.
- Downloads also depend on the destination folder existing: `curl -o` won't create parent
  directories, and `CreateDirCommandAssistant` had an inverted existence check that meant a new
  download folder was never actually created (curl then failed to open its output file). That's
  fixed, and the download assistant now ensures the destination directory itself.

## Reading the logs

There is **one** log stream: the live console, reached over **novacom**. There used to be a
second, persistent `/media/internal/boxlog.txt` file the service and app wrote diagnostics to —
that's been removed in favor of novacom-only logging (only one novacom session can be attached to
the device at a time anyway, same constraint WOSQI competes with, so a second always-on log file
wasn't buying much). If you're hunting for `boxlog.txt` in older notes, it no longer exists —
everything now goes through `console.log`/`this.log()`.

### Console log (`/var/log/messages`) — app + service

Both the Enyo app and the Node service log here:
- **App (UI):** the app-side code uses `this.log()` / `this.warn()` / `this.error()` (Enyo's
  logging, i.e. `enyo.log`), plus plain `console.log(...)` in a few places. Lines look like
  `LoginForm.gotAuthCode: getAuthCode reply: …`.
- **Service:** the Node service's `console.log(...)` also lands here (this is what the `Curl*`/
  `*CommandAssistant.js` files' `logLine()` helpers write to now, instead of a file).

This requires the device to be in **Developer Mode** and reachable over **novacom** (the same
transport WOSQI uses). Then, from your computer:

```sh
# Follow just this app's lines, live (easiest):
palm-log -f com.box.webos

# Or open a device shell and tail the raw system log:
novaterm                       # (or: novacom -t open tty://)
tail -f /var/log/messages
tail -f /var/log/messages | grep com.box.webos     # filter to this app
```

Controlling verbosity: drop a `framework_config.json` in `app/com.box.webos/` (same format
readontouch uses, `{ "logLevel": 0 }`). Lower = quieter — `error`/`warn` survive lower levels,
plain `log` is dropped first. With no file present, Enyo's default shows everything, so the
`this.log()` diagnostics are visible during development.

**Only one novacom session at a time.** `palm-log -f`/`novaterm` and webOS Quick Install both need
exclusive device access — don't leave a tail running in the background while a build is pending
install; kill it before telling anyone a new `.ipk` is ready to test.

> **Diagnostics:** the boot-time `TestHttps`/`TestCurl` probes (in `splash.js` + the service) and
> the verbose `login.js` `this.log()` lines are development aids, not required for the app to run.
> They're safe to trim for a release build if you want quieter logs.

## Credits

Community references that were genuinely useful while figuring this out:
[webOSArchive/instapaper-auth](https://github.com/webOSArchive/instapaper-auth),
[codepoet80/webos-urlassist](https://github.com/codepoet80/webos-urlassist), and
[codepoet80/webos-webdavclient](https://github.com/codepoet80/webos-webdavclient) (the curl +
service-runner approach upload/download ended up using).
