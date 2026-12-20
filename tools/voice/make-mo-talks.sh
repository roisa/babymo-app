#!/usr/bin/env bash
# Record Mo's new spoken lines in Google Cloud Shell — one paste, no other steps.
# Covers everything Mo says that has no recorded clip yet: the start-screen line of every game,
# the hints read aloud, "Siapa yang mau main?" and the level-up suggestions.
# Also the 15 bedtime picture books (Dreamtime "Cerita malam ini"): their title, pages and questions.
# It signs in to GitHub if needed, gets the latest app, makes only the missing clips
# (tools/voice/cloudshell.sh lines: Google TTS, the app's usual voice, checked with speech-to-text)
# and pushes a voice-clips-… branch. Then tell Claude the branch name.
#
# Paste this in https://shell.cloud.google.com (signed in to the Google project that makes the clips):
#   cd ~ && { [ -d babymo-app/.git ] || gh repo clone roisa/babymo-app; } && cd babymo-app && git pull -q && bash tools/voice/make-mo-talks.sh
set -euo pipefail
cd "$(dirname "$0")/../.."
if ! gh auth status >/dev/null 2>&1; then
  echo "▶ Sign in to GitHub (choose HTTPS, then follow the link):"
  gh auth login -h github.com -p https -w
fi
gh auth setup-git >/dev/null 2>&1 || true
git fetch -q origin && git checkout -q main && git pull -q
N="$(python3 -c 'import json,os;print(sum(1 for x in json.load(open("tools/voice/clips-lines.json")) if not os.path.exists("www/voice/"+x["id"]+".mp3")))')"
if [ "$N" = "0" ]; then echo "✅ Every spoken line already has a recorded clip — nothing to do."; exit 0; fi
echo "▶ $N spoken lines (Indonesian + English) still use the phone's voice. Recording them now…"
bash tools/voice/cloudshell.sh lines
