#!/bin/bash
# batch.sh "name=script args" ...  runs up to four at once, each at most 58 s, and prints the end of each. No spaces inside JSON args.
cd "$(dirname "$0")"; O=${OUT:-/tmp/rtg-test}; mkdir -p "$O"
for x in "$@"; do n=${x%%=*}; c=${x#*=}; (timeout 58 node $c > "$O/o_$n.txt" 2>&1; echo "exit $?" >> "$O/o_$n.txt") & done; wait
for x in "$@"; do n=${x%%=*}; echo "== $n"; tail -c "${LEN:-500}" "$O/o_$n.txt"; done
