#!/usr/bin/env python3
"""Pre-build geography consistency audit for COD-AB Bangladesh.

Uses only the Python standard library. Reads the COD-AB XLSX and GeoJSON zip
(either passed with --xlsx/--zip or downloaded from the pinned HDX resource
URLs) and writes a compact evidence JSON file.

Usage:
  python scripts/audit-geography.py --xlsx path/to/bgd_admin_boundaries.xlsx --zip path/to/bgd_admin_boundaries.geojson.zip
"""
from __future__ import annotations

import argparse
import collections
import datetime as dt
import io
import json
import pathlib
import urllib.request
import zipfile
import xml.etree.ElementTree as ET

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT_DEFAULT = ROOT / "docs" / "research" / "evidence" / "geography-audit-latest.json"
HDX_API = "https://data.humdata.org/api/3/action/package_show?id=cod-ab-bgd"
XLSX_URL = "https://data.humdata.org/dataset/401d3fae-4262-48c9-891f-461fd776d49b/resource/a71eb301-7447-41d0-8f08-202d83e6432e/download/bgd_admin_boundaries.xlsx"
GEOJSON_ZIP_URL = "https://data.humdata.org/dataset/401d3fae-4262-48c9-891f-461fd776d49b/resource/c7c505f3-2090-4bb8-9820-ba512bf63981/download/bgd_admin_boundaries.geojson.zip"
NS = "{http://schemas.openxmlformats.org/spreadsheetml/2006/main}"
LEVELS = {1: ("adm1", "bgd_admin1.geojson"), 2: ("adm2", "bgd_admin2.geojson"), 3: ("adm3", "bgd_admin3.geojson")}


def fetch_bytes(url: str) -> bytes:
    req = urllib.request.Request(url, headers={"user-agent": "BangladeshWatcherGeographyAudit/1.0"})
    with urllib.request.urlopen(req, timeout=120) as response:
        return response.read()


def read_xlsx(source: bytes | pathlib.Path):
    if isinstance(source, pathlib.Path):
        z = zipfile.ZipFile(source)
    else:
        z = zipfile.ZipFile(io.BytesIO(source))
    shared = []
    if "xl/sharedStrings.xml" in z.namelist():
        root = ET.fromstring(z.read("xl/sharedStrings.xml"))
        shared = ["".join(t.text or "" for t in si.iter(NS + "t")) for si in root.findall(NS + "si")]
    workbook = ET.fromstring(z.read("xl/workbook.xml"))
    rels = ET.fromstring(z.read("xl/_rels/workbook.xml.rels"))
    rel_map = {r.attrib["Id"]: r.attrib["Target"] for r in rels}

    def raw_rows(name: str):
        for sheet in workbook.find(NS + "sheets"):
            if sheet.attrib["name"] != name:
                continue
            target = rel_map[sheet.attrib["{http://schemas.openxmlformats.org/officeDocument/2006/relationships}id"]].lstrip("/")
            target = target if target.startswith("xl/") else "xl/" + target
            root = ET.fromstring(z.read(target))
            rows = []
            for row in root.findall(".//" + NS + "sheetData/" + NS + "row"):
                cells = {}
                for cell in row.findall(NS + "c"):
                    col = "".join(ch for ch in cell.attrib["r"] if ch.isalpha())
                    value_el = cell.find(NS + "v")
                    value = "" if value_el is None else value_el.text
                    if cell.attrib.get("t") == "s":
                        value = shared[int(value)]
                    cells[col] = value
                rows.append(cells)
            return rows
        raise KeyError(name)

    def table(name: str):
        rows = raw_rows(name)
        header = rows[0]
        return [{header[k]: v for k, v in row.items() if k in header} for row in rows[1:]]

    return {
        "admin1": table("bgd_admin1"),
        "admin2": table("bgd_admin2"),
        "admin3": table("bgd_admin3"),
        "capitals_raw": raw_rows("bgd_admincapitals")[1:],
    }


def walk_coords(coords, xs, ys):
    if isinstance(coords[0], (int, float)):
        xs.append(coords[0])
        ys.append(coords[1])
    else:
        for item in coords:
            walk_coords(item, xs, ys)


def bbox(geometry):
    xs, ys = [], []
    walk_coords(geometry["coordinates"], xs, ys)
    return min(xs), min(ys), max(xs), max(ys)


def inside_ring(x, y, ring):
    inside = False
    n = len(ring)
    for i in range(n):
        x1, y1 = ring[i][0], ring[i][1]
        x2, y2 = ring[(i + 1) % n][0], ring[(i + 1) % n][1]
        if (y1 > y) != (y2 > y) and x < (x2 - x1) * (y - y1) / (y2 - y1) + x1:
            inside = not inside
    return inside


def inside_geometry(x, y, geometry):
    polygons = geometry["coordinates"] if geometry["type"] == "MultiPolygon" else [geometry["coordinates"]]
    for polygon in polygons:
        if not polygon:
            continue
        if inside_ring(x, y, polygon[0]) and not any(inside_ring(x, y, hole) for hole in polygon[1:]):
            return True
    return False


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--xlsx", type=pathlib.Path, default=None)
    parser.add_argument("--zip", dest="zip_path", type=pathlib.Path, default=None)
    parser.add_argument("--out", type=pathlib.Path, default=OUT_DEFAULT)
    args = parser.parse_args()

    now = dt.datetime.now(dt.timezone.utc)
    dhaka = now.astimezone(dt.timezone(dt.timedelta(hours=6)))

    hdx_meta = None
    try:
        hdx = json.loads(fetch_bytes(HDX_API))
        result = hdx.get("result", {})
        hdx_meta = {
            "title": result.get("title"),
            "name": result.get("name"),
            "license_title": result.get("license_title"),
            "license_id": result.get("license_id"),
            "last_modified": result.get("last_modified"),
            "dataset_date": result.get("dataset_date"),
            "notes": result.get("notes"),
        }
    except Exception as error:  # network metadata is helpful but not required when files are cached
        hdx_meta = {"error": str(error)}

    xlsx_bytes = args.xlsx.read_bytes() if args.xlsx and args.xlsx.exists() else fetch_bytes(XLSX_URL)
    zip_bytes = args.zip_path.read_bytes() if args.zip_path and args.zip_path.exists() else fetch_bytes(GEOJSON_ZIP_URL)
    sheets = read_xlsx(xlsx_bytes)

    cap_rows = sheets["capitals_raw"]
    # Raw capitals columns: A=adm_p_lvl, F=loc_pcode, G=x_coord, H=y_coord, M=adm3_pcode, R=adm2_pcode, W=adm1_pcode, B=name.
    caps_by_level = collections.Counter(row.get("A") for row in cap_rows)
    duplicate_caps = {}
    for level, key_col, label_col in [(1, "W", "S"), (2, "R", "N"), (3, "M", "I")]:
        grouped = collections.defaultdict(list)
        for row in cap_rows:
            if row.get("A") == str(level):
                grouped[row.get(key_col)].append(row)
        dups = {key: {"name": rows[0].get(label_col) or rows[0].get("B"), "rows": len(rows)} for key, rows in grouped.items() if len(rows) > 1}
        if dups:
            duplicate_caps[level] = dups

    z = zipfile.ZipFile(io.BytesIO(zip_bytes))
    files = {info.filename: info.file_size for info in z.infolist()}
    geojson = {}
    for name in ["bgd_admin1.geojson", "bgd_admin2.geojson", "bgd_admin3.geojson", "bgd_admincapitals.geojson", "bgd_adminpoints.geojson"]:
        geojson[name] = json.loads(z.read(name))

    admin_meta = {
        "admin1": {"key": "adm1_pcode", "src": "adm1_srcid", "name": "adm1_name"},
        "admin2": {"key": "adm2_pcode", "src": "adm2_srcid", "name": "adm2_name"},
        "admin3": {"key": "adm3_pcode", "src": "adm3_srcid", "name": "adm3_name"},
    }
    levels = {}
    for level in (1, 2, 3):
        meta_key = f"admin{level}"
        prefix = f"adm{level}"
        collection = geojson[f"bgd_admin{level}.geojson"]
        features = collection["features"]
        keys = [f["properties"].get(admin_meta[meta_key]["key"]) for f in features]
        keys_ok = all(isinstance(key, str) and key.startswith("BGD.") for key in keys) and len(set(keys)) == len(keys)
        parent_ok = True
        if level > 1:
            parent_keys = {f["properties"].get(f"adm{level - 1}_pcode") for f in geojson[f"bgd_admin{level - 1}.geojson"]["features"]}
            parent_ok = all(f["properties"].get(f"adm{level - 1}_pcode") in parent_keys for f in features)
        xs_all, ys_all = [], []
        for f in features:
            xs, ys = [], []
            walk_coords(f["geometry"]["coordinates"], xs, ys)
            xs_all.extend(xs)
            ys_all.extend(ys)
        levels[level] = {
            "featureCount": len(features),
            "crs": collection.get("crs", {}).get("properties", {}).get("name"),
            "geometryTypes": sorted({f["geometry"]["type"] for f in features}),
            "canonicalPcodeUniqueAndValid": keys_ok,
            "parentPcodesResolve": parent_ok,
            "bbox": [round(min(xs_all), 6), round(min(ys_all), 6), round(max(xs_all), 6), round(max(ys_all), 6)],
            "allCoordinatesInsideBangladeshBounds": min(xs_all) > 87.8 and max(xs_all) < 92.8 and min(ys_all) > 20.4 and max(ys_all) < 26.8,
        }
        if level == 3:
            corp = [f["properties"]["adm3_name"] for f in features if "City Corporation" in f["properties"]["adm3_name"]]
            levels[level]["cityCorporationNames"] = corp
            levels[level]["cityCorporationCount"] = len(corp)
            levels[level]["otherAdmin3Count"] = len(features) - len(corp)

    # Capitals GeoJSON crosswalk check (field names in the capitals layer are source-id style).
    cap_geo = geojson["bgd_admincapitals.geojson"]["features"]
    cap_geo_levels = collections.Counter(f["properties"].get("adm_p_lvl") for f in cap_geo)

    crosswalk = {}
    for level in (1, 2, 3):
        prefix = f"adm{level}"
        meta_key = f"admin{level}"
        features = geojson[f"bgd_admin{level}.geojson"]["features"]
        by_src = {f["properties"][admin_meta[meta_key]["src"]]: f for f in features}
        cap_rows_level = [row for row in cap_rows if row.get("A") == str(level)]
        key_col = {1: "W", 2: "R", 3: "M"}[level]
        grouped = collections.defaultdict(list)
        for row in cap_rows_level:
            grouped[row.get(key_col)].append(row)
        missing = [
            {"name": f["properties"][admin_meta[meta_key]["name"]], "pcode": f["properties"][admin_meta[meta_key]["key"]]}
            for f in features
            if f["properties"][admin_meta[meta_key]["src"]] not in grouped
        ]
        matched_rows = 0
        inside_rows = 0
        outside_examples = []
        unmatched_keys = sorted(k for k in grouped if k not in by_src)
        for key, rows in grouped.items():
            feature = by_src.get(key)
            if not feature:
                continue
            for row in rows:
                matched_rows += 1
                x, y = float(row["G"]), float(row["H"])
                if inside_geometry(x, y, feature["geometry"]):
                    inside_rows += 1
                elif len(outside_examples) < 5:
                    outside_examples.append(row.get("B") or row.get("I"))
        bbox_outside = 0
        vertex_mean_outside = 0
        if level >= 2:
            for f in features:
                x0, y0, x1, y1 = bbox(f["geometry"])
                if not inside_geometry((x0 + x1) / 2, (y0 + y1) / 2, f["geometry"]):
                    bbox_outside += 1
                coords = f["geometry"]["coordinates"]
                ring = coords[0][0] if f["geometry"]["type"] == "MultiPolygon" else coords[0]
                sx = sum(p[0] for p in ring) / len(ring)
                sy = sum(p[1] for p in ring) / len(ring)
                if not inside_geometry(sx, sy, f["geometry"]):
                    vertex_mean_outside += 1
        crosswalk[level] = {
            "features": len(features),
            "capitalRows": len(cap_rows_level),
            "uniqueCapitalSrcKeys": len(grouped),
            "matchedCapitalRows": matched_rows,
            "capitalPointsInsideGeometry": inside_rows,
            "capitalPointsOutsideGeometry": matched_rows - inside_rows,
            "outsideExamples": outside_examples,
            "unmatchedCapitalKeys": unmatched_keys,
            "duplicateCapitalKeys": {k: v["rows"] for k, v in duplicate_caps.get(level, {}).items()},
            "missingUnitsCount": len(missing),
            "missingUnits": missing if level <= 2 else [m["name"] for m in missing],
            "bboxCenterOutsideGeometryCount": bbox_outside if level >= 2 else None,
            "vertexMeanOutsideGeometryCount": vertex_mean_outside if level >= 2 else None,
        }

    evidence = {
        "schemaVersion": 1,
        "generatedAtUtc": now.isoformat().replace("+00:00", "Z"),
        "generatedAtDhaka": dhaka.isoformat(timespec="seconds"),
        "method": "COD-AB XLSX + GeoJSON zip parsed with Python stdlib; point-in-polygon checks run on full-resolution geometries; cached files may be passed via --xlsx/--zip.",
        "hdxMetadata": hdx_meta,
        "files": files,
        "xlsx": {
            "admin0Rows": 1,
            "admin1Rows": len(sheets["admin1"]),
            "admin2Rows": len(sheets["admin2"]),
            "admin3Rows": len(sheets["admin3"]),
            "capitalRowsByLevel": dict(sorted(caps_by_level.items())),
            "capitalDuplicateKeysByLevel": duplicate_caps,
        },
        "geojson": {
            "fileCounts": {name: len(data["features"]) for name, data in geojson.items()},
            "levels": levels,
            "capitalsLevelCounts": dict(sorted(cap_geo_levels.items())),
        },
        "crosswalk": crosswalk,
        "decisions": {
            "authoritativeDataset": "OCHA COD-AB Bangladesh (HDX cod-ab-bgd)",
            "geoBoundariesRole": "Reference/comparison only; not mixed into the primary hierarchy because it lacks COD P-codes and parent relationships and uses 544 ADM3 units versus 507 in COD-AB.",
            "primaryKey": "COD-AB canonical P-code fields from bgd_admin1/2/3.geojson (adm1_pcode, adm2_pcode, adm3_pcode).",
            "capitalsCrosswalk": "Match capital rows/geometries by source-id fields (adm1_srcid, adm2_srcid, adm3_srcid), because the capitals layer labels source IDs as adm*_pcode (for example BD10040009 instead of BGD.001.001.001).",
            "representativePointRule": "Use a capital point only when exactly one valid row exists for the unit and the point falls inside the canonical geometry. If zero or duplicate capital rows exist (1 division, 8 districts, 69 missing + 5 duplicated admin-3 units), compute a point guaranteed inside the polygon with a point-on-surface algorithm (for example Turf pointOnFeature) and verify it with point-in-polygon. Never use a bounding-box centre or vertex mean: 2/64 district and 16/507 admin-3 bbox centres fall outside geometry, and vertex means fail for 1/64 and 12/507.",
            "attribution": "Administrative boundaries and capitals: OCHA ROAP / Bangladesh Bureau of Statistics (BBS), COD-AB Bangladesh v01 (reviewed 1 June 2025), CC BY-IGO; modifications (simplification, representative points, Bangla names) must be noted.",
            "admin3Note": "507 admin-3 units = 495 upazilas + 12 city corporations (names containing 'City Corporation'); display type city_corporation separately.",
        },
    }
    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(json.dumps(evidence, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({"generatedAtDhaka": evidence["generatedAtDhaka"], "levels": {k: v["featureCount"] for k, v in levels.items()}, "capitals": evidence["xlsx"]["capitalRowsByLevel"], "crosswalk": {k: {kk: v[kk] for kk in ["capitalRows", "uniqueCapitalSrcKeys", "matchedCapitalRows", "capitalPointsInsideGeometry", "missingUnitsCount", "bboxCenterOutsideGeometryCount", "vertexMeanOutsideGeometryCount"]} for k, v in crosswalk.items()}}, indent=2))


if __name__ == "__main__":
    main()
