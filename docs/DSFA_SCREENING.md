# Datenschutz-Folgenabschätzung: Vorprüfung und offene Aufgaben

**Arbeitsstand 21.12.2026. Keine abgeschlossene DSFA, keine Rechtsfreigabe.** Die DSGVO Art. 35 verlangt bei voraussichtlich hohem Risiko insbesondere unter bestimmten Verarbeitungsbedingungen eine DSFA. Ob die Maintainer bei rein persönlicher Offline-Nutzung überhaupt Verantwortliche für bestimmte lokale Vorgänge sind, ist pro Vorgang zu beurteilen. Dieser Entwurf empfiehlt vor einer echten Pilot-/Praxisnutzung eine vollständige, dokumentierte Risikobewertung und Prüfung nach der relevanten Aufsichtsbehördenliste. Keine Patiententestdaten im bisherigen Entwicklungsprozess.

## 1. Vorgänge und Rollen

| Vorgang | Daten / Betroffene | Mögliche Rolle, Rechtsgrundlage zu klären |
|---|---|---|
| Nutzer erfasst persönliche Gesundheitsdaten in einer Offline-App | Gewichts-/Vitalwerte, Ernährung, Medikamente, Notizen usw.; potenziell vulnerable Gruppen, langfristige Historie | Ausschließlich persönliche/private Tätigkeit der Nutzer:innen kann unter Art. 2 Abs. 2 lit. c DSGVO fallen. Das spricht nicht automatisch Betreiber/Entwickler von Pflichten frei: Zwecke und wesentliche Mittel sowie tatsächliche Verarbeitungen/Externeinbindungen je Vorgang prüfen (Art. 4 Nr. 7, EDPB-Leitlinie). Betreiber hat konzeptionell keinen Zugriff auf Tagebuchwerte. |
| App-Website / Download | IP, User Agent, technische Zugriffsdaten, ggf. Plattformkonto | Website-Verantwortlichkeit und Hosting-Anbieter/Verträge/Protokolle klären; ggf. Art. 6 Abs. 1 lit. f für technische Sicherheit mit Interessenabwägung, ggf. b für angeforderte Dienstleistung. Keine optionalen Tracker. Hosting-Drittlandtransfers und DPA prüfen. |
| Feedback / GitHub / E-Mail | Nutzer gibt freiwillig Text/Kontaktdaten ein | Projektbetreiber und Plattformanbieter je Verarbeitung; keine medizinischen Angaben anfordern. Minimaler Support, klare Zwecke/Fristen/Löschweg; versehentlich erhaltene sensible Daten vertraulich handhaben, keine öffentlichen Diskussionen. |
| Nutzer exportiert/teilt Bericht | Selbst ausgewählte Gesundheitsdaten | Nutzer entscheidet, Praxis/Share-Anbieter sind ggf. eigenständig verantwortlich. Praxis klärt Rechtsgrundlagen (z. B. Art. 6, Art. 9 Abs. 2 lit. h und Abs. 3, § 22 BDSG nur soweit Voraussetzungen tatsächlich erfüllt, ärztliche Schweigepflicht). Kein automatischer Betreiber-/Praxiszugriff. |
| Optionaler externer Barcode-Dienst | Barcode/IP etc., eventuell Rückschluss auf Kaufabsicht | Zweck und Rollen getrennt; Externeinbindung nur aktiv, minimal, transparent, Rechtsgrundlage und Empfänger/Transfers klären; keine persönlich zugeordneten Tagebuchwerte. |
| Optionale HealthKit-/Health Connect-/Kamera-Integrationen | zusätzliche sensible Daten | Vor Implementierung erneute Bewertung; OS-Berechtigung ist nicht automatisch DSGVO-Einwilligung; zusätzliche Information und Rechtsgrundlage erforderlich, falls Verantwortliche personenbezogene Daten verarbeiten. |
| Forschungs-/Praxis-Pilot | Potenziell echte Patientendaten, Nutzungs-/Ergebnisdaten | Noch nicht genehmigt; keine reale Erhebung aus Entwicklungsprojekt. Träger, Studienzweck, Einwilligung, Ethik, Verantwortlichkeit, Art. 28/26/9 und DSFA vorher schriftlich klären. |

## 2. Rechtsrahmen / technische Gestaltung

- Art. 5 DSGVO: fest begrenzte Zwecke, keine unnötigen Felder, nachvollziehbare Rohwerte, Nutzerlöschung, Vertraulichkeit, Rechenschaftspflicht und klar definierte Fristen. Gesundheitstagebuch ist eine Kategorie besonderer personenbezogener Daten Art. 9. Wo Betreiber verantwortlich ist, Art. 6 Rechtsgrundlage **und** separater Ausnahmetatbestand Art. 9 Abs. 2 erforderlich (z. B. freiwillige ausdrückliche informierte Einwilligung, falls geeignet; kein pauschaler Art. 9-Freibrief durch kostenlose App). § 22 BDSG stellt spezifische, bedingte Erlaubnistatbestände, keine blanket exemption für beliebige Entwickler bereit.
- Art. 12–22: verständliche Hinweise, Kontakt, Auskunft/Berichtigung/Löschung, ggf. Einschränkung/Übertragbarkeit/Widerspruch, Widerruf und keine heimliche Identifikation. Bei ausschließlich lokalem Speicher kann der Betreiber die Einträge technisch nicht auslesen. In-App-Funktion für Nutzerexport und Löschen; Auskunft über getrennte Website-/Supportdaten dennoch ermöglichen. Kein unnötiges Einsammeln der Gesundheitsdaten zur Bearbeitung eines Ersuchens.
- Art. 25/32: datenschutzfreundliche Defaults (ohne Konto, lokale Verschlüsselung, kein Upload, minimale Berechtigungen), restriktiver Key-Zugriff, Exportwahl und Releaseprüfung; Verfügbarkeit und Wiederherstellung sind auch Datenschutz/Security-Themen. Datenverlustwarnung und Backup-Roadmap.
- Art. 35: dokumentierte Bewertung von Risiken, Notwendigkeit und Verhältnismäßigkeit; die DSFA ist kein bloßes Kästchen. Art. 36 prüfen, falls hohe Restrisiken nicht mit Maßnahmen gemindert werden können. Art. 33/34 Melde- und Benachrichtigungspflichten im anwendbaren Fall organisieren.
- TDDDG § 25: Speicherung/Endgerätezugriff grundsätzlich Einwilligung, Ausnahmen u. a. für unbedingt erforderliche Funktion eines ausdrücklich gewünschten Dienstes. Ob lokale Kerneinträge/Schlüssel-/Einstellungen im konkreten Anwendungsfall hierunter fallen, juristisch prüfen; keine Tracking-Cookies/SDKs einführen. Externe Dienste separat. DDG § 5: Anwendbarkeit und erforderliche Anbieterinformation für Website/App klären; kostenlose Selbstbezeichnung ist kein abschließender Anwendbarkeitsnachweis.

## 3. Screening hoher Risiken

| Prüfkriterium | Aktueller Befund |
|---|---|
| Besonders sensible Daten | **Ja** – Gesundheitsdaten, Notizen und ggf. Medikation. |
| Regelmäßige, umfangreiche Erfassung über Zeit | **Ja** – persönliches Tagebuch, potenziell lange Historien. Umfang eines Betreiber- oder Praxis-Systems wäre gesondert zu prüfen; bewusst keine zentrale Sammlung. |
| Vulnerable Betroffene | **Potenziell** – Menschen mit Gesundheitsproblemen bzw. eingeschränkter Technikkompetenz, freiwillige Nutzung. Keine Kinderzielgruppe. |
| Automatische Entscheidungen mit rechtlicher/ähnlich erheblicher Wirkung oder Profiling | **Nicht vorgesehen** – deskriptive Anzeige; keine medizinischen Entscheidungen. Jede spätere algorithmische Gesundheitsauswertung löst Reassessment aus. |
| Datensätze kombiniert / Datenübertragung / Verarbeitung in großem Umfang | **Nein als Kernarchitektur / unbestimmt bei optionalen Ausbaustufen**; externe Plattformen und Exporte separat. |
| Neue Technik, Datenverlust, Diskriminierung/Stigmatisierung bei Offenlegung | **Ja als Schutzrisiko** – native mobile Schlüsselverwaltung, Backup-Ausschlüsse, Gesundheitsinformationen im Fehlerfall. |
| Betroffenenfreiheit | Nutzer kann Papier nutzen, kein Zwang zur App, jederzeit freiwilliger Export bzw. Löschung. In Praxen sicherstellen, dass Empfehlung nicht faktisch Pflicht wird. |

**Vorläufige Schlussfolgerung:** Datenschutzrisiko je nach realem Verarbeitungskontext potenziell hoch; nicht durch Offline-First automatisch niedrig. Vor Realdaten-Nutzung mindestens eine vollständige dokumentierte DSFA mit geklärter Verantwortlichkeit, Maßnahmennachweisen und Risikofreigabe bzw. eine fachlich belastbare Entscheidung zur gesetzlichen Erforderlichkeit. Insbesondere vor optionaler automatisierter Überwachung, zentraler Verarbeitung oder Forschung wiederholen. Keine Veröffentlichung als geprüftes Datenschutzprodukt.

## 4. Nächste Schritte und Abschlussbedingungen

1. Rechtlich verantwortliche Stelle/Träger und tatsächliche Dienste je Verarbeitung festlegen; Datenschutzbeauftragte(n)-Pflicht und Aufsichtsbehörde prüfen. Website-Provider, GitHub, Mail/Support, Drittlandtransfers, Verträge und Retention schriftlich klären.
2. Tatsächliches Release-Manifest/SDK-Inventar, Datentypen, Zugriffe, Aufbewahrung, Einwilligungen und Netzströme als Verzeichnis der Verarbeitungstätigkeiten soweit anwendbar erfassen. Art.-13/14-Hinweise und Betroffenenrechte vervollständigen. Keine personenbezogenen Kontaktdaten des Maintainers ohne Zustimmung im Repo.
3. Schutzbedarf gegen Vertraulichkeit, Integrität und Verfügbarkeit bewerten, Wahrscheinlichkeit/Schaden je Szenario aus Threat Model quantifizieren. Nutzerperspektive/Barrierefreiheit einbeziehen. Maßnahmen auf echten Geräten prüfen, nicht nur Code.
4. Kein hoher unbehandelter Restrisikobefund, formale dokumentierte Entscheidung der Verantwortlichen, fachliche unabhängige Prüfung und ggf. Konsultation zuständiger Aufsicht. Versionierte Neubewertung bei Feature-/Release-/Provider-/Zweckänderungen.

## Offizielle Quellen (eingesehen 21.12.2026)

- [DSGVO – Verordnung (EU) 2016/679, insbesondere Art. 2, 4–9, 12–22, 25, 30, 32–36](https://eur-lex.europa.eu/eli/reg/2016/679/oj/deu)
- [EDPB Leitlinien 07/2020 zum Verantwortlichen/Auftragsverarbeiter](https://www.edpb.europa.eu/documents/guideline/guidelines-072020-on-the-concepts-of-controller-and-processor-in-the-gdpr_en)
- [BDSG § 22](https://www.gesetze-im-internet.de/bdsg_2018/__22.html), [TDDDG § 25](https://www.gesetze-im-internet.de/ttdsg/__25.html), [DDG § 5](https://www.gesetze-im-internet.de/ddg/__5.html)
- [DSK Liste von Verarbeitungsvorgängen nach Art. 35 Abs. 4](https://www.datenschutzkonferenz-online.de/media/ah/20181017_ah_DSK_DSFA_Muss-Liste_Version_1.1_Deutsch.pdf); konkrete örtlich und sektoral einschlägige aktuelle Liste und Praxis/Leitlinien vor Freigabe prüfen.
