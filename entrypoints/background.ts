export default defineBackground(() => {
  // Firefox MV2 exposes browserAction, while Chromium MV3 exposes action.
  const toolbarAction = browser.action ?? browser.browserAction;
  toolbarAction.onClicked.addListener(async () => { await browser.tabs.create({ url: browser.runtime.getURL('/dashboard.html') }); });
});
