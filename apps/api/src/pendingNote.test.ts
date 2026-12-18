import assert from "node:assert/strict";
import { mkdir, mkdtemp, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import { readPendingNote } from "./pendingNote.js";

test("reads exact agent paths while the index is pending", async (t) => {
  const root = await mkdtemp(path.join(tmpdir(), "pending-note-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  await mkdir(path.join(root, "agents/test/proposals"), { recursive: true });
  const markdown = "---\ntitle: Recovery\nkind: task\n---\n\nDetails\n";
  for (const file of ["agents/test/recovery-2.md", "agents/test/proposals/recovery.md"]) {
    await writeFile(path.join(root, file), markdown);
    const note = await readPendingNote(root, file);
    assert.ok(note);
    assert.equal(note.path, file);
    assert.equal(note.content, markdown);
    assert.equal(note.frontmatter.kind, "task");
    assert.equal(note.title, "Recovery");
    assert.equal(note.id, null);
    assert.equal(note.entity, null);
  }
  assert.equal(await readPendingNote(root, "agents/test/missing.md"), null);
});

test("rejects traversal, non-agent paths and symlinks", async (t) => {
  const root = await mkdtemp(path.join(tmpdir(), "pending-note-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const vault = path.join(root, "vault");
  await mkdir(path.join(vault, "agents/test"), { recursive: true });
  await writeFile(path.join(root, "outside.md"), "Outside");
  await writeFile(path.join(vault, "human.md"), "Human");
  await symlink(root, path.join(vault, "agents/link"));
  await symlink(path.join(root, "outside.md"), path.join(vault, "agents/test/link.md"));
  for (const file of ["agents/test/../../../outside.md", "human.md", "agents/link/outside.md", "agents/test/link.md"]) {
    assert.equal(await readPendingNote(vault, file), null);
  }
});
