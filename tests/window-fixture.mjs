export function makeTab(id,name,area){
 return {id,name,align:1,f:[30,130,100,24],p:[30,130,220,410],hash(){return id},
 frame(){return this.f.slice()},prevFrame(){return this.p.slice()},isOpen(){return this.f[2]>100},
 superview:()=>({bounds:area}),setFrame_(f){this.f=Array.from(f)},
 titleLabel(){return {text:()=>this.name,setText_:x=>this.name=x,textAlignment:()=>this.align,setTextAlignment_:x=>this.align=x}},
 titleBar(){return {gestureRecognizers:()=>[{state:()=>this.held?2:0}]};},
 minButton(){return {isEnabled:()=>true,sendActionsForControlEvents_:()=>this.tap()}},
 tap(){if(this.isOpen()){this.p=this.f.slice();this.f.splice(2,2,100,24)}
 else this.f.splice(2,2,220,410)}};
}
