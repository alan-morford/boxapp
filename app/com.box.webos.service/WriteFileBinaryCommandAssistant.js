var WriteFileBinaryCommandAssistant = function() {
}

function logLine(msg) {
	try {
		var line = '[' + new Date().toISOString() + '] ' + msg + '\n';
		var fd = fs.openSync ('/media/internal/boxlog.txt', 'a');
		fs.writeSync (fd, line, null, 'utf8');
		fs.closeSync (fd);
	} catch (e) {}
}

// Writes a binary-safe string (each JS string char code 0-255 represents one
// raw byte — the same convention ReadFileCommandAssistant uses via
// buffer.toString('binary')) to the given path. Used by the XHR-based
// upload/download rewrite, since the native com.palm.downloadmanager service
// and this service's own outbound networking were both found to be broken
// on this device — only the app's own XHR can reach Box directly.
WriteFileBinaryCommandAssistant.prototype.run = function(future) {
	var args = this.controller.args;

	if (!('path' in args) || !('contentBinary' in args)) {
		future.result = { returnValue: false, error: 'missing path or contentBinary' };
		return;
	}

	var t0 = Date.now();
	logLine('WriteFileBinary: starting, contentBinary.length=' + args.contentBinary.length +
	        ' path=' + args.path);

	try {
		var buffer = new Buffer(args.contentBinary, 'binary');
		var t1 = Date.now();
		logLine('WriteFileBinary: new Buffer() done in ' + (t1 - t0) + 'ms, buffer.length=' + buffer.length);

		var fd = fs.openSync (args.path, 'w');
		fs.writeSync (fd, buffer, 0, buffer.length, 0);
		fs.closeSync (fd);
		var t2 = Date.now();
		logLine('WriteFileBinary: fs write done in ' + (t2 - t1) + 'ms, total=' + (t2 - t0) + 'ms');

		future.result = { returnValue: true, bytesWritten: buffer.length };
	} catch (e) {
		logLine('WriteFileBinary: error: ' + String(e));
		future.result = { returnValue: false, error: String(e) };
	}
}
