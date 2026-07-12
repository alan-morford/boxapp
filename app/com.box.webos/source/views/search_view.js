// Main view
enyo.kind({
	name: "BoxNet.Widgets.SearchView",
	kind: 'VFlexBox',
	className : "searchView",
	
	components: [
		{ name: "header", kind: "BoxNet.Widgets.SearchHeader",
		
		//Commented by Rakesh
		//Todo:Uncomment if breadcrumb navigation from the search results is required.
		
		//onBreadcrumSelectFile:	"header_onSelectFile",
		//onBreadcrumSelectFolder:	"header_onSelectFolder",
		
		  onSearch:					"header_onSearch",
		  onPrevious:				"header_onPrevious",
		  onTapLogo:				"header_onLogoTap",
		  onTapSearchStatus:		"header_onTapSearchStatus",
		},
			
		// Client area for search browsers we create...
		{ name: 'client', kind:'Pane', flex:1, layoutKind:'HFlexLayout', className:'client',
		  transitionKind: 'enyo.transitions.Simple'
		},
		
		//Code Added to handle app menu in search pane
		
		
		{ name:"s_appMenu", kind:"AppMenu", automatic:false, scrim:true, components:[
			{ key:'s_refresh', caption: "Refresh", onclick: "s_appMenu_oTap" },
			{ key:'s_email_support', caption: "Email Support", onclick: "s_appMenu_oTap" },
			//{ key:'s_review', caption: "Write a Review", onclick: "s_appMenu_oTap" },
			{ key:'s_logout', caption: "Logout", onclick: "s_appMenu_oTap" },
			{ key:'s_preferences', caption: "Preferences", onclick: "s_appMenu_oTap" },
			{ key:'s_help', caption: "Help", onclick: "s_appMenu_oTap" }
		]},
		
		//Adding Spinners
		/*  
		{ kind : "Spinner", 
		  name:"sLogoutSpinner", 
		  className: "sLogoutSpinner", 
		  showing:false 
		},*/
		
		//Spinner for searching process
		
		{ kind : "Spinner", 
		  name:"s_Spinner", 
		  className: "s_Spinner", 
		  showing:false 
		},
		
		
		//Dialog for app menu
		
		{ name: 's_helpDlg', 
		  kind: BoxNet.Widgets.MainViewHelpDialog, 					
		  onOptionTap:'helpDlg_onOptionTap' 
		},
		
		{ name: 's_preferencesDlg',
		  kind: BoxNet.Widgets.PreferencesDialog, 										 
		  onOptionTap:'s_preferencesDlg_onOptionTap' 
		},
        { name: 's_overviewVideoDlg', 
          kind:BoxNet.Widgets.OverviewVideoDialog 
        },
        
        { name: 's_dlgBox',
          kind: BoxNet.Widgets.MsgBoxDialog 
        }
	],
	
	// Ctor
	constructor: function () {
		this.inherited (arguments);
		
		// Array of search browsers for displaying search results.
		this.searchBrowsers = [];
	},
	
	// Creation
	create: function () {
		this.inherited (arguments);
		this.$.s_helpDlg.setEventTarget (this);
		this.$.s_preferencesDlg.setEventTarget (this);
		this.$.header.setEventTarget (this);
	},
		
	// @public methods...
	
	refreshView: function () {	
	
		var searchBrowser = this.getCurrentSearchBrowser();
		if (searchBrowser) {
			searchBrowser.refreshView ();
		}
	},
	
	setSearchKeyword: function (inSearchKeyword) {
		this.pushSearchBrowser (inSearchKeyword);
	}, 
		
	// @Protected methods...
	
	// Returns the active search browser if it exists or NULL.
	getCurrentSearchBrowser: function () {
		return this.searchBrowsers.length > 0 
			? this.searchBrowsers [this.searchBrowsers.length - 1]
			: null;	
	},
	
	// Creates a new search browser to display search results for specified 
	// search keyword and activates it.
	// New search browser is created only if the search keyword is different
	// from the current search keyword.
	pushSearchBrowser: function (inSearchKeyword) {
		
		// return if the current search browser has the same search keyword.
		var searchBrowser = this.getCurrentSearchBrowser ();
		if (searchBrowser && 
			searchBrowser.getSearchList().getSearchKeyword() == inSearchKeyword) {
			return;
		}
		
		// Update search status text in the search header
		this.$.header.setSearchStatus ('Results for "' + inSearchKeyword + '"');	
		this.$.header.updateSearchStatus ('searching', inSearchKeyword);
				
		this.$.header.setSearchKeyword (inSearchKeyword);

		// create a new search browser
		var searchBrowserConfig = {
			kind: "BoxNet.Widgets.SearchBrowser", flex:1,
			onUpdateSearchResults: 'searchBrowser_onUpdate',
			onPathChange: 'searchBrowser_onPathChange'
		};
		var searchBrowser = this.$.client.createComponent ( 
									searchBrowserConfig, 
									{ owner:this } );
		this.searchBrowsers.push ( searchBrowser );
		
		searchBrowser.setEventTarget (this);
		searchBrowser.render ();
		
		this.$.client.render ();
		this.$.client.selectView (searchBrowser);
		
		searchBrowser.setSearchKeyword (inSearchKeyword);
		
		this.$.s_Spinner.show();
	},
	
	// Removes the active search browser and activates the previous if any
	popSearchBrowser: function () {
		// destroy the active search browser if it exists
		var searchBrowser = this.getCurrentSearchBrowser ();
		if (searchBrowser) {
			enyo.remove (searchBrowser, this.searchBrowsers);
			searchBrowser.destroy ();
		}
		
		// don't have previous search browser?
		if (this.searchBrowsers.length == 0) {
			// Update search header UI.
			this.$.header.setSearchStatus (null);

			this.$.header.setFolderPath ( null );
			this.$.header.setFolderIds ( null );
			this.$.header.setFileName ( null );
			this.$.header.setFileId ( null );
			this.$.header.updatePath ();
			
			//added to handle issue 4342 (added a parameter to setSearchKeyword function)
			this.$.header.setSearchKeyword (null,true);
			
			BoxNet.getApplication().openPage ( BoxNet.Widgets.getMainView() );
		} else {
			this.$.client.selectViewByIndex (this.searchBrowsers.length - 1);
			
			// Force UI updates for search header.
			searchBrowser = this.getCurrentSearchBrowser();			
			this.searchBrowser_onUpdate (searchBrowser);
			this.searchBrowser_onPathChange (searchBrowser);

		//added to handle issue 4342 (added a parameter to setSearchKeyword function)
		this.$.header.setSearchKeyword (searchBrowser.getSearchList().getSearchKeyword(),true);
		
		}		
	},
	
	// @protected event handlers...
	
	// Search browser has updated its results. Update the search bar/header UI.
	searchBrowser_onUpdate: function (inSender) {
		var searchList = inSender.getSearchList();
		this.$.s_Spinner.hide();
		
		this.$.header.updateSearchStatus (
				'finished',
				searchList.getSearchKeyword(), searchList.getTotalItems ()
				);
	},
	
	// Path chanegd in the search browser. Update the breadcrum in the search header.
	searchBrowser_onPathChange: function (inSender) {				
		this.$.header.setFolderPath ( inSender.getPath () );
		this.$.header.setFolderIds ( inSender.getFolderPathIds () );
		this.$.header.setFileName ( inSender.getFileName () );
		this.$.header.setFileId ( inSender.getFileId () );
		this.$.header.updatePath ();
	},
	
	// Folder path item was tapped on the header's breadcrum
	header_onSelectFile: function (inSender, inFileId) {
		this.getCurrentSearchBrowser().navigateToFilePreview ();
	},
	
	// File path item was tapped on the header's breadcrum
	header_onSelectFolder: function (inSender, inFolderId) {
		if (inFolderId == 0)
			this.getCurrentSearchBrowser().navigateToRoot (inFolderId);
		else
			this.getCurrentSearchBrowser().navigateToFolder (inFolderId);
	},
	
	// search keyword was changed on the header's search input
	header_onSearch: function (inSender, inSearchKeyword) {	
		
		this.pushSearchBrowser (inSearchKeyword);
	},	
	
	// Back button was tapped on the header
	header_onPrevious: function (inSender) {
		this.popSearchBrowser ();
	},
	
	// Logo icon was tapped on the header
	header_onLogoTap: function (inSender) {
		// remove all search browsers
		for (var i=0; i < this.searchBrowsers.length; i++) {
			this.searchBrowsers[i].destroy ();			
		}
		this.searchBrowsers = [];
		
		// Reset search header.
		this.$.header.setSearchStatus (null);
		this.$.header.setFolderPath ( null );
		this.$.header.setFolderIds ( null );
		this.$.header.setFileName ( null );
		this.$.header.setFileId ( null );
		this.$.header.updatePath ();
		this.$.header.setSearchKeyword (null);
		
		// navigate to the main view
		BoxNet.getApplication().openPage ( BoxNet.Widgets.getMainView() );
	},
	
	header_onTapSearchStatus: function () {
		var sb = this.getCurrentSearchBrowser ();
		if (sb) sb.navigateToRoot ();
	},
	
	//Code Added to handle App menu in search pane
	
	openAppMenuHandler: function() {
		this.$.s_appMenu.open ();
	},	
	closeAppMenuHandler: function () {
		this.$.s_appMenu.close ();  
	},
	
	// App menu event handlers	
	s_appMenu_oTap: function (inSender) {
		switch (inSender.key) {
		case 's_refresh':
			this.refreshView ();
			break;
			
		case 's_email_support':
			BoxNet.getApplication().openEmailSupport ();
			break;
			
		case 's_review':
			BoxNet.getApplication().openReviewPage ();
			break;
			
		case 's_logout':
			if(BoxNet.getApplication().isConnectionAvailable == null || BoxNet.getApplication							().isConnectionAvailable == false){
				this.$.s_dlgBox.showMessage ( { message:BoxNet.localizedString									('internet_Unavailable'),title:"No Internet Connection" } );
			}else{
				this.$.s_Spinner.show();
				BoxNet.Api.getCall ( BoxNet.Api.logoutUrl (BoxNet.Globals.authToken), 
								this, 'onLogout_Callback');
			}
			break;
			
		case 's_preferences':
			this.$.s_preferencesDlg.openAtCenter ();
			break;
			
		case 's_help':			
			this.$.s_helpDlg.openAtCenter ();
			break;
		}
	},	
	
	helpDlg_onOptionTap: function (inSender, inOptionIndex) {
		switch (inOptionIndex) {
		case 'tour':
			// #TODO: tour integration....
			break;
			
		case 'overview':
			//this.$.s_overviewVideoDlg.openAtCenter ();
			var path = enyo.fetchAppRootPath() + BoxNet.OVERVIEW_VIDEO_URL;
			BoxNet.getApplication().openFileUsingApp (path, BoxNet.VIDEO_APP_ID);
			break;
				
		case 'about':
			BoxNet.getApplication().openAboutBox(); 
			break;
			
		case 'faqs':
			BoxNet.getApplication().openFaq(); 
			break;
			
		case 'community_forum':
			BoxNet.getApplication().openCommunityForum ();
			break;
			
		case 'email_support':
			BoxNet.getApplication().openEmailSupport ();
			break;
		}
	},
	
	s_preferencesDlg_onOptionTap: function (inSender , inOptionIndex) {
		switch (inOptionIndex) {
		case 'logout':{
				//this.$.spinner.show();
			if(BoxNet.getApplication().isConnectionAvailable == null || BoxNet.getApplication							().isConnectionAvailable == false){
				this.$.s_dlgBox.showMessage ( { message:BoxNet.localizedString				 				('internet_Unavailable'),title:"No Internet Connection" } );
			}else{
			    this.$.s_Spinner.show();
				BoxNet.Api.getCall ( BoxNet.Api.logoutUrl (BoxNet.Globals.authToken), 
								this, 'onLogout_Callback');
			}
			}
			break;
			
		case 'login':{
			alert("preferencesDlg_onOptionTap");
			BoxNet.getApplication().openPage (BoxNet.Widgets.getHomePageView());
			}
			break;
			
		case 'overview':{
			alert("preferencesDlg_onOptionTap");
			this.$.s_overviewVideoDlg.openAtCenter ();
			}
			break;
			
		case 'email_friend':{
			alert("preferencesDlg_onOptionTap");
			BoxNet.getApplication().openEmailFriend ();
			}
			break;
		}
	},
	
	//* BoxNet RESTful API Callbacks
	onLogout_Callback: function (xhr) {
	
		this.$.s_Spinner.hide();
		
		var response = BoxNet.Api.parseLogoutResponse (xhr.responseXML);
		
		if (response.status == 'logout_ok' || response.status == 'not_logged_in') 
		{
			// clear the authentication token and login vars...
			delete localStorage['boxnet.authToken'];
			delete localStorage['boxnet.loginId'];
			delete localStorage['boxnet.refreshToken'];
			delete localStorage['boxnet.tokenExpiry'];
			delete BoxNet.Globals['authToken'];
			delete BoxNet.Globals['loginId'];
			delete BoxNet.Globals['refreshToken'];
			
			//this.$.spinner.show();
			
			// Commented by Rakesh 
			// To handle offline
			// Todo:UnComment below code if the user is offline and not logged in and default view should 			// not be home page

			// make an API call to obtain a ticket for authentication
			//BoxNet.Api.getCall (BoxNet.Api.getTicketUrl(), this, 'logout_GetTicket_Callback');
			
			// Todo:Comment below code if the user is offline and not logged in and default view should 			// not be home page
			
			BoxNet.getApplication().openPage (BoxNet.Widgets.getHomePageView());
		}
	},
	
	logout_GetTicket_Callback: function (xhr) {
		var response = BoxNet.Api.parseGetTicketResponse (xhr.responseXML);
		
		if (response.status == 'get_ticket_ok') {
			// store the ticket for later use
			BoxNet.Globals.authTicket = response.ticket;
			
			//hiding spinner
			//this.$.spinner.hide();
			
			// show the home page view.
			BoxNet.getApplication().openPage (BoxNet.Widgets.getHomePageView());
		} else {
			//alert ('get_ticket failed');
		}
	},
	
	//* Palm Service Event Handlers
	
	mailOpenSuccess: function() {
		console.log("mailOpenSuccess");
	},
	mailOpenFailure: function() {
		console.log("mailOpenFailure");
	},
	writeReviewSrvcSuccess: function() {
		console.log("writeReviewSrvcSuccess");
	},
	writeReviewSrvcFailure: function(){
		console.log("writeReviewSrvcFailure");
	},

});

BoxNet.Widgets.getSearchView = function () {
	if (!BoxNet.Widgets._searchView) {
		BoxNet.Widgets._searchView = new BoxNet.Widgets.SearchView ();
	}
	return BoxNet.Widgets._searchView;
}
