import json, sys, os
sys.path.insert(0, os.path.dirname(__file__))
from jlpt import resolve
from topics_src import T
from words_src import C,N
from grammar_src import M
def ref(spec):
    c,s=resolve(spec)
    return [s[0] if len(s)==1 else 0, spec]
topics=[]
for tid,name,ic,s in T:
    seen=[];out=[]
    for t in s.split():
        if t in seen: continue
        seen.append(t); r=ref(t); out.append(r)
    topics.append({'id':tid,'name':name,'w':out})
colloc=[[p,e,[ref(w) for w in ws.split()]] for p,e,ws in C]
notes=[[ref(w),n,a,b] for w,n,a,b in N]
gm={t:ms for lv,t,ms in M if ms}
js=f"""/* =====================================================================
   USAGE DATA, written by hand for this app and checked word by word:
   topic lists, collocations, notes on common mistakes with words, and common
   grammar mistakes (N5/N4). Words are matched by their JMdict sequence number
   (from the JLPT lists), falling back to spelling|reading.
   Generated from the source lists in tools/usage/ (python3 tools/usage/build_js.py).
   ===================================================================== */
const TOPICS = {json.dumps(topics,ensure_ascii=False,separators=(',',':'))};
const COLLOC = {json.dumps(colloc,ensure_ascii=False,separators=(',',':'))};
const WNOTES = {json.dumps(notes,ensure_ascii=False,separators=(',',':'))};
const GMISTAKES = {json.dumps(gm,ensure_ascii=False,separators=(',',':'))};
"""
open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'src', 'js', '44-usage-data.js'),'w',encoding='utf8').write(js)
print(len(js.encode()),'bytes', sum(len(t['w']) for t in topics),'topic words', sum(1 for t in topics for w in t['w'] if not w[0]),'without seq')
