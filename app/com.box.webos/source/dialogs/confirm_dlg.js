// Generic Cancel/Confirm popup (currently used for delete confirmation).
// Same eventTarget/BoxNet.fireEvent wiring as every other BoxNet.Widgets
// dialog in this app — the owner MUST call setEventTarget(this) after
// creating one, or onConfirm silently never fires (see update_dlg.js's
// fix for exactly this bug).
enyo.kind ({
	name:				'BoxNet.Widgets.ConfirmDialog',
	kind:				enyo.Popup,
	className:          "msgBoxDialog enyo-popup confirmDialog",
	modal:				true,
	dismissWithClick:	false,
	scrim:				true,
	width:				'500px',

	published: {
		eventTarget: null
	},

	events: {
		onConfirm: "",
		onCancel: ""
	},

	components:[
		{ name:'header', kind:"Header", className: "headerBoxnet", content: 'Confirm' },
		{ name:'messageLabel', className: "headerMsgLabel", allowHtml:true },
		{ kind: enyo.HFlexBox, pack:'center', className:'controls', components: [
			{ name: 'cancelBtn', kind: 'Button', caption:"Cancel", onclick: 'cancelButton_Tapped' },
			{ name: 'confirmBtn', kind: 'Button', className:'confirmDialogConfirmBtn', caption:"OK",
			  onclick: 'confirmButton_Tapped' }
		]}
	],

	// Same lazy-child-creation rule as BoxNet.Widgets.MsgBoxDialog/UpdateDialog:
	// open first, THEN touch this.$.header/messageLabel/confirmBtn (CLAUDE.md
	// cliff #7).
	showConfirm: function (inArgs) {
		this.openAtCenter ();

		this.$.header.setContent (inArgs.title || 'Confirm');
		this.$.messageLabel.setContent (inArgs.message || '');
		this.$.confirmBtn.setCaption (inArgs.confirmCaption || 'OK');

		this.resized ();
	},

	cancelButton_Tapped: function () {
		this.close ();
		BoxNet.fireEvent (this, this.onCancel);
	},

	confirmButton_Tapped: function () {
		this.close ();
		BoxNet.fireEvent (this, this.onConfirm);
	}
});
