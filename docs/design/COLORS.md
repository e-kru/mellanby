# Farbsystem

Sämtliche Farbwerte sind opaque sRGB-Werte; die Farbe einer Kategorie ist nie eine Diagnose. Vermeide Ampelinterpretationen und rote/Grün-Wertung von Körpergewicht oder Blutdruck.

## Light Mode – empfohlen

| Token | Hex | Rolle |
|---|---|---|
| background | #FAF9F6 | Warm White |
| secondarySurface | #F2EEE7 | Oat Milk |
| surface | #FFFFFF | Karten |
| primary | #4059AD | Copenhagen Blue – CTA, Links, Fokus |
| onPrimary | #FFFFFF | Text auf CTA |
| primaryPressed | #263980 | Gedrückt |
| text | #252728 | Charcoal |
| textMuted | #626766 | Zusatzinformationen |
| border | #DEDED7 | Dekorative Trennung, nicht alleinige Eingrenzung eines Eingabefelds |
| controlBorder | #777A76 | Interaktive Felder und Fokus-unabhängige Begrenzung |
| weight | #DAD7EF | Gewichtskategorie; Text Charcoal |
| nutrition | #F5E7A8 | Ernährung/Highlights; Text Charcoal |
| activity | #A9BCA5 | Bewegung; Text Charcoal #252728 |
| bloodPressure | #E6CFD0 | Dokumentation, keine Bewertung; Text Charcoal |
| hydration | #DDE7F5 | Flüssigkeit; Text Charcoal |
| coral | #E99781 | Kleinflächiger, nicht bedeutungstragender Akzent |
| forest | #345748 | Dunkler natürlicher Akzent |
| grid | #DEDED7 | Dezente Chartlinien |
| chartMain | #4059AD | Messlinie/Originalpunkte |
| chartSecondary | #345748 | Zweite Messlinie, zusätzlich gestrichelt |

## Dark Mode

| Token | Hex |
|---|---|
| background | #21252A |
| surface | #2C3037 |
| text | #F4F1EB |
| textMuted | #C0C3C7 |
| primary | #A7B9FF |
| onPrimary | #1D294F |
| primaryPressed | #C3D0FF |
| border | #454D55 |
| controlBorder | #9FA5AE |
| weight | #4B4766 |
| nutrition | #483B36 |
| activity | #354C43 |
| bloodPressure | #523F48 |
| hydration | #333F55 |
| chartMain | #C3D0FF |
| chartSecondary | #B5D9C6 |

## Kontrastprüfung

Nach WCAG-Relativluminanzformel berechnete Kernpaarungen (gerundet):

| Vordergrund/Hintergrund | Verhältnis |
|---|---:|
| Charcoal / Warm White | 14,25:1 |
| Weiß / Copenhagen Blue | 6,46:1 |
| Copenhagen Blue / Warm White | 6,14:1 |
| Copenhagen Blue / Butter Yellow | 5,19:1 |
| Charcoal / Butter Yellow | 12,06:1 |
| TextMuted / Warm White | 5,46:1 |
| Forest / E8E8D8 | 6,52:1 |
| Charcoal / Sage | 7,45:1 |
| Weiß / Forest | 8,07:1 |
| Dark Text / Dark Background | 13,67:1 |
| Dark Primary / Dark Background | 8,09:1 |
| Dark onPrimary / Dark Primary | 7,44:1 |
| Dark Muted / Dark Surface | 7,49:1 |

Diese Kernkombinationen bestehen die normale Textkontrastanforderung von 4,5:1. Farben auf anderen Akzentflächen, Interaktionsgrenzen, Linien und alle dynamischen Farbzustände zusätzlich überprüfen. Farbwerte in Vorlagen sind noch keine vollständige WCAG-Konformitätsprüfung der App.
