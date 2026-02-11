import * as vscode from "vscode";
import { initFeedbackDirectory } from "./services/workspace";
import { registerCaptureCommand } from "./commands/capture";
import { registerOpenSettingsCommand } from "./commands/openSettings";

export async function activate(
  context: vscode.ExtensionContext
): Promise<void> {
  await initFeedbackDirectory();
  context.subscriptions.push(
    registerCaptureCommand(context),
    registerOpenSettingsCommand()
  );
}

export function deactivate(): void {
  // no-op
}
