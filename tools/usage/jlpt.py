# Resolves hand-written words to JMdict sequence numbers via the JLPT lists
# (github.com/stephenmk/yomitan-jlpt-vocab, original_data/n1-5.csv). Set JLPT_CSV_DIR to that folder.
import csv, os
ROWS=[]
for n in [5,4,3,2,1]:
    for r in csv.DictReader(open(os.path.join(os.environ.get('JLPT_CSV_DIR', 'yomitan-jlpt-vocab/original_data'), f'n{n}.csv'), encoding='utf8')):
        if not r['jmdict_seq'].strip(): continue
        ROWS.append({'seq':int(r['jmdict_seq']),'kana':r['kana'],'kanji':r['kanji'],'m':r['waller_definition'],'lv':'N%d'%n})
def resolve(spec):
    k,_,r=spec.partition('|')
    if not r: r,k=k,''
    c=[x for x in ROWS if x['kana']==r and (not k or x['kanji']==k)]
    if not c and k: c=[x for x in ROWS if x['kanji']==k]
    if not c and not k: c=[x for x in ROWS if x['kanji']==r]
    seqs=sorted(set(x['seq'] for x in c))
    return c, seqs

# the hand-picked extra words (data-src/everyday-words.csv) count as known words too
_ev = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'data-src', 'everyday-words.csv')
if os.path.exists(_ev):
    for r in csv.DictReader(open(_ev, encoding='utf8')):
        if r['jmdict_seq'].strip(): ROWS.append({'seq': int(r['jmdict_seq']), 'kana': r['kana'], 'kanji': r['kanji'], 'm': r['meaning'], 'lv': r['level']})
