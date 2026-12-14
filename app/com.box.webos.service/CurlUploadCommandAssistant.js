var child_process = require('child_process');

var CurlUploadCommandAssistant = function() {
}

// Watched live via `palm-log -f com.box.webos` (novacom) instead of
// writing to boxlog.txt.
function logLine(msg) {
	console.log (msg);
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

	// Lunacy's curl has no -F, so build the multipart body here instead.
	if (BOX_IS_LUNACY) {
		this.runNodeUpload (args, subscription, t0);
		future.result = { returnValue: true, subscribed: true };
		return;
	}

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

// Lunacy only (see BOX_IS_LUNACY in globals.js): the same multipart POST as
// the curl -F call above, sent with Node's own https, which works there (Lunacy
// runs services on Node 12; its curl is itself a Node script). https is
// required here, not at the top: webOS 2.x's Node has no https module, and a
// failed top-level require would stop the service loader (CLAUDE.md cliff 4).
// The file is streamed from disk through Lunacy's path mapping, so a
// /media/internal/... path picked in the file picker is read from Android's
// own folder.
CurlUploadCommandAssistant.prototype.runNodeUpload = function (args, subscription, t0) {
	var done = false;
	function finish (result) {
		if (done) return;
		done = true;
		try {
			var f = subscription.get ();
			f.result = result;
		} catch (e) {
			logLine ('CurlUpload: subscription.get() push error: ' + String (e));
		}
	}
	function fail (msg) {
		logLine ('CurlUpload: FAILED after ' + (Date.now () - t0) + 'ms: ' + msg);
		finish ({ returnValue: false, error: msg });
	}

	try {
		var https = require ('https');
		var url = require ('url').parse (args.url);
		var size = fs.statSync (args.localPath).size;
		var boundary = '----BoxWebOS' + Date.now () + Math.floor (Math.random () * 1e9);
		var name = String (args.fileName || args.localPath.substring (args.localPath.lastIndexOf ('/') + 1))
			.replace (/["\r\n]/g, '_');
		var head = Buffer.from (
			'--' + boundary + '\r\n' +
			'Content-Disposition: form-data; name="attributes"\r\n' +
			'Content-Type: application/json\r\n\r\n' +
			args.attributes + '\r\n' +
			'--' + boundary + '\r\n' +
			'Content-Disposition: form-data; name="file"; filename="' + name + '"\r\n' +
			'Content-Type: ' + (args.contentType || 'application/octet-stream') + '\r\n\r\n', 'utf8');
		var tail = Buffer.from ('\r\n--' + boundary + '--\r\n', 'utf8');

		var req = https.request ({
			method: 'POST',
			hostname: url.hostname,
			port: url.port || 443,
			path: url.path,
			headers: {
				'Authorization': 'Bearer ' + args.authToken,
				'Content-Type': 'multipart/form-data; boundary=' + boundary,
				'Content-Length': head.length + size + tail.length
			}
		}, function (res) {
			var chunks = [];
			res.on ('data', function (c) { chunks.push (c); });
			res.on ('end', function () {
				var text = Buffer.concat (chunks).toString ('utf8');
				logLine ('CurlUpload: completed after ' + (Date.now () - t0) + 'ms, http=' + res.statusCode +
				         ' response(first 300)=' + text.slice (0, 300));
				// Like curl without -f: any HTTP answer is a completed call;
				// the app reads Box's JSON (or error) from responseText.
				finish ({ returnValue: true, responseText: text });
			});
		});
		// No data either way for 2 minutes: give up (curl had --max-time 120).
		req.setTimeout (120000, function () { req.abort (); fail ('timed out'); });
		req.on ('error', function (e) { fail (String (e && e.message ? e.message : e)); });

		req.write (head);
		var stream = fs.createReadStream (args.localPath);
		stream.on ('error', function (e) { req.abort (); fail ('could not read file: ' + String (e)); });
		stream.on ('end', function () { req.end (tail); });
		stream.pipe (req, { end: false });
	} catch (e) {
		fail (String (e && e.message ? e.message : e));
	}
};
