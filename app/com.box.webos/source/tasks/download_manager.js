/**
 * @file:	download_manager.js
 *
 * Bal Bahadur Chettri
 *
 * Asynchronous file download manager..
 */

enyo.kind ({
	name: "BoxNet.Tasks.DownloadManager",
	kind: enyo.Component,
	
	components:[
		
		
		{ name: "dashboard",
		  kind: "BoxNet.Dashboard",
		  layers: null
		},
				
		{
			name:		"boxSrvc",
			kind:		enyo.PalmService,
			service:	BoxNet.BOX_NET_SERVICE			
		}
	],

	published: {
		eventTarget: null
	},
	
	events: {
		onDownloadStart: "",
		onDownloadComplete: "",
		onDownloadProgress: ""
	},
	
	constructor: function () {
		this.inherited (arguments);
		
		// download items array initialy empty...
		this.downloads = [];
	},
	
	create: function () {
		this.inherited (arguments);
	},
	
		
	// checks if download already exists in the list
	downloadExists: function (fileId) {
		for (var key in this.downloads) {
			if ( this.downloads[key].fileId == fileId)
				return true;
		}
		return false;
	},
	
	// get download item from specified file id
	getDownloadItem: function (fileId) {
		for (var key in this.downloads) {
			if ( this.downloads[key].fileId == fileId)
				return this.downloads[key];
		}
		console.log ('Download item not found for fileId: ' + fileId);
	},
	
	addDownloadToFolder: function (fileId, fileName, folderId, parentFolderName, fileSize) {
		var folderMap = BoxNet.Models.getFolderMap ();

		if ( folderMap.folderExists (folderId) ) {
			this.addDownload ( fileId, fileName, folderMap.getFolderName(folderId), fileSize );
		} else {
			var dt = new Date ();
			var folderName = parentFolderName + '_' + dt.getTime ();

			// create the directory first... and download...
			console.log ('invoking CreateDir ');
			this.$.boxSrvc.call (
				{
					path: BoxNet.DOWNLOAD_PATH + folderName,
					contextInfo: {
						'fileId': fileId,
						'fileName':	fileName,
						'folderId':	folderId,
						'folderName': folderName,
						'fileSize': fileSize
					}
				},
				{
					method: 'CreateDir',
					onSuccess: 'boxSrvcSuccess',
					onFailure: 'boxSrvcFailure'
				}
			);
		}
	},
	
	// adds a new download...
	addDownload: function (fileId, fileName, folderName, fileSize) {
		console.log ('Downloading: ' + fileId + ', ' + fileName + ', ' + folderName);
		this.$.boxSrvc.call (
			{ message: 'addDownload called: fileId=' + fileId + ' fileName=' + fileName +
			           ' folderName=' + folderName },
			{ method: 'AppendLog' }
		);

		// check if file with specified id is already in our list
		if (this.downloadExists (fileId)) {
			console.warn ('File with id: ' + fileId + ' already in the download list...');
			return;
		}

		// create a new download items...
		var downloadItem = {
			fileId: fileId,
			fileName: fileName
		};
		
		// create the initialize the underlying downloder
		var downloader = new BoxNet.Utils.FileDownloader ();
		downloader.fileId = fileId;
		downloader.setSourceURI (BoxNet.Api.downloadUrl (BoxNet.Globals.authToken, fileId));
		downloader.setDestDir (BoxNet.DOWNLOAD_PATH + folderName + '/');
		downloader.setDestFileName (this.makeDownloadFileName(fileId,fileName));
		downloader.setExpectedSize (fileSize || null);

		// sink events from the downloader
		downloader.setEventTarget (this);
		downloader.onDownloadStarted = 'downloadStarted';
		downloader.onDownloadCompleted = 'downloadCompleted';
		downloader.onUpdateProgress = 'downloadProgress';
		
		downloadItem.downloader = downloader;
		this.downloads.push (downloadItem);
		
		// webOS pattern: the banner pops to alert; the dashboard persists in the
		// notification bar as the reminder. Fire both.
		enyo.windows.addBannerMessage("Downloading…", "{}", "images/ic_download.png");

		var str = fileName + " is Saving";
		var downloadingLayer = {
			title: "Saving...",
			text:  str,
			icon:  "images/ic_download.png"
		};
		this.$.dashboard.setLayers([downloadingLayer]);

		downloader.startDownload ();
		return this.$.downloader;
	},
	
	// removes a download item from the list
	removeDownload: function (fileId) {
		for (var key in this.downloads) {
			if (this.downloads [key].fileId == fileId) {
				console.log ('Download item: ' + this.downloads [key].fileId + ' removed...');

				enyo.remove (this.downloads [key], this.downloads);
				return true;
			}
		}
		
		console.warn ('Download item with file id ' + fileId + ' not found.');
	},
	
	// @event handlers...
	
	downloadStarted: function (inSender) {
		var downloadItem = this.getDownloadItem (inSender.fileId);
		console.log ('Download of file:' + downloadItem.fileName + 
					 ' id: ' + downloadItem.fileId + ' started...');
		
		BoxNet.fireEvent (this, this.onDownloadStart, downloadItem);
	},
	
	downloadCompleted: function (inSender) {




		var downloadItem = this.getDownloadItem (inSender.fileId);

		BoxNet.fireEvent (this, this.onDownloadProgress, downloadItem);

		var ok   = (inSender.getStatus() === 'completed');
		var name = downloadItem.fileName;

		if (ok) {
			// Banner pops; dashboard persists. Detail to the console.
			enyo.windows.addBannerMessage("Saved", "{}", "images/ic_status_check.png");
			this.$.dashboard.setLayers([{ title: "Saved", text: name + " Successfully Saved",
			                              icon: "images/ic_status_check.png" }]);
			enyo.log('download ok: ' + name + ' id=' + downloadItem.fileId +
			         ' bytes=' + downloadItem.downloader.getAmountReceived());
		} else {
			// Failure wasn't wired to the Dashboard before — clear the "Saving..."
			// layer and show a short banner; full reason to the console.
			this.$.dashboard.setLayers([]);
			var reason = downloadItem.downloader.getResultReason
			           ? downloadItem.downloader.getResultReason() : 'download failed';
			enyo.windows.addBannerMessage("Download failed", "{}", "images/ic_download.png");
			enyo.warn('download failed: ' + name + ' id=' + downloadItem.fileId + ' reason=' + reason);
		}

		// Temporary diagnostic: the downloader reporting "completed" only means
		// the HTTP transaction finished, not that the saved content is valid
		// (e.g. Box's download URL 302-redirects to a pre-signed CDN url, and
		// if that redirect isn't followed correctly the "file" could just be a
		// redirect stub). Check the actual on-disk size against what the
		// downloader itself reported it received.
		var fullPath = downloadItem.downloader.getDestDir() + downloadItem.downloader.getDestFileName();
		this.$.boxSrvc.call (
			{ message: 'Download diagnostic: file=' + fullPath +
			           ' reportedTotal=' + downloadItem.downloader.getTotalSize() +
			           ' reportedReceived=' + downloadItem.downloader.getAmountReceived() },
			{ method: 'AppendLog' }
		);
		this.$.boxSrvc.call (
			{ path: fullPath },
			{ method: 'GetFileSize',
			  onSuccess: enyo.bind(this, function (inSender2, inResp2) {
				  this.$.boxSrvc.call(
					  { message: 'Download diagnostic: actual on-disk size for ' + fullPath +
					             ' = ' + inResp2.size },
					  { method: 'AppendLog' }
				  );
			  }),
			  onFailure: enyo.bind(this, function (inSender2, inResp2) {
				  this.$.boxSrvc.call(
					  { message: 'Download diagnostic: GetFileSize FAILED for ' + fullPath +
					             ' = ' + JSON.stringify(inResp2) },
					  { method: 'AppendLog' }
				  );
			  })
			}
		);

		// and an entry in the downloaded files model for this file
		if (downloadItem.downloader.getStatus() == 'completed') {
			BoxNet.Models.getDownloadedFiles().addItem (downloadItem.fileId,
														downloadItem.fileName);
		}

		BoxNet.fireEvent (this, this.onDownloadComplete, downloadItem);

		// remove the download item when download completes
		this.removeDownload (downloadItem.fileId);
	},
	
	downloadProgress: function (inSender) {
		var downloadItem = this.getDownloadItem (inSender.fileId);
		BoxNet.fireEvent (this, this.onDownloadProgress, downloadItem);
	},
	
	makeDownloadFileName: function (fileId, fileName) {
		return fileName;
	},
	
	boxSrvcSuccess: function (inSender, inResponse) {
		console.log ( 'Box service succeeded. Response: ' + enyo.json.stringify(inResponse) );		
		
		if (inResponse.returnValue == true) {		
			// get context info
			var context = inResponse.contextInfo;			
			var fileId = context.fileId;
			var fileName = context.fileName;
			var folderId = context.folderId;
			var folderName = context.folderName;
			var fileSize = context.fileSize;

			// add the new flder to our folder map.
			var folderMap = BoxNet.Models.getFolderMap ();
			folderMap.addFolder (folderId, folderName);

			// begin the download in the new folder.
			this.addDownload (fileId, fileName, folderName, fileSize);
		} else {
			// #TODO: show error message: error creating folder
		}
	},
	
	boxSrvcFailure: function (inSender, err) {
		console.log ( 'Box service failed: ' + enyo.json.stringify(err) );
	}
});

// returns the shared download manager
BoxNet.Tasks.getDownloadManager = function () {
	if (!BoxNet.Tasks._downloadManager) {
		BoxNet.Tasks._downloadManager = new BoxNet.Tasks.DownloadManager ();
		console.log ('Download manager created...');
	}
	return BoxNet.Tasks._downloadManager;
}
