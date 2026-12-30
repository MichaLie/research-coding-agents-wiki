/* Optional browser regression tests. Use an installed Playwright and its matching browser.
   node maintenance/check_reader.cjs [chromium|firefox|webkit]
   Serve docs/ locally first and set READER_URL to check HTTP, or use the file default. */
const path = require('node:path');
const fs = require('node:fs');
const {pathToFileURL} = require('node:url');
const assert = require('node:assert/strict');
const playwright = require(process.env.PLAYWRIGHT_ROOT || 'playwright');
const root = path.join(__dirname, '..');
const source = process.env.READER_URL || pathToFileURL(path.join(root,'docs/index.html')).href;
const engine = process.argv[2] || 'chromium';
const rows = JSON.parse(fs.readFileSync(path.join(root,'tools.json'), 'utf8'));
const rowById = Object.fromEntries(rows.map(row => [row.id, row]));
const education = JSON.parse(fs.readFileSync(path.join(root,'education_plans.json'), 'utf8'));
const sorted = set => [...set].sort();
const hash = text => require('node:crypto').createHash('sha256').update(text).digest('hex');
const isLocal = value => {
  const url = new URL(value);
  return ['file:', 'data:'].includes(url.protocol) ||
    (url.protocol === 'http:' && ['localhost','127.0.0.1','[::1]'].includes(url.hostname));
};
assert(isLocal(source), 'Use a file or a loopback URL');
const review = require('../location_review.json');
const controls = {
  inference:r => r.special_route.boundary === 'customer-controlled' && review[r.id].device,
  controlled:r => r.special_route.boundary === 'customer-controlled',
  client:r => review[r.id].client,
  education:r => education[r.id] === hash(r.academic),
  oss:r => r.openness === 'open-source',
  established:r => r.established,
};
const classes = ['nonsensitive', 'personal', 'special'];
const groupFields = {typechips:'type', dhchips:'data_handling', capchips:'capability'};
const failures = [], received = [];
const checks = {engine, protocol:new URL(source).protocol, records:0, searches:0, filters:0, layouts:0};
const ids = p => p.locator('tr.row').evaluateAll(elements => elements.map(el => el.id));
const q = p => p.locator('#q');
const dc = (p, key) => p.locator('#dcb [data-dc="'+key+'"]');
const pressed = async button => (await button.getAttribute('aria-pressed')) === 'true';
const openFilters = async p => {
  const panel=p.locator('#filter-panel');
  if (!await panel.evaluate(e=>e.open)) await panel.locator('summary').click();
};
async function shortcut(p, pos) {
  const qc = p.locator('.qc');
  if (!await qc.evaluate(e=>e.open)) await qc.locator('summary').click();
  await qc.locator('.qcbtn').nth(pos).click();
}
async function landing(p) {
  await p.goto(source);
  await p.evaluate(()=>document.fonts.ready);
  assert.deepEqual(sorted(await ids(p)), sorted(rows.map(r=>r.id)));
  assert.equal(await q(p).inputValue(), '');
}
async function regression(p) {
  await landing(p);
  await dc(p,'special').click();
  await q(p).fill('Claude Code');
  assert.deepEqual(await ids(p), ['rca-claude-code']);
  await shortcut(p,1);
  assert.equal(await q(p).inputValue(),'Claude Code');
  assert(await pressed(dc(p,'special')));
  assert.deepEqual(await ids(p), []);
  assert.match(await p.locator('#readerNote').innerText(),/Claude Code does not match/);
  const also = p.locator('#readerNote [data-action="keywords"]');
  if (await also.count()) {
    await also.click();
    assert((await ids(p)).every(id=>controls.inference(rowById[id])));
    assert(!(await ids(p)).includes('rca-claude-code'));
    await also.click();
  }
  await p.locator('#readerNote [data-action="unfilter"]').click();
  assert(await pressed(dc(p,'special')));
  assert.deepEqual(await ids(p), ['rca-claude-code']);
  assert.equal(await p.locator('#rca-claude-code [data-dc-column="special"]').getAttribute('data-rating'),
               rowById['rca-claude-code'].suitability.special);
  await shortcut(p,1);
  await q(p).press('Escape');
  assert.deepEqual(sorted(await ids(p)),sorted(rows.filter(controls.inference).map(r=>r.id)));
  assert(await pressed(dc(p,'special')));
  for (const i of [0,0,1,1,2,3,4]) {
    await shortcut(p,i);
    assert(await pressed(dc(p,'special')));
  }
  await p.locator('#refine').click();
  assert(await pressed(dc(p,'special')));
  assert.equal((await ids(p)).length,rows.length);
  await q(p).fill('Cursor');
  await p.locator('#clear-class').click();
  assert.equal(await q(p).inputValue(),'Cursor');
  assert.equal(await p.locator('#dcb [aria-pressed=true]').count(),0);
  assert((await ids(p)).includes('rca-cursor'));
  await dc(p,'personal').click();
  await p.locator('#reset').click();
  assert.equal(await q(p).inputValue(),'');
  assert.equal(await p.locator('button[aria-pressed="true"]').count(),0);
  assert.equal(await p.locator('tr.open').count(),0);
  for (const text of ['Grok Build','Devin']) {
    await q(p).fill(text);
    const expected=rows.filter(r=>r.current_name.toLowerCase().startsWith(text.toLowerCase())).map(r=>r.id);
    assert.deepEqual(sorted(await ids(p)),sorted(expected));
  }
  await q(p).fill('⟦no match⟧');
  assert.equal((await ids(p)).length,0);
  await p.locator('#clear-search').click();
  await p.locator('#jump').click();
  assert(await p.locator('#results').evaluate(el=>document.activeElement===el));
  await p.locator('#back').click();
  assert(await q(p).evaluate(el=>document.activeElement===el));
  await q(p).fill('  CLAUDE   code  ');
  assert.deepEqual(await ids(p),['rca-claude-code']);
  await q(p).press('Enter');
  const exp = p.locator('tr.row .exp').first();
  await exp.focus();
  await exp.press('Space');
  assert.equal(await exp.getAttribute('aria-expanded'),'true');
  await exp.press('Enter');
  assert.equal(await exp.getAttribute('aria-expanded'),'false');
  assert(await exp.evaluate(e=>e===document.activeElement));
  await p.locator('tr.row .tier').click();
  assert(await p.locator('tr.detailrow details[open]').filter({hasText:'Data handling, settings'}).count());
  await p.keyboard.press('Escape');
  assert.equal(await p.locator('tr.detailrow').count(),0);
  await p.locator('#reset').click();
  await p.locator('th[data-dc="special"] button').click();
  assert(await pressed(dc(p,'special')));
  await q(p).fill('Cline');
  await p.locator('tr.row .exp').first().click();
  await p.locator('.permalink').first().click();
  assert.equal(new URL(p.url()).hash,'#rca-cline');
  assert(await pressed(dc(p,'special')));
  assert.equal(await q(p).inputValue(),'Cline');
  await q(p).fill('Devin Desktop');
  assert.equal(new URL(p.url()).hash,'');
  assert(await pressed(dc(p,'special')));
  await p.locator('#reset').click();
  await landing(p);
}
async function verifySearch(p) {
  const checksForNames = [];
  for (const row of rows) {
    for (const text of new Set([row.id,row.name,row.current_name,...(row.aliases||[])])) {
      checksForNames.push([text, row.id]);
    }
  }
  const bad = await p.evaluate(cases=>{
    const issues=[], field=document.getElementById('q');
    for (const [value,id] of cases) {
      field.value='  '+value.toUpperCase()+'  ';
      field.dispatchEvent(new Event('input',{bubbles:true}));
      const items=Array.from(document.querySelectorAll('tr.row'),r=>r.id);
      if (!items.includes(id) || !document.querySelector('tr.row')?.classList.contains('exact-match')) issues.push([value,id,items]);
    }
    field.value='';field.dispatchEvent(new Event('input',{bubbles:true}));
    return issues;
  },checksForNames);
  assert.deepEqual(bad,[]);
  checks.searches=checksForNames.length;
}
async function matrix(p) {
  await openFilters(p);
  const buttons = await p.locator('.chip').evaluateAll(es=>es.map(e=>({group:e.parentElement.id,key:e.dataset.k})));
  const scenarios=[[]];
  for (const [i,entry]of buttons.entries()) {
    scenarios.push([entry]);
    for (const another of buttons.slice(i+1)) scenarios.push([entry,another]);
  }
  const expected=scenarios.map(choice=>{
    const rowsForChoice=rows.filter(r=>{
      for (const [id,field]of Object.entries(groupFields)) {
        const accepted=choice.filter(c=>c.group===id).map(c=>c.key);
        if(accepted.length && !accepted.includes(r[field]))return false;
      }
      return choice.filter(c=>c.group==='togchips').every(c=>controls[c.key](r));
    });
    return {filters:choice,ids:sorted(rowsForChoice.map(t=>t.id))};
  });
  // Compare rendered row IDs with independent expectations for every single filter
  // and every pair, in every data class, including the initial unclassified view.
  for(const key of [null,...classes]) {
    if(key)await dc(p,key).click();
    const bad=await p.evaluate(({key,expected})=>{
      const errors=[];
      const byId=id=>document.getElementById(id);
      for(const test of expected) {
        for(const entry of test.filters) byId(entry.group).querySelector('[data-k="'+entry.key+'"]').click();
        const actual=Array.from(document.querySelectorAll('tr.row'),r=>r.id).sort();
        if(JSON.stringify(actual)!==JSON.stringify(test.ids))errors.push([key,test.filters,actual.length,test.ids.length]);
        if(test.filters.length)byId('refine').click();
        const chosen=document.querySelector('#dcb .dc[aria-pressed=true]')?.dataset.dc||null;
        if(chosen!==key)errors.push(['lost data class',key]);
      }
      return errors;
    },{key,expected});
    assert.deepEqual(bad,[]);
    checks.filters+=expected.length;
  }
  await p.locator('#reset').click();
}

async function verifyRecords(p) {
  await landing(p);
  for (const dcName of classes) {
    await dc(p,dcName).click();
    const wrong=await p.evaluate(({dcName,rows})=>{
      const errors = [], byId = Object.fromEntries(rows.map(r=>[r.id,r]));
      const rank={ok:0,cfg:1,no:2};
      let last=-1;
      const normalize=text=>text.replace(/\s+/g,' ').trim();
      const names=Array.from(document.querySelectorAll('tr.row'),el=>el.id);
      for(const id of names) {
        const r=byId[id], status=r.suitability[dcName], current=rank[status];
        const element=document.getElementById(id);
        const check=(success,name)=>{if(!success)errors.push(id+' '+name)};
        check(current>=last,'order');
        last=current;
        check(element.classList.contains('dim')===(status==='no'),'warning');
        check(element.querySelector('.selected').dataset.dcColumn===dcName,'class');
        check(element.querySelector('.nm').textContent===r.current_name,'name');
        for (const [key,label]of Object.entries(r.suitability)) {
          check(element.querySelector('[data-dc-column="'+key+'"]').dataset.rating===label,'rating '+key);
        }
        check(Object.values(r.links).filter(Boolean).every(url=>[...element.querySelectorAll('a')].some(a=>a.getAttribute('href')===url)),'links');
        const button=element.querySelector('.exp');
        button.click();
        const detail=document.getElementById(button.getAttribute('aria-controls'));
        check(detail && detail.classList.contains('detailrow'),'expands');
        const visible=normalize(detail.querySelector('details[open]').textContent);
        const expected=r.suitability_notes[dcName];
        if(expected)check(visible.includes(normalize(expected)),'selected notes');
        const text=normalize(detail.textContent);
        for (const note of [r.verified, r.pricing,r.academic,r.notes,r.data_handling_note,r.model_backend,r.tier_gate,
          ...r.special_route.required_controls, ...r.special_route.residual_risks, ...r.sources]) {
          if(note)check(text.includes(normalize(note)),'missing field '+note.slice(0,20));
        }
        if (r.date_modified>r.verified)check(text.includes(r.date_modified),'date modified');
        check(detail.querySelector('.permalink').hash==='#'+id,'record address');
        if(dcName==='special')for(const line of [...r.special_route.required_controls,...r.special_route.residual_risks])check(visible.includes(normalize(line)),'conditions');
        button.click();
        check(!document.getElementById('detail-'+id),'closes');
      }
      return {errors:errors.slice(0,10),n:names.length};
    },{dcName,rows});
    assert.deepEqual(wrong.errors,[]);
    assert.equal(wrong.n,rows.length);
    checks.records+=wrong.n;
  }
  await p.locator('#reset').click();
}
async function permalinks(p) {
  await landing(p);
  for (const row of rows) {
    await p.goto(source+'#'+row.id);
    await p.locator('#'+row.id+'.open').waitFor();
    assert.deepEqual(await ids(p),[row.id]);
    assert.equal(await p.locator('.permalink').getAttribute('href'),'#'+row.id);
  }
  await p.reload();
  assert.equal(await p.locator('tr.row.open').count(),1);
  await p.locator('#reset').click();
  assert.equal(new URL(p.url()).hash,'');
  await p.goto(source+'#rca-missing-record-example');
  assert.match(await p.locator('#readerNote').innerText(),/absent/);
  assert.deepEqual(await ids(p),[]);
  await p.locator('#reset').click();
  await p.goto(source+'#%E0%A4%A');
  assert.equal((await ids(p)).length,rows.length);
  checks.directLinks=rows.length;
}
async function layouts(p) {
  await landing(p);
  const longest = [...rows].sort((a,b)=>b.tier_gate.length-a.tier_gate.length)[0];
  await dc(p,'special').click();
  await q(p).fill(longest.id);
  await p.locator('button.exp').first().click();
  await p.evaluate(()=>document.querySelectorAll('details').forEach(el=>{el.open=true}));
  for (const w of [320,375,390,430,680,720,760,761,768,900,1024,1280,1440,1920]) {
    await p.setViewportSize({width:w,height:880});
    const result=await p.evaluate(async()=>{
      await document.fonts.ready;
      await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
      const tw=document.querySelector('.tablewrap');
      return {body:document.documentElement.scrollWidth,
        clipped:tw.scrollWidth>tw.clientWidth+2,
        hasContent:document.querySelector('.detail').getBoundingClientRect().height>0};
    });
    assert(result.body<=w+2,'Horizontal page overflow at '+w+': '+result.body);
    assert(result.hasContent);
    if(w<=1010)assert(!result.clipped,'Mobile or tablet card clipped at '+w);
    checks.layouts++;
  }
}
(async()=>{
  const browser = await playwright[engine].launch({headless:true});
  try {
    checks.version=browser.version();
    const ctx = await browser.newContext({viewport:{width:1366,height:900},reducedMotion:'reduce',serviceWorkers:'block'});
    await ctx.route('**/*', route=>{
      const url=route.request().url();
      if (isLocal(url)) return route.continue();
      received.push(url);
      return route.abort();
    });
    const page=await ctx.newPage();
    page.setDefaultTimeout(7500);
    page.on('pageerror',error=>failures.push(error.message));
    page.on('response',resp=>{if(resp.status()>=400)failures.push([resp.status(),resp.url()])});
    for (const test of [regression,verifySearch,matrix,verifyRecords,permalinks,layouts]) {
      await test(page);
      console.log(test.name,'passed');
    }
    await page.setViewportSize({width:390,height:844});
    await regression(page);
    assert.deepEqual(received,[],'Unexpected external request while using filters');
    assert.deepEqual(failures,[],'Browser errors');
    checks.externalRequests=received.length;
    checks.errors=failures.length;
    console.log(JSON.stringify(checks));
  } finally {await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
