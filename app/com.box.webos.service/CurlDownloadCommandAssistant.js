var child_process = require('child_process');

var CurlDownloadCommandAssistant = function() {
}

function logLine(msg) {
	try {
		var line = '[' + new Date().toISOString() + '] ' + msg + '\n';
		var fd = fs.openSync ('/media/internal/boxlog.txt', 'a');
		fs.writeSync (fd, line, null, 'utf8');
		fs.closeSync (fd);
	} catch (e) {}
}

// Downloads a file via a spawned curl process instead of Node's own
// https/net modules (confirmed via TestCurl/TestHttps diagnostics that this
// service's own networking gets ECONNREFUSED regardless of service runner,
// while a spawned curl process reaches Box fine) or the native
// com.palm.downloadmanager service (confirmed broken TLS). curl writes
// straight to disk via -o, so the file content never has to cross the Luna
// Bus IPC boundary as a call parameter/response at all.
//
// Registered with subscribe:true (see services.json) because the real
// result only becomes available inside child_process.execFile's callback,
// well after run() returns — matching AwaitOAuthCodeAssistant.js, the one
// other command in this service that pushes an async result and reliably
// works. Non-subscribed commands appear to silently drop any future.result
// assigned after run() has already returned.
CurlDownloadCommandAssistant.prototype.run = function(future, subscription) {
	var args = this.controller.args;

	if (!args.url || !args.destPath || !args.authToken) {
		future.result = { returnValue: false, error: 'missing url, destPath, or authToken' };
		return;
	}

	var t0 = Date.now();
	logLine('CurlDownload: starting, url=' + args.url + ' destPath=' + args.destPath);

	var curlArgs = [
		'-k', '-s', '-L',
		'-H', 'Authorization: Bearer ' + args.authToken,
		'-o', args.destPath,
		'-w', '%{http_code}',
		'--max-time', '120',
		args.url
	];

	child_process.execFile('/usr/bin/curl', curlArgs, { timeout: 130000, maxBuffer: 1024 * 1024 },
		function (err, stdout, stderr) {
			var elapsed = Date.now() - t0;
			var result;

			if (err) {
				logLine('CurlDownload: FAILED after ' + elapsed + 'ms: ' + String(err) +
				        ' stderr=' + String(stderr));
				result = { returnValue: false, error: String(err) };
			} else {
				var httpCode = String(stdout).trim();
				var fileSize = -1;
				try {
					fileSize = fs.statSync(args.destPath).size;
				} catch (e) {}

				logLine('CurlDownload: completed after ' + elapsed + 'ms, http_code=' + httpCode +
				        ' fileSize=' + fileSize);

				result = {
					returnValue: (httpCode === '200'),
					httpCode: httpCode,
					fileSize: fileSize
				};
			}

			try {
				var f = subscription.get();
				f.result = result;
			} catch (e) {
				logLine('CurlDownload: subscription.get() push error: ' + String(e));
			}
		}
	);

	// Initial ack that the subscription is set up — app ignores this and
	// waits for the real result (identified by having httpCode/fileSize).
	future.result = { returnValue: true, subscribed: true };
}
