// FolderListContainer / File browser
enyo.kind ({
	name: "BoxNet.Widgets.SearchBrowser",
	className : "folderListContainer",
	kind: enyo.HFlexBox,
	
	components: [
		// Static columns, like Preware 2 (see column_pane.js).
		{ name: "slidingPane", kind: "BoxNet.Widgets.ColumnPane", flex:1, onCloseAfter: 'columns_onCloseAfter',
		  components: [
		  
			// Root folder pane displays the search results...
			{ name: "pane_0", index:0, layoutKind:"HFlexLayout", isFolderPane: true,
			  className:"folderListPane",
			  showing: false,
			  components: [
				{
				name:				"searchList", 
				kind:				"BoxNet.Widgets.SearchList", index:0, flex:1,
				onSelectFolder:		'searchList_onSelectFolder',
				onSelectFile:		'searchList_onSelectFile',
				onUpdate:			'searchList_onUpdate',
				onSort:				'searchList_onSort'
				}
			]},
		]},
		
		{ name: 'dlgBox', kind: BoxNet.Widgets.MsgBoxDialog },
		
		{ name:'noResults', kind: 'Control', className:'no-results', showing:false, 
		  components:[
			{ 
			 kind : 'Control', className:'no-results-label',
			 content: 'Sorry, there are no files or folders that match your search.' 
			},
			{ 
			 kind : 'Control', className:'no-results-sublabel',
			 content: 'Your files are currently being indexed. Please try again in few minutes.' 
			}
		]}
	],
	
	// constants
	statics: {
		kMIN_FOLDER_PANE_SIZE:		320,
		kMIN_FILE_PREV_PANE_SIZE:	400
	},
	
	published: {
		// Event delegate.
		eventTarget: null,
						
		searchKeyword: null
	},
	
	events: {
		// Event fired when search browser finishes getting results.
		onUpdateSearchResults: '',
		
		// Event fired when the file path in the folder browser changes.
		onPathChange: ''
	},
	
	constructor: function () {
		this.inherited (arguments);
		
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
		
		// handle events from components...
		this.$.searchList.setEventTarget (this);
	},	

	// @Property changes...
	
	searchKeywordChanged: function () {
		// Remove all folder / file preview panes...
		this.removePanesAt (1);
		this.updatePath ();
		
		// Update the search list by setting the search keyword text...
		this.$.searchList.setSearchKeyword (this.searchKeyword);
	},
	
	// @public methods...
	
	// Returns the search list control.
	getSearchList: function () {
		return this.$.searchList;
	},

	// The file preview pane is now showing a deleted file. Unlike
	// folder_list_cont.js, a search result's parent folder pane usually
	// isn't open at all (search results are flat), so rather than the
	// fragile getFolderPaneById lookup, just pop all the way back to the
	// search results root and re-run the search.
	fileDeleted: function (inSender, inFileInfo) {
		this.removePanesAt (1);
		this.$.slidingPane.layoutColumns ();
		this.getSearchList ().refreshList ();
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
		this.$.slidingPane.layoutColumns ();
		if (pane && pane.folderList)
			pane.folderList.setSelectedIndex (-1);
		this.updatePath ();
	},

	// a pane's grabber was tapped (see ColumnPane.grabberTappedIn)
	columns_onCloseAfter: function (inSender, inIndex) {
		this.closePanesAfter (inIndex);
	},

	// Back gesture: close the active pane, if there is one besides the
	// search results.
	handleBackGesture: function () {
		return this.goBack ();
	},
	
	// Returns the current path in the search browser...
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

	// Navigates to the root pane i.e. Search Results pane
	navigateToRoot: function (inFolderId) {
		this.removePanesAt (1);
		this.$.slidingPane.layoutColumns ();
		this.updatePath ();
	},
	
	// Navigates to the folder pane for specified folder id.
	navigateToFolder: function (inFolderId) {
		var folderPane = this.getFolderPaneById (inFolderId);
		if (folderPane) {
			this.$.slidingPane.layoutColumns ();
			
			//Added to handle breadcrumb flaw
			//Uncomment below snippet if search breadcrumb should be clickable
			
			//this.removePanesAt (folderPane.index);
			//this.updatePath();
		}
	},
	
	// Navigates to the file preview pane by selecting it's parent folder.
	navigateToFilePreview: function () {
		// check if file preview pane actually exists.
		this.$.slidingPane.layoutColumns ();
	},	

	// Refreshes this view and all sub views
	refreshView: function () {
		// clear the path vars...
		this.fileName = null;
		this.fileId = null;
		this.path = null;
		this.folderPathIds = [];
		
		//For the breadcrumb issue
		//this.updatePath ();
		
		//Added to handle the breadcrumb issue
		BoxNet.fireEvent (this, this.onPathChange,this.path);
		
		// Remove all folder / file preview panes.
		this.removePanesAt (1);			
		this.$.slidingPane.layoutColumns ();
		// Update the search results for current search keyword...
		this.$.searchList.refreshList ();
	},
	
	// @Protected methods
	
	// Returns the folder pane with specified folder id...
	getFolderPaneById: function (inFolderId) {
		for (var i=1; i < this.countPanes; i++) {
			var pane = this.getPane(i); 
			
			if (pane.isFolderPane && pane.folderList.getFolderInfo().id == inFolderId)
				return pane;
		}
		
		return null;
	},
		
	// Updates the path and folder path Ids...
	updatePath: function () {				
		var objFileInfo = this.$.searchList.getSelectedItemInfo ();
		
		if (objFileInfo) {
			this.path = 'All Files\\'; //this.countPanes > 1 ? 'Search\\' : null;
			this.folderPathIds = [0];
		} else {
			this.path = null
			this.folderPathIds = null;
		}
		
		if (objFileInfo && objFileInfo.isFolder) {
			var basePath = objFileInfo.info.path; // /Docs/PPTs
			// alert (basePath);
			var baseFolders = basePath.split ('/');
			for (var i=1; i < baseFolders.length; i++) {
				this.path+= baseFolders[i] + '\\';
				this.folderPathIds.push (-1);
			}
		}
		
		for (var i=1; i < this.countPanes; i++) {
			var pane = this.getPane(i); 
			if (!pane.isFolderPane == true)
				continue;
			
			// append folder name to path and push id...
			var folderInfo = pane.folderList.getFolderInfo ();
			if (folderInfo == null)
				return;
			
			this.path+= folderInfo.name;
			this.folderPathIds.push (folderInfo.id);

			// append a conventional path separator \
			this.path += '\\';
		}
		
		// remove the last \ path separator
		if (this.path)
			this.path = this.path.substr (0, this.path.length - 1);
		
		BoxNet.fireEvent (this, this.onPathChange);		  
	},
	
	// Returns the pane object by index.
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
		//Uncomment below snippet if search breadcrumb should be clickable
		
		//this.fileName = null;
		//this.fileId = null;

		this.countPanes = index;		
	},

	// creates and adds a new pane inside the sliding pane...
	createPane: function (paneConfig) {
		/*var lastPane = this.getPane (this.countPanes-1);		
		lastPane.applyStyle ('-webkit-box-flex', null);
		lastPane.setFixedWidth (true);
		lastPane.applyStyle ('width', '335px');*/
		
		// apply additional attributes here...
		paneConfig.name = 'pane_' + this.countPanes;
		paneConfig.index = this.countPanes;
		
		// create a new pane from config inside the sliding pane...
		var pane = this.$.slidingPane.createComponent ( paneConfig, { owner:this } );
		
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

			if ('fileInfo' in paneConfig)
				pane.filePreview.setFileInfo (paneConfig.fileInfo);
			else
				pane.filePreview.setFileId (paneConfig.fileId);
		}
				
		// render the new pane
		pane.render();
		
		this.countPanes++;		

		// the new pane is the active one: show it, with as many of the
		// panes before it as fit beside it.
		this.$.slidingPane.layoutColumns ();
	},
	
	// adds a folder preview pane in the sliding pane...
	addFolderPane: function (folderId, folderName) {
		// config...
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
	addFilePreviewPane: function (fileId, fileInfo) {		
		// config...
		var filePrevPaneConfig = {
			// params to createPane..
			isFilePreviewPane:	true,
			// pane config...
			layoutKind:		"HFlexLayout", 
			className:		"filePreviewPane",
			columnMinWidth:	BoxNet.Widgets.SearchBrowser.kMIN_FILE_PREV_PANE_SIZE,
			components:[
				{
				kind:		"BoxNet.Widgets.FileView",
				onDeleteComplete: "fileDeleted",
				name:		"filePreview",
				index:		this.countPanes,
				flex:		1
				}
			]
		};
		
		// set one of fileInfo, fileId 
		if (fileInfo == undefined)
			filePrevPaneConfig.fileId = fileId;
		else
			filePrevPaneConfig.fileInfo = fileInfo;

		// create it...
		this.createPane (filePrevPaneConfig);
	},	
		
	// @Event handlers..

	// Search list events...
	
	// Search list is updated with results...
	searchList_onUpdate: function (inSender) {
		this.$.pane_0.setShowing (
			this.$.searchList.getTotalItems () > 0 
		);
		
		this.$.noResults.setShowing (
			this.$.searchList.getTotalItems () == 0 
		);
		
		BoxNet.fireEvent (this, this.onUpdateSearchResults);
	},
	
	// Folder item was selecetd in a folder / search list.
	searchList_onSelectFolder: function (inSender, inFolderIndex) {
	
		if(BoxNet.getApplication().isConnectionAvailable == null || BoxNet.getApplication							().isConnectionAvailable == false){
				this.$.dlgBox.showMessage ( { message:BoxNet.localizedString('internet_Unavailable'), 									title:"No Internet Connection" } );
		}else{
		// remove all panes next to this pane...
		this.removePanesAt (inSender.index + 1);
		
		// add a folder pane with parent folder id...
		var objFolder = inSender.getSubFolderInfo (inFolderIndex);

		this.addFolderPane ( objFolder.id, objFolder.name );
		
		this.fileName = null;
		this.fileId = null;
		
		}
		
		// Note: Path is updated when the new folder pane is updated.
	},
	
	// File item was selecetd in a folder / search list.
	searchList_onSelectFile: function (inSender, inFileIndex) {	
		if(BoxNet.getApplication().isConnectionAvailable == null || BoxNet.getApplication							().isConnectionAvailable == false){
				this.$.dlgBox.showMessage ( { message:BoxNet.localizedString('internet_Unavailable'), 									title:"No Internet Connection" } );
		}else{	
		// remove all panes next to this pane...
		this.removePanesAt (inSender.index + 1);

		// get file info for the selected file item..
		var objFileInfo = inSender.getFileInfo (inFileIndex);

		 // get selected file name
		this.fileId = objFileInfo.id;
		this.fileName = objFileInfo.name;

		this.selectedFileInfo = objFileInfo;
		BoxNet.Api.getCall (
					BoxNet.Api.getFileInfoUrl(BoxNet.Globals.authToken, this.fileId), 
   					this, 'createFilePreview_getFileInfo_callBack' 
					);
		}
	},

	// Search list will be sorted... 
	searchList_onSort: function (inSender) {
		// Remove all panes after the search list pane
		this.removePanesAt (1);
				
		this.updatePath ();
	},

	// FolderList events...
	
	// Folder item was selecetd in a folder / search list.
	folderList_onSelectFolder: function (inSender, inFolderIndex) {
		// remove all panes next to this pane...
		this.removePanesAt (inSender.index + 1);
		
		// add a folder pane with parent folder id...
		var objFolder = inSender.getSubFolderInfo (inFolderIndex);

		this.addFolderPane ( objFolder.id, objFolder.name );
		
		this.fileName = null;
		this.fileId = null;
		
		// Note: Path is updated when the new folder pane is updated.
	},
	
	// File item was selecetd in a folder / search list.
	folderList_onSelectFile: function (inSender, inFileIndex) {		
		// remove all panes next to this pane...
		this.removePanesAt (inSender.index + 1);

		// get file info for the selected file item..
		var objFileInfo = inSender.getFileInfo (inFileIndex);
		
		// add a filew preview pane with file info...
		// alert (enyo.json.stringify(objFileInfo));
		this.addFilePreviewPane (objFileInfo.id, objFileInfo);
		
		// get selected file name
		this.fileId = objFileInfo.id;
		this.fileName = objFileInfo.name;
		
		this.updatePath ();
	},
	
	folderList_onUpdate: function (inSender) {
		this.updatePath ();
	},
	
	createFilePreview_getFileInfo_callBack: function(xhr) {
		
		var response = BoxNet.Api.parseGetFileInfo (xhr.responseXML);
		if (response.status == 's_get_file_info') {
		
			var fileInfo = response.info;
			
			var path = this.selectedFileInfo.path;
			
			if (path == "")
				fileInfo.parentName = "All Files";
			else {
				// split parent folder name from path property.
				var index = path.lastIndexOf ('/');
				if (index >= 0) 
					fileInfo.parentName = path.substr (index + 1);
				else
					fileInfo.parentName = path;
			}
			
			// add a file preview pane with file info...
			this.addFilePreviewPane (fileInfo.id, fileInfo);
			
			this.updatePath ();
		}
		
		this.selectedFileInfo = null;
	}
});
