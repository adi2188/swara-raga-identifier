"""Verify provenance, grouped partitions and browser metrics after fitting."""
import csv, json
from pathlib import Path

def rows(name):
    with open('ml/'+name+'.csv') as f:
        return list(csv.DictReader(f))

records=rows('evaluation')
predictions=rows('lead-evaluation')
groups=json.loads(Path('ml/archive-folds.json').read_text())
extra={r['url']:r for r in rows('junglism')}
metrics=json.loads(Path('dist/lead-model.js').read_text().split('=',1)[1])
assert len(records)==len(predictions)==metrics['count']
assert len({r['hash'] for r in records})==len(records)
assert len({r['label'] for r in records})==70
for r,p in zip(records,predictions):
    assert int(r['fold'])==groups.setdefault(r['group'],int(r['fold']))
    assert all(r[k]==p[k] for k in ('url','fold','label'))
    if 'ragajunglism.org' in r['source']:
        entry=extra.pop(r['url'])
        assert all(entry[k]==r[k] for k in entry)
assert not extra
for source,stats in metrics['sources'].items():
    sample=[p for r,p in zip(records,predictions) if source in r['source']]
    assert stats['count']==len(sample)
    assert stats['top1']==[sum(p[k]==p['label'] for p in sample) for k in ('mix','lead','blend')]
    print(source,stats)
