# Living Particle Portrait

A static, interactive particle portrait and typography experience. It runs entirely in the browser and can be hosted on GitHub Pages. No backend, build step, API key, or framework is required.

## Features

- Fixed source image stored in the repository
- Text loaded from `message.txt`
- Portrait, Text, and Both display modes
- Dot-matrix and ASCII-character particle styles
- Mouse and touch interaction with particle repulsion
- Smooth spring return to the original image/text shape
- Controls for particle size, density, and interaction strength
- Responsive desktop and mobile layout

## Add your photograph

1. Open the `assets` folder in your GitHub repository.
2. Upload your photograph and name it `portrait.jpg`.
3. Open `script.js` and change this line near the top:

   ```js
   image: "assets/portrait.svg",
   ```

   to:

   ```js
   image: "assets/portrait.jpg",
   ```

4. Commit the changes. GitHub Pages will publish the updated site.

Use a clear, high-contrast photograph for the best particle result. A portrait with a relatively uncluttered background works especially well. The image is loaded locally by the browser; it is not uploaded to any server.

## Change the text

Edit `message.txt` in the repository. Put each line on a separate line. The site fetches this file when it loads.

Example:

```text
THE WORLD IS YOURS
DREAM BIG
NEVER STOP EXPLORING
```

Commit the file to publish the new message. If the browser appears to show an older version, refresh the page or clear its cache.

## Publish with GitHub Pages

1. Create a new GitHub repository, for example `living-particle-portrait`.
2. Upload all files and folders from this project, keeping the folder structure.
3. Open **Settings → Pages**.
4. Under **Build and deployment**, choose **Deploy from a branch**.
5. Select the `main` branch and `/ (root)`, then save.
6. Wait for GitHub Pages to publish the site. Open the URL shown in the Pages settings.

## Notes

- The supplied `assets/portrait.svg` is a replaceable demo silhouette. Replace it with your own image as described above.
- `message.txt` is a separate plain-text content file.
- The Google Fonts import is optional. If unavailable, the site uses local system font fallbacks.
- For very old browsers, pointer events and Canvas 2D support may be limited.
