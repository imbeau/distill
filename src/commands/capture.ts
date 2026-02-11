import * as vscode from "vscode";
import { CapturePanel } from "../webview/capturePanel";

export function registerCaptureCommand(
  context: vscode.ExtensionContext
): vscode.Disposable {
  return vscode.commands.registerCommand("distill.capture", () => {
    CapturePanel.show(context.extensionUri);
  });
}
