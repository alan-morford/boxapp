/*
 * header.js
 * Main view header...
 */
enyo.kind({
	name: 'BoxNet.Widgets.Header',
	kind: 'Control',
	className: "header",
	layoutKind: "HFlexLayout",
	
	components:[
		{ name: "Image", className: "headerImage", onclick:"mainviewLogoTapped" },

		{ name:"breadCrumScroller", flex:1, kind: "Scroller", className: "headerBreadCrumScroller", layoutKind:"HFlexLayout",
		  vertical:false, autoVertical:false, accelerated:true, 
		  components:[
			{ name: "breadCrum",  className: "headerBreadCrum", layoutKind: "HFlexLayout", align: "center" }
		]},
		
		{ name: "searchInput", kind: 'BoxSearchInput', className: "headerSearchInput", 
		  showing:false, changeOnInput:false,
		  onCancel: 'searchInput_onCancel',
		  onkeypress: 'searchInput_onKeyPress'
		},
		{ name: 'msgBox', kind: BoxNet.Widgets.MsgBoxDialog },
		
		{ name: "searchButton", kind: "Button",  className: "headerSearchBtn", caption:"Search", 
		  onclick:"searchButton_Tapped"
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
		
		//Event Fired when tapped on the box logo
		
		onMainviewLogoTap: "",
		
		// Event fired when search keyword changes...
		onSearch: ""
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
	
	setSearchKeyword: function (inSearchKeyword) {
		this.$.searchInput.setValue (inSearchKeyword);
	},
	
	// Updates the ui when path changes. This must be called after
	// settign path properties..
	updatePath: function () {
		// folderPath or fileName has changed...
		// update the bread crum with new path elements...
		this.updateBreadcrum ();
	},
	
	updateBreadcrum: function () {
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
					onclick:	'pathItem_Tapped',
					className:	'highlighttext'
				};
				pathElemConfigs.push (config);
			}
		}
		
		this.$.breadCrum.createComponents ( pathElemConfigs, { owner:this  } );
		this.$.breadCrum.render ();
		// this.$.breadCrumScroller.render ();
		
		this.scrollBreadcrumToEnd ();
	},
	
	// show or hide search input; bread crum goes off in search mode
	showSearchInput: function (flag) {
		if (flag) {
			this.$.searchButton.hide ();
			// this.$.breadCrumScroller.hide ();
			
			this.$.searchInput.setValue ("");
			this.$.searchInput.show ();
			
			this.$.searchInput.forceFocus ();	
		} else {
			this.$.searchButton.show ();
			this.$.searchInput.hide ();
			// this.$.breadCrumScroller.show ();
		}
	},
	
	// events
	
	mainviewLogoTapped: function(){
		BoxNet.fireEvent ( this,this.onMainviewLogoTap);
	},
	
	searchButton_Tapped: function () {
		this.showSearchInput (true);
	},
	
	searchInput_onKeyPress: function (inSender, inEvent) {
		if ( inEvent.charCode == 13 ) {
			this.$.searchInput.forceBlur ();
			if(BoxNet.getApplication().isConnectionAvailable == null || BoxNet.getApplication							().isConnectionAvailable == false){
					this.$.msgBox.showMessage ( { message:BoxNet.localizedString('internet_Unavailable'), 					title:"No Internet Connection" } );
			}else{
				//added to handle issue 4342
				this.showSearchInput (false);
				
				BoxNet.fireEvent ( this, this.onSearch, this.$.searchInput.getValue() );
			}
		}
	},
	searchInput_onCancel: function () {
		this.showSearchInput (false);
	},
	
	pathItem_Tapped: function (inSender, inEvent) {
		if (inSender.isFile)
			BoxNet.fireEvent ( this, this.onBreadcrumSelectFile, inSender.fileId );
		else
			BoxNet.fireEvent ( this, this.onBreadcrumSelectFolder, inSender.folderId );
	}
});