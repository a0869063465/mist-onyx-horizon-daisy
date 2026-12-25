exec(open('asr2.py').read().split("log=")[0])
s=float(sys.argv[1]); st=r.create_stream(); st.accept_waveform(sr,np.concatenate([a[int(s*sr):],np.zeros(sr,dtype='float32')])); r.decode_stream(st); print(st.result.text)
