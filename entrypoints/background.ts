import { initializeWorkspace } from "../utils/persistence";
import type { ExtractedTicket } from "../utils/types";

type SidebarActionApi = { open: () => Promise<void> };
type RedTraceMessage =
  | { type: "redtrace:ticket-detected"; ticket: ExtractedTicket }
  | { type: "redtrace:get-active-ticket" };

const activeTickets = new Map<number, ExtractedTicket>();

export default defineBackground(() => {
  void initializeWorkspace();
  const firefoxSidebar = (
    browser as unknown as { sidebarAction?: SidebarActionApi }
  ).sidebarAction;
  const chromiumSidePanel = browser.sidePanel;

  // Chrome and Edge open their native Side Panel directly from the toolbar icon.
  chromiumSidePanel
    ?.setPanelBehavior({ openPanelOnActionClick: true })
    .catch(() => undefined);

  const toolbarAction = browser.action ?? browser.browserAction;
  toolbarAction?.onClicked.addListener(async () => {
    // Firefox does not implement Chrome's Side Panel API, so open its Sidebar.
    if (firefoxSidebar) await firefoxSidebar.open();
  });

  browser.runtime.onMessage.addListener(
    async (message: RedTraceMessage, sender) => {
      if (message.type === "redtrace:ticket-detected") {
        // Detection is read-only. An issue becomes saved only after the user adds
        // it from the panel or creates a note, activity entry, or status update.
        if (sender.tab?.id != null)
          activeTickets.set(sender.tab.id, message.ticket);
        void browser.runtime
          .sendMessage({
            type: "redtrace:active-ticket",
            ticket: message.ticket,
          })
          .catch(() => undefined);
        return message.ticket;
      }

      if (message.type === "redtrace:get-active-ticket") {
        const [tab] = await browser.tabs.query({
          active: true,
          currentWindow: true,
        });
        return tab?.id == null ? undefined : activeTickets.get(tab.id);
      }

      return undefined;
    },
  );

  browser.tabs.onRemoved.addListener((tabId) => activeTickets.delete(tabId));
});
