"""Compare estimated pitch classes with independently annotated Sa."""
import json
import sys
from pathlib import Path
import numpy as np
from spectral import spectrum, drone, fifth

print('clip,reference,original,drone_alone,combined,fifth,marginal,top3_includes_reference')
for line in open(sys.argv[1]):
    row = json.loads(line)
    path = Path(row['file'])
    prior = drone(spectrum(path))
    scores = np.array(row['scores'])
    order = np.argsort(-(scores+.75*prior))
    print(path.stem,row['reference'],scores.argmax(),prior.argmax(),order[0],(scores+fifth(prior)).argmax(),np.argmax(row['marginal']),
          int(row['reference'] in order[:3]),sep=',')
