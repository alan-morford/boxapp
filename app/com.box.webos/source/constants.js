/**
 * constants.js
 */

BoxNet.DOWNLOAD_PATH =			"/media/internal/downloads/boxnet/";
BoxNet.SUPPORT_EMAIL_ID =		"webos-support@box.net";
BoxNet.APP_REVIEW_URL =			"http://itunes.apple.com/us/app/box-net/id290853822?mt=8";
BoxNet.COMMUNITY_FORUM_URL =	"http://www.box.net/community";
BoxNet.HELP_URL =				"http://support.box.net/";

//Commented by Rakesh
//Todo:Uncomment if about url needs to be reverted
//BoxNet.ABOUT_URL =				"http://www.box.net/company";

//Todo:Comment if about url needs to be reverted
BoxNet.ABOUT_URL =				"http://box.net/features";
BoxNet.TOUR_URL =				"http://sites.box.net/mobile/webos/tablet/tour/";


//commented by Rakesh
//Todo:Uncomment if demo video needs to be within the app
//Make sure video is added into the project folder in videos/ folder
//BoxNet.OVERVIEW_VIDEO_URL =		"videos/Box.net-Business_collaboration_software.mp4";

//Todo:Comment if demo video needs to be within the app
//BoxNet.OVERVIEW_VIDEO_URL =			"http://192.168.1.101/video/sample_mpeg4.mp4";
//"http://videosbox.s3.amazonaws.com/box_webos_1024x768.mp4";

BoxNet.OVERVIEW_VIDEO_URL =			"videos/box_webos_1024x768.c.mp4";
//BoxNet.OVERVIEW_VIDEO_URL =		"videos/box_webos_1024x768.mov";

BoxNet.COPYRIGHT_TEXT =			"Version 1.0 &copy; 2011 Box.net. All Rights reserved.";
BoxNet.FAQS_URL =				"http://support.box.net/";

// App Ids of external apps...

// SDK revision 625 has com.palm.app.email while older has com.palm.app.enyo-email
BoxNet.EMAIL_APP_ID =			"com.palm.app.email"; // "com.palm.app.enyo-email";
BoxNet.BROWSER_APP_ID =			"com.palm.app.browser";
BoxNet.VIDEO_APP_ID = 			"com.palm.app.videoplayer";
// QupZilla (Qt5/QtWebEngine, Chromium ~56) — used for OAuth login/consent since
// the stock browser's legacy WebKit can't render Box's post-login JS content.
BoxNet.QUPZILLA_APP_ID =		"com.nizovn.qupzilla";

// This app's own id (must match appinfo.json) — used to register ourselves as
// a webOS redirect handler for the OAuth loopback callback, see splash.js.
BoxNet.APP_ID =					"com.box.webos";
// Matches BoxNet.Api.REDIRECT_URI (http://127.0.0.1:9080). Registered via
// applicationManager's addRedirectHandler so the OS relaunches/foregrounds this
// app directly when the OAuth redirect fires, instead of leaving the user
// stranded in whatever browser handled the login.
BoxNet.OAUTH_REDIRECT_URL_PATTERN = "^http://127\\.0\\.0\\.1:9080";

// Palm service paths
BoxNet.APP_MANAGER_SERVICE =	"palm://com.palm.applicationManager/";
BoxNet.BOX_NET_SERVICE =		"palm://com.box.webos.service/";

// Default Settings...

// Keep user logged by default?
BoxNet.DEF_KEEP_USER_LOGGED =	true;

BoxNet.IS_EMULATOR = 			true;