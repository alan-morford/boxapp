//
// ReadFileCommandAssistant.js
//
// reads the contents of specified file path
//

var ReadFileCommandAssistant = function() {
}

// Watched live via `palm-log -f com.box.webos` (novacom) instead of
// writing to boxlog.txt.
function logLine(msg) {
	console.log (msg);
}

ReadFileCommandAssistant.prototype.run = function(future) {
	var args = this.controller.args;

	// check if path is missing...
	if (!('path' in args))
		return;

	var t0 = Date.now();
	logLine('ReadFile: starting fs.readFileSync(' + args.path + ')');

	var buffer = fs.readFileSync (args.path);
	var t1 = Date.now();
	logLine('ReadFile: fs.readFileSync done in ' + (t1 - t0) + 'ms, ' +
	        (buffer ? buffer.length : 'null') + ' bytes');

	if (buffer) {
		var contents = buffer.toString ('binary');
		var t2 = Date.now();
		logLine('ReadFile: toString(binary) done in ' + (t2 - t1) + 'ms, result length=' + contents.length);

		future.result = { 'contents': contents };
		logLine('ReadFile: future.result set, total time ' + (Date.now() - t0) + 'ms');
	}
}
