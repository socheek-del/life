"""Build src/data/lifeTables.json from WHO GHO life tables (indicator LIFE_0000000035, ex).

Usage: python3 -I scripts/build-life-tables.py <ex.json> <countries.json>
Fetch inputs with:
  curl -s 'https://ghoapi.azureedge.net/api/LIFE_0000000035?$filter=TimeDim%20eq%202019' -o ex.json
  curl -s 'https://ghoapi.azureedge.net/api/DIMENSION/COUNTRY/DimensionValues' -o countries.json
"""
import json, sys

AGES = [0, 1, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80, 85]
GROUP = {
    "AGEGROUP_YEARS00-01": 0, "AGEGROUP_YEARS01-04": 1, "AGEGROUP_YEARS85PLUS": 85,
    **{f"AGEGROUP_YEARS{a:02d}-{a + 4:02d}": a for a in range(5, 85, 5)},
}
SEX = {"SEX_FMLE": "f", "SEX_MLE": "m", "SEX_BTSX": "x"}

rows = json.load(open(sys.argv[1]))["value"]
names = {c["Code"]: c["Title"] for c in json.load(open(sys.argv[2]))["value"]}
year = rows[0]["TimeDim"]
out = {}
for r in rows:
    if r["SpatialDimType"] not in ("COUNTRY", "GLOBAL") or r["NumericValue"] is None:
        continue
    code = "WLD" if r["SpatialDimType"] == "GLOBAL" else r["SpatialDim"]
    c = out.setdefault(code, {"name": "World average" if code == "WLD" else names.get(code, code)})
    c.setdefault(SEX[r["Dim1"]], [None] * len(AGES))[AGES.index(GROUP[r["Dim2"]])] = round(r["NumericValue"], 2)

complete = {k: v for k, v in out.items() if all(None not in v.get(s, [None]) for s in "fmx")}
countries = dict(sorted(complete.items(), key=lambda kv: (kv[0] != "WLD", kv[1]["name"])))
json.dump({"source": f"WHO Global Health Observatory life tables, {year}", "year": year, "ages": AGES, "countries": countries},
          open("src/data/lifeTables.json", "w"), separators=(",", ":"))
print(f"{len(countries)} countries, year {year}")
