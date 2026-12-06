// Home page screen
enyo.kind ({
	name: 'BoxNet.Widgets.HomePage',
	kind: 'Control',
	className: 'homePage',
	// The login card is centered on the screen at any size, like AuctionMate
	// Pro's connect screen: Box logo above a white card holding the login
	// form. It scrolls if the screen is too short (phone held sideways).
	// (The old layout was absolutely positioned for a 1024x768 TouchPad,
	// with a video tile and a Sign Up tab for Box's long-gone v1 API.)
	components: [
		{ name: "scroller", kind: "BasicScroller", className: "enyo-fit homePageScroller",
		  horizontal: false, autoHorizontal: false,
		  components: [
			{ name: "centerBox", className: "homePageCenter", components: [
				{ kind: "Image", src: "images/login_logo.png", className: "homePageLogo" },
				{ name: "loginForm", kind: "BoxNet.Widgets.LoginForm" }
			]}
		]},
		
		{
			name:		"appManagerSrvc",
			kind:		enyo.PalmService,
			service:	BoxNet.APP_MANAGER_SERVICE,
			method:		"open",
			onSuccess:	"mailOpenSuccess",
			onFailure:	"mailOpenFailure"
		},
	   
		{ kind:"AppMenu", name:"appMenu", automatic:false, scrim:true, components:[
			{ caption: "Help", onclick: "appMenu_onHelp" },
		]},
		
		{ name: 'helpDlg', kind: BoxNet.Widgets.HomePageHelpDialog,
		  onOptionTap: 'helpDlg_onOptionTap' },
		   
		{ name: 'msgBox', kind: BoxNet.Widgets.MsgBoxDialog, className:"msgBoxDialog" },
		{ name: 'overviewVideoDlg', kind:BoxNet.Widgets.OverviewVideoDialog },
		
		//{ kind : "Spinner", name:"spinner", className: "spinner", showing:false }
	],
	
	create: function () {
		this.inherited (arguments);
		
		// sink events from the login form component
		var loginForm = this.$.loginForm;
		loginForm.setEventTarget (this);
		loginForm.onAuthenticationStart = 'loginForm_onAuthenticationStart';
		loginForm.onLoginSuccess = 'loginForm_onLoginSuccess';
		loginForm.onLoginFail = 'loginForm_onLoginFail';
		
		this.$.helpDlg.setEventTarget (this);
	},

	rendered: function () {
		this.inherited (arguments);
		this.centerContent ();
	},

	resizeHandler: function () {
		this.inherited (arguments);
		this.centerContent ();
	},

	// Vertical centering inside the scroller: the content box is at least
	// as tall as the scroller and centers its children (CSS -webkit-box).
	// On a narrow screen (phone) the QR code goes above the code (CSS
	// .homePageNarrow).
	centerContent: function () {
		var n = this.$.scroller.hasNode ();
		var h = (n && n.clientHeight) || window.innerHeight;
		var w = (n && n.clientWidth) || window.innerWidth;
		this.$.centerBox.applyStyle ("min-height", h + "px");
		this.addRemoveClass ("homePageNarrow", w < 480);
	},

	// openPage() calls this when the page is shown again (after logout).
	refreshView: function () {
		this.$.loginForm.reset ();
		this.centerContent ();
	},
	
	//* @protected methods
	
	openAppMenuHandler: function() {
		this.$.appMenu.open ();
	},
	
	closeAppMenuHandler: function () {
		this.$.appMenu.close (); 
	},
	
	//* Enables or disables the UI based on flag.
	enableUI: function (flag) {
		this.$.loginForm.enableUI (flag);
	},
	
	upgradeUserAccountCall: function () {
	//alert("upgradeUserAccountCall");
	
	BoxNet.Api.getCall(BoxNet.Api.referrerCode(BoxNet.Globals.authToken,'webOS_tablet', 							 'US'),this,'getReferrerCodeCallback');
		/*
		var url = 
			'https://www.box.net/api/1.0/rest?action=get_referrer_code' +
			'&api_key=' + BoxNet.Api.API_KEY +
			'&auth_token=' + BoxNet.Globals.authToken +
			'&device_type=webOS_tablet' + 
			'&country_code=US';//&params[]=';

		//alert(url);

		enyo.xhrGet ({
			url: url,			
			load: function (inResp, inXhr) {
				//alert (inResp);
				//alert(inXhr);
			}
		});
		
		this.upgradeUserAccountCallAfterReferCode();
		*/
		
		/*
		<?xml version='1.0' encoding='UTF-8' ?>
		<response>
			<status>e_referrer_code_not_found</status>
		</response>
		*/
	},
	
	getReferrerCodeCallback: function(xhr){

	var response = BoxNet.Api.parseGetReferrerCodeResponse (xhr.responseXML);
		if (response.status == 's_get_referrer_code') {
BoxNet.Api.getCall(BoxNet.Api.upgrade(BoxNet.Globals.authToken,response.referrer_code), 				this,'getUpgradeCallback' );
		}
	},
	
	getUpgradeCallback: function(xhr){
	
	var response = BoxNet.Api.parseUpgradeResponse (xhr.responseXML);
	
		if (response.status == 's_upgrade_user') {
			var mainView = BoxNet.Widgets.getMainView()
			mainView.showUpgradeSuccessMessage();
		}
	},
	
	upgradeUserAccountCallAfterReferCode: function () {
	 var upgradeUrl =
	 	 'https://www.box.net/api/1.0/rest?action=upgrade_user' +
	 	 '&api_key=' + BoxNet.Api.API_KEY +
		 '&auth_token=' + BoxNet.Globals.authToken +
		 //'&referrer_code=webos_tablet_50gb'+
		 '&referrer_code=webos_tablet_50gb'+
		 '&params[]=';
			   
	     //alert(upgradeUrl);
		   
			   enyo.xhrGet ({
				url: upgradeUrl,			
				load: function (inResp, inXhr) {
				//alert (inResp);
				//alert(inXhr);
			}
		});
	
	},

	//* Event handlers...

	appMenu_onHelp: function () {
		this.$.helpDlg.openAtCenter ();
	},

	loginForm_onAuthenticationStart: function () {
		this.enableUI (false);
		//this.$.spinner.show();
	},
	
	loginForm_onLoginSuccess: function () {
		//this.$.spinner.hide();
		this.enableUI (true);
		var mainView = BoxNet.Widgets.getMainView()
		BoxNet.getApplication().openPage ( mainView );
		
		// #TODO: Enable this only to test the signup success message popup.
		//mainView.showSignupSuccessMessage ();		
		
		// #TODO: promo user acc. upgrade call
		 this.upgradeUserAccountCall ();
	},
	
	loginForm_onLoginFail: function () {
		//this.$.spinner.hide();	
		console.log ('login failed');
		this.enableUI (true);
	},
	
	registrationForm_onRegistrationStart: function () {
		//this.$.spinner.show();
		this.enableUI (false);
	},
	
	registrationForm_onRegistrationSuccess: function (inSender, inUserInfo) {
		//this.$.spinner.hide();
		this.enableUI (true);
		
		// #TODO: promo user acc. upgrade call
		this.upgradeUserAccountCall ();

		var mainView = BoxNet.Widgets.getMainView()
		BoxNet.Globals.loginId = inUserInfo.loginId;
		BoxNet.getApplication().openPage ( mainView );
		mainView.showSignupSuccessMessage ();		
	},
	
	registrationForm_onRegistrationFail: function () {
		//this.$.spinner.hide();
		console.log ('registration failed');
		this.enableUI (true);
	},	
	
	helpDlg_onOptionTap: function (inSender, inOptionIndex) {	
		switch (inOptionIndex) {
		case 'overview':
			this.$.overviewVideoDlg.openAtCenter ();
			break;
				
		case 'about':
			BoxNet.getApplication().openAboutBox(); 
			break;
			
		case 'faqs':
			BoxNet.getApplication().openFaq(); 
			break;
			
		case 'community_forum':
			BoxNet.getApplication().openCommunityForum ();
			break;
			
		case 'email_support':
			BoxNet.getApplication().openEmailSupport ();
			break;
		}
	},
		
	// Callbacks...
	
	mailOpenSuccess: function() {
		console.log ("mailOpenSuccess");
	},
	mailOpenFailure: function() {
		console.log ("mailOpenFailure");
	}
});

//* @static methods

//* Creates and returns the HomePage view instance.
BoxNet.Widgets.getHomePageView = function () {
	if (!BoxNet.Widgets._homePageView) {
		BoxNet.Widgets._homePageView = new BoxNet.Widgets.HomePage ();
	}
	return BoxNet.Widgets._homePageView;
}