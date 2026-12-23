# Aftershock forecasting and targeted earthquake alerts in Central Asia

**English** · [Русский](README.ru.md)

[![Live demo](https://img.shields.io/badge/demo-live-2a78d6)](https://x1n0x.github.io/central-asia-aftershocks/)
[![Code: MIT](https://img.shields.io/badge/code-MIT-47595f)](LICENSE)
[![Data: USGS ComCat](https://img.shields.io/badge/data-USGS%20ComCat-47595f)](https://earthquake.usgs.gov/data/comcat/)

A working prototype for my final-year project at De Montfort University. It asks two practical questions
after a large earthquake: **how many aftershocks should we expect next**, and **who actually needs to be warned**.
Everything runs in the browser on the public USGS catalogue for Central Asia; no server, no build step.

### [Open the interactive demo](https://x1n0x.github.io/central-asia-aftershocks/) · [Русская версия](https://x1n0x.github.io/central-asia-aftershocks/ru/)

## Motivation

On 22 January 2024 an M7.0 earthquake struck Wushi (Xinjiang), about 260 km from Almaty. Shaking was felt
across south-east Kazakhstan, and the public warning was criticised for arriving late or not at all.
Alerting everyone in a large radius is simple but blunt; alerting nobody is worse. The project studies
the space in between: forecast the aftershock rate, predict shaking per location, and alert where it is likely to matter.

## What the demo shows

| Section | Question | Method |
|---|---|---|
| 1. Catalogue | Where and how often do earthquakes happen? | Epicentre map, magnitude of completeness (maximum curvature), Gutenberg–Richter *b* (Aki MLE), Gardner–Knopoff declustering |
| 2. Aftershock forecast | How many aftershocks in the next 24 h / 7 d / 30 d? | Generic Reasenberg–Jones (1989) vs Omori–Utsu refitted by maximum likelihood on the events recorded so far; pseudo-prospective replay with the real outcome revealed afterwards |
| 3. Targeted alerts | Which cities should receive an alert? | Allen, Wald & Worden (2012) intensity prediction with σ ≈ 0.8; alert where P(MMI ≥ threshold) exceeds a set probability, compared with a fixed-radius rule |

<p>
  <img src="docs/img/forecast-chart.png" width="54%" alt="Cumulative aftershocks of the 2024 Wushi earthquake: observed, generic and updated forecasts">
  <img src="docs/img/seismicity-density.png" width="44%" alt="Seismicity density in Central Asia, M 4 and above, 2000–2026">
</p>
<sub>Left: Wushi 2024 replay 24 hours after the mainshock; to the right of the red line the updated model is a forecast. Right: seismicity density, M ≥ 4, 2000–2026.</sub>

## Key results (USGS, 37–48° N, 65–87° E, M ≥ 4, Dec 2000 – Dec 2026, 4,576 events)

- **Completeness.** M<sub>c</sub> = 4.6; *b* = 1.44 ± 0.04. The high *b* comes from mixing magnitude scales (92 % body-wave m<sub>b</sub>); with direct M<sub>w</sub> *b* = 1.02 ± 0.06, see [`catalogue/`](catalogue/).
- **Clustering.** 57 % of events fall inside Gardner–Knopoff windows of larger events, an upper bound given dense clusters in the Pamir.
- **Wushi 2024.** 45 aftershocks M ≥ 4.6 within 71 km in the first year; Omori *p* ≈ 1.1; largest aftershock M5.8, i.e. Båth's ΔM = 1.2.
- **Forecasting.** One day after the mainshock, the updated model forecast 4.8 events for the next week (90 % range 2–9) and 9 occurred; the generic model forecast 6.1. In the first hours the updated fit is biased by missing small aftershocks, which is visible in the replay.
- **Alerting.** For Wushi 2024 with a threshold of intensity IV at 50 % probability, the targeted rule alerts 16 cities (≈ 7.1 M people); a 400 km radius alerts 12 (≈ 6.1 M) and misses four where shaking at that level is more likely than not (all beyond 400 km, where the equation is an extrapolation). At intensity V the targeted rule alerts 5 cities (≈ 760 k), and the radius alerts seven more (≈ 5.3 M) where it is unlikely.

## Repository structure

```
index.html, ru/index.html      demo page (English, Russian)
app.js, style.css              all computation and layout; plain JavaScript + Leaflet
data/
  usgs_central_asia_m4_2000_2026.csv   raw USGS ComCat export
  catalogue.json                       catalogue used by the page
  sequences.json                       aftershock sequences of M ≥ 6.5 mainshocks (1 year, Gardner–Knopoff radius)
notebook/
  central_asia_seismicity.ipynb        exploratory analysis (Python)
  central_asia_seismicity.html         the same notebook with outputs
scripts/prepare_data.py        CSV → JSON for the page
catalogue/                     ISC vs ComCat comparison and homogenisation to Mw (notebook, data, figures)
docs/img/                      figures used in this README
```

## Reproduce

```bash
git clone https://github.com/x1n0x/central-asia-aftershocks.git
cd central-asia-aftershocks
python -m http.server 8000                # open http://localhost:8000

pip install pandas numpy scipy matplotlib plotly jupyter
python scripts/prepare_data.py data/usgs_central_asia_m4_2000_2026.csv data
jupyter notebook notebook/central_asia_seismicity.ipynb
```

The catalogue can be re-downloaded from the [USGS search page](https://earthquake.usgs.gov/earthquakes/search/) with the region, period and magnitude above, format CSV.

## Limitations

- This is a demonstration, not an operational warning system. Thresholds and city populations are illustrative.
- USGS ComCat is a global catalogue and is complete here only from about M 4.6; magnitudes are not homogenised to M<sub>w</sub>.
- The intensity equation is global and ignores site effects (Almaty lies on thick sediments). It was derived for M<sub>w</sub> 5.0–7.9 and distances up to 300 km; anything outside is an extrapolation.
- The targeted rule is compared with a *fixed* radius. For a single earthquake it is itself a circle, whose size follows from magnitude, depth and the chosen probability, so no advantage over a magnitude-dependent radius is claimed.
- Omori–Utsu ignores secondary triggering.

## Catalogue homogenisation

[`catalogue/`](catalogue/) compares the ISC Bulletin (85,963 events, 47 agencies) with ComCat for 35–50° N, 60–90° E, converts m<sub>b</sub>, M<sub>S</sub> and regional m<sub>pv</sub> to M<sub>w</sub> by orthogonal regression against ISC-GEM/GCMT, and shows that *b* ≈ 1.44 in ComCat is an artefact of mixing m<sub>b</sub> and M<sub>w</sub>.

## Next steps in the project

1. Fit ETAS on a regional catalogue and compare it with a machine-learning forecaster using CSEP tests (number, likelihood, spatial, information gain).
2. Replace the global intensity equation with a regional ground-motion model plus a machine-learning residual term, benchmarked against classical models.
3. Feed forecast aftershock rates into the shaking model so the same alert rule covers both the mainshock and the aftershocks.

## References

- Aki, K. (1965) Maximum likelihood estimate of *b* in the formula log N = a − bM and its confidence limits. *Bull. Earthquake Res. Inst.* 43, 237–239.
- Allen, T.I., Wald, D.J. & Worden, C.B. (2012) Intensity attenuation for active crustal regions. *J. Seismology* 16, 409–433.
- Gardner, J.K. & Knopoff, L. (1974) Is the sequence of earthquakes in Southern California, with aftershocks removed, Poissonian? *BSSA* 64, 1363–1367.
- Ogata, Y. (1983) Estimation of the parameters in the modified Omori formula for aftershock frequencies by the maximum likelihood procedure. *J. Phys. Earth* 31, 115–124.
- Reasenberg, P.A. & Jones, L.M. (1989) Earthquake hazard after a mainshock in California. *Science* 243, 1173–1176.
- U.S. Geological Survey, ANSS Comprehensive Earthquake Catalog (ComCat).

## Author

Vladislav Karelin, De Montfort University.
Methodological consultation: National Scientific Center for Seismological Observations and Research (Almaty).
If you use this work, please cite it via [`CITATION.cff`](CITATION.cff).
