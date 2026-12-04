KOSTOS LOGO FILES
Colours: periwinkle #8AA6FF, lime #C2FF3B, black #000000, paper #FBF7EE.
SVG/      Vector logo files: use them whenever they are accepted (web, Figma, print).
PNG/      The same logos as images, big enough to scale down.
Website/  Favicon and home-screen icons for the site, kept together because they are copied as a set.

LOGO, in SVG/ and PNG/
kostos-app-icon         Original colours. Use it almost everywhere: App Store, Google Play, profiles, docs.
kostos-app-icon-paper   For periwinkle backgrounds.
kostos-app-icon-black   One colour, the coin face is see-through: print, stamps, engraving.
kostos-app-icon-white   White background and coin, black lines.
kostos-wordmark-black   KOSTOS on light backgrounds (outlined, no font needed).
kostos-wordmark-white   KOSTOS on dark backgrounds.
App icons are 1024 px full squares: phones and browsers round the corners themselves.

WEBSITE ICONS, in Website/ (copy these to the root of the site, then paste the lines below into <head>)
favicon.ico             16, 32 and 48 px in one file, for old browsers.
favicon.svg             The favicon as vector, used by modern browsers.
apple-touch-icon.png    iPhone and iPad home screen.
icon-192.png, icon-512.png   Android home screen and installed web app.
manifest.webmanifest    Tells Android and Chrome which icon to use.

<link rel="icon" href="/favicon.ico" sizes="16x16 32x32 48x48">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="manifest" href="/manifest.webmanifest">
