enyo.kind ({
	 name:"BoxNet.Widgets.FileView",
	 kind: "VFlexBox",
	 className: "fileView",
	 
	 components: [
		{ kind: 'Pane', flex:1, showing:true, components:[
		  { name:'filePreview', kind:BoxNet.Widgets.FilePreview, 										onUploadCompletion:"onFileUploadComplete" }
		]},
		
		{ name: 'msgBox', kind: BoxNet.Widgets.MsgBoxDialog },
		
		{ name:'toolbar', kind: "Toolbar", layoutKind:"HFlexLayout", showing: true,
		  components: [
			{ kind: "GrabButton", className: "folderListGrabBtn" },
			{ name:'downloadButton', className: "filePreviewToolBarDwnldBtn", onclick:"toolButton_onTap" },
			{ name:'uploadButton', className: "folderListUploadBtn", onclick:"toolButton_onTap" },
			{ name:'shareButton', className: "folderListShareBtn", onclick:"toolButton_onTap" }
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
		onUploadCompletion: ''
	},
	
	onFileUploadComplete:function(inSender, inFileIno){
		BoxNet.fireEvent (this, this.onUploadCompletion, this.fileInfo);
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
		if (inSender == this.$.downloadButton)
			this.$.filePreview.downloadFile ();
		else if (inSender == this.$.shareButton)
			this.$.filePreview.shareFile ();
		else if(inSender == this.$.uploadButton) {
			this.$.filePreview.uploadNewVersionClick (this.$.uploadButton);
		}
	}
});