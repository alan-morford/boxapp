var child_process = require('child_process');

var CurlUploadCommandAssistant = function() {
}

function logLine(msg) {
	try {
		var line = '[' + new Date().toISOString() + '] ' + msg + '\n';
		var fd = fs.openSync ('/media/internal/boxlog.txt', 'a');
		fs.writeSync (fd, line, null, 'utf8');
		fs.closeSync (fd);
	} catch (e) {}
}

// Uploads a file via a spawned curl process (see CurlDownloadCommandAssistant
// for why). Uses curl's native -F multipart form handling, which reads the
// file straight from disk in libcurl's own C code — no JS-side binary
// string encoding involved at all, unlike the earlier XHR-based attempt.
//
// Registered with subscribe:true (see services.json) for the same reason as
// CurlDownload: the real result only becomes available inside
// child_process.execFile's callback, after run() returns, and non-subscribed
// commands appear to silently drop any future.result assigned that late.
CurlUploadCommandAssistant.prototype.run = function(future, subscription) {
	var args = this.controller.args;

	if (!args.url || !args.localPath || !args.authToken || !args.attributes) {
		future.result = { returnValue: false, error: 'missing url, localPath, authToken, or attributes' };
		return;
	}

	var t0 = Date.now();
	logLine('CurlUpload: starting, url=' + args.url + ' localPath=' + args.localPath);

	var fileField = 'file=@' + args.localPath;
	if (args.fileName)    fileField += ';filename=' + args.fileName;
	if (args.contentType) fileField += ';type=' + args.contentType;

	var curlArgs = [
		'-k', '-s',
		'-X', 'POST',
		'-H', 'Authorization: Bearer ' + args.authToken,
		'-F', 'attributes=' + args.attributes + ';type=application/json',
		'-F', fileField,
		'--max-time', '120',
		args.url
	];

	child_process.execFile('/usr/bin/curl', curlArgs, { timeout: 130000, maxBuffer: 1024 * 1024 },
		function (err, stdout, stderr) {
			var elapsed = Date.now() - t0;
			var result;

			if (err) {
				logLine('CurlUpload: FAILED after ' + elapsed + 'ms: ' + String(err) +
				        ' stderr=' + String(stderr));
				result = { returnValue: false, error: String(err) };
			} else {
				logLine('CurlUpload: completed after ' + elapsed + 'ms, response(first 300)=' +
				        String(stdout).slice(0, 300));
				result = { returnValue: true, responseText: String(stdout) };
			}

			try {
				var f = subscription.get();
				f.result = result;
			} catch (e) {
				logLine('CurlUpload: subscription.get() push error: ' + String(e));
			}
		}
	);

	// Initial ack that the subscription is set up — app ignores this and
	// waits for the real result (identified by having responseText/error).
	future.result = { returnValue: true, subscribed: true };
}
