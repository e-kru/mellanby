# Designsystem

Empfohlene Basis: Copenhagen Classic + Modern Copenhagen. Status: Designentwurf, nicht abschließend freigegeben.

## Grundtokens

Siehe COLORS.md für die Farbwerte und TYPOGRAPHY.md für die Skala. Richtwerte für native mobile Layouts:

| Token | logische Einheit |
|---|---:|
| space-1 | 4 |
| space-2 | 8 |
| space-3 | 12 |
| space-4 | 16 |
| space-5 | 20 |
| space-6 | 24 |
| space-8 | 32 |
| page-gutter | 20 |
| radius-small | 8 |
| radius-input | 12 |
| radius-card | 20–24 |
| radius-pill | 999 |
| minimum-target | 48 |
| icon-primary | 24 |

Dezente Rahmung statt hoher Schlagschatten. Elevation sparsam, nur für überlagernde Interaktionen. Keine Verläufe als Standard. Keine Karte ohne funktionalen Grund. Formelemente und Status nicht ausschließlich über Farbe kommunizieren.

## Komponenten

- **Primary Button:** Vollfläche Primary + onPrimary, mindestens 48 hoch, Beschriftung mit Verb. Radius 12–16. Fokus und Pressed sichtbar, Disabled explizit und nachvollziehbar.
- **Secondary Action:** Text plus optional Icon, klare Sprache; nicht nur winziges Icon.
- **Measurement Hero:** eine primäre Zahl mit Einheit, Datum/Zeitraum/Quelle und nächste Handlung; bei leerem Datenbestand klare Aufforderung statt synthetischer Startwerte.
- **Metric Tile:** Kategorie, Originalwert mit Einheit und Zeitraum; keine Bewertungen oder fiktiven Werte.
- **Numeric Input:** Dezimalkomma/-punkt akzeptieren; Eingabe und Anzeige getrennt; Einheiten sichtbar; keine Placeholder als einzige Feldbeschriftung; Fehler direkt am Feld.
- **Diary Row:** Zeit, Kategorie, tatsächlicher Wert/Mahlzeit; Bearbeiten/Löschen explizit erreichbar.
- **Navigation:** höchstens fünf Hauptbereiche, Icon immer mit Text (Heute, Tagebuch, Eintragen, Verlauf, Profil).
- **Empty State:** kurz und konkret, z. B. „Noch keine Messung“ + „Gewicht eintragen“. Ein abstraktes, nicht bedeutungstragendes Motiv optional.
- **Dark Mode:** Systemwahl respektieren, manuell überschreibbar; keine rein invertierten Fotos oder Linien.
- **Motion:** kurze Interaktionen etwa 120–180 ms, keine dauernden Bewegungen; reduzierte Bewegung im System respektieren.

## Diagramme

Achsen mit Einheiten und echten Kalenderdaten, Punkte mit Zeitstempel. Verbindung von Messpunkten ist nur visuelle Orientierung, keine behauptete Zwischenmessung, glatte Kurven nicht voreingestellt. Gewicht und Blutdruck bekommen getrennte Ansichten. Die zweite Blutdruckserie hat neben anderer Farbe auch ein gestricheltes Muster. Fehlende Werte nicht mit Null auffüllen; Zeitlücken sichtbar halten. Selbst gewähltes Ziel optional und gestrichelt, keine automatischen Zielwerte. Barrierefreie tabellarische Alternative mit Originalwerten. Kein Verhältnis zwischen Daten und Gesundheit interpolieren.

## Vorschau

Öffne `design/index.html` lokal im Browser. Drei vollständige Designrichtungen lassen sich für Übersicht, Gewicht, Ernährung, Blutdruck und Schnellerfassung vergleichen. Icons und Diagramme basieren auf eigenständigen Vektoren; alle Daten sind synthetisch. Die visuelle Studie ist bewusst offline, stellt keine produktionsfähigen Komponenten dar und speichert keine Eingaben. Die mobile App nutzt native Bedienelemente und muss gesondert getestet werden.
