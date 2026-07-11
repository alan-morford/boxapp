// formats a time stamp into a date string

BoxNet.Utils.formatDate = function (timeStamp) {

	var monthNames = [
		"Jan", "Feb", "Mar", "Apr", "May", "Jun",
		"Jul", "Aug", "Sep", "Oct", "Nov", "Dec"			
	];
	
	var s = 
		monthNames[timeStamp.getMonth()] + ' ' + 
		timeStamp.getDate() + ', ' +
		timeStamp.getFullYear();

	return s;
}

