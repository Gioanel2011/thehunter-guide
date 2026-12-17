Kartenbilder für den TheHunter Field Guide
==========================================

Die App bringt fertige Wiki-Karten als WebP mit:

  hirschfelden.webp   layton.webp        medved.webp
  vurhonga.webp       parque.webp        yukon.webp
  cuatro.webp         silverridge.webp   teawaroa.webp
  rancho.webp         mississippi.webp   revontuli.webp
  newengland.webp     emerald.webp       sundarpatan.webp
  salzwiesen.webp     askiy.webp

Eigene Karte verwenden:
  - Bild als <reservat-id>.jpg hier ablegen und in src/data/reserves.ts
    beim Reservat mapFile: "<reservat-id>.jpg" setzen, ODER
  - die passende .webp-Datei ersetzen (gleicher Dateiname).

Für torr, intisuyu und goodnight gibt es noch keine Wiki-Karte; dort wird
automatisch die generierte Platzhalterkarte angezeigt.

Nach Änderungen im Production-Build (`npm run build`) neu bauen.
