export const bills=[5,10,20,50,100]
export function notesFor(row) {
  const counts = bills.map(v=>row['CFNIC_'+v+'_TOT_AN_W'])
  const total = counts.reduce((a,b)=>a+b,0)
  const detected = row.TOTCFNIC_EXCL_AN
  return {counts,total,detected,gap:detected-total,seized:row.CFNIC_POL_EXCL_AN,value:row.CFNIC_VAL_EXCL_AN*1000}
}
export function seriesFor(row,labels,bill){
  return Object.entries(row).filter(([key,value])=>key.startsWith('CFNIC_'+bill+'_') && !key.endsWith('_TOT_AN_W') && value!==null)
    .map(([key,count])=>({key,label:labels[key],count})).sort((a,b)=>b.count-a.count)
}
