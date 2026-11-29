#!/bin/zsh
# Record one benchmark file per speaker for services/scoring/bench_nwr.py.
#
#   zsh scripts/record-bench.sh speaker1        -> tmp/nwr-tests/speaker1.wav
#   zsh scripts/record-bench.sh speaker2
#
# The script shows one word at a time on a fixed beat while recording continuously:
# 9 nonwords in order, twice, then 6 deliberately wrong ones (24 words, about 70 s).
# Say each word once when it appears, then stay quiet until the next one.
# Env: MIC="<device name>" (default "MacBook Pro Microphone"; list: zsh scripts/record-nwr.sh mics),
#      BEAT=2.8 (seconds per word), DRY=1 (show the prompts without recording).
set -e
REPO=${0:A:h:h}
name=${1:?usage: zsh scripts/record-bench.sh <speaker-name>}
out=$REPO/tmp/nwr-tests/$name.wav
mkdir -p ${out:h}
[[ -e $out && -z $DRY ]] && { echo "$out exists; pick another name or delete it"; exit 1; }

correct=(lumi tiku nibu bulika tisanu makuli tunabiku nimakusa kubalitu)
wrong=(tika nibo bulita makuri kubatitu nimasuka)
words=($correct $correct $wrong)
beat=${BEAT:-2.8}
total=$(( ${#words} * beat + 3 ))

echo "Recording $name: ${#words} words, one every ${beat}s (about ${total%.*}s)."
echo "Say each word ONCE, evenly stressed, then stay quiet. The last 6 are deliberately WRONG: say them exactly as shown."
echo "Starting in 3 s…"; sleep 3

if [[ -z $DRY ]]; then
  ffmpeg -v error -y -f avfoundation -i ":${MIC:-MacBook Pro Microphone}" -t $total -ac 1 -ar 44100 $out &
  rec=$!
  sleep 1
fi

i=0
for w in $words; do
  i=$((i + 1))
  part="  "; (( i > 18 )) && part="✗ "
  print -n "\r\033[K  [$i/${#words}] ${part}${(U)w}"
  sleep $beat
done
print "\r\033[K  done, finishing…"
[[ -n $rec ]] && wait $rec
[[ -z $DRY ]] && echo "saved $out ($(ffprobe -v error -show_entries format=duration -of csv=p=0 $out | cut -c1-5)s). Next: cd services/scoring && .venv/bin/python bench_nwr.py --export-best"
