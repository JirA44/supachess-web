(() => {
  const bar = document.getElementById("hub-search-bar");
  function offset() {
    document.documentElement.style.setProperty("--academy-offset", (bar?.offsetHeight || 0) + 16 + "px");
  }
  function reveal() {
    const target = document.getElementById(location.hash.slice(1));
    if (!target?.matches(".hub-section, #section-legendaires details, #accueil")) return;
    if (target.matches(".hub-section")) target.querySelector("details").open = true;
    for (let folder = target.closest("details"); folder; folder = folder.parentElement.closest("details")) folder.open = true;
    target.scrollIntoView({block:"start"});
  }
  offset();
  if (bar && window.ResizeObserver) new ResizeObserver(offset).observe(bar);
  window.addEventListener("hashchange", reveal);
  window.addEventListener("load", reveal);
  document.addEventListener("click", event => {
    if (event.target.closest(".academy-links a, .hub-nav a")?.hash === location.hash) requestAnimationFrame(reveal);
  });
})();
