TINY FISHING 2027 / WEBGL
Language: English (United States)
Built with Unity 6000.0.85f2.

HOW TO PLAY
- Serve the game over HTTP or HTTPS. Do not open index.html directly with file://.
- Click SET SAIL, then PLAY to start casting.
- Click again when the pointer reaches the gold zone to cast deeper.
- Drag with the mouse or touch, or use A/D or the arrow keys to move the hook.
- Progress is saved in your browser for the website address you use.

HOSTING
Upload index.html, Build, TemplateData, and StreamingAssets (if present) together.
Keep their names and directory structure. Set index.html as the start page.
This build uses Gzip with Decompression Fallback for static hosting.

LOCAL PREVIEW
If Python is installed, open a terminal in the game folder and run:
  py -m http.server 8000 --bind 127.0.0.1
Then visit http://127.0.0.1:8000

REBUILDING IN UNITY
Select Web in File > Build Profiles.
Choose Harbor Hook > Build WebGL. The output is saved to Builds/WebGL.

ACCOUNTS AND CLOUD SAVES
Open RANKINGS > ACCOUNT / CLOUD SAVE to create a username/password account or sign in. Registered players auto-save after completed casts. Use SAVE NOW before closing or switching devices. Enable Firebase Email/Password and publish the updated firestore.rules before use. No email password recovery is available for username accounts.
