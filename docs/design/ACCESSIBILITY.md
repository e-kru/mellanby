# Barrierefreiheit

Ziel WCAG 2.2 AA, ergänzt um native Android/iOS-Bedienbarkeit. Die Designstudie prüft visuelle Hierarchie und wesentliche Kontrastpaarungen, **ist kein Konformitätsnachweis und kein Ersatz für native Nutzertests**.

## Abnahmekriterien für produktive Screens

- Interaktive Ziele mindestens 48 × 48 logische Einheiten, ausreichend Abstand; VoiceOver/TalkBack-Fokus logisch.
- Alle wesentlichen Informationen als Text: Wert, Einheit, Zeitstempel, Datenquelle. Keine Farbe allein für Bedeutung.
- Korrekte Rollen, Namen, Zustände, Hinweise und Fokusreihenfolge. Überschriften und Listen semantisch. Tastatur/Schaltersteuerung ermöglichen.
- Text muss bei größter nativer Schriftgröße lesbar bleiben; Reflow, Umbruch und Scrollen statt Abschneiden; keine erzwungene Verkleinerung der Systemschrift.
- Normaler Text mindestens 4,5:1, großer Text 3:1, wesentliche UI-Grenzen/Fokusanzeige mindestens 3:1. Kritische Fehler sichtbar und verständlich.
- Diagramme mit textueller Kurzbeschreibung und zugänglicher Originaldatenliste; Serien neben Farbe durch Beschriftung/Muster unterscheiden.
- Bewegungsreduktion respektieren, Animationen nicht für Bedienbarkeit voraussetzen.
- Bedienung einhändig, keine exklusiven Gesten; lokale Sperre und Freigabe verständlich.
- Kontrast und alle Fokus-/Fehler-/Deaktiviert-Zustände in Light und Dark Mode prüfen.

## Designstudie

Die Vergleichsseite hat native HTML-Buttons, einen keyboardbedienbaren Tablist-Controller (Tab und Pfeiltasten), sichtbaren Fokus, benannte Diagramme und einen Hell-/Dunkelumschalter. Die dargestellten In-App-Buttons sind bewusst statische Mockups, keine versteckten oder funktionslosen produktiven App-Aktionen. Bei schmalen Viewports lassen sich die Varianten horizontal vergleichen; Mockup-Inhalte scrollen bei knapper Höhe.

## Geplante manuelle Abnahme (offen)

| Test | Plattform |
|---|---|
| Kleines und großes Gerät, Portrait, Landscape | iOS, Android |
| VoiceOver / TalkBack einschließlich Eingabe, Diagramm, Navigation, Bericht | iOS, Android |
| Systemschrift normal und maximal, Bold Text | iOS, Android |
| Hell/Dunkel, hoher Kontrast, reduzierte Animationen | iOS, Android |
| Hardware-Tastatur / Schaltersteuerung | iOS, Android |
| Eingabe Dezimalkomma und -punkt, Fehlertext, Fokus | de/en, beide Plattformen |
| Nutzertest: 40+, ohne technische Unterstützung | Einwilligung, keine persönlichen Daten erfassen |

Quelle: [WCAG 2.2](https://www.w3.org/TR/WCAG22/), [Apple Accessibility](https://developer.apple.com/accessibility/), [Android Accessibility](https://developer.android.com/guide/topics/ui/accessibility). Referenzlinks, keine Zertifizierung.
