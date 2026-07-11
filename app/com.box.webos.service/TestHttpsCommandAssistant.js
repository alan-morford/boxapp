var https = require('https');
var dns = require('dns');
var fs = require('fs');

var TestHttpsCommandAssistant = function() {
}

function logLine(msg) {
	try {
		var line = '[' + new Date().toISOString() + '] ' + msg + '\n';
		var fd = fs.openSync ('/media/internal/boxlog.txt', 'a');
		fs.writeSync (fd, line, null, 'utf8');
		fs.closeSync (fd);
	} catch (e) {}
}

function testGet(label, hostname, path) {
	logLine('TestHttps[' + label + ']: dns.lookup(' + hostname + ')...');
	dns.lookup(hostname, function (dnsErr, address, family) {
		if (dnsErr) {
			logLine('TestHttps[' + label + ']: dns.lookup error: ' + String(dnsErr));
		} else {
			logLine('TestHttps[' + label + ']: dns.lookup resolved to ' + address +
			        ' (family ' + family + ')');
		}

		logLine('TestHttps[' + label + ']: starting request to ' + hostname + path);
		var req = https.get({ hostname: hostname, path: path }, function (res) {
			var body = '';
			res.on('data', function (chunk) { body += chunk; });
			res.on('end', function () {
				logLine('TestHttps[' + label + ']: got response. statusCode=' + res.statusCode +
				        ' body(first 150)=' + body.slice(0, 150));
			});
		});
		req.on('error', function (e) {
			logLine('TestHttps[' + label + ']: request error: ' + String(e) +
			        (e && e.code ? (' code=' + e.code) : ''));
		});
	});
}

// One-off diagnostic: can THIS Node service (separate from the native
// com.palm.downloadmanager service, and separate from the app's WebKit XHR)
// complete an HTTPS request at all? Tests against Box AND against a known-
// working external host (the Cloudflare-tunneled relay from the OAuth fix)
// to tell apart "Box specifically" from "this service's networking is
// broadly broken."
TestHttpsCommandAssistant.prototype.run = function(future) {
	testGet('box', 'api.box.com', '/2.0/users/me');
	testGet('relay', 'daisy-mustang-throat-robbie.trycloudflare.com', '/check');

	future.result = { returnValue: true };
}
