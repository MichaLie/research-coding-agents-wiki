/* Standalone reader search. Rebuild the index from this edition's published rows only.
   Terms describe search evidence. They never add a record, a product alias or a rating. */
function createTaskSearch({records, fields, displayName, constraints = {}, coding = false, locations = null}) {
  const get = id => document.getElementById(id);
  const input = get('q'), box = get('relatedSearch');
  const mode = get('searchMode'), message = get('matchTerms');
  const terms = JSON.parse(get('search-terms').textContent).terms;
  const normalize = value => String(value ?? '').normalize('NFKC').toLowerCase()
    .replace(/[^\p{L}\p{N}&#\+]+/gu, ' ').trim();
  const padded = value => ' ' + normalize(value) + ' ';
  const dictionary = new Map();
  let longest = 1;
  for (const term of terms) {
    for (const phrase of term.phrases) {
      const phraseKey = normalize(phrase);
      if (!phraseKey || (dictionary.has(phraseKey) && dictionary.get(phraseKey) !== term)) {
        throw new Error('Empty or ambiguous search term in ' + term.key);
      }
      dictionary.set(phraseKey, term);
      longest = Math.max(longest, phraseKey.split(' ').length);
    }
    term.patterns = (term.evidence || []).map(padded);
    if (term.field === 'require' && !Object.hasOwn(constraints,term.key)) {
      throw new Error('Unknown filter ' + term.key);
    }
  }
  // Prefer input/output evidence in the requested direction, then the domain and stated uses.
  // Never rely on administrative notes or a URL for a task match.
  function prepare(row) {
    const raw = fields(row);
    const data = Object.fromEntries(Object.entries(raw).map(([field,text]) => [field,padded(text)]));
    const all = Object.values(data).join(' ');
    const weights = new Map();
    for (const term of terms) {
      const hit = text => text && term.patterns.some(p => text.includes(p));
      if (term.field === 'require') {
        if (constraints[term.key](row)) weights.set(term.key, 6);
        continue;
      }
      if (!hit(all)) continue;
      if (term.key==='counts' && !hit(data.input)) continue;
      // A model that consumes an embedding or uses one internally may never return it.
      if (['embed','cellvec','answer','cited','summary'].includes(term.key) && !hit(data.output)) continue;
      if (row.modality && ['protein','dna','micro','he','tissue'].includes(term.key) && !hit(data.input)) continue;
      if (row.modality && ['proteinData','dnaData','rnaData'].includes(term.key) &&
          !hit(data.input) && !hit(data.primary)) continue;
      const directed = term.field === 'input' || term.field === 'output';
      const target = directed ? data[term.field] : data.topic;
      const score = (hit(target) ? 7 : 0) + (hit(data.topic) ? 3 : 0)
        + (hit(data.use) ? 2 : 0) + (hit(data.output) || hit(data.input) ? 1 : 0);
      if (directed && !hit(target) && !hit(data.topic) && !hit(data.use) && !coding) continue;
      weights.set(term.key, 1 + score + (hit(data.primary) ? 5 : 0));
    }
    return {row, all, weights};
  }
  const index = records.map(prepare);
  const neutral = new Set('i my we our have has need want would like can could please help me us find looking for a an the to of in from with and or that which is are using on this data tool tools models model agent agents assistant assistants what how do does get give show my some into by as use it there about any will'.split(' '));
  if (coding) neutral.add('coding');
  const alternate = get('searchAlternative');
  const locationChoice = get('chooseLocation');
  let locationQuery = '', locationPlan = null;
  let keywordOnly = false, previous = '', suggestion = '';
  let plan = null;
  function parse(query) {
    const words = normalize(query).split(' ');
    if (words.length > 64) return null;
    const groups = new Map(), rest = new Set();
    for (let i=0; i<words.length;) {
      let match;
      for (let j=Math.min(i + longest, words.length); j>i; --j) {
        match = dictionary.get(words.slice(i,j).join(' '));
        if (match) { i = j; break; }
      }
      if (match) groups.set(match.key, match);
      else {
        const word = words[i++];
        if (!neutral.has(word)) rest.add(word);
      }
    }
    if (groups.has('papers') && groups.has('review')) {
      groups.delete('papers');
      groups.delete('review');
      groups.set('survey',dictionary.get('literature review'));
    } else if (groups.size===1 && groups.has('papers') && /\bfind\b/.test(query)) {
      groups.clear();
      groups.set('litSearch',dictionary.get('literature search'));
    }
    if (!groups.size) return null;
    // Keep an explicit count requirement, including when part of an input phrase.
    if (groups.has('scrna') && /\bcounts?\b/.test(normalize(query))) {
      groups.set('counts', dictionary.get('counts'));
      rest.delete('counts');
    }
    // Negative or alternative requirements are not equivalent to positive AND terms.
    if (/\b(?:without|cannot|exclude|except|never|not|neither|or|avoid|don.t|isn.t|can.t)\b/i.test(query)
        || rest.has('no')) return {unsupported:true};
    const needed = [...groups.keys()];
    const maySuggestCore = groups.has('oss') && groups.has('ide') && groups.size===2 && !rest.size;
    const scores = new Map();
    const extra = [...rest].map(padded);
    for (const {row, all, weights} of index) {
      if (!needed.every(key => weights.has(key)) || !extra.every(x => all.includes(x))) continue;
      // Task searches put usable tools before evaluation datasets.
      const benchmark = row.category==='benchmark' || row.modality==='benchmark';
      scores.set(row.id, needed.reduce((sum,key) => sum + weights.get(key),0) -
        (benchmark && !rest.has('benchmark') ? 1000 : 0));
    }
    const help = groups.has('client') ? ' A local client can use a remote model.' :
      groups.has('inference') ? ' Check the required setup in Plan & settings.' : '';
    return {scores, maySuggestCore, help, labels:[...Array.from(groups.values(), g => g.label), ...rest],
      constraint:[...groups.values()].some(t=>t.field==='require')};
  }
  // Suggest a single unambiguous one-edit correction. The researcher must choose it.
  function near(a,b) {
    if (Math.abs(a.length-b.length)>1 || a===b) return false;
    if (a.length>b.length) [a,b]=[b,a];
    let i=0;
    while (i<a.length && a[i]===b[i]) i++;
    if (a.length!==b.length) return a.slice(i)===b.slice(i+1);
    return a.slice(i+1)===b.slice(i+1) || (a[i]===b[i+1] && a[i+1]===b[i] && a.slice(i+2)===b.slice(i+2));
  }
  function correction(query) {
    if (!/^[\p{L}\p{N}._-]{5,42}$/u.test(query)) return '';
    const options = new Set();
    for (const row of records) {
      for (const text of [displayName(row),row.name,...(row.aliases || [])]) {
        if (text && near(query,text.toLowerCase())) options.add(displayName(row));
      }
    }
    return options.size===1 ? [...options][0] : '';
  }
  function begin(query, eligible) {
    if (query!==previous) keywordOnly = false;
    previous = query;
    plan = eligible && query && !/^(?:bfm|asa|rca)-/i.test(query) ? parse(query) : null;
    locationQuery = '';
    locationPlan = eligible && coding && locations && query ? CodingLocation.interpret(query,'',true,records,locations) : null;
    if (locationPlan) {
      // Literal search must never discard a location condition.
      keywordOnly = false;
      const loc = locationPlan;
      if (loc.blocked) {
        if (loc.kind === 'ask') locationQuery = loc.choice;
        plan = null;
        return new Map();
      }
      // A reviewed route is independent of literal matches in descriptions.
      const scores = new Map();
      for (const {row,weights} of index) {
        if (!CodingLocation.allowed(row,locations[row.id],loc) || !constraints[loc.kind](row)) continue;
        if (loc.other.some(k=>!weights.has(k))) continue;
        scores.set(row.id, CodingLocation.priority(row,loc));
      }
      plan = {scores,labels:[loc.label],constraint:true,help:' '+loc.message};
    }
    if (plan && !plan.unsupported && !keywordOnly) return plan.scores;
    return null;
  }
  function describe(count, eligible) {
    suggestion = '';
    message.textContent = '';
    mode.hidden = false;
    mode.textContent = '';
    if (alternate) alternate.hidden = true;
    if (locationChoice) locationChoice.hidden = !locationQuery;
    if (locationPlan?.blocked) {
      message.textContent = locationPlan.message;
      mode.hidden = true;
    } else if (plan?.unsupported) {
      message.textContent = 'Keyword search only. Search one option at a time and check exclusions in the record.';
      mode.hidden = true;
    } else if (plan) {
      const labels = plan.labels.slice(0,4).join(' + ') + (plan.labels.length>4 ? ' + more' : '');
      message.textContent = keywordOnly
        ? (plan.constraint ? 'Keyword mentions only. Check the recorded requirements.' : 'Matching the words you typed.')
        : (plan.constraint ? 'Filtering for ' : 'Searching for ') + labels + '.' + plan.help;
      if (alternate && plan.maySuggestCore && !keywordOnly && !plan.scores.size &&
          index.some(r=>r.weights.has('core') && r.weights.has('ide'))) alternate.hidden = false;
      mode.hidden = Boolean(locationPlan);
      if (!locationPlan) mode.textContent = keywordOnly ? 'Use task search' : 'Search as keywords';
    } else if (!count && eligible && !/^(?:bfm|asa|rca)-/i.test(previous)) {
      suggestion = correction(previous);
      if (suggestion) {
        message.textContent = 'Did you mean';
        mode.textContent = suggestion + '?';
      }
    }
    box.hidden = !message.textContent;
  }
  locationChoice?.addEventListener('click',event => {
    const button = event.target.closest('button');
    if (!button || !locationQuery) return;
    input.value = locationQuery(Object.keys(CodingLocation.terms).find(k=>CodingLocation.terms[k]===button.value));
    input.dispatchEvent(new Event('input',{bubbles:true}));
    input.focus();
  });
  alternate?.addEventListener('click', () => {
    input.value = 'open core editors';
    input.dispatchEvent(new Event('input',{bubbles:true}));
    input.focus();
  });
  mode.addEventListener('click', () => {
    if (locationPlan) return;
    if (suggestion) {
      input.value = suggestion;
      input.dispatchEvent(new Event('input',{bubbles:true}));
      input.focus();
    } else {
      keywordOnly = !keywordOnly;
      input.dispatchEvent(new Event('input',{bubbles:true}));
      mode.focus({preventScroll:true});
    }
  });
  return {begin,describe,get location(){return locationPlan;}};
}
