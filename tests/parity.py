"""Independent stdlib scorer for the frozen export; never imports the trainer."""
import json
import math
from pathlib import Path
import re
import sys
from collections import Counter

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'training'))
from preprocess import prepare_email

source = (ROOT / 'model.js').read_text(encoding='utf-8')
model = json.loads(source[source.index('{'):source.rindex('}') + 1])
vocab = {term: i for i, term in enumerate(model['terms'])}
stop = set(model['stop_words'])
rows = []
for text in json.load(sys.stdin):
    cleaned = prepare_email(text)
    tokens = [w for w in re.findall(r'\b\w\w+\b', cleaned) if w not in stop]
    counts = Counter(tokens + [' '.join(pair) for pair in zip(tokens, tokens[1:])])
    values = {vocab[w]: (1 + math.log(c)) * model['idf'][vocab[w]]
              for w, c in counts.items() if w in vocab}
    norm = math.sqrt(sum(x*x for x in values.values()))
    score = model['bias'] + sum(x / norm * model['weights'][i] for i, x in values.items())
    rows.append({'cleaned': cleaned, 'probability': 1 / (1 + math.exp(-score))})
json.dump(rows, sys.stdout)
