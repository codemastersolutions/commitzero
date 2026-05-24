/* eslint-disable no-control-regex */
import { accessSync, constants, existsSync } from "node:fs";
import { dirname } from "node:path";

export const SIGTERM = 15;
export const SIGKILL = 9;
export const DEFAULT_PRECOMMIT_TIMEOUT_MS = 180000;
export const PRECOMMIT_TERMINATE_GRACE_MS = 1000;
export const CHILD_EXIT_EVENT = String.fromCodePoint(101, 120, 105, 116) as "exit";
export const CHILD_ERROR_EVENT = String.fromCodePoint(101, 114, 114, 111, 114) as "error";

export function isExecutablePath(p: string): boolean {
  if (!p) return false;
  if (!existsSync(p)) return false;
  if (process.platform === "win32") return true;
  try {
    accessSync(p, constants.X_OK);
    return true;
  } catch {
    return false;
  }
}

type QuoteChar = "'" | '"';

function isQuoteChar(ch: string): ch is QuoteChar {
  return ch === "'" || ch === '"';
}

function isWhitespaceChar(ch: string): boolean {
  return ch === " " || ch === "\t" || ch === "\n";
}

function isShellMetaChar(ch: string): boolean {
  return ch === "|" || ch === "&" || ch === ";" || ch === ">" || ch === "<";
}

export interface ParsedCommandLine {
  file: string;
  args: string[];
  requiresShell: boolean;
}

type ParseCommandLineState = {
  args: string[];
  current: string;
  quote: QuoteChar | null;
  escaping: boolean;
  requiresShell: boolean;
};

function pushCurrentArg(state: ParseCommandLineState): void {
  if (state.current.length > 0) state.args.push(state.current);
  state.current = "";
}

function consumeCommandChar(state: ParseCommandLineState, ch: string): void {
  if (state.escaping) {
    state.current += ch;
    state.escaping = false;
    return;
  }

  if (ch === String.fromCodePoint(92)) {
    state.escaping = true;
    return;
  }

  if (state.quote) {
    if (ch === state.quote) {
      state.quote = null;
      return;
    }
    state.current += ch;
    return;
  }

  if (isQuoteChar(ch)) {
    state.quote = ch;
    return;
  }

  if (isWhitespaceChar(ch)) {
    pushCurrentArg(state);
    return;
  }

  if (isShellMetaChar(ch)) {
    state.requiresShell = true;
  }

  state.current += ch;
}

export function parseCommandLine(command: string): ParsedCommandLine | null {
  const s = (command ?? "").trim();
  if (!s) return null;

  const state: ParseCommandLineState = {
    args: [],
    current: "",
    quote: null,
    escaping: false,
    requiresShell: false,
  };

  for (const ch of s) {
    consumeCommandChar(state, ch);
  }

  if (state.escaping || state.quote) return null;
  pushCurrentArg(state);
  if (state.args.length === 0) return null;

  return { file: state.args[0], args: state.args.slice(1), requiresShell: state.requiresShell };
}

const DANGEROUS_ARG_CHARS = /[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/;

export function sanitizeArg(arg: string): string {
  if (DANGEROUS_ARG_CHARS.test(arg)) {
    return arg.replace(DANGEROUS_ARG_CHARS, "");
  }
  return arg;
}

export function sanitizeArgs(args: string[]): string[] {
  return args.map(sanitizeArg);
}

const SAFE_CHILD_PATH =
  process.platform === "win32" ? String.raw`C:\Windows\System32;C:\Windows` : "/usr/bin:/bin";

export const SAFE_CHILD_ENV_KEYS =
  process.platform === "win32"
    ? [
        "SYSTEMROOT",
        "SystemRoot",
        "WINDIR",
        "WinDir",
        "TEMP",
        "TMP",
        "USERPROFILE",
        "HOME",
        "HOMEPATH",
        "HOMEDRIVE",
        "USERNAME",
        "COMSPEC",
        "PATHEXT",
        "LANG",
      ]
    : [
        "HOME",
        "USER",
        "LOGNAME",
        "LANG",
        "LC_ALL",
        "LC_CTYPE",
        "TMPDIR",
        "TMP",
        "TEMP",
        "SHELL",
        "TERM",
        "TERM_PROGRAM",
        "TERM_PROGRAM_VERSION",
        "COLORTERM",
      ];

export function createSafeChildEnv(): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = {};
  for (const key of SAFE_CHILD_ENV_KEYS) {
    const v = process.env[key];
    if (typeof v === "string") env[key] = v;
  }
  const nodeBinDir = dirname(process.execPath);
  const mergedPath =
    process.platform === "win32"
      ? `${nodeBinDir};${SAFE_CHILD_PATH}`
      : `${nodeBinDir}:${SAFE_CHILD_PATH}`;
  env.PATH = mergedPath;
  if (process.platform === "win32") env.Path = mergedPath;
  return env;
}
