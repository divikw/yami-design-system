// Extend the private v4 controller without copying workspace-specific code into Git.
import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { intake } from "./component-policy.mjs";

const policy = "component-policy.mjs";
const hooks = ["core.mjs","inspect.mjs","submit.mjs","controller.mjs","dispatch.mjs","automation.mjs","qa/replay.mjs","output.mjs",policy];

export function readHooks(dir) {
  return Object.fromEntries(hooks.map(name => {
    const file = path.join(dir,name);
    return [name, name === policy && !fs.existsSync(file) ? null : fs.readFileSync(file,"utf8")];
  }));
}

export function workflowRules(steps, designer) {
  const action = "先读 inspect 的 selection，逐模块查维护页面及对应组件 usage、Story 与公开导出，先记录复用方案和例外再实现。links 中的商品入口是 ProductCard 原生标题链接，用精确品名定位，无须额外 testid。送审前会核对源码、四宽组件状态与商品检测，缺证或选型不符时按提示修复再提交。";
  const mark = "\n\n【组件验收】";
  function append(text, rule) {
    const index = text.indexOf(mark);
    const end = mark + rule + "【组件验收结束】";
    if (index < 0) return text + end;
    const close = text.indexOf("【组件验收结束】",index);
    assert(close > index, "组件说明不完整");
    return text.slice(0,index) + end + text.slice(close + "【组件验收结束】".length);
  }
  for (const s of steps) {
    if (s.status_key === "todo") s.instructions = append(s.instructions,intake);
    if (s.status_key === "in_progress") s.instructions = append(s.instructions,action);
  }
  return append(designer,action);
}

export function buildHooks(current) {
  const next = {...current, [policy]:fs.readFileSync(new URL(policy,import.meta.url),"utf8")};
  function edit(name, changes) {
    let code = current[name];
    for (const [from,to] of changes) {
      if (code.includes(to)) continue;
      assert(code.split(from).length === 2, "不兼容的控制器入口 " + name + " " + from);
      code = code.replace(from,()=>to);
    }
    next[name] = code;
  }
  edit("core.mjs",[
    ["export function context(", "import {selectPlan} from './component-policy.mjs'\nexport function context("],
    ["return {...iterationGoal,id:i.identifier", "const selection=raw.content.includes('COMPONENT_PLAN_BEGIN')?selectPlan(i.description,raw.content,rows):undefined\n return {selection,...iterationGoal,id:i.identifier"],
    [" const frozen={id:i.id", " assert(ctx.selection,'冻结前需要组件选型清单 COMPONENT_PLAN_BEGIN')\n const frozen={id:i.id"],
    ["brief:ctx.brief.id,rows:ctx.rows", "brief:ctx.brief.id,rows:ctx.rows,selection:ctx.selection"],
  ]);
  edit("inspect.mjs",[["contract:lock(i,ctx),rows:", "contract:lock(i,ctx),selection:ctx.selection,rows:"]]);
  edit("submit.mjs",[
    ["const [id,story,ratings]=", "import {preflight} from './component-policy.mjs'\nconst [id,story,ratings]="],
    [" if(exists(dir+'/assessment.json'))"," await preflight(dir,ctx.selection)\n if(exists(dir+'/assessment.json'))"],
  ]);
  edit("controller.mjs",[
    ["process.chdir(root)", "import {preflight} from './component-policy.mjs'\nprocess.chdir(root)"],
    ["   prepare(job,plan,dir,persist)", "   const components=await preflight(dir,c.selection)\n   save(dir+'/components.json',components)\n   job.components=digest(dir+'/components.json');persist()\n   prepare(job,plan,dir,persist)"],
  ]);
  edit("dispatch.mjs",[
    ["export function bindSample(", "import {rubric} from './component-policy.mjs'\nexport function bindSample("],
    ["fs.readFileSync(root+'/config/verification.txt','utf8'))", "fs.readFileSync(root+'/config/verification.txt','utf8')+rubric(ctx.selection))"],
  ]);
  edit("qa/replay.mjs",[
    ["export async function replay(folder,html,contract){","import {locate} from '../component-policy.mjs'\nexport async function replay(folder,html,contract,selection){"],
    ["target=id=>root.getByTestId(id).filter({visible:true})", "target=id=>locate(root,id,selection)"],
    ["trace.push({op,focus:await p.evaluate", "const focused=results.find(c=>c.matcher==='focused'&&c.actual===true)\n       trace.push({op,focus:focused?.target??await p.evaluate"],
  ]);
  edit("automation.mjs",[
    ["await replay(stage,html,plan.ctx.rows)", "await replay(stage,html,plan.ctx.rows,plan.ctx.selection)"],
    [" return {scripted:true,coverage", ` let components
 if(plan.ctx.selection){
   assert.equal(digest(dir+'/components.json'),job.components)
   components=read(dir+'/components.json')
   assert(components.pass&&components.run===plan.record.run&&components.html===plan.record.html)
   assert.deepEqual(components.plan,plan.ctx.selection)
   assert.deepEqual(components.checks.map(x=>x.width),[1024,1280,1366,1440])
 }
 return {...(components?{components}:{}),scripted:true,coverage`],
  ]);
  edit("output.mjs",[
    ["const comparison={version:", "const comparison={components:qa.components,version:"],
    [" for(const q of checks)lines.push", ` if(qa.components){
   const {used,checks:views,plan:selection}=qa.components
   const summary=views[0]
   lines.splice(3,0,'组件合规 · 四档通过 · '+clean(used.join(' / '))+' · 初始分区组 '+summary.sections.length+' · 商品列表 '+summary.lists+' · 商品单元格 '+summary.cards+(selection.exception?' · 例外 '+clean(selection.exception):'')+(selection.other?' · 其他场景 '+clean(selection.other):''))
 }
 for(const q of checks)lines.push`],
  ]);
  return next;
}

export function writeHooks(dir, before, next) {
  assert.deepEqual(readHooks(dir),before,"控制器文件已经变化");
  for (const key of hooks) {
    if (before[key] === next[key]) continue;
    if (next[key] === null) assert.equal(key,policy);
    else execFileSync(process.execPath,["--input-type=module","--check"],{input:next[key]});
  }
  for (const key of hooks) {
    if (before[key] === next[key]) continue;
    const file = path.join(dir,key);
    if (next[key] === null) fs.unlinkSync(file);
    else {
      const temp = file + "." + randomUUID();
      fs.writeFileSync(temp,next[key],{mode:0o600,flag:"wx"});
      fs.renameSync(temp,file);
    }
  }
}
