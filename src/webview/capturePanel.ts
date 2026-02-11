import * as vscode from "vscode";
import { writeSource, SourceData } from "../services/sourceWriter";
import { readConfig, DistillConfig } from "../services/workspace";

export class CapturePanel {
  public static currentPanel: CapturePanel | undefined;
  private readonly panel: vscode.WebviewPanel;
  private disposables: vscode.Disposable[] = [];

  private constructor(panel: vscode.WebviewPanel, config: DistillConfig) {
    this.panel = panel;
    this.panel.webview.html = this.getHtml(config);

    this.panel.webview.onDidReceiveMessage(
      async (message) => {
        if (message.command === "submit") {
          try {
            await writeSource(message.data as SourceData);
            this.panel.webview.postMessage({ command: "saved" });
          } catch (err: unknown) {
            const msg = err instanceof Error ? err.message : String(err);
            vscode.window.showErrorMessage(`Distill: Failed to save — ${msg}`);
          }
        }
      },
      undefined,
      this.disposables
    );

    this.panel.onDidDispose(() => this.dispose(), null, this.disposables);
  }

  public static async show(extensionUri: vscode.Uri): Promise<void> {
    if (CapturePanel.currentPanel) {
      CapturePanel.currentPanel.panel.reveal(vscode.ViewColumn.One);
      return;
    }

    const config = await readConfig();

    const panel = vscode.window.createWebviewPanel(
      "distillCapture",
      "Distill: Add Feedback",
      vscode.ViewColumn.One,
      { enableScripts: true }
    );

    CapturePanel.currentPanel = new CapturePanel(panel, config);
  }

  private dispose(): void {
    CapturePanel.currentPanel = undefined;
    for (const d of this.disposables) {
      d.dispose();
    }
    this.disposables = [];
  }

  private getHtml(config: DistillConfig): string {
    const isB2B = config.mode !== "b2c";
    const customerLabel = isB2B ? "Customer Name" : "User / Cohort";
    const customerPlaceholder = isB2B ? "Acme Corp" : "User #1234 or Power Users";
    const segmentOptions = config.segments
      .map((s) => {
        const label = s.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
        return `<option value="${s}">${label}</option>`;
      })
      .join("\n    ");
    const arrField = isB2B
      ? `<label for="arr">ARR <span class="optional">(optional)</span></label>
  <input type="number" id="arr" placeholder="450000" />`
      : "";

    return /* html */ `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Distill: Add Feedback</title>
  <style>
    body {
      font-family: var(--vscode-font-family);
      font-size: var(--vscode-font-size);
      color: var(--vscode-foreground);
      background: var(--vscode-editor-background);
      padding: 20px;
      max-width: 640px;
      margin: 0 auto;
    }
    h1 {
      font-size: 1.4em;
      margin-bottom: 20px;
      font-weight: 600;
    }
    label {
      display: block;
      margin-top: 14px;
      margin-bottom: 4px;
      font-weight: 500;
    }
    input, select, textarea {
      width: 100%;
      padding: 6px 8px;
      border: 1px solid var(--vscode-input-border);
      background: var(--vscode-input-background);
      color: var(--vscode-input-foreground);
      border-radius: 3px;
      font-family: inherit;
      font-size: inherit;
      box-sizing: border-box;
    }
    input:focus, select:focus, textarea:focus {
      outline: 1px solid var(--vscode-focusBorder);
      border-color: var(--vscode-focusBorder);
    }
    textarea {
      min-height: 200px;
      resize: vertical;
    }
    button {
      margin-top: 20px;
      padding: 8px 20px;
      background: var(--vscode-button-background);
      color: var(--vscode-button-foreground);
      border: none;
      border-radius: 3px;
      cursor: pointer;
      font-size: inherit;
      font-weight: 500;
    }
    button:hover {
      background: var(--vscode-button-hoverBackground);
    }
    button:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }
    .optional {
      opacity: 0.7;
      font-weight: normal;
      font-size: 0.9em;
    }
    .success {
      margin-top: 14px;
      padding: 10px;
      background: var(--vscode-inputValidation-infoBackground);
      border: 1px solid var(--vscode-inputValidation-infoBorder);
      border-radius: 3px;
      display: none;
    }
  </style>
</head>
<body>
  <h1>Add Feedback</h1>

  <label for="sourceType">Source Type</label>
  <select id="sourceType">
    <option value="interview">Interview</option>
    <option value="sales_call">Sales Call</option>
    <option value="support_ticket">Support Ticket</option>
    <option value="survey">Survey</option>
    <option value="internal_note">Internal Note</option>
  </select>

  <label for="customer">${customerLabel}</label>
  <input type="text" id="customer" placeholder="${customerPlaceholder}" />

  <label for="segment">Segment</label>
  <select id="segment">
    ${segmentOptions}
  </select>

  ${arrField}

  <label for="rawFeedback">Raw Feedback</label>
  <textarea id="rawFeedback" placeholder="Paste the raw feedback here..."></textarea>

  <label for="sourceUrl">Source URL <span class="optional">(optional)</span></label>
  <input type="text" id="sourceUrl" placeholder="https://..." />

  <button id="submitBtn">Save Source</button>

  <div class="success" id="successMsg">Source saved successfully. You can add another or close this tab.</div>

  <script>
    const vscode = acquireVsCodeApi();
    const isB2B = ${isB2B};

    document.getElementById('submitBtn').addEventListener('click', () => {
      const customer = document.getElementById('customer').value.trim();
      const rawFeedback = document.getElementById('rawFeedback').value.trim();

      if (!customer) {
        return alert('${customerLabel} is required.');
      }
      if (!rawFeedback) {
        return alert('Raw feedback is required.');
      }

      const arrEl = document.getElementById('arr');
      const arrVal = arrEl ? arrEl.value : '';

      const data = {
        customer: customer,
        segment: document.getElementById('segment').value,
        sourceType: document.getElementById('sourceType').value,
        rawFeedback: rawFeedback,
        sourceUrl: document.getElementById('sourceUrl').value.trim() || undefined,
        arr: arrVal ? Number(arrVal) : undefined,
      };

      document.getElementById('submitBtn').disabled = true;
      document.getElementById('submitBtn').textContent = 'Saving...';

      vscode.postMessage({ command: 'submit', data: data });
    });

    window.addEventListener('message', (event) => {
      if (event.data.command === 'saved') {
        document.getElementById('successMsg').style.display = 'block';
        document.getElementById('submitBtn').disabled = false;
        document.getElementById('submitBtn').textContent = 'Save Source';

        // Clear form for next entry
        document.getElementById('customer').value = '';
        const arrEl = document.getElementById('arr');
        if (arrEl) arrEl.value = '';
        document.getElementById('rawFeedback').value = '';
        document.getElementById('sourceUrl').value = '';

        setTimeout(() => {
          document.getElementById('successMsg').style.display = 'none';
        }, 4000);
      }
    });
  </script>
</body>
</html>`;
  }
}
