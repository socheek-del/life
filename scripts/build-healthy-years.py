"""Build src/data/healthyYears.json from WHO GHO healthy life expectancy (HALE).

HALE at birth (WHOSIS_000002) and at age 60 (WHOSIS_000007), per country and sex, as [atBirth, at60].
Usage: python3 -I scripts/build-healthy-years.py <hale0.json> <hale60.json>
Fetch inputs with:
  curl -s 'https://ghoapi.azureedge.net/api/WHOSIS_000002?$filter=TimeDim%20eq%202019' -o hale0.json
  curl -s 'https://ghoapi.azureedge.net/api/WHOSIS_000007?$filter=TimeDim%20eq%202019' -o hale60.json
"""
import json, sys

SEX = {"SEX_FMLE": "f", "SEX_MLE": "m", "SEX_BTSX": "x"}
out = {}
for i, path in enumerate(sys.argv[1:3]):
    for r in json.load(open(path))["value"]:
        if r["SpatialDimType"] not in ("COUNTRY", "GLOBAL") or r["NumericValue"] is None:
            continue
        code = "WLD" if r["SpatialDimType"] == "GLOBAL" else r["SpatialDim"]
        out.setdefault(code, {}).setdefault(SEX[r["Dim1"]], [None, None])[i] = round(r["NumericValue"], 1)

complete = {k: v for k, v in sorted(out.items()) if all(None not in v.get(s, [None]) for s in "fmx")}
json.dump({"source": "WHO Global Health Observatory, healthy life expectancy (HALE), 2019", "countries": complete},
          open("src/data/healthyYears.json", "w"), separators=(",", ":"))
print(f"{len(complete)} countries")
