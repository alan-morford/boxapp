/**
 * @file:	sso_login.js
 *
 * @Date:	12/04/2011
 *
 * @Author:	Bal Bahadur Chettri
 *
 * @Description:
 *    SSO user login screen for Box .Net
 */

/**
 * SSOLoginView
 *
 * @description:
 *		Encapsulates the basic web view control for SSO login support.
 */

// define SSO states
var SSO_STATE_READY = 0;
var SSO_STATE_GET_TICKET = 1;
var SSO_STATE_API_AUTH_URL = 2;
var SSO_STATE_FINAL = 3;

enyo.kind ({
	name: "BoxNet.Widgets.SSOLoginView",
	kind: "Control",	
	width: "600px",
	height: "500px",
	components: [
		{ name: "startButton", kind: "Button", caption: "Start", onclick:"startButton_Tapped" },
		
		{ name: "webView", kind: "WebView",
		  onLoadComplete: "webView_loadComplete" }
	],
	
	constructor: function () {
		this.inherited (arguments);
		
		this.ticket = null;
		this.ssoState = SSO_STATE_READY;
	},
	
	create: function () {
		this.inherited (arguments);	
	},
	
	// @public: methods	
	startLoginProcess: function () { 		
		this.$.webView.setUrl ('http://www.google.com/')	
		return;
		
		try {
			this.doBoxApiCall ( BoxNet.Api.getTicketUrl(), 'getTicketCallback' );
			this.ssoState = SSO_STATE_GET_TICKET;
		} catch (e) {
			alert(e);
		}
	},
	
	// @protected: API callbacks
	getTicketCallback: function (xhr) {
		var xmlResponse = xhr.responseXML;
		var respElem = xmlResponse.getElementsByTagName ('response') [0];
		var statusElem = respElem.getElementsByTagName ('status') [0];
		var ticketElem = respElem.getElementsByTagName ('ticket') [0];
		
		var status = statusElem.childNodes[0].nodeValue;
		if (status == 'get_ticket_ok') {
			// store the ticket for later use
			this.ticket = ticketElem.childNodes[0].nodeValue;

			var url = BoxNet.Api.ssoAuthUrl(this.ticket, 'info@sourcen.com');
			this.$.webView.setUrl ( url );
			
			this.ssoState = SSO_STATE_AUTH_URL;
		}
		else
		{
			// clear the ticket
			this.ticket = null;
			this.ssoState = SSO_STATE_READY;
		}
	},
	
	startButton_Tapped: function () {
		this.startLoginProcess ();
	},
	
	// @protected: WebView events
	webView_loadComplete: function () {
		//alert ('loaded')
	},
	
	webView_urlRedirected: function (inSender, inEvent) {
		alert ('webView_urlRedirected')
	},
	
	// @protected: helper methods
	doBoxApiCall: function (inUrl, inCallback) {
		var apiCallback = {
			apiInvoker: this,
			callback: inCallback,
			
			apply: function (inSender, inArgs) {
				var xhr = inArgs[1];
				this.apiInvoker[this.callback] (xhr);
			}
		};
		
		enyo.xhr.request ({
			url: inUrl,
			method: 'GET',
			callback: apiCallback
		});
	}
});
