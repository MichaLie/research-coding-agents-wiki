/* Offline monthly check. Keep fixtures in memory. Uses the same Playwright as check_reader.cjs. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require(process.env.PLAYWRIGHT_ROOT || 'playwright');
const source = path.join(__dirname,'../docs/index.html');
const html = fs.readFileSync(source,'utf8');
const selector = /(<script id="catalogue-data" type="application\/json">)([\s\S]+?)(<\/script>)/;
const data = JSON.parse(html.match(selector)[2]);
const records = data.tools || data.rows;
const prefix = records[0].id.split('-')[0];
const fixture = structuredClone(records[0]);
const start = fixture.id;
fixture.id = prefix + '-synthetic-search-check';
fixture.name = 'Fictional search fixture';
fixture.aliases = [];
let question;
if (prefix === 'bfm') {
  fixture.io = 'scRNA-seq raw counts -> cell embeddings';
  fixture.description = 'Single-cell RNA model using cell embeddings internally';
  fixture.use_cases = 'Reference mapping';
  data.groups[fixture.id] = data.groups[start];
  question = 'I have single-cell counts and want one vector per cell';
} else if (prefix === 'asa') {
  fixture.domain = 'Literature search';
  fixture.inputs = 'Papers and a question';
  fixture.outputs = 'Cited answers';
  fixture.notes = 'Uses citation and answer examples internally';
  question = 'Find papers and answer questions with citations';
} else {
  assert.equal(prefix,'rca');
  fixture.current_name = fixture.name;
  fixture.runs_locally = true;
  data.locations[fixture.id] = {inference:true,client:true,controlled:true,route:'local-only',setup:'Local test model'};
  fixture.notes = 'Local inference is mentioned here.';
  fixture.special_route = {...fixture.special_route,boundary:'customer-controlled',inference:'local-only',status:'ready'};
  fixture.suitability = {...fixture.suitability,special:'ok'};
  question = 'I want a coding assistant that runs the model locally';
}

(async()=>{
  const browser = await chromium.launch({headless:true});
  try {
    const page = await browser.newPage({offline:true});
    const errors = [];
    page.on('pageerror',err=>errors.push(err.message));
    page.on('request',req=>{ if (/^https?:/.test(req.url())) errors.push(req.url()); });
    await page.goto(pathToFileURL(source).href);
    const query = page.locator('#q');
    const ids = () => page.locator('#tb tr.row').evaluateAll(nodes => nodes.map(n=>n.id));
    const refresh = async expected => {
      const body = html.replace(selector,(_,before,old,after)=>
        before+JSON.stringify(data).replace(/</g,'\\u003c')+after);
      await page.setContent(body);
      assert.deepEqual(errors,[]);
      await query.fill(question);
      assert.equal((await ids()).includes(fixture.id),expected);
      assert.equal(await page.isVisible('#searchMode'),prefix!=='rca');
      assert.equal(new URL(page.url()).hash,'');
    };
    records.push(fixture);
    await refresh(true);
    const matched = await ids();
    if (prefix==='rca') {
      await page.locator('#searchMode').dispatchEvent('click');
      assert.deepEqual(await ids(),matched);
      await query.fill('workflows');
      assert(await page.isVisible('#searchMode'));
      const ordinary=await ids();
      await page.click('#searchMode');
      assert.equal(await page.locator('#searchMode').innerText(),'Use task search');
      await page.click('#searchMode');
      assert.deepEqual(await ids(),ordinary);
    } else {
      await page.click('#searchMode');
      assert(!(await ids()).includes(fixture.id));
      await page.click('#searchMode');
      assert.deepEqual(await ids(),matched);
    }
    await query.fill(fixture.id);
    assert.deepEqual(await ids(),[fixture.id]);
    assert(!await page.isVisible('#relatedSearch'));
    if (prefix==='bfm') fixture.io='scRNA-seq raw counts -> cell labels';
    else if (prefix==='asa') fixture.outputs='A list of papers';
    else fixture.special_route.inference='customer-controlled-endpoint';
    await refresh(false);
    records.pop();
    await refresh(false);
    await query.fill(fixture.id);
    assert.deepEqual(await ids(),[]);
    assert.deepEqual(errors,[]);
    console.log(prefix,'passed added, changed, removed, ID, keyword and offline checks');
  } finally { await browser.close(); }
})().catch(err=>{console.error(err);process.exitCode=1;});
