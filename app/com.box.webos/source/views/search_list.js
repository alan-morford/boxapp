// SearchList pane
enyo.kind ({
	name:"BoxNet.Widgets.SearchList",
	kind: "Control",
	layoutKind: "VFlexLayout",
	className:	"folderList",
	
    components: [
		{ name:'scroller', kind: "BasicScroller", className: "folderListScroller", flex:1,
		  horizontal:false, autoHorizontal:false,
		  onclick: "scroller_Tapped", components:[
		  
			{ name: "searchList", kind: "VirtualRepeater", 
			  className:"folderListVirtualRepeater searchRepeater", flex:1,
			  onSetupRow: "searchList_onGetItem",
			  components: [
				{ name:'cellContainer', components:[
					{ kind: "Item", name:"searchListCell", className:"folderListVirtualCell", 
					  layoutKind:"HFlexLayout",
					  onclick: "searchList_itemTapped", 				  
					  components: [
					  //Code Commented by Rakesh
						/*{ kind: "Image", name: "icon", className: 'icon' },
						{ kind: "Control", name: "itemName", className:'itemName' },
						{ kind: "Image", name: "arrowIcon", className: 'disclosure' },*/
						
						//Code Added by Rakesh
						{ className:'iconDiv', components:[
						{ kind: "Image", name:"icon", className:"icon" },
						]},
					
							{ kind:"Control", name:"itemName", className: "itemName" },
							{ className:'updated', components:[					
							{ kind:"Control", name:"updated", className: " " },
							{ kind:"Image", name:"detailIcon", className: "detail-icon" },
							{ kind:"Control", name:"sizeInfo", className: "size-info" },
							
							{ kind: "Image", name: "arrowIcon", className: 'disclosure' },
						]}					
					]},
					
					{ kind: "Control", name: "path", allowHtml:true, className: 'path', 
					  onclick: "searchList_itemTapped" }
				]}
			]},						
		]},
		
		{ kind : "Spinner", className: "folderListSpinner", showing:false },
		
		{ name: 'msgBox', kind: BoxNet.Widgets.MsgBoxDialog },
		
		{ name:'notConnectedLabel', content: 'Browsing files is not available offline', 
		  className: 'notConnectedLabel', showing:false },

		
		/*
		Added showing properties to the Tool Bar Components to handle the issue 4431
		(Refer:Issue 4431,Comment no 14)
		*/
		{ kind: enyo.Toolbar, components:[
			{ kind: 'Control', 
			  content: 'Sort by:',
			  className:'sortByLabel',
			  showing: false
		},
			
			{ name:'sortRelevanceButton', kind:'Control', index: 'sort_relevance', 
			  content: 'Relevance', 
			  className: 'sortByToolbarActiveUp',
			  onclick: 'sortButton_onTap',
			  showing: false
			},
			  
			{ name:'sortNameButton', kind:'Control', index: 'sort_name', content: 'Name',
			  className: 'sortButton',
			  onclick: 'sortButton_onTap',
			  showing: false
			},
			  
			{ name:'sortDateButton', kind:'Control', index: 'sort_date', content: 'Date',
			  className: 'sortButton',
			  onclick: 'sortButton_onTap',
			  showing: false
			}
		]}
	],

	published: {
		// Event delegate...
		eventTarget: null,
		
		// search keyword to display results for...
		searchKeyword: null,
		
		// search parameters...
		sort:			'relevance',
		//direction:		'asc',
		direction:		'desc',
		pageIndex:		1,
		pageSize:		50,
		params:			['show_path','full_item_info']
	},
	
	events:{
		// folder item selected in the list...
		onSelectFile: "",
		
		// file item selected in the list...
		onSelectFolder: "",
		
		// Event fired when sort filter changes...
		onSort: "",
		
		// list has beeen updated...
		onUpdate: ""
	},
	
	constructor: function () {
		this.inherited (arguments);
		
		// parsed searh results
		this.searchResults = null;

		// count of folder items added in the list
		this.countFolders = 0;
		
		// count of file items added in the list
		this.countFiles = 0;
		
		// selected item index
		this.selectedIndex = -1;				
	},
	
	// Creation
	create: function () {
		this.inherited (arguments);
	},
	
	// Property changes...
	
	searchKeywordChanged: function () {
		this.refreshList ();
	},
	
	// methods
	
	// Returns the count of total items in the search list.
	getTotalItems: function () {
		return (this.countFiles + this.countFolders);
	},
	
	// Returns the index of the selected item in the search list.
	getSelectedIndex: function () {
		return this.selectedIndex;
	},
	
	// Returns the info object for the folder item for specified index.
	getSubFolderInfo:function (index) {
		if (index >= 0 && index < this.countFolders)
			return this.searchResults.folders [index];
	},
	
	// Returns the info object for the file item for specified index.
	getFileInfo: function (index) {
		if (index >= 0 && index < this.countFiles)
			return this.searchResults.files [index];
	},

	// Returns the info object for the currently selected item in the search list.
	// Returns NULL if not item is currently selected.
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
					
	// Refreshes the search list.
	refreshList: function () {
		// clear data and re-render the list in empty state. 
		
		if(BoxNet.getApplication().isConnectionAvailable == null || BoxNet.getApplication							().isConnectionAvailable == false){
		this.$.msgBox.showMessage ( { message:BoxNet.localizedString('internet_Unavailable'), title:"No 										Internet Connection" } );
		this.$.notConnectedLabel.show();
		this.$.searchList.hide();
		}else{
		
		this.$.notConnectedLabel.hide();
		this.$.searchList.show();
		
		this.searchResults = null;
		this.countFiles = 0;
		this.countFolders = 0;		
		this.selectedIndex = -1;
		this.$.searchList.render ();

		if (this.searchKeyword == null || this.searchKeyword == '')
			return;
			
		this.$.spinner.show ();
		
		// fetch results
		var apiURL = BoxNet.Api.searchUrl (BoxNet.Globals.authToken, this.searchKeyword,
											this.sort, this.pageIndex, this.pageSize,
											this.direction, this.params);
		console.log ('BoxNet: search request keyword="' + this.searchKeyword + '" url=' + apiURL);
		BoxNet.Api.getCall ( apiURL, this, 'search_CallBack' );
		}
	},
		
	// @Event handlers...
	
	scroller_Tapped: function (inSender, inEvent) {
		// Use the target property to determine the source of the event
		if ( inEvent.target == this.$.scroller.node ) {
			// User actually tapped on the blank area of the scroller.
			
			// clear the selection...
			if (this.selectedIndex != -1) {
				var temp = this.selectedIndex;
				this.selectedIndex = -1;
				this.$.searchList.renderRow (temp);
			}
			
			this.$.shareButton.hide ();
		}
	},
	
    searchList_itemTapped: function (inSender, inEvent) {		
		// remove selection from the currently selected row
		if (this.selectedIndex != -1) {
			var temp = this.selectedIndex;
			this.selectedIndex = -1;
			this.$.searchList.renderRow (temp);
		}
		
		// select the new row and redraw it in selected state		
		this.selectedIndex = inEvent.rowIndex;
		this.$.searchList.renderRow (inEvent.rowIndex);		
		
		// fire folder/file select event
		var itemIndex = inEvent.rowIndex
        if (itemIndex < this.countFolders) {
			BoxNet.fireEvent (this, this.onSelectFolder, itemIndex);
		} else {
			itemIndex = itemIndex - this.countFolders;
			BoxNet.fireEvent (this, this.onSelectFile, itemIndex);
		}		
	},
    
	sortButton_onTap: function (inSender) {			
		var sortType;		
		switch (inSender.index) {
		case 'sort_relevance':
			sortType = 'relevance';
			break;
		case 'sort_name':
			sortType = 'name';
			break;
		case 'sort_date':
			sortType = 'date';
			break;
		default:
			return;
		}

		// sort order type...
		if (sortType == this.sort) {
			// toggle sort order when the same sort button is tapped.
			this.direction = this.direction == 'asc' ? 'desc' : 'asc'; 
		} else {
			// sort ascending by default
			this.direction = 'asc';

			// reset stype for previous sort button
			switch (this.sort) {
			case 'relevance':
				this.$.sortRelevanceButton.setClassName ('sortButton');
				break;
			case 'name':
				this.$.sortNameButton.setClassName ('sortButton');
				break;
			case 'date':
				this.$.sortDateButton.setClassName ('sortButton');
				break;
			}
		}
		
		this.sort = sortType;
		
		// update buttion UI
		inSender.setClassName ( 
			this.direction == 'asc' ? 'sortByToolbarActiveUp' : 'sortByToolbarActiveDown'
			);
			
		BoxNet.fireEvent (this, this.onSort);
		
		// refresh the list
		this.refreshList ();
	},
		
	formatPathAsHTML: function (inPath) {
		var pathItems = inPath.split ('/');
		var html = '';
		
		for (var i=0; i < pathItems.length; i++) {
			html+= '<span class="pathItem">' + pathItems [i] + '</span>';
			
			if (i < pathItems.length - 1) {
				html+= '<span class="arrow">&nbsp;&#8250;&nbsp;</span>';
			}
		}
		return html;
	},
	
    searchList_onGetItem: function(inSender, inIndex) {
		if (!this.searchResults)
			return false;
						
		var countItems = this.countFiles + this.countFolders;
		
		if (countItems == 0 && inIndex == 0) {
			this.$.itemName.setContent ('0 results for ' + this.searchKeyword);
			this.$.detailIcon.setClassName("");
			return true;
		}
		
        if (inIndex >= 0 && inIndex < countItems) {				
			//this.$.searchListCell.addRemoveClass ("selectedcell", inIndex == this.selectedIndex);
			//this.$.path.addRemoveClass ("selectedcell", inIndex == this.selectedIndex);
			this.$.cellContainer.addRemoveClass ("selectedcell", inIndex == this.selectedIndex);
			
			if (inIndex < this.countFolders) {
				// show folder item
				var folderInfo = this.searchResults.folders[inIndex];
				this.$.itemName.setContent (folderInfo.name);
				
				//Code Added by Rakesh
				this.$.updated.setContent ( 'Updated ' + BoxNet.Utils.formatDate(folderInfo.updated) );
				this.$.detailIcon.setClassName("detail-icon");
				this.$.sizeInfo.setContent (folderInfo.fileCount);
				
				var path = this.formatPathAsHTML ('All Files' + folderInfo.path);
				// path = path.replace ('/', '&nbsp;>&nbsp;');
				this.$.path.setContent (path);
				
				
				//Code Commented by Rakesh
				//this.$.icon.setSrc ("images/ic_folder_private.png");
				
				//Code Added by Rakesh
				if(folderInfo.has_collaborators =='1'){
					this.$.icon.setSrc("images/ic_folder_collab.png");
				}else{
					this.$.icon.setSrc("images/ic_folder_private.png");
				}
			} else {
				// show file item
				var fileInfo = this.searchResults.files [inIndex - this.countFolders];
				
				this.$.itemName.setContent (fileInfo.name);
				
				//Code Added by Rakesh
				this.$.updated.setContent ( 'Updated ' + BoxNet.Utils.formatDate(fileInfo.updated) );
				this.$.detailIcon.setClassName("detail-icon-file");
				
				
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
				
				var path = this.formatPathAsHTML ('All Files' + fileInfo.path);
				// path = path.replace ('/', '&nbsp;>&nbsp;');				
				this.$.path.setContent (path);
				
				// set icon url
				var filePathInfo = BoxNet.Utils.splitFilePath (fileInfo.name);
				if ('fileExtension' in filePathInfo)
					this.$.icon.setSrc ( BoxNet.Utils.getFileTypeSmallIconUrl (
												filePathInfo.fileExtension) );
				else
					this.$.icon.setSrc ( 'images/small-icons/generic.png' );
			}
			return true;
        }
		
		return false;
    },
    
    //Code Added by Rakesh
    sortFoldersByCollobration: function (inFolder) {
		var tempFolder0 = [];
		var tempFolder1 = [];
		for(var i=0; i<this.countFolders;i++){
			if(inFolder.folders[i].has_collaborators == '1'){
			 	tempFolder1.push(inFolder.folders[i]);
			}else{
				tempFolder0.push(inFolder.folders[i]);
			}
		}
		if(this.searchResults.folders.length>0){
		this.searchResults.folders.length = 0;
		}
		for(var i=0;i<tempFolder1.length;i++){
			this.searchResults.folders.push(tempFolder1[i]);
		}
		for(var i=0;i<tempFolder0.length;i++){
			this.searchResults.folders.push(tempFolder0[i]);
		}
	},
  
	// REST Api callbacks
	search_CallBack: function (xhr) {
		this.$.spinner.hide ();

		console.log ('BoxNet: search response httpStatus=' + (xhr && xhr.status) +
		             ' responseText(first 300)=' + String(xhr && xhr.responseText).slice(0, 300));

		var response = BoxNet.Api.parseSearchResponse (xhr.responseXML);
		if (response.status == 's_search') {
			this.searchResults = response;
			this.countFiles = this.searchResults.files.length;
			this.countFolders = this.searchResults.folders.length;

			//Code Added by Rakesh
			// To handle odering folders
			//this.sortFoldersByCollobration(this.searchResults);
		}

		console.log ('BoxNet: search parsed status=' + response.status +
		             ' files=' + this.countFiles + ' folders=' + this.countFolders);

		this.$.searchList.render ();
		BoxNet.fireEvent (this, this.onUpdate);
	}
});