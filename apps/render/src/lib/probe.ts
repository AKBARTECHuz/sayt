import fs from "node:fs";
import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

export interface VideoInfo {
  width: number;
  height: number;
  fps: number;
  codec: string;
  durationSec: number;
  probe: "ffprobe" | "mp4-parser";
}

/** Minimal ISO-BMFF reader — used when ffprobe is not installed. */
function parseMp4(buffer: Buffer): VideoInfo {
  let width = 0;
  let height = 0;
  let codec = "unknown";
  let timescale = 0;
  let duration = 0;
  let fps = 0;

  const readBoxes = (start: number, end: number, path: string[]): void => {
    let offset = start;
    while (offset + 8 <= end) {
      let size = buffer.readUInt32BE(offset);
      const type = buffer.toString("ascii", offset + 4, offset + 8);
      let header = 8;
      if (size === 1) {
        size = Number(buffer.readBigUInt64BE(offset + 8));
        header = 16;
      } else if (size === 0) {
        size = end - offset;
      }
      if (size < header || offset + size > end) break;
      const body = offset + header;
      const nextPath = [...path, type];

      if (type === "tkhd") {
        const w = buffer.readUInt32BE(body + (buffer[body] === 1 ? 88 : 76));
        const h = buffer.readUInt32BE(body + (buffer[body] === 1 ? 92 : 80));
        width = Math.round(w / 65536);
        height = Math.round(h / 65536);
      } else if (type === "mdhd") {
        const isV1 = buffer[body] === 1;
        timescale = buffer.readUInt32BE(body + (isV1 ? 20 : 12));
        duration = isV1
          ? Number(buffer.readBigUInt64BE(body + 24))
          : buffer.readUInt32BE(body + 16);
      } else if (type === "stsd") {
        const entryType = buffer.toString("ascii", body + 12, body + 16);
        if (["avc1", "avc3", "hvc1", "hev1", "vp09", "mp4v"].includes(entryType)) {
          codec = entryType;
        }
      } else if (type === "stts") {
        const count = buffer.readUInt32BE(body + 4);
        if (count > 0 && timescale > 0) {
          const sampleCount = buffer.readUInt32BE(body + 8);
          const delta = buffer.readUInt32BE(body + 12);
          if (delta > 0) fps = timescale / delta;
          else if (sampleCount > 0) fps = sampleCount / (duration / timescale);
        }
      } else if (["moov", "trak", "mdia", "minf", "stbl", "edts"].includes(type)) {
        readBoxes(body, offset + size, nextPath);
      }
      offset += size;
    }
  };

  readBoxes(0, buffer.length, []);
  return {
    width,
    height,
    fps: Math.round(fps * 100) / 100,
    codec,
    durationSec: timescale > 0 ? duration / timescale : 0,
    probe: "mp4-parser",
  };
}

export async function probeVideo(file: string): Promise<VideoInfo> {
  try {
    const { stdout } = await execFileAsync("ffprobe", [
      "-v",
      "error",
      "-select_streams",
      "v:0",
      "-show_entries",
      "stream=width,height,r_frame_rate,codec_name:format=duration",
      "-of",
      "json",
      file,
    ]);
    const data = JSON.parse(stdout) as {
      streams?: { width?: number; height?: number; r_frame_rate?: string; codec_name?: string }[];
      format?: { duration?: string };
    };
    const stream = data.streams?.[0];
    const [num, den] = (stream?.r_frame_rate ?? "0/1").split("/").map(Number);
    return {
      width: stream?.width ?? 0,
      height: stream?.height ?? 0,
      fps: den ? Math.round(((num ?? 0) / den) * 100) / 100 : 0,
      codec: stream?.codec_name ?? "unknown",
      durationSec: Number(data.format?.duration ?? 0),
      probe: "ffprobe",
    };
  } catch {
    return parseMp4(fs.readFileSync(file));
  }
}
