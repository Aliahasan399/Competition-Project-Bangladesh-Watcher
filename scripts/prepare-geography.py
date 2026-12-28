#!/usr/bin/env python3
"""Build the COD-AB-only geography assets for Bangladesh Watcher.

Source: OCHA HDX COD-AB Bangladesh (cod-ab-bgd, CC BY-IGO).
Outputs:
  src/data/geography/locations.json   (579 units: 8 + 64 + 507)
  src/data/geography/divisions.json
  src/data/geography/districts.json
  src/data/geography/meta.json

Rules enforced here:
- Canonical ids are adm1/2/3_pcode from the boundary files.
- Capitals are joined to units through adm*_srcid == capital source key.
- A capital point is accepted only if exactly one row exists for that unit and
  the canonical geometry covers the point; otherwise a GEOS point-on-surface
  (Shapely representative_point) verified inside the geometry is used.
- Boundaries are simplified directly from COD-AB; geoBoundaries is never used.

Usage:
  python scripts/prepare-geography.py            # uses .cache/geography or downloads
"""
from __future__ import annotations

import argparse
import datetime as dt
import hashlib
import io
import json
import pathlib
import urllib.request
import zipfile
import xml.etree.ElementTree as ET
import collections

from shapely.geometry import Point, mapping, shape
from shapely.validation import explain_validity
import shapely

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT_DIR = ROOT / "src" / "data" / "geography"
CACHE_DIR = ROOT / ".cache" / "geography"
NAMES_PATH = ROOT / "scripts" / "geography_names_bn.json"
XLSX_URL = "https://data.humdata.org/dataset/401d3fae-4262-48c9-891f-461fd776d49b/resource/a71eb301-7447-41d0-8f08-202d83e6432e/download/bgd_admin_boundaries.xlsx"
GEOJSON_ZIP_URL = "https://data.humdata.org/dataset/401d3fae-4262-48c9-891f-461fd776d49b/resource/c7c505f3-2090-4bb8-9820-ba512bf63981/download/bgd_admin_boundaries.geojson.zip"
NS = "{http://schemas.openxmlformats.org/spreadsheetml/2006/main}"
LEVELS = {
    1: {"name": "adm1_name", "pcode": "adm1_pcode", "src": "adm1_srcid", "cap_col": "W", "file": "bgd_admin1.geojson"},
    2: {"name": "adm2_name", "pcode": "adm2_pcode", "src": "adm2_srcid", "cap_col": "R", "file": "bgd_admin2.geojson"},
    3: {"name": "adm3_name", "pcode": "adm3_pcode", "src": "adm3_srcid", "cap_col": "M", "file": "bgd_admin3.geojson"},
}
TOLERANCE = {1: 0.0025, 2: 0.0035}


def fetch_to_cache(url: str, dest: pathlib.Path) -> None:
    dest.parent.mkdir(parents=True, exist_ok=True)
    req = urllib.request.Request(url, headers={"user-agent": "BangladeshWatcherGeographyBuilder/1.0"})
    with urllib.request.urlopen(req, timeout=180) as response:
        dest.write_bytes(response.read())


def ensure_sources(xlsx: pathlib.Path | None, zip_path: pathlib.Path | None):
    if xlsx is None:
        xlsx = CACHE_DIR / "bgd_admin_boundaries.xlsx"
        if not xlsx.exists():
            print("Downloading COD-AB XLSX…")
            fetch_to_cache(XLSX_URL, xlsx)
    if zip_path is None:
        zip_path = CACHE_DIR / "bgd_admin_boundaries.geojson.zip"
        if not zip_path.exists():
            print("Downloading COD-AB GeoJSON zip…")
            fetch_to_cache(GEOJSON_ZIP_URL, zip_path)
    return xlsx, zip_path


def read_xlsx_capitals(path: pathlib.Path):
    z = zipfile.ZipFile(path)
    shared = []
    if "xl/sharedStrings.xml" in z.namelist():
        root = ET.fromstring(z.read("xl/sharedStrings.xml"))
        shared = ["".join(t.text or "" for t in si.iter(NS + "t")) for si in root.findall(NS + "si")]
    workbook = ET.fromstring(z.read("xl/workbook.xml"))
    rels = ET.fromstring(z.read("xl/_rels/workbook.xml.rels"))
    rel_map = {r.attrib["Id"]: r.attrib["Target"] for r in rels}
    for sheet in workbook.find(NS + "sheets"):
        if sheet.attrib["name"] != "bgd_admincapitals":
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
        return rows[1:]
    raise KeyError("bgd_admincapitals sheet not found")


def round_coords(obj, digits=5):
    if isinstance(obj, (list, tuple)):
        if obj and isinstance(obj[0], (int, float)):
            return [round(float(obj[0]), digits), round(float(obj[1]), digits)]
        return [round_coords(item, digits) for item in obj]
    return obj


def make_feature(geom, properties, tolerance):
    simplified = geom.simplify(tolerance, preserve_topology=True)
    if simplified.is_empty:
        simplified = geom
    return {
        "type": "Feature",
        "properties": properties,
        "geometry": {"type": simplified.geom_type, "coordinates": round_coords(mapping(simplified)["coordinates"])},
    }


def sha256(path: pathlib.Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1024 * 1024), b""):
            h.update(chunk)
    return h.hexdigest()


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--xlsx", type=pathlib.Path, default=None)
    parser.add_argument("--zip", dest="zip_path", type=pathlib.Path, default=None)
    parser.add_argument("--out-dir", type=pathlib.Path, default=OUT_DIR)
    args = parser.parse_args()

    now = dt.datetime.now(dt.timezone.utc)
    dhaka = now.astimezone(dt.timezone(dt.timedelta(hours=6)))
    xlsx_path, zip_path = ensure_sources(args.xlsx, args.zip_path)
    cap_rows = read_xlsx_capitals(xlsx_path)
    names = json.loads(NAMES_PATH.read_text(encoding="utf-8"))
    z = zipfile.ZipFile(zip_path)
    level_data = {}
    units = []
    counts = collections.Counter()
    invalid_geoms = []

    for level in (1, 2, 3):
        info = LEVELS[level]
        collection = json.loads(z.read(info["file"]))
        features = collection["features"]
        grouped = collections.defaultdict(list)
        for row in cap_rows:
            if row.get("A") == str(level):
                grouped[row.get(info["cap_col"])].append(row)

        geojson_features = []
        for feature in features:
            props = feature["properties"]
            src = props[info["src"]]
            pcode = props[info["pcode"]]
            name_en = props[info["name"]]
            geom = shape(feature["geometry"])
            if not shapely.is_valid(geom):
                invalid_geoms.append({"pcode": pcode, "name": name_en, "reason": explain_validity(geom)})
                geom = shapely.make_valid(geom)
            rows = grouped.get(src, [])
            fallback_reason = None
            if len(rows) == 1:
                lon, lat = float(rows[0]["G"]), float(rows[0]["H"])
                point = Point(lon, lat)
                if geom.covers(point):
                    centroid_source = "cod-ab-capitals"
                else:
                    point = geom.representative_point()
                    centroid_source = "point-on-surface"
                    fallback_reason = "capital_point_outside"
            else:
                point = geom.representative_point()
                centroid_source = "point-on-surface"
                fallback_reason = "duplicate_capital_rows" if len(rows) > 1 else "missing_capital_row"
            if not geom.covers(point):
                raise SystemExit(f"Point-on-surface check failed for {pcode} {name_en}")
            counts["total"] += 1
            if centroid_source == "cod-ab-capitals":
                counts["accepted"] += 1
            else:
                counts["fallback"] += 1
                counts[f"fallback_{fallback_reason}"] += 1
            counts[f"inside_{centroid_source}"] += 1

            if level == 1:
                unit_type = "division"
                division_id = pcode
                district_id = None
                parent_id = None
                name_bn = names["divisions"].get(name_en)
            elif level == 2:
                unit_type = "district"
                division_id = props["adm1_pcode"]
                district_id = pcode
                parent_id = props["adm1_pcode"]
                name_bn = names["districts"].get(name_en)
            else:
                unit_type = "city_corporation" if "City Corporation" in name_en else "upazila"
                division_id = props["adm1_pcode"]
                district_id = props["adm2_pcode"]
                parent_id = props["adm2_pcode"]
                name_bn = None
                counts[f"admin3_{unit_type}"] += 1

            units.append({
                "id": pcode,
                "sourceId": src,
                "level": level,
                "type": unit_type,
                "nameEn": name_en,
                "nameBn": name_bn,
                "divisionId": division_id,
                "districtId": district_id,
                "parentId": parent_id,
                "lat": round(point.y, 7),
                "lon": round(point.x, 7),
                "centroidSource": centroid_source,
                "areaSqKm": round(float(props["area_sqkm"]), 2) if props.get("area_sqkm") else None,
            })
            if level <= 2:
                geojson_features.append(make_feature(
                    geom,
                    {
                        "id": pcode,
                        "nameEn": name_en,
                        "nameBn": name_bn,
                        "level": level,
                        "type": unit_type,
                        "divisionId": division_id,
                        "districtId": district_id,
                    },
                    TOLERANCE[level],
                ))
        level_data[level] = {"type": "FeatureCollection", "features": geojson_features}

    # Integrity checks before writing
    ids = [u["id"] for u in units]
    if len(ids) != len(set(ids)):
        raise SystemExit("Duplicate canonical ids generated")
    id_set = set(ids)
    for u in units:
        if u["parentId"] and u["parentId"] not in id_set:
            raise SystemExit(f"Missing parent {u['parentId']} for {u['id']}")
        if u["level"] == 2 and u["nameBn"] is None:
            raise SystemExit(f"Missing Bangla district name for {u['nameEn']}")
        if u["level"] == 1 and u["nameBn"] is None:
            raise SystemExit(f"Missing Bangla division name for {u['nameEn']}")
    if counts["total"] != 579 or counts["accepted"] != 496 or counts["fallback"] != 83:
        raise SystemExit(f"Unexpected counts: {dict(counts)}")
    if counts["fallback_missing_capital_row"] != 78 or counts["fallback_duplicate_capital_rows"] != 5:
        raise SystemExit(f"Unexpected fallback breakdown: {dict(counts)}")

    out_dir = args.out_dir
    out_dir.mkdir(parents=True, exist_ok=True)
    divisions_path = out_dir / "divisions.json"
    districts_path = out_dir / "districts.json"
    locations_path = out_dir / "locations.json"
    meta_path = out_dir / "meta.json"

    divisions_path.write_text(json.dumps(level_data[1], ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    districts_path.write_text(json.dumps(level_data[2], ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    locations_path.write_text(json.dumps(units, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")

    meta = {
        "schemaVersion": 1,
        "generatedAtDhaka": dhaka.isoformat(timespec="seconds"),
        "source": {
            "name": "OCHA COD-AB Bangladesh (HDX cod-ab-bgd)",
            "datasetUrl": "https://data.humdata.org/dataset/cod-ab-bgd",
            "xlsxBytes": xlsx_path.stat().st_size,
            "geojsonZipBytes": zip_path.stat().st_size,
            "xlsxSha256": sha256(xlsx_path),
            "geojsonZipSha256": sha256(zip_path),
            "license": "CC BY-IGO",
            "attribution": "Administrative boundaries and capitals: OCHA ROAP / Bangladesh Bureau of Statistics (BBS), COD-AB Bangladesh v01 (reviewed 1 June 2025), CC BY-IGO.",
            "modifications": "Boundary geometry simplified for web display; representative points computed for units without a unique valid capital; reviewed Bangla names added for 8 divisions and 64 districts.",
        },
        "tolerancesDegrees": {str(k): v for k, v in TOLERANCE.items()},
        "counts": {
            "total": counts["total"],
            "divisions": 8,
            "districts": 64,
            "admin3": 507,
            "upazila": counts["admin3_upazila"],
            "cityCorporation": counts["admin3_city_corporation"],
            "acceptedCapitalUnits": counts["accepted"],
            "fallbackUnits": counts["fallback"],
            "fallbackMissingCapital": counts["fallback_missing_capital_row"],
            "fallbackDuplicateCapital": counts["fallback_duplicate_capital_rows"],
            "fallbackInsideGeometry": counts["fallback"],
            "invalidSourceGeometries": len(invalid_geoms),
        },
        "files": {
            "locations": {"bytes": locations_path.stat().st_size},
            "divisions": {"bytes": divisions_path.stat().st_size, "features": len(level_data[1]["features"])},
            "districts": {"bytes": districts_path.stat().st_size, "features": len(level_data[2]["features"])},
        },
        "tooling": {"python": "3.12", "shapely": shapely.__version__, "geos": shapely.geos_version_string},
    }
    meta_path.write_text(json.dumps(meta, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    print(f"Geography built @ {meta['generatedAtDhaka']}")
    print(f"Units: {counts['total']} (8 divisions, 64 districts, 507 admin-3 = {counts['admin3_upazila']} upazila + {counts['admin3_city_corporation']} city corporations)")
    print(f"Capital points accepted: {counts['accepted']}; fallback verified inside: {counts['fallback']} (missing {counts['fallback_missing_capital_row']}, duplicate {counts['fallback_duplicate_capital_rows']})")
    print(f"Files: locations {locations_path.stat().st_size} B, divisions {divisions_path.stat().st_size} B, districts {districts_path.stat().st_size} B")


if __name__ == "__main__":
    main()
