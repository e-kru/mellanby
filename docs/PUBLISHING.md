# Veröffentlichung (noch nicht erfolgt)

Der lokale Git-Stand ist ein Entwicklungsprototyp. Die Veröffentlichung von Quellcode ist von einer App-Store-Freigabe zu unterscheiden: keine unvalidierte APK/IPA, keine DiGA-/Wirksamkeitsbehauptung und keine Patientenrekrutierung.

## GitHub

Nach verbindlicher Prüfung des Arbeitstitels und Berechtigung im vorgesehenen GitHub-Konto:

```bash
cd /path/to/mellanby
git status
gh auth status
gh repo create mellanby --public --source=. --remote=origin --push
```

Die Befehle setzen eine installierte GitHub CLI und authentifizierten Zugriff voraus. Repo-Slug prüfen und keine bestehende fremde oder eigene Repository-Historie überschreiben. Diese Befehle wurden im gesperrten Entwicklungsumfeld nicht erfolgreich ausgeführt.

## Erstes native Build

- Dependency-Installation, SDK-Versionen mit Expo überprüfen, Lockfile erstellen und committen.
- Native Android-/iOS-Dev-Builds ausschließlich mit synthetischen Daten abnehmen.
- Sicherheits-, Accessibility-, Export- und Rechts-Gates dokumentieren, dann signierte Release-Builds.
- Statische Website erst mit echten Downloadlinks und vollständigem Impressum/Datenschutz betreiben; die aktuell lokale Website ist ein Entwurf.
