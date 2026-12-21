# Kostenloses Praxispaket – Entwurf

**Stand 21.12.2026:** Diese Quellen sind Gestaltungs- und Informationsentwürfe, keine Freigabe zur Verteilung an Patientinnen und Patienten. Keine öffentliche App-Version, keine DiGA-Listung und keine Medizinprodukt-Zertifizierung werden beansprucht.

| Dokument | Format / Zweck |
| --- | --- |
| [Praxisinformation (HTML)](praxis-info.html) · [PDF](praxis-info.pdf) | A4, eine Seite, Entwurf |
| [Patienteninformation (HTML)](patienten-info.html) · [PDF](patienten-info.pdf) | A4, eine Seite, Entwurf |
| [Informationskarte (HTML)](infokarte.html) · [PDF](infokarte.pdf) | A6, Entwurf |
| [Papierprotokoll (HTML)](papierprotokoll.html) · [PDF](papierprotokoll.pdf) | A4, neutral und ausfüllbar auf Papier |
| [Beispielbericht (HTML)](beispielbericht.html) · [PDF](beispielbericht.pdf) | A4, synthetische Einträge |
| [Installations- und Freigabecheck](RELEASE_GATE.md) | Android, iOS und QR-Code |
| [Berufsrechtliche und regulatorische Prüfpunkte](POSITIONIERUNG.md) | Primärquellen und offene Prüfung |

HTML öffnen und **Drucken → Als PDF speichern** wählen, Papierformat A4 bzw. A6, Maßstab 100 %, Browser-Kopf-/Fußzeilen aus. Druckvorschau prüfen. Kein Cloud-Dienst ist dafür nötig.

Die Unterlagen werden in `apps/website/materials/` gespiegelt, damit die statische Website eigenständig veröffentlicht werden kann. Nach Änderung dieser Quellen `sh docs/for-doctors/sync-website.sh` aus dem Repository ausführen.

Die aktuell eingecheckten PDFs wurden mangels funktionsfähigem lokalen Browser-Druck über CoreText/Quartz auf macOS gerendert. Der native Ersatz stellt den Beispielbericht als Tabelle dar; der HTML-Bericht enthält zusätzlich die Gewichtspunkte als Diagramm. Die PDFs sind Einzelseiten in A4 beziehungsweise A6 und wurden visuell geprüft. Sie sind **keine** auf einem Android-/iOS-Release geprüften App-Exporte.

Reproduzieren (aus dem Repository, Node mit TypeScript-Strip-Support, Python 3 und macOS Swift/Command Line Tools):

```sh
TZ=Europe/Berlin node --experimental-strip-types docs/for-doctors/generate-example.mjs
python3 docs/for-doctors/render-pdfs.py
sh docs/for-doctors/sync-website.sh
```
