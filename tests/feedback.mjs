import vm from "node:vm";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {makeTab} from "./window-fixture.mjs";
const pkg=JSON.parse(readFileSync("docs/repo.json")).packages.find(p=>p.id==="dev.edgedrawer.alpha");
for(const kind of ['unsupported','enabled','off']){
 const opts=Object.fromEntries(pkg.prefs.map(p=>[p.key,p.default]));
 Object.assign(opts,{hideLabels:true,hapticFeedback:kind!=='off',autoMarks:true,marks:"Discord=🌙",favorites:"LINE,Discord"});
 let now=0,tick,toggle,count=0,calls=0,logs=[],bounds=[0,0,390,844];
 const apps=['LINE','Discord','Channel','Chat','Safari','Safari'].map((s,i)=>makeTab(10+i,s,()=>bounds));
 const api={alloc:()=>api,init:()=>api,selectionChanged:()=>count++};
 vm.runInNewContext(pkg.script,{Date:{now:()=>now},views:()=>apps,pref:k=>opts[k],log:l=>logs.push(l),every:(s,f)=>{tick=f;return ()=>{}},onSwitch:f=>toggle=f,cls:name=>{calls++;return kind==='unsupported'?null:api;}});
 tick();tick();
 assert.deepEqual(apps.map(a=>a.name),['💬','🌙','C1','C2','🧭1','🧭2']);
 const a=apps[0], b=apps[1];
 a.held=true;a.f[0]-=72;tick();now+=500;tick();tick();tick();
 a.f[1]=b.f[1];now+=250;tick();tick();tick();
 assert.equal(count,kind==='enabled'?2:0);
 assert.equal(calls,kind==='off'?0:kind==='unsupported'?1:2);
 a.held=false;tick();assert(b.isOpen());assert.equal(b.name,'Discord');
 bounds=[0,0,844,390];a.f[0]=740;a.tap();tick();assert.equal(a.f[0],30);
 toggle(false);assert.deepEqual(apps.map(a=>a.name),['LINE','Discord','Channel','Chat','Safari','Safari']);
 assert(!logs.some(s=>s.includes('paused')));
}
console.log('PASS: haptics on/off/fallback, deduplication, automatic marks, rotation during tap, reset');
