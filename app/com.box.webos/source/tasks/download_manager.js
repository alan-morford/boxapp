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

		// Multi-file download (folder list select mode, see
		// queueDownloads): files still waiting, and the running batch's
		// progress ({ total, done, failed:[names], current:fileId }), or null.
		this.queue = [];
		this.batch = null;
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
	
	// Asks the service which of these file names are already in
	// DOWNLOAD_PATH. inCallback(existingNames) — [] if none, or if the check
	// itself failed (the download then just goes ahead, as before).
	// (Enyo 1.0's PalmService only dispatches replies to a method NAME on its
	// owner, never to a function, so the callback is matched up by id.)
	findExisting: function (inFileNames, inCallback) {
		this._findSeq = (this._findSeq || 0) + 1;
		this._findCallbacks = this._findCallbacks || {};
		this._findCallbacks[this._findSeq] = inCallback;
		this.$.boxSrvc.call (
			{ path: BoxNet.DOWNLOAD_PATH.replace (/\/$/, ''), fileNames: inFileNames,
			  contextInfo: { findId: this._findSeq } },
			{ method: 'FileExists', onSuccess: 'findExistingSuccess', onFailure: 'findExistingFailure' }
		);
	},

	findExistingSuccess: function (inSender, inResp) {
		var id = inResp && inResp.contextInfo && inResp.contextInfo.findId;
		this.findExistingDone (id, (inResp && inResp.existing) || []);
	},

	findExistingFailure: function (inSender, inResp) {
		console.warn ('findExisting failed: ' + enyo.json.stringify (inResp));
		var id = inResp && inResp.contextInfo && inResp.contextInfo.findId;
		this.findExistingDone (id, []);
	},

	findExistingDone: function (inId, inExisting) {
		var cbs = this._findCallbacks || {};
		var cb = cbs[inId];
		if (!cb) {
			// no id back (the failure reply may not carry contextInfo): the
			// oldest outstanding request is the one that answered
			for (var k in cbs) { inId = k; cb = cbs[k]; break; }
		}
		if (!cb) return;
		delete cbs[inId];
		cb (inExisting);
	},

	// Kept for its callers: every file now goes to DOWNLOAD_PATH itself
	// (folderId/folderName no longer matter). The service's CurlDownload
	// creates DOWNLOAD_PATH if it's missing.
	addDownloadToFolder: function (fileId, fileName, folderId, parentFolderName, fileSize) {
		this.addDownload (fileId, fileName, fileSize);
	},

	// adds a new download...
	addDownload: function (fileId, fileName, fileSize) {
		console.log ('addDownload called: fileId=' + fileId + ' fileName=' + fileName);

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
		downloader.setDestDir (BoxNet.DOWNLOAD_PATH);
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
		// notification bar as the reminder. Fire both. (A file that is part
		// of a multi-file download has the batch's own notifications instead.)
		if (!this.isBatchItem (fileId)) {
			enyo.windows.addBannerMessage("Downloading…", "{}", BoxNet.NOTIFY_BANNER_ICON);

			var str = fileName + " is Saving";
			var downloadingLayer = {
				title: "Saving...",
				text:  str,
				icon:  BoxNet.NOTIFY_ICON
			};
			this.$.dashboard.setLayers([downloadingLayer]);
		}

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
		var inBatch = this.isBatchItem (downloadItem.fileId);

		if (inBatch) {
			// the batch reports once at the end; just log this one
			if (ok) {
				enyo.log('download ok: ' + name + ' id=' + downloadItem.fileId +
				         ' bytes=' + downloadItem.downloader.getAmountReceived());
			} else {
				enyo.warn('download failed: ' + name + ' id=' + downloadItem.fileId + ' reason=' +
				          (downloadItem.downloader.getResultReason ? downloadItem.downloader.getResultReason() : 'download failed'));
			}
		} else if (ok) {
			// Banner pops; dashboard persists. Detail to the console.
			enyo.windows.addBannerMessage("Saved", "{}", BoxNet.NOTIFY_BANNER_ICON);
			this.$.dashboard.setLayers([{ title: "Saved", text: name + " Successfully Saved",
			                              icon: BoxNet.NOTIFY_ICON }]);
			enyo.log('download ok: ' + name + ' id=' + downloadItem.fileId +
			         ' bytes=' + downloadItem.downloader.getAmountReceived());
		} else {
			// Failure wasn't wired to the Dashboard before — clear the "Saving..."
			// layer and show a short banner; full reason to the console.
			this.$.dashboard.setLayers([]);
			var reason = downloadItem.downloader.getResultReason
			           ? downloadItem.downloader.getResultReason() : 'download failed';
			enyo.windows.addBannerMessage("Download failed", "{}", BoxNet.NOTIFY_BANNER_ICON);
			enyo.warn('download failed: ' + name + ' id=' + downloadItem.fileId + ' reason=' + reason);
		}

		// Temporary diagnostic: the downloader reporting "completed" only means
		// the HTTP transaction finished, not that the saved content is valid
		// (e.g. Box's download URL 302-redirects to a pre-signed CDN url, and
		// if that redirect isn't followed correctly the "file" could just be a
		// redirect stub). Check the actual on-disk size against what the
		// downloader itself reported it received.
		var fullPath = downloadItem.downloader.getDestDir() + downloadItem.downloader.getDestFileName();
		console.log ('Download diagnostic: file=' + fullPath +
		             ' reportedTotal=' + downloadItem.downloader.getTotalSize() +
		             ' reportedReceived=' + downloadItem.downloader.getAmountReceived());
		this.$.boxSrvc.call (
			{ path: fullPath },
			{ method: 'GetFileSize',
			  onSuccess: enyo.bind(this, function (inSender2, inResp2) {
				  console.log ('Download diagnostic: actual on-disk size for ' + fullPath +
				               ' = ' + inResp2.size);
			  }),
			  onFailure: enyo.bind(this, function (inSender2, inResp2) {
				  console.log ('Download diagnostic: GetFileSize FAILED for ' + fullPath +
				               ' = ' + JSON.stringify(inResp2));
			  })
			}
		);

		// and an entry in the downloaded files model for this file
		if (downloadItem.downloader.getStatus() == 'completed') {
			// one folder for everything: whatever Box file was saved under this
			// name before has just been replaced, so it's no longer "Saved"
			var downloaded = BoxNet.Models.getDownloadedFiles ();
			while (downloaded.removeItemWithFileName (downloadItem.fileName)) {}
			downloaded.addItem (downloadItem.fileId, downloadItem.fileName);
		}

		BoxNet.fireEvent (this, this.onDownloadComplete, downloadItem);

		// remove the download item when download completes
		this.removeDownload (downloadItem.fileId);

		// multi-file download: on to the next file
		if (inBatch) {
			this.batchItemDone (ok, name);
		}
	},

	// ── Multi-file download ──────────────────────────────────────
	// Downloads the files one after another rather than all at once: one
	// curl process at a time, all into DOWNLOAD_PATH.
	// items: [{ fileId, fileName, folderId, folderName, fileSize }]
	queueDownloads: function (items) {
		var starting = !this.batch;
		if (starting) {
			this.batch = { total: 0, done: 0, failed: [], current: null };
		}
		for (var i = 0; i < items.length; i++) {
			if (this.downloadExists (items[i].fileId) || this.isQueued (items[i].fileId))
				continue;
			this.queue.push (items[i]);
			this.batch.total++;
		}
		console.log ('queueDownloads: +' + items.length + ' queued=' + this.queue.length +
		             ' total=' + this.batch.total);

		if (starting) {
			if (this.batch.total === 0) {
				this.batch = null;
				return;
			}
			enyo.windows.addBannerMessage("Downloading " + this.batch.total +
				(this.batch.total == 1 ? " file…" : " files…"), "{}", BoxNet.NOTIFY_BANNER_ICON);
			this.startNextQueued ();
		} else {
			this.showBatchLayer ();
		}
	},

	isQueued: function (fileId) {
		for (var i = 0; i < this.queue.length; i++) {
			if (this.queue[i].fileId == fileId) return true;
		}
		return false;
	},

	isBatchItem: function (fileId) {
		return !!(this.batch && this.batch.current == fileId);
	},

	startNextQueued: function () {
		var item = this.queue.shift ();
		while (item && this.downloadExists (item.fileId)) {
			// already being downloaded from its preview pane
			this.batch.done++;
			item = this.queue.shift ();
		}
		if (!item) {
			this.finishBatch ();
			return;
		}
		this.batch.current = item.fileId;
		this.batch.currentName = item.fileName;
		this.showBatchLayer ();
		this.addDownloadToFolder (item.fileId, item.fileName, item.folderId, item.folderName, item.fileSize);
	},

	batchItemDone: function (ok, name) {
		if (!this.batch) return;
		this.batch.done++;
		if (!ok) this.batch.failed.push (name);
		this.batch.current = null;
		this.startNextQueued ();
	},

	showBatchLayer: function () {
		var b = this.batch;
		this.$.dashboard.setLayers([{
			title: "Saving " + Math.min (b.done + 1, b.total) + " of " + b.total,
			text:  b.currentName || "",
			icon:  BoxNet.NOTIFY_ICON
		}]);
	},

	finishBatch: function () {
		var b = this.batch;
		this.batch = null;
		if (!b) return;
		var saved = b.done - b.failed.length;
		var files = function (n) { return n + (n == 1 ? " file" : " files"); };
		console.log ('finishBatch: saved=' + saved + ' failed=' + b.failed.length + ' total=' + b.total);

		if (b.failed.length === 0) {
			enyo.windows.addBannerMessage("Saved " + files (saved), "{}", BoxNet.NOTIFY_BANNER_ICON);
			this.$.dashboard.setLayers([{ title: "Saved " + files (saved),
			                              text: "Saved to " + BoxNet.DOWNLOAD_PATH.replace (/\/$/, ''),
			                              icon: BoxNet.NOTIFY_ICON }]);
		} else {
			enyo.windows.addBannerMessage("Saved " + saved + " of " + files (b.total), "{}",
			                              BoxNet.NOTIFY_BANNER_ICON);
			this.$.dashboard.setLayers([{ title: "Saved " + saved + " of " + files (b.total),
			                              text: "Failed: " + b.failed.join (", "),
			                              icon: BoxNet.NOTIFY_ICON }]);
		}
	},
	
	downloadProgress: function (inSender) {
		var downloadItem = this.getDownloadItem (inSender.fileId);
		BoxNet.fireEvent (this, this.onDownloadProgress, downloadItem);
	},
	
	makeDownloadFileName: function (fileId, fileName) {
		return fileName;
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
