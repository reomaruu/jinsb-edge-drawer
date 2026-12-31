import vm from 'node:vm';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const pkg=JSON.parse(readFileSync('docs/repo.json')).packages.find(p=>p.id==='dev.edgedrawer.alpha');
const opts=Object.fromEntries(pkg.prefs.map(p=>[p.key,p.default]));
let t=0,tick,switchOn;
const frame=[20,180,100,24];
const tab={frame:()=>frame,prevFrame:()=>[20,180,180,350],isOpen:()=>frame[2]>100,
 superview:()=>({bounds:()=>[0,0,390,844]}),setFrame_:a=>frame.splice(0,4,...a)};
vm.runInNewContext(pkg.script,{Date:{now:()=>t},views:()=>[tab],pref:k=>opts[k],log:()=>{},every:(ms,f)=>{tick=f;return ()=>{}},onSwitch:f=>switchOn=f});
function at(ms,x){t=ms;tick();assert.equal(frame[0],x)}
at(0,290);at(9000,290);
opts.autoNub=true;at(10000,290);at(14999,290);at(15000,338);
opts.left=true;at(16000,0);at(21000,-48);
opts.autoNub=false;at(22000,0);
opts.autoNub=true;opts['autoNub-time']=1;at(23000,0);at(24000,-48);
frame.splice(2,2,180,350);at(24400,20);
frame.splice(2,2,100,24);at(25000,0);at(26000,-48);
switchOn(false);assert.equal(frame[0],20);
console.log('PASS: timing, edge changes, auto off, restore, disabled reset');
