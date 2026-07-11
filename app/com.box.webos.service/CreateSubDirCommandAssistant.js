var CreateDirCommandAssistant = function() {
}

// Creates a folder
CreateDirCommandAssistant.prototype.run = function(future) {  
	console.log ("CreateDir Arguments: " + JSON.stringify(this.controller.args));

	var args = this.controller.args;
	
	// check if path arg is missing...
	if (!('path' in args))
		return;

	// check if directory exists before we create it.
	// Since, no function exists for this in the fs lib,
	// we depend upon readdir () function instead.
	fs.readdir (args.path, function(err, files) {
		if (err) {
			console.log ('dir: ' + args.path + ' already exists.');
		} else {
		
			//var argspath= args.path; 	
			// create the directory
			fs.mkdirSync (args.path, 0666);
			//fs.mkdirSync (args.path/, 0666);
			console.log ('dir: ' + args.path + ' created.');
		}
	});
	
	// return the result
	future.result = {
		returnValue: true,
		contextInfo: 'contextInfo' in args ? args.contextInfo : null
	};
}