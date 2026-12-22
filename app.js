/* Aftershock forecast and targeted alert demo.
   Plain JavaScript + Leaflet, no build step. All numbers are computed in the browser. */
"use strict";

const MC = 4.6;            // magnitude of completeness used for counting
const B_VALUE = 1.0;       // b-value used to turn counts into probabilities
const RJ = { a: -1.67, b: 0.91, c: 0.05, p: 1.08 };   // Reasenberg & Jones (1989) generic
const C_FIX = 0.05;        // c (days) for the updated Omori-Utsu fit
const T_MIN = 0.01, T_MAX = 365;
const AWW = { c0: 2.085, c1: 1.428, c2: -1.402, c4: 0.078, m1: -0.209, m2: 2.042, sigma: 0.8 };   // Allen et al. (2012), hypocentral form
const ROMAN = ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"];
const LANG = document.documentElement.lang === "ru" ? "ru" : "en";
const BASE = document.body.dataset.base || "";
const T = {
  en: {
    min: "min", h: "h", days: "days", depth: "depth", km: "km",
    mainshock: (m, d, z) => `Mainshock M${m}, ${d}, depth ${z} km`,
    aftershock: (m, t, z) => `Aftershock M${m}, ${t} after the mainshock, depth ${z} km`,
    afterTip: (m, t, z) => `M${m}, ${t} after, depth ${z} km<br><i>click: use as alert source</i>`,
    rowN: "Expected number of aftershocks M ≥ 4.6", rowP5: "Chance of at least one M ≥ 5", rowP6: "Chance of at least one M ≥ 6", rowPar: "Model parameters",
    yes: "yes", no: "no", fixed: (p) => `p = ${p}, fixed`, fitted: (p, n) => `p = ${p}, from ${n} events`, fewEvents: "too few events yet, uses generic",
    largest: (m) => `largest: M${m}`, noEvents: "no events",
    note: (a, b, cut, lo, hi, n, inside) => `Window: ${a} to ${b} after the mainshock${cut ? " (cut at one year)" : ""}. The updated model's 90% Poisson range is ${lo}–${hi} events; the observed ${n} is ` + (inside ? "<b>inside</b> it." : `<b class="miss">outside</b> it.`),
    ticks: { 0.01: "15 min", 0.1: "2.4 h", 1: "1 day", 10: "10 days", 100: "100 days" },
    xAxis: "time since mainshock (log scale)", yAxis: "cumulative count, M ≥ 4.6",
    legend: ["observed so far", "observed later (revealed)", "generic R–J", "updated Omori–Utsu"],
    zone: (r) => `median intensity ${r} or more`,
    cityTip: (n, d, m, r, p) => `<b>${n}</b><br>${d} km, predicted MMI ${m}<br>P(≥ ${r}) = ${p}`,
    source: "Source:", targeted: "Targeted rule", radius: "Radius rule", citiesAlerted: "Cities alerted", peopleAlerted: "People alerted (approx.)",
    over: (r) => `Radius alerts where shaking ≥ ${r} is unlikely`, missed: (r) => `Missed by radius although likely ≥ ${r}`,
    cities: "cities", none: "none", alert: "alert", mainshockTip: "Mainshock", loadErr: "Could not load data:",
    mil: " M", th: " k", wheelHint: "Click the map to zoom with the mouse wheel"
  },
  ru: {
    min: "мин", h: "ч", days: "сут", depth: "глубина", km: "км",
    mainshock: (m, d, z) => `Главный толчок M${m}, ${d}, глубина ${z} км`,
    aftershock: (m, t, z) => `Афтершок M${m}, через ${t} после главного толчка, глубина ${z} км`,
    afterTip: (m, t, z) => `M${m}, через ${t}, глубина ${z} км<br><i>клик: сделать источником оповещения</i>`,
    rowN: "Ожидаемое число афтершоков M ≥ 4,6", rowP5: "Вероятность хотя бы одного M ≥ 5", rowP6: "Вероятность хотя бы одного M ≥ 6", rowPar: "Параметры модели",
    yes: "да", no: "нет", fixed: (p) => `p = ${p}, фиксирован`, fitted: (p, n) => `p = ${p}, по ${n} событиям`, fewEvents: "пока мало событий, берётся общая модель",
    largest: (m) => `крупнейший: M${m}`, noEvents: "событий нет",
    note: (a, b, cut, lo, hi, n, inside) => `Окно: от ${a} до ${b} после главного толчка${cut ? " (обрезано на одном годе)" : ""}. 90%-й пуассоновский интервал обновляемой модели: ${lo}–${hi} событий; наблюдалось ${n}, это ` + (inside ? "<b>внутри</b> интервала." : `<b class="miss">вне</b> интервала.`),
    ticks: { 0.01: "15 мин", 0.1: "2,4 ч", 1: "1 сут", 10: "10 сут", 100: "100 сут" },
    xAxis: "время после главного толчка (лог. шкала)", yAxis: "накопленное число, M ≥ 4,6",
    legend: ["наблюдено к этому моменту", "наблюдено позже (раскрыто)", "общая модель R–J", "обновляемая Омори–Утсу"],
    zone: (r) => `медианная интенсивность ${r} и выше`,
    cityTip: (n, d, m, r, p) => `<b>${n}</b><br>${d} км, прогноз MMI ${m}<br>P(≥ ${r}) = ${p}`,
    source: "Источник:", targeted: "Адресное правило", radius: "Правило радиуса", citiesAlerted: "Оповещено городов", peopleAlerted: "Оповещено людей (прибл.)",
    over: (r) => `Оповещены радиусом, хотя тряска ≥ ${r} маловероятна`, missed: (r) => `Пропущены радиусом, хотя ≥ ${r} вероятна`,
    cities: "гор.", none: "нет", alert: "да", mainshockTip: "Главный толчок", loadErr: "Не удалось загрузить данные:",
    mil: " млн", th: " тыс.", wheelHint: "Кликните по карте, чтобы масштабировать колесом"
  }
}[LANG];
const CITY_RU = { "Almaty": "Алматы", "Bishkek": "Бишкек", "Tashkent": "Ташкент", "Dushanbe": "Душанбе", "Shymkent": "Шымкент", "Taraz": "Тараз",
  "Osh": "Ош", "Jalal-Abad": "Джалал-Абад", "Naryn": "Нарын", "Karakol": "Каракол", "Cholpon-Ata": "Чолпон-Ата", "Taldykorgan": "Талдыкорган",
  "Konaev": "Конаев", "Andijan": "Андижан", "Namangan": "Наманган", "Fergana": "Фергана", "Khujand": "Худжанд", "Kashgar": "Кашгар",
  "Artux": "Артуш", "Aksu": "Аксу", "Wushi": "Уши", "Hotan": "Хотан", "Yining": "Кульджа", "Kuqa": "Кучар", "Korla": "Корла",
  "Urumqi": "Урумчи", "Khorog": "Хорог", "Murghob": "Мургаб" };

const CITIES = [
  ["Almaty", 43.238, 76.946, 2200000], ["Bishkek", 42.874, 74.570, 1100000], ["Tashkent", 41.299, 69.240, 3000000],
  ["Dushanbe", 38.560, 68.787, 900000], ["Shymkent", 42.317, 69.596, 1200000], ["Taraz", 42.900, 71.367, 400000],
  ["Osh", 40.513, 72.816, 330000], ["Jalal-Abad", 40.933, 73.000, 120000], ["Naryn", 41.428, 75.991, 40000],
  ["Karakol", 42.490, 78.395, 80000], ["Cholpon-Ata", 42.649, 77.081, 30000], ["Taldykorgan", 45.017, 78.373, 200000],
  ["Konaev", 43.867, 77.067, 70000], ["Andijan", 40.783, 72.344, 450000], ["Namangan", 40.998, 71.672, 650000],
  ["Fergana", 40.386, 71.786, 300000], ["Khujand", 40.283, 69.622, 200000], ["Kashgar", 39.470, 75.990, 700000],
  ["Artux", 39.716, 76.168, 300000], ["Aksu", 41.168, 80.263, 550000], ["Wushi", 41.215, 79.224, 60000],
  ["Hotan", 37.110, 79.920, 400000], ["Yining", 43.910, 81.280, 500000], ["Kuqa", 41.720, 82.960, 450000],
  ["Korla", 41.760, 86.150, 600000], ["Urumqi", 43.825, 87.617, 4000000], ["Khorog", 37.490, 71.550, 30000],
  ["Murghob", 38.170, 73.960, 7000]
].map(([name, lat, lon, pop]) => ({ name: LANG === "ru" ? CITY_RU[name] : name, lat, lon, pop }));

/* ---------- helpers ---------- */
const $ = (id) => document.getElementById(id);
const dec = (x) => LANG === "ru" ? String(x).replace(".", ",") : String(x);
const fmt = (x, d = 1) => Number.isFinite(x) ? dec(x.toFixed(d)) : "–";
const pct = (x) => x < 0.005 ? "<1%" : x > 0.995 ? ">99%" : Math.round(100 * x) + "%";
const people = (n) => n === 0 ? "0" : n >= 1e6 ? dec((n / 1e6).toFixed(1)) + T.mil : Math.round(n / 1e3) + T.th;

function haversine(lat1, lon1, lat2, lon2) {
  const r = Math.PI / 180, dLat = (lat2 - lat1) * r, dLon = (lon2 - lon1) * r;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * r) * Math.cos(lat2 * r) * Math.sin(dLon / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(a));
}
function erf(x) {  // Abramowitz-Stegun 7.1.26
  const s = Math.sign(x); x = Math.abs(x);
  const t = 1 / (1 + 0.3275911 * x);
  const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
  return s * y;
}
const normCdf = (z) => 0.5 * (1 + erf(z / Math.SQRT2));
function fmtTime(t) {
  if (t < 1 / 24) return Math.round(t * 1440) + " " + T.min;
  if (t < 1) return dec((t * 24).toFixed(t < 0.5 ? 1 : 0)) + " " + T.h;
  if (t < 30) return dec(t.toFixed(1)) + " " + T.days;
  return Math.round(t) + " " + T.days;
}
function circleBounds(lat, lon, km) {
  const dLat = km / 111.2, dLon = km / (111.2 * Math.cos(lat * Math.PI / 180));
  return L.latLngBounds([lat - dLat, lon - dLon], [lat + dLat, lon + dLon]);
}
const sliderToT = (s) => Math.pow(10, Math.log10(T_MIN) + (s / 1000) * (Math.log10(T_MAX) - Math.log10(T_MIN)));

/* ---------- aftershock models ---------- */
function omoriIntegral(t1, t2, c, p) {
  if (t2 <= t1) return 0;
  if (Math.abs(p - 1) < 1e-9) return Math.log((t2 + c) / (t1 + c));
  return (Math.pow(t2 + c, 1 - p) - Math.pow(t1 + c, 1 - p)) / (1 - p);
}
function genericCount(mMain, t1, t2) {
  return Math.pow(10, RJ.a + RJ.b * (mMain - MC)) * omoriIntegral(t1, t2, RJ.c, RJ.p);
}
function fitOmori(times, T) {          // MLE for K, p with c fixed; times are days since mainshock
  const ts = times.filter((t) => t > 0 && t <= T);
  const n = ts.length;
  if (n < 5) return null;
  let best = null;
  for (let p = 0.5; p <= 2.0001; p += 0.01) {
    const I = omoriIntegral(0, T, C_FIX, p);
    const K = n / I;
    let sumLog = 0; for (const t of ts) sumLog += Math.log(t + C_FIX);
    const ll = n * Math.log(K) - p * sumLog - n;
    if (!best || ll > best.ll) best = { K, p, c: C_FIX, ll, n };
  }
  return best;
}
const probAtLeastOne = (n, m) => 1 - Math.exp(-n * Math.pow(10, -B_VALUE * (m - MC)));

/* ---------- intensity model ---------- */
function mmiAt(mag, rhyp) {
  const r = Math.max(rhyp, 1);
  let m = AWW.c0 + AWW.c1 * mag + AWW.c2 * Math.log(Math.sqrt(r * r + (AWW.m1 + AWW.m2 * Math.exp(mag - 5)) ** 2));
  if (r > 50) m += AWW.c4 * Math.log(r / 50);
  return m;
}
function epiRadiusFor(level, mag, depth) {  // epicentral distance where median MMI drops to `level`
  if (mmiAt(mag, depth) < level) return 0;
  let lo = depth, hi = 4000;
  if (mmiAt(mag, hi) >= level) return hi;
  for (let i = 0; i < 60; i++) { const mid = (lo + hi) / 2; (mmiAt(mag, mid) >= level ? (lo = mid) : (hi = mid)); }
  return Math.sqrt(Math.max(lo * lo - depth * depth, 0));
}

/* ---------- state ---------- */
let CAT = [], SEQS = [], seq = null, tNow = 1, win = 7, playing = null;
let source = null;
let mapSeq, seqLayer, mapAlert, alertLayer;

/* ---------- section 1: catalogue map ---------- */
function wheelOnClick(map) {
  // Wheel zoom only after the reader clicks the map, so scrolling the page never gets stuck on it
  const hint = L.control({ position: "bottomleft" });
  hint.onAdd = () => { const d = L.DomUtil.create("div", "map-hint"); d.textContent = T.wheelHint; return d; };
  hint.addTo(map);
  map.on("click focus", () => { map.scrollWheelZoom.enable(); map.getContainer().classList.add("wheel-on"); });
  map.on("mouseout blur", () => { map.scrollWheelZoom.disable(); map.getContainer().classList.remove("wheel-on"); });
}
function tiles(map) {
  wheelOnClick(map);
  // Esri light grey canvas: free, no API key, attribution required
  const esri = "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/";
  L.tileLayer(esri + "World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}", {
    attribution: "Basemap &copy; Esri, HERE, Garmin, &copy; OpenStreetMap contributors", maxZoom: 16
  }).addTo(map);
  L.tileLayer(esri + "World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}", { maxZoom: 16 }).addTo(map);
}
function cityIcon(filled) {
  return L.divIcon({ className: "", iconSize: [9, 9],
    html: `<div style="width:9px;height:9px;border:1.5px solid #a3171b;background:${filled ? "#a3171b" : "#fff"}"></div>` });
}
const starIcon = L.divIcon({ className: "", iconSize: [26, 26], iconAnchor: [13, 13],
  html: '<svg width="26" height="26" viewBox="0 0 24 24"><path d="M12 2l2.9 6.6 7.1.6-5.4 4.7 1.6 7-6.2-3.7-6.2 3.7 1.6-7L2 9.2l7.1-.6z" fill="#a3171b" stroke="#000" stroke-width="1"/></svg>' });

function drawCatalogue() {
  const map = L.map("map-cat", { preferCanvas: true, scrollWheelZoom: false }).setView([42, 75.5], 5);
  tiles(map);
  for (const [time, lat, lon, depth, mag, place] of CAT) {
    const col = depth <= 30 ? "#2b2b2b" : depth <= 70 ? "#7a7a7a" : "#b8b8b8";
    L.circleMarker([lat, lon], { radius: Math.max(1.2, (mag - 3.6) * 2.6), color: col, weight: 0.6, fillColor: col, fillOpacity: 0.45 })
      .bindPopup(`<b>M${mag.toFixed(1)}</b>, ${time.slice(0, 10)}<br>${place}<br>${T.depth} ${depth} ${T.km}`).addTo(map);
  }
  for (const c of CITIES) L.marker([c.lat, c.lon], { icon: cityIcon(true) }).bindTooltip(c.name).addTo(map);
  $("n-events").textContent = CAT.length.toLocaleString("en-GB");
}

/* ---------- section 2: forecast replay ---------- */
function initForecast() {
  const sel = $("seq-select");
  SEQS.forEach((s, i) => {
    const o = document.createElement("option");
    o.value = i; o.textContent = `M${s.mag.toFixed(1)}  ${s.time.slice(0, 10)}  ${s.place}`;
    sel.appendChild(o);
  });
  const wushi = SEQS.findIndex((s) => s.time.startsWith("2024-01-22"));
  sel.value = wushi >= 0 ? wushi : 0;
  mapSeq = L.map("map-seq", { scrollWheelZoom: false }); tiles(mapSeq);
  seqLayer = L.layerGroup().addTo(mapSeq);

  sel.addEventListener("change", () => { selectSequence(+sel.value); });
  $("win-select").addEventListener("change", (e) => { win = +e.target.value; updateForecast(); });
  $("t-slider").addEventListener("input", (e) => { stopPlay(); tNow = sliderToT(+e.target.value); updateForecast(); });
  $("play").addEventListener("click", () => playing ? stopPlay() : startPlay());
  selectSequence(+sel.value);
}
function startPlay() {
  const s = $("t-slider"); if (+s.value >= 1000) s.value = 0;
  $("play").textContent = $("play").dataset.pause || "Pause";
  playing = setInterval(() => {
    s.value = Math.min(1000, +s.value + 4); tNow = sliderToT(+s.value); updateForecast();
    if (+s.value >= 1000) stopPlay();
  }, 70);
}
function stopPlay() { if (playing) clearInterval(playing); playing = null; $("play").textContent = $("play").dataset.play || "Play"; }

function selectSequence(i) {
  seq = SEQS[i];
  seq.timesC = seq.aftershocks.filter((a) => a[4] >= MC - 1e-9).map((a) => a[0]).sort((x, y) => x - y);
  mapSeq.fitBounds(circleBounds(seq.lat, seq.lon, seq.radius_km), { padding: [10, 10] });
  tNow = sliderToT(+$("t-slider").value);
  setSource({ lat: seq.lat, lon: seq.lon, depth: seq.depth, mag: seq.mag,
    label: T.mainshock(seq.mag.toFixed(1), seq.time.slice(0, 10), Math.round(seq.depth)) });
  updateForecast();
}

function updateForecast() {
  if (!seq) return;
  const T0 = tNow, T2 = T0 + win;
  $("t-label").textContent = fmtTime(T0);

  // map
  seqLayer.clearLayers();
  L.circle([seq.lat, seq.lon], { radius: seq.radius_km * 1000, color: "#777", weight: 1, dashArray: "4 4", fill: false }).addTo(seqLayer);
  for (const a of seq.aftershocks) {
    const [dt, lat, lon, depth, mag] = a;
    let m = null;
    const rad = Math.max(2, (mag - 3.5) * 3.2);
    if (dt <= T0) m = L.circleMarker([lat, lon], { radius: rad, color: "#000", weight: 0.8, fillColor: "#000", fillOpacity: dt > T0 - win ? 0.6 : 0.2 });
    else if (dt <= T2) m = L.circleMarker([lat, lon], { radius: rad + 1, color: "#a3171b", weight: 2, fill: false });
    if (m) {
      m.bindTooltip(T.afterTip(mag.toFixed(1), fmtTime(dt), depth));
      m.on("click", () => setSource({ lat, lon, depth, mag, label: T.aftershock(mag.toFixed(1), fmtTime(dt), depth) }));
      m.addTo(seqLayer);
    }
  }
  L.marker([seq.lat, seq.lon], { icon: starIcon }).bindTooltip(`${T.mainshockTip} M${seq.mag.toFixed(1)}`)
    .on("click", () => setSource({ lat: seq.lat, lon: seq.lon, depth: seq.depth, mag: seq.mag, label: T.mainshock(seq.mag.toFixed(1), seq.time.slice(0, 10), Math.round(seq.depth)) }))
    .addTo(seqLayer);

  // forecasts
  const nGen = genericCount(seq.mag, T0, T2);
  const fit = fitOmori(seq.timesC, T0);
  const nUpd = fit ? fit.K * omoriIntegral(T0, T2, fit.c, fit.p) : nGen;
  const future = seq.aftershocks.filter((a) => a[0] > T0 && a[0] <= T2);
  const obsN = future.filter((a) => a[4] >= MC - 1e-9).length;
  const obsMax = future.length ? Math.max(...future.map((a) => a[4])) : null;
  const truncated = T2 > T_MAX;

  const rows = [
    [T.rowN, fmt(nGen), fmt(nUpd), String(obsN)],
    [T.rowP5, pct(probAtLeastOne(nGen, 5)), pct(probAtLeastOne(nUpd, 5)), obsMax !== null && obsMax >= 5 ? T.yes : T.no],
    [T.rowP6, pct(probAtLeastOne(nGen, 6)), pct(probAtLeastOne(nUpd, 6)), obsMax !== null && obsMax >= 6 ? T.yes : T.no],
    [T.rowPar, T.fixed(dec(RJ.p)), fit ? T.fitted(dec(fit.p.toFixed(2)), fit.n) : T.fewEvents, obsMax !== null ? T.largest(obsMax.toFixed(1)) : T.noEvents]
  ];
  $("fc-table").querySelector("tbody").innerHTML = rows.map((r) =>
    `<tr><th>${r[0]}</th><td>${r[1]}</td><td>${r[2]}</td><td>${r[3]}</td></tr>`).join("");
  // Poisson 90% interval check for the updated model
  const lo = poissonQuantile(nUpd, 0.05), hi = poissonQuantile(nUpd, 0.95);
  const inside = obsN >= lo && obsN <= hi;
  $("fc-note").innerHTML = T.note(fmtTime(T0), fmtTime(Math.min(T2, T_MAX)), truncated, lo, hi, obsN, inside);
  drawChart(fit);
}
function poissonQuantile(mu, q) {
  let k = 0, p = Math.exp(-mu), cdf = p;
  while (cdf < q && k < 1000) { k++; p *= mu / k; cdf += p; }
  return k;
}

function drawChart(fit) {
  const svg = $("chart"), W = 460, H = 330, m = { l: 46, r: 12, t: 12, b: 40 };
  const x = (t) => m.l + (Math.log10(Math.max(t, T_MIN)) - Math.log10(T_MIN)) / (Math.log10(T_MAX) - Math.log10(T_MIN)) * (W - m.l - m.r);
  const total = seq.timesC.length;
  const genTot = genericCount(seq.mag, 0, T_MAX);
  const updTot = fit ? fit.K * omoriIntegral(0, T_MAX, fit.c, fit.p) : genTot;
  const yMax = Math.ceil(Math.max(total, genTot, Math.min(updTot, 3 * Math.max(total, genTot))) * 1.1 / 5) * 5 || 5;
  const y = (n) => H - m.b - Math.min(n, yMax) / yMax * (H - m.t - m.b);
  let s = "";
  // axes and grid
  for (const t of [0.01, 0.1, 1, 10, 100]) {
    s += `<line x1="${x(t)}" x2="${x(t)}" y1="${m.t}" y2="${H - m.b}" stroke="#e6e6e6"/>`;
    s += `<text x="${x(t)}" y="${H - m.b + 15}" text-anchor="middle">${T.ticks[t]}</text>`;
  }
  const step = yMax <= 20 ? 5 : yMax <= 60 ? 10 : yMax <= 150 ? 25 : 50;
  for (let n = 0; n <= yMax; n += step) {
    s += `<line x1="${m.l}" x2="${W - m.r}" y1="${y(n)}" y2="${y(n)}" stroke="#eee"/>`;
    s += `<text x="${m.l - 6}" y="${y(n) + 4}" text-anchor="end">${n}</text>`;
  }
  s += `<line x1="${m.l}" x2="${W - m.r}" y1="${H - m.b}" y2="${H - m.b}" stroke="#333"/>`;
  s += `<line x1="${m.l}" x2="${m.l}" y1="${m.t}" y2="${H - m.b}" stroke="#333"/>`;
  s += `<text x="${(W + m.l) / 2}" y="${H - 6}" text-anchor="middle">${T.xAxis}</text>`;
  s += `<text transform="translate(12 ${(H - m.b + m.t) / 2}) rotate(-90)" text-anchor="middle">${T.yAxis}</text>`;
  // model curves
  const grid = []; for (let i = 0; i <= 160; i++) grid.push(Math.pow(10, Math.log10(T_MIN) + i / 160 * (Math.log10(T_MAX) - Math.log10(T_MIN))));
  const path = (f, ts) => ts.map((t, i) => (i ? "L" : "M") + x(t).toFixed(1) + " " + y(f(t)).toFixed(1)).join(" ");
  s += `<path d="${path((t) => genericCount(seq.mag, 0, t), grid)}" fill="none" stroke="#777" stroke-width="1.5" stroke-dasharray="5 4"/>`;
  if (fit) {
    const f = (t) => fit.K * omoriIntegral(0, t, fit.c, fit.p);
    s += `<path d="${path(f, grid.filter((t) => t <= tNow).concat([tNow]))}" fill="none" stroke="#a3171b" stroke-width="2"/>`;
    s += `<path d="${path(f, [tNow].concat(grid.filter((t) => t > tNow)))}" fill="none" stroke="#a3171b" stroke-width="2" stroke-dasharray="2 3"/>`;
  }
  // observed steps
  const stepPath = (ts, n0) => { let d = "", n = n0; for (const t of ts) { d += `L${x(t).toFixed(1)} ${y(n).toFixed(1)} L${x(t).toFixed(1)} ${y(n + 1).toFixed(1)} `; n++; } return [d, n]; };
  const past = seq.timesC.filter((t) => t <= tNow), fut = seq.timesC.filter((t) => t > tNow);
  let [d1, n1] = stepPath(past, 0);
  s += `<path d="M${x(T_MIN)} ${y(0)} ${d1} L${x(tNow)} ${y(n1)}" fill="none" stroke="#000" stroke-width="2"/>`;
  let [d2, n2] = stepPath(fut, n1);
  s += `<path d="M${x(tNow)} ${y(n1)} ${d2} L${x(T_MAX)} ${y(n2)}" fill="none" stroke="#000" stroke-opacity="0.3" stroke-width="1.5"/>`;
  // now line and window
  s += `<rect x="${x(tNow)}" y="${m.t}" width="${Math.max(0, x(Math.min(tNow + win, T_MAX)) - x(tNow))}" height="${H - m.t - m.b}" fill="#a3171b" fill-opacity="0.07"/>`;
  s += `<line x1="${x(tNow)}" x2="${x(tNow)}" y1="${m.t}" y2="${H - m.b}" stroke="#a3171b"/>`;
  // legend
  const lg = [["#000", ""], ["rgba(0,0,0,.3)", ""], ["#777", "5 4"], ["#a3171b", ""]].map((a, i) => a.concat([T.legend[i]]));
  lg.forEach(([c, da, t], i) => {
    const yy = m.t + 10 + i * 15;
    s += `<line x1="${m.l + 10}" x2="${m.l + 34}" y1="${yy}" y2="${yy}" stroke="${c}" stroke-width="2" stroke-dasharray="${da}"/><text x="${m.l + 40}" y="${yy + 4}">${t}</text>`;
  });
  svg.innerHTML = s;
}

/* ---------- section 3: targeted alerts ---------- */
function initAlerts() {
  mapAlert = L.map("map-alert", { scrollWheelZoom: false }).setView([42, 76], 5); tiles(mapAlert);
  alertLayer = L.layerGroup().addTo(mapAlert);
  for (const id of ["mmi-thr", "p-thr", "r-thr"]) $(id).addEventListener("input", updateAlerts);
}
function setSource(s) { source = s; $("src-label").innerHTML = `<b>${T.source}</b> ${s.label}`; updateAlerts(); }

function updateAlerts() {
  if (!source || !mapAlert) return;
  const thr = +$("mmi-thr").value, pThr = +$("p-thr").value / 100, rThr = +$("r-thr").value;
  $("p-label").textContent = Math.round(pThr * 100) + "%"; $("r-label").textContent = rThr + " " + T.km;
  const { lat, lon, depth, mag } = source;
  alertLayer.clearLayers();

  // intensity zones, outermost first
  const shades = { 3: 0.06, 4: 0.12, 5: 0.2, 6: 0.3, 7: 0.42 };
  let maxR = 0;
  for (let lvl = 3; lvl <= 7; lvl++) {
    const R = epiRadiusFor(lvl - 0.5, mag, depth);  // rounds to this level or above
    if (R <= 0) continue;
    maxR = Math.max(maxR, R);
    L.circle([lat, lon], { radius: R * 1000, color: "#555", weight: 0.6, fillColor: "#000", fillOpacity: shades[lvl] - (shades[lvl - 1] || 0) })
      .bindTooltip(T.zone(ROMAN[lvl]), { sticky: true }).addTo(alertLayer);
  }
  L.circle([lat, lon], { radius: rThr * 1000, color: "#a3171b", weight: 1.5, dashArray: "6 5", fill: false, interactive: false }).addTo(alertLayer);
  L.marker([lat, lon], { icon: starIcon }).addTo(alertLayer);

  const rows = CITIES.map((c) => {
    const repi = haversine(lat, lon, c.lat, c.lon);
    const rhyp = Math.sqrt(repi * repi + depth * depth);
    const mmi = mmiAt(mag, rhyp);
    const p = 1 - normCdf((thr - 0.5 - mmi) / AWW.sigma);
    return { ...c, repi, mmi, p, tgt: p >= pThr, rad: repi <= rThr };
  }).sort((a, b) => a.repi - b.repi);

  for (const r of rows) {
    L.marker([r.lat, r.lon], { icon: cityIcon(r.tgt) })
      .bindTooltip(T.cityTip(r.name, Math.round(r.repi), r.mmi.toFixed(1), ROMAN[thr], pct(r.p)))
      .addTo(alertLayer);
  }
  mapAlert.fitBounds(circleBounds(lat, lon, Math.min(Math.max(rThr, maxR), 900)), { padding: [8, 8] });

  const sum = (arr) => arr.reduce((s, r) => s + r.pop, 0);
  const tg = rows.filter((r) => r.tgt), rd = rows.filter((r) => r.rad);
  const over = rows.filter((r) => r.rad && !r.tgt), miss = rows.filter((r) => !r.rad && r.tgt);
  $("alert-summary").innerHTML = `
    <thead><tr><th></th><th>${T.targeted}</th><th>${T.radius}</th></tr></thead>
    <tbody>
      <tr><th>${T.citiesAlerted}</th><td>${tg.length}</td><td>${rd.length}</td></tr>
      <tr><th>${T.peopleAlerted}</th><td>${people(sum(tg))}</td><td>${people(sum(rd))}</td></tr>
      <tr><th>${T.over(ROMAN[thr])}</th><td>–</td><td>${over.length ? over.length + " " + T.cities + ", " + people(sum(over)) : T.none}</td></tr>
      <tr><th>${T.missed(ROMAN[thr])}</th><td>–</td><td class="${miss.length ? "miss" : ""}">${miss.length ? miss.map((r) => r.name).join(", ") : T.none}</td></tr>
    </tbody>`;
  $("alert-table").querySelector("tbody").innerHTML = rows.map((r) =>
    `<tr><td>${r.name}</td><td>${Math.round(r.repi)}</td><td>${r.mmi.toFixed(1)} (${ROMAN[Math.max(1, Math.min(10, Math.round(r.mmi)))]})</td>` +
    `<td>${pct(r.p)}</td><td class="${r.tgt ? "yes" : ""}">${r.tgt ? T.alert : "–"}</td><td>${r.rad ? T.alert : "–"}</td></tr>`).join("");
}

/* ---------- boot ---------- */
Promise.all([fetch(BASE + "data/catalogue.json").then((r) => r.json()), fetch(BASE + "data/sequences.json").then((r) => r.json())])
  .then(([cat, seqs]) => {
    CAT = cat; SEQS = seqs;
    drawCatalogue();
    initAlerts();
    initForecast();
  })
  .catch((e) => { document.querySelector("main").insertAdjacentHTML("afterbegin", `<p class="miss">${T.loadErr} ${e}</p>`); });
