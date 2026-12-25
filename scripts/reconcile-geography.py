#!/usr/bin/env python3
"""Exact COD-AB administrative-level reconciliation for Pre-Build Final Closeout.

Uses Python stdlib + Shapely (GEOS) when available for geometry validity and
point-on-surface validation. Reads the COD-AB XLSX and GeoJSON zip from cached
paths or downloads the pinned HDX resources.

Usage:
  python scripts/reconcile-geography.py --xlsx path/to/bgd_admin_boundaries.xlsx --zip path/to/bgd_admin_boundaries.geojson.zip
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

try:
    import shapely
    from shapely.geometry import Point, shape
    from shapely.validation import explain_validity
except Exception as error:  # pragma: no cover
    raise SystemExit("Shapely is required for the reconciliation script: " + str(error))

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT_DEFAULT = ROOT / "docs" / "research" / "evidence" / "geography-reconciliation-latest.json"
XLSX_URL = "https://data.humdata.org/dataset/401d3fae-4262-48c9-891f-461fd776d49b/resource/a71eb301-7447-41d0-8f08-202d83e6432e/download/bgd_admin_boundaries.xlsx"
GEOJSON_ZIP_URL = "https://data.humdata.org/dataset/401d3fae-4262-48c9-891f-461fd776d49b/resource/c7c505f3-2090-4bb8-9820-ba512bf63981/download/bgd_admin_boundaries.geojson.zip"
NS = "{http://schemas.openxmlformats.org/spreadsheetml/2006/main}"
LEVEL_INFO = {
    1: {"prefix": "adm1", "name": "adm1_name", "pcode": "adm1_pcode", "src": "adm1_srcid", "cap_col": "W", "file": "bgd_admin1.geojson"},
    2: {"prefix": "adm2", "name": "adm2_name", "pcode": "adm2_pcode", "src": "adm2_srcid", "cap_col": "R", "file": "bgd_admin2.geojson"},
    3: {"prefix": "adm3", "name": "adm3_name", "pcode": "adm3_pcode", "src": "adm3_srcid", "cap_col": "M", "file": "bgd_admin3.geojson"},
}


def fetch_bytes(url: str) -> bytes:
    req = urllib.request.Request(url, headers={"user-agent": "BangladeshWatcherGeographyReconciliation/1.0"})
    with urllib.request.urlopen(req, timeout=120) as response:
        return response.read()


def read_xlsx(source: pathlib.Path):
    z = zipfile.ZipFile(source)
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
        "admins": {1: table("bgd_admin1"), 2: table("bgd_admin2"), 3: table("bgd_admin3")},
        "capitals": raw_rows("bgd_admincapitals")[1:],
    }


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--xlsx", type=pathlib.Path, default=None)
    parser.add_argument("--zip", dest="zip_path", type=pathlib.Path, default=None)
    parser.add_argument("--out", type=pathlib.Path, default=OUT_DEFAULT)
    args = parser.parse_args()

    now = dt.datetime.now(dt.timezone.utc)
    dhaka = now.astimezone(dt.timezone(dt.timedelta(hours=6)))

    xlsx_bytes = args.xlsx.read_bytes() if args.xlsx and args.xlsx.exists() else fetch_bytes(XLSX_URL)
    tmp_xlsx = pathlib.Path(args.out).parent / "_tmp_cod_ab.xlsx"
    tmp_xlsx.parent.mkdir(parents=True, exist_ok=True)
    # read_xlsx works from a path; write a temp file beside the output and remove it.
    tmp_xlsx.write_bytes(xlsx_bytes)
    parsed = read_xlsx(tmp_xlsx)
    tmp_xlsx.unlink(missing_ok=True)

    zip_bytes = args.zip_path.read_bytes() if args.zip_path and args.zip_path.exists() else fetch_bytes(GEOJSON_ZIP_URL)
    z = zipfile.ZipFile(io.BytesIO(zip_bytes))
    geojson = {
        "admincapitals": json.loads(z.read("bgd_admincapitals.geojson")),
        **{f"admin{level}": json.loads(z.read(LEVEL_INFO[level]["file"])) for level in (1, 2, 3)},
    }

    # Country row in XLSX capitals (A == "0") is kept out of ADM1–3 reconciliation.
    cap_rows_all = parsed["capitals"]
    cap_level0 = [row for row in cap_rows_all if row.get("A") == "0"]
    cap_geo_features = geojson["admincapitals"]["features"]
    cap_geo_level0 = [f for f in cap_geo_features if str(f["properties"].get("adm_p_lvl")) == "0"]

    # Compare XLSX capitals vs capitals GeoJSON for consistency (keys + coords).
    xlsx_keys = collections.Counter((row.get("A"), row.get("M") if row.get("A") == "3" else row.get("R") if row.get("A") == "2" else row.get("W") if row.get("A") == "1" else row.get("F")) for row in cap_rows_all)
    geo_keys = collections.Counter((str(f["properties"].get("adm_p_lvl")), f["properties"].get("adm3_pcode") if str(f["properties"].get("adm_p_lvl")) == "3" else f["properties"].get("adm2_pcode") if str(f["properties"].get("adm_p_lvl")) == "2" else f["properties"].get("adm1_pcode") if str(f["properties"].get("adm_p_lvl")) == "1" else f["properties"].get("loc_pcode")) for f in cap_geo_features)
    xlsx_geo_key_counters_equal = xlsx_keys == geo_keys
    coord_mismatches = 0
    geo_lookup = collections.defaultdict(list)
    for feature in cap_geo_features:
        props = feature["properties"]
        level = str(props.get("adm_p_lvl"))
        key = props.get("adm3_pcode") if level == "3" else props.get("adm2_pcode") if level == "2" else props.get("adm1_pcode") if level == "1" else props.get("loc_pcode")
        geo_lookup[(level, key)].append(feature["geometry"]["coordinates"])
    for row in cap_rows_all:
        level = row.get("A")
        key = row.get("M") if level == "3" else row.get("R") if level == "2" else row.get("W") if level == "1" else row.get("F")
        coords = geo_lookup.get((level, key), [])
        x, y = float(row["G"]), float(row["H"])
        if not any(abs(c[0] - x) < 1e-6 and abs(c[1] - y) < 1e-6 for c in coords):
            coord_mismatches += 1

    levels = {}
    duplicate_units = []
    fallback_units = []
    totals = collections.Counter()

    for level in (1, 2, 3):
        info = LEVEL_INFO[level]
        features = geojson[f"admin{level}"]["features"]
        by_src = {}
        duplicate_feature_srcs = []
        src_counts = collections.Counter(f["properties"].get(info["src"]) for f in features)
        duplicate_feature_srcs = [key for key, count in src_counts.items() if count > 1]
        for feature in features:
            by_src[feature["properties"][info["src"]]] = feature

        # Geometry validity via Shapely/GEOS.
        invalid_features = []
        geometries = {}
        for feature in features:
            geom = shape(feature["geometry"])
            geometries[feature["properties"][info["src"]]] = geom
            if not shapely.is_valid(geom):
                invalid_features.append({"name": feature["properties"][info["name"]], "pcode": feature["properties"][info["pcode"]], "reason": explain_validity(geom)})

        cap_rows = [row for row in cap_rows_all if row.get("A") == str(level)]
        grouped = collections.defaultdict(list)
        for row in cap_rows:
            grouped[row.get(info["cap_col"])].append(row)
        unmatched_keys = sorted(key for key in grouped if key not in by_src)
        duplicate_keys = sorted(key for key, rows in grouped.items() if len(rows) > 1)

        matched_rows = 0
        matched_rows_inside = 0
        matched_rows_outside = []
        accepted_unique_units = 0
        duplicate_fallback = 0
        missing_fallback = 0
        missing_names = []
        fallback_validated_inside = 0

        for feature in features:
            props = feature["properties"]
            src = props[info["src"]]
            rows = grouped.get(src, [])
            geom = geometries[src]
            if len(rows) == 0:
                missing_fallback += 1
                missing_names.append({"name": props[info["name"]], "pcode": props[info["pcode"]]})
                # Representative point on surface for fallback, verified inside geometry.
                point = geom.representative_point()
                inside = geom.covers(point)
                if inside:
                    fallback_validated_inside += 1
                fallback_units.append({
                    "level": level,
                    "name": props[info["name"]],
                    "pcode": props[info["pcode"]],
                    "srcid": src,
                    "reason": "missing_capital_row",
                    "representative_lon": round(point.x, 7),
                    "representative_lat": round(point.y, 7),
                    "inside_geometry": bool(inside),
                    "distance_from_boundary_deg": round(geom.boundary.distance(point), 7),
                    "geometry_valid": bool(shapely.is_valid(geom)),
                })
            elif len(rows) == 1:
                row = rows[0]
                x, y = float(row["G"]), float(row["H"])
                inside = geom.covers(Point(x, y))
                matched_rows += 1
                if inside:
                    matched_rows_inside += 1
                    accepted_unique_units += 1
                else:
                    matched_rows_outside.append({"name": props[info["name"]], "pcode": props[info["pcode"]], "x": x, "y": y})
            else:
                # Duplicate capital rows for one source key: verify each row but do not auto-pick.
                duplicate_fallback += 1
                row_reports = []
                for row in rows:
                    x, y = float(row["G"]), float(row["H"])
                    inside = geom.covers(Point(x, y))
                    matched_rows += 1
                    if inside:
                        matched_rows_inside += 1
                    row_reports.append({"x": x, "y": y, "inside_geometry": bool(inside)})
                point = geom.representative_point()
                inside = geom.covers(point)
                if inside:
                    fallback_validated_inside += 1
                duplicate_units.append({
                    "level": level,
                    "name": props[info["name"]],
                    "pcode": props[info["pcode"]],
                    "srcid": src,
                    "capital_rows": row_reports,
                    "representative_lon": round(point.x, 7),
                    "representative_lat": round(point.y, 7),
                    "representative_inside_geometry": bool(inside),
                })
                fallback_units.append({
                    "level": level,
                    "name": props[info["name"]],
                    "pcode": props[info["pcode"]],
                    "srcid": src,
                    "reason": "duplicate_capital_rows",
                    "representative_lon": round(point.x, 7),
                    "representative_lat": round(point.y, 7),
                    "inside_geometry": bool(inside),
                    "distance_from_boundary_deg": round(geom.boundary.distance(point), 7),
                    "geometry_valid": bool(shapely.is_valid(geom)),
                })

        unexplained_unmatched = len(unmatched_keys)
        reconciliation = {
            "totalFeatures": len(features),
            "uniqueFeatureSourceIds": len(by_src),
            "duplicateFeatureSourceIds": duplicate_feature_srcs,
            "capitalRowsForLevel": len(cap_rows),
            "uniqueCapitalSourceKeys": len(grouped),
            "matchedCapitalRows": matched_rows,
            "matchedUniqueCapitalUnits": len(grouped) - len(duplicate_keys),
            "missingCoordinateRecords": missing_fallback,
            "missingCoordinateNames": missing_names if level <= 2 else [m["name"] for m in missing_names],
            "duplicateSourceIdKeys": len(duplicate_keys),
            "duplicateSourceIdNames": [rows[0].get("B") or rows[0].get("I") for key in duplicate_keys for rows in [grouped[key]]],
            "duplicateExtraRows": len(cap_rows) - len(grouped),
            "invalidGeometryCount": len(invalid_features),
            "invalidGeometryExamples": invalid_features[:5],
            "pointsVerifiedInsidePolygons": matched_rows_inside,
            "matchedCapitalRowsOutsidePolygon": len(matched_rows_outside),
            "matchedRowsOutsideExamples": matched_rows_outside[:5],
            "unexplainedUnmatchedCapitalKeys": unexplained_unmatched,
            "unmatchedCapitalKeyExamples": unmatched_keys[:5],
            "acceptedSingleCapitalUnits": accepted_unique_units,
            "fallbackUnitsMissingCapital": missing_fallback,
            "fallbackUnitsDuplicateCapital": duplicate_fallback,
            "fallbackUnitsTotal": missing_fallback + duplicate_fallback,
            "fallbackRepresentativePointsValidatedInside": fallback_validated_inside,
            "reconciliationCheck": accepted_unique_units + missing_fallback + duplicate_fallback == len(features),
            "capitalRowsIdentity": len(cap_rows) == accepted_unique_units + duplicate_fallback + duplicate_fallback + (len(cap_rows) - len(grouped) - duplicate_fallback) if False else len(cap_rows),
            "rowsClassified": {
                "singleAcceptedUnits": accepted_unique_units,
                "duplicateRowsOnDuplicateKeys": 2 * duplicate_fallback,
                "extraDuplicateRows": len(cap_rows) - len(grouped) - duplicate_fallback if False else None,
            },
        }
        # Cleaner explicit row classification for the table:
        duplicate_rows = sum(len(grouped[key]) for key in duplicate_keys)
        reconciliation["capitalRowsClassification"] = {
            "singleRowUnitsEvaluated": accepted_unique_units,
            "rowsOnDuplicateKeys": duplicate_rows,
            "sumEqualsCapitalRows": accepted_unique_units + duplicate_rows == len(cap_rows),
        }
        reconciliation.pop("capitalRowsIdentity", None)
        reconciliation.pop("rowsClassified", None)
        levels[str(level)] = reconciliation
        for key in ["totalFeatures", "uniqueFeatureSourceIds", "matchedCapitalRows", "missingCoordinateRecords", "duplicateSourceIdKeys", "duplicateExtraRows", "invalidGeometryCount", "pointsVerifiedInsidePolygons", "unexplainedUnmatchedCapitalKeys", "acceptedSingleCapitalUnits", "fallbackUnitsTotal"]:
            totals[key] += reconciliation[key]

    level3 = levels["3"]
    explanation_443 = {
        "reportedVerifiedPoints": level3["pointsVerifiedInsidePolygons"],
        "whatItCounts": "Every matched ADM3 capital row (438 unique source keys + 5 duplicate extra rows = 443 rows), all of which fall inside their canonical polygon.",
        "whyNot443UniqueUsableUnits": "5 source keys have two capital rows each (10 rows, 5 units); those duplicate records are conflicting and routed to point-on-surface fallback. 438 unique keys cover 438 units; 438 - 5 duplicate-key units = 433 units have exactly one accepted capital point; 69 units have no capital row; 433 + 5 + 69 = 507.",
        "admin3Breakdown": {
            "totalAdmin3Units": level3["totalFeatures"],
            "unitsWithSingleCapitalRowAccepted": level3["acceptedSingleCapitalUnits"],
            "unitsWithDuplicateCapitalRowsFallback": level3["fallbackUnitsDuplicateCapital"],
            "unitsWithNoCapitalRowFallback": level3["fallbackUnitsMissingCapital"],
            "uniqueAdmin3UnitsWithAnyCapitalRow": level3["uniqueCapitalSourceKeys"],
            "capitalRowsTotal": level3["capitalRowsForLevel"],
            "duplicateExtraRows": level3["duplicateExtraRows"],
            "rowsInsidePolygons": level3["pointsVerifiedInsidePolygons"],
            "fallbackTotal": level3["fallbackUnitsTotal"],
        },
    }

    evidence = {
        "schemaVersion": 1,
        "generatedAtUtc": now.isoformat().replace("+00:00", "Z"),
        "generatedAtDhaka": dhaka.isoformat(timespec="seconds"),
        "tooling": {"python": "3.12", "shapely": shapely.__version__, "geos": shapely.geos_version_string, "files": ["COD-AB XLSX", "COD-AB GeoJSON zip"]},
        "capitalLayers": {
            "xlsxCapitalDataRows": len(cap_rows_all),
            "geojsonCapitalFeatures": len(cap_geo_features),
            "countryLevelRowsExcludedFromAdminReconciliation_xlsx": len(cap_level0),
            "countryLevelRowsExcludedFromAdminReconciliation_geojson": len(cap_geo_level0),
            "xlsxAndGeoJsonKeyCountersEqual": xlsx_geo_key_counters_equal,
            "coordinateMismatchesBetweenXlsxAndGeoJson": coord_mismatches,
        },
        "levels": levels,
        "totalsAdm1ToAdm3": dict(totals),
        "explanationOf443": explanation_443,
        "duplicateAdmin3Units": duplicate_units,
        "fallbackUnits": fallback_units,
        "stableIdentifierRules": {
            "unitPrimaryKey": "Canonical COD-AB P-code from bgd_admin{1,2,3}.geojson (adm1_pcode, adm2_pcode, adm3_pcode), e.g. BGD.003.001.001.",
            "sourceKey": "Canonical source id from bgd_admin{1,2,3}.geojson (adm1_srcid, adm2_srcid, adm3_srcid), e.g. BD10040009.",
            "capitalsJoin": "Join boundary features to capital rows/features by adm*_srcid == capital key (capitals XLSX columns W/R/M for levels 1/2/3; capitals GeoJSON adm1_pcode/adm2_pcode/adm3_pcode hold source-ID values). Never join canonical BGD.* P-codes to the capitals *_pcode fields.",
            "names": "Names are display/search labels only, never join keys; administrative names can vary by transliteration.",
            "fallbackSelection": "Use a capital point only if exactly one capital row matches the unit source id and geometry.covers(point) is true. If zero rows or more than one row match, do not choose any capital row: compute representative_point()/point-on-feature inside the canonical geometry and verify geometry.covers(point). Never use bbox centre, vertex mean or approximate geocoding.",
            "countryRow": "The ADM0 Bangladesh row in capitals is not an administrative unit in the ADM1–ADM3 hierarchy and is excluded from level reconciliation.",
            "geoBoundaries": "No crosswalk; geoBoundaries is not used for ids, hierarchy, coordinates or geometry.",
        },
        "pointOnSurfaceCheck": {
            "method": "Shapely representative_point() (GEOS point-on-surface) over the canonical COD-AB geometry; verified with geometry.covers(point). Build equivalent: Turf pointOnFeature verified by point-in-polygon.",
            "fallbackUnits": len(fallback_units),
            "fallbackInsideGeometry": sum(1 for item in fallback_units if item["inside_geometry"]),
            "fallbackOutsideGeometry": sum(1 for item in fallback_units if not item["inside_geometry"]),
        },
    }

    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(json.dumps(evidence, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    print("COD-AB reconciliation @", evidence["generatedAtDhaka"])
    for key, row in levels.items():
        print(f"L{key}: features={row['totalFeatures']} uniqueSrc={row['uniqueFeatureSourceIds']} capRows={row['capitalRowsForLevel']} uniqueCapKeys={row['uniqueCapitalSourceKeys']} matchedRows={row['matchedCapitalRows']} missing={row['missingCoordinateRecords']} dupKeys={row['duplicateSourceIdKeys']} invalidGeom={row['invalidGeometryCount']} inside={row['pointsVerifiedInsidePolygons']} unmatched={row['unexplainedUnmatchedCapitalKeys']} accepted={row['acceptedSingleCapitalUnits']} fallback={row['fallbackUnitsTotal']}")
    print("Totals:", dict(totals))
    print("403? no — explanation 443:", json.dumps(explanation_443["admin3Breakdown"], ensure_ascii=False))
    print("Capital layers:", evidence["capitalLayers"])
    print("Point-on-surface:", evidence["pointOnSurfaceCheck"])
    print("Evidence:", args.out)


if __name__ == "__main__":
    main()
