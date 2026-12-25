cd /tmp/claude-0/s/916570603297/scratchpad/vid/w2; rm -f out/s_* m.jpg; node render.mjs shots $1; a=(); f=""; n=0; for t in ${1//,/ }; do a+=(-i out/s_$t.jpg); f+="[$n]scale=360:-1[a$n];"; n=$((n+1)); done
c=${2:-6}; l=""; for((i=0;i<n;i++)); do l+="$((i%c*360))_$((i/c*640))|"; f+=""; done; for((i=0;i<n;i++)); do f+="[a$i]"; done
ffmpeg -v error -y ${a[@]} -filter_complex "${f}xstack=inputs=$n:layout=${l%|}:fill=black" m.jpg
