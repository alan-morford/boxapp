// File upload dialog...

enyo.kind ({
	name:				'BoxNet.Widgets.FileUploadDialog',
	kind:				enyo.Popup,
	className:          "fileUploadDialog",
	modal:				true,
	dismissWithClick:	false,
	layoutKind:			'VFlexLayout',
	width:				'600px',
	height:				'500px',
	
	components:[
		//* UI components...
		{ kind: "Header", className: "headerUpload", content: 'Upload file/folder' },
		{ name:	'statusText', className: "headerStatusText" },
		{ name: 'closeButton', kind: 'Button', className: "closeBtn", showing:false, caption:"Close", 
		  onclick: 'closeButton_Tapped' },
		  
		//* Service components...
		{
			name: "uploadSrvc",
			kind: enyo.PalmService,
			service: "palm://com.palm.downloadmanager/",
			method: 'upload',
			onSuccess: "uploadSrvc_Success",
			onFailure: "uploadSrvc_Failure",
			subscribe: true
		}
	],
		
	published: {
		// Event delegate...
		eventTarget: null,
		
		// Path to the local file to be uploaded.
		filePath: null,
		
		// Id of the parent folder where the file will be uploaded.
		parentFolderId: null
	},
	
	// events
	events: {
		//* File upload was cancelled by user action.
		onUploadCancel: "",
		
		//* File upload was completed succesfully.
		onUploadComplete: "",
		
		//* Error occured during the upload.
		onUploadError: ""
	},
	
	//* Property changes...
	
	// Update the file name, title, extension and contentType
	// from the file path whenever it is set.	
	filePathChanged: function () 
	{
		// #todo: determine path separator in a more robust way
		// or have it declared in the constants.js module
		var PATH_SEPARATOR = '/';
		
		var EXTENSION_SEPARATOR = '.';
		
		// default MIME type to use
		var DEF_MIME_TYPE = 'application/octet-stream';
				
		// search for the last path separator from the file path
		// e.g. /media/internal/downloads/boxnet/test.txt; / before test.txt
		var index = this.filePath.lastIndexOf (PATH_SEPARATOR);
		
		// extract the file name
		this.fileName = index > 0 ? this.filePath.substr(index + 1) : this.filePath;
		
		// Extract the file title and extension from the file name
		index = this.fileName.lastIndexOf (EXTENSION_SEPARATOR);
		
		if (index > 0) {
			this.fileTitle = this.fileName.substr (0, index);
			this.fileExtension = this.fileName.substr (index + 1);
		} else {
			this.fileTitle = this.fileName;
			this.fileExtension = null;
		}
		
		// make content type of the file based on its extension
		this.contentType = 	this.fileExtension
							? BoxNet.Utils.getMimeType (this.fileExtension) 
							: DEF_MIME_TYPE;
	},
	
	//* Overrides...
	
	constructor: function () {
		this.inherited (arguments);
		
		this.fileName = null;
		this.fileTitle = null;
		this.fileExtension = null;
		this.contentType = null;
	},
	
	create: function () {
		this.inherited (arguments);
		
		// init controls.
	},
	
	openAtCenter: function () {
		// Reset controls
		this.$.statusText.setContent ('');
		this.$.closeButton.hide ();
		
		this.inherited (arguments);
	},
	
	//* @protected methods...
	
	//* Starts the upload process. Must call this after settings the 
	//  upload parameters.
	startUpload: function () {
		this.$.statusText.setContent ('Uploading ' + this.fileName);
		console.log ('Uploading ' + this.fileName);
		
		var URL = BoxNet.Api.uploadUrl (BoxNet.Globals.authToken, this.parentFolderId);
		// alert ('uploading to: ' + URL);
		
		this.$.uploadSrvc.call ({
			fileName:		this.filePath,
			url:			URL,
			fileLabel:		this.fileName,
			contentType:	this.contentType
		});
	},

	//* Event handlers...
	
	closeButton_Tapped: function () {
		this.close ();
	},

	//* Service callbacks...
	uploadSrvc_Success: function (inSender, inResp) {
		console.log ( enyo.json.stringify(inResp) );
		
		// check for success or failure...
		if ('returnValue' in inResp && inResp.returnValue == false) {
			this.$.closeButton.show ();
			
			this.$.statusText.setContent ('File upload service failed.');
			BoxNet.fireEvent (this, this.onUploadError);
			return;
		}

		// check for completion...
		if ('completed' in inResp && inResp.completed == true) {
			this.$.closeButton.show ();
			
			var flagSuccess = false;
			var errorMessage = null;
			
			// parse response
			var responseXML = new DOMParser().parseFromString (inResp.responseString, "text/xml");				
			var response = BoxNet.Api.parseUploadResponse (responseXML);
			
			// check API response for success or failure
			if (response.status == 'upload_ok') {
				if (response.files.length == 1 && response.files[0].error == undefined)
					flagSuccess = true;					
				else {
					if (response.files.length == 1)
						errorMessage = response.files[0].error;
					else
						errorMessage = 'File upload failed.'
				}
			} else {
				errorMessage = response.status;
			}
			
			// fire event...
			if (flagSuccess) {
				this.$.statusText.setContent ('File upload successfully.');
				BoxNet.fireEvent (this, this.onUploadComplete);
			} else {
				this.$.statusText.setContent ('File upload failed: ' + errorMessage);
				BoxNet.fireEvent (this, this.onUploadError, errorMessage);
			}
		}
		else
		{
			// show progress...
			this.$.statusText.setContent ('Uploading...' + this.fileName);
		}
	},	
	
	uploadSrvc_Failure: function (inSender, inResp) {
		var res = enyo.json.stringify(inResp);
		console.log ('FileUploader failed.' + res);

		this.$.closeButton.show ();
		BoxNet.fireEvent (this, this.onUploadError);
	}
});
