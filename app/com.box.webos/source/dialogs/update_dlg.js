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
	width:				'500px',

	events: {
		onUpdateConfirmed: ""
	},

	components:[
		{ name:'header', kind:"Header", className: "headerBoxnet", content: 'Update Available' },
		{ name: 'versionLabel', className: "updateVersionLabel" },
		// Plain CSS overflow-y:auto isn't reliably scrollable/visible on this
		// device — BasicScroller is the scroller kind already proven to work
		// inside an enyo.Popup elsewhere in this app (folder_list.js's upload
		// popups, search_list.js), unlike the LazyControl-based enyo.Scroller
		// (see usatoday's UpdatePopup.js for why that one was avoided).
		{ name: 'changelogScroller', kind: "BasicScroller", className: "updateChangelogScroller",
		  horizontal:false, autoHorizontal:false,
		  components: [
			{ name: 'changelog', allowHtml:true, className: "updateChangelogText" }
		  ]
		},
		{ kind: enyo.HFlexBox, pack:'end', className:'updateButtonRow', components: [
			{ kind: 'Button', caption:'Later', onclick:'laterButton_Tapped' },
			{ kind: 'Button', caption:'Update', className:'updateBtn', onclick:'updateButton_Tapped' }
		]}
	],

	// Same lazy-child-creation rule as BoxNet.Widgets.MsgBoxDialog: this
	// Popup's declared children don't actually exist until open() runs, so
	// open first and only THEN touch this.$.versionLabel/changelog (see
	// CLAUDE.md cliff #7).
	showRelease: function (inVersionLabel, inChangelogHtml) {
		this.openAtCenter ();

		this.$.versionLabel.setContent (inVersionLabel);
		this.$.changelog.setContent (inChangelogHtml);

		this.resized ();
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
