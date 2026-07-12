// File upload manager.
//
// Uploads via the service's CurlUpload command (a spawned curl process)
// instead of:
//  - the native 'palm://com.palm.downloadmanager' service (confirmed via
//    boxlog.txt diagnostics to have a broken/outdated TLS stack), or
//  - an XHR + manually-built multipart body tried first (worked for the
//    actual HTTP transaction, but reading the file via the service's
//    ReadFile command and passing multi-KB/MB content back as a string
//    appears to hit an undocumented Luna Bus IPC payload size limit — the
//    read completed correctly every time, but the app-side callback never
//    arrived).
//
// curl's -F multipart handling reads the file straight from disk in
// libcurl's own C code, so only small metadata (url, auth token, file path,
// attributes JSON) ever crosses the IPC boundary — never the file content.

enyo.kind ({
	name: "BoxNet.Tasks.UploadManager",
	kind: enyo.Component,
	components:[

				{
					name: "logSrvc",
					kind: enyo.PalmService,
					service: BoxNet.BOX_NET_SERVICE
				},

				{
					name: "curlUploadSrvc",
					kind: enyo.PalmService,
					service: BoxNet.BOX_NET_SERVICE,
					method: 'CurlUpload',
					subscribe: true,
					onSuccess: 'curlUploadSuccess',
					onFailure: 'curlUploadFailure'
				},

				{
				name: "dashboard",
		  		kind: "BoxNet.Dashboard",
		  		layers: null
				}
	],

	published: {
		// Event delegate...
		eventTarget: null,

		// Path to the local file to be uploaded.
		filePath: null,

		// Id of the parent folder where the file will be uploaded.
		parentFolderId: null,

		//Name of the selected file

		selectedFileName: null,

		uploadFileArrayObj: [],
		failedFileArray: [],

		// filename: /media/internal/wallpapers/07.jpg
		currentUploadingIndex:null,

		//target type

		targetType: null

	},


	// events
	events: {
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


	initialiseUpload: function(){
		console.log("initialiseUpload");
		console.log("Before failedFileArray:" +this.failedFileArray.length);
		this.failedFileArray =[];
		console.log("After failedFileArray:" +this.failedFileArray.length);
		this.currentUploadingIndex = 0;
		var str = "Uploading  " +this.uploadFileArrayObj[this.currentUploadingIndex].fileName;

		enyo.windows.addBannerMessage("Uploading…", "{}", "images/ic_status_upload.png");
		var uploadingLayer = {
                title: "Uploading...",
                text: str,
                icon: "images/ic_status_upload.png"
        };
        this.$.dashboard.setLayers([uploadingLayer]);
		this.setFilePath(this.uploadFileArrayObj[this.currentUploadingIndex].localFilePath);
		this.startUpload();


	},
	//* @protected methods...

	// Temporary diagnostic: appends a line to /media/internal/boxlog.txt via
	// the service, since this device has no accessible console.
	_log: function (msg) {
		this.$.logSrvc.call({ message: msg }, { method: 'AppendLog' });
	},

	//* Starts the upload process. Must call this after settings the
	//  upload parameters.
	startUpload: function () {
		var item = this.uploadFileArrayObj[this.currentUploadingIndex];
		var URL;

		if (item.isParentId == true) {
			if (item.replace == true) {
				URL = BoxNet.Api.uploadUrl (BoxNet.Globals.authToken, item.parentID);
			} else {
				URL = BoxNet.Api.uploadUrlWithNewFileName (BoxNet.Globals.authToken, item.parentID, 1);
			}
		} else {
			URL = BoxNet.Api.uploadUrlWithOverwrite (BoxNet.Globals.authToken, item.filedId,
			                                          encodeURIComponent(item.fileName));
		}

		// Box v2 requires multipart upload with an 'attributes' JSON part
		var uploadAttributes = JSON.stringify({
			name:   item.fileName || this.fileName,
			parent: { id: item.parentID || this.parentFolderId || '0' }
		});

		this._log('startUpload (curl): url=' + URL + ' filePath=' + this.filePath +
		          ' contentType=' + this.contentType + ' attributes=' + uploadAttributes +
		          ' authTokenPresent=' + !!BoxNet.Globals.authToken);

		this._curlRequest = this.$.curlUploadSrvc.call({
			url: URL, localPath: this.filePath, authToken: BoxNet.Globals.authToken,
			fileName: item.fileName || this.fileName, contentType: this.contentType,
			attributes: uploadAttributes
		});
	},

	curlUploadSuccess: function (inSender, inResp) {
		this._log('startUpload: CurlUpload response: ' + enyo.json.stringify(inResp));

		// First response is just the subscription ack — ignore, wait for
		// the real result (identified by having responseText/error).
		if (inResp && inResp.subscribed) return;

		this._stopCurlRequest();
		this._handleUploadResponse(inResp && inResp.responseText);
	},

	curlUploadFailure: function (inSender, inResp) {
		this._log('startUpload: CurlUpload FAILED: ' + enyo.json.stringify(inResp));
		this._stopCurlRequest();
		this._advanceAfterUpload(false);
	},

	_stopCurlRequest: function () {
		if (this._curlRequest) {
			this._curlRequest.destroy();
			this._curlRequest = null;
		}
	},

	_handleUploadResponse: function (responseText) {
		var response = BoxNet.Api.parseUploadResponse(responseText);
		var flagSuccess = (response.status == 'upload_ok' &&
		                   response.files.length == 1 &&
		                   response.files[0].error == undefined);

		if (flagSuccess) {
			this._log('startUpload: Box-reported size=' + response.files[0].size);

			enyo.windows.addBannerMessage("Uploaded", "{}", "images/ic_status_check.png");
			var uploadedLayer = {
                title: "Uploaded",
                text:  "1 file Successfully Uploaded",
               	icon: "images/ic_status_check.png"
       		};
       		this.$.dashboard.setLayers([uploadedLayer]);
		} else {
			enyo.windows.addBannerMessage("Upload failed", "{}", "images/ic_status_upload.png");
			this.$.dashboard.pop();
		}

		this._advanceAfterUpload(flagSuccess);
	},

	// Moves to the next file in the batch, or fires onUploadComplete once
	// the last one is done. Consolidates what used to be four near-identical
	// copies of this branching logic in the native-service success handler.
	_advanceAfterUpload: function (success) {
		if (!success) {
			this.failedFileArray.push(this.uploadFileArrayObj[this.currentUploadingIndex]);
		}

		if (this.currentUploadingIndex == (this.uploadFileArrayObj.length - 1)) {
			BoxNet.fireEvent (this, this.onUploadComplete, this.failedFileArray);
			return;
		}

		this.currentUploadingIndex = this.currentUploadingIndex + 1;
		this.setFilePath(this.uploadFileArrayObj[this.currentUploadingIndex].localFilePath);
		this.startUpload();
	}
});

BoxNet.Tasks.getUploadManager = function () {
	if (!BoxNet.Tasks._uploadManager) {
		BoxNet.Tasks._uploadManager = new BoxNet.Tasks.UploadManager();
		//console.log ('Upload manager created...');
	}
	return BoxNet.Tasks._uploadManager;
}
