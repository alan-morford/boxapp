// FolderListContainer / File browser
enyo.kind ({
	name: "BoxNet.Widgets.FileBrowser",
	className : "folderListContainer",
	kind: enyo.HFlexBox,
	
	components: [
		{ name: "slidingPane", kind: "SlidingPane", flex:1, onSlideComplete:'slidingPane_onSlideComplete',
		  components: [
		  
			 // Root folder pane that loads folder contents for rootFolderId...
			{ name: "pane_0", index:0, layoutKind:"HFlexLayout", isFolderPane:true, 
			  className:"folderListPane", width:'335px', fixedWidth: true,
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
			
			
			//Code added by Rakesh
			//To handle tour view feature
			{ name: "tourPane", layoutKind:"HFlexLayout",
			  flex:1,
			  components:[{
			  	kind:"BoxNet.Widgets.TourView",
			  	//kind:"BoxNet.Widgets.TourView_ImageView",
				name:"tourView", 
				flex:1
				}]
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
		kMIN_FOLDER_PANE_SIZE:		335,
		kMIN_FILE_PREV_PANE_SIZE:	704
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
		this.$.slidingPane.selectView (folderPane);
		folderPane.folderList.refreshList ();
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
		
		this.slidingPane_onSlideComplete (this.$.slidingPane);
		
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
	
	// Navigates to the file preview pane by selecting its parent folder.
	navigateToFilePreview: function () {
		// check if file preview pane actually exists.
		if (this.$.filePreview != null) {
			this.$.slidingPane.selectViewByIndex (this.countPanes - 1);
		}
	},
	
	// Navigates to the folder pane for specified folder id.
	navigateToFolder: function (inFolderId) {
		var folderPane = this.getFolderPaneById (inFolderId);
		if (folderPane) {
			
			//Added to handle breadcrumb flaw
			this.removePanesAt (folderPane.index+1);
			
			if (inFolderId == 0){
				this.$.slidingPane.selectView (folderPane);
				folderPane.folderList.setSelectedIndex(-1);
				//Code added by Rakesh
				//To handle tour view feature
				
				if(this.$.tourPane){
				}else{
					this.addTourViewPane();
				}
			}else{
				
				this.$.slidingPane.selectViewByIndex (folderPane.index - 1);
				folderPane.folderList.setSelectedIndex(-1);
			}
				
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
		
		//Code added by Rakesh
		//To handle tour view feature
		
		if(this.$.tourPane){
		}else{
			this.addTourViewPane();
		}
		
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
		/*var lastPane = this.getPane (this.countPanes-1);
		lastPane.applyStyle ('-webkit-box-flex', null);
		lastPane.setFixedWidth (true);
		lastPane.applyStyle ('width', '335px');
		var paneClient = lastPane.node.childNodes[1];*/

		//////////////////

		// apply additional attributes here...
		paneConfig.name = 'pane_' + this.countPanes;
		paneConfig.fixedWidth = true;
		// paneConfig.dragAnywhere = false;
		// paneConfig.width = '335px';
		// paneConfig.minWidth = '335px';
		// paneConfig.flex = 1;

	    // create a new pane from config inside the sliding pane...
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
				
		// send resize message to the sliding view so that it 
		// can correctly resize its sub views...
		this.$.slidingPane.resized ();		
						
		this.countPanes++;
		
		if (paneConfig.isFilePreviewPane) {
			// selecting the parent view will slide it to the far left..
			// do this only if required...
			var o = enyo.getWindowOrientation ();
			if (o == 'up' || o == 'down') {
				// select parent folder pane
				if (this.$.slidingPane.getViewIndex () != this.countPanes - 2)
					this.$.slidingPane.selectViewByIndex (this.countPanes - 2);
			} else {
				// select file preview pane
				if (this.$.slidingPane.getViewIndex () != this.countPanes - 1)
					this.$.slidingPane.selectViewByIndex (this.countPanes - 1);
			}			
		} else {
			// selecting the parent view will slide it to the far left..
			// do this only if required...
			if (this.$.slidingPane.getViewIndex () != this.countPanes - 2)
				this.$.slidingPane.selectViewByIndex (this.countPanes - 2);
			else
				this.slidingPane_onSlideComplete (this.$.slidingPane);
		}
	},
	
	// adds a folder preview pane in the sliding pane...
	addFolderPane: function (folderId, folderName) {
		var folderPaneConfig = {
		  // params to createPane..
			isFolderPane:	true,
			folderId:		folderId,
			folderName:		folderName,
			// pane config...
			kind:			enyo.SlidingView,
		    layoutKind:		"HFlexLayout",
			width:			BoxNet.Widgets.FileBrowser.kMIN_FOLDER_PANE_SIZE + 'px',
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
			kind:			enyo.SlidingView,
			layoutKind:		"HFlexLayout", 
			width:			BoxNet.Widgets.FileBrowser.kMIN_FILE_PREV_PANE_SIZE + 'px',
			className:		"filePreviewPane",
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
	
	// adds a tour view pane in the sliding pane...
	//Code added by Rakesh
	//To handle tour view feature
	
	addTourViewPane: function () {
		var tourViewPaneConfig = {
			// params to createPane..
			// pane config...
			 name: "tourPane", layoutKind:"HFlexLayout",
			  flex:1,
			  components:[{
			  		kind:"BoxNet.Widgets.TourView",
			  		//kind:"BoxNet.Widgets.TourView_ImageView",
					name:"tourView", 
					flex:1
				}]
				
	};		
		var pane = this.$.slidingPane.createComponent ( tourViewPaneConfig, { owner:this } );		
		pane.render();			// create it...
		//this.createPane (tourViewPaneConfig);
	},
	
	
	
	
	
	////////////////////////////////////////////////////////////////////////////////////
	// event handlers

	slidingPane_onSlideComplete: function (inSender) {
		/*if (inSender.getView().index >= this.countPanes - 2) {
			if (inSender.getView().index == this.countPanes - 1)
				alert ('large width');
			else
				alert ('min width');
		}*/
	},
	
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
