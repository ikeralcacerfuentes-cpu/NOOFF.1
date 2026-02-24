// device.js — motor de demo: activar recuperación -> vídeo + HUD + eventos + alarma
(function(){
  const params = new URLSearchParams(location.search);
  const deviceId = params.get("id");

  const deviceTitle = document.getElementById("deviceTitle");
  const deviceSubtitle = document.getElementById("deviceSubtitle");
  const statusLine = document.getElementById("statusLine");

  const chipModule = document.getElementById("chipModule");
  const chipNet = document.getElementById("chipNet");
  const chipBattery = document.getElementById("chipBattery");

  const activateBtn = document.getElementById("activateBtn");
  const soundBtn = document.getElementById("soundBtn");
  const stopSoundBtn = document.getElementById("stopSoundBtn");
  const recoveredBtn = document.getElementById("recoveredBtn");
  const resetBtn = document.getElementById("resetBtn");
  const fastBtn = document.getElementById("fastBtn");

  const trackingCard = document.getElementById("trackingCard");
  const routeVideo = document.getElementById("routeVideo");
  const alarmAudio = document.getElementById("alarmAudio");

  const hudPing = document.getElementById("hudPing");
  const hudAcc = document.getElementById("hudAcc");
  const hudSignal = document.getElementById("hudSignal");
  const hudMotion = document.getElementById("hudMotion");

  const lastPulse = document.getElementById("lastPulse");
  const liveBadge = document.getElementById("liveBadge");

  const eventsList = document.getElementById("eventsList");
  const eventsEmpty = document.getElementById("eventsEmpty");

  let timer = null;

  function ensure() {
    const st = getStateOrSeed();
    if (!st.device || st.device.id !== deviceId) {
      // si entras directo sin seed, te seed-ea
      seedDemo();
      return getStateOrSeed();
    }
    return st;
  }

  function statusText(status) {
    if (status === "normal") return "Estado normal. Seguimiento inactivo.";
    if (status === "recovery") return "Modo recuperación ACTIVADO. Seguimiento mínimo en curso (simulado).";
    if (status === "recovered") return "Dispositivo marcado como recuperado. Seguimiento detenido.";
    return "—";
  }

  function setHudFromState(st) {
    const d = st.device;

    // ping count
    hudPing.textContent = `Ping #${String(d.pingNumber).padStart(2,"0")}`;

    // simulated accuracy + signal
    const acc = 20 + Math.floor(Math.random() * 55); // 20-75m
    hudAcc.textContent = `± ${acc} m`;

    const sig = 2 + Math.floor(Math.random() * 3); // 2-4
    hudSignal.textContent = `Señal ${sig}/4`;

    // motion changes through script
    const idx = st._scriptIndex || 0;
    const motion = idx < 9 ? "EN MOVIMIENTO" : (idx < 11 ? "DISMINUYE" : "0 MOVIMIENTO");
    hudMotion.textContent = `Movimiento: ${motion}`;

    // last pulse
    d.lastPulseAt = Date.now();
    lastPulse.textContent = `Último pulso: ${formatTime(d.lastPulseAt)}`;
  }

  function render() {
    const st = ensure();
    const d = st.device;

    deviceTitle.textContent = d.name;
    deviceSubtitle.textContent = `ID: ${d.id} · ${st.user?.name || "Demo"}`;
    statusLine.textContent = statusText(d.status);

    chipModule.textContent = d.moduleActive ? "Módulo activo" : "Módulo inactivo";
    chipNet.textContent = d.network;
    chipBattery.textContent = `Autonomía: ${d.batteryPct}%`;

    // Tracking card visibility
    if (d.status === "recovery") {
      trackingCard.style.display = "block";
      liveBadge.textContent = "LIVE";
      liveBadge.classList.add("badge-live");
      soundBtn.disabled = false;
      recoveredBtn.disabled = false;
    } else {
      trackingCard.style.display = "none";
      soundBtn.disabled = true;
      recoveredBtn.disabled = true;
      stopSoundBtn.disabled = true;
    }

    // Activate button
    activateBtn.disabled = (d.status !== "normal");
    if (d.status === "normal") activateBtn.textContent = "Activar recuperación";
    if (d.status === "recovery") activateBtn.textContent = "Recuperación activa";
    if (d.status === "recovered") activateBtn.textContent = "Recuperado";

    // Events
    eventsList.innerHTML = "";
    if (!st.events || st.events.length === 0) {
      eventsEmpty.style.display = "block";
    } else {
      eventsEmpty.style.display = "none";
      st.events.slice().reverse().forEach(ev => {
        const html = `
          <div class="event">
            <div class="ev-ic"></div>
            <div class="ev-main">
              <div class="ev-title">${ev.title}</div>
              <div class="ev-meta">${ev.meta} · ${formatTime(ev.at)}</div>
            </div>
          </div>
        `;
        eventsList.insertAdjacentHTML("beforeend", html);
      });
    }

    saveDemoState(st);
  }

  function pushEvent(st, scriptItem) {
    const ev = {
      title: scriptItem.title,
      meta: scriptItem.meta,
      at: Date.now()
    };
    st.events = st.events || [];
    st.events.push(ev);

    // update counters
    if (scriptItem.kind === "ping") st.device.pingNumber += 1;

    // slight battery drain simulation
    if (st.device.status === "recovery") {
      st.device.batteryPct = Math.max(62, st.device.batteryPct - (st._fastMode ? 0 : 1));
    }
  }

  function startScriptLoop() {
    stopScriptLoop();

    const tick = () => {
      const st = ensure();
      if (st.device.status !== "recovery") return;

      // Update HUD each tick (realism)
      setHudFromState(st);

      // Add event progressively
      if (st._scriptIndex < DemoEventsScript.length) {
        pushEvent(st, DemoEventsScript[st._scriptIndex]);
        st._scriptIndex += 1;
      } else {
        // keep generating pings every few ticks for realism
        if (Math.random() > 0.55) {
          pushEvent(st, { title: "Ping mínimo enviado", meta: "Actualización periódica", kind: "ping" });
        }
      }

      saveDemoState(st);
      render();
    };

    const interval = () => stInterval(ensure());

    function stInterval(st) {
      // base 2600ms, fast mode 900ms
      return st._fastMode ? 900 : 2600;
    }

    // run immediately, then interval
    tick();
    timer = setInterval(() => {
      // interval can change with fast mode; we simulate by clearing/restarting if needed
      tick();
    }, 1200); // internal heartbeat; fast/normal controlled by script content and UI
  }

  function stopScriptLoop() {
    if (timer) clearInterval(timer);
    timer = null;
  }

  async function safePlayVideo() {
    try {
      routeVideo.currentTime = 0;
      await routeVideo.play();
    } catch {
      // autoplay might fail without user gesture; user already clicked activate, usually fine
    }
  }

  activateBtn.addEventListener("click", async () => {
    const st = ensure();
    const d = st.device;

    const ok = confirm("Activar modo recuperación (simulado). ¿Continuar?");
    if (!ok) return;

    d.status = "recovery";
    d.recoveryStartedAt = Date.now();
    d.pingNumber = 0;
    st.events = [];
    st._scriptIndex = 0;
    st._fastMode = false;

    saveDemoState(st);
    render();

    // Start tracking visuals
    trackingCard.style.display = "block";
    await safePlayVideo();

    // Start event loop
    startScriptLoop();
  });

  soundBtn.addEventListener("click", async () => {
    const st = ensure();
    if (st.device.status !== "recovery") return;

    try {
      alarmAudio.loop = true;
      await alarmAudio.play();
      soundBtn.disabled = true;
      stopSoundBtn.disabled = false;

      // add event
      st.events = st.events || [];
      st.events.push({ title: "Sonido remoto activado", meta: "Alarma emitida (simulada)", at: Date.now() });
      saveDemoState(st);
      render();
    } catch {
      alert("No se pudo reproducir el sonido. Verifica assets/alarm.mp3");
    }
  });

  stopSoundBtn.addEventListener("click", () => {
    alarmAudio.pause();
    alarmAudio.currentTime = 0;
    stopSoundBtn.disabled = true;
    soundBtn.disabled = false;
  });

  recoveredBtn.addEventListener("click", () => {
    const st = ensure();
    const ok = confirm("Marcar como recuperado (simulado). ¿Continuar?");
    if (!ok) return;

    // stop audio and script
    alarmAudio.pause();
    alarmAudio.currentTime = 0;
    stopScriptLoop();

    st.device.status = "recovered";
    st.events = st.events || [];
    st.events.push({ title: "Dispositivo recuperado", meta: "Caso cerrado (simulado)", at: Date.now() });

    saveDemoState(st);
    render();
    alert("Recuperado. Puedes resetear para repetir la demo.");
  });

  fastBtn.addEventListener("click", () => {
    const st = ensure();
    st._fastMode = !st._fastMode;
    saveDemoState(st);
    fastBtn.textContent = st._fastMode ? "Velocidad normal" : "Acelerar demo";

    // add event
    st.events = st.events || [];
    st.events.push({
      title: st._fastMode ? "Modo demo acelerado" : "Modo demo normal",
      meta: "Ritmo de eventos ajustado (simulado)",
      at: Date.now()
    });
    saveDemoState(st);
    render();
  });

  resetBtn.addEventListener("click", () => {
    localStorage.removeItem(NOOFF_STORAGE_KEY);
    stopScriptLoop();
    alarmAudio.pause();
    alarmAudio.currentTime = 0;
    alert("Demo reseteada.");
    location.href = "app.html";
  });

  // init
  const st = ensure();
  render();

  // If already in recovery, resume video + script
  if (st.device.status === "recovery") {
    trackingCard.style.display = "block";
    safePlayVideo();
    startScriptLoop();
  }
})();