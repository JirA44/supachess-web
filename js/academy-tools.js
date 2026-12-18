(() => {
  const $ = selector => document.querySelector(selector);
  const settings = $("#settings");
  document.addEventListener("click", e => {
    if (!settings.contains(e.target)) settings.open = false;
  });
  document.addEventListener("keydown", e => {
    if (e.key==="Escape" && settings.open) {
      settings.open=false;
      settings.querySelector("summary").focus();
    }
  });
  function mountTools() {
    const controls = $(".supachess-global-settings");
    const account = $(".cn-auth-bar");
    if (controls && !settings.contains(controls)) settings.append(controls);
    if (account && !$("#account-slot").contains(account)) $("#account-slot").append(account);
  }
  new MutationObserver(mountTools).observe(document.body,{childList:true});
  mountTools();
})();
