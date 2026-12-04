#!/usr/bin/env python3
"""Sinh src/lib/card-tags-data.ts từ sổ duyệt chữ lá: chỉ lá KHÔNG còn ghi chú 'chờ/đoán/chưa chắc'.
Dùng: python3 docs/so-duyet/gen_tags.py [--report]"""
import re,json,sys
s=open('docs/so-duyet/index.html').read()
i=s.index('SUMMARIES = {'); j=s.index('\n};',i)
S=json.loads(s[i+len('SUMMARIES = '):j+2])
cards=json.load(open(sys.argv[1] if len(sys.argv)>1 and not sys.argv[1].startswith('--') else '/tmp/claude-0/-home-user-mist-onyx-horizon-daisy/a815c9a9-34c8-59bd-9dac-bad8cdb24635/scratchpad/pub/cards.json'))
names={c['id']:c['name'] for c in cards['mons']}
spnames={c['id']:c['name'] for c in cards['sp']}
HOLD=re.compile(r'Chờ|chưa chắc|đoán|chờ chủ game')
APPROVED=set('phu-thuy-thoi-gian kizuran dong-ho-kho-doan sam-set-tan-the trai-tim-hai-long trieu-hoi-ac-ma sat-nhan-bat-giu ga-he-dang-so long-than-hoan dieu-long-nho ong-khong-lo rua-may-ban-da my-dieu-nhan kiem-si-lua-thieng dau-si-bo-tot ky-si-bong-toi may-quay-thuong nu-chua-dieu-nhan roi-dien long-than-kiem-vuong long-than-huy-su harpie-roi-dien suoi-nguon-sinh-menh bay-thu ke-dao-mo sung-loi-pha ky-si-cuoi-rong nu-chua-dieu-nhan-hoan-my chi-em-harpie harpie-chi-ca harpie-chi-thu harpie-em-ut te-giac-chien-binh dau-an-phuong-hoang'.split())
mons={};spells={};held=[]
for k,e in S.items():
    notes=e.get('notes',[])
    if k not in APPROVED and any(HOLD.search(n) for n in notes): held.append(k); continue
    if k in names:
        secs={};cur=None
        for l in e['lines']:
            if l.startswith('## '): cur=l[3:].strip(); secs[cur]={'lines':[]}
            elif cur: secs[cur]['lines'].append(l)
            else: secs.setdefault('',{'lines':[]})['lines'].append(l)
        if e.get('luuy') and secs: secs[list(secs)[-1]]['notes']=e['luuy']
        mons[names[k]]=secs
    elif k in spnames:
        spells[spnames[k]]={'lines':e['lines'],**({'notes':e['luuy']} if e.get('luuy') else {})}
if '--report' in sys.argv:
    print('mons',len(mons),'spells',len(spells),'held',len(held)); print('held:',held)
else:
    out='// Sinh bởi docs/so-duyet/gen_tags.py từ sổ duyệt chữ lá. KHÔNG sửa tay.\nimport type { TaggedSkill } from "./card-tags.ts";\n\n'
    out+='export const TAGGED_MONSTERS: Record<string, Record<string, TaggedSkill>> = '+json.dumps(mons,ensure_ascii=False,indent=1)+';\n\n'
    out+='export const TAGGED_SPELLS: Record<string, TaggedSkill> = '+json.dumps(spells,ensure_ascii=False,indent=1)+';\n'
    open('src/lib/card-tags-data.ts','w').write(out)
    print('wrote',len(mons),len(spells))
