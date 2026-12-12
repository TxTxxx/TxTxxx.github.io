import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { createReadStream, existsSync } from "node:fs";
import { mkdir, mkdtemp, rename, rm } from "node:fs/promises";
import { resolve, sep } from "node:path";
import { promisify } from "node:util";

const run = promisify(execFile);
const root = resolve("public/images");
const output = resolve(root, "generated");

// A web copy is optional. The author's source remains usable on systems
// without FFmpeg and for formats that already play in a browser.
export async function optimizedVideo(src) {
  if (typeof src !== "string" || !/^\/images\/[^?#]+\.mov$/i.test(src)) return null;
  const file = resolve("public", src.slice(1));
  if (!file.startsWith(root + sep) || !existsSync(file)) return null;
  const hash = createHash("sha256").update("reader-video-v1");
  for await (const chunk of createReadStream(file)) hash.update(chunk);
  const key = hash.digest("hex").slice(0, 20);
  const movie = resolve(output, key + ".mp4");
  const still = resolve(output, key + ".jpg");
  const urls = { src: `/images/generated/${key}.mp4`, poster: `/images/generated/${key}.jpg` };
  if (existsSync(movie) && existsSync(still)) return urls;

  let temporary;
  try {
    const { stdout } = await run("ffprobe", ["-v", "error", "-select_streams", "v:0",
      "-show_entries", "stream=color_transfer,duration", "-of", "json", file]);
    const { color_transfer, duration } = JSON.parse(stdout).streams[0];
    let filter = "format=yuv420p";
    if (color_transfer === "arib-std-b67" || color_transfer === "smpte2084") {
      // Tone-map phone HDR in linear light before creating the SDR web copy.
      const { stdout: filters } = await run("ffmpeg", ["-hide_banner", "-filters"]);
      const zscale = filters.includes(" zscale ");
      const linear = zscale ? "zscale=t=linear:npl=100,format=gbrpf32le,zscale=p=bt709"
        : "scale=out_transfer=linear:out_primaries=bt709,format=gbrpf32le";
      const sdr = zscale ? "zscale=t=bt709:m=bt709:r=limited"
        : "scale=in_transfer=linear:out_transfer=bt709:out_color_matrix=bt709:out_primaries=bt709:out_range=tv";
      filter = `${linear},tonemap=hable:desat=2:peak=6,${sdr},format=yuv420p`;
    }
    await mkdir(output, { recursive: true });
    temporary = await mkdtemp(resolve(output, ".encode-"));
    const args = ["-v", "error", "-nostdin", "-y"];
    await run("ffmpeg", [...args, "-i", file, "-map", "0:v:0", "-map", "0:a:0?",
      "-map_metadata", "-1", "-vf", filter, "-c:v", "libx264", "-crf", "22", "-preset", "fast",
      "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart", temporary + "/web.mp4"]);
    const timestamp = Math.min(.6, Number(duration) / 3 || 0);
    await run("ffmpeg", [...args, "-ss", String(timestamp), "-i", temporary + "/web.mp4",
      "-frames:v", "1", "-vf", "scale=960:960:force_original_aspect_ratio=decrease",
      "-q:v", "3", "-update", "1", temporary + "/poster.jpg"]);
    await rename(temporary + "/web.mp4", movie);
    await rename(temporary + "/poster.jpg", still);
    return urls;
  } catch (error) {
    console.warn(`[video] Keeping ${src}: ${error.code === "ENOENT" ? "FFmpeg unavailable" : error.message}`);
    return null;
  } finally {
    if (temporary) await rm(temporary, { recursive: true, force: true });
  }
}
