#!/usr/bin/env python3
"""data/youtube/channels.json 에 있는 채널의 공개 RSS를 받아 live/*.json 으로 저장합니다.

verified 가 true 이고 channelId 가 UC… 인 채널만 받습니다.
YOUTUBE_API_KEY 가 있으면 구독자·총조회·영상 수·좋아요·댓글·길이를 더합니다.
키는 출력하거나 파일에 쓰지 않습니다.
스냅샷은 한국 날짜당 한 줄이며, 같은 날 다시 돌리면 그 날만 갱신합니다.

사용: python3 scripts/fetch_youtube.py data/youtube
"""
import json
import os
import sys
import urllib.error
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone

ATOM = "{http://www.w3.org/2005/Atom}"
MEDIA = "{http://search.yahoo.com/mrss/}"
YT = "{http://www.youtube.com/xml/schemas/2015}"
UA = "Mozilla/5.0 (compatible; jinhee-dashboard/1.0; +https://github.com/monedew-commits/my-dashboard)"
KST = timezone(timedelta(hours=9))


def get(url, timeout=25):
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "*/*"})
    with urllib.request.urlopen(req, timeout=timeout) as res:
        return res.status, res.read()


def kst_today():
    return datetime.now(KST).date().isoformat()


def load_json(path, fallback):
    try:
        with open(path, encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return fallback


def write_json(path, obj):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    tmp = path + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(obj, f, ensure_ascii=False, indent=2)
        f.write("\n")
    os.replace(tmp, path)


def parse_rss(xml_bytes):
    root = ET.fromstring(xml_bytes)
    title_el = root.find(ATOM + "title")
    channel_title = (title_el.text or "").strip() if title_el is not None else ""
    videos = []
    for entry in root.findall(ATOM + "entry"):
        vid_el = entry.find(YT + "videoId")
        if vid_el is None or not (vid_el.text or "").strip():
            continue
        vid = vid_el.text.strip()
        t_el = entry.find(ATOM + "title")
        p_el = entry.find(ATOM + "published")
        href = ""
        for link in entry.findall(ATOM + "link"):
            if link.get("rel") == "alternate" and link.get("href"):
                href = link.get("href")
        thumb = entry.find(MEDIA + "group/" + MEDIA + "thumbnail")
        stats = entry.find(".//" + MEDIA + "statistics")
        star = entry.find(".//" + MEDIA + "starRating")
        views = int(stats.get("views")) if stats is not None and str(stats.get("views") or "").isdigit() else 0
        star_count = int(star.get("count")) if star is not None and str(star.get("count") or "").isdigit() else None
        star_avg = None
        if star is not None and star.get("average"):
            try:
                star_avg = float(star.get("average"))
            except ValueError:
                star_avg = None
        videos.append({
            "id": vid,
            "title": (t_el.text or "").strip() if t_el is not None else "",
            "published": (p_el.text or "").strip() if p_el is not None else "",
            "url": href or ("https://www.youtube.com/watch?v=" + vid),
            "thumbnail": thumb.get("url") if thumb is not None else ("https://i.ytimg.com/vi/" + vid + "/hqdefault.jpg"),
            "views": views,
            "starCount": star_count,
            "starAverage": star_avg,
            "likes": None,
            "comments": None,
            "durationSec": None,
            "isShort": None,
        })
    return channel_title, videos


class _NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        raise urllib.error.HTTPError(req.full_url, code, msg, headers, fp)


def is_short(video_id):
    url = "https://www.youtube.com/shorts/" + urllib.parse.quote(video_id)
    opener = urllib.request.build_opener(_NoRedirect)
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    try:
        with opener.open(req, timeout=12) as res:
            return res.status == 200 and "/shorts/" in res.geturl()
    except urllib.error.HTTPError as err:
        loc = (err.headers.get("Location") or "") if err.headers else ""
        if err.code in (301, 302, 303, 307, 308):
            return "/shorts/" in loc and "/watch" not in loc.split("?")[0]
        return None
    except Exception:
        return None


def mark_shorts(videos):
    if not videos:
        return

    def one(v):
        return v["id"], is_short(v["id"])

    with ThreadPoolExecutor(max_workers=6) as pool:
        flags = list(pool.map(one, videos))
    by_id = dict(flags)
    for v in videos:
        v["isShort"] = by_id.get(v["id"])


def parse_duration(iso):
    if not iso or not str(iso).startswith("PT"):
        return None
    num = ""
    total = 0
    for ch in iso[2:]:
        if ch.isdigit():
            num += ch
        elif ch == "H":
            total += int(num or 0) * 3600
            num = ""
        elif ch == "M":
            total += int(num or 0) * 60
            num = ""
        elif ch == "S":
            total += int(num or 0)
            num = ""
    return total


def api_get(path, params, key):
    q = dict(params)
    q["key"] = key
    url = "https://www.googleapis.com/youtube/v3/" + path + "?" + urllib.parse.urlencode(q)
    status, body = get(url, timeout=25)
    if status != 200:
        raise RuntimeError("status " + str(status))
    return json.loads(body.decode("utf-8"))


def apply_api(channel_id, videos, key):
    stats = None
    note = "ok"
    try:
        data = api_get("channels", {"part": "statistics,snippet", "id": channel_id}, key)
        items = data.get("items") or []
        if items:
            st = items[0].get("statistics") or {}
            stats = {
                "subscriberCount": int(st["subscriberCount"]) if str(st.get("subscriberCount") or "").isdigit() else None,
                "viewCount": int(st["viewCount"]) if str(st.get("viewCount") or "").isdigit() else None,
                "videoCount": int(st["videoCount"]) if str(st.get("videoCount") or "").isdigit() else None,
                "hiddenSubscriberCount": bool(st.get("hiddenSubscriberCount")),
            }
        else:
            note = "empty"
    except Exception as exc:
        print("channels.list skipped", channel_id, type(exc).__name__, file=sys.stderr)
        return None, "error"
    ids = [v["id"] for v in videos][:50]
    if ids:
        try:
            data = api_get("videos", {"part": "statistics,contentDetails", "id": ",".join(ids)}, key)
            by_id = {it.get("id"): it for it in data.get("items") or []}
            for v in videos:
                it = by_id.get(v["id"])
                if not it:
                    continue
                st = it.get("statistics") or {}
                if str(st.get("likeCount") or "").isdigit():
                    v["likes"] = int(st["likeCount"])
                if str(st.get("commentCount") or "").isdigit():
                    v["comments"] = int(st["commentCount"])
                if str(st.get("viewCount") or "").isdigit():
                    v["views"] = int(st["viewCount"])
                sec = parse_duration((it.get("contentDetails") or {}).get("duration"))
                if sec is not None:
                    v["durationSec"] = sec
                    v["isShort"] = sec <= 180
        except Exception as exc:
            print("videos.list skipped", channel_id, type(exc).__name__, file=sys.stderr)
            note = "partial"
    return stats, note


def count_since(videos, days):
    now = datetime.now(timezone.utc)
    n = 0
    for v in videos:
        try:
            dt = datetime.fromisoformat((v.get("published") or "").replace("Z", "+00:00"))
        except Exception:
            continue
        if (now - dt).total_seconds() <= days * 86400:
            n += 1
    return n


def fetch_one(src, key, with_shorts=True):
    rss = "https://www.youtube.com/feeds/videos.xml?channel_id=" + urllib.parse.quote(src["id"])
    _, body = get(rss)
    title, videos = parse_rss(body)
    if with_shorts:
        mark_shorts(videos)
    statistics = None
    api_note = "no-key"
    if key:
        statistics, api_note = apply_api(src["id"], videos, key)
    views = [v["views"] for v in videos]
    return {
        "id": src["id"],
        "handle": src.get("handle") or "",
        "name": title or src.get("name") or "",
        "url": src.get("url") or ("https://www.youtube.com/channel/" + src["id"]),
        "fetchedAt": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "api": api_note in ("ok", "partial"),
        "apiNote": api_note,
        "statistics": statistics,
        "uploads7": count_since(videos, 7),
        "uploads28": count_since(videos, 28),
        "recentViews": int(sum(views)),
        "avgViews": int(round(sum(views) / len(views))) if views else 0,
        "videos": videos,
    }


def upsert_snapshot(path, point):
    doc = load_json(path, {"points": []})
    points = [p for p in doc.get("points") or [] if p.get("date") != point["date"]]
    points.append(point)
    points.sort(key=lambda p: p.get("date") or "")
    doc["points"] = points[-500:]
    write_json(path, doc)


def stub(ch, reason):
    return {
        "slug": ch.get("slug"),
        "name": ch.get("name"),
        "handle": ch.get("handle") or "",
        "url": ch.get("url") or "",
        "verified": False,
        "reason": reason,
        "verifyNote": ch.get("verifyNote") or "",
        "fetchedAt": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "api": False,
        "apiNote": "skipped",
        "statistics": None,
        "uploads7": 0,
        "uploads28": 0,
        "recentViews": 0,
        "avgViews": 0,
        "videos": [],
        "benchmarks": [],
    }


def main():
    root = sys.argv[1] if len(sys.argv) > 1 else "data/youtube"
    cfg = load_json(os.path.join(root, "channels.json"), None)
    if not cfg or not cfg.get("channels"):
        print("channels.json 이 없어요", file=sys.stderr)
        return 1
    key = (os.environ.get("YOUTUBE_API_KEY") or "").strip()
    live = os.path.join(root, "live")
    os.makedirs(live, exist_ok=True)
    for ch in cfg["channels"]:
        slug = ch.get("slug") or "channel"
        cid = (ch.get("channelId") or "").strip()
        if not ch.get("verified") or not cid.startswith("UC"):
            write_json(os.path.join(live, slug + ".json"), stub(ch, "unverified"))
            print("skip", slug, "unverified")
            continue
        out_path = os.path.join(live, slug + ".json")
        try:
            doc = fetch_one({"id": cid, "handle": ch.get("handle"), "name": ch.get("name"), "url": ch.get("url")}, key, True)
        except Exception as exc:
            print("fail", slug, type(exc).__name__, file=sys.stderr)
            prev = load_json(out_path, None)
            if prev and prev.get("videos"):
                print("keep previous", slug, len(prev["videos"]))
                continue
            failed = stub(ch, type(exc).__name__)
            failed["verified"] = True
            write_json(out_path, failed)
            continue
        benches = []
        for src in ch.get("benchmarks") or []:
            if not str(src.get("id") or "").startswith("UC"):
                continue
            try:
                benches.append(fetch_one(src, key, False))
                print("benchmark", slug, src.get("name"), len(benches[-1]["videos"]))
            except Exception as exc:
                print("benchmark fail", src.get("id"), type(exc).__name__, file=sys.stderr)
        doc["slug"] = slug
        doc["verified"] = True
        doc["verifyNote"] = ""
        doc["benchmarks"] = benches
        write_json(out_path, doc)
        stats = doc.get("statistics") or {}
        upsert_snapshot(os.path.join(live, slug + "-snapshots.json"), {
            "date": kst_today(),
            "subscribers": stats.get("subscriberCount"),
            "viewCount": stats.get("viewCount"),
            "videoCount": stats.get("videoCount"),
            "recentCount": len(doc["videos"]),
            "recentViews": doc["recentViews"],
            "avgViews": doc["avgViews"],
            "uploads7": doc["uploads7"],
            "uploads28": doc["uploads28"],
            "source": "api" if doc["api"] else "rss",
        })
        print("channel", slug, doc["name"], "videos", len(doc["videos"]), "api", doc["apiNote"])
    return 0


if __name__ == "__main__":
    sys.exit(main())
