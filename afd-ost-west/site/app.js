'use strict';

const LABELS = {
  populism: 'Populismus', nativism: 'Nativismus', homogeneity: 'Homogenität',
  anti_elitism: 'Anti-Elitismus', sovereignty: 'Volkssouveränität',
  ethnonationalism: 'Ethnonationalismus', xenophobia: 'Xenophobie'
};
const VIEWS = ['pop-total', 'pop-distribution', 'nat-distribution', 'high', 'age',
  'vote-curve', 'linear-example', 'logit', 'm1', 'm3', 'contrast', 'types'];
const TYPE_LABELS = ['Niedrig / niedrig', 'Hoch / niedrig', 'Niedrig / hoch', 'Hoch / hoch'];
const fmt = (value, digits = 1) => Number(value).toLocaleString('de-DE', { minimumFractionDigits: digits, maximumFractionDigits: digits });
const pct = value => fmt(value * 100) + ' %';
const esc = value => String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const colorClass = region => region === 'West' ? 'west' : 'east';

function minimumScore(values) {
  if (!values.length || values.some(v => !Number.isFinite(v) || v < 1 || v > 5)) throw new RangeError('Dimensionswerte müssen zwischen 1 und 5 liegen.');
  return Math.min(...values);
}
const INDEX_CONSTRUCTS = {
  populism: {
    label: 'Populismus',
    intro: 'Hier sind weitere Meinungen über Politik und Gesellschaft, denen manche Menschen zustimmen und andere nicht. Geben Sie bitte an, ob Sie diesen Meinungen zustimmen oder nicht.',
    dimensions: ['anti_elitism', 'sovereignty', 'homogeneity'],
    items: [
      { key: 'anti1', code: 'A', dimension: 'anti_elitism', text: 'Politiker reden zu viel und handeln zu wenig.', scale: 'agreement' },
      { key: 'homo1', code: 'B', dimension: 'homogeneity', text: 'Die normalen Bürger verbindet ein guter und ehrlicher Charakter.', scale: 'agreement' },
      { key: 'sov1', code: 'C', dimension: 'sovereignty', text: 'Das Volk sollte bei wichtigen politischen Sachfragen mittels Volksabstimmung das letzte Wort haben.', scale: 'agreement' },
      { key: 'homo2', code: 'D', dimension: 'homogeneity', text: 'Die normalen Bürger ziehen an einem Strang.', scale: 'agreement' },
      { key: 'anti2', code: 'E', dimension: 'anti_elitism', text: 'Die Unterschiede zwischen dem Volk und der sogenannten Elite sind viel größer als die Unterschiede innerhalb des Volkes.', scale: 'agreement' },
      { key: 'sov2', code: 'F', dimension: 'sovereignty', text: 'Das Volk und nicht die Politiker sollten die wichtigsten politischen Entscheidungen treffen.', scale: 'agreement' },
      { key: 'sov3', code: 'G', dimension: 'sovereignty', text: 'Die Politiker im Parlament müssen dem Willen des Volkes folgen.', scale: 'agreement' },
      { key: 'homo3', code: 'H', dimension: 'homogeneity', text: 'Die normalen Bürger teilen die gleichen Werte und Interessen.', scale: 'agreement' },
      { key: 'anti3', code: 'I', dimension: 'anti_elitism', text: 'Politiker kümmern sich darum, was einfache Leute denken.', scale: 'agreement', reverse: true }
    ]
  },
  nativism: {
    label: 'Nativismus',
    intro: 'Manche Menschen meinen, dass die folgenden Dinge wichtig sind, um wirklich Deutscher zu sein. Andere halten sie für nicht wichtig. Wie stufen Sie diese Dinge ein? Wie wichtig ist es…',
    dimensions: ['ethnonationalism', 'xenophobia'],
    items: [
      { key: 'ethn1_1', code: '1', dimension: 'ethnonationalism', text: '…in Deutschland geboren zu sein.', scale: 'importance' },
      { key: 'ethn1_2', code: '2', dimension: 'ethnonationalism', text: '…deutsche Vorfahren zu haben.', scale: 'importance' },
      { key: 'ethn1_3', code: '3', dimension: 'ethnonationalism', text: '… das ganze Leben in Deutschland verbracht zu haben?', scale: 'importance' },
      { key: 'ego_zuz', code: '4', dimension: 'xenophobia', text: 'Jetzt geht es um Zuzugsmöglichkeiten für Ausländer. Sollten die Zuzugsmöglichkeiten für Ausländer erleichtert oder eingeschränkt werden?', scale: 'immigration' },
      { key: 'ego_int', code: '5', dimension: 'xenophobia', text: 'Es gibt unterschiedliche Auffassungen darüber, wie sehr sich Ausländer in Deutschland anpassen sollten. Manche denken, dass sich Ausländer vollständig an die deutsche Kultur anpassen sollten. Andere denken, Ausländer sollten auch hier möglichst nach der eigenen Kultur leben können. Wie ist Ihre Meinung zu diesem Thema?', scale: 'assimilation', reverse: true },
      { key: 'isl_einsch', code: '6', dimension: 'xenophobia', text: 'Ausübung des islamischen Glaubens in Deutschland einschränken.', scale: 'agreement' },
      { key: 'isl_passt', code: '7', dimension: 'xenophobia', text: 'Der Islam passt in die deutsche Gesellschaft.', scale: 'agreement', reverse: true }
    ]
  }
};
const INDEX_SCALES = {
  agreement: { max: 5, low: 'stimme überhaupt nicht zu', high: 'stimme voll und ganz zu' },
  importance: { max: 5, low: 'Überhaupt nicht wichtig', high: 'Sehr wichtig' },
  immigration: { max: 7, low: 'Zuzug von Ausländern erleichtern', high: 'Zuzug von Ausländern einschränken' },
  assimilation: { max: 7, low: 'Ausländer sollten sich vollständig an die deutsche Kultur anpassen', high: 'Ausländer sollten möglichst nach eigener Kultur leben können' }
};
function scoreIndexItem(item, response) {
  if (response === '' || response === null || response === undefined) return null;
  const value = Number(response), max = INDEX_SCALES[item.scale].max;
  if (!Number.isInteger(value) || value < 1 || value > max) throw new RangeError('Ungültiger Antwortcode für ' + item.key);
  const recoded = max === 7 ? [1, 2, 3, 3, 3, 4, 5][value - 1] : value;
  return item.reverse ? 6 - recoded : recoded;
}
function constructIndex(key, answers) {
  const construct = INDEX_CONSTRUCTS[key];
  if (!construct) throw new RangeError('Unbekanntes Konstrukt.');
  const dimensions = construct.dimensions.map(dimension => {
    const items = construct.items.filter(item => item.dimension === dimension);
    const scores = items.map(item => scoreIndexItem(item, answers[item.key]));
    const answered = scores.filter(value => value !== null).length;
    const complete = answered === items.length;
    const sum = complete ? scores.reduce((total, value) => total + value, 0) : null;
    return { key: dimension, items, scores, answered, expected: items.length, sum, mean: complete ? sum / items.length : null };
  });
  const answered = dimensions.reduce((total, dimension) => total + dimension.answered, 0);
  const complete = answered === construct.items.length;
  const minimum = complete ? minimumScore(dimensions.map(dimension => dimension.mean)) : null;
  return { dimensions, answered, expected: construct.items.length, complete, minimum, normalized: complete ? (minimum - 1) / 4 : null };
}
function toCSV(rows) {
  const keys = Object.keys(rows[0] || {});
  const quote = value => '"' + (typeof value === 'number' ? String(value).replace('.', ',') : String(value ?? '')).replace(/"/g, '""') + '"';
  return '\ufeff' + [keys.map(quote).join(';'), ...rows.map(r => keys.map(k => quote(r[k])).join(';'))].join('\r\n');
}
function svgStart(width, height, description) {
  return '<svg xmlns="http://www.w3.org/2000/svg" class="chart" role="img" aria-label="' + esc(description) +
    '" viewBox="0 0 ' + width + ' ' + height + '"><title>' + esc(description) + '</title>';
}
function point(x, y, region) {
  return region === 'West'
    ? '<circle class="west" cx="' + x + '" cy="' + y + '" r="4"/>'
    : '<path class="east" d="M ' + x + ' ' + (y - 5) + ' l 5 5 -5 5 -5 -5 Z"/>';
}
function dotPlot(rows, width, { domain = [0, 1], unit = 'Anteil (%)', effect = false, contrast = false } = {}) {
  const groups = [...new Set(rows.map(r => r.label))];
  const left = contrast ? 20 : 46, right = width - 66, block = contrast ? 62 : 83, top = 12;
  const bottom = groups.length * block + top, height = bottom + 48;
  const x = v => left + (v - domain[0]) / (domain[1] - domain[0]) * (right - left);
  const ticks = contrast ? [-.1, 0, .1, .2, .3] : effect ? [-.1, 0, .2, .4, .6] : [0, .25, .5, .75, 1];
  const valueText = value => effect ? fmt(value * 100) + ' Prozentpunkte' : pct(value);
  const desc = rows.map(r => r.label + ', ' + r.region + ': ' + valueText(r.estimate) +
    (effect ? ' je Skaleneinheit' : '') + '; 95%-Intervall ' + valueText(r.lower) + ' bis ' + valueText(r.upper)).join('. ');
  let svg = svgStart(width, height, unit + '. ' + desc);
  for (const t of ticks) {
    svg += '<line class="' + (t === 0 ? 'baseline' : 'grid') + '" x1="' + x(t) + '" x2="' + x(t) + '" y1="25" y2="' + bottom + '"/>';
    svg += '<text class="tick" text-anchor="middle" x="' + x(t) + '" y="' + (bottom + 19) + '">' + fmt(t * 100, 0) + '</text>';
  }
  for (const [i, label] of groups.entries()) {
    const gy = top + i * block;
    svg += '<rect x="0" y="' + (gy - 4) + '" width="' + width + '" height="19" fill="white"/>';
    svg += '<text class="row-title" x="0" y="' + (gy + 9) + '">' + esc(label) + '</text>';
    for (const r of rows.filter(r => r.label === label)) {
      const y = gy + (contrast || r.region === 'West' ? 32 : 54);
      const cls = contrast ? 'contrast' : colorClass(r.region);
      const color = contrast ? '#374957' : r.region === 'West' ? '#005aa9' : '#ad5423';
      if (!contrast) svg += '<text x="0" y="' + (y + 4) + '" font-size="11" fill="' + color + '">' + r.region + '</text>';
      svg += '<path class="' + cls + ' ci" d="M ' + x(r.lower) + ' ' + y + ' H ' + x(r.upper) +
        ' M ' + x(r.lower) + ' ' + (y - 3) + ' v 6 M ' + x(r.upper) + ' ' + (y - 3) + ' v 6"/>';
      svg += contrast ? `<circle class="contrast" cx="${x(r.estimate)}" cy="${y}" r="4"/>` : point(x(r.estimate), y, r.region);
      svg += '<text class="value" text-anchor="end" x="' + (width - 1) + '" y="' + (y + 4) + '" fill="' +
        color + '">' + fmt(r.estimate * 100) + '</text>';
    }
  }
  return svg + '<text class="tick" text-anchor="middle" x="' + ((left + right) / 2) + '" y="' + (height - 3) + '">' + esc(unit) + '</text></svg>';
}
function distributionPlot(rows, width, measure) {
  const left = 36, right = width - 8, top = 38, bottom = 238, height = 294;
  const x = level => left + (level - .5) * (right - left) / 5;
  const y = share => bottom - share * (bottom - top);
  const series = [...new Set(rows.map(r => r.region))];
  const barWidth = Math.min(24, (right - left) / 5 * .78 / series.length);
  const barClass = region => region === 'Gesamt' ? 'pooled' : colorClass(region);
  const desc = LABELS[measure] + ', vollständige gewichtete Verteilung. ' +
    rows.map(r => 'Kategorie ' + r.level + ', ' + r.region + ': ' + pct(r.estimate)).join('. ');
  let svg = svgStart(width, height, desc);
  for (const [i, region] of series.entries()) {
    const lx = left + i * 65;
    svg += '<rect class="' + barClass(region) + '" x="' + lx + '" y="7" width="8" height="10"/>' +
      '<text class="tick" x="' + (lx + 12) + '" y="16">' + esc(region) + '</text>';
  }
  for (const t of [0, .25, .5, .75, 1]) {
    svg += '<line class="grid" x1="' + left + '" x2="' + right + '" y1="' + y(t) + '" y2="' + y(t) + '"/>';
    svg += '<text class="tick" text-anchor="end" x="' + (left - 7) + '" y="' + (y(t) + 4) + '">' + (t * 100) + '</text>';
  }
  for (const r of rows) {
    const cx = x(r.level) + (series.indexOf(r.region) - (series.length - 1) / 2) * barWidth;
    svg += '<rect class="' + barClass(r.region) + '" x="' + (cx - barWidth / 2 + 1) + '" y="' + y(r.estimate) +
      '" width="' + (barWidth - 2) + '" height="' + (bottom - y(r.estimate)) + '"><title>' +
      esc(r.region + ', Kategorie ' + r.level + ': ' + pct(r.estimate)) + '</title></rect>';
    svg += '<path class="ci" stroke="#1f2933" d="M ' + cx + ' ' + y(r.lower) + ' V ' + y(r.upper) + '"/>';
    if (series.length === 1) svg += '<text class="tick" text-anchor="middle" x="' + cx +
      '" y="' + (y(r.upper) - 6) + '">' + fmt(r.estimate * 100) + '</text>';
  }
  for (let level = 1; level <= 5; level++) {
    svg += '<text class="tick" text-anchor="middle" x="' + x(level) + '" y="258">' + level + '</text>';
    if (level === 1 || level === 5) svg += '<text class="tick" text-anchor="middle" x="' + x(level) + '" y="275">' + (level === 1 ? 'niedrig' : 'hoch') + '</text>';
  }
  return svg + '<text class="tick" x="' + left + '" y="291">Anteil (%) · Indexkategorien</text></svg>';
}
function tableHTML(rows, columns) {
  return '<table><thead><tr>' + columns.map(c => '<th scope="col">' + esc(c[1]) + '</th>').join('') +
    '</tr></thead><tbody>' + rows.map(r => '<tr>' + columns.map(c => '<td>' + esc(typeof c[2] === 'function' ? c[2](r[c[0]]) : r[c[0]]) + '</td>').join('') + '</tr>').join('') + '</tbody></table>';
}

function lectureCurve(width) {
  const values = [1, 2.7, 6.7, 15.4, 30.3];
  const x = i => 34 + i * (width - 68) / 4;
  const y = percent => 184 - percent * 3.6;
  let svg = svgStart(width, 223, 'Folie 35. AfD-Wahlwahrscheinlichkeit nach Zustimmung, von 1 bis 5: 1,0 %, 2,7 %, 6,7 %, 15,4 %, 30,3 %.');
  for (const tick of [0, 10, 20, 30, 40]) {
    svg += `<line class="grid" x1="32" x2="${width - 18}" y1="${y(tick)}" y2="${y(tick)}"/>
      <text class="tick" x="25" y="${y(tick) + 4}" text-anchor="end">${tick}</text>`;
  }
  const points = values.map((value, i) => x(i) + ',' + y(value)).join(' ');
  svg += '<polyline points="' + points + '" fill="none" stroke="#465765" stroke-width="2"/>';
  for (const [i, value] of values.entries()) {
    svg += `<circle class="pooled" r="4" cx="${x(i)}" cy="${y(value)}"/>
      <text class="row-title" x="${x(i)}" y="${y(value) - 9}" text-anchor="middle">${fmt(value)} %</text>
      <text class="tick" x="${x(i)}" y="202" text-anchor="middle">${i + 1}</text>`;
  }
  return svg + '<text class="tick" x="4" y="17">Wahrscheinlichkeit der AfD-Wahl (%)</text>' +
    '<text class="tick" x="' + width / 2 + '" y="220" text-anchor="middle">Zustimmung (1 = gering, 5 = hoch)</text></svg>';
}

if (typeof module !== 'undefined') module.exports = { minimumScore, constructIndex, scoreIndexItem, INDEX_CONSTRUCTS, INDEX_SCALES, toCSV, dotPlot, distributionPlot, VIEWS };
if (typeof document !== 'undefined') {
  const data = window.AFD_STUDY;
  if (!data?.ames?.length) throw new Error('Studienaggregate fehlen.');
  const $ = id => document.getElementById(id);
  let activeView = 0;
  const measureRows = (measure, age = 'all') => data.prevalence.filter(r => r.measure === measure && r.age_group === age);
  const baseN = 'Modellstichprobe: West n = 7.192, Ost n = 1.500. Gewichtet.';
  const prevalenceCaption = 'Kategorien 4/5, gewichteter Anteil an gültigen Angaben; Linien: 95%-Intervalle nach dem Originalverfahren.';
  function nNote(rows) {
    return rows.map(r => r.region + ': n = ' + fmt(r.n, 0) + '; ohne gültige Angabe oder Gewicht: ' + fmt(r.missing, 0)).join('. ') + '.';
  }
  function viewConfig(key) {
    const all = data.prevalence.filter(r => r.age_group === 'all' && ['populism', 'nativism'].includes(r.measure));
    if (key === 'pop-total' || key.endsWith('distribution')) {
      const measure = key.startsWith('pop') ? 'populism' : 'nativism';
      const pooled = data.pooled.filter(r => r.measure === measure);
      const regional = data.distributions.filter(r => r.measure === measure);
      const rows = key === 'pop-total' ? pooled : measure === 'nativism' ? [...pooled, ...regional] : regional;
      return {
        title: key === 'pop-total' ? 'Populismus in der gesamten Stichprobe' : LABELS[measure] + ' nach Wohnregion',
        label: key === 'pop-total' ? 'UNBEDINGTE VERTEILUNG' : 'BEDINGTE VERTEILUNG',
        caption: (key === 'pop-total' ? 'Gemeinsamer Nenner: ' + fmt(pooled[0].n, 0) + ' gültige Fälle aus beiden Regionen.' :
          'Jede Verteilung summiert sich für sich auf 100 %. ' + nNote(measureRows(measure))) +
          ' Balken zeigen gewichtete Anteile, Striche die 95%-Konfidenzintervalle.',
        draw: width => distributionPlot(rows, width, measure)
      };
    }
    if (key === 'high') return {
      title: 'Wie verbreitet sind hohe Werte?', label: 'WEG A / VERBREITUNG',
      caption: prevalenceCaption + ' Gültige und fehlende Fälle finden Sie im Explorer.',
      draw: width => dotPlot(all.map(r => ({ ...r, label: LABELS[r.measure] })), width)
    };
    if (key === 'age') {
      const rows = data.prevalence.filter(r => r.age_group !== 'all' && ['populism', 'nativism'].includes(r.measure));
      return {
        title: 'Hohe Werte nach Altersgruppe', label: 'ALTER / TABELLE 1',
        caption: prevalenceCaption + ' Alter in Welle 1. Gruppengrößen im Explorer.',
        draw: width => dotPlot(rows.map(r => ({ ...r, label: LABELS[r.measure] + ' · ' + (r.age_group === 'under50' ? 'unter 50' : 'ab 50') })), width)
      };
    }
    if (key === 'vote-curve') return {
      title: 'Wie ändert sich die Wahlwahrscheinlichkeit mit der Zustimmung?', label: 'VORLESUNG / FOLIE 35',
      caption: 'Aussage „Es leben zu viele Ausländer in Deutschland“. Von „stimme überhaupt nicht zu“ (1) bis „stimme voll zu“ (5). Werte der Vorlesungsfolie, getrennt von den Indexmodellen der Studie.',
      draw: lectureCurve
    };
    if (key === 'linear-example') return {
      title: 'Ein Schritt auf der Skala oder ein Wechsel der Gruppe?', label: 'FIKTIVES RECHENBEISPIEL / FOLIEN 36–37',
      caption: 'Vorhergesagte Wahlwahrscheinlichkeiten im fiktiven linearen Modell der Vorlesung. Lesen Sie für den Skalenschritt entlang einer Zeile und für den Gruppenvergleich innerhalb einer Spalte.',
      draw: () => tableHTML([{group:'Männer', x2:'25 %', x3:'30 %'}, {group:'Frauen', x2:'15 %', x3:'20 %'}],
        [['group', 'Gruppe'], ['x2', 'Ablehnung 2'], ['x3', 'Ablehnung 3']])
    };
    if (key === 'logit') {
      const west = data.coefficients.filter(r => r.region === 'West');
      const rows = west.map(r => {
        const east = data.coefficients.find(e => e.region === 'Ost' && e.model === r.model && e.measure === r.measure);
        const cell = estimate => fmt(estimate.estimate, 2) + ' (' + fmt(estimate.se, 2) + ')';
        return {model:r.model, measure:LABELS[r.measure], west:cell(r), east:cell(east)};
      });
      return {
        title: 'Wie lesen Sie Tabelle 2?', label: 'LOGISTISCHE REGRESSION / FOLIE 38',
        caption: 'Auszug aus den nachgerechneten Modellen. Koeffizient β auf der Logit-Skala, robuster Standardfehler in Klammern. Alle Modelle berücksichtigen sechs Kontrollmerkmale. ' + baseN,
        draw: () => tableHTML(rows, [['model', 'Modell'], ['measure', 'Prädiktor'], ['west', 'West'], ['east', 'Ost']])
      };
    }
    if (key === 'm1' || key === 'm3') {
      const rows = data.ames.filter(r => key === 'm1' ? r.model !== 'M3' : r.model === 'M3');
      return {
        title: key === 'm1' ? 'Je eine Einstellung im Modell' : 'Populismus und Nativismus gemeinsam',
        label: key === 'm1' ? 'WEG B / M1 UND M2' : 'WEG B / M3',
        caption: 'AME: durchschnittliche lokale Steigung in Prozentpunkten je 0–1-Skaleneinheit, kein diskreter Min–Max-Sprung. Linien: robuste 95%-Intervalle. ' + baseN,
        draw: width => dotPlot(rows.map(r => ({ ...r, label: LABELS[r.measure] + (key === 'm1' ? ' · ' + r.model : '') })), width,
          { domain: [-.1, .65], unit: 'AME (Prozentpunkte / Skaleneinheit)', effect: true })
      };
    }
    if (key === 'contrast') return {
      title: 'Um wie viel steiler ist der Zusammenhang im Osten?', label: 'M3 / DIREKTER REGIONALVERGLEICH',
      caption: 'Punkt: Differenz der AME. Linie: 95%-Konfidenzintervall der Differenz, geschätzt für unabhängige regionale Stichproben. Bei null sind die mittleren Steigungen gleich.',
      draw: width => dotPlot(data.differences.map(r => ({ ...r, label: LABELS[r.measure], region: 'Ost minus West' })), width,
        {domain: [-.15,.3], unit: 'Ost − West (Prozentpunkte / Skaleneinheit)', effect:true, contrast:true})
    };
    return {
      title: 'Populismus / Nativismus: vier Typen', label: 'VORHERSAGEN / ABBILDUNG 4',
      caption: 'Gewichtete durchschnittliche Modellvorhersagen; Linien: robuste 95%-Intervalle. Typ jeweils für alle gesetzt, Kontrollen auf beobachteten Werten. ' + baseN,
      draw: width => dotPlot(data.predictions.map(r => ({ ...r, label: TYPE_LABELS[r.type - 1] })), width, { unit: 'AfD-Wahlwahrscheinlichkeit (%)' })
    };
  }
  function widthOf(host) { return Math.max(240, Math.floor(host.getBoundingClientRect().width || 540)); }
  function showView(index) {
    activeView = Math.max(0, Math.min(VIEWS.length - 1, index));
    const config = viewConfig(VIEWS[activeView]);
    $('figure-title').textContent = config.title;
    $('figure-label').textContent = config.label;
    $('figure-counter').textContent = String(activeView + 1).padStart(2, '0') + ' / ' + VIEWS.length;
    $('story-chart').innerHTML = config.draw(widthOf($('story-chart')));
    $('figure-caption').textContent = config.caption;
    document.querySelectorAll('.story-step').forEach((step, i) => step.classList.toggle('active', i === activeView));
    $('previous-view').disabled = activeView === 0;
    $('next-view').disabled = activeView === VIEWS.length - 1;
  }
  function renderMobileCharts() {
    document.querySelectorAll('.story-step').forEach(step => {
      const host = step.querySelector('.mobile-chart'), config = viewConfig(step.dataset.view);
      host.innerHTML = '<p class="eyebrow">' + esc(config.label) + '</p><h4>' + esc(config.title) + '</h4><div class="mobile-plot"></div><figcaption>' + esc(config.caption) + '</figcaption>';
      const plot = host.querySelector('.mobile-plot');
      plot.innerHTML = config.draw(widthOf(plot));
    });
  }
  const indexAnswers = {};
  function renderIndexForms() {
    $('index-forms').innerHTML = Object.entries(INDEX_CONSTRUCTS).map(([key, construct]) => {
      let previousDimension = null;
      const fields = construct.items.map(item => {
        const scale = INDEX_SCALES[item.scale];
        let heading = '';
        if (key === 'nativism' && item.dimension !== previousDimension) {
          heading = '<h4 class="index-dimension-heading">' + LABELS[item.dimension] + '</h4>';
          if (item.dimension === 'ethnonationalism') heading += '<p class="index-intro">' + esc(construct.intro) + '</p>';
        }
        previousDimension = item.dimension;
        const options = Array.from({ length: scale.max }, (_, i) => {
          const value = i + 1;
          const text = value === 1 ? value + ' – ' + scale.low : value === scale.max ? value + ' – ' + scale.high : String(value);
          return '<option value="' + value + '">' + esc(text) + '</option>';
        }).join('');
        const id = 'index-item-' + item.key;
        return heading + '<div class="index-item"><label for="' + id + '"><span class="index-item-code">ITEM ' + item.code + '</span>' +
          esc(item.text) + '</label><p class="index-endpoints" id="' + id + '-anchors">1 = ' + esc(scale.low) + '<br>' + scale.max + ' = ' + esc(scale.high) +
          '</p><select id="' + id + '" data-index-item="' + item.key + '" data-construct="' + key + '" aria-describedby="' + id + '-anchors ' + id +
          '-score"><option value="">Bitte auswählen</option>' + options + '</select><p class="index-item-score" id="' + id + '-score">Noch keine Antwort.</p></div>';
      }).join('');
      return '<div class="index-panel" id="index-panel-' + key + '"' + (key === 'nativism' ? ' hidden' : '') + '><div class="index-questionnaire">' +
        (key === 'populism' ? '<p class="index-intro">' + esc(construct.intro) + '</p>' : '') + fields +
        '<button type="button" class="button secondary" data-reset-index="' + key + '">Antworten für ' + construct.label + ' zurücksetzen</button>' +
        '<p class="small" id="index-reset-status-' + key + '" role="status"></p></div>' +
        '<aside class="index-result" aria-label="Berechnung des ' + construct.label + 'index"><p class="eyebrow">IHRE INDEXBERECHNUNG</p>' +
        '<h4>Von den Items zu den Teilskalen</h4><p class="index-progress" id="index-progress-' + key + '" role="status"></p>' +
        '<dl class="index-parts" id="index-parts-' + key + '"></dl><div class="index-total"><p>' + construct.label + 'index · Skala 1–5</p>' +
        '<output id="index-total-' + key + '">–</output><div class="scale-track" aria-hidden="true"><span id="index-marker-' + key + '" hidden></span></div>' +
        '<div class="scale-axis" aria-hidden="true"><span>1</span><span>2</span><span>3</span><span>4</span><span>5</span></div>' +
        '<p class="index-minimum" id="index-minimum-' + key + '"></p><p class="small" id="index-normalized-' + key + '"></p></div></aside></div>';
    }).join('');
  }
  function renderIndexResults() {
    for (const [key, construct] of Object.entries(INDEX_CONSTRUCTS)) {
      const result = constructIndex(key, indexAnswers);
      $('index-panel-' + key).hidden = $('index-construct').value !== key;
      $('index-progress-' + key).textContent = result.answered + ' von ' + result.expected + ' Items beantwortet.' +
        (result.complete ? ' Ihr Übungsindex beträgt ' + fmt(result.minimum, 2) + '.' : ' Der Gesamtindex erscheint nach allen Antworten.');
      $('index-parts-' + key).innerHTML = result.dimensions.map(dimension => {
        const values = dimension.scores.map(value => value === null ? '–' : value).join(' + ');
        const calculation = dimension.mean === null
          ? '<span class="index-equation">Gerichtete Werte: ' + values + '</span><span class="small">' + dimension.answered + ' von ' + dimension.expected + ' Items; Mittelwert folgt nach vollständiger Beantwortung.</span>'
          : '<span class="index-equation">(' + values + ') / ' + dimension.expected + ' = <strong>' + fmt(dimension.mean, 2) + '</strong></span><span class="small">Summe der gerichteten Itemwerte: ' + dimension.sum + '</span>';
        return '<div><dt>' + LABELS[dimension.key] + '</dt><dd>' + calculation + '</dd></div>';
      }).join('');
      $('index-total-' + key).textContent = result.complete ? fmt(result.minimum, 2) : '–';
      $('index-marker-' + key).hidden = !result.complete;
      if (result.complete) $('index-marker-' + key).style.left = ((result.minimum - 1) / 4 * 100) + '%';
      $('index-minimum-' + key).textContent = result.complete
        ? 'Minimum(' + result.dimensions.map(dimension => fmt(dimension.mean, 2)).join('; ') + ') = ' + fmt(result.minimum, 2)
        : 'Zuerst alle Teilskalen berechnen, dann ihr Minimum nehmen.';
      $('index-normalized-' + key).textContent = result.complete
        ? 'Auf der 0–1-Skala der Modelle: (' + fmt(result.minimum, 2) + ' − 1) / 4 = ' + fmt(result.normalized, 3) + '. Berechnet wird mit ungerundeten Werten.'
        : 'Für die Modelle wird der fertige Index mit (Index − 1) / 4 auf 0–1 umgerechnet.';
      for (const item of construct.items) {
        const response = indexAnswers[item.key], score = scoreIndexItem(item, response);
        let note = 'Noch keine Antwort.';
        if (score !== null) {
          note = 'Gerichteter Itemwert: ' + score;
          if (INDEX_SCALES[item.scale].max === 7) note += item.reverse ? ' (auf fünf Stufen rekodiert und umgepolt).' : ' (auf fünf Stufen rekodiert).';
          else note += item.reverse ? ' (umgepolt: 6 − ' + response + ').' : '.';
        }
        $('index-item-' + item.key + '-score').textContent = note;
      }
    }
  }
  function clearIndexAnswers(key) {
    const constructs = key ? [INDEX_CONSTRUCTS[key]] : Object.values(INDEX_CONSTRUCTS);
    for (const construct of constructs) for (const item of construct.items) {
      delete indexAnswers[item.key];
      $('index-item-' + item.key).value = '';
    }
    renderIndexResults();
  }
  const resultColumns = [
    ['region', 'Region'], ['estimate', 'Anteil', pct], ['lower', '95 % unten', pct],
    ['upper', '95 % oben', pct], ['n', 'Gültige Fälle n', v => fmt(v, 0)],
    ['missing', 'Ohne gültige Angabe/Gewicht', v => fmt(v, 0)]
  ];
  function selectedRows() { return measureRows($('measure').value, $('age-group').value); }
  function renderExplorer() {
    const measure = $('measure').value, rows = selectedRows();
    $('explorer-chart').innerHTML = dotPlot(rows.map(r => ({ ...r, label: LABELS[measure] })), widthOf($('explorer-chart')));
    $('explorer-n').textContent = nNote(rows);
    $('explorer-table').innerHTML = tableHTML(rows, resultColumns);
    const dist = data.distributions.filter(r => r.measure === measure);
    $('distribution-chart').innerHTML = distributionPlot(dist, widthOf($('distribution-chart')), measure);
    $('distribution-table').innerHTML = tableHTML(dist, [['level', 'Kategorie'], ...resultColumns]);
  }
  function reflection() {
    const intros = {
      distribution: 'Sie hatten zunächst Unterschiede in der Verbreitung erwartet.',
      association: 'Sie hatten zunächst Unterschiede im Zusammenhang mit der Wahl erwartet.',
      both: 'Sie hatten zunächst beide Wege erwartet.',
      neither: 'Sie hatten zunächst keinen der beiden Wege erwartet.',
      '': 'Auch ohne anfängliche Vermutung können Sie die beiden Wege jetzt auseinanderhalten.'
    };
    $('expectation-reflection').textContent = intros[$('expectation').value] + ' Die Studie findet Hinweise für beide Wege. Für die Stärke des Zusammenhangs ist besonders Nativismus relevant. Der Stimmenabstand ist damit nicht vollständig erklärt.';
  }
  const questions = [
    {
      text: '1. Der Zweitstimmenanteil der AfD war 2017 im Osten höher. Was folgt daraus allein?',
      answers: ['Dort muss es entsprechend mehr Menschen mit nativistischen Einstellungen geben.', 'Die Einstellungen können verbreiteter sein, stärker mit der Wahl zusammenhängen oder beides.'],
      correct: 1, feedback: 'Ein Wahlergebnis unterscheidet nicht zwischen der Verteilung einer Einstellung und ihrem Zusammenhang mit der Parteiwahl.'
    },
    {
      text: '2. Drei Populismusdimensionen haben die Werte 5, 5 und 2. Wie hoch ist der Index nach der Minimumregel?',
      answers: ['2', '4', '5'], correct: 0,
      feedback: 'Das Minimum ist 2. Ein Durchschnitt von 4 würde zulassen, dass hohe Werte einen niedrigen Wert ausgleichen.'
    },
    {
      text: '3. Was trägt das Paneldesign zur Erklärung bei?',
      answers: ['Es beweist, dass Nativismus die AfD-Wahl kausal verursacht.', 'Es sichert die zeitliche Reihenfolge der Messungen; alternative Erklärungen bleiben möglich.'],
      correct: 1, feedback: 'Zeitliche Reihenfolge und Kontrollen stärken die Interpretation, ersetzen aber keine zufällige Zuweisung oder andere tragfähige kausale Identifikation.'
    }
  ];
  function renderQuiz() {
    $('quiz').innerHTML = questions.map((q, i) => '<fieldset><legend>' + esc(q.text) + '</legend><div class="quiz-options">' +
      q.answers.map((answer, j) => '<button type="button" data-question="' + i + '" data-answer="' + j + '" aria-pressed="false">' + esc(answer) + '</button>').join('') +
      '</div><p class="quiz-feedback" id="feedback-' + i + '" role="status" hidden></p></fieldset>').join('');
  }
  function download(name, value, type) {
    const url = URL.createObjectURL(new Blob([value], { type }));
    const a = document.createElement('a');
    a.href = url; a.download = name; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  $('quiz').addEventListener('click', event => {
    const button = event.target.closest('[data-question]');
    if (!button) return;
    const i = Number(button.dataset.question), q = questions[i], correct = Number(button.dataset.answer) === q.correct;
    button.closest('fieldset').querySelectorAll('button').forEach(b => {
      const selected = b === button;
      b.classList.toggle('selected', selected);
      b.setAttribute('aria-pressed', String(selected));
    });
    $('feedback-' + i).hidden = false;
    $('feedback-' + i).textContent = (correct ? 'Richtig. ' : 'Noch einmal überlegen: ') + q.feedback;
  });
  $('index-construct').addEventListener('change', renderIndexResults);
  $('index-forms').addEventListener('change', event => {
    const field = event.target.closest('[data-index-item]');
    if (!field) return;
    if (field.value === '') delete indexAnswers[field.dataset.indexItem];
    else indexAnswers[field.dataset.indexItem] = Number(field.value);
    $('index-reset-status-' + field.dataset.construct).textContent = '';
    renderIndexResults();
  });
  $('index-forms').addEventListener('click', event => {
    const button = event.target.closest('[data-reset-index]');
    if (!button) return;
    const key = button.dataset.resetIndex;
    clearIndexAnswers(key);
    $('index-reset-status-' + key).textContent = 'Ihre Antworten für ' + INDEX_CONSTRUCTS[key].label + ' wurden zurückgesetzt.';
  });
  $('measure').addEventListener('change', renderExplorer);
  $('age-group').addEventListener('change', renderExplorer);
  $('expectation').addEventListener('change', reflection);
  $('download-csv').addEventListener('click', () => download('afd-ost-west-' + $('measure').value + '-' + $('age-group').value + '.csv', toCSV(selectedRows().map(r => ({ ...r, definition: 'Hohe Ausprägung: Kategorien 4/5', source_doi: data.meta.doi, data_doi: data.meta.data_doi, data_version: data.meta.data_version }))), 'text/csv;charset=utf-8'));
  $('download-json').addEventListener('click', () => download('pesthy-2021-studienaggregate.json', JSON.stringify(data, null, 2), 'application/json'));
  $('reset').addEventListener('click', () => {
    $('expectation').value = '';
    $('index-construct').value = 'populism';
    clearIndexAnswers();
    $('measure').value = 'populism'; $('age-group').value = 'all';
    reflection(); renderQuiz(); renderExplorer();
    $('reset-status').textContent = 'Eigene Eingaben wurden zurückgesetzt.';
  });
  for (const [id, delta] of [['previous-view', -1], ['next-view', 1]]) $(id).addEventListener('click', () => {
    const next = Math.max(0, Math.min(VIEWS.length - 1, activeView + delta));
    showView(next);
    document.querySelector('[data-view="' + VIEWS[next] + '"]').scrollIntoView({ block: 'start', behavior: 'instant' });
  });
  const steps = [...document.querySelectorAll('.story-step')];
  function onScroll() {
    const midpoint = window.innerHeight * .45;
    const next = steps.findIndex(step => step.getBoundingClientRect().top > midpoint);
    const current = next < 0 ? steps.length - 1 : Math.max(0, next - 1);
    if (current !== activeView) showView(current);
    const height = document.documentElement.scrollHeight - window.innerHeight;
    $('progress').style.width = (height > 0 ? window.scrollY / height * 100 : 0) + '%';
  }
  let pending = false;
  window.addEventListener('scroll', () => {
    if (!pending) { pending = true; requestAnimationFrame(() => { onScroll(); pending = false; }); }
  }, { passive: true });
  let resizeTimer;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => { showView(activeView); renderMobileCharts(); renderExplorer(); }, 100);
  });
  document.querySelectorAll('.explorer details').forEach(el => el.addEventListener('toggle', () => { if (el.open) renderExplorer(); }));
  $('sample-flow').innerHTML = tableHTML(data.flow, [
    ['region', 'Region'], ['recruited', 'Ausgangspanel', v => fmt(v, 0)],
    ['valid_vote', 'Gültige Parteistimme', v => fmt(v, 0)], ['continuous_models', 'Modelle M1–M3', v => fmt(v, 0)]
  ]) + '<p class="small">Die Modelle vergleichen AfD-Stimmen mit anderen gültigen Parteistimmen. Nichtwahl und fehlende Wahlberichte zählen nicht als Nicht-AfD. Fehlende Gewichte bleiben ausgeschlossen.</p>';
  for (const [key, measure, region] of [['pop-west', 'populism', 'West'], ['pop-east', 'populism', 'Ost'], ['nat-west', 'nativism', 'West'], ['nat-east', 'nativism', 'Ost']]) {
    document.querySelector('[data-stat="' + key + '"]').textContent = fmt(measureRows(measure).find(r => r.region === region).estimate * 100, 0);
  }
  const diff = data.differences.find(r => r.measure === 'nativism');
  $('ame-difference').textContent = fmt(diff.estimate * 100) + ' Prozentpunkte je Skaleneinheit (95%-Intervall: ' + fmt(diff.lower * 100) + ' bis ' + fmt(diff.upper * 100) + ')';
  $('provenance').textContent = 'Datenversion ' + data.meta.data_version + ' · DTA-MD5 ' + data.meta.source_md5 + ' · R-Replikation mit dokumentierter Skalenrekonstruktion. Keine Individualdaten in dieser Anwendung.';
  renderIndexForms(); renderIndexResults(); renderQuiz(); reflection(); showView(0); renderMobileCharts(); renderExplorer();
}
