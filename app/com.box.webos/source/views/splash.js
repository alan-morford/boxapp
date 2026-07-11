// BoxNet Application
enyo.kind({
	name: 'BoxNet.Application',
	kind: 'Control',

	components: [
		{
		  kind: "ApplicationEvents",
		  onOpenAppMenu:         'openAppMenuHandler',
		  onCloseAppMenu:        'closeAppMenuHandler',
		  onWindowRotated:       'windowRotatedHandler',
		  onApplicationRelaunch: 'relaunchHandler'
		},

		{ kind: "PalmService",
		  name: "wifiService",
		  service: "palm://com.palm.connectionmanager/",
		  subscribe: true,
		  method: "getstatus",
		  onSuccess: "handlerOnSuccess",
		  onFailure: "handlerOnFailure"
		},

		{ name: "appManagerSrvc",
		  kind: enyo.PalmService,
		  service: BoxNet.APP_MANAGER_SERVICE,
		  method: "open",
		  onSuccess: "appManagerSrvc_onSuccess",
		  onFailure: "appManagerSrvc_onFailure"
		},

		// Registers this app as the OS-level handler for the OAuth loopback
		// callback URL, so webOS relaunches/foregrounds us directly when it's
		// opened, rather than leaving the user stuck in the browser that ran
		// the login. See relaunchHandler below.
		{ name: "redirectHandlerSrvc",
		  kind: enyo.PalmService,
		  service: BoxNet.APP_MANAGER_SERVICE,
		  method: "addRedirectHandler",
		  onSuccess: "redirectHandlerSrvc_onSuccess",
		  onFailure: "redirectHandlerSrvc_onFailure"
		},

		// Temporary diagnostic: tests whether our own Node service can complete
		// an HTTPS request to Box directly (separate from the native
		// com.palm.downloadmanager service used for upload/download, which
		// logs show is failing at the connection/TLS level). Logs to
		// /media/internal/boxlog.txt via the service itself.
		{ name: "testHttpsSrvc",
		  kind: enyo.PalmService,
		  service: BoxNet.BOX_NET_SERVICE,
		  method: "TestHttps"
		},

		// Temporary diagnostic: tests whether a spawned curl process (separate
		// from Node's own https/net modules) can reach Box directly.
		{ name: "testCurlSrvc",
		  kind: enyo.PalmService,
		  service: BoxNet.BOX_NET_SERVICE,
		  method: "TestCurl"
		},

		{ name: "logSrvc",
		  kind: enyo.PalmService,
		  service: BoxNet.BOX_NET_SERVICE
		}
	],

	published: {
		activePage: null
	},

	constructor: function () {
		this.inherited(arguments);
		this.isConnectionAvailable = true;
		this._oauthLoginForm = null;
	},

	create: function () {
		this.inherited(arguments);

		enyo.setAllowedOrientation("free");
		enyo.keyboard.setResizesWindow(false);

		this.callWifiConnection();
		this.registerOAuthRedirectHandler();

		var authToken    = localStorage['boxnet.authToken'];
		var refreshToken = localStorage['boxnet.refreshToken'];
		var loginId      = localStorage['boxnet.loginId'];
		var tokenExpiry  = parseInt(localStorage['boxnet.tokenExpiry'] || '0', 10);

		if (authToken) {
			this.$.testHttpsSrvc.call({ authToken: authToken });
			this.$.testCurlSrvc.call({});
		}

		if (!authToken) {
			setTimeout(enyo.bind(this, 'showHomePage'), 200);
		} else if (tokenExpiry > 0 && Date.now() > tokenExpiry - 60000 && refreshToken) {
			BoxNet.Globals.refreshToken = refreshToken;
			BoxNet.Globals.loginId      = loginId;
			BoxNet.Api.refreshAccessToken(refreshToken, this, 'refreshTokenCallback');
		} else {
			BoxNet.Globals.authToken    = authToken;
			BoxNet.Globals.refreshToken = refreshToken || '';
			BoxNet.Globals.loginId      = loginId;
			setTimeout(enyo.bind(this, 'showMainPage'), 200);
		}
	},

	callWifiConnection: function () {
		this.$.wifiService.call({});
	},

	registerOAuthRedirectHandler: function () {
		this.$.redirectHandlerSrvc.call({
			appId:      BoxNet.APP_ID,
			urlPattern: BoxNet.OAUTH_REDIRECT_URL_PATTERN,
			schemeForm: false
		});
	},

	redirectHandlerSrvc_onSuccess: function (inSender, inResponse) {
		console.log("redirectHandlerSrvc_onSuccess: " + JSON.stringify(inResponse));
	},

	redirectHandlerSrvc_onFailure: function (inSender, inResponse) {
		console.log("redirectHandlerSrvc_onFailure: " + JSON.stringify(inResponse));
	},

	handlerOnSuccess: function (inSender, inResponse) {
		this.isConnectionAvailable = inResponse.isInternetConnectionAvailable;
	},

	handlerOnFailure: function (inSender, inResponse) {
		this.isConnectionAvailable = false;
	},

	// ── Token refresh ─────────────────────────────────────────────

	// Temporary diagnostic: appends a line to /media/internal/boxlog.txt via
	// the service, since this device has no accessible console.
	_log: function (msg) {
		this.$.logSrvc.call({ message: msg }, { method: 'AppendLog' });
	},

	refreshTokenCallback: function (xhr) {
		var httpStatus = xhr && xhr.status;
		this._log('refreshTokenCallback: httpStatus=' + httpStatus +
		          ' responseText(first 200)=' + String(xhr && xhr.responseText).slice(0, 200));
		try {
			var json = xhr && xhr.responseText ? JSON.parse(xhr.responseText) : null;
			if (json && json.access_token) {
				BoxNet.Globals.authToken    = json.access_token;
				BoxNet.Globals.refreshToken = json.refresh_token || BoxNet.Globals.refreshToken;
				localStorage['boxnet.authToken']    = json.access_token;
				localStorage['boxnet.refreshToken'] = BoxNet.Globals.refreshToken;
				localStorage['boxnet.tokenExpiry']  = Date.now() + ((json.expires_in || 3600) * 1000);
				setTimeout(enyo.bind(this, 'showMainPage'), 200);
			} else if (httpStatus === 400 || httpStatus === 401) {
				// Box explicitly rejected the refresh token (expired/revoked)
				// — a genuine logout, not a network hiccup.
				this._log('refreshTokenCallback: genuine refresh rejection, logging out');
				this._clearStoredTokens();
				setTimeout(enyo.bind(this, 'showHomePage'), 200);
			} else {
				// Inconclusive network failure (status 0/timeout, 5xx,
				// malformed response) — don't log the user out over a brief
				// connectivity blip. Keep the existing tokens and proceed;
				// individual API calls will surface their own errors if the
				// token really is bad, and the next periodic session check
				// (or next app launch) will retry the refresh.
				this._log('refreshTokenCallback: inconclusive network failure, NOT logging out');
				setTimeout(enyo.bind(this, 'showMainPage'), 200);
			}
		} catch (e) {
			this._log('refreshTokenCallback: exception ' + String(e) + ', NOT logging out');
			setTimeout(enyo.bind(this, 'showMainPage'), 200);
		}
	},

	_clearStoredTokens: function () {
		localStorage.removeItem('boxnet.authToken');
		localStorage.removeItem('boxnet.refreshToken');
		localStorage.removeItem('boxnet.tokenExpiry');
	},

	// ── Page management ───────────────────────────────────────────

	openPage: function (inPage) {
		this.closeActivePage();

		if (inPage != null) {
			this.activePage = inPage;

			var flagNeedsRefreshing = (this.activePage.rendered && this.activePage.hasNode());

			this.activePage.renderInto(document.all.orientation);
			this.activePage.show();

			if (flagNeedsRefreshing) {
				this.activePage.refreshView && this.activePage.refreshView();
			}

			// Don't start the session-check timer on the login page
			if (this.activePage != BoxNet.Widgets.getHomePageView()) {
				setTimeout(enyo.bind(this, 'checkUserSession'), 1000 * 10);
			}
		}
	},

	checkUserSession: function () {
		BoxNet.Api.getCall(BoxNet.Api.getAccountInfoUrl(BoxNet.Globals.authToken),
		                   this, 'checkUserSession_callBack');
	},

	closeActivePage: function () {
		if (this.activePage != null) {
			this.activePage.hide();
			this.activePage = null;
		}
	},

	showHomePage: function () {
		this.openPage(BoxNet.Widgets.getHomePageView());
	},

	showMainPage: function () {
		this.openPage(BoxNet.Widgets.getMainView());
		BoxNet.Widgets.getHomePageView().upgradeUserAccountCall();
	},

	// ── OAuth 2.0 login ───────────────────────────────────────────

	// Guards against the OAuth code being handled twice: it can arrive via the
	// local awaitCode service subscription (login.js) AND via relaunchHandler
	// below (if the redirect-handler registration causes webOS to relaunch us
	// directly) — whichever fires first wins. Reset in openOAuthBrowser, since
	// that's the shared entry point for both the initial attempt and retries.
	_oauthHandleCode: function (code, loginFormRef) {
		if (this._oauthCodeHandled) return;
		this._oauthCodeHandled = true;
		if (loginFormRef) this._oauthLoginForm = loginFormRef;
		BoxNet.Api.exchangeCodeForToken(code, this, '_oauthTokenCallback');
	},

	_oauthTokenCallback: function (xhr) {
		var response = BoxNet.Api.parseGetAuthTokenResponse(null);
		if (response.status !== 'get_auth_token_ok') {
			this._oauthFinish(false);
			return;
		}
		BoxNet.Globals.authToken    = response.authToken;
		BoxNet.Globals.refreshToken = response.refreshToken;
		localStorage['boxnet.authToken']    = response.authToken;
		localStorage['boxnet.refreshToken'] = response.refreshToken;
		localStorage['boxnet.tokenExpiry']  = Date.now() + ((response.expiresIn || 3600) * 1000);
		BoxNet.Api.getCall(BoxNet.Api.getAccountInfoUrl(), this, '_oauthUserInfoCallback');
	},

	_oauthUserInfoCallback: function (xhr) {
		var response = BoxNet.Api.parseGetAccountInfo(null);
		if (response.status === 'get_account_info_ok') {
			BoxNet.Globals.loginId         = response.user.loginId;
			localStorage['boxnet.loginId'] = response.user.loginId;
		}
		this._oauthFinish(true);
	},

	_oauthFinish: function (success) {
		var lf = this._oauthLoginForm;
		this._oauthLoginForm = null;
		if (lf) {
			if (lf.enableUI)  lf.enableUI(true);
			if (lf.$.spinner) lf.$.spinner.hide();
			BoxNet.fireEvent(lf, success ? lf.onLoginSuccess : lf.onLoginFail);
		} else if (success) {
			// No login form reference — this came from relaunchHandler, meaning
			// the OS foregrounded us directly via the redirect handler rather
			// than the code being caught while the login form was on-screen.
			this.showMainPage();
		}
	},

	// ── App launcher helpers ──────────────────────────────────────

	// Launches QupZilla (Qt5/QtWebEngine, Chromium ~56) for the OAuth
	// login/consent step. Both the embedded WebView AND the stock system
	// browser share webOS's legacy WebKit, which can't render any web
	// content once past Box's plain login form (confirmed: page goes blank
	// after login in both). QupZilla is a much newer, actively-maintained
	// engine already installed on this device. Uses applicationManager's
	// "launch" method with array-form params (id + [url]), matching
	// QupZilla's own documented launch convention — NOT the {target: url}
	// object form used for the stock browser's "open" method. The redirect
	// still lands on our own local 127.0.0.1:9080 listener regardless of
	// which browser makes the request, so code capture is unaffected.
	openOAuthBrowser: function (url) {
		this._oauthCodeHandled = false;
		this.$.appManagerSrvc.call(
			{ id: BoxNet.QUPZILLA_APP_ID, params: [url] },
			{ method: 'launch' }
		);
	},

	openEmailSupport: function () {
		this.$.appManagerSrvc.call({
			id: BoxNet.EMAIL_APP_ID,
			params: {
				summary: "I need help",
				text: "Here's What Happened:",
				recipients: [{ type: "email", role: 1,
				               value: BoxNet.SUPPORT_EMAIL_ID, contactDisplay: "" }]
			}
		});
	},

	emailShareLink: function (targetName, shareId, shareType) {
		var summary = 'I would like to share "' + targetName + '" with you.';
		var text    = 'Hi! I would like to share "' + targetName + '" with you. ' +
		              'To access the ' + shareType + ', please visit: https://www.box.net/shared/' +
		              shareId + '.';
		this.$.appManagerSrvc.call({
			id: BoxNet.EMAIL_APP_ID,
			params: {
				summary: summary, text: text,
				recipients: [{ type: "email", role: 1, value: "", contactDisplay: "Your name" }]
			}
		});
	},

	openEmailFriend: function () {
		this.$.appManagerSrvc.call({
			id: BoxNet.EMAIL_APP_ID,
			params: {
				summary: "Box", text: "I would like to share with you...",
				recipients: [{ type: "email", role: 1, value: "", contactDisplay: "" }]
			}
		});
	},

	openAboutBox: function () {
		this.$.appManagerSrvc.call({ id: BoxNet.BROWSER_APP_ID,
		                             params: { target: BoxNet.ABOUT_URL } });
	},

	openFaq: function () {
		this.$.appManagerSrvc.call({ id: BoxNet.BROWSER_APP_ID,
		                             params: { target: BoxNet.FAQS_URL } });
	},

	openReviewPage: function () {
		this.$.appManagerSrvc.call({ id: BoxNet.BROWSER_APP_ID,
		                             params: { target: BoxNet.APP_REVIEW_URL } });
	},

	openCommunityForum: function () {
		this.$.appManagerSrvc.call({ id: BoxNet.BROWSER_APP_ID,
		                             params: { target: BoxNet.COMMUNITY_FORUM_URL } });
	},

	openFileUsingApp: function (filePath, appId) {
		this.$.appManagerSrvc.call({ id: appId, params: { target: filePath } });
	},

	// ── Event handlers ────────────────────────────────────────────

	openAppMenuHandler: function () {
		if (this.activePage && this.activePage.openAppMenuHandler)
			this.activePage.openAppMenuHandler(arguments);
	},

	closeAppMenuHandler: function () {
		if (this.activePage && this.activePage.closeAppMenuHandler)
			this.activePage.closeAppMenuHandler(arguments);
	},

	windowRotatedHandler: function () {
		BoxNet.applyOrientationClass();
	},

	// Fires when webOS relaunches/foregrounds an already-running app — including
	// when the OAuth loopback redirect matches the handler registered in
	// registerOAuthRedirectHandler(). enyo.windowParams holds whatever params
	// the redirect was opened with; "open" calls elsewhere in this app pass the
	// URL as { target: url }, so we expect the same shape here.
	relaunchHandler: function (inSender, inEvent) {
		var params = enyo.windowParams || (inEvent && inEvent.params) || {};
		var url = params.target || '';
		var m = url && url.match(/[?&]code=([^&]+)/);
		if (m) {
			console.log("relaunchHandler: caught OAuth code via redirect handler");
			this._oauthHandleCode(decodeURIComponent(m[1]), null);
			return true;
		}
	},

	// ── REST API callbacks ────────────────────────────────────────

	checkUserSession_callBack: function (inXhr) {
		try {
			if (this.activePage == BoxNet.Widgets.getHomePageView()) return;

			var response = BoxNet.Api.parseGetAccountInfo(null);

			if (response.status !== 'get_account_info_ok') {
				this._log('checkUserSession_callBack: status=' + response.status +
				          ' httpStatus=' + (inXhr && inXhr.status));
			}

			if (response.status === 'not_logged_in') {
				var refreshToken = localStorage['boxnet.refreshToken'];
				if (refreshToken) {
					BoxNet.Api.refreshAccessToken(refreshToken, this, 'refreshTokenCallback');
				} else {
					this._clearStoredTokens();
					this.openPage(BoxNet.Widgets.getHomePageView());
				}
			} else {
				// Covers both a healthy 'get_account_info_ok' AND an
				// inconclusive 'network_error' — neither should clear
				// tokens or interrupt the session, just check again later.
				setTimeout(enyo.bind(this, 'checkUserSession'), 1000 * 60);
			}
		} catch (e) {
			console.log('checkUserSession_callBack error: ' + e);
		}
	},

	appManagerSrvc_onSuccess: function () {
		console.log("appManagerSrvc_onSuccess");
	},

	appManagerSrvc_onFailure: function () {
		console.log("appManagerSrvc_onFailure");
	}
});

BoxNet.getApplication = function () {
	if (!BoxNet._app) {
		BoxNet._app = new BoxNet.Application();
	}
	return BoxNet._app;
};
