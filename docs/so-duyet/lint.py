import re,json,collections,sys
s=open('docs/so-duyet/index.html').read()
i=s.index('const SUMMARIES')
j=s.index('{',i)
d=0;k=j
while True:
    c=s[k]
    if c=='{':d+=1
    elif c=='}':
        d-=1
        if d==0:break
    k+=1
S=json.loads(s[j:k+1])
tag=re.compile(r'\{(\w+)\|([^}]*)\}')
col=collections.defaultdict(lambda:collections.defaultdict(list))
plain=collections.defaultdict(list)
for cid,e in S.items():
    for ln in e['lines']:
        if ln.startswith('##'):continue
        for m in tag.finditer(ln): col[m.group(2).lower()][m.group(1)].append(cid)
        rest=tag.sub('\x00',ln)
        for ph in set(col):pass
        plain[cid].append(rest)
print('== cùng cụm khác màu')
for ph,c in col.items():
    if len(c)>1:print(ph,{k:len(v) for k,v in c.items()})
print('== cụm đã tô ở chỗ này nhưng để thường ở chỗ khác')
for ph,c in col.items():
    if len(ph)<4:continue
    for cid,rests in plain.items():
        for r in rests:
            if ph in r.lower():print(f'  "{ph}" ({list(c)[0]}) thường ở {cid}: ...{r[max(0,r.lower().index(ph)-20):r.lower().index(ph)+len(ph)+10]}...')
print('== từ khoá game để thường')
W=['đối thủ','kẻ địch','mục tiêu','tất cả','nội tại','bất lợi','khống chế','giải trừ','vĩnh viễn','hiệu ứng','trên sân','trên tay','hàng chờ','bộ bài','triệu hồi','rút','bỏ','hiến tế','tiêu hao','sát thương','công','thủ','máu','mana','lượt','lần','đồng minh','quái thú','người chơi','lá bài','tích luỹ','khoá','tiến hoá','hồi']
for cid,rests in plain.items():
    for r in rests:
        for w in W:
            for m in re.finditer(r'(?<![\wà-ỹ])'+w+r'(?![\wà-ỹ])',r,re.I):
                print(f'  {cid}: "{w}" ...{r[max(0,m.start()-25):m.end()+15]}...')
