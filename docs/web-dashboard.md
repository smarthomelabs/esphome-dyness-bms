# Dyness battery dashboard — handoff

Single-page status dashboard for a Dyness HV battery, served by the ESP32 itself.
Dark theme only (by request; the light theme from the first version was removed).

## Contents

| File | What it is |
|---|---|
| `dyness-dashboard.html` | The page. One self-contained file: HTML, inline CSS, vanilla JS, inline SVG. No external requests. 23.1 KB. |
| `dyness-dashboard.html.gz` | The same file, gzip -9, 8.0 KB. Serve with `Content-Encoding: gzip` if you embed it in flash. |
| `wiring-example.js` | Example adapter from an ESPHome-style `/events` stream to the page's interface. **Untested against your firmware** — entity ids and event shape are assumptions; adapt before use. |
| `screenshots/` | Every state at 360 px, plus charging and alarm at 1280 px. Demo data; the demo control is hidden in the captures. |

## Interface

```js
window.dynessUpdate(key, value)      // one value at a time; rendering is batched per animation frame
window.dynessConnection(state)       // "live" | "stale" | "offline" (anything else = offline)
```

- Numbers may arrive as numbers or numeric strings. `NaN`, `null`, `undefined` and `""` render as "—".
- Booleans accept `true`/`false`, `"ON"`/`"OFF"`, `"true"`/`"false"`, `1`/`0`.
- The page does no networking. It never sets the connection state itself; it only shows the age of the last `dynessUpdate` call in the footer.
- Unknown keys are stored and ignored.

## Keys

| Section | Keys |
|---|---|
| Hero | `soc`, `power`, `battery_state`, `soh` (scales capacity for the estimate) |
| Health strip | `bms_online`, `bms_alarm`, `bms_protection`, `charge_forbidden`, `discharge_forbidden`, `alarm_flags` |
| Cells | `cell_voltage_max`, `cell_voltage_min`, `cell_voltage_delta`, `cell_temperature_max`, `cell_temperature_min`, `bms_temperature` |
| Pack | `voltage`, `current`, `soh`, `cycle_count` |
| Limits | `charge_voltage_limit`, `discharge_voltage_limit`, `max_charge_current`, `max_discharge_current` |
| History | `power`, `soc` (sampled every 10 s) |
| Header / footer | `bms_manufacturer`, `frames_per_minute` |

## Behaviour and rules

- **Direction** comes from the sign of `power`: at or above +50 W charging, at or below −50 W discharging, otherwise idle. If `power` is unknown it falls back to `voltage × current`, then to `battery_state`.
- **State label** shows `battery_state` as sent; when it is `"unknown"` and power is known, the derived direction is shown instead.
- **kWh stored** = capacity × SOH × SOC. **Time to full / empty** = remaining or stored energy ÷ current power; "—" when idle, "> 72 h" above three days. It is a rough estimate: no taper, no reserve.
- **Health strip**
  - red: `bms_online` false, `bms_protection` true, `bms_alarm` true
  - yellow: `charge_forbidden` or `discharge_forbidden` true (so a BMS that forbids charging at 100 % shows yellow when full)
  - green: `bms_online` true and none of the above
  - neutral "Waiting for data": nothing received yet
  - `alarm_flags` is shown in mono text only when the strip is yellow or red.
- **Cell balance**: under 20 mV good, 20–50 mV watch, over 50 mV attention. Uses `cell_voltage_delta`, or (max − min) × 1000 if the delta is missing. The bar is clamped at 100 mV.
- **Connection**: `stale` dims the cards to 80 %, `offline` to 60 %; the health strip is never dimmed. Last values stay on screen.
- **History**: ring buffer of 720 points (2 h at 10 s), in memory only; it starts empty on every page load.
- **Limits** is a `<details>` element: collapsed below 900 px, opened on load from 900 px.

## Constants (top of the script)

| Name | Default | Meaning |
|---|---|---|
| `CAPACITY_KWH` | `27.7` | Nominal pack capacity |
| `IDLE_W` | `50` | Power below this magnitude counts as idle |
| `HIST_MAX` / `HIST_MS` | `720` / `10000` | History length and sample interval |

## Colours (CSS custom properties on `:root`)

| Token | Value | Use |
|---|---|---|
| `--bg` / `--card` / `--line` / `--track` | `#0c1013` / `#141a1f` / `#26303a` / `#232c35` | Ground, cards, borders, empty gauge |
| `--tx` / `--mu` | `#eef3f6` / `#9fadb8` | Text, secondary text and units |
| `--chg` | `#4db8ff` | Charging |
| `--dis` | `#ff9d42` | Discharging |
| `--ok` / `--watch` / `--bad` | `#46d18c` / `#f2cc3a` / `#ff6b6b` | Health and balance status only |

Type is the system font stack with tabular numbers; `alarm_flags` uses the system mono stack.

## Mock mode

Runs when the page is opened from `file://` or with `?mock` in the URL (so `http://<device-ip>/?mock` works on the device too).
The "Next state" button or the **M** key cycles: charging → discharging → idle → alarm → link lost → BMS offline.
SOC moves 40× faster than real time and 20 minutes of history are pre-filled. To strip mock mode for production, delete the block that starts at the `mock mode` comment and the `<div class="mock">` element.

## Checked

Rendered in headless Chrome at 360 × 800 and 1280 × 800 in all six demo states: no horizontal scroll, no console errors. Not checked: real devices, Safari, Firefox, the live event stream, and the wiring example.

## Breakpoints

- below 560 px: single column, ring above the power figures
- 560 px and up: ring and power side by side
- 900 px and up: two columns, health strip full width on top, max content width 1080 px
