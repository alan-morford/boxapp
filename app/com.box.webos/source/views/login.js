/**
 * login.js — brokered OAuth login for Box on webOS.
 *
 * The device can't render Box's consent page and can't reach Box's OAuth
 * endpoints over its ancient TLS, so login is delegated to the shared webOS
 * OAuth broker (oauth.wosa.link). This form:
 *
 *   1. asks the broker for a short activation code,
 *   2. shows the user the URL to visit + the code, INLINE in this view,
 *   3. polls the broker until the user has approved access there,
 *   4. hands the returned tokens to the application (splash.js).
 *
 * The code + URL are shown inline (not in a popup): this old Enyo's ModalDialog
 * defers creating its children until it's opened, so setting content into them
 * up front threw "setContent of undefined". Plain inline controls exist from
 * create(), which is simpler and robust.
 */

enyo.kind({
	name:       'BoxNet.Widgets.LoginForm',
	kind:       'Control',
	className:  'loginForm',

	published: { eventTarget: null },

	events: {
		onAuthenticationStart: '',
		onLoginSuccess:        '',
		onLoginFail:           ''
	},

	components: [
		// ── Step 1: the Log In button ─────────────────────────────────────────
		{ name: 'startPanel', kind: 'Control', className: 'loginCard',
		  components: [
			{ content: 'Log in to Box', className: 'loginCardTitle' },
			{ name: 'startPrompt', kind: 'Control', className: 'loginCardText',
			  content: 'Tap Log In, then finish signing in on a phone or computer. ' +
			           'Your password is never entered on this device.' },
			{ kind: 'HFlexBox', pack: 'center', components: [
				{ name: 'submitButton', kind: 'Button', className: 'loginSubmitBtn',
				  caption: 'Log In', onclick: 'submitButton_Tapped' }
			]},
			{ name: 'spinner', kind: 'Spinner', className: 'loginSpinner', showing: false }
		  ]
		},

		// ── Step 2: the "enter this code" panel (shown after we get a code) ────
		{ name: 'codePanel', kind: 'Control', className: 'loginCard', showing: false,
		  components: [
			{ content: 'On a phone or computer, go to:', className: 'loginCardText' },
			{ name: 'codeUrl', content: '', allowHtml: false, className: 'loginCodeUrl' },
			// QR code beside the code; stacked on a narrow screen (CSS)
			{ name: 'codeRow', className: 'loginCodeRow', components: [
				{ name: 'codeQrBox', className: 'loginCodeQrBox', components: [
					{ name: 'codeQr', kind: 'Image', className: 'loginCodeQr' },
					{ content: 'Scan with a phone camera', className: 'loginCodeQrCaption' }
				]},
				{ className: 'loginCodeValueBox', components: [
					{ content: 'Then enter this code:', className: 'loginCardText' },
					{ name: 'codeValue', content: '', allowHtml: false, className: 'loginCodeValue' }
				]}
			]},
			{ name: 'codeSpinner', kind: 'Spinner', showing: true, className: 'loginCodeSpinner' },
			{ name: 'codeStatus', content: 'Waiting for you to finish signing in…',
			  className: 'loginCodeStatus' },
			{ kind: 'HFlexBox', pack: 'center', components: [
				{ name: 'checkNowBtn', kind: 'Button', caption: "I've signed in",
				  onclick: 'checkNowTapped', className: 'enyo-button-light loginCodeBtn' },
				{ name: 'cancelBtn', kind: 'Button', caption: 'Cancel',
				  onclick: 'cancelTapped', className: 'enyo-button-light loginCodeBtn' }
			]}
		  ]
		},

		{ name: 'dlgBox', kind: BoxNet.Widgets.MsgBoxDialog }
	],

	create: function () {
		this.inherited(arguments);
		this._code        = '';
		this._pollTimer   = null;
		this._codeHandled = false;
	},

	reset: function () {
		this._stopPolling();
		this.$.spinner.hide();
		this.$.codePanel.hide();
		this.$.startPanel.show();
		this.enableUI(true);
	},

	enableUI: function (flag) {
		this.$.submitButton.disabled = !flag;
	},

	// ── Brokered OAuth path ───────────────────────────────────────────────────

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

		this.log('requesting code: GET ' + BoxNet.Api._brokerUrl('get-code'));
		BoxNet.Api.getAuthCode(this, 'gotAuthCode');
	},

	gotAuthCode: function (xhr) {
		this.$.spinner.hide();
		this.log('getAuthCode reply: status=' + (xhr && xhr.status) +
		          ' len=' + String(xhr && xhr.responseText).length +
		          ' body=' + String(xhr && xhr.responseText).slice(0, 160));
		var json = this._parse(xhr);
		if (!json || !json.code || !json.useUrl) {
			this._fail('Could not start sign-in. Please check your connection and try again.');
			return;
		}

		this._code   = json.code;
		this._pollMs = (json.pollSeconds ? json.pollSeconds : 3) * 1000;

		// Populate + reveal the inline code panel (plain controls, always created).
		this.$.codeUrl.setContent(json.useUrl);
		this.$.codeValue.setContent(json.code);
		this.$.codeStatus.setContent('Waiting for you to finish signing in…');
		this._showQrCode(json.useUrl, json.code);

		this.$.startPanel.hide();
		this.$.codePanel.show();
		this.log('code shown: ' + json.code + ' @ ' + json.useUrl);
		this._startPolling();
	},

	// QR code of the sign-in address, for a phone's camera (same library
	// and approach as AuctionMate Pro's Connect screen). The code rides along
	// as ?code= so the broker page can fill it in; the page ignores it if it
	// doesn't, and the code is shown next to the QR either way.
	_showQrCode: function (useUrl, code) {
		try {
			var url = useUrl + (useUrl.indexOf('?') >= 0 ? '&' : '?') +
			          'code=' + encodeURIComponent(code);
			var qr = qrcode(0, 'M');
			qr.addData(url);
			qr.make();
			this.$.codeQr.setSrc(qr.createDataURL(4, 16));
			this.$.codeQrBox.show();
		} catch (e) {
			this.warn('QR code failed: ' + e);
			this.$.codeQrBox.hide();
		}
	},

	_startPolling: function () {
		this._stopPolling();
		this._pollTimer = setInterval(enyo.bind(this, '_poll'), this._pollMs || 3000);
	},

	_stopPolling: function () {
		if (this._pollTimer) {
			clearInterval(this._pollTimer);
			this._pollTimer = null;
		}
	},

	_poll: function () {
		if (this._codeHandled || !this._code) return;
		BoxNet.Api.checkAuthCode(this._code, this, 'checkedCode');
	},

	checkNowTapped: function () {
		this.$.codeStatus.setContent('Checking…');
		this._poll();
	},

	checkedCode: function (xhr) {
		if (this._codeHandled) return;
		var json = this._parse(xhr);

		if (json && json.status === 'ready' && json.access_token) {
			this.log('tokens received, finishing login');
			this._captureTokens(json);
			return;
		}
		if (xhr && xhr.status === 404) {
			this._stopPolling();
			this.$.codeStatus.setContent('That code expired. Tap Cancel, then Log In again.');
			return;
		}
		this.$.codeStatus.setContent('Waiting for you to finish signing in…');
	},

	_captureTokens: function (tokens) {
		this._codeHandled = true;
		this._stopPolling();
		this.$.codePanel.hide();
		this.$.startPanel.show();
		BoxNet.getApplication()._oauthApplyTokens(tokens, this);
	},

	cancelTapped: function () {
		this._stopPolling();
		this._code = '';
		this.$.codePanel.hide();
		this.$.startPanel.show();
		this.enableUI(true);
		BoxNet.fireEvent(this, this.onLoginFail);
	},

	_fail: function (msg) {
		this.warn('login failed: ' + msg);
		this._stopPolling();
		this.$.codePanel.hide();
		this.$.startPanel.show();
		this.enableUI(true);
		this.$.spinner.hide();
		this.$.dlgBox.showMessage({ message: msg, title: 'Sign-in problem' });
		BoxNet.fireEvent(this, this.onLoginFail);
	},

	// Parse a broker JSON response defensively (old WebKit, no fetch/Promises).
	// Logging uses this.log()/this.warn() (enyo.log under the hood) so output
	// goes to the console (/var/log/messages, via `palm-log com.box.webos`) and
	// its verbosity is controlled by framework_config.json's logLevel.
	_parse: function (xhr) {
		try {
			var raw = xhr && xhr.responseText;
			return raw ? JSON.parse(raw) : null;
		} catch (e) {
			return null;
		}
	}
});
