"""Create small, seek-friendly entrance clips without changing the originals."""
import hashlib
import json
import subprocess
from pathlib import Path

import imageio_ffmpeg

workspace = Path(__file__).resolve().parents[2]
source_dir = workspace / "admin_info"
destination = workspace / "output" / "optimized-media"
destination.mkdir(parents=True, exist_ok=True)
config = json.loads((source_dir / "media.json").read_text(encoding="utf-8"))
manifest_path = destination / "manifest.json"
manifest = json.loads(manifest_path.read_text(encoding="utf-8")) if manifest_path.exists() else {}
ffmpeg = imageio_ffmpeg.get_ffmpeg_exe()

PROFILE = "1080p-sharp-24fps-v2"

for theme in ("dark", "light"):
    filename = config.get(theme + "Video")
    if not filename:
        continue
    source = (source_dir / filename).resolve()
    if source.parent != source_dir.resolve():
        raise ValueError("Source must be directly inside admin_info")
    digest = hashlib.sha256(source.read_bytes()).hexdigest()
    output_name = "entrance-" + theme + ".mp4"
    poster_name = "entrance-" + theme + "-poster.jpg"
    output_path = destination / output_name
    poster_path = destination / poster_name
    cached = manifest.get(theme, {})
    if cached.get("sha256") == digest and cached.get("profile") == PROFILE and output_path.exists() and poster_path.exists():
        print(theme + ": optimized clip is current")
        continue
    subprocess.run([
        ffmpeg, "-hide_banner", "-loglevel", "error", "-y", "-i", str(source),
        "-vf", "scale=1920:-2:flags=lanczos,unsharp=5:5:0.75:5:5:0.0",
        "-c:v", "libx264", "-preset", "slow", "-crf", "16",
        "-g", "4", "-keyint_min", "4", "-sc_threshold", "0",
        "-bf", "0", "-pix_fmt", "yuv420p", "-an", "-movflags", "+faststart", str(output_path),
    ], check=True)
    subprocess.run([
        ffmpeg, "-hide_banner", "-loglevel", "error", "-y", "-i", str(source),
        "-vf", "scale=1920:-2:flags=lanczos,unsharp=5:5:0.5:5:5:0.0",
        "-frames:v", "1", "-q:v", "2", str(poster_path),
    ], check=True)
    manifest[theme] = {"source": filename, "sha256": digest, "profile": PROFILE, "file": output_name, "poster": poster_name}
    print(theme + ": " + str(round(output_path.stat().st_size / 1024 / 1024, 2)) + " MB, 1080p sharp keyframe-dense")
manifest_path.write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
