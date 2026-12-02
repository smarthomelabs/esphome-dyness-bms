"""Long listen-only CAN capture via the ESPHome API log stream.
Writes every frame whose payload changed for its ID, plus a keepalive copy every 30 s per ID,
and per-minute frame counts per ID. Reconnects on errors. Usage: can_capture.py <hours> <outdir> [host]  (API encryption key on stdin; logger level DEBUG)"""
import asyncio, sys, re, time, collections, aioesphomeapi
from aioesphomeapi import LogLevel
key = sys.stdin.readline().strip()
end = time.time() + float(sys.argv[1]) * 3600
outdir = sys.argv[2]
frames = open(f"{outdir}/frames.log", "a", buffering=1)
counts = open(f"{outdir}/counts.log", "a", buffering=1)
last_rx = time.time(); last = {}; lastw = {}; cnt = collections.Counter(); win = time.time()
rx = re.compile(r"(STD|EXT) ([0-9A-F]+) \[(\d)\] ?([0-9A-F ]*)")
def on_log(msg):
    global win
    t = re.sub(r"\x1b\[[0-9;]*m", "", msg.message.decode(errors="replace"))
    m = rx.search(t)
    if not m: return
    global last_rx
    now = time.time(); last_rx = now; kind, cid, dlc, data = m.group(1), m.group(2), m.group(3), m.group(4).strip()
    k = f"{kind} {cid}"; cnt[k] += 1
    if last.get(k) != data or now - lastw.get(k, 0) > 30:
        frames.write(f"{now:.3f} {k} [{dlc}] {data}\n"); last[k] = data; lastw[k] = now
    if now - win >= 60:
        counts.write(f"{now:.0f} " + " ".join(f"{a.replace(' ','_')}={b}" for a, b in sorted(cnt.items())) + "\n")
        cnt.clear(); win = now
async def main():
    while time.time() < end:
        c = aioesphomeapi.APIClient(sys.argv[3] if len(sys.argv) > 3 else "dyness-bms.local", 6053, None, noise_psk=key)
        try:
            await c.connect(login=True)
            c.subscribe_logs(on_log, log_level=LogLevel.LOG_LEVEL_DEBUG)
            global last_rx
            last_rx = time.time()
            while time.time() < end and time.time() - last_rx < 90:
                await asyncio.sleep(5)
            if time.time() < end: frames.write(f"# {time.time():.0f} no frames 90 s, reconnecting\n")
        except Exception as e:
            frames.write(f"# {time.time():.0f} reconnect: {e!r}\n")
        finally:
            try: await c.disconnect()
            except Exception: pass
        await asyncio.sleep(10)
asyncio.run(main())
