/**
 * @file:	register.js
 *
 * @Date:	12/04/2011
 *
 * @Author:	Bal Bahadur Chettri
 *
 * @Description:
 *    User registration screen for Box .Net
 */
 
enyo.kind ({
	name: "BoxNet.Widgets.RegistrationForm",
	kind: "Control",
	className: "registrationForm",	
	layoutKind: "VFlexLayout",
	
	components: [
		{ content: "Create a FREE Account:",className:"reagistrationHeaderLabel" },
	
		{ kind: "Control", name: "inputControls", className:"regInputDetails", components:[
			{ name: "userIdInput", kind: "Input", 
			  className: "registrationUserIdInput", 
			  hint:"Enter email address",
			  spellcheck:	false,
			  autocorrect:	false,
			  //Commented by Rakesh
			  //autoCapitalize: null,
			  //Below code ensures that keyboard default for the first letter is to not capitalized
			  autoCapitalize: "lowercase",
			  inputType: "email",
			  autoWordComplete: false
			},
			{ name: "passwordInput", kind: "PasswordInput", 
			  className: "registrationPasswordInput",
			  hint:"Create password",
			  spellcheck:	false,
			  autocorrect:	false,
			  //Commented by Rakesh
			  //autoCapitalize: null,
			  //Below code ensures that keyboard default for the first letter is to not capitalized
			  autoCapitalize: "lowercase",
			  autoWordComplete: false 
			},
			{ name: "confirmPasswordInput", kind: "PasswordInput", 
			  className: "registrationConfirmPasswordInput", 
			  hint: "Confirm password",
			  spellcheck:	false,
			  autocorrect:	false,
			  //Commented by Rakesh
			  //autoCapitalize: null,
			  //Below code ensures that keyboard default for the first letter is to not capitalized
			  autoCapitalize: "lowercase",
			  onkeypress: 'passwordInput_onKeyPress',
			  autoWordComplete: false
			},
		]},
		
		{kind:"HFlexBox", name:"flexBox", components:[
		{ name: "registerButton", kind: "Button", className: "registrationBtn",  caption:"Create Account", 
		  onclick: "registerButton_Tapped" },
		{kind:"Control", name:"termsOfService", allowHtml:true,
		className: "registrationTermsOfService",
		content:"By registering you agree to Box's <a href=\"https://www.box.net/static/html/terms.html\" 					\"target=_blank\">Terms of Service</a>"}		
		]},
		
		{ kind : "Spinner", name:"spinner", className: "signupSpinner", showing:false },

		{ name: 'dlgBox', kind: BoxNet.Widgets.MsgBoxDialog }
	],
	
	published: {
		eventTarget: null,
		
		// user info object parsed from XML response returned by register_new_user API
		userInfo: null,
		
		// user BoxNet ID
		userId: null
	},
	
	events: {
		onRegistrationStart: "",
		onRegistrationSuccess: "",
		onRegistrationFail: ""
	},
	
	constructor: function () {
		this.inherited (arguments);
	},
	
	create: function () {
		this.inherited (arguments);
	},
	
	// @public methods...
	
	reset: function () {
		this.$.userIdInput.setValue ('');
		this.$.passwordInput.setValue ('');
		this.$.confirmPasswordInput.setValue ('');
	},
	
	enableUI: function (flag) {
		this.$.registerButton.disabled = !flag;
	},		

	// @protected methods...
	
	doRegistration: function () {
		this.userId = this.$.userIdInput.getValue ();
		this.passwd = this.$.passwordInput.getValue ();
		this.confirmPasswd = this.$.confirmPasswordInput.getValue ();
		
		var flagForEmailVerifiction = this.validateEmail(this.userId);
		if (this.userId == "" && this.passwd != "" && this.confirmPasswd != "") {
this.$.dlgBox.showMessage({message: BoxNet.localizedString('r_field_empty_msg_email'),title: "Error"});
		return;
		}else if(this.userId != "" && (this.passwd == "" || this.confirmPasswd == "")) {
this.$.dlgBox.showMessage({message: BoxNet.localizedString('r_field_empty_msg_password'),title: "Error"});
			return;
		}
		
		if (this.userId == "" || this.passwd == "" || this.confirmPasswd == "") {
this.$.dlgBox.showMessage({message: BoxNet.localizedString('r_field_empty_msg_id_password'),title: "Error"});
			return;
		} else if(flagForEmailVerifiction.toString() != "true"){
this.$.dlgBox.showMessage({message:BoxNet.localizedString('invalid_email_msg'),title:"Error"});
			return;
		} else if(this.passwd != this.confirmPasswd){
this.$.dlgBox.showMessage({message:BoxNet.localizedString('passwords_not_matching_msg'),title: "Error" } );
			return;
		}
		
		// #TODO: remove this email pattern when test is over
		// or enable to test email pattern.
		// return;
		
		if (BoxNet.getApplication().isConnectionAvailable == null || 
		    BoxNet.getApplication().isConnectionAvailable == false){
			this.$.dlgBox.showMessage ( { 
				message:BoxNet.localizedString('homePage_internet_Unavailable'),
				title:"No Internet Connection" 
			} );
		}else{
		
		//alert("Registration process started");
		BoxNet.fireEvent (this, this.onRegistrationStart);
		
		// verify if the user id is available
		var url = BoxNet.Api.verifyRegistrationEmailUrl (encodeURIComponent(this.userId));
		this.$.spinner.show ();
		BoxNet.Api.getCall (
			url,
			this, 'verifyRegistrationEmail_Callback'
			);
		}
	},

    
	// event handlers
	
	passwordInput_onKeyPress: function (inSender, inEvent) {
		if ( inEvent.charCode == 13 ) {
			this.$.confirmPasswordInput.forceBlur ();
			// enyo.keyboard.setManualMode (false);
			console.log("passwordInput_onKeyPress");
			//this.enableUI (false);
			this.doRegistration ();
		}
	},
	
	
	registerButton_Tapped: function () {
		//this.enableUI (false);
		this.doRegistration ();
	},
	
	validateEmail: function(emailid){  
		// var emailPattern = /^[a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,4}$/;  
		var emailPattern = /^[a-zA-Z0-9+._-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,4}$/;  
		return emailPattern.test(emailid);  
 	},
	
	// REST API Callbacks
	
	verifyRegistrationEmail_Callback: function (xhr) {
		var response = BoxNet.Api.parseVerifyRegistrationEmailResponse (xhr.responseXML);

		if (response.status != 'email_ok') {
			this.$.dlgBox.showMessage ( { message: BoxNet.errorString(response.status),title: "Error" } );
			BoxNet.fireEvent (this, this.onRegistrationFail);	
			this.$.spinner.hide ();		
			this.enableUI (true);
			return;
		}
		
		BoxNet.Api.getCall (
			BoxNet.Api.registerNewUserUrl (encodeURIComponent(this.userId), this.passwd),
			this, 'registerNewUser_Callback'
			);
	},
	
	registerNewUser_Callback: function (xhr) {
		this.$.spinner.hide ();
		this.reset();
		
		var response = BoxNet.Api.parseRegisterNewUserResponse (xhr.responseXML);		
		
		if (response.status == 'successful_register') {
			// save auth_token to global namespace
			BoxNet.Globals.authToken = response.authToken;			
			this.userInfo = response.user;
			BoxNet.fireEvent (this, this.onRegistrationSuccess, this.userInfo);
		} else {
			this.userInfo = null;
			
			this.$.dlgBox.showMessage ( { message: BoxNet.errorString(response.status), title: "Error" } );
			
			BoxNet.fireEvent (this, this.onRegistrationFail);
		}
		
		this.enableUI (true);				
	}	
});