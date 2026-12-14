var child_process = require('child_process');

// Common curl exit codes, so the log names the failure instead of just
// "Command failed". See `man curl` EXIT CODES.
var CURL_EXIT = {
	3:  'malformed URL',
	6:  "couldn't resolve host (DNS failure)",
	7:  'failed to connect to host (no route / blocked by service sandbox)',
	22: 'HTTP error >= 400 (only with -f)',
	23: 'write error (destPath not writable?)',
	28: 'operation timed out',
	35: 'SSL connect error (TLS handshake failed — old TLS vs modern server, curl not using the system proxy?)',
	47: 'too many redirects',
	52: 'empty reply from server',
	56: 'failure receiving network data',
	60: 'SSL certificate problem'
};

var CurlDownloadCommandAssistant = function() {
}

// Watched live via `palm-log -f com.box.webos` (novacom) instead of
// writing to boxlog.txt.
function logLine(msg) {
	console.log (msg);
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
// well after run() returns. Non-subscribed commands appear to silently drop
// any future.result assigned after run() has already returned.
CurlDownloadCommandAssistant.prototype.run = function(future, subscription) {
	var args = this.controller.args;

	if (!args.url || !args.destPath || !args.authToken) {
		future.result = { returnValue: false, error: 'missing url, destPath, or authToken' };
		return;
	}

	var t0 = Date.now();
	logLine('CurlDownload: starting, url=' + args.url + ' destPath=' + args.destPath);

	// curl -o does NOT create parent directories, and the file's dir may not
	// exist yet (e.g. a fresh download folder). Ensure it, or curl fails to open
	// the output file with exit 23. Space-safe (no shell).
	try {
		var slash = args.destPath.lastIndexOf('/');
		if (slash > 0) {
			ensureDirSync(args.destPath.substring(0, slash));
		}
	} catch (e) {
		logLine('CurlDownload: could not create dest dir: ' + String(e));
		future.result = { returnValue: false, error: 'could not create destination directory: ' + String(e) };
		return;
	}

	var curlArgs = [
		'-k', '-s', '-S', '-L',
		'-H', 'Authorization: Bearer ' + args.authToken,
		'-o', args.destPath,
		'-w', '%{http_code}'
	];
	// A flat --max-time killed large-but-healthy transfers (confirmed in
	// boxlog.txt: a 438MB file was still actively receiving data,
	// hundreds of MB in, when --max-time 120 cut it off both times it
	// was tried). Abort on a real stall instead — under ~512 B/s
	// sustained for 30s — so slow-but-progressing downloads can finish.
	// Lunacy's curl rejects these options (exit 2, "option --speed-time:
	// is unknown"), which failed every download there; it relies on the
	// execFile timeout below instead.
	if (!BOX_IS_LUNACY) {
		curlArgs.push ('--speed-time', '30', '--speed-limit', '512');
	}
	curlArgs.push (args.url);

	// Poll the partial output file's on-disk size while curl runs and push
	// it up the subscription so the app can show real download progress
	// (curl writes straight to destPath via -o, so its size grows as bytes
	// land). Tagged with progress:true so FileDownloader.curlDownloadSuccess
	// (downloader.js) doesn't mistake it for the final result.
	var progressTimer = setInterval(function () {
		var size;
		try {
			size = fs.statSync(args.destPath).size;
		} catch (e) {
			return;
		}
		try {
			var f = subscription.get();
			f.result = { returnValue: true, progress: true, fileSize: size };
		} catch (e) {}
	}, 1000);

	// Generous backstop in case --speed-time doesn't fire for some reason —
	// it's expected to catch real stalls well before this.
	child_process.execFile('/usr/bin/curl', curlArgs, { timeout: 30 * 60 * 1000, maxBuffer: 1024 * 1024 },
		function (err, stdout, stderr) {
			clearInterval(progressTimer);
			var elapsed = Date.now() - t0;
			var result;

			if (err) {
				var code = (err.code !== undefined && err.code !== null) ? err.code : '?';
				var meaning = CURL_EXIT[code] || 'see `man curl` EXIT CODES';
				logLine('CurlDownload: FAILED after ' + elapsed + 'ms:' +
				        ' curlExit=' + code + ' (' + meaning + ')' +
				        ' signal=' + (err.signal || '-') +
				        ' stdout=' + String(stdout).trim() +
				        ' stderr=' + String(stderr).trim() +
				        ' msg=' + String(err.message || err));
				result = {
					returnValue: false,
					error: String(err.message || err),
					curlExit: code,
					curlMeaning: meaning,
					stderr: String(stderr).trim()
				};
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
