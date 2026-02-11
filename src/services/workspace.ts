import * as vscode from "vscode";
import * as fs from "fs";
import * as path from "path";

import defaultConfig from "../templates/config.json";
import extractDistills from "../templates/prompts/extract-distills.md";
import extractDistillsLong from "../templates/prompts/extract-distills-long.md";
import summarizeSource from "../templates/prompts/summarize-source.md";
import triageSuggest from "../templates/prompts/triage-suggest.md";

const FEEDBACK_DIR = ".feedback";

const SUBDIRS = [
  "distills",
  "sources",
  "context",
  "context/areas",
  "context/customers",
  "context/signals",
  "prompts",
];

const PROMPT_FILES: Record<string, string> = {
  "extract-distills.md": extractDistills,
  "extract-distills-long.md": extractDistillsLong,
  "summarize-source.md": summarizeSource,
  "triage-suggest.md": triageSuggest,
};

export interface DistillConfig {
  mode: "b2b" | "b2c";
  segments: string[];
  [key: string]: unknown;
}

export async function readConfig(): Promise<DistillConfig> {
  const feedbackPath = getWorkspaceFeedbackPath();
  if (!feedbackPath) {
    return defaultConfig as DistillConfig;
  }
  const configPath = path.join(feedbackPath, "config.json");
  try {
    const raw = await fs.promises.readFile(configPath, "utf-8");
    return JSON.parse(raw) as DistillConfig;
  } catch {
    return defaultConfig as DistillConfig;
  }
}

export function getWorkspaceFeedbackPath(): string | undefined {
  const workspaceRoot = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;
  if (!workspaceRoot) {
    return undefined;
  }
  return path.join(workspaceRoot, FEEDBACK_DIR);
}

export async function initFeedbackDirectory(): Promise<void> {
  const feedbackPath = getWorkspaceFeedbackPath();
  if (!feedbackPath) {
    vscode.window.showWarningMessage(
      "Distill: No workspace folder open. Open a folder to use Distill."
    );
    return;
  }

  // Create subdirectories
  for (const subdir of SUBDIRS) {
    const dirPath = path.join(feedbackPath, subdir);
    await fs.promises.mkdir(dirPath, { recursive: true });
  }

  // Write config.json only if it doesn't exist
  const configPath = path.join(feedbackPath, "config.json");
  if (!fs.existsSync(configPath)) {
    await fs.promises.writeFile(
      configPath,
      JSON.stringify(defaultConfig, null, 2) + "\n",
      "utf-8"
    );
  }

  // Write prompt files only if they don't exist
  for (const [filename, content] of Object.entries(PROMPT_FILES)) {
    const promptPath = path.join(feedbackPath, "prompts", filename);
    if (!fs.existsSync(promptPath)) {
      await fs.promises.writeFile(promptPath, content, "utf-8");
    }
  }
}
