
// define node.js require if required
if (typeof require == 'undefined') {
	require = IMPORTS.require;
}

// global module references
var sys = require ('sys');
var fs = require ('fs');

// Lunacy (webOS apps on Android, also Luna DE on desktops) runs this service on
// Node 12, and its /usr/bin/curl is Lunacy's own curl.js, which knows only the
// options services commonly use: no --speed-time/--speed-limit, no -F. Its
// /etc/palm-build-info names it ("BUILDNAME=Lunacy", "Lunacy Luna DE").
// Paths stay webOS paths there: Lunacy maps /media/internal/downloads onto
// Android's Download folder for fs, child processes and the app alike.
var BOX_IS_LUNACY = (function () {
	try {
		return /Lunacy/.test (String (fs.readFileSync ('/etc/palm-build-info')));
	} catch (e) {
		return false;
	}
}) ();

// Recursively create a directory (like `mkdir -p`), one segment at a time.
// Space-safe because it never touches a shell. Ignores "already exists";
// rethrows anything else. Shared by the dir-creator and the curl downloader.
function ensureDirSync(dir) {
	if (!dir) return;
	var segs = String(dir).split('/');
	var path = '';
	for (var i = 0; i < segs.length; i++) {
		if (segs[i] === '') continue;      // skip leading '' from the root slash
		path += '/' + segs[i];
		// Skip parts that already exist. Older webOS Node (2.x phones, e.g. the
		// Pre3) doesn't set e.code on errors, so "already exists" can't be
		// recognised by code alone: check first, then fall back to the message.
		var st = null;
		try { st = fs.statSync(path); } catch (e1) {}
		if (st) {
			if (!st.isDirectory()) { throw new Error('not a directory: ' + path); }
			continue;
		}
		try {
			fs.mkdirSync(path, 0777);
		} catch (e) {
			var msg = String(e && (e.code || e.message || e));
			if (msg.indexOf('EEXIST') < 0) { throw e; }
		}
	}
}
// Service-level assistant (services.json "assistant"). Its only job is a
// LuneOS fix: the framework creates an "activity" for every command through
// Foundations' PalmCall, but it only gives PalmCall a bus handle for
// com.palm./com.webos./org.webosports. services. Without one, PalmCall falls
// back to an unnamed handle, which LuneOS rejects ("basic_string null not
// valid"), so every command waited forever. Register our own handle instead.
// Old webOS (TouchPad, Pre3: Node 0.2) must NOT get this: the unnamed
// fallback works there, and the private-bus route ("privatebus": true) is
// refused by ls-hubd. LuneOS is the only target with a modern Node.
var BoxServiceAssistant = function () {
};

BoxServiceAssistant.prototype.setup = function () {
	try {
		var major = parseInt (String (process.version).replace (/^v/, '').split ('.')[0], 10);
		if (major < 1) return;           // old webOS: leave PalmCall alone

		var pc = (typeof PalmCall !== 'undefined') ? PalmCall : null;
		if (!pc && typeof IMPORTS !== 'undefined' && IMPORTS.foundations)
			pc = IMPORTS.foundations.Comms.PalmCall;
		var disp = this.controller && this.controller._privateDispatcher;
		console.log ('BoxServiceAssistant: Node ' + process.version + ' PalmCall=' + !!pc +
		             ' handleSet=' + !!(pc && pc._handle) + ' dispatcher=' + !!disp);
		if (pc && !pc._handle && disp) {
			pc.register (disp.getHandle ());
			console.log ('BoxServiceAssistant: registered bus handle with PalmCall');
		}
	} catch (e) {
		console.error ('BoxServiceAssistant: could not register bus handle: ' + e);
	}
};
