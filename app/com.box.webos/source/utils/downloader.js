/**
 * BoxNet.Utils.FileDownloader
 *
 * Downloads a Box file via the service's CurlDownload command (a spawned
 * curl process) instead of:
 *  - the native 'palm://com.palm.downloadmanager' service (confirmed via
 *    boxlog.txt diagnostics to have a broken/outdated TLS stack — every
 *    request failed with a libcurl SSL-connect-error signature), or
 *  - an XHR + WriteFileBinary approach tried first (the XHR itself worked,
 *    but passing multi-MB file content through a PalmService call/response
 *    appears to hit an undocumented Luna Bus IPC payload size limit — the
 *    service completed the write correctly every time, but the app-side
 *    callback never arrived).
 *
 * curl writes straight to disk via -o, so only small metadata (url, auth
 * token, destination path) ever crosses the IPC boundary — the file
 * content never does.
 *
 * CurlDownload is subscribe:true (see services.json / CurlDownloadCommand-
 * Assistant.js) because its real result only becomes available inside
 * child_process.execFile's callback, well after the service's run() already
 * returned — non-subscribed commands were found to silently drop any
 * future.result assigned that late. The service sends an immediate
 * {subscribed:true} ack first, then the real result once curl finishes.
 */

enyo.kind ({
	name: "BoxNet.Utils.FileDownloader",
	kind: "Component",

	constructor: function () {
		this.inherited (arguments);
	},

	published: {
		eventTarget: null,
		sourceURI: null,
		destDir: null,
		destFileName: null,
		expectedSize: null,
		ticket: null,
		status: null,
		totalSize: null,
		amountReceived: null
	},

	events: {
		onDownloadStarted: "",
		onDownloadCompleted: "",
		onUpdateProgress: ""
	},

	components: [
		{
			name: "logSrvc",
			kind: enyo.PalmService,
			service: BoxNet.BOX_NET_SERVICE
		},

		{
			name: "curlDownloadSrvc",
			kind: enyo.PalmService,
			service: BoxNet.BOX_NET_SERVICE,
			method: 'CurlDownload',
			subscribe: true,
			onSuccess: 'curlDownloadSuccess',
			onFailure: 'curlDownloadFailure'
		}
	],

	// Temporary diagnostic: appends a line to /media/internal/boxlog.txt via
	// the service, since this device has no accessible console.
	_log: function (msg) {
		this.$.logSrvc.call({ message: msg }, { method: 'AppendLog' });
	},

	// begins the file download process
	startDownload: function () {
		if (this.status != null) {
			console.warn ('FileDownloader: invalid state.');
			return false;
		}

		this.ticket = null;
		// Seed totalSize from the caller-supplied expected size (Box already
		// gives us this in the file listing) so the progress bar has a
		// denominator from the start instead of only appearing at the end.
		this.totalSize = this.expectedSize || null;
		this.amountReceived = 0;

		this._log('startDownload (curl): sourceURI=' + this.sourceURI +
		          ' destDir=' + this.destDir + ' destFileName=' + this.destFileName +
		          ' authTokenPresent=' + !!BoxNet.Globals.authToken);

		this.status = 'started';
		BoxNet.fireEvent (this, this.onDownloadStarted);

		this._curlRequest = this.$.curlDownloadSrvc.call({
			url:       this.sourceURI,
			destPath:  this.destDir + this.destFileName,
			authToken: BoxNet.Globals.authToken
		});
	},

	curlDownloadSuccess: function (inSender, inResp) {
		this._log('startDownload: CurlDownload response: ' + enyo.json.stringify(inResp));

		// First response is just the subscription ack — ignore, wait for
		// further pushes (progress, then the real result).
		if (inResp && inResp.subscribed) return;

		// Periodic progress push while curl is still running — not
		// terminal. Leave totalSize (the caller's expected size) alone;
		// just update how many bytes have landed on disk so far.
		if (inResp && inResp.progress) {
			this.amountReceived = inResp.fileSize;
			BoxNet.fireEvent (this, this.onUpdateProgress);
			return;
		}

		this._stopCurlRequest();
		this.lastResult = inResp || {};
		this.amountReceived = inResp ? inResp.fileSize : null;
		// Only fall back to the actual on-disk size for totalSize if the
		// caller never gave us an expected size up front (e.g. thumbnails).
		if (this.totalSize == null) {
			this.totalSize = inResp ? inResp.fileSize : null;
		}
		BoxNet.fireEvent (this, this.onUpdateProgress);
		// NOT inResp.returnValue — confirmed via boxlog.txt that it's true
		// on every subscription push that reaches the app at all, even for
		// httpCode 202/400 (it appears to reflect "the Luna Bus call itself
		// succeeded", not CurlDownloadCommandAssistant's own per-request
		// returnValue, which its result object also happens to name
		// "returnValue" — a field-name collision with whatever the
		// enyo.PalmService subscription binding adds). httpCode is the only
		// field in inResp that's actually trustworthy for real success/fail.
		this.status = (inResp && inResp.httpCode === '200') ? 'completed' : 'interrupted';
		BoxNet.fireEvent (this, this.onDownloadCompleted, this.status);
	},

	curlDownloadFailure: function (inSender, inResp) {
		this._log('startDownload: CurlDownload FAILED: ' + enyo.json.stringify(inResp));
		this._stopCurlRequest();
		this.lastResult = inResp || {};
		this.status = 'interrupted';
		BoxNet.fireEvent (this, this.onDownloadCompleted, this.status);
	},

	// Short human-readable reason for the last outcome, for a banner message.
	getResultReason: function () {
		var r = this.lastResult || {};
		if (r.httpCode && r.httpCode !== '200') return 'HTTP ' + r.httpCode;
		if (r.curlMeaning) return r.curlMeaning;
		if (r.error)       return String(r.error);
		return 'download failed';
	},

	_stopCurlRequest: function () {
		if (this._curlRequest) {
			this._curlRequest.destroy();
			this._curlRequest = null;
		}
	}
});
