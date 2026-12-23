// planb-pack-print —— 浏览器半部（由 client/client.jsx 构建，请勿直接编辑）。
// 构建：node plugins/planb/planb-pack-print/scripts/build-client.mjs
// 宿主协议：window.__ModuleLoader__.load({ id, factory(require) { return { apply } } });
window.__ModuleLoader__.load({
  id: 'planb-pack-print',
  factory: (require) => {
var __PACK_ENTRY=(()=>{var cl=Object.defineProperty;var nf=Object.getOwnPropertyDescriptor;var sf=Object.getOwnPropertyNames;var rf=Object.prototype.hasOwnProperty;var Ct=(i=>typeof require<"u"?require:typeof Proxy<"u"?new Proxy(i,{get:(e,t)=>(typeof require<"u"?require:e)[t]}):i)(function(i){if(typeof require<"u")return require.apply(this,arguments);throw Error('Dynamic require of "'+i+'" is not supported')});var af=(i,e)=>{for(var t in e)cl(i,t,{get:e[t],enumerable:!0})},of=(i,e,t,n)=>{if(e&&typeof e=="object"||typeof e=="function")for(let s of sf(e))!rf.call(i,s)&&s!==t&&cl(i,s,{get:()=>e[s],enumerable:!(n=nf(e,s))||n.enumerable});return i};var lf=i=>of(cl({},"__esModule",{value:!0}),i);var v_={};af(v_,{PackPreview:()=>Jc,apply:()=>Jd,default:()=>x_});var AS=Ct("react");var al=Ct("react");var cf={body:"盒身成型","bottom-minor":"底部小翼","bottom-major":"底部主翼","bottom-dust":"底部防尘翼","bottom-tuck":"底部插舌","bottom-lip":"底部锁扣","top-minor":"顶部小翼","top-major":"顶部主翼","top-dust":"顶部防尘翼","top-tuck":"顶部插舌","top-lip":"顶部锁扣"};function Si(i,e){let t=Number(i);return Number.isFinite(t)?t:e}function Hi(i){return i<0?0:i>1?1:i}function yn(i){return typeof i=="string"?i.trim():""}function Br(i){if(!Array.isArray(i)||i.length<3)return null;let e=Number(i[0]),t=Number(i[1]),n=Number(i[2]);return!Number.isFinite(e)||!Number.isFinite(t)||!Number.isFinite(n)?null:[e,t,n]}function hf(i){let e=Br(i);if(!e)return null;let t=Math.hypot(e[0],e[1],e[2]);return t<1e-6?null:[e[0]/t,e[1]/t,e[2]/t]}function oh(i){let e=Hi(i);return e*e*(3-2*e)}function hl(){return[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]}function uf(i,e){let t=new Array(16);for(let n=0;n<4;n+=1)for(let s=0;s<4;s+=1)t[n*4+s]=i[n*4]*e[s]+i[n*4+1]*e[4+s]+i[n*4+2]*e[8+s]+i[n*4+3]*e[12+s];return t}function df(i,e){let t=Si(e,0)*Math.PI/180,n=Math.cos(t),s=Math.sin(t),r=1-n,[a,o,l]=i;return[n+a*a*r,a*o*r-l*s,a*l*r+o*s,0,o*a*r+l*s,n+o*o*r,o*l*r-a*s,0,l*a*r-o*s,l*o*r+a*s,n+l*l*r,0,0,0,0,1]}function ff(i,e,t){if(!i||!e)return hl();let n=df(e,t),[s,r,a]=i;return n[3]=s-(n[0]*s+n[1]*r+n[2]*a),n[7]=r-(n[4]*s+n[5]*r+n[6]*a),n[11]=a-(n[8]*s+n[9]*r+n[10]*a),n}function Ps(i,e){let t=Number(e[0])||0,n=Number(e[1])||0,s=Number(e[2])||0;return[i[0]*t+i[1]*n+i[2]*s+i[3],i[4]*t+i[5]*n+i[6]*s+i[7],i[8]*t+i[9]*n+i[10]*s+i[11]]}function pf(i){if(!Array.isArray(i))return null;let e=[];for(let t of i){if(!Array.isArray(t)||t.length<2)continue;let n=Number(t[0]),s=Number(t[1]);if(!Number.isFinite(n)||!Number.isFinite(s))continue;let r=Number(t[2]);e.push([n,s,Number.isFinite(r)?r:0])}return e.length<3?null:e}function mf(i,e){if(!i||typeof i!="object")return null;let t=yn(i.id)||"node-"+(e+1),n=pf(i.polygon);if(!n)return null;let s=i.hinge&&typeof i.hinge=="object"?i.hinge:null,r=s?Br(s.origin):null,a=s?hf(s.axis):null;return{id:t,name:yn(i.name)||t,parentId:i.parentId==null?null:yn(i.parentId)||null,kind:yn(i.kind)||"panel",role:yn(i.role)||"",polygon:n,hinge:r&&a?{origin:r,axis:a}:null,targetDeg:Si(i.targetDeg,0),stage:yn(i.stage),color:yn(i.color),opacity:Si(i.opacity,1),parentIndex:-1,order:e,stageRef:null,stageName:""}}function gf(i){let e=[];if(!Array.isArray(i))return e;let t=0;for(let r of i){if(!r||typeof r!="object")continue;let a=Si(r.start,0),o=Si(r.end,1);e.push({rawStage:r,rawStart:a,rawEnd:o}),t=Math.max(t,a,o)}let n=t>1.0001?100:1,s=[];for(let{rawStage:r,rawStart:a,rawEnd:o}of e){let l=Hi(a/n),c=Hi(o/n);c<l&&(c=l);let h=yn(r.id)||"stage-"+(s.length+1);s.push({id:h,label:yn(r.label)||cf[h]||h,start:l,end:c,description:yn(r.description),nodeIds:Array.isArray(r.nodeIds)?r.nodeIds.map(f=>yn(f)).filter(Boolean):[]})}return s.sort((r,a)=>r.start-a.start||r.end-a.end),s}function Wi(i){let e=i&&typeof i=="object"?i:null;if(!e||!Array.isArray(e.nodes))return null;let t=[];for(let p=0;p<e.nodes.length;p+=1){let _=mf(e.nodes[p],p);_&&t.push(_)}if(t.length===0)return null;let n=new Map;for(let p of t)n.has(p.id)||n.set(p.id,p);for(let p of t)p.parentId&&n.has(p.parentId)&&n.get(p.parentId)!==p&&(p.parentIndex=t.indexOf(n.get(p.parentId)));let s=[],r=new Set,a=new Set,o=p=>{!p||r.has(p)||a.has(p)||(a.add(p),p.parentIndex>=0&&o(t[p.parentIndex]),a.delete(p),r.add(p),s.push(p))};for(let p of t)o(p);for(let p of t)r.has(p)||s.push(p);let l=gf(e.stages);l.length===0&&l.push({id:"fold",label:"整体折合",start:0,end:1,description:"按目标角度同步折合。",nodeIds:s.map(p=>p.id)});let c=new Map(s.map((p,_)=>[p,_]));for(let p=0;p<s.length;p+=1){let _=s[p];_.index=p,_.parentIndex=_.parentId?c.get(n.get(_.parentId))??-1:-1;let m=l.find(g=>g.id===_.stage)||null;m||(m=l.find(g=>g.nodeIds.includes(_.id))||null),_.stageRef=m,_.stageName=m?m.label:"整体折合"}let h=vf(s,hl()),f=e.foldedBBox&&typeof e.foldedBBox=="object"?e.foldedBBox:null,d=f?Br(f.min):null,u=f?Br(f.max):null;return{nodes:s,stages:l,flatBounds:h,declaredFoldedBounds:d&&u?{min:d,max:u}:null,notes:Array.isArray(e.notes)?e.notes.map(p=>yn(p)).filter(Boolean):[]}}function xf(i,e){if(!i)return 0;if(!i.stageRef)return i.targetDeg*oh(e);let t=i.stageRef;return t.end-t.start<1e-6?e>=t.start?i.targetDeg:0:i.targetDeg*oh((e-t.start)/(t.end-t.start))}function Is(i,e){let t=Hi(Si(e,0)),n=new Array(i.nodes.length);for(let s=0;s<i.nodes.length;s+=1){let r=i.nodes[s],a=r.parentIndex>=0?n[r.parentIndex]:hl();if(!r.hinge){n[s]=a;continue}let o=ff(r.hinge.origin,r.hinge.axis,xf(r,t));n[s]=uf(a,o)}return n}function vf(i,e){let t=[1/0,1/0,1/0],n=[-1/0,-1/0,-1/0],s=!1;for(let r of i)for(let a of r.polygon){let o=Ps(e,a);s=!0;for(let l=0;l<3;l+=1)o[l]<t[l]&&(t[l]=o[l]),o[l]>n[l]&&(n[l]=o[l])}return s?{min:t,max:n}:{min:[-1,-1,-1],max:[1,1,1]}}function zr(i,e=8){let t=[1/0,1/0,1/0],n=[-1/0,-1/0,-1/0];if(!i||i.nodes.length===0)return{min:[-1,-1,-1],max:[1,1,1],center:[0,0,0],size:[2,2,2],radius:1};for(let o=0;o<=e;o+=1){let l=o/e,c=Is(i,l);for(let h=0;h<i.nodes.length;h+=1){let f=i.nodes[h];for(let d of f.polygon){let u=Ps(c[h],d);for(let p=0;p<3;p+=1)u[p]<t[p]&&(t[p]=u[p]),u[p]>n[p]&&(n[p]=u[p])}}}let s=[(t[0]+n[0])/2,(t[1]+n[1])/2,(t[2]+n[2])/2],r=[n[0]-t[0],n[1]-t[1],n[2]-t[2]],a=Math.max(1,Math.hypot(r[0],r[1],r[2])/2);return{min:t,max:n,center:s,size:r,radius:a}}function Vr(i,e){let t=Hi(Si(e,0)),n=i.stages,s=-1;for(let a=0;a<n.length;a+=1){let o=n[a];if(t>=o.start&&t<o.end){s=a;break}}return{rows:n.map((a,o)=>{let l=a.end-a.start<1e-6?t>=a.start?1:0:(t-a.start)/(a.end-a.start),c=o===s?"active":t>=a.end?"done":"pending";return{id:a.id,label:a.label,description:a.description,start:a.start,end:a.end,progress:Hi(l),state:c,nodeCount:a.nodeIds.length}}),activeIndex:s}}function Gr(i,e){let t=i.stages.find(n=>n.id===e);return t?t.end:1}function _f(i){let e=0;for(let t=0;t<i.length;t+=1){let n=i[t],s=i[(t+1)%i.length];e+=n[0]*s[1]-s[0]*n[1]}return e/2}function yf(i,e,t,n){let s=(i[0]-t[0])*(e[1]-t[1])-(e[0]-t[0])*(i[1]-t[1]),r=(i[0]-n[0])*(t[1]-n[1])-(t[0]-n[0])*(i[1]-n[1]),a=(i[0]-e[0])*(n[1]-e[1])-(n[0]-e[0])*(i[1]-e[1]),o=s<0||r<0||a<0,l=s>0||r>0||a>0;return!(o&&l)}function lh(i){let e=[];for(let o of i){let l=Number(o[0])||0,c=Number(o[1])||0,h=e[e.length-1];h&&Math.abs(h[0]-l)<1e-6&&Math.abs(h[1]-c)<1e-6||e.push([l,c])}if(e.length>2){let o=e[0],l=e[e.length-1];Math.abs(o[0]-l[0])<1e-6&&Math.abs(o[1]-l[1])<1e-6&&e.pop()}let t=e.length;if(t<3)return[];if(t===3)return[[0,1,2]];let n=_f(e)>=0,s=[];for(let o=0;o<t;o+=1)s.push(n?o:t-1-o);let r=[],a=t*t;for(;s.length>3&&a>0;){a-=1;let o=!1;for(let l=0;l<s.length;l+=1){let c=s[(l+s.length-1)%s.length],h=s[l],f=s[(l+1)%s.length],d=e[c],u=e[h],p=e[f];if((u[0]-d[0])*(p[1]-d[1])-(u[1]-d[1])*(p[0]-d[0])<=1e-6)continue;let m=!1;for(let g of s)if(!(g===c||g===h||g===f)&&yf(e[g],d,u,p)){m=!0;break}if(!m){r.push([c,h,f]),s.splice(l,1),o=!0;break}}if(!o)break}return s.length===3&&r.push([s[0],s[1],s[2]]),r}function Hr(i,e){let t=[1/0,1/0,1/0],n=[-1/0,-1/0,-1/0];for(let s=0;s<i.nodes.length;s+=1){let r=i.nodes[s];for(let a of r.polygon){let o=Ps(e[s],a);for(let l=0;l<3;l+=1)o[l]<t[l]&&(t[l]=o[l]),o[l]>n[l]&&(n[l]=o[l])}}return t[0]===1/0?{min:[-1,-1,-1],max:[1,1,1]}:{min:t,max:n}}var Rs={panel:"#c9d7e8",glue:"#e4cfa8",dust:"#b7d3c4",tuck:"#b9c9e8",lip:"#d7c3e2",major:"#b9c9e8",minor:"#c8dccf"},Wr={panel:Rs.panel,seal:Rs.glue,zipper:Rs.lip,gusset:Rs.dust};function ch(i,e){if(i&&i.color&&/^#[0-9a-fA-F]{3,8}$/.test(i.color))return i.color;let t=e||Rs;return t[i&&i.kind]||t.panel}var Mf="planb-pack/scene/v1",ul=["high","medium","low"],bf={high:"高",medium:"中",low:"低"},hh={cut:"刀线",crease:"压痕",perf:"齿线",bleed:"出血",glue:"粘口",safe:"安全区",seal:"热封",zipper:"拉链",notch:"易撕口",kiss:"半穿刀线",other:"未归类"},Sf={offset:"胶印",digital:"数字印刷",flexo:"柔性版印刷",gravure:"凹版印刷","web-flexo":"卷筒柔印","web-digital":"卷筒数字印刷"},wf={"folding-carton":"折叠纸盒",corrugated:"瓦楞纸箱",flexible:"软包装",label:"标签",commercial:"商业印刷"},En=class extends Error{constructor(e,t="",n="invalid"){super(e),this.name="PackSceneError",this.hint=t,this.code=n}};function Re(i){return i&&typeof i=="object"&&!Array.isArray(i)?i:{}}function xt(i){return Array.isArray(i)?i:[]}function Z(i,e=""){return typeof i=="string"&&i.trim()?i.trim():e}function U(i,e=0){let t=Number(i);return Number.isFinite(t)?t:e}function cn(i,e=!1){return typeof i=="boolean"?i:e}function uh(i,e=2){let t=10**e;return Math.round(U(i)*t)/t}function dl(i,e,t){return i<e?e:i>t?t:i}function Bt(i){return xt(i).map(e=>typeof e=="string"?e.trim():"").filter(Boolean)}function dh(i){let e=Z(i);return/^#[0-9a-fA-F]{3,8}$/.test(e)?e:""}function Ef(i){let e=[];for(let t of xt(i)){if(!Array.isArray(t)||t.length<2)continue;let n=Number(t[0]),s=Number(t[1]);!Number.isFinite(n)||!Number.isFinite(s)||e.push([n,s])}return e.length>=2?e:[]}function Xi(i){let e=Ef(i);return e.length>=2?e:[]}function nt(i,e=0){let t=Number(i);return Number.isFinite(t)?t.toLocaleString("en-US",{minimumFractionDigits:e,maximumFractionDigits:e}):"—"}function vt(i,e=1){let t=Number(i);return Number.isFinite(t)?nt(t,e)+" mm":"—"}function Ns(i,e,t){return[i,e,t].every(n=>Number.isFinite(Number(n))&&Number(n)>0)?[i,e,t].map(n=>uh(n)).join(" × ")+" mm":"—"}function wi({family:i,dimensions:e}){let{lengthMm:t,widthMm:n,depthMm:s}=e;return i==="flexible"?[t,s].join(" × ")+" mm"+(n?" · 展深 "+n+" mm":""):i==="label"||i==="commercial"?t+" × "+n+" mm":Ns(t,n,s)}function Jt(i,e=2){let t=Number(i);return Number.isFinite(t)?"¥ "+nt(t,e):"—"}function hn(i,e=1){let t=Number(i);return Number.isFinite(t)?nt(t,e)+"%":"—"}function fh(i){let e=Number(i);return Number.isFinite(e)?nt(e,e!==0&&Math.abs(e)<1?3:2)+" m²":"—"}function ph(i){let e=Number(i);return Number.isFinite(e)?e>1e4?nt(e/100,1)+" cm²":nt(e,0)+" mm²":"—"}function An(i){let e=Number(i);return!Number.isFinite(e)||e<=0?"—":nt(e,0)+" 张"}function fl(i){let e=Number(i);return Number.isFinite(e)?nt(e,1)+" h":"—"}function pl(i){let e=Number(i);return!Number.isFinite(e)||e<=0?"—":nt(e,0)+" 天"}function mh(i){let e=Z(i);if(!e)return"—";let t=new Date(e);if(Number.isNaN(t.getTime()))return e;let n=s=>String(s).padStart(2,"0");return t.getFullYear()+"-"+n(t.getMonth()+1)+"-"+n(t.getDate())+" "+n(t.getHours())+":"+n(t.getMinutes())}function gh(i){return bf[i]||"中"}function xh(i){return hh[i]||"刀线"}function Af(i,e){return Sf[i]||Z(e)||"—"}function vh(i){return wf[i]||Z(i)||"—"}function Tf(i){let e=Re(i),t=xt(e.paths).map(d=>{let u=Re(d),p=Xi(u.points);return p.length<2?null:{points:p,kind:Object.hasOwn(hh,Z(u.kind))?Z(u.kind):"other",closed:cn(u.closed),label:Z(u.label)}}).filter(Boolean),n=xt(e.labels).map(d=>{let u=Re(d),p=Z(u.text);return p?{x:U(u.x),y:U(u.y),text:p,size:dl(U(u.size,3),1,40),weight:dl(U(u.weight,400),100,700),anchor:Z(u.anchor,"middle")}:null}).filter(Boolean),s=xt(e.dims).map(d=>{let u=Re(d),p=Z(u.text);return p?{x1:U(u.x1),y1:U(u.y1),x2:U(u.x2),y2:U(u.y2),offset:U(u.offset),text:p,orientation:u.orientation==="v"?"v":"h"}:null}).filter(Boolean),r=Xi(e.bleedOutline),a=U(e.widthMm),o=U(e.heightMm),l=U(e.minX),c=U(e.minY),h=Re(e.metrics),f=xt(e.processLayers).map((d,u)=>{let p=Re(d),_=xt(p.paths).map(m=>{let g=Re(m),b=Xi(g.points);return b.length<2?null:{points:b,closed:cn(g.closed),filled:cn(g.filled)}}).filter(Boolean);return _.length===0?null:{id:Z(p.id,"process-"+(u+1)),kind:Z(p.kind,"other"),name:Z(p.name,Z(p.kind,"工艺")),color:dh(p.color)||"#5f6f82",paths:_}}).filter(Boolean);return{widthMm:a,heightMm:o,minX:l,minY:c,paths:t,processLayers:f,outerContour:Xi(e.outerContour),holes:xt(e.holes).map(d=>Xi(d)).filter(d=>d.length>=3),labels:n,dims:s,bleedOutline:r,metrics:{dielineAreaMm2:U(h.dielineAreaMm2),boardAreaMm2:U(h.boardAreaMm2),printableAreaMm2:U(h.printableAreaMm2),glueAreaMm2:U(h.glueAreaMm2),panelCount:U(h.panelCount)}}}function Cf(i){let e=Re(i),t=xt(e.nodes).map((o,l)=>{let c=Re(o),h=Xi(c.polygon);if(h.length<3)return null;let f=Re(c.hinge),d=xt(f.origin).length>=3?[U(f.origin[0]),U(f.origin[1]),U(f.origin[2])]:null,u=xt(f.axis).length>=3?[U(f.axis[0]),U(f.axis[1]),U(f.axis[2])]:null,p=d&&u&&Math.abs(u[0])+Math.abs(u[1])+Math.abs(u[2])>0;return{id:Z(c.id,"node-"+(l+1)),name:Z(c.name,Z(c.id,"节点 "+(l+1))),parentId:c.parentId==null?null:Z(c.parentId)||null,kind:Z(c.kind,"panel"),role:Z(c.role),polygon:h,hinge:p?{origin:d,axis:u}:null,targetDeg:U(c.targetDeg),stage:Z(c.stage),color:dh(c.color),opacity:dl(U(c.opacity,1),.05,1)}}).filter(Boolean),n=xt(e.stages).map((o,l)=>{let c=Re(o),h=U(c.start,0),f=U(c.end,1);return f<h&&(f=h),{id:Z(c.id,"stage-"+(l+1)),label:Z(c.label),start:h,end:f,description:Z(c.description),nodeIds:Bt(c.nodeIds)}}),s=Re(e.foldedBBox),r=xt(s.min).length>=3?[U(s.min[0]),U(s.min[1]),U(s.min[2])]:null,a=xt(s.max).length>=3?[U(s.max[0]),U(s.max[1]),U(s.max[2])]:null;return{nodes:t,stages:n,foldedBBox:r&&a?{min:r,max:a,size:a.map((o,l)=>uh(o-r[l]))}:null,notes:Bt(e.notes)}}function Rf(i){let e=Re(i),t=xt(e.vertices).map(s=>{if(!Array.isArray(s)||s.length<3)return null;let r=Number(s[0]),a=Number(s[1]),o=Number(s[2]);return Number.isFinite(r)&&Number.isFinite(a)&&Number.isFinite(o)?[r,a,o]:null}).filter(Boolean),n=xt(e.faces).map(s=>Array.isArray(s)?s.map(r=>Number(r)).filter(r=>Number.isInteger(r)&&r>=0&&r<t.length):[]).filter(s=>s.length>=3);return{vertices:t,faces:n,bbox:Re(e.bbox),triangleCount:U(e.triangleCount,Math.max(0,n.length)),vertexCount:U(e.vertexCount,t.length)}}function Pf(i){let e=Re(i),t=Re(e.dimensions),n=Re(e.metrics);return{style:Z(e.style),styleName:Z(e.styleName),styleCode:Z(e.styleCode),family:Z(e.family),closure:Z(e.closure),tuck:Z(e.tuck),dimensions:{lengthMm:U(t.lengthMm),widthMm:U(t.widthMm),depthMm:U(t.depthMm),boardThicknessMm:U(t.boardThicknessMm),innerLengthMm:U(t.innerLengthMm),innerWidthMm:U(t.innerWidthMm),innerDepthMm:U(t.innerDepthMm),outerEnvelopeMm:Re(t.outerEnvelopeMm),sizeBasis:Z(t.sizeBasis,"outside"),inputLengthMm:U(t.inputLengthMm),inputWidthMm:U(t.inputWidthMm),inputDepthMm:U(t.inputDepthMm)},board:Re(e.board),structure:(()=>{let s=Re(e.structure);if(!s.id)return null;let r=Re(s.params);return{id:Z(s.id),name:Z(s.name),code:Z(s.code),standard:Z(s.standard),dimensionBasis:Z(s.dimensionBasis,"outside"),source:Z(s.source),version:Z(s.version),params:Object.fromEntries(Object.entries(r).filter(([,a])=>typeof a=="number")),notes:Bt(s.notes),warnings:Bt(s.warnings),reference:Re(s.reference)}})(),flat:Tf(e.flat),fold:Cf(e.fold),mesh:Rf(e.mesh),metrics:n}}function If(i){return xt(i).map((e,t)=>{let n=Re(e),s=U(n.xMm),r=U(n.yMm);return{index:U(n.index,t),row:U(n.row),col:U(n.col),xMm:s,yMm:r,rotated:cn(n.rotated),rotationDeg:U(n.rotationDeg,cn(n.rotated)?90:0),localMinX:U(n.localMinX,0),localMinY:U(n.localMinY,0)}}).filter(e=>Number.isFinite(e.xMm)&&Number.isFinite(e.yMm))}function Nf(i){let e=Re(i),t=Re(e.roll),n=Re(e.parent),s=Re(e.printSheet),r=Re(e.margins),a=Re(e.marks),o=Re(e.cutPlan),l=xt(e.candidates).map(h=>{let f=Re(h),d=Z(f.id);return d?{id:d,name:Z(f.name,d),ups:U(f.ups),utilizationPct:U(f.utilizationPct),sheets:U(f.sheets),grainOk:cn(f.grainOk,!0)}:null}).filter(Boolean),c=xt(o.openingCuts).map(h=>{let f=Re(h);return{direction:f.direction==="h"?"h":"v",positionMm:U(f.positionMm),note:Z(f.note)}});return{roll:e.layout==="roll"&&t.webWidthMm>0?{webWidthMm:U(t.webWidthMm),repeatMm:U(t.repeatMm),pitchMm:U(t.pitchMm),laneWidthMm:U(t.laneWidthMm),lanes:U(t.lanes),rows:U(t.rows),netLengthM:U(t.netLengthM),grossLengthM:U(t.grossLengthM),setupLengthM:U(t.setupLengthM),trimEachMm:U(t.trimEachMm),slitPositionsMm:xt(t.slitPositionsMm).map(Number).filter(Number.isFinite)}:null,parent:{id:Z(n.id),name:Z(n.name),widthMm:U(n.widthMm),heightMm:U(n.heightMm),grainAxis:Z(n.grainAxis)},printSheet:{id:Z(s.id),name:Z(s.name),widthMm:U(s.widthMm),heightMm:U(s.heightMm),cols:U(s.cols,1),rows:U(s.rows,1),cuts:U(s.cuts)},piecesPerParent:U(e.piecesPerParent),pieceWidthMm:U(e.pieceWidthMm),pieceHeightMm:U(e.pieceHeightMm),dielineWidthMm:U(e.dielineWidthMm),dielineHeightMm:U(e.dielineHeightMm),layout:Z(e.layout,"rect"),layoutLabel:Z(e.layoutLabel,"矩形拼版"),nestMeta:Re(e.nestMeta),cols:U(e.cols),rows:U(e.rows),ups:U(e.ups),rotated:cn(e.rotated),grainOk:cn(e.grainOk,!0),grainNote:Z(e.grainNote),utilizationPct:U(e.utilizationPct),sheetAreaM2:U(e.sheetAreaM2),pieceAreaM2:U(e.pieceAreaM2),sheetsRequired:U(e.sheetsRequired),grossSheets:U(e.grossSheets),spoilagePct:U(e.spoilagePct),placements:If(e.placements),layoutValidation:(()=>{let h=Re(e.layoutValidation);return{ok:cn(h.ok),checked:U(h.checked),overlaps:xt(h.overlaps).map(f=>({a:U(Re(f).a),b:U(Re(f).b)})),outOfBounds:xt(h.outOfBounds).map(f=>({index:U(Re(f).index)}))}})(),margins:{leftMm:U(r.leftMm),rightMm:U(r.rightMm),topMm:U(r.topMm),bottomMm:U(r.bottomMm),gripMm:U(r.gripMm)},marks:{cropMarks:cn(a.cropMarks,!0),registration:cn(a.registration,!0),colorBar:cn(a.colorBar,!0),foldMarks:cn(a.foldMarks,!1),note:Z(a.note)},cutPlan:{parentSheets:U(o.parentSheets,U(e.piecesPerParent)),openingCuts:c,instructions:Bt(o.instructions)},candidates:l,warnings:Bt(e.warnings)}}function Lf(i){let e=Re(i),t=Re(e.colors),n=Re(e.press),s=Re(e.ink),r=Re(e.makeReady),a=Re(e.run),o=Re(e.artwork),l=xt(e.finishing).map((f,d)=>{let u=Re(f),p=Z(u.name);return p?{id:Z(u.id,"finishing-"+(d+1)),name:p,unit:Z(u.unit,"项"),quantity:U(u.quantity),amountCny:U(u.amountCny),setupCny:U(u.setupCny),note:Z(u.note)}:null}).filter(Boolean),c=xt(e.steps).map((f,d)=>{let u=Re(f),p=Z(f&&f.name);return p?{seq:U(u.seq,d+1),id:Z(u.id,"step-"+(d+1)),name:p,department:Z(u.department),description:Z(u.description),hours:U(u.hours),quantity:Z(u.quantity),note:Z(u.note)}:null}).filter(Boolean),h=xt(e.qc).map(f=>{let d=Re(f),u=Z(d.name);return u?{id:Z(d.id),name:u,criterion:Z(d.criterion),method:Z(d.method),stage:Z(d.stage)}:null}).filter(Boolean);return{method:Z(e.method),methodName:Z(e.methodName),reason:Z(e.reason),colors:{process:U(t.process),spots:Bt(t.spots),total:U(t.total,U(t.process)),plateCount:U(t.plateCount),description:Z(t.description)},printSides:U(e.printSides,1),passes:U(e.passes,1),press:{name:Z(n.name),speedMPerMinute:U(n.speedMPerMinute),speedSheetsPerHour:U(n.speedSheetsPerHour),hourRateCny:U(n.hourRateCny),maxSheetMm:Re(n.maxSheetMm)},ink:{coveragePct:U(s.coveragePct),grams:U(s.grams),costCny:U(s.costCny),note:Z(s.note)},makeReady:{sheets:U(r.sheets),hours:U(r.hours),costCny:U(r.costCny)},run:{sheets:U(a.sheets),hours:U(a.hours),costCny:U(a.costCny)},spoilagePct:U(e.spoilagePct),finishing:l,steps:c,qc:h,artwork:{bleedMm:U(o.bleedMm),safeMm:U(o.safeMm),guidelines:Bt(o.guidelines),minLinePt:U(o.minLinePt),barcodeQuietZoneMm:U(o.barcodeQuietZoneMm)},warnings:Bt(e.warnings)}}function kf(i){return xt(i).map((e,t)=>{let n=Re(e),s=Z(n.name)||Z(n.partName)||Z(n.item)||Z(n.materialName);return!s&&!Z(n.category)?null:{id:Z(n.id,"bom-"+(t+1)),category:Z(n.category)||Z(n.group),name:s||Z(n.category),spec:Z(n.spec)||Z(n.material)||Z(n.model),quantity:U(n.quantity,U(n.qty)),unit:Z(n.unit),unitPriceCny:U(n.unitPriceCny,U(n.unitPrice)),amountCny:U(n.amountCny,U(n.amount)),note:Z(n.note)}}).filter(Boolean)}function Df(i){return xt(i).map((e,t)=>{let n=Re(e),s=Z(n.name);return s?{seq:U(n.seq,t+1),id:Z(n.id,"process-"+(t+1)),name:s,department:Z(n.department),description:Z(n.description),hours:U(n.hours,U(n.setupHours)+U(n.runHours)),quantity:Z(n.quantity),note:Z(n.note)}:null}).filter(Boolean)}function Uf(i){return xt(i).map((e,t)=>{let n=Re(e),s=Z(n.name);return s?{id:Z(n.id,"cost-"+(t+1)),group:Z(n.group),name:s,quantity:U(n.quantity),unit:Z(n.unit),unitPriceCny:U(n.unitPriceCny),amountCny:U(n.amountCny),note:Z(n.note)}:null}).filter(Boolean)}function Ff(i){let e=Re(i),t=xt(e.groups).map(s=>{let r=Re(s),a=Z(r.name);return a?{id:Z(r.id,a),name:a,amountCny:U(r.amountCny),pct:U(r.pct)}:null}).filter(Boolean),n=Re(e.estimateRange);return{currency:Z(e.currency,"CNY"),region:Z(e.region),regionName:Z(e.regionName),quantity:U(e.quantity),lines:Uf(e.lines),groups:t,materialCny:U(e.materialCny),printingCny:U(e.printingCny),finishingCny:U(e.finishingCny),toolingCny:U(e.toolingCny),laborCny:U(e.laborCny),packagingCny:U(e.packagingCny),freightCny:U(e.freightCny),managementCny:U(e.managementCny),profitCny:U(e.profitCny),taxCny:U(e.taxCny),totalCny:U(e.totalCny),unitCny:U(e.unitCny),unitExTaxCny:U(e.unitExTaxCny),toolingPerUnitCny:U(e.toolingPerUnitCny),estimateRange:{low:U(n.low),high:U(n.high),confidence:Z(n.confidence),note:Z(n.note)},terms:Re(e.terms),quoteNo:Z(e.quoteNo),assumptions:Bt(e.assumptions),drivers:Bt(e.drivers)}}function Of(i){let e=[];for(let t of xt(i)){let n=Re(t),s=Z(n.title)||Z(n.name);if(!s)continue;let r=ul.includes(Z(n.severity))?Z(n.severity):"medium";e.push({severity:r,code:Z(n.code),title:s,detail:Z(n.detail),suggestion:Z(n.suggestion)})}return e.sort((t,n)=>ul.indexOf(t.severity)-ul.indexOf(n.severity)),e}function Bf(i){return xt(i).map(e=>{let t=Re(e),n=Z(t.path);return n?{id:Z(t.id,n),label:Z(t.label,n.split("/").pop()||n),path:n,format:Z(t.format).toLowerCase()}:null}).filter(Boolean)}function zf(i){let e=Re(i);return{style:Z(e.style),styleName:Z(e.styleName),styleCode:Z(e.styleCode),family:Z(e.family),boardId:Z(e.boardId),boardName:Z(e.boardName),boardGsm:U(e.boardGsm),boardThicknessMm:U(e.boardThicknessMm),lengthMm:U(e.lengthMm),widthMm:U(e.widthMm),depthMm:U(e.depthMm),sealMm:U(e.sealMm),endSealMm:U(e.endSealMm),zipperOffsetMm:U(e.zipperOffsetMm),tearNotchMm:U(e.tearNotchMm),printSurface:Z(e.printSurface),gapMm:U(e.gapMm),quantity:U(e.quantity),processColors:U(e.processColors),spotColors:Bt(e.spotColors),colorSummary:Z(e.colorSummary),printMethod:Z(e.printMethod),printSides:U(e.printSides,1),finishings:Bt(e.finishings),regionName:Z(e.regionName),bleedMm:U(e.bleedMm),safeMm:U(e.safeMm),notes:Z(e.notes),warnings:Bt(e.warnings)}}function Vf(i,e,t,n,s,r){let a=Re(i),o=t.dimensions;return{headline:Z(a.headline),styleName:Z(a.styleName,t.styleName||e.styleName),styleCode:Z(a.styleCode,t.styleCode||e.styleCode),family:Z(a.family,t.family||e.family),boardName:Z(a.boardName,Z(t.board.name)||e.boardName),quantity:U(a.quantity,e.quantity||r.quantity),colorSummary:Z(a.colorSummary,e.colorSummary||(s.colors.total?s.colors.total+" 色":"")),printMethod:Z(a.printMethod,s.method),printMethodName:Z(a.printMethodName,Z(s.methodName)||Af(s.method||e.printMethod)),methodReason:Z(a.methodReason,s.reason),regionName:Z(a.regionName,r.regionName||e.regionName),totalCny:U(a.totalCny,r.totalCny),unitCny:U(a.unitCny,r.unitCny),ups:U(a.ups,n.ups),utilizationPct:U(a.utilizationPct,n.utilizationPct),sheets:U(a.sheets,n.grossSheets),leadTimeDays:U(a.leadTimeDays,U(Re(r.terms).deliveryDays)),dimensions:{lengthMm:U(a.lengthMm,o.lengthMm),widthMm:U(a.widthMm,o.widthMm),depthMm:U(a.depthMm,o.depthMm)},finishings:Bt(a.finishings).length>0?Bt(a.finishings):e.finishings}}function Gf(i){let e=Wi(i.box.fold),t={high:0,medium:0,low:0};for(let n of i.risks)t[n.severity]+=1;return{hasFold:!!e,foldNodeCount:e?e.nodes.length:0,stageCount:e?e.stages.length:0,flatPathCount:i.box.flat.paths.length,flatLabelCount:i.box.flat.labels.length,dimCount:i.box.flat.dims.length,placementCount:i.imposition.placements.length,ups:i.imposition.ups,sheets:i.imposition.grossSheets,bomCount:i.bom.length,processCount:i.process.length,printingStepCount:i.printing.steps.length,costLineCount:i.cost.lines.length,riskCount:i.risks.length,riskHigh:t.high,riskMedium:t.medium,riskLow:t.low,artifactCount:i.artifacts.length,hasMesh:i.box.mesh.vertices.length>=3,hasFlat:i.box.flat.paths.length>0,hasImposition:i.imposition.placements.length>0||i.imposition.ups>0}}function _h(i){if(typeof i!="string"||i.trim()==="")throw new En("方案内容为空","未读取到方案内容；文件可能已被移动、超出预览容量上限，或无法访问。请重新生成方案。","empty");let e=null;try{e=JSON.parse(i)}catch{throw new En("方案文件无法读取","请重新生成方案文件；如果文件被手动修改过，请用新生成的方案替换。","parse")}let t=Re(e);if(Array.isArray(e)||Object.keys(t).length===0)throw new En("方案文件内容不完整","请重新生成方案文件。","schema");let n=Z(t.schema);if(n!==Mf)throw new En("方案版本与当前预览不匹配","请重新生成方案文件后再打开预览。","schema");let s=Re(t.box);if(Object.keys(s).length===0)throw new En("方案缺少盒型结构","请重新生成方案文件。","schema");let r=Pf(s);if(!r.flat.paths.length&&!r.fold.nodes.length&&!r.mesh.vertices.length)throw new En("方案缺少可展示的图纸或模型数据","请重新生成方案中的二维图纸与三维模型。","schema");let a=Nf(t.imposition),o=Lf(t.printing),l=Ff(t.cost),c=zf(t.spec),h=Vf(t.summary,c,r,a,o,l),f={preflight:(()=>{let d=Re(t.preflight);if(!d.status)return null;let u=xt(d.checks).map(_=>{let m=Re(_);return{code:Z(m.code),level:Z(m.level,"review"),title:Z(m.title),detail:Z(m.detail)}}),p=d.status==="blocked"||u.some(_=>_.level==="block");return{blocked:p,status:p?"blocked":"review",label:p?"预检阻断":"待签样",checks:u}})(),svgAnalysis:(()=>{let d=Re(t.svgAnalysis);return d.schema?{schema:Z(d.schema),verdict:Z(d.verdict),bbox:Re(d.bbox),cutLengthMm:U(d.cutLengthMm),creaseLengthMm:U(d.creaseLengthMm),materialAreaMm2:U(d.materialAreaMm2),pathCount:U(d.pathCount),holes:U(d.holes),outerClosed:cn(d.outerClosed),layers:xt(d.layers).map(u=>({kind:Z(Re(u).kind),name:Z(Re(u).name),pathCount:U(Re(u).pathCount),color:Z(Re(u).color)})),processes:xt(d.processes).map(u=>({kind:Z(Re(u).kind),name:Z(Re(u).name),pathCount:U(Re(u).pathCount),color:Z(Re(u).color)})),findings:xt(d.findings).map(u=>({severity:Z(Re(u).severity,"low"),code:Z(Re(u).code),title:Z(Re(u).title),detail:Z(Re(u).detail),suggestion:Z(Re(u).suggestion)})),warnings:Bt(d.warnings)}:null})(),sourceSvg:Z(t.sourceSvg),schema:n,version:Z(t.version),id:Z(t.id),name:Z(t.name,"包装印刷方案"),generatedAt:Z(t.generatedAt),summary:h,spec:c,box:r,imposition:a,printing:o,bom:kf(t.bom),cost:l,process:Df(t.process),risks:Of(t.risks),assumptions:Bt(t.assumptions),warnings:Bt(t.warnings),boundaries:Bt(t.boundaries),artifacts:Bf(t.artifacts),exportGuide:Re(t.exportGuide)};return f.stats=Gf(f),f}function ml(i){return i==="high"?"is-high":i==="low"?"is-low":"is-medium"}function yh(i){return i==="h"?"横向":"纵向"}var Dd=Ct("react");var ut=Ct("react");var eu=0,jl=1,tu=2;var Li=1,nu=2,ys=3,xi=0,ln=1,_n=2,ki=0,Ms=1,ec=2,tc=3,nc=4,iu=5;var Di=100,su=101,ru=102,au=103,ou=104,lu=200,cu=201,hu=202,uu=203,ic=204,sc=205,du=206,fu=207,pu=208,mu=209,gu=210,xu=211,vu=212,_u=213,yu=214,Ma=0,ba=1,Sa=2,as=3,wa=4,Ea=5,Aa=6,Ta=7,rc=0,Mu=1,bu=2,Vn=0,ac=1,oc=2,lc=3,yr=4,cc=5,hc=6,uc=7;var dc=300,Ui=301,bs=302,lo=303,co=304,Ca=1e3,Un=1001,Ra=1002,qt=1003,Su=1004;var Mr=1005;var an=1006,ho=1007;var ni=1008;var fn=1009,fc=1010,pc=1011,Ss=1012,uo=1013,In=1014,Nn=1015,Ln=1016,fo=1017,po=1018,Fi=1020,mc=35902,gc=35899,xc=1021,vc=1022,kn=1023,jn=1026,ii=1027,_c=1028,mo=1029,vi=1030,go=1031;var xo=1033,br=33776,Sr=33777,wr=33778,Er=33779,vo=35840,_o=35841,yo=35842,Mo=35843,bo=36196,So=37492,wo=37496,Eo=37488,Ao=37489,Ar=37490,To=37491,Co=37808,Ro=37809,Po=37810,Io=37811,No=37812,Lo=37813,ko=37814,Do=37815,Uo=37816,Fo=37817,Oo=37818,Bo=37819,zo=37820,Vo=37821,Go=36492,Ho=36494,Wo=36495,Xo=36283,qo=36284,Tr=36285,Yo=36286;var Gs=2300,Pa=2301,va=2302,Gl=2303,Hl=2400,Wl=2401,Xl=2402;var wu=3200;var Zo=0,Eu=1,si="",sn="srgb",Hs="srgb-linear",Ws="linear",bt="srgb";var _a=7680;var Au=519,Tu=512,Cu=513,Ru=514,yc=515,Pu=516,Iu=517,Mc=518,bc=519,Nu=35044,Sc=35048;var wc="300 es",bn=2e3,os=2001;function Hf(i){for(let e=i.length-1;e>=0;--e)if(i[e]>=65535)return!0;return!1}function Wf(i){return ArrayBuffer.isView(i)&&!(i instanceof DataView)}function Xs(i){return document.createElementNS("http://www.w3.org/1999/xhtml",i)}function Lu(){let i=Xs("canvas");return i.style.display="block",i}var Mh={},ls=null;function Ec(...i){let e="THREE."+i.shift();ls?ls("log",e,...i):console.log(e,...i)}function ku(i){let e=i[0];if(typeof e=="string"&&e.startsWith("TSL:")){let t=i[1];t&&t.isStackTrace?i[0]+=" "+t.getLocation():i[1]='Stack trace not available. Enable "THREE.Node.captureStackTrace" to capture stack traces.'}return i}function Je(...i){i=ku(i);let e="THREE."+i.shift();if(ls)ls("warn",e,...i);else{let t=i[0];t&&t.isStackTrace?console.warn(t.getError(e)):console.warn(e,...i)}}function je(...i){i=ku(i);let e="THREE."+i.shift();if(ls)ls("error",e,...i);else{let t=i[0];t&&t.isStackTrace?console.error(t.getError(e)):console.error(e,...i)}}function Bs(...i){let e=i.join(" ");e in Mh||(Mh[e]=!0,Je(...i))}function Du(i,e,t){return new Promise(function(n,s){function r(){switch(i.clientWaitSync(e,i.SYNC_FLUSH_COMMANDS_BIT,0)){case i.WAIT_FAILED:s();break;case i.TIMEOUT_EXPIRED:setTimeout(r,t);break;default:n()}}setTimeout(r,t)})}var Uu={[Ma]:Ma,[Sa]:Aa,[wa]:wa,[as]:Ea,[ba]:ba,[Aa]:Sa,[Ta]:Ta,[Ea]:as},Fn=class{addEventListener(e,t){this._listeners===void 0&&(this._listeners={});let n=this._listeners;n[e]===void 0&&(n[e]=[]),n[e].indexOf(t)===-1&&n[e].push(t)}hasEventListener(e,t){let n=this._listeners;return n===void 0?!1:n[e]!==void 0&&n[e].indexOf(t)!==-1}removeEventListener(e,t){let n=this._listeners;if(n===void 0)return;let s=n[e];if(s!==void 0){let r=s.indexOf(t);r!==-1&&s.splice(r,1)}}dispatchEvent(e){let t=this._listeners;if(t===void 0)return;let n=t[e.type];if(n!==void 0){e.target=this;let s=n.slice(0);for(let r=0,a=s.length;r<a;r++)s[r].call(this,e);e.target=null}}},jt=["00","01","02","03","04","05","06","07","08","09","0a","0b","0c","0d","0e","0f","10","11","12","13","14","15","16","17","18","19","1a","1b","1c","1d","1e","1f","20","21","22","23","24","25","26","27","28","29","2a","2b","2c","2d","2e","2f","30","31","32","33","34","35","36","37","38","39","3a","3b","3c","3d","3e","3f","40","41","42","43","44","45","46","47","48","49","4a","4b","4c","4d","4e","4f","50","51","52","53","54","55","56","57","58","59","5a","5b","5c","5d","5e","5f","60","61","62","63","64","65","66","67","68","69","6a","6b","6c","6d","6e","6f","70","71","72","73","74","75","76","77","78","79","7a","7b","7c","7d","7e","7f","80","81","82","83","84","85","86","87","88","89","8a","8b","8c","8d","8e","8f","90","91","92","93","94","95","96","97","98","99","9a","9b","9c","9d","9e","9f","a0","a1","a2","a3","a4","a5","a6","a7","a8","a9","aa","ab","ac","ad","ae","af","b0","b1","b2","b3","b4","b5","b6","b7","b8","b9","ba","bb","bc","bd","be","bf","c0","c1","c2","c3","c4","c5","c6","c7","c8","c9","ca","cb","cc","cd","ce","cf","d0","d1","d2","d3","d4","d5","d6","d7","d8","d9","da","db","dc","dd","de","df","e0","e1","e2","e3","e4","e5","e6","e7","e8","e9","ea","eb","ec","ed","ee","ef","f0","f1","f2","f3","f4","f5","f6","f7","f8","f9","fa","fb","fc","fd","fe","ff"];var ya=Math.PI/180,Ia=180/Math.PI;function ws(){let i=Math.random()*4294967295|0,e=Math.random()*4294967295|0,t=Math.random()*4294967295|0,n=Math.random()*4294967295|0;return(jt[i&255]+jt[i>>8&255]+jt[i>>16&255]+jt[i>>24&255]+"-"+jt[e&255]+jt[e>>8&255]+"-"+jt[e>>16&15|64]+jt[e>>24&255]+"-"+jt[t&63|128]+jt[t>>8&255]+"-"+jt[t>>16&255]+jt[t>>24&255]+jt[n&255]+jt[n>>8&255]+jt[n>>16&255]+jt[n>>24&255]).toLowerCase()}function ft(i,e,t){return Math.max(e,Math.min(t,i))}function Xf(i,e){return(i%e+e)%e}function gl(i,e,t){return(1-t)*i+t*e}function Fu(i){return Math.pow(2,Math.floor(Math.log(i)/Math.LN2))}function Ac(i){switch(i.constructor){case Uint32Array:return 4294967295;case Uint16Array:return 65535;case Uint8Array:case Uint8ClampedArray:return 255;case Int32Array:return 2147483647;case Int16Array:return 32767;case Int8Array:return 127;default:return}}function qf(i,e){if(e.constructor===Float32Array)return i;let t=Ac(e);if(t===void 0)throw new Error("THREE.MathUtils: Invalid component type.");return Math.max(i/t,-1)}function Yf(i,e){if(e.constructor===Float32Array)return i;let t=Ac(e);if(t===void 0)throw new Error("THREE.MathUtils: Invalid component type.");return Math.round(i*t)}var Ie=class{static{this.prototype.isVector2=!0}constructor(e=0,t=0){this.x=e,this.y=t}get width(){return this.x}set width(e){this.x=e}get height(){return this.y}set height(e){this.y=e}set(e,t){return this.x=e,this.y=t,this}setScalar(e){return this.x=e,this.y=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;default:throw new Error("THREE.Vector2: index is out of range: "+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;default:throw new Error("THREE.Vector2: index is out of range: "+e)}}clone(){return new this.constructor(this.x,this.y)}copy(e){return this.x=e.x,this.y=e.y,this}add(e){return this.x+=e.x,this.y+=e.y,this}addScalar(e){return this.x+=e,this.y+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this}subScalar(e){return this.x-=e,this.y-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this}multiply(e){return this.x*=e.x,this.y*=e.y,this}multiplyScalar(e){return this.x*=e,this.y*=e,this}divide(e){return this.x/=e.x,this.y/=e.y,this}divideScalar(e){return this.multiplyScalar(1/e)}applyMatrix3(e){let t=this.x,n=this.y,s=e.elements;return this.x=s[0]*t+s[3]*n+s[6],this.y=s[1]*t+s[4]*n+s[7],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this}clamp(e,t){return this.x=ft(this.x,e.x,t.x),this.y=ft(this.y,e.y,t.y),this}clampScalar(e,t){return this.x=ft(this.x,e,t),this.y=ft(this.y,e,t),this}clampLength(e,t){let n=this.length();return this.divideScalar(n||1).multiplyScalar(ft(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this}negate(){return this.x=-this.x,this.y=-this.y,this}dot(e){return this.x*e.x+this.y*e.y}cross(e){return this.x*e.y-this.y*e.x}lengthSq(){return this.x*this.x+this.y*this.y}length(){return Math.sqrt(this.x*this.x+this.y*this.y)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)}normalize(){return this.divideScalar(this.length()||1)}angle(){return Math.atan2(-this.y,-this.x)+Math.PI}angleTo(e){let t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;let n=this.dot(e)/t;return Math.acos(ft(n,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){let t=this.x-e.x,n=this.y-e.y;return t*t+n*n}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this}equals(e){return e.x===this.x&&e.y===this.y}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this}rotateAround(e,t){let n=Math.cos(t),s=Math.sin(t),r=this.x-e.x,a=this.y-e.y;return this.x=r*n-a*s+e.x,this.y=r*s+a*n+e.y,this}random(){return this.x=Math.random(),this.y=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y}},On=class{constructor(e=0,t=0,n=0,s=1){this.isQuaternion=!0,this._x=e,this._y=t,this._z=n,this._w=s}static slerpFlat(e,t,n,s,r,a,o){let l=n[s+0],c=n[s+1],h=n[s+2],f=n[s+3],d=r[a+0],u=r[a+1],p=r[a+2],_=r[a+3];if(f!==_||l!==d||c!==u||h!==p){let m=l*d+c*u+h*p+f*_;m<0&&(d=-d,u=-u,p=-p,_=-_,m=-m);let g=1-o;if(m<.9995){let b=Math.acos(m),w=Math.sin(b);g=Math.sin(g*b)/w,o=Math.sin(o*b)/w,l=l*g+d*o,c=c*g+u*o,h=h*g+p*o,f=f*g+_*o}else{l=l*g+d*o,c=c*g+u*o,h=h*g+p*o,f=f*g+_*o;let b=1/Math.sqrt(l*l+c*c+h*h+f*f);l*=b,c*=b,h*=b,f*=b}}e[t]=l,e[t+1]=c,e[t+2]=h,e[t+3]=f}static multiplyQuaternionsFlat(e,t,n,s,r,a){let o=n[s],l=n[s+1],c=n[s+2],h=n[s+3],f=r[a],d=r[a+1],u=r[a+2],p=r[a+3];return e[t]=o*p+h*f+l*u-c*d,e[t+1]=l*p+h*d+c*f-o*u,e[t+2]=c*p+h*u+o*d-l*f,e[t+3]=h*p-o*f-l*d-c*u,e}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get w(){return this._w}set w(e){this._w=e,this._onChangeCallback()}set(e,t,n,s){return this._x=e,this._y=t,this._z=n,this._w=s,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._w)}copy(e){return this._x=e.x,this._y=e.y,this._z=e.z,this._w=e.w,this._onChangeCallback(),this}setFromEuler(e,t=!0){let n=e._x,s=e._y,r=e._z,a=e._order,o=Math.cos,l=Math.sin,c=o(n/2),h=o(s/2),f=o(r/2),d=l(n/2),u=l(s/2),p=l(r/2);switch(a){case"XYZ":this._x=d*h*f+c*u*p,this._y=c*u*f-d*h*p,this._z=c*h*p+d*u*f,this._w=c*h*f-d*u*p;break;case"YXZ":this._x=d*h*f+c*u*p,this._y=c*u*f-d*h*p,this._z=c*h*p-d*u*f,this._w=c*h*f+d*u*p;break;case"ZXY":this._x=d*h*f-c*u*p,this._y=c*u*f+d*h*p,this._z=c*h*p+d*u*f,this._w=c*h*f-d*u*p;break;case"ZYX":this._x=d*h*f-c*u*p,this._y=c*u*f+d*h*p,this._z=c*h*p-d*u*f,this._w=c*h*f+d*u*p;break;case"YZX":this._x=d*h*f+c*u*p,this._y=c*u*f+d*h*p,this._z=c*h*p-d*u*f,this._w=c*h*f-d*u*p;break;case"XZY":this._x=d*h*f-c*u*p,this._y=c*u*f-d*h*p,this._z=c*h*p+d*u*f,this._w=c*h*f+d*u*p;break;default:Je("Quaternion: .setFromEuler() encountered an unknown order: "+a)}return t===!0&&this._onChangeCallback(),this}setFromAxisAngle(e,t){let n=t/2,s=Math.sin(n);return this._x=e.x*s,this._y=e.y*s,this._z=e.z*s,this._w=Math.cos(n),this._onChangeCallback(),this}setFromRotationMatrix(e){let t=e.elements,n=t[0],s=t[4],r=t[8],a=t[1],o=t[5],l=t[9],c=t[2],h=t[6],f=t[10],d=n+o+f;if(d>0){let u=.5/Math.sqrt(d+1);this._w=.25/u,this._x=(h-l)*u,this._y=(r-c)*u,this._z=(a-s)*u}else if(n>o&&n>f){let u=2*Math.sqrt(1+n-o-f);this._w=(h-l)/u,this._x=.25*u,this._y=(s+a)/u,this._z=(r+c)/u}else if(o>f){let u=2*Math.sqrt(1+o-n-f);this._w=(r-c)/u,this._x=(s+a)/u,this._y=.25*u,this._z=(l+h)/u}else{let u=2*Math.sqrt(1+f-n-o);this._w=(a-s)/u,this._x=(r+c)/u,this._y=(l+h)/u,this._z=.25*u}return this._onChangeCallback(),this}setFromUnitVectors(e,t){let n=e.dot(t)+1;return n<1e-8?(n=0,Math.abs(e.x)>Math.abs(e.z)?(this._x=-e.y,this._y=e.x,this._z=0,this._w=n):(this._x=0,this._y=-e.z,this._z=e.y,this._w=n)):(this._x=e.y*t.z-e.z*t.y,this._y=e.z*t.x-e.x*t.z,this._z=e.x*t.y-e.y*t.x,this._w=n),this.normalize()}angleTo(e){return 2*Math.acos(Math.abs(ft(this.dot(e),-1,1)))}rotateTowards(e,t){let n=this.angleTo(e);if(n===0)return this;let s=Math.min(1,t/n);return this.slerp(e,s),this}identity(){return this.set(0,0,0,1)}invert(){return this.conjugate()}conjugate(){return this._x*=-1,this._y*=-1,this._z*=-1,this._onChangeCallback(),this}dot(e){return this._x*e._x+this._y*e._y+this._z*e._z+this._w*e._w}lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}length(){return Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}normalize(){let e=this.length();return e===0?(this._x=0,this._y=0,this._z=0,this._w=1):(e=1/e,this._x=this._x*e,this._y=this._y*e,this._z=this._z*e,this._w=this._w*e),this._onChangeCallback(),this}multiply(e){return this.multiplyQuaternions(this,e)}premultiply(e){return this.multiplyQuaternions(e,this)}multiplyQuaternions(e,t){let n=e._x,s=e._y,r=e._z,a=e._w,o=t._x,l=t._y,c=t._z,h=t._w;return this._x=n*h+a*o+s*c-r*l,this._y=s*h+a*l+r*o-n*c,this._z=r*h+a*c+n*l-s*o,this._w=a*h-n*o-s*l-r*c,this._onChangeCallback(),this}slerp(e,t){let n=e._x,s=e._y,r=e._z,a=e._w,o=this.dot(e);o<0&&(n=-n,s=-s,r=-r,a=-a,o=-o);let l=1-t;if(o<.9995){let c=Math.acos(o),h=Math.sin(c);l=Math.sin(l*c)/h,t=Math.sin(t*c)/h,this._x=this._x*l+n*t,this._y=this._y*l+s*t,this._z=this._z*l+r*t,this._w=this._w*l+a*t,this._onChangeCallback()}else this._x=this._x*l+n*t,this._y=this._y*l+s*t,this._z=this._z*l+r*t,this._w=this._w*l+a*t,this.normalize();return this}slerpQuaternions(e,t,n){return this.copy(e).slerp(t,n)}random(){let e=2*Math.PI*Math.random(),t=2*Math.PI*Math.random(),n=Math.random(),s=Math.sqrt(1-n),r=Math.sqrt(n);return this.set(s*Math.sin(e),s*Math.cos(e),r*Math.sin(t),r*Math.cos(t))}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._w===this._w}fromArray(e,t=0){return this._x=e[t],this._y=e[t+1],this._z=e[t+2],this._w=e[t+3],this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._w,e}fromBufferAttribute(e,t){return this._x=e.getX(t),this._y=e.getY(t),this._z=e.getZ(t),this._w=e.getW(t),this._onChangeCallback(),this}toJSON(){return this.toArray()}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._w}},O=class{static{this.prototype.isVector3=!0}constructor(e=0,t=0,n=0){this.x=e,this.y=t,this.z=n}set(e,t,n){return n===void 0&&(n=this.z),this.x=e,this.y=t,this.z=n,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;default:throw new Error("THREE.Vector3: index is out of range: "+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;default:throw new Error("THREE.Vector3: index is out of range: "+e)}}clone(){return new this.constructor(this.x,this.y,this.z)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this}multiplyVectors(e,t){return this.x=e.x*t.x,this.y=e.y*t.y,this.z=e.z*t.z,this}applyEuler(e){return this.applyQuaternion(bh.setFromEuler(e))}applyAxisAngle(e,t){return this.applyQuaternion(bh.setFromAxisAngle(e,t))}applyMatrix3(e){let t=this.x,n=this.y,s=this.z,r=e.elements;return this.x=r[0]*t+r[3]*n+r[6]*s,this.y=r[1]*t+r[4]*n+r[7]*s,this.z=r[2]*t+r[5]*n+r[8]*s,this}applyNormalMatrix(e){return this.applyMatrix3(e).normalize()}applyMatrix4(e){let t=this.x,n=this.y,s=this.z,r=e.elements,a=1/(r[3]*t+r[7]*n+r[11]*s+r[15]);return this.x=(r[0]*t+r[4]*n+r[8]*s+r[12])*a,this.y=(r[1]*t+r[5]*n+r[9]*s+r[13])*a,this.z=(r[2]*t+r[6]*n+r[10]*s+r[14])*a,this}applyQuaternion(e){let t=this.x,n=this.y,s=this.z,r=e.x,a=e.y,o=e.z,l=e.w,c=2*(a*s-o*n),h=2*(o*t-r*s),f=2*(r*n-a*t);return this.x=t+l*c+a*f-o*h,this.y=n+l*h+o*c-r*f,this.z=s+l*f+r*h-a*c,this}project(e){return this.applyMatrix4(e.matrixWorldInverse).applyMatrix4(e.projectionMatrix)}unproject(e){return this.applyMatrix4(e.projectionMatrixInverse).applyMatrix4(e.matrixWorld)}transformDirection(e){let t=this.x,n=this.y,s=this.z,r=e.elements;return this.x=r[0]*t+r[4]*n+r[8]*s,this.y=r[1]*t+r[5]*n+r[9]*s,this.z=r[2]*t+r[6]*n+r[10]*s,this.normalize()}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this}divideScalar(e){return this.multiplyScalar(1/e)}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this}clamp(e,t){return this.x=ft(this.x,e.x,t.x),this.y=ft(this.y,e.y,t.y),this.z=ft(this.z,e.z,t.z),this}clampScalar(e,t){return this.x=ft(this.x,e,t),this.y=ft(this.y,e,t),this.z=ft(this.z,e,t),this}clampLength(e,t){let n=this.length();return this.divideScalar(n||1).multiplyScalar(ft(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this.z=e.z+(t.z-e.z)*n,this}cross(e){return this.crossVectors(this,e)}crossVectors(e,t){let n=e.x,s=e.y,r=e.z,a=t.x,o=t.y,l=t.z;return this.x=s*l-r*o,this.y=r*a-n*l,this.z=n*o-s*a,this}projectOnVector(e){let t=e.lengthSq();if(t===0)return this.set(0,0,0);let n=e.dot(this)/t;return this.copy(e).multiplyScalar(n)}projectOnPlane(e){return xl.copy(this).projectOnVector(e),this.sub(xl)}reflect(e){return this.sub(xl.copy(e).multiplyScalar(2*this.dot(e)))}angleTo(e){let t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;let n=this.dot(e)/t;return Math.acos(ft(n,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){let t=this.x-e.x,n=this.y-e.y,s=this.z-e.z;return t*t+n*n+s*s}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)+Math.abs(this.z-e.z)}setFromSpherical(e){return this.setFromSphericalCoords(e.radius,e.phi,e.theta)}setFromSphericalCoords(e,t,n){let s=Math.sin(t)*e;return this.x=s*Math.sin(n),this.y=Math.cos(t)*e,this.z=s*Math.cos(n),this}setFromCylindrical(e){return this.setFromCylindricalCoords(e.radius,e.theta,e.y)}setFromCylindricalCoords(e,t,n){return this.x=e*Math.sin(t),this.y=n,this.z=e*Math.cos(t),this}setFromMatrixPosition(e){let t=e.elements;return this.x=t[12],this.y=t[13],this.z=t[14],this}setFromMatrixScale(e){let t=this.setFromMatrixColumn(e,0).length(),n=this.setFromMatrixColumn(e,1).length(),s=this.setFromMatrixColumn(e,2).length();return this.x=t,this.y=n,this.z=s,this}setFromMatrixColumn(e,t){return this.fromArray(e.elements,t*4)}setFromMatrix3Column(e,t){return this.fromArray(e.elements,t*3)}setFromEuler(e){return this.x=e._x,this.y=e._y,this.z=e._z,this}setFromColor(e){return this.x=e.r,this.y=e.g,this.z=e.b,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this.z=e.getZ(t),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this}randomDirection(){let e=Math.random()*Math.PI*2,t=Math.random()*2-1,n=Math.sqrt(1-t*t);return this.x=n*Math.cos(e),this.y=t,this.z=n*Math.sin(e),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z}},xl=new O,bh=new On,it=class{static{this.prototype.isMatrix3=!0}constructor(e,t,n,s,r,a,o,l,c){this.elements=[1,0,0,0,1,0,0,0,1],e!==void 0&&this.set(e,t,n,s,r,a,o,l,c)}set(e,t,n,s,r,a,o,l,c){let h=this.elements;return h[0]=e,h[1]=s,h[2]=o,h[3]=t,h[4]=r,h[5]=l,h[6]=n,h[7]=a,h[8]=c,this}identity(){return this.set(1,0,0,0,1,0,0,0,1),this}copy(e){let t=this.elements,n=e.elements;return t[0]=n[0],t[1]=n[1],t[2]=n[2],t[3]=n[3],t[4]=n[4],t[5]=n[5],t[6]=n[6],t[7]=n[7],t[8]=n[8],this}extractBasis(e,t,n){return e.setFromMatrix3Column(this,0),t.setFromMatrix3Column(this,1),n.setFromMatrix3Column(this,2),this}setFromMatrix4(e){let t=e.elements;return this.set(t[0],t[4],t[8],t[1],t[5],t[9],t[2],t[6],t[10]),this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){let n=e.elements,s=t.elements,r=this.elements,a=n[0],o=n[3],l=n[6],c=n[1],h=n[4],f=n[7],d=n[2],u=n[5],p=n[8],_=s[0],m=s[3],g=s[6],b=s[1],w=s[4],S=s[7],E=s[2],T=s[5],x=s[8];return r[0]=a*_+o*b+l*E,r[3]=a*m+o*w+l*T,r[6]=a*g+o*S+l*x,r[1]=c*_+h*b+f*E,r[4]=c*m+h*w+f*T,r[7]=c*g+h*S+f*x,r[2]=d*_+u*b+p*E,r[5]=d*m+u*w+p*T,r[8]=d*g+u*S+p*x,this}multiplyScalar(e){let t=this.elements;return t[0]*=e,t[3]*=e,t[6]*=e,t[1]*=e,t[4]*=e,t[7]*=e,t[2]*=e,t[5]*=e,t[8]*=e,this}determinant(){let e=this.elements,t=e[0],n=e[1],s=e[2],r=e[3],a=e[4],o=e[5],l=e[6],c=e[7],h=e[8];return t*a*h-t*o*c-n*r*h+n*o*l+s*r*c-s*a*l}invert(){let e=this.elements,t=e[0],n=e[1],s=e[2],r=e[3],a=e[4],o=e[5],l=e[6],c=e[7],h=e[8],f=h*a-o*c,d=o*l-h*r,u=c*r-a*l,p=t*f+n*d+s*u;if(p===0)return this.set(0,0,0,0,0,0,0,0,0);let _=1/p;return e[0]=f*_,e[1]=(s*c-h*n)*_,e[2]=(o*n-s*a)*_,e[3]=d*_,e[4]=(h*t-s*l)*_,e[5]=(s*r-o*t)*_,e[6]=u*_,e[7]=(n*l-c*t)*_,e[8]=(a*t-n*r)*_,this}transpose(){let e,t=this.elements;return e=t[1],t[1]=t[3],t[3]=e,e=t[2],t[2]=t[6],t[6]=e,e=t[5],t[5]=t[7],t[7]=e,this}getNormalMatrix(e){return this.setFromMatrix4(e).invert().transpose()}transposeIntoArray(e){let t=this.elements;return e[0]=t[0],e[1]=t[3],e[2]=t[6],e[3]=t[1],e[4]=t[4],e[5]=t[7],e[6]=t[2],e[7]=t[5],e[8]=t[8],this}setUvTransform(e,t,n,s,r,a,o){let l=Math.cos(r),c=Math.sin(r);return this.set(n*l,n*c,-n*(l*a+c*o)+a+e,-s*c,s*l,-s*(-c*a+l*o)+o+t,0,0,1),this}scale(e,t){return Bs("Matrix3: .scale() is deprecated. Use .makeScale() instead."),this.premultiply(vl.makeScale(e,t)),this}rotate(e){return Bs("Matrix3: .rotate() is deprecated. Use .makeRotation() instead."),this.premultiply(vl.makeRotation(-e)),this}translate(e,t){return Bs("Matrix3: .translate() is deprecated. Use .makeTranslation() instead."),this.premultiply(vl.makeTranslation(e,t)),this}makeTranslation(e,t){return e.isVector2?this.set(1,0,e.x,0,1,e.y,0,0,1):this.set(1,0,e,0,1,t,0,0,1),this}makeRotation(e){let t=Math.cos(e),n=Math.sin(e);return this.set(t,-n,0,n,t,0,0,0,1),this}makeScale(e,t){return this.set(e,0,0,0,t,0,0,0,1),this}equals(e){let t=this.elements,n=e.elements;for(let s=0;s<9;s++)if(t[s]!==n[s])return!1;return!0}fromArray(e,t=0){for(let n=0;n<9;n++)this.elements[n]=e[n+t];return this}toArray(e=[],t=0){let n=this.elements;return e[t]=n[0],e[t+1]=n[1],e[t+2]=n[2],e[t+3]=n[3],e[t+4]=n[4],e[t+5]=n[5],e[t+6]=n[6],e[t+7]=n[7],e[t+8]=n[8],e}clone(){return new this.constructor().fromArray(this.elements)}},vl=new it,Sh=new it().set(.4123908,.3575843,.1804808,.212639,.7151687,.0721923,.0193308,.1191948,.9505322),wh=new it().set(3.2409699,-1.5373832,-.4986108,-.9692436,1.8759675,.0415551,.0556301,-.203977,1.0569715);function Zf(){let i={enabled:!0,workingColorSpace:Hs,spaces:{},convert:function(s,r,a){return this.enabled===!1||r===a||!r||!a||(this.spaces[r].transfer===bt&&(s.r=Qn(s.r),s.g=Qn(s.g),s.b=Qn(s.b)),this.spaces[r].primaries!==this.spaces[a].primaries&&(s.applyMatrix3(this.spaces[r].toXYZ),s.applyMatrix3(this.spaces[a].fromXYZ)),this.spaces[a].transfer===bt&&(s.r=rs(s.r),s.g=rs(s.g),s.b=rs(s.b))),s},workingToColorSpace:function(s,r){return this.convert(s,this.workingColorSpace,r)},colorSpaceToWorking:function(s,r){return this.convert(s,r,this.workingColorSpace)},getPrimaries:function(s){return this.spaces[s].primaries},getTransfer:function(s){return s===si?Ws:this.spaces[s].transfer},getToneMappingMode:function(s){return this.spaces[s].outputColorSpaceConfig.toneMappingMode||"standard"},getLuminanceCoefficients:function(s,r=this.workingColorSpace){return s.fromArray(this.spaces[r].luminanceCoefficients)},define:function(s){Object.assign(this.spaces,s)},_getMatrix:function(s,r,a){return s.copy(this.spaces[a].fromXYZ).multiply(this.spaces[r].toXYZ)},_getDrawingBufferColorSpace:function(s){return this.spaces[s].outputColorSpaceConfig.drawingBufferColorSpace},_getUnpackColorSpace:function(s=this.workingColorSpace){return this.spaces[s].workingColorSpaceConfig.unpackColorSpace}},e=[.64,.33,.3,.6,.15,.06],t=[.2126,.7152,.0722],n=[.3127,.329];return i.define({[Hs]:{primaries:e,whitePoint:n,transfer:Ws,toXYZ:Sh,fromXYZ:wh,luminanceCoefficients:t,workingColorSpaceConfig:{unpackColorSpace:sn},outputColorSpaceConfig:{drawingBufferColorSpace:sn}},[sn]:{primaries:e,whitePoint:n,transfer:bt,toXYZ:Sh,fromXYZ:wh,luminanceCoefficients:t,outputColorSpaceConfig:{drawingBufferColorSpace:sn}}}),i}var gt=Zf();function Qn(i){return i<.04045?i*.0773993808:Math.pow(i*.9478672986+.0521327014,2.4)}function rs(i){return i<.0031308?i*12.92:1.055*Math.pow(i,.41666)-.055}var qi,Na=class{static getDataURL(e,t="image/png"){if(/^data:/i.test(e.src)||typeof HTMLCanvasElement>"u")return e.src;let n;if(e instanceof HTMLCanvasElement)n=e;else{qi===void 0&&(qi=Xs("canvas")),qi.width=e.width,qi.height=e.height;let s=qi.getContext("2d");e instanceof ImageData?s.putImageData(e,0,0):s.drawImage(e,0,0,e.width,e.height),n=qi}return n.toDataURL(t)}static sRGBToLinear(e){if(typeof HTMLImageElement<"u"&&e instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&e instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&e instanceof ImageBitmap){let t=Xs("canvas");t.width=e.width,t.height=e.height;let n=t.getContext("2d");n.drawImage(e,0,0,e.width,e.height);let s=n.getImageData(0,0,e.width,e.height),r=s.data;for(let a=0;a<r.length;a++)r[a]=Qn(r[a]/255)*255;return n.putImageData(s,0,0),t}else if(e.data){let t=e.data.slice(0);for(let n=0;n<t.length;n++)t instanceof Uint8Array||t instanceof Uint8ClampedArray?t[n]=Math.floor(Qn(t[n]/255)*255):t[n]=Qn(t[n]);return{data:t,width:e.width,height:e.height}}else return Je("ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied."),e}},Jf=0,cs=class{constructor(e=null){this.isTextureSource=!0,Object.defineProperty(this,"id",{value:Jf++}),this.uuid=ws(),this.data=e,this.dataReady=!0,this.version=0}getSize(e){let t=this.data;return typeof HTMLVideoElement<"u"&&t instanceof HTMLVideoElement?e.set(t.videoWidth,t.videoHeight,0):typeof VideoFrame<"u"&&t instanceof VideoFrame?e.set(t.displayWidth,t.displayHeight,0):t!==null?e.set(t.width||0,t.height||0,t.depth||0):e.set(0,0,0),e}set needsUpdate(e){e===!0&&this.version++}toJSON(e){let t=e===void 0||typeof e=="string";if(!t&&e.images[this.uuid]!==void 0)return e.images[this.uuid];let n={uuid:this.uuid,url:""},s=this.data;if(s!==null){let r;if(Array.isArray(s)){r=[];for(let a=0,o=s.length;a<o;a++)s[a].isDataTexture?r.push(_l(s[a].image)):r.push(_l(s[a]))}else r=_l(s);n.url=r}return t||(e.images[this.uuid]=n),n}};function _l(i){return typeof HTMLImageElement<"u"&&i instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&i instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&i instanceof ImageBitmap?Na.getDataURL(i):i.data?{data:Array.from(i.data),width:i.width,height:i.height,type:i.data.constructor.name}:(Je("Texture: Unable to serialize Texture."),{})}var $f=0,yl=new O,un=class i extends Fn{constructor(e=i.DEFAULT_IMAGE,t=i.DEFAULT_MAPPING,n=Un,s=Un,r=an,a=ni,o=kn,l=fn,c=i.DEFAULT_ANISOTROPY,h=si){super(),this.isTexture=!0,Object.defineProperty(this,"id",{value:$f++}),this.uuid=ws(),this.name="",this.source=new cs(e),this.mipmaps=[],this.mapping=t,this.channel=0,this.wrapS=n,this.wrapT=s,this.magFilter=r,this.minFilter=a,this.anisotropy=c,this.format=o,this.internalFormat=null,this.type=l,this.offset=new Ie(0,0),this.repeat=new Ie(1,1),this.center=new Ie(0,0),this.rotation=0,this.matrixAutoUpdate=!0,this.matrix=new it,this.generateMipmaps=!0,this.mipmapsAutoUpdate=!0,this.premultiplyAlpha=!1,this.flipY=!0,this.unpackAlignment=4,this.colorSpace=h,this.userData={},this.updateRanges=[],this.version=0,this.onUpdate=null,this.renderTarget=null,this.isRenderTargetTexture=!1,this.isArrayTexture=!!(e&&e.depth&&e.depth>1),this.pmremVersion=0,this.isPMREMTexture=!1,this.normalized=!1}get width(){return this.source.getSize(yl).x}get height(){return this.source.getSize(yl).y}get depth(){return this.source.getSize(yl).z}get image(){return this.source.data}set image(e){this.source.data=e}updateMatrix(){this.matrix.setUvTransform(this.offset.x,this.offset.y,this.repeat.x,this.repeat.y,this.rotation,this.center.x,this.center.y)}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}clone(){return new this.constructor().copy(this)}copy(e){return this.name=e.name,this.source=e.source,this.mipmaps=e.mipmaps.slice(0),this.mapping=e.mapping,this.channel=e.channel,this.wrapS=e.wrapS,this.wrapT=e.wrapT,this.magFilter=e.magFilter,this.minFilter=e.minFilter,this.anisotropy=e.anisotropy,this.format=e.format,this.internalFormat=e.internalFormat,this.type=e.type,this.normalized=e.normalized,this.offset.copy(e.offset),this.repeat.copy(e.repeat),this.center.copy(e.center),this.rotation=e.rotation,this.matrixAutoUpdate=e.matrixAutoUpdate,this.matrix.copy(e.matrix),this.generateMipmaps=e.generateMipmaps,this.mipmapsAutoUpdate=e.mipmapsAutoUpdate,this.premultiplyAlpha=e.premultiplyAlpha,this.flipY=e.flipY,this.unpackAlignment=e.unpackAlignment,this.colorSpace=e.colorSpace,this.renderTarget=e.renderTarget,this.isRenderTargetTexture=e.isRenderTargetTexture,this.isPMREMTexture=e.isPMREMTexture,this.isArrayTexture=e.isArrayTexture,this.userData=JSON.parse(JSON.stringify(e.userData)),this.needsUpdate=!0,this}setValues(e){for(let t in e){let n=e[t];if(n===void 0){Je(`Texture.setValues(): parameter '${t}' has value of undefined.`);continue}let s=this[t];if(s===void 0){Je(`Texture.setValues(): property '${t}' does not exist.`);continue}s&&n&&s.isVector2&&n.isVector2||s&&n&&s.isVector3&&n.isVector3||s&&n&&s.isMatrix3&&n.isMatrix3?s.copy(n):this[t]=n}}toJSON(e){let t=e===void 0||typeof e=="string";if(!t&&e.textures[this.uuid]!==void 0)return e.textures[this.uuid];let n={metadata:{version:4.7,type:"Texture",generator:"Texture.toJSON"},uuid:this.uuid,name:this.name,image:this.source.toJSON(e).uuid,mapping:this.mapping,channel:this.channel,repeat:[this.repeat.x,this.repeat.y],offset:[this.offset.x,this.offset.y],center:[this.center.x,this.center.y],rotation:this.rotation,wrap:[this.wrapS,this.wrapT],format:this.format,internalFormat:this.internalFormat,type:this.type,normalized:this.normalized,colorSpace:this.colorSpace,minFilter:this.minFilter,magFilter:this.magFilter,anisotropy:this.anisotropy,flipY:this.flipY,generateMipmaps:this.generateMipmaps,mipmapsAutoUpdate:this.mipmapsAutoUpdate,premultiplyAlpha:this.premultiplyAlpha,unpackAlignment:this.unpackAlignment};return Object.keys(this.userData).length>0&&(n.userData=this.userData),t||(e.textures[this.uuid]=n),n}dispose(){this.dispatchEvent({type:"dispose"})}transformUv(e){if(this.mapping!==dc)return e;if(e.applyMatrix3(this.matrix),e.x<0||e.x>1)switch(this.wrapS){case Ca:e.x=e.x-Math.floor(e.x);break;case Un:e.x=e.x<0?0:1;break;case Ra:Math.abs(Math.floor(e.x)%2)===1?e.x=Math.ceil(e.x)-e.x:e.x=e.x-Math.floor(e.x);break}if(e.y<0||e.y>1)switch(this.wrapT){case Ca:e.y=e.y-Math.floor(e.y);break;case Un:e.y=e.y<0?0:1;break;case Ra:Math.abs(Math.floor(e.y)%2)===1?e.y=Math.ceil(e.y)-e.y:e.y=e.y-Math.floor(e.y);break}return this.flipY&&(e.y=1-e.y),e}set needsUpdate(e){e===!0&&(this.version++,this.source.needsUpdate=!0)}set needsPMREMUpdate(e){e===!0&&this.pmremVersion++}};un.DEFAULT_IMAGE=null;un.DEFAULT_MAPPING=dc;un.DEFAULT_ANISOTROPY=1;var Lt=class{static{this.prototype.isVector4=!0}constructor(e=0,t=0,n=0,s=1){this.x=e,this.y=t,this.z=n,this.w=s}get width(){return this.z}set width(e){this.z=e}get height(){return this.w}set height(e){this.w=e}set(e,t,n,s){return this.x=e,this.y=t,this.z=n,this.w=s,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this.w=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setW(e){return this.w=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;case 3:this.w=t;break;default:throw new Error("THREE.Vector4: index is out of range: "+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;case 3:return this.w;default:throw new Error("THREE.Vector4: index is out of range: "+e)}}clone(){return new this.constructor(this.x,this.y,this.z,this.w)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this.w=e.w!==void 0?e.w:1,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this.w+=e.w,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this.w+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this.w=e.w+t.w,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this.w+=e.w*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this.w-=e.w,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this.w-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this.w=e.w-t.w,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this.w*=e.w,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this.w*=e,this}applyMatrix4(e){let t=this.x,n=this.y,s=this.z,r=this.w,a=e.elements;return this.x=a[0]*t+a[4]*n+a[8]*s+a[12]*r,this.y=a[1]*t+a[5]*n+a[9]*s+a[13]*r,this.z=a[2]*t+a[6]*n+a[10]*s+a[14]*r,this.w=a[3]*t+a[7]*n+a[11]*s+a[15]*r,this}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this.w/=e.w,this}divideScalar(e){return this.multiplyScalar(1/e)}setAxisAngleFromQuaternion(e){this.w=2*Math.acos(e.w);let t=Math.sqrt(1-e.w*e.w);return t<1e-4?(this.x=1,this.y=0,this.z=0):(this.x=e.x/t,this.y=e.y/t,this.z=e.z/t),this}setAxisAngleFromRotationMatrix(e){let t,n,s,r,l=e.elements,c=l[0],h=l[4],f=l[8],d=l[1],u=l[5],p=l[9],_=l[2],m=l[6],g=l[10];if(Math.abs(h-d)<.01&&Math.abs(f-_)<.01&&Math.abs(p-m)<.01){if(Math.abs(h+d)<.1&&Math.abs(f+_)<.1&&Math.abs(p+m)<.1&&Math.abs(c+u+g-3)<.1)return this.set(1,0,0,0),this;t=Math.PI;let w=(c+1)/2,S=(u+1)/2,E=(g+1)/2,T=(h+d)/4,x=(f+_)/4,v=(p+m)/4;return w>S&&w>E?w<.01?(n=0,s=.707106781,r=.707106781):(n=Math.sqrt(w),s=T/n,r=x/n):S>E?S<.01?(n=.707106781,s=0,r=.707106781):(s=Math.sqrt(S),n=T/s,r=v/s):E<.01?(n=.707106781,s=.707106781,r=0):(r=Math.sqrt(E),n=x/r,s=v/r),this.set(n,s,r,t),this}let b=Math.sqrt((m-p)*(m-p)+(f-_)*(f-_)+(d-h)*(d-h));return Math.abs(b)<.001&&(b=1),this.x=(m-p)/b,this.y=(f-_)/b,this.z=(d-h)/b,this.w=Math.acos((c+u+g-1)/2),this}setFromMatrixPosition(e){let t=e.elements;return this.x=t[12],this.y=t[13],this.z=t[14],this.w=t[15],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this.w=Math.min(this.w,e.w),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this.w=Math.max(this.w,e.w),this}clamp(e,t){return this.x=ft(this.x,e.x,t.x),this.y=ft(this.y,e.y,t.y),this.z=ft(this.z,e.z,t.z),this.w=ft(this.w,e.w,t.w),this}clampScalar(e,t){return this.x=ft(this.x,e,t),this.y=ft(this.y,e,t),this.z=ft(this.z,e,t),this.w=ft(this.w,e,t),this}clampLength(e,t){let n=this.length();return this.divideScalar(n||1).multiplyScalar(ft(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this.w=Math.floor(this.w),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this.w=Math.ceil(this.w),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this.w=Math.round(this.w),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this.w=Math.trunc(this.w),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this.w=-this.w,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z+this.w*e.w}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)+Math.abs(this.w)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this.w+=(e.w-this.w)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this.z=e.z+(t.z-e.z)*n,this.w=e.w+(t.w-e.w)*n,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z&&e.w===this.w}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this.w=e[t+3],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e[t+3]=this.w,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this.z=e.getZ(t),this.w=e.getW(t),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this.w=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z,yield this.w}},La=class extends Fn{constructor(e=1,t=1,n={}){super(),n=Object.assign({generateMipmaps:!1,internalFormat:null,minFilter:an,depthBuffer:!0,stencilBuffer:!1,resolveColorBuffer:!0,resolveDepthBuffer:!0,resolveStencilBuffer:!0,storeMultisampledColorBuffer:!0,storeMultisampledDepthBuffer:!0,storeMultisampledStencilBuffer:!0,depthTexture:null,samples:0,count:1,depth:1,multiview:!1,useArrayDepthTexture:!1},n),this.isRenderTarget=!0,this.width=e,this.height=t,this.depth=n.depth,this.scissor=new Lt(0,0,e,t),this.scissorTest=!1,this.viewport=new Lt(0,0,e,t),this.textures=[];let s=n.count;for(let r=0;r<s;r++)this.textures[r]=new un({width:e,height:t,depth:n.depth}),this.textures[r].isRenderTargetTexture=!0,this.textures[r].renderTarget=this;this._setTextureOptions(n),this.depthBuffer=n.depthBuffer,this.stencilBuffer=n.stencilBuffer,this.resolveColorBuffer=n.resolveColorBuffer,this.resolveDepthBuffer=n.resolveDepthBuffer,this.resolveStencilBuffer=n.resolveStencilBuffer,this.storeMultisampledColorBuffer=n.storeMultisampledColorBuffer,this.storeMultisampledDepthBuffer=n.storeMultisampledDepthBuffer,this.storeMultisampledStencilBuffer=n.storeMultisampledStencilBuffer,this._depthTexture=null,this.depthTexture=n.depthTexture,this.samples=n.samples,this.multiview=n.multiview,this.useArrayDepthTexture=n.useArrayDepthTexture}_setTextureOptions(e={}){let t={minFilter:an,generateMipmaps:!1,flipY:!1,internalFormat:null};e.mapping!==void 0&&(t.mapping=e.mapping),e.wrapS!==void 0&&(t.wrapS=e.wrapS),e.wrapT!==void 0&&(t.wrapT=e.wrapT),e.wrapR!==void 0&&(t.wrapR=e.wrapR),e.magFilter!==void 0&&(t.magFilter=e.magFilter),e.minFilter!==void 0&&(t.minFilter=e.minFilter),e.format!==void 0&&(t.format=e.format),e.type!==void 0&&(t.type=e.type),e.anisotropy!==void 0&&(t.anisotropy=e.anisotropy),e.colorSpace!==void 0&&(t.colorSpace=e.colorSpace),e.flipY!==void 0&&(t.flipY=e.flipY),e.generateMipmaps!==void 0&&(t.generateMipmaps=e.generateMipmaps),e.mipmapsAutoUpdate!==void 0&&(t.mipmapsAutoUpdate=e.mipmapsAutoUpdate),e.internalFormat!==void 0&&(t.internalFormat=e.internalFormat);for(let n=0;n<this.textures.length;n++)this.textures[n].setValues(t)}get texture(){return this.textures[0]}set texture(e){this.textures[0]=e}set depthTexture(e){this._depthTexture!==null&&this._depthTexture.renderTarget===this&&(this._depthTexture.renderTarget=null),e!==null&&e.renderTarget===null&&(e.renderTarget=this),this._depthTexture=e}get depthTexture(){return this._depthTexture}setSize(e,t,n=1){if(this.width!==e||this.height!==t||this.depth!==n){this.width=e,this.height=t,this.depth=n;for(let s=0,r=this.textures.length;s<r;s++)this.textures[s].image.width=e,this.textures[s].image.height=t,this.textures[s].image.depth=n,this.textures[s].isData3DTexture!==!0&&(this.textures[s].isArrayTexture=this.textures[s].image.depth>1);this.dispose()}this.viewport.set(0,0,e,t),this.scissor.set(0,0,e,t)}clone(){return new this.constructor().copy(this)}copy(e){this.width=e.width,this.height=e.height,this.depth=e.depth,this.scissor.copy(e.scissor),this.scissorTest=e.scissorTest,this.viewport.copy(e.viewport),this.textures.length=0;for(let t=0,n=e.textures.length;t<n;t++){this.textures[t]=e.textures[t].clone(),this.textures[t].isRenderTargetTexture=!0,this.textures[t].renderTarget=this;let s=Object.assign({},e.textures[t].image);this.textures[t].source=new cs(s)}if(this.depthBuffer=e.depthBuffer,this.stencilBuffer=e.stencilBuffer,this.resolveColorBuffer=e.resolveColorBuffer,this.resolveDepthBuffer=e.resolveDepthBuffer,this.resolveStencilBuffer=e.resolveStencilBuffer,this.storeMultisampledColorBuffer=e.storeMultisampledColorBuffer,this.storeMultisampledDepthBuffer=e.storeMultisampledDepthBuffer,this.storeMultisampledStencilBuffer=e.storeMultisampledStencilBuffer,e.depthTexture!==null)if(e.depthTexture.renderTarget===e){let t=e.depthTexture.clone();t.renderTarget=null,this.depthTexture=t}else this.depthTexture=e.depthTexture;else this.depthTexture=null;return this.samples=e.samples,this.multiview=e.multiview,this.useArrayDepthTexture=e.useArrayDepthTexture,this}dispose(){this.dispatchEvent({type:"dispose"})}},gn=class extends La{constructor(e=1,t=1,n={}){super(e,t,n),this.isWebGLRenderTarget=!0}},qs=class extends un{constructor(e=null,t=1,n=1,s=1){super(null),this.isDataArrayTexture=!0,this.image={data:e,width:t,height:n,depth:s},this.magFilter=qt,this.minFilter=qt,this.wrapR=Un,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1,this.layerUpdates=new Set}copy(e){return super.copy(e),this.wrapR=e.wrapR,this}addLayerUpdate(e){this.layerUpdates.add(e)}clearLayerUpdates(){this.layerUpdates.clear()}};var ka=class extends un{constructor(e=null,t=1,n=1,s=1){super(null),this.isData3DTexture=!0,this.image={data:e,width:t,height:n,depth:s},this.magFilter=qt,this.minFilter=qt,this.wrapR=Un,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}copy(e){return super.copy(e),this.wrapR=e.wrapR,this}};var At=class i{static{this.prototype.isMatrix4=!0}constructor(e,t,n,s,r,a,o,l,c,h,f,d,u,p,_,m){this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],e!==void 0&&this.set(e,t,n,s,r,a,o,l,c,h,f,d,u,p,_,m)}set(e,t,n,s,r,a,o,l,c,h,f,d,u,p,_,m){let g=this.elements;return g[0]=e,g[4]=t,g[8]=n,g[12]=s,g[1]=r,g[5]=a,g[9]=o,g[13]=l,g[2]=c,g[6]=h,g[10]=f,g[14]=d,g[3]=u,g[7]=p,g[11]=_,g[15]=m,this}identity(){return this.set(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),this}clone(){return new i().fromArray(this.elements)}copy(e){let t=this.elements,n=e.elements;return t[0]=n[0],t[1]=n[1],t[2]=n[2],t[3]=n[3],t[4]=n[4],t[5]=n[5],t[6]=n[6],t[7]=n[7],t[8]=n[8],t[9]=n[9],t[10]=n[10],t[11]=n[11],t[12]=n[12],t[13]=n[13],t[14]=n[14],t[15]=n[15],this}copyPosition(e){let t=this.elements,n=e.elements;return t[12]=n[12],t[13]=n[13],t[14]=n[14],this}setFromMatrix3(e){let t=e.elements;return this.set(t[0],t[3],t[6],0,t[1],t[4],t[7],0,t[2],t[5],t[8],0,0,0,0,1),this}extractBasis(e,t,n){return this.determinantAffine()===0?(e.set(1,0,0),t.set(0,1,0),n.set(0,0,1),this):(e.setFromMatrixColumn(this,0),t.setFromMatrixColumn(this,1),n.setFromMatrixColumn(this,2),this)}makeBasis(e,t,n){return this.set(e.x,t.x,n.x,0,e.y,t.y,n.y,0,e.z,t.z,n.z,0,0,0,0,1),this}extractRotation(e){if(e.determinantAffine()===0)return this.identity();let t=this.elements,n=e.elements,s=1/Yi.setFromMatrixColumn(e,0).length(),r=1/Yi.setFromMatrixColumn(e,1).length(),a=1/Yi.setFromMatrixColumn(e,2).length();return t[0]=n[0]*s,t[1]=n[1]*s,t[2]=n[2]*s,t[3]=0,t[4]=n[4]*r,t[5]=n[5]*r,t[6]=n[6]*r,t[7]=0,t[8]=n[8]*a,t[9]=n[9]*a,t[10]=n[10]*a,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,this}makeRotationFromEuler(e){let t=this.elements,n=e.x,s=e.y,r=e.z,a=Math.cos(n),o=Math.sin(n),l=Math.cos(s),c=Math.sin(s),h=Math.cos(r),f=Math.sin(r);if(e.order==="XYZ"){let d=a*h,u=a*f,p=o*h,_=o*f;t[0]=l*h,t[4]=-l*f,t[8]=c,t[1]=u+p*c,t[5]=d-_*c,t[9]=-o*l,t[2]=_-d*c,t[6]=p+u*c,t[10]=a*l}else if(e.order==="YXZ"){let d=l*h,u=l*f,p=c*h,_=c*f;t[0]=d+_*o,t[4]=p*o-u,t[8]=a*c,t[1]=a*f,t[5]=a*h,t[9]=-o,t[2]=u*o-p,t[6]=_+d*o,t[10]=a*l}else if(e.order==="ZXY"){let d=l*h,u=l*f,p=c*h,_=c*f;t[0]=d-_*o,t[4]=-a*f,t[8]=p+u*o,t[1]=u+p*o,t[5]=a*h,t[9]=_-d*o,t[2]=-a*c,t[6]=o,t[10]=a*l}else if(e.order==="ZYX"){let d=a*h,u=a*f,p=o*h,_=o*f;t[0]=l*h,t[4]=p*c-u,t[8]=d*c+_,t[1]=l*f,t[5]=_*c+d,t[9]=u*c-p,t[2]=-c,t[6]=o*l,t[10]=a*l}else if(e.order==="YZX"){let d=a*l,u=a*c,p=o*l,_=o*c;t[0]=l*h,t[4]=_-d*f,t[8]=p*f+u,t[1]=f,t[5]=a*h,t[9]=-o*h,t[2]=-c*h,t[6]=u*f+p,t[10]=d-_*f}else if(e.order==="XZY"){let d=a*l,u=a*c,p=o*l,_=o*c;t[0]=l*h,t[4]=-f,t[8]=c*h,t[1]=d*f+_,t[5]=a*h,t[9]=u*f-p,t[2]=p*f-u,t[6]=o*h,t[10]=_*f+d}return t[3]=0,t[7]=0,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,this}makeRotationFromQuaternion(e){return this.compose(Kf,e,Qf)}lookAt(e,t,n){let s=this.elements;return pn.subVectors(e,t),pn.lengthSq()===0&&(pn.z=1),pn.normalize(),oi.crossVectors(n,pn),oi.lengthSq()===0&&(Math.abs(n.z)===1?pn.x+=1e-4:pn.z+=1e-4,pn.normalize(),oi.crossVectors(n,pn)),oi.normalize(),Xr.crossVectors(pn,oi),s[0]=oi.x,s[4]=Xr.x,s[8]=pn.x,s[1]=oi.y,s[5]=Xr.y,s[9]=pn.y,s[2]=oi.z,s[6]=Xr.z,s[10]=pn.z,this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){let n=e.elements,s=t.elements,r=this.elements,a=n[0],o=n[4],l=n[8],c=n[12],h=n[1],f=n[5],d=n[9],u=n[13],p=n[2],_=n[6],m=n[10],g=n[14],b=n[3],w=n[7],S=n[11],E=n[15],T=s[0],x=s[4],v=s[8],N=s[12],C=s[1],R=s[5],D=s[9],H=s[13],P=s[2],F=s[6],q=s[10],G=s[14],ue=s[3],z=s[7],ee=s[11],$=s[15];return r[0]=a*T+o*C+l*P+c*ue,r[4]=a*x+o*R+l*F+c*z,r[8]=a*v+o*D+l*q+c*ee,r[12]=a*N+o*H+l*G+c*$,r[1]=h*T+f*C+d*P+u*ue,r[5]=h*x+f*R+d*F+u*z,r[9]=h*v+f*D+d*q+u*ee,r[13]=h*N+f*H+d*G+u*$,r[2]=p*T+_*C+m*P+g*ue,r[6]=p*x+_*R+m*F+g*z,r[10]=p*v+_*D+m*q+g*ee,r[14]=p*N+_*H+m*G+g*$,r[3]=b*T+w*C+S*P+E*ue,r[7]=b*x+w*R+S*F+E*z,r[11]=b*v+w*D+S*q+E*ee,r[15]=b*N+w*H+S*G+E*$,this}multiplyScalar(e){let t=this.elements;return t[0]*=e,t[4]*=e,t[8]*=e,t[12]*=e,t[1]*=e,t[5]*=e,t[9]*=e,t[13]*=e,t[2]*=e,t[6]*=e,t[10]*=e,t[14]*=e,t[3]*=e,t[7]*=e,t[11]*=e,t[15]*=e,this}determinant(){let e=this.elements,t=e[0],n=e[4],s=e[8],r=e[12],a=e[1],o=e[5],l=e[9],c=e[13],h=e[2],f=e[6],d=e[10],u=e[14],p=e[3],_=e[7],m=e[11],g=e[15],b=l*u-c*d,w=o*u-c*f,S=o*d-l*f,E=a*u-c*h,T=a*d-l*h,x=a*f-o*h;return t*(_*b-m*w+g*S)-n*(p*b-m*E+g*T)+s*(p*w-_*E+g*x)-r*(p*S-_*T+m*x)}determinantAffine(){let e=this.elements,t=e[0],n=e[4],s=e[8],r=e[1],a=e[5],o=e[9],l=e[2],c=e[6],h=e[10];return t*(a*h-o*c)-n*(r*h-o*l)+s*(r*c-a*l)}transpose(){let e=this.elements,t;return t=e[1],e[1]=e[4],e[4]=t,t=e[2],e[2]=e[8],e[8]=t,t=e[6],e[6]=e[9],e[9]=t,t=e[3],e[3]=e[12],e[12]=t,t=e[7],e[7]=e[13],e[13]=t,t=e[11],e[11]=e[14],e[14]=t,this}setPosition(e,t,n){let s=this.elements;return e.isVector3?(s[12]=e.x,s[13]=e.y,s[14]=e.z):(s[12]=e,s[13]=t,s[14]=n),this}invert(){let e=this.elements,t=e[0],n=e[1],s=e[2],r=e[3],a=e[4],o=e[5],l=e[6],c=e[7],h=e[8],f=e[9],d=e[10],u=e[11],p=e[12],_=e[13],m=e[14],g=e[15],b=t*o-n*a,w=t*l-s*a,S=t*c-r*a,E=n*l-s*o,T=n*c-r*o,x=s*c-r*l,v=h*_-f*p,N=h*m-d*p,C=h*g-u*p,R=f*m-d*_,D=f*g-u*_,H=d*g-u*m,P=b*H-w*D+S*R+E*C-T*N+x*v;if(P===0)return this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);let F=1/P;return e[0]=(o*H-l*D+c*R)*F,e[1]=(s*D-n*H-r*R)*F,e[2]=(_*x-m*T+g*E)*F,e[3]=(d*T-f*x-u*E)*F,e[4]=(l*C-a*H-c*N)*F,e[5]=(t*H-s*C+r*N)*F,e[6]=(m*S-p*x-g*w)*F,e[7]=(h*x-d*S+u*w)*F,e[8]=(a*D-o*C+c*v)*F,e[9]=(n*C-t*D-r*v)*F,e[10]=(p*T-_*S+g*b)*F,e[11]=(f*S-h*T-u*b)*F,e[12]=(o*N-a*R-l*v)*F,e[13]=(t*R-n*N+s*v)*F,e[14]=(_*w-p*E-m*b)*F,e[15]=(h*E-f*w+d*b)*F,this}scale(e){let t=this.elements,n=e.x,s=e.y,r=e.z;return t[0]*=n,t[4]*=s,t[8]*=r,t[1]*=n,t[5]*=s,t[9]*=r,t[2]*=n,t[6]*=s,t[10]*=r,t[3]*=n,t[7]*=s,t[11]*=r,this}getMaxScaleOnAxis(){let e=this.elements,t=e[0]*e[0]+e[1]*e[1]+e[2]*e[2],n=e[4]*e[4]+e[5]*e[5]+e[6]*e[6],s=e[8]*e[8]+e[9]*e[9]+e[10]*e[10];return Math.sqrt(Math.max(t,n,s))}makeTranslation(e,t,n){return e.isVector3?this.set(1,0,0,e.x,0,1,0,e.y,0,0,1,e.z,0,0,0,1):this.set(1,0,0,e,0,1,0,t,0,0,1,n,0,0,0,1),this}makeRotationX(e){let t=Math.cos(e),n=Math.sin(e);return this.set(1,0,0,0,0,t,-n,0,0,n,t,0,0,0,0,1),this}makeRotationY(e){let t=Math.cos(e),n=Math.sin(e);return this.set(t,0,n,0,0,1,0,0,-n,0,t,0,0,0,0,1),this}makeRotationZ(e){let t=Math.cos(e),n=Math.sin(e);return this.set(t,-n,0,0,n,t,0,0,0,0,1,0,0,0,0,1),this}makeRotationAxis(e,t){let n=Math.cos(t),s=Math.sin(t),r=1-n,a=e.x,o=e.y,l=e.z,c=r*a,h=r*o;return this.set(c*a+n,c*o-s*l,c*l+s*o,0,c*o+s*l,h*o+n,h*l-s*a,0,c*l-s*o,h*l+s*a,r*l*l+n,0,0,0,0,1),this}makeScale(e,t,n){return this.set(e,0,0,0,0,t,0,0,0,0,n,0,0,0,0,1),this}makeShear(e,t,n,s,r,a){return this.set(1,n,r,0,e,1,a,0,t,s,1,0,0,0,0,1),this}compose(e,t,n){let s=this.elements,r=t._x,a=t._y,o=t._z,l=t._w,c=r+r,h=a+a,f=o+o,d=r*c,u=r*h,p=r*f,_=a*h,m=a*f,g=o*f,b=l*c,w=l*h,S=l*f,E=n.x,T=n.y,x=n.z;return s[0]=(1-(_+g))*E,s[1]=(u+S)*E,s[2]=(p-w)*E,s[3]=0,s[4]=(u-S)*T,s[5]=(1-(d+g))*T,s[6]=(m+b)*T,s[7]=0,s[8]=(p+w)*x,s[9]=(m-b)*x,s[10]=(1-(d+_))*x,s[11]=0,s[12]=e.x,s[13]=e.y,s[14]=e.z,s[15]=1,this}decompose(e,t,n){let s=this.elements;e.x=s[12],e.y=s[13],e.z=s[14];let r=this.determinantAffine();if(r===0)return n.set(1,1,1),t.identity(),this;let a=Yi.set(s[0],s[1],s[2]).length(),o=Yi.set(s[4],s[5],s[6]).length(),l=Yi.set(s[8],s[9],s[10]).length();r<0&&(a=-a),Tn.copy(this);let c=1/a,h=1/o,f=1/l;return Tn.elements[0]*=c,Tn.elements[1]*=c,Tn.elements[2]*=c,Tn.elements[4]*=h,Tn.elements[5]*=h,Tn.elements[6]*=h,Tn.elements[8]*=f,Tn.elements[9]*=f,Tn.elements[10]*=f,t.setFromRotationMatrix(Tn),n.x=a,n.y=o,n.z=l,this}makePerspective(e,t,n,s,r,a,o=bn,l=!1){let c=this.elements,h=2*r/(t-e),f=2*r/(n-s),d=(t+e)/(t-e),u=(n+s)/(n-s),p,_;if(l)p=r/(a-r),_=a*r/(a-r);else if(o===bn)p=-(a+r)/(a-r),_=-2*a*r/(a-r);else if(o===os)p=-a/(a-r),_=-a*r/(a-r);else throw new Error("THREE.Matrix4.makePerspective(): Invalid coordinate system: "+o);return c[0]=h,c[4]=0,c[8]=d,c[12]=0,c[1]=0,c[5]=f,c[9]=u,c[13]=0,c[2]=0,c[6]=0,c[10]=p,c[14]=_,c[3]=0,c[7]=0,c[11]=-1,c[15]=0,this}makeOrthographic(e,t,n,s,r,a,o=bn,l=!1){let c=this.elements,h=2/(t-e),f=2/(n-s),d=-(t+e)/(t-e),u=-(n+s)/(n-s),p,_;if(l)p=1/(a-r),_=a/(a-r);else if(o===bn)p=-2/(a-r),_=-(a+r)/(a-r);else if(o===os)p=-1/(a-r),_=-r/(a-r);else throw new Error("THREE.Matrix4.makeOrthographic(): Invalid coordinate system: "+o);return c[0]=h,c[4]=0,c[8]=0,c[12]=d,c[1]=0,c[5]=f,c[9]=0,c[13]=u,c[2]=0,c[6]=0,c[10]=p,c[14]=_,c[3]=0,c[7]=0,c[11]=0,c[15]=1,this}equals(e){let t=this.elements,n=e.elements;for(let s=0;s<16;s++)if(t[s]!==n[s])return!1;return!0}fromArray(e,t=0){for(let n=0;n<16;n++)this.elements[n]=e[n+t];return this}toArray(e=[],t=0){let n=this.elements;return e[t]=n[0],e[t+1]=n[1],e[t+2]=n[2],e[t+3]=n[3],e[t+4]=n[4],e[t+5]=n[5],e[t+6]=n[6],e[t+7]=n[7],e[t+8]=n[8],e[t+9]=n[9],e[t+10]=n[10],e[t+11]=n[11],e[t+12]=n[12],e[t+13]=n[13],e[t+14]=n[14],e[t+15]=n[15],e}},Yi=new O,Tn=new At,Kf=new O(0,0,0),Qf=new O(1,1,1),oi=new O,Xr=new O,pn=new O,Eh=new At,Ah=new On,ei=class i{constructor(e=0,t=0,n=0,s=i.DEFAULT_ORDER){this.isEuler=!0,this._x=e,this._y=t,this._z=n,this._order=s}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get order(){return this._order}set order(e){this._order=e,this._onChangeCallback()}set(e,t,n,s=this._order){return this._x=e,this._y=t,this._z=n,this._order=s,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._order)}copy(e){return this._x=e._x,this._y=e._y,this._z=e._z,this._order=e._order,this._onChangeCallback(),this}setFromRotationMatrix(e,t=this._order,n=!0){let s=e.elements,r=s[0],a=s[4],o=s[8],l=s[1],c=s[5],h=s[9],f=s[2],d=s[6],u=s[10];switch(t){case"XYZ":this._y=Math.asin(ft(o,-1,1)),Math.abs(o)<.9999999?(this._x=Math.atan2(-h,u),this._z=Math.atan2(-a,r)):(this._x=Math.atan2(d,c),this._z=0);break;case"YXZ":this._x=Math.asin(-ft(h,-1,1)),Math.abs(h)<.9999999?(this._y=Math.atan2(o,u),this._z=Math.atan2(l,c)):(this._y=Math.atan2(-f,r),this._z=0);break;case"ZXY":this._x=Math.asin(ft(d,-1,1)),Math.abs(d)<.9999999?(this._y=Math.atan2(-f,u),this._z=Math.atan2(-a,c)):(this._y=0,this._z=Math.atan2(l,r));break;case"ZYX":this._y=Math.asin(-ft(f,-1,1)),Math.abs(f)<.9999999?(this._x=Math.atan2(d,u),this._z=Math.atan2(l,r)):(this._x=0,this._z=Math.atan2(-a,c));break;case"YZX":this._z=Math.asin(ft(l,-1,1)),Math.abs(l)<.9999999?(this._x=Math.atan2(-h,c),this._y=Math.atan2(-f,r)):(this._x=0,this._y=Math.atan2(o,u));break;case"XZY":this._z=Math.asin(-ft(a,-1,1)),Math.abs(a)<.9999999?(this._x=Math.atan2(d,c),this._y=Math.atan2(o,r)):(this._x=Math.atan2(-h,u),this._y=0);break;default:Je("Euler: .setFromRotationMatrix() encountered an unknown order: "+t)}return this._order=t,n===!0&&this._onChangeCallback(),this}setFromQuaternion(e,t,n){return Eh.makeRotationFromQuaternion(e),this.setFromRotationMatrix(Eh,t,n)}setFromVector3(e,t=this._order){return this.set(e.x,e.y,e.z,t)}reorder(e){return Ah.setFromEuler(this),this.setFromQuaternion(Ah,e)}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._order===this._order}fromArray(e){return this._x=e[0],this._y=e[1],this._z=e[2],e[3]!==void 0&&(this._order=e[3]),this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._order,e}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._order}};ei.DEFAULT_ORDER="XYZ";var Ys=class{constructor(){this.mask=1}set(e){this.mask=(1<<e|0)>>>0}enable(e){this.mask|=1<<e|0}enableAll(){this.mask=-1}toggle(e){this.mask^=1<<e|0}disable(e){this.mask&=~(1<<e|0)}disableAll(){this.mask=0}test(e){return(this.mask&e.mask)!==0}isEnabled(e){return(this.mask&(1<<e|0))!==0}},jf=0,Th=new O,Zi=new On,Xn=new At,qr=new O,Ls=new O,ep=new O,tp=new On,Ch=new O(1,0,0),Rh=new O(0,1,0),Ph=new O(0,0,1),Ih={type:"added"},np={type:"removed"},Ji={type:"childadded",child:null},Ml={type:"childremoved",child:null},$t=class i extends Fn{constructor(){super(),this.isObject3D=!0,Object.defineProperty(this,"id",{value:jf++}),this.uuid=ws(),this.name="",this.type="Object3D",this.parent=null,this.children=[],this.up=i.DEFAULT_UP.clone();let e=new O,t=new ei,n=new On,s=new O(1,1,1);function r(){n.setFromEuler(t,!1)}function a(){t.setFromQuaternion(n,void 0,!1)}t._onChange(r),n._onChange(a),Object.defineProperties(this,{position:{configurable:!0,enumerable:!0,value:e},rotation:{configurable:!0,enumerable:!0,value:t},quaternion:{configurable:!0,enumerable:!0,value:n},scale:{configurable:!0,enumerable:!0,value:s},modelViewMatrix:{value:new At},normalMatrix:{value:new it}}),this.matrix=new At,this.matrixWorld=new At,this.matrixAutoUpdate=i.DEFAULT_MATRIX_AUTO_UPDATE,this.matrixWorldAutoUpdate=i.DEFAULT_MATRIX_WORLD_AUTO_UPDATE,this.matrixWorldNeedsUpdate=!1,this.layers=new Ys,this.visible=!0,this.castShadow=!1,this.receiveShadow=!1,this.frustumCulled=!0,this.renderOrder=0,this.animations=[],this.customDepthMaterial=void 0,this.customDistanceMaterial=void 0,this.static=!1,this.userData={},this.pivot=null}onBeforeShadow(){}onAfterShadow(){}onBeforeRender(){}onAfterRender(){}applyMatrix4(e){this.matrixAutoUpdate&&this.updateMatrix(),this.matrix.premultiply(e),this.matrix.decompose(this.position,this.quaternion,this.scale),this.pivot!==null&&this.position.copy(this.pivot).applyMatrix4(this.matrix).sub(this.pivot)}applyQuaternion(e){return this.quaternion.premultiply(e),this}setRotationFromAxisAngle(e,t){this.quaternion.setFromAxisAngle(e,t)}setRotationFromEuler(e){this.quaternion.setFromEuler(e,!0)}setRotationFromMatrix(e){this.quaternion.setFromRotationMatrix(e)}setRotationFromQuaternion(e){this.quaternion.copy(e)}rotateOnAxis(e,t){return Zi.setFromAxisAngle(e,t),this.quaternion.multiply(Zi),this}rotateOnWorldAxis(e,t){return Zi.setFromAxisAngle(e,t),this.quaternion.premultiply(Zi),this}rotateX(e){return this.rotateOnAxis(Ch,e)}rotateY(e){return this.rotateOnAxis(Rh,e)}rotateZ(e){return this.rotateOnAxis(Ph,e)}translateOnAxis(e,t){return Th.copy(e).applyQuaternion(this.quaternion),this.position.add(Th.multiplyScalar(t)),this}translateX(e){return this.translateOnAxis(Ch,e)}translateY(e){return this.translateOnAxis(Rh,e)}translateZ(e){return this.translateOnAxis(Ph,e)}localToWorld(e){return this.updateWorldMatrix(!0,!1),e.applyMatrix4(this.matrixWorld)}worldToLocal(e){return this.updateWorldMatrix(!0,!1),e.applyMatrix4(Xn.copy(this.matrixWorld).invert())}lookAt(e,t,n){e.isVector3?qr.copy(e):qr.set(e,t,n);let s=this.parent;this.updateWorldMatrix(!0,!1),Ls.setFromMatrixPosition(this.matrixWorld),this.isCamera||this.isLight?Xn.lookAt(Ls,qr,this.up):Xn.lookAt(qr,Ls,this.up),this.quaternion.setFromRotationMatrix(Xn),s&&(Xn.extractRotation(s.matrixWorld),Zi.setFromRotationMatrix(Xn),this.quaternion.premultiply(Zi.invert()))}add(e){if(arguments.length>1){for(let t=0;t<arguments.length;t++)this.add(arguments[t]);return this}return e===this?(je("Object3D.add: object can't be added as a child of itself.",e),this):(e&&e.isObject3D?(e.removeFromParent(),e.parent=this,this.children.push(e),e.dispatchEvent(Ih),Ji.child=e,this.dispatchEvent(Ji),Ji.child=null):je("Object3D.add: object not an instance of THREE.Object3D.",e),this)}remove(e){if(arguments.length>1){for(let n=0;n<arguments.length;n++)this.remove(arguments[n]);return this}let t=this.children.indexOf(e);return t!==-1&&(e.parent=null,this.children.splice(t,1),e.dispatchEvent(np),Ml.child=e,this.dispatchEvent(Ml),Ml.child=null),this}removeFromParent(){let e=this.parent;return e!==null&&e.remove(this),this}clear(){return this.remove(...this.children)}attach(e){return this.updateWorldMatrix(!0,!1),Xn.copy(this.matrixWorld).invert(),e.parent!==null&&(e.parent.updateWorldMatrix(!0,!1),Xn.multiply(e.parent.matrixWorld)),e.applyMatrix4(Xn),e.removeFromParent(),e.parent=this,this.children.push(e),e.updateWorldMatrix(!1,!0),e.dispatchEvent(Ih),Ji.child=e,this.dispatchEvent(Ji),Ji.child=null,this}getObjectById(e){return this.getObjectByProperty("id",e)}getObjectByName(e){return this.getObjectByProperty("name",e)}getObjectByProperty(e,t){if(this[e]===t)return this;for(let n=0,s=this.children.length;n<s;n++){let a=this.children[n].getObjectByProperty(e,t);if(a!==void 0)return a}}getObjectsByProperty(e,t,n=[]){this[e]===t&&n.push(this);let s=this.children;for(let r=0,a=s.length;r<a;r++)s[r].getObjectsByProperty(e,t,n);return n}getWorldPosition(e){return this.updateWorldMatrix(!0,!1),e.setFromMatrixPosition(this.matrixWorld)}getWorldQuaternion(e){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(Ls,e,ep),e}getWorldScale(e){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(Ls,tp,e),e}getWorldDirection(e){this.updateWorldMatrix(!0,!1);let t=this.matrixWorld.elements;return e.set(t[8],t[9],t[10]).normalize()}raycast(){}intersectsFrustum(){return!0}traverse(e){e(this);let t=this.children;for(let n=0,s=t.length;n<s;n++)t[n].traverse(e)}traverseVisible(e){if(this.visible===!1)return;e(this);let t=this.children;for(let n=0,s=t.length;n<s;n++)t[n].traverseVisible(e)}traverseAncestors(e){let t=this.parent;t!==null&&(e(t),t.traverseAncestors(e))}updateMatrix(){this.matrix.compose(this.position,this.quaternion,this.scale);let e=this.pivot;if(e!==null){let t=e.x,n=e.y,s=e.z,r=this.matrix.elements;r[12]+=t-r[0]*t-r[4]*n-r[8]*s,r[13]+=n-r[1]*t-r[5]*n-r[9]*s,r[14]+=s-r[2]*t-r[6]*n-r[10]*s}this.matrixWorldNeedsUpdate=!0}updateMatrixWorld(e){this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||e)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,e=!0);let t=this.children;for(let n=0,s=t.length;n<s;n++)t[n].updateMatrixWorld(e)}updateWorldMatrix(e,t,n=!1){let s=this.parent;if(e===!0&&s!==null&&s.updateWorldMatrix(!0,!1),this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||n)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,n=!0),t===!0){let r=this.children;for(let a=0,o=r.length;a<o;a++)r[a].updateWorldMatrix(!1,!0,n)}}toJSON(e){let t=e===void 0||typeof e=="string",n={};t&&(e={geometries:{},materials:{},textures:{},images:{},shapes:{},skeletons:{},animations:{},nodes:{}},n.metadata={version:4.7,type:"Object",generator:"Object3D.toJSON"});let s={};s.uuid=this.uuid,s.type=this.type,s.name=this.name,s.castShadow=this.castShadow,s.receiveShadow=this.receiveShadow,s.visible=this.visible,s.frustumCulled=this.frustumCulled,s.renderOrder=this.renderOrder,s.static=this.static,s.matrixAutoUpdate=this.matrixAutoUpdate,Object.keys(this.userData).length>0&&(s.userData=this.userData),s.layers=this.layers.mask,s.matrix=this.matrix.toArray(),s.up=this.up.toArray(),this.pivot!==null&&(s.pivot=this.pivot.toArray()),this.morphTargetDictionary!==void 0&&(s.morphTargetDictionary=Object.assign({},this.morphTargetDictionary)),this.morphTargetInfluences!==void 0&&(s.morphTargetInfluences=this.morphTargetInfluences.slice()),this.isInstancedMesh&&(s.type="InstancedMesh",s.count=this.count,s.instanceMatrix=this.instanceMatrix.toJSON(),this.instanceColor!==null&&(s.instanceColor=this.instanceColor.toJSON())),this.isBatchedMesh&&(s.type="BatchedMesh",s.perObjectFrustumCulled=this.perObjectFrustumCulled,s.sortObjects=this.sortObjects,s.drawRanges=this._drawRanges,s.reservedRanges=this._reservedRanges,s.geometryInfo=this._geometryInfo.map(o=>({...o,boundingBox:o.boundingBox?o.boundingBox.toJSON():void 0,boundingSphere:o.boundingSphere?o.boundingSphere.toJSON():void 0})),s.instanceInfo=this._instanceInfo.map(o=>({...o})),s.availableInstanceIds=this._availableInstanceIds.slice(),s.availableGeometryIds=this._availableGeometryIds.slice(),s.nextIndexStart=this._nextIndexStart,s.nextVertexStart=this._nextVertexStart,s.geometryCount=this._geometryCount,s.maxInstanceCount=this._maxInstanceCount,s.maxVertexCount=this._maxVertexCount,s.maxIndexCount=this._maxIndexCount,s.geometryInitialized=this._geometryInitialized,s.matricesTexture=this._matricesTexture.toJSON(e),s.indirectTexture=this._indirectTexture.toJSON(e),this._colorsTexture!==null&&(s.colorsTexture=this._colorsTexture.toJSON(e)),this.boundingSphere!==null&&(s.boundingSphere=this.boundingSphere.toJSON()),this.boundingBox!==null&&(s.boundingBox=this.boundingBox.toJSON()));function r(o,l){return o[l.uuid]===void 0&&(o[l.uuid]=l.toJSON(e)),l.uuid}if(this.isScene)this.background&&(this.background.isColor?s.background=this.background.toJSON():this.background.isTexture&&(s.background=this.background.toJSON(e).uuid)),this.environment&&this.environment.isTexture&&this.environment.isRenderTargetTexture!==!0&&(s.environment=this.environment.toJSON(e).uuid);else if(this.isMesh||this.isLine||this.isPoints){s.geometry=r(e.geometries,this.geometry);let o=this.geometry.parameters;if(o!==void 0&&o.shapes!==void 0){let l=o.shapes;if(Array.isArray(l))for(let c=0,h=l.length;c<h;c++){let f=l[c];r(e.shapes,f)}else r(e.shapes,l)}}if(this.isSkinnedMesh&&(s.bindMode=this.bindMode,s.bindMatrix=this.bindMatrix.toArray(),this.skeleton!==void 0&&(r(e.skeletons,this.skeleton),s.skeleton=this.skeleton.uuid)),this.material!==void 0)if(Array.isArray(this.material)){let o=[];for(let l=0,c=this.material.length;l<c;l++)o.push(r(e.materials,this.material[l]));s.material=o}else s.material=r(e.materials,this.material);if(this.children.length>0){s.children=[];for(let o=0;o<this.children.length;o++)s.children.push(this.children[o].toJSON(e).object)}if(this.animations.length>0){s.animations=[];for(let o=0;o<this.animations.length;o++){let l=this.animations[o];s.animations.push(r(e.animations,l))}}if(t){let o=a(e.geometries),l=a(e.materials),c=a(e.textures),h=a(e.images),f=a(e.shapes),d=a(e.skeletons),u=a(e.animations),p=a(e.nodes);o.length>0&&(n.geometries=o),l.length>0&&(n.materials=l),c.length>0&&(n.textures=c),h.length>0&&(n.images=h),f.length>0&&(n.shapes=f),d.length>0&&(n.skeletons=d),u.length>0&&(n.animations=u),p.length>0&&(n.nodes=p)}return n.object=s,n;function a(o){let l=[];for(let c in o){let h=o[c];delete h.metadata,l.push(h)}return l}}clone(e){return new this.constructor().copy(this,e)}copy(e,t=!0){if(this.name=e.name,this.up.copy(e.up),this.position.copy(e.position),this.rotation.order=e.rotation.order,this.quaternion.copy(e.quaternion),this.scale.copy(e.scale),this.pivot=e.pivot!==null?e.pivot.clone():null,this.matrix.copy(e.matrix),this.matrixWorld.copy(e.matrixWorld),this.matrixAutoUpdate=e.matrixAutoUpdate,this.matrixWorldAutoUpdate=e.matrixWorldAutoUpdate,this.matrixWorldNeedsUpdate=e.matrixWorldNeedsUpdate,this.layers.mask=e.layers.mask,this.visible=e.visible,this.castShadow=e.castShadow,this.receiveShadow=e.receiveShadow,this.frustumCulled=e.frustumCulled,this.renderOrder=e.renderOrder,this.static=e.static,this.animations=e.animations.slice(),this.userData=JSON.parse(JSON.stringify(e.userData)),t===!0)for(let n=0;n<e.children.length;n++){let s=e.children[n];this.add(s.clone())}return this}dispose(){this.dispatchEvent({type:"dispose"})}};$t.DEFAULT_UP=new O(0,1,0);$t.DEFAULT_MATRIX_AUTO_UPDATE=!0;$t.DEFAULT_MATRIX_WORLD_AUTO_UPDATE=!0;var Kn=class extends $t{constructor(){super(),this.isGroup=!0,this.type="Group"}},ip={type:"move"},hs=class{constructor(){this._targetRay=null,this._grip=null,this._hand=null}getHandSpace(){return this._hand===null&&(this._hand=new Kn,this._hand.matrixAutoUpdate=!1,this._hand.visible=!1,this._hand.joints={},this._hand.inputState={pinching:!1}),this._hand}getTargetRaySpace(){return this._targetRay===null&&(this._targetRay=new Kn,this._targetRay.matrixAutoUpdate=!1,this._targetRay.visible=!1,this._targetRay.hasLinearVelocity=!1,this._targetRay.linearVelocity=new O,this._targetRay.hasAngularVelocity=!1,this._targetRay.angularVelocity=new O),this._targetRay}getGripSpace(){return this._grip===null&&(this._grip=new Kn,this._grip.matrixAutoUpdate=!1,this._grip.visible=!1,this._grip.hasLinearVelocity=!1,this._grip.linearVelocity=new O,this._grip.hasAngularVelocity=!1,this._grip.angularVelocity=new O,this._grip.eventsEnabled=!1),this._grip}dispatchEvent(e){return this._targetRay!==null&&this._targetRay.dispatchEvent(e),this._grip!==null&&this._grip.dispatchEvent(e),this._hand!==null&&this._hand.dispatchEvent(e),this}connect(e){if(e&&e.hand){let t=this._hand;if(t)for(let n of e.hand.values())this._getHandJoint(t,n)}return this.dispatchEvent({type:"connected",data:e}),this}disconnect(e){return this.dispatchEvent({type:"disconnected",data:e}),this._targetRay!==null&&(this._targetRay.visible=!1),this._grip!==null&&(this._grip.visible=!1),this._hand!==null&&(this._hand.visible=!1),this}update(e,t,n){let s=null,r=null,a=null,o=this._targetRay,l=this._grip,c=this._hand;if(e&&t.session.visibilityState!=="visible-blurred"){if(c&&e.hand){a=!0;for(let _ of e.hand.values()){let m=t.getJointPose(_,n),g=this._getHandJoint(c,_);m!==null&&(g.matrix.fromArray(m.transform.matrix),g.matrix.decompose(g.position,g.quaternion,g.scale),g.matrixWorldNeedsUpdate=!0,g.jointRadius=m.radius),g.visible=m!==null}let h=c.joints["index-finger-tip"],f=c.joints["thumb-tip"],d=h.position.distanceTo(f.position),u=.02,p=.005;c.inputState.pinching&&d>u+p?(c.inputState.pinching=!1,this.dispatchEvent({type:"pinchend",handedness:e.handedness,target:this})):!c.inputState.pinching&&d<=u-p&&(c.inputState.pinching=!0,this.dispatchEvent({type:"pinchstart",handedness:e.handedness,target:this}))}else l!==null&&e.gripSpace&&(r=t.getPose(e.gripSpace,n),r!==null&&(l.matrix.fromArray(r.transform.matrix),l.matrix.decompose(l.position,l.quaternion,l.scale),l.matrixWorldNeedsUpdate=!0,r.linearVelocity?(l.hasLinearVelocity=!0,l.linearVelocity.copy(r.linearVelocity)):l.hasLinearVelocity=!1,r.angularVelocity?(l.hasAngularVelocity=!0,l.angularVelocity.copy(r.angularVelocity)):l.hasAngularVelocity=!1,l.eventsEnabled&&l.dispatchEvent({type:"gripUpdated",data:e,target:this})));o!==null&&(s=t.getPose(e.targetRaySpace,n),s===null&&r!==null&&(s=r),s!==null&&(o.matrix.fromArray(s.transform.matrix),o.matrix.decompose(o.position,o.quaternion,o.scale),o.matrixWorldNeedsUpdate=!0,s.linearVelocity?(o.hasLinearVelocity=!0,o.linearVelocity.copy(s.linearVelocity)):o.hasLinearVelocity=!1,s.angularVelocity?(o.hasAngularVelocity=!0,o.angularVelocity.copy(s.angularVelocity)):o.hasAngularVelocity=!1,this.dispatchEvent(ip)))}return o!==null&&(o.visible=s!==null),l!==null&&(l.visible=r!==null),c!==null&&(c.visible=a!==null),this}_getHandJoint(e,t){if(e.joints[t.jointName]===void 0){let n=new Kn;n.matrixAutoUpdate=!1,n.visible=!1,e.joints[t.jointName]=n,e.add(n)}return e.joints[t.jointName]}},Ou={aliceblue:15792383,antiquewhite:16444375,aqua:65535,aquamarine:8388564,azure:15794175,beige:16119260,bisque:16770244,black:0,blanchedalmond:16772045,blue:255,blueviolet:9055202,brown:10824234,burlywood:14596231,cadetblue:6266528,chartreuse:8388352,chocolate:13789470,coral:16744272,cornflowerblue:6591981,cornsilk:16775388,crimson:14423100,cyan:65535,darkblue:139,darkcyan:35723,darkgoldenrod:12092939,darkgray:11119017,darkgreen:25600,darkgrey:11119017,darkkhaki:12433259,darkmagenta:9109643,darkolivegreen:5597999,darkorange:16747520,darkorchid:10040012,darkred:9109504,darksalmon:15308410,darkseagreen:9419919,darkslateblue:4734347,darkslategray:3100495,darkslategrey:3100495,darkturquoise:52945,darkviolet:9699539,deeppink:16716947,deepskyblue:49151,dimgray:6908265,dimgrey:6908265,dodgerblue:2003199,firebrick:11674146,floralwhite:16775920,forestgreen:2263842,fuchsia:16711935,gainsboro:14474460,ghostwhite:16316671,gold:16766720,goldenrod:14329120,gray:8421504,green:32768,greenyellow:11403055,grey:8421504,honeydew:15794160,hotpink:16738740,indianred:13458524,indigo:4915330,ivory:16777200,khaki:15787660,lavender:15132410,lavenderblush:16773365,lawngreen:8190976,lemonchiffon:16775885,lightblue:11393254,lightcoral:15761536,lightcyan:14745599,lightgoldenrodyellow:16448210,lightgray:13882323,lightgreen:9498256,lightgrey:13882323,lightpink:16758465,lightsalmon:16752762,lightseagreen:2142890,lightskyblue:8900346,lightslategray:7833753,lightslategrey:7833753,lightsteelblue:11584734,lightyellow:16777184,lime:65280,limegreen:3329330,linen:16445670,magenta:16711935,maroon:8388608,mediumaquamarine:6737322,mediumblue:205,mediumorchid:12211667,mediumpurple:9662683,mediumseagreen:3978097,mediumslateblue:8087790,mediumspringgreen:64154,mediumturquoise:4772300,mediumvioletred:13047173,midnightblue:1644912,mintcream:16121850,mistyrose:16770273,moccasin:16770229,navajowhite:16768685,navy:128,oldlace:16643558,olive:8421376,olivedrab:7048739,orange:16753920,orangered:16729344,orchid:14315734,palegoldenrod:15657130,palegreen:10025880,paleturquoise:11529966,palevioletred:14381203,papayawhip:16773077,peachpuff:16767673,peru:13468991,pink:16761035,plum:14524637,powderblue:11591910,purple:8388736,rebeccapurple:6697881,red:16711680,rosybrown:12357519,royalblue:4286945,saddlebrown:9127187,salmon:16416882,sandybrown:16032864,seagreen:3050327,seashell:16774638,sienna:10506797,silver:12632256,skyblue:8900331,slateblue:6970061,slategray:7372944,slategrey:7372944,snow:16775930,springgreen:65407,steelblue:4620980,tan:13808780,teal:32896,thistle:14204888,tomato:16737095,turquoise:4251856,violet:15631086,wheat:16113331,white:16777215,whitesmoke:16119285,yellow:16776960,yellowgreen:10145074},li={h:0,s:0,l:0},Yr={h:0,s:0,l:0};function bl(i,e,t){return t<0&&(t+=1),t>1&&(t-=1),t<1/6?i+(e-i)*6*t:t<1/2?e:t<2/3?i+(e-i)*6*(2/3-t):i}var st=class{constructor(e,t,n){return this.isColor=!0,this.r=1,this.g=1,this.b=1,this.set(e,t,n)}set(e,t,n){if(t===void 0&&n===void 0){let s=e;s&&s.isColor?this.copy(s):typeof s=="number"?this.setHex(s):typeof s=="string"&&this.setStyle(s)}else this.setRGB(e,t,n);return this}setScalar(e){return this.r=e,this.g=e,this.b=e,this}setHex(e,t=sn){return e=Math.floor(e),this.r=(e>>16&255)/255,this.g=(e>>8&255)/255,this.b=(e&255)/255,gt.colorSpaceToWorking(this,t),this}setRGB(e,t,n,s=gt.workingColorSpace){return this.r=e,this.g=t,this.b=n,gt.colorSpaceToWorking(this,s),this}setHSL(e,t,n,s=gt.workingColorSpace){if(e=Xf(e,1),t=ft(t,0,1),n=ft(n,0,1),t===0)this.r=this.g=this.b=n;else{let r=n<=.5?n*(1+t):n+t-n*t,a=2*n-r;this.r=bl(a,r,e+1/3),this.g=bl(a,r,e),this.b=bl(a,r,e-1/3)}return gt.colorSpaceToWorking(this,s),this}setStyle(e,t=sn){function n(r){r!==void 0&&parseFloat(r)<1&&Je("Color: Alpha component of "+e+" will be ignored.")}let s;if(s=/^(\w+)\(([^\)]*)\)/.exec(e)){let r,a=s[1],o=s[2];switch(a){case"rgb":case"rgba":if(r=/^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o))return n(r[4]),this.setRGB(Math.min(255,parseInt(r[1],10))/255,Math.min(255,parseInt(r[2],10))/255,Math.min(255,parseInt(r[3],10))/255,t);if(r=/^\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o))return n(r[4]),this.setRGB(Math.min(100,parseFloat(r[1]))/100,Math.min(100,parseFloat(r[2]))/100,Math.min(100,parseFloat(r[3]))/100,t);break;case"hsl":case"hsla":if(r=/^\s*([+-]?(?:\d+(?:\.\d+)?|\.\d+))\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o))return n(r[4]),this.setHSL(parseFloat(r[1])/360,parseFloat(r[2])/100,parseFloat(r[3])/100,t);break;default:Je("Color: Unknown color model "+e)}}else if(s=/^\#([A-Fa-f\d]+)$/.exec(e)){let r=s[1],a=r.length;if(a===3)return this.setRGB(parseInt(r.charAt(0),16)/15,parseInt(r.charAt(1),16)/15,parseInt(r.charAt(2),16)/15,t);if(a===6)return this.setHex(parseInt(r,16),t);Je("Color: Invalid hex color "+e)}else if(e&&e.length>0)return this.setColorName(e,t);return this}setColorName(e,t=sn){let n=Ou[e.toLowerCase()];return n!==void 0?this.setHex(n,t):Je("Color: Unknown color "+e),this}clone(){return new this.constructor(this.r,this.g,this.b)}copy(e){return this.r=e.r,this.g=e.g,this.b=e.b,this}copySRGBToLinear(e){return this.r=Qn(e.r),this.g=Qn(e.g),this.b=Qn(e.b),this}copyLinearToSRGB(e){return this.r=rs(e.r),this.g=rs(e.g),this.b=rs(e.b),this}convertSRGBToLinear(){return this.copySRGBToLinear(this),this}convertLinearToSRGB(){return this.copyLinearToSRGB(this),this}getHex(e=sn){return gt.workingToColorSpace(en.copy(this),e),Math.round(ft(en.r*255,0,255))*65536+Math.round(ft(en.g*255,0,255))*256+Math.round(ft(en.b*255,0,255))}getHexString(e=sn){return("000000"+this.getHex(e).toString(16)).slice(-6)}getHSL(e,t=gt.workingColorSpace){gt.workingToColorSpace(en.copy(this),t);let n=en.r,s=en.g,r=en.b,a=Math.max(n,s,r),o=Math.min(n,s,r),l,c,h=(o+a)/2;if(o===a)l=0,c=0;else{let f=a-o;switch(c=h<=.5?f/(a+o):f/(2-a-o),a){case n:l=(s-r)/f+(s<r?6:0);break;case s:l=(r-n)/f+2;break;case r:l=(n-s)/f+4;break}l/=6}return e.h=l,e.s=c,e.l=h,e}getRGB(e,t=gt.workingColorSpace){return gt.workingToColorSpace(en.copy(this),t),e.r=en.r,e.g=en.g,e.b=en.b,e}getStyle(e=sn){gt.workingToColorSpace(en.copy(this),e);let t=en.r,n=en.g,s=en.b;return e!==sn?`color(${e} ${t.toFixed(3)} ${n.toFixed(3)} ${s.toFixed(3)})`:`rgb(${Math.round(t*255)},${Math.round(n*255)},${Math.round(s*255)})`}offsetHSL(e,t,n){return this.getHSL(li),this.setHSL(li.h+e,li.s+t,li.l+n)}add(e){return this.r+=e.r,this.g+=e.g,this.b+=e.b,this}addColors(e,t){return this.r=e.r+t.r,this.g=e.g+t.g,this.b=e.b+t.b,this}addScalar(e){return this.r+=e,this.g+=e,this.b+=e,this}sub(e){return this.r=Math.max(0,this.r-e.r),this.g=Math.max(0,this.g-e.g),this.b=Math.max(0,this.b-e.b),this}multiply(e){return this.r*=e.r,this.g*=e.g,this.b*=e.b,this}multiplyScalar(e){return this.r*=e,this.g*=e,this.b*=e,this}lerp(e,t){return this.r+=(e.r-this.r)*t,this.g+=(e.g-this.g)*t,this.b+=(e.b-this.b)*t,this}lerpColors(e,t,n){return this.r=e.r+(t.r-e.r)*n,this.g=e.g+(t.g-e.g)*n,this.b=e.b+(t.b-e.b)*n,this}lerpHSL(e,t){this.getHSL(li),e.getHSL(Yr);let n=gl(li.h,Yr.h,t),s=gl(li.s,Yr.s,t),r=gl(li.l,Yr.l,t);return this.setHSL(n,s,r),this}setFromVector3(e){return this.r=e.x,this.g=e.y,this.b=e.z,this}applyMatrix3(e){let t=this.r,n=this.g,s=this.b,r=e.elements;return this.r=r[0]*t+r[3]*n+r[6]*s,this.g=r[1]*t+r[4]*n+r[7]*s,this.b=r[2]*t+r[5]*n+r[8]*s,this}equals(e){return e.r===this.r&&e.g===this.g&&e.b===this.b}fromArray(e,t=0){return this.r=e[t],this.g=e[t+1],this.b=e[t+2],this}toArray(e=[],t=0){return e[t]=this.r,e[t+1]=this.g,e[t+2]=this.b,e}fromBufferAttribute(e,t){return this.r=e.getX(t),this.g=e.getY(t),this.b=e.getZ(t),this}toJSON(){return this.getHex()}*[Symbol.iterator](){yield this.r,yield this.g,yield this.b}},en=new st;st.NAMES=Ou;var Zs=class extends $t{constructor(){super(),this.isScene=!0,this.type="Scene",this.background=null,this.environment=null,this.fog=null,this.backgroundBlurriness=0,this.backgroundIntensity=1,this.backgroundRotation=new ei,this.environmentIntensity=1,this.environmentRotation=new ei,this.overrideMaterial=null,typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}copy(e,t){return super.copy(e,t),this.background=e.background!==null?e.background.clone():null,this.environment=e.environment!==null?e.environment.clone():null,this.fog=e.fog!==null?e.fog.clone():null,this.backgroundBlurriness=e.backgroundBlurriness,this.backgroundIntensity=e.backgroundIntensity,this.backgroundRotation.copy(e.backgroundRotation),this.environmentIntensity=e.environmentIntensity,this.environmentRotation.copy(e.environmentRotation),this.overrideMaterial=e.overrideMaterial!==null?e.overrideMaterial.clone():null,this.matrixAutoUpdate=e.matrixAutoUpdate,this}toJSON(e){let t=super.toJSON(e);return this.fog!==null&&(t.object.fog=this.fog.toJSON()),t.object.backgroundBlurriness=this.backgroundBlurriness,t.object.backgroundIntensity=this.backgroundIntensity,t.object.backgroundRotation=this.backgroundRotation.toArray(),t.object.environmentIntensity=this.environmentIntensity,t.object.environmentRotation=this.environmentRotation.toArray(),t}},Cn=new O,qn=new O,Sl=new O,Yn=new O,$i=new O,Ki=new O,Nh=new O,wl=new O,El=new O,Al=new O,Tl=new Lt,Cl=new Lt,Rl=new Lt,$n=class i{constructor(e=new O,t=new O,n=new O){this.a=e,this.b=t,this.c=n}static getNormal(e,t,n,s){s.subVectors(n,t),Cn.subVectors(e,t),s.cross(Cn);let r=s.lengthSq();return r>0?s.multiplyScalar(1/Math.sqrt(r)):s.set(0,0,0)}static getBarycoord(e,t,n,s,r){Cn.subVectors(s,t),qn.subVectors(n,t),Sl.subVectors(e,t);let a=Cn.dot(Cn),o=Cn.dot(qn),l=Cn.dot(Sl),c=qn.dot(qn),h=qn.dot(Sl),f=a*c-o*o;if(f===0)return r.set(0,0,0),null;let d=1/f,u=(c*l-o*h)*d,p=(a*h-o*l)*d;return r.set(1-u-p,p,u)}static containsPoint(e,t,n,s){return this.getBarycoord(e,t,n,s,Yn)===null?!1:Yn.x>=0&&Yn.y>=0&&Yn.x+Yn.y<=1}static getInterpolation(e,t,n,s,r,a,o,l){return this.getBarycoord(e,t,n,s,Yn)===null?(l.x=0,l.y=0,"z"in l&&(l.z=0),"w"in l&&(l.w=0),null):(l.setScalar(0),l.addScaledVector(r,Yn.x),l.addScaledVector(a,Yn.y),l.addScaledVector(o,Yn.z),l)}static getInterpolatedAttribute(e,t,n,s,r,a){return Tl.setScalar(0),Cl.setScalar(0),Rl.setScalar(0),Tl.fromBufferAttribute(e,t),Cl.fromBufferAttribute(e,n),Rl.fromBufferAttribute(e,s),a.setScalar(0),a.addScaledVector(Tl,r.x),a.addScaledVector(Cl,r.y),a.addScaledVector(Rl,r.z),a}static isFrontFacing(e,t,n,s){return Cn.subVectors(n,t),qn.subVectors(e,t),Cn.cross(qn).dot(s)<0}set(e,t,n){return this.a.copy(e),this.b.copy(t),this.c.copy(n),this}setFromPointsAndIndices(e,t,n,s){return this.a.copy(e[t]),this.b.copy(e[n]),this.c.copy(e[s]),this}setFromAttributeAndIndices(e,t,n,s){return this.a.fromBufferAttribute(e,t),this.b.fromBufferAttribute(e,n),this.c.fromBufferAttribute(e,s),this}clone(){return new this.constructor().copy(this)}copy(e){return this.a.copy(e.a),this.b.copy(e.b),this.c.copy(e.c),this}getArea(){return Cn.subVectors(this.c,this.b),qn.subVectors(this.a,this.b),Cn.cross(qn).length()*.5}getMidpoint(e){return e.addVectors(this.a,this.b).add(this.c).multiplyScalar(1/3)}getNormal(e){return i.getNormal(this.a,this.b,this.c,e)}getPlane(e){return e.setFromCoplanarPoints(this.a,this.b,this.c)}getBarycoord(e,t){return i.getBarycoord(e,this.a,this.b,this.c,t)}getInterpolation(e,t,n,s,r){return i.getInterpolation(e,this.a,this.b,this.c,t,n,s,r)}containsPoint(e){return i.containsPoint(e,this.a,this.b,this.c)}isFrontFacing(e){return i.isFrontFacing(this.a,this.b,this.c,e)}intersectsBox(e){return e.intersectsTriangle(this)}closestPointToPoint(e,t){let n=this.a,s=this.b,r=this.c,a,o;$i.subVectors(s,n),Ki.subVectors(r,n),wl.subVectors(e,n);let l=$i.dot(wl),c=Ki.dot(wl);if(l<=0&&c<=0)return t.copy(n);El.subVectors(e,s);let h=$i.dot(El),f=Ki.dot(El);if(h>=0&&f<=h)return t.copy(s);let d=l*f-h*c;if(d<=0&&l>=0&&h<=0&&l-h>0)return a=l/(l-h),t.copy(n).addScaledVector($i,a);Al.subVectors(e,r);let u=$i.dot(Al),p=Ki.dot(Al);if(p>=0&&u<=p)return t.copy(r);let _=u*c-l*p;if(_<=0&&c>=0&&p<=0)return o=c/(c-p),t.copy(n).addScaledVector(Ki,o);let m=h*p-u*f;if(m<=0&&f-h>=0&&u-p>=0)return Nh.subVectors(r,s),o=(f-h)/(f-h+(u-p)),t.copy(s).addScaledVector(Nh,o);let g=1/(m+_+d);return a=_*g,o=d*g,t.copy(n).addScaledVector($i,a).addScaledVector(Ki,o)}equals(e){return e.a.equals(this.a)&&e.b.equals(this.b)&&e.c.equals(this.c)}},di=class{constructor(e=new O(1/0,1/0,1/0),t=new O(-1/0,-1/0,-1/0)){this.isBox3=!0,this.min=e,this.max=t}set(e,t){return this.min.copy(e),this.max.copy(t),this}setFromArray(e){this.makeEmpty();for(let t=0,n=e.length;t<n;t+=3)this.expandByPoint(Rn.fromArray(e,t));return this}setFromBufferAttribute(e){this.makeEmpty();for(let t=0,n=e.count;t<n;t++)this.expandByPoint(Rn.fromBufferAttribute(e,t));return this}setFromPoints(e){this.makeEmpty();for(let t=0,n=e.length;t<n;t++)this.expandByPoint(e[t]);return this}setFromCenterAndSize(e,t){let n=Rn.copy(t).multiplyScalar(.5);return this.min.copy(e).sub(n),this.max.copy(e).add(n),this}setFromObject(e,t=!1){return this.makeEmpty(),this.expandByObject(e,t)}clone(){return new this.constructor().copy(this)}copy(e){return this.min.copy(e.min),this.max.copy(e.max),this}makeEmpty(){return this.min.x=this.min.y=this.min.z=1/0,this.max.x=this.max.y=this.max.z=-1/0,this}isEmpty(){return this.max.x<this.min.x||this.max.y<this.min.y||this.max.z<this.min.z}getCenter(e){return this.isEmpty()?e.set(0,0,0):e.addVectors(this.min,this.max).multiplyScalar(.5)}getSize(e){return this.isEmpty()?e.set(0,0,0):e.subVectors(this.max,this.min)}expandByPoint(e){return this.min.min(e),this.max.max(e),this}expandByVector(e){return this.min.sub(e),this.max.add(e),this}expandByScalar(e){return this.min.addScalar(-e),this.max.addScalar(e),this}expandByObject(e,t=!1){e.updateWorldMatrix(!1,!1);let n=e.geometry;if(n!==void 0){let r=n.getAttribute("position");if(t===!0&&r!==void 0&&e.isInstancedMesh!==!0&&e.isBatchedMesh!==!0)for(let a=0,o=r.count;a<o;a++)e.isMesh===!0?e.getVertexPosition(a,Rn):Rn.fromBufferAttribute(r,a),Rn.applyMatrix4(e.matrixWorld),this.expandByPoint(Rn);else e.boundingBox!==void 0?(e.boundingBox===null&&e.computeBoundingBox(),Zr.copy(e.boundingBox)):(n.boundingBox===null&&n.computeBoundingBox(),Zr.copy(n.boundingBox)),Zr.applyMatrix4(e.matrixWorld),this.union(Zr)}let s=e.children;for(let r=0,a=s.length;r<a;r++)this.expandByObject(s[r],t);return this}containsPoint(e){return e.x>=this.min.x&&e.x<=this.max.x&&e.y>=this.min.y&&e.y<=this.max.y&&e.z>=this.min.z&&e.z<=this.max.z}containsBox(e){return this.min.x<=e.min.x&&e.max.x<=this.max.x&&this.min.y<=e.min.y&&e.max.y<=this.max.y&&this.min.z<=e.min.z&&e.max.z<=this.max.z}getParameter(e,t){return t.set((e.x-this.min.x)/(this.max.x-this.min.x),(e.y-this.min.y)/(this.max.y-this.min.y),(e.z-this.min.z)/(this.max.z-this.min.z))}intersectsBox(e){return e.max.x>=this.min.x&&e.min.x<=this.max.x&&e.max.y>=this.min.y&&e.min.y<=this.max.y&&e.max.z>=this.min.z&&e.min.z<=this.max.z}intersectsSphere(e){return this.clampPoint(e.center,Rn),Rn.distanceToSquared(e.center)<=e.radius*e.radius}intersectsPlane(e){let t,n;return e.normal.x>0?(t=e.normal.x*this.min.x,n=e.normal.x*this.max.x):(t=e.normal.x*this.max.x,n=e.normal.x*this.min.x),e.normal.y>0?(t+=e.normal.y*this.min.y,n+=e.normal.y*this.max.y):(t+=e.normal.y*this.max.y,n+=e.normal.y*this.min.y),e.normal.z>0?(t+=e.normal.z*this.min.z,n+=e.normal.z*this.max.z):(t+=e.normal.z*this.max.z,n+=e.normal.z*this.min.z),t<=-e.constant&&n>=-e.constant}intersectsTriangle(e){if(this.isEmpty())return!1;this.getCenter(ks),Jr.subVectors(this.max,ks),Qi.subVectors(e.a,ks),ji.subVectors(e.b,ks),es.subVectors(e.c,ks),ci.subVectors(ji,Qi),hi.subVectors(es,ji),Ei.subVectors(Qi,es);let t=[0,-ci.z,ci.y,0,-hi.z,hi.y,0,-Ei.z,Ei.y,ci.z,0,-ci.x,hi.z,0,-hi.x,Ei.z,0,-Ei.x,-ci.y,ci.x,0,-hi.y,hi.x,0,-Ei.y,Ei.x,0];return!Pl(t,Qi,ji,es,Jr)||(t=[1,0,0,0,1,0,0,0,1],!Pl(t,Qi,ji,es,Jr))?!1:($r.crossVectors(ci,hi),t=[$r.x,$r.y,$r.z],Pl(t,Qi,ji,es,Jr))}clampPoint(e,t){return t.copy(e).clamp(this.min,this.max)}distanceToPoint(e){return this.clampPoint(e,Rn).distanceTo(e)}getBoundingSphere(e){return this.isEmpty()?e.makeEmpty():(this.getCenter(e.center),e.radius=this.getSize(Rn).length()*.5),e}intersect(e){return this.min.max(e.min),this.max.min(e.max),this.isEmpty()&&this.makeEmpty(),this}union(e){return this.min.min(e.min),this.max.max(e.max),this}applyMatrix4(e){return this.isEmpty()?this:(Zn[0].set(this.min.x,this.min.y,this.min.z).applyMatrix4(e),Zn[1].set(this.min.x,this.min.y,this.max.z).applyMatrix4(e),Zn[2].set(this.min.x,this.max.y,this.min.z).applyMatrix4(e),Zn[3].set(this.min.x,this.max.y,this.max.z).applyMatrix4(e),Zn[4].set(this.max.x,this.min.y,this.min.z).applyMatrix4(e),Zn[5].set(this.max.x,this.min.y,this.max.z).applyMatrix4(e),Zn[6].set(this.max.x,this.max.y,this.min.z).applyMatrix4(e),Zn[7].set(this.max.x,this.max.y,this.max.z).applyMatrix4(e),this.setFromPoints(Zn),this)}translate(e){return this.min.add(e),this.max.add(e),this}equals(e){return e.min.equals(this.min)&&e.max.equals(this.max)}toJSON(){return{min:this.min.toArray(),max:this.max.toArray()}}fromJSON(e){return this.min.fromArray(e.min),this.max.fromArray(e.max),this}},Zn=[new O,new O,new O,new O,new O,new O,new O,new O],Rn=new O,Zr=new di,Qi=new O,ji=new O,es=new O,ci=new O,hi=new O,Ei=new O,ks=new O,Jr=new O,$r=new O,Ai=new O;function Pl(i,e,t,n,s){for(let r=0,a=i.length-3;r<=a;r+=3){Ai.fromArray(i,r);let o=s.x*Math.abs(Ai.x)+s.y*Math.abs(Ai.y)+s.z*Math.abs(Ai.z),l=e.dot(Ai),c=t.dot(Ai),h=n.dot(Ai);if(Math.max(-Math.max(l,c,h),Math.min(l,c,h))>o)return!1}return!0}var zt=new O,Kr=new Ie,sp=0,Sn=class extends Fn{constructor(e,t,n=!1){if(super(),Array.isArray(e))throw new TypeError("THREE.BufferAttribute: array should be a Typed Array.");this.isBufferAttribute=!0,Object.defineProperty(this,"id",{value:sp++}),this.name="",this.array=e,this.itemSize=t,this.count=e!==void 0?e.length/t:0,this.normalized=n,this.usage=Nu,this.updateRanges=[],this.gpuType=Nn,this.version=0,this._normalizationScale=e!==void 0?Ac(e):void 0}onUploadCallback(){}set needsUpdate(e){e===!0&&this.version++}setUsage(e){return this.usage=e,this}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}copy(e){return this.name=e.name,this.array=new e.array.constructor(e.array),this.itemSize=e.itemSize,this.count=e.count,this.normalized=e.normalized,this.usage=e.usage,this.gpuType=e.gpuType,this._normalizationScale=e._normalizationScale,this}copyAt(e,t,n){e*=this.itemSize,n*=t.itemSize;for(let s=0,r=this.itemSize;s<r;s++)this.array[e+s]=t.array[n+s];return this}copyArray(e){return this.array.set(e),this}applyMatrix3(e){if(this.itemSize===2)for(let t=0,n=this.count;t<n;t++)Kr.fromBufferAttribute(this,t),Kr.applyMatrix3(e),this.setXY(t,Kr.x,Kr.y);else if(this.itemSize===3)for(let t=0,n=this.count;t<n;t++)zt.fromBufferAttribute(this,t),zt.applyMatrix3(e),this.setXYZ(t,zt.x,zt.y,zt.z);return this}applyMatrix4(e){for(let t=0,n=this.count;t<n;t++)zt.fromBufferAttribute(this,t),zt.applyMatrix4(e),this.setXYZ(t,zt.x,zt.y,zt.z);return this}applyNormalMatrix(e){for(let t=0,n=this.count;t<n;t++)zt.fromBufferAttribute(this,t),zt.applyNormalMatrix(e),this.setXYZ(t,zt.x,zt.y,zt.z);return this}transformDirection(e){for(let t=0,n=this.count;t<n;t++)zt.fromBufferAttribute(this,t),zt.transformDirection(e),this.setXYZ(t,zt.x,zt.y,zt.z);return this}set(e,t=0){return this.array.set(e,t),this}getComponent(e,t){let n=this.array[e*this.itemSize+t];return this.normalized&&(n=this._denormalize(n)),n}setComponent(e,t,n){return this.normalized&&(n=this._normalize(n)),this.array[e*this.itemSize+t]=n,this}getX(e){let t=this.array[e*this.itemSize];return this.normalized&&(t=this._denormalize(t)),t}setX(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize]=t,this}getY(e){let t=this.array[e*this.itemSize+1];return this.normalized&&(t=this._denormalize(t)),t}setY(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize+1]=t,this}getZ(e){let t=this.array[e*this.itemSize+2];return this.normalized&&(t=this._denormalize(t)),t}setZ(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize+2]=t,this}getW(e){let t=this.array[e*this.itemSize+3];return this.normalized&&(t=this._denormalize(t)),t}setW(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize+3]=t,this}setXY(e,t,n){return e*=this.itemSize,this.normalized&&(t=this._normalize(t),n=this._normalize(n)),this.array[e+0]=t,this.array[e+1]=n,this}setXYZ(e,t,n,s){return e*=this.itemSize,this.normalized&&(t=this._normalize(t),n=this._normalize(n),s=this._normalize(s)),this.array[e+0]=t,this.array[e+1]=n,this.array[e+2]=s,this}setXYZW(e,t,n,s,r){return e*=this.itemSize,this.normalized&&(t=this._normalize(t),n=this._normalize(n),s=this._normalize(s),r=this._normalize(r)),this.array[e+0]=t,this.array[e+1]=n,this.array[e+2]=s,this.array[e+3]=r,this}onUpload(e){return this.onUploadCallback=e,this}clone(){return new this.constructor(this.array,this.itemSize).copy(this)}toJSON(){let e={itemSize:this.itemSize,type:this.array.constructor.name,array:Array.from(this.array),normalized:this.normalized};return e.name=this.name,e.usage=this.usage,e.gpuType=this.gpuType,e}dispose(){this.dispatchEvent({type:"dispose"})}_denormalize(e){let t=this._normalizationScale;return t!==void 0?Math.max(e/t,-1):qf(e,this.array)}_normalize(e){let t=this._normalizationScale;return t!==void 0?Math.round(e*t):Yf(e,this.array)}};var Js=class extends Sn{constructor(e,t,n){super(new Uint16Array(e),t,n)}};var $s=class extends Sn{constructor(e,t,n){super(new Uint32Array(e),t,n)}};var Nt=class extends Sn{constructor(e,t,n){super(new Float32Array(e),t,n)}},rp=new di,Ds=new O,Il=new O,Pi=class{constructor(e=new O,t=-1){this.isSphere=!0,this.center=e,this.radius=t}set(e,t){return this.center.copy(e),this.radius=t,this}setFromPoints(e,t){let n=this.center;t!==void 0?n.copy(t):rp.setFromPoints(e).getCenter(n);let s=0;for(let r=0,a=e.length;r<a;r++)s=Math.max(s,n.distanceToSquared(e[r]));return this.radius=Math.sqrt(s),this}copy(e){return this.center.copy(e.center),this.radius=e.radius,this}isEmpty(){return this.radius<0}makeEmpty(){return this.center.set(0,0,0),this.radius=-1,this}containsPoint(e){return e.distanceToSquared(this.center)<=this.radius*this.radius}distanceToPoint(e){return e.distanceTo(this.center)-this.radius}intersectsSphere(e){let t=this.radius+e.radius;return e.center.distanceToSquared(this.center)<=t*t}intersectsBox(e){return e.intersectsSphere(this)}intersectsPlane(e){return Math.abs(e.distanceToPoint(this.center))<=this.radius}clampPoint(e,t){let n=this.center.distanceToSquared(e);return t.copy(e),n>this.radius*this.radius&&(t.sub(this.center).normalize(),t.multiplyScalar(this.radius).add(this.center)),t}getBoundingBox(e){return this.isEmpty()?(e.makeEmpty(),e):(e.set(this.center,this.center),e.expandByScalar(this.radius),e)}applyMatrix4(e){return this.center.applyMatrix4(e),this.radius=this.radius*e.getMaxScaleOnAxis(),this}translate(e){return this.center.add(e),this}expandByPoint(e){if(this.isEmpty())return this.center.copy(e),this.radius=0,this;Ds.subVectors(e,this.center);let t=Ds.lengthSq();if(t>this.radius*this.radius){let n=Math.sqrt(t),s=(n-this.radius)*.5;this.center.addScaledVector(Ds,s/n),this.radius+=s}return this}union(e){return e.isEmpty()?this:this.isEmpty()?(this.copy(e),this):(this.center.equals(e.center)===!0?this.radius=Math.max(this.radius,e.radius):(Il.subVectors(e.center,this.center).setLength(e.radius),this.expandByPoint(Ds.copy(e.center).add(Il)),this.expandByPoint(Ds.copy(e.center).sub(Il))),this)}equals(e){return e.center.equals(this.center)&&e.radius===this.radius}clone(){return new this.constructor().copy(this)}toJSON(){return{radius:this.radius,center:this.center.toArray()}}fromJSON(e){return this.radius=e.radius,this.center.fromArray(e.center),this}},ap=0,Mn=new At,Nl=new $t,ts=new O,mn=new di,Us=new di,Xt=new O,on=class i extends Fn{constructor(){super(),this.isBufferGeometry=!0,Object.defineProperty(this,"id",{value:ap++}),this.uuid=ws(),this.name="",this.type="BufferGeometry",this.index=null,this.indirect=null,this.indirectOffset=0,this.attributes={},this.morphAttributes={},this.morphTargetsRelative=!1,this.groups=[],this.boundingBox=null,this.boundingSphere=null,this.drawRange={start:0,count:1/0},this.userData={},this._transformed=!1}getIndex(){return this.index}setIndex(e){return Array.isArray(e)?this.index=new(Hf(e)?$s:Js)(e,1):this.index=e,this}setIndirect(e,t=0){return this.indirect=e,this.indirectOffset=t,this}getIndirect(){return this.indirect}getAttribute(e){return this.attributes[e]}setAttribute(e,t){return this.attributes[e]=t,this}deleteAttribute(e){return delete this.attributes[e],this}hasAttribute(e){return this.attributes[e]!==void 0}addGroup(e,t,n=0){this.groups.push({start:e,count:t,materialIndex:n})}clearGroups(){this.groups=[]}setDrawRange(e,t){this.drawRange.start=e,this.drawRange.count=t}applyMatrix4(e){let t=this.attributes.position;t!==void 0&&(t.applyMatrix4(e),t.needsUpdate=!0);let n=this.attributes.normal;if(n!==void 0){let r=new it().getNormalMatrix(e);n.applyNormalMatrix(r),n.needsUpdate=!0}let s=this.attributes.tangent;return s!==void 0&&(s.transformDirection(e),s.needsUpdate=!0),this.boundingBox!==null&&this.computeBoundingBox(),this.boundingSphere!==null&&this.computeBoundingSphere(),this._transformed=!0,this}applyQuaternion(e){return Mn.makeRotationFromQuaternion(e),this.applyMatrix4(Mn),this}rotateX(e){return Mn.makeRotationX(e),this.applyMatrix4(Mn),this}rotateY(e){return Mn.makeRotationY(e),this.applyMatrix4(Mn),this}rotateZ(e){return Mn.makeRotationZ(e),this.applyMatrix4(Mn),this}translate(e,t,n){return Mn.makeTranslation(e,t,n),this.applyMatrix4(Mn),this}scale(e,t,n){return Mn.makeScale(e,t,n),this.applyMatrix4(Mn),this}lookAt(e){return Nl.lookAt(e),Nl.updateMatrix(),this.applyMatrix4(Nl.matrix),this}center(){return this.computeBoundingBox(),this.boundingBox.getCenter(ts).negate(),this.translate(ts.x,ts.y,ts.z),this}setFromPoints(e){let t=this.getAttribute("position");if(t===void 0){let n=[];for(let s=0,r=e.length;s<r;s++){let a=e[s];n.push(a.x,a.y,a.z||0)}this.setAttribute("position",new Nt(n,3))}else{let n=Math.min(e.length,t.count);for(let s=0;s<n;s++){let r=e[s];t.setXYZ(s,r.x,r.y,r.z||0)}e.length>t.count&&Je("BufferGeometry: Buffer size too small for points data. Use .dispose() and create a new geometry."),t.needsUpdate=!0}return this}computeBoundingBox(){this.boundingBox===null&&(this.boundingBox=new di);let e=this.attributes.position,t=this.morphAttributes.position;if(e&&e.isGLBufferAttribute){je("BufferGeometry.computeBoundingBox(): GLBufferAttribute requires a manual bounding box.",this),this.boundingBox.set(new O(-1/0,-1/0,-1/0),new O(1/0,1/0,1/0));return}if(e!==void 0){if(this.boundingBox.setFromBufferAttribute(e),t)for(let n=0,s=t.length;n<s;n++){let r=t[n];mn.setFromBufferAttribute(r),this.morphTargetsRelative?(Xt.addVectors(this.boundingBox.min,mn.min),this.boundingBox.expandByPoint(Xt),Xt.addVectors(this.boundingBox.max,mn.max),this.boundingBox.expandByPoint(Xt)):(this.boundingBox.expandByPoint(mn.min),this.boundingBox.expandByPoint(mn.max))}}else this.boundingBox.makeEmpty();(isNaN(this.boundingBox.min.x)||isNaN(this.boundingBox.min.y)||isNaN(this.boundingBox.min.z))&&je('BufferGeometry.computeBoundingBox(): Computed min/max have NaN values. The "position" attribute is likely to have NaN values.',this)}computeBoundingSphere(){this.boundingSphere===null&&(this.boundingSphere=new Pi);let e=this.attributes.position,t=this.morphAttributes.position;if(e&&e.isGLBufferAttribute){je("BufferGeometry.computeBoundingSphere(): GLBufferAttribute requires a manual bounding sphere.",this),this.boundingSphere.set(new O,1/0);return}if(e){let n=this.boundingSphere.center;if(mn.setFromBufferAttribute(e),t)for(let r=0,a=t.length;r<a;r++){let o=t[r];Us.setFromBufferAttribute(o),this.morphTargetsRelative?(Xt.addVectors(mn.min,Us.min),mn.expandByPoint(Xt),Xt.addVectors(mn.max,Us.max),mn.expandByPoint(Xt)):(mn.expandByPoint(Us.min),mn.expandByPoint(Us.max))}mn.getCenter(n);let s=0;for(let r=0,a=e.count;r<a;r++)Xt.fromBufferAttribute(e,r),s=Math.max(s,n.distanceToSquared(Xt));if(t)for(let r=0,a=t.length;r<a;r++){let o=t[r],l=this.morphTargetsRelative;for(let c=0,h=o.count;c<h;c++)Xt.fromBufferAttribute(o,c),l&&(ts.fromBufferAttribute(e,c),Xt.add(ts)),s=Math.max(s,n.distanceToSquared(Xt))}this.boundingSphere.radius=Math.sqrt(s),isNaN(this.boundingSphere.radius)&&je('BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The "position" attribute is likely to have NaN values.',this)}}computeTangents(){let e=this.index,t=this.attributes;if(e===null||t.position===void 0||t.normal===void 0||t.uv===void 0){je("BufferGeometry: .computeTangents() failed. Missing required attributes (index, position, normal or uv)");return}let n=t.position,s=t.normal,r=t.uv,a=this.getAttribute("tangent");(a===void 0||a.count!==n.count)&&(a=new Sn(new Float32Array(4*n.count),4),this.setAttribute("tangent",a));let o=[],l=[],c=new Uint8Array(n.count);for(let N=0;N<n.count;N++)o[N]=new O,l[N]=new O;let h=new O,f=new O,d=new O,u=new Ie,p=new Ie,_=new Ie,m=new O,g=new O;function b(N,C,R){c[N]=c[C]=c[R]=1,h.fromBufferAttribute(n,N),f.fromBufferAttribute(n,C),d.fromBufferAttribute(n,R),u.fromBufferAttribute(r,N),p.fromBufferAttribute(r,C),_.fromBufferAttribute(r,R),f.sub(h),d.sub(h),p.sub(u),_.sub(u);let D=1/(p.x*_.y-_.x*p.y);isFinite(D)&&(m.copy(f).multiplyScalar(_.y).addScaledVector(d,-p.y).multiplyScalar(D),g.copy(d).multiplyScalar(p.x).addScaledVector(f,-_.x).multiplyScalar(D),o[N].add(m),o[C].add(m),o[R].add(m),l[N].add(g),l[C].add(g),l[R].add(g))}let w=this.groups;w.length===0&&(w=[{start:0,count:e.count}]);for(let N=0,C=w.length;N<C;++N){let R=w[N],D=R.start,H=R.count;for(let P=D,F=D+H;P<F;P+=3)b(e.getX(P+0),e.getX(P+1),e.getX(P+2))}let S=new O,E=new O,T=new O,x=new O;function v(N){T.fromBufferAttribute(s,N),x.copy(T);let C=o[N];S.copy(C),S.sub(T.multiplyScalar(T.dot(C))).normalize(),E.crossVectors(x,C);let D=E.dot(l[N])<0?-1:1;a.setXYZW(N,S.x,S.y,S.z,D)}for(let N=0,C=n.count;N<C;++N)c[N]&&v(N);this._transformed=!0}computeVertexNormals(){let e=this.index,t=this.getAttribute("position");if(t!==void 0){let n=this.getAttribute("normal");if(n===void 0||n.count!==t.count)n=new Sn(new Float32Array(t.count*3),3),this.setAttribute("normal",n);else for(let d=0,u=n.count;d<u;d++)n.setXYZ(d,0,0,0);let s=new O,r=new O,a=new O,o=new O,l=new O,c=new O,h=new O,f=new O;if(e)for(let d=0,u=e.count;d<u;d+=3){let p=e.getX(d+0),_=e.getX(d+1),m=e.getX(d+2);s.fromBufferAttribute(t,p),r.fromBufferAttribute(t,_),a.fromBufferAttribute(t,m),h.subVectors(a,r),f.subVectors(s,r),h.cross(f),o.fromBufferAttribute(n,p),l.fromBufferAttribute(n,_),c.fromBufferAttribute(n,m),o.add(h),l.add(h),c.add(h),n.setXYZ(p,o.x,o.y,o.z),n.setXYZ(_,l.x,l.y,l.z),n.setXYZ(m,c.x,c.y,c.z)}else for(let d=0,u=t.count;d<u;d+=3)s.fromBufferAttribute(t,d+0),r.fromBufferAttribute(t,d+1),a.fromBufferAttribute(t,d+2),h.subVectors(a,r),f.subVectors(s,r),h.cross(f),n.setXYZ(d+0,h.x,h.y,h.z),n.setXYZ(d+1,h.x,h.y,h.z),n.setXYZ(d+2,h.x,h.y,h.z);this.normalizeNormals(),n.needsUpdate=!0}}normalizeNormals(){let e=this.attributes.normal;for(let t=0,n=e.count;t<n;t++)Xt.fromBufferAttribute(e,t),Xt.normalize(),e.setXYZ(t,Xt.x,Xt.y,Xt.z)}toNonIndexed(){function e(o,l){let c=o.array,h=o.itemSize,f=o.normalized,d=new c.constructor(l.length*h),u=0,p=0;for(let _=0,m=l.length;_<m;_++){o.isInterleavedBufferAttribute?u=l[_]*o.data.stride+o.offset:u=l[_]*h;for(let g=0;g<h;g++)d[p++]=c[u++]}return new Sn(d,h,f)}if(this.index===null)return Je("BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed."),this;let t=new i,n=this.index.array,s=this.attributes;for(let o in s){let l=s[o],c=e(l,n);t.setAttribute(o,c)}let r=this.morphAttributes;for(let o in r){let l=[],c=r[o];for(let h=0,f=c.length;h<f;h++){let d=c[h],u=e(d,n);l.push(u)}t.morphAttributes[o]=l}t.morphTargetsRelative=this.morphTargetsRelative;let a=this.groups;for(let o=0,l=a.length;o<l;o++){let c=a[o];t.addGroup(c.start,c.count,c.materialIndex)}return t}toJSON(){let e={metadata:{version:4.7,type:"BufferGeometry",generator:"BufferGeometry.toJSON"}};if(e.uuid=this.uuid,e.type=this.parameters!==void 0&&this._transformed===!0?"BufferGeometry":this.type,e.name=this.name,Object.keys(this.userData).length>0&&(e.userData=this.userData),this.parameters!==void 0&&this._transformed!==!0){let l=this.parameters;for(let c in l)l[c]!==void 0&&(e[c]=l[c]);return e}e.data={attributes:{}};let t=this.index;t!==null&&(e.data.index={type:t.array.constructor.name,array:Array.prototype.slice.call(t.array)});let n=this.attributes;for(let l in n){let c=n[l];e.data.attributes[l]=c.toJSON(e.data)}let s={},r=!1;for(let l in this.morphAttributes){let c=this.morphAttributes[l],h=[];for(let f=0,d=c.length;f<d;f++){let u=c[f];h.push(u.toJSON(e.data))}h.length>0&&(s[l]=h,r=!0)}r&&(e.data.morphAttributes=s,e.data.morphTargetsRelative=this.morphTargetsRelative);let a=this.groups;a.length>0&&(e.data.groups=JSON.parse(JSON.stringify(a)));let o=this.boundingSphere;return o!==null&&(e.data.boundingSphere=o.toJSON()),e}clone(){return new this.constructor().copy(this)}copy(e){this.index=null,this.attributes={},this.morphAttributes={},this.groups=[],this.boundingBox=null,this.boundingSphere=null;let t={};this.name=e.name;let n=e.index;n!==null&&this.setIndex(n.clone());let s=e.attributes;for(let c in s){let h=s[c];this.setAttribute(c,h.clone(t))}let r=e.morphAttributes;for(let c in r){let h=[],f=r[c];for(let d=0,u=f.length;d<u;d++)h.push(f[d].clone(t));this.morphAttributes[c]=h}this.morphTargetsRelative=e.morphTargetsRelative;let a=e.groups;for(let c=0,h=a.length;c<h;c++){let f=a[c];this.addGroup(f.start,f.count,f.materialIndex)}let o=e.boundingBox;o!==null&&(this.boundingBox=o.clone());let l=e.boundingSphere;return l!==null&&(this.boundingSphere=l.clone()),this.drawRange.start=e.drawRange.start,this.drawRange.count=e.drawRange.count,this.userData=e.userData,this._transformed=e._transformed,this}dispose(){this.dispatchEvent({type:"dispose"})}};var Ll=new O,op=new O,lp=new it,Pn=class{constructor(e=new O(1,0,0),t=0){this.isPlane=!0,this.normal=e,this.constant=t}set(e,t){return this.normal.copy(e),this.constant=t,this}setComponents(e,t,n,s){return this.normal.set(e,t,n),this.constant=s,this}setFromNormalAndCoplanarPoint(e,t){return this.normal.copy(e),this.constant=-t.dot(this.normal),this}setFromCoplanarPoints(e,t,n){let s=Ll.subVectors(n,t).cross(op.subVectors(e,t)).normalize();return this.setFromNormalAndCoplanarPoint(s,e),this}copy(e){return this.normal.copy(e.normal),this.constant=e.constant,this}normalize(){let e=1/this.normal.length();return this.normal.multiplyScalar(e),this.constant*=e,this}negate(){return this.constant*=-1,this.normal.negate(),this}distanceToPoint(e){return this.normal.dot(e)+this.constant}distanceToSphere(e){return this.distanceToPoint(e.center)-e.radius}projectPoint(e,t){return t.copy(e).addScaledVector(this.normal,-this.distanceToPoint(e))}intersectLine(e,t,n=!0){let s=e.delta(Ll),r=this.normal.dot(s);if(r===0)return this.distanceToPoint(e.start)===0?t.copy(e.start):null;let a=-(e.start.dot(this.normal)+this.constant)/r;return n===!0&&(a<0||a>1)?null:t.copy(e.start).addScaledVector(s,a)}intersectsLine(e){let t=this.distanceToPoint(e.start),n=this.distanceToPoint(e.end);return t<0&&n>0||n<0&&t>0}intersectsBox(e){return e.intersectsPlane(this)}intersectsSphere(e){return e.intersectsPlane(this)}coplanarPoint(e){return e.copy(this.normal).multiplyScalar(-this.constant)}applyMatrix4(e,t){let n=t||lp.getNormalMatrix(e),s=this.coplanarPoint(Ll).applyMatrix4(e),r=this.normal.applyMatrix3(n).normalize();return this.constant=-s.dot(r),this}translate(e){return this.constant-=e.dot(this.normal),this}equals(e){return e.normal.equals(this.normal)&&e.constant===this.constant}clone(){return new this.constructor().copy(this)}toJSON(){return{normal:this.normal.toArray(),constant:this.constant}}fromJSON(e){return this.normal.fromArray(e.normal),this.constant=e.constant,this}},cp=0,Bn=class extends Fn{constructor(){super(),this.isMaterial=!0,Object.defineProperty(this,"id",{value:cp++}),this.uuid=ws(),this.name="",this.type="Material",this.blending=Ms,this.side=xi,this.vertexColors=!1,this.opacity=1,this.transparent=!1,this.alphaHash=!1,this.blendSrc=ic,this.blendDst=sc,this.blendEquation=Di,this.blendSrcAlpha=null,this.blendDstAlpha=null,this.blendEquationAlpha=null,this.blendColor=new st(0,0,0),this.blendAlpha=0,this.depthFunc=as,this.depthTest=!0,this.depthWrite=!0,this.stencilWriteMask=255,this.stencilFunc=Au,this.stencilRef=0,this.stencilFuncMask=255,this.stencilFail=_a,this.stencilZFail=_a,this.stencilZPass=_a,this.stencilWrite=!1,this.clippingPlanes=null,this.clipIntersection=!1,this.clipShadows=!1,this.shadowSide=null,this.colorWrite=!0,this.precision=null,this.polygonOffset=!1,this.polygonOffsetFactor=0,this.polygonOffsetUnits=0,this.dithering=!1,this.alphaToCoverage=!1,this.premultipliedAlpha=!1,this.forceSinglePass=!1,this.allowOverride=!0,this.visible=!0,this.toneMapped=!0,this.userData={},this.version=0,this._alphaTest=0}get alphaTest(){return this._alphaTest}set alphaTest(e){this._alphaTest>0!=e>0&&this.version++,this._alphaTest=e}onBeforeRender(){}onBeforeCompile(){}customProgramCacheKey(){return this.onBeforeCompile.toString()}setValues(e){if(e!==void 0)for(let t in e){let n=e[t];if(n===void 0){Je(`Material: parameter '${t}' has value of undefined.`);continue}let s=this[t];if(s===void 0){Je(`Material: '${t}' is not a property of THREE.${this.type}.`);continue}s&&s.isColor?s.set(n):s&&s.isVector2&&n&&n.isVector2||s&&s.isEuler&&n&&n.isEuler||s&&s.isVector3&&n&&n.isVector3?s.copy(n):this[t]=n}}toJSON(e){let t=e===void 0||typeof e=="string";t&&(e={textures:{},images:{}});let n={metadata:{version:4.7,type:"Material",generator:"Material.toJSON"}};n.uuid=this.uuid,n.type=this.type,n.blending=this.blending,n.side=this.side,n.shadowSide=this.shadowSide,n.vertexColors=this.vertexColors,n.opacity=this.opacity,n.transparent=this.transparent,n.blendSrc=this.blendSrc,n.blendDst=this.blendDst,n.blendEquation=this.blendEquation,n.blendSrcAlpha=this.blendSrcAlpha,n.blendDstAlpha=this.blendDstAlpha,n.blendEquationAlpha=this.blendEquationAlpha,n.blendColor=this.blendColor.getHex(),n.blendAlpha=this.blendAlpha,n.depthFunc=this.depthFunc,n.depthTest=this.depthTest,n.depthWrite=this.depthWrite,n.colorWrite=this.colorWrite,n.clipIntersection=this.clipIntersection,n.clipShadows=this.clipShadows,n.stencilWriteMask=this.stencilWriteMask,n.stencilFunc=this.stencilFunc,n.stencilRef=this.stencilRef,n.stencilFuncMask=this.stencilFuncMask,n.stencilFail=this.stencilFail,n.stencilZFail=this.stencilZFail,n.stencilZPass=this.stencilZPass,n.stencilWrite=this.stencilWrite,n.polygonOffset=this.polygonOffset,n.polygonOffsetFactor=this.polygonOffsetFactor,n.polygonOffsetUnits=this.polygonOffsetUnits,n.dithering=this.dithering,n.alphaTest=this.alphaTest,n.alphaHash=this.alphaHash,n.alphaToCoverage=this.alphaToCoverage,n.premultipliedAlpha=this.premultipliedAlpha,n.forceSinglePass=this.forceSinglePass,n.allowOverride=this.allowOverride,n.visible=this.visible,n.toneMapped=this.toneMapped,n.name=this.name,this.color&&this.color.isColor&&(n.color=this.color.getHex()),this.roughness!==void 0&&(n.roughness=this.roughness),this.metalness!==void 0&&(n.metalness=this.metalness),this.sheen!==void 0&&(n.sheen=this.sheen),this.sheenColor&&this.sheenColor.isColor&&(n.sheenColor=this.sheenColor.getHex()),this.sheenRoughness!==void 0&&(n.sheenRoughness=this.sheenRoughness),this.emissive&&this.emissive.isColor&&(n.emissive=this.emissive.getHex()),this.emissiveIntensity!==void 0&&(n.emissiveIntensity=this.emissiveIntensity),this.specular&&this.specular.isColor&&(n.specular=this.specular.getHex()),this.specularIntensity!==void 0&&(n.specularIntensity=this.specularIntensity),this.specularColor&&this.specularColor.isColor&&(n.specularColor=this.specularColor.getHex()),this.shininess!==void 0&&(n.shininess=this.shininess),this.clearcoat!==void 0&&(n.clearcoat=this.clearcoat),this.clearcoatRoughness!==void 0&&(n.clearcoatRoughness=this.clearcoatRoughness),this.diffuseRoughness!==void 0&&(n.diffuseRoughness=this.diffuseRoughness),this.diffuseRoughnessMap&&this.diffuseRoughnessMap.isTexture&&(n.diffuseRoughnessMap=this.diffuseRoughnessMap.toJSON(e).uuid),this.clearcoatMap&&this.clearcoatMap.isTexture&&(n.clearcoatMap=this.clearcoatMap.toJSON(e).uuid),this.clearcoatRoughnessMap&&this.clearcoatRoughnessMap.isTexture&&(n.clearcoatRoughnessMap=this.clearcoatRoughnessMap.toJSON(e).uuid),this.clearcoatNormalMap&&this.clearcoatNormalMap.isTexture&&(n.clearcoatNormalMap=this.clearcoatNormalMap.toJSON(e).uuid,n.clearcoatNormalScale=this.clearcoatNormalScale.toArray()),this.sheenColorMap&&this.sheenColorMap.isTexture&&(n.sheenColorMap=this.sheenColorMap.toJSON(e).uuid),this.sheenRoughnessMap&&this.sheenRoughnessMap.isTexture&&(n.sheenRoughnessMap=this.sheenRoughnessMap.toJSON(e).uuid),this.dispersion!==void 0&&(n.dispersion=this.dispersion),this.retroreflectivity!==void 0&&(n.retroreflectivity=this.retroreflectivity),this.iridescence!==void 0&&(n.iridescence=this.iridescence),this.iridescenceIOR!==void 0&&(n.iridescenceIOR=this.iridescenceIOR),this.iridescenceThicknessMinimum!==void 0&&(n.iridescenceThicknessMinimum=this.iridescenceThicknessMinimum),this.iridescenceThicknessMaximum!==void 0&&(n.iridescenceThicknessMaximum=this.iridescenceThicknessMaximum),this.iridescenceMap&&this.iridescenceMap.isTexture&&(n.iridescenceMap=this.iridescenceMap.toJSON(e).uuid),this.iridescenceThicknessMap&&this.iridescenceThicknessMap.isTexture&&(n.iridescenceThicknessMap=this.iridescenceThicknessMap.toJSON(e).uuid),this.anisotropy!==void 0&&(n.anisotropy=this.anisotropy),this.anisotropyRotation!==void 0&&(n.anisotropyRotation=this.anisotropyRotation),this.anisotropyMap&&this.anisotropyMap.isTexture&&(n.anisotropyMap=this.anisotropyMap.toJSON(e).uuid),this.map&&this.map.isTexture&&(n.map=this.map.toJSON(e).uuid),this.matcap&&this.matcap.isTexture&&(n.matcap=this.matcap.toJSON(e).uuid),this.alphaMap&&this.alphaMap.isTexture&&(n.alphaMap=this.alphaMap.toJSON(e).uuid),this.lightMap&&this.lightMap.isTexture&&(n.lightMap=this.lightMap.toJSON(e).uuid,n.lightMapIntensity=this.lightMapIntensity),this.aoMap&&this.aoMap.isTexture&&(n.aoMap=this.aoMap.toJSON(e).uuid,n.aoMapIntensity=this.aoMapIntensity),this.bumpMap&&this.bumpMap.isTexture&&(n.bumpMap=this.bumpMap.toJSON(e).uuid,n.bumpScale=this.bumpScale),this.normalMap&&this.normalMap.isTexture&&(n.normalMap=this.normalMap.toJSON(e).uuid,n.normalMapType=this.normalMapType,n.normalScale=this.normalScale.toArray()),this.displacementMap&&this.displacementMap.isTexture&&(n.displacementMap=this.displacementMap.toJSON(e).uuid,n.displacementScale=this.displacementScale,n.displacementBias=this.displacementBias),this.roughnessMap&&this.roughnessMap.isTexture&&(n.roughnessMap=this.roughnessMap.toJSON(e).uuid),this.metalnessMap&&this.metalnessMap.isTexture&&(n.metalnessMap=this.metalnessMap.toJSON(e).uuid),this.emissiveMap&&this.emissiveMap.isTexture&&(n.emissiveMap=this.emissiveMap.toJSON(e).uuid),this.specularMap&&this.specularMap.isTexture&&(n.specularMap=this.specularMap.toJSON(e).uuid),this.specularIntensityMap&&this.specularIntensityMap.isTexture&&(n.specularIntensityMap=this.specularIntensityMap.toJSON(e).uuid),this.specularColorMap&&this.specularColorMap.isTexture&&(n.specularColorMap=this.specularColorMap.toJSON(e).uuid),this.envMap&&this.envMap.isTexture&&(n.envMap=this.envMap.toJSON(e).uuid,this.combine!==void 0&&(n.combine=this.combine)),this.envMapRotation!==void 0&&(n.envMapRotation=this.envMapRotation.toArray()),this.envMapIntensity!==void 0&&(n.envMapIntensity=this.envMapIntensity),this.reflectivity!==void 0&&(n.reflectivity=this.reflectivity),this.refractionRatio!==void 0&&(n.refractionRatio=this.refractionRatio),this.gradientMap&&this.gradientMap.isTexture&&(n.gradientMap=this.gradientMap.toJSON(e).uuid),this.transmission!==void 0&&(n.transmission=this.transmission),this.transmissionMap&&this.transmissionMap.isTexture&&(n.transmissionMap=this.transmissionMap.toJSON(e).uuid),this.thickness!==void 0&&(n.thickness=this.thickness),this.thicknessMap&&this.thicknessMap.isTexture&&(n.thicknessMap=this.thicknessMap.toJSON(e).uuid),this.attenuationDistance!==void 0&&(n.attenuationDistance=this.attenuationDistance),this.attenuationColor!==void 0&&(n.attenuationColor=this.attenuationColor.getHex()),this.size!==void 0&&(n.size=this.size),this.sizeAttenuation!==void 0&&(n.sizeAttenuation=this.sizeAttenuation),Array.isArray(this.clippingPlanes)&&this.clippingPlanes.length>0&&(n.clippingPlanes=this.clippingPlanes.map(r=>r.toJSON())),this.rotation!==void 0&&(n.rotation=this.rotation),this.depthPacking!==void 0&&(n.depthPacking=this.depthPacking),this.linewidth!==void 0&&(n.linewidth=this.linewidth),this.linecap!==void 0&&(n.linecap=this.linecap),this.linejoin!==void 0&&(n.linejoin=this.linejoin),this.dashSize!==void 0&&(n.dashSize=this.dashSize),this.gapSize!==void 0&&(n.gapSize=this.gapSize),this.scale!==void 0&&(n.scale=this.scale),this.wireframe!==void 0&&(n.wireframe=this.wireframe),this.wireframeLinewidth!==void 0&&(n.wireframeLinewidth=this.wireframeLinewidth),this.wireframeLinecap!==void 0&&(n.wireframeLinecap=this.wireframeLinecap),this.wireframeLinejoin!==void 0&&(n.wireframeLinejoin=this.wireframeLinejoin),this.flatShading!==void 0&&(n.flatShading=this.flatShading),this.fog!==void 0&&(n.fog=this.fog),Object.keys(this.userData).length>0&&(n.userData=this.userData);function s(r){let a=[];for(let o in r){let l=r[o];delete l.metadata,a.push(l)}return a}if(t){let r=s(e.textures),a=s(e.images);r.length>0&&(n.textures=r),a.length>0&&(n.images=a)}return n}fromJSON(e,t){if(e.uuid!==void 0&&(this.uuid=e.uuid),e.name!==void 0&&(this.name=e.name),e.color!==void 0&&this.color!==void 0&&this.color.setHex(e.color),e.roughness!==void 0&&(this.roughness=e.roughness),e.metalness!==void 0&&(this.metalness=e.metalness),e.sheen!==void 0&&(this.sheen=e.sheen),e.sheenColor!==void 0&&(this.sheenColor=new st().setHex(e.sheenColor)),e.sheenRoughness!==void 0&&(this.sheenRoughness=e.sheenRoughness),e.emissive!==void 0&&this.emissive!==void 0&&this.emissive.setHex(e.emissive),e.specular!==void 0&&this.specular!==void 0&&this.specular.setHex(e.specular),e.specularIntensity!==void 0&&(this.specularIntensity=e.specularIntensity),e.specularColor!==void 0&&this.specularColor!==void 0&&this.specularColor.setHex(e.specularColor),e.shininess!==void 0&&(this.shininess=e.shininess),e.clearcoat!==void 0&&(this.clearcoat=e.clearcoat),e.clearcoatRoughness!==void 0&&(this.clearcoatRoughness=e.clearcoatRoughness),e.diffuseRoughness!==void 0&&(this.diffuseRoughness=e.diffuseRoughness),e.dispersion!==void 0&&(this.dispersion=e.dispersion),e.retroreflectivity!==void 0&&(this.retroreflectivity=e.retroreflectivity),e.iridescence!==void 0&&(this.iridescence=e.iridescence),e.iridescenceIOR!==void 0&&(this.iridescenceIOR=e.iridescenceIOR),e.iridescenceThicknessMinimum!==void 0&&(this.iridescenceThicknessMinimum=e.iridescenceThicknessMinimum),e.iridescenceThicknessMaximum!==void 0&&(this.iridescenceThicknessMaximum=e.iridescenceThicknessMaximum),e.iridescenceThicknessRange!==void 0&&(this.iridescenceThicknessMinimum=e.iridescenceThicknessRange[0],this.iridescenceThicknessMaximum=e.iridescenceThicknessRange[1]),e.transmission!==void 0&&(this.transmission=e.transmission),e.thickness!==void 0&&(this.thickness=e.thickness),e.attenuationDistance!==void 0&&(this.attenuationDistance=e.attenuationDistance),e.attenuationColor!==void 0&&this.attenuationColor!==void 0&&this.attenuationColor.setHex(e.attenuationColor),e.anisotropy!==void 0&&(this.anisotropy=e.anisotropy),e.anisotropyRotation!==void 0&&(this.anisotropyRotation=e.anisotropyRotation),e.fog!==void 0&&(this.fog=e.fog),e.flatShading!==void 0&&(this.flatShading=e.flatShading),e.blending!==void 0&&(this.blending=e.blending),e.combine!==void 0&&(this.combine=e.combine),e.side!==void 0&&(this.side=e.side),e.shadowSide!==void 0&&(this.shadowSide=e.shadowSide),e.opacity!==void 0&&(this.opacity=e.opacity),e.transparent!==void 0&&(this.transparent=e.transparent),e.alphaTest!==void 0&&(this.alphaTest=e.alphaTest),e.alphaHash!==void 0&&(this.alphaHash=e.alphaHash),e.depthFunc!==void 0&&(this.depthFunc=e.depthFunc),e.depthTest!==void 0&&(this.depthTest=e.depthTest),e.depthWrite!==void 0&&(this.depthWrite=e.depthWrite),e.colorWrite!==void 0&&(this.colorWrite=e.colorWrite),e.clippingPlanes!==void 0&&(this.clippingPlanes=e.clippingPlanes.map(n=>new Pn().fromJSON(n))),e.clipIntersection!==void 0&&(this.clipIntersection=e.clipIntersection),e.clipShadows!==void 0&&(this.clipShadows=e.clipShadows),e.depthPacking!==void 0&&(this.depthPacking=e.depthPacking),e.blendSrc!==void 0&&(this.blendSrc=e.blendSrc),e.blendDst!==void 0&&(this.blendDst=e.blendDst),e.blendEquation!==void 0&&(this.blendEquation=e.blendEquation),e.blendSrcAlpha!==void 0&&(this.blendSrcAlpha=e.blendSrcAlpha),e.blendDstAlpha!==void 0&&(this.blendDstAlpha=e.blendDstAlpha),e.blendEquationAlpha!==void 0&&(this.blendEquationAlpha=e.blendEquationAlpha),e.blendColor!==void 0&&this.blendColor!==void 0&&this.blendColor.setHex(e.blendColor),e.blendAlpha!==void 0&&(this.blendAlpha=e.blendAlpha),e.stencilWriteMask!==void 0&&(this.stencilWriteMask=e.stencilWriteMask),e.stencilFunc!==void 0&&(this.stencilFunc=e.stencilFunc),e.stencilRef!==void 0&&(this.stencilRef=e.stencilRef),e.stencilFuncMask!==void 0&&(this.stencilFuncMask=e.stencilFuncMask),e.stencilFail!==void 0&&(this.stencilFail=e.stencilFail),e.stencilZFail!==void 0&&(this.stencilZFail=e.stencilZFail),e.stencilZPass!==void 0&&(this.stencilZPass=e.stencilZPass),e.stencilWrite!==void 0&&(this.stencilWrite=e.stencilWrite),e.wireframe!==void 0&&(this.wireframe=e.wireframe),e.wireframeLinewidth!==void 0&&(this.wireframeLinewidth=e.wireframeLinewidth),e.wireframeLinecap!==void 0&&(this.wireframeLinecap=e.wireframeLinecap),e.wireframeLinejoin!==void 0&&(this.wireframeLinejoin=e.wireframeLinejoin),e.rotation!==void 0&&(this.rotation=e.rotation),e.linewidth!==void 0&&(this.linewidth=e.linewidth),e.linecap!==void 0&&(this.linecap=e.linecap),e.linejoin!==void 0&&(this.linejoin=e.linejoin),e.dashSize!==void 0&&(this.dashSize=e.dashSize),e.gapSize!==void 0&&(this.gapSize=e.gapSize),e.scale!==void 0&&(this.scale=e.scale),e.polygonOffset!==void 0&&(this.polygonOffset=e.polygonOffset),e.polygonOffsetFactor!==void 0&&(this.polygonOffsetFactor=e.polygonOffsetFactor),e.polygonOffsetUnits!==void 0&&(this.polygonOffsetUnits=e.polygonOffsetUnits),e.dithering!==void 0&&(this.dithering=e.dithering),e.alphaToCoverage!==void 0&&(this.alphaToCoverage=e.alphaToCoverage),e.premultipliedAlpha!==void 0&&(this.premultipliedAlpha=e.premultipliedAlpha),e.forceSinglePass!==void 0&&(this.forceSinglePass=e.forceSinglePass),e.allowOverride!==void 0&&(this.allowOverride=e.allowOverride),e.visible!==void 0&&(this.visible=e.visible),e.toneMapped!==void 0&&(this.toneMapped=e.toneMapped),e.userData!==void 0&&(this.userData=e.userData),e.vertexColors!==void 0&&(typeof e.vertexColors=="number"?this.vertexColors=e.vertexColors>0:this.vertexColors=e.vertexColors),e.size!==void 0&&(this.size=e.size),e.sizeAttenuation!==void 0&&(this.sizeAttenuation=e.sizeAttenuation),e.map!==void 0&&(this.map=t[e.map]||null),e.matcap!==void 0&&(this.matcap=t[e.matcap]||null),e.alphaMap!==void 0&&(this.alphaMap=t[e.alphaMap]||null),e.bumpMap!==void 0&&(this.bumpMap=t[e.bumpMap]||null),e.bumpScale!==void 0&&(this.bumpScale=e.bumpScale),e.normalMap!==void 0&&(this.normalMap=t[e.normalMap]||null),e.normalMapType!==void 0&&(this.normalMapType=e.normalMapType),e.normalScale!==void 0){let n=e.normalScale;Array.isArray(n)===!1&&(n=[n,n]),this.normalScale=new Ie().fromArray(n)}return e.displacementMap!==void 0&&(this.displacementMap=t[e.displacementMap]||null),e.displacementScale!==void 0&&(this.displacementScale=e.displacementScale),e.displacementBias!==void 0&&(this.displacementBias=e.displacementBias),e.roughnessMap!==void 0&&(this.roughnessMap=t[e.roughnessMap]||null),e.metalnessMap!==void 0&&(this.metalnessMap=t[e.metalnessMap]||null),e.emissiveMap!==void 0&&(this.emissiveMap=t[e.emissiveMap]||null),e.emissiveIntensity!==void 0&&(this.emissiveIntensity=e.emissiveIntensity),e.specularMap!==void 0&&(this.specularMap=t[e.specularMap]||null),e.specularIntensityMap!==void 0&&(this.specularIntensityMap=t[e.specularIntensityMap]||null),e.specularColorMap!==void 0&&(this.specularColorMap=t[e.specularColorMap]||null),e.envMap!==void 0&&(this.envMap=t[e.envMap]||null),e.envMapRotation!==void 0&&this.envMapRotation.fromArray(e.envMapRotation),e.envMapIntensity!==void 0&&(this.envMapIntensity=e.envMapIntensity),e.reflectivity!==void 0&&(this.reflectivity=e.reflectivity),e.refractionRatio!==void 0&&(this.refractionRatio=e.refractionRatio),e.lightMap!==void 0&&(this.lightMap=t[e.lightMap]||null),e.lightMapIntensity!==void 0&&(this.lightMapIntensity=e.lightMapIntensity),e.aoMap!==void 0&&(this.aoMap=t[e.aoMap]||null),e.aoMapIntensity!==void 0&&(this.aoMapIntensity=e.aoMapIntensity),e.gradientMap!==void 0&&(this.gradientMap=t[e.gradientMap]||null),e.clearcoatMap!==void 0&&(this.clearcoatMap=t[e.clearcoatMap]||null),e.clearcoatRoughnessMap!==void 0&&(this.clearcoatRoughnessMap=t[e.clearcoatRoughnessMap]||null),e.clearcoatNormalMap!==void 0&&(this.clearcoatNormalMap=t[e.clearcoatNormalMap]||null),e.clearcoatNormalScale!==void 0&&(this.clearcoatNormalScale=new Ie().fromArray(e.clearcoatNormalScale)),e.diffuseRoughnessMap!==void 0&&(this.diffuseRoughnessMap=t[e.diffuseRoughnessMap]||null),e.iridescenceMap!==void 0&&(this.iridescenceMap=t[e.iridescenceMap]||null),e.iridescenceThicknessMap!==void 0&&(this.iridescenceThicknessMap=t[e.iridescenceThicknessMap]||null),e.transmissionMap!==void 0&&(this.transmissionMap=t[e.transmissionMap]||null),e.thicknessMap!==void 0&&(this.thicknessMap=t[e.thicknessMap]||null),e.anisotropyMap!==void 0&&(this.anisotropyMap=t[e.anisotropyMap]||null),e.sheenColorMap!==void 0&&(this.sheenColorMap=t[e.sheenColorMap]||null),e.sheenRoughnessMap!==void 0&&(this.sheenRoughnessMap=t[e.sheenRoughnessMap]||null),this}clone(){return new this.constructor().copy(this)}copy(e){this.name=e.name,this.blending=e.blending,this.side=e.side,this.vertexColors=e.vertexColors,this.opacity=e.opacity,this.transparent=e.transparent,this.blendSrc=e.blendSrc,this.blendDst=e.blendDst,this.blendEquation=e.blendEquation,this.blendSrcAlpha=e.blendSrcAlpha,this.blendDstAlpha=e.blendDstAlpha,this.blendEquationAlpha=e.blendEquationAlpha,this.blendColor.copy(e.blendColor),this.blendAlpha=e.blendAlpha,this.depthFunc=e.depthFunc,this.depthTest=e.depthTest,this.depthWrite=e.depthWrite,this.stencilWriteMask=e.stencilWriteMask,this.stencilFunc=e.stencilFunc,this.stencilRef=e.stencilRef,this.stencilFuncMask=e.stencilFuncMask,this.stencilFail=e.stencilFail,this.stencilZFail=e.stencilZFail,this.stencilZPass=e.stencilZPass,this.stencilWrite=e.stencilWrite;let t=e.clippingPlanes,n=null;if(t!==null){let s=t.length;n=new Array(s);for(let r=0;r!==s;++r)n[r]=t[r].clone()}return this.clippingPlanes=n,this.clipIntersection=e.clipIntersection,this.clipShadows=e.clipShadows,this.shadowSide=e.shadowSide,this.colorWrite=e.colorWrite,this.precision=e.precision,this.polygonOffset=e.polygonOffset,this.polygonOffsetFactor=e.polygonOffsetFactor,this.polygonOffsetUnits=e.polygonOffsetUnits,this.dithering=e.dithering,this.alphaTest=e.alphaTest,this.alphaHash=e.alphaHash,this.alphaToCoverage=e.alphaToCoverage,this.premultipliedAlpha=e.premultipliedAlpha,this.forceSinglePass=e.forceSinglePass,this.allowOverride=e.allowOverride,this.visible=e.visible,this.toneMapped=e.toneMapped,this.userData=JSON.parse(JSON.stringify(e.userData)),this}dispose(){this.dispatchEvent({type:"dispose"})}set needsUpdate(e){e===!0&&this.version++}};var Jn=new O,kl=new O,Qr=new O,jr=new O,Ks=class{constructor(e=new O,t=new O(0,0,-1)){this.origin=e,this.direction=t}set(e,t){return this.origin.copy(e),this.direction.copy(t),this}copy(e){return this.origin.copy(e.origin),this.direction.copy(e.direction),this}at(e,t){return t.copy(this.origin).addScaledVector(this.direction,e)}lookAt(e){return this.direction.copy(e).sub(this.origin).normalize(),this}recast(e){return this.origin.copy(this.at(e,Jn)),this}closestPointToPoint(e,t){t.subVectors(e,this.origin);let n=t.dot(this.direction);return n<0?t.copy(this.origin):t.copy(this.origin).addScaledVector(this.direction,n)}distanceToPoint(e){return Math.sqrt(this.distanceSqToPoint(e))}distanceSqToPoint(e){let t=Jn.subVectors(e,this.origin).dot(this.direction);return t<0?this.origin.distanceToSquared(e):(Jn.copy(this.origin).addScaledVector(this.direction,t),Jn.distanceToSquared(e))}distanceSqToSegment(e,t,n,s){kl.copy(e).add(t).multiplyScalar(.5),Qr.copy(t).sub(e).normalize(),jr.copy(this.origin).sub(kl);let r=e.distanceTo(t)*.5,a=-this.direction.dot(Qr),o=jr.dot(this.direction),l=-jr.dot(Qr),c=jr.lengthSq(),h=Math.abs(1-a*a),f,d,u,p;if(h>0)if(f=a*l-o,d=a*o-l,p=r*h,f>=0)if(d>=-p)if(d<=p){let _=1/h;f*=_,d*=_,u=f*(f+a*d+2*o)+d*(a*f+d+2*l)+c}else d=r,f=Math.max(0,-(a*d+o)),u=-f*f+d*(d+2*l)+c;else d=-r,f=Math.max(0,-(a*d+o)),u=-f*f+d*(d+2*l)+c;else d<=-p?(f=Math.max(0,-(-a*r+o)),d=f>0?-r:Math.min(Math.max(-r,-l),r),u=-f*f+d*(d+2*l)+c):d<=p?(f=0,d=Math.min(Math.max(-r,-l),r),u=d*(d+2*l)+c):(f=Math.max(0,-(a*r+o)),d=f>0?r:Math.min(Math.max(-r,-l),r),u=-f*f+d*(d+2*l)+c);else d=a>0?-r:r,f=Math.max(0,-(a*d+o)),u=-f*f+d*(d+2*l)+c;return n&&n.copy(this.origin).addScaledVector(this.direction,f),s&&s.copy(kl).addScaledVector(Qr,d),u}intersectSphere(e,t){if(e.radius<0)return null;Jn.subVectors(e.center,this.origin);let n=Jn.dot(this.direction),s=Jn.dot(Jn)-n*n,r=e.radius*e.radius;if(s>r)return null;let a=Math.sqrt(r-s),o=n-a,l=n+a;return l<0?null:o<0?this.at(l,t):this.at(o,t)}intersectsSphere(e){return e.radius<0?!1:this.distanceSqToPoint(e.center)<=e.radius*e.radius}distanceToPlane(e){let t=e.normal.dot(this.direction);if(t===0)return e.distanceToPoint(this.origin)===0?0:null;let n=-(this.origin.dot(e.normal)+e.constant)/t;return n>=0?n:null}intersectPlane(e,t){let n=this.distanceToPlane(e);return n===null?null:this.at(n,t)}intersectsPlane(e){let t=e.distanceToPoint(this.origin);return t===0||e.normal.dot(this.direction)*t<0}intersectBox(e,t){let n,s,r,a,o,l,c=1/this.direction.x,h=1/this.direction.y,f=1/this.direction.z,d=this.origin;return c>=0?(n=(e.min.x-d.x)*c,s=(e.max.x-d.x)*c):(n=(e.max.x-d.x)*c,s=(e.min.x-d.x)*c),h>=0?(r=(e.min.y-d.y)*h,a=(e.max.y-d.y)*h):(r=(e.max.y-d.y)*h,a=(e.min.y-d.y)*h),n>a||r>s||((r>n||isNaN(n))&&(n=r),(a<s||isNaN(s))&&(s=a),f>=0?(o=(e.min.z-d.z)*f,l=(e.max.z-d.z)*f):(o=(e.max.z-d.z)*f,l=(e.min.z-d.z)*f),n>l||o>s)||((o>n||n!==n)&&(n=o),(l<s||s!==s)&&(s=l),s<0)?null:this.at(n>=0?n:s,t)}intersectsBox(e){return this.intersectBox(e,Jn)!==null}intersectTriangle(e,t,n,s,r){let a=this.origin,o=this.direction,l=o.x,c=o.y,h=o.z,f=e.x-a.x,d=e.y-a.y,u=e.z-a.z,p=t.x-a.x,_=t.y-a.y,m=t.z-a.z,g=n.x-a.x,b=n.y-a.y,w=n.z-a.z,S=Math.abs(l),E=Math.abs(c),T=Math.abs(h),x,v,N,C,R,D,H,P,F,q,G,ue;if(S>=E&&S>=T?(N=l,D=f,F=p,ue=g,l>=0?(x=c,v=h,C=d,R=u,H=_,P=m,q=b,G=w):(x=h,v=c,C=u,R=d,H=m,P=_,q=w,G=b)):E>=T?(N=c,D=d,F=_,ue=b,c>=0?(x=h,v=l,C=u,R=f,H=m,P=p,q=w,G=g):(x=l,v=h,C=f,R=u,H=p,P=m,q=g,G=w)):(N=h,D=u,F=m,ue=w,h>=0?(x=l,v=c,C=f,R=d,H=p,P=_,q=g,G=b):(x=c,v=l,C=d,R=f,H=_,P=p,q=b,G=g)),N===0)return null;let z=x/N,ee=v/N,$=1/N,Y=C-z*D,oe=R-ee*D,V=H-z*F,de=P-ee*F,Q=q-z*ue,te=G-ee*ue,ie=Q*de-te*V,_e=Y*te-oe*Q,Ve=V*oe-de*Y;if(s){if(ie<0||_e<0||Ve<0)return null}else if((ie<0||_e<0||Ve<0)&&(ie>0||_e>0||Ve>0))return null;let ze=ie+_e+Ve;if(ze===0)return null;let Ne=$*(ie*D+_e*F+Ve*ue);return(ze>0?Ne<0:Ne>0)?null:this.at(Ne/ze,r)}applyMatrix4(e){return this.origin.applyMatrix4(e),this.direction.transformDirection(e),this}equals(e){return e.origin.equals(this.origin)&&e.direction.equals(this.direction)}clone(){return new this.constructor().copy(this)}},Da=class extends Bn{constructor(e){super(),this.isMeshBasicMaterial=!0,this.type="MeshBasicMaterial",this.color=new st(16777215),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new ei,this.combine=rc,this.reflectivity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.specularMap=e.specularMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapRotation.copy(e.envMapRotation),this.combine=e.combine,this.reflectivity=e.reflectivity,this.refractionRatio=e.refractionRatio,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.fog=e.fog,this}},Lh=new At,Ti=new Ks,ea=new Pi,kh=new O,ta=new O,na=new O,ia=new O,Dl=new O,sa=new O,Dh=new O,ra=new O,dn=class extends $t{constructor(e=new on,t=new Da){super(),this.isMesh=!0,this.type="Mesh",this.geometry=e,this.material=t,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.count=1,this.updateMorphTargets()}copy(e,t){return super.copy(e,t),e.morphTargetInfluences!==void 0?this.morphTargetInfluences=e.morphTargetInfluences.slice():this.morphTargetInfluences=void 0,e.morphTargetDictionary!==void 0?this.morphTargetDictionary=Object.assign({},e.morphTargetDictionary):this.morphTargetDictionary=void 0,this.material=Array.isArray(e.material)?e.material.slice():e.material,this.geometry=e.geometry,this}updateMorphTargets(){let t=this.geometry.morphAttributes,n=Object.keys(t);if(n.length>0){let s=t[n[0]];if(s!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let r=0,a=s.length;r<a;r++){let o=s[r].name||String(r);this.morphTargetInfluences.push(0),this.morphTargetDictionary[o]=r}}}}getVertexPosition(e,t){let n=this.geometry,s=n.attributes.position,r=n.morphAttributes.position,a=n.morphTargetsRelative;t.fromBufferAttribute(s,e);let o=this.morphTargetInfluences;if(r&&o){sa.set(0,0,0);for(let l=0,c=r.length;l<c;l++){let h=o[l],f=r[l];h!==0&&(Dl.fromBufferAttribute(f,e),a?sa.addScaledVector(Dl,h):sa.addScaledVector(Dl.sub(t),h))}t.add(sa)}return t}intersectsFrustum(e){return e.intersectsObject(this)}raycast(e,t){let n=this.geometry,s=this.material,r=this.matrixWorld;s!==void 0&&(n.boundingSphere===null&&n.computeBoundingSphere(),ea.copy(n.boundingSphere),ea.applyMatrix4(r),Ti.copy(e.ray).recast(e.near),!(ea.containsPoint(Ti.origin)===!1&&(Ti.intersectSphere(ea,kh)===null||Ti.origin.distanceToSquared(kh)>(e.far-e.near)**2))&&(Lh.copy(r).invert(),Ti.copy(e.ray).applyMatrix4(Lh),!(n.boundingBox!==null&&Ti.intersectsBox(n.boundingBox)===!1)&&this._computeIntersections(e,t,Ti)))}_computeIntersections(e,t,n){let s,r=this.geometry,a=this.material,o=r.index,l=r.attributes.position,c=r.attributes.uv,h=r.attributes.uv1,f=r.attributes.normal,d=r.groups,u=r.drawRange;if(o!==null)if(Array.isArray(a))for(let p=0,_=d.length;p<_;p++){let m=d[p],g=a[m.materialIndex],b=Math.max(m.start,u.start),w=Math.min(o.count,Math.min(m.start+m.count,u.start+u.count));for(let S=b,E=w;S<E;S+=3){let T=o.getX(S),x=o.getX(S+1),v=o.getX(S+2);s=aa(this,g,e,n,c,h,f,T,x,v),s&&(s.faceIndex=Math.floor(S/3),s.face.materialIndex=m.materialIndex,t.push(s))}}else{let p=Math.max(0,u.start),_=Math.min(o.count,u.start+u.count);for(let m=p,g=_;m<g;m+=3){let b=o.getX(m),w=o.getX(m+1),S=o.getX(m+2);s=aa(this,a,e,n,c,h,f,b,w,S),s&&(s.faceIndex=Math.floor(m/3),t.push(s))}}else if(l!==void 0)if(Array.isArray(a))for(let p=0,_=d.length;p<_;p++){let m=d[p],g=a[m.materialIndex],b=Math.max(m.start,u.start),w=Math.min(l.count,Math.min(m.start+m.count,u.start+u.count));for(let S=b,E=w;S<E;S+=3){let T=S,x=S+1,v=S+2;s=aa(this,g,e,n,c,h,f,T,x,v),s&&(s.faceIndex=Math.floor(S/3),s.face.materialIndex=m.materialIndex,t.push(s))}}else{let p=Math.max(0,u.start),_=Math.min(l.count,u.start+u.count);for(let m=p,g=_;m<g;m+=3){let b=m,w=m+1,S=m+2;s=aa(this,a,e,n,c,h,f,b,w,S),s&&(s.faceIndex=Math.floor(m/3),t.push(s))}}}};function hp(i,e,t,n,s,r,a,o){let l;if(e.side===ln?l=n.intersectTriangle(a,r,s,!0,o):l=n.intersectTriangle(s,r,a,e.side===xi,o),l===null)return null;ra.copy(o),ra.applyMatrix4(i.matrixWorld);let c=t.ray.origin.distanceTo(ra);return c<t.near||c>t.far?null:{distance:c,point:ra.clone(),object:i}}function aa(i,e,t,n,s,r,a,o,l,c){i.getVertexPosition(o,ta),i.getVertexPosition(l,na),i.getVertexPosition(c,ia);let h=hp(i,e,t,n,ta,na,ia,Dh);if(h){let f=new O;$n.getBarycoord(Dh,ta,na,ia,f),s&&(h.uv=$n.getInterpolatedAttribute(s,o,l,c,f,new Ie)),r&&(h.uv1=$n.getInterpolatedAttribute(r,o,l,c,f,new Ie)),a&&(h.normal=$n.getInterpolatedAttribute(a,o,l,c,f,new O),h.normal.dot(n.direction)>0&&h.normal.multiplyScalar(-1));let d={a:o,b:l,c,normal:new O,materialIndex:0};$n.getNormal(ta,na,ia,d.normal),h.face=d,h.barycoord=f}return h}var Ua=class extends un{constructor(e=null,t=1,n=1,s,r,a,o,l,c=qt,h=qt,f,d){super(null,a,o,l,c,h,s,r,f,d),this.isDataTexture=!0,this.image={data:e,width:t,height:n},this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}};var Ci=new Pi,up=new Ie(.5,.5),oa=new O,fi=class{constructor(e=new Pn,t=new Pn,n=new Pn,s=new Pn,r=new Pn,a=new Pn){this.planes=[e,t,n,s,r,a]}set(e,t,n,s,r,a){let o=this.planes;return o[0].copy(e),o[1].copy(t),o[2].copy(n),o[3].copy(s),o[4].copy(r),o[5].copy(a),this}copy(e){let t=this.planes;for(let n=0;n<6;n++)t[n].copy(e.planes[n]);return this}setFromProjectionMatrix(e,t=bn,n=!1){let s=this.planes,r=e.elements,a=r[0],o=r[1],l=r[2],c=r[3],h=r[4],f=r[5],d=r[6],u=r[7],p=r[8],_=r[9],m=r[10],g=r[11],b=r[12],w=r[13],S=r[14],E=r[15];if(s[0].setComponents(c-a,u-h,g-p,E-b).normalize(),s[1].setComponents(c+a,u+h,g+p,E+b).normalize(),s[2].setComponents(c+o,u+f,g+_,E+w).normalize(),s[3].setComponents(c-o,u-f,g-_,E-w).normalize(),n)s[4].setComponents(l,d,m,S).normalize(),s[5].setComponents(c-l,u-d,g-m,E-S).normalize();else if(s[4].setComponents(c-l,u-d,g-m,E-S).normalize(),t===bn)s[5].setComponents(c+l,u+d,g+m,E+S).normalize();else if(t===os)s[5].setComponents(l,d,m,S).normalize();else throw new Error("THREE.Frustum.setFromProjectionMatrix(): Invalid coordinate system: "+t);return this}intersectsObject(e){if(e.boundingSphere!==void 0)e.boundingSphere===null&&e.computeBoundingSphere(),Ci.copy(e.boundingSphere).applyMatrix4(e.matrixWorld);else{let t=e.geometry;t.boundingSphere===null&&t.computeBoundingSphere(),Ci.copy(t.boundingSphere).applyMatrix4(e.matrixWorld)}return this.intersectsSphere(Ci)}intersectsSprite(e){Ci.center.set(0,0,0);let t=up.distanceTo(e.center);return Ci.radius=.7071067811865476+t,Ci.applyMatrix4(e.matrixWorld),this.intersectsSphere(Ci)}intersectsSphere(e){let t=this.planes,n=e.center,s=-e.radius;for(let r=0;r<6;r++)if(t[r].distanceToPoint(n)<s)return!1;return!0}intersectsBox(e){let t=this.planes;for(let n=0;n<6;n++){let s=t[n];if(oa.x=s.normal.x>0?e.max.x:e.min.x,oa.y=s.normal.y>0?e.max.y:e.min.y,oa.z=s.normal.z>0?e.max.z:e.min.z,s.distanceToPoint(oa)<0)return!1}return!0}containsPoint(e){let t=this.planes;for(let n=0;n<6;n++)if(t[n].distanceToPoint(e)<0)return!1;return!0}clone(){return new this.constructor().copy(this)}},Uh=new At,Fa=class i{constructor(){this.coordinateSystem=bn,this._frustums=[],this._count=0}setFromArrayCamera(e){let t=e.cameras,n=this._frustums;for(let s=0;s<t.length;s++){let r=t[s];Uh.multiplyMatrices(r.projectionMatrix,r.matrixWorldInverse),n[s]===void 0&&(n[s]=new fi),n[s].setFromProjectionMatrix(Uh,r.coordinateSystem,r.reversedDepth)}return this._count=t.length,this}getFrustum(e){return this._frustums[e]}intersectsObject(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsObject(e))return!0;return!1}intersectsSprite(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsSprite(e))return!0;return!1}intersectsSphere(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsSphere(e))return!0;return!1}intersectsBox(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsBox(e))return!0;return!1}containsPoint(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].containsPoint(e))return!0;return!1}copy(e){this.coordinateSystem=e.coordinateSystem;let t=this._frustums,n=e._frustums;for(let s=0;s<e._count;s++)t[s]===void 0&&(t[s]=new fi),t[s].copy(n[s]);return this._count=e._count,this}clone(){return new i().copy(this)}};var Ii=class extends Bn{constructor(e){super(),this.isLineBasicMaterial=!0,this.type="LineBasicMaterial",this.color=new st(16777215),this.map=null,this.linewidth=1,this.linecap="round",this.linejoin="round",this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.linewidth=e.linewidth,this.linecap=e.linecap,this.linejoin=e.linejoin,this.fog=e.fog,this}},Oa=new O,Ba=new O,Fh=new At,Fs=new Ks,la=new Pi,Ul=new O,Oh=new O,za=class extends $t{constructor(e=new on,t=new Ii){super(),this.isLine=!0,this.type="Line",this.geometry=e,this.material=t,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.updateMorphTargets()}copy(e,t){return super.copy(e,t),e.morphTargetInfluences!==void 0?this.morphTargetInfluences=e.morphTargetInfluences.slice():this.morphTargetInfluences=void 0,e.morphTargetDictionary!==void 0?this.morphTargetDictionary=Object.assign({},e.morphTargetDictionary):this.morphTargetDictionary=void 0,this.material=Array.isArray(e.material)?e.material.slice():e.material,this.geometry=e.geometry,this}computeLineDistances(){let e=this.geometry;if(e.index===null){let t=e.attributes.position,n=[0];for(let s=1,r=t.count;s<r;s++)Oa.fromBufferAttribute(t,s-1),Ba.fromBufferAttribute(t,s),n[s]=n[s-1],n[s]+=Oa.distanceTo(Ba);e.setAttribute("lineDistance",new Nt(n,1))}else Je("Line.computeLineDistances(): Computation only possible with non-indexed BufferGeometry.");return this}intersectsFrustum(e){return e.intersectsObject(this)}raycast(e,t){let n=this.geometry,s=this.matrixWorld,r=e.params.Line.threshold,a=n.drawRange;if(n.boundingSphere===null&&n.computeBoundingSphere(),la.copy(n.boundingSphere),la.applyMatrix4(s),la.radius+=r,e.ray.intersectsSphere(la)===!1)return;Fh.copy(s).invert(),Fs.copy(e.ray).applyMatrix4(Fh);let o=r/((this.scale.x+this.scale.y+this.scale.z)/3),l=o*o,c=this.isLineSegments?2:1,h=n.index,d=n.attributes.position;if(h!==null){let u=Math.max(0,a.start),p=Math.min(h.count,a.start+a.count);for(let _=u,m=p-1;_<m;_+=c){let g=h.getX(_),b=h.getX(_+1),w=ca(this,e,Fs,l,g,b,_);w&&t.push(w)}if(this.isLineLoop){let _=h.getX(p-1),m=h.getX(u),g=ca(this,e,Fs,l,_,m,p-1);g&&t.push(g)}}else{let u=Math.max(0,a.start),p=Math.min(d.count,a.start+a.count);for(let _=u,m=p-1;_<m;_+=c){let g=ca(this,e,Fs,l,_,_+1,_);g&&t.push(g)}if(this.isLineLoop){let _=ca(this,e,Fs,l,p-1,u,p-1);_&&t.push(_)}}}updateMorphTargets(){let t=this.geometry.morphAttributes,n=Object.keys(t);if(n.length>0){let s=t[n[0]];if(s!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let r=0,a=s.length;r<a;r++){let o=s[r].name||String(r);this.morphTargetInfluences.push(0),this.morphTargetDictionary[o]=r}}}}};function ca(i,e,t,n,s,r,a){let o=i.geometry.attributes.position;if(Oa.fromBufferAttribute(o,s),Ba.fromBufferAttribute(o,r),t.distanceSqToSegment(Oa,Ba,Ul,Oh)>n)return;Ul.applyMatrix4(i.matrixWorld);let c=e.ray.origin.distanceTo(Ul);if(!(c<e.near||c>e.far))return{distance:c,point:Oh.clone().applyMatrix4(i.matrixWorld),index:a,face:null,faceIndex:null,barycoord:null,object:i}}var Bh=new O,zh=new O,us=class extends za{constructor(e,t){super(e,t),this.isLineSegments=!0,this.type="LineSegments"}computeLineDistances(){let e=this.geometry;if(e.index===null){let t=e.attributes.position,n=[];for(let s=0,r=t.count;s<r;s+=2)Bh.fromBufferAttribute(t,s),zh.fromBufferAttribute(t,s+1),n[s]=s===0?0:n[s-1],n[s+1]=n[s]+Bh.distanceTo(zh);e.setAttribute("lineDistance",new Nt(n,1))}else Je("LineSegments.computeLineDistances(): Computation only possible with non-indexed BufferGeometry.");return this}};var Qs=class extends un{constructor(e=[],t=Ui,n,s,r,a,o,l,c,h){super(e,t,n,s,r,a,o,l,c,h),this.isCubeTexture=!0,this.flipY=!1}get images(){return this.image}set images(e){this.image=e}};var ti=class extends un{constructor(e,t,n=In,s,r,a,o=qt,l=qt,c,h=jn,f=1){if(h!==jn&&h!==ii)throw new Error("THREE.DepthTexture: format must be either THREE.DepthFormat or THREE.DepthStencilFormat");let d={width:e,height:t,depth:f};super(d,s,r,a,o,l,h,n,c),this.isDepthTexture=!0,this.flipY=!1,this.generateMipmaps=!1,this.compareFunction=null}copy(e){return super.copy(e),this.source=new cs(Object.assign({},e.image)),this.compareFunction=e.compareFunction,this}toJSON(e){let t=super.toJSON(e);return t.compareFunction=this.compareFunction,t}},js=class extends ti{constructor(e,t=In,n=Ui,s,r,a=qt,o=qt,l,c=jn){let h={width:e,height:e,depth:1},f=[h,h,h,h,h,h];super(e,e,t,n,s,r,a,o,l,c),this.image=f,this.isCubeDepthTexture=!0,this.isCubeTexture=!0}get images(){return this.image}set images(e){this.image=e}},er=class extends un{constructor(e=null){super(),this.sourceTexture=e,this.isExternalTexture=!0}copy(e){return super.copy(e),this.sourceTexture=e.sourceTexture,this}},ds=class i extends on{constructor(e=1,t=1,n=1,s=1,r=1,a=1){super(),this.type="BoxGeometry",this.parameters={width:e,height:t,depth:n,widthSegments:s,heightSegments:r,depthSegments:a};let o=this;s=Math.floor(s),r=Math.floor(r),a=Math.floor(a);let l=[],c=[],h=[],f=[],d=0,u=0;p("z","y","x",-1,-1,n,t,e,a,r,0),p("z","y","x",1,-1,n,t,-e,a,r,1),p("x","z","y",1,1,e,n,t,s,a,2),p("x","z","y",1,-1,e,n,-t,s,a,3),p("x","y","z",1,-1,e,t,n,s,r,4),p("x","y","z",-1,-1,e,t,-n,s,r,5),this.setIndex(l),this.setAttribute("position",new Nt(c,3)),this.setAttribute("normal",new Nt(h,3)),this.setAttribute("uv",new Nt(f,2));function p(_,m,g,b,w,S,E,T,x,v,N){let C=S/x,R=E/v,D=S/2,H=E/2,P=T/2,F=x+1,q=v+1,G=0,ue=0,z=new O;for(let ee=0;ee<q;ee++){let $=ee*R-H;for(let Y=0;Y<F;Y++){let oe=Y*C-D;z[_]=oe*b,z[m]=$*w,z[g]=P,c.push(z.x,z.y,z.z),z[_]=0,z[m]=0,z[g]=T>0?1:-1,h.push(z.x,z.y,z.z),f.push(Y/x),f.push(1-ee/v),G+=1}}for(let ee=0;ee<v;ee++)for(let $=0;$<x;$++){let Y=d+$+F*ee,oe=d+$+F*(ee+1),V=d+($+1)+F*(ee+1),de=d+($+1)+F*ee;l.push(Y,oe,de),l.push(oe,V,de),ue+=6}o.addGroup(u,ue,N),u+=ue,d+=G}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new i(e.width,e.height,e.depth,e.widthSegments,e.heightSegments,e.depthSegments)}};var tr=class i extends on{constructor(e=1,t=32,n=0,s=Math.PI*2){super(),this.type="CircleGeometry",this.parameters={radius:e,segments:t,thetaStart:n,thetaLength:s},t=Math.max(3,t);let r=[],a=[],o=[],l=[],c=new O,h=new Ie;a.push(0,0,0),o.push(0,0,1),l.push(.5,.5);for(let f=0,d=3;f<=t;f++,d+=3){let u=n+f/t*s;c.x=e*Math.cos(u),c.y=e*Math.sin(u),a.push(c.x,c.y,c.z),o.push(0,0,1),h.x=(a[d]/e+1)/2,h.y=(a[d+1]/e+1)/2,l.push(h.x,h.y)}for(let f=1;f<=t;f++)r.push(f,f+1,0);this.setIndex(r),this.setAttribute("position",new Nt(a,3)),this.setAttribute("normal",new Nt(o,3)),this.setAttribute("uv",new Nt(l,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new i(e.radius,e.segments,e.thetaStart,e.thetaLength)}};var ha=new O,ua=new O,Fl=new O,da=new $n,nr=class extends on{constructor(e=null,t=1){if(super(),this.type="EdgesGeometry",this.parameters={geometry:e,thresholdAngle:t},e!==null){let s=Math.pow(10,4),r=Math.cos(ya*t),a=e.getIndex(),o=e.getAttribute("position"),l=a?a.count:o.count,c=[0,0,0],h=["a","b","c"],f=new Array(3),d=new Map,u=[];for(let p=0;p<l;p+=3){a?(c[0]=a.getX(p),c[1]=a.getX(p+1),c[2]=a.getX(p+2)):(c[0]=p,c[1]=p+1,c[2]=p+2);let{a:_,b:m,c:g}=da;if(_.fromBufferAttribute(o,c[0]),m.fromBufferAttribute(o,c[1]),g.fromBufferAttribute(o,c[2]),da.getNormal(Fl),f[0]=`${Math.round(_.x*s)},${Math.round(_.y*s)},${Math.round(_.z*s)}`,f[1]=`${Math.round(m.x*s)},${Math.round(m.y*s)},${Math.round(m.z*s)}`,f[2]=`${Math.round(g.x*s)},${Math.round(g.y*s)},${Math.round(g.z*s)}`,!(f[0]===f[1]||f[1]===f[2]||f[2]===f[0]))for(let b=0;b<3;b++){let w=(b+1)%3,S=f[b],E=f[w],T=da[h[b]],x=da[h[w]],v=`${S}_${E}`,N=`${E}_${S}`,C=d.get(N);C?(Fl.dot(C.normal)<=r&&(u.push(T.x,T.y,T.z),u.push(x.x,x.y,x.z)),d.set(N,null)):d.has(v)||d.set(v,{index0:c[b],index1:c[w],normal:Fl.clone()})}}for(let p of d.values())if(p){let{index0:_,index1:m}=p;ha.fromBufferAttribute(o,_),ua.fromBufferAttribute(o,m),u.push(ha.x,ha.y,ha.z),u.push(ua.x,ua.y,ua.z)}this.setAttribute("position",new Nt(u,3))}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}},xn=class{constructor(){this.type="Curve",this.arcLengthDivisions=200,this.needsUpdate=!1,this.cacheArcLengths=null}getPoint(){Je("Curve: .getPoint() not implemented.")}getPointAt(e,t){let n=this.getUtoTmapping(e);return this.getPoint(n,t)}getPoints(e=5){let t=[];for(let n=0;n<=e;n++)t.push(this.getPoint(n/e));return t}getSpacedPoints(e=5){let t=[];for(let n=0;n<=e;n++)t.push(this.getPointAt(n/e));return t}getLength(){let e=this.getLengths();return e[e.length-1]}getLengths(e=this.arcLengthDivisions){if(this.cacheArcLengths&&this.cacheArcLengths.length===e+1&&!this.needsUpdate)return this.cacheArcLengths;this.needsUpdate=!1;let t=[],n,s=this.getPoint(0),r=0;t.push(0);for(let a=1;a<=e;a++)n=this.getPoint(a/e),r+=n.distanceTo(s),t.push(r),s=n;return this.cacheArcLengths=t,t}updateArcLengths(){this.needsUpdate=!0,this.getLengths()}getUtoTmapping(e,t=null){let n=this.getLengths(),s=0,r=n.length,a;t?a=t:a=e*n[r-1];let o=0,l=r-1,c;for(;o<=l;)if(s=Math.floor(o+(l-o)/2),c=n[s]-a,c<0)o=s+1;else if(c>0)l=s-1;else{l=s;break}if(s=l,n[s]===a)return s/(r-1);let h=n[s],d=n[s+1]-h,u=(a-h)/d;return(s+u)/(r-1)}getTangent(e,t){let s=e-1e-4,r=e+1e-4;s<0&&(s=0),r>1&&(r=1);let a=this.getPoint(s),o=this.getPoint(r),l=t||(a.isVector2?new Ie:new O);return l.copy(o).sub(a).normalize(),l}getTangentAt(e,t){let n=this.getUtoTmapping(e);return this.getTangent(n,t)}computeFrenetFrames(e,t=!1){let n=new O,s=[],r=[],a=[],o=new O,l=new At;for(let u=0;u<=e;u++){let p=u/e;s[u]=this.getTangentAt(p,new O)}r[0]=new O,a[0]=new O;let c=Number.MAX_VALUE,h=Math.abs(s[0].x),f=Math.abs(s[0].y),d=Math.abs(s[0].z);h<=c&&(c=h,n.set(1,0,0)),f<=c&&(c=f,n.set(0,1,0)),d<=c&&n.set(0,0,1),o.crossVectors(s[0],n).normalize(),r[0].crossVectors(s[0],o),a[0].crossVectors(s[0],r[0]);for(let u=1;u<=e;u++){if(r[u]=r[u-1].clone(),a[u]=a[u-1].clone(),o.crossVectors(s[u-1],s[u]),o.length()>Number.EPSILON){o.normalize();let p=Math.acos(ft(s[u-1].dot(s[u]),-1,1));r[u].applyMatrix4(l.makeRotationAxis(o,p))}a[u].crossVectors(s[u],r[u])}if(t===!0){let u=Math.acos(ft(r[0].dot(r[e]),-1,1));u/=e,s[0].dot(o.crossVectors(r[0],r[e]))>0&&(u=-u);for(let p=1;p<=e;p++)r[p].applyMatrix4(l.makeRotationAxis(s[p],u*p)),a[p].crossVectors(s[p],r[p])}return{tangents:s,normals:r,binormals:a}}clone(){return new this.constructor().copy(this)}copy(e){return this.arcLengthDivisions=e.arcLengthDivisions,this.cacheArcLengths=null,this}toJSON(){let e={metadata:{version:4.7,type:"Curve",generator:"Curve.toJSON"}};return e.arcLengthDivisions=this.arcLengthDivisions,e.type=this.type,e}fromJSON(e){return this.arcLengthDivisions=e.arcLengthDivisions,this.cacheArcLengths=null,this}},fs=class extends xn{constructor(e=0,t=0,n=1,s=1,r=0,a=Math.PI*2,o=!1,l=0){super(),this.isEllipseCurve=!0,this.type="EllipseCurve",this.aX=e,this.aY=t,this.xRadius=n,this.yRadius=s,this.aStartAngle=r,this.aEndAngle=a,this.aClockwise=o,this.aRotation=l}getPoint(e,t=new Ie){let n=t,s=Math.PI*2,r=this.aEndAngle-this.aStartAngle,a=Math.abs(r)<Number.EPSILON;for(;r<0;)r+=s;for(;r>s;)r-=s;r<Number.EPSILON&&(a?r=0:r=s),this.aClockwise===!0&&!a&&(r===s?r=-s:r=r-s);let o=this.aStartAngle+e*r,l=this.aX+this.xRadius*Math.cos(o),c=this.aY+this.yRadius*Math.sin(o);if(this.aRotation!==0){let h=Math.cos(this.aRotation),f=Math.sin(this.aRotation),d=l-this.aX,u=c-this.aY;l=d*h-u*f+this.aX,c=d*f+u*h+this.aY}return n.set(l,c)}copy(e){return super.copy(e),this.aX=e.aX,this.aY=e.aY,this.xRadius=e.xRadius,this.yRadius=e.yRadius,this.aStartAngle=e.aStartAngle,this.aEndAngle=e.aEndAngle,this.aClockwise=e.aClockwise,this.aRotation=e.aRotation,this}toJSON(){let e=super.toJSON();return e.aX=this.aX,e.aY=this.aY,e.xRadius=this.xRadius,e.yRadius=this.yRadius,e.aStartAngle=this.aStartAngle,e.aEndAngle=this.aEndAngle,e.aClockwise=this.aClockwise,e.aRotation=this.aRotation,e}fromJSON(e){return super.fromJSON(e),this.aX=e.aX,this.aY=e.aY,this.xRadius=e.xRadius,this.yRadius=e.yRadius,this.aStartAngle=e.aStartAngle,this.aEndAngle=e.aEndAngle,this.aClockwise=e.aClockwise,this.aRotation=e.aRotation,this}},Va=class extends fs{constructor(e,t,n,s,r,a){super(e,t,n,n,s,r,a),this.isArcCurve=!0,this.type="ArcCurve"}};function Tc(){let i=0,e=0,t=0,n=0;function s(r,a,o,l){i=r,e=o,t=-3*r+3*a-2*o-l,n=2*r-2*a+o+l}return{initCatmullRom:function(r,a,o,l,c){s(a,o,c*(o-r),c*(l-a))},initNonuniformCatmullRom:function(r,a,o,l,c,h,f){let d=(a-r)/c-(o-r)/(c+h)+(o-a)/h,u=(o-a)/h-(l-a)/(h+f)+(l-o)/f;d*=h,u*=h,s(a,o,d,u)},calc:function(r){let a=r*r,o=a*r;return i+e*r+t*a+n*o}}}var Vh=new O,Gh=new O,Ol=new Tc,Bl=new Tc,zl=new Tc,Ga=class extends xn{constructor(e=[],t=!1,n="centripetal",s=.5){super(),this.isCatmullRomCurve3=!0,this.type="CatmullRomCurve3",this.points=e,this.closed=t,this.curveType=n,this.tension=s}getPoint(e,t=new O){let n=t,s=this.points,r=s.length,a=(r-(this.closed?0:1))*e,o=Math.floor(a),l=a-o;this.closed?o+=o>0?0:(Math.floor(Math.abs(o)/r)+1)*r:l===0&&o===r-1&&(o=r-2,l=1);let c,h;this.closed||o>0?c=s[(o-1)%r]:(Gh.subVectors(s[0],s[1]).add(s[0]),c=Gh);let f=s[o%r],d=s[(o+1)%r];if(this.closed||o+2<r?h=s[(o+2)%r]:(Vh.subVectors(s[r-1],s[r-2]).add(s[r-1]),h=Vh),this.curveType==="centripetal"||this.curveType==="chordal"){let u=this.curveType==="chordal"?.5:.25,p=Math.pow(c.distanceToSquared(f),u),_=Math.pow(f.distanceToSquared(d),u),m=Math.pow(d.distanceToSquared(h),u);_<1e-4&&(_=1),p<1e-4&&(p=_),m<1e-4&&(m=_),Ol.initNonuniformCatmullRom(c.x,f.x,d.x,h.x,p,_,m),Bl.initNonuniformCatmullRom(c.y,f.y,d.y,h.y,p,_,m),zl.initNonuniformCatmullRom(c.z,f.z,d.z,h.z,p,_,m)}else this.curveType==="catmullrom"&&(Ol.initCatmullRom(c.x,f.x,d.x,h.x,this.tension),Bl.initCatmullRom(c.y,f.y,d.y,h.y,this.tension),zl.initCatmullRom(c.z,f.z,d.z,h.z,this.tension));return n.set(Ol.calc(l),Bl.calc(l),zl.calc(l)),n}copy(e){super.copy(e),this.points=[];for(let t=0,n=e.points.length;t<n;t++){let s=e.points[t];this.points.push(s.clone())}return this.closed=e.closed,this.curveType=e.curveType,this.tension=e.tension,this}toJSON(){let e=super.toJSON();e.points=[];for(let t=0,n=this.points.length;t<n;t++){let s=this.points[t];e.points.push(s.toArray())}return e.closed=this.closed,e.curveType=this.curveType,e.tension=this.tension,e}fromJSON(e){super.fromJSON(e),this.points=[];for(let t=0,n=e.points.length;t<n;t++){let s=e.points[t];this.points.push(new O().fromArray(s))}return this.closed=e.closed,this.curveType=e.curveType,this.tension=e.tension,this}};function Hh(i,e,t,n,s){let r=(n-e)*.5,a=(s-t)*.5,o=i*i,l=i*o;return(2*t-2*n+r+a)*l+(-3*t+3*n-2*r-a)*o+r*i+t}function dp(i,e){let t=1-i;return t*t*e}function fp(i,e){return 2*(1-i)*i*e}function pp(i,e){return i*i*e}function zs(i,e,t,n){return dp(i,e)+fp(i,t)+pp(i,n)}function mp(i,e){let t=1-i;return t*t*t*e}function gp(i,e){let t=1-i;return 3*t*t*i*e}function xp(i,e){return 3*(1-i)*i*i*e}function vp(i,e){return i*i*i*e}function Vs(i,e,t,n,s){return mp(i,e)+gp(i,t)+xp(i,n)+vp(i,s)}var ir=class extends xn{constructor(e=new Ie,t=new Ie,n=new Ie,s=new Ie){super(),this.isCubicBezierCurve=!0,this.type="CubicBezierCurve",this.v0=e,this.v1=t,this.v2=n,this.v3=s}getPoint(e,t=new Ie){let n=t,s=this.v0,r=this.v1,a=this.v2,o=this.v3;return n.set(Vs(e,s.x,r.x,a.x,o.x),Vs(e,s.y,r.y,a.y,o.y)),n}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this.v3.copy(e.v3),this}toJSON(){let e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e.v3=this.v3.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this.v3.fromArray(e.v3),this}},Ha=class extends xn{constructor(e=new O,t=new O,n=new O,s=new O){super(),this.isCubicBezierCurve3=!0,this.type="CubicBezierCurve3",this.v0=e,this.v1=t,this.v2=n,this.v3=s}getPoint(e,t=new O){let n=t,s=this.v0,r=this.v1,a=this.v2,o=this.v3;return n.set(Vs(e,s.x,r.x,a.x,o.x),Vs(e,s.y,r.y,a.y,o.y),Vs(e,s.z,r.z,a.z,o.z)),n}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this.v3.copy(e.v3),this}toJSON(){let e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e.v3=this.v3.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this.v3.fromArray(e.v3),this}},sr=class extends xn{constructor(e=new Ie,t=new Ie){super(),this.isLineCurve=!0,this.type="LineCurve",this.v1=e,this.v2=t}getPoint(e,t=new Ie){let n=t;return e===1?n.copy(this.v2):(n.copy(this.v2).sub(this.v1),n.multiplyScalar(e).add(this.v1)),n}getPointAt(e,t){return this.getPoint(e,t)}getTangent(e,t=new Ie){return t.subVectors(this.v2,this.v1).normalize()}getTangentAt(e,t){return this.getTangent(e,t)}copy(e){return super.copy(e),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){let e=super.toJSON();return e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}},Wa=class extends xn{constructor(e=new O,t=new O){super(),this.isLineCurve3=!0,this.type="LineCurve3",this.v1=e,this.v2=t}getPoint(e,t=new O){let n=t;return e===1?n.copy(this.v2):(n.copy(this.v2).sub(this.v1),n.multiplyScalar(e).add(this.v1)),n}getPointAt(e,t){return this.getPoint(e,t)}getTangent(e,t=new O){return t.subVectors(this.v2,this.v1).normalize()}getTangentAt(e,t){return this.getTangent(e,t)}copy(e){return super.copy(e),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){let e=super.toJSON();return e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}},rr=class extends xn{constructor(e=new Ie,t=new Ie,n=new Ie){super(),this.isQuadraticBezierCurve=!0,this.type="QuadraticBezierCurve",this.v0=e,this.v1=t,this.v2=n}getPoint(e,t=new Ie){let n=t,s=this.v0,r=this.v1,a=this.v2;return n.set(zs(e,s.x,r.x,a.x),zs(e,s.y,r.y,a.y)),n}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){let e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}},Xa=class extends xn{constructor(e=new O,t=new O,n=new O){super(),this.isQuadraticBezierCurve3=!0,this.type="QuadraticBezierCurve3",this.v0=e,this.v1=t,this.v2=n}getPoint(e,t=new O){let n=t,s=this.v0,r=this.v1,a=this.v2;return n.set(zs(e,s.x,r.x,a.x),zs(e,s.y,r.y,a.y),zs(e,s.z,r.z,a.z)),n}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){let e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}},ar=class extends xn{constructor(e=[]){super(),this.isSplineCurve=!0,this.type="SplineCurve",this.points=e}getPoint(e,t=new Ie){let n=t,s=this.points,r=(s.length-1)*e,a=Math.floor(r),o=r-a,l=s[a===0?a:a-1],c=s[a],h=s[a>s.length-2?s.length-1:a+1],f=s[a>s.length-3?s.length-1:a+2];return n.set(Hh(o,l.x,c.x,h.x,f.x),Hh(o,l.y,c.y,h.y,f.y)),n}copy(e){super.copy(e),this.points=[];for(let t=0,n=e.points.length;t<n;t++){let s=e.points[t];this.points.push(s.clone())}return this}toJSON(){let e=super.toJSON();e.points=[];for(let t=0,n=this.points.length;t<n;t++){let s=this.points[t];e.points.push(s.toArray())}return e}fromJSON(e){super.fromJSON(e),this.points=[];for(let t=0,n=e.points.length;t<n;t++){let s=e.points[t];this.points.push(new Ie().fromArray(s))}return this}},ql=Object.freeze({__proto__:null,ArcCurve:Va,CatmullRomCurve3:Ga,CubicBezierCurve:ir,CubicBezierCurve3:Ha,EllipseCurve:fs,LineCurve:sr,LineCurve3:Wa,QuadraticBezierCurve:rr,QuadraticBezierCurve3:Xa,SplineCurve:ar}),qa=class extends xn{constructor(){super(),this.type="CurvePath",this.curves=[],this.autoClose=!1,this.cacheLengths=null}add(e){this.curves.push(e)}closePath(){let e=this.curves[0].getPoint(0),t=this.curves[this.curves.length-1].getPoint(1);if(!e.equals(t)){let n=e.isVector2===!0?"LineCurve":"LineCurve3";this.curves.push(new ql[n](t,e))}return this}getPoint(e,t){let n=e*this.getLength(),s=this.getCurveLengths(),r=0;for(;r<s.length;){if(s[r]>=n){let a=s[r]-n,o=this.curves[r],l=o.getLength(),c=l===0?0:1-a/l;return o.getPointAt(c,t)}r++}return null}getLength(){let e=this.getCurveLengths();return e[e.length-1]}updateArcLengths(){this.needsUpdate=!0,this.cacheLengths=null,this.getCurveLengths()}getCurveLengths(){if(this.cacheLengths&&this.cacheLengths.length===this.curves.length)return this.cacheLengths;let e=[],t=0;for(let n=0,s=this.curves.length;n<s;n++)t+=this.curves[n].getLength(),e.push(t);return this.cacheLengths=e,e}getSpacedPoints(e=40){let t=[];for(let n=0;n<=e;n++)t.push(this.getPoint(n/e));return this.autoClose&&t.push(t[0]),t}getPoints(e=12){let t=[],n;for(let s=0,r=this.curves;s<r.length;s++){let a=r[s],o=a.isEllipseCurve?e*2:a.isLineCurve||a.isLineCurve3?1:a.isSplineCurve?e*a.points.length:e,l=a.getPoints(o);for(let c=0;c<l.length;c++){let h=l[c];n&&n.equals(h)||(t.push(h),n=h)}}return this.autoClose&&t.length>1&&!t[t.length-1].equals(t[0])&&t.push(t[0]),t}copy(e){super.copy(e),this.curves=[];for(let t=0,n=e.curves.length;t<n;t++){let s=e.curves[t];this.curves.push(s.clone())}return this.autoClose=e.autoClose,this.cacheLengths=null,this}toJSON(){let e=super.toJSON();e.autoClose=this.autoClose,e.curves=[];for(let t=0,n=this.curves.length;t<n;t++){let s=this.curves[t];e.curves.push(s.toJSON())}return e}fromJSON(e){super.fromJSON(e),this.autoClose=e.autoClose,this.curves=[];for(let t=0,n=e.curves.length;t<n;t++){let s=e.curves[t];this.curves.push(new ql[s.type]().fromJSON(s))}return this.cacheLengths=null,this}},or=class extends qa{constructor(e){super(),this.type="Path",this.currentPoint=new Ie,e&&this.setFromPoints(e)}setFromPoints(e){this.moveTo(e[0].x,e[0].y);for(let t=1,n=e.length;t<n;t++)this.lineTo(e[t].x,e[t].y);return this}moveTo(e,t){return this.currentPoint.set(e,t),this}lineTo(e,t){let n=new sr(this.currentPoint.clone(),new Ie(e,t));return this.curves.push(n),this.currentPoint.set(e,t),this}quadraticCurveTo(e,t,n,s){let r=new rr(this.currentPoint.clone(),new Ie(e,t),new Ie(n,s));return this.curves.push(r),this.currentPoint.set(n,s),this}bezierCurveTo(e,t,n,s,r,a){let o=new ir(this.currentPoint.clone(),new Ie(e,t),new Ie(n,s),new Ie(r,a));return this.curves.push(o),this.currentPoint.set(r,a),this}splineThru(e){let t=[this.currentPoint.clone()].concat(e),n=new ar(t);return this.curves.push(n),this.currentPoint.copy(e[e.length-1]),this}arc(e,t,n,s,r,a){let o=this.currentPoint.x,l=this.currentPoint.y;return this.absarc(e+o,t+l,n,s,r,a),this}absarc(e,t,n,s,r,a){return this.absellipse(e,t,n,n,s,r,a),this}ellipse(e,t,n,s,r,a,o,l){let c=this.currentPoint.x,h=this.currentPoint.y;return this.absellipse(e+c,t+h,n,s,r,a,o,l),this}absellipse(e,t,n,s,r,a,o,l){let c=new fs(e,t,n,s,r,a,o,l);if(this.curves.length>0){let f=c.getPoint(0);f.equals(this.currentPoint)||this.lineTo(f.x,f.y)}this.curves.push(c);let h=c.getPoint(1);return this.currentPoint.copy(h),this}copy(e){return super.copy(e),this.currentPoint.copy(e.currentPoint),this}toJSON(){let e=super.toJSON();return e.currentPoint=this.currentPoint.toArray(),e}fromJSON(e){return super.fromJSON(e),this.currentPoint.fromArray(e.currentPoint),this}},ps=class extends or{constructor(e){super(e),this.uuid=ws(),this.type="Shape",this.holes=[]}getPointsHoles(e){let t=[];for(let n=0,s=this.holes.length;n<s;n++)t[n]=this.holes[n].getPoints(e);return t}extractPoints(e){return{shape:this.getPoints(e),holes:this.getPointsHoles(e)}}copy(e){super.copy(e),this.holes=[];for(let t=0,n=e.holes.length;t<n;t++){let s=e.holes[t];this.holes.push(s.clone())}return this}toJSON(){let e=super.toJSON();e.uuid=this.uuid,e.holes=[];for(let t=0,n=this.holes.length;t<n;t++){let s=this.holes[t];e.holes.push(s.toJSON())}return e}fromJSON(e){super.fromJSON(e),this.uuid=e.uuid,this.holes=[];for(let t=0,n=e.holes.length;t<n;t++){let s=e.holes[t];this.holes.push(new or().fromJSON(s))}return this}};function _p(i,e,t=2){let n=e&&e.length,s=n?e[0]*t:i.length,r=Bu(i,0,s,t,!0),a=[];if(!r||r.next===r.prev)return a;let o,l,c;if(n&&(r=wp(i,e,r,t)),i.length>80*t){o=i[0],l=i[1];let h=o,f=l;for(let d=t;d<s;d+=t){let u=i[d],p=i[d+1];u<o&&(o=u),p<l&&(l=p),u>h&&(h=u),p>f&&(f=p)}c=Math.max(h-o,f-l),c=c!==0?32767/c:0}return lr(r,a,t,o,l,c,0),a}function Bu(i,e,t,n,s){let r;if(s===Dp(i,e,t,n)>0)for(let a=e;a<t;a+=n)r=Wh(a/n|0,i[a],i[a+1],r);else for(let a=t-n;a>=e;a-=n)r=Wh(a/n|0,i[a],i[a+1],r);return r&&ms(r,r.next)&&(hr(r),r=r.next),r}function Ni(i,e){if(!i)return i;e||(e=i);let t=i,n;do if(n=!1,!t.steiner&&(ms(t,t.next)||Dt(t.prev,t,t.next)===0)){if(hr(t),t=e=t.prev,t===t.next)break;n=!0}else t=t.next;while(n||t!==e);return e}function lr(i,e,t,n,s,r,a){if(!i)return;!a&&r&&Rp(i,n,s,r);let o=i;for(;i.prev!==i.next;){let l=i.prev,c=i.next;if(r?Mp(i,n,s,r):yp(i)){e.push(l.i,i.i,c.i),hr(i),i=c.next,o=c.next;continue}if(i=c,i===o){a?a===1?(i=bp(Ni(i),e),lr(i,e,t,n,s,r,2)):a===2&&Sp(i,e,t,n,s,r):lr(Ni(i),e,t,n,s,r,1);break}}}function yp(i){let e=i.prev,t=i,n=i.next;if(Dt(e,t,n)>=0)return!1;let s=e.x,r=t.x,a=n.x,o=e.y,l=t.y,c=n.y,h=Math.min(s,r,a),f=Math.min(o,l,c),d=Math.max(s,r,a),u=Math.max(o,l,c),p=n.next;for(;p!==e;){if(p.x>=h&&p.x<=d&&p.y>=f&&p.y<=u&&Os(s,o,r,l,a,c,p.x,p.y)&&Dt(p.prev,p,p.next)>=0)return!1;p=p.next}return!0}function Mp(i,e,t,n){let s=i.prev,r=i,a=i.next;if(Dt(s,r,a)>=0)return!1;let o=s.x,l=r.x,c=a.x,h=s.y,f=r.y,d=a.y,u=Math.min(o,l,c),p=Math.min(h,f,d),_=Math.max(o,l,c),m=Math.max(h,f,d),g=Yl(u,p,e,t,n),b=Yl(_,m,e,t,n),w=i.prevZ,S=i.nextZ;for(;w&&w.z>=g&&S&&S.z<=b;){if(w.x>=u&&w.x<=_&&w.y>=p&&w.y<=m&&w!==s&&w!==a&&Os(o,h,l,f,c,d,w.x,w.y)&&Dt(w.prev,w,w.next)>=0||(w=w.prevZ,S.x>=u&&S.x<=_&&S.y>=p&&S.y<=m&&S!==s&&S!==a&&Os(o,h,l,f,c,d,S.x,S.y)&&Dt(S.prev,S,S.next)>=0))return!1;S=S.nextZ}for(;w&&w.z>=g;){if(w.x>=u&&w.x<=_&&w.y>=p&&w.y<=m&&w!==s&&w!==a&&Os(o,h,l,f,c,d,w.x,w.y)&&Dt(w.prev,w,w.next)>=0)return!1;w=w.prevZ}for(;S&&S.z<=b;){if(S.x>=u&&S.x<=_&&S.y>=p&&S.y<=m&&S!==s&&S!==a&&Os(o,h,l,f,c,d,S.x,S.y)&&Dt(S.prev,S,S.next)>=0)return!1;S=S.nextZ}return!0}function bp(i,e){let t=i;do{let n=t.prev,s=t.next.next;!ms(n,s)&&Vu(n,t,t.next,s)&&cr(n,s)&&cr(s,n)&&(e.push(n.i,t.i,s.i),hr(t),hr(t.next),t=i=s),t=t.next}while(t!==i);return Ni(t)}function Sp(i,e,t,n,s,r){let a=i;do{let o=a.next.next;for(;o!==a.prev;){if(a.i!==o.i&&Np(a,o)){let l=Gu(a,o);a=Ni(a,a.next),l=Ni(l,l.next),lr(a,e,t,n,s,r,0),lr(l,e,t,n,s,r,0);return}o=o.next}a=a.next}while(a!==i)}function wp(i,e,t,n){let s=[];for(let r=0,a=e.length;r<a;r++){let o=e[r]*n,l=r<a-1?e[r+1]*n:i.length,c=Bu(i,o,l,n,!1);c===c.next&&(c.steiner=!0),s.push(Ip(c))}s.sort(Ep);for(let r=0;r<s.length;r++)t=Ap(s[r],t);return t}function Ep(i,e){let t=i.x-e.x;if(t===0&&(t=i.y-e.y,t===0)){let n=(i.next.y-i.y)/(i.next.x-i.x),s=(e.next.y-e.y)/(e.next.x-e.x);t=n-s}return t}function Ap(i,e){let t=Tp(i,e);if(!t)return e;let n=Gu(t,i);return Ni(n,n.next),Ni(t,t.next)}function Tp(i,e){let t=e,n=i.x,s=i.y,r=-1/0,a;if(ms(i,t))return t;do{if(ms(i,t.next))return t.next;if(s<=t.y&&s>=t.next.y&&t.next.y!==t.y){let f=t.x+(s-t.y)*(t.next.x-t.x)/(t.next.y-t.y);if(f<=n&&f>r&&(r=f,a=t.x<t.next.x?t:t.next,f===n))return a}t=t.next}while(t!==e);if(!a)return null;let o=a,l=a.x,c=a.y,h=1/0;t=a;do{if(n>=t.x&&t.x>=l&&n!==t.x&&zu(s<c?n:r,s,l,c,s<c?r:n,s,t.x,t.y)){let f=Math.abs(s-t.y)/(n-t.x);cr(t,i)&&(f<h||f===h&&(t.x>a.x||t.x===a.x&&Cp(a,t)))&&(a=t,h=f)}t=t.next}while(t!==o);return a}function Cp(i,e){return Dt(i.prev,i,e.prev)<0&&Dt(e.next,i,i.next)<0}function Rp(i,e,t,n){let s=i;do s.z===0&&(s.z=Yl(s.x,s.y,e,t,n)),s.prevZ=s.prev,s.nextZ=s.next,s=s.next;while(s!==i);s.prevZ.nextZ=null,s.prevZ=null,Pp(s)}function Pp(i){let e,t=1;do{let n=i,s;i=null;let r=null;for(e=0;n;){e++;let a=n,o=0;for(let c=0;c<t&&(o++,a=a.nextZ,!!a);c++);let l=t;for(;o>0||l>0&&a;)o!==0&&(l===0||!a||n.z<=a.z)?(s=n,n=n.nextZ,o--):(s=a,a=a.nextZ,l--),r?r.nextZ=s:i=s,s.prevZ=r,r=s;n=a}r.nextZ=null,t*=2}while(e>1);return i}function Yl(i,e,t,n,s){return i=(i-t)*s|0,e=(e-n)*s|0,i=(i|i<<8)&16711935,i=(i|i<<4)&252645135,i=(i|i<<2)&858993459,i=(i|i<<1)&1431655765,e=(e|e<<8)&16711935,e=(e|e<<4)&252645135,e=(e|e<<2)&858993459,e=(e|e<<1)&1431655765,i|e<<1}function Ip(i){let e=i,t=i;do(e.x<t.x||e.x===t.x&&e.y<t.y)&&(t=e),e=e.next;while(e!==i);return t}function zu(i,e,t,n,s,r,a,o){return(s-a)*(e-o)>=(i-a)*(r-o)&&(i-a)*(n-o)>=(t-a)*(e-o)&&(t-a)*(r-o)>=(s-a)*(n-o)}function Os(i,e,t,n,s,r,a,o){return!(i===a&&e===o)&&zu(i,e,t,n,s,r,a,o)}function Np(i,e){return i.next.i!==e.i&&i.prev.i!==e.i&&!Lp(i,e)&&(cr(i,e)&&cr(e,i)&&kp(i,e)&&(Dt(i.prev,i,e.prev)||Dt(i,e.prev,e))||ms(i,e)&&Dt(i.prev,i,i.next)>0&&Dt(e.prev,e,e.next)>0)}function Dt(i,e,t){return(e.y-i.y)*(t.x-e.x)-(e.x-i.x)*(t.y-e.y)}function ms(i,e){return i.x===e.x&&i.y===e.y}function Vu(i,e,t,n){let s=pa(Dt(i,e,t)),r=pa(Dt(i,e,n)),a=pa(Dt(t,n,i)),o=pa(Dt(t,n,e));return!!(s!==r&&a!==o||s===0&&fa(i,t,e)||r===0&&fa(i,n,e)||a===0&&fa(t,i,n)||o===0&&fa(t,e,n))}function fa(i,e,t){return e.x<=Math.max(i.x,t.x)&&e.x>=Math.min(i.x,t.x)&&e.y<=Math.max(i.y,t.y)&&e.y>=Math.min(i.y,t.y)}function pa(i){return i>0?1:i<0?-1:0}function Lp(i,e){let t=i;do{if(t.i!==i.i&&t.next.i!==i.i&&t.i!==e.i&&t.next.i!==e.i&&Vu(t,t.next,i,e))return!0;t=t.next}while(t!==i);return!1}function cr(i,e){return Dt(i.prev,i,i.next)<0?Dt(i,e,i.next)>=0&&Dt(i,i.prev,e)>=0:Dt(i,e,i.prev)<0||Dt(i,i.next,e)<0}function kp(i,e){let t=i,n=!1,s=(i.x+e.x)/2,r=(i.y+e.y)/2;do t.y>r!=t.next.y>r&&t.next.y!==t.y&&s<(t.next.x-t.x)*(r-t.y)/(t.next.y-t.y)+t.x&&(n=!n),t=t.next;while(t!==i);return n}function Gu(i,e){let t=Zl(i.i,i.x,i.y),n=Zl(e.i,e.x,e.y),s=i.next,r=e.prev;return i.next=e,e.prev=i,t.next=s,s.prev=t,n.next=t,t.prev=n,r.next=n,n.prev=r,n}function Wh(i,e,t,n){let s=Zl(i,e,t);return n?(s.next=n.next,s.prev=n,n.next.prev=s,n.next=s):(s.prev=s,s.next=s),s}function hr(i){i.next.prev=i.prev,i.prev.next=i.next,i.prevZ&&(i.prevZ.nextZ=i.nextZ),i.nextZ&&(i.nextZ.prevZ=i.prevZ)}function Zl(i,e,t){return{i,x:e,y:t,prev:null,next:null,z:0,prevZ:null,nextZ:null,steiner:!1}}function Dp(i,e,t,n){let s=0;for(let r=e,a=t-n;r<t;r+=n)s+=(i[a]-i[r])*(i[r+1]+i[a+1]),a=r;return s}var Jl=class{static triangulate(e,t,n=2){return _p(e,t,n)}},Ri=class i{static area(e){let t=e.length,n=0;for(let s=t-1,r=0;r<t;s=r++)n+=e[s].x*e[r].y-e[r].x*e[s].y;return n*.5}static isClockWise(e){return i.area(e)<0}static triangulateShape(e,t){let n=[],s=[],r=[];Xh(e),qh(n,e);let a=e.length;t.forEach(Xh);for(let l=0;l<t.length;l++)s.push(a),a+=t[l].length,qh(n,t[l]);let o=Jl.triangulate(n,s);for(let l=0;l<o.length;l+=3)r.push(o.slice(l,l+3));return r}};function Xh(i){let e=i.length;e>2&&i[e-1].equals(i[0])&&i.pop()}function qh(i,e){for(let t=0;t<e.length;t++)i.push(e[t].x),i.push(e[t].y)}var ur=class i extends on{constructor(e=new ps([new Ie(.5,.5),new Ie(-.5,.5),new Ie(-.5,-.5),new Ie(.5,-.5)]),t={}){super(),this.type="ExtrudeGeometry",this.parameters={shapes:e,options:t},e=Array.isArray(e)?e:[e];let n=this,s=[],r=[];for(let o=0,l=e.length;o<l;o++){let c=e[o];a(c)}this.setAttribute("position",new Nt(s,3)),this.setAttribute("uv",new Nt(r,2)),this.computeVertexNormals();function a(o){let l=[],c=t.curveSegments!==void 0?t.curveSegments:12,h=t.steps!==void 0?t.steps:1,f=t.depth!==void 0?t.depth:1,d=t.bevelEnabled!==void 0?t.bevelEnabled:!0,u=t.bevelThickness!==void 0?t.bevelThickness:.2,p=t.bevelSize!==void 0?t.bevelSize:u-.1,_=t.bevelOffset!==void 0?t.bevelOffset:0,m=t.bevelSegments!==void 0?t.bevelSegments:3,g=t.extrudePath,b=t.UVGenerator!==void 0?t.UVGenerator:Up,w,S=!1,E,T,x,v;if(g){w=g.getSpacedPoints(h),S=!0,d=!1;let se=g.isCatmullRomCurve3?g.closed:!1;E=g.computeFrenetFrames(h,se),T=new O,x=new O,v=new O}d||(m=0,u=0,p=0,_=0);let N=o.extractPoints(c),C=N.shape,R=N.holes;if(!Ri.isClockWise(C)){C=C.reverse();for(let se=0,ge=R.length;se<ge;se++){let fe=R[se];Ri.isClockWise(fe)&&(R[se]=fe.reverse())}}function H(se){let fe=10000000000000001e-36,Le=se[0];for(let xe=1;xe<=se.length;xe++){let Qe=xe%se.length,Be=se[Qe],et=Be.x-Le.x,tt=Be.y-Le.y,dt=et*et+tt*tt,k=Math.max(Math.abs(Be.x),Math.abs(Be.y),Math.abs(Le.x),Math.abs(Le.y)),It=fe*k*k;if(dt<=It){se.splice(Qe,1),xe--;continue}Le=Be}}H(C),R.forEach(H);let P=R.length,F=C;for(let se=0;se<P;se++){let ge=R[se];C=C.concat(ge)}function q(se,ge,fe){return ge||je("ExtrudeGeometry: vec does not exist"),se.clone().addScaledVector(ge,fe)}let G=C.length;function ue(se,ge,fe){let Le,xe,Qe,Be=se.x-ge.x,et=se.y-ge.y,tt=fe.x-se.x,dt=fe.y-se.y,k=Be*Be+et*et,It=Be*dt-et*tt;if(Math.abs(It)>Number.EPSILON){let ot=Math.sqrt(k),St=Math.sqrt(tt*tt+dt*dt),Se=ge.x-et/ot,Et=ge.y+Be/ot,qe=fe.x-dt/St,$e=fe.y+tt/St,A=((qe-Se)*dt-($e-Et)*tt)/(Be*dt-et*tt);Le=Se+Be*A-se.x,xe=Et+et*A-se.y;let y=Le*Le+xe*xe;if(y<=2)return new Ie(Le,xe);Qe=Math.sqrt(y/2)}else{let ot=!1;Be>Number.EPSILON?tt>Number.EPSILON&&(ot=!0):Be<-Number.EPSILON?tt<-Number.EPSILON&&(ot=!0):Math.sign(et)===Math.sign(dt)&&(ot=!0),ot?(Le=-et,xe=Be,Qe=Math.sqrt(k)):(Le=Be,xe=et,Qe=Math.sqrt(k/2))}return new Ie(Le/Qe,xe/Qe)}let z=[];for(let se=0,ge=F.length,fe=ge-1,Le=se+1;se<ge;se++,fe++,Le++)fe===ge&&(fe=0),Le===ge&&(Le=0),z[se]=ue(F[se],F[fe],F[Le]);let ee=[],$,Y=z.concat();for(let se=0,ge=P;se<ge;se++){let fe=R[se];$=[];for(let Le=0,xe=fe.length,Qe=xe-1,Be=Le+1;Le<xe;Le++,Qe++,Be++)Qe===xe&&(Qe=0),Be===xe&&(Be=0),$[Le]=ue(fe[Le],fe[Qe],fe[Be]);ee.push($),Y=Y.concat($)}let oe;if(m===0)oe=Ri.triangulateShape(F,R);else{let se=[],ge=[];for(let fe=0;fe<m;fe++){let Le=fe/m,xe=u*Math.cos(Le*Math.PI/2),Qe=p*Math.sin(Le*Math.PI/2)+_;for(let Be=0,et=F.length;Be<et;Be++){let tt=q(F[Be],z[Be],Qe);_e(tt.x,tt.y,-xe),Le===0&&se.push(tt)}for(let Be=0,et=P;Be<et;Be++){let tt=R[Be];$=ee[Be];let dt=[];for(let k=0,It=tt.length;k<It;k++){let ot=q(tt[k],$[k],Qe);_e(ot.x,ot.y,-xe),Le===0&&dt.push(ot)}Le===0&&ge.push(dt)}}oe=Ri.triangulateShape(se,ge)}let V=oe.length,de=p+_;for(let se=0;se<G;se++){let ge=d?q(C[se],Y[se],de):C[se];S?(x.copy(E.normals[0]).multiplyScalar(ge.x),T.copy(E.binormals[0]).multiplyScalar(ge.y),v.copy(w[0]).add(x).add(T),_e(v.x,v.y,v.z)):_e(ge.x,ge.y,0)}for(let se=1;se<=h;se++)for(let ge=0;ge<G;ge++){let fe=d?q(C[ge],Y[ge],de):C[ge];S?(x.copy(E.normals[se]).multiplyScalar(fe.x),T.copy(E.binormals[se]).multiplyScalar(fe.y),v.copy(w[se]).add(x).add(T),_e(v.x,v.y,v.z)):_e(fe.x,fe.y,f/h*se)}for(let se=m-1;se>=0;se--){let ge=se/m,fe=u*Math.cos(ge*Math.PI/2),Le=p*Math.sin(ge*Math.PI/2)+_;for(let xe=0,Qe=F.length;xe<Qe;xe++){let Be=q(F[xe],z[xe],Le);_e(Be.x,Be.y,f+fe)}for(let xe=0,Qe=R.length;xe<Qe;xe++){let Be=R[xe];$=ee[xe];for(let et=0,tt=Be.length;et<tt;et++){let dt=q(Be[et],$[et],Le);S?_e(dt.x,dt.y+w[h-1].y,w[h-1].x+fe):_e(dt.x,dt.y,f+fe)}}}Q(),te();function Q(){let se=s.length/3;if(d){let ge=0,fe=G*ge;for(let Le=0;Le<V;Le++){let xe=oe[Le];Ve(xe[2]+fe,xe[1]+fe,xe[0]+fe)}ge=h+m*2,fe=G*ge;for(let Le=0;Le<V;Le++){let xe=oe[Le];Ve(xe[0]+fe,xe[1]+fe,xe[2]+fe)}}else{for(let ge=0;ge<V;ge++){let fe=oe[ge];Ve(fe[2],fe[1],fe[0])}for(let ge=0;ge<V;ge++){let fe=oe[ge];Ve(fe[0]+G*h,fe[1]+G*h,fe[2]+G*h)}}n.addGroup(se,s.length/3-se,0)}function te(){let se=s.length/3,ge=0;ie(F,ge),ge+=F.length;for(let fe=0,Le=R.length;fe<Le;fe++){let xe=R[fe];ie(xe,ge),ge+=xe.length}n.addGroup(se,s.length/3-se,1)}function ie(se,ge){let fe=se.length;for(;--fe>=0;){let Le=fe,xe=fe-1;xe<0&&(xe=se.length-1);for(let Qe=0,Be=h+m*2;Qe<Be;Qe++){let et=G*Qe,tt=G*(Qe+1),dt=ge+Le+et,k=ge+xe+et,It=ge+xe+tt,ot=ge+Le+tt;ze(dt,k,It,ot)}}}function _e(se,ge,fe){l.push(se),l.push(ge),l.push(fe)}function Ve(se,ge,fe){Ne(se),Ne(ge),Ne(fe);let Le=s.length/3,xe=b.generateTopUV(n,s,Le-3,Le-2,Le-1);Ke(xe[0]),Ke(xe[1]),Ke(xe[2])}function ze(se,ge,fe,Le){Ne(se),Ne(ge),Ne(Le),Ne(ge),Ne(fe),Ne(Le);let xe=s.length/3,Qe=b.generateSideWallUV(n,s,xe-6,xe-3,xe-2,xe-1);Ke(Qe[0]),Ke(Qe[1]),Ke(Qe[3]),Ke(Qe[1]),Ke(Qe[2]),Ke(Qe[3])}function Ne(se){s.push(l[se*3+0]),s.push(l[se*3+1]),s.push(l[se*3+2])}function Ke(se){r.push(se.x),r.push(se.y)}}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}toJSON(){let e=super.toJSON(),t=this.parameters.shapes,n=this.parameters.options;return Fp(t,n,e)}static fromJSON(e,t){let n=[];for(let r=0,a=e.shapes.length;r<a;r++){let o=t[e.shapes[r]];n.push(o)}let s=e.options.extrudePath;return s!==void 0&&(e.options.extrudePath=new ql[s.type]().fromJSON(s)),new i(n,e.options)}},Up={generateTopUV:function(i,e,t,n,s){let r=e[t*3],a=e[t*3+1],o=e[n*3],l=e[n*3+1],c=e[s*3],h=e[s*3+1];return[new Ie(r,a),new Ie(o,l),new Ie(c,h)]},generateSideWallUV:function(i,e,t,n,s,r){let a=e[t*3],o=e[t*3+1],l=e[t*3+2],c=e[n*3],h=e[n*3+1],f=e[n*3+2],d=e[s*3],u=e[s*3+1],p=e[s*3+2],_=e[r*3],m=e[r*3+1],g=e[r*3+2];return Math.abs(o-h)<Math.abs(a-c)?[new Ie(a,1-l),new Ie(c,1-f),new Ie(d,1-p),new Ie(_,1-g)]:[new Ie(o,1-l),new Ie(h,1-f),new Ie(u,1-p),new Ie(m,1-g)]}};function Fp(i,e,t){if(t.shapes=[],Array.isArray(i))for(let n=0,s=i.length;n<s;n++){let r=i[n];t.shapes.push(r.uuid)}else t.shapes.push(i.uuid);return t.options=Object.assign({},e),e.extrudePath!==void 0&&(t.options.extrudePath=e.extrudePath.toJSON()),t}var dr=class i extends on{constructor(e=1,t=1,n=1,s=1){super(),this.type="PlaneGeometry",this.parameters={width:e,height:t,widthSegments:n,heightSegments:s};let r=e/2,a=t/2,o=Math.floor(n),l=Math.floor(s),c=o+1,h=l+1,f=e/o,d=t/l,u=[],p=[],_=[],m=[];for(let g=0;g<h;g++){let b=g*d-a;for(let w=0;w<c;w++){let S=w*f-r;p.push(S,-b,0),_.push(0,0,1),m.push(w/o),m.push(1-g/l)}}for(let g=0;g<l;g++)for(let b=0;b<o;b++){let w=b+c*g,S=b+c*(g+1),E=b+1+c*(g+1),T=b+1+c*g;u.push(w,S,T),u.push(S,E,T)}this.setIndex(u),this.setAttribute("position",new Nt(p,3)),this.setAttribute("normal",new Nt(_,3)),this.setAttribute("uv",new Nt(m,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new i(e.width,e.height,e.widthSegments,e.heightSegments)}};var fr=class extends Bn{constructor(e){super(),this.isShadowMaterial=!0,this.type="ShadowMaterial",this.color=new st(0),this.transparent=!0,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.fog=e.fog,this}};function Oi(i){let e={};for(let t in i){e[t]={};for(let n in i[t]){let s=i[t][n];if(Yh(s))s.isRenderTargetTexture?(Je("UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms()."),e[t][n]=null):e[t][n]=s.clone();else if(Array.isArray(s))if(Yh(s[0])){let r=[];for(let a=0,o=s.length;a<o;a++)r[a]=s[a].clone();e[t][n]=r}else e[t][n]=s.slice();else e[t][n]=s}}return e}function tn(i){let e={};for(let t=0;t<i.length;t++){let n=Oi(i[t]);for(let s in n)e[s]=n[s]}return e}function Yh(i){return i&&(i.isColor||i.isMatrix3||i.isMatrix4||i.isVector2||i.isVector3||i.isVector4||i.isTexture||i.isQuaternion)}function Op(i){let e=[];for(let t=0;t<i.length;t++)e.push(i[t].clone());return e}function Cc(i){let e=i.getRenderTarget();return e===null?i.outputColorSpace:e.isXRRenderTarget===!0?e.texture.colorSpace:gt.workingColorSpace}var Hu={clone:Oi,merge:tn},Bp=`void main() {
	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}`,zp=`void main() {
	gl_FragColor = vec4( 1.0, 0.0, 0.0, 1.0 );
}`,zn=class extends Bn{constructor(e){super(),this.isShaderMaterial=!0,this.type="ShaderMaterial",this.defines={},this.uniforms={},this.uniformsGroups=[],this.vertexShader=Bp,this.fragmentShader=zp,this.linewidth=1,this.wireframe=!1,this.wireframeLinewidth=1,this.fog=!1,this.lights=!1,this.clipping=!1,this.forceSinglePass=!0,this.extensions={clipCullDistance:!1,multiDraw:!1},this.defaultAttributeValues={color:[1,1,1],uv:[0,0],uv1:[0,0]},this.index0AttributeName=void 0,this.uniformsNeedUpdate=!1,this.glslVersion=null,e!==void 0&&this.setValues(e)}copy(e){return super.copy(e),this.fragmentShader=e.fragmentShader,this.vertexShader=e.vertexShader,this.uniforms=Oi(e.uniforms),this.uniformsGroups=Op(e.uniformsGroups),this.defines=Object.assign({},e.defines),this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.fog=e.fog,this.lights=e.lights,this.clipping=e.clipping,this.extensions=Object.assign({},e.extensions),this.glslVersion=e.glslVersion,this.defaultAttributeValues=Object.assign({},e.defaultAttributeValues),this.index0AttributeName=e.index0AttributeName,this.uniformsNeedUpdate=e.uniformsNeedUpdate,this}toJSON(e){let t=super.toJSON(e);t.glslVersion=this.glslVersion,t.uniforms={};for(let s in this.uniforms){let a=this.uniforms[s].value;a&&a.isTexture?t.uniforms[s]={type:"t",value:a.toJSON(e).uuid}:a&&a.isColor?t.uniforms[s]={type:"c",value:a.getHex()}:a&&a.isVector2?t.uniforms[s]={type:"v2",value:a.toArray()}:a&&a.isVector3?t.uniforms[s]={type:"v3",value:a.toArray()}:a&&a.isVector4?t.uniforms[s]={type:"v4",value:a.toArray()}:a&&a.isMatrix3?t.uniforms[s]={type:"m3",value:a.toArray()}:a&&a.isMatrix4?t.uniforms[s]={type:"m4",value:a.toArray()}:t.uniforms[s]={value:a}}Object.keys(this.defines).length>0&&(t.defines=this.defines),t.vertexShader=this.vertexShader,t.fragmentShader=this.fragmentShader,t.lights=this.lights,t.clipping=this.clipping;let n={};for(let s in this.extensions)this.extensions[s]===!0&&(n[s]=!0);return Object.keys(n).length>0&&(t.extensions=n),t}fromJSON(e,t){if(super.fromJSON(e,t),e.uniforms!==void 0)for(let n in e.uniforms){let s=e.uniforms[n];switch(this.uniforms[n]={},s.type){case"t":this.uniforms[n].value=t[s.value]||null;break;case"c":this.uniforms[n].value=new st().setHex(s.value);break;case"v2":this.uniforms[n].value=new Ie().fromArray(s.value);break;case"v3":this.uniforms[n].value=new O().fromArray(s.value);break;case"v4":this.uniforms[n].value=new Lt().fromArray(s.value);break;case"m3":this.uniforms[n].value=new it().fromArray(s.value);break;case"m4":this.uniforms[n].value=new At().fromArray(s.value);break;default:this.uniforms[n].value=s.value}}if(e.defines!==void 0&&(this.defines=e.defines),e.vertexShader!==void 0&&(this.vertexShader=e.vertexShader),e.fragmentShader!==void 0&&(this.fragmentShader=e.fragmentShader),e.glslVersion!==void 0&&(this.glslVersion=e.glslVersion),e.extensions!==void 0)for(let n in e.extensions)this.extensions[n]=e.extensions[n];return e.lights!==void 0&&(this.lights=e.lights),e.clipping!==void 0&&(this.clipping=e.clipping),this}},Ya=class extends zn{constructor(e){super(e),this.isRawShaderMaterial=!0,this.type="RawShaderMaterial"}},gs=class extends Bn{constructor(e){super(),this.isMeshStandardMaterial=!0,this.type="MeshStandardMaterial",this.defines={STANDARD:""},this.color=new st(16777215),this.roughness=1,this.metalness=0,this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.emissive=new st(0),this.emissiveIntensity=1,this.emissiveMap=null,this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=Zo,this.normalScale=new Ie(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.roughnessMap=null,this.metalnessMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new ei,this.envMapIntensity=1,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.flatShading=!1,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.defines={STANDARD:""},this.color.copy(e.color),this.roughness=e.roughness,this.metalness=e.metalness,this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.emissive.copy(e.emissive),this.emissiveMap=e.emissiveMap,this.emissiveIntensity=e.emissiveIntensity,this.bumpMap=e.bumpMap,this.bumpScale=e.bumpScale,this.normalMap=e.normalMap,this.normalMapType=e.normalMapType,this.normalScale.copy(e.normalScale),this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.roughnessMap=e.roughnessMap,this.metalnessMap=e.metalnessMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapRotation.copy(e.envMapRotation),this.envMapIntensity=e.envMapIntensity,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.flatShading=e.flatShading,this.fog=e.fog,this}};var Za=class extends Bn{constructor(e){super(),this.isMeshDepthMaterial=!0,this.type="MeshDepthMaterial",this.depthPacking=wu,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.wireframe=!1,this.wireframeLinewidth=1,this.setValues(e)}copy(e){return super.copy(e),this.depthPacking=e.depthPacking,this.map=e.map,this.alphaMap=e.alphaMap,this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this}},Ja=class extends Bn{constructor(e){super(),this.isMeshDistanceMaterial=!0,this.type="MeshDistanceMaterial",this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.setValues(e)}copy(e){return super.copy(e),this.map=e.map,this.alphaMap=e.alphaMap,this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this}};function ns(i,e){return!i||i.constructor===e?i:typeof e.BYTES_PER_ELEMENT=="number"?new e(i):Array.prototype.slice.call(i)}function ma(i){return i!==void 0&&i.inTangents!==void 0&&i.outTangents!==void 0}var pi=class{constructor(e,t,n,s){this.parameterPositions=e,this._cachedIndex=0,this.resultBuffer=s!==void 0?s:new t.constructor(n),this.sampleValues=t,this.valueSize=n,this.settings=null,this.DefaultSettings_={}}evaluate(e){let t=this.parameterPositions,n=this._cachedIndex,s=t[n],r=t[n-1];n:{e:{let a;t:{i:if(!(e<s)){for(let o=n+2;;){if(s===void 0){if(e<r)break i;return n=t.length,this._cachedIndex=n,this.copySampleValue_(n-1)}if(n===o)break;if(r=s,s=t[++n],e<s)break e}a=t.length;break t}if(!(e>=r)){let o=t[1];e<o&&(n=2,r=o);for(let l=n-2;;){if(r===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(n===l)break;if(s=r,r=t[--n-1],e>=r)break e}a=n,n=0;break t}break n}for(;n<a;){let o=n+a>>>1;e<t[o]?a=o:n=o+1}if(s=t[n],r=t[n-1],r===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(s===void 0)return n=t.length,this._cachedIndex=n,this.copySampleValue_(n-1)}this._cachedIndex=n,this.intervalChanged_(n,r,s)}return this.interpolate_(n,r,e,s)}getSettings_(){return this.settings||this.DefaultSettings_}copySampleValue_(e){let t=this.resultBuffer,n=this.sampleValues,s=this.valueSize,r=e*s;for(let a=0;a!==s;++a)t[a]=n[r+a];return t}interpolate_(){throw new Error("THREE.Interpolant: Call to abstract method.")}intervalChanged_(){}},$a=class extends pi{constructor(e,t,n,s){super(e,t,n,s),this._weightPrev=-0,this._offsetPrev=-0,this._weightNext=-0,this._offsetNext=-0,this.DefaultSettings_={endingStart:Hl,endingEnd:Hl}}intervalChanged_(e,t,n){let s=this.parameterPositions,r=e-2,a=e+1,o=s[r],l=s[a];if(o===void 0)switch(this.getSettings_().endingStart){case Wl:r=e,o=2*t-n;break;case Xl:r=s.length-2,o=t+s[r]-s[r+1];break;default:r=e,o=n}if(l===void 0)switch(this.getSettings_().endingEnd){case Wl:a=e,l=2*n-t;break;case Xl:a=1,l=n+s[1]-s[0];break;default:a=e-1,l=t}let c=(n-t)*.5,h=this.valueSize;this._weightPrev=c/(t-o),this._weightNext=c/(l-n),this._offsetPrev=r*h,this._offsetNext=a*h}interpolate_(e,t,n,s){let r=this.resultBuffer,a=this.sampleValues,o=this.valueSize,l=e*o,c=l-o,h=this._offsetPrev,f=this._offsetNext,d=this._weightPrev,u=this._weightNext,p=(n-t)/(s-t),_=p*p,m=_*p,g=-d*m+2*d*_-d*p,b=(1+d)*m+(-1.5-2*d)*_+(-.5+d)*p+1,w=(-1-u)*m+(1.5+u)*_+.5*p,S=u*m-u*_;for(let E=0;E!==o;++E)r[E]=g*a[h+E]+b*a[c+E]+w*a[l+E]+S*a[f+E];return r}},Ka=class extends pi{constructor(e,t,n,s){super(e,t,n,s)}interpolate_(e,t,n,s){let r=this.resultBuffer,a=this.sampleValues,o=this.valueSize,l=e*o,c=l-o,h=(n-t)/(s-t),f=1-h;for(let d=0;d!==o;++d)r[d]=a[c+d]*f+a[l+d]*h;return r}},Qa=class extends pi{constructor(e,t,n,s){super(e,t,n,s)}interpolate_(e){return this.copySampleValue_(e-1)}},ja=class extends pi{interpolate_(e,t,n,s){let r=this.resultBuffer,a=this.sampleValues,o=this.valueSize,l=e*o,c=l-o,h=this.inTangents,f=this.outTangents;if(!h||!f){let p=(n-t)/(s-t),_=1-p;for(let m=0;m!==o;++m)r[m]=a[c+m]*_+a[l+m]*p;return r}let d=o*2,u=e-1;for(let p=0;p!==o;++p){let _=a[c+p],m=a[l+p],g=u*d+p*2,b=f[g],w=f[g+1],S=e*d+p*2,E=h[S],T=h[S+1],x=Gp(n,t,b,E,s);r[p]=Wu(x,_,w,T,m)}return r}};function Wu(i,e,t,n,s){let r=1-i;return r*r*r*e+3*r*r*i*t+3*r*i*i*n+i*i*i*s}function Vp(i,e,t,n,s){let r=1-i;return 3*r*r*(t-e)+6*r*i*(n-t)+3*i*i*(s-n)}function Gp(i,e,t,n,s){let r=(i-e)/(s-e);for(let a=0;a<8;a++){let o=Wu(r,e,t,n,s)-i;if(Math.abs(o)<1e-10)break;let l=Vp(r,e,t,n,s);if(Math.abs(l)<1e-10)break;r=Math.max(0,Math.min(1,r-o/l))}return r}var vn=class{constructor(e,t,n,s){if(e===void 0)throw new Error("THREE.KeyframeTrack: track name is undefined");if(t===void 0||t.length===0)throw new Error("THREE.KeyframeTrack: no keyframes in track named "+e);this.name=e,this.times=ns(t,this.TimeBufferType),this.values=ns(n,this.ValueBufferType),this.setInterpolation(s||this.DefaultInterpolation)}static toJSON(e){let t=e.constructor,n;if(t.toJSON!==this.toJSON)n=t.toJSON(e);else{n={name:e.name,times:ns(e.times,Array),values:ns(e.values,Array)};let s=e.getInterpolation();s!==e.DefaultInterpolation&&(n.interpolation=s),ma(e.settings)&&(n.settings={inTangents:ns(e.settings.inTangents,Array),outTangents:ns(e.settings.outTangents,Array)})}return n.type=e.ValueTypeName,n}InterpolantFactoryMethodDiscrete(e){return new Qa(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodLinear(e){return new Ka(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodSmooth(e){return new $a(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodBezier(e){let t=new ja(this.times,this.values,this.getValueSize(),e);return this.settings&&(t.inTangents=this.settings.inTangents,t.outTangents=this.settings.outTangents),t}setInterpolation(e){let t;switch(e){case Gs:t=this.InterpolantFactoryMethodDiscrete;break;case Pa:t=this.InterpolantFactoryMethodLinear;break;case va:t=this.InterpolantFactoryMethodSmooth;break;case Gl:t=this.InterpolantFactoryMethodBezier;break}if(t===void 0){let n="unsupported interpolation for "+this.ValueTypeName+" keyframe track named "+this.name;if(this.createInterpolant===void 0)if(e!==this.DefaultInterpolation)this.setInterpolation(this.DefaultInterpolation);else throw new Error(n);return Je("KeyframeTrack:",n),this}return this.createInterpolant=t,this}getInterpolation(){switch(this.createInterpolant){case this.InterpolantFactoryMethodDiscrete:return Gs;case this.InterpolantFactoryMethodLinear:return Pa;case this.InterpolantFactoryMethodSmooth:return va;case this.InterpolantFactoryMethodBezier:return Gl}}getValueSize(){return this.values.length/this.times.length}shift(e){if(e!==0){let t=this.times;for(let n=0,s=t.length;n!==s;++n)t[n]+=e;ma(this.settings)&&(Zh(this.settings.inTangents,e),Zh(this.settings.outTangents,e))}return this}scale(e){if(e!==1){let t=this.times;for(let n=0,s=t.length;n!==s;++n)t[n]*=e;ma(this.settings)&&(Jh(this.settings.inTangents,e),Jh(this.settings.outTangents,e))}return this}trim(e,t){let n=this.times,s=n.length,r=0,a=s-1;for(;r!==s&&n[r]<e;)++r;for(;a!==-1&&n[a]>t;)--a;if(++a,r!==0||a!==s){r>=a&&(a=Math.max(a,1),r=a-1);let o=this.getValueSize();this.times=n.slice(r,a),this.values=this.values.slice(r*o,a*o)}return this}validate(){let e=!0,t=this.getValueSize();t-Math.floor(t)!==0&&(je("KeyframeTrack: Invalid value size in track.",this),e=!1);let n=this.times,s=this.values,r=n.length;r===0&&(je("KeyframeTrack: Track is empty.",this),e=!1);let a=null;for(let o=0;o!==r;o++){let l=n[o];if(typeof l=="number"&&isNaN(l)){je("KeyframeTrack: Time is not a valid number.",this,o,l),e=!1;break}if(a!==null&&a>l){je("KeyframeTrack: Out of order keys.",this,o,l,a),e=!1;break}a=l}if(s!==void 0&&Wf(s))for(let o=0,l=s.length;o!==l;++o){let c=s[o];if(isNaN(c)){je("KeyframeTrack: Value is not a valid number.",this,o,c),e=!1;break}}return e}optimize(){let e=this.times.slice(),t=this.values.slice(),n=this.getValueSize(),s=this.getInterpolation()===va,r=e.length-1,a=1;for(let o=1;o<r;++o){let l=!1,c=e[o],h=e[o+1];if(c!==h&&(o!==1||c!==e[0]))if(s)l=!0;else{let f=o*n,d=f-n,u=f+n;for(let p=0;p!==n;++p){let _=t[f+p];if(_!==t[d+p]||_!==t[u+p]){l=!0;break}}}if(l){if(o!==a){e[a]=e[o];let f=o*n,d=a*n;for(let u=0;u!==n;++u)t[d+u]=t[f+u]}++a}}if(r>0){e[a]=e[r];for(let o=r*n,l=a*n,c=0;c!==n;++c)t[l+c]=t[o+c];++a}return a!==e.length?(this.times=e.slice(0,a),this.values=t.slice(0,a*n)):(this.times=e,this.values=t),this}clone(){let e=this.times.slice(),t=this.values.slice(),n=this.constructor,s=new n(this.name,e,t);return s.createInterpolant=this.createInterpolant,ma(this.settings)&&(s.settings={inTangents:this.settings.inTangents.slice(),outTangents:this.settings.outTangents.slice()}),s}};function Zh(i,e){for(let t=0,n=i.length;t!==n;t+=2)i[t]+=e}function Jh(i,e){for(let t=0,n=i.length;t!==n;t+=2)i[t]*=e}vn.prototype.ValueTypeName="";vn.prototype.TimeBufferType=Float32Array;vn.prototype.ValueBufferType=Float32Array;vn.prototype.DefaultInterpolation=Pa;var mi=class extends vn{constructor(e,t,n){super(e,t,n)}};mi.prototype.ValueTypeName="bool";mi.prototype.ValueBufferType=Array;mi.prototype.DefaultInterpolation=Gs;mi.prototype.InterpolantFactoryMethodLinear=void 0;mi.prototype.InterpolantFactoryMethodSmooth=void 0;var eo=class extends vn{constructor(e,t,n,s){super(e,t,n,s)}};eo.prototype.ValueTypeName="color";var to=class extends vn{constructor(e,t,n,s){super(e,t,n,s)}};to.prototype.ValueTypeName="number";var no=class extends pi{constructor(e,t,n,s){super(e,t,n,s)}interpolate_(e,t,n,s){let r=this.resultBuffer,a=this.sampleValues,o=this.valueSize,l=(n-t)/(s-t),c=e*o;for(let h=c+o;c!==h;c+=4)On.slerpFlat(r,0,a,c-o,a,c,l);return r}},pr=class extends vn{constructor(e,t,n,s){super(e,t,n,s)}InterpolantFactoryMethodLinear(e){return new no(this.times,this.values,this.getValueSize(),e)}};pr.prototype.ValueTypeName="quaternion";pr.prototype.InterpolantFactoryMethodSmooth=void 0;var gi=class extends vn{constructor(e,t,n){super(e,t,n)}};gi.prototype.ValueTypeName="string";gi.prototype.ValueBufferType=Array;gi.prototype.DefaultInterpolation=Gs;gi.prototype.InterpolantFactoryMethodLinear=void 0;gi.prototype.InterpolantFactoryMethodSmooth=void 0;var io=class extends vn{constructor(e,t,n,s){super(e,t,n,s)}};io.prototype.ValueTypeName="vector";var so=class{constructor(e,t,n){let s=this,r=!1,a=0,o=0,l,c=[];this.onStart=void 0,this.onLoad=e,this.onProgress=t,this.onError=n,this._abortController=null,this.itemStart=function(h){o++,r===!1&&s.onStart!==void 0&&s.onStart(h,a,o),r=!0},this.itemEnd=function(h){a++,s.onProgress!==void 0&&s.onProgress(h,a,o),a===o&&(r=!1,s.onLoad!==void 0&&s.onLoad())},this.itemError=function(h){s.onError!==void 0&&s.onError(h)},this.resolveURL=function(h){return h=h.normalize("NFC"),l?l(h):h},this.setURLModifier=function(h){return l=h,this},this.addHandler=function(h,f){return c.push(h,f),this},this.removeHandler=function(h){let f=c.indexOf(h);return f!==-1&&c.splice(f,2),this},this.getHandler=function(h){for(let f=0,d=c.length;f<d;f+=2){let u=c[f],p=c[f+1];if(u.global&&(u.lastIndex=0),u.test(h))return p}return null},this.abort=function(){return this.abortController.abort(),this._abortController=null,this}}get abortController(){return this._abortController||(this._abortController=new AbortController),this._abortController}},Xu=new so,ro=class{constructor(e){this.manager=e!==void 0?e:Xu,this.crossOrigin="anonymous",this.withCredentials=!1,this.path="",this.resourcePath="",this.requestHeader={},this.priority="auto",this.cache="default",typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}load(){}loadAsync(e,t){let n=this;return new Promise(function(s,r){n.load(e,s,t,r)})}parse(){}setCrossOrigin(e){return this.crossOrigin=e,this}setWithCredentials(e){return this.withCredentials=e,this}setPath(e){return this.path=e,this}setResourcePath(e){return this.resourcePath=e,this}setRequestHeader(e){return this.requestHeader=e,this}setPriority(e){return this.priority=e,this}setCache(e){return this.cache=e,this}abort(){return this}};ro.DEFAULT_MATERIAL_NAME="__DEFAULT";var xs=class extends $t{static registerNode(e){this.prototype._lightNode=e}constructor(e,t=1){super(),this.isLight=!0,this.type="Light",this.color=new st(e),this.intensity=t}copy(e,t){return super.copy(e,t),this.color.copy(e.color),this.intensity=e.intensity,this}toJSON(e){let t=super.toJSON(e);return t.object.color=this.color.getHex(),t.object.intensity=this.intensity,t}},mr=class extends xs{constructor(e,t,n){super(e,n),this.isHemisphereLight=!0,this.type="HemisphereLight",this.position.copy($t.DEFAULT_UP),this.updateMatrix(),this.groundColor=new st(t)}copy(e,t){return super.copy(e,t),this.groundColor.copy(e.groundColor),this}toJSON(e){let t=super.toJSON(e);return t.object.groundColor=this.groundColor.getHex(),t}},Vl=new At,$h=new O,Kh=new O,ao=class{constructor(e){this.camera=e,this.intensity=1,this.bias=0,this.biasNode=null,this.normalBias=0,this.radius=1,this.blurSamples=8,this.mapSize=new Ie(512,512),this.mapType=fn,this.map=null,this.mapPass=null,this.matrix=new At,this.autoUpdate=!0,this.needsUpdate=!1,this._frustum=new fi,this._frameExtents=new Ie(1,1),this._viewportCount=1,this._viewports=[new Lt(0,0,1,1)]}getViewportCount(){return this._viewportCount}getCamera(){return this.camera}getFrustum(){return this._frustum}updateMatrices(e){let t=this.camera;$h.setFromMatrixPosition(e.matrixWorld),t.position.copy($h),Kh.setFromMatrixPosition(e.target.matrixWorld),t.lookAt(Kh),t.updateMatrixWorld(),this._updateMatrix(t,this.matrix,this._frustum)}_updateMatrix(e,t,n,s){Vl.multiplyMatrices(e.projectionMatrix,e.matrixWorldInverse),n.setFromProjectionMatrix(Vl,e.coordinateSystem,e.reversedDepth);let r=this._frameExtents,a=s?s.z/r.x:1,o=s?s.w/r.y:1,l=s?s.x/r.x:0,c=s?s.y/r.y:0;e.coordinateSystem===os||e.reversedDepth?t.set(.5*a,0,0,.5*a+l,0,.5*o,0,.5*o+c,0,0,1,0,0,0,0,1):t.set(.5*a,0,0,.5*a+l,0,.5*o,0,.5*o+c,0,0,.5,.5,0,0,0,1),t.multiply(Vl)}getViewport(e){return this._viewports[e]}getFrameExtents(){return this._frameExtents}dispose(){this.map&&this.map.dispose(),this.mapPass&&this.mapPass.dispose()}copy(e){return this.camera=e.camera.clone(),this.intensity=e.intensity,this.bias=e.bias,this.radius=e.radius,this.autoUpdate=e.autoUpdate,this.needsUpdate=e.needsUpdate,this.normalBias=e.normalBias,this.blurSamples=e.blurSamples,this.mapSize.copy(e.mapSize),this.mapType=e.mapType,this.biasNode=e.biasNode,this}clone(){return new this.constructor().copy(this)}toJSON(){let e={};return e.intensity=this.intensity,e.bias=this.bias,e.normalBias=this.normalBias,e.radius=this.radius,e.blurSamples=this.blurSamples,e.mapSize=this.mapSize.toArray(),e.mapType=this.mapType,e.camera=this.camera.toJSON(!1).object,delete e.camera.matrix,e}},ga=new O,xa=new On,Dn=new O,gr=class extends $t{constructor(){super(),this.isCamera=!0,this.type="Camera",this.matrixWorldInverse=new At,this.projectionMatrix=new At,this.projectionMatrixInverse=new At,this.coordinateSystem=bn,this._reversedDepth=!1}get reversedDepth(){return this._reversedDepth}copy(e,t){return super.copy(e,t),this.matrixWorldInverse.copy(e.matrixWorldInverse),this.projectionMatrix.copy(e.projectionMatrix),this.projectionMatrixInverse.copy(e.projectionMatrixInverse),this.coordinateSystem=e.coordinateSystem,this}getWorldDirection(e){return super.getWorldDirection(e).negate()}updateMatrixWorld(e){super.updateMatrixWorld(e),this.matrixWorld.decompose(ga,xa,Dn),Dn.x===1&&Dn.y===1&&Dn.z===1?this.matrixWorldInverse.copy(this.matrixWorld).invert():this.matrixWorldInverse.compose(ga,xa,Dn.set(1,1,1)).invert()}updateWorldMatrix(e,t,n=!1){super.updateWorldMatrix(e,t,n),this.matrixWorld.decompose(ga,xa,Dn),Dn.x===1&&Dn.y===1&&Dn.z===1?this.matrixWorldInverse.copy(this.matrixWorld).invert():this.matrixWorldInverse.compose(ga,xa,Dn.set(1,1,1)).invert()}clone(){return new this.constructor().copy(this)}},ui=new O,Qh=new Ie,jh=new Ie,rn=class extends gr{constructor(e=50,t=1,n=.1,s=2e3){super(),this.isPerspectiveCamera=!0,this.type="PerspectiveCamera",this.fov=e,this.zoom=1,this.near=n,this.far=s,this.focus=10,this.aspect=t,this.view=null,this.filmGauge=35,this.filmOffset=0,this.updateProjectionMatrix()}copy(e,t){return super.copy(e,t),this.fov=e.fov,this.zoom=e.zoom,this.near=e.near,this.far=e.far,this.focus=e.focus,this.aspect=e.aspect,this.view=e.view===null?null:Object.assign({},e.view),this.filmGauge=e.filmGauge,this.filmOffset=e.filmOffset,this}setFocalLength(e){let t=.5*this.getFilmHeight()/e;this.fov=Ia*2*Math.atan(t),this.updateProjectionMatrix()}getFocalLength(){let e=Math.tan(ya*.5*this.fov);return .5*this.getFilmHeight()/e}getEffectiveFOV(){return Ia*2*Math.atan(Math.tan(ya*.5*this.fov)/this.zoom)}getFilmWidth(){return this.filmGauge*Math.min(this.aspect,1)}getFilmHeight(){return this.filmGauge/Math.max(this.aspect,1)}getViewBounds(e,t,n){ui.set(-1,-1,.5).applyMatrix4(this.projectionMatrixInverse),t.set(ui.x,ui.y).multiplyScalar(-e/ui.z),ui.set(1,1,.5).applyMatrix4(this.projectionMatrixInverse),n.set(ui.x,ui.y).multiplyScalar(-e/ui.z)}getViewSize(e,t){return this.getViewBounds(e,Qh,jh),t.subVectors(jh,Qh)}setViewOffset(e,t,n,s,r,a){this.aspect=e/t,this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=e,this.view.fullHeight=t,this.view.offsetX=n,this.view.offsetY=s,this.view.width=r,this.view.height=a,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let e=this.near,t=e*Math.tan(ya*.5*this.fov)/this.zoom,n=2*t,s=this.aspect*n,r=-.5*s,a=this.view;if(this.view!==null&&this.view.enabled){let l=a.fullWidth,c=a.fullHeight;r+=a.offsetX*s/l,t-=a.offsetY*n/c,s*=a.width/l,n*=a.height/c}let o=this.filmOffset;o!==0&&(r+=e*o/this.getFilmWidth()),this.projectionMatrix.makePerspective(r,r+s,t,t-n,e,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(e){let t=super.toJSON(e);return t.object.fov=this.fov,t.object.zoom=this.zoom,t.object.near=this.near,t.object.far=this.far,t.object.focus=this.focus,t.object.aspect=this.aspect,this.view!==null&&(t.object.view=Object.assign({},this.view)),t.object.filmGauge=this.filmGauge,t.object.filmOffset=this.filmOffset,t}};var xr=class extends gr{constructor(e=-1,t=1,n=1,s=-1,r=.1,a=2e3){super(),this.isOrthographicCamera=!0,this.type="OrthographicCamera",this.zoom=1,this.view=null,this.left=e,this.right=t,this.top=n,this.bottom=s,this.near=r,this.far=a,this.updateProjectionMatrix()}copy(e,t){return super.copy(e,t),this.left=e.left,this.right=e.right,this.top=e.top,this.bottom=e.bottom,this.near=e.near,this.far=e.far,this.zoom=e.zoom,this.view=e.view===null?null:Object.assign({},e.view),this}setViewOffset(e,t,n,s,r,a){this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=e,this.view.fullHeight=t,this.view.offsetX=n,this.view.offsetY=s,this.view.width=r,this.view.height=a,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let e=(this.right-this.left)/(2*this.zoom),t=(this.top-this.bottom)/(2*this.zoom),n=(this.right+this.left)/2,s=(this.top+this.bottom)/2,r=n-e,a=n+e,o=s+t,l=s-t;if(this.view!==null&&this.view.enabled){let c=(this.right-this.left)/this.view.fullWidth/this.zoom,h=(this.top-this.bottom)/this.view.fullHeight/this.zoom;r+=c*this.view.offsetX,a=r+c*this.view.width,o-=h*this.view.offsetY,l=o-h*this.view.height}this.projectionMatrix.makeOrthographic(r,a,o,l,this.near,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(e){let t=super.toJSON(e);return t.object.zoom=this.zoom,t.object.left=this.left,t.object.right=this.right,t.object.top=this.top,t.object.bottom=this.bottom,t.object.near=this.near,t.object.far=this.far,this.view!==null&&(t.object.view=Object.assign({},this.view)),t}},$l=class extends ao{constructor(){super(new xr(-5,5,5,-5,.5,500)),this.isDirectionalLightShadow=!0}},vs=class extends xs{constructor(e,t){super(e,t),this.isDirectionalLight=!0,this.type="DirectionalLight",this.position.copy($t.DEFAULT_UP),this.updateMatrix(),this.target=new $t,this.shadow=new $l}dispose(){super.dispose(),this.shadow.dispose()}copy(e){return super.copy(e),this.target=e.target.clone(),this.shadow=e.shadow.clone(),this}toJSON(e){let t=super.toJSON(e);return t.object.shadow=this.shadow.toJSON(),t.object.target=this.target.uuid,t}},vr=class extends xs{constructor(e,t){super(e,t),this.isAmbientLight=!0,this.type="AmbientLight"}};var is=-90,ss=1,_s=class extends $t{constructor(e,t,n){super(),this.type="CubeCamera",this.renderTarget=n,this.coordinateSystem=null,this.activeMipmapLevel=0;let s=new rn(is,ss,e,t);s.layers=this.layers,this.add(s);let r=new rn(is,ss,e,t);r.layers=this.layers,this.add(r);let a=new rn(is,ss,e,t);a.layers=this.layers,this.add(a);let o=new rn(is,ss,e,t);o.layers=this.layers,this.add(o);let l=new rn(is,ss,e,t);l.layers=this.layers,this.add(l);let c=new rn(is,ss,e,t);c.layers=this.layers,this.add(c)}updateCoordinateSystem(){let e=this.coordinateSystem,t=this.children.concat(),[n,s,r,a,o,l]=t;for(let c of t)this.remove(c);if(e===bn)n.up.set(0,1,0),n.lookAt(1,0,0),s.up.set(0,1,0),s.lookAt(-1,0,0),r.up.set(0,0,-1),r.lookAt(0,1,0),a.up.set(0,0,1),a.lookAt(0,-1,0),o.up.set(0,1,0),o.lookAt(0,0,1),l.up.set(0,1,0),l.lookAt(0,0,-1);else if(e===os)n.up.set(0,-1,0),n.lookAt(-1,0,0),s.up.set(0,-1,0),s.lookAt(1,0,0),r.up.set(0,0,1),r.lookAt(0,1,0),a.up.set(0,0,-1),a.lookAt(0,-1,0),o.up.set(0,-1,0),o.lookAt(0,0,1),l.up.set(0,-1,0),l.lookAt(0,0,-1);else throw new Error("THREE.CubeCamera.updateCoordinateSystem(): Invalid coordinate system: "+e);for(let c of t)this.add(c),c.updateMatrixWorld()}update(e,t){this.parent===null&&this.updateMatrixWorld();let{renderTarget:n,activeMipmapLevel:s}=this;this.coordinateSystem!==e.coordinateSystem&&(this.coordinateSystem=e.coordinateSystem,this.updateCoordinateSystem());let[r,a,o,l,c,h]=this.children,f=e.getRenderTarget(),d=e.getActiveCubeFace(),u=e.getActiveMipmapLevel(),p=e.xr.enabled;e.xr.enabled=!1;let _=n.texture.mipmapsAutoUpdate;n.texture.mipmapsAutoUpdate=!1;let m=!1;e.isWebGLRenderer===!0?m=e.state.buffers.depth.getReversed():m=e.reversedDepthBuffer,e.setRenderTarget(n,0,s),m&&e.autoClear===!1&&e.clearDepth(),e.render(t,r),e.setRenderTarget(n,1,s),m&&e.autoClear===!1&&e.clearDepth(),e.render(t,a),e.setRenderTarget(n,2,s),m&&e.autoClear===!1&&e.clearDepth(),e.render(t,o),e.setRenderTarget(n,3,s),m&&e.autoClear===!1&&e.clearDepth(),e.render(t,l),e.setRenderTarget(n,4,s),m&&e.autoClear===!1&&e.clearDepth(),e.render(t,c),n.texture.mipmapsAutoUpdate=_,e.setRenderTarget(n,5,s),m&&e.autoClear===!1&&e.clearDepth(),e.render(t,h),e.setRenderTarget(f,d,u),e.xr.enabled=p,n.texture.needsPMREMUpdate=!0}},oo=class extends rn{constructor(e=[]){super(),this.isArrayCamera=!0,this.isMultiViewCamera=!1,this.cameras=e,this.perCameraFrustumCulled=!1}};var Rc="\\[\\]\\.:\\/",Hp=new RegExp("["+Rc+"]","g"),Pc="[^"+Rc+"]",Wp="[^"+Rc.replace("\\.","")+"]",Xp=/((?:WC+[\/:])*)/.source.replace("WC",Pc),qp=/(WCOD+)?/.source.replace("WCOD",Wp),Yp=/(?:\.(WC+)(?:\[(.+)\])?)?/.source.replace("WC",Pc),Zp=/\.(WC+)(?:\[(.+)\])?/.source.replace("WC",Pc),Jp=new RegExp("^"+Xp+qp+Yp+Zp+"$"),$p=["material","materials","bones","map"],Kl=class{constructor(e,t,n){let s=n||Pt.parseTrackName(t);this._targetGroup=e,this._bindings=e.subscribe_(t,s)}getValue(e,t){this.bind();let n=this._targetGroup.nCachedObjects_,s=this._bindings[n];s!==void 0&&s.getValue(e,t)}setValue(e,t){let n=this._bindings;for(let s=this._targetGroup.nCachedObjects_,r=n.length;s!==r;++s)n[s].setValue(e,t)}bind(){let e=this._bindings;for(let t=this._targetGroup.nCachedObjects_,n=e.length;t!==n;++t)e[t].bind()}unbind(){let e=this._bindings;for(let t=this._targetGroup.nCachedObjects_,n=e.length;t!==n;++t)e[t].unbind()}},Pt=class i{constructor(e,t,n){this.path=t,this.parsedPath=n||i.parseTrackName(t),this.node=i.findNode(e,this.parsedPath.nodeName),this.rootNode=e,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}static create(e,t,n){return e&&e.isAnimationObjectGroup?new i.Composite(e,t,n):new i(e,t,n)}static sanitizeNodeName(e){return e.replace(/\s/g,"_").replace(Hp,"")}static parseTrackName(e){let t=Jp.exec(e);if(t===null)throw new Error("THREE.PropertyBinding: Cannot parse trackName: "+e);let n={nodeName:t[2],objectName:t[3],objectIndex:t[4],propertyName:t[5],propertyIndex:t[6]},s=n.nodeName&&n.nodeName.lastIndexOf(".");if(s!==void 0&&s!==-1){let r=n.nodeName.substring(s+1);$p.indexOf(r)!==-1&&(n.nodeName=n.nodeName.substring(0,s),n.objectName=r)}if(n.propertyName===null||n.propertyName.length===0)throw new Error("THREE.PropertyBinding: can not parse propertyName from trackName: "+e);return n}static findNode(e,t){if(t===void 0||t===""||t==="."||t===-1||t===e.name||t===e.uuid)return e;if(e.skeleton){let n=e.skeleton.getBoneByName(t);if(n!==void 0)return n}if(e.children){let n=function(r){for(let a=0;a<r.length;a++){let o=r[a];if(o.name===t||o.uuid===t)return o;let l=n(o.children);if(l)return l}return null},s=n(e.children);if(s)return s}return null}_getValue_unavailable(){}_setValue_unavailable(){}_getValue_direct(e,t){e[t]=this.targetObject[this.propertyName]}_getValue_array(e,t){let n=this.resolvedProperty;for(let s=0,r=n.length;s!==r;++s)e[t++]=n[s]}_getValue_arrayElement(e,t){e[t]=this.resolvedProperty[this.propertyIndex]}_getValue_toArray(e,t){this.resolvedProperty.toArray(e,t)}_setValue_direct(e,t){this.targetObject[this.propertyName]=e[t]}_setValue_direct_setNeedsUpdate(e,t){this.targetObject[this.propertyName]=e[t],this.targetObject.needsUpdate=!0}_setValue_direct_setMatrixWorldNeedsUpdate(e,t){this.targetObject[this.propertyName]=e[t],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_array(e,t){let n=this.resolvedProperty;for(let s=0,r=n.length;s!==r;++s)n[s]=e[t++]}_setValue_array_setNeedsUpdate(e,t){let n=this.resolvedProperty;for(let s=0,r=n.length;s!==r;++s)n[s]=e[t++];this.targetObject.needsUpdate=!0}_setValue_array_setMatrixWorldNeedsUpdate(e,t){let n=this.resolvedProperty;for(let s=0,r=n.length;s!==r;++s)n[s]=e[t++];this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_arrayElement(e,t){this.resolvedProperty[this.propertyIndex]=e[t]}_setValue_arrayElement_setNeedsUpdate(e,t){this.resolvedProperty[this.propertyIndex]=e[t],this.targetObject.needsUpdate=!0}_setValue_arrayElement_setMatrixWorldNeedsUpdate(e,t){this.resolvedProperty[this.propertyIndex]=e[t],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_fromArray(e,t){this.resolvedProperty.fromArray(e,t)}_setValue_fromArray_setNeedsUpdate(e,t){this.resolvedProperty.fromArray(e,t),this.targetObject.needsUpdate=!0}_setValue_fromArray_setMatrixWorldNeedsUpdate(e,t){this.resolvedProperty.fromArray(e,t),this.targetObject.matrixWorldNeedsUpdate=!0}_getValue_unbound(e,t){this.bind(),this.getValue(e,t)}_setValue_unbound(e,t){this.bind(),this.setValue(e,t)}bind(){let e=this.node,t=this.parsedPath,n=t.objectName,s=t.propertyName,r=t.propertyIndex;if(e||(e=i.findNode(this.rootNode,t.nodeName),this.node=e),this.getValue=this._getValue_unavailable,this.setValue=this._setValue_unavailable,!e){Je("PropertyBinding: No target node found for track: "+this.path+".");return}if(n){let c=t.objectIndex;switch(n){case"materials":if(!e.material){je("PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!e.material.materials){je("PropertyBinding: Can not bind to material.materials as node.material does not have a materials array.",this);return}e=e.material.materials;break;case"bones":if(!e.skeleton){je("PropertyBinding: Can not bind to bones as node does not have a skeleton.",this);return}e=e.skeleton.bones;for(let h=0;h<e.length;h++)if(e[h].name===c){c=h;break}break;case"map":if("map"in e){e=e.map;break}if(!e.material){je("PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!e.material.map){je("PropertyBinding: Can not bind to material.map as node.material does not have a map.",this);return}e=e.material.map;break;default:if(e[n]===void 0){je("PropertyBinding: Can not bind to objectName of node undefined.",this);return}e=e[n]}if(c!==void 0){if(e[c]===void 0){je("PropertyBinding: Trying to bind to objectIndex of objectName, but is undefined.",this,e);return}e=e[c]}}let a=e[s];if(a===void 0){let c=t.nodeName;je("PropertyBinding: Trying to update property for track: "+c+"."+s+" but it wasn't found.",e);return}let o=this.Versioning.None;this.targetObject=e,e.isMaterial===!0?o=this.Versioning.NeedsUpdate:e.isObject3D===!0&&(o=this.Versioning.MatrixWorldNeedsUpdate);let l=this.BindingType.Direct;if(r!==void 0){if(s==="morphTargetInfluences"){if(!e.geometry){je("PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.",this);return}if(!e.geometry.morphAttributes){je("PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.morphAttributes.",this);return}e.morphTargetDictionary[r]!==void 0&&(r=e.morphTargetDictionary[r])}l=this.BindingType.ArrayElement,this.resolvedProperty=a,this.propertyIndex=r}else a.fromArray!==void 0&&a.toArray!==void 0?(l=this.BindingType.HasFromToArray,this.resolvedProperty=a):Array.isArray(a)?(l=this.BindingType.EntireArray,this.resolvedProperty=a):this.propertyName=s;this.getValue=this.GetterByBindingType[l],this.setValue=this.SetterByBindingTypeAndVersioning[l][o]}unbind(){this.node=null,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}};Pt.Composite=Kl;Pt.prototype.BindingType={Direct:0,EntireArray:1,ArrayElement:2,HasFromToArray:3};Pt.prototype.Versioning={None:0,NeedsUpdate:1,MatrixWorldNeedsUpdate:2};Pt.prototype.GetterByBindingType=[Pt.prototype._getValue_direct,Pt.prototype._getValue_array,Pt.prototype._getValue_arrayElement,Pt.prototype._getValue_toArray];Pt.prototype.SetterByBindingTypeAndVersioning=[[Pt.prototype._setValue_direct,Pt.prototype._setValue_direct_setNeedsUpdate,Pt.prototype._setValue_direct_setMatrixWorldNeedsUpdate],[Pt.prototype._setValue_array,Pt.prototype._setValue_array_setNeedsUpdate,Pt.prototype._setValue_array_setMatrixWorldNeedsUpdate],[Pt.prototype._setValue_arrayElement,Pt.prototype._setValue_arrayElement_setNeedsUpdate,Pt.prototype._setValue_arrayElement_setMatrixWorldNeedsUpdate],[Pt.prototype._setValue_fromArray,Pt.prototype._setValue_fromArray_setNeedsUpdate,Pt.prototype._setValue_fromArray_setMatrixWorldNeedsUpdate]];var S_=new Float32Array(1);var Ql=class{static{this.prototype.isMatrix2=!0}constructor(e,t,n,s){this.elements=[1,0,0,1],e!==void 0&&this.set(e,t,n,s)}identity(){return this.set(1,0,0,1),this}fromArray(e,t=0){for(let n=0;n<4;n++)this.elements[n]=e[n+t];return this}set(e,t,n,s){let r=this.elements;return r[0]=e,r[2]=t,r[1]=n,r[3]=s,this}};var _r=class extends us{constructor(e=10,t=10,n=4473924,s=8947848){n=new st(n),s=new st(s);let r=t/2,a=e/t,o=e/2,l=[],c=[];for(let d=0,u=0,p=-o;d<=t;d++,p+=a){l.push(-o,0,p,o,0,p),l.push(p,0,-o,p,0,o);let _=d===r?n:s;_.toArray(c,u),u+=3,_.toArray(c,u),u+=3,_.toArray(c,u),u+=3,_.toArray(c,u),u+=3}let h=new on;h.setAttribute("position",new Nt(l,3)),h.setAttribute("color",new Nt(c,3));let f=new Ii({vertexColors:!0,toneMapped:!1});super(h,f),this.type="GridHelper"}dispose(){super.dispose(),this.geometry.dispose(),this.material.dispose()}};function Ic(i,e,t,n){let s=Kp(n);switch(t){case xc:return i*e;case _c:return i*e/s.components*s.byteLength;case mo:return i*e/s.components*s.byteLength;case vi:return i*e*2/s.components*s.byteLength;case go:return i*e*2/s.components*s.byteLength;case vc:return i*e*3/s.components*s.byteLength;case kn:return i*e*4/s.components*s.byteLength;case xo:return i*e*4/s.components*s.byteLength;case br:case Sr:return Math.floor((i+3)/4)*Math.floor((e+3)/4)*8;case wr:case Er:return Math.floor((i+3)/4)*Math.floor((e+3)/4)*16;case _o:case Mo:return Math.max(i,16)*Math.max(e,8)/4;case vo:case yo:return Math.max(i,8)*Math.max(e,8)/2;case bo:case So:case Eo:case Ao:return Math.floor((i+3)/4)*Math.floor((e+3)/4)*8;case wo:case Ar:case To:return Math.floor((i+3)/4)*Math.floor((e+3)/4)*16;case Co:return Math.floor((i+3)/4)*Math.floor((e+3)/4)*16;case Ro:return Math.floor((i+4)/5)*Math.floor((e+3)/4)*16;case Po:return Math.floor((i+4)/5)*Math.floor((e+4)/5)*16;case Io:return Math.floor((i+5)/6)*Math.floor((e+4)/5)*16;case No:return Math.floor((i+5)/6)*Math.floor((e+5)/6)*16;case Lo:return Math.floor((i+7)/8)*Math.floor((e+4)/5)*16;case ko:return Math.floor((i+7)/8)*Math.floor((e+5)/6)*16;case Do:return Math.floor((i+7)/8)*Math.floor((e+7)/8)*16;case Uo:return Math.floor((i+9)/10)*Math.floor((e+4)/5)*16;case Fo:return Math.floor((i+9)/10)*Math.floor((e+5)/6)*16;case Oo:return Math.floor((i+9)/10)*Math.floor((e+7)/8)*16;case Bo:return Math.floor((i+9)/10)*Math.floor((e+9)/10)*16;case zo:return Math.floor((i+11)/12)*Math.floor((e+9)/10)*16;case Vo:return Math.floor((i+11)/12)*Math.floor((e+11)/12)*16;case Go:case Ho:case Wo:return Math.ceil(i/4)*Math.ceil(e/4)*16;case Xo:case qo:return Math.ceil(i/4)*Math.ceil(e/4)*8;case Tr:case Yo:return Math.ceil(i/4)*Math.ceil(e/4)*16}throw new Error(`Unable to determine texture byte length for ${t} format.`)}function Kp(i){switch(i){case fn:case fc:return{byteLength:1,components:1};case Ss:case pc:case Ln:return{byteLength:2,components:1};case fo:case po:return{byteLength:2,components:4};case In:case uo:case Nn:return{byteLength:4,components:1};case mc:case gc:return{byteLength:4,components:3}}throw new Error(`THREE.TextureUtils: Unknown texture type ${i}.`)}typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("register",{detail:{revision:"187"}}));typeof window<"u"&&(window.__THREE__?Je("WARNING: Multiple instances of Three.js being imported."):window.__THREE__="187");function fd(){let i=null,e=!1,t=null,n=null;function s(r,a){n=i.requestAnimationFrame(s),t(r,a)}return{start:function(){e!==!0&&t!==null&&i!==null&&(n=i.requestAnimationFrame(s),e=!0)},stop:function(){i!==null&&i.cancelAnimationFrame(n),e=!1},setAnimationLoop:function(r){t=r},setContext:function(r){i=r}}}function jp(i){let e=new WeakMap;function t(o,l){let c=o.array,h=o.usage,f=c.byteLength,d=i.createBuffer();i.bindBuffer(l,d),i.bufferData(l,c,h),o.onUploadCallback();let u;if(c instanceof Float32Array)u=i.FLOAT;else if(typeof Float16Array<"u"&&c instanceof Float16Array)u=i.HALF_FLOAT;else if(c instanceof Uint16Array)o.isFloat16BufferAttribute?u=i.HALF_FLOAT:u=i.UNSIGNED_SHORT;else if(c instanceof Int16Array)u=i.SHORT;else if(c instanceof Uint32Array)u=i.UNSIGNED_INT;else if(c instanceof Int32Array)u=i.INT;else if(c instanceof Int8Array)u=i.BYTE;else if(c instanceof Uint8Array)u=i.UNSIGNED_BYTE;else if(c instanceof Uint8ClampedArray)u=i.UNSIGNED_BYTE;else throw new Error("THREE.WebGLAttributes: Unsupported buffer data format: "+c);return{buffer:d,type:u,bytesPerElement:c.BYTES_PER_ELEMENT,version:o.version,size:f}}function n(o,l,c){let h=l.array,f=l.updateRanges;if(i.bindBuffer(c,o),f.length===0)i.bufferSubData(c,0,h);else{f.sort((u,p)=>u.start-p.start);let d=0;for(let u=1;u<f.length;u++){let p=f[d],_=f[u];_.start<=p.start+p.count+1?p.count=Math.max(p.count,_.start+_.count-p.start):(++d,f[d]=_)}f.length=d+1;for(let u=0,p=f.length;u<p;u++){let _=f[u];i.bufferSubData(c,_.start*h.BYTES_PER_ELEMENT,h,_.start,_.count)}l.clearUpdateRanges()}l.onUploadCallback()}function s(o){return o.isInterleavedBufferAttribute&&(o=o.data),e.get(o)}function r(o){o.isInterleavedBufferAttribute&&(o=o.data);let l=e.get(o);l&&(i.deleteBuffer(l.buffer),e.delete(o))}function a(o,l){if(o.isInterleavedBufferAttribute&&(o=o.data),o.isGLBufferAttribute){let h=e.get(o);(!h||h.version<o.version)&&e.set(o,{buffer:o.buffer,type:o.type,bytesPerElement:o.elementSize,version:o.version});return}let c=e.get(o);if(c===void 0)e.set(o,t(o,l));else if(c.version<o.version){if(c.size!==o.array.byteLength)throw new Error("THREE.WebGLAttributes: The size of the buffer attribute's array buffer does not match the original size. Resizing buffer attributes is not supported.");n(c.buffer,o,l),c.version=o.version}}return{get:s,remove:r,update:a}}var em=`#ifdef USE_ALPHAHASH
	if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;
#endif`,tm=`#ifdef USE_ALPHAHASH
	const float ALPHA_HASH_SCALE = 0.05;
	float hash2D( vec2 value ) {
		return fract( 1.0e4 * sin( 17.0 * value.x + 0.1 * value.y ) * ( 0.1 + abs( sin( 13.0 * value.y + value.x ) ) ) );
	}
	float hash3D( vec3 value ) {
		return hash2D( vec2( hash2D( value.xy ), value.z ) );
	}
	float getAlphaHashThreshold( vec3 position ) {
		float maxDeriv = max(
			length( dFdx( position.xyz ) ),
			length( dFdy( position.xyz ) )
		);
		float pixScale = 1.0 / ( ALPHA_HASH_SCALE * maxDeriv );
		vec2 pixScales = vec2(
			exp2( floor( log2( pixScale ) ) ),
			exp2( ceil( log2( pixScale ) ) )
		);
		vec2 alpha = vec2(
			hash3D( floor( pixScales.x * position.xyz ) ),
			hash3D( floor( pixScales.y * position.xyz ) )
		);
		float lerpFactor = fract( log2( pixScale ) );
		float x = ( 1.0 - lerpFactor ) * alpha.x + lerpFactor * alpha.y;
		float a = min( lerpFactor, 1.0 - lerpFactor );
		vec3 cases = vec3(
			x * x / ( 2.0 * a * ( 1.0 - a ) ),
			( x - 0.5 * a ) / ( 1.0 - a ),
			1.0 - ( ( 1.0 - x ) * ( 1.0 - x ) / ( 2.0 * a * ( 1.0 - a ) ) )
		);
		float threshold = ( x < ( 1.0 - a ) )
			? ( ( x < a ) ? cases.x : cases.y )
			: cases.z;
		return clamp( threshold , 1.0e-6, 1.0 );
	}
#endif`,nm=`#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;
#endif`,im=`#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,sm=`#ifdef USE_ALPHATEST
	#ifdef ALPHA_TO_COVERAGE
	diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );
	if ( diffuseColor.a == 0.0 ) discard;
	#else
	if ( diffuseColor.a < alphaTest ) discard;
	#endif
#endif`,rm=`#ifdef USE_ALPHATEST
	uniform float alphaTest;
#endif`,am=`#ifdef USE_AOMAP
	float ambientOcclusion = ( texture2D( aoMap, vAoMapUv ).r - 1.0 ) * aoMapIntensity + 1.0;
	reflectedLight.indirectDiffuse *= ambientOcclusion;
	#if defined( USE_CLEARCOAT ) 
		clearcoatSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( USE_SHEEN ) 
		sheenSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( USE_ENVMAP ) && defined( STANDARD )
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		reflectedLight.indirectSpecular *= computeSpecularOcclusion( dotNV, ambientOcclusion, material.roughness );
	#endif
#endif`,om=`#ifdef USE_AOMAP
	uniform sampler2D aoMap;
	uniform float aoMapIntensity;
#endif`,lm=`#ifdef USE_BATCHING
	#if ! defined( GL_ANGLE_multi_draw )
	#define gl_DrawID _gl_DrawID
	uniform int _gl_DrawID;
	#endif
	uniform highp sampler2D batchingTexture;
	uniform highp usampler2D batchingIdTexture;
	mat4 getBatchingMatrix( const in float i ) {
		int size = textureSize( batchingTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( batchingTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( batchingTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( batchingTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( batchingTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
	float getIndirectIndex( const in int i ) {
		int size = textureSize( batchingIdTexture, 0 ).x;
		int x = i % size;
		int y = i / size;
		return float( texelFetch( batchingIdTexture, ivec2( x, y ), 0 ).r );
	}
#endif
#ifdef USE_BATCHING_COLOR
	uniform sampler2D batchingColorTexture;
	vec4 getBatchingColor( const in float i ) {
		int size = textureSize( batchingColorTexture, 0 ).x;
		int j = int( i );
		int x = j % size;
		int y = j / size;
		return texelFetch( batchingColorTexture, ivec2( x, y ), 0 );
	}
#endif`,cm=`#ifdef USE_BATCHING
	mat4 batchingMatrix = getBatchingMatrix( getIndirectIndex( gl_DrawID ) );
#endif`,hm=`vec3 transformed = vec3( position );
#ifdef USE_ALPHAHASH
	vPosition = vec3( position );
#endif`,um=`vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
	vec3 objectTangent = vec3( tangent.xyz );
#endif`,dm=`float G_BlinnPhong_Implicit( ) {
	return 0.25;
}
float D_BlinnPhong( const in float shininess, const in float dotNH ) {
	return RECIPROCAL_PI * ( shininess * 0.5 + 1.0 ) * pow( dotNH, shininess );
}
vec3 BRDF_BlinnPhong( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in vec3 specularColor, const in float shininess ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( specularColor, 1.0, dotVH );
	float G = G_BlinnPhong_Implicit( );
	float D = D_BlinnPhong( shininess, dotNH );
	return F * ( G * D );
} // validated`,fm=`#ifdef USE_IRIDESCENCE
	const mat3 XYZ_TO_REC709 = mat3(
		 3.2404542, -0.9692660,  0.0556434,
		-1.5371385,  1.8760108, -0.2040259,
		-0.4985314,  0.0415560,  1.0572252
	);
	vec3 Fresnel0ToIor( vec3 fresnel0 ) {
		vec3 sqrtF0 = sqrt( fresnel0 );
		return ( vec3( 1.0 ) + sqrtF0 ) / ( vec3( 1.0 ) - sqrtF0 );
	}
	vec3 IorToFresnel0( vec3 transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - vec3( incidentIor ) ) / ( transmittedIor + vec3( incidentIor ) ) );
	}
	float IorToFresnel0( float transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - incidentIor ) / ( transmittedIor + incidentIor ));
	}
	vec3 evalSensitivity( float OPD, vec3 shift ) {
		float phase = 2.0 * PI * OPD * 1.0e-9;
		vec3 val = vec3( 5.4856e-13, 4.4201e-13, 5.2481e-13 );
		vec3 pos = vec3( 1.6810e+06, 1.7953e+06, 2.2084e+06 );
		vec3 var = vec3( 4.3278e+09, 9.3046e+09, 6.6121e+09 );
		vec3 xyz = val * sqrt( 2.0 * PI * var ) * cos( pos * phase + shift ) * exp( - pow2( phase ) * var );
		xyz.x += 9.7470e-14 * sqrt( 2.0 * PI * 4.5282e+09 ) * cos( 2.2399e+06 * phase + shift[ 0 ] ) * exp( - 4.5282e+09 * pow2( phase ) );
		xyz /= 1.0685e-7;
		vec3 rgb = XYZ_TO_REC709 * xyz;
		return rgb;
	}
	vec3 evalIridescence( float outsideIOR, float eta2, float cosTheta1, float thinFilmThickness, vec3 baseF0 ) {
		vec3 I;
		float iridescenceIOR = mix( outsideIOR, eta2, smoothstep( 0.0, 0.03, thinFilmThickness ) );
		float sinTheta2Sq = pow2( outsideIOR / iridescenceIOR ) * ( 1.0 - pow2( cosTheta1 ) );
		float cosTheta2Sq = 1.0 - sinTheta2Sq;
		if ( cosTheta2Sq < 0.0 ) {
			return vec3( 1.0 );
		}
		float cosTheta2 = sqrt( cosTheta2Sq );
		float R0 = IorToFresnel0( iridescenceIOR, outsideIOR );
		float R12 = F_Schlick( R0, 1.0, cosTheta1 );
		float T121 = 1.0 - R12;
		float phi12 = 0.0;
		if ( iridescenceIOR < outsideIOR ) phi12 = PI;
		float phi21 = PI - phi12;
		vec3 baseIOR = Fresnel0ToIor( clamp( baseF0, 0.0, 0.9999 ) );		vec3 R1 = IorToFresnel0( baseIOR, iridescenceIOR );
		vec3 R23 = F_Schlick( R1, 1.0, cosTheta2 );
		vec3 phi23 = vec3( 0.0 );
		if ( baseIOR[ 0 ] < iridescenceIOR ) phi23[ 0 ] = PI;
		if ( baseIOR[ 1 ] < iridescenceIOR ) phi23[ 1 ] = PI;
		if ( baseIOR[ 2 ] < iridescenceIOR ) phi23[ 2 ] = PI;
		float OPD = 2.0 * iridescenceIOR * thinFilmThickness * cosTheta2;
		vec3 phi = vec3( phi21 ) + phi23;
		vec3 R123 = clamp( R12 * R23, 1e-5, 0.9999 );
		vec3 r123 = sqrt( R123 );
		vec3 Rs = pow2( T121 ) * R23 / ( vec3( 1.0 ) - R123 );
		vec3 C0 = R12 + Rs;
		I = C0;
		vec3 Cm = Rs - T121;
		for ( int m = 1; m <= 2; ++ m ) {
			Cm *= r123;
			vec3 Sm = 2.0 * evalSensitivity( float( m ) * OPD, float( m ) * phi );
			I += Cm * Sm;
		}
		return max( I, vec3( 0.0 ) );
	}
#endif`,pm=`#ifdef USE_BUMPMAP
	uniform sampler2D bumpMap;
	uniform float bumpScale;
	vec2 dHdxy_fwd() {
		vec2 dSTdx = dFdx( vBumpMapUv );
		vec2 dSTdy = dFdy( vBumpMapUv );
		float Hll = bumpScale * texture2D( bumpMap, vBumpMapUv ).x;
		float dBx = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdx ).x - Hll;
		float dBy = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdy ).x - Hll;
		return vec2( dBx, dBy );
	}
	vec3 perturbNormalArb( vec3 surf_pos, vec3 surf_norm, vec2 dHdxy, float faceDirection ) {
		vec3 vSigmaX = normalize( dFdx( surf_pos.xyz ) );
		vec3 vSigmaY = normalize( dFdy( surf_pos.xyz ) );
		vec3 vN = surf_norm;
		vec3 R1 = cross( vSigmaY, vN );
		vec3 R2 = cross( vN, vSigmaX );
		float fDet = dot( vSigmaX, R1 ) * faceDirection;
		vec3 vGrad = sign( fDet ) * ( dHdxy.x * R1 + dHdxy.y * R2 );
		return normalize( abs( fDet ) * surf_norm - vGrad );
	}
#endif`,mm=`#if NUM_CLIPPING_PLANES > 0
	vec4 plane;
	#ifdef ALPHA_TO_COVERAGE
		float distanceToPlane, distanceGradient;
		float clipOpacity = 1.0;
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
			distanceGradient = fwidth( distanceToPlane ) / 2.0;
			clipOpacity *= smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			if ( clipOpacity == 0.0 ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			float unionClipOpacity = 1.0;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
				distanceGradient = fwidth( distanceToPlane ) / 2.0;
				unionClipOpacity *= 1.0 - smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			}
			#pragma unroll_loop_end
			clipOpacity *= 1.0 - unionClipOpacity;
		#endif
		diffuseColor.a *= clipOpacity;
		if ( diffuseColor.a == 0.0 ) discard;
	#else
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			if ( dot( vClipPosition, plane.xyz ) > plane.w ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			bool clipped = true;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				clipped = ( dot( vClipPosition, plane.xyz ) > plane.w ) && clipped;
			}
			#pragma unroll_loop_end
			if ( clipped ) discard;
		#endif
	#endif
#endif`,gm=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
#endif`,xm=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
#endif`,vm=`#if NUM_CLIPPING_PLANES > 0
	vClipPosition = - mvPosition.xyz;
#endif`,_m=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	diffuseColor *= vColor;
#endif`,ym=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#endif`,Mm=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	varying vec4 vColor;
#endif`,bm=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	vColor = vec4( 1.0 );
#endif
#ifdef USE_COLOR_ALPHA
	vColor *= color;
#elif defined( USE_COLOR )
	vColor.rgb *= color;
#endif
#ifdef USE_INSTANCING_COLOR
	vColor.rgb *= instanceColor.rgb;
#endif
#ifdef USE_BATCHING_COLOR
	vColor *= getBatchingColor( getIndirectIndex( gl_DrawID ) );
#endif`,Sm=`#define PI 3.141592653589793
#define PI2 6.283185307179586
#define PI_HALF 1.5707963267948966
#define RECIPROCAL_PI 0.3183098861837907
#define RECIPROCAL_PI2 0.15915494309189535
#define EPSILON 1e-6
#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
#define whiteComplement( a ) ( 1.0 - saturate( a ) )
float pow2( const in float x ) { return x*x; }
vec3 pow2( const in vec3 x ) { return x*x; }
float pow3( const in float x ) { return x*x*x; }
float pow4( const in float x ) { float x2 = x*x; return x2*x2; }
float max3( const in vec3 v ) { return max( max( v.x, v.y ), v.z ); }
float average( const in vec3 v ) { return dot( v, vec3( 0.3333333 ) ); }
highp float rand( const in vec2 uv ) {
	const highp float a = 12.9898, b = 78.233, c = 43758.5453;
	highp float dt = dot( uv.xy, vec2( a,b ) ), sn = mod( dt, PI );
	return fract( sin( sn ) * c );
}
#ifdef HIGH_PRECISION
	float precisionSafeLength( vec3 v ) { return length( v ); }
#else
	float precisionSafeLength( vec3 v ) {
		float maxComponent = max3( abs( v ) );
		return length( v / maxComponent ) * maxComponent;
	}
#endif
struct IncidentLight {
	vec3 color;
	vec3 direction;
	bool visible;
};
struct ReflectedLight {
	vec3 directDiffuse;
	vec3 directSpecular;
	vec3 indirectDiffuse;
	vec3 indirectSpecular;
};
#ifdef USE_ALPHAHASH
	varying vec3 vPosition;
#endif
vec3 transformDirection( in vec3 dir, in mat4 matrix ) {
	return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );
}
#define inverseTransformDirection transformDirectionByInverseViewMatrix
vec3 transformNormalByInverseViewMatrix( in vec3 normal, in mat4 viewMatrix ) {
	return normalize( ( vec4( normal, 0.0 ) * viewMatrix ).xyz );
}
vec3 transformDirectionByInverseViewMatrix( in vec3 dir, in mat4 viewMatrix ) {
	return normalize( ( vec4( dir, 0.0 ) * viewMatrix ).xyz );
}
bool isPerspectiveMatrix( mat4 m ) {
	return m[ 2 ][ 3 ] == - 1.0;
}
vec2 equirectUv( in vec3 dir ) {
	float u = atan( dir.z, dir.x ) * RECIPROCAL_PI2 + 0.5;
	float v = asin( clamp( dir.y, - 1.0, 1.0 ) ) * RECIPROCAL_PI + 0.5;
	return vec2( u, v );
}
vec3 BRDF_Lambert( const in vec3 diffuseColor ) {
	return RECIPROCAL_PI * diffuseColor;
}
vec3 F_Schlick( const in vec3 f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
}
float F_Schlick( const in float f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
} // validated`,wm=`vec3 transformedNormal = objectNormal;
#ifdef USE_TANGENT
	vec3 transformedTangent = objectTangent;
#endif
#ifdef USE_BATCHING
	mat3 bm = mat3( batchingMatrix );
	transformedNormal /= vec3( dot( bm[ 0 ], bm[ 0 ] ), dot( bm[ 1 ], bm[ 1 ] ), dot( bm[ 2 ], bm[ 2 ] ) );
	transformedNormal = bm * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = bm * transformedTangent;
	#endif
#endif
#ifdef USE_INSTANCING
	mat3 im = mat3( instanceMatrix );
	transformedNormal /= vec3( dot( im[ 0 ], im[ 0 ] ), dot( im[ 1 ], im[ 1 ] ), dot( im[ 2 ], im[ 2 ] ) );
	transformedNormal = im * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = im * transformedTangent;
	#endif
#endif
transformedNormal = normalMatrix * transformedNormal;
#ifdef FLIP_SIDED
	transformedNormal = - transformedNormal;
#endif
#ifdef USE_TANGENT
	transformedTangent = ( modelViewMatrix * vec4( transformedTangent, 0.0 ) ).xyz;
#endif`,Em=`#ifdef USE_DISPLACEMENTMAP
	uniform sampler2D displacementMap;
	uniform float displacementScale;
	uniform float displacementBias;
#endif`,Am=`#ifdef USE_DISPLACEMENTMAP
	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );
#endif`,Tm=`#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
	#ifdef DECODE_VIDEO_TEXTURE_EMISSIVE
		emissiveColor = sRGBTransferEOTF( emissiveColor );
	#endif
	totalEmissiveRadiance *= emissiveColor.rgb;
#endif`,Cm=`#ifdef USE_EMISSIVEMAP
	uniform sampler2D emissiveMap;
#endif`,Rm="gl_FragColor = linearToOutputTexel( gl_FragColor );",Pm=`vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferEOTF( in vec4 value ) {
	return vec4( mix( pow( value.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), value.rgb * 0.0773993808, vec3( lessThanEqual( value.rgb, vec3( 0.04045 ) ) ) ), value.a );
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}`,Im=`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vec3 cameraToFrag;
		if ( isOrthographic ) {
			cameraToFrag = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToFrag = normalize( vWorldPosition - cameraPosition );
		}
		vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vec3 reflectVec = reflect( cameraToFrag, worldNormal );
		#else
			vec3 reflectVec = refract( cameraToFrag, worldNormal, refractionRatio );
		#endif
	#else
		vec3 reflectVec = vReflect;
	#endif
	#ifdef ENVMAP_TYPE_CUBE
		vec4 envColor = textureCube( envMap, envMapRotation * reflectVec );
		#ifdef ENVMAP_BLENDING_MULTIPLY
			outgoingLight = mix( outgoingLight, outgoingLight * envColor.xyz, specularStrength * reflectivity );
		#elif defined( ENVMAP_BLENDING_MIX )
			outgoingLight = mix( outgoingLight, envColor.xyz, specularStrength * reflectivity );
		#elif defined( ENVMAP_BLENDING_ADD )
			outgoingLight += envColor.xyz * specularStrength * reflectivity;
		#endif
	#endif
#endif`,Nm=`#ifdef USE_ENVMAP
	uniform float envMapIntensity;
	uniform mat3 envMapRotation;
	uniform samplerCube envMap;
	#ifdef ENVMAP_TYPE_PMREM
		float roughnessToMip( const in float roughness ) {
			float r = clamp( roughness, 0.0, 1.0 );
			return ENVMAP_MAX_LOD * r * ( 2.0 - r );
		}
	#endif
#endif`,Lm=`#ifdef USE_ENVMAP
	uniform float reflectivity;
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		varying vec3 vWorldPosition;
		uniform float refractionRatio;
	#else
		varying vec3 vReflect;
	#endif
#endif`,km=`#ifdef USE_ENVMAP
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		
		varying vec3 vWorldPosition;
	#else
		varying vec3 vReflect;
		uniform float refractionRatio;
	#endif
#endif`,Dm=`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vWorldPosition = worldPosition.xyz;
	#else
		vec3 cameraToVertex;
		if ( isOrthographic ) {
			cameraToVertex = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToVertex = normalize( worldPosition.xyz - cameraPosition );
		}
		vec3 worldNormal = transformNormalByInverseViewMatrix( transformedNormal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vReflect = reflect( cameraToVertex, worldNormal );
		#else
			vReflect = refract( cameraToVertex, worldNormal, refractionRatio );
		#endif
	#endif
#endif`,Um=`#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
#endif`,Fm=`#ifdef USE_FOG
	varying float vFogDepth;
#endif`,Om=`#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`,Bm=`#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif`,zm=`#ifdef USE_GRADIENTMAP
	uniform sampler2D gradientMap;
#endif
vec3 getGradientIrradiance( vec3 normal, vec3 lightDirection ) {
	float dotNL = dot( normal, lightDirection );
	vec2 coord = vec2( dotNL * 0.5 + 0.5, 0.0 );
	#ifdef USE_GRADIENTMAP
		return vec3( texture2D( gradientMap, coord ).r );
	#else
		vec2 fw = fwidth( coord ) * 0.5;
		return mix( vec3( 0.7 ), vec3( 1.0 ), smoothstep( 0.7 - fw.x, 0.7 + fw.x, coord.x ) );
	#endif
}`,Vm=`#ifdef USE_LIGHTMAP
	uniform sampler2D lightMap;
	uniform float lightMapIntensity;
#endif`,Gm=`LambertMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularStrength = specularStrength;`,Hm=`varying vec3 vViewPosition;
struct LambertMaterial {
	vec3 diffuseColor;
	float specularStrength;
};
void RE_Direct_Lambert( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Lambert( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Lambert
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert`,Wm=`uniform bool receiveShadow;
uniform vec3 ambientLightColor;
#if defined( USE_LIGHT_PROBES )
	uniform vec3 lightProbe[ 9 ];
#endif
vec3 shGetIrradianceAt( in vec3 normal, in vec3 shCoefficients[ 9 ] ) {
	float x = normal.x, y = normal.y, z = normal.z;
	vec3 result = shCoefficients[ 0 ] * 0.886227;
	result += shCoefficients[ 1 ] * 2.0 * 0.511664 * y;
	result += shCoefficients[ 2 ] * 2.0 * 0.511664 * z;
	result += shCoefficients[ 3 ] * 2.0 * 0.511664 * x;
	result += shCoefficients[ 4 ] * 2.0 * 0.429043 * x * y;
	result += shCoefficients[ 5 ] * 2.0 * 0.429043 * y * z;
	result += shCoefficients[ 6 ] * ( 0.743125 * z * z - 0.247708 );
	result += shCoefficients[ 7 ] * 2.0 * 0.429043 * x * z;
	result += shCoefficients[ 8 ] * 0.429043 * ( x * x - y * y );
	return result;
}
vec3 getLightProbeIrradiance( const in vec3 lightProbe[ 9 ], const in vec3 normal ) {
	vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
	vec3 irradiance = shGetIrradianceAt( worldNormal, lightProbe );
	return irradiance;
}
vec3 getAmbientLightIrradiance( const in vec3 ambientLightColor ) {
	vec3 irradiance = ambientLightColor;
	return irradiance;
}
float getDistanceAttenuation( const in float lightDistance, const in float cutoffDistance, const in float decayExponent ) {
	float distanceFalloff = 1.0 / max( pow( lightDistance, decayExponent ), 0.01 );
	if ( cutoffDistance > 0.0 ) {
		distanceFalloff *= pow2( saturate( 1.0 - pow4( lightDistance / cutoffDistance ) ) );
	}
	return distanceFalloff;
}
float getSpotAttenuation( const in float coneCosine, const in float penumbraCosine, const in float angleCosine ) {
	return smoothstep( coneCosine, penumbraCosine, angleCosine );
}
#if NUM_SUN_LIGHTS > 0
	struct SunLight {
		vec3 direction;
		vec3 color;
	};
	uniform SunLight sunLights[ NUM_SUN_LIGHTS ];
	void getSunLightInfo( const in SunLight sunLight, out IncidentLight light ) {
		light.color = sunLight.color;
		light.direction = sunLight.direction;
		light.visible = true;
	}
#endif
#if NUM_DIR_LIGHTS > 0
	struct DirectionalLight {
		vec3 direction;
		vec3 color;
	};
	uniform DirectionalLight directionalLights[ NUM_DIR_LIGHTS ];
	void getDirectionalLightInfo( const in DirectionalLight directionalLight, out IncidentLight light ) {
		light.color = directionalLight.color;
		light.direction = directionalLight.direction;
		light.visible = true;
	}
#endif
#if NUM_POINT_LIGHTS > 0
	struct PointLight {
		vec3 position;
		vec3 color;
		float distance;
		float decay;
	};
	uniform PointLight pointLights[ NUM_POINT_LIGHTS ];
	void getPointLightInfo( const in PointLight pointLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = pointLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float lightDistance = length( lVector );
		light.color = pointLight.color;
		light.color *= getDistanceAttenuation( lightDistance, pointLight.distance, pointLight.decay );
		light.visible = ( light.color != vec3( 0.0 ) );
	}
#endif
#if NUM_SPOT_LIGHTS > 0
	struct SpotLight {
		vec3 position;
		vec3 direction;
		vec3 color;
		float distance;
		float decay;
		float coneCos;
		float penumbraCos;
	};
	uniform SpotLight spotLights[ NUM_SPOT_LIGHTS ];
	void getSpotLightInfo( const in SpotLight spotLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = spotLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float angleCos = dot( light.direction, spotLight.direction );
		float spotAttenuation = getSpotAttenuation( spotLight.coneCos, spotLight.penumbraCos, angleCos );
		if ( spotAttenuation > 0.0 ) {
			float lightDistance = length( lVector );
			light.color = spotLight.color * spotAttenuation;
			light.color *= getDistanceAttenuation( lightDistance, spotLight.distance, spotLight.decay );
			light.visible = ( light.color != vec3( 0.0 ) );
		} else {
			light.color = vec3( 0.0 );
			light.visible = false;
		}
	}
#endif
#if NUM_RECT_AREA_LIGHTS > 0
	struct RectAreaLight {
		vec3 color;
		vec3 position;
		vec3 halfWidth;
		vec3 halfHeight;
	};
	uniform sampler2D ltc_1;	uniform sampler2D ltc_2;
	uniform RectAreaLight rectAreaLights[ NUM_RECT_AREA_LIGHTS ];
#endif
#if NUM_HEMI_LIGHTS > 0
	struct HemisphereLight {
		vec3 direction;
		vec3 skyColor;
		vec3 groundColor;
	};
	uniform HemisphereLight hemisphereLights[ NUM_HEMI_LIGHTS ];
	vec3 getHemisphereLightIrradiance( const in HemisphereLight hemiLight, const in vec3 normal ) {
		float dotNL = dot( normal, hemiLight.direction );
		float hemiDiffuseWeight = 0.5 * dotNL + 0.5;
		vec3 irradiance = mix( hemiLight.groundColor, hemiLight.skyColor, hemiDiffuseWeight );
		return irradiance;
	}
#endif
#include <lightprobes_pars_fragment>`,Xm=`#ifdef USE_ENVMAP
	vec3 getIBLIrradiance( const in vec3 normal ) {
		#ifdef ENVMAP_TYPE_PMREM
			vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
			vec4 envMapColor = textureLod( envMap, envMapRotation * worldNormal, ENVMAP_MAX_LOD );
			return PI * envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	vec3 getIBLRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
		#ifdef ENVMAP_TYPE_PMREM
			vec3 reflectVec = reflect( - viewDir, normal );
			reflectVec = normalize( mix( reflectVec, normal, pow4( roughness ) ) );
			reflectVec = transformDirectionByInverseViewMatrix( reflectVec, viewMatrix );
			vec4 envMapColor = textureLod( envMap, envMapRotation * reflectVec, roughnessToMip( roughness ) );
			return envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	#ifdef USE_RETROREFLECTION
		vec3 getIBLRetroRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
			#ifdef ENVMAP_TYPE_PMREM
				vec3 retroVec = normalize( mix( viewDir, normal, pow4( roughness ) ) );
				retroVec = transformDirectionByInverseViewMatrix( retroVec, viewMatrix );
				vec4 envMapColor = textureLod( envMap, envMapRotation * retroVec, roughnessToMip( roughness ) );
				return envMapColor.rgb * envMapIntensity;
			#else
				return vec3( 0.0 );
			#endif
		}
	#endif
	#ifdef USE_ANISOTROPY
		vec3 getIBLAnisotropyRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
			#ifdef ENVMAP_TYPE_PMREM
				vec3 bentNormal = cross( bitangent, viewDir );
				bentNormal = normalize( cross( bentNormal, bitangent ) );
				bentNormal = normalize( mix( bentNormal, normal, pow2( pow2( 1.0 - anisotropy * ( 1.0 - roughness ) ) ) ) );
				return getIBLRadiance( viewDir, bentNormal, roughness );
			#else
				return vec3( 0.0 );
			#endif
		}
		#ifdef USE_RETROREFLECTION
			vec3 getIBLAnisotropyRetroRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
				#ifdef ENVMAP_TYPE_PMREM
					vec3 bentNormal = cross( bitangent, viewDir );
					bentNormal = normalize( cross( bentNormal, bitangent ) );
					bentNormal = normalize( mix( bentNormal, normal, pow2( pow2( 1.0 - anisotropy * ( 1.0 - roughness ) ) ) ) );
					return getIBLRetroRadiance( viewDir, bentNormal, roughness );
				#else
					return vec3( 0.0 );
				#endif
			}
		#endif
	#endif
#endif`,qm=`ToonMaterial material;
material.diffuseColor = diffuseColor.rgb;`,Ym=`varying vec3 vViewPosition;
struct ToonMaterial {
	vec3 diffuseColor;
};
void RE_Direct_Toon( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	vec3 irradiance = getGradientIrradiance( geometryNormal, directLight.direction ) * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Toon( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Toon
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`,Zm=`BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;`,Jm=`varying vec3 vViewPosition;
struct BlinnPhongMaterial {
	vec3 diffuseColor;
	vec3 specularColor;
	float specularShininess;
	float specularStrength;
};
void RE_Direct_BlinnPhong( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
	reflectedLight.directSpecular += irradiance * BRDF_BlinnPhong( directLight.direction, geometryViewDir, geometryNormal, material.specularColor, material.specularShininess ) * material.specularStrength;
}
void RE_IndirectDiffuse_BlinnPhong( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_BlinnPhong
#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong`,$m=`PhysicalMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.diffuseContribution = diffuseColor.rgb * ( 1.0 - metalnessFactor );
material.metalness = metalnessFactor;
vec3 dxy = max( abs( dFdx( nonPerturbedNormal ) ), abs( dFdy( nonPerturbedNormal ) ) );
float geometryRoughness = max( max( dxy.x, dxy.y ), dxy.z );
material.roughness = max( roughnessFactor, 0.045 );
material.roughness += geometryRoughness;
material.roughness = min( material.roughness, 1.0 );
#ifdef USE_DIFFUSE_ROUGHNESS
	float diffuseRoughnessFactor = diffuseRoughness;
	#ifdef USE_DIFFUSE_ROUGHNESSMAP
		diffuseRoughnessFactor *= texture2D( diffuseRoughnessMap, vDiffuseRoughnessMapUv ).r;
	#endif
	material.diffuseRoughness = saturate( diffuseRoughnessFactor );
#endif
#ifdef IOR
	material.ior = ior;
	#ifdef USE_SPECULAR
		float specularIntensityFactor = specularIntensity;
		vec3 specularColorFactor = specularColor;
		#ifdef USE_SPECULAR_COLORMAP
			specularColorFactor *= texture2D( specularColorMap, vSpecularColorMapUv ).rgb;
		#endif
		#ifdef USE_SPECULAR_INTENSITYMAP
			specularIntensityFactor *= texture2D( specularIntensityMap, vSpecularIntensityMapUv ).a;
		#endif
		material.specularF90 = mix( specularIntensityFactor, 1.0, metalnessFactor );
	#else
		float specularIntensityFactor = 1.0;
		vec3 specularColorFactor = vec3( 1.0 );
		material.specularF90 = 1.0;
	#endif
	material.specularColor = min( pow2( ( material.ior - 1.0 ) / ( material.ior + 1.0 ) ) * specularColorFactor, vec3( 1.0 ) ) * specularIntensityFactor;
	material.specularColorBlended = mix( material.specularColor, diffuseColor.rgb, metalnessFactor );
#else
	material.specularColor = vec3( 0.04 );
	material.specularColorBlended = mix( material.specularColor, diffuseColor.rgb, metalnessFactor );
	material.specularF90 = 1.0;
#endif
#ifdef USE_CLEARCOAT
	material.clearcoat = clearcoat;
	material.clearcoatRoughness = clearcoatRoughness;
	material.clearcoatF0 = vec3( 0.04 );
	material.clearcoatF90 = 1.0;
	#ifdef USE_CLEARCOATMAP
		material.clearcoat *= texture2D( clearcoatMap, vClearcoatMapUv ).x;
	#endif
	#ifdef USE_CLEARCOAT_ROUGHNESSMAP
		material.clearcoatRoughness *= texture2D( clearcoatRoughnessMap, vClearcoatRoughnessMapUv ).y;
	#endif
	material.clearcoat = saturate( material.clearcoat );	material.clearcoatRoughness = max( material.clearcoatRoughness, 0.045 );
	material.clearcoatRoughness += geometryRoughness;
	material.clearcoatRoughness = min( material.clearcoatRoughness, 1.0 );
#endif
#ifdef USE_DISPERSION
	material.dispersion = dispersion;
#endif
#ifdef USE_RETROREFLECTION
	material.retroreflectivity = retroreflectivity;
#endif
#ifdef USE_IRIDESCENCE
	material.iridescence = iridescence;
	material.iridescenceIOR = iridescenceIOR;
	#ifdef USE_IRIDESCENCEMAP
		material.iridescence *= texture2D( iridescenceMap, vIridescenceMapUv ).r;
	#endif
	#ifdef USE_IRIDESCENCE_THICKNESSMAP
		material.iridescenceThickness = (iridescenceThicknessMaximum - iridescenceThicknessMinimum) * texture2D( iridescenceThicknessMap, vIridescenceThicknessMapUv ).g + iridescenceThicknessMinimum;
	#else
		material.iridescenceThickness = iridescenceThicknessMaximum;
	#endif
#endif
#ifdef USE_SHEEN
	material.sheenColor = sheenColor;
	#ifdef USE_SHEEN_COLORMAP
		material.sheenColor *= texture2D( sheenColorMap, vSheenColorMapUv ).rgb;
	#endif
	material.sheenRoughness = clamp( sheenRoughness, 0.0001, 1.0 );
	#ifdef USE_SHEEN_ROUGHNESSMAP
		material.sheenRoughness *= texture2D( sheenRoughnessMap, vSheenRoughnessMapUv ).a;
	#endif
#endif
#ifdef USE_ANISOTROPY
	#ifdef USE_ANISOTROPYMAP
		mat2 anisotropyMat = mat2( anisotropyVector.x, anisotropyVector.y, - anisotropyVector.y, anisotropyVector.x );
		vec3 anisotropyPolar = texture2D( anisotropyMap, vAnisotropyMapUv ).rgb;
		vec2 anisotropyV = anisotropyMat * normalize( 2.0 * anisotropyPolar.rg - vec2( 1.0 ) ) * anisotropyPolar.b;
	#else
		vec2 anisotropyV = anisotropyVector;
	#endif
	material.anisotropy = length( anisotropyV );
	if( material.anisotropy == 0.0 ) {
		anisotropyV = vec2( 1.0, 0.0 );
	} else {
		anisotropyV /= material.anisotropy;
		material.anisotropy = saturate( material.anisotropy );
	}
	material.alphaT = mix( pow2( material.roughness ), 1.0, pow2( material.anisotropy ) );
	material.anisotropyT = tbn[ 0 ] * anisotropyV.x + tbn[ 1 ] * anisotropyV.y;
	material.anisotropyB = tbn[ 1 ] * anisotropyV.x - tbn[ 0 ] * anisotropyV.y;
#endif`,Km=`uniform sampler2D dfgLUT;
struct PhysicalMaterial {
	vec3 diffuseColor;
	vec3 diffuseContribution;
	vec3 specularColor;
	vec3 specularColorBlended;
	float roughness;
	float metalness;
	float specularF90;
	float dispersion;
	vec2 dfg;
	vec3 multiScatteringCompensation;
	#ifdef USE_DIFFUSE_ROUGHNESS
		float diffuseRoughness;
	#endif
	#ifdef USE_RETROREFLECTION
		float retroreflectivity;
	#endif
	#ifdef USE_CLEARCOAT
		float clearcoat;
		float clearcoatRoughness;
		vec3 clearcoatF0;
		float clearcoatF90;
	#endif
	#ifdef USE_IRIDESCENCE
		float iridescence;
		float iridescenceIOR;
		float iridescenceThickness;
		vec3 iridescenceFresnel;
		vec3 iridescenceF0Dielectric;
		vec3 iridescenceF0Metallic;
	#endif
	#ifdef USE_SHEEN
		vec3 sheenColor;
		float sheenRoughness;
	#endif
	#ifdef IOR
		float ior;
	#endif
	#ifdef USE_TRANSMISSION
		float transmission;
		float transmissionAlpha;
		float thickness;
		float attenuationDistance;
		vec3 attenuationColor;
	#endif
	#ifdef USE_ANISOTROPY
		float anisotropy;
		float alphaT;
		vec3 anisotropyT;
		vec3 anisotropyB;
	#endif
};
vec3 clearcoatSpecularDirect = vec3( 0.0 );
vec3 clearcoatSpecularIndirect = vec3( 0.0 );
vec3 sheenSpecularDirect = vec3( 0.0 );
vec3 sheenSpecularIndirect = vec3(0.0 );
vec3 Schlick_to_F0( const in vec3 f, const in float f90, const in float dotVH ) {
    float x = clamp( 1.0 - dotVH, 0.0, 1.0 );
    float x2 = x * x;
    float x5 = clamp( x * x2 * x2, 0.0, 0.9999 );
    return ( f - vec3( f90 ) * x5 ) / ( 1.0 - x5 );
}
#ifdef USE_DIFFUSE_ROUGHNESS
	const float EON_EPSILON = 1e-7;
	float FON_DirectionalAlbedo( const in float mu, const in float roughness, const in float A ) {
		float muComp = 1.0 - mu;
		float gOverPi = muComp * ( 0.0571085289 + muComp * ( 0.491881867 + muComp * ( - 0.332181442 + muComp * 0.0714429953 ) ) );
		return A * ( 1.0 + roughness * gOverPi );
	}
	vec3 BRDF_EON( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in vec3 diffuseColor, const in float roughness ) {
		vec3 rho = saturate( diffuseColor );
		if ( roughness <= EON_EPSILON ) return BRDF_Lambert( rho );
		float dotNL = saturate( dot( normal, lightDir ) );
		float dotNV = saturate( dot( normal, viewDir ) );
		float s = dot( lightDir, viewDir ) - dotNL * dotNV;
		float sOverT = ( s > 0.0 ) ? s / max( max( dotNL, dotNV ), EON_EPSILON ) : s;
		float A = 1.0 / ( 1.0 + ( 0.5 - 2.0 / ( 3.0 * PI ) ) * roughness );
		vec3 singleScatter = rho * RECIPROCAL_PI * A * ( 1.0 + roughness * sOverT );
		float averageAlbedo = A * ( 1.0 + ( 2.0 / 3.0 - 28.0 / ( 15.0 * PI ) ) * roughness );
		float albedoV = FON_DirectionalAlbedo( dotNV, roughness, A );
		float albedoL = FON_DirectionalAlbedo( dotNL, roughness, A );
		vec3 rhoMultiScatter = rho * rho * averageAlbedo / max( vec3( EON_EPSILON ), vec3( 1.0 ) - rho * ( 1.0 - averageAlbedo ) );
		vec3 multiScatter = rhoMultiScatter * RECIPROCAL_PI
			* max( EON_EPSILON, 1.0 - albedoV )
			* max( EON_EPSILON, 1.0 - albedoL )
			/ max( EON_EPSILON, 1.0 - averageAlbedo );
		return singleScatter + multiScatter;
	}
	vec3 EON_DirectionalAlbedo( const in vec3 diffuseColor, const in float roughness, const in float dotNV ) {
		vec3 rho = saturate( diffuseColor );
		if ( roughness <= EON_EPSILON ) return rho;
		float A = 1.0 / ( 1.0 + ( 0.5 - 2.0 / ( 3.0 * PI ) ) * roughness );
		float directionalAlbedo = FON_DirectionalAlbedo( dotNV, roughness, A );
		float averageAlbedo = A * ( 1.0 + ( 2.0 / 3.0 - 28.0 / ( 15.0 * PI ) ) * roughness );
		vec3 rhoMultiScatter = rho * rho * averageAlbedo / max( vec3( EON_EPSILON ), vec3( 1.0 ) - rho * ( 1.0 - averageAlbedo ) );
		return rho * directionalAlbedo + rhoMultiScatter * ( 1.0 - directionalAlbedo );
	}
#endif
float V_GGX_SmithCorrelated( const in float alpha, const in float dotNL, const in float dotNV ) {
	float a2 = pow2( alpha );
	float gv = dotNL * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNV ) );
	float gl = dotNV * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNL ) );
	return 0.5 / max( gv + gl, EPSILON );
}
float D_GGX( const in float alpha, const in float dotNH ) {
	float a2 = pow2( alpha );
	float denom = pow2( dotNH ) * ( a2 - 1.0 ) + 1.0;
	return RECIPROCAL_PI * a2 / pow2( denom );
}
#ifdef USE_ANISOTROPY
	float V_GGX_SmithCorrelated_Anisotropic( const in float alphaT, const in float alphaB, const in float dotTV, const in float dotBV, const in float dotTL, const in float dotBL, const in float dotNV, const in float dotNL ) {
		float gv = dotNL * length( vec3( alphaT * dotTV, alphaB * dotBV, dotNV ) );
		float gl = dotNV * length( vec3( alphaT * dotTL, alphaB * dotBL, dotNL ) );
		return 0.5 / max( gv + gl, EPSILON );
	}
	float D_GGX_Anisotropic( const in float alphaT, const in float alphaB, const in float dotNH, const in float dotTH, const in float dotBH ) {
		float a2 = alphaT * alphaB;
		highp vec3 v = vec3( alphaB * dotTH, alphaT * dotBH, a2 * dotNH );
		highp float v2 = dot( v, v );
		float w2 = a2 / v2;
		return RECIPROCAL_PI * a2 * pow2 ( w2 );
	}
#endif
#ifdef USE_CLEARCOAT
	vec3 BRDF_GGX_Clearcoat( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material) {
		vec3 f0 = material.clearcoatF0;
		float f90 = material.clearcoatF90;
		float roughness = max( material.clearcoatRoughness, 0.045 );
		float alpha = pow2( roughness );
		vec3 halfDir = normalize( lightDir + viewDir );
		float dotNL = saturate( dot( normal, lightDir ) );
		float dotNV = saturate( dot( normal, viewDir ) );
		float dotNH = saturate( dot( normal, halfDir ) );
		float dotVH = saturate( dot( viewDir, halfDir ) );
		vec3 F = F_Schlick( f0, f90, dotVH );
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
		return F * ( V * D );
	}
#endif
vec3 BRDF_GGX( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material ) {
	vec3 f0 = material.specularColorBlended;
	float f90 = material.specularF90;
	float roughness = max( material.roughness, 0.045 );
	float alpha = pow2( roughness );
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( f0, f90, dotVH );
	#ifdef USE_IRIDESCENCE
		F = mix( F, material.iridescenceFresnel, material.iridescence );
	#endif
	#ifdef USE_ANISOTROPY
		float dotTL = dot( material.anisotropyT, lightDir );
		float dotTV = dot( material.anisotropyT, viewDir );
		float dotTH = dot( material.anisotropyT, halfDir );
		float dotBL = dot( material.anisotropyB, lightDir );
		float dotBV = dot( material.anisotropyB, viewDir );
		float dotBH = dot( material.anisotropyB, halfDir );
		float alphaT = max( material.alphaT, alpha );
		float V = V_GGX_SmithCorrelated_Anisotropic( alphaT, alpha, dotTV, dotBV, dotTL, dotBL, dotNV, dotNL );
		float D = D_GGX_Anisotropic( alphaT, alpha, dotNH, dotTH, dotBH );
	#else
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
	#endif
	return F * ( V * D );
}
vec2 LTC_Uv( const in vec3 N, const in vec3 V, const in float roughness ) {
	const float LUT_SIZE = 64.0;
	const float LUT_SCALE = ( LUT_SIZE - 1.0 ) / LUT_SIZE;
	const float LUT_BIAS = 0.5 / LUT_SIZE;
	float dotNV = saturate( dot( N, V ) );
	vec2 uv = vec2( roughness, sqrt( 1.0 - dotNV ) );
	uv = uv * LUT_SCALE + LUT_BIAS;
	return uv;
}
float LTC_ClippedSphereFormFactor( const in vec3 f ) {
	float l = length( f );
	return max( ( l * l + f.z ) / ( l + 1.0 ), 0.0 );
}
vec3 LTC_EdgeVectorFormFactor( const in vec3 v1, const in vec3 v2 ) {
	float x = dot( v1, v2 );
	float y = abs( x );
	float a = 0.8543985 + ( 0.4965155 + 0.0145206 * y ) * y;
	float b = 3.4175940 + ( 4.1616724 + y ) * y;
	float v = a / b;
	float theta_sintheta = ( x > 0.0 ) ? v : 0.5 * inversesqrt( max( 1.0 - x * x, 1e-7 ) ) - v;
	return cross( v1, v2 ) * theta_sintheta;
}
vec3 LTC_Evaluate( const in vec3 N, const in vec3 V, const in vec3 P, const in mat3 mInv, const in vec3 rectCoords[ 4 ] ) {
	vec3 v1 = rectCoords[ 1 ] - rectCoords[ 0 ];
	vec3 v2 = rectCoords[ 3 ] - rectCoords[ 0 ];
	vec3 lightNormal = cross( v1, v2 );
	if( dot( lightNormal, P - rectCoords[ 0 ] ) < 0.0 ) return vec3( 0.0 );
	vec3 T1, T2;
	T1 = normalize( V - N * dot( V, N ) );
	T2 = - cross( N, T1 );
	mat3 mat = mInv * transpose( mat3( T1, T2, N ) );
	vec3 coords[ 4 ];
	coords[ 0 ] = mat * ( rectCoords[ 0 ] - P );
	coords[ 1 ] = mat * ( rectCoords[ 1 ] - P );
	coords[ 2 ] = mat * ( rectCoords[ 2 ] - P );
	coords[ 3 ] = mat * ( rectCoords[ 3 ] - P );
	coords[ 0 ] = normalize( coords[ 0 ] );
	coords[ 1 ] = normalize( coords[ 1 ] );
	coords[ 2 ] = normalize( coords[ 2 ] );
	coords[ 3 ] = normalize( coords[ 3 ] );
	vec3 vectorFormFactor = vec3( 0.0 );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 0 ], coords[ 1 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 1 ], coords[ 2 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 2 ], coords[ 3 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 3 ], coords[ 0 ] );
	float result = LTC_ClippedSphereFormFactor( vectorFormFactor );
	return vec3( result );
}
#if defined( USE_SHEEN )
float D_Charlie( float roughness, float dotNH ) {
	float alpha = pow2( roughness );
	float invAlpha = 1.0 / alpha;
	float cos2h = dotNH * dotNH;
	float sin2h = max( 1.0 - cos2h, 0.0078125 );
	return ( 2.0 + invAlpha ) * pow( sin2h, invAlpha * 0.5 ) / ( 2.0 * PI );
}
float V_Neubelt( float dotNV, float dotNL ) {
	return saturate( 1.0 / ( 4.0 * ( dotNL + dotNV - dotNL * dotNV ) ) );
}
vec3 BRDF_Sheen( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, vec3 sheenColor, const in float sheenRoughness ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float D = D_Charlie( sheenRoughness, dotNH );
	float V = V_Neubelt( dotNV, dotNL );
	return sheenColor * ( D * V );
}
#endif
float IBLSheenBRDF( const in vec3 normal, const in vec3 viewDir, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	float r2 = roughness * roughness;
	float rInv = 1.0 / ( roughness + 0.1 );
	float a = -1.9362 + 1.0678 * roughness + 0.4573 * r2 - 0.8469 * rInv;
	float b = -0.6014 + 0.5538 * roughness - 0.4670 * r2 - 0.1255 * rInv;
	float DG = exp( a * dotNV + b );
	return saturate( DG );
}
vec3 EnvironmentBRDF( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	vec2 fab = texture2D( dfgLUT, vec2( roughness, dotNV ) ).rg;
	return specularColor * fab.x + specularF90 * fab.y;
}
#ifdef USE_IRIDESCENCE
void computeMultiscatteringIridescence( const in vec2 fab, const in vec3 specularColor, const in float specularF90, const in float iridescence, const in vec3 iridescenceF0, inout vec3 singleScatter, inout vec3 multiScatter ) {
#else
void computeMultiscattering( const in vec2 fab, const in vec3 specularColor, const in float specularF90, inout vec3 singleScatter, inout vec3 multiScatter ) {
#endif
	#ifdef USE_IRIDESCENCE
		vec3 Fr = mix( specularColor, iridescenceF0, iridescence );
	#else
		vec3 Fr = specularColor;
	#endif
	vec3 FssEss = Fr * fab.x + specularF90 * fab.y;
	float Ess = fab.x + fab.y;
	float Ems = 1.0 - Ess;
	vec3 Favg = Fr + ( 1.0 - Fr ) * 0.047619;	vec3 Fms = FssEss * Favg / ( 1.0 - Ems * Favg );
	singleScatter += FssEss;
	multiScatter += Fms * Ems;
}
#if NUM_RECT_AREA_LIGHTS > 0
	void RE_Direct_RectArea_Physical( const in RectAreaLight rectAreaLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
		vec3 normal = geometryNormal;
		vec3 viewDir = geometryViewDir;
		vec3 position = geometryPosition;
		vec3 lightPos = rectAreaLight.position;
		vec3 halfWidth = rectAreaLight.halfWidth;
		vec3 halfHeight = rectAreaLight.halfHeight;
		vec3 lightColor = rectAreaLight.color;
		float roughness = material.roughness;
		vec3 rectCoords[ 4 ];
		rectCoords[ 0 ] = lightPos + halfWidth - halfHeight;		rectCoords[ 1 ] = lightPos - halfWidth - halfHeight;
		rectCoords[ 2 ] = lightPos - halfWidth + halfHeight;
		rectCoords[ 3 ] = lightPos + halfWidth + halfHeight;
		vec2 uv = LTC_Uv( normal, viewDir, roughness );
		vec4 t1 = texture2D( ltc_1, uv );
		vec4 t2 = texture2D( ltc_2, uv );
		mat3 mInv = mat3(
			vec3( t1.x, 0, t1.y ),
			vec3(    0, 1,    0 ),
			vec3( t1.z, 0, t1.w )
		);
		vec3 fresnel = ( material.specularColorBlended * t2.x + ( material.specularF90 - material.specularColorBlended ) * t2.y );
		reflectedLight.directSpecular += lightColor * fresnel * LTC_Evaluate( normal, viewDir, position, mInv, rectCoords );
		reflectedLight.directDiffuse += lightColor * material.diffuseContribution * LTC_Evaluate( normal, viewDir, position, mat3( 1.0 ), rectCoords );
		#ifdef USE_CLEARCOAT
			vec3 Ncc = geometryClearcoatNormal;
			vec2 uvClearcoat = LTC_Uv( Ncc, viewDir, material.clearcoatRoughness );
			vec4 t1Clearcoat = texture2D( ltc_1, uvClearcoat );
			vec4 t2Clearcoat = texture2D( ltc_2, uvClearcoat );
			mat3 mInvClearcoat = mat3(
				vec3( t1Clearcoat.x, 0, t1Clearcoat.y ),
				vec3(             0, 1,             0 ),
				vec3( t1Clearcoat.z, 0, t1Clearcoat.w )
			);
			vec3 fresnelClearcoat = material.clearcoatF0 * t2Clearcoat.x + ( material.clearcoatF90 - material.clearcoatF0 ) * t2Clearcoat.y;
			clearcoatSpecularDirect += lightColor * fresnelClearcoat * LTC_Evaluate( Ncc, viewDir, position, mInvClearcoat, rectCoords );
		#endif
	}
#endif
void RE_Direct_Physical( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	#ifdef USE_CLEARCOAT
		float dotNLcc = saturate( dot( geometryClearcoatNormal, directLight.direction ) );
		vec3 ccIrradiance = dotNLcc * directLight.color;
		clearcoatSpecularDirect += ccIrradiance * BRDF_GGX_Clearcoat( directLight.direction, geometryViewDir, geometryClearcoatNormal, material );
	#endif
	#ifdef USE_SHEEN
 
 		sheenSpecularDirect += irradiance * BRDF_Sheen( directLight.direction, geometryViewDir, geometryNormal, material.sheenColor, material.sheenRoughness );
 
 		float sheenAlbedoV = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
 		float sheenAlbedoL = IBLSheenBRDF( geometryNormal, directLight.direction, material.sheenRoughness );
 
 		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * max( sheenAlbedoV, sheenAlbedoL );
 
 		irradiance *= sheenEnergyComp;
 
 	#endif
	vec3 specularBRDF = BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );
	#ifdef USE_RETROREFLECTION
		vec3 retroViewDir = reflect( - geometryViewDir, geometryNormal );
		vec3 retroSpecularBRDF = BRDF_GGX( directLight.direction, retroViewDir, geometryNormal, material );
		specularBRDF = mix( specularBRDF, retroSpecularBRDF, saturate( material.retroreflectivity ) );
	#endif
	reflectedLight.directSpecular += irradiance * specularBRDF * material.multiScatteringCompensation;
	vec3 halfDir = normalize( directLight.direction + geometryViewDir );
	float dotVH = saturate( dot( geometryViewDir, halfDir ) );
	vec3 F = F_Schlick( material.specularColor, material.specularF90, dotVH );
	#ifdef USE_RETROREFLECTION
		vec3 retroHalfDir = normalize( directLight.direction + retroViewDir );
		float dotRetroVH = saturate( dot( retroViewDir, retroHalfDir ) );
		vec3 retroF = F_Schlick( material.specularColor, material.specularF90, dotRetroVH );
		F = mix( F, retroF, saturate( material.retroreflectivity ) );
	#endif
	#ifdef USE_DIFFUSE_ROUGHNESS
		vec3 diffuseBRDF = BRDF_EON( directLight.direction, geometryViewDir, geometryNormal, material.diffuseColor, material.diffuseRoughness ) * ( 1.0 - material.metalness );
	#else
		vec3 diffuseBRDF = BRDF_Lambert( material.diffuseContribution );
	#endif
	reflectedLight.directDiffuse += irradiance * diffuseBRDF * ( 1.0 - F );
}
void RE_IndirectDiffuse_Physical( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	vec3 singleScattering = vec3( 0.0 );
	vec3 multiScattering = vec3( 0.0 );
	#ifdef USE_IRIDESCENCE
		computeMultiscatteringIridescence( material.dfg, material.specularColor, material.specularF90, material.iridescence, material.iridescenceF0Dielectric, singleScattering, multiScattering );
	#else
		computeMultiscattering( material.dfg, material.specularColor, material.specularF90, singleScattering, multiScattering );
	#endif
	#ifdef USE_DIFFUSE_ROUGHNESS
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		vec3 diffuseAlbedo = EON_DirectionalAlbedo( material.diffuseColor, material.diffuseRoughness, dotNV ) * ( 1.0 - material.metalness );
		vec3 diffuse = irradiance * RECIPROCAL_PI * diffuseAlbedo * ( 1.0 - singleScattering - multiScattering );
	#else
		vec3 diffuse = irradiance * BRDF_Lambert( material.diffuseContribution ) * ( 1.0 - singleScattering - multiScattering );
	#endif
	#ifdef USE_SHEEN
		float sheenAlbedo = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
		sheenSpecularIndirect += irradiance * material.sheenColor * sheenAlbedo * RECIPROCAL_PI;
		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * sheenAlbedo;
		diffuse *= sheenEnergyComp;
	#endif
	reflectedLight.indirectDiffuse += diffuse;
}
void RE_IndirectSpecular_Physical( const in vec3 radiance, const in vec3 irradiance, const in vec3 clearcoatRadiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight) {
	#ifdef USE_CLEARCOAT
		clearcoatSpecularIndirect += clearcoatRadiance * EnvironmentBRDF( geometryClearcoatNormal, geometryViewDir, material.clearcoatF0, material.clearcoatF90, material.clearcoatRoughness );
	#endif
	#ifdef USE_SHEEN
		sheenSpecularIndirect += irradiance * material.sheenColor * IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness ) * RECIPROCAL_PI;
 	#endif
	vec3 singleScatteringDielectric = vec3( 0.0 );
	vec3 multiScatteringDielectric = vec3( 0.0 );
	vec3 singleScatteringMetallic = vec3( 0.0 );
	vec3 multiScatteringMetallic = vec3( 0.0 );
	#ifdef USE_IRIDESCENCE
		computeMultiscatteringIridescence( material.dfg, material.specularColor, material.specularF90, material.iridescence, material.iridescenceF0Dielectric, singleScatteringDielectric, multiScatteringDielectric );
		computeMultiscatteringIridescence( material.dfg, material.diffuseColor, material.specularF90, material.iridescence, material.iridescenceF0Metallic, singleScatteringMetallic, multiScatteringMetallic );
	#else
		computeMultiscattering( material.dfg, material.specularColor, material.specularF90, singleScatteringDielectric, multiScatteringDielectric );
		computeMultiscattering( material.dfg, material.diffuseColor, material.specularF90, singleScatteringMetallic, multiScatteringMetallic );
	#endif
	vec3 singleScattering = mix( singleScatteringDielectric, singleScatteringMetallic, material.metalness );
	vec3 multiScattering = mix( multiScatteringDielectric, multiScatteringMetallic, material.metalness );
	vec3 totalScatteringDielectric = singleScatteringDielectric + multiScatteringDielectric;
	#ifdef USE_DIFFUSE_ROUGHNESS
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		vec3 diffuse = EON_DirectionalAlbedo( material.diffuseColor, material.diffuseRoughness, dotNV ) * ( 1.0 - material.metalness ) * ( 1.0 - totalScatteringDielectric );
	#else
		vec3 diffuse = material.diffuseContribution * ( 1.0 - totalScatteringDielectric );
	#endif
	vec3 cosineWeightedIrradiance = irradiance * RECIPROCAL_PI;
	vec3 indirectSpecular = radiance * singleScattering;
	indirectSpecular += multiScattering * cosineWeightedIrradiance;
	vec3 indirectDiffuse = diffuse * cosineWeightedIrradiance;
	#ifdef USE_SHEEN
		float sheenAlbedo = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * sheenAlbedo;
		indirectSpecular *= sheenEnergyComp;
		indirectDiffuse *= sheenEnergyComp;
	#endif
	reflectedLight.indirectSpecular += indirectSpecular;
	reflectedLight.indirectDiffuse += indirectDiffuse;
}
#define RE_Direct				RE_Direct_Physical
#define RE_Direct_RectArea		RE_Direct_RectArea_Physical
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Physical
#define RE_IndirectSpecular		RE_IndirectSpecular_Physical
float computeSpecularOcclusion( const in float dotNV, const in float ambientOcclusion, const in float roughness ) {
	return saturate( pow( dotNV + ambientOcclusion, exp2( - 16.0 * roughness - 1.0 ) ) - 1.0 + ambientOcclusion );
}`,Qm=`
vec3 geometryPosition = - vViewPosition;
vec3 geometryNormal = normal;
vec3 geometryViewDir = ( isOrthographic ) ? vec3( 0, 0, 1 ) : normalize( vViewPosition );
vec3 geometryClearcoatNormal = vec3( 0.0 );
#ifdef USE_CLEARCOAT
	geometryClearcoatNormal = clearcoatNormal;
#endif
#ifdef USE_IRIDESCENCE
	float dotNVi = saturate( dot( normal, geometryViewDir ) );
	if ( material.iridescenceThickness == 0.0 ) {
		material.iridescence = 0.0;
	} else {
		material.iridescence = saturate( material.iridescence );
	}
	if ( material.iridescence > 0.0 ) {
		vec3 iridescenceFresnelDielectric = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.specularColor );
		vec3 iridescenceFresnelMetallic = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.diffuseColor );
		material.iridescenceFresnel = mix( iridescenceFresnelDielectric, iridescenceFresnelMetallic, material.metalness );
		material.iridescenceF0Dielectric = Schlick_to_F0( iridescenceFresnelDielectric, 1.0, dotNVi );
		material.iridescenceF0Metallic = Schlick_to_F0( iridescenceFresnelMetallic, 1.0, dotNVi );
	}
#endif
#ifdef STANDARD
	float dotNVms = saturate( dot( geometryNormal, geometryViewDir ) );
	material.dfg = texture2D( dfgLUT, vec2( material.roughness, dotNVms ) ).rg;
	#if ( NUM_SUN_LIGHTS > 0 || NUM_DIR_LIGHTS > 0 || NUM_POINT_LIGHTS > 0 || NUM_SPOT_LIGHTS > 0 )
		float EssMs = material.dfg.x + material.dfg.y;
		material.multiScatteringCompensation = 1.0 + material.specularColorBlended * ( 1.0 / EssMs - 1.0 );
	#endif
#endif
IncidentLight directLight;
#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )
	PointLight pointLight;
	#if defined( USE_SHADOWMAP ) && NUM_POINT_LIGHT_SHADOWS > 0
	PointLightShadow pointLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) {
		pointLight = pointLights[ i ];
		getPointLightInfo( pointLight, geometryPosition, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_POINT_LIGHT_SHADOWS ) && ( defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_BASIC ) )
		pointLightShadow = pointLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getPointShadow( pointShadowMap[ i ], pointLightShadow.shadowMapSize, pointLightShadow.shadowIntensity, pointLightShadow.shadowBias, pointLightShadow.shadowRadius, vPointShadowCoord[ i ], pointLightShadow.shadowCameraNear, pointLightShadow.shadowCameraFar ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )
	SpotLight spotLight;
	vec4 spotColor;
	vec3 spotLightCoord;
	bool inSpotLightMap;
	#if defined( USE_SHADOWMAP ) && NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHTS; i ++ ) {
		spotLight = spotLights[ i ];
		getSpotLightInfo( spotLight, geometryPosition, directLight );
		#if ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#define SPOT_LIGHT_MAP_INDEX UNROLLED_LOOP_INDEX
		#elif ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		#define SPOT_LIGHT_MAP_INDEX NUM_SPOT_LIGHT_MAPS
		#else
		#define SPOT_LIGHT_MAP_INDEX ( UNROLLED_LOOP_INDEX - NUM_SPOT_LIGHT_SHADOWS + NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#endif
		#if ( SPOT_LIGHT_MAP_INDEX < NUM_SPOT_LIGHT_MAPS )
			spotLightCoord = vSpotLightCoord[ i ].xyz / vSpotLightCoord[ i ].w;
			inSpotLightMap = all( lessThan( abs( spotLightCoord * 2. - 1. ), vec3( 1.0 ) ) );
			spotColor = texture2D( spotLightMap[ SPOT_LIGHT_MAP_INDEX ], spotLightCoord.xy );
			directLight.color = inSpotLightMap ? directLight.color * spotColor.rgb : directLight.color;
		#endif
		#undef SPOT_LIGHT_MAP_INDEX
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		spotLightShadow = spotLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( spotShadowMap[ i ], spotLightShadow.shadowMapSize, spotLightShadow.shadowIntensity, spotLightShadow.shadowBias, spotLightShadow.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_SUN_LIGHTS > 0 ) && defined( RE_Direct )
	SunLight sunLight;
	#if defined( USE_SHADOWMAP ) && NUM_SUN_LIGHT_SHADOWS > 0
	SunLightShadow sunLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SUN_LIGHTS; i ++ ) {
		sunLight = sunLights[ i ];
		getSunLightInfo( sunLight, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SUN_LIGHT_SHADOWS )
		sunLightShadow = sunLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getSunShadow( sunShadowMap[ i ], sunLightShadow, UNROLLED_LOOP_INDEX ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
	DirectionalLight directionalLight;
	#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {
		directionalLight = directionalLights[ i ];
		getDirectionalLightInfo( directionalLight, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS )
		directionalLightShadow = directionalLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_RECT_AREA_LIGHTS > 0 ) && defined( RE_Direct_RectArea )
	RectAreaLight rectAreaLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_RECT_AREA_LIGHTS; i ++ ) {
		rectAreaLight = rectAreaLights[ i ];
		RE_Direct_RectArea( rectAreaLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if defined( RE_IndirectDiffuse )
	vec3 iblIrradiance = vec3( 0.0 );
	vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );
	#if defined( USE_LIGHT_PROBES )
		irradiance += getLightProbeIrradiance( lightProbe, geometryNormal );
	#endif
	#if ( NUM_HEMI_LIGHTS > 0 )
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_HEMI_LIGHTS; i ++ ) {
			irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal );
		}
		#pragma unroll_loop_end
	#endif
	#if NUM_LIGHT_PROBE_GRIDS > 0
		vec3 probeWorldPos = ( ( vec4( geometryPosition, 1.0 ) - viewMatrix[ 3 ] ) * viewMatrix ).xyz;
		vec3 probeWorldNormal = transformNormalByInverseViewMatrix( geometryNormal, viewMatrix );
		int probeGrid = - 1;
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_LIGHT_PROBE_GRIDS; i ++ ) {
			if ( isInsideLightProbeGrid( probeWorldPos, probeWorldNormal, probesMin[ i ], probesMax[ i ], probesResolution[ i ] ) ) probeGrid = UNROLLED_LOOP_INDEX;
		}
		#pragma unroll_loop_end
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_LIGHT_PROBE_GRIDS; i ++ ) {
			if ( probeGrid == UNROLLED_LOOP_INDEX ) irradiance += getLightProbeGridIrradiance( probesSH[ i ], probesMin[ i ], probesMax[ i ], probesResolution[ i ], probeWorldPos, probeWorldNormal );
		}
		#pragma unroll_loop_end
	#endif
#endif
#if defined( RE_IndirectSpecular )
	vec3 radiance = vec3( 0.0 );
	vec3 clearcoatRadiance = vec3( 0.0 );
#endif`,jm=`#if defined( RE_IndirectDiffuse )
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		vec3 lightMapIrradiance = lightMapTexel.rgb * lightMapIntensity;
		irradiance += lightMapIrradiance;
	#endif
	#if defined( USE_ENVMAP ) && defined( ENVMAP_TYPE_PMREM )
		#if defined( STANDARD ) || defined( LAMBERT ) || defined( PHONG )
			iblIrradiance += getIBLIrradiance( geometryNormal );
		#endif
	#endif
#endif
#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
	#ifdef USE_ANISOTROPY
		vec3 iblRadiance = getIBLAnisotropyRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
	#else
		vec3 iblRadiance = getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );
	#endif
	#ifdef USE_RETROREFLECTION
		#ifdef USE_ANISOTROPY
			vec3 retroIBLRadiance = getIBLAnisotropyRetroRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
		#else
			vec3 retroIBLRadiance = getIBLRetroRadiance( geometryViewDir, geometryNormal, material.roughness );
		#endif
		iblRadiance = mix( iblRadiance, retroIBLRadiance, saturate( material.retroreflectivity ) );
	#endif
	radiance += iblRadiance;
	#ifdef USE_CLEARCOAT
		clearcoatRadiance += getIBLRadiance( geometryViewDir, geometryClearcoatNormal, material.clearcoatRoughness );
	#endif
#endif`,eg=`#if defined( RE_IndirectDiffuse )
	#if defined( LAMBERT ) || defined( PHONG )
		irradiance += iblIrradiance;
	#endif
	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
#if defined( RE_IndirectSpecular )
	RE_IndirectSpecular( radiance, iblIrradiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`,tg=`#if NUM_LIGHT_PROBE_GRIDS > 0
uniform highp sampler3D probesSH[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesMin[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesMax[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesResolution[ NUM_LIGHT_PROBE_GRIDS ];
bool isInsideLightProbeGrid( vec3 worldPos, vec3 worldNormal, vec3 probesMin, vec3 probesMax, vec3 probesResolution ) {
	vec3 spacing = ( probesMax - probesMin ) / probesResolution;
	vec3 samplePos = worldPos + worldNormal * spacing * 0.5;
	vec3 margin = spacing * 0.01;
	return all( greaterThanEqual( samplePos, probesMin - margin ) ) && all( lessThanEqual( samplePos, probesMax + margin ) );
}
vec3 getLightProbeGridIrradiance( highp sampler3D probesSH, vec3 probesMin, vec3 probesMax, vec3 probesResolution, vec3 worldPos, vec3 worldNormal ) {
	vec3 res = probesResolution;
	vec3 gridRange = probesMax - probesMin;
	vec3 probeSpacing = gridRange / res;
	vec3 samplePos = worldPos + worldNormal * probeSpacing * 0.5;
	vec3 uvw = clamp( ( samplePos - probesMin ) / gridRange, 0.5 / res, 1.0 - 0.5 / res );
	float nz          = res.z;
	float paddedSlices = nz + 2.0;
	float atlasDepth  = 7.0 * paddedSlices;
	float uvZBase     = uvw.z * nz + 1.0;
	vec4 s0 = texture( probesSH, vec3( uvw.xy, ( uvZBase                       ) / atlasDepth ) );
	vec4 s1 = texture( probesSH, vec3( uvw.xy, ( uvZBase +       paddedSlices   ) / atlasDepth ) );
	vec4 s2 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 2.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s3 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 3.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s4 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 4.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s5 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 5.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s6 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 6.0 * paddedSlices   ) / atlasDepth ) );
	vec3 c0 = s0.xyz;
	vec3 c1 = vec3( s0.w, s1.xy );
	vec3 c2 = vec3( s1.zw, s2.x );
	vec3 c3 = s2.yzw;
	vec3 c4 = s3.xyz;
	vec3 c5 = vec3( s3.w, s4.xy );
	vec3 c6 = vec3( s4.zw, s5.x );
	vec3 c7 = s5.yzw;
	vec3 c8 = s6.xyz;
	float x = worldNormal.x, y = worldNormal.y, z = worldNormal.z;
	vec3 result = c0 * 0.886227;
	result += c1 * 2.0 * 0.511664 * y;
	result += c2 * 2.0 * 0.511664 * z;
	result += c3 * 2.0 * 0.511664 * x;
	result += c4 * 2.0 * 0.429043 * x * y;
	result += c5 * 2.0 * 0.429043 * y * z;
	result += c6 * ( 0.743125 * z * z - 0.247708 );
	result += c7 * 2.0 * 0.429043 * x * z;
	result += c8 * 0.429043 * ( x * x - y * y );
	return max( result, vec3( 0.0 ) );
}
#endif`,ng=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
#endif`,ig=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	uniform float logDepthBufFC;
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,sg=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,rg=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	vFragDepth = 1.0 + gl_Position.w;
	vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );
#endif`,ag=`#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif`,og=`#ifdef USE_MAP
	uniform sampler2D map;
#endif`,lg=`#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
	#if defined( USE_POINTS_UV )
		vec2 uv = vUv;
	#else
		vec2 uv = ( uvTransform * vec3( gl_PointCoord.x, 1.0 - gl_PointCoord.y, 1 ) ).xy;
	#endif
#endif
#ifdef USE_MAP
	diffuseColor *= texture2D( map, uv );
#endif
#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, uv ).g;
#endif`,cg=`#if defined( USE_POINTS_UV )
	varying vec2 vUv;
#else
	#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
		uniform mat3 uvTransform;
	#endif
#endif
#ifdef USE_MAP
	uniform sampler2D map;
#endif
#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,hg=`float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
	metalnessFactor *= texelMetalness.b;
#endif`,ug=`#ifdef USE_METALNESSMAP
	uniform sampler2D metalnessMap;
#endif`,dg=`#ifdef USE_INSTANCING_MORPH
	float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	float morphTargetBaseInfluence = texelFetch( morphTexture, ivec2( 0, gl_InstanceID ), 0 ).r;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		morphTargetInfluences[i] =  texelFetch( morphTexture, ivec2( i + 1, gl_InstanceID ), 0 ).r;
	}
#endif`,fg=`#if defined( USE_MORPHCOLORS )
	#if defined( USE_COLOR_ALPHA )
		vColor *= morphTargetBaseInfluence;
	#elif defined( USE_COLOR )
		vColor.rgb *= morphTargetBaseInfluence;
	#endif
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		#if defined( USE_COLOR_ALPHA )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ) * morphTargetInfluences[ i ];
		#elif defined( USE_COLOR )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor.rgb += getMorph( gl_VertexID, i, 2 ).rgb * morphTargetInfluences[ i ];
		#endif
	}
#endif`,pg=`#ifdef USE_MORPHNORMALS
	objectNormal *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,mg=`#ifdef USE_MORPHTARGETS
	#ifndef USE_INSTANCING_MORPH
		uniform float morphTargetBaseInfluence;
		uniform float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	#endif
	uniform sampler2DArray morphTargetsTexture;
	uniform ivec2 morphTargetsTextureSize;
	vec4 getMorph( const in int vertexIndex, const in int morphTargetIndex, const in int offset ) {
		int texelIndex = vertexIndex * MORPHTARGETS_TEXTURE_STRIDE + offset;
		int y = texelIndex / morphTargetsTextureSize.x;
		int x = texelIndex - y * morphTargetsTextureSize.x;
		ivec3 morphUV = ivec3( x, y, morphTargetIndex );
		return texelFetch( morphTargetsTexture, morphUV, 0 );
	}
#endif`,gg=`#ifdef USE_MORPHTARGETS
	transformed *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,xg=`float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
#ifdef FLAT_SHADED
	vec3 fdx = dFdx( vViewPosition );
	vec3 fdy = dFdy( vViewPosition );
	vec3 normal = normalize( cross( fdx, fdy ) );
#else
	vec3 normal = normalize( vNormal );
	#ifdef DOUBLE_SIDED
		normal *= faceDirection;
	#endif
#endif
#if defined( USE_NORMALMAP_TANGENTSPACE ) || defined( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY )
	#ifdef USE_TANGENT
		mat3 tbn = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn = getTangentFrame( - vViewPosition, normal,
		#if defined( USE_NORMALMAP )
			vNormalMapUv
		#elif defined( USE_CLEARCOAT_NORMALMAP )
			vClearcoatNormalMapUv
		#else
			vUv
		#endif
		);
	#endif
	#ifdef DOUBLE_SIDED
		tbn[0] *= faceDirection;
		tbn[1] *= faceDirection;
	#endif
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	#ifdef USE_TANGENT
		mat3 tbn2 = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn2 = getTangentFrame( - vViewPosition, normal, vClearcoatNormalMapUv );
	#endif
	#ifdef DOUBLE_SIDED
		tbn2[0] *= faceDirection;
		tbn2[1] *= faceDirection;
	#endif
#endif
vec3 nonPerturbedNormal = normal;`,vg=`#ifdef USE_NORMALMAP_OBJECTSPACE
	normal = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	#ifdef FLIP_SIDED
		normal = - normal;
	#endif
	#ifdef DOUBLE_SIDED
		normal = normal * faceDirection;
	#endif
	normal = normalize( normalMatrix * normal );
#elif defined( USE_NORMALMAP_TANGENTSPACE )
	vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	#if defined( USE_PACKED_NORMALMAP )
		mapN = vec3( mapN.xy, sqrt( saturate( 1.0 - dot( mapN.xy, mapN.xy ) ) ) );
	#endif
	mapN.xy *= normalScale;
	normal = normalize( tbn * mapN );
#elif defined( USE_BUMPMAP )
	normal = perturbNormalArb( - vViewPosition, normal, dHdxy_fwd(), faceDirection );
#endif`,_g=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,yg=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,Mg=`#ifndef FLAT_SHADED
	vNormal = normalize( transformedNormal );
	#ifdef USE_TANGENT
		vTangent = normalize( transformedTangent );
		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );
		#ifdef FLIP_SIDED
			vBitangent = - vBitangent;
		#endif
	#endif
#endif`,bg=`#ifdef USE_NORMALMAP
	uniform sampler2D normalMap;
	uniform vec2 normalScale;
#endif
#ifdef USE_NORMALMAP_OBJECTSPACE
	uniform mat3 normalMatrix;
#endif
#if ! defined ( USE_TANGENT ) && ( defined ( USE_NORMALMAP_TANGENTSPACE ) || defined ( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY ) )
	mat3 getTangentFrame( vec3 eye_pos, vec3 surf_norm, vec2 uv ) {
		vec3 q0 = dFdx( eye_pos.xyz );
		vec3 q1 = dFdy( eye_pos.xyz );
		vec2 st0 = dFdx( uv.st );
		vec2 st1 = dFdy( uv.st );
		vec3 N = surf_norm;
		vec3 q1perp = cross( q1, N );
		vec3 q0perp = cross( N, q0 );
		vec3 T = q1perp * st0.x + q0perp * st1.x;
		vec3 B = q1perp * st0.y + q0perp * st1.y;
		float det = max( dot( T, T ), dot( B, B ) );
		float scale = ( det == 0.0 ) ? 0.0 : inversesqrt( det );
		return mat3( T * scale, B * scale, N );
	}
#endif`,Sg=`#ifdef USE_CLEARCOAT
	vec3 clearcoatNormal = nonPerturbedNormal;
#endif`,wg=`#ifdef USE_CLEARCOAT_NORMALMAP
	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;
	clearcoatMapN.xy *= clearcoatNormalScale;
	clearcoatNormal = normalize( tbn2 * clearcoatMapN );
#endif`,Eg=`#ifdef USE_CLEARCOATMAP
	uniform sampler2D clearcoatMap;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform sampler2D clearcoatNormalMap;
	uniform vec2 clearcoatNormalScale;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform sampler2D clearcoatRoughnessMap;
#endif`,Ag=`#ifdef USE_IRIDESCENCEMAP
	uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform sampler2D iridescenceThicknessMap;
#endif`,Tg=`#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );`,Cg=`vec3 packNormalToRGB( const in vec3 normal ) {
	return normalize( normal ) * 0.5 + 0.5;
}
vec3 unpackRGBToNormal( const in vec3 rgb ) {
	return 2.0 * rgb.xyz - 1.0;
}
const float PackUpscale = 256. / 255.;const float UnpackDownscale = 255. / 256.;const float ShiftRight8 = 1. / 256.;
const float Inv255 = 1. / 255.;
const vec4 PackFactors = vec4( 1.0, 256.0, 256.0 * 256.0, 256.0 * 256.0 * 256.0 );
const vec2 UnpackFactors2 = vec2( UnpackDownscale, 1.0 / PackFactors.g );
const vec3 UnpackFactors3 = vec3( UnpackDownscale / PackFactors.rg, 1.0 / PackFactors.b );
const vec4 UnpackFactors4 = vec4( UnpackDownscale / PackFactors.rgb, 1.0 / PackFactors.a );
vec4 packDepthToRGBA( const in float v ) {
	if( v <= 0.0 )
		return vec4( 0., 0., 0., 0. );
	if( v >= 1.0 )
		return vec4( 1., 1., 1., 1. );
	float vuf;
	float af = modf( v * PackFactors.a, vuf );
	float bf = modf( vuf * ShiftRight8, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec4( vuf * Inv255, gf * PackUpscale, bf * PackUpscale, af );
}
vec3 packDepthToRGB( const in float v ) {
	if( v <= 0.0 )
		return vec3( 0., 0., 0. );
	if( v >= 1.0 )
		return vec3( 1., 1., 1. );
	float vuf;
	float bf = modf( v * PackFactors.b, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec3( vuf * Inv255, gf * PackUpscale, bf );
}
vec2 packDepthToRG( const in float v ) {
	if( v <= 0.0 )
		return vec2( 0., 0. );
	if( v >= 1.0 )
		return vec2( 1., 1. );
	float vuf;
	float gf = modf( v * 256., vuf );
	return vec2( vuf * Inv255, gf );
}
float unpackRGBAToDepth( const in vec4 v ) {
	return dot( v, UnpackFactors4 );
}
float unpackRGBToDepth( const in vec3 v ) {
	return dot( v, UnpackFactors3 );
}
float unpackRGToDepth( const in vec2 v ) {
	return v.r * UnpackFactors2.r + v.g * UnpackFactors2.g;
}
vec4 pack2HalfToRGBA( const in vec2 v ) {
	vec4 r = vec4( v.x, fract( v.x * 255.0 ), v.y, fract( v.y * 255.0 ) );
	return vec4( r.x - r.y / 255.0, r.y, r.z - r.w / 255.0, r.w );
}
vec2 unpackRGBATo2Half( const in vec4 v ) {
	return vec2( v.x + ( v.y / 255.0 ), v.z + ( v.w / 255.0 ) );
}
float viewZToOrthographicDepth( const in float viewZ, const in float near, const in float far ) {
	return ( viewZ + near ) / ( near - far );
}
float orthographicDepthToViewZ( const in float depth, const in float near, const in float far ) {
	#ifdef USE_REVERSED_DEPTH_BUFFER
	
		return depth * ( far - near ) - far;
	#else
		return depth * ( near - far ) - near;
	#endif
}
float viewZToPerspectiveDepth( const in float viewZ, const in float near, const in float far ) {
	return ( ( near + viewZ ) * far ) / ( ( far - near ) * viewZ );
}
float perspectiveDepthToViewZ( const in float depth, const in float near, const in float far ) {
	
	#ifdef USE_REVERSED_DEPTH_BUFFER
		return ( near * far ) / ( ( near - far ) * depth - near );
	#else
		return ( near * far ) / ( ( far - near ) * depth - far );
	#endif
}`,Rg=`#ifdef PREMULTIPLIED_ALPHA
	gl_FragColor.rgb *= gl_FragColor.a;
#endif`,Pg=`vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`,Ig=`#ifdef DITHERING
	gl_FragColor.rgb = dithering( gl_FragColor.rgb );
#endif`,Ng=`#ifdef DITHERING
	vec3 dithering( vec3 color ) {
		float grid_position = rand( gl_FragCoord.xy );
		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );
		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );
		return color + dither_shift_RGB;
	}
#endif`,Lg=`float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
	roughnessFactor *= texelRoughness.g;
#endif`,kg=`#ifdef USE_ROUGHNESSMAP
	uniform sampler2D roughnessMap;
#endif`,Dg=`#if NUM_SPOT_LIGHT_COORDS > 0
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#if NUM_SPOT_LIGHT_MAPS > 0
	uniform sampler2D spotLightMap[ NUM_SPOT_LIGHT_MAPS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
		#define SUN_LIGHT_CASCADES 2
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow sunShadowMap[ NUM_SUN_LIGHT_SHADOWS ];
		#else
			uniform sampler2D sunShadowMap[ NUM_SUN_LIGHT_SHADOWS ];
		#endif
		uniform mat4 sunShadowMatrix[ NUM_SUN_LIGHT_SHADOWS * SUN_LIGHT_CASCADES ];
		uniform vec4 sunShadowCascade[ NUM_SUN_LIGHT_SHADOWS * SUN_LIGHT_CASCADES ];
		varying vec4 vSunShadowWorldPosition;
		varying vec3 vSunShadowWorldNormal;
		struct SunLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SunLightShadow sunLightShadows[ NUM_SUN_LIGHT_SHADOWS ];
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		#else
			uniform sampler2D directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		#endif
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
		#else
			uniform sampler2D spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
		#endif
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform samplerCubeShadow pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
		#elif defined( SHADOWMAP_TYPE_BASIC )
			uniform samplerCube pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
		#endif
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
	#if defined( SHADOWMAP_TYPE_PCF )
		float interleavedGradientNoise( vec2 position ) {
			return fract( 52.9829189 * fract( dot( position, vec2( 0.06711056, 0.00583715 ) ) ) );
		}
		vec2 vogelDiskSample( int sampleIndex, int samplesCount, float phi ) {
			const float goldenAngle = 2.399963229728653;
			float r = sqrt( ( float( sampleIndex ) + 0.5 ) / float( samplesCount ) );
			float theta = float( sampleIndex ) * goldenAngle + phi;
			return vec2( cos( theta ), sin( theta ) ) * r;
		}
	#endif
	#if defined( SHADOWMAP_TYPE_PCF )
		float getShadow( sampler2DShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				vec2 texelSize = vec2( 1.0 ) / shadowMapSize;
				vec2 radius = shadowRadius * texelSize;
				float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;
				shadow = (
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 0, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 1, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 2, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 3, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 4, 5, phi ) * radius, shadowCoord.z ) )
				) * 0.2;
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#elif defined( SHADOWMAP_TYPE_VSM )
		float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				vec2 distribution = texture2D( shadowMap, shadowCoord.xy ).rg;
				float mean = distribution.x;
				float variance = distribution.y * distribution.y;
				#ifdef USE_REVERSED_DEPTH_BUFFER
					float hard_shadow = step( mean, shadowCoord.z );
				#else
					float hard_shadow = step( shadowCoord.z, mean );
				#endif
				
				if ( hard_shadow == 1.0 ) {
					shadow = 1.0;
				} else {
					variance = max( variance, 0.0000001 );
					float d = shadowCoord.z - mean;
					float p_max = variance / ( variance + d * d );
					p_max = clamp( ( p_max - 0.3 ) / 0.65, 0.0, 1.0 );
					shadow = max( hard_shadow, p_max );
				}
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#else
		float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				float depth = texture2D( shadowMap, shadowCoord.xy ).r;
				#ifdef USE_REVERSED_DEPTH_BUFFER
					shadow = step( depth, shadowCoord.z );
				#else
					shadow = step( shadowCoord.z, depth );
				#endif
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#endif
	#if NUM_SUN_LIGHT_SHADOWS > 0
		float getSunShadow(
			#if defined( SHADOWMAP_TYPE_PCF )
				sampler2DShadow shadowMap,
			#else
				sampler2D shadowMap,
			#endif
			SunLightShadow sunLightShadow,
			int shadowIndex
		) {
			vec4 shadowWorldPosition = vec4( vSunShadowWorldPosition.xyz + vSunShadowWorldNormal * sunLightShadow.shadowNormalBias, 1.0 );
			float viewDepth = vSunShadowWorldPosition.w;
			int cascadeOffset = shadowIndex * SUN_LIGHT_CASCADES;
			float shadow = 1.0;
			for ( int i = SUN_LIGHT_CASCADES - 1; i >= 0; i -- ) {
				vec4 cascade = sunShadowCascade[ cascadeOffset + i ];
				if ( viewDepth >= cascade.x && viewDepth < cascade.y ) {
					float cascadeShadow = getShadow(
						shadowMap,
						sunLightShadow.shadowMapSize,
						sunLightShadow.shadowIntensity,
						sunLightShadow.shadowBias,
						sunLightShadow.shadowRadius,
						sunShadowMatrix[ cascadeOffset + i ] * shadowWorldPosition
					);
					shadow = mix( cascadeShadow, shadow, smoothstep( cascade.z, cascade.y, viewDepth ) );
				}
			}
			return shadow;
		}
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
	#if defined( SHADOWMAP_TYPE_PCF )
	float getPointShadow( samplerCubeShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		float shadow = 1.0;
		vec3 lightToPosition = shadowCoord.xyz;
		vec3 bd3D = normalize( lightToPosition );
		vec3 absVec = abs( lightToPosition );
		float viewSpaceZ = max( max( absVec.x, absVec.y ), absVec.z );
		if ( viewSpaceZ - shadowCameraFar <= 0.0 && viewSpaceZ - shadowCameraNear >= 0.0 ) {
			float lightDistance = length( lightToPosition );
			float depthRange = shadowCameraFar - shadowCameraNear;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				float depthA = - shadowCameraNear / depthRange - shadowBias;
				float depthB = shadowCameraNear * shadowCameraFar / ( depthRange * lightDistance );
			#else
				float depthA = shadowCameraFar / depthRange + shadowBias;
				float depthB = - shadowCameraNear * shadowCameraFar / ( depthRange * lightDistance );
			#endif
			float texelSize = shadowRadius / shadowMapSize.x;
			vec3 absDir = abs( bd3D );
			vec3 tangent = absDir.x > absDir.z ? vec3( 0.0, 1.0, 0.0 ) : vec3( 1.0, 0.0, 0.0 );
			tangent = normalize( cross( bd3D, tangent ) );
			vec3 bitangent = cross( bd3D, tangent );
			float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;
			shadow = 0.0;
			for ( int i = 0; i < 5; i ++ ) {
				vec2 offset = vogelDiskSample( i, 5, phi );
				vec3 direction = bd3D + ( tangent * offset.x + bitangent * offset.y ) * texelSize;
				vec3 absDirection = abs( direction );
				float dp = depthA + depthB / max( max( absDirection.x, absDirection.y ), absDirection.z );
				shadow += texture( shadowMap, vec4( direction, dp ) );
			}
			shadow *= 0.2;
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	#elif defined( SHADOWMAP_TYPE_BASIC )
	float getPointShadow( samplerCube shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		float shadow = 1.0;
		vec3 lightToPosition = shadowCoord.xyz;
		vec3 absVec = abs( lightToPosition );
		float viewSpaceZ = max( max( absVec.x, absVec.y ), absVec.z );
		if ( viewSpaceZ - shadowCameraFar <= 0.0 && viewSpaceZ - shadowCameraNear >= 0.0 ) {
			float dp = ( shadowCameraFar * ( viewSpaceZ - shadowCameraNear ) ) / ( viewSpaceZ * ( shadowCameraFar - shadowCameraNear ) );
			dp += shadowBias;
			vec3 bd3D = normalize( lightToPosition );
			float depth = textureCube( shadowMap, bd3D ).r;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				depth = 1.0 - depth;
			#endif
			shadow = step( dp, depth );
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	#endif
	#endif
#endif`,Ug=`#if NUM_SPOT_LIGHT_COORDS > 0
	uniform mat4 spotLightMatrix[ NUM_SPOT_LIGHT_COORDS ];
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
		varying vec4 vSunShadowWorldPosition;
		varying vec3 vSunShadowWorldNormal;
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		uniform mat4 directionalShadowMatrix[ NUM_DIR_LIGHT_SHADOWS ];
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		uniform mat4 pointShadowMatrix[ NUM_POINT_LIGHT_SHADOWS ];
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
#endif`,Fg=`#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_SUN_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
	#ifdef HAS_NORMAL
		vec3 shadowWorldNormal = transformNormalByInverseViewMatrix( transformedNormal, viewMatrix );
	#else
		vec3 shadowWorldNormal = vec3( 0.0 );
	#endif
	vec4 shadowWorldPosition;
#endif
#if defined( USE_SHADOWMAP )
	#if NUM_SUN_LIGHT_SHADOWS > 0
		vSunShadowWorldPosition = vec4( worldPosition.xyz, - mvPosition.z );
		vSunShadowWorldNormal = shadowWorldNormal;
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * directionalLightShadows[ i ].shadowNormalBias, 0 );
			vDirectionalShadowCoord[ i ] = directionalShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * pointLightShadows[ i ].shadowNormalBias, 0 );
			vPointShadowCoord[ i ] = pointShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
#endif
#if NUM_SPOT_LIGHT_COORDS > 0
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_COORDS; i ++ ) {
		shadowWorldPosition = worldPosition;
		#if ( defined( USE_SHADOWMAP ) && UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
			shadowWorldPosition.xyz += shadowWorldNormal * spotLightShadows[ i ].shadowNormalBias;
		#endif
		vSpotLightCoord[ i ] = spotLightMatrix[ i ] * shadowWorldPosition;
	}
	#pragma unroll_loop_end
#endif`,Og=`float getShadowMask() {
	float shadow = 1.0;
	#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
	SunLightShadow sunLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SUN_LIGHT_SHADOWS; i ++ ) {
		sunLight = sunLightShadows[ i ];
		shadow *= receiveShadow ? getSunShadow( sunShadowMap[ i ], sunLight, UNROLLED_LOOP_INDEX ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
		directionalLight = directionalLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( directionalShadowMap[ i ], directionalLight.shadowMapSize, directionalLight.shadowIntensity, directionalLight.shadowBias, directionalLight.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_SHADOWS; i ++ ) {
		spotLight = spotLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( spotShadowMap[ i ], spotLight.shadowMapSize, spotLight.shadowIntensity, spotLight.shadowBias, spotLight.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0 && ( defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_BASIC ) )
	PointLightShadow pointLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
		pointLight = pointLightShadows[ i ];
		shadow *= receiveShadow ? getPointShadow( pointShadowMap[ i ], pointLight.shadowMapSize, pointLight.shadowIntensity, pointLight.shadowBias, pointLight.shadowRadius, vPointShadowCoord[ i ], pointLight.shadowCameraNear, pointLight.shadowCameraFar ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#endif
	return shadow;
}`,Bg=`#ifdef USE_SKINNING
	mat4 boneMatX = getBoneMatrix( skinIndex.x );
	mat4 boneMatY = getBoneMatrix( skinIndex.y );
	mat4 boneMatZ = getBoneMatrix( skinIndex.z );
	mat4 boneMatW = getBoneMatrix( skinIndex.w );
#endif`,zg=`#ifdef USE_SKINNING
	uniform mat4 bindMatrix;
	uniform mat4 bindMatrixInverse;
	uniform highp sampler2D boneTexture;
	mat4 getBoneMatrix( const in float i ) {
		int size = textureSize( boneTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( boneTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( boneTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( boneTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( boneTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
#endif`,Vg=`#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`,Gg=`#ifdef USE_SKINNING
	mat4 skinMatrix = mat4( 0.0 );
	skinMatrix += skinWeight.x * boneMatX;
	skinMatrix += skinWeight.y * boneMatY;
	skinMatrix += skinWeight.z * boneMatZ;
	skinMatrix += skinWeight.w * boneMatW;
	skinMatrix = bindMatrixInverse * skinMatrix * bindMatrix;
	objectNormal = vec4( skinMatrix * vec4( objectNormal, 0.0 ) ).xyz;
	#ifdef USE_TANGENT
		objectTangent = vec4( skinMatrix * vec4( objectTangent, 0.0 ) ).xyz;
	#endif
#endif`,Hg=`float specularStrength;
#ifdef USE_SPECULARMAP
	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );
	specularStrength = texelSpecular.r;
#else
	specularStrength = 1.0;
#endif`,Wg=`#ifdef USE_SPECULARMAP
	uniform sampler2D specularMap;
#endif`,Xg=`#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`,qg=`#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
uniform float toneMappingExposure;
vec3 LinearToneMapping( vec3 color ) {
	return saturate( toneMappingExposure * color );
}
vec3 ReinhardToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	return saturate( color / ( vec3( 1.0 ) + color ) );
}
vec3 CineonToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	color = max( vec3( 0.0 ), color - 0.004 );
	return pow( ( color * ( 6.2 * color + 0.5 ) ) / ( color * ( 6.2 * color + 1.7 ) + 0.06 ), vec3( 2.2 ) );
}
vec3 RRTAndODTFit( vec3 v ) {
	vec3 a = v * ( v + 0.0245786 ) - 0.000090537;
	vec3 b = v * ( 0.983729 * v + 0.4329510 ) + 0.238081;
	return a / b;
}
vec3 ACESFilmicToneMapping( vec3 color ) {
	const mat3 ACESInputMat = mat3(
		vec3( 0.59719, 0.07600, 0.02840 ),		vec3( 0.35458, 0.90834, 0.13383 ),
		vec3( 0.04823, 0.01566, 0.83777 )
	);
	const mat3 ACESOutputMat = mat3(
		vec3(  1.60475, -0.10208, -0.00327 ),		vec3( -0.53108,  1.10813, -0.07276 ),
		vec3( -0.07367, -0.00605,  1.07602 )
	);
	color *= toneMappingExposure / 0.6;
	color = ACESInputMat * color;
	color = RRTAndODTFit( color );
	color = ACESOutputMat * color;
	return saturate( color );
}
const mat3 LINEAR_REC2020_TO_LINEAR_SRGB = mat3(
	vec3( 1.6605, - 0.1246, - 0.0182 ),
	vec3( - 0.5876, 1.1329, - 0.1006 ),
	vec3( - 0.0728, - 0.0083, 1.1187 )
);
const mat3 LINEAR_SRGB_TO_LINEAR_REC2020 = mat3(
	vec3( 0.6274, 0.0691, 0.0164 ),
	vec3( 0.3293, 0.9195, 0.0880 ),
	vec3( 0.0433, 0.0113, 0.8956 )
);
vec3 agxDefaultContrastApprox( vec3 x ) {
	vec3 x2 = x * x;
	vec3 x4 = x2 * x2;
	return + 15.5 * x4 * x2
		- 40.14 * x4 * x
		+ 31.96 * x4
		- 6.868 * x2 * x
		+ 0.4298 * x2
		+ 0.1191 * x
		- 0.00232;
}
vec3 AgXToneMapping( vec3 color ) {
	const mat3 AgXInsetMatrix = mat3(
		vec3( 0.856627153315983, 0.137318972929847, 0.11189821299995 ),
		vec3( 0.0951212405381588, 0.761241990602591, 0.0767994186031903 ),
		vec3( 0.0482516061458583, 0.101439036467562, 0.811302368396859 )
	);
	const mat3 AgXOutsetMatrix = mat3(
		vec3( 1.1271005818144368, - 0.1413297634984383, - 0.14132976349843826 ),
		vec3( - 0.11060664309660323, 1.157823702216272, - 0.11060664309660294 ),
		vec3( - 0.016493938717834573, - 0.016493938717834257, 1.2519364065950405 )
	);
	const float AgxMinEv = - 12.47393;	const float AgxMaxEv = 4.026069;
	color *= toneMappingExposure;
	color = LINEAR_SRGB_TO_LINEAR_REC2020 * color;
	color = AgXInsetMatrix * color;
	color = max( color, 1e-10 );	color = log2( color );
	color = ( color - AgxMinEv ) / ( AgxMaxEv - AgxMinEv );
	color = clamp( color, 0.0, 1.0 );
	color = agxDefaultContrastApprox( color );
	color = AgXOutsetMatrix * color;
	color = pow( max( vec3( 0.0 ), color ), vec3( 2.2 ) );
	color = LINEAR_REC2020_TO_LINEAR_SRGB * color;
	color = clamp( color, 0.0, 1.0 );
	return color;
}
vec3 NeutralToneMapping( vec3 color ) {
	const float StartCompression = 0.8 - 0.04;
	const float Desaturation = 0.15;
	color *= toneMappingExposure;
	float x = min( color.r, min( color.g, color.b ) );
	float offset = x < 0.08 ? x - 6.25 * x * x : 0.04;
	color -= offset;
	float peak = max( color.r, max( color.g, color.b ) );
	if ( peak < StartCompression ) return color;
	float d = 1. - StartCompression;
	float newPeak = 1. - d * d / ( peak + d - StartCompression );
	color *= newPeak / peak;
	float g = 1. - 1. / ( Desaturation * ( peak - newPeak ) + 1. );
	return mix( color, vec3( newPeak ), g );
}
vec3 CustomToneMapping( vec3 color ) { return color; }`,Yg=`#ifdef USE_TRANSMISSION
	material.transmission = transmission;
	material.transmissionAlpha = 1.0;
	material.thickness = thickness;
	material.attenuationDistance = attenuationDistance;
	material.attenuationColor = attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		material.transmission *= texture2D( transmissionMap, vTransmissionMapUv ).r;
	#endif
	#ifdef USE_THICKNESSMAP
		material.thickness *= texture2D( thicknessMap, vThicknessMapUv ).g;
	#endif
	vec3 pos = vWorldPosition;
	vec3 v = normalize( cameraPosition - pos );
	vec3 n = transformNormalByInverseViewMatrix( normal, viewMatrix );
	vec4 transmitted = getIBLVolumeRefraction(
		n, v, material.roughness, material.diffuseContribution, material.specularColorBlended, material.specularF90,
		pos, modelMatrix, viewMatrix, projectionMatrix, material.dispersion, material.ior, material.thickness,
		material.attenuationColor, material.attenuationDistance );
	material.transmissionAlpha = mix( material.transmissionAlpha, transmitted.a, material.transmission );
	totalDiffuse = mix( totalDiffuse, transmitted.rgb, material.transmission );
#endif`,Zg=`#ifdef USE_TRANSMISSION
	uniform float transmission;
	uniform float thickness;
	uniform float attenuationDistance;
	uniform vec3 attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		uniform sampler2D transmissionMap;
	#endif
	#ifdef USE_THICKNESSMAP
		uniform sampler2D thicknessMap;
	#endif
	uniform vec2 transmissionSamplerSize;
	uniform sampler2D transmissionSamplerMap;
	uniform mat4 modelMatrix;
	uniform mat4 projectionMatrix;
	varying vec3 vWorldPosition;
	float w0( float a ) {
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - a + 3.0 ) - 3.0 ) + 1.0 );
	}
	float w1( float a ) {
		return ( 1.0 / 6.0 ) * ( a *  a * ( 3.0 * a - 6.0 ) + 4.0 );
	}
	float w2( float a ){
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - 3.0 * a + 3.0 ) + 3.0 ) + 1.0 );
	}
	float w3( float a ) {
		return ( 1.0 / 6.0 ) * ( a * a * a );
	}
	float g0( float a ) {
		return w0( a ) + w1( a );
	}
	float g1( float a ) {
		return w2( a ) + w3( a );
	}
	float h0( float a ) {
		return - 1.0 + w1( a ) / ( w0( a ) + w1( a ) );
	}
	float h1( float a ) {
		return 1.0 + w3( a ) / ( w2( a ) + w3( a ) );
	}
	vec4 bicubic( sampler2D tex, vec2 uv, vec4 texelSize, float lod ) {
		uv = uv * texelSize.zw + 0.5;
		vec2 iuv = floor( uv );
		vec2 fuv = fract( uv );
		float g0x = g0( fuv.x );
		float g1x = g1( fuv.x );
		float h0x = h0( fuv.x );
		float h1x = h1( fuv.x );
		float h0y = h0( fuv.y );
		float h1y = h1( fuv.y );
		vec2 p0 = ( vec2( iuv.x + h0x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p1 = ( vec2( iuv.x + h1x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p2 = ( vec2( iuv.x + h0x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		vec2 p3 = ( vec2( iuv.x + h1x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		return g0( fuv.y ) * ( g0x * textureLod( tex, p0, lod ) + g1x * textureLod( tex, p1, lod ) ) +
			g1( fuv.y ) * ( g0x * textureLod( tex, p2, lod ) + g1x * textureLod( tex, p3, lod ) );
	}
	vec4 textureBicubic( sampler2D sampler, vec2 uv, float lod ) {
		vec2 fLodSize = vec2( textureSize( sampler, int( lod ) ) );
		vec2 cLodSize = vec2( textureSize( sampler, int( lod + 1.0 ) ) );
		vec2 fLodSizeInv = 1.0 / fLodSize;
		vec2 cLodSizeInv = 1.0 / cLodSize;
		vec4 fSample = bicubic( sampler, uv, vec4( fLodSizeInv, fLodSize ), floor( lod ) );
		vec4 cSample = bicubic( sampler, uv, vec4( cLodSizeInv, cLodSize ), ceil( lod ) );
		return mix( fSample, cSample, fract( lod ) );
	}
	vec3 getVolumeTransmissionRay( const in vec3 n, const in vec3 v, const in float thickness, const in float ior, const in mat4 modelMatrix ) {
		vec3 refractionVector = refract( - v, normalize( n ), 1.0 / ior );
		vec3 modelScale;
		modelScale.x = length( vec3( modelMatrix[ 0 ].xyz ) );
		modelScale.y = length( vec3( modelMatrix[ 1 ].xyz ) );
		modelScale.z = length( vec3( modelMatrix[ 2 ].xyz ) );
		return normalize( refractionVector ) * thickness * modelScale;
	}
	float applyIorToRoughness( const in float roughness, const in float ior ) {
		return roughness * clamp( ior * 2.0 - 2.0, 0.0, 1.0 );
	}
	vec4 getTransmissionSample( const in vec2 fragCoord, const in float roughness, const in float ior ) {
		float lod = log2( transmissionSamplerSize.x ) * applyIorToRoughness( roughness, ior );
		return textureBicubic( transmissionSamplerMap, fragCoord.xy, lod );
	}
	vec3 volumeAttenuation( const in float transmissionDistance, const in vec3 attenuationColor, const in float attenuationDistance ) {
		if ( isinf( attenuationDistance ) ) {
			return vec3( 1.0 );
		} else {
			vec3 attenuationCoefficient = -log( attenuationColor ) / attenuationDistance;
			vec3 transmittance = exp( - attenuationCoefficient * transmissionDistance );			return transmittance;
		}
	}
	vec4 getIBLVolumeRefraction( const in vec3 n, const in vec3 v, const in float roughness, const in vec3 diffuseColor,
		const in vec3 specularColor, const in float specularF90, const in vec3 position, const in mat4 modelMatrix,
		const in mat4 viewMatrix, const in mat4 projMatrix, const in float dispersion, const in float ior, const in float thickness,
		const in vec3 attenuationColor, const in float attenuationDistance ) {
		vec4 transmittedLight;
		vec3 transmittance;
		#ifdef USE_DISPERSION
			float halfSpread = ( ior - 1.0 ) * 0.025 * dispersion;
			vec3 iors = vec3( ior - halfSpread, ior, ior + halfSpread );
			for ( int i = 0; i < 3; i ++ ) {
				vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, iors[ i ], modelMatrix );
				vec3 refractedRayExit = position + transmissionRay;
				vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
				vec2 refractionCoords = ndcPos.xy / ndcPos.w;
				refractionCoords += 1.0;
				refractionCoords /= 2.0;
				vec4 transmissionSample = getTransmissionSample( refractionCoords, roughness, iors[ i ] );
				transmittedLight[ i ] = transmissionSample[ i ];
				transmittedLight.a += transmissionSample.a;
				transmittance[ i ] = diffuseColor[ i ] * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance )[ i ];
			}
			transmittedLight.a /= 3.0;
		#else
			vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, ior, modelMatrix );
			vec3 refractedRayExit = position + transmissionRay;
			vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
			vec2 refractionCoords = ndcPos.xy / ndcPos.w;
			refractionCoords += 1.0;
			refractionCoords /= 2.0;
			transmittedLight = getTransmissionSample( refractionCoords, roughness, ior );
			transmittance = diffuseColor * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance );
		#endif
		vec3 attenuatedColor = transmittance * transmittedLight.rgb;
		vec3 F = EnvironmentBRDF( n, v, specularColor, specularF90, roughness );
		float transmittanceFactor = ( transmittance.r + transmittance.g + transmittance.b ) / 3.0;
		return vec4( ( 1.0 - F ) * attenuatedColor, 1.0 - ( 1.0 - transmittedLight.a ) * transmittanceFactor );
	}
#endif`,Jg=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_DIFFUSE_ROUGHNESSMAP
	varying vec2 vDiffuseRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_SPECULARMAP
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,$g=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	uniform mat3 mapTransform;
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	uniform mat3 alphaMapTransform;
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	uniform mat3 lightMapTransform;
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	uniform mat3 aoMapTransform;
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	uniform mat3 bumpMapTransform;
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	uniform mat3 normalMapTransform;
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_DISPLACEMENTMAP
	uniform mat3 displacementMapTransform;
	varying vec2 vDisplacementMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	uniform mat3 emissiveMapTransform;
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	uniform mat3 metalnessMapTransform;
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	uniform mat3 roughnessMapTransform;
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_DIFFUSE_ROUGHNESSMAP
	uniform mat3 diffuseRoughnessMapTransform;
	varying vec2 vDiffuseRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	uniform mat3 anisotropyMapTransform;
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	uniform mat3 clearcoatMapTransform;
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform mat3 clearcoatNormalMapTransform;
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform mat3 clearcoatRoughnessMapTransform;
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	uniform mat3 sheenColorMapTransform;
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	uniform mat3 sheenRoughnessMapTransform;
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	uniform mat3 iridescenceMapTransform;
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform mat3 iridescenceThicknessMapTransform;
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SPECULARMAP
	uniform mat3 specularMapTransform;
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	uniform mat3 specularColorMapTransform;
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	uniform mat3 specularIntensityMapTransform;
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,Kg=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	vUv = vec3( uv, 1 ).xy;
#endif
#ifdef USE_MAP
	vMapUv = ( mapTransform * vec3( MAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ALPHAMAP
	vAlphaMapUv = ( alphaMapTransform * vec3( ALPHAMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_LIGHTMAP
	vLightMapUv = ( lightMapTransform * vec3( LIGHTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_AOMAP
	vAoMapUv = ( aoMapTransform * vec3( AOMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_BUMPMAP
	vBumpMapUv = ( bumpMapTransform * vec3( BUMPMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_NORMALMAP
	vNormalMapUv = ( normalMapTransform * vec3( NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_DISPLACEMENTMAP
	vDisplacementMapUv = ( displacementMapTransform * vec3( DISPLACEMENTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_EMISSIVEMAP
	vEmissiveMapUv = ( emissiveMapTransform * vec3( EMISSIVEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_METALNESSMAP
	vMetalnessMapUv = ( metalnessMapTransform * vec3( METALNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ROUGHNESSMAP
	vRoughnessMapUv = ( roughnessMapTransform * vec3( ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_DIFFUSE_ROUGHNESSMAP
	vDiffuseRoughnessMapUv = ( diffuseRoughnessMapTransform * vec3( DIFFUSE_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ANISOTROPYMAP
	vAnisotropyMapUv = ( anisotropyMapTransform * vec3( ANISOTROPYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOATMAP
	vClearcoatMapUv = ( clearcoatMapTransform * vec3( CLEARCOATMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	vClearcoatNormalMapUv = ( clearcoatNormalMapTransform * vec3( CLEARCOAT_NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	vClearcoatRoughnessMapUv = ( clearcoatRoughnessMapTransform * vec3( CLEARCOAT_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCEMAP
	vIridescenceMapUv = ( iridescenceMapTransform * vec3( IRIDESCENCEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	vIridescenceThicknessMapUv = ( iridescenceThicknessMapTransform * vec3( IRIDESCENCE_THICKNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_COLORMAP
	vSheenColorMapUv = ( sheenColorMapTransform * vec3( SHEEN_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	vSheenRoughnessMapUv = ( sheenRoughnessMapTransform * vec3( SHEEN_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULARMAP
	vSpecularMapUv = ( specularMapTransform * vec3( SPECULARMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_COLORMAP
	vSpecularColorMapUv = ( specularColorMapTransform * vec3( SPECULAR_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	vSpecularIntensityMapUv = ( specularIntensityMapTransform * vec3( SPECULAR_INTENSITYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_TRANSMISSIONMAP
	vTransmissionMapUv = ( transmissionMapTransform * vec3( TRANSMISSIONMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_THICKNESSMAP
	vThicknessMapUv = ( thicknessMapTransform * vec3( THICKNESSMAP_UV, 1 ) ).xy;
#endif`,Qg=`#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
	vec4 worldPosition = vec4( transformed, 1.0 );
	#ifdef USE_BATCHING
		worldPosition = batchingMatrix * worldPosition;
	#endif
	#ifdef USE_INSTANCING
		worldPosition = instanceMatrix * worldPosition;
	#endif
	worldPosition = modelMatrix * worldPosition;
#endif`,jg=`varying vec2 vUv;
uniform mat3 uvTransform;
void main() {
	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	gl_Position = vec4( position.xy, 1.0, 1.0 );
}`,e0=`uniform sampler2D t2D;
uniform float backgroundIntensity;
varying vec2 vUv;
void main() {
	vec4 texColor = texture2D( t2D, vUv );
	#ifdef DECODE_VIDEO_TEXTURE
		texColor = vec4( mix( pow( texColor.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), texColor.rgb * 0.0773993808, vec3( lessThanEqual( texColor.rgb, vec3( 0.04045 ) ) ) ), texColor.w );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,t0=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,n0=`uniform float backgroundBlurriness;
uniform float backgroundIntensity;
uniform mat3 backgroundRotation;
varying vec3 vWorldDirection;
#include <envmap_common_pars_fragment>
void main() {
	#ifdef ENVMAP_TYPE_PMREM
		vec4 texColor = textureLod( envMap, backgroundRotation * vWorldDirection, roughnessToMip( backgroundBlurriness ) );
	#else
		vec4 texColor = textureCube( envMap, backgroundRotation * vWorldDirection );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,i0=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,s0=`uniform samplerCube tCube;
uniform float tFlip;
uniform float opacity;
varying vec3 vWorldDirection;
void main() {
	vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );
	gl_FragColor = texColor;
	gl_FragColor.a *= opacity;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,r0=`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
varying vec2 vHighPrecisionZW;
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vHighPrecisionZW = gl_Position.zw;
}`,a0=`#if DEPTH_PACKING == 3200
	uniform float opacity;
#endif
#include <common>
#include <packing>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
varying vec2 vHighPrecisionZW;
void main() {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#if DEPTH_PACKING == 3200
		diffuseColor.a = opacity;
	#endif
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <logdepthbuf_fragment>
	#ifdef USE_REVERSED_DEPTH_BUFFER
		float fragCoordZ = vHighPrecisionZW[ 0 ] / vHighPrecisionZW[ 1 ];
	#else
		float fragCoordZ = 0.5 * vHighPrecisionZW[ 0 ] / vHighPrecisionZW[ 1 ] + 0.5;
	#endif
	#if DEPTH_PACKING == 3200
		gl_FragColor = vec4( vec3( 1.0 - fragCoordZ ), opacity );
	#elif DEPTH_PACKING == 3201
		gl_FragColor = packDepthToRGBA( fragCoordZ );
	#elif DEPTH_PACKING == 3202
		gl_FragColor = vec4( packDepthToRGB( fragCoordZ ), 1.0 );
	#elif DEPTH_PACKING == 3203
		gl_FragColor = vec4( packDepthToRG( fragCoordZ ), 0.0, 1.0 );
	#endif
}`,o0=`#define DISTANCE
varying vec3 vWorldPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <worldpos_vertex>
	#include <clipping_planes_vertex>
	vWorldPosition = worldPosition.xyz;
}`,l0=`#define DISTANCE
uniform vec3 referencePosition;
uniform float nearDistance;
uniform float farDistance;
varying vec3 vWorldPosition;
#include <common>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	float dist = length( vWorldPosition - referencePosition );
	dist = ( dist - nearDistance ) / ( farDistance - nearDistance );
	dist = saturate( dist );
	gl_FragColor = vec4( dist, 0.0, 0.0, 1.0 );
}`,c0=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
}`,h0=`uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
	vec3 direction = normalize( vWorldDirection );
	vec2 sampleUV = equirectUv( direction );
	gl_FragColor = texture2D( tEquirect, sampleUV );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,u0=`uniform float scale;
attribute float lineDistance;
varying float vLineDistance;
#include <common>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	vLineDistance = scale * lineDistance;
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,d0=`uniform vec3 diffuse;
uniform float opacity;
uniform float dashSize;
uniform float totalSize;
varying float vLineDistance;
#include <common>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	if ( mod( vLineDistance, totalSize ) > dashSize ) {
		discard;
	}
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,f0=`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#if defined ( USE_ENVMAP ) || defined ( USE_SKINNING )
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinbase_vertex>
		#include <skinnormal_vertex>
		#include <defaultnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <fog_vertex>
}`,p0=`uniform vec3 diffuse;
uniform float opacity;
#ifndef FLAT_SHADED
	varying vec3 vNormal;
#endif
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		reflectedLight.indirectDiffuse += lightMapTexel.rgb * lightMapIntensity * RECIPROCAL_PI;
	#else
		reflectedLight.indirectDiffuse += vec3( 1.0 );
	#endif
	#include <aomap_fragment>
	reflectedLight.indirectDiffuse *= diffuseColor.rgb;
	vec3 outgoingLight = reflectedLight.indirectDiffuse;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,m0=`#define LAMBERT
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,g0=`#define LAMBERT
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_lambert_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_lambert_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,x0=`#define MATCAP
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <displacementmap_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
	vViewPosition = - mvPosition.xyz;
}`,v0=`#define MATCAP
uniform vec3 diffuse;
uniform float opacity;
uniform sampler2D matcap;
varying vec3 vViewPosition;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	vec3 viewDir = normalize( vViewPosition );
	vec3 x = normalize( vec3( viewDir.z, 0.0, - viewDir.x ) );
	vec3 y = cross( viewDir, x );
	vec2 uv = vec2( dot( x, normal ), dot( y, normal ) ) * 0.495 + 0.5;
	#ifdef USE_MATCAP
		vec4 matcapColor = texture2D( matcap, uv );
	#else
		vec4 matcapColor = vec4( vec3( mix( 0.2, 0.8, uv.y ) ), 1.0 );
	#endif
	vec3 outgoingLight = diffuseColor.rgb * matcapColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,_0=`#define NORMAL
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	vViewPosition = - mvPosition.xyz;
#endif
}`,y0=`#define NORMAL
uniform float opacity;
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <uv_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( 0.0, 0.0, 0.0, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	gl_FragColor = vec4( normalize( normal ) * 0.5 + 0.5, diffuseColor.a );
	#ifdef OPAQUE
		gl_FragColor.a = 1.0;
	#endif
}`,M0=`#define PHONG
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,b0=`#define PHONG
uniform vec3 diffuse;
uniform vec3 emissive;
uniform vec3 specular;
uniform float shininess;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_phong_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_phong_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + reflectedLight.directSpecular + reflectedLight.indirectSpecular + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,S0=`#define STANDARD
varying vec3 vViewPosition;
#ifdef USE_TRANSMISSION
	varying vec3 vWorldPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
#ifdef USE_TRANSMISSION
	vWorldPosition = worldPosition.xyz;
#endif
}`,w0=`#define STANDARD
#ifdef PHYSICAL
	#define IOR
	#define USE_SPECULAR
#endif
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float roughness;
uniform float metalness;
uniform float opacity;
#ifdef IOR
	uniform float ior;
#endif
#ifdef USE_SPECULAR
	uniform float specularIntensity;
	uniform vec3 specularColor;
	#ifdef USE_SPECULAR_COLORMAP
		uniform sampler2D specularColorMap;
	#endif
	#ifdef USE_SPECULAR_INTENSITYMAP
		uniform sampler2D specularIntensityMap;
	#endif
#endif
#ifdef USE_CLEARCOAT
	uniform float clearcoat;
	uniform float clearcoatRoughness;
#endif
#ifdef USE_DIFFUSE_ROUGHNESS
	uniform float diffuseRoughness;
	#ifdef USE_DIFFUSE_ROUGHNESSMAP
		uniform sampler2D diffuseRoughnessMap;
	#endif
#endif
#ifdef USE_DISPERSION
	uniform float dispersion;
#endif
#ifdef USE_RETROREFLECTION
	uniform float retroreflectivity;
#endif
#ifdef USE_IRIDESCENCE
	uniform float iridescence;
	uniform float iridescenceIOR;
	uniform float iridescenceThicknessMinimum;
	uniform float iridescenceThicknessMaximum;
#endif
#ifdef USE_SHEEN
	uniform vec3 sheenColor;
	uniform float sheenRoughness;
	#ifdef USE_SHEEN_COLORMAP
		uniform sampler2D sheenColorMap;
	#endif
	#ifdef USE_SHEEN_ROUGHNESSMAP
		uniform sampler2D sheenRoughnessMap;
	#endif
#endif
#ifdef USE_ANISOTROPY
	uniform vec2 anisotropyVector;
	#ifdef USE_ANISOTROPYMAP
		uniform sampler2D anisotropyMap;
	#endif
#endif
varying vec3 vViewPosition;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <iridescence_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_physical_pars_fragment>
#include <transmission_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <clearcoat_pars_fragment>
#include <iridescence_pars_fragment>
#include <roughnessmap_pars_fragment>
#include <metalnessmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <roughnessmap_fragment>
	#include <metalnessmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <clearcoat_normal_fragment_begin>
	#include <clearcoat_normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_physical_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
	vec3 totalSpecular = reflectedLight.directSpecular + reflectedLight.indirectSpecular;
	#include <transmission_fragment>
	vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;
	#ifdef USE_SHEEN
 
		outgoingLight = outgoingLight + sheenSpecularDirect + sheenSpecularIndirect;
 
 	#endif
	#ifdef USE_CLEARCOAT
		float dotNVcc = saturate( dot( geometryClearcoatNormal, geometryViewDir ) );
		vec3 Fcc = F_Schlick( material.clearcoatF0, material.clearcoatF90, dotNVcc );
		outgoingLight = outgoingLight * ( 1.0 - material.clearcoat * Fcc ) + ( clearcoatSpecularDirect + clearcoatSpecularIndirect ) * material.clearcoat;
	#endif
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,E0=`#define TOON
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,A0=`#define TOON
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <gradientmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_toon_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_toon_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,T0=`uniform float size;
uniform float scale;
#include <common>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
#ifdef USE_POINTS_UV
	varying vec2 vUv;
	uniform mat3 uvTransform;
#endif
void main() {
	#ifdef USE_POINTS_UV
		vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	#endif
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	gl_PointSize = size;
	#ifdef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) gl_PointSize *= ( scale / - mvPosition.z );
	#endif
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <fog_vertex>
}`,C0=`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <color_pars_fragment>
#include <map_particle_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_particle_fragment>
	#include <color_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,R0=`#include <common>
#include <batching_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <shadowmap_pars_vertex>
void main() {
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,P0=`uniform vec3 color;
uniform float opacity;
#include <common>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <logdepthbuf_pars_fragment>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
void main() {
	#include <logdepthbuf_fragment>
	gl_FragColor = vec4( color, opacity * ( 1.0 - getShadowMask() ) );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,I0=`uniform float rotation;
uniform vec2 center;
#include <common>
#include <uv_pars_vertex>
#include <fog_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	vec4 mvPosition = modelViewMatrix[ 3 ];
	vec2 scale = vec2( length( modelMatrix[ 0 ].xyz ), length( modelMatrix[ 1 ].xyz ) );
	#ifndef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) scale *= - mvPosition.z;
	#endif
	vec2 alignedPosition = ( position.xy - ( center - vec2( 0.5 ) ) ) * scale;
	vec2 rotatedPosition;
	rotatedPosition.x = cos( rotation ) * alignedPosition.x - sin( rotation ) * alignedPosition.y;
	rotatedPosition.y = sin( rotation ) * alignedPosition.x + cos( rotation ) * alignedPosition.y;
	mvPosition.xy += rotatedPosition;
	gl_Position = projectionMatrix * mvPosition;
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,N0=`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
}`,ht={alphahash_fragment:em,alphahash_pars_fragment:tm,alphamap_fragment:nm,alphamap_pars_fragment:im,alphatest_fragment:sm,alphatest_pars_fragment:rm,aomap_fragment:am,aomap_pars_fragment:om,batching_pars_vertex:lm,batching_vertex:cm,begin_vertex:hm,beginnormal_vertex:um,bsdfs:dm,iridescence_fragment:fm,bumpmap_pars_fragment:pm,clipping_planes_fragment:mm,clipping_planes_pars_fragment:gm,clipping_planes_pars_vertex:xm,clipping_planes_vertex:vm,color_fragment:_m,color_pars_fragment:ym,color_pars_vertex:Mm,color_vertex:bm,common:Sm,defaultnormal_vertex:wm,displacementmap_pars_vertex:Em,displacementmap_vertex:Am,emissivemap_fragment:Tm,emissivemap_pars_fragment:Cm,colorspace_fragment:Rm,colorspace_pars_fragment:Pm,envmap_fragment:Im,envmap_common_pars_fragment:Nm,envmap_pars_fragment:Lm,envmap_pars_vertex:km,envmap_physical_pars_fragment:Xm,envmap_vertex:Dm,fog_vertex:Um,fog_pars_vertex:Fm,fog_fragment:Om,fog_pars_fragment:Bm,gradientmap_pars_fragment:zm,lightmap_pars_fragment:Vm,lights_lambert_fragment:Gm,lights_lambert_pars_fragment:Hm,lights_pars_begin:Wm,lights_toon_fragment:qm,lights_toon_pars_fragment:Ym,lights_phong_fragment:Zm,lights_phong_pars_fragment:Jm,lights_physical_fragment:$m,lights_physical_pars_fragment:Km,lights_fragment_begin:Qm,lights_fragment_maps:jm,lights_fragment_end:eg,lightprobes_pars_fragment:tg,logdepthbuf_fragment:ng,logdepthbuf_pars_fragment:ig,logdepthbuf_pars_vertex:sg,logdepthbuf_vertex:rg,map_fragment:ag,map_pars_fragment:og,map_particle_fragment:lg,map_particle_pars_fragment:cg,metalnessmap_fragment:hg,metalnessmap_pars_fragment:ug,morphinstance_vertex:dg,morphcolor_vertex:fg,morphnormal_vertex:pg,morphtarget_pars_vertex:mg,morphtarget_vertex:gg,normal_fragment_begin:xg,normal_fragment_maps:vg,normal_pars_fragment:_g,normal_pars_vertex:yg,normal_vertex:Mg,normalmap_pars_fragment:bg,clearcoat_normal_fragment_begin:Sg,clearcoat_normal_fragment_maps:wg,clearcoat_pars_fragment:Eg,iridescence_pars_fragment:Ag,opaque_fragment:Tg,packing:Cg,premultiplied_alpha_fragment:Rg,project_vertex:Pg,dithering_fragment:Ig,dithering_pars_fragment:Ng,roughnessmap_fragment:Lg,roughnessmap_pars_fragment:kg,shadowmap_pars_fragment:Dg,shadowmap_pars_vertex:Ug,shadowmap_vertex:Fg,shadowmask_pars_fragment:Og,skinbase_vertex:Bg,skinning_pars_vertex:zg,skinning_vertex:Vg,skinnormal_vertex:Gg,specularmap_fragment:Hg,specularmap_pars_fragment:Wg,tonemapping_fragment:Xg,tonemapping_pars_fragment:qg,transmission_fragment:Yg,transmission_pars_fragment:Zg,uv_pars_fragment:Jg,uv_pars_vertex:$g,uv_vertex:Kg,worldpos_vertex:Qg,background_vert:jg,background_frag:e0,backgroundCube_vert:t0,backgroundCube_frag:n0,cube_vert:i0,cube_frag:s0,depth_vert:r0,depth_frag:a0,distance_vert:o0,distance_frag:l0,equirect_vert:c0,equirect_frag:h0,linedashed_vert:u0,linedashed_frag:d0,meshbasic_vert:f0,meshbasic_frag:p0,meshlambert_vert:m0,meshlambert_frag:g0,meshmatcap_vert:x0,meshmatcap_frag:v0,meshnormal_vert:_0,meshnormal_frag:y0,meshphong_vert:M0,meshphong_frag:b0,meshphysical_vert:S0,meshphysical_frag:w0,meshtoon_vert:E0,meshtoon_frag:A0,points_vert:T0,points_frag:C0,shadow_vert:R0,shadow_frag:P0,sprite_vert:I0,sprite_frag:N0},De={common:{diffuse:{value:new st(16777215)},opacity:{value:1},map:{value:null},mapTransform:{value:new it},alphaMap:{value:null},alphaMapTransform:{value:new it},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new it}},envmap:{envMap:{value:null},envMapRotation:{value:new it},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98},dfgLUT:{value:null}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new it}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new it}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new it},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new it},normalScale:{value:new Ie(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new it},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new it}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new it}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new it}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new st(16777215)}},lights:{ambientLightColor:{value:[]},lightProbe:{value:[]},sunLights:{value:[],properties:{direction:{},color:{}}},sunLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},sunShadowMatrix:{value:[]},sunShadowCascade:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null},probesSH:{value:[]},probesMin:{value:[]},probesMax:{value:[]},probesResolution:{value:[]}},points:{diffuse:{value:new st(16777215)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new it},alphaTest:{value:0},uvTransform:{value:new it}},sprite:{diffuse:{value:new st(16777215)},opacity:{value:1},center:{value:new Ie(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new it},alphaMap:{value:null},alphaMapTransform:{value:new it},alphaTest:{value:0}}},Hn={basic:{uniforms:tn([De.common,De.specularmap,De.envmap,De.aomap,De.lightmap,De.fog]),vertexShader:ht.meshbasic_vert,fragmentShader:ht.meshbasic_frag},lambert:{uniforms:tn([De.common,De.specularmap,De.envmap,De.aomap,De.lightmap,De.emissivemap,De.bumpmap,De.normalmap,De.displacementmap,De.fog,De.lights,{emissive:{value:new st(0)},envMapIntensity:{value:1}}]),vertexShader:ht.meshlambert_vert,fragmentShader:ht.meshlambert_frag},phong:{uniforms:tn([De.common,De.specularmap,De.envmap,De.aomap,De.lightmap,De.emissivemap,De.bumpmap,De.normalmap,De.displacementmap,De.fog,De.lights,{emissive:{value:new st(0)},specular:{value:new st(1118481)},shininess:{value:30},envMapIntensity:{value:1}}]),vertexShader:ht.meshphong_vert,fragmentShader:ht.meshphong_frag},standard:{uniforms:tn([De.common,De.envmap,De.aomap,De.lightmap,De.emissivemap,De.bumpmap,De.normalmap,De.displacementmap,De.roughnessmap,De.metalnessmap,De.fog,De.lights,{emissive:{value:new st(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:ht.meshphysical_vert,fragmentShader:ht.meshphysical_frag},toon:{uniforms:tn([De.common,De.aomap,De.lightmap,De.emissivemap,De.bumpmap,De.normalmap,De.displacementmap,De.gradientmap,De.fog,De.lights,{emissive:{value:new st(0)}}]),vertexShader:ht.meshtoon_vert,fragmentShader:ht.meshtoon_frag},matcap:{uniforms:tn([De.common,De.bumpmap,De.normalmap,De.displacementmap,De.fog,{matcap:{value:null}}]),vertexShader:ht.meshmatcap_vert,fragmentShader:ht.meshmatcap_frag},points:{uniforms:tn([De.points,De.fog]),vertexShader:ht.points_vert,fragmentShader:ht.points_frag},dashed:{uniforms:tn([De.common,De.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:ht.linedashed_vert,fragmentShader:ht.linedashed_frag},depth:{uniforms:tn([De.common,De.displacementmap]),vertexShader:ht.depth_vert,fragmentShader:ht.depth_frag},normal:{uniforms:tn([De.common,De.bumpmap,De.normalmap,De.displacementmap,{opacity:{value:1}}]),vertexShader:ht.meshnormal_vert,fragmentShader:ht.meshnormal_frag},sprite:{uniforms:tn([De.sprite,De.fog]),vertexShader:ht.sprite_vert,fragmentShader:ht.sprite_frag},background:{uniforms:{uvTransform:{value:new it},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:ht.background_vert,fragmentShader:ht.background_frag},backgroundCube:{uniforms:{envMap:{value:null},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new it}},vertexShader:ht.backgroundCube_vert,fragmentShader:ht.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:ht.cube_vert,fragmentShader:ht.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:ht.equirect_vert,fragmentShader:ht.equirect_frag},distance:{uniforms:tn([De.common,De.displacementmap,{referencePosition:{value:new O},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:ht.distance_vert,fragmentShader:ht.distance_frag},shadow:{uniforms:tn([De.lights,De.fog,{color:{value:new st(0)},opacity:{value:1}}]),vertexShader:ht.shadow_vert,fragmentShader:ht.shadow_frag}};Hn.physical={uniforms:tn([Hn.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new it},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new it},clearcoatNormalScale:{value:new Ie(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new it},diffuseRoughness:{value:0},diffuseRoughnessMap:{value:null},diffuseRoughnessMapTransform:{value:new it},dispersion:{value:0},retroreflectivity:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new it},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new it},sheen:{value:0},sheenColor:{value:new st(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new it},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new it},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new it},transmissionSamplerSize:{value:new Ie},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new it},attenuationDistance:{value:0},attenuationColor:{value:new st(0)},specularColor:{value:new st(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new it},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new it},anisotropyVector:{value:new Ie},anisotropyMap:{value:null},anisotropyMapTransform:{value:new it}}]),vertexShader:ht.meshphysical_vert,fragmentShader:ht.meshphysical_frag};var Jo={r:0,b:0,g:0},L0=new At,pd=new it;pd.set(-1,0,0,0,1,0,0,0,1);function k0(i,e,t,n,s,r){let a=new st(0),o=s===!0?0:1,l,c,h=null,f=0,d=null;function u(b){let w=b.isScene===!0?b.background:null;if(w&&w.isTexture){let S=b.backgroundBlurriness>0;w=e.get(w,S)}return w}function p(b){let w=!1,S=u(b);S===null?m(a,o):S&&S.isColor&&(m(S,1),w=!0);let E=i.xr.getEnvironmentBlendMode();E==="additive"?t.buffers.color.setClear(0,0,0,1,r):E==="alpha-blend"&&t.buffers.color.setClear(0,0,0,0,r),(i.autoClear||w)&&(t.buffers.depth.setTest(!0),t.buffers.depth.setMask(!0),t.buffers.color.setMask(!0),i.clear(i.autoClearColor,i.autoClearDepth,i.autoClearStencil))}function _(b,w){let S=u(w);S&&S.isCubeTexture?(c===void 0&&(c=new dn(new ds(1,1,1),new zn({name:"BackgroundCubeMaterial",uniforms:Oi(Hn.backgroundCube.uniforms),vertexShader:Hn.backgroundCube.vertexShader,fragmentShader:Hn.backgroundCube.fragmentShader,side:ln,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),c.geometry.deleteAttribute("normal"),c.geometry.deleteAttribute("uv"),c.onBeforeRender=function(E,T,x){this.matrixWorld.copyPosition(x.matrixWorld)},Object.defineProperty(c.material,"envMap",{get:function(){return this.uniforms.envMap.value}}),n.update(c)),c.material.uniforms.envMap.value=S,c.material.uniforms.backgroundBlurriness.value=w.backgroundBlurriness,c.material.uniforms.backgroundIntensity.value=w.backgroundIntensity,c.material.uniforms.backgroundRotation.value.setFromMatrix4(L0.makeRotationFromEuler(w.backgroundRotation)).transpose(),S.isRenderTargetTexture===!1&&c.material.uniforms.backgroundRotation.value.premultiply(pd),c.material.toneMapped=gt.getTransfer(S.colorSpace)!==bt,(h!==S||f!==S.version||d!==i.toneMapping)&&(c.material.needsUpdate=!0,h=S,f=S.version,d=i.toneMapping),c.layers.enableAll(),b.unshift(c,c.geometry,c.material,0,0,null)):S&&S.isTexture&&(l===void 0&&(l=new dn(new dr(2,2),new zn({name:"BackgroundMaterial",uniforms:Oi(Hn.background.uniforms),vertexShader:Hn.background.vertexShader,fragmentShader:Hn.background.fragmentShader,side:xi,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),l.geometry.deleteAttribute("normal"),Object.defineProperty(l.material,"map",{get:function(){return this.uniforms.t2D.value}}),n.update(l)),l.material.uniforms.t2D.value=S,l.material.uniforms.backgroundIntensity.value=w.backgroundIntensity,l.material.toneMapped=gt.getTransfer(S.colorSpace)!==bt,S.matrixAutoUpdate===!0&&S.updateMatrix(),l.material.uniforms.uvTransform.value.copy(S.matrix),(h!==S||f!==S.version||d!==i.toneMapping)&&(l.material.needsUpdate=!0,h=S,f=S.version,d=i.toneMapping),l.layers.enableAll(),b.unshift(l,l.geometry,l.material,0,0,null))}function m(b,w){b.getRGB(Jo,Cc(i)),t.buffers.color.setClear(Jo.r,Jo.g,Jo.b,w,r)}function g(){c!==void 0&&(c.geometry.dispose(),c.material.dispose(),c=void 0),l!==void 0&&(l.geometry.dispose(),l.material.dispose(),l=void 0)}return{getClearColor:function(){return a},setClearColor:function(b,w=1){a.set(b),o=w,m(a,o)},getClearAlpha:function(){return o},setClearAlpha:function(b){o=b,m(a,o)},render:p,addToRenderList:_,dispose:g}}function D0(i,e){let t=i.getParameter(i.MAX_VERTEX_ATTRIBS),n={},s=d(null),r=s,a=!1;function o(R,D,H,P,F){let q=!1,G=f(R,P,H,D);r!==G&&(r=G,c(r.object)),q=u(R,P,H,F),q&&p(R,P,H,F),F!==null&&e.update(F,i.ELEMENT_ARRAY_BUFFER),(q||a)&&(a=!1,S(R,D,H,P),F!==null&&i.bindBuffer(i.ELEMENT_ARRAY_BUFFER,e.get(F).buffer))}function l(){return i.createVertexArray()}function c(R){return i.bindVertexArray(R)}function h(R){return i.deleteVertexArray(R)}function f(R,D,H,P){let F=P.wireframe===!0,q=n[D.id];q===void 0&&(q={},n[D.id]=q);let G=R.isInstancedMesh===!0?R.id:0,ue=q[G];ue===void 0&&(ue={},q[G]=ue);let z=ue[H.id];z===void 0&&(z={},ue[H.id]=z);let ee=z[F];return ee===void 0&&(ee=d(l()),z[F]=ee),ee}function d(R){let D=[],H=[],P=[];for(let F=0;F<t;F++)D[F]=0,H[F]=0,P[F]=0;return{geometry:null,program:null,wireframe:!1,newAttributes:D,enabledAttributes:H,attributeDivisors:P,object:R,attributes:{},index:null}}function u(R,D,H,P){let F=r.attributes,q=D.attributes,G=0,ue=H.getAttributes();for(let z in ue)if(ue[z].location>=0){let $=F[z],Y=q[z];if(Y===void 0&&(z==="instanceMatrix"&&R.instanceMatrix&&(Y=R.instanceMatrix),z==="instanceColor"&&R.instanceColor&&(Y=R.instanceColor)),$===void 0||$.attribute!==Y||Y&&$.data!==Y.data)return!0;G++}return r.attributesNum!==G||r.index!==P}function p(R,D,H,P){let F={},q=D.attributes,G=0,ue=H.getAttributes();for(let z in ue)if(ue[z].location>=0){let $=q[z];$===void 0&&(z==="instanceMatrix"&&R.instanceMatrix&&($=R.instanceMatrix),z==="instanceColor"&&R.instanceColor&&($=R.instanceColor));let Y={};Y.attribute=$,$&&$.data&&(Y.data=$.data),F[z]=Y,G++}r.attributes=F,r.attributesNum=G,r.index=P}function _(){let R=r.newAttributes;for(let D=0,H=R.length;D<H;D++)R[D]=0}function m(R){g(R,0)}function g(R,D){let H=r.newAttributes,P=r.enabledAttributes,F=r.attributeDivisors;H[R]=1,P[R]===0&&(i.enableVertexAttribArray(R),P[R]=1),F[R]!==D&&(i.vertexAttribDivisor(R,D),F[R]=D)}function b(){let R=r.newAttributes,D=r.enabledAttributes;for(let H=0,P=D.length;H<P;H++)D[H]!==R[H]&&(i.disableVertexAttribArray(H),D[H]=0)}function w(R,D,H,P,F,q,G){G===!0?i.vertexAttribIPointer(R,D,H,F,q):i.vertexAttribPointer(R,D,H,P,F,q)}function S(R,D,H,P){_();let F=P.attributes,q=H.getAttributes(),G=D.defaultAttributeValues;for(let ue in q){let z=q[ue];if(z.location>=0){let ee=F[ue];if(ee===void 0&&(ue==="instanceMatrix"&&R.instanceMatrix&&(ee=R.instanceMatrix),ue==="instanceColor"&&R.instanceColor&&(ee=R.instanceColor)),ee!==void 0){let $=ee.normalized,Y=ee.itemSize,oe=e.get(ee);if(oe===void 0)continue;let V=oe.buffer,de=oe.type,Q=oe.bytesPerElement,te=de===i.INT||de===i.UNSIGNED_INT||ee.gpuType===uo;if(ee.isInterleavedBufferAttribute){let ie=ee.data,_e=ie.isInterleavedBuffer===!0?ie.stride:ie.itemSize,Ve=ee.offset;if(ie.isInstancedInterleavedBuffer||ie.isInstancedBufferAttribute){for(let ze=0;ze<z.locationSize;ze++)g(z.location+ze,ie.meshPerAttribute);R.isInstancedMesh!==!0&&P._maxInstanceCount===void 0&&(P._maxInstanceCount=ie.meshPerAttribute*ie.count)}else for(let ze=0;ze<z.locationSize;ze++)m(z.location+ze);i.bindBuffer(i.ARRAY_BUFFER,V);for(let ze=0;ze<z.locationSize;ze++)w(z.location+ze,Y/z.locationSize,de,$,_e*Q,(Ve+Y/z.locationSize*ze)*Q,te)}else{if(ee.isInstancedBufferAttribute){for(let ie=0;ie<z.locationSize;ie++)g(z.location+ie,ee.meshPerAttribute);R.isInstancedMesh!==!0&&P._maxInstanceCount===void 0&&(P._maxInstanceCount=ee.meshPerAttribute*ee.count)}else for(let ie=0;ie<z.locationSize;ie++)m(z.location+ie);i.bindBuffer(i.ARRAY_BUFFER,V);for(let ie=0;ie<z.locationSize;ie++)w(z.location+ie,Y/z.locationSize,de,$,Y*Q,Y/z.locationSize*ie*Q,te)}}else if(G!==void 0){let $=G[ue];if($!==void 0)switch($.length){case 2:i.vertexAttrib2fv(z.location,$);break;case 3:i.vertexAttrib3fv(z.location,$);break;case 4:i.vertexAttrib4fv(z.location,$);break;default:i.vertexAttrib1fv(z.location,$)}}}}b()}function E(){N();for(let R in n){let D=n[R];for(let H in D){let P=D[H];for(let F in P){let q=P[F];for(let G in q)h(q[G].object),delete q[G];delete P[F]}}delete n[R]}}function T(R){if(n[R.id]===void 0)return;let D=n[R.id];for(let H in D){let P=D[H];for(let F in P){let q=P[F];for(let G in q)h(q[G].object),delete q[G];delete P[F]}}delete n[R.id]}function x(R){for(let D in n){let H=n[D];for(let P in H){let F=H[P];if(F[R.id]===void 0)continue;let q=F[R.id];for(let G in q)h(q[G].object),delete q[G];delete F[R.id]}}}function v(R){for(let D in n){let H=n[D],P=R.isInstancedMesh===!0?R.id:0,F=H[P];if(F!==void 0){for(let q in F){let G=F[q];for(let ue in G)h(G[ue].object),delete G[ue];delete F[q]}delete H[P],Object.keys(H).length===0&&delete n[D]}}}function N(){C(),a=!0,r!==s&&(r=s,c(r.object))}function C(){s.geometry=null,s.program=null,s.wireframe=!1}return{setup:o,reset:N,resetDefaultState:C,dispose:E,releaseStatesOfGeometry:T,releaseStatesOfObject:v,releaseStatesOfProgram:x,initAttributes:_,enableAttribute:m,disableUnusedAttributes:b}}function U0(i,e,t){let n;function s(l){n=l}function r(l,c){i.drawArrays(n,l,c),t.update(c,n,1)}function a(l,c,h){h!==0&&(i.drawArraysInstanced(n,l,c,h),t.update(c,n,h))}function o(l,c,h){if(h===0)return;e.get("WEBGL_multi_draw").multiDrawArraysWEBGL(n,l,0,c,0,h);let d=0;for(let u=0;u<h;u++)d+=c[u];t.update(d,n,1)}this.setMode=s,this.render=r,this.renderInstances=a,this.renderMultiDraw=o}function F0(i,e,t,n){let s;function r(){if(s!==void 0)return s;if(e.has("EXT_texture_filter_anisotropic")===!0){let x=e.get("EXT_texture_filter_anisotropic");s=i.getParameter(x.MAX_TEXTURE_MAX_ANISOTROPY_EXT)}else s=0;return s}function a(x){return!(x!==kn&&n.convert(x)!==i.getParameter(i.IMPLEMENTATION_COLOR_READ_FORMAT))}function o(x){let v=x===Ln&&(e.has("EXT_color_buffer_half_float")||e.has("EXT_color_buffer_float"));return!(x!==fn&&x!==Nn&&!v&&n.convert(x)!==i.getParameter(i.IMPLEMENTATION_COLOR_READ_TYPE))}function l(x){if(x==="highp"){if(i.getShaderPrecisionFormat(i.VERTEX_SHADER,i.HIGH_FLOAT).precision>0&&i.getShaderPrecisionFormat(i.FRAGMENT_SHADER,i.HIGH_FLOAT).precision>0)return"highp";x="mediump"}return x==="mediump"&&i.getShaderPrecisionFormat(i.VERTEX_SHADER,i.MEDIUM_FLOAT).precision>0&&i.getShaderPrecisionFormat(i.FRAGMENT_SHADER,i.MEDIUM_FLOAT).precision>0?"mediump":"lowp"}let c=t.precision!==void 0?t.precision:"highp",h=l(c);h!==c&&(Je("WebGLRenderer:",c,"not supported, using",h,"instead."),c=h);let f=t.reversedDepthBuffer===!0&&e.has("EXT_clip_control"),d=t.logarithmicDepthBuffer===!0&&f===!1;t.reversedDepthBuffer===!0&&f===!1&&Je("WebGLRenderer: Unable to use reversed depth buffer due to missing EXT_clip_control extension. Fallback to default depth buffer."),t.logarithmicDepthBuffer===!0&&f===!0&&Je("WebGLRenderer: Logarithmic depth buffer is ignored when reversed depth buffer is enabled.");let u=i.getParameter(i.MAX_TEXTURE_IMAGE_UNITS),p=i.getParameter(i.MAX_VERTEX_TEXTURE_IMAGE_UNITS),_=i.getParameter(i.MAX_TEXTURE_SIZE),m=i.getParameter(i.MAX_CUBE_MAP_TEXTURE_SIZE),g=i.getParameter(i.MAX_VERTEX_ATTRIBS),b=i.getParameter(i.MAX_VERTEX_UNIFORM_VECTORS),w=i.getParameter(i.MAX_VARYING_VECTORS),S=i.getParameter(i.MAX_FRAGMENT_UNIFORM_VECTORS),E=i.getParameter(i.MAX_SAMPLES),T=i.getParameter(i.SAMPLES);return{isWebGL2:!0,getMaxAnisotropy:r,getMaxPrecision:l,textureFormatReadable:a,textureTypeReadable:o,precision:c,logarithmicDepthBuffer:d,reversedDepthBuffer:f,maxTextures:u,maxVertexTextures:p,maxTextureSize:_,maxCubemapSize:m,maxAttributes:g,maxVertexUniforms:b,maxVaryings:w,maxFragmentUniforms:S,maxSamples:E,samples:T}}function O0(i){let e=this,t=null,n=0,s=!1,r=!1,a=new Pn,o=new it,l={value:null,needsUpdate:!1};this.uniform=l,this.numPlanes=0,this.numIntersection=0,this.init=function(f,d){let u=f.length!==0||d||n!==0||s;return s=d,n=f.length,u},this.beginShadows=function(){r=!0,h(null)},this.endShadows=function(){r=!1},this.setGlobalState=function(f,d){t=h(f,d,0)},this.setState=function(f,d,u){let p=f.clippingPlanes,_=f.clipIntersection,m=f.clipShadows,g=i.get(f);if(!s||p===null||p.length===0||r&&!m)r?h(null):c();else{let b=r?0:n,w=b*4,S=g.clippingState||null;l.value=S,S=h(p,d,w,u);for(let E=0;E!==w;++E)S[E]=t[E];g.clippingState=S,this.numIntersection=_?this.numPlanes:0,this.numPlanes+=b}};function c(){l.value!==t&&(l.value=t,l.needsUpdate=n>0),e.numPlanes=n,e.numIntersection=0}function h(f,d,u,p){let _=f!==null?f.length:0,m=null;if(_!==0){if(m=l.value,p!==!0||m===null){let g=u+_*4,b=d.matrixWorldInverse;o.getNormalMatrix(b),(m===null||m.length<g)&&(m=new Float32Array(g));for(let w=0,S=u;w!==_;++w,S+=4)a.copy(f[w]).applyMatrix4(b,o),a.normal.toArray(m,S),m[S+3]=a.constant}l.value=m,l.needsUpdate=!0}return e.numPlanes=_,e.numIntersection=0,m}}var Pr=class extends gn{constructor(e=1,t={}){super(e,e,t),this.isWebGLCubeRenderTarget=!0;let n={width:e,height:e,depth:1},s=[n,n,n,n,n,n];this.texture=new Qs(s),this._setTextureOptions(t),this.texture.isRenderTargetTexture=!0}fromEquirectangularTexture(e,t){this.texture.type=t.type,this.texture.colorSpace=t.colorSpace,this.texture.generateMipmaps=t.generateMipmaps,this.texture.minFilter=t.minFilter,this.texture.magFilter=t.magFilter;let n={uniforms:{tEquirect:{value:null}},vertexShader:`

				varying vec3 vWorldDirection;

				vec3 transformDirection( in vec3 dir, in mat4 matrix ) {

					return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );

				}

				void main() {

					vWorldDirection = transformDirection( position, modelMatrix );

					#include <begin_vertex>
					#include <project_vertex>

				}
			`,fragmentShader:`

				uniform sampler2D tEquirect;

				varying vec3 vWorldDirection;

				#include <common>

				void main() {

					vec3 direction = normalize( vWorldDirection );

					vec2 sampleUV = equirectUv( direction );

					gl_FragColor = texture2D( tEquirect, sampleUV );

				}
			`},s=new ds(5,5,5),r=new zn({name:"CubemapFromEquirect",uniforms:Oi(n.uniforms),vertexShader:n.vertexShader,fragmentShader:n.fragmentShader,side:ln,blending:ki});r.uniforms.tEquirect.value=t;let a=new dn(s,r),o=t.minFilter;return t.minFilter===ni&&(t.minFilter=an),new _s(1,10,this).update(e,a),t.minFilter=o,a.geometry.dispose(),a.material.dispose(),this}clear(e,t=!0,n=!0,s=!0){let r=e.getRenderTarget();for(let a=0;a<6;a++)e.setRenderTarget(this,a),e.clear(t,n,s);e.setRenderTarget(r)}},qu=256,B0=3,z0=20,md=256,gd=16,V0=3,G0=new O,H0=new st,Ko=class i{constructor(e){this._renderer=e,this._cubeSize=0,this._sourceTarget=null,this._cubeCamera=new _s(1,10,null),this._boxMesh=new dn(new ds(5,5,5),null),this._cubemapMaterial=null,this._equirectMaterial=null,this._blurMaterial=null,this._ggxMaterial=null,this._integrationMaterial=null}fromScene(e,t=0,n=.1,s=100,r={}){let{size:a=256,position:o=G0}=r,l=this._renderer;this._setSize(a);let c=this._allocateTarget(),h=this._getSourceTarget(!0);t>0&&(h.texture.mipmapsAutoUpdate=!1);let f=l.autoClear,d=l.autoClearColor,u=l.autoClearDepth,p=l.autoClearStencil,_=e.background;l.autoClear=!0,l.autoClearColor=!0,l.autoClearDepth=!0,l.autoClearStencil=!0,_===null&&(e.background=l.getClearColor(H0));let m=new _s(n,s,h);return m.position.copy(o),m.update(l,e),l.autoClear=f,l.autoClearColor=d,l.autoClearDepth=u,l.autoClearStencil=p,e.background=_,t>0&&(h.texture.mipmapsAutoUpdate=!0,this._blur(c,t)),this._applyPMREM(c),c}fromEquirectangular(e,t=null){return this._fromTexture(e,t)}fromCubemap(e,t=null){return this._fromTexture(e,t)}compileCubemapShader(){this._cubemapMaterial===null&&(this._cubemapMaterial=Ju(),this._compileMaterial(this._cubemapMaterial))}compileEquirectangularShader(){this._equirectMaterial===null&&(this._equirectMaterial=Zu(),this._compileMaterial(this._equirectMaterial))}dispose(){this._sourceTarget!==null&&this._sourceTarget.dispose(),this._cubemapMaterial!==null&&this._cubemapMaterial.dispose(),this._equirectMaterial!==null&&this._equirectMaterial.dispose(),this._blurMaterial!==null&&this._blurMaterial.dispose(),this._ggxMaterial!==null&&this._ggxMaterial.dispose(),this._integrationMaterial!==null&&this._integrationMaterial.dispose(),this._boxMesh.geometry.dispose()}static lodToRoughness(e,t){return t>0?1-Math.sqrt(1-e/t):0}_setSize(e){this._cubeSize=Math.max(qu,Fu(e))}_fromTexture(e,t){e.mapping===Ui||e.mapping===bs?this._setSize(e.image.length===0?qu:e.image[0].width||e.image[0].image.width):this._setSize(e.image.width/4);let n=t||this._allocateTarget();return this._textureToCubemap(e),this._applyPMREM(n),n}_allocateTarget(){let e=this._cubeSize,t=Yu(e,!1,!1),n=Math.log2(e)-B0;for(let s=0;s<=n;s++)t.texture.mipmaps.push({width:e>>s,height:e>>s});return t.texture.name="PMREM",t.texture.isPMREMTexture=!0,t}_getSourceTarget(e=!1){let t=this._cubeSize,n=this._sourceTarget;return(n===null||n.width!==t||e&&n.depthBuffer===!1)&&(n!==null&&n.dispose(),this._sourceTarget=Yu(t,!0,e)),this._sourceTarget}_compileMaterial(e){this._boxMesh.material=e,this._renderer.compile(this._boxMesh,this._cubeCamera.children[0])}_renderCube(e,t,n){let s=this._boxMesh,r=this._cubeCamera;s.material=n,r.renderTarget=e,r.activeMipmapLevel=t;let a=e.width>>t;e.viewport.set(0,0,a,a),r.update(this._renderer,s),e.viewport.set(0,0,e.width,e.height)}_textureToCubemap(e){let t;e.mapping===Ui||e.mapping===bs?(this._cubemapMaterial===null&&(this._cubemapMaterial=Ju()),t=this._cubemapMaterial,t.uniforms.flipEnvMap.value=e.isRenderTargetTexture===!1?-1:1):(this._equirectMaterial===null&&(this._equirectMaterial=Zu()),t=this._equirectMaterial),t.uniforms.envMap.value=e,this._renderCube(this._getSourceTarget(),0,t)}_applyPMREM(e){this._ggxMaterial===null&&(this._ggxMaterial=W0(),this._integrationMaterial=X0());let t=this._cubeSize,n=e.texture.mipmaps.length-1,s=this._ggxMaterial.uniforms;s.envMap.value=this._sourceTarget.texture;let r=this._integrationMaterial.uniforms;r.envMap.value=this._sourceTarget.texture,r.sourceLod.value=Math.log2(t/gd);for(let a=0;a<=n;a++){let o=i.lodToRoughness(a,n);if(a>n-V0)r.roughness.value=o,this._renderCube(e,a,this._integrationMaterial);else{let l=o>0?Math.log2(t)+.5*Math.log2(6/(md*Math.pow(o,4)))+.5:0;s.roughness.value=o,s.lodBias.value=l,this._renderCube(e,a,this._ggxMaterial)}}}_blur(e,t){this._blurMaterial===null&&(this._blurMaterial=q0());let n=this._blurMaterial,s=n.uniforms,r=this._sourceTarget;s.sigma.value=Math.min(t,Math.PI)/Math.SQRT2,s.envMap.value=r.texture,this._renderCube(e,0,n),s.envMap.value=e.texture,this._renderCube(r,0,n)}};function Yu(i,e,t){return new Pr(i,{minFilter:ni,generateMipmaps:e,type:Ln,colorSpace:Hs,depthBuffer:t})}function Ir(i,e,t){return new zn({name:i,uniforms:e,vertexShader:ht.cube_vert,fragmentShader:t,side:ln,blending:ki,depthTest:!1,depthWrite:!1})}function W0(){return Ir("PMREMGGXConvolution",{envMap:{value:null},roughness:{value:0},lodBias:{value:0}},`

		#define GGX_SAMPLES ${md}u

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float roughness;
		uniform float lodBias;

		#include <common>

		// Van der Corput radical inverse
		float radicalInverse_VdC( uint bits ) {

			bits = ( bits << 16u ) | ( bits >> 16u );
			bits = ( ( bits & 0x55555555u ) << 1u ) | ( ( bits & 0xAAAAAAAAu ) >> 1u );
			bits = ( ( bits & 0x33333333u ) << 2u ) | ( ( bits & 0xCCCCCCCCu ) >> 2u );
			bits = ( ( bits & 0x0F0F0F0Fu ) << 4u ) | ( ( bits & 0xF0F0F0F0u ) >> 4u );
			bits = ( ( bits & 0x00FF00FFu ) << 8u ) | ( ( bits & 0xFF00FF00u ) >> 8u );
			return float( bits ) * 2.3283064365386963e-10; // / 0x100000000

		}

		// Hammersley sequence
		vec2 hammersley( uint i, uint N ) {

			return vec2( float( i ) / float( N ), radicalInverse_VdC( i ) );

		}

		void main() {

			vec3 N = normalize( vWorldDirection );

			// For very low roughness, just sample the environment directly
			if ( roughness < 0.001 ) {

				gl_FragColor = vec4( textureLod( envMap, N, 0.0 ).rgb, 1.0 );
				return;

			}

			float alpha = roughness * roughness;
			float alpha2 = alpha * alpha;

			// Tangent space basis for VNDF sampling
			vec3 up = abs( N.z ) < 0.999 ? vec3( 0.0, 0.0, 1.0 ) : vec3( 1.0, 0.0, 0.0 );
			vec3 tangent = normalize( cross( up, N ) );
			vec3 bitangent = cross( N, tangent );

			vec3 prefilteredColor = vec3( 0.0 );
			float totalWeight = 0.0;

			for ( uint i = 0u; i < GGX_SAMPLES; i ++ ) {

				vec2 Xi = hammersley( i, GGX_SAMPLES );

				// With V = N, sample the reflected direction directly.
				float invQ = 1.0 / ( 1.0 - Xi.x + alpha2 * Xi.x );
				float NdotL = ( 1.0 - Xi.x - alpha2 * Xi.x ) * invQ;

				if ( NdotL > 0.0 ) {

					float phi = 2.0 * PI * Xi.y;
					float sinTheta = 2.0 * alpha * sqrt( Xi.x * ( 1.0 - Xi.x ) ) * invQ;
					vec3 L = N * NdotL + ( tangent * cos( phi ) + bitangent * sin( phi ) ) * sinTheta;

					// Match the source mip to the sample's solid angle. The terms
					// independent of the sample are precomputed in lodBias.
					float d = alpha2 * invQ;
					float lod = max( log2( d ) + lodBias, 0.0 );

					// Weight by NdotL for the split-sum approximation
					prefilteredColor += textureLod( envMap, L, lod ).rgb * NdotL;
					totalWeight += NdotL;

				}

			}

			gl_FragColor = vec4( prefilteredColor / totalWeight, 1.0 );

		}
	`)}function X0(){return Ir("PMREMGGXIntegration",{envMap:{value:null},roughness:{value:0},sourceLod:{value:0},sourceSize:{value:gd}},`

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float roughness;
		uniform float sourceLod;
		uniform int sourceSize;

		void main() {

			vec3 N = normalize( vWorldDirection );

			float alpha = roughness * roughness;
			float alpha2 = alpha * alpha;

			float texelSize = 2.0 / float( sourceSize );

			vec3 prefilteredColor = vec3( 0.0 );
			float totalWeight = 0.0;

			// Pair opposite texels: only the one in N's hemisphere contributes.
			for ( int face = 0; face < 3; face ++ ) {

				for ( int y = 0; y < sourceSize; y ++ ) {

					for ( int x = 0; x < sourceSize; x ++ ) {

						vec2 uv = ( vec2( x, y ) + 0.5 ) * texelSize - 1.0;
						vec3 texelDirection = face == 0 ? vec3( 1.0, uv ) : ( face == 1 ? vec3( uv.x, 1.0, uv.y ) : vec3( uv, 1.0 ) );

						float invDistance = inversesqrt( 1.0 + dot( uv, uv ) );
						float NdotL = dot( N, texelDirection );
						texelDirection *= NdotL < 0.0 ? - 1.0 : 1.0;
						NdotL = abs( NdotL ) * invDistance;

						// With V = N, NdotH squared is ( 1 + NdotL ) / 2. Common factors
						// in the GGX distribution and texel solid angle cancel when normalized.
						float d = 1.0 + alpha2 + ( alpha2 - 1.0 ) * NdotL;
						float weight = NdotL * invDistance * invDistance * invDistance / ( d * d );

						prefilteredColor += textureLod( envMap, texelDirection, sourceLod ).rgb * weight;
						totalWeight += weight;

					}

				}

			}

			gl_FragColor = vec4( prefilteredColor / totalWeight, 1.0 );

		}
	`)}function q0(){return Ir("PMREMSphericalGaussianBlur",{envMap:{value:null},sigma:{value:0}},`

		#define SAMPLES ${z0}
		#define GOLDEN_ANGLE 2.39996322973

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float sigma;

		#include <common>

		void main() {

			vec3 outputDirection = normalize( vWorldDirection );

			vec3 up = abs( outputDirection.z ) < 0.999 ? vec3( 0.0, 0.0, 1.0 ) : vec3( 1.0, 0.0, 0.0 );
			vec3 tangent = normalize( cross( up, outputDirection ) );
			vec3 bitangent = cross( outputDirection, tangent );

			// Truncate the kernel at three standard deviations or at the antipode.
			float thetaMax = min( 3.0 * sigma, PI );
			float truncation = 1.0 - exp( - 0.5 * thetaMax * thetaMax / ( sigma * sigma ) );

			vec3 accumColor = vec3( 0.0 );
			float accumWeight = 0.0;

			for ( int i = 0; i < SAMPLES; i ++ ) {

				// Stratified inverse-CDF sampling of the Gaussian, placed on a golden-angle spiral.
				float stratum = ( float( i ) + 0.5 ) / float( SAMPLES );
				float theta = sigma * sqrt( - 2.0 * log( 1.0 - stratum * truncation ) );
				float phi = float( i ) * GOLDEN_ANGLE;

				vec3 offset = cos( phi ) * tangent + sin( phi ) * bitangent;
				vec3 sampleDirection = cos( theta ) * outputDirection + sin( theta ) * offset;

				// Correct the planar sample density to solid angle.
				float weight = sin( theta ) / theta;

				accumColor += weight * textureLod( envMap, sampleDirection, 0.0 ).rgb;
				accumWeight += weight;

			}

			gl_FragColor = vec4( accumColor / accumWeight, 1.0 );

		}
	`)}function Zu(){return Ir("PMREMEquirectangularToCubemap",{envMap:{value:null}},`

		varying vec3 vWorldDirection;

		uniform sampler2D envMap;

		#include <common>

		void main() {

			// Average four subpixel samples to preserve small, bright features.
			vec3 direction = normalize( vWorldDirection );
			vec3 dx = dFdx( direction ) * 0.25;
			vec3 dy = dFdy( direction ) * 0.25;

			vec3 color = textureLod( envMap, equirectUv( normalize( direction - dx - dy ) ), 0.0 ).rgb;
			color += textureLod( envMap, equirectUv( normalize( direction + dx - dy ) ), 0.0 ).rgb;
			color += textureLod( envMap, equirectUv( normalize( direction - dx + dy ) ), 0.0 ).rgb;
			color += textureLod( envMap, equirectUv( normalize( direction + dx + dy ) ), 0.0 ).rgb;
			gl_FragColor = vec4( color * 0.25, 1.0 );

		}
	`)}function Ju(){return Ir("PMREMCubemapToCubemap",{envMap:{value:null},flipEnvMap:{value:-1}},`

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float flipEnvMap;

		void main() {

			gl_FragColor = vec4( textureCube( envMap, vec3( flipEnvMap * vWorldDirection.x, vWorldDirection.yz ) ).rgb, 1.0 );

		}
	`)}function Y0(i){let e=new WeakMap,t=new WeakMap,n=null;function s(d,u=!1){return d==null?null:u?a(d):r(d)}function r(d){if(d&&d.isTexture){let u=d.mapping;if(u===lo||u===co)if(e.has(d)){let p=e.get(d).texture;return o(p,d.mapping)}else{let p=d.image;if(p&&p.height>0){let _=new Pr(p.height);return _.fromEquirectangularTexture(i,d),e.set(d,_),d.addEventListener("dispose",c),o(_.texture,d.mapping)}else return null}}return d}function a(d){if(d&&d.isTexture&&d.isPMREMTexture!==!0){let u=d.mapping,p=u===lo||u===co,_=u===Ui||u===bs;if(p||_){let m=t.get(d),g=m!==void 0?m.texture.pmremVersion:0;if(d.isRenderTargetTexture&&d.pmremVersion!==g)return n===null&&(n=new Ko(i)),m=p?n.fromEquirectangular(d,m):n.fromCubemap(d,m),m.texture.pmremVersion=d.pmremVersion,t.set(d,m),m.texture;if(m!==void 0)return m.texture;{let b=d.image;return p&&b&&b.height>0||_&&b&&l(b)?(n===null&&(n=new Ko(i)),m=p?n.fromEquirectangular(d):n.fromCubemap(d),m.texture.pmremVersion=d.pmremVersion,t.set(d,m),d.addEventListener("dispose",h),m.texture):null}}}return d}function o(d,u){return u===lo?d.mapping=Ui:u===co&&(d.mapping=bs),d}function l(d){let u=0,p=6;for(let _=0;_<p;_++)d[_]!==void 0&&u++;return u===p}function c(d){let u=d.target;u.removeEventListener("dispose",c);let p=e.get(u);p!==void 0&&(e.delete(u),p.dispose())}function h(d){let u=d.target;u.removeEventListener("dispose",h);let p=t.get(u);p!==void 0&&(t.delete(u),p.dispose())}function f(){e=new WeakMap,t=new WeakMap,n!==null&&(n.dispose(),n=null)}return{get:s,dispose:f}}function Z0(i){let e={};function t(n){if(e[n]!==void 0)return e[n];let s=i.getExtension(n);return e[n]=s,s}return{has:function(n){return t(n)!==null},init:function(){t("EXT_color_buffer_float"),t("WEBGL_clip_cull_distance"),t("OES_texture_float_linear"),t("EXT_color_buffer_half_float"),t("WEBGL_multisampled_render_to_texture"),t("WEBGL_render_shared_exponent")},get:function(n){let s=t(n);return s===null&&Bs("WebGLRenderer: "+n+" extension not supported."),s}}}function J0(i,e,t,n){let s={},r=new WeakMap,a=new FinalizationRegistry(p=>delete s[p]);function o(p){l(p.target)}function l(p){p.index!==null&&e.remove(p.index);for(let m in p.attributes)e.remove(p.attributes[m]);p.removeEventListener("dispose",o),delete s[p.id],a.unregister(p);let _=r.get(p);_&&(e.remove(_),r.delete(p)),n.releaseStatesOfGeometry(p),p.isInstancedBufferGeometry===!0&&delete p._maxInstanceCount,t.memory.geometries--}function c(p,_){return s[_.id]!==void 0||(_.addEventListener("dispose",o),s[_.id]=new WeakRef(_),a.register(_,_.id,_),t.memory.geometries++),_}function h(p){let _=p.attributes;for(let m in _)e.update(_[m],i.ARRAY_BUFFER)}function f(p){let _=p.index,m=p.attributes.position,g=0;if(m===void 0)return;let b=_!==null?_.array.length:m.array.length/3-1,w=m.count>=65535?$s:Js,S=new w(Math.ceil(b/3)*6,1),E=S.array;if(_!==null){let x=_.array;g=_.version;for(let v=0,N=0;v<b;v+=3){let C=x[v+0],R=x[v+1],D=x[v+2];E[N++]=C,E[N++]=R,E[N++]=R,E[N++]=D,E[N++]=D,E[N++]=C}}else{g=m.version;for(let x=0,v=0;x<b;x+=3){let N=x+0,C=x+1,R=x+2;E[v++]=N,E[v++]=C,E[v++]=C,E[v++]=R,E[v++]=R,E[v++]=N}}S.version=g;let T=r.get(p);T&&e.remove(T),r.set(p,S)}function d(p){let _=r.get(p);if(_){let m=p.index;m!==null&&_.version<m.version&&f(p)}else f(p);return r.get(p)}function u(){for(let p in s){let _=s[p].deref();_!==void 0&&l(_)}}return{get:c,update:h,getWireframeAttribute:d,dispose:u}}function $0(i,e,t){let n;function s(f){n=f}let r,a;function o(f){r=f.type,a=f.bytesPerElement}function l(f,d){i.drawElements(n,d,r,f*a),t.update(d,n,1)}function c(f,d,u){u!==0&&(i.drawElementsInstanced(n,d,r,f*a,u),t.update(d,n,u))}function h(f,d,u){if(u===0)return;e.get("WEBGL_multi_draw").multiDrawElementsWEBGL(n,d,0,r,f,0,u);let _=0;for(let m=0;m<u;m++)_+=d[m];t.update(_,n,1)}this.setMode=s,this.setIndex=o,this.render=l,this.renderInstances=c,this.renderMultiDraw=h}function K0(i){let e={geometries:0,textures:0},t={frame:0,calls:0,triangles:0,points:0,lines:0};function n(r,a,o){switch(t.calls++,a){case i.TRIANGLES:t.triangles+=o*(r/3);break;case i.LINES:t.lines+=o*(r/2);break;case i.LINE_STRIP:t.lines+=o*(r-1);break;case i.LINE_LOOP:t.lines+=o*r;break;case i.POINTS:t.points+=o*r;break;default:je("WebGLInfo: Unknown draw mode:",a);break}}function s(){t.calls=0,t.triangles=0,t.points=0,t.lines=0}return{memory:e,render:t,programs:null,autoReset:!0,reset:s,update:n}}function Q0(i,e,t){let n=new WeakMap,s=new Lt;function r(a,o,l){let c=a.morphTargetInfluences,h=o.morphAttributes.position||o.morphAttributes.normal||o.morphAttributes.color,f=h!==void 0?h.length:0,d=n.get(o);if(d===void 0||d.count!==f){let N=function(){x.dispose(),n.delete(o),o.removeEventListener("dispose",N)};d!==void 0&&d.texture.dispose();let u=o.morphAttributes.position!==void 0,p=o.morphAttributes.normal!==void 0,_=o.morphAttributes.color!==void 0,m=o.morphAttributes.position||[],g=o.morphAttributes.normal||[],b=o.morphAttributes.color||[],w=0;u===!0&&(w=1),p===!0&&(w=2),_===!0&&(w=3);let S=o.attributes.position.count*w,E=1;S>e.maxTextureSize&&(E=Math.ceil(S/e.maxTextureSize),S=e.maxTextureSize);let T=new Float32Array(S*E*4*f),x=new qs(T,S,E,f);x.type=Nn,x.needsUpdate=!0;let v=w*4;for(let C=0;C<f;C++){let R=m[C],D=g[C],H=b[C],P=S*E*4*C;for(let F=0;F<R.count;F++){let q=F*v;u===!0&&(s.fromBufferAttribute(R,F),T[P+q+0]=s.x,T[P+q+1]=s.y,T[P+q+2]=s.z,T[P+q+3]=0),p===!0&&(s.fromBufferAttribute(D,F),T[P+q+4]=s.x,T[P+q+5]=s.y,T[P+q+6]=s.z,T[P+q+7]=0),_===!0&&(s.fromBufferAttribute(H,F),T[P+q+8]=s.x,T[P+q+9]=s.y,T[P+q+10]=s.z,T[P+q+11]=H.itemSize===4?s.w:1)}}d={count:f,texture:x,size:new Ie(S,E)},n.set(o,d),o.addEventListener("dispose",N)}if(a.isInstancedMesh===!0&&a.morphTexture!==null)l.getUniforms().setValue(i,"morphTexture",a.morphTexture,t);else{let u=0;for(let _=0;_<c.length;_++)u+=c[_];let p=o.morphTargetsRelative?1:1-u;l.getUniforms().setValue(i,"morphTargetBaseInfluence",p),l.getUniforms().setValue(i,"morphTargetInfluences",c)}l.getUniforms().setValue(i,"morphTargetsTexture",d.texture,t),l.getUniforms().setValue(i,"morphTargetsTextureSize",d.size)}return{update:r}}function j0(i,e,t,n,s){let r=new WeakMap;function a(c){let h=s.render.frame,f=c.geometry,d=e.get(c,f);if(r.get(d)!==h&&(e.update(d),r.set(d,h)),c.isInstancedMesh&&(c.hasEventListener("dispose",l)===!1&&c.addEventListener("dispose",l),r.get(c)!==h&&(t.update(c.instanceMatrix,i.ARRAY_BUFFER),c.instanceColor!==null&&t.update(c.instanceColor,i.ARRAY_BUFFER),r.set(c,h))),c.isSkinnedMesh){let u=c.skeleton;r.get(u)!==h&&(u.update(),r.set(u,h))}return d}function o(){r=new WeakMap}function l(c){let h=c.target;h.removeEventListener("dispose",l),n.releaseStatesOfObject(h),t.remove(h.instanceMatrix),h.instanceColor!==null&&t.remove(h.instanceColor)}return{update:a,dispose:o}}var ex={[ac]:"LINEAR_TONE_MAPPING",[oc]:"REINHARD_TONE_MAPPING",[lc]:"CINEON_TONE_MAPPING",[yr]:"ACES_FILMIC_TONE_MAPPING",[hc]:"AGX_TONE_MAPPING",[uc]:"NEUTRAL_TONE_MAPPING",[cc]:"CUSTOM_TONE_MAPPING"};function tx(i,e,t,n,s,r){let a=new gn(e,t,{type:i,depthBuffer:s,stencilBuffer:r,samples:n?4:0,storeMultisampledDepthBuffer:!1,storeMultisampledStencilBuffer:!1,resolveDepthBuffer:!1,resolveStencilBuffer:!1}),o=null,l=null,c=null,h=new on;h.setAttribute("position",new Nt([-1,3,0,-1,-1,0,3,-1,0],3)),h.setAttribute("uv",new Nt([0,2,0,0,2,0],2));let f=new Ya({uniforms:{tDiffuse:{value:null}},vertexShader:`
			precision highp float;

			uniform mat4 modelViewMatrix;
			uniform mat4 projectionMatrix;

			attribute vec3 position;
			attribute vec2 uv;

			varying vec2 vUv;

			void main() {
				vUv = uv;
				gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
			}`,fragmentShader:`
			precision highp float;

			uniform sampler2D tDiffuse;

			varying vec2 vUv;

			#include <tonemapping_pars_fragment>
			#include <colorspace_pars_fragment>

			void main() {
				gl_FragColor = texture2D( tDiffuse, vUv );

				#ifdef LINEAR_TONE_MAPPING
					gl_FragColor.rgb = LinearToneMapping( gl_FragColor.rgb );
				#elif defined( REINHARD_TONE_MAPPING )
					gl_FragColor.rgb = ReinhardToneMapping( gl_FragColor.rgb );
				#elif defined( CINEON_TONE_MAPPING )
					gl_FragColor.rgb = CineonToneMapping( gl_FragColor.rgb );
				#elif defined( ACES_FILMIC_TONE_MAPPING )
					gl_FragColor.rgb = ACESFilmicToneMapping( gl_FragColor.rgb );
				#elif defined( AGX_TONE_MAPPING )
					gl_FragColor.rgb = AgXToneMapping( gl_FragColor.rgb );
				#elif defined( NEUTRAL_TONE_MAPPING )
					gl_FragColor.rgb = NeutralToneMapping( gl_FragColor.rgb );
				#elif defined( CUSTOM_TONE_MAPPING )
					gl_FragColor.rgb = CustomToneMapping( gl_FragColor.rgb );
				#endif

				#ifdef SRGB_TRANSFER
					gl_FragColor = sRGBTransferOETF( gl_FragColor );
				#endif
			}`,depthTest:!1,depthWrite:!1}),d=new dn(h,f),u=new xr(-1,1,1,-1,0,1),p=null,_=null,m=!1,g,b=null,w=[],S=!1;this.setSize=function(E,T){a.setSize(E,T),o!==null&&o.setSize(E,T),l!==null&&l.setSize(E,T);for(let x=0;x<w.length;x++){let v=w[x];v.setSize&&v.setSize(E,T)}},this.setEffects=function(E){w=E,S=w.length>0&&w[0].isRenderPass===!0;let T=a.width,x=a.height;w.length>0&&o===null&&(o=new gn(T,x,{type:Ln,depthBuffer:!1,stencilBuffer:!1}),l=new gn(T,x,{type:Ln,depthBuffer:!1,stencilBuffer:!1}));let v=s===!0&&w.some(N=>N.needsDepthTexture===!0);v!==(a.depthTexture!==null)&&(v===!0&&c===null&&(c=new ti(T,x),r===!0&&(c.format=ii,c.type=Fi)),a.dispose(),a.depthTexture=v?c:null,a.resolveDepthBuffer=v,a.storeMultisampledDepthBuffer=v);for(let N=0;N<w.length;N++){let C=w[N];C.setSize&&C.setSize(T,x),v&&C.needsDepthTexture===!0&&C.setDepthTexture&&C.setDepthTexture(c)}},this.begin=function(E,T){if(m||E.toneMapping===Vn&&w.length===0)return!1;if(b=T,T!==null){let x=T.width,v=T.height;(a.width!==x||a.height!==v)&&this.setSize(x,v)}return S===!1&&E.setRenderTarget(a),g=E.toneMapping,E.toneMapping=Vn,!0},this.hasRenderPass=function(){return S},this.end=function(E,T){E.toneMapping=g,m=!0;let x=a,v=o;for(let N=0;N<w.length;N++){let C=w[N];C.enabled!==!1&&(C.render(E,v,x,T),C.needsSwap!==!1&&(x=v,v=v===o?l:o))}if(p!==E.outputColorSpace||_!==E.toneMapping){p=E.outputColorSpace,_=E.toneMapping,f.defines={},gt.getTransfer(p)===bt&&(f.defines.SRGB_TRANSFER="");let N=ex[_];N&&(f.defines[N]=""),f.needsUpdate=!0}f.uniforms.tDiffuse.value=x.texture,E.setRenderTarget(b),E.render(d,u),b=null,m=!1},this.isCompositing=function(){return m},this.dispose=function(){a.dispose(),o!==null&&o.dispose(),l!==null&&l.dispose(),h.dispose(),f.dispose()}}var xd=new un,vd=new ti(1,1),_d=new js(1),yd=new qs,Md=new ka,bd=new Qs,$u=[],Ku=[],Qu=new Float32Array(16),ju=new Float32Array(9),ed=new Float32Array(4);function As(i,e,t){let n=i[0];if(n<=0||n>0)return i;let s=e*t,r=$u[s];if(r===void 0&&(r=new Float32Array(s),$u[s]=r),e!==0){n.toArray(r,0);for(let a=1,o=0;a!==e;++a)o+=t,i[a].toArray(r,o)}return r}function Vt(i,e){if(i.length!==e.length)return!1;for(let t=0,n=i.length;t<n;t++)if(i[t]!==e[t])return!1;return!0}function Gt(i,e){for(let t=0,n=e.length;t<n;t++)i[t]=e[t]}function jo(i,e){let t=Ku[e];t===void 0&&(t=new Int32Array(e),Ku[e]=t);for(let n=0;n!==e;++n)t[n]=i.allocateTextureUnit();return t}function nx(i,e){let t=this.cache;t[0]!==e&&(i.uniform1f(this.addr,e),t[0]=e)}function ix(i,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y)&&(i.uniform2f(this.addr,e.x,e.y),t[0]=e.x,t[1]=e.y);else{if(Vt(t,e))return;i.uniform2fv(this.addr,e),Gt(t,e)}}function sx(i,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z)&&(i.uniform3f(this.addr,e.x,e.y,e.z),t[0]=e.x,t[1]=e.y,t[2]=e.z);else if(e.r!==void 0)(t[0]!==e.r||t[1]!==e.g||t[2]!==e.b)&&(i.uniform3f(this.addr,e.r,e.g,e.b),t[0]=e.r,t[1]=e.g,t[2]=e.b);else{if(Vt(t,e))return;i.uniform3fv(this.addr,e),Gt(t,e)}}function rx(i,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z||t[3]!==e.w)&&(i.uniform4f(this.addr,e.x,e.y,e.z,e.w),t[0]=e.x,t[1]=e.y,t[2]=e.z,t[3]=e.w);else{if(Vt(t,e))return;i.uniform4fv(this.addr,e),Gt(t,e)}}function ax(i,e){let t=this.cache,n=e.elements;if(n===void 0){if(Vt(t,e))return;i.uniformMatrix2fv(this.addr,!1,e),Gt(t,e)}else{if(Vt(t,n))return;ed.set(n),i.uniformMatrix2fv(this.addr,!1,ed),Gt(t,n)}}function ox(i,e){let t=this.cache,n=e.elements;if(n===void 0){if(Vt(t,e))return;i.uniformMatrix3fv(this.addr,!1,e),Gt(t,e)}else{if(Vt(t,n))return;ju.set(n),i.uniformMatrix3fv(this.addr,!1,ju),Gt(t,n)}}function lx(i,e){let t=this.cache,n=e.elements;if(n===void 0){if(Vt(t,e))return;i.uniformMatrix4fv(this.addr,!1,e),Gt(t,e)}else{if(Vt(t,n))return;Qu.set(n),i.uniformMatrix4fv(this.addr,!1,Qu),Gt(t,n)}}function cx(i,e){let t=this.cache;t[0]!==e&&(i.uniform1i(this.addr,e),t[0]=e)}function hx(i,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y)&&(i.uniform2i(this.addr,e.x,e.y),t[0]=e.x,t[1]=e.y);else{if(Vt(t,e))return;i.uniform2iv(this.addr,e),Gt(t,e)}}function ux(i,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z)&&(i.uniform3i(this.addr,e.x,e.y,e.z),t[0]=e.x,t[1]=e.y,t[2]=e.z);else{if(Vt(t,e))return;i.uniform3iv(this.addr,e),Gt(t,e)}}function dx(i,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z||t[3]!==e.w)&&(i.uniform4i(this.addr,e.x,e.y,e.z,e.w),t[0]=e.x,t[1]=e.y,t[2]=e.z,t[3]=e.w);else{if(Vt(t,e))return;i.uniform4iv(this.addr,e),Gt(t,e)}}function fx(i,e){let t=this.cache;t[0]!==e&&(i.uniform1ui(this.addr,e),t[0]=e)}function px(i,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y)&&(i.uniform2ui(this.addr,e.x,e.y),t[0]=e.x,t[1]=e.y);else{if(Vt(t,e))return;i.uniform2uiv(this.addr,e),Gt(t,e)}}function mx(i,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z)&&(i.uniform3ui(this.addr,e.x,e.y,e.z),t[0]=e.x,t[1]=e.y,t[2]=e.z);else{if(Vt(t,e))return;i.uniform3uiv(this.addr,e),Gt(t,e)}}function gx(i,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z||t[3]!==e.w)&&(i.uniform4ui(this.addr,e.x,e.y,e.z,e.w),t[0]=e.x,t[1]=e.y,t[2]=e.z,t[3]=e.w);else{if(Vt(t,e))return;i.uniform4uiv(this.addr,e),Gt(t,e)}}function el(i){return i.version===0&&(i.compareFunction=bc,i.needsUpdate=!0),i}function xx(i,e,t){let n=this.cache,s=t.allocateTextureUnit();n[0]!==s&&(i.uniform1i(this.addr,s),n[0]=s);let r;this.type===i.SAMPLER_2D_SHADOW?r=el(vd):r=xd,t.setTexture2D(e||r,s)}function vx(i,e,t){let n=this.cache,s=t.allocateTextureUnit();n[0]!==s&&(i.uniform1i(this.addr,s),n[0]=s),t.setTexture3D(e||Md,s)}function _x(i,e,t){let n=this.cache,s=t.allocateTextureUnit();n[0]!==s&&(i.uniform1i(this.addr,s),n[0]=s);let r;this.type===i.SAMPLER_CUBE_SHADOW?r=el(_d):r=bd,t.setTextureCube(e||r,s)}function yx(i,e,t){let n=this.cache,s=t.allocateTextureUnit();n[0]!==s&&(i.uniform1i(this.addr,s),n[0]=s),t.setTexture2DArray(e||yd,s)}function Mx(i){switch(i){case 5126:return nx;case 35664:return ix;case 35665:return sx;case 35666:return rx;case 35674:return ax;case 35675:return ox;case 35676:return lx;case 5124:case 35670:return cx;case 35667:case 35671:return hx;case 35668:case 35672:return ux;case 35669:case 35673:return dx;case 5125:return fx;case 36294:return px;case 36295:return mx;case 36296:return gx;case 35678:case 36198:case 36298:case 36306:case 35682:return xx;case 35679:case 36299:case 36307:return vx;case 35680:case 36300:case 36308:case 36293:return _x;case 36289:case 36303:case 36311:case 36292:return yx}}function bx(i,e){i.uniform1fv(this.addr,e)}function Sx(i,e){let t=As(e,this.size,2);i.uniform2fv(this.addr,t)}function wx(i,e){let t=As(e,this.size,3);i.uniform3fv(this.addr,t)}function Ex(i,e){let t=As(e,this.size,4);i.uniform4fv(this.addr,t)}function Ax(i,e){let t=As(e,this.size,4);i.uniformMatrix2fv(this.addr,!1,t)}function Tx(i,e){let t=As(e,this.size,9);i.uniformMatrix3fv(this.addr,!1,t)}function Cx(i,e){let t=As(e,this.size,16);i.uniformMatrix4fv(this.addr,!1,t)}function Rx(i,e){i.uniform1iv(this.addr,e)}function Px(i,e){i.uniform2iv(this.addr,e)}function Ix(i,e){i.uniform3iv(this.addr,e)}function Nx(i,e){i.uniform4iv(this.addr,e)}function Lx(i,e){i.uniform1uiv(this.addr,e)}function kx(i,e){i.uniform2uiv(this.addr,e)}function Dx(i,e){i.uniform3uiv(this.addr,e)}function Ux(i,e){i.uniform4uiv(this.addr,e)}function Fx(i,e,t){let n=this.cache,s=e.length,r=jo(t,s);Vt(n,r)||(i.uniform1iv(this.addr,r),Gt(n,r));let a;this.type===i.SAMPLER_2D_SHADOW?a=el(vd):a=xd;for(let o=0;o!==s;++o)t.setTexture2D(e[o]||a,r[o])}function Ox(i,e,t){let n=this.cache,s=e.length,r=jo(t,s);Vt(n,r)||(i.uniform1iv(this.addr,r),Gt(n,r));for(let a=0;a!==s;++a)t.setTexture3D(e[a]||Md,r[a])}function Bx(i,e,t){let n=this.cache,s=e.length,r=jo(t,s);Vt(n,r)||(i.uniform1iv(this.addr,r),Gt(n,r));let a;this.type===i.SAMPLER_CUBE_SHADOW?a=el(_d):a=bd;for(let o=0;o!==s;++o)t.setTextureCube(e[o]||a,r[o])}function zx(i,e,t){let n=this.cache,s=e.length,r=jo(t,s);Vt(n,r)||(i.uniform1iv(this.addr,r),Gt(n,r));for(let a=0;a!==s;++a)t.setTexture2DArray(e[a]||yd,r[a])}function Vx(i){switch(i){case 5126:return bx;case 35664:return Sx;case 35665:return wx;case 35666:return Ex;case 35674:return Ax;case 35675:return Tx;case 35676:return Cx;case 5124:case 35670:return Rx;case 35667:case 35671:return Px;case 35668:case 35672:return Ix;case 35669:case 35673:return Nx;case 5125:return Lx;case 36294:return kx;case 36295:return Dx;case 36296:return Ux;case 35678:case 36198:case 36298:case 36306:case 35682:return Fx;case 35679:case 36299:case 36307:return Ox;case 35680:case 36300:case 36308:case 36293:return Bx;case 36289:case 36303:case 36311:case 36292:return zx}}var kc=class{constructor(e,t,n){this.id=e,this.addr=n,this.cache=[],this.type=t.type,this.setValue=Mx(t.type)}},Dc=class{constructor(e,t,n){this.id=e,this.addr=n,this.cache=[],this.type=t.type,this.size=t.size,this.setValue=Vx(t.type)}},Uc=class{constructor(e){this.id=e,this.seq=[],this.map={}}setValue(e,t,n){let s=this.seq;for(let r=0,a=s.length;r!==a;++r){let o=s[r];o.setValue(e,t[o.id],n)}}},Nc=/(\w+)(\])?(\[|\.)?/g;function td(i,e){i.seq.push(e),i.map[e.id]=e}function Gx(i,e,t){let n=i.name,s=n.length;for(Nc.lastIndex=0;;){let r=Nc.exec(n),a=Nc.lastIndex,o=r[1],l=r[2]==="]",c=r[3];if(l&&(o=o|0),c===void 0||c==="["&&a+2===s){td(t,c===void 0?new kc(o,i,e):new Dc(o,i,e));break}else{let f=t.map[o];f===void 0&&(f=new Uc(o),td(t,f)),t=f}}}var Es=class{constructor(e,t){this.seq=[],this.map={};let n=e.getProgramParameter(t,e.ACTIVE_UNIFORMS);for(let a=0;a<n;++a){let o=e.getActiveUniform(t,a),l=e.getUniformLocation(t,o.name);Gx(o,l,this)}let s=[],r=[];for(let a of this.seq)a.type===e.SAMPLER_2D_SHADOW||a.type===e.SAMPLER_CUBE_SHADOW||a.type===e.SAMPLER_2D_ARRAY_SHADOW?s.push(a):r.push(a);s.length>0&&(this.seq=s.concat(r))}setValue(e,t,n,s){let r=this.map[t];r!==void 0&&r.setValue(e,n,s)}setOptional(e,t,n){let s=t[n];s!==void 0&&this.setValue(e,n,s)}static upload(e,t,n,s){for(let r=0,a=t.length;r!==a;++r){let o=t[r],l=n[o.id];l.needsUpdate!==!1&&o.setValue(e,l.value,s)}}static seqWithValue(e,t){let n=[];for(let s=0,r=e.length;s!==r;++s){let a=e[s];a.id in t&&n.push(a)}return n}};function nd(i,e,t){let n=i.createShader(e);return i.shaderSource(n,t),i.compileShader(n),n}var Hx=37297,Wx=0;function Xx(i,e){let t=i.split(`
`),n=[],s=Math.max(e-6,0),r=Math.min(e+6,t.length);for(let a=s;a<r;a++){let o=a+1;n.push(`${o===e?">":" "} ${o}: ${t[a]}`)}return n.join(`
`)}var id=new it;function qx(i){gt._getMatrix(id,gt.workingColorSpace,i);let e=`mat3( ${id.elements.map(t=>t.toFixed(4))} )`;switch(gt.getTransfer(i)){case Ws:return[e,"LinearTransferOETF"];case bt:return[e,"sRGBTransferOETF"];default:return Je("WebGLProgram: Unsupported color space: ",i),[e,"LinearTransferOETF"]}}function sd(i,e,t){let n=i.getShaderParameter(e,i.COMPILE_STATUS),r=(i.getShaderInfoLog(e)||"").trim();if(n&&r==="")return"";let a=/ERROR: 0:(\d+)/.exec(r);if(a){let o=parseInt(a[1]);return t.toUpperCase()+`

`+r+`

`+Xx(i.getShaderSource(e),o)}else return r}function Yx(i,e){let t=qx(e);return[`vec4 ${i}( vec4 value ) {`,`	return ${t[1]}( vec4( ${t[0]} * value.rgb, value.a ) );`,"}"].join(`
`)}var Zx={[ac]:"Linear",[oc]:"Reinhard",[lc]:"Cineon",[yr]:"ACESFilmic",[hc]:"AgX",[uc]:"Neutral",[cc]:"Custom"};function Jx(i,e){let t=Zx[e];return t===void 0?(Je("WebGLProgram: Unsupported toneMapping:",e),"vec3 "+i+"( vec3 color ) { return LinearToneMapping( color ); }"):"vec3 "+i+"( vec3 color ) { return "+t+"ToneMapping( color ); }"}var $o=new O;function $x(){gt.getLuminanceCoefficients($o);let i=$o.x.toFixed(4),e=$o.y.toFixed(4),t=$o.z.toFixed(4);return["float luminance( const in vec3 rgb ) {",`	const vec3 weights = vec3( ${i}, ${e}, ${t} );`,"	return dot( weights, rgb );","}"].join(`
`)}function Kx(i){return[i.extensionClipCullDistance?"#extension GL_ANGLE_clip_cull_distance : require":"",i.extensionMultiDraw?"#extension GL_ANGLE_multi_draw : require":""].filter(Rr).join(`
`)}function Qx(i){let e=[];for(let t in i){let n=i[t];n!==!1&&e.push("#define "+t+" "+n)}return e.join(`
`)}function jx(i,e){let t={},n=i.getProgramParameter(e,i.ACTIVE_ATTRIBUTES);for(let s=0;s<n;s++){let r=i.getActiveAttrib(e,s),a=r.name,o=1;r.type===i.FLOAT_MAT2&&(o=2),r.type===i.FLOAT_MAT3&&(o=3),r.type===i.FLOAT_MAT4&&(o=4),t[a]={type:r.type,location:i.getAttribLocation(e,a),locationSize:o}}return t}function Rr(i){return i!==""}function rd(i,e){let t=e.numSpotLightShadows+e.numSpotLightMaps-e.numSpotLightShadowsWithMaps;return i.replace(/NUM_SUN_LIGHTS/g,e.numSunLights).replace(/NUM_DIR_LIGHTS/g,e.numDirLights).replace(/NUM_SPOT_LIGHTS/g,e.numSpotLights).replace(/NUM_SPOT_LIGHT_MAPS/g,e.numSpotLightMaps).replace(/NUM_SPOT_LIGHT_COORDS/g,t).replace(/NUM_RECT_AREA_LIGHTS/g,e.numRectAreaLights).replace(/NUM_POINT_LIGHTS/g,e.numPointLights).replace(/NUM_HEMI_LIGHTS/g,e.numHemiLights).replace(/NUM_SUN_LIGHT_SHADOWS/g,e.numSunLightShadows).replace(/NUM_DIR_LIGHT_SHADOWS/g,e.numDirLightShadows).replace(/NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS/g,e.numSpotLightShadowsWithMaps).replace(/NUM_SPOT_LIGHT_SHADOWS/g,e.numSpotLightShadows).replace(/NUM_POINT_LIGHT_SHADOWS/g,e.numPointLightShadows).replace(/NUM_LIGHT_PROBE_GRIDS/g,e.numLightProbeGrids)}function ad(i,e){return i.replace(/NUM_CLIPPING_PLANES/g,e.numClippingPlanes).replace(/UNION_CLIPPING_PLANES/g,e.numClippingPlanes-e.numClipIntersection)}var ev=/^[ \t]*#include +<([\w\d./]+)>/gm;function Fc(i){return i.replace(ev,tv)}function tv(i,e){let t=ht[e];if(t===void 0)throw new Error("THREE.WebGLProgram: Can not resolve #include <"+e+">");return Fc(t)}var nv=/#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g;function od(i){return i.replace(nv,iv)}function iv(i,e,t,n){let s="";for(let r=parseInt(e);r<parseInt(t);r++)s+=n.replace(/\[\s*i\s*\]/g,"[ "+r+" ]").replace(/UNROLLED_LOOP_INDEX/g,r);return s}function ld(i){let e=`precision ${i.precision} float;
	precision ${i.precision} int;
	precision ${i.precision} sampler2D;
	precision ${i.precision} samplerCube;
	precision ${i.precision} sampler3D;
	precision ${i.precision} sampler2DArray;
	precision ${i.precision} sampler2DShadow;
	precision ${i.precision} samplerCubeShadow;
	precision ${i.precision} sampler2DArrayShadow;
	precision ${i.precision} isampler2D;
	precision ${i.precision} isampler3D;
	precision ${i.precision} isamplerCube;
	precision ${i.precision} isampler2DArray;
	precision ${i.precision} usampler2D;
	precision ${i.precision} usampler3D;
	precision ${i.precision} usamplerCube;
	precision ${i.precision} usampler2DArray;
	`;return i.precision==="highp"?e+=`
#define HIGH_PRECISION`:i.precision==="mediump"?e+=`
#define MEDIUM_PRECISION`:i.precision==="lowp"&&(e+=`
#define LOW_PRECISION`),e}var sv={[Li]:"SHADOWMAP_TYPE_PCF",[ys]:"SHADOWMAP_TYPE_VSM"};function rv(i){return sv[i.shadowMapType]||"SHADOWMAP_TYPE_BASIC"}var av={[bs]:"ENVMAP_MODE_REFRACTION"};function ov(i){return i.envMap===!1?"ENVMAP_MODE_REFLECTION":av[i.envMapMode]||"ENVMAP_MODE_REFLECTION"}var lv={[rc]:"ENVMAP_BLENDING_MULTIPLY",[Mu]:"ENVMAP_BLENDING_MIX",[bu]:"ENVMAP_BLENDING_ADD"};function cv(i){return i.envMap===!1?"ENVMAP_BLENDING_NONE":lv[i.combine]||"ENVMAP_BLENDING_NONE"}function hv(i,e,t,n){let s=i.getContext(),r=t.defines,a=t.vertexShader,o=t.fragmentShader,l=rv(t),c=t.envMapPMREM===!0?"ENVMAP_TYPE_PMREM":"ENVMAP_TYPE_CUBE",h=ov(t),f=cv(t),d=Kx(t),u=Qx(r),p=s.createProgram(),_,m,g=t.glslVersion?"#version "+t.glslVersion+`
`:"";t.isRawShaderMaterial?(_=["#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,u].filter(Rr).join(`
`),_.length>0&&(_+=`
`),m=["#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,u].filter(Rr).join(`
`),m.length>0&&(m+=`
`)):(_=[ld(t),"#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,u,t.extensionClipCullDistance?"#define USE_CLIP_DISTANCE":"",t.batching?"#define USE_BATCHING":"",t.batchingColor?"#define USE_BATCHING_COLOR":"",t.instancing?"#define USE_INSTANCING":"",t.instancingColor?"#define USE_INSTANCING_COLOR":"",t.instancingMorph?"#define USE_INSTANCING_MORPH":"",t.useFog&&t.fog?"#define USE_FOG":"",t.useFog&&t.fogExp2?"#define FOG_EXP2":"",t.map?"#define USE_MAP":"",t.envMap?"#define USE_ENVMAP":"",t.envMap?"#define "+h:"",t.lightMap?"#define USE_LIGHTMAP":"",t.aoMap?"#define USE_AOMAP":"",t.bumpMap?"#define USE_BUMPMAP":"",t.normalMap?"#define USE_NORMALMAP":"",t.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",t.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",t.displacementMap?"#define USE_DISPLACEMENTMAP":"",t.emissiveMap?"#define USE_EMISSIVEMAP":"",t.anisotropy?"#define USE_ANISOTROPY":"",t.anisotropyMap?"#define USE_ANISOTROPYMAP":"",t.clearcoatMap?"#define USE_CLEARCOATMAP":"",t.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",t.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",t.diffuseRoughnessMap?"#define USE_DIFFUSE_ROUGHNESSMAP":"",t.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",t.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",t.specularMap?"#define USE_SPECULARMAP":"",t.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",t.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",t.roughnessMap?"#define USE_ROUGHNESSMAP":"",t.metalnessMap?"#define USE_METALNESSMAP":"",t.alphaMap?"#define USE_ALPHAMAP":"",t.alphaHash?"#define USE_ALPHAHASH":"",t.transmission?"#define USE_TRANSMISSION":"",t.transmissionMap?"#define USE_TRANSMISSIONMAP":"",t.thicknessMap?"#define USE_THICKNESSMAP":"",t.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",t.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",t.mapUv?"#define MAP_UV "+t.mapUv:"",t.alphaMapUv?"#define ALPHAMAP_UV "+t.alphaMapUv:"",t.lightMapUv?"#define LIGHTMAP_UV "+t.lightMapUv:"",t.aoMapUv?"#define AOMAP_UV "+t.aoMapUv:"",t.emissiveMapUv?"#define EMISSIVEMAP_UV "+t.emissiveMapUv:"",t.bumpMapUv?"#define BUMPMAP_UV "+t.bumpMapUv:"",t.normalMapUv?"#define NORMALMAP_UV "+t.normalMapUv:"",t.displacementMapUv?"#define DISPLACEMENTMAP_UV "+t.displacementMapUv:"",t.metalnessMapUv?"#define METALNESSMAP_UV "+t.metalnessMapUv:"",t.roughnessMapUv?"#define ROUGHNESSMAP_UV "+t.roughnessMapUv:"",t.anisotropyMapUv?"#define ANISOTROPYMAP_UV "+t.anisotropyMapUv:"",t.clearcoatMapUv?"#define CLEARCOATMAP_UV "+t.clearcoatMapUv:"",t.clearcoatNormalMapUv?"#define CLEARCOAT_NORMALMAP_UV "+t.clearcoatNormalMapUv:"",t.clearcoatRoughnessMapUv?"#define CLEARCOAT_ROUGHNESSMAP_UV "+t.clearcoatRoughnessMapUv:"",t.diffuseRoughnessMapUv?"#define DIFFUSE_ROUGHNESSMAP_UV "+t.diffuseRoughnessMapUv:"",t.iridescenceMapUv?"#define IRIDESCENCEMAP_UV "+t.iridescenceMapUv:"",t.iridescenceThicknessMapUv?"#define IRIDESCENCE_THICKNESSMAP_UV "+t.iridescenceThicknessMapUv:"",t.sheenColorMapUv?"#define SHEEN_COLORMAP_UV "+t.sheenColorMapUv:"",t.sheenRoughnessMapUv?"#define SHEEN_ROUGHNESSMAP_UV "+t.sheenRoughnessMapUv:"",t.specularMapUv?"#define SPECULARMAP_UV "+t.specularMapUv:"",t.specularColorMapUv?"#define SPECULAR_COLORMAP_UV "+t.specularColorMapUv:"",t.specularIntensityMapUv?"#define SPECULAR_INTENSITYMAP_UV "+t.specularIntensityMapUv:"",t.transmissionMapUv?"#define TRANSMISSIONMAP_UV "+t.transmissionMapUv:"",t.thicknessMapUv?"#define THICKNESSMAP_UV "+t.thicknessMapUv:"",t.vertexTangents&&t.flatShading===!1?"#define USE_TANGENT":"",t.vertexNormals?"#define HAS_NORMAL":"",t.vertexColors?"#define USE_COLOR":"",t.vertexAlphas?"#define USE_COLOR_ALPHA":"",t.vertexUv1s?"#define USE_UV1":"",t.vertexUv2s?"#define USE_UV2":"",t.vertexUv3s?"#define USE_UV3":"",t.pointsUvs?"#define USE_POINTS_UV":"",t.flatShading?"#define FLAT_SHADED":"",t.skinning?"#define USE_SKINNING":"",t.morphTargets?"#define USE_MORPHTARGETS":"",t.morphNormals&&t.flatShading===!1?"#define USE_MORPHNORMALS":"",t.morphColors?"#define USE_MORPHCOLORS":"",t.morphTargetsCount>0?"#define MORPHTARGETS_TEXTURE_STRIDE "+t.morphTextureStride:"",t.morphTargetsCount>0?"#define MORPHTARGETS_COUNT "+t.morphTargetsCount:"",t.doubleSided?"#define DOUBLE_SIDED":"",t.flipSided?"#define FLIP_SIDED":"",t.shadowMapEnabled?"#define USE_SHADOWMAP":"",t.shadowMapEnabled?"#define "+l:"",t.sizeAttenuation?"#define USE_SIZEATTENUATION":"",t.numLightProbes>0?"#define USE_LIGHT_PROBES":"",t.logarithmicDepthBuffer?"#define USE_LOGARITHMIC_DEPTH_BUFFER":"",t.reversedDepthBuffer?"#define USE_REVERSED_DEPTH_BUFFER":"","uniform mat4 modelMatrix;","uniform mat4 modelViewMatrix;","uniform mat4 projectionMatrix;","uniform mat4 viewMatrix;","uniform mat3 normalMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;","#ifdef USE_INSTANCING","	attribute mat4 instanceMatrix;","#endif","#ifdef USE_INSTANCING_COLOR","	attribute vec3 instanceColor;","#endif","#ifdef USE_INSTANCING_MORPH","	uniform sampler2D morphTexture;","#endif","attribute vec3 position;","attribute vec3 normal;","attribute vec2 uv;","#ifdef USE_UV1","	attribute vec2 uv1;","#endif","#ifdef USE_UV2","	attribute vec2 uv2;","#endif","#ifdef USE_UV3","	attribute vec2 uv3;","#endif","#ifdef USE_TANGENT","	attribute vec4 tangent;","#endif","#if defined( USE_COLOR_ALPHA )","	attribute vec4 color;","#elif defined( USE_COLOR )","	attribute vec3 color;","#endif","#ifdef USE_SKINNING","	attribute vec4 skinIndex;","	attribute vec4 skinWeight;","#endif",`
`].filter(Rr).join(`
`),m=[ld(t),"#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,u,t.useFog&&t.fog?"#define USE_FOG":"",t.useFog&&t.fogExp2?"#define FOG_EXP2":"",t.alphaToCoverage?"#define ALPHA_TO_COVERAGE":"",t.map?"#define USE_MAP":"",t.matcap?"#define USE_MATCAP":"",t.envMap?"#define USE_ENVMAP":"",t.envMap?"#define "+c:"",t.envMap?"#define "+h:"",t.envMap?"#define "+f:"",t.envMapPMREM?"#define ENVMAP_MAX_LOD "+t.envMapMaxLod+".0":"",t.envMapPMREM?"#define ENVMAP_SIZE "+t.envMapSize+".0":"",t.lightMap?"#define USE_LIGHTMAP":"",t.aoMap?"#define USE_AOMAP":"",t.bumpMap?"#define USE_BUMPMAP":"",t.normalMap?"#define USE_NORMALMAP":"",t.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",t.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",t.packedNormalMap?"#define USE_PACKED_NORMALMAP":"",t.emissiveMap?"#define USE_EMISSIVEMAP":"",t.anisotropy?"#define USE_ANISOTROPY":"",t.anisotropyMap?"#define USE_ANISOTROPYMAP":"",t.clearcoat?"#define USE_CLEARCOAT":"",t.clearcoatMap?"#define USE_CLEARCOATMAP":"",t.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",t.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",t.diffuseRoughness?"#define USE_DIFFUSE_ROUGHNESS":"",t.diffuseRoughnessMap?"#define USE_DIFFUSE_ROUGHNESSMAP":"",t.dispersion?"#define USE_DISPERSION":"",t.retroreflection?"#define USE_RETROREFLECTION":"",t.iridescence?"#define USE_IRIDESCENCE":"",t.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",t.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",t.specularMap?"#define USE_SPECULARMAP":"",t.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",t.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",t.roughnessMap?"#define USE_ROUGHNESSMAP":"",t.metalnessMap?"#define USE_METALNESSMAP":"",t.alphaMap?"#define USE_ALPHAMAP":"",t.alphaTest?"#define USE_ALPHATEST":"",t.alphaHash?"#define USE_ALPHAHASH":"",t.sheen?"#define USE_SHEEN":"",t.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",t.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",t.transmission?"#define USE_TRANSMISSION":"",t.transmissionMap?"#define USE_TRANSMISSIONMAP":"",t.thicknessMap?"#define USE_THICKNESSMAP":"",t.vertexTangents&&t.flatShading===!1?"#define USE_TANGENT":"",t.vertexColors||t.instancingColor?"#define USE_COLOR":"",t.vertexAlphas||t.batchingColor?"#define USE_COLOR_ALPHA":"",t.vertexUv1s?"#define USE_UV1":"",t.vertexUv2s?"#define USE_UV2":"",t.vertexUv3s?"#define USE_UV3":"",t.pointsUvs?"#define USE_POINTS_UV":"",t.gradientMap?"#define USE_GRADIENTMAP":"",t.flatShading?"#define FLAT_SHADED":"",t.doubleSided?"#define DOUBLE_SIDED":"",t.flipSided?"#define FLIP_SIDED":"",t.shadowMapEnabled?"#define USE_SHADOWMAP":"",t.shadowMapEnabled?"#define "+l:"",t.premultipliedAlpha?"#define PREMULTIPLIED_ALPHA":"",t.numLightProbes>0?"#define USE_LIGHT_PROBES":"",t.decodeVideoTexture?"#define DECODE_VIDEO_TEXTURE":"",t.decodeVideoTextureEmissive?"#define DECODE_VIDEO_TEXTURE_EMISSIVE":"",t.logarithmicDepthBuffer?"#define USE_LOGARITHMIC_DEPTH_BUFFER":"",t.reversedDepthBuffer?"#define USE_REVERSED_DEPTH_BUFFER":"","uniform mat4 viewMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;",t.toneMapping!==Vn?"#define TONE_MAPPING":"",t.toneMapping!==Vn?ht.tonemapping_pars_fragment:"",t.toneMapping!==Vn?Jx("toneMapping",t.toneMapping):"",t.dithering?"#define DITHERING":"",t.opaque?"#define OPAQUE":"",ht.colorspace_pars_fragment,Yx("linearToOutputTexel",t.outputColorSpace),$x(),t.useDepthPacking?"#define DEPTH_PACKING "+t.depthPacking:"",`
`].filter(Rr).join(`
`)),a=Fc(a),a=rd(a,t),a=ad(a,t),o=Fc(o),o=rd(o,t),o=ad(o,t),a=od(a),o=od(o),t.isRawShaderMaterial!==!0&&(g=`#version 300 es
`,_=[d,"#define attribute in","#define varying out","#define texture2D texture"].join(`
`)+`
`+_,m=["#define varying in",t.glslVersion===wc?"":"layout(location = 0) out highp vec4 pc_fragColor;",t.glslVersion===wc?"":"#define gl_FragColor pc_fragColor","#define gl_FragDepthEXT gl_FragDepth","#define texture2D texture","#define textureCube texture","#define texture2DProj textureProj","#define texture2DLodEXT textureLod","#define texture2DProjLodEXT textureProjLod","#define textureCubeLodEXT textureLod","#define texture2DGradEXT textureGrad","#define texture2DProjGradEXT textureProjGrad","#define textureCubeGradEXT textureGrad"].join(`
`)+`
`+m);let b=g+_+a,w=g+m+o,S=nd(s,s.VERTEX_SHADER,b),E=nd(s,s.FRAGMENT_SHADER,w);s.attachShader(p,S),s.attachShader(p,E),t.index0AttributeName!==void 0?s.bindAttribLocation(p,0,t.index0AttributeName):t.hasPositionAttribute===!0&&s.bindAttribLocation(p,0,"position"),s.linkProgram(p);function T(C){if(i.debug.checkShaderErrors){let R=s.getProgramInfoLog(p)||"",D=s.getShaderInfoLog(S)||"",H=s.getShaderInfoLog(E)||"",P=R.trim(),F=D.trim(),q=H.trim(),G=!0,ue=!0;if(s.getProgramParameter(p,s.LINK_STATUS)===!1)if(G=!1,typeof i.debug.onShaderError=="function")i.debug.onShaderError(s,p,S,E);else{let z=sd(s,S,"vertex"),ee=sd(s,E,"fragment");je("WebGLProgram: Shader Error "+s.getError()+" - VALIDATE_STATUS "+s.getProgramParameter(p,s.VALIDATE_STATUS)+`

Material Name: `+C.name+`
Material Type: `+C.type+`

Program Info Log: `+P+`
`+z+`
`+ee)}else P!==""?Je("WebGLProgram: Program Info Log:",P):(F===""||q==="")&&(ue=!1);ue&&(C.diagnostics={runnable:G,programLog:P,vertexShader:{log:F,prefix:_},fragmentShader:{log:q,prefix:m}})}s.deleteShader(S),s.deleteShader(E),x=new Es(s,p),v=jx(s,p)}let x;this.getUniforms=function(){return x===void 0&&T(this),x};let v;this.getAttributes=function(){return v===void 0&&T(this),v};let N=t.rendererExtensionParallelShaderCompile===!1;return this.isReady=function(){return N===!1&&(N=s.getProgramParameter(p,Hx)),N},this.destroy=function(){n.releaseStatesOfProgram(this),s.deleteProgram(p),this.program=void 0},this.type=t.shaderType,this.name=t.shaderName,this.id=Wx++,this.cacheKey=e,this.usedTimes=1,this.program=p,this.vertexShader=S,this.fragmentShader=E,this}var uv=0,Oc=class{constructor(){this.shaderCache=new Map,this.materialCache=new Map}update(e,t,n){let s=this._getShaderCacheForMaterial(e);return s.has(t)===!1&&(s.add(t),t.usedTimes++),s.has(n)===!1&&(s.add(n),n.usedTimes++),this}remove(e){let t=this.materialCache.get(e);for(let n of t)n.usedTimes--,n.usedTimes===0&&this.shaderCache.delete(n.code);return this.materialCache.delete(e),this}getVertexShaderStage(e){return this._getShaderStage(e.vertexShader)}getFragmentShaderStage(e){return this._getShaderStage(e.fragmentShader)}dispose(){this.shaderCache.clear(),this.materialCache.clear()}_getShaderCacheForMaterial(e){let t=this.materialCache,n=t.get(e);return n===void 0&&(n=new Set,t.set(e,n)),n}_getShaderStage(e){let t=this.shaderCache,n=t.get(e);return n===void 0&&(n=new Bc(e),t.set(e,n)),n}},Bc=class{constructor(e){this.id=uv++,this.code=e,this.usedTimes=0}};function dv(i){return i===vi||i===Ar||i===Tr}function fv(i,e,t,n,s,r){let a=new Ys,o=new Oc,l=new Set,c=[],h=new Map,f=n.logarithmicDepthBuffer,d={MeshDepthMaterial:"depth",MeshDistanceMaterial:"distance",MeshNormalMaterial:"normal",MeshBasicMaterial:"basic",MeshLambertMaterial:"lambert",MeshPhongMaterial:"phong",MeshToonMaterial:"toon",MeshStandardMaterial:"physical",MeshPhysicalMaterial:"physical",MeshMatcapMaterial:"matcap",LineBasicMaterial:"basic",LineDashedMaterial:"dashed",PointsMaterial:"points",ShadowMaterial:"shadow",SpriteMaterial:"sprite"};function u(x){return l.add(x),x===0?"uv":`uv${x}`}function p(x,v,N,C,R,D){let H=C.fog,P=R.geometry,F=x.isMeshStandardMaterial||x.isMeshLambertMaterial||x.isMeshPhongMaterial?C.environment:null,q=x.isMeshStandardMaterial||x.isMeshLambertMaterial&&!x.envMap||x.isMeshPhongMaterial&&!x.envMap,G=e.get(x.envMap||F,q),ue=d[x.type],z=n.precision;x.precision!==null&&(z=n.getMaxPrecision(x.precision),z!==x.precision&&Je("WebGLProgram.getParameters:",x.precision,"not supported, using",z,"instead."));let ee=P.morphAttributes.position||P.morphAttributes.normal||P.morphAttributes.color,$=ee!==void 0?ee.length:0,Y=0;P.morphAttributes.position!==void 0&&(Y=1),P.morphAttributes.normal!==void 0&&(Y=2),P.morphAttributes.color!==void 0&&(Y=3);let oe,V,de,Q;if(ue){let ke=Hn[ue];oe=ke.vertexShader,V=ke.fragmentShader}else{oe=x.vertexShader,V=x.fragmentShader;let ke=o.getVertexShaderStage(x),wt=o.getFragmentShaderStage(x);o.update(x,ke,wt),de=ke.id,Q=wt.id}let te=i.getRenderTarget(),ie=i.state.buffers.depth.getReversed(),_e=R.isInstancedMesh===!0,Ve=R.isBatchedMesh===!0,ze=!!x.map,Ne=!!x.matcap,Ke=!!G,se=Ke&&G.isPMREMTexture===!0,ge=!!x.aoMap,fe=!!x.lightMap,Le=!!x.bumpMap&&x.wireframe===!1,xe=!!x.normalMap,Qe=!!x.displacementMap,Be=!!x.emissiveMap,et=!!x.metalnessMap,tt=!!x.roughnessMap,dt=x.anisotropy>0,k=x.clearcoat>0,It=x.diffuseRoughness>0,ot=x.dispersion>0,St=x.retroreflectivity>0,Se=x.iridescence>0,Et=x.sheen>0,qe=x.transmission>0,$e=dt&&!!x.anisotropyMap,A=k&&!!x.clearcoatMap,y=k&&!!x.clearcoatNormalMap,W=k&&!!x.clearcoatRoughnessMap,me=It&&!!x.diffuseRoughnessMap,ce=Se&&!!x.iridescenceMap,Me=Se&&!!x.iridescenceThicknessMap,Te=Et&&!!x.sheenColorMap,re=Et&&!!x.sheenRoughnessMap,ae=!!x.specularMap,we=!!x.specularColorMap,I=!!x.specularIntensityMap,le=qe&&!!x.transmissionMap,ne=qe&&!!x.thicknessMap,Ee=!!x.gradientMap,ye=!!x.alphaMap,be=x.alphaTest>0,Ye=!!x.alphaHash,ct=!!x.extensions,ve=Vn;x.toneMapped&&(te===null||te.isXRRenderTarget===!0)&&(ve=i.toneMapping);let Ze=se?G.isCompressedCubeTexture?G.image[0].mipmaps:G.mipmaps:null,lt={shaderID:ue,shaderType:x.type,shaderName:x.name,vertexShader:oe,fragmentShader:V,defines:x.defines,customVertexShaderID:de,customFragmentShaderID:Q,isRawShaderMaterial:x.isRawShaderMaterial===!0,glslVersion:x.glslVersion,precision:z,batching:Ve,batchingColor:Ve&&R._colorsTexture!==null,instancing:_e,instancingColor:_e&&R.instanceColor!==null,instancingMorph:_e&&R.morphTexture!==null,outputColorSpace:te===null?i.outputColorSpace:te.isXRRenderTarget===!0?te.texture.colorSpace:gt.workingColorSpace,alphaToCoverage:!!x.alphaToCoverage,map:ze,matcap:Ne,envMap:Ke,envMapMode:Ke&&G.mapping,envMapPMREM:se,envMapMaxLod:se?Ze.length-1:null,envMapSize:se?Ze[0].width:null,aoMap:ge,lightMap:fe,bumpMap:Le,normalMap:xe,displacementMap:Qe,emissiveMap:Be,normalMapObjectSpace:xe&&x.normalMapType===Eu,normalMapTangentSpace:xe&&x.normalMapType===Zo,packedNormalMap:xe&&x.normalMapType===Zo&&dv(x.normalMap.format),metalnessMap:et,roughnessMap:tt,anisotropy:dt,anisotropyMap:$e,clearcoat:k,clearcoatMap:A,clearcoatNormalMap:y,clearcoatRoughnessMap:W,diffuseRoughness:It,diffuseRoughnessMap:me,dispersion:ot,retroreflection:St,iridescence:Se,iridescenceMap:ce,iridescenceThicknessMap:Me,sheen:Et,sheenColorMap:Te,sheenRoughnessMap:re,specularMap:ae,specularColorMap:we,specularIntensityMap:I,transmission:qe,transmissionMap:le,thicknessMap:ne,gradientMap:Ee,opaque:x.transparent===!1&&x.blending===Ms&&x.alphaToCoverage===!1,alphaMap:ye,alphaTest:be,alphaHash:Ye,combine:x.combine,mapUv:ze&&u(x.map.channel),aoMapUv:ge&&u(x.aoMap.channel),lightMapUv:fe&&u(x.lightMap.channel),bumpMapUv:Le&&u(x.bumpMap.channel),normalMapUv:xe&&u(x.normalMap.channel),displacementMapUv:Qe&&u(x.displacementMap.channel),emissiveMapUv:Be&&u(x.emissiveMap.channel),metalnessMapUv:et&&u(x.metalnessMap.channel),roughnessMapUv:tt&&u(x.roughnessMap.channel),anisotropyMapUv:$e&&u(x.anisotropyMap.channel),clearcoatMapUv:A&&u(x.clearcoatMap.channel),clearcoatNormalMapUv:y&&u(x.clearcoatNormalMap.channel),clearcoatRoughnessMapUv:W&&u(x.clearcoatRoughnessMap.channel),diffuseRoughnessMapUv:me&&u(x.diffuseRoughnessMap.channel),iridescenceMapUv:ce&&u(x.iridescenceMap.channel),iridescenceThicknessMapUv:Me&&u(x.iridescenceThicknessMap.channel),sheenColorMapUv:Te&&u(x.sheenColorMap.channel),sheenRoughnessMapUv:re&&u(x.sheenRoughnessMap.channel),specularMapUv:ae&&u(x.specularMap.channel),specularColorMapUv:we&&u(x.specularColorMap.channel),specularIntensityMapUv:I&&u(x.specularIntensityMap.channel),transmissionMapUv:le&&u(x.transmissionMap.channel),thicknessMapUv:ne&&u(x.thicknessMap.channel),alphaMapUv:ye&&u(x.alphaMap.channel),vertexTangents:!!P.attributes.tangent&&(xe||dt),vertexNormals:!!P.attributes.normal,vertexColors:x.vertexColors,vertexAlphas:x.vertexColors===!0&&!!P.attributes.color&&P.attributes.color.itemSize===4,pointsUvs:R.isPoints===!0&&!!P.attributes.uv&&(ze||ye),fog:!!H,useFog:x.fog===!0,fogExp2:!!H&&H.isFogExp2,flatShading:x.wireframe===!1&&(x.flatShading===!0||P.attributes.normal===void 0&&xe===!1&&(x.isMeshLambertMaterial||x.isMeshPhongMaterial||x.isMeshStandardMaterial||x.isMeshPhysicalMaterial)),sizeAttenuation:x.sizeAttenuation===!0,logarithmicDepthBuffer:f,reversedDepthBuffer:ie,skinning:R.isSkinnedMesh===!0,hasPositionAttribute:P.attributes.position!==void 0,morphTargets:P.morphAttributes.position!==void 0,morphNormals:P.morphAttributes.normal!==void 0,morphColors:P.morphAttributes.color!==void 0,morphTargetsCount:$,morphTextureStride:Y,numSunLights:v.sun.length,numDirLights:v.directional.length,numPointLights:v.point.length,numSpotLights:v.spot.length,numSpotLightMaps:v.spotLightMap.length,numRectAreaLights:v.rectArea.length,numHemiLights:v.hemi.length,numSunLightShadows:v.sunShadowMap.length,numDirLightShadows:v.directionalShadowMap.length,numPointLightShadows:v.pointShadowMap.length,numSpotLightShadows:v.spotShadowMap.length,numSpotLightShadowsWithMaps:v.numSpotLightShadowsWithMaps,numLightProbes:v.numLightProbes,numLightProbeGrids:D.filter(ke=>ke.texture!==null).length,numClippingPlanes:r.numPlanes,numClipIntersection:r.numIntersection,dithering:x.dithering,shadowMapEnabled:i.shadowMap.enabled&&N.length>0,shadowMapType:i.shadowMap.type,toneMapping:ve,decodeVideoTexture:ze&&x.map.isVideoTexture===!0&&gt.getTransfer(x.map.colorSpace)===bt,decodeVideoTextureEmissive:Be&&x.emissiveMap.isVideoTexture===!0&&gt.getTransfer(x.emissiveMap.colorSpace)===bt,premultipliedAlpha:x.premultipliedAlpha,doubleSided:x.side===_n,flipSided:x.side===ln,useDepthPacking:x.depthPacking>=0,depthPacking:x.depthPacking||0,index0AttributeName:x.index0AttributeName,extensionClipCullDistance:ct&&x.extensions.clipCullDistance===!0&&t.has("WEBGL_clip_cull_distance"),extensionMultiDraw:(ct&&x.extensions.multiDraw===!0||Ve)&&t.has("WEBGL_multi_draw"),rendererExtensionParallelShaderCompile:t.has("KHR_parallel_shader_compile"),customProgramCacheKey:x.customProgramCacheKey()};return lt.vertexUv1s=l.has(1),lt.vertexUv2s=l.has(2),lt.vertexUv3s=l.has(3),l.clear(),lt}function _(x){let v=[];if(x.shaderID?v.push(x.shaderID):(v.push(x.customVertexShaderID),v.push(x.customFragmentShaderID)),x.defines!==void 0)for(let N in x.defines)v.push(N),v.push(x.defines[N]);return x.isRawShaderMaterial===!1&&(m(v,x),g(v,x),v.push(i.outputColorSpace)),v.push(x.customProgramCacheKey),v.join()}function m(x,v){x.push(v.precision),x.push(v.outputColorSpace),x.push(v.envMapMode),x.push(v.envMapPMREM),x.push(v.envMapMaxLod),x.push(v.envMapSize),x.push(v.mapUv),x.push(v.alphaMapUv),x.push(v.lightMapUv),x.push(v.aoMapUv),x.push(v.bumpMapUv),x.push(v.normalMapUv),x.push(v.displacementMapUv),x.push(v.emissiveMapUv),x.push(v.metalnessMapUv),x.push(v.roughnessMapUv),x.push(v.anisotropyMapUv),x.push(v.clearcoatMapUv),x.push(v.clearcoatNormalMapUv),x.push(v.clearcoatRoughnessMapUv),x.push(v.diffuseRoughnessMapUv),x.push(v.iridescenceMapUv),x.push(v.iridescenceThicknessMapUv),x.push(v.sheenColorMapUv),x.push(v.sheenRoughnessMapUv),x.push(v.specularMapUv),x.push(v.specularColorMapUv),x.push(v.specularIntensityMapUv),x.push(v.transmissionMapUv),x.push(v.thicknessMapUv),x.push(v.combine),x.push(v.fogExp2),x.push(v.sizeAttenuation),x.push(v.morphTargetsCount),x.push(v.numSunLights),x.push(v.numDirLights),x.push(v.numPointLights),x.push(v.numSpotLights),x.push(v.numSpotLightMaps),x.push(v.numHemiLights),x.push(v.numRectAreaLights),x.push(v.numSunLightShadows),x.push(v.numDirLightShadows),x.push(v.numPointLightShadows),x.push(v.numSpotLightShadows),x.push(v.numSpotLightShadowsWithMaps),x.push(v.numLightProbes),x.push(v.numLightProbeGrids),x.push(v.shadowMapType),x.push(v.toneMapping),x.push(v.numClippingPlanes),x.push(v.numClipIntersection),x.push(v.depthPacking)}function g(x,v){a.disableAll(),v.instancing&&a.enable(0),v.instancingColor&&a.enable(1),v.instancingMorph&&a.enable(2),v.matcap&&a.enable(3),v.envMap&&a.enable(4),v.normalMapObjectSpace&&a.enable(5),v.normalMapTangentSpace&&a.enable(6),v.clearcoat&&a.enable(7),v.iridescence&&a.enable(8),v.alphaTest&&a.enable(9),v.vertexColors&&a.enable(10),v.vertexAlphas&&a.enable(11),v.vertexUv1s&&a.enable(12),v.vertexUv2s&&a.enable(13),v.vertexUv3s&&a.enable(14),v.vertexTangents&&a.enable(15),v.anisotropy&&a.enable(16),v.alphaHash&&a.enable(17),v.batching&&a.enable(18),v.dispersion&&a.enable(19),v.retroreflection&&a.enable(24),v.diffuseRoughness&&a.enable(25),v.batchingColor&&a.enable(20),v.gradientMap&&a.enable(21),v.packedNormalMap&&a.enable(22),v.vertexNormals&&a.enable(23),x.push(a.mask),a.disableAll(),v.fog&&a.enable(0),v.useFog&&a.enable(1),v.flatShading&&a.enable(2),v.logarithmicDepthBuffer&&a.enable(3),v.reversedDepthBuffer&&a.enable(4),v.skinning&&a.enable(5),v.morphTargets&&a.enable(6),v.morphNormals&&a.enable(7),v.morphColors&&a.enable(8),v.premultipliedAlpha&&a.enable(9),v.shadowMapEnabled&&a.enable(10),v.doubleSided&&a.enable(11),v.flipSided&&a.enable(12),v.useDepthPacking&&a.enable(13),v.dithering&&a.enable(14),v.transmission&&a.enable(15),v.sheen&&a.enable(16),v.opaque&&a.enable(17),v.pointsUvs&&a.enable(18),v.decodeVideoTexture&&a.enable(19),v.decodeVideoTextureEmissive&&a.enable(20),v.alphaToCoverage&&a.enable(21),v.numLightProbeGrids>0&&a.enable(22),v.hasPositionAttribute&&a.enable(23),x.push(a.mask)}function b(x){let v=d[x.type],N;if(v){let C=Hn[v];N=Hu.clone(C.uniforms)}else N=x.uniforms;return N}function w(x,v){let N=h.get(v);return N!==void 0?++N.usedTimes:(N=new hv(i,v,x,s),c.push(N),h.set(v,N)),N}function S(x){if(--x.usedTimes===0){let v=c.indexOf(x);c[v]=c[c.length-1],c.pop(),h.delete(x.cacheKey),x.destroy()}}function E(x){o.remove(x)}function T(){o.dispose()}return{getParameters:p,getProgramCacheKey:_,getUniforms:b,acquireProgram:w,releaseProgram:S,releaseShaderCache:E,programs:c,dispose:T}}function pv(){let i=new WeakMap;function e(a){return i.has(a)}function t(a){let o=i.get(a);return o===void 0&&(o={},i.set(a,o)),o}function n(a){i.delete(a)}function s(a,o,l){i.get(a)[o]=l}function r(){i=new WeakMap}return{has:e,get:t,remove:n,update:s,dispose:r}}function mv(i,e){return i.groupOrder!==e.groupOrder?i.groupOrder-e.groupOrder:i.renderOrder!==e.renderOrder?i.renderOrder-e.renderOrder:i.material.id!==e.material.id?i.material.id-e.material.id:i.materialVariant!==e.materialVariant?i.materialVariant-e.materialVariant:i.z!==e.z?i.z-e.z:i.id-e.id}function cd(i,e){return i.groupOrder!==e.groupOrder?i.groupOrder-e.groupOrder:i.renderOrder!==e.renderOrder?i.renderOrder-e.renderOrder:i.z!==e.z?e.z-i.z:i.id-e.id}function hd(){let i=[],e=0,t=[],n=[],s=[];function r(){e=0,t.length=0,n.length=0,s.length=0}function a(d){let u=0;return d.isInstancedMesh&&(u+=2),d.isSkinnedMesh&&(u+=1),u}function o(d,u,p,_,m,g){let b=i[e];return b===void 0?(b={id:d.id,object:d,geometry:u,material:p,materialVariant:a(d),groupOrder:_,renderOrder:d.renderOrder,z:m,group:g},i[e]=b):(b.id=d.id,b.object=d,b.geometry=u,b.material=p,b.materialVariant=a(d),b.groupOrder=_,b.renderOrder=d.renderOrder,b.z=m,b.group=g),e++,b}function l(d,u,p,_,m,g,b){b.reversedDepth===!0&&(m=-m);let w=o(d,u,p,_,m,g);p.transmission>0?n.push(w):p.transparent===!0?s.push(w):t.push(w)}function c(d,u,p,_,m,g){let b=o(d,u,p,_,m,g);p.transmission>0?n.unshift(b):p.transparent===!0?s.unshift(b):t.unshift(b)}function h(d,u){t.length>1&&t.sort(d||mv),n.length>1&&n.sort(u||cd),s.length>1&&s.sort(u||cd)}function f(){for(let d=e,u=i.length;d<u;d++){let p=i[d];if(p.id===null)break;p.id=null,p.object=null,p.geometry=null,p.material=null,p.group=null}}return{opaque:t,transmissive:n,transparent:s,init:r,push:l,unshift:c,finish:f,sort:h}}function gv(){let i=new WeakMap;function e(n,s){let r=i.get(n),a;return r===void 0?(a=new hd,i.set(n,[a])):s>=r.length?(a=new hd,r.push(a)):a=r[s],a}function t(){i=new WeakMap}return{get:e,dispose:t}}function xv(){let i={};return{get:function(e){if(i[e.id]!==void 0)return i[e.id];let t;switch(e.type){case"SunLight":case"DirectionalLight":t={direction:new O,color:new st};break;case"SpotLight":t={position:new O,direction:new O,color:new st,distance:0,coneCos:0,penumbraCos:0,decay:0};break;case"PointLight":t={position:new O,color:new st,distance:0,decay:0};break;case"HemisphereLight":t={direction:new O,skyColor:new st,groundColor:new st};break;case"RectAreaLight":t={color:new st,position:new O,halfWidth:new O,halfHeight:new O};break}return i[e.id]=t,t}}}function vv(){let i={};return{get:function(e){if(i[e.id]!==void 0)return i[e.id];let t;switch(e.type){case"SunLight":case"DirectionalLight":t={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new Ie};break;case"SpotLight":t={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new Ie};break;case"PointLight":t={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new Ie,shadowCameraNear:1,shadowCameraFar:1e3};break}return i[e.id]=t,t}}}var _v=0;function yv(i,e){return(e.castShadow?2:0)-(i.castShadow?2:0)+(e.map?1:0)-(i.map?1:0)}function Mv(i){let e=new xv,t=vv(),n={version:0,hash:{sunLength:-1,directionalLength:-1,pointLength:-1,spotLength:-1,rectAreaLength:-1,hemiLength:-1,numSunShadows:-1,numDirectionalShadows:-1,numPointShadows:-1,numSpotShadows:-1,numSpotMaps:-1,numLightProbes:-1},ambient:[0,0,0],probe:[],sun:[],sunShadow:[],sunShadowMap:[],sunShadowMatrix:[],sunShadowCascade:[],directional:[],directionalShadow:[],directionalShadowMap:[],directionalShadowMatrix:[],spot:[],spotLightMap:[],spotShadow:[],spotShadowMap:[],spotLightMatrix:[],rectArea:[],rectAreaLTC1:null,rectAreaLTC2:null,point:[],pointShadow:[],pointShadowMap:[],pointShadowMatrix:[],hemi:[],numSpotLightShadowsWithMaps:0,numLightProbes:0};for(let c=0;c<9;c++)n.probe.push(new O);let s=new O,r=new At,a=new At;function o(c){let h=0,f=0,d=0;for(let D=0;D<9;D++)n.probe[D].set(0,0,0);let u=0,p=0,_=0,m=0,g=0,b=0,w=0,S=0,E=0,T=0,x=0,v=0,N=0,C=0;c.sort(yv);for(let D=0,H=c.length;D<H;D++){let P=c[D],F=P.color,q=P.intensity,G=P.distance,ue=null;if(P.shadow&&P.shadow.map&&(P.shadow.map.texture.format===vi?ue=P.shadow.map.texture:ue=P.shadow.map.depthTexture||P.shadow.map.texture),P.isAmbientLight)h+=F.r*q,f+=F.g*q,d+=F.b*q;else if(P.isLightProbe){for(let z=0;z<9;z++)n.probe[z].addScaledVector(P.sh.coefficients[z],q);C++}else if(P.isSunLight){let z=e.get(P);if(z.color.copy(P.color).multiplyScalar(P.intensity),P.castShadow){let ee=P.shadow,$=t.get(P);$.shadowIntensity=ee.intensity,$.shadowBias=ee.bias,$.shadowNormalBias=ee.normalBias,$.shadowRadius=ee.radius,$.shadowMapSize.copy(ee.mapSize).multiply(ee.getFrameExtents()),n.sunShadow[p]=$,n.sunShadowMap[p]=ue;let Y=ee.getViewportCount();for(let oe=0;oe<Y;oe++)n.sunShadowMatrix[_+oe]=ee.getMatrix(oe),n.sunShadowCascade[_+oe]=ee._cascadeData[oe];_+=Y,p++}n.sun[u]=z,u++}else if(P.isDirectionalLight){let z=e.get(P);if(z.color.copy(P.color).multiplyScalar(P.intensity),P.castShadow){let ee=P.shadow,$=t.get(P);$.shadowIntensity=ee.intensity,$.shadowBias=ee.bias,$.shadowNormalBias=ee.normalBias,$.shadowRadius=ee.radius,$.shadowMapSize=ee.mapSize,n.directionalShadow[m]=$,n.directionalShadowMap[m]=ue,n.directionalShadowMatrix[m]=P.shadow.matrix,E++}n.directional[m]=z,m++}else if(P.isSpotLight){let z=e.get(P);z.position.setFromMatrixPosition(P.matrixWorld),z.color.copy(F).multiplyScalar(q),z.distance=G,z.coneCos=Math.cos(P.angle),z.penumbraCos=Math.cos(P.angle*(1-P.penumbra)),z.decay=P.decay,n.spot[b]=z;let ee=P.shadow;if(P.map&&(n.spotLightMap[v]=P.map,v++,ee.updateMatrices(P),P.castShadow&&N++),n.spotLightMatrix[b]=ee.matrix,P.castShadow){let $=t.get(P);$.shadowIntensity=ee.intensity,$.shadowBias=ee.bias,$.shadowNormalBias=ee.normalBias,$.shadowRadius=ee.radius,$.shadowMapSize=ee.mapSize,n.spotShadow[b]=$,n.spotShadowMap[b]=ue,x++}b++}else if(P.isRectAreaLight){let z=e.get(P);z.color.copy(F).multiplyScalar(q),z.halfWidth.set(P.width*.5,0,0),z.halfHeight.set(0,P.height*.5,0),n.rectArea[w]=z,w++}else if(P.isPointLight){let z=e.get(P);if(z.color.copy(P.color).multiplyScalar(P.intensity),z.distance=P.distance,z.decay=P.decay,P.castShadow){let ee=P.shadow,$=t.get(P);$.shadowIntensity=ee.intensity,$.shadowBias=ee.bias,$.shadowNormalBias=ee.normalBias,$.shadowRadius=ee.radius,$.shadowMapSize=ee.mapSize,$.shadowCameraNear=ee.camera.near,$.shadowCameraFar=ee.camera.far,n.pointShadow[g]=$,n.pointShadowMap[g]=ue,n.pointShadowMatrix[g]=P.shadow.matrix,T++}n.point[g]=z,g++}else if(P.isHemisphereLight){let z=e.get(P);z.skyColor.copy(P.color).multiplyScalar(q),z.groundColor.copy(P.groundColor).multiplyScalar(q),n.hemi[S]=z,S++}}w>0&&(i.has("OES_texture_float_linear")===!0?(n.rectAreaLTC1=De.LTC_FLOAT_1,n.rectAreaLTC2=De.LTC_FLOAT_2):(n.rectAreaLTC1=De.LTC_HALF_1,n.rectAreaLTC2=De.LTC_HALF_2)),n.ambient[0]=h,n.ambient[1]=f,n.ambient[2]=d;let R=n.hash;(R.sunLength!==u||R.directionalLength!==m||R.pointLength!==g||R.spotLength!==b||R.rectAreaLength!==w||R.hemiLength!==S||R.numSunShadows!==p||R.numDirectionalShadows!==E||R.numPointShadows!==T||R.numSpotShadows!==x||R.numSpotMaps!==v||R.numLightProbes!==C)&&(n.sun.length=u,n.directional.length=m,n.spot.length=b,n.rectArea.length=w,n.point.length=g,n.hemi.length=S,n.sunShadow.length=p,n.sunShadowMap.length=p,n.sunShadowMatrix.length=_,n.sunShadowCascade.length=_,n.directionalShadow.length=E,n.directionalShadowMap.length=E,n.directionalShadowMatrix.length=E,n.pointShadow.length=T,n.pointShadowMap.length=T,n.pointShadowMatrix.length=T,n.spotShadow.length=x,n.spotShadowMap.length=x,n.spotLightMatrix.length=x+v-N,n.spotLightMap.length=v,n.numSpotLightShadowsWithMaps=N,n.numLightProbes=C,R.sunLength=u,R.directionalLength=m,R.pointLength=g,R.spotLength=b,R.rectAreaLength=w,R.hemiLength=S,R.numSunShadows=p,R.numDirectionalShadows=E,R.numPointShadows=T,R.numSpotShadows=x,R.numSpotMaps=v,R.numLightProbes=C,n.version=_v++)}function l(c,h){let f=0,d=0,u=0,p=0,_=0,m=0,g=h.matrixWorldInverse;for(let b=0,w=c.length;b<w;b++){let S=c[b];if(S.isSunLight){let E=n.sun[f];E.direction.setFromMatrixPosition(S.matrixWorld),E.direction.transformDirection(g),f++}else if(S.isDirectionalLight){let E=n.directional[d];E.direction.setFromMatrixPosition(S.matrixWorld),s.setFromMatrixPosition(S.target.matrixWorld),E.direction.sub(s),E.direction.transformDirection(g),d++}else if(S.isSpotLight){let E=n.spot[p];E.position.setFromMatrixPosition(S.matrixWorld),E.position.applyMatrix4(g),E.direction.setFromMatrixPosition(S.matrixWorld),s.setFromMatrixPosition(S.target.matrixWorld),E.direction.sub(s),E.direction.transformDirection(g),p++}else if(S.isRectAreaLight){let E=n.rectArea[_];E.position.setFromMatrixPosition(S.matrixWorld),E.position.applyMatrix4(g),a.identity(),r.copy(S.matrixWorld),r.premultiply(g),a.extractRotation(r),E.halfWidth.set(S.width*.5,0,0),E.halfHeight.set(0,S.height*.5,0),E.halfWidth.applyMatrix4(a),E.halfHeight.applyMatrix4(a),_++}else if(S.isPointLight){let E=n.point[u];E.position.setFromMatrixPosition(S.matrixWorld),E.position.applyMatrix4(g),u++}else if(S.isHemisphereLight){let E=n.hemi[m];E.direction.setFromMatrixPosition(S.matrixWorld),E.direction.transformDirection(g),m++}}}return{setup:o,setupView:l,state:n}}function ud(i){let e=new Mv(i),t=[],n=[],s=[];function r(f){h.camera=f,t.length=0,n.length=0,s.length=0}function a(f){f.isLightProbeGrid?s.push(f):t.push(f)}function o(f){n.push(f)}function l(){e.setup(t),s.sort((f,d)=>f.priority-d.priority||f.id-d.id)}function c(f){e.setupView(t,f)}let h={lightsArray:t,shadowsArray:n,lightProbeGridArray:s,camera:null,lights:e,transmissionRenderTarget:{},textureUnits:0};return{init:r,state:h,setupLights:l,setupLightsView:c,pushLight:a,pushShadow:o}}function bv(i){let e=new WeakMap;function t(s,r=0){let a=e.get(s),o;return a===void 0?(o=new ud(i),e.set(s,[o])):r>=a.length?(o=new ud(i),a.push(o)):o=a[r],o}function n(){e=new WeakMap}return{get:t,dispose:n}}var Sv=`void main() {
	gl_Position = vec4( position, 1.0 );
}`,wv=`uniform sampler2D shadow_pass;
uniform vec2 resolution;
uniform float radius;
void main() {
	const float samples = float( VSM_SAMPLES );
	float mean = 0.0;
	float squared_mean = 0.0;
	float uvStride = samples <= 1.0 ? 0.0 : 2.0 / ( samples - 1.0 );
	float uvStart = samples <= 1.0 ? 0.0 : - 1.0;
	for ( float i = 0.0; i < samples; i ++ ) {
		float uvOffset = uvStart + i * uvStride;
		#ifdef HORIZONTAL_PASS
			vec2 distribution = texture2D( shadow_pass, ( gl_FragCoord.xy + vec2( uvOffset, 0.0 ) * radius ) / resolution ).rg;
			mean += distribution.x;
			squared_mean += distribution.y * distribution.y + distribution.x * distribution.x;
		#else
			float depth = texture2D( shadow_pass, ( gl_FragCoord.xy + vec2( 0.0, uvOffset ) * radius ) / resolution ).r;
			mean += depth;
			squared_mean += depth * depth;
		#endif
	}
	mean = mean / samples;
	squared_mean = squared_mean / samples;
	float std_dev = sqrt( max( 0.0, squared_mean - mean * mean ) );
	gl_FragColor = vec4( mean, std_dev, 0.0, 1.0 );
}`,Ev=[new O(1,0,0),new O(-1,0,0),new O(0,1,0),new O(0,-1,0),new O(0,0,1),new O(0,0,-1)],Av=[new O(0,-1,0),new O(0,-1,0),new O(0,0,1),new O(0,0,-1),new O(0,-1,0),new O(0,-1,0)],dd=new At,Cr=new O,Lc=new O;function Tv(i,e,t){let n=new fi,s=new Ie,r=new Ie,a=new Lt,o=new Za,l=new Ja,c={},h=t.maxTextureSize,f={[xi]:ln,[ln]:xi,[_n]:_n},d=new zn({defines:{VSM_SAMPLES:8},uniforms:{shadow_pass:{value:null},resolution:{value:new Ie},radius:{value:4}},vertexShader:Sv,fragmentShader:wv}),u=d.clone();u.defines.HORIZONTAL_PASS=1;let p=new on;p.setAttribute("position",new Sn(new Float32Array([-1,-1,.5,3,-1,.5,-1,3,.5]),3));let _=new dn(p,d),m=this;this.enabled=!1,this.autoUpdate=!0,this.needsUpdate=!1,this.type=Li;let g=this.type;this.render=function(T,x,v){if(m.enabled===!1||m.autoUpdate===!1&&m.needsUpdate===!1||T.length===0)return;this.type===nu&&(Je("WebGLShadowMap: PCFSoftShadowMap has been removed. Using PCFShadowMap instead."),this.type=Li);let N=i.getRenderTarget(),C=i.getActiveCubeFace(),R=i.getActiveMipmapLevel(),D=i.state;D.setBlending(ki),D.buffers.depth.getReversed()===!0?D.buffers.color.setClear(0,0,0,0):D.buffers.color.setClear(1,1,1,1),D.buffers.depth.setTest(!0),D.setScissorTest(!1);let H=g!==this.type;H&&x.traverse(function(P){P.material&&(Array.isArray(P.material)?P.material.forEach(F=>F.needsUpdate=!0):P.material.needsUpdate=!0)});for(let P=0,F=T.length;P<F;P++){let q=T[P],G=q.shadow;if(G===void 0){Je("WebGLShadowMap:",q,"has no shadow.");continue}if(G.autoUpdate===!1&&G.needsUpdate===!1)continue;s.copy(G.mapSize);let ue=G.getFrameExtents();s.multiply(ue),r.copy(G.mapSize),(s.x>h||s.y>h)&&(s.x>h&&(r.x=Math.floor(h/ue.x),s.x=r.x*ue.x,G.mapSize.x=r.x),s.y>h&&(r.y=Math.floor(h/ue.y),s.y=r.y*ue.y,G.mapSize.y=r.y));let z=i.state.buffers.depth.getReversed();if(G.camera._reversedDepth=z,G.map===null||H===!0){if(G.map!==null&&(G.map.depthTexture!==null&&(G.map.depthTexture.dispose(),G.map.depthTexture=null),G.map.dispose()),this.type===ys){if(q.isPointLight){Je("WebGLShadowMap: VSM shadow maps are not supported for PointLights. Use PCF or BasicShadowMap instead.");continue}G.map=new gn(s.x,s.y,{format:vi,type:Ln,minFilter:an,magFilter:an,generateMipmaps:!1}),G.map.texture.name=q.name+".shadowMap",G.map.depthTexture=new ti(s.x,s.y,Nn),G.map.depthTexture.name=q.name+".shadowMapDepth",G.map.depthTexture.format=jn,G.map.depthTexture.compareFunction=null,G.map.depthTexture.minFilter=qt,G.map.depthTexture.magFilter=qt}else q.isPointLight?(G.map=new Pr(s.x),G.map.depthTexture=new js(s.x,In)):(G.map=new gn(s.x,s.y),G.map.depthTexture=new ti(s.x,s.y,In)),G.map.depthTexture.name=q.name+".shadowMap",G.map.depthTexture.format=jn,this.type===Li?(G.map.depthTexture.compareFunction=z?Mc:yc,G.map.depthTexture.minFilter=an,G.map.depthTexture.magFilter=an):(G.map.depthTexture.compareFunction=null,G.map.depthTexture.minFilter=qt,G.map.depthTexture.magFilter=qt);G.camera.updateProjectionMatrix()}G.map.isWebGLCubeRenderTarget!==!0&&(G.map.width!==s.x||G.map.height!==s.y)&&G.map.setSize(s.x,s.y);let ee=G.map.isWebGLCubeRenderTarget?6:G.getViewportCount();q.isPointLight!==!0&&G.updateMatrices(q,v);let $=(G.camera.layers.mask&4294967294)!==0?G.camera.layers:v.layers;for(let Y=0;Y<ee;Y++){let oe=G.getCamera(Y);if(q.isPointLight){let V=G.camera,de=G.matrix,Q=q.distance||V.far;Q!==V.far&&(V.far=Q,V.updateProjectionMatrix()),Cr.setFromMatrixPosition(q.matrixWorld),V.position.copy(Cr),Lc.copy(V.position),Lc.add(Ev[Y]),V.up.copy(Av[Y]),V.lookAt(Lc),V.updateMatrixWorld(),de.makeTranslation(-Cr.x,-Cr.y,-Cr.z),dd.multiplyMatrices(V.projectionMatrix,V.matrixWorldInverse),G._frustum.setFromProjectionMatrix(dd,V.coordinateSystem,V.reversedDepth)}if(G.map.isWebGLCubeRenderTarget)i.setRenderTarget(G.map,Y),i.clear();else{Y===0&&(i.setRenderTarget(G.map),i.clear());let V=G.getViewport(Y);a.set(r.x*V.x,r.y*V.y,r.x*V.z,r.y*V.w),D.viewport(a)}n=G.getFrustum(Y),S(x,v,oe,q,$,this.type)}G.isPointLightShadow!==!0&&this.type===ys&&b(G,v),G.needsUpdate=!1}g=this.type,m.needsUpdate=!1,i.setRenderTarget(N,C,R)};function b(T,x){let v=e.update(_);d.defines.VSM_SAMPLES!==T.blurSamples&&(d.defines.VSM_SAMPLES=T.blurSamples,u.defines.VSM_SAMPLES=T.blurSamples,d.needsUpdate=!0,u.needsUpdate=!0),T.mapPass===null?T.mapPass=new gn(s.x,s.y,{format:vi,type:Ln}):(T.mapPass.width!==T.map.width||T.mapPass.height!==T.map.height)&&T.mapPass.setSize(T.map.width,T.map.height),d.uniforms.shadow_pass.value=T.map.depthTexture,d.uniforms.resolution.value.set(T.map.width,T.map.height),d.uniforms.radius.value=T.radius,i.setRenderTarget(T.mapPass),i.clear(),i.renderBufferDirect(x,null,v,d,_,null),u.uniforms.shadow_pass.value=T.mapPass.texture,u.uniforms.resolution.value.set(T.map.width,T.map.height),u.uniforms.radius.value=T.radius,i.setRenderTarget(T.map),i.clear(),i.renderBufferDirect(x,null,v,u,_,null)}function w(T,x,v,N){let C=null,R=v.isPointLight===!0?T.customDistanceMaterial:T.customDepthMaterial;if(R!==void 0)C=R;else if(C=v.isPointLight===!0?l:o,i.localClippingEnabled&&x.clipShadows===!0&&Array.isArray(x.clippingPlanes)&&x.clippingPlanes.length!==0||x.displacementMap&&x.displacementScale!==0||x.alphaMap&&x.alphaTest>0||x.map&&x.alphaTest>0||x.alphaToCoverage===!0){let D=C.uuid,H=x.uuid,P=c[D];P===void 0&&(P={},c[D]=P);let F=P[H];F===void 0&&(F=C.clone(),P[H]=F,x.addEventListener("dispose",E)),C=F}if(C.visible=x.visible,C.wireframe=x.wireframe,N===ys?C.side=x.shadowSide!==null?x.shadowSide:x.side:C.side=x.shadowSide!==null?x.shadowSide:f[x.side],C.alphaMap=x.alphaMap,C.alphaTest=x.alphaToCoverage===!0?.5:x.alphaTest,C.map=x.map,C.clipShadows=x.clipShadows,C.clippingPlanes=x.clippingPlanes,C.clipIntersection=x.clipIntersection,C.displacementMap=x.displacementMap,C.displacementScale=x.displacementScale,C.displacementBias=x.displacementBias,C.wireframeLinewidth=x.wireframeLinewidth,C.linewidth=x.linewidth,v.isPointLight===!0&&C.isMeshDistanceMaterial===!0){let D=i.properties.get(C);D.light=v}return C}function S(T,x,v,N,C,R){if(T.visible===!1)return;if(T.layers.test(C)&&(T.isMesh||T.isLine||T.isPoints)&&(T.castShadow||T.receiveShadow&&R===ys)&&(!T.frustumCulled||T.intersectsFrustum(n))){T.modelViewMatrix.multiplyMatrices(v.matrixWorldInverse,T.matrixWorld);let P=e.update(T),F=T.material;if(Array.isArray(F)){let q=P.groups;for(let G=0,ue=q.length;G<ue;G++){let z=q[G],ee=F[z.materialIndex];if(ee&&ee.visible){let $=w(T,ee,N,R);T.onBeforeShadow(i,T,x,v,P,$,z),i.renderBufferDirect(v,null,P,$,T,z),T.onAfterShadow(i,T,x,v,P,$,z)}}}else if(F.visible){let q=w(T,F,N,R);T.onBeforeShadow(i,T,x,v,P,q,null),i.renderBufferDirect(v,null,P,q,T,null),T.onAfterShadow(i,T,x,v,P,q,null)}}let H=T.children;for(let P=0,F=H.length;P<F;P++)S(H[P],x,v,N,C,R)}function E(T){T.target.removeEventListener("dispose",E);for(let v in c){let N=c[v],C=T.target.uuid;C in N&&(N[C].dispose(),delete N[C])}}}function Cv(i,e){function t(){let I=!1,le=new Lt,ne=null,Ee=new Lt(0,0,0,0);return{setMask:function(ye){ne!==ye&&!I&&(i.colorMask(ye,ye,ye,ye),ne=ye)},setLocked:function(ye){I=ye},setClear:function(ye,be,Ye,ct,ve){ve===!0&&(ye*=ct,be*=ct,Ye*=ct),le.set(ye,be,Ye,ct),Ee.equals(le)===!1&&(i.clearColor(ye,be,Ye,ct),Ee.copy(le))},reset:function(){I=!1,ne=null,Ee.set(-1,0,0,0)}}}function n(){let I=!1,le=!1,ne=null,Ee=null,ye=null;return{setReversed:function(be){if(le!==be){let Ye=e.get("EXT_clip_control");be?Ye.clipControlEXT(Ye.LOWER_LEFT_EXT,Ye.ZERO_TO_ONE_EXT):Ye.clipControlEXT(Ye.LOWER_LEFT_EXT,Ye.NEGATIVE_ONE_TO_ONE_EXT),le=be;let ct=ye;ye=null,this.setClear(ct)}},getReversed:function(){return le},setTest:function(be){be?ie(i.DEPTH_TEST):_e(i.DEPTH_TEST)},setMask:function(be){ne!==be&&!I&&(i.depthMask(be),ne=be)},setFunc:function(be){if(le&&(be=Uu[be]),Ee!==be){switch(be){case Ma:i.depthFunc(i.NEVER);break;case ba:i.depthFunc(i.ALWAYS);break;case Sa:i.depthFunc(i.LESS);break;case as:i.depthFunc(i.LEQUAL);break;case wa:i.depthFunc(i.EQUAL);break;case Ea:i.depthFunc(i.GEQUAL);break;case Aa:i.depthFunc(i.GREATER);break;case Ta:i.depthFunc(i.NOTEQUAL);break;default:i.depthFunc(i.LEQUAL)}Ee=be}},setLocked:function(be){I=be},setClear:function(be){ye!==be&&(ye=be,le&&(be=1-be),i.clearDepth(be))},reset:function(){I=!1,ne=null,Ee=null,ye=null,le=!1}}}function s(){let I=!1,le=null,ne=null,Ee=null,ye=null,be=null,Ye=null,ct=null,ve=null;return{setTest:function(Ze){I||(Ze?ie(i.STENCIL_TEST):_e(i.STENCIL_TEST))},setMask:function(Ze){le!==Ze&&!I&&(i.stencilMask(Ze),le=Ze)},setFunc:function(Ze,lt,ke){(ne!==Ze||Ee!==lt||ye!==ke)&&(i.stencilFunc(Ze,lt,ke),ne=Ze,Ee=lt,ye=ke)},setOp:function(Ze,lt,ke){(be!==Ze||Ye!==lt||ct!==ke)&&(i.stencilOp(Ze,lt,ke),be=Ze,Ye=lt,ct=ke)},setLocked:function(Ze){I=Ze},setClear:function(Ze){ve!==Ze&&(i.clearStencil(Ze),ve=Ze)},reset:function(){I=!1,le=null,ne=null,Ee=null,ye=null,be=null,Ye=null,ct=null,ve=null}}}let r=new t,a=new n,o=new s,l={},c=new WeakMap,h={},f={},d={},u=new WeakMap,p=[],_=null,m=!1,g=null,b=null,w=null,S=null,E=null,T=null,x=null,v=new st(0,0,0),N=0,C=!1,R=null,D=null,H=null,P=null,F=null,q=i.getParameter(i.MAX_COMBINED_TEXTURE_IMAGE_UNITS),G=!1,ue=0,z=i.getParameter(i.VERSION);z.indexOf("WebGL")!==-1?(ue=parseFloat(/^WebGL (\d)/.exec(z)[1]),G=ue>=1):z.indexOf("OpenGL ES")!==-1&&(ue=parseFloat(/^OpenGL ES (\d)/.exec(z)[1]),G=ue>=2);let ee=null,$={},Y=i.getParameter(i.SCISSOR_BOX),oe=i.getParameter(i.VIEWPORT),V=new Lt().fromArray(Y),de=new Lt().fromArray(oe);function Q(I,le,ne,Ee){let ye=new Uint8Array(4),be=i.createTexture();i.bindTexture(I,be),i.texParameteri(I,i.TEXTURE_MIN_FILTER,i.NEAREST),i.texParameteri(I,i.TEXTURE_MAG_FILTER,i.NEAREST);for(let Ye=0;Ye<ne;Ye++)I===i.TEXTURE_3D||I===i.TEXTURE_2D_ARRAY?i.texImage3D(le,0,i.RGBA,1,1,Ee,0,i.RGBA,i.UNSIGNED_BYTE,ye):i.texImage2D(le+Ye,0,i.RGBA,1,1,0,i.RGBA,i.UNSIGNED_BYTE,ye);return be}let te={};te[i.TEXTURE_2D]=Q(i.TEXTURE_2D,i.TEXTURE_2D,1),te[i.TEXTURE_CUBE_MAP]=Q(i.TEXTURE_CUBE_MAP,i.TEXTURE_CUBE_MAP_POSITIVE_X,6),te[i.TEXTURE_2D_ARRAY]=Q(i.TEXTURE_2D_ARRAY,i.TEXTURE_2D_ARRAY,1,1),te[i.TEXTURE_3D]=Q(i.TEXTURE_3D,i.TEXTURE_3D,1,1),r.setClear(0,0,0,1),a.setClear(1),o.setClear(0),ie(i.DEPTH_TEST),a.setFunc(as),Le(!1),xe(jl),ie(i.CULL_FACE),ge(ki);function ie(I){h[I]!==!0&&(i.enable(I),h[I]=!0)}function _e(I){h[I]!==!1&&(i.disable(I),h[I]=!1)}function Ve(I,le){return d[I]!==le?(i.bindFramebuffer(I,le),d[I]=le,I===i.DRAW_FRAMEBUFFER&&(d[i.FRAMEBUFFER]=le),I===i.FRAMEBUFFER&&(d[i.DRAW_FRAMEBUFFER]=le),!0):!1}function ze(I,le){let ne=p,Ee=!1;if(I){ne=u.get(le),ne===void 0&&(ne=[],u.set(le,ne));let ye=I.textures;if(ne.length!==ye.length||ne[0]!==i.COLOR_ATTACHMENT0){for(let be=0,Ye=ye.length;be<Ye;be++)ne[be]=i.COLOR_ATTACHMENT0+be;ne.length=ye.length,Ee=!0}}else ne[0]!==i.BACK&&(ne[0]=i.BACK,Ee=!0);Ee&&i.drawBuffers(ne)}function Ne(I){return _!==I?(i.useProgram(I),_=I,!0):!1}let Ke={[Di]:i.FUNC_ADD,[su]:i.FUNC_SUBTRACT,[ru]:i.FUNC_REVERSE_SUBTRACT};Ke[au]=i.MIN,Ke[ou]=i.MAX;let se={[lu]:i.ZERO,[cu]:i.ONE,[hu]:i.SRC_COLOR,[ic]:i.SRC_ALPHA,[gu]:i.SRC_ALPHA_SATURATE,[pu]:i.DST_COLOR,[du]:i.DST_ALPHA,[uu]:i.ONE_MINUS_SRC_COLOR,[sc]:i.ONE_MINUS_SRC_ALPHA,[mu]:i.ONE_MINUS_DST_COLOR,[fu]:i.ONE_MINUS_DST_ALPHA,[xu]:i.CONSTANT_COLOR,[vu]:i.ONE_MINUS_CONSTANT_COLOR,[_u]:i.CONSTANT_ALPHA,[yu]:i.ONE_MINUS_CONSTANT_ALPHA};function ge(I,le,ne,Ee,ye,be,Ye,ct,ve,Ze){if(I===ki){m===!0&&(_e(i.BLEND),m=!1);return}if(m===!1&&(ie(i.BLEND),m=!0),I!==iu){if(I!==g||Ze!==C){if((b!==Di||E!==Di)&&(i.blendEquation(i.FUNC_ADD),b=Di,E=Di),Ze)switch(I){case Ms:i.blendFuncSeparate(i.ONE,i.ONE_MINUS_SRC_ALPHA,i.ONE,i.ONE_MINUS_SRC_ALPHA);break;case ec:i.blendFunc(i.ONE,i.ONE);break;case tc:i.blendFuncSeparate(i.ZERO,i.ONE_MINUS_SRC_COLOR,i.ZERO,i.ONE);break;case nc:i.blendFuncSeparate(i.DST_COLOR,i.ONE_MINUS_SRC_ALPHA,i.ZERO,i.ONE);break;default:je("WebGLState: Invalid blending: ",I);break}else switch(I){case Ms:i.blendFuncSeparate(i.SRC_ALPHA,i.ONE_MINUS_SRC_ALPHA,i.ONE,i.ONE_MINUS_SRC_ALPHA);break;case ec:i.blendFuncSeparate(i.SRC_ALPHA,i.ONE,i.ONE,i.ONE);break;case tc:je("WebGLState: SubtractiveBlending requires material.premultipliedAlpha = true");break;case nc:je("WebGLState: MultiplyBlending requires material.premultipliedAlpha = true");break;default:je("WebGLState: Invalid blending: ",I);break}w=null,S=null,T=null,x=null,v.set(0,0,0),N=0,g=I,C=Ze}return}ye=ye||le,be=be||ne,Ye=Ye||Ee,(le!==b||ye!==E)&&(i.blendEquationSeparate(Ke[le],Ke[ye]),b=le,E=ye),(ne!==w||Ee!==S||be!==T||Ye!==x)&&(i.blendFuncSeparate(se[ne],se[Ee],se[be],se[Ye]),w=ne,S=Ee,T=be,x=Ye),(ct.equals(v)===!1||ve!==N)&&(i.blendColor(ct.r,ct.g,ct.b,ve),v.copy(ct),N=ve),g=I,C=!1}function fe(I,le){I.side===_n?_e(i.CULL_FACE):ie(i.CULL_FACE);let ne=I.side===ln;le&&(ne=!ne),Le(ne),I.blending===Ms&&I.transparent===!1?ge(ki):ge(I.blending,I.blendEquation,I.blendSrc,I.blendDst,I.blendEquationAlpha,I.blendSrcAlpha,I.blendDstAlpha,I.blendColor,I.blendAlpha,I.premultipliedAlpha),a.setFunc(I.depthFunc),a.setTest(I.depthTest),a.setMask(I.depthWrite),r.setMask(I.colorWrite);let Ee=I.stencilWrite;o.setTest(Ee),Ee&&(o.setMask(I.stencilWriteMask),o.setFunc(I.stencilFunc,I.stencilRef,I.stencilFuncMask),o.setOp(I.stencilFail,I.stencilZFail,I.stencilZPass)),Be(I.polygonOffset,I.polygonOffsetFactor,I.polygonOffsetUnits),I.alphaToCoverage===!0?ie(i.SAMPLE_ALPHA_TO_COVERAGE):_e(i.SAMPLE_ALPHA_TO_COVERAGE)}function Le(I){R!==I&&(I?i.frontFace(i.CW):i.frontFace(i.CCW),R=I)}function xe(I){I!==eu?(ie(i.CULL_FACE),I!==D&&(I===jl?i.cullFace(i.BACK):I===tu?i.cullFace(i.FRONT):i.cullFace(i.FRONT_AND_BACK))):_e(i.CULL_FACE),D=I}function Qe(I){I!==H&&(G&&i.lineWidth(I),H=I)}function Be(I,le,ne){I?(ie(i.POLYGON_OFFSET_FILL),(P!==le||F!==ne)&&(P=le,F=ne,a.getReversed()&&(le=-le,ne=-ne),i.polygonOffset(le,ne))):_e(i.POLYGON_OFFSET_FILL)}function et(I){I?ie(i.SCISSOR_TEST):_e(i.SCISSOR_TEST)}function tt(I){I===void 0&&(I=i.TEXTURE0+q-1),ee!==I&&(i.activeTexture(I),ee=I)}function dt(I,le,ne){ne===void 0&&(ee===null?ne=i.TEXTURE0+q-1:ne=ee);let Ee=$[ne];Ee===void 0&&(Ee={type:void 0,texture:void 0},$[ne]=Ee),(Ee.type!==I||Ee.texture!==le)&&(ee!==ne&&(i.activeTexture(ne),ee=ne),i.bindTexture(I,le||te[I]),Ee.type=I,Ee.texture=le)}function k(){let I=$[ee];I!==void 0&&I.type!==void 0&&(i.bindTexture(I.type,null),I.type=void 0,I.texture=void 0)}function It(){try{i.compressedTexImage2D(...arguments)}catch(I){je("WebGLState:",I)}}function ot(){try{i.compressedTexImage3D(...arguments)}catch(I){je("WebGLState:",I)}}function St(){try{i.texSubImage2D(...arguments)}catch(I){je("WebGLState:",I)}}function Se(){try{i.texSubImage3D(...arguments)}catch(I){je("WebGLState:",I)}}function Et(){try{i.compressedTexSubImage2D(...arguments)}catch(I){je("WebGLState:",I)}}function qe(){try{i.compressedTexSubImage3D(...arguments)}catch(I){je("WebGLState:",I)}}function $e(){try{i.texStorage2D(...arguments)}catch(I){je("WebGLState:",I)}}function A(){try{i.texStorage3D(...arguments)}catch(I){je("WebGLState:",I)}}function y(){try{i.texImage2D(...arguments)}catch(I){je("WebGLState:",I)}}function W(){try{i.texImage3D(...arguments)}catch(I){je("WebGLState:",I)}}function me(I){return f[I]!==void 0?f[I]:i.getParameter(I)}function ce(I,le){f[I]!==le&&(i.pixelStorei(I,le),f[I]=le)}function Me(I){V.equals(I)===!1&&(i.scissor(I.x,I.y,I.z,I.w),V.copy(I))}function Te(I){de.equals(I)===!1&&(i.viewport(I.x,I.y,I.z,I.w),de.copy(I))}function re(I,le){let ne=c.get(le);ne===void 0&&(ne=new WeakMap,c.set(le,ne));let Ee=ne.get(I);Ee===void 0&&(Ee=i.getUniformBlockIndex(le,I.name),i.uniformBlockBinding(le,Ee,Ee),ne.set(I,Ee))}function ae(I,le,ne){let ye=c.get(le).get(I);l[ye]!==ne&&(i.bindBufferBase(i.UNIFORM_BUFFER,ye,ne),l[ye]=ne)}function we(){i.disable(i.BLEND),i.disable(i.CULL_FACE),i.disable(i.DEPTH_TEST),i.disable(i.POLYGON_OFFSET_FILL),i.disable(i.SCISSOR_TEST),i.disable(i.STENCIL_TEST),i.disable(i.SAMPLE_ALPHA_TO_COVERAGE),i.blendEquation(i.FUNC_ADD),i.blendFunc(i.ONE,i.ZERO),i.blendFuncSeparate(i.ONE,i.ZERO,i.ONE,i.ZERO),i.blendColor(0,0,0,0),i.colorMask(!0,!0,!0,!0),i.clearColor(0,0,0,0),i.depthMask(!0),i.depthFunc(i.LESS),a.setReversed(!1),i.clearDepth(1),i.stencilMask(4294967295),i.stencilFunc(i.ALWAYS,0,4294967295),i.stencilOp(i.KEEP,i.KEEP,i.KEEP),i.clearStencil(0),i.cullFace(i.BACK),i.frontFace(i.CCW),i.polygonOffset(0,0),i.activeTexture(i.TEXTURE0),i.bindFramebuffer(i.FRAMEBUFFER,null),i.bindFramebuffer(i.DRAW_FRAMEBUFFER,null),i.bindFramebuffer(i.READ_FRAMEBUFFER,null),i.useProgram(null),i.lineWidth(1),i.scissor(0,0,i.canvas.width,i.canvas.height),i.viewport(0,0,i.canvas.width,i.canvas.height),i.pixelStorei(i.PACK_ALIGNMENT,4),i.pixelStorei(i.UNPACK_ALIGNMENT,4),i.pixelStorei(i.UNPACK_FLIP_Y_WEBGL,!1),i.pixelStorei(i.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),i.pixelStorei(i.UNPACK_COLORSPACE_CONVERSION_WEBGL,i.BROWSER_DEFAULT_WEBGL),i.pixelStorei(i.PACK_ROW_LENGTH,0),i.pixelStorei(i.PACK_SKIP_PIXELS,0),i.pixelStorei(i.PACK_SKIP_ROWS,0),i.pixelStorei(i.UNPACK_ROW_LENGTH,0),i.pixelStorei(i.UNPACK_IMAGE_HEIGHT,0),i.pixelStorei(i.UNPACK_SKIP_PIXELS,0),i.pixelStorei(i.UNPACK_SKIP_ROWS,0),i.pixelStorei(i.UNPACK_SKIP_IMAGES,0),h={},f={},ee=null,$={},d={},l={},u=new WeakMap,p=[],_=null,m=!1,g=null,b=null,w=null,S=null,E=null,T=null,x=null,v=new st(0,0,0),N=0,C=!1,R=null,D=null,H=null,P=null,F=null,V.set(0,0,i.canvas.width,i.canvas.height),de.set(0,0,i.canvas.width,i.canvas.height),r.reset(),a.reset(),o.reset()}return{buffers:{color:r,depth:a,stencil:o},enable:ie,disable:_e,bindFramebuffer:Ve,drawBuffers:ze,useProgram:Ne,setBlending:ge,setMaterial:fe,setFlipSided:Le,setCullFace:xe,setLineWidth:Qe,setPolygonOffset:Be,setScissorTest:et,activeTexture:tt,bindTexture:dt,unbindTexture:k,compressedTexImage2D:It,compressedTexImage3D:ot,texImage2D:y,texImage3D:W,pixelStorei:ce,getParameter:me,updateUBOMapping:re,uniformBlockBinding:ae,texStorage2D:$e,texStorage3D:A,texSubImage2D:St,texSubImage3D:Se,compressedTexSubImage2D:Et,compressedTexSubImage3D:qe,scissor:Me,viewport:Te,reset:we}}function Rv(i,e,t,n,s,r,a){let o=e.has("WEBGL_multisampled_render_to_texture")?e.get("WEBGL_multisampled_render_to_texture"):null,l=typeof navigator>"u"?!1:/OculusBrowser/g.test(navigator.userAgent),c=new Ie,h=new WeakMap,f=new Set,d,u=new WeakMap,p=new Set,_=new FinalizationRegistry(A=>p.delete(A)),m=!1;try{m=typeof OffscreenCanvas<"u"&&new OffscreenCanvas(1,1).getContext("2d")!==null}catch{}function g(A,y){return m?new OffscreenCanvas(A,y):Xs("canvas")}function b(A,y,W){let me=1,ce=$e(A);if((ce.width>W||ce.height>W)&&(me=W/Math.max(ce.width,ce.height)),me<1)if(typeof HTMLImageElement<"u"&&A instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&A instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&A instanceof ImageBitmap||typeof VideoFrame<"u"&&A instanceof VideoFrame){let Me=Math.floor(me*ce.width),Te=Math.floor(me*ce.height);d===void 0&&(d=g(Me,Te));let re=y?g(Me,Te):d;return re.width=Me,re.height=Te,re.getContext("2d").drawImage(A,0,0,Me,Te),Je("WebGLRenderer: Texture has been resized from ("+ce.width+"x"+ce.height+") to ("+Me+"x"+Te+")."),re}else return"data"in A&&Je("WebGLRenderer: Image in DataTexture is too big ("+ce.width+"x"+ce.height+")."),A;return A}function w(A){return A.generateMipmaps}function S(A){i.generateMipmap(A)}function E(A){return A.isWebGLCubeRenderTarget?i.TEXTURE_CUBE_MAP:A.isWebGL3DRenderTarget?i.TEXTURE_3D:A.isWebGLArrayRenderTarget||A.isCompressedArrayTexture?i.TEXTURE_2D_ARRAY:i.TEXTURE_2D}function T(A,y,W,me,ce,Me=!1){if(A!==null){if(i[A]!==void 0)return i[A];Je("WebGLRenderer: Attempt to use non-existing WebGL internal format '"+A+"'")}let Te;me&&(Te=e.get("EXT_texture_norm16"),Te||Je("WebGLRenderer: Unable to use normalized textures without EXT_texture_norm16 extension"));let re=y;if(y===i.RED&&(W===i.FLOAT&&(re=i.R32F),W===i.HALF_FLOAT&&(re=i.R16F),W===i.UNSIGNED_BYTE&&(re=i.R8),W===i.UNSIGNED_SHORT&&Te&&(re=Te.R16_EXT),W===i.SHORT&&Te&&(re=Te.R16_SNORM_EXT)),y===i.RED_INTEGER&&(W===i.UNSIGNED_BYTE&&(re=i.R8UI),W===i.UNSIGNED_SHORT&&(re=i.R16UI),W===i.UNSIGNED_INT&&(re=i.R32UI),W===i.BYTE&&(re=i.R8I),W===i.SHORT&&(re=i.R16I),W===i.INT&&(re=i.R32I)),y===i.RG&&(W===i.FLOAT&&(re=i.RG32F),W===i.HALF_FLOAT&&(re=i.RG16F),W===i.UNSIGNED_BYTE&&(re=i.RG8),W===i.UNSIGNED_SHORT&&Te&&(re=Te.RG16_EXT),W===i.SHORT&&Te&&(re=Te.RG16_SNORM_EXT)),y===i.RG_INTEGER&&(W===i.UNSIGNED_BYTE&&(re=i.RG8UI),W===i.UNSIGNED_SHORT&&(re=i.RG16UI),W===i.UNSIGNED_INT&&(re=i.RG32UI),W===i.BYTE&&(re=i.RG8I),W===i.SHORT&&(re=i.RG16I),W===i.INT&&(re=i.RG32I)),y===i.RGB_INTEGER&&(W===i.UNSIGNED_BYTE&&(re=i.RGB8UI),W===i.UNSIGNED_SHORT&&(re=i.RGB16UI),W===i.UNSIGNED_INT&&(re=i.RGB32UI),W===i.BYTE&&(re=i.RGB8I),W===i.SHORT&&(re=i.RGB16I),W===i.INT&&(re=i.RGB32I)),y===i.RGBA_INTEGER&&(W===i.UNSIGNED_BYTE&&(re=i.RGBA8UI),W===i.UNSIGNED_SHORT&&(re=i.RGBA16UI),W===i.UNSIGNED_INT&&(re=i.RGBA32UI),W===i.BYTE&&(re=i.RGBA8I),W===i.SHORT&&(re=i.RGBA16I),W===i.INT&&(re=i.RGBA32I)),y===i.RGB&&(W===i.UNSIGNED_SHORT&&Te&&(re=Te.RGB16_EXT),W===i.SHORT&&Te&&(re=Te.RGB16_SNORM_EXT),W===i.UNSIGNED_INT_5_9_9_9_REV&&(re=i.RGB9_E5),W===i.UNSIGNED_INT_10F_11F_11F_REV&&(re=i.R11F_G11F_B10F)),y===i.RGBA){let ae=Me?Ws:gt.getTransfer(ce);W===i.FLOAT&&(re=i.RGBA32F),W===i.HALF_FLOAT&&(re=i.RGBA16F),W===i.UNSIGNED_BYTE&&(re=ae===bt?i.SRGB8_ALPHA8:i.RGBA8),W===i.UNSIGNED_SHORT&&Te&&(re=Te.RGBA16_EXT),W===i.SHORT&&Te&&(re=Te.RGBA16_SNORM_EXT),W===i.UNSIGNED_SHORT_4_4_4_4&&(re=i.RGBA4),W===i.UNSIGNED_SHORT_5_5_5_1&&(re=i.RGB5_A1)}return(re===i.R16F||re===i.R32F||re===i.RG16F||re===i.RG32F||re===i.RGBA16F||re===i.RGBA32F)&&e.get("EXT_color_buffer_float"),re}function x(A,y){let W;return A?y===null||y===In||y===Fi?W=i.DEPTH24_STENCIL8:y===Nn?W=i.DEPTH32F_STENCIL8:y===Ss&&(W=i.DEPTH24_STENCIL8,Je("DepthTexture: 16 bit depth attachment is not supported with stencil. Using 24-bit attachment.")):y===null||y===In||y===Fi?W=i.DEPTH_COMPONENT24:y===Nn?W=i.DEPTH_COMPONENT32F:y===Ss&&(W=i.DEPTH_COMPONENT16),W}function v(A,y){return w(A)===!0||A.isFramebufferTexture&&A.minFilter!==qt&&A.minFilter!==an?Math.log2(Math.max(y.width,y.height))+1:A.mipmaps.length>0?A.mipmaps.length:A.isCompressedTexture&&Array.isArray(A.image)?y.mipmaps.length:1}function N(A){let y=new WeakRef(A);n.get(A).__ref=y,p.add(y),_.register(A,y,y)}function C(A){let y=n.get(A).__ref;y!==void 0&&(p.delete(y),_.unregister(y))}function R(A){H(A.target)}function D(A){P(A.target)}function H(A){A.removeEventListener("dispose",R),C(A),q(A),A.isVideoTexture&&h.delete(A),A.isHTMLTexture&&f.delete(A)}function P(A){A.removeEventListener("dispose",D),C(A),ue(A)}function F(){for(let A of p){let y=A.deref();y!==void 0&&(y.isRenderTarget===!0?P(y):H(y))}p.clear(),f.clear()}function q(A){let y=n.get(A);if(y.__webglInit===void 0)return;let W=A.source,me=u.get(W);if(me){let ce=me[y.__cacheKey];ce.usedTimes--,ce.usedTimes===0&&G(A),Object.keys(me).length===0&&u.delete(W)}n.remove(A)}function G(A){let y=n.get(A);i.deleteTexture(y.__webglTexture);let W=A.source,me=u.get(W);delete me[y.__cacheKey],a.memory.textures--}function ue(A){let y=n.get(A);y.__depthDisposeCallback&&y.__depthDisposeCallback();let W=A.depthTexture;if(W&&W.renderTarget===A&&H(W),A.isWebGLCubeRenderTarget)for(let ce=0;ce<6;ce++){if(Array.isArray(y.__webglFramebuffer[ce]))for(let Me=0;Me<y.__webglFramebuffer[ce].length;Me++)i.deleteFramebuffer(y.__webglFramebuffer[ce][Me]);else i.deleteFramebuffer(y.__webglFramebuffer[ce]);y.__webglDepthbuffer&&i.deleteRenderbuffer(y.__webglDepthbuffer[ce])}else{if(Array.isArray(y.__webglFramebuffer))for(let ce=0;ce<y.__webglFramebuffer.length;ce++)i.deleteFramebuffer(y.__webglFramebuffer[ce]);else i.deleteFramebuffer(y.__webglFramebuffer);if(y.__webglDepthbuffer&&i.deleteRenderbuffer(y.__webglDepthbuffer),y.__webglMultisampledFramebuffer&&i.deleteFramebuffer(y.__webglMultisampledFramebuffer),y.__webglColorRenderbuffer)for(let ce=0;ce<y.__webglColorRenderbuffer.length;ce++)y.__webglColorRenderbuffer[ce]&&i.deleteRenderbuffer(y.__webglColorRenderbuffer[ce]);y.__webglDepthRenderbuffer&&i.deleteRenderbuffer(y.__webglDepthRenderbuffer)}let me=A.textures;for(let ce=0,Me=me.length;ce<Me;ce++){let Te=n.get(me[ce]);Te.__webglTexture&&(i.deleteTexture(Te.__webglTexture),a.memory.textures--),n.remove(me[ce])}n.remove(A)}let z=0;function ee(){z=0}function $(){return z}function Y(A){z=A}function oe(){let A=z;return A>=s.maxTextures&&Je("WebGLTextures: Trying to use "+(A+1)+" texture units while this GPU supports only "+s.maxTextures),z+=1,A}function V(A){let y=[];return y.push(A.wrapS),y.push(A.wrapT),y.push(A.wrapR||0),y.push(A.magFilter),y.push(A.minFilter),y.push(A.anisotropy),y.push(A.internalFormat),y.push(A.format),y.push(A.type),y.push(A.generateMipmaps),y.push(A.mipmapsAutoUpdate),y.push(A.premultiplyAlpha),y.push(A.flipY),y.push(A.unpackAlignment),y.push(A.colorSpace),y.join()}function de(A,y){let W=n.get(A);if(A.isVideoTexture&&Et(A),A.isRenderTargetTexture===!1&&A.isExternalTexture!==!0&&A.version>0&&W.__version!==A.version){let me=A.image;if(me===null)Je("WebGLRenderer: Texture marked for update but no image data found.");else if(me.complete===!1)Je("WebGLRenderer: Texture marked for update but image is incomplete");else{fe(W,A,y);return}}else A.isExternalTexture&&(W.__webglTexture=A.sourceTexture?A.sourceTexture:null);t.bindTexture(i.TEXTURE_2D,W.__webglTexture,i.TEXTURE0+y)}function Q(A,y){let W=n.get(A);if(A.isRenderTargetTexture===!1&&A.version>0&&W.__version!==A.version){fe(W,A,y);return}else A.isExternalTexture&&(W.__webglTexture=A.sourceTexture?A.sourceTexture:null);t.bindTexture(i.TEXTURE_2D_ARRAY,W.__webglTexture,i.TEXTURE0+y)}function te(A,y){let W=n.get(A);if(A.isRenderTargetTexture===!1&&A.version>0&&W.__version!==A.version){fe(W,A,y);return}t.bindTexture(i.TEXTURE_3D,W.__webglTexture,i.TEXTURE0+y)}function ie(A,y){let W=n.get(A);if(A.version>0&&W.__version!==A.version){Le(W,A,y);return}t.bindTexture(i.TEXTURE_CUBE_MAP,W.__webglTexture,i.TEXTURE0+y)}let _e={[Ca]:i.REPEAT,[Un]:i.CLAMP_TO_EDGE,[Ra]:i.MIRRORED_REPEAT},Ve={[qt]:i.NEAREST,[Su]:i.NEAREST_MIPMAP_NEAREST,[Mr]:i.NEAREST_MIPMAP_LINEAR,[an]:i.LINEAR,[ho]:i.LINEAR_MIPMAP_NEAREST,[ni]:i.LINEAR_MIPMAP_LINEAR},ze={[Tu]:i.NEVER,[bc]:i.ALWAYS,[Cu]:i.LESS,[yc]:i.LEQUAL,[Ru]:i.EQUAL,[Mc]:i.GEQUAL,[Pu]:i.GREATER,[Iu]:i.NOTEQUAL};function Ne(A,y){if(y.type===Nn&&e.has("OES_texture_float_linear")===!1&&(y.magFilter===an||y.magFilter===ho||y.magFilter===Mr||y.magFilter===ni||y.minFilter===an||y.minFilter===ho||y.minFilter===Mr||y.minFilter===ni)&&Je("WebGLRenderer: Unable to use linear filtering with floating point textures. OES_texture_float_linear not supported on this device."),i.texParameteri(A,i.TEXTURE_WRAP_S,_e[y.wrapS]),i.texParameteri(A,i.TEXTURE_WRAP_T,_e[y.wrapT]),(A===i.TEXTURE_3D||A===i.TEXTURE_2D_ARRAY)&&i.texParameteri(A,i.TEXTURE_WRAP_R,_e[y.wrapR]),i.texParameteri(A,i.TEXTURE_MAG_FILTER,Ve[y.magFilter]),i.texParameteri(A,i.TEXTURE_MIN_FILTER,Ve[y.minFilter]),y.compareFunction&&(i.texParameteri(A,i.TEXTURE_COMPARE_MODE,i.COMPARE_REF_TO_TEXTURE),i.texParameteri(A,i.TEXTURE_COMPARE_FUNC,ze[y.compareFunction])),e.has("EXT_texture_filter_anisotropic")===!0){if(y.magFilter===qt||y.minFilter!==Mr&&y.minFilter!==ni||y.type===Nn&&e.has("OES_texture_float_linear")===!1)return;if(y.anisotropy>1||n.get(y).__currentAnisotropy){let W=e.get("EXT_texture_filter_anisotropic");i.texParameterf(A,W.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(y.anisotropy,s.getMaxAnisotropy())),n.get(y).__currentAnisotropy=y.anisotropy}}}function Ke(A,y){let W=!1;A.__webglInit===void 0&&(A.__webglInit=!0,y.addEventListener("dispose",R),N(y));let me=y.source,ce=u.get(me);ce===void 0&&(ce={},u.set(me,ce));let Me=V(y);if(Me!==A.__cacheKey){ce[Me]===void 0&&(ce[Me]={texture:i.createTexture(),usedTimes:0},a.memory.textures++,W=!0),ce[Me].usedTimes++;let Te=ce[A.__cacheKey];Te!==void 0&&(ce[A.__cacheKey].usedTimes--,Te.usedTimes===0&&G(y)),A.__cacheKey=Me,A.__webglTexture=ce[Me].texture}return W}function se(A,y,W){return Math.floor(Math.floor(A/W)/y)}function ge(A,y,W,me){let Me=A.updateRanges;if(Me.length===0)t.texSubImage2D(i.TEXTURE_2D,0,0,0,y.width,y.height,W,me,y.data);else{Me.sort((I,le)=>I.start-le.start);let Te=0;for(let I=1;I<Me.length;I++){let le=Me[Te],ne=Me[I],Ee=le.start+le.count,ye=se(ne.start,y.width,4),be=se(le.start,y.width,4);ne.start<=Ee+1&&ye===be&&se(ne.start+ne.count-1,y.width,4)===ye?le.count=Math.max(le.count,ne.start+ne.count-le.start):(++Te,Me[Te]=ne)}Me.length=Te+1;let re=t.getParameter(i.UNPACK_ROW_LENGTH),ae=t.getParameter(i.UNPACK_SKIP_PIXELS),we=t.getParameter(i.UNPACK_SKIP_ROWS);t.pixelStorei(i.UNPACK_ROW_LENGTH,y.width);for(let I=0,le=Me.length;I<le;I++){let ne=Me[I],Ee=Math.floor(ne.start/4),ye=Math.ceil(ne.count/4),be=Ee%y.width,Ye=Math.floor(Ee/y.width),ct=ye,ve=1;t.pixelStorei(i.UNPACK_SKIP_PIXELS,be),t.pixelStorei(i.UNPACK_SKIP_ROWS,Ye),t.texSubImage2D(i.TEXTURE_2D,0,be,Ye,ct,ve,W,me,y.data)}A.clearUpdateRanges(),t.pixelStorei(i.UNPACK_ROW_LENGTH,re),t.pixelStorei(i.UNPACK_SKIP_PIXELS,ae),t.pixelStorei(i.UNPACK_SKIP_ROWS,we)}}function fe(A,y,W){let me=i.TEXTURE_2D;(y.isDataArrayTexture||y.isCompressedArrayTexture)&&(me=i.TEXTURE_2D_ARRAY),y.isData3DTexture&&(me=i.TEXTURE_3D);let ce=Ke(A,y),Me=y.source;t.bindTexture(me,A.__webglTexture,i.TEXTURE0+W);let Te=n.get(Me);if(Me.version!==Te.__version||ce===!0){if(t.activeTexture(i.TEXTURE0+W),(typeof ImageBitmap<"u"&&y.image instanceof ImageBitmap)===!1){let ve=gt.getPrimaries(gt.workingColorSpace),Ze=y.colorSpace===si?null:gt.getPrimaries(y.colorSpace),lt=y.colorSpace===si||ve===Ze?i.NONE:i.BROWSER_DEFAULT_WEBGL;t.pixelStorei(i.UNPACK_FLIP_Y_WEBGL,y.flipY),t.pixelStorei(i.UNPACK_PREMULTIPLY_ALPHA_WEBGL,y.premultiplyAlpha),t.pixelStorei(i.UNPACK_COLORSPACE_CONVERSION_WEBGL,lt)}t.pixelStorei(i.UNPACK_ALIGNMENT,y.unpackAlignment);let ae=b(y.image,!1,s.maxTextureSize);ae=qe(y,ae);let we=r.convert(y.format,y.colorSpace),I=r.convert(y.type),le=T(y.internalFormat,we,I,y.normalized,y.colorSpace,y.isVideoTexture);Ne(me,y);let ne,Ee=y.mipmaps,ye=y.isVideoTexture!==!0,be=Te.__version===void 0||ce===!0,Ye=Me.dataReady,ct=v(y,ae);if(y.isDepthTexture)le=x(y.format===ii,y.type),be&&(ye?t.texStorage2D(i.TEXTURE_2D,1,le,ae.width,ae.height):t.texImage2D(i.TEXTURE_2D,0,le,ae.width,ae.height,0,we,I,null));else if(y.isDataTexture)if(Ee.length>0){ye&&be&&t.texStorage2D(i.TEXTURE_2D,ct,le,Ee[0].width,Ee[0].height);for(let ve=0,Ze=Ee.length;ve<Ze;ve++)ne=Ee[ve],ye?Ye&&t.texSubImage2D(i.TEXTURE_2D,ve,0,0,ne.width,ne.height,we,I,ne.data):t.texImage2D(i.TEXTURE_2D,ve,le,ne.width,ne.height,0,we,I,ne.data);y.generateMipmaps=!1}else ye?(be&&t.texStorage2D(i.TEXTURE_2D,ct,le,ae.width,ae.height),Ye&&ge(y,ae,we,I)):t.texImage2D(i.TEXTURE_2D,0,le,ae.width,ae.height,0,we,I,ae.data);else if(y.isCompressedTexture)if(y.isCompressedArrayTexture){ye&&be&&t.texStorage3D(i.TEXTURE_2D_ARRAY,ct,le,Ee[0].width,Ee[0].height,ae.depth);for(let ve=0,Ze=Ee.length;ve<Ze;ve++)if(ne=Ee[ve],y.format!==kn)if(we!==null)if(ye){if(Ye)if(y.layerUpdates.size>0){let lt=Ic(ne.width,ne.height,y.format,y.type);for(let ke of y.layerUpdates){let wt=ne.data.subarray(ke*lt/ne.data.BYTES_PER_ELEMENT,(ke+1)*lt/ne.data.BYTES_PER_ELEMENT);t.compressedTexSubImage3D(i.TEXTURE_2D_ARRAY,ve,0,0,ke,ne.width,ne.height,1,we,wt)}}else t.compressedTexSubImage3D(i.TEXTURE_2D_ARRAY,ve,0,0,0,ne.width,ne.height,ae.depth,we,ne.data)}else t.compressedTexImage3D(i.TEXTURE_2D_ARRAY,ve,le,ne.width,ne.height,ae.depth,0,ne.data,0,0);else Je("WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()");else ye?Ye&&t.texSubImage3D(i.TEXTURE_2D_ARRAY,ve,0,0,0,ne.width,ne.height,ae.depth,we,I,ne.data):t.texImage3D(i.TEXTURE_2D_ARRAY,ve,le,ne.width,ne.height,ae.depth,0,we,I,ne.data);y.layerUpdates.size>0&&y.clearLayerUpdates()}else{ye&&be&&t.texStorage2D(i.TEXTURE_2D,ct,le,Ee[0].width,Ee[0].height);for(let ve=0,Ze=Ee.length;ve<Ze;ve++)ne=Ee[ve],y.format!==kn?we!==null?ye?Ye&&t.compressedTexSubImage2D(i.TEXTURE_2D,ve,0,0,ne.width,ne.height,we,ne.data):t.compressedTexImage2D(i.TEXTURE_2D,ve,le,ne.width,ne.height,0,ne.data):Je("WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()"):ye?Ye&&t.texSubImage2D(i.TEXTURE_2D,ve,0,0,ne.width,ne.height,we,I,ne.data):t.texImage2D(i.TEXTURE_2D,ve,le,ne.width,ne.height,0,we,I,ne.data)}else if(y.isDataArrayTexture)if(ye){if(be&&t.texStorage3D(i.TEXTURE_2D_ARRAY,ct,le,ae.width,ae.height,ae.depth),Ye)if(y.layerUpdates.size>0){let ve=Ic(ae.width,ae.height,y.format,y.type);for(let Ze of y.layerUpdates){let lt=ae.data.subarray(Ze*ve/ae.data.BYTES_PER_ELEMENT,(Ze+1)*ve/ae.data.BYTES_PER_ELEMENT);t.texSubImage3D(i.TEXTURE_2D_ARRAY,0,0,0,Ze,ae.width,ae.height,1,we,I,lt)}y.clearLayerUpdates()}else t.texSubImage3D(i.TEXTURE_2D_ARRAY,0,0,0,0,ae.width,ae.height,ae.depth,we,I,ae.data)}else t.texImage3D(i.TEXTURE_2D_ARRAY,0,le,ae.width,ae.height,ae.depth,0,we,I,ae.data);else if(y.isData3DTexture)ye?(be&&t.texStorage3D(i.TEXTURE_3D,ct,le,ae.width,ae.height,ae.depth),Ye&&t.texSubImage3D(i.TEXTURE_3D,0,0,0,0,ae.width,ae.height,ae.depth,we,I,ae.data)):t.texImage3D(i.TEXTURE_3D,0,le,ae.width,ae.height,ae.depth,0,we,I,ae.data);else if(y.isFramebufferTexture){if(be)if(ye)t.texStorage2D(i.TEXTURE_2D,ct,le,ae.width,ae.height);else{let ve=ae.width,Ze=ae.height;for(let lt=0;lt<ct;lt++)t.texImage2D(i.TEXTURE_2D,lt,le,ve,Ze,0,we,I,null),ve>>=1,Ze>>=1}}else if(y.isHTMLTexture){if("texElementImage2D"in i){let ve=i.canvas;if(ve.hasAttribute("layoutsubtree")||ve.setAttribute("layoutsubtree","true"),ae.parentNode!==ve){ve.appendChild(ae),f.add(y),ve.onpaint=Ze=>{let lt=Ze.changedElements;for(let ke of f)lt.includes(ke.image)&&(ke.needsUpdate=!0)},ve.requestPaint();return}if(i.texElementImage2D.length===3)i.texElementImage2D(i.TEXTURE_2D,i.RGBA8,ae);else{let lt=i.RGBA,ke=i.RGBA,wt=i.UNSIGNED_BYTE;i.texElementImage2D(i.TEXTURE_2D,0,lt,ke,wt,ae)}i.texParameteri(i.TEXTURE_2D,i.TEXTURE_MIN_FILTER,i.LINEAR),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_WRAP_S,i.CLAMP_TO_EDGE),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_WRAP_T,i.CLAMP_TO_EDGE)}}else if(Ee.length>0){if(ye&&be){let ve=$e(Ee[0]);t.texStorage2D(i.TEXTURE_2D,ct,le,ve.width,ve.height)}for(let ve=0,Ze=Ee.length;ve<Ze;ve++)ne=Ee[ve],ye?Ye&&t.texSubImage2D(i.TEXTURE_2D,ve,0,0,we,I,ne):t.texImage2D(i.TEXTURE_2D,ve,le,we,I,ne);y.generateMipmaps=!1}else if(ye){if(be){let ve=$e(ae);t.texStorage2D(i.TEXTURE_2D,ct,le,ve.width,ve.height)}Ye&&t.texSubImage2D(i.TEXTURE_2D,0,0,0,we,I,ae)}else t.texImage2D(i.TEXTURE_2D,0,le,we,I,ae);w(y)&&y.mipmapsAutoUpdate===!0&&S(me),Te.__version=Me.version,y.onUpdate&&y.onUpdate(y)}A.__version=y.version}function Le(A,y,W){if(y.image.length!==6)return;let me=Ke(A,y),ce=y.source;t.bindTexture(i.TEXTURE_CUBE_MAP,A.__webglTexture,i.TEXTURE0+W);let Me=n.get(ce);if(ce.version!==Me.__version||me===!0){t.activeTexture(i.TEXTURE0+W);let Te=gt.getPrimaries(gt.workingColorSpace),re=y.colorSpace===si?null:gt.getPrimaries(y.colorSpace),ae=y.colorSpace===si||Te===re?i.NONE:i.BROWSER_DEFAULT_WEBGL;t.pixelStorei(i.UNPACK_FLIP_Y_WEBGL,y.flipY),t.pixelStorei(i.UNPACK_PREMULTIPLY_ALPHA_WEBGL,y.premultiplyAlpha),t.pixelStorei(i.UNPACK_ALIGNMENT,y.unpackAlignment),t.pixelStorei(i.UNPACK_COLORSPACE_CONVERSION_WEBGL,ae);let we=y.isCompressedTexture||y.image[0].isCompressedTexture,I=y.image[0]&&y.image[0].isDataTexture,le=[];for(let ke=0;ke<6;ke++)!we&&!I?le[ke]=b(y.image[ke],!0,s.maxCubemapSize):le[ke]=I?y.image[ke].image:y.image[ke],le[ke]=qe(y,le[ke]);let ne=le[0],Ee=r.convert(y.format,y.colorSpace),ye=r.convert(y.type),be=T(y.internalFormat,Ee,ye,y.normalized,y.colorSpace),Ye=y.isVideoTexture!==!0,ct=Me.__version===void 0||me===!0,ve=ce.dataReady,Ze=v(y,ne);Ne(i.TEXTURE_CUBE_MAP,y);let lt;if(y.isDepthTexture){if(be=x(y.format===ii,y.type),ct)if(Ye)t.texStorage2D(i.TEXTURE_CUBE_MAP,1,be,ne.width,ne.height);else for(let ke=0;ke<6;ke++)t.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+ke,0,be,ne.width,ne.height,0,Ee,ye,null)}else if(we){Ye&&ct&&t.texStorage2D(i.TEXTURE_CUBE_MAP,Ze,be,ne.width,ne.height);for(let ke=0;ke<6;ke++){lt=le[ke].mipmaps;for(let wt=0;wt<lt.length;wt++){let Ht=lt[wt];y.format!==kn?Ee!==null?Ye?ve&&t.compressedTexSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+ke,wt,0,0,Ht.width,Ht.height,Ee,Ht.data):t.compressedTexImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+ke,wt,be,Ht.width,Ht.height,0,Ht.data):Je("WebGLRenderer: Attempt to load unsupported compressed texture format in .setTextureCube()"):Ye?ve&&t.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+ke,wt,0,0,Ht.width,Ht.height,Ee,ye,Ht.data):t.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+ke,wt,be,Ht.width,Ht.height,0,Ee,ye,Ht.data)}}}else{if(lt=y.mipmaps,Ye&&ct){lt.length>0&&Ze++;let ke=$e(le[0]);t.texStorage2D(i.TEXTURE_CUBE_MAP,Ze,be,ke.width,ke.height)}for(let ke=0;ke<6;ke++)if(I){Ye?ve&&t.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+ke,0,0,0,le[ke].width,le[ke].height,Ee,ye,le[ke].data):t.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+ke,0,be,le[ke].width,le[ke].height,0,Ee,ye,le[ke].data);for(let wt=0;wt<lt.length;wt++){let ri=lt[wt].image[ke].image;Ye?ve&&t.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+ke,wt+1,0,0,ri.width,ri.height,Ee,ye,ri.data):t.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+ke,wt+1,be,ri.width,ri.height,0,Ee,ye,ri.data)}}else{Ye?ve&&t.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+ke,0,0,0,Ee,ye,le[ke]):t.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+ke,0,be,Ee,ye,le[ke]);for(let wt=0;wt<lt.length;wt++){let Ht=lt[wt];Ye?ve&&t.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+ke,wt+1,0,0,Ee,ye,Ht.image[ke]):t.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+ke,wt+1,be,Ee,ye,Ht.image[ke])}}}w(y)&&y.mipmapsAutoUpdate===!0&&S(i.TEXTURE_CUBE_MAP),Me.__version=ce.version,y.onUpdate&&y.onUpdate(y)}A.__version=y.version}function xe(A,y,W,me,ce,Me){let Te=r.convert(W.format,W.colorSpace),re=r.convert(W.type),ae=T(W.internalFormat,Te,re,W.normalized,W.colorSpace),we=n.get(y),I=n.get(W);if(I.__renderTarget=y,!we.__hasExternalTextures){let le=Math.max(1,y.width>>Me),ne=Math.max(1,y.height>>Me);ce===i.TEXTURE_3D||ce===i.TEXTURE_2D_ARRAY?t.texImage3D(ce,Me,ae,le,ne,y.depth,0,Te,re,null):t.texImage2D(ce,Me,ae,le,ne,0,Te,re,null)}t.bindFramebuffer(i.FRAMEBUFFER,A),Se(y)?o.framebufferTexture2DMultisampleEXT(i.FRAMEBUFFER,me,ce,I.__webglTexture,0,St(y)):(ce===i.TEXTURE_2D||ce>=i.TEXTURE_CUBE_MAP_POSITIVE_X&&ce<=i.TEXTURE_CUBE_MAP_NEGATIVE_Z)&&i.framebufferTexture2D(i.FRAMEBUFFER,me,ce,I.__webglTexture,Me),t.bindFramebuffer(i.FRAMEBUFFER,null)}function Qe(A,y,W){if(i.bindRenderbuffer(i.RENDERBUFFER,A),y.depthBuffer){let me=y.depthTexture,ce=me&&me.isDepthTexture?me.type:null,Me=x(y.stencilBuffer,ce),Te=y.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT;Se(y)?o.renderbufferStorageMultisampleEXT(i.RENDERBUFFER,St(y),Me,y.width,y.height):W?i.renderbufferStorageMultisample(i.RENDERBUFFER,St(y),Me,y.width,y.height):i.renderbufferStorage(i.RENDERBUFFER,Me,y.width,y.height),i.framebufferRenderbuffer(i.FRAMEBUFFER,Te,i.RENDERBUFFER,A)}else{let me=y.textures;for(let ce=0;ce<me.length;ce++){let Me=me[ce],Te=r.convert(Me.format,Me.colorSpace),re=r.convert(Me.type),ae=T(Me.internalFormat,Te,re,Me.normalized,Me.colorSpace);Se(y)?o.renderbufferStorageMultisampleEXT(i.RENDERBUFFER,St(y),ae,y.width,y.height):W?i.renderbufferStorageMultisample(i.RENDERBUFFER,St(y),ae,y.width,y.height):i.renderbufferStorage(i.RENDERBUFFER,ae,y.width,y.height)}}i.bindRenderbuffer(i.RENDERBUFFER,null)}function Be(A,y,W){let me=y.isWebGLCubeRenderTarget===!0;if(t.bindFramebuffer(i.FRAMEBUFFER,A),!(y.depthTexture&&y.depthTexture.isDepthTexture))throw new Error("THREE.WebGLTextures: renderTarget.depthTexture must be an instance of THREE.DepthTexture.");let ce=n.get(y.depthTexture);ce.__renderTarget=y;let Me=me?y.depthTexture.image[0]:y.depthTexture.image;(!ce.__webglTexture||Me.width!==y.width||Me.height!==y.height)&&(Me.width=y.width,Me.height=y.height,y.depthTexture.needsUpdate=!0),me?ie(y.depthTexture,0):de(y.depthTexture,0);let Te=ce.__webglTexture,re=St(y),ae=me?i.TEXTURE_CUBE_MAP_POSITIVE_X+W:i.TEXTURE_2D,we=y.depthTexture.format===ii?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT;if(y.depthTexture.format===jn)Se(y)?o.framebufferTexture2DMultisampleEXT(i.FRAMEBUFFER,we,ae,Te,0,re):i.framebufferTexture2D(i.FRAMEBUFFER,we,ae,Te,0);else if(y.depthTexture.format===ii)Se(y)?o.framebufferTexture2DMultisampleEXT(i.FRAMEBUFFER,we,ae,Te,0,re):i.framebufferTexture2D(i.FRAMEBUFFER,we,ae,Te,0);else throw new Error("THREE.WebGLTextures: Unknown depthTexture format.")}function et(A){let y=n.get(A),W=A.isWebGLCubeRenderTarget===!0;if(y.__boundDepthTexture!==A.depthTexture){let me=A.depthTexture;if(y.__depthDisposeCallback&&y.__depthDisposeCallback(),me){let ce=()=>{delete y.__boundDepthTexture,delete y.__depthDisposeCallback,me.removeEventListener("dispose",ce)};me.addEventListener("dispose",ce),y.__depthDisposeCallback=ce}y.__boundDepthTexture=me}if(A.depthTexture&&!y.__autoAllocateDepthBuffer)if(W)for(let me=0;me<6;me++)Be(y.__webglFramebuffer[me],A,me);else A.texture.mipmaps.length>0?Be(y.__webglFramebuffer[0],A,0):Be(y.__webglFramebuffer,A,0);else if(W){y.__webglDepthbuffer=[];for(let me=0;me<6;me++)if(t.bindFramebuffer(i.FRAMEBUFFER,y.__webglFramebuffer[me]),y.__webglDepthbuffer[me]===void 0)y.__webglDepthbuffer[me]=i.createRenderbuffer(),Qe(y.__webglDepthbuffer[me],A,!1);else{let ce=A.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT,Me=y.__webglDepthbuffer[me];i.bindRenderbuffer(i.RENDERBUFFER,Me),i.framebufferRenderbuffer(i.FRAMEBUFFER,ce,i.RENDERBUFFER,Me)}}else if(A.texture.mipmaps.length>0?t.bindFramebuffer(i.FRAMEBUFFER,y.__webglFramebuffer[0]):t.bindFramebuffer(i.FRAMEBUFFER,y.__webglFramebuffer),y.__webglDepthbuffer===void 0)y.__webglDepthbuffer=i.createRenderbuffer(),Qe(y.__webglDepthbuffer,A,!1);else{let ce=A.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT,Me=y.__webglDepthbuffer;i.bindRenderbuffer(i.RENDERBUFFER,Me),i.framebufferRenderbuffer(i.FRAMEBUFFER,ce,i.RENDERBUFFER,Me)}t.bindFramebuffer(i.FRAMEBUFFER,null)}function tt(A,y,W){let me=n.get(A);y!==void 0&&xe(me.__webglFramebuffer,A,A.texture,i.COLOR_ATTACHMENT0,i.TEXTURE_2D,0),W!==void 0&&et(A)}function dt(A){let y=A.texture,W=n.get(A),me=n.get(y);A.addEventListener("dispose",D),N(A);let ce=A.textures,Me=A.isWebGLCubeRenderTarget===!0,Te=ce.length>1;if(Te||(me.__webglTexture===void 0&&(me.__webglTexture=i.createTexture()),me.__version=y.version,a.memory.textures++),Me){W.__webglFramebuffer=[];for(let re=0;re<6;re++)if(y.mipmaps.length>0){W.__webglFramebuffer[re]=[];for(let ae=0;ae<y.mipmaps.length;ae++)W.__webglFramebuffer[re][ae]=i.createFramebuffer()}else W.__webglFramebuffer[re]=i.createFramebuffer()}else{if(y.mipmaps.length>0){W.__webglFramebuffer=[];for(let re=0;re<y.mipmaps.length;re++)W.__webglFramebuffer[re]=i.createFramebuffer()}else W.__webglFramebuffer=i.createFramebuffer();if(Te)for(let re=0,ae=ce.length;re<ae;re++){let we=n.get(ce[re]);we.__webglTexture===void 0&&(we.__webglTexture=i.createTexture(),a.memory.textures++)}if(A.samples>0&&Se(A)===!1){W.__webglMultisampledFramebuffer=i.createFramebuffer(),W.__webglColorRenderbuffer=[],t.bindFramebuffer(i.FRAMEBUFFER,W.__webglMultisampledFramebuffer);for(let re=0;re<ce.length;re++){let ae=ce[re];W.__webglColorRenderbuffer[re]=i.createRenderbuffer(),i.bindRenderbuffer(i.RENDERBUFFER,W.__webglColorRenderbuffer[re]);let we=r.convert(ae.format,ae.colorSpace),I=r.convert(ae.type),le=T(ae.internalFormat,we,I,ae.normalized,ae.colorSpace,A.isXRRenderTarget===!0),ne=St(A);i.renderbufferStorageMultisample(i.RENDERBUFFER,ne,le,A.width,A.height),i.framebufferRenderbuffer(i.FRAMEBUFFER,i.COLOR_ATTACHMENT0+re,i.RENDERBUFFER,W.__webglColorRenderbuffer[re])}i.bindRenderbuffer(i.RENDERBUFFER,null),A.depthBuffer&&(W.__webglDepthRenderbuffer=i.createRenderbuffer(),Qe(W.__webglDepthRenderbuffer,A,!0)),t.bindFramebuffer(i.FRAMEBUFFER,null)}}if(Me){t.bindTexture(i.TEXTURE_CUBE_MAP,me.__webglTexture),Ne(i.TEXTURE_CUBE_MAP,y);for(let re=0;re<6;re++)if(y.mipmaps.length>0)for(let ae=0;ae<y.mipmaps.length;ae++)xe(W.__webglFramebuffer[re][ae],A,y,i.COLOR_ATTACHMENT0,i.TEXTURE_CUBE_MAP_POSITIVE_X+re,ae);else xe(W.__webglFramebuffer[re],A,y,i.COLOR_ATTACHMENT0,i.TEXTURE_CUBE_MAP_POSITIVE_X+re,0);w(y)?S(i.TEXTURE_CUBE_MAP):y.mipmaps.length>0&&i.texParameteri(i.TEXTURE_CUBE_MAP,i.TEXTURE_MAX_LEVEL,y.mipmaps.length-1),t.unbindTexture()}else if(Te){for(let re=0,ae=ce.length;re<ae;re++){let we=ce[re],I=n.get(we),le=i.TEXTURE_2D;(A.isWebGL3DRenderTarget||A.isWebGLArrayRenderTarget)&&(le=A.isWebGL3DRenderTarget?i.TEXTURE_3D:i.TEXTURE_2D_ARRAY),t.bindTexture(le,I.__webglTexture),Ne(le,we),xe(W.__webglFramebuffer,A,we,i.COLOR_ATTACHMENT0+re,le,0),w(we)&&S(le)}t.unbindTexture()}else{let re=i.TEXTURE_2D;if((A.isWebGL3DRenderTarget||A.isWebGLArrayRenderTarget)&&(re=A.isWebGL3DRenderTarget?i.TEXTURE_3D:i.TEXTURE_2D_ARRAY),t.bindTexture(re,me.__webglTexture),Ne(re,y),y.mipmaps.length>0)for(let ae=0;ae<y.mipmaps.length;ae++)xe(W.__webglFramebuffer[ae],A,y,i.COLOR_ATTACHMENT0,re,ae);else xe(W.__webglFramebuffer,A,y,i.COLOR_ATTACHMENT0,re,0);w(y)?S(re):y.mipmaps.length>0&&i.texParameteri(re,i.TEXTURE_MAX_LEVEL,y.mipmaps.length-1),t.unbindTexture()}A.depthBuffer&&et(A)}function k(A){let y=A.textures;for(let W=0,me=y.length;W<me;W++){let ce=y[W];if(w(ce)&&ce.mipmapsAutoUpdate===!0){let Me=E(A),Te=n.get(ce).__webglTexture;t.bindTexture(Me,Te),S(Me),t.unbindTexture()}}}let It=[];function ot(A){if(A.samples>0){if(Se(A)===!1){let y=A.textures,W=A.width,me=A.height,ce=i.COLOR_BUFFER_BIT,Me=A.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT,Te=n.get(A),re=y.length>1;if(re)for(let we=0;we<y.length;we++)t.bindFramebuffer(i.FRAMEBUFFER,Te.__webglMultisampledFramebuffer),i.framebufferRenderbuffer(i.FRAMEBUFFER,i.COLOR_ATTACHMENT0+we,i.RENDERBUFFER,null),t.bindFramebuffer(i.FRAMEBUFFER,Te.__webglFramebuffer),i.framebufferTexture2D(i.DRAW_FRAMEBUFFER,i.COLOR_ATTACHMENT0+we,i.TEXTURE_2D,null,0);t.bindFramebuffer(i.READ_FRAMEBUFFER,Te.__webglMultisampledFramebuffer),A.texture.mipmaps.length>0?t.bindFramebuffer(i.DRAW_FRAMEBUFFER,Te.__webglFramebuffer[0]):t.bindFramebuffer(i.DRAW_FRAMEBUFFER,Te.__webglFramebuffer);for(let we=0;we<y.length;we++){if(A.resolveDepthBuffer&&(A.depthBuffer&&(ce|=i.DEPTH_BUFFER_BIT),A.stencilBuffer&&A.resolveStencilBuffer&&(ce|=i.STENCIL_BUFFER_BIT)),re){i.framebufferRenderbuffer(i.READ_FRAMEBUFFER,i.COLOR_ATTACHMENT0,i.RENDERBUFFER,Te.__webglColorRenderbuffer[we]);let I=n.get(y[we]).__webglTexture;i.framebufferTexture2D(i.DRAW_FRAMEBUFFER,i.COLOR_ATTACHMENT0,i.TEXTURE_2D,I,0)}i.blitFramebuffer(0,0,W,me,0,0,W,me,ce,i.NEAREST),l===!0&&(It.length=0,It.push(i.COLOR_ATTACHMENT0+we),A.depthBuffer&&A.storeMultisampledDepthBuffer===!1&&It.push(Me),i.invalidateFramebuffer(i.READ_FRAMEBUFFER,It))}if(t.bindFramebuffer(i.READ_FRAMEBUFFER,null),t.bindFramebuffer(i.DRAW_FRAMEBUFFER,null),re)for(let we=0;we<y.length;we++){t.bindFramebuffer(i.FRAMEBUFFER,Te.__webglMultisampledFramebuffer),i.framebufferRenderbuffer(i.FRAMEBUFFER,i.COLOR_ATTACHMENT0+we,i.RENDERBUFFER,Te.__webglColorRenderbuffer[we]);let I=n.get(y[we]).__webglTexture;t.bindFramebuffer(i.FRAMEBUFFER,Te.__webglFramebuffer),i.framebufferTexture2D(i.DRAW_FRAMEBUFFER,i.COLOR_ATTACHMENT0+we,i.TEXTURE_2D,I,0)}t.bindFramebuffer(i.DRAW_FRAMEBUFFER,Te.__webglMultisampledFramebuffer)}else if(A.depthBuffer&&A.storeMultisampledDepthBuffer===!1&&l){let y=A.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT;i.invalidateFramebuffer(i.DRAW_FRAMEBUFFER,[y])}}}function St(A){return Math.min(s.maxSamples,A.samples)}function Se(A){let y=n.get(A);return A.samples>0&&e.has("WEBGL_multisampled_render_to_texture")===!0&&y.__useRenderToTexture!==!1}function Et(A){let y=a.render.frame;h.get(A)!==y&&(h.set(A,y),A.update())}function qe(A,y){let W=A.colorSpace,me=A.format,ce=A.type;return A.isCompressedTexture===!0||A.isVideoTexture===!0||W!==Hs&&W!==si&&(gt.getTransfer(W)===bt?(me!==kn||ce!==fn)&&Je("WebGLTextures: sRGB encoded textures have to use RGBAFormat and UnsignedByteType."):je("WebGLTextures: Unsupported texture color space:",W)),y}function $e(A){return typeof HTMLImageElement<"u"&&A instanceof HTMLImageElement?(c.width=A.naturalWidth||A.width,c.height=A.naturalHeight||A.height):typeof VideoFrame<"u"&&A instanceof VideoFrame?(c.width=A.displayWidth,c.height=A.displayHeight):(c.width=A.width,c.height=A.height),c}this.allocateTextureUnit=oe,this.resetTextureUnits=ee,this.getTextureUnits=$,this.setTextureUnits=Y,this.setTexture2D=de,this.setTexture2DArray=Q,this.setTexture3D=te,this.setTextureCube=ie,this.rebindTextures=tt,this.setupRenderTarget=dt,this.updateRenderTargetMipmap=k,this.updateMultisampleRenderTarget=ot,this.setupDepthRenderbuffer=et,this.setupFrameBufferTexture=xe,this.useMultisampledRTT=Se,this.dispose=F}function Pv(i,e){function t(n,s=si){let r,a=gt.getTransfer(s);if(n===fn)return i.UNSIGNED_BYTE;if(n===fo)return i.UNSIGNED_SHORT_4_4_4_4;if(n===po)return i.UNSIGNED_SHORT_5_5_5_1;if(n===mc)return i.UNSIGNED_INT_5_9_9_9_REV;if(n===gc)return i.UNSIGNED_INT_10F_11F_11F_REV;if(n===fc)return i.BYTE;if(n===pc)return i.SHORT;if(n===Ss)return i.UNSIGNED_SHORT;if(n===uo)return i.INT;if(n===In)return i.UNSIGNED_INT;if(n===Nn)return i.FLOAT;if(n===Ln)return i.HALF_FLOAT;if(n===xc)return i.ALPHA;if(n===vc)return i.RGB;if(n===kn)return i.RGBA;if(n===jn)return i.DEPTH_COMPONENT;if(n===ii)return i.DEPTH_STENCIL;if(n===_c)return i.RED;if(n===mo)return i.RED_INTEGER;if(n===vi)return i.RG;if(n===go)return i.RG_INTEGER;if(n===xo)return i.RGBA_INTEGER;if(n===br||n===Sr||n===wr||n===Er)if(a===bt)if(r=e.get("WEBGL_compressed_texture_s3tc_srgb"),r!==null){if(n===br)return r.COMPRESSED_SRGB_S3TC_DXT1_EXT;if(n===Sr)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT1_EXT;if(n===wr)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT3_EXT;if(n===Er)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT}else return null;else if(r=e.get("WEBGL_compressed_texture_s3tc"),r!==null){if(n===br)return r.COMPRESSED_RGB_S3TC_DXT1_EXT;if(n===Sr)return r.COMPRESSED_RGBA_S3TC_DXT1_EXT;if(n===wr)return r.COMPRESSED_RGBA_S3TC_DXT3_EXT;if(n===Er)return r.COMPRESSED_RGBA_S3TC_DXT5_EXT}else return null;if(n===vo||n===_o||n===yo||n===Mo)if(r=e.get("WEBGL_compressed_texture_pvrtc"),r!==null){if(n===vo)return r.COMPRESSED_RGB_PVRTC_4BPPV1_IMG;if(n===_o)return r.COMPRESSED_RGB_PVRTC_2BPPV1_IMG;if(n===yo)return r.COMPRESSED_RGBA_PVRTC_4BPPV1_IMG;if(n===Mo)return r.COMPRESSED_RGBA_PVRTC_2BPPV1_IMG}else return null;if(n===bo||n===So||n===wo||n===Eo||n===Ao||n===Ar||n===To)if(r=e.get("WEBGL_compressed_texture_etc"),r!==null){if(n===bo||n===So)return a===bt?r.COMPRESSED_SRGB8_ETC2:r.COMPRESSED_RGB8_ETC2;if(n===wo)return a===bt?r.COMPRESSED_SRGB8_ALPHA8_ETC2_EAC:r.COMPRESSED_RGBA8_ETC2_EAC;if(n===Eo)return r.COMPRESSED_R11_EAC;if(n===Ao)return r.COMPRESSED_SIGNED_R11_EAC;if(n===Ar)return r.COMPRESSED_RG11_EAC;if(n===To)return r.COMPRESSED_SIGNED_RG11_EAC}else return null;if(n===Co||n===Ro||n===Po||n===Io||n===No||n===Lo||n===ko||n===Do||n===Uo||n===Fo||n===Oo||n===Bo||n===zo||n===Vo)if(r=e.get("WEBGL_compressed_texture_astc"),r!==null){if(n===Co)return a===bt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR:r.COMPRESSED_RGBA_ASTC_4x4_KHR;if(n===Ro)return a===bt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_5x4_KHR:r.COMPRESSED_RGBA_ASTC_5x4_KHR;if(n===Po)return a===bt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_5x5_KHR:r.COMPRESSED_RGBA_ASTC_5x5_KHR;if(n===Io)return a===bt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_6x5_KHR:r.COMPRESSED_RGBA_ASTC_6x5_KHR;if(n===No)return a===bt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_6x6_KHR:r.COMPRESSED_RGBA_ASTC_6x6_KHR;if(n===Lo)return a===bt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x5_KHR:r.COMPRESSED_RGBA_ASTC_8x5_KHR;if(n===ko)return a===bt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x6_KHR:r.COMPRESSED_RGBA_ASTC_8x6_KHR;if(n===Do)return a===bt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x8_KHR:r.COMPRESSED_RGBA_ASTC_8x8_KHR;if(n===Uo)return a===bt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x5_KHR:r.COMPRESSED_RGBA_ASTC_10x5_KHR;if(n===Fo)return a===bt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x6_KHR:r.COMPRESSED_RGBA_ASTC_10x6_KHR;if(n===Oo)return a===bt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x8_KHR:r.COMPRESSED_RGBA_ASTC_10x8_KHR;if(n===Bo)return a===bt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x10_KHR:r.COMPRESSED_RGBA_ASTC_10x10_KHR;if(n===zo)return a===bt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_12x10_KHR:r.COMPRESSED_RGBA_ASTC_12x10_KHR;if(n===Vo)return a===bt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_12x12_KHR:r.COMPRESSED_RGBA_ASTC_12x12_KHR}else return null;if(n===Go||n===Ho||n===Wo)if(r=e.get("EXT_texture_compression_bptc"),r!==null){if(n===Go)return a===bt?r.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT:r.COMPRESSED_RGBA_BPTC_UNORM_EXT;if(n===Ho)return r.COMPRESSED_RGB_BPTC_SIGNED_FLOAT_EXT;if(n===Wo)return r.COMPRESSED_RGB_BPTC_UNSIGNED_FLOAT_EXT}else return null;if(n===Xo||n===qo||n===Tr||n===Yo)if(r=e.get("EXT_texture_compression_rgtc"),r!==null){if(n===Xo)return r.COMPRESSED_RED_RGTC1_EXT;if(n===qo)return r.COMPRESSED_SIGNED_RED_RGTC1_EXT;if(n===Tr)return r.COMPRESSED_RED_GREEN_RGTC2_EXT;if(n===Yo)return r.COMPRESSED_SIGNED_RED_GREEN_RGTC2_EXT}else return null;return n===Fi?i.UNSIGNED_INT_24_8:i[n]!==void 0?i[n]:null}return{convert:t}}var Iv=`
void main() {

	gl_Position = vec4( position, 1.0 );

}`,Nv=`
uniform sampler2DArray depthColor;
uniform float depthWidth;
uniform float depthHeight;

void main() {

	vec2 coord = vec2( gl_FragCoord.x / depthWidth, gl_FragCoord.y / depthHeight );

	if ( coord.x >= 1.0 ) {

		gl_FragDepth = texture( depthColor, vec3( coord.x - 1.0, coord.y, 1 ) ).r;

	} else {

		gl_FragDepth = texture( depthColor, vec3( coord.x, coord.y, 0 ) ).r;

	}

}`,zc=class{constructor(){this.texture=null,this.mesh=null,this.depthNear=0,this.depthFar=0}init(e,t){if(this.texture===null){let n=new er(e.texture);(e.depthNear!==t.depthNear||e.depthFar!==t.depthFar)&&(this.depthNear=e.depthNear,this.depthFar=e.depthFar),this.texture=n}}getMesh(e){if(this.texture!==null&&this.mesh===null){let t=e.cameras[0].viewport,n=new zn({vertexShader:Iv,fragmentShader:Nv,uniforms:{depthColor:{value:this.texture},depthWidth:{value:t.z},depthHeight:{value:t.w}}});this.mesh=new dn(new dr(20,20),n)}return this.mesh}reset(){this.texture=null,this.mesh=null}getDepthTexture(){return this.texture}},Vc=class extends Fn{constructor(e,t){super();let n=this,s=null,r=1,a=null,o="local-floor",l=1,c=null,h=null,f=null,d=null,u=null,p=null,_=typeof XRWebGLBinding<"u",m=new zc,g={},b=t.getContextAttributes(),w=null,S=null,E=[],T=[],x=new Ie,v=null,N=null,C=new rn;C.viewport=new Lt;let R=new rn;R.viewport=new Lt;let D=[C,R],H=new oo,P=null,F=null;this.cameraAutoUpdate=!0,this.enabled=!1,this.isPresenting=!1,this.getController=function(V){let de=E[V];return de===void 0&&(de=new hs,E[V]=de),de.getTargetRaySpace()},this.getControllerGrip=function(V){let de=E[V];return de===void 0&&(de=new hs,E[V]=de),de.getGripSpace()},this.getHand=function(V){let de=E[V];return de===void 0&&(de=new hs,E[V]=de),de.getHandSpace()};function q(V){let de=T.indexOf(V.inputSource);if(de===-1)return;let Q=E[de];Q!==void 0&&(Q.update(V.inputSource,V.frame,c||a),Q.dispatchEvent({type:V.type,data:V.inputSource}))}function G(){s.removeEventListener("select",q),s.removeEventListener("selectstart",q),s.removeEventListener("selectend",q),s.removeEventListener("squeeze",q),s.removeEventListener("squeezestart",q),s.removeEventListener("squeezeend",q),s.removeEventListener("end",G),s.removeEventListener("inputsourceschange",ue);for(let V=0;V<E.length;V++){let de=T[V];de!==null&&(T[V]=null,E[V].disconnect(de))}P=null,F=null,m.reset();for(let V in g)delete g[V];if(e.setRenderTarget(w),u=null,d=null,f=null,s=null,S=null,oe.stop(),n.isPresenting=!1,e.setPixelRatio(v),e.setSize(x.width,x.height,!1),N!==null){let V=N.camera;V.fov=N.fov,V.zoom=N.zoom,V.updateProjectionMatrix(),N=null}n.dispatchEvent({type:"sessionend"})}this.setFramebufferScaleFactor=function(V){r=V,n.isPresenting===!0&&Je("WebXRManager: Cannot change framebuffer scale while presenting.")},this.setReferenceSpaceType=function(V){o=V,n.isPresenting===!0&&Je("WebXRManager: Cannot change reference space type while presenting.")},this.getReferenceSpace=function(){return c||a},this.setReferenceSpace=function(V){c=V},this.getBaseLayer=function(){return d!==null?d:u},this.getBinding=function(){return f===null&&_&&(f=new XRWebGLBinding(s,t)),f},this.getFrame=function(){return p},this.getSession=function(){return s},this.setSession=async function(V){if(s=V,s!==null){if(w=e.getRenderTarget(),s.addEventListener("select",q),s.addEventListener("selectstart",q),s.addEventListener("selectend",q),s.addEventListener("squeeze",q),s.addEventListener("squeezestart",q),s.addEventListener("squeezeend",q),s.addEventListener("end",G),s.addEventListener("inputsourceschange",ue),b.xrCompatible!==!0&&await t.makeXRCompatible(),v=e.getPixelRatio(),e.getSize(x),_&&"createProjectionLayer"in XRWebGLBinding.prototype){let Q=null,te=null,ie=null;b.depth&&(ie=b.stencil?t.DEPTH24_STENCIL8:t.DEPTH_COMPONENT24,Q=b.stencil?ii:jn,te=b.stencil?Fi:In);let _e={colorFormat:t.RGBA8,depthFormat:ie,scaleFactor:r};f=this.getBinding(),d=f.createProjectionLayer(_e),s.updateRenderState({layers:[d]}),e.setPixelRatio(1),e.setSize(d.textureWidth,d.textureHeight,!1),S=new gn(d.textureWidth,d.textureHeight,{format:kn,type:fn,depthTexture:new ti(d.textureWidth,d.textureHeight,te,void 0,void 0,void 0,void 0,void 0,void 0,Q),stencilBuffer:b.stencil,colorSpace:e.outputColorSpace,samples:b.antialias?4:0,resolveDepthBuffer:d.ignoreDepthValues===!1,resolveStencilBuffer:d.ignoreDepthValues===!1,storeMultisampledDepthBuffer:d.ignoreDepthValues===!1,storeMultisampledStencilBuffer:d.ignoreDepthValues===!1})}else{let Q={antialias:b.antialias,alpha:!0,depth:b.depth,stencil:b.stencil,framebufferScaleFactor:r};u=new XRWebGLLayer(s,t,Q),s.updateRenderState({baseLayer:u}),e.setPixelRatio(1),e.setSize(u.framebufferWidth,u.framebufferHeight,!1),S=new gn(u.framebufferWidth,u.framebufferHeight,{format:kn,type:fn,colorSpace:e.outputColorSpace,stencilBuffer:b.stencil,resolveDepthBuffer:u.ignoreDepthValues===!1,resolveStencilBuffer:u.ignoreDepthValues===!1,storeMultisampledDepthBuffer:u.ignoreDepthValues===!1,storeMultisampledStencilBuffer:u.ignoreDepthValues===!1})}S.isXRRenderTarget=!0,this.setFoveation(l),c=null,a=await s.requestReferenceSpace(o),oe.setContext(s),oe.start(),n.isPresenting=!0,n.dispatchEvent({type:"sessionstart"})}},this.getEnvironmentBlendMode=function(){if(s!==null)return s.environmentBlendMode},this.getDepthTexture=function(){return m.getDepthTexture()};function ue(V){for(let de=0;de<V.removed.length;de++){let Q=V.removed[de],te=T.indexOf(Q);te>=0&&(T[te]=null,E[te].disconnect(Q))}for(let de=0;de<V.added.length;de++){let Q=V.added[de],te=T.indexOf(Q);if(te===-1){for(let _e=0;_e<E.length;_e++)if(_e>=T.length){T.push(Q),te=_e;break}else if(T[_e]===null){T[_e]=Q,te=_e;break}if(te===-1)break}let ie=E[te];ie&&ie.connect(Q)}}function z(V,de){de===null?V.matrixWorld.copy(V.matrix):V.matrixWorld.multiplyMatrices(de.matrixWorld,V.matrix),V.matrixWorldInverse.copy(V.matrixWorld).invert()}this.updateCamera=function(V){if(s===null)return;let de=V.near,Q=V.far;m.texture!==null&&(m.depthNear>0&&(de=m.depthNear),m.depthFar>0&&(Q=m.depthFar)),H.near=R.near=C.near=de,H.far=R.far=C.far=Q,(P!==H.near||F!==H.far)&&(s.updateRenderState({depthNear:H.near,depthFar:H.far}),P=H.near,F=H.far),H.layers.mask=V.layers.mask|6,C.layers.mask=H.layers.mask&-5,R.layers.mask=H.layers.mask&-3;let te=V.parent,ie=H.cameras;z(H,te);for(let _e=0;_e<ie.length;_e++)z(ie[_e],te);H.projectionMatrix.copy(C.projectionMatrix),H.projectionMatrixInverse.copy(C.projectionMatrixInverse),N===null&&V.isPerspectiveCamera&&(N={camera:V,fov:V.fov,zoom:V.zoom}),ee(V,H,te)};function ee(V,de,Q){Q===null?V.matrix.copy(de.matrixWorld):(V.matrix.copy(Q.matrixWorld),V.matrix.invert(),V.matrix.multiply(de.matrixWorld)),V.matrix.decompose(V.position,V.quaternion,V.scale),V.updateMatrixWorld(!0),V.projectionMatrix.copy(de.projectionMatrix),V.projectionMatrixInverse.copy(de.projectionMatrixInverse),V.isPerspectiveCamera&&(V.fov=Ia*2*Math.atan(1/V.projectionMatrix.elements[5]),V.zoom=1)}this.getCamera=function(){return H},this.getFoveation=function(){if(!(d===null&&u===null))return l},this.setFoveation=function(V){l=V,d!==null&&(d.fixedFoveation=V),u!==null&&u.fixedFoveation!==void 0&&(u.fixedFoveation=V)},this.hasDepthSensing=function(){return m.texture!==null},this.getDepthSensingMesh=function(){return m.getMesh(H)},this.getCameraTexture=function(V){return g[V]};let $=null;function Y(V,de){if(h=de.getViewerPose(c||a),p=de,h!==null){let Q=h.views;u!==null&&(e.setRenderTargetFramebuffer(S,u.framebuffer),e.setRenderTarget(S));let te=!1;Q.length!==H.cameras.length&&(H.cameras.length=0,te=!0);for(let ze=0;ze<Q.length;ze++){let Ne=Q[ze],Ke=null;if(u!==null)Ke=u.getViewport(Ne);else{let ge=f.getViewSubImage(d,Ne);Ke=ge.viewport,ze===0&&(e.setRenderTargetTextures(S,ge.colorTexture,ge.depthStencilTexture),e.setRenderTarget(S))}let se=D[ze];se===void 0&&(se=new rn,se.layers.enable(ze),se.viewport=new Lt,D[ze]=se),se.matrix.fromArray(Ne.transform.matrix),se.matrix.decompose(se.position,se.quaternion,se.scale),se.projectionMatrix.fromArray(Ne.projectionMatrix),se.projectionMatrixInverse.copy(se.projectionMatrix).invert(),se.viewport.set(Ke.x,Ke.y,Ke.width,Ke.height),ze===0&&(H.matrix.copy(se.matrix),H.matrix.decompose(H.position,H.quaternion,H.scale)),te===!0&&H.cameras.push(se)}let ie=s.enabledFeatures;if(ie&&ie.includes("depth-sensing")&&s.depthUsage=="gpu-optimized"&&_){f=n.getBinding();let ze=f.getDepthInformation(Q[0]);ze&&ze.isValid&&ze.texture&&m.init(ze,s.renderState)}if(ie&&ie.includes("camera-access")&&_){e.state.unbindTexture(),f=n.getBinding();for(let ze=0;ze<Q.length;ze++){let Ne=Q[ze].camera;if(Ne){let Ke=g[Ne];Ke||(Ke=new er,g[Ne]=Ke);let se=f.getCameraImage(Ne);Ke.sourceTexture=se}}}}for(let Q=0;Q<E.length;Q++){let te=T[Q],ie=E[Q];te!==null&&ie!==void 0&&ie.update(te,de,c||a)}$&&$(V,de),de.detectedPlanes&&n.dispatchEvent({type:"planesdetected",data:de}),p=null}let oe=new fd;oe.setAnimationLoop(Y),this.setAnimationLoop=function(V){$=V},this.dispose=function(){}}},Lv=new At,Sd=new it;Sd.set(-1,0,0,0,1,0,0,0,1);function kv(i,e){function t(m,g){m.matrixAutoUpdate===!0&&m.updateMatrix(),g.value.copy(m.matrix)}function n(m,g){g.color.getRGB(m.fogColor.value,Cc(i)),g.isFog?(m.fogNear.value=g.near,m.fogFar.value=g.far):g.isFogExp2&&(m.fogDensity.value=g.density)}function s(m,g,b,w,S){g.isNodeMaterial?g.uniformsNeedUpdate=!1:g.isMeshBasicMaterial?r(m,g):g.isMeshLambertMaterial?(r(m,g),g.envMap&&(m.envMapIntensity.value=g.envMapIntensity)):g.isMeshToonMaterial?(r(m,g),f(m,g)):g.isMeshPhongMaterial?(r(m,g),h(m,g),g.envMap&&(m.envMapIntensity.value=g.envMapIntensity)):g.isMeshStandardMaterial?(r(m,g),d(m,g),g.isMeshPhysicalMaterial&&u(m,g,S)):g.isMeshMatcapMaterial?(r(m,g),p(m,g)):g.isMeshDepthMaterial?r(m,g):g.isMeshDistanceMaterial?(r(m,g),_(m,g)):g.isMeshNormalMaterial?r(m,g):g.isLineBasicMaterial?(a(m,g),g.isLineDashedMaterial&&o(m,g)):g.isPointsMaterial?l(m,g,b,w):g.isSpriteMaterial?c(m,g):g.isShadowMaterial?(m.color.value.copy(g.color),m.opacity.value=g.opacity):g.isShaderMaterial&&(g.uniformsNeedUpdate=!1)}function r(m,g){m.opacity.value=g.opacity,g.color&&m.diffuse.value.copy(g.color),g.emissive&&m.emissive.value.copy(g.emissive).multiplyScalar(g.emissiveIntensity),g.map&&(m.map.value=g.map,t(g.map,m.mapTransform)),g.alphaMap&&(m.alphaMap.value=g.alphaMap,t(g.alphaMap,m.alphaMapTransform)),g.bumpMap&&(m.bumpMap.value=g.bumpMap,t(g.bumpMap,m.bumpMapTransform),m.bumpScale.value=g.bumpScale,g.side===ln&&(m.bumpScale.value*=-1)),g.normalMap&&(m.normalMap.value=g.normalMap,t(g.normalMap,m.normalMapTransform),m.normalScale.value.copy(g.normalScale),g.side===ln&&m.normalScale.value.negate()),g.displacementMap&&(m.displacementMap.value=g.displacementMap,t(g.displacementMap,m.displacementMapTransform),m.displacementScale.value=g.displacementScale,m.displacementBias.value=g.displacementBias),g.emissiveMap&&(m.emissiveMap.value=g.emissiveMap,t(g.emissiveMap,m.emissiveMapTransform)),g.specularMap&&(m.specularMap.value=g.specularMap,t(g.specularMap,m.specularMapTransform)),g.alphaTest>0&&(m.alphaTest.value=g.alphaTest);let b=e.get(g),w=b.envMap,S=b.envMapRotation;w&&(m.envMap.value=w,m.envMapRotation.value.setFromMatrix4(Lv.makeRotationFromEuler(S)).transpose(),w.isCubeTexture&&w.isRenderTargetTexture===!1&&m.envMapRotation.value.premultiply(Sd),m.reflectivity.value=g.reflectivity,m.ior.value=g.ior,m.refractionRatio.value=g.refractionRatio),g.lightMap&&(m.lightMap.value=g.lightMap,m.lightMapIntensity.value=g.lightMapIntensity,t(g.lightMap,m.lightMapTransform)),g.aoMap&&(m.aoMap.value=g.aoMap,m.aoMapIntensity.value=g.aoMapIntensity,t(g.aoMap,m.aoMapTransform))}function a(m,g){m.diffuse.value.copy(g.color),m.opacity.value=g.opacity,g.map&&(m.map.value=g.map,t(g.map,m.mapTransform))}function o(m,g){m.dashSize.value=g.dashSize,m.totalSize.value=g.dashSize+g.gapSize,m.scale.value=g.scale}function l(m,g,b,w){m.diffuse.value.copy(g.color),m.opacity.value=g.opacity,m.size.value=g.size*b,m.scale.value=w*.5,g.map&&(m.map.value=g.map,t(g.map,m.uvTransform)),g.alphaMap&&(m.alphaMap.value=g.alphaMap,t(g.alphaMap,m.alphaMapTransform)),g.alphaTest>0&&(m.alphaTest.value=g.alphaTest)}function c(m,g){m.diffuse.value.copy(g.color),m.opacity.value=g.opacity,m.rotation.value=g.rotation,g.map&&(m.map.value=g.map,t(g.map,m.mapTransform)),g.alphaMap&&(m.alphaMap.value=g.alphaMap,t(g.alphaMap,m.alphaMapTransform)),g.alphaTest>0&&(m.alphaTest.value=g.alphaTest)}function h(m,g){m.specular.value.copy(g.specular),m.shininess.value=Math.max(g.shininess,1e-4)}function f(m,g){g.gradientMap&&(m.gradientMap.value=g.gradientMap)}function d(m,g){m.metalness.value=g.metalness,g.metalnessMap&&(m.metalnessMap.value=g.metalnessMap,t(g.metalnessMap,m.metalnessMapTransform)),m.roughness.value=g.roughness,g.roughnessMap&&(m.roughnessMap.value=g.roughnessMap,t(g.roughnessMap,m.roughnessMapTransform)),g.envMap&&(m.envMapIntensity.value=g.envMapIntensity)}function u(m,g,b){m.ior.value=g.ior,g.diffuseRoughness>0&&(m.diffuseRoughness.value=g.diffuseRoughness,g.diffuseRoughnessMap&&(m.diffuseRoughnessMap.value=g.diffuseRoughnessMap,t(g.diffuseRoughnessMap,m.diffuseRoughnessMapTransform))),g.sheen>0&&(m.sheenColor.value.copy(g.sheenColor).multiplyScalar(g.sheen),m.sheenRoughness.value=g.sheenRoughness,g.sheenColorMap&&(m.sheenColorMap.value=g.sheenColorMap,t(g.sheenColorMap,m.sheenColorMapTransform)),g.sheenRoughnessMap&&(m.sheenRoughnessMap.value=g.sheenRoughnessMap,t(g.sheenRoughnessMap,m.sheenRoughnessMapTransform))),g.clearcoat>0&&(m.clearcoat.value=g.clearcoat,m.clearcoatRoughness.value=g.clearcoatRoughness,g.clearcoatMap&&(m.clearcoatMap.value=g.clearcoatMap,t(g.clearcoatMap,m.clearcoatMapTransform)),g.clearcoatRoughnessMap&&(m.clearcoatRoughnessMap.value=g.clearcoatRoughnessMap,t(g.clearcoatRoughnessMap,m.clearcoatRoughnessMapTransform)),g.clearcoatNormalMap&&(m.clearcoatNormalMap.value=g.clearcoatNormalMap,t(g.clearcoatNormalMap,m.clearcoatNormalMapTransform),m.clearcoatNormalScale.value.copy(g.clearcoatNormalScale),g.side===ln&&m.clearcoatNormalScale.value.negate())),g.dispersion>0&&(m.dispersion.value=g.dispersion),g.retroreflectivity>0&&(m.retroreflectivity.value=g.retroreflectivity),g.iridescence>0&&(m.iridescence.value=g.iridescence,m.iridescenceIOR.value=g.iridescenceIOR,m.iridescenceThicknessMinimum.value=g.iridescenceThicknessMinimum,m.iridescenceThicknessMaximum.value=g.iridescenceThicknessMaximum,g.iridescenceMap&&(m.iridescenceMap.value=g.iridescenceMap,t(g.iridescenceMap,m.iridescenceMapTransform)),g.iridescenceThicknessMap&&(m.iridescenceThicknessMap.value=g.iridescenceThicknessMap,t(g.iridescenceThicknessMap,m.iridescenceThicknessMapTransform))),g.transmission>0&&(m.transmission.value=g.transmission,m.transmissionSamplerMap.value=b.texture,m.transmissionSamplerSize.value.set(b.width,b.height),g.transmissionMap&&(m.transmissionMap.value=g.transmissionMap,t(g.transmissionMap,m.transmissionMapTransform)),m.thickness.value=g.thickness,g.thicknessMap&&(m.thicknessMap.value=g.thicknessMap,t(g.thicknessMap,m.thicknessMapTransform)),m.attenuationDistance.value=g.attenuationDistance,m.attenuationColor.value.copy(g.attenuationColor)),g.anisotropy>0&&(m.anisotropyVector.value.set(g.anisotropy*Math.cos(g.anisotropyRotation),g.anisotropy*Math.sin(g.anisotropyRotation)),g.anisotropyMap&&(m.anisotropyMap.value=g.anisotropyMap,t(g.anisotropyMap,m.anisotropyMapTransform))),m.specularIntensity.value=g.specularIntensity,m.specularColor.value.copy(g.specularColor),g.specularColorMap&&(m.specularColorMap.value=g.specularColorMap,t(g.specularColorMap,m.specularColorMapTransform)),g.specularIntensityMap&&(m.specularIntensityMap.value=g.specularIntensityMap,t(g.specularIntensityMap,m.specularIntensityMapTransform))}function p(m,g){g.matcap&&(m.matcap.value=g.matcap)}function _(m,g){let b=e.get(g).light;m.referencePosition.value.setFromMatrixPosition(b.matrixWorld),m.nearDistance.value=b.shadow.camera.near,m.farDistance.value=b.shadow.camera.far}return{refreshFogUniforms:n,refreshMaterialUniforms:s}}function Dv(i,e,t,n){let s={},r={};function a(b,w){let S=w.program;n.uniformBlockBinding(b,S,s[b.id])}function o(b,w){let S=s[b.id];S===void 0&&(p(b),S=l(b),s[b.id]=S,b.addEventListener("dispose",m));let E=w.program;n.updateUBOMapping(b,E);let T=e.render.frame;r[b.id]!==T&&(c(b),r[b.id]=T)}function l(b){let w=i.createBuffer(),S=b.__size,E=b.usage;return i.bindBuffer(i.UNIFORM_BUFFER,w),i.bufferData(i.UNIFORM_BUFFER,S,E),i.bindBuffer(i.UNIFORM_BUFFER,null),w}function c(b){let w=s[b.id],S=b.uniforms,E=b.__cache;i.bindBuffer(i.UNIFORM_BUFFER,w);for(let T=0,x=S.length;T<x;T++){let v=S[T];if(Array.isArray(v))for(let N=0,C=v.length;N<C;N++)h(v[N],T,N,E);else h(v,T,0,E)}i.bindBuffer(i.UNIFORM_BUFFER,null)}function h(b,w,S,E){if(d(b,w,S,E)===!0){let T=b.__offset,x=b.value;if(Array.isArray(x)){let v=0;for(let N=0;N<x.length;N++){let C=x[N],R=_(C,!0);f(C,b.__data,v),v+=R.storage/Float32Array.BYTES_PER_ELEMENT}}else f(x,b.__data,0);i.bufferSubData(i.UNIFORM_BUFFER,T,b.__data)}}function f(b,w,S){typeof b=="number"||typeof b=="boolean"?w[S]=b:b.isMatrix3?(w[S]=b.elements[0],w[S+1]=b.elements[1],w[S+2]=b.elements[2],w[S+3]=0,w[S+4]=b.elements[3],w[S+5]=b.elements[4],w[S+6]=b.elements[5],w[S+7]=0,w[S+8]=b.elements[6],w[S+9]=b.elements[7],w[S+10]=b.elements[8],w[S+11]=0):ArrayBuffer.isView(b)?w.set(b.subarray(0,w.length-S),S):b.toArray(w,S)}function d(b,w,S,E){let T=b.value,x=w+"_"+S;if(Array.isArray(T)){E[x]===void 0&&(E[x]=[]);let v=E[x],N=!1;for(let C=0;C<T.length;C++)u(T[C],v,C)===!0&&(N=!0);return N}return u(T,E,x)}function u(b,w,S){if(w[S]===void 0)return typeof b=="number"||typeof b=="boolean"?w[S]=b:ArrayBuffer.isView(b)?w[S]=b.slice():w[S]=b.clone(),!0;{let E=w[S];if(typeof b=="number"||typeof b=="boolean"){if(E!==b)return w[S]=b,!0}else{if(ArrayBuffer.isView(b))return!0;if(E.equals(b)===!1)return E.copy(b),!0}}return!1}function p(b){let w=b.uniforms,S=0,E=16;for(let x=0,v=w.length;x<v;x++){let N=Array.isArray(w[x])?w[x]:[w[x]];for(let C=0,R=N.length;C<R;C++){let D=N[C],H=Array.isArray(D.value)?D.value:[D.value],P=Array.isArray(w[x])||Array.isArray(D.value),F=S;for(let G=0,ue=H.length;G<ue;G++){let z=H[G],ee=_(z,P),$=S%E,Y=$%ee.boundary,oe=$+Y;S+=Y,oe!==0&&E-oe<ee.storage&&(S+=E-oe),G===0&&(F=S),S+=ee.storage}let q=D.type==="int"?Int32Array:D.type==="uint"?Uint32Array:Float32Array;D.__data=new q((S-F)/Float32Array.BYTES_PER_ELEMENT),D.__offset=F}}let T=S%E;return T>0&&(S+=E-T),b.__size=S,b.__cache={},this}function _(b,w){let S={boundary:0,storage:0};return typeof b=="number"||typeof b=="boolean"?(S.boundary=4,S.storage=4):b.isVector2?(S.boundary=8,S.storage=8):b.isVector3||b.isColor?(S.boundary=16,S.storage=12):b.isVector4?(S.boundary=16,S.storage=16):b.isMatrix3?(S.boundary=16,S.storage=48):b.isMatrix4?(S.boundary=16,S.storage=64):b.isTexture?Je("WebGLRenderer: Texture samplers can not be part of an uniforms group."):ArrayBuffer.isView(b)?(S.boundary=16,S.storage=b.byteLength):Je("WebGLRenderer: Unsupported uniform value type.",b),w===!0&&(S.boundary=16,S.storage=Math.ceil(S.storage/16)*16),S}function m(b){let w=b.target;w.removeEventListener("dispose",m),i.deleteBuffer(s[w.id]),delete s[w.id],delete r[w.id]}function g(){for(let b in s)i.deleteBuffer(s[b]);s={},r={}}return{bind:a,update:o,dispose:g}}var Uv=new Uint16Array([12469,15057,12620,14925,13266,14620,13807,14376,14323,13990,14545,13625,14713,13328,14840,12882,14931,12528,14996,12233,15039,11829,15066,11525,15080,11295,15085,10976,15082,10705,15073,10495,13880,14564,13898,14542,13977,14430,14158,14124,14393,13732,14556,13410,14702,12996,14814,12596,14891,12291,14937,11834,14957,11489,14958,11194,14943,10803,14921,10506,14893,10278,14858,9960,14484,14039,14487,14025,14499,13941,14524,13740,14574,13468,14654,13106,14743,12678,14818,12344,14867,11893,14889,11509,14893,11180,14881,10751,14852,10428,14812,10128,14765,9754,14712,9466,14764,13480,14764,13475,14766,13440,14766,13347,14769,13070,14786,12713,14816,12387,14844,11957,14860,11549,14868,11215,14855,10751,14825,10403,14782,10044,14729,9651,14666,9352,14599,9029,14967,12835,14966,12831,14963,12804,14954,12723,14936,12564,14917,12347,14900,11958,14886,11569,14878,11247,14859,10765,14828,10401,14784,10011,14727,9600,14660,9289,14586,8893,14508,8533,15111,12234,15110,12234,15104,12216,15092,12156,15067,12010,15028,11776,14981,11500,14942,11205,14902,10752,14861,10393,14812,9991,14752,9570,14682,9252,14603,8808,14519,8445,14431,8145,15209,11449,15208,11451,15202,11451,15190,11438,15163,11384,15117,11274,15055,10979,14994,10648,14932,10343,14871,9936,14803,9532,14729,9218,14645,8742,14556,8381,14461,8020,14365,7603,15273,10603,15272,10607,15267,10619,15256,10631,15231,10614,15182,10535,15118,10389,15042,10167,14963,9787,14883,9447,14800,9115,14710,8665,14615,8318,14514,7911,14411,7507,14279,7198,15314,9675,15313,9683,15309,9712,15298,9759,15277,9797,15229,9773,15166,9668,15084,9487,14995,9274,14898,8910,14800,8539,14697,8234,14590,7790,14479,7409,14367,7067,14178,6621,15337,8619,15337,8631,15333,8677,15325,8769,15305,8871,15264,8940,15202,8909,15119,8775,15022,8565,14916,8328,14804,8009,14688,7614,14569,7287,14448,6888,14321,6483,14088,6171,15350,7402,15350,7419,15347,7480,15340,7613,15322,7804,15287,7973,15229,8057,15148,8012,15046,7846,14933,7611,14810,7357,14682,7069,14552,6656,14421,6316,14251,5948,14007,5528,15356,5942,15356,5977,15353,6119,15348,6294,15332,6551,15302,6824,15249,7044,15171,7122,15070,7050,14949,6861,14818,6611,14679,6349,14538,6067,14398,5651,14189,5311,13935,4958,15359,4123,15359,4153,15356,4296,15353,4646,15338,5160,15311,5508,15263,5829,15188,6042,15088,6094,14966,6001,14826,5796,14678,5543,14527,5287,14377,4985,14133,4586,13869,4257,15360,1563,15360,1642,15358,2076,15354,2636,15341,3350,15317,4019,15273,4429,15203,4732,15105,4911,14981,4932,14836,4818,14679,4621,14517,4386,14359,4156,14083,3795,13808,3437,15360,122,15360,137,15358,285,15355,636,15344,1274,15322,2177,15281,2765,15215,3223,15120,3451,14995,3569,14846,3567,14681,3466,14511,3305,14344,3121,14037,2800,13753,2467,15360,0,15360,1,15359,21,15355,89,15346,253,15325,479,15287,796,15225,1148,15133,1492,15008,1749,14856,1882,14685,1886,14506,1783,14324,1608,13996,1398,13702,1183]),Gn=null;function Fv(){return Gn===null&&(Gn=new Ua(Uv,16,16,vi,Ln),Gn.name="DFG_LUT",Gn.minFilter=an,Gn.magFilter=an,Gn.wrapS=Un,Gn.wrapT=Un,Gn.generateMipmaps=!1,Gn.needsUpdate=!0),Gn}var Qo=class{constructor(e={}){let{canvas:t=Lu(),context:n=null,depth:s=!0,stencil:r=!1,alpha:a=!1,antialias:o=!1,premultipliedAlpha:l=!0,preserveDrawingBuffer:c=!1,powerPreference:h="default",failIfMajorPerformanceCaveat:f=!1,reversedDepthBuffer:d=!1,outputBufferType:u=fn}=e;this.isWebGLRenderer=!0;let p;if(n!==null){if(typeof WebGLRenderingContext<"u"&&n instanceof WebGLRenderingContext)throw new Error("THREE.WebGLRenderer: WebGL 1 is not supported since r163.");p=n.getContextAttributes().alpha}else p=a;let _=u,m=new Set([xo,go,mo]),g=new Set([fn,In,Ss,Fi,fo,po]),b=new Uint32Array(4),w=new Int32Array(4),S={textures:[],min:[],max:[],resolution:[]},E=null,T=null,x=[],v=[],N=null;this.domElement=t,this.debug={checkShaderErrors:!0,diagnostics:{keywords:!1},onShaderError:null},this.autoClear=!0,this.autoClearColor=!0,this.autoClearDepth=!0,this.autoClearStencil=!0,this.sortObjects=!0,this.clippingPlanes=[],this.localClippingEnabled=!1,this.toneMapping=Vn,this.toneMappingExposure=1,this.transmissionResolutionScale=1;let C=this,R=!1,D=null,H=null,P=null,F=null;this._outputColorSpace=sn;let q=0,G=0,ue=null,z=-1,ee=null,$=new Lt,Y=new Lt,oe=null,V=new st(0),de=0,Q=t.width,te=t.height,ie=1,_e=null,Ve=null,ze=new Lt(0,0,Q,te),Ne=new Lt(0,0,Q,te),Ke=!1,se=new fi,ge=new Fa,fe=!1,Le=!1,xe=new At,Qe=new O,Be=new Lt,et={background:null,fog:null,environment:null,overrideMaterial:null,isScene:!0},tt=!1;function dt(){return ue===null?ie:1}let k=n;function It(M,L){return t.getContext(M,L)}let ot,St,Se,Et,qe,$e,A,y,W,me,ce,Me,Te,re,ae,we,I,le,ne,Ee,ye,be,Ye;try{let M={alpha:!0,depth:s,stencil:r,antialias:o,premultipliedAlpha:l,preserveDrawingBuffer:c,powerPreference:h,failIfMajorPerformanceCaveat:f};if("setAttribute"in t&&t.setAttribute("data-engine",`three.js r${"187"}`),t.addEventListener("webglcontextlost",Ze,!1),t.addEventListener("webglcontextrestored",lt,!1),t.addEventListener("webglcontextcreationerror",ke,!1),k===null){let L="webgl2";if(k=It(L,M),k===null)throw It(L)?new Error("THREE.WebGLRenderer: Error creating WebGL context with your selected attributes."):new Error("THREE.WebGLRenderer: Error creating WebGL context.")}ct()}catch(M){throw t.removeEventListener("webglcontextlost",Ze,!1),t.removeEventListener("webglcontextrestored",lt,!1),t.removeEventListener("webglcontextcreationerror",ke,!1),je("WebGLRenderer: "+M.message),M}function ct(){ot=new Z0(k),ot.init(),ye=new Pv(k,ot),St=new F0(k,ot,e,ye),Se=new Cv(k,ot),St.reversedDepthBuffer&&d&&Se.buffers.depth.setReversed(!0),H=k.createFramebuffer(),P=k.createFramebuffer(),F=k.createFramebuffer(),Et=new K0(k),qe=new pv,$e=new Rv(k,ot,Se,qe,St,ye,Et),A=new Y0(C),y=new jp(k),be=new D0(k,y),W=new J0(k,y,Et,be),me=new j0(k,W,y,be,Et),le=new Q0(k,St,$e),ae=new O0(qe),ce=new fv(C,A,ot,St,be,ae),Me=new kv(C,qe),Te=new gv,re=new bv(ot),I=new k0(C,A,Se,me,p,l),we=new Tv(C,me,St),Ye=new Dv(k,Et,St,Se),ne=new U0(k,ot,Et),Ee=new $0(k,ot,Et),Et.programs=ce.programs,C.capabilities=St,C.extensions=ot,C.properties=qe,C.renderLists=Te,C.shadowMap=we,C.state=Se,C.info=Et}_!==fn&&(N=new tx(_,t.width,t.height,o,s,r));let ve=new Vc(C,k);this.xr=ve,this.getContext=function(){return k},this.getContextAttributes=function(){return k.getContextAttributes()},this.forceContextLoss=function(){let M=ot.get("WEBGL_lose_context");M&&M.loseContext()},this.forceContextRestore=function(){let M=ot.get("WEBGL_lose_context");M&&M.restoreContext()},this.getPixelRatio=function(){return ie},this.setPixelRatio=function(M){M!==void 0&&(ie=M,this.setSize(Q,te,!1))},this.getSize=function(M){return M.set(Q,te)},this.setSize=function(M,L,j=!0){if(ve.isPresenting){Je("WebGLRenderer: Can't change size while VR device is presenting.");return}Q=M,te=L,t.width=Math.floor(M*ie),t.height=Math.floor(L*ie),j===!0&&(t.style.width=M+"px",t.style.height=L+"px"),N!==null&&N.setSize(t.width,t.height),this.setViewport(0,0,M,L)},this.getDrawingBufferSize=function(M){return M.set(Q*ie,te*ie).floor()},this.setDrawingBufferSize=function(M,L,j){Q=M,te=L,ie=j,t.width=Math.floor(M*j),t.height=Math.floor(L*j),this.setViewport(0,0,M,L)},this.setEffects=function(M){if(_===fn){je("WebGLRenderer: setEffects() requires outputBufferType set to HalfFloatType or FloatType.");return}if(M){for(let L=0;L<M.length;L++)if(M[L].isOutputPass===!0){Je("WebGLRenderer: OutputPass is not needed in setEffects(). Tone mapping and color space conversion are applied automatically.");break}}N.setEffects(M||[])},this.getCurrentViewport=function(M){return M.copy($)},this.getViewport=function(M){return M.copy(ze)},this.setViewport=function(M,L,j,X){M.isVector4?ze.set(M.x,M.y,M.z,M.w):ze.set(M,L,j,X),Se.viewport($.copy(ze).multiplyScalar(dt()).round())},this.getScissor=function(M){return M.copy(Ne)},this.setScissor=function(M,L,j,X){M.isVector4?Ne.set(M.x,M.y,M.z,M.w):Ne.set(M,L,j,X),Se.scissor(Y.copy(Ne).multiplyScalar(dt()).round())},this.getScissorTest=function(){return Ke},this.setScissorTest=function(M){Se.setScissorTest(Ke=M)},this.setOpaqueSort=function(M){_e=M},this.setTransparentSort=function(M){Ve=M},this.getClearColor=function(M){return M.copy(I.getClearColor())},this.setClearColor=function(){I.setClearColor(...arguments)},this.getClearAlpha=function(){return I.getClearAlpha()},this.setClearAlpha=function(){I.setClearAlpha(...arguments)},this.clear=function(M=!0,L=!0,j=!0){let X=0;if(M){let J=!1;if(ue!==null){let Ce=ue.texture.format;J=m.has(Ce)}if(J){let Ce=ue.texture.type,Ge=g.has(Ce),Ae=I.getClearColor(),Oe=I.getClearAlpha(),Xe=Ae.r,rt=Ae.g,pt=Ae.b;Ge?(b[0]=Xe,b[1]=rt,b[2]=pt,b[3]=Oe,k.clearBufferuiv(k.COLOR,0,b)):(w[0]=Xe,w[1]=rt,w[2]=pt,w[3]=Oe,k.clearBufferiv(k.COLOR,0,w))}else X|=k.COLOR_BUFFER_BIT}L&&(X|=k.DEPTH_BUFFER_BIT,this.state.buffers.depth.setMask(!0)),j&&(X|=k.STENCIL_BUFFER_BIT,this.state.buffers.stencil.setMask(4294967295)),X!==0&&k.clear(X)},this.clearColor=function(){this.clear(!0,!1,!1)},this.clearDepth=function(){this.clear(!1,!0,!1)},this.clearStencil=function(){this.clear(!1,!1,!0)},this.setNodesHandler=function(M){M.setRenderer(this),D=M},this.dispose=function(){t.removeEventListener("webglcontextlost",Ze,!1),t.removeEventListener("webglcontextrestored",lt,!1),t.removeEventListener("webglcontextcreationerror",ke,!1),I.dispose(),Te.dispose(),re.dispose(),$e.dispose(),qe.dispose(),A.dispose(),me.dispose(),W.dispose(),be.dispose(),Ye.dispose(),ce.dispose(),ve.dispose(),ve.removeEventListener("sessionstart",Kc),ve.removeEventListener("sessionend",Qc),yi.stop()};function Ze(M){M.preventDefault(),Ec("WebGLRenderer: Context Lost."),R=!0}function lt(){Ec("WebGLRenderer: Context Restored."),R=!1;let M=Et.autoReset,L=we.enabled,j=we.autoUpdate,X=we.needsUpdate,J=we.type;ct(),Et.autoReset=M,we.enabled=L,we.autoUpdate=j,we.needsUpdate=X,we.type=J}function ke(M){je("WebGLRenderer: A WebGL context could not be created. Reason: ",M.statusMessage)}function wt(M){let L=M.target;L.removeEventListener("dispose",wt),Ht(L)}function Ht(M){ri(M),qe.remove(M)}function ri(M){let L=qe.get(M).programs;L!==void 0&&(L.forEach(function(j){ce.releaseProgram(j)}),M.isShaderMaterial&&ce.releaseShaderCache(M))}this.renderBufferDirect=function(M,L,j,X,J,Ce){L===null&&(L=et);let Ge=J.isMesh&&J.matrixWorld.determinantAffine()<0,Ae=jd(M,L,j,X,J);Se.setMaterial(X,Ge);let Oe=j.index,Xe=1;if(X.wireframe===!0){if(Oe=W.getWireframeAttribute(j),Oe===void 0)return;Xe=2}let rt=j.drawRange,pt=j.attributes.position,He=rt.start*Xe,mt=(rt.start+rt.count)*Xe;Ce!==null&&(He=Math.max(He,Ce.start*Xe),mt=Math.min(mt,(Ce.start+Ce.count)*Xe)),Oe!==null?(He=Math.max(He,0),mt=Math.min(mt,Oe.count)):pt!=null&&(He=Math.max(He,0),mt=Math.min(mt,pt.count));let Ot=mt-He;if(Ot<0||Ot===1/0)return;be.setup(J,X,Ae,j,Oe);let Rt,Tt=ne;if(Oe!==null&&(Rt=y.get(Oe),Tt=Ee,Tt.setIndex(Rt)),J.isMesh)X.wireframe===!0?(Se.setLineWidth(X.wireframeLinewidth*dt()),Tt.setMode(k.LINES)):Tt.setMode(k.TRIANGLES);else if(J.isLine){let Kt=X.linewidth;Kt===void 0&&(Kt=1),Se.setLineWidth(Kt*dt()),J.isLineSegments?Tt.setMode(k.LINES):J.isLineLoop?Tt.setMode(k.LINE_LOOP):Tt.setMode(k.LINE_STRIP)}else J.isPoints?Tt.setMode(k.POINTS):J.isSprite&&Tt.setMode(k.TRIANGLES);if(J.isBatchedMesh)if(ot.get("WEBGL_multi_draw"))Tt.renderMultiDraw(J._multiDrawStarts,J._multiDrawCounts,J._multiDrawCount);else{let Kt=J._multiDrawStarts,We=J._multiDrawCounts,nn=J._multiDrawCount,yt=Oe?y.get(Oe).bytesPerElement:1,Mi=qe.get(X).currentProgram.getUniforms();for(let Qt=0;Qt<nn;Qt++)Mi.setValue(k,"_gl_DrawID",Qt),Tt.render(Kt[Qt]/yt,We[Qt])}else if(J.isInstancedMesh)Tt.renderInstances(He,Ot,J.count);else if(j.isInstancedBufferGeometry){let Kt=j._maxInstanceCount!==void 0?j._maxInstanceCount:1/0,We=Math.min(j.instanceCount,Kt);Tt.renderInstances(He,Ot,We)}else Tt.render(He,Ot)};function $c(M,L,j,X){D!==null&&M.isNodeMaterial&&D.setObject(X,M),fe===!0&&ae.setState(M,j,!1),M.transparent===!0&&M.side===_n&&M.forceSinglePass===!1?(M.side=ln,M.needsUpdate=!0,Cs(M,L,X),M.side=xi,M.needsUpdate=!0,Cs(M,L,X),M.side=_n):Cs(M,L,X)}this.compile=function(M,L,j=null){j===null&&(j=M),D!==null&&D.renderStart(M,L,j),T=re.get(j),T.init(L),v.push(T),j.traverseVisible(function(J){J.isLight&&J.layers.test(L.layers)&&(T.pushLight(J),J.castShadow&&T.pushShadow(J))}),M!==j&&M.traverseVisible(function(J){J.isLight&&J.layers.test(L.layers)&&(T.pushLight(J),J.castShadow&&T.pushShadow(J))}),T.setupLights(),D!==null&&D.updateLights(T.state.lightsArray),Le=this.localClippingEnabled,fe=ae.init(this.clippingPlanes,Le),fe===!0&&ae.setGlobalState(this.clippingPlanes,L),D!==null&&we.render(T.state.shadowsArray,j,L);let X=new Set;return M.traverse(function(J){if(!(J.isMesh||J.isPoints||J.isLine||J.isSprite))return;let Ce=J.material;if(Ce)if(Array.isArray(Ce))for(let Ge=0;Ge<Ce.length;Ge++){let Ae=Ce[Ge];$c(Ae,j,L,J),X.add(Ae)}else $c(Ce,j,L,J),X.add(Ce)}),T=v.pop(),D!==null&&D.renderEnd(),X},this.compileAsync=function(M,L,j=null){let X=this.compile(M,L,j);return new Promise(J=>{function Ce(){if(X.forEach(function(Ge){let Oe=qe.get(Ge).currentProgram;(Oe===void 0||Oe.isReady())&&X.delete(Ge)}),X.size===0){J(M);return}setTimeout(Ce,10)}ot.get("KHR_parallel_shader_compile")!==null?Ce():setTimeout(Ce,10)})};let ol=null;function Kd(M){ol&&ol(M)}function Kc(){yi.stop()}function Qc(){yi.start()}let yi=new fd;yi.setAnimationLoop(Kd),typeof self<"u"&&yi.setContext(self),this.setAnimationLoop=function(M){ol=M,ve.setAnimationLoop(M),M===null?yi.stop():yi.start()},ve.addEventListener("sessionstart",Kc),ve.addEventListener("sessionend",Qc),this.render=function(M,L){if(L!==void 0&&L.isCamera!==!0){je("WebGLRenderer.render: camera is not an instance of THREE.Camera.");return}if(R===!0)return;D!==null&&D.renderStart(M,L);let j=ve.enabled===!0&&ve.isPresenting===!0,X=N!==null&&(ue===null||j)&&N.begin(C,ue);if(M.matrixWorldAutoUpdate===!0&&M.updateMatrixWorld(),L.parent===null&&L.matrixWorldAutoUpdate===!0&&L.updateMatrixWorld(),ve.enabled===!0&&ve.isPresenting===!0&&(N===null||N.isCompositing()===!1)&&(ve.cameraAutoUpdate===!0&&ve.updateCamera(L),L=ve.getCamera()),M.isScene===!0&&M.onBeforeRender(C,M,L,ue),T=re.get(M,v.length),T.init(L),T.state.textureUnits=$e.getTextureUnits(),v.push(T),xe.multiplyMatrices(L.projectionMatrix,L.matrixWorldInverse),L.isArrayCamera?ge.setFromArrayCamera(L):se.setFromProjectionMatrix(xe,bn,L.reversedDepth),Le=this.localClippingEnabled,fe=ae.init(this.clippingPlanes,Le),E=Te.get(M,x.length),E.init(),x.push(E),this.info.render.frame++,ve.enabled===!0&&ve.isPresenting===!0){let Ge=C.xr.getDepthSensingMesh();Ge!==null&&ll(Ge,L,-1/0,C.sortObjects)}ll(M,L,0,C.sortObjects),E.finish(),D!==null&&D.updateLights(T.state.lightsArray),C.sortObjects===!0&&E.sort(_e,Ve),tt=ve.enabled===!1||ve.isPresenting===!1||ve.hasDepthSensing()===!1,tt&&I.addToRenderList(E,M),this.info.autoReset===!0&&this.info.reset(),fe===!0&&ae.beginShadows();let J=T.state.shadowsArray;if(we.render(J,M,L),fe===!0&&ae.endShadows(),(X&&N.hasRenderPass())===!1){let Ge=E.opaque,Ae=E.transmissive;if(T.setupLights(),L.isArrayCamera){let Oe=L.cameras;if(Ae.length>0)for(let Xe=0,rt=Oe.length;Xe<rt;Xe++){let pt=Oe[Xe];eh(Ge,Ae,M,pt)}tt&&I.render(M);for(let Xe=0,rt=Oe.length;Xe<rt;Xe++){let pt=Oe[Xe];jc(E,M,pt,pt.viewport)}}else Ae.length>0&&eh(Ge,Ae,M,L),tt&&I.render(M),jc(E,M,L)}ue!==null&&G===0&&($e.updateMultisampleRenderTarget(ue),$e.updateRenderTargetMipmap(ue)),X&&N.end(C),M.isScene===!0&&M.onAfterRender(C,M,L),be.resetDefaultState(),z=-1,ee=null,v.pop(),v.length>0?(T=v[v.length-1],$e.setTextureUnits(T.state.textureUnits),fe===!0&&ae.setGlobalState(C.clippingPlanes,T.state.camera)):T=null,x.pop(),x.length>0?E=x[x.length-1]:E=null,D!==null&&D.renderEnd()};function ll(M,L,j,X){if(M.visible===!1)return;if(M.layers.test(L.layers)){if(M.isGroup)j=M.renderOrder;else if(M.isLOD)M.autoUpdate===!0&&M.update(L);else if(M.isLight)T.pushLight(M),M.castShadow&&T.pushShadow(M);else if(M.isSprite){let Ge=L.isArrayCamera?ge:se;if(!M.frustumCulled||M.intersectsFrustum(Ge)){X&&Be.setFromMatrixPosition(M.matrixWorld).applyMatrix4(xe);let Ae=me.update(M),Oe=M.material;Oe.visible&&E.push(M,Ae,Oe,j,Be.z,null,L)}}else if(M.isMesh||M.isLine||M.isPoints){let Ge=L.isArrayCamera?ge:se;if(!M.frustumCulled||M.intersectsFrustum(Ge)){let Ae=me.update(M),Oe=M.material;if(X&&(M.boundingSphere!==void 0?(M.boundingSphere===null&&M.computeBoundingSphere(),Be.copy(M.boundingSphere.center)):(Ae.boundingSphere===null&&Ae.computeBoundingSphere(),Be.copy(Ae.boundingSphere.center)),Be.applyMatrix4(M.matrixWorld).applyMatrix4(xe)),Array.isArray(Oe)){let Xe=Ae.groups;for(let rt=0,pt=Xe.length;rt<pt;rt++){let He=Xe[rt],mt=Oe[He.materialIndex];mt&&mt.visible&&E.push(M,Ae,mt,j,Be.z,He,L)}}else Oe.visible&&E.push(M,Ae,Oe,j,Be.z,null,L)}}}let Ce=M.children;for(let Ge=0,Ae=Ce.length;Ge<Ae;Ge++)ll(Ce[Ge],L,j,X)}function jc(M,L,j,X){let{opaque:J,transmissive:Ce,transparent:Ge}=M;T.setupLightsView(j),fe===!0&&ae.setGlobalState(C.clippingPlanes,j),X&&Se.viewport($.copy(X)),J.length>0&&Fr(J,L,j),Ce.length>0&&Fr(Ce,L,j),Ge.length>0&&Fr(Ge,L,j),Se.buffers.depth.setTest(!0),Se.buffers.depth.setMask(!0),Se.buffers.color.setMask(!0),Se.setPolygonOffset(!1)}function eh(M,L,j,X){if((j.isScene===!0?j.overrideMaterial:null)!==null)return;if(T.state.transmissionRenderTarget[X.id]===void 0){let He=ot.has("EXT_color_buffer_half_float")||ot.has("EXT_color_buffer_float");T.state.transmissionRenderTarget[X.id]=new gn(1,1,{generateMipmaps:!0,type:He?Ln:fn,minFilter:ni,samples:Math.max(4,St.samples),stencilBuffer:r,resolveDepthBuffer:!1,resolveStencilBuffer:!1,storeMultisampledDepthBuffer:!1,storeMultisampledStencilBuffer:!1,colorSpace:gt.workingColorSpace})}let Ce=T.state.transmissionRenderTarget[X.id],Ge=X.viewport||$;Ce.setSize(Ge.z*C.transmissionResolutionScale,Ge.w*C.transmissionResolutionScale);let Ae=C.getRenderTarget(),Oe=C.getActiveCubeFace(),Xe=C.getActiveMipmapLevel();C.setRenderTarget(Ce),C.getClearColor(V),de=C.getClearAlpha(),de<1&&C.setClearColor(16777215,.5),C.clear(),tt&&I.render(j);let rt=C.toneMapping;C.toneMapping=Vn;let pt=X.viewport;if(X.viewport!==void 0&&(X.viewport=void 0),T.setupLightsView(X),fe===!0&&ae.setGlobalState(C.clippingPlanes,X),Fr(M,j,X),$e.updateMultisampleRenderTarget(Ce),$e.updateRenderTargetMipmap(Ce),ot.has("WEBGL_multisampled_render_to_texture")===!1){let He=!1;for(let mt=0,Ot=L.length;mt<Ot;mt++){let Rt=L[mt],{object:Tt,geometry:Kt,material:We,group:nn}=Rt;if(We.side===_n&&Tt.layers.test(X.layers)){let yt=We.side;We.side=ln,We.needsUpdate=!0,th(Tt,j,X,Kt,We,nn),We.side=yt,We.needsUpdate=!0,He=!0}}He===!0&&($e.updateMultisampleRenderTarget(Ce),$e.updateRenderTargetMipmap(Ce))}C.setRenderTarget(Ae,Oe,Xe),C.setClearColor(V,de),pt!==void 0&&(X.viewport=pt),C.toneMapping=rt}function Fr(M,L,j){let X=L.isScene===!0?L.overrideMaterial:null;for(let J=0,Ce=M.length;J<Ce;J++){let Ge=M[J],{object:Ae,geometry:Oe,group:Xe}=Ge,rt=Ge.material;rt.allowOverride===!0&&X!==null&&(rt=X),Ae.layers.test(j.layers)&&th(Ae,L,j,Oe,rt,Xe)}}function th(M,L,j,X,J,Ce){D!==null&&J.isNodeMaterial&&D.setObject(M,J),M.onBeforeRender(C,L,j,X,J,Ce),M.modelViewMatrix.multiplyMatrices(j.matrixWorldInverse,M.matrixWorld),M.normalMatrix.getNormalMatrix(M.modelViewMatrix),J.onBeforeRender(C,L,j,X,M,Ce),J.transparent===!0&&J.side===_n&&J.forceSinglePass===!1?(J.side=ln,J.needsUpdate=!0,C.renderBufferDirect(j,L,X,J,M,Ce),J.side=xi,J.needsUpdate=!0,C.renderBufferDirect(j,L,X,J,M,Ce),J.side=_n):C.renderBufferDirect(j,L,X,J,M,Ce),M.onAfterRender(C,L,j,X,J,Ce)}function nh(M){let L=0;for(let j of M)j.texture!==null&&L++;return L}function Cs(M,L,j){L.isScene!==!0&&(L=et);let X=qe.get(M),J=T.state.lights,Ce=T.state.shadowsArray,Ge=J.state.version,Ae=ce.getParameters(M,J.state,Ce,L,j,T.state.lightProbeGridArray),Oe=ce.getProgramCacheKey(Ae),Xe=X.programs;X.environment=M.isMeshStandardMaterial||M.isMeshLambertMaterial||M.isMeshPhongMaterial?L.environment:null,X.fog=L.fog;let rt=M.isMeshStandardMaterial||M.isMeshLambertMaterial&&!M.envMap||M.isMeshPhongMaterial&&!M.envMap;X.envMap=A.get(M.envMap||X.environment,rt),X.envMapRotation=X.environment!==null&&M.envMap===null?L.environmentRotation:M.envMapRotation,Xe===void 0&&(M.addEventListener("dispose",wt),Xe=new Map,X.programs=Xe,X.programVariants=new Map);let pt=Xe.get(Oe);if(pt!==void 0){if(X.currentProgram===pt&&X.lightsStateVersion===Ge)return sh(M,Ae),pt}else Ae.uniforms=ce.getUniforms(M),D!==null&&M.isNodeMaterial&&D.build(M,j,Ae),M.onBeforeCompile(Ae,C),pt=ce.acquireProgram(Ae,Oe),Xe.set(Oe,pt),X.uniforms=Ae.uniforms;let He=X.uniforms;return(!M.isShaderMaterial&&!M.isRawShaderMaterial||M.clipping===!0)&&(He.clippingPlanes=ae.uniform),sh(M,Ae),X.needsLights=tf(M),X.lightsStateVersion=Ge,X.needsLights&&(He.ambientLightColor.value=J.state.ambient,He.lightProbe.value=J.state.probe,He.sunLights.value=J.state.sun,He.sunLightShadows.value=J.state.sunShadow,He.directionalLights.value=J.state.directional,He.directionalLightShadows.value=J.state.directionalShadow,He.spotLights.value=J.state.spot,He.spotLightShadows.value=J.state.spotShadow,He.rectAreaLights.value=J.state.rectArea,He.ltc_1.value=J.state.rectAreaLTC1,He.ltc_2.value=J.state.rectAreaLTC2,He.pointLights.value=J.state.point,He.pointLightShadows.value=J.state.pointShadow,He.hemisphereLights.value=J.state.hemi,He.sunShadowMatrix.value=J.state.sunShadowMatrix,He.sunShadowCascade.value=J.state.sunShadowCascade,He.directionalShadowMatrix.value=J.state.directionalShadowMatrix,He.spotLightMatrix.value=J.state.spotLightMatrix,He.spotLightMap.value=J.state.spotLightMap,He.pointShadowMatrix.value=J.state.pointShadowMatrix),X.numLightProbeGrids=nh(T.state.lightProbeGridArray),X.currentProgram=pt,X.uniformsList=null,pt}function Qd(M,L,j,X,J){let Ce=qe.get(M),Ge=Ce.currentProgram.id+","+X+","+J,Ae=Ce.programVariants.get(Ge);return Ae===void 0?(Ae=Cs(M,L,j),Ce.programVariants.set(Ge,Ae)):(Ce.currentProgram=Ae,Ce.uniformsList=null,Ce.outputColorSpace=X,Ce.toneMapping=J),Ae}function ih(M){if(M.uniformsList===null){let L=M.currentProgram.getUniforms();M.uniformsList=Es.seqWithValue(L.seq,M.uniforms)}return M.uniformsList}function sh(M,L){let j=qe.get(M);j.outputColorSpace=L.outputColorSpace,j.batching=L.batching,j.batchingColor=L.batchingColor,j.instancing=L.instancing,j.instancingColor=L.instancingColor,j.instancingMorph=L.instancingMorph,j.skinning=L.skinning,j.morphTargets=L.morphTargets,j.morphNormals=L.morphNormals,j.morphColors=L.morphColors,j.morphTargetsCount=L.morphTargetsCount,j.numClippingPlanes=L.numClippingPlanes,j.numIntersection=L.numClipIntersection,j.vertexAlphas=L.vertexAlphas,j.vertexTangents=L.vertexTangents,j.toneMapping=L.toneMapping}function jd(M,L,j,X,J){L.isScene!==!0&&(L=et),$e.resetTextureUnits();let Ce=L.fog,Ge=X.isMeshStandardMaterial||X.isMeshLambertMaterial||X.isMeshPhongMaterial?L.environment:null,Ae=ue===null?C.outputColorSpace:ue.isXRRenderTarget===!0?ue.texture.colorSpace:gt.workingColorSpace,Oe=X.isMeshStandardMaterial||X.isMeshLambertMaterial&&!X.envMap||X.isMeshPhongMaterial&&!X.envMap,Xe=A.get(X.envMap||Ge,Oe),rt=X.vertexColors===!0&&!!j.attributes.color&&j.attributes.color.itemSize===4,pt=!!j.attributes.tangent&&(!!X.normalMap||X.anisotropy>0),He=!!j.morphAttributes.position,mt=!!j.morphAttributes.normal,Ot=!!j.morphAttributes.color,Rt=Vn;X.toneMapped&&(ue===null||ue.isXRRenderTarget===!0)&&(Rt=C.toneMapping);let Tt=j.morphAttributes.position||j.morphAttributes.normal||j.morphAttributes.color,Kt=Tt!==void 0?Tt.length:0,We=qe.get(X),nn=T.state.lights;if(fe===!0&&(Le===!0||M!==ee)){let kt=M===ee&&X.id===z;ae.setState(X,M,kt)}let yt=!1,Mi=!1;X.version===We.__version?We.needsLights&&We.lightsStateVersion!==nn.state.version||J.isBatchedMesh&&We.batching===!1||!J.isBatchedMesh&&We.batching===!0||J.isBatchedMesh&&We.batchingColor===!0&&J._colorsTexture===null||J.isBatchedMesh&&We.batchingColor===!1&&J._colorsTexture!==null||J.isInstancedMesh&&We.instancing===!1||!J.isInstancedMesh&&We.instancing===!0||J.isSkinnedMesh&&We.skinning===!1||!J.isSkinnedMesh&&We.skinning===!0||J.isInstancedMesh&&We.instancingColor===!0&&J.instanceColor===null||J.isInstancedMesh&&We.instancingColor===!1&&J.instanceColor!==null||J.isInstancedMesh&&We.instancingMorph===!0&&J.morphTexture===null||J.isInstancedMesh&&We.instancingMorph===!1&&J.morphTexture!==null||We.envMap!==Xe||X.fog===!0&&We.fog!==Ce||We.numClippingPlanes!==void 0&&(We.numClippingPlanes!==ae.numPlanes||We.numIntersection!==ae.numIntersection)||We.vertexAlphas!==rt||We.vertexTangents!==pt||We.morphTargets!==He||We.morphNormals!==mt||We.morphColors!==Ot||We.morphTargetsCount!==Kt||We.numLightProbeGrids!==nh(T.state.lightProbeGridArray)?yt=!0:(We.outputColorSpace!==Ae||We.toneMapping!==Rt)&&(Mi=!0):(yt=!0,We.__version=X.version);let Qt=We.currentProgram;(yt===!0||Mi===!0)&&(Qt=Mi===!0?Qd(X,L,J,Ae,Rt):Cs(X,L,J),D&&X.isNodeMaterial&&D.onUpdateProgram(X,Qt,We));let Or=!1,ai=!1,bi=!1,_t=Qt.getUniforms(),Zt=We.uniforms;if(Se.useProgram(Qt.program)&&(Or=!0,ai=!0,bi=!0),X.id!==z&&(z=X.id,ai=!0),Or||ee!==M){Se.buffers.depth.getReversed()&&M.reversedDepth!==!0&&(M._reversedDepth=!0,M.updateProjectionMatrix()),_t.setValue(k,"projectionMatrix",M.projectionMatrix),_t.setValue(k,"viewMatrix",M.matrixWorldInverse);let Wt=_t.map.cameraPosition;Wt!==void 0&&Wt.setValue(k,Qe.setFromMatrixPosition(M.matrixWorld)),St.logarithmicDepthBuffer&&_t.setValue(k,"logDepthBufFC",2/(Math.log(M.far+1)/Math.LN2)),(X.isMeshPhongMaterial||X.isMeshToonMaterial||X.isMeshLambertMaterial||X.isMeshBasicMaterial||X.isMeshStandardMaterial||X.isShaderMaterial)&&_t.setValue(k,"isOrthographic",M.isOrthographicCamera===!0),ee!==M&&(ee=M,ai=!0,bi=!0)}if(We.needsLights&&(nn.state.sunShadowMap.length>0&&_t.setValue(k,"sunShadowMap",nn.state.sunShadowMap,$e),nn.state.directionalShadowMap.length>0&&_t.setValue(k,"directionalShadowMap",nn.state.directionalShadowMap,$e),nn.state.spotShadowMap.length>0&&_t.setValue(k,"spotShadowMap",nn.state.spotShadowMap,$e),nn.state.pointShadowMap.length>0&&_t.setValue(k,"pointShadowMap",nn.state.pointShadowMap,$e)),J.isSkinnedMesh){_t.setOptional(k,J,"bindMatrix"),_t.setOptional(k,J,"bindMatrixInverse");let kt=J.skeleton;kt&&(kt.boneTexture===null&&kt.computeBoneTexture(),_t.setValue(k,"boneTexture",kt.boneTexture,$e))}J.isBatchedMesh&&(_t.setOptional(k,J,"batchingTexture"),_t.setValue(k,"batchingTexture",J._matricesTexture,$e),_t.setOptional(k,J,"batchingIdTexture"),_t.setValue(k,"batchingIdTexture",J._indirectTexture,$e),_t.setOptional(k,J,"batchingColorTexture"),J._colorsTexture!==null&&_t.setValue(k,"batchingColorTexture",J._colorsTexture,$e));let wn=j.morphAttributes;if((wn.position!==void 0||wn.normal!==void 0||wn.color!==void 0)&&le.update(J,j,Qt),(ai||We.receiveShadow!==J.receiveShadow)&&(We.receiveShadow=J.receiveShadow,_t.setValue(k,"receiveShadow",J.receiveShadow)),(X.isMeshStandardMaterial||X.isMeshLambertMaterial||X.isMeshPhongMaterial)&&X.envMap===null&&L.environment!==null&&(Zt.envMapIntensity.value=L.environmentIntensity),Zt.dfgLUT!==void 0&&(Zt.dfgLUT.value=Fv()),ai){if(_t.setValue(k,"toneMappingExposure",C.toneMappingExposure),We.needsLights&&ef(Zt,bi),Ce&&X.fog===!0&&Me.refreshFogUniforms(Zt,Ce),Me.refreshMaterialUniforms(Zt,X,ie,te,T.state.transmissionRenderTarget[M.id]),We.needsLights&&We.numLightProbeGrids>0){let kt=S,Wt=0;for(let Wn of T.state.lightProbeGridArray)Wn.texture!==null&&(kt.textures[Wt]=Wn.texture,kt.min[Wt]=Wn.boundingBox.min,kt.max[Wt]=Wn.boundingBox.max,kt.resolution[Wt]=Wn.resolution,Wt++);for(let Wn in kt)kt[Wn].length=Wt;Zt.probesSH.value=kt.textures,Zt.probesMin.value=kt.min,Zt.probesMax.value=kt.max,Zt.probesResolution.value=kt.resolution}Es.upload(k,ih(We),Zt,$e)}if(X.isShaderMaterial&&X.uniformsNeedUpdate===!0&&(Es.upload(k,ih(We),Zt,$e),X.uniformsNeedUpdate=!1),X.isSpriteMaterial&&_t.setValue(k,"center",J.center),_t.setValue(k,"modelViewMatrix",J.modelViewMatrix),_t.setValue(k,"normalMatrix",J.normalMatrix),_t.setValue(k,"modelMatrix",J.matrixWorld),X.uniformsGroups!==void 0){let kt=X.uniformsGroups;for(let Wt=0,Wn=kt.length;Wt<Wn;Wt++){let ah=kt[Wt];Ye.update(ah,Qt),Ye.bind(ah,Qt)}}return Qt}function ef(M,L){M.ambientLightColor.needsUpdate=L,M.lightProbe.needsUpdate=L,M.sunLights.needsUpdate=L,M.sunLightShadows.needsUpdate=L,M.directionalLights.needsUpdate=L,M.directionalLightShadows.needsUpdate=L,M.pointLights.needsUpdate=L,M.pointLightShadows.needsUpdate=L,M.spotLights.needsUpdate=L,M.spotLightShadows.needsUpdate=L,M.rectAreaLights.needsUpdate=L,M.hemisphereLights.needsUpdate=L}function tf(M){return M.isMeshLambertMaterial||M.isMeshToonMaterial||M.isMeshPhongMaterial||M.isMeshStandardMaterial||M.isShadowMaterial||M.isShaderMaterial&&M.lights===!0}this.getActiveCubeFace=function(){return q},this.getActiveMipmapLevel=function(){return G},this.getRenderTarget=function(){return ue},this.setRenderTargetTextures=function(M,L,j){let X=qe.get(M);X.__autoAllocateDepthBuffer=M.resolveDepthBuffer===!1,X.__autoAllocateDepthBuffer===!1&&(X.__useRenderToTexture=!1),qe.get(M.texture).__webglTexture=L,qe.get(M.depthTexture).__webglTexture=X.__autoAllocateDepthBuffer?void 0:j,X.__hasExternalTextures=!0},this.setRenderTargetFramebuffer=function(M,L){let j=qe.get(M);j.__webglFramebuffer=L,j.__useDefaultFramebuffer=L===void 0},this.setRenderTarget=function(M,L=0,j=0){ue=M,q=L,G=j;let X=null,J=!1,Ce=!1;if(M){let Ae=qe.get(M);if(Ae.__useDefaultFramebuffer!==void 0){Se.bindFramebuffer(k.FRAMEBUFFER,Ae.__webglFramebuffer),$.copy(M.viewport),Y.copy(M.scissor),oe=M.scissorTest,Se.viewport($),Se.scissor(Y),Se.setScissorTest(oe),z=-1;return}else if(Ae.__webglFramebuffer===void 0)$e.setupRenderTarget(M);else if(Ae.__hasExternalTextures)$e.rebindTextures(M,qe.get(M.texture).__webglTexture,qe.get(M.depthTexture).__webglTexture);else if(M.depthBuffer){let rt=M.depthTexture;if(Ae.__boundDepthTexture!==rt){if(rt!==null&&qe.has(rt)&&(M.width!==rt.image.width||M.height!==rt.image.height))throw new Error("THREE.WebGLRenderer: Attached DepthTexture is initialized to the incorrect size.");$e.setupDepthRenderbuffer(M)}}let Oe=M.texture;(Oe.isData3DTexture||Oe.isDataArrayTexture||Oe.isCompressedArrayTexture)&&(Ce=!0);let Xe=qe.get(M).__webglFramebuffer;M.isWebGLCubeRenderTarget?(Array.isArray(Xe[L])?X=Xe[L][j]:X=Xe[L],J=!0):M.samples>0&&$e.useMultisampledRTT(M)===!1?X=qe.get(M).__webglMultisampledFramebuffer:Array.isArray(Xe)?X=Xe[j]:X=Xe,$.copy(M.viewport),Y.copy(M.scissor),oe=M.scissorTest}else $.copy(ze).multiplyScalar(ie).floor(),Y.copy(Ne).multiplyScalar(ie).floor(),oe=Ke;if(j!==0&&(X=H),Se.bindFramebuffer(k.FRAMEBUFFER,X)&&Se.drawBuffers(M,X),Se.viewport($),Se.scissor(Y),Se.setScissorTest(oe),J){let Ae=qe.get(M.texture);k.framebufferTexture2D(k.FRAMEBUFFER,k.COLOR_ATTACHMENT0,k.TEXTURE_CUBE_MAP_POSITIVE_X+L,Ae.__webglTexture,j)}else if(Ce){let Ae=L;for(let Oe=0;Oe<M.textures.length;Oe++){let Xe=qe.get(M.textures[Oe]);k.framebufferTextureLayer(k.FRAMEBUFFER,k.COLOR_ATTACHMENT0+Oe,Xe.__webglTexture,j,Ae)}}else if(M!==null&&j!==0){let Ae=qe.get(M.texture);k.framebufferTexture2D(k.FRAMEBUFFER,k.COLOR_ATTACHMENT0,k.TEXTURE_2D,Ae.__webglTexture,j)}z=-1};function rh(M){let L=qe.get(M);return(L.__readFormat!==M.format||L.__readType!==M.type)&&(L.__readFormat=M.format,L.__readType=M.type,L.__formatReadable=St.textureFormatReadable(M.format),L.__typeReadable=St.textureTypeReadable(M.type)),L}this.readRenderTargetPixels=function(M,L,j,X,J,Ce,Ge,Ae=0){if(!(M&&M.isWebGLRenderTarget)){je("WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");return}let Oe=qe.get(M).__webglFramebuffer;if(M.isWebGLCubeRenderTarget&&Ge!==void 0&&(Oe=Oe[Ge],Array.isArray(Oe)&&(Oe=Oe[0])),Oe){Se.bindFramebuffer(k.FRAMEBUFFER,Oe);try{let Xe=M.textures[Ae],rt=Xe.format,pt=Xe.type;M.textures.length>1&&k.readBuffer(k.COLOR_ATTACHMENT0+Ae);let He=rh(Xe);if(He.__formatReadable===!1){je("WebGLRenderer.readRenderTargetPixels: renderTarget is not in RGBA or implementation defined format.");return}if(He.__typeReadable===!1){je("WebGLRenderer.readRenderTargetPixels: renderTarget is not in UnsignedByteType or implementation defined type.");return}L>=0&&L<=M.width-X&&j>=0&&j<=M.height-J&&k.readPixels(L,j,X,J,ye.convert(rt),ye.convert(pt),Ce)}finally{let Xe=ue!==null?qe.get(ue).__webglFramebuffer:null;Se.bindFramebuffer(k.FRAMEBUFFER,Xe)}}},this.readRenderTargetPixelsAsync=async function(M,L,j,X,J,Ce,Ge,Ae=0){if(!(M&&M.isWebGLRenderTarget))throw new Error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");let Oe=qe.get(M).__webglFramebuffer;if(M.isWebGLCubeRenderTarget&&Ge!==void 0&&(Oe=Oe[Ge],Array.isArray(Oe)&&(Oe=Oe[0])),Oe)if(L>=0&&L<=M.width-X&&j>=0&&j<=M.height-J){Se.bindFramebuffer(k.FRAMEBUFFER,Oe);let Xe=M.textures[Ae],rt=Xe.format,pt=Xe.type;M.textures.length>1&&k.readBuffer(k.COLOR_ATTACHMENT0+Ae);let He=rh(Xe);if(He.__formatReadable===!1)throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in RGBA or implementation defined format.");if(He.__typeReadable===!1)throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in UnsignedByteType or implementation defined type.");let mt=k.createBuffer();k.bindBuffer(k.PIXEL_PACK_BUFFER,mt),k.bufferData(k.PIXEL_PACK_BUFFER,Ce.byteLength,k.STREAM_READ),k.readPixels(L,j,X,J,ye.convert(rt),ye.convert(pt),0),k.bindBuffer(k.PIXEL_PACK_BUFFER,null);let Ot=ue!==null?qe.get(ue).__webglFramebuffer:null;Se.bindFramebuffer(k.FRAMEBUFFER,Ot);let Rt=k.fenceSync(k.SYNC_GPU_COMMANDS_COMPLETE,0);return k.flush(),await Du(k,Rt,4),k.bindBuffer(k.PIXEL_PACK_BUFFER,mt),k.getBufferSubData(k.PIXEL_PACK_BUFFER,0,Ce),k.bindBuffer(k.PIXEL_PACK_BUFFER,null),k.deleteBuffer(mt),k.deleteSync(Rt),Ce}else throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: requested read bounds are out of range.")},this.copyFramebufferToTexture=function(M,L=null,j=0){let X=Math.pow(2,-j),J=Math.floor(M.image.width*X),Ce=Math.floor(M.image.height*X),Ge=L!==null?L.x:0,Ae=L!==null?L.y:0;$e.setTexture2D(M,0),k.copyTexSubImage2D(k.TEXTURE_2D,j,0,0,Ge,Ae,J,Ce),Se.unbindTexture()},this.copyTextureToTexture=function(M,L,j=null,X=null,J=0,Ce=0){let Ge,Ae,Oe,Xe,rt,pt,He,mt,Ot,Rt=M.isCompressedTexture?M.mipmaps[Ce]:M.image;if(j!==null)Ge=j.max.x-j.min.x,Ae=j.max.y-j.min.y,Oe=j.isBox3?j.max.z-j.min.z:1,Xe=j.min.x,rt=j.min.y,pt=j.isBox3?j.min.z:0;else{let _t=Math.pow(2,-J);Ge=Math.floor(Rt.width*_t),Ae=Math.floor(Rt.height*_t),M.isDataArrayTexture?Oe=Rt.depth:M.isData3DTexture?Oe=Math.floor(Rt.depth*_t):Oe=1,Xe=0,rt=0,pt=0}X!==null?(He=X.x,mt=X.y,Ot=X.z):(He=0,mt=0,Ot=0);let Tt=ye.convert(L.format),Kt=ye.convert(L.type),We;L.isData3DTexture?($e.setTexture3D(L,0),We=k.TEXTURE_3D):L.isDataArrayTexture||L.isCompressedArrayTexture?($e.setTexture2DArray(L,0),We=k.TEXTURE_2D_ARRAY):($e.setTexture2D(L,0),We=k.TEXTURE_2D),Se.activeTexture(k.TEXTURE0),Se.pixelStorei(k.UNPACK_FLIP_Y_WEBGL,L.flipY),Se.pixelStorei(k.UNPACK_PREMULTIPLY_ALPHA_WEBGL,L.premultiplyAlpha),Se.pixelStorei(k.UNPACK_ALIGNMENT,L.unpackAlignment);let nn=Se.getParameter(k.UNPACK_ROW_LENGTH),yt=Se.getParameter(k.UNPACK_IMAGE_HEIGHT),Mi=Se.getParameter(k.UNPACK_SKIP_PIXELS),Qt=Se.getParameter(k.UNPACK_SKIP_ROWS),Or=Se.getParameter(k.UNPACK_SKIP_IMAGES);Se.pixelStorei(k.UNPACK_ROW_LENGTH,Rt.width),Se.pixelStorei(k.UNPACK_IMAGE_HEIGHT,Rt.height),Se.pixelStorei(k.UNPACK_SKIP_PIXELS,Xe),Se.pixelStorei(k.UNPACK_SKIP_ROWS,rt),Se.pixelStorei(k.UNPACK_SKIP_IMAGES,pt);let ai=M.isDataArrayTexture||M.isData3DTexture,bi=L.isDataArrayTexture||L.isData3DTexture;if(M.isDepthTexture){let _t=qe.get(M),Zt=qe.get(L),wn=qe.get(_t.__renderTarget),kt=qe.get(Zt.__renderTarget);Se.bindFramebuffer(k.READ_FRAMEBUFFER,wn.__webglFramebuffer),Se.bindFramebuffer(k.DRAW_FRAMEBUFFER,kt.__webglFramebuffer);for(let Wt=0;Wt<Oe;Wt++)ai&&(k.framebufferTextureLayer(k.READ_FRAMEBUFFER,k.COLOR_ATTACHMENT0,qe.get(M).__webglTexture,J,pt+Wt),k.framebufferTextureLayer(k.DRAW_FRAMEBUFFER,k.COLOR_ATTACHMENT0,qe.get(L).__webglTexture,Ce,Ot+Wt)),k.blitFramebuffer(Xe,rt,Xe+Ge,rt+Ae,He,mt,He+Ge,mt+Ae,k.DEPTH_BUFFER_BIT,k.NEAREST);Se.bindFramebuffer(k.READ_FRAMEBUFFER,null),Se.bindFramebuffer(k.DRAW_FRAMEBUFFER,null)}else if(J!==0||M.isRenderTargetTexture||qe.has(M)){let _t=qe.get(M),Zt=qe.get(L);Se.bindFramebuffer(k.READ_FRAMEBUFFER,P),Se.bindFramebuffer(k.DRAW_FRAMEBUFFER,F);for(let wn=0;wn<Oe;wn++)ai?k.framebufferTextureLayer(k.READ_FRAMEBUFFER,k.COLOR_ATTACHMENT0,_t.__webglTexture,J,pt+wn):k.framebufferTexture2D(k.READ_FRAMEBUFFER,k.COLOR_ATTACHMENT0,k.TEXTURE_2D,_t.__webglTexture,J),bi?k.framebufferTextureLayer(k.DRAW_FRAMEBUFFER,k.COLOR_ATTACHMENT0,Zt.__webglTexture,Ce,Ot+wn):k.framebufferTexture2D(k.DRAW_FRAMEBUFFER,k.COLOR_ATTACHMENT0,k.TEXTURE_2D,Zt.__webglTexture,Ce),J!==0?k.blitFramebuffer(Xe,rt,Xe+Ge,rt+Ae,He,mt,He+Ge,mt+Ae,k.COLOR_BUFFER_BIT,k.NEAREST):bi?k.copyTexSubImage3D(We,Ce,He,mt,Ot+wn,Xe,rt,Ge,Ae):k.copyTexSubImage2D(We,Ce,He,mt,Xe,rt,Ge,Ae);Se.bindFramebuffer(k.READ_FRAMEBUFFER,null),Se.bindFramebuffer(k.DRAW_FRAMEBUFFER,null)}else bi?M.isDataTexture||M.isData3DTexture?k.texSubImage3D(We,Ce,He,mt,Ot,Ge,Ae,Oe,Tt,Kt,Rt.data):L.isCompressedArrayTexture?k.compressedTexSubImage3D(We,Ce,He,mt,Ot,Ge,Ae,Oe,Tt,Rt.data):k.texSubImage3D(We,Ce,He,mt,Ot,Ge,Ae,Oe,Tt,Kt,Rt):M.isDataTexture?k.texSubImage2D(k.TEXTURE_2D,Ce,He,mt,Ge,Ae,Tt,Kt,Rt.data):M.isCompressedTexture?k.compressedTexSubImage2D(k.TEXTURE_2D,Ce,He,mt,Rt.width,Rt.height,Tt,Rt.data):k.texSubImage2D(k.TEXTURE_2D,Ce,He,mt,Ge,Ae,Tt,Kt,Rt);Se.pixelStorei(k.UNPACK_ROW_LENGTH,nn),Se.pixelStorei(k.UNPACK_IMAGE_HEIGHT,yt),Se.pixelStorei(k.UNPACK_SKIP_PIXELS,Mi),Se.pixelStorei(k.UNPACK_SKIP_ROWS,Qt),Se.pixelStorei(k.UNPACK_SKIP_IMAGES,Or),Ce===0&&L.generateMipmaps===!0&&L.mipmapsAutoUpdate===!0&&k.generateMipmap(We),Se.unbindTexture()},this.initRenderTarget=function(M){qe.get(M).__webglFramebuffer===void 0&&$e.setupRenderTarget(M)},this.initTexture=function(M){M.isCubeTexture?$e.setTextureCube(M,0):M.isData3DTexture?$e.setTexture3D(M,0):M.isDataArrayTexture||M.isCompressedArrayTexture?$e.setTexture2DArray(M,0):$e.setTexture2D(M,0),Se.unbindTexture()},this.resetState=function(){q=0,G=0,ue=null,Se.reset(),be.reset()},typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}get coordinateSystem(){return bn}get outputColorSpace(){return this._outputColorSpace}set outputColorSpace(e){this._outputColorSpace=e;let t=this.getContext();t.drawingBufferColorSpace=gt._getDrawingBufferColorSpace(e),t.unpackColorSpace=gt._getUnpackColorSpace()}};var Gc=[0,.5,.7,.9,1];function tl(i,e=1){return Math.max(0,Math.min(i,e))}function _i(i){let e=tl(i);return e*e*(3-2*e)}function Bv(i){let{lengthMm:e,depthMm:t,widthMm:n,sealMm:s}=i,r=i.style==="pillow"||i.style==="side-gusset",a=[],o=0;function l(h,f,d,u="panel"){a.push({id:h,name:f,x0:o,x1:o+d,kind:u}),o+=d}function c(h,f){n>0&&(l(h+"-a",f+"外折",n/2,"gusset"),l(h+"-b",f+"内折",n/2,"gusset"))}return r?(l("fin-left","背封左翼",s,"seal"),l("back-left","背面左半",e/2),c("left","左侧"),l("front","正面",e),c("right","右侧"),l("back-right","背面右半",e/2),l("fin-right","背封右翼",s,"seal")):(l("front","正面",t),c("bottom","底部"),l("back","背面",t)),{fin:r,strips:a,web:o,pitch:r?t:e,notchDepth:Math.min(3,s/3)}}function Hc(i,e,t){return Array.from({length:t+1},(n,s)=>i+(e-i)*s/t)}function zv(i,e){return[...i,...e.filter(t=>i.every(n=>Math.abs(t-n)>.15))].sort((t,n)=>t-n).filter((t,n,s)=>!n||t-s[n-1]>1e-6)}function wd(i,e){if(e<1e-7)return 0;let t=0,n=Math.PI/2;for(let s=0;s<20;s++){let r=(t+n)/2;i*(1-Math.cos(r))<e*r?t=r:n=r}return(t+n)/2}function Vv(i,e,t){if(e===0)return[t,0];let n=i/e,s=t/n;return[n*Math.sin(s),n*(Math.cos(s)-Math.cos(e))]}function Gv(i,e,t,n){let{lengthMm:s,depthMm:r,widthMm:a,sealMm:o,endSealMm:l,zipperOffsetMm:c,tearNotchMm:h}=i,{fold:f,seal:d,fill:u,close:p}=t,_=a/2,m=s/2-o,g=r-(c?c+2:l),b=i.boardThicknessMm*f,w=(1-d)*f*Math.min(3,r*.02),S=[0,r-l,r];c&&S.push(r-c-2,r-c,r-c+2),h&&S.push(r-h-1.5,r-h,r-h+1.5);let E=zv(S,Hc(0,g,22)),T=[0,...Hc(o,s-o,24),s],x=Math.PI*f,v=Math.cos(x),N=Math.sin(x),C=(1-f)*Math.PI/2,R=Math.cos(C),D=Math.sin(C),H=($,Y,oe)=>[$*R+(r-Y)*D,$*D+Y*R,oe],P=.13*f+.87*u,F=Math.min(_*.993,m*.61,g*.28)*P,q=_?F:Math.min(m*.4,g*.19)*P,G=E.map($=>{let Y=_i((g-$)/(g*.45)),oe=_?1-.25*_i($/g):_i($/(g*.42)),V=(1-p)*f*Math.min(s,r)*.06*(1-Y),de=wd(m,q*Y*oe+V),Q=c?Math.max(0,1-Math.abs(r-c-$)/2)*.9*f:0,te=h?Math.max(0,1-Math.abs(r-h-$)/1.5)*e.notchDepth*p:0;return T.map(ie=>{let _e=tl(ie-o,2*m)-m,[Ve,ze]=Vv(m,de,_e),Ne=ie<o?te-o:ie>s-o?o-te:0,Ke=(b*(_?1.5:.5)+w)*(_?1:_i($/2));return[s/2+Ve+Ne,ze+Ke+Q*_i((m-Math.abs(_e))/4)]})}),ue=G[0].map(([$,Y])=>{let oe=Math.sqrt(Math.max(0,_*_-Y*Y));return{x:$,z:Y,length:oe,dy:-oe*(1+v),dz:-oe*N}});function z($,Y){let oe=E[$];return G[$].map(([V,de],Q)=>{let{dy:te,dz:ie}=ue[Q];return Y?H(V,oe,de):H(V,te-oe*v,ie-oe*N-de)})}let ee=($,Y=!1)=>T.slice(1).map((oe,V)=>oe<=o||T[V]>=s-o||$>=r-l?"seal":Y?"gusset":c&&Math.abs($-r+c)<=2?"zipper":"panel");for(let $=E.length-1;$>=0;$--)n(z($,!0),ee((E[$]+E[$+1])/2));_&&(n(ue.map(({x:$,length:Y})=>H($,-Y*v,-Y*N)),ee(0,!0)),n(z(0,!1),ee(0,!0)));for(let $=1;$<E.length;$++)n(z($,!1),ee((E[$]+E[$-1])/2))}function Hv(i,e,t,n){let{lengthMm:s,depthMm:r,widthMm:a,sealMm:o,endSealMm:l}=i,{fold:c,seal:h,fill:f,close:d}=t,u=a/2,p=s/2,_=e.web/2,m=[0,...Hc(l,r-l,24),r],g=i.boardThicknessMm*c,b=.12*c+.88*f,w=(r-2*l)*.38,S=12;for(let E=0;E<m.length;E++){let q=function(z,ee,$){let[Y,oe]=F[F.length-1];F.push([Y+z*Math.cos(ee*c),oe-z*Math.sin(ee*c)]),P.push($)},T=m[E],x=_i((T-l)/w),v=_i((r-l-T)/w),N=b*x*v+(1-d)*c*(1-v)*.26,C=u?Math.min(u*.98,w*.5)*N+g*1.5:0,R=Math.min(p*(u?.1:.56),w*(u?.1:.5))*N,D=wd(p,R+(u?0:g*.5)),H=u?Math.asin(tl(C/u)):0,P=[],F=[[0,C+R]];for(let z=0;z<S;z++)q(p/S,D*(z+.5)/S,"panel");u&&(q(u,Math.PI-H,"gusset"),q(u,H,"gusset"));for(let z=0;z<S;z++)q(p/S,Math.PI-D*(1-(z+.5)/S),"panel");let G=z=>{let ee=F.map(([oe,V])=>[_+z*oe,T,V]),$=ee[ee.length-1];$[0]+=z*g/2;let Y=Math.PI/2*c+z*h*(Math.PI/2-.06);return ee.push([$[0]+z*o*Math.cos(Y),T,$[2]-o*Math.sin(Y)-z*g*h/2]),ee},ue=["seal",...P.slice().reverse(),...P,"seal"];n([...G(-1).reverse(),...G(1).slice(1)],E===1||E===m.length-1?ue.fill("seal"):ue,!0)}}function Nr(i,e=1){let t=Number.isFinite(e)?tl(e):1,[n,s,r,a]=Gc.slice(1).map((m,g)=>_i((t-Gc[g])/(m-Gc[g]))),o=Bv(i),l=[],c=[],h=[],f=[1/0,1/0,1/0],d=[-1/0,-1/0,-1/0];function u(m,g,b=!1){let w=l.length;for(let S of m){for(let E=0;E<3;E++)f[E]=Math.min(f[E],S[E]),d[E]=Math.max(d[E],S[E]);l.push(S)}if(w!==0)for(let S=0;S<g.length;S++){let E=w+S-m.length,T=w+S;b?c.push([E,E+1,T],[T,E+1,T+1]):c.push([E,T,E+1],[T,T+1,E+1]),h.push(g[S],g[S])}}(o.fin?Hv:Gv)(i,o,{fold:n,seal:s,fill:r,close:a},u);let _={min:f,max:d,size:d.map((m,g)=>m-f[g])};return{vertices:l,faces:c,faceKinds:h,bbox:_,triangleCount:c.length,vertexCount:l.length}}var Ue=Ct("react/jsx-runtime"),Wv=5200,Ed=1.25,Lr={yaw:-.62,pitch:.38,zoom:1},Ad={panel:"#b7cae1",glue:"#e3c48b",dust:"#9dc6b0",tuck:"#a8c1e6",lip:"#d4b7df",major:"#a8c1e6",minor:"#b1d2bf"};function nl(i,e,t){return i<e?e:i>t?t:i}function Bi({name:i,size:e=13}){let t={play:(0,Ue.jsx)("path",{d:"M8 5v14l11-7L8 5Z"}),pause:(0,Ue.jsx)("path",{d:"M9 5v14M15 5v14"}),unfold:(0,Ue.jsx)("path",{d:"M4 8V4h4M20 8V4h-4M4 16v4h4M20 16v4h-4M8 12h8"}),fold:(0,Ue.jsx)("path",{d:"M9 4 4 8l5 4M15 4l5 4-5 4M9 20l-5-4 5-4M15 20l5-4-5-4"}),fit:(0,Ue.jsx)("path",{d:"M4 9V5h4M20 9V5h-4M4 15v4h4M20 15v4h-4"}),cube:(0,Ue.jsxs)(Ue.Fragment,{children:[(0,Ue.jsx)("path",{d:"M12 3 4 7v10l8 4 8-4V7l-8-4Z"}),(0,Ue.jsx)("path",{d:"M4 7l8 4 8-4M12 11v10"})]}),alert:(0,Ue.jsxs)(Ue.Fragment,{children:[(0,Ue.jsx)("path",{d:"M12 3 2.8 20h18.4L12 3Z"}),(0,Ue.jsx)("path",{d:"M12 9v5M12 17v.4"})]})};return(0,Ue.jsx)("svg",{width:e,height:e,viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:"1.8",strokeLinecap:"round",strokeLinejoin:"round","aria-hidden":"true",children:t[i]||t.cube})}function Td({title:i,desc:e}){return(0,Ue.jsxs)("div",{className:"fpack-empty",children:[(0,Ue.jsx)("div",{className:"fpack-empty-icon","aria-hidden":"true",children:(0,Ue.jsx)(Bi,{name:"cube",size:18})}),(0,Ue.jsx)("div",{className:"fpack-empty-title",children:i}),(0,Ue.jsx)("div",{className:"fpack-empty-desc",children:e})]})}function Xv(i,e){if(!Array.isArray(i)||i.length<3)return null;let t=new ps;t.moveTo(i[0][0],i[0][1]);for(let a=1;a<i.length;a+=1)t.lineTo(i[a][0],i[a][1]);t.closePath();let n=nl(e,.2,10),s=Math.min(n*.22,.16),r=new ur(t,{depth:n-2*s,bevelEnabled:!0,bevelSegments:1,bevelSize:s,bevelOffset:-s,bevelThickness:s,curveSegments:3,steps:1});return r.translate(0,0,-n/2+s),r.computeVertexNormals(),r}function qv(i){let e=new At;return e.set(i[0],i[1],i[2],i[3],i[4],i[5],i[6],i[7],i[8],i[9],i[10],i[11],i[12],i[13],i[14],i[15]),e}function Yv(i,e){try{let t=new st(i||"#dbe5f1");return t.lerp(new st("#ffffff"),e),t}catch{return new st("#dbe5f1")}}function Zv(i){let e=new on,t=[],n=[],s=[],r=new Map;i.faces.forEach((l,c)=>{let h=i.faceKinds?.[c]||"panel";r.has(h)||r.set(h,new Map);let f=r.get(h),d=new st(Wr[h]);for(let u of l)f.has(u)||(f.set(u,s.length),s.push(u),n.push(d.r,d.g,d.b)),t.push(f.get(u))}),e.setIndex(t),e.setAttribute("position",new Sn(new Float32Array(s.length*3),3).setUsage(Sc)),e.setAttribute("color",new Nt(n,3));let a=new gs({vertexColors:!0,roughness:.36,metalness:.06,side:_n}),o=new dn(e,a);return o.castShadow=!0,o.receiveShadow=!0,o.userData.sources=s,o}function Cd(i,e){let t=i.geometry,n=t.attributes.position;i.userData.sources.forEach((s,r)=>n.setXYZ(r,...e.vertices[s])),n.needsUpdate=!0,t.computeVertexNormals(),t.computeBoundingSphere()}function Rd({scene:i,onUnavailable:e}){let t=i.box.fold,n=(0,ut.useMemo)(()=>Wi(t),[t]),s=i.spec.family==="flexible",r=!n&&i.box.mesh.vertices.length>=3,[a,o]=(0,ut.useState)(1),[l,c]=(0,ut.useState)(!1),[h,f]=(0,ut.useState)(Lr),[d,u]=(0,ut.useState)({width:0,height:0}),[p,_]=(0,ut.useState)(""),[m,g]=(0,ut.useState)(!1),b=(0,ut.useRef)(null),w=(0,ut.useRef)(null),S=(0,ut.useRef)(null),E=(0,ut.useRef)(null),T=(0,ut.useRef)(null),x=(0,ut.useRef)(null),v=(0,ut.useRef)(null),N=(0,ut.useRef)(1),C=(0,ut.useRef)(Lr),R=(0,ut.useRef)(!1),D=(0,ut.useMemo)(()=>{if(n)return zr(n,8);if(r){let Q=i.box.mesh.vertices,te=[1/0,1/0,1/0],ie=[-1/0,-1/0,-1/0];for(let ze of Q)for(let Ne=0;Ne<3;Ne+=1)te[Ne]=Math.min(te[Ne],ze[Ne]),ie[Ne]=Math.max(ie[Ne],ze[Ne]);let _e=[(te[0]+ie[0])/2,(te[1]+ie[1])/2,(te[2]+ie[2])/2],Ve=[ie[0]-te[0],ie[1]-te[1],ie[2]-te[2]];return{min:te,max:ie,center:_e,size:Ve,radius:Math.max(1,Math.hypot(...Ve)/2)}}return null},[n,r,i.box.mesh.vertices]);(0,ut.useEffect)(()=>{N.current=a},[a]),(0,ut.useEffect)(()=>{C.current=h},[h]),(0,ut.useEffect)(()=>{R.current=l},[l]),(0,ut.useEffect)(()=>{if(typeof window>"u"||!window.matchMedia)return;let Q=null;try{Q=window.matchMedia("(prefers-reduced-motion: reduce)")}catch{return}g(!!Q.matches);let te=ie=>g(!!ie.matches);return typeof Q.addEventListener=="function"&&Q.addEventListener("change",te),()=>{typeof Q.removeEventListener=="function"&&Q.removeEventListener("change",te)}},[]),(0,ut.useEffect)(()=>{let Q=b.current;if(!Q||typeof ResizeObserver>"u")return;let te=new ResizeObserver(_e=>{let Ve=_e[0];Ve&&u({width:Math.max(1,Math.round(Ve.contentRect.width)),height:Math.max(1,Math.round(Ve.contentRect.height))})});te.observe(Q);let ie=Q.getBoundingClientRect();return u({width:Math.max(1,Math.round(ie.width)),height:Math.max(1,Math.round(ie.height))}),()=>te.disconnect()},[]),(0,ut.useEffect)(()=>{let Q=b.current;if(!Q||!D)return;let te=null;try{te=new Qo({antialias:!0,alpha:!0,powerPreference:"high-performance"})}catch(xe){typeof console<"u"&&console.warn&&console.warn("[planb-pack-print] WebGL 不可用，降级 Canvas 2D："+String(xe&&xe.message?xe.message:xe)),typeof e=="function"&&e();return}te.setPixelRatio(Math.min(2,typeof window<"u"&&window.devicePixelRatio||1)),te.setClearColor(0,0),te.outputColorSpace=sn,te.toneMapping=yr,te.toneMappingExposure=.92,te.shadowMap.enabled=!0,te.shadowMap.type=Li,Q.appendChild(te.domElement),te.domElement.className="fpack-canvas",te.domElement.setAttribute("role","img"),te.domElement.setAttribute("aria-label",i.spec.styleName+" 3D 成型预览，可拖拽旋转、滚轮缩放"),w.current=te;let ie=new Zs;S.current=ie;let _e=new O(D.center[0],D.center[1],D.center[2]),Ve=Math.max(10,D.radius);x.current={center:_e,radius:Ve,current:D};let ze=new rn(34,1,Math.max(.1,Ve/200),Ve*30);E.current=ze,ie.add(new vr(16777215,.22)),ie.add(new mr(16777215,14148334,.72));let Ne=new vs(16777215,1.65);Ne.position.set(-Ve*1.6,Ve*2.5,Ve*1.9),Ne.castShadow=!0,Ne.shadow.mapSize.set(1024,1024),Ne.shadow.camera.left=-Ve*1.8,Ne.shadow.camera.right=Ve*1.8,Ne.shadow.camera.top=Ve*2.2,Ne.shadow.camera.bottom=-Ve*1.8,Ne.shadow.camera.near=.1,Ne.shadow.camera.far=Ve*8,Ne.shadow.bias=-8e-4,ie.add(Ne);let Ke=new vs(16777215,.42);Ke.position.set(Ve*2.1,Ve*1.4,-Ve*1.4),ie.add(Ke);let se=new Kn;se.name="box",ie.add(se),T.current=se;let ge=D.min[1]-Math.max(.2,Ve*.006),fe=new dn(new tr(Ve*3.2,72),new fr({color:1846074,opacity:.16,transparent:!0}));fe.rotation.x=-Math.PI/2,fe.position.set(_e.x,ge,_e.z),fe.receiveShadow=!0,fe.name="ground",ie.add(fe);let Le=new _r(Ve*4.2,18,13358818,15002353);return Le.name="grid",Le.position.y=ge-.03,Le.material.opacity=.26,Le.material.transparent=!0,ie.add(Le),f(Lr),()=>{ie.traverse(xe=>{xe.geometry?.dispose(),xe.material?.dispose()}),Ne.shadow.dispose(),te.dispose(),te.domElement.parentNode&&te.domElement.parentNode.removeChild(te.domElement),w.current=null,S.current=null,E.current=null,T.current=null}},[D]),(0,ut.useEffect)(()=>{let Q=T.current;if(!Q||!D)return;for(;Q.children.length>0;)Q.children.pop().traverse?.(_e=>{_e.geometry&&_e.geometry.dispose(),_e.material&&_e.material.dispose()});if(s||r){let ie=s?Nr(i.spec,1):i.box.mesh,_e=Zv(ie);Cd(_e,ie),Q.add(_e);return}if(!n&&!s)return;let te=Number(i.box.dimensions?.boardThicknessMm||i.spec.boardThicknessMm)||.42;for(let ie of n.nodes){let _e=Xv(ie.polygon,te);if(!_e)continue;let Ve=ie.color||Ad[ie.kind]||Ad.panel,ze=new gs({color:Yv(Ve,.015),roughness:.72,metalness:.01,side:_n,envMapIntensity:.45}),Ne=new dn(_e,ze);Ne.matrixAutoUpdate=!1,Ne.castShadow=!0,Ne.receiveShadow=!0,Ne.userData.nodeId=ie.id;let Ke=new nr(_e,28),se=new Ii({color:4281963,transparent:!0,opacity:.82}),ge=new us(Ke,se);Ne.add(ge),Q.add(Ne)}_("")},[n,D,s,r,i]),(0,ut.useEffect)(()=>{let Q=w.current,te=E.current;if(!Q||!te)return;let ie=Math.max(1,d.width),_e=Math.max(1,d.height);Q.setSize(ie,_e,!1),te.aspect=ie/_e,te.updateProjectionMatrix()},[d,D]),(0,ut.useEffect)(()=>{let Q=0,te=0,ie=-1,_e=null,Ve=ze=>{let Ne=w.current,Ke=S.current,se=E.current,ge=T.current,fe=x.current;if(Ne&&Ke&&se&&ge&&fe){let Le=te?Math.min(.08,(ze-te)/1e3):0;if(te=ze,R.current){let Be=Math.min(1,N.current+Le/(Wv/1e3));N.current=Be,o(Be),Be>=1&&(R.current=!1,c(!1))}let xe=N.current;if(xe!==ie){if(ie=xe,_e=null,s){let Be=Nr(i.spec,xe);Cd(ge.children[0],Be),fe.current=Be.bbox}else if(n){let Be=Is(n,xe);fe.current=Hr(n,Be);for(let et=0;et<n.nodes.length;et+=1){let tt=ge.children[et];tt&&(tt.matrix.copy(qv(Be[et])),tt.matrixWorldNeedsUpdate=!0)}}}let Qe=C.current;if(Qe!==_e){_e=Qe;let Be=Qe.pitch,et=Qe.yaw,{min:tt,max:dt}=fe.current;fe.center.set(...tt.map((qe,$e)=>(dt[$e]+qe)/2));let k=tt[1]-Math.max(i.spec.boardThicknessMm,fe.radius*.002);Ke.getObjectByName("ground").position.set(fe.center.x,k,fe.center.z),Ke.getObjectByName("grid").position.y=k-.03;let It=new O(Math.sin(et)*Math.cos(Be),Math.sin(Be),Math.cos(et)*Math.cos(Be)),ot=new O(Math.cos(et),0,-Math.sin(et)),St=new O().crossVectors(It,ot),Se=Math.tan(se.fov*Math.PI/360)*.79,Et=1;for(let qe of[tt[0],dt[0]])for(let $e of[tt[1],dt[1]])for(let A of[tt[2],dt[2]]){let y=new O(qe,$e,A).sub(fe.center),W=Math.max(Math.abs(y.dot(ot))/se.aspect,Math.abs(y.dot(St)));Et=Math.max(Et,y.dot(It)+W/Se)}Et/=nl(Qe.zoom,.5,4),se.far=Math.max(Et+fe.radius*5,30*fe.radius),se.position.copy(fe.center).addScaledVector(It,Et),se.lookAt(fe.center),se.updateProjectionMatrix(),Ne.render(Ke,se)}}Q=requestAnimationFrame(Ve)};return Q=requestAnimationFrame(Ve),()=>cancelAnimationFrame(Q)},[n,i,s,d]);let H=(0,ut.useCallback)(Q=>{if(Q.button!==0&&Q.pointerType==="mouse")return;let te=w.current&&w.current.domElement;if(te){v.current={x:Q.clientX,y:Q.clientY,yaw:C.current.yaw,pitch:C.current.pitch};try{te.setPointerCapture(Q.pointerId)}catch{}}},[]),P=(0,ut.useCallback)(Q=>{let te=v.current;if(!te)return;let ie={...C.current,yaw:te.yaw+(Q.clientX-te.x)*.0085,pitch:nl(te.pitch+(Q.clientY-te.y)*.006,-Ed,Ed)};C.current=ie,f(ie)},[]),F=(0,ut.useCallback)(Q=>{let te=w.current&&w.current.domElement;if(v.current=null,te&&Q&&typeof Q.pointerId=="number")try{te.hasPointerCapture&&te.hasPointerCapture(Q.pointerId)&&te.releasePointerCapture(Q.pointerId)}catch{}},[]),q=(0,ut.useCallback)(()=>{C.current=Lr,f(Lr)},[]),G=(0,ut.useCallback)(()=>{if(n){if(R.current){R.current=!1,c(!1);return}N.current>=.999&&(N.current=0,o(0)),R.current=!0,c(!0)}},[n,s]),ue=(0,ut.useCallback)(Q=>{if(!n)return;R.current=!1,c(!1);let te=Gr(n,Q);N.current=te,o(te)},[n]);if((0,ut.useEffect)(()=>{let Q=w.current&&w.current.domElement;if(!Q)return;let te=ie=>{ie.preventDefault();let _e=C.current,Ve={..._e,zoom:nl(_e.zoom*Math.exp(-ie.deltaY*.0014),.5,4)};C.current=Ve,f(Ve)};return Q.addEventListener("wheel",te,{passive:!1}),()=>Q.removeEventListener("wheel",te)}),!n&&!r)return i.svgAnalysis||i.spec&&i.spec.style==="custom-svg"?(0,Ue.jsx)(Td,{title:"上传 SVG 只有 2D 刀版数据",desc:"SVG 未提供折叠树/盒高/拼装关系，无法自动生成 3D 折叠。请切到「2D 刀模」查看刀线与工艺分色图层；需要 3D 请使用参数化盒型。"}):(0,Ue.jsx)(Td,{title:"方案没有折叠树或网格数据",desc:"这个 .pack 只有刀模/拼版等 2D 数据。用 pack_scheme_generate 或 pack_3d_export 重新生成，即可查看 3D 折叠动画。"});let z=n?Vr(n,a):{rows:[],activeIndex:-1},ee=z.activeIndex>=0?z.rows[z.activeIndex]:null,$=ee||z.rows.find(Q=>Q.state==="pending")||null,Y=s?"成型":"折叠",oe=a>=.999?s?"已成袋。充填外形为几何估算，封口质量须试机验证。":"全部折叠阶段已完成，盒体处于完全折合状态。":$?$.description||"沿压痕把"+$.label+"折到目标角度。":"拖动进度查看折叠过程。",V=t&&t.foldedBBox&&Array.isArray(t.foldedBBox.size)?t.foldedBBox.size:null,de=i.box.flat.widthMm>0?[i.box.flat.widthMm,i.box.flat.heightMm]:null;return(0,Ue.jsxs)("div",{className:"fpack-viewer",children:[(0,Ue.jsxs)("div",{className:"fpack-viewer-stage",children:[(0,Ue.jsxs)("div",{className:"fpack-viewer-toolbar",children:[(0,Ue.jsxs)("button",{type:"button",className:"fpack-btn is-primary",onClick:G,"aria-label":(l?"暂停":"播放")+Y+"动画",disabled:!n&&!s,children:[(0,Ue.jsx)(Bi,{name:l?"pause":"play",size:12}),(0,Ue.jsx)("span",{children:l?"暂停":"播放"})]}),(0,Ue.jsxs)("button",{type:"button",className:"fpack-btn",onClick:()=>{R.current=!1,c(!1),N.current=0,o(0)},disabled:!n&&!s,children:[(0,Ue.jsx)(Bi,{name:"unfold",size:12}),(0,Ue.jsx)("span",{children:"展开"})]}),(0,Ue.jsxs)("button",{type:"button",className:"fpack-btn",onClick:()=>{R.current=!1,c(!1),N.current=1,o(1)},disabled:!n&&!s,children:[(0,Ue.jsx)(Bi,{name:"fold",size:12}),(0,Ue.jsx)("span",{children:s?"成袋":"折合"})]}),(0,Ue.jsxs)("label",{className:"fpack-field fpack-progress-field",children:[(0,Ue.jsxs)("span",{className:"fpack-field-label",children:[Y,"进度"]}),(0,Ue.jsx)("input",{className:"fpack-slider",type:"range",min:"0",max:"1000",step:"1",value:Math.round(a*1e3),onChange:Q=>{let te=Number(Q.target.value)/1e3;R.current=!1,c(!1),N.current=te,o(te)},"aria-label":Y+"进度",disabled:!n&&!s}),(0,Ue.jsx)("span",{className:"fpack-field-value",children:hn(a*100,0)})]}),(0,Ue.jsx)("span",{className:"fpack-toolbar-spacer"}),(0,Ue.jsxs)("button",{type:"button",className:"fpack-btn",onClick:q,"aria-label":"适配视图并重置视角",children:[(0,Ue.jsx)(Bi,{name:"fit",size:12}),(0,Ue.jsx)("span",{children:"适配视图"})]})]}),(0,Ue.jsxs)("div",{className:"fpack-canvas-wrap",ref:b,onPointerDown:H,onPointerMove:P,onPointerUp:F,onPointerCancel:F,onPointerLeave:Q=>{v.current&&!Q.buttons&&F(Q)},onDoubleClick:q,children:[(0,Ue.jsxs)("div",{className:"fpack-canvas-overlay",children:[(0,Ue.jsxs)("span",{className:"fpack-canvas-chip",children:[(0,Ue.jsx)(Bi,{name:"cube",size:11}),s?i.spec.styleName:r?"静态折合网格":"标称板厚 · "+n.nodes.length+" 面板"]}),r?null:(0,Ue.jsx)("span",{className:"fpack-canvas-chip "+(ee?"is-accent":""),children:ee?ee.label:a>=.999?"已成型":"平面展开"}),V?(0,Ue.jsx)("span",{className:"fpack-canvas-chip",children:Ns(V[0],V[1],V[2])}):null]}),p?(0,Ue.jsxs)("div",{className:"fpack-canvas-fallback",role:"alert",children:[(0,Ue.jsx)("div",{className:"fpack-empty-title",children:"3D 视图不可用"}),(0,Ue.jsxs)("div",{className:"fpack-empty-desc",children:[p,"。可切到「2D 刀模」查看结构图。"]})]}):null,(0,Ue.jsx)("span",{className:"fpack-canvas-hint",children:"拖拽旋转 · 滚轮缩放 · 双击复位"})]})]}),(0,Ue.jsxs)("aside",{className:"fpack-steps",children:[(0,Ue.jsxs)("div",{className:"fpack-steps-head",children:[(0,Ue.jsxs)("span",{className:"fpack-steps-title",children:[Y,"步骤"]}),n?(0,Ue.jsxs)("span",{className:"fpack-steps-count",children:[z.rows.filter(Q=>Q.state==="done").length,"/",z.rows.length]}):(0,Ue.jsx)("span",{className:"fpack-tag",children:"静态"})]}),n?(0,Ue.jsx)("div",{className:"fpack-step-list",children:z.rows.map((Q,te)=>(0,Ue.jsxs)("button",{type:"button",className:"fpack-step is-"+Q.state,onClick:()=>ue(Q.id),"aria-label":"跳到"+Q.label,title:Q.description||Q.label,children:[(0,Ue.jsx)("span",{className:"fpack-step-index",children:te+1}),(0,Ue.jsxs)("span",{className:"fpack-step-main",children:[(0,Ue.jsx)("span",{className:"fpack-step-name",children:Q.label}),(0,Ue.jsx)("span",{className:"fpack-step-bar",children:(0,Ue.jsx)("span",{className:"fpack-step-fill",style:{width:Math.round(Q.progress*100)+"%"}})})]}),(0,Ue.jsxs)("span",{className:"fpack-step-pct",children:[Math.round(Q.progress*100),"%"]})]},Q.id))}):(0,Ue.jsx)("div",{className:"fpack-steps-note",children:"方案没有折叠树，按完全折合网格静态显示，不能播放折叠动画。"}),(0,Ue.jsxs)("div",{className:"fpack-step-desc",children:[(0,Ue.jsx)(Bi,{name:"alert",size:12}),(0,Ue.jsx)("span",{children:oe})]}),(0,Ue.jsxs)("div",{className:"fpack-steps-meta",children:[de?(0,Ue.jsxs)("span",{children:["展开 ",vt(de[0],0)," × ",vt(de[1],0)]}):null,(0,Ue.jsx)("span",{children:s?"膜面几何估算":"标称板厚 · 刚体运动学"}),m?(0,Ue.jsx)("span",{className:"fpack-tag",children:"已减少动效"}):null]})]})]})}var Mt=Ct("react");var Fe=Ct("react/jsx-runtime"),Jv=5200,$v=.35,Kv=6,Pd=1.32,Id={yaw:-.62,pitch:.42,zoom:1};function Vi(i,e,t){return i<e?e:i>t?t:i}function Qv(i){let e={surface:"#ffffff",surfaceMuted:"#f8fafc",line:"#e4e9f1",ink:"#0b1526",ink3:"#7d8b9c",accent:"#2f6fed",amber:"#d97706"};if(typeof window>"u"||!window.getComputedStyle||!i)return e;let t=null;try{t=window.getComputedStyle(i)}catch{return e}let n=(s,r)=>{try{return t.getPropertyValue(s).trim()||r}catch{return r}};return{surface:n("--surface",e.surface),surfaceMuted:n("--surface-muted",e.surfaceMuted),line:n("--line",e.line),ink:n("--ink",e.ink),ink3:n("--ink-3",e.ink3),accent:n("--accent",e.accent),amber:n("--amber",e.amber)}}function kr(i){let e=typeof i=="string"?i.trim():"";return/^#[0-9a-fA-F]{3}$/.test(e)?[parseInt(e[1]+e[1],16),parseInt(e[2]+e[2],16),parseInt(e[3]+e[3],16)]:/^#[0-9a-fA-F]{6}$/.test(e)?[parseInt(e.slice(1,3),16),parseInt(e.slice(3,5),16),parseInt(e.slice(5,7),16)]:[201,215,232]}function il(i,e,t){let n=Vi(Math.round(i[0]*e),0,255),s=Vi(Math.round(i[1]*e),0,255),r=Vi(Math.round(i[2]*e),0,255);return"rgba("+n+","+s+","+r+","+t+")"}function jv(i,e,t){let n=Math.cos(e),s=Math.sin(e),r=Math.cos(t),a=Math.sin(t);return o=>{let l=o[0]-i[0],c=o[1]-i[1],h=o[2]-i[2],f=l*n+h*s,d=-l*s+h*n,u=c*r-d*a,p=c*a+d*r;return[f,u,p]}}function e_(i,e){let t=Is(i,e),n=Hr(i,t),s=[];for(let r=0;r<i.nodes.length;r+=1){let a=i.nodes[r],o=t[r],l=a.polygon.map(u=>Ps(o,u)),c=lh(a.polygon),h=kr(ch(a)),f=0,d=[];for(let u of c){let p=l[u[0]],_=l[u[1]],m=l[u[2]];!p||!_||!m||(d.push({points:[p,_,m],base:h}),f+=(p[1]+_[1]+m[1])/3)}s.push({id:a.id,name:a.name,kind:a.kind,opacity:a.opacity,faces:d,outline:l,depthHint:f,stageProgress:a.stageRef?Vi((e-a.stageRef.start)/Math.max(1e-6,a.stageRef.end-a.stageRef.start),0,1):e})}return{groups:s,bounds:n}}function Nd(i){let e=i.vertices,t=[],n=[],s=Object.fromEntries(Object.entries(Wr).map(([o,l])=>[o,kr(l)]));for(let[o,l]of i.faces.entries()){let c=e[l[0]];for(let h=1;h+1<l.length;h+=1){let f=e[l[h]],d=e[l[h+1]];!c||!f||!d||n.push({points:[c,f,d],base:s[i.faceKinds?.[o]]||s.panel})}}t.push({id:"mesh",name:"折合网格",kind:"panel",opacity:1,faces:n,outline:[],depthHint:0,stageProgress:1});let r=[1/0,1/0,1/0],a=[-1/0,-1/0,-1/0];for(let o of e)for(let l=0;l<3;l+=1)o[l]<r[l]&&(r[l]=o[l]),o[l]>a[l]&&(a[l]=o[l]);return r[0]===1/0&&(r=[-1,-1,-1],a=[1,1,1]),{groups:t,bounds:{min:r,max:a}}}function t_(i){return[(i.min[0]+i.max[0])/2,(i.min[1]+i.max[1])/2,(i.min[2]+i.max[2])/2]}function Ld(i){let e=[i.max[0]-i.min[0],i.max[1]-i.min[1],i.max[2]-i.min[2]];return Math.max(1,Math.hypot(e[0],e[1],e[2])/2)}function n_(i,e){let t=0;for(let n of i)t+=e-n[2];return t/i.length}function i_(i,e,t,n){let s=i.getContext("2d");if(!s)return!1;let{theme:r,camera:a,geometry:o,staticRadius:l,meshMode:c}=n;s.clearRect(0,0,e,t);let h=s.createRadialGradient(e*.45,t*.34,Math.min(e,t)*.1,e*.5,t*.5,Math.max(e,t)*.78);h.addColorStop(0,r.surface),h.addColorStop(1,r.surfaceMuted),s.fillStyle=h,s.fillRect(0,0,e,t);let f=t_(o.bounds),d=l*3.2,u=jv(f,a.yaw,a.pitch),p=[],_=o.groups.map(R=>{let D=[];for(let F of R.faces){let q=F.points.map(u),G=q.map(z=>d-z[2]),ue=G.reduce((z,ee)=>z+ee,0)/G.length;D.push({points:q,depths:G,avgDepth:ue,base:F.base});for(let z of q)p.push(z)}let H=R.outline.map(u);R.id==="mesh"&&D.sort((F,q)=>q.avgDepth-F.avgDepth);let P=H.length>0?n_(H,d):0;return{...R,faces:D,outline:H,depth:D.length>0?D.reduce((F,q)=>F+q.avgDepth,0)/D.length:P}});if(p.length===0)return!1;let m=1/0,g=-1/0,b=1/0,w=-1/0;for(let R of p){let D=d-R[2],H=R[0]/D,P=R[1]/D;H<m&&(m=H),H>g&&(g=H),P<b&&(b=P),P>w&&(w=P)}let S=Math.max(1e-6,g-m),E=Math.max(1e-6,w-b),T=Math.min(e*.86/S,t*.86/E),x=(m+g)/2,v=(b+w)/2,N=R=>{let D=d-R[2],H=T*a.zoom/D;return{x:e/2+H*(R[0]-x),y:t/2-H*(R[1]-v),depth:D}},C=(()=>{let R=[-.42,.58,.7],D=Math.hypot(R[0],R[1],R[2]);return[R[0]/D,R[1]/D,R[2]/D]})();_.sort((R,D)=>D.depth-R.depth),s.lineJoin="round";for(let R of _){let D=Vi(R.opacity,.05,1);for(let H of R.faces){let[P,F,q]=H.points,G=F[0]-P[0],ue=F[1]-P[1],z=F[2]-P[2],ee=q[0]-P[0],$=q[1]-P[1],Y=q[2]-P[2],oe=ue*Y-z*$,V=z*ee-G*Y,de=G*$-ue*ee,Q=Math.hypot(oe,V,de)||1;oe/=Q,V/=Q,de/=Q;let ie=.52+.62*Math.abs(oe*C[0]+V*C[1]+de*C[2]),_e=N(P),Ve=N(F),ze=N(q);[_e,Ve,ze].every(Ne=>Number.isFinite(Ne.x)&&Number.isFinite(Ne.y))&&(s.beginPath(),s.moveTo(_e.x,_e.y),s.lineTo(Ve.x,Ve.y),s.lineTo(ze.x,ze.y),s.closePath(),s.fillStyle=il(H.base,ie,D),s.fill(),R.id==="mesh"&&(s.strokeStyle=s.fillStyle,s.lineWidth=.65,s.stroke()))}if(R.outline.length>=3){s.beginPath();let H=!1;for(let P of R.outline){let F=N(P);if(!Number.isFinite(F.x)||!Number.isFinite(F.y)){H=!1;continue}H?s.lineTo(F.x,F.y):(s.moveTo(F.x,F.y),H=!0)}if(H){s.closePath();let P=R.outline.length>0?kr(s_(R.kind)):[128,128,128];s.strokeStyle=il(P,.55,.6*D),s.lineWidth=.8,s.stroke()}}}if(!c){let R=o.bounds.min[1],H=[[o.bounds.min[0],R,o.bounds.min[2]],[o.bounds.max[0],R,o.bounds.min[2]],[o.bounds.max[0],R,o.bounds.max[2]],[o.bounds.min[0],R,o.bounds.max[2]]].map(P=>N(u(P)));s.beginPath(),H.forEach((P,F)=>{F===0?s.moveTo(P.x,P.y):s.lineTo(P.x,P.y)}),s.closePath(),s.fillStyle=il(kr(r.ink3),1,.06),s.fill(),s.strokeStyle=il(kr(r.line),1,.55),s.lineWidth=.7,s.stroke()}return!0}function s_(i){let e={panel:"#c9d7e8",glue:"#e4cfa8",dust:"#b7d3c4",tuck:"#b9c9e8",lip:"#d7c3e2",major:"#b9c9e8",minor:"#c8dccf"};return e[i]||e.panel}function zi({name:i,size:e=13}){let t={play:(0,Fe.jsx)("path",{d:"M8 5v14l11-7L8 5Z"}),pause:(0,Fe.jsx)("path",{d:"M9 5v14M15 5v14"}),unfold:(0,Fe.jsx)("path",{d:"M4 8V4h4M20 8V4h-4M4 16v4h4M20 16v4h-4M8 12h8"}),fold:(0,Fe.jsx)("path",{d:"M9 4 4 8l5 4M15 4l5 4-5 4M9 20l-5-4 5-4M15 20l5-4-5-4"}),fit:(0,Fe.jsx)("path",{d:"M4 9V5h4M20 9V5h-4M4 15v4h4M20 15v4h-4"}),cube:(0,Fe.jsxs)(Fe.Fragment,{children:[(0,Fe.jsx)("path",{d:"M12 3 4 7v10l8 4 8-4V7l-8-4Z"}),(0,Fe.jsx)("path",{d:"M4 7l8 4 8-4M12 11v10"})]}),alert:(0,Fe.jsxs)(Fe.Fragment,{children:[(0,Fe.jsx)("path",{d:"M12 3 2.8 20h18.4L12 3Z"}),(0,Fe.jsx)("path",{d:"M12 9v5M12 17v.4"})]})};return(0,Fe.jsx)("svg",{width:e,height:e,viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:"1.8",strokeLinecap:"round",strokeLinejoin:"round","aria-hidden":"true",children:t[i]||t.cube})}function r_({title:i,desc:e}){return(0,Fe.jsxs)("div",{className:"fpack-empty",children:[(0,Fe.jsx)("div",{className:"fpack-empty-icon","aria-hidden":"true",children:(0,Fe.jsx)(zi,{name:"cube",size:18})}),(0,Fe.jsx)("div",{className:"fpack-empty-title",children:i}),(0,Fe.jsx)("div",{className:"fpack-empty-desc",children:e})]})}function kd({scene:i}){let e=i.box.fold,t=(0,Mt.useMemo)(()=>Wi(e),[e]),n=!t&&i.box.mesh.vertices.length>=3,s=i.box.mesh,r=i.spec.family==="flexible",[a,o]=(0,Mt.useState)(1),[l,c]=(0,Mt.useState)(!1),[h,f]=(0,Mt.useState)(Id),[d,u]=(0,Mt.useState)({width:0,height:0}),[p,_]=(0,Mt.useState)(""),[m,g]=(0,Mt.useState)(!1),b=(0,Mt.useRef)(null),w=(0,Mt.useRef)(null),S=(0,Mt.useRef)(0),E=(0,Mt.useRef)(null),T=(0,Mt.useMemo)(()=>r?Nd(Nr(i.spec,a)):t?e_(t,a):n?Nd(s):null,[t,s,n,a,r,i.spec]),x=(0,Mt.useMemo)(()=>{if(t)return Ld(zr(t,8));if(n){let Y={min:[1/0,1/0,1/0],max:[-1/0,-1/0,-1/0]};for(let oe of s.vertices)for(let V=0;V<3;V+=1)oe[V]<Y.min[V]&&(Y.min[V]=oe[V]),oe[V]>Y.max[V]&&(Y.max[V]=oe[V]);return Ld(Y)}return 1},[t,n,s]),v=(0,Mt.useMemo)(()=>Qv(b.current),[d.width,d.height]);(0,Mt.useEffect)(()=>{if(typeof window>"u"||!window.matchMedia)return;let Y=null;try{Y=window.matchMedia("(prefers-reduced-motion: reduce)")}catch{return}g(!!Y.matches);let oe=V=>g(!!V.matches);if(typeof Y.addEventListener=="function")return Y.addEventListener("change",oe),()=>Y.removeEventListener("change",oe)},[]),(0,Mt.useEffect)(()=>{S.current=a},[a]),(0,Mt.useEffect)(()=>{let Y=b.current;if(!Y||typeof ResizeObserver>"u")return;let oe=new ResizeObserver(de=>{let Q=de[0];if(!Q)return;let te=Q.contentRect;u({width:Math.max(0,Math.round(te.width)),height:Math.max(0,Math.round(te.height))})});oe.observe(Y);let V=Y.getBoundingClientRect();return u({width:Math.max(0,Math.round(V.width)),height:Math.max(0,Math.round(V.height))}),()=>oe.disconnect()},[]),(0,Mt.useEffect)(()=>{let Y=w.current;if(!Y)return;let oe=typeof window<"u"?Math.min(2,window.devicePixelRatio||1):1,V=Math.max(1,d.width||640),de=Math.max(1,d.height||420);Y.width=Math.round(V*oe),Y.height=Math.round(de*oe),Y.style.width=V+"px",Y.style.height=de+"px";let Q=Y.getContext("2d");if(!Q){_("当前环境不支持 Canvas 2D");return}if(Q.setTransform(oe,0,0,oe,0,0),!!T)try{let te=i_(Y,V,de,{theme:v,camera:h,geometry:T,staticRadius:x,meshMode:n});_(te?"":"没有可渲染的几何图形")}catch(te){_("3D 预览渲染失败："+(te instanceof Error?te.message:String(te)))}},[T,h,d,v,x,n]),(0,Mt.useEffect)(()=>{if(!l)return;let Y=0,oe=0,V=de=>{oe||(oe=de);let Q=Math.min(.06,(de-oe)/1e3);oe=de;let te=S.current+Q/(Jv/1e3);if(te>=1){S.current=1,o(1),c(!1);return}S.current=te,o(te),Y=requestAnimationFrame(V)};return Y=requestAnimationFrame(V),()=>cancelAnimationFrame(Y)},[l]),(0,Mt.useEffect)(()=>{let Y=w.current;if(!Y)return;let oe=V=>{V.preventDefault();let de=Math.exp(-V.deltaY*.0014);f(Q=>({...Q,zoom:Vi(Q.zoom*de,$v,Kv)}))};return Y.addEventListener("wheel",oe,{passive:!1}),()=>Y.removeEventListener("wheel",oe)},[]);let N=(0,Mt.useCallback)(Y=>{if(Y.button!==0&&Y.pointerType==="mouse")return;let oe=w.current;if(oe){E.current={x:Y.clientX,y:Y.clientY,yaw:h.yaw,pitch:h.pitch};try{oe.setPointerCapture(Y.pointerId)}catch{}}},[h.yaw,h.pitch]),C=(0,Mt.useCallback)(Y=>{let oe=E.current;if(!oe)return;let V=Y.clientX-oe.x,de=Y.clientY-oe.y;f(Q=>({...Q,yaw:oe.yaw+V*.0085,pitch:Vi(oe.pitch+de*.006,-Pd,Pd)}))},[]),R=(0,Mt.useCallback)(Y=>{let oe=w.current;if(E.current=null,oe&&Y&&typeof Y.pointerId=="number")try{oe.hasPointerCapture&&oe.hasPointerCapture(Y.pointerId)&&oe.releasePointerCapture(Y.pointerId)}catch{}},[]),D=(0,Mt.useCallback)(()=>{f(Id)},[]),H=(0,Mt.useCallback)(()=>{if(!(!t&&!r)){if(l){c(!1);return}S.current>=.999&&(S.current=0,o(0)),c(!0)}},[t,r,l]),P=(0,Mt.useCallback)(Y=>{if(!t)return;c(!1);let oe=Gr(t,Y);S.current=oe,o(oe)},[t]);if(!T)return(0,Fe.jsx)(r_,{title:i.svgAnalysis||i.spec&&i.spec.style==="custom-svg"?"上传 SVG 只有 2D 刀版数据":"方案没有折叠树或网格数据",desc:i.svgAnalysis||i.spec&&i.spec.style==="custom-svg"?"SVG 未提供折叠树/盒高/拼装关系，无法自动生成 3D 折叠。请切到「2D 刀模」查看刀线与工艺分色图层；需要 3D 请使用参数化盒型。":"这个 .pack 只有刀模/拼版等 2D 数据。用 pack_scheme_generate 或 pack_3d_export 重新生成，即可查看 3D 折叠动画。"});let F=t?Vr(t,a):{rows:[],activeIndex:-1},q=r?"成型":"折叠",G=F.activeIndex>=0?F.rows[F.activeIndex]:null,ue=G||F.rows.find(Y=>Y.state==="pending")||null,z=a>=.999?r?"已成袋。充填外形为几何估算，封口质量须试机验证。":"全部折叠阶段已完成，盒体处于完全折合状态。":ue?ue.description||"沿压痕把"+ue.label+"折到目标角度。":"拖动进度查看折叠过程。",ee=e&&e.foldedBBox&&Array.isArray(e.foldedBBox.size)?e.foldedBBox.size:null,$=i.box.flat.widthMm>0?[i.box.flat.widthMm,i.box.flat.heightMm]:null;return(0,Fe.jsxs)("div",{className:"fpack-viewer",children:[(0,Fe.jsxs)("div",{className:"fpack-viewer-stage",children:[(0,Fe.jsxs)("div",{className:"fpack-viewer-toolbar",children:[(0,Fe.jsxs)("button",{type:"button",className:"fpack-btn is-primary",onClick:H,"aria-label":(l?"暂停":"播放")+q+"动画",title:l?"暂停":"播放",disabled:!t,children:[(0,Fe.jsx)(zi,{name:l?"pause":"play",size:12}),(0,Fe.jsx)("span",{children:l?"暂停":"播放"})]}),(0,Fe.jsxs)("button",{type:"button",className:"fpack-btn",onClick:()=>{c(!1),S.current=0,o(0)},"aria-label":r?"展开到平膜状态":"展开到平面刀模状态",disabled:!t,children:[(0,Fe.jsx)(zi,{name:"unfold",size:12}),(0,Fe.jsx)("span",{children:"展开"})]}),(0,Fe.jsxs)("button",{type:"button",className:"fpack-btn",onClick:()=>{c(!1),S.current=1,o(1)},"aria-label":r?"成型到成品袋状态":"折合到成品盒体状态",disabled:!t,children:[(0,Fe.jsx)(zi,{name:"fold",size:12}),(0,Fe.jsx)("span",{children:r?"成袋":"折合"})]}),(0,Fe.jsxs)("label",{className:"fpack-field fpack-progress-field",children:[(0,Fe.jsx)("span",{className:"fpack-field-label",children:r?"成型进度":"折叠进度"}),(0,Fe.jsx)("input",{className:"fpack-slider",type:"range",min:"0",max:"1000",step:"1",value:Math.round(a*1e3),onChange:Y=>{let oe=Number(Y.target.value)/1e3;c(!1),S.current=oe,o(oe)},"aria-label":q+"进度",disabled:!t}),(0,Fe.jsx)("span",{className:"fpack-field-value",children:hn(a*100,0)})]}),(0,Fe.jsx)("span",{className:"fpack-toolbar-spacer"}),(0,Fe.jsxs)("button",{type:"button",className:"fpack-btn",onClick:D,"aria-label":"适配视图并重置视角",children:[(0,Fe.jsx)(zi,{name:"fit",size:12}),(0,Fe.jsx)("span",{children:"适配视图"})]})]}),(0,Fe.jsxs)("div",{className:"fpack-canvas-wrap",ref:b,onPointerDown:N,onPointerMove:C,onPointerUp:R,onPointerCancel:R,onPointerLeave:Y=>{E.current&&!Y.buttons&&R(Y)},onDoubleClick:D,children:[(0,Fe.jsx)("canvas",{ref:w,className:"fpack-canvas",role:"img","aria-label":r?"软袋 3D 成型预览，可拖拽旋转、滚轮缩放":"盒型 3D 折叠预览，可拖拽旋转、滚轮缩放"}),(0,Fe.jsxs)("div",{className:"fpack-canvas-overlay",children:[(0,Fe.jsxs)("span",{className:"fpack-canvas-chip",children:[(0,Fe.jsx)(zi,{name:"cube",size:11}),r?i.spec.styleName:n?"静态折合网格":"折叠树 "+t.nodes.length+" 节点"]}),n?null:(0,Fe.jsx)("span",{className:"fpack-canvas-chip "+(G?"is-accent":""),children:G?G.label:a>=.999?"已成型":"平面展开"}),ee?(0,Fe.jsx)("span",{className:"fpack-canvas-chip",children:Ns(ee[0],ee[1],ee[2])}):null]}),p?(0,Fe.jsxs)("div",{className:"fpack-canvas-fallback",role:"alert",children:[(0,Fe.jsx)("div",{className:"fpack-empty-title",children:"3D 视图不可用"}),(0,Fe.jsxs)("div",{className:"fpack-empty-desc",children:[p,"。可切到「2D 刀模」查看结构图。"]})]}):null,(0,Fe.jsx)("span",{className:"fpack-canvas-hint",children:"拖拽旋转 · 滚轮缩放 · 双击复位"})]})]}),(0,Fe.jsxs)("aside",{className:"fpack-steps",children:[(0,Fe.jsxs)("div",{className:"fpack-steps-head",children:[(0,Fe.jsxs)("span",{className:"fpack-steps-title",children:[q,"步骤"]}),t?(0,Fe.jsxs)("span",{className:"fpack-steps-count",children:[F.rows.filter(Y=>Y.state==="done").length,"/",F.rows.length]}):(0,Fe.jsx)("span",{className:"fpack-tag",children:"静态"})]}),t?(0,Fe.jsx)("div",{className:"fpack-step-list",children:F.rows.map((Y,oe)=>(0,Fe.jsxs)("button",{type:"button",className:"fpack-step is-"+Y.state,onClick:()=>P(Y.id),"aria-label":"跳到"+Y.label,title:Y.description||Y.label,children:[(0,Fe.jsx)("span",{className:"fpack-step-index",children:oe+1}),(0,Fe.jsxs)("span",{className:"fpack-step-main",children:[(0,Fe.jsx)("span",{className:"fpack-step-name",children:Y.label}),(0,Fe.jsx)("span",{className:"fpack-step-bar",children:(0,Fe.jsx)("span",{className:"fpack-step-fill",style:{width:Math.round(Y.progress*100)+"%"}})})]}),(0,Fe.jsxs)("span",{className:"fpack-step-pct",children:[Math.round(Y.progress*100),"%"]})]},Y.id))}):(0,Fe.jsx)("div",{className:"fpack-steps-note",children:"方案没有折叠树，按完全折合网格静态显示，不能播放折叠动画。"}),(0,Fe.jsxs)("div",{className:"fpack-step-desc",children:[(0,Fe.jsx)(zi,{name:"alert",size:12}),(0,Fe.jsx)("span",{children:z})]}),(0,Fe.jsxs)("div",{className:"fpack-steps-meta",children:[$?(0,Fe.jsxs)("span",{children:["展开 ",vt($[0],0)," × ",vt($[1],0)]}):null,(0,Fe.jsx)("span",{children:r?"膜面几何估算":"刚体运动学示意"}),m?(0,Fe.jsx)("span",{className:"fpack-tag",children:"已减少动效"}):null]})]})]})}var Wc=Ct("react/jsx-runtime");function Ud({scene:i}){let[e,t]=(0,Dd.useState)(!1);return e?(0,Wc.jsx)(kd,{scene:i}):(0,Wc.jsx)(Rd,{scene:i,onUnavailable:()=>t(!0)})}var Gi=Ct("react");var Qb=Ct("react"),pe=Ct("react/jsx-runtime"),Fd={package:(0,pe.jsxs)(pe.Fragment,{children:[(0,pe.jsx)("path",{d:"M21 8 12 3 3 8v8l9 5 9-5V8Z"}),(0,pe.jsx)("path",{d:"m3 8 9 5 9-5M12 13v8"})]}),box:(0,pe.jsxs)(pe.Fragment,{children:[(0,pe.jsx)("path",{d:"M12 3 4 7v10l8 4 8-4V7l-8-4Z"}),(0,pe.jsx)("path",{d:"M4 7l8 4 8-4M12 11v10"})]}),cube:(0,pe.jsxs)(pe.Fragment,{children:[(0,pe.jsx)("path",{d:"M12 3 4 7v10l8 4 8-4V7l-8-4Z"}),(0,pe.jsx)("path",{d:"M4 7l8 4 8-4M12 11v10"})]}),grid:(0,pe.jsxs)(pe.Fragment,{children:[(0,pe.jsx)("rect",{x:"3",y:"3",width:"7",height:"7",rx:"1.5"}),(0,pe.jsx)("rect",{x:"14",y:"3",width:"7",height:"7",rx:"1.5"}),(0,pe.jsx)("rect",{x:"3",y:"14",width:"7",height:"7",rx:"1.5"}),(0,pe.jsx)("rect",{x:"14",y:"14",width:"7",height:"7",rx:"1.5"})]}),layers:(0,pe.jsxs)(pe.Fragment,{children:[(0,pe.jsx)("path",{d:"M12 3 3 8l9 5 9-5-9-5Z"}),(0,pe.jsx)("path",{d:"m3 13 9 5 9-5M3 18l9 5 9-5"})]}),sheet:(0,pe.jsxs)(pe.Fragment,{children:[(0,pe.jsx)("rect",{x:"4",y:"3",width:"16",height:"18",rx:"2"}),(0,pe.jsx)("path",{d:"M8 8h8M8 12h8M8 16h5"})]}),list:(0,pe.jsxs)(pe.Fragment,{children:[(0,pe.jsx)("path",{d:"M8 6h13M8 12h13M8 18h13"}),(0,pe.jsx)("path",{d:"M3.5 6h.01M3.5 12h.01M3.5 18h.01"})]}),quote:(0,pe.jsxs)(pe.Fragment,{children:[(0,pe.jsx)("path",{d:"M6 3h12a1 1 0 0 1 1 1v17l-3-2-2 2-2-2-2 2-2-2-3 2V4a1 1 0 0 1 1-1Z"}),(0,pe.jsx)("path",{d:"M9 8h6M9 12h6"})]}),alert:(0,pe.jsxs)(pe.Fragment,{children:[(0,pe.jsx)("path",{d:"M12 3 2.8 20h18.4L12 3Z"}),(0,pe.jsx)("path",{d:"M12 9v5M12 17v.4"})]}),info:(0,pe.jsxs)(pe.Fragment,{children:[(0,pe.jsx)("circle",{cx:"12",cy:"12",r:"9"}),(0,pe.jsx)("path",{d:"M12 11v6M12 7.5v.4"})]}),check:(0,pe.jsx)("path",{d:"M20 6 9 17l-5-5"}),chevron:(0,pe.jsx)("path",{d:"m9 6 6 6-6 6"}),play:(0,pe.jsx)("path",{d:"m8 5 11 7-11 7V5Z"}),pause:(0,pe.jsx)(pe.Fragment,{children:(0,pe.jsx)("path",{d:"M9 5v14M15 5v14"})}),reset:(0,pe.jsxs)(pe.Fragment,{children:[(0,pe.jsx)("path",{d:"M20 11a8 8 0 1 0-2.3 6"}),(0,pe.jsx)("path",{d:"M20 5v6h-6"})]}),zoomIn:(0,pe.jsxs)(pe.Fragment,{children:[(0,pe.jsx)("circle",{cx:"11",cy:"11",r:"7"}),(0,pe.jsx)("path",{d:"m20 20-3.5-3.5M11 8v6M8 11h6"})]}),zoomOut:(0,pe.jsxs)(pe.Fragment,{children:[(0,pe.jsx)("circle",{cx:"11",cy:"11",r:"7"}),(0,pe.jsx)("path",{d:"m20 20-3.5-3.5M8 11h6"})]}),ruler:(0,pe.jsxs)(pe.Fragment,{children:[(0,pe.jsx)("path",{d:"M3 17 17 3l4 4L7 21l-4-4Z"}),(0,pe.jsx)("path",{d:"m12 6 2 2M9 9l2 2M6 12l2 2"})]}),truck:(0,pe.jsxs)(pe.Fragment,{children:[(0,pe.jsx)("path",{d:"M3 6h11v11H3zM14 10h4l3 3v4h-7z"}),(0,pe.jsx)("circle",{cx:"7",cy:"18",r:"2"}),(0,pe.jsx)("circle",{cx:"18",cy:"18",r:"2"})]}),palette:(0,pe.jsxs)(pe.Fragment,{children:[(0,pe.jsx)("circle",{cx:"12",cy:"12",r:"9"}),(0,pe.jsx)("circle",{cx:"8",cy:"9",r:"1.2"}),(0,pe.jsx)("circle",{cx:"15",cy:"8",r:"1.2"}),(0,pe.jsx)("circle",{cx:"16",cy:"14",r:"1.2"})]}),clock:(0,pe.jsxs)(pe.Fragment,{children:[(0,pe.jsx)("circle",{cx:"12",cy:"12",r:"9"}),(0,pe.jsx)("path",{d:"M12 7v5l3.5 2"})]}),file:(0,pe.jsxs)(pe.Fragment,{children:[(0,pe.jsx)("path",{d:"M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5Z"}),(0,pe.jsx)("path",{d:"M14 3v5h5"})]}),factory:(0,pe.jsxs)(pe.Fragment,{children:[(0,pe.jsx)("path",{d:"M3 20V9l6 3V9l6 3V5h6v15H3Z"}),(0,pe.jsx)("path",{d:"M7 20v-4M12 20v-4M17 20v-4"})]}),fold:(0,pe.jsxs)(pe.Fragment,{children:[(0,pe.jsx)("path",{d:"M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z"}),(0,pe.jsx)("path",{d:"m9 9 2 2M15 9l-2 2M9 15l2-2M15 15l-2-2"})]}),ruler2:(0,pe.jsx)(pe.Fragment,{children:(0,pe.jsx)("path",{d:"M4 20 20 4M7 17l2 2M11 13l2 2M15 9l2 2"})}),refresh:(0,pe.jsxs)(pe.Fragment,{children:[(0,pe.jsx)("path",{d:"M20 11a8 8 0 1 0-2.3 6"}),(0,pe.jsx)("path",{d:"M20 5v6h-6"})]})};function at({name:i,size:e=14}){let t=Fd[i]||Fd.info;return(0,pe.jsx)("svg",{width:e,height:e,viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:"1.8",strokeLinecap:"round",strokeLinejoin:"round","aria-hidden":"true",children:t})}var Pe=Ct("react/jsx-runtime"),Xc={bleed:"var(--ink-4)",seal:"var(--warning-strong)",safe:"var(--success)",crease:"var(--accent)",glue:"var(--warning-strong)",perf:"var(--ink-2)",zipper:"var(--file-code)",notch:"var(--file-image)",cut:"var(--destructive)",kiss:"var(--file-code)",other:"var(--ink-3)"};function sl(i){return Array.isArray(i)?i.filter(e=>Array.isArray(e)&&e.length>=2&&Number.isFinite(Number(e[0]))&&Number.isFinite(Number(e[1]))).map(e=>[Number(e[0]),Number(e[1])]):[]}function qc({path:i,d:e}){return(0,Pe.jsx)("path",{className:"is-"+i.kind,stroke:Xc[i.kind],d:e,children:i.label?(0,Pe.jsx)("title",{children:i.label}):null})}function Od({flat:i,spec:e}){let[t,n]=(0,Gi.useState)(1),[s,r]=(0,Gi.useState)({}),a=e.family==="flexible",o=e.family==="label"||e.family==="commercial",l=(0,Gi.useMemo)(()=>i&&Array.isArray(i.processLayers)?i.processLayers:[],[i]),c=(0,Gi.useMemo)(()=>(i&&Array.isArray(i.paths)?i.paths:[]).filter(v=>sl(v.points).length>=2),[i]),h=(0,Gi.useMemo)(()=>{let v=[];for(let C of c)for(let R of sl(C.points))v.push(R);for(let C of l)for(let R of C.paths||[])for(let D of sl(R.points))v.push(D);for(let C of i&&i.labels||[])v.push([Number(C.x)||0,Number(C.y)||0]);for(let C of i?.dims||[])v.push([C.x1,C.y1],[C.x2,C.y2]),v.push(C.orientation==="v"?[C.x1+C.offset,C.y1]:[C.x1,C.y1-C.offset]);if(v.length===0)return{minX:0,minY:0,maxX:100,maxY:100};let N={minX:1/0,minY:1/0,maxX:-1/0,maxY:-1/0};for(let[C,R]of v)N.minX=Math.min(N.minX,C),N.minY=Math.min(N.minY,R),N.maxX=Math.max(N.maxX,C),N.maxY=Math.max(N.maxY,R);return N},[c,i,l]);if(!i||c.length===0)return(0,Pe.jsxs)("div",{className:"fpack-empty",children:[(0,Pe.jsx)("div",{className:"fpack-empty-icon",children:(0,Pe.jsx)(at,{name:"sheet",size:18})}),(0,Pe.jsx)("div",{className:"fpack-empty-title",children:"没有刀模展开数据"}),(0,Pe.jsx)("div",{className:"fpack-empty-desc",children:"方案 box.flat.paths 为空。请用 pack_2d_export 重新生成图纸数据，或在 3D 页签查看折合结构。"})]});let f=Math.max(6,Math.min(20,Math.max(i.widthMm,i.heightMm)*.04)),d=h.maxX-h.minX+f*2,u=h.maxY-h.minY+f*2,p=v=>f+(v-h.minX),_=v=>f+(h.maxY-v),m=(v,N=!1)=>v.map((C,R)=>(R===0?"M":"L")+p(C[0]).toFixed(2)+" "+_(C[1]).toFixed(2)).join(" ")+(N?" Z":""),g=v=>v.length>2&&Math.hypot(v[0][0]-v[v.length-1][0],v[0][1]-v[v.length-1][1])<.05,b=c.filter(v=>v.kind==="cut").length,w=c.filter(v=>v.kind==="crease").length,S=l.map(v=>({id:"process:"+v.id,label:v.name,color:v.color,layer:v})),E=Object.keys(Xc).filter(v=>c.some(N=>N.kind===v)).map(v=>({id:v,label:a&&v==="crease"?"折线":xh(v),color:Xc[v]})),T=[...E,...S];i.dims.length&&T.push({id:"dim",label:"尺寸",color:"var(--ink-3)"}),i.labels.length&&T.push({id:"label",label:"标注",color:"var(--ink)"});let x=v=>s[v]!==!1;return(0,Pe.jsxs)("div",{className:"fpack-drawing",children:[(0,Pe.jsxs)("div",{className:"fpack-drawing-bar",children:[(0,Pe.jsxs)("div",{className:"fpack-drawing-title",children:[(0,Pe.jsx)(at,{name:"ruler",size:14}),(0,Pe.jsx)("span",{children:a?"制袋展开图":o?"印品裁切图":"刀模展开图"}),(0,Pe.jsxs)("span",{className:"fpack-muted",children:[i.widthMm," × ",i.heightMm," mm · 1:1 mm"]})]}),(0,Pe.jsx)("div",{className:"fpack-chips is-wrap",children:T.map(v=>(0,Pe.jsxs)("button",{type:"button",className:"fpack-chip"+(x(v.id)?" is-on":""),onClick:()=>r(N=>({...N,[v.id]:!x(v.id)})),"aria-pressed":x(v.id),children:[(0,Pe.jsx)("span",{className:"fpack-chip-dot",style:{background:v.color}}),v.label]},v.id))}),(0,Pe.jsxs)("div",{className:"fpack-zoom",children:[(0,Pe.jsx)("button",{type:"button",className:"fpack-icon-btn",onClick:()=>n(v=>Math.max(.6,v/1.25)),"aria-label":"缩小",title:"缩小",children:(0,Pe.jsx)(at,{name:"zoomOut"})}),(0,Pe.jsxs)("span",{className:"fpack-zoom-value",children:[Math.round(t*100),"%"]}),(0,Pe.jsx)("button",{type:"button",className:"fpack-icon-btn",onClick:()=>n(v=>Math.min(8,v*1.25)),"aria-label":"放大",title:"放大",children:(0,Pe.jsx)(at,{name:"zoomIn"})}),(0,Pe.jsx)("button",{type:"button",className:"fpack-btn is-sm",onClick:()=>n(1),children:"适配"})]})]}),(0,Pe.jsxs)("div",{className:"fpack-drawing-body",children:[(0,Pe.jsx)("div",{className:"fpack-drawing-scroll scroll-thin",children:(0,Pe.jsx)("div",{className:"fpack-drawing-canvas",style:{width:Math.round(t*100)+"%"},children:(0,Pe.jsxs)("svg",{className:"fpack-svg",viewBox:"0 0 "+d+" "+u,role:"img","aria-label":"刀模展开图 "+i.widthMm+"×"+i.heightMm+" 毫米",children:[(0,Pe.jsx)("rect",{x:"0",y:"0",width:d,height:u,fill:"transparent"}),E.map(({id:v})=>x(v)&&c.filter(N=>N.kind===v).map((N,C)=>(0,Pe.jsx)(qc,{path:N,d:m(N.points,N.closed||g(N.points))},v+C))),S.map(v=>x(v.id)?(v.layer.paths||[]).map((N,C)=>{let R=sl(N.points);return R.length<2?null:(0,Pe.jsx)("path",{d:m(R,N.closed||g(R)),fill:N.filled?v.color:"none",fillOpacity:N.filled?.22:0,stroke:v.color,strokeWidth:.55},v.id+"-"+C)}):null),x("label")?(i.labels||[]).map((v,N)=>(0,Pe.jsx)("text",{className:"fpack-svg-label",x:p(Number(v.x)||0),y:_(Number(v.y)||0),textAnchor:v.anchor||"middle",fontSize:Number(v.size)||3,children:v.text},"l"+N)):null,x("dim")?(i.dims||[]).map((v,N)=>{let C=p(Number(v.x1)||0),R=_(Number(v.y1)||0),D=p(Number(v.x2)||0),H=_(Number(v.y2)||0),P=Number(v.offset)||0;if(v.orientation==="v"){let q=C+P;return(0,Pe.jsxs)("g",{className:"fpack-svg-dim",children:[(0,Pe.jsx)("path",{d:"M"+q+" "+R+"L"+q+" "+H}),(0,Pe.jsx)("path",{d:"M"+C+" "+R+"L"+q+" "+R}),(0,Pe.jsx)("path",{d:"M"+D+" "+H+"L"+q+" "+H}),(0,Pe.jsx)("text",{x:q+1.5,y:(R+H)/2,textAnchor:"middle",transform:"rotate(-90 "+(q+1.5)+" "+(R+H)/2+")",children:v.text})]},"d"+N)}let F=R+P;return(0,Pe.jsxs)("g",{className:"fpack-svg-dim",children:[(0,Pe.jsx)("path",{d:"M"+C+" "+F+"L"+D+" "+F}),(0,Pe.jsx)("path",{d:"M"+C+" "+R+"L"+C+" "+F}),(0,Pe.jsx)("path",{d:"M"+D+" "+H+"L"+D+" "+F}),(0,Pe.jsx)("text",{x:(C+D)/2,y:F-1.2,textAnchor:"middle",children:v.text})]},"d"+N)}):null]})})}),(0,Pe.jsxs)("aside",{className:"fpack-drawing-side",children:[(0,Pe.jsx)("div",{className:"fpack-side-title",children:"刀模数据"}),(0,Pe.jsxs)("div",{className:"fpack-kv",children:[(0,Pe.jsxs)("div",{children:[(0,Pe.jsx)("span",{children:"展开尺寸"}),(0,Pe.jsxs)("b",{children:[vt(i.widthMm)," × ",vt(i.heightMm)]})]}),(0,Pe.jsxs)("div",{children:[(0,Pe.jsx)("span",{children:"刀线路径"}),(0,Pe.jsx)("b",{children:b})]}),e.family==="label"&&(0,Pe.jsxs)("div",{children:[(0,Pe.jsx)("span",{children:"半穿路径"}),(0,Pe.jsx)("b",{children:c.filter(v=>v.kind==="kiss").length})]}),(0,Pe.jsxs)("div",{children:[(0,Pe.jsx)("span",{children:a?"折线路径":"压痕路径"}),(0,Pe.jsx)("b",{children:w})]}),a?(0,Pe.jsxs)("div",{children:[(0,Pe.jsx)("span",{children:"热封路径"}),(0,Pe.jsx)("b",{children:c.filter(v=>v.kind==="seal").length})]}):null,(0,Pe.jsxs)("div",{children:[(0,Pe.jsx)("span",{children:"面板"}),(0,Pe.jsx)("b",{children:i.metrics&&i.metrics.panelCount?i.metrics.panelCount:"—"})]}),(0,Pe.jsxs)("div",{children:[(0,Pe.jsx)("span",{children:"材料面积"}),(0,Pe.jsx)("b",{children:i.metrics&&i.metrics.boardAreaMm2?(i.metrics.boardAreaMm2/100).toFixed(1)+" cm²":"—"})]}),(0,Pe.jsxs)("div",{children:[(0,Pe.jsx)("span",{children:"出血"}),(0,Pe.jsx)("b",{children:e&&e.bleedMm?e.bleedMm+" mm":"—"})]})]}),(0,Pe.jsxs)("div",{className:"fpack-note",children:[(0,Pe.jsx)(at,{name:"info",size:13}),(0,Pe.jsx)("span",{children:a?"制袋前请复核走料方向、热封宽度与套准，试封后检查袋体密封性。":o?"请按实物尺寸核对裁切、出血与图文安全区。":"刀模桥位、弹片、清废与糊盒机参数需刀模厂复核。"})]}),(0,Pe.jsx)("div",{className:"fpack-side-title",children:"图层说明"}),(0,Pe.jsx)("div",{className:"fpack-legend",children:T.map(v=>(0,Pe.jsxs)("div",{children:[(0,Pe.jsx)("span",{className:"fpack-legend-line",style:{background:v.color}}),v.label]},v.id))}),(0,Pe.jsx)("div",{className:"fpack-side-title",children:"面板名称"}),(0,Pe.jsx)("div",{className:"fpack-panel-list",children:(i.labels||[]).slice(0,12).map((v,N)=>(0,Pe.jsx)("span",{className:"fpack-tag",children:v.text},N))})]})]})]})}var Ur=Ct("react");var rS=Ct("react");var B=Ct("react/jsx-runtime");function Ft({title:i,sub:e,side:t,children:n,className:s=""}){return(0,B.jsxs)("section",{className:"fpack-section "+s,children:[(0,B.jsxs)("div",{className:"fpack-section-head",children:[(0,B.jsx)("h3",{className:"fpack-section-title",children:i}),e?(0,B.jsx)("span",{className:"fpack-section-sub",children:e}):null,t?(0,B.jsx)("div",{className:"fpack-section-side",children:t}):null]}),n]})}function Ut({label:i,value:e,sub:t,accent:n=!1,tone:s=""}){return(0,B.jsxs)("div",{className:"fpack-stat "+s,children:[(0,B.jsx)("span",{className:"fpack-stat-label",children:i}),(0,B.jsx)("b",{className:"fpack-stat-value"+(n?" is-accent":""),children:e}),t?(0,B.jsx)("small",{className:"fpack-stat-sub",children:t}):null]})}function Ts({rows:i}){return(0,B.jsx)("div",{className:"fpack-kv",children:(i||[]).map(([e,t],n)=>(0,B.jsxs)("div",{children:[(0,B.jsx)("span",{children:e}),(0,B.jsx)("b",{children:t||"—"})]},n))})}function Yt({children:i,tone:e=""}){return(0,B.jsx)("span",{className:"fpack-tag "+e,children:i})}function Dr({columns:i,rows:e,empty:t="暂无数据",compact:n=!1}){return!e||e.length===0?(0,B.jsx)("div",{className:"fpack-inline-empty",children:t}):(0,B.jsx)("div",{className:"fpack-table-wrap",children:(0,B.jsxs)("table",{className:"fpack-table"+(n?" is-compact":""),children:[(0,B.jsx)("thead",{children:(0,B.jsx)("tr",{children:i.map(s=>(0,B.jsx)("th",{className:s.align==="right"?"is-num":"",children:s.label},s.key))})}),(0,B.jsx)("tbody",{children:e.map((s,r)=>(0,B.jsx)("tr",{children:i.map(a=>(0,B.jsx)("td",{className:a.align==="right"?"is-num":"",children:a.render?a.render(s,r):s[a.key]==null?"—":String(s[a.key])},a.key))},s.id||r))})]})})}var Yc={board:"承印材料",film:"薄膜",substrate:"承印材料",ink:"油墨",plate:"印版",die:"刀模",finishing:"整饰",packaging:"包装",consumable:"辅料"};function Bd({scene:i}){let e=i.bom||[];return(0,B.jsx)(Dr,{columns:[{key:"category",label:"类别",render:t=>(0,B.jsx)("span",{className:"fpack-tag is-soft",children:Yc[t.category]||t.category||"其他"})},{key:"name",label:"名称",render:t=>(0,B.jsx)("b",{children:t.name})},{key:"spec",label:"规格",render:t=>(0,B.jsx)("span",{className:"fpack-muted",children:t.spec||"—"})},{key:"quantity",label:"数量",align:"right",render:t=>nt(t.quantity,t.quantity<10?3:1)+" "+(t.unit||"")},{key:"unitPriceCny",label:"单价",align:"right",render:t=>Jt(t.unitPriceCny)},{key:"amountCny",label:"金额",align:"right",render:t=>(0,B.jsx)("b",{children:Jt(t.amountCny)})}],rows:e,empty:"方案没有 BOM 行，请检查印刷工艺是否生成。"})}function a_({scene:i}){return(0,B.jsx)(Dr,{columns:[{key:"seq",label:"#",align:"right"},{key:"name",label:"工序",render:e=>(0,B.jsx)("b",{children:e.name})},{key:"department",label:"部门"},{key:"hours",label:"工时",align:"right",render:e=>fl(e.hours)},{key:"quantity",label:"口径"},{key:"note",label:"说明",render:e=>(0,B.jsx)("span",{className:"fpack-muted",children:e.note||e.description||"—"})}],rows:i.process||[],empty:"方案没有工序路线。",compact:!0})}function zd({scene:i}){let e=i.printing||{},t=e.colors||{},n=e.finishing||[],s=e.steps||[],r=e.qc||[],a=i.imposition.roll;return(0,B.jsxs)("div",{className:"fpack-stack",children:[(0,B.jsxs)("div",{className:"fpack-print-hero",children:[(0,B.jsxs)("div",{className:"fpack-print-method",children:[(0,B.jsx)("span",{className:"fpack-print-icon",children:(0,B.jsx)(at,{name:"palette",size:18})}),(0,B.jsxs)("div",{children:[(0,B.jsx)("div",{className:"fpack-print-name",children:e.methodName||"未选择印刷方式"}),(0,B.jsx)("div",{className:"fpack-print-reason",children:e.reason||"—"})]})]}),(0,B.jsxs)("div",{className:"fpack-print-facts",children:[(0,B.jsxs)("div",{children:[(0,B.jsx)("span",{children:"颜色"}),(0,B.jsx)("b",{children:t.description||i.spec.colorSummary||"—"})]}),(0,B.jsxs)("div",{children:[(0,B.jsx)("span",{children:"印版"}),(0,B.jsxs)("b",{children:[nt(t.plateCount||0)," 块"]})]}),(0,B.jsxs)("div",{children:[(0,B.jsx)("span",{children:"印刷面"}),(0,B.jsxs)("b",{children:[nt(e.printSides||1)," 面",a?i.spec.printSurface==="reverse"?" · 里印":" · 表印":""]})]}),(0,B.jsxs)("div",{children:[(0,B.jsx)("span",{children:a?"调机用料":"过版纸"}),(0,B.jsx)("b",{children:a?nt(a.setupLengthM,2)+" m":An(e.makeReady?.sheets)})]})]})]}),(0,B.jsxs)("div",{className:"fpack-stat-grid",children:[(0,B.jsx)(Ut,{label:"印刷速度",value:a?nt(e.press.speedMPerMinute,1)+" m/min":e.press.speedSheetsPerHour?nt(e.press.speedSheetsPerHour)+" 张/h":"—",sub:e.press.name}),(0,B.jsx)(Ut,{label:"印刷工时",value:fl((e.makeReady?.hours||0)+(e.run?.hours||0)),sub:a?"总用料 "+nt(a.grossLengthM,2)+" m":"运行 "+nt(e.run?.sheets,0)+" 张"}),(0,B.jsx)(Ut,{label:"油墨",value:nt(e.ink&&e.ink.grams,0)+" g",sub:"覆盖 "+hn(e.ink&&e.ink.coveragePct)}),(0,B.jsx)(Ut,{label:"损耗",value:hn(e.spoilagePct),sub:"含调机与专色放数"})]}),(0,B.jsx)(Ft,{title:"表面整饰",sub:n.length?n.length+" 道":"未选择",className:"is-flush-section",children:n.length>0?(0,B.jsx)(Dr,{compact:!0,columns:[{key:"name",label:"工艺",render:o=>(0,B.jsx)("b",{children:o.name})},{key:"unit",label:"计价",render:o=>o.unit||"—"},{key:"quantity",label:"数量",align:"right",render:o=>nt(o.quantity,2)},{key:"amountCny",label:"金额",align:"right",render:o=>Jt(o.amountCny)},{key:"note",label:"说明",render:o=>(0,B.jsx)("span",{className:"fpack-muted",children:o.note||"—"})}],rows:n}):(0,B.jsx)("div",{className:"fpack-inline-empty",children:"未选择覆膜/上光/烫金/击凸/贴窗；如需要质感与保护，可在生成时传入 finishings。"})}),(0,B.jsx)(Ft,{title:"工序路线",sub:s.length+" 道",children:s.length>0?(0,B.jsx)(a_,{scene:{process:s}}):(0,B.jsx)("div",{className:"fpack-inline-empty",children:"印刷工艺未生成工序路线。"})}),(0,B.jsx)(Ft,{title:"QC 检查点",sub:r.length+" 项",children:r.length>0?(0,B.jsx)(Dr,{compact:!0,columns:[{key:"name",label:"检查项",render:o=>(0,B.jsx)("b",{children:o.name})},{key:"criterion",label:"判定口径",render:o=>o.criterion||"—"},{key:"method",label:"方法"},{key:"stage",label:"阶段"}],rows:r}):(0,B.jsx)("div",{className:"fpack-inline-empty",children:"方案没有 QC 检查点。"})}),(0,B.jsxs)(Ft,{title:"印前文件要求",children:[(0,B.jsxs)("div",{className:"fpack-chips is-wrap",children:[(0,B.jsxs)(Yt,{children:["出血 ",vt(e.artwork&&e.artwork.bleedMm)]}),(0,B.jsxs)(Yt,{children:["安全线 ",vt(e.artwork&&e.artwork.safeMm)]}),(0,B.jsxs)(Yt,{children:["最小线宽 ",nt(e.artwork&&e.artwork.minLinePt,2)," pt"]}),(0,B.jsxs)(Yt,{children:["条码留白 ",vt(e.artwork&&e.artwork.barcodeQuietZoneMm)]})]}),(0,B.jsx)("ul",{className:"fpack-list",children:(e.artwork&&e.artwork.guidelines||[]).map((o,l)=>(0,B.jsxs)("li",{children:[(0,B.jsx)(at,{name:"check",size:11}),o]},l))})]}),e.warnings&&e.warnings.length?(0,B.jsxs)("div",{className:"fpack-note is-warn",children:[(0,B.jsx)(at,{name:"alert",size:13}),(0,B.jsx)("span",{children:e.warnings.join("；")})]}):null]})}function Vd({scene:i}){let e=i.cost||{},t=e.groups||[],n=e.lines||[],s=Math.max(1,...t.map(r=>Number(r.amountCny)||0));return(0,B.jsxs)("div",{className:"fpack-stack",children:[(0,B.jsxs)("div",{className:"fpack-quote-hero",children:[(0,B.jsxs)("div",{children:[(0,B.jsx)("div",{className:"fpack-quote-label",children:"含税总价"}),(0,B.jsx)("div",{className:"fpack-quote-total",children:Jt(e.totalCny)}),(0,B.jsxs)("div",{className:"fpack-quote-sub",children:["单件 ",Jt(e.unitCny)," · 不含税单件 ",Jt(e.unitExTaxCny)," · 工装摊销 ",Jt(e.toolingPerUnitCny),"/件"]})]}),(0,B.jsxs)("div",{className:"fpack-quote-side",children:[(0,B.jsxs)("div",{children:[(0,B.jsx)("span",{children:"报价单号"}),(0,B.jsx)("b",{children:e.quoteNo||"—"})]}),(0,B.jsxs)("div",{children:[(0,B.jsx)("span",{children:"数量"}),(0,B.jsxs)("b",{children:[nt(e.quantity,0)," 件"]})]}),(0,B.jsxs)("div",{children:[(0,B.jsx)("span",{children:"地区"}),(0,B.jsx)("b",{children:e.regionName||"—"})]}),(0,B.jsxs)("div",{children:[(0,B.jsx)("span",{children:"交期"}),(0,B.jsx)("b",{children:pl(e.terms&&e.terms.deliveryDays)})]})]})]}),(0,B.jsxs)("div",{className:"fpack-quote-range",children:[(0,B.jsx)("span",{children:"估算区间"}),(0,B.jsxs)("b",{children:[Jt(e.estimateRange&&e.estimateRange.low)," – ",Jt(e.estimateRange&&e.estimateRange.high)]}),(0,B.jsx)(Yt,{children:e.estimateRange&&e.estimateRange.confidence?"置信度 "+e.estimateRange.confidence:"规则估算"})]}),(0,B.jsx)(Ft,{title:"成本分组",children:t.length>0?(0,B.jsx)("div",{className:"fpack-bars",children:t.map(r=>(0,B.jsxs)("div",{className:"fpack-bar-row",children:[(0,B.jsx)("span",{className:"fpack-bar-label",children:r.name}),(0,B.jsx)("span",{className:"fpack-bar-track",children:(0,B.jsx)("span",{className:"fpack-bar-fill",style:{width:Math.max(2,Math.round((Number(r.amountCny)||0)/s*100))+"%"}})}),(0,B.jsx)("b",{className:"fpack-bar-value",children:Jt(r.amountCny)}),(0,B.jsx)("span",{className:"fpack-bar-pct",children:hn(r.pct)})]},r.id))}):(0,B.jsx)("div",{className:"fpack-inline-empty",children:"没有成本分组。"})}),(0,B.jsx)(Ft,{title:"报价明细",sub:n.length+" 行",children:(0,B.jsx)(Dr,{compact:!0,columns:[{key:"group",label:"分组",render:r=>(0,B.jsx)("span",{className:"fpack-tag is-soft",children:{material:"材料费",printing:"印刷费",finishing:"表面整饰",tooling:"刀模与版费",labor:"后道工时",packaging:"包装材料",freight:"运费",management:"管理费",profit:"利润",tax:"增值税"}[r.group]||r.group})},{key:"name",label:"项目",render:r=>(0,B.jsx)("b",{children:r.name})},{key:"quantity",label:"数量",align:"right",render:r=>nt(r.quantity,3)+" "+(r.unit||"")},{key:"unitPriceCny",label:"单价",align:"right",render:r=>Jt(r.unitPriceCny)},{key:"amountCny",label:"金额",align:"right",render:r=>Jt(r.amountCny)}],rows:n})}),(0,B.jsxs)("div",{className:"fpack-two-col",children:[(0,B.jsx)(Ft,{title:"条款",children:(0,B.jsx)(Ts,{rows:[["付款",e.terms&&e.terms.payment],["有效期",pl(e.terms&&e.terms.validDays)],["价格口径",e.terms&&e.terms.incoterm],["税率",e.terms&&e.terms.taxNote]]})}),(0,B.jsx)(Ft,{title:"成本驱动",children:(0,B.jsxs)("ul",{className:"fpack-list is-compact",children:[(e.drivers||[]).map((r,a)=>(0,B.jsxs)("li",{children:[(0,B.jsx)(at,{name:"info",size:11}),r]},a)),(e.drivers||[]).length?null:(0,B.jsx)("li",{children:"暂无成本驱动项。"})]})})]}),(0,B.jsx)(Ft,{title:"估算假设",children:(0,B.jsx)("ul",{className:"fpack-list is-compact",children:(e.assumptions||[]).map((r,a)=>(0,B.jsxs)("li",{children:[(0,B.jsx)(at,{name:"info",size:11}),r]},a))})}),(0,B.jsxs)("div",{className:"fpack-note is-warn",children:[(0,B.jsx)(at,{name:"alert",size:13}),(0,B.jsx)("span",{children:"报价为规则估算，不是供应商正式报价；专色墨、打样、加急、运输保险与刀模修改另计。"})]})]})}function Zc({gate:i,compact:e=!1}){if(!i)return null;let{checks:t,label:n,blocked:s}=i,r=t.filter(l=>l.level!=="pass"),a=r.filter(l=>l.level==="block"),o=e?(a.length?a:r).slice(0,2):t;return(0,B.jsx)(Ft,{title:"生产预检",sub:a.length+" 项阻断 · "+(r.length-a.length)+" 项待复核",side:(0,B.jsx)(Yt,{tone:s?"is-danger":"is-warn",children:n}),children:(0,B.jsx)("ul",{className:"fpack-list",children:o.map(({code:l,level:c,title:h,detail:f},d)=>(0,B.jsxs)("li",{children:[(0,B.jsx)(Yt,{tone:c==="block"?"is-danger":c==="pass"?"is-ok":"is-warn",children:c==="block"?"阻断":c==="pass"?"通过":"复核"}),(0,B.jsxs)("span",{children:[(0,B.jsx)("b",{children:h}),"　",f]})]},l+d))})})}function rl({roll:i}){return(0,B.jsx)(Ts,{rows:[["幅宽 × 版周",i.webWidthMm+" × "+i.repeatMm+" mm"],["横向排数 × 纵向重复",i.lanes+" × "+i.rows],["道宽 / 节距",i.laneWidthMm+" / "+Number(i.pitchMm.toFixed(5))+" mm"],["单边修边",i.trimEachMm+" mm"],["净用量",nt(i.netLengthM,2)+" m"],["调机用料",nt(i.setupLengthM,2)+" m"],["含损耗总用量",nt(i.grossLengthM,2)+" m"]]})}function Gd({scene:i}){let e=i.risks||[],t=i.stats||{riskHigh:0,riskMedium:0,riskLow:0};return(0,B.jsxs)("div",{className:"fpack-stack",children:[(0,B.jsx)(Zc,{gate:i.preflight}),(0,B.jsxs)("div",{className:"fpack-risk-summary",children:[(0,B.jsx)(Ut,{label:"高风险",value:String(t.riskHigh||0),tone:"is-danger"}),(0,B.jsx)(Ut,{label:"中风险",value:String(t.riskMedium||0),tone:"is-warn"}),(0,B.jsx)(Ut,{label:"低风险",value:String(t.riskLow||0),tone:"is-ok"}),(0,B.jsx)(Ut,{label:"假设",value:String((i.assumptions||[]).length)})]}),e.length>0?(0,B.jsx)("div",{className:"fpack-risk-list",children:e.map((n,s)=>(0,B.jsxs)("div",{className:"fpack-risk "+ml(n.severity),children:[(0,B.jsxs)("div",{className:"fpack-risk-head",children:[(0,B.jsx)("span",{className:"fpack-badge "+ml(n.severity),children:gh(n.severity)}),(0,B.jsx)("b",{children:n.title}),(0,B.jsx)("span",{className:"fpack-risk-code",children:n.code})]}),(0,B.jsx)("p",{children:n.detail}),n.suggestion?(0,B.jsxs)("div",{className:"fpack-risk-suggest",children:[(0,B.jsx)(at,{name:"info",size:11}),n.suggestion]}):null]},n.code+s))}):(0,B.jsx)("div",{className:"fpack-inline-empty",children:"未发现规则化风险项；这不代表可以跳过打样与结构复核。"}),(0,B.jsx)(Ft,{title:"估算假设",children:(0,B.jsx)("ul",{className:"fpack-list",children:(i.assumptions||[]).map((n,s)=>(0,B.jsxs)("li",{children:[(0,B.jsx)(at,{name:"info",size:11}),n]},s))})}),(0,B.jsx)(Ft,{title:"能力边界",children:(0,B.jsx)("ul",{className:"fpack-list",children:(i.boundaries||[]).map((n,s)=>(0,B.jsxs)("li",{children:[(0,B.jsx)(at,{name:"alert",size:11}),n]},s))})}),(i.warnings||[]).length?(0,B.jsxs)("div",{className:"fpack-note is-warn",children:[(0,B.jsx)(at,{name:"alert",size:13}),(0,B.jsx)("span",{children:i.warnings.join("；")})]}):null]})}function Hd({scene:i}){let e=i.artifacts||[];return e.length===0?(0,B.jsx)("div",{className:"fpack-inline-empty",children:"方案没有登记产物。"}):(0,B.jsx)("div",{className:"fpack-artifacts",children:e.map(t=>(0,B.jsxs)("div",{className:"fpack-artifact",children:[(0,B.jsx)("span",{className:"fpack-artifact-icon",children:(0,B.jsx)(at,{name:t.format==="pack"?"package":t.format==="dxf"||t.format==="svg"?"ruler":t.format==="obj"||t.format==="stl"?"cube":"file",size:14})}),(0,B.jsxs)("div",{className:"fpack-artifact-main",children:[(0,B.jsx)("b",{children:t.label}),(0,B.jsx)("span",{children:t.path})]}),(0,B.jsx)("span",{className:"fpack-tag is-soft",children:String(t.format||"").toUpperCase()})]},t.id||t.path))})}function Wd({scene:i}){let e=i.spec||{},t=i.box||{},n=t.dimensions||{},s=e.family==="flexible",r=e.family==="label"||e.family==="commercial",a=e.style==="pillow"||e.style==="side-gusset",o=s?[["袋宽 × 袋高",wi(t)],[a?"背封宽度":"侧封宽度",e.sealMm+" mm"],["端封宽度",e.endSealMm+" mm"],...e.zipperOffsetMm?[["拉链距袋口",e.zipperOffsetMm+" mm"]]:[],...e.tearNotchMm?[["易撕口距袋口",e.tearNotchMm+" mm"]]:[]]:r?[["成品尺寸",wi(t)],["出血 / 安全区",e.bleedMm+" / "+e.safeMm+" mm"]]:[["尺寸基准",n.sizeBasis==="inside"?"内尺寸输入 → 外尺寸刀模":"外尺寸"],...n.sizeBasis==="inside"?[["输入内尺寸",vt(n.inputLengthMm)+" × "+vt(n.inputWidthMm)+" × "+vt(n.inputDepthMm)]]:[],["外尺寸",wi(t)],["内尺寸",vt(n.innerLengthMm)+" × "+vt(n.innerWidthMm)+" × "+vt(n.innerDepthMm)],["外廓估算",n.outerEnvelopeMm?.lengthMm?vt(n.outerEnvelopeMm.lengthMm)+" × "+vt(n.outerEnvelopeMm.widthMm)+" × "+vt(n.outerEnvelopeMm.depthMm):"—"]];return(0,B.jsx)(Ts,{rows:[["品类",e.styleName+" / "+e.styleCode],...o,["材料",e.boardName+" / "+e.boardThicknessMm+" mm"],["克重",nt(e.boardGsm,0)+" g/m²"],["订单量",nt(e.quantity,0)+" 件"],["颜色",e.colorSummary||"—"],["表面整饰",(i.printing.finishing||[]).map(l=>l.name).join("、")||"无"],["区域",e.regionName||"—"]]})}var he=Ct("react/jsx-runtime");function o_(i){return Array.isArray(i)?i.filter(e=>Array.isArray(e)&&e.length>=2).map(e=>[Number(e[0])||0,Number(e[1])||0]):[]}function l_(i,e,t){return t===90?[e,-i]:t===180?[-i,-e]:t===270?[-e,i]:[i,e]}function c_(i,e,t){let n=Number.isFinite(Number(e.rotationDeg))?Number(e.rotationDeg):e.rotated?90:0,[s,r]=l_(Number(i[0])||0,Number(i[1])||0,n),a=Number.isFinite(Number(e.localMinX))?Number(e.localMinX):0,o=Number.isFinite(Number(e.localMinY))?Number(e.localMinY):0;return[e.xMm+s-a,e.yMm+r-o]}function h_({parent:i,printSheet:e,imposition:t}){let l=140/Math.max(1,i.widthMm),c=88/Math.max(1,i.heightMm),h=f=>10+(i.heightMm-f)*c;return(0,he.jsxs)("svg",{className:"fpack-cut-mini",viewBox:"0 0 160 120",role:"img","aria-label":"开纸示意",children:[(0,he.jsx)("rect",{className:"fpack-cut-sheet",x:10,y:10,width:140,height:88}),Array.from({length:e.rows}).map((f,d)=>Array.from({length:e.cols}).map((u,p)=>{let _=10+p*e.widthMm*l,m=h((d+1)*e.heightMm);return(0,he.jsxs)("g",{children:[(0,he.jsx)("rect",{className:"fpack-cut-piece",x:_,y:m,width:e.widthMm*l,height:e.heightMm*c}),(0,he.jsxs)("text",{className:"fpack-cut-text",x:_+3,y:m+9,children:[d+1,"-",p+1]})]},d+"-"+p)})),(0,he.jsxs)("text",{className:"fpack-cut-dim",x:10,y:117,children:[i.widthMm," × ",i.heightMm," mm · 开 ",e.cols,"×",e.rows]})]})}function Xd({scene:i}){let e=i.imposition,n=i.box.flat,[s,r]=(0,Ur.useState)(!0),[a,o]=(0,Ur.useState)(!0),l=(0,Ur.useMemo)(()=>(n.paths||[]).filter(b=>b.kind!=="bleed"),[n]);if(!e||!e.printSheet||e.ups<=0)return(0,he.jsxs)("div",{className:"fpack-empty",children:[(0,he.jsx)("div",{className:"fpack-empty-icon",children:(0,he.jsx)(at,{name:"grid",size:18})}),(0,he.jsx)("div",{className:"fpack-empty-title",children:"没有拼版数据"}),(0,he.jsx)("div",{className:"fpack-empty-desc",children:"方案 imposition 为空。请重新运行 pack_imposition_replan，或检查印刷方式与纸张尺寸是否可用。"})]});let c=e.printSheet,h=e.parent,f=e.roll,d=24,u=c.widthMm+d*2,p=c.heightMm+d*2,_=b=>d+b,m=b=>d+(c.heightMm-b),g=e.candidates||[];return(0,he.jsxs)("div",{className:"fpack-imposition",children:[(0,he.jsxs)("div",{className:"fpack-drawing-bar",children:[(0,he.jsxs)("div",{className:"fpack-drawing-title",children:[(0,he.jsx)(at,{name:"grid",size:14}),(0,he.jsx)("span",{children:"拼版图"}),(0,he.jsxs)("span",{className:"fpack-muted",children:[c.name," · ",e.ups," ups · ",f?"卷材拼版":e.layout==="nest"?"异形排样":"矩形拼版"]})]}),(0,he.jsxs)("div",{className:"fpack-chips",children:[(0,he.jsx)("button",{type:"button",className:"fpack-chip"+(s?" is-on":""),onClick:()=>r(b=>!b),"aria-pressed":s,children:"刀模轮廓"}),(0,he.jsx)("button",{type:"button",className:"fpack-chip"+(a?" is-on":""),onClick:()=>o(b=>!b),"aria-pressed":a,children:f?"分切标记":"印刷标记"})]}),f?(0,he.jsx)("span",{className:"fpack-tag",children:"沿 Y 轴走料 ↑"}):(0,he.jsx)("span",{className:"fpack-tag "+(e.grainOk?"is-ok":"is-warn"),children:e.grainOk?"纹向满足":"纹向不满足"}),(0,he.jsx)("span",{className:"fpack-tag "+(e.layoutValidation&&!e.layoutValidation.ok?"is-danger":"is-ok"),children:e.layoutValidation&&!e.layoutValidation.ok?"自检：重叠/越界":"自检：无重叠"})]}),(0,he.jsxs)("div",{className:"fpack-imposition-body",children:[(0,he.jsx)("div",{className:"fpack-imposition-canvas scroll-thin",children:(0,he.jsxs)("svg",{className:"fpack-svg is-sheet",viewBox:"0 0 "+u+" "+p,role:"img","aria-label":"拼版图",children:[(0,he.jsx)("rect",{className:"fpack-sheet-bg",x:d,y:d,width:c.widthMm,height:c.heightMm}),!f&&(0,he.jsxs)("g",{children:[(0,he.jsx)("rect",{className:"fpack-grip-band",x:d,y:m(e.margins.gripMm),width:c.widthMm,height:e.margins.gripMm}),(0,he.jsxs)("text",{className:"fpack-sheet-note",x:d+3,y:m(e.margins.gripMm)+e.margins.gripMm/2,children:["咬口区 ",vt(e.margins.gripMm)]})]}),e.placements.map(b=>(0,he.jsxs)("g",{children:[(0,he.jsx)("rect",{className:"fpack-cell",x:_(b.xMm-(f?(e.pieceWidthMm-n.widthMm)/2:0)),y:m(f?(b.row+1)*f.pitchMm:b.yMm+e.pieceHeightMm),width:e.pieceWidthMm,height:e.pieceHeightMm}),s?l.map((w,S)=>{let E=o_(w.points);if(E.length<2)return null;let T=E.map(v=>{let[N,C]=c_(v,b,n);return _(N).toFixed(2)+" "+m(C).toFixed(2)}).join(" L"),x=E.length>2&&Math.hypot(E[0][0]-E[E.length-1][0],E[0][1]-E[E.length-1][1])<.05;return(0,he.jsx)(qc,{path:w,d:"M"+T+(w.closed||x?" Z":"")},S)}):null,(0,he.jsxs)("text",{className:"fpack-cell-no",x:_(b.xMm)+2,y:m(f?(b.row+1)*f.pitchMm:b.yMm+e.pieceHeightMm)+8,children:["#",b.index+1]})]},b.index)),a&&f?(0,he.jsx)("g",{className:"fpack-roll-cuts",children:f.slitPositionsMm.map((b,w)=>(0,he.jsx)("path",{d:"M"+_(b)+" "+(d-8)+"v"+(c.heightMm+16),children:(0,he.jsx)("title",{children:"分切 "+b+" mm"})},w))}):a?(0,he.jsxs)("g",{className:"fpack-marks",children:[[[0,0],[c.widthMm,0],[0,c.heightMm],[c.widthMm,c.heightMm]].map(([b,w],S)=>{let E=_(b),T=m(w);return(0,he.jsx)("path",{d:"M"+(E-6)+" "+T+"h12M"+E+" "+(T-6)+"v12"},S)}),["#00a0df","#e5007d","#ffe600","#111111","#00a651","#f28c00"].map((b,w)=>(0,he.jsx)("rect",{x:_(c.widthMm-48+w*7),y:m(e.margins.gripMm/2)-4,width:"7",height:"4",fill:b},b))]}):null,(0,he.jsxs)("text",{className:"fpack-sheet-note",x:d,y:d+c.heightMm+14,children:[c.widthMm," × ",c.heightMm," mm · 出血 ",vt(i.spec.bleedMm)," · 间距 ",vt(i.spec.gapMm)]})]})}),(0,he.jsxs)("aside",{className:"fpack-imposition-side",children:[(0,he.jsx)("div",{className:"fpack-side-title",children:"拼版结果"}),(0,he.jsxs)("div",{className:"fpack-stat-grid is-compact",children:[(0,he.jsxs)("div",{className:"fpack-stat",children:[(0,he.jsx)("span",{className:"fpack-stat-label",children:f?"卷材":"印刷纸"}),(0,he.jsx)("b",{className:"fpack-stat-value",children:c.name}),(0,he.jsxs)("small",{children:[c.widthMm," × ",c.heightMm," mm"]})]}),(0,he.jsxs)("div",{className:"fpack-stat",children:[(0,he.jsx)("span",{className:"fpack-stat-label",children:"ups"}),(0,he.jsx)("b",{className:"fpack-stat-value is-accent",children:e.ups}),(0,he.jsx)("small",{children:e.layout==="nest"?"异形排样":e.cols+" 列 × "+e.rows+" 行"})]}),(0,he.jsxs)("div",{className:"fpack-stat",children:[(0,he.jsx)("span",{className:"fpack-stat-label",children:"利用率"}),(0,he.jsx)("b",{className:"fpack-stat-value",children:hn(e.utilizationPct)}),(0,he.jsx)("small",{children:e.rotated?"旋转 90°":"不旋转"})]}),(0,he.jsxs)("div",{className:"fpack-stat",children:[(0,he.jsx)("span",{className:"fpack-stat-label",children:f?"净版周数":"净张数"}),(0,he.jsx)("b",{className:"fpack-stat-value",children:f?e.sheetsRequired+" 周":An(e.sheetsRequired)}),(0,he.jsxs)("small",{children:["含放数 ",f?e.grossSheets+" 周":An(e.grossSheets)]})]})]}),f?(0,he.jsx)(rl,{roll:f}):(0,he.jsxs)(he.Fragment,{children:[(0,he.jsxs)("div",{className:"fpack-kv",children:[(0,he.jsxs)("div",{children:[(0,he.jsx)("span",{children:"开纸"}),(0,he.jsx)("b",{children:h.name})]}),(0,he.jsxs)("div",{children:[(0,he.jsx)("span",{children:"全张尺寸"}),(0,he.jsxs)("b",{children:[h.widthMm," × ",h.heightMm," mm"]})]}),(0,he.jsxs)("div",{children:[(0,he.jsx)("span",{children:"每全张开数"}),(0,he.jsxs)("b",{children:[e.piecesPerParent," 张印刷纸"]})]}),(0,he.jsxs)("div",{children:[(0,he.jsx)("span",{children:"需全张"}),(0,he.jsx)("b",{children:An(e.cutPlan.parentSheets)})]}),(0,he.jsxs)("div",{children:[(0,he.jsx)("span",{children:"纸面积 / 单张"}),(0,he.jsx)("b",{children:fh(e.sheetAreaM2)})]}),(0,he.jsxs)("div",{children:[(0,he.jsx)("span",{children:"纹向"}),(0,he.jsx)("b",{children:e.grainOk?"满足":"不满足"})]})]}),(0,he.jsx)("div",{className:"fpack-side-title",children:"开纸与切纸"}),(0,he.jsx)("div",{className:"fpack-cut-wrap",children:(0,he.jsx)(h_,{parent:h,printSheet:c,imposition:e})})]}),(0,he.jsxs)("ul",{className:"fpack-list is-compact",children:[(e.cutPlan.instructions||[]).map((b,w)=>(0,he.jsxs)("li",{children:[(0,he.jsx)(at,{name:"check",size:11}),b]},w)),(e.cutPlan.openingCuts||[]).map((b,w)=>(0,he.jsxs)("li",{children:[(0,he.jsx)(at,{name:"ruler2",size:11}),yh(b.direction),"切 ",vt(b.positionMm),"：",b.note]},"c"+w))]}),!f&&g.length>1?(0,he.jsxs)(he.Fragment,{children:[(0,he.jsx)("div",{className:"fpack-side-title",children:"候选对比"}),(0,he.jsx)("div",{className:"fpack-table-wrap",children:(0,he.jsxs)("table",{className:"fpack-table is-compact",children:[(0,he.jsx)("thead",{children:(0,he.jsxs)("tr",{children:[(0,he.jsx)("th",{children:"开纸"}),(0,he.jsx)("th",{className:"is-num",children:"ups"}),(0,he.jsx)("th",{className:"is-num",children:"利用率"}),(0,he.jsx)("th",{className:"is-num",children:"张数"}),(0,he.jsx)("th",{children:"纹向"})]})}),(0,he.jsx)("tbody",{children:g.slice(0,6).map(b=>(0,he.jsxs)("tr",{children:[(0,he.jsx)("td",{children:b.name}),(0,he.jsx)("td",{className:"is-num",children:b.ups}),(0,he.jsx)("td",{className:"is-num",children:hn(b.utilizationPct)}),(0,he.jsx)("td",{className:"is-num",children:b.sheets}),(0,he.jsx)("td",{children:b.grainOk?"✓":"—"})]},b.id))})]})})]}):null,e.warnings&&e.warnings.length?(0,he.jsxs)("div",{className:"fpack-note is-warn",children:[(0,he.jsx)(at,{name:"alert",size:13}),(0,he.jsx)("span",{children:e.warnings.join("；")})]}):null]})]})]})}var K=Ct("react/jsx-runtime"),qd=[{id:"overview",label:"概览",icon:"grid"},{id:"3d",label:"3D 折叠",icon:"cube"},{id:"2d",label:"2D 刀模",icon:"sheet"},{id:"imposition",label:"拼版开纸",icon:"grid"},{id:"printing",label:"印刷工艺",icon:"palette"},{id:"bom",label:"BOM",icon:"list"},{id:"quote",label:"报价",icon:"quote"},{id:"risks",label:"风险",icon:"alert"}];function u_({error:i}){let e=i instanceof En?i.message:String(i&&i.message||i),t=i instanceof En?i.hint:"请重新生成方案文件；如果仍无法打开，请确认包装印刷插件已启用。";return(0,K.jsx)("div",{className:"fpack-root fpack-error-root",children:(0,K.jsxs)("div",{className:"fpack-error-card",children:[(0,K.jsx)("div",{className:"fpack-error-icon",children:(0,K.jsx)(at,{name:"alert",size:20})}),(0,K.jsx)("h2",{children:"包装印刷方案无法读取"}),(0,K.jsx)("p",{children:e}),(0,K.jsxs)("div",{className:"fpack-note is-warn",children:[(0,K.jsx)(at,{name:"info",size:13}),(0,K.jsx)("span",{children:t})]}),(0,K.jsx)("div",{className:"fpack-error-actions",children:(0,K.jsx)("span",{className:"fpack-muted",children:"可重新生成方案后再打开预览"})})]})})}function d_({title:i,desc:e}){return(0,K.jsxs)("div",{className:"fpack-empty",children:[(0,K.jsx)("div",{className:"fpack-empty-icon",children:(0,K.jsx)(at,{name:"package",size:18})}),(0,K.jsx)("div",{className:"fpack-empty-title",children:i}),(0,K.jsx)("div",{className:"fpack-empty-desc",children:e})]})}function f_({scene:i}){let e=i.summary||{},t=i.imposition||{},n=i.cost||{},s=i.box||{},r=s.flat||{},a=i.spec.family==="flexible",o=["folding-carton","corrugated"].includes(i.spec.family),l=(i.risks||[]).slice(0,4),c=i.stats||{};return(0,K.jsxs)("div",{className:"fpack-overview",children:[(0,K.jsxs)("div",{className:"fpack-headline",children:[(0,K.jsx)(at,{name:"package",size:16}),(0,K.jsxs)("div",{children:[(0,K.jsx)("b",{children:e.headline||e.styleName||"包装印刷方案"}),(0,K.jsx)("span",{children:e.methodReason||"参数化盒型、拼版与印刷工艺已经生成；数值为依据当前材料与地区费率的规则估算。"})]})]}),(0,K.jsx)(Zc,{gate:i.preflight,compact:!0}),i.svgAnalysis?(0,K.jsxs)(Ft,{title:"SVG 刀版预检",sub:i.svgAnalysis.bbox.widthMm+" × "+i.svgAnalysis.bbox.heightMm+" mm",side:(0,K.jsx)(Yt,{tone:i.svgAnalysis.verdict==="ok"?"is-ok":i.svgAnalysis.verdict==="conditional"?"is-warn":"is-danger",children:i.svgAnalysis.verdict==="ok"?"通过":i.svgAnalysis.verdict==="conditional"?"有条件通过":"不通过"}),children:[(0,K.jsxs)("div",{className:"fpack-stat-grid is-compact",children:[(0,K.jsx)(Ut,{label:"刀线长度",value:nt(i.svgAnalysis.cutLengthMm,0)+" mm",sub:i.svgAnalysis.outerClosed?"外轮廓闭合":"外轮廓未闭合"}),(0,K.jsx)(Ut,{label:"压痕长度",value:nt(i.svgAnalysis.creaseLengthMm,0)+" mm",sub:"孔洞 "+nt(i.svgAnalysis.holes,0)}),(0,K.jsx)(Ut,{label:"特殊工艺",value:String((i.svgAnalysis.processes||[]).length)+" 层",sub:(i.svgAnalysis.processes||[]).map(h=>h.kind).join(" / ")||"无"}),(0,K.jsx)(Ut,{label:"材料面积",value:ph(i.svgAnalysis.materialAreaMm2),sub:"路径 "+nt(i.svgAnalysis.pathCount,0)})]}),(i.svgAnalysis.findings||[]).length>0?(0,K.jsx)("ul",{className:"fpack-list is-compact",style:{marginTop:8},children:i.svgAnalysis.findings.map((h,f)=>(0,K.jsxs)("li",{children:[(0,K.jsx)(at,{name:"alert",size:11}),(0,K.jsx)("b",{children:h.title}),"：",h.detail,h.suggestion?"；"+h.suggestion:""]},f))}):(0,K.jsx)("div",{className:"fpack-inline-empty",children:"SVG 预检未发现规则化问题；仍需印前与结构复核。"})]}):null,(0,K.jsxs)("div",{className:"fpack-stat-grid",children:[(0,K.jsx)(Ut,{label:a?"袋宽 × 袋高":"成品尺寸",value:wi(s),sub:s.styleName}),(0,K.jsx)(Ut,{label:a?"膜材展开":"刀模展开",value:r.widthMm+" × "+r.heightMm+" mm",sub:nt(r.metrics&&r.metrics.boardAreaMm2/100,1)+" cm² 材料"}),(0,K.jsx)(Ut,{label:"拼版",value:nt(t.ups,0)+" ups",accent:!0,sub:t.printSheet&&t.printSheet.name}),(0,K.jsx)(Ut,{label:"印刷",value:e.printMethodName||"—",sub:e.colorSummary}),(0,K.jsx)(Ut,{label:"单件成本",value:Jt(n.unitCny),accent:!0,sub:"含税 · "+nt(e.quantity,0)+" 件"}),(0,K.jsx)(Ut,{label:"交期",value:nt(e.leadTimeDays,0)+" 天",sub:n.regionName||e.regionName})]}),s.structure&&o?(0,K.jsxs)(Ft,{title:"结构数据模型",sub:s.structure.standard||s.structure.id,side:(0,K.jsx)(Yt,{tone:"is-ok",children:s.structure.dimensionBasis==="inside"?"内尺寸基准":"外尺寸基准"}),children:[(0,K.jsxs)("div",{className:"fpack-stat-grid is-compact",children:[(0,K.jsx)(Ut,{label:"结构来源",value:s.structure.source||"结构数据模型库",sub:"v"+(s.structure.version||"1")}),(0,K.jsx)(Ut,{label:"粘口宽",value:vt(s.structure.params&&s.structure.params.glueWidthMm||0),sub:"斜切 "+vt(s.structure.params&&s.structure.params.glueCornerCutMm||0)}),s.structure.params.tuckDepthMm>0&&(0,K.jsx)(Ut,{label:"插口深",value:vt(s.structure.params.tuckDepthMm),sub:"插舌 "+vt(s.structure.params.lipDepthMm)}),s.structure.params.dustDepthMm>0&&(0,K.jsx)(Ut,{label:"防尘翼",value:vt(s.structure.params.dustDepthMm),sub:"内缩 "+vt(s.structure.params.dustInsetMm)})]}),(0,K.jsxs)("ul",{className:"fpack-list is-compact",style:{marginTop:8},children:[s.structure.params.lipWidthMm>0&&(0,K.jsxs)("li",{children:[(0,K.jsx)(at,{name:"info",size:11}),"插舌宽度 ",vt(s.structure.params.lipWidthMm),"，折入角度 ",nt(s.structure.params.lipFoldDeg,0),"°。实际刀模需按纸板回弹与压痕补偿复核。"]}),(s.structure.notes||[]).map((h,f)=>(0,K.jsxs)("li",{children:[(0,K.jsx)(at,{name:"info",size:11}),h]},f))]})]}):null,(0,K.jsxs)("div",{className:"fpack-overview-cols",children:[(0,K.jsx)(Ft,{title:"产品规格",sub:i.spec.styleCode,side:(0,K.jsx)(Yt,{children:vh(i.spec.family)}),children:(0,K.jsx)(Wd,{scene:i})}),t.roll?(0,K.jsx)(Ft,{title:"卷材拼版",side:(0,K.jsx)(Yt,{children:"利用率 "+hn(t.utilizationPct)}),children:(0,K.jsx)(rl,{roll:t.roll})}):(0,K.jsxs)(Ft,{title:"拼版与开纸",side:(0,K.jsx)("span",{className:"fpack-tag "+(t.grainOk?"is-ok":"is-warn"),children:t.grainOk?"纹向满足":"纹向不满足"}),children:[(0,K.jsx)(Ts,{rows:[["开纸",t.parent&&t.parent.name],["印刷纸",t.printSheet&&t.printSheet.name+" / "+nt(t.printSheet.widthMm,0)+"×"+nt(t.printSheet.heightMm,0)+" mm"],["排版",t.layout==="nest"?"异形排样 · "+nt(t.ups,0)+" 件/张":nt(t.cols,0)+" 列 × "+nt(t.rows,0)+" 行 · "+(t.rotated?"旋转 90°":"不旋转")],["利用率",hn(t.utilizationPct)],["净张数 / 含放数",An(t.sheetsRequired)+" / "+An(t.grossSheets)],["全张需求",An(t.cutPlan&&t.cutPlan.parentSheets)],["几何自检",t.layoutValidation&&t.layoutValidation.ok?"无重叠 / 无越界":"发现重叠或越界，需重新排样"]]}),(0,K.jsxs)("div",{className:"fpack-chips is-wrap",style:{marginTop:8},children:[(0,K.jsx)(Yt,{children:t.grainNote||"纹向已校验"}),(0,K.jsx)(Yt,{children:t.marks&&t.marks.note?"含规矩线/色标":"标记按工厂标准"})]})]})]}),(0,K.jsxs)("div",{className:"fpack-overview-cols",children:[(0,K.jsx)(Ft,{title:"工艺摘要",sub:i.printing.methodName,side:(0,K.jsxs)(Yt,{children:[nt(i.printing.colors&&i.printing.colors.plateCount,0)," 块版"]}),children:(0,K.jsx)(Ts,{rows:[["印刷方式",e.printMethodName],["颜色",i.spec.colorSummary],["表面整饰",(i.printing.finishing||[]).map(h=>h.name).join("、")||"无"],["工序",(i.printing.steps||[]).length+" 道"],t.roll?["印刷方向",i.spec.printSurface==="reverse"?"里印":"表印"]:["过版纸",An(i.printing.makeReady?.sheets)],["报价单号",n.quoteNo]]})}),(0,K.jsx)(Ft,{title:"风险提示",sub:i.risks.length+" 项",side:(0,K.jsx)(Yt,{tone:c.riskHigh?"is-warn":"is-soft",children:"高风险 "+c.riskHigh}),children:l.length>0?(0,K.jsx)("ul",{className:"fpack-risk-mini",children:l.map((h,f)=>(0,K.jsxs)("li",{className:"is-"+h.severity,children:[(0,K.jsx)("span",{className:"fpack-badge "+(h.severity==="high"?"is-high":h.severity==="low"?"is-low":"is-medium"),children:h.severity==="high"?"高":h.severity==="low"?"低":"中"}),(0,K.jsxs)("div",{children:[(0,K.jsx)("b",{children:h.title}),(0,K.jsx)("span",{children:h.suggestion||h.detail})]})]},h.code+f))}):(0,K.jsx)("div",{className:"fpack-inline-empty",children:"未发现规则化风险；仍需打样与结构工程师复核。"})})]}),(0,K.jsx)(Ft,{title:"产物",sub:i.artifacts.length+" 个文件",side:(0,K.jsx)(Yt,{children:"点击左侧文件在预览打开"}),children:(0,K.jsx)(Hd,{scene:i})}),(0,K.jsx)(Ft,{title:"估算假设",children:(0,K.jsx)("ul",{className:"fpack-list is-compact",children:(i.assumptions||[]).slice(0,5).map((h,f)=>(0,K.jsxs)("li",{children:[(0,K.jsx)(at,{name:"info",size:11}),h]},f))})})]})}function p_({scene:i}){let e=new Set((i.bom||[]).map(n=>n.category)),t=(i.bom||[]).reduce((n,s)=>n+(Number(s.amountCny)||0),0);return(0,K.jsxs)("div",{className:"fpack-stack",children:[(0,K.jsxs)("div",{className:"fpack-toolbar-line",children:[(0,K.jsx)("div",{className:"fpack-chips is-wrap",children:Array.from(e).map(n=>(0,K.jsx)(Yt,{children:Yc[n]||n},n))}),(0,K.jsxs)("div",{className:"fpack-toolbar-total",children:["BOM 物料/工装小计 ",(0,K.jsx)("b",{children:Jt(t)})]})]}),(0,K.jsx)(Bd,{scene:i}),(0,K.jsxs)("div",{className:"fpack-note",children:[(0,K.jsx)(at,{name:"info",size:13}),(0,K.jsx)("span",{children:"BOM 金额为物料/工装清单口径，与报价分组存在口径差异（整饰运行费同时出现在 BOM 与报价整饰行）。"})]})]})}function m_({scene:i}){return(0,K.jsx)(p_,{scene:i})}function Jc({document:i}){let e=i&&typeof i.content=="string"?i.content:"",t=(0,al.useMemo)(()=>{try{return{scene:_h(e),error:null}}catch(u){return{scene:null,error:u}}},[e]),[n,s]=(0,al.useState)("overview");if(t.error)return(0,K.jsx)(u_,{error:t.error});let r=t.scene,a=r.summary,o=r.stats||{},l=qd.filter(u=>u.id!=="3d"||o.hasFold||o.hasMesh),c=l.some(u=>u.id===n)?n:"overview",h={"3d":r.spec.family==="flexible"?"3D 成型":"3D 折叠",imposition:r.imposition.roll?"卷材拼版":"拼版开纸",risks:r.preflight?"预检与风险":"风险"},f=r.preflight?.blocked?"is-danger":r.preflight||o.riskHigh||o.riskMedium?"is-warn":"is-ok",d={bom:(r.bom||[]).length,risks:(r.risks||[]).length,printing:(r.printing.steps||[]).length};return(0,K.jsxs)("div",{className:"fpack-root",children:[(0,K.jsxs)("header",{className:"fpack-head",children:[(0,K.jsx)("div",{className:"fpack-emblem",children:(0,K.jsx)(at,{name:"package",size:17})}),(0,K.jsxs)("div",{className:"fpack-head-main",children:[(0,K.jsxs)("div",{className:"fpack-title-row",children:[(0,K.jsx)("h2",{className:"fpack-name",children:r.name||a.styleName+" 包装方案"}),(0,K.jsx)("span",{className:"fpack-code",children:a.styleCode||r.box.styleCode||"PACK"}),(0,K.jsx)("span",{className:"fpack-head-brand",children:"包装印刷工程"})]}),(0,K.jsxs)("div",{className:"fpack-meta",children:[(0,K.jsxs)("span",{className:"fpack-meta-item",children:[(0,K.jsx)(at,{name:"ruler",size:11}),wi(r.box)]}),(0,K.jsx)("span",{className:"fpack-meta-sep"}),(0,K.jsxs)("span",{className:"fpack-meta-item",children:[(0,K.jsx)(at,{name:"layers",size:11}),r.spec.boardName]}),(0,K.jsx)("span",{className:"fpack-meta-sep"}),(0,K.jsxs)("span",{className:"fpack-meta-item",children:[(0,K.jsx)(at,{name:"list",size:11}),nt(a.quantity,0)," 件"]}),(0,K.jsx)("span",{className:"fpack-meta-sep"}),(0,K.jsxs)("span",{className:"fpack-meta-item",children:[(0,K.jsx)(at,{name:"palette",size:11}),a.printMethodName," · ",a.colorSummary]}),(0,K.jsx)("span",{className:"fpack-meta-sep"}),(0,K.jsxs)("span",{className:"fpack-meta-item",children:[(0,K.jsx)(at,{name:"clock",size:11}),mh(r.generatedAt)]})]})]}),(0,K.jsxs)("div",{className:"fpack-head-side",children:[(0,K.jsx)("span",{className:"fpack-status "+f,children:r.preflight?.label||(o.riskHigh>0?"需复核":"已生成")}),(0,K.jsxs)("span",{className:"fpack-head-price",children:[Jt(r.cost.totalCny),(0,K.jsxs)("small",{children:[" / ",nt(a.quantity,0)," 件"]})]})]})]}),(0,K.jsxs)("nav",{className:"fpack-tabs","aria-label":"方案页签",children:[(0,K.jsx)("div",{className:"fpack-tabgroup",children:l.map(u=>{let p=d[u.id];return(0,K.jsxs)("button",{type:"button",className:"fpack-tab"+(c===u.id?" is-active":"")+(u.id==="risks"&&o.riskHigh>0?" is-alert":""),onClick:()=>s(u.id),"aria-current":c===u.id?"page":void 0,children:[(0,K.jsx)(at,{name:u.icon,size:12}),h[u.id]||u.label,typeof p=="number"&&p>0?(0,K.jsx)("span",{className:"fpack-tab-count",children:p}):null]},u.id)})}),(0,K.jsxs)("span",{className:"fpack-tabs-note",children:[(0,K.jsx)(at,{name:"info",size:11}),"规则估算 · 需打样复核"]})]}),(0,K.jsxs)("main",{className:"fpack-body",children:[c==="overview"?(0,K.jsx)("div",{className:"fpack-panel scroll-thin",children:(0,K.jsx)(f_,{scene:r})}):null,c==="3d"?(0,K.jsx)("div",{className:"fpack-panel is-flush",children:(0,K.jsx)(Ud,{scene:r})}):null,c==="2d"?(0,K.jsx)("div",{className:"fpack-panel is-flush",children:(0,K.jsx)(Od,{flat:r.box.flat,spec:r.spec})}):null,c==="imposition"?(0,K.jsx)("div",{className:"fpack-panel is-flush",children:(0,K.jsx)(Xd,{scene:r})}):null,c==="printing"?(0,K.jsx)("div",{className:"fpack-panel scroll-thin",children:(0,K.jsx)(zd,{scene:r})}):null,c==="bom"?(0,K.jsx)("div",{className:"fpack-panel scroll-thin",children:(0,K.jsx)(m_,{scene:r})}):null,c==="quote"?(0,K.jsx)("div",{className:"fpack-panel scroll-thin",children:(0,K.jsx)(Vd,{scene:r})}):null,c==="risks"?(0,K.jsx)("div",{className:"fpack-panel scroll-thin",children:(0,K.jsx)(Gd,{scene:r})}):null,qd.some(u=>u.id===c)?null:(0,K.jsx)("div",{className:"fpack-panel",children:(0,K.jsx)(d_,{title:"未知页签",desc:"请刷新或重新打开方案。"})})]})]})}var Yd=`
.fpack-root{--fpack-canvas:var(--bg);--fpack-panel:var(--surface);--fpack-panel-muted:var(--surface-muted);--fpack-line:var(--line);--fpack-line-strong:var(--line-strong);--fpack-focus:color-mix(in srgb,var(--accent) 46%,transparent);display:flex;flex-direction:column;height:100%;min-height:0;background:var(--fpack-canvas);color:var(--ink);font-family:var(--font-sans);font-size: 14px;line-height:1.5;container-type:inline-size}
.fpack-root *{box-sizing:border-box}
.fpack-root :where(button,select,input){font-family:inherit;font-size:inherit;color:inherit}
.fpack-root :where(button){background:none;border:0;padding:0;margin:0;cursor:pointer}
.fpack-root :where(button:disabled){cursor:not-allowed;opacity:.45}
.fpack-root :focus-visible{outline:none;box-shadow:0 0 0 2px var(--fpack-focus);border-radius: 8px}
.fpack-root ::selection{background:color-mix(in srgb,var(--accent) 22%,transparent)}
.fpack-root code,.fpack-mono{font-family:var(--font-mono)}
.fpack-muted{color:var(--ink-4)}
.fpack-tabular{font-variant-numeric:tabular-nums}
.scroll-thin{scrollbar-width:thin;scrollbar-color:var(--scrollbar-thumb, var(--line-strong)) transparent}
.scroll-thin::-webkit-scrollbar{width:8px;height:8px}
.scroll-thin::-webkit-scrollbar-thumb{background:var(--scrollbar-thumb, var(--line-strong));border-radius: 10px}
.scroll-thin::-webkit-scrollbar-thumb:hover{background:var(--scrollbar-thumb-hover, var(--line-strong))}
.scroll-thin::-webkit-scrollbar-track{background:transparent}

/* 头部 */
.fpack-head{display:flex;align-items:center;gap:10px;min-height:56px;padding:8px 14px;background:var(--fpack-panel);border-bottom:1px solid var(--fpack-line);flex:0 0 auto}
.fpack-emblem{display:flex;align-items:center;justify-content:center;width:34px;height:34px;flex:0 0 auto;border-radius: 10px;border:1px solid color-mix(in srgb,var(--accent) 30%,var(--line));background:linear-gradient(145deg,var(--accent-soft),color-mix(in srgb,var(--accent-soft) 40%,var(--surface)));color:var(--accent-strong)}
.fpack-head-main{min-width:0;flex:1;display:flex;flex-direction:column;gap:2px}
.fpack-title-row{display:flex;align-items:center;gap:8px;min-width:0}
.fpack-name{margin:0;font-size: 16px;font-weight: 600;letter-spacing:-.015em;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
.fpack-code{display:inline-flex;align-items:center;height:19px;padding:0 6px;border-radius: 4px;border:1px solid color-mix(in srgb,var(--accent) 26%,var(--line));background:var(--accent-soft);color:var(--accent-strong);font-family:var(--font-mono);font-size: 12px;font-weight: 600;letter-spacing:.02em;flex:0 0 auto}
.fpack-head-brand{display:inline-flex;align-items:center;height:18px;padding:0 6px;border-radius: 4px;border:1px solid var(--fpack-line);background:var(--fpack-panel-muted);color:var(--ink-3);font-size: 12px;white-space:nowrap;flex:0 0 auto}
.fpack-meta{display:flex;align-items:center;gap:9px;min-width:0;color:var(--ink-3);font-size: 12px;white-space:nowrap;overflow:hidden}
.fpack-meta-item{display:inline-flex;align-items:center;gap:4px;min-width:0;overflow:hidden;text-overflow:ellipsis}
.fpack-meta-item svg{flex:0 0 auto;color:var(--ink-4)}
.fpack-meta-sep{width:1px;height:9px;background:var(--fpack-line);flex:0 0 auto}
.fpack-head-side{display:flex;align-items:center;gap:10px;flex:0 0 auto}
.fpack-status{display:inline-flex;align-items:center;height:22px;padding:0 7px;border-radius: 8px;border:1px solid transparent;font-size: 12px;font-weight:600;white-space:nowrap}
.fpack-status.is-ready,.fpack-status.is-ok{color:var(--success);background:var(--success-soft);border-color:color-mix(in srgb,var(--success) 28%,transparent)}
.fpack-status.is-warn{color:var(--amber);background:var(--amber-soft);border-color:color-mix(in srgb,var(--amber) 28%,transparent)}
.fpack-status.is-danger,.fpack-tag.is-danger{color:var(--destructive);background:var(--destructive-soft);border-color:color-mix(in srgb,var(--destructive) 28%,transparent)}
.fpack-head-price{font-size: 14px;font-weight: 600;color:var(--accent-strong);font-variant-numeric:tabular-nums;white-space:nowrap}
.fpack-head-price small{font-size: 12px;font-weight:500;color:var(--ink-4)}

/* 页签 */
.fpack-tabs{display:flex;align-items:center;gap:12px;padding:0 12px;background:var(--fpack-panel);border-bottom:1px solid var(--fpack-line);flex:0 0 auto;min-height:38px}
.fpack-tabgroup{display:flex;align-items:stretch;gap:1px;min-width:0;overflow-x:auto;scrollbar-width:none}
.fpack-tabgroup::-webkit-scrollbar{display:none}
.fpack-tab{display:inline-flex;align-items:center;justify-content:center;gap:5px;height:37px;padding:0 8px;border-bottom:2px solid transparent;color:var(--ink-3);font-size: 14px;font-weight:500;white-space:nowrap;flex:0 0 auto;transition:color 120ms ease,border-color 120ms ease}
.fpack-tab:hover{color:var(--ink);border-bottom-color:var(--fpack-line-strong)}
.fpack-tab.is-active{color:var(--accent-strong);border-bottom-color:var(--accent)}
.fpack-tab-count{display:inline-flex;align-items:center;justify-content:center;min-width:16px;height:16px;padding:0 4px;border-radius: 4px;background:var(--fpack-panel-muted);color:var(--ink-4);font-size: 12px;font-weight:600}
.fpack-tab.is-active .fpack-tab-count{background:var(--accent-soft);color:var(--accent-strong)}
.fpack-tab.is-alert .fpack-tab-count{background:var(--danger-soft);color:var(--danger)}
.fpack-tabs-note{display:inline-flex;align-items:center;gap:4px;margin-left:auto;color:var(--ink-4);font-size: 12px;white-space:nowrap;min-width:0;overflow:hidden;text-overflow:ellipsis}
.fpack-body{position:relative;flex:1;min-height:0;display:flex;flex-direction:column}
.fpack-panel{flex:1;min-height:0;overflow:auto;padding:14px 16px 26px}
.fpack-panel.is-flush{padding:0;overflow:hidden;display:flex;flex-direction:column}

/* 通用 */
.fpack-stack{display:flex;flex-direction:column;gap:14px}
.fpack-section{margin-bottom:14px}
.fpack-section:last-child{margin-bottom:0}
.fpack-section-head{display:flex;align-items:center;gap:8px;margin:0 0 8px;min-width:0}
.fpack-section-title{display:inline-flex;align-items:center;gap:6px;margin:0;font-size: 14px;font-weight: 600;color:var(--ink);white-space:nowrap}
.fpack-section-title::before{content:"";width:3px;height:11px;border-radius: 2px;background:var(--accent);flex:0 0 auto}
.fpack-section-sub{color:var(--ink-4);font-size: 12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
.fpack-section-side{margin-left:auto;display:inline-flex;align-items:center;gap:6px;flex:0 0 auto}
.fpack-overview{display:flex;flex-direction:column;gap:12px}
.fpack-headline{display:flex;align-items:flex-start;gap:8px;padding:10px 12px;border:1px solid color-mix(in srgb,var(--accent) 22%,var(--line));border-radius: 10px;background:var(--accent-soft);color:var(--accent-strong);font-size: 12px;line-height:1.55}
.fpack-headline svg{flex:0 0 auto;margin-top:1px}
.fpack-headline>div{display:flex;flex-direction:column;gap:2px;min-width:0}
.fpack-headline b{font-size: 14px;color:var(--ink)}
.fpack-headline span{color:var(--ink-2);font-size: 12px}
.fpack-stat-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(148px,1fr));gap:8px}
.fpack-stat-grid.is-compact{grid-template-columns:repeat(2,minmax(0,1fr))}
.fpack-stat{display:flex;flex-direction:column;gap:2px;padding:9px 11px;border:1px solid var(--fpack-line);border-radius: 10px;background:var(--fpack-panel);min-width:0}
.fpack-stat-label{font-size: 12px;font-weight:600;color:var(--ink-4);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fpack-stat-value{font-size: 16px;font-weight: 600;letter-spacing:-.01em;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-variant-numeric:tabular-nums}
.fpack-stat-value.is-accent{color:var(--accent-strong)}
.fpack-stat-sub{font-size: 12px;color:var(--ink-4);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fpack-stat.is-danger{border-color:color-mix(in srgb,var(--danger) 28%,var(--line));background:var(--danger-soft)}
.fpack-stat.is-warn{border-color:color-mix(in srgb,var(--amber) 28%,var(--line));background:var(--amber-soft)}
.fpack-stat.is-ok{border-color:color-mix(in srgb,var(--success) 28%,var(--line));background:var(--success-soft)}
.fpack-overview-cols{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:12px;align-items:start}
.fpack-kv{display:grid;grid-template-columns:auto minmax(0,1fr);gap:0;font-size: 12px}
.fpack-kv>div{display:contents}
.fpack-kv span{padding:4px 10px 4px 0;color:var(--ink-3);white-space:nowrap;border-bottom:1px dashed color-mix(in srgb,var(--fpack-line) 72%,transparent)}
.fpack-kv b{padding:4px 0;color:var(--ink);text-align:right;font-weight:500;font-variant-numeric:tabular-nums;border-bottom:1px dashed color-mix(in srgb,var(--fpack-line) 72%,transparent);overflow-wrap:anywhere}
.fpack-kv>div:last-child span,.fpack-kv>div:last-child b{border-bottom:0}
.fpack-chips{display:flex;align-items:center;gap:5px}
.fpack-chips.is-wrap{flex-wrap:wrap}
.fpack-chip{display:inline-flex;align-items:center;justify-content:center;gap:5px;height:24px;padding:0 8px;border:1px solid var(--fpack-line);border-radius: 8px;background:var(--fpack-panel);color:var(--ink-3);font-size: 12px;font-weight:500;white-space:nowrap;transition:background-color 120ms ease,border-color 120ms ease,color 120ms ease}
.fpack-chip:hover{border-color:var(--fpack-line-strong);background:var(--hover);color:var(--ink)}
.fpack-chip.is-on{border-color:color-mix(in srgb,var(--accent) 30%,var(--line));background:var(--accent-soft);color:var(--accent-strong)}
.fpack-chip-dot{width:5px;height:5px;border-radius:50%;flex:0 0 auto}
.fpack-tag{display:inline-flex;align-items:center;gap:4px;min-height:19px;padding:1px 6px;border-radius: 4px;border:1px solid var(--fpack-line);background:var(--fpack-panel-muted);color:var(--ink-3);font-size: 12px;font-weight:600;white-space:nowrap;flex:0 0 auto}
.fpack-tag.is-soft{background:transparent;font-weight:500}
.fpack-tag.is-ok{color:var(--success);background:var(--success-soft);border-color:color-mix(in srgb,var(--success) 26%,transparent)}
.fpack-tag.is-warn{color:var(--amber);background:var(--amber-soft);border-color:color-mix(in srgb,var(--amber) 26%,transparent)}
.fpack-tag.is-danger{color:var(--danger);background:var(--danger-soft);border-color:color-mix(in srgb,var(--danger) 26%,transparent)}
.fpack-list{display:flex;flex-direction:column;gap:5px;margin:0;padding:0;list-style:none}
.fpack-list li{position:relative;display:flex;align-items:flex-start;gap:5px;font-size: 12px;line-height:1.55;color:var(--ink-2);overflow-wrap:anywhere}
.fpack-list li svg{flex:0 0 auto;margin-top:2px;color:var(--ink-4)}
.fpack-list.is-compact li{font-size: 12px}
.fpack-inline-empty{padding:14px 12px;border:1px dashed var(--fpack-line-strong);border-radius: 10px;color:var(--ink-4);font-size: 12px;text-align:center;background:var(--fpack-panel-muted)}
.fpack-note{display:flex;align-items:flex-start;gap:6px;padding:8px 10px;border-radius: 8px;border:1px solid color-mix(in srgb,var(--accent) 20%,transparent);background:var(--accent-soft);color:var(--ink-2);font-size: 12px;line-height:1.55}
.fpack-note svg{flex:0 0 auto;margin-top:1px;color:var(--accent-strong)}
.fpack-note.is-warn{border-color:color-mix(in srgb,var(--amber) 24%,transparent);background:var(--amber-soft)}
.fpack-note.is-warn svg{color:var(--amber)}
.fpack-two-col{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:12px;align-items:start}
.fpack-toolbar-line{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:2px 0 10px;flex-wrap:wrap}
.fpack-toolbar-total{font-size: 12px;color:var(--ink-3)}
.fpack-toolbar-total b{color:var(--ink);font-size: 14px;margin-left:4px}

/* 表格 */
.fpack-table-wrap{overflow:auto;border:1px solid var(--fpack-line);border-radius: 10px;background:var(--fpack-panel)}
.fpack-table{width:100%;border-collapse:collapse;min-width:520px}
.fpack-table th,.fpack-table td{padding:7px 9px;border-bottom:1px solid var(--fpack-line);text-align:left;vertical-align:top}
.fpack-table th{position:sticky;top:0;z-index:1;background:var(--fpack-panel-muted);color:var(--ink-4);font-size: 12px;font-weight:600;white-space:nowrap}
.fpack-table td{font-size: 12px;color:var(--ink-2)}
.fpack-table tbody tr:last-child td{border-bottom:0}
.fpack-table tbody tr:hover td{background:color-mix(in srgb,var(--hover) 55%,transparent)}
.fpack-table .is-num{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}
.fpack-table.is-compact th,.fpack-table.is-compact td{padding:5px 7px;font-size: 12px}
.fpack-table td b{font-weight:600;color:var(--ink)}

/* 打印工艺 */
.fpack-print-hero{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;border:1px solid var(--fpack-line);border-radius: 10px;background:var(--fpack-panel);padding:12px 14px}
.fpack-print-method{display:flex;align-items:flex-start;gap:9px;min-width:0}
.fpack-print-icon{display:flex;align-items:center;justify-content:center;width:32px;height:32px;flex:0 0 auto;border-radius: 10px;background:var(--accent-soft);color:var(--accent-strong)}
.fpack-print-name{font-size: 14px;font-weight: 600;color:var(--ink)}
.fpack-print-reason{font-size: 12px;color:var(--ink-3);line-height:1.55;margin-top:2px;max-width:620px}
.fpack-print-facts{display:grid;grid-template-columns:auto auto;gap:4px 14px;flex:0 0 auto}
.fpack-print-facts div{display:flex;flex-direction:column;gap:1px}
.fpack-print-facts span{font-size: 12px;color:var(--ink-4)}
.fpack-print-facts b{font-size: 12px;font-weight:600;color:var(--ink);white-space:nowrap}

/* 报价 */
.fpack-quote-hero{display:flex;align-items:flex-start;justify-content:space-between;gap:14px;padding:14px 16px;border:1px solid color-mix(in srgb,var(--accent) 24%,var(--line));border-radius: 10px;background:linear-gradient(120deg,var(--accent-soft),var(--fpack-panel) 70%)}
.fpack-quote-label{font-size: 12px;font-weight:600;color:var(--ink-3)}
.fpack-quote-total{font-size: 30px;font-weight: 600;letter-spacing:-.03em;color:var(--accent-strong);font-variant-numeric:tabular-nums;line-height:1.2;margin:2px 0}
.fpack-quote-sub{font-size: 12px;color:var(--ink-3)}
.fpack-quote-side{display:grid;grid-template-columns:auto auto;gap:4px 14px;min-width:180px}
.fpack-quote-side div{display:flex;flex-direction:column;gap:1px}
.fpack-quote-side span{font-size: 12px;color:var(--ink-4)}
.fpack-quote-side b{font-size: 12px;font-weight:600;color:var(--ink);white-space:nowrap}
.fpack-quote-range{display:flex;align-items:center;gap:10px;padding:8px 12px;border-radius: 10px;border:1px solid var(--fpack-line);background:var(--fpack-panel);font-size: 12px;color:var(--ink-3)}
.fpack-quote-range b{font-size: 14px;color:var(--ink);font-variant-numeric:tabular-nums}
.fpack-bars{display:flex;flex-direction:column;gap:7px}
.fpack-bar-row{display:grid;grid-template-columns:110px minmax(0,1fr) 84px 44px;align-items:center;gap:8px;font-size: 12px}
.fpack-bar-label{color:var(--ink-3);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fpack-bar-track{height:7px;border-radius: 4px;background:var(--fpack-panel-muted);overflow:hidden}
.fpack-bar-fill{display:block;height:100%;border-radius: 4px;background:linear-gradient(90deg,var(--accent),color-mix(in srgb,var(--accent) 55%,var(--sky)))}
.fpack-bar-value{text-align:right;font-size: 12px;font-weight:600;color:var(--ink);font-variant-numeric:tabular-nums}
.fpack-bar-pct{text-align:right;color:var(--ink-4);font-variant-numeric:tabular-nums}

/* 风险 */
.fpack-risk-summary{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}
.fpack-risk-list{display:flex;flex-direction:column;gap:7px}
.fpack-risk{border:1px solid var(--fpack-line);border-radius: 10px;background:var(--fpack-panel);padding:10px 12px}
.fpack-risk.is-high{border-left:3px solid var(--danger)}
.fpack-risk.is-medium{border-left:3px solid var(--amber)}
.fpack-risk.is-low{border-left:3px solid var(--success)}
.fpack-risk-head{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.fpack-risk-head b{font-size: 14px;font-weight:600;color:var(--ink)}
.fpack-risk-code{font-family:var(--font-mono);font-size: 12px;color:var(--ink-4)}
.fpack-risk p{margin:5px 0 0;font-size: 12px;line-height:1.55;color:var(--ink-2)}
.fpack-risk-suggest{display:flex;align-items:flex-start;gap:5px;margin-top:6px;padding:6px 8px;border-radius: 8px;background:var(--fpack-panel-muted);font-size: 12px;color:var(--ink-3)}
.fpack-risk-suggest svg{flex:0 0 auto;margin-top:1px;color:var(--ink-4)}
.fpack-badge{display:inline-flex;align-items:center;justify-content:center;height:18px;padding:0 6px;border-radius: 4px;font-size: 12px;font-weight:600;flex:0 0 auto}
.fpack-badge.is-high{background:var(--danger-soft);color:var(--danger)}
.fpack-badge.is-medium{background:var(--amber-soft);color:var(--amber)}
.fpack-badge.is-low{background:var(--success-soft);color:var(--success)}
.fpack-risk-mini{display:flex;flex-direction:column;gap:6px;margin:0;padding:0;list-style:none}
.fpack-risk-mini li{display:flex;align-items:flex-start;gap:6px;font-size: 12px;line-height:1.5}
.fpack-risk-mini li div{display:flex;flex-direction:column;gap:1px;min-width:0}
.fpack-risk-mini b{font-weight:600;color:var(--ink)}
.fpack-risk-mini span:not(.fpack-badge){color:var(--ink-3);overflow-wrap:anywhere}

/* 产物 */
.fpack-artifacts{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:6px}
.fpack-artifact{display:flex;align-items:center;gap:8px;min-width:0;padding:6px 9px;border:1px solid var(--fpack-line);border-radius: 8px;background:var(--fpack-panel)}
.fpack-artifact-icon{display:flex;align-items:center;justify-content:center;width:24px;height:24px;flex:0 0 auto;border-radius: 8px;background:var(--fpack-panel-muted);color:var(--ink-3)}
.fpack-artifact-main{min-width:0;flex:1;display:flex;flex-direction:column;gap:1px}
.fpack-artifact-main b{font-size: 12px;font-weight:600;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fpack-artifact-main span{font-family:var(--font-mono);font-size: 12px;color:var(--ink-4);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}

/* 空/错误 */
.fpack-empty{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;min-height:220px;padding:26px 20px;text-align:center;color:var(--ink-3)}
.fpack-empty-icon{display:flex;align-items:center;justify-content:center;width:38px;height:38px;border-radius: 10px;border:1px solid var(--fpack-line);background:var(--fpack-panel-muted);color:var(--ink-4)}
.fpack-empty-title{font-size: 14px;font-weight: 600;color:var(--ink-2)}
.fpack-empty-desc{max-width:440px;font-size: 12px;line-height:1.6;color:var(--ink-4);overflow-wrap:anywhere}
.fpack-error-root{align-items:center;justify-content:center;padding:24px;overflow:auto}
.fpack-error-card{width:100%;max-width:560px;border:1px solid var(--fpack-line);border-radius: 14px;background:var(--fpack-panel);box-shadow:var(--shadow-sm);padding:18px 20px}
.fpack-error-icon{display:flex;align-items:center;justify-content:center;width:36px;height:36px;border-radius: 10px;background:var(--danger-soft);color:var(--danger);margin-bottom:10px}
.fpack-error-card h2{margin:0 0 6px;font-size: 16px;color:var(--ink)}
.fpack-error-card p{margin:0 0 10px;font-size: 14px;color:var(--ink-2);line-height:1.6;overflow-wrap:anywhere}
.fpack-error-actions{display:flex;justify-content:space-between;gap:10px;margin-top:10px;font-size: 12px}

/* 2D 刀模 */
.fpack-drawing{display:flex;flex-direction:column;height:100%;min-height:0;background:var(--fpack-panel)}
.fpack-drawing-bar{display:flex;align-items:center;flex-wrap:wrap;gap:8px;padding:8px 12px;border-bottom:1px solid var(--fpack-line);background:var(--fpack-panel);flex:0 0 auto;min-height:40px}
.fpack-drawing-bar .fpack-chips.is-wrap{order:1;flex-basis:100%}
.fpack-drawing-title{display:inline-flex;align-items:center;gap:6px;min-width:0;font-size: 12px;font-weight:600;color:var(--ink);white-space:nowrap}
.fpack-drawing-title .fpack-muted{font-weight:400;font-size: 12px;overflow:hidden;text-overflow:ellipsis}
.fpack-zoom{display:inline-flex;align-items:center;gap:4px;margin-left:auto;flex:0 0 auto}
.fpack-zoom-value{font-size: 12px;color:var(--ink-3);min-width:36px;text-align:center;font-variant-numeric:tabular-nums}
.fpack-icon-btn{display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;border-radius: 8px;color:var(--ink-3);border:1px solid transparent;transition:background-color 120ms ease,color 120ms ease}
.fpack-icon-btn:hover{background:var(--hover);color:var(--ink)}
.fpack-btn{display:inline-flex;align-items:center;justify-content:center;gap:5px;height:26px;padding:0 9px;border:1px solid var(--fpack-line);border-radius: 8px;background:var(--fpack-panel);color:var(--ink-2);font-size: 12px;font-weight:500;white-space:nowrap;transition:background-color 120ms ease,border-color 120ms ease,color 120ms ease}
.fpack-btn:hover:not(:disabled){border-color:var(--fpack-line-strong);background:var(--hover);color:var(--ink)}
.fpack-btn.is-primary{background:var(--accent);border-color:var(--accent);color:var(--accent-ink)}
.fpack-btn.is-primary:hover:not(:disabled){background:var(--accent-strong);border-color:var(--accent-strong)}
.fpack-btn.is-sm{height:22px;padding:0 7px;font-size: 12px}
.fpack-drawing-body{display:flex;flex:1;min-height:0}
.fpack-drawing-scroll{flex:1;min-width:0;overflow:auto;padding:12px;background:var(--fpack-canvas)}
.fpack-drawing-canvas{min-width:320px;border:1px solid var(--fpack-line);border-radius: 10px;background:var(--fpack-panel);padding:6px}
.fpack-svg{display:block;width:100%;height:auto;overflow:visible}
.fpack-svg path{vector-effect:non-scaling-stroke}
.fpack-svg path:not([fill]){fill:none}
.fpack-svg .is-cut{stroke-width:1.1}
.fpack-svg .is-crease{stroke-width:.9;stroke-dasharray:5 3}
.fpack-svg .is-bleed{stroke-width:.8;stroke-dasharray:2 2 7 2}
.fpack-svg .is-perf{stroke-width:.9;stroke-dasharray:2 2}
.fpack-svg .is-glue{stroke-width:.9;stroke-dasharray:6 2}
.fpack-svg .is-safe{stroke-width:.9;stroke-dasharray:3 3}
.fpack-svg .is-seal{stroke-width:1;fill:color-mix(in srgb,var(--warning) 15%,transparent)!important}
.fpack-svg .is-zipper{stroke-width:1.6}
.fpack-svg .is-notch{stroke-width:1.8}
.fpack-svg .is-kiss{stroke-width:1.25;stroke-dasharray:9 2 2 2}
.fpack-svg .fpack-roll-cuts{stroke:var(--ink-2);stroke-width:1.1;stroke-dasharray:7 3}
.fpack-svg.is-sheet path{stroke-width:.8}
.fpack-svg-label{fill:var(--ink-2);font-family:var(--font-sans);paint-order:stroke;stroke:var(--surface);stroke-width:.7}
.fpack-svg-dim path{stroke:var(--ink-3);stroke-width:.6}
.fpack-svg-dim text{fill:var(--ink-2);font-family:var(--font-sans);font-size: 2.8px;paint-order:stroke;stroke:var(--surface);stroke-width:.8}
.fpack-drawing-side{width:236px;flex:0 0 auto;border-left:1px solid var(--fpack-line);padding:12px;overflow:auto;background:var(--fpack-panel)}
.fpack-side-title{font-size: 12px;font-weight: 600;color:var(--ink);margin:10px 0 6px;padding-top:8px;border-top:1px solid var(--fpack-line)}
.fpack-side-title:first-child{margin-top:0;padding-top:0;border-top:0}
.fpack-legend{display:flex;flex-direction:column;gap:4px;font-size: 12px;color:var(--ink-3)}
.fpack-legend div{display:flex;align-items:center;gap:6px}
.fpack-legend-line{width:18px;height:2px;border-radius: 2px;flex:0 0 auto}
.fpack-panel-list{display:flex;flex-wrap:wrap;gap:4px}

/* 拼版 */
.fpack-imposition{display:flex;flex-direction:column;height:100%;min-height:0;background:var(--fpack-panel)}
.fpack-imposition-body{display:flex;flex:1;min-height:0}
.fpack-imposition-canvas{flex:1;min-width:0;overflow:auto;padding:12px;background:var(--fpack-canvas)}
.fpack-imposition-side{width:250px;flex:0 0 auto;border-left:1px solid var(--fpack-line);padding:12px;overflow:auto;background:var(--fpack-panel)}
.fpack-svg.is-sheet{background:var(--fpack-panel);border:1px solid var(--fpack-line);border-radius: 10px}
.fpack-sheet-bg{fill:var(--fpack-panel);stroke:var(--ink-3);stroke-width:.7}
.fpack-grip-band{fill:color-mix(in srgb,var(--amber) 14%,transparent);stroke:color-mix(in srgb,var(--amber) 32%,transparent);stroke-width:.4}
.fpack-sheet-note{fill:var(--ink-4);font-family:var(--font-sans);font-size: 6px}
.fpack-cell{fill:transparent;stroke:#aebccb;stroke-width:.35;stroke-dasharray:2 2}
.fpack-line-cut{stroke:#c0392b;stroke-width:.55;fill:none}
.fpack-line-crease{stroke:#2f6fed;stroke-width:.4;stroke-dasharray:2 1.5;fill:none}
.fpack-cell-no{fill:var(--ink-4);font-family:var(--font-mono);font-size: 4px}
.fpack-marks path{stroke:#0b1526;stroke-width:.45;fill:none}
.fpack-cut-wrap{margin:4px 0 6px;border:1px solid var(--fpack-line);border-radius: 8px;padding:4px;background:var(--fpack-panel-muted)}
.fpack-cut-mini{display:block;width:100%;height:auto}
.fpack-cut-sheet{fill:none;stroke:var(--ink-3);stroke-width:.8}
.fpack-cut-piece{fill:color-mix(in srgb,var(--accent) 7%,transparent);stroke:var(--accent);stroke-width:.5}
.fpack-cut-text{fill:var(--ink-4);font-family:var(--font-mono);font-size: 7px}
.fpack-cut-dim{fill:var(--ink-4);font-family:var(--font-sans);font-size: 6px}

/* 3D 查看器 */
.fpack-viewer{display:flex;flex:1;min-height:0;height:100%}
.fpack-viewer-stage{display:flex;flex-direction:column;flex:1;min-width:0;min-height:0}
.fpack-viewer-toolbar{display:flex;align-items:center;gap:7px;padding:7px 11px;border-bottom:1px solid var(--fpack-line);background:var(--fpack-panel);flex:0 0 auto;min-height:40px;flex-wrap:wrap}
.fpack-field{display:inline-flex;align-items:center;gap:6px;min-width:0}
.fpack-field-label{font-size: 12px;color:var(--ink-4);white-space:nowrap}
.fpack-field-value{font-size: 12px;color:var(--ink-2);font-variant-numeric:tabular-nums;min-width:32px;text-align:right}
.fpack-progress-field{flex:1;min-width:120px;max-width:260px}
.fpack-slider{flex:1;min-width:80px;accent-color:var(--accent);height:14px}
.fpack-toolbar-spacer{flex:1}
.fpack-canvas-wrap{position:relative;flex:1;min-height:0;background:radial-gradient(circle at 50% 38%,color-mix(in srgb,var(--accent) 6%,var(--fpack-panel-muted)),var(--fpack-canvas) 72%)}
.fpack-canvas{display:block;width:100%;height:100%;cursor:grab;touch-action:none}
.fpack-canvas:active{cursor:grabbing}
.fpack-canvas-overlay{position:absolute;left:10px;right:10px;bottom:10px;display:flex;align-items:center;gap:6px;flex-wrap:wrap;pointer-events:none}
.fpack-canvas-chip{display:inline-flex;align-items:center;gap:4px;height:21px;padding:0 6px;border-radius: 4px;border:1px solid color-mix(in srgb,var(--fpack-line) 75%,transparent);background:color-mix(in srgb,var(--fpack-panel) 82%,transparent);color:var(--ink-3);font-size: 12px;white-space:nowrap}
.fpack-canvas-chip.is-accent{color:var(--accent-strong);border-color:color-mix(in srgb,var(--accent) 30%,transparent)}
.fpack-canvas-hint{position:absolute;left:12px;top:10px;color:var(--ink-4);font-size: 12px;pointer-events:none}
.fpack-canvas-fallback{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;padding:20px;text-align:center;background:color-mix(in srgb,var(--fpack-panel) 92%,transparent)}
.fpack-steps{width:236px;flex:0 0 auto;border-left:1px solid var(--fpack-line);background:var(--fpack-panel);display:flex;flex-direction:column;min-height:0}
.fpack-steps-head{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:10px 12px;border-bottom:1px solid var(--fpack-line);flex:0 0 auto}
.fpack-steps-title{font-size: 12px;font-weight: 600;color:var(--ink)}
.fpack-steps-count{font-size: 12px;color:var(--ink-4);font-variant-numeric:tabular-nums}
.fpack-step-list{flex:1;min-height:0;overflow:auto;padding:6px}
.fpack-step{display:flex;align-items:center;gap:7px;width:100%;padding:7px 6px;border-radius: 8px;text-align:left;border:1px solid transparent;transition:background-color 120ms ease,border-color 120ms ease}
.fpack-step:hover{background:var(--hover)}
.fpack-step.is-active{border-color:color-mix(in srgb,var(--accent) 28%,var(--line));background:var(--accent-soft)}
.fpack-step.is-done .fpack-step-index{background:var(--success-soft);color:var(--success);border-color:color-mix(in srgb,var(--success) 30%,transparent)}
.fpack-step-index{display:flex;align-items:center;justify-content:center;width:19px;height:19px;border-radius: 8px;border:1px solid var(--fpack-line);background:var(--fpack-panel-muted);color:var(--ink-4);font-size: 12px;font-weight:600;flex:0 0 auto;font-variant-numeric:tabular-nums}
.fpack-step.is-active .fpack-step-index{background:var(--accent);border-color:var(--accent);color:var(--accent-ink)}
.fpack-step-main{display:flex;flex-direction:column;gap:3px;flex:1;min-width:0}
.fpack-step-name{font-size: 12px;font-weight:500;color:var(--ink-2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fpack-step.is-active .fpack-step-name{color:var(--ink);font-weight:600}
.fpack-step-bar{display:block;height:3px;border-radius: 3px;background:var(--fpack-line);overflow:hidden}
.fpack-step-fill{display:block;height:100%;border-radius:3px;background:var(--accent)}
.fpack-step-pct{font-size: 12px;color:var(--ink-4);min-width:26px;text-align:right;font-variant-numeric:tabular-nums;flex:0 0 auto}
.fpack-step-desc{padding:8px 12px;border-top:1px solid var(--fpack-line);font-size: 12px;line-height:1.5;color:var(--ink-3);flex:0 0 auto;min-height:44px}
.fpack-steps-meta{display:flex;align-items:center;gap:5px;padding:7px 12px;border-top:1px solid var(--fpack-line);flex-wrap:wrap;flex:0 0 auto}
.fpack-steps-note{padding:10px 12px;font-size: 12px;line-height:1.55;color:var(--ink-4)}

/* 窄容器 */
@container (max-width: 700px) {
  .fpack-overview-cols,.fpack-two-col{grid-template-columns:minmax(0,1fr)}
  .fpack-head-price{display:none}
  .fpack-tabs-note{display:none}
  .fpack-meta-item:nth-child(3),.fpack-meta-sep:nth-child(4),.fpack-meta-item:nth-child(9),.fpack-meta-sep:nth-child(8){display:none}
  .fpack-drawing-side,.fpack-imposition-side{width:210px}
  .fpack-print-hero{flex-direction:column}
  .fpack-quote-hero{flex-direction:column}
  .fpack-quote-side{min-width:0;grid-template-columns:repeat(2,auto)}
}
@container (max-width: 680px) {
  .fpack-drawing-body,.fpack-imposition-body{flex-direction:column}
  .fpack-drawing-side,.fpack-imposition-side{width:100%;border-left:0;border-top:1px solid var(--fpack-line);max-height:35%}
  .fpack-viewer{flex-direction:column}
  .fpack-steps{width:100%;border-left:0;border-top:1px solid var(--fpack-line);max-height:34%}
  .fpack-step-list{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr))}
}
@container (max-width: 560px) {
  .fpack-head{flex-wrap:wrap;gap:6px}
  .fpack-head-side{width:100%;justify-content:space-between}
  .fpack-meta{font-size: 12px;gap:6px}
  .fpack-meta-item:nth-child(n+4),.fpack-meta-sep:nth-child(n+4){display:none}
  .fpack-stat-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
  .fpack-risk-summary{grid-template-columns:repeat(2,minmax(0,1fr))}
  .fpack-quote-total{font-size: 24px}
  .fpack-bar-row{grid-template-columns:90px minmax(0,1fr) 74px 38px}
}
@media (prefers-reduced-motion: reduce) {
  .fpack-root *, .fpack-root *::before, .fpack-root *::after{transition-duration:.001ms !important;animation-duration:.001ms !important}
}
`;var $d=Ct("react/jsx-runtime"),g_="planb-pack-print",Zd="planb-pack-print-style";function Jd(i){let e=[],t=document.getElementById(Zd);t||(t=document.createElement("style"),t.id=Zd,t.setAttribute("data-plugin",g_),t.textContent=Yd,document.head.appendChild(t)),e.push(()=>{try{t&&t.parentNode&&t.parentNode.removeChild(t)}catch{}});let n=i&&i.preview;return n&&typeof n.register=="function"&&e.push(n.register({id:"pack-preview",title:"包装印刷方案",kinds:["pack"],order:10,render:(s,r)=>(0,$d.jsx)(Jc,{document:s,context:r})})),i&&i.logger&&typeof i.logger.info=="function"&&i.logger.info("包装印刷方案预览已注册"),()=>{for(let s of e)try{typeof s=="function"&&s()}catch{}}}var x_={apply:Jd};return lf(v_);})();

    return __PACK_ENTRY
  },
})
