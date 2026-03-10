import { Router } from "express";
import { readdirSync } from "node:fs";
import path from "node:path";
import os from "node:os";
import { assertBoard } from "./authz.js";

export function fsRoutes() {
  const router = Router();

  router.get("/fs/ls", (req, res) => {
    assertBoard(req);

    const dirParam = typeof req.query.path === "string" && req.query.path.trim()
      ? req.query.path.trim()
      : os.homedir();
    const dir = path.resolve(dirParam);

    try {
      const raw = readdirSync(dir, { withFileTypes: true });
      const entries = raw
        .map((e) => ({
          name: e.name,
          path: path.join(dir, e.name),
          isDir: e.isDirectory(),
        }))
        .sort((a, b) => {
          if (a.isDir !== b.isDir) return a.isDir ? -1 : 1;
          return a.name.localeCompare(b.name);
        });
      res.json({ path: dir, entries });
    } catch {
      res.status(400).json({ error: "Cannot read directory" });
    }
  });

  return router;
}
