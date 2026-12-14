// Folder sort order, one setting for every folder pane: "name" (A-Z) or
// "modified" (newest first, Box's modified_at, the "Updated" date each row
// shows). Folders always come before files, as in Box's own listing.
BoxNet.FolderSort = {
	KEY: 'boxnet.sortOrder',
	lists: [],

	get: function () {
		var v = localStorage[BoxNet.FolderSort.KEY];
		return (v === 'modified') ? 'modified' : 'name';
	},

	// Saves the order and re-sorts every open folder pane.
	set: function (inOrder) {
		localStorage[BoxNet.FolderSort.KEY] = inOrder;
		var lists = BoxNet.FolderSort.lists.slice (0);
		for (var i = 0; i < lists.length; i++) lists[i].applySortOrder ();
	},

	// Case-insensitive, with runs of digits compared as numbers
	// ("File 2" before "File 10").
	compareNames: function (a, b) {
		var re = /(\d+|\D+)/g;
		var x = String (a || '').toLowerCase ().match (re) || [];
		var y = String (b || '').toLowerCase ().match (re) || [];
		for (var i = 0; i < x.length && i < y.length; i++) {
			if (x[i] === y[i]) continue;
			var nx = /^\d/.test (x[i]), ny = /^\d/.test (y[i]);
			if (nx && ny) {
				var d = parseInt (x[i], 10) - parseInt (y[i], 10);
				if (d) return d;
				return x[i].length - y[i].length;
			}
			return x[i] < y[i] ? -1 : 1;
		}
		return x.length - y.length;
	},

	compare: function (inOrder) {
		var byName = BoxNet.FolderSort.compareNames;
		if (inOrder === 'modified') {
			return function (a, b) {
				var ta = a.updated ? a.updated.getTime () : 0;
				var tb = b.updated ? b.updated.getTime () : 0;
				return (tb - ta) || byName (a.name, b.name);
			};
		}
		return function (a, b) { return byName (a.name, b.name); };
	}
};

enyo.kind({
	name:"BoxNet.Widgets.FolderList",
	kind: "Control",
	layoutKind: "VFlexLayout",
	className: "folderList",

    components: [
		// Folder list...
		{ name:'scroller', kind: "BasicScroller", 
		  className: "folderListScroller", 
		  flex:1,
		  horizontal:false, autoHorizontal:false,
		  onclick: "scroller_Tapped",
		  //onmousedown: "scroller_Tapped",
		   components:[
		  
			{ name: "folderList", kind: "VirtualRepeater", 										  className:"folderListVirtualRepeater", flex:1,			  
			  onSetupRow: "folderList_onSetupRow",
			  components: [
			  
				{ kind: "Item", name:"folderListCell", 
				  className: "folderListVirtualCell",
				  layoutKind:"HFlexLayout",
				  onclick: "folderList_itemTapped",
				  onmousehold: "folderList_itemHeld",
				  //onmousedown: "folderList_itemTapped",
				  components: [
					{ kind: "Image", name:"itemCheckbox", className:"itemCheckbox", showing:false },
					{ className:'iconDiv', components:[
						{ kind: "Image", name:"icon", className:"icon" },
					]},
					
					{ kind:"Control", name:"itemName", className: "itemName" },
					{ className:'updated', components:[					
					{ kind:"Control", name:"updated", className: " " },
					{ kind:"Image", name:"detailIcon", className: "detail-icon" },
					{ kind:"Control", name:"sizeInfo", className: "size-info" },
					]},
					
					{ kind: "Image", name:"iconForDisclosre", 
					 className: "disclosure" },
				]}
			]}						
		]},
		
		{ name:'spinner', kind : enyo.Spinner, className: "folderListSpinner", showing: false },
		{ name:'noFilesLabel', content: '0 files / folders', className: 'noFiles', showing:false },
		
		// To handle offline
		// Todo:Comment below code if offline message not be handled
		{ name:'notConnectedLabel', content: 'Browsing files is not available offline', 
		  className: 'notConnectedLabel', showing:false },
		
		// Dialogs...
		{ name: 'createFolderDlg', kind : BoxNet.Widgets.CreateFolderPopup,
		  onOk: "createFolderDlg_onOk" 
		},
		
		/*
        { name: 'uploadFileDlg', kind: BoxNet.Widgets.FileUploadDialog,
		  onUploadComplete: 'uploadFileDlg_onUploadComplete' 
		},
        */
        
        //Begin
		//Popup for file upload
		{kind:"Popup", name:"fileUploadPopup", scrim:true, modal:true,
			dismissWithClick:	true,layoutKind:'VFlexLayout',
			width:'400px',
			height:'300px',
			className:	'UploadFiles  enyo-popup',
			components:[
			//* UI components...
			{ content: "", className:'title',name:"headerForFileUploadList" },
			//{ kind: "Header", className: "headerUpload", content: 'Upload to foldername',name: 				"headerForFileUploadList" },
			
			{ name:'scrollerForFileUploadList', kind: "BasicScroller",className: "uploadFileListScroller", 					flex:1,
		  		horizontal:false, autoHorizontal:false,
		  		onclick: "scroller_Tapped", components:[
		  
			{ name: "uploadFileList", kind: "VirtualRepeater", className:"uploadFileListVirtualRepeater", 				  flex:1,onSetupRow: "uploadFileList_onSetupRow",
			  components: [
			   { kind: "Item", 
			      name:"uploadFileListCell", 
			      className: "uploadFileListVirtualCell", 
			      height:"50px", 
				  layoutKind:"HFlexLayout",
				  onclick: "uploadFileList_itemTapped", 
				  components: [
				  	{ kind: "Image", name:"iconForUploadFile", className:"icon" },
					{ kind: "Control", name:"slecetedFileName", content:" ", showing:true},
					{ kind: "Control", name:"uploadAsLabel", content:" ", showing:true},
					{ name: "userSelectedName", 
					  kind: "Input",
					  className: "userSelectedNameInput", 
					  hint:"",
					  //Commented by Rakesh
			  		  //autoCapitalize: null,
			         //Below code ensures that keyboard default for the first letter is to not capitalized
			         autoCapitalize: "lowercase"
			         }
				]}
			]}
			]},
			
			{ name:'controls', className:'controls', kind: 'HFlexBox', pack:'center', components:[
			
			{ name: 'cancelBtn', kind: 'Button', showing:true, caption:"Cancel", 
		  		onclick: 'cancelBtn_Tapped' },
		  	{ name: 'uploadPopUpBtn', kind: 'Button', showing:true, caption:"Upload", 
		  		onclick: 'uploadPopUpBtn_Tapped' }
		  	]}	
		  	]
		},
		
		//Popup for file upload conflict
		
		{kind:"Popup", name:"fileUploadPopupConflict", modal:true,dismissWithClick:										true,layoutKind:'VFlexLayout',
			width:'400px',
			height:'300px',
			scrim:true,
			className:	'UploadFilesConflict  UploadFiles  enyo-popup',
			components:[
			//* UI components...
			
			{content: "Conflict File/s'", className:'title', name: 				"headerForFileUploadListConflict"},
			//{ kind: "Header", className: "headerUploadConflict", content: 'Conflict Files',name: 				"headerForFileUploadListConflict" },
			
			{ name:'scrollerForFileUploadListConflict', kind: "BasicScroller",className: 				"uploadFileListScrollerConflict", flex:1,
		  		horizontal:false, autoHorizontal:false,
		  		onclick: "scroller_TappedConflict", components:[
		  
			{ name: "uploadFileListConflict", kind: "VirtualRepeater", 														className:"uploadFileListVirtualRepeater", 
			        flex:1,
			        onSetupRow:"uploadFileListConflict_onSetupRow",
			  	components: [
			 { kind: "Item", name:"uploadFileListConflictCell", className: 				"uploadFileListVirtualCell", height:"50px", 
				  layoutKind:"HFlexLayout",
				  onclick: "uploadFileListConflict_itemTapped", 
				  components: [
				  	{ kind: "Image", name:"iconForUploadFileConflict", className:"icon" },
					{ kind: "Control", name:"slecetedFileNameConflict", content:" ", showing:true}
				]}
			]}
			]},
			
			{ name:'controls', className:'controls', kind: 'HFlexBox', pack:'center', components:[
			{ name: 'overWriteBtn',className:'overWriteBtn', kind: 'Button', showing:true, 									caption:"OverWrite", onclick: 'overWriteBtn_Tapped' },
		  	{ name: 'uploadAsCopyBtn',className:'uploadAsCopyBtn', kind: 'Button', showing:true, 							caption:"Upload As Copy",onclick: 'uploadAsCopyBtn_Tapped' },
		  	{ name: 'conflictCancelBtn',className:'conflictCancelBtn', kind: 'Button', showing:true, 						caption:"Cancel",onclick: 'conflictCancelBtn_Tapped' }
		  	]}
		  	]
		  	
		},
		
		//Popup for files failed to upload
		
		{kind:"Popup", name:"fileUploadPopupError", modal:true,dismissWithClick:										true,layoutKind:'VFlexLayout',
			width:'400px',
			height:'300px',
			scrim:true,
			className:	'UploadFilesError UploadFiles  enyo-popup',
			components:[
			//* UI components...
			
			{className: "title", content: 'Upload Failed',name: 				"headerForFileUploadListError" },
			//{ kind: "Header", className: "headerUploadError", content: 'Error to upload Files',name: 				"headerForFileUploadListError" },
			
			{ name:'scrollerForFileUploadListError', kind: "BasicScroller",className: 				"uploadFileListScrollerError", flex:1,
		  		horizontal:false, autoHorizontal:false,
		  		onclick: "scroller_TappedError", components:[
		  
			{ name: "uploadFileListError", 
			  kind: "VirtualRepeater", 
			  className:"uploadFileListVirtualRepeater", 				  
			  flex:1,
			  onSetupRow: "uploadFileListError_onSetupRow",
			  components: [
			 { kind: "Item", name:"uploadFileListVirtualCell", 
			   className: "uploadFileListConflictVirtualCell", 				
			   height:"50px", 
			   layoutKind:"HFlexLayout",
			   onclick: "uploadFileListError_itemTapped", 
			   components: [
				  	{ kind: "Image", name:"iconForUploadFileError", className:"icon" },
					{ kind: "Control", name:"slecetedFileNameError", content:" ", showing:true}
				]}
			]}
			]},
			
			{ name:'controls', className:'controls', kind: 'HFlexBox', pack:'center', components:[
		  	{ name: 'tryAgainBtn', className:'tryAgainBtn', kind: 'Button', showing:true, 								caption:"TryAgain", onclick: 'tryAgainBtn_Tapped' },
		  	{ name: 'errorCancelBtn', className:'errorCancelBtn', kind: 'Button', showing:true, 							caption:"Cancel", onclick: 'errorCancelBtn_Tapped' }
		  	]}
		  	]
		},
		//End

		
		{ name: 'msgBox', kind: BoxNet.Widgets.MsgBoxDialog },
		{ name: 'deleteConfirmDlg', kind: BoxNet.Widgets.ConfirmDialog,
		  onConfirm: 'deleteConfirmDlg_onConfirm', onCancel: 'deleteConfirmDlg_onCancel' },
		{ name: 'replaceConfirmDlg', kind: BoxNet.Widgets.ConfirmDialog,
		  onConfirm: 'replaceConfirmDlg_onConfirm', onCancel: 'replaceConfirmDlg_onCancel' },
		
		// File picker... 
		{ name:'filePicker', kind: "FilePicker", 
		  onPickFile: "filePicker_handleResult" 
		},
		
		//* Services...
		{
			name:		"mailOpenSrvc",
			kind:		enyo.PalmService,
			service:	BoxNet.APP_MANAGER_SERVICE,
			method:		"open",
			onSuccess:	"mailOpenSuccess",
			onFailure:	"mailOpenFailure"
		},
		{
			// Box rejects this device's direct XHR PUT with a CORS origin
			// error (see CurlPutCommandAssistant) — route the shared-link
			// write through the service's curl process instead.
			name:		"curlShareSrvc",
			kind:		enyo.PalmService,
			service:	BoxNet.BOX_NET_SERVICE,
			method:		"CurlPut",
			subscribe:	true,
			onSuccess:	"curlShareSuccess",
			onFailure:	"curlShareFailure"
		},
		{
			// Box rejects this device's direct XHR DELETE with the same CORS
			// origin error as PUT (confirmed via novacom: httpStatus=403
			// cors_origin_not_whitelisted) — route it through the service's
			// curl process instead. See CurlDeleteCommandAssistant.js.
			name:		"curlDeleteSrvc",
			kind:		enyo.PalmService,
			service:	BoxNet.BOX_NET_SERVICE,
			method:		"CurlDelete",
			subscribe:	true,
			onSuccess:	"curlDeleteSuccess",
			onFailure:	"curlDeleteFailure"
		},

		{ kind:"Popup", name:"shareLinkPopup", scrim:true, modal:true,
			dismissWithClick:true,
			layoutKind:'VFlexLayout',
			width:'260px',
			className: 'shareLinkPopup enyo-popup',
			components:[
				{ className:"title", content:"Share Link" },
				{ name:'shareLinkControls', className:'controls', kind:'HFlexBox', pack:'center', components:[
					{ name:'shareLinkEmailBtn', className:'shareLinkEmailBtn', kind:'Button',
					  caption:"Email", onclick:'shareLinkEmail_Tapped' },
					{ name:'shareLinkCloseBtn', className:'shareLinkCloseBtn', kind:'Button',
					  caption:"Close", onclick:'shareLinkClose_Tapped' }
				]}
			]
		},

		// Popups...
		{kind: "Menu", name: "addPopupMenu",scrim:true,  className : "popupMenu", components: [{
				kind: "MenuItem",
				className : "popupMenuHeader",
				index: "",
				caption: "Create",
				open: true,
				tapHighlight: false,
			}, {
				kind: "MenuItem",
				className : "popupMenuItem",
				index: "folder",
				caption: "New Folder",
				icon: "images/popup-folder.png",
				open: true,
				tapHighlight: true,
				onclick: "addMenuItemTapped"
			}
			//Commented to handle 4430
			/*			
			, {
				kind: "MenuItem",
				className : "popupMenuItem",
				index: "photo",
				caption: "Photo",
				value: "addPopupMenu",
				icon: "images/ic_photos.png",
				open: true,
				tapHighlight: true,
				onclick: "addMenuItemTapped"
			}, {
				kind: "MenuItem",
				className : "popupMenuItem",
				index: "video",
				caption: "Video",
				value: "addPopupMenu",
				icon: "images/ic_video.png",
				open: true,
				tapHighlight: true,
				onclick: "addMenuItemTapped"
			}, {
				kind: "MenuItem",
				className : "popupMenuItem",
				index: "audio",
				caption: "Audio",
				value: "addPopupMenu",
				icon: "images/ic_audio.png",
				open: true,
				tapHighlight: true,
				onclick: "addMenuItemTapped"
			}
			*/
		]},
		
		{kind: "Menu",name: "uploadPopupMenu", scrim:true, className : "popupMenu", components: [{
				kind: "MenuItem",
				className : "popupMenuHeader",
				index: "",
				caption: "Upload",
				open: true,
				tapHighlight: false,
			}, {
				kind: "MenuItem",
				className : "popupMenuItem",
				index: "doc",
				caption: "Documents",
				value: "uploadPopupMenu",
				icon: "images/ic_docs.png",
				open: true,
				tapHighlight: true,
				onclick: "uploadMenuItemClick"
			}, {
				kind: "MenuItem",
				className : "popupMenuItem",
				index: "photo",
				caption: "Photos",
				value: "uploadPopupMenu",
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
				value: "uploadPopupMenu",
				icon: "images/ic_video.png",
				open: true,
				tapHighlight: true,
				onclick: "uploadMenuItemClick"
			},*/ {
				kind: "MenuItem",
				className : "popupMenuItem",
				index: "audio",
				caption: "Audio",
				value: "uploadPopupMenu",
				icon: "images/ic_audio.png",
				open: true,
				tapHighlight: true,
				onclick: "uploadMenuItemClick"
			}
		]},
		
		// Sort order (BoxNet.FolderSort): checked item is the current one.
		{kind: "Menu", name: "sortPopupMenu", scrim:true, className : "popupMenu sortPopupMenu", components: [{
				kind: "MenuItem",
				className : "popupMenuHeader",
				caption: "Sort By",
				open: true,
				tapHighlight: false
			}, {
				kind: "MenuCheckItem",
				name: "sortByNameItem",
				className : "popupMenuItem",
				value: "name",
				caption: "Name (A\u2013Z)",
				tapHighlight: true,
				onclick: "sortMenuItemClick"
			}, {
				kind: "MenuCheckItem",
				name: "sortByModifiedItem",
				className : "popupMenuItem",
				value: "modified",
				caption: "Date Modified",
				tapHighlight: true,
				onclick: "sortMenuItemClick"
			}
		]},

		// Toolbar...
		{ name:'toolbar', className: "folderListToolBar", kind: "Toolbar", layoutKind:"HFlexLayout",
		   showing:false, components: [
			// Grabber, like Preware 2's: tap to close the panes right of this
			// one (wide screen) or go back one pane (phone) — see
			// ColumnPane.grabberTappedIn. Hidden on All Files (showGrabBtn:false).
			{ name:"grabBtn", className: "enyo-grabbutton", showing:false, onclick: "grabBtn_onTap" },
			{ name: "addButton", className: "folderListAddBtn", onclick: "doAdd" },
			{ name: "uploadButton", className: "folderListUploadBtn", onclick: "doUpload" },
			{ name: "shareButton", className: "folderListShareBtn", onclick: "doShare", showing:true },
			{ name: "sortButton", className: "folderListSortBtn", onclick: "doSort" },
			// Multi-select: tap-and-hold a row to enter select mode
			// (see folderList_itemHeld) — these swap in for
			// add/upload/share while selecting.
			{ name: "cancelSelectButton", className: "folderListCancelSelectBtn", content: "Cancel",
			  onclick: "doCancelSelect", showing:false },
			{ name: "downloadSelectedButton", className: "folderListDownloadBtn",
			  onclick: "doDownloadSelected", showing:false },
			{ name: "deleteButton", className: "folderListDeleteBtn",
			  onclick: "doDeleteSelected", showing:false }
		]}
	],

	published: {
		// Event delegate...
		eventTarget: null,
		
		// folder id to display folder tree...
		folderId: null,

		// Known-correct folder name, passed in when navigating from a
		// tapped subfolder entry (see getAccountTree_CallBack — Box's
		// /folders/{id}/items response never includes the requested
		// folder's own name, so this overrides the parser's default).
		folderName: null,

        //Begin
		
		//FilePath of file selected from filepicker
		filePath: null,
		
		//File Selected from filePicker
		
		fpSelectedFileName: null,
		
		//File Selected from folderList
		flSelectedFileName: null, 
		
		//Parent Folder Name with custom text
		//Upload to 'All Files'
		parentFolderName: null,
		
		selectedIndex: -1,
		
		//End
		
		sorted_collab1_array: [],
	    sorted_collab0_array: [],
		
		showToolbar: true,
		
		showGrabBtn: true
	},
	
	events:{
		// folder item selected in the list...
		onSelectFile: "",
		
		// file item selected in the list...
		onSelectFolder: "",
		
		// list has beeen updated...		
		onUpdate: "",
		
		// user tapped on Add toolbar button...
		onAddClick: "",
				
		// user tapped on Upload toolbar button...
		onUploadClick: ""
	},
	
	constructor: function () {
		this.inherited (arguments);
		
		// folder data parsed from XML data returned by get_account_tree API
		this.folderData = null;

		// count of folder items added in the list
		this.countFolders = 0;
		
		// count of file items added in the list
		this.countFiles = 0;

        //Begin
		this.arrayOfUploadFilesObj = [];
		this.arrayOfUploadFailedFilesObj = [];
		this.uploadFileNamesAlreadyExistsArray = [];
		//End

		// selected item index
		//this.selectedIndex = -1;

		// Multi-select delete: tap-and-hold a row (folderList_itemHeld)
		// enters select mode, tapping toggles that row's checkbox
		// (folderList_itemTapped branches on this.selectMode), keyed by
		// "folder:<id>" / "file:<id>" so it survives a re-render.
		this.selectMode = false;
		this.selectedItems = {};
	},

	// Creation
	create: function () {
		this.inherited (arguments);

		this.$.createFolderDlg.setEventTarget (this);
		this.$.deleteConfirmDlg.setEventTarget (this);
		this.$.replaceConfirmDlg.setEventTarget (this);
		//this.$.uploadFileDlg.setEventTarget (this);

		BoxNet.FolderSort.lists.push (this);

		// force property changes at creation.
		this.showToolbarChanged ();
		
		//Added by Rakesh
		//To handle issue of hiding grab button for all files folder pane
		this.showGrabBtnChanged ();
	},
	
	destroy: function () {
		var lists = BoxNet.FolderSort.lists;
		for (var i = lists.length - 1; i >= 0; i--) {
			if (lists[i] === this) lists.splice (i, 1);
		}
		this.inherited (arguments);
	},

	// Property changes...
	
	folderIdChanged: function () {
		this.refreshList ();
	},
	
	showToolbarChanged: function () {
		this.showToolbar ? this.$.toolbar.show () : this.$.toolbar.hide();
	},	
	
	//Added by Rakesh
	//To handle issue of hiding grab button for all files folder pane
	showGrabBtnChanged: function () {
		this.showGrabBtn ? this.$.grabBtn.show () : this.$.grabBtn.hide();
		// leave room for the grabber so it doesn't cover the first icon
		this.$.toolbar.addRemoveClass ('hasGrabber', !!this.showGrabBtn);
	},
	
	
	
	// @public methods...
	
	getSelectedIndex: function () {
		return this.selectedIndex;
	},
	
	selectedIndexChanged: function(){
	  if(this.selectedIndex == -1){
	  this.$.folderListCell.removeClass();
	  this.$.folderList.render();
	  }
	 return;
	},
	
	getSelectedItemInfo: function () {
		if (this.selectedIndex == -1)
			return null;
			
		var info;
		if (this.selectedIndex >= 0 && this.selectedIndex < this.countFolders) {
			info = {
				isFolder: true, 
				info: this.getSubFolderInfo(this.selectedIndex)
			};
		} else if (this.selectedIndex >= this.countFolders) {
			info = {
				isFolder: false, 
				info: this.getFileInfo (this.selectedIndex - this.countFolders)
			};
		}
		return info;
	},
	
	getFolderInfo : function () {
		return this.folderData;
	},
	
	getSubFolderInfo:function (index) {
		if (index >= 0 && index < this.countFolders)
			return this.folderData.subFolders [index];
	},
	
	getFileInfo: function (index) {
		if (index >= 0 && index < this.countFiles)
			return this.folderData.files [index];
	},
	
	createNewFolder: function (inFolderName, inShareFlag) {	
		
		if(BoxNet.getApplication().isConnectionAvailable == null || BoxNet.getApplication							().isConnectionAvailable == false){
		this.$.msgBox.showMessage ( { message:BoxNet.localizedString('internet_Unavailable'), title:"No 										Internet Connection" } );
		}else{
		
		// Box v2: create folder requires POST with JSON body
		BoxNet.Api.postCall(
			BoxNet.Api.createFolderUrl(BoxNet.Globals.authToken, this.folderId, inFolderName, inShareFlag),
			{ name: inFolderName, parent: { id: this.folderId } },
			this, 'creatFolder_CallBack'
		);
		}
	},
	
	// refreshes the folder list
	refreshList: function () {
		// A refresh from any other source (app menu, navigating folders)
		// while mid-selection would otherwise leave stale checkboxes/
		// toolbar state pointing at rows that no longer exist.
		if (this.selectMode) this.exitSelectMode ();

		if(BoxNet.getApplication().isConnectionAvailable == null || BoxNet.getApplication							().isConnectionAvailable == false){
		this.$.msgBox.showMessage ( { message:BoxNet.localizedString('internet_Unavailable'), title:"No 										Internet Connection" } );
		this.$.notConnectedLabel.show();
		this.$.folderList.hide();
		}else{
		this.$.notConnectedLabel.hide();
		this.$.folderList.show();
		
		// clear data and re-render the list in empty state. 
		this.folderData = null;
		this.countFiles = 0;
		this.countFolders = 0;
		this.selectedIndex = -1;
		this.$.folderList.render ();

		// fetch results
		this.$.noFilesLabel.hide ();
		this.$.spinner.show ();		
		
		//var params = ["nozip"];	// , "onelevel"];	
		var params = ["nozip", "has_collaborators", "onelevel"];	
		var apiURL = BoxNet.Api.getAccountTreeUrl (BoxNet.Globals.authToken,
													this.folderId, params);	
		//alert(apiURL);
		if(this.folderId == '0'){
			this.$.shareButton.hide ();
		}else{
			this.$.shareButton.show ();
		}
																									
		BoxNet.Api.getCall ( apiURL, this, 'getAccountTree_CallBack' );
		}
	},
		
	// event handlers
	
	scroller_Tapped: function (inSender, inEvent) {
		// Use the target property to determine the source of the event
		if ( inEvent.target == this.$.scroller.node ) {
			// User actually tapped on the blank area of the scroller.
			
			// clear the selection...
			if (this.selectedIndex != -1) {
				var temp = this.selectedIndex;
				this.selectedIndex = -1;
				this.$.folderList.renderRow (temp);
			}
			
			//Commented by Rakesh
			//To handle share functionality other than "All Files"
			//this.$.shareButton.hide ();
		}
	},
	
    folderList_itemTapped: function (inSender, inEvent) {
		// Enyo's gesture system fires "mousehold" and the normal "click"
		// as independent, parallel signals from the same press/release —
		// a hold does NOT suppress the click that follows when the finger
		// lifts. Without this guard, that trailing click immediately
		// re-toggled the row folderList_itemHeld had just checked, which
		// (since it was the only one selected) looked like the checkbox
		// appearing and then vanishing the instant you lifted your finger.
		if (this._suppressNextTap) {
			this._suppressNextTap = false;
			console.log ('BoxNet: folderList_itemTapped suppressed (trailing click after hold), rowIndex=' + inEvent.rowIndex);
			return;
		}

		if (this.selectMode) {
			this.toggleItemSelection (inEvent.rowIndex);
			return;
		}

		// remove selection from the currently selected row
		if (this.selectedIndex != -1) {
			var temp = this.selectedIndex;
			this.selectedIndex = -1;
			this.$.folderList.renderRow (temp);
		}

		// select the new row and redraw it in selected state
		this.selectedIndex = inEvent.rowIndex;
		this.$.folderList.renderRow (inEvent.rowIndex);

		// fire folder/file select event
		var itemIndex = inEvent.rowIndex
        if (itemIndex < this.countFolders) {
			BoxNet.fireEvent (this, this.onSelectFolder, itemIndex);
		} else {
			itemIndex = itemIndex - this.countFolders;
			BoxNet.fireEvent (this, this.onSelectFile, itemIndex);
		}

		//Commented by Rakesh
		//To handle share functionality other than "All Files"
		//this.$.shareButton.show ();
	},

	// Tap-and-hold a row to enter multi-select delete mode.
	folderList_itemHeld: function (inSender, inEvent) {
		console.log ('BoxNet: folderList_itemHeld rowIndex=' + inEvent.rowIndex + ' selectMode=' + this.selectMode);
		if (this.selectMode) return; // already in select mode
		this._suppressNextTap = true;
		this.enterSelectMode ();
		this.toggleItemSelection (inEvent.rowIndex);
	},

	// @public methods... (multi-select delete)

	enterSelectMode: function () {
		console.log ('BoxNet: enterSelectMode');
		this.selectMode = true;

		this.$.grabBtn.hide ();
		this.$.addButton.hide ();
		this.$.uploadButton.hide ();
		this.$.shareButton.hide ();
		this.$.sortButton.hide ();
		this.$.cancelSelectButton.show ();
		this.$.downloadSelectedButton.show ();
		this.$.deleteButton.show ();

		this.$.folderList.addClass ('boxSelectMode');
		this.$.folderList.render ();
	},

	exitSelectMode: function () {
		console.log ('BoxNet: exitSelectMode');
		this.selectMode = false;
		this.$.folderList.removeClass ('boxSelectMode');
		this.selectedItems = {};

		this.$.cancelSelectButton.hide ();
		this.$.downloadSelectedButton.hide ();
		this.$.deleteButton.hide ();
		if (this.showGrabBtn) this.$.grabBtn.show ();
		this.$.addButton.show ();
		this.$.uploadButton.show ();
		this.$.sortButton.show ();
		// Matches refreshList()'s own rule for this button (hidden at the
		// "All Files" root, shown everywhere else).
		if (this.folderId == '0') this.$.shareButton.hide (); else this.$.shareButton.show ();

		this.$.folderList.render ();
	},

	toggleItemSelection: function (inRowIndex) {
		var isFolder = inRowIndex < this.countFolders;
		var itemInfo = isFolder
			? this.getSubFolderInfo (inRowIndex)
			: this.getFileInfo (inRowIndex - this.countFolders);
		if (!itemInfo) return;

		var key = (isFolder ? 'folder:' : 'file:') + itemInfo.id;
		console.log ('BoxNet: toggleItemSelection rowIndex=' + inRowIndex + ' key=' + key +
		             ' wasSelected=' + (key in this.selectedItems));
		if (key in this.selectedItems) {
			delete this.selectedItems[key];
		} else {
			this.selectedItems[key] = { type: isFolder ? 'folder' : 'file', id: itemInfo.id, name: itemInfo.name };
		}

		// Leaving the last item unchecked exits select mode entirely,
		// rather than leaving an empty toolbar with nothing to delete.
		var hasAny = false;
		for (var k in this.selectedItems) { hasAny = true; break; }

		if (hasAny) {
			this.$.folderList.renderRow (inRowIndex);
		} else {
			this.exitSelectMode ();
		}
	},

	doCancelSelect: function () {
		this.exitSelectMode ();
	},

	grabBtn_onTap: function () {
		BoxNet.Widgets.ColumnPane.grabberTapped (this);
	},

	// Download every checked file, one after another (see
	// DownloadManager.queueDownloads), into BoxNet.DOWNLOAD_PATH like every
	// other download — after asking, if any would replace a file already
	// there. Folders can't be
	// downloaded (only files), so they are skipped with a note.
	doDownloadSelected: function () {
		if (BoxNet.getApplication().isConnectionAvailable == null ||
		    BoxNet.getApplication().isConnectionAvailable == false) {
			this.$.msgBox.showMessage ({ message: BoxNet.localizedString('internet_Unavailable'),
			                             title: "No Internet Connection" });
			return;
		}

		var files = [], skippedFolders = 0;
		for (var key in this.selectedItems) {
			var item = this.selectedItems[key];
			if (item.type != 'file') {
				skippedFolders++;
				continue;
			}
			var info = this.getFileInfoById (item.id);
			if (!info) continue;
			files.push ({
				fileId:     info.id,
				fileName:   info.name,
				folderId:   info.parentId || this.folderId,
				folderName: (this.folderData && this.folderData.name) || info.parentName || 'All Files',
				fileSize:   info.size || null
			});
		}

		if (files.length === 0) {
			this.$.msgBox.showMessage ({ title: 'Download',
				message: 'Only files can be downloaded. Select one or more files, not folders.' });
			return;
		}

		console.log ('BoxNet: doDownloadSelected files=' + files.length + ' skippedFolders=' + skippedFolders);

		// Everything is saved into one folder: if any of these names are
		// already there, ask before replacing them.
		var names = [];
		for (var i = 0; i < files.length; i++) names.push (files[i].fileName);
		BoxNet.Tasks.getDownloadManager ().findExisting (names, enyo.bind (this, function (inExisting) {
			if (inExisting.length === 0) {
				this.queueSelectedDownloads (files, skippedFolders);
				return;
			}
			this._pendingDownload = { files: files, skippedFolders: skippedFolders };
			var dir = BoxNet.DOWNLOAD_PATH.replace (/\/$/, '');
			var message;
			if (inExisting.length == 1) {
				message = '"' + enyo.string.escapeHtml (inExisting[0]) + '" is already in ' + dir +
				          '. Replace it?';
			} else {
				var shown = inExisting.slice (0, 5);
				for (var j = 0; j < shown.length; j++) shown[j] = enyo.string.escapeHtml (shown[j]);
				message = inExisting.length + ' of these files are already in ' + dir + ': ' +
				          shown.join (', ') +
				          (inExisting.length > 5 ? ' and ' + (inExisting.length - 5) + ' more' : '') +
				          '. Replace them?';
			}
			this.$.replaceConfirmDlg.showConfirm ({
				title: inExisting.length == 1 ? 'Replace file?' : 'Replace files?',
				message: message,
				confirmCaption: 'Replace'
			});
		}));
	},

	replaceConfirmDlg_onConfirm: function () {
		var p = this._pendingDownload;
		this._pendingDownload = null;
		if (p) this.queueSelectedDownloads (p.files, p.skippedFolders);
	},

	// Cancel keeps the selection, so the user can untick the files they
	// don't want replaced and tap Download again.
	replaceConfirmDlg_onCancel: function () {
		this._pendingDownload = null;
	},

	queueSelectedDownloads: function (files, skippedFolders) {
		BoxNet.Tasks.getDownloadManager ().queueDownloads (files);
		this.exitSelectMode ();

		if (skippedFolders > 0) {
			this.$.msgBox.showMessage ({ title: 'Download',
				message: 'Downloading ' + files.length + (files.length == 1 ? ' file' : ' files') +
				         '. Folders can\'t be downloaded, so ' + skippedFolders +
				         (skippedFolders == 1 ? ' folder was' : ' folders were') + ' skipped.' });
		}
	},

	getFileInfoById: function (inFileId) {
		for (var i = 0; i < this.countFiles; i++) {
			var info = this.getFileInfo (i);
			if (info && info.id == inFileId) return info;
		}
		return null;
	},

	doDeleteSelected: function () {
		var items = [];
		for (var key in this.selectedItems) items.push (this.selectedItems[key]);
		if (items.length === 0) return;

		var message = items.length === 1
			? 'Delete "' + items[0].name + '"? This cannot be undone.'
			: 'Delete these ' + items.length + ' items? This cannot be undone.';

		this.$.deleteConfirmDlg.showConfirm ({
			title: 'Delete',
			message: message,
			confirmCaption: 'Delete'
		});
	},

	// Backing out of the confirm popup backs out of the whole delete flow
	// — leaving checkboxes ticked with no way to act on them would be a
	// dead end, not a real "cancel".
	deleteConfirmDlg_onCancel: function () {
		this.exitSelectMode ();
	},

	deleteConfirmDlg_onConfirm: function () {
		var items = [];
		for (var key in this.selectedItems) items.push (this.selectedItems[key]);
		if (items.length === 0) return;

		this._deleteQueue = items;
		this._deleteFailures = [];
		this.$.spinner.show ();
		this._deleteNext ();
	},

	_deleteNext: function () {
		if (this._deleteQueue.length === 0) {
			this.$.spinner.hide ();
			this.exitSelectMode ();
			this.refreshList ();

			if (this._deleteFailures.length > 0) {
				this.$.msgBox.showMessage ({
					title: 'Delete',
					message: this._deleteFailures.length + ' item(s) could not be deleted: ' +
					         this._deleteFailures.join (', ')
				});
			}
			return;
		}

		this._deleteCurrentItem = this._deleteQueue.shift ();
		var apiURL = BoxNet.Api.deleteFileUrl (BoxNet.Globals.authToken,
		                                       this._deleteCurrentItem.type, this._deleteCurrentItem.id);
		console.log ('BoxNet: _deleteNext calling DELETE ' + apiURL);
		// Direct app-side XHR DELETE gets rejected by Box with 403
		// cors_origin_not_whitelisted (confirmed via novacom) — routed
		// through the service's curl process instead, same fix as
		// curlShareSrvc/doShare above.
		this.$.curlDeleteSrvc.call ({ url: apiURL, authToken: BoxNet.Globals.authToken });
	},

	// Box's DELETE endpoints return 204 No Content (no JSON body) on
	// success — check the HTTP status directly rather than parsing.
	curlDeleteSuccess: function (inSender, inResp) {
		// First response is just the subscription ack — ignore, wait for
		// the real result (identified by having responseText/httpStatus).
		if (inResp && inResp.subscribed) return;

		var httpStatus = inResp && inResp.httpStatus;
		console.log ('BoxNet: curlDeleteSuccess for ' + this._deleteCurrentItem.type + ':' +
		             this._deleteCurrentItem.id + ' httpStatus=' + httpStatus +
		             ' responseText(first 300)=' + String(inResp && inResp.responseText).slice(0, 300));
		if (!(httpStatus >= 200 && httpStatus < 300)) {
			this._deleteFailures.push (this._deleteCurrentItem.name);
		}
		this._deleteCurrentItem = null;
		this._deleteNext ();
	},

	curlDeleteFailure: function (inSender, inResp) {
		console.log ('BoxNet: curlDeleteFailure for ' + this._deleteCurrentItem.type + ':' +
		             this._deleteCurrentItem.id + ' ' + enyo.json.stringify (inResp));
		this._deleteFailures.push (this._deleteCurrentItem.name);
		this._deleteCurrentItem = null;
		this._deleteNext ();
	},

    folderList_onSetupRow: function(inSender, inIndex) {

		if (!this.folderData)
			return false;
				
		var countItems = this.countFiles + this.countFolders;	
		
        if (inIndex >= 0 && inIndex < countItems) {		
        
        	if(inIndex == 0){
        	 this.$.folderListCell.applyStyle('padding-top','10px', 'height', '56px');
        	 this.$.folderListCell.addRemoveClass("selectedcell",inIndex ==this.selectedIndex);
        	}else{
			this.$.folderListCell.addRemoveClass("selectedcell",inIndex == this.selectedIndex);
			}

			// Multi-select delete checkbox — see folderList_itemHeld/toggleItemSelection.
			this.$.itemCheckbox.setShowing (this.selectMode);
			if (this.selectMode) {
				var rowIsFolder = inIndex < this.countFolders;
				var rowItemId = rowIsFolder
					? this.folderData.subFolders[inIndex].id
					: this.folderData.files[inIndex - this.countFolders].id;
				var rowKey = (rowIsFolder ? 'folder:' : 'file:') + rowItemId;
				this.$.itemCheckbox.setSrc (
					(rowKey in this.selectedItems) ? 'images/ic_checkbox_on.png' : 'images/ic_checkbox_off.png'
				);
			}

			if (inIndex < this.countFolders) {
				// show folder item
				/*
				var folderInfo
				if(inIndex<this.sorted_collab1_array.length){
					folderInfo = this.sorted_collab1_array[inIndex];
				}else{
					folderInfo = this.sorted_collab0_array[inIndex-this.sorted_collab1_array.length];
				}
				*/
				var folderInfo = this.folderData.subFolders[inIndex];
				
				this.$.itemName.setContent (folderInfo.name);
				this.$.updated.setContent ( 'Updated ' + BoxNet.Utils.formatDate(folderInfo.updated) );	
				this.$.sizeInfo.setContent (folderInfo.fileCount);
				this.$.detailIcon.setClassName("detail-icon");
				
				/*this.$.icon.setSrc (folderInfo.shared 
									? "images/ic_folder_collab.png"
									: "images/ic_folder_private.png");
				*/
				//Added to set the image based on colloborators value
				if(folderInfo.has_collaborators =='1'){
					this.$.icon.setSrc("images/ic_folder_collab.png");
				}else{
					this.$.icon.setSrc("images/ic_folder_private.png");
				}
								
			} else {
				// show file item
				var fileInfo = this.folderData.files [inIndex - this.countFolders];
				
				this.$.itemName.setContent (fileInfo.name);
				this.$.updated.setContent ( 'Updated ' + BoxNet.Utils.formatDate(fileInfo.updated) );
				
				
				//Code added by Rakesh to handle 4423 issue
				
				if(fileInfo.size >= 1024*1024*1024){
					this.$.sizeInfo.setContent (Math.ceil (fileInfo.size / (1024*1024*1024))+ ' GB');
				}else if(fileInfo.size>= 1024*1024){
					this.$.sizeInfo.setContent (Math.ceil (fileInfo.size / (1024*1024))+ ' MB');
				}else if(fileInfo.size>= 1024){
					this.$.sizeInfo.setContent (Math.ceil (fileInfo.size / 1024)+ ' KB');
				}else{
					this.$.sizeInfo.setContent (Math.ceil (fileInfo.size)+ ' B');
				}
				
				//Code commented by Rakesh to handle 4423 issue
				//this.$.sizeInfo.setContent (Math.ceil (fileInfo.size / 1024)+ ' KB');
				
				this.$.detailIcon.setClassName("detail-icon-file");
				var filePathInfo = BoxNet.Utils.splitFilePath (fileInfo.name);
				if ('fileExtension' in filePathInfo)
					this.$.icon.setSrc ( BoxNet.Utils.getFileTypeSmallIconUrl 												(filePathInfo.fileExtension) );
				else
					this.$.icon.setSrc ( 'images/small-icons/generic.png' );
			}
        
			return true;
        }
		
		return false;
    },
    
    //Begin    
    uploadFileList_onSetupRow: function(inSender, inIndex) {
		var countItems = this.arrayOfUploadFilesObj.length;	
		for(var i=0;i<countItems;i++){
			//console.log("uploadFileList_onSetupRow" +this.arrayOfUploadFilesObj[i].fileName);
		}
		
        if (inIndex >= 0 && inIndex < countItems) {
        	//console.log("in loop" +this.arrayOfUploadFilesObj[inIndex]);
        	var filePathInfo = BoxNet.Utils.splitFilePath (this.arrayOfUploadFilesObj									[inIndex].localFilePath);
				if ('fileExtension' in filePathInfo)
					this.$.iconForUploadFile.setSrc ( BoxNet.Utils.getFileTypeSmallIconUrl 										(filePathInfo.fileExtension) );
				else
					this.$.iconForUploadFile.setSrc ( 'images/small-icons/generic.png' );
        	//this.$.iconForUploadFile.setSrc ( BoxNet.Utils.getFileTypeSmallIconUrl 									(this.arrayOfUploadFilesObj											[inIndex].ext) );
        	this.$.slecetedFileName.setContent (this.arrayOfUploadFilesObj[inIndex].fileName);
        	this.$.userSelectedName.setValue (this.arrayOfUploadFilesObj[inIndex].fileName);
        	this.$.uploadAsLabel.setContent ("Upload As:");
        	return true;
        }
        return false;
    },
    
    uploadFileListConflict_onSetupRow: function(inSender, inIndex) {
		var countItems = this.uploadFileNamesAlreadyExistsArray.length;	
        if (inIndex >= 0 && inIndex < countItems) {
        //console.log("local filePath" +this.uploadFileNamesAlreadyExistsArray[inIndex].localFilePath);
        var filePathInfo = BoxNet.Utils.splitFilePath (this.uploadFileNamesAlreadyExistsArray						[inIndex].localFilePath);
				if ('fileExtension' in filePathInfo)
					this.$.iconForUploadFileConflict.setSrc ( BoxNet.Utils.getFileTypeSmallIconUrl 								(filePathInfo.fileExtension) );
				else
					this.$.iconForUploadFile.setSrc ( 'images/small-icons/generic.png' );

        //this.$.iconForUploadFileConflict.setSrc ( BoxNet.Utils.getFileTypeSmallIconUrl 																			(this.uploadFileNamesAlreadyExistsArray																	[inIndex].ext) );
        	this.$.slecetedFileNameConflict.setContent (this.uploadFileNamesAlreadyExistsArray							[inIndex].fileName);
        	return true;
        }
        return false;
    },
    
    uploadFileListError_onSetupRow: function(inSender, inIndex) {
		var countItems = this.arrayOfUploadFailedFilesObj.length;	
        if (inIndex >= 0 && inIndex < countItems) {
         var filePathInfo = BoxNet.Utils.splitFilePath (this.arrayOfUploadFailedFilesObj								[inIndex].localFilePath);
				if ('fileExtension' in filePathInfo)
					this.$.iconForUploadFileError.setSrc ( BoxNet.Utils.getFileTypeSmallIconUrl 								(filePathInfo.fileExtension) );
				else
					this.$.iconForUploadFile.setSrc ( 'images/small-icons/generic.png' );
        			//this.$.iconForUploadFileError.setSrc ( BoxNet.Utils.getFileTypeSmallIconUrl 																		(this.arrayOfUploadFailedFilesObj							[inIndex].ext) );
        			this.$.slecetedFileNameError.setContent (this.arrayOfUploadFailedFilesObj									[inIndex].fileName);
        		return true;
        }
        return false;
    },  
    
    filePicker_handleResult: function (inSender, inResult) {
		// close the file picker first
		inSender.close ();
		// check if no file was choosen
		if (inResult.length == 0)
			return;
			
		//Flushing already exisitng array elements
		if(this.arrayOfUploadFilesObj.length > 0){
			//console.log("flushing uploadFileArray");
		  this.arrayOfUploadFilesObj.length = 0; 
		}
		
		if(this.uploadFileNamesAlreadyExistsArray.length > 0){
			//console.log("flushing uploadFileNamesAlreadyExistsArray");
		  this.uploadFileNamesAlreadyExistsArray.length = 0; 
		}
		
		if(this.arrayOfUploadFailedFilesObj.length > 0){
			//console.log("flushing uploadFileNamesAlreadyExistsArray");
		  this.arrayOfUploadFailedFilesObj.length = 0; 
		}	

			
		for(var i = 0; i<inResult.length;i++){
		this.filePath = inResult[i].fullPath;
		
		var PATH_SEPARATOR = '/';
		var EXTENSION_SEPARATOR = '.';
		// search for the last path separator from the file path
		// e.g. /media/internal/downloads/boxnet/test.txt; / before test.txt
		var indexForFP = this.filePath.lastIndexOf (PATH_SEPARATOR);
		
				
		// extract the file name
		var filePickerSelectedFileName;
		var filePickerSelectedFileTitle;
		var filePickerSelectedFileExt;
		
		filePickerSelectedFileName = indexForFP > 0 ? this.filePath.substr(indexForFP + 1) : 													this.filePath;
		
		var index = filePickerSelectedFileName.lastIndexOf (EXTENSION_SEPARATOR);
		
		if (index > 0) {
			filePickerSelectedFileTitle = filePickerSelectedFileName.substr (0, index);
			filePickerSelectedFileExt = filePickerSelectedFileName.substr (index + 1);
		} else {
			filePickerSelectedFileTitle = filePickerSelectedFileName;
			filePickerSelectedFileExt = null;
		}

		var obj = {localFilePath:inResult[i].fullPath, replace:'false', 													   isParentId:true, parentID:this.getFolderInfo().id, isFileId:false, 									   filedId:"noFile", isNewVersion:false, fileName:filePickerSelectedFileName, 							   ext:filePickerSelectedFileExt};
		this.arrayOfUploadFilesObj.push (obj);
		}
		for(var i=0;i<this.arrayOfUploadFilesObj.length;i++){
		console.log("arrayOfUploadFilesObj=>" +this.arrayOfUploadFilesObj[i].fileName);
		}
		
		this.$.fileUploadPopup.openAtCenter ();
		if(this.folderId == '0'){
			this.parentFolderName = "Upload to 'All Files'";
		}else{
			this.parentFolderName = "Upload to '"+this.folderData.name +"'";
		}
		
		this.$.headerForFileUploadList.setContent(this.parentFolderName);
		
		//rendering the repeater to reflect the array of filenames
		this.$.uploadFileList.render();
	},

		
	uploadPopUpBtn_Tapped: function(){
		var countFileNamesArray = this.arrayOfUploadFilesObj.length;
		
	   	for(var k=0;k<countFileNamesArray;k++){
	    	for(var l=0; l<this.countFolders;l++){
	    		var folderInfo = this.folderData.subFolders[l];
	    		//console.log("folderInfo:" +folderInfo.name);
	    		if(this.arrayOfUploadFilesObj[k].fileName == folderInfo.name){
	    			//console.log("File name exists from folders");
	    			this.uploadFileNamesAlreadyExistsArray.push(this.arrayOfUploadFilesObj[k]);
	    			break;
	    		}else{
	    			continue;
	    		}
	    	}
	    }
	    
	    for(var i=0;i<countFileNamesArray;i++){
	    	for(var j=0; j<this.countFiles;j++){
	    		var fileInfo = this.folderData.files [j];
	    		//console.log("fileInfo:" +fileInfo.name);
	    		if(this.arrayOfUploadFilesObj[i].fileName == fileInfo.name){
	    			this.uploadFileNamesAlreadyExistsArray.push(this.arrayOfUploadFilesObj[i]);
	    			//console.log("File name exists from files");
	    			continue;
	    		}else{
	    			continue;
	    		}
	    	}
		}
		
		if(this.uploadFileNamesAlreadyExistsArray.length == 0){
		
			for(var i = 0; i<this.arrayOfUploadFilesObj.length; i++){
				this.$.uploadFileList.controlsToRow(i);
			}
			this.$.fileUploadPopup.close ();
			
			if(BoxNet.getApplication().isConnectionAvailable == null || BoxNet.getApplication							().isConnectionAvailable == false){
				this.$.msgBox.showMessage ( { message:BoxNet.localizedString('internet_Unavailable'), 												 title:"No Internet Connection" } );
			}else{
		
			var uploadManager = BoxNet.Tasks.getUploadManager ();
			// listen for download events
			uploadManager.onUploadComplete = "uploadFile_onUploadComplete";
			uploadManager.setEventTarget (this);
			uploadManager.setUploadFileArrayObj(this.arrayOfUploadFilesObj);
			uploadManager.initialiseUpload();
			}
		}else{
			this.$.fileUploadPopupConflict.openAtCenter ();
			
			if(this.folderId == '0'){
				this.parentFolderName = "Upload to 'All Files'";
			}else{
				this.parentFolderName = "Upload to '"+this.folderData.name +"'";
			}
		
			this.$.headerForFileUploadListConflict.setContent(this.parentFolderName);
			//console.log("uploadFileNamesAlreadyExistsArray:" +this.uploadFileNamesAlreadyExistsArray);
			this.$.uploadFileListConflict.render();
		}
	},
	
	
	uploadAsCopyBtn_Tapped: function(){
		//console.log("uploadAsCopyBtn_Tapped");
		for(var i = 0; i<this.uploadFileNamesAlreadyExistsArray.length; i++){
			for(var j=0;j<this.arrayOfUploadFilesObj.length;j++){
				if(this.uploadFileNamesAlreadyExistsArray[i].fileName==this.arrayOfUploadFilesObj						[j].fileName){
					this.arrayOfUploadFilesObj[j].replace = false;
					//console.log("replace:" +this.arrayOfUploadFilesObj[j].replace);
					continue;
				}else{
					continue;
				}
			}
		}
		
		for(var k=0;k<this.arrayOfUploadFilesObj.length;k++){
		//console.log("replace:" +this.arrayOfUploadFilesObj[k].replace);
		}

		this.$.fileUploadPopupConflict.close ();
		this.$.fileUploadPopup.close ();
		if(BoxNet.getApplication().isConnectionAvailable == null || BoxNet.getApplication							().isConnectionAvailable == false){
				this.$.msgBox.showMessage ( { message:BoxNet.localizedString('internet_Unavailable'), 												 title:"No Internet Connection" } );
		}else{
			var uploadManager = BoxNet.Tasks.getUploadManager ();
			// listen for download events
			uploadManager.onUploadComplete = "uploadFile_onUploadComplete";
			uploadManager.setEventTarget (this);
			uploadManager.setUploadFileArrayObj(this.arrayOfUploadFilesObj);
			uploadManager.initialiseUpload();
		}
	},
	
	overWriteBtn_Tapped: function(){
		//console.log("overWriteBtn_Tapped");
		for(var i = 0; i<this.uploadFileNamesAlreadyExistsArray.length; i++){
			for(var j=0;j<this.arrayOfUploadFilesObj.length;j++){
				if(this.uploadFileNamesAlreadyExistsArray[i].fileName==this.arrayOfUploadFilesObj							[j].fileName){
					this.arrayOfUploadFilesObj[j].replace = true;
					//console.log("replace:" +this.arrayOfUploadFilesObj[j].replace);
					continue;
				}else{
					//console.log("no match found");
					continue;
				}
			}
		}
		
		
		for(var k=0;k<this.arrayOfUploadFilesObj.length;k++){
		//console.log("replace:" +this.arrayOfUploadFilesObj[k].replace);
		}
		this.$.fileUploadPopupConflict.close ();
		this.$.fileUploadPopup.close ();
		if(BoxNet.getApplication().isConnectionAvailable == null || BoxNet.getApplication							().isConnectionAvailable == false){
				this.$.msgBox.showMessage ( { message:BoxNet.localizedString('internet_Unavailable'), 												 title:"No Internet Connection" } );
		}else{
			var uploadManager = BoxNet.Tasks.getUploadManager ();
			// listen for download events
			uploadManager.onUploadComplete = "uploadFile_onUploadComplete";
			uploadManager.setEventTarget (this);
			uploadManager.setUploadFileArrayObj(this.arrayOfUploadFilesObj);
			uploadManager.initialiseUpload();
		}
	},
	
	tryAgainBtn_Tapped: function(){
		//console.log("tryAgainBtn_Tapped");
		this.$.fileUploadPopupError.close ();
		if(BoxNet.getApplication().isConnectionAvailable == null || BoxNet.getApplication							().isConnectionAvailable == false){
				this.$.msgBox.showMessage ( { message:BoxNet.localizedString('internet_Unavailable'), 												 title:"No Internet Connection" } );
		}else{
			var uploadManager = BoxNet.Tasks.getUploadManager ();
			// listen for download events
			uploadManager.onUploadComplete = "uploadFile_onUploadComplete";
			uploadManager.setEventTarget (this);
			uploadManager.setUploadFileArrayObj(this.arrayOfUploadFailedFilesObj);
			uploadManager.initialiseUpload();
		}
	},
	
	cancelBtn_Tapped: function () {
		this.$.fileUploadPopup.close ();
	},

	errorCancelBtn_Tapped: function(){
		//console.log("tryAgainBtn_Tapped");
		this.$.fileUploadPopupError.close ();
		
	},
	
	conflictCancelBtn_Tapped: function () {
		//console.log("conflictCancelBtn_Tapped");
		if(this.uploadFileNamesAlreadyExistsArray.length>0){
			this.uploadFileNamesAlreadyExistsArray.length = 0;
		}
		this.$.fileUploadPopupConflict.close ();
		this.$.fileUploadPopup.close ();
	},
	
	cancelButton_Tapped: function () {
		this.$.uploadPopup.close ();
	},

	uploadFile_onUploadComplete: function (inSender,failedArray) {
		//console.log("uploadFile_onUploadComplete");
		if(failedArray.length>0){
			//console.log("uploadFile_onUploadComplete" +failedArray);
			for(var i=0; i<failedArray.length;i++)
				this.arrayOfUploadFailedFilesObj.push(failedArray[i]);
		
				this.$.fileUploadPopupError.openAtCenter ();
				
				if(this.folderId == '0'){
				this.parentFolderName = "Upload to 'All Files'";
				}else{
				this.parentFolderName = "Upload to '"+this.folderData.name +"'";
				}
		
				this.$.headerForFileUploadListError.setContent(this.parentFolderName);
				//rendering the repeater to reflect the array of filenames
				this.$.uploadFileListError.render();
		}else{
			//console.log("All Files downloaded successfully");
			this.refreshList ();
		}
	},
	
	//End

    
    doAdd: function (inSender) {
		/*
		var offset = inSender.getOffset();		
		offset.top-= 100;
		offset.left-= 20;
		this.$.addPopupMenu.openNear ( offset);	
		*/
		var offset = inSender.getOffset();
		//offset.top = -53;
		//offset.left = -40;
		
		//Code added to handle issue 4430
		//Uncomment if
		offset.top = -97;
		offset.left = -40;
		this.$.addPopupMenu.openAtControl(inSender,offset);
		
	},
			
	doUpload: function (inSender) {
		/*
		var offset = inSender.getOffset();
		offset.top-= 100;
		offset.left-= 20;
		this.$.uploadPopupMenu.openNear ( offset);	
		*/
		var offset = inSender.getOffset();
		offset.top = -53;
		offset.left = -50;
		
		this.$.uploadPopupMenu.openAtControl(inSender,offset);
		
	},

	doSort: function (inSender) {
		// Above the button, like the Upload menu (header + two items).
		this.$.sortPopupMenu.openAtControl (inSender, { top: -122, left: -60 });
		// The menu's items only exist once it has opened (lazy popup).
		var order = BoxNet.FolderSort.get ();
		this.$.sortByNameItem.setChecked (order === 'name');
		this.$.sortByModifiedItem.setChecked (order === 'modified');
	},

	sortMenuItemClick: function (inSender) {
		this.$.sortPopupMenu.close ();
		if (inSender.value !== BoxNet.FolderSort.get ())
			BoxNet.FolderSort.set (inSender.value);
	},

	// Orders folderData by the saved sort order: folders, then files.
	sortItems: function () {
		if (!this.folderData) return;
		var cmp = BoxNet.FolderSort.compare (BoxNet.FolderSort.get ());
		this.folderData.subFolders.sort (cmp);
		this.folderData.files.sort (cmp);
	},

	// Re-sorts a loaded list in place (sort order changed), keeping the
	// highlighted row (the item whose pane is open to the right) on its item.
	applySortOrder: function () {
		if (!this.folderData) return;
		var sel = this.getSelectedItemInfo ();
		this.sortItems ();
		if (sel && sel.info) {
			var arr = sel.isFolder ? this.folderData.subFolders : this.folderData.files;
			for (var i = 0; i < arr.length; i++) {
				if (arr[i] === sel.info) {
					this.selectedIndex = sel.isFolder ? i : this.countFolders + i;
					break;
				}
			}
		}
		this.$.folderList.render ();
	},
	
	doShare: function() {
		if(BoxNet.getApplication().isConnectionAvailable == null || BoxNet.getApplication							().isConnectionAvailable == false){
		this.$.msgBox.showMessage ( { message:BoxNet.localizedString('internet_Unavailable'), title:"No 										Internet Connection" } );
		}else if (this.folderData) {
			// Box v2: set shared link via PUT. Routed through the service's curl
			// process, not app-side XHR — Box rejects this device's direct XHR
			// PUT with a 403 cors_origin_not_whitelisted error (see
			// CurlPutCommandAssistant / file_preview.js's shareFile for the
			// same fix on the file side).
			// folderData.parentId/.parentName are this folder's PARENT (see
			// parseGetAccountTreeResponse) — the folder actually being viewed,
			// and the one to share, is folderData.id/.name.
			var apiURL = BoxNet.Api.publicShareUrl(BoxNet.Globals.authToken, 'folder', this.folderData.id);
			this._curlShareRequest = this.$.curlShareSrvc.call ({
				url: apiURL,
				body: enyo.json.stringify ({ shared_link: { access: 'open' } }),
				authToken: BoxNet.Globals.authToken
			});
		}
	},

	curlShareSuccess: function (inSender, inResp) {
		// First response is just the subscription ack — ignore, wait for the
		// real result (identified by having responseText/error).
		if (inResp && inResp.subscribed) return;

		this._stopCurlShareRequest ();

		var response = BoxNet.Api.parseCurlShareResponse (inResp && inResp.responseText, inResp && inResp.httpStatus);

		if (response.status == 'share_ok' && response.publicName) {
			this.shareUrl = response.publicName;
			// Copy first, so the system "copied to clipboard" notification
			// fires immediately, then open the popup — it no longer has any
			// dynamic content to set on its children, just static
			// Email/Close buttons, so there's no lazy-child-creation
			// ordering concern here (cliff #7) left to work around.
			BoxNet.Utils.copyToClipboard (this.shareUrl);
			this.$.shareLinkPopup.openAtCenter ();
		} else if (response.status == 'share_ok') {
			this.$.msgBox.showMessage ( { message: 'Box did not return a shared link for this folder.', title: "Error" } );
		} else {
			var msg = response.message || BoxNet.localizedString(response.status) ||
				('Could not share this folder (' + response.status + ').');
			this.$.msgBox.showMessage ( { message: msg, title: "Error" } );
		}

		this.shareItemInfo = undefined;
	},

	curlShareFailure: function (inSender, inResp) {
		this._stopCurlShareRequest ();
		this.$.msgBox.showMessage ( { message: 'Could not reach Box to share this folder.', title: "Error" } );
		this.shareItemInfo = undefined;
	},

	_stopCurlShareRequest: function () {
		if (this._curlShareRequest) {
			this._curlShareRequest.destroy ();
			this._curlShareRequest = null;
		}
	},

	// @share link popup handlers...

	shareLinkEmail_Tapped: function () {
		this.$.shareLinkPopup.close ();
		BoxNet.getApplication().emailShareLink (this.folderData.name, this.shareUrl, 'folder');
	},

	shareLinkClose_Tapped: function () {
		this.$.shareLinkPopup.close ();
	},
		
	// create folder 
	addMenuItemTapped: function (inSender) {
		this.$.addPopupMenu.close ();
		
		switch (inSender.index) {
		case 'folder': 
			this.$.createFolderDlg.openAtCenter ();
			break;
			
		case 'video':
			this.$.msgBox.showMessage ( { message: 'Camera App is not available' } );
			break;
			
		case 'audio':
			this.$.msgBox.showMessage ( {message: 'Audio App is not available'  } );
			break;
			
		case 'photo':
			this.$.msgBox.showMessage ( { message: 'Camera App is not available' } );
			break;
			
		default:
			return;
		}		
	},
	
	uploadMenuItemClick: function (inSender) {
		this.$.uploadPopupMenu.close ();
		
		//Commented by Rakesh
		
		//Todo:Uncomment below snippet If multiple upload is allowed
		
		//this.$.filePicker.setAllowMultiSelect(true);
		
		//Todo:Comment below snippet If multiple upload is allowed
		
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
	
	createFolderDlg_onOk: function (inSender, inFolderName, inShareFlag) {
		this.createNewFolder (inFolderName, inShareFlag);
	},
	
	uploadFileDlg_onUploadComplete: function (inSender) {
		this.refreshList ();
	},
			
	// REST Api callbacks...
	countAllFilesInFolder: function (inFolder) {
		var count = inFolder.files.length;
		for (var i in inFolder.subFolders) {
			count+= this.countAllFilesInFolder (inFolder.subFolders[i]);
		}		
		inFolder.countAllFiles = count;
		return count;
	},
	
	getAccountTree_CallBack: function (xhr) {
		if (this.getComponents().length == 0)
			return;
			
		try {
		if (this.$.spinner)
			this.$.spinner.hide ();
		
		// save response data in our instance variable
	    var response = BoxNet.Api.parseGetAccountTreeResponse (xhr.responseXML);
	    //alert("response:" +enyo.json.stringify(response));
	   				
		if (response.status == 'listing_ok') {
			this.folderData = response.folder;

			// Box's /folders/{id}/items response never includes the
			// requested folder's own id/name (only its child entries), so
			// the parser always defaults these to root's — override with
			// what we already know client-side. folderId is always
			// correct (it's literally what was requested); folderName is
			// only set when navigating from a tapped subfolder entry
			// (undefined for the initial root pane, whose "All Files"
			// default is already correct).
			this.folderData.id = this.folderId;
			if (this.folderName) this.folderData.name = this.folderName;

			// Same for the entries' parentName: it names the Downloads
			// folder a file is saved in (download_manager.js
			// addDownloadToFolder), which otherwise was always "All Files_…".
			var items = this.folderData.files.concat (this.folderData.subFolders);
			for (var p = 0; p < items.length; p++) {
				items[p].parentId = this.folderData.id;
				items[p].parentName = this.folderData.name;
			}

			this.countFiles = this.folderData.files.length;
			this.countFolders = this.folderData.subFolders.length;
			//this.countAllFilesInFolder (this.folderData);
			
			this.sortItems ();
		}
		
		if (this.countFiles + this.countFolders == 0)
			this.$.noFilesLabel.show ();
		else
			this.$.noFilesLabel.hide ();
		
		// update the UI
		this.$.folderList.render ();
		this.$.folderList.resized ();
		
		BoxNet.fireEvent (this, this.onUpdate);		

		}
		catch (e) {
			alert(e);
		}
	},
	
	creatFolder_CallBack: function (xhr) {
		var response = BoxNet.Api.parseCreateFolderResponse (xhr.responseXML);
		
		if (response.status == 'create_ok'){
			this.refreshList ();
		}else{
			this.$.msgBox.showMessage ( { message: BoxNet.localizedString(response.status),title: "Error" } );
		}
	},

	//* Service callbacks
	mailOpenSuccess: function (inSender, inResp) {
		console.log ('mail open success');
	},
	
	mailOpenFailure: function (inSender, inResp) {
		this.$.msgBox.showMessage ( { message: BoxNet.localizedString('email_app_failure'),title: "Error" } );
		console.log ('mail open failure ' + enyo.json.stringify(inResp) );
	}	
});
