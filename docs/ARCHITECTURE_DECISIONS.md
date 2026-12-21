# Architekturentscheidungen (ADR)

Stand: 21.12.2026. Alle Bewertungen sind projektspezifische Entscheidungen und keine Behauptungen über erfolgreich ausgeführte native Builds.

## ADR-01 — React Native + Expo Development Builds, TypeScript

**Status: entschieden.** Ziel: gemeinsame Android/iOS-Codebasis ohne verpflichtende Cloud- oder Backend-Infrastruktur, geringe Wartung, barrierearme native Bedienung und unabhängige fachliche Tests.

| Kriterium | React Native + Expo | Flutter |
|---|---|---|
| Native Plattformintegration | Expo-Konfiguration, native Development Builds und separate Module für sichere Speicherung und spätere HealthKit/Health Connect-Anbindung | Native Plattformkanäle und eigenes Paketökosystem; geeignete Integrationen müssten neu evaluiert werden |
| UI / Accessibility | Gute Passung zu nativen Interaktionen, OS-Schriftgrößen und TS-Entwicklung; jede Plattform muss real getestet werden | Konsistente eigene Rendering-Pipeline, flexibel; ebenfalls reale Plattformtests nötig |
| Bestehende Open-Source-Gesundheitsprojekte | Open BPM technisch ähnlich; GPL-Code der anderen Beispiele bleibt unangetastet | OpenNutriTracker und Blood Pressure Monitor ebenfalls Flutter, aber GPL schränkt direkte Übernahme ein |
| Architektur/Entwicklerproduktivität | TypeScript/Fachlogik kann mit isolierten Tests laufen; Node bereits vorhanden | Dart/AOT/JIT, solide Alternative; zusätzliche Toolchain und Know-how erforderlich |
| Datensicherheit | Expo SQLite mit SQLCipher ist dokumentiert; geschützte Schlüssel explizit prüfen | Gleichwertiger Sicherheitsansatz prinzipiell möglich, keine konkrete geprüfte Kombination in diesem Screening |
| Performance | Für Eingabe, einfache Diagramme, lokale DB geeignet als Architekturannahme; auf durchschnittlichen Geräten messen | Ebenfalls plausibel; keine gemessenen Unterschiede für dieses Projekt |

Quellen: [Expo SDK](https://docs.expo.dev/versions/latest/), [Expo Development Builds](https://docs.expo.dev/develop/development-builds/introduction/), [Flutter FAQ](https://docs.flutter.dev/resources/faq), [Flutter unterstützte Plattformen](https://docs.flutter.dev/reference/supported-platforms).

Die Expo-Referenz führte bei der Recherche SDK 58.0.0 / React Native 0.88 / React 19.3.0. **Die tatsächlich im Projekt gepinnte SDK-Version** und zugehörigen Paketversionen müssen beim ersten erfolgreichen Dependency-Install gegen deren versionierte Dokumentation abgeglichen werden; nicht unterschiedliche Expo-SDK-Major-Versionen mischen. Expo Go ist für SQLCipher- und Sicherheitsabnahme unzulässig. Vor Release muss ein kompatibles Android-/iOS-Dev-Build, anschließend ein signierter Release-Build auf realen Geräten geprüft werden.

## ADR-02 — Lokal verschlüsselt, fail closed

**Status: verbindliche Architekturvorgabe; Implementierungs- und native Verifikationsstatus getrennt dokumentieren.**

- Keine Anmeldung an einem Server, kein Telemetrie-SDK und kein Cloud-Backup personenbezogener Inhalte.
- SQLCipher über Expo SQLite erfordert eine native App-Konfiguration. SQLCipher-Verfügbarkeit vor Datenzugriff mit `PRAGMA cipher_version` prüfen: Expo dokumentiert ausdrücklich, dass normales SQLite eine unbekannte Schlüssel-PRAGMA kommentarlos ignoriert. Daher nie ohne nachgewiesene Cipher-Funktion schreiben. Bei einer falschen Entschlüsselung die vorhandene Datei nicht ersetzen.
- Den Schlüssel mit CSPRNG pro Installation erzeugen. Speicherung im Keychain/Keystore mit authentifiziertem Zugriff; Biometrieänderung kann laut SecureStore den Schlüssel dauerhaft unlesbar machen. Deshalb bei vorhandener DB ohne zugänglichen Schlüssel nicht neu initialisieren, sondern Zugang verweigern und den Datenverlustfall klar benennen. Gerätesperre-/Code-Fallback separat gegen reales Plattformverhalten prüfen.
- Kein Schlüssel, keine Gesundheitsdaten in React Native AsyncStorage, Logs, JS-Fehlertelemetrie oder Klartext-Fotos. DB-Verbindung und flüchtige State-Daten bei Sperre schließen/entfernen, tatsächlichen Zugriff testen. Hardwaregestützter Schutz ist geräteabhängig.
- Persönliche Datenbank, öffentliche Referenzlebensmitteldaten und externe optionale Datenquelle trennen. Lokale Migrationen transaktional versionieren. Gewählte Exporte sind bewusste Datenfreigabe, nicht Cloud-Synchronisierung.
- Sicherheitsprüfung umfasst App-Wechsel-Vorschau, Betriebssystem-Backup-/Restore-Verhalten, Expo Update/Netzwerkverbindungen, Schlüsseländerungen, Authentifizierungsfehler, Datenbankdatei-/WAL-Inspektion, temporäre Exportdateien und echte Löschung.

Quellen: [Expo SQLite, Abschnitt SQLCipher](https://docs.expo.dev/versions/latest/sdk/sqlite/#sqlcipher), [Expo SecureStore](https://docs.expo.dev/versions/latest/sdk/securestore/).

## ADR-03 — Keine Therapieautomatisierung, Fachlogik separat

**Status: entschieden.** Modular, aber keine Microservices. UI/Navigation, isolierte Fachlogik, Storage-Adapter und bewusst freigegebene Berichte trennen. Projektlokale Health-Integrationen erst nach tatsächlichem Bedarf. Messdaten werden als Originalwert, Einheit, Zeitstempel, optionale Herkunft und Notiz gespeichert. Statistiken sind deskriptiv; ungeklärte Messlücken nicht als Null auffüllen. Unbekannte Nährstoffwerte nicht zu vollständigen Summen umetikettieren.

Es wird keine medizinische Risikobewertung, Diagnose, Ernährungsbehandlungstechnik, automatische Dosisempfehlung oder behauptete medizinische Wirksamkeit integriert. Die App zeichnet externe Messungen auf, sie misst nicht selbst. Regulatorischer Review und reale Sicherheitstests bleiben Release-Kriterien.

## ADR-04 — Softwarelizenz MPL-2.0

**Status: Empfehlung für eigene Software, sofern Projekt-Root diese Entscheidung umsetzt.** Keine fremden Codes oder Datensätze automatisch unter der Projektlizenz.

| Lizenz | Eigenschaften und Trade-offs |
|---|---|
| MIT | Einfache permissive Wiederverwendung und kommerzielle Forks; keine Pflicht, Änderungen als Quellcode verfügbar zu machen |
| Apache-2.0 | Ähnlich offen, explizite Patentregelungen und NOTICE-/Lizenzpflichten; kein Copyleft für Änderungen |
| MPL-2.0 | Dateibezogenes Copyleft: veröffentlichte Änderungen an lizenzierten Dateien bleiben offen. Separate Dateien unter anderen Lizenzen in einem größeren Werk sind möglich unter Einhaltung der Bedingungen. Ermöglicht Kooperation, verhindert aber nicht jeden proprietären Fork. |
| GPLv3 | Starkes Copyleft unter Distribution, zusätzliche Sorgfalt bei Kombinationen und Store-Vertragsbedingungen. Für das angestrebte Ökosystem derzeit komplexer, besonders bei nativen Erweiterungen und Distribution. |

MPL-2.0 passt zur gewünschten Gemeinwohlinfrastruktur: Änderungen an unseren Dateien bleiben bei Weitergabe grundsätzlich unter MPL; Integrationen können flexibler sein als bei starkem Copyleft. MPL verbietet keine kommerziellen Forks, sichert keine dauerhaft kostenlose Nutzung aller Forks und gewährt nicht automatisch Rechte an fremden Assets, Datenbanken oder Marken. Kostenfreiheit, keine Werbung und kein Datenverkauf sind Projekt-/Governance-Prinzipien, keine zusätzlichen Bedingungen an der OSI-Softwarelizenz.

MPL-Nutzung: Original-Lizenzdatei im Root behalten, eigene Dateien per SPDX oder entsprechendem Hinweis markieren, bei Binärdistribution genaue Quellversion und Änderungsquellen verlinken. Lizenz/Patent-/Drittnotices pflegen. App-Store-Veröffentlichung und konkrete Store-Bedingungen vorab juristisch und technisch überprüfen.

Quellen: [MPL 2.0 Volltext](https://www.mozilla.org/en-US/MPL/2.0/), [MPL FAQ](https://www.mozilla.org/en-US/MPL/2.0/FAQ/), [MIT (OSI)](https://opensource.org/license/mit), [Apache-2.0 (OSI)](https://opensource.org/license/apache-2-0), [GPLv3 (OSI)](https://opensource.org/license/gpl-3-0).

## ADR-05 — Abhängigkeiten inkrementell

**Status: entschieden.** Nur Abhängigkeiten hinzufügen, die eine echte Funktion lösen: zunächst Eingabe/Navigation, SQLCipher und sicherer Schlüsselzugriff; später Kamera, PDF/Druck, Benachrichtigungen, BLE/HealthKit/Health Connect. Grafik mit eigenen Daten und klarer barrierefreier textlicher Alternative. Nach Installation Lockfile, Dependency- und Lizenzinventar erzeugen; CI auf Änderungen und beim Release ausführen.

Aktuelle Arbeitsumgebung hatte Node/npm und Git; externe npm-Auflösung, GitHub-CLI, Xcode-Vollinstallation und Android-Toolchain standen bei der initialen Prüfung nicht bereit. Daher ersetzen isolierte Logiktests und lokale Designvorschauen keine native Buildprüfung oder Ende-zu-Ende-Sicherheitsprüfung. Keine ungetestete APK/IPA als geprüften Download anbieten.
