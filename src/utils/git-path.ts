import { execFileSync } from "node:child_process";
import { existsSync, lstatSync, readFileSync } from "node:fs";
import { isAbsolute, join, resolve } from "node:path";
import { resolveGitBin } from "./binaries.js";

let cachedGitDir: string | null | undefined = undefined;
let cachedWorkTree: string | null | undefined = undefined;

function getGitBin(): string {
  return resolveGitBin();
}

function resolveDotGitFile(baseDir: string): string | null {
  const dotGit = join(baseDir, ".git");
  try {
    const st = lstatSync(dotGit);
    if (st.isDirectory()) return dotGit;
    if (st.isFile()) {
      const content = readFileSync(dotGit, "utf8").trim();
      const m = content.match(/^gitdir:\s*(.+)$/);
      if (m) {
        const p = m[1].trim();
        const abs = isAbsolute(p) ? p : resolve(baseDir, p);
        if (existsSync(abs)) return abs;
        return abs;
      }
    }
  } catch {
    return null;
  }
  return null;
}

export function getGitDir(cwd?: string): string | null {
  if (cachedGitDir !== undefined && cwd === undefined) return cachedGitDir;
  const baseDir = cwd ?? process.cwd();
  if (!process.env.GIT_DIR) {
    const localDotGit = resolveDotGitFile(baseDir);
    if (localDotGit) {
      if (cwd === undefined) cachedGitDir = localDotGit;
      return localDotGit;
    }
  }
  try {
    const out = execFileSync(getGitBin(), ["rev-parse", "--git-dir"], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
      cwd: baseDir,
    }).trim();
    if (!out) {
      if (cwd === undefined) cachedGitDir = null;
      return null;
    }
    const abs = isAbsolute(out) ? out : resolve(baseDir, out);
    if (cwd === undefined) cachedGitDir = abs;
    return abs;
  } catch {
    if (cwd === undefined) cachedGitDir = null;
    return null;
  }
}

export function getWorkTree(cwd?: string): string | null {
  if (cachedWorkTree !== undefined && cwd === undefined) return cachedWorkTree;
  try {
    const inside = execFileSync(getGitBin(), ["rev-parse", "--is-inside-work-tree"], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
      cwd: cwd ?? process.cwd(),
    }).trim();
    if (inside !== "true") {
      if (cwd === undefined) cachedWorkTree = null;
      return null;
    }
    const out = execFileSync(getGitBin(), ["rev-parse", "--show-toplevel"], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
      cwd: cwd ?? process.cwd(),
    }).trim();
    if (!out) {
      if (cwd === undefined) cachedWorkTree = null;
      return null;
    }
    if (cwd === undefined) cachedWorkTree = out;
    return out;
  } catch {
    if (cwd === undefined) cachedWorkTree = null;
    return null;
  }
}

export function resolveGitPath(relativePath: string, cwd?: string): string | null {
  const gitDir = getGitDir(cwd);
  if (!gitDir) return null;
  return join(gitDir, relativePath);
}

export function gitPathExists(relativePath: string, cwd?: string): boolean {
  const p = resolveGitPath(relativePath, cwd);
  if (!p) return false;
  try {
    return existsSync(p);
  } catch {
    return false;
  }
}

export function resolveGitPathOrFallback(relativePath: string, fallbackDir?: string): string {
  const fromGit = resolveGitPath(relativePath);
  if (fromGit) return fromGit;
  return join(fallbackDir ?? process.cwd(), ".git", relativePath);
}
