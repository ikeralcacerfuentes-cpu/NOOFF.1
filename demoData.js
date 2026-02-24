// demoData.js — datos y textos para hacer que “parezca real”
const NOOFF_STORAGE_KEY = "nooff_demo_v1";

const DemoDefaults = {
  user: {
    name: "Demo",
    email: "demo@nooff.app"
  },
  device: {
    id: "NOOFF-DEMO-001",
    name: "iPhone de Marta",
    status: "normal", // normal | recovery | recovered
    moduleActive: true,
    network: "LTE-M / NB-IoT",
    batteryPct: 86,
    lastPulseAt: null,
    recoveryStartedAt: null,
    // counters
    pingNumber: 0,
    // demo speed
    speed: 1
  }
};

// Eventos “creíbles” para que aparezcan en timeline
const DemoEventsScript = [
  { title: "Evento de riesgo detectado", meta: "Patrón de movimiento anómalo", kind: "risk" },
  { title: "Apagado abrupto registrado", meta: "Energía principal interrumpida", kind: "power" },
  { title: "Módulo Nooff entra en modo autónomo", meta: "Aislamiento energético activado", kind: "module" },
  { title: "Conectividad de baja potencia activa", meta: "Canal NB-IoT/LTE-M disponible", kind: "net" },
  { title: "Ping mínimo enviado", meta: "Paquete cifrado transmitido", kind: "ping" },
  { title: "Trayectoria cifrada guardada", meta: "Memoria segura: OK", kind: "sec" },
  { title: "Movimiento continuo", meta: "Sin parada significativa", kind: "motion" },
  { title: "Ping mínimo enviado", meta: "Actualización periódica", kind: "ping" },
  { title: "Señal estable", meta: "Potencia adaptativa (simulada)", kind: "net" },
  { title: "Ping mínimo enviado", meta: "Latencia baja (simulada)", kind: "ping" },
  { title: "Movimiento disminuye", meta: "Posible entrada en sala / público", kind: "motion" },
  { title: "Dispositivo detenido", meta: "0 movimiento detectado", kind: "motion" },
  { title: "Estado: localizado (simulado)", meta: "Punto final coherente con patrón", kind: "ok" }
];

// helpers
function loadDemoState() {
  const raw = localStorage.getItem(NOOFF_STORAGE_KEY);
  if (!raw) return null;
  try { return JSON.parse(raw); } catch { return null; }
}
function saveDemoState(state) {
  localStorage.setItem(NOOFF_STORAGE_KEY, JSON.stringify(state));
}
function seedDemo() {
  const state = {
    user: { ...DemoDefaults.user },
    device: { ...DemoDefaults.device },
    events: [],
    // internal
    _scriptIndex: 0,
    _fastMode: false
  };
  saveDemoState(state);
  return state;
}
function getStateOrSeed() {
  return loadDemoState() || seedDemo();
}
function formatTime(ts) {
  const d = new Date(ts);
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}