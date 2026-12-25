import sherpa_onnx, soundfile as sf, numpy as np, subprocess, re, sys
r=sherpa_onnx.OfflineRecognizer.from_whisper(encoder="w/sherpa-onnx-whisper-small/small-encoder.int8.onnx",decoder="w/sherpa-onnx-whisper-small/small-decoder.int8.onnx",tokens="w/sherpa-onnx-whisper-small/small-tokens.txt",language="vi",task="transcribe",num_threads=4)
a,sr=sf.read("user.wav",dtype="float32")
log=subprocess.run(["ffmpeg","-i","user.wav","-af","silencedetect=noise=-35dB:d=0.3","-f","null","-"],capture_output=True,text=True).stderr
cuts=[(float(s)+float(e))/2 for s,e in zip(re.findall(r"silence_start: ([\d.]+)",log),re.findall(r"silence_end: ([\d.]+)",log))]
t=0; dur=len(a)/sr
while t<dur-0.5:
    c=[x for x in cuts if t+1<x<=t+20]
    e=c[-1] if c else min(dur,t+20)
    if dur-t<=20: e=dur
    st=r.create_stream(); st.accept_waveform(sr,a[int(t*sr):int(e*sr)]); r.decode_stream(st); print(round(t,1),round(e,1),st.result.text); t=e
