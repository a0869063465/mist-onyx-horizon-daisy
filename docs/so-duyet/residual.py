#!/usr/bin/env python3
"""In phần chữ CÒN THƯỜNG (ngoài thẻ màu) của từng lá, để rà từng mảnh xem còn sót gì."""
import re,sys,json
s=open('docs/so-duyet/index.html').read()
ids=sys.argv[1:] or re.findall(r'^ "([a-z0-9-]+)": \{\n  "lines"',s,re.M)
STOP=set("và hoặc của cho khi nếu thì là có được bị nó này đó các mỗi một những để trên với sẽ mà rồi lên về từ trong ra vào khác nữa đã không còn cùng đúng ngay sau trước hết".split())
for k in ids:
    i=s.find(' "%s": {'%k)
    if i<0: continue
    j=s.index('\n },',i)
    body=re.search(r'"lines": \[(.*?)\n  \]',s[i:j],re.S).group(1)
    out=[]
    for line in re.findall(r'"((?:[^"\\]|\\.)*)"',body):
        if line.startswith('## '): continue
        t=re.sub(r'\{[a-z0-9]+\|[^}]*\}','§',line)
        frags=[f.strip(' ,.:;()') for f in t.split('§')]
        words=[f for f in frags if f and not all(w in STOP for w in f.lower().split())]
        if words: out.append(' | '.join(words))
    if out: print(k,'::',' // '.join(out))
