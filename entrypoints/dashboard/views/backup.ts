import { el } from "../../../utils/dom";
import {
  clearWorkspace,
  exportBackup,
  exportExcel,
  importBackup,
} from "../../../utils/services";

export function backupView() {
  const toast = el("div", { className: "toast", hidden: true });
  const showToast = (message: string) => {
    toast.textContent = message;
    toast.removeAttribute("hidden");
    window.setTimeout(() => toast.setAttribute("hidden", ""), 2500);
  };
  const download = (blob: Blob, name: string) => {
    const url = URL.createObjectURL(blob);
    const anchor = el("a", { href: url, download: name });
    anchor.click();
    URL.revokeObjectURL(url);
  };
  const exportJson = async () => {
    download(
      new Blob([JSON.stringify(await exportBackup(), null, 2)], {
        type: "application/json",
      }),
      `redtrace-backup-${new Date().toISOString().slice(0, 10)}.json`,
    );
    showToast("JSON backup downloaded");
  };
  const exportSpreadsheet = async () => {
    download(
      new Blob([await exportExcel()], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      }),
      "redtrace-export.xlsx",
    );
    showToast("Excel export downloaded");
  };
  const clearAllData = async () => {
    const confirmed = window.confirm(
      "Delete all saved issues, notes, activity, to-dos, settings, and backups from this browser? This cannot be undone.",
    );
    if (!confirmed) return;
    await clearWorkspace();
    showToast("All local RedTrace data was deleted");
  };
  const input = el("input", {
    type: "file",
    accept: "application/json",
    onChange: async (event: Event) => {
      const file = (event.target as HTMLInputElement).files?.[0];
      if (!file) return;
      try {
        await importBackup(JSON.parse(await file.text()));
        showToast("Backup merged successfully");
      } catch (error) {
        showToast(error instanceof Error ? error.message : "Restore failed");
      } finally {
        (event.target as HTMLInputElement).value = "";
      }
    },
  });
  return el(
    "section",
    { className: "backup-grid" },
    el(
      "div",
      { className: "panel" },
      el("h2", { text: "Export your workspace" }),
      el("p", {
        text: "Download a JSON backup or an Excel workbook. Exports are plaintext; use secure storage before sharing them.",
      }),
      el(
        "div",
        { className: "actions" },
        el(
          "button",
          { type: "button", onClick: () => void exportJson() },
          "Export JSON",
        ),
        el(
          "button",
          {
            className: "secondary",
            type: "button",
            onClick: () => void exportSpreadsheet(),
          },
          "Export Excel",
        ),
      ),
    ),
    el(
      "div",
      { className: "panel" },
      el("h2", { text: "Restore backup" }),
      el("p", {
        text: "Import a RedTrace backup to merge locally stored issues, notes, activity, and to-do items into this browser profile.",
      }),
      input,
    ),
    el(
      "div",
      { className: "panel danger-zone" },
      el("h2", { text: "Clear all extension data" }),
      el("p", {
        text: "Permanently remove all saved issues, notes, activity, to-dos, settings, and recovery data from this browser profile.",
      }),
      el(
        "button",
        {
          className: "danger-button",
          type: "button",
          onClick: () => void clearAllData(),
        },
        "Clear all data",
      ),
    ),
    toast,
  );
}
