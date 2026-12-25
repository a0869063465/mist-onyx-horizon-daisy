cd /tmp/claude-0/s/916570603297/scratchpad/vid/w2
ffmpeg -v error -y -framerate 30 -i out/f%05d.jpg -i mix.wav -vf "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p" -c:v libx264 -preset slow -crf 20 -maxrate 7M -bufsize 14M -profile:v high -color_primaries bt709 -color_trc bt709 -colorspace bt709 -color_range tv -c:a aac -b:a 192k -ar 48000 -shortest -movflags +faststart $1
ffprobe -v error -show_entries stream=codec_name,width,height,pix_fmt,r_frame_rate,color_space,color_range,duration -show_entries format=size,duration -of compact $1
