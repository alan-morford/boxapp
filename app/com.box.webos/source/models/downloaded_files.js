// Map of file Ids and names
//
//

enyo.kind ({
	name: "BoxNet.Models.DownloadedFiles",
	kind: "Component",
	
	constructor: function () {
		this.inherited (arguments);
		var data = localStorage['boxnet.downloadedFiles'];
		this.files = data ? enyo.json.parse(data) : [];
				
		console.log ("List of downloaded files: " + enyo.json.stringify(this.files));
	},
	
	// Checks existence of an item with specified file id.
	itemExists: function (fileId) {
		for (var key in this.files) {
			if (this.files[key].fileId == fileId) {				
				return true;
			}
		}
		return false;
	},
	
	// Checks existence of an item with specified file name.
	itemExistsWithFileName: function (fileName) {
		for (var key in this.files) {
			if (this.files[key].fileName == fileName) {				
				return true;
			}
		}
		return false;
	},
	
	// Returns an item with specified file id.
	getItem: function (fileId) {
		for (var key in this.files) {
			if (this.files[key].fileId == fileId) {
				return this.files[key];
			}
		}
	},	
	
	// Adds an item in the map. Item with same fileId is replaced.
	addItem: function (fileId, fileName) {
		this.removeItem (fileId);
		this.files.push ({
			fileId: fileId,
			fileName: fileName
		});
		localStorage['boxnet.downloadedFiles'] = enyo.json.stringify (this.files);
		
		console.log ("Adding new entry to the downloaded files model.");
		console.log ( enyo.json.stringify(this.files) );		
	},
	
	// Removes an item from the map by file id
	removeItem: function (fileId) {
		for (var key in this.files) {
			if (this.files[key].fileId == fileId) {
				enyo.remove (this.files[key], this.files);
				return true;
			}
		}
		localStorage['boxnet.downloadedFiles'] = enyo.json.stringify (this.files);
	},
	
	// Removes an item from the map by file name
	removeItemWithFileName: function (fileName) {	
		for (var key in this.files) {
			if (this.files[key].fileName == fileName) {
				enyo.remove (this.files[key], this.files);
				return true;
			}
		}
		localStorage['boxnet.downloadedFiles'] = enyo.json.stringify (this.files);
	},
	
	// Removes all items in the map
	removeAllItems: function () {
		this.files = [];
		localStorage['boxnet.downloadedFiles'] = enyo.json.stringify (this.files);
	}
});

BoxNet.Models.getDownloadedFiles = function () {
	if (!BoxNet.Models._downloadedFiles) {
		BoxNet.Models._downloadedFiles = new BoxNet.Models.DownloadedFiles ();
	}
	return BoxNet.Models._downloadedFiles;
}