export interface Weapon {
  id: string;
  name: string;
  type: "Büchse" | "Flinte" | "Bogen" | "Armbrust" | "Luftgewehr" | "Pistole";
  minClass: number;
  maxClass: number;
  ammo: string;
  note: string;
  dlc?: string;
}

export interface ClassGuide {
  cls: number;
  title: string;
  ammo: string;
  targets: string;
  tactic: string;
}

/** Munitionsklassen 1–9: Was du damit ethisch jagen darfst. */
export const CLASS_GUIDES: ClassGuide[] = [
  {
    cls: 1,
    title: "Kleinstwild & Wasservögel",
    ammo: ".22LR · Schrot (Birdshot)",
    targets: "Enten, Gänse, Fasane, Wachteln, Hasen, Kaninchen",
    tactic: "Lockrufe und Decoys statt weiter Schüsse. Schrot nur auf kurze Distanz, .22LR sauber auf Kopf/Kessel.",
  },
  {
    cls: 2,
    title: "Raubzeug & kleines Haarwild",
    ammo: ".22 Hornet · .223 Rem · Schrot (Buckshot)",
    targets: "Füchse, Kojoten, Waschbären, Marderhunde, Luchse",
    tactic: "Ansitz an Wechseln. Der Fuchs ist hellwach – Wind beachten und nicht in die Sonne ansprechen.",
  },
  {
    cls: 3,
    title: "Leichtes Schalenwild",
    ammo: ".223 Rem · .22-250 · .243 Win",
    targets: "Rehwild, Moschustiere, Steinböcke (leichte Arten), Kängurus",
    tactic: "Präzision vor Reserve. Auf 150 m+ Wind und Geschossfall berücksichtigen.",
  },
  {
    cls: 4,
    title: "Mittleres Schalenwild",
    ammo: ".243 Win · .270 Win · 6.5 Creedmoor",
    targets: "Weißwedel-, Schwarzschwanz-, Axishirsch, Gämse, Tahr",
    tactic: "Die Allrounder-Klasse. Breite Auswahl an Büchsen mit großer Reichweite und flacher Flugbahn.",
  },
  {
    cls: 5,
    title: "Schweres Schalenwild",
    ammo: ".30-30 · 7.62×39 · .44 Mag",
    targets: "Wildschwein, Mufflon, Dickhornschaf, Puma, Wasserschwein",
    tactic: "Kurze bis mittlere Distanz. Achte auf Kugelfang in unübersichtlichem Gelände.",
  },
  {
    cls: 6,
    title: "Standard-Jagdkaliber",
    ammo: ".308 Win · .30-06 · 8×57",
    targets: "Rotwild, Sikahirsch, Sambar, Elch (leicht), Alligator",
    tactic: "Der Klassiker für fast alles in Europa und Nordamerika. Ein Schuss ins Leben beendet die Jagd sauber.",
  },
  {
    cls: 7,
    title: "Schwere Jagdkaliber",
    ammo: "7mm Rem Mag · .300 Win Mag · .338 Mag",
    targets: "Elch, Braunbär, Wapiti, Wolf, Wasserbüffel (leicht)",
    tactic: "Weite Distanzen und starke Decke. Auf 300 m+ immer Entfernung messen.",
  },
  {
    cls: 8,
    title: "Magnum & Großwild",
    ammo: ".338 Mag · .375 H&H · .45-70",
    targets: "Grizzly, Großelch, Bison, Krokodil, Kaiman",
    tactic: "Nur mit klarem Kugelfang. Diese Klasse verzeiht keine schlechten Treffer.",
  },
  {
    cls: 9,
    title: "Afrikanisches Großwild",
    ammo: ".416 Rigby · .470 Nitro Express · .460 Weatherby",
    targets: "Kapbüffel, Löwe, Wisent, Wildyak, Bengal-Tiger, Banteng",
    tactic: "Zwei Schüsse, ruhiger Stand, Fluchtweg frei. Immer mit schwerem Begleitkaliber oder Repetierer.",
  },
];

export const WEAPONS: Weapon[] = [
  {
    id: "virant-22lr",
    name: "Virant .22LR",
    type: "Büchse",
    minClass: 1,
    maxClass: 1,
    ammo: ".22LR",
    note: "Leise und präzise für Kleinstwild. Ideal für Niederwild-Ansitze.",
  },
  {
    id: "kullman-22h",
    name: "Kullman .22H",
    type: "Büchse",
    minClass: 1,
    maxClass: 2,
    ammo: ".22 Hornet",
    note: "Die Stufe darüber: Fuchs und Waschbär auf mittlere Distanz.",
  },
  {
    id: "ranger-243",
    name: "Ranger .243",
    type: "Büchse",
    minClass: 2,
    maxClass: 6,
    ammo: ".243 Win",
    note: "Basis-Allrounder. Deckt von Rehwild bis Rotwild fast alles ab.",
  },
  {
    id: "docent-223",
    name: ".223 Docent",
    type: "Büchse",
    minClass: 2,
    maxClass: 4,
    ammo: ".223 Rem",
    note: "Flache Flugbahn, wenig Rückstoß – gut für Raubzeug und leichtes Schalenwild.",
  },
  {
    id: "zagan-22-250",
    name: "Zagan Varminter .22-250",
    type: "Büchse",
    minClass: 2,
    maxClass: 4,
    ammo: ".22-250 Rem",
    note: "Präzises Varmint-Gewehr für weite Schüsse auf Fuchs und Kojote.",
  },
  {
    id: "solokhin",
    name: "Solokhin MN1890",
    type: "Büchse",
    minClass: 3,
    maxClass: 7,
    ammo: "7.62×54R",
    note: "Robuster Alleskönner mit viel Wumms – klassisch für Taiga und Wald.",
  },
  {
    id: "huntsman-270",
    name: ".270 Huntsman",
    type: "Büchse",
    minClass: 4,
    maxClass: 8,
    ammo: ".270 Win",
    note: "Weit und flach. Eine der besten Allrounder für offene Reviere.",
  },
  {
    id: "eckers-30-06",
    name: "Eckers .30-06",
    type: "Büchse",
    minClass: 4,
    maxClass: 8,
    ammo: ".30-06 Springfield",
    note: "Der Standard für schweres Wild. Funktioniert auf Elch und Bär.",
  },
  {
    id: "zarza-308",
    name: "ZARZA-10 .308",
    type: "Büchse",
    minClass: 4,
    maxClass: 8,
    ammo: ".308 Win",
    note: "Kurze, führige Waffe für dichten Wald – sehr ausgewogen.",
  },
  {
    id: "regent-7mm",
    name: "7mm Regent Magnum",
    type: "Büchse",
    minClass: 4,
    maxClass: 9,
    ammo: "7mm Rem Mag",
    note: "Große Reichweite mit Reserven für starkes Wild.",
  },
  {
    id: "canning-300",
    name: ".300 Canning Magnum",
    type: "Büchse",
    minClass: 7,
    maxClass: 9,
    ammo: ".300 Win Mag",
    note: "Eine der vielseitigsten Magnums – von Rotwild bis Bison.",
  },
  {
    id: "tsurugi-338",
    name: "Tsurugi LRR .338",
    type: "Büchse",
    minClass: 7,
    maxClass: 9,
    ammo: ".338 Mag",
    note: "Long-Range-Spezialist mit 5-Schuss-Magazin – präzise auf weite Distanz.",
  },
  {
    id: "rangemaster-338",
    name: "Rangemaster 338",
    type: "Büchse",
    minClass: 7,
    maxClass: 9,
    ammo: ".338 Mag",
    note: "Schwere Magnum für Bison, Elch und Braunbär – ein Schuss, viel Rückstoß.",
  },
  {
    id: "king-470db",
    name: "King 470DB",
    type: "Büchse",
    minClass: 9,
    maxClass: 9,
    ammo: ".470 NE",
    note: "Doppelbüchse für Kapbüffel und Löwe. Zwei Schüsse, keine Kompromisse.",
  },
  {
    id: "coachmate-4570",
    name: "Coachmate Lever .45-70",
    type: "Büchse",
    minClass: 4,
    maxClass: 9,
    ammo: ".45-70 Gov",
    note: "Unterhebel-Repetierer mit enormer Stoppwirkung auf kurze Distanz.",
  },
  {
    id: "gopi-10g",
    name: "Gopi 10G Grand",
    type: "Flinte",
    minClass: 1,
    maxClass: 9,
    ammo: "10 GA (Birdshot / Buckshot / Slug)",
    note: "10er Over-Under für Wasserwild – mit Slugs auch für schweres Wild.",
  },
  {
    id: "cacciatore-12g",
    name: "Cacciatore 12G",
    type: "Flinte",
    minClass: 1,
    maxClass: 8,
    ammo: "12 GA (Birdshot / Buckshot / Slug)",
    note: "Klassische 12er für Niederwild – mit Buckshot oder Slug auch für Raubzeug und Schalenwild.",
  },
  {
    id: "vasquez-cyclone",
    name: "Vasquez Cyclone .45",
    type: "Luftgewehr",
    minClass: 2,
    maxClass: 4,
    ammo: ".45 Luftdruck",
    note: "Flüsterleise. Perfekt, um Niederwild nicht zu vergrämen.",
  },
  {
    id: "hawk-edge-cb70",
    name: "Hawk Edge CB-70",
    type: "Bogen",
    minClass: 1,
    maxClass: 9,
    ammo: "Pfeile (300 / 420 / 600 gr)",
    note: "Stärkster Compoundbogen – mit schweren Pfeilen bis Klasse 9.",
  },
  {
    id: "crosspoint-cb165",
    name: "Crosspoint CB-165",
    type: "Armbrust",
    minClass: 1,
    maxClass: 9,
    ammo: "Bolzen (300 / 420 / 600 gr)",
    note: "Präzise Armbrust mit 5-Schuss-Magazin – mit 600-gr-Bolzen bis Klasse 9.",
  },
];

export const CLASS_BY_NUMBER: Record<number, ClassGuide> = Object.fromEntries(
  CLASS_GUIDES.map((c) => [c.cls, c])
);
