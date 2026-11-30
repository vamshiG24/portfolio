# Gowni Vamshi's portfolio

Next.js, React, TypeScript, GSAP ScrollTrigger, React Three Fiber, Three.js, Drei, and Tailwind CSS.

## Local development

Run from this directory:

    npm install
    npm run dev

The site is served at http://127.0.0.1:3000. The first screen introduces the AI mascot. Clicking it docks the mascot in the bottom-right and reveals the homepage. Scrolling then controls the dark entrance video.

## Media

Source media stays in the parent admin_info folder. The assets script copies the selected files into public/assets and refreshes the portfolio data. It also runs before development and builds.

Both supplied videos are connected through admin_info/media.json:

    {
      "darkVideo": "gemini_generated_video_4dd4f256.mp4",
      "lightVideo": "gemini_generated_video_6b3ce7aa.mp4"
    }

Only filenames directly inside admin_info are accepted. Videos are optimized to H.264 with a keyframe every 0.2 seconds and fast-start metadata, with SHA-256 checks preventing stale optimized clips from replacing new source files. The originals are preserved.

To re-optimize replacement media:

    python -m pip install imageio-ffmpeg
    python scripts/optimize-video.py
    npm run assets

Reduced-motion visitors get a shorter opening and an explicit video play button. If a clip is missing or fails to load, a separately rendered ornamental-door scene provides a visual fallback.

## Portfolio assistant

Without credentials, the chat returns labeled portfolio-search results from the saved content. To enable generated answers, copy .env.example to .env.local, set GEMINI_API_KEY locally and select an available GEMINI_MODEL. Never put the key in a NEXT_PUBLIC_ variable.

Requests are scoped to portfolio excerpts. Off-topic requests and unlisted personal facts are refused before the model call. If the provider is unavailable, search results remain available. Rate limiting is in-process; use a durable rate limiter before running multiple public server instances.

## Validation

    npm run typecheck
    npm test
    npm run build

This page uses the page/home Git branch. The project-detail build logs currently open as accessible dialogs within the homepage, so there are no additional page routes. Create a dedicated Git branch before implementing another page.
