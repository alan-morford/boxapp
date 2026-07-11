/**
 * login.js — OAuth 2.0 login for Box Platform API v2.0
 *
 * Two login paths:
 *  A) OAuth via a relay server (temporary — see BoxNet.Api.REDIRECT_URI notes
 *     in api.js). Neither on-device browser can render Box's OAuth consent
 *     page, so login/consent happens elsewhere and this dialog just polls
 *     the relay for the resulting code (see _pollForCode).
 *  B) Developer token paste — bypasses OAuth entirely for testing
 */

enyo.kind({
	name:       'BoxNet.Widgets.LoginForm',
	kind:       'Control',
	className:  'loginForm',
	layoutKind: 'VFlexLayout',

	published: { eventTarget: null },

	events: {
		onAuthenticationStart: '',
		onLoginSuccess:        '',
		onLoginFail:           ''
	},

	components: [
		{ content: 'Log in to your account', className: 'loginHeaderLabel' },

		{ kind: 'Control', name: 'inputControls', className: 'loginInputDetails',
		  components: [
			{ content: 'Tap Log In to sign in with your Box account.',
			  style: 'color:#888;font-size:14px;text-align:center;padding:16px 12px;' }
		  ]
		},

		{ kind: 'HFlexBox', name: 'flexBox', components: [
			{ name: 'submitButton', kind: 'Button', className: 'loginSubmitBtn',
			  caption: 'Log In', onclick: 'submitButton_Tapped' }
		]},

		{ kind: 'Spinner', name: 'spinner', className: 'loginSpinner', showing: false },

		// ── Developer token fallback ──────────────────────────────────────────
		{ style: 'margin-top:24px;border-top:1px solid #ddd;padding-top:16px;',
		  components: [
			{ content: 'Developer token',
			  style: 'font-size:12px;color:#999;text-align:center;margin-bottom:8px;' },
			{ kind: 'Input', name: 'devTokenInput',
			  hint: 'Paste token from Box developer console',
			  style: 'width:100%;font-size:13px;margin-bottom:8px;' },
			{ kind: 'HFlexBox', pack: 'center', components: [
				{ name: 'devTokenBtn', kind: 'Button',
				  caption: 'Use Token', onclick: 'devTokenTapped',
				  style: 'font-size:13px;' }
			]}
		  ]
		},

		{ name: 'dlgBox', kind: BoxNet.Widgets.MsgBoxDialog },

		// ── OAuth "waiting on relay" modal ─────────────────────────────────────
		// Login/consent happens elsewhere (see api.js), this dialog just polls
		// the relay server for the resulting code.
		{ name: 'oauthPopup', kind: 'ModalDialog', lazy: true,
		  style: 'width:480px;', scrim: true,
		  caption: 'Sign in to Box', showing: false,
		  components: [
			{ kind: 'VFlexBox', style: 'width:100%;padding:12px;', components: [
				{ content: 'Sign in to Box on another device or computer, ' +
				           'then return here — this updates automatically.',
				  style: 'font-size:14px;color:#444;text-align:center;' +
				         'padding:8px 4px 16px;' },
				{ name: 'oauthSpinner', kind: 'Spinner', showing: true,
				  style: 'margin:0 auto 12px;' },
				{ name: 'debugLabel', content: '', allowHtml: false,
				  style: 'font-size:10px;color:#999;padding:4px;' +
				         'word-break:break-all;white-space:pre-wrap;' +
				         'max-height:120px;overflow-y:auto;' +
				         'border-top:1px solid #eee;margin-top:8px;' },
				{ kind: 'HFlexBox', style: '-webkit-box-pack:center;padding-top:12px;',
				  components: [
					{ name: 'reopenBrowserBtn', kind: 'Button',
					  caption: 'Check Again', onclick: 'oauthRetryPollTapped',
					  className: 'enyo-button-light', style: 'margin-right:8px;' },
					{ name: 'cancelOAuthBtn', kind: 'Button',
					  caption: 'Cancel', onclick: 'oauthCancelTapped',
					  className: 'enyo-button-light' }
				  ]
				}
			]}
		  ]
		}
	],

	create: function () {
		this.inherited(arguments);
		this._codeHandled = false;
		this._debugLog = [];
	},

	reset: function () {
		this.$.spinner.hide();
		this.enableUI(true);
	},

	enableUI: function (flag) {
		this.$.submitButton.disabled = !flag;
	},

	// Temporary on-screen diagnostics for OAuth flow debugging. Keeps a short
	// scrolling history (newest last) instead of overwriting.
	_debug: function (msg) {
		if (!this.$.debugLabel) return;
		this._debugLog.push(String(msg));
		if (this._debugLog.length > 8) this._debugLog.shift();
		this.$.debugLabel.setContent(this._debugLog.join('\n'));
	},

	// ── Developer token path ──────────────────────────────────────────────────

	devTokenTapped: function () {
		var token = (this.$.devTokenInput.getValue() || '').trim();
		if (!token) return;

		this.$.devTokenBtn.disabled = true;

		BoxNet.Globals.authToken    = token;
		BoxNet.Globals.refreshToken = '';
		BoxNet.Globals.loginId      = '';

		localStorage['boxnet.authToken']    = token;
		localStorage['boxnet.refreshToken'] = '';
		// Developer tokens last 60 minutes
		localStorage['boxnet.tokenExpiry']  = Date.now() + (60 * 60 * 1000);
		localStorage.removeItem('boxnet.loginId');

		BoxNet.fireEvent(this, this.onLoginSuccess);
	},

	// ── OAuth path ────────────────────────────────────────────────────────────

	submitButton_Tapped: function () {
		if (BoxNet.getApplication().isConnectionAvailable === false) {
			this.$.dlgBox.showMessage({
				message: BoxNet.localizedString('homePage_internet_Unavailable'),
				title:   'No Internet Connection'
			});
			return;
		}

		this.enableUI(false);
		this.$.spinner.show();
		this._codeHandled = false;
		BoxNet.fireEvent(this, this.onAuthenticationStart);

		// Temporary: neither on-device browser can render Box's OAuth consent
		// page, so login/consent happens elsewhere (see the URL given out of
		// band) and this dialog just polls a relay server for the resulting
		// code instead of waiting on a local listener or opening a browser.
		this._debug('waiting for code from relay...');
		if (this.$.oauthPopup.lazy) {
			this.$.oauthPopup.validateComponents();
		}
		this.$.oauthPopup.openAtCenter();
		this._startStallWatch();
		this._pollForCode();
	},

	_pollForCode: function () {
		this._stopPolling();
		this._pollTimer = setInterval(enyo.bind(this, '_checkRelay'), 3000);
		this._checkRelay();
	},

	_stopPolling: function () {
		if (this._pollTimer) {
			clearInterval(this._pollTimer);
			this._pollTimer = null;
		}
	},

	_checkRelay: function () {
		if (this._codeHandled) return;
		enyo.xhr.request({
			url:      BoxNet.Api.REDIRECT_URI.replace('/callback', '/check'),
			method:   'GET',
			callback: enyo.bind(this, '_relayCheckCallback')
		});
	},

	_relayCheckCallback: function (inResponse, inXhr) {
		var status = (inXhr && inXhr.status !== undefined) ? inXhr.status : '?';
		var raw    = (inXhr && inXhr.responseText) || '';
		try {
			var json = raw ? JSON.parse(raw) : null;
			if (json && json.code) {
				this._debug('relay returned code');
				this._captureCode(json.code);
			} else {
				this._debug('poll ok, status=' + status + ' len=' + raw.length);
			}
		} catch (e) {
			// Log status + a short raw snippet so we can see exactly what the
			// device received (HTML error page? empty? garbled bytes?) instead
			// of just knowing JSON.parse failed.
			this._debug('poll parse error, status=' + status + ' raw=' +
			            JSON.stringify(raw.slice(0, 60)));
		}
	},

	oauthRetryPollTapped: function () {
		this._debug('checking relay again...');
		this._pollForCode();
	},

	// Logs a marker if no new service event has landed in 5s, so a stalled
	// redirect is visible on-screen instead of looking identical to one
	// that's just waiting on the user to finish in the browser.
	_startStallWatch: function () {
		this._lastLogLen = this._debugLog.length;
		this._stopStallWatch();
		this._stallTimer = setInterval(enyo.bind(this, '_checkStall'), 5000);
	},

	_stopStallWatch: function () {
		if (this._stallTimer) {
			clearInterval(this._stallTimer);
			this._stallTimer = null;
		}
	},

	_checkStall: function () {
		if (this._debugLog.length === this._lastLogLen) {
			this._debug('(no new events for 5s+)');
		}
		this._lastLogLen = this._debugLog.length;
	},

	_captureCode: function (code) {
		if (this._codeHandled) return;
		this._codeHandled = true;
		this._stopPolling();
		this._stopStallWatch();
		this.$.oauthPopup.close();
		BoxNet.getApplication()._oauthHandleCode(code, this);
	},

	oauthCancelTapped: function () {
		this._stopPolling();
		this._stopStallWatch();
		this.$.oauthPopup.close();
		this.$.spinner.hide();
		this.enableUI(true);
		BoxNet.fireEvent(this, this.onLoginFail);
	}
});
