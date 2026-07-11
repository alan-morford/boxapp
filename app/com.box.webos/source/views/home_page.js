// login / registration forms
enyo.kind ({
	name: 'BoxNet.Widgets.LoginForms',
	className :     "loginFormsPane",
	kind: 'Control',
	
	components: [
		{ kind: "TabGroup",className :"loginTabGroup", name:"formOptions", onChange:"formOptions_onChange", 			value:1,
		  components:[
			{ name:"registerOption", kind:"TabButton", className :"registerTabOption", label: "Sign Up" }, 
			{ name:"loginOption", kind:"TabButton", className :"loginTabOption", label: "Log In" },
		]},

		{ kind: "Pane", className :"paneForLoginRegistration", transitionKind:"enyo.transitions.Simple",
		  name:"container", 
		  components: [
			{ kind: "BoxNet.Widgets.RegistrationForm", name: "registrationForm" },
			{ kind: "BoxNet.Widgets.LoginForm", name: "loginForm" }
		]}		
	],
	
	//* @public methods
	
	create: function () {
		this.inherited (arguments);
		this.$.container.selectViewByIndex (1);
	},
	
	//* Returs the registration formm control.
	getRegistrationForm: function () {
		return this.$.registrationForm;
	},
		
	//* Returns the login form control.
	getLoginForm: function () {
		return this.$.loginForm;
	},
	
	reset: function () {
		this.$.registrationForm.reset ();
		this.$.loginForm.reset ();
	},
	
	//* @protected methods
	
	//* Enables or disables the UI based on flag. 
	enableUI: function (flag) {
		this.$.registerOption.disabled = !flag;
		this.$.loginOption.disabled = !flag;
	},

	//* Event handlers	
	formOptions_onChange: function (inSender, inEvent) {
		this.$.container.selectViewByIndex (inEvent);
	}
});

// Home page screen
enyo.kind ({
	name: 'BoxNet.Widgets.HomePage',
	kind: 'Control',
	className: 'homePage',
	components: [
		{ 
		name:		"videoPreview",
		kind:		"Control", 
		className:	"videoPreview",
		onclick:	"videoPreview_Tapped"
		},
		
		{ name:		"forms",
		  kind:		"BoxNet.Widgets.LoginForms",
		},
		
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
		var loginForm = this.$.forms.getLoginForm();
		loginForm.setEventTarget (this);
		loginForm.onAuthenticationStart = 'loginForm_onAuthenticationStart';
		loginForm.onLoginSuccess = 'loginForm_onLoginSuccess';
		loginForm.onLoginFail = 'loginForm_onLoginFail';
		
		// sink event from registration form components
		var regForm = this.$.forms.getRegistrationForm();
		regForm.setEventTarget (this);
		regForm.onRegistrationStart = 'registrationForm_onRegistrationStart';
		regForm.onRegistrationSuccess = 'registrationForm_onRegistrationSuccess';
		regForm.onRegistrationFail = 'registrationForm_onRegistrationFail';				
		
		this.$.helpDlg.setEventTarget (this);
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
		this.$.forms.enableUI (flag);
		this.$.videoPreview.disabled = !flag;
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

	videoPreview_Tapped: function () {
		if (!this.$.videoPreview.disabled) {
			var path = enyo.fetchAppRootPath() + BoxNet.OVERVIEW_VIDEO_URL;
			BoxNet.getApplication().openFileUsingApp (path, BoxNet.VIDEO_APP_ID);			
		}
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