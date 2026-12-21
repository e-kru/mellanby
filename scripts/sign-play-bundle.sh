#!/usr/bin/env bash
# Sign a deliberately unsigned, verified Android App Bundle with the operator's
# protected upload key. Interactive password prompts; never put secrets in Git.
set -euo pipefail
if [[ $# -ne 4 ]]; then
  echo "Usage: $0 unsigned.aab /secure/path/upload.p12 alias output-signed.aab" >&2
  exit 2
fi
input=$1; key=$2; alias=$3; output=$4
[[ -f "$input" && -r "$key" && ! -e "$output" ]] || { echo 'Input/key must exist; output must be new.' >&2; exit 2; }
# Fail rather than add another signer to an already signed bundle.
if unzip -Z1 "$input" | grep -Ei '^META-INF/[^/]+\.(SF|RSA|DSA|EC)$' >/dev/null; then
  echo 'Bundle already contains signing material. Produce a genuinely unsigned AAB first.' >&2; exit 2
fi
unzip -tq "$input"
umask 077
jarsigner -keystore "$key" -storetype PKCS12 -signedjar "$output" "$input" "$alias"
verification=$(LC_ALL=C jarsigner -verify "$output")
printf '%s\n' "$verification"
[[ "$verification" == *'jar verified.'* ]] || { echo 'Signature verification failed; do not upload.' >&2; exit 1; }
keytool -printcert -jarfile "$output" | grep -E 'Owner:|SHA256:'
echo 'Signed AAB verified. Check certificate fingerprint, version, device tests and release gates before uploading.'
