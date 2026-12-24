"""Validate and reduce the Bank of Canada B4 annual group for a dated offline edition."""
from pathlib import Path
import json
import sys

URL='https://www.bankofcanada.ca/valet/observations/group/b4_annual/json?start_date=1988-01-01'
if __name__=='__main__':
    raw=json.loads(Path(sys.argv[1]).read_text())
    fields=raw['seriesDetail']
    table={}
    for row in raw['observations']:
        year=row['d'][:4]
        assert year not in table and row['d'].endswith('-01-01')
        values={k:int(row[k]['v']) if k in row and row[k]['v'].isdigit() else None for k in fields}
        assert all(values[k] is not None for k in ['TOTCFNIC_EXCL_AN','CFNIC_POL_EXCL_AN','CFNIC_VAL_EXCL_AN']+[f'CFNIC_{v}_TOT_AN_W' for v in [5,10,20,50,100]])
        table[year]=values
    assert table['2025']['TOTCFNIC_EXCL_AN']==42186
    assert sorted(map(int,table))==list(range(1988,int(max(table))+1))
    target=Path(__file__).resolve().parents[1]/'web'/'banknotes.json'
    target.write_text(json.dumps(dict(source=URL,labels={k:v['label'].strip() for k,v in fields.items()},table=table),ensure_ascii=False,indent=1)+'\n')
