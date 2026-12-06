# CLAUDE.md — read this before changing anything

This is **Box for webOS** — an Enyo 1.0 app + a Node service for the HP TouchPad (a 2011
device). It works today: login, upload, download, notifications. Most "obvious" changes here
are wrong because the platform is ancient and weird. This file is the short list of things that
will waste your afternoon if you don't know them. The full story is in `README.md`.

## The cliffs — do NOT do these (each one already bit us)

1. **Don't do OAuth on the device.** The TouchPad can't render Box's consent page, and its
   2009-era TLS can't even handshake with Box's OAuth servers. Login is brokered by
   **oauth.wosa.link** (a separate service, see `../oauth-broker/`). The device shows a code, the
   user signs in on a real phone/PC, the device polls for tokens. The broker is a **separate**
   project (hosted at oauth.wosa.link) — it is not in this repo. **Never** put the Box
   client_id/secret in the app, and never try to open Box's login in a WebView.

2. **Never modify the `.ipk` after `palm-package`.** No `ar`/`tar` surgery, no injecting a
   `postinst`. `palm-package` bundles the app + service correctly on its own. An injected
   `postinst` makes the install hang and fail ("app could not be installed"). `build.sh` is just
   `palm-package` for exactly this reason — keep it that way.

3. **Bump the version before every reinstall.** webOS won't cleanly reinstall the *same*
   version. Increment `"version"` in `app/com.box.webos/appinfo.json` **and**
   `app/com.box.webos.package/packageinfo.json` **and** `BoxNet.APP_VERSION` in
   `source/constants.js` (keep all three identical). Miss the last one and the in-app update
   check compares the old number, so the new release keeps offering itself as an update.

4. **ES5 only.** The app runs on 2009 WebKit and the service on an ancient Node. No `let`/
   `const`, no arrow functions, no `Promise`/`fetch`, no template literals. Use `var` and
   callbacks. If you write modern JS it will silently break on-device even though it "looks fine."
   The service must also run on webOS 2.x phones (Pre3), whose Node is older still: it has no
   `https` module, and its errors have no `e.code` (only `e.message`, e.g. "EEXIST, ..."). A
   service file that fails to load (e.g. a top-level `require('https')`) stops the loader, and
   every command listed after it in `sources.json` silently doesn't exist.

5. **New JS file? Register it or it won't load — with no error.** App files go in
   `app/com.box.webos/depends.js`; service files go in `app/com.box.webos.service/sources.json`
   (and a service *command* also needs an entry in `services.json`). Forgetting this is a silent
   no-op, not a crash.

6. **Leave the dashboard notifications alone.** They use an *app-local* copy of the dashboard
   window (`app/com.box.webos/dashboard-window/` + `source/Dashboard.js` → `BoxNet.Dashboard`).
   If you "simplify" it back to the framework `kind: "Dashboard"`, you get a flood of "Unsafe
   JavaScript attempt to access frame" errors (cross-origin window). Each notification fires a
   **banner** (the pop) *and* a **dashboard** layer (the persistent entry) — that's the webOS
   pattern; don't drop one. **Exception: LuneOS.** There `BoxNet.Dashboard` switches to the
   system window (`$palm-system/...`, as LuneOS's own Email app does): LuneOS has no
   cross-origin problem and has restyled that window for its notification list, so the old
   app-local copy looked wrong there. Keep both paths.

7. **Don't set content into a `ModalDialog`'s children before it opens.** This old Enyo creates a
   dialog's children lazily, so `this.$.something.setContent(...)` throws
   "setContent of undefined". Show inline controls instead (that's why the login code is inline).

8. **Don't bring back `SlidingPane` or fixed tablet widths.** The browsers use
   `BoxNet.Widgets.ColumnPane` (`source/controls/column_pane.js`, modelled on Preware 2's
   ColumnPanels) so the app works on phone-size screens (LuneOS) as well as the TouchPad. Panes
   get their left/width from it; don't give them CSS widths. Two gotchas it already hit:
   Enyo 1.0's `enyo.indexOf` stops at a falsy element (never finds `0`), and this WebKit shrinks
   an absolutely positioned `-webkit-box` to its content unless it also has a height.

9. **`enyo.PalmService` replies go to a method *name*, never a function.** Enyo 1.0 dispatches
   `onSuccess`/`onFailure` as `owner[name]`; passing a function (or `enyo.bind(...)`) is silently
   ignored. Use named handlers and match replies through `contextInfo` (see
   `DownloadManager.findExisting`).

10. **LuneOS (phones) runs the same ipk, with two differences that already bit us.**
    - *Service:* the old service framework only gives Foundations' `PalmCall` a bus handle for
      `com.palm.`/`com.webos.`/`org.webosports.` services, and LuneOS rejects the unnamed
      fallback, so every command hung. `BoxServiceAssistant` (`globals.js`, named in
      `services.json`) registers our own handle, on modern Node only. Don't "fix" it with
      `"privatebus": true` instead: webOS 2/3 then refuse the service's activity calls.
    - *CSS:* its Chromium draws an Enyo button's plain border when only `-webkit-border-image`
      is switched off (add `border:none`), and places an absolutely positioned child of a
      `-webkit-box` at the row start, not after the previous sibling (give it an explicit `left`).
    - Install: `adb push` the ipk, then `luna-send luna://com.webos.appInstallService/install`
      (keep the subscription open until it reports installed).

## How to build / install / test

```sh
./build.sh                                   # needs the webOS SDK (palm-package) on PATH
# then install with webOS Quick Install (WOSQI), or:
palm-install com.box.webos_<version>_all.ipk
```

`build.sh` seeds `api.js` from `api.js.example` if it's missing (git-ignored). Remember to bump
the version first (cliff #3). If an install misbehaves, the device may be caching an old build —
do a Luna restart or reboot.

## How to see what's happening (there is no on-device console)

- **`palm-log -f com.box.webos`** — live app + service logs (needs Developer Mode + novacom).
  This is now the *only* diagnostic mechanism — `boxlog.txt` file logging was removed (all
  diagnostics go through `console.log`/`this.log()` instead) since only one novacom session can
  be attached at a time anyway. See `README.md` → "Reading the logs".
- Only one novacom session (`palm-log -f` / `novacom -t open tty://`) can be attached at once —
  it competes with webOS Quick Install for the device. Don't leave one running in the background
  while a build is pending install.

## Where things live

| Area | Files |
|------|-------|
| Login (brokered) | `source/views/login.js`, `source/api/api.js`, `source/views/splash.js` |
| Box REST API | `source/api/api.js`, `source/api/api_result_parser.js` |
| Upload / download | `source/utils/downloader.js`, `source/tasks/{download,upload}_manager.js` (multi-file download queue: `queueDownloads`) |
| Pane layout (any screen size) | `source/controls/column_pane.js`, `source/views/folder_list_cont.js`, `source/views/search_browser.js` |
| Node service | `app/com.box.webos.service/*CommandAssistant.js` (+ `services.json`, `sources.json`, `globals.js`) |
| Notifications | `source/Dashboard.js`, `dashboard-window/`, the managers above |
| The OAuth broker (server) | a **separate** project/deploy (oauth.wosa.link) — not in this repo |

## Networking reality (why the service shells out to curl)

The service's own Node `https`/`net` is blocked on this device (`ECONNREFUSED`). A spawned
`curl` process reaches Box fine under the **standard** service runner — so upload/download call
`curl` via `child_process.execFile`. This is confirmed working; you do **not** need
`run-homebrew-js-service` or a `postinst` (see cliff #2). The app's own XHR to the broker relies
on the user having a TLS/proxy workaround configured for the device — that's their setup, not
something you fix in this code.

## When in doubt

Read `README.md` first. If a change feels like it "should" be simpler (do OAuth on device,
inject a postinst, use the framework dashboard, write modern JS) — re-read the matching cliff
above. The simple-looking version is the one that already failed.
