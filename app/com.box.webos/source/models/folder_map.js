// folder_map.js
//
var _FOLDER_MAP_KEY = 'boxnet.folderMap';

enyo.kind ({
	name: "BoxNet.Models.FolderMap",
	kind: "Component",
	
	constructor: function () {
		this.inherited (arguments);

		var mapData = localStorage[_FOLDER_MAP_KEY];		
		
		if ( mapData == undefined) {
			this.map = { };
		} else {
			this.map = enyo.json.parse (mapData);
		}
		
		// this.map = {};
		
		console.log ('folder map:' + this.map);
	},
	
	// Checks existence of a folder with specified id.
	folderExists: function (folderId) {
		return (folderId in this.map ? true : false);
	},

	// Returns the local folder name for folder id.
	getFolderName: function (folderId) {
		return this.folderExists(folderId) ? this.map[folderId] : null;
	},	
	
	// Adds an item in the map. Item with same fileId is replaced.
	addFolder: function (folderId, folderName) {
		try {
			this.map[folderId] = folderName;
			var data = enyo.json.stringify (this.map);			
			localStorage[_FOLDER_MAP_KEY] = data;			
			console.log ( 'map data: ' + enyo.json.stringify(localStorage[_FOLDER_MAP_KEY]) );
		} catch (e) {
			console.log ('addFolder: ' + e);
		}
	},
	
	// Removes an item from the map by file id
	removeFolder: function (folderId) {
		if (this.folderExists(folderId)) {
			delete this.map[folderId];
		}
		localStorage[_FOLDER_MAP_KEY] = enyo.json.stringify (this.map);
	},
	
	// Removes all items in the map
	clear: function () {
		this.map = {};
		localStorage[_FOLDER_MAP_KEY] = enyo.json.stringify (this.map);
	}	
});

// Returns the folder map
BoxNet.Models.getFolderMap = function () {
	if (!BoxNet.Models._folderMap) {
		BoxNet.Models._folderMap = new BoxNet.Models.FolderMap ();
	}
	return BoxNet.Models._folderMap;
}