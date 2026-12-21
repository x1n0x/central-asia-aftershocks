# Catalogue homogenisation: ISC vs ComCat, conversion to Mw

Region 35–50° N, 60–90° E, 2000–2026. Open data only. This is Task 1 of the work plan discussed with the
National Scientific Center for Seismological Observations and Research (Almaty).

| File | Content |
|---|---|
| `catalogue_homogenisation.ipynb` / `.html` | full analysis with outputs |
| `seislib.py` | b-value (Aki–Utsu, Shi–Bolt), Mc (MAXC, MBS), orthogonal regression, catalogue matching |
| `scripts/download_data.py`, `scripts/parse_isc.py` | download the ISC Bulletin (every agency magnitude), ComCat and ISC-GEM, then parse |
| `data/isc_events.csv`, `data/isc_magnitudes.csv` | ISC events; one row per (event, agency, magnitude type) |
| `data/central_asia_Mw_homogenised_v0.csv` | homogenised Mw v0 with source scale, σ and an extrapolation flag |
| `fig/` | figures 1–4 |

## Results (version 0)

- **ISC vs ComCat.** 85,963 ISC earthquakes (M ≥ 3, any scale, 47 agencies) against 10,793 in ComCat (M ≥ 2.5); 98.9 % of ComCat events are found in ISC. The Kazakhstan NNC network reports a magnitude for 87 % of ISC events. Mc ≈ 4.5 in ComCat (m<sub>b</sub>), ≈ 3.2–3.8 in ISC (NNC m<sub>pv</sub>).
- **Reference Mw is truncated.** ISC-GEM/GCMT Mw is nearly complete only above Mw 5, so relations are calibrated on pairs where both magnitudes are ≥ 5.0.
- **Orthogonal regression** (η = 1): ISC m<sub>b</sub>: Mw = −1.28 + 1.25·m<sub>b</sub> (σ 0.24); ISC M<sub>S</sub>: Mw = 1.51 + 0.75·M<sub>S</sub> (σ 0.10); NNC m<sub>pv</sub>: Mw = 0.77 + 0.81·m<sub>pv</sub> (σ 0.30). OLS on the same pairs gives flatter slopes (1.05, 0.74, 0.62).
- **b = 1.44 is a scale artefact.** In ComCat, b(Mc) peaks at 1.41 where m<sub>b</sub> dominates and drops to 1.00 ± 0.07 at Mc 5.3 where Mw dominates; events with direct Mw give b = 1.02 ± 0.06.
- **Open issues.** Below Mw 5 the conversions are extrapolated; no energy class K is reported to the ISC for this region, so the Rautian et al. (2007) relation M = (K − 4)/1.8 is implemented but untested.

![b-value](fig/fig3_fmd_bvalue.png)

## Reproduce

```bash
cd catalogue
pip install numpy pandas scipy matplotlib jupyter
python scripts/download_data.py      # ~30 min, ISC queried quarter by quarter
python scripts/parse_isc.py
jupyter notebook catalogue_homogenisation.ipynb
```

Methodological consultation: National Scientific Center for Seismological Observations and Research (ННЦ СНИ), Almaty.
