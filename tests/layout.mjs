import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const repo=JSON.parse(readFileSync('docs/repo.json'));
const code=repo.packages.find(p=>p.id==='dev.edgedrawer.alpha').script;
let all=[], tick, toggle, left=false, bounds=[0,0,390,844], stopped=0;
const logs=[];
vm.runInNewContext(code,{views:()=>all, pref:key=>key==="left" && left, every:(s,fn)=>{tick=fn;return ()=>stopped++},onSwitch:fn=>toggle=fn,log:s=>logs.push(s)});
function tab(x,y){
 return {f:[x,y,100,24],p:[x,y,190,320],open:false,changes:0,
 superview:()=>({bounds:()=>bounds}),frame(){return this.f},prevFrame(){return this.p},
 isOpen(){return this.open},setFrame_(r){this.f=Array.from(r);this.changes++},
 tap(){this.open=true;this.f.splice(2,2,...this.p.slice(2))}};
}
tick();
const a=tab(45,240),b=tab(60,240);
all=[a,b];tick();assert.deepEqual(a.f,[290,240,100,24]);assert(Math.abs(b.f[1]-240)>=32);
all.reverse();tick();assert.equal(a.changes+b.changes,2);
a.tap();tick();assert.deepEqual(a.f,a.p);
left=true;tick();assert.equal(b.f[0],0);
bounds=[0,0,844,390];tick();b.tap();tick();assert.deepEqual(b.f,[60,70,190,320]);
const c=tab(99,80);all=[c];tick();toggle(false);assert.equal(c.f[0],99);assert.equal(stopped,1);
toggle(true);c.p[1]=NaN;tick();assert.equal(c.f[0],99);
all=[{}];tick();assert.equal(stopped,2);assert.match(logs.at(-1),/paused/);
console.log('PASS: empty, stacked tabs, z order, no repeated writes, restore, left, rotation, disable, invalid geometry, API failure');
