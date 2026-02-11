import * as vscode from "vscode";
import { getWorkspaceFeedbackPath } from "../services/workspace";
import * as path from "path";

export function registerOpenSettingsCommand(): vscode.Disposable {
  return vscode.commands.registerCommand("distill.openSettings", async () => {
    const feedbackPath = getWorkspaceFeedbackPath();
    if (!feedbackPath) {
      vscode.window.showWarningMessage(
        "Distill: No workspace folder open."
      );
      return;
    }
    const configUri = vscode.Uri.file(path.join(feedbackPath, "config.json"));
    await vscode.window.showTextDocument(configUri);
  });
}
