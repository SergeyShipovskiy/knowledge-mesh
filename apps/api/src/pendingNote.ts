import { realpath, readFile, stat } from "node:fs/promises";
import path from "node:path";
import { parseNote } from "@knowledge-mesh/shared";

// Only paths minted by writeAgentNote qualify for reads before indexing.
export async function readPendingNote(vault: string, relPath: string) {
  if (!/^agents\/[a-z0-9-]+\/(?:proposals\/)?[a-z0-9-]+\.md$/.test(relPath)) {
    return null;
  }

  try {
    const root = await realpath(vault);
    const file = path.join(root, relPath);
    if ((await realpath(file)) !== file) return null;
    const info = await stat(file);
    if (!info.isFile()) return null;
    const note = parseNote(relPath, await readFile(file, "utf8"));
    return {
      id: null,
      path: relPath,
      title: note.title,
      content: note.content,
      frontmatter: note.frontmatter,
      updated_at: info.mtime,
      entity: null,
    };
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    if (code === "ENOENT" || code === "ENOTDIR") return null;
    throw error;
  }
}
