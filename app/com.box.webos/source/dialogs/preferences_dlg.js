//* PreferencesDialog
enyo.kind ({
	name:		'BoxNet.Widgets.PreferencesDialog',
	kind:		enyo.Popup,
	layoutKind:	'VFlexLayout',
	className:	'preferences-dialog enyo-popup',
	
	modal:		true,
	dismissWithClick: false,
	scrim:true,
	
	components: [
		{ content: 'Preferences', className:'title' },
		{ name:'optionsPane', kind: 'VFlexBox', className:'options-pane', components:[		
			{ name:'keepLoggedOption', className:"option", layoutKind:'HFlexLayout', index:'keep_logged', 
			  onclick:'option_onTap', 
			  components:[
				{ className:'icon', knid:'Image', src: ''},				
				{ className:'option-text', content: 'Keep me logged in' },
				{ name:'loginId', className:'email-id', content: '(jhony@box.net)' },
				{ name:'keepLoggedCheckBox', kind: "CheckBox", className:'keep-logged-checkbox',
				  onChange: 'keepLoggedCheckBox_onChange' }
			]},
			{ name:'loginOption', className:"option", layoutKind:'HFlexLayout', index:'logout', 
			  onclick:'option_onTap', 
			  components:[
				{ className:'icon', knid:'Image', src: ''},
				{ name:'loginOptionText', className:'option-text', content: 'Logout' }
			]},
			{ className:"option", layoutKind:'HFlexLayout', index:'overview', onclick:'option_onTap', 
			  components:[
				{ className:'icon', knid:'Image', src: ''},				
				{ className:'option-text', content: 'Watch an Overview of Box' }
			]},
		]},
		
		{ content: 'Invite Friends', className:'title' },
		{ className:"option", layoutKind:'HFlexLayout', index:'email_friend', onclick:'option_onTap', 
		  components:[
			{ className:'icon', knid:'Image', src: ''},				
			{ className:'option-text', content: 'Email a friend about Box' }
		]},
		
		{ className:"copyright", content: BoxNet.COPYRIGHT_TEXT },
		
		{ name:'controls', className:'controls', kind: 'HFlexBox', pack:'center', components:[
			{ kind: 'Button', caption:'Close', onclick:'closeButton_onTap' }
		]}
	],
	
	published: {
		eventTarget: null
	},
	
	events: {
		onOptionTap: ''
	},
	
	create: function () {
		this.inherited (arguments);
	},
	
	openAtCenter: function () {	
		this.inherited (arguments);
		
		// get 'keep logged in flag'...
		var flagKeepUserLogged = localStorage['boxnet.keepUserLogged'];
		flagKeepUserLogged = (flagKeepUserLogged == undefined
								? BoxNet.DEF_KEEP_USER_LOGGED
								: flagKeepUserLogged == '1' ? true : false);
		this.$.keepLoggedCheckBox.setChecked (flagKeepUserLogged);
		
		var loginId = BoxNet.Globals.loginId;

		// update ui...
		if (loginId == undefined)
			this.$.loginId.setShowing (false);
		else {
			this.$.loginId.setContent ('(' + loginId + ')');
			this.$.loginId.setShowing (true);
		}
		
		if (loginId == undefined) {
			this.$.loginOption.index = 'login';
			this.$.loginOptionText.setContent ('Login');
		} else {
			this.$.loginOption.index = 'logout';
			this.$.loginOptionText.setContent ('Logout');
		}
	},
	
	// Event handlers...
	
	keepLoggedCheckBox_onChange: function (inSender, inEvent) {
		var flagKeepUserLogged = this.$.keepLoggedCheckBox.getChecked();
		
		// save 'keep user logged' preference
		localStorage['boxnet.keepUserLogged'] = (flagKeepUserLogged ? '1' : '0');
		
		// 'keep me logged in' check box selected?
		if ( flagKeepUserLogged ) {
			// save the auth token and login id to local storage.
			localStorage['boxnet.authToken'] = BoxNet.Globals.authToken;
			localStorage['boxnet.loginId'] = BoxNet.Globals.loginId;
		} else {
			// clear the auth token and login id from the local storage.
			delete localStorage['boxnet.authToken'];
			delete localStorage['boxnet.loginId'];
		}
	},
	
	option_onTap: function (inSender, inEvent) {
		// check if the event was fired from the 'keep me logged in' check box...
		if (inEvent.target == this.$.keepLoggedCheckBox.node) {
			return;
		}
		
		if (inSender == this.$.keepLoggedOption) {
			this.$.keepLoggedCheckBox.setChecked ( !this.$.keepLoggedCheckBox.getChecked() );
			this.keepLoggedCheckBox_onChange (this.$.keepLoggedCheckBox, null);
			return;
		}		
		
		this.close ();
		BoxNet.fireEvent (this, this.onOptionTap, inSender.index);
	},
	
	closeButton_onTap: function () {
		this.close ();
	}
});