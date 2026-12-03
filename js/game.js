(() => {
  const SAVE_KEY = "desktop-exe-save-v1";
  const initialState = {
    data: 0, totalData: 0, clickLevel: 0, cpuLevel: 0, ramLevel: 0,
    calcUnlocked: false, defragUnlocked: false, paintUnlocked: false
  };
  let state = loadGame();
  let zIndex = 5;
  let toastTimer;

  const $ = (id) => document.getElementById(id);
  const format = (n) => {
    if (n < 1000) return Number.isInteger(n) ? String(n) : n.toFixed(1);
    const units = ["K", "M", "B", "T", "Qa"];
    let value = n, unit = -1;
    while (value >= 1000 && unit < units.length - 1) { value /= 1000; unit++; }
    return value.toFixed(value >= 100 ? 0 : value >= 10 ? 1 : 2) + units[unit];
  };
  const clickPower = () => 1 + state.clickLevel + (state.calcUnlocked ? 1 : 0) + (state.paintUnlocked ? 5 : 0);
  const passivePower = () => state.cpuLevel + (state.defragUnlocked ? 2 : 0);
  const multiplier = () => 1 + state.ramLevel * 0.1;
  const perClick = () => clickPower() * multiplier();
  const perSecond = () => passivePower() * multiplier();

  function loadGame() {
    try {
      const saved = JSON.parse(localStorage.getItem(SAVE_KEY));
      return saved ? { ...initialState, ...saved } : { ...initialState };
    } catch { return { ...initialState }; }
  }
  function saveGame() {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
    showToast("Game saved successfully.");
  }
  function addData(amount) {
    state.data += amount;
    state.totalData += amount;
    render();
  }
  function showToast(message) {
    const toast = $("toast");
    toast.textContent = message;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 1800);
  }

  const upgrades = [
    { id:"click", name:"Better Mouse", description:"+1 Data per click", base:10, scale:1.5, level:() => state.clickLevel, buy:() => state.clickLevel++ },
    { id:"cpu", name:"Faster CPU", description:"+1 Data per second", base:25, scale:1.65, level:() => state.cpuLevel, buy:() => state.cpuLevel++ },
    { id:"ram", name:"More RAM", description:"+10% to all production", base:100, scale:2, level:() => state.ramLevel, buy:() => state.ramLevel++ }
  ];
  const costOf = (upgrade) => Math.ceil(upgrade.base * Math.pow(upgrade.scale, upgrade.level()));

  function renderUpgrades() {
    $("upgrade-list").innerHTML = "";
    upgrades.forEach(upgrade => {
      const cost = costOf(upgrade);
      const row = document.createElement("div");
      row.className = "upgrade";
      row.innerHTML = `<h3>${upgrade.name} <span>(Lv. ${upgrade.level()})</span></h3>
        <p>${upgrade.description}</p>
        <button ${state.data < cost ? "disabled" : ""} data-buy="${upgrade.id}">${format(cost)} Data</button>`;
      $("upgrade-list").appendChild(row);
    });
    $("upgrade-list").querySelectorAll("[data-buy]").forEach(button => {
      button.addEventListener("click", () => buyUpgrade(button.dataset.buy));
    });
  }

  function render() {
    $("data-count").textContent = format(state.data);
    $("click-rate").textContent = format(perClick());
    $("passive-rate").textContent = format(perSecond());
    $("computer-total").textContent = format(state.totalData);
    $("computer-cpu").textContent = state.cpuLevel ? `CPU Lv. ${state.cpuLevel}` : "Basic CPU";
    $("computer-ram").textContent = `${8 + state.ramLevel * 8} MB RAM`;
    $("calc-desktop").classList.toggle("locked", !state.calcUnlocked);
    $("defrag-desktop").classList.toggle("locked", !state.defragUnlocked);
    $("paint-desktop").classList.toggle("locked", !state.paintUnlocked);
    renderUpgrades();
    renderTaskbar();
  }

  function buyUpgrade(id) {
    const upgrade = upgrades.find(item => item.id === id);
    if (!upgrade) return;
    const cost = costOf(upgrade);
    if (state.data < cost) return;
    state.data -= cost;
    upgrade.buy();
    showToast(`${upgrade.name} upgraded!`);
    render();
  }

  function unlockApp(app) {
    const rules = {
      calc: { cost:250, flag:"calcUnlocked", label:"CALC.EXE", message:"CALC.EXE installed. +1 click power!" },
      defrag: { cost:500, flag:"defragUnlocked", label:"DEFRAG.EXE", message:"DEFRAG.EXE installed. +2 Data/sec!" },
      paint: { cost:1000, flag:"paintUnlocked", label:"PAINT.EXE", message:"PAINT.EXE installed. +5 click power!" }
    };
    const rule = rules[app];
    if (!rule || state[rule.flag]) return false;
    if (state.data < rule.cost) { showToast(`${rule.cost} Data required to install ${rule.label}.`); return false; }
    state.data -= rule.cost;
    state[rule.flag] = true;
    showToast(rule.message);
    render();
    return true;
  }

  function openWindow(name) {
    if (["calc","defrag","paint"].includes(name) && !state[`${name}Unlocked`]) {
      unlockApp(name);
      if (!state[`${name}Unlocked`]) return;
    }
    const win = document.querySelector(`[data-window="${name}"]`);
    if (!win) return;
    win.style.display = "block";
    win.style.zIndex = ++zIndex;
    $("start-menu").hidden = true;
    renderTaskbar(name);
  }
  function closeWindow(name) {
    const win = document.querySelector(`[data-window="${name}"]`);
    if (win) win.style.display = "none";
    renderTaskbar();
  }
  function renderTaskbar(activeName) {
    const container = $("taskbar-apps");
    container.innerHTML = "";
    document.querySelectorAll(".window").forEach(win => {
      if (win.style.display === "none") return;
      const name = win.dataset.window;
      const title = win.querySelector(".window-title").textContent.trim();
      const button = document.createElement("button");
      button.className = "task-app" + ((activeName || "data") === name ? " active" : "");
      button.textContent = title;
      button.addEventListener("click", () => {
        if (win.style.display !== "none" && win.style.zIndex == zIndex) closeWindow(name);
        else openWindow(name);
      });
      container.appendChild(button);
    });
  }

  $("generate-button").addEventListener("click", () => addData(perClick()));
  document.querySelectorAll("[data-open]").forEach(button => button.addEventListener("click", () => openWindow(button.dataset.open)));
  document.querySelectorAll("[data-close]").forEach(button => button.addEventListener("click", () => closeWindow(button.dataset.close)));
  $("start-button").addEventListener("click", () => $("start-menu").hidden = !$("start-menu").hidden);
  $("save-button").addEventListener("click", saveGame);
  $("start-menu").addEventListener("click", event => {
    if (event.target.closest("[data-open]")) $("start-menu").hidden = true;
  });
  document.addEventListener("click", event => {
    const win = event.target.closest(".window");
    if (win) { win.style.zIndex = ++zIndex; renderTaskbar(win.dataset.window); }
    if (!event.target.closest("#start-menu, #start-button") && !$("start-menu").hidden) $("start-menu").hidden = true;
  });

  // Drag windows by their title bars.
  document.querySelectorAll("[data-drag]").forEach(bar => {
    let drag = null;
    bar.addEventListener("pointerdown", event => {
      if (event.target.closest("button")) return;
      const win = bar.closest(".window");
      win.style.zIndex = ++zIndex;
      const rect = win.getBoundingClientRect();
      drag = { x:event.clientX, y:event.clientY, left:rect.left, top:rect.top };
      bar.setPointerCapture(event.pointerId);
    });
    bar.addEventListener("pointermove", event => {
      if (!drag) return;
      const win = bar.closest(".window");
      const maxLeft = window.innerWidth - 100;
      const maxTop = window.innerHeight - 75;
      win.style.left = `${Math.max(0, Math.min(maxLeft, drag.left + event.clientX - drag.x))}px`;
      win.style.top = `${Math.max(0, Math.min(maxTop, drag.top + event.clientY - drag.y))}px`;
    });
    bar.addEventListener("pointerup", () => drag = null);
    bar.addEventListener("pointercancel", () => drag = null);
  });

  // Double-click locked desktop icons to purchase their application.
  document.querySelectorAll(".desktop-icon.locked").forEach(icon => {
    icon.addEventListener("dblclick", () => unlockApp(icon.dataset.open));
  });

  function updateClock() {
    $("clock").textContent = new Date().toLocaleTimeString([], { hour:"numeric", minute:"2-digit" });
  }
  updateClock();
  setInterval(updateClock, 15000);
  setInterval(() => {
    const production = perSecond();
    if (production > 0) addData(production);
  }, 1000);
  setInterval(() => localStorage.setItem(SAVE_KEY, JSON.stringify(state)), 10000);
  window.addEventListener("beforeunload", () => localStorage.setItem(SAVE_KEY, JSON.stringify(state)));

  render();
})();