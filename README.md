# esphome-dyness-bms

Local, cloud-free monitoring of a **Dyness HV battery** (STACK100, Tower T-series HV) in Home
Assistant, using a cheap ESP32 CAN board and ESPHome.

The board listens on the BDU's spare *Inverter CAN/RS485* port and decodes the frames the BMS
already sends to your inverter. It runs in **listen-only mode**: it never transmits and never
acknowledges a frame, so it cannot disturb the inverter ↔ battery link.

> Status: early (December 2026). Protocol decoded and cross-checked against inverter readings on one
> STACK100 + Solis system. Reports from other setups are very welcome.

## What you get in Home Assistant

Voltage, current, power, SOC, SOH, BMS temperature · highest/lowest cell voltage and the
**cell delta (mV)** · highest/lowest cell temperature · charge/discharge voltage and current
limits · battery state (charging / discharging / idle / sleep) · cycle count · alarm,
protection, charge-forbidden and discharge-forbidden flags · BMS online status.

## Battery dashboard on the device

Open `http://<device-ip>/` for a live battery page (no Home Assistant needed). The stock ESPHome
entity page stays at `/?raw`.

- [`packages/web_ui_cdn.yaml`](packages/web_ui_cdn.yaml) (used by the example): the browser loads
  the page script from jsDelivr, so the phone/laptop needs internet.
- [`packages/web_ui.yaml`](packages/web_ui.yaml): the script is compiled into the firmware and the
  page works fully offline. Copy `web/dashboard.js` next to your config and point the
  `dashboard_js` substitution at it.
 Design notes: [`docs/web-dashboard.md`](docs/web-dashboard.md).
The page lives in `web/dashboard.html`; run `tools/build_web.py` after editing it.

<img src="docs/img/phone-1-charging.png" width="260"> <img src="docs/img/laptop-1-charging.png" width="520">

## Hardware

- **Waveshare ESP32-S3-RS485-CAN** (isolated CAN + RS485, DIN rail, 7–36 V or USB-C).
  Any ESP32 with a CAN transceiver works; change `can_tx_pin` / `can_rx_pin`.
- A short RJ45 patch cable and an RJ45-to-screw-terminal breakout.

### Wiring

| BDU RJ45 (Inverter CAN/RS485) | wire (T568A/B) | board |
|---|---|---|
| pin 4 | blue | CAN **H** |
| pin 5 | blue/white | CAN **L** |

- Use the **free** port; leave the inverter cable alone.
- Leave the board's 120 Ω termination jumper **open** (the bus is already terminated).
- No frames? Swap H and L — on our unit the labels were effectively reversed.
- Do not connect CAN GND (there is no ground pin on the RJ45).

## Install

1. Copy [`examples/dyness-waveshare.yaml`](examples/dyness-waveshare.yaml) into your ESPHome
   folder and add `dyness_bms_api_key`, `ota_password`, `wifi_ssid`, `wifi_password` to your secrets.
2. Install it (first time over USB-C; hold BOOT while plugging in if the S3 is not detected).
3. Home Assistant discovers the node; adopt it.

Options (substitutions): `update_interval` (default 10 s), `stale_after_ms`, `can_bit_rate`,
`can_tx_pin`, `can_rx_pin`.

## Protocol

See [`docs/protocol.md`](docs/protocol.md). To record raw frames for your own system, set the
logger to `DEBUG` and run [`tools/can_capture.py`](tools/can_capture.py).

## Safety

This project only reads. Do not change `mode: LISTENONLY`: a second active node on the BMS bus
can confuse the inverter. Battery systems are high-voltage equipment; the RJ45 port is
low-voltage, but only work on it if you know what you are doing. No affiliation with Dyness.

## License

MIT
