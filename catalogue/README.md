# Catalogue homogenisation: ISC vs ComCat, conversion to Mw

Region 35–50° N, 60–90° E, 2000–2026. Open data only. This is Task 1 of the work plan discussed with the
National Scientific Center for Seismological Observations and Research (Almaty).

| File | Content |
|---|---|
| `catalogue_homogenisation.ipynb` / `.html` | full analysis with outputs |
| `seislib.py` | b-value (Aki–Utsu, Shi–Bolt), Mc (MAXC, MBS), orthogonal regression, catalogue matching |
| `scripts/download_data.py`, `scripts/parse_isc.py` | download the ISC Bulletin (every agency magnitude), ComCat and ISC-GEM, then parse |
| `data/isc_events.csv`, `data/isc_magnitudes.csv` | ISC events; one row per (event, agency, magnitude type) |
| `data/central_asia_Mw_homogenised_v1.csv` | homogenised Mw **v1** (depth-dependent relations), with source scale, σ, extrapolation and depth flags |
| `data/central_asia_Mw_homogenised_v0.csv` | v0 (one relation per scale for all depths), kept for comparison |
| `fig/` | figures 1–5 |

## Results

- **ISC vs ComCat.** 85,963 ISC earthquakes (M ≥ 3, any scale, 47 agencies) against 10,793 in ComCat (M ≥ 2.5); 98.9 % of ComCat events are found in ISC. The Kazakhstan NNC network reports a magnitude for 87 % of ISC events. Mc ≈ 4.5 in ComCat (m<sub>b</sub>), ≈ 3.2–3.8 in ISC (NNC m<sub>pv</sub>).
- **Reference Mw is truncated.** ISC-GEM/GCMT Mw is nearly complete only above Mw 5, so relations are calibrated on pairs where both magnitudes are ≥ 5.0.
- **Orthogonal regression** (η = 1): ISC m<sub>b</sub>: Mw = −1.28 + 1.25·m<sub>b</sub> (σ 0.24); ISC M<sub>S</sub>: Mw = 1.51 + 0.75·M<sub>S</sub> (σ 0.10); NNC m<sub>pv</sub>: Mw = 0.77 + 0.81·m<sub>pv</sub> (σ 0.30). OLS on the same pairs gives flatter slopes (1.05, 0.74, 0.62).
- **b = 1.44 is a scale artefact.** In ComCat, b(Mc) peaks at 1.41 where m<sub>b</sub> dominates and drops to 1.00 ± 0.07 at Mc 5.3 where Mw dominates; events with direct Mw give b = 1.02 ± 0.06.
- **Version 1: depth matters.** NNC states that its magnitudes are calibrated for focal depths below 60 km. Against reference Mw, NNC m<sub>pv</sub> is 0.15 too high for crustal events and 0.56 too high for deep (h ≥ 60 km, Pamir–Hindu Kush) ones; NNC m<sub>b</sub> and the surface-wave scales of IDC, MOS and BJI also shift with depth, while ISC and NEIC m<sub>b</sub> do not. v1 fits every relation separately for h < 60 km and h ≥ 60 km, does not use surface-wave magnitudes for deep events, and uses NNC last for them. NNC m<sub>pv</sub>: Mw = 0.21 + 0.92·m<sub>pv</sub> (crustal), 0.25 + 0.86·m<sub>pv</sub> (deep), instead of 0.77 + 0.81·m<sub>pv</sub> in v0.
- **Surface-wave magnitudes of small events.** Small crustal events normally have MS below mb (median MS − mb = −0.4). When IDC MS exceeds IDC mb by more than 0.5, 22 % of the events occurred within 2 h after an M ≥ 5.8 earthquake elsewhere in the world, against 1–6 % otherwise, so the surface waves of another earthquake were probably measured. v1 rejects an MS < 5.0 when it exceeds the event's mb (ISC, else IDC) by more than 0.5 (411 events). Other small MS are kept, including those with no mb to compare (96 events take their Mw from such an MS).
- **What v1 changes.** Crustal Mw move little (median −0.01), deep Mw drop by 0.21 on median. Events with Mw ≥ 4: 11,029 → 8,941; Mw ≥ 4.5: 3,153 → 2,210; Mw ≥ 5: 828 → 702. Deep events give b = 0.87–0.97, consistent with direct Mw (0.88); v0 gave 1.25–1.30. For crustal events b at Mc 5.0 falls from 1.41 to 1.26, but at Mc 5.1–5.2 it stays near 1.35–1.38 (direct crustal Mw: 1.13 at Mc 5.3), so the excess of crustal events at Mw 5.0–5.2 is explained only in part and stays open. The Mc map shifts by −0.1 on median.
- **Mw below 5 is uncertain.** All relations are calibrated above 5.0 and extrapolated below, where they disagree: the m<sub>b</sub> relation (slope ≈ 1.24) gives up to ≈ 0.7 less than MS or global relations for the same small event. The count above Mw 4 therefore depends on which scale is preferred: 9,117 if all small MS are kept, 8,941 with the rule above, 7,222 if MS is used only from 5.0 (Mw ≥ 5: 756 / 702 / 690). Use counts and Mc below Mw 5 with this in mind; regional Mw for M 3–5 events would resolve it.
- **Regional m<sub>b</sub> offset.** For crustal events with Mw 5.25–5.85, NEIC m<sub>b</sub> is +0.13 ± 0.02 above the global ISC-GEM relation (ISC m<sub>b</sub>: +0.07 ± 0.02).
- **Open issues.** Below Mw 5 the conversions are extrapolated; no energy class K is reported to the ISC for this region, so the Rautian et al. (2007) relation M = (K − 4)/1.8 is implemented but untested. The download keeps M ≥ 3 on any scale, so Mc values near 3.2 are the floor of the download, i.e. upper bounds.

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
