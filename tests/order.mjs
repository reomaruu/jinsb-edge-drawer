import vm from 'node:vm';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {makeTab} from './window-fixture.mjs';
const pkg=JSON.parse(readFileSync('docs/repo.json')).packages.find(p=>p.id==='dev.edgedrawer.alpha');
let runs=0;
for(const left of [true,false])for(const start of [0,1,2,3])for(const target of [0,1,2,3])for(const reverse of [true,false]){
 const opts=Object.fromEntries(pkg.prefs.map(p=>[p.key,p.default]));
 Object.assign(opts,{left,favorites:'one,two,three,four',autoNub:true,hideLabels:true});
 let now=0,tick,toggle,logs=[];
 const tabs=['one','two','three','four'].map((n,i)=>makeTab(i+1,n,()=>[0,0,390,844]));
 const a=tabs[start],b=tabs[target],all=[...tabs];
 vm.runInNewContext(pkg.script,{Date:{now:()=>now},views:()=>all,pref:k=>opts[k],log:l=>logs.push(l),every:(s,f)=>{tick=f;return ()=>{}},onSwitch:f=>toggle=f});
 tick();now=6000;tick();
 const pos=b.f[1];
 a.held=true;a.f[0]+=left?110:-110;tick();now+=250;tick();now+=250;tick();
 if(reverse)all.reverse();
 a.f[1]=pos;now+=250;tick();
 assert(b.name.startsWith('▶'),JSON.stringify({left,start,target,reverse,got:b.name}));
 a.held=false;now+=250;tick();tick();
 assert.deepEqual(tabs.map(w=>w.isOpen()),tabs.map(w=>w===b));
 assert.deepEqual(b.f,b.p);toggle(false);
 assert.deepEqual(tabs.map(w=>w.name),['one','two','three','four']);
 assert(!logs.some(l=>l.includes('paused')));
 runs++;
}
console.log('PASS:',runs,'selection combinations');
