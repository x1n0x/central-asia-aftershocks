"""Parse ISC CATCSV pages into one row per event and one row per (event, agency, magnitude type)."""
import sys, glob, re, pandas as pd
ev, mags = [], []
for f in sorted(glob.glob('data/raw/isc/isc_*.html')):
    for line in open(f, errors='replace'):
        line = re.sub(r'<[^>]*>', '', line).strip()
        if not re.match(r'^\d+,', line): continue
        p = [x.strip() for x in line.split(',')]
        eid = int(p[0])
        ev.append(dict(eventid=eid, etype=p[1], author=p[2], time=p[3]+'T'+p[4], lat=float(p[5]), lon=float(p[6]),
                       depth=float(p[7]) if p[7] else None, depfix=p[8]=='TRUE'))
        rest = p[9:]
        for i in range(0, len(rest) - 2, 3):
            if rest[i] and rest[i+2]:
                try: mags.append(dict(eventid=eid, agency=rest[i], magtype=rest[i+1], mag=float(rest[i+2])))
                except ValueError: pass
ev = pd.DataFrame(ev).drop_duplicates('eventid'); mags = pd.DataFrame(mags).drop_duplicates()
ev['time'] = pd.to_datetime(ev['time'], format='mixed')
ev.to_csv('data/isc_events.csv', index=False); mags.to_csv('data/isc_magnitudes.csv', index=False)
print(len(ev), len(mags)); print(ev.etype.value_counts().head(10))
print(mags.groupby(['agency','magtype']).size().sort_values(ascending=False).head(40))
