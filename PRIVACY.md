# Datenschutz bei mellanby

**Entwurf für den Entwicklungsstand vom 21. Dezember 2026 – keine finale Datenschutzerklärung.** mellanby befindet sich in Entwicklung und ist ohne Sicherheits- und Datenschutzfreigabe nur mit erfundenen Testdaten zu verwenden. Die Betreiberidentität, Kontaktangaben, zuständige Aufsichtsbehörde, Website-/Hostingdaten und anwendbare Rechtsgrundlagen müssen vor einer öffentlichen Produktfreigabe ergänzt und geprüft werden.

## Deine Aufzeichnungen bleiben unter deiner Kontrolle

mellanby soll dir helfen, eigene Gesundheitsaufzeichnungen freiwillig und lokal auf deinem Smartphone zu führen. Es ist kein Arztbesuch, keine Diagnose, keine Therapie und keine App auf Rezept. Du brauchst kein Benutzerkonto. Der App-Quellcode wird offen entwickelt. Es sind keine Werbung, kein Datenverkauf und kein zentraler Server für dein Tagebuch vorgesehen.

Je nach verwendeten Funktionen können sensible Informationen verarbeitet werden, beispielsweise Gewicht, Blutdruck, Puls, Ernährung, Bewegung, Trinkmenge, Medikamente, Stimmung, Zeitpunkte und Notizen. Du entscheidest, welche Angaben du eingibst. Entwickler:innen sollen deine Tagebucheinträge nicht sehen oder online erhalten. Die Umsetzung verwendet eine lokal verschlüsselte Datenbank, deren Schlüssel an eine durch das Betriebssystem geschützte biometrische Entsperrung gebunden ist. Native Gerätesicherheit und verschlüsselte Speicherung müssen für die veröffentlichte App nachgewiesen sein. mellanby speichert keine Gesichtsbilder oder Fingerabdrücke für die Entsperrung. Diese prüft dein Smartphone.

## Speicherung und Verlust

Ziel sind lokale Daten ohne automatische Cloud-Sicherung. Der Ausschluss von OS-Backups ist noch auf Geräten zu prüfen. Du musst mit dauerhaftem Datenverlust rechnen, wenn das Handy verloren geht, defekt ist, die App entfernt wird oder sich biometrische Einstellungen ändern. Die Entwickler:innen haben weder einen zentralen Schlüssel noch eine Hintertür, um dein Tagebuch wiederherzustellen. Ein vollständiger verschlüsselter Gerätewechsel ist noch nicht verfügbar.

Du kannst Einträge ändern und löschen. Eine vollständige lokale Löschung soll Datenbankschlüssel, DB und zugehörige lokale DB-Dateien entfernen. Bereits geteilte oder von dir außerhalb der App gespeicherte Dateien kann mellanby nicht zurückholen. Die Funktion ist in der fertigen App noch auf echten Geräten zu testen.

## Arztbericht, Export und Freigabe

Du entscheidest, ob du später einen Bericht erzeugst, welche Daten er enthält und ob du ihn einer anderen Person zeigst, ausdruckst oder in einer anderen Anwendung speicherst. Es gibt keine automatische Verbindung zu ärztlichen Praxen oder Krankenkassen. Ein exportierter PDF-/CSV-Bericht kann sensible Informationen in lesbarer Form enthalten. Wenn du ihn über E-Mail, Messenger, eine Cloud oder eine andere App weitergibst, gelten für diese Kopie auch die Bedingungen des von dir gewählten Dienstes. Prüfe den Empfänger und gib nur weiter, was du teilen möchtest.

## Optionale externe Funktionen

Künftige optionale Produktsuchen oder Gesundheitsplattformen werden gesondert erklärt und sollen nur nach deiner aktiven Entscheidung aktiviert werden. Zum Beispiel kann bei einer externen Barcode-Suche ein Produktcode und technisch bedingt deine IP-Adresse zum Suchdienst übertragen werden; dein Tagebuch oder deine Fotos dürfen dabei nicht automatisch gesendet werden. Vor Aktivierung bestimmter Systemfunktionen fragt das Betriebssystem ggf. nach Berechtigungen. Die Kernfunktionen sind ohne Internet geplant. Kein automatischer Upload, keine versteckten Tracking- oder Werbe-Tools im Produkt. Release-Netzwerkprüfung steht noch aus.

## Website, Download und Feedback

Wenn du eine Website, App-Store-Angebote oder GitHub besuchst, verarbeitet der entsprechende Anbieter möglicherweise technische Verbindungsdaten (z. B. IP-Adresse) und bei einer Anmeldung Kontodaten. Solche externen Angebote sind vom lokalen Tagebuch zu unterscheiden. Die endgültige Website-Datenschutzerklärung muss den tatsächlich verwendeten Hoster, verantwortliche Stelle, Rechtsgrundlagen, Empfänger, Speicherfristen und etwaige internationale Datenübermittlungen nennen.

GitHub-Issues und Discussions sind in der Regel öffentlich. Bitte veröffentliche dort **keine Gesundheitswerte, Arztberichte, Medikamente, Fotos, Logs oder Zugangsdaten**. Feedback ist freiwillig; eine geöffnete E-Mail oder ein externes Formular überträgt nur den Inhalt, den du selbst versendest. Ein vertraulicher Sicherheitskontakt wird vor Produktfreigabe eingerichtet. Verzichte auch in Sicherheitsmeldungen auf echte Gesundheitsdaten.

## Deine Rechte

Soweit die Datenschutz-Grundverordnung anwendbar ist, können dir insbesondere Auskunft, Berichtigung und Löschung, Einschränkung, Datenübertragbarkeit, Widerspruch und Widerruf von Einwilligungen nach den jeweiligen gesetzlichen Voraussetzungen zustehen, ebenso das Recht, dich bei einer Datenschutzaufsichtsbehörde zu beschweren. Die lokale Architektur bedeutet, dass Entwickler:innen dein Tagebuch nicht zentral auslesen oder bearbeiten können. Rechte bezüglich tatsächlich empfangener Support-/Website-Daten sind davon unabhängig. Die verbindliche Kontaktmöglichkeit der verantwortlichen Stelle und zuständige Aufsichtsbehörde müssen vor dem öffentlichen Produktbetrieb angegeben werden. Verwende bis dahin nur synthetische Beispieldaten.

Technische Details: [Datenschutzarchitektur](docs/PRIVACY_ARCHITECTURE.md), [Datenflüsse](docs/DATA_FLOW.md), [Risiken](docs/THREAT_MODEL.md), [DSFA-Screening](docs/DSFA_SCREENING.md). Primärrechtliche Grundlage: [DSGVO](https://eur-lex.europa.eu/eli/reg/2016/679/oj/deu).
