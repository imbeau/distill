import * as vscode from "vscode";
import * as fs from "fs";
import * as path from "path";
import matter from "gray-matter";
import { getWorkspaceFeedbackPath } from "./workspace";

export interface SourceData {
  customer: string;
  segment: string;
  arr?: number;
  sourceType: string;
  rawFeedback: string;
  sourceUrl?: string;
}

const SOURCE_TYPE_SLUGS: Record<string, string> = {
  interview: "interview",
  "sales_call": "sales-call",
  "support_ticket": "support-ticket",
  survey: "survey",
  "internal_note": "internal-note",
};

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function formatDate(date: Date): string {
  return date.toISOString().split("T")[0];
}

function formatSourceTypeLabel(sourceType: string): string {
  return sourceType
    .split("_")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

export async function writeSource(data: SourceData): Promise<string> {
  const feedbackPath = getWorkspaceFeedbackPath();
  if (!feedbackPath) {
    throw new Error("No workspace folder open");
  }

  const sourcesDir = path.join(feedbackPath, "sources");
  await fs.promises.mkdir(sourcesDir, { recursive: true });

  const date = new Date();
  const dateStr = formatDate(date);
  const customerSlug = slugify(data.customer);
  const typeSlug = SOURCE_TYPE_SLUGS[data.sourceType] || slugify(data.sourceType);
  const filename = `${dateStr}-${customerSlug}-${typeSlug}.md`;

  const frontmatter: Record<string, unknown> = {
    customer: `[[${data.customer}]]`,
    segment: data.segment,
    source_type: data.sourceType,
    date: dateStr,
    captured_by: "",
    source_url: data.sourceUrl || "",
    distills: [],
  };

  if (data.arr) {
    frontmatter.arr = data.arr;
  }

  const sourceTypeLabel = formatSourceTypeLabel(data.sourceType);
  const body = `\n# ${data.customer} — ${sourceTypeLabel} — ${dateStr}\n\n## Raw Feedback\n${data.rawFeedback}\n`;

  const content = matter.stringify(body, frontmatter);

  const filePath = path.join(sourcesDir, filename);
  await fs.promises.writeFile(filePath, content, "utf-8");

  vscode.window.showInformationMessage(`Source saved: ${filename}`);
  return filename;
}
