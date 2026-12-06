// BoxNet.Dashboard — the framework's enyo.Dashboard, but pointed at an
// app-local dashboard window instead of the framework's own
// ($palm-system/dashboard-window/dashboard.html).
//
// Why: the framework window lives under file:///usr/palm/frameworks/... which
// this old WebKit treats as a different origin than the app
// (file:///media/cryptofs/apps/...). Every dashboard update then throws
// "Unsafe JavaScript attempt to access frame ... Domains, protocols and ports
// must match." Loading the dashboard window from the app's own directory makes
// it same-origin, so the notifications work silently. (Same fix ReadOnTouch
// uses; the dashboard-window/ folder is copied from there.)
//
// LuneOS is the exception: its Chromium-based WebAppMgr has no such origin
// problem, and LuneOS ships a much-refined framework dashboard window (sized
// to its notification list, phone look, 48px icon cap...). There we use the
// system window, exactly as its own Email app does. The app-local copy is the
// old TouchPad window and looks wrong in LuneOS's notification list.
enyo.kind({
	name:      "BoxNet.Dashboard",
	kind:      "Dashboard",
	indexPath: "dashboard-window/dashboard.html",
	// status-bar icon while the dashboard is up (default: a generic one)
	smallIcon: "images/notify_box_small.png",

	create: function () {
		this.inherited (arguments);
		if (BoxNet.isLuneOS ()) {
			this.indexPath = "$palm-system/dashboard-window/dashboard.html";
		}
	}
});

// LuneOS runs apps in Chromium (WebAppMgr); webOS 2.x/3.x's old WebKit never
// reports "Chrome" in its user agent.
BoxNet.isLuneOS = function () {
	return /Chrome\//.test (navigator.userAgent || '');
};
