
// define node.js require if required
if (typeof require == 'undefined') {
	require = IMPORTS.require;
}

// global module references
var sys = require ('sys');
var fs = require ('fs');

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
		try {
			fs.mkdirSync(path, 0777);
		} catch (e) {
			if (!e || e.code !== 'EEXIST') { throw e; }
		}
	}
}