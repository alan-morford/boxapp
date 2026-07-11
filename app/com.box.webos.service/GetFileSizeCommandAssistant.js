var GetFileSizeCommandAssistant = function() {
	console.log ("GetFileSizeCommandAssistant created...");
}

// Returns the on-disk size (bytes) of the file at the given path, or -1 if
// it doesn't exist. Used to verify downloads actually got real content
// instead of trusting the download manager's "completed" flag alone.
GetFileSizeCommandAssistant.prototype.run = function(future) {
	var args = this.controller.args;

	if (!('path' in args)) {
		future.result = { returnValue: false };
		return;
	}

	try {
		var stat = fs.statSync (args.path);
		future.result = { returnValue: true, size: stat.size };
	} catch (e) {
		future.result = { returnValue: true, size: -1, error: String(e) };
	}
}
