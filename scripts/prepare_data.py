import pandas as pd, numpy as np, json, sys
src, out = sys.argv[1], sys.argv[2]
d = pd.read_csv(src); d = d[d.type=="earthquake"].copy()
d["time"] = pd.to_datetime(d.time, utc=True, format="ISO8601"); d = d.sort_values("time").reset_index(drop=True)
def hav(a,b,c,e):
    a,b,c,e = map(np.radians,(a,b,c,e)); x=np.sin((c-a)/2)**2+np.cos(a)*np.cos(c)*np.sin((e-b)/2)**2
    return 2*6371*np.arcsin(np.sqrt(x))
cat = [[r.time.strftime("%Y-%m-%dT%H:%M:%SZ"), round(r.latitude,3), round(r.longitude,3), round(r.depth,1), round(r.mag,1), str(r.place)] for r in d.itertuples()]
json.dump(cat, open(f"{out}/catalogue.json","w"), ensure_ascii=False, separators=(",",":"))
seqs=[]
for r in d[d.mag>=6.5].sort_values("mag",ascending=False).itertuples():
    L = 10**(0.1238*r.mag+0.983)
    w = d[(d.time>r.time)&(d.time<=r.time+pd.Timedelta(days=365))]
    w = w[hav(r.latitude,r.longitude,w.latitude,w.longitude)<=L]
    if (w.mag>r.mag).any(): continue
    a = [[round((x.time-r.time).total_seconds()/86400,5), round(x.latitude,3), round(x.longitude,3), round(x.depth,1), round(x.mag,1)] for x in w.itertuples()]
    seqs.append(dict(time=r.time.strftime("%Y-%m-%dT%H:%M:%SZ"), lat=r.latitude, lon=r.longitude, depth=r.depth, mag=r.mag, place=r.place, radius_km=round(L,1), aftershocks=a))
    print(r.time, r.mag, r.place, len(a), (w.mag>=4.6).sum())
json.dump(seqs, open(f"{out}/sequences.json","w"), ensure_ascii=False, separators=(",",":"))
