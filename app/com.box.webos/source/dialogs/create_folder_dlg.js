//* Create folder dialog.
enyo.kind ({
	name:				'BoxNet.Widgets.CreateFolderPopup',
	kind:				enyo.Popup,
	className :         "createFolderDlg enyo-popup",
	modal:				true,
	dismissWithClick:	false,
	scrim:				true, 
	
	components:[
		{ className:"title", content: 'Folder Name' },
		
		{ className:'label', content:  'Name:' },
		{ name:	'folderNameInput', kind: 'Input',
		  className : "newFolderName", 
		  hint:'Enter Folder Name',
		  //Commented by Rakesh
		  //autoCapitalize: null,
		  //Below code ensures that keyboard default for the first letter is to not capitalized
		  autoCapitalize: "lowercase" 
		},
		
		{ name:'controls', kind: 'HFlexBox', pack:'center', className:'controls', components:[
			{ name: 'cancelButton', kind: 'Button', className:"cancelBtn", caption:"Cancel", 
			onclick: 'cancelButton_Tapped' },
			{ name: 'okButton', kind: 'Button', className : "okBtn", caption:"Create Folder", 
			onclick: 'okButton_Tapped' }
		]}
	],
	
	//*	Published properties...
	published: {
		eventTarget: null
	},
	
	//* Events...
	events: {
		onOk: ""
	},
	
	constructor: function () {
		this.inherited (arguments);
		this.newFolderName = null;
		this.shareFlag = false;
	},
	
	create: function () {
		this.inherited (arguments);
	},
	
	openAtCenter: function () {
		// Reset controls
		this.inherited (arguments);
		this.$.folderNameInput.setValue("");
	},
	
	// @public methods
	getFolderName: function () {
		return this.newFolderName;
	},
	
	getShareFlag: function () {
		return this.shareFlag;
	},
	
	okButton_Tapped: function () {
		this.newFolderName = enyo.string.trim ( this.$.folderNameInput.getValue () );
		
		// validate input...
		if (this.newFolderName.length == 0)
			return;
		
		this.close ();
		
		BoxNet.fireEvent (this, this.onOk, this.newFolderName, this.shareFlag);
	},
	
	cancelButton_Tapped: function () {
		this.close ();
	}
});