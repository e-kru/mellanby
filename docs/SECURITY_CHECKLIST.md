# Sicherheits- und Freigabe-Checkliste

Stand 21.12.2026. **Kein Release für echte Patientendaten**, solange die unten offenen Blocker nicht auf beiden Plattformen abgearbeitet und nachweisbar sind. Abhängigkeitsinstallation und native Builds waren in dieser Umgebung nicht verfügbar.

## Bereits im Quellcode / simulierten Test geprüft

- [x] Eingänge im Storage-Modul parametriert/validiert; keine Gesundheitsdaten in AsyncStorage, Website, öffentliche Logs oder SecureStore abgelegt.
- [x] Storage blockiert Web, fehlende Biometrie und fehlendes SQLCipher, liefert keine Leseergebnisse aus gesperrtem Handle.
- [x] 256 Bit zufällige Passphrase pro neuer DB mit nativem Crypto-API; Authentifizierungsoptionen bei SecureStore-Lese-/Schreibzugriff; erster Key-Retrieval wird erneut authentifiziert. **API-Verwendung im Code, noch kein echter Keychain-/Keystore-Nachweis.**
- [x] Vorhandene DB bei fehlendem/ungültigem/falschem Schlüssel nicht gelöscht; kein automatischer Neuaufbau bei Fehlern.
- [x] SQLCipher-Featurecheck vor `PRAGMA key`, Migration und Query; Versionierung und transaktionale Migration; journal_mode-/temp_store- und secure_delete-Konfiguration.
- [x] Serialisierte DB-Operationen und sofortige Epoch-Invalidierung bei Lock; Session-Handles bleiben nach erneutem Unlock ungültig; vollständiger DB-Löschpfad Key zuerst, DB/Sidecars danach.
- [x] Atomarer Batch-Import, bei Duplikat/Lock-Race vor COMMIT Rollback. Native COMMIT nach Autorisierung kann nicht rückwirkend abgebrochen werden.
- [x] 10 Storage-Tests mit synthetischen Testwerten und **simulierten nativen Modulen** bestanden (`node --experimental-strip-types --test tests/storage.test.mjs`). Prüft Kontrollfluss, nicht tatsächliche Verschlüsselung, OS oder sichere Hardware.

## Harte Release-Blocker: Android- und iOS-Hardwaretest

| Test | Reproduzierbares Vorgehen und Soll | Status |
|---|---|---|
| Build-Konfiguration | Aus festgeschriebenem Lockfile nativen Release-Build erzeugen, SQLCipher in finalen Binary/Dependencies nachweisen, `PRAGMA cipher_version` liefert Version. Expo Go und Plain-SQLite-Build müssen vor Schreiben scheitern. | Offen |
| Daten at rest | Nur künstliche Marker eintragen. App schließen/sperren; DB und Sidecars aus eigenem Testgerät untersuchen: kein `SQLite format 3`-Klartextheader, keine Markerstrings; normale SQLite kann Datei nicht lesen; korrekter Key im kontrollierten Testbuild liest Daten; falscher Key nicht. Header/Marker-Test allein reicht nicht. Keine Schlüssel in veröffentlichten Logs. | Offen |
| Native Auth | Kaltstart, Resume, falsche/eingestellte Biometrie, Abbruch, Lockout, Entfernen/Ändern Fingerabdruck/Face ID, Gerätecode entfernen, kein SecureStore; echte Geräte erforderlich. Kein Zugriff nach abgelehntem Prompt; vorhandene DB bei Schlüsselverlust bleibt unangetastet. | Offen |
| Lebenszyklus | Nach Unlock Home Button, Recent Apps, Bildschirm aus, Systemdialoge, Wechsel während Query/CSV-Import/Share, Inaktivität. DB-Verbindung geschlossen, UI- und Eingabe-State/Report unzugänglich, neuer Prompt nötig. Prüfen, ob Lock im Hintergrund Native-Arbeit zuverlässig beendet. | Offen |
| App-Snapshot-Schutz | App-Switcher und native Hintergrund-Snapshots auf iOS/Android, Screen Recording, Bildschirmspiegelung testen. Kein erkennbarer Gesundheitsinhalt im Switcher. Native Schutzmaßnahme erforderlich; eine verzögert gerenderte JS-Sperrseite allein genügt nicht. | Offen |
| Backup/Restore | Android final `allowBackup=false`; zusätzlich Cloud-/D2D-Ausschlussregeln (aktuelle + alte Android-Versionen und mindestens repräsentative OEMs). iOS App-private Dateien mit `isExcludedFromBackupKey` bei Erstellung und Änderungen. Backup- und Restore-Inspektion ohne DB/Sidecars/Keys/Tempdaten. Keychain-Altbestand nach Reinstall testen. | Offen |
| Export und Temporärdateien | PDF/CSV-Vorschau ohne Upload, optionale Kategorien/Notizen; temporäre Datei nur privat, Löschen nach Share oder Abbruch und beim nächsten Start. Test durch Prozessabbruch, vollen Speicher und App-Neustart. Empfänger-Kopien sind ausdrücklich nicht kontrollierbar. | Offen |
| Medien | Bei Freigabe Fotos/Assets inkl. EXIF, Thumbnails, Kamera-/Picker-Temporärdaten, Import und Export, Recovery, Backup und Löschen überprüfen. Keine Freigabe vorher. | Offen / falls Feature implementiert |
| Datenlöschung | Einzelwert löschen, Neuöffnung prüfen; Komplettlöschung invalidiert Session, löscht Key und DB/Sidecars, Fallback/Fehler (z. B. I/O) bleibt gesperrt. Keine alten persönlichen Daten oder Temp-Exporte in App-Pfaden. Keine Zusage physischer Flash-Vernichtung oder Löschung geteilter Dateien. | Offen |
| Datenintegrität | 1. Schema-Migration mit Testdatensatz; 2. beschädigtes File; 3. falscher Key; 4. Crash/Abbruch bei Migration/CSV; 5. große/fehlerhafte Imports. Vorhandene Daten bleiben erhalten, keine Teilimporte. DB-/Chart-/Report-Rohwerte stimmen exakt überein. | Offen |
| Offline/Netzwerkforensik | Release-Traffic erfassen: Start, Unlock, CRUD, Charts, Import, Exportvorschau, Löschen, Offline/Online-Wechsel. Keine unerwarteten App-Requests oder Gesundheitswerte/IDs in Logs/Traffic. Externe Links/optionale Abfragen getrennt prüfen. | Offen |
| Deployment/Supply chain | Release ohne Debugserver/DevTools, feste Dependencies, Lizenz- & CVE-Scan, keine dynamischen Remote-Code-Updates ungeprüft, signierte Artefakte und überprüfte Git-Historie; App-Store-/F-Droid-/APK-Workflow getrennt verifizieren. | Offen |
| Berechtigungen/Capture/Benachrichtigungen | Endgültigen Android-Manifest-/Info.plist- und Store-Permission-Satz prüfen. Entzug/Berechtigungsverweigerung funktioniert, kein HealthKit/Connect oder Kamera ohne aktive Einwilligung/Nutzen. Nur neutrale lokale Benachrichtigung ohne Gesundheitsdaten auf Lockscreen. | Offen |
| Accessibility/Sicherheit | Große Schriftgrößen, VoiceOver/TalkBack, Fehlermeldungen, biometrische Einrichtung, kein PIN-Fallback in v0; unabhängige Nutzer:innen müssen löschen, sperren, Export bewusst bestätigen können. | Offen |

## Organisatorisch / rechtlich vor Pilot

- [ ] Verantwortliche Stelle, Impressum/DDG-Anwendbarkeit, rechtskonforme Kontakt-Adresse, Aufsichtsbehörde, Support- und Meldeverfahren geklärt. Keine Gesundheitsdaten/Tickets per öffentlichen GitHub-Formularen erfragen.
- [ ] DSGVO-Verarbeitungsrollen, Rechtsgrundlage Art. 6 + sofern Gesundheitsdaten durch Verantwortliche verarbeitet Art. 9, TDDDG-Zugriff, Informations-/Betroffenenrechte, Lösch- und Retentionskonzept, etwaige Auftragsverarbeitung und Drittlandübermittlung dokumentieren.
- [ ] DSFA (`DSFA_SCREENING.md`) vervollständigen und Risiken schriftlich bewerten; unabhängiges Security-Review anhand OWASP MASVS/MASTG und BSI TR-03161-1; hohe Restrisiken vor Release schließen bzw. zuständiges Verfahren.
- [ ] Medizinische Zweckbestimmung, sämtliche UI-/App-Store-/Website-/Praxisformulierungen gemeinsam regulatorisch prüfen; keine Zulassung vortäuschen.
- [ ] App Store / Play Console Angaben, Privacy URL, Health-Deklarationen, Export Compliance und native Berechtigungsangaben final prüfen. Keine Store-Veröffentlichung oder kostenpflichtigen Accounts ohne Zustimmung.
- [ ] Datenschutzdokumente vom tatsächlichen Release-Build/SDK-Inventar ableiten, Sicherheits-/Datenverlustrisiken im Onboarding verständlich anzeigen. Nutzerfeedback und Sicherheitsvorfälle vertraulich triagieren, DSGVO Art. 33/34 Fristen falls anwendbar organisieren.

Quellen: [OWASP MASVS](https://mas.owasp.org/MASVS/), [MASTG](https://mas.owasp.org/MASTG/), [BSI TR-03161-1](https://www.bsi.bund.de/SharedDocs/Downloads/EN/BSI/Publications/TechGuidelines/TR03161/TR-03161-1.pdf?__blob=publicationFile&v=2), [Expo SQLCipher](https://docs.expo.dev/versions/v58.0.0/sdk/sqlite/), [Expo SecureStore](https://docs.expo.dev/versions/v58.0.0/sdk/securestore/), [Apple Backup-Ausschluss](https://developer.apple.com/documentation/foundation/urlresourcekey/isexcludedfrombackupkey), [Android Auto Backup](https://developer.android.com/identity/data/autobackup), [Apple App Review](https://developer.apple.com/app-store/review/guidelines/), [Google Play Health Content](https://support.google.com/googleplay/android-developer/answer/16679511). Eingesehen 21.12.2026.
