// OverviewVideoDialog
// overlay video control for showig Box overview video...

enyo.kind({
	name:		'BoxNet.Widgets.OverviewVideoDialog',
	kind:		'Popup',
	className:	"videoPreviewOverlay enyo-popup",
	width:		'800px',
	height:		'600px',
	
	scrim: true,
	
	components: [
		{
		name: "video", kind: "Video", className: "videoPreviewVideo", 
		//width: "100%", height: "100%",
		showControls: true, 
		autoplay: false,
        onmousedown: 'video_onTap'
		}
	],
	
	//* @public methods
	
	//* Shows the video overlay popup.
	openAtCenter: function () {
		this.inherited (arguments); 
        
        this.$.video.setSrc (BoxNet.OVERVIEW_VIDEO_URL);
		this.$.video.play ();
	},
    
    close: function () {        
		this.$.video.pause ();
		this.inherited (arguments);
    }
    
	// #TODO: close video when this dialog is closed/deactivated.
});