#!/usr/bin/env bash
# Record the bookshelf stories (150 picture books) in the app's voice, in Google Cloud Shell — one paste per language.
# These are the OPTIONAL story-voice downloads (www/bm-bookvoice.js): parents download them per book or all at once.
#
# Paste this in https://shell.cloud.google.com (signed in to the Google project that makes the clips):
#   Indonesian first:
#     cd ~ && { [ -d babymo-app/.git ] || gh repo clone roisa/babymo-app; } && cd babymo-app && git checkout -q main && git pull -q && bash tools/voice/make-book-voices.sh id
#   then English:
#     cd ~ && cd babymo-app && git checkout -q main && git pull -q && bash tools/voice/make-book-voices.sh en
#
# It works in batches of 15 books and pushes the branch voice-books-<lang> after every batch, so nothing is lost
# if Cloud Shell disconnects: paste the same line again and it carries on where it stopped.
# About 2,800 clips / 265,000 characters per language (inside the text-to-speech free monthly characters for the
# Chirp 3 HD voices — check the quota page if unsure). Only 1 clip in 40 is checked with speech-to-text
# (CHECK_EVERY=40; 0 = no check) so the free speech-to-text minutes are enough.
set -euo pipefail
L="${1:-}"
case "$L" in id|en) ;; *) echo "Usage: bash tools/voice/make-book-voices.sh id|en"; exit 1 ;; esac
cd "$(dirname "$0")/../.."
if ! gh auth status >/dev/null 2>&1; then
  echo "▶ Sign in to GitHub (choose HTTPS, then follow the link):"
  gh auth login -h github.com -p https -w
fi
gh auth setup-git >/dev/null 2>&1 || true
echo "▶ Project: $(gcloud config get-value project 2>/dev/null)"
gcloud services enable texttospeech.googleapis.com speech.googleapis.com >/dev/null
LOGIN="$(gh api user -q .login 2>/dev/null || echo babymo)"; UID_="$(gh api user -q .id 2>/dev/null || echo 0)"
G=(-c user.name="$LOGIN" -c user.email="${UID_}+${LOGIN}@users.noreply.github.com")
BR="voice-books-$L"
git fetch -q origin
if git ls-remote --exit-code --heads origin "$BR" >/dev/null 2>&1; then
  echo "▶ Carrying on with $BR (clips made earlier are kept)"
  git checkout -q -B "$BR" "origin/$BR"
  git "${G[@]}" merge -q --no-edit origin/main >/dev/null 2>&1 || { echo "Could not merge main into $BR — tell Claude."; exit 1; }
else
  git checkout -q -B "$BR" origin/main
fi
python3 tools/voice/gen-books.py --lang "$L" --test
NB="$(python3 tools/voice/gen-books.py --batches)"
for i in $(seq 1 "$NB"); do
  python3 tools/voice/gen-books.py --lang "$L" --batch "$i" --check-every "${CHECK_EVERY:-40}"
  git "${G[@]}" add www/bookvoice tools/voice/check-books.json 2>/dev/null || git "${G[@]}" add www/bookvoice
  if ! git diff --cached --quiet; then
    git "${G[@]}" commit -q -m "Story voices ($L): batch $i of $NB"
    for t in 1 2 3 4; do git push -q -u origin "$BR" && break; echo "   push failed, retrying…"; sleep $((t * 5)); done
    echo "✔ batch $i/$NB pushed"
  fi
done
echo ""
echo "✅ Done — every book in '$L' has its voice. Pushed branch: $BR"
echo "   Tell Claude: \"pushed $BR\""
