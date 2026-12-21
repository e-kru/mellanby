# Google Play — Pilot and publication checklist

**Status: development prototype, not approved for real health data.**
The first goal is a technically valid Android build and a restricted test download. An app listing, internal sharing/test or production rollout is not proof of clinical or security readiness.

## 1. Build

- The public project's Native compilation workflow uses standard hosted GitHub Actions runners to compile an Android APK and AAB. Initial artifacts are compilation tests only, not a Play-signed release. No signing secrets are committed.
- Expo SDK 58's documented default target SDK 36 meets Google Play's December 2026 target-API requirement for ordinary new apps (Android 16). Verify the generated manifest/Gradle configuration and current Console requirement rather than assuming it.
- Review dependency versions and commit a working lockfile. Run automated tests; install test builds on actual representative Android phones. Validate data storage encryption, authentication, backup exclusion, screen switching, database/CSV/PDF, deletion, locking, large-font and TalkBack behavior.
- For a real Play upload, generate a unique **upload key** and keep its private keystore securely outside the public repository. Use Play App Signing. Do not upload the debug/test-signed artifact and never publish passwords/keystores.
- Generate a release AAB signed with the protected upload key; assign monotonically increasing versionCode; verify its signature.

## 2. Play Console account and application

- Confirm the actual account owner/operator, account type, identity and contacts. Registration (if no account exists) involves Google's developer agreement, a one-time US$25 fee, identity verification and applicable device/account verification. Only the owner accepts terms/pays.
- Create the app as **free**, default language German, name mellanby (working brand pending final clearance), with country availability chosen by the operator. Do not represent university affiliation, medical-device certification, DiGA status or therapeutic claims.
- The package identifier currently proposed is `org.mellanby.app`; confirm final ownership/availability before initial upload. The package name and free/paid status have important long-term consequences.
- Finish all Play Console declarations accurately, including Health apps, Data safety, age/content rating, app access, ads, target audience, and applicable reviews. The local-only intended architecture is not evidence that the final binary transmits nothing—verify build network behavior.

## 3. Listing materials and privacy

Draft listing, subject to operator/security/regulatory review:

- Title: mellanby
- Short description: „Dein persönliches Tagebuch für Gewicht, Blutdruck und Alltag.“
- Long description: „mellanby hilft dir dabei, deine selbst erfassten Gesundheitswerte und Alltagsgewohnheiten übersichtlich zu dokumentieren. Gewicht, Blutdruck, Mahlzeiten, Getränke und Bewegung können lokal festgehalten werden. Du entscheidest, welche Angaben du im Arztgespräch teilen möchtest. Ohne Abonnement und Pflichtkonto. mellanby ist ein Dokumentationswerkzeug und kein Ersatz für ärztliche Beratung, Diagnose oder Therapie.“
- Use the original logo and **actual screenshots from the tested Android build**, not concept mockups. Final raster assets and listing graphics must meet current Console specifications.
- Public, accessible privacy policy URL with actual operator and contact; the same information in the app. Existing PRIVACY.md is a draft and requires verification, no placeholders in public policy. Data safety and Health declaration must reflect actual tested behavior and relevant Google policies.
- Name check, launch compliance, website imprint/privacy and independent security/accessibility/regulatory evaluation before production.

## 4. Testing tracks

- Internal test (limited authorized testers, synthetic data only) is the immediate Play Store milestone. It needs a functioning properly signed AAB and Play Console account.
- For personal developer accounts created after 13 November 2023, Google's production-access rules require a closed test with at least 12 continuously opted-in testers for 14 days; apply for production access after meeting the condition. Do not enroll people or claim testing on their behalf. Recruit real testers and document findings.
- Public availability is subject to Google's review, release gates, security checks, accurate declarations, operator verification and final naming. No public production rollout until completed.

Official references checked 21 December 2026:
- https://support.google.com/googleplay/android-developer/answer/6112435
- https://support.google.com/googleplay/android-developer/answer/14151465
- https://support.google.com/googleplay/android-developer/answer/11926878
- https://support.google.com/googleplay/android-developer/answer/14738291
- https://support.google.com/googleplay/android-developer/answer/9842756
- https://docs.expo.dev/versions/latest/

## 5. Prepared graphics & local upload signing

- `apps/mobile/assets/icon.png` and `adaptive-foreground.png` are the original brand rasterized for the Expo launcher setup. `design/store/play-icon.png` (512×512) and `play-feature.png` (1024×500) are ready for a draft listing. Store screenshots must still come from a tested real Android build.
- `design/render-store-assets.swift` reproduces these graphics on macOS; generated images are tracked.
- The account owner should generate a private upload key in an operator-controlled secure folder, with the password stored in a password manager. From a normal interactive terminal (outside this repository), for example:

  ```sh
  umask 077
  keytool -genkeypair -v -keystore /path/to/secure/mellanby-upload.p12 -storetype PKCS12 -alias mellanby-upload -keyalg RSA -keysize 2048 -validity 10000
  ```

  Use the actual operator identity for the certificate and keep protected backups. No keystore or password should be committed or sent to the public runner.
- Once a **genuinely unsigned** release AAB has been generated and validated, use `scripts/sign-play-bundle.sh /path/unsigned.aab /path/to/secure/mellanby-upload.p12 mellanby-upload /path/signed.aab`. This prompts interactively and verifies the signature. The initial CI compilation artifact may be debug-signed; do **not** upload it or attempt to add a second signer. Generate an unsigned release bundle with the validated native Gradle configuration (no debug signing config applied to the release build), then sign locally.
- The Play Console workflow starts with the account registration, identity and device verification. After creating the free app, configure Play App Signing, upload the signed AAB to the internal track, add only authorized testers, and send its private opt-in link. A public Play Store release is a separate later review.
