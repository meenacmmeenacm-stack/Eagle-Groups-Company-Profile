# Eagle Enterprises Hero Video

Place your background video file here:

- `enterprises-hero.mp4` (H.264, muted, up to 1080p, ideally under 5 MB)
- `enterprises-hero.webm` (optional VP9 WebM version for smaller size in modern browsers)

Poster fallback image (already saved): `public/images/enterprises-hero-poster.jpg`.

## Compression Commands (run with FFmpeg once installed)

```bash
# 1. Compressed MP4 (1080p max, no audio track, fast-start for streaming)
ffmpeg -i enterprises-hero-original.mp4 -an -vf "scale='min(1920,iw)':-2" -c:v libx264 -preset slow -crf 28 -movflags +faststart enterprises-hero.mp4

# 2. Compressed WebM (VP9, no audio track)
ffmpeg -i enterprises-hero-original.mp4 -an -vf "scale='min(1920,iw)':-2" -c:v libvpx-vp9 -crf 36 -b:v 0 enterprises-hero.webm

# 3. Extract a fresh poster frame from the first second of the video
ffmpeg -i enterprises-hero.mp4 -ss 00:00:01 -frames:v 1 -q:v 3 ../images/enterprises-hero-poster.jpg
```

Until `enterprises-hero.mp4` is added here, `/eagle-enterprises` automatically displays the crisp poster image with zero layout shift and no broken video UI.
