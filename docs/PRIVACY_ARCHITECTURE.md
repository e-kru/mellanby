# Datenschutz- und Sicherheitsarchitektur

**Stand 21.12.2026 · Entwicklungsstand, keine Freigabe für echte Patientendaten**

mellanby wird als lokales, freiwilliges persönliches Tagebuch entwickelt. Der Quellcode enthält keinen Server für persönliche Gesundheitsdaten. Es gibt keine Konten, synchronisierten Tagebücher, Werbe-SDKs oder absichtlich eingebaute Telemetrie. Die Architektur muss dennoch anhand der finalen nativen App und deren Abhängigkeiten geprüft werden; auch Entwicklungs-, App-Store- und Betriebssystemprozesse können eigene Datenflüsse haben.

## Vertrauensgrenzen

1. Die UI verarbeitet persönliche Werte im flüchtigen React-State. Nach dem Sperren sind alle Ansichten, Eingaben, Berichtsansichten und Zwischenspeicher zu verwerfen. Ein sichtbarer Sperrbildschirm allein ist keine Zugriffskontrolle.
2. `apps/mobile/src/storage/index.ts` ist der einzige Besitzer der DB-Verbindung. `unlock()` gibt nur nach erfolgreichem Lesen eines authentifizierungsgebundenen Schlüssels und nach einer SQLCipher-Laufzeitprüfung Zugriff. Kein Web-/AsyncStorage-/SQLite-Klartextfallback.
3. Native Keychain (iOS) / Keystore-gestützter SecureStore (Android) schützt ausschließlich den zufällig erzeugten DB-Schlüssel; keine Gesundheitsdaten in SecureStore. Der Schlüssel wird nicht aus einem PIN oder aus biometrischen Merkmalen abgeleitet. Biometrie bleibt beim OS.
4. Nativer SQLCipher speichert die Einträge in der App-Sandbox, nicht in einem öffentlichen Dateiverzeichnis oder einer Cloud. Der Nutzer allein bestimmt, ob ein Bericht bewusst exportiert und geteilt wird.
5. Website, Stores, GitHub und optionale externe Datenquellen sind eigenständige Vertrauensgrenzen. Kein automatischer Transfer vom Tagebuch dorthin.

## Implementierter Storage-Pfad

- SDK 58: `expo-sqlite` mit `useSQLCipher: true`, nur Development-/Release-Builds; Expo Go ungeeignet. Vor jeglicher Aufzeichnung: `PRAGMA cipher_version` muss einen nichtleeren Wert ergeben. SQLCipher erhält eine zufällige 256-Bit-Passphrase (64 Hex-Zeichen, `expo-crypto.getRandomBytesAsync` aus OS-CSPRNG), keine eigene Chiffre. Die Passphrase wird nie geloggt. SQLCipher-Standard-KDF und verschlüsselte Seiten werden nicht selbst reimplementiert.
- SecureStore `requireAuthentication: true`, separater `keychainService`, iOS `WHEN_PASSCODE_SET_THIS_DEVICE_ONLY`. Beim ersten Anlegen wird auch unter iOS der geschützte Schlüssel nochmals gelesen, da das reine Anlegen keine Authentifizierung garantieren muss. Starke eingerichtete Biometrie ist Voraussetzung. **Gerätecode allein ist nicht unterstützt:** ein erfolgreicher separater UI-Prompt würde den biometriegebundenen Schlüssel nicht ersetzbar sicher freigeben. Später wird ein natives, geprüftes Key-Access-Control-Design auch für Gerätecode erwogen.
- Fehlende/veränderte Biometrie kann Schlüssel dauerhaft unzugänglich machen. Fehlender Schlüssel bei vorhandenem DB-File, falsch entschlüsselnde Datenbank, unbekannte Schema-Version: abbrechen ohne automatisches Löschen, Neuverschlüsseln, Ersetzen oder Plaintext-Fallback. Schlüsselerstellung ist nur gestattet, wenn weder DB noch zugehörige Journale vorhanden sind. Ein verwaister iOS-Key ohne DB wird für eine neue DB rotiert.
- Die UI erhält keine SQLite-Verbindung und keinen DB-Schlüssel. `lock()` invalidiert Session-Handles unmittelbar; Operationen sind serialisiert. Bereits gestartete native Anweisungen können fertiglaufen; nach Ablauf der Session werden keine Leseergebnisse ausgeliefert. Im Hintergrund verliert die App die DB-Verbindung; der UI-Lifecycle muss zusätzlich sensible State-Werte entfernen. Die Mobile-UI räumt beim Wechsel in den Hintergrund flüchtigen State ab und aktiviert Expo ScreenCapture vor dem Anzeigen persönlicher Daten. Echte OS-Snapshot-/Screen-Capture- und Lifecycle-Tests, automatische Zeitablauf-Sperre im Vordergrund sowie sichere Berichtfreigabe bleiben Freigabepunkte.
- Parametrisierte SQL-Bindings für Nutzereingaben. Versionierte Migration in einer Transaktion. SQLite Rollback-Journal-Modus `DELETE` statt WAL, `temp_store = MEMORY`, `secure_delete = ON`, `cipher_memory_security = ON`. Kein Schlüssel oder Gesundheitsinhalt in Debug-Ausgaben. JS-Strings/OS-/Native-Speicher können nicht vollständig und nachweisbar auf Null gesetzt werden; dies ist keine Zusicherung gegen Speicherdumps kompromittierter Geräte.
- CSV-Importe sind bei Nutzung der Methode `insertEntries()` atomar: alle Daten vor BEGIN validieren, bei Fehler oder Sperrung vor COMMIT vollständig rollback. Ein bereits begonnener autorisierter nativer COMMIT ist nicht aus JS abbrechbar und wird vollständig abgeschlossen.
- Einzelne Einträge werden aus der DB gelöscht; keine Wiederherstellung aus dem Tagebuch. Bei vollständigem Löschen: Sitzung invalidieren, DB schließen, Schlüssel entfernen, DB und Sidecars löschen. Bei Fehler bleibt die App gesperrt. Physisches Überschreiben des Flash-Speichers, forensische Vernichtung fremder Backups oder bereits exportierter Dateien wird nicht zugesagt.

## Backup und Wiederherstellung

Kein automatisches Cloud-Backup ist Produktanforderung, **noch kein verifizierter Gerätezustand**. Nicht nur der Schlüssel, auch DB, Journale, Export-Zwischendateien und spätere verschlüsselte Medien müssen von solchen Backups ausgeschlossen werden. Android `allowBackup=false` wird im Release-Manifest geprüft; bei aktuellen Android-Versionen zusätzlich Cloud-/D2D-Regeln (`dataExtractionRules`, Legacy `fullBackupContent`) für sensible Pfade und Hersteller-Transferverhalten testen. iOS: native Ausschlusskennzeichnung `isExcludedFromBackupKey` bei Erstellung und Änderungen der DB-/Sidecar-/Exportdateien; in Expo-CNG noch zu integrieren/verifizieren. Cache als DB-Hauptspeicher ist keine Alternative, da das System Cache räumen darf.

Bis zur Validierung: keine echten Daten! Verlust/Defekt, Deinstallation, Änderung der Biometrie oder Entfernen des Gerätesperrcodes kann zu permanentem Verlust führen. Eine spätere, nutzerinitiierte verschlüsselte Wiederherstellung muss den Gerätewechsel ohne dauerhaften Schlüsselabdruck ermöglichen; siehe [Backup-Roadmap](security/BACKUP_RESTORE.md).

## Datenexporte und Medien

PDF/CSV sind bewusst geteilte Kopien, nicht automatisch verschlüsselte Backups. Lokaler Bericht ohne Name/Geburtsdatum als Standard; Kategorien und Notizen einzeln auswählbar. Klare Warnung vor Datei-Erzeugung und Teilen. Nur App-private temporäre Dateien, löschen nach Abschluss und bei nächstem Start; Betriebssystem-Share-Empfänger und vom Nutzer gespeicherte Kopien können danach außerhalb der Kontrolle von mellanby liegen. Keine automatische E-Mail oder Ärzte-API. Vor realer Nutzung Dateisystem- und Share-Flow testen.

**Fotos bislang nicht freigeben**, bis Kamera-/Fotoauswahl, verschlüsselte Binärspeicherung (auch Vorschaubilder, EXIF und temporäre unverschlüsselte Files), Backup-Ausschluss, Löschung und Export getestet sind. Bei Medikamentenerinnerungen optional generische Benachrichtigung ohne Bezeichnung oder Messwert auf dem Sperrbildschirm. Kein Gesundheitsdetail in Push-Payload/Breadcrumbs.

## Build-/Release-Gates

Alle im [Threat Model](THREAT_MODEL.md) und in der [Security Checklist](SECURITY_CHECKLIST.md) offenen hohen Risiken sind vor Patientennutzung zu schließen. Statische Codeprüfung und zehn simulierte Storage-Tests sind vorhanden, aber mangels nativer Laufzeit/Netz keine SDK-Installation, echte Biometrie- und Verschlüsselungstests, Backup-/Netzwerkforensik oder unabhängiges Audit. Deshalb keine Behauptung einer BSI-/MASVS-Konformität, App-Store-Compliance oder rechtlichen Zertifizierung.

## Primärquellen (eingesehen 21.12.2026)

- [Expo SDK 58 Reference](https://docs.expo.dev/versions/latest/), [SQLite / SQLCipher](https://docs.expo.dev/versions/v58.0.0/sdk/sqlite/), [SecureStore](https://docs.expo.dev/versions/v58.0.0/sdk/securestore/), [Crypto](https://docs.expo.dev/versions/v58.0.0/sdk/crypto/), [FileSystem](https://docs.expo.dev/versions/v58.0.0/sdk/filesystem/), [ScreenCapture](https://docs.expo.dev/versions/v58.0.0/sdk/screen-capture/).
- [Android Auto Backup](https://developer.android.com/identity/data/autobackup), [Android 12 changes](https://developer.android.com/about/versions/12/behavior-changes-12), [Apple URLResourceKey.isExcludedFromBackupKey](https://developer.apple.com/documentation/foundation/urlresourcekey/isexcludedfrombackupkey).
- [Apple App Review Guidelines 5.1](https://developer.apple.com/app-store/review/guidelines/), [Google Play Health Content and Services](https://support.google.com/googleplay/android-developer/answer/16679511).
- [BSI TR-03161-1](https://www.bsi.bund.de/SharedDocs/Downloads/EN/BSI/Publications/TechGuidelines/TR03161/TR-03161-1.pdf?__blob=publicationFile&v=2), [OWASP MASVS](https://mas.owasp.org/MASVS/).
