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
    if manifest.get(theme, {}).get("sha256") == digest and output_path.exists() and poster_path.exists():
        print(theme + ": optimized clip is current")
        continue
    subprocess.run([
        ffmpeg, "-hide_banner", "-loglevel", "error", "-y", "-i", str(source),
        "-vf", "fps=30,scale=1280:-2", "-c:v", "libx264", "-preset", "medium",
        "-crf", "21", "-g", "6", "-keyint_min", "6", "-sc_threshold", "0",
        "-bf", "0", "-pix_fmt", "yuv420p", "-an", "-movflags", "+faststart", str(output_path),
    ], check=True)
    subprocess.run([
        ffmpeg, "-hide_banner", "-loglevel", "error", "-y", "-i", str(source),
        "-frames:v", "1", "-q:v", "3", str(poster_path),
    ], check=True)
    manifest[theme] = {"source": filename, "sha256": digest, "file": output_name, "poster": poster_name}
    print(theme + ": " + str(round(output_path.stat().st_size / 1024 / 1024, 2)) + " MB, keyframe every 0.2 seconds")
manifest_path.write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
