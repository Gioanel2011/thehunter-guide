/**
 * Tastenbelegung (PC-Standard) für theHunter: Call of the Wild sowie die
 * Tastenkürzel dieser App. Tasten im Spiel können unter Einstellungen →
 * Tastenbelegung frei geändert werden.
 */

export type ControlGroupIcon = "movement" | "combat" | "tools" | "devices" | "app";

export interface ControlItem {
  /**
   * Tastenkombinationen: jede innere Liste ist eine Kombination.
   * Beispiele: [["Strg", "K"], ["/"]] oder [["W"], ["A"], ["S"], ["D"]]
   */
  combos: string[][];
  label: string;
  note?: string;
}

export interface ControlGroup {
  id: string;
  title: string;
  icon: ControlGroupIcon;
  description?: string;
  items: ControlItem[];
}

export const GAME_CONTROLS: ControlGroup[] = [
  {
    id: "movement",
    title: "Bewegung & Tarnung",
    icon: "movement",
    description: "Lautlos pirschen, laufen und Spuren lesen",
    items: [
      {
        combos: [["W"], ["A"], ["S"], ["D"]],
        label: "Bewegen",
        note: "vorwärts, rückwärts und seitwärts",
      },
      {
        combos: [["Shift"]],
        label: "Schneller laufen",
        note: "halten – macht dich lauter und sichtbarer; funktioniert auch geduckt und liegend",
      },
      {
        combos: [["Strg"]],
        label: "Ducken",
        note: "umschalten; aus dem Ducken erneut drücken, um dich hinzulegen",
      },
      {
        combos: [["Z"]],
        label: "Hinlegen",
        note: "aus dem Liegen mit Leertaste aufstehen oder mit Strg ins Ducken wechseln",
      },
      {
        combos: [["Leertaste"]],
        label: "Springen / Aufstehen",
        note: "im Stand springen, aus dem Liegen aufstehen",
      },
      {
        combos: [["G"]],
        label: "Auto-Bewegen",
        note: "seitlich lenkbar; Vorwärts oder Rückwärts beendet den Modus",
      },
      {
        combos: [["E"]],
        label: "Interagieren & Untersuchen",
        note: "Spuren, Blut und Rufe untersuchen, Gegenstände benutzen; mit Fernglas: Tier markieren",
      },
    ],
  },
  {
    id: "combat",
    title: "Zielen & Schießen",
    icon: "combat",
    description: "Ruhig anlegen und den ersten Schuss setzen",
    items: [
      {
        combos: [["Rechte Maustaste"]],
        label: "Zielen",
        note: "gedrückt halten, um die Waffe zu heben",
      },
      {
        combos: [["Linke Maustaste"]],
        label: "Schießen / Benutzen",
        note: "Schuss auslösen oder das ausgerüstete Item verwenden",
      },
      {
        combos: [["Shift"]],
        label: "Atem anhalten",
        note: "beim Zielen halten – stabilisiert das Visier, solange der Puls ruhig ist",
      },
      {
        combos: [["Mittlere Maustaste"]],
        label: "Zielfernrohr umschalten",
        note: "wechselt zwischen Zielfernrohr und Kimme",
      },
      {
        combos: [["Mausrad"]],
        label: "Zoom verstellen",
        note: "Sicht durch Zielfernrohr oder Fernglas vergrößern bzw. verkleinern",
      },
      {
        combos: [["R"]],
        label: "Nachladen",
      },
    ],
  },
  {
    id: "tools",
    title: "Werkzeuge & Ausrüstung",
    icon: "tools",
    description: "Schnellzugriff auf Waffen, Lockrufe und Extras",
    items: [
      {
        combos: [["1–0"]],
        label: "Schnellzugriff",
        note: "Waffen, Lockrufe, Fernglas, Köder und Werkzeuge über die Tasten 1 bis 0",
      },
      {
        combos: [["F"]],
        label: "Fähigkeit einsetzen",
        note: "aktive Skills und Perks müssen vorher im Fähigkeiten-Menü ausgerüstet werden",
      },
      {
        combos: [["L"]],
        label: "Stirnlampe",
        note: "ein- und ausschalten; beeinflusst die Sichtbarkeit nicht, hilft nachts aber beim Erkennen von Spuren",
      },
      {
        combos: [["H"]],
        label: "Waffe wegstecken / ziehen",
        note: "holt auch eine unsichtbar gewordene Waffe zurück",
      },
      {
        combos: [["P"]],
        label: "Kamera",
        note: "wechselt in den Fotomodus",
      },
    ],
  },
  {
    id: "devices",
    title: "Geräte & Menü",
    icon: "devices",
    description: "HunterMate, Karte und Pause",
    items: [
      {
        combos: [["Tab"]],
        label: "HunterMate",
        note: "Tracking-Gerät ein- und ausblenden",
      },
      {
        combos: [["M"]],
        label: "Karte",
        note: "Karte mit Bedürfniszonen, Markierungen und Schnellreise öffnen",
      },
      {
        combos: [["Esc"]],
        label: "Pause / Menü",
        note: "Spiel pausieren sowie Einstellungen, Inventar und Fähigkeiten öffnen",
      },
    ],
  },
];

export const APP_CONTROLS: ControlGroup[] = [
  {
    id: "app",
    title: "Diese App",
    icon: "app",
    description: "Globale Suche, Dialoge und Tastatur-Fokus",
    items: [
      {
        combos: [["Strg", "K"]],
        label: "Globale Suche öffnen",
        note: "funktioniert auf jeder Seite – auch während du in ein Eingabefeld tippst; am Mac mit ⌘ + K",
      },
      {
        combos: [["/"]],
        label: "Globale Suche öffnen",
        note: "Schnellzugriff außerhalb von Eingabefeldern",
      },
      {
        combos: [["↑"], ["↓"]],
        label: "Treffer auswählen",
        note: "in der geöffneten Suche zwischen den Ergebnissen wechseln",
      },
      {
        combos: [["Enter"]],
        label: "Treffer öffnen",
        note: "in der Suche den markierten Treffer öffnen",
      },
      {
        combos: [["Esc"]],
        label: "Schließen",
        note: "Suche, Tier-Details oder auf dem Handy das Navigationsmenü schließen",
      },
      {
        combos: [["Tab"]],
        label: "Fokus bewegen",
        note: "springt zwischen Buttons, Filtern und Karten; eine fokussierte Tierkarte öffnet sich mit Enter oder Leertaste",
      },
    ],
  },
];

export const GAME_CONTROL_COUNT = GAME_CONTROLS.reduce((n, g) => n + g.items.length, 0);
export const APP_CONTROL_COUNT = APP_CONTROLS.reduce((n, g) => n + g.items.length, 0);
