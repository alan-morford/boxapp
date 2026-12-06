/**
 * constants.js
 */

// Every download is saved straight into this one folder (no per-folder
// subfolders). A file with the same name is replaced only after the user
// agrees (see DownloadManager.findExisting and its callers).
BoxNet.DOWNLOAD_PATH =			"/media/internal/downloads/box/";

// Notification icons. NOTIFY_ICON (48x48, the Box app icon) fills the
// dashboard entry's icon slot.
BoxNet.NOTIFY_ICON =			"images/notify_box.png";
// Banner and status-bar (minimized notification) icon: the blue Box tile at
// 24x24. (The user preferred it over a white "box" wordmark glyph.)
BoxNet.NOTIFY_BANNER_ICON =		"images/notify_box_small.png";
// Scratch cache for auto-fetched preview thumbnails. Deliberately NOT under
// DOWNLOAD_PATH: that folder holds only the user's own downloaded files.
BoxNet.THUMBNAIL_CACHE_PATH =	"/media/internal/downloads/boxnet/.thumbnails/";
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

BoxNet.COPYRIGHT_TEXT =			"Version 1.2.0 &copy; 2026 Box.com. All Rights reserved.";
BoxNet.FAQS_URL =				"http://support.box.net/";

// App Ids of external apps...

// SDK revision 625 has com.palm.app.email while older has com.palm.app.enyo-email
BoxNet.EMAIL_APP_ID =			"com.palm.app.email"; // "com.palm.app.enyo-email";
BoxNet.BROWSER_APP_ID =			"com.palm.app.browser";
BoxNet.VIDEO_APP_ID = 			"com.palm.app.videoplayer";

// This app's own id (must match appinfo.json).
// Login/consent no longer happens on the device — it's brokered by
// oauth.wosa.link — so there's no on-device browser launch or OAuth redirect
// handler to register anymore (see login.js / splash.js).
BoxNet.APP_ID =					"com.box.webos";

// Palm service paths
BoxNet.APP_MANAGER_SERVICE =	"palm://com.palm.applicationManager/";
// Installs updates: Preware on classic webOS, Preware 2 on LuneOS (tried in order).
BoxNet.PREWARE_APP_IDS =		["org.webosinternals.preware", "com.palm.app.preware2"];
BoxNet.BOX_NET_SERVICE =		"palm://com.box.webos.service/";

// Kept in sync with appinfo.json's "version" by hand (see CLAUDE.md cliff
// #3 — there's no build-time sed step wiring the two together). Used only
// to compare against the latest GitHub release for the update-available
// popup in splash.js.
BoxNet.APP_VERSION =			"1.3.1";

// GitHub Releases API for this app, polled once per cold start
// (splash.js checkForUpdate) to offer an in-app "Update Available" popup.
BoxNet.UPDATE_RELEASES_URL =	"https://api.github.com/repos/alan-morford/boxapp/releases/latest";

// Default Settings...

// Keep user logged by default?
BoxNet.DEF_KEEP_USER_LOGGED =	true;

BoxNet.IS_EMULATOR = 			true;