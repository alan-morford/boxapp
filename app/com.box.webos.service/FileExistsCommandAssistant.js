var FileExistsCommandAssistant = function() {
}

// Checks for an existence of a file
FileExistsCommandAssistant.prototype.run = function(future) {  
	console.log ("CreateDir Arguments: " + JSON.stringify(this.controller.args));

	var args = this.controller.args;
	
	// check if path arg is missing...
	if (!('path' in args) | !('fileName' in args))
		return;

	// get dir list and scan for file name
	fs.readdir (args.path, function(err, files) {
		if (err) return;
		
		// create the directory
		for (var i=0; i < files.length; i++) {
			if ( files[i] == args.fileName ) {
				// return the result
				future.result = {
					exists: true,
					contextInfo: 'contextInfo' in args ? args.contextInfo : null
				};
				return;
			}
		}
		
		// return the result
		future.result = {
			exists: false,
			contextInfo: 'contextInfo' in args ? args.contextInfo : null
		};
	});		
}