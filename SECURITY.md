# Sicherheit

**0.1.0 ist ein nicht freigegebener Entwicklungsstand. Bitte nur mit synthetischen Testdaten verwenden.**

Sicherheitsrelevante Beobachtungen bitte vertraulich und ohne Gesundheitsdaten, echte Messwerte, Zugangsdaten, Datenbankdateien oder Schlüssel melden. Bis ein verantwortlicher öffentlicher Projektaccount und privater Meldeweg eingerichtet sind, gibt es keinen etablierten Security-Reporting-Kanal. Keine sensiblen Details in öffentliche Issues stellen.

Architektur, Risiken und Release-Gates:
- [Threat Model](docs/THREAT_MODEL.md)
- [Privacy Architecture](docs/PRIVACY_ARCHITECTURE.md)
- [Backup/Restore Plan](docs/security/BACKUP_RESTORE.md)

Die simulierten Tests decken Kontrollfluss und Fehlerpfade ab. Sie beweisen nicht die tatsächliche native Verschlüsselung oder Betriebssystem-Sicherheit. Native Abnahme, OS-Backup-Ausschluss, sichere temporäre Dateibehandlung und Rückkehr aus Sperr-/Hintergrundsituationen sind Release-Blocker.
