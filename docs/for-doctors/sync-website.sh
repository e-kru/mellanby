#!/bin/sh
set -eu
cd "$(dirname "$0")/../.."
mkdir -p apps/website/materials
for file in print.css praxis-info.html patienten-info.html infokarte.html papierprotokoll.html beispielbericht.html; do
  cp "docs/for-doctors/$file" "apps/website/materials/$file"
done

for file in praxis-info patienten-info infokarte papierprotokoll beispielbericht; do
  cp "docs/for-doctors/$file.pdf" "apps/website/materials/$file.pdf"
done
