var CreateDirCommandAssistant = function() {
}

// Creates a folder (recursively), synchronously, and reports the real result.
//
// The previous version had three bugs: its readdir() existence check was
// inverted (so a NOT-yet-existing directory was treated as already existing and
// never created), the mkdir was non-recursive, and it returned success before
// the async check even ran. That made every fresh download folder silently
// absent, so the curl download couldn't open its output file (curl exit 23).
CreateDirCommandAssistant.prototype.run = function(future) {
	var args = this.controller.args;
	console.log("CreateDir Arguments: " + JSON.stringify(args));

	if (!('path' in args)) {
		future.result = { returnValue: false, error: 'missing path' };
		return;
	}

	var ok = true, errMsg = null;
	try {
		ensureDirSync(args.path);          // mkdir -p, space-safe (shared helper in globals.js)
		console.log('CreateDir: ensured ' + args.path);
	} catch (e) {
		ok = false;
		errMsg = String(e && e.message ? e.message : e);
		console.log('CreateDir: FAILED for ' + args.path + ': ' + errMsg);
	}

	future.result = {
		returnValue: ok,
		error: errMsg,
		contextInfo: 'contextInfo' in args ? args.contextInfo : null
	};
}
