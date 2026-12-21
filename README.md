# mellanby

**Deine Gesundheit. Dein Tagebuch. Kostenlos.**

mellanby ist ein unabhängiges, quelloffenes Gesundheitstagebuch für Erwachsene, insbesondere Menschen ab 40. Ohne Pflichtkonto, Abonnement, Werbung oder verpflichtende Cloud. Die Nutzerinnen und Nutzer entscheiden selbst, welche Angaben sie dokumentieren und weitergeben.

Der Arbeitsname erinnert an die Ernährungsforscherin [May Mellanby (1882–1978)](https://pmc.ncbi.nlm.nih.gov/articles/PMC9187512/). Es besteht keine Verbindung zu ihrer Familie, zur University of Sheffield oder anderen Institutionen. [Vorläufige Namensrecherche und Freigabe-Gates](docs/NAME_CHECK.md).

> **Entwicklungsversion 0.1.0, kein veröffentlichter oder medizinisch zugelassener Dienst.**
> Die native App ist vor Geräte-, Barrierefreiheits-, Sicherheits- und regulatorischer Freigabe ausschließlich zum Testen mit fiktiven Daten gedacht. Nicht für echte Gesundheitsdaten einsetzen. Keine Diagnose, Therapie, Medikamenten-/Dosierungsempfehlung oder medizinische Bewertung. Keine DiGA / Kassenverordnung.

## Was bereits implementiert ist

- React Native / Expo / TypeScript: mobil gedachte Erfassung und Bearbeitung von Gewicht, Blutdruck/Puls, Mahlzeiten, Getränken, Bewegung, Medikamentendokumentation, Befinden, Schlaf und eigenen Zielen.
- Gewichts- und Blutdruckverlauf mit Originalmesswerten, Zeitraumauswahl und optionalem gleitenden Mittel. Keine ergänzten Messwerte oder wertende Ampelfarben.
- Manuelle Nährwerte für die Portion oder pro 100 g; Berechnung und Summen ausschließlich aus eingetragenen Angaben. Keine automatischen Diät- oder Gewichtsziele.
- CSV-Rundreise, Validierung, Duplikaterkennung, atomarer Import; bewusst selektiver PDF-/CSV-Export für das Arztgespräch.
- Lokaler nativer SQLCipher-Speicher mit geschütztem Schlüssel, authentifizierter Entsperrung und Fail-closed-Ansatz. Kein unverschlüsselter Ersatzspeicher. Die App-Sperre invalidiert Sessions; Löschen entfernt Schlüssel und Datenbank nach vorgesehenem Ablauf.
- Offline-Designstudie mit drei Copenhagen-Varianten und fünf Ansichten; lokale Website und Praxis-/Patientenunterlagen.
- Reine Domänen-, Bericht- und simulierte Security-Tests; GitHub CI-Konfiguration.

Die Implementierungen sind auf Quelltextebene vorhanden. **Nicht als funktions- oder sicherheitszertifiziert ansehen.** Native Abhängigkeiten, Binärdateien, echte Geräteauthentifizierung, tatsächliche SQLCipher-Verschlüsselung, Betriebssystem-Backup und Bildschirm-/App-Wechsel-Schutz wurden in dieser Umgebung nicht auf echten Geräten verifiziert. Die native Oberfläche nutzt zunächst Copenhagen Classic; Dunkelmodus und App-Store-Rastericons aus der Designstudie sowie Erinnerungen/erweiterte Zielplanung sind spätere Schritte.

## Anschauen

Es gibt zwei direkt im Browser öffnende, lokale HTML-Ansichten ohne Installation:

- [Designvergleich](design/index.html): drei visuelle Richtungen, jeweils fünf Mockup-Ansichten; nur synthetische Beispieldaten.
- [Projektwebsite](apps/website/index.html): Einführung und druckbare Praxis-/Patientenunterlagen, ohne vorgetäuschte Download-Links.

Für die native Entwicklung ist eine Development-Build-Toolchain erforderlich (Expo SDK 58, React Native 0.88, Node.js ≥24; plattformspezifische Anforderungen siehe [Expo](https://expo.dev/sdk/58)). Expo Go ist **nicht** für die native Sicherheitsabnahme geeignet.

```bash
npm install
cd apps/mobile
npx expo install --fix
cd ../..
npm run typecheck
npm test
npm run android  # Android SDK / Gerät oder Emulator erforderlich
npm run ios      # vollständiges kompatibles Xcode erforderlich
```

Die erste Online-Installation muss die endgültigen SDK-Paketversionen bestätigen und einen Paket-Lockfile erstellen. Nichts mit realen Daten testen. In der App gibt es eine getrennte, nicht persistierende Beispielansicht.

```bash
npm test
node design/verify.mjs
```

Diese Prüfungen benötigen keine installierten App-Abhängigkeiten; die simulierten Storage-Tests ersetzen keine nativen Sicherheitstests.

## Projektstruktur

| Ordner | Inhalt |
|---|---|
| `apps/mobile` | Native App einschließlich UI, Storage, Berichten |
| `packages/core` | Reine lokale Fachlogik, Validierung, Import/Export |
| `apps/website` | Lokale Projektwebsite und Materialien |
| `design` | Vergleichsstudie und Markenassets |
| `docs` | Architektur, Datenschutz, Sicherheit, Recherche, Recht, Praxis und Design |
| `tests` | Automatisierte Fach- und simulierte Storage-Tests |

## Kostenlosigkeit und Lizenz

Das offizielle Projekt ist für alle kostenlos vorgesehen, ohne Premiumstufen, Anzeigen oder Verkauf von Gesundheitsdaten. Der Quellcode steht unter der **Mozilla Public License 2.0** ([LICENSE](LICENSE)). Änderungen an MPL-bedeckten Dateien bleiben bei Distribution unter MPL; die Open-Source-Lizenz verspricht allerdings nicht, dass fremde Forks oder Distributionskanäle niemals Geld verlangen.

Externe Komponenten und Datenquellen behalten ihre jeweiligen Lizenzen. Es wurden noch keine externen Gesundheitsdatensätze oder GPL-Implementierungen eingebettet. Details: [Open-Source-Recherche](docs/OPEN_SOURCE_RESEARCH.md).

## Arztpraxis

[Praxis- und Patientenmaterialien](docs/for-doctors/README.md) und [rechtliche Positionierung](docs/for-doctors/POSITIONIERUNG.md) sind vorbereitet, aber vor tatsächlicher öffentlicher Empfehlung gilt die [Release-Gate-Liste](docs/for-doctors/RELEASE_GATE.md). Die Materialien sind auf neutralen Informationsaustausch ausgerichtet, nicht auf Verordnung, klinische Wirksamkeitsbehauptungen oder eine Zertifizierung. Rechtslage, Zweckbestimmung und Vertriebsform vor Freigabe erneut prüfen lassen.

## Nächste Schritte

1. Name, ähnliche Marken und Domains verbindlich prüfen; App-ID und Store-Namen abstimmen.
2. Online SDK-Abhängigkeiten reproduzierbar installieren, Lockfile und TypeScript-/Expo-Checks ausführen.
3. Native Build/Export-Tests auf beiden Plattformen, Geräteauthentifizierung, Backup-Ausschluss, Verschlüsselung, Löschung sowie Accessibility und UI-Layout verifizieren.
4. Signierte Release-Builds, Datenschutz-/Lizenz-/Zweckbestimmungsabnahme und dokumentierte Freigabe.
5. Öffentliche Repository-/Release-Veröffentlichung im autorisierten GitHub-Account.
6. Optional lizenzkonforme BLS-Datensätze, Open Food Facts und weitere Integrationen; verschlüsselte Backup-/Restore-Funktion erst nach separater Sicherheitsverifikation.

[Architekturentscheidungen](docs/ARCHITECTURE_DECISIONS.md) · [Threat Model](docs/THREAT_MODEL.md) · [Datenschutzentwurf](PRIVACY.md) · [Veröffentlichungsablauf](docs/PUBLISHING.md) · [Designsystem](docs/design/DESIGN_SYSTEM.md) · [Backup-Roadmap](docs/security/BACKUP_RESTORE.md)
