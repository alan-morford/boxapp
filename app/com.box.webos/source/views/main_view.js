// Main view
enyo.kind({
	name: "BoxNet.Widgets.MainView",
	kind: 'VFlexBox',
	className : "mainView",
	
	components: [
		{ name: "header", kind: "BoxNet.Widgets.Header",
		  onBreadcrumSelectFile:	"header_onSelectFile",
		  onBreadcrumSelectFolder:	"header_onSelectFolder",
		  onMainviewLogoTap:        "header_onMainviewLogoTap",
		  onSearch:					"header_onSearch"
		},

		{ name:"folderListContainer", kind: "BoxNet.Widgets.FileBrowser", flex:1,
		  onPathChange: 'folderListContainer_pathChange'
		},
		
		{ name:"appMenu", kind:"AppMenu", automatic:false, scrim:true, components:[
			{ key:'refresh', caption: "Refresh", onclick: "appMenu_oTap" },
			{ key:'email_support', caption: "Email Support", onclick: "appMenu_oTap" },
			//{ key:'review', caption: "Write a Review", onclick: "appMenu_oTap" },
			{ key:'logout', caption: "Logout", onclick: "appMenu_oTap" },
			{ key:'preferences', caption: "Preferences", onclick: "appMenu_oTap" },
			{ key:'help', caption: "Help", onclick: "appMenu_oTap" }
		]},
		{
			name:		"appManagerSrvc",
			kind:		enyo.PalmService,
			service:	BoxNet.APP_MANAGER_SERVICE,
			method:		"open",
			onSuccess:	"mailOpenSuccess",
			onFailure:	"mailOpenFailure"
       },
	   
	   //Adding Spinner
	   { kind : "Spinner", name:"logout_Spinner", className: "s_Spinner", 						showing:false },
	   	   
	   { name: 'helpDlg', kind: BoxNet.Widgets.MainViewHelpDialog, onOptionTap:'helpDlg_onOptionTap' },
	   { name: 'preferencesDlg', kind: BoxNet.Widgets.PreferencesDialog, 										 onOptionTap:'preferencesDlg_onOptionTap' },
	   { name: 'msgBox', kind: BoxNet.Widgets.MsgBoxDialog,className:"msgBoxForAccountConfirmation", 			 width:"410px" },
	   { name: 'dlgBox', kind: BoxNet.Widgets.MsgBoxDialog },	   	   
	   { name: 'overviewVideoDlg', kind:BoxNet.Widgets.OverviewVideoDialog }
 	],
	
	// Creation
	create: function () {
		this.inherited (arguments);

		this.$.folderListContainer.setEventTarget (this);		
		this.$.header.setEventTarget (this);		
		this.$.helpDlg.setEventTarget (this);
		this.$.preferencesDlg.setEventTarget (this);
	},
	
	// @public methods...
	
	refreshView: function () {	
		this.$.folderListContainer.refreshView ();
	},
	
	// Shows succesful registration message poopup.
	showSignupSuccessMessage: function () {		
		var signupSuccessMsg ='You have successfully registered as:<br />' + '<b>' + 													BoxNet.Globals.loginId +'</b>'+'<br /><br />' +'Now that you have an 									account, you can upload,<br />'+'share and access all your content 									wherever you' +' are. To start, upload some files from this device' + 								   ' or log in to www.box.net on your computer.';
		
		this.$.msgBox.showMessage ( { message: signupSuccessMsg,title:"Account Created" } );
		
	},
	
	showUpgradeSuccessMessage: function () {		
	this.$.msgBox.showMessage ( { message:"You now have 50 GB to access and share files from anywhere. If you haven't already, log in to www.box.net on your computer and start uploading files to your account.",title:"You're All Set!" } );
		
	},


	// @protected event handlers...
	
	folderListContainer_pathChange : function () {	
		this.$.header.setFolderPath ( this.$.folderListContainer.getPath () );
		this.$.header.setFolderIds ( this.$.folderListContainer.getFolderPathIds () );		
		this.$.header.setFileName ( this.$.folderListContainer.getFileName () );
		this.$.header.setFileId ( this.$.folderListContainer.getFileId () );
		
		this.$.header.updatePath ();
	},
	
	header_onSearch: function (inSender, inSearchKeyword) {
		this.$.header.setSearchKeyword (null);
		
		var searchView = BoxNet.Widgets.getSearchView ();
		BoxNet.getApplication().openPage (searchView);
		searchView.setSearchKeyword (inSearchKeyword);
	},
	
	header_onSelectFile: function (inSender, inFileId) {
		this.$.folderListContainer.navigateToFilePreview ();		
	},
	
	header_onSelectFolder: function (inSender, inFolderId) {
		this.$.folderListContainer.navigateToFolder (inFolderId);
	},
	
	header_onMainviewLogoTap : function(){
		var folderId = 0;
		this.$.folderListContainer.navigateToFolder (folderId);
	},
	
	openAppMenuHandler: function() {
		this.$.appMenu.open ();
	},	
	closeAppMenuHandler: function () {
		this.$.appMenu.close ();  
	},
	
	// App menu event handlers	
	appMenu_oTap: function (inSender) {
		switch (inSender.key) {
		case 'refresh':
			this.$.folderListContainer.refreshView ();
			break;
			
		case 'email_support':
			BoxNet.getApplication().openEmailSupport ();
			break;
			
		case 'review':
			BoxNet.getApplication().openReviewPage ();
			break;
			
		case 'logout':
			if(BoxNet.getApplication().isConnectionAvailable == null || BoxNet.getApplication							().isConnectionAvailable == false){
				this.$.dlgBox.showMessage ( { message:BoxNet.localizedString('internet_Unavailable'), 													title:"No Internet Connection" } );
			}else{
				this.$.logout_Spinner.show();
				BoxNet.Api.getCall ( BoxNet.Api.logoutUrl (BoxNet.Globals.authToken), 
								this, 'onLogout_Callback');
			}
			break;
			
		case 'preferences':
			this.$.preferencesDlg.openAtCenter ();
			break;
			
		case 'help':			
			this.$.helpDlg.openAtCenter ();
			break;
		}
	},	
	
	helpDlg_onOptionTap: function (inSender, inOptionIndex) {
		switch (inOptionIndex) {
		case 'tour':
			// #TODO: tour integration....
			break;
			
		case 'overview':
			// this.$.overviewVideoDlg.openAtCenter ();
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
	
	preferencesDlg_onOptionTap: function (inSender , inOptionIndex) {
		switch (inOptionIndex) {
		case 'logout':
			//this.$.spinner.show();
			if(BoxNet.getApplication().isConnectionAvailable == null || BoxNet.getApplication							().isConnectionAvailable == false){
				this.$.dlgBox.showMessage ( { message:BoxNet.localizedString('internet_Unavailable'), 													title:"No Internet Connection" } );
			}else{
				this.$.logout_Spinner.show();
				BoxNet.Api.getCall ( BoxNet.Api.logoutUrl (BoxNet.Globals.authToken), 
								this, 'onLogout_Callback');
			}
			break;
			
		case 'login':
			BoxNet.getApplication().openPage (BoxNet.Widgets.getHomePageView());
			break;
			
		case 'overview':
			this.$.overviewVideoDlg.openAtCenter ();
			break;
			
		case 'email_friend':
			BoxNet.getApplication().openEmailFriend ();
			break;
		}
	},
	
	//* BoxNet RESTful API Callbacks
	onLogout_Callback: function (xhr) {
		this.$.logout_Spinner.hide();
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

BoxNet.Widgets.getMainView = function () {
	if (!BoxNet.Widgets._mainView) {
		BoxNet.Widgets._mainView = new BoxNet.Widgets.MainView ();
	}
	return BoxNet.Widgets._mainView;
}
