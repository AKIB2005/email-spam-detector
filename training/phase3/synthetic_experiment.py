"""Generated examples for exercising the runner, not model quality assessment."""
import json
from train_experiment import run

rows=[{'subject':'', 'text':f'unique{i} '+('prize urgent winner' if i%2 else 'meeting agenda team'),
       'label':i%2,'group':'','source':'synthetic','label_provenance':'synthetic'} for i in range(120)]
report=run(rows,{'seed':42,'strengths':[.1,1.]})
print(json.dumps(report,indent=2,allow_nan=False))
