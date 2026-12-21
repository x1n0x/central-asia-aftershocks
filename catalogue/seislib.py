"""Helper functions for catalogue homogenisation (Central Asia, Task 1)."""
import numpy as np, pandas as pd

DM = 0.1  # magnitude bin width

# ---------------------------------------------------------------- b-value / Mc
def bin_mag(m, dm=DM):
    return np.round(np.asarray(m, float) / dm) * dm

def b_aki(m, mc, dm=DM):
    """Aki (1965) / Utsu (1965) MLE with bin correction; Shi & Bolt (1982) error."""
    m = np.asarray(m, float); m = m[m >= mc - dm / 2 - 1e-9]
    n = len(m)
    if n < 2: return np.nan, np.nan, n
    mean = m.mean()
    b = np.log10(np.e) / (mean - (mc - dm / 2))
    sb = 2.3 * b**2 * np.sqrt(((m - mean)**2).sum() / (n * (n - 1)))
    return b, sb, n

def mc_maxc(m, dm=DM, corr=0.2):
    """Maximum curvature (Wiemer & Wyss 2000) + empirical correction (Woessner & Wiemer 2005)."""
    m = bin_mag(m, dm)
    vals, counts = np.unique(m, return_counts=True)
    return float(vals[np.argmax(counts)] + corr)

def mc_mbs(m, dm=DM, nmin=50, window=5):
    """b-value stability (Cao & Gao 2002; Woessner & Wiemer 2005)."""
    m = bin_mag(m, dm)
    grid = np.arange(m.min(), m.max() - 0.5, dm)
    bs = np.array([b_aki(m, mc, dm) for mc in grid], dtype=float)
    for i, mc in enumerate(grid):
        b, sb, n = bs[i]
        if n < nmin or i + window >= len(grid): continue
        bave = np.nanmean(bs[i:i + window, 0])
        if abs(bave - b) <= sb:
            return float(round(mc, 1))
    return np.nan

def bootstrap(func, m, n=500, seed=0):
    rng = np.random.default_rng(seed); m = np.asarray(m)
    out = np.array([func(rng.choice(m, len(m), replace=True)) for _ in range(n)], dtype=float)
    return np.nanmean(out), np.nanstd(out)

# ---------------------------------------------------------------- orthogonal regression
def odr_linear(x, y, eta=1.0):
    """Orthogonal (Deming / general orthogonal) regression y = a + b x.
    eta = var(err_y)/var(err_x). eta=1 -> classical orthogonal regression
    (Castellaro et al. 2006; Castellaro & Bormann 2007)."""
    x = np.asarray(x, float); y = np.asarray(y, float)
    xm, ym = x.mean(), y.mean()
    sxx = ((x - xm)**2).mean(); syy = ((y - ym)**2).mean(); sxy = ((x - xm) * (y - ym)).mean()
    b = (syy - eta * sxx + np.sqrt((syy - eta * sxx)**2 + 4 * eta * sxy**2)) / (2 * sxy)
    a = ym - b * xm
    return a, b

def odr_fit(x, y, eta=1.0, nboot=1000, seed=1):
    a, b = odr_linear(x, y, eta)
    rng = np.random.default_rng(seed); n = len(x); x = np.asarray(x); y = np.asarray(y)
    bs = []
    for _ in range(nboot):
        i = rng.integers(0, n, n)
        bs.append(odr_linear(x[i], y[i], eta))
    bs = np.array(bs)
    resid = y - (a + b * x)
    return dict(a=a, b=b, sa=bs[:, 0].std(), sb=bs[:, 1].std(), sigma=resid.std(ddof=2), n=n)

def ols_linear(x, y):
    b, a = np.polyfit(x, y, 1); return a, b

# ---------------------------------------------------------------- published relations
def digiacomo_ms(ms):   # Di Giacomo et al. (2015), ISC-GEM, exponential MS -> Mw
    return np.exp(-0.222 + 0.233 * np.asarray(ms)) + 2.863
def digiacomo_mb(mb):   # Di Giacomo et al. (2015), ISC-GEM, exponential mb -> Mw
    return np.exp(-4.664 + 0.859 * np.asarray(mb)) + 4.555
def scordilis_mb(mb):   # Scordilis (2006), 3.5 <= mb <= 6.2
    return 0.85 * np.asarray(mb) + 1.03
def rautian_k(k):       # Rautian et al. (2007): M = (K - 4) / 1.8
    return (np.asarray(k) - 4.0) / 1.8

# ---------------------------------------------------------------- geometry
def haversine(lat1, lon1, lat2, lon2):
    r = 6371.0
    p1, p2 = np.radians(lat1), np.radians(lat2)
    dphi = p2 - p1; dl = np.radians(lon2 - lon1)
    a = np.sin(dphi / 2)**2 + np.cos(p1) * np.cos(p2) * np.sin(dl / 2)**2
    return 2 * r * np.arcsin(np.sqrt(a))

def match_catalogues(a, b, dt=16.0, dr=100.0):
    """For each row in a, nearest-in-time row of b within dt seconds and dr km."""
    ta = a['time'].values.astype('datetime64[ms]').astype(np.int64) / 1e3
    tb = b['time'].values.astype('datetime64[ms]').astype(np.int64) / 1e3
    order = np.argsort(tb); tb_s = tb[order]
    idx = np.searchsorted(tb_s, ta)
    out = np.full(len(a), -1)
    for i, (t, j) in enumerate(zip(ta, idx)):
        best, bestdt = -1, dt + 1
        for k in range(max(j - 5, 0), min(j + 5, len(tb_s))):
            d = abs(tb_s[k] - t)
            if d <= dt and d < bestdt:
                jj = order[k]
                if haversine(a['lat'].iat[i], a['lon'].iat[i], b['lat'].iat[jj], b['lon'].iat[jj]) <= dr:
                    best, bestdt = jj, d
        out[i] = best
    return out
