# Dyness HV BMS — CAN protocol (as seen on the inverter port)

Captured on a Dyness STACK100 (BDU, firmware string `DynessHV`) talking to a Solis S6 hybrid,
500 kbit/s, 29-bit IDs, little endian. The inverter polls with `0x4200` (8 × `00`); the BDU
answers with the frames below roughly once per second. This is the Pylontech "HV" low-level
protocol that most HV inverters (Solis, Deye, Sofar, GoodWe, …) speak.

| ID | bytes | meaning | scaling | verified |
|---|---|---|---|---|
| 0x4210 | 0–1 | pack voltage | ×0.1 V | ✅ vs inverter |
| | 2–3 | pack current | (raw − 30000) × 0.1 A | ✅ **positive = charging, negative = discharging** (matches the Solis BMS current, +4.7 A charge / −0.1…−0.4 A discharge, 2026-12-02) |
| | 4–5 | BMS temperature | (raw − 1000) × 0.1 °C | ✅ |
| | 6 / 7 | SOC / SOH | % | ✅ |
| 0x4220 | 0–1 / 2–3 | charge / discharge cut-off voltage | ×0.1 V | plausible (345.6 / 273.6 V) |
| | 4–5 | max charge current | (raw − 30000) × 0.1 A | plausible (50 A) |
| | 6–7 | max discharge current | (30000 − raw) × 0.1 A | plausible (50 A) |
| 0x4230 | 0–1 / 2–3 | highest / lowest cell voltage | mV | ✅ |
| | 4–5 / 6–7 | position of max / min cell | | partly |
| 0x4240 | 0–1 / 2–3 | highest / lowest cell temperature | (raw − 1000) × 0.1 °C | ✅ max vs cloud |
| | 4–5 / 6–7 | position | | partly |
| 0x4250 | 0 | status: bits 0–2 0 sleep · 1 charge · 2 discharge · 3 idle | | ✅ idle, charge and discharge seen; state byte agrees with current sign |
| | 1–2 | cycle count | uint16 | plausible (174) |
| | 3 / 4–5 / 6–7 | error / alarm / protection bitfields | | all 0 so far |
| 0x4260 | 0–7 | cell voltage max / min + cell numbers (module view) | mV | under investigation |
| 0x4270 | 0–7 | cell temperature max / min + numbers (module view) | | under investigation |
| 0x4280 | 0 / 1 | charge / discharge forbidden (`0xAA` = forbidden) | | 0 so far |
| 0x4290 | 0–7 | fault extension | | 0 so far |
| 0x42E0 | 0–7 | ASCII, `00000000` here | | |
| 0x42F0 | 0–7 | ASCII manufacturer `DynessHV` | | ✅ |
| 0x4300 | | rare, all zero | | |
| STD 0x7FF | | `1D 0F A0 00 00 xx 00 01`, from the inverter side? | | unknown |
