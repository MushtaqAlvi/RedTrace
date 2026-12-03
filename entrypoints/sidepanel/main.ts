import "../../assets/sidebar.css";
import { initializeWorkspace } from "../../utils/persistence";
import type { ExtractedTicket } from "../../utils/types";
import { renderPanel } from "./workspace";

const root = document.getElementById("root")!;
let activeTicket: ExtractedTicket | undefined;

browser.runtime.onMessage.addListener((message: unknown) => {
  const candidate = message as { type?: string; ticket?: ExtractedTicket };
  if (candidate.type === "redtrace:active-ticket" && candidate.ticket) {
    activeTicket = candidate.ticket;
    void render();
  }
});

async function render() {
  root.replaceChildren(await renderPanel(activeTicket, render));
}

void initializeWorkspace()
  .then(async () => {
    activeTicket = await browser.runtime.sendMessage({
      type: "redtrace:get-active-ticket",
    });
    await render();
  })
  .catch(() => render());
