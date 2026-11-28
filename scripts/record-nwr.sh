#!/bin/zsh
# Record one nonword stimulus (PRD §8.1: a person records them; TTS did not pass /nwr).
#
#   zsh scripts/record-nwr.sh nwr1          record a take, play it back, score it with /nwr
#   zsh scripts/record-nwr.sh nwr1 keep     install the latest take as public/audio/stimuli/nwr/nwr1.mp3
#   zsh scripts/record-nwr.sh mics          list microphones
#
# Env: MIC="<device name>" (default "MacBook Pro Microphone"), IN=<file> to use an existing recording
# (e.g. a Voice Memo) instead of the microphone, SCORING_URL (default http://localhost:8000).
set -e
REPO=${0:A:h:h}
TAKES=${TMPDIR:-/tmp}/echo-nwr-takes
mkdir -p $TAKES
id=$1
if [[ $id == mics ]]; then
  ffmpeg -hide_banner -f avfoundation -list_devices true -i "" 2>&1 | sed -n '/audio devices/,$p' | sed 's/.*\] //' | grep -v "^Error"
  exit 0
fi
[[ $id == nwr[0-8] ]] || { echo "usage: zsh scripts/record-nwr.sh nwr0..nwr8 [keep] | mics"; exit 1; }
read word phones syll < <(python3 -c "
import json
i = {x['id']: x for x in json.load(open('$REPO/content/items.json'))['nwr']}['$id']
out, cur = [], ''
for p in i['phones']:
    cur += p
    if p in 'aeiou': out.append(cur); cur = ''
print(i['text'], ' '.join(i['phones']).replace(' ', '_'), '-'.join(out))")
phones=${phones//_/ }

if [[ $2 == keep ]]; then
  [[ -f $TAKES/$id.mp3 ]] || { echo "no take for $id yet: run without 'keep' first"; exit 1; }
  mkdir -p $REPO/public/audio/stimuli/nwr
  cp $TAKES/$id.mp3 $REPO/public/audio/stimuli/nwr/$id.mp3
  echo "installed $id ($word). After all nine: pnpm build, restart pnpm start."
  exit 0
fi

if [[ -z $IN ]]; then
  mic=${MIC:-MacBook Pro Microphone}
  echo "\n  Say:  ${(U)word}   ($syll)   even stress, ~4 syllables per second, falling tone\n  mic: $mic\n"
  for n in 3 2 1; do print -n "$n… "; sleep 0.7; done
  echo "SPEAK"
  ffmpeg -v error -y -f avfoundation -i ":$mic" -t 2.5 -ac 1 -ar 44100 $TAKES/raw.wav || { echo "\nrecording failed: check the mic name (zsh scripts/record-nwr.sh mics) and the terminal's microphone permission"; exit 1; }
  IN=$TAKES/raw.wav
fi

# Trim silence at both ends, normalise loudness, 150 ms lead-in so the first consonant is never clipped.
ffmpeg -v fatal -y -i $IN -af "silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.05,areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.1,areverse,asetpts=N/SR/TB,loudnorm=I=-18:TP=-2,aresample=44100,adelay=150" -ac 1 -ar 44100 -b:a 128k $TAKES/$id.mp3
dur=$(ffprobe -v error -show_entries format=duration -of csv=p=0 $TAKES/$id.mp3)
peak=$(ffmpeg -hide_banner -i $IN -af volumedetect -f null - 2>&1 | sed -n 's/.*max_volume: \(.*\) dB/\1/p')
[[ ${peak%.*} -lt -30 ]] && echo "  warning: very quiet input (peak $peak dB): wrong mic, or muted?"
afplay $TAKES/$id.mp3 || true

if r=$(curl -s -m 10 -F "audio=@$TAKES/$id.mp3;type=audio/mpeg" --form-string "target=$phones" ${SCORING_URL:-http://localhost:8000}/nwr); then
  echo "$r" | python3 -c "import json,sys; r=json.load(sys.stdin); print(f\"  $id: ${dur:0:4}s · heard [{' '.join(r['recognized'])}] · ppc {r['ppc']} · {'suggest correct' if r['suggestedCorrect'] else 'suggest incorrect'}\")"
else
  echo "  $id: ${dur:0:4}s · /nwr not reachable (start the scoring service for the check; the take is still saved)"
fi
echo "  happy? → zsh scripts/record-nwr.sh $id keep     (otherwise run it again)"
