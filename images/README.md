Upload your app images in this folder.

Required files:
- `echo-logo.png` – logo for the Echo app page
- `boop-logo.png` – logo for the Boop beta page
- `bacchus-logo.png` – logo for the Bacchus page (optional)

Recommended specs:
- PNG format, square aspect ratio (1:1)
- Size around 1024×1024 px for best quality
- Place each image directly in this directory so they can be referenced as `images/APP-logo.png` from the HTML pages.
- When displayed, the icons will appear with iOS-style rounded corners and a subtle shadow.

For the shared dock and homepage, regenerate the smaller copies from the repo root with:

```sh
for icon in echo-logo pitkit-logo boop-logo iys_website_logo; do
    ffmpeg -y -i "images/$icon.png" -vf scale=256:-1:flags=lanczos -c:v libwebp -quality 90 "images/$icon-256.webp"
done
```

The Echo lineup uses the app’s Home/Genres/Center assets. From the website repo with Echo alongside it, run

```sh
for genre in rock edm pop jazz soul blues classical hiphop reggae; do
    ffmpeg -y -i "../Echo/EchoBeat/Assets.xcassets/Home/Genres/Center/${genre}_icon.imageset/${genre}_icon.png" -c:v libwebp -quality 84 "images/band-$genre.webp"
done
```
