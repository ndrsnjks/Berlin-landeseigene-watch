import json

# Official Berlin Ortsteil -> Bezirk mapping (2001 reform, stable since).
# Site-verified entries (from harvested listing data) carry their site id.
OFFICIAL = {
    1: ("Mitte", ["Mitte", "Moabit", "Hansaviertel", "Tiergarten", "Wedding", "Gesundbrunnen"]),
    2: ("Friedrichshain-Kreuzberg", ["Friedrichshain", "Kreuzberg"]),
    3: ("Pankow", ["Pankow", "Prenzlauer Berg", "Weißensee", "Heinersdorf", "Wilhelmsruh",
                   "Niederschönhausen", "Buch", "Buchholz", "Französisch Buchholz", "Karow",
                   "Stadtrandsiedlung Malchow", "Rosenthal"]),
    4: ("Charlottenburg-Wilmersdorf", ["Charlottenburg", "Wilmersdorf", "Halensee", "Schmargendorf",
                                       "Grunewald", "Westend", "Charlottenburg-Nord", "Siemensstadt"]),
    5: ("Spandau", ["Spandau", "Haselhorst", "Staaken", "Gatow", "Kladow", "Hakenfelde",
                    "Falkenhagener Feld", "Wilhelmstadt"]),
    6: ("Steglitz-Zehlendorf", ["Steglitz", "Lichterfelde", "Zehlendorf", "Nikolassee", "Wannsee",
                                "Lankwitz", "Dahlem"]),
    7: ("Tempelhof-Schöneberg", ["Schöneberg", "Friedenau", "Tempelhof", "Mariendorf", "Marienfelde",
                                  "Lichtenrade"]),
    8: ("Neukölln", ["Neukölln", "Britz", "Buckow", "Rudow", "Gropiusstadt"]),
    9: ("Treptow-Köpenick", ["Köpenick", "Alt-Treptow", "Treptow", "Plänterwald", "Baumschulenweg",
                             "Johannisthal", "Niederschöneweide", "Oberschöneweide", "Altglienicke", "Rahnsdorf",
                             "Grünau", "Adlershof", "Bohnsdorf", "Friedrichshagen", "Schöneweide", "Müggelheim",
                             "Wuhlheide"]),
    10: ("Marzahn-Hellersdorf", ["Marzahn", "Hellersdorf", "Kaulsdorf", "Biesdorf", "Mahlsdorf"]),
    11: ("Lichtenberg", ["Friedrichsfelde", "Karlshorst", "Lichtenberg", "Rummelsburg", "Fennpfuhl",
                        "Alt-Hohenschönhausen", "Neu-Hohenschönhausen", "Malchow", "Wartenberg", "Falkenberg"]),
    12: ("Reinickendorf", ["Reinickendorf", "Tegel", "Wittenau", "Märkisches Viertel", "Borsigwalde",
                           "Heiligensee", "Frohnau", "Hermsdorf", "Waidmannslust", "Lübars",
                           "Blankenfelde", "Konradshöhe"]),
}

# Site-verified harvest: ortsteil id -> (name, bezirk_id, bezirk_name) from real listings
site = {e["id"]: e for e in json.load(open("district_map.json"))}

# validate: every site-observed Ortsteil must match the official name->bezirk assignment
official_lookup = {}
for bid, (bname, names) in OFFICIAL.items():
    for n in names:
        official_lookup[n] = (bid, bname)

errors = []
for sid, e in site.items():
    key = (e["bezirk_id"], e["bezirk"])
    if e["name"] not in official_lookup:
        errors.append(f"site name {e['name']!r} not in official list")
    elif official_lookup[e["name"]] != key:
        errors.append(f"bezirk mismatch for {e['name']!r}: site={key}, official={official_lookup[e['name']]}")
print("validation errors:", errors if errors else "none")

# emit admin/ortsteile.js: site id where observed, else null (matching is by name)
entries = []
for bid, (bname, names) in sorted(OFFICIAL.items()):
    for n in sorted(names):
        sid = next((k for k, e in site.items() if e["name"] == n and e["bezirk_id"] == bid), None)
        entries.append({"id": sid, "name": n, "bezirk_id": bid, "bezirk": bname})

print("total ortsteile:", len(entries), "| with site id:", sum(1 for e in entries if e["id"]))
js = "// Ortsteil -> Bezirk mapping. Entries with a numeric `id` were verified against\n" \
     "// inberlinwohnen.de listing data (site district id); others come from the official\n" \
     "// Berlin Ortsteil list (2001 reform). Filtering matches by `name`.\n" \
     "const ORTSTEILE = " + json.dumps(entries, ensure_ascii=False, indent=1) + ";\n"
open("admin/ortsteile.js", "w", encoding="utf-8").write(js)
print("wrote admin/ortsteile.js")
