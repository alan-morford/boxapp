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
		  onBack:                'backGestureHandler'
		},

		{ kind: "PalmService",
		  name: "wifiService",
		  service: "palm://com.palm.connectionmanager/",
		  subscribe: true,
		  method: "getstatus",
		  onSuccess: "handlerOnSuccess",
		  onFailure: "handlerOnFailure"
		},

		// Update hand-off to Preware: its own service object so its replies
		// can't be confused with the other app launches below.
		{ name: "prewareSrvc",
		  kind: enyo.PalmService,
		  service: BoxNet.APP_MANAGER_SERVICE,
		  method: "open",
		  onSuccess: "prewareSrvc_onSuccess",
		  onFailure: "prewareSrvc_onFailure"
		},

		{ name: "appManagerSrvc",
		  kind: enyo.PalmService,
		  service: BoxNet.APP_MANAGER_SERVICE,
		  method: "open",
		  onSuccess: "appManagerSrvc_onSuccess",
		  onFailure: "appManagerSrvc_onFailure"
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

		{ name: "updateDlg",
		  kind: BoxNet.Widgets.UpdateDialog,
		  onUpdateConfirmed: "updateDlg_onConfirmed"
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

		this.$.updateDlg.setEventTarget(this);

		this.callWifiConnection();
		this.checkForUpdate();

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

	// ── Update check (GitHub Releases) ────────────────────────────

	// Runs once per cold start (create() only fires once per app launch, not
	// on every windowActivated) — matches "ask again next launch" rather
	// than nagging every time the app is switched back into. Fired
	// unconditionally, independent of login state.
	checkForUpdate: function () {
		BoxNet.Api.checkForUpdate(this, 'checkForUpdate_callBack');
	},

	checkForUpdate_callBack: function (xhr) {
		var response = BoxNet.Api.parseUpdateCheckResponse(null);
		if (response.status !== 's_update_check') return;

		if (!BoxNet.Utils.isNewerVersion(response.version, BoxNet.APP_VERSION)) return;

		this._pendingUpdateUrl = response.downloadUrl;
		this.$.updateDlg.showRelease(
			response.version,
			BoxNet.APP_VERSION,
			BoxNet.Utils.formatChangelog(response.changelog)
		);
	},

	// Hands the actual download+install off to Preware rather than fetching
	// the .ipk in-app (see update.MD / novacom.md for the pattern this is
	// based on): applicationManager "open" with type:"install"/file:<url>
	// tells Preware to fetch and install that .ipk directly. Classic webOS
	// has Preware (org.webosinternals.preware); LuneOS ships Preware 2
	// (com.palm.app.preware2), which takes the same params. Try each in turn.
	updateDlg_onConfirmed: function () {
		if (!this._pendingUpdateUrl) return;
		this._prewareIdx = 0;
		this.launchPreware ();
	},

	launchPreware: function () {
		this.$.prewareSrvc.call({
			id: BoxNet.PREWARE_APP_IDS[this._prewareIdx],
			params: { type: 'install', file: this._pendingUpdateUrl }
		});
	},

	// Preware is about to overwrite this app's own .ipk on disk, so it can't
	// safely keep running. Give webOS a couple seconds to bring Preware to the
	// foreground, then close this app's own card. Only once a Preware really
	// launched: closing on a failed launch just made the app vanish.
	prewareSrvc_onSuccess: function () {
		setTimeout(function () {
			window.close();
		}, 2000);
	},

	prewareSrvc_onFailure: function (inSender, inResponse) {
		console.warn('Preware launch failed: ' + BoxNet.PREWARE_APP_IDS[this._prewareIdx] +
		             ' ' + enyo.json.stringify(inResponse));
		this._prewareIdx++;
		if (this._prewareIdx < BoxNet.PREWARE_APP_IDS.length) {
			this.launchPreware ();
		} else {
			enyo.windows.addBannerMessage("Install Preware to update Box", "{}", BoxNet.NOTIFY_BANNER_ICON);
		}
	},

	handlerOnSuccess: function (inSender, inResponse) {
		this.isConnectionAvailable = inResponse.isInternetConnectionAvailable;
	},

	handlerOnFailure: function (inSender, inResponse) {
		this.isConnectionAvailable = false;
	},

	// ── Token refresh ─────────────────────────────────────────────

	// Diagnostic logging, watched live via `palm-log -f com.box.webos`
	// (novacom) instead of writing to boxlog.txt.
	_log: function (msg) {
		console.log (msg);
	},

	// Handles the broker's /refresh response. The broker does the actual token
	// refresh with Box (using the client secret it holds) and answers with:
	//   { status:"ready", access_token, refresh_token, expires_in }  — success
	//   { status:"invalid_grant" }                                   — real logout
	//   any other / HTTP 5xx / no body                               — inconclusive
	// so we can still distinguish a genuine dead token from a network blip.
	refreshTokenCallback: function (xhr) {
		var httpStatus = xhr && xhr.status;
		this._log('refreshTokenCallback: httpStatus=' + httpStatus +
		          ' responseText(first 200)=' + String(xhr && xhr.responseText).slice(0, 200));
		try {
			var json = xhr && xhr.responseText ? JSON.parse(xhr.responseText) : null;
			if (json && json.status === 'ready' && json.access_token) {
				BoxNet.Globals.authToken    = json.access_token;
				BoxNet.Globals.refreshToken = json.refresh_token || BoxNet.Globals.refreshToken;
				localStorage['boxnet.authToken']    = json.access_token;
				localStorage['boxnet.refreshToken'] = BoxNet.Globals.refreshToken;
				localStorage['boxnet.tokenExpiry']  = Date.now() + ((json.expires_in || 3600) * 1000);
				setTimeout(enyo.bind(this, 'showMainPage'), 200);
			} else if (json && json.status === 'invalid_grant') {
				// The broker confirmed Box rejected the refresh token
				// (expired/revoked) — a genuine logout, not a network hiccup.
				this._log('refreshTokenCallback: genuine refresh rejection, logging out');
				this._clearStoredTokens();
				setTimeout(enyo.bind(this, 'showHomePage'), 200);
			} else {
				// Inconclusive failure (broker 5xx, status 0/timeout, malformed
				// body) — don't log the user out over a brief blip. Keep the
				// existing tokens and proceed; the next session check or app
				// launch retries the refresh.
				this._log('refreshTokenCallback: inconclusive failure, NOT logging out');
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

	// ── OAuth login (brokered) ────────────────────────────────────

	// Called by login.js once the broker hands back a ready token set
	// (access_token / refresh_token / expires_in). The device never sees the
	// client secret and never talks to Box's OAuth endpoints — the broker did
	// all of that server-side. We just persist the tokens and fetch account
	// info for display. Guarded so it only runs once per login attempt.
	_oauthApplyTokens: function (tokens, loginFormRef) {
		if (this._oauthCodeHandled) return;
		this._oauthCodeHandled = true;
		if (loginFormRef) this._oauthLoginForm = loginFormRef;

		if (!tokens || !tokens.access_token) {
			this._oauthCodeHandled = false;
			this._oauthFinish(false);
			return;
		}

		BoxNet.Globals.authToken    = tokens.access_token;
		BoxNet.Globals.refreshToken = tokens.refresh_token || '';
		localStorage['boxnet.authToken']    = tokens.access_token;
		localStorage['boxnet.refreshToken'] = BoxNet.Globals.refreshToken;
		localStorage['boxnet.tokenExpiry']  = Date.now() + ((tokens.expires_in || 3600) * 1000);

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
			// No login form reference (defensive) — just proceed to the app.
			this.showMainPage();
		}
	},

	// ── App launcher helpers ──────────────────────────────────────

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

	// `shareUrl` is the full Box shared-link URL (e.g. https://app.box.com/s/xxxx)
	// as returned by BoxNet.Api.parsePublicShare — Box retired the box.net
	// domain years ago, so this must not be treated as a bare id and glued
	// onto a hardcoded legacy host.
	emailShareLink: function (targetName, shareUrl, shareType) {
		var summary = 'I would like to share "' + targetName + '" with you.';
		var text    = 'Hi! I would like to share "' + targetName + '" with you. ' +
		              'To access the ' + shareType + ', please visit: ' + shareUrl + '.';
		this.$.appManagerSrvc.call({
			id: BoxNet.EMAIL_APP_ID,
			params: {
				summary: summary, text: text,
				recipients: []
			}
		});
	},

	openEmailFriend: function () {
		this.$.appManagerSrvc.call({
			id: BoxNet.EMAIL_APP_ID,
			params: {
				summary: "Box", text: "I would like to share with you...",
				recipients: []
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

	// Back gesture (phones / LuneOS) or ESC: let the page close its active
	// pane. Only when it did is the gesture consumed — otherwise webOS
	// handles it as usual (minimizes the card).
	backGestureHandler: function (inSender, inEvent) {
		var page = this.activePage;
		if (page && page.handleBackGesture && page.handleBackGesture()) {
			if (inEvent && inEvent.preventDefault) inEvent.preventDefault();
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
