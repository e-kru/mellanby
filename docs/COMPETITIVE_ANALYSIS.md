# Wettbewerbsanalyse – mellanby

**Recherche:** 21.12.2026 · Öffentliche Produkt- und Supportdokumentation. Keine installierten Konkurrenz-Apps oder Nutzerstudien. Die Matrix erfasst dokumentierte Funktionen und leitet eigene Produktentscheidungen ab; sie bewertet weder klinische Wirksamkeit noch behauptet sie eine vollständige Datenschutz- oder Barrierefreiheitsprüfung der Anbieter.

## Produktvergleich

| Produkt | Dokumentierte Ansätze | Was daraus für mellanby folgt |
|---|---|---|
| [Oviva Direkt Bluthochdruck](https://oviva.com/de/de/direkt-bluthochdruck/) | Blutdruck- und Gewichtsprotokoll, persönliche Ziele, Lerninhalte, Chat, Mahlzeitenanalyse | Kombinierte Dokumentation, schnelle Messwerteingabe und sanfte Alltagsziele. Kein Chat mit vorgetäuschtem Fachpersonal, keine Behandlung oder Blutdruckinterpretation. |
| [Oviva Direkt für Adipositas](https://oviva.com/de/de/benutzerhandbuch/) · [Fachkreise/Studiendaten](https://oviva.com/de/de/fachkreise/studiendaten/) | Fototagebuch, Protokolle für Bewegung und Getränke, Gewicht, digitale Begleitung | Fototagebuch ohne Pflicht zur Energiezählung; Mahlzeit mit wenigen Eingaben erfassen. Behandlung, Beratung und geschützte Inhalte werden nicht übernommen. |
| [Apple Health](https://support.apple.com/en-gb/104997) · [Datenfreigabe](https://support.apple.com/en-tm/guide/iphone/iph5ede58c3d/ios) | Zusammenfassung, auswählbare Kategorien, historische Highlights und Trends, Datenfreigabe | Personalisierbare modulare Startseite, klar beschriftete Daten, bewusste Freigabe. Eigene Farbwelt, Navigation und Typografie statt Interface-Kopie. |
| [Withings](https://support.withings.com/hc/de/articles/33789946387217-Withings-App-Datenweitergabe-an-medizinisches-Fachpersonal) | Geräte-Ökosystem; Gesundheitsbericht über gewählten Zeitraum als PDF oder Link | Lokaler PDF-Bericht ohne automatischen Upload; Zeitraum und Kategorien wählen, Vorschau, ausdrückliche Freigabe. |
| [Yazio](https://www.yazio.com/de/ernaehrungstagebuch) | Ernährungstagebuch mit Suche und Barcode, Nährwertübersicht und Gewohnheiten | Lokale Suche zuerst, manuelle Alternative, Einheiten/Portionsgrößen verständlich; keine vorgeschriebenen Kalorienziele und keine Premium-Hürden. |
| [MyFitnessPal](https://support.myfitnesspal.com/hc/en-us/articles/360032624771-How-to-use-the-Barcode-Scanner) | Schnellerfassung aus Tagesübersicht/Mahlzeit, Barcode-Eingabe (laut Support Premium) | Erfassen aus Startseite und Tagebuch; kostenloser Barcode als spätere freiwillige Funktion. |
| [Oura](https://support.ouraring.com/hc/en-us/articles/360055983614-Using-Trends) | Verständliche Datenhierarchie, aktueller Wert bei Verlauf, mehrere Zeitfenster; Funktionen teilweise mit Mitgliedschaft | Eine zentrale Zahl pro Modul, Zeitraumauswahl und zugängliche Tabellenansicht; kein abgeleiteter allgemeiner Gesundheitsscore. |
| [Samsung Health](https://www.samsung.com/us/support/answer/ANS10001351/) | Anordenbare Favoriten, Aktivität, Gewicht, Ernährung, Medikamente und Messwerte | Die nutzerrelevanten Module priorisieren; weitere Datenkategorien optional. Keine Gerätepflicht und keine Bewertung von Medikamenteninteraktionen. |
| [OpenNutriTracker](https://github.com/simonoppowa/OpenNutriTracker/wiki) · [Datenflüsse laut README](https://github.com/simonoppowa/OpenNutriTracker/blob/main/README.md) | Kostenloses quelloffenes Protokoll; laut Maintainer lokal verschlüsselte Speicherung; Suchanfragen, Produktabbildungen/Barcodes können externe Dienste involvieren | Datenflüsse explizit dokumentieren. Lokale Datenbank, kein externer Bildabruf bei Anzeige des Tagebuchs, keine unfreiwillige Offenlegung. GPL-Code nicht kopieren. |
| [openScale](https://github.com/oliexdev/openScale) · [Geräteübersicht](https://github.com/oliexdev/openScale/wiki/Supported-scales-in-openScale) | Gewicht/Körperdaten einer Vielzahl unterstützter Waagen; Open Source | Kompatibilitäts- und Importreferenz für echte Geräte, keine Pflicht, neue Hardware zu kaufen. GPL-Code nicht kopieren. |
| [Waistline](https://github.com/davidhealey/waistline) | Lokales Tagebuch, eigene Produkte, Barcode oder manuelle Eingabe, Import und Export | Eigene Lebensmittel und wiederverwendbare Mahlzeiten priorisieren. Export und verständliche Datenhoheit früh planen. |
| [Blood Pressure Monitor](https://github.com/derdilla/blood-pressure-monitor-fl) | Schnelle manuelle Eingabe, Bluetooth und konfigurierbare Exporte | Zwei bis drei Eingaben bis zur Speicherung; mehrere Messungen pro Tag, Originalwerte, keine medizinische Klassifikation. |

## Differenzierung

mellanby ist zunächst ein persönliches, kostenloses Alltagstagebuch – **kein** Ersatz für eine verschriebene DiGA, medizinisches Coaching oder ein Messgerät. Das Ziel ist bewusst niedrige Nutzungshürde: kein Account, keine Werbung, keine verpflichtenden Cloud-Funktionen; Nutzer entscheiden, was gespeichert und geteilt wird. Eine lokale Verschlüsselung ist ein Release-Kriterium und muss im konkreten nativen Build verifiziert sein.

### Konkrete Akzeptanzkriterien

- **Gewicht:** Eintrag mit deutschem Dezimalkomma; Ziel optional, Messpunkte und Trend getrennt, kein moralisches Urteil.
- **Blutdruck:** beschriftete Eingabe Systole/Diastole/Puls, mehrere Zeitstempel, vollständige Originaldaten; keine Diagnose, Risikostufe oder Dosisempfehlung.
- **Ernährung:** Foto-/Textmodus ohne Kalorienzählen möglich, Portion und Wiederholung; Nährwerte optional mit Quellenkennung, kein scheinpräziser automatischer Fotokalorienwert.
- **Gewohnheiten:** selbst gewählte Ziele und lokal verwaltete Erinnerungen; keine Schuldzuweisungen, keine coercive Gamification.
- **Arztbesuch:** bewusst ausgelöste lokale Vorschau/Export mit frei gewähltem Zeitraum, optionalen Identifikationsdaten. Kein Praxisaccount.
- **Barrierefreiheit:** Touchziele mindestens 48 logische Einheiten, skalierbare Schrift, Screenreader-Reihenfolge, verständliche Label neben Icons, kontrastreiche Normal- und Dunkelansicht.
- **Design:** die skandinavische Identität entsteht aus eigener Komposition und eigenen Assets. Konkurrenz-Screenshots, Brand-Assets, Texte und proprietäre Lernmodule gehören nicht in dieses Repo.

### Vor öffentlicher Testphase noch erheben

Auf realen kleinen/großen iOS-/Android-Geräten: VoiceOver/TalkBack, Schriftgrößen bis maximal systemseitig eingestellter Größe, Fehlereingaben und Unterbrechungen, Geschwindigkeit der Erfassung im Vergleich zu Papier, Lücken in Diagrammen, Verständnis der Datenfreigabe. Die obige Desktop-Recherche ersetzt diese Tests nicht.
