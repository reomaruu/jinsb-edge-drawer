import vm from 'node:vm';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const pkg=JSON.parse(readFileSync('docs/repo.json')).packages.find(p=>p.id==='dev.edgedrawer.alpha');
let tick,enable,now=0,bounds=[0,0,390,844],logs=[];
const opts=Object.fromEntries(pkg.prefs.map(p=>[p.key,p.default]));
Object.assign(opts,{single:true,favorites:' LINE、ChatGPT',recentAppsCount:2});
function app(id,name){
 return {id,name,align:1,f:[30,130,100,24],p:[30,130,220,410],hash(){return id},
 frame(){return this.f.slice()},prevFrame(){return this.p.slice()},isOpen(){return this.f[2]>100},
 superview:()=>({bounds:()=>bounds}),setFrame_(f){this.f=Array.from(f)},
 titleLabel(){return {text:()=>this.name,setText_:x=>this.name=x,textAlignment:()=>this.align,setTextAlignment_:x=>this.align=x}},
 titleBar:()=>({gestureRecognizers:()=>[{state:()=>0}]}),
 minButton(){return {isEnabled:()=>true,sendActionsForControlEvents_:()=>this.tap()}},
 tap(){if(this.isOpen()){this.p=this.f.slice();this.f.splice(2,2,100,24)}
 else this.f.splice(2,2,220,410)}};
}
const a=app(1,'LINE'),b=app(2,'ChatGPT'),c=app(3,'Discord'),d=app(4,'Other');
d.tap();
let all=[c,b,a,d];
vm.runInNewContext(pkg.script,{Date:{now:()=>now},views:()=>all,pref:k=>opts[k],log:m=>logs.push(m),every:(s,f)=>{tick=f;return ()=>{}},onSwitch:f=>enable=f});
tick();
assert.deepEqual([a.name,b.name,c.name],['LINE','ChatGPT','Di']);
assert.equal(b.f[1]-a.f[1],40);assert.equal(c.f[1]-b.f[1],40);
all.reverse();tick();assert(a.f[1]<b.f[1]);
c.tap();tick();assert.equal(c.name,'Discord');assert.equal(c.align,1);
a.tap();tick();assert(!c.isOpen());assert(d.isOpen());tick();
assert(a.isOpen());assert(d.isOpen());assert.equal(logs.filter(l=>l.includes('switched')).length,1);
opts.hideLabels=true;opts.left=true;opts.autoNub=true;tick();now=6000;tick();
assert.equal(b.align,2);assert.equal(b.f[0],-48);
b.f[1]+=45;tick();assert.equal(b.name,'ChatGPT');assert.equal(b.f[0],0);
assert.equal(c.name,'Discord');assert.equal(c.f[0],0);
now=9999;tick();assert.equal(b.name,'ChatGPT');
now=10000;tick();assert.equal(b.name,'Ch');assert.equal(b.f[0],-48);
opts.landscape=true;bounds=[0,0,844,390];tick();
assert.equal(b.name,'ChatGPT');assert.equal(b.align,1);assert.equal(b.f[0],30);
bounds=[0,0,390,844];tick();assert.equal(b.name,'Ch');
enable(false);assert.equal(b.name,'ChatGPT');assert.equal(c.name,'Discord');
assert(!logs.some(x=>x.includes('paused')));
console.log('PASS: priority, compact labels, single switch, independent windows, landscape, restore');
