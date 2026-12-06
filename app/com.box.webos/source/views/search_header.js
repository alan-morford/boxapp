enyo.kind({
	name: 'BoxNet.Widgets.SearchHeader',
	kind: 'Control',
	content: "Loading...",
	layoutKind: "HFlexLayout",
	className: 'header',
	
	components:[
		{ kind: 'CustomButton', className:'backButton', onclick:"backButton_onTap" },
		
		{ name: "Image", className: "headerImage", onclick:"logo_onTap" },
		
		{ name: 'searchStatus', className:'searchStatus', onclick:'searchStatus_onTap' },
		
		{ name:"breadCrumScroller", kind: "Scroller", className:'headerBreadCrumScroller', flex:1, 
		  layoutKind:"HFlexLayout", vertical: false, autoVertical:false, accelerated:true, 
		  components:[
			{ name: "breadCrum", className: "headerBreadCrum", layoutKind: "HFlexLayout", align: "center" }
		]},
		
		{ name: "searchInput", kind: 'BoxSearchInput', className: "headerSearchInput", 
		  showing:false, changeOnInput:false,
		  onCancel: 'searchInput_onCancel',
		  onkeypress: 'searchInput_onKeyPress'
		},
		{ name: 'msgBox', kind: BoxNet.Widgets.MsgBoxDialog },
		
		{ name: "searchButton", kind: "Button", caption:"Search", showing:true,
		  className: "headerSearchBtn",
		  onclick:"searchButton_Tapped", 
		}
	],
	
	published: {
		// event delegate...
		eventTarget: null,
		
		// folder path to create path elements in the bread crum..
		folderPath: null,
		
		// array of folder ids for current path
		folderIds: null,
		
		// file name (or null if not selected) to display in the bread crum
		fileName: null,
		
		// file id (or null if not selected) of current file
		fileId: null
	},
	
	events: {
		// breadcrum events...

		// Event fired when file name is selected on the bread crum...
		onBreadcrumSelectFile: "",
		
		// Event fired when folder name is selected on the bread crum...
		onBreadcrumSelectFolder: "",
		
		// Event fired when search keyword changes...
		onSearch: "",
		
		// Event fired when previois search results should be displayed...
		onPrevious: "",
		
		// Event fired when logo icon is tapped...
		onTapLogo: "",
		
		onTapSearchStatus: ""
	},
	
	create: function () {
		this.inherited (arguments);
	},

	// Show the end of the path (the current folder/file); a path that fits
	// starts at the left (scrolled back if a longer one was shown before).
	scrollBreadcrumToEnd: function () {
		var bounds = this.$.breadCrumScroller.getBoundaries ();
		this.$.breadCrumScroller.scrollTo (0, bounds.right > 0 ? bounds.right : 0);
	},

	rendered: function () {
		this.inherited (arguments);
		this.updateNarrow ();
	},

	// narrower header (rotation, phone): keep the end of the path in view
	resizeHandler: function () {
		this.inherited (arguments);
		this.updateNarrow ();
		this.scrollBreadcrumToEnd ();
	},

	// phone-width header: CSS .headerNarrow makes room (smaller search box,
	// and in the search header no logo/breadcrumb).
	updateNarrow: function () {
		var n = this.hasNode ();
		var w = (n && n.clientWidth) || window.innerWidth;
		this.addRemoveClass ("headerNarrow", w < 700);
	},
	
	//To handle issue:4342 (added a parameter to setSearchKeyword function)
	setSearchKeyword: function (inSearchKeyword,isBack) {
		this.$.searchInput.setValue (inSearchKeyword);
		
		//Added by Rakesh
		//To handle issue:4342
		if(isBack == true){
		this.showSearchInput(false);
		}else{
		this.showSearchInput(true);
		}
	},
	
	setSearchStatus: function (inStatusText) {
		this.$.searchStatus.setContent (inStatusText);
		
		if (inStatusText == null)
			this.$.searchStatus.hide ();
		else
			this.$.searchStatus.show ();
	},
	
	updateSearchStatus: function (inSearchState, inSearchKeyword, count) {
		var statusText = null;
		
		if (inSearchState == 'searching') {
			statusText = 'Results for "' + inSearchKeyword + '"';
		} else if (inSearchState == 'finished') {
			statusText = count + ' results for "' + inSearchKeyword + '"';
		}

		this.setSearchStatus (statusText);		
	},
	
	showBreadcrumb: function () {
		this.$.breadCrumScroller.show ();
	},
	
	hideBreadcrumb: function () {
		this.$.breadCrumScroller.hide ();
	},
	
	// Updates the ui when path changes. This must be called after
	// setting path properties..
	updatePath: function () {
		// folderPath or fileName has changed...
		// update the bread crum with new path elements...
		this.updateBreadcrum ();				
	},
	
	updateBreadcrum: function () {	
		var searchStatusClass = 'searchStatus';
		
		this.$.breadCrum.destroyControls ();
		
		var pathElemConfigs = [];
				
		if (this.folderPath) {
			var pathItems = this.folderPath.split ('\\');
			
			// create path elements
			for (var i=0; i < pathItems.length; i++) {
				var config = {
					name:		'path_item_' + i,
					index:		i,
					folderId:	this.folderIds[i],
					content:	pathItems[i],
					onclick:	'pathItem_Tapped'
				};
				
				if (i < pathItems.length - 1 || this.fileName != null)
					config.className = 'pathItem';
				else
					config.className = 'highlighttext';

				pathElemConfigs.push (config);
			}
			
			// file name
			if (this.fileName != null) {
				var config = {
					name:		'path_item_' + i,
					isFile:		true,
					fileId:		this.fileId,
					content:	this.fileName,
					className:	'highlighttext',
					onclick:	'pathItem_Tapped'
				};
				pathElemConfigs.push (config);
			}
			
			if (pathItems.length > 0 || this.fileName)
				searchStatusClass = 'searchStatusBread';
		}
		
		this.$.breadCrum.createComponents ( pathElemConfigs, { owner:this  } );
		this.$.breadCrum.render ();
		// this.$.breadCrumScroller.render ();
		
		this.scrollBreadcrumToEnd ();
		
		// update search status			
		this.$.searchStatus.setClassName (searchStatusClass);
	},
	
	// show or hide search input; bread crum goes off in search mode
	showSearchInput: function (flag) {
		if (flag) {
			this.$.searchButton.hide ();
			// this.$.breadCrumScroller.hide ();
			
			//Commented by Rakesh
			//this.$.searchInput.setValue ("");
			
			this.$.searchInput.show ();
			
			//this.$.searchInput.forceFocus ();	
		} else {
			this.$.searchButton.show ();
			this.$.searchInput.hide ();
			// this.$.breadCrumScroller.show ();
		}
	},
	
	// @Event handlers...
	
	backButton_onTap: function () {
		BoxNet.fireEvent ( this, this.onPrevious );
	},
	
	logo_onTap: function () {
		BoxNet.fireEvent ( this, this.onTapLogo );
	},
		
	searchStatus_onTap: function () {
		BoxNet.fireEvent ( this, this.onTapSearchStatus );
	},			
	
	pathItem_Tapped: function (inSender, inEvent) {
		if (inSender.isFile)
			BoxNet.fireEvent ( this, this.onBreadcrumSelectFile, inSender.fileId );
		else
			BoxNet.fireEvent ( this, this.onBreadcrumSelectFolder, inSender.folderId );					
	},
	
	searchButton_Tapped: function () {
		this.showSearchInput (true);
		this.$.searchInput.forceFocus ();
	},	
	searchInput_onKeyPress: function (inSender, inEvent) {
		if ( inEvent.charCode == 13 ) {
			this.$.searchInput.forceBlur ();
			if(BoxNet.getApplication().isConnectionAvailable == null || BoxNet.getApplication							().isConnectionAvailable == false){
					this.$.msgBox.showMessage ( { message:BoxNet.localizedString('internet_Unavailable'), 					title:"No Internet Connection" } );
			}else{
				BoxNet.fireEvent ( this, this.onSearch, this.$.searchInput.getValue() );
			}
		}
	},
	searchInput_onCancel: function () {
		this.showSearchInput (false);
	}
});