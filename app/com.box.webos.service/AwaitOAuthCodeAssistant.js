/**
 * AwaitOAuthCodeAssistant
 *
 * Starts an HTTP server on 127.0.0.1:9080 that Box uses as the OAuth
 * redirect target (http://127.0.0.1:9080).  When Box redirects the browser
 * to that URL with ?code=..., the server responds with a success page so the
 * WebView renders it cleanly, and pushes the code back to the subscriber.
 *
 * The Enyo app subscribes, waits for the initial {subscribed:true} ack (which
 * means the server is listening), then navigates the WebView to the OAuth URL.
 * The code is captured both by the service push AND by the WebView's
 * onPageLoadStarted event — whichever fires first wins (_codeHandled guard).
 */

var http = require('http');

var AwaitOAuthCodeAssistant = function() {
	this._server = null;
	this._subscription = null;
};

AwaitOAuthCodeAssistant.prototype.run = function(future, subscription) {
	var self = this;
	this._subscription = subscription;

	// Start HTTP server
	this._server = http.createServer(function(req, res) {
		var url = req.url || '';
		var m   = url.match(/[?&]code=([^&]+)/);

		res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });

		if (m) {
			var code = decodeURIComponent(m[1]);
			res.end(
				'<html><body style="text-align:center;font-family:sans-serif;' +
				'padding:40px;background:#f5f5f5;">' +
				'<h2 style="color:#0070BA;">Authorized!</h2>' +
				'<p>You can return to the Box app.</p>' +
				'</body></html>'
			);

			// Push the code to the Enyo app subscriber
			try {
				var f = self._subscription.get();
				f.result = { returnValue: true, code: code };
			} catch (e) {
				console.log('AwaitOAuthCode: push error: ' + e);
			}

			// Shut down the server — our job here is done
			self._server.close();
			self._server = null;
		} else {
			// Any other request (preflight, favicon, etc.) — just ack
			res.end('<html><body>Box OAuth listener ready.</body></html>');

			// Push what we saw back to the app so it's visible on-screen for debugging
			try {
				var f2 = self._subscription.get();
				f2.result = { returnValue: true, subscribed: false, debugUrl: url };
			} catch (e) {
				console.log('AwaitOAuthCode: debug push error: ' + e);
			}
		}
	});

	this._server.listen(9080, '127.0.0.1', function() {
		console.log('AwaitOAuthCode: listening on 127.0.0.1:9080');
		// Tell the Enyo app the server is ready
		future.result = { returnValue: true, subscribed: true };
	});
};

AwaitOAuthCodeAssistant.prototype.cancelSubscription = function() {
	if (this._server) {
		this._server.close();
		this._server = null;
	}
};
