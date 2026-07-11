//* SaveAsFileDialog
enyo.kind ({
	name: 'SaveAsFileDialog',
	kind: enyo.Popup,
	layoutKind: 'VFlexLayout',
	modal:				true,
	dismissWithClick:	false,
	
	components: [
		{ name: 'statusMessage', kind: 'Control' },
		{ name: 'fileNameInput', kind: 'Input' },
		
		{ name:'controls', className:'controls', kind: 'HFlexBox', pack:'center', components:[
			{ kind: 'Button', caption:'Cancel', onclick:'onTapCancel' },
			{ kind: 'Button', caption:'Ok', onclick:'onTapOk' }
		]}
	],
	
	published: {
		eventTarget: null
	},
	
	events: {
		onOk: '',
		onCancel: ''
	},
	
	setMessage: function (inMsg) {
		this.$.statusMessage.setContent (inMsg);
	},
	
	getFileName: function () {
		return this.$.fileNameInput.getValue(); 
	},
	
	onTapOk: function () {
		var fileName = enyo.string.trim(this.$.fileNameInput.getValue());
		this.$.fileNameInput.setValue (fileName);
		
		if (fileName.length == 0) {
			this.$.fileNameInput.forceFocus ();
			return;
		}
		
		this.close ();
		BoxNet.fireEvent (this, this.onOk, fileName);
	},
	
	onTapCancel: function () {
		this.close ();
		BoxNet.fireEvent (this, this.onCancel);
	}
});