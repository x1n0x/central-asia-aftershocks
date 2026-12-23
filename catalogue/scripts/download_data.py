"""Download open catalogues for Task 1 (region 35-50N, 60-90E, 2000-2026).

ISC Bulletin (comprehensive, every reported magnitude with its agency), ComCat and ISC-GEM (via ComCat).
ISC queries are split into quarters and run one at a time with a pause, to respect the ISC fair-use policy.
Usage:  python scripts/download_data.py   (then python scripts/parse_isc.py)
"""
import time, urllib.request, urllib.parse, pathlib

BOX = dict(bot_lat=35, top_lat=50, left_lon=60, right_lon=90)
RAW = pathlib.Path('data/raw/isc'); RAW.mkdir(parents=True, exist_ok=True)

def get(url, path, timeout=900):
    for attempt in range(3):
        try:
            with urllib.request.urlopen(url, timeout=timeout) as r: data = r.read()
            path.write_bytes(data); return data
        except Exception as e:
            print('retry', path.name, e); time.sleep(30)
    raise RuntimeError(url)

def isc_quarter(y, q):
    e_y, e_m = (y + 1, 1) if q == 10 else (y, q + 3)
    p = dict(request='COMPREHENSIVE', out_format='CATCSV', searchshape='RECT', **BOX,
             start_year=y, start_month=q, start_day=1, start_time='00:00:00',
             end_year=e_y, end_month=e_m, end_day=1, end_time='00:00:00', min_mag=3,
             req_mag_type='Any', req_mag_agcy='Any', include_magnitudes='on', include_headers='on',
             include_comments='off', include_links='off')
    return 'https://www.isc.ac.uk/cgi-bin/web-db-run?' + urllib.parse.urlencode(p)

if __name__ == '__main__':
    for y in range(2000, 2027):
        for q in (1, 4, 7, 10):
            f = RAW / f'isc_{y}_{q:02d}.html'
            if f.exists() and b'Events found' in f.read_bytes(): continue
            get(isc_quarter(y, q), f); print(f.name); time.sleep(3)
    fdsn = 'https://earthquake.usgs.gov/fdsnws/event/1/query?'
    q = dict(format='csv', starttime='2000-01-01', minlatitude=35, maxlatitude=50, minlongitude=60,
             maxlongitude=90, orderby='time-asc')
    get(fdsn + urllib.parse.urlencode({**q, 'minmagnitude': 2.5}), pathlib.Path('data/comcat.csv'))
    get(fdsn + urllib.parse.urlencode({**q, 'catalog': 'iscgem'}), pathlib.Path('data/iscgem_comcat.csv'))
    # worldwide M >= 5.8, to flag regional magnitudes measured shortly after a large distant earthquake
    get(fdsn + urllib.parse.urlencode(dict(format='csv', starttime='2000-01-01', minmagnitude=5.8, orderby='time-asc')),
        pathlib.Path('data/comcat_global_m58.csv'))
