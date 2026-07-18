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

var CurlPutCommandAssistant = function() {
}

function logLine(msg) {
	try {
		var line = '[' + new Date().toISOString() + '] ' + msg + '\n';
		var fd = fs.openSync ('/media/internal/boxlog.txt', 'a');
		fs.writeSync (fd, line, null, 'utf8');
		fs.closeSync (fd);
	} catch (e) {}
}

// Sends a JSON PUT via a spawned curl process instead of the app's own XHR.
// This exists specifically because Box's API rejects browser-originated
// writes (PUT/POST with a JSON body) with 403 "cors_origin_not_whitelisted"
// when made directly from this device's WebKit — Box validates the request's
// Origin header against the app's configured CORS Domains, and this old
// WebKit's Origin isn't (and may not be able to be) on that list. curl sends
// no Origin header at all, so the request isn't subject to that check —
// mirrors CurlUpload/CurlDownload, which route around this device's other
// networking dead ends the same way.
//
// Registered with subscribe:true (see services.json) for the same reason as
// CurlUpload/CurlDownload: the real result only becomes available inside
// child_process.execFile's callback, after run() returns.
CurlPutCommandAssistant.prototype.run = function(future, subscription) {
	var args = this.controller.args;

	if (!args.url || !args.authToken || args.body === undefined) {
		future.result = { returnValue: false, error: 'missing url, authToken, or body' };
		return;
	}

	var t0 = Date.now();
	logLine('CurlPut: starting, url=' + args.url);

	var curlArgs = [
		'-k', '-s',
		'-X', 'PUT',
		'-H', 'Authorization: Bearer ' + args.authToken,
		'-H', 'Content-Type: application/json',
		'--data', args.body,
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
				logLine('CurlPut: FAILED after ' + elapsed + 'ms:' +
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
				var text = String(stdout);
				var idx = text.lastIndexOf('\n');
				var httpStatus = idx >= 0 ? parseInt(text.slice(idx + 1).trim(), 10) : null;
				var body = idx >= 0 ? text.slice(0, idx) : text;

				logLine('CurlPut: completed after ' + elapsed + 'ms, httpStatus=' + httpStatus +
				        ' body(first 300)=' + body.slice(0, 300));

				result = { returnValue: true, responseText: body, httpStatus: httpStatus };
			}

			try {
				var f = subscription.get();
				f.result = result;
			} catch (e) {
				logLine('CurlPut: subscription.get() push error: ' + String(e));
			}
		}
	);

	// Initial ack that the subscription is set up — app ignores this and
	// waits for the real result (identified by having responseText/error).
	future.result = { returnValue: true, subscribed: true };
}
