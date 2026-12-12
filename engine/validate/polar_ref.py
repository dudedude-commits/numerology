import swisseph as swe, json, subprocess, sys
swe.set_ephe_path(None)
cases=[]
for lat in (66.0, 66.5, 67.0, 68.97, 70.0, 75.0, -68.0, -72.0):
  for armc in range(0,360,15):
    cases.append((lat,armc))
out=[]
for lat,armc in cases:
  eps=23.4392911
  row={'lat':lat,'armc':armc}
  for code,name in ((b'R','regiomontanus'),(b'C','campanus'),(b'B','alcabitius'),(b'P','placidus'),(b'K','koch'),(b'O','porphyry'),(b'W','wholeSign')):
    try:
      cusps,ascmc=swe.houses_armc(armc,lat,eps,code)
      row[name]=list(cusps)[:12]; row['asc']=ascmc[0]; row['mc']=ascmc[1]
    except Exception as e: row[name]=None
  out.append(row)
json.dump(out,open('validate/polar-ref.json','w'))
print(len(out))
