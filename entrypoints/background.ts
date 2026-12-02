import { upsertTicket } from '../utils/services';
import type { ExtractedTicket, Ticket } from '../utils/types';

type SidebarActionApi = { open: () => Promise<void> };
type RedTraceMessage =
  | { type: 'redtrace:ticket-detected'; ticket: ExtractedTicket }
  | { type: 'redtrace:get-active-ticket' };

const activeTickets = new Map<number, Ticket>();

export default defineBackground(() => {
  const firefoxSidebar = (browser as unknown as { sidebarAction?: SidebarActionApi }).sidebarAction;
  const chromiumSidePanel = browser.sidePanel;

  chromiumSidePanel?.setPanelBehavior({ openPanelOnActionClick: true }).catch(() => undefined);

  const toolbarAction = browser.action ?? browser.browserAction;
  toolbarAction?.onClicked.addListener(async () => {
    if (firefoxSidebar) {
      await firefoxSidebar.open();
      return;
    }

    const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
    if (chromiumSidePanel && tab?.windowId != null) await chromiumSidePanel.open({ windowId: tab.windowId });
  });

  browser.runtime.onMessage.addListener(async (message: RedTraceMessage, sender) => {
    if (message.type === 'redtrace:ticket-detected') {
      const ticket = await upsertTicket(message.ticket);
      if (sender.tab?.id != null) activeTickets.set(sender.tab.id, ticket);
      void browser.runtime.sendMessage({ type: 'redtrace:active-ticket', ticket }).catch(() => undefined);
      return ticket;
    }

    if (message.type === 'redtrace:get-active-ticket') {
      const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
      return tab?.id == null ? undefined : activeTickets.get(tab.id);
    }

    return undefined;
  });

  browser.tabs.onRemoved.addListener(tabId => activeTickets.delete(tabId));
});
