// app.js — “login” fake + lista de dispositivo demo
(function(){
  const nameInput = document.getElementById("nameInput");
  const emailInput = document.getElementById("emailInput");
  const fakeLoginBtn = document.getElementById("fakeLoginBtn");
  const resetBtn = document.getElementById("resetBtn");
  const seedBtn = document.getElementById("seedBtn");

  const devicesList = document.getElementById("devicesList");
  const emptyState = document.getElementById("emptyState");

  function ensure() {
    return getStateOrSeed();
  }

  function render() {
    const st = ensure();

    nameInput.value = st.user?.name || "";
    emailInput.value = st.user?.email || "";

    devicesList.innerHTML = "";

    if (!st.device) {
      emptyState.style.display = "block";
      return;
    }
    emptyState.style.display = "none";

    const statusMap = {
      normal: { label: "Normal", badge: "badge" },
      recovery: { label: "Recuperación", badge: "badge badge-live" },
      recovered: { label: "Recuperado", badge: "badge badge-ok" }
    };
    const s = statusMap[st.device.status] || statusMap.normal;

    const last = st.device.lastPulseAt
      ? `Último pulso: ${formatTime(st.device.lastPulseAt)}`
      : "Último pulso: —";

    const html = `
      <div class="item">
        <div>
          <div><a href="device.html?id=${encodeURIComponent(st.device.id)}"><strong>${st.device.name}</strong></a></div>
          <div class="muted">${last} · Red: ${st.device.network} · Autonomía: ${st.device.batteryPct}%</div>
        </div>
        <div class="${s.badge}">${s.label}</div>
      </div>
    `;
    devicesList.insertAdjacentHTML("beforeend", html);
  }

  fakeLoginBtn.addEventListener("click", () => {
    const st = ensure();
    st.user.name = (nameInput.value || "Demo").trim();
    st.user.email = (emailInput.value || "demo@nooff.app").trim();
    saveDemoState(st);
    alert(`Entraste como ${st.user.name} (simulado).`);
    render();
  });

  seedBtn.addEventListener("click", () => {
    seedDemo();
    render();
    alert("Demo cargada.");
  });

  resetBtn.addEventListener("click", () => {
    localStorage.removeItem(NOOFF_STORAGE_KEY);
    render();
    alert("Demo reseteada.");
  });

  render();
})();