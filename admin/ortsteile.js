// Ortsteil -> Bezirk mapping. Entries with a numeric `id` were verified against
// inberlinwohnen.de listing data (site district id); others come from the official
// Berlin Ortsteil list (2001 reform). Filtering matches by `name`.
const ORTSTEILE = [
 {
  "id": 106,
  "name": "Gesundbrunnen",
  "bezirk_id": 1,
  "bezirk": "Mitte"
 },
 {
  "id": null,
  "name": "Hansaviertel",
  "bezirk_id": 1,
  "bezirk": "Mitte"
 },
 {
  "id": 101,
  "name": "Mitte",
  "bezirk_id": 1,
  "bezirk": "Mitte"
 },
 {
  "id": 102,
  "name": "Moabit",
  "bezirk_id": 1,
  "bezirk": "Mitte"
 },
 {
  "id": null,
  "name": "Tiergarten",
  "bezirk_id": 1,
  "bezirk": "Mitte"
 },
 {
  "id": 105,
  "name": "Wedding",
  "bezirk_id": 1,
  "bezirk": "Mitte"
 },
 {
  "id": 201,
  "name": "Friedrichshain",
  "bezirk_id": 2,
  "bezirk": "Friedrichshain-Kreuzberg"
 },
 {
  "id": null,
  "name": "Kreuzberg",
  "bezirk_id": 2,
  "bezirk": "Friedrichshain-Kreuzberg"
 },
 {
  "id": 309,
  "name": "Buch",
  "bezirk_id": 3,
  "bezirk": "Pankow"
 },
 {
  "id": null,
  "name": "Buchholz",
  "bezirk_id": 3,
  "bezirk": "Pankow"
 },
 {
  "id": null,
  "name": "Französisch Buchholz",
  "bezirk_id": 3,
  "bezirk": "Pankow"
 },
 {
  "id": null,
  "name": "Heinersdorf",
  "bezirk_id": 3,
  "bezirk": "Pankow"
 },
 {
  "id": null,
  "name": "Karow",
  "bezirk_id": 3,
  "bezirk": "Pankow"
 },
 {
  "id": null,
  "name": "Niederschönhausen",
  "bezirk_id": 3,
  "bezirk": "Pankow"
 },
 {
  "id": null,
  "name": "Pankow",
  "bezirk_id": 3,
  "bezirk": "Pankow"
 },
 {
  "id": 301,
  "name": "Prenzlauer Berg",
  "bezirk_id": 3,
  "bezirk": "Pankow"
 },
 {
  "id": null,
  "name": "Rosenthal",
  "bezirk_id": 3,
  "bezirk": "Pankow"
 },
 {
  "id": null,
  "name": "Stadtrandsiedlung Malchow",
  "bezirk_id": 3,
  "bezirk": "Pankow"
 },
 {
  "id": null,
  "name": "Weißensee",
  "bezirk_id": 3,
  "bezirk": "Pankow"
 },
 {
  "id": null,
  "name": "Wilhelmsruh",
  "bezirk_id": 3,
  "bezirk": "Pankow"
 },
 {
  "id": null,
  "name": "Charlottenburg",
  "bezirk_id": 4,
  "bezirk": "Charlottenburg-Wilmersdorf"
 },
 {
  "id": null,
  "name": "Charlottenburg-Nord",
  "bezirk_id": 4,
  "bezirk": "Charlottenburg-Wilmersdorf"
 },
 {
  "id": null,
  "name": "Grunewald",
  "bezirk_id": 4,
  "bezirk": "Charlottenburg-Wilmersdorf"
 },
 {
  "id": 407,
  "name": "Halensee",
  "bezirk_id": 4,
  "bezirk": "Charlottenburg-Wilmersdorf"
 },
 {
  "id": 403,
  "name": "Schmargendorf",
  "bezirk_id": 4,
  "bezirk": "Charlottenburg-Wilmersdorf"
 },
 {
  "id": null,
  "name": "Siemensstadt",
  "bezirk_id": 4,
  "bezirk": "Charlottenburg-Wilmersdorf"
 },
 {
  "id": null,
  "name": "Westend",
  "bezirk_id": 4,
  "bezirk": "Charlottenburg-Wilmersdorf"
 },
 {
  "id": null,
  "name": "Wilmersdorf",
  "bezirk_id": 4,
  "bezirk": "Charlottenburg-Wilmersdorf"
 },
 {
  "id": 508,
  "name": "Falkenhagener Feld",
  "bezirk_id": 5,
  "bezirk": "Spandau"
 },
 {
  "id": null,
  "name": "Gatow",
  "bezirk_id": 5,
  "bezirk": "Spandau"
 },
 {
  "id": 507,
  "name": "Hakenfelde",
  "bezirk_id": 5,
  "bezirk": "Spandau"
 },
 {
  "id": 502,
  "name": "Haselhorst",
  "bezirk_id": 5,
  "bezirk": "Spandau"
 },
 {
  "id": 506,
  "name": "Kladow",
  "bezirk_id": 5,
  "bezirk": "Spandau"
 },
 {
  "id": null,
  "name": "Spandau",
  "bezirk_id": 5,
  "bezirk": "Spandau"
 },
 {
  "id": 504,
  "name": "Staaken",
  "bezirk_id": 5,
  "bezirk": "Spandau"
 },
 {
  "id": 509,
  "name": "Wilhelmstadt",
  "bezirk_id": 5,
  "bezirk": "Spandau"
 },
 {
  "id": null,
  "name": "Dahlem",
  "bezirk_id": 6,
  "bezirk": "Steglitz-Zehlendorf"
 },
 {
  "id": 603,
  "name": "Lankwitz",
  "bezirk_id": 6,
  "bezirk": "Steglitz-Zehlendorf"
 },
 {
  "id": 602,
  "name": "Lichterfelde",
  "bezirk_id": 6,
  "bezirk": "Steglitz-Zehlendorf"
 },
 {
  "id": null,
  "name": "Nikolassee",
  "bezirk_id": 6,
  "bezirk": "Steglitz-Zehlendorf"
 },
 {
  "id": 601,
  "name": "Steglitz",
  "bezirk_id": 6,
  "bezirk": "Steglitz-Zehlendorf"
 },
 {
  "id": null,
  "name": "Wannsee",
  "bezirk_id": 6,
  "bezirk": "Steglitz-Zehlendorf"
 },
 {
  "id": null,
  "name": "Zehlendorf",
  "bezirk_id": 6,
  "bezirk": "Steglitz-Zehlendorf"
 },
 {
  "id": null,
  "name": "Friedenau",
  "bezirk_id": 7,
  "bezirk": "Tempelhof-Schöneberg"
 },
 {
  "id": null,
  "name": "Lichtenrade",
  "bezirk_id": 7,
  "bezirk": "Tempelhof-Schöneberg"
 },
 {
  "id": 704,
  "name": "Mariendorf",
  "bezirk_id": 7,
  "bezirk": "Tempelhof-Schöneberg"
 },
 {
  "id": 705,
  "name": "Marienfelde",
  "bezirk_id": 7,
  "bezirk": "Tempelhof-Schöneberg"
 },
 {
  "id": null,
  "name": "Schöneberg",
  "bezirk_id": 7,
  "bezirk": "Tempelhof-Schöneberg"
 },
 {
  "id": 703,
  "name": "Tempelhof",
  "bezirk_id": 7,
  "bezirk": "Tempelhof-Schöneberg"
 },
 {
  "id": null,
  "name": "Britz",
  "bezirk_id": 8,
  "bezirk": "Neukölln"
 },
 {
  "id": 803,
  "name": "Buckow",
  "bezirk_id": 8,
  "bezirk": "Neukölln"
 },
 {
  "id": 805,
  "name": "Gropiusstadt",
  "bezirk_id": 8,
  "bezirk": "Neukölln"
 },
 {
  "id": null,
  "name": "Neukölln",
  "bezirk_id": 8,
  "bezirk": "Neukölln"
 },
 {
  "id": null,
  "name": "Rudow",
  "bezirk_id": 8,
  "bezirk": "Neukölln"
 },
 {
  "id": 907,
  "name": "Adlershof",
  "bezirk_id": 9,
  "bezirk": "Treptow-Köpenick"
 },
 {
  "id": 901,
  "name": "Alt-Treptow",
  "bezirk_id": 9,
  "bezirk": "Treptow-Köpenick"
 },
 {
  "id": 906,
  "name": "Altglienicke",
  "bezirk_id": 9,
  "bezirk": "Treptow-Köpenick"
 },
 {
  "id": null,
  "name": "Baumschulenweg",
  "bezirk_id": 9,
  "bezirk": "Treptow-Köpenick"
 },
 {
  "id": 908,
  "name": "Bohnsdorf",
  "bezirk_id": 9,
  "bezirk": "Treptow-Köpenick"
 },
 {
  "id": 911,
  "name": "Friedrichshagen",
  "bezirk_id": 9,
  "bezirk": "Treptow-Köpenick"
 },
 {
  "id": 913,
  "name": "Grünau",
  "bezirk_id": 9,
  "bezirk": "Treptow-Köpenick"
 },
 {
  "id": 904,
  "name": "Johannisthal",
  "bezirk_id": 9,
  "bezirk": "Treptow-Köpenick"
 },
 {
  "id": 910,
  "name": "Köpenick",
  "bezirk_id": 9,
  "bezirk": "Treptow-Köpenick"
 },
 {
  "id": null,
  "name": "Müggelheim",
  "bezirk_id": 9,
  "bezirk": "Treptow-Köpenick"
 },
 {
  "id": 905,
  "name": "Niederschöneweide",
  "bezirk_id": 9,
  "bezirk": "Treptow-Köpenick"
 },
 {
  "id": 909,
  "name": "Oberschöneweide",
  "bezirk_id": 9,
  "bezirk": "Treptow-Köpenick"
 },
 {
  "id": 902,
  "name": "Plänterwald",
  "bezirk_id": 9,
  "bezirk": "Treptow-Köpenick"
 },
 {
  "id": 912,
  "name": "Rahnsdorf",
  "bezirk_id": 9,
  "bezirk": "Treptow-Köpenick"
 },
 {
  "id": null,
  "name": "Schöneweide",
  "bezirk_id": 9,
  "bezirk": "Treptow-Köpenick"
 },
 {
  "id": null,
  "name": "Treptow",
  "bezirk_id": 9,
  "bezirk": "Treptow-Köpenick"
 },
 {
  "id": null,
  "name": "Wuhlheide",
  "bezirk_id": 9,
  "bezirk": "Treptow-Köpenick"
 },
 {
  "id": 1002,
  "name": "Biesdorf",
  "bezirk_id": 10,
  "bezirk": "Marzahn-Hellersdorf"
 },
 {
  "id": 1005,
  "name": "Hellersdorf",
  "bezirk_id": 10,
  "bezirk": "Marzahn-Hellersdorf"
 },
 {
  "id": null,
  "name": "Kaulsdorf",
  "bezirk_id": 10,
  "bezirk": "Marzahn-Hellersdorf"
 },
 {
  "id": 1004,
  "name": "Mahlsdorf",
  "bezirk_id": 10,
  "bezirk": "Marzahn-Hellersdorf"
 },
 {
  "id": 1001,
  "name": "Marzahn",
  "bezirk_id": 10,
  "bezirk": "Marzahn-Hellersdorf"
 },
 {
  "id": 1110,
  "name": "Alt-Hohenschönhausen",
  "bezirk_id": 11,
  "bezirk": "Lichtenberg"
 },
 {
  "id": null,
  "name": "Falkenberg",
  "bezirk_id": 11,
  "bezirk": "Lichtenberg"
 },
 {
  "id": 1111,
  "name": "Fennpfuhl",
  "bezirk_id": 11,
  "bezirk": "Lichtenberg"
 },
 {
  "id": 1101,
  "name": "Friedrichsfelde",
  "bezirk_id": 11,
  "bezirk": "Lichtenberg"
 },
 {
  "id": 1102,
  "name": "Karlshorst",
  "bezirk_id": 11,
  "bezirk": "Lichtenberg"
 },
 {
  "id": 1103,
  "name": "Lichtenberg",
  "bezirk_id": 11,
  "bezirk": "Lichtenberg"
 },
 {
  "id": null,
  "name": "Malchow",
  "bezirk_id": 11,
  "bezirk": "Lichtenberg"
 },
 {
  "id": 1109,
  "name": "Neu-Hohenschönhausen",
  "bezirk_id": 11,
  "bezirk": "Lichtenberg"
 },
 {
  "id": null,
  "name": "Rummelsburg",
  "bezirk_id": 11,
  "bezirk": "Lichtenberg"
 },
 {
  "id": null,
  "name": "Wartenberg",
  "bezirk_id": 11,
  "bezirk": "Lichtenberg"
 },
 {
  "id": null,
  "name": "Blankenfelde",
  "bezirk_id": 12,
  "bezirk": "Reinickendorf"
 },
 {
  "id": null,
  "name": "Borsigwalde",
  "bezirk_id": 12,
  "bezirk": "Reinickendorf"
 },
 {
  "id": null,
  "name": "Frohnau",
  "bezirk_id": 12,
  "bezirk": "Reinickendorf"
 },
 {
  "id": null,
  "name": "Heiligensee",
  "bezirk_id": 12,
  "bezirk": "Reinickendorf"
 },
 {
  "id": null,
  "name": "Hermsdorf",
  "bezirk_id": 12,
  "bezirk": "Reinickendorf"
 },
 {
  "id": null,
  "name": "Konradshöhe",
  "bezirk_id": 12,
  "bezirk": "Reinickendorf"
 },
 {
  "id": null,
  "name": "Lübars",
  "bezirk_id": 12,
  "bezirk": "Reinickendorf"
 },
 {
  "id": 1210,
  "name": "Märkisches Viertel",
  "bezirk_id": 12,
  "bezirk": "Reinickendorf"
 },
 {
  "id": 1201,
  "name": "Reinickendorf",
  "bezirk_id": 12,
  "bezirk": "Reinickendorf"
 },
 {
  "id": null,
  "name": "Tegel",
  "bezirk_id": 12,
  "bezirk": "Reinickendorf"
 },
 {
  "id": null,
  "name": "Waidmannslust",
  "bezirk_id": 12,
  "bezirk": "Reinickendorf"
 },
 {
  "id": 1209,
  "name": "Wittenau",
  "bezirk_id": 12,
  "bezirk": "Reinickendorf"
 }
];
