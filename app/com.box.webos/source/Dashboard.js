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
enyo.kind({
	name:      "BoxNet.Dashboard",
	kind:      "Dashboard",
	indexPath: "dashboard-window/dashboard.html"
});
