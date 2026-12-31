import vm from 'node:vm';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const pkg=JSON.parse(readFileSync('docs/repo.json')).packages.find(p=>p.id==='dev.edgedrawer.alpha');
for(const left of [false,true]){
 const opts=Object.fromEntries(pkg.prefs.map(p=>[p.key,p.default]));
 opts.left=left;
 let tick,held=false,now=0,actions=0;
 const sign=left?-1:1,edge=left?0:290;
 const v={f:[90,160,190,320],p:[0,0,0,0],hash:()=>11,
   frame(){return this.f.slice()}, prevFrame(){return this.p.slice()},
   superview:()=>({bounds:()=>[0,0,390,844]}),
   isOpen(){return this.f[2]!==100},
   setFrame_(a){this.f=Array.from(a)},
   titleBar:()=>({gestureRecognizers:()=>[{state:()=>held?2:0}]}),
   minButton:()=>({isEnabled:()=>true,sendActionsForControlEvents_(e){
     assert.equal(e,64);actions++;
     if(v.isOpen()){v.p=v.f.slice();v.f.splice(2,2,100,24)}
     else v.f.splice(2,2,...v.p.slice(2))
   }})
 };
 const logs=[];
 vm.runInNewContext(pkg.script,{Date:{now:()=>now},views:()=>[v],pref:k=>opts[k],log:s=>logs.push(s),every:(s,f)=>{tick=f;return ()=>{}},onSwitch:()=>{}});
 tick();
 held=true;v.f[0]=left?2:199;tick();assert.equal(actions,0);
 held=false;tick();assert.equal(actions,1);assert.equal(v.f[0],edge);
 v.f[1]+=70;tick();assert.equal(actions,1);
 v.f[0]-=sign*20;tick();assert.equal(actions,1);assert.equal(v.f[0],edge);
 held=true;v.f[0]-=sign*60;tick();assert.equal(actions,1);
 held=false;tick();assert.equal(actions,2);assert.deepEqual(v.f,[90,160,190,320]);
 tick();assert.equal(actions,2);
 opts.autoNub=true;v.f[0]=left?1:202;tick();now=5500;tick();assert.equal(v.f[0],edge+48*sign);
 v.f[0]-=sign*50;tick();assert.deepEqual(v.f,[90,160,190,320]);
 opts.drag=false;tick();v.f[0]=left?0:200;tick();assert.equal(actions,4);
 assert(!logs.some(l=>l.includes('paused')));
}
console.log('PASS: both edges, in-progress drag, vertical, short, return position, Auto-Nub, drag disabled');
