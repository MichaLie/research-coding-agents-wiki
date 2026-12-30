/* One local data source. Neither the query nor the chosen data class goes into a URL. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const {tools, education, routes, warnings, locations} = JSON.parse($('catalogue-data').textContent);
  const educationIDs = new Set(education);
  const byID = new Map(tools.map(row => [row.id, row]));
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c =>
    ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
  const fold = value => String(value ?? '').normalize('NFKC').toLowerCase().trim().replace(/\s+/g,' ');
  const name = row => row.current_name || row.name;
  const typeNames = {ide:'IDE / editor', cli:'Terminal / CLI', cloud:'Cloud / autonomous', data:'Data analysis / notebook'};
  const typeShort = {ide:'IDE', cli:'CLI', cloud:'Cloud', data:'Data'};
  const handling = {local:'Local / self-hosted', zdr:'Zero-retention', 'no-train':'No training',
    'opt-out':'Opt-out', trains:'Trains by default', unknown:'Unclear'};
  const capability = {frontier:'Frontier', strong:'Strong', capable:'Capable', basic:'Basic'};
  const classes = {nonsensitive:'Non-sensitive', personal:'Personal', special:'Special-category'};
  const ratings = {
    ok:  {text:'Suitable', icon:'✓', order:0},
    cfg: {text:'Conditions apply', icon:'△', order:1},
    no:  {text:'Unsuitable', icon:'×', order:2}
  };
  const labels = new Map();
  const searchText = new Map();
  const exactNames = new Map();
  for (const row of tools) {
    const names = new Set([row.name, row.current_name, ...(row.aliases || [])].map(fold).filter(Boolean));
    labels.set(row.id, names);
    for (const key of names) {
      if (!exactNames.has(key)) exactNames.set(key, new Set());
      exactNames.get(key).add(row.id);
    }
    searchText.set(row.id, fold([row.id, ...names, row.vendor, typeNames[row.type], row.notes,
      ...row.use_cases, row.model_backend, row.deployment].join(' ')));
  }

  // A local executable, a data-handling label and a controlled inference route
  // are distinct facts. The last one requires all of the recorded conditions.
  function controlled(row) {
    if (!locations[row.id]?.controlled) return false;
    const r = row.special_route;
    return r.boundary === 'customer-controlled' &&
      ['local-only','customer-controlled-endpoint'].includes(r.inference) &&
      ((row.suitability.special === 'cfg' && r.status === 'config-required' && r.required_controls.length > 0) ||
       (row.suitability.special === 'ok' && r.status === 'ready'));
  }
  const requirements = {
    inference: {label:'Model on this device', test:r => controlled(r) && locations[r.id].route === r.special_route.inference && locations[r.id].inference,
                help:CodingLocation.messages.inference},
    controlled:{label:'Institution-controlled', test:controlled,
                help:'Includes local inference and institution-controlled endpoints.'},
    client:    {label:'Local client', test:r => Boolean(locations[r.id]?.client),
                help:'The software can run locally. It may still use a remote model.'},
    education: {label:'Education or research plans', test:r => educationIDs.has(r.id),
                help:'Selected plan descriptions. Check eligibility and fees.'},
    oss:       {label:'Open-source software', test:r => r.openness === 'open-source' && r.license_status === 'confirmed' && Boolean(r.software_license),
                help:'An open licence for the software does not cover every connected service.'},
    established:{label:'Widely used', test:r => r.established, help:'Marked with a star in the catalogue.'}
  };
  const groupDefs = [
    {id:'typechips', field:'type', labels:typeNames},
    {id:'dhchips', field:'data_handling', labels:handling},
    {id:'capchips', field:'capability', labels:capability}
  ];
  const filters = Object.fromEntries([...groupDefs.map(g => g.id),'togchips'].map(id => [id, new Set()]));
  const chips = [];
  const selected = {dc:null, record:null, keywords:false, opened:new Set()};
  const q = $('q'), table = $('tb'), note = $('readerNote');
  const filterCount = () => Object.values(filters).reduce((n, group) => n + group.size, 0);
  const alphabetical = new Intl.Collator('en', {sensitivity:'base', numeric:true});

  function matchesFilters(row) {
    for (const {id, field} of groupDefs) {
      if (filters[id].size && !filters[id].has(row[field])) return false;
    }
    for (const key of filters.togchips) if (!requirements[key].test(row)) return false;
    return true;
  }
  const taskSearch = createTaskSearch({
    records:tools, displayName:name, coding:true, locations,
    fields:r=>({topic:[name(r),...r.use_cases].join(' '), use:r.notes, context:r.deployment,
      identity:[r.vendor,r.name,...(r.aliases || []),typeNames[r.type]].join(' ')}),
    constraints:{
      cli:r=>r.type==='cli', ide:r=>r.type==='ide',
      inference:requirements.inference.test, controlled:requirements.controlled.test,
      core:r=>r.openness==='open-core' && r.license_status==='confirmed' && Boolean(r.software_license),
      client:requirements.client.test, oss:requirements.oss.test, education:requirements.education.test,
      zdr:r=>r.data_handling==='zdr', noTrain:r=>r.data_handling==='no-train'
    }
  });

  function search() {
    const query = fold(q.value);
    const isID = query.startsWith('rca-');
    const exact = isID ? new Set(byID.has(query) ? [query] : []) : exactNames.get(query) || new Set();
    const tokens = query.split(' ').filter(Boolean);
    const named = new Set(exact);
    // Keep distinct products visible for family names such as Devin or Grok Build.
    if (!isID && exact.size) {
      for (const [id, terms] of labels) {
        if ([...terms].some(t => t.startsWith(query + ' '))) named.add(id);
      }
    }
    if (isID && !exact.size && selected.record !== query) {
      for (const id of byID.keys()) if (id.startsWith(query)) named.add(id);
    }
    const candidates = tools.filter(matchesFilters);
    const scores = taskSearch.begin(query, !isID && !exact.size);
    const broad = isID ? [] : candidates.filter(r => scores ? scores.has(r.id) :
      tokens.every(t => searchText.get(r.id).includes(t)));
    const direct = candidates.filter(r => named.has(r.id));
    const hidden = tools.filter(r => named.has(r.id) && !matchesFilters(r));
    const narrow = isID || (exact.size > 0 && !selected.keywords);
    const rows = narrow ? direct : broad;
    const rank = r => exact.has(r.id) ? 0 : named.has(r.id) ? 1 : 2;
    const suitability = r => selected.dc ? ratings[r.suitability[selected.dc]].order : 0;
    const order = Object.keys(typeNames);
    rows.sort((a,b) => rank(a) - rank(b) || suitability(a) - suitability(b)
      || (scores ? scores.get(b.id) - scores.get(a.id) : 0)
      || (query || selected.dc ? 0 : order.indexOf(a.type) - order.indexOf(b.type))
      || Number(b.established) - Number(a.established) || alphabetical.compare(name(a), name(b)));
    return {rows, query, exact, named, hidden, isID, narrow, other: broad.length - direct.length};
  }

  function buildChip(id, key, label, total, help) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'chip';
    button.dataset.k = key;
    button.title = help || (total + ' tools in the full catalogue');
    button.innerHTML = esc(label) + ' <span class="c">' + total + '</span>';
    button.addEventListener('click', () => {
      const group = filters[id];
      if (group.has(key)) group.delete(key);
      else group.add(key);
      render();
    });
    $(id).appendChild(button);
    chips.push({id, key, label, button});
  }
  for (const {id, field, labels:choices} of groupDefs) {
    for (const [key,label] of Object.entries(choices)) {
      const total = tools.filter(r => r[field] === key).length;
      if (total) buildChip(id,key,label,total);
    }
  }
  for (const [key,req] of Object.entries(requirements)) {
    buildChip('togchips',key,req.label,tools.filter(req.test).length,req.help);
  }

  function chooseClass(dc) {
    selected.dc = dc;
    render();
  }
  $('clear-class').addEventListener('click', () => {
    const current = selected.dc;
    chooseClass(null);
    document.querySelector('#dcb [data-dc="' + current + '"]')?.focus();
  });
  for (const button of document.querySelectorAll('.dc, .suitBtn')) {
    button.addEventListener('click', () => chooseClass(button.closest('[data-dc]').dataset.dc));
  }
  const shortcuts = [
    ['I have clinical data', () => { selected.dc = 'special'; }],
    ['Model on this device', () => filters.togchips.add('inference')],
    ['Find education or research plans', () => filters.togchips.add('education')],
    ['Include notebooks and data tools', () => filters.typechips.add('data')],
    ['Include frontier models', () => filters.capchips.add('frontier')]
  ];
  for (const [label, apply] of shortcuts) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'qcbtn';
    b.textContent = label;
    b.addEventListener('click', () => {
      apply();
      b.closest('details').open = false;
      render();
      $('results').focus({preventScroll:true});
      $('results').scrollIntoView({block:'start'});
    });
    $('qc').appendChild(b);
  }

  const compact = window.matchMedia('(max-width: 1010px)');
  const panel = $('filter-panel');
  panel.open = !compact.matches;
  compact.addEventListener('change', () => { panel.open = !compact.matches; });
  panel.addEventListener('toggle', syncControls);
  function syncControls() {
    for (const el of document.querySelectorAll('[data-dc]')) {
      const on = el.dataset.dc === selected.dc;
      el.classList.toggle('on', on);
      (el.querySelector('button') || el).setAttribute('aria-pressed',String(on));
    }
    const active = [];
    for (const {id,key,button,label} of chips) {
      const on = filters[id].has(key);
      button.classList.toggle('on', on);
      button.setAttribute('aria-pressed',String(on));
      if (on) active.push(label);
    }
    $('active').hidden = panel.open || !active.length;
    $('active').textContent = active.join(' · ');
    $('filter-total').textContent = active.length ? ' (' + active.length + ')' : '';
    $('clear-search').hidden = !q.value;
    $('clear-class').hidden = !selected.dc;
    $('refine').disabled = !filterCount();
    $('reset').disabled = !filterCount() && !selected.dc && !q.value && !selected.opened.size;
  }
  function counts(rows) {
    const count = {ok:0, cfg:0, no:0};
    if (selected.dc) for (const row of rows) count[row.suitability[selected.dc]]++;
    return count;
  }
  function explain(result) {
    const {rows, query, exact, named, hidden, isID, narrow, other} = result;
    const dc = selected.dc;
    const hint = $('dchint');
    const numbers = counts(rows);
    const total = rows.length + ' of ' + tools.length + ' tools';
    $('jump').textContent = rows.length ? 'View ' + rows.length + (rows.length === 1 ? ' tool ↓' : ' tools ↓') : 'See results ↓';
    $('count').textContent = dc ? total + ' · ' + classes[dc] + ' · ' + numbers.ok + ' suitable · '
      + numbers.cfg + ' conditional · ' + numbers.no + ' unsuitable' : total;
    hint.textContent = dc === 'special'
      ? 'This catalogue requires an institution-controlled setup for special-category data. Expand a tool to check its controls and remaining risks.'
      : dc ? 'The selected column shows the rating for your data. Unsuitable tools stay visible and are marked.'
      : 'Select a class to prioritise suitable tools and see the conditions for use.';
    if (!rows.length) $('count').textContent = 'No matching tools' + (dc ? ' · ' + classes[dc] + ' data' : '');
    if (taskSearch.location?.blocked) $('count').textContent = taskSearch.location.kind==='ask'?'Choose a setup':'Setup unconfirmed';
    if (filters.togchips.has('client')) {
      $('route-help').textContent = 'A local client can use a remote model. Choose Model on this device to narrow the list.';
    } else if (filters.togchips.has('inference') || filters.togchips.has('controlled')) {
      $('route-help').textContent = 'Model location is based on the recorded controlled setup. Check the settings, telemetry and integrations before use.';
    } else if (filters.dhchips.has('local')) {
      $('route-help').textContent = 'Local / self-hosted is a general handling label. To require the model itself to run locally, select Model on this device.';
    } else if (filters.togchips.has('education')) {
      $('route-help').textContent = 'These are selected education or research plans. Check fees, eligibility and current availability.';
    } else $('route-help').textContent = '';
    $('route-help').hidden = !$('route-help').textContent;
    const bits = [];
    if (isID && !named.size) {
      bits.push('<strong>This record ID is absent from this edition.</strong> Check the ID or search for a tool by name.');
    } else if (hidden.length) {
      const names = hidden.map(r => esc(name(r))).join(', ');
      bits.push('<strong>' + names + (hidden.length === 1 ? ' does' : ' do') + ' not match the selected filters.</strong>');
      if (hidden.length === 1 && filters.togchips.has('inference') && !requirements.inference.test(hidden[0])) {
        bits.push('This catalogue records no qualifying local inference setup for this tool.');
      }
      bits.push('<button type="button" class="inline" data-action="unfilter">Show without filters</button>');
    }
    if (!isID && named.size > 1 && narrow) bits.push('Several products share this name. Check the product and data conditions.');
    if (exact.size && !isID && other > 0) {
      if (!narrow) bits.push('Keyword results can include other tools that mention this name.');
      bits.push('<button type="button" class="inline" data-action="keywords">' +
        (narrow ? 'Include ' + other + ' other keyword ' + (other === 1 ? 'match' : 'matches') : 'Show named tools only') + '</button>');
    }
    if (query && rows.length === 1 && exact.size && !hidden.length && !isID) {
      const tool = rows[0];
      if (fold(name(tool)) !== query) bits.unshift('Also listed as <strong>' + esc(name(tool)) + '</strong>.');
    }
    note.hidden = bits.length === 0;
    note.innerHTML = bits.join(' ');
    $('legend').hidden = !rows.length;
    $('empty').hidden = Boolean(rows.length) || Boolean(taskSearch.location?.blocked);
    document.querySelector('.tablewrap').hidden = !rows.length;
    if (!rows.length) {
      $('empty').innerHTML = (taskSearch.location ? '<strong>No documented match for this setup.</strong> ' : hidden.length || isID ? '' : '<strong>No tools match this combination.</strong> Try fewer words or a broader term. ') +
        (query ? '<button type="button" class="inline" data-action="clear-query">Clear search and keep filters</button>'
               : '<button type="button" class="inline" data-action="unfilter">Clear filters and keep data class</button>');
    } else $('empty').replaceChildren();
  }

  const anchor = (url, label, cls='') =>
    '<a class="' + cls + '" href="' + esc(url) + '" target="_blank" rel="noopener noreferrer">' + esc(label) + '<span class="sr"> (opens in a new tab)</span></a>';
  const list = items => items.length ? '<ul>' + items.map(t => '<li>' + esc(t) + '</li>').join('') + '</ul>' : '';
  const para = text => text ? '<p>' + esc(text) + '</p>' : '';
  const field = (label, text) => text ? '<p><b>' + esc(label) + '</b> &nbsp;' + esc(text) + '</p>' : '';
  const section = (label, body, open=false, key='') => '<details' + (key ? ' data-panel="' + esc(key) + '"' : '') + (open ? ' open' : '') +
    '><summary>' + esc(label) + '</summary><div class="section-body">' + body + '</div></details>';
  function rating(value) {
    const {icon, text} = ratings[value];
    return '<span class="s-' + value + '"><span aria-hidden="true">' + icon + '</span> ' + text + '</span>';
  }
  function routeLabel(row) {
    if (!controlled(row)) return 'No qualifying setup recorded';
    return requirements.inference.test(row) && row.special_route.inference==='local-only' ? 'Model on this device' : 'Institution-controlled setup';
  }
  function showSuitability(row, dc) {
    const data = row.special_route;
    let body = para(row.suitability_notes[dc]);
    if (dc === 'special') {
      body += '<div class="routeinfo"><p><b>' + esc(routeLabel(row)) + '</b></p>' +
        (data.required_controls.length ? '<h4>Required controls</h4>' + list(data.required_controls) : '') +
        (data.residual_risks.length ? '<h4>Remaining risks</h4>' + list(data.residual_risks) : '') + '</div>';
    }
    const label = classes[dc] + ' data · ' + ratings[row.suitability[dc]].text;
    return section(label, body || para('No additional class-specific note. Check the plan and data handling.'),
                   dc === selected.dc);
  }
  function evidenceLinks(row) {
    const warning = warnings[row.id];
    const sources = row.sources.map(url => {
      if (url === warning?.historical) return '<li>Historical source · 404 when checked · ' + esc(url) + '</li>';
      return '<li>' + anchor(url, url) + '</li>';
    });
    return section('Sources (' + sources.length + ')', '<ol class="sources">' + sources.join('') + '</ol>');
  }
  function dates(row) {
    return 'Evidence checked ' + esc(row.verified) +
      (row.date_modified && row.date_modified > row.verified ? ' · Record edited ' + esc(row.date_modified) : '');
  }
  function detailsFor(row) {
    const warning = warnings[row.id];
    const ordered = Object.keys(classes).sort((a,b) => Number(b === selected.dc) - Number(a === selected.dc));
    const guide = routes.map(([text,url]) => anchor(url,text)).join(' ');
    const data = field('Plan or setting', row.tier_gate) + para(row.data_handling_note) +
      field('Deployment', row.deployment) + field('Model', row.model_backend) +
      field('Recorded compliance terms', row.compliance.join(' · '));
    const plans = field('Pricing', row.pricing) + field('Education and research', row.academic) +
      field('Software licence', row.software_license) + field('Licence status', row.license_status);
    const description = para(row.notes) + field('Typical uses', row.use_cases.join(' · ')) +
      field('Other names', (row.aliases || []).join(' · '));
    return '<tr class="detailrow" id="detail-' + esc(row.id) + '"><td colspan="9">' +
      '<div class="detail"><div class="detail-head"><h3>' + esc(name(row)) + '</h3>' +
      '<span class="dates">' + dates(row) + '</span>' +
      '<a class="permalink" href="#' + esc(row.id) + '" title="Link to this record only">' + esc(row.id) + ' ↗</a></div>' +
      (locations[row.id]?.setup ? field('On this device',locations[row.id].setup) : '') +
      (warning ? '<p class="reader-warning">' + esc(warning.text) + ' ' + anchor(warning.source, warning.label) + '</p>' : '') +
      (selected.dc ? '' : section('What it does',description,true)) +
      ordered.map(dc => showSuitability(row,dc)).join('') +
      (selected.dc ? section('What it does',description) : '') +
      section('Data handling, settings and model',data,false,'handling') +
      section('Pricing, education and licence',plans) +
      evidenceLinks(row) +
      '<div class="related">' + guide + '<button class="inline" type="button" data-close="' + esc(row.id) +
      '">Close details ↑</button></div></div></td></tr>';
  }
  function cells(row) {
    return Object.entries(classes).map(([dc,label]) =>
      '<td class="suit-cell' + (selected.dc === dc ? ' selected' : '') +
      '" data-dc-column="' + dc + '" data-rating="' + row.suitability[dc] + '" data-label="' + esc(label) + '">' +
      rating(row.suitability[dc]) + '</td>').join('');
  }
  function resultRow(row, exact) {
    const id = esc(row.id), title = esc(name(row)), opened = selected.opened.has(row.id);
    const decision = selected.dc && row.suitability[selected.dc];
    const aliases = [...new Set([row.name,...(row.aliases || [])])].filter(s => s !== name(row));
    const flag = decision === 'no' ? '<span class="excluded">Unsuitable for ' + esc(classes[selected.dc].toLowerCase()) + ' data</span>' : '';
    const capabilityNote = row.backend_dependent ? '<small class="dependent">Model dependent</small>' : '';
    const linkNames = {docs:'Docs', pricing:'Pricing', privacy:'Privacy'};
    const links = Object.entries(linkNames).filter(([k]) => row.links[k])
      .map(([k,label]) => anchor(row.links[k],label)).join(' ');
    const route = controlled(row) ? '<small class="setup">' + esc(requirements.inference.test(row)?'Model on this device':routeLabel(row)) + '</small>' : locations[row.id]?.client ? '<small class="setup">Local client · check backend</small>' : '';
    const localInterface = CodingLocation.deviceInterface(locations[row.id], filters.togchips.has('inference')?'inference':taskSearch.location?.kind);
    const rowClass = 'row' + (opened ? ' open' : '') + (exact ? ' exact-match' : '') +
      (decision === 'no' ? ' dim' : '');
    return '<tr class="' + rowClass + '" id="' + id + '">' +
      '<td><button type="button" class="exp" aria-label="Details for ' + title + '" aria-expanded="' + opened + '"' +
      (opened ? ' aria-controls="detail-' + id + '"' : '') + '><span aria-hidden="true">›</span></button></td>' +
      '<th scope="row"><span class="nm">' + title + '</span>' +
      (row.established ? ' <span class="star" aria-label="Widely used" role="img" title="Widely used">★</span>' : '') +
      '<span class="vendor">' + esc(row.vendor) + '</span>' +
      (aliases.length ? '<span class="former">Also listed as ' + esc(aliases.join(', ')) + '</span>' : '') +
      flag + '</th>' +
      '<td data-label="Type"><span title="' + esc(typeNames[row.type]) + '">' + (localInterface ? esc(localInterface.replace('Command line','CLI')) : typeShort[row.type]) + '</span></td>' +
      '<td data-label="Data handling"><span class="pill dh-' + esc(row.data_handling) + '">' +
      esc(handling[row.data_handling]) + '</span>' + route +
      (row.tier_gate ? '<button type="button" class="tier" aria-label="Plan &amp; settings for ' + title + '">Plan &amp; settings</button>' : '') + '</td>' +
      '<td data-label="Capability">' + esc(capability[row.capability]) + capabilityNote + '</td>' +
      cells(row) + '<td class="lnk" data-label="Links">' + links + '</td></tr>';
  }

  function render() {
    const result = search();
    syncControls();
    explain(result);
    taskSearch.describe(result.rows.length, !result.isID && !result.exact.size && !filterCount());
    let group = '';
    const countsByType = {};
    for (const row of result.rows) countsByType[row.type] = (countsByType[row.type] || 0) + 1;
    const html = [];
    for (const row of result.rows) {
      if (!result.query && !selected.dc && group !== row.type) {
        group = row.type;
        html.push('<tr class="grouprow"><td colspan="9">' + esc(typeNames[group]) + ' · ' + countsByType[group] + '</td></tr>');
      }
      html.push(resultRow(row,result.exact.has(row.id)));
      if (selected.opened.has(row.id)) html.push(detailsFor(row));
    }
    table.innerHTML = html.join('');
  }

  // Opening one row should not collapse other disclosure panels or move keyboard focus.
  function expand(id, opened, focusButton=false) {
    const head = $(id);
    const toggle = head.querySelector('.exp');
    if (opened && !selected.opened.has(id)) {
      selected.opened.add(id);
      head.insertAdjacentHTML('afterend', detailsFor(byID.get(id)));
      toggle.setAttribute('aria-controls','detail-' + id);
    } else if (!opened && selected.opened.has(id)) {
      selected.opened.delete(id);
      $('detail-' + id).remove();
      toggle.removeAttribute('aria-controls');
    }
    head.classList.toggle('open',opened);
    toggle.setAttribute('aria-expanded',String(opened));
    if (focusButton) toggle.focus({preventScroll:true});
    syncControls();
  }
  function hideRecord(id) {
    expand(id,false,true);
    const rect = $(id).getBoundingClientRect();
    if (rect.top < 0 || rect.top > innerHeight - 80) $(id).scrollIntoView({block:'start'});
  }
  function openSettings(id) {
    expand(id,true);
    const settings = $('detail-' + id).querySelector('details[data-panel="handling"]');
    settings.open = true;
    settings.querySelector('summary').focus({preventScroll:true});
    settings.scrollIntoView({block:'start'});
  }
  table.addEventListener('click', e => {
    const close = e.target.closest('[data-close]');
    if (close) { hideRecord(close.dataset.close); return; }
    const current = e.target.closest('.permalink');
    if (current && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey) {
      e.preventDefault();
      // An in-page link keeps the active choices. A fresh URL opens only the named record.
      const id = current.hash.slice(1);
      try { history.replaceState(null, '', '#' + id); } catch { location.hash = id; }
      selected.record = id;
      $(id).scrollIntoView({block:'start'});
      $(id).querySelector('.exp').focus({preventScroll:true});
      return;
    }
    const head = e.target.closest('tr.row');
    if (!head || e.target.closest('a')) return;
    if (e.target.closest('.tier')) { openSettings(head.id); return; }
    if (!e.target.closest('button') && window.getSelection()?.toString()) return;
    expand(head.id,!selected.opened.has(head.id),Boolean(e.target.closest('.exp')));
  });
  table.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    const detail = e.target.closest('.detailrow');
    if (detail) hideRecord(detail.previousElementSibling.id);
  });

  function dropRecordLink() {
    if (!selected.record) return;
    selected.record = null;
    try { history.replaceState(null, '', location.href.split('#')[0]); }
    catch { location.hash = ''; }
  }
  function clearSearch() {
    q.value = '';
    selected.keywords = false;
    selected.opened.clear();
    dropRecordLink();
  }
  function resetFilters() {
    for (const group of Object.values(filters)) group.clear();
    selected.keywords = false;
  }
  function updateWithFocus() {
    render();
    q.focus();
  }
  q.addEventListener('input', () => {
    selected.keywords = false;
    selected.opened.clear();
    dropRecordLink();
    render();
  });
  q.addEventListener('keydown', e => {
    if (e.key === 'Enter') {
      e.preventDefault();
      $('results').focus({preventScroll:true});
      $('results').scrollIntoView({block:'start'});
    } else if (e.key === 'Escape' && q.value) {
      e.preventDefault();
      clearSearch();
      updateWithFocus();
    }
  });
  $('jump').addEventListener('click', () => {
    $('results').focus({preventScroll:true});
    $('results').scrollIntoView({block:'start'});
  });
  $('back').addEventListener('click', () => {
    q.focus({preventScroll:true});
    $('search-area').scrollIntoView({block:'start'});
  });
  $('clear-search').addEventListener('click', () => {
    clearSearch();
    updateWithFocus();
  });
  $('refine').addEventListener('click', () => {
    resetFilters();
    updateWithFocus();
  });
  $('reset').addEventListener('click', () => {
    clearSearch();
    resetFilters();
    selected.dc = null;
    updateWithFocus();
  });
  $('results').addEventListener('click', e => {
    const action = e.target.closest('[data-action]')?.dataset.action;
    if (!action) return;
    if (action === 'unfilter') resetFilters();
    if (action === 'clear-query') clearSearch();
    if (action === 'keywords') selected.keywords = !selected.keywords;
    render();
    $('results').focus({preventScroll:true});
    $('results').scrollIntoView({block:'start'});
  });

  function openFragment() {
    let id;
    try { id = fold(decodeURIComponent(location.hash.slice(1))); }
    catch { return false; }
    if (!/^rca-[a-z0-9-]+$/.test(id)) return false;
    // The address contains only an ID. A new tab never receives a data class.
    resetFilters();
    selected.record = id;
    selected.opened.clear();
    if (byID.has(id)) selected.opened.add(id);
    q.value = id;
    render();
    const focus = $(id)?.querySelector('.exp') || $('results');
    focus.focus({preventScroll:true});
    $('results').scrollIntoView({block:'start'});
    return true;
  }
  window.addEventListener('hashchange', () => {
    if (!openFragment() && !location.hash && selected.record) {
      clearSearch();
      render();
    }
  });

  const bar = document.querySelector('.resultbar');
  const reserveBar = () => document.documentElement.style.setProperty('--result-height',bar.offsetHeight + 'px');
  if (window.ResizeObserver) new ResizeObserver(reserveBar).observe(bar);
  const controlledCount = tools.filter(controlled).length;
  $('footcounts').textContent = tools.length + ' tools · ' +
    tools.filter(requirements.client.test).length + ' with a local client or deployment · ' +
    controlledCount + ' with a recorded institution-controlled route · ' +
    tools.filter(requirements.inference.test).length + ' with a model setup on this device.';
  $('local').hidden = !(location.protocol === 'file:' || ['localhost','127.0.0.1','[::1]'].includes(location.hostname));
  // Prevent a restored form value from disagreeing with the underlying filter.
  window.addEventListener('pageshow', () => {
    if (q.value !== '' && !selected.record && !selected.dc && !filterCount() && !selected.opened.size) {
      render();
    } else syncControls();
  });
  q.value = '';
  if (!openFragment()) render();
})();
