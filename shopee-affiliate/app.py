"""Web app Shopee Affiliate: upload video / link Pinterest -> preview caption & thumbnail -> posting.

Jalankan: python app.py   (default port 8090, login pakai APP_PASSWORD di .env)
"""
import json
import re, os, re, shutil, threading, time, traceback, urllib.parse
from datetime import datetime, timedelta, timezone
from functools import wraps
from pathlib import Path

from flask import (Flask, Response, abort, redirect, render_template, request,
                   send_from_directory, url_for)

import autopost as ap
import shopee_api

app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = 300 * 1024 * 1024  # 300 MB
PUB = Path(os.getenv("PUBLIC_DIR", "./public"))
PLATFORMS = {"fb": "Facebook", "ig": "Instagram", "threads": "Threads"}


def login_required(f):
    @wraps(f)
    def wrapper(*args, **kwargs):
        auth = request.authorization
        if not auth or auth.password != os.environ["APP_PASSWORD"]:
            return Response("Login dulu", 401, {"WWW-Authenticate": 'Basic realm="autopost"'})
        return f(*args, **kwargs)
    return wrapper


def job_dir(slug: str) -> Path:
    d = ap.OUT / slug
    if "/" in slug or ".." in slug or not d.is_dir():
        abort(404)
    return d


def load(slug: str) -> dict:
    return json.loads((job_dir(slug) / "job.json").read_text())


def save(slug: str, job: dict):
    (ap.OUT / slug / "job.json").write_text(json.dumps(job, ensure_ascii=False, indent=2))


@app.get("/")
@login_required
def index():
    jobs = []
    for d in sorted(ap.OUT.glob("*/job.json"), reverse=True)[:20]:
        jobs.append(json.loads(d.read_text()))
    return render_template("index.html", jobs=jobs, platforms=PLATFORMS)


@app.post("/generate")
@login_required
def generate():
    f = request.form
    links = {k: (f.get(f"shopee_{k}") or f.get("shopee") or "").strip() for k in PLATFORMS}
    info = f.get("info", "")
    product_url = f.get("product_url", "").strip()
    if product_url and shopee_api.enabled():
        try:
            auto = shopee_api.links_per_platform(product_url)
            links = {k: links[k] or auto[k] for k in PLATFORMS}
            extra = shopee_api.product_info(product_url)
            info = f"{info}\n{extra}".strip() if extra else info
        except Exception as e:
            return f"Gagal mengambil dari Shopee API: {e}", 500
    sources = []
    base = time.strftime("%Y%m%d-%H%M%S")
    for i, up in enumerate(u for u in request.files.getlist("video") if u.filename):
        folder = ap.OUT / f"{base}-{len(sources) + 1}"
        folder.mkdir(parents=True)
        up.save(folder / "video.mp4")
        sources.append((folder.name, None))
    for url in f.get("pin", "").split():
        folder = ap.OUT / f"{base}-{len(sources) + 1}"
        folder.mkdir(parents=True)
        sources.append((folder.name, url.strip()))
    if not sources:
        return "Isi video atau link Pinterest", 400
    for slug, url in sources:
        save(slug, {"slug": slug, "produk": f["produk"], "judul": f.get("judul", ""),
                    "video": "video.mp4", "links": links, "info": info, "headline": "", "pin": url,
                    "text": {k: "" for k in PLATFORMS}, "status": {}, "gen": "antre..."})
    threading.Thread(target=run_generate, args=([s for s, _ in sources],), daemon=True).start()
    return redirect(url_for("job", slug=sources[0][0]) if len(sources) == 1 else url_for("index"))


def run_generate(slugs: list):
    for slug in slugs:
        folder = ap.OUT / slug
        j = load(slug)
        j["gen"] = "memproses..."; save(slug, j)
        try:
            video = folder / "video.mp4"
            if j["pin"]:
                video = ap.download_pinterest(j["pin"], folder)
            cap = ap.make_caption(j["produk"], j["links"]["fb"], j.get("info", ""))
            j["judul"] = j["judul"] or cap["judul"]
            ap.make_thumbnail(video, j["judul"], folder)
            j.update(video=video.name, headline=cap["headline"], gen="",
                     text={"fb": cap["fb"], "ig": cap["ig"], "threads": cap["threads"]})
        except Exception as e:
            traceback.print_exc()
            j["gen"] = f"❌ {e}"[:300]
        save(slug, j)


@app.get("/job/<slug>")
@login_required
def job(slug):
    return render_template("job.html", job=load(slug), platforms=PLATFORMS)


@app.get("/job/<slug>/file/<name>")
@login_required
def job_file(slug, name):
    return send_from_directory(job_dir(slug), name)


@app.post("/job/<slug>/retry")
@login_required
def retry(slug):
    j = load(slug)
    j["gen"] = "antre..."
    save(slug, j)
    threading.Thread(target=run_generate, args=([slug],), daemon=True).start()
    return redirect(url_for("job", slug=slug))


@app.post("/job/<slug>/recaption")
@login_required
def recaption(slug):
    j = load(slug)
    j["info"] = request.form.get("info", j.get("info", ""))
    try:
        cap = ap.make_caption(j["produk"], j["links"]["fb"], j["info"])
    except Exception as e:
        return f"Gagal: {e}", 500
    j.update(headline=cap["headline"], text={"fb": cap["fb"], "ig": cap["ig"], "threads": cap["threads"]})
    save(slug, j)
    return redirect(url_for("job", slug=slug))


@app.post("/job/<slug>/post")
@login_required
def post(slug):
    j = load(slug)
    for k in PLATFORMS:
        j["text"][k] = request.form.get(f"text_{k}", j["text"][k])
    chosen = [k for k in PLATFORMS if request.form.get(f"on_{k}")]
    for k in chosen:
        if not j["links"][k]:
            return f"Link Shopee untuk {PLATFORMS[k]} kosong", 400
        j["status"][k] = "menunggu..."
    save(slug, j)
    threading.Thread(target=run_post, args=(slug, chosen), daemon=True).start()
    return redirect(url_for("job", slug=slug))


def run_post(slug: str, chosen: list):
    folder = ap.OUT / slug
    j = load(slug)
    video, thumb = folder / j["video"], folder / "thumbnail.jpg"
    PUB.mkdir(parents=True, exist_ok=True)
    shutil.copy(video, PUB / f"{slug}.mp4")
    shutil.copy(thumb, PUB / f"{slug}.jpg")
    for k in chosen:
        j["status"][k] = "memproses..."; save(slug, j)
        try:
            if k == "fb":
                pid = ap.post_facebook(video, thumb, j["text"]["fb"])
            elif k == "ig":
                pid = ap.post_instagram(video, thumb, j["text"]["ig"], slug, j["links"]["ig"])
            else:
                pid = ap.post_threads(slug, j["text"]["threads"], j["links"]["threads"])
            j["status"][k] = f"✅ terposting (id {pid})"
        except Exception as e:
            traceback.print_exc()
            body = getattr(getattr(e, "response", None), "text", "")
            j["status"][k] = f"❌ {e} {body}"[:500]
        save(slug, j)


# ---------- Antrean Threads: teks dari generator, posting otomatis terjadwal ----------
QUEUE = ap.OUT / "threads_queue.json"
QLOCK = threading.Lock()
WIB = timezone(timedelta(hours=7))


def q_load() -> list:
    try:
        return json.loads(QUEUE.read_text())
    except (FileNotFoundError, json.JSONDecodeError):
        return []


def q_save(items: list):
    QUEUE.parent.mkdir(exist_ok=True)
    QUEUE.write_text(json.dumps(items, ensure_ascii=False, indent=2))


def slot_times() -> list:
    return [t.strip() for t in os.getenv("THREADS_TIMES", "07:00,12:00,19:00").split(",") if t.strip()]


def parse_bulk(raw: str, link: str) -> list:
    """Blok dipisah baris '---'. Baris yang diawali 'KOMENTAR:' = balasan berisi link."""
    items = []
    for block in re.split(r"^\s*---+\s*$", raw, flags=re.M):
        post, reply = [], ""
        for line in block.strip().splitlines():
            if line.upper().startswith("KOMENTAR:"):
                reply = line.split(":", 1)[1].strip()
            else:
                post.append(line)
        text = "\n".join(post).strip()
        if text:
            if not reply and link:
                reply = f"Ini yang aku pakai: {link}"
            items.append({"text": text, "reply": reply})
    return items


def _redirect_links(text: str) -> str:
    """Ganti link Shopee dengan link pendek milik sendiri (halaman tanpa OG) supaya Threads tidak membuat kartu preview.
    Aktif bila LINK_REDIRECT_BASE diisi di .env (mis. https://threads.filodigital.my.id/r)."""
    base = os.getenv("LINK_REDIRECT_BASE", "").rstrip("/")
    if not base or not text:
        return text
    import re, hashlib
    f = ap.OUT / "links.json"
    with QLOCK:
        try:
            m = json.loads(f.read_text())
        except Exception:
            m = {}
        def sub(mo):
            url = mo.group(0).rstrip(".,)")
            tail = mo.group(0)[len(url):]
            host = re.sub(r"^https?://", "", url).split("/")[0].lower()
            if not (host.endswith("shopee.co.id") or host.endswith("shope.ee")):
                return mo.group(0)
            code = hashlib.sha1(url.encode()).hexdigest()[:7]
            m[code] = url
            return f"{base}/{code}{tail}"
        out = re.sub(r"https?://\S+", sub, text)
        f.write_text(json.dumps(m, ensure_ascii=False))
    return out


@app.get("/r/<code>")
def link_redirect(code):
    """Publik (tanpa login): alihkan ke link Shopee. Sengaja tanpa tag OG supaya tidak ada kartu preview."""
    try:
        url = json.loads((ap.OUT / "links.json").read_text()).get(code)
    except Exception:
        url = None
    if not url:
        return Response("Link tidak ditemukan", 404)
    ua = (request.headers.get("User-Agent") or "").lower()
    if any(b in ua for b in ("facebookexternalhit", "meta-externalagent", "meta-externalfetcher", "facebot")):
        # crawler pembuat kartu preview: beri halaman kosong tanpa OG dan JANGAN ikuti ke Shopee
        return Response("<!doctype html><meta name=robots content=noindex><title></title>", 200,
                        {"Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store"})
    return Response("", 302, {"Location": url, "Cache-Control": "no-store", "X-Robots-Tag": "noindex"})


def q_post(item: dict):
    image_url = ""
    if item.get("image"):
        image_url = f"{os.environ['PUBLIC_BASE_URL'].rstrip('/')}/{item['image']}"
    try:
        out = {}
        pid = ap.threads_post_with_reply(_redirect_links(item["text"]), _redirect_links(item.get("reply", "")), image_url=image_url, parts=item.get("parts") or [], out=out)
        item.update(status="posted", post_id=pid, last_id=out.get("last_id") or pid, posted_ts=time.time(), posted_at=datetime.now(WIB).strftime("%d/%m %H:%M"))
    except Exception as e:
        traceback.print_exc()
        item.update(status="error", error=str(e)[:300])


def _has_placeholder(it: dict) -> bool:
    return any("[LINK]" in (x or "") for x in [it.get("text", ""), it.get("reply", "")] + list(it.get("parts") or []))


def _ready(it: dict) -> bool:
    """Belum siap tayang bila gambarnya (image_ref) belum diunggah atau link affiliate ([LINK]) belum terisi."""
    return (not it.get("image_ref") or bool(it.get("image"))) and not _has_placeholder(it)


_LINK_CACHE: dict = {}


def _resolve_links(it: dict) -> None:
    """Ganti [LINK] pada teks/utas/komentar: pakai kolom link_affiliate bila ada, bila tidak buat otomatis lewat
    Shopee Affiliate API (halaman pencarian Shopee untuk kata kunci produk, Sub ID 'threads')."""
    if not _has_placeholder(it):
        it.pop("link_error", None)
        return
    link = (it.get("link") or "").strip()
    if not link:
        kw = (it.get("keyword") or it.get("product") or "").strip()
        if not kw:
            it["link_error"] = "tidak ada link_affiliate maupun kata kunci"
            return
        if not shopee_api.enabled():
            it["link_error"] = "Shopee API belum aktif (SHOPEE_APP_ID/SECRET kosong di .env)"
            return
        if kw in _LINK_CACHE:
            link = _LINK_CACHE[kw]
        else:
            try:
                link = shopee_api.short_link("https://shopee.co.id/search?keyword=" + urllib.parse.quote(kw), "threads")
                _LINK_CACHE[kw] = link
            except Exception as e:
                it["link_error"] = f"gagal membuat link: {str(e)[:140]}"
                return
    it["text"] = (it.get("text") or "").replace("[LINK]", link)
    it["reply"] = (it.get("reply") or "").replace("[LINK]", link)
    if it.get("parts"):
        it["parts"] = [x.replace("[LINK]", link) for x in it["parts"]]
    it["link"] = link
    it.pop("link_error", None)


def _post_manual(it: dict) -> None:
    """Posting utas terakhir (kolom manual) sebagai balasan di ujung utas yang sudah tayang."""
    txt = it.get("manual", "")
    if "[LINK]" in txt:
        tmp = {"text": txt, "reply": "", "parts": [], "link": it.get("link", ""), "keyword": it.get("keyword"), "product": it.get("product")}
        _resolve_links(tmp)
        if "[LINK]" in tmp["text"]:
            raise RuntimeError(tmp.get("link_error") or "link belum terisi")
        txt = tmp["text"]
    parent = it.get("last_id") or ap.find_chain_end(it["post_id"])
    for c in ap.split_text(txt):
        parent = ap.threads_publish({"media_type": "TEXT", "text": c, "reply_to_id": parent})
    it["last_id"] = parent
    it["manual_done"] = True
    it["manual_error"] = ""


MANUAL_BUSY = threading.Event()


def _manual_worker(ids: list) -> None:
    MANUAL_BUSY.set()
    try:
        for pid in ids:
            with QLOCK:
                src = next((dict(i) for i in q_load() if i.get("post_id") == pid), None)
            if not src or src.get("manual_done"):
                continue
            try:
                _post_manual(src)
                upd = {k: src[k] for k in ("last_id", "manual_done", "manual_error", "link") if k in src}
            except Exception as e:
                traceback.print_exc()
                upd = {"manual_error": str(e)[:200]}
            with QLOCK:
                items = q_load()
                for i in items:
                    if i.get("post_id") == pid:
                        i.update(upd)
                q_save(items)
            time.sleep(45)  # jeda antar balasan supaya tidak terlihat seperti aktivitas massal
    finally:
        MANUAL_BUSY.clear()


def q_next_pending(items: list):
    """Selang-seling: kalau postingan terakhir berlink, utamakan obrolan (tanpa link), dan sebaliknya."""
    pending = [i for i in items if i["status"] == "pending" and not i.get("at") and _ready(i)]
    if not pending:
        return None
    if os.getenv("THREADS_ORDER", "alternate").lower() == "fifo":
        return pending[0]  # urut sesuai antrean (kalender konten sudah mengatur rasio jualan/obrolan)
    posted = [i for i in items if i["status"] == "posted"]
    by_time = sorted(posted, key=lambda i: i.get("posted_ts", 0))
    last = by_time[-1] if by_time else None
    want_link = not bool(last.get("reply")) if last else True
    same_type = [i for i in pending if bool(i.get("reply")) == want_link] or pending
    # Hindari kiriman (produk) yang sama tayang berturut-turut: pilih batch yang paling lama tidak tayang
    last_seen = {i.get("batch"): i.get("posted_ts", 0) for i in by_time}
    return min(same_type, key=lambda i: last_seen.get(i.get("batch"), -1))


ENV_FILE = Path(__file__).with_name(".env")


def refresh_threads_token():
    """Perpanjang token Threads (berlaku ~60 hari) dan simpan token baru ke .env."""
    import requests
    r = requests.get("https://graph.threads.net/refresh_access_token", timeout=30, params={
        "grant_type": "th_refresh_token", "access_token": os.environ["THREADS_TOKEN"]})
    if not r.ok:
        print("Gagal perpanjang token Threads:", r.text[:300])
        return
    new = r.json()["access_token"]
    os.environ["THREADS_TOKEN"] = new
    if ENV_FILE.exists():
        text = re.sub(r"^THREADS_TOKEN=.*$", f"THREADS_TOKEN={new}", ENV_FILE.read_text(), flags=re.M)
        ENV_FILE.write_text(text)
    print("Token Threads diperpanjang")


def cleanup_posted(days: float = 3):
    """Hapus postingan yang sudah tayang lebih dari `days` hari beserta fotonya."""
    cutoff = time.time() - days * 86400
    with QLOCK:
        items = q_load()
        keep = []
        for it in items:
            if it.get("status") == "posted" and it.get("posted_ts", 0) < cutoff and not (it.get("manual") and not it.get("manual_done") and it.get("posted_ts", 0) > time.time() - 14 * 86400):
                if it.get("image"):
                    (PUB / it["image"]).unlink(missing_ok=True)
            else:
                keep.append(it)
        if len(keep) != len(items):
            q_save(keep)


def scheduler():
    done = set()
    last_cleanup = 0.0
    last_refresh = time.time() - 6 * 86400  # percobaan pertama sehari setelah start (token min. 24 jam)
    while True:
        if os.getenv("THREADS_TOKEN") and time.time() - last_refresh > 7 * 86400:
            last_refresh = time.time()
            try:
                refresh_threads_token()
            except Exception:
                traceback.print_exc()
        if time.time() - last_cleanup > 3600:
            last_cleanup = time.time()
            cleanup_posted(float(os.getenv("THREADS_KEEP_DAYS", "3")))
        now = datetime.now(WIB)
        key = now.strftime("%Y-%m-%d %H:%M")
        paused = (ap.OUT / "threads_paused").exists()
        if os.getenv("THREADS_TOKEN") and not paused:
            with QLOCK:
                items = q_load()
                due = sorted((i for i in items if i["status"] == "pending" and i.get("at")), key=lambda i: i["at"])
                changed = False
                for it in due:
                    at = datetime.strptime(it["at"], "%Y-%m-%d %H:%M").replace(tzinfo=WIB)
                    if at > now:
                        break
                    if (now - at).total_seconds() > 45 * 60:
                        it["at"] = ""  # jadwal terlewat: ikut antrean slot biasa
                        changed = True
                        continue
                    if not _ready(it):
                        continue  # gambar belum diunggah: tahan, jangan tayang setengah jadi
                    q_post(it)
                    changed = True
                    break
                if changed:
                    q_save(items)
        if now.strftime("%H:%M") in slot_times() and key not in done and os.getenv("THREADS_TOKEN") and not paused:
            done.add(key)
            with QLOCK:
                items = q_load()
                item = q_next_pending(items)
                if item:
                    q_post(item)
                    q_save(items)
        time.sleep(20)


@app.get("/threads")
@login_required
def threads_page():
    items = q_load()
    return render_template("threads.html", items=list(enumerate(items)), times=slot_times(),
                           https=os.getenv("PUBLIC_BASE_URL", "").startswith("https://"),
                           paused=(ap.OUT / "threads_paused").exists(),
                           ready=bool(os.getenv("THREADS_TOKEN")),
                           pending=sum(i["status"] == "pending" for i in items),
                           scheduled=sum(i["status"] == "pending" and bool(i.get("at")) for i in items),
                           posted=sum(i["status"] == "posted" for i in items),
                           missing_images=sum(i["status"] == "pending" and not _ready(i) for i in items),
                           manual_pending=sum(i["status"] == "posted" and bool(i.get("manual")) and not i.get("manual_done") for i in items),
                           manual_busy=MANUAL_BUSY.is_set())


@app.post("/threads/add")
@login_required
def threads_add():
    new = parse_bulk(request.form.get("bulk", ""), request.form.get("link", "").strip())
    img = request.files.get("image")
    image_name = ""
    if img and img.filename and len(new) == 1:
        PUB.mkdir(parents=True, exist_ok=True)
        image_name = f"th-{int(time.time())}{Path(img.filename).suffix.lower() or '.jpg'}"
        img.save(PUB / image_name)
    batch = str(time.time())
    with QLOCK:
        items = q_load()
        for it in new:
            items.append({**it, "image": image_name, "status": "pending", "batch": batch,
                          "added": datetime.now(WIB).strftime("%d/%m %H:%M")})
        q_save(items)
    return redirect(url_for("threads_page"))


def _save_images(files) -> dict:
    """Simpan gambar unggahan ke folder publik; kembalikan {nama_asli_lowercase: nama_tersimpan}."""
    out = {}
    PUB.mkdir(parents=True, exist_ok=True)
    for n, f in enumerate(files):
        if not f or not f.filename:
            continue
        base = Path(f.filename).name
        suffix = Path(base).suffix.lower() or ".jpg"
        saved = f"th-{int(time.time())}-{n}-{re.sub(r'[^a-z0-9]+', '', Path(base).stem.lower())[:20]}{suffix}"
        f.save(PUB / saved)
        out[base.lower()] = saved
    return out


def _match_images(items: list, saved: dict) -> int:
    n = 0
    for it in items:
        ref = (it.get("image_ref") or "").lower()
        if ref and not it.get("image") and ref in saved:
            it["image"] = saved[ref]
            n += 1
    return n


@app.post("/threads/upload-csv")
@login_required
def threads_upload_csv():
    """CSV postingan. Kolom dikenali lewat judul:
    teks_post/teks (wajib) atau utas_1 (+ utas_2, utas_3, ... = utas), reply_pertama/komentar, jadwal_wib,
    gambar_utas1/gambar (nama file gambar), judul, produk_shopee/produk, utas_4_TEMPEL_MANUAL (hanya disimpan sebagai pengingat).
    Tanpa judul kolom: kolom 1 = teks, kolom 2 = komentar. Gambar boleh diunggah bersamaan (cocok dengan nama file)."""
    import csv, io
    f = request.files.get("csv")
    if not f or not f.filename:
        return redirect(url_for("threads_page"))
    raw = f.read().decode("utf-8-sig", errors="replace")
    try:
        dialect = csv.Sniffer().sniff(raw[:2048], delimiters=",;\t")
    except csv.Error:
        dialect = csv.excel
    rows = [r for r in csv.reader(io.StringIO(raw), dialect) if r]
    head = [c.strip().lower() for c in rows[0]] if rows else []
    TEXT, REPLY, AT = ("teks_post", "teks", "text", "postingan", "isi", "utas_1"), ("reply_pertama", "komentar", "reply"), ("jadwal_wib", "jadwal")
    has_head = any(c in TEXT for c in head)
    col = lambda names: next((i for i, c in enumerate(head) if c in names), None)
    if has_head:
        ti, ri, ai = col(TEXT), col(REPLY), col(AT)
        ii, ji, pi = col(("gambar_utas1", "gambar", "image")), col(("judul", "title")), col(("produk_shopee", "produk"))
        ki, li = col(("kata_kunci_shopee", "kata_kunci")), col(("link_affiliate", "link"))
        part_cols = sorted((int(m.group(1)), i) for i, c in enumerate(head) if (m := re.fullmatch(r"utas_(\d+)", c)) and int(m.group(1)) > 1)
        part_cols = [i for _, i in part_cols]
        mi = next((i for i, c in enumerate(head) if c.startswith("utas_") and "manual" in c), None)
        part_cols = [i for i in part_cols if i != mi]
        rows = rows[1:]
    else:
        ti, ri, ai, ii, ji, pi, mi, part_cols = 0, 1, None, None, None, None, None, []
        ki = li = None
    g = lambda r, i: r[i].strip() if i is not None and len(r) > i else ""
    new = []
    for r in rows:
        text = g(r, ti)
        if not text:
            continue
        at = ""
        if g(r, ai):
            try:
                at = datetime.strptime(g(r, ai), "%Y-%m-%d %H:%M").strftime("%Y-%m-%d %H:%M")
            except ValueError:
                at = ""
        it = {"text": text, "reply": g(r, ri), "at": at}
        parts = [g(r, i) for i in part_cols if g(r, i)]
        if parts:
            it["parts"] = parts
        if g(r, ii):
            it["image_ref"] = Path(g(r, ii)).name
        if g(r, ji):
            it["title"] = g(r, ji)
        if g(r, pi):
            it["product"] = g(r, pi)
        if g(r, mi):
            it["manual"] = g(r, mi)
        if g(r, ki):
            it["keyword"] = g(r, ki)
        if g(r, li):
            it["link"] = g(r, li)
        new.append(it)
    saved = _save_images(request.files.getlist("images"))
    batch = str(time.time())
    with QLOCK:
        items = q_load()
        add = [{**it, "image": "", "status": "pending", "batch": batch,
                "added": datetime.now(WIB).strftime("%d/%m %H:%M")} for it in new]
        _match_images(add, saved)
        for it in add:
            _resolve_links(it)
        items.extend(add)
        q_save(items)
    return redirect(url_for("threads_page"))


@app.post("/threads/post-manual-all")
@login_required
def threads_post_manual_all():
    """Posting utas terakhir (link) untuk semua utas yang sudah tayang tapi belum ditempel, satu per 45 detik."""
    with QLOCK:
        ids = [i["post_id"] for i in q_load() if i.get("status") == "posted" and i.get("manual") and not i.get("manual_done") and i.get("post_id")]
    if ids and not MANUAL_BUSY.is_set():
        threading.Thread(target=_manual_worker, args=(ids,), daemon=True).start()
    return redirect(url_for("threads_page"))


@app.post("/threads/upload-images")
@login_required
def threads_upload_images():
    """Unggah gambar belakangan: dicocokkan dengan nama file (image_ref) pada postingan yang menunggu."""
    saved = _save_images(request.files.getlist("images"))
    with QLOCK:
        items = q_load()
        _match_images([i for i in items if i["status"] == "pending"], saved)
        q_save(items)
    return redirect(url_for("threads_page"))


@app.get("/threads/contoh.csv")
@login_required
def threads_contoh_csv():
    from flask import Response
    d = (datetime.now(WIB) + timedelta(days=1)).strftime("%Y-%m-%d")
    body = ("no,jadwal_wib,teks_post,reply_pertama\n"
            f'1,{d} 07:00,"Postingan obrolan pertama.\nBoleh beberapa baris.",\n'
            f'2,{d} 11:00,"Postingan jualan.\nLink ditaruh di komentar pertama.","Linknya di sini 👉 https://contoh.com"\n'
            f'3,{d} 17:00,"Kolom jadwal boleh dikosongkan, nanti ikut slot harian.",\n')
    return Response("\ufeff" + body, mimetype="text/csv", headers={"Content-Disposition": "attachment; filename=contoh-antrean.csv"})


@app.get("/api/threads")
@login_required
def api_threads_list():
    return {"times": slot_times(), "paused": (ap.OUT / "threads_paused").exists(), "items": q_load()}


@app.post("/api/threads")
@login_required
def api_threads_add():
    """JSON: {"posts":[{"text":"...","reply":"... link ..."}]} atau {"bulk":"teks format antrean"}. 1 request = 1 kiriman."""
    data = request.get_json(force=True, silent=True) or {}
    new = [{"text": p["text"].strip(), "reply": (p.get("reply") or "").strip()}
           for p in data.get("posts", []) if p.get("text", "").strip()]
    if data.get("bulk"):
        new += parse_bulk(data["bulk"], data.get("link", ""))
    if not new:
        return {"error": "posts/bulk kosong"}, 400
    batch = str(time.time())
    with QLOCK:
        items = q_load()
        for it in new:
            items.append({**it, "image": "", "status": "pending", "batch": batch,
                          "added": datetime.now(WIB).strftime("%d/%m %H:%M")})
        q_save(items)
    return {"added": len(new), "batch": batch}


@app.post("/threads/pause")
@login_required
def threads_pause():
    flag = ap.OUT / "threads_paused"
    if flag.exists():
        flag.unlink()
    else:
        flag.touch()
    return redirect(url_for("threads_page"))


@app.post("/threads/<int:i>/image")
@login_required
def threads_image(i):
    img = request.files.get("image")
    with QLOCK:
        items = q_load()
        if not 0 <= i < len(items):
            abort(404)
        if img and img.filename:
            PUB.mkdir(parents=True, exist_ok=True)
            name = f"th-{int(time.time())}-{i}{Path(img.filename).suffix.lower() or '.jpg'}"
            img.save(PUB / name)
            items[i]["image"] = name
        elif request.form.get("remove"):
            items[i]["image"] = ""
        q_save(items)
    return redirect(url_for("threads_page"))


@app.post("/threads/<int:i>/<action>")
@login_required
def threads_action(i, action):
    with QLOCK:
        items = q_load()
        if not 0 <= i < len(items):
            abort(404)
        if action == "manual-done":
            items[i]["manual_done"] = True
        elif action == "relink":
            _resolve_links(items[i])
        elif action == "postmanual":
            try:
                _post_manual(items[i])
            except Exception as e:
                traceback.print_exc()
                items[i]["manual_error"] = str(e)[:200]
        elif action == "delete":
            items.pop(i)
        elif action == "now":
            q_post(items[i])
        elif action == "up" and i > 0:
            items[i - 1], items[i] = items[i], items[i - 1]
        q_save(items)
    return redirect(url_for("threads_page"))


@app.get("/media/<path:name>")
def media(name):  # publik, dibaca server Instagram/Threads
    return send_from_directory(PUB, name)


if __name__ == "__main__":
    ap.OUT.mkdir(exist_ok=True)
    threading.Thread(target=scheduler, daemon=True).start()
    app.run(host="0.0.0.0", port=int(os.getenv("APP_PORT", 8090)))
