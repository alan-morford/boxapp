var child_process = require('child_process');

var TestCurlCommandAssistant = function() {
}

function logLine(msg) {
	try {
		var line = '[' + new Date().toISOString() + '] ' + msg + '\n';
		var fd = fs.openSync ('/media/internal/boxlog.txt', 'a');
		fs.writeSync (fd, line, null, 'utf8');
		fs.closeSync (fd);
	} catch (e) {}
}

// Tests whether a spawned curl process (separate from Node's own https/net
// modules, which TestHttps already showed get ECONNREFUSED regardless of
// service runner) can reach Box directly. This is the actual mechanism
// webos-webdavclient relies on — it never uses Node's own networking at all.
TestCurlCommandAssistant.prototype.run = function(future) {
	logLine('TestCurl: checking curl exists...');

	child_process.exec('/usr/bin/curl --version', function (err, stdout, stderr) {
		if (err) {
			logLine('TestCurl: curl --version FAILED: ' + String(err));
		} else {
			logLine('TestCurl: curl --version OK: ' + String(stdout).split('\n')[0]);
		}

		var cmd = '/usr/bin/curl -k -s -o /dev/null -w "%{http_code}" ' +
		          '--max-time 15 https://api.box.com/2.0/users/me';
		logLine('TestCurl: running: ' + cmd);

		child_process.exec(cmd, { timeout: 20000 }, function (err2, stdout2, stderr2) {
			if (err2) {
				logLine('TestCurl: curl request FAILED: ' + String(err2) +
				        ' stderr=' + String(stderr2));
			} else {
				logLine('TestCurl: curl request completed, http_code=' + String(stdout2));
			}
		});
	});

	future.result = { returnValue: true };
}
