var AppendLogCommandAssistant = function() {
	console.log ("AppendLogCommandAssistant created...");
}

// Appends a timestamped line to /media/internal/boxlog.txt. Temporary
// debugging aid: this device has no accessible console, so upload/download
// diagnostics get written here instead of alert()'d or console.log'd.
//
// Uses fs.openSync/writeSync/closeSync rather than fs.appendFileSync —
// this codebase's other commands (ReadFile, CreateDir) only ever use the
// most primitive fs functions (readFileSync, readdirSync, mkdirSync), which
// suggests this service runs on an old enough Node that convenience
// wrappers like appendFileSync (added ~v0.8) may not exist at all.
AppendLogCommandAssistant.prototype.run = function(future) {
	var args = this.controller.args;

	try {
		var line = '[' + new Date().toISOString() + '] ' + (args.message || '') + '\n';
		var fd = fs.openSync ('/media/internal/boxlog.txt', 'a');
		fs.writeSync (fd, line, null, 'utf8');
		fs.closeSync (fd);
		future.result = { returnValue: true };
	} catch (e) {
		future.result = { returnValue: false, error: String(e) };
	}
}
