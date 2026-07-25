var child_process = require('child_process');

// Common curl exit codes, so the log names the failure instead of just
// "Command failed". See `man curl` EXIT CODES.
var CURL_EXIT = {
	3:  'malformed URL',
	6:  "couldn't resolve host (DNS failure)",
	7:  'failed to connect to host (no route / blocked by service sandbox)',
	22: 'HTTP error >= 400 (only with -f)',
	28: 'operation timed out',
	35: 'SSL connect error (TLS handshake failed — old TLS vs modern server, curl not using the system proxy?)',
	47: 'too many redirects',
	52: 'empty reply from server',
	56: 'failure receiving network data',
	60: 'SSL certificate problem'
};

var CurlDeleteCommandAssistant = function() {
}

// Watched live via `palm-log -f com.box.webos` (novacom) instead of
// writing to boxlog.txt.
function logLine(msg) {
	console.log (msg);
}

// Sends a DELETE via a spawned curl process instead of the app's own XHR.
// Same reason as CurlPut: Box rejects browser-originated writes (including
// DELETE, confirmed via novacom — httpStatus=403 "cors_origin_not_whitelisted")
// made directly from this device's WebKit. curl sends no Origin header at
// all, so the request isn't subject to that check.
//
// Registered with subscribe:true (see services.json) for the same reason as
// CurlPut/CurlUpload/CurlDownload: the real result only becomes available
// inside child_process.execFile's callback, after run() returns.
CurlDeleteCommandAssistant.prototype.run = function(future, subscription) {
	var args = this.controller.args;

	if (!args.url || !args.authToken) {
		future.result = { returnValue: false, error: 'missing url or authToken' };
		return;
	}

	var t0 = Date.now();
	logLine('CurlDelete: starting, url=' + args.url);

	var curlArgs = [
		'-k', '-s',
		'-X', 'DELETE',
		'-H', 'Authorization: Bearer ' + args.authToken,
		'--max-time', '30',
		'-w', '\n%{http_code}',
		args.url
	];

	child_process.execFile('/usr/bin/curl', curlArgs, { timeout: 40000, maxBuffer: 1024 * 1024 },
		function (err, stdout, stderr) {
			var elapsed = Date.now() - t0;
			var result;

			if (err) {
				var code = (err.code !== undefined && err.code !== null) ? err.code : '?';
				var meaning = CURL_EXIT[code] || 'see `man curl` EXIT CODES';
				logLine('CurlDelete: FAILED after ' + elapsed + 'ms:' +
				        ' curlExit=' + code + ' (' + meaning + ')' +
				        ' stderr=' + String(stderr).trim());
				result = {
					returnValue: false,
					error: String(err.message || err),
					curlExit: code,
					curlMeaning: meaning
				};
			} else {
				// stdout is "<response body>\n<http status code>" (the -w suffix).
				// Box returns 204 No Content on success — body is empty.
				var text = String(stdout);
				var idx = text.lastIndexOf('\n');
				var httpStatus = idx >= 0 ? parseInt(text.slice(idx + 1).trim(), 10) : null;
				var body = idx >= 0 ? text.slice(0, idx) : text;

				logLine('CurlDelete: completed after ' + elapsed + 'ms, httpStatus=' + httpStatus +
				        ' body(first 300)=' + body.slice(0, 300));

				result = { returnValue: true, responseText: body, httpStatus: httpStatus };
			}

			try {
				var f = subscription.get();
				f.result = result;
			} catch (e) {
				logLine('CurlDelete: subscription.get() push error: ' + String(e));
			}
		}
	);

	// Initial ack that the subscription is set up — app ignores this and
	// waits for the real result (identified by having responseText/error).
	future.result = { returnValue: true, subscribed: true };
}
