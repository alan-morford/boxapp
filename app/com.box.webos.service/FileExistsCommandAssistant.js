var FileExistsCommandAssistant = function() {
}

// Checks whether files exist in a folder.
//
// args: { path, fileName } -> { exists: bool }
//    or { path, fileNames: [..] } -> { exists: bool (any of them), existing: [names that exist] }
// plus contextInfo echoed back.
//
// Always replies — a folder that doesn't exist yet simply means "no files"
// (the old version returned nothing at all in that case, so the caller's
// onSuccess/onFailure never fired). Synchronous, so the reply is set before
// run() returns (older webOS Node, e.g. the Pre3, is not guaranteed to
// deliver a result assigned later in a callback).
FileExistsCommandAssistant.prototype.run = function(future) {
	var args = this.controller.args;
	var ctx = ('contextInfo' in args) ? args.contextInfo : null;

	var names = null;
	if (args.fileNames && args.fileNames.length !== undefined) {
		names = args.fileNames;
	} else if ('fileName' in args) {
		names = [args.fileName];
	}

	if (!args.path || !names) {
		future.result = { returnValue: false, error: 'missing path or fileName(s)', contextInfo: ctx };
		return;
	}

	var present = {};
	try {
		var files = fs.readdirSync (args.path);
		for (var i = 0; i < files.length; i++) {
			present[files[i]] = true;
		}
	} catch (e) {
		// folder doesn't exist (yet): nothing in it
	}

	var existing = [];
	for (var j = 0; j < names.length; j++) {
		if (present[names[j]] === true) {
			existing.push (names[j]);
		}
	}

	future.result = {
		returnValue: true,
		exists: existing.length > 0,
		existing: existing,
		contextInfo: ctx
	};
}
