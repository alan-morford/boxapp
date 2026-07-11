var GetDirListCommandAssistant = function() {
	console.log ("GetDirListCommandAssistant created...");
}

// Returns the directory list for specified folder path
GetDirListCommandAssistant.prototype.run = function(future) {  
	console.log ("GetDirListCommandAssistant called...");
	console.log ("Arguments: " + JSON.stringify(this.controller.args));

	var args = this.controller.args;
	
	// check if path arg is missing...
	if (!('path' in args))
		return;

	// read dir list..
	var files = fs.readdirSync (args.path);	
	response = files;
	
	// return the result
	future.result = {
		reply: response
	};
}