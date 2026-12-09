import { createHash } from "node:crypto";

/** Stable audio file name for a spoken text (public/audio/<course>/<accent>/<hash>.mp3). Shared by the build scripts and the server. */
export const audioHash = (text: string) => createHash("sha1").update(text.trim()).digest("hex").slice(0, 12);
