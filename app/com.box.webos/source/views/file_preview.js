
enyo.kind ({
	name: 'BoxNet.Widgets.FilePreview',
	className: 'filePreview',
	kind: enyo.HFlexBox,
	components: [
		{ name:'pane', kind: 'Pane', flex:1, transitionKind:"enyo.transitions.Simple", components:[
			
			{ name:'previewPane', layoutKind:'VFlexLayout', flex:1, components:[		
				{ kind: 'Spacer' },
				// File icon...
				{ kind: 'HFlexBox', pack:'center', className: "filePreviewImagePane", components:[
					{ kind: "Image",className: "filePreviewImage", name: "previewImage" },
				]},
				{ kind: 'HFlexBox', pack:'center',className: "filePreviewFileInfoPane", components:[
					{ kind: 'VFlexBox',className: "filePreviewFileInfoVerticalPane", components:[
						// File info...
						{ kind: "Control", className: "filePreviewFileName", name: "fileName" },
						{ kind: "Control", className: "filePreviewUpdated", name: "fileUpdated",
						  content: "Updated" },
						{ kind: "Control", className: "filePreviewFileUpdated", name: "fileUpdatedInfo",
						  content: "Updated On" },
						{ kind: "Image", className:"detail-icon-file",
						   name: "fileIconImage" },
						{ kind: "Control", className: "filePreviewFileUpdatedSize", 
						   name: "fileUpdatedSizeInfo", content: " " },
						
						{ kind: "Image", className:"detail-icon-file",
						   name: "fileIconImageSave", showing:false },   
						{ kind: "Control", className: "filePreviewFileUpdatedSize", 
						   name: "fileUpdatedSaveInfo", content: " " }
						
					]}
				]},
				
				{ kind: 'Spacer' },
				
				{ kind: 'HFlexBox', pack:'center', height:'70px', components:[
					{ kind: 'VFlexBox', align:'center',	components:[
						// controls
						{ name: 'controls', components:[
							{ kind: "Button", className: "filePreviewOpenBtn", caption: "Open File", 
							  onclick:"openFile",showing:true, name:"openBtn" }
						]},
						// Progress info...
						{ name: 'progressStatus', showing:false, components:[
							{ name: 'progress', kind: enyo.ProgressBar, minimum: 0, maximum: 100, position: 0, 
							  width:'320px' },
							{ name: "downloadStatus", className:'filePreviewFileUpdated', kind: "Control" },
						]}
					]}
				]},
		 		{ kind: 'Spacer' },
			]},
			{ name: 'contentViewPane', components:[
			  { name:'imageFileViewer', kind: BoxNet.Widgets.ImageView }
			]}
		]},
		
		//Adding spinner
		{ kind : "Spinner", name:"filePreview_spinner", className: "filePreview_Spinner", 						showing:false },
		
		// File picker... 
		{ name:'filePicker', kind: "FilePicker", 
		  onPickFile: "filePicker_handleResult" 
		},  
		
		//Begin
		//Upload popup menu items
		
		{kind: "Menu",name: "uploadNewVersionPopupMenu", scrim:true, 
				className : "popupMenu newVersion", components: [{
				kind: "MenuItem",
				className : "popupMenuHeader",
				index: "",
				caption: "Upload a New Version",
				open: true,
				tapHighlight: false,
			}, {
				kind: "MenuItem",
				className : "popupMenuItem",
				index: "doc",
				caption: "Documents",
				value: "uploadNewVersionPopupMenu",
				icon: "images/ic_docs.png",
				open: true,
				tapHighlight: true,
				onclick: "uploadMenuItemClick"
			}, {
				kind: "MenuItem",
				className : "popupMenuItem",
				index: "photo",
				caption: "Photos",
				value: "uploadNewVersionPopupMenu",
				icon: "images/ic_photos.png",
				open: true,
				tapHighlight: true,
				onclick: "uploadMenuItemClick"
			},
			//code commented to handle issue 4560
			//Todo:Uncomment oonce Filepicker starts handling the video files 
			/*{
				kind: "MenuItem",
				className : "popupMenuItem",
				index: "video",
				caption: "Videos",
				value: "uploadNewVersionPopupMenu",
				icon: "images/ic_video.png",
				open: true,
				tapHighlight: true,
				onclick: "uploadMenuItemClick"
			},
			*/ {
				kind: "MenuItem",
				className : "popupMenuItem",
				index: "audio",
				caption: "Audio",
				value: "uploadNewVersionPopupMenu",
				icon: "images/ic_audio.png",
				open: true,
				tapHighlight: true,
				onclick: "uploadMenuItemClick"
			}
		]},
      
       
		{kind:"Popup", name:"uploadNewVersionPopup", scrim:true, modal:true,
			dismissWithClick:true,
			layoutKind:'VFlexLayout',
			width:'400px',
			height:'250px',
			className:	'uploadNewVersion  UploadFiles enyo-popup',
			components:[
			{className: "title", content: 'Upload New Version',name: 				"headerForUploadNewVersion" },
			//{ kind: "Header", className: "headerUpload", content: 'Upload New Version',name: "header" },
			
			{ kind: "Image", name:"iconForUploadNewVersion", className:"icon",showing:true},
			{ kind: "Control", name:"filePickerSelection",className:"filePickerSelection",
			 content:" ", showing:true},
			{ kind: "Control", name:"uploadLabel",className:"uploadLabel", content:" ", showing:true},
			{ kind: "Control", name:"folderListSelection", className:"folderListSelection",
			 content:" ",showing:true},
			{ name:'controls', className:'controls', kind: 'HFlexBox', pack:'center', components:[
			{ name: 'cancelButton',className:'cancelButton', kind: 'Button', showing:true, caption:"Cancel", 
		  		onclick: 'cancelButton_Tapped' },
		  	{ name: 'uploadPopUpButton',className:'uploadPopUpButton', kind: 'Button', showing:true, 						caption:"Upload",onclick: 'uploadPopUpButton_Tapped' }
		  	]}
		  	]
		},
		
		//Popup for files failed to upload
		
		{kind:"Popup", name:"fileUploadNewVersionPopupError", 
			scrim:true,
			modal:true,dismissWithClick:true,
			layoutKind:'VFlexLayout',
			width:'400px',
			height:'325px',
			className:	'UploadFilesError UploadFiles enyo-popup',
			components:[
			//* UI components...
			
			{className: "title", content: 'Upload Failed',name:"headerForFileUploadListError" },
			{ kind: "Image", name:"iconForUploadNewVersionErr", className:"icon",showing:true},
			{ kind: "Control", name:"filePickerSelectionErr", content:" ", showing:true},
			{ kind: "Control", name:"uploadLabelErr", content:" ", showing:true},
			{ kind: "Control", name:"folderListSelectionErr", content:" ",showing:true},
								  
		  	{ name:'controls', className:'controls', kind: 'HFlexBox', pack:'center', components:[
		  	{ name: 'errorCancelBtn', className:'errorCancelBtn', kind: 'Button', showing:true, 							caption:"Cancel",onclick: 'errorCancelBtn_Tapped' },
		  	{ name: 'tryAgainBtn', className:'tryAgainBtn', kind: 'Button', showing:true, 									caption:"TryAgain",	onclick: 'tryAgainBtn_Tapped' }
		  	]}
		  	]
		},
		//End
		//end
		
		{ name: 'dlgBox', kind: BoxNet.Widgets.MsgBoxDialog },
		{ name: 'saveAsFileDlg', kind: 'SaveAsFileDialog', onOk:'saveAsFileDlg_onOk' },		
		{ name:		"docOpenSrvc",
		  kind:		enyo.PalmService,
		  service:	BoxNet.APP_MANAGER_SERVICE,
		  method:		"open",
		  onSuccess:	"fileOpenSuccess",
		  onFailure:	"fileOpenFailure"
		},
		{
		  name:		"mailOpenSrvc",
		  kind:		enyo.PalmService,
		  service:	BoxNet.APP_MANAGER_SERVICE,
		  method:		"open",
		  onSuccess:	"mailOpenSuccess",
		  onFailure:	"mailOpenFailure"
		},
		{
			name:		"boxSrvc",
			kind:		enyo.PalmService,
			service:	BoxNet.BOX_NET_SERVICE			
		}
	],
	
	published: {
	
		// Event delegate.
		eventTarget: null,

		//* Id of the file whose preview to show
		fileId: null,
		//* File info object
		fileInfo: null,
        
        //Begin
		//file path
		
		filePath: null,
		
		//File Selected from filePicker
		
		fpSelectedFileName: null,
		
		//File Selected from folderList
		flSelectedFileName: null, 
		
		//End

		// Auto open the file after download
		autoOpen: false
	},
	
	//added to handle issue 4561
	events: {
		// Event fired when the file is uploaded.
		onUploadCompletion: ''
	},
	
	// Ctor
	constructor: function () {
		this.inherited (arguments);	
        //Begin
		this.arrayOfFilePath = [];
		//End
	},
	
	// Creation
	create: function () {
		this.inherited (arguments);
		this.$.saveAsFileDlg.setEventTarget (this);
		this.isFlagForSaved = true;
	},
	
	rendered: function () {
		this.inherited (arguments);
		if (this.hasNode()) {
			this.updateView ();	
		}
	},
	
	// @property changes...
	
	fileIdChanged: function() {
		// make REST Api call to get file information
		 BoxNet.Api.getCall (
					BoxNet.Api.getFileInfoUrl(BoxNet.Globals.authToken, this.fileId), 
   					this, 'getFileInfo_CallBack' 
					);
	},

	fileInfoChanged: function () {
		this.updateView ();
	},

	// @public methods...
	
	//Checking whether file already saved
	
	existenceOfFile: function(){
		//alert("existenceOfFile");
		if (!this.fileInfo)
			return;
		
		var folderMap = BoxNet.Models.getFolderMap ();			
		
		// check if folder exists for this file in our local file cache
		if (folderMap.folderExists (this.fileInfo.parentId)) {
			// get folder path.
			var path = BoxNet.DOWNLOAD_PATH + folderMap.getFolderName (this.fileInfo.parentId);
			// check if file exists and open it
			this.$.boxSrvc.call (
				{
					path: path,
					fileName: this.fileInfo.name,
					contextInfo: {
						'path': path, 
						'fileName':	this.fileInfo.name
					}
				},
				{
					method: 'FileExists',
					onSuccess: 'boxSrvcCheckFileExistence_Success',
					onFailure: 'boxSrvcCheckFileExistence_Failure'
				}
			);
		}
	},
	
	boxSrvcCheckFileExistence_Success: function(inSender, inResp){
		if (inResp.exists) {
		    //alert("(inResp.exists)");
		this.$.fileUpdatedSaveInfo.setContent ('Saved');
		this.$.fileIconImageSave.show();
		/*	
		this.$.filePreview_spinner.hide();
		this.$.openBtn.show();
		this.$.fileIconImage.show();
			
		this.$.fileName.setContent (this.fileInfo.name);
		this.$.fileUpdated.setContent ('Updated');		
		//this.$.fileUpdatedInfo.setContent (
		//	BoxNet.Utils.formatDate(this.fileInfo.updated) + '.' +
		//	Math.ceil (this.fileInfo.size / 1024) + ' KB'
		//	);
		this.$.fileUpdatedInfo.setContent (BoxNet.Utils.formatDate(this.fileInfo.updated));
		
		//Code added by Rakesh to handle 4423 issue
		
		if(this.fileInfo.size >= 1024*1024*1024){
			this.$.fileUpdatedSizeInfo.setContent (Math.ceil (this.fileInfo.size / (1024*1024*1024))+ ' 					GB');
		}else if(this.fileInfo.size>= 1024*1024){
			this.$.fileUpdatedSizeInfo.setContent (Math.ceil (this.fileInfo.size / (1024*1024))+ ' MB');
		}else if(this.fileInfo.size>= 1024){
			this.$.fileUpdatedSizeInfo.setContent (Math.ceil (this.fileInfo.size / 1024)+ ' KB');
			}else{
			this.$.fileUpdatedSizeInfo.setContent (Math.ceil (this.fileInfo.size)+ ' B');
		}
		
		//Code commented by Rakesh to handle 4423 issue
		//this.$.fileUpdatedSizeInfo.setContent (Math.ceil (this.fileInfo.size / 1024) + ' KB');
 		
		var filePathInfo = BoxNet.Utils.splitFilePath (this.fileInfo.name);		
		if ('fileExtension' in filePathInfo) {
		this.$.previewImage.show();
			this.$.previewImage.setSrc (
				BoxNet.Utils.getFileTypeLargeIconUrl (filePathInfo.fileExtension)
				);
		} else {
			this.$.previewImage.setSrc ('images/large-icons/generic.png');
		}


		}else{
		 
			//alert("(inResp.doesn't exists)");
			this.$.filePreview_spinner.hide();
			this.$.openBtn.show();
			this.$.fileUpdatedSaveInfo.setContent ('');
		this.$.fileIconImageSave.hide();
		this.$.fileIconImage.show();
			
		this.$.fileName.setContent (this.fileInfo.name);
		this.$.fileUpdated.setContent ('Updated');		
		//this.$.fileUpdatedInfo.setContent (
		//	BoxNet.Utils.formatDate(this.fileInfo.updated) + '.' +
		//	Math.ceil (this.fileInfo.size / 1024) + ' KB'
		//	);
		this.$.fileUpdatedInfo.setContent (BoxNet.Utils.formatDate(this.fileInfo.updated));
		
		//Code added by Rakesh to handle 4423 issue
		
		if(this.fileInfo.size >= 1024*1024*1024){
			this.$.fileUpdatedSizeInfo.setContent (Math.ceil (this.fileInfo.size / (1024*1024*1024))+ ' 					GB');
		}else if(this.fileInfo.size>= 1024*1024){
			this.$.fileUpdatedSizeInfo.setContent (Math.ceil (this.fileInfo.size / (1024*1024))+ ' MB');
		}else if(this.fileInfo.size>= 1024){
			this.$.fileUpdatedSizeInfo.setContent (Math.ceil (this.fileInfo.size / 1024)+ ' KB');
			}else{
			this.$.fileUpdatedSizeInfo.setContent (Math.ceil (this.fileInfo.size)+ ' B');
		}
		
		//Code commented by Rakesh to handle 4423 issue
		//this.$.fileUpdatedSizeInfo.setContent (Math.ceil (this.fileInfo.size / 1024) + ' KB');
 		
		var filePathInfo = BoxNet.Utils.splitFilePath (this.fileInfo.name);		
		if ('fileExtension' in filePathInfo) {
			this.$.previewImage.show();
			this.$.previewImage.setSrc (
				BoxNet.Utils.getFileTypeLargeIconUrl (filePathInfo.fileExtension)
				);
		} else {
			this.$.previewImage.setSrc ('images/large-icons/generic.png');
		}
		*/
		}
	},
	
	boxSrvcCheckFileExistence_Failure: function(inSender, inResp){
	
		//alert("boxSrvcCheckFileExistence_Failure");
		/*
		this.$.filePreview_spinner.hide();
		this.$.openBtn.show();
		this.$.fileUpdatedSaveInfo.setContent ('');
		this.$.fileIconImageSave.hide();
		this.$.fileIconImage.show();
			
		this.$.fileName.setContent (this.fileInfo.name);
		this.$.fileUpdated.setContent ('Updated');		
		//this.$.fileUpdatedInfo.setContent (
		//	BoxNet.Utils.formatDate(this.fileInfo.updated) + '.' +
		//	Math.ceil (this.fileInfo.size / 1024) + ' KB'
		//	);
		this.$.fileUpdatedInfo.setContent (BoxNet.Utils.formatDate(this.fileInfo.updated));
		
		//Code added by Rakesh to handle 4423 issue
		
		if(this.fileInfo.size >= 1024*1024*1024){
			this.$.fileUpdatedSizeInfo.setContent (Math.ceil (this.fileInfo.size / (1024*1024*1024))+ ' 					GB');
		}else if(this.fileInfo.size>= 1024*1024){
			this.$.fileUpdatedSizeInfo.setContent (Math.ceil (this.fileInfo.size / (1024*1024))+ ' MB');
		}else if(this.fileInfo.size>= 1024){
			this.$.fileUpdatedSizeInfo.setContent (Math.ceil (this.fileInfo.size / 1024)+ ' KB');
			}else{
			this.$.fileUpdatedSizeInfo.setContent (Math.ceil (this.fileInfo.size)+ ' B');
		}
		
		//Code commented by Rakesh to handle 4423 issue
		//this.$.fileUpdatedSizeInfo.setContent (Math.ceil (this.fileInfo.size / 1024) + ' KB');
 		
		var filePathInfo = BoxNet.Utils.splitFilePath (this.fileInfo.name);		
		if ('fileExtension' in filePathInfo) {
		this.$.previewImage.show();
			this.$.previewImage.setSrc (
				BoxNet.Utils.getFileTypeLargeIconUrl (filePathInfo.fileExtension)
				);
		} else {
			this.$.previewImage.setSrc ('images/large-icons/generic.png');
		}
		*/
	},
	
	openFile: function () {
		if (!this.fileInfo)
			return;
		
		var folderMap = BoxNet.Models.getFolderMap ();			
		
		// check if folder exists for this file in our local file cache
		if (folderMap.folderExists (this.fileInfo.parentId)) {
			// get folder path.
			var path = BoxNet.DOWNLOAD_PATH + folderMap.getFolderName (this.fileInfo.parentId);
			// check if file exists and open it
			this.$.boxSrvc.call (
				{
					path: path,
					fileName: this.fileInfo.name,
					contextInfo: {
						'path': path, 
						'fileName':	this.fileInfo.name
					}
				},
				{
					method: 'FileExists',
					onSuccess: 'boxSrvcCheckFileExistenceAndOpen_Success',
					onFailure: 'boxSrvcCheckFileExistenceAndOpen_Failure'
				}
			);
		} else {
			// check for network.
			if (BoxNet.getApplication().isConnectionAvailable == null || 
			    BoxNet.getApplication().isConnectionAvailable == false)
			{
				this.$.dlgBox.showMessage ( { 
					message: BoxNet.localizedString('internet_Unavailable'),
					title: "No Internet Connection" 
				});
			}
			else
			{
				// download and open
				this.autoOpen = true;
				this.doDownloadFile (this.fileInfo.id, this.fileInfo.name, 									this.fileInfo.parentId,this.fileInfo.parentName);
			}
		}
	},
    
    downloadFile: function() {
    	if(BoxNet.getApplication().isConnectionAvailable == null || BoxNet.getApplication							().isConnectionAvailable == false){
					this.$.dlgBox.showMessage ( { message:BoxNet.localizedString('internet_Unavailable'), 					title:"No Internet Connection" } );
		}else{
			this.$.pane.selectViewByIndex (0);
			if (this.fileInfo) {
				this.doDownloadFile (this.fileInfo.id, this.fileInfo.name, 
								this.fileInfo.parentId, this.fileInfo.parentName);
			}
	 	}
	},
    
    //Begin
    
    // Upload event handlers
	uploadNewVersionClick: function (inSender) {
		/*
		var offset = inSender.getOffset();
		offset.top-= 100;
		offset.left-= 20;
		this.$.uploadNewVersionPopupMenu.openNear ( offset);		
		*/
		
		var offset = inSender.getOffset();
		offset.top = -53;
		offset.left = -64;
		this.$.uploadNewVersionPopupMenu.openAtControl(inSender,offset);
	},
	
	//Upload menuitem clicked
	
	uploadMenuItemClick: function (inSender) {
		this.$.uploadNewVersionPopupMenu.close ();
		this.$.filePicker.setAllowMultiSelect(false);
		
		switch (inSender.index) {
		case 'doc': 
			this.$.filePicker.setFileType (['document']);
			this.$.filePicker.pickFile ();
			break;
			
		case 'photo':
			this.$.filePicker.setFileType (['image']);
			this.$.filePicker.pickFile ();
			break;
			
		case 'audio':
			this.$.filePicker.setFileType (['audio']);
			this.$.filePicker.pickFile ();
			break;
			
		case 'video':
			this.$.filePicker.setFileType (['video']);
			this.$.filePicker.pickFile ();
			break;
			
		default:
			return;
		}
	},
	

	
	filePicker_handleResult: function (inSender, inResult) {
		// close the file picker first
		inSender.close ();
		
		// check if no file was choosen
		if (inResult.length == 0)
			return;
		
		
		// this.$.filePicker.close ();
		//console.log ( "Selected File : " + enyo.json.to(inResult) );
		this.filePath = inResult[0].fullPath;
		
		var PATH_SEPARATOR = '/';
		var EXTENSION_SEPARATOR = '.';
		
		// search for the last path separator from the file path
		// e.g. /media/internal/downloads/boxnet/test.txt; / before test.txt
		var indexForFP = this.filePath.lastIndexOf (PATH_SEPARATOR);
		
		// extract the file name
		var filePickerSelectedFileName;
		var filePickerSelectedFileTitle;
		var filePickerSelectedFileExt;
		filePickerSelectedFileName = indexForFP > 0 ? this.filePath.substr(indexForFP + 1) : this.filePath;
		this.fpSelectedFileName = filePickerSelectedFileName;
		
		//File Selected from folderList
		flSelectedFileName: null,
		// Extract the file title and extension from the file name
		indexForFP = filePickerSelectedFileName.lastIndexOf (EXTENSION_SEPARATOR);
		
		if (indexForFP > 0) {
			filePickerSelectedFileTitle = filePickerSelectedFileName.substr (0, indexForFP);
			filePickerSelectedFileExt = filePickerSelectedFileName.substr (indexForFP + 1);
		} else {
			filePickerSelectedFileTitle = filePickerSelectedFileName;
			filePickerSelectedFileExt = null;
		}
		
		
		
		var folderListSelectedFileName = this.fileInfo.name ;
		this.flSelectedFileName = folderListSelectedFileName;
		var folderListSelectedFileTitle;
		var folderListSelectedFileExt;
		
		// Extract the file title and extension from the file name
		indexForFL = folderListSelectedFileName.lastIndexOf (EXTENSION_SEPARATOR);
		
		if (indexForFL > 0) {
			folderListSelectedFileTitle = folderListSelectedFileName.substr (0, indexForFL);
			folderListSelectedFileExt = folderListSelectedFileName.substr (indexForFL + 1);
		} else {
			folderListSelectedFileTitle = folderListSelectedFileName;
			folderListSelectedFileExt = null;
		}
		
		var obj = {localFilePath:inResult[0].fullPath, replace:'false', 													   isParentId:false,parentID:"null", isFileId:true, filedId:this.fileInfo.id, 						   isNewVersion:true,fileName:this.fileInfo.name,ext:folderListSelectedFileExt};
		this.arrayOfFilePath.push (obj);
		
		console.log("folderListSelectedFileExt:" +folderListSelectedFileExt);
		console.log("filePickerSelectedFileExt" +filePickerSelectedFileExt);
		
		if(folderListSelectedFileExt == filePickerSelectedFileExt){
			console.log("extensions are matching");
			
			this.$.uploadNewVersionPopup.openAtCenter();
			this.$.filePickerSelection.show();
			this.$.folderListSelection.show();
			this.$.uploadLabel.show();
			this.$.iconForUploadNewVersion.show();
			this.$.iconForUploadNewVersion.setSrc ( BoxNet.Utils.getFileTypeSmallIconUrl 																		(this.arrayOfFilePath[0].ext) );			
	    	this.$.filePickerSelection.setContent(this.fpSelectedFileName);
	    	this.$.folderListSelection.setContent(this.flSelectedFileName);
	    	this.$.uploadLabel.setContent("Upload As:");
		}else{
			console.log("extensions are not matching");
			this.$.uploadNewVersionPopup.openAtCenter();
			this.$.filePickerSelection.show();
			this.$.folderListSelection.hide();
			this.$.uploadLabel.hide();
			this.$.iconForUploadNewVersion.hide();
								
	   		this.$.filePickerSelection.setContent("The extension of the file you selected does not match that 													of the original.  Do you want to continue?");
		}
	},

	uploadPopUpButton_Tapped: function(){
		this.$.uploadNewVersionPopup.close ();
		if(BoxNet.getApplication().isConnectionAvailable == null || BoxNet.getApplication							().isConnectionAvailable == false){
					this.$.dlgBox.showMessage ( { message:BoxNet.localizedString('internet_Unavailable'), 					title:"No Internet Connection" } );
		}else{
		var uploadManager = BoxNet.Tasks.getUploadManager ();
		// listen for download events
		uploadManager.onUploadComplete = "fileUploadComplete";
		uploadManager.setEventTarget (this);
		uploadManager.setUploadFileArrayObj(this.arrayOfFilePath);
		uploadManager.initialiseUpload();
		}
	},
	
	cancelButton_Tapped: function () {
		this.$.uploadNewVersionPopup.close ();
	},
	
	tryAgainBtn_Tapped: function(){
		//console.log("tryAgainBtn_Tapped");
		this.$.fileUploadNewVersionPopupError.close ();
		if(BoxNet.getApplication().isConnectionAvailable == null || BoxNet.getApplication							().isConnectionAvailable == false){
					this.$.dlgBox.showMessage ( { message:BoxNet.localizedString('internet_Unavailable'), 					title:"No Internet Connection" } );
		}else{
		var uploadManager = BoxNet.Tasks.getUploadManager ();
		// listen for download events
		uploadManager.onUploadComplete = "fileUploadComplete";
		uploadManager.setEventTarget (this);
		uploadManager.setUploadFileArrayObj(this.arrayOfFilePath);
		uploadManager.initialiseUpload();
		}
	},
	
	
	errorCancelBtn_Tapped: function(){
		//console.log("tryAgainBtn_Tapped");
		this.$.fileUploadNewVersionPopupError.close ();
		
	},
	
	fileUploadComplete: function (inSender, failedArray) {
		if(failedArray.length == 0){
		if(BoxNet.getApplication().isConnectionAvailable == null || BoxNet.getApplication							().isConnectionAvailable == false){
			this.$.dlgBox.showMessage ( { message:BoxNet.localizedString('internet_Unavailable'),title:"No Internet Connection" } );
			}else{
			BoxNet.Api.getCall (BoxNet.Api.getFileInfoUrl(BoxNet.Globals.authToken, this.fileInfo.id), this, 'getFileInfo_CallBack' );
   			}			
		}else{
		
		this.$.fileUploadNewVersionPopupError.openAtCenter();
		this.$.filePickerSelectionErr.show();
		this.$.folderListSelectionErr.show();
		this.$.uploadLabelErr.show();
		this.$.iconForUploadNewVersionErr.show();
		var filePathInfo = BoxNet.Utils.splitFilePath (this.arrayOfFilePath[0].localFilePath);
		if ('fileExtension' in filePathInfo){
			this.$.iconForUploadNewVersionErr.setSrc ( BoxNet.Utils.getFileTypeSmallIconUrl 							(filePathInfo.fileExtension) );
			}
			else{
			this.$.iconForUploadFile.setSrc ( 'images/small-icons/generic.png' );
		}
		//this.$.iconForUploadNewVersionErr.setSrc ( BoxNet.Utils.getFileTypeSmallIconUrl 																	(this.arrayOfFilePath[0].ext) );			
	    this.$.filePickerSelectionErr.setContent(this.fpSelectedFileName);
	    this.$.folderListSelectionErr.setContent(this.flSelectedFileName);
	    this.$.uploadLabelErr.setContent("Upload As:");
		}
		
	},
	
	//End
	
	
	shareFile: function() {	
		if(BoxNet.getApplication().isConnectionAvailable == null || BoxNet.getApplication							().isConnectionAvailable == false){
					this.$.dlgBox.showMessage ( { message:BoxNet.localizedString('internet_Unavailable'), 					title:"No Internet Connection" } );
		}else{
			if (this.fileInfo) {
				var apiURL = BoxNet.Api.publicShareUrl (BoxNet.Globals.authToken, 'file', 
													this.fileInfo.id, 
													" ", " ", " " );
				BoxNet.Api.getCall ( apiURL, this, 'share_CallBack' );
			}
		}
	},

	// @protected methods...
	
	doDownloadFile: function (fileId, fileName, folderId, folderName) {	
	
		// download the file using our download manager
		var downloadManager = BoxNet.Tasks.getDownloadManager ();
		if (!downloadManager.downloadExists (fileId)) {
			// listen for download events
			downloadManager.onDownloadStart = "onDownloadStart";
			downloadManager.onDownloadComplete = "onDownloadComplete";
			downloadManager.onDownloadProgress = "onDownloadProgress";
			downloadManager.setEventTarget (this);
			
			this.$.controls.hide ();
			this.$.progressStatus.show ();
		
			// start the download
			downloadManager.addDownloadToFolder (fileId, fileName, folderId, folderName);			
			return true;
		}
	},
	
	// update UI with current file info data
	updateView: function () {
				
		if (!this.fileInfo) {
			//alert("updateView");
			
			this.$.fileName.setContent ('&nbsp;');
			this.$.fileUpdated.setContent ('&nbsp;');
			this.$.fileUpdatedInfo.setContent ('&nbsp;');
			this.$.fileUpdatedSizeInfo.setContent ('&nbsp;');
			
			//Added to handle 4491
			this.$.fileUpdatedSaveInfo.setContent ('');
			this.$.fileIconImageSave.hide();
			
			this.$.previewImage.setSrc ( BoxNet.Utils.getFilePreviewDefaultImageUrl () );
			
			
			/*
			this.$.openBtn.hide();
			this.$.fileName.setContent ('');
			this.$.fileUpdated.setContent ('');
			this.$.fileUpdatedInfo.setContent ('');
			this.$.fileUpdatedSizeInfo.setContent ('');
			this.$.fileIconImage.hide();
			
			//Added to handle 4491
			this.$.fileUpdatedSaveInfo.setContent ('');
			this.$.fileIconImageSave.hide();
			
			this.$.previewImage.hide ();*/

			return;
		}
		
		
		if(this.isFlagForSaved == true){
			//alert("calling only once");
			this.isFlagForSaved = false;
			//this.$.filePreview_spinner.show();
			this.existenceOfFile();
		}
		/*else{*/
		
		
		//Added to handle 4491
		this.$.filePreview_spinner.hide();
		this.$.openBtn.show();
		this.$.fileUpdatedSaveInfo.setContent ('');
		this.$.fileIconImageSave.hide();
		this.$.fileIconImage.show();
			
		this.$.fileName.setContent (this.fileInfo.name);
		this.$.fileUpdated.setContent ('Updated');		
		//this.$.fileUpdatedInfo.setContent (
		//	BoxNet.Utils.formatDate(this.fileInfo.updated) + '.' +
		//	Math.ceil (this.fileInfo.size / 1024) + ' KB'
		//	);
		this.$.fileUpdatedInfo.setContent (BoxNet.Utils.formatDate(this.fileInfo.updated));
		
		//Code added by Rakesh to handle 4423 issue
		
		if(this.fileInfo.size >= 1024*1024*1024){
			this.$.fileUpdatedSizeInfo.setContent (Math.ceil (this.fileInfo.size / (1024*1024*1024))+ ' 					GB');
		}else if(this.fileInfo.size>= 1024*1024){
			this.$.fileUpdatedSizeInfo.setContent (Math.ceil (this.fileInfo.size / (1024*1024))+ ' MB');
		}else if(this.fileInfo.size>= 1024){
			this.$.fileUpdatedSizeInfo.setContent (Math.ceil (this.fileInfo.size / 1024)+ ' KB');
			}else{
			this.$.fileUpdatedSizeInfo.setContent (Math.ceil (this.fileInfo.size)+ ' B');
		}
		
		//Code commented by Rakesh to handle 4423 issue
		//this.$.fileUpdatedSizeInfo.setContent (Math.ceil (this.fileInfo.size / 1024) + ' KB');
 		
		var filePathInfo = BoxNet.Utils.splitFilePath (this.fileInfo.name);		
		if ('fileExtension' in filePathInfo) {
			this.$.previewImage.show();
			this.$.previewImage.setSrc (
				BoxNet.Utils.getFileTypeLargeIconUrl (filePathInfo.fileExtension)
				);
		} else {
			this.$.previewImage.setSrc ('images/large-icons/generic.png');
		}
		
		this.updateDownloadStatus ();
		
		//}
	},
	
	// update the download status for the current file
	updateDownloadStatus: function () {
		if (!this.fileInfo)
			return;
			
		var flagIsDownloading = false;
		
		
		var downloadManager = BoxNet.Tasks.getDownloadManager ();		
		flagIsDownloading = (this.fileInfo && 
								downloadManager.downloadExists (this.fileInfo.id)
								);		
		if (flagIsDownloading) {
			var downloadItem = downloadManager.getDownloadItem (this.fileInfo.id);
		
			// force update of download progress here.
			this.$.controls.hide ();
			this.$.progressStatus.show ();
			this.onDownloadProgress (downloadManager, downloadItem);

			// listen events from the download manager
			downloadManager.onDownloadStart = "onDownloadStart";
			downloadManager.onDownloadComplete = "onDownloadComplete";
			downloadManager.onDownloadProgress = "onDownloadProgress";
			downloadManager.setEventTarget (this);
		}		
	},		

	// @event handlers...

	saveAsFileDlg_onOk: function (inSender) {
		this.doDownloadFile (this.fileInfo.id, inSender.getFileName(), this.fileInfo.parentId,
								this.fileInfo.parentName);
	},

	doOpenFile: function (inPath) {
		var path = 'file://' + inPath;
		
		// extract the file extension from the file name
		var filePathInfo = BoxNet.Utils.splitFilePath (inPath);
		var ext = ('fileExtension' in filePathInfo ? filePathInfo.fileExtension : null);

		// Open the file in content view if it is supported.
		if ( BoxNet.Utils.isImageType (ext) ) {
			this.$.pane.selectView (this.$.contentViewPane);
			this.$.imageFileViewer.setFileUrl (path);
		} else {
			// Open using external app..
			
			// get associated app for opening file of this type.
			// If the file type is not supported, default app's id is returned.
			var appid = BoxNet.Utils.getAppIdForFileExt (ext);

			// Invoke the app manager service to open the file with the app.
			this.$.docOpenSrvc.call ({
				id:	appid,
				params: {
					target: path
				}
			});
		}
	},
	
	// download manager events
	onDownloadStart: function (inSender, inItem) {
		if (inItem.fileId == this.fileInfo.id) {
			this.$.downloadStatus.setContent ('Downloading...');
			this.$.downloadStatus.show ();
			this.$.progressStatus.show ();
		}
	},
	
	onDownloadProgress: function (inSender, inItem) {
		// #TODO: check download item's file id for this file.
		if (inItem.fileId != this.fileInfo.id)
			return;
		
		var totalSize = inItem.downloader.getTotalSize () || 0;
		var amtReceievd = inItem.downloader.getAmountReceived () || 0;
		
		// float conversions 
		totalSize+= 0.0;
		amtReceievd+= 0.0;
		
		if (totalSize == 0) {
			this.$.progress.setPosition (0);
			this.$.downloadStatus.setContent ('');
		} else {
			var per = amtReceievd / totalSize * 100.0;
			this.$.progress.setPosition (per);
		
			var amtReceievdKb, totalsizeKb;
			amtReceievdKb = Math.ceil (amtReceievd / 1024.0);
			totalsizeKb = Math.ceil (totalSize / 1024.0);
		
			this.$.downloadStatus.setContent (amtReceievdKb + ' KB of ' + totalsizeKb + ' KB');
		}
	},
	
	onDownloadComplete: function (inSender, inItem) {
		if (inItem.fileId == this.fileInfo.id) {          // was '=' (assignment) — a real bug
			inSender.setEventTarget (null);

			// show the controls back when download completes.
			this.$.progressStatus.hide ();
			this.$.controls.show ();

			// If the download failed, don't mark it "Saved" or try to open it.
			// download_manager already shows a "Download failed" banner, so we
			// just log and bail (no duplicate banner).
			if (inItem.downloader && inItem.downloader.getStatus () !== 'completed') {
				var reason = inItem.downloader.getResultReason ?
				             inItem.downloader.getResultReason () : 'download failed';
				enyo.warn ('open aborted — download failed: ' + this.fileInfo.name +
				           ' reason=' + reason);
				this.autoOpen = false;
				return;
			}

			this.$.fileUpdatedSaveInfo.setContent ('Saved');
			this.$.fileIconImageSave.show();
			this.$.fileIconImage.show();

			// open the file if download was initiated from the Open button
			if (this.autoOpen) {
				this.autoOpen = false;

				var folderMap = BoxNet.Models.getFolderMap ();

				if (folderMap.folderExists (this.fileInfo.parentId)) {
					var path = BoxNet.DOWNLOAD_PATH +
								folderMap.getFolderName (this.fileInfo.parentId) + '/' +
								this.fileInfo.name;
					this.doOpenFile (path);
				}
			}
		}
	},
	
	// REST API callbacks
	getFileInfo_CallBack: function(xhr) {
		var response = BoxNet.Api.parseGetFileInfo (xhr.responseXML);
		if (response.status == 's_get_file_info') {
			//this.fileInfo = response.info;
			this.fileInfo.updated = response.info.updated;
			this.fileInfo.size = response.info.size;
			//added to handle issue 4561
			BoxNet.fireEvent (this, this.onUploadCompletion,this.fileInfo);
		} else {
			this.fileInfo = null;
			this.$.dlgBox.showMessage ( { message: BoxNet.localizedString(response.status), title: "Error" } );
		}	
		this.updateView ();
	},

	share_CallBack: function (xhr) {
		var response = BoxNet.Api.parsePublicShare (xhr.responseXML);
		console.log ( enyo.json.stringify(response) );
		
		if (response.status == 'share_ok') {
			var sharedId = response.publicName;
			var shareType = 'file';
			BoxNet.getApplication().emailShareLink (this.fileInfo.name, sharedId, shareType);
		} else {
			this.$.dlgBox.showMessage ( { message: BoxNet.localizedString(response.status), title: "Error" } );
		}
		
		// destroy the share item info as we are done with it.
		this.shareItemInfo = undefined;
	},

	//* Service callbacks...
	fileOpenSuccess: function (inSender, inResp) {
		console.log ('open success.');
	},
	
	fileOpenFailure: function (inSender, inResp) {
		this.$.dlgBox.showMessage ( { message: BoxNet.localizedString('file_open_service_failure'),title: "Error" } );
		console.log ('open fail. ' + enyo.json.stringify(inResp) );
	},

	//* Service callbacks
	mailOpenSuccess: function (inSender, inResp) {
		console.log ('mail open success');
	},
	
	mailOpenFailure: function (inSender, inResp) {
		this.$.msgBox.showMessage ( { message: BoxNet.localizedString('email_app_failure'),title: "Error" } );
		console.log ('mail open failure ' + enyo.json.stringify(inResp) );
	},
	
	boxSrvcCheckFileExistenceAndOpen_Success: function (inSender, inResp) {
		console.log ('FileExists succeeded: ' + enyo.json.stringify(inResp));
		
		if (inResp.exists) {
			this.doOpenFile (inResp.contextInfo.path + '/' + inResp.contextInfo.fileName);
		} else {
			// check network...
			if (BoxNet.getApplication().isConnectionAvailable == null || 
			    BoxNet.getApplication().isConnectionAvailable == false)
			{
				this.$.dlgBox.showMessage ( { 
					message: BoxNet.localizedString('internet_Unavailable'),
					title: "No Internet Connection" 
				});
			}
			else
			{
				this.autoOpen = true;
				this.doDownloadFile (this.fileInfo.id, this.fileInfo.name, this.fileInfo.parentId,
										this.fileInfo.parentName);
			}
		}
	},
	boxSrvcCheckFileExistenceAndOpen_Failure: function (inSender, inResp) {
		// The one Open-File path that was otherwise silent: the local
		// file-exists check itself errored, so we can neither open nor download.
		enyo.windows.addBannerMessage ("Could not open", "{}", "images/ic_download.png");
		enyo.warn ('open failed — FileExists check errored: ' + enyo.json.stringify (inResp));
	}
});
