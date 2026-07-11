//* Message box dialog.
enyo.kind ({
	name:				'BoxNet.Widgets.MsgBoxDialog',
	kind:				enyo.Popup,
	className:          "msgBoxDialog enyo-popup",
	modal:				true,
	dismissWithClick:	false,
	scrim:				true,
	width:				'500px',
	
	components:[
		{ name:'header', kind:"Header", className: "headerBoxnet",  content: 'BoxNet' },		
		{ name:	'messageLabel', className: "headerMsgLabel", allowHtml:true },		
		{ name: 'okButton', kind: 'Button', className: "okBtn", caption:"OK", 
		  onclick: 'okButton_Tapped' },
	],
	
	published: {
		title: null,
		message: null
	},

	constructor: function () {
		this.inherited (arguments);
	},
	
	create: function () {
		this.inherited (arguments);
		
		if (this.title != null)
			this.$.header.setContent (this.title);
			
		if (this.message != null)
			this.$.messageLabel.setContent (this.message);
	},
	
	titleChanged: function () {
		this.$.header.setContent (this.title);
	},
	messageChanged: function () {
		this.$.messageLabel.setContent (this.message);
	},
	
	// @public methods...
	
	showMessage: function (inArgs) {
		this.openAtCenter ();
		
		if ('title' in inArgs) {
			this.title = inArgs.title;
			this.titleChanged ();
		}
		
		if ('message' in inArgs) {
			this.message = inArgs.message;
			this.messageChanged ();
		}
		
		this.resized ();
	},
	
	// @event handlers...
	
	okButton_Tapped: function () {
		this.close ();
	}
});