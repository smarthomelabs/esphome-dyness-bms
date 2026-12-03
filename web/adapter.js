// Bridges the ESPHome web_server (v3) event stream to the dashboard's window.dynessUpdate().
// ESPHome sends SSE "state" events: {"id":"sensor/Voltage","value":316.8,"state":"316.8 V"}.
(function () {
  const MAP = {
    "sensor/Voltage": "voltage", "sensor/Current": "current", "sensor/Power": "power",
    "sensor/State of charge": "soc", "sensor/State of health": "soh",
    "sensor/BMS temperature": "bms_temperature",
    "sensor/Cell voltage max": "cell_voltage_max", "sensor/Cell voltage min": "cell_voltage_min",
    "sensor/Cell voltage delta": "cell_voltage_delta",
    "sensor/Cell voltage max cell no": "cell_voltage_max_no", "sensor/Cell voltage min cell no": "cell_voltage_min_no",
    "sensor/Cell temperature max sensor no": "cell_temperature_max_no", "sensor/Cell temperature min sensor no": "cell_temperature_min_no",
    "sensor/Cell temperature max": "cell_temperature_max", "sensor/Cell temperature min": "cell_temperature_min",
    "sensor/Charge voltage limit": "charge_voltage_limit", "sensor/Discharge voltage limit": "discharge_voltage_limit",
    "sensor/Max charge current": "max_charge_current", "sensor/Max discharge current": "max_discharge_current",
    "sensor/Cycle count": "cycle_count", "sensor/CAN frames per minute": "frames_per_minute",
    "text_sensor/Battery state": "battery_state", "text_sensor/Alarm flags": "alarm_flags",
    "text_sensor/BMS manufacturer": "bms_manufacturer",
    "binary_sensor/BMS online": "bms_online", "binary_sensor/BMS alarm": "bms_alarm",
    "binary_sensor/BMS protection": "bms_protection",
    "binary_sensor/Charge forbidden": "charge_forbidden", "binary_sensor/Discharge forbidden": "discharge_forbidden",
  };
  let last = 0, es;
  const conn = (s) => window.dynessConnection && window.dynessConnection(s);
  function connect() {
    es = new EventSource("/events");
    es.addEventListener("state", (e) => {
      let d; try { d = JSON.parse(e.data); } catch { return; }
      const id = d.id.replace(/^([a-z_]+)\/[^/]+\/(.+)$/, "$1/$2"); // strip optional device segment
      const key = MAP[id] || MAP[d.id];
      if (!key || !window.dynessUpdate) return;
      let v = d.value;
      if (typeof v === "number" && !isFinite(v)) v = null;
      if (d.state === "NA" || d.state === "unknown") v = null;
      if (key === "bms_manufacturer" && typeof v === "string") v = v.replace(/\s*HV$/i, "");  // "DynessHV" -> "Dyness"
      window.dynessUpdate(key, v);
      last = Date.now(); conn("live");
    });
    es.onerror = () => conn("offline");
  }
  setInterval(() => { if (last && Date.now() - last > 30000) conn("stale"); }, 5000);
  window.dynessLive = true;   // tells the dashboard not to start its mock mode
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", connect); else connect();
})();
