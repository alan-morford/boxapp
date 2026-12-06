// FolderListContainer / File browser
enyo.kind ({
	name: "BoxNet.Widgets.FileBrowser",
	className : "folderListContainer",
	kind: enyo.HFlexBox,
	
	components: [
		// Static columns, like Preware 2 (see column_pane.js): All Files,
		// then each opened folder, then the file preview — as many as fit
		// side by side, or one at a time on a phone.
		{ name: "slidingPane", kind: "BoxNet.Widgets.ColumnPane", flex:1, onCloseAfter: 'columns_onCloseAfter',
		  components: [

			 // Root folder pane that loads folder contents for rootFolderId...
			{ name: "pane_0", index:0, layoutKind:"HFlexLayout", isFolderPane:true,
			  className:"folderListPane",
			  components: [
				{
				name:				"folderList_0", 
				kind:				"BoxNet.Widgets.FolderList", index:0, flex:1,
				onSelectFolder:		'folderList_onSelectFolder',
				onSelectFile:		'folderList_onSelectFile',
				onUpdate:			'folderList_onUpdate',
				//Added by Rakesh
				//To handle issue of hiding grab button for all files folder pane
				showGrabBtn:         false
				}
			]},
			
			
			// Placeholder right of All Files until something is opened
			// (wide screens only). Was a "tour" WebView of a dead page.
			{ name: "tourPane", layoutKind:"HFlexLayout", columnOptional: true,
			  components:[{ kind:"BoxNet.Widgets.EmptyPane", flex:1 }]
			}

		]},
		
		{ name: 'dlgBox', kind: BoxNet.Widgets.MsgBoxDialog },
		
		// File picker... 
		{ name:'filePicker', kind: "FilePicker", allowMultiSelect:false, 
		  onPickFile: "filePicker_handleResult" 
		}
	],
	
	// constants
	statics: {
		kMIN_FOLDER_PANE_SIZE:		320,
		kMIN_FILE_PREV_PANE_SIZE:	400
	},
	
	published: {
		// Event delegate.
		eventTarget: null,
		
		// Info object for the contents to display in the root/first pane.
		// in the file browser. 
		rootFolderInfo: { id: '0', name: $L('All Files') },
	},
	
	events: {
		// Event fired when the file path in the folder browser changes.
		onPathChange: '',
		onFileUploadComplete: ''
	},
	
	uploadNewVersionCompleted: function(inSender, inFileIno){
		var folderPane = this.getFolderPaneById (inFileIno.parentId);
		folderPane.folderList.render();
	},

	// The file preview pane is now showing a file that no longer exists —
	// pop back to its parent folder pane (same pattern as navigateToFolder)
	// and re-fetch that folder's contents so the deleted file is gone.
	fileDeleted: function(inSender, inFileInfo){
		var folderPane = this.getFolderPaneById (inFileInfo.parentId);
		if (!folderPane) return;

		this.removePanesAt (folderPane.index + 1);
		if (folderPane.index == 0) this.addTourViewPane ();
		this.$.slidingPane.layoutColumns ();
		folderPane.folderList.setSelectedIndex (-1);
		folderPane.folderList.refreshList ();
		this.updatePath ();
	},

	// Back one pane (the back gesture, or a grabber on a phone).
	// Returns true if there was a pane to close.
	goBack: function () {
		if (this.countPanes <= 1)
			return false;
		this.closePanesAfter (this.countPanes - 2);
		return true;
	},

	// Close every pane after the one at inIndex, which becomes the active one.
	closePanesAfter: function (inIndex) {
		if (inIndex < 0 || inIndex >= this.countPanes - 1)
			return;
		var pane = this.getPane (inIndex);
		this.removePanesAt (inIndex + 1);
		if (this.countPanes == 1) this.addTourViewPane ();
		this.$.slidingPane.layoutColumns ();
		if (pane && pane.folderList)
			pane.folderList.setSelectedIndex (-1);
		this.updatePath ();
	},

	// a pane's grabber was tapped (see ColumnPane.grabberTappedIn)
	columns_onCloseAfter: function (inSender, inIndex) {
		this.closePanesAfter (inIndex);
	},
	
	constructor: function () {
		this.inherited (arguments);
		
		this.filePreviewPane = null;
		
		// current path in the file browser...
		this.path = null;
		
		// array of folder Ids for current path in the file browser...
		this.folderPathIds = [];
		
		// filename of the current selected file if any...
		this.fileName = null;
		
		// id of the file currently selected (if any) in the file browser...
		this.fileId = null;
	},
	
	create: function () {
		this.inherited (arguments);
		
		
		// init vars...
		this.countPanes = 1;
		this.countFolderPanes = 1;
		
		// set folder list for the root pane
		var rootFolderList = this.$.folderList_0;
		this.$.pane_0.folderList = rootFolderList;
				
		// Update the root folder...
		rootFolderList.setFolderId (this.rootFolderInfo.id);
		rootFolderList.setEventTarget (this);
	},
	
	
	

	// @public methods
	
	// Returns the current path in the file browser...
	getPath: function () {
		return this.path;
	},
	
	// Returns an array of folder ids for current path in the file browser...
	getFolderPathIds: function () {
		return this.folderPathIds;
	},
	
	// Returns the id of the currently selected file..
	getFileId: function () {
		return this.fileId;
	},	
	
	// Returns the name of the currently selected file..
	getFileName: function () {
		return this.fileName;
	},
	
	// The file preview is always the last (active) pane, so it is already
	// on screen whenever it exists.
	navigateToFilePreview: function () {
		this.$.slidingPane.layoutColumns ();
	},

	// Navigates to the folder pane for specified folder id.
	navigateToFolder: function (inFolderId) {
		var folderPane = this.getFolderPaneById (inFolderId);
		if (folderPane) {

			//Added to handle breadcrumb flaw
			this.removePanesAt (folderPane.index+1);

			if (inFolderId == 0){
				this.addTourViewPane();
			}
			folderPane.folderList.setSelectedIndex(-1);
			this.$.slidingPane.layoutColumns ();

			this.updatePath();
		}

	},

	// Refreshes this view and all sub views
	refreshView: function () {	
		// clear the path vars...
		this.fileName = null;
		this.fileId = null;
		this.path = null;
		this.folderPathIds = [];
		
		//Commented by Rakesh
		//For the issue 4317
		//this.updatePath ();
		
		//Added to handle issue 4317
		BoxNet.fireEvent (this, this.onPathChange, this.path)
		
		// Remove all panes except the root pane and refresh the root pane
		this.removePanesAt (1);
		this.$.folderList_0.refreshList ();

		this.addTourViewPane();
		this.$.slidingPane.layoutColumns ();
	},

	// Back gesture: close the active pane, if there is one besides All Files.
	handleBackGesture: function () {
		return this.goBack ();
	},
	
	// @protected methods
	
	// Returns the folder pane with specified folder id...
	getFolderPaneById: function (inFolderId) {
		for (var i=0; i < this.countPanes; i++) {
			var pane = this.getPane(i); 
			
			if (pane.isFolderPane && pane.folderList.getFolderInfo().id == inFolderId)
				return pane;
		}
		
		return null;
	},
		
	// Updates the path and folder path Ids...
	updatePath: function () {
		try {
		// clear it..
		this.path = null;
		this.folderPathIds = [];
			
		for (var i=0; i < this.countPanes; i++) {
			var pane = this.getPane(i); 
			if (!pane.isFolderPane == true)
				continue;
		
			// append folder name to path and push id...
			var folderInfo = pane.folderList.getFolderInfo ();
		  if (folderInfo == null)
			return;
			
			// is it a root folder?
			if (i == 0) {
				this.path = this.rootFolderInfo.name;
			} else {
				this.path+= folderInfo.name;
			}
			this.folderPathIds.push (folderInfo.id);

			// append a conventional path separator \
			this.path += '\\';
		}
		
		// remove the last \ path separator
	  	 if (this.path)
	      	this.path = this.path.substr (0, this.path.length - 1);
		
		BoxNet.fireEvent (this, this.onPathChange, this.path);		
		
		} catch (e) {
			alert (e);
		}
	},
	
	getPane: function (inIndex) {
		return this.$['pane_' + inIndex];
	},

	// Removes all panes from specified index...
	removePanesAt: function (index) {
		for (var i=index; i < this.countPanes; i++) {
			var pane = this.getPane(i);
			pane.destroy ();
		}
		//Added to handle breadcrumb flaw
		this.fileName = null;
		this.fileId = null;
		
	   	this.countPanes = index;
	},
	
	// creates and adds a new pane inside the sliding pane...
	createPane: function (paneConfig) {
		// apply additional attributes here...
		paneConfig.name = 'pane_' + this.countPanes;
		paneConfig.index = this.countPanes;

	    // create a new pane from config inside the column pane...
		var pane = this.$.slidingPane.createComponent ( paneConfig, { owner:this } );
		this.filePreviewPane = pane;		
		pane.render();				
				
		// if its a folde pane?
		if (paneConfig.isFolderPane) {
			// sink events from the newly added folder pane...
			pane.folderList = this.$['folderList_' + this.countPanes];
			pane.folderList.setEventTarget (this);
			
			pane.folderList.setFolderId (paneConfig.folderId);
			pane.folderList.setFolderName (paneConfig.folderName);
		} 
		else if (paneConfig.isFilePreviewPane) 
		{
		
			pane.filePreview = this.$['filePreview']; 
			pane.filePreview.setEventTarget (this);
			
			// set file object to the file preview pane...
			pane.filePreview.setFileInfo (paneConfig.fileInfo)			
		}		
						
		this.countPanes++;

		// the new pane is the active one: show it, with as many of the
		// panes before it as fit beside it.
		this.$.slidingPane.layoutColumns ();
	},
	
	// adds a folder preview pane in the sliding pane...
	addFolderPane: function (folderId, folderName) {
		var folderPaneConfig = {
		  // params to createPane..
			isFolderPane:	true,
			folderId:		folderId,
			folderName:		folderName,
			// pane config...
		    layoutKind:		"HFlexLayout",
			className:		"folderListPane",
			components: [{
				kind:			"BoxNet.Widgets.FolderList", 
				name:			'folderList_' + this.countPanes, 
				index:			this.countPanes, 
				flex:			1, 
				onSelectFolder: 'folderList_onSelectFolder',
				onSelectFile:	'folderList_onSelectFile',
				onUpdate:		'folderList_onUpdate'
			}]
		};

		// create it...
		this.createPane (folderPaneConfig);
	},
	
	// adds a file preview pane in the sliding pane...
	addFilePreviewPane: function (fileInfo) {
		var filePrevPaneConfig = {
			// params to createPane..
			isFilePreviewPane:	true,
			fileInfo:			fileInfo,
			// pane config...
			layoutKind:		"HFlexLayout", 
			className:		"filePreviewPane",
			columnMinWidth:	BoxNet.Widgets.FileBrowser.kMIN_FILE_PREV_PANE_SIZE,
			components:[
				{ 
				kind:		"BoxNet.Widgets.FileView",
				onUploadCompletion: "uploadNewVersionCompleted",
				onDeleteComplete: "fileDeleted",
				name:		"filePreview",
				index:		this.countPanes,
				flex:		1
				}
			]
		};		
		
		// create it...
		
		this.createPane (filePrevPaneConfig);
	},
	
	// Adds the placeholder pane right of All Files (once).
	addTourViewPane: function () {
		if (this.$.tourPane)
			return;
		var pane = this.$.slidingPane.createComponent ({
			name: "tourPane", layoutKind:"HFlexLayout", columnOptional: true,
			components:[{ kind:"BoxNet.Widgets.EmptyPane", flex:1 }]
		}, { owner:this } );
		pane.render();
	},
	
	////////////////////////////////////////////////////////////////////////////////////
	// event handlers
	
	// FolderList events...
	folderList_onSelectFolder: function (inSender, inFolderIndex) {
		if(BoxNet.getApplication().isConnectionAvailable == null || BoxNet.getApplication							().isConnectionAvailable == false){
		this.$.dlgBox.showMessage ( { message:BoxNet.localizedString('internet_Unavailable'), title:"No 										Internet Connection" } );
		}else{
	
		//Code added by Rakesh
		//To handle tour view feature
		
		if(this.$.tourPane){
		this.$.tourPane.destroy();
		}
		
		
		// remove all panes next to this pane...
		this.removePanesAt (inSender.index + 1);
		
		// add a folder pane with parent folder id...
		var objFolder = inSender.getSubFolderInfo (inFolderIndex);

		this.addFolderPane ( objFolder.id, objFolder.name );
		
		this.fileName = null;
		this.fileId = null;		
		
		}
	},
	
	folderList_onSelectFile: function (inSender, inFileIndex) {	
	
		if(BoxNet.getApplication().isConnectionAvailable == null || BoxNet.getApplication							().isConnectionAvailable == false){
			this.$.dlgBox.showMessage ( { message:BoxNet.localizedString('internet_Unavailable'), 													title:"No Internet Connection" } );
		}else{
		
		//Code added by Rakesh
		//To handle tour view feature
		
		if(this.$.tourPane){
		this.$.tourPane.destroy();
		}
			
		// remove all panes next to this pane...
		this.removePanesAt (inSender.index + 1);

		// get file info for the selected file item..		
		var objFileInfo = inSender.getFileInfo (inFileIndex);
		
		// add a filew preview pane with file info...
		this.addFilePreviewPane (objFileInfo);
		
		// get selected file name
		this.fileId = objFileInfo.id;
		this.fileName = objFileInfo.name;
		this.updatePath ();
		}
	},

	folderList_onUpdate: function (inSender) {
		this.updatePath ();
	}							  			
});
