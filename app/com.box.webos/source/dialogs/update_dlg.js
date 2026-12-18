// Update-available dialog: prompts to install a newer release fetched from
// this app's GitHub releases (see splash.js checkForUpdate). The actual
// download+install is handed off to Preware rather than done in-app — see
// update.MD for the pattern this is based on.
enyo.kind ({
	name:				'BoxNet.Widgets.UpdateDialog',
	kind:				enyo.Popup,
	className:          "updateDialog enyo-popup",
	modal:				true,
	dismissWithClick:	false,
	scrim:				true,
	width:				'560px',

	published: {
		// Event delegate — BoxNet.fireEvent (below) is a no-op until the
		// owner calls setEventTarget(this), same as every other
		// BoxNet.Widgets dialog (MsgBoxDialog, PreferencesDialog, etc.).
		eventTarget: null
	},

	events: {
		onUpdateConfirmed: ""
	},

	// Laid out like vitayt's update popup (../vitayt/app/src/updater.cc):
	// no header bar, a title, "Box X is ready to install. You have Y.", a
	// "What's new" heading over notes that scroll in a fixed-height view,
	// and pill buttons on the right. Colors are Box's (css/box.css).
	components:[
		{ name: 'title', className: "updateTitle", content: 'Update available' },
		{ name: 'versionLabel', className: "updateSubtitle" },
		{ className: "updateNotesHeading", content: "What\u2019s new" },
		// BasicScroller (proven to work inside an enyo.Popup elsewhere in
		// this app — folder_list.js's upload popups, search_list.js —
		// unlike the LazyControl-based enyo.Scroller, see usatoday's
		// UpdatePopup.js for why that one was avoided) scrolls via a CSS
		// transform, not real scrollTop, so a native ::-webkit-scrollbar
		// thumb never moves. BoxNet.Widgets.ThumbScroller (source/controls/
		// thumb_scroller.js) is the same BasicScroller with a real
		// synced thumb drawn on top of it.
		{ name: 'changelogScroller', kind: BoxNet.Widgets.ThumbScroller, className: "updateChangelogScroller",
		  horizontal:false, autoHorizontal:false,
		  components: [
			{ name: 'changelog', allowHtml:true, className: "updateChangelogText" }
		  ]
		},
		{ kind: enyo.HFlexBox, pack:'end', className:'updateButtonRow', components: [
			{ kind: 'Button', caption:'Later', className:'updatePillBtn updateLaterBtn', onclick:'laterButton_Tapped' },
			{ kind: 'Button', caption:'Update', className:'updatePillBtn updateBtn', onclick:'updateButton_Tapped' }
		]}
	],

	// Same lazy-child-creation rule as BoxNet.Widgets.MsgBoxDialog: this
	// Popup's declared children don't actually exist until open() runs, so
	// open first and only THEN touch this.$.versionLabel/changelog (see
	// CLAUDE.md cliff #7).
	showRelease: function (inVersion, inLocalVersion, inChangelogHtml) {
		this.openAtCenter ();

		this.$.versionLabel.setContent ('Box ' + inVersion + ' is ready to install. You have ' +
		                                inLocalVersion + '.');
		this.$.changelog.setContent (inChangelogHtml);

		this.resized ();
		// Content height just changed (was empty at open()) — resize the
		// thumb for it now instead of waiting for the user's first scroll.
		this.$.changelogScroller.updateThumb ();
	},

	// @event handlers...

	laterButton_Tapped: function () {
		this.close ();
	},

	updateButton_Tapped: function () {
		this.close ();
		BoxNet.fireEvent (this, this.onUpdateConfirmed);
	}
});
