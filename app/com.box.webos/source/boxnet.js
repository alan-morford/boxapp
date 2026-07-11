/**
 * @file:	boxnet.js
 *
 * @Date:	13/04/2011
 *
 * @Author:	bal bahadur chettri
 */

BoxNet = window || { };

// Define Strings namesapce: localization support for text
BoxNet.Strings = { };

// For global vars like authToken
BoxNet.Globals = { };

// uility methods
BoxNet.Utils = { };

////////////////////////////////////////////////////////
// global methods

// Dispatches an event to the event target
BoxNet.fireEvent = function (inSender, inEvent) {
	var args = [];
	args.push (inSender);
	
	for (var i=2; i < arguments.length; i++) {
		args.push (arguments[i]);
	}
	
	if (inSender.eventTarget && inEvent && inSender.eventTarget[inEvent])
	{	
		var fn = inSender.eventTarget[inEvent];
		fn.apply (inSender.eventTarget, args);
	}
}

// Returns a localized string for the key
BoxNet.localizedString = function (key) {
	var defLocale = 'en_us'; // default locale to use
	
	// get current system locale
	var curLocale = enyo.g11n.currentLocale().getLocale ();	
	
	// get strings table for current locale
	var strings = BoxNet.Strings[curLocale];
	
	// use default locale if required
	if (!strings) {
		strings = BoxNet.Strings[defLocale];
	}
	
	if (key in strings)
		return strings[key];

	console.log ('BoxNet: No string found with key : ' + key);
}

/**
Returns an error string for the specified error code.
The error codes and description must exist in the strings table.

Parameters:
	errorCode:	error code in the strings table...
	args:		{macro:value,...} map used to expand the error description pulled 
				rom the strings table...
*/
BoxNet.errorString = function (errorCode, args) {
	var errorDesc = BoxNet.localizedString (errorCode);
	
	if (args != undefined) {
		errorDesc = errorDesc ? enyo.macroize (errorDesc, args) : null;
	}
	
	return errorDesc;
}


/**
 * Applies the appropriaet orientation class to the orientation DIV.
 * Call this when the orienation cahnges.
 */

BoxNet.applyOrientationClass = function () {
	// get current orienation
	var o = enyo.getWindowOrientation ();
	console.log ('orientation is : ' + o);	
	
	/**
	 * #BUG:
	 * Orientation on the device doesn't match with the emulator.
	 * up,down is landscape on the emulator but portrait on device.
	 */
	
	var oClassName;
	if (BoxNet.IS_EMULATOR == true)
		oClassName = (o == 'up' || o == 'down') ? 'landscape' : 'portrait';
	else
		oClassName = (o == 'up' || o == 'down') ? 'portrait' : 'landscape';
	
	// apply the orienation class
	document.getElementById ('orientation').className = oClassName;
}
