exec(open('asr2.py').read().split("t=0; dur")[0])
pts=[0]+cuts+[len(a)/sr]
for s,e in zip(pts,pts[1:]):
    st=r.create_stream(); st.accept_waveform(sr,np.concatenate([a[int(s*sr):int(e*sr)],np.zeros(sr//2,dtype='float32')])); r.decode_stream(st); print(round(s,2),round(e,2),st.result.text)
