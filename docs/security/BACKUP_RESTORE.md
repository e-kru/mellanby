# Roadmap: nutzerinitiierter verschlüsselter Gerätewechsel

**Entscheidung (21.12.2026): nicht implementiert.** Kein Versprechen eines Backups in v0. Die vorhandene SQLCipher-Datei ist an einen lokal authentifizierten Schlüssel gebunden; einfach die Datei auf ein neues Smartphone zu kopieren, genügt nicht. Ein PDF/CSV ist ein bewusst lesbarer Export, kein vollständiges verschlüsseltes Backup. Keine automatische Cloud-Synchronisierung, kein Versand eines DB-Schlüssels per E-Mail, QR-Code oder ungeschützter Datei, keine selbst entworfene Kryptographie.

Optionen:

| Option | Bewertung |
|---|---|
| Direktes Kopieren der DB/Sidecars | Nicht geeignet: gerätegebundener Key fehlt, inkonsistente Snapshots, OS-Backup-Risiken. |
| Lokale, explizite Plattformmigration | Nutzerfreundlich, aber platformübergreifende E2E-Eigenschaften und iOS/Android-Restore-Semantik unklar. Nur nach nativer Implementierungs- und Datenschutzevaluierung, niemals automatische Cloud-Sicherung. |
| Portables, verschlüsseltes Backup in etablierter Containerbibliothek | Kandidat für später: Nutzer setzt beim Export bewusst ein ausreichend sicheres Backup-Passwort, das nicht gespeichert/gesendet wird. KDF mit extern geprüftem scrypt/Argon2id und AEAD über gepflegte Bibliothek mit versioniertem Dateiformat; konkrete Parameter und SDK erst nach Prüfung. Möglichst verständlicher Passwortmanager-Workflow; optional gerätegebundene direkte Übergabe, wenn geprüft. Kein permanenter Wiederherstellungscode erforderlich. |

## Anforderungen vor Implementierung

- Versioniertes, streambares, authentifiziert verschlüsseltes Containerformat; vollständige Integrität, nicht nur Vertraulichkeit. Bibliotheks-/Lizenz-/Plattformprüfung und unabhängiger Crypto-Review. Begrenzung der KDF-Kosten und Manifest-/Payload-Größe gegen manipulierte Dateien. Zufällige Salts/Nonces gemäß Bibliotheksdokumentation, nie Wiederverwendung oder eigene Modi.
- Export nur nach erfolgreicher lokaler Authentifizierung, konsistent aus DB-Transaktion/Snapshot. Minimale private temporäre Daten, ausschließlich Chiffretext als portable Datei, keine Logs oder Cache-Klartextkopien. Nutzer entscheidet über Ziel. Offenlegen, dass gewählter Dateianbieter ggf. in Cloud synchronisiert (verschlüsselter Container schützt Inhalt, nicht Metadaten). Keine automatische Speicherung in Drittanbieterordner.
- Restore: Nutzer wählt Datei, entschlüsselt/validiert lokal und vollständig, zeigt Datenumfang und Zeitraum vor Übernahme. Falsches Kennwort, manipulierter Container, inkompatible Version, zu große Datei: unwiderruflich abbrechen und **vorhandene Daten behalten**. Import atomar; keine Teile speichern, keine stille Überschreibung. Neu anzulegender Datenbank kommt ein **neuer** gerätespezifischer Schlüssel zu.
- Nach erfolgreicher Mitnahme prüfen: Zeitzonen, Maßeinheiten, IDs, Referenzen, Notizen, ggf. Medien; identische Datensatzanzahl und Werte, kein Datenverlust beim Gerätewechsel. Kein dauerhaft benutzter portabler Key in der App. Verfügbarkeit und Nutzerfreundlichkeit gegen Verschlüsselungsrisiken abwägen.
- Realer Gerätetest iOS↔Android, Fehlerfälle (falsches Passwort, Abbruch, Speicher voll, manipulierte Datei, Stromausfall, concurrent lock, Biometrieänderung); Dateisystem- und Netzwerkforensik, unabhängiger Audit. Datenschutzinformation, DSFA, Store-Angaben aktualisieren.

## V0-Hinweis für Nutzer

Aufzeichnungen sind gerätegebunden. Ein defektes/verlorenes Gerät, eine Deinstallation oder veränderte biometrische Einrichtung kann zu dauerhaftem Datenverlust führen. Teilen eines PDF/CSV ist optional, aber eine unverschlüsselte Kopie kann durch Dritte lesbar sein. Betreiber hat keine Hintertür und kann lokale Daten/Schlüssel nicht wiederherstellen.
