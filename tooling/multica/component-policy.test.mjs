import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import fs from "node:fs";
import os from "node:os";
import { execFileSync } from "node:child_process";
import ts from "typescript";
import { locate, rubric, selectPlan, sourceEvidence } from "./component-policy.mjs";
import { workflowRules, readHooks, writeHooks } from "./component-hooks.mjs";
import { sha } from "./skills.mjs";

const plan = { sections:["all","fresh"], products:{count:4,lists:1,after:{fresh:2}}, links:{"view-tea":"Tea (2 oz.)"} };
const block = data => "COMPONENT_PLAN_BEGIN\n" + JSON.stringify(data) + "\nCOMPONENT_PLAN_END";
const rows = matcher => [{id:"AC-01", checks:[{target:"fresh",matcher,expected:true}]}];

test("freeze only a complete scope with matching control semantics", () => {
  assert.deepEqual(selectPlan("",block(plan),rows("selected")),plan);
  assert.throws(()=>selectPlan("",block(plan),rows("pressed")),/语义冲突/);
  const filters = {filters:["fresh","available"]};
  assert.deepEqual(selectPlan("",block(filters),rows("pressed")),filters);
  assert.throws(()=>selectPlan("",block(filters),rows("selected")));
  assert.throws(()=>selectPlan(block(plan),block(filters),[]));
  for (const invalid of [{}, {sections:["a"]}, {filters:["a","a"]}, {other:"x"}, {exception:"缺少明确的原始需求例外声明"},
    {...plan,products:{count:1,lists:2}}, {...plan,products:{count:4,lists:1,after:{missing:3}}}, {links:{a:"Example"}}]) {
    assert.throws(()=>selectPlan("",block(invalid),[]));
  }
  assert.throws(()=>selectPlan("","",[]));
  assert.throws(()=>selectPlan("",block(plan)+"\n"+block(plan),[]));
});

test("the blinded rubric only includes generic scenario guidance", () => {
  const text = rubric({...plan,other:"private-source",exception:"private-reason"});
  assert.match(text,/Tabs/);
  assert.match(text,/ProductList/);
  assert.doesNotMatch(text,/fresh|Tea|view-tea|private|FilterChip/);
  assert.equal(rubric(undefined),"");
  const steps = [{status_key:"todo",instructions:"intake"}, {status_key:"in_progress",instructions:"design"}];
  const designer = workflowRules(steps,"agent");
  const prior = structuredClone(steps);
  assert.equal(workflowRules(steps,designer),designer);
  assert.deepEqual(steps,prior);
  assert.match(steps[0].instructions,/COMPONENT_PLAN/);
  assert.match(steps[1].instructions,/selection/);
});

test("resolve exact title links including regex characters, keep unrelated locators unchanged", () => {
  const root = {locator: selector=>({filter: options=>({selector,...options})}),
    getByTestId:id=>({filter:()=>id})};
  const link = locate(root,"view-tea",plan);
  assert.match(link.selector,/product-card-title-link/);
  assert(link.hasText.test("Tea (2 oz.)"));
  assert(!link.hasText.test("Tea (2 oz.) pack"));
  assert.equal(locate(root,"back",plan),"back");
});

function temporary(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(),"component-gate-"));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  return dir;
}

test("verify archived JSX usage and digest, ignore declarations, unused imports and lookalikes", t => {
  const dir = temporary(t), entry = "packages/prototypes/design/example.tsx";
  const code = 'import {ProductList as Items, Tabs, type Breadcrumb} from "@yami/design-system";' +
    'import {ProductCard} from "./custom"; const view = <><Items products={data}/><ProductCard/></>;';
  fs.mkdirSync(path.dirname(path.join(dir,entry)),{recursive:true});
  fs.writeFileSync(path.join(dir,entry),code);
  const zip = path.join(dir,"source.zip");
  execFileSync("zip",["-q",zip,entry],{cwd:dir});
  assert.deepEqual(sourceEvidence(ts,zip,{[entry]:sha(code)}),["ProductList"]);
  assert.throws(()=>sourceEvidence(ts,zip,{[entry]:sha("other")}),/预览输入/);
});

test("upgrade and rollback controller files, do not overwrite a concurrent edit", t => {
  const dir = temporary(t);
  fs.mkdirSync(path.join(dir,"qa"));
  for (const name of ["core","submit","inspect","controller","dispatch","automation","qa/replay","output"]) {
    fs.writeFileSync(path.join(dir,name+".mjs"),"export const active = true;");
  }
  const before = readHooks(dir);
  const after = {...before, "component-policy.mjs":"export const policy = true;"};
  writeHooks(dir,before,after);
  assert.deepEqual(readHooks(dir),after);
  assert.throws(()=>writeHooks(dir,before,after));
  writeHooks(dir,after,before);
  assert.deepEqual(readHooks(dir),before);
});
