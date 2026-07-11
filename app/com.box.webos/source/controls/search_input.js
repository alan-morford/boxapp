/**
 * @file:	search_input.js
 *
 * @Date:	June 03 2011
 *
 * @desc: Search input customization for Box
 *
 * @Author:	bal bahadur chettri
 */

enyo.kind({
	name: 'BoxSearchInput',
	kind: enyo.SearchInput,
	hint: "Search All Files",
	//Commented by Rakesh
	//autoCapitalize: null,
	//Below code ensures that keyboard default for the first letter is to not capitalized
	autoCapitalize: "lowercase",
	// @Overrides...
	
	// icon was clicked...
	 iconClick: function () {
		// if input has some text, just clear the input and return.
		// No cancel event is send.
		if (!this.isEmpty()) {
			this.setValue (null);
			return;
		}
		
		// clear and send the cancel event
		this.setValue ("");
		this.forceBlur ();
		this.doCancel ();
	},
	
	// update the icon class.. We always need a close icon.
	updateIconClass: function() {
		this.$.icon.addRemoveClass("enyo-search-input-cancel", true/*!empty*/);
	}
});