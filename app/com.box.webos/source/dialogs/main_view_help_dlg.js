//* ManiViewHelpDialog
enyo.kind ({
	name:		'BoxNet.Widgets.MainViewHelpDialog',
	kind:		enyo.Popup,
	layoutKind:	'VFlexLayout',
	className:	'mainview-help-dialog enyo-popup',
	
	modal:		true,
	dismissWithClick: false,
	scrim:true,
	
	components: [
		{ content: 'Help', className:'title' },		
		{ name:'optionsPane', kind: 'VFlexBox', className:'options-pane', components:[		
			{ className:"option", layoutKind:'HFlexLayout', index:'tour', onclick:'option_onTap', 
			  components:[
				{ className:'icon', knid:'Image', src: ''},				
				{ className:'option-text', content: 'Take a Tour' }
			]},
			{ className:"option", layoutKind:'HFlexLayout', index:'overview', onclick:'option_onTap', 
			  components:[
				{ className:'icon', knid:'Image', src: ''},				
				{ className:'option-text', content: 'Watch an Overview of Box' }
			]},
			{ className:"option", layoutKind:'HFlexLayout', index:'about', onclick:'option_onTap', 
			  components:[
				{ className:'icon', knid:'Image', src: ''},				
				{ className:'option-text', content: 'About Box' }
			]},
			
			{ className:"option", layoutKind:'HFlexLayout', index:'faqs', onclick:'option_onTap', 
			  components:[
				{ className:'icon', knid:'Image', src: ''},				
				{ className:'option-text', content: 'Frequently Asked Questions' }
			]},

			{ className:"option", layoutKind:'HFlexLayout', index:'community_forum', onclick:'option_onTap', 
			  components:[
				{ className:'icon', knid:'Image', src: ''},				
				{ className:'option-text', content: 'Community Forum' }
			]},
			{ className:"option", layoutKind:'HFlexLayout', index:'email_support', onclick:'option_onTap', 
			  components:[
				{ className:'icon', knid:'Image', src: ''},				
				{ className:'option-text', content: 'Email Support' }
			]}
		]},
		{ name:'controls', className:'controls', kind: 'HFlexBox', pack:'center', components:[
			{ kind: 'Button', caption:'Close', onclick:'closeButton_onTap' }
		]}
	],
	
	published: {
		eventTarget: null
	},
	
	events: {
		onOptionTap: ''
	},

	option_onTap: function (inSender) {
		this.close ();
		
		BoxNet.fireEvent (this, this.onOptionTap, inSender.index);
	},
	
	closeButton_onTap: function () {
		this.close ();
	}
});