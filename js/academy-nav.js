(() => {
  const $ = selector => document.querySelector(selector);
  const position = ["r.bqkb.r","pppp.ppp","..n..n..","....p...","..B.P...",".....N..","PPPP.PPP","RNBQK..R"];
  const board = $(".opening");
  for (const [rank,row] of position.entries()) {
    for (const [file,piece] of Array.from(row).entries()) {
      const square = document.createElement("span");
      if ((rank+file)%2) square.className = "dark";
      if ((rank===0 && file===6)||(rank===2 && file===5)) square.classList.add("last");
      if (piece!==".") {
        const color = piece===piece.toUpperCase() ? "w" : "b";
        square.style.backgroundImage = "url(assets/chess-pieces/"+color+piece.toUpperCase()+".svg)";
      }
      board.append(square);
    }
  }
  const input = $("#hub-search-input");
  const finder = $("#site-finder");
  $("#find-all").onclick = () => {
    finder.showModal();
    $("#user-search")?.focus();
  };
  const sections = [...document.querySelectorAll(".hub-section:not(#section-jouer)")];
  const links = [...document.querySelectorAll(".mast nav a,.shelf a")];
  function selectSection(scroll) {
    const target = document.getElementById(location.hash.slice(1));
    const section = sections.find(item=>item.contains(target)) || sections[0];
    const query = input.value.trim();
    document.body.classList.toggle("filtering",!!query);
    for (const item of sections) item.classList.toggle("current",item===section);
    for (const link of links) {
      if (!query && link.hash==="#"+section.id) link.setAttribute("aria-current","location");
      else link.removeAttribute("aria-current");
    }
    $("#no-results").hidden = !query || !!document.querySelector("[data-hub-module]:not([hidden])");
    if (!scroll || !target || query) return;
    if (target.matches("details")) target.open=true;
    if (section.contains(target)) {
      section.querySelector("details").open=true;
      (target===section ? $(".directory") : target).scrollIntoView();
    } else if (target.id==="accueil") window.scrollTo(0,0);
  }
  function navigate() {
    if (input.value) {
      input.value="";
      input.dispatchEvent(new Event("input",{bubbles:true}));
      input.blur();
    }
    selectSection(true);
  }
  window.addEventListener("hashchange",navigate);
  window.addEventListener("load",()=>selectSection(true));
  document.addEventListener("click",e=>{
    const link=e.target.closest('a[href^="#"]');
    if (link && link.hash===location.hash) requestAnimationFrame(navigate);
  });
  input.addEventListener("input",()=>requestAnimationFrame(()=>selectSection(false)));
  new MutationObserver(()=>selectSection(false)).observe($("#hub-search-count"),{childList:true});
  selectSection(false);
  document.body.classList.add("ready");
})();
