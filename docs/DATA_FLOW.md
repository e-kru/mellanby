# Datenflüsse und SDK-Inventar

Stand 21.12.2026. Abgrenzung: implementiertes Storage-Modul vs. geplante/optionale Funktionen. Für den konkreten Release müssen Dependency-Lockfile, nativer Build, Berechtigungslisten und Netzwerkverhalten abgeglichen werden. Keine echten Patientendaten im Entwicklungsprozess.

```text
Nutzer (Eingabe) -> flüchtige UI -> validierter Datensatz
                                      |
                                      v
Geräte-Biometrie -> iOS Keychain / Android Keystore-geschützter Schlüssel
                                      |
                         private SQLCipher-Verbindung
                                      |
                         SQLCipher DB in App-Sandbox
                                      |
                Nutzer erzeugt ggf. bewusst Vorschau/Datei
                                      |
                      ausdrückliche Share-Entscheidung
                                      v
                         Empfänger (z. B. Arzt)
```

| Pfad | Daten | Zweck, Grenze | Status / Verbleib |
|---|---|---|---|
| Eingabe -> UI / SQLCipher | Gewicht, Blutdruck/Puls, Mahlzeiten, Aktivität, Getränke, Medikamente, Stimmung, Notizen, Datum, Uhrzeit etc. (nur jeweils genutzte Kategorien) | Tagebuch, lokale Historie/Statistiken; keine Netz-Anfrage | Native Storage implementiert, Verbindung/State-Lifecycle auf Gerät zu prüfen; bis Löschen oder Verlust |
| SecureStore | Ein zufälliger DB-Schlüssel; **keine Gesundheitswerte**, keine biometrischen Templates | Systemauthentifizierung; gerätegebunden | Implementiert; native Schlüsselzugriffe, Enrollment-Änderung und Backup verifizieren |
| Optional CSV-Import | Vom Nutzer gewählte Datei, daraus validierte Einträge | Lokales Einlesen, atomarer DB-Import nach Freigabe | Storage-Transaktion implementiert; lokales UI-/Datei- und Fehlerhandling prüfen; temporäre Kopien entfernen |
| Optional Bericht | Ausgewählte Messwerte/Datum, optional Notizen/Name | Lokale Vorschau, PDF/CSV; nur bewusster Share | Bericht- und Share-Flow prüfen; nie automatisch; private temporäre Dateien löschen; kontrolliert geteilter Export beim Empfänger |
| Optional Foto/Barcode/Kamera | Foto, Bildmetadaten, Barcode | Lokal, Kamera nur nach Nutzeraktion; Foto nur verschlüsselt | Nicht ohne verschlüsselte Medienablage, temporäre Datei-/Metadatenprüfung und sichere Löschung freigeben |
| Optionale OFF-Barcode-Abfrage | Barcode; externe Stelle erhält technische Verbindungsdaten wie IP | Produktsuche, nur nach bewusster transparenter Freigabe; kein Tagebuch/Foto/Name/User-ID | Nicht im Storage-Modul implementiert. Externe Bedingungen und Rechtsgrundlage prüfen; keine Analyse- oder Werbung-IDs; Antwort lokal |
| HealthKit / Health Connect | Einzeln freigegebene Datentypen | Lokaler Import, Widerruf, Vermeidung doppelter Einträge | Geplant, aus dem Storage-Modul kein Zugriff; kein automatischer Upload; App-Rechte minimale Kategorien |
| Lokale Erinnerung | Generischer Erinnerungstext, Zeit | Nutzerkonfiguriert, OS-Benachrichtigung | Push-Server ausgeschlossen; Gesundheitswerte nicht auf Sperrbildschirm |
| Website/GitHub/Stores | IP, Browser-/Verbindungsinformationen, ggf. Konto, öffentliche Beiträge, Store-Telemetrie des Plattformbetreibers | Download, Quellcode, Ideen, Support | Keine Verknüpfung zum lokalen Tagebuch. Separate Datenschutzhinweise; öffentliche GitHub-Issues niemals mit Gesundheitsdaten füllen |
| Feedback/E-Mail | Nur bewusst eingegebener Text | Kommunikation | Nutzer öffnet eigenen Client oder öffentliche Seite; keine automatischen Datenanhänge, Logs oder Identifier |

## SDK-Datenflussmatrix (Storage-Basis)

| SDK/Plattform | Genutzte native Funktion | Geplanter Netzwerkfluss | Prüfung |
|---|---|---|---|
| `expo-sqlite` / SQLCipher | Verschlüsselte private lokale DB | keiner | `cipher_version`, falscher Key, DB-Dateiheader/Scan, Sidecars auf Geräten |
| `expo-secure-store` | Keychain / Android Keystore | keiner aus unserer App | Gerätegebundenheit, Biometrie-Änderung, Backup-Ausschluss |
| `expo-crypto` | native kryptographische Zufallsbytes | keiner | keine Math.random-Fallbacks für Schlüssel; realer Build |
| `expo-file-system` | Existenzprüfung, private DB-Löschung; später temporäre lokale Dateien | keiner im Storage; SDK bietet aber auch Network-/File APIs | statische Import-/Use-Analyse, Release-Berechtigungen und Netztest |
| React Native / Expo runtime | UI, native Bridge, AppState | keine beabsichtigte Gesundheitsübertragung | Devserver und DevTools nicht im Release; Release-Manifest; OTA-Updates/Remote Assets/Telemetry prüfen und ggf. deaktivieren |
| `expo-screen-capture` (falls eingebunden) | OS-Snapshot-Schutz | keiner | App-Switcher und Recording auf Gerät prüfen |
| Optionale Print/Sharing Bibliotheken | Private Berichtdatei und OS-Share-Sheet | App selbst sendet nicht automatisch; Empfänger kann hochladen | Test von Pfaden, Löschung, OS-Zielwahl und Warnung |
| Browser/GitHub/Store | Extern geöffnete Links bzw. Download | Externe Netzwerkverbindung bewusst ausgelöst | Anbieterangaben trennen; keine Trackingparameter in QR-Codes |

**Release-Inventar ist Pflicht:** alle tatsächlich installierten und transitiven SDKs mit Version, Lizenz, nativen Berechtigungen, Endpunkten, Telemetrie-Opt-Out und Audit-Ergebnis aus Lockfile + endgültiger App auflisten. Unbekannte SDKs sind Freigabeblocker, nicht implizit vertrauenswürdig.

## Netzwerk-Negativtest

Auf sauber installierten **Release-Builds** (iOS und Android) Traffic mit kontrolliertem Analysegerät erfassen: Start, erstmaliger Unlock, Offline/Online-Wechsel, CRUD, Exportvorschau, Löschen, App-Restart. Keine privaten Gesundheitswerte, IDs oder sonst ungewollte Verbindungen. Externe Links getrennt erfassen. Prüfen, ob Build-Update-SDK, Store, Crashhandler, Framework-DevTools oder Fonts eigene Verbindungen auslösen; Betriebssystemverkehr von App-Verkehr unterscheiden. Kein TLS-MitM auf unbeteiligten Nutzern. Bei Befund SDK entfernen/deaktivieren oder gesetzlich sowie transparent prüfen. Kein Telemetrie-Opt-in als Voraussetzung für Grundfunktionen.
