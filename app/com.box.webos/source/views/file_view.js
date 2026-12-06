enyo.kind ({
	 name:"BoxNet.Widgets.FileView",
	 kind: "VFlexBox",
	 className: "fileView",
	 
	 components: [
		{ kind: 'Pane', flex:1, showing:true, components:[
		  { name:'filePreview', kind:BoxNet.Widgets.FilePreview, 										onUploadCompletion:"onFileUploadComplete",
			  onDeleteComplete:"onFileDeleteComplete" }
		]},
		
		{ name: 'msgBox', kind: BoxNet.Widgets.MsgBoxDialog },
		
		{ name:'toolbar', kind: "Toolbar", layoutKind:"HFlexLayout", showing: true,
		  components: [
			// Grabber, like Preware 2's: tap to close this preview (back to its folder).
			{ name:'grabButton', className: "enyo-grabbutton", onclick:"toolButton_onTap" },
			{ name:'downloadButton', className: "filePreviewToolBarDwnldBtn", onclick:"toolButton_onTap" },
			{ name:'uploadButton', className: "folderListUploadBtn", onclick:"toolButton_onTap" },
			{ name:'shareButton', className: "folderListShareBtn", onclick:"toolButton_onTap" },
			{ name:'deleteButton', className: "folderListDeleteBtn", onclick:"toolButton_onTap" }
		]}
	],
   	
 	published: {
		//* Event delegate
		eventTarget: null,		
		fileId: null,
		fileInfo: null,
		folderName: null,
		showToolbar: true
	},
	
	events: {
		//* Event fired when share button is tapped.
		onShare: '',
		onUploadCompletion: '',
		// Forwarded from FilePreview.onDeleteComplete once the file is
		// actually gone — the owner (folder_list_cont.js/search_browser.js)
		// needs to pop this pane back to the parent folder.
		onDeleteComplete: ''
	},

	onFileUploadComplete:function(inSender, inFileIno){
		BoxNet.fireEvent (this, this.onUploadCompletion, this.fileInfo);
	},

	onFileDeleteComplete:function(inSender, inFileInfo){
		BoxNet.fireEvent (this, this.onDeleteComplete, inFileInfo);
	},

	constructor: function () {
		this.inherited (arguments);		
	},	
	create: function () {
		this.inherited (arguments);
		this.$.filePreview.setEventTarget (this);
	},
	
	fileInfoChanged: function () {
		this.$.filePreview.setFileInfo (this.fileInfo);
	},
	fileIdChanged: function () {
		this.$.filePreview.setFileId  (this.fileId);
	},
	folderNameChanged: function () {
		this.$.filePreview.setFolderName (this.folderName);
	},
	
	toolButton_onTap: function (inSender) {
		if (inSender == this.$.grabButton)
			BoxNet.Widgets.ColumnPane.grabberTapped (this);
		else if (inSender == this.$.downloadButton)
			this.$.filePreview.downloadFile ();
		else if (inSender == this.$.shareButton)
			this.$.filePreview.shareFile ();
		else if(inSender == this.$.uploadButton) {
			this.$.filePreview.uploadNewVersionClick (this.$.uploadButton);
		}
		else if (inSender == this.$.deleteButton)
			this.$.filePreview.deleteFile ();
	}
});