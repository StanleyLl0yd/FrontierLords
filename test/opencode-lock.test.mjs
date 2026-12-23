import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');

test('OpenCode tooling is isolated with exact registry versions and integrity',()=>{
 const manifest=JSON.parse(read('tools/opencode/package.json'));
 const lock=JSON.parse(read('tools/opencode/package-lock.json'));
 assert.deepEqual(manifest.dependencies,{'@opencode/cli':'2.6.6'});
 assert.deepEqual(lock.packages[''].dependencies,manifest.dependencies);
 assert.equal(lock.lockfileVersion,3);
 for(const [path,pkg] of Object.entries(lock.packages)){
  if(!path)continue;
  assert.match(path,/^node_modules\/@opencode\/cli(?:-[a-z0-9-]+)?$/);
  assert.equal(pkg.version,'2.6.6');
  assert.match(pkg.resolved,/^https:\/\/registry\.npmjs\.org\/@opencode\/cli(?:-[a-z0-9-]+)?\/-\/cli(?:-[a-z0-9-]+)?-2\.6\.6\.tgz$/);
  assert.match(pkg.integrity,/^sha512-[A-Za-z0-9+/]{86}==$/);
 }
 assert.equal(lock.packages['node_modules/@opencode/cli-linux-x64-baseline'].version,'2.6.6');
});

test('both delegated workflows use locked installation and only the approved model',()=>{
 for(const path of ['.github/workflows/opencode-agent.yml','.github/workflows/opencode-smoke.yml']){
  const workflow=read(path);
  assert.match(workflow,/npm ci --ignore-scripts --no-audit --no-fund/);
  assert.doesNotMatch(workflow,/npm install|gpt-6|luna/i);
  assert.match(workflow,/unset ACTIONS_ID_TOKEN_REQUEST_TOKEN ACTIONS_ID_TOKEN_REQUEST_URL\n\s+npm ci/);
  assert.match(workflow,/cli-linux-x64-baseline\/bin\/opencode/);
  assert.match(workflow,/"model":"opencode-go\/deepseek-v4\.1-flash","small_model":"opencode-go\/deepseek-v4\.1-flash"/);
 }
});
test('OpenCode agent dispatch requires an active task before OIDC or inference',()=>{
 const task=read('tasks/current.md'),workflow=read('.github/workflows/opencode-agent.yml');
 assert.match(task,/^Status: (?:active|inactive)$/m);
 const taskGate=workflow.indexOf('task_status" != "Status: active"');
 const oidc=workflow.indexOf('oidc=$(curl');
 assert.ok(taskGate>=0&&oidc>taskGate);
});
test('OpenCode smoke fails if the sole authorized model fails',()=>{
 const workflow=read('.github/workflows/opencode-smoke.yml');
 assert.match(workflow,/test "\$passed" -eq 1/);
 assert.match(workflow,/test "\$failed" -eq 0/);
});
test('required CI qualifies the exact PR head and merge result',()=>{
 const workflow=read('.github/workflows/ci.yml');
 const headJob=workflow.indexOf('  pr_head:');
 const mergeJob=workflow.indexOf('  merge_result:');
 const requiredJob=workflow.indexOf('  tests:');
 const head=workflow.indexOf('name: Checkout exact pull-request head');
 const expected=workflow.indexOf('EXPECTED_HEAD: ${{ github.event.pull_request.head.sha }}',head);
 const fetchHead=workflow.indexOf('git fetch origin "refs/pull/$PR_NUMBER/head"',head);
 const verifyFetched=workflow.indexOf('git rev-parse FETCH_HEAD',head);
 const headCheckout=workflow.indexOf('checkout --detach "$EXPECTED_HEAD"',head);
 const headUnit=workflow.indexOf('node --test',head);
 const headBrowser=workflow.indexOf('node scripts/qualify-browser.mjs',head);
 const merge=workflow.indexOf('name: Checkout exact merge result',head);
 const mergeUnit=workflow.indexOf('node --test',merge);
 const mergeBrowser=workflow.indexOf('node scripts/qualify-browser.mjs',merge);
 assert.ok(headJob>=0&&mergeJob>headJob&&requiredJob>mergeJob);
 assert.ok(workflow.indexOf('runs-on: ubuntu-latest',headJob)>headJob);
 assert.ok(workflow.indexOf('runs-on: ubuntu-latest',mergeJob)>mergeJob);
 const aggregate=workflow.slice(requiredJob);
 assert.match(aggregate,/if: always\(\)/);
 assert.match(aggregate,/needs: \[pr_head, merge_result\]/);
 assert.match(aggregate,/test "\$PR_HEAD_RESULT" = success/);
 assert.match(aggregate,/test "\$MERGE_RESULT" = success/);
 assert.ok(head>=headJob&&head<mergeJob&&expected>head&&fetchHead>expected&&verifyFetched>fetchHead&&headCheckout>verifyFetched&&headUnit>headCheckout&&headBrowser>headUnit);
 assert.ok(merge>=mergeJob&&merge<requiredJob&&mergeUnit>merge&&mergeBrowser>mergeUnit);
});
