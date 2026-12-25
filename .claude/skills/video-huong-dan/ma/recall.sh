cd /tmp/claude-0/s/916570603297/scratchpad/vid/w2; for n in $@; do echo "== $n"; bash run.sh < rec/$n.js | cut -c1-400; echo; done; echo ALLDONE
