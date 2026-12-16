// planb-pack-print —— 浏览器半部（由 client/client.jsx 构建，请勿直接编辑）。
// 构建：node plugins/planb/planb-pack-print/scripts/build-client.mjs
// 宿主协议：window.__ModuleLoader__.load({ id, factory(require) { return { apply } } });
window.__ModuleLoader__.load({
  id: 'planb-pack-print',
  factory: (require) => {
var __PACK_ENTRY=(()=>{var tl=Object.defineProperty;var Ud=Object.getOwnPropertyDescriptor;var Fd=Object.getOwnPropertyNames;var Od=Object.prototype.hasOwnProperty;var Tt=(i=>typeof require<"u"?require:typeof Proxy<"u"?new Proxy(i,{get:(e,t)=>(typeof require<"u"?require:e)[t]}):i)(function(i){if(typeof require<"u")return require.apply(this,arguments);throw Error('Dynamic require of "'+i+'" is not supported')});var Bd=(i,e)=>{for(var t in e)tl(i,t,{get:e[t],enumerable:!0})},zd=(i,e,t,n)=>{if(e&&typeof e=="object"||typeof e=="function")for(let s of Fd(e))!Od.call(i,s)&&s!==t&&tl(i,s,{get:()=>e[s],enumerable:!(n=Ud(e,s))||n.enumerable});return i};var Vd=i=>zd(tl({},"__esModule",{value:!0}),i);var Qv={};Bd(Qv,{PackPreview:()=>kc,apply:()=>Rd,default:()=>Kv});var sS=Tt("react");var Qo=Tt("react");var Gd={body:"盒身成型","bottom-minor":"底部小翼","bottom-major":"底部主翼","bottom-dust":"底部防尘翼","bottom-tuck":"底部插舌","bottom-lip":"底部锁扣","top-minor":"顶部小翼","top-major":"顶部主翼","top-dust":"顶部防尘翼","top-tuck":"顶部插舌","top-lip":"顶部锁扣"};function Si(i,e){let t=Number(i);return Number.isFinite(t)?t:e}function Hi(i){return i<0?0:i>1?1:i}function _n(i){return typeof i=="string"?i.trim():""}function Dr(i){if(!Array.isArray(i)||i.length<3)return null;let e=Number(i[0]),t=Number(i[1]),n=Number(i[2]);return!Number.isFinite(e)||!Number.isFinite(t)||!Number.isFinite(n)?null:[e,t,n]}function Hd(i){let e=Dr(i);if(!e)return null;let t=Math.hypot(e[0],e[1],e[2]);return t<1e-6?null:[e[0]/t,e[1]/t,e[2]/t]}function qc(i){let e=Hi(i);return e*e*(3-2*e)}function nl(){return[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]}function Wd(i,e){let t=new Array(16);for(let n=0;n<4;n+=1)for(let s=0;s<4;s+=1)t[n*4+s]=i[n*4]*e[s]+i[n*4+1]*e[4+s]+i[n*4+2]*e[8+s]+i[n*4+3]*e[12+s];return t}function Xd(i,e){let t=Si(e,0)*Math.PI/180,n=Math.cos(t),s=Math.sin(t),r=1-n,[a,o,l]=i;return[n+a*a*r,a*o*r-l*s,a*l*r+o*s,0,o*a*r+l*s,n+o*o*r,o*l*r-a*s,0,l*a*r-o*s,l*o*r+a*s,n+l*l*r,0,0,0,0,1]}function qd(i,e,t){if(!i||!e)return nl();let n=Xd(e,t),[s,r,a]=i;return n[3]=s-(n[0]*s+n[1]*r+n[2]*a),n[7]=r-(n[4]*s+n[5]*r+n[6]*a),n[11]=a-(n[8]*s+n[9]*r+n[10]*a),n}function Ts(i,e){let t=Number(e[0])||0,n=Number(e[1])||0,s=Number(e[2])||0;return[i[0]*t+i[1]*n+i[2]*s+i[3],i[4]*t+i[5]*n+i[6]*s+i[7],i[8]*t+i[9]*n+i[10]*s+i[11]]}function Yd(i){if(!Array.isArray(i))return null;let e=[];for(let t of i){if(!Array.isArray(t)||t.length<2)continue;let n=Number(t[0]),s=Number(t[1]);if(!Number.isFinite(n)||!Number.isFinite(s))continue;let r=Number(t[2]);e.push([n,s,Number.isFinite(r)?r:0])}return e.length<3?null:e}function Zd(i,e){if(!i||typeof i!="object")return null;let t=_n(i.id)||"node-"+(e+1),n=Yd(i.polygon);if(!n)return null;let s=i.hinge&&typeof i.hinge=="object"?i.hinge:null,r=s?Dr(s.origin):null,a=s?Hd(s.axis):null;return{id:t,name:_n(i.name)||t,parentId:i.parentId==null?null:_n(i.parentId)||null,kind:_n(i.kind)||"panel",role:_n(i.role)||"",polygon:n,hinge:r&&a?{origin:r,axis:a}:null,targetDeg:Si(i.targetDeg,0),stage:_n(i.stage),color:_n(i.color),opacity:Si(i.opacity,1),parentIndex:-1,order:e,stageRef:null,stageName:""}}function Jd(i){let e=[];if(!Array.isArray(i))return e;let t=0;for(let r of i){if(!r||typeof r!="object")continue;let a=Si(r.start,0),o=Si(r.end,1);e.push({rawStage:r,rawStart:a,rawEnd:o}),t=Math.max(t,a,o)}let n=t>1.0001?100:1,s=[];for(let{rawStage:r,rawStart:a,rawEnd:o}of e){let l=Hi(a/n),c=Hi(o/n);c<l&&(c=l);let h=_n(r.id)||"stage-"+(s.length+1);s.push({id:h,label:_n(r.label)||Gd[h]||h,start:l,end:c,description:_n(r.description),nodeIds:Array.isArray(r.nodeIds)?r.nodeIds.map(f=>_n(f)).filter(Boolean):[]})}return s.sort((r,a)=>r.start-a.start||r.end-a.end),s}function Wi(i){let e=i&&typeof i=="object"?i:null;if(!e||!Array.isArray(e.nodes))return null;let t=[];for(let p=0;p<e.nodes.length;p+=1){let _=Zd(e.nodes[p],p);_&&t.push(_)}if(t.length===0)return null;let n=new Map;for(let p of t)n.has(p.id)||n.set(p.id,p);for(let p of t)p.parentId&&n.has(p.parentId)&&n.get(p.parentId)!==p&&(p.parentIndex=t.indexOf(n.get(p.parentId)));let s=[],r=new Set,a=new Set,o=p=>{!p||r.has(p)||a.has(p)||(a.add(p),p.parentIndex>=0&&o(t[p.parentIndex]),a.delete(p),r.add(p),s.push(p))};for(let p of t)o(p);for(let p of t)r.has(p)||s.push(p);let l=Jd(e.stages);l.length===0&&l.push({id:"fold",label:"整体折合",start:0,end:1,description:"按目标角度同步折合。",nodeIds:s.map(p=>p.id)});let c=new Map(s.map((p,_)=>[p,_]));for(let p=0;p<s.length;p+=1){let _=s[p];_.index=p,_.parentIndex=_.parentId?c.get(n.get(_.parentId))??-1:-1;let g=l.find(m=>m.id===_.stage)||null;g||(g=l.find(m=>m.nodeIds.includes(_.id))||null),_.stageRef=g,_.stageName=g?g.label:"整体折合"}let h=Kd(s,nl()),f=e.foldedBBox&&typeof e.foldedBBox=="object"?e.foldedBBox:null,d=f?Dr(f.min):null,u=f?Dr(f.max):null;return{nodes:s,stages:l,flatBounds:h,declaredFoldedBounds:d&&u?{min:d,max:u}:null,notes:Array.isArray(e.notes)?e.notes.map(p=>_n(p)).filter(Boolean):[]}}function $d(i,e){if(!i)return 0;if(!i.stageRef)return i.targetDeg*qc(e);let t=i.stageRef;return t.end-t.start<1e-6?e>=t.start?i.targetDeg:0:i.targetDeg*qc((e-t.start)/(t.end-t.start))}function Cs(i,e){let t=Hi(Si(e,0)),n=new Array(i.nodes.length);for(let s=0;s<i.nodes.length;s+=1){let r=i.nodes[s],a=r.parentIndex>=0?n[r.parentIndex]:nl();if(!r.hinge){n[s]=a;continue}let o=qd(r.hinge.origin,r.hinge.axis,$d(r,t));n[s]=Wd(a,o)}return n}function Kd(i,e){let t=[1/0,1/0,1/0],n=[-1/0,-1/0,-1/0],s=!1;for(let r of i)for(let a of r.polygon){let o=Ts(e,a);s=!0;for(let l=0;l<3;l+=1)o[l]<t[l]&&(t[l]=o[l]),o[l]>n[l]&&(n[l]=o[l])}return s?{min:t,max:n}:{min:[-1,-1,-1],max:[1,1,1]}}function Ur(i,e=8){let t=[1/0,1/0,1/0],n=[-1/0,-1/0,-1/0];if(!i||i.nodes.length===0)return{min:[-1,-1,-1],max:[1,1,1],center:[0,0,0],size:[2,2,2],radius:1};for(let o=0;o<=e;o+=1){let l=o/e,c=Cs(i,l);for(let h=0;h<i.nodes.length;h+=1){let f=i.nodes[h];for(let d of f.polygon){let u=Ts(c[h],d);for(let p=0;p<3;p+=1)u[p]<t[p]&&(t[p]=u[p]),u[p]>n[p]&&(n[p]=u[p])}}}let s=[(t[0]+n[0])/2,(t[1]+n[1])/2,(t[2]+n[2])/2],r=[n[0]-t[0],n[1]-t[1],n[2]-t[2]],a=Math.max(1,Math.hypot(r[0],r[1],r[2])/2);return{min:t,max:n,center:s,size:r,radius:a}}function Fr(i,e){let t=Hi(Si(e,0)),n=i.stages,s=-1;for(let a=0;a<n.length;a+=1){let o=n[a];if(t>=o.start&&t<o.end){s=a;break}}return s<0&&t>=n[n.length-1].end&&(s=n.length-1),{rows:n.map((a,o)=>{let l=a.end-a.start<1e-6?t>=a.start?1:0:(t-a.start)/(a.end-a.start),c=o===s?"active":t>=a.end?"done":"pending";return{id:a.id,label:a.label,description:a.description,start:a.start,end:a.end,progress:Hi(l),state:c,nodeCount:a.nodeIds.length}}),activeIndex:s}}function Or(i,e){let t=i.stages.find(n=>n.id===e);return t?t.end:1}function Qd(i){let e=0;for(let t=0;t<i.length;t+=1){let n=i[t],s=i[(t+1)%i.length];e+=n[0]*s[1]-s[0]*n[1]}return e/2}function jd(i,e,t,n){let s=(i[0]-t[0])*(e[1]-t[1])-(e[0]-t[0])*(i[1]-t[1]),r=(i[0]-n[0])*(t[1]-n[1])-(t[0]-n[0])*(i[1]-n[1]),a=(i[0]-e[0])*(n[1]-e[1])-(n[0]-e[0])*(i[1]-e[1]),o=s<0||r<0||a<0,l=s>0||r>0||a>0;return!(o&&l)}function Yc(i){let e=[];for(let o of i){let l=Number(o[0])||0,c=Number(o[1])||0,h=e[e.length-1];h&&Math.abs(h[0]-l)<1e-6&&Math.abs(h[1]-c)<1e-6||e.push([l,c])}if(e.length>2){let o=e[0],l=e[e.length-1];Math.abs(o[0]-l[0])<1e-6&&Math.abs(o[1]-l[1])<1e-6&&e.pop()}let t=e.length;if(t<3)return[];if(t===3)return[[0,1,2]];let n=Qd(e)>=0,s=[];for(let o=0;o<t;o+=1)s.push(n?o:t-1-o);let r=[],a=t*t;for(;s.length>3&&a>0;){a-=1;let o=!1;for(let l=0;l<s.length;l+=1){let c=s[(l+s.length-1)%s.length],h=s[l],f=s[(l+1)%s.length],d=e[c],u=e[h],p=e[f];if((u[0]-d[0])*(p[1]-d[1])-(u[1]-d[1])*(p[0]-d[0])<=1e-6)continue;let g=!1;for(let m of s)if(!(m===c||m===h||m===f)&&jd(e[m],d,u,p)){g=!0;break}if(!g){r.push([c,h,f]),s.splice(l,1),o=!0;break}}if(!o)break}return s.length===3&&r.push([s[0],s[1],s[2]]),r}function Zc(i,e){let t=[1/0,1/0,1/0],n=[-1/0,-1/0,-1/0];for(let s=0;s<i.nodes.length;s+=1){let r=i.nodes[s];for(let a of r.polygon){let o=Ts(e[s],a);for(let l=0;l<3;l+=1)o[l]<t[l]&&(t[l]=o[l]),o[l]>n[l]&&(n[l]=o[l])}}return t[0]===1/0?{min:[-1,-1,-1],max:[1,1,1]}:{min:t,max:n}}var ef={panel:"#c9d7e8",glue:"#e4cfa8",dust:"#b7d3c4",tuck:"#b9c9e8",lip:"#d7c3e2",major:"#b9c9e8",minor:"#c8dccf"};function Jc(i,e){if(i&&i.color&&/^#[0-9a-fA-F]{3,8}$/.test(i.color))return i.color;let t=e||ef;return t[i&&i.kind]||t.panel}var $c="planb-pack/scene/v1",il=["high","medium","low"],tf={high:"高",medium:"中",low:"低"},nf={cut:"刀线",crease:"压痕",perf:"齿线",bleed:"出血",glue:"粘口"},sf={offset:"胶印",digital:"数字印刷",flexo:"柔性版印刷"};var wn=class extends Error{constructor(e,t="",n="invalid"){super(e),this.name="PackSceneError",this.hint=t,this.code=n}};function Te(i){return i&&typeof i=="object"&&!Array.isArray(i)?i:{}}function _t(i){return Array.isArray(i)?i:[]}function $(i,e=""){return typeof i=="string"&&i.trim()?i.trim():e}function B(i,e=0){let t=Number(i);return Number.isFinite(t)?t:e}function hn(i,e=!1){return typeof i=="boolean"?i:e}function sl(i,e,t){return i<e?e:i>t?t:i}function Ot(i){return _t(i).map(e=>typeof e=="string"?e.trim():"").filter(Boolean)}function Kc(i){let e=$(i);return/^#[0-9a-fA-F]{3,8}$/.test(e)?e:""}function rf(i){let e=[];for(let t of _t(i)){if(!Array.isArray(t)||t.length<2)continue;let n=Number(t[0]),s=Number(t[1]);!Number.isFinite(n)||!Number.isFinite(s)||e.push([n,s])}return e.length>=2?e:[]}function Xi(i){let e=rf(i);return e.length>=2?e:[]}function it(i,e=0){let t=Number(i);return Number.isFinite(t)?t.toLocaleString("en-US",{minimumFractionDigits:e,maximumFractionDigits:e}):"—"}function ot(i,e=1){let t=Number(i);return Number.isFinite(t)?it(t,e)+" mm":"—"}function wi(i,e,t){return[i,e,t].every(n=>Number.isFinite(Number(n))&&Number(n)>0)?it(i,0)+" × "+it(e,0)+" × "+it(t,0)+" mm":"—"}function Zt(i,e=2){let t=Number(i);return Number.isFinite(t)?"¥ "+it(t,e):"—"}function un(i,e=1){let t=Number(i);return Number.isFinite(t)?it(t,e)+"%":"—"}function Qc(i){let e=Number(i);return Number.isFinite(e)?it(e,e!==0&&Math.abs(e)<1?3:2)+" m²":"—"}function jc(i){let e=Number(i);return Number.isFinite(e)?e>1e4?it(e/100,1)+" cm²":it(e,0)+" mm²":"—"}function En(i){let e=Number(i);return!Number.isFinite(e)||e<=0?"—":it(e,0)+" 张"}function rl(i){let e=Number(i);return Number.isFinite(e)?it(e,1)+" h":"—"}function al(i){let e=Number(i);return!Number.isFinite(e)||e<=0?"—":it(e,0)+" 天"}function eh(i){let e=$(i);if(!e)return"—";let t=new Date(e);if(Number.isNaN(t.getTime()))return e;let n=s=>String(s).padStart(2,"0");return t.getFullYear()+"-"+n(t.getMonth()+1)+"-"+n(t.getDate())+" "+n(t.getHours())+":"+n(t.getMinutes())}function th(i){return tf[i]||"中"}function af(i,e){return sf[i]||$(e)||"—"}function of(i){let e=Te(i),t=_t(e.paths).map(d=>{let u=Te(d),p=Xi(u.points);return p.length<2?null:{points:p,kind:nf[$(u.kind)]?$(u.kind):"cut",label:$(u.label)}}).filter(Boolean),n=_t(e.labels).map(d=>{let u=Te(d),p=$(u.text);return p?{x:B(u.x),y:B(u.y),text:p,size:sl(B(u.size,3),1,40),weight:sl(B(u.weight,400),100,700),anchor:$(u.anchor,"middle")}:null}).filter(Boolean),s=_t(e.dims).map(d=>{let u=Te(d),p=$(u.text);return p?{x1:B(u.x1),y1:B(u.y1),x2:B(u.x2),y2:B(u.y2),offset:B(u.offset),text:p,orientation:u.orientation==="v"?"v":"h"}:null}).filter(Boolean),r=Xi(e.bleedOutline),a=B(e.widthMm),o=B(e.heightMm),l=B(e.minX),c=B(e.minY),h=Te(e.metrics),f=_t(e.processLayers).map((d,u)=>{let p=Te(d),_=_t(p.paths).map(g=>{let m=Te(g),S=Xi(m.points);return S.length<2?null:{points:S,closed:hn(m.closed),filled:hn(m.filled)}}).filter(Boolean);return _.length===0?null:{id:$(p.id,"process-"+(u+1)),kind:$(p.kind,"other"),name:$(p.name,$(p.kind,"工艺")),color:Kc(p.color)||"#5f6f82",paths:_}}).filter(Boolean);return{widthMm:a,heightMm:o,minX:l,minY:c,paths:t,processLayers:f,outerContour:Xi(e.outerContour),holes:_t(e.holes).map(d=>Xi(d)).filter(d=>d.length>=3),labels:n,dims:s,bleedOutline:r,metrics:{dielineAreaMm2:B(h.dielineAreaMm2),boardAreaMm2:B(h.boardAreaMm2),printableAreaMm2:B(h.printableAreaMm2),glueAreaMm2:B(h.glueAreaMm2),panelCount:B(h.panelCount)}}}function lf(i){let e=Te(i),t=_t(e.nodes).map((o,l)=>{let c=Te(o),h=Xi(c.polygon);if(h.length<3)return null;let f=Te(c.hinge),d=_t(f.origin).length>=3?[B(f.origin[0]),B(f.origin[1]),B(f.origin[2])]:null,u=_t(f.axis).length>=3?[B(f.axis[0]),B(f.axis[1]),B(f.axis[2])]:null,p=d&&u&&Math.abs(u[0])+Math.abs(u[1])+Math.abs(u[2])>0;return{id:$(c.id,"node-"+(l+1)),name:$(c.name,$(c.id,"节点 "+(l+1))),parentId:c.parentId==null?null:$(c.parentId)||null,kind:$(c.kind,"panel"),role:$(c.role),polygon:h,hinge:p?{origin:d,axis:u}:null,targetDeg:B(c.targetDeg),stage:$(c.stage),color:Kc(c.color),opacity:sl(B(c.opacity,1),.05,1)}}).filter(Boolean),n=_t(e.stages).map((o,l)=>{let c=Te(o),h=B(c.start,0),f=B(c.end,1);return f<h&&(f=h),{id:$(c.id,"stage-"+(l+1)),label:$(c.label),start:h,end:f,description:$(c.description),nodeIds:Ot(c.nodeIds)}}),s=Te(e.foldedBBox),r=_t(s.min).length>=3?[B(s.min[0]),B(s.min[1]),B(s.min[2])]:null,a=_t(s.max).length>=3?[B(s.max[0]),B(s.max[1]),B(s.max[2])]:null;return{nodes:t,stages:n,foldedBBox:r&&a?{min:r,max:a}:null,notes:Ot(e.notes)}}function cf(i){let e=Te(i),t=_t(e.vertices).map(s=>{if(!Array.isArray(s)||s.length<3)return null;let r=Number(s[0]),a=Number(s[1]),o=Number(s[2]);return Number.isFinite(r)&&Number.isFinite(a)&&Number.isFinite(o)?[r,a,o]:null}).filter(Boolean),n=_t(e.faces).map(s=>Array.isArray(s)?s.map(r=>Number(r)).filter(r=>Number.isInteger(r)&&r>=0&&r<t.length):[]).filter(s=>s.length>=3);return{vertices:t,faces:n,bbox:Te(e.bbox),triangleCount:B(e.triangleCount,Math.max(0,n.length)),vertexCount:B(e.vertexCount,t.length)}}function hf(i){let e=Te(i),t=Te(e.dimensions),n=Te(e.metrics);return{style:$(e.style),styleName:$(e.styleName),styleCode:$(e.styleCode),family:$(e.family),closure:$(e.closure),tuck:$(e.tuck),dimensions:{lengthMm:B(t.lengthMm),widthMm:B(t.widthMm),depthMm:B(t.depthMm),boardThicknessMm:B(t.boardThicknessMm),innerLengthMm:B(t.innerLengthMm),innerWidthMm:B(t.innerWidthMm),innerDepthMm:B(t.innerDepthMm),outerEnvelopeMm:Te(t.outerEnvelopeMm),sizeBasis:$(t.sizeBasis,"outside"),inputLengthMm:B(t.inputLengthMm),inputWidthMm:B(t.inputWidthMm),inputDepthMm:B(t.inputDepthMm)},board:Te(e.board),structure:(()=>{let s=Te(e.structure);if(!s.id)return null;let r=Te(s.params);return{id:$(s.id),name:$(s.name),code:$(s.code),standard:$(s.standard),dimensionBasis:$(s.dimensionBasis,"outside"),source:$(s.source),version:$(s.version),params:Object.fromEntries(Object.entries(r).filter(([,a])=>typeof a=="number")),notes:Ot(s.notes),warnings:Ot(s.warnings),reference:Te(s.reference)}})(),flat:of(e.flat),fold:lf(e.fold),mesh:cf(e.mesh),metrics:n}}function uf(i){return _t(i).map((e,t)=>{let n=Te(e),s=B(n.xMm),r=B(n.yMm);return{index:B(n.index,t),row:B(n.row),col:B(n.col),xMm:s,yMm:r,rotated:hn(n.rotated),rotationDeg:B(n.rotationDeg,hn(n.rotated)?90:0),localMinX:B(n.localMinX,0),localMinY:B(n.localMinY,0)}}).filter(e=>Number.isFinite(e.xMm)&&Number.isFinite(e.yMm))}function df(i){let e=Te(i),t=Te(e.parent),n=Te(e.printSheet),s=Te(e.margins),r=Te(e.marks),a=Te(e.cutPlan),o=_t(e.candidates).map(c=>{let h=Te(c),f=$(h.id);return f?{id:f,name:$(h.name,f),ups:B(h.ups),utilizationPct:B(h.utilizationPct),sheets:B(h.sheets),grainOk:hn(h.grainOk,!0)}:null}).filter(Boolean),l=_t(a.openingCuts).map(c=>{let h=Te(c);return{direction:h.direction==="h"?"h":"v",positionMm:B(h.positionMm),note:$(h.note)}});return{parent:{id:$(t.id),name:$(t.name),widthMm:B(t.widthMm),heightMm:B(t.heightMm),grainAxis:$(t.grainAxis)},printSheet:{id:$(n.id),name:$(n.name),widthMm:B(n.widthMm),heightMm:B(n.heightMm),cols:B(n.cols,1),rows:B(n.rows,1),cuts:B(n.cuts)},piecesPerParent:B(e.piecesPerParent),pieceWidthMm:B(e.pieceWidthMm),pieceHeightMm:B(e.pieceHeightMm),dielineWidthMm:B(e.dielineWidthMm),dielineHeightMm:B(e.dielineHeightMm),layout:$(e.layout,"rect"),layoutLabel:$(e.layoutLabel,"矩形拼版"),nestMeta:Te(e.nestMeta),cols:B(e.cols),rows:B(e.rows),ups:B(e.ups),rotated:hn(e.rotated),grainOk:hn(e.grainOk,!0),grainNote:$(e.grainNote),utilizationPct:B(e.utilizationPct),sheetAreaM2:B(e.sheetAreaM2),pieceAreaM2:B(e.pieceAreaM2),sheetsRequired:B(e.sheetsRequired),grossSheets:B(e.grossSheets),spoilagePct:B(e.spoilagePct),placements:uf(e.placements),layoutValidation:(()=>{let c=Te(e.layoutValidation);return{ok:hn(c.ok,!0),checked:B(c.checked),overlaps:_t(c.overlaps).map(h=>({a:B(Te(h).a),b:B(Te(h).b)})),outOfBounds:_t(c.outOfBounds).map(h=>({index:B(Te(h).index)}))}})(),margins:{leftMm:B(s.leftMm),rightMm:B(s.rightMm),topMm:B(s.topMm),bottomMm:B(s.bottomMm),gripMm:B(s.gripMm)},marks:{cropMarks:hn(r.cropMarks,!0),registration:hn(r.registration,!0),colorBar:hn(r.colorBar,!0),foldMarks:hn(r.foldMarks,!1),note:$(r.note)},cutPlan:{parentSheets:B(a.parentSheets,B(e.piecesPerParent)),openingCuts:l,instructions:Ot(a.instructions)},candidates:o,warnings:Ot(e.warnings)}}function ff(i){let e=Te(i),t=Te(e.colors),n=Te(e.press),s=Te(e.ink),r=Te(e.makeReady),a=Te(e.run),o=Te(e.artwork),l=_t(e.finishing).map((f,d)=>{let u=Te(f),p=$(u.name);return p?{id:$(u.id,"finishing-"+(d+1)),name:p,unit:$(u.unit,"项"),quantity:B(u.quantity),amountCny:B(u.amountCny),setupCny:B(u.setupCny),note:$(u.note)}:null}).filter(Boolean),c=_t(e.steps).map((f,d)=>{let u=Te(f),p=$(f&&f.name);return p?{seq:B(u.seq,d+1),id:$(u.id,"step-"+(d+1)),name:p,department:$(u.department),description:$(u.description),hours:B(u.hours),quantity:$(u.quantity),note:$(u.note)}:null}).filter(Boolean),h=_t(e.qc).map(f=>{let d=Te(f),u=$(d.name);return u?{id:$(d.id),name:u,criterion:$(d.criterion),method:$(d.method),stage:$(d.stage)}:null}).filter(Boolean);return{method:$(e.method),methodName:$(e.methodName),reason:$(e.reason),colors:{process:B(t.process),spots:Ot(t.spots),total:B(t.total,B(t.process)),plateCount:B(t.plateCount),description:$(t.description)},printSides:B(e.printSides,1),passes:B(e.passes,1),press:{name:$(n.name),speedSheetsPerHour:B(n.speedSheetsPerHour),hourRateCny:B(n.hourRateCny),maxSheetMm:Te(n.maxSheetMm)},ink:{coveragePct:B(s.coveragePct),grams:B(s.grams),costCny:B(s.costCny),note:$(s.note)},makeReady:{sheets:B(r.sheets),hours:B(r.hours),costCny:B(r.costCny)},run:{sheets:B(a.sheets),hours:B(a.hours),costCny:B(a.costCny)},spoilagePct:B(e.spoilagePct),finishing:l,steps:c,qc:h,artwork:{bleedMm:B(o.bleedMm),safeMm:B(o.safeMm),guidelines:Ot(o.guidelines),minLinePt:B(o.minLinePt),barcodeQuietZoneMm:B(o.barcodeQuietZoneMm)},warnings:Ot(e.warnings)}}function pf(i){return _t(i).map((e,t)=>{let n=Te(e),s=$(n.name)||$(n.partName)||$(n.item)||$(n.materialName);return!s&&!$(n.category)?null:{id:$(n.id,"bom-"+(t+1)),category:$(n.category)||$(n.group),name:s||$(n.category),spec:$(n.spec)||$(n.material)||$(n.model),quantity:B(n.quantity,B(n.qty)),unit:$(n.unit),unitPriceCny:B(n.unitPriceCny,B(n.unitPrice)),amountCny:B(n.amountCny,B(n.amount)),note:$(n.note)}}).filter(Boolean)}function mf(i){return _t(i).map((e,t)=>{let n=Te(e),s=$(n.name);return s?{seq:B(n.seq,t+1),id:$(n.id,"process-"+(t+1)),name:s,department:$(n.department),description:$(n.description),hours:B(n.hours,B(n.setupHours)+B(n.runHours)),quantity:$(n.quantity),note:$(n.note)}:null}).filter(Boolean)}function gf(i){return _t(i).map((e,t)=>{let n=Te(e),s=$(n.name);return s?{id:$(n.id,"cost-"+(t+1)),group:$(n.group),name:s,quantity:B(n.quantity),unit:$(n.unit),unitPriceCny:B(n.unitPriceCny),amountCny:B(n.amountCny),note:$(n.note)}:null}).filter(Boolean)}function xf(i){let e=Te(i),t=_t(e.groups).map(s=>{let r=Te(s),a=$(r.name);return a?{id:$(r.id,a),name:a,amountCny:B(r.amountCny),pct:B(r.pct)}:null}).filter(Boolean),n=Te(e.estimateRange);return{currency:$(e.currency,"CNY"),region:$(e.region),regionName:$(e.regionName),quantity:B(e.quantity),lines:gf(e.lines),groups:t,materialCny:B(e.materialCny),printingCny:B(e.printingCny),finishingCny:B(e.finishingCny),toolingCny:B(e.toolingCny),laborCny:B(e.laborCny),packagingCny:B(e.packagingCny),freightCny:B(e.freightCny),managementCny:B(e.managementCny),profitCny:B(e.profitCny),taxCny:B(e.taxCny),totalCny:B(e.totalCny),unitCny:B(e.unitCny),unitExTaxCny:B(e.unitExTaxCny),toolingPerUnitCny:B(e.toolingPerUnitCny),estimateRange:{low:B(n.low),high:B(n.high),confidence:$(n.confidence),note:$(n.note)},terms:Te(e.terms),quoteNo:$(e.quoteNo),assumptions:Ot(e.assumptions),drivers:Ot(e.drivers)}}function vf(i){let e=[];for(let t of _t(i)){let n=Te(t),s=$(n.title)||$(n.name);if(!s)continue;let r=il.includes($(n.severity))?$(n.severity):"medium";e.push({severity:r,code:$(n.code),title:s,detail:$(n.detail),suggestion:$(n.suggestion)})}return e.sort((t,n)=>il.indexOf(t.severity)-il.indexOf(n.severity)),e}function _f(i){return _t(i).map(e=>{let t=Te(e),n=$(t.path);return n?{id:$(t.id,n),label:$(t.label,n.split("/").pop()||n),path:n,format:$(t.format).toLowerCase()}:null}).filter(Boolean)}function yf(i){let e=Te(i);return{style:$(e.style),styleName:$(e.styleName),styleCode:$(e.styleCode),family:$(e.family),boardId:$(e.boardId),boardName:$(e.boardName),boardGsm:B(e.boardGsm),boardThicknessMm:B(e.boardThicknessMm),quantity:B(e.quantity),processColors:B(e.processColors),spotColors:Ot(e.spotColors),colorSummary:$(e.colorSummary),printMethod:$(e.printMethod),printSides:B(e.printSides,1),finishings:Ot(e.finishings),regionName:$(e.regionName),bleedMm:B(e.bleedMm),safeMm:B(e.safeMm),notes:$(e.notes),warnings:Ot(e.warnings)}}function bf(i,e,t,n,s,r){let a=Te(i),o=t.dimensions;return{headline:$(a.headline),styleName:$(a.styleName,t.styleName||e.styleName),styleCode:$(a.styleCode,t.styleCode||e.styleCode),family:$(a.family,t.family||e.family),boardName:$(a.boardName,$(t.board.name)||e.boardName),quantity:B(a.quantity,e.quantity||r.quantity),colorSummary:$(a.colorSummary,e.colorSummary||(s.colors.total?s.colors.total+" 色":"")),printMethod:$(a.printMethod,s.method),printMethodName:$(a.printMethodName,$(s.methodName)||af(s.method||e.printMethod)),methodReason:$(a.methodReason,s.reason),regionName:$(a.regionName,r.regionName||e.regionName),totalCny:B(a.totalCny,r.totalCny),unitCny:B(a.unitCny,r.unitCny),ups:B(a.ups,n.ups),utilizationPct:B(a.utilizationPct,n.utilizationPct),sheets:B(a.sheets,n.grossSheets),leadTimeDays:B(a.leadTimeDays,B(Te(r.terms).deliveryDays)),dimensions:{lengthMm:B(a.lengthMm,o.lengthMm),widthMm:B(a.widthMm,o.widthMm),depthMm:B(a.depthMm,o.depthMm)},finishings:Ot(a.finishings).length>0?Ot(a.finishings):e.finishings}}function Mf(i){let e=Wi(i.box.fold),t={high:0,medium:0,low:0};for(let n of i.risks)t[n.severity]+=1;return{hasFold:!!e,foldNodeCount:e?e.nodes.length:0,stageCount:e?e.stages.length:0,flatPathCount:i.box.flat.paths.length,flatLabelCount:i.box.flat.labels.length,dimCount:i.box.flat.dims.length,placementCount:i.imposition.placements.length,ups:i.imposition.ups,sheets:i.imposition.grossSheets,bomCount:i.bom.length,processCount:i.process.length,printingStepCount:i.printing.steps.length,costLineCount:i.cost.lines.length,riskCount:i.risks.length,riskHigh:t.high,riskMedium:t.medium,riskLow:t.low,artifactCount:i.artifacts.length,hasMesh:i.box.mesh.vertices.length>=3,hasFlat:i.box.flat.paths.length>0,hasImposition:i.imposition.placements.length>0||i.imposition.ups>0}}function nh(i){if(typeof i!="string"||i.trim()==="")throw new wn("方案内容为空","宿主没有返回 .pack 文本；文件可能被移动、超出预览大小上限（2 MB），或路径不可读。","empty");let e=null;try{e=JSON.parse(i)}catch(d){throw new wn("JSON 解析失败："+(d instanceof Error?d.message:String(d)),"请重新生成 .pack 方案文件；如果文件被手工修改过，先确认 JSON 语法完整。","parse")}let t=Te(e);if(Array.isArray(e)||Object.keys(t).length===0)throw new wn("方案不是合法对象","文件内容应为 planb-pack/scene/v1 的 JSON 对象。","schema");let n=$(t.schema);if(n!==$c)throw new wn(n?"方案 schema 不匹配："+n:"方案缺少 schema 字段","这是 .pack 预览，只接受 "+$c+"；请用 planb-pack-print 重新生成方案。","schema");let s=Te(t.box);if(Object.keys(s).length===0)throw new wn("方案缺少盒型结构","box 字段为空；请重新生成 .pack 方案。","schema");let r=hf(s);if(!r.flat.paths.length&&!r.fold.nodes.length&&!r.mesh.vertices.length)throw new wn("方案缺少可渲染的几何数据","box 里没有 flat 刀模路径、fold 折叠树或 mesh 网格；请用 pack_3d_export / pack_2d_export 重新生成。","schema");let a=df(t.imposition),o=ff(t.printing),l=xf(t.cost),c=yf(t.spec),h=bf(t.summary,c,r,a,o,l),f={svgAnalysis:(()=>{let d=Te(t.svgAnalysis);return d.schema?{schema:$(d.schema),verdict:$(d.verdict),bbox:Te(d.bbox),cutLengthMm:B(d.cutLengthMm),creaseLengthMm:B(d.creaseLengthMm),materialAreaMm2:B(d.materialAreaMm2),pathCount:B(d.pathCount),holes:B(d.holes),outerClosed:hn(d.outerClosed),layers:_t(d.layers).map(u=>({kind:$(Te(u).kind),name:$(Te(u).name),pathCount:B(Te(u).pathCount),color:$(Te(u).color)})),processes:_t(d.processes).map(u=>({kind:$(Te(u).kind),name:$(Te(u).name),pathCount:B(Te(u).pathCount),color:$(Te(u).color)})),findings:_t(d.findings).map(u=>({severity:$(Te(u).severity,"low"),code:$(Te(u).code),title:$(Te(u).title),detail:$(Te(u).detail),suggestion:$(Te(u).suggestion)})),warnings:Ot(d.warnings)}:null})(),sourceSvg:$(t.sourceSvg),schema:n,version:$(t.version),id:$(t.id),name:$(t.name,"包装印刷方案"),generatedAt:$(t.generatedAt),summary:h,spec:c,box:r,imposition:a,printing:o,bom:pf(t.bom),cost:l,process:mf(t.process),risks:vf(t.risks),assumptions:Ot(t.assumptions),warnings:Ot(t.warnings),boundaries:Ot(t.boundaries),artifacts:_f(t.artifacts),exportGuide:Te(t.exportGuide)};return f.stats=Mf(f),f}function ol(i){return i==="high"?"is-high":i==="low"?"is-low":"is-medium"}function ih(i){return i==="h"?"横向":"纵向"}var md=Tt("react");var ht=Tt("react");var Fh=0,Xl=1,Oh=2;var Li=1,Bh=2,_s=3,xi=0,an=1,Mn=2,ki=0,ys=1,ql=2,Yl=3,Zl=4,zh=5;var Di=100,Vh=101,Gh=102,Hh=103,Wh=104,Xh=200,qh=201,Yh=202,Zh=203,Jl=204,$l=205,Jh=206,$h=207,Kh=208,Qh=209,jh=210,eu=211,tu=212,nu=213,iu=214,ma=0,ga=1,xa=2,as=3,va=4,_a=5,ya=6,ba=7,Kl=0,su=1,ru=2,Vn=0,Ql=1,jl=2,ec=3,xr=4,tc=5,nc=6,ic=7;var sc=300,Ui=301,bs=302,no=303,io=304,Ma=1e3,Dn=1001,Sa=1002,qt=1003,au=1004;var vr=1005;var rn=1006,so=1007;var ni=1008;var cn=1009,rc=1010,ac=1011,Ms=1012,ro=1013,Pn=1014,In=1015,Nn=1016,ao=1017,oo=1018,Fi=1020,oc=35902,lc=35899,cc=1021,hc=1022,Ln=1023,jn=1026,ii=1027,uc=1028,lo=1029,vi=1030,co=1031;var ho=1033,_r=33776,yr=33777,br=33778,Mr=33779,uo=35840,fo=35841,po=35842,mo=35843,go=36196,xo=37492,vo=37496,_o=37488,yo=37489,Sr=37490,bo=37491,Mo=37808,So=37809,wo=37810,Eo=37811,Ao=37812,To=37813,Co=37814,Ro=37815,Po=37816,Io=37817,No=37818,Lo=37819,ko=37820,Do=37821,Uo=36492,Fo=36494,Oo=36495,Bo=36283,zo=36284,wr=36285,Vo=36286;var Os=2300,wa=2301,da=2302,kl=2303,Dl=2400,Ul=2401,Fl=2402;var ou=3200;var Go=0,lu=1,si="",nn="srgb",Bs="srgb-linear",zs="linear",Mt="srgb";var fa=7680;var cu=519,hu=512,uu=513,du=514,dc=515,fu=516,pu=517,fc=518,pc=519,mu=35044;var mc="300 es",bn=2e3,os=2001;function Sf(i){for(let e=i.length-1;e>=0;--e)if(i[e]>=65535)return!0;return!1}function wf(i){return ArrayBuffer.isView(i)&&!(i instanceof DataView)}function Vs(i){return document.createElementNS("http://www.w3.org/1999/xhtml",i)}function gu(){let i=Vs("canvas");return i.style.display="block",i}var sh={},ls=null;function gc(...i){let e="THREE."+i.shift();ls?ls("log",e,...i):console.log(e,...i)}function xu(i){let e=i[0];if(typeof e=="string"&&e.startsWith("TSL:")){let t=i[1];t&&t.isStackTrace?i[0]+=" "+t.getLocation():i[1]='Stack trace not available. Enable "THREE.Node.captureStackTrace" to capture stack traces.'}return i}function Je(...i){i=xu(i);let e="THREE."+i.shift();if(ls)ls("warn",e,...i);else{let t=i[0];t&&t.isStackTrace?console.warn(t.getError(e)):console.warn(e,...i)}}function Ke(...i){i=xu(i);let e="THREE."+i.shift();if(ls)ls("error",e,...i);else{let t=i[0];t&&t.isStackTrace?console.error(t.getError(e)):console.error(e,...i)}}function Ds(...i){let e=i.join(" ");e in sh||(sh[e]=!0,Je(...i))}function vu(i,e,t){return new Promise(function(n,s){function r(){switch(i.clientWaitSync(e,i.SYNC_FLUSH_COMMANDS_BIT,0)){case i.WAIT_FAILED:s();break;case i.TIMEOUT_EXPIRED:setTimeout(r,t);break;default:n()}}setTimeout(r,t)})}var _u={[ma]:ma,[xa]:ya,[va]:va,[as]:_a,[ga]:ga,[ya]:xa,[ba]:ba,[_a]:as},Fn=class{addEventListener(e,t){this._listeners===void 0&&(this._listeners={});let n=this._listeners;n[e]===void 0&&(n[e]=[]),n[e].indexOf(t)===-1&&n[e].push(t)}hasEventListener(e,t){let n=this._listeners;return n===void 0?!1:n[e]!==void 0&&n[e].indexOf(t)!==-1}removeEventListener(e,t){let n=this._listeners;if(n===void 0)return;let s=n[e];if(s!==void 0){let r=s.indexOf(t);r!==-1&&s.splice(r,1)}}dispatchEvent(e){let t=this._listeners;if(t===void 0)return;let n=t[e.type];if(n!==void 0){e.target=this;let s=n.slice(0);for(let r=0,a=s.length;r<a;r++)s[r].call(this,e);e.target=null}}},Qt=["00","01","02","03","04","05","06","07","08","09","0a","0b","0c","0d","0e","0f","10","11","12","13","14","15","16","17","18","19","1a","1b","1c","1d","1e","1f","20","21","22","23","24","25","26","27","28","29","2a","2b","2c","2d","2e","2f","30","31","32","33","34","35","36","37","38","39","3a","3b","3c","3d","3e","3f","40","41","42","43","44","45","46","47","48","49","4a","4b","4c","4d","4e","4f","50","51","52","53","54","55","56","57","58","59","5a","5b","5c","5d","5e","5f","60","61","62","63","64","65","66","67","68","69","6a","6b","6c","6d","6e","6f","70","71","72","73","74","75","76","77","78","79","7a","7b","7c","7d","7e","7f","80","81","82","83","84","85","86","87","88","89","8a","8b","8c","8d","8e","8f","90","91","92","93","94","95","96","97","98","99","9a","9b","9c","9d","9e","9f","a0","a1","a2","a3","a4","a5","a6","a7","a8","a9","aa","ab","ac","ad","ae","af","b0","b1","b2","b3","b4","b5","b6","b7","b8","b9","ba","bb","bc","bd","be","bf","c0","c1","c2","c3","c4","c5","c6","c7","c8","c9","ca","cb","cc","cd","ce","cf","d0","d1","d2","d3","d4","d5","d6","d7","d8","d9","da","db","dc","dd","de","df","e0","e1","e2","e3","e4","e5","e6","e7","e8","e9","ea","eb","ec","ed","ee","ef","f0","f1","f2","f3","f4","f5","f6","f7","f8","f9","fa","fb","fc","fd","fe","ff"];var pa=Math.PI/180,Ea=180/Math.PI;function Ss(){let i=Math.random()*4294967295|0,e=Math.random()*4294967295|0,t=Math.random()*4294967295|0,n=Math.random()*4294967295|0;return(Qt[i&255]+Qt[i>>8&255]+Qt[i>>16&255]+Qt[i>>24&255]+"-"+Qt[e&255]+Qt[e>>8&255]+"-"+Qt[e>>16&15|64]+Qt[e>>24&255]+"-"+Qt[t&63|128]+Qt[t>>8&255]+"-"+Qt[t>>16&255]+Qt[t>>24&255]+Qt[n&255]+Qt[n>>8&255]+Qt[n>>16&255]+Qt[n>>24&255]).toLowerCase()}function ft(i,e,t){return Math.max(e,Math.min(t,i))}function Ef(i,e){return(i%e+e)%e}function ll(i,e,t){return(1-t)*i+t*e}function yu(i){return Math.pow(2,Math.floor(Math.log(i)/Math.LN2))}function xc(i){switch(i.constructor){case Uint32Array:return 4294967295;case Uint16Array:return 65535;case Uint8Array:case Uint8ClampedArray:return 255;case Int32Array:return 2147483647;case Int16Array:return 32767;case Int8Array:return 127;default:return}}function Af(i,e){if(e.constructor===Float32Array)return i;let t=xc(e);if(t===void 0)throw new Error("THREE.MathUtils: Invalid component type.");return Math.max(i/t,-1)}function Tf(i,e){if(e.constructor===Float32Array)return i;let t=xc(e);if(t===void 0)throw new Error("THREE.MathUtils: Invalid component type.");return Math.round(i*t)}var Ce=class{static{this.prototype.isVector2=!0}constructor(e=0,t=0){this.x=e,this.y=t}get width(){return this.x}set width(e){this.x=e}get height(){return this.y}set height(e){this.y=e}set(e,t){return this.x=e,this.y=t,this}setScalar(e){return this.x=e,this.y=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;default:throw new Error("THREE.Vector2: index is out of range: "+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;default:throw new Error("THREE.Vector2: index is out of range: "+e)}}clone(){return new this.constructor(this.x,this.y)}copy(e){return this.x=e.x,this.y=e.y,this}add(e){return this.x+=e.x,this.y+=e.y,this}addScalar(e){return this.x+=e,this.y+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this}subScalar(e){return this.x-=e,this.y-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this}multiply(e){return this.x*=e.x,this.y*=e.y,this}multiplyScalar(e){return this.x*=e,this.y*=e,this}divide(e){return this.x/=e.x,this.y/=e.y,this}divideScalar(e){return this.multiplyScalar(1/e)}applyMatrix3(e){let t=this.x,n=this.y,s=e.elements;return this.x=s[0]*t+s[3]*n+s[6],this.y=s[1]*t+s[4]*n+s[7],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this}clamp(e,t){return this.x=ft(this.x,e.x,t.x),this.y=ft(this.y,e.y,t.y),this}clampScalar(e,t){return this.x=ft(this.x,e,t),this.y=ft(this.y,e,t),this}clampLength(e,t){let n=this.length();return this.divideScalar(n||1).multiplyScalar(ft(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this}negate(){return this.x=-this.x,this.y=-this.y,this}dot(e){return this.x*e.x+this.y*e.y}cross(e){return this.x*e.y-this.y*e.x}lengthSq(){return this.x*this.x+this.y*this.y}length(){return Math.sqrt(this.x*this.x+this.y*this.y)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)}normalize(){return this.divideScalar(this.length()||1)}angle(){return Math.atan2(-this.y,-this.x)+Math.PI}angleTo(e){let t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;let n=this.dot(e)/t;return Math.acos(ft(n,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){let t=this.x-e.x,n=this.y-e.y;return t*t+n*n}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this}equals(e){return e.x===this.x&&e.y===this.y}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this}rotateAround(e,t){let n=Math.cos(t),s=Math.sin(t),r=this.x-e.x,a=this.y-e.y;return this.x=r*n-a*s+e.x,this.y=r*s+a*n+e.y,this}random(){return this.x=Math.random(),this.y=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y}},On=class{constructor(e=0,t=0,n=0,s=1){this.isQuaternion=!0,this._x=e,this._y=t,this._z=n,this._w=s}static slerpFlat(e,t,n,s,r,a,o){let l=n[s+0],c=n[s+1],h=n[s+2],f=n[s+3],d=r[a+0],u=r[a+1],p=r[a+2],_=r[a+3];if(f!==_||l!==d||c!==u||h!==p){let g=l*d+c*u+h*p+f*_;g<0&&(d=-d,u=-u,p=-p,_=-_,g=-g);let m=1-o;if(g<.9995){let S=Math.acos(g),A=Math.sin(S);m=Math.sin(m*S)/A,o=Math.sin(o*S)/A,l=l*m+d*o,c=c*m+u*o,h=h*m+p*o,f=f*m+_*o}else{l=l*m+d*o,c=c*m+u*o,h=h*m+p*o,f=f*m+_*o;let S=1/Math.sqrt(l*l+c*c+h*h+f*f);l*=S,c*=S,h*=S,f*=S}}e[t]=l,e[t+1]=c,e[t+2]=h,e[t+3]=f}static multiplyQuaternionsFlat(e,t,n,s,r,a){let o=n[s],l=n[s+1],c=n[s+2],h=n[s+3],f=r[a],d=r[a+1],u=r[a+2],p=r[a+3];return e[t]=o*p+h*f+l*u-c*d,e[t+1]=l*p+h*d+c*f-o*u,e[t+2]=c*p+h*u+o*d-l*f,e[t+3]=h*p-o*f-l*d-c*u,e}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get w(){return this._w}set w(e){this._w=e,this._onChangeCallback()}set(e,t,n,s){return this._x=e,this._y=t,this._z=n,this._w=s,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._w)}copy(e){return this._x=e.x,this._y=e.y,this._z=e.z,this._w=e.w,this._onChangeCallback(),this}setFromEuler(e,t=!0){let n=e._x,s=e._y,r=e._z,a=e._order,o=Math.cos,l=Math.sin,c=o(n/2),h=o(s/2),f=o(r/2),d=l(n/2),u=l(s/2),p=l(r/2);switch(a){case"XYZ":this._x=d*h*f+c*u*p,this._y=c*u*f-d*h*p,this._z=c*h*p+d*u*f,this._w=c*h*f-d*u*p;break;case"YXZ":this._x=d*h*f+c*u*p,this._y=c*u*f-d*h*p,this._z=c*h*p-d*u*f,this._w=c*h*f+d*u*p;break;case"ZXY":this._x=d*h*f-c*u*p,this._y=c*u*f+d*h*p,this._z=c*h*p+d*u*f,this._w=c*h*f-d*u*p;break;case"ZYX":this._x=d*h*f-c*u*p,this._y=c*u*f+d*h*p,this._z=c*h*p-d*u*f,this._w=c*h*f+d*u*p;break;case"YZX":this._x=d*h*f+c*u*p,this._y=c*u*f+d*h*p,this._z=c*h*p-d*u*f,this._w=c*h*f-d*u*p;break;case"XZY":this._x=d*h*f-c*u*p,this._y=c*u*f-d*h*p,this._z=c*h*p+d*u*f,this._w=c*h*f+d*u*p;break;default:Je("Quaternion: .setFromEuler() encountered an unknown order: "+a)}return t===!0&&this._onChangeCallback(),this}setFromAxisAngle(e,t){let n=t/2,s=Math.sin(n);return this._x=e.x*s,this._y=e.y*s,this._z=e.z*s,this._w=Math.cos(n),this._onChangeCallback(),this}setFromRotationMatrix(e){let t=e.elements,n=t[0],s=t[4],r=t[8],a=t[1],o=t[5],l=t[9],c=t[2],h=t[6],f=t[10],d=n+o+f;if(d>0){let u=.5/Math.sqrt(d+1);this._w=.25/u,this._x=(h-l)*u,this._y=(r-c)*u,this._z=(a-s)*u}else if(n>o&&n>f){let u=2*Math.sqrt(1+n-o-f);this._w=(h-l)/u,this._x=.25*u,this._y=(s+a)/u,this._z=(r+c)/u}else if(o>f){let u=2*Math.sqrt(1+o-n-f);this._w=(r-c)/u,this._x=(s+a)/u,this._y=.25*u,this._z=(l+h)/u}else{let u=2*Math.sqrt(1+f-n-o);this._w=(a-s)/u,this._x=(r+c)/u,this._y=(l+h)/u,this._z=.25*u}return this._onChangeCallback(),this}setFromUnitVectors(e,t){let n=e.dot(t)+1;return n<1e-8?(n=0,Math.abs(e.x)>Math.abs(e.z)?(this._x=-e.y,this._y=e.x,this._z=0,this._w=n):(this._x=0,this._y=-e.z,this._z=e.y,this._w=n)):(this._x=e.y*t.z-e.z*t.y,this._y=e.z*t.x-e.x*t.z,this._z=e.x*t.y-e.y*t.x,this._w=n),this.normalize()}angleTo(e){return 2*Math.acos(Math.abs(ft(this.dot(e),-1,1)))}rotateTowards(e,t){let n=this.angleTo(e);if(n===0)return this;let s=Math.min(1,t/n);return this.slerp(e,s),this}identity(){return this.set(0,0,0,1)}invert(){return this.conjugate()}conjugate(){return this._x*=-1,this._y*=-1,this._z*=-1,this._onChangeCallback(),this}dot(e){return this._x*e._x+this._y*e._y+this._z*e._z+this._w*e._w}lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}length(){return Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}normalize(){let e=this.length();return e===0?(this._x=0,this._y=0,this._z=0,this._w=1):(e=1/e,this._x=this._x*e,this._y=this._y*e,this._z=this._z*e,this._w=this._w*e),this._onChangeCallback(),this}multiply(e){return this.multiplyQuaternions(this,e)}premultiply(e){return this.multiplyQuaternions(e,this)}multiplyQuaternions(e,t){let n=e._x,s=e._y,r=e._z,a=e._w,o=t._x,l=t._y,c=t._z,h=t._w;return this._x=n*h+a*o+s*c-r*l,this._y=s*h+a*l+r*o-n*c,this._z=r*h+a*c+n*l-s*o,this._w=a*h-n*o-s*l-r*c,this._onChangeCallback(),this}slerp(e,t){let n=e._x,s=e._y,r=e._z,a=e._w,o=this.dot(e);o<0&&(n=-n,s=-s,r=-r,a=-a,o=-o);let l=1-t;if(o<.9995){let c=Math.acos(o),h=Math.sin(c);l=Math.sin(l*c)/h,t=Math.sin(t*c)/h,this._x=this._x*l+n*t,this._y=this._y*l+s*t,this._z=this._z*l+r*t,this._w=this._w*l+a*t,this._onChangeCallback()}else this._x=this._x*l+n*t,this._y=this._y*l+s*t,this._z=this._z*l+r*t,this._w=this._w*l+a*t,this.normalize();return this}slerpQuaternions(e,t,n){return this.copy(e).slerp(t,n)}random(){let e=2*Math.PI*Math.random(),t=2*Math.PI*Math.random(),n=Math.random(),s=Math.sqrt(1-n),r=Math.sqrt(n);return this.set(s*Math.sin(e),s*Math.cos(e),r*Math.sin(t),r*Math.cos(t))}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._w===this._w}fromArray(e,t=0){return this._x=e[t],this._y=e[t+1],this._z=e[t+2],this._w=e[t+3],this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._w,e}fromBufferAttribute(e,t){return this._x=e.getX(t),this._y=e.getY(t),this._z=e.getZ(t),this._w=e.getW(t),this._onChangeCallback(),this}toJSON(){return this.toArray()}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._w}},F=class{static{this.prototype.isVector3=!0}constructor(e=0,t=0,n=0){this.x=e,this.y=t,this.z=n}set(e,t,n){return n===void 0&&(n=this.z),this.x=e,this.y=t,this.z=n,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;default:throw new Error("THREE.Vector3: index is out of range: "+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;default:throw new Error("THREE.Vector3: index is out of range: "+e)}}clone(){return new this.constructor(this.x,this.y,this.z)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this}multiplyVectors(e,t){return this.x=e.x*t.x,this.y=e.y*t.y,this.z=e.z*t.z,this}applyEuler(e){return this.applyQuaternion(rh.setFromEuler(e))}applyAxisAngle(e,t){return this.applyQuaternion(rh.setFromAxisAngle(e,t))}applyMatrix3(e){let t=this.x,n=this.y,s=this.z,r=e.elements;return this.x=r[0]*t+r[3]*n+r[6]*s,this.y=r[1]*t+r[4]*n+r[7]*s,this.z=r[2]*t+r[5]*n+r[8]*s,this}applyNormalMatrix(e){return this.applyMatrix3(e).normalize()}applyMatrix4(e){let t=this.x,n=this.y,s=this.z,r=e.elements,a=1/(r[3]*t+r[7]*n+r[11]*s+r[15]);return this.x=(r[0]*t+r[4]*n+r[8]*s+r[12])*a,this.y=(r[1]*t+r[5]*n+r[9]*s+r[13])*a,this.z=(r[2]*t+r[6]*n+r[10]*s+r[14])*a,this}applyQuaternion(e){let t=this.x,n=this.y,s=this.z,r=e.x,a=e.y,o=e.z,l=e.w,c=2*(a*s-o*n),h=2*(o*t-r*s),f=2*(r*n-a*t);return this.x=t+l*c+a*f-o*h,this.y=n+l*h+o*c-r*f,this.z=s+l*f+r*h-a*c,this}project(e){return this.applyMatrix4(e.matrixWorldInverse).applyMatrix4(e.projectionMatrix)}unproject(e){return this.applyMatrix4(e.projectionMatrixInverse).applyMatrix4(e.matrixWorld)}transformDirection(e){let t=this.x,n=this.y,s=this.z,r=e.elements;return this.x=r[0]*t+r[4]*n+r[8]*s,this.y=r[1]*t+r[5]*n+r[9]*s,this.z=r[2]*t+r[6]*n+r[10]*s,this.normalize()}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this}divideScalar(e){return this.multiplyScalar(1/e)}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this}clamp(e,t){return this.x=ft(this.x,e.x,t.x),this.y=ft(this.y,e.y,t.y),this.z=ft(this.z,e.z,t.z),this}clampScalar(e,t){return this.x=ft(this.x,e,t),this.y=ft(this.y,e,t),this.z=ft(this.z,e,t),this}clampLength(e,t){let n=this.length();return this.divideScalar(n||1).multiplyScalar(ft(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this.z=e.z+(t.z-e.z)*n,this}cross(e){return this.crossVectors(this,e)}crossVectors(e,t){let n=e.x,s=e.y,r=e.z,a=t.x,o=t.y,l=t.z;return this.x=s*l-r*o,this.y=r*a-n*l,this.z=n*o-s*a,this}projectOnVector(e){let t=e.lengthSq();if(t===0)return this.set(0,0,0);let n=e.dot(this)/t;return this.copy(e).multiplyScalar(n)}projectOnPlane(e){return cl.copy(this).projectOnVector(e),this.sub(cl)}reflect(e){return this.sub(cl.copy(e).multiplyScalar(2*this.dot(e)))}angleTo(e){let t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;let n=this.dot(e)/t;return Math.acos(ft(n,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){let t=this.x-e.x,n=this.y-e.y,s=this.z-e.z;return t*t+n*n+s*s}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)+Math.abs(this.z-e.z)}setFromSpherical(e){return this.setFromSphericalCoords(e.radius,e.phi,e.theta)}setFromSphericalCoords(e,t,n){let s=Math.sin(t)*e;return this.x=s*Math.sin(n),this.y=Math.cos(t)*e,this.z=s*Math.cos(n),this}setFromCylindrical(e){return this.setFromCylindricalCoords(e.radius,e.theta,e.y)}setFromCylindricalCoords(e,t,n){return this.x=e*Math.sin(t),this.y=n,this.z=e*Math.cos(t),this}setFromMatrixPosition(e){let t=e.elements;return this.x=t[12],this.y=t[13],this.z=t[14],this}setFromMatrixScale(e){let t=this.setFromMatrixColumn(e,0).length(),n=this.setFromMatrixColumn(e,1).length(),s=this.setFromMatrixColumn(e,2).length();return this.x=t,this.y=n,this.z=s,this}setFromMatrixColumn(e,t){return this.fromArray(e.elements,t*4)}setFromMatrix3Column(e,t){return this.fromArray(e.elements,t*3)}setFromEuler(e){return this.x=e._x,this.y=e._y,this.z=e._z,this}setFromColor(e){return this.x=e.r,this.y=e.g,this.z=e.b,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this.z=e.getZ(t),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this}randomDirection(){let e=Math.random()*Math.PI*2,t=Math.random()*2-1,n=Math.sqrt(1-t*t);return this.x=n*Math.cos(e),this.y=t,this.z=n*Math.sin(e),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z}},cl=new F,rh=new On,je=class{static{this.prototype.isMatrix3=!0}constructor(e,t,n,s,r,a,o,l,c){this.elements=[1,0,0,0,1,0,0,0,1],e!==void 0&&this.set(e,t,n,s,r,a,o,l,c)}set(e,t,n,s,r,a,o,l,c){let h=this.elements;return h[0]=e,h[1]=s,h[2]=o,h[3]=t,h[4]=r,h[5]=l,h[6]=n,h[7]=a,h[8]=c,this}identity(){return this.set(1,0,0,0,1,0,0,0,1),this}copy(e){let t=this.elements,n=e.elements;return t[0]=n[0],t[1]=n[1],t[2]=n[2],t[3]=n[3],t[4]=n[4],t[5]=n[5],t[6]=n[6],t[7]=n[7],t[8]=n[8],this}extractBasis(e,t,n){return e.setFromMatrix3Column(this,0),t.setFromMatrix3Column(this,1),n.setFromMatrix3Column(this,2),this}setFromMatrix4(e){let t=e.elements;return this.set(t[0],t[4],t[8],t[1],t[5],t[9],t[2],t[6],t[10]),this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){let n=e.elements,s=t.elements,r=this.elements,a=n[0],o=n[3],l=n[6],c=n[1],h=n[4],f=n[7],d=n[2],u=n[5],p=n[8],_=s[0],g=s[3],m=s[6],S=s[1],A=s[4],M=s[7],b=s[2],E=s[5],x=s[8];return r[0]=a*_+o*S+l*b,r[3]=a*g+o*A+l*E,r[6]=a*m+o*M+l*x,r[1]=c*_+h*S+f*b,r[4]=c*g+h*A+f*E,r[7]=c*m+h*M+f*x,r[2]=d*_+u*S+p*b,r[5]=d*g+u*A+p*E,r[8]=d*m+u*M+p*x,this}multiplyScalar(e){let t=this.elements;return t[0]*=e,t[3]*=e,t[6]*=e,t[1]*=e,t[4]*=e,t[7]*=e,t[2]*=e,t[5]*=e,t[8]*=e,this}determinant(){let e=this.elements,t=e[0],n=e[1],s=e[2],r=e[3],a=e[4],o=e[5],l=e[6],c=e[7],h=e[8];return t*a*h-t*o*c-n*r*h+n*o*l+s*r*c-s*a*l}invert(){let e=this.elements,t=e[0],n=e[1],s=e[2],r=e[3],a=e[4],o=e[5],l=e[6],c=e[7],h=e[8],f=h*a-o*c,d=o*l-h*r,u=c*r-a*l,p=t*f+n*d+s*u;if(p===0)return this.set(0,0,0,0,0,0,0,0,0);let _=1/p;return e[0]=f*_,e[1]=(s*c-h*n)*_,e[2]=(o*n-s*a)*_,e[3]=d*_,e[4]=(h*t-s*l)*_,e[5]=(s*r-o*t)*_,e[6]=u*_,e[7]=(n*l-c*t)*_,e[8]=(a*t-n*r)*_,this}transpose(){let e,t=this.elements;return e=t[1],t[1]=t[3],t[3]=e,e=t[2],t[2]=t[6],t[6]=e,e=t[5],t[5]=t[7],t[7]=e,this}getNormalMatrix(e){return this.setFromMatrix4(e).invert().transpose()}transposeIntoArray(e){let t=this.elements;return e[0]=t[0],e[1]=t[3],e[2]=t[6],e[3]=t[1],e[4]=t[4],e[5]=t[7],e[6]=t[2],e[7]=t[5],e[8]=t[8],this}setUvTransform(e,t,n,s,r,a,o){let l=Math.cos(r),c=Math.sin(r);return this.set(n*l,n*c,-n*(l*a+c*o)+a+e,-s*c,s*l,-s*(-c*a+l*o)+o+t,0,0,1),this}scale(e,t){return Ds("Matrix3: .scale() is deprecated. Use .makeScale() instead."),this.premultiply(hl.makeScale(e,t)),this}rotate(e){return Ds("Matrix3: .rotate() is deprecated. Use .makeRotation() instead."),this.premultiply(hl.makeRotation(-e)),this}translate(e,t){return Ds("Matrix3: .translate() is deprecated. Use .makeTranslation() instead."),this.premultiply(hl.makeTranslation(e,t)),this}makeTranslation(e,t){return e.isVector2?this.set(1,0,e.x,0,1,e.y,0,0,1):this.set(1,0,e,0,1,t,0,0,1),this}makeRotation(e){let t=Math.cos(e),n=Math.sin(e);return this.set(t,-n,0,n,t,0,0,0,1),this}makeScale(e,t){return this.set(e,0,0,0,t,0,0,0,1),this}equals(e){let t=this.elements,n=e.elements;for(let s=0;s<9;s++)if(t[s]!==n[s])return!1;return!0}fromArray(e,t=0){for(let n=0;n<9;n++)this.elements[n]=e[n+t];return this}toArray(e=[],t=0){let n=this.elements;return e[t]=n[0],e[t+1]=n[1],e[t+2]=n[2],e[t+3]=n[3],e[t+4]=n[4],e[t+5]=n[5],e[t+6]=n[6],e[t+7]=n[7],e[t+8]=n[8],e}clone(){return new this.constructor().fromArray(this.elements)}},hl=new je,ah=new je().set(.4123908,.3575843,.1804808,.212639,.7151687,.0721923,.0193308,.1191948,.9505322),oh=new je().set(3.2409699,-1.5373832,-.4986108,-.9692436,1.8759675,.0415551,.0556301,-.203977,1.0569715);function Cf(){let i={enabled:!0,workingColorSpace:Bs,spaces:{},convert:function(s,r,a){return this.enabled===!1||r===a||!r||!a||(this.spaces[r].transfer===Mt&&(s.r=Qn(s.r),s.g=Qn(s.g),s.b=Qn(s.b)),this.spaces[r].primaries!==this.spaces[a].primaries&&(s.applyMatrix3(this.spaces[r].toXYZ),s.applyMatrix3(this.spaces[a].fromXYZ)),this.spaces[a].transfer===Mt&&(s.r=rs(s.r),s.g=rs(s.g),s.b=rs(s.b))),s},workingToColorSpace:function(s,r){return this.convert(s,this.workingColorSpace,r)},colorSpaceToWorking:function(s,r){return this.convert(s,r,this.workingColorSpace)},getPrimaries:function(s){return this.spaces[s].primaries},getTransfer:function(s){return s===si?zs:this.spaces[s].transfer},getToneMappingMode:function(s){return this.spaces[s].outputColorSpaceConfig.toneMappingMode||"standard"},getLuminanceCoefficients:function(s,r=this.workingColorSpace){return s.fromArray(this.spaces[r].luminanceCoefficients)},define:function(s){Object.assign(this.spaces,s)},_getMatrix:function(s,r,a){return s.copy(this.spaces[a].fromXYZ).multiply(this.spaces[r].toXYZ)},_getDrawingBufferColorSpace:function(s){return this.spaces[s].outputColorSpaceConfig.drawingBufferColorSpace},_getUnpackColorSpace:function(s=this.workingColorSpace){return this.spaces[s].workingColorSpaceConfig.unpackColorSpace}},e=[.64,.33,.3,.6,.15,.06],t=[.2126,.7152,.0722],n=[.3127,.329];return i.define({[Bs]:{primaries:e,whitePoint:n,transfer:zs,toXYZ:ah,fromXYZ:oh,luminanceCoefficients:t,workingColorSpaceConfig:{unpackColorSpace:nn},outputColorSpaceConfig:{drawingBufferColorSpace:nn}},[nn]:{primaries:e,whitePoint:n,transfer:Mt,toXYZ:ah,fromXYZ:oh,luminanceCoefficients:t,outputColorSpaceConfig:{drawingBufferColorSpace:nn}}}),i}var gt=Cf();function Qn(i){return i<.04045?i*.0773993808:Math.pow(i*.9478672986+.0521327014,2.4)}function rs(i){return i<.0031308?i*12.92:1.055*Math.pow(i,.41666)-.055}var qi,Aa=class{static getDataURL(e,t="image/png"){if(/^data:/i.test(e.src)||typeof HTMLCanvasElement>"u")return e.src;let n;if(e instanceof HTMLCanvasElement)n=e;else{qi===void 0&&(qi=Vs("canvas")),qi.width=e.width,qi.height=e.height;let s=qi.getContext("2d");e instanceof ImageData?s.putImageData(e,0,0):s.drawImage(e,0,0,e.width,e.height),n=qi}return n.toDataURL(t)}static sRGBToLinear(e){if(typeof HTMLImageElement<"u"&&e instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&e instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&e instanceof ImageBitmap){let t=Vs("canvas");t.width=e.width,t.height=e.height;let n=t.getContext("2d");n.drawImage(e,0,0,e.width,e.height);let s=n.getImageData(0,0,e.width,e.height),r=s.data;for(let a=0;a<r.length;a++)r[a]=Qn(r[a]/255)*255;return n.putImageData(s,0,0),t}else if(e.data){let t=e.data.slice(0);for(let n=0;n<t.length;n++)t instanceof Uint8Array||t instanceof Uint8ClampedArray?t[n]=Math.floor(Qn(t[n]/255)*255):t[n]=Qn(t[n]);return{data:t,width:e.width,height:e.height}}else return Je("ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied."),e}},Rf=0,cs=class{constructor(e=null){this.isTextureSource=!0,Object.defineProperty(this,"id",{value:Rf++}),this.uuid=Ss(),this.data=e,this.dataReady=!0,this.version=0}getSize(e){let t=this.data;return typeof HTMLVideoElement<"u"&&t instanceof HTMLVideoElement?e.set(t.videoWidth,t.videoHeight,0):typeof VideoFrame<"u"&&t instanceof VideoFrame?e.set(t.displayWidth,t.displayHeight,0):t!==null?e.set(t.width||0,t.height||0,t.depth||0):e.set(0,0,0),e}set needsUpdate(e){e===!0&&this.version++}toJSON(e){let t=e===void 0||typeof e=="string";if(!t&&e.images[this.uuid]!==void 0)return e.images[this.uuid];let n={uuid:this.uuid,url:""},s=this.data;if(s!==null){let r;if(Array.isArray(s)){r=[];for(let a=0,o=s.length;a<o;a++)s[a].isDataTexture?r.push(ul(s[a].image)):r.push(ul(s[a]))}else r=ul(s);n.url=r}return t||(e.images[this.uuid]=n),n}};function ul(i){return typeof HTMLImageElement<"u"&&i instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&i instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&i instanceof ImageBitmap?Aa.getDataURL(i):i.data?{data:Array.from(i.data),width:i.width,height:i.height,type:i.data.constructor.name}:(Je("Texture: Unable to serialize Texture."),{})}var Pf=0,dl=new F,ln=class i extends Fn{constructor(e=i.DEFAULT_IMAGE,t=i.DEFAULT_MAPPING,n=Dn,s=Dn,r=rn,a=ni,o=Ln,l=cn,c=i.DEFAULT_ANISOTROPY,h=si){super(),this.isTexture=!0,Object.defineProperty(this,"id",{value:Pf++}),this.uuid=Ss(),this.name="",this.source=new cs(e),this.mipmaps=[],this.mapping=t,this.channel=0,this.wrapS=n,this.wrapT=s,this.magFilter=r,this.minFilter=a,this.anisotropy=c,this.format=o,this.internalFormat=null,this.type=l,this.offset=new Ce(0,0),this.repeat=new Ce(1,1),this.center=new Ce(0,0),this.rotation=0,this.matrixAutoUpdate=!0,this.matrix=new je,this.generateMipmaps=!0,this.mipmapsAutoUpdate=!0,this.premultiplyAlpha=!1,this.flipY=!0,this.unpackAlignment=4,this.colorSpace=h,this.userData={},this.updateRanges=[],this.version=0,this.onUpdate=null,this.renderTarget=null,this.isRenderTargetTexture=!1,this.isArrayTexture=!!(e&&e.depth&&e.depth>1),this.pmremVersion=0,this.isPMREMTexture=!1,this.normalized=!1}get width(){return this.source.getSize(dl).x}get height(){return this.source.getSize(dl).y}get depth(){return this.source.getSize(dl).z}get image(){return this.source.data}set image(e){this.source.data=e}updateMatrix(){this.matrix.setUvTransform(this.offset.x,this.offset.y,this.repeat.x,this.repeat.y,this.rotation,this.center.x,this.center.y)}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}clone(){return new this.constructor().copy(this)}copy(e){return this.name=e.name,this.source=e.source,this.mipmaps=e.mipmaps.slice(0),this.mapping=e.mapping,this.channel=e.channel,this.wrapS=e.wrapS,this.wrapT=e.wrapT,this.magFilter=e.magFilter,this.minFilter=e.minFilter,this.anisotropy=e.anisotropy,this.format=e.format,this.internalFormat=e.internalFormat,this.type=e.type,this.normalized=e.normalized,this.offset.copy(e.offset),this.repeat.copy(e.repeat),this.center.copy(e.center),this.rotation=e.rotation,this.matrixAutoUpdate=e.matrixAutoUpdate,this.matrix.copy(e.matrix),this.generateMipmaps=e.generateMipmaps,this.mipmapsAutoUpdate=e.mipmapsAutoUpdate,this.premultiplyAlpha=e.premultiplyAlpha,this.flipY=e.flipY,this.unpackAlignment=e.unpackAlignment,this.colorSpace=e.colorSpace,this.renderTarget=e.renderTarget,this.isRenderTargetTexture=e.isRenderTargetTexture,this.isPMREMTexture=e.isPMREMTexture,this.isArrayTexture=e.isArrayTexture,this.userData=JSON.parse(JSON.stringify(e.userData)),this.needsUpdate=!0,this}setValues(e){for(let t in e){let n=e[t];if(n===void 0){Je(`Texture.setValues(): parameter '${t}' has value of undefined.`);continue}let s=this[t];if(s===void 0){Je(`Texture.setValues(): property '${t}' does not exist.`);continue}s&&n&&s.isVector2&&n.isVector2||s&&n&&s.isVector3&&n.isVector3||s&&n&&s.isMatrix3&&n.isMatrix3?s.copy(n):this[t]=n}}toJSON(e){let t=e===void 0||typeof e=="string";if(!t&&e.textures[this.uuid]!==void 0)return e.textures[this.uuid];let n={metadata:{version:4.7,type:"Texture",generator:"Texture.toJSON"},uuid:this.uuid,name:this.name,image:this.source.toJSON(e).uuid,mapping:this.mapping,channel:this.channel,repeat:[this.repeat.x,this.repeat.y],offset:[this.offset.x,this.offset.y],center:[this.center.x,this.center.y],rotation:this.rotation,wrap:[this.wrapS,this.wrapT],format:this.format,internalFormat:this.internalFormat,type:this.type,normalized:this.normalized,colorSpace:this.colorSpace,minFilter:this.minFilter,magFilter:this.magFilter,anisotropy:this.anisotropy,flipY:this.flipY,generateMipmaps:this.generateMipmaps,mipmapsAutoUpdate:this.mipmapsAutoUpdate,premultiplyAlpha:this.premultiplyAlpha,unpackAlignment:this.unpackAlignment};return Object.keys(this.userData).length>0&&(n.userData=this.userData),t||(e.textures[this.uuid]=n),n}dispose(){this.dispatchEvent({type:"dispose"})}transformUv(e){if(this.mapping!==sc)return e;if(e.applyMatrix3(this.matrix),e.x<0||e.x>1)switch(this.wrapS){case Ma:e.x=e.x-Math.floor(e.x);break;case Dn:e.x=e.x<0?0:1;break;case Sa:Math.abs(Math.floor(e.x)%2)===1?e.x=Math.ceil(e.x)-e.x:e.x=e.x-Math.floor(e.x);break}if(e.y<0||e.y>1)switch(this.wrapT){case Ma:e.y=e.y-Math.floor(e.y);break;case Dn:e.y=e.y<0?0:1;break;case Sa:Math.abs(Math.floor(e.y)%2)===1?e.y=Math.ceil(e.y)-e.y:e.y=e.y-Math.floor(e.y);break}return this.flipY&&(e.y=1-e.y),e}set needsUpdate(e){e===!0&&(this.version++,this.source.needsUpdate=!0)}set needsPMREMUpdate(e){e===!0&&this.pmremVersion++}};ln.DEFAULT_IMAGE=null;ln.DEFAULT_MAPPING=sc;ln.DEFAULT_ANISOTROPY=1;var Pt=class{static{this.prototype.isVector4=!0}constructor(e=0,t=0,n=0,s=1){this.x=e,this.y=t,this.z=n,this.w=s}get width(){return this.z}set width(e){this.z=e}get height(){return this.w}set height(e){this.w=e}set(e,t,n,s){return this.x=e,this.y=t,this.z=n,this.w=s,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this.w=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setW(e){return this.w=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;case 3:this.w=t;break;default:throw new Error("THREE.Vector4: index is out of range: "+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;case 3:return this.w;default:throw new Error("THREE.Vector4: index is out of range: "+e)}}clone(){return new this.constructor(this.x,this.y,this.z,this.w)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this.w=e.w!==void 0?e.w:1,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this.w+=e.w,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this.w+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this.w=e.w+t.w,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this.w+=e.w*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this.w-=e.w,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this.w-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this.w=e.w-t.w,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this.w*=e.w,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this.w*=e,this}applyMatrix4(e){let t=this.x,n=this.y,s=this.z,r=this.w,a=e.elements;return this.x=a[0]*t+a[4]*n+a[8]*s+a[12]*r,this.y=a[1]*t+a[5]*n+a[9]*s+a[13]*r,this.z=a[2]*t+a[6]*n+a[10]*s+a[14]*r,this.w=a[3]*t+a[7]*n+a[11]*s+a[15]*r,this}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this.w/=e.w,this}divideScalar(e){return this.multiplyScalar(1/e)}setAxisAngleFromQuaternion(e){this.w=2*Math.acos(e.w);let t=Math.sqrt(1-e.w*e.w);return t<1e-4?(this.x=1,this.y=0,this.z=0):(this.x=e.x/t,this.y=e.y/t,this.z=e.z/t),this}setAxisAngleFromRotationMatrix(e){let t,n,s,r,l=e.elements,c=l[0],h=l[4],f=l[8],d=l[1],u=l[5],p=l[9],_=l[2],g=l[6],m=l[10];if(Math.abs(h-d)<.01&&Math.abs(f-_)<.01&&Math.abs(p-g)<.01){if(Math.abs(h+d)<.1&&Math.abs(f+_)<.1&&Math.abs(p+g)<.1&&Math.abs(c+u+m-3)<.1)return this.set(1,0,0,0),this;t=Math.PI;let A=(c+1)/2,M=(u+1)/2,b=(m+1)/2,E=(h+d)/4,x=(f+_)/4,w=(p+g)/4;return A>M&&A>b?A<.01?(n=0,s=.707106781,r=.707106781):(n=Math.sqrt(A),s=E/n,r=x/n):M>b?M<.01?(n=.707106781,s=0,r=.707106781):(s=Math.sqrt(M),n=E/s,r=w/s):b<.01?(n=.707106781,s=.707106781,r=0):(r=Math.sqrt(b),n=x/r,s=w/r),this.set(n,s,r,t),this}let S=Math.sqrt((g-p)*(g-p)+(f-_)*(f-_)+(d-h)*(d-h));return Math.abs(S)<.001&&(S=1),this.x=(g-p)/S,this.y=(f-_)/S,this.z=(d-h)/S,this.w=Math.acos((c+u+m-1)/2),this}setFromMatrixPosition(e){let t=e.elements;return this.x=t[12],this.y=t[13],this.z=t[14],this.w=t[15],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this.w=Math.min(this.w,e.w),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this.w=Math.max(this.w,e.w),this}clamp(e,t){return this.x=ft(this.x,e.x,t.x),this.y=ft(this.y,e.y,t.y),this.z=ft(this.z,e.z,t.z),this.w=ft(this.w,e.w,t.w),this}clampScalar(e,t){return this.x=ft(this.x,e,t),this.y=ft(this.y,e,t),this.z=ft(this.z,e,t),this.w=ft(this.w,e,t),this}clampLength(e,t){let n=this.length();return this.divideScalar(n||1).multiplyScalar(ft(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this.w=Math.floor(this.w),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this.w=Math.ceil(this.w),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this.w=Math.round(this.w),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this.w=Math.trunc(this.w),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this.w=-this.w,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z+this.w*e.w}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)+Math.abs(this.w)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this.w+=(e.w-this.w)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this.z=e.z+(t.z-e.z)*n,this.w=e.w+(t.w-e.w)*n,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z&&e.w===this.w}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this.w=e[t+3],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e[t+3]=this.w,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this.z=e.getZ(t),this.w=e.getW(t),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this.w=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z,yield this.w}},Ta=class extends Fn{constructor(e=1,t=1,n={}){super(),n=Object.assign({generateMipmaps:!1,internalFormat:null,minFilter:rn,depthBuffer:!0,stencilBuffer:!1,resolveColorBuffer:!0,resolveDepthBuffer:!0,resolveStencilBuffer:!0,storeMultisampledColorBuffer:!0,storeMultisampledDepthBuffer:!0,storeMultisampledStencilBuffer:!0,depthTexture:null,samples:0,count:1,depth:1,multiview:!1,useArrayDepthTexture:!1},n),this.isRenderTarget=!0,this.width=e,this.height=t,this.depth=n.depth,this.scissor=new Pt(0,0,e,t),this.scissorTest=!1,this.viewport=new Pt(0,0,e,t),this.textures=[];let s=n.count;for(let r=0;r<s;r++)this.textures[r]=new ln({width:e,height:t,depth:n.depth}),this.textures[r].isRenderTargetTexture=!0,this.textures[r].renderTarget=this;this._setTextureOptions(n),this.depthBuffer=n.depthBuffer,this.stencilBuffer=n.stencilBuffer,this.resolveColorBuffer=n.resolveColorBuffer,this.resolveDepthBuffer=n.resolveDepthBuffer,this.resolveStencilBuffer=n.resolveStencilBuffer,this.storeMultisampledColorBuffer=n.storeMultisampledColorBuffer,this.storeMultisampledDepthBuffer=n.storeMultisampledDepthBuffer,this.storeMultisampledStencilBuffer=n.storeMultisampledStencilBuffer,this._depthTexture=null,this.depthTexture=n.depthTexture,this.samples=n.samples,this.multiview=n.multiview,this.useArrayDepthTexture=n.useArrayDepthTexture}_setTextureOptions(e={}){let t={minFilter:rn,generateMipmaps:!1,flipY:!1,internalFormat:null};e.mapping!==void 0&&(t.mapping=e.mapping),e.wrapS!==void 0&&(t.wrapS=e.wrapS),e.wrapT!==void 0&&(t.wrapT=e.wrapT),e.wrapR!==void 0&&(t.wrapR=e.wrapR),e.magFilter!==void 0&&(t.magFilter=e.magFilter),e.minFilter!==void 0&&(t.minFilter=e.minFilter),e.format!==void 0&&(t.format=e.format),e.type!==void 0&&(t.type=e.type),e.anisotropy!==void 0&&(t.anisotropy=e.anisotropy),e.colorSpace!==void 0&&(t.colorSpace=e.colorSpace),e.flipY!==void 0&&(t.flipY=e.flipY),e.generateMipmaps!==void 0&&(t.generateMipmaps=e.generateMipmaps),e.mipmapsAutoUpdate!==void 0&&(t.mipmapsAutoUpdate=e.mipmapsAutoUpdate),e.internalFormat!==void 0&&(t.internalFormat=e.internalFormat);for(let n=0;n<this.textures.length;n++)this.textures[n].setValues(t)}get texture(){return this.textures[0]}set texture(e){this.textures[0]=e}set depthTexture(e){this._depthTexture!==null&&this._depthTexture.renderTarget===this&&(this._depthTexture.renderTarget=null),e!==null&&e.renderTarget===null&&(e.renderTarget=this),this._depthTexture=e}get depthTexture(){return this._depthTexture}setSize(e,t,n=1){if(this.width!==e||this.height!==t||this.depth!==n){this.width=e,this.height=t,this.depth=n;for(let s=0,r=this.textures.length;s<r;s++)this.textures[s].image.width=e,this.textures[s].image.height=t,this.textures[s].image.depth=n,this.textures[s].isData3DTexture!==!0&&(this.textures[s].isArrayTexture=this.textures[s].image.depth>1);this.dispose()}this.viewport.set(0,0,e,t),this.scissor.set(0,0,e,t)}clone(){return new this.constructor().copy(this)}copy(e){this.width=e.width,this.height=e.height,this.depth=e.depth,this.scissor.copy(e.scissor),this.scissorTest=e.scissorTest,this.viewport.copy(e.viewport),this.textures.length=0;for(let t=0,n=e.textures.length;t<n;t++){this.textures[t]=e.textures[t].clone(),this.textures[t].isRenderTargetTexture=!0,this.textures[t].renderTarget=this;let s=Object.assign({},e.textures[t].image);this.textures[t].source=new cs(s)}if(this.depthBuffer=e.depthBuffer,this.stencilBuffer=e.stencilBuffer,this.resolveColorBuffer=e.resolveColorBuffer,this.resolveDepthBuffer=e.resolveDepthBuffer,this.resolveStencilBuffer=e.resolveStencilBuffer,this.storeMultisampledColorBuffer=e.storeMultisampledColorBuffer,this.storeMultisampledDepthBuffer=e.storeMultisampledDepthBuffer,this.storeMultisampledStencilBuffer=e.storeMultisampledStencilBuffer,e.depthTexture!==null)if(e.depthTexture.renderTarget===e){let t=e.depthTexture.clone();t.renderTarget=null,this.depthTexture=t}else this.depthTexture=e.depthTexture;else this.depthTexture=null;return this.samples=e.samples,this.multiview=e.multiview,this.useArrayDepthTexture=e.useArrayDepthTexture,this}dispose(){this.dispatchEvent({type:"dispose"})}},pn=class extends Ta{constructor(e=1,t=1,n={}){super(e,t,n),this.isWebGLRenderTarget=!0}},Gs=class extends ln{constructor(e=null,t=1,n=1,s=1){super(null),this.isDataArrayTexture=!0,this.image={data:e,width:t,height:n,depth:s},this.magFilter=qt,this.minFilter=qt,this.wrapR=Dn,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1,this.layerUpdates=new Set}copy(e){return super.copy(e),this.wrapR=e.wrapR,this}addLayerUpdate(e){this.layerUpdates.add(e)}clearLayerUpdates(){this.layerUpdates.clear()}};var Ca=class extends ln{constructor(e=null,t=1,n=1,s=1){super(null),this.isData3DTexture=!0,this.image={data:e,width:t,height:n,depth:s},this.magFilter=qt,this.minFilter=qt,this.wrapR=Dn,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}copy(e){return super.copy(e),this.wrapR=e.wrapR,this}};var wt=class i{static{this.prototype.isMatrix4=!0}constructor(e,t,n,s,r,a,o,l,c,h,f,d,u,p,_,g){this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],e!==void 0&&this.set(e,t,n,s,r,a,o,l,c,h,f,d,u,p,_,g)}set(e,t,n,s,r,a,o,l,c,h,f,d,u,p,_,g){let m=this.elements;return m[0]=e,m[4]=t,m[8]=n,m[12]=s,m[1]=r,m[5]=a,m[9]=o,m[13]=l,m[2]=c,m[6]=h,m[10]=f,m[14]=d,m[3]=u,m[7]=p,m[11]=_,m[15]=g,this}identity(){return this.set(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),this}clone(){return new i().fromArray(this.elements)}copy(e){let t=this.elements,n=e.elements;return t[0]=n[0],t[1]=n[1],t[2]=n[2],t[3]=n[3],t[4]=n[4],t[5]=n[5],t[6]=n[6],t[7]=n[7],t[8]=n[8],t[9]=n[9],t[10]=n[10],t[11]=n[11],t[12]=n[12],t[13]=n[13],t[14]=n[14],t[15]=n[15],this}copyPosition(e){let t=this.elements,n=e.elements;return t[12]=n[12],t[13]=n[13],t[14]=n[14],this}setFromMatrix3(e){let t=e.elements;return this.set(t[0],t[3],t[6],0,t[1],t[4],t[7],0,t[2],t[5],t[8],0,0,0,0,1),this}extractBasis(e,t,n){return this.determinantAffine()===0?(e.set(1,0,0),t.set(0,1,0),n.set(0,0,1),this):(e.setFromMatrixColumn(this,0),t.setFromMatrixColumn(this,1),n.setFromMatrixColumn(this,2),this)}makeBasis(e,t,n){return this.set(e.x,t.x,n.x,0,e.y,t.y,n.y,0,e.z,t.z,n.z,0,0,0,0,1),this}extractRotation(e){if(e.determinantAffine()===0)return this.identity();let t=this.elements,n=e.elements,s=1/Yi.setFromMatrixColumn(e,0).length(),r=1/Yi.setFromMatrixColumn(e,1).length(),a=1/Yi.setFromMatrixColumn(e,2).length();return t[0]=n[0]*s,t[1]=n[1]*s,t[2]=n[2]*s,t[3]=0,t[4]=n[4]*r,t[5]=n[5]*r,t[6]=n[6]*r,t[7]=0,t[8]=n[8]*a,t[9]=n[9]*a,t[10]=n[10]*a,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,this}makeRotationFromEuler(e){let t=this.elements,n=e.x,s=e.y,r=e.z,a=Math.cos(n),o=Math.sin(n),l=Math.cos(s),c=Math.sin(s),h=Math.cos(r),f=Math.sin(r);if(e.order==="XYZ"){let d=a*h,u=a*f,p=o*h,_=o*f;t[0]=l*h,t[4]=-l*f,t[8]=c,t[1]=u+p*c,t[5]=d-_*c,t[9]=-o*l,t[2]=_-d*c,t[6]=p+u*c,t[10]=a*l}else if(e.order==="YXZ"){let d=l*h,u=l*f,p=c*h,_=c*f;t[0]=d+_*o,t[4]=p*o-u,t[8]=a*c,t[1]=a*f,t[5]=a*h,t[9]=-o,t[2]=u*o-p,t[6]=_+d*o,t[10]=a*l}else if(e.order==="ZXY"){let d=l*h,u=l*f,p=c*h,_=c*f;t[0]=d-_*o,t[4]=-a*f,t[8]=p+u*o,t[1]=u+p*o,t[5]=a*h,t[9]=_-d*o,t[2]=-a*c,t[6]=o,t[10]=a*l}else if(e.order==="ZYX"){let d=a*h,u=a*f,p=o*h,_=o*f;t[0]=l*h,t[4]=p*c-u,t[8]=d*c+_,t[1]=l*f,t[5]=_*c+d,t[9]=u*c-p,t[2]=-c,t[6]=o*l,t[10]=a*l}else if(e.order==="YZX"){let d=a*l,u=a*c,p=o*l,_=o*c;t[0]=l*h,t[4]=_-d*f,t[8]=p*f+u,t[1]=f,t[5]=a*h,t[9]=-o*h,t[2]=-c*h,t[6]=u*f+p,t[10]=d-_*f}else if(e.order==="XZY"){let d=a*l,u=a*c,p=o*l,_=o*c;t[0]=l*h,t[4]=-f,t[8]=c*h,t[1]=d*f+_,t[5]=a*h,t[9]=u*f-p,t[2]=p*f-u,t[6]=o*h,t[10]=_*f+d}return t[3]=0,t[7]=0,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,this}makeRotationFromQuaternion(e){return this.compose(If,e,Nf)}lookAt(e,t,n){let s=this.elements;return dn.subVectors(e,t),dn.lengthSq()===0&&(dn.z=1),dn.normalize(),oi.crossVectors(n,dn),oi.lengthSq()===0&&(Math.abs(n.z)===1?dn.x+=1e-4:dn.z+=1e-4,dn.normalize(),oi.crossVectors(n,dn)),oi.normalize(),Br.crossVectors(dn,oi),s[0]=oi.x,s[4]=Br.x,s[8]=dn.x,s[1]=oi.y,s[5]=Br.y,s[9]=dn.y,s[2]=oi.z,s[6]=Br.z,s[10]=dn.z,this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){let n=e.elements,s=t.elements,r=this.elements,a=n[0],o=n[4],l=n[8],c=n[12],h=n[1],f=n[5],d=n[9],u=n[13],p=n[2],_=n[6],g=n[10],m=n[14],S=n[3],A=n[7],M=n[11],b=n[15],E=s[0],x=s[4],w=s[8],U=s[12],P=s[1],R=s[5],O=s[9],W=s[13],C=s[2],V=s[6],Q=s[10],q=s[14],ae=s[3],J=s[7],D=s[11],Y=s[15];return r[0]=a*E+o*P+l*C+c*ae,r[4]=a*x+o*R+l*V+c*J,r[8]=a*w+o*O+l*Q+c*D,r[12]=a*U+o*W+l*q+c*Y,r[1]=h*E+f*P+d*C+u*ae,r[5]=h*x+f*R+d*V+u*J,r[9]=h*w+f*O+d*Q+u*D,r[13]=h*U+f*W+d*q+u*Y,r[2]=p*E+_*P+g*C+m*ae,r[6]=p*x+_*R+g*V+m*J,r[10]=p*w+_*O+g*Q+m*D,r[14]=p*U+_*W+g*q+m*Y,r[3]=S*E+A*P+M*C+b*ae,r[7]=S*x+A*R+M*V+b*J,r[11]=S*w+A*O+M*Q+b*D,r[15]=S*U+A*W+M*q+b*Y,this}multiplyScalar(e){let t=this.elements;return t[0]*=e,t[4]*=e,t[8]*=e,t[12]*=e,t[1]*=e,t[5]*=e,t[9]*=e,t[13]*=e,t[2]*=e,t[6]*=e,t[10]*=e,t[14]*=e,t[3]*=e,t[7]*=e,t[11]*=e,t[15]*=e,this}determinant(){let e=this.elements,t=e[0],n=e[4],s=e[8],r=e[12],a=e[1],o=e[5],l=e[9],c=e[13],h=e[2],f=e[6],d=e[10],u=e[14],p=e[3],_=e[7],g=e[11],m=e[15],S=l*u-c*d,A=o*u-c*f,M=o*d-l*f,b=a*u-c*h,E=a*d-l*h,x=a*f-o*h;return t*(_*S-g*A+m*M)-n*(p*S-g*b+m*E)+s*(p*A-_*b+m*x)-r*(p*M-_*E+g*x)}determinantAffine(){let e=this.elements,t=e[0],n=e[4],s=e[8],r=e[1],a=e[5],o=e[9],l=e[2],c=e[6],h=e[10];return t*(a*h-o*c)-n*(r*h-o*l)+s*(r*c-a*l)}transpose(){let e=this.elements,t;return t=e[1],e[1]=e[4],e[4]=t,t=e[2],e[2]=e[8],e[8]=t,t=e[6],e[6]=e[9],e[9]=t,t=e[3],e[3]=e[12],e[12]=t,t=e[7],e[7]=e[13],e[13]=t,t=e[11],e[11]=e[14],e[14]=t,this}setPosition(e,t,n){let s=this.elements;return e.isVector3?(s[12]=e.x,s[13]=e.y,s[14]=e.z):(s[12]=e,s[13]=t,s[14]=n),this}invert(){let e=this.elements,t=e[0],n=e[1],s=e[2],r=e[3],a=e[4],o=e[5],l=e[6],c=e[7],h=e[8],f=e[9],d=e[10],u=e[11],p=e[12],_=e[13],g=e[14],m=e[15],S=t*o-n*a,A=t*l-s*a,M=t*c-r*a,b=n*l-s*o,E=n*c-r*o,x=s*c-r*l,w=h*_-f*p,U=h*g-d*p,P=h*m-u*p,R=f*g-d*_,O=f*m-u*_,W=d*m-u*g,C=S*W-A*O+M*R+b*P-E*U+x*w;if(C===0)return this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);let V=1/C;return e[0]=(o*W-l*O+c*R)*V,e[1]=(s*O-n*W-r*R)*V,e[2]=(_*x-g*E+m*b)*V,e[3]=(d*E-f*x-u*b)*V,e[4]=(l*P-a*W-c*U)*V,e[5]=(t*W-s*P+r*U)*V,e[6]=(g*M-p*x-m*A)*V,e[7]=(h*x-d*M+u*A)*V,e[8]=(a*O-o*P+c*w)*V,e[9]=(n*P-t*O-r*w)*V,e[10]=(p*E-_*M+m*S)*V,e[11]=(f*M-h*E-u*S)*V,e[12]=(o*U-a*R-l*w)*V,e[13]=(t*R-n*U+s*w)*V,e[14]=(_*A-p*b-g*S)*V,e[15]=(h*b-f*A+d*S)*V,this}scale(e){let t=this.elements,n=e.x,s=e.y,r=e.z;return t[0]*=n,t[4]*=s,t[8]*=r,t[1]*=n,t[5]*=s,t[9]*=r,t[2]*=n,t[6]*=s,t[10]*=r,t[3]*=n,t[7]*=s,t[11]*=r,this}getMaxScaleOnAxis(){let e=this.elements,t=e[0]*e[0]+e[1]*e[1]+e[2]*e[2],n=e[4]*e[4]+e[5]*e[5]+e[6]*e[6],s=e[8]*e[8]+e[9]*e[9]+e[10]*e[10];return Math.sqrt(Math.max(t,n,s))}makeTranslation(e,t,n){return e.isVector3?this.set(1,0,0,e.x,0,1,0,e.y,0,0,1,e.z,0,0,0,1):this.set(1,0,0,e,0,1,0,t,0,0,1,n,0,0,0,1),this}makeRotationX(e){let t=Math.cos(e),n=Math.sin(e);return this.set(1,0,0,0,0,t,-n,0,0,n,t,0,0,0,0,1),this}makeRotationY(e){let t=Math.cos(e),n=Math.sin(e);return this.set(t,0,n,0,0,1,0,0,-n,0,t,0,0,0,0,1),this}makeRotationZ(e){let t=Math.cos(e),n=Math.sin(e);return this.set(t,-n,0,0,n,t,0,0,0,0,1,0,0,0,0,1),this}makeRotationAxis(e,t){let n=Math.cos(t),s=Math.sin(t),r=1-n,a=e.x,o=e.y,l=e.z,c=r*a,h=r*o;return this.set(c*a+n,c*o-s*l,c*l+s*o,0,c*o+s*l,h*o+n,h*l-s*a,0,c*l-s*o,h*l+s*a,r*l*l+n,0,0,0,0,1),this}makeScale(e,t,n){return this.set(e,0,0,0,0,t,0,0,0,0,n,0,0,0,0,1),this}makeShear(e,t,n,s,r,a){return this.set(1,n,r,0,e,1,a,0,t,s,1,0,0,0,0,1),this}compose(e,t,n){let s=this.elements,r=t._x,a=t._y,o=t._z,l=t._w,c=r+r,h=a+a,f=o+o,d=r*c,u=r*h,p=r*f,_=a*h,g=a*f,m=o*f,S=l*c,A=l*h,M=l*f,b=n.x,E=n.y,x=n.z;return s[0]=(1-(_+m))*b,s[1]=(u+M)*b,s[2]=(p-A)*b,s[3]=0,s[4]=(u-M)*E,s[5]=(1-(d+m))*E,s[6]=(g+S)*E,s[7]=0,s[8]=(p+A)*x,s[9]=(g-S)*x,s[10]=(1-(d+_))*x,s[11]=0,s[12]=e.x,s[13]=e.y,s[14]=e.z,s[15]=1,this}decompose(e,t,n){let s=this.elements;e.x=s[12],e.y=s[13],e.z=s[14];let r=this.determinantAffine();if(r===0)return n.set(1,1,1),t.identity(),this;let a=Yi.set(s[0],s[1],s[2]).length(),o=Yi.set(s[4],s[5],s[6]).length(),l=Yi.set(s[8],s[9],s[10]).length();r<0&&(a=-a),An.copy(this);let c=1/a,h=1/o,f=1/l;return An.elements[0]*=c,An.elements[1]*=c,An.elements[2]*=c,An.elements[4]*=h,An.elements[5]*=h,An.elements[6]*=h,An.elements[8]*=f,An.elements[9]*=f,An.elements[10]*=f,t.setFromRotationMatrix(An),n.x=a,n.y=o,n.z=l,this}makePerspective(e,t,n,s,r,a,o=bn,l=!1){let c=this.elements,h=2*r/(t-e),f=2*r/(n-s),d=(t+e)/(t-e),u=(n+s)/(n-s),p,_;if(l)p=r/(a-r),_=a*r/(a-r);else if(o===bn)p=-(a+r)/(a-r),_=-2*a*r/(a-r);else if(o===os)p=-a/(a-r),_=-a*r/(a-r);else throw new Error("THREE.Matrix4.makePerspective(): Invalid coordinate system: "+o);return c[0]=h,c[4]=0,c[8]=d,c[12]=0,c[1]=0,c[5]=f,c[9]=u,c[13]=0,c[2]=0,c[6]=0,c[10]=p,c[14]=_,c[3]=0,c[7]=0,c[11]=-1,c[15]=0,this}makeOrthographic(e,t,n,s,r,a,o=bn,l=!1){let c=this.elements,h=2/(t-e),f=2/(n-s),d=-(t+e)/(t-e),u=-(n+s)/(n-s),p,_;if(l)p=1/(a-r),_=a/(a-r);else if(o===bn)p=-2/(a-r),_=-(a+r)/(a-r);else if(o===os)p=-1/(a-r),_=-r/(a-r);else throw new Error("THREE.Matrix4.makeOrthographic(): Invalid coordinate system: "+o);return c[0]=h,c[4]=0,c[8]=0,c[12]=d,c[1]=0,c[5]=f,c[9]=0,c[13]=u,c[2]=0,c[6]=0,c[10]=p,c[14]=_,c[3]=0,c[7]=0,c[11]=0,c[15]=1,this}equals(e){let t=this.elements,n=e.elements;for(let s=0;s<16;s++)if(t[s]!==n[s])return!1;return!0}fromArray(e,t=0){for(let n=0;n<16;n++)this.elements[n]=e[n+t];return this}toArray(e=[],t=0){let n=this.elements;return e[t]=n[0],e[t+1]=n[1],e[t+2]=n[2],e[t+3]=n[3],e[t+4]=n[4],e[t+5]=n[5],e[t+6]=n[6],e[t+7]=n[7],e[t+8]=n[8],e[t+9]=n[9],e[t+10]=n[10],e[t+11]=n[11],e[t+12]=n[12],e[t+13]=n[13],e[t+14]=n[14],e[t+15]=n[15],e}},Yi=new F,An=new wt,If=new F(0,0,0),Nf=new F(1,1,1),oi=new F,Br=new F,dn=new F,lh=new wt,ch=new On,ei=class i{constructor(e=0,t=0,n=0,s=i.DEFAULT_ORDER){this.isEuler=!0,this._x=e,this._y=t,this._z=n,this._order=s}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get order(){return this._order}set order(e){this._order=e,this._onChangeCallback()}set(e,t,n,s=this._order){return this._x=e,this._y=t,this._z=n,this._order=s,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._order)}copy(e){return this._x=e._x,this._y=e._y,this._z=e._z,this._order=e._order,this._onChangeCallback(),this}setFromRotationMatrix(e,t=this._order,n=!0){let s=e.elements,r=s[0],a=s[4],o=s[8],l=s[1],c=s[5],h=s[9],f=s[2],d=s[6],u=s[10];switch(t){case"XYZ":this._y=Math.asin(ft(o,-1,1)),Math.abs(o)<.9999999?(this._x=Math.atan2(-h,u),this._z=Math.atan2(-a,r)):(this._x=Math.atan2(d,c),this._z=0);break;case"YXZ":this._x=Math.asin(-ft(h,-1,1)),Math.abs(h)<.9999999?(this._y=Math.atan2(o,u),this._z=Math.atan2(l,c)):(this._y=Math.atan2(-f,r),this._z=0);break;case"ZXY":this._x=Math.asin(ft(d,-1,1)),Math.abs(d)<.9999999?(this._y=Math.atan2(-f,u),this._z=Math.atan2(-a,c)):(this._y=0,this._z=Math.atan2(l,r));break;case"ZYX":this._y=Math.asin(-ft(f,-1,1)),Math.abs(f)<.9999999?(this._x=Math.atan2(d,u),this._z=Math.atan2(l,r)):(this._x=0,this._z=Math.atan2(-a,c));break;case"YZX":this._z=Math.asin(ft(l,-1,1)),Math.abs(l)<.9999999?(this._x=Math.atan2(-h,c),this._y=Math.atan2(-f,r)):(this._x=0,this._y=Math.atan2(o,u));break;case"XZY":this._z=Math.asin(-ft(a,-1,1)),Math.abs(a)<.9999999?(this._x=Math.atan2(d,c),this._y=Math.atan2(o,r)):(this._x=Math.atan2(-h,u),this._y=0);break;default:Je("Euler: .setFromRotationMatrix() encountered an unknown order: "+t)}return this._order=t,n===!0&&this._onChangeCallback(),this}setFromQuaternion(e,t,n){return lh.makeRotationFromQuaternion(e),this.setFromRotationMatrix(lh,t,n)}setFromVector3(e,t=this._order){return this.set(e.x,e.y,e.z,t)}reorder(e){return ch.setFromEuler(this),this.setFromQuaternion(ch,e)}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._order===this._order}fromArray(e){return this._x=e[0],this._y=e[1],this._z=e[2],e[3]!==void 0&&(this._order=e[3]),this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._order,e}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._order}};ei.DEFAULT_ORDER="XYZ";var Hs=class{constructor(){this.mask=1}set(e){this.mask=(1<<e|0)>>>0}enable(e){this.mask|=1<<e|0}enableAll(){this.mask=-1}toggle(e){this.mask^=1<<e|0}disable(e){this.mask&=~(1<<e|0)}disableAll(){this.mask=0}test(e){return(this.mask&e.mask)!==0}isEnabled(e){return(this.mask&(1<<e|0))!==0}},Lf=0,hh=new F,Zi=new On,Xn=new wt,zr=new F,Rs=new F,kf=new F,Df=new On,uh=new F(1,0,0),dh=new F(0,1,0),fh=new F(0,0,1),ph={type:"added"},Uf={type:"removed"},Ji={type:"childadded",child:null},fl={type:"childremoved",child:null},Jt=class i extends Fn{constructor(){super(),this.isObject3D=!0,Object.defineProperty(this,"id",{value:Lf++}),this.uuid=Ss(),this.name="",this.type="Object3D",this.parent=null,this.children=[],this.up=i.DEFAULT_UP.clone();let e=new F,t=new ei,n=new On,s=new F(1,1,1);function r(){n.setFromEuler(t,!1)}function a(){t.setFromQuaternion(n,void 0,!1)}t._onChange(r),n._onChange(a),Object.defineProperties(this,{position:{configurable:!0,enumerable:!0,value:e},rotation:{configurable:!0,enumerable:!0,value:t},quaternion:{configurable:!0,enumerable:!0,value:n},scale:{configurable:!0,enumerable:!0,value:s},modelViewMatrix:{value:new wt},normalMatrix:{value:new je}}),this.matrix=new wt,this.matrixWorld=new wt,this.matrixAutoUpdate=i.DEFAULT_MATRIX_AUTO_UPDATE,this.matrixWorldAutoUpdate=i.DEFAULT_MATRIX_WORLD_AUTO_UPDATE,this.matrixWorldNeedsUpdate=!1,this.layers=new Hs,this.visible=!0,this.castShadow=!1,this.receiveShadow=!1,this.frustumCulled=!0,this.renderOrder=0,this.animations=[],this.customDepthMaterial=void 0,this.customDistanceMaterial=void 0,this.static=!1,this.userData={},this.pivot=null}onBeforeShadow(){}onAfterShadow(){}onBeforeRender(){}onAfterRender(){}applyMatrix4(e){this.matrixAutoUpdate&&this.updateMatrix(),this.matrix.premultiply(e),this.matrix.decompose(this.position,this.quaternion,this.scale),this.pivot!==null&&this.position.copy(this.pivot).applyMatrix4(this.matrix).sub(this.pivot)}applyQuaternion(e){return this.quaternion.premultiply(e),this}setRotationFromAxisAngle(e,t){this.quaternion.setFromAxisAngle(e,t)}setRotationFromEuler(e){this.quaternion.setFromEuler(e,!0)}setRotationFromMatrix(e){this.quaternion.setFromRotationMatrix(e)}setRotationFromQuaternion(e){this.quaternion.copy(e)}rotateOnAxis(e,t){return Zi.setFromAxisAngle(e,t),this.quaternion.multiply(Zi),this}rotateOnWorldAxis(e,t){return Zi.setFromAxisAngle(e,t),this.quaternion.premultiply(Zi),this}rotateX(e){return this.rotateOnAxis(uh,e)}rotateY(e){return this.rotateOnAxis(dh,e)}rotateZ(e){return this.rotateOnAxis(fh,e)}translateOnAxis(e,t){return hh.copy(e).applyQuaternion(this.quaternion),this.position.add(hh.multiplyScalar(t)),this}translateX(e){return this.translateOnAxis(uh,e)}translateY(e){return this.translateOnAxis(dh,e)}translateZ(e){return this.translateOnAxis(fh,e)}localToWorld(e){return this.updateWorldMatrix(!0,!1),e.applyMatrix4(this.matrixWorld)}worldToLocal(e){return this.updateWorldMatrix(!0,!1),e.applyMatrix4(Xn.copy(this.matrixWorld).invert())}lookAt(e,t,n){e.isVector3?zr.copy(e):zr.set(e,t,n);let s=this.parent;this.updateWorldMatrix(!0,!1),Rs.setFromMatrixPosition(this.matrixWorld),this.isCamera||this.isLight?Xn.lookAt(Rs,zr,this.up):Xn.lookAt(zr,Rs,this.up),this.quaternion.setFromRotationMatrix(Xn),s&&(Xn.extractRotation(s.matrixWorld),Zi.setFromRotationMatrix(Xn),this.quaternion.premultiply(Zi.invert()))}add(e){if(arguments.length>1){for(let t=0;t<arguments.length;t++)this.add(arguments[t]);return this}return e===this?(Ke("Object3D.add: object can't be added as a child of itself.",e),this):(e&&e.isObject3D?(e.removeFromParent(),e.parent=this,this.children.push(e),e.dispatchEvent(ph),Ji.child=e,this.dispatchEvent(Ji),Ji.child=null):Ke("Object3D.add: object not an instance of THREE.Object3D.",e),this)}remove(e){if(arguments.length>1){for(let n=0;n<arguments.length;n++)this.remove(arguments[n]);return this}let t=this.children.indexOf(e);return t!==-1&&(e.parent=null,this.children.splice(t,1),e.dispatchEvent(Uf),fl.child=e,this.dispatchEvent(fl),fl.child=null),this}removeFromParent(){let e=this.parent;return e!==null&&e.remove(this),this}clear(){return this.remove(...this.children)}attach(e){return this.updateWorldMatrix(!0,!1),Xn.copy(this.matrixWorld).invert(),e.parent!==null&&(e.parent.updateWorldMatrix(!0,!1),Xn.multiply(e.parent.matrixWorld)),e.applyMatrix4(Xn),e.removeFromParent(),e.parent=this,this.children.push(e),e.updateWorldMatrix(!1,!0),e.dispatchEvent(ph),Ji.child=e,this.dispatchEvent(Ji),Ji.child=null,this}getObjectById(e){return this.getObjectByProperty("id",e)}getObjectByName(e){return this.getObjectByProperty("name",e)}getObjectByProperty(e,t){if(this[e]===t)return this;for(let n=0,s=this.children.length;n<s;n++){let a=this.children[n].getObjectByProperty(e,t);if(a!==void 0)return a}}getObjectsByProperty(e,t,n=[]){this[e]===t&&n.push(this);let s=this.children;for(let r=0,a=s.length;r<a;r++)s[r].getObjectsByProperty(e,t,n);return n}getWorldPosition(e){return this.updateWorldMatrix(!0,!1),e.setFromMatrixPosition(this.matrixWorld)}getWorldQuaternion(e){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(Rs,e,kf),e}getWorldScale(e){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(Rs,Df,e),e}getWorldDirection(e){this.updateWorldMatrix(!0,!1);let t=this.matrixWorld.elements;return e.set(t[8],t[9],t[10]).normalize()}raycast(){}intersectsFrustum(){return!0}traverse(e){e(this);let t=this.children;for(let n=0,s=t.length;n<s;n++)t[n].traverse(e)}traverseVisible(e){if(this.visible===!1)return;e(this);let t=this.children;for(let n=0,s=t.length;n<s;n++)t[n].traverseVisible(e)}traverseAncestors(e){let t=this.parent;t!==null&&(e(t),t.traverseAncestors(e))}updateMatrix(){this.matrix.compose(this.position,this.quaternion,this.scale);let e=this.pivot;if(e!==null){let t=e.x,n=e.y,s=e.z,r=this.matrix.elements;r[12]+=t-r[0]*t-r[4]*n-r[8]*s,r[13]+=n-r[1]*t-r[5]*n-r[9]*s,r[14]+=s-r[2]*t-r[6]*n-r[10]*s}this.matrixWorldNeedsUpdate=!0}updateMatrixWorld(e){this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||e)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,e=!0);let t=this.children;for(let n=0,s=t.length;n<s;n++)t[n].updateMatrixWorld(e)}updateWorldMatrix(e,t,n=!1){let s=this.parent;if(e===!0&&s!==null&&s.updateWorldMatrix(!0,!1),this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||n)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,n=!0),t===!0){let r=this.children;for(let a=0,o=r.length;a<o;a++)r[a].updateWorldMatrix(!1,!0,n)}}toJSON(e){let t=e===void 0||typeof e=="string",n={};t&&(e={geometries:{},materials:{},textures:{},images:{},shapes:{},skeletons:{},animations:{},nodes:{}},n.metadata={version:4.7,type:"Object",generator:"Object3D.toJSON"});let s={};s.uuid=this.uuid,s.type=this.type,s.name=this.name,s.castShadow=this.castShadow,s.receiveShadow=this.receiveShadow,s.visible=this.visible,s.frustumCulled=this.frustumCulled,s.renderOrder=this.renderOrder,s.static=this.static,s.matrixAutoUpdate=this.matrixAutoUpdate,Object.keys(this.userData).length>0&&(s.userData=this.userData),s.layers=this.layers.mask,s.matrix=this.matrix.toArray(),s.up=this.up.toArray(),this.pivot!==null&&(s.pivot=this.pivot.toArray()),this.morphTargetDictionary!==void 0&&(s.morphTargetDictionary=Object.assign({},this.morphTargetDictionary)),this.morphTargetInfluences!==void 0&&(s.morphTargetInfluences=this.morphTargetInfluences.slice()),this.isInstancedMesh&&(s.type="InstancedMesh",s.count=this.count,s.instanceMatrix=this.instanceMatrix.toJSON(),this.instanceColor!==null&&(s.instanceColor=this.instanceColor.toJSON())),this.isBatchedMesh&&(s.type="BatchedMesh",s.perObjectFrustumCulled=this.perObjectFrustumCulled,s.sortObjects=this.sortObjects,s.drawRanges=this._drawRanges,s.reservedRanges=this._reservedRanges,s.geometryInfo=this._geometryInfo.map(o=>({...o,boundingBox:o.boundingBox?o.boundingBox.toJSON():void 0,boundingSphere:o.boundingSphere?o.boundingSphere.toJSON():void 0})),s.instanceInfo=this._instanceInfo.map(o=>({...o})),s.availableInstanceIds=this._availableInstanceIds.slice(),s.availableGeometryIds=this._availableGeometryIds.slice(),s.nextIndexStart=this._nextIndexStart,s.nextVertexStart=this._nextVertexStart,s.geometryCount=this._geometryCount,s.maxInstanceCount=this._maxInstanceCount,s.maxVertexCount=this._maxVertexCount,s.maxIndexCount=this._maxIndexCount,s.geometryInitialized=this._geometryInitialized,s.matricesTexture=this._matricesTexture.toJSON(e),s.indirectTexture=this._indirectTexture.toJSON(e),this._colorsTexture!==null&&(s.colorsTexture=this._colorsTexture.toJSON(e)),this.boundingSphere!==null&&(s.boundingSphere=this.boundingSphere.toJSON()),this.boundingBox!==null&&(s.boundingBox=this.boundingBox.toJSON()));function r(o,l){return o[l.uuid]===void 0&&(o[l.uuid]=l.toJSON(e)),l.uuid}if(this.isScene)this.background&&(this.background.isColor?s.background=this.background.toJSON():this.background.isTexture&&(s.background=this.background.toJSON(e).uuid)),this.environment&&this.environment.isTexture&&this.environment.isRenderTargetTexture!==!0&&(s.environment=this.environment.toJSON(e).uuid);else if(this.isMesh||this.isLine||this.isPoints){s.geometry=r(e.geometries,this.geometry);let o=this.geometry.parameters;if(o!==void 0&&o.shapes!==void 0){let l=o.shapes;if(Array.isArray(l))for(let c=0,h=l.length;c<h;c++){let f=l[c];r(e.shapes,f)}else r(e.shapes,l)}}if(this.isSkinnedMesh&&(s.bindMode=this.bindMode,s.bindMatrix=this.bindMatrix.toArray(),this.skeleton!==void 0&&(r(e.skeletons,this.skeleton),s.skeleton=this.skeleton.uuid)),this.material!==void 0)if(Array.isArray(this.material)){let o=[];for(let l=0,c=this.material.length;l<c;l++)o.push(r(e.materials,this.material[l]));s.material=o}else s.material=r(e.materials,this.material);if(this.children.length>0){s.children=[];for(let o=0;o<this.children.length;o++)s.children.push(this.children[o].toJSON(e).object)}if(this.animations.length>0){s.animations=[];for(let o=0;o<this.animations.length;o++){let l=this.animations[o];s.animations.push(r(e.animations,l))}}if(t){let o=a(e.geometries),l=a(e.materials),c=a(e.textures),h=a(e.images),f=a(e.shapes),d=a(e.skeletons),u=a(e.animations),p=a(e.nodes);o.length>0&&(n.geometries=o),l.length>0&&(n.materials=l),c.length>0&&(n.textures=c),h.length>0&&(n.images=h),f.length>0&&(n.shapes=f),d.length>0&&(n.skeletons=d),u.length>0&&(n.animations=u),p.length>0&&(n.nodes=p)}return n.object=s,n;function a(o){let l=[];for(let c in o){let h=o[c];delete h.metadata,l.push(h)}return l}}clone(e){return new this.constructor().copy(this,e)}copy(e,t=!0){if(this.name=e.name,this.up.copy(e.up),this.position.copy(e.position),this.rotation.order=e.rotation.order,this.quaternion.copy(e.quaternion),this.scale.copy(e.scale),this.pivot=e.pivot!==null?e.pivot.clone():null,this.matrix.copy(e.matrix),this.matrixWorld.copy(e.matrixWorld),this.matrixAutoUpdate=e.matrixAutoUpdate,this.matrixWorldAutoUpdate=e.matrixWorldAutoUpdate,this.matrixWorldNeedsUpdate=e.matrixWorldNeedsUpdate,this.layers.mask=e.layers.mask,this.visible=e.visible,this.castShadow=e.castShadow,this.receiveShadow=e.receiveShadow,this.frustumCulled=e.frustumCulled,this.renderOrder=e.renderOrder,this.static=e.static,this.animations=e.animations.slice(),this.userData=JSON.parse(JSON.stringify(e.userData)),t===!0)for(let n=0;n<e.children.length;n++){let s=e.children[n];this.add(s.clone())}return this}dispose(){this.dispatchEvent({type:"dispose"})}};Jt.DEFAULT_UP=new F(0,1,0);Jt.DEFAULT_MATRIX_AUTO_UPDATE=!0;Jt.DEFAULT_MATRIX_WORLD_AUTO_UPDATE=!0;var Kn=class extends Jt{constructor(){super(),this.isGroup=!0,this.type="Group"}},Ff={type:"move"},hs=class{constructor(){this._targetRay=null,this._grip=null,this._hand=null}getHandSpace(){return this._hand===null&&(this._hand=new Kn,this._hand.matrixAutoUpdate=!1,this._hand.visible=!1,this._hand.joints={},this._hand.inputState={pinching:!1}),this._hand}getTargetRaySpace(){return this._targetRay===null&&(this._targetRay=new Kn,this._targetRay.matrixAutoUpdate=!1,this._targetRay.visible=!1,this._targetRay.hasLinearVelocity=!1,this._targetRay.linearVelocity=new F,this._targetRay.hasAngularVelocity=!1,this._targetRay.angularVelocity=new F),this._targetRay}getGripSpace(){return this._grip===null&&(this._grip=new Kn,this._grip.matrixAutoUpdate=!1,this._grip.visible=!1,this._grip.hasLinearVelocity=!1,this._grip.linearVelocity=new F,this._grip.hasAngularVelocity=!1,this._grip.angularVelocity=new F,this._grip.eventsEnabled=!1),this._grip}dispatchEvent(e){return this._targetRay!==null&&this._targetRay.dispatchEvent(e),this._grip!==null&&this._grip.dispatchEvent(e),this._hand!==null&&this._hand.dispatchEvent(e),this}connect(e){if(e&&e.hand){let t=this._hand;if(t)for(let n of e.hand.values())this._getHandJoint(t,n)}return this.dispatchEvent({type:"connected",data:e}),this}disconnect(e){return this.dispatchEvent({type:"disconnected",data:e}),this._targetRay!==null&&(this._targetRay.visible=!1),this._grip!==null&&(this._grip.visible=!1),this._hand!==null&&(this._hand.visible=!1),this}update(e,t,n){let s=null,r=null,a=null,o=this._targetRay,l=this._grip,c=this._hand;if(e&&t.session.visibilityState!=="visible-blurred"){if(c&&e.hand){a=!0;for(let _ of e.hand.values()){let g=t.getJointPose(_,n),m=this._getHandJoint(c,_);g!==null&&(m.matrix.fromArray(g.transform.matrix),m.matrix.decompose(m.position,m.quaternion,m.scale),m.matrixWorldNeedsUpdate=!0,m.jointRadius=g.radius),m.visible=g!==null}let h=c.joints["index-finger-tip"],f=c.joints["thumb-tip"],d=h.position.distanceTo(f.position),u=.02,p=.005;c.inputState.pinching&&d>u+p?(c.inputState.pinching=!1,this.dispatchEvent({type:"pinchend",handedness:e.handedness,target:this})):!c.inputState.pinching&&d<=u-p&&(c.inputState.pinching=!0,this.dispatchEvent({type:"pinchstart",handedness:e.handedness,target:this}))}else l!==null&&e.gripSpace&&(r=t.getPose(e.gripSpace,n),r!==null&&(l.matrix.fromArray(r.transform.matrix),l.matrix.decompose(l.position,l.quaternion,l.scale),l.matrixWorldNeedsUpdate=!0,r.linearVelocity?(l.hasLinearVelocity=!0,l.linearVelocity.copy(r.linearVelocity)):l.hasLinearVelocity=!1,r.angularVelocity?(l.hasAngularVelocity=!0,l.angularVelocity.copy(r.angularVelocity)):l.hasAngularVelocity=!1,l.eventsEnabled&&l.dispatchEvent({type:"gripUpdated",data:e,target:this})));o!==null&&(s=t.getPose(e.targetRaySpace,n),s===null&&r!==null&&(s=r),s!==null&&(o.matrix.fromArray(s.transform.matrix),o.matrix.decompose(o.position,o.quaternion,o.scale),o.matrixWorldNeedsUpdate=!0,s.linearVelocity?(o.hasLinearVelocity=!0,o.linearVelocity.copy(s.linearVelocity)):o.hasLinearVelocity=!1,s.angularVelocity?(o.hasAngularVelocity=!0,o.angularVelocity.copy(s.angularVelocity)):o.hasAngularVelocity=!1,this.dispatchEvent(Ff)))}return o!==null&&(o.visible=s!==null),l!==null&&(l.visible=r!==null),c!==null&&(c.visible=a!==null),this}_getHandJoint(e,t){if(e.joints[t.jointName]===void 0){let n=new Kn;n.matrixAutoUpdate=!1,n.visible=!1,e.joints[t.jointName]=n,e.add(n)}return e.joints[t.jointName]}},bu={aliceblue:15792383,antiquewhite:16444375,aqua:65535,aquamarine:8388564,azure:15794175,beige:16119260,bisque:16770244,black:0,blanchedalmond:16772045,blue:255,blueviolet:9055202,brown:10824234,burlywood:14596231,cadetblue:6266528,chartreuse:8388352,chocolate:13789470,coral:16744272,cornflowerblue:6591981,cornsilk:16775388,crimson:14423100,cyan:65535,darkblue:139,darkcyan:35723,darkgoldenrod:12092939,darkgray:11119017,darkgreen:25600,darkgrey:11119017,darkkhaki:12433259,darkmagenta:9109643,darkolivegreen:5597999,darkorange:16747520,darkorchid:10040012,darkred:9109504,darksalmon:15308410,darkseagreen:9419919,darkslateblue:4734347,darkslategray:3100495,darkslategrey:3100495,darkturquoise:52945,darkviolet:9699539,deeppink:16716947,deepskyblue:49151,dimgray:6908265,dimgrey:6908265,dodgerblue:2003199,firebrick:11674146,floralwhite:16775920,forestgreen:2263842,fuchsia:16711935,gainsboro:14474460,ghostwhite:16316671,gold:16766720,goldenrod:14329120,gray:8421504,green:32768,greenyellow:11403055,grey:8421504,honeydew:15794160,hotpink:16738740,indianred:13458524,indigo:4915330,ivory:16777200,khaki:15787660,lavender:15132410,lavenderblush:16773365,lawngreen:8190976,lemonchiffon:16775885,lightblue:11393254,lightcoral:15761536,lightcyan:14745599,lightgoldenrodyellow:16448210,lightgray:13882323,lightgreen:9498256,lightgrey:13882323,lightpink:16758465,lightsalmon:16752762,lightseagreen:2142890,lightskyblue:8900346,lightslategray:7833753,lightslategrey:7833753,lightsteelblue:11584734,lightyellow:16777184,lime:65280,limegreen:3329330,linen:16445670,magenta:16711935,maroon:8388608,mediumaquamarine:6737322,mediumblue:205,mediumorchid:12211667,mediumpurple:9662683,mediumseagreen:3978097,mediumslateblue:8087790,mediumspringgreen:64154,mediumturquoise:4772300,mediumvioletred:13047173,midnightblue:1644912,mintcream:16121850,mistyrose:16770273,moccasin:16770229,navajowhite:16768685,navy:128,oldlace:16643558,olive:8421376,olivedrab:7048739,orange:16753920,orangered:16729344,orchid:14315734,palegoldenrod:15657130,palegreen:10025880,paleturquoise:11529966,palevioletred:14381203,papayawhip:16773077,peachpuff:16767673,peru:13468991,pink:16761035,plum:14524637,powderblue:11591910,purple:8388736,rebeccapurple:6697881,red:16711680,rosybrown:12357519,royalblue:4286945,saddlebrown:9127187,salmon:16416882,sandybrown:16032864,seagreen:3050327,seashell:16774638,sienna:10506797,silver:12632256,skyblue:8900331,slateblue:6970061,slategray:7372944,slategrey:7372944,snow:16775930,springgreen:65407,steelblue:4620980,tan:13808780,teal:32896,thistle:14204888,tomato:16737095,turquoise:4251856,violet:15631086,wheat:16113331,white:16777215,whitesmoke:16119285,yellow:16776960,yellowgreen:10145074},li={h:0,s:0,l:0},Vr={h:0,s:0,l:0};function pl(i,e,t){return t<0&&(t+=1),t>1&&(t-=1),t<1/6?i+(e-i)*6*t:t<1/2?e:t<2/3?i+(e-i)*6*(2/3-t):i}var tt=class{constructor(e,t,n){return this.isColor=!0,this.r=1,this.g=1,this.b=1,this.set(e,t,n)}set(e,t,n){if(t===void 0&&n===void 0){let s=e;s&&s.isColor?this.copy(s):typeof s=="number"?this.setHex(s):typeof s=="string"&&this.setStyle(s)}else this.setRGB(e,t,n);return this}setScalar(e){return this.r=e,this.g=e,this.b=e,this}setHex(e,t=nn){return e=Math.floor(e),this.r=(e>>16&255)/255,this.g=(e>>8&255)/255,this.b=(e&255)/255,gt.colorSpaceToWorking(this,t),this}setRGB(e,t,n,s=gt.workingColorSpace){return this.r=e,this.g=t,this.b=n,gt.colorSpaceToWorking(this,s),this}setHSL(e,t,n,s=gt.workingColorSpace){if(e=Ef(e,1),t=ft(t,0,1),n=ft(n,0,1),t===0)this.r=this.g=this.b=n;else{let r=n<=.5?n*(1+t):n+t-n*t,a=2*n-r;this.r=pl(a,r,e+1/3),this.g=pl(a,r,e),this.b=pl(a,r,e-1/3)}return gt.colorSpaceToWorking(this,s),this}setStyle(e,t=nn){function n(r){r!==void 0&&parseFloat(r)<1&&Je("Color: Alpha component of "+e+" will be ignored.")}let s;if(s=/^(\w+)\(([^\)]*)\)/.exec(e)){let r,a=s[1],o=s[2];switch(a){case"rgb":case"rgba":if(r=/^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o))return n(r[4]),this.setRGB(Math.min(255,parseInt(r[1],10))/255,Math.min(255,parseInt(r[2],10))/255,Math.min(255,parseInt(r[3],10))/255,t);if(r=/^\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o))return n(r[4]),this.setRGB(Math.min(100,parseFloat(r[1]))/100,Math.min(100,parseFloat(r[2]))/100,Math.min(100,parseFloat(r[3]))/100,t);break;case"hsl":case"hsla":if(r=/^\s*([+-]?(?:\d+(?:\.\d+)?|\.\d+))\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o))return n(r[4]),this.setHSL(parseFloat(r[1])/360,parseFloat(r[2])/100,parseFloat(r[3])/100,t);break;default:Je("Color: Unknown color model "+e)}}else if(s=/^\#([A-Fa-f\d]+)$/.exec(e)){let r=s[1],a=r.length;if(a===3)return this.setRGB(parseInt(r.charAt(0),16)/15,parseInt(r.charAt(1),16)/15,parseInt(r.charAt(2),16)/15,t);if(a===6)return this.setHex(parseInt(r,16),t);Je("Color: Invalid hex color "+e)}else if(e&&e.length>0)return this.setColorName(e,t);return this}setColorName(e,t=nn){let n=bu[e.toLowerCase()];return n!==void 0?this.setHex(n,t):Je("Color: Unknown color "+e),this}clone(){return new this.constructor(this.r,this.g,this.b)}copy(e){return this.r=e.r,this.g=e.g,this.b=e.b,this}copySRGBToLinear(e){return this.r=Qn(e.r),this.g=Qn(e.g),this.b=Qn(e.b),this}copyLinearToSRGB(e){return this.r=rs(e.r),this.g=rs(e.g),this.b=rs(e.b),this}convertSRGBToLinear(){return this.copySRGBToLinear(this),this}convertLinearToSRGB(){return this.copyLinearToSRGB(this),this}getHex(e=nn){return gt.workingToColorSpace(jt.copy(this),e),Math.round(ft(jt.r*255,0,255))*65536+Math.round(ft(jt.g*255,0,255))*256+Math.round(ft(jt.b*255,0,255))}getHexString(e=nn){return("000000"+this.getHex(e).toString(16)).slice(-6)}getHSL(e,t=gt.workingColorSpace){gt.workingToColorSpace(jt.copy(this),t);let n=jt.r,s=jt.g,r=jt.b,a=Math.max(n,s,r),o=Math.min(n,s,r),l,c,h=(o+a)/2;if(o===a)l=0,c=0;else{let f=a-o;switch(c=h<=.5?f/(a+o):f/(2-a-o),a){case n:l=(s-r)/f+(s<r?6:0);break;case s:l=(r-n)/f+2;break;case r:l=(n-s)/f+4;break}l/=6}return e.h=l,e.s=c,e.l=h,e}getRGB(e,t=gt.workingColorSpace){return gt.workingToColorSpace(jt.copy(this),t),e.r=jt.r,e.g=jt.g,e.b=jt.b,e}getStyle(e=nn){gt.workingToColorSpace(jt.copy(this),e);let t=jt.r,n=jt.g,s=jt.b;return e!==nn?`color(${e} ${t.toFixed(3)} ${n.toFixed(3)} ${s.toFixed(3)})`:`rgb(${Math.round(t*255)},${Math.round(n*255)},${Math.round(s*255)})`}offsetHSL(e,t,n){return this.getHSL(li),this.setHSL(li.h+e,li.s+t,li.l+n)}add(e){return this.r+=e.r,this.g+=e.g,this.b+=e.b,this}addColors(e,t){return this.r=e.r+t.r,this.g=e.g+t.g,this.b=e.b+t.b,this}addScalar(e){return this.r+=e,this.g+=e,this.b+=e,this}sub(e){return this.r=Math.max(0,this.r-e.r),this.g=Math.max(0,this.g-e.g),this.b=Math.max(0,this.b-e.b),this}multiply(e){return this.r*=e.r,this.g*=e.g,this.b*=e.b,this}multiplyScalar(e){return this.r*=e,this.g*=e,this.b*=e,this}lerp(e,t){return this.r+=(e.r-this.r)*t,this.g+=(e.g-this.g)*t,this.b+=(e.b-this.b)*t,this}lerpColors(e,t,n){return this.r=e.r+(t.r-e.r)*n,this.g=e.g+(t.g-e.g)*n,this.b=e.b+(t.b-e.b)*n,this}lerpHSL(e,t){this.getHSL(li),e.getHSL(Vr);let n=ll(li.h,Vr.h,t),s=ll(li.s,Vr.s,t),r=ll(li.l,Vr.l,t);return this.setHSL(n,s,r),this}setFromVector3(e){return this.r=e.x,this.g=e.y,this.b=e.z,this}applyMatrix3(e){let t=this.r,n=this.g,s=this.b,r=e.elements;return this.r=r[0]*t+r[3]*n+r[6]*s,this.g=r[1]*t+r[4]*n+r[7]*s,this.b=r[2]*t+r[5]*n+r[8]*s,this}equals(e){return e.r===this.r&&e.g===this.g&&e.b===this.b}fromArray(e,t=0){return this.r=e[t],this.g=e[t+1],this.b=e[t+2],this}toArray(e=[],t=0){return e[t]=this.r,e[t+1]=this.g,e[t+2]=this.b,e}fromBufferAttribute(e,t){return this.r=e.getX(t),this.g=e.getY(t),this.b=e.getZ(t),this}toJSON(){return this.getHex()}*[Symbol.iterator](){yield this.r,yield this.g,yield this.b}},jt=new tt;tt.NAMES=bu;var Ws=class extends Jt{constructor(){super(),this.isScene=!0,this.type="Scene",this.background=null,this.environment=null,this.fog=null,this.backgroundBlurriness=0,this.backgroundIntensity=1,this.backgroundRotation=new ei,this.environmentIntensity=1,this.environmentRotation=new ei,this.overrideMaterial=null,typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}copy(e,t){return super.copy(e,t),this.background=e.background!==null?e.background.clone():null,this.environment=e.environment!==null?e.environment.clone():null,this.fog=e.fog!==null?e.fog.clone():null,this.backgroundBlurriness=e.backgroundBlurriness,this.backgroundIntensity=e.backgroundIntensity,this.backgroundRotation.copy(e.backgroundRotation),this.environmentIntensity=e.environmentIntensity,this.environmentRotation.copy(e.environmentRotation),this.overrideMaterial=e.overrideMaterial!==null?e.overrideMaterial.clone():null,this.matrixAutoUpdate=e.matrixAutoUpdate,this}toJSON(e){let t=super.toJSON(e);return this.fog!==null&&(t.object.fog=this.fog.toJSON()),t.object.backgroundBlurriness=this.backgroundBlurriness,t.object.backgroundIntensity=this.backgroundIntensity,t.object.backgroundRotation=this.backgroundRotation.toArray(),t.object.environmentIntensity=this.environmentIntensity,t.object.environmentRotation=this.environmentRotation.toArray(),t}},Tn=new F,qn=new F,ml=new F,Yn=new F,$i=new F,Ki=new F,mh=new F,gl=new F,xl=new F,vl=new F,_l=new Pt,yl=new Pt,bl=new Pt,$n=class i{constructor(e=new F,t=new F,n=new F){this.a=e,this.b=t,this.c=n}static getNormal(e,t,n,s){s.subVectors(n,t),Tn.subVectors(e,t),s.cross(Tn);let r=s.lengthSq();return r>0?s.multiplyScalar(1/Math.sqrt(r)):s.set(0,0,0)}static getBarycoord(e,t,n,s,r){Tn.subVectors(s,t),qn.subVectors(n,t),ml.subVectors(e,t);let a=Tn.dot(Tn),o=Tn.dot(qn),l=Tn.dot(ml),c=qn.dot(qn),h=qn.dot(ml),f=a*c-o*o;if(f===0)return r.set(0,0,0),null;let d=1/f,u=(c*l-o*h)*d,p=(a*h-o*l)*d;return r.set(1-u-p,p,u)}static containsPoint(e,t,n,s){return this.getBarycoord(e,t,n,s,Yn)===null?!1:Yn.x>=0&&Yn.y>=0&&Yn.x+Yn.y<=1}static getInterpolation(e,t,n,s,r,a,o,l){return this.getBarycoord(e,t,n,s,Yn)===null?(l.x=0,l.y=0,"z"in l&&(l.z=0),"w"in l&&(l.w=0),null):(l.setScalar(0),l.addScaledVector(r,Yn.x),l.addScaledVector(a,Yn.y),l.addScaledVector(o,Yn.z),l)}static getInterpolatedAttribute(e,t,n,s,r,a){return _l.setScalar(0),yl.setScalar(0),bl.setScalar(0),_l.fromBufferAttribute(e,t),yl.fromBufferAttribute(e,n),bl.fromBufferAttribute(e,s),a.setScalar(0),a.addScaledVector(_l,r.x),a.addScaledVector(yl,r.y),a.addScaledVector(bl,r.z),a}static isFrontFacing(e,t,n,s){return Tn.subVectors(n,t),qn.subVectors(e,t),Tn.cross(qn).dot(s)<0}set(e,t,n){return this.a.copy(e),this.b.copy(t),this.c.copy(n),this}setFromPointsAndIndices(e,t,n,s){return this.a.copy(e[t]),this.b.copy(e[n]),this.c.copy(e[s]),this}setFromAttributeAndIndices(e,t,n,s){return this.a.fromBufferAttribute(e,t),this.b.fromBufferAttribute(e,n),this.c.fromBufferAttribute(e,s),this}clone(){return new this.constructor().copy(this)}copy(e){return this.a.copy(e.a),this.b.copy(e.b),this.c.copy(e.c),this}getArea(){return Tn.subVectors(this.c,this.b),qn.subVectors(this.a,this.b),Tn.cross(qn).length()*.5}getMidpoint(e){return e.addVectors(this.a,this.b).add(this.c).multiplyScalar(1/3)}getNormal(e){return i.getNormal(this.a,this.b,this.c,e)}getPlane(e){return e.setFromCoplanarPoints(this.a,this.b,this.c)}getBarycoord(e,t){return i.getBarycoord(e,this.a,this.b,this.c,t)}getInterpolation(e,t,n,s,r){return i.getInterpolation(e,this.a,this.b,this.c,t,n,s,r)}containsPoint(e){return i.containsPoint(e,this.a,this.b,this.c)}isFrontFacing(e){return i.isFrontFacing(this.a,this.b,this.c,e)}intersectsBox(e){return e.intersectsTriangle(this)}closestPointToPoint(e,t){let n=this.a,s=this.b,r=this.c,a,o;$i.subVectors(s,n),Ki.subVectors(r,n),gl.subVectors(e,n);let l=$i.dot(gl),c=Ki.dot(gl);if(l<=0&&c<=0)return t.copy(n);xl.subVectors(e,s);let h=$i.dot(xl),f=Ki.dot(xl);if(h>=0&&f<=h)return t.copy(s);let d=l*f-h*c;if(d<=0&&l>=0&&h<=0&&l-h>0)return a=l/(l-h),t.copy(n).addScaledVector($i,a);vl.subVectors(e,r);let u=$i.dot(vl),p=Ki.dot(vl);if(p>=0&&u<=p)return t.copy(r);let _=u*c-l*p;if(_<=0&&c>=0&&p<=0)return o=c/(c-p),t.copy(n).addScaledVector(Ki,o);let g=h*p-u*f;if(g<=0&&f-h>=0&&u-p>=0)return mh.subVectors(r,s),o=(f-h)/(f-h+(u-p)),t.copy(s).addScaledVector(mh,o);let m=1/(g+_+d);return a=_*m,o=d*m,t.copy(n).addScaledVector($i,a).addScaledVector(Ki,o)}equals(e){return e.a.equals(this.a)&&e.b.equals(this.b)&&e.c.equals(this.c)}},di=class{constructor(e=new F(1/0,1/0,1/0),t=new F(-1/0,-1/0,-1/0)){this.isBox3=!0,this.min=e,this.max=t}set(e,t){return this.min.copy(e),this.max.copy(t),this}setFromArray(e){this.makeEmpty();for(let t=0,n=e.length;t<n;t+=3)this.expandByPoint(Cn.fromArray(e,t));return this}setFromBufferAttribute(e){this.makeEmpty();for(let t=0,n=e.count;t<n;t++)this.expandByPoint(Cn.fromBufferAttribute(e,t));return this}setFromPoints(e){this.makeEmpty();for(let t=0,n=e.length;t<n;t++)this.expandByPoint(e[t]);return this}setFromCenterAndSize(e,t){let n=Cn.copy(t).multiplyScalar(.5);return this.min.copy(e).sub(n),this.max.copy(e).add(n),this}setFromObject(e,t=!1){return this.makeEmpty(),this.expandByObject(e,t)}clone(){return new this.constructor().copy(this)}copy(e){return this.min.copy(e.min),this.max.copy(e.max),this}makeEmpty(){return this.min.x=this.min.y=this.min.z=1/0,this.max.x=this.max.y=this.max.z=-1/0,this}isEmpty(){return this.max.x<this.min.x||this.max.y<this.min.y||this.max.z<this.min.z}getCenter(e){return this.isEmpty()?e.set(0,0,0):e.addVectors(this.min,this.max).multiplyScalar(.5)}getSize(e){return this.isEmpty()?e.set(0,0,0):e.subVectors(this.max,this.min)}expandByPoint(e){return this.min.min(e),this.max.max(e),this}expandByVector(e){return this.min.sub(e),this.max.add(e),this}expandByScalar(e){return this.min.addScalar(-e),this.max.addScalar(e),this}expandByObject(e,t=!1){e.updateWorldMatrix(!1,!1);let n=e.geometry;if(n!==void 0){let r=n.getAttribute("position");if(t===!0&&r!==void 0&&e.isInstancedMesh!==!0&&e.isBatchedMesh!==!0)for(let a=0,o=r.count;a<o;a++)e.isMesh===!0?e.getVertexPosition(a,Cn):Cn.fromBufferAttribute(r,a),Cn.applyMatrix4(e.matrixWorld),this.expandByPoint(Cn);else e.boundingBox!==void 0?(e.boundingBox===null&&e.computeBoundingBox(),Gr.copy(e.boundingBox)):(n.boundingBox===null&&n.computeBoundingBox(),Gr.copy(n.boundingBox)),Gr.applyMatrix4(e.matrixWorld),this.union(Gr)}let s=e.children;for(let r=0,a=s.length;r<a;r++)this.expandByObject(s[r],t);return this}containsPoint(e){return e.x>=this.min.x&&e.x<=this.max.x&&e.y>=this.min.y&&e.y<=this.max.y&&e.z>=this.min.z&&e.z<=this.max.z}containsBox(e){return this.min.x<=e.min.x&&e.max.x<=this.max.x&&this.min.y<=e.min.y&&e.max.y<=this.max.y&&this.min.z<=e.min.z&&e.max.z<=this.max.z}getParameter(e,t){return t.set((e.x-this.min.x)/(this.max.x-this.min.x),(e.y-this.min.y)/(this.max.y-this.min.y),(e.z-this.min.z)/(this.max.z-this.min.z))}intersectsBox(e){return e.max.x>=this.min.x&&e.min.x<=this.max.x&&e.max.y>=this.min.y&&e.min.y<=this.max.y&&e.max.z>=this.min.z&&e.min.z<=this.max.z}intersectsSphere(e){return this.clampPoint(e.center,Cn),Cn.distanceToSquared(e.center)<=e.radius*e.radius}intersectsPlane(e){let t,n;return e.normal.x>0?(t=e.normal.x*this.min.x,n=e.normal.x*this.max.x):(t=e.normal.x*this.max.x,n=e.normal.x*this.min.x),e.normal.y>0?(t+=e.normal.y*this.min.y,n+=e.normal.y*this.max.y):(t+=e.normal.y*this.max.y,n+=e.normal.y*this.min.y),e.normal.z>0?(t+=e.normal.z*this.min.z,n+=e.normal.z*this.max.z):(t+=e.normal.z*this.max.z,n+=e.normal.z*this.min.z),t<=-e.constant&&n>=-e.constant}intersectsTriangle(e){if(this.isEmpty())return!1;this.getCenter(Ps),Hr.subVectors(this.max,Ps),Qi.subVectors(e.a,Ps),ji.subVectors(e.b,Ps),es.subVectors(e.c,Ps),ci.subVectors(ji,Qi),hi.subVectors(es,ji),Ei.subVectors(Qi,es);let t=[0,-ci.z,ci.y,0,-hi.z,hi.y,0,-Ei.z,Ei.y,ci.z,0,-ci.x,hi.z,0,-hi.x,Ei.z,0,-Ei.x,-ci.y,ci.x,0,-hi.y,hi.x,0,-Ei.y,Ei.x,0];return!Ml(t,Qi,ji,es,Hr)||(t=[1,0,0,0,1,0,0,0,1],!Ml(t,Qi,ji,es,Hr))?!1:(Wr.crossVectors(ci,hi),t=[Wr.x,Wr.y,Wr.z],Ml(t,Qi,ji,es,Hr))}clampPoint(e,t){return t.copy(e).clamp(this.min,this.max)}distanceToPoint(e){return this.clampPoint(e,Cn).distanceTo(e)}getBoundingSphere(e){return this.isEmpty()?e.makeEmpty():(this.getCenter(e.center),e.radius=this.getSize(Cn).length()*.5),e}intersect(e){return this.min.max(e.min),this.max.min(e.max),this.isEmpty()&&this.makeEmpty(),this}union(e){return this.min.min(e.min),this.max.max(e.max),this}applyMatrix4(e){return this.isEmpty()?this:(Zn[0].set(this.min.x,this.min.y,this.min.z).applyMatrix4(e),Zn[1].set(this.min.x,this.min.y,this.max.z).applyMatrix4(e),Zn[2].set(this.min.x,this.max.y,this.min.z).applyMatrix4(e),Zn[3].set(this.min.x,this.max.y,this.max.z).applyMatrix4(e),Zn[4].set(this.max.x,this.min.y,this.min.z).applyMatrix4(e),Zn[5].set(this.max.x,this.min.y,this.max.z).applyMatrix4(e),Zn[6].set(this.max.x,this.max.y,this.min.z).applyMatrix4(e),Zn[7].set(this.max.x,this.max.y,this.max.z).applyMatrix4(e),this.setFromPoints(Zn),this)}translate(e){return this.min.add(e),this.max.add(e),this}equals(e){return e.min.equals(this.min)&&e.max.equals(this.max)}toJSON(){return{min:this.min.toArray(),max:this.max.toArray()}}fromJSON(e){return this.min.fromArray(e.min),this.max.fromArray(e.max),this}},Zn=[new F,new F,new F,new F,new F,new F,new F,new F],Cn=new F,Gr=new di,Qi=new F,ji=new F,es=new F,ci=new F,hi=new F,Ei=new F,Ps=new F,Hr=new F,Wr=new F,Ai=new F;function Ml(i,e,t,n,s){for(let r=0,a=i.length-3;r<=a;r+=3){Ai.fromArray(i,r);let o=s.x*Math.abs(Ai.x)+s.y*Math.abs(Ai.y)+s.z*Math.abs(Ai.z),l=e.dot(Ai),c=t.dot(Ai),h=n.dot(Ai);if(Math.max(-Math.max(l,c,h),Math.min(l,c,h))>o)return!1}return!0}var Bt=new F,Xr=new Ce,Of=0,Un=class extends Fn{constructor(e,t,n=!1){if(super(),Array.isArray(e))throw new TypeError("THREE.BufferAttribute: array should be a Typed Array.");this.isBufferAttribute=!0,Object.defineProperty(this,"id",{value:Of++}),this.name="",this.array=e,this.itemSize=t,this.count=e!==void 0?e.length/t:0,this.normalized=n,this.usage=mu,this.updateRanges=[],this.gpuType=In,this.version=0,this._normalizationScale=e!==void 0?xc(e):void 0}onUploadCallback(){}set needsUpdate(e){e===!0&&this.version++}setUsage(e){return this.usage=e,this}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}copy(e){return this.name=e.name,this.array=new e.array.constructor(e.array),this.itemSize=e.itemSize,this.count=e.count,this.normalized=e.normalized,this.usage=e.usage,this.gpuType=e.gpuType,this._normalizationScale=e._normalizationScale,this}copyAt(e,t,n){e*=this.itemSize,n*=t.itemSize;for(let s=0,r=this.itemSize;s<r;s++)this.array[e+s]=t.array[n+s];return this}copyArray(e){return this.array.set(e),this}applyMatrix3(e){if(this.itemSize===2)for(let t=0,n=this.count;t<n;t++)Xr.fromBufferAttribute(this,t),Xr.applyMatrix3(e),this.setXY(t,Xr.x,Xr.y);else if(this.itemSize===3)for(let t=0,n=this.count;t<n;t++)Bt.fromBufferAttribute(this,t),Bt.applyMatrix3(e),this.setXYZ(t,Bt.x,Bt.y,Bt.z);return this}applyMatrix4(e){for(let t=0,n=this.count;t<n;t++)Bt.fromBufferAttribute(this,t),Bt.applyMatrix4(e),this.setXYZ(t,Bt.x,Bt.y,Bt.z);return this}applyNormalMatrix(e){for(let t=0,n=this.count;t<n;t++)Bt.fromBufferAttribute(this,t),Bt.applyNormalMatrix(e),this.setXYZ(t,Bt.x,Bt.y,Bt.z);return this}transformDirection(e){for(let t=0,n=this.count;t<n;t++)Bt.fromBufferAttribute(this,t),Bt.transformDirection(e),this.setXYZ(t,Bt.x,Bt.y,Bt.z);return this}set(e,t=0){return this.array.set(e,t),this}getComponent(e,t){let n=this.array[e*this.itemSize+t];return this.normalized&&(n=this._denormalize(n)),n}setComponent(e,t,n){return this.normalized&&(n=this._normalize(n)),this.array[e*this.itemSize+t]=n,this}getX(e){let t=this.array[e*this.itemSize];return this.normalized&&(t=this._denormalize(t)),t}setX(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize]=t,this}getY(e){let t=this.array[e*this.itemSize+1];return this.normalized&&(t=this._denormalize(t)),t}setY(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize+1]=t,this}getZ(e){let t=this.array[e*this.itemSize+2];return this.normalized&&(t=this._denormalize(t)),t}setZ(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize+2]=t,this}getW(e){let t=this.array[e*this.itemSize+3];return this.normalized&&(t=this._denormalize(t)),t}setW(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize+3]=t,this}setXY(e,t,n){return e*=this.itemSize,this.normalized&&(t=this._normalize(t),n=this._normalize(n)),this.array[e+0]=t,this.array[e+1]=n,this}setXYZ(e,t,n,s){return e*=this.itemSize,this.normalized&&(t=this._normalize(t),n=this._normalize(n),s=this._normalize(s)),this.array[e+0]=t,this.array[e+1]=n,this.array[e+2]=s,this}setXYZW(e,t,n,s,r){return e*=this.itemSize,this.normalized&&(t=this._normalize(t),n=this._normalize(n),s=this._normalize(s),r=this._normalize(r)),this.array[e+0]=t,this.array[e+1]=n,this.array[e+2]=s,this.array[e+3]=r,this}onUpload(e){return this.onUploadCallback=e,this}clone(){return new this.constructor(this.array,this.itemSize).copy(this)}toJSON(){let e={itemSize:this.itemSize,type:this.array.constructor.name,array:Array.from(this.array),normalized:this.normalized};return e.name=this.name,e.usage=this.usage,e.gpuType=this.gpuType,e}dispose(){this.dispatchEvent({type:"dispose"})}_denormalize(e){let t=this._normalizationScale;return t!==void 0?Math.max(e/t,-1):Af(e,this.array)}_normalize(e){let t=this._normalizationScale;return t!==void 0?Math.round(e*t):Tf(e,this.array)}};var Xs=class extends Un{constructor(e,t,n){super(new Uint16Array(e),t,n)}};var qs=class extends Un{constructor(e,t,n){super(new Uint32Array(e),t,n)}};var Dt=class extends Un{constructor(e,t,n){super(new Float32Array(e),t,n)}},Bf=new di,Is=new F,Sl=new F,Pi=class{constructor(e=new F,t=-1){this.isSphere=!0,this.center=e,this.radius=t}set(e,t){return this.center.copy(e),this.radius=t,this}setFromPoints(e,t){let n=this.center;t!==void 0?n.copy(t):Bf.setFromPoints(e).getCenter(n);let s=0;for(let r=0,a=e.length;r<a;r++)s=Math.max(s,n.distanceToSquared(e[r]));return this.radius=Math.sqrt(s),this}copy(e){return this.center.copy(e.center),this.radius=e.radius,this}isEmpty(){return this.radius<0}makeEmpty(){return this.center.set(0,0,0),this.radius=-1,this}containsPoint(e){return e.distanceToSquared(this.center)<=this.radius*this.radius}distanceToPoint(e){return e.distanceTo(this.center)-this.radius}intersectsSphere(e){let t=this.radius+e.radius;return e.center.distanceToSquared(this.center)<=t*t}intersectsBox(e){return e.intersectsSphere(this)}intersectsPlane(e){return Math.abs(e.distanceToPoint(this.center))<=this.radius}clampPoint(e,t){let n=this.center.distanceToSquared(e);return t.copy(e),n>this.radius*this.radius&&(t.sub(this.center).normalize(),t.multiplyScalar(this.radius).add(this.center)),t}getBoundingBox(e){return this.isEmpty()?(e.makeEmpty(),e):(e.set(this.center,this.center),e.expandByScalar(this.radius),e)}applyMatrix4(e){return this.center.applyMatrix4(e),this.radius=this.radius*e.getMaxScaleOnAxis(),this}translate(e){return this.center.add(e),this}expandByPoint(e){if(this.isEmpty())return this.center.copy(e),this.radius=0,this;Is.subVectors(e,this.center);let t=Is.lengthSq();if(t>this.radius*this.radius){let n=Math.sqrt(t),s=(n-this.radius)*.5;this.center.addScaledVector(Is,s/n),this.radius+=s}return this}union(e){return e.isEmpty()?this:this.isEmpty()?(this.copy(e),this):(this.center.equals(e.center)===!0?this.radius=Math.max(this.radius,e.radius):(Sl.subVectors(e.center,this.center).setLength(e.radius),this.expandByPoint(Is.copy(e.center).add(Sl)),this.expandByPoint(Is.copy(e.center).sub(Sl))),this)}equals(e){return e.center.equals(this.center)&&e.radius===this.radius}clone(){return new this.constructor().copy(this)}toJSON(){return{radius:this.radius,center:this.center.toArray()}}fromJSON(e){return this.radius=e.radius,this.center.fromArray(e.center),this}},zf=0,yn=new wt,wl=new Jt,ts=new F,fn=new di,Ns=new di,Xt=new F,mn=class i extends Fn{constructor(){super(),this.isBufferGeometry=!0,Object.defineProperty(this,"id",{value:zf++}),this.uuid=Ss(),this.name="",this.type="BufferGeometry",this.index=null,this.indirect=null,this.indirectOffset=0,this.attributes={},this.morphAttributes={},this.morphTargetsRelative=!1,this.groups=[],this.boundingBox=null,this.boundingSphere=null,this.drawRange={start:0,count:1/0},this.userData={},this._transformed=!1}getIndex(){return this.index}setIndex(e){return Array.isArray(e)?this.index=new(Sf(e)?qs:Xs)(e,1):this.index=e,this}setIndirect(e,t=0){return this.indirect=e,this.indirectOffset=t,this}getIndirect(){return this.indirect}getAttribute(e){return this.attributes[e]}setAttribute(e,t){return this.attributes[e]=t,this}deleteAttribute(e){return delete this.attributes[e],this}hasAttribute(e){return this.attributes[e]!==void 0}addGroup(e,t,n=0){this.groups.push({start:e,count:t,materialIndex:n})}clearGroups(){this.groups=[]}setDrawRange(e,t){this.drawRange.start=e,this.drawRange.count=t}applyMatrix4(e){let t=this.attributes.position;t!==void 0&&(t.applyMatrix4(e),t.needsUpdate=!0);let n=this.attributes.normal;if(n!==void 0){let r=new je().getNormalMatrix(e);n.applyNormalMatrix(r),n.needsUpdate=!0}let s=this.attributes.tangent;return s!==void 0&&(s.transformDirection(e),s.needsUpdate=!0),this.boundingBox!==null&&this.computeBoundingBox(),this.boundingSphere!==null&&this.computeBoundingSphere(),this._transformed=!0,this}applyQuaternion(e){return yn.makeRotationFromQuaternion(e),this.applyMatrix4(yn),this}rotateX(e){return yn.makeRotationX(e),this.applyMatrix4(yn),this}rotateY(e){return yn.makeRotationY(e),this.applyMatrix4(yn),this}rotateZ(e){return yn.makeRotationZ(e),this.applyMatrix4(yn),this}translate(e,t,n){return yn.makeTranslation(e,t,n),this.applyMatrix4(yn),this}scale(e,t,n){return yn.makeScale(e,t,n),this.applyMatrix4(yn),this}lookAt(e){return wl.lookAt(e),wl.updateMatrix(),this.applyMatrix4(wl.matrix),this}center(){return this.computeBoundingBox(),this.boundingBox.getCenter(ts).negate(),this.translate(ts.x,ts.y,ts.z),this}setFromPoints(e){let t=this.getAttribute("position");if(t===void 0){let n=[];for(let s=0,r=e.length;s<r;s++){let a=e[s];n.push(a.x,a.y,a.z||0)}this.setAttribute("position",new Dt(n,3))}else{let n=Math.min(e.length,t.count);for(let s=0;s<n;s++){let r=e[s];t.setXYZ(s,r.x,r.y,r.z||0)}e.length>t.count&&Je("BufferGeometry: Buffer size too small for points data. Use .dispose() and create a new geometry."),t.needsUpdate=!0}return this}computeBoundingBox(){this.boundingBox===null&&(this.boundingBox=new di);let e=this.attributes.position,t=this.morphAttributes.position;if(e&&e.isGLBufferAttribute){Ke("BufferGeometry.computeBoundingBox(): GLBufferAttribute requires a manual bounding box.",this),this.boundingBox.set(new F(-1/0,-1/0,-1/0),new F(1/0,1/0,1/0));return}if(e!==void 0){if(this.boundingBox.setFromBufferAttribute(e),t)for(let n=0,s=t.length;n<s;n++){let r=t[n];fn.setFromBufferAttribute(r),this.morphTargetsRelative?(Xt.addVectors(this.boundingBox.min,fn.min),this.boundingBox.expandByPoint(Xt),Xt.addVectors(this.boundingBox.max,fn.max),this.boundingBox.expandByPoint(Xt)):(this.boundingBox.expandByPoint(fn.min),this.boundingBox.expandByPoint(fn.max))}}else this.boundingBox.makeEmpty();(isNaN(this.boundingBox.min.x)||isNaN(this.boundingBox.min.y)||isNaN(this.boundingBox.min.z))&&Ke('BufferGeometry.computeBoundingBox(): Computed min/max have NaN values. The "position" attribute is likely to have NaN values.',this)}computeBoundingSphere(){this.boundingSphere===null&&(this.boundingSphere=new Pi);let e=this.attributes.position,t=this.morphAttributes.position;if(e&&e.isGLBufferAttribute){Ke("BufferGeometry.computeBoundingSphere(): GLBufferAttribute requires a manual bounding sphere.",this),this.boundingSphere.set(new F,1/0);return}if(e){let n=this.boundingSphere.center;if(fn.setFromBufferAttribute(e),t)for(let r=0,a=t.length;r<a;r++){let o=t[r];Ns.setFromBufferAttribute(o),this.morphTargetsRelative?(Xt.addVectors(fn.min,Ns.min),fn.expandByPoint(Xt),Xt.addVectors(fn.max,Ns.max),fn.expandByPoint(Xt)):(fn.expandByPoint(Ns.min),fn.expandByPoint(Ns.max))}fn.getCenter(n);let s=0;for(let r=0,a=e.count;r<a;r++)Xt.fromBufferAttribute(e,r),s=Math.max(s,n.distanceToSquared(Xt));if(t)for(let r=0,a=t.length;r<a;r++){let o=t[r],l=this.morphTargetsRelative;for(let c=0,h=o.count;c<h;c++)Xt.fromBufferAttribute(o,c),l&&(ts.fromBufferAttribute(e,c),Xt.add(ts)),s=Math.max(s,n.distanceToSquared(Xt))}this.boundingSphere.radius=Math.sqrt(s),isNaN(this.boundingSphere.radius)&&Ke('BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The "position" attribute is likely to have NaN values.',this)}}computeTangents(){let e=this.index,t=this.attributes;if(e===null||t.position===void 0||t.normal===void 0||t.uv===void 0){Ke("BufferGeometry: .computeTangents() failed. Missing required attributes (index, position, normal or uv)");return}let n=t.position,s=t.normal,r=t.uv,a=this.getAttribute("tangent");(a===void 0||a.count!==n.count)&&(a=new Un(new Float32Array(4*n.count),4),this.setAttribute("tangent",a));let o=[],l=[],c=new Uint8Array(n.count);for(let U=0;U<n.count;U++)o[U]=new F,l[U]=new F;let h=new F,f=new F,d=new F,u=new Ce,p=new Ce,_=new Ce,g=new F,m=new F;function S(U,P,R){c[U]=c[P]=c[R]=1,h.fromBufferAttribute(n,U),f.fromBufferAttribute(n,P),d.fromBufferAttribute(n,R),u.fromBufferAttribute(r,U),p.fromBufferAttribute(r,P),_.fromBufferAttribute(r,R),f.sub(h),d.sub(h),p.sub(u),_.sub(u);let O=1/(p.x*_.y-_.x*p.y);isFinite(O)&&(g.copy(f).multiplyScalar(_.y).addScaledVector(d,-p.y).multiplyScalar(O),m.copy(d).multiplyScalar(p.x).addScaledVector(f,-_.x).multiplyScalar(O),o[U].add(g),o[P].add(g),o[R].add(g),l[U].add(m),l[P].add(m),l[R].add(m))}let A=this.groups;A.length===0&&(A=[{start:0,count:e.count}]);for(let U=0,P=A.length;U<P;++U){let R=A[U],O=R.start,W=R.count;for(let C=O,V=O+W;C<V;C+=3)S(e.getX(C+0),e.getX(C+1),e.getX(C+2))}let M=new F,b=new F,E=new F,x=new F;function w(U){E.fromBufferAttribute(s,U),x.copy(E);let P=o[U];M.copy(P),M.sub(E.multiplyScalar(E.dot(P))).normalize(),b.crossVectors(x,P);let O=b.dot(l[U])<0?-1:1;a.setXYZW(U,M.x,M.y,M.z,O)}for(let U=0,P=n.count;U<P;++U)c[U]&&w(U);this._transformed=!0}computeVertexNormals(){let e=this.index,t=this.getAttribute("position");if(t!==void 0){let n=this.getAttribute("normal");if(n===void 0||n.count!==t.count)n=new Un(new Float32Array(t.count*3),3),this.setAttribute("normal",n);else for(let d=0,u=n.count;d<u;d++)n.setXYZ(d,0,0,0);let s=new F,r=new F,a=new F,o=new F,l=new F,c=new F,h=new F,f=new F;if(e)for(let d=0,u=e.count;d<u;d+=3){let p=e.getX(d+0),_=e.getX(d+1),g=e.getX(d+2);s.fromBufferAttribute(t,p),r.fromBufferAttribute(t,_),a.fromBufferAttribute(t,g),h.subVectors(a,r),f.subVectors(s,r),h.cross(f),o.fromBufferAttribute(n,p),l.fromBufferAttribute(n,_),c.fromBufferAttribute(n,g),o.add(h),l.add(h),c.add(h),n.setXYZ(p,o.x,o.y,o.z),n.setXYZ(_,l.x,l.y,l.z),n.setXYZ(g,c.x,c.y,c.z)}else for(let d=0,u=t.count;d<u;d+=3)s.fromBufferAttribute(t,d+0),r.fromBufferAttribute(t,d+1),a.fromBufferAttribute(t,d+2),h.subVectors(a,r),f.subVectors(s,r),h.cross(f),n.setXYZ(d+0,h.x,h.y,h.z),n.setXYZ(d+1,h.x,h.y,h.z),n.setXYZ(d+2,h.x,h.y,h.z);this.normalizeNormals(),n.needsUpdate=!0}}normalizeNormals(){let e=this.attributes.normal;for(let t=0,n=e.count;t<n;t++)Xt.fromBufferAttribute(e,t),Xt.normalize(),e.setXYZ(t,Xt.x,Xt.y,Xt.z)}toNonIndexed(){function e(o,l){let c=o.array,h=o.itemSize,f=o.normalized,d=new c.constructor(l.length*h),u=0,p=0;for(let _=0,g=l.length;_<g;_++){o.isInterleavedBufferAttribute?u=l[_]*o.data.stride+o.offset:u=l[_]*h;for(let m=0;m<h;m++)d[p++]=c[u++]}return new Un(d,h,f)}if(this.index===null)return Je("BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed."),this;let t=new i,n=this.index.array,s=this.attributes;for(let o in s){let l=s[o],c=e(l,n);t.setAttribute(o,c)}let r=this.morphAttributes;for(let o in r){let l=[],c=r[o];for(let h=0,f=c.length;h<f;h++){let d=c[h],u=e(d,n);l.push(u)}t.morphAttributes[o]=l}t.morphTargetsRelative=this.morphTargetsRelative;let a=this.groups;for(let o=0,l=a.length;o<l;o++){let c=a[o];t.addGroup(c.start,c.count,c.materialIndex)}return t}toJSON(){let e={metadata:{version:4.7,type:"BufferGeometry",generator:"BufferGeometry.toJSON"}};if(e.uuid=this.uuid,e.type=this.parameters!==void 0&&this._transformed===!0?"BufferGeometry":this.type,e.name=this.name,Object.keys(this.userData).length>0&&(e.userData=this.userData),this.parameters!==void 0&&this._transformed!==!0){let l=this.parameters;for(let c in l)l[c]!==void 0&&(e[c]=l[c]);return e}e.data={attributes:{}};let t=this.index;t!==null&&(e.data.index={type:t.array.constructor.name,array:Array.prototype.slice.call(t.array)});let n=this.attributes;for(let l in n){let c=n[l];e.data.attributes[l]=c.toJSON(e.data)}let s={},r=!1;for(let l in this.morphAttributes){let c=this.morphAttributes[l],h=[];for(let f=0,d=c.length;f<d;f++){let u=c[f];h.push(u.toJSON(e.data))}h.length>0&&(s[l]=h,r=!0)}r&&(e.data.morphAttributes=s,e.data.morphTargetsRelative=this.morphTargetsRelative);let a=this.groups;a.length>0&&(e.data.groups=JSON.parse(JSON.stringify(a)));let o=this.boundingSphere;return o!==null&&(e.data.boundingSphere=o.toJSON()),e}clone(){return new this.constructor().copy(this)}copy(e){this.index=null,this.attributes={},this.morphAttributes={},this.groups=[],this.boundingBox=null,this.boundingSphere=null;let t={};this.name=e.name;let n=e.index;n!==null&&this.setIndex(n.clone());let s=e.attributes;for(let c in s){let h=s[c];this.setAttribute(c,h.clone(t))}let r=e.morphAttributes;for(let c in r){let h=[],f=r[c];for(let d=0,u=f.length;d<u;d++)h.push(f[d].clone(t));this.morphAttributes[c]=h}this.morphTargetsRelative=e.morphTargetsRelative;let a=e.groups;for(let c=0,h=a.length;c<h;c++){let f=a[c];this.addGroup(f.start,f.count,f.materialIndex)}let o=e.boundingBox;o!==null&&(this.boundingBox=o.clone());let l=e.boundingSphere;return l!==null&&(this.boundingSphere=l.clone()),this.drawRange.start=e.drawRange.start,this.drawRange.count=e.drawRange.count,this.userData=e.userData,this._transformed=e._transformed,this}dispose(){this.dispatchEvent({type:"dispose"})}};var El=new F,Vf=new F,Gf=new je,Rn=class{constructor(e=new F(1,0,0),t=0){this.isPlane=!0,this.normal=e,this.constant=t}set(e,t){return this.normal.copy(e),this.constant=t,this}setComponents(e,t,n,s){return this.normal.set(e,t,n),this.constant=s,this}setFromNormalAndCoplanarPoint(e,t){return this.normal.copy(e),this.constant=-t.dot(this.normal),this}setFromCoplanarPoints(e,t,n){let s=El.subVectors(n,t).cross(Vf.subVectors(e,t)).normalize();return this.setFromNormalAndCoplanarPoint(s,e),this}copy(e){return this.normal.copy(e.normal),this.constant=e.constant,this}normalize(){let e=1/this.normal.length();return this.normal.multiplyScalar(e),this.constant*=e,this}negate(){return this.constant*=-1,this.normal.negate(),this}distanceToPoint(e){return this.normal.dot(e)+this.constant}distanceToSphere(e){return this.distanceToPoint(e.center)-e.radius}projectPoint(e,t){return t.copy(e).addScaledVector(this.normal,-this.distanceToPoint(e))}intersectLine(e,t,n=!0){let s=e.delta(El),r=this.normal.dot(s);if(r===0)return this.distanceToPoint(e.start)===0?t.copy(e.start):null;let a=-(e.start.dot(this.normal)+this.constant)/r;return n===!0&&(a<0||a>1)?null:t.copy(e.start).addScaledVector(s,a)}intersectsLine(e){let t=this.distanceToPoint(e.start),n=this.distanceToPoint(e.end);return t<0&&n>0||n<0&&t>0}intersectsBox(e){return e.intersectsPlane(this)}intersectsSphere(e){return e.intersectsPlane(this)}coplanarPoint(e){return e.copy(this.normal).multiplyScalar(-this.constant)}applyMatrix4(e,t){let n=t||Gf.getNormalMatrix(e),s=this.coplanarPoint(El).applyMatrix4(e),r=this.normal.applyMatrix3(n).normalize();return this.constant=-s.dot(r),this}translate(e){return this.constant-=e.dot(this.normal),this}equals(e){return e.normal.equals(this.normal)&&e.constant===this.constant}clone(){return new this.constructor().copy(this)}toJSON(){return{normal:this.normal.toArray(),constant:this.constant}}fromJSON(e){return this.normal.fromArray(e.normal),this.constant=e.constant,this}},Hf=0,Bn=class extends Fn{constructor(){super(),this.isMaterial=!0,Object.defineProperty(this,"id",{value:Hf++}),this.uuid=Ss(),this.name="",this.type="Material",this.blending=ys,this.side=xi,this.vertexColors=!1,this.opacity=1,this.transparent=!1,this.alphaHash=!1,this.blendSrc=Jl,this.blendDst=$l,this.blendEquation=Di,this.blendSrcAlpha=null,this.blendDstAlpha=null,this.blendEquationAlpha=null,this.blendColor=new tt(0,0,0),this.blendAlpha=0,this.depthFunc=as,this.depthTest=!0,this.depthWrite=!0,this.stencilWriteMask=255,this.stencilFunc=cu,this.stencilRef=0,this.stencilFuncMask=255,this.stencilFail=fa,this.stencilZFail=fa,this.stencilZPass=fa,this.stencilWrite=!1,this.clippingPlanes=null,this.clipIntersection=!1,this.clipShadows=!1,this.shadowSide=null,this.colorWrite=!0,this.precision=null,this.polygonOffset=!1,this.polygonOffsetFactor=0,this.polygonOffsetUnits=0,this.dithering=!1,this.alphaToCoverage=!1,this.premultipliedAlpha=!1,this.forceSinglePass=!1,this.allowOverride=!0,this.visible=!0,this.toneMapped=!0,this.userData={},this.version=0,this._alphaTest=0}get alphaTest(){return this._alphaTest}set alphaTest(e){this._alphaTest>0!=e>0&&this.version++,this._alphaTest=e}onBeforeRender(){}onBeforeCompile(){}customProgramCacheKey(){return this.onBeforeCompile.toString()}setValues(e){if(e!==void 0)for(let t in e){let n=e[t];if(n===void 0){Je(`Material: parameter '${t}' has value of undefined.`);continue}let s=this[t];if(s===void 0){Je(`Material: '${t}' is not a property of THREE.${this.type}.`);continue}s&&s.isColor?s.set(n):s&&s.isVector2&&n&&n.isVector2||s&&s.isEuler&&n&&n.isEuler||s&&s.isVector3&&n&&n.isVector3?s.copy(n):this[t]=n}}toJSON(e){let t=e===void 0||typeof e=="string";t&&(e={textures:{},images:{}});let n={metadata:{version:4.7,type:"Material",generator:"Material.toJSON"}};n.uuid=this.uuid,n.type=this.type,n.blending=this.blending,n.side=this.side,n.shadowSide=this.shadowSide,n.vertexColors=this.vertexColors,n.opacity=this.opacity,n.transparent=this.transparent,n.blendSrc=this.blendSrc,n.blendDst=this.blendDst,n.blendEquation=this.blendEquation,n.blendSrcAlpha=this.blendSrcAlpha,n.blendDstAlpha=this.blendDstAlpha,n.blendEquationAlpha=this.blendEquationAlpha,n.blendColor=this.blendColor.getHex(),n.blendAlpha=this.blendAlpha,n.depthFunc=this.depthFunc,n.depthTest=this.depthTest,n.depthWrite=this.depthWrite,n.colorWrite=this.colorWrite,n.clipIntersection=this.clipIntersection,n.clipShadows=this.clipShadows,n.stencilWriteMask=this.stencilWriteMask,n.stencilFunc=this.stencilFunc,n.stencilRef=this.stencilRef,n.stencilFuncMask=this.stencilFuncMask,n.stencilFail=this.stencilFail,n.stencilZFail=this.stencilZFail,n.stencilZPass=this.stencilZPass,n.stencilWrite=this.stencilWrite,n.polygonOffset=this.polygonOffset,n.polygonOffsetFactor=this.polygonOffsetFactor,n.polygonOffsetUnits=this.polygonOffsetUnits,n.dithering=this.dithering,n.alphaTest=this.alphaTest,n.alphaHash=this.alphaHash,n.alphaToCoverage=this.alphaToCoverage,n.premultipliedAlpha=this.premultipliedAlpha,n.forceSinglePass=this.forceSinglePass,n.allowOverride=this.allowOverride,n.visible=this.visible,n.toneMapped=this.toneMapped,n.name=this.name,this.color&&this.color.isColor&&(n.color=this.color.getHex()),this.roughness!==void 0&&(n.roughness=this.roughness),this.metalness!==void 0&&(n.metalness=this.metalness),this.sheen!==void 0&&(n.sheen=this.sheen),this.sheenColor&&this.sheenColor.isColor&&(n.sheenColor=this.sheenColor.getHex()),this.sheenRoughness!==void 0&&(n.sheenRoughness=this.sheenRoughness),this.emissive&&this.emissive.isColor&&(n.emissive=this.emissive.getHex()),this.emissiveIntensity!==void 0&&(n.emissiveIntensity=this.emissiveIntensity),this.specular&&this.specular.isColor&&(n.specular=this.specular.getHex()),this.specularIntensity!==void 0&&(n.specularIntensity=this.specularIntensity),this.specularColor&&this.specularColor.isColor&&(n.specularColor=this.specularColor.getHex()),this.shininess!==void 0&&(n.shininess=this.shininess),this.clearcoat!==void 0&&(n.clearcoat=this.clearcoat),this.clearcoatRoughness!==void 0&&(n.clearcoatRoughness=this.clearcoatRoughness),this.diffuseRoughness!==void 0&&(n.diffuseRoughness=this.diffuseRoughness),this.diffuseRoughnessMap&&this.diffuseRoughnessMap.isTexture&&(n.diffuseRoughnessMap=this.diffuseRoughnessMap.toJSON(e).uuid),this.clearcoatMap&&this.clearcoatMap.isTexture&&(n.clearcoatMap=this.clearcoatMap.toJSON(e).uuid),this.clearcoatRoughnessMap&&this.clearcoatRoughnessMap.isTexture&&(n.clearcoatRoughnessMap=this.clearcoatRoughnessMap.toJSON(e).uuid),this.clearcoatNormalMap&&this.clearcoatNormalMap.isTexture&&(n.clearcoatNormalMap=this.clearcoatNormalMap.toJSON(e).uuid,n.clearcoatNormalScale=this.clearcoatNormalScale.toArray()),this.sheenColorMap&&this.sheenColorMap.isTexture&&(n.sheenColorMap=this.sheenColorMap.toJSON(e).uuid),this.sheenRoughnessMap&&this.sheenRoughnessMap.isTexture&&(n.sheenRoughnessMap=this.sheenRoughnessMap.toJSON(e).uuid),this.dispersion!==void 0&&(n.dispersion=this.dispersion),this.retroreflectivity!==void 0&&(n.retroreflectivity=this.retroreflectivity),this.iridescence!==void 0&&(n.iridescence=this.iridescence),this.iridescenceIOR!==void 0&&(n.iridescenceIOR=this.iridescenceIOR),this.iridescenceThicknessMinimum!==void 0&&(n.iridescenceThicknessMinimum=this.iridescenceThicknessMinimum),this.iridescenceThicknessMaximum!==void 0&&(n.iridescenceThicknessMaximum=this.iridescenceThicknessMaximum),this.iridescenceMap&&this.iridescenceMap.isTexture&&(n.iridescenceMap=this.iridescenceMap.toJSON(e).uuid),this.iridescenceThicknessMap&&this.iridescenceThicknessMap.isTexture&&(n.iridescenceThicknessMap=this.iridescenceThicknessMap.toJSON(e).uuid),this.anisotropy!==void 0&&(n.anisotropy=this.anisotropy),this.anisotropyRotation!==void 0&&(n.anisotropyRotation=this.anisotropyRotation),this.anisotropyMap&&this.anisotropyMap.isTexture&&(n.anisotropyMap=this.anisotropyMap.toJSON(e).uuid),this.map&&this.map.isTexture&&(n.map=this.map.toJSON(e).uuid),this.matcap&&this.matcap.isTexture&&(n.matcap=this.matcap.toJSON(e).uuid),this.alphaMap&&this.alphaMap.isTexture&&(n.alphaMap=this.alphaMap.toJSON(e).uuid),this.lightMap&&this.lightMap.isTexture&&(n.lightMap=this.lightMap.toJSON(e).uuid,n.lightMapIntensity=this.lightMapIntensity),this.aoMap&&this.aoMap.isTexture&&(n.aoMap=this.aoMap.toJSON(e).uuid,n.aoMapIntensity=this.aoMapIntensity),this.bumpMap&&this.bumpMap.isTexture&&(n.bumpMap=this.bumpMap.toJSON(e).uuid,n.bumpScale=this.bumpScale),this.normalMap&&this.normalMap.isTexture&&(n.normalMap=this.normalMap.toJSON(e).uuid,n.normalMapType=this.normalMapType,n.normalScale=this.normalScale.toArray()),this.displacementMap&&this.displacementMap.isTexture&&(n.displacementMap=this.displacementMap.toJSON(e).uuid,n.displacementScale=this.displacementScale,n.displacementBias=this.displacementBias),this.roughnessMap&&this.roughnessMap.isTexture&&(n.roughnessMap=this.roughnessMap.toJSON(e).uuid),this.metalnessMap&&this.metalnessMap.isTexture&&(n.metalnessMap=this.metalnessMap.toJSON(e).uuid),this.emissiveMap&&this.emissiveMap.isTexture&&(n.emissiveMap=this.emissiveMap.toJSON(e).uuid),this.specularMap&&this.specularMap.isTexture&&(n.specularMap=this.specularMap.toJSON(e).uuid),this.specularIntensityMap&&this.specularIntensityMap.isTexture&&(n.specularIntensityMap=this.specularIntensityMap.toJSON(e).uuid),this.specularColorMap&&this.specularColorMap.isTexture&&(n.specularColorMap=this.specularColorMap.toJSON(e).uuid),this.envMap&&this.envMap.isTexture&&(n.envMap=this.envMap.toJSON(e).uuid,this.combine!==void 0&&(n.combine=this.combine)),this.envMapRotation!==void 0&&(n.envMapRotation=this.envMapRotation.toArray()),this.envMapIntensity!==void 0&&(n.envMapIntensity=this.envMapIntensity),this.reflectivity!==void 0&&(n.reflectivity=this.reflectivity),this.refractionRatio!==void 0&&(n.refractionRatio=this.refractionRatio),this.gradientMap&&this.gradientMap.isTexture&&(n.gradientMap=this.gradientMap.toJSON(e).uuid),this.transmission!==void 0&&(n.transmission=this.transmission),this.transmissionMap&&this.transmissionMap.isTexture&&(n.transmissionMap=this.transmissionMap.toJSON(e).uuid),this.thickness!==void 0&&(n.thickness=this.thickness),this.thicknessMap&&this.thicknessMap.isTexture&&(n.thicknessMap=this.thicknessMap.toJSON(e).uuid),this.attenuationDistance!==void 0&&(n.attenuationDistance=this.attenuationDistance),this.attenuationColor!==void 0&&(n.attenuationColor=this.attenuationColor.getHex()),this.size!==void 0&&(n.size=this.size),this.sizeAttenuation!==void 0&&(n.sizeAttenuation=this.sizeAttenuation),Array.isArray(this.clippingPlanes)&&this.clippingPlanes.length>0&&(n.clippingPlanes=this.clippingPlanes.map(r=>r.toJSON())),this.rotation!==void 0&&(n.rotation=this.rotation),this.depthPacking!==void 0&&(n.depthPacking=this.depthPacking),this.linewidth!==void 0&&(n.linewidth=this.linewidth),this.linecap!==void 0&&(n.linecap=this.linecap),this.linejoin!==void 0&&(n.linejoin=this.linejoin),this.dashSize!==void 0&&(n.dashSize=this.dashSize),this.gapSize!==void 0&&(n.gapSize=this.gapSize),this.scale!==void 0&&(n.scale=this.scale),this.wireframe!==void 0&&(n.wireframe=this.wireframe),this.wireframeLinewidth!==void 0&&(n.wireframeLinewidth=this.wireframeLinewidth),this.wireframeLinecap!==void 0&&(n.wireframeLinecap=this.wireframeLinecap),this.wireframeLinejoin!==void 0&&(n.wireframeLinejoin=this.wireframeLinejoin),this.flatShading!==void 0&&(n.flatShading=this.flatShading),this.fog!==void 0&&(n.fog=this.fog),Object.keys(this.userData).length>0&&(n.userData=this.userData);function s(r){let a=[];for(let o in r){let l=r[o];delete l.metadata,a.push(l)}return a}if(t){let r=s(e.textures),a=s(e.images);r.length>0&&(n.textures=r),a.length>0&&(n.images=a)}return n}fromJSON(e,t){if(e.uuid!==void 0&&(this.uuid=e.uuid),e.name!==void 0&&(this.name=e.name),e.color!==void 0&&this.color!==void 0&&this.color.setHex(e.color),e.roughness!==void 0&&(this.roughness=e.roughness),e.metalness!==void 0&&(this.metalness=e.metalness),e.sheen!==void 0&&(this.sheen=e.sheen),e.sheenColor!==void 0&&(this.sheenColor=new tt().setHex(e.sheenColor)),e.sheenRoughness!==void 0&&(this.sheenRoughness=e.sheenRoughness),e.emissive!==void 0&&this.emissive!==void 0&&this.emissive.setHex(e.emissive),e.specular!==void 0&&this.specular!==void 0&&this.specular.setHex(e.specular),e.specularIntensity!==void 0&&(this.specularIntensity=e.specularIntensity),e.specularColor!==void 0&&this.specularColor!==void 0&&this.specularColor.setHex(e.specularColor),e.shininess!==void 0&&(this.shininess=e.shininess),e.clearcoat!==void 0&&(this.clearcoat=e.clearcoat),e.clearcoatRoughness!==void 0&&(this.clearcoatRoughness=e.clearcoatRoughness),e.diffuseRoughness!==void 0&&(this.diffuseRoughness=e.diffuseRoughness),e.dispersion!==void 0&&(this.dispersion=e.dispersion),e.retroreflectivity!==void 0&&(this.retroreflectivity=e.retroreflectivity),e.iridescence!==void 0&&(this.iridescence=e.iridescence),e.iridescenceIOR!==void 0&&(this.iridescenceIOR=e.iridescenceIOR),e.iridescenceThicknessMinimum!==void 0&&(this.iridescenceThicknessMinimum=e.iridescenceThicknessMinimum),e.iridescenceThicknessMaximum!==void 0&&(this.iridescenceThicknessMaximum=e.iridescenceThicknessMaximum),e.iridescenceThicknessRange!==void 0&&(this.iridescenceThicknessMinimum=e.iridescenceThicknessRange[0],this.iridescenceThicknessMaximum=e.iridescenceThicknessRange[1]),e.transmission!==void 0&&(this.transmission=e.transmission),e.thickness!==void 0&&(this.thickness=e.thickness),e.attenuationDistance!==void 0&&(this.attenuationDistance=e.attenuationDistance),e.attenuationColor!==void 0&&this.attenuationColor!==void 0&&this.attenuationColor.setHex(e.attenuationColor),e.anisotropy!==void 0&&(this.anisotropy=e.anisotropy),e.anisotropyRotation!==void 0&&(this.anisotropyRotation=e.anisotropyRotation),e.fog!==void 0&&(this.fog=e.fog),e.flatShading!==void 0&&(this.flatShading=e.flatShading),e.blending!==void 0&&(this.blending=e.blending),e.combine!==void 0&&(this.combine=e.combine),e.side!==void 0&&(this.side=e.side),e.shadowSide!==void 0&&(this.shadowSide=e.shadowSide),e.opacity!==void 0&&(this.opacity=e.opacity),e.transparent!==void 0&&(this.transparent=e.transparent),e.alphaTest!==void 0&&(this.alphaTest=e.alphaTest),e.alphaHash!==void 0&&(this.alphaHash=e.alphaHash),e.depthFunc!==void 0&&(this.depthFunc=e.depthFunc),e.depthTest!==void 0&&(this.depthTest=e.depthTest),e.depthWrite!==void 0&&(this.depthWrite=e.depthWrite),e.colorWrite!==void 0&&(this.colorWrite=e.colorWrite),e.clippingPlanes!==void 0&&(this.clippingPlanes=e.clippingPlanes.map(n=>new Rn().fromJSON(n))),e.clipIntersection!==void 0&&(this.clipIntersection=e.clipIntersection),e.clipShadows!==void 0&&(this.clipShadows=e.clipShadows),e.depthPacking!==void 0&&(this.depthPacking=e.depthPacking),e.blendSrc!==void 0&&(this.blendSrc=e.blendSrc),e.blendDst!==void 0&&(this.blendDst=e.blendDst),e.blendEquation!==void 0&&(this.blendEquation=e.blendEquation),e.blendSrcAlpha!==void 0&&(this.blendSrcAlpha=e.blendSrcAlpha),e.blendDstAlpha!==void 0&&(this.blendDstAlpha=e.blendDstAlpha),e.blendEquationAlpha!==void 0&&(this.blendEquationAlpha=e.blendEquationAlpha),e.blendColor!==void 0&&this.blendColor!==void 0&&this.blendColor.setHex(e.blendColor),e.blendAlpha!==void 0&&(this.blendAlpha=e.blendAlpha),e.stencilWriteMask!==void 0&&(this.stencilWriteMask=e.stencilWriteMask),e.stencilFunc!==void 0&&(this.stencilFunc=e.stencilFunc),e.stencilRef!==void 0&&(this.stencilRef=e.stencilRef),e.stencilFuncMask!==void 0&&(this.stencilFuncMask=e.stencilFuncMask),e.stencilFail!==void 0&&(this.stencilFail=e.stencilFail),e.stencilZFail!==void 0&&(this.stencilZFail=e.stencilZFail),e.stencilZPass!==void 0&&(this.stencilZPass=e.stencilZPass),e.stencilWrite!==void 0&&(this.stencilWrite=e.stencilWrite),e.wireframe!==void 0&&(this.wireframe=e.wireframe),e.wireframeLinewidth!==void 0&&(this.wireframeLinewidth=e.wireframeLinewidth),e.wireframeLinecap!==void 0&&(this.wireframeLinecap=e.wireframeLinecap),e.wireframeLinejoin!==void 0&&(this.wireframeLinejoin=e.wireframeLinejoin),e.rotation!==void 0&&(this.rotation=e.rotation),e.linewidth!==void 0&&(this.linewidth=e.linewidth),e.linecap!==void 0&&(this.linecap=e.linecap),e.linejoin!==void 0&&(this.linejoin=e.linejoin),e.dashSize!==void 0&&(this.dashSize=e.dashSize),e.gapSize!==void 0&&(this.gapSize=e.gapSize),e.scale!==void 0&&(this.scale=e.scale),e.polygonOffset!==void 0&&(this.polygonOffset=e.polygonOffset),e.polygonOffsetFactor!==void 0&&(this.polygonOffsetFactor=e.polygonOffsetFactor),e.polygonOffsetUnits!==void 0&&(this.polygonOffsetUnits=e.polygonOffsetUnits),e.dithering!==void 0&&(this.dithering=e.dithering),e.alphaToCoverage!==void 0&&(this.alphaToCoverage=e.alphaToCoverage),e.premultipliedAlpha!==void 0&&(this.premultipliedAlpha=e.premultipliedAlpha),e.forceSinglePass!==void 0&&(this.forceSinglePass=e.forceSinglePass),e.allowOverride!==void 0&&(this.allowOverride=e.allowOverride),e.visible!==void 0&&(this.visible=e.visible),e.toneMapped!==void 0&&(this.toneMapped=e.toneMapped),e.userData!==void 0&&(this.userData=e.userData),e.vertexColors!==void 0&&(typeof e.vertexColors=="number"?this.vertexColors=e.vertexColors>0:this.vertexColors=e.vertexColors),e.size!==void 0&&(this.size=e.size),e.sizeAttenuation!==void 0&&(this.sizeAttenuation=e.sizeAttenuation),e.map!==void 0&&(this.map=t[e.map]||null),e.matcap!==void 0&&(this.matcap=t[e.matcap]||null),e.alphaMap!==void 0&&(this.alphaMap=t[e.alphaMap]||null),e.bumpMap!==void 0&&(this.bumpMap=t[e.bumpMap]||null),e.bumpScale!==void 0&&(this.bumpScale=e.bumpScale),e.normalMap!==void 0&&(this.normalMap=t[e.normalMap]||null),e.normalMapType!==void 0&&(this.normalMapType=e.normalMapType),e.normalScale!==void 0){let n=e.normalScale;Array.isArray(n)===!1&&(n=[n,n]),this.normalScale=new Ce().fromArray(n)}return e.displacementMap!==void 0&&(this.displacementMap=t[e.displacementMap]||null),e.displacementScale!==void 0&&(this.displacementScale=e.displacementScale),e.displacementBias!==void 0&&(this.displacementBias=e.displacementBias),e.roughnessMap!==void 0&&(this.roughnessMap=t[e.roughnessMap]||null),e.metalnessMap!==void 0&&(this.metalnessMap=t[e.metalnessMap]||null),e.emissiveMap!==void 0&&(this.emissiveMap=t[e.emissiveMap]||null),e.emissiveIntensity!==void 0&&(this.emissiveIntensity=e.emissiveIntensity),e.specularMap!==void 0&&(this.specularMap=t[e.specularMap]||null),e.specularIntensityMap!==void 0&&(this.specularIntensityMap=t[e.specularIntensityMap]||null),e.specularColorMap!==void 0&&(this.specularColorMap=t[e.specularColorMap]||null),e.envMap!==void 0&&(this.envMap=t[e.envMap]||null),e.envMapRotation!==void 0&&this.envMapRotation.fromArray(e.envMapRotation),e.envMapIntensity!==void 0&&(this.envMapIntensity=e.envMapIntensity),e.reflectivity!==void 0&&(this.reflectivity=e.reflectivity),e.refractionRatio!==void 0&&(this.refractionRatio=e.refractionRatio),e.lightMap!==void 0&&(this.lightMap=t[e.lightMap]||null),e.lightMapIntensity!==void 0&&(this.lightMapIntensity=e.lightMapIntensity),e.aoMap!==void 0&&(this.aoMap=t[e.aoMap]||null),e.aoMapIntensity!==void 0&&(this.aoMapIntensity=e.aoMapIntensity),e.gradientMap!==void 0&&(this.gradientMap=t[e.gradientMap]||null),e.clearcoatMap!==void 0&&(this.clearcoatMap=t[e.clearcoatMap]||null),e.clearcoatRoughnessMap!==void 0&&(this.clearcoatRoughnessMap=t[e.clearcoatRoughnessMap]||null),e.clearcoatNormalMap!==void 0&&(this.clearcoatNormalMap=t[e.clearcoatNormalMap]||null),e.clearcoatNormalScale!==void 0&&(this.clearcoatNormalScale=new Ce().fromArray(e.clearcoatNormalScale)),e.diffuseRoughnessMap!==void 0&&(this.diffuseRoughnessMap=t[e.diffuseRoughnessMap]||null),e.iridescenceMap!==void 0&&(this.iridescenceMap=t[e.iridescenceMap]||null),e.iridescenceThicknessMap!==void 0&&(this.iridescenceThicknessMap=t[e.iridescenceThicknessMap]||null),e.transmissionMap!==void 0&&(this.transmissionMap=t[e.transmissionMap]||null),e.thicknessMap!==void 0&&(this.thicknessMap=t[e.thicknessMap]||null),e.anisotropyMap!==void 0&&(this.anisotropyMap=t[e.anisotropyMap]||null),e.sheenColorMap!==void 0&&(this.sheenColorMap=t[e.sheenColorMap]||null),e.sheenRoughnessMap!==void 0&&(this.sheenRoughnessMap=t[e.sheenRoughnessMap]||null),this}clone(){return new this.constructor().copy(this)}copy(e){this.name=e.name,this.blending=e.blending,this.side=e.side,this.vertexColors=e.vertexColors,this.opacity=e.opacity,this.transparent=e.transparent,this.blendSrc=e.blendSrc,this.blendDst=e.blendDst,this.blendEquation=e.blendEquation,this.blendSrcAlpha=e.blendSrcAlpha,this.blendDstAlpha=e.blendDstAlpha,this.blendEquationAlpha=e.blendEquationAlpha,this.blendColor.copy(e.blendColor),this.blendAlpha=e.blendAlpha,this.depthFunc=e.depthFunc,this.depthTest=e.depthTest,this.depthWrite=e.depthWrite,this.stencilWriteMask=e.stencilWriteMask,this.stencilFunc=e.stencilFunc,this.stencilRef=e.stencilRef,this.stencilFuncMask=e.stencilFuncMask,this.stencilFail=e.stencilFail,this.stencilZFail=e.stencilZFail,this.stencilZPass=e.stencilZPass,this.stencilWrite=e.stencilWrite;let t=e.clippingPlanes,n=null;if(t!==null){let s=t.length;n=new Array(s);for(let r=0;r!==s;++r)n[r]=t[r].clone()}return this.clippingPlanes=n,this.clipIntersection=e.clipIntersection,this.clipShadows=e.clipShadows,this.shadowSide=e.shadowSide,this.colorWrite=e.colorWrite,this.precision=e.precision,this.polygonOffset=e.polygonOffset,this.polygonOffsetFactor=e.polygonOffsetFactor,this.polygonOffsetUnits=e.polygonOffsetUnits,this.dithering=e.dithering,this.alphaTest=e.alphaTest,this.alphaHash=e.alphaHash,this.alphaToCoverage=e.alphaToCoverage,this.premultipliedAlpha=e.premultipliedAlpha,this.forceSinglePass=e.forceSinglePass,this.allowOverride=e.allowOverride,this.visible=e.visible,this.toneMapped=e.toneMapped,this.userData=JSON.parse(JSON.stringify(e.userData)),this}dispose(){this.dispatchEvent({type:"dispose"})}set needsUpdate(e){e===!0&&this.version++}};var Jn=new F,Al=new F,qr=new F,Yr=new F,Ys=class{constructor(e=new F,t=new F(0,0,-1)){this.origin=e,this.direction=t}set(e,t){return this.origin.copy(e),this.direction.copy(t),this}copy(e){return this.origin.copy(e.origin),this.direction.copy(e.direction),this}at(e,t){return t.copy(this.origin).addScaledVector(this.direction,e)}lookAt(e){return this.direction.copy(e).sub(this.origin).normalize(),this}recast(e){return this.origin.copy(this.at(e,Jn)),this}closestPointToPoint(e,t){t.subVectors(e,this.origin);let n=t.dot(this.direction);return n<0?t.copy(this.origin):t.copy(this.origin).addScaledVector(this.direction,n)}distanceToPoint(e){return Math.sqrt(this.distanceSqToPoint(e))}distanceSqToPoint(e){let t=Jn.subVectors(e,this.origin).dot(this.direction);return t<0?this.origin.distanceToSquared(e):(Jn.copy(this.origin).addScaledVector(this.direction,t),Jn.distanceToSquared(e))}distanceSqToSegment(e,t,n,s){Al.copy(e).add(t).multiplyScalar(.5),qr.copy(t).sub(e).normalize(),Yr.copy(this.origin).sub(Al);let r=e.distanceTo(t)*.5,a=-this.direction.dot(qr),o=Yr.dot(this.direction),l=-Yr.dot(qr),c=Yr.lengthSq(),h=Math.abs(1-a*a),f,d,u,p;if(h>0)if(f=a*l-o,d=a*o-l,p=r*h,f>=0)if(d>=-p)if(d<=p){let _=1/h;f*=_,d*=_,u=f*(f+a*d+2*o)+d*(a*f+d+2*l)+c}else d=r,f=Math.max(0,-(a*d+o)),u=-f*f+d*(d+2*l)+c;else d=-r,f=Math.max(0,-(a*d+o)),u=-f*f+d*(d+2*l)+c;else d<=-p?(f=Math.max(0,-(-a*r+o)),d=f>0?-r:Math.min(Math.max(-r,-l),r),u=-f*f+d*(d+2*l)+c):d<=p?(f=0,d=Math.min(Math.max(-r,-l),r),u=d*(d+2*l)+c):(f=Math.max(0,-(a*r+o)),d=f>0?r:Math.min(Math.max(-r,-l),r),u=-f*f+d*(d+2*l)+c);else d=a>0?-r:r,f=Math.max(0,-(a*d+o)),u=-f*f+d*(d+2*l)+c;return n&&n.copy(this.origin).addScaledVector(this.direction,f),s&&s.copy(Al).addScaledVector(qr,d),u}intersectSphere(e,t){if(e.radius<0)return null;Jn.subVectors(e.center,this.origin);let n=Jn.dot(this.direction),s=Jn.dot(Jn)-n*n,r=e.radius*e.radius;if(s>r)return null;let a=Math.sqrt(r-s),o=n-a,l=n+a;return l<0?null:o<0?this.at(l,t):this.at(o,t)}intersectsSphere(e){return e.radius<0?!1:this.distanceSqToPoint(e.center)<=e.radius*e.radius}distanceToPlane(e){let t=e.normal.dot(this.direction);if(t===0)return e.distanceToPoint(this.origin)===0?0:null;let n=-(this.origin.dot(e.normal)+e.constant)/t;return n>=0?n:null}intersectPlane(e,t){let n=this.distanceToPlane(e);return n===null?null:this.at(n,t)}intersectsPlane(e){let t=e.distanceToPoint(this.origin);return t===0||e.normal.dot(this.direction)*t<0}intersectBox(e,t){let n,s,r,a,o,l,c=1/this.direction.x,h=1/this.direction.y,f=1/this.direction.z,d=this.origin;return c>=0?(n=(e.min.x-d.x)*c,s=(e.max.x-d.x)*c):(n=(e.max.x-d.x)*c,s=(e.min.x-d.x)*c),h>=0?(r=(e.min.y-d.y)*h,a=(e.max.y-d.y)*h):(r=(e.max.y-d.y)*h,a=(e.min.y-d.y)*h),n>a||r>s||((r>n||isNaN(n))&&(n=r),(a<s||isNaN(s))&&(s=a),f>=0?(o=(e.min.z-d.z)*f,l=(e.max.z-d.z)*f):(o=(e.max.z-d.z)*f,l=(e.min.z-d.z)*f),n>l||o>s)||((o>n||n!==n)&&(n=o),(l<s||s!==s)&&(s=l),s<0)?null:this.at(n>=0?n:s,t)}intersectsBox(e){return this.intersectBox(e,Jn)!==null}intersectTriangle(e,t,n,s,r){let a=this.origin,o=this.direction,l=o.x,c=o.y,h=o.z,f=e.x-a.x,d=e.y-a.y,u=e.z-a.z,p=t.x-a.x,_=t.y-a.y,g=t.z-a.z,m=n.x-a.x,S=n.y-a.y,A=n.z-a.z,M=Math.abs(l),b=Math.abs(c),E=Math.abs(h),x,w,U,P,R,O,W,C,V,Q,q,ae;if(M>=b&&M>=E?(U=l,O=f,V=p,ae=m,l>=0?(x=c,w=h,P=d,R=u,W=_,C=g,Q=S,q=A):(x=h,w=c,P=u,R=d,W=g,C=_,Q=A,q=S)):b>=E?(U=c,O=d,V=_,ae=S,c>=0?(x=h,w=l,P=u,R=f,W=g,C=p,Q=A,q=m):(x=l,w=h,P=f,R=u,W=p,C=g,Q=m,q=A)):(U=h,O=u,V=g,ae=A,h>=0?(x=l,w=c,P=f,R=d,W=p,C=_,Q=m,q=S):(x=c,w=l,P=d,R=f,W=_,C=p,Q=S,q=m)),U===0)return null;let J=x/U,D=w/U,Y=1/U,ue=P-J*O,Le=R-D*O,N=W-J*V,G=C-D*V,oe=Q-J*ae,Ae=q-D*ae,le=oe*G-Ae*N,Fe=ue*Ae-Le*oe,He=N*Le-G*ue;if(s){if(le<0||Fe<0||He<0)return null}else if((le<0||Fe<0||He<0)&&(le>0||Fe>0||He>0))return null;let ze=le+Fe+He;if(ze===0)return null;let qe=Y*(le*O+Fe*V+He*ae);return(ze>0?qe<0:qe>0)?null:this.at(qe/ze,r)}applyMatrix4(e){return this.origin.applyMatrix4(e),this.direction.transformDirection(e),this}equals(e){return e.origin.equals(this.origin)&&e.direction.equals(this.direction)}clone(){return new this.constructor().copy(this)}},Ra=class extends Bn{constructor(e){super(),this.isMeshBasicMaterial=!0,this.type="MeshBasicMaterial",this.color=new tt(16777215),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new ei,this.combine=Kl,this.reflectivity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.specularMap=e.specularMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapRotation.copy(e.envMapRotation),this.combine=e.combine,this.reflectivity=e.reflectivity,this.refractionRatio=e.refractionRatio,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.fog=e.fog,this}},gh=new wt,Ti=new Ys,Zr=new Pi,xh=new F,Jr=new F,$r=new F,Kr=new F,Tl=new F,Qr=new F,vh=new F,jr=new F,gn=class extends Jt{constructor(e=new mn,t=new Ra){super(),this.isMesh=!0,this.type="Mesh",this.geometry=e,this.material=t,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.count=1,this.updateMorphTargets()}copy(e,t){return super.copy(e,t),e.morphTargetInfluences!==void 0?this.morphTargetInfluences=e.morphTargetInfluences.slice():this.morphTargetInfluences=void 0,e.morphTargetDictionary!==void 0?this.morphTargetDictionary=Object.assign({},e.morphTargetDictionary):this.morphTargetDictionary=void 0,this.material=Array.isArray(e.material)?e.material.slice():e.material,this.geometry=e.geometry,this}updateMorphTargets(){let t=this.geometry.morphAttributes,n=Object.keys(t);if(n.length>0){let s=t[n[0]];if(s!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let r=0,a=s.length;r<a;r++){let o=s[r].name||String(r);this.morphTargetInfluences.push(0),this.morphTargetDictionary[o]=r}}}}getVertexPosition(e,t){let n=this.geometry,s=n.attributes.position,r=n.morphAttributes.position,a=n.morphTargetsRelative;t.fromBufferAttribute(s,e);let o=this.morphTargetInfluences;if(r&&o){Qr.set(0,0,0);for(let l=0,c=r.length;l<c;l++){let h=o[l],f=r[l];h!==0&&(Tl.fromBufferAttribute(f,e),a?Qr.addScaledVector(Tl,h):Qr.addScaledVector(Tl.sub(t),h))}t.add(Qr)}return t}intersectsFrustum(e){return e.intersectsObject(this)}raycast(e,t){let n=this.geometry,s=this.material,r=this.matrixWorld;s!==void 0&&(n.boundingSphere===null&&n.computeBoundingSphere(),Zr.copy(n.boundingSphere),Zr.applyMatrix4(r),Ti.copy(e.ray).recast(e.near),!(Zr.containsPoint(Ti.origin)===!1&&(Ti.intersectSphere(Zr,xh)===null||Ti.origin.distanceToSquared(xh)>(e.far-e.near)**2))&&(gh.copy(r).invert(),Ti.copy(e.ray).applyMatrix4(gh),!(n.boundingBox!==null&&Ti.intersectsBox(n.boundingBox)===!1)&&this._computeIntersections(e,t,Ti)))}_computeIntersections(e,t,n){let s,r=this.geometry,a=this.material,o=r.index,l=r.attributes.position,c=r.attributes.uv,h=r.attributes.uv1,f=r.attributes.normal,d=r.groups,u=r.drawRange;if(o!==null)if(Array.isArray(a))for(let p=0,_=d.length;p<_;p++){let g=d[p],m=a[g.materialIndex],S=Math.max(g.start,u.start),A=Math.min(o.count,Math.min(g.start+g.count,u.start+u.count));for(let M=S,b=A;M<b;M+=3){let E=o.getX(M),x=o.getX(M+1),w=o.getX(M+2);s=ea(this,m,e,n,c,h,f,E,x,w),s&&(s.faceIndex=Math.floor(M/3),s.face.materialIndex=g.materialIndex,t.push(s))}}else{let p=Math.max(0,u.start),_=Math.min(o.count,u.start+u.count);for(let g=p,m=_;g<m;g+=3){let S=o.getX(g),A=o.getX(g+1),M=o.getX(g+2);s=ea(this,a,e,n,c,h,f,S,A,M),s&&(s.faceIndex=Math.floor(g/3),t.push(s))}}else if(l!==void 0)if(Array.isArray(a))for(let p=0,_=d.length;p<_;p++){let g=d[p],m=a[g.materialIndex],S=Math.max(g.start,u.start),A=Math.min(l.count,Math.min(g.start+g.count,u.start+u.count));for(let M=S,b=A;M<b;M+=3){let E=M,x=M+1,w=M+2;s=ea(this,m,e,n,c,h,f,E,x,w),s&&(s.faceIndex=Math.floor(M/3),s.face.materialIndex=g.materialIndex,t.push(s))}}else{let p=Math.max(0,u.start),_=Math.min(l.count,u.start+u.count);for(let g=p,m=_;g<m;g+=3){let S=g,A=g+1,M=g+2;s=ea(this,a,e,n,c,h,f,S,A,M),s&&(s.faceIndex=Math.floor(g/3),t.push(s))}}}};function Wf(i,e,t,n,s,r,a,o){let l;if(e.side===an?l=n.intersectTriangle(a,r,s,!0,o):l=n.intersectTriangle(s,r,a,e.side===xi,o),l===null)return null;jr.copy(o),jr.applyMatrix4(i.matrixWorld);let c=t.ray.origin.distanceTo(jr);return c<t.near||c>t.far?null:{distance:c,point:jr.clone(),object:i}}function ea(i,e,t,n,s,r,a,o,l,c){i.getVertexPosition(o,Jr),i.getVertexPosition(l,$r),i.getVertexPosition(c,Kr);let h=Wf(i,e,t,n,Jr,$r,Kr,vh);if(h){let f=new F;$n.getBarycoord(vh,Jr,$r,Kr,f),s&&(h.uv=$n.getInterpolatedAttribute(s,o,l,c,f,new Ce)),r&&(h.uv1=$n.getInterpolatedAttribute(r,o,l,c,f,new Ce)),a&&(h.normal=$n.getInterpolatedAttribute(a,o,l,c,f,new F),h.normal.dot(n.direction)>0&&h.normal.multiplyScalar(-1));let d={a:o,b:l,c,normal:new F,materialIndex:0};$n.getNormal(Jr,$r,Kr,d.normal),h.face=d,h.barycoord=f}return h}var Pa=class extends ln{constructor(e=null,t=1,n=1,s,r,a,o,l,c=qt,h=qt,f,d){super(null,a,o,l,c,h,s,r,f,d),this.isDataTexture=!0,this.image={data:e,width:t,height:n},this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}};var Ci=new Pi,Xf=new Ce(.5,.5),ta=new F,fi=class{constructor(e=new Rn,t=new Rn,n=new Rn,s=new Rn,r=new Rn,a=new Rn){this.planes=[e,t,n,s,r,a]}set(e,t,n,s,r,a){let o=this.planes;return o[0].copy(e),o[1].copy(t),o[2].copy(n),o[3].copy(s),o[4].copy(r),o[5].copy(a),this}copy(e){let t=this.planes;for(let n=0;n<6;n++)t[n].copy(e.planes[n]);return this}setFromProjectionMatrix(e,t=bn,n=!1){let s=this.planes,r=e.elements,a=r[0],o=r[1],l=r[2],c=r[3],h=r[4],f=r[5],d=r[6],u=r[7],p=r[8],_=r[9],g=r[10],m=r[11],S=r[12],A=r[13],M=r[14],b=r[15];if(s[0].setComponents(c-a,u-h,m-p,b-S).normalize(),s[1].setComponents(c+a,u+h,m+p,b+S).normalize(),s[2].setComponents(c+o,u+f,m+_,b+A).normalize(),s[3].setComponents(c-o,u-f,m-_,b-A).normalize(),n)s[4].setComponents(l,d,g,M).normalize(),s[5].setComponents(c-l,u-d,m-g,b-M).normalize();else if(s[4].setComponents(c-l,u-d,m-g,b-M).normalize(),t===bn)s[5].setComponents(c+l,u+d,m+g,b+M).normalize();else if(t===os)s[5].setComponents(l,d,g,M).normalize();else throw new Error("THREE.Frustum.setFromProjectionMatrix(): Invalid coordinate system: "+t);return this}intersectsObject(e){if(e.boundingSphere!==void 0)e.boundingSphere===null&&e.computeBoundingSphere(),Ci.copy(e.boundingSphere).applyMatrix4(e.matrixWorld);else{let t=e.geometry;t.boundingSphere===null&&t.computeBoundingSphere(),Ci.copy(t.boundingSphere).applyMatrix4(e.matrixWorld)}return this.intersectsSphere(Ci)}intersectsSprite(e){Ci.center.set(0,0,0);let t=Xf.distanceTo(e.center);return Ci.radius=.7071067811865476+t,Ci.applyMatrix4(e.matrixWorld),this.intersectsSphere(Ci)}intersectsSphere(e){let t=this.planes,n=e.center,s=-e.radius;for(let r=0;r<6;r++)if(t[r].distanceToPoint(n)<s)return!1;return!0}intersectsBox(e){let t=this.planes;for(let n=0;n<6;n++){let s=t[n];if(ta.x=s.normal.x>0?e.max.x:e.min.x,ta.y=s.normal.y>0?e.max.y:e.min.y,ta.z=s.normal.z>0?e.max.z:e.min.z,s.distanceToPoint(ta)<0)return!1}return!0}containsPoint(e){let t=this.planes;for(let n=0;n<6;n++)if(t[n].distanceToPoint(e)<0)return!1;return!0}clone(){return new this.constructor().copy(this)}},_h=new wt,Ia=class i{constructor(){this.coordinateSystem=bn,this._frustums=[],this._count=0}setFromArrayCamera(e){let t=e.cameras,n=this._frustums;for(let s=0;s<t.length;s++){let r=t[s];_h.multiplyMatrices(r.projectionMatrix,r.matrixWorldInverse),n[s]===void 0&&(n[s]=new fi),n[s].setFromProjectionMatrix(_h,r.coordinateSystem,r.reversedDepth)}return this._count=t.length,this}getFrustum(e){return this._frustums[e]}intersectsObject(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsObject(e))return!0;return!1}intersectsSprite(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsSprite(e))return!0;return!1}intersectsSphere(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsSphere(e))return!0;return!1}intersectsBox(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsBox(e))return!0;return!1}containsPoint(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].containsPoint(e))return!0;return!1}copy(e){this.coordinateSystem=e.coordinateSystem;let t=this._frustums,n=e._frustums;for(let s=0;s<e._count;s++)t[s]===void 0&&(t[s]=new fi),t[s].copy(n[s]);return this._count=e._count,this}clone(){return new i().copy(this)}};var Ii=class extends Bn{constructor(e){super(),this.isLineBasicMaterial=!0,this.type="LineBasicMaterial",this.color=new tt(16777215),this.map=null,this.linewidth=1,this.linecap="round",this.linejoin="round",this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.linewidth=e.linewidth,this.linecap=e.linecap,this.linejoin=e.linejoin,this.fog=e.fog,this}},Na=new F,La=new F,yh=new wt,Ls=new Ys,na=new Pi,Cl=new F,bh=new F,ka=class extends Jt{constructor(e=new mn,t=new Ii){super(),this.isLine=!0,this.type="Line",this.geometry=e,this.material=t,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.updateMorphTargets()}copy(e,t){return super.copy(e,t),e.morphTargetInfluences!==void 0?this.morphTargetInfluences=e.morphTargetInfluences.slice():this.morphTargetInfluences=void 0,e.morphTargetDictionary!==void 0?this.morphTargetDictionary=Object.assign({},e.morphTargetDictionary):this.morphTargetDictionary=void 0,this.material=Array.isArray(e.material)?e.material.slice():e.material,this.geometry=e.geometry,this}computeLineDistances(){let e=this.geometry;if(e.index===null){let t=e.attributes.position,n=[0];for(let s=1,r=t.count;s<r;s++)Na.fromBufferAttribute(t,s-1),La.fromBufferAttribute(t,s),n[s]=n[s-1],n[s]+=Na.distanceTo(La);e.setAttribute("lineDistance",new Dt(n,1))}else Je("Line.computeLineDistances(): Computation only possible with non-indexed BufferGeometry.");return this}intersectsFrustum(e){return e.intersectsObject(this)}raycast(e,t){let n=this.geometry,s=this.matrixWorld,r=e.params.Line.threshold,a=n.drawRange;if(n.boundingSphere===null&&n.computeBoundingSphere(),na.copy(n.boundingSphere),na.applyMatrix4(s),na.radius+=r,e.ray.intersectsSphere(na)===!1)return;yh.copy(s).invert(),Ls.copy(e.ray).applyMatrix4(yh);let o=r/((this.scale.x+this.scale.y+this.scale.z)/3),l=o*o,c=this.isLineSegments?2:1,h=n.index,d=n.attributes.position;if(h!==null){let u=Math.max(0,a.start),p=Math.min(h.count,a.start+a.count);for(let _=u,g=p-1;_<g;_+=c){let m=h.getX(_),S=h.getX(_+1),A=ia(this,e,Ls,l,m,S,_);A&&t.push(A)}if(this.isLineLoop){let _=h.getX(p-1),g=h.getX(u),m=ia(this,e,Ls,l,_,g,p-1);m&&t.push(m)}}else{let u=Math.max(0,a.start),p=Math.min(d.count,a.start+a.count);for(let _=u,g=p-1;_<g;_+=c){let m=ia(this,e,Ls,l,_,_+1,_);m&&t.push(m)}if(this.isLineLoop){let _=ia(this,e,Ls,l,p-1,u,p-1);_&&t.push(_)}}}updateMorphTargets(){let t=this.geometry.morphAttributes,n=Object.keys(t);if(n.length>0){let s=t[n[0]];if(s!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let r=0,a=s.length;r<a;r++){let o=s[r].name||String(r);this.morphTargetInfluences.push(0),this.morphTargetDictionary[o]=r}}}}};function ia(i,e,t,n,s,r,a){let o=i.geometry.attributes.position;if(Na.fromBufferAttribute(o,s),La.fromBufferAttribute(o,r),t.distanceSqToSegment(Na,La,Cl,bh)>n)return;Cl.applyMatrix4(i.matrixWorld);let c=e.ray.origin.distanceTo(Cl);if(!(c<e.near||c>e.far))return{distance:c,point:bh.clone().applyMatrix4(i.matrixWorld),index:a,face:null,faceIndex:null,barycoord:null,object:i}}var Mh=new F,Sh=new F,us=class extends ka{constructor(e,t){super(e,t),this.isLineSegments=!0,this.type="LineSegments"}computeLineDistances(){let e=this.geometry;if(e.index===null){let t=e.attributes.position,n=[];for(let s=0,r=t.count;s<r;s+=2)Mh.fromBufferAttribute(t,s),Sh.fromBufferAttribute(t,s+1),n[s]=s===0?0:n[s-1],n[s+1]=n[s]+Mh.distanceTo(Sh);e.setAttribute("lineDistance",new Dt(n,1))}else Je("LineSegments.computeLineDistances(): Computation only possible with non-indexed BufferGeometry.");return this}};var Zs=class extends ln{constructor(e=[],t=Ui,n,s,r,a,o,l,c,h){super(e,t,n,s,r,a,o,l,c,h),this.isCubeTexture=!0,this.flipY=!1}get images(){return this.image}set images(e){this.image=e}};var ti=class extends ln{constructor(e,t,n=Pn,s,r,a,o=qt,l=qt,c,h=jn,f=1){if(h!==jn&&h!==ii)throw new Error("THREE.DepthTexture: format must be either THREE.DepthFormat or THREE.DepthStencilFormat");let d={width:e,height:t,depth:f};super(d,s,r,a,o,l,h,n,c),this.isDepthTexture=!0,this.flipY=!1,this.generateMipmaps=!1,this.compareFunction=null}copy(e){return super.copy(e),this.source=new cs(Object.assign({},e.image)),this.compareFunction=e.compareFunction,this}toJSON(e){let t=super.toJSON(e);return t.compareFunction=this.compareFunction,t}},Js=class extends ti{constructor(e,t=Pn,n=Ui,s,r,a=qt,o=qt,l,c=jn){let h={width:e,height:e,depth:1},f=[h,h,h,h,h,h];super(e,e,t,n,s,r,a,o,l,c),this.image=f,this.isCubeDepthTexture=!0,this.isCubeTexture=!0}get images(){return this.image}set images(e){this.image=e}},$s=class extends ln{constructor(e=null){super(),this.sourceTexture=e,this.isExternalTexture=!0}copy(e){return super.copy(e),this.sourceTexture=e.sourceTexture,this}},ds=class i extends mn{constructor(e=1,t=1,n=1,s=1,r=1,a=1){super(),this.type="BoxGeometry",this.parameters={width:e,height:t,depth:n,widthSegments:s,heightSegments:r,depthSegments:a};let o=this;s=Math.floor(s),r=Math.floor(r),a=Math.floor(a);let l=[],c=[],h=[],f=[],d=0,u=0;p("z","y","x",-1,-1,n,t,e,a,r,0),p("z","y","x",1,-1,n,t,-e,a,r,1),p("x","z","y",1,1,e,n,t,s,a,2),p("x","z","y",1,-1,e,n,-t,s,a,3),p("x","y","z",1,-1,e,t,n,s,r,4),p("x","y","z",-1,-1,e,t,-n,s,r,5),this.setIndex(l),this.setAttribute("position",new Dt(c,3)),this.setAttribute("normal",new Dt(h,3)),this.setAttribute("uv",new Dt(f,2));function p(_,g,m,S,A,M,b,E,x,w,U){let P=M/x,R=b/w,O=M/2,W=b/2,C=E/2,V=x+1,Q=w+1,q=0,ae=0,J=new F;for(let D=0;D<Q;D++){let Y=D*R-W;for(let ue=0;ue<V;ue++){let Le=ue*P-O;J[_]=Le*S,J[g]=Y*A,J[m]=C,c.push(J.x,J.y,J.z),J[_]=0,J[g]=0,J[m]=E>0?1:-1,h.push(J.x,J.y,J.z),f.push(ue/x),f.push(1-D/w),q+=1}}for(let D=0;D<w;D++)for(let Y=0;Y<x;Y++){let ue=d+Y+V*D,Le=d+Y+V*(D+1),N=d+(Y+1)+V*(D+1),G=d+(Y+1)+V*D;l.push(ue,Le,G),l.push(Le,N,G),ae+=6}o.addGroup(u,ae,U),u+=ae,d+=q}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new i(e.width,e.height,e.depth,e.widthSegments,e.heightSegments,e.depthSegments)}};var Ks=class i extends mn{constructor(e=1,t=32,n=0,s=Math.PI*2){super(),this.type="CircleGeometry",this.parameters={radius:e,segments:t,thetaStart:n,thetaLength:s},t=Math.max(3,t);let r=[],a=[],o=[],l=[],c=new F,h=new Ce;a.push(0,0,0),o.push(0,0,1),l.push(.5,.5);for(let f=0,d=3;f<=t;f++,d+=3){let u=n+f/t*s;c.x=e*Math.cos(u),c.y=e*Math.sin(u),a.push(c.x,c.y,c.z),o.push(0,0,1),h.x=(a[d]/e+1)/2,h.y=(a[d+1]/e+1)/2,l.push(h.x,h.y)}for(let f=1;f<=t;f++)r.push(f,f+1,0);this.setIndex(r),this.setAttribute("position",new Dt(a,3)),this.setAttribute("normal",new Dt(o,3)),this.setAttribute("uv",new Dt(l,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new i(e.radius,e.segments,e.thetaStart,e.thetaLength)}};var sa=new F,ra=new F,Rl=new F,aa=new $n,Qs=class extends mn{constructor(e=null,t=1){if(super(),this.type="EdgesGeometry",this.parameters={geometry:e,thresholdAngle:t},e!==null){let s=Math.pow(10,4),r=Math.cos(pa*t),a=e.getIndex(),o=e.getAttribute("position"),l=a?a.count:o.count,c=[0,0,0],h=["a","b","c"],f=new Array(3),d=new Map,u=[];for(let p=0;p<l;p+=3){a?(c[0]=a.getX(p),c[1]=a.getX(p+1),c[2]=a.getX(p+2)):(c[0]=p,c[1]=p+1,c[2]=p+2);let{a:_,b:g,c:m}=aa;if(_.fromBufferAttribute(o,c[0]),g.fromBufferAttribute(o,c[1]),m.fromBufferAttribute(o,c[2]),aa.getNormal(Rl),f[0]=`${Math.round(_.x*s)},${Math.round(_.y*s)},${Math.round(_.z*s)}`,f[1]=`${Math.round(g.x*s)},${Math.round(g.y*s)},${Math.round(g.z*s)}`,f[2]=`${Math.round(m.x*s)},${Math.round(m.y*s)},${Math.round(m.z*s)}`,!(f[0]===f[1]||f[1]===f[2]||f[2]===f[0]))for(let S=0;S<3;S++){let A=(S+1)%3,M=f[S],b=f[A],E=aa[h[S]],x=aa[h[A]],w=`${M}_${b}`,U=`${b}_${M}`,P=d.get(U);P?(Rl.dot(P.normal)<=r&&(u.push(E.x,E.y,E.z),u.push(x.x,x.y,x.z)),d.set(U,null)):d.has(w)||d.set(w,{index0:c[S],index1:c[A],normal:Rl.clone()})}}for(let p of d.values())if(p){let{index0:_,index1:g}=p;sa.fromBufferAttribute(o,_),ra.fromBufferAttribute(o,g),u.push(sa.x,sa.y,sa.z),u.push(ra.x,ra.y,ra.z)}this.setAttribute("position",new Dt(u,3))}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}},xn=class{constructor(){this.type="Curve",this.arcLengthDivisions=200,this.needsUpdate=!1,this.cacheArcLengths=null}getPoint(){Je("Curve: .getPoint() not implemented.")}getPointAt(e,t){let n=this.getUtoTmapping(e);return this.getPoint(n,t)}getPoints(e=5){let t=[];for(let n=0;n<=e;n++)t.push(this.getPoint(n/e));return t}getSpacedPoints(e=5){let t=[];for(let n=0;n<=e;n++)t.push(this.getPointAt(n/e));return t}getLength(){let e=this.getLengths();return e[e.length-1]}getLengths(e=this.arcLengthDivisions){if(this.cacheArcLengths&&this.cacheArcLengths.length===e+1&&!this.needsUpdate)return this.cacheArcLengths;this.needsUpdate=!1;let t=[],n,s=this.getPoint(0),r=0;t.push(0);for(let a=1;a<=e;a++)n=this.getPoint(a/e),r+=n.distanceTo(s),t.push(r),s=n;return this.cacheArcLengths=t,t}updateArcLengths(){this.needsUpdate=!0,this.getLengths()}getUtoTmapping(e,t=null){let n=this.getLengths(),s=0,r=n.length,a;t?a=t:a=e*n[r-1];let o=0,l=r-1,c;for(;o<=l;)if(s=Math.floor(o+(l-o)/2),c=n[s]-a,c<0)o=s+1;else if(c>0)l=s-1;else{l=s;break}if(s=l,n[s]===a)return s/(r-1);let h=n[s],d=n[s+1]-h,u=(a-h)/d;return(s+u)/(r-1)}getTangent(e,t){let s=e-1e-4,r=e+1e-4;s<0&&(s=0),r>1&&(r=1);let a=this.getPoint(s),o=this.getPoint(r),l=t||(a.isVector2?new Ce:new F);return l.copy(o).sub(a).normalize(),l}getTangentAt(e,t){let n=this.getUtoTmapping(e);return this.getTangent(n,t)}computeFrenetFrames(e,t=!1){let n=new F,s=[],r=[],a=[],o=new F,l=new wt;for(let u=0;u<=e;u++){let p=u/e;s[u]=this.getTangentAt(p,new F)}r[0]=new F,a[0]=new F;let c=Number.MAX_VALUE,h=Math.abs(s[0].x),f=Math.abs(s[0].y),d=Math.abs(s[0].z);h<=c&&(c=h,n.set(1,0,0)),f<=c&&(c=f,n.set(0,1,0)),d<=c&&n.set(0,0,1),o.crossVectors(s[0],n).normalize(),r[0].crossVectors(s[0],o),a[0].crossVectors(s[0],r[0]);for(let u=1;u<=e;u++){if(r[u]=r[u-1].clone(),a[u]=a[u-1].clone(),o.crossVectors(s[u-1],s[u]),o.length()>Number.EPSILON){o.normalize();let p=Math.acos(ft(s[u-1].dot(s[u]),-1,1));r[u].applyMatrix4(l.makeRotationAxis(o,p))}a[u].crossVectors(s[u],r[u])}if(t===!0){let u=Math.acos(ft(r[0].dot(r[e]),-1,1));u/=e,s[0].dot(o.crossVectors(r[0],r[e]))>0&&(u=-u);for(let p=1;p<=e;p++)r[p].applyMatrix4(l.makeRotationAxis(s[p],u*p)),a[p].crossVectors(s[p],r[p])}return{tangents:s,normals:r,binormals:a}}clone(){return new this.constructor().copy(this)}copy(e){return this.arcLengthDivisions=e.arcLengthDivisions,this.cacheArcLengths=null,this}toJSON(){let e={metadata:{version:4.7,type:"Curve",generator:"Curve.toJSON"}};return e.arcLengthDivisions=this.arcLengthDivisions,e.type=this.type,e}fromJSON(e){return this.arcLengthDivisions=e.arcLengthDivisions,this.cacheArcLengths=null,this}},fs=class extends xn{constructor(e=0,t=0,n=1,s=1,r=0,a=Math.PI*2,o=!1,l=0){super(),this.isEllipseCurve=!0,this.type="EllipseCurve",this.aX=e,this.aY=t,this.xRadius=n,this.yRadius=s,this.aStartAngle=r,this.aEndAngle=a,this.aClockwise=o,this.aRotation=l}getPoint(e,t=new Ce){let n=t,s=Math.PI*2,r=this.aEndAngle-this.aStartAngle,a=Math.abs(r)<Number.EPSILON;for(;r<0;)r+=s;for(;r>s;)r-=s;r<Number.EPSILON&&(a?r=0:r=s),this.aClockwise===!0&&!a&&(r===s?r=-s:r=r-s);let o=this.aStartAngle+e*r,l=this.aX+this.xRadius*Math.cos(o),c=this.aY+this.yRadius*Math.sin(o);if(this.aRotation!==0){let h=Math.cos(this.aRotation),f=Math.sin(this.aRotation),d=l-this.aX,u=c-this.aY;l=d*h-u*f+this.aX,c=d*f+u*h+this.aY}return n.set(l,c)}copy(e){return super.copy(e),this.aX=e.aX,this.aY=e.aY,this.xRadius=e.xRadius,this.yRadius=e.yRadius,this.aStartAngle=e.aStartAngle,this.aEndAngle=e.aEndAngle,this.aClockwise=e.aClockwise,this.aRotation=e.aRotation,this}toJSON(){let e=super.toJSON();return e.aX=this.aX,e.aY=this.aY,e.xRadius=this.xRadius,e.yRadius=this.yRadius,e.aStartAngle=this.aStartAngle,e.aEndAngle=this.aEndAngle,e.aClockwise=this.aClockwise,e.aRotation=this.aRotation,e}fromJSON(e){return super.fromJSON(e),this.aX=e.aX,this.aY=e.aY,this.xRadius=e.xRadius,this.yRadius=e.yRadius,this.aStartAngle=e.aStartAngle,this.aEndAngle=e.aEndAngle,this.aClockwise=e.aClockwise,this.aRotation=e.aRotation,this}},Da=class extends fs{constructor(e,t,n,s,r,a){super(e,t,n,n,s,r,a),this.isArcCurve=!0,this.type="ArcCurve"}};function vc(){let i=0,e=0,t=0,n=0;function s(r,a,o,l){i=r,e=o,t=-3*r+3*a-2*o-l,n=2*r-2*a+o+l}return{initCatmullRom:function(r,a,o,l,c){s(a,o,c*(o-r),c*(l-a))},initNonuniformCatmullRom:function(r,a,o,l,c,h,f){let d=(a-r)/c-(o-r)/(c+h)+(o-a)/h,u=(o-a)/h-(l-a)/(h+f)+(l-o)/f;d*=h,u*=h,s(a,o,d,u)},calc:function(r){let a=r*r,o=a*r;return i+e*r+t*a+n*o}}}var wh=new F,Eh=new F,Pl=new vc,Il=new vc,Nl=new vc,Ua=class extends xn{constructor(e=[],t=!1,n="centripetal",s=.5){super(),this.isCatmullRomCurve3=!0,this.type="CatmullRomCurve3",this.points=e,this.closed=t,this.curveType=n,this.tension=s}getPoint(e,t=new F){let n=t,s=this.points,r=s.length,a=(r-(this.closed?0:1))*e,o=Math.floor(a),l=a-o;this.closed?o+=o>0?0:(Math.floor(Math.abs(o)/r)+1)*r:l===0&&o===r-1&&(o=r-2,l=1);let c,h;this.closed||o>0?c=s[(o-1)%r]:(Eh.subVectors(s[0],s[1]).add(s[0]),c=Eh);let f=s[o%r],d=s[(o+1)%r];if(this.closed||o+2<r?h=s[(o+2)%r]:(wh.subVectors(s[r-1],s[r-2]).add(s[r-1]),h=wh),this.curveType==="centripetal"||this.curveType==="chordal"){let u=this.curveType==="chordal"?.5:.25,p=Math.pow(c.distanceToSquared(f),u),_=Math.pow(f.distanceToSquared(d),u),g=Math.pow(d.distanceToSquared(h),u);_<1e-4&&(_=1),p<1e-4&&(p=_),g<1e-4&&(g=_),Pl.initNonuniformCatmullRom(c.x,f.x,d.x,h.x,p,_,g),Il.initNonuniformCatmullRom(c.y,f.y,d.y,h.y,p,_,g),Nl.initNonuniformCatmullRom(c.z,f.z,d.z,h.z,p,_,g)}else this.curveType==="catmullrom"&&(Pl.initCatmullRom(c.x,f.x,d.x,h.x,this.tension),Il.initCatmullRom(c.y,f.y,d.y,h.y,this.tension),Nl.initCatmullRom(c.z,f.z,d.z,h.z,this.tension));return n.set(Pl.calc(l),Il.calc(l),Nl.calc(l)),n}copy(e){super.copy(e),this.points=[];for(let t=0,n=e.points.length;t<n;t++){let s=e.points[t];this.points.push(s.clone())}return this.closed=e.closed,this.curveType=e.curveType,this.tension=e.tension,this}toJSON(){let e=super.toJSON();e.points=[];for(let t=0,n=this.points.length;t<n;t++){let s=this.points[t];e.points.push(s.toArray())}return e.closed=this.closed,e.curveType=this.curveType,e.tension=this.tension,e}fromJSON(e){super.fromJSON(e),this.points=[];for(let t=0,n=e.points.length;t<n;t++){let s=e.points[t];this.points.push(new F().fromArray(s))}return this.closed=e.closed,this.curveType=e.curveType,this.tension=e.tension,this}};function Ah(i,e,t,n,s){let r=(n-e)*.5,a=(s-t)*.5,o=i*i,l=i*o;return(2*t-2*n+r+a)*l+(-3*t+3*n-2*r-a)*o+r*i+t}function qf(i,e){let t=1-i;return t*t*e}function Yf(i,e){return 2*(1-i)*i*e}function Zf(i,e){return i*i*e}function Us(i,e,t,n){return qf(i,e)+Yf(i,t)+Zf(i,n)}function Jf(i,e){let t=1-i;return t*t*t*e}function $f(i,e){let t=1-i;return 3*t*t*i*e}function Kf(i,e){return 3*(1-i)*i*i*e}function Qf(i,e){return i*i*i*e}function Fs(i,e,t,n,s){return Jf(i,e)+$f(i,t)+Kf(i,n)+Qf(i,s)}var js=class extends xn{constructor(e=new Ce,t=new Ce,n=new Ce,s=new Ce){super(),this.isCubicBezierCurve=!0,this.type="CubicBezierCurve",this.v0=e,this.v1=t,this.v2=n,this.v3=s}getPoint(e,t=new Ce){let n=t,s=this.v0,r=this.v1,a=this.v2,o=this.v3;return n.set(Fs(e,s.x,r.x,a.x,o.x),Fs(e,s.y,r.y,a.y,o.y)),n}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this.v3.copy(e.v3),this}toJSON(){let e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e.v3=this.v3.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this.v3.fromArray(e.v3),this}},Fa=class extends xn{constructor(e=new F,t=new F,n=new F,s=new F){super(),this.isCubicBezierCurve3=!0,this.type="CubicBezierCurve3",this.v0=e,this.v1=t,this.v2=n,this.v3=s}getPoint(e,t=new F){let n=t,s=this.v0,r=this.v1,a=this.v2,o=this.v3;return n.set(Fs(e,s.x,r.x,a.x,o.x),Fs(e,s.y,r.y,a.y,o.y),Fs(e,s.z,r.z,a.z,o.z)),n}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this.v3.copy(e.v3),this}toJSON(){let e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e.v3=this.v3.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this.v3.fromArray(e.v3),this}},er=class extends xn{constructor(e=new Ce,t=new Ce){super(),this.isLineCurve=!0,this.type="LineCurve",this.v1=e,this.v2=t}getPoint(e,t=new Ce){let n=t;return e===1?n.copy(this.v2):(n.copy(this.v2).sub(this.v1),n.multiplyScalar(e).add(this.v1)),n}getPointAt(e,t){return this.getPoint(e,t)}getTangent(e,t=new Ce){return t.subVectors(this.v2,this.v1).normalize()}getTangentAt(e,t){return this.getTangent(e,t)}copy(e){return super.copy(e),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){let e=super.toJSON();return e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}},Oa=class extends xn{constructor(e=new F,t=new F){super(),this.isLineCurve3=!0,this.type="LineCurve3",this.v1=e,this.v2=t}getPoint(e,t=new F){let n=t;return e===1?n.copy(this.v2):(n.copy(this.v2).sub(this.v1),n.multiplyScalar(e).add(this.v1)),n}getPointAt(e,t){return this.getPoint(e,t)}getTangent(e,t=new F){return t.subVectors(this.v2,this.v1).normalize()}getTangentAt(e,t){return this.getTangent(e,t)}copy(e){return super.copy(e),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){let e=super.toJSON();return e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}},tr=class extends xn{constructor(e=new Ce,t=new Ce,n=new Ce){super(),this.isQuadraticBezierCurve=!0,this.type="QuadraticBezierCurve",this.v0=e,this.v1=t,this.v2=n}getPoint(e,t=new Ce){let n=t,s=this.v0,r=this.v1,a=this.v2;return n.set(Us(e,s.x,r.x,a.x),Us(e,s.y,r.y,a.y)),n}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){let e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}},Ba=class extends xn{constructor(e=new F,t=new F,n=new F){super(),this.isQuadraticBezierCurve3=!0,this.type="QuadraticBezierCurve3",this.v0=e,this.v1=t,this.v2=n}getPoint(e,t=new F){let n=t,s=this.v0,r=this.v1,a=this.v2;return n.set(Us(e,s.x,r.x,a.x),Us(e,s.y,r.y,a.y),Us(e,s.z,r.z,a.z)),n}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){let e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}},nr=class extends xn{constructor(e=[]){super(),this.isSplineCurve=!0,this.type="SplineCurve",this.points=e}getPoint(e,t=new Ce){let n=t,s=this.points,r=(s.length-1)*e,a=Math.floor(r),o=r-a,l=s[a===0?a:a-1],c=s[a],h=s[a>s.length-2?s.length-1:a+1],f=s[a>s.length-3?s.length-1:a+2];return n.set(Ah(o,l.x,c.x,h.x,f.x),Ah(o,l.y,c.y,h.y,f.y)),n}copy(e){super.copy(e),this.points=[];for(let t=0,n=e.points.length;t<n;t++){let s=e.points[t];this.points.push(s.clone())}return this}toJSON(){let e=super.toJSON();e.points=[];for(let t=0,n=this.points.length;t<n;t++){let s=this.points[t];e.points.push(s.toArray())}return e}fromJSON(e){super.fromJSON(e),this.points=[];for(let t=0,n=e.points.length;t<n;t++){let s=e.points[t];this.points.push(new Ce().fromArray(s))}return this}},Ol=Object.freeze({__proto__:null,ArcCurve:Da,CatmullRomCurve3:Ua,CubicBezierCurve:js,CubicBezierCurve3:Fa,EllipseCurve:fs,LineCurve:er,LineCurve3:Oa,QuadraticBezierCurve:tr,QuadraticBezierCurve3:Ba,SplineCurve:nr}),za=class extends xn{constructor(){super(),this.type="CurvePath",this.curves=[],this.autoClose=!1,this.cacheLengths=null}add(e){this.curves.push(e)}closePath(){let e=this.curves[0].getPoint(0),t=this.curves[this.curves.length-1].getPoint(1);if(!e.equals(t)){let n=e.isVector2===!0?"LineCurve":"LineCurve3";this.curves.push(new Ol[n](t,e))}return this}getPoint(e,t){let n=e*this.getLength(),s=this.getCurveLengths(),r=0;for(;r<s.length;){if(s[r]>=n){let a=s[r]-n,o=this.curves[r],l=o.getLength(),c=l===0?0:1-a/l;return o.getPointAt(c,t)}r++}return null}getLength(){let e=this.getCurveLengths();return e[e.length-1]}updateArcLengths(){this.needsUpdate=!0,this.cacheLengths=null,this.getCurveLengths()}getCurveLengths(){if(this.cacheLengths&&this.cacheLengths.length===this.curves.length)return this.cacheLengths;let e=[],t=0;for(let n=0,s=this.curves.length;n<s;n++)t+=this.curves[n].getLength(),e.push(t);return this.cacheLengths=e,e}getSpacedPoints(e=40){let t=[];for(let n=0;n<=e;n++)t.push(this.getPoint(n/e));return this.autoClose&&t.push(t[0]),t}getPoints(e=12){let t=[],n;for(let s=0,r=this.curves;s<r.length;s++){let a=r[s],o=a.isEllipseCurve?e*2:a.isLineCurve||a.isLineCurve3?1:a.isSplineCurve?e*a.points.length:e,l=a.getPoints(o);for(let c=0;c<l.length;c++){let h=l[c];n&&n.equals(h)||(t.push(h),n=h)}}return this.autoClose&&t.length>1&&!t[t.length-1].equals(t[0])&&t.push(t[0]),t}copy(e){super.copy(e),this.curves=[];for(let t=0,n=e.curves.length;t<n;t++){let s=e.curves[t];this.curves.push(s.clone())}return this.autoClose=e.autoClose,this.cacheLengths=null,this}toJSON(){let e=super.toJSON();e.autoClose=this.autoClose,e.curves=[];for(let t=0,n=this.curves.length;t<n;t++){let s=this.curves[t];e.curves.push(s.toJSON())}return e}fromJSON(e){super.fromJSON(e),this.autoClose=e.autoClose,this.curves=[];for(let t=0,n=e.curves.length;t<n;t++){let s=e.curves[t];this.curves.push(new Ol[s.type]().fromJSON(s))}return this.cacheLengths=null,this}},ir=class extends za{constructor(e){super(),this.type="Path",this.currentPoint=new Ce,e&&this.setFromPoints(e)}setFromPoints(e){this.moveTo(e[0].x,e[0].y);for(let t=1,n=e.length;t<n;t++)this.lineTo(e[t].x,e[t].y);return this}moveTo(e,t){return this.currentPoint.set(e,t),this}lineTo(e,t){let n=new er(this.currentPoint.clone(),new Ce(e,t));return this.curves.push(n),this.currentPoint.set(e,t),this}quadraticCurveTo(e,t,n,s){let r=new tr(this.currentPoint.clone(),new Ce(e,t),new Ce(n,s));return this.curves.push(r),this.currentPoint.set(n,s),this}bezierCurveTo(e,t,n,s,r,a){let o=new js(this.currentPoint.clone(),new Ce(e,t),new Ce(n,s),new Ce(r,a));return this.curves.push(o),this.currentPoint.set(r,a),this}splineThru(e){let t=[this.currentPoint.clone()].concat(e),n=new nr(t);return this.curves.push(n),this.currentPoint.copy(e[e.length-1]),this}arc(e,t,n,s,r,a){let o=this.currentPoint.x,l=this.currentPoint.y;return this.absarc(e+o,t+l,n,s,r,a),this}absarc(e,t,n,s,r,a){return this.absellipse(e,t,n,n,s,r,a),this}ellipse(e,t,n,s,r,a,o,l){let c=this.currentPoint.x,h=this.currentPoint.y;return this.absellipse(e+c,t+h,n,s,r,a,o,l),this}absellipse(e,t,n,s,r,a,o,l){let c=new fs(e,t,n,s,r,a,o,l);if(this.curves.length>0){let f=c.getPoint(0);f.equals(this.currentPoint)||this.lineTo(f.x,f.y)}this.curves.push(c);let h=c.getPoint(1);return this.currentPoint.copy(h),this}copy(e){return super.copy(e),this.currentPoint.copy(e.currentPoint),this}toJSON(){let e=super.toJSON();return e.currentPoint=this.currentPoint.toArray(),e}fromJSON(e){return super.fromJSON(e),this.currentPoint.fromArray(e.currentPoint),this}},ps=class extends ir{constructor(e){super(e),this.uuid=Ss(),this.type="Shape",this.holes=[]}getPointsHoles(e){let t=[];for(let n=0,s=this.holes.length;n<s;n++)t[n]=this.holes[n].getPoints(e);return t}extractPoints(e){return{shape:this.getPoints(e),holes:this.getPointsHoles(e)}}copy(e){super.copy(e),this.holes=[];for(let t=0,n=e.holes.length;t<n;t++){let s=e.holes[t];this.holes.push(s.clone())}return this}toJSON(){let e=super.toJSON();e.uuid=this.uuid,e.holes=[];for(let t=0,n=this.holes.length;t<n;t++){let s=this.holes[t];e.holes.push(s.toJSON())}return e}fromJSON(e){super.fromJSON(e),this.uuid=e.uuid,this.holes=[];for(let t=0,n=e.holes.length;t<n;t++){let s=e.holes[t];this.holes.push(new ir().fromJSON(s))}return this}};function jf(i,e,t=2){let n=e&&e.length,s=n?e[0]*t:i.length,r=Mu(i,0,s,t,!0),a=[];if(!r||r.next===r.prev)return a;let o,l,c;if(n&&(r=sp(i,e,r,t)),i.length>80*t){o=i[0],l=i[1];let h=o,f=l;for(let d=t;d<s;d+=t){let u=i[d],p=i[d+1];u<o&&(o=u),p<l&&(l=p),u>h&&(h=u),p>f&&(f=p)}c=Math.max(h-o,f-l),c=c!==0?32767/c:0}return sr(r,a,t,o,l,c,0),a}function Mu(i,e,t,n,s){let r;if(s===mp(i,e,t,n)>0)for(let a=e;a<t;a+=n)r=Th(a/n|0,i[a],i[a+1],r);else for(let a=t-n;a>=e;a-=n)r=Th(a/n|0,i[a],i[a+1],r);return r&&ms(r,r.next)&&(ar(r),r=r.next),r}function Ni(i,e){if(!i)return i;e||(e=i);let t=i,n;do if(n=!1,!t.steiner&&(ms(t,t.next)||Nt(t.prev,t,t.next)===0)){if(ar(t),t=e=t.prev,t===t.next)break;n=!0}else t=t.next;while(n||t!==e);return e}function sr(i,e,t,n,s,r,a){if(!i)return;!a&&r&&cp(i,n,s,r);let o=i;for(;i.prev!==i.next;){let l=i.prev,c=i.next;if(r?tp(i,n,s,r):ep(i)){e.push(l.i,i.i,c.i),ar(i),i=c.next,o=c.next;continue}if(i=c,i===o){a?a===1?(i=np(Ni(i),e),sr(i,e,t,n,s,r,2)):a===2&&ip(i,e,t,n,s,r):sr(Ni(i),e,t,n,s,r,1);break}}}function ep(i){let e=i.prev,t=i,n=i.next;if(Nt(e,t,n)>=0)return!1;let s=e.x,r=t.x,a=n.x,o=e.y,l=t.y,c=n.y,h=Math.min(s,r,a),f=Math.min(o,l,c),d=Math.max(s,r,a),u=Math.max(o,l,c),p=n.next;for(;p!==e;){if(p.x>=h&&p.x<=d&&p.y>=f&&p.y<=u&&ks(s,o,r,l,a,c,p.x,p.y)&&Nt(p.prev,p,p.next)>=0)return!1;p=p.next}return!0}function tp(i,e,t,n){let s=i.prev,r=i,a=i.next;if(Nt(s,r,a)>=0)return!1;let o=s.x,l=r.x,c=a.x,h=s.y,f=r.y,d=a.y,u=Math.min(o,l,c),p=Math.min(h,f,d),_=Math.max(o,l,c),g=Math.max(h,f,d),m=Bl(u,p,e,t,n),S=Bl(_,g,e,t,n),A=i.prevZ,M=i.nextZ;for(;A&&A.z>=m&&M&&M.z<=S;){if(A.x>=u&&A.x<=_&&A.y>=p&&A.y<=g&&A!==s&&A!==a&&ks(o,h,l,f,c,d,A.x,A.y)&&Nt(A.prev,A,A.next)>=0||(A=A.prevZ,M.x>=u&&M.x<=_&&M.y>=p&&M.y<=g&&M!==s&&M!==a&&ks(o,h,l,f,c,d,M.x,M.y)&&Nt(M.prev,M,M.next)>=0))return!1;M=M.nextZ}for(;A&&A.z>=m;){if(A.x>=u&&A.x<=_&&A.y>=p&&A.y<=g&&A!==s&&A!==a&&ks(o,h,l,f,c,d,A.x,A.y)&&Nt(A.prev,A,A.next)>=0)return!1;A=A.prevZ}for(;M&&M.z<=S;){if(M.x>=u&&M.x<=_&&M.y>=p&&M.y<=g&&M!==s&&M!==a&&ks(o,h,l,f,c,d,M.x,M.y)&&Nt(M.prev,M,M.next)>=0)return!1;M=M.nextZ}return!0}function np(i,e){let t=i;do{let n=t.prev,s=t.next.next;!ms(n,s)&&wu(n,t,t.next,s)&&rr(n,s)&&rr(s,n)&&(e.push(n.i,t.i,s.i),ar(t),ar(t.next),t=i=s),t=t.next}while(t!==i);return Ni(t)}function ip(i,e,t,n,s,r){let a=i;do{let o=a.next.next;for(;o!==a.prev;){if(a.i!==o.i&&dp(a,o)){let l=Eu(a,o);a=Ni(a,a.next),l=Ni(l,l.next),sr(a,e,t,n,s,r,0),sr(l,e,t,n,s,r,0);return}o=o.next}a=a.next}while(a!==i)}function sp(i,e,t,n){let s=[];for(let r=0,a=e.length;r<a;r++){let o=e[r]*n,l=r<a-1?e[r+1]*n:i.length,c=Mu(i,o,l,n,!1);c===c.next&&(c.steiner=!0),s.push(up(c))}s.sort(rp);for(let r=0;r<s.length;r++)t=ap(s[r],t);return t}function rp(i,e){let t=i.x-e.x;if(t===0&&(t=i.y-e.y,t===0)){let n=(i.next.y-i.y)/(i.next.x-i.x),s=(e.next.y-e.y)/(e.next.x-e.x);t=n-s}return t}function ap(i,e){let t=op(i,e);if(!t)return e;let n=Eu(t,i);return Ni(n,n.next),Ni(t,t.next)}function op(i,e){let t=e,n=i.x,s=i.y,r=-1/0,a;if(ms(i,t))return t;do{if(ms(i,t.next))return t.next;if(s<=t.y&&s>=t.next.y&&t.next.y!==t.y){let f=t.x+(s-t.y)*(t.next.x-t.x)/(t.next.y-t.y);if(f<=n&&f>r&&(r=f,a=t.x<t.next.x?t:t.next,f===n))return a}t=t.next}while(t!==e);if(!a)return null;let o=a,l=a.x,c=a.y,h=1/0;t=a;do{if(n>=t.x&&t.x>=l&&n!==t.x&&Su(s<c?n:r,s,l,c,s<c?r:n,s,t.x,t.y)){let f=Math.abs(s-t.y)/(n-t.x);rr(t,i)&&(f<h||f===h&&(t.x>a.x||t.x===a.x&&lp(a,t)))&&(a=t,h=f)}t=t.next}while(t!==o);return a}function lp(i,e){return Nt(i.prev,i,e.prev)<0&&Nt(e.next,i,i.next)<0}function cp(i,e,t,n){let s=i;do s.z===0&&(s.z=Bl(s.x,s.y,e,t,n)),s.prevZ=s.prev,s.nextZ=s.next,s=s.next;while(s!==i);s.prevZ.nextZ=null,s.prevZ=null,hp(s)}function hp(i){let e,t=1;do{let n=i,s;i=null;let r=null;for(e=0;n;){e++;let a=n,o=0;for(let c=0;c<t&&(o++,a=a.nextZ,!!a);c++);let l=t;for(;o>0||l>0&&a;)o!==0&&(l===0||!a||n.z<=a.z)?(s=n,n=n.nextZ,o--):(s=a,a=a.nextZ,l--),r?r.nextZ=s:i=s,s.prevZ=r,r=s;n=a}r.nextZ=null,t*=2}while(e>1);return i}function Bl(i,e,t,n,s){return i=(i-t)*s|0,e=(e-n)*s|0,i=(i|i<<8)&16711935,i=(i|i<<4)&252645135,i=(i|i<<2)&858993459,i=(i|i<<1)&1431655765,e=(e|e<<8)&16711935,e=(e|e<<4)&252645135,e=(e|e<<2)&858993459,e=(e|e<<1)&1431655765,i|e<<1}function up(i){let e=i,t=i;do(e.x<t.x||e.x===t.x&&e.y<t.y)&&(t=e),e=e.next;while(e!==i);return t}function Su(i,e,t,n,s,r,a,o){return(s-a)*(e-o)>=(i-a)*(r-o)&&(i-a)*(n-o)>=(t-a)*(e-o)&&(t-a)*(r-o)>=(s-a)*(n-o)}function ks(i,e,t,n,s,r,a,o){return!(i===a&&e===o)&&Su(i,e,t,n,s,r,a,o)}function dp(i,e){return i.next.i!==e.i&&i.prev.i!==e.i&&!fp(i,e)&&(rr(i,e)&&rr(e,i)&&pp(i,e)&&(Nt(i.prev,i,e.prev)||Nt(i,e.prev,e))||ms(i,e)&&Nt(i.prev,i,i.next)>0&&Nt(e.prev,e,e.next)>0)}function Nt(i,e,t){return(e.y-i.y)*(t.x-e.x)-(e.x-i.x)*(t.y-e.y)}function ms(i,e){return i.x===e.x&&i.y===e.y}function wu(i,e,t,n){let s=la(Nt(i,e,t)),r=la(Nt(i,e,n)),a=la(Nt(t,n,i)),o=la(Nt(t,n,e));return!!(s!==r&&a!==o||s===0&&oa(i,t,e)||r===0&&oa(i,n,e)||a===0&&oa(t,i,n)||o===0&&oa(t,e,n))}function oa(i,e,t){return e.x<=Math.max(i.x,t.x)&&e.x>=Math.min(i.x,t.x)&&e.y<=Math.max(i.y,t.y)&&e.y>=Math.min(i.y,t.y)}function la(i){return i>0?1:i<0?-1:0}function fp(i,e){let t=i;do{if(t.i!==i.i&&t.next.i!==i.i&&t.i!==e.i&&t.next.i!==e.i&&wu(t,t.next,i,e))return!0;t=t.next}while(t!==i);return!1}function rr(i,e){return Nt(i.prev,i,i.next)<0?Nt(i,e,i.next)>=0&&Nt(i,i.prev,e)>=0:Nt(i,e,i.prev)<0||Nt(i,i.next,e)<0}function pp(i,e){let t=i,n=!1,s=(i.x+e.x)/2,r=(i.y+e.y)/2;do t.y>r!=t.next.y>r&&t.next.y!==t.y&&s<(t.next.x-t.x)*(r-t.y)/(t.next.y-t.y)+t.x&&(n=!n),t=t.next;while(t!==i);return n}function Eu(i,e){let t=zl(i.i,i.x,i.y),n=zl(e.i,e.x,e.y),s=i.next,r=e.prev;return i.next=e,e.prev=i,t.next=s,s.prev=t,n.next=t,t.prev=n,r.next=n,n.prev=r,n}function Th(i,e,t,n){let s=zl(i,e,t);return n?(s.next=n.next,s.prev=n,n.next.prev=s,n.next=s):(s.prev=s,s.next=s),s}function ar(i){i.next.prev=i.prev,i.prev.next=i.next,i.prevZ&&(i.prevZ.nextZ=i.nextZ),i.nextZ&&(i.nextZ.prevZ=i.prevZ)}function zl(i,e,t){return{i,x:e,y:t,prev:null,next:null,z:0,prevZ:null,nextZ:null,steiner:!1}}function mp(i,e,t,n){let s=0;for(let r=e,a=t-n;r<t;r+=n)s+=(i[a]-i[r])*(i[r+1]+i[a+1]),a=r;return s}var Vl=class{static triangulate(e,t,n=2){return jf(e,t,n)}},Ri=class i{static area(e){let t=e.length,n=0;for(let s=t-1,r=0;r<t;s=r++)n+=e[s].x*e[r].y-e[r].x*e[s].y;return n*.5}static isClockWise(e){return i.area(e)<0}static triangulateShape(e,t){let n=[],s=[],r=[];Ch(e),Rh(n,e);let a=e.length;t.forEach(Ch);for(let l=0;l<t.length;l++)s.push(a),a+=t[l].length,Rh(n,t[l]);let o=Vl.triangulate(n,s);for(let l=0;l<o.length;l+=3)r.push(o.slice(l,l+3));return r}};function Ch(i){let e=i.length;e>2&&i[e-1].equals(i[0])&&i.pop()}function Rh(i,e){for(let t=0;t<e.length;t++)i.push(e[t].x),i.push(e[t].y)}var or=class i extends mn{constructor(e=new ps([new Ce(.5,.5),new Ce(-.5,.5),new Ce(-.5,-.5),new Ce(.5,-.5)]),t={}){super(),this.type="ExtrudeGeometry",this.parameters={shapes:e,options:t},e=Array.isArray(e)?e:[e];let n=this,s=[],r=[];for(let o=0,l=e.length;o<l;o++){let c=e[o];a(c)}this.setAttribute("position",new Dt(s,3)),this.setAttribute("uv",new Dt(r,2)),this.computeVertexNormals();function a(o){let l=[],c=t.curveSegments!==void 0?t.curveSegments:12,h=t.steps!==void 0?t.steps:1,f=t.depth!==void 0?t.depth:1,d=t.bevelEnabled!==void 0?t.bevelEnabled:!0,u=t.bevelThickness!==void 0?t.bevelThickness:.2,p=t.bevelSize!==void 0?t.bevelSize:u-.1,_=t.bevelOffset!==void 0?t.bevelOffset:0,g=t.bevelSegments!==void 0?t.bevelSegments:3,m=t.extrudePath,S=t.UVGenerator!==void 0?t.UVGenerator:gp,A,M=!1,b,E,x,w;if(m){A=m.getSpacedPoints(h),M=!0,d=!1;let ne=m.isCatmullRomCurve3?m.closed:!1;b=m.computeFrenetFrames(h,ne),E=new F,x=new F,w=new F}d||(g=0,u=0,p=0,_=0);let U=o.extractPoints(c),P=U.shape,R=U.holes;if(!Ri.isClockWise(P)){P=P.reverse();for(let ne=0,me=R.length;ne<me;ne++){let fe=R[ne];Ri.isClockWise(fe)&&(R[ne]=fe.reverse())}}function W(ne){let fe=10000000000000001e-36,ke=ne[0];for(let ge=1;ge<=ne.length;ge++){let $e=ge%ne.length,Oe=ne[$e],ct=Oe.x-ke.x,ut=Oe.y-ke.y,xt=ct*ct+ut*ut,k=Math.max(Math.abs(Oe.x),Math.abs(Oe.y),Math.abs(ke.x),Math.abs(ke.y)),Ut=fe*k*k;if(xt<=Ut){ne.splice($e,1),ge--;continue}ke=Oe}}W(P),R.forEach(W);let C=R.length,V=P;for(let ne=0;ne<C;ne++){let me=R[ne];P=P.concat(me)}function Q(ne,me,fe){return me||Ke("ExtrudeGeometry: vec does not exist"),ne.clone().addScaledVector(me,fe)}let q=P.length;function ae(ne,me,fe){let ke,ge,$e,Oe=ne.x-me.x,ct=ne.y-me.y,ut=fe.x-ne.x,xt=fe.y-ne.y,k=Oe*Oe+ct*ct,Ut=Oe*xt-ct*ut;if(Math.abs(Ut)>Number.EPSILON){let dt=Math.sqrt(k),Et=Math.sqrt(ut*ut+xt*xt),Se=me.x-ct/dt,kt=me.y+Oe/dt,Ze=fe.x-xt/Et,Qe=fe.y+ut/Et,T=((Ze-Se)*xt-(Qe-kt)*ut)/(Oe*xt-ct*ut);ke=Se+Oe*T-ne.x,ge=kt+ct*T-ne.y;let v=ke*ke+ge*ge;if(v<=2)return new Ce(ke,ge);$e=Math.sqrt(v/2)}else{let dt=!1;Oe>Number.EPSILON?ut>Number.EPSILON&&(dt=!0):Oe<-Number.EPSILON?ut<-Number.EPSILON&&(dt=!0):Math.sign(ct)===Math.sign(xt)&&(dt=!0),dt?(ke=-ct,ge=Oe,$e=Math.sqrt(k)):(ke=Oe,ge=ct,$e=Math.sqrt(k/2))}return new Ce(ke/$e,ge/$e)}let J=[];for(let ne=0,me=V.length,fe=me-1,ke=ne+1;ne<me;ne++,fe++,ke++)fe===me&&(fe=0),ke===me&&(ke=0),J[ne]=ae(V[ne],V[fe],V[ke]);let D=[],Y,ue=J.concat();for(let ne=0,me=C;ne<me;ne++){let fe=R[ne];Y=[];for(let ke=0,ge=fe.length,$e=ge-1,Oe=ke+1;ke<ge;ke++,$e++,Oe++)$e===ge&&($e=0),Oe===ge&&(Oe=0),Y[ke]=ae(fe[ke],fe[$e],fe[Oe]);D.push(Y),ue=ue.concat(Y)}let Le;if(g===0)Le=Ri.triangulateShape(V,R);else{let ne=[],me=[];for(let fe=0;fe<g;fe++){let ke=fe/g,ge=u*Math.cos(ke*Math.PI/2),$e=p*Math.sin(ke*Math.PI/2)+_;for(let Oe=0,ct=V.length;Oe<ct;Oe++){let ut=Q(V[Oe],J[Oe],$e);Fe(ut.x,ut.y,-ge),ke===0&&ne.push(ut)}for(let Oe=0,ct=C;Oe<ct;Oe++){let ut=R[Oe];Y=D[Oe];let xt=[];for(let k=0,Ut=ut.length;k<Ut;k++){let dt=Q(ut[k],Y[k],$e);Fe(dt.x,dt.y,-ge),ke===0&&xt.push(dt)}ke===0&&me.push(xt)}}Le=Ri.triangulateShape(ne,me)}let N=Le.length,G=p+_;for(let ne=0;ne<q;ne++){let me=d?Q(P[ne],ue[ne],G):P[ne];M?(x.copy(b.normals[0]).multiplyScalar(me.x),E.copy(b.binormals[0]).multiplyScalar(me.y),w.copy(A[0]).add(x).add(E),Fe(w.x,w.y,w.z)):Fe(me.x,me.y,0)}for(let ne=1;ne<=h;ne++)for(let me=0;me<q;me++){let fe=d?Q(P[me],ue[me],G):P[me];M?(x.copy(b.normals[ne]).multiplyScalar(fe.x),E.copy(b.binormals[ne]).multiplyScalar(fe.y),w.copy(A[ne]).add(x).add(E),Fe(w.x,w.y,w.z)):Fe(fe.x,fe.y,f/h*ne)}for(let ne=g-1;ne>=0;ne--){let me=ne/g,fe=u*Math.cos(me*Math.PI/2),ke=p*Math.sin(me*Math.PI/2)+_;for(let ge=0,$e=V.length;ge<$e;ge++){let Oe=Q(V[ge],J[ge],ke);Fe(Oe.x,Oe.y,f+fe)}for(let ge=0,$e=R.length;ge<$e;ge++){let Oe=R[ge];Y=D[ge];for(let ct=0,ut=Oe.length;ct<ut;ct++){let xt=Q(Oe[ct],Y[ct],ke);M?Fe(xt.x,xt.y+A[h-1].y,A[h-1].x+fe):Fe(xt.x,xt.y,f+fe)}}}oe(),Ae();function oe(){let ne=s.length/3;if(d){let me=0,fe=q*me;for(let ke=0;ke<N;ke++){let ge=Le[ke];He(ge[2]+fe,ge[1]+fe,ge[0]+fe)}me=h+g*2,fe=q*me;for(let ke=0;ke<N;ke++){let ge=Le[ke];He(ge[0]+fe,ge[1]+fe,ge[2]+fe)}}else{for(let me=0;me<N;me++){let fe=Le[me];He(fe[2],fe[1],fe[0])}for(let me=0;me<N;me++){let fe=Le[me];He(fe[0]+q*h,fe[1]+q*h,fe[2]+q*h)}}n.addGroup(ne,s.length/3-ne,0)}function Ae(){let ne=s.length/3,me=0;le(V,me),me+=V.length;for(let fe=0,ke=R.length;fe<ke;fe++){let ge=R[fe];le(ge,me),me+=ge.length}n.addGroup(ne,s.length/3-ne,1)}function le(ne,me){let fe=ne.length;for(;--fe>=0;){let ke=fe,ge=fe-1;ge<0&&(ge=ne.length-1);for(let $e=0,Oe=h+g*2;$e<Oe;$e++){let ct=q*$e,ut=q*($e+1),xt=me+ke+ct,k=me+ge+ct,Ut=me+ge+ut,dt=me+ke+ut;ze(xt,k,Ut,dt)}}}function Fe(ne,me,fe){l.push(ne),l.push(me),l.push(fe)}function He(ne,me,fe){qe(ne),qe(me),qe(fe);let ke=s.length/3,ge=S.generateTopUV(n,s,ke-3,ke-2,ke-1);et(ge[0]),et(ge[1]),et(ge[2])}function ze(ne,me,fe,ke){qe(ne),qe(me),qe(ke),qe(me),qe(fe),qe(ke);let ge=s.length/3,$e=S.generateSideWallUV(n,s,ge-6,ge-3,ge-2,ge-1);et($e[0]),et($e[1]),et($e[3]),et($e[1]),et($e[2]),et($e[3])}function qe(ne){s.push(l[ne*3+0]),s.push(l[ne*3+1]),s.push(l[ne*3+2])}function et(ne){r.push(ne.x),r.push(ne.y)}}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}toJSON(){let e=super.toJSON(),t=this.parameters.shapes,n=this.parameters.options;return xp(t,n,e)}static fromJSON(e,t){let n=[];for(let r=0,a=e.shapes.length;r<a;r++){let o=t[e.shapes[r]];n.push(o)}let s=e.options.extrudePath;return s!==void 0&&(e.options.extrudePath=new Ol[s.type]().fromJSON(s)),new i(n,e.options)}},gp={generateTopUV:function(i,e,t,n,s){let r=e[t*3],a=e[t*3+1],o=e[n*3],l=e[n*3+1],c=e[s*3],h=e[s*3+1];return[new Ce(r,a),new Ce(o,l),new Ce(c,h)]},generateSideWallUV:function(i,e,t,n,s,r){let a=e[t*3],o=e[t*3+1],l=e[t*3+2],c=e[n*3],h=e[n*3+1],f=e[n*3+2],d=e[s*3],u=e[s*3+1],p=e[s*3+2],_=e[r*3],g=e[r*3+1],m=e[r*3+2];return Math.abs(o-h)<Math.abs(a-c)?[new Ce(a,1-l),new Ce(c,1-f),new Ce(d,1-p),new Ce(_,1-m)]:[new Ce(o,1-l),new Ce(h,1-f),new Ce(u,1-p),new Ce(g,1-m)]}};function xp(i,e,t){if(t.shapes=[],Array.isArray(i))for(let n=0,s=i.length;n<s;n++){let r=i[n];t.shapes.push(r.uuid)}else t.shapes.push(i.uuid);return t.options=Object.assign({},e),e.extrudePath!==void 0&&(t.options.extrudePath=e.extrudePath.toJSON()),t}var lr=class i extends mn{constructor(e=1,t=1,n=1,s=1){super(),this.type="PlaneGeometry",this.parameters={width:e,height:t,widthSegments:n,heightSegments:s};let r=e/2,a=t/2,o=Math.floor(n),l=Math.floor(s),c=o+1,h=l+1,f=e/o,d=t/l,u=[],p=[],_=[],g=[];for(let m=0;m<h;m++){let S=m*d-a;for(let A=0;A<c;A++){let M=A*f-r;p.push(M,-S,0),_.push(0,0,1),g.push(A/o),g.push(1-m/l)}}for(let m=0;m<l;m++)for(let S=0;S<o;S++){let A=S+c*m,M=S+c*(m+1),b=S+1+c*(m+1),E=S+1+c*m;u.push(A,M,E),u.push(M,b,E)}this.setIndex(u),this.setAttribute("position",new Dt(p,3)),this.setAttribute("normal",new Dt(_,3)),this.setAttribute("uv",new Dt(g,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new i(e.width,e.height,e.widthSegments,e.heightSegments)}};var cr=class extends Bn{constructor(e){super(),this.isShadowMaterial=!0,this.type="ShadowMaterial",this.color=new tt(0),this.transparent=!0,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.fog=e.fog,this}};function Oi(i){let e={};for(let t in i){e[t]={};for(let n in i[t]){let s=i[t][n];if(Ph(s))s.isRenderTargetTexture?(Je("UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms()."),e[t][n]=null):e[t][n]=s.clone();else if(Array.isArray(s))if(Ph(s[0])){let r=[];for(let a=0,o=s.length;a<o;a++)r[a]=s[a].clone();e[t][n]=r}else e[t][n]=s.slice();else e[t][n]=s}}return e}function en(i){let e={};for(let t=0;t<i.length;t++){let n=Oi(i[t]);for(let s in n)e[s]=n[s]}return e}function Ph(i){return i&&(i.isColor||i.isMatrix3||i.isMatrix4||i.isVector2||i.isVector3||i.isVector4||i.isTexture||i.isQuaternion)}function vp(i){let e=[];for(let t=0;t<i.length;t++)e.push(i[t].clone());return e}function _c(i){let e=i.getRenderTarget();return e===null?i.outputColorSpace:e.isXRRenderTarget===!0?e.texture.colorSpace:gt.workingColorSpace}var Au={clone:Oi,merge:en},_p=`void main() {
	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}`,yp=`void main() {
	gl_FragColor = vec4( 1.0, 0.0, 0.0, 1.0 );
}`,zn=class extends Bn{constructor(e){super(),this.isShaderMaterial=!0,this.type="ShaderMaterial",this.defines={},this.uniforms={},this.uniformsGroups=[],this.vertexShader=_p,this.fragmentShader=yp,this.linewidth=1,this.wireframe=!1,this.wireframeLinewidth=1,this.fog=!1,this.lights=!1,this.clipping=!1,this.forceSinglePass=!0,this.extensions={clipCullDistance:!1,multiDraw:!1},this.defaultAttributeValues={color:[1,1,1],uv:[0,0],uv1:[0,0]},this.index0AttributeName=void 0,this.uniformsNeedUpdate=!1,this.glslVersion=null,e!==void 0&&this.setValues(e)}copy(e){return super.copy(e),this.fragmentShader=e.fragmentShader,this.vertexShader=e.vertexShader,this.uniforms=Oi(e.uniforms),this.uniformsGroups=vp(e.uniformsGroups),this.defines=Object.assign({},e.defines),this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.fog=e.fog,this.lights=e.lights,this.clipping=e.clipping,this.extensions=Object.assign({},e.extensions),this.glslVersion=e.glslVersion,this.defaultAttributeValues=Object.assign({},e.defaultAttributeValues),this.index0AttributeName=e.index0AttributeName,this.uniformsNeedUpdate=e.uniformsNeedUpdate,this}toJSON(e){let t=super.toJSON(e);t.glslVersion=this.glslVersion,t.uniforms={};for(let s in this.uniforms){let a=this.uniforms[s].value;a&&a.isTexture?t.uniforms[s]={type:"t",value:a.toJSON(e).uuid}:a&&a.isColor?t.uniforms[s]={type:"c",value:a.getHex()}:a&&a.isVector2?t.uniforms[s]={type:"v2",value:a.toArray()}:a&&a.isVector3?t.uniforms[s]={type:"v3",value:a.toArray()}:a&&a.isVector4?t.uniforms[s]={type:"v4",value:a.toArray()}:a&&a.isMatrix3?t.uniforms[s]={type:"m3",value:a.toArray()}:a&&a.isMatrix4?t.uniforms[s]={type:"m4",value:a.toArray()}:t.uniforms[s]={value:a}}Object.keys(this.defines).length>0&&(t.defines=this.defines),t.vertexShader=this.vertexShader,t.fragmentShader=this.fragmentShader,t.lights=this.lights,t.clipping=this.clipping;let n={};for(let s in this.extensions)this.extensions[s]===!0&&(n[s]=!0);return Object.keys(n).length>0&&(t.extensions=n),t}fromJSON(e,t){if(super.fromJSON(e,t),e.uniforms!==void 0)for(let n in e.uniforms){let s=e.uniforms[n];switch(this.uniforms[n]={},s.type){case"t":this.uniforms[n].value=t[s.value]||null;break;case"c":this.uniforms[n].value=new tt().setHex(s.value);break;case"v2":this.uniforms[n].value=new Ce().fromArray(s.value);break;case"v3":this.uniforms[n].value=new F().fromArray(s.value);break;case"v4":this.uniforms[n].value=new Pt().fromArray(s.value);break;case"m3":this.uniforms[n].value=new je().fromArray(s.value);break;case"m4":this.uniforms[n].value=new wt().fromArray(s.value);break;default:this.uniforms[n].value=s.value}}if(e.defines!==void 0&&(this.defines=e.defines),e.vertexShader!==void 0&&(this.vertexShader=e.vertexShader),e.fragmentShader!==void 0&&(this.fragmentShader=e.fragmentShader),e.glslVersion!==void 0&&(this.glslVersion=e.glslVersion),e.extensions!==void 0)for(let n in e.extensions)this.extensions[n]=e.extensions[n];return e.lights!==void 0&&(this.lights=e.lights),e.clipping!==void 0&&(this.clipping=e.clipping),this}},Va=class extends zn{constructor(e){super(e),this.isRawShaderMaterial=!0,this.type="RawShaderMaterial"}},hr=class extends Bn{constructor(e){super(),this.isMeshStandardMaterial=!0,this.type="MeshStandardMaterial",this.defines={STANDARD:""},this.color=new tt(16777215),this.roughness=1,this.metalness=0,this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.emissive=new tt(0),this.emissiveIntensity=1,this.emissiveMap=null,this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=Go,this.normalScale=new Ce(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.roughnessMap=null,this.metalnessMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new ei,this.envMapIntensity=1,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.flatShading=!1,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.defines={STANDARD:""},this.color.copy(e.color),this.roughness=e.roughness,this.metalness=e.metalness,this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.emissive.copy(e.emissive),this.emissiveMap=e.emissiveMap,this.emissiveIntensity=e.emissiveIntensity,this.bumpMap=e.bumpMap,this.bumpScale=e.bumpScale,this.normalMap=e.normalMap,this.normalMapType=e.normalMapType,this.normalScale.copy(e.normalScale),this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.roughnessMap=e.roughnessMap,this.metalnessMap=e.metalnessMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapRotation.copy(e.envMapRotation),this.envMapIntensity=e.envMapIntensity,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.flatShading=e.flatShading,this.fog=e.fog,this}};var Ga=class extends Bn{constructor(e){super(),this.isMeshDepthMaterial=!0,this.type="MeshDepthMaterial",this.depthPacking=ou,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.wireframe=!1,this.wireframeLinewidth=1,this.setValues(e)}copy(e){return super.copy(e),this.depthPacking=e.depthPacking,this.map=e.map,this.alphaMap=e.alphaMap,this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this}},Ha=class extends Bn{constructor(e){super(),this.isMeshDistanceMaterial=!0,this.type="MeshDistanceMaterial",this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.setValues(e)}copy(e){return super.copy(e),this.map=e.map,this.alphaMap=e.alphaMap,this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this}};function ns(i,e){return!i||i.constructor===e?i:typeof e.BYTES_PER_ELEMENT=="number"?new e(i):Array.prototype.slice.call(i)}function ca(i){return i!==void 0&&i.inTangents!==void 0&&i.outTangents!==void 0}var pi=class{constructor(e,t,n,s){this.parameterPositions=e,this._cachedIndex=0,this.resultBuffer=s!==void 0?s:new t.constructor(n),this.sampleValues=t,this.valueSize=n,this.settings=null,this.DefaultSettings_={}}evaluate(e){let t=this.parameterPositions,n=this._cachedIndex,s=t[n],r=t[n-1];n:{e:{let a;t:{i:if(!(e<s)){for(let o=n+2;;){if(s===void 0){if(e<r)break i;return n=t.length,this._cachedIndex=n,this.copySampleValue_(n-1)}if(n===o)break;if(r=s,s=t[++n],e<s)break e}a=t.length;break t}if(!(e>=r)){let o=t[1];e<o&&(n=2,r=o);for(let l=n-2;;){if(r===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(n===l)break;if(s=r,r=t[--n-1],e>=r)break e}a=n,n=0;break t}break n}for(;n<a;){let o=n+a>>>1;e<t[o]?a=o:n=o+1}if(s=t[n],r=t[n-1],r===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(s===void 0)return n=t.length,this._cachedIndex=n,this.copySampleValue_(n-1)}this._cachedIndex=n,this.intervalChanged_(n,r,s)}return this.interpolate_(n,r,e,s)}getSettings_(){return this.settings||this.DefaultSettings_}copySampleValue_(e){let t=this.resultBuffer,n=this.sampleValues,s=this.valueSize,r=e*s;for(let a=0;a!==s;++a)t[a]=n[r+a];return t}interpolate_(){throw new Error("THREE.Interpolant: Call to abstract method.")}intervalChanged_(){}},Wa=class extends pi{constructor(e,t,n,s){super(e,t,n,s),this._weightPrev=-0,this._offsetPrev=-0,this._weightNext=-0,this._offsetNext=-0,this.DefaultSettings_={endingStart:Dl,endingEnd:Dl}}intervalChanged_(e,t,n){let s=this.parameterPositions,r=e-2,a=e+1,o=s[r],l=s[a];if(o===void 0)switch(this.getSettings_().endingStart){case Ul:r=e,o=2*t-n;break;case Fl:r=s.length-2,o=t+s[r]-s[r+1];break;default:r=e,o=n}if(l===void 0)switch(this.getSettings_().endingEnd){case Ul:a=e,l=2*n-t;break;case Fl:a=1,l=n+s[1]-s[0];break;default:a=e-1,l=t}let c=(n-t)*.5,h=this.valueSize;this._weightPrev=c/(t-o),this._weightNext=c/(l-n),this._offsetPrev=r*h,this._offsetNext=a*h}interpolate_(e,t,n,s){let r=this.resultBuffer,a=this.sampleValues,o=this.valueSize,l=e*o,c=l-o,h=this._offsetPrev,f=this._offsetNext,d=this._weightPrev,u=this._weightNext,p=(n-t)/(s-t),_=p*p,g=_*p,m=-d*g+2*d*_-d*p,S=(1+d)*g+(-1.5-2*d)*_+(-.5+d)*p+1,A=(-1-u)*g+(1.5+u)*_+.5*p,M=u*g-u*_;for(let b=0;b!==o;++b)r[b]=m*a[h+b]+S*a[c+b]+A*a[l+b]+M*a[f+b];return r}},Xa=class extends pi{constructor(e,t,n,s){super(e,t,n,s)}interpolate_(e,t,n,s){let r=this.resultBuffer,a=this.sampleValues,o=this.valueSize,l=e*o,c=l-o,h=(n-t)/(s-t),f=1-h;for(let d=0;d!==o;++d)r[d]=a[c+d]*f+a[l+d]*h;return r}},qa=class extends pi{constructor(e,t,n,s){super(e,t,n,s)}interpolate_(e){return this.copySampleValue_(e-1)}},Ya=class extends pi{interpolate_(e,t,n,s){let r=this.resultBuffer,a=this.sampleValues,o=this.valueSize,l=e*o,c=l-o,h=this.inTangents,f=this.outTangents;if(!h||!f){let p=(n-t)/(s-t),_=1-p;for(let g=0;g!==o;++g)r[g]=a[c+g]*_+a[l+g]*p;return r}let d=o*2,u=e-1;for(let p=0;p!==o;++p){let _=a[c+p],g=a[l+p],m=u*d+p*2,S=f[m],A=f[m+1],M=e*d+p*2,b=h[M],E=h[M+1],x=Mp(n,t,S,b,s);r[p]=Tu(x,_,A,E,g)}return r}};function Tu(i,e,t,n,s){let r=1-i;return r*r*r*e+3*r*r*i*t+3*r*i*i*n+i*i*i*s}function bp(i,e,t,n,s){let r=1-i;return 3*r*r*(t-e)+6*r*i*(n-t)+3*i*i*(s-n)}function Mp(i,e,t,n,s){let r=(i-e)/(s-e);for(let a=0;a<8;a++){let o=Tu(r,e,t,n,s)-i;if(Math.abs(o)<1e-10)break;let l=bp(r,e,t,n,s);if(Math.abs(l)<1e-10)break;r=Math.max(0,Math.min(1,r-o/l))}return r}var vn=class{constructor(e,t,n,s){if(e===void 0)throw new Error("THREE.KeyframeTrack: track name is undefined");if(t===void 0||t.length===0)throw new Error("THREE.KeyframeTrack: no keyframes in track named "+e);this.name=e,this.times=ns(t,this.TimeBufferType),this.values=ns(n,this.ValueBufferType),this.setInterpolation(s||this.DefaultInterpolation)}static toJSON(e){let t=e.constructor,n;if(t.toJSON!==this.toJSON)n=t.toJSON(e);else{n={name:e.name,times:ns(e.times,Array),values:ns(e.values,Array)};let s=e.getInterpolation();s!==e.DefaultInterpolation&&(n.interpolation=s),ca(e.settings)&&(n.settings={inTangents:ns(e.settings.inTangents,Array),outTangents:ns(e.settings.outTangents,Array)})}return n.type=e.ValueTypeName,n}InterpolantFactoryMethodDiscrete(e){return new qa(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodLinear(e){return new Xa(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodSmooth(e){return new Wa(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodBezier(e){let t=new Ya(this.times,this.values,this.getValueSize(),e);return this.settings&&(t.inTangents=this.settings.inTangents,t.outTangents=this.settings.outTangents),t}setInterpolation(e){let t;switch(e){case Os:t=this.InterpolantFactoryMethodDiscrete;break;case wa:t=this.InterpolantFactoryMethodLinear;break;case da:t=this.InterpolantFactoryMethodSmooth;break;case kl:t=this.InterpolantFactoryMethodBezier;break}if(t===void 0){let n="unsupported interpolation for "+this.ValueTypeName+" keyframe track named "+this.name;if(this.createInterpolant===void 0)if(e!==this.DefaultInterpolation)this.setInterpolation(this.DefaultInterpolation);else throw new Error(n);return Je("KeyframeTrack:",n),this}return this.createInterpolant=t,this}getInterpolation(){switch(this.createInterpolant){case this.InterpolantFactoryMethodDiscrete:return Os;case this.InterpolantFactoryMethodLinear:return wa;case this.InterpolantFactoryMethodSmooth:return da;case this.InterpolantFactoryMethodBezier:return kl}}getValueSize(){return this.values.length/this.times.length}shift(e){if(e!==0){let t=this.times;for(let n=0,s=t.length;n!==s;++n)t[n]+=e;ca(this.settings)&&(Ih(this.settings.inTangents,e),Ih(this.settings.outTangents,e))}return this}scale(e){if(e!==1){let t=this.times;for(let n=0,s=t.length;n!==s;++n)t[n]*=e;ca(this.settings)&&(Nh(this.settings.inTangents,e),Nh(this.settings.outTangents,e))}return this}trim(e,t){let n=this.times,s=n.length,r=0,a=s-1;for(;r!==s&&n[r]<e;)++r;for(;a!==-1&&n[a]>t;)--a;if(++a,r!==0||a!==s){r>=a&&(a=Math.max(a,1),r=a-1);let o=this.getValueSize();this.times=n.slice(r,a),this.values=this.values.slice(r*o,a*o)}return this}validate(){let e=!0,t=this.getValueSize();t-Math.floor(t)!==0&&(Ke("KeyframeTrack: Invalid value size in track.",this),e=!1);let n=this.times,s=this.values,r=n.length;r===0&&(Ke("KeyframeTrack: Track is empty.",this),e=!1);let a=null;for(let o=0;o!==r;o++){let l=n[o];if(typeof l=="number"&&isNaN(l)){Ke("KeyframeTrack: Time is not a valid number.",this,o,l),e=!1;break}if(a!==null&&a>l){Ke("KeyframeTrack: Out of order keys.",this,o,l,a),e=!1;break}a=l}if(s!==void 0&&wf(s))for(let o=0,l=s.length;o!==l;++o){let c=s[o];if(isNaN(c)){Ke("KeyframeTrack: Value is not a valid number.",this,o,c),e=!1;break}}return e}optimize(){let e=this.times.slice(),t=this.values.slice(),n=this.getValueSize(),s=this.getInterpolation()===da,r=e.length-1,a=1;for(let o=1;o<r;++o){let l=!1,c=e[o],h=e[o+1];if(c!==h&&(o!==1||c!==e[0]))if(s)l=!0;else{let f=o*n,d=f-n,u=f+n;for(let p=0;p!==n;++p){let _=t[f+p];if(_!==t[d+p]||_!==t[u+p]){l=!0;break}}}if(l){if(o!==a){e[a]=e[o];let f=o*n,d=a*n;for(let u=0;u!==n;++u)t[d+u]=t[f+u]}++a}}if(r>0){e[a]=e[r];for(let o=r*n,l=a*n,c=0;c!==n;++c)t[l+c]=t[o+c];++a}return a!==e.length?(this.times=e.slice(0,a),this.values=t.slice(0,a*n)):(this.times=e,this.values=t),this}clone(){let e=this.times.slice(),t=this.values.slice(),n=this.constructor,s=new n(this.name,e,t);return s.createInterpolant=this.createInterpolant,ca(this.settings)&&(s.settings={inTangents:this.settings.inTangents.slice(),outTangents:this.settings.outTangents.slice()}),s}};function Ih(i,e){for(let t=0,n=i.length;t!==n;t+=2)i[t]+=e}function Nh(i,e){for(let t=0,n=i.length;t!==n;t+=2)i[t]*=e}vn.prototype.ValueTypeName="";vn.prototype.TimeBufferType=Float32Array;vn.prototype.ValueBufferType=Float32Array;vn.prototype.DefaultInterpolation=wa;var mi=class extends vn{constructor(e,t,n){super(e,t,n)}};mi.prototype.ValueTypeName="bool";mi.prototype.ValueBufferType=Array;mi.prototype.DefaultInterpolation=Os;mi.prototype.InterpolantFactoryMethodLinear=void 0;mi.prototype.InterpolantFactoryMethodSmooth=void 0;var Za=class extends vn{constructor(e,t,n,s){super(e,t,n,s)}};Za.prototype.ValueTypeName="color";var Ja=class extends vn{constructor(e,t,n,s){super(e,t,n,s)}};Ja.prototype.ValueTypeName="number";var $a=class extends pi{constructor(e,t,n,s){super(e,t,n,s)}interpolate_(e,t,n,s){let r=this.resultBuffer,a=this.sampleValues,o=this.valueSize,l=(n-t)/(s-t),c=e*o;for(let h=c+o;c!==h;c+=4)On.slerpFlat(r,0,a,c-o,a,c,l);return r}},ur=class extends vn{constructor(e,t,n,s){super(e,t,n,s)}InterpolantFactoryMethodLinear(e){return new $a(this.times,this.values,this.getValueSize(),e)}};ur.prototype.ValueTypeName="quaternion";ur.prototype.InterpolantFactoryMethodSmooth=void 0;var gi=class extends vn{constructor(e,t,n){super(e,t,n)}};gi.prototype.ValueTypeName="string";gi.prototype.ValueBufferType=Array;gi.prototype.DefaultInterpolation=Os;gi.prototype.InterpolantFactoryMethodLinear=void 0;gi.prototype.InterpolantFactoryMethodSmooth=void 0;var Ka=class extends vn{constructor(e,t,n,s){super(e,t,n,s)}};Ka.prototype.ValueTypeName="vector";var Qa=class{constructor(e,t,n){let s=this,r=!1,a=0,o=0,l,c=[];this.onStart=void 0,this.onLoad=e,this.onProgress=t,this.onError=n,this._abortController=null,this.itemStart=function(h){o++,r===!1&&s.onStart!==void 0&&s.onStart(h,a,o),r=!0},this.itemEnd=function(h){a++,s.onProgress!==void 0&&s.onProgress(h,a,o),a===o&&(r=!1,s.onLoad!==void 0&&s.onLoad())},this.itemError=function(h){s.onError!==void 0&&s.onError(h)},this.resolveURL=function(h){return h=h.normalize("NFC"),l?l(h):h},this.setURLModifier=function(h){return l=h,this},this.addHandler=function(h,f){return c.push(h,f),this},this.removeHandler=function(h){let f=c.indexOf(h);return f!==-1&&c.splice(f,2),this},this.getHandler=function(h){for(let f=0,d=c.length;f<d;f+=2){let u=c[f],p=c[f+1];if(u.global&&(u.lastIndex=0),u.test(h))return p}return null},this.abort=function(){return this.abortController.abort(),this._abortController=null,this}}get abortController(){return this._abortController||(this._abortController=new AbortController),this._abortController}},Cu=new Qa,ja=class{constructor(e){this.manager=e!==void 0?e:Cu,this.crossOrigin="anonymous",this.withCredentials=!1,this.path="",this.resourcePath="",this.requestHeader={},this.priority="auto",this.cache="default",typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}load(){}loadAsync(e,t){let n=this;return new Promise(function(s,r){n.load(e,s,t,r)})}parse(){}setCrossOrigin(e){return this.crossOrigin=e,this}setWithCredentials(e){return this.withCredentials=e,this}setPath(e){return this.path=e,this}setResourcePath(e){return this.resourcePath=e,this}setRequestHeader(e){return this.requestHeader=e,this}setPriority(e){return this.priority=e,this}setCache(e){return this.cache=e,this}abort(){return this}};ja.DEFAULT_MATERIAL_NAME="__DEFAULT";var gs=class extends Jt{static registerNode(e){this.prototype._lightNode=e}constructor(e,t=1){super(),this.isLight=!0,this.type="Light",this.color=new tt(e),this.intensity=t}copy(e,t){return super.copy(e,t),this.color.copy(e.color),this.intensity=e.intensity,this}toJSON(e){let t=super.toJSON(e);return t.object.color=this.color.getHex(),t.object.intensity=this.intensity,t}},dr=class extends gs{constructor(e,t,n){super(e,n),this.isHemisphereLight=!0,this.type="HemisphereLight",this.position.copy(Jt.DEFAULT_UP),this.updateMatrix(),this.groundColor=new tt(t)}copy(e,t){return super.copy(e,t),this.groundColor.copy(e.groundColor),this}toJSON(e){let t=super.toJSON(e);return t.object.groundColor=this.groundColor.getHex(),t}},Ll=new wt,Lh=new F,kh=new F,eo=class{constructor(e){this.camera=e,this.intensity=1,this.bias=0,this.biasNode=null,this.normalBias=0,this.radius=1,this.blurSamples=8,this.mapSize=new Ce(512,512),this.mapType=cn,this.map=null,this.mapPass=null,this.matrix=new wt,this.autoUpdate=!0,this.needsUpdate=!1,this._frustum=new fi,this._frameExtents=new Ce(1,1),this._viewportCount=1,this._viewports=[new Pt(0,0,1,1)]}getViewportCount(){return this._viewportCount}getCamera(){return this.camera}getFrustum(){return this._frustum}updateMatrices(e){let t=this.camera;Lh.setFromMatrixPosition(e.matrixWorld),t.position.copy(Lh),kh.setFromMatrixPosition(e.target.matrixWorld),t.lookAt(kh),t.updateMatrixWorld(),this._updateMatrix(t,this.matrix,this._frustum)}_updateMatrix(e,t,n,s){Ll.multiplyMatrices(e.projectionMatrix,e.matrixWorldInverse),n.setFromProjectionMatrix(Ll,e.coordinateSystem,e.reversedDepth);let r=this._frameExtents,a=s?s.z/r.x:1,o=s?s.w/r.y:1,l=s?s.x/r.x:0,c=s?s.y/r.y:0;e.coordinateSystem===os||e.reversedDepth?t.set(.5*a,0,0,.5*a+l,0,.5*o,0,.5*o+c,0,0,1,0,0,0,0,1):t.set(.5*a,0,0,.5*a+l,0,.5*o,0,.5*o+c,0,0,.5,.5,0,0,0,1),t.multiply(Ll)}getViewport(e){return this._viewports[e]}getFrameExtents(){return this._frameExtents}dispose(){this.map&&this.map.dispose(),this.mapPass&&this.mapPass.dispose()}copy(e){return this.camera=e.camera.clone(),this.intensity=e.intensity,this.bias=e.bias,this.radius=e.radius,this.autoUpdate=e.autoUpdate,this.needsUpdate=e.needsUpdate,this.normalBias=e.normalBias,this.blurSamples=e.blurSamples,this.mapSize.copy(e.mapSize),this.mapType=e.mapType,this.biasNode=e.biasNode,this}clone(){return new this.constructor().copy(this)}toJSON(){let e={};return e.intensity=this.intensity,e.bias=this.bias,e.normalBias=this.normalBias,e.radius=this.radius,e.blurSamples=this.blurSamples,e.mapSize=this.mapSize.toArray(),e.mapType=this.mapType,e.camera=this.camera.toJSON(!1).object,delete e.camera.matrix,e}},ha=new F,ua=new On,kn=new F,fr=class extends Jt{constructor(){super(),this.isCamera=!0,this.type="Camera",this.matrixWorldInverse=new wt,this.projectionMatrix=new wt,this.projectionMatrixInverse=new wt,this.coordinateSystem=bn,this._reversedDepth=!1}get reversedDepth(){return this._reversedDepth}copy(e,t){return super.copy(e,t),this.matrixWorldInverse.copy(e.matrixWorldInverse),this.projectionMatrix.copy(e.projectionMatrix),this.projectionMatrixInverse.copy(e.projectionMatrixInverse),this.coordinateSystem=e.coordinateSystem,this}getWorldDirection(e){return super.getWorldDirection(e).negate()}updateMatrixWorld(e){super.updateMatrixWorld(e),this.matrixWorld.decompose(ha,ua,kn),kn.x===1&&kn.y===1&&kn.z===1?this.matrixWorldInverse.copy(this.matrixWorld).invert():this.matrixWorldInverse.compose(ha,ua,kn.set(1,1,1)).invert()}updateWorldMatrix(e,t,n=!1){super.updateWorldMatrix(e,t,n),this.matrixWorld.decompose(ha,ua,kn),kn.x===1&&kn.y===1&&kn.z===1?this.matrixWorldInverse.copy(this.matrixWorld).invert():this.matrixWorldInverse.compose(ha,ua,kn.set(1,1,1)).invert()}clone(){return new this.constructor().copy(this)}},ui=new F,Dh=new Ce,Uh=new Ce,sn=class extends fr{constructor(e=50,t=1,n=.1,s=2e3){super(),this.isPerspectiveCamera=!0,this.type="PerspectiveCamera",this.fov=e,this.zoom=1,this.near=n,this.far=s,this.focus=10,this.aspect=t,this.view=null,this.filmGauge=35,this.filmOffset=0,this.updateProjectionMatrix()}copy(e,t){return super.copy(e,t),this.fov=e.fov,this.zoom=e.zoom,this.near=e.near,this.far=e.far,this.focus=e.focus,this.aspect=e.aspect,this.view=e.view===null?null:Object.assign({},e.view),this.filmGauge=e.filmGauge,this.filmOffset=e.filmOffset,this}setFocalLength(e){let t=.5*this.getFilmHeight()/e;this.fov=Ea*2*Math.atan(t),this.updateProjectionMatrix()}getFocalLength(){let e=Math.tan(pa*.5*this.fov);return .5*this.getFilmHeight()/e}getEffectiveFOV(){return Ea*2*Math.atan(Math.tan(pa*.5*this.fov)/this.zoom)}getFilmWidth(){return this.filmGauge*Math.min(this.aspect,1)}getFilmHeight(){return this.filmGauge/Math.max(this.aspect,1)}getViewBounds(e,t,n){ui.set(-1,-1,.5).applyMatrix4(this.projectionMatrixInverse),t.set(ui.x,ui.y).multiplyScalar(-e/ui.z),ui.set(1,1,.5).applyMatrix4(this.projectionMatrixInverse),n.set(ui.x,ui.y).multiplyScalar(-e/ui.z)}getViewSize(e,t){return this.getViewBounds(e,Dh,Uh),t.subVectors(Uh,Dh)}setViewOffset(e,t,n,s,r,a){this.aspect=e/t,this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=e,this.view.fullHeight=t,this.view.offsetX=n,this.view.offsetY=s,this.view.width=r,this.view.height=a,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let e=this.near,t=e*Math.tan(pa*.5*this.fov)/this.zoom,n=2*t,s=this.aspect*n,r=-.5*s,a=this.view;if(this.view!==null&&this.view.enabled){let l=a.fullWidth,c=a.fullHeight;r+=a.offsetX*s/l,t-=a.offsetY*n/c,s*=a.width/l,n*=a.height/c}let o=this.filmOffset;o!==0&&(r+=e*o/this.getFilmWidth()),this.projectionMatrix.makePerspective(r,r+s,t,t-n,e,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(e){let t=super.toJSON(e);return t.object.fov=this.fov,t.object.zoom=this.zoom,t.object.near=this.near,t.object.far=this.far,t.object.focus=this.focus,t.object.aspect=this.aspect,this.view!==null&&(t.object.view=Object.assign({},this.view)),t.object.filmGauge=this.filmGauge,t.object.filmOffset=this.filmOffset,t}};var pr=class extends fr{constructor(e=-1,t=1,n=1,s=-1,r=.1,a=2e3){super(),this.isOrthographicCamera=!0,this.type="OrthographicCamera",this.zoom=1,this.view=null,this.left=e,this.right=t,this.top=n,this.bottom=s,this.near=r,this.far=a,this.updateProjectionMatrix()}copy(e,t){return super.copy(e,t),this.left=e.left,this.right=e.right,this.top=e.top,this.bottom=e.bottom,this.near=e.near,this.far=e.far,this.zoom=e.zoom,this.view=e.view===null?null:Object.assign({},e.view),this}setViewOffset(e,t,n,s,r,a){this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=e,this.view.fullHeight=t,this.view.offsetX=n,this.view.offsetY=s,this.view.width=r,this.view.height=a,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let e=(this.right-this.left)/(2*this.zoom),t=(this.top-this.bottom)/(2*this.zoom),n=(this.right+this.left)/2,s=(this.top+this.bottom)/2,r=n-e,a=n+e,o=s+t,l=s-t;if(this.view!==null&&this.view.enabled){let c=(this.right-this.left)/this.view.fullWidth/this.zoom,h=(this.top-this.bottom)/this.view.fullHeight/this.zoom;r+=c*this.view.offsetX,a=r+c*this.view.width,o-=h*this.view.offsetY,l=o-h*this.view.height}this.projectionMatrix.makeOrthographic(r,a,o,l,this.near,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(e){let t=super.toJSON(e);return t.object.zoom=this.zoom,t.object.left=this.left,t.object.right=this.right,t.object.top=this.top,t.object.bottom=this.bottom,t.object.near=this.near,t.object.far=this.far,this.view!==null&&(t.object.view=Object.assign({},this.view)),t}},Gl=class extends eo{constructor(){super(new pr(-5,5,5,-5,.5,500)),this.isDirectionalLightShadow=!0}},xs=class extends gs{constructor(e,t){super(e,t),this.isDirectionalLight=!0,this.type="DirectionalLight",this.position.copy(Jt.DEFAULT_UP),this.updateMatrix(),this.target=new Jt,this.shadow=new Gl}dispose(){super.dispose(),this.shadow.dispose()}copy(e){return super.copy(e),this.target=e.target.clone(),this.shadow=e.shadow.clone(),this}toJSON(e){let t=super.toJSON(e);return t.object.shadow=this.shadow.toJSON(),t.object.target=this.target.uuid,t}},mr=class extends gs{constructor(e,t){super(e,t),this.isAmbientLight=!0,this.type="AmbientLight"}};var is=-90,ss=1,vs=class extends Jt{constructor(e,t,n){super(),this.type="CubeCamera",this.renderTarget=n,this.coordinateSystem=null,this.activeMipmapLevel=0;let s=new sn(is,ss,e,t);s.layers=this.layers,this.add(s);let r=new sn(is,ss,e,t);r.layers=this.layers,this.add(r);let a=new sn(is,ss,e,t);a.layers=this.layers,this.add(a);let o=new sn(is,ss,e,t);o.layers=this.layers,this.add(o);let l=new sn(is,ss,e,t);l.layers=this.layers,this.add(l);let c=new sn(is,ss,e,t);c.layers=this.layers,this.add(c)}updateCoordinateSystem(){let e=this.coordinateSystem,t=this.children.concat(),[n,s,r,a,o,l]=t;for(let c of t)this.remove(c);if(e===bn)n.up.set(0,1,0),n.lookAt(1,0,0),s.up.set(0,1,0),s.lookAt(-1,0,0),r.up.set(0,0,-1),r.lookAt(0,1,0),a.up.set(0,0,1),a.lookAt(0,-1,0),o.up.set(0,1,0),o.lookAt(0,0,1),l.up.set(0,1,0),l.lookAt(0,0,-1);else if(e===os)n.up.set(0,-1,0),n.lookAt(-1,0,0),s.up.set(0,-1,0),s.lookAt(1,0,0),r.up.set(0,0,1),r.lookAt(0,1,0),a.up.set(0,0,-1),a.lookAt(0,-1,0),o.up.set(0,-1,0),o.lookAt(0,0,1),l.up.set(0,-1,0),l.lookAt(0,0,-1);else throw new Error("THREE.CubeCamera.updateCoordinateSystem(): Invalid coordinate system: "+e);for(let c of t)this.add(c),c.updateMatrixWorld()}update(e,t){this.parent===null&&this.updateMatrixWorld();let{renderTarget:n,activeMipmapLevel:s}=this;this.coordinateSystem!==e.coordinateSystem&&(this.coordinateSystem=e.coordinateSystem,this.updateCoordinateSystem());let[r,a,o,l,c,h]=this.children,f=e.getRenderTarget(),d=e.getActiveCubeFace(),u=e.getActiveMipmapLevel(),p=e.xr.enabled;e.xr.enabled=!1;let _=n.texture.mipmapsAutoUpdate;n.texture.mipmapsAutoUpdate=!1;let g=!1;e.isWebGLRenderer===!0?g=e.state.buffers.depth.getReversed():g=e.reversedDepthBuffer,e.setRenderTarget(n,0,s),g&&e.autoClear===!1&&e.clearDepth(),e.render(t,r),e.setRenderTarget(n,1,s),g&&e.autoClear===!1&&e.clearDepth(),e.render(t,a),e.setRenderTarget(n,2,s),g&&e.autoClear===!1&&e.clearDepth(),e.render(t,o),e.setRenderTarget(n,3,s),g&&e.autoClear===!1&&e.clearDepth(),e.render(t,l),e.setRenderTarget(n,4,s),g&&e.autoClear===!1&&e.clearDepth(),e.render(t,c),n.texture.mipmapsAutoUpdate=_,e.setRenderTarget(n,5,s),g&&e.autoClear===!1&&e.clearDepth(),e.render(t,h),e.setRenderTarget(f,d,u),e.xr.enabled=p,n.texture.needsPMREMUpdate=!0}},to=class extends sn{constructor(e=[]){super(),this.isArrayCamera=!0,this.isMultiViewCamera=!1,this.cameras=e,this.perCameraFrustumCulled=!1}};var yc="\\[\\]\\.:\\/",Sp=new RegExp("["+yc+"]","g"),bc="[^"+yc+"]",wp="[^"+yc.replace("\\.","")+"]",Ep=/((?:WC+[\/:])*)/.source.replace("WC",bc),Ap=/(WCOD+)?/.source.replace("WCOD",wp),Tp=/(?:\.(WC+)(?:\[(.+)\])?)?/.source.replace("WC",bc),Cp=/\.(WC+)(?:\[(.+)\])?/.source.replace("WC",bc),Rp=new RegExp("^"+Ep+Ap+Tp+Cp+"$"),Pp=["material","materials","bones","map"],Hl=class{constructor(e,t,n){let s=n||Rt.parseTrackName(t);this._targetGroup=e,this._bindings=e.subscribe_(t,s)}getValue(e,t){this.bind();let n=this._targetGroup.nCachedObjects_,s=this._bindings[n];s!==void 0&&s.getValue(e,t)}setValue(e,t){let n=this._bindings;for(let s=this._targetGroup.nCachedObjects_,r=n.length;s!==r;++s)n[s].setValue(e,t)}bind(){let e=this._bindings;for(let t=this._targetGroup.nCachedObjects_,n=e.length;t!==n;++t)e[t].bind()}unbind(){let e=this._bindings;for(let t=this._targetGroup.nCachedObjects_,n=e.length;t!==n;++t)e[t].unbind()}},Rt=class i{constructor(e,t,n){this.path=t,this.parsedPath=n||i.parseTrackName(t),this.node=i.findNode(e,this.parsedPath.nodeName),this.rootNode=e,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}static create(e,t,n){return e&&e.isAnimationObjectGroup?new i.Composite(e,t,n):new i(e,t,n)}static sanitizeNodeName(e){return e.replace(/\s/g,"_").replace(Sp,"")}static parseTrackName(e){let t=Rp.exec(e);if(t===null)throw new Error("THREE.PropertyBinding: Cannot parse trackName: "+e);let n={nodeName:t[2],objectName:t[3],objectIndex:t[4],propertyName:t[5],propertyIndex:t[6]},s=n.nodeName&&n.nodeName.lastIndexOf(".");if(s!==void 0&&s!==-1){let r=n.nodeName.substring(s+1);Pp.indexOf(r)!==-1&&(n.nodeName=n.nodeName.substring(0,s),n.objectName=r)}if(n.propertyName===null||n.propertyName.length===0)throw new Error("THREE.PropertyBinding: can not parse propertyName from trackName: "+e);return n}static findNode(e,t){if(t===void 0||t===""||t==="."||t===-1||t===e.name||t===e.uuid)return e;if(e.skeleton){let n=e.skeleton.getBoneByName(t);if(n!==void 0)return n}if(e.children){let n=function(r){for(let a=0;a<r.length;a++){let o=r[a];if(o.name===t||o.uuid===t)return o;let l=n(o.children);if(l)return l}return null},s=n(e.children);if(s)return s}return null}_getValue_unavailable(){}_setValue_unavailable(){}_getValue_direct(e,t){e[t]=this.targetObject[this.propertyName]}_getValue_array(e,t){let n=this.resolvedProperty;for(let s=0,r=n.length;s!==r;++s)e[t++]=n[s]}_getValue_arrayElement(e,t){e[t]=this.resolvedProperty[this.propertyIndex]}_getValue_toArray(e,t){this.resolvedProperty.toArray(e,t)}_setValue_direct(e,t){this.targetObject[this.propertyName]=e[t]}_setValue_direct_setNeedsUpdate(e,t){this.targetObject[this.propertyName]=e[t],this.targetObject.needsUpdate=!0}_setValue_direct_setMatrixWorldNeedsUpdate(e,t){this.targetObject[this.propertyName]=e[t],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_array(e,t){let n=this.resolvedProperty;for(let s=0,r=n.length;s!==r;++s)n[s]=e[t++]}_setValue_array_setNeedsUpdate(e,t){let n=this.resolvedProperty;for(let s=0,r=n.length;s!==r;++s)n[s]=e[t++];this.targetObject.needsUpdate=!0}_setValue_array_setMatrixWorldNeedsUpdate(e,t){let n=this.resolvedProperty;for(let s=0,r=n.length;s!==r;++s)n[s]=e[t++];this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_arrayElement(e,t){this.resolvedProperty[this.propertyIndex]=e[t]}_setValue_arrayElement_setNeedsUpdate(e,t){this.resolvedProperty[this.propertyIndex]=e[t],this.targetObject.needsUpdate=!0}_setValue_arrayElement_setMatrixWorldNeedsUpdate(e,t){this.resolvedProperty[this.propertyIndex]=e[t],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_fromArray(e,t){this.resolvedProperty.fromArray(e,t)}_setValue_fromArray_setNeedsUpdate(e,t){this.resolvedProperty.fromArray(e,t),this.targetObject.needsUpdate=!0}_setValue_fromArray_setMatrixWorldNeedsUpdate(e,t){this.resolvedProperty.fromArray(e,t),this.targetObject.matrixWorldNeedsUpdate=!0}_getValue_unbound(e,t){this.bind(),this.getValue(e,t)}_setValue_unbound(e,t){this.bind(),this.setValue(e,t)}bind(){let e=this.node,t=this.parsedPath,n=t.objectName,s=t.propertyName,r=t.propertyIndex;if(e||(e=i.findNode(this.rootNode,t.nodeName),this.node=e),this.getValue=this._getValue_unavailable,this.setValue=this._setValue_unavailable,!e){Je("PropertyBinding: No target node found for track: "+this.path+".");return}if(n){let c=t.objectIndex;switch(n){case"materials":if(!e.material){Ke("PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!e.material.materials){Ke("PropertyBinding: Can not bind to material.materials as node.material does not have a materials array.",this);return}e=e.material.materials;break;case"bones":if(!e.skeleton){Ke("PropertyBinding: Can not bind to bones as node does not have a skeleton.",this);return}e=e.skeleton.bones;for(let h=0;h<e.length;h++)if(e[h].name===c){c=h;break}break;case"map":if("map"in e){e=e.map;break}if(!e.material){Ke("PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!e.material.map){Ke("PropertyBinding: Can not bind to material.map as node.material does not have a map.",this);return}e=e.material.map;break;default:if(e[n]===void 0){Ke("PropertyBinding: Can not bind to objectName of node undefined.",this);return}e=e[n]}if(c!==void 0){if(e[c]===void 0){Ke("PropertyBinding: Trying to bind to objectIndex of objectName, but is undefined.",this,e);return}e=e[c]}}let a=e[s];if(a===void 0){let c=t.nodeName;Ke("PropertyBinding: Trying to update property for track: "+c+"."+s+" but it wasn't found.",e);return}let o=this.Versioning.None;this.targetObject=e,e.isMaterial===!0?o=this.Versioning.NeedsUpdate:e.isObject3D===!0&&(o=this.Versioning.MatrixWorldNeedsUpdate);let l=this.BindingType.Direct;if(r!==void 0){if(s==="morphTargetInfluences"){if(!e.geometry){Ke("PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.",this);return}if(!e.geometry.morphAttributes){Ke("PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.morphAttributes.",this);return}e.morphTargetDictionary[r]!==void 0&&(r=e.morphTargetDictionary[r])}l=this.BindingType.ArrayElement,this.resolvedProperty=a,this.propertyIndex=r}else a.fromArray!==void 0&&a.toArray!==void 0?(l=this.BindingType.HasFromToArray,this.resolvedProperty=a):Array.isArray(a)?(l=this.BindingType.EntireArray,this.resolvedProperty=a):this.propertyName=s;this.getValue=this.GetterByBindingType[l],this.setValue=this.SetterByBindingTypeAndVersioning[l][o]}unbind(){this.node=null,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}};Rt.Composite=Hl;Rt.prototype.BindingType={Direct:0,EntireArray:1,ArrayElement:2,HasFromToArray:3};Rt.prototype.Versioning={None:0,NeedsUpdate:1,MatrixWorldNeedsUpdate:2};Rt.prototype.GetterByBindingType=[Rt.prototype._getValue_direct,Rt.prototype._getValue_array,Rt.prototype._getValue_arrayElement,Rt.prototype._getValue_toArray];Rt.prototype.SetterByBindingTypeAndVersioning=[[Rt.prototype._setValue_direct,Rt.prototype._setValue_direct_setNeedsUpdate,Rt.prototype._setValue_direct_setMatrixWorldNeedsUpdate],[Rt.prototype._setValue_array,Rt.prototype._setValue_array_setNeedsUpdate,Rt.prototype._setValue_array_setMatrixWorldNeedsUpdate],[Rt.prototype._setValue_arrayElement,Rt.prototype._setValue_arrayElement_setNeedsUpdate,Rt.prototype._setValue_arrayElement_setMatrixWorldNeedsUpdate],[Rt.prototype._setValue_fromArray,Rt.prototype._setValue_fromArray_setNeedsUpdate,Rt.prototype._setValue_fromArray_setMatrixWorldNeedsUpdate]];var i_=new Float32Array(1);var Wl=class{static{this.prototype.isMatrix2=!0}constructor(e,t,n,s){this.elements=[1,0,0,1],e!==void 0&&this.set(e,t,n,s)}identity(){return this.set(1,0,0,1),this}fromArray(e,t=0){for(let n=0;n<4;n++)this.elements[n]=e[n+t];return this}set(e,t,n,s){let r=this.elements;return r[0]=e,r[2]=t,r[1]=n,r[3]=s,this}};var gr=class extends us{constructor(e=10,t=10,n=4473924,s=8947848){n=new tt(n),s=new tt(s);let r=t/2,a=e/t,o=e/2,l=[],c=[];for(let d=0,u=0,p=-o;d<=t;d++,p+=a){l.push(-o,0,p,o,0,p),l.push(p,0,-o,p,0,o);let _=d===r?n:s;_.toArray(c,u),u+=3,_.toArray(c,u),u+=3,_.toArray(c,u),u+=3,_.toArray(c,u),u+=3}let h=new mn;h.setAttribute("position",new Dt(l,3)),h.setAttribute("color",new Dt(c,3));let f=new Ii({vertexColors:!0,toneMapped:!1});super(h,f),this.type="GridHelper"}dispose(){super.dispose(),this.geometry.dispose(),this.material.dispose()}};function Mc(i,e,t,n){let s=Ip(n);switch(t){case cc:return i*e;case uc:return i*e/s.components*s.byteLength;case lo:return i*e/s.components*s.byteLength;case vi:return i*e*2/s.components*s.byteLength;case co:return i*e*2/s.components*s.byteLength;case hc:return i*e*3/s.components*s.byteLength;case Ln:return i*e*4/s.components*s.byteLength;case ho:return i*e*4/s.components*s.byteLength;case _r:case yr:return Math.floor((i+3)/4)*Math.floor((e+3)/4)*8;case br:case Mr:return Math.floor((i+3)/4)*Math.floor((e+3)/4)*16;case fo:case mo:return Math.max(i,16)*Math.max(e,8)/4;case uo:case po:return Math.max(i,8)*Math.max(e,8)/2;case go:case xo:case _o:case yo:return Math.floor((i+3)/4)*Math.floor((e+3)/4)*8;case vo:case Sr:case bo:return Math.floor((i+3)/4)*Math.floor((e+3)/4)*16;case Mo:return Math.floor((i+3)/4)*Math.floor((e+3)/4)*16;case So:return Math.floor((i+4)/5)*Math.floor((e+3)/4)*16;case wo:return Math.floor((i+4)/5)*Math.floor((e+4)/5)*16;case Eo:return Math.floor((i+5)/6)*Math.floor((e+4)/5)*16;case Ao:return Math.floor((i+5)/6)*Math.floor((e+5)/6)*16;case To:return Math.floor((i+7)/8)*Math.floor((e+4)/5)*16;case Co:return Math.floor((i+7)/8)*Math.floor((e+5)/6)*16;case Ro:return Math.floor((i+7)/8)*Math.floor((e+7)/8)*16;case Po:return Math.floor((i+9)/10)*Math.floor((e+4)/5)*16;case Io:return Math.floor((i+9)/10)*Math.floor((e+5)/6)*16;case No:return Math.floor((i+9)/10)*Math.floor((e+7)/8)*16;case Lo:return Math.floor((i+9)/10)*Math.floor((e+9)/10)*16;case ko:return Math.floor((i+11)/12)*Math.floor((e+9)/10)*16;case Do:return Math.floor((i+11)/12)*Math.floor((e+11)/12)*16;case Uo:case Fo:case Oo:return Math.ceil(i/4)*Math.ceil(e/4)*16;case Bo:case zo:return Math.ceil(i/4)*Math.ceil(e/4)*8;case wr:case Vo:return Math.ceil(i/4)*Math.ceil(e/4)*16}throw new Error(`Unable to determine texture byte length for ${t} format.`)}function Ip(i){switch(i){case cn:case rc:return{byteLength:1,components:1};case Ms:case ac:case Nn:return{byteLength:2,components:1};case ao:case oo:return{byteLength:2,components:4};case Pn:case ro:case In:return{byteLength:4,components:1};case oc:case lc:return{byteLength:4,components:3}}throw new Error(`THREE.TextureUtils: Unknown texture type ${i}.`)}typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("register",{detail:{revision:"187"}}));typeof window<"u"&&(window.__THREE__?Je("WARNING: Multiple instances of Three.js being imported."):window.__THREE__="187");function $u(){let i=null,e=!1,t=null,n=null;function s(r,a){n=i.requestAnimationFrame(s),t(r,a)}return{start:function(){e!==!0&&t!==null&&i!==null&&(n=i.requestAnimationFrame(s),e=!0)},stop:function(){i!==null&&i.cancelAnimationFrame(n),e=!1},setAnimationLoop:function(r){t=r},setContext:function(r){i=r}}}function Lp(i){let e=new WeakMap;function t(o,l){let c=o.array,h=o.usage,f=c.byteLength,d=i.createBuffer();i.bindBuffer(l,d),i.bufferData(l,c,h),o.onUploadCallback();let u;if(c instanceof Float32Array)u=i.FLOAT;else if(typeof Float16Array<"u"&&c instanceof Float16Array)u=i.HALF_FLOAT;else if(c instanceof Uint16Array)o.isFloat16BufferAttribute?u=i.HALF_FLOAT:u=i.UNSIGNED_SHORT;else if(c instanceof Int16Array)u=i.SHORT;else if(c instanceof Uint32Array)u=i.UNSIGNED_INT;else if(c instanceof Int32Array)u=i.INT;else if(c instanceof Int8Array)u=i.BYTE;else if(c instanceof Uint8Array)u=i.UNSIGNED_BYTE;else if(c instanceof Uint8ClampedArray)u=i.UNSIGNED_BYTE;else throw new Error("THREE.WebGLAttributes: Unsupported buffer data format: "+c);return{buffer:d,type:u,bytesPerElement:c.BYTES_PER_ELEMENT,version:o.version,size:f}}function n(o,l,c){let h=l.array,f=l.updateRanges;if(i.bindBuffer(c,o),f.length===0)i.bufferSubData(c,0,h);else{f.sort((u,p)=>u.start-p.start);let d=0;for(let u=1;u<f.length;u++){let p=f[d],_=f[u];_.start<=p.start+p.count+1?p.count=Math.max(p.count,_.start+_.count-p.start):(++d,f[d]=_)}f.length=d+1;for(let u=0,p=f.length;u<p;u++){let _=f[u];i.bufferSubData(c,_.start*h.BYTES_PER_ELEMENT,h,_.start,_.count)}l.clearUpdateRanges()}l.onUploadCallback()}function s(o){return o.isInterleavedBufferAttribute&&(o=o.data),e.get(o)}function r(o){o.isInterleavedBufferAttribute&&(o=o.data);let l=e.get(o);l&&(i.deleteBuffer(l.buffer),e.delete(o))}function a(o,l){if(o.isInterleavedBufferAttribute&&(o=o.data),o.isGLBufferAttribute){let h=e.get(o);(!h||h.version<o.version)&&e.set(o,{buffer:o.buffer,type:o.type,bytesPerElement:o.elementSize,version:o.version});return}let c=e.get(o);if(c===void 0)e.set(o,t(o,l));else if(c.version<o.version){if(c.size!==o.array.byteLength)throw new Error("THREE.WebGLAttributes: The size of the buffer attribute's array buffer does not match the original size. Resizing buffer attributes is not supported.");n(c.buffer,o,l),c.version=o.version}}return{get:s,remove:r,update:a}}var kp=`#ifdef USE_ALPHAHASH
	if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;
#endif`,Dp=`#ifdef USE_ALPHAHASH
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
#endif`,Up=`#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;
#endif`,Fp=`#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,Op=`#ifdef USE_ALPHATEST
	#ifdef ALPHA_TO_COVERAGE
	diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );
	if ( diffuseColor.a == 0.0 ) discard;
	#else
	if ( diffuseColor.a < alphaTest ) discard;
	#endif
#endif`,Bp=`#ifdef USE_ALPHATEST
	uniform float alphaTest;
#endif`,zp=`#ifdef USE_AOMAP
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
#endif`,Vp=`#ifdef USE_AOMAP
	uniform sampler2D aoMap;
	uniform float aoMapIntensity;
#endif`,Gp=`#ifdef USE_BATCHING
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
#endif`,Hp=`#ifdef USE_BATCHING
	mat4 batchingMatrix = getBatchingMatrix( getIndirectIndex( gl_DrawID ) );
#endif`,Wp=`vec3 transformed = vec3( position );
#ifdef USE_ALPHAHASH
	vPosition = vec3( position );
#endif`,Xp=`vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
	vec3 objectTangent = vec3( tangent.xyz );
#endif`,qp=`float G_BlinnPhong_Implicit( ) {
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
} // validated`,Yp=`#ifdef USE_IRIDESCENCE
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
#endif`,Zp=`#ifdef USE_BUMPMAP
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
#endif`,Jp=`#if NUM_CLIPPING_PLANES > 0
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
#endif`,$p=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
#endif`,Kp=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
#endif`,Qp=`#if NUM_CLIPPING_PLANES > 0
	vClipPosition = - mvPosition.xyz;
#endif`,jp=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	diffuseColor *= vColor;
#endif`,em=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#endif`,tm=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	varying vec4 vColor;
#endif`,nm=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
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
#endif`,im=`#define PI 3.141592653589793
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
} // validated`,sm=`vec3 transformedNormal = objectNormal;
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
#endif`,rm=`#ifdef USE_DISPLACEMENTMAP
	uniform sampler2D displacementMap;
	uniform float displacementScale;
	uniform float displacementBias;
#endif`,am=`#ifdef USE_DISPLACEMENTMAP
	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );
#endif`,om=`#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
	#ifdef DECODE_VIDEO_TEXTURE_EMISSIVE
		emissiveColor = sRGBTransferEOTF( emissiveColor );
	#endif
	totalEmissiveRadiance *= emissiveColor.rgb;
#endif`,lm=`#ifdef USE_EMISSIVEMAP
	uniform sampler2D emissiveMap;
#endif`,cm="gl_FragColor = linearToOutputTexel( gl_FragColor );",hm=`vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferEOTF( in vec4 value ) {
	return vec4( mix( pow( value.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), value.rgb * 0.0773993808, vec3( lessThanEqual( value.rgb, vec3( 0.04045 ) ) ) ), value.a );
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}`,um=`#ifdef USE_ENVMAP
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
#endif`,dm=`#ifdef USE_ENVMAP
	uniform float envMapIntensity;
	uniform mat3 envMapRotation;
	uniform samplerCube envMap;
	#ifdef ENVMAP_TYPE_PMREM
		float roughnessToMip( const in float roughness ) {
			float r = clamp( roughness, 0.0, 1.0 );
			return ENVMAP_MAX_LOD * r * ( 2.0 - r );
		}
	#endif
#endif`,fm=`#ifdef USE_ENVMAP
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
#endif`,pm=`#ifdef USE_ENVMAP
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		
		varying vec3 vWorldPosition;
	#else
		varying vec3 vReflect;
		uniform float refractionRatio;
	#endif
#endif`,mm=`#ifdef USE_ENVMAP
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
#endif`,gm=`#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
#endif`,xm=`#ifdef USE_FOG
	varying float vFogDepth;
#endif`,vm=`#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`,_m=`#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif`,ym=`#ifdef USE_GRADIENTMAP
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
}`,bm=`#ifdef USE_LIGHTMAP
	uniform sampler2D lightMap;
	uniform float lightMapIntensity;
#endif`,Mm=`LambertMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularStrength = specularStrength;`,Sm=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert`,wm=`uniform bool receiveShadow;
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
#include <lightprobes_pars_fragment>`,Em=`#ifdef USE_ENVMAP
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
#endif`,Am=`ToonMaterial material;
material.diffuseColor = diffuseColor.rgb;`,Tm=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`,Cm=`BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;`,Rm=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong`,Pm=`PhysicalMaterial material;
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
#endif`,Im=`uniform sampler2D dfgLUT;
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
}`,Nm=`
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
#endif`,Lm=`#if defined( RE_IndirectDiffuse )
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
#endif`,km=`#if defined( RE_IndirectDiffuse )
	#if defined( LAMBERT ) || defined( PHONG )
		irradiance += iblIrradiance;
	#endif
	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
#if defined( RE_IndirectSpecular )
	RE_IndirectSpecular( radiance, iblIrradiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`,Dm=`#if NUM_LIGHT_PROBE_GRIDS > 0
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
#endif`,Um=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
#endif`,Fm=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	uniform float logDepthBufFC;
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,Om=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,Bm=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	vFragDepth = 1.0 + gl_Position.w;
	vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );
#endif`,zm=`#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif`,Vm=`#ifdef USE_MAP
	uniform sampler2D map;
#endif`,Gm=`#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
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
#endif`,Hm=`#if defined( USE_POINTS_UV )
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
#endif`,Wm=`float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
	metalnessFactor *= texelMetalness.b;
#endif`,Xm=`#ifdef USE_METALNESSMAP
	uniform sampler2D metalnessMap;
#endif`,qm=`#ifdef USE_INSTANCING_MORPH
	float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	float morphTargetBaseInfluence = texelFetch( morphTexture, ivec2( 0, gl_InstanceID ), 0 ).r;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		morphTargetInfluences[i] =  texelFetch( morphTexture, ivec2( i + 1, gl_InstanceID ), 0 ).r;
	}
#endif`,Ym=`#if defined( USE_MORPHCOLORS )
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
#endif`,Zm=`#ifdef USE_MORPHNORMALS
	objectNormal *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,Jm=`#ifdef USE_MORPHTARGETS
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
#endif`,$m=`#ifdef USE_MORPHTARGETS
	transformed *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,Km=`float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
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
vec3 nonPerturbedNormal = normal;`,Qm=`#ifdef USE_NORMALMAP_OBJECTSPACE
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
#endif`,jm=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,eg=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,tg=`#ifndef FLAT_SHADED
	vNormal = normalize( transformedNormal );
	#ifdef USE_TANGENT
		vTangent = normalize( transformedTangent );
		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );
		#ifdef FLIP_SIDED
			vBitangent = - vBitangent;
		#endif
	#endif
#endif`,ng=`#ifdef USE_NORMALMAP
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
#endif`,ig=`#ifdef USE_CLEARCOAT
	vec3 clearcoatNormal = nonPerturbedNormal;
#endif`,sg=`#ifdef USE_CLEARCOAT_NORMALMAP
	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;
	clearcoatMapN.xy *= clearcoatNormalScale;
	clearcoatNormal = normalize( tbn2 * clearcoatMapN );
#endif`,rg=`#ifdef USE_CLEARCOATMAP
	uniform sampler2D clearcoatMap;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform sampler2D clearcoatNormalMap;
	uniform vec2 clearcoatNormalScale;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform sampler2D clearcoatRoughnessMap;
#endif`,ag=`#ifdef USE_IRIDESCENCEMAP
	uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform sampler2D iridescenceThicknessMap;
#endif`,og=`#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );`,lg=`vec3 packNormalToRGB( const in vec3 normal ) {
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
}`,cg=`#ifdef PREMULTIPLIED_ALPHA
	gl_FragColor.rgb *= gl_FragColor.a;
#endif`,hg=`vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`,ug=`#ifdef DITHERING
	gl_FragColor.rgb = dithering( gl_FragColor.rgb );
#endif`,dg=`#ifdef DITHERING
	vec3 dithering( vec3 color ) {
		float grid_position = rand( gl_FragCoord.xy );
		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );
		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );
		return color + dither_shift_RGB;
	}
#endif`,fg=`float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
	roughnessFactor *= texelRoughness.g;
#endif`,pg=`#ifdef USE_ROUGHNESSMAP
	uniform sampler2D roughnessMap;
#endif`,mg=`#if NUM_SPOT_LIGHT_COORDS > 0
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
#endif`,gg=`#if NUM_SPOT_LIGHT_COORDS > 0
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
#endif`,xg=`#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_SUN_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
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
#endif`,vg=`float getShadowMask() {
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
}`,_g=`#ifdef USE_SKINNING
	mat4 boneMatX = getBoneMatrix( skinIndex.x );
	mat4 boneMatY = getBoneMatrix( skinIndex.y );
	mat4 boneMatZ = getBoneMatrix( skinIndex.z );
	mat4 boneMatW = getBoneMatrix( skinIndex.w );
#endif`,yg=`#ifdef USE_SKINNING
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
#endif`,bg=`#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`,Mg=`#ifdef USE_SKINNING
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
#endif`,Sg=`float specularStrength;
#ifdef USE_SPECULARMAP
	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );
	specularStrength = texelSpecular.r;
#else
	specularStrength = 1.0;
#endif`,wg=`#ifdef USE_SPECULARMAP
	uniform sampler2D specularMap;
#endif`,Eg=`#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`,Ag=`#ifndef saturate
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
vec3 CustomToneMapping( vec3 color ) { return color; }`,Tg=`#ifdef USE_TRANSMISSION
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
#endif`,Cg=`#ifdef USE_TRANSMISSION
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
#endif`,Rg=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,Pg=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,Ig=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,Ng=`#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
	vec4 worldPosition = vec4( transformed, 1.0 );
	#ifdef USE_BATCHING
		worldPosition = batchingMatrix * worldPosition;
	#endif
	#ifdef USE_INSTANCING
		worldPosition = instanceMatrix * worldPosition;
	#endif
	worldPosition = modelMatrix * worldPosition;
#endif`,Lg=`varying vec2 vUv;
uniform mat3 uvTransform;
void main() {
	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	gl_Position = vec4( position.xy, 1.0, 1.0 );
}`,kg=`uniform sampler2D t2D;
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
}`,Dg=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,Ug=`uniform float backgroundBlurriness;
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
}`,Fg=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,Og=`uniform samplerCube tCube;
uniform float tFlip;
uniform float opacity;
varying vec3 vWorldDirection;
void main() {
	vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );
	gl_FragColor = texColor;
	gl_FragColor.a *= opacity;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,Bg=`#include <common>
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
}`,zg=`#if DEPTH_PACKING == 3200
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
}`,Vg=`#define DISTANCE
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
}`,Gg=`#define DISTANCE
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
}`,Hg=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
}`,Wg=`uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
	vec3 direction = normalize( vWorldDirection );
	vec2 sampleUV = equirectUv( direction );
	gl_FragColor = texture2D( tEquirect, sampleUV );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,Xg=`uniform float scale;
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
}`,qg=`uniform vec3 diffuse;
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
}`,Yg=`#include <common>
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
}`,Zg=`uniform vec3 diffuse;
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
}`,Jg=`#define LAMBERT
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
}`,$g=`#define LAMBERT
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
}`,Kg=`#define MATCAP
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
}`,Qg=`#define MATCAP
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
}`,jg=`#define NORMAL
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
}`,e0=`#define NORMAL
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
}`,t0=`#define PHONG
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
}`,n0=`#define PHONG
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
}`,i0=`#define STANDARD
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
}`,s0=`#define STANDARD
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
}`,r0=`#define TOON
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
}`,a0=`#define TOON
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
}`,o0=`uniform float size;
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
}`,l0=`uniform vec3 diffuse;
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
}`,c0=`#include <common>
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
}`,h0=`uniform vec3 color;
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
}`,u0=`uniform float rotation;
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
}`,d0=`uniform vec3 diffuse;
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
}`,lt={alphahash_fragment:kp,alphahash_pars_fragment:Dp,alphamap_fragment:Up,alphamap_pars_fragment:Fp,alphatest_fragment:Op,alphatest_pars_fragment:Bp,aomap_fragment:zp,aomap_pars_fragment:Vp,batching_pars_vertex:Gp,batching_vertex:Hp,begin_vertex:Wp,beginnormal_vertex:Xp,bsdfs:qp,iridescence_fragment:Yp,bumpmap_pars_fragment:Zp,clipping_planes_fragment:Jp,clipping_planes_pars_fragment:$p,clipping_planes_pars_vertex:Kp,clipping_planes_vertex:Qp,color_fragment:jp,color_pars_fragment:em,color_pars_vertex:tm,color_vertex:nm,common:im,defaultnormal_vertex:sm,displacementmap_pars_vertex:rm,displacementmap_vertex:am,emissivemap_fragment:om,emissivemap_pars_fragment:lm,colorspace_fragment:cm,colorspace_pars_fragment:hm,envmap_fragment:um,envmap_common_pars_fragment:dm,envmap_pars_fragment:fm,envmap_pars_vertex:pm,envmap_physical_pars_fragment:Em,envmap_vertex:mm,fog_vertex:gm,fog_pars_vertex:xm,fog_fragment:vm,fog_pars_fragment:_m,gradientmap_pars_fragment:ym,lightmap_pars_fragment:bm,lights_lambert_fragment:Mm,lights_lambert_pars_fragment:Sm,lights_pars_begin:wm,lights_toon_fragment:Am,lights_toon_pars_fragment:Tm,lights_phong_fragment:Cm,lights_phong_pars_fragment:Rm,lights_physical_fragment:Pm,lights_physical_pars_fragment:Im,lights_fragment_begin:Nm,lights_fragment_maps:Lm,lights_fragment_end:km,lightprobes_pars_fragment:Dm,logdepthbuf_fragment:Um,logdepthbuf_pars_fragment:Fm,logdepthbuf_pars_vertex:Om,logdepthbuf_vertex:Bm,map_fragment:zm,map_pars_fragment:Vm,map_particle_fragment:Gm,map_particle_pars_fragment:Hm,metalnessmap_fragment:Wm,metalnessmap_pars_fragment:Xm,morphinstance_vertex:qm,morphcolor_vertex:Ym,morphnormal_vertex:Zm,morphtarget_pars_vertex:Jm,morphtarget_vertex:$m,normal_fragment_begin:Km,normal_fragment_maps:Qm,normal_pars_fragment:jm,normal_pars_vertex:eg,normal_vertex:tg,normalmap_pars_fragment:ng,clearcoat_normal_fragment_begin:ig,clearcoat_normal_fragment_maps:sg,clearcoat_pars_fragment:rg,iridescence_pars_fragment:ag,opaque_fragment:og,packing:lg,premultiplied_alpha_fragment:cg,project_vertex:hg,dithering_fragment:ug,dithering_pars_fragment:dg,roughnessmap_fragment:fg,roughnessmap_pars_fragment:pg,shadowmap_pars_fragment:mg,shadowmap_pars_vertex:gg,shadowmap_vertex:xg,shadowmask_pars_fragment:vg,skinbase_vertex:_g,skinning_pars_vertex:yg,skinning_vertex:bg,skinnormal_vertex:Mg,specularmap_fragment:Sg,specularmap_pars_fragment:wg,tonemapping_fragment:Eg,tonemapping_pars_fragment:Ag,transmission_fragment:Tg,transmission_pars_fragment:Cg,uv_pars_fragment:Rg,uv_pars_vertex:Pg,uv_vertex:Ig,worldpos_vertex:Ng,background_vert:Lg,background_frag:kg,backgroundCube_vert:Dg,backgroundCube_frag:Ug,cube_vert:Fg,cube_frag:Og,depth_vert:Bg,depth_frag:zg,distance_vert:Vg,distance_frag:Gg,equirect_vert:Hg,equirect_frag:Wg,linedashed_vert:Xg,linedashed_frag:qg,meshbasic_vert:Yg,meshbasic_frag:Zg,meshlambert_vert:Jg,meshlambert_frag:$g,meshmatcap_vert:Kg,meshmatcap_frag:Qg,meshnormal_vert:jg,meshnormal_frag:e0,meshphong_vert:t0,meshphong_frag:n0,meshphysical_vert:i0,meshphysical_frag:s0,meshtoon_vert:r0,meshtoon_frag:a0,points_vert:o0,points_frag:l0,shadow_vert:c0,shadow_frag:h0,sprite_vert:u0,sprite_frag:d0},Pe={common:{diffuse:{value:new tt(16777215)},opacity:{value:1},map:{value:null},mapTransform:{value:new je},alphaMap:{value:null},alphaMapTransform:{value:new je},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new je}},envmap:{envMap:{value:null},envMapRotation:{value:new je},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98},dfgLUT:{value:null}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new je}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new je}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new je},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new je},normalScale:{value:new Ce(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new je},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new je}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new je}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new je}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new tt(16777215)}},lights:{ambientLightColor:{value:[]},lightProbe:{value:[]},sunLights:{value:[],properties:{direction:{},color:{}}},sunLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},sunShadowMatrix:{value:[]},sunShadowCascade:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null},probesSH:{value:[]},probesMin:{value:[]},probesMax:{value:[]},probesResolution:{value:[]}},points:{diffuse:{value:new tt(16777215)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new je},alphaTest:{value:0},uvTransform:{value:new je}},sprite:{diffuse:{value:new tt(16777215)},opacity:{value:1},center:{value:new Ce(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new je},alphaMap:{value:null},alphaMapTransform:{value:new je},alphaTest:{value:0}}},Hn={basic:{uniforms:en([Pe.common,Pe.specularmap,Pe.envmap,Pe.aomap,Pe.lightmap,Pe.fog]),vertexShader:lt.meshbasic_vert,fragmentShader:lt.meshbasic_frag},lambert:{uniforms:en([Pe.common,Pe.specularmap,Pe.envmap,Pe.aomap,Pe.lightmap,Pe.emissivemap,Pe.bumpmap,Pe.normalmap,Pe.displacementmap,Pe.fog,Pe.lights,{emissive:{value:new tt(0)},envMapIntensity:{value:1}}]),vertexShader:lt.meshlambert_vert,fragmentShader:lt.meshlambert_frag},phong:{uniforms:en([Pe.common,Pe.specularmap,Pe.envmap,Pe.aomap,Pe.lightmap,Pe.emissivemap,Pe.bumpmap,Pe.normalmap,Pe.displacementmap,Pe.fog,Pe.lights,{emissive:{value:new tt(0)},specular:{value:new tt(1118481)},shininess:{value:30},envMapIntensity:{value:1}}]),vertexShader:lt.meshphong_vert,fragmentShader:lt.meshphong_frag},standard:{uniforms:en([Pe.common,Pe.envmap,Pe.aomap,Pe.lightmap,Pe.emissivemap,Pe.bumpmap,Pe.normalmap,Pe.displacementmap,Pe.roughnessmap,Pe.metalnessmap,Pe.fog,Pe.lights,{emissive:{value:new tt(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:lt.meshphysical_vert,fragmentShader:lt.meshphysical_frag},toon:{uniforms:en([Pe.common,Pe.aomap,Pe.lightmap,Pe.emissivemap,Pe.bumpmap,Pe.normalmap,Pe.displacementmap,Pe.gradientmap,Pe.fog,Pe.lights,{emissive:{value:new tt(0)}}]),vertexShader:lt.meshtoon_vert,fragmentShader:lt.meshtoon_frag},matcap:{uniforms:en([Pe.common,Pe.bumpmap,Pe.normalmap,Pe.displacementmap,Pe.fog,{matcap:{value:null}}]),vertexShader:lt.meshmatcap_vert,fragmentShader:lt.meshmatcap_frag},points:{uniforms:en([Pe.points,Pe.fog]),vertexShader:lt.points_vert,fragmentShader:lt.points_frag},dashed:{uniforms:en([Pe.common,Pe.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:lt.linedashed_vert,fragmentShader:lt.linedashed_frag},depth:{uniforms:en([Pe.common,Pe.displacementmap]),vertexShader:lt.depth_vert,fragmentShader:lt.depth_frag},normal:{uniforms:en([Pe.common,Pe.bumpmap,Pe.normalmap,Pe.displacementmap,{opacity:{value:1}}]),vertexShader:lt.meshnormal_vert,fragmentShader:lt.meshnormal_frag},sprite:{uniforms:en([Pe.sprite,Pe.fog]),vertexShader:lt.sprite_vert,fragmentShader:lt.sprite_frag},background:{uniforms:{uvTransform:{value:new je},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:lt.background_vert,fragmentShader:lt.background_frag},backgroundCube:{uniforms:{envMap:{value:null},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new je}},vertexShader:lt.backgroundCube_vert,fragmentShader:lt.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:lt.cube_vert,fragmentShader:lt.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:lt.equirect_vert,fragmentShader:lt.equirect_frag},distance:{uniforms:en([Pe.common,Pe.displacementmap,{referencePosition:{value:new F},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:lt.distance_vert,fragmentShader:lt.distance_frag},shadow:{uniforms:en([Pe.lights,Pe.fog,{color:{value:new tt(0)},opacity:{value:1}}]),vertexShader:lt.shadow_vert,fragmentShader:lt.shadow_frag}};Hn.physical={uniforms:en([Hn.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new je},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new je},clearcoatNormalScale:{value:new Ce(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new je},diffuseRoughness:{value:0},diffuseRoughnessMap:{value:null},diffuseRoughnessMapTransform:{value:new je},dispersion:{value:0},retroreflectivity:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new je},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new je},sheen:{value:0},sheenColor:{value:new tt(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new je},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new je},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new je},transmissionSamplerSize:{value:new Ce},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new je},attenuationDistance:{value:0},attenuationColor:{value:new tt(0)},specularColor:{value:new tt(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new je},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new je},anisotropyVector:{value:new Ce},anisotropyMap:{value:null},anisotropyMapTransform:{value:new je}}]),vertexShader:lt.meshphysical_vert,fragmentShader:lt.meshphysical_frag};var Ho={r:0,b:0,g:0},f0=new wt,Ku=new je;Ku.set(-1,0,0,0,1,0,0,0,1);function p0(i,e,t,n,s,r){let a=new tt(0),o=s===!0?0:1,l,c,h=null,f=0,d=null;function u(S){let A=S.isScene===!0?S.background:null;if(A&&A.isTexture){let M=S.backgroundBlurriness>0;A=e.get(A,M)}return A}function p(S){let A=!1,M=u(S);M===null?g(a,o):M&&M.isColor&&(g(M,1),A=!0);let b=i.xr.getEnvironmentBlendMode();b==="additive"?t.buffers.color.setClear(0,0,0,1,r):b==="alpha-blend"&&t.buffers.color.setClear(0,0,0,0,r),(i.autoClear||A)&&(t.buffers.depth.setTest(!0),t.buffers.depth.setMask(!0),t.buffers.color.setMask(!0),i.clear(i.autoClearColor,i.autoClearDepth,i.autoClearStencil))}function _(S,A){let M=u(A);M&&M.isCubeTexture?(c===void 0&&(c=new gn(new ds(1,1,1),new zn({name:"BackgroundCubeMaterial",uniforms:Oi(Hn.backgroundCube.uniforms),vertexShader:Hn.backgroundCube.vertexShader,fragmentShader:Hn.backgroundCube.fragmentShader,side:an,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),c.geometry.deleteAttribute("normal"),c.geometry.deleteAttribute("uv"),c.onBeforeRender=function(b,E,x){this.matrixWorld.copyPosition(x.matrixWorld)},Object.defineProperty(c.material,"envMap",{get:function(){return this.uniforms.envMap.value}}),n.update(c)),c.material.uniforms.envMap.value=M,c.material.uniforms.backgroundBlurriness.value=A.backgroundBlurriness,c.material.uniforms.backgroundIntensity.value=A.backgroundIntensity,c.material.uniforms.backgroundRotation.value.setFromMatrix4(f0.makeRotationFromEuler(A.backgroundRotation)).transpose(),M.isRenderTargetTexture===!1&&c.material.uniforms.backgroundRotation.value.premultiply(Ku),c.material.toneMapped=gt.getTransfer(M.colorSpace)!==Mt,(h!==M||f!==M.version||d!==i.toneMapping)&&(c.material.needsUpdate=!0,h=M,f=M.version,d=i.toneMapping),c.layers.enableAll(),S.unshift(c,c.geometry,c.material,0,0,null)):M&&M.isTexture&&(l===void 0&&(l=new gn(new lr(2,2),new zn({name:"BackgroundMaterial",uniforms:Oi(Hn.background.uniforms),vertexShader:Hn.background.vertexShader,fragmentShader:Hn.background.fragmentShader,side:xi,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),l.geometry.deleteAttribute("normal"),Object.defineProperty(l.material,"map",{get:function(){return this.uniforms.t2D.value}}),n.update(l)),l.material.uniforms.t2D.value=M,l.material.uniforms.backgroundIntensity.value=A.backgroundIntensity,l.material.toneMapped=gt.getTransfer(M.colorSpace)!==Mt,M.matrixAutoUpdate===!0&&M.updateMatrix(),l.material.uniforms.uvTransform.value.copy(M.matrix),(h!==M||f!==M.version||d!==i.toneMapping)&&(l.material.needsUpdate=!0,h=M,f=M.version,d=i.toneMapping),l.layers.enableAll(),S.unshift(l,l.geometry,l.material,0,0,null))}function g(S,A){S.getRGB(Ho,_c(i)),t.buffers.color.setClear(Ho.r,Ho.g,Ho.b,A,r)}function m(){c!==void 0&&(c.geometry.dispose(),c.material.dispose(),c=void 0),l!==void 0&&(l.geometry.dispose(),l.material.dispose(),l=void 0)}return{getClearColor:function(){return a},setClearColor:function(S,A=1){a.set(S),o=A,g(a,o)},getClearAlpha:function(){return o},setClearAlpha:function(S){o=S,g(a,o)},render:p,addToRenderList:_,dispose:m}}function m0(i,e){let t=i.getParameter(i.MAX_VERTEX_ATTRIBS),n={},s=d(null),r=s,a=!1;function o(R,O,W,C,V){let Q=!1,q=f(R,C,W,O);r!==q&&(r=q,c(r.object)),Q=u(R,C,W,V),Q&&p(R,C,W,V),V!==null&&e.update(V,i.ELEMENT_ARRAY_BUFFER),(Q||a)&&(a=!1,M(R,O,W,C),V!==null&&i.bindBuffer(i.ELEMENT_ARRAY_BUFFER,e.get(V).buffer))}function l(){return i.createVertexArray()}function c(R){return i.bindVertexArray(R)}function h(R){return i.deleteVertexArray(R)}function f(R,O,W,C){let V=C.wireframe===!0,Q=n[O.id];Q===void 0&&(Q={},n[O.id]=Q);let q=R.isInstancedMesh===!0?R.id:0,ae=Q[q];ae===void 0&&(ae={},Q[q]=ae);let J=ae[W.id];J===void 0&&(J={},ae[W.id]=J);let D=J[V];return D===void 0&&(D=d(l()),J[V]=D),D}function d(R){let O=[],W=[],C=[];for(let V=0;V<t;V++)O[V]=0,W[V]=0,C[V]=0;return{geometry:null,program:null,wireframe:!1,newAttributes:O,enabledAttributes:W,attributeDivisors:C,object:R,attributes:{},index:null}}function u(R,O,W,C){let V=r.attributes,Q=O.attributes,q=0,ae=W.getAttributes();for(let J in ae)if(ae[J].location>=0){let Y=V[J],ue=Q[J];if(ue===void 0&&(J==="instanceMatrix"&&R.instanceMatrix&&(ue=R.instanceMatrix),J==="instanceColor"&&R.instanceColor&&(ue=R.instanceColor)),Y===void 0||Y.attribute!==ue||ue&&Y.data!==ue.data)return!0;q++}return r.attributesNum!==q||r.index!==C}function p(R,O,W,C){let V={},Q=O.attributes,q=0,ae=W.getAttributes();for(let J in ae)if(ae[J].location>=0){let Y=Q[J];Y===void 0&&(J==="instanceMatrix"&&R.instanceMatrix&&(Y=R.instanceMatrix),J==="instanceColor"&&R.instanceColor&&(Y=R.instanceColor));let ue={};ue.attribute=Y,Y&&Y.data&&(ue.data=Y.data),V[J]=ue,q++}r.attributes=V,r.attributesNum=q,r.index=C}function _(){let R=r.newAttributes;for(let O=0,W=R.length;O<W;O++)R[O]=0}function g(R){m(R,0)}function m(R,O){let W=r.newAttributes,C=r.enabledAttributes,V=r.attributeDivisors;W[R]=1,C[R]===0&&(i.enableVertexAttribArray(R),C[R]=1),V[R]!==O&&(i.vertexAttribDivisor(R,O),V[R]=O)}function S(){let R=r.newAttributes,O=r.enabledAttributes;for(let W=0,C=O.length;W<C;W++)O[W]!==R[W]&&(i.disableVertexAttribArray(W),O[W]=0)}function A(R,O,W,C,V,Q,q){q===!0?i.vertexAttribIPointer(R,O,W,V,Q):i.vertexAttribPointer(R,O,W,C,V,Q)}function M(R,O,W,C){_();let V=C.attributes,Q=W.getAttributes(),q=O.defaultAttributeValues;for(let ae in Q){let J=Q[ae];if(J.location>=0){let D=V[ae];if(D===void 0&&(ae==="instanceMatrix"&&R.instanceMatrix&&(D=R.instanceMatrix),ae==="instanceColor"&&R.instanceColor&&(D=R.instanceColor)),D!==void 0){let Y=D.normalized,ue=D.itemSize,Le=e.get(D);if(Le===void 0)continue;let N=Le.buffer,G=Le.type,oe=Le.bytesPerElement,Ae=G===i.INT||G===i.UNSIGNED_INT||D.gpuType===ro;if(D.isInterleavedBufferAttribute){let le=D.data,Fe=le.isInterleavedBuffer===!0?le.stride:le.itemSize,He=D.offset;if(le.isInstancedInterleavedBuffer||le.isInstancedBufferAttribute){for(let ze=0;ze<J.locationSize;ze++)m(J.location+ze,le.meshPerAttribute);R.isInstancedMesh!==!0&&C._maxInstanceCount===void 0&&(C._maxInstanceCount=le.meshPerAttribute*le.count)}else for(let ze=0;ze<J.locationSize;ze++)g(J.location+ze);i.bindBuffer(i.ARRAY_BUFFER,N);for(let ze=0;ze<J.locationSize;ze++)A(J.location+ze,ue/J.locationSize,G,Y,Fe*oe,(He+ue/J.locationSize*ze)*oe,Ae)}else{if(D.isInstancedBufferAttribute){for(let le=0;le<J.locationSize;le++)m(J.location+le,D.meshPerAttribute);R.isInstancedMesh!==!0&&C._maxInstanceCount===void 0&&(C._maxInstanceCount=D.meshPerAttribute*D.count)}else for(let le=0;le<J.locationSize;le++)g(J.location+le);i.bindBuffer(i.ARRAY_BUFFER,N);for(let le=0;le<J.locationSize;le++)A(J.location+le,ue/J.locationSize,G,Y,ue*oe,ue/J.locationSize*le*oe,Ae)}}else if(q!==void 0){let Y=q[ae];if(Y!==void 0)switch(Y.length){case 2:i.vertexAttrib2fv(J.location,Y);break;case 3:i.vertexAttrib3fv(J.location,Y);break;case 4:i.vertexAttrib4fv(J.location,Y);break;default:i.vertexAttrib1fv(J.location,Y)}}}}S()}function b(){U();for(let R in n){let O=n[R];for(let W in O){let C=O[W];for(let V in C){let Q=C[V];for(let q in Q)h(Q[q].object),delete Q[q];delete C[V]}}delete n[R]}}function E(R){if(n[R.id]===void 0)return;let O=n[R.id];for(let W in O){let C=O[W];for(let V in C){let Q=C[V];for(let q in Q)h(Q[q].object),delete Q[q];delete C[V]}}delete n[R.id]}function x(R){for(let O in n){let W=n[O];for(let C in W){let V=W[C];if(V[R.id]===void 0)continue;let Q=V[R.id];for(let q in Q)h(Q[q].object),delete Q[q];delete V[R.id]}}}function w(R){for(let O in n){let W=n[O],C=R.isInstancedMesh===!0?R.id:0,V=W[C];if(V!==void 0){for(let Q in V){let q=V[Q];for(let ae in q)h(q[ae].object),delete q[ae];delete V[Q]}delete W[C],Object.keys(W).length===0&&delete n[O]}}}function U(){P(),a=!0,r!==s&&(r=s,c(r.object))}function P(){s.geometry=null,s.program=null,s.wireframe=!1}return{setup:o,reset:U,resetDefaultState:P,dispose:b,releaseStatesOfGeometry:E,releaseStatesOfObject:w,releaseStatesOfProgram:x,initAttributes:_,enableAttribute:g,disableUnusedAttributes:S}}function g0(i,e,t){let n;function s(l){n=l}function r(l,c){i.drawArrays(n,l,c),t.update(c,n,1)}function a(l,c,h){h!==0&&(i.drawArraysInstanced(n,l,c,h),t.update(c,n,h))}function o(l,c,h){if(h===0)return;e.get("WEBGL_multi_draw").multiDrawArraysWEBGL(n,l,0,c,0,h);let d=0;for(let u=0;u<h;u++)d+=c[u];t.update(d,n,1)}this.setMode=s,this.render=r,this.renderInstances=a,this.renderMultiDraw=o}function x0(i,e,t,n){let s;function r(){if(s!==void 0)return s;if(e.has("EXT_texture_filter_anisotropic")===!0){let x=e.get("EXT_texture_filter_anisotropic");s=i.getParameter(x.MAX_TEXTURE_MAX_ANISOTROPY_EXT)}else s=0;return s}function a(x){return!(x!==Ln&&n.convert(x)!==i.getParameter(i.IMPLEMENTATION_COLOR_READ_FORMAT))}function o(x){let w=x===Nn&&(e.has("EXT_color_buffer_half_float")||e.has("EXT_color_buffer_float"));return!(x!==cn&&x!==In&&!w&&n.convert(x)!==i.getParameter(i.IMPLEMENTATION_COLOR_READ_TYPE))}function l(x){if(x==="highp"){if(i.getShaderPrecisionFormat(i.VERTEX_SHADER,i.HIGH_FLOAT).precision>0&&i.getShaderPrecisionFormat(i.FRAGMENT_SHADER,i.HIGH_FLOAT).precision>0)return"highp";x="mediump"}return x==="mediump"&&i.getShaderPrecisionFormat(i.VERTEX_SHADER,i.MEDIUM_FLOAT).precision>0&&i.getShaderPrecisionFormat(i.FRAGMENT_SHADER,i.MEDIUM_FLOAT).precision>0?"mediump":"lowp"}let c=t.precision!==void 0?t.precision:"highp",h=l(c);h!==c&&(Je("WebGLRenderer:",c,"not supported, using",h,"instead."),c=h);let f=t.reversedDepthBuffer===!0&&e.has("EXT_clip_control"),d=t.logarithmicDepthBuffer===!0&&f===!1;t.reversedDepthBuffer===!0&&f===!1&&Je("WebGLRenderer: Unable to use reversed depth buffer due to missing EXT_clip_control extension. Fallback to default depth buffer."),t.logarithmicDepthBuffer===!0&&f===!0&&Je("WebGLRenderer: Logarithmic depth buffer is ignored when reversed depth buffer is enabled.");let u=i.getParameter(i.MAX_TEXTURE_IMAGE_UNITS),p=i.getParameter(i.MAX_VERTEX_TEXTURE_IMAGE_UNITS),_=i.getParameter(i.MAX_TEXTURE_SIZE),g=i.getParameter(i.MAX_CUBE_MAP_TEXTURE_SIZE),m=i.getParameter(i.MAX_VERTEX_ATTRIBS),S=i.getParameter(i.MAX_VERTEX_UNIFORM_VECTORS),A=i.getParameter(i.MAX_VARYING_VECTORS),M=i.getParameter(i.MAX_FRAGMENT_UNIFORM_VECTORS),b=i.getParameter(i.MAX_SAMPLES),E=i.getParameter(i.SAMPLES);return{isWebGL2:!0,getMaxAnisotropy:r,getMaxPrecision:l,textureFormatReadable:a,textureTypeReadable:o,precision:c,logarithmicDepthBuffer:d,reversedDepthBuffer:f,maxTextures:u,maxVertexTextures:p,maxTextureSize:_,maxCubemapSize:g,maxAttributes:m,maxVertexUniforms:S,maxVaryings:A,maxFragmentUniforms:M,maxSamples:b,samples:E}}function v0(i){let e=this,t=null,n=0,s=!1,r=!1,a=new Rn,o=new je,l={value:null,needsUpdate:!1};this.uniform=l,this.numPlanes=0,this.numIntersection=0,this.init=function(f,d){let u=f.length!==0||d||n!==0||s;return s=d,n=f.length,u},this.beginShadows=function(){r=!0,h(null)},this.endShadows=function(){r=!1},this.setGlobalState=function(f,d){t=h(f,d,0)},this.setState=function(f,d,u){let p=f.clippingPlanes,_=f.clipIntersection,g=f.clipShadows,m=i.get(f);if(!s||p===null||p.length===0||r&&!g)r?h(null):c();else{let S=r?0:n,A=S*4,M=m.clippingState||null;l.value=M,M=h(p,d,A,u);for(let b=0;b!==A;++b)M[b]=t[b];m.clippingState=M,this.numIntersection=_?this.numPlanes:0,this.numPlanes+=S}};function c(){l.value!==t&&(l.value=t,l.needsUpdate=n>0),e.numPlanes=n,e.numIntersection=0}function h(f,d,u,p){let _=f!==null?f.length:0,g=null;if(_!==0){if(g=l.value,p!==!0||g===null){let m=u+_*4,S=d.matrixWorldInverse;o.getNormalMatrix(S),(g===null||g.length<m)&&(g=new Float32Array(m));for(let A=0,M=u;A!==_;++A,M+=4)a.copy(f[A]).applyMatrix4(S,o),a.normal.toArray(g,M),g[M+3]=a.constant}l.value=g,l.needsUpdate=!0}return e.numPlanes=_,e.numIntersection=0,g}}var Tr=class extends pn{constructor(e=1,t={}){super(e,e,t),this.isWebGLCubeRenderTarget=!0;let n={width:e,height:e,depth:1},s=[n,n,n,n,n,n];this.texture=new Zs(s),this._setTextureOptions(t),this.texture.isRenderTargetTexture=!0}fromEquirectangularTexture(e,t){this.texture.type=t.type,this.texture.colorSpace=t.colorSpace,this.texture.generateMipmaps=t.generateMipmaps,this.texture.minFilter=t.minFilter,this.texture.magFilter=t.magFilter;let n={uniforms:{tEquirect:{value:null}},vertexShader:`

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
			`},s=new ds(5,5,5),r=new zn({name:"CubemapFromEquirect",uniforms:Oi(n.uniforms),vertexShader:n.vertexShader,fragmentShader:n.fragmentShader,side:an,blending:ki});r.uniforms.tEquirect.value=t;let a=new gn(s,r),o=t.minFilter;return t.minFilter===ni&&(t.minFilter=rn),new vs(1,10,this).update(e,a),t.minFilter=o,a.geometry.dispose(),a.material.dispose(),this}clear(e,t=!0,n=!0,s=!0){let r=e.getRenderTarget();for(let a=0;a<6;a++)e.setRenderTarget(this,a),e.clear(t,n,s);e.setRenderTarget(r)}},Ru=256,_0=3,y0=20,Qu=256,ju=16,b0=3,M0=new F,S0=new tt,Xo=class i{constructor(e){this._renderer=e,this._cubeSize=0,this._sourceTarget=null,this._cubeCamera=new vs(1,10,null),this._boxMesh=new gn(new ds(5,5,5),null),this._cubemapMaterial=null,this._equirectMaterial=null,this._blurMaterial=null,this._ggxMaterial=null,this._integrationMaterial=null}fromScene(e,t=0,n=.1,s=100,r={}){let{size:a=256,position:o=M0}=r,l=this._renderer;this._setSize(a);let c=this._allocateTarget(),h=this._getSourceTarget(!0);t>0&&(h.texture.mipmapsAutoUpdate=!1);let f=l.autoClear,d=l.autoClearColor,u=l.autoClearDepth,p=l.autoClearStencil,_=e.background;l.autoClear=!0,l.autoClearColor=!0,l.autoClearDepth=!0,l.autoClearStencil=!0,_===null&&(e.background=l.getClearColor(S0));let g=new vs(n,s,h);return g.position.copy(o),g.update(l,e),l.autoClear=f,l.autoClearColor=d,l.autoClearDepth=u,l.autoClearStencil=p,e.background=_,t>0&&(h.texture.mipmapsAutoUpdate=!0,this._blur(c,t)),this._applyPMREM(c),c}fromEquirectangular(e,t=null){return this._fromTexture(e,t)}fromCubemap(e,t=null){return this._fromTexture(e,t)}compileCubemapShader(){this._cubemapMaterial===null&&(this._cubemapMaterial=Nu(),this._compileMaterial(this._cubemapMaterial))}compileEquirectangularShader(){this._equirectMaterial===null&&(this._equirectMaterial=Iu(),this._compileMaterial(this._equirectMaterial))}dispose(){this._sourceTarget!==null&&this._sourceTarget.dispose(),this._cubemapMaterial!==null&&this._cubemapMaterial.dispose(),this._equirectMaterial!==null&&this._equirectMaterial.dispose(),this._blurMaterial!==null&&this._blurMaterial.dispose(),this._ggxMaterial!==null&&this._ggxMaterial.dispose(),this._integrationMaterial!==null&&this._integrationMaterial.dispose(),this._boxMesh.geometry.dispose()}static lodToRoughness(e,t){return t>0?1-Math.sqrt(1-e/t):0}_setSize(e){this._cubeSize=Math.max(Ru,yu(e))}_fromTexture(e,t){e.mapping===Ui||e.mapping===bs?this._setSize(e.image.length===0?Ru:e.image[0].width||e.image[0].image.width):this._setSize(e.image.width/4);let n=t||this._allocateTarget();return this._textureToCubemap(e),this._applyPMREM(n),n}_allocateTarget(){let e=this._cubeSize,t=Pu(e,!1,!1),n=Math.log2(e)-_0;for(let s=0;s<=n;s++)t.texture.mipmaps.push({width:e>>s,height:e>>s});return t.texture.name="PMREM",t.texture.isPMREMTexture=!0,t}_getSourceTarget(e=!1){let t=this._cubeSize,n=this._sourceTarget;return(n===null||n.width!==t||e&&n.depthBuffer===!1)&&(n!==null&&n.dispose(),this._sourceTarget=Pu(t,!0,e)),this._sourceTarget}_compileMaterial(e){this._boxMesh.material=e,this._renderer.compile(this._boxMesh,this._cubeCamera.children[0])}_renderCube(e,t,n){let s=this._boxMesh,r=this._cubeCamera;s.material=n,r.renderTarget=e,r.activeMipmapLevel=t;let a=e.width>>t;e.viewport.set(0,0,a,a),r.update(this._renderer,s),e.viewport.set(0,0,e.width,e.height)}_textureToCubemap(e){let t;e.mapping===Ui||e.mapping===bs?(this._cubemapMaterial===null&&(this._cubemapMaterial=Nu()),t=this._cubemapMaterial,t.uniforms.flipEnvMap.value=e.isRenderTargetTexture===!1?-1:1):(this._equirectMaterial===null&&(this._equirectMaterial=Iu()),t=this._equirectMaterial),t.uniforms.envMap.value=e,this._renderCube(this._getSourceTarget(),0,t)}_applyPMREM(e){this._ggxMaterial===null&&(this._ggxMaterial=w0(),this._integrationMaterial=E0());let t=this._cubeSize,n=e.texture.mipmaps.length-1,s=this._ggxMaterial.uniforms;s.envMap.value=this._sourceTarget.texture;let r=this._integrationMaterial.uniforms;r.envMap.value=this._sourceTarget.texture,r.sourceLod.value=Math.log2(t/ju);for(let a=0;a<=n;a++){let o=i.lodToRoughness(a,n);if(a>n-b0)r.roughness.value=o,this._renderCube(e,a,this._integrationMaterial);else{let l=o>0?Math.log2(t)+.5*Math.log2(6/(Qu*Math.pow(o,4)))+.5:0;s.roughness.value=o,s.lodBias.value=l,this._renderCube(e,a,this._ggxMaterial)}}}_blur(e,t){this._blurMaterial===null&&(this._blurMaterial=A0());let n=this._blurMaterial,s=n.uniforms,r=this._sourceTarget;s.sigma.value=Math.min(t,Math.PI)/Math.SQRT2,s.envMap.value=r.texture,this._renderCube(e,0,n),s.envMap.value=e.texture,this._renderCube(r,0,n)}};function Pu(i,e,t){return new Tr(i,{minFilter:ni,generateMipmaps:e,type:Nn,colorSpace:Bs,depthBuffer:t})}function Cr(i,e,t){return new zn({name:i,uniforms:e,vertexShader:lt.cube_vert,fragmentShader:t,side:an,blending:ki,depthTest:!1,depthWrite:!1})}function w0(){return Cr("PMREMGGXConvolution",{envMap:{value:null},roughness:{value:0},lodBias:{value:0}},`

		#define GGX_SAMPLES ${Qu}u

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
	`)}function E0(){return Cr("PMREMGGXIntegration",{envMap:{value:null},roughness:{value:0},sourceLod:{value:0},sourceSize:{value:ju}},`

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
	`)}function A0(){return Cr("PMREMSphericalGaussianBlur",{envMap:{value:null},sigma:{value:0}},`

		#define SAMPLES ${y0}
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
	`)}function Iu(){return Cr("PMREMEquirectangularToCubemap",{envMap:{value:null}},`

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
	`)}function Nu(){return Cr("PMREMCubemapToCubemap",{envMap:{value:null},flipEnvMap:{value:-1}},`

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float flipEnvMap;

		void main() {

			gl_FragColor = vec4( textureCube( envMap, vec3( flipEnvMap * vWorldDirection.x, vWorldDirection.yz ) ).rgb, 1.0 );

		}
	`)}function T0(i){let e=new WeakMap,t=new WeakMap,n=null;function s(d,u=!1){return d==null?null:u?a(d):r(d)}function r(d){if(d&&d.isTexture){let u=d.mapping;if(u===no||u===io)if(e.has(d)){let p=e.get(d).texture;return o(p,d.mapping)}else{let p=d.image;if(p&&p.height>0){let _=new Tr(p.height);return _.fromEquirectangularTexture(i,d),e.set(d,_),d.addEventListener("dispose",c),o(_.texture,d.mapping)}else return null}}return d}function a(d){if(d&&d.isTexture&&d.isPMREMTexture!==!0){let u=d.mapping,p=u===no||u===io,_=u===Ui||u===bs;if(p||_){let g=t.get(d),m=g!==void 0?g.texture.pmremVersion:0;if(d.isRenderTargetTexture&&d.pmremVersion!==m)return n===null&&(n=new Xo(i)),g=p?n.fromEquirectangular(d,g):n.fromCubemap(d,g),g.texture.pmremVersion=d.pmremVersion,t.set(d,g),g.texture;if(g!==void 0)return g.texture;{let S=d.image;return p&&S&&S.height>0||_&&S&&l(S)?(n===null&&(n=new Xo(i)),g=p?n.fromEquirectangular(d):n.fromCubemap(d),g.texture.pmremVersion=d.pmremVersion,t.set(d,g),d.addEventListener("dispose",h),g.texture):null}}}return d}function o(d,u){return u===no?d.mapping=Ui:u===io&&(d.mapping=bs),d}function l(d){let u=0,p=6;for(let _=0;_<p;_++)d[_]!==void 0&&u++;return u===p}function c(d){let u=d.target;u.removeEventListener("dispose",c);let p=e.get(u);p!==void 0&&(e.delete(u),p.dispose())}function h(d){let u=d.target;u.removeEventListener("dispose",h);let p=t.get(u);p!==void 0&&(t.delete(u),p.dispose())}function f(){e=new WeakMap,t=new WeakMap,n!==null&&(n.dispose(),n=null)}return{get:s,dispose:f}}function C0(i){let e={};function t(n){if(e[n]!==void 0)return e[n];let s=i.getExtension(n);return e[n]=s,s}return{has:function(n){return t(n)!==null},init:function(){t("EXT_color_buffer_float"),t("WEBGL_clip_cull_distance"),t("OES_texture_float_linear"),t("EXT_color_buffer_half_float"),t("WEBGL_multisampled_render_to_texture"),t("WEBGL_render_shared_exponent")},get:function(n){let s=t(n);return s===null&&Ds("WebGLRenderer: "+n+" extension not supported."),s}}}function R0(i,e,t,n){let s={},r=new WeakMap,a=new FinalizationRegistry(p=>delete s[p]);function o(p){l(p.target)}function l(p){p.index!==null&&e.remove(p.index);for(let g in p.attributes)e.remove(p.attributes[g]);p.removeEventListener("dispose",o),delete s[p.id],a.unregister(p);let _=r.get(p);_&&(e.remove(_),r.delete(p)),n.releaseStatesOfGeometry(p),p.isInstancedBufferGeometry===!0&&delete p._maxInstanceCount,t.memory.geometries--}function c(p,_){return s[_.id]!==void 0||(_.addEventListener("dispose",o),s[_.id]=new WeakRef(_),a.register(_,_.id,_),t.memory.geometries++),_}function h(p){let _=p.attributes;for(let g in _)e.update(_[g],i.ARRAY_BUFFER)}function f(p){let _=p.index,g=p.attributes.position,m=0;if(g===void 0)return;let S=_!==null?_.array.length:g.array.length/3-1,A=g.count>=65535?qs:Xs,M=new A(Math.ceil(S/3)*6,1),b=M.array;if(_!==null){let x=_.array;m=_.version;for(let w=0,U=0;w<S;w+=3){let P=x[w+0],R=x[w+1],O=x[w+2];b[U++]=P,b[U++]=R,b[U++]=R,b[U++]=O,b[U++]=O,b[U++]=P}}else{m=g.version;for(let x=0,w=0;x<S;x+=3){let U=x+0,P=x+1,R=x+2;b[w++]=U,b[w++]=P,b[w++]=P,b[w++]=R,b[w++]=R,b[w++]=U}}M.version=m;let E=r.get(p);E&&e.remove(E),r.set(p,M)}function d(p){let _=r.get(p);if(_){let g=p.index;g!==null&&_.version<g.version&&f(p)}else f(p);return r.get(p)}function u(){for(let p in s){let _=s[p].deref();_!==void 0&&l(_)}}return{get:c,update:h,getWireframeAttribute:d,dispose:u}}function P0(i,e,t){let n;function s(f){n=f}let r,a;function o(f){r=f.type,a=f.bytesPerElement}function l(f,d){i.drawElements(n,d,r,f*a),t.update(d,n,1)}function c(f,d,u){u!==0&&(i.drawElementsInstanced(n,d,r,f*a,u),t.update(d,n,u))}function h(f,d,u){if(u===0)return;e.get("WEBGL_multi_draw").multiDrawElementsWEBGL(n,d,0,r,f,0,u);let _=0;for(let g=0;g<u;g++)_+=d[g];t.update(_,n,1)}this.setMode=s,this.setIndex=o,this.render=l,this.renderInstances=c,this.renderMultiDraw=h}function I0(i){let e={geometries:0,textures:0},t={frame:0,calls:0,triangles:0,points:0,lines:0};function n(r,a,o){switch(t.calls++,a){case i.TRIANGLES:t.triangles+=o*(r/3);break;case i.LINES:t.lines+=o*(r/2);break;case i.LINE_STRIP:t.lines+=o*(r-1);break;case i.LINE_LOOP:t.lines+=o*r;break;case i.POINTS:t.points+=o*r;break;default:Ke("WebGLInfo: Unknown draw mode:",a);break}}function s(){t.calls=0,t.triangles=0,t.points=0,t.lines=0}return{memory:e,render:t,programs:null,autoReset:!0,reset:s,update:n}}function N0(i,e,t){let n=new WeakMap,s=new Pt;function r(a,o,l){let c=a.morphTargetInfluences,h=o.morphAttributes.position||o.morphAttributes.normal||o.morphAttributes.color,f=h!==void 0?h.length:0,d=n.get(o);if(d===void 0||d.count!==f){let U=function(){x.dispose(),n.delete(o),o.removeEventListener("dispose",U)};d!==void 0&&d.texture.dispose();let u=o.morphAttributes.position!==void 0,p=o.morphAttributes.normal!==void 0,_=o.morphAttributes.color!==void 0,g=o.morphAttributes.position||[],m=o.morphAttributes.normal||[],S=o.morphAttributes.color||[],A=0;u===!0&&(A=1),p===!0&&(A=2),_===!0&&(A=3);let M=o.attributes.position.count*A,b=1;M>e.maxTextureSize&&(b=Math.ceil(M/e.maxTextureSize),M=e.maxTextureSize);let E=new Float32Array(M*b*4*f),x=new Gs(E,M,b,f);x.type=In,x.needsUpdate=!0;let w=A*4;for(let P=0;P<f;P++){let R=g[P],O=m[P],W=S[P],C=M*b*4*P;for(let V=0;V<R.count;V++){let Q=V*w;u===!0&&(s.fromBufferAttribute(R,V),E[C+Q+0]=s.x,E[C+Q+1]=s.y,E[C+Q+2]=s.z,E[C+Q+3]=0),p===!0&&(s.fromBufferAttribute(O,V),E[C+Q+4]=s.x,E[C+Q+5]=s.y,E[C+Q+6]=s.z,E[C+Q+7]=0),_===!0&&(s.fromBufferAttribute(W,V),E[C+Q+8]=s.x,E[C+Q+9]=s.y,E[C+Q+10]=s.z,E[C+Q+11]=W.itemSize===4?s.w:1)}}d={count:f,texture:x,size:new Ce(M,b)},n.set(o,d),o.addEventListener("dispose",U)}if(a.isInstancedMesh===!0&&a.morphTexture!==null)l.getUniforms().setValue(i,"morphTexture",a.morphTexture,t);else{let u=0;for(let _=0;_<c.length;_++)u+=c[_];let p=o.morphTargetsRelative?1:1-u;l.getUniforms().setValue(i,"morphTargetBaseInfluence",p),l.getUniforms().setValue(i,"morphTargetInfluences",c)}l.getUniforms().setValue(i,"morphTargetsTexture",d.texture,t),l.getUniforms().setValue(i,"morphTargetsTextureSize",d.size)}return{update:r}}function L0(i,e,t,n,s){let r=new WeakMap;function a(c){let h=s.render.frame,f=c.geometry,d=e.get(c,f);if(r.get(d)!==h&&(e.update(d),r.set(d,h)),c.isInstancedMesh&&(c.hasEventListener("dispose",l)===!1&&c.addEventListener("dispose",l),r.get(c)!==h&&(t.update(c.instanceMatrix,i.ARRAY_BUFFER),c.instanceColor!==null&&t.update(c.instanceColor,i.ARRAY_BUFFER),r.set(c,h))),c.isSkinnedMesh){let u=c.skeleton;r.get(u)!==h&&(u.update(),r.set(u,h))}return d}function o(){r=new WeakMap}function l(c){let h=c.target;h.removeEventListener("dispose",l),n.releaseStatesOfObject(h),t.remove(h.instanceMatrix),h.instanceColor!==null&&t.remove(h.instanceColor)}return{update:a,dispose:o}}var k0={[Ql]:"LINEAR_TONE_MAPPING",[jl]:"REINHARD_TONE_MAPPING",[ec]:"CINEON_TONE_MAPPING",[xr]:"ACES_FILMIC_TONE_MAPPING",[nc]:"AGX_TONE_MAPPING",[ic]:"NEUTRAL_TONE_MAPPING",[tc]:"CUSTOM_TONE_MAPPING"};function D0(i,e,t,n,s,r){let a=new pn(e,t,{type:i,depthBuffer:s,stencilBuffer:r,samples:n?4:0,storeMultisampledDepthBuffer:!1,storeMultisampledStencilBuffer:!1,resolveDepthBuffer:!1,resolveStencilBuffer:!1}),o=null,l=null,c=null,h=new mn;h.setAttribute("position",new Dt([-1,3,0,-1,-1,0,3,-1,0],3)),h.setAttribute("uv",new Dt([0,2,0,0,2,0],2));let f=new Va({uniforms:{tDiffuse:{value:null}},vertexShader:`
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
			}`,depthTest:!1,depthWrite:!1}),d=new gn(h,f),u=new pr(-1,1,1,-1,0,1),p=null,_=null,g=!1,m,S=null,A=[],M=!1;this.setSize=function(b,E){a.setSize(b,E),o!==null&&o.setSize(b,E),l!==null&&l.setSize(b,E);for(let x=0;x<A.length;x++){let w=A[x];w.setSize&&w.setSize(b,E)}},this.setEffects=function(b){A=b,M=A.length>0&&A[0].isRenderPass===!0;let E=a.width,x=a.height;A.length>0&&o===null&&(o=new pn(E,x,{type:Nn,depthBuffer:!1,stencilBuffer:!1}),l=new pn(E,x,{type:Nn,depthBuffer:!1,stencilBuffer:!1}));let w=s===!0&&A.some(U=>U.needsDepthTexture===!0);w!==(a.depthTexture!==null)&&(w===!0&&c===null&&(c=new ti(E,x),r===!0&&(c.format=ii,c.type=Fi)),a.dispose(),a.depthTexture=w?c:null,a.resolveDepthBuffer=w,a.storeMultisampledDepthBuffer=w);for(let U=0;U<A.length;U++){let P=A[U];P.setSize&&P.setSize(E,x),w&&P.needsDepthTexture===!0&&P.setDepthTexture&&P.setDepthTexture(c)}},this.begin=function(b,E){if(g||b.toneMapping===Vn&&A.length===0)return!1;if(S=E,E!==null){let x=E.width,w=E.height;(a.width!==x||a.height!==w)&&this.setSize(x,w)}return M===!1&&b.setRenderTarget(a),m=b.toneMapping,b.toneMapping=Vn,!0},this.hasRenderPass=function(){return M},this.end=function(b,E){b.toneMapping=m,g=!0;let x=a,w=o;for(let U=0;U<A.length;U++){let P=A[U];P.enabled!==!1&&(P.render(b,w,x,E),P.needsSwap!==!1&&(x=w,w=w===o?l:o))}if(p!==b.outputColorSpace||_!==b.toneMapping){p=b.outputColorSpace,_=b.toneMapping,f.defines={},gt.getTransfer(p)===Mt&&(f.defines.SRGB_TRANSFER="");let U=k0[_];U&&(f.defines[U]=""),f.needsUpdate=!0}f.uniforms.tDiffuse.value=x.texture,b.setRenderTarget(S),b.render(d,u),S=null,g=!1},this.isCompositing=function(){return g},this.dispose=function(){a.dispose(),o!==null&&o.dispose(),l!==null&&l.dispose(),h.dispose(),f.dispose()}}var ed=new ln,td=new ti(1,1),nd=new Js(1),id=new Gs,sd=new Ca,rd=new Zs,Lu=[],ku=[],Du=new Float32Array(16),Uu=new Float32Array(9),Fu=new Float32Array(4);function Es(i,e,t){let n=i[0];if(n<=0||n>0)return i;let s=e*t,r=Lu[s];if(r===void 0&&(r=new Float32Array(s),Lu[s]=r),e!==0){n.toArray(r,0);for(let a=1,o=0;a!==e;++a)o+=t,i[a].toArray(r,o)}return r}function Vt(i,e){if(i.length!==e.length)return!1;for(let t=0,n=i.length;t<n;t++)if(i[t]!==e[t])return!1;return!0}function Gt(i,e){for(let t=0,n=e.length;t<n;t++)i[t]=e[t]}function Yo(i,e){let t=ku[e];t===void 0&&(t=new Int32Array(e),ku[e]=t);for(let n=0;n!==e;++n)t[n]=i.allocateTextureUnit();return t}function U0(i,e){let t=this.cache;t[0]!==e&&(i.uniform1f(this.addr,e),t[0]=e)}function F0(i,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y)&&(i.uniform2f(this.addr,e.x,e.y),t[0]=e.x,t[1]=e.y);else{if(Vt(t,e))return;i.uniform2fv(this.addr,e),Gt(t,e)}}function O0(i,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z)&&(i.uniform3f(this.addr,e.x,e.y,e.z),t[0]=e.x,t[1]=e.y,t[2]=e.z);else if(e.r!==void 0)(t[0]!==e.r||t[1]!==e.g||t[2]!==e.b)&&(i.uniform3f(this.addr,e.r,e.g,e.b),t[0]=e.r,t[1]=e.g,t[2]=e.b);else{if(Vt(t,e))return;i.uniform3fv(this.addr,e),Gt(t,e)}}function B0(i,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z||t[3]!==e.w)&&(i.uniform4f(this.addr,e.x,e.y,e.z,e.w),t[0]=e.x,t[1]=e.y,t[2]=e.z,t[3]=e.w);else{if(Vt(t,e))return;i.uniform4fv(this.addr,e),Gt(t,e)}}function z0(i,e){let t=this.cache,n=e.elements;if(n===void 0){if(Vt(t,e))return;i.uniformMatrix2fv(this.addr,!1,e),Gt(t,e)}else{if(Vt(t,n))return;Fu.set(n),i.uniformMatrix2fv(this.addr,!1,Fu),Gt(t,n)}}function V0(i,e){let t=this.cache,n=e.elements;if(n===void 0){if(Vt(t,e))return;i.uniformMatrix3fv(this.addr,!1,e),Gt(t,e)}else{if(Vt(t,n))return;Uu.set(n),i.uniformMatrix3fv(this.addr,!1,Uu),Gt(t,n)}}function G0(i,e){let t=this.cache,n=e.elements;if(n===void 0){if(Vt(t,e))return;i.uniformMatrix4fv(this.addr,!1,e),Gt(t,e)}else{if(Vt(t,n))return;Du.set(n),i.uniformMatrix4fv(this.addr,!1,Du),Gt(t,n)}}function H0(i,e){let t=this.cache;t[0]!==e&&(i.uniform1i(this.addr,e),t[0]=e)}function W0(i,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y)&&(i.uniform2i(this.addr,e.x,e.y),t[0]=e.x,t[1]=e.y);else{if(Vt(t,e))return;i.uniform2iv(this.addr,e),Gt(t,e)}}function X0(i,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z)&&(i.uniform3i(this.addr,e.x,e.y,e.z),t[0]=e.x,t[1]=e.y,t[2]=e.z);else{if(Vt(t,e))return;i.uniform3iv(this.addr,e),Gt(t,e)}}function q0(i,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z||t[3]!==e.w)&&(i.uniform4i(this.addr,e.x,e.y,e.z,e.w),t[0]=e.x,t[1]=e.y,t[2]=e.z,t[3]=e.w);else{if(Vt(t,e))return;i.uniform4iv(this.addr,e),Gt(t,e)}}function Y0(i,e){let t=this.cache;t[0]!==e&&(i.uniform1ui(this.addr,e),t[0]=e)}function Z0(i,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y)&&(i.uniform2ui(this.addr,e.x,e.y),t[0]=e.x,t[1]=e.y);else{if(Vt(t,e))return;i.uniform2uiv(this.addr,e),Gt(t,e)}}function J0(i,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z)&&(i.uniform3ui(this.addr,e.x,e.y,e.z),t[0]=e.x,t[1]=e.y,t[2]=e.z);else{if(Vt(t,e))return;i.uniform3uiv(this.addr,e),Gt(t,e)}}function $0(i,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z||t[3]!==e.w)&&(i.uniform4ui(this.addr,e.x,e.y,e.z,e.w),t[0]=e.x,t[1]=e.y,t[2]=e.z,t[3]=e.w);else{if(Vt(t,e))return;i.uniform4uiv(this.addr,e),Gt(t,e)}}function Zo(i){return i.version===0&&(i.compareFunction=pc,i.needsUpdate=!0),i}function K0(i,e,t){let n=this.cache,s=t.allocateTextureUnit();n[0]!==s&&(i.uniform1i(this.addr,s),n[0]=s);let r;this.type===i.SAMPLER_2D_SHADOW?r=Zo(td):r=ed,t.setTexture2D(e||r,s)}function Q0(i,e,t){let n=this.cache,s=t.allocateTextureUnit();n[0]!==s&&(i.uniform1i(this.addr,s),n[0]=s),t.setTexture3D(e||sd,s)}function j0(i,e,t){let n=this.cache,s=t.allocateTextureUnit();n[0]!==s&&(i.uniform1i(this.addr,s),n[0]=s);let r;this.type===i.SAMPLER_CUBE_SHADOW?r=Zo(nd):r=rd,t.setTextureCube(e||r,s)}function ex(i,e,t){let n=this.cache,s=t.allocateTextureUnit();n[0]!==s&&(i.uniform1i(this.addr,s),n[0]=s),t.setTexture2DArray(e||id,s)}function tx(i){switch(i){case 5126:return U0;case 35664:return F0;case 35665:return O0;case 35666:return B0;case 35674:return z0;case 35675:return V0;case 35676:return G0;case 5124:case 35670:return H0;case 35667:case 35671:return W0;case 35668:case 35672:return X0;case 35669:case 35673:return q0;case 5125:return Y0;case 36294:return Z0;case 36295:return J0;case 36296:return $0;case 35678:case 36198:case 36298:case 36306:case 35682:return K0;case 35679:case 36299:case 36307:return Q0;case 35680:case 36300:case 36308:case 36293:return j0;case 36289:case 36303:case 36311:case 36292:return ex}}function nx(i,e){i.uniform1fv(this.addr,e)}function ix(i,e){let t=Es(e,this.size,2);i.uniform2fv(this.addr,t)}function sx(i,e){let t=Es(e,this.size,3);i.uniform3fv(this.addr,t)}function rx(i,e){let t=Es(e,this.size,4);i.uniform4fv(this.addr,t)}function ax(i,e){let t=Es(e,this.size,4);i.uniformMatrix2fv(this.addr,!1,t)}function ox(i,e){let t=Es(e,this.size,9);i.uniformMatrix3fv(this.addr,!1,t)}function lx(i,e){let t=Es(e,this.size,16);i.uniformMatrix4fv(this.addr,!1,t)}function cx(i,e){i.uniform1iv(this.addr,e)}function hx(i,e){i.uniform2iv(this.addr,e)}function ux(i,e){i.uniform3iv(this.addr,e)}function dx(i,e){i.uniform4iv(this.addr,e)}function fx(i,e){i.uniform1uiv(this.addr,e)}function px(i,e){i.uniform2uiv(this.addr,e)}function mx(i,e){i.uniform3uiv(this.addr,e)}function gx(i,e){i.uniform4uiv(this.addr,e)}function xx(i,e,t){let n=this.cache,s=e.length,r=Yo(t,s);Vt(n,r)||(i.uniform1iv(this.addr,r),Gt(n,r));let a;this.type===i.SAMPLER_2D_SHADOW?a=Zo(td):a=ed;for(let o=0;o!==s;++o)t.setTexture2D(e[o]||a,r[o])}function vx(i,e,t){let n=this.cache,s=e.length,r=Yo(t,s);Vt(n,r)||(i.uniform1iv(this.addr,r),Gt(n,r));for(let a=0;a!==s;++a)t.setTexture3D(e[a]||sd,r[a])}function _x(i,e,t){let n=this.cache,s=e.length,r=Yo(t,s);Vt(n,r)||(i.uniform1iv(this.addr,r),Gt(n,r));let a;this.type===i.SAMPLER_CUBE_SHADOW?a=Zo(nd):a=rd;for(let o=0;o!==s;++o)t.setTextureCube(e[o]||a,r[o])}function yx(i,e,t){let n=this.cache,s=e.length,r=Yo(t,s);Vt(n,r)||(i.uniform1iv(this.addr,r),Gt(n,r));for(let a=0;a!==s;++a)t.setTexture2DArray(e[a]||id,r[a])}function bx(i){switch(i){case 5126:return nx;case 35664:return ix;case 35665:return sx;case 35666:return rx;case 35674:return ax;case 35675:return ox;case 35676:return lx;case 5124:case 35670:return cx;case 35667:case 35671:return hx;case 35668:case 35672:return ux;case 35669:case 35673:return dx;case 5125:return fx;case 36294:return px;case 36295:return mx;case 36296:return gx;case 35678:case 36198:case 36298:case 36306:case 35682:return xx;case 35679:case 36299:case 36307:return vx;case 35680:case 36300:case 36308:case 36293:return _x;case 36289:case 36303:case 36311:case 36292:return yx}}var Ec=class{constructor(e,t,n){this.id=e,this.addr=n,this.cache=[],this.type=t.type,this.setValue=tx(t.type)}},Ac=class{constructor(e,t,n){this.id=e,this.addr=n,this.cache=[],this.type=t.type,this.size=t.size,this.setValue=bx(t.type)}},Tc=class{constructor(e){this.id=e,this.seq=[],this.map={}}setValue(e,t,n){let s=this.seq;for(let r=0,a=s.length;r!==a;++r){let o=s[r];o.setValue(e,t[o.id],n)}}},Sc=/(\w+)(\])?(\[|\.)?/g;function Ou(i,e){i.seq.push(e),i.map[e.id]=e}function Mx(i,e,t){let n=i.name,s=n.length;for(Sc.lastIndex=0;;){let r=Sc.exec(n),a=Sc.lastIndex,o=r[1],l=r[2]==="]",c=r[3];if(l&&(o=o|0),c===void 0||c==="["&&a+2===s){Ou(t,c===void 0?new Ec(o,i,e):new Ac(o,i,e));break}else{let f=t.map[o];f===void 0&&(f=new Tc(o),Ou(t,f)),t=f}}}var ws=class{constructor(e,t){this.seq=[],this.map={};let n=e.getProgramParameter(t,e.ACTIVE_UNIFORMS);for(let a=0;a<n;++a){let o=e.getActiveUniform(t,a),l=e.getUniformLocation(t,o.name);Mx(o,l,this)}let s=[],r=[];for(let a of this.seq)a.type===e.SAMPLER_2D_SHADOW||a.type===e.SAMPLER_CUBE_SHADOW||a.type===e.SAMPLER_2D_ARRAY_SHADOW?s.push(a):r.push(a);s.length>0&&(this.seq=s.concat(r))}setValue(e,t,n,s){let r=this.map[t];r!==void 0&&r.setValue(e,n,s)}setOptional(e,t,n){let s=t[n];s!==void 0&&this.setValue(e,n,s)}static upload(e,t,n,s){for(let r=0,a=t.length;r!==a;++r){let o=t[r],l=n[o.id];l.needsUpdate!==!1&&o.setValue(e,l.value,s)}}static seqWithValue(e,t){let n=[];for(let s=0,r=e.length;s!==r;++s){let a=e[s];a.id in t&&n.push(a)}return n}};function Bu(i,e,t){let n=i.createShader(e);return i.shaderSource(n,t),i.compileShader(n),n}var Sx=37297,wx=0;function Ex(i,e){let t=i.split(`
`),n=[],s=Math.max(e-6,0),r=Math.min(e+6,t.length);for(let a=s;a<r;a++){let o=a+1;n.push(`${o===e?">":" "} ${o}: ${t[a]}`)}return n.join(`
`)}var zu=new je;function Ax(i){gt._getMatrix(zu,gt.workingColorSpace,i);let e=`mat3( ${zu.elements.map(t=>t.toFixed(4))} )`;switch(gt.getTransfer(i)){case zs:return[e,"LinearTransferOETF"];case Mt:return[e,"sRGBTransferOETF"];default:return Je("WebGLProgram: Unsupported color space: ",i),[e,"LinearTransferOETF"]}}function Vu(i,e,t){let n=i.getShaderParameter(e,i.COMPILE_STATUS),r=(i.getShaderInfoLog(e)||"").trim();if(n&&r==="")return"";let a=/ERROR: 0:(\d+)/.exec(r);if(a){let o=parseInt(a[1]);return t.toUpperCase()+`

`+r+`

`+Ex(i.getShaderSource(e),o)}else return r}function Tx(i,e){let t=Ax(e);return[`vec4 ${i}( vec4 value ) {`,`	return ${t[1]}( vec4( ${t[0]} * value.rgb, value.a ) );`,"}"].join(`
`)}var Cx={[Ql]:"Linear",[jl]:"Reinhard",[ec]:"Cineon",[xr]:"ACESFilmic",[nc]:"AgX",[ic]:"Neutral",[tc]:"Custom"};function Rx(i,e){let t=Cx[e];return t===void 0?(Je("WebGLProgram: Unsupported toneMapping:",e),"vec3 "+i+"( vec3 color ) { return LinearToneMapping( color ); }"):"vec3 "+i+"( vec3 color ) { return "+t+"ToneMapping( color ); }"}var Wo=new F;function Px(){gt.getLuminanceCoefficients(Wo);let i=Wo.x.toFixed(4),e=Wo.y.toFixed(4),t=Wo.z.toFixed(4);return["float luminance( const in vec3 rgb ) {",`	const vec3 weights = vec3( ${i}, ${e}, ${t} );`,"	return dot( weights, rgb );","}"].join(`
`)}function Ix(i){return[i.extensionClipCullDistance?"#extension GL_ANGLE_clip_cull_distance : require":"",i.extensionMultiDraw?"#extension GL_ANGLE_multi_draw : require":""].filter(Ar).join(`
`)}function Nx(i){let e=[];for(let t in i){let n=i[t];n!==!1&&e.push("#define "+t+" "+n)}return e.join(`
`)}function Lx(i,e){let t={},n=i.getProgramParameter(e,i.ACTIVE_ATTRIBUTES);for(let s=0;s<n;s++){let r=i.getActiveAttrib(e,s),a=r.name,o=1;r.type===i.FLOAT_MAT2&&(o=2),r.type===i.FLOAT_MAT3&&(o=3),r.type===i.FLOAT_MAT4&&(o=4),t[a]={type:r.type,location:i.getAttribLocation(e,a),locationSize:o}}return t}function Ar(i){return i!==""}function Gu(i,e){let t=e.numSpotLightShadows+e.numSpotLightMaps-e.numSpotLightShadowsWithMaps;return i.replace(/NUM_SUN_LIGHTS/g,e.numSunLights).replace(/NUM_DIR_LIGHTS/g,e.numDirLights).replace(/NUM_SPOT_LIGHTS/g,e.numSpotLights).replace(/NUM_SPOT_LIGHT_MAPS/g,e.numSpotLightMaps).replace(/NUM_SPOT_LIGHT_COORDS/g,t).replace(/NUM_RECT_AREA_LIGHTS/g,e.numRectAreaLights).replace(/NUM_POINT_LIGHTS/g,e.numPointLights).replace(/NUM_HEMI_LIGHTS/g,e.numHemiLights).replace(/NUM_SUN_LIGHT_SHADOWS/g,e.numSunLightShadows).replace(/NUM_DIR_LIGHT_SHADOWS/g,e.numDirLightShadows).replace(/NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS/g,e.numSpotLightShadowsWithMaps).replace(/NUM_SPOT_LIGHT_SHADOWS/g,e.numSpotLightShadows).replace(/NUM_POINT_LIGHT_SHADOWS/g,e.numPointLightShadows).replace(/NUM_LIGHT_PROBE_GRIDS/g,e.numLightProbeGrids)}function Hu(i,e){return i.replace(/NUM_CLIPPING_PLANES/g,e.numClippingPlanes).replace(/UNION_CLIPPING_PLANES/g,e.numClippingPlanes-e.numClipIntersection)}var kx=/^[ \t]*#include +<([\w\d./]+)>/gm;function Cc(i){return i.replace(kx,Dx)}function Dx(i,e){let t=lt[e];if(t===void 0)throw new Error("THREE.WebGLProgram: Can not resolve #include <"+e+">");return Cc(t)}var Ux=/#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g;function Wu(i){return i.replace(Ux,Fx)}function Fx(i,e,t,n){let s="";for(let r=parseInt(e);r<parseInt(t);r++)s+=n.replace(/\[\s*i\s*\]/g,"[ "+r+" ]").replace(/UNROLLED_LOOP_INDEX/g,r);return s}function Xu(i){let e=`precision ${i.precision} float;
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
#define LOW_PRECISION`),e}var Ox={[Li]:"SHADOWMAP_TYPE_PCF",[_s]:"SHADOWMAP_TYPE_VSM"};function Bx(i){return Ox[i.shadowMapType]||"SHADOWMAP_TYPE_BASIC"}var zx={[bs]:"ENVMAP_MODE_REFRACTION"};function Vx(i){return i.envMap===!1?"ENVMAP_MODE_REFLECTION":zx[i.envMapMode]||"ENVMAP_MODE_REFLECTION"}var Gx={[Kl]:"ENVMAP_BLENDING_MULTIPLY",[su]:"ENVMAP_BLENDING_MIX",[ru]:"ENVMAP_BLENDING_ADD"};function Hx(i){return i.envMap===!1?"ENVMAP_BLENDING_NONE":Gx[i.combine]||"ENVMAP_BLENDING_NONE"}function Wx(i,e,t,n){let s=i.getContext(),r=t.defines,a=t.vertexShader,o=t.fragmentShader,l=Bx(t),c=t.envMapPMREM===!0?"ENVMAP_TYPE_PMREM":"ENVMAP_TYPE_CUBE",h=Vx(t),f=Hx(t),d=Ix(t),u=Nx(r),p=s.createProgram(),_,g,m=t.glslVersion?"#version "+t.glslVersion+`
`:"";t.isRawShaderMaterial?(_=["#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,u].filter(Ar).join(`
`),_.length>0&&(_+=`
`),g=["#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,u].filter(Ar).join(`
`),g.length>0&&(g+=`
`)):(_=[Xu(t),"#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,u,t.extensionClipCullDistance?"#define USE_CLIP_DISTANCE":"",t.batching?"#define USE_BATCHING":"",t.batchingColor?"#define USE_BATCHING_COLOR":"",t.instancing?"#define USE_INSTANCING":"",t.instancingColor?"#define USE_INSTANCING_COLOR":"",t.instancingMorph?"#define USE_INSTANCING_MORPH":"",t.useFog&&t.fog?"#define USE_FOG":"",t.useFog&&t.fogExp2?"#define FOG_EXP2":"",t.map?"#define USE_MAP":"",t.envMap?"#define USE_ENVMAP":"",t.envMap?"#define "+h:"",t.lightMap?"#define USE_LIGHTMAP":"",t.aoMap?"#define USE_AOMAP":"",t.bumpMap?"#define USE_BUMPMAP":"",t.normalMap?"#define USE_NORMALMAP":"",t.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",t.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",t.displacementMap?"#define USE_DISPLACEMENTMAP":"",t.emissiveMap?"#define USE_EMISSIVEMAP":"",t.anisotropy?"#define USE_ANISOTROPY":"",t.anisotropyMap?"#define USE_ANISOTROPYMAP":"",t.clearcoatMap?"#define USE_CLEARCOATMAP":"",t.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",t.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",t.diffuseRoughnessMap?"#define USE_DIFFUSE_ROUGHNESSMAP":"",t.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",t.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",t.specularMap?"#define USE_SPECULARMAP":"",t.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",t.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",t.roughnessMap?"#define USE_ROUGHNESSMAP":"",t.metalnessMap?"#define USE_METALNESSMAP":"",t.alphaMap?"#define USE_ALPHAMAP":"",t.alphaHash?"#define USE_ALPHAHASH":"",t.transmission?"#define USE_TRANSMISSION":"",t.transmissionMap?"#define USE_TRANSMISSIONMAP":"",t.thicknessMap?"#define USE_THICKNESSMAP":"",t.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",t.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",t.mapUv?"#define MAP_UV "+t.mapUv:"",t.alphaMapUv?"#define ALPHAMAP_UV "+t.alphaMapUv:"",t.lightMapUv?"#define LIGHTMAP_UV "+t.lightMapUv:"",t.aoMapUv?"#define AOMAP_UV "+t.aoMapUv:"",t.emissiveMapUv?"#define EMISSIVEMAP_UV "+t.emissiveMapUv:"",t.bumpMapUv?"#define BUMPMAP_UV "+t.bumpMapUv:"",t.normalMapUv?"#define NORMALMAP_UV "+t.normalMapUv:"",t.displacementMapUv?"#define DISPLACEMENTMAP_UV "+t.displacementMapUv:"",t.metalnessMapUv?"#define METALNESSMAP_UV "+t.metalnessMapUv:"",t.roughnessMapUv?"#define ROUGHNESSMAP_UV "+t.roughnessMapUv:"",t.anisotropyMapUv?"#define ANISOTROPYMAP_UV "+t.anisotropyMapUv:"",t.clearcoatMapUv?"#define CLEARCOATMAP_UV "+t.clearcoatMapUv:"",t.clearcoatNormalMapUv?"#define CLEARCOAT_NORMALMAP_UV "+t.clearcoatNormalMapUv:"",t.clearcoatRoughnessMapUv?"#define CLEARCOAT_ROUGHNESSMAP_UV "+t.clearcoatRoughnessMapUv:"",t.diffuseRoughnessMapUv?"#define DIFFUSE_ROUGHNESSMAP_UV "+t.diffuseRoughnessMapUv:"",t.iridescenceMapUv?"#define IRIDESCENCEMAP_UV "+t.iridescenceMapUv:"",t.iridescenceThicknessMapUv?"#define IRIDESCENCE_THICKNESSMAP_UV "+t.iridescenceThicknessMapUv:"",t.sheenColorMapUv?"#define SHEEN_COLORMAP_UV "+t.sheenColorMapUv:"",t.sheenRoughnessMapUv?"#define SHEEN_ROUGHNESSMAP_UV "+t.sheenRoughnessMapUv:"",t.specularMapUv?"#define SPECULARMAP_UV "+t.specularMapUv:"",t.specularColorMapUv?"#define SPECULAR_COLORMAP_UV "+t.specularColorMapUv:"",t.specularIntensityMapUv?"#define SPECULAR_INTENSITYMAP_UV "+t.specularIntensityMapUv:"",t.transmissionMapUv?"#define TRANSMISSIONMAP_UV "+t.transmissionMapUv:"",t.thicknessMapUv?"#define THICKNESSMAP_UV "+t.thicknessMapUv:"",t.vertexTangents&&t.flatShading===!1?"#define USE_TANGENT":"",t.vertexNormals?"#define HAS_NORMAL":"",t.vertexColors?"#define USE_COLOR":"",t.vertexAlphas?"#define USE_COLOR_ALPHA":"",t.vertexUv1s?"#define USE_UV1":"",t.vertexUv2s?"#define USE_UV2":"",t.vertexUv3s?"#define USE_UV3":"",t.pointsUvs?"#define USE_POINTS_UV":"",t.flatShading?"#define FLAT_SHADED":"",t.skinning?"#define USE_SKINNING":"",t.morphTargets?"#define USE_MORPHTARGETS":"",t.morphNormals&&t.flatShading===!1?"#define USE_MORPHNORMALS":"",t.morphColors?"#define USE_MORPHCOLORS":"",t.morphTargetsCount>0?"#define MORPHTARGETS_TEXTURE_STRIDE "+t.morphTextureStride:"",t.morphTargetsCount>0?"#define MORPHTARGETS_COUNT "+t.morphTargetsCount:"",t.doubleSided?"#define DOUBLE_SIDED":"",t.flipSided?"#define FLIP_SIDED":"",t.shadowMapEnabled?"#define USE_SHADOWMAP":"",t.shadowMapEnabled?"#define "+l:"",t.sizeAttenuation?"#define USE_SIZEATTENUATION":"",t.numLightProbes>0?"#define USE_LIGHT_PROBES":"",t.logarithmicDepthBuffer?"#define USE_LOGARITHMIC_DEPTH_BUFFER":"",t.reversedDepthBuffer?"#define USE_REVERSED_DEPTH_BUFFER":"","uniform mat4 modelMatrix;","uniform mat4 modelViewMatrix;","uniform mat4 projectionMatrix;","uniform mat4 viewMatrix;","uniform mat3 normalMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;","#ifdef USE_INSTANCING","	attribute mat4 instanceMatrix;","#endif","#ifdef USE_INSTANCING_COLOR","	attribute vec3 instanceColor;","#endif","#ifdef USE_INSTANCING_MORPH","	uniform sampler2D morphTexture;","#endif","attribute vec3 position;","attribute vec3 normal;","attribute vec2 uv;","#ifdef USE_UV1","	attribute vec2 uv1;","#endif","#ifdef USE_UV2","	attribute vec2 uv2;","#endif","#ifdef USE_UV3","	attribute vec2 uv3;","#endif","#ifdef USE_TANGENT","	attribute vec4 tangent;","#endif","#if defined( USE_COLOR_ALPHA )","	attribute vec4 color;","#elif defined( USE_COLOR )","	attribute vec3 color;","#endif","#ifdef USE_SKINNING","	attribute vec4 skinIndex;","	attribute vec4 skinWeight;","#endif",`
`].filter(Ar).join(`
`),g=[Xu(t),"#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,u,t.useFog&&t.fog?"#define USE_FOG":"",t.useFog&&t.fogExp2?"#define FOG_EXP2":"",t.alphaToCoverage?"#define ALPHA_TO_COVERAGE":"",t.map?"#define USE_MAP":"",t.matcap?"#define USE_MATCAP":"",t.envMap?"#define USE_ENVMAP":"",t.envMap?"#define "+c:"",t.envMap?"#define "+h:"",t.envMap?"#define "+f:"",t.envMapPMREM?"#define ENVMAP_MAX_LOD "+t.envMapMaxLod+".0":"",t.envMapPMREM?"#define ENVMAP_SIZE "+t.envMapSize+".0":"",t.lightMap?"#define USE_LIGHTMAP":"",t.aoMap?"#define USE_AOMAP":"",t.bumpMap?"#define USE_BUMPMAP":"",t.normalMap?"#define USE_NORMALMAP":"",t.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",t.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",t.packedNormalMap?"#define USE_PACKED_NORMALMAP":"",t.emissiveMap?"#define USE_EMISSIVEMAP":"",t.anisotropy?"#define USE_ANISOTROPY":"",t.anisotropyMap?"#define USE_ANISOTROPYMAP":"",t.clearcoat?"#define USE_CLEARCOAT":"",t.clearcoatMap?"#define USE_CLEARCOATMAP":"",t.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",t.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",t.diffuseRoughness?"#define USE_DIFFUSE_ROUGHNESS":"",t.diffuseRoughnessMap?"#define USE_DIFFUSE_ROUGHNESSMAP":"",t.dispersion?"#define USE_DISPERSION":"",t.retroreflection?"#define USE_RETROREFLECTION":"",t.iridescence?"#define USE_IRIDESCENCE":"",t.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",t.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",t.specularMap?"#define USE_SPECULARMAP":"",t.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",t.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",t.roughnessMap?"#define USE_ROUGHNESSMAP":"",t.metalnessMap?"#define USE_METALNESSMAP":"",t.alphaMap?"#define USE_ALPHAMAP":"",t.alphaTest?"#define USE_ALPHATEST":"",t.alphaHash?"#define USE_ALPHAHASH":"",t.sheen?"#define USE_SHEEN":"",t.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",t.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",t.transmission?"#define USE_TRANSMISSION":"",t.transmissionMap?"#define USE_TRANSMISSIONMAP":"",t.thicknessMap?"#define USE_THICKNESSMAP":"",t.vertexTangents&&t.flatShading===!1?"#define USE_TANGENT":"",t.vertexColors||t.instancingColor?"#define USE_COLOR":"",t.vertexAlphas||t.batchingColor?"#define USE_COLOR_ALPHA":"",t.vertexUv1s?"#define USE_UV1":"",t.vertexUv2s?"#define USE_UV2":"",t.vertexUv3s?"#define USE_UV3":"",t.pointsUvs?"#define USE_POINTS_UV":"",t.gradientMap?"#define USE_GRADIENTMAP":"",t.flatShading?"#define FLAT_SHADED":"",t.doubleSided?"#define DOUBLE_SIDED":"",t.flipSided?"#define FLIP_SIDED":"",t.shadowMapEnabled?"#define USE_SHADOWMAP":"",t.shadowMapEnabled?"#define "+l:"",t.premultipliedAlpha?"#define PREMULTIPLIED_ALPHA":"",t.numLightProbes>0?"#define USE_LIGHT_PROBES":"",t.decodeVideoTexture?"#define DECODE_VIDEO_TEXTURE":"",t.decodeVideoTextureEmissive?"#define DECODE_VIDEO_TEXTURE_EMISSIVE":"",t.logarithmicDepthBuffer?"#define USE_LOGARITHMIC_DEPTH_BUFFER":"",t.reversedDepthBuffer?"#define USE_REVERSED_DEPTH_BUFFER":"","uniform mat4 viewMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;",t.toneMapping!==Vn?"#define TONE_MAPPING":"",t.toneMapping!==Vn?lt.tonemapping_pars_fragment:"",t.toneMapping!==Vn?Rx("toneMapping",t.toneMapping):"",t.dithering?"#define DITHERING":"",t.opaque?"#define OPAQUE":"",lt.colorspace_pars_fragment,Tx("linearToOutputTexel",t.outputColorSpace),Px(),t.useDepthPacking?"#define DEPTH_PACKING "+t.depthPacking:"",`
`].filter(Ar).join(`
`)),a=Cc(a),a=Gu(a,t),a=Hu(a,t),o=Cc(o),o=Gu(o,t),o=Hu(o,t),a=Wu(a),o=Wu(o),t.isRawShaderMaterial!==!0&&(m=`#version 300 es
`,_=[d,"#define attribute in","#define varying out","#define texture2D texture"].join(`
`)+`
`+_,g=["#define varying in",t.glslVersion===mc?"":"layout(location = 0) out highp vec4 pc_fragColor;",t.glslVersion===mc?"":"#define gl_FragColor pc_fragColor","#define gl_FragDepthEXT gl_FragDepth","#define texture2D texture","#define textureCube texture","#define texture2DProj textureProj","#define texture2DLodEXT textureLod","#define texture2DProjLodEXT textureProjLod","#define textureCubeLodEXT textureLod","#define texture2DGradEXT textureGrad","#define texture2DProjGradEXT textureProjGrad","#define textureCubeGradEXT textureGrad"].join(`
`)+`
`+g);let S=m+_+a,A=m+g+o,M=Bu(s,s.VERTEX_SHADER,S),b=Bu(s,s.FRAGMENT_SHADER,A);s.attachShader(p,M),s.attachShader(p,b),t.index0AttributeName!==void 0?s.bindAttribLocation(p,0,t.index0AttributeName):t.hasPositionAttribute===!0&&s.bindAttribLocation(p,0,"position"),s.linkProgram(p);function E(P){if(i.debug.checkShaderErrors){let R=s.getProgramInfoLog(p)||"",O=s.getShaderInfoLog(M)||"",W=s.getShaderInfoLog(b)||"",C=R.trim(),V=O.trim(),Q=W.trim(),q=!0,ae=!0;if(s.getProgramParameter(p,s.LINK_STATUS)===!1)if(q=!1,typeof i.debug.onShaderError=="function")i.debug.onShaderError(s,p,M,b);else{let J=Vu(s,M,"vertex"),D=Vu(s,b,"fragment");Ke("WebGLProgram: Shader Error "+s.getError()+" - VALIDATE_STATUS "+s.getProgramParameter(p,s.VALIDATE_STATUS)+`

Material Name: `+P.name+`
Material Type: `+P.type+`

Program Info Log: `+C+`
`+J+`
`+D)}else C!==""?Je("WebGLProgram: Program Info Log:",C):(V===""||Q==="")&&(ae=!1);ae&&(P.diagnostics={runnable:q,programLog:C,vertexShader:{log:V,prefix:_},fragmentShader:{log:Q,prefix:g}})}s.deleteShader(M),s.deleteShader(b),x=new ws(s,p),w=Lx(s,p)}let x;this.getUniforms=function(){return x===void 0&&E(this),x};let w;this.getAttributes=function(){return w===void 0&&E(this),w};let U=t.rendererExtensionParallelShaderCompile===!1;return this.isReady=function(){return U===!1&&(U=s.getProgramParameter(p,Sx)),U},this.destroy=function(){n.releaseStatesOfProgram(this),s.deleteProgram(p),this.program=void 0},this.type=t.shaderType,this.name=t.shaderName,this.id=wx++,this.cacheKey=e,this.usedTimes=1,this.program=p,this.vertexShader=M,this.fragmentShader=b,this}var Xx=0,Rc=class{constructor(){this.shaderCache=new Map,this.materialCache=new Map}update(e,t,n){let s=this._getShaderCacheForMaterial(e);return s.has(t)===!1&&(s.add(t),t.usedTimes++),s.has(n)===!1&&(s.add(n),n.usedTimes++),this}remove(e){let t=this.materialCache.get(e);for(let n of t)n.usedTimes--,n.usedTimes===0&&this.shaderCache.delete(n.code);return this.materialCache.delete(e),this}getVertexShaderStage(e){return this._getShaderStage(e.vertexShader)}getFragmentShaderStage(e){return this._getShaderStage(e.fragmentShader)}dispose(){this.shaderCache.clear(),this.materialCache.clear()}_getShaderCacheForMaterial(e){let t=this.materialCache,n=t.get(e);return n===void 0&&(n=new Set,t.set(e,n)),n}_getShaderStage(e){let t=this.shaderCache,n=t.get(e);return n===void 0&&(n=new Pc(e),t.set(e,n)),n}},Pc=class{constructor(e){this.id=Xx++,this.code=e,this.usedTimes=0}};function qx(i){return i===vi||i===Sr||i===wr}function Yx(i,e,t,n,s,r){let a=new Hs,o=new Rc,l=new Set,c=[],h=new Map,f=n.logarithmicDepthBuffer,d={MeshDepthMaterial:"depth",MeshDistanceMaterial:"distance",MeshNormalMaterial:"normal",MeshBasicMaterial:"basic",MeshLambertMaterial:"lambert",MeshPhongMaterial:"phong",MeshToonMaterial:"toon",MeshStandardMaterial:"physical",MeshPhysicalMaterial:"physical",MeshMatcapMaterial:"matcap",LineBasicMaterial:"basic",LineDashedMaterial:"dashed",PointsMaterial:"points",ShadowMaterial:"shadow",SpriteMaterial:"sprite"};function u(x){return l.add(x),x===0?"uv":`uv${x}`}function p(x,w,U,P,R,O){let W=P.fog,C=R.geometry,V=x.isMeshStandardMaterial||x.isMeshLambertMaterial||x.isMeshPhongMaterial?P.environment:null,Q=x.isMeshStandardMaterial||x.isMeshLambertMaterial&&!x.envMap||x.isMeshPhongMaterial&&!x.envMap,q=e.get(x.envMap||V,Q),ae=d[x.type],J=n.precision;x.precision!==null&&(J=n.getMaxPrecision(x.precision),J!==x.precision&&Je("WebGLProgram.getParameters:",x.precision,"not supported, using",J,"instead."));let D=C.morphAttributes.position||C.morphAttributes.normal||C.morphAttributes.color,Y=D!==void 0?D.length:0,ue=0;C.morphAttributes.position!==void 0&&(ue=1),C.morphAttributes.normal!==void 0&&(ue=2),C.morphAttributes.color!==void 0&&(ue=3);let Le,N,G,oe;if(ae){let Re=Hn[ae];Le=Re.vertexShader,N=Re.fragmentShader}else{Le=x.vertexShader,N=x.fragmentShader;let Re=o.getVertexShaderStage(x),St=o.getFragmentShaderStage(x);o.update(x,Re,St),G=Re.id,oe=St.id}let Ae=i.getRenderTarget(),le=i.state.buffers.depth.getReversed(),Fe=R.isInstancedMesh===!0,He=R.isBatchedMesh===!0,ze=!!x.map,qe=!!x.matcap,et=!!q,ne=et&&q.isPMREMTexture===!0,me=!!x.aoMap,fe=!!x.lightMap,ke=!!x.bumpMap&&x.wireframe===!1,ge=!!x.normalMap,$e=!!x.displacementMap,Oe=!!x.emissiveMap,ct=!!x.metalnessMap,ut=!!x.roughnessMap,xt=x.anisotropy>0,k=x.clearcoat>0,Ut=x.diffuseRoughness>0,dt=x.dispersion>0,Et=x.retroreflectivity>0,Se=x.iridescence>0,kt=x.sheen>0,Ze=x.transmission>0,Qe=xt&&!!x.anisotropyMap,T=k&&!!x.clearcoatMap,v=k&&!!x.clearcoatNormalMap,X=k&&!!x.clearcoatRoughnessMap,de=Ut&&!!x.diffuseRoughnessMap,re=Se&&!!x.iridescenceMap,ve=Se&&!!x.iridescenceThicknessMap,we=kt&&!!x.sheenColorMap,te=kt&&!!x.sheenRoughnessMap,ie=!!x.specularMap,ye=!!x.specularColorMap,I=!!x.specularIntensityMap,se=Ze&&!!x.transmissionMap,ee=Ze&&!!x.thicknessMap,be=!!x.gradientMap,xe=!!x.alphaMap,_e=x.alphaTest>0,Xe=!!x.alphaHash,at=!!x.extensions,pe=Vn;x.toneMapped&&(Ae===null||Ae.isXRRenderTarget===!0)&&(pe=i.toneMapping);let Ye=ne?q.isCompressedCubeTexture?q.image[0].mipmaps:q.mipmaps:null,rt={shaderID:ae,shaderType:x.type,shaderName:x.name,vertexShader:Le,fragmentShader:N,defines:x.defines,customVertexShaderID:G,customFragmentShaderID:oe,isRawShaderMaterial:x.isRawShaderMaterial===!0,glslVersion:x.glslVersion,precision:J,batching:He,batchingColor:He&&R._colorsTexture!==null,instancing:Fe,instancingColor:Fe&&R.instanceColor!==null,instancingMorph:Fe&&R.morphTexture!==null,outputColorSpace:Ae===null?i.outputColorSpace:Ae.isXRRenderTarget===!0?Ae.texture.colorSpace:gt.workingColorSpace,alphaToCoverage:!!x.alphaToCoverage,map:ze,matcap:qe,envMap:et,envMapMode:et&&q.mapping,envMapPMREM:ne,envMapMaxLod:ne?Ye.length-1:null,envMapSize:ne?Ye[0].width:null,aoMap:me,lightMap:fe,bumpMap:ke,normalMap:ge,displacementMap:$e,emissiveMap:Oe,normalMapObjectSpace:ge&&x.normalMapType===lu,normalMapTangentSpace:ge&&x.normalMapType===Go,packedNormalMap:ge&&x.normalMapType===Go&&qx(x.normalMap.format),metalnessMap:ct,roughnessMap:ut,anisotropy:xt,anisotropyMap:Qe,clearcoat:k,clearcoatMap:T,clearcoatNormalMap:v,clearcoatRoughnessMap:X,diffuseRoughness:Ut,diffuseRoughnessMap:de,dispersion:dt,retroreflection:Et,iridescence:Se,iridescenceMap:re,iridescenceThicknessMap:ve,sheen:kt,sheenColorMap:we,sheenRoughnessMap:te,specularMap:ie,specularColorMap:ye,specularIntensityMap:I,transmission:Ze,transmissionMap:se,thicknessMap:ee,gradientMap:be,opaque:x.transparent===!1&&x.blending===ys&&x.alphaToCoverage===!1,alphaMap:xe,alphaTest:_e,alphaHash:Xe,combine:x.combine,mapUv:ze&&u(x.map.channel),aoMapUv:me&&u(x.aoMap.channel),lightMapUv:fe&&u(x.lightMap.channel),bumpMapUv:ke&&u(x.bumpMap.channel),normalMapUv:ge&&u(x.normalMap.channel),displacementMapUv:$e&&u(x.displacementMap.channel),emissiveMapUv:Oe&&u(x.emissiveMap.channel),metalnessMapUv:ct&&u(x.metalnessMap.channel),roughnessMapUv:ut&&u(x.roughnessMap.channel),anisotropyMapUv:Qe&&u(x.anisotropyMap.channel),clearcoatMapUv:T&&u(x.clearcoatMap.channel),clearcoatNormalMapUv:v&&u(x.clearcoatNormalMap.channel),clearcoatRoughnessMapUv:X&&u(x.clearcoatRoughnessMap.channel),diffuseRoughnessMapUv:de&&u(x.diffuseRoughnessMap.channel),iridescenceMapUv:re&&u(x.iridescenceMap.channel),iridescenceThicknessMapUv:ve&&u(x.iridescenceThicknessMap.channel),sheenColorMapUv:we&&u(x.sheenColorMap.channel),sheenRoughnessMapUv:te&&u(x.sheenRoughnessMap.channel),specularMapUv:ie&&u(x.specularMap.channel),specularColorMapUv:ye&&u(x.specularColorMap.channel),specularIntensityMapUv:I&&u(x.specularIntensityMap.channel),transmissionMapUv:se&&u(x.transmissionMap.channel),thicknessMapUv:ee&&u(x.thicknessMap.channel),alphaMapUv:xe&&u(x.alphaMap.channel),vertexTangents:!!C.attributes.tangent&&(ge||xt),vertexNormals:!!C.attributes.normal,vertexColors:x.vertexColors,vertexAlphas:x.vertexColors===!0&&!!C.attributes.color&&C.attributes.color.itemSize===4,pointsUvs:R.isPoints===!0&&!!C.attributes.uv&&(ze||xe),fog:!!W,useFog:x.fog===!0,fogExp2:!!W&&W.isFogExp2,flatShading:x.wireframe===!1&&(x.flatShading===!0||C.attributes.normal===void 0&&ge===!1&&(x.isMeshLambertMaterial||x.isMeshPhongMaterial||x.isMeshStandardMaterial||x.isMeshPhysicalMaterial)),sizeAttenuation:x.sizeAttenuation===!0,logarithmicDepthBuffer:f,reversedDepthBuffer:le,skinning:R.isSkinnedMesh===!0,hasPositionAttribute:C.attributes.position!==void 0,morphTargets:C.morphAttributes.position!==void 0,morphNormals:C.morphAttributes.normal!==void 0,morphColors:C.morphAttributes.color!==void 0,morphTargetsCount:Y,morphTextureStride:ue,numSunLights:w.sun.length,numDirLights:w.directional.length,numPointLights:w.point.length,numSpotLights:w.spot.length,numSpotLightMaps:w.spotLightMap.length,numRectAreaLights:w.rectArea.length,numHemiLights:w.hemi.length,numSunLightShadows:w.sunShadowMap.length,numDirLightShadows:w.directionalShadowMap.length,numPointLightShadows:w.pointShadowMap.length,numSpotLightShadows:w.spotShadowMap.length,numSpotLightShadowsWithMaps:w.numSpotLightShadowsWithMaps,numLightProbes:w.numLightProbes,numLightProbeGrids:O.filter(Re=>Re.texture!==null).length,numClippingPlanes:r.numPlanes,numClipIntersection:r.numIntersection,dithering:x.dithering,shadowMapEnabled:i.shadowMap.enabled&&U.length>0,shadowMapType:i.shadowMap.type,toneMapping:pe,decodeVideoTexture:ze&&x.map.isVideoTexture===!0&&gt.getTransfer(x.map.colorSpace)===Mt,decodeVideoTextureEmissive:Oe&&x.emissiveMap.isVideoTexture===!0&&gt.getTransfer(x.emissiveMap.colorSpace)===Mt,premultipliedAlpha:x.premultipliedAlpha,doubleSided:x.side===Mn,flipSided:x.side===an,useDepthPacking:x.depthPacking>=0,depthPacking:x.depthPacking||0,index0AttributeName:x.index0AttributeName,extensionClipCullDistance:at&&x.extensions.clipCullDistance===!0&&t.has("WEBGL_clip_cull_distance"),extensionMultiDraw:(at&&x.extensions.multiDraw===!0||He)&&t.has("WEBGL_multi_draw"),rendererExtensionParallelShaderCompile:t.has("KHR_parallel_shader_compile"),customProgramCacheKey:x.customProgramCacheKey()};return rt.vertexUv1s=l.has(1),rt.vertexUv2s=l.has(2),rt.vertexUv3s=l.has(3),l.clear(),rt}function _(x){let w=[];if(x.shaderID?w.push(x.shaderID):(w.push(x.customVertexShaderID),w.push(x.customFragmentShaderID)),x.defines!==void 0)for(let U in x.defines)w.push(U),w.push(x.defines[U]);return x.isRawShaderMaterial===!1&&(g(w,x),m(w,x),w.push(i.outputColorSpace)),w.push(x.customProgramCacheKey),w.join()}function g(x,w){x.push(w.precision),x.push(w.outputColorSpace),x.push(w.envMapMode),x.push(w.envMapPMREM),x.push(w.envMapMaxLod),x.push(w.envMapSize),x.push(w.mapUv),x.push(w.alphaMapUv),x.push(w.lightMapUv),x.push(w.aoMapUv),x.push(w.bumpMapUv),x.push(w.normalMapUv),x.push(w.displacementMapUv),x.push(w.emissiveMapUv),x.push(w.metalnessMapUv),x.push(w.roughnessMapUv),x.push(w.anisotropyMapUv),x.push(w.clearcoatMapUv),x.push(w.clearcoatNormalMapUv),x.push(w.clearcoatRoughnessMapUv),x.push(w.diffuseRoughnessMapUv),x.push(w.iridescenceMapUv),x.push(w.iridescenceThicknessMapUv),x.push(w.sheenColorMapUv),x.push(w.sheenRoughnessMapUv),x.push(w.specularMapUv),x.push(w.specularColorMapUv),x.push(w.specularIntensityMapUv),x.push(w.transmissionMapUv),x.push(w.thicknessMapUv),x.push(w.combine),x.push(w.fogExp2),x.push(w.sizeAttenuation),x.push(w.morphTargetsCount),x.push(w.numSunLights),x.push(w.numDirLights),x.push(w.numPointLights),x.push(w.numSpotLights),x.push(w.numSpotLightMaps),x.push(w.numHemiLights),x.push(w.numRectAreaLights),x.push(w.numSunLightShadows),x.push(w.numDirLightShadows),x.push(w.numPointLightShadows),x.push(w.numSpotLightShadows),x.push(w.numSpotLightShadowsWithMaps),x.push(w.numLightProbes),x.push(w.numLightProbeGrids),x.push(w.shadowMapType),x.push(w.toneMapping),x.push(w.numClippingPlanes),x.push(w.numClipIntersection),x.push(w.depthPacking)}function m(x,w){a.disableAll(),w.instancing&&a.enable(0),w.instancingColor&&a.enable(1),w.instancingMorph&&a.enable(2),w.matcap&&a.enable(3),w.envMap&&a.enable(4),w.normalMapObjectSpace&&a.enable(5),w.normalMapTangentSpace&&a.enable(6),w.clearcoat&&a.enable(7),w.iridescence&&a.enable(8),w.alphaTest&&a.enable(9),w.vertexColors&&a.enable(10),w.vertexAlphas&&a.enable(11),w.vertexUv1s&&a.enable(12),w.vertexUv2s&&a.enable(13),w.vertexUv3s&&a.enable(14),w.vertexTangents&&a.enable(15),w.anisotropy&&a.enable(16),w.alphaHash&&a.enable(17),w.batching&&a.enable(18),w.dispersion&&a.enable(19),w.retroreflection&&a.enable(24),w.diffuseRoughness&&a.enable(25),w.batchingColor&&a.enable(20),w.gradientMap&&a.enable(21),w.packedNormalMap&&a.enable(22),w.vertexNormals&&a.enable(23),x.push(a.mask),a.disableAll(),w.fog&&a.enable(0),w.useFog&&a.enable(1),w.flatShading&&a.enable(2),w.logarithmicDepthBuffer&&a.enable(3),w.reversedDepthBuffer&&a.enable(4),w.skinning&&a.enable(5),w.morphTargets&&a.enable(6),w.morphNormals&&a.enable(7),w.morphColors&&a.enable(8),w.premultipliedAlpha&&a.enable(9),w.shadowMapEnabled&&a.enable(10),w.doubleSided&&a.enable(11),w.flipSided&&a.enable(12),w.useDepthPacking&&a.enable(13),w.dithering&&a.enable(14),w.transmission&&a.enable(15),w.sheen&&a.enable(16),w.opaque&&a.enable(17),w.pointsUvs&&a.enable(18),w.decodeVideoTexture&&a.enable(19),w.decodeVideoTextureEmissive&&a.enable(20),w.alphaToCoverage&&a.enable(21),w.numLightProbeGrids>0&&a.enable(22),w.hasPositionAttribute&&a.enable(23),x.push(a.mask)}function S(x){let w=d[x.type],U;if(w){let P=Hn[w];U=Au.clone(P.uniforms)}else U=x.uniforms;return U}function A(x,w){let U=h.get(w);return U!==void 0?++U.usedTimes:(U=new Wx(i,w,x,s),c.push(U),h.set(w,U)),U}function M(x){if(--x.usedTimes===0){let w=c.indexOf(x);c[w]=c[c.length-1],c.pop(),h.delete(x.cacheKey),x.destroy()}}function b(x){o.remove(x)}function E(){o.dispose()}return{getParameters:p,getProgramCacheKey:_,getUniforms:S,acquireProgram:A,releaseProgram:M,releaseShaderCache:b,programs:c,dispose:E}}function Zx(){let i=new WeakMap;function e(a){return i.has(a)}function t(a){let o=i.get(a);return o===void 0&&(o={},i.set(a,o)),o}function n(a){i.delete(a)}function s(a,o,l){i.get(a)[o]=l}function r(){i=new WeakMap}return{has:e,get:t,remove:n,update:s,dispose:r}}function Jx(i,e){return i.groupOrder!==e.groupOrder?i.groupOrder-e.groupOrder:i.renderOrder!==e.renderOrder?i.renderOrder-e.renderOrder:i.material.id!==e.material.id?i.material.id-e.material.id:i.materialVariant!==e.materialVariant?i.materialVariant-e.materialVariant:i.z!==e.z?i.z-e.z:i.id-e.id}function qu(i,e){return i.groupOrder!==e.groupOrder?i.groupOrder-e.groupOrder:i.renderOrder!==e.renderOrder?i.renderOrder-e.renderOrder:i.z!==e.z?e.z-i.z:i.id-e.id}function Yu(){let i=[],e=0,t=[],n=[],s=[];function r(){e=0,t.length=0,n.length=0,s.length=0}function a(d){let u=0;return d.isInstancedMesh&&(u+=2),d.isSkinnedMesh&&(u+=1),u}function o(d,u,p,_,g,m){let S=i[e];return S===void 0?(S={id:d.id,object:d,geometry:u,material:p,materialVariant:a(d),groupOrder:_,renderOrder:d.renderOrder,z:g,group:m},i[e]=S):(S.id=d.id,S.object=d,S.geometry=u,S.material=p,S.materialVariant=a(d),S.groupOrder=_,S.renderOrder=d.renderOrder,S.z=g,S.group=m),e++,S}function l(d,u,p,_,g,m,S){S.reversedDepth===!0&&(g=-g);let A=o(d,u,p,_,g,m);p.transmission>0?n.push(A):p.transparent===!0?s.push(A):t.push(A)}function c(d,u,p,_,g,m){let S=o(d,u,p,_,g,m);p.transmission>0?n.unshift(S):p.transparent===!0?s.unshift(S):t.unshift(S)}function h(d,u){t.length>1&&t.sort(d||Jx),n.length>1&&n.sort(u||qu),s.length>1&&s.sort(u||qu)}function f(){for(let d=e,u=i.length;d<u;d++){let p=i[d];if(p.id===null)break;p.id=null,p.object=null,p.geometry=null,p.material=null,p.group=null}}return{opaque:t,transmissive:n,transparent:s,init:r,push:l,unshift:c,finish:f,sort:h}}function $x(){let i=new WeakMap;function e(n,s){let r=i.get(n),a;return r===void 0?(a=new Yu,i.set(n,[a])):s>=r.length?(a=new Yu,r.push(a)):a=r[s],a}function t(){i=new WeakMap}return{get:e,dispose:t}}function Kx(){let i={};return{get:function(e){if(i[e.id]!==void 0)return i[e.id];let t;switch(e.type){case"SunLight":case"DirectionalLight":t={direction:new F,color:new tt};break;case"SpotLight":t={position:new F,direction:new F,color:new tt,distance:0,coneCos:0,penumbraCos:0,decay:0};break;case"PointLight":t={position:new F,color:new tt,distance:0,decay:0};break;case"HemisphereLight":t={direction:new F,skyColor:new tt,groundColor:new tt};break;case"RectAreaLight":t={color:new tt,position:new F,halfWidth:new F,halfHeight:new F};break}return i[e.id]=t,t}}}function Qx(){let i={};return{get:function(e){if(i[e.id]!==void 0)return i[e.id];let t;switch(e.type){case"SunLight":case"DirectionalLight":t={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new Ce};break;case"SpotLight":t={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new Ce};break;case"PointLight":t={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new Ce,shadowCameraNear:1,shadowCameraFar:1e3};break}return i[e.id]=t,t}}}var jx=0;function ev(i,e){return(e.castShadow?2:0)-(i.castShadow?2:0)+(e.map?1:0)-(i.map?1:0)}function tv(i){let e=new Kx,t=Qx(),n={version:0,hash:{sunLength:-1,directionalLength:-1,pointLength:-1,spotLength:-1,rectAreaLength:-1,hemiLength:-1,numSunShadows:-1,numDirectionalShadows:-1,numPointShadows:-1,numSpotShadows:-1,numSpotMaps:-1,numLightProbes:-1},ambient:[0,0,0],probe:[],sun:[],sunShadow:[],sunShadowMap:[],sunShadowMatrix:[],sunShadowCascade:[],directional:[],directionalShadow:[],directionalShadowMap:[],directionalShadowMatrix:[],spot:[],spotLightMap:[],spotShadow:[],spotShadowMap:[],spotLightMatrix:[],rectArea:[],rectAreaLTC1:null,rectAreaLTC2:null,point:[],pointShadow:[],pointShadowMap:[],pointShadowMatrix:[],hemi:[],numSpotLightShadowsWithMaps:0,numLightProbes:0};for(let c=0;c<9;c++)n.probe.push(new F);let s=new F,r=new wt,a=new wt;function o(c){let h=0,f=0,d=0;for(let O=0;O<9;O++)n.probe[O].set(0,0,0);let u=0,p=0,_=0,g=0,m=0,S=0,A=0,M=0,b=0,E=0,x=0,w=0,U=0,P=0;c.sort(ev);for(let O=0,W=c.length;O<W;O++){let C=c[O],V=C.color,Q=C.intensity,q=C.distance,ae=null;if(C.shadow&&C.shadow.map&&(C.shadow.map.texture.format===vi?ae=C.shadow.map.texture:ae=C.shadow.map.depthTexture||C.shadow.map.texture),C.isAmbientLight)h+=V.r*Q,f+=V.g*Q,d+=V.b*Q;else if(C.isLightProbe){for(let J=0;J<9;J++)n.probe[J].addScaledVector(C.sh.coefficients[J],Q);P++}else if(C.isSunLight){let J=e.get(C);if(J.color.copy(C.color).multiplyScalar(C.intensity),C.castShadow){let D=C.shadow,Y=t.get(C);Y.shadowIntensity=D.intensity,Y.shadowBias=D.bias,Y.shadowNormalBias=D.normalBias,Y.shadowRadius=D.radius,Y.shadowMapSize.copy(D.mapSize).multiply(D.getFrameExtents()),n.sunShadow[p]=Y,n.sunShadowMap[p]=ae;let ue=D.getViewportCount();for(let Le=0;Le<ue;Le++)n.sunShadowMatrix[_+Le]=D.getMatrix(Le),n.sunShadowCascade[_+Le]=D._cascadeData[Le];_+=ue,p++}n.sun[u]=J,u++}else if(C.isDirectionalLight){let J=e.get(C);if(J.color.copy(C.color).multiplyScalar(C.intensity),C.castShadow){let D=C.shadow,Y=t.get(C);Y.shadowIntensity=D.intensity,Y.shadowBias=D.bias,Y.shadowNormalBias=D.normalBias,Y.shadowRadius=D.radius,Y.shadowMapSize=D.mapSize,n.directionalShadow[g]=Y,n.directionalShadowMap[g]=ae,n.directionalShadowMatrix[g]=C.shadow.matrix,b++}n.directional[g]=J,g++}else if(C.isSpotLight){let J=e.get(C);J.position.setFromMatrixPosition(C.matrixWorld),J.color.copy(V).multiplyScalar(Q),J.distance=q,J.coneCos=Math.cos(C.angle),J.penumbraCos=Math.cos(C.angle*(1-C.penumbra)),J.decay=C.decay,n.spot[S]=J;let D=C.shadow;if(C.map&&(n.spotLightMap[w]=C.map,w++,D.updateMatrices(C),C.castShadow&&U++),n.spotLightMatrix[S]=D.matrix,C.castShadow){let Y=t.get(C);Y.shadowIntensity=D.intensity,Y.shadowBias=D.bias,Y.shadowNormalBias=D.normalBias,Y.shadowRadius=D.radius,Y.shadowMapSize=D.mapSize,n.spotShadow[S]=Y,n.spotShadowMap[S]=ae,x++}S++}else if(C.isRectAreaLight){let J=e.get(C);J.color.copy(V).multiplyScalar(Q),J.halfWidth.set(C.width*.5,0,0),J.halfHeight.set(0,C.height*.5,0),n.rectArea[A]=J,A++}else if(C.isPointLight){let J=e.get(C);if(J.color.copy(C.color).multiplyScalar(C.intensity),J.distance=C.distance,J.decay=C.decay,C.castShadow){let D=C.shadow,Y=t.get(C);Y.shadowIntensity=D.intensity,Y.shadowBias=D.bias,Y.shadowNormalBias=D.normalBias,Y.shadowRadius=D.radius,Y.shadowMapSize=D.mapSize,Y.shadowCameraNear=D.camera.near,Y.shadowCameraFar=D.camera.far,n.pointShadow[m]=Y,n.pointShadowMap[m]=ae,n.pointShadowMatrix[m]=C.shadow.matrix,E++}n.point[m]=J,m++}else if(C.isHemisphereLight){let J=e.get(C);J.skyColor.copy(C.color).multiplyScalar(Q),J.groundColor.copy(C.groundColor).multiplyScalar(Q),n.hemi[M]=J,M++}}A>0&&(i.has("OES_texture_float_linear")===!0?(n.rectAreaLTC1=Pe.LTC_FLOAT_1,n.rectAreaLTC2=Pe.LTC_FLOAT_2):(n.rectAreaLTC1=Pe.LTC_HALF_1,n.rectAreaLTC2=Pe.LTC_HALF_2)),n.ambient[0]=h,n.ambient[1]=f,n.ambient[2]=d;let R=n.hash;(R.sunLength!==u||R.directionalLength!==g||R.pointLength!==m||R.spotLength!==S||R.rectAreaLength!==A||R.hemiLength!==M||R.numSunShadows!==p||R.numDirectionalShadows!==b||R.numPointShadows!==E||R.numSpotShadows!==x||R.numSpotMaps!==w||R.numLightProbes!==P)&&(n.sun.length=u,n.directional.length=g,n.spot.length=S,n.rectArea.length=A,n.point.length=m,n.hemi.length=M,n.sunShadow.length=p,n.sunShadowMap.length=p,n.sunShadowMatrix.length=_,n.sunShadowCascade.length=_,n.directionalShadow.length=b,n.directionalShadowMap.length=b,n.directionalShadowMatrix.length=b,n.pointShadow.length=E,n.pointShadowMap.length=E,n.pointShadowMatrix.length=E,n.spotShadow.length=x,n.spotShadowMap.length=x,n.spotLightMatrix.length=x+w-U,n.spotLightMap.length=w,n.numSpotLightShadowsWithMaps=U,n.numLightProbes=P,R.sunLength=u,R.directionalLength=g,R.pointLength=m,R.spotLength=S,R.rectAreaLength=A,R.hemiLength=M,R.numSunShadows=p,R.numDirectionalShadows=b,R.numPointShadows=E,R.numSpotShadows=x,R.numSpotMaps=w,R.numLightProbes=P,n.version=jx++)}function l(c,h){let f=0,d=0,u=0,p=0,_=0,g=0,m=h.matrixWorldInverse;for(let S=0,A=c.length;S<A;S++){let M=c[S];if(M.isSunLight){let b=n.sun[f];b.direction.setFromMatrixPosition(M.matrixWorld),b.direction.transformDirection(m),f++}else if(M.isDirectionalLight){let b=n.directional[d];b.direction.setFromMatrixPosition(M.matrixWorld),s.setFromMatrixPosition(M.target.matrixWorld),b.direction.sub(s),b.direction.transformDirection(m),d++}else if(M.isSpotLight){let b=n.spot[p];b.position.setFromMatrixPosition(M.matrixWorld),b.position.applyMatrix4(m),b.direction.setFromMatrixPosition(M.matrixWorld),s.setFromMatrixPosition(M.target.matrixWorld),b.direction.sub(s),b.direction.transformDirection(m),p++}else if(M.isRectAreaLight){let b=n.rectArea[_];b.position.setFromMatrixPosition(M.matrixWorld),b.position.applyMatrix4(m),a.identity(),r.copy(M.matrixWorld),r.premultiply(m),a.extractRotation(r),b.halfWidth.set(M.width*.5,0,0),b.halfHeight.set(0,M.height*.5,0),b.halfWidth.applyMatrix4(a),b.halfHeight.applyMatrix4(a),_++}else if(M.isPointLight){let b=n.point[u];b.position.setFromMatrixPosition(M.matrixWorld),b.position.applyMatrix4(m),u++}else if(M.isHemisphereLight){let b=n.hemi[g];b.direction.setFromMatrixPosition(M.matrixWorld),b.direction.transformDirection(m),g++}}}return{setup:o,setupView:l,state:n}}function Zu(i){let e=new tv(i),t=[],n=[],s=[];function r(f){h.camera=f,t.length=0,n.length=0,s.length=0}function a(f){f.isLightProbeGrid?s.push(f):t.push(f)}function o(f){n.push(f)}function l(){e.setup(t),s.sort((f,d)=>f.priority-d.priority||f.id-d.id)}function c(f){e.setupView(t,f)}let h={lightsArray:t,shadowsArray:n,lightProbeGridArray:s,camera:null,lights:e,transmissionRenderTarget:{},textureUnits:0};return{init:r,state:h,setupLights:l,setupLightsView:c,pushLight:a,pushShadow:o}}function nv(i){let e=new WeakMap;function t(s,r=0){let a=e.get(s),o;return a===void 0?(o=new Zu(i),e.set(s,[o])):r>=a.length?(o=new Zu(i),a.push(o)):o=a[r],o}function n(){e=new WeakMap}return{get:t,dispose:n}}var iv=`void main() {
	gl_Position = vec4( position, 1.0 );
}`,sv=`uniform sampler2D shadow_pass;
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
}`,rv=[new F(1,0,0),new F(-1,0,0),new F(0,1,0),new F(0,-1,0),new F(0,0,1),new F(0,0,-1)],av=[new F(0,-1,0),new F(0,-1,0),new F(0,0,1),new F(0,0,-1),new F(0,-1,0),new F(0,-1,0)],Ju=new wt,Er=new F,wc=new F;function ov(i,e,t){let n=new fi,s=new Ce,r=new Ce,a=new Pt,o=new Ga,l=new Ha,c={},h=t.maxTextureSize,f={[xi]:an,[an]:xi,[Mn]:Mn},d=new zn({defines:{VSM_SAMPLES:8},uniforms:{shadow_pass:{value:null},resolution:{value:new Ce},radius:{value:4}},vertexShader:iv,fragmentShader:sv}),u=d.clone();u.defines.HORIZONTAL_PASS=1;let p=new mn;p.setAttribute("position",new Un(new Float32Array([-1,-1,.5,3,-1,.5,-1,3,.5]),3));let _=new gn(p,d),g=this;this.enabled=!1,this.autoUpdate=!0,this.needsUpdate=!1,this.type=Li;let m=this.type;this.render=function(E,x,w){if(g.enabled===!1||g.autoUpdate===!1&&g.needsUpdate===!1||E.length===0)return;this.type===Bh&&(Je("WebGLShadowMap: PCFSoftShadowMap has been removed. Using PCFShadowMap instead."),this.type=Li);let U=i.getRenderTarget(),P=i.getActiveCubeFace(),R=i.getActiveMipmapLevel(),O=i.state;O.setBlending(ki),O.buffers.depth.getReversed()===!0?O.buffers.color.setClear(0,0,0,0):O.buffers.color.setClear(1,1,1,1),O.buffers.depth.setTest(!0),O.setScissorTest(!1);let W=m!==this.type;W&&x.traverse(function(C){C.material&&(Array.isArray(C.material)?C.material.forEach(V=>V.needsUpdate=!0):C.material.needsUpdate=!0)});for(let C=0,V=E.length;C<V;C++){let Q=E[C],q=Q.shadow;if(q===void 0){Je("WebGLShadowMap:",Q,"has no shadow.");continue}if(q.autoUpdate===!1&&q.needsUpdate===!1)continue;s.copy(q.mapSize);let ae=q.getFrameExtents();s.multiply(ae),r.copy(q.mapSize),(s.x>h||s.y>h)&&(s.x>h&&(r.x=Math.floor(h/ae.x),s.x=r.x*ae.x,q.mapSize.x=r.x),s.y>h&&(r.y=Math.floor(h/ae.y),s.y=r.y*ae.y,q.mapSize.y=r.y));let J=i.state.buffers.depth.getReversed();if(q.camera._reversedDepth=J,q.map===null||W===!0){if(q.map!==null&&(q.map.depthTexture!==null&&(q.map.depthTexture.dispose(),q.map.depthTexture=null),q.map.dispose()),this.type===_s){if(Q.isPointLight){Je("WebGLShadowMap: VSM shadow maps are not supported for PointLights. Use PCF or BasicShadowMap instead.");continue}q.map=new pn(s.x,s.y,{format:vi,type:Nn,minFilter:rn,magFilter:rn,generateMipmaps:!1}),q.map.texture.name=Q.name+".shadowMap",q.map.depthTexture=new ti(s.x,s.y,In),q.map.depthTexture.name=Q.name+".shadowMapDepth",q.map.depthTexture.format=jn,q.map.depthTexture.compareFunction=null,q.map.depthTexture.minFilter=qt,q.map.depthTexture.magFilter=qt}else Q.isPointLight?(q.map=new Tr(s.x),q.map.depthTexture=new Js(s.x,Pn)):(q.map=new pn(s.x,s.y),q.map.depthTexture=new ti(s.x,s.y,Pn)),q.map.depthTexture.name=Q.name+".shadowMap",q.map.depthTexture.format=jn,this.type===Li?(q.map.depthTexture.compareFunction=J?fc:dc,q.map.depthTexture.minFilter=rn,q.map.depthTexture.magFilter=rn):(q.map.depthTexture.compareFunction=null,q.map.depthTexture.minFilter=qt,q.map.depthTexture.magFilter=qt);q.camera.updateProjectionMatrix()}q.map.isWebGLCubeRenderTarget!==!0&&(q.map.width!==s.x||q.map.height!==s.y)&&q.map.setSize(s.x,s.y);let D=q.map.isWebGLCubeRenderTarget?6:q.getViewportCount();Q.isPointLight!==!0&&q.updateMatrices(Q,w);let Y=(q.camera.layers.mask&4294967294)!==0?q.camera.layers:w.layers;for(let ue=0;ue<D;ue++){let Le=q.getCamera(ue);if(Q.isPointLight){let N=q.camera,G=q.matrix,oe=Q.distance||N.far;oe!==N.far&&(N.far=oe,N.updateProjectionMatrix()),Er.setFromMatrixPosition(Q.matrixWorld),N.position.copy(Er),wc.copy(N.position),wc.add(rv[ue]),N.up.copy(av[ue]),N.lookAt(wc),N.updateMatrixWorld(),G.makeTranslation(-Er.x,-Er.y,-Er.z),Ju.multiplyMatrices(N.projectionMatrix,N.matrixWorldInverse),q._frustum.setFromProjectionMatrix(Ju,N.coordinateSystem,N.reversedDepth)}if(q.map.isWebGLCubeRenderTarget)i.setRenderTarget(q.map,ue),i.clear();else{ue===0&&(i.setRenderTarget(q.map),i.clear());let N=q.getViewport(ue);a.set(r.x*N.x,r.y*N.y,r.x*N.z,r.y*N.w),O.viewport(a)}n=q.getFrustum(ue),M(x,w,Le,Q,Y,this.type)}q.isPointLightShadow!==!0&&this.type===_s&&S(q,w),q.needsUpdate=!1}m=this.type,g.needsUpdate=!1,i.setRenderTarget(U,P,R)};function S(E,x){let w=e.update(_);d.defines.VSM_SAMPLES!==E.blurSamples&&(d.defines.VSM_SAMPLES=E.blurSamples,u.defines.VSM_SAMPLES=E.blurSamples,d.needsUpdate=!0,u.needsUpdate=!0),E.mapPass===null?E.mapPass=new pn(s.x,s.y,{format:vi,type:Nn}):(E.mapPass.width!==E.map.width||E.mapPass.height!==E.map.height)&&E.mapPass.setSize(E.map.width,E.map.height),d.uniforms.shadow_pass.value=E.map.depthTexture,d.uniforms.resolution.value.set(E.map.width,E.map.height),d.uniforms.radius.value=E.radius,i.setRenderTarget(E.mapPass),i.clear(),i.renderBufferDirect(x,null,w,d,_,null),u.uniforms.shadow_pass.value=E.mapPass.texture,u.uniforms.resolution.value.set(E.map.width,E.map.height),u.uniforms.radius.value=E.radius,i.setRenderTarget(E.map),i.clear(),i.renderBufferDirect(x,null,w,u,_,null)}function A(E,x,w,U){let P=null,R=w.isPointLight===!0?E.customDistanceMaterial:E.customDepthMaterial;if(R!==void 0)P=R;else if(P=w.isPointLight===!0?l:o,i.localClippingEnabled&&x.clipShadows===!0&&Array.isArray(x.clippingPlanes)&&x.clippingPlanes.length!==0||x.displacementMap&&x.displacementScale!==0||x.alphaMap&&x.alphaTest>0||x.map&&x.alphaTest>0||x.alphaToCoverage===!0){let O=P.uuid,W=x.uuid,C=c[O];C===void 0&&(C={},c[O]=C);let V=C[W];V===void 0&&(V=P.clone(),C[W]=V,x.addEventListener("dispose",b)),P=V}if(P.visible=x.visible,P.wireframe=x.wireframe,U===_s?P.side=x.shadowSide!==null?x.shadowSide:x.side:P.side=x.shadowSide!==null?x.shadowSide:f[x.side],P.alphaMap=x.alphaMap,P.alphaTest=x.alphaToCoverage===!0?.5:x.alphaTest,P.map=x.map,P.clipShadows=x.clipShadows,P.clippingPlanes=x.clippingPlanes,P.clipIntersection=x.clipIntersection,P.displacementMap=x.displacementMap,P.displacementScale=x.displacementScale,P.displacementBias=x.displacementBias,P.wireframeLinewidth=x.wireframeLinewidth,P.linewidth=x.linewidth,w.isPointLight===!0&&P.isMeshDistanceMaterial===!0){let O=i.properties.get(P);O.light=w}return P}function M(E,x,w,U,P,R){if(E.visible===!1)return;if(E.layers.test(P)&&(E.isMesh||E.isLine||E.isPoints)&&(E.castShadow||E.receiveShadow&&R===_s)&&(!E.frustumCulled||E.intersectsFrustum(n))){E.modelViewMatrix.multiplyMatrices(w.matrixWorldInverse,E.matrixWorld);let C=e.update(E),V=E.material;if(Array.isArray(V)){let Q=C.groups;for(let q=0,ae=Q.length;q<ae;q++){let J=Q[q],D=V[J.materialIndex];if(D&&D.visible){let Y=A(E,D,U,R);E.onBeforeShadow(i,E,x,w,C,Y,J),i.renderBufferDirect(w,null,C,Y,E,J),E.onAfterShadow(i,E,x,w,C,Y,J)}}}else if(V.visible){let Q=A(E,V,U,R);E.onBeforeShadow(i,E,x,w,C,Q,null),i.renderBufferDirect(w,null,C,Q,E,null),E.onAfterShadow(i,E,x,w,C,Q,null)}}let W=E.children;for(let C=0,V=W.length;C<V;C++)M(W[C],x,w,U,P,R)}function b(E){E.target.removeEventListener("dispose",b);for(let w in c){let U=c[w],P=E.target.uuid;P in U&&(U[P].dispose(),delete U[P])}}}function lv(i,e){function t(){let I=!1,se=new Pt,ee=null,be=new Pt(0,0,0,0);return{setMask:function(xe){ee!==xe&&!I&&(i.colorMask(xe,xe,xe,xe),ee=xe)},setLocked:function(xe){I=xe},setClear:function(xe,_e,Xe,at,pe){pe===!0&&(xe*=at,_e*=at,Xe*=at),se.set(xe,_e,Xe,at),be.equals(se)===!1&&(i.clearColor(xe,_e,Xe,at),be.copy(se))},reset:function(){I=!1,ee=null,be.set(-1,0,0,0)}}}function n(){let I=!1,se=!1,ee=null,be=null,xe=null;return{setReversed:function(_e){if(se!==_e){let Xe=e.get("EXT_clip_control");_e?Xe.clipControlEXT(Xe.LOWER_LEFT_EXT,Xe.ZERO_TO_ONE_EXT):Xe.clipControlEXT(Xe.LOWER_LEFT_EXT,Xe.NEGATIVE_ONE_TO_ONE_EXT),se=_e;let at=xe;xe=null,this.setClear(at)}},getReversed:function(){return se},setTest:function(_e){_e?le(i.DEPTH_TEST):Fe(i.DEPTH_TEST)},setMask:function(_e){ee!==_e&&!I&&(i.depthMask(_e),ee=_e)},setFunc:function(_e){if(se&&(_e=_u[_e]),be!==_e){switch(_e){case ma:i.depthFunc(i.NEVER);break;case ga:i.depthFunc(i.ALWAYS);break;case xa:i.depthFunc(i.LESS);break;case as:i.depthFunc(i.LEQUAL);break;case va:i.depthFunc(i.EQUAL);break;case _a:i.depthFunc(i.GEQUAL);break;case ya:i.depthFunc(i.GREATER);break;case ba:i.depthFunc(i.NOTEQUAL);break;default:i.depthFunc(i.LEQUAL)}be=_e}},setLocked:function(_e){I=_e},setClear:function(_e){xe!==_e&&(xe=_e,se&&(_e=1-_e),i.clearDepth(_e))},reset:function(){I=!1,ee=null,be=null,xe=null,se=!1}}}function s(){let I=!1,se=null,ee=null,be=null,xe=null,_e=null,Xe=null,at=null,pe=null;return{setTest:function(Ye){I||(Ye?le(i.STENCIL_TEST):Fe(i.STENCIL_TEST))},setMask:function(Ye){se!==Ye&&!I&&(i.stencilMask(Ye),se=Ye)},setFunc:function(Ye,rt,Re){(ee!==Ye||be!==rt||xe!==Re)&&(i.stencilFunc(Ye,rt,Re),ee=Ye,be=rt,xe=Re)},setOp:function(Ye,rt,Re){(_e!==Ye||Xe!==rt||at!==Re)&&(i.stencilOp(Ye,rt,Re),_e=Ye,Xe=rt,at=Re)},setLocked:function(Ye){I=Ye},setClear:function(Ye){pe!==Ye&&(i.clearStencil(Ye),pe=Ye)},reset:function(){I=!1,se=null,ee=null,be=null,xe=null,_e=null,Xe=null,at=null,pe=null}}}let r=new t,a=new n,o=new s,l={},c=new WeakMap,h={},f={},d={},u=new WeakMap,p=[],_=null,g=!1,m=null,S=null,A=null,M=null,b=null,E=null,x=null,w=new tt(0,0,0),U=0,P=!1,R=null,O=null,W=null,C=null,V=null,Q=i.getParameter(i.MAX_COMBINED_TEXTURE_IMAGE_UNITS),q=!1,ae=0,J=i.getParameter(i.VERSION);J.indexOf("WebGL")!==-1?(ae=parseFloat(/^WebGL (\d)/.exec(J)[1]),q=ae>=1):J.indexOf("OpenGL ES")!==-1&&(ae=parseFloat(/^OpenGL ES (\d)/.exec(J)[1]),q=ae>=2);let D=null,Y={},ue=i.getParameter(i.SCISSOR_BOX),Le=i.getParameter(i.VIEWPORT),N=new Pt().fromArray(ue),G=new Pt().fromArray(Le);function oe(I,se,ee,be){let xe=new Uint8Array(4),_e=i.createTexture();i.bindTexture(I,_e),i.texParameteri(I,i.TEXTURE_MIN_FILTER,i.NEAREST),i.texParameteri(I,i.TEXTURE_MAG_FILTER,i.NEAREST);for(let Xe=0;Xe<ee;Xe++)I===i.TEXTURE_3D||I===i.TEXTURE_2D_ARRAY?i.texImage3D(se,0,i.RGBA,1,1,be,0,i.RGBA,i.UNSIGNED_BYTE,xe):i.texImage2D(se+Xe,0,i.RGBA,1,1,0,i.RGBA,i.UNSIGNED_BYTE,xe);return _e}let Ae={};Ae[i.TEXTURE_2D]=oe(i.TEXTURE_2D,i.TEXTURE_2D,1),Ae[i.TEXTURE_CUBE_MAP]=oe(i.TEXTURE_CUBE_MAP,i.TEXTURE_CUBE_MAP_POSITIVE_X,6),Ae[i.TEXTURE_2D_ARRAY]=oe(i.TEXTURE_2D_ARRAY,i.TEXTURE_2D_ARRAY,1,1),Ae[i.TEXTURE_3D]=oe(i.TEXTURE_3D,i.TEXTURE_3D,1,1),r.setClear(0,0,0,1),a.setClear(1),o.setClear(0),le(i.DEPTH_TEST),a.setFunc(as),ke(!1),ge(Xl),le(i.CULL_FACE),me(ki);function le(I){h[I]!==!0&&(i.enable(I),h[I]=!0)}function Fe(I){h[I]!==!1&&(i.disable(I),h[I]=!1)}function He(I,se){return d[I]!==se?(i.bindFramebuffer(I,se),d[I]=se,I===i.DRAW_FRAMEBUFFER&&(d[i.FRAMEBUFFER]=se),I===i.FRAMEBUFFER&&(d[i.DRAW_FRAMEBUFFER]=se),!0):!1}function ze(I,se){let ee=p,be=!1;if(I){ee=u.get(se),ee===void 0&&(ee=[],u.set(se,ee));let xe=I.textures;if(ee.length!==xe.length||ee[0]!==i.COLOR_ATTACHMENT0){for(let _e=0,Xe=xe.length;_e<Xe;_e++)ee[_e]=i.COLOR_ATTACHMENT0+_e;ee.length=xe.length,be=!0}}else ee[0]!==i.BACK&&(ee[0]=i.BACK,be=!0);be&&i.drawBuffers(ee)}function qe(I){return _!==I?(i.useProgram(I),_=I,!0):!1}let et={[Di]:i.FUNC_ADD,[Vh]:i.FUNC_SUBTRACT,[Gh]:i.FUNC_REVERSE_SUBTRACT};et[Hh]=i.MIN,et[Wh]=i.MAX;let ne={[Xh]:i.ZERO,[qh]:i.ONE,[Yh]:i.SRC_COLOR,[Jl]:i.SRC_ALPHA,[jh]:i.SRC_ALPHA_SATURATE,[Kh]:i.DST_COLOR,[Jh]:i.DST_ALPHA,[Zh]:i.ONE_MINUS_SRC_COLOR,[$l]:i.ONE_MINUS_SRC_ALPHA,[Qh]:i.ONE_MINUS_DST_COLOR,[$h]:i.ONE_MINUS_DST_ALPHA,[eu]:i.CONSTANT_COLOR,[tu]:i.ONE_MINUS_CONSTANT_COLOR,[nu]:i.CONSTANT_ALPHA,[iu]:i.ONE_MINUS_CONSTANT_ALPHA};function me(I,se,ee,be,xe,_e,Xe,at,pe,Ye){if(I===ki){g===!0&&(Fe(i.BLEND),g=!1);return}if(g===!1&&(le(i.BLEND),g=!0),I!==zh){if(I!==m||Ye!==P){if((S!==Di||b!==Di)&&(i.blendEquation(i.FUNC_ADD),S=Di,b=Di),Ye)switch(I){case ys:i.blendFuncSeparate(i.ONE,i.ONE_MINUS_SRC_ALPHA,i.ONE,i.ONE_MINUS_SRC_ALPHA);break;case ql:i.blendFunc(i.ONE,i.ONE);break;case Yl:i.blendFuncSeparate(i.ZERO,i.ONE_MINUS_SRC_COLOR,i.ZERO,i.ONE);break;case Zl:i.blendFuncSeparate(i.DST_COLOR,i.ONE_MINUS_SRC_ALPHA,i.ZERO,i.ONE);break;default:Ke("WebGLState: Invalid blending: ",I);break}else switch(I){case ys:i.blendFuncSeparate(i.SRC_ALPHA,i.ONE_MINUS_SRC_ALPHA,i.ONE,i.ONE_MINUS_SRC_ALPHA);break;case ql:i.blendFuncSeparate(i.SRC_ALPHA,i.ONE,i.ONE,i.ONE);break;case Yl:Ke("WebGLState: SubtractiveBlending requires material.premultipliedAlpha = true");break;case Zl:Ke("WebGLState: MultiplyBlending requires material.premultipliedAlpha = true");break;default:Ke("WebGLState: Invalid blending: ",I);break}A=null,M=null,E=null,x=null,w.set(0,0,0),U=0,m=I,P=Ye}return}xe=xe||se,_e=_e||ee,Xe=Xe||be,(se!==S||xe!==b)&&(i.blendEquationSeparate(et[se],et[xe]),S=se,b=xe),(ee!==A||be!==M||_e!==E||Xe!==x)&&(i.blendFuncSeparate(ne[ee],ne[be],ne[_e],ne[Xe]),A=ee,M=be,E=_e,x=Xe),(at.equals(w)===!1||pe!==U)&&(i.blendColor(at.r,at.g,at.b,pe),w.copy(at),U=pe),m=I,P=!1}function fe(I,se){I.side===Mn?Fe(i.CULL_FACE):le(i.CULL_FACE);let ee=I.side===an;se&&(ee=!ee),ke(ee),I.blending===ys&&I.transparent===!1?me(ki):me(I.blending,I.blendEquation,I.blendSrc,I.blendDst,I.blendEquationAlpha,I.blendSrcAlpha,I.blendDstAlpha,I.blendColor,I.blendAlpha,I.premultipliedAlpha),a.setFunc(I.depthFunc),a.setTest(I.depthTest),a.setMask(I.depthWrite),r.setMask(I.colorWrite);let be=I.stencilWrite;o.setTest(be),be&&(o.setMask(I.stencilWriteMask),o.setFunc(I.stencilFunc,I.stencilRef,I.stencilFuncMask),o.setOp(I.stencilFail,I.stencilZFail,I.stencilZPass)),Oe(I.polygonOffset,I.polygonOffsetFactor,I.polygonOffsetUnits),I.alphaToCoverage===!0?le(i.SAMPLE_ALPHA_TO_COVERAGE):Fe(i.SAMPLE_ALPHA_TO_COVERAGE)}function ke(I){R!==I&&(I?i.frontFace(i.CW):i.frontFace(i.CCW),R=I)}function ge(I){I!==Fh?(le(i.CULL_FACE),I!==O&&(I===Xl?i.cullFace(i.BACK):I===Oh?i.cullFace(i.FRONT):i.cullFace(i.FRONT_AND_BACK))):Fe(i.CULL_FACE),O=I}function $e(I){I!==W&&(q&&i.lineWidth(I),W=I)}function Oe(I,se,ee){I?(le(i.POLYGON_OFFSET_FILL),(C!==se||V!==ee)&&(C=se,V=ee,a.getReversed()&&(se=-se,ee=-ee),i.polygonOffset(se,ee))):Fe(i.POLYGON_OFFSET_FILL)}function ct(I){I?le(i.SCISSOR_TEST):Fe(i.SCISSOR_TEST)}function ut(I){I===void 0&&(I=i.TEXTURE0+Q-1),D!==I&&(i.activeTexture(I),D=I)}function xt(I,se,ee){ee===void 0&&(D===null?ee=i.TEXTURE0+Q-1:ee=D);let be=Y[ee];be===void 0&&(be={type:void 0,texture:void 0},Y[ee]=be),(be.type!==I||be.texture!==se)&&(D!==ee&&(i.activeTexture(ee),D=ee),i.bindTexture(I,se||Ae[I]),be.type=I,be.texture=se)}function k(){let I=Y[D];I!==void 0&&I.type!==void 0&&(i.bindTexture(I.type,null),I.type=void 0,I.texture=void 0)}function Ut(){try{i.compressedTexImage2D(...arguments)}catch(I){Ke("WebGLState:",I)}}function dt(){try{i.compressedTexImage3D(...arguments)}catch(I){Ke("WebGLState:",I)}}function Et(){try{i.texSubImage2D(...arguments)}catch(I){Ke("WebGLState:",I)}}function Se(){try{i.texSubImage3D(...arguments)}catch(I){Ke("WebGLState:",I)}}function kt(){try{i.compressedTexSubImage2D(...arguments)}catch(I){Ke("WebGLState:",I)}}function Ze(){try{i.compressedTexSubImage3D(...arguments)}catch(I){Ke("WebGLState:",I)}}function Qe(){try{i.texStorage2D(...arguments)}catch(I){Ke("WebGLState:",I)}}function T(){try{i.texStorage3D(...arguments)}catch(I){Ke("WebGLState:",I)}}function v(){try{i.texImage2D(...arguments)}catch(I){Ke("WebGLState:",I)}}function X(){try{i.texImage3D(...arguments)}catch(I){Ke("WebGLState:",I)}}function de(I){return f[I]!==void 0?f[I]:i.getParameter(I)}function re(I,se){f[I]!==se&&(i.pixelStorei(I,se),f[I]=se)}function ve(I){N.equals(I)===!1&&(i.scissor(I.x,I.y,I.z,I.w),N.copy(I))}function we(I){G.equals(I)===!1&&(i.viewport(I.x,I.y,I.z,I.w),G.copy(I))}function te(I,se){let ee=c.get(se);ee===void 0&&(ee=new WeakMap,c.set(se,ee));let be=ee.get(I);be===void 0&&(be=i.getUniformBlockIndex(se,I.name),i.uniformBlockBinding(se,be,be),ee.set(I,be))}function ie(I,se,ee){let xe=c.get(se).get(I);l[xe]!==ee&&(i.bindBufferBase(i.UNIFORM_BUFFER,xe,ee),l[xe]=ee)}function ye(){i.disable(i.BLEND),i.disable(i.CULL_FACE),i.disable(i.DEPTH_TEST),i.disable(i.POLYGON_OFFSET_FILL),i.disable(i.SCISSOR_TEST),i.disable(i.STENCIL_TEST),i.disable(i.SAMPLE_ALPHA_TO_COVERAGE),i.blendEquation(i.FUNC_ADD),i.blendFunc(i.ONE,i.ZERO),i.blendFuncSeparate(i.ONE,i.ZERO,i.ONE,i.ZERO),i.blendColor(0,0,0,0),i.colorMask(!0,!0,!0,!0),i.clearColor(0,0,0,0),i.depthMask(!0),i.depthFunc(i.LESS),a.setReversed(!1),i.clearDepth(1),i.stencilMask(4294967295),i.stencilFunc(i.ALWAYS,0,4294967295),i.stencilOp(i.KEEP,i.KEEP,i.KEEP),i.clearStencil(0),i.cullFace(i.BACK),i.frontFace(i.CCW),i.polygonOffset(0,0),i.activeTexture(i.TEXTURE0),i.bindFramebuffer(i.FRAMEBUFFER,null),i.bindFramebuffer(i.DRAW_FRAMEBUFFER,null),i.bindFramebuffer(i.READ_FRAMEBUFFER,null),i.useProgram(null),i.lineWidth(1),i.scissor(0,0,i.canvas.width,i.canvas.height),i.viewport(0,0,i.canvas.width,i.canvas.height),i.pixelStorei(i.PACK_ALIGNMENT,4),i.pixelStorei(i.UNPACK_ALIGNMENT,4),i.pixelStorei(i.UNPACK_FLIP_Y_WEBGL,!1),i.pixelStorei(i.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),i.pixelStorei(i.UNPACK_COLORSPACE_CONVERSION_WEBGL,i.BROWSER_DEFAULT_WEBGL),i.pixelStorei(i.PACK_ROW_LENGTH,0),i.pixelStorei(i.PACK_SKIP_PIXELS,0),i.pixelStorei(i.PACK_SKIP_ROWS,0),i.pixelStorei(i.UNPACK_ROW_LENGTH,0),i.pixelStorei(i.UNPACK_IMAGE_HEIGHT,0),i.pixelStorei(i.UNPACK_SKIP_PIXELS,0),i.pixelStorei(i.UNPACK_SKIP_ROWS,0),i.pixelStorei(i.UNPACK_SKIP_IMAGES,0),h={},f={},D=null,Y={},d={},l={},u=new WeakMap,p=[],_=null,g=!1,m=null,S=null,A=null,M=null,b=null,E=null,x=null,w=new tt(0,0,0),U=0,P=!1,R=null,O=null,W=null,C=null,V=null,N.set(0,0,i.canvas.width,i.canvas.height),G.set(0,0,i.canvas.width,i.canvas.height),r.reset(),a.reset(),o.reset()}return{buffers:{color:r,depth:a,stencil:o},enable:le,disable:Fe,bindFramebuffer:He,drawBuffers:ze,useProgram:qe,setBlending:me,setMaterial:fe,setFlipSided:ke,setCullFace:ge,setLineWidth:$e,setPolygonOffset:Oe,setScissorTest:ct,activeTexture:ut,bindTexture:xt,unbindTexture:k,compressedTexImage2D:Ut,compressedTexImage3D:dt,texImage2D:v,texImage3D:X,pixelStorei:re,getParameter:de,updateUBOMapping:te,uniformBlockBinding:ie,texStorage2D:Qe,texStorage3D:T,texSubImage2D:Et,texSubImage3D:Se,compressedTexSubImage2D:kt,compressedTexSubImage3D:Ze,scissor:ve,viewport:we,reset:ye}}function cv(i,e,t,n,s,r,a){let o=e.has("WEBGL_multisampled_render_to_texture")?e.get("WEBGL_multisampled_render_to_texture"):null,l=typeof navigator>"u"?!1:/OculusBrowser/g.test(navigator.userAgent),c=new Ce,h=new WeakMap,f=new Set,d,u=new WeakMap,p=new Set,_=new FinalizationRegistry(T=>p.delete(T)),g=!1;try{g=typeof OffscreenCanvas<"u"&&new OffscreenCanvas(1,1).getContext("2d")!==null}catch{}function m(T,v){return g?new OffscreenCanvas(T,v):Vs("canvas")}function S(T,v,X){let de=1,re=Qe(T);if((re.width>X||re.height>X)&&(de=X/Math.max(re.width,re.height)),de<1)if(typeof HTMLImageElement<"u"&&T instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&T instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&T instanceof ImageBitmap||typeof VideoFrame<"u"&&T instanceof VideoFrame){let ve=Math.floor(de*re.width),we=Math.floor(de*re.height);d===void 0&&(d=m(ve,we));let te=v?m(ve,we):d;return te.width=ve,te.height=we,te.getContext("2d").drawImage(T,0,0,ve,we),Je("WebGLRenderer: Texture has been resized from ("+re.width+"x"+re.height+") to ("+ve+"x"+we+")."),te}else return"data"in T&&Je("WebGLRenderer: Image in DataTexture is too big ("+re.width+"x"+re.height+")."),T;return T}function A(T){return T.generateMipmaps}function M(T){i.generateMipmap(T)}function b(T){return T.isWebGLCubeRenderTarget?i.TEXTURE_CUBE_MAP:T.isWebGL3DRenderTarget?i.TEXTURE_3D:T.isWebGLArrayRenderTarget||T.isCompressedArrayTexture?i.TEXTURE_2D_ARRAY:i.TEXTURE_2D}function E(T,v,X,de,re,ve=!1){if(T!==null){if(i[T]!==void 0)return i[T];Je("WebGLRenderer: Attempt to use non-existing WebGL internal format '"+T+"'")}let we;de&&(we=e.get("EXT_texture_norm16"),we||Je("WebGLRenderer: Unable to use normalized textures without EXT_texture_norm16 extension"));let te=v;if(v===i.RED&&(X===i.FLOAT&&(te=i.R32F),X===i.HALF_FLOAT&&(te=i.R16F),X===i.UNSIGNED_BYTE&&(te=i.R8),X===i.UNSIGNED_SHORT&&we&&(te=we.R16_EXT),X===i.SHORT&&we&&(te=we.R16_SNORM_EXT)),v===i.RED_INTEGER&&(X===i.UNSIGNED_BYTE&&(te=i.R8UI),X===i.UNSIGNED_SHORT&&(te=i.R16UI),X===i.UNSIGNED_INT&&(te=i.R32UI),X===i.BYTE&&(te=i.R8I),X===i.SHORT&&(te=i.R16I),X===i.INT&&(te=i.R32I)),v===i.RG&&(X===i.FLOAT&&(te=i.RG32F),X===i.HALF_FLOAT&&(te=i.RG16F),X===i.UNSIGNED_BYTE&&(te=i.RG8),X===i.UNSIGNED_SHORT&&we&&(te=we.RG16_EXT),X===i.SHORT&&we&&(te=we.RG16_SNORM_EXT)),v===i.RG_INTEGER&&(X===i.UNSIGNED_BYTE&&(te=i.RG8UI),X===i.UNSIGNED_SHORT&&(te=i.RG16UI),X===i.UNSIGNED_INT&&(te=i.RG32UI),X===i.BYTE&&(te=i.RG8I),X===i.SHORT&&(te=i.RG16I),X===i.INT&&(te=i.RG32I)),v===i.RGB_INTEGER&&(X===i.UNSIGNED_BYTE&&(te=i.RGB8UI),X===i.UNSIGNED_SHORT&&(te=i.RGB16UI),X===i.UNSIGNED_INT&&(te=i.RGB32UI),X===i.BYTE&&(te=i.RGB8I),X===i.SHORT&&(te=i.RGB16I),X===i.INT&&(te=i.RGB32I)),v===i.RGBA_INTEGER&&(X===i.UNSIGNED_BYTE&&(te=i.RGBA8UI),X===i.UNSIGNED_SHORT&&(te=i.RGBA16UI),X===i.UNSIGNED_INT&&(te=i.RGBA32UI),X===i.BYTE&&(te=i.RGBA8I),X===i.SHORT&&(te=i.RGBA16I),X===i.INT&&(te=i.RGBA32I)),v===i.RGB&&(X===i.UNSIGNED_SHORT&&we&&(te=we.RGB16_EXT),X===i.SHORT&&we&&(te=we.RGB16_SNORM_EXT),X===i.UNSIGNED_INT_5_9_9_9_REV&&(te=i.RGB9_E5),X===i.UNSIGNED_INT_10F_11F_11F_REV&&(te=i.R11F_G11F_B10F)),v===i.RGBA){let ie=ve?zs:gt.getTransfer(re);X===i.FLOAT&&(te=i.RGBA32F),X===i.HALF_FLOAT&&(te=i.RGBA16F),X===i.UNSIGNED_BYTE&&(te=ie===Mt?i.SRGB8_ALPHA8:i.RGBA8),X===i.UNSIGNED_SHORT&&we&&(te=we.RGBA16_EXT),X===i.SHORT&&we&&(te=we.RGBA16_SNORM_EXT),X===i.UNSIGNED_SHORT_4_4_4_4&&(te=i.RGBA4),X===i.UNSIGNED_SHORT_5_5_5_1&&(te=i.RGB5_A1)}return(te===i.R16F||te===i.R32F||te===i.RG16F||te===i.RG32F||te===i.RGBA16F||te===i.RGBA32F)&&e.get("EXT_color_buffer_float"),te}function x(T,v){let X;return T?v===null||v===Pn||v===Fi?X=i.DEPTH24_STENCIL8:v===In?X=i.DEPTH32F_STENCIL8:v===Ms&&(X=i.DEPTH24_STENCIL8,Je("DepthTexture: 16 bit depth attachment is not supported with stencil. Using 24-bit attachment.")):v===null||v===Pn||v===Fi?X=i.DEPTH_COMPONENT24:v===In?X=i.DEPTH_COMPONENT32F:v===Ms&&(X=i.DEPTH_COMPONENT16),X}function w(T,v){return A(T)===!0||T.isFramebufferTexture&&T.minFilter!==qt&&T.minFilter!==rn?Math.log2(Math.max(v.width,v.height))+1:T.mipmaps.length>0?T.mipmaps.length:T.isCompressedTexture&&Array.isArray(T.image)?v.mipmaps.length:1}function U(T){let v=new WeakRef(T);n.get(T).__ref=v,p.add(v),_.register(T,v,v)}function P(T){let v=n.get(T).__ref;v!==void 0&&(p.delete(v),_.unregister(v))}function R(T){W(T.target)}function O(T){C(T.target)}function W(T){T.removeEventListener("dispose",R),P(T),Q(T),T.isVideoTexture&&h.delete(T),T.isHTMLTexture&&f.delete(T)}function C(T){T.removeEventListener("dispose",O),P(T),ae(T)}function V(){for(let T of p){let v=T.deref();v!==void 0&&(v.isRenderTarget===!0?C(v):W(v))}p.clear(),f.clear()}function Q(T){let v=n.get(T);if(v.__webglInit===void 0)return;let X=T.source,de=u.get(X);if(de){let re=de[v.__cacheKey];re.usedTimes--,re.usedTimes===0&&q(T),Object.keys(de).length===0&&u.delete(X)}n.remove(T)}function q(T){let v=n.get(T);i.deleteTexture(v.__webglTexture);let X=T.source,de=u.get(X);delete de[v.__cacheKey],a.memory.textures--}function ae(T){let v=n.get(T);v.__depthDisposeCallback&&v.__depthDisposeCallback();let X=T.depthTexture;if(X&&X.renderTarget===T&&W(X),T.isWebGLCubeRenderTarget)for(let re=0;re<6;re++){if(Array.isArray(v.__webglFramebuffer[re]))for(let ve=0;ve<v.__webglFramebuffer[re].length;ve++)i.deleteFramebuffer(v.__webglFramebuffer[re][ve]);else i.deleteFramebuffer(v.__webglFramebuffer[re]);v.__webglDepthbuffer&&i.deleteRenderbuffer(v.__webglDepthbuffer[re])}else{if(Array.isArray(v.__webglFramebuffer))for(let re=0;re<v.__webglFramebuffer.length;re++)i.deleteFramebuffer(v.__webglFramebuffer[re]);else i.deleteFramebuffer(v.__webglFramebuffer);if(v.__webglDepthbuffer&&i.deleteRenderbuffer(v.__webglDepthbuffer),v.__webglMultisampledFramebuffer&&i.deleteFramebuffer(v.__webglMultisampledFramebuffer),v.__webglColorRenderbuffer)for(let re=0;re<v.__webglColorRenderbuffer.length;re++)v.__webglColorRenderbuffer[re]&&i.deleteRenderbuffer(v.__webglColorRenderbuffer[re]);v.__webglDepthRenderbuffer&&i.deleteRenderbuffer(v.__webglDepthRenderbuffer)}let de=T.textures;for(let re=0,ve=de.length;re<ve;re++){let we=n.get(de[re]);we.__webglTexture&&(i.deleteTexture(we.__webglTexture),a.memory.textures--),n.remove(de[re])}n.remove(T)}let J=0;function D(){J=0}function Y(){return J}function ue(T){J=T}function Le(){let T=J;return T>=s.maxTextures&&Je("WebGLTextures: Trying to use "+(T+1)+" texture units while this GPU supports only "+s.maxTextures),J+=1,T}function N(T){let v=[];return v.push(T.wrapS),v.push(T.wrapT),v.push(T.wrapR||0),v.push(T.magFilter),v.push(T.minFilter),v.push(T.anisotropy),v.push(T.internalFormat),v.push(T.format),v.push(T.type),v.push(T.generateMipmaps),v.push(T.mipmapsAutoUpdate),v.push(T.premultiplyAlpha),v.push(T.flipY),v.push(T.unpackAlignment),v.push(T.colorSpace),v.join()}function G(T,v){let X=n.get(T);if(T.isVideoTexture&&kt(T),T.isRenderTargetTexture===!1&&T.isExternalTexture!==!0&&T.version>0&&X.__version!==T.version){let de=T.image;if(de===null)Je("WebGLRenderer: Texture marked for update but no image data found.");else if(de.complete===!1)Je("WebGLRenderer: Texture marked for update but image is incomplete");else{fe(X,T,v);return}}else T.isExternalTexture&&(X.__webglTexture=T.sourceTexture?T.sourceTexture:null);t.bindTexture(i.TEXTURE_2D,X.__webglTexture,i.TEXTURE0+v)}function oe(T,v){let X=n.get(T);if(T.isRenderTargetTexture===!1&&T.version>0&&X.__version!==T.version){fe(X,T,v);return}else T.isExternalTexture&&(X.__webglTexture=T.sourceTexture?T.sourceTexture:null);t.bindTexture(i.TEXTURE_2D_ARRAY,X.__webglTexture,i.TEXTURE0+v)}function Ae(T,v){let X=n.get(T);if(T.isRenderTargetTexture===!1&&T.version>0&&X.__version!==T.version){fe(X,T,v);return}t.bindTexture(i.TEXTURE_3D,X.__webglTexture,i.TEXTURE0+v)}function le(T,v){let X=n.get(T);if(T.version>0&&X.__version!==T.version){ke(X,T,v);return}t.bindTexture(i.TEXTURE_CUBE_MAP,X.__webglTexture,i.TEXTURE0+v)}let Fe={[Ma]:i.REPEAT,[Dn]:i.CLAMP_TO_EDGE,[Sa]:i.MIRRORED_REPEAT},He={[qt]:i.NEAREST,[au]:i.NEAREST_MIPMAP_NEAREST,[vr]:i.NEAREST_MIPMAP_LINEAR,[rn]:i.LINEAR,[so]:i.LINEAR_MIPMAP_NEAREST,[ni]:i.LINEAR_MIPMAP_LINEAR},ze={[hu]:i.NEVER,[pc]:i.ALWAYS,[uu]:i.LESS,[dc]:i.LEQUAL,[du]:i.EQUAL,[fc]:i.GEQUAL,[fu]:i.GREATER,[pu]:i.NOTEQUAL};function qe(T,v){if(v.type===In&&e.has("OES_texture_float_linear")===!1&&(v.magFilter===rn||v.magFilter===so||v.magFilter===vr||v.magFilter===ni||v.minFilter===rn||v.minFilter===so||v.minFilter===vr||v.minFilter===ni)&&Je("WebGLRenderer: Unable to use linear filtering with floating point textures. OES_texture_float_linear not supported on this device."),i.texParameteri(T,i.TEXTURE_WRAP_S,Fe[v.wrapS]),i.texParameteri(T,i.TEXTURE_WRAP_T,Fe[v.wrapT]),(T===i.TEXTURE_3D||T===i.TEXTURE_2D_ARRAY)&&i.texParameteri(T,i.TEXTURE_WRAP_R,Fe[v.wrapR]),i.texParameteri(T,i.TEXTURE_MAG_FILTER,He[v.magFilter]),i.texParameteri(T,i.TEXTURE_MIN_FILTER,He[v.minFilter]),v.compareFunction&&(i.texParameteri(T,i.TEXTURE_COMPARE_MODE,i.COMPARE_REF_TO_TEXTURE),i.texParameteri(T,i.TEXTURE_COMPARE_FUNC,ze[v.compareFunction])),e.has("EXT_texture_filter_anisotropic")===!0){if(v.magFilter===qt||v.minFilter!==vr&&v.minFilter!==ni||v.type===In&&e.has("OES_texture_float_linear")===!1)return;if(v.anisotropy>1||n.get(v).__currentAnisotropy){let X=e.get("EXT_texture_filter_anisotropic");i.texParameterf(T,X.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(v.anisotropy,s.getMaxAnisotropy())),n.get(v).__currentAnisotropy=v.anisotropy}}}function et(T,v){let X=!1;T.__webglInit===void 0&&(T.__webglInit=!0,v.addEventListener("dispose",R),U(v));let de=v.source,re=u.get(de);re===void 0&&(re={},u.set(de,re));let ve=N(v);if(ve!==T.__cacheKey){re[ve]===void 0&&(re[ve]={texture:i.createTexture(),usedTimes:0},a.memory.textures++,X=!0),re[ve].usedTimes++;let we=re[T.__cacheKey];we!==void 0&&(re[T.__cacheKey].usedTimes--,we.usedTimes===0&&q(v)),T.__cacheKey=ve,T.__webglTexture=re[ve].texture}return X}function ne(T,v,X){return Math.floor(Math.floor(T/X)/v)}function me(T,v,X,de){let ve=T.updateRanges;if(ve.length===0)t.texSubImage2D(i.TEXTURE_2D,0,0,0,v.width,v.height,X,de,v.data);else{ve.sort((I,se)=>I.start-se.start);let we=0;for(let I=1;I<ve.length;I++){let se=ve[we],ee=ve[I],be=se.start+se.count,xe=ne(ee.start,v.width,4),_e=ne(se.start,v.width,4);ee.start<=be+1&&xe===_e&&ne(ee.start+ee.count-1,v.width,4)===xe?se.count=Math.max(se.count,ee.start+ee.count-se.start):(++we,ve[we]=ee)}ve.length=we+1;let te=t.getParameter(i.UNPACK_ROW_LENGTH),ie=t.getParameter(i.UNPACK_SKIP_PIXELS),ye=t.getParameter(i.UNPACK_SKIP_ROWS);t.pixelStorei(i.UNPACK_ROW_LENGTH,v.width);for(let I=0,se=ve.length;I<se;I++){let ee=ve[I],be=Math.floor(ee.start/4),xe=Math.ceil(ee.count/4),_e=be%v.width,Xe=Math.floor(be/v.width),at=xe,pe=1;t.pixelStorei(i.UNPACK_SKIP_PIXELS,_e),t.pixelStorei(i.UNPACK_SKIP_ROWS,Xe),t.texSubImage2D(i.TEXTURE_2D,0,_e,Xe,at,pe,X,de,v.data)}T.clearUpdateRanges(),t.pixelStorei(i.UNPACK_ROW_LENGTH,te),t.pixelStorei(i.UNPACK_SKIP_PIXELS,ie),t.pixelStorei(i.UNPACK_SKIP_ROWS,ye)}}function fe(T,v,X){let de=i.TEXTURE_2D;(v.isDataArrayTexture||v.isCompressedArrayTexture)&&(de=i.TEXTURE_2D_ARRAY),v.isData3DTexture&&(de=i.TEXTURE_3D);let re=et(T,v),ve=v.source;t.bindTexture(de,T.__webglTexture,i.TEXTURE0+X);let we=n.get(ve);if(ve.version!==we.__version||re===!0){if(t.activeTexture(i.TEXTURE0+X),(typeof ImageBitmap<"u"&&v.image instanceof ImageBitmap)===!1){let pe=gt.getPrimaries(gt.workingColorSpace),Ye=v.colorSpace===si?null:gt.getPrimaries(v.colorSpace),rt=v.colorSpace===si||pe===Ye?i.NONE:i.BROWSER_DEFAULT_WEBGL;t.pixelStorei(i.UNPACK_FLIP_Y_WEBGL,v.flipY),t.pixelStorei(i.UNPACK_PREMULTIPLY_ALPHA_WEBGL,v.premultiplyAlpha),t.pixelStorei(i.UNPACK_COLORSPACE_CONVERSION_WEBGL,rt)}t.pixelStorei(i.UNPACK_ALIGNMENT,v.unpackAlignment);let ie=S(v.image,!1,s.maxTextureSize);ie=Ze(v,ie);let ye=r.convert(v.format,v.colorSpace),I=r.convert(v.type),se=E(v.internalFormat,ye,I,v.normalized,v.colorSpace,v.isVideoTexture);qe(de,v);let ee,be=v.mipmaps,xe=v.isVideoTexture!==!0,_e=we.__version===void 0||re===!0,Xe=ve.dataReady,at=w(v,ie);if(v.isDepthTexture)se=x(v.format===ii,v.type),_e&&(xe?t.texStorage2D(i.TEXTURE_2D,1,se,ie.width,ie.height):t.texImage2D(i.TEXTURE_2D,0,se,ie.width,ie.height,0,ye,I,null));else if(v.isDataTexture)if(be.length>0){xe&&_e&&t.texStorage2D(i.TEXTURE_2D,at,se,be[0].width,be[0].height);for(let pe=0,Ye=be.length;pe<Ye;pe++)ee=be[pe],xe?Xe&&t.texSubImage2D(i.TEXTURE_2D,pe,0,0,ee.width,ee.height,ye,I,ee.data):t.texImage2D(i.TEXTURE_2D,pe,se,ee.width,ee.height,0,ye,I,ee.data);v.generateMipmaps=!1}else xe?(_e&&t.texStorage2D(i.TEXTURE_2D,at,se,ie.width,ie.height),Xe&&me(v,ie,ye,I)):t.texImage2D(i.TEXTURE_2D,0,se,ie.width,ie.height,0,ye,I,ie.data);else if(v.isCompressedTexture)if(v.isCompressedArrayTexture){xe&&_e&&t.texStorage3D(i.TEXTURE_2D_ARRAY,at,se,be[0].width,be[0].height,ie.depth);for(let pe=0,Ye=be.length;pe<Ye;pe++)if(ee=be[pe],v.format!==Ln)if(ye!==null)if(xe){if(Xe)if(v.layerUpdates.size>0){let rt=Mc(ee.width,ee.height,v.format,v.type);for(let Re of v.layerUpdates){let St=ee.data.subarray(Re*rt/ee.data.BYTES_PER_ELEMENT,(Re+1)*rt/ee.data.BYTES_PER_ELEMENT);t.compressedTexSubImage3D(i.TEXTURE_2D_ARRAY,pe,0,0,Re,ee.width,ee.height,1,ye,St)}}else t.compressedTexSubImage3D(i.TEXTURE_2D_ARRAY,pe,0,0,0,ee.width,ee.height,ie.depth,ye,ee.data)}else t.compressedTexImage3D(i.TEXTURE_2D_ARRAY,pe,se,ee.width,ee.height,ie.depth,0,ee.data,0,0);else Je("WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()");else xe?Xe&&t.texSubImage3D(i.TEXTURE_2D_ARRAY,pe,0,0,0,ee.width,ee.height,ie.depth,ye,I,ee.data):t.texImage3D(i.TEXTURE_2D_ARRAY,pe,se,ee.width,ee.height,ie.depth,0,ye,I,ee.data);v.layerUpdates.size>0&&v.clearLayerUpdates()}else{xe&&_e&&t.texStorage2D(i.TEXTURE_2D,at,se,be[0].width,be[0].height);for(let pe=0,Ye=be.length;pe<Ye;pe++)ee=be[pe],v.format!==Ln?ye!==null?xe?Xe&&t.compressedTexSubImage2D(i.TEXTURE_2D,pe,0,0,ee.width,ee.height,ye,ee.data):t.compressedTexImage2D(i.TEXTURE_2D,pe,se,ee.width,ee.height,0,ee.data):Je("WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()"):xe?Xe&&t.texSubImage2D(i.TEXTURE_2D,pe,0,0,ee.width,ee.height,ye,I,ee.data):t.texImage2D(i.TEXTURE_2D,pe,se,ee.width,ee.height,0,ye,I,ee.data)}else if(v.isDataArrayTexture)if(xe){if(_e&&t.texStorage3D(i.TEXTURE_2D_ARRAY,at,se,ie.width,ie.height,ie.depth),Xe)if(v.layerUpdates.size>0){let pe=Mc(ie.width,ie.height,v.format,v.type);for(let Ye of v.layerUpdates){let rt=ie.data.subarray(Ye*pe/ie.data.BYTES_PER_ELEMENT,(Ye+1)*pe/ie.data.BYTES_PER_ELEMENT);t.texSubImage3D(i.TEXTURE_2D_ARRAY,0,0,0,Ye,ie.width,ie.height,1,ye,I,rt)}v.clearLayerUpdates()}else t.texSubImage3D(i.TEXTURE_2D_ARRAY,0,0,0,0,ie.width,ie.height,ie.depth,ye,I,ie.data)}else t.texImage3D(i.TEXTURE_2D_ARRAY,0,se,ie.width,ie.height,ie.depth,0,ye,I,ie.data);else if(v.isData3DTexture)xe?(_e&&t.texStorage3D(i.TEXTURE_3D,at,se,ie.width,ie.height,ie.depth),Xe&&t.texSubImage3D(i.TEXTURE_3D,0,0,0,0,ie.width,ie.height,ie.depth,ye,I,ie.data)):t.texImage3D(i.TEXTURE_3D,0,se,ie.width,ie.height,ie.depth,0,ye,I,ie.data);else if(v.isFramebufferTexture){if(_e)if(xe)t.texStorage2D(i.TEXTURE_2D,at,se,ie.width,ie.height);else{let pe=ie.width,Ye=ie.height;for(let rt=0;rt<at;rt++)t.texImage2D(i.TEXTURE_2D,rt,se,pe,Ye,0,ye,I,null),pe>>=1,Ye>>=1}}else if(v.isHTMLTexture){if("texElementImage2D"in i){let pe=i.canvas;if(pe.hasAttribute("layoutsubtree")||pe.setAttribute("layoutsubtree","true"),ie.parentNode!==pe){pe.appendChild(ie),f.add(v),pe.onpaint=Ye=>{let rt=Ye.changedElements;for(let Re of f)rt.includes(Re.image)&&(Re.needsUpdate=!0)},pe.requestPaint();return}if(i.texElementImage2D.length===3)i.texElementImage2D(i.TEXTURE_2D,i.RGBA8,ie);else{let rt=i.RGBA,Re=i.RGBA,St=i.UNSIGNED_BYTE;i.texElementImage2D(i.TEXTURE_2D,0,rt,Re,St,ie)}i.texParameteri(i.TEXTURE_2D,i.TEXTURE_MIN_FILTER,i.LINEAR),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_WRAP_S,i.CLAMP_TO_EDGE),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_WRAP_T,i.CLAMP_TO_EDGE)}}else if(be.length>0){if(xe&&_e){let pe=Qe(be[0]);t.texStorage2D(i.TEXTURE_2D,at,se,pe.width,pe.height)}for(let pe=0,Ye=be.length;pe<Ye;pe++)ee=be[pe],xe?Xe&&t.texSubImage2D(i.TEXTURE_2D,pe,0,0,ye,I,ee):t.texImage2D(i.TEXTURE_2D,pe,se,ye,I,ee);v.generateMipmaps=!1}else if(xe){if(_e){let pe=Qe(ie);t.texStorage2D(i.TEXTURE_2D,at,se,pe.width,pe.height)}Xe&&t.texSubImage2D(i.TEXTURE_2D,0,0,0,ye,I,ie)}else t.texImage2D(i.TEXTURE_2D,0,se,ye,I,ie);A(v)&&v.mipmapsAutoUpdate===!0&&M(de),we.__version=ve.version,v.onUpdate&&v.onUpdate(v)}T.__version=v.version}function ke(T,v,X){if(v.image.length!==6)return;let de=et(T,v),re=v.source;t.bindTexture(i.TEXTURE_CUBE_MAP,T.__webglTexture,i.TEXTURE0+X);let ve=n.get(re);if(re.version!==ve.__version||de===!0){t.activeTexture(i.TEXTURE0+X);let we=gt.getPrimaries(gt.workingColorSpace),te=v.colorSpace===si?null:gt.getPrimaries(v.colorSpace),ie=v.colorSpace===si||we===te?i.NONE:i.BROWSER_DEFAULT_WEBGL;t.pixelStorei(i.UNPACK_FLIP_Y_WEBGL,v.flipY),t.pixelStorei(i.UNPACK_PREMULTIPLY_ALPHA_WEBGL,v.premultiplyAlpha),t.pixelStorei(i.UNPACK_ALIGNMENT,v.unpackAlignment),t.pixelStorei(i.UNPACK_COLORSPACE_CONVERSION_WEBGL,ie);let ye=v.isCompressedTexture||v.image[0].isCompressedTexture,I=v.image[0]&&v.image[0].isDataTexture,se=[];for(let Re=0;Re<6;Re++)!ye&&!I?se[Re]=S(v.image[Re],!0,s.maxCubemapSize):se[Re]=I?v.image[Re].image:v.image[Re],se[Re]=Ze(v,se[Re]);let ee=se[0],be=r.convert(v.format,v.colorSpace),xe=r.convert(v.type),_e=E(v.internalFormat,be,xe,v.normalized,v.colorSpace),Xe=v.isVideoTexture!==!0,at=ve.__version===void 0||de===!0,pe=re.dataReady,Ye=w(v,ee);qe(i.TEXTURE_CUBE_MAP,v);let rt;if(v.isDepthTexture){if(_e=x(v.format===ii,v.type),at)if(Xe)t.texStorage2D(i.TEXTURE_CUBE_MAP,1,_e,ee.width,ee.height);else for(let Re=0;Re<6;Re++)t.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+Re,0,_e,ee.width,ee.height,0,be,xe,null)}else if(ye){Xe&&at&&t.texStorage2D(i.TEXTURE_CUBE_MAP,Ye,_e,ee.width,ee.height);for(let Re=0;Re<6;Re++){rt=se[Re].mipmaps;for(let St=0;St<rt.length;St++){let Ht=rt[St];v.format!==Ln?be!==null?Xe?pe&&t.compressedTexSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+Re,St,0,0,Ht.width,Ht.height,be,Ht.data):t.compressedTexImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+Re,St,_e,Ht.width,Ht.height,0,Ht.data):Je("WebGLRenderer: Attempt to load unsupported compressed texture format in .setTextureCube()"):Xe?pe&&t.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+Re,St,0,0,Ht.width,Ht.height,be,xe,Ht.data):t.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+Re,St,_e,Ht.width,Ht.height,0,be,xe,Ht.data)}}}else{if(rt=v.mipmaps,Xe&&at){rt.length>0&&Ye++;let Re=Qe(se[0]);t.texStorage2D(i.TEXTURE_CUBE_MAP,Ye,_e,Re.width,Re.height)}for(let Re=0;Re<6;Re++)if(I){Xe?pe&&t.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+Re,0,0,0,se[Re].width,se[Re].height,be,xe,se[Re].data):t.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+Re,0,_e,se[Re].width,se[Re].height,0,be,xe,se[Re].data);for(let St=0;St<rt.length;St++){let ri=rt[St].image[Re].image;Xe?pe&&t.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+Re,St+1,0,0,ri.width,ri.height,be,xe,ri.data):t.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+Re,St+1,_e,ri.width,ri.height,0,be,xe,ri.data)}}else{Xe?pe&&t.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+Re,0,0,0,be,xe,se[Re]):t.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+Re,0,_e,be,xe,se[Re]);for(let St=0;St<rt.length;St++){let Ht=rt[St];Xe?pe&&t.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+Re,St+1,0,0,be,xe,Ht.image[Re]):t.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+Re,St+1,_e,be,xe,Ht.image[Re])}}}A(v)&&v.mipmapsAutoUpdate===!0&&M(i.TEXTURE_CUBE_MAP),ve.__version=re.version,v.onUpdate&&v.onUpdate(v)}T.__version=v.version}function ge(T,v,X,de,re,ve){let we=r.convert(X.format,X.colorSpace),te=r.convert(X.type),ie=E(X.internalFormat,we,te,X.normalized,X.colorSpace),ye=n.get(v),I=n.get(X);if(I.__renderTarget=v,!ye.__hasExternalTextures){let se=Math.max(1,v.width>>ve),ee=Math.max(1,v.height>>ve);re===i.TEXTURE_3D||re===i.TEXTURE_2D_ARRAY?t.texImage3D(re,ve,ie,se,ee,v.depth,0,we,te,null):t.texImage2D(re,ve,ie,se,ee,0,we,te,null)}t.bindFramebuffer(i.FRAMEBUFFER,T),Se(v)?o.framebufferTexture2DMultisampleEXT(i.FRAMEBUFFER,de,re,I.__webglTexture,0,Et(v)):(re===i.TEXTURE_2D||re>=i.TEXTURE_CUBE_MAP_POSITIVE_X&&re<=i.TEXTURE_CUBE_MAP_NEGATIVE_Z)&&i.framebufferTexture2D(i.FRAMEBUFFER,de,re,I.__webglTexture,ve),t.bindFramebuffer(i.FRAMEBUFFER,null)}function $e(T,v,X){if(i.bindRenderbuffer(i.RENDERBUFFER,T),v.depthBuffer){let de=v.depthTexture,re=de&&de.isDepthTexture?de.type:null,ve=x(v.stencilBuffer,re),we=v.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT;Se(v)?o.renderbufferStorageMultisampleEXT(i.RENDERBUFFER,Et(v),ve,v.width,v.height):X?i.renderbufferStorageMultisample(i.RENDERBUFFER,Et(v),ve,v.width,v.height):i.renderbufferStorage(i.RENDERBUFFER,ve,v.width,v.height),i.framebufferRenderbuffer(i.FRAMEBUFFER,we,i.RENDERBUFFER,T)}else{let de=v.textures;for(let re=0;re<de.length;re++){let ve=de[re],we=r.convert(ve.format,ve.colorSpace),te=r.convert(ve.type),ie=E(ve.internalFormat,we,te,ve.normalized,ve.colorSpace);Se(v)?o.renderbufferStorageMultisampleEXT(i.RENDERBUFFER,Et(v),ie,v.width,v.height):X?i.renderbufferStorageMultisample(i.RENDERBUFFER,Et(v),ie,v.width,v.height):i.renderbufferStorage(i.RENDERBUFFER,ie,v.width,v.height)}}i.bindRenderbuffer(i.RENDERBUFFER,null)}function Oe(T,v,X){let de=v.isWebGLCubeRenderTarget===!0;if(t.bindFramebuffer(i.FRAMEBUFFER,T),!(v.depthTexture&&v.depthTexture.isDepthTexture))throw new Error("THREE.WebGLTextures: renderTarget.depthTexture must be an instance of THREE.DepthTexture.");let re=n.get(v.depthTexture);re.__renderTarget=v;let ve=de?v.depthTexture.image[0]:v.depthTexture.image;(!re.__webglTexture||ve.width!==v.width||ve.height!==v.height)&&(ve.width=v.width,ve.height=v.height,v.depthTexture.needsUpdate=!0),de?le(v.depthTexture,0):G(v.depthTexture,0);let we=re.__webglTexture,te=Et(v),ie=de?i.TEXTURE_CUBE_MAP_POSITIVE_X+X:i.TEXTURE_2D,ye=v.depthTexture.format===ii?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT;if(v.depthTexture.format===jn)Se(v)?o.framebufferTexture2DMultisampleEXT(i.FRAMEBUFFER,ye,ie,we,0,te):i.framebufferTexture2D(i.FRAMEBUFFER,ye,ie,we,0);else if(v.depthTexture.format===ii)Se(v)?o.framebufferTexture2DMultisampleEXT(i.FRAMEBUFFER,ye,ie,we,0,te):i.framebufferTexture2D(i.FRAMEBUFFER,ye,ie,we,0);else throw new Error("THREE.WebGLTextures: Unknown depthTexture format.")}function ct(T){let v=n.get(T),X=T.isWebGLCubeRenderTarget===!0;if(v.__boundDepthTexture!==T.depthTexture){let de=T.depthTexture;if(v.__depthDisposeCallback&&v.__depthDisposeCallback(),de){let re=()=>{delete v.__boundDepthTexture,delete v.__depthDisposeCallback,de.removeEventListener("dispose",re)};de.addEventListener("dispose",re),v.__depthDisposeCallback=re}v.__boundDepthTexture=de}if(T.depthTexture&&!v.__autoAllocateDepthBuffer)if(X)for(let de=0;de<6;de++)Oe(v.__webglFramebuffer[de],T,de);else T.texture.mipmaps.length>0?Oe(v.__webglFramebuffer[0],T,0):Oe(v.__webglFramebuffer,T,0);else if(X){v.__webglDepthbuffer=[];for(let de=0;de<6;de++)if(t.bindFramebuffer(i.FRAMEBUFFER,v.__webglFramebuffer[de]),v.__webglDepthbuffer[de]===void 0)v.__webglDepthbuffer[de]=i.createRenderbuffer(),$e(v.__webglDepthbuffer[de],T,!1);else{let re=T.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT,ve=v.__webglDepthbuffer[de];i.bindRenderbuffer(i.RENDERBUFFER,ve),i.framebufferRenderbuffer(i.FRAMEBUFFER,re,i.RENDERBUFFER,ve)}}else if(T.texture.mipmaps.length>0?t.bindFramebuffer(i.FRAMEBUFFER,v.__webglFramebuffer[0]):t.bindFramebuffer(i.FRAMEBUFFER,v.__webglFramebuffer),v.__webglDepthbuffer===void 0)v.__webglDepthbuffer=i.createRenderbuffer(),$e(v.__webglDepthbuffer,T,!1);else{let re=T.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT,ve=v.__webglDepthbuffer;i.bindRenderbuffer(i.RENDERBUFFER,ve),i.framebufferRenderbuffer(i.FRAMEBUFFER,re,i.RENDERBUFFER,ve)}t.bindFramebuffer(i.FRAMEBUFFER,null)}function ut(T,v,X){let de=n.get(T);v!==void 0&&ge(de.__webglFramebuffer,T,T.texture,i.COLOR_ATTACHMENT0,i.TEXTURE_2D,0),X!==void 0&&ct(T)}function xt(T){let v=T.texture,X=n.get(T),de=n.get(v);T.addEventListener("dispose",O),U(T);let re=T.textures,ve=T.isWebGLCubeRenderTarget===!0,we=re.length>1;if(we||(de.__webglTexture===void 0&&(de.__webglTexture=i.createTexture()),de.__version=v.version,a.memory.textures++),ve){X.__webglFramebuffer=[];for(let te=0;te<6;te++)if(v.mipmaps.length>0){X.__webglFramebuffer[te]=[];for(let ie=0;ie<v.mipmaps.length;ie++)X.__webglFramebuffer[te][ie]=i.createFramebuffer()}else X.__webglFramebuffer[te]=i.createFramebuffer()}else{if(v.mipmaps.length>0){X.__webglFramebuffer=[];for(let te=0;te<v.mipmaps.length;te++)X.__webglFramebuffer[te]=i.createFramebuffer()}else X.__webglFramebuffer=i.createFramebuffer();if(we)for(let te=0,ie=re.length;te<ie;te++){let ye=n.get(re[te]);ye.__webglTexture===void 0&&(ye.__webglTexture=i.createTexture(),a.memory.textures++)}if(T.samples>0&&Se(T)===!1){X.__webglMultisampledFramebuffer=i.createFramebuffer(),X.__webglColorRenderbuffer=[],t.bindFramebuffer(i.FRAMEBUFFER,X.__webglMultisampledFramebuffer);for(let te=0;te<re.length;te++){let ie=re[te];X.__webglColorRenderbuffer[te]=i.createRenderbuffer(),i.bindRenderbuffer(i.RENDERBUFFER,X.__webglColorRenderbuffer[te]);let ye=r.convert(ie.format,ie.colorSpace),I=r.convert(ie.type),se=E(ie.internalFormat,ye,I,ie.normalized,ie.colorSpace,T.isXRRenderTarget===!0),ee=Et(T);i.renderbufferStorageMultisample(i.RENDERBUFFER,ee,se,T.width,T.height),i.framebufferRenderbuffer(i.FRAMEBUFFER,i.COLOR_ATTACHMENT0+te,i.RENDERBUFFER,X.__webglColorRenderbuffer[te])}i.bindRenderbuffer(i.RENDERBUFFER,null),T.depthBuffer&&(X.__webglDepthRenderbuffer=i.createRenderbuffer(),$e(X.__webglDepthRenderbuffer,T,!0)),t.bindFramebuffer(i.FRAMEBUFFER,null)}}if(ve){t.bindTexture(i.TEXTURE_CUBE_MAP,de.__webglTexture),qe(i.TEXTURE_CUBE_MAP,v);for(let te=0;te<6;te++)if(v.mipmaps.length>0)for(let ie=0;ie<v.mipmaps.length;ie++)ge(X.__webglFramebuffer[te][ie],T,v,i.COLOR_ATTACHMENT0,i.TEXTURE_CUBE_MAP_POSITIVE_X+te,ie);else ge(X.__webglFramebuffer[te],T,v,i.COLOR_ATTACHMENT0,i.TEXTURE_CUBE_MAP_POSITIVE_X+te,0);A(v)?M(i.TEXTURE_CUBE_MAP):v.mipmaps.length>0&&i.texParameteri(i.TEXTURE_CUBE_MAP,i.TEXTURE_MAX_LEVEL,v.mipmaps.length-1),t.unbindTexture()}else if(we){for(let te=0,ie=re.length;te<ie;te++){let ye=re[te],I=n.get(ye),se=i.TEXTURE_2D;(T.isWebGL3DRenderTarget||T.isWebGLArrayRenderTarget)&&(se=T.isWebGL3DRenderTarget?i.TEXTURE_3D:i.TEXTURE_2D_ARRAY),t.bindTexture(se,I.__webglTexture),qe(se,ye),ge(X.__webglFramebuffer,T,ye,i.COLOR_ATTACHMENT0+te,se,0),A(ye)&&M(se)}t.unbindTexture()}else{let te=i.TEXTURE_2D;if((T.isWebGL3DRenderTarget||T.isWebGLArrayRenderTarget)&&(te=T.isWebGL3DRenderTarget?i.TEXTURE_3D:i.TEXTURE_2D_ARRAY),t.bindTexture(te,de.__webglTexture),qe(te,v),v.mipmaps.length>0)for(let ie=0;ie<v.mipmaps.length;ie++)ge(X.__webglFramebuffer[ie],T,v,i.COLOR_ATTACHMENT0,te,ie);else ge(X.__webglFramebuffer,T,v,i.COLOR_ATTACHMENT0,te,0);A(v)?M(te):v.mipmaps.length>0&&i.texParameteri(te,i.TEXTURE_MAX_LEVEL,v.mipmaps.length-1),t.unbindTexture()}T.depthBuffer&&ct(T)}function k(T){let v=T.textures;for(let X=0,de=v.length;X<de;X++){let re=v[X];if(A(re)&&re.mipmapsAutoUpdate===!0){let ve=b(T),we=n.get(re).__webglTexture;t.bindTexture(ve,we),M(ve),t.unbindTexture()}}}let Ut=[];function dt(T){if(T.samples>0){if(Se(T)===!1){let v=T.textures,X=T.width,de=T.height,re=i.COLOR_BUFFER_BIT,ve=T.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT,we=n.get(T),te=v.length>1;if(te)for(let ye=0;ye<v.length;ye++)t.bindFramebuffer(i.FRAMEBUFFER,we.__webglMultisampledFramebuffer),i.framebufferRenderbuffer(i.FRAMEBUFFER,i.COLOR_ATTACHMENT0+ye,i.RENDERBUFFER,null),t.bindFramebuffer(i.FRAMEBUFFER,we.__webglFramebuffer),i.framebufferTexture2D(i.DRAW_FRAMEBUFFER,i.COLOR_ATTACHMENT0+ye,i.TEXTURE_2D,null,0);t.bindFramebuffer(i.READ_FRAMEBUFFER,we.__webglMultisampledFramebuffer),T.texture.mipmaps.length>0?t.bindFramebuffer(i.DRAW_FRAMEBUFFER,we.__webglFramebuffer[0]):t.bindFramebuffer(i.DRAW_FRAMEBUFFER,we.__webglFramebuffer);for(let ye=0;ye<v.length;ye++){if(T.resolveDepthBuffer&&(T.depthBuffer&&(re|=i.DEPTH_BUFFER_BIT),T.stencilBuffer&&T.resolveStencilBuffer&&(re|=i.STENCIL_BUFFER_BIT)),te){i.framebufferRenderbuffer(i.READ_FRAMEBUFFER,i.COLOR_ATTACHMENT0,i.RENDERBUFFER,we.__webglColorRenderbuffer[ye]);let I=n.get(v[ye]).__webglTexture;i.framebufferTexture2D(i.DRAW_FRAMEBUFFER,i.COLOR_ATTACHMENT0,i.TEXTURE_2D,I,0)}i.blitFramebuffer(0,0,X,de,0,0,X,de,re,i.NEAREST),l===!0&&(Ut.length=0,Ut.push(i.COLOR_ATTACHMENT0+ye),T.depthBuffer&&T.storeMultisampledDepthBuffer===!1&&Ut.push(ve),i.invalidateFramebuffer(i.READ_FRAMEBUFFER,Ut))}if(t.bindFramebuffer(i.READ_FRAMEBUFFER,null),t.bindFramebuffer(i.DRAW_FRAMEBUFFER,null),te)for(let ye=0;ye<v.length;ye++){t.bindFramebuffer(i.FRAMEBUFFER,we.__webglMultisampledFramebuffer),i.framebufferRenderbuffer(i.FRAMEBUFFER,i.COLOR_ATTACHMENT0+ye,i.RENDERBUFFER,we.__webglColorRenderbuffer[ye]);let I=n.get(v[ye]).__webglTexture;t.bindFramebuffer(i.FRAMEBUFFER,we.__webglFramebuffer),i.framebufferTexture2D(i.DRAW_FRAMEBUFFER,i.COLOR_ATTACHMENT0+ye,i.TEXTURE_2D,I,0)}t.bindFramebuffer(i.DRAW_FRAMEBUFFER,we.__webglMultisampledFramebuffer)}else if(T.depthBuffer&&T.storeMultisampledDepthBuffer===!1&&l){let v=T.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT;i.invalidateFramebuffer(i.DRAW_FRAMEBUFFER,[v])}}}function Et(T){return Math.min(s.maxSamples,T.samples)}function Se(T){let v=n.get(T);return T.samples>0&&e.has("WEBGL_multisampled_render_to_texture")===!0&&v.__useRenderToTexture!==!1}function kt(T){let v=a.render.frame;h.get(T)!==v&&(h.set(T,v),T.update())}function Ze(T,v){let X=T.colorSpace,de=T.format,re=T.type;return T.isCompressedTexture===!0||T.isVideoTexture===!0||X!==Bs&&X!==si&&(gt.getTransfer(X)===Mt?(de!==Ln||re!==cn)&&Je("WebGLTextures: sRGB encoded textures have to use RGBAFormat and UnsignedByteType."):Ke("WebGLTextures: Unsupported texture color space:",X)),v}function Qe(T){return typeof HTMLImageElement<"u"&&T instanceof HTMLImageElement?(c.width=T.naturalWidth||T.width,c.height=T.naturalHeight||T.height):typeof VideoFrame<"u"&&T instanceof VideoFrame?(c.width=T.displayWidth,c.height=T.displayHeight):(c.width=T.width,c.height=T.height),c}this.allocateTextureUnit=Le,this.resetTextureUnits=D,this.getTextureUnits=Y,this.setTextureUnits=ue,this.setTexture2D=G,this.setTexture2DArray=oe,this.setTexture3D=Ae,this.setTextureCube=le,this.rebindTextures=ut,this.setupRenderTarget=xt,this.updateRenderTargetMipmap=k,this.updateMultisampleRenderTarget=dt,this.setupDepthRenderbuffer=ct,this.setupFrameBufferTexture=ge,this.useMultisampledRTT=Se,this.dispose=V}function hv(i,e){function t(n,s=si){let r,a=gt.getTransfer(s);if(n===cn)return i.UNSIGNED_BYTE;if(n===ao)return i.UNSIGNED_SHORT_4_4_4_4;if(n===oo)return i.UNSIGNED_SHORT_5_5_5_1;if(n===oc)return i.UNSIGNED_INT_5_9_9_9_REV;if(n===lc)return i.UNSIGNED_INT_10F_11F_11F_REV;if(n===rc)return i.BYTE;if(n===ac)return i.SHORT;if(n===Ms)return i.UNSIGNED_SHORT;if(n===ro)return i.INT;if(n===Pn)return i.UNSIGNED_INT;if(n===In)return i.FLOAT;if(n===Nn)return i.HALF_FLOAT;if(n===cc)return i.ALPHA;if(n===hc)return i.RGB;if(n===Ln)return i.RGBA;if(n===jn)return i.DEPTH_COMPONENT;if(n===ii)return i.DEPTH_STENCIL;if(n===uc)return i.RED;if(n===lo)return i.RED_INTEGER;if(n===vi)return i.RG;if(n===co)return i.RG_INTEGER;if(n===ho)return i.RGBA_INTEGER;if(n===_r||n===yr||n===br||n===Mr)if(a===Mt)if(r=e.get("WEBGL_compressed_texture_s3tc_srgb"),r!==null){if(n===_r)return r.COMPRESSED_SRGB_S3TC_DXT1_EXT;if(n===yr)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT1_EXT;if(n===br)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT3_EXT;if(n===Mr)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT}else return null;else if(r=e.get("WEBGL_compressed_texture_s3tc"),r!==null){if(n===_r)return r.COMPRESSED_RGB_S3TC_DXT1_EXT;if(n===yr)return r.COMPRESSED_RGBA_S3TC_DXT1_EXT;if(n===br)return r.COMPRESSED_RGBA_S3TC_DXT3_EXT;if(n===Mr)return r.COMPRESSED_RGBA_S3TC_DXT5_EXT}else return null;if(n===uo||n===fo||n===po||n===mo)if(r=e.get("WEBGL_compressed_texture_pvrtc"),r!==null){if(n===uo)return r.COMPRESSED_RGB_PVRTC_4BPPV1_IMG;if(n===fo)return r.COMPRESSED_RGB_PVRTC_2BPPV1_IMG;if(n===po)return r.COMPRESSED_RGBA_PVRTC_4BPPV1_IMG;if(n===mo)return r.COMPRESSED_RGBA_PVRTC_2BPPV1_IMG}else return null;if(n===go||n===xo||n===vo||n===_o||n===yo||n===Sr||n===bo)if(r=e.get("WEBGL_compressed_texture_etc"),r!==null){if(n===go||n===xo)return a===Mt?r.COMPRESSED_SRGB8_ETC2:r.COMPRESSED_RGB8_ETC2;if(n===vo)return a===Mt?r.COMPRESSED_SRGB8_ALPHA8_ETC2_EAC:r.COMPRESSED_RGBA8_ETC2_EAC;if(n===_o)return r.COMPRESSED_R11_EAC;if(n===yo)return r.COMPRESSED_SIGNED_R11_EAC;if(n===Sr)return r.COMPRESSED_RG11_EAC;if(n===bo)return r.COMPRESSED_SIGNED_RG11_EAC}else return null;if(n===Mo||n===So||n===wo||n===Eo||n===Ao||n===To||n===Co||n===Ro||n===Po||n===Io||n===No||n===Lo||n===ko||n===Do)if(r=e.get("WEBGL_compressed_texture_astc"),r!==null){if(n===Mo)return a===Mt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR:r.COMPRESSED_RGBA_ASTC_4x4_KHR;if(n===So)return a===Mt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_5x4_KHR:r.COMPRESSED_RGBA_ASTC_5x4_KHR;if(n===wo)return a===Mt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_5x5_KHR:r.COMPRESSED_RGBA_ASTC_5x5_KHR;if(n===Eo)return a===Mt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_6x5_KHR:r.COMPRESSED_RGBA_ASTC_6x5_KHR;if(n===Ao)return a===Mt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_6x6_KHR:r.COMPRESSED_RGBA_ASTC_6x6_KHR;if(n===To)return a===Mt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x5_KHR:r.COMPRESSED_RGBA_ASTC_8x5_KHR;if(n===Co)return a===Mt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x6_KHR:r.COMPRESSED_RGBA_ASTC_8x6_KHR;if(n===Ro)return a===Mt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x8_KHR:r.COMPRESSED_RGBA_ASTC_8x8_KHR;if(n===Po)return a===Mt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x5_KHR:r.COMPRESSED_RGBA_ASTC_10x5_KHR;if(n===Io)return a===Mt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x6_KHR:r.COMPRESSED_RGBA_ASTC_10x6_KHR;if(n===No)return a===Mt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x8_KHR:r.COMPRESSED_RGBA_ASTC_10x8_KHR;if(n===Lo)return a===Mt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x10_KHR:r.COMPRESSED_RGBA_ASTC_10x10_KHR;if(n===ko)return a===Mt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_12x10_KHR:r.COMPRESSED_RGBA_ASTC_12x10_KHR;if(n===Do)return a===Mt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_12x12_KHR:r.COMPRESSED_RGBA_ASTC_12x12_KHR}else return null;if(n===Uo||n===Fo||n===Oo)if(r=e.get("EXT_texture_compression_bptc"),r!==null){if(n===Uo)return a===Mt?r.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT:r.COMPRESSED_RGBA_BPTC_UNORM_EXT;if(n===Fo)return r.COMPRESSED_RGB_BPTC_SIGNED_FLOAT_EXT;if(n===Oo)return r.COMPRESSED_RGB_BPTC_UNSIGNED_FLOAT_EXT}else return null;if(n===Bo||n===zo||n===wr||n===Vo)if(r=e.get("EXT_texture_compression_rgtc"),r!==null){if(n===Bo)return r.COMPRESSED_RED_RGTC1_EXT;if(n===zo)return r.COMPRESSED_SIGNED_RED_RGTC1_EXT;if(n===wr)return r.COMPRESSED_RED_GREEN_RGTC2_EXT;if(n===Vo)return r.COMPRESSED_SIGNED_RED_GREEN_RGTC2_EXT}else return null;return n===Fi?i.UNSIGNED_INT_24_8:i[n]!==void 0?i[n]:null}return{convert:t}}var uv=`
void main() {

	gl_Position = vec4( position, 1.0 );

}`,dv=`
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

}`,Ic=class{constructor(){this.texture=null,this.mesh=null,this.depthNear=0,this.depthFar=0}init(e,t){if(this.texture===null){let n=new $s(e.texture);(e.depthNear!==t.depthNear||e.depthFar!==t.depthFar)&&(this.depthNear=e.depthNear,this.depthFar=e.depthFar),this.texture=n}}getMesh(e){if(this.texture!==null&&this.mesh===null){let t=e.cameras[0].viewport,n=new zn({vertexShader:uv,fragmentShader:dv,uniforms:{depthColor:{value:this.texture},depthWidth:{value:t.z},depthHeight:{value:t.w}}});this.mesh=new gn(new lr(20,20),n)}return this.mesh}reset(){this.texture=null,this.mesh=null}getDepthTexture(){return this.texture}},Nc=class extends Fn{constructor(e,t){super();let n=this,s=null,r=1,a=null,o="local-floor",l=1,c=null,h=null,f=null,d=null,u=null,p=null,_=typeof XRWebGLBinding<"u",g=new Ic,m={},S=t.getContextAttributes(),A=null,M=null,b=[],E=[],x=new Ce,w=null,U=null,P=new sn;P.viewport=new Pt;let R=new sn;R.viewport=new Pt;let O=[P,R],W=new to,C=null,V=null;this.cameraAutoUpdate=!0,this.enabled=!1,this.isPresenting=!1,this.getController=function(N){let G=b[N];return G===void 0&&(G=new hs,b[N]=G),G.getTargetRaySpace()},this.getControllerGrip=function(N){let G=b[N];return G===void 0&&(G=new hs,b[N]=G),G.getGripSpace()},this.getHand=function(N){let G=b[N];return G===void 0&&(G=new hs,b[N]=G),G.getHandSpace()};function Q(N){let G=E.indexOf(N.inputSource);if(G===-1)return;let oe=b[G];oe!==void 0&&(oe.update(N.inputSource,N.frame,c||a),oe.dispatchEvent({type:N.type,data:N.inputSource}))}function q(){s.removeEventListener("select",Q),s.removeEventListener("selectstart",Q),s.removeEventListener("selectend",Q),s.removeEventListener("squeeze",Q),s.removeEventListener("squeezestart",Q),s.removeEventListener("squeezeend",Q),s.removeEventListener("end",q),s.removeEventListener("inputsourceschange",ae);for(let N=0;N<b.length;N++){let G=E[N];G!==null&&(E[N]=null,b[N].disconnect(G))}C=null,V=null,g.reset();for(let N in m)delete m[N];if(e.setRenderTarget(A),u=null,d=null,f=null,s=null,M=null,Le.stop(),n.isPresenting=!1,e.setPixelRatio(w),e.setSize(x.width,x.height,!1),U!==null){let N=U.camera;N.fov=U.fov,N.zoom=U.zoom,N.updateProjectionMatrix(),U=null}n.dispatchEvent({type:"sessionend"})}this.setFramebufferScaleFactor=function(N){r=N,n.isPresenting===!0&&Je("WebXRManager: Cannot change framebuffer scale while presenting.")},this.setReferenceSpaceType=function(N){o=N,n.isPresenting===!0&&Je("WebXRManager: Cannot change reference space type while presenting.")},this.getReferenceSpace=function(){return c||a},this.setReferenceSpace=function(N){c=N},this.getBaseLayer=function(){return d!==null?d:u},this.getBinding=function(){return f===null&&_&&(f=new XRWebGLBinding(s,t)),f},this.getFrame=function(){return p},this.getSession=function(){return s},this.setSession=async function(N){if(s=N,s!==null){if(A=e.getRenderTarget(),s.addEventListener("select",Q),s.addEventListener("selectstart",Q),s.addEventListener("selectend",Q),s.addEventListener("squeeze",Q),s.addEventListener("squeezestart",Q),s.addEventListener("squeezeend",Q),s.addEventListener("end",q),s.addEventListener("inputsourceschange",ae),S.xrCompatible!==!0&&await t.makeXRCompatible(),w=e.getPixelRatio(),e.getSize(x),_&&"createProjectionLayer"in XRWebGLBinding.prototype){let oe=null,Ae=null,le=null;S.depth&&(le=S.stencil?t.DEPTH24_STENCIL8:t.DEPTH_COMPONENT24,oe=S.stencil?ii:jn,Ae=S.stencil?Fi:Pn);let Fe={colorFormat:t.RGBA8,depthFormat:le,scaleFactor:r};f=this.getBinding(),d=f.createProjectionLayer(Fe),s.updateRenderState({layers:[d]}),e.setPixelRatio(1),e.setSize(d.textureWidth,d.textureHeight,!1),M=new pn(d.textureWidth,d.textureHeight,{format:Ln,type:cn,depthTexture:new ti(d.textureWidth,d.textureHeight,Ae,void 0,void 0,void 0,void 0,void 0,void 0,oe),stencilBuffer:S.stencil,colorSpace:e.outputColorSpace,samples:S.antialias?4:0,resolveDepthBuffer:d.ignoreDepthValues===!1,resolveStencilBuffer:d.ignoreDepthValues===!1,storeMultisampledDepthBuffer:d.ignoreDepthValues===!1,storeMultisampledStencilBuffer:d.ignoreDepthValues===!1})}else{let oe={antialias:S.antialias,alpha:!0,depth:S.depth,stencil:S.stencil,framebufferScaleFactor:r};u=new XRWebGLLayer(s,t,oe),s.updateRenderState({baseLayer:u}),e.setPixelRatio(1),e.setSize(u.framebufferWidth,u.framebufferHeight,!1),M=new pn(u.framebufferWidth,u.framebufferHeight,{format:Ln,type:cn,colorSpace:e.outputColorSpace,stencilBuffer:S.stencil,resolveDepthBuffer:u.ignoreDepthValues===!1,resolveStencilBuffer:u.ignoreDepthValues===!1,storeMultisampledDepthBuffer:u.ignoreDepthValues===!1,storeMultisampledStencilBuffer:u.ignoreDepthValues===!1})}M.isXRRenderTarget=!0,this.setFoveation(l),c=null,a=await s.requestReferenceSpace(o),Le.setContext(s),Le.start(),n.isPresenting=!0,n.dispatchEvent({type:"sessionstart"})}},this.getEnvironmentBlendMode=function(){if(s!==null)return s.environmentBlendMode},this.getDepthTexture=function(){return g.getDepthTexture()};function ae(N){for(let G=0;G<N.removed.length;G++){let oe=N.removed[G],Ae=E.indexOf(oe);Ae>=0&&(E[Ae]=null,b[Ae].disconnect(oe))}for(let G=0;G<N.added.length;G++){let oe=N.added[G],Ae=E.indexOf(oe);if(Ae===-1){for(let Fe=0;Fe<b.length;Fe++)if(Fe>=E.length){E.push(oe),Ae=Fe;break}else if(E[Fe]===null){E[Fe]=oe,Ae=Fe;break}if(Ae===-1)break}let le=b[Ae];le&&le.connect(oe)}}function J(N,G){G===null?N.matrixWorld.copy(N.matrix):N.matrixWorld.multiplyMatrices(G.matrixWorld,N.matrix),N.matrixWorldInverse.copy(N.matrixWorld).invert()}this.updateCamera=function(N){if(s===null)return;let G=N.near,oe=N.far;g.texture!==null&&(g.depthNear>0&&(G=g.depthNear),g.depthFar>0&&(oe=g.depthFar)),W.near=R.near=P.near=G,W.far=R.far=P.far=oe,(C!==W.near||V!==W.far)&&(s.updateRenderState({depthNear:W.near,depthFar:W.far}),C=W.near,V=W.far),W.layers.mask=N.layers.mask|6,P.layers.mask=W.layers.mask&-5,R.layers.mask=W.layers.mask&-3;let Ae=N.parent,le=W.cameras;J(W,Ae);for(let Fe=0;Fe<le.length;Fe++)J(le[Fe],Ae);W.projectionMatrix.copy(P.projectionMatrix),W.projectionMatrixInverse.copy(P.projectionMatrixInverse),U===null&&N.isPerspectiveCamera&&(U={camera:N,fov:N.fov,zoom:N.zoom}),D(N,W,Ae)};function D(N,G,oe){oe===null?N.matrix.copy(G.matrixWorld):(N.matrix.copy(oe.matrixWorld),N.matrix.invert(),N.matrix.multiply(G.matrixWorld)),N.matrix.decompose(N.position,N.quaternion,N.scale),N.updateMatrixWorld(!0),N.projectionMatrix.copy(G.projectionMatrix),N.projectionMatrixInverse.copy(G.projectionMatrixInverse),N.isPerspectiveCamera&&(N.fov=Ea*2*Math.atan(1/N.projectionMatrix.elements[5]),N.zoom=1)}this.getCamera=function(){return W},this.getFoveation=function(){if(!(d===null&&u===null))return l},this.setFoveation=function(N){l=N,d!==null&&(d.fixedFoveation=N),u!==null&&u.fixedFoveation!==void 0&&(u.fixedFoveation=N)},this.hasDepthSensing=function(){return g.texture!==null},this.getDepthSensingMesh=function(){return g.getMesh(W)},this.getCameraTexture=function(N){return m[N]};let Y=null;function ue(N,G){if(h=G.getViewerPose(c||a),p=G,h!==null){let oe=h.views;u!==null&&(e.setRenderTargetFramebuffer(M,u.framebuffer),e.setRenderTarget(M));let Ae=!1;oe.length!==W.cameras.length&&(W.cameras.length=0,Ae=!0);for(let ze=0;ze<oe.length;ze++){let qe=oe[ze],et=null;if(u!==null)et=u.getViewport(qe);else{let me=f.getViewSubImage(d,qe);et=me.viewport,ze===0&&(e.setRenderTargetTextures(M,me.colorTexture,me.depthStencilTexture),e.setRenderTarget(M))}let ne=O[ze];ne===void 0&&(ne=new sn,ne.layers.enable(ze),ne.viewport=new Pt,O[ze]=ne),ne.matrix.fromArray(qe.transform.matrix),ne.matrix.decompose(ne.position,ne.quaternion,ne.scale),ne.projectionMatrix.fromArray(qe.projectionMatrix),ne.projectionMatrixInverse.copy(ne.projectionMatrix).invert(),ne.viewport.set(et.x,et.y,et.width,et.height),ze===0&&(W.matrix.copy(ne.matrix),W.matrix.decompose(W.position,W.quaternion,W.scale)),Ae===!0&&W.cameras.push(ne)}let le=s.enabledFeatures;if(le&&le.includes("depth-sensing")&&s.depthUsage=="gpu-optimized"&&_){f=n.getBinding();let ze=f.getDepthInformation(oe[0]);ze&&ze.isValid&&ze.texture&&g.init(ze,s.renderState)}if(le&&le.includes("camera-access")&&_){e.state.unbindTexture(),f=n.getBinding();for(let ze=0;ze<oe.length;ze++){let qe=oe[ze].camera;if(qe){let et=m[qe];et||(et=new $s,m[qe]=et);let ne=f.getCameraImage(qe);et.sourceTexture=ne}}}}for(let oe=0;oe<b.length;oe++){let Ae=E[oe],le=b[oe];Ae!==null&&le!==void 0&&le.update(Ae,G,c||a)}Y&&Y(N,G),G.detectedPlanes&&n.dispatchEvent({type:"planesdetected",data:G}),p=null}let Le=new $u;Le.setAnimationLoop(ue),this.setAnimationLoop=function(N){Y=N},this.dispose=function(){}}},fv=new wt,ad=new je;ad.set(-1,0,0,0,1,0,0,0,1);function pv(i,e){function t(g,m){g.matrixAutoUpdate===!0&&g.updateMatrix(),m.value.copy(g.matrix)}function n(g,m){m.color.getRGB(g.fogColor.value,_c(i)),m.isFog?(g.fogNear.value=m.near,g.fogFar.value=m.far):m.isFogExp2&&(g.fogDensity.value=m.density)}function s(g,m,S,A,M){m.isNodeMaterial?m.uniformsNeedUpdate=!1:m.isMeshBasicMaterial?r(g,m):m.isMeshLambertMaterial?(r(g,m),m.envMap&&(g.envMapIntensity.value=m.envMapIntensity)):m.isMeshToonMaterial?(r(g,m),f(g,m)):m.isMeshPhongMaterial?(r(g,m),h(g,m),m.envMap&&(g.envMapIntensity.value=m.envMapIntensity)):m.isMeshStandardMaterial?(r(g,m),d(g,m),m.isMeshPhysicalMaterial&&u(g,m,M)):m.isMeshMatcapMaterial?(r(g,m),p(g,m)):m.isMeshDepthMaterial?r(g,m):m.isMeshDistanceMaterial?(r(g,m),_(g,m)):m.isMeshNormalMaterial?r(g,m):m.isLineBasicMaterial?(a(g,m),m.isLineDashedMaterial&&o(g,m)):m.isPointsMaterial?l(g,m,S,A):m.isSpriteMaterial?c(g,m):m.isShadowMaterial?(g.color.value.copy(m.color),g.opacity.value=m.opacity):m.isShaderMaterial&&(m.uniformsNeedUpdate=!1)}function r(g,m){g.opacity.value=m.opacity,m.color&&g.diffuse.value.copy(m.color),m.emissive&&g.emissive.value.copy(m.emissive).multiplyScalar(m.emissiveIntensity),m.map&&(g.map.value=m.map,t(m.map,g.mapTransform)),m.alphaMap&&(g.alphaMap.value=m.alphaMap,t(m.alphaMap,g.alphaMapTransform)),m.bumpMap&&(g.bumpMap.value=m.bumpMap,t(m.bumpMap,g.bumpMapTransform),g.bumpScale.value=m.bumpScale,m.side===an&&(g.bumpScale.value*=-1)),m.normalMap&&(g.normalMap.value=m.normalMap,t(m.normalMap,g.normalMapTransform),g.normalScale.value.copy(m.normalScale),m.side===an&&g.normalScale.value.negate()),m.displacementMap&&(g.displacementMap.value=m.displacementMap,t(m.displacementMap,g.displacementMapTransform),g.displacementScale.value=m.displacementScale,g.displacementBias.value=m.displacementBias),m.emissiveMap&&(g.emissiveMap.value=m.emissiveMap,t(m.emissiveMap,g.emissiveMapTransform)),m.specularMap&&(g.specularMap.value=m.specularMap,t(m.specularMap,g.specularMapTransform)),m.alphaTest>0&&(g.alphaTest.value=m.alphaTest);let S=e.get(m),A=S.envMap,M=S.envMapRotation;A&&(g.envMap.value=A,g.envMapRotation.value.setFromMatrix4(fv.makeRotationFromEuler(M)).transpose(),A.isCubeTexture&&A.isRenderTargetTexture===!1&&g.envMapRotation.value.premultiply(ad),g.reflectivity.value=m.reflectivity,g.ior.value=m.ior,g.refractionRatio.value=m.refractionRatio),m.lightMap&&(g.lightMap.value=m.lightMap,g.lightMapIntensity.value=m.lightMapIntensity,t(m.lightMap,g.lightMapTransform)),m.aoMap&&(g.aoMap.value=m.aoMap,g.aoMapIntensity.value=m.aoMapIntensity,t(m.aoMap,g.aoMapTransform))}function a(g,m){g.diffuse.value.copy(m.color),g.opacity.value=m.opacity,m.map&&(g.map.value=m.map,t(m.map,g.mapTransform))}function o(g,m){g.dashSize.value=m.dashSize,g.totalSize.value=m.dashSize+m.gapSize,g.scale.value=m.scale}function l(g,m,S,A){g.diffuse.value.copy(m.color),g.opacity.value=m.opacity,g.size.value=m.size*S,g.scale.value=A*.5,m.map&&(g.map.value=m.map,t(m.map,g.uvTransform)),m.alphaMap&&(g.alphaMap.value=m.alphaMap,t(m.alphaMap,g.alphaMapTransform)),m.alphaTest>0&&(g.alphaTest.value=m.alphaTest)}function c(g,m){g.diffuse.value.copy(m.color),g.opacity.value=m.opacity,g.rotation.value=m.rotation,m.map&&(g.map.value=m.map,t(m.map,g.mapTransform)),m.alphaMap&&(g.alphaMap.value=m.alphaMap,t(m.alphaMap,g.alphaMapTransform)),m.alphaTest>0&&(g.alphaTest.value=m.alphaTest)}function h(g,m){g.specular.value.copy(m.specular),g.shininess.value=Math.max(m.shininess,1e-4)}function f(g,m){m.gradientMap&&(g.gradientMap.value=m.gradientMap)}function d(g,m){g.metalness.value=m.metalness,m.metalnessMap&&(g.metalnessMap.value=m.metalnessMap,t(m.metalnessMap,g.metalnessMapTransform)),g.roughness.value=m.roughness,m.roughnessMap&&(g.roughnessMap.value=m.roughnessMap,t(m.roughnessMap,g.roughnessMapTransform)),m.envMap&&(g.envMapIntensity.value=m.envMapIntensity)}function u(g,m,S){g.ior.value=m.ior,m.diffuseRoughness>0&&(g.diffuseRoughness.value=m.diffuseRoughness,m.diffuseRoughnessMap&&(g.diffuseRoughnessMap.value=m.diffuseRoughnessMap,t(m.diffuseRoughnessMap,g.diffuseRoughnessMapTransform))),m.sheen>0&&(g.sheenColor.value.copy(m.sheenColor).multiplyScalar(m.sheen),g.sheenRoughness.value=m.sheenRoughness,m.sheenColorMap&&(g.sheenColorMap.value=m.sheenColorMap,t(m.sheenColorMap,g.sheenColorMapTransform)),m.sheenRoughnessMap&&(g.sheenRoughnessMap.value=m.sheenRoughnessMap,t(m.sheenRoughnessMap,g.sheenRoughnessMapTransform))),m.clearcoat>0&&(g.clearcoat.value=m.clearcoat,g.clearcoatRoughness.value=m.clearcoatRoughness,m.clearcoatMap&&(g.clearcoatMap.value=m.clearcoatMap,t(m.clearcoatMap,g.clearcoatMapTransform)),m.clearcoatRoughnessMap&&(g.clearcoatRoughnessMap.value=m.clearcoatRoughnessMap,t(m.clearcoatRoughnessMap,g.clearcoatRoughnessMapTransform)),m.clearcoatNormalMap&&(g.clearcoatNormalMap.value=m.clearcoatNormalMap,t(m.clearcoatNormalMap,g.clearcoatNormalMapTransform),g.clearcoatNormalScale.value.copy(m.clearcoatNormalScale),m.side===an&&g.clearcoatNormalScale.value.negate())),m.dispersion>0&&(g.dispersion.value=m.dispersion),m.retroreflectivity>0&&(g.retroreflectivity.value=m.retroreflectivity),m.iridescence>0&&(g.iridescence.value=m.iridescence,g.iridescenceIOR.value=m.iridescenceIOR,g.iridescenceThicknessMinimum.value=m.iridescenceThicknessMinimum,g.iridescenceThicknessMaximum.value=m.iridescenceThicknessMaximum,m.iridescenceMap&&(g.iridescenceMap.value=m.iridescenceMap,t(m.iridescenceMap,g.iridescenceMapTransform)),m.iridescenceThicknessMap&&(g.iridescenceThicknessMap.value=m.iridescenceThicknessMap,t(m.iridescenceThicknessMap,g.iridescenceThicknessMapTransform))),m.transmission>0&&(g.transmission.value=m.transmission,g.transmissionSamplerMap.value=S.texture,g.transmissionSamplerSize.value.set(S.width,S.height),m.transmissionMap&&(g.transmissionMap.value=m.transmissionMap,t(m.transmissionMap,g.transmissionMapTransform)),g.thickness.value=m.thickness,m.thicknessMap&&(g.thicknessMap.value=m.thicknessMap,t(m.thicknessMap,g.thicknessMapTransform)),g.attenuationDistance.value=m.attenuationDistance,g.attenuationColor.value.copy(m.attenuationColor)),m.anisotropy>0&&(g.anisotropyVector.value.set(m.anisotropy*Math.cos(m.anisotropyRotation),m.anisotropy*Math.sin(m.anisotropyRotation)),m.anisotropyMap&&(g.anisotropyMap.value=m.anisotropyMap,t(m.anisotropyMap,g.anisotropyMapTransform))),g.specularIntensity.value=m.specularIntensity,g.specularColor.value.copy(m.specularColor),m.specularColorMap&&(g.specularColorMap.value=m.specularColorMap,t(m.specularColorMap,g.specularColorMapTransform)),m.specularIntensityMap&&(g.specularIntensityMap.value=m.specularIntensityMap,t(m.specularIntensityMap,g.specularIntensityMapTransform))}function p(g,m){m.matcap&&(g.matcap.value=m.matcap)}function _(g,m){let S=e.get(m).light;g.referencePosition.value.setFromMatrixPosition(S.matrixWorld),g.nearDistance.value=S.shadow.camera.near,g.farDistance.value=S.shadow.camera.far}return{refreshFogUniforms:n,refreshMaterialUniforms:s}}function mv(i,e,t,n){let s={},r={};function a(S,A){let M=A.program;n.uniformBlockBinding(S,M,s[S.id])}function o(S,A){let M=s[S.id];M===void 0&&(p(S),M=l(S),s[S.id]=M,S.addEventListener("dispose",g));let b=A.program;n.updateUBOMapping(S,b);let E=e.render.frame;r[S.id]!==E&&(c(S),r[S.id]=E)}function l(S){let A=i.createBuffer(),M=S.__size,b=S.usage;return i.bindBuffer(i.UNIFORM_BUFFER,A),i.bufferData(i.UNIFORM_BUFFER,M,b),i.bindBuffer(i.UNIFORM_BUFFER,null),A}function c(S){let A=s[S.id],M=S.uniforms,b=S.__cache;i.bindBuffer(i.UNIFORM_BUFFER,A);for(let E=0,x=M.length;E<x;E++){let w=M[E];if(Array.isArray(w))for(let U=0,P=w.length;U<P;U++)h(w[U],E,U,b);else h(w,E,0,b)}i.bindBuffer(i.UNIFORM_BUFFER,null)}function h(S,A,M,b){if(d(S,A,M,b)===!0){let E=S.__offset,x=S.value;if(Array.isArray(x)){let w=0;for(let U=0;U<x.length;U++){let P=x[U],R=_(P,!0);f(P,S.__data,w),w+=R.storage/Float32Array.BYTES_PER_ELEMENT}}else f(x,S.__data,0);i.bufferSubData(i.UNIFORM_BUFFER,E,S.__data)}}function f(S,A,M){typeof S=="number"||typeof S=="boolean"?A[M]=S:S.isMatrix3?(A[M]=S.elements[0],A[M+1]=S.elements[1],A[M+2]=S.elements[2],A[M+3]=0,A[M+4]=S.elements[3],A[M+5]=S.elements[4],A[M+6]=S.elements[5],A[M+7]=0,A[M+8]=S.elements[6],A[M+9]=S.elements[7],A[M+10]=S.elements[8],A[M+11]=0):ArrayBuffer.isView(S)?A.set(S.subarray(0,A.length-M),M):S.toArray(A,M)}function d(S,A,M,b){let E=S.value,x=A+"_"+M;if(Array.isArray(E)){b[x]===void 0&&(b[x]=[]);let w=b[x],U=!1;for(let P=0;P<E.length;P++)u(E[P],w,P)===!0&&(U=!0);return U}return u(E,b,x)}function u(S,A,M){if(A[M]===void 0)return typeof S=="number"||typeof S=="boolean"?A[M]=S:ArrayBuffer.isView(S)?A[M]=S.slice():A[M]=S.clone(),!0;{let b=A[M];if(typeof S=="number"||typeof S=="boolean"){if(b!==S)return A[M]=S,!0}else{if(ArrayBuffer.isView(S))return!0;if(b.equals(S)===!1)return b.copy(S),!0}}return!1}function p(S){let A=S.uniforms,M=0,b=16;for(let x=0,w=A.length;x<w;x++){let U=Array.isArray(A[x])?A[x]:[A[x]];for(let P=0,R=U.length;P<R;P++){let O=U[P],W=Array.isArray(O.value)?O.value:[O.value],C=Array.isArray(A[x])||Array.isArray(O.value),V=M;for(let q=0,ae=W.length;q<ae;q++){let J=W[q],D=_(J,C),Y=M%b,ue=Y%D.boundary,Le=Y+ue;M+=ue,Le!==0&&b-Le<D.storage&&(M+=b-Le),q===0&&(V=M),M+=D.storage}let Q=O.type==="int"?Int32Array:O.type==="uint"?Uint32Array:Float32Array;O.__data=new Q((M-V)/Float32Array.BYTES_PER_ELEMENT),O.__offset=V}}let E=M%b;return E>0&&(M+=b-E),S.__size=M,S.__cache={},this}function _(S,A){let M={boundary:0,storage:0};return typeof S=="number"||typeof S=="boolean"?(M.boundary=4,M.storage=4):S.isVector2?(M.boundary=8,M.storage=8):S.isVector3||S.isColor?(M.boundary=16,M.storage=12):S.isVector4?(M.boundary=16,M.storage=16):S.isMatrix3?(M.boundary=16,M.storage=48):S.isMatrix4?(M.boundary=16,M.storage=64):S.isTexture?Je("WebGLRenderer: Texture samplers can not be part of an uniforms group."):ArrayBuffer.isView(S)?(M.boundary=16,M.storage=S.byteLength):Je("WebGLRenderer: Unsupported uniform value type.",S),A===!0&&(M.boundary=16,M.storage=Math.ceil(M.storage/16)*16),M}function g(S){let A=S.target;A.removeEventListener("dispose",g),i.deleteBuffer(s[A.id]),delete s[A.id],delete r[A.id]}function m(){for(let S in s)i.deleteBuffer(s[S]);s={},r={}}return{bind:a,update:o,dispose:m}}var gv=new Uint16Array([12469,15057,12620,14925,13266,14620,13807,14376,14323,13990,14545,13625,14713,13328,14840,12882,14931,12528,14996,12233,15039,11829,15066,11525,15080,11295,15085,10976,15082,10705,15073,10495,13880,14564,13898,14542,13977,14430,14158,14124,14393,13732,14556,13410,14702,12996,14814,12596,14891,12291,14937,11834,14957,11489,14958,11194,14943,10803,14921,10506,14893,10278,14858,9960,14484,14039,14487,14025,14499,13941,14524,13740,14574,13468,14654,13106,14743,12678,14818,12344,14867,11893,14889,11509,14893,11180,14881,10751,14852,10428,14812,10128,14765,9754,14712,9466,14764,13480,14764,13475,14766,13440,14766,13347,14769,13070,14786,12713,14816,12387,14844,11957,14860,11549,14868,11215,14855,10751,14825,10403,14782,10044,14729,9651,14666,9352,14599,9029,14967,12835,14966,12831,14963,12804,14954,12723,14936,12564,14917,12347,14900,11958,14886,11569,14878,11247,14859,10765,14828,10401,14784,10011,14727,9600,14660,9289,14586,8893,14508,8533,15111,12234,15110,12234,15104,12216,15092,12156,15067,12010,15028,11776,14981,11500,14942,11205,14902,10752,14861,10393,14812,9991,14752,9570,14682,9252,14603,8808,14519,8445,14431,8145,15209,11449,15208,11451,15202,11451,15190,11438,15163,11384,15117,11274,15055,10979,14994,10648,14932,10343,14871,9936,14803,9532,14729,9218,14645,8742,14556,8381,14461,8020,14365,7603,15273,10603,15272,10607,15267,10619,15256,10631,15231,10614,15182,10535,15118,10389,15042,10167,14963,9787,14883,9447,14800,9115,14710,8665,14615,8318,14514,7911,14411,7507,14279,7198,15314,9675,15313,9683,15309,9712,15298,9759,15277,9797,15229,9773,15166,9668,15084,9487,14995,9274,14898,8910,14800,8539,14697,8234,14590,7790,14479,7409,14367,7067,14178,6621,15337,8619,15337,8631,15333,8677,15325,8769,15305,8871,15264,8940,15202,8909,15119,8775,15022,8565,14916,8328,14804,8009,14688,7614,14569,7287,14448,6888,14321,6483,14088,6171,15350,7402,15350,7419,15347,7480,15340,7613,15322,7804,15287,7973,15229,8057,15148,8012,15046,7846,14933,7611,14810,7357,14682,7069,14552,6656,14421,6316,14251,5948,14007,5528,15356,5942,15356,5977,15353,6119,15348,6294,15332,6551,15302,6824,15249,7044,15171,7122,15070,7050,14949,6861,14818,6611,14679,6349,14538,6067,14398,5651,14189,5311,13935,4958,15359,4123,15359,4153,15356,4296,15353,4646,15338,5160,15311,5508,15263,5829,15188,6042,15088,6094,14966,6001,14826,5796,14678,5543,14527,5287,14377,4985,14133,4586,13869,4257,15360,1563,15360,1642,15358,2076,15354,2636,15341,3350,15317,4019,15273,4429,15203,4732,15105,4911,14981,4932,14836,4818,14679,4621,14517,4386,14359,4156,14083,3795,13808,3437,15360,122,15360,137,15358,285,15355,636,15344,1274,15322,2177,15281,2765,15215,3223,15120,3451,14995,3569,14846,3567,14681,3466,14511,3305,14344,3121,14037,2800,13753,2467,15360,0,15360,1,15359,21,15355,89,15346,253,15325,479,15287,796,15225,1148,15133,1492,15008,1749,14856,1882,14685,1886,14506,1783,14324,1608,13996,1398,13702,1183]),Gn=null;function xv(){return Gn===null&&(Gn=new Pa(gv,16,16,vi,Nn),Gn.name="DFG_LUT",Gn.minFilter=rn,Gn.magFilter=rn,Gn.wrapS=Dn,Gn.wrapT=Dn,Gn.generateMipmaps=!1,Gn.needsUpdate=!0),Gn}var qo=class{constructor(e={}){let{canvas:t=gu(),context:n=null,depth:s=!0,stencil:r=!1,alpha:a=!1,antialias:o=!1,premultipliedAlpha:l=!0,preserveDrawingBuffer:c=!1,powerPreference:h="default",failIfMajorPerformanceCaveat:f=!1,reversedDepthBuffer:d=!1,outputBufferType:u=cn}=e;this.isWebGLRenderer=!0;let p;if(n!==null){if(typeof WebGLRenderingContext<"u"&&n instanceof WebGLRenderingContext)throw new Error("THREE.WebGLRenderer: WebGL 1 is not supported since r163.");p=n.getContextAttributes().alpha}else p=a;let _=u,g=new Set([ho,co,lo]),m=new Set([cn,Pn,Ms,Fi,ao,oo]),S=new Uint32Array(4),A=new Int32Array(4),M={textures:[],min:[],max:[],resolution:[]},b=null,E=null,x=[],w=[],U=null;this.domElement=t,this.debug={checkShaderErrors:!0,diagnostics:{keywords:!1},onShaderError:null},this.autoClear=!0,this.autoClearColor=!0,this.autoClearDepth=!0,this.autoClearStencil=!0,this.sortObjects=!0,this.clippingPlanes=[],this.localClippingEnabled=!1,this.toneMapping=Vn,this.toneMappingExposure=1,this.transmissionResolutionScale=1;let P=this,R=!1,O=null,W=null,C=null,V=null;this._outputColorSpace=nn;let Q=0,q=0,ae=null,J=-1,D=null,Y=new Pt,ue=new Pt,Le=null,N=new tt(0),G=0,oe=t.width,Ae=t.height,le=1,Fe=null,He=null,ze=new Pt(0,0,oe,Ae),qe=new Pt(0,0,oe,Ae),et=!1,ne=new fi,me=new Ia,fe=!1,ke=!1,ge=new wt,$e=new F,Oe=new Pt,ct={background:null,fog:null,environment:null,overrideMaterial:null,isScene:!0},ut=!1;function xt(){return ae===null?le:1}let k=n;function Ut(y,L){return t.getContext(y,L)}let dt,Et,Se,kt,Ze,Qe,T,v,X,de,re,ve,we,te,ie,ye,I,se,ee,be,xe,_e,Xe;try{let y={alpha:!0,depth:s,stencil:r,antialias:o,premultipliedAlpha:l,preserveDrawingBuffer:c,powerPreference:h,failIfMajorPerformanceCaveat:f};if("setAttribute"in t&&t.setAttribute("data-engine",`three.js r${"187"}`),t.addEventListener("webglcontextlost",Ye,!1),t.addEventListener("webglcontextrestored",rt,!1),t.addEventListener("webglcontextcreationerror",Re,!1),k===null){let L="webgl2";if(k=Ut(L,y),k===null)throw Ut(L)?new Error("THREE.WebGLRenderer: Error creating WebGL context with your selected attributes."):new Error("THREE.WebGLRenderer: Error creating WebGL context.")}at()}catch(y){throw t.removeEventListener("webglcontextlost",Ye,!1),t.removeEventListener("webglcontextrestored",rt,!1),t.removeEventListener("webglcontextcreationerror",Re,!1),Ke("WebGLRenderer: "+y.message),y}function at(){dt=new C0(k),dt.init(),xe=new hv(k,dt),Et=new x0(k,dt,e,xe),Se=new lv(k,dt),Et.reversedDepthBuffer&&d&&Se.buffers.depth.setReversed(!0),W=k.createFramebuffer(),C=k.createFramebuffer(),V=k.createFramebuffer(),kt=new I0(k),Ze=new Zx,Qe=new cv(k,dt,Se,Ze,Et,xe,kt),T=new T0(P),v=new Lp(k),_e=new m0(k,v),X=new R0(k,v,kt,_e),de=new L0(k,X,v,_e,kt),se=new N0(k,Et,Qe),ie=new v0(Ze),re=new Yx(P,T,dt,Et,_e,ie),ve=new pv(P,Ze),we=new $x,te=new nv(dt),I=new p0(P,T,Se,de,p,l),ye=new ov(P,de,Et),Xe=new mv(k,kt,Et,Se),ee=new g0(k,dt,kt),be=new P0(k,dt,kt),kt.programs=re.programs,P.capabilities=Et,P.extensions=dt,P.properties=Ze,P.renderLists=we,P.shadowMap=ye,P.state=Se,P.info=kt}_!==cn&&(U=new D0(_,t.width,t.height,o,s,r));let pe=new Nc(P,k);this.xr=pe,this.getContext=function(){return k},this.getContextAttributes=function(){return k.getContextAttributes()},this.forceContextLoss=function(){let y=dt.get("WEBGL_lose_context");y&&y.loseContext()},this.forceContextRestore=function(){let y=dt.get("WEBGL_lose_context");y&&y.restoreContext()},this.getPixelRatio=function(){return le},this.setPixelRatio=function(y){y!==void 0&&(le=y,this.setSize(oe,Ae,!1))},this.getSize=function(y){return y.set(oe,Ae)},this.setSize=function(y,L,j=!0){if(pe.isPresenting){Je("WebGLRenderer: Can't change size while VR device is presenting.");return}oe=y,Ae=L,t.width=Math.floor(y*le),t.height=Math.floor(L*le),j===!0&&(t.style.width=y+"px",t.style.height=L+"px"),U!==null&&U.setSize(t.width,t.height),this.setViewport(0,0,y,L)},this.getDrawingBufferSize=function(y){return y.set(oe*le,Ae*le).floor()},this.setDrawingBufferSize=function(y,L,j){oe=y,Ae=L,le=j,t.width=Math.floor(y*j),t.height=Math.floor(L*j),this.setViewport(0,0,y,L)},this.setEffects=function(y){if(_===cn){Ke("WebGLRenderer: setEffects() requires outputBufferType set to HalfFloatType or FloatType.");return}if(y){for(let L=0;L<y.length;L++)if(y[L].isOutputPass===!0){Je("WebGLRenderer: OutputPass is not needed in setEffects(). Tone mapping and color space conversion are applied automatically.");break}}U.setEffects(y||[])},this.getCurrentViewport=function(y){return y.copy(Y)},this.getViewport=function(y){return y.copy(ze)},this.setViewport=function(y,L,j,H){y.isVector4?ze.set(y.x,y.y,y.z,y.w):ze.set(y,L,j,H),Se.viewport(Y.copy(ze).multiplyScalar(xt()).round())},this.getScissor=function(y){return y.copy(qe)},this.setScissor=function(y,L,j,H){y.isVector4?qe.set(y.x,y.y,y.z,y.w):qe.set(y,L,j,H),Se.scissor(ue.copy(qe).multiplyScalar(xt()).round())},this.getScissorTest=function(){return et},this.setScissorTest=function(y){Se.setScissorTest(et=y)},this.setOpaqueSort=function(y){Fe=y},this.setTransparentSort=function(y){He=y},this.getClearColor=function(y){return y.copy(I.getClearColor())},this.setClearColor=function(){I.setClearColor(...arguments)},this.getClearAlpha=function(){return I.getClearAlpha()},this.setClearAlpha=function(){I.setClearAlpha(...arguments)},this.clear=function(y=!0,L=!0,j=!0){let H=0;if(y){let Z=!1;if(ae!==null){let Ee=ae.texture.format;Z=g.has(Ee)}if(Z){let Ee=ae.texture.type,Be=m.has(Ee),Me=I.getClearColor(),Ue=I.getClearAlpha(),We=Me.r,nt=Me.g,pt=Me.b;Be?(S[0]=We,S[1]=nt,S[2]=pt,S[3]=Ue,k.clearBufferuiv(k.COLOR,0,S)):(A[0]=We,A[1]=nt,A[2]=pt,A[3]=Ue,k.clearBufferiv(k.COLOR,0,A))}else H|=k.COLOR_BUFFER_BIT}L&&(H|=k.DEPTH_BUFFER_BIT,this.state.buffers.depth.setMask(!0)),j&&(H|=k.STENCIL_BUFFER_BIT,this.state.buffers.stencil.setMask(4294967295)),H!==0&&k.clear(H)},this.clearColor=function(){this.clear(!0,!1,!1)},this.clearDepth=function(){this.clear(!1,!0,!1)},this.clearStencil=function(){this.clear(!1,!1,!0)},this.setNodesHandler=function(y){y.setRenderer(this),O=y},this.dispose=function(){t.removeEventListener("webglcontextlost",Ye,!1),t.removeEventListener("webglcontextrestored",rt,!1),t.removeEventListener("webglcontextcreationerror",Re,!1),I.dispose(),we.dispose(),te.dispose(),Qe.dispose(),Ze.dispose(),T.dispose(),de.dispose(),X.dispose(),_e.dispose(),Xe.dispose(),re.dispose(),pe.dispose(),pe.removeEventListener("sessionstart",Uc),pe.removeEventListener("sessionend",Fc),yi.stop()};function Ye(y){y.preventDefault(),gc("WebGLRenderer: Context Lost."),R=!0}function rt(){gc("WebGLRenderer: Context Restored."),R=!1;let y=kt.autoReset,L=ye.enabled,j=ye.autoUpdate,H=ye.needsUpdate,Z=ye.type;at(),kt.autoReset=y,ye.enabled=L,ye.autoUpdate=j,ye.needsUpdate=H,ye.type=Z}function Re(y){Ke("WebGLRenderer: A WebGL context could not be created. Reason: ",y.statusMessage)}function St(y){let L=y.target;L.removeEventListener("dispose",St),Ht(L)}function Ht(y){ri(y),Ze.remove(y)}function ri(y){let L=Ze.get(y).programs;L!==void 0&&(L.forEach(function(j){re.releaseProgram(j)}),y.isShaderMaterial&&re.releaseShaderCache(y))}this.renderBufferDirect=function(y,L,j,H,Z,Ee){L===null&&(L=ct);let Be=Z.isMesh&&Z.matrixWorld.determinantAffine()<0,Me=Ld(y,L,j,H,Z);Se.setMaterial(H,Be);let Ue=j.index,We=1;if(H.wireframe===!0){if(Ue=X.getWireframeAttribute(j),Ue===void 0)return;We=2}let nt=j.drawRange,pt=j.attributes.position,Ve=nt.start*We,mt=(nt.start+nt.count)*We;Ee!==null&&(Ve=Math.max(Ve,Ee.start*We),mt=Math.min(mt,(Ee.start+Ee.count)*We)),Ue!==null?(Ve=Math.max(Ve,0),mt=Math.min(mt,Ue.count)):pt!=null&&(Ve=Math.max(Ve,0),mt=Math.min(mt,pt.count));let Ft=mt-Ve;if(Ft<0||Ft===1/0)return;_e.setup(Z,H,Me,j,Ue);let Ct,At=ee;if(Ue!==null&&(Ct=v.get(Ue),At=be,At.setIndex(Ct)),Z.isMesh)H.wireframe===!0?(Se.setLineWidth(H.wireframeLinewidth*xt()),At.setMode(k.LINES)):At.setMode(k.TRIANGLES);else if(Z.isLine){let $t=H.linewidth;$t===void 0&&($t=1),Se.setLineWidth($t*xt()),Z.isLineSegments?At.setMode(k.LINES):Z.isLineLoop?At.setMode(k.LINE_LOOP):At.setMode(k.LINE_STRIP)}else Z.isPoints?At.setMode(k.POINTS):Z.isSprite&&At.setMode(k.TRIANGLES);if(Z.isBatchedMesh)if(dt.get("WEBGL_multi_draw"))At.renderMultiDraw(Z._multiDrawStarts,Z._multiDrawCounts,Z._multiDrawCount);else{let $t=Z._multiDrawStarts,Ge=Z._multiDrawCounts,tn=Z._multiDrawCount,yt=Ue?v.get(Ue).bytesPerElement:1,bi=Ze.get(H).currentProgram.getUniforms();for(let Kt=0;Kt<tn;Kt++)bi.setValue(k,"_gl_DrawID",Kt),At.render($t[Kt]/yt,Ge[Kt])}else if(Z.isInstancedMesh)At.renderInstances(Ve,Ft,Z.count);else if(j.isInstancedBufferGeometry){let $t=j._maxInstanceCount!==void 0?j._maxInstanceCount:1/0,Ge=Math.min(j.instanceCount,$t);At.renderInstances(Ve,Ft,Ge)}else At.render(Ve,Ft)};function Dc(y,L,j,H){O!==null&&y.isNodeMaterial&&O.setObject(H,y),fe===!0&&ie.setState(y,j,!1),y.transparent===!0&&y.side===Mn&&y.forceSinglePass===!1?(y.side=an,y.needsUpdate=!0,As(y,L,H),y.side=xi,y.needsUpdate=!0,As(y,L,H),y.side=Mn):As(y,L,H)}this.compile=function(y,L,j=null){j===null&&(j=y),O!==null&&O.renderStart(y,L,j),E=te.get(j),E.init(L),w.push(E),j.traverseVisible(function(Z){Z.isLight&&Z.layers.test(L.layers)&&(E.pushLight(Z),Z.castShadow&&E.pushShadow(Z))}),y!==j&&y.traverseVisible(function(Z){Z.isLight&&Z.layers.test(L.layers)&&(E.pushLight(Z),Z.castShadow&&E.pushShadow(Z))}),E.setupLights(),O!==null&&O.updateLights(E.state.lightsArray),ke=this.localClippingEnabled,fe=ie.init(this.clippingPlanes,ke),fe===!0&&ie.setGlobalState(this.clippingPlanes,L),O!==null&&ye.render(E.state.shadowsArray,j,L);let H=new Set;return y.traverse(function(Z){if(!(Z.isMesh||Z.isPoints||Z.isLine||Z.isSprite))return;let Ee=Z.material;if(Ee)if(Array.isArray(Ee))for(let Be=0;Be<Ee.length;Be++){let Me=Ee[Be];Dc(Me,j,L,Z),H.add(Me)}else Dc(Ee,j,L,Z),H.add(Ee)}),E=w.pop(),O!==null&&O.renderEnd(),H},this.compileAsync=function(y,L,j=null){let H=this.compile(y,L,j);return new Promise(Z=>{function Ee(){if(H.forEach(function(Be){let Ue=Ze.get(Be).currentProgram;(Ue===void 0||Ue.isReady())&&H.delete(Be)}),H.size===0){Z(y);return}setTimeout(Ee,10)}dt.get("KHR_parallel_shader_compile")!==null?Ee():setTimeout(Ee,10)})};let jo=null;function Id(y){jo&&jo(y)}function Uc(){yi.stop()}function Fc(){yi.start()}let yi=new $u;yi.setAnimationLoop(Id),typeof self<"u"&&yi.setContext(self),this.setAnimationLoop=function(y){jo=y,pe.setAnimationLoop(y),y===null?yi.stop():yi.start()},pe.addEventListener("sessionstart",Uc),pe.addEventListener("sessionend",Fc),this.render=function(y,L){if(L!==void 0&&L.isCamera!==!0){Ke("WebGLRenderer.render: camera is not an instance of THREE.Camera.");return}if(R===!0)return;O!==null&&O.renderStart(y,L);let j=pe.enabled===!0&&pe.isPresenting===!0,H=U!==null&&(ae===null||j)&&U.begin(P,ae);if(y.matrixWorldAutoUpdate===!0&&y.updateMatrixWorld(),L.parent===null&&L.matrixWorldAutoUpdate===!0&&L.updateMatrixWorld(),pe.enabled===!0&&pe.isPresenting===!0&&(U===null||U.isCompositing()===!1)&&(pe.cameraAutoUpdate===!0&&pe.updateCamera(L),L=pe.getCamera()),y.isScene===!0&&y.onBeforeRender(P,y,L,ae),E=te.get(y,w.length),E.init(L),E.state.textureUnits=Qe.getTextureUnits(),w.push(E),ge.multiplyMatrices(L.projectionMatrix,L.matrixWorldInverse),L.isArrayCamera?me.setFromArrayCamera(L):ne.setFromProjectionMatrix(ge,bn,L.reversedDepth),ke=this.localClippingEnabled,fe=ie.init(this.clippingPlanes,ke),b=we.get(y,x.length),b.init(),x.push(b),this.info.render.frame++,pe.enabled===!0&&pe.isPresenting===!0){let Be=P.xr.getDepthSensingMesh();Be!==null&&el(Be,L,-1/0,P.sortObjects)}el(y,L,0,P.sortObjects),b.finish(),O!==null&&O.updateLights(E.state.lightsArray),P.sortObjects===!0&&b.sort(Fe,He),ut=pe.enabled===!1||pe.isPresenting===!1||pe.hasDepthSensing()===!1,ut&&I.addToRenderList(b,y),this.info.autoReset===!0&&this.info.reset(),fe===!0&&ie.beginShadows();let Z=E.state.shadowsArray;if(ye.render(Z,y,L),fe===!0&&ie.endShadows(),(H&&U.hasRenderPass())===!1){let Be=b.opaque,Me=b.transmissive;if(E.setupLights(),L.isArrayCamera){let Ue=L.cameras;if(Me.length>0)for(let We=0,nt=Ue.length;We<nt;We++){let pt=Ue[We];Bc(Be,Me,y,pt)}ut&&I.render(y);for(let We=0,nt=Ue.length;We<nt;We++){let pt=Ue[We];Oc(b,y,pt,pt.viewport)}}else Me.length>0&&Bc(Be,Me,y,L),ut&&I.render(y),Oc(b,y,L)}ae!==null&&q===0&&(Qe.updateMultisampleRenderTarget(ae),Qe.updateRenderTargetMipmap(ae)),H&&U.end(P),y.isScene===!0&&y.onAfterRender(P,y,L),_e.resetDefaultState(),J=-1,D=null,w.pop(),w.length>0?(E=w[w.length-1],Qe.setTextureUnits(E.state.textureUnits),fe===!0&&ie.setGlobalState(P.clippingPlanes,E.state.camera)):E=null,x.pop(),x.length>0?b=x[x.length-1]:b=null,O!==null&&O.renderEnd()};function el(y,L,j,H){if(y.visible===!1)return;if(y.layers.test(L.layers)){if(y.isGroup)j=y.renderOrder;else if(y.isLOD)y.autoUpdate===!0&&y.update(L);else if(y.isLight)E.pushLight(y),y.castShadow&&E.pushShadow(y);else if(y.isSprite){let Be=L.isArrayCamera?me:ne;if(!y.frustumCulled||y.intersectsFrustum(Be)){H&&Oe.setFromMatrixPosition(y.matrixWorld).applyMatrix4(ge);let Me=de.update(y),Ue=y.material;Ue.visible&&b.push(y,Me,Ue,j,Oe.z,null,L)}}else if(y.isMesh||y.isLine||y.isPoints){let Be=L.isArrayCamera?me:ne;if(!y.frustumCulled||y.intersectsFrustum(Be)){let Me=de.update(y),Ue=y.material;if(H&&(y.boundingSphere!==void 0?(y.boundingSphere===null&&y.computeBoundingSphere(),Oe.copy(y.boundingSphere.center)):(Me.boundingSphere===null&&Me.computeBoundingSphere(),Oe.copy(Me.boundingSphere.center)),Oe.applyMatrix4(y.matrixWorld).applyMatrix4(ge)),Array.isArray(Ue)){let We=Me.groups;for(let nt=0,pt=We.length;nt<pt;nt++){let Ve=We[nt],mt=Ue[Ve.materialIndex];mt&&mt.visible&&b.push(y,Me,mt,j,Oe.z,Ve,L)}}else Ue.visible&&b.push(y,Me,Ue,j,Oe.z,null,L)}}}let Ee=y.children;for(let Be=0,Me=Ee.length;Be<Me;Be++)el(Ee[Be],L,j,H)}function Oc(y,L,j,H){let{opaque:Z,transmissive:Ee,transparent:Be}=y;E.setupLightsView(j),fe===!0&&ie.setGlobalState(P.clippingPlanes,j),H&&Se.viewport(Y.copy(H)),Z.length>0&&Lr(Z,L,j),Ee.length>0&&Lr(Ee,L,j),Be.length>0&&Lr(Be,L,j),Se.buffers.depth.setTest(!0),Se.buffers.depth.setMask(!0),Se.buffers.color.setMask(!0),Se.setPolygonOffset(!1)}function Bc(y,L,j,H){if((j.isScene===!0?j.overrideMaterial:null)!==null)return;if(E.state.transmissionRenderTarget[H.id]===void 0){let Ve=dt.has("EXT_color_buffer_half_float")||dt.has("EXT_color_buffer_float");E.state.transmissionRenderTarget[H.id]=new pn(1,1,{generateMipmaps:!0,type:Ve?Nn:cn,minFilter:ni,samples:Math.max(4,Et.samples),stencilBuffer:r,resolveDepthBuffer:!1,resolveStencilBuffer:!1,storeMultisampledDepthBuffer:!1,storeMultisampledStencilBuffer:!1,colorSpace:gt.workingColorSpace})}let Ee=E.state.transmissionRenderTarget[H.id],Be=H.viewport||Y;Ee.setSize(Be.z*P.transmissionResolutionScale,Be.w*P.transmissionResolutionScale);let Me=P.getRenderTarget(),Ue=P.getActiveCubeFace(),We=P.getActiveMipmapLevel();P.setRenderTarget(Ee),P.getClearColor(N),G=P.getClearAlpha(),G<1&&P.setClearColor(16777215,.5),P.clear(),ut&&I.render(j);let nt=P.toneMapping;P.toneMapping=Vn;let pt=H.viewport;if(H.viewport!==void 0&&(H.viewport=void 0),E.setupLightsView(H),fe===!0&&ie.setGlobalState(P.clippingPlanes,H),Lr(y,j,H),Qe.updateMultisampleRenderTarget(Ee),Qe.updateRenderTargetMipmap(Ee),dt.has("WEBGL_multisampled_render_to_texture")===!1){let Ve=!1;for(let mt=0,Ft=L.length;mt<Ft;mt++){let Ct=L[mt],{object:At,geometry:$t,material:Ge,group:tn}=Ct;if(Ge.side===Mn&&At.layers.test(H.layers)){let yt=Ge.side;Ge.side=an,Ge.needsUpdate=!0,zc(At,j,H,$t,Ge,tn),Ge.side=yt,Ge.needsUpdate=!0,Ve=!0}}Ve===!0&&(Qe.updateMultisampleRenderTarget(Ee),Qe.updateRenderTargetMipmap(Ee))}P.setRenderTarget(Me,Ue,We),P.setClearColor(N,G),pt!==void 0&&(H.viewport=pt),P.toneMapping=nt}function Lr(y,L,j){let H=L.isScene===!0?L.overrideMaterial:null;for(let Z=0,Ee=y.length;Z<Ee;Z++){let Be=y[Z],{object:Me,geometry:Ue,group:We}=Be,nt=Be.material;nt.allowOverride===!0&&H!==null&&(nt=H),Me.layers.test(j.layers)&&zc(Me,L,j,Ue,nt,We)}}function zc(y,L,j,H,Z,Ee){O!==null&&Z.isNodeMaterial&&O.setObject(y,Z),y.onBeforeRender(P,L,j,H,Z,Ee),y.modelViewMatrix.multiplyMatrices(j.matrixWorldInverse,y.matrixWorld),y.normalMatrix.getNormalMatrix(y.modelViewMatrix),Z.onBeforeRender(P,L,j,H,y,Ee),Z.transparent===!0&&Z.side===Mn&&Z.forceSinglePass===!1?(Z.side=an,Z.needsUpdate=!0,P.renderBufferDirect(j,L,H,Z,y,Ee),Z.side=xi,Z.needsUpdate=!0,P.renderBufferDirect(j,L,H,Z,y,Ee),Z.side=Mn):P.renderBufferDirect(j,L,H,Z,y,Ee),y.onAfterRender(P,L,j,H,Z,Ee)}function Vc(y){let L=0;for(let j of y)j.texture!==null&&L++;return L}function As(y,L,j){L.isScene!==!0&&(L=ct);let H=Ze.get(y),Z=E.state.lights,Ee=E.state.shadowsArray,Be=Z.state.version,Me=re.getParameters(y,Z.state,Ee,L,j,E.state.lightProbeGridArray),Ue=re.getProgramCacheKey(Me),We=H.programs;H.environment=y.isMeshStandardMaterial||y.isMeshLambertMaterial||y.isMeshPhongMaterial?L.environment:null,H.fog=L.fog;let nt=y.isMeshStandardMaterial||y.isMeshLambertMaterial&&!y.envMap||y.isMeshPhongMaterial&&!y.envMap;H.envMap=T.get(y.envMap||H.environment,nt),H.envMapRotation=H.environment!==null&&y.envMap===null?L.environmentRotation:y.envMapRotation,We===void 0&&(y.addEventListener("dispose",St),We=new Map,H.programs=We,H.programVariants=new Map);let pt=We.get(Ue);if(pt!==void 0){if(H.currentProgram===pt&&H.lightsStateVersion===Be)return Hc(y,Me),pt}else Me.uniforms=re.getUniforms(y),O!==null&&y.isNodeMaterial&&O.build(y,j,Me),y.onBeforeCompile(Me,P),pt=re.acquireProgram(Me,Ue),We.set(Ue,pt),H.uniforms=Me.uniforms;let Ve=H.uniforms;return(!y.isShaderMaterial&&!y.isRawShaderMaterial||y.clipping===!0)&&(Ve.clippingPlanes=ie.uniform),Hc(y,Me),H.needsLights=Dd(y),H.lightsStateVersion=Be,H.needsLights&&(Ve.ambientLightColor.value=Z.state.ambient,Ve.lightProbe.value=Z.state.probe,Ve.sunLights.value=Z.state.sun,Ve.sunLightShadows.value=Z.state.sunShadow,Ve.directionalLights.value=Z.state.directional,Ve.directionalLightShadows.value=Z.state.directionalShadow,Ve.spotLights.value=Z.state.spot,Ve.spotLightShadows.value=Z.state.spotShadow,Ve.rectAreaLights.value=Z.state.rectArea,Ve.ltc_1.value=Z.state.rectAreaLTC1,Ve.ltc_2.value=Z.state.rectAreaLTC2,Ve.pointLights.value=Z.state.point,Ve.pointLightShadows.value=Z.state.pointShadow,Ve.hemisphereLights.value=Z.state.hemi,Ve.sunShadowMatrix.value=Z.state.sunShadowMatrix,Ve.sunShadowCascade.value=Z.state.sunShadowCascade,Ve.directionalShadowMatrix.value=Z.state.directionalShadowMatrix,Ve.spotLightMatrix.value=Z.state.spotLightMatrix,Ve.spotLightMap.value=Z.state.spotLightMap,Ve.pointShadowMatrix.value=Z.state.pointShadowMatrix),H.numLightProbeGrids=Vc(E.state.lightProbeGridArray),H.currentProgram=pt,H.uniformsList=null,pt}function Nd(y,L,j,H,Z){let Ee=Ze.get(y),Be=Ee.currentProgram.id+","+H+","+Z,Me=Ee.programVariants.get(Be);return Me===void 0?(Me=As(y,L,j),Ee.programVariants.set(Be,Me)):(Ee.currentProgram=Me,Ee.uniformsList=null,Ee.outputColorSpace=H,Ee.toneMapping=Z),Me}function Gc(y){if(y.uniformsList===null){let L=y.currentProgram.getUniforms();y.uniformsList=ws.seqWithValue(L.seq,y.uniforms)}return y.uniformsList}function Hc(y,L){let j=Ze.get(y);j.outputColorSpace=L.outputColorSpace,j.batching=L.batching,j.batchingColor=L.batchingColor,j.instancing=L.instancing,j.instancingColor=L.instancingColor,j.instancingMorph=L.instancingMorph,j.skinning=L.skinning,j.morphTargets=L.morphTargets,j.morphNormals=L.morphNormals,j.morphColors=L.morphColors,j.morphTargetsCount=L.morphTargetsCount,j.numClippingPlanes=L.numClippingPlanes,j.numIntersection=L.numClipIntersection,j.vertexAlphas=L.vertexAlphas,j.vertexTangents=L.vertexTangents,j.toneMapping=L.toneMapping}function Ld(y,L,j,H,Z){L.isScene!==!0&&(L=ct),Qe.resetTextureUnits();let Ee=L.fog,Be=H.isMeshStandardMaterial||H.isMeshLambertMaterial||H.isMeshPhongMaterial?L.environment:null,Me=ae===null?P.outputColorSpace:ae.isXRRenderTarget===!0?ae.texture.colorSpace:gt.workingColorSpace,Ue=H.isMeshStandardMaterial||H.isMeshLambertMaterial&&!H.envMap||H.isMeshPhongMaterial&&!H.envMap,We=T.get(H.envMap||Be,Ue),nt=H.vertexColors===!0&&!!j.attributes.color&&j.attributes.color.itemSize===4,pt=!!j.attributes.tangent&&(!!H.normalMap||H.anisotropy>0),Ve=!!j.morphAttributes.position,mt=!!j.morphAttributes.normal,Ft=!!j.morphAttributes.color,Ct=Vn;H.toneMapped&&(ae===null||ae.isXRRenderTarget===!0)&&(Ct=P.toneMapping);let At=j.morphAttributes.position||j.morphAttributes.normal||j.morphAttributes.color,$t=At!==void 0?At.length:0,Ge=Ze.get(H),tn=E.state.lights;if(fe===!0&&(ke===!0||y!==D)){let It=y===D&&H.id===J;ie.setState(H,y,It)}let yt=!1,bi=!1;H.version===Ge.__version?Ge.needsLights&&Ge.lightsStateVersion!==tn.state.version||Z.isBatchedMesh&&Ge.batching===!1||!Z.isBatchedMesh&&Ge.batching===!0||Z.isBatchedMesh&&Ge.batchingColor===!0&&Z._colorsTexture===null||Z.isBatchedMesh&&Ge.batchingColor===!1&&Z._colorsTexture!==null||Z.isInstancedMesh&&Ge.instancing===!1||!Z.isInstancedMesh&&Ge.instancing===!0||Z.isSkinnedMesh&&Ge.skinning===!1||!Z.isSkinnedMesh&&Ge.skinning===!0||Z.isInstancedMesh&&Ge.instancingColor===!0&&Z.instanceColor===null||Z.isInstancedMesh&&Ge.instancingColor===!1&&Z.instanceColor!==null||Z.isInstancedMesh&&Ge.instancingMorph===!0&&Z.morphTexture===null||Z.isInstancedMesh&&Ge.instancingMorph===!1&&Z.morphTexture!==null||Ge.envMap!==We||H.fog===!0&&Ge.fog!==Ee||Ge.numClippingPlanes!==void 0&&(Ge.numClippingPlanes!==ie.numPlanes||Ge.numIntersection!==ie.numIntersection)||Ge.vertexAlphas!==nt||Ge.vertexTangents!==pt||Ge.morphTargets!==Ve||Ge.morphNormals!==mt||Ge.morphColors!==Ft||Ge.morphTargetsCount!==$t||Ge.numLightProbeGrids!==Vc(E.state.lightProbeGridArray)?yt=!0:(Ge.outputColorSpace!==Me||Ge.toneMapping!==Ct)&&(bi=!0):(yt=!0,Ge.__version=H.version);let Kt=Ge.currentProgram;(yt===!0||bi===!0)&&(Kt=bi===!0?Nd(H,L,Z,Me,Ct):As(H,L,Z),O&&H.isNodeMaterial&&O.onUpdateProgram(H,Kt,Ge));let kr=!1,ai=!1,Mi=!1,vt=Kt.getUniforms(),Yt=Ge.uniforms;if(Se.useProgram(Kt.program)&&(kr=!0,ai=!0,Mi=!0),H.id!==J&&(J=H.id,ai=!0),kr||D!==y){Se.buffers.depth.getReversed()&&y.reversedDepth!==!0&&(y._reversedDepth=!0,y.updateProjectionMatrix()),vt.setValue(k,"projectionMatrix",y.projectionMatrix),vt.setValue(k,"viewMatrix",y.matrixWorldInverse);let Wt=vt.map.cameraPosition;Wt!==void 0&&Wt.setValue(k,$e.setFromMatrixPosition(y.matrixWorld)),Et.logarithmicDepthBuffer&&vt.setValue(k,"logDepthBufFC",2/(Math.log(y.far+1)/Math.LN2)),(H.isMeshPhongMaterial||H.isMeshToonMaterial||H.isMeshLambertMaterial||H.isMeshBasicMaterial||H.isMeshStandardMaterial||H.isShaderMaterial)&&vt.setValue(k,"isOrthographic",y.isOrthographicCamera===!0),D!==y&&(D=y,ai=!0,Mi=!0)}if(Ge.needsLights&&(tn.state.sunShadowMap.length>0&&vt.setValue(k,"sunShadowMap",tn.state.sunShadowMap,Qe),tn.state.directionalShadowMap.length>0&&vt.setValue(k,"directionalShadowMap",tn.state.directionalShadowMap,Qe),tn.state.spotShadowMap.length>0&&vt.setValue(k,"spotShadowMap",tn.state.spotShadowMap,Qe),tn.state.pointShadowMap.length>0&&vt.setValue(k,"pointShadowMap",tn.state.pointShadowMap,Qe)),Z.isSkinnedMesh){vt.setOptional(k,Z,"bindMatrix"),vt.setOptional(k,Z,"bindMatrixInverse");let It=Z.skeleton;It&&(It.boneTexture===null&&It.computeBoneTexture(),vt.setValue(k,"boneTexture",It.boneTexture,Qe))}Z.isBatchedMesh&&(vt.setOptional(k,Z,"batchingTexture"),vt.setValue(k,"batchingTexture",Z._matricesTexture,Qe),vt.setOptional(k,Z,"batchingIdTexture"),vt.setValue(k,"batchingIdTexture",Z._indirectTexture,Qe),vt.setOptional(k,Z,"batchingColorTexture"),Z._colorsTexture!==null&&vt.setValue(k,"batchingColorTexture",Z._colorsTexture,Qe));let Sn=j.morphAttributes;if((Sn.position!==void 0||Sn.normal!==void 0||Sn.color!==void 0)&&se.update(Z,j,Kt),(ai||Ge.receiveShadow!==Z.receiveShadow)&&(Ge.receiveShadow=Z.receiveShadow,vt.setValue(k,"receiveShadow",Z.receiveShadow)),(H.isMeshStandardMaterial||H.isMeshLambertMaterial||H.isMeshPhongMaterial)&&H.envMap===null&&L.environment!==null&&(Yt.envMapIntensity.value=L.environmentIntensity),Yt.dfgLUT!==void 0&&(Yt.dfgLUT.value=xv()),ai){if(vt.setValue(k,"toneMappingExposure",P.toneMappingExposure),Ge.needsLights&&kd(Yt,Mi),Ee&&H.fog===!0&&ve.refreshFogUniforms(Yt,Ee),ve.refreshMaterialUniforms(Yt,H,le,Ae,E.state.transmissionRenderTarget[y.id]),Ge.needsLights&&Ge.numLightProbeGrids>0){let It=M,Wt=0;for(let Wn of E.state.lightProbeGridArray)Wn.texture!==null&&(It.textures[Wt]=Wn.texture,It.min[Wt]=Wn.boundingBox.min,It.max[Wt]=Wn.boundingBox.max,It.resolution[Wt]=Wn.resolution,Wt++);for(let Wn in It)It[Wn].length=Wt;Yt.probesSH.value=It.textures,Yt.probesMin.value=It.min,Yt.probesMax.value=It.max,Yt.probesResolution.value=It.resolution}ws.upload(k,Gc(Ge),Yt,Qe)}if(H.isShaderMaterial&&H.uniformsNeedUpdate===!0&&(ws.upload(k,Gc(Ge),Yt,Qe),H.uniformsNeedUpdate=!1),H.isSpriteMaterial&&vt.setValue(k,"center",Z.center),vt.setValue(k,"modelViewMatrix",Z.modelViewMatrix),vt.setValue(k,"normalMatrix",Z.normalMatrix),vt.setValue(k,"modelMatrix",Z.matrixWorld),H.uniformsGroups!==void 0){let It=H.uniformsGroups;for(let Wt=0,Wn=It.length;Wt<Wn;Wt++){let Xc=It[Wt];Xe.update(Xc,Kt),Xe.bind(Xc,Kt)}}return Kt}function kd(y,L){y.ambientLightColor.needsUpdate=L,y.lightProbe.needsUpdate=L,y.sunLights.needsUpdate=L,y.sunLightShadows.needsUpdate=L,y.directionalLights.needsUpdate=L,y.directionalLightShadows.needsUpdate=L,y.pointLights.needsUpdate=L,y.pointLightShadows.needsUpdate=L,y.spotLights.needsUpdate=L,y.spotLightShadows.needsUpdate=L,y.rectAreaLights.needsUpdate=L,y.hemisphereLights.needsUpdate=L}function Dd(y){return y.isMeshLambertMaterial||y.isMeshToonMaterial||y.isMeshPhongMaterial||y.isMeshStandardMaterial||y.isShadowMaterial||y.isShaderMaterial&&y.lights===!0}this.getActiveCubeFace=function(){return Q},this.getActiveMipmapLevel=function(){return q},this.getRenderTarget=function(){return ae},this.setRenderTargetTextures=function(y,L,j){let H=Ze.get(y);H.__autoAllocateDepthBuffer=y.resolveDepthBuffer===!1,H.__autoAllocateDepthBuffer===!1&&(H.__useRenderToTexture=!1),Ze.get(y.texture).__webglTexture=L,Ze.get(y.depthTexture).__webglTexture=H.__autoAllocateDepthBuffer?void 0:j,H.__hasExternalTextures=!0},this.setRenderTargetFramebuffer=function(y,L){let j=Ze.get(y);j.__webglFramebuffer=L,j.__useDefaultFramebuffer=L===void 0},this.setRenderTarget=function(y,L=0,j=0){ae=y,Q=L,q=j;let H=null,Z=!1,Ee=!1;if(y){let Me=Ze.get(y);if(Me.__useDefaultFramebuffer!==void 0){Se.bindFramebuffer(k.FRAMEBUFFER,Me.__webglFramebuffer),Y.copy(y.viewport),ue.copy(y.scissor),Le=y.scissorTest,Se.viewport(Y),Se.scissor(ue),Se.setScissorTest(Le),J=-1;return}else if(Me.__webglFramebuffer===void 0)Qe.setupRenderTarget(y);else if(Me.__hasExternalTextures)Qe.rebindTextures(y,Ze.get(y.texture).__webglTexture,Ze.get(y.depthTexture).__webglTexture);else if(y.depthBuffer){let nt=y.depthTexture;if(Me.__boundDepthTexture!==nt){if(nt!==null&&Ze.has(nt)&&(y.width!==nt.image.width||y.height!==nt.image.height))throw new Error("THREE.WebGLRenderer: Attached DepthTexture is initialized to the incorrect size.");Qe.setupDepthRenderbuffer(y)}}let Ue=y.texture;(Ue.isData3DTexture||Ue.isDataArrayTexture||Ue.isCompressedArrayTexture)&&(Ee=!0);let We=Ze.get(y).__webglFramebuffer;y.isWebGLCubeRenderTarget?(Array.isArray(We[L])?H=We[L][j]:H=We[L],Z=!0):y.samples>0&&Qe.useMultisampledRTT(y)===!1?H=Ze.get(y).__webglMultisampledFramebuffer:Array.isArray(We)?H=We[j]:H=We,Y.copy(y.viewport),ue.copy(y.scissor),Le=y.scissorTest}else Y.copy(ze).multiplyScalar(le).floor(),ue.copy(qe).multiplyScalar(le).floor(),Le=et;if(j!==0&&(H=W),Se.bindFramebuffer(k.FRAMEBUFFER,H)&&Se.drawBuffers(y,H),Se.viewport(Y),Se.scissor(ue),Se.setScissorTest(Le),Z){let Me=Ze.get(y.texture);k.framebufferTexture2D(k.FRAMEBUFFER,k.COLOR_ATTACHMENT0,k.TEXTURE_CUBE_MAP_POSITIVE_X+L,Me.__webglTexture,j)}else if(Ee){let Me=L;for(let Ue=0;Ue<y.textures.length;Ue++){let We=Ze.get(y.textures[Ue]);k.framebufferTextureLayer(k.FRAMEBUFFER,k.COLOR_ATTACHMENT0+Ue,We.__webglTexture,j,Me)}}else if(y!==null&&j!==0){let Me=Ze.get(y.texture);k.framebufferTexture2D(k.FRAMEBUFFER,k.COLOR_ATTACHMENT0,k.TEXTURE_2D,Me.__webglTexture,j)}J=-1};function Wc(y){let L=Ze.get(y);return(L.__readFormat!==y.format||L.__readType!==y.type)&&(L.__readFormat=y.format,L.__readType=y.type,L.__formatReadable=Et.textureFormatReadable(y.format),L.__typeReadable=Et.textureTypeReadable(y.type)),L}this.readRenderTargetPixels=function(y,L,j,H,Z,Ee,Be,Me=0){if(!(y&&y.isWebGLRenderTarget)){Ke("WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");return}let Ue=Ze.get(y).__webglFramebuffer;if(y.isWebGLCubeRenderTarget&&Be!==void 0&&(Ue=Ue[Be],Array.isArray(Ue)&&(Ue=Ue[0])),Ue){Se.bindFramebuffer(k.FRAMEBUFFER,Ue);try{let We=y.textures[Me],nt=We.format,pt=We.type;y.textures.length>1&&k.readBuffer(k.COLOR_ATTACHMENT0+Me);let Ve=Wc(We);if(Ve.__formatReadable===!1){Ke("WebGLRenderer.readRenderTargetPixels: renderTarget is not in RGBA or implementation defined format.");return}if(Ve.__typeReadable===!1){Ke("WebGLRenderer.readRenderTargetPixels: renderTarget is not in UnsignedByteType or implementation defined type.");return}L>=0&&L<=y.width-H&&j>=0&&j<=y.height-Z&&k.readPixels(L,j,H,Z,xe.convert(nt),xe.convert(pt),Ee)}finally{let We=ae!==null?Ze.get(ae).__webglFramebuffer:null;Se.bindFramebuffer(k.FRAMEBUFFER,We)}}},this.readRenderTargetPixelsAsync=async function(y,L,j,H,Z,Ee,Be,Me=0){if(!(y&&y.isWebGLRenderTarget))throw new Error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");let Ue=Ze.get(y).__webglFramebuffer;if(y.isWebGLCubeRenderTarget&&Be!==void 0&&(Ue=Ue[Be],Array.isArray(Ue)&&(Ue=Ue[0])),Ue)if(L>=0&&L<=y.width-H&&j>=0&&j<=y.height-Z){Se.bindFramebuffer(k.FRAMEBUFFER,Ue);let We=y.textures[Me],nt=We.format,pt=We.type;y.textures.length>1&&k.readBuffer(k.COLOR_ATTACHMENT0+Me);let Ve=Wc(We);if(Ve.__formatReadable===!1)throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in RGBA or implementation defined format.");if(Ve.__typeReadable===!1)throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in UnsignedByteType or implementation defined type.");let mt=k.createBuffer();k.bindBuffer(k.PIXEL_PACK_BUFFER,mt),k.bufferData(k.PIXEL_PACK_BUFFER,Ee.byteLength,k.STREAM_READ),k.readPixels(L,j,H,Z,xe.convert(nt),xe.convert(pt),0),k.bindBuffer(k.PIXEL_PACK_BUFFER,null);let Ft=ae!==null?Ze.get(ae).__webglFramebuffer:null;Se.bindFramebuffer(k.FRAMEBUFFER,Ft);let Ct=k.fenceSync(k.SYNC_GPU_COMMANDS_COMPLETE,0);return k.flush(),await vu(k,Ct,4),k.bindBuffer(k.PIXEL_PACK_BUFFER,mt),k.getBufferSubData(k.PIXEL_PACK_BUFFER,0,Ee),k.bindBuffer(k.PIXEL_PACK_BUFFER,null),k.deleteBuffer(mt),k.deleteSync(Ct),Ee}else throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: requested read bounds are out of range.")},this.copyFramebufferToTexture=function(y,L=null,j=0){let H=Math.pow(2,-j),Z=Math.floor(y.image.width*H),Ee=Math.floor(y.image.height*H),Be=L!==null?L.x:0,Me=L!==null?L.y:0;Qe.setTexture2D(y,0),k.copyTexSubImage2D(k.TEXTURE_2D,j,0,0,Be,Me,Z,Ee),Se.unbindTexture()},this.copyTextureToTexture=function(y,L,j=null,H=null,Z=0,Ee=0){let Be,Me,Ue,We,nt,pt,Ve,mt,Ft,Ct=y.isCompressedTexture?y.mipmaps[Ee]:y.image;if(j!==null)Be=j.max.x-j.min.x,Me=j.max.y-j.min.y,Ue=j.isBox3?j.max.z-j.min.z:1,We=j.min.x,nt=j.min.y,pt=j.isBox3?j.min.z:0;else{let vt=Math.pow(2,-Z);Be=Math.floor(Ct.width*vt),Me=Math.floor(Ct.height*vt),y.isDataArrayTexture?Ue=Ct.depth:y.isData3DTexture?Ue=Math.floor(Ct.depth*vt):Ue=1,We=0,nt=0,pt=0}H!==null?(Ve=H.x,mt=H.y,Ft=H.z):(Ve=0,mt=0,Ft=0);let At=xe.convert(L.format),$t=xe.convert(L.type),Ge;L.isData3DTexture?(Qe.setTexture3D(L,0),Ge=k.TEXTURE_3D):L.isDataArrayTexture||L.isCompressedArrayTexture?(Qe.setTexture2DArray(L,0),Ge=k.TEXTURE_2D_ARRAY):(Qe.setTexture2D(L,0),Ge=k.TEXTURE_2D),Se.activeTexture(k.TEXTURE0),Se.pixelStorei(k.UNPACK_FLIP_Y_WEBGL,L.flipY),Se.pixelStorei(k.UNPACK_PREMULTIPLY_ALPHA_WEBGL,L.premultiplyAlpha),Se.pixelStorei(k.UNPACK_ALIGNMENT,L.unpackAlignment);let tn=Se.getParameter(k.UNPACK_ROW_LENGTH),yt=Se.getParameter(k.UNPACK_IMAGE_HEIGHT),bi=Se.getParameter(k.UNPACK_SKIP_PIXELS),Kt=Se.getParameter(k.UNPACK_SKIP_ROWS),kr=Se.getParameter(k.UNPACK_SKIP_IMAGES);Se.pixelStorei(k.UNPACK_ROW_LENGTH,Ct.width),Se.pixelStorei(k.UNPACK_IMAGE_HEIGHT,Ct.height),Se.pixelStorei(k.UNPACK_SKIP_PIXELS,We),Se.pixelStorei(k.UNPACK_SKIP_ROWS,nt),Se.pixelStorei(k.UNPACK_SKIP_IMAGES,pt);let ai=y.isDataArrayTexture||y.isData3DTexture,Mi=L.isDataArrayTexture||L.isData3DTexture;if(y.isDepthTexture){let vt=Ze.get(y),Yt=Ze.get(L),Sn=Ze.get(vt.__renderTarget),It=Ze.get(Yt.__renderTarget);Se.bindFramebuffer(k.READ_FRAMEBUFFER,Sn.__webglFramebuffer),Se.bindFramebuffer(k.DRAW_FRAMEBUFFER,It.__webglFramebuffer);for(let Wt=0;Wt<Ue;Wt++)ai&&(k.framebufferTextureLayer(k.READ_FRAMEBUFFER,k.COLOR_ATTACHMENT0,Ze.get(y).__webglTexture,Z,pt+Wt),k.framebufferTextureLayer(k.DRAW_FRAMEBUFFER,k.COLOR_ATTACHMENT0,Ze.get(L).__webglTexture,Ee,Ft+Wt)),k.blitFramebuffer(We,nt,We+Be,nt+Me,Ve,mt,Ve+Be,mt+Me,k.DEPTH_BUFFER_BIT,k.NEAREST);Se.bindFramebuffer(k.READ_FRAMEBUFFER,null),Se.bindFramebuffer(k.DRAW_FRAMEBUFFER,null)}else if(Z!==0||y.isRenderTargetTexture||Ze.has(y)){let vt=Ze.get(y),Yt=Ze.get(L);Se.bindFramebuffer(k.READ_FRAMEBUFFER,C),Se.bindFramebuffer(k.DRAW_FRAMEBUFFER,V);for(let Sn=0;Sn<Ue;Sn++)ai?k.framebufferTextureLayer(k.READ_FRAMEBUFFER,k.COLOR_ATTACHMENT0,vt.__webglTexture,Z,pt+Sn):k.framebufferTexture2D(k.READ_FRAMEBUFFER,k.COLOR_ATTACHMENT0,k.TEXTURE_2D,vt.__webglTexture,Z),Mi?k.framebufferTextureLayer(k.DRAW_FRAMEBUFFER,k.COLOR_ATTACHMENT0,Yt.__webglTexture,Ee,Ft+Sn):k.framebufferTexture2D(k.DRAW_FRAMEBUFFER,k.COLOR_ATTACHMENT0,k.TEXTURE_2D,Yt.__webglTexture,Ee),Z!==0?k.blitFramebuffer(We,nt,We+Be,nt+Me,Ve,mt,Ve+Be,mt+Me,k.COLOR_BUFFER_BIT,k.NEAREST):Mi?k.copyTexSubImage3D(Ge,Ee,Ve,mt,Ft+Sn,We,nt,Be,Me):k.copyTexSubImage2D(Ge,Ee,Ve,mt,We,nt,Be,Me);Se.bindFramebuffer(k.READ_FRAMEBUFFER,null),Se.bindFramebuffer(k.DRAW_FRAMEBUFFER,null)}else Mi?y.isDataTexture||y.isData3DTexture?k.texSubImage3D(Ge,Ee,Ve,mt,Ft,Be,Me,Ue,At,$t,Ct.data):L.isCompressedArrayTexture?k.compressedTexSubImage3D(Ge,Ee,Ve,mt,Ft,Be,Me,Ue,At,Ct.data):k.texSubImage3D(Ge,Ee,Ve,mt,Ft,Be,Me,Ue,At,$t,Ct):y.isDataTexture?k.texSubImage2D(k.TEXTURE_2D,Ee,Ve,mt,Be,Me,At,$t,Ct.data):y.isCompressedTexture?k.compressedTexSubImage2D(k.TEXTURE_2D,Ee,Ve,mt,Ct.width,Ct.height,At,Ct.data):k.texSubImage2D(k.TEXTURE_2D,Ee,Ve,mt,Be,Me,At,$t,Ct);Se.pixelStorei(k.UNPACK_ROW_LENGTH,tn),Se.pixelStorei(k.UNPACK_IMAGE_HEIGHT,yt),Se.pixelStorei(k.UNPACK_SKIP_PIXELS,bi),Se.pixelStorei(k.UNPACK_SKIP_ROWS,Kt),Se.pixelStorei(k.UNPACK_SKIP_IMAGES,kr),Ee===0&&L.generateMipmaps===!0&&L.mipmapsAutoUpdate===!0&&k.generateMipmap(Ge),Se.unbindTexture()},this.initRenderTarget=function(y){Ze.get(y).__webglFramebuffer===void 0&&Qe.setupRenderTarget(y)},this.initTexture=function(y){y.isCubeTexture?Qe.setTextureCube(y,0):y.isData3DTexture?Qe.setTexture3D(y,0):y.isDataArrayTexture||y.isCompressedArrayTexture?Qe.setTexture2DArray(y,0):Qe.setTexture2D(y,0),Se.unbindTexture()},this.resetState=function(){Q=0,q=0,ae=null,Se.reset(),_e.reset()},typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}get coordinateSystem(){return bn}get outputColorSpace(){return this._outputColorSpace}set outputColorSpace(e){this._outputColorSpace=e;let t=this.getContext();t.drawingBufferColorSpace=gt._getDrawingBufferColorSpace(e),t.unpackColorSpace=gt._getUnpackColorSpace()}};var Ie=Tt("react/jsx-runtime"),_v=5200,od=1.25,Rr={yaw:-.62,pitch:.38,zoom:1},yv=.22,bv=1.4,ld={panel:"#b7cae1",glue:"#e3c48b",dust:"#9dc6b0",tuck:"#a8c1e6",lip:"#d4b7df",major:"#a8c1e6",minor:"#b1d2bf"};function Jo(i,e,t){return i<e?e:i>t?t:i}function Bi({name:i,size:e=13}){let t={play:(0,Ie.jsx)("path",{d:"M8 5v14l11-7L8 5Z"}),pause:(0,Ie.jsx)("path",{d:"M9 5v14M15 5v14"}),unfold:(0,Ie.jsx)("path",{d:"M4 8V4h4M20 8V4h-4M4 16v4h4M20 16v4h-4M8 12h8"}),fold:(0,Ie.jsx)("path",{d:"M9 4 4 8l5 4M15 4l5 4-5 4M9 20l-5-4 5-4M15 20l5-4-5-4"}),fit:(0,Ie.jsx)("path",{d:"M4 9V5h4M20 9V5h-4M4 15v4h4M20 15v4h-4"}),cube:(0,Ie.jsxs)(Ie.Fragment,{children:[(0,Ie.jsx)("path",{d:"M12 3 4 7v10l8 4 8-4V7l-8-4Z"}),(0,Ie.jsx)("path",{d:"M4 7l8 4 8-4M12 11v10"})]}),alert:(0,Ie.jsxs)(Ie.Fragment,{children:[(0,Ie.jsx)("path",{d:"M12 3 2.8 20h18.4L12 3Z"}),(0,Ie.jsx)("path",{d:"M12 9v5M12 17v.4"})]})};return(0,Ie.jsx)("svg",{width:e,height:e,viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:"1.8",strokeLinecap:"round",strokeLinejoin:"round","aria-hidden":"true",children:t[i]||t.cube})}function cd({title:i,desc:e}){return(0,Ie.jsxs)("div",{className:"fpack-empty",children:[(0,Ie.jsx)("div",{className:"fpack-empty-icon","aria-hidden":"true",children:(0,Ie.jsx)(Bi,{name:"cube",size:18})}),(0,Ie.jsx)("div",{className:"fpack-empty-title",children:i}),(0,Ie.jsx)("div",{className:"fpack-empty-desc",children:e})]})}function Mv(i,e){if(!Array.isArray(i)||i.length<3)return null;let t=new ps;t.moveTo(i[0][0],i[0][1]);for(let a=1;a<i.length;a+=1)t.lineTo(i[a][0],i[a][1]);t.closePath();let n=Jo(e,yv,bv),s=Math.min(n*.22,.16),r=new or(t,{depth:n,bevelEnabled:!0,bevelSegments:1,bevelSize:s,bevelThickness:s,curveSegments:3,steps:1});return r.translate(0,0,-n/2),r.computeVertexNormals(),r}function Sv(i){let e=new wt;return e.set(i[0],i[1],i[2],i[3],i[4],i[5],i[6],i[7],i[8],i[9],i[10],i[11],i[12],i[13],i[14],i[15]),e}function wv(i,e){try{let t=new tt(i||"#dbe5f1");return t.lerp(new tt("#ffffff"),e),t}catch{return new tt("#dbe5f1")}}function hd({scene:i,onUnavailable:e}){let t=i.box.fold,n=(0,ht.useMemo)(()=>Wi(t),[t]),s=!n&&i.box.mesh.vertices.length>=3,[r,a]=(0,ht.useState)(1),[o,l]=(0,ht.useState)(!1),[c,h]=(0,ht.useState)(Rr),[f,d]=(0,ht.useState)({width:0,height:0}),[u,p]=(0,ht.useState)(""),[_,g]=(0,ht.useState)(!1),m=(0,ht.useRef)(null),S=(0,ht.useRef)(null),A=(0,ht.useRef)(null),M=(0,ht.useRef)(null),b=(0,ht.useRef)(null),E=(0,ht.useRef)(null),x=(0,ht.useRef)(null),w=(0,ht.useRef)(1),U=(0,ht.useRef)(Rr),P=(0,ht.useRef)(!1),R=(0,ht.useMemo)(()=>{if(n)return Ur(n,8);if(s){let N=i.box.mesh.vertices,G=[1/0,1/0,1/0],oe=[-1/0,-1/0,-1/0];for(let Fe of N)for(let He=0;He<3;He+=1)G[He]=Math.min(G[He],Fe[He]),oe[He]=Math.max(oe[He],Fe[He]);let Ae=[(G[0]+oe[0])/2,(G[1]+oe[1])/2,(G[2]+oe[2])/2],le=[oe[0]-G[0],oe[1]-G[1],oe[2]-G[2]];return{min:G,max:oe,center:Ae,size:le,radius:Math.max(1,Math.hypot(...le)/2)}}return null},[n,s,i.box.mesh.vertices]);(0,ht.useEffect)(()=>{w.current=r},[r]),(0,ht.useEffect)(()=>{U.current=c},[c]),(0,ht.useEffect)(()=>{P.current=o},[o]),(0,ht.useEffect)(()=>{if(typeof window>"u"||!window.matchMedia)return;let N=null;try{N=window.matchMedia("(prefers-reduced-motion: reduce)")}catch{return}g(!!N.matches);let G=oe=>g(!!oe.matches);return typeof N.addEventListener=="function"&&N.addEventListener("change",G),()=>{typeof N.removeEventListener=="function"&&N.removeEventListener("change",G)}},[]),(0,ht.useEffect)(()=>{let N=m.current;if(!N||typeof ResizeObserver>"u")return;let G=new ResizeObserver(Ae=>{let le=Ae[0];le&&d({width:Math.max(1,Math.round(le.contentRect.width)),height:Math.max(1,Math.round(le.contentRect.height))})});G.observe(N);let oe=N.getBoundingClientRect();return d({width:Math.max(1,Math.round(oe.width)),height:Math.max(1,Math.round(oe.height))}),()=>G.disconnect()},[]),(0,ht.useEffect)(()=>{let N=m.current;if(!N||!R)return;let G=null;try{G=new qo({antialias:!0,alpha:!0,powerPreference:"high-performance"})}catch(fe){typeof console<"u"&&console.warn&&console.warn("[planb-pack-print] WebGL 不可用，降级 Canvas 2D："+String(fe&&fe.message?fe.message:fe)),typeof e=="function"&&e();return}G.setPixelRatio(Math.min(2,typeof window<"u"&&window.devicePixelRatio||1)),G.setClearColor(0,0),G.outputColorSpace=nn,G.toneMapping=xr,G.toneMappingExposure=.92,G.shadowMap.enabled=!0,G.shadowMap.type=Li,N.appendChild(G.domElement),G.domElement.className="fpack-canvas",G.domElement.setAttribute("role","img"),G.domElement.setAttribute("aria-label","盒型 3D 折叠预览，可拖拽旋转、滚轮缩放"),S.current=G;let oe=new Ws;A.current=oe;let Ae=new F(R.center[0],R.center[1],R.center[2]),le=Math.max(10,R.radius);E.current={center:Ae,radius:le};let Fe=new sn(34,1,Math.max(.1,le/200),le*30);M.current=Fe,oe.add(new mr(16777215,.22)),oe.add(new dr(16777215,14148334,.72));let He=new xs(16777215,1.65);He.position.set(-le*1.6,le*2.5,le*1.9),He.castShadow=!0,He.shadow.mapSize.set(1024,1024),He.shadow.camera.left=-le*1.8,He.shadow.camera.right=le*1.8,He.shadow.camera.top=le*2.2,He.shadow.camera.bottom=-le*1.8,He.shadow.camera.near=.1,He.shadow.camera.far=le*8,He.shadow.bias=-8e-4,oe.add(He);let ze=new xs(16777215,.42);ze.position.set(le*2.1,le*1.4,-le*1.4),oe.add(ze);let qe=new Kn;qe.name="box",oe.add(qe),b.current=qe;let et=R.min[1]-Math.max(.2,le*.006),ne=new gn(new Ks(le*3.2,72),new cr({color:1846074,opacity:.16,transparent:!0}));ne.rotation.x=-Math.PI/2,ne.position.set(Ae.x,et,Ae.z),ne.receiveShadow=!0,ne.name="ground",oe.add(ne);let me=new gr(le*4.2,18,13358818,15002353);return me.position.y=et-.03,me.material.opacity=.26,me.material.transparent=!0,oe.add(me),h(Rr),()=>{G.dispose(),G.domElement.parentNode&&G.domElement.parentNode.removeChild(G.domElement),S.current=null,A.current=null,M.current=null,b.current=null}},[R]),(0,ht.useEffect)(()=>{let N=b.current;if(!N||!n||!R)return;for(;N.children.length>0;)N.children.pop().traverse?.(Ae=>{Ae.geometry&&Ae.geometry.dispose(),Ae.material&&Ae.material.dispose()});let G=Number(i.box.dimensions&&i.box.dimensions.boardThicknessMm)||.42;for(let oe of n.nodes){let Ae=Mv(oe.polygon,G);if(!Ae)continue;let le=oe.color||ld[oe.kind]||ld.panel,Fe=new hr({color:wv(le,.015),roughness:.72,metalness:.01,side:Mn,envMapIntensity:.45}),He=new gn(Ae,Fe);He.matrixAutoUpdate=!1,He.castShadow=!0,He.receiveShadow=!0,He.userData.nodeId=oe.id;let ze=new Qs(Ae,28),qe=new Ii({color:4281963,transparent:!0,opacity:.82}),et=new us(ze,qe);He.add(et),N.add(He)}p("")},[n,R,i.box.dimensions]),(0,ht.useEffect)(()=>{let N=S.current,G=M.current;if(!N||!G)return;let oe=Math.max(1,f.width),Ae=Math.max(1,f.height);N.setSize(oe,Ae,!1),G.aspect=oe/Ae,G.updateProjectionMatrix()},[f]),(0,ht.useEffect)(()=>{let N=0,G=0,oe=-1,Ae=null,le=Fe=>{let He=S.current,ze=A.current,qe=M.current,et=b.current,ne=E.current;if(He&&ze&&qe&&et&&ne){let me=G?Math.min(.08,(Fe-G)/1e3):0;if(G=Fe,P.current){let ge=Math.min(1,w.current+me/(_v/1e3));w.current=ge,a(ge),ge>=1&&(P.current=!1,l(!1))}let fe=w.current;if(fe!==oe&&(oe=fe,n)){let ge=Cs(n,fe);for(let $e=0;$e<n.nodes.length;$e+=1){let Oe=et.children[$e];Oe&&(Oe.matrix.copy(Sv(ge[$e])),Oe.matrixWorldNeedsUpdate=!0)}}let ke=U.current;if(ke!==Ae){Ae=ke;let ge=ke.pitch,$e=ke.yaw,Oe=i.box.fold&&i.box.fold.foldedBBox&&Array.isArray(i.box.fold.foldedBBox.size)?i.box.fold.foldedBBox.size:R.size,ct=Math.max(10,Oe[0]||1,Oe[1]||1,Oe[2]||1),ut=Math.max(ne.radius*.9,ct*.95/(2*Math.tan(34*Math.PI/180/2)))/Jo(ke.zoom,.5,4),xt=new F(Math.sin($e)*Math.cos(ge),Math.sin(ge),Math.cos($e)*Math.cos(ge));qe.position.copy(ne.center).addScaledVector(xt,ut),qe.lookAt(ne.center),qe.updateProjectionMatrix()}He.render(ze,qe)}N=requestAnimationFrame(le)};return N=requestAnimationFrame(le),()=>cancelAnimationFrame(N)},[n]);let O=(0,ht.useCallback)(N=>{if(N.button!==0&&N.pointerType==="mouse")return;let G=S.current&&S.current.domElement;if(G){x.current={x:N.clientX,y:N.clientY,yaw:U.current.yaw,pitch:U.current.pitch};try{G.setPointerCapture(N.pointerId)}catch{}}},[]),W=(0,ht.useCallback)(N=>{let G=x.current;if(!G)return;let oe={...U.current,yaw:G.yaw+(N.clientX-G.x)*.0085,pitch:Jo(G.pitch+(N.clientY-G.y)*.006,-od,od)};U.current=oe,h(oe)},[]),C=(0,ht.useCallback)(N=>{let G=S.current&&S.current.domElement;if(x.current=null,G&&N&&typeof N.pointerId=="number")try{G.hasPointerCapture&&G.hasPointerCapture(N.pointerId)&&G.releasePointerCapture(N.pointerId)}catch{}},[]),V=(0,ht.useCallback)(()=>{U.current=Rr,h(Rr)},[]),Q=(0,ht.useCallback)(()=>{if(n){if(P.current){P.current=!1,l(!1);return}w.current>=.999&&(w.current=0,a(0)),P.current=!0,l(!0)}},[n]),q=(0,ht.useCallback)(N=>{if(!n)return;P.current=!1,l(!1);let G=Or(n,N);w.current=G,a(G)},[n]);if((0,ht.useEffect)(()=>{let N=S.current&&S.current.domElement;if(!N)return;let G=oe=>{oe.preventDefault();let Ae=U.current,le={...Ae,zoom:Jo(Ae.zoom*Math.exp(-oe.deltaY*.0014),.5,4)};U.current=le,h(le)};return N.addEventListener("wheel",G,{passive:!1}),()=>N.removeEventListener("wheel",G)}),!n&&!s)return i.svgAnalysis||i.spec&&i.spec.style==="custom-svg"?(0,Ie.jsx)(cd,{title:"上传 SVG 只有 2D 刀版数据",desc:"SVG 未提供折叠树/盒高/拼装关系，无法自动生成 3D 折叠。请切到「2D 刀模」查看刀线与工艺分色图层；需要 3D 请使用参数化盒型。"}):(0,Ie.jsx)(cd,{title:"方案没有折叠树或网格数据",desc:"这个 .pack 只有刀模/拼版等 2D 数据。用 pack_scheme_generate 或 pack_3d_export 重新生成，即可查看 3D 折叠动画。"});let ae=n?Fr(n,r):{rows:[],activeIndex:-1},J=ae.activeIndex>=0?ae.rows[ae.activeIndex]:null,D=J||ae.rows.find(N=>N.state==="pending")||null,Y=r>=.999?"全部折叠阶段已完成，盒体处于完全折合状态。":D?D.description||"沿压痕把"+D.label+"折到目标角度。":"拖动进度查看折叠过程。",ue=t&&t.foldedBBox&&Array.isArray(t.foldedBBox.size)?t.foldedBBox.size:null,Le=i.box.flat.widthMm>0?[i.box.flat.widthMm,i.box.flat.heightMm]:null;return(0,Ie.jsxs)("div",{className:"fpack-viewer",children:[(0,Ie.jsxs)("div",{className:"fpack-viewer-stage",children:[(0,Ie.jsxs)("div",{className:"fpack-viewer-toolbar",children:[(0,Ie.jsxs)("button",{type:"button",className:"fpack-btn is-primary",onClick:Q,"aria-label":o?"暂停折叠动画":"播放折叠动画",disabled:!n,children:[(0,Ie.jsx)(Bi,{name:o?"pause":"play",size:12}),(0,Ie.jsx)("span",{children:o?"暂停":"播放"})]}),(0,Ie.jsxs)("button",{type:"button",className:"fpack-btn",onClick:()=>{P.current=!1,l(!1),w.current=0,a(0)},disabled:!n,children:[(0,Ie.jsx)(Bi,{name:"unfold",size:12}),(0,Ie.jsx)("span",{children:"展开"})]}),(0,Ie.jsxs)("button",{type:"button",className:"fpack-btn",onClick:()=>{P.current=!1,l(!1),w.current=1,a(1)},disabled:!n,children:[(0,Ie.jsx)(Bi,{name:"fold",size:12}),(0,Ie.jsx)("span",{children:"折合"})]}),(0,Ie.jsxs)("label",{className:"fpack-field fpack-progress-field",children:[(0,Ie.jsx)("span",{className:"fpack-field-label",children:"折叠进度"}),(0,Ie.jsx)("input",{className:"fpack-slider",type:"range",min:"0",max:"1000",step:"1",value:Math.round(r*1e3),onChange:N=>{let G=Number(N.target.value)/1e3;P.current=!1,l(!1),w.current=G,a(G)},"aria-label":"折叠进度",disabled:!n}),(0,Ie.jsx)("span",{className:"fpack-field-value",children:un(r*100,0)})]}),(0,Ie.jsx)("span",{className:"fpack-toolbar-spacer"}),(0,Ie.jsxs)("button",{type:"button",className:"fpack-btn",onClick:V,"aria-label":"适配视图并重置视角",children:[(0,Ie.jsx)(Bi,{name:"fit",size:12}),(0,Ie.jsx)("span",{children:"适配视图"})]})]}),(0,Ie.jsxs)("div",{className:"fpack-canvas-wrap",ref:m,onPointerDown:O,onPointerMove:W,onPointerUp:C,onPointerCancel:C,onPointerLeave:N=>{x.current&&!N.buttons&&C(N)},onDoubleClick:V,children:[(0,Ie.jsxs)("div",{className:"fpack-canvas-overlay",children:[(0,Ie.jsxs)("span",{className:"fpack-canvas-chip",children:[(0,Ie.jsx)(Bi,{name:"cube",size:11}),s?"静态折合网格":"真实板厚 · "+n.nodes.length+" 面板"]}),s?null:(0,Ie.jsx)("span",{className:"fpack-canvas-chip "+(J?"is-accent":""),children:J?J.label:r>=.999?"已折合":"平面展开"}),ue?(0,Ie.jsx)("span",{className:"fpack-canvas-chip",children:wi(ue[0],ue[1],ue[2])}):null]}),u?(0,Ie.jsxs)("div",{className:"fpack-canvas-fallback",role:"alert",children:[(0,Ie.jsx)("div",{className:"fpack-empty-title",children:"3D 视图不可用"}),(0,Ie.jsxs)("div",{className:"fpack-empty-desc",children:[u,"。可切到「2D 刀模」查看结构图。"]})]}):null,(0,Ie.jsx)("span",{className:"fpack-canvas-hint",children:"拖拽旋转 · 滚轮缩放 · 双击复位"})]})]}),(0,Ie.jsxs)("aside",{className:"fpack-steps",children:[(0,Ie.jsxs)("div",{className:"fpack-steps-head",children:[(0,Ie.jsx)("span",{className:"fpack-steps-title",children:"折叠步骤"}),n?(0,Ie.jsxs)("span",{className:"fpack-steps-count",children:[ae.rows.filter(N=>N.state==="done").length,"/",ae.rows.length]}):(0,Ie.jsx)("span",{className:"fpack-tag",children:"静态"})]}),n?(0,Ie.jsx)("div",{className:"fpack-step-list",children:ae.rows.map((N,G)=>(0,Ie.jsxs)("button",{type:"button",className:"fpack-step is-"+N.state,onClick:()=>q(N.id),"aria-label":"跳到折叠阶段："+N.label,title:N.description||N.label,children:[(0,Ie.jsx)("span",{className:"fpack-step-index",children:G+1}),(0,Ie.jsxs)("span",{className:"fpack-step-main",children:[(0,Ie.jsx)("span",{className:"fpack-step-name",children:N.label}),(0,Ie.jsx)("span",{className:"fpack-step-bar",children:(0,Ie.jsx)("span",{className:"fpack-step-fill",style:{width:Math.round(N.progress*100)+"%"}})})]}),(0,Ie.jsxs)("span",{className:"fpack-step-pct",children:[Math.round(N.progress*100),"%"]})]},N.id))}):(0,Ie.jsx)("div",{className:"fpack-steps-note",children:"方案没有折叠树，按完全折合网格静态显示，不能播放折叠动画。"}),(0,Ie.jsxs)("div",{className:"fpack-step-desc",children:[(0,Ie.jsx)(Bi,{name:"alert",size:12}),(0,Ie.jsx)("span",{children:Y})]}),(0,Ie.jsxs)("div",{className:"fpack-steps-meta",children:[Le?(0,Ie.jsxs)("span",{children:["展开 ",ot(Le[0],0)," × ",ot(Le[1],0)]}):null,(0,Ie.jsx)("span",{children:"真实板厚 · 刚体运动学"}),_?(0,Ie.jsx)("span",{className:"fpack-tag",children:"已减少动效"}):null]})]})]})}var bt=Tt("react");var Ne=Tt("react/jsx-runtime"),Ev=5200,Av=.35,Tv=6,ud=1.32,dd={yaw:-.62,pitch:.42,zoom:1};function Vi(i,e,t){return i<e?e:i>t?t:i}function Cv(i){let e={surface:"#ffffff",surfaceMuted:"#f8fafc",line:"#e4e9f1",ink:"#0b1526",ink3:"#7d8b9c",accent:"#2f6fed",amber:"#d97706"};if(typeof window>"u"||!window.getComputedStyle||!i)return e;let t=null;try{t=window.getComputedStyle(i)}catch{return e}let n=(s,r)=>{try{return t.getPropertyValue(s).trim()||r}catch{return r}};return{surface:n("--surface",e.surface),surfaceMuted:n("--surface-muted",e.surfaceMuted),line:n("--line",e.line),ink:n("--ink",e.ink),ink3:n("--ink-3",e.ink3),accent:n("--accent",e.accent),amber:n("--amber",e.amber)}}function Ko(i){let e=typeof i=="string"?i.trim():"";return/^#[0-9a-fA-F]{3}$/.test(e)?[parseInt(e[1]+e[1],16),parseInt(e[2]+e[2],16),parseInt(e[3]+e[3],16)]:/^#[0-9a-fA-F]{6}$/.test(e)?[parseInt(e.slice(1,3),16),parseInt(e.slice(3,5),16),parseInt(e.slice(5,7),16)]:[201,215,232]}function $o(i,e,t){let n=Vi(Math.round(i[0]*e),0,255),s=Vi(Math.round(i[1]*e),0,255),r=Vi(Math.round(i[2]*e),0,255);return"rgba("+n+","+s+","+r+","+t+")"}function Rv(i,e,t){let n=Math.cos(e),s=Math.sin(e),r=Math.cos(t),a=Math.sin(t);return o=>{let l=o[0]-i[0],c=o[1]-i[1],h=o[2]-i[2],f=l*n+h*s,d=-l*s+h*n,u=c*r-d*a,p=c*a+d*r;return[f,u,p]}}function Pv(i,e){let t=Cs(i,e),n=Zc(i,t),s=[];for(let r=0;r<i.nodes.length;r+=1){let a=i.nodes[r],o=t[r],l=a.polygon.map(u=>Ts(o,u)),c=Yc(a.polygon),h=Ko(Jc(a)),f=0,d=[];for(let u of c){let p=l[u[0]],_=l[u[1]],g=l[u[2]];!p||!_||!g||(d.push({points:[p,_,g],base:h}),f+=(p[1]+_[1]+g[1])/3)}s.push({id:a.id,name:a.name,kind:a.kind,opacity:a.opacity,faces:d,outline:l,depthHint:f,stageProgress:a.stageRef?Vi((e-a.stageRef.start)/Math.max(1e-6,a.stageRef.end-a.stageRef.start),0,1):e})}return{groups:s,bounds:n}}function Iv(i){let e=i.vertices,t=[],n=[];for(let a of i.faces){let o=e[a[0]];for(let l=1;l+1<a.length;l+=1){let c=e[a[l]],h=e[a[l+1]];!o||!c||!h||n.push({points:[o,c,h],base:[176,193,214]})}}t.push({id:"mesh",name:"折合网格",kind:"panel",opacity:1,faces:n,outline:[],depthHint:0,stageProgress:1});let s=[1/0,1/0,1/0],r=[-1/0,-1/0,-1/0];for(let a of e)for(let o=0;o<3;o+=1)a[o]<s[o]&&(s[o]=a[o]),a[o]>r[o]&&(r[o]=a[o]);return s[0]===1/0&&(s=[-1,-1,-1],r=[1,1,1]),{groups:t,bounds:{min:s,max:r}}}function Nv(i){return[(i.min[0]+i.max[0])/2,(i.min[1]+i.max[1])/2,(i.min[2]+i.max[2])/2]}function fd(i){let e=[i.max[0]-i.min[0],i.max[1]-i.min[1],i.max[2]-i.min[2]];return Math.max(1,Math.hypot(e[0],e[1],e[2])/2)}function Lv(i,e){let t=0;for(let n of i)t+=e-n[2];return t/i.length}function kv(i,e,t,n){let s=i.getContext("2d");if(!s)return!1;let{theme:r,camera:a,geometry:o,staticRadius:l,meshMode:c}=n;s.clearRect(0,0,e,t);let h=s.createRadialGradient(e*.45,t*.34,Math.min(e,t)*.1,e*.5,t*.5,Math.max(e,t)*.78);h.addColorStop(0,r.surface),h.addColorStop(1,r.surfaceMuted),s.fillStyle=h,s.fillRect(0,0,e,t);let f=Nv(o.bounds),d=l*3.2,u=Rv(f,a.yaw,a.pitch),p=[],_=o.groups.map(R=>{let O=[];for(let V of R.faces){let Q=V.points.map(u),q=Q.map(J=>d-J[2]),ae=q.reduce((J,D)=>J+D,0)/q.length;O.push({points:Q,depths:q,avgDepth:ae,base:V.base});for(let J of Q)p.push(J)}let W=R.outline.map(u),C=W.length>0?Lv(W,d):0;return{...R,faces:O,outline:W,depth:O.length>0?O.reduce((V,Q)=>V+Q.avgDepth,0)/O.length:C}});if(p.length===0)return!1;let g=1/0,m=-1/0,S=1/0,A=-1/0;for(let R of p){let O=d-R[2],W=R[0]/O,C=R[1]/O;W<g&&(g=W),W>m&&(m=W),C<S&&(S=C),C>A&&(A=C)}let M=Math.max(1e-6,m-g),b=Math.max(1e-6,A-S),E=Math.min(e*.86/M,t*.86/b),x=(g+m)/2,w=(S+A)/2,U=R=>{let O=d-R[2],W=E*a.zoom/O;return{x:e/2+W*(R[0]-x),y:t/2-W*(R[1]-w),depth:O}},P=(()=>{let R=[-.42,.58,.7],O=Math.hypot(R[0],R[1],R[2]);return[R[0]/O,R[1]/O,R[2]/O]})();_.sort((R,O)=>O.depth-R.depth),s.lineJoin="round";for(let R of _){let O=Vi(R.opacity,.05,1);for(let W of R.faces){let[C,V,Q]=W.points,q=V[0]-C[0],ae=V[1]-C[1],J=V[2]-C[2],D=Q[0]-C[0],Y=Q[1]-C[1],ue=Q[2]-C[2],Le=ae*ue-J*Y,N=J*D-q*ue,G=q*Y-ae*D,oe=Math.hypot(Le,N,G)||1;Le/=oe,N/=oe,G/=oe;let le=.52+.62*Math.abs(Le*P[0]+N*P[1]+G*P[2]),Fe=U(C),He=U(V),ze=U(Q);[Fe,He,ze].every(qe=>Number.isFinite(qe.x)&&Number.isFinite(qe.y))&&(s.beginPath(),s.moveTo(Fe.x,Fe.y),s.lineTo(He.x,He.y),s.lineTo(ze.x,ze.y),s.closePath(),s.fillStyle=$o(W.base,le,O),s.fill())}if(R.outline.length>=3){s.beginPath();let W=!1;for(let C of R.outline){let V=U(C);if(!Number.isFinite(V.x)||!Number.isFinite(V.y)){W=!1;continue}W?s.lineTo(V.x,V.y):(s.moveTo(V.x,V.y),W=!0)}if(W){s.closePath();let C=R.outline.length>0?Ko(Dv(R.kind)):[128,128,128];s.strokeStyle=$o(C,.55,.6*O),s.lineWidth=.8,s.stroke()}}}if(!c){let R=o.bounds.min[1],W=[[o.bounds.min[0],R,o.bounds.min[2]],[o.bounds.max[0],R,o.bounds.min[2]],[o.bounds.max[0],R,o.bounds.max[2]],[o.bounds.min[0],R,o.bounds.max[2]]].map(C=>U(u(C)));s.beginPath(),W.forEach((C,V)=>{V===0?s.moveTo(C.x,C.y):s.lineTo(C.x,C.y)}),s.closePath(),s.fillStyle=$o(Ko(r.ink3),1,.06),s.fill(),s.strokeStyle=$o(Ko(r.line),1,.55),s.lineWidth=.7,s.stroke()}return!0}function Dv(i){let e={panel:"#c9d7e8",glue:"#e4cfa8",dust:"#b7d3c4",tuck:"#b9c9e8",lip:"#d7c3e2",major:"#b9c9e8",minor:"#c8dccf"};return e[i]||e.panel}function zi({name:i,size:e=13}){let t={play:(0,Ne.jsx)("path",{d:"M8 5v14l11-7L8 5Z"}),pause:(0,Ne.jsx)("path",{d:"M9 5v14M15 5v14"}),unfold:(0,Ne.jsx)("path",{d:"M4 8V4h4M20 8V4h-4M4 16v4h4M20 16v4h-4M8 12h8"}),fold:(0,Ne.jsx)("path",{d:"M9 4 4 8l5 4M15 4l5 4-5 4M9 20l-5-4 5-4M15 20l5-4-5-4"}),fit:(0,Ne.jsx)("path",{d:"M4 9V5h4M20 9V5h-4M4 15v4h4M20 15v4h-4"}),cube:(0,Ne.jsxs)(Ne.Fragment,{children:[(0,Ne.jsx)("path",{d:"M12 3 4 7v10l8 4 8-4V7l-8-4Z"}),(0,Ne.jsx)("path",{d:"M4 7l8 4 8-4M12 11v10"})]}),alert:(0,Ne.jsxs)(Ne.Fragment,{children:[(0,Ne.jsx)("path",{d:"M12 3 2.8 20h18.4L12 3Z"}),(0,Ne.jsx)("path",{d:"M12 9v5M12 17v.4"})]})};return(0,Ne.jsx)("svg",{width:e,height:e,viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:"1.8",strokeLinecap:"round",strokeLinejoin:"round","aria-hidden":"true",children:t[i]||t.cube})}function Uv({title:i,desc:e}){return(0,Ne.jsxs)("div",{className:"fpack-empty",children:[(0,Ne.jsx)("div",{className:"fpack-empty-icon","aria-hidden":"true",children:(0,Ne.jsx)(zi,{name:"cube",size:18})}),(0,Ne.jsx)("div",{className:"fpack-empty-title",children:i}),(0,Ne.jsx)("div",{className:"fpack-empty-desc",children:e})]})}function pd({scene:i}){let e=i.box.fold,t=(0,bt.useMemo)(()=>Wi(e),[e]),n=!t&&i.box.mesh.vertices.length>=3,s=i.box.mesh,[r,a]=(0,bt.useState)(1),[o,l]=(0,bt.useState)(!1),[c,h]=(0,bt.useState)(dd),[f,d]=(0,bt.useState)({width:0,height:0}),[u,p]=(0,bt.useState)(""),[_,g]=(0,bt.useState)(!1),m=(0,bt.useRef)(null),S=(0,bt.useRef)(null),A=(0,bt.useRef)(0),M=(0,bt.useRef)(null),b=(0,bt.useMemo)(()=>t?Pv(t,r):n?Iv(s):null,[t,s,n,r]),E=(0,bt.useMemo)(()=>{if(t)return fd(Ur(t,8));if(n){let D={min:[1/0,1/0,1/0],max:[-1/0,-1/0,-1/0]};for(let Y of s.vertices)for(let ue=0;ue<3;ue+=1)Y[ue]<D.min[ue]&&(D.min[ue]=Y[ue]),Y[ue]>D.max[ue]&&(D.max[ue]=Y[ue]);return fd(D)}return 1},[t,n,s]),x=(0,bt.useMemo)(()=>Cv(m.current),[f.width,f.height]);(0,bt.useEffect)(()=>{if(typeof window>"u"||!window.matchMedia)return;let D=null;try{D=window.matchMedia("(prefers-reduced-motion: reduce)")}catch{return}g(!!D.matches);let Y=ue=>g(!!ue.matches);if(typeof D.addEventListener=="function")return D.addEventListener("change",Y),()=>D.removeEventListener("change",Y)},[]),(0,bt.useEffect)(()=>{A.current=r},[r]),(0,bt.useEffect)(()=>{let D=m.current;if(!D||typeof ResizeObserver>"u")return;let Y=new ResizeObserver(Le=>{let N=Le[0];if(!N)return;let G=N.contentRect;d({width:Math.max(0,Math.round(G.width)),height:Math.max(0,Math.round(G.height))})});Y.observe(D);let ue=D.getBoundingClientRect();return d({width:Math.max(0,Math.round(ue.width)),height:Math.max(0,Math.round(ue.height))}),()=>Y.disconnect()},[]),(0,bt.useEffect)(()=>{let D=S.current;if(!D)return;let Y=typeof window<"u"?Math.min(2,window.devicePixelRatio||1):1,ue=Math.max(1,f.width||640),Le=Math.max(1,f.height||420);D.width=Math.round(ue*Y),D.height=Math.round(Le*Y),D.style.width=ue+"px",D.style.height=Le+"px";let N=D.getContext("2d");if(!N){p("当前环境不支持 Canvas 2D");return}if(N.setTransform(Y,0,0,Y,0,0),!!b)try{let G=kv(D,ue,Le,{theme:x,camera:c,geometry:b,staticRadius:E,meshMode:n});p(G?"":"没有可渲染的几何图形")}catch(G){p("3D 预览渲染失败："+(G instanceof Error?G.message:String(G)))}},[b,c,f,x,E,n]),(0,bt.useEffect)(()=>{if(!o)return;let D=0,Y=0,ue=Le=>{Y||(Y=Le);let N=Math.min(.06,(Le-Y)/1e3);Y=Le;let G=A.current+N/(Ev/1e3);if(G>=1){A.current=1,a(1),l(!1);return}A.current=G,a(G),D=requestAnimationFrame(ue)};return D=requestAnimationFrame(ue),()=>cancelAnimationFrame(D)},[o]),(0,bt.useEffect)(()=>{let D=S.current;if(!D)return;let Y=ue=>{ue.preventDefault();let Le=Math.exp(-ue.deltaY*.0014);h(N=>({...N,zoom:Vi(N.zoom*Le,Av,Tv)}))};return D.addEventListener("wheel",Y,{passive:!1}),()=>D.removeEventListener("wheel",Y)},[]);let w=(0,bt.useCallback)(D=>{if(D.button!==0&&D.pointerType==="mouse")return;let Y=S.current;if(Y){M.current={x:D.clientX,y:D.clientY,yaw:c.yaw,pitch:c.pitch};try{Y.setPointerCapture(D.pointerId)}catch{}}},[c.yaw,c.pitch]),U=(0,bt.useCallback)(D=>{let Y=M.current;if(!Y)return;let ue=D.clientX-Y.x,Le=D.clientY-Y.y;h(N=>({...N,yaw:Y.yaw+ue*.0085,pitch:Vi(Y.pitch+Le*.006,-ud,ud)}))},[]),P=(0,bt.useCallback)(D=>{let Y=S.current;if(M.current=null,Y&&D&&typeof D.pointerId=="number")try{Y.hasPointerCapture&&Y.hasPointerCapture(D.pointerId)&&Y.releasePointerCapture(D.pointerId)}catch{}},[]),R=(0,bt.useCallback)(()=>{h(dd)},[]),O=(0,bt.useCallback)(()=>{if(t){if(o){l(!1);return}A.current>=.999&&(A.current=0,a(0)),l(!0)}},[t,o]),W=(0,bt.useCallback)(D=>{if(!t)return;l(!1);let Y=Or(t,D);A.current=Y,a(Y)},[t]);if(!b)return(0,Ne.jsx)(Uv,{title:i.svgAnalysis||i.spec&&i.spec.style==="custom-svg"?"上传 SVG 只有 2D 刀版数据":"方案没有折叠树或网格数据",desc:i.svgAnalysis||i.spec&&i.spec.style==="custom-svg"?"SVG 未提供折叠树/盒高/拼装关系，无法自动生成 3D 折叠。请切到「2D 刀模」查看刀线与工艺分色图层；需要 3D 请使用参数化盒型。":"这个 .pack 只有刀模/拼版等 2D 数据。用 pack_scheme_generate 或 pack_3d_export 重新生成，即可查看 3D 折叠动画。"});let C=t?Fr(t,r):{rows:[],activeIndex:-1},V=C.activeIndex>=0?C.rows[C.activeIndex]:null,Q=V||C.rows.find(D=>D.state==="pending")||null,q=r>=.999?"全部折叠阶段已完成，盒体处于完全折合状态。":Q?Q.description||"沿压痕把"+Q.label+"折到目标角度。":"拖动进度查看折叠过程。",ae=e&&e.foldedBBox&&Array.isArray(e.foldedBBox.size)?e.foldedBBox.size:null,J=i.box.flat.widthMm>0?[i.box.flat.widthMm,i.box.flat.heightMm]:null;return(0,Ne.jsxs)("div",{className:"fpack-viewer",children:[(0,Ne.jsxs)("div",{className:"fpack-viewer-stage",children:[(0,Ne.jsxs)("div",{className:"fpack-viewer-toolbar",children:[(0,Ne.jsxs)("button",{type:"button",className:"fpack-btn is-primary",onClick:O,"aria-label":o?"暂停折叠动画":"播放折叠动画",title:o?"暂停":"播放",disabled:!t,children:[(0,Ne.jsx)(zi,{name:o?"pause":"play",size:12}),(0,Ne.jsx)("span",{children:o?"暂停":"播放"})]}),(0,Ne.jsxs)("button",{type:"button",className:"fpack-btn",onClick:()=>{l(!1),A.current=0,a(0)},"aria-label":"展开到平面刀模状态",disabled:!t,children:[(0,Ne.jsx)(zi,{name:"unfold",size:12}),(0,Ne.jsx)("span",{children:"展开"})]}),(0,Ne.jsxs)("button",{type:"button",className:"fpack-btn",onClick:()=>{l(!1),A.current=1,a(1)},"aria-label":"折合到成品盒体状态",disabled:!t,children:[(0,Ne.jsx)(zi,{name:"fold",size:12}),(0,Ne.jsx)("span",{children:"折合"})]}),(0,Ne.jsxs)("label",{className:"fpack-field fpack-progress-field",children:[(0,Ne.jsx)("span",{className:"fpack-field-label",children:"折叠进度"}),(0,Ne.jsx)("input",{className:"fpack-slider",type:"range",min:"0",max:"1000",step:"1",value:Math.round(r*1e3),onChange:D=>{let Y=Number(D.target.value)/1e3;l(!1),A.current=Y,a(Y)},"aria-label":"折叠进度",disabled:!t}),(0,Ne.jsx)("span",{className:"fpack-field-value",children:un(r*100,0)})]}),(0,Ne.jsx)("span",{className:"fpack-toolbar-spacer"}),(0,Ne.jsxs)("button",{type:"button",className:"fpack-btn",onClick:R,"aria-label":"适配视图并重置视角",children:[(0,Ne.jsx)(zi,{name:"fit",size:12}),(0,Ne.jsx)("span",{children:"适配视图"})]})]}),(0,Ne.jsxs)("div",{className:"fpack-canvas-wrap",ref:m,onPointerDown:w,onPointerMove:U,onPointerUp:P,onPointerCancel:P,onPointerLeave:D=>{M.current&&!D.buttons&&P(D)},onDoubleClick:R,children:[(0,Ne.jsx)("canvas",{ref:S,className:"fpack-canvas",role:"img","aria-label":"盒型 3D 折叠预览，可拖拽旋转、滚轮缩放"}),(0,Ne.jsxs)("div",{className:"fpack-canvas-overlay",children:[(0,Ne.jsxs)("span",{className:"fpack-canvas-chip",children:[(0,Ne.jsx)(zi,{name:"cube",size:11}),n?"静态折合网格":"折叠树 "+t.nodes.length+" 节点"]}),n?null:(0,Ne.jsx)("span",{className:"fpack-canvas-chip "+(V?"is-accent":""),children:V?V.label:r>=.999?"已折合":"平面展开"}),ae?(0,Ne.jsx)("span",{className:"fpack-canvas-chip",children:wi(ae[0],ae[1],ae[2])}):null]}),u?(0,Ne.jsxs)("div",{className:"fpack-canvas-fallback",role:"alert",children:[(0,Ne.jsx)("div",{className:"fpack-empty-title",children:"3D 视图不可用"}),(0,Ne.jsxs)("div",{className:"fpack-empty-desc",children:[u,"。可切到「2D 刀模」查看结构图。"]})]}):null,(0,Ne.jsx)("span",{className:"fpack-canvas-hint",children:"拖拽旋转 · 滚轮缩放 · 双击复位"})]})]}),(0,Ne.jsxs)("aside",{className:"fpack-steps",children:[(0,Ne.jsxs)("div",{className:"fpack-steps-head",children:[(0,Ne.jsx)("span",{className:"fpack-steps-title",children:"折叠步骤"}),t?(0,Ne.jsxs)("span",{className:"fpack-steps-count",children:[C.rows.filter(D=>D.state==="done").length,"/",C.rows.length]}):(0,Ne.jsx)("span",{className:"fpack-tag",children:"静态"})]}),t?(0,Ne.jsx)("div",{className:"fpack-step-list",children:C.rows.map((D,Y)=>(0,Ne.jsxs)("button",{type:"button",className:"fpack-step is-"+D.state,onClick:()=>W(D.id),"aria-label":"跳到折叠阶段："+D.label,title:D.description||D.label,children:[(0,Ne.jsx)("span",{className:"fpack-step-index",children:Y+1}),(0,Ne.jsxs)("span",{className:"fpack-step-main",children:[(0,Ne.jsx)("span",{className:"fpack-step-name",children:D.label}),(0,Ne.jsx)("span",{className:"fpack-step-bar",children:(0,Ne.jsx)("span",{className:"fpack-step-fill",style:{width:Math.round(D.progress*100)+"%"}})})]}),(0,Ne.jsxs)("span",{className:"fpack-step-pct",children:[Math.round(D.progress*100),"%"]})]},D.id))}):(0,Ne.jsx)("div",{className:"fpack-steps-note",children:"方案没有折叠树，按完全折合网格静态显示，不能播放折叠动画。"}),(0,Ne.jsxs)("div",{className:"fpack-step-desc",children:[(0,Ne.jsx)(zi,{name:"alert",size:12}),(0,Ne.jsx)("span",{children:q})]}),(0,Ne.jsxs)("div",{className:"fpack-steps-meta",children:[J?(0,Ne.jsxs)("span",{children:["展开 ",ot(J[0],0)," × ",ot(J[1],0)]}):null,(0,Ne.jsx)("span",{children:"刚体运动学示意"}),_?(0,Ne.jsx)("span",{className:"fpack-tag",children:"已减少动效"}):null]})]})]})}var Lc=Tt("react/jsx-runtime");function gd({scene:i}){let[e,t]=(0,md.useState)(!1);return e?(0,Lc.jsx)(pd,{scene:i}):(0,Lc.jsx)(hd,{scene:i,onUnavailable:()=>t(!0)})}var Gi=Tt("react");var PM=Tt("react"),he=Tt("react/jsx-runtime"),xd={package:(0,he.jsxs)(he.Fragment,{children:[(0,he.jsx)("path",{d:"M21 8 12 3 3 8v8l9 5 9-5V8Z"}),(0,he.jsx)("path",{d:"m3 8 9 5 9-5M12 13v8"})]}),box:(0,he.jsxs)(he.Fragment,{children:[(0,he.jsx)("path",{d:"M12 3 4 7v10l8 4 8-4V7l-8-4Z"}),(0,he.jsx)("path",{d:"M4 7l8 4 8-4M12 11v10"})]}),cube:(0,he.jsxs)(he.Fragment,{children:[(0,he.jsx)("path",{d:"M12 3 4 7v10l8 4 8-4V7l-8-4Z"}),(0,he.jsx)("path",{d:"M4 7l8 4 8-4M12 11v10"})]}),grid:(0,he.jsxs)(he.Fragment,{children:[(0,he.jsx)("rect",{x:"3",y:"3",width:"7",height:"7",rx:"1.5"}),(0,he.jsx)("rect",{x:"14",y:"3",width:"7",height:"7",rx:"1.5"}),(0,he.jsx)("rect",{x:"3",y:"14",width:"7",height:"7",rx:"1.5"}),(0,he.jsx)("rect",{x:"14",y:"14",width:"7",height:"7",rx:"1.5"})]}),layers:(0,he.jsxs)(he.Fragment,{children:[(0,he.jsx)("path",{d:"M12 3 3 8l9 5 9-5-9-5Z"}),(0,he.jsx)("path",{d:"m3 13 9 5 9-5M3 18l9 5 9-5"})]}),sheet:(0,he.jsxs)(he.Fragment,{children:[(0,he.jsx)("rect",{x:"4",y:"3",width:"16",height:"18",rx:"2"}),(0,he.jsx)("path",{d:"M8 8h8M8 12h8M8 16h5"})]}),list:(0,he.jsxs)(he.Fragment,{children:[(0,he.jsx)("path",{d:"M8 6h13M8 12h13M8 18h13"}),(0,he.jsx)("path",{d:"M3.5 6h.01M3.5 12h.01M3.5 18h.01"})]}),quote:(0,he.jsxs)(he.Fragment,{children:[(0,he.jsx)("path",{d:"M6 3h12a1 1 0 0 1 1 1v17l-3-2-2 2-2-2-2 2-2-2-3 2V4a1 1 0 0 1 1-1Z"}),(0,he.jsx)("path",{d:"M9 8h6M9 12h6"})]}),alert:(0,he.jsxs)(he.Fragment,{children:[(0,he.jsx)("path",{d:"M12 3 2.8 20h18.4L12 3Z"}),(0,he.jsx)("path",{d:"M12 9v5M12 17v.4"})]}),info:(0,he.jsxs)(he.Fragment,{children:[(0,he.jsx)("circle",{cx:"12",cy:"12",r:"9"}),(0,he.jsx)("path",{d:"M12 11v6M12 7.5v.4"})]}),check:(0,he.jsx)("path",{d:"M20 6 9 17l-5-5"}),chevron:(0,he.jsx)("path",{d:"m9 6 6 6-6 6"}),play:(0,he.jsx)("path",{d:"m8 5 11 7-11 7V5Z"}),pause:(0,he.jsx)(he.Fragment,{children:(0,he.jsx)("path",{d:"M9 5v14M15 5v14"})}),reset:(0,he.jsxs)(he.Fragment,{children:[(0,he.jsx)("path",{d:"M20 11a8 8 0 1 0-2.3 6"}),(0,he.jsx)("path",{d:"M20 5v6h-6"})]}),zoomIn:(0,he.jsxs)(he.Fragment,{children:[(0,he.jsx)("circle",{cx:"11",cy:"11",r:"7"}),(0,he.jsx)("path",{d:"m20 20-3.5-3.5M11 8v6M8 11h6"})]}),zoomOut:(0,he.jsxs)(he.Fragment,{children:[(0,he.jsx)("circle",{cx:"11",cy:"11",r:"7"}),(0,he.jsx)("path",{d:"m20 20-3.5-3.5M8 11h6"})]}),ruler:(0,he.jsxs)(he.Fragment,{children:[(0,he.jsx)("path",{d:"M3 17 17 3l4 4L7 21l-4-4Z"}),(0,he.jsx)("path",{d:"m12 6 2 2M9 9l2 2M6 12l2 2"})]}),truck:(0,he.jsxs)(he.Fragment,{children:[(0,he.jsx)("path",{d:"M3 6h11v11H3zM14 10h4l3 3v4h-7z"}),(0,he.jsx)("circle",{cx:"7",cy:"18",r:"2"}),(0,he.jsx)("circle",{cx:"18",cy:"18",r:"2"})]}),palette:(0,he.jsxs)(he.Fragment,{children:[(0,he.jsx)("circle",{cx:"12",cy:"12",r:"9"}),(0,he.jsx)("circle",{cx:"8",cy:"9",r:"1.2"}),(0,he.jsx)("circle",{cx:"15",cy:"8",r:"1.2"}),(0,he.jsx)("circle",{cx:"16",cy:"14",r:"1.2"})]}),clock:(0,he.jsxs)(he.Fragment,{children:[(0,he.jsx)("circle",{cx:"12",cy:"12",r:"9"}),(0,he.jsx)("path",{d:"M12 7v5l3.5 2"})]}),file:(0,he.jsxs)(he.Fragment,{children:[(0,he.jsx)("path",{d:"M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5Z"}),(0,he.jsx)("path",{d:"M14 3v5h5"})]}),factory:(0,he.jsxs)(he.Fragment,{children:[(0,he.jsx)("path",{d:"M3 20V9l6 3V9l6 3V5h6v15H3Z"}),(0,he.jsx)("path",{d:"M7 20v-4M12 20v-4M17 20v-4"})]}),fold:(0,he.jsxs)(he.Fragment,{children:[(0,he.jsx)("path",{d:"M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z"}),(0,he.jsx)("path",{d:"m9 9 2 2M15 9l-2 2M9 15l2-2M15 15l-2-2"})]}),ruler2:(0,he.jsx)(he.Fragment,{children:(0,he.jsx)("path",{d:"M4 20 20 4M7 17l2 2M11 13l2 2M15 9l2 2"})}),refresh:(0,he.jsxs)(he.Fragment,{children:[(0,he.jsx)("path",{d:"M20 11a8 8 0 1 0-2.3 6"}),(0,he.jsx)("path",{d:"M20 5v6h-6"})]})};function st({name:i,size:e=14}){let t=xd[i]||xd.info;return(0,he.jsx)("svg",{width:e,height:e,viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:"1.8",strokeLinecap:"round",strokeLinejoin:"round","aria-hidden":"true",children:t})}var De=Tt("react/jsx-runtime"),Fv=[{id:"cut",label:"刀线",color:"#c0392b"},{id:"crease",label:"压痕",color:"#2f6fed"},{id:"bleed",label:"出血",color:"#9aa7b8"},{id:"dim",label:"尺寸",color:"#5f6f82"},{id:"label",label:"标注",color:"#0b1526"}];function _i(i){return Array.isArray(i)?i.filter(e=>Array.isArray(e)&&e.length>=2&&Number.isFinite(Number(e[0]))&&Number.isFinite(Number(e[1]))).map(e=>[Number(e[0]),Number(e[1])]):[]}function Ov(i){return i==="crease"?"is-crease":i==="bleed"?"is-bleed":i==="perf"?"is-perf":i==="glue"?"is-glue":"is-cut"}function vd({flat:i,spec:e}){let[t,n]=(0,Gi.useState)(1),[s,r]=(0,Gi.useState)({cut:!0,crease:!0,bleed:!0,dim:!0,label:!0}),a=(0,Gi.useMemo)(()=>i&&Array.isArray(i.processLayers)?i.processLayers:[],[i]),o=(0,Gi.useMemo)(()=>(i&&Array.isArray(i.paths)?i.paths:[]).filter(b=>_i(b.points).length>=2),[i]),l=(0,Gi.useMemo)(()=>{let b=[];for(let E of o)for(let x of _i(E.points))b.push(x);for(let E of a)for(let x of E.paths||[])for(let w of _i(x.points))b.push(w);for(let E of i&&i.labels||[])b.push([Number(E.x)||0,Number(E.y)||0]);for(let E of i&&i.dims||[])b.push([Number(E.x1)||0,Number(E.y1)||0],[Number(E.x2)||0,Number(E.y2)||0]);return b.length===0?{minX:0,minY:0,maxX:100,maxY:100}:{minX:Math.min(...b.map(E=>E[0])),minY:Math.min(...b.map(E=>E[1])),maxX:Math.max(...b.map(E=>E[0])),maxY:Math.max(...b.map(E=>E[1]))}},[o,i]);if(!i||o.length===0)return(0,De.jsxs)("div",{className:"fpack-empty",children:[(0,De.jsx)("div",{className:"fpack-empty-icon",children:(0,De.jsx)(st,{name:"sheet",size:18})}),(0,De.jsx)("div",{className:"fpack-empty-title",children:"没有刀模展开数据"}),(0,De.jsx)("div",{className:"fpack-empty-desc",children:"方案 box.flat.paths 为空。请用 pack_2d_export 重新生成图纸数据，或在 3D 页签查看折合结构。"})]});let c=28,h=l.maxX-l.minX+c*2,f=l.maxY-l.minY+c*2,d=b=>c+(b-l.minX),u=b=>c+(l.maxY-b),p=(b,E=!1)=>b.map((x,w)=>(w===0?"M":"L")+d(x[0]).toFixed(2)+" "+u(x[1]).toFixed(2)).join(" ")+(E?" Z":""),_=b=>b.length>2&&Math.hypot(b[0][0]-b[b.length-1][0],b[0][1]-b[b.length-1][1])<.05,g=o.filter(b=>b.kind==="cut").length,m=o.filter(b=>b.kind==="crease").length,S=a.map(b=>({id:"process:"+b.id,label:b.name,color:b.color,layer:b})),A=[...Fv,...S],M=b=>s[b]!==!1;return(0,De.jsxs)("div",{className:"fpack-drawing",children:[(0,De.jsxs)("div",{className:"fpack-drawing-bar",children:[(0,De.jsxs)("div",{className:"fpack-drawing-title",children:[(0,De.jsx)(st,{name:"ruler",size:14}),(0,De.jsx)("span",{children:"刀模展开图"}),(0,De.jsxs)("span",{className:"fpack-muted",children:[i.widthMm," × ",i.heightMm," mm · 1:1 mm"]})]}),(0,De.jsx)("div",{className:"fpack-chips",children:A.map(b=>(0,De.jsxs)("button",{type:"button",className:"fpack-chip"+(M(b.id)?" is-on":""),onClick:()=>r(E=>({...E,[b.id]:!M(b.id)})),"aria-pressed":M(b.id),children:[(0,De.jsx)("span",{className:"fpack-chip-dot",style:{background:b.color}}),b.label]},b.id))}),(0,De.jsxs)("div",{className:"fpack-zoom",children:[(0,De.jsx)("button",{type:"button",className:"fpack-icon-btn",onClick:()=>n(b=>Math.max(.6,b-.15)),"aria-label":"缩小",children:(0,De.jsx)(st,{name:"zoomOut"})}),(0,De.jsxs)("span",{className:"fpack-zoom-value",children:[Math.round(t*100),"%"]}),(0,De.jsx)("button",{type:"button",className:"fpack-icon-btn",onClick:()=>n(b=>Math.min(2.4,b+.15)),"aria-label":"放大",children:(0,De.jsx)(st,{name:"zoomIn"})}),(0,De.jsx)("button",{type:"button",className:"fpack-btn is-sm",onClick:()=>n(1),children:"适配"})]})]}),(0,De.jsxs)("div",{className:"fpack-drawing-body",children:[(0,De.jsx)("div",{className:"fpack-drawing-scroll scroll-thin",children:(0,De.jsx)("div",{className:"fpack-drawing-canvas",style:{width:Math.round(t*100)+"%"},children:(0,De.jsxs)("svg",{className:"fpack-svg",viewBox:"0 0 "+h+" "+f,role:"img","aria-label":"刀模展开图 "+i.widthMm+"×"+i.heightMm+" 毫米",children:[(0,De.jsx)("rect",{x:"0",y:"0",width:h,height:f,fill:"transparent"}),M("bleed")?o.filter(b=>b.kind==="bleed").map((b,E)=>(0,De.jsx)("path",{className:"is-bleed",d:p(_i(b.points),!0)},"b"+E)):null,M("crease")?o.filter(b=>b.kind==="crease").map((b,E)=>(0,De.jsx)("path",{className:"is-crease",d:p(_i(b.points))},"c"+E)):null,M("cut")?o.filter(b=>b.kind==="cut"||b.kind==="perf"||b.kind==="glue").map((b,E)=>(0,De.jsx)("path",{className:"is-cut "+(b.kind!=="cut"?Ov(b.kind):""),d:p(_i(b.points),_(_i(b.points)))},"k"+E)):null,S.map(b=>M(b.id)?(b.layer.paths||[]).map((E,x)=>{let w=_i(E.points);return w.length<2?null:(0,De.jsx)("path",{d:p(w,_(w)),fill:E.filled?b.color:"none",fillOpacity:E.filled?.22:0,stroke:b.color,strokeWidth:.55},b.id+"-"+x)}):null),M("label")?(i.labels||[]).map((b,E)=>(0,De.jsx)("text",{className:"fpack-svg-label",x:d(Number(b.x)||0),y:u(Number(b.y)||0),textAnchor:b.anchor||"middle",fontSize:Number(b.size)||3,children:b.text},"l"+E)):null,M("dim")?(i.dims||[]).map((b,E)=>{let x=d(Number(b.x1)||0),w=u(Number(b.y1)||0),U=d(Number(b.x2)||0),P=u(Number(b.y2)||0),R=Number(b.offset)||0;if(b.orientation==="v"){let W=x+R;return(0,De.jsxs)("g",{className:"fpack-svg-dim",children:[(0,De.jsx)("path",{d:"M"+W+" "+w+"L"+W+" "+P}),(0,De.jsx)("path",{d:"M"+x+" "+w+"L"+W+" "+w}),(0,De.jsx)("path",{d:"M"+U+" "+P+"L"+W+" "+P}),(0,De.jsx)("text",{x:W+1.5,y:(w+P)/2,transform:"rotate(-90 "+(W+1.5)+" "+(w+P)/2+")",children:b.text})]},"d"+E)}let O=w+R;return(0,De.jsxs)("g",{className:"fpack-svg-dim",children:[(0,De.jsx)("path",{d:"M"+x+" "+O+"L"+U+" "+O}),(0,De.jsx)("path",{d:"M"+x+" "+w+"L"+x+" "+O}),(0,De.jsx)("path",{d:"M"+U+" "+P+"L"+U+" "+O}),(0,De.jsx)("text",{x:(x+U)/2,y:O-1.2,textAnchor:"middle",children:b.text})]},"d"+E)}):null]})})}),(0,De.jsxs)("aside",{className:"fpack-drawing-side",children:[(0,De.jsx)("div",{className:"fpack-side-title",children:"刀模数据"}),(0,De.jsxs)("div",{className:"fpack-kv",children:[(0,De.jsxs)("div",{children:[(0,De.jsx)("span",{children:"展开尺寸"}),(0,De.jsxs)("b",{children:[ot(i.widthMm)," × ",ot(i.heightMm)]})]}),(0,De.jsxs)("div",{children:[(0,De.jsx)("span",{children:"刀线段"}),(0,De.jsx)("b",{children:g})]}),(0,De.jsxs)("div",{children:[(0,De.jsx)("span",{children:"压痕段"}),(0,De.jsx)("b",{children:m})]}),(0,De.jsxs)("div",{children:[(0,De.jsx)("span",{children:"面板"}),(0,De.jsx)("b",{children:i.metrics&&i.metrics.panelCount?i.metrics.panelCount:"—"})]}),(0,De.jsxs)("div",{children:[(0,De.jsx)("span",{children:"纸板面积"}),(0,De.jsx)("b",{children:i.metrics&&i.metrics.boardAreaMm2?(i.metrics.boardAreaMm2/100).toFixed(1)+" cm²":"—"})]}),(0,De.jsxs)("div",{children:[(0,De.jsx)("span",{children:"出血"}),(0,De.jsx)("b",{children:e&&e.bleedMm?e.bleedMm+" mm":"—"})]})]}),(0,De.jsxs)("div",{className:"fpack-note",children:[(0,De.jsx)(st,{name:"info",size:13}),(0,De.jsx)("span",{children:"图为参数化工程示意；刀模桥位、弹片、清废与糊盒机参数需刀模厂复核。"})]}),(0,De.jsx)("div",{className:"fpack-side-title",children:"图层说明"}),(0,De.jsx)("div",{className:"fpack-legend",children:A.map(b=>(0,De.jsxs)("div",{children:[(0,De.jsx)("span",{className:"fpack-legend-line",style:{background:b.color}}),b.label]},b.id))}),(0,De.jsx)("div",{className:"fpack-side-title",children:"面板名称"}),(0,De.jsx)("div",{className:"fpack-panel-list",children:(i.labels||[]).slice(0,12).map((b,E)=>(0,De.jsx)("span",{className:"fpack-tag",children:b.text},E))})]})]})]})}var Pr=Tt("react");var ce=Tt("react/jsx-runtime");function Bv(i){return Array.isArray(i)?i.filter(e=>Array.isArray(e)&&e.length>=2).map(e=>[Number(e[0])||0,Number(e[1])||0]):[]}function zv(i,e,t){return t===90?[e,-i]:t===180?[-i,-e]:t===270?[-e,i]:[i,e]}function Vv(i,e,t){let n=Number.isFinite(Number(e.rotationDeg))?Number(e.rotationDeg):e.rotated?90:0,[s,r]=zv(Number(i[0])||0,Number(i[1])||0,n),a=Number.isFinite(Number(e.localMinX))?Number(e.localMinX):0,o=Number.isFinite(Number(e.localMinY))?Number(e.localMinY):0;return[e.xMm+s-a,e.yMm+r-o]}function Gv({parent:i,printSheet:e,imposition:t}){let l=140/Math.max(1,i.widthMm),c=88/Math.max(1,i.heightMm),h=f=>10+(i.heightMm-f)*c;return(0,ce.jsxs)("svg",{className:"fpack-cut-mini",viewBox:"0 0 160 120",role:"img","aria-label":"开纸示意",children:[(0,ce.jsx)("rect",{className:"fpack-cut-sheet",x:10,y:10,width:140,height:88}),Array.from({length:e.rows}).map((f,d)=>Array.from({length:e.cols}).map((u,p)=>{let _=10+p*e.widthMm*l,g=h((d+1)*e.heightMm);return(0,ce.jsxs)("g",{children:[(0,ce.jsx)("rect",{className:"fpack-cut-piece",x:_,y:g,width:e.widthMm*l,height:e.heightMm*c}),(0,ce.jsxs)("text",{className:"fpack-cut-text",x:_+3,y:g+9,children:[d+1,"-",p+1]})]},d+"-"+p)})),(0,ce.jsxs)("text",{className:"fpack-cut-dim",x:10,y:117,children:[i.widthMm," × ",i.heightMm," mm · 开 ",e.cols,"×",e.rows]})]})}function _d({scene:i}){let e=i.imposition,n=i.box.flat,[s,r]=(0,Pr.useState)(!0),[a,o]=(0,Pr.useState)(!0),l=(0,Pr.useMemo)(()=>(n.paths||[]).filter(m=>m.kind!=="bleed"),[n]);if(!e||!e.printSheet||e.ups<=0)return(0,ce.jsxs)("div",{className:"fpack-empty",children:[(0,ce.jsx)("div",{className:"fpack-empty-icon",children:(0,ce.jsx)(st,{name:"grid",size:18})}),(0,ce.jsx)("div",{className:"fpack-empty-title",children:"没有拼版数据"}),(0,ce.jsx)("div",{className:"fpack-empty-desc",children:"方案 imposition 为空。请重新运行 pack_imposition_replan，或检查印刷方式与纸张尺寸是否可用。"})]});let c=e.printSheet,h=e.parent,f=24,d=c.widthMm+f*2,u=c.heightMm+f*2,p=m=>f+m,_=m=>f+(c.heightMm-m),g=e.candidates||[];return(0,ce.jsxs)("div",{className:"fpack-imposition",children:[(0,ce.jsxs)("div",{className:"fpack-drawing-bar",children:[(0,ce.jsxs)("div",{className:"fpack-drawing-title",children:[(0,ce.jsx)(st,{name:"grid",size:14}),(0,ce.jsx)("span",{children:"拼版图"}),(0,ce.jsxs)("span",{className:"fpack-muted",children:[c.name," · ",e.ups," ups · ",e.layout==="nest"?"异形排样":"矩形拼版"]})]}),(0,ce.jsxs)("div",{className:"fpack-chips",children:[(0,ce.jsx)("button",{type:"button",className:"fpack-chip"+(s?" is-on":""),onClick:()=>r(m=>!m),"aria-pressed":s,children:"刀模轮廓"}),(0,ce.jsx)("button",{type:"button",className:"fpack-chip"+(a?" is-on":""),onClick:()=>o(m=>!m),"aria-pressed":a,children:"印刷标记"})]}),(0,ce.jsx)("span",{className:"fpack-tag "+(e.grainOk?"is-ok":"is-warn"),children:e.grainOk?"纹向满足":"纹向不满足"}),(0,ce.jsx)("span",{className:"fpack-tag "+(e.layoutValidation&&!e.layoutValidation.ok?"is-danger":"is-ok"),children:e.layoutValidation&&!e.layoutValidation.ok?"自检：重叠/越界":"自检：无重叠"})]}),(0,ce.jsxs)("div",{className:"fpack-imposition-body",children:[(0,ce.jsx)("div",{className:"fpack-imposition-canvas scroll-thin",children:(0,ce.jsxs)("svg",{className:"fpack-svg is-sheet",viewBox:"0 0 "+d+" "+u,role:"img","aria-label":"拼版图",children:[(0,ce.jsx)("rect",{className:"fpack-sheet-bg",x:f,y:f,width:c.widthMm,height:c.heightMm}),(0,ce.jsx)("rect",{className:"fpack-grip-band",x:f,y:_(e.margins.gripMm),width:c.widthMm,height:e.margins.gripMm}),(0,ce.jsxs)("text",{className:"fpack-sheet-note",x:f+3,y:_(e.margins.gripMm)+e.margins.gripMm/2,children:["咬口区 ",ot(e.margins.gripMm)]}),e.placements.map(m=>(0,ce.jsxs)("g",{children:[(0,ce.jsx)("rect",{className:"fpack-cell",x:p(m.xMm),y:_(m.yMm+e.pieceHeightMm),width:e.pieceWidthMm,height:e.pieceHeightMm}),s?l.map((S,A)=>{let M=Bv(S.points);if(M.length<2)return null;let b=M.map(w=>{let[U,P]=Vv(w,m,n);return p(U).toFixed(2)+" "+_(P).toFixed(2)}).join(" L"),E=M.length>2&&Math.hypot(M[0][0]-M[M.length-1][0],M[0][1]-M[M.length-1][1])<.05,x=S.kind==="crease"?"fpack-line-crease":"fpack-line-cut";return(0,ce.jsx)("path",{className:x,d:"M"+b+(E?" Z":"")},A)}):null,(0,ce.jsxs)("text",{className:"fpack-cell-no",x:p(m.xMm)+2,y:_(m.yMm+e.pieceHeightMm)+8,children:["#",m.index+1]})]},m.index)),a?(0,ce.jsxs)("g",{className:"fpack-marks",children:[[[0,0],[c.widthMm,0],[0,c.heightMm],[c.widthMm,c.heightMm]].map(([m,S],A)=>{let M=p(m),b=_(S);return(0,ce.jsx)("path",{d:"M"+(M-6)+" "+b+"h12M"+M+" "+(b-6)+"v12"},A)}),["#00a0df","#e5007d","#ffe600","#111111","#00a651","#f28c00"].map((m,S)=>(0,ce.jsx)("rect",{x:p(c.widthMm-48+S*7),y:_(e.margins.gripMm/2)-4,width:"7",height:"4",fill:m},m))]}):null,(0,ce.jsxs)("text",{className:"fpack-sheet-note",x:f,y:f+c.heightMm+14,children:[c.widthMm," × ",c.heightMm," mm · 出血 ",ot(i.spec.bleedMm)," · 间距 ",ot(i.spec.gapMm)]})]})}),(0,ce.jsxs)("aside",{className:"fpack-imposition-side",children:[(0,ce.jsx)("div",{className:"fpack-side-title",children:"拼版结果"}),(0,ce.jsxs)("div",{className:"fpack-stat-grid is-compact",children:[(0,ce.jsxs)("div",{className:"fpack-stat",children:[(0,ce.jsx)("span",{className:"fpack-stat-label",children:"印刷纸"}),(0,ce.jsx)("b",{className:"fpack-stat-value",children:c.name}),(0,ce.jsxs)("small",{children:[c.widthMm," × ",c.heightMm," mm"]})]}),(0,ce.jsxs)("div",{className:"fpack-stat",children:[(0,ce.jsx)("span",{className:"fpack-stat-label",children:"ups"}),(0,ce.jsx)("b",{className:"fpack-stat-value is-accent",children:e.ups}),(0,ce.jsx)("small",{children:e.layout==="nest"?"异形排样":e.cols+" 列 × "+e.rows+" 行"})]}),(0,ce.jsxs)("div",{className:"fpack-stat",children:[(0,ce.jsx)("span",{className:"fpack-stat-label",children:"利用率"}),(0,ce.jsx)("b",{className:"fpack-stat-value",children:un(e.utilizationPct)}),(0,ce.jsx)("small",{children:e.rotated?"旋转 90°":"不旋转"})]}),(0,ce.jsxs)("div",{className:"fpack-stat",children:[(0,ce.jsx)("span",{className:"fpack-stat-label",children:"净张数"}),(0,ce.jsx)("b",{className:"fpack-stat-value",children:En(e.sheetsRequired)}),(0,ce.jsxs)("small",{children:["含放数 ",En(e.grossSheets)]})]})]}),(0,ce.jsxs)("div",{className:"fpack-kv",children:[(0,ce.jsxs)("div",{children:[(0,ce.jsx)("span",{children:"开纸"}),(0,ce.jsx)("b",{children:h.name})]}),(0,ce.jsxs)("div",{children:[(0,ce.jsx)("span",{children:"全张尺寸"}),(0,ce.jsxs)("b",{children:[h.widthMm," × ",h.heightMm," mm"]})]}),(0,ce.jsxs)("div",{children:[(0,ce.jsx)("span",{children:"每全张开数"}),(0,ce.jsxs)("b",{children:[e.piecesPerParent," 张印刷纸"]})]}),(0,ce.jsxs)("div",{children:[(0,ce.jsx)("span",{children:"需全张"}),(0,ce.jsx)("b",{children:En(e.cutPlan.parentSheets)})]}),(0,ce.jsxs)("div",{children:[(0,ce.jsx)("span",{children:"纸面积 / 单张"}),(0,ce.jsx)("b",{children:Qc(e.sheetAreaM2)})]}),(0,ce.jsxs)("div",{children:[(0,ce.jsx)("span",{children:"纹向"}),(0,ce.jsx)("b",{children:e.grainOk?"满足":"不满足"})]})]}),(0,ce.jsx)("div",{className:"fpack-side-title",children:"开纸与切纸"}),(0,ce.jsx)("div",{className:"fpack-cut-wrap",children:(0,ce.jsx)(Gv,{parent:h,printSheet:c,imposition:e})}),(0,ce.jsxs)("ul",{className:"fpack-list is-compact",children:[(e.cutPlan.instructions||[]).map((m,S)=>(0,ce.jsxs)("li",{children:[(0,ce.jsx)(st,{name:"check",size:11}),m]},S)),(e.cutPlan.openingCuts||[]).map((m,S)=>(0,ce.jsxs)("li",{children:[(0,ce.jsx)(st,{name:"ruler2",size:11}),ih(m.direction),"切 ",ot(m.positionMm),"：",m.note]},"c"+S))]}),g.length>1?(0,ce.jsxs)(ce.Fragment,{children:[(0,ce.jsx)("div",{className:"fpack-side-title",children:"候选对比"}),(0,ce.jsx)("div",{className:"fpack-table-wrap",children:(0,ce.jsxs)("table",{className:"fpack-table is-compact",children:[(0,ce.jsx)("thead",{children:(0,ce.jsxs)("tr",{children:[(0,ce.jsx)("th",{children:"开纸"}),(0,ce.jsx)("th",{className:"is-num",children:"ups"}),(0,ce.jsx)("th",{className:"is-num",children:"利用率"}),(0,ce.jsx)("th",{className:"is-num",children:"张数"}),(0,ce.jsx)("th",{children:"纹向"})]})}),(0,ce.jsx)("tbody",{children:g.slice(0,6).map(m=>(0,ce.jsxs)("tr",{children:[(0,ce.jsx)("td",{children:m.name}),(0,ce.jsx)("td",{className:"is-num",children:m.ups}),(0,ce.jsx)("td",{className:"is-num",children:un(m.utilizationPct)}),(0,ce.jsx)("td",{className:"is-num",children:m.sheets}),(0,ce.jsx)("td",{children:m.grainOk?"✓":"—"})]},m.id))})]})})]}):null,e.warnings&&e.warnings.length?(0,ce.jsxs)("div",{className:"fpack-note is-warn",children:[(0,ce.jsx)(st,{name:"alert",size:13}),(0,ce.jsx)("span",{children:e.warnings.join("；")})]}):null]})]})]})}var GM=Tt("react");var z=Tt("react/jsx-runtime");function zt({title:i,sub:e,side:t,children:n,className:s=""}){return(0,z.jsxs)("section",{className:"fpack-section "+s,children:[(0,z.jsxs)("div",{className:"fpack-section-head",children:[(0,z.jsx)("h3",{className:"fpack-section-title",children:i}),e?(0,z.jsx)("span",{className:"fpack-section-sub",children:e}):null,t?(0,z.jsx)("div",{className:"fpack-section-side",children:t}):null]}),n]})}function Lt({label:i,value:e,sub:t,accent:n=!1,tone:s=""}){return(0,z.jsxs)("div",{className:"fpack-stat "+s,children:[(0,z.jsx)("span",{className:"fpack-stat-label",children:i}),(0,z.jsx)("b",{className:"fpack-stat-value"+(n?" is-accent":""),children:e}),t?(0,z.jsx)("small",{className:"fpack-stat-sub",children:t}):null]})}function Nr({rows:i}){return(0,z.jsx)("div",{className:"fpack-kv",children:(i||[]).map(([e,t],n)=>(0,z.jsxs)("div",{children:[(0,z.jsx)("span",{children:e}),(0,z.jsx)("b",{children:t||"—"})]},n))})}function on({children:i,tone:e=""}){return(0,z.jsx)("span",{className:"fpack-tag "+e,children:i})}function Ir({columns:i,rows:e,empty:t="暂无数据",compact:n=!1}){return!e||e.length===0?(0,z.jsx)("div",{className:"fpack-inline-empty",children:t}):(0,z.jsx)("div",{className:"fpack-table-wrap",children:(0,z.jsxs)("table",{className:"fpack-table"+(n?" is-compact":""),children:[(0,z.jsx)("thead",{children:(0,z.jsx)("tr",{children:i.map(s=>(0,z.jsx)("th",{className:s.align==="right"?"is-num":"",children:s.label},s.key))})}),(0,z.jsx)("tbody",{children:e.map((s,r)=>(0,z.jsx)("tr",{children:i.map(a=>(0,z.jsx)("td",{className:a.align==="right"?"is-num":"",children:a.render?a.render(s,r):s[a.key]==null?"—":String(s[a.key])},a.key))},s.id||r))})]})})}var Hv={board:"纸板",ink:"油墨",plate:"印版",die:"刀模",finishing:"整饰",packaging:"包装",consumable:"辅料"};function yd({scene:i}){let e=i.bom||[];return(0,z.jsx)(Ir,{columns:[{key:"category",label:"类别",render:t=>(0,z.jsx)("span",{className:"fpack-tag is-soft",children:Hv[t.category]||t.category||"其他"})},{key:"name",label:"名称",render:t=>(0,z.jsx)("b",{children:t.name})},{key:"spec",label:"规格",render:t=>(0,z.jsx)("span",{className:"fpack-muted",children:t.spec||"—"})},{key:"quantity",label:"数量",align:"right",render:t=>it(t.quantity,t.quantity<10?3:1)+" "+(t.unit||"")},{key:"unitPriceCny",label:"单价",align:"right",render:t=>Zt(t.unitPriceCny)},{key:"amountCny",label:"金额",align:"right",render:t=>(0,z.jsx)("b",{children:Zt(t.amountCny)})}],rows:e,empty:"方案没有 BOM 行，请检查印刷工艺是否生成。"})}function Wv({scene:i}){return(0,z.jsx)(Ir,{columns:[{key:"seq",label:"#",align:"right"},{key:"name",label:"工序",render:e=>(0,z.jsx)("b",{children:e.name})},{key:"department",label:"部门"},{key:"hours",label:"工时",align:"right",render:e=>rl(e.hours)},{key:"quantity",label:"口径"},{key:"note",label:"说明",render:e=>(0,z.jsx)("span",{className:"fpack-muted",children:e.note||e.description||"—"})}],rows:i.process||[],empty:"方案没有工序路线。",compact:!0})}function bd({scene:i}){let e=i.printing||{},t=e.colors||{},n=e.finishing||[],s=e.steps||[],r=e.qc||[];return(0,z.jsxs)("div",{className:"fpack-stack",children:[(0,z.jsxs)("div",{className:"fpack-print-hero",children:[(0,z.jsxs)("div",{className:"fpack-print-method",children:[(0,z.jsx)("span",{className:"fpack-print-icon",children:(0,z.jsx)(st,{name:"palette",size:18})}),(0,z.jsxs)("div",{children:[(0,z.jsx)("div",{className:"fpack-print-name",children:e.methodName||"未选择印刷方式"}),(0,z.jsx)("div",{className:"fpack-print-reason",children:e.reason||"—"})]})]}),(0,z.jsxs)("div",{className:"fpack-print-facts",children:[(0,z.jsxs)("div",{children:[(0,z.jsx)("span",{children:"颜色"}),(0,z.jsx)("b",{children:t.description||i.spec.colorSummary||"—"})]}),(0,z.jsxs)("div",{children:[(0,z.jsx)("span",{children:"印版"}),(0,z.jsxs)("b",{children:[it(t.plateCount||0)," 块"]})]}),(0,z.jsxs)("div",{children:[(0,z.jsx)("span",{children:"印刷面"}),(0,z.jsxs)("b",{children:[it(e.printSides||1)," 面"]})]}),(0,z.jsxs)("div",{children:[(0,z.jsx)("span",{children:"过版纸"}),(0,z.jsx)("b",{children:En(e.makeReady&&e.makeReady.sheets)})]})]})]}),(0,z.jsxs)("div",{className:"fpack-stat-grid",children:[(0,z.jsx)(Lt,{label:"印刷速度",value:(e.press&&e.press.speedSheetsPerHour?it(e.press.speedSheetsPerHour):"—")+" 张/h",sub:e.press&&e.press.name}),(0,z.jsx)(Lt,{label:"印刷工时",value:rl((e.makeReady&&e.makeReady.hours||0)+(e.run&&e.run.hours||0)),sub:"运行 "+it(e.run&&e.run.sheets,0)+" 张"}),(0,z.jsx)(Lt,{label:"油墨",value:it(e.ink&&e.ink.grams,0)+" g",sub:"覆盖 "+un(e.ink&&e.ink.coveragePct)}),(0,z.jsx)(Lt,{label:"损耗",value:un(e.spoilagePct),sub:"含调机与专色放数"})]}),(0,z.jsx)(zt,{title:"表面整饰",sub:n.length?n.length+" 道":"未选择",className:"is-flush-section",children:n.length>0?(0,z.jsx)(Ir,{compact:!0,columns:[{key:"name",label:"工艺",render:a=>(0,z.jsx)("b",{children:a.name})},{key:"unit",label:"计价",render:a=>a.unit||"—"},{key:"quantity",label:"数量",align:"right",render:a=>it(a.quantity,2)},{key:"amountCny",label:"金额",align:"right",render:a=>Zt(a.amountCny)},{key:"note",label:"说明",render:a=>(0,z.jsx)("span",{className:"fpack-muted",children:a.note||"—"})}],rows:n}):(0,z.jsx)("div",{className:"fpack-inline-empty",children:"未选择覆膜/上光/烫金/击凸/贴窗；如需要质感与保护，可在生成时传入 finishings。"})}),(0,z.jsx)(zt,{title:"工序路线",sub:s.length+" 道",children:s.length>0?(0,z.jsx)(Wv,{scene:{process:s}}):(0,z.jsx)("div",{className:"fpack-inline-empty",children:"印刷工艺未生成工序路线。"})}),(0,z.jsx)(zt,{title:"QC 检查点",sub:r.length+" 项",children:r.length>0?(0,z.jsx)(Ir,{compact:!0,columns:[{key:"name",label:"检查项",render:a=>(0,z.jsx)("b",{children:a.name})},{key:"criterion",label:"判定口径",render:a=>a.criterion||"—"},{key:"method",label:"方法"},{key:"stage",label:"阶段"}],rows:r}):(0,z.jsx)("div",{className:"fpack-inline-empty",children:"方案没有 QC 检查点。"})}),(0,z.jsxs)(zt,{title:"印前文件要求",children:[(0,z.jsxs)("div",{className:"fpack-chips is-wrap",children:[(0,z.jsxs)(on,{children:["出血 ",ot(e.artwork&&e.artwork.bleedMm)]}),(0,z.jsxs)(on,{children:["安全线 ",ot(e.artwork&&e.artwork.safeMm)]}),(0,z.jsxs)(on,{children:["最小线宽 ",it(e.artwork&&e.artwork.minLinePt,2)," pt"]}),(0,z.jsxs)(on,{children:["条码留白 ",ot(e.artwork&&e.artwork.barcodeQuietZoneMm)]})]}),(0,z.jsx)("ul",{className:"fpack-list",children:(e.artwork&&e.artwork.guidelines||[]).map((a,o)=>(0,z.jsxs)("li",{children:[(0,z.jsx)(st,{name:"check",size:11}),a]},o))})]}),e.warnings&&e.warnings.length?(0,z.jsxs)("div",{className:"fpack-note is-warn",children:[(0,z.jsx)(st,{name:"alert",size:13}),(0,z.jsx)("span",{children:e.warnings.join("；")})]}):null]})}function Md({scene:i}){let e=i.cost||{},t=e.groups||[],n=e.lines||[],s=Math.max(1,...t.map(r=>Number(r.amountCny)||0));return(0,z.jsxs)("div",{className:"fpack-stack",children:[(0,z.jsxs)("div",{className:"fpack-quote-hero",children:[(0,z.jsxs)("div",{children:[(0,z.jsx)("div",{className:"fpack-quote-label",children:"含税总价"}),(0,z.jsx)("div",{className:"fpack-quote-total",children:Zt(e.totalCny)}),(0,z.jsxs)("div",{className:"fpack-quote-sub",children:["单件 ",Zt(e.unitCny)," · 不含税单件 ",Zt(e.unitExTaxCny)," · 工装摊销 ",Zt(e.toolingPerUnitCny),"/件"]})]}),(0,z.jsxs)("div",{className:"fpack-quote-side",children:[(0,z.jsxs)("div",{children:[(0,z.jsx)("span",{children:"报价单号"}),(0,z.jsx)("b",{children:e.quoteNo||"—"})]}),(0,z.jsxs)("div",{children:[(0,z.jsx)("span",{children:"数量"}),(0,z.jsxs)("b",{children:[it(e.quantity,0)," 件"]})]}),(0,z.jsxs)("div",{children:[(0,z.jsx)("span",{children:"地区"}),(0,z.jsx)("b",{children:e.regionName||"—"})]}),(0,z.jsxs)("div",{children:[(0,z.jsx)("span",{children:"交期"}),(0,z.jsx)("b",{children:al(e.terms&&e.terms.deliveryDays)})]})]})]}),(0,z.jsxs)("div",{className:"fpack-quote-range",children:[(0,z.jsx)("span",{children:"估算区间"}),(0,z.jsxs)("b",{children:[Zt(e.estimateRange&&e.estimateRange.low)," – ",Zt(e.estimateRange&&e.estimateRange.high)]}),(0,z.jsx)(on,{children:e.estimateRange&&e.estimateRange.confidence?"置信度 "+e.estimateRange.confidence:"规则估算"})]}),(0,z.jsx)(zt,{title:"成本分组",children:t.length>0?(0,z.jsx)("div",{className:"fpack-bars",children:t.map(r=>(0,z.jsxs)("div",{className:"fpack-bar-row",children:[(0,z.jsx)("span",{className:"fpack-bar-label",children:r.name}),(0,z.jsx)("span",{className:"fpack-bar-track",children:(0,z.jsx)("span",{className:"fpack-bar-fill",style:{width:Math.max(2,Math.round((Number(r.amountCny)||0)/s*100))+"%"}})}),(0,z.jsx)("b",{className:"fpack-bar-value",children:Zt(r.amountCny)}),(0,z.jsx)("span",{className:"fpack-bar-pct",children:un(r.pct)})]},r.id))}):(0,z.jsx)("div",{className:"fpack-inline-empty",children:"没有成本分组。"})}),(0,z.jsx)(zt,{title:"报价明细",sub:n.length+" 行",children:(0,z.jsx)(Ir,{compact:!0,columns:[{key:"group",label:"分组",render:r=>(0,z.jsx)("span",{className:"fpack-tag is-soft",children:{material:"材料费",printing:"印刷费",finishing:"表面整饰",tooling:"刀模与版费",labor:"后道工时",packaging:"包装材料",freight:"运费",management:"管理费",profit:"利润",tax:"增值税"}[r.group]||r.group})},{key:"name",label:"项目",render:r=>(0,z.jsx)("b",{children:r.name})},{key:"quantity",label:"数量",align:"right",render:r=>it(r.quantity,3)+" "+(r.unit||"")},{key:"unitPriceCny",label:"单价",align:"right",render:r=>Zt(r.unitPriceCny)},{key:"amountCny",label:"金额",align:"right",render:r=>Zt(r.amountCny)}],rows:n})}),(0,z.jsxs)("div",{className:"fpack-two-col",children:[(0,z.jsx)(zt,{title:"条款",children:(0,z.jsx)(Nr,{rows:[["付款",e.terms&&e.terms.payment],["有效期",al(e.terms&&e.terms.validDays)],["价格口径",e.terms&&e.terms.incoterm],["税率",e.terms&&e.terms.taxNote]]})}),(0,z.jsx)(zt,{title:"成本驱动",children:(0,z.jsxs)("ul",{className:"fpack-list is-compact",children:[(e.drivers||[]).map((r,a)=>(0,z.jsxs)("li",{children:[(0,z.jsx)(st,{name:"info",size:11}),r]},a)),(e.drivers||[]).length?null:(0,z.jsx)("li",{children:"暂无成本驱动项。"})]})})]}),(0,z.jsx)(zt,{title:"估算假设",children:(0,z.jsx)("ul",{className:"fpack-list is-compact",children:(e.assumptions||[]).map((r,a)=>(0,z.jsxs)("li",{children:[(0,z.jsx)(st,{name:"info",size:11}),r]},a))})}),(0,z.jsxs)("div",{className:"fpack-note is-warn",children:[(0,z.jsx)(st,{name:"alert",size:13}),(0,z.jsx)("span",{children:"报价为规则估算，不是供应商正式报价；专色墨、打样、加急、运输保险与刀模修改另计。"})]})]})}function Sd({scene:i}){let e=i.risks||[],t=i.stats||{riskHigh:0,riskMedium:0,riskLow:0};return(0,z.jsxs)("div",{className:"fpack-stack",children:[(0,z.jsxs)("div",{className:"fpack-risk-summary",children:[(0,z.jsx)(Lt,{label:"高风险",value:String(t.riskHigh||0),tone:"is-danger"}),(0,z.jsx)(Lt,{label:"中风险",value:String(t.riskMedium||0),tone:"is-warn"}),(0,z.jsx)(Lt,{label:"低风险",value:String(t.riskLow||0),tone:"is-ok"}),(0,z.jsx)(Lt,{label:"假设",value:String((i.assumptions||[]).length)})]}),e.length>0?(0,z.jsx)("div",{className:"fpack-risk-list",children:e.map((n,s)=>(0,z.jsxs)("div",{className:"fpack-risk "+ol(n.severity),children:[(0,z.jsxs)("div",{className:"fpack-risk-head",children:[(0,z.jsx)("span",{className:"fpack-badge "+ol(n.severity),children:th(n.severity)}),(0,z.jsx)("b",{children:n.title}),(0,z.jsx)("span",{className:"fpack-risk-code",children:n.code})]}),(0,z.jsx)("p",{children:n.detail}),n.suggestion?(0,z.jsxs)("div",{className:"fpack-risk-suggest",children:[(0,z.jsx)(st,{name:"info",size:11}),n.suggestion]}):null]},n.code+s))}):(0,z.jsx)("div",{className:"fpack-inline-empty",children:"未发现规则化风险项；这不代表可以跳过打样与结构复核。"}),(0,z.jsx)(zt,{title:"估算假设",children:(0,z.jsx)("ul",{className:"fpack-list",children:(i.assumptions||[]).map((n,s)=>(0,z.jsxs)("li",{children:[(0,z.jsx)(st,{name:"info",size:11}),n]},s))})}),(0,z.jsx)(zt,{title:"能力边界",children:(0,z.jsx)("ul",{className:"fpack-list",children:(i.boundaries||[]).map((n,s)=>(0,z.jsxs)("li",{children:[(0,z.jsx)(st,{name:"alert",size:11}),n]},s))})}),(i.warnings||[]).length?(0,z.jsxs)("div",{className:"fpack-note is-warn",children:[(0,z.jsx)(st,{name:"alert",size:13}),(0,z.jsx)("span",{children:i.warnings.join("；")})]}):null]})}function wd({scene:i}){let e=i.artifacts||[];return e.length===0?(0,z.jsx)("div",{className:"fpack-inline-empty",children:"方案没有登记产物。"}):(0,z.jsx)("div",{className:"fpack-artifacts",children:e.map(t=>(0,z.jsxs)("div",{className:"fpack-artifact",children:[(0,z.jsx)("span",{className:"fpack-artifact-icon",children:(0,z.jsx)(st,{name:t.format==="pack"?"package":t.format==="dxf"||t.format==="svg"?"ruler":t.format==="obj"||t.format==="stl"?"cube":"file",size:14})}),(0,z.jsxs)("div",{className:"fpack-artifact-main",children:[(0,z.jsx)("b",{children:t.label}),(0,z.jsx)("span",{children:t.path})]}),(0,z.jsx)("span",{className:"fpack-tag is-soft",children:String(t.format||"").toUpperCase()})]},t.id||t.path))})}function Ed({scene:i}){let e=i.spec||{},n=(i.box||{}).dimensions||{};return(0,z.jsx)(Nr,{rows:[["盒型",e.styleName+" / "+e.styleCode],["尺寸基准",n.sizeBasis==="inside"?"内尺寸输入 → 外尺寸刀模":"外尺寸"],...n.sizeBasis==="inside"?[["输入内尺寸",ot(n.inputLengthMm)+" × "+ot(n.inputWidthMm)+" × "+ot(n.inputDepthMm)]]:[],["外尺寸",ot(n.lengthMm)+" × "+ot(n.widthMm)+" × "+ot(n.depthMm)],["内尺寸",ot(n.innerLengthMm)+" × "+ot(n.innerWidthMm)+" × "+ot(n.innerDepthMm)],["外廓估算",n.outerEnvelopeMm?ot(n.outerEnvelopeMm.lengthMm)+" × "+ot(n.outerEnvelopeMm.widthMm)+" × "+ot(n.outerEnvelopeMm.depthMm):"—"],["纸板",e.boardName+" / "+it(e.boardThicknessMm,2)+" mm"],["克重",it(e.boardGsm,0)+" g/m²"],["订单量",it(e.quantity,0)+" 件"],["颜色",e.colorSummary||"—"],["表面整饰",(i.printing.finishing||[]).map(s=>s.name).join("、")||"无"],["区域",e.regionName||"—"]]})}var K=Tt("react/jsx-runtime"),Ad=[{id:"overview",label:"概览",icon:"grid"},{id:"3d",label:"3D 折叠",icon:"cube"},{id:"2d",label:"2D 刀模",icon:"sheet"},{id:"imposition",label:"拼版开纸",icon:"grid"},{id:"printing",label:"印刷工艺",icon:"palette"},{id:"bom",label:"BOM",icon:"list"},{id:"quote",label:"报价",icon:"quote"},{id:"risks",label:"风险",icon:"alert"}];function Xv({error:i}){let e=i instanceof wn?i.message:String(i&&i.message||i),t=i instanceof wn?i.hint:"请重新生成 .pack 方案文件；如果插件刚更新，确认 planb-pack-print 已启用。";return(0,K.jsx)("div",{className:"fpack-root fpack-error-root",children:(0,K.jsxs)("div",{className:"fpack-error-card",children:[(0,K.jsx)("div",{className:"fpack-error-icon",children:(0,K.jsx)(st,{name:"alert",size:20})}),(0,K.jsx)("h2",{children:"包装印刷方案无法读取"}),(0,K.jsx)("p",{children:e}),(0,K.jsxs)("div",{className:"fpack-note is-warn",children:[(0,K.jsx)(st,{name:"info",size:13}),(0,K.jsx)("span",{children:t})]}),(0,K.jsx)("div",{className:"fpack-error-actions",children:(0,K.jsx)("span",{className:"fpack-muted",children:"文件格式：planb-pack/scene/v1（JSON）"})})]})})}function qv({title:i,desc:e}){return(0,K.jsxs)("div",{className:"fpack-empty",children:[(0,K.jsx)("div",{className:"fpack-empty-icon",children:(0,K.jsx)(st,{name:"package",size:18})}),(0,K.jsx)("div",{className:"fpack-empty-title",children:i}),(0,K.jsx)("div",{className:"fpack-empty-desc",children:e})]})}function Yv({scene:i}){let e=i.summary||{},t=i.imposition||{},n=i.cost||{},s=i.box||{},r=s.flat||{},a=(i.risks||[]).slice(0,4),o=i.stats||{};return(0,K.jsxs)("div",{className:"fpack-overview",children:[(0,K.jsxs)("div",{className:"fpack-headline",children:[(0,K.jsx)(st,{name:"package",size:16}),(0,K.jsxs)("div",{children:[(0,K.jsx)("b",{children:e.headline||e.styleName||"包装印刷方案"}),(0,K.jsx)("span",{children:e.methodReason||"参数化盒型、拼版与印刷工艺已经生成；数值为依据当前材料与地区费率的规则估算。"})]})]}),i.svgAnalysis?(0,K.jsxs)(zt,{title:"SVG 刀版预检",sub:i.svgAnalysis.bbox.widthMm+" × "+i.svgAnalysis.bbox.heightMm+" mm",side:(0,K.jsx)(on,{tone:i.svgAnalysis.verdict==="ok"?"is-ok":i.svgAnalysis.verdict==="conditional"?"is-warn":"is-danger",children:i.svgAnalysis.verdict==="ok"?"通过":i.svgAnalysis.verdict==="conditional"?"有条件通过":"不通过"}),children:[(0,K.jsxs)("div",{className:"fpack-stat-grid is-compact",children:[(0,K.jsx)(Lt,{label:"刀线长度",value:it(i.svgAnalysis.cutLengthMm,0)+" mm",sub:i.svgAnalysis.outerClosed?"外轮廓闭合":"外轮廓未闭合"}),(0,K.jsx)(Lt,{label:"压痕长度",value:it(i.svgAnalysis.creaseLengthMm,0)+" mm",sub:"孔洞 "+it(i.svgAnalysis.holes,0)}),(0,K.jsx)(Lt,{label:"特殊工艺",value:String((i.svgAnalysis.processes||[]).length)+" 层",sub:(i.svgAnalysis.processes||[]).map(l=>l.kind).join(" / ")||"无"}),(0,K.jsx)(Lt,{label:"材料面积",value:jc(i.svgAnalysis.materialAreaMm2),sub:"路径 "+it(i.svgAnalysis.pathCount,0)})]}),(i.svgAnalysis.findings||[]).length>0?(0,K.jsx)("ul",{className:"fpack-list is-compact",style:{marginTop:8},children:i.svgAnalysis.findings.map((l,c)=>(0,K.jsxs)("li",{children:[(0,K.jsx)(st,{name:"alert",size:11}),(0,K.jsx)("b",{children:l.title}),"：",l.detail,l.suggestion?"；"+l.suggestion:""]},c))}):(0,K.jsx)("div",{className:"fpack-inline-empty",children:"SVG 预检未发现规则化问题；仍需印前与结构复核。"})]}):null,(0,K.jsxs)("div",{className:"fpack-stat-grid",children:[(0,K.jsx)(Lt,{label:"盒型尺寸",value:wi(s.dimensions&&s.dimensions.lengthMm,s.dimensions&&s.dimensions.widthMm,s.dimensions&&s.dimensions.depthMm),sub:s.styleName}),(0,K.jsx)(Lt,{label:"刀模展开",value:ot(r.widthMm)+" × "+ot(r.heightMm),sub:it(r.metrics&&r.metrics.boardAreaMm2/100,1)+" cm² 纸板"}),(0,K.jsx)(Lt,{label:"拼版",value:it(t.ups,0)+" ups",accent:!0,sub:t.printSheet&&t.printSheet.name}),(0,K.jsx)(Lt,{label:"印刷",value:e.printMethodName||"—",sub:e.colorSummary}),(0,K.jsx)(Lt,{label:"单件成本",value:Zt(n.unitCny),accent:!0,sub:"含税 · "+it(e.quantity,0)+" 件"}),(0,K.jsx)(Lt,{label:"交期",value:it(e.leadTimeDays,0)+" 天",sub:n.regionName||e.regionName})]}),s.structure?(0,K.jsxs)(zt,{title:"结构数据模型",sub:s.structure.standard||s.structure.id,side:(0,K.jsx)(on,{tone:"is-ok",children:s.structure.dimensionBasis==="inside"?"内尺寸基准":"外尺寸基准"}),children:[(0,K.jsxs)("div",{className:"fpack-stat-grid is-compact",children:[(0,K.jsx)(Lt,{label:"结构来源",value:s.structure.source||"data/structures.json",sub:"v"+(s.structure.version||"1")}),(0,K.jsx)(Lt,{label:"粘口宽",value:ot(s.structure.params&&s.structure.params.glueWidthMm||0),sub:"斜切 "+ot(s.structure.params&&s.structure.params.glueCornerCutMm||0)}),(0,K.jsx)(Lt,{label:"插口深",value:ot(s.structure.params&&s.structure.params.tuckDepthMm||0),sub:"插舌 "+ot(s.structure.params&&s.structure.params.lipDepthMm||0)}),(0,K.jsx)(Lt,{label:"防尘翼",value:ot(s.structure.params&&s.structure.params.dustDepthMm||0),sub:"内缩 "+ot(s.structure.params.dustInsetMm||0)})]}),(0,K.jsxs)("ul",{className:"fpack-list is-compact",style:{marginTop:8},children:[(0,K.jsxs)("li",{children:[(0,K.jsx)(st,{name:"info",size:11}),"插舌宽度 ",ot(s.structure.params&&s.structure.params.lipWidthMm||0),"，折入角度 ",it(s.structure.params&&s.structure.params.lipFoldDeg||0,0),"°；结构参数来自数据模型库，实际刀模需按纸板回弹与压痕补偿复核。"]}),(s.structure.notes||[]).map((l,c)=>(0,K.jsxs)("li",{children:[(0,K.jsx)(st,{name:"info",size:11}),l]},c))]})]}):null,(0,K.jsxs)("div",{className:"fpack-overview-cols",children:[(0,K.jsx)(zt,{title:"盒型与规格",sub:i.spec.styleCode,side:(0,K.jsx)(on,{children:i.spec.family==="corrugated"?"瓦楞":"折叠纸盒"}),children:(0,K.jsx)(Ed,{scene:i})}),(0,K.jsxs)(zt,{title:"拼版与开纸",side:(0,K.jsx)("span",{className:"fpack-tag "+(t.grainOk?"is-ok":"is-warn"),children:t.grainOk?"纹向满足":"纹向不满足"}),children:[(0,K.jsx)(Nr,{rows:[["开纸",t.parent&&t.parent.name],["印刷纸",t.printSheet&&t.printSheet.name+" / "+it(t.printSheet.widthMm,0)+"×"+it(t.printSheet.heightMm,0)+" mm"],["排版",t.layout==="nest"?"异形排样 · "+it(t.ups,0)+" 件/张":it(t.cols,0)+" 列 × "+it(t.rows,0)+" 行 · "+(t.rotated?"旋转 90°":"不旋转")],["利用率",un(t.utilizationPct)],["净张数 / 含放数",En(t.sheetsRequired)+" / "+En(t.grossSheets)],["全张需求",En(t.cutPlan&&t.cutPlan.parentSheets)],["几何自检",t.layoutValidation&&t.layoutValidation.ok?"无重叠 / 无越界":"发现重叠或越界，需重新排样"]]}),(0,K.jsxs)("div",{className:"fpack-chips is-wrap",style:{marginTop:8},children:[(0,K.jsx)(on,{children:t.grainNote||"纹向已校验"}),(0,K.jsx)(on,{children:t.marks&&t.marks.note?"含规矩线/色标":"标记按工厂标准"})]})]})]}),(0,K.jsxs)("div",{className:"fpack-overview-cols",children:[(0,K.jsx)(zt,{title:"工艺摘要",sub:i.printing.methodName,side:(0,K.jsxs)(on,{children:[it(i.printing.colors&&i.printing.colors.plateCount,0)," 块版"]}),children:(0,K.jsx)(Nr,{rows:[["印刷方式",e.printMethodName],["颜色",i.spec.colorSummary],["表面整饰",(i.printing.finishing||[]).map(l=>l.name).join("、")||"无"],["工序",(i.printing.steps||[]).length+" 道"],["过版纸",En(i.printing.makeReady&&i.printing.makeReady.sheets)],["报价单号",n.quoteNo]]})}),(0,K.jsx)(zt,{title:"风险提示",sub:a.length?a.length+" 项":"未发现高风险",side:(0,K.jsx)(on,{tone:o.riskHigh?"is-warn":"is-ok",children:o.riskHigh?"高风险 "+o.riskHigh:"规则检查通过"}),children:a.length>0?(0,K.jsx)("ul",{className:"fpack-risk-mini",children:a.map((l,c)=>(0,K.jsxs)("li",{className:"is-"+l.severity,children:[(0,K.jsx)("span",{className:"fpack-badge "+(l.severity==="high"?"is-high":l.severity==="low"?"is-low":"is-medium"),children:l.severity==="high"?"高":l.severity==="low"?"低":"中"}),(0,K.jsxs)("div",{children:[(0,K.jsx)("b",{children:l.title}),(0,K.jsx)("span",{children:l.suggestion||l.detail})]})]},l.code+c))}):(0,K.jsx)("div",{className:"fpack-inline-empty",children:"未发现规则化风险；仍需打样与结构工程师复核。"})})]}),(0,K.jsx)(zt,{title:"产物",sub:i.artifacts.length+" 个文件",side:(0,K.jsx)(on,{children:"点击左侧文件在预览打开"}),children:(0,K.jsx)(wd,{scene:i})}),(0,K.jsx)(zt,{title:"估算假设",children:(0,K.jsx)("ul",{className:"fpack-list is-compact",children:(i.assumptions||[]).slice(0,5).map((l,c)=>(0,K.jsxs)("li",{children:[(0,K.jsx)(st,{name:"info",size:11}),l]},c))})})]})}function Zv({scene:i}){let e=new Set((i.bom||[]).map(n=>n.category)),t=(i.bom||[]).reduce((n,s)=>n+(Number(s.amountCny)||0),0);return(0,K.jsxs)("div",{className:"fpack-stack",children:[(0,K.jsxs)("div",{className:"fpack-toolbar-line",children:[(0,K.jsx)("div",{className:"fpack-chips is-wrap",children:Array.from(e).map(n=>(0,K.jsx)(on,{children:{board:"纸板",ink:"油墨",plate:"印版",die:"刀模",finishing:"整饰",packaging:"包装",consumable:"辅料"}[n]||n},n))}),(0,K.jsxs)("div",{className:"fpack-toolbar-total",children:["BOM 物料/工装小计 ",(0,K.jsx)("b",{children:Zt(t)})]})]}),(0,K.jsx)(yd,{scene:i}),(0,K.jsxs)("div",{className:"fpack-note",children:[(0,K.jsx)(st,{name:"info",size:13}),(0,K.jsx)("span",{children:"BOM 金额为物料/工装清单口径，与报价分组存在口径差异（整饰运行费同时出现在 BOM 与报价整饰行）。"})]})]})}function Jv({scene:i}){return(0,K.jsx)(Zv,{scene:i})}function kc({document:i}){let e=i&&typeof i.content=="string"?i.content:"",t=(0,Qo.useMemo)(()=>{try{return{scene:nh(e),error:null}}catch(h){return{scene:null,error:h}}},[e]),[n,s]=(0,Qo.useState)("overview");if(t.error)return(0,K.jsx)(Xv,{error:t.error});let r=t.scene,a=r.summary,o=r.stats||{},l=o.riskHigh>0||o.riskMedium>0?"is-warn":"is-ok",c={bom:(r.bom||[]).length,risks:(r.risks||[]).length,printing:(r.printing.steps||[]).length};return(0,K.jsxs)("div",{className:"fpack-root",children:[(0,K.jsxs)("header",{className:"fpack-head",children:[(0,K.jsx)("div",{className:"fpack-emblem",children:(0,K.jsx)(st,{name:"package",size:17})}),(0,K.jsxs)("div",{className:"fpack-head-main",children:[(0,K.jsxs)("div",{className:"fpack-title-row",children:[(0,K.jsx)("h2",{className:"fpack-name",children:r.name||a.styleName+" 包装方案"}),(0,K.jsx)("span",{className:"fpack-code",children:a.styleCode||r.box.styleCode||"PACK"}),(0,K.jsx)("span",{className:"fpack-head-brand",children:"包装印刷工程"})]}),(0,K.jsxs)("div",{className:"fpack-meta",children:[(0,K.jsxs)("span",{className:"fpack-meta-item",children:[(0,K.jsx)(st,{name:"ruler",size:11}),wi(r.box.dimensions.lengthMm,r.box.dimensions.widthMm,r.box.dimensions.depthMm)]}),(0,K.jsx)("span",{className:"fpack-meta-sep"}),(0,K.jsxs)("span",{className:"fpack-meta-item",children:[(0,K.jsx)(st,{name:"layers",size:11}),r.spec.boardName]}),(0,K.jsx)("span",{className:"fpack-meta-sep"}),(0,K.jsxs)("span",{className:"fpack-meta-item",children:[(0,K.jsx)(st,{name:"list",size:11}),it(a.quantity,0)," 件"]}),(0,K.jsx)("span",{className:"fpack-meta-sep"}),(0,K.jsxs)("span",{className:"fpack-meta-item",children:[(0,K.jsx)(st,{name:"palette",size:11}),a.printMethodName," · ",a.colorSummary]}),(0,K.jsx)("span",{className:"fpack-meta-sep"}),(0,K.jsxs)("span",{className:"fpack-meta-item",children:[(0,K.jsx)(st,{name:"clock",size:11}),eh(r.generatedAt)]})]})]}),(0,K.jsxs)("div",{className:"fpack-head-side",children:[(0,K.jsx)("span",{className:"fpack-status "+l,children:o.riskHigh>0?"需复核":"已生成"}),(0,K.jsxs)("span",{className:"fpack-head-price",children:[Zt(r.cost.totalCny),(0,K.jsxs)("small",{children:[" / ",it(a.quantity,0)," 件"]})]})]})]}),(0,K.jsxs)("nav",{className:"fpack-tabs","aria-label":"方案页签",children:[(0,K.jsx)("div",{className:"fpack-tabgroup",children:Ad.map(h=>{let f=c[h.id];return(0,K.jsxs)("button",{type:"button",className:"fpack-tab"+(n===h.id?" is-active":"")+(h.id==="risks"&&o.riskHigh>0?" is-alert":""),onClick:()=>s(h.id),"aria-current":n===h.id?"page":void 0,children:[(0,K.jsx)(st,{name:h.icon,size:12}),h.label,typeof f=="number"&&f>0?(0,K.jsx)("span",{className:"fpack-tab-count",children:f}):null]},h.id)})}),(0,K.jsxs)("span",{className:"fpack-tabs-note",children:[(0,K.jsx)(st,{name:"info",size:11}),"规则估算 · 需打样复核"]})]}),(0,K.jsxs)("main",{className:"fpack-body",children:[n==="overview"?(0,K.jsx)("div",{className:"fpack-panel scroll-thin",children:(0,K.jsx)(Yv,{scene:r})}):null,n==="3d"?(0,K.jsx)("div",{className:"fpack-panel is-flush",children:(0,K.jsx)(gd,{scene:r})}):null,n==="2d"?(0,K.jsx)("div",{className:"fpack-panel is-flush",children:(0,K.jsx)(vd,{flat:r.box.flat,spec:r.spec})}):null,n==="imposition"?(0,K.jsx)("div",{className:"fpack-panel is-flush",children:(0,K.jsx)(_d,{scene:r})}):null,n==="printing"?(0,K.jsx)("div",{className:"fpack-panel scroll-thin",children:(0,K.jsx)(bd,{scene:r})}):null,n==="bom"?(0,K.jsx)("div",{className:"fpack-panel scroll-thin",children:(0,K.jsx)(Jv,{scene:r})}):null,n==="quote"?(0,K.jsx)("div",{className:"fpack-panel scroll-thin",children:(0,K.jsx)(Md,{scene:r})}):null,n==="risks"?(0,K.jsx)("div",{className:"fpack-panel scroll-thin",children:(0,K.jsx)(Sd,{scene:r})}):null,Ad.some(h=>h.id===n)?null:(0,K.jsx)("div",{className:"fpack-panel",children:(0,K.jsx)(qv,{title:"未知页签",desc:"请刷新或重新打开方案。"})})]})]})}var Td=`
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
.fpack-drawing-bar{display:flex;align-items:center;gap:10px;padding:7px 12px;border-bottom:1px solid var(--fpack-line);background:var(--fpack-panel);flex:0 0 auto;min-height:40px}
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
.fpack-svg path{fill:none;vector-effect:non-scaling-stroke}
.fpack-svg .is-cut{stroke:#c0392b;stroke-width:1.1}
.fpack-svg .is-crease{stroke:#2f6fed;stroke-width:.9;stroke-dasharray:5 3}
.fpack-svg .is-bleed{stroke:#9aa7b8;stroke-width:.7;stroke-dasharray:2 2 7 2}
.fpack-svg .is-perf{stroke:#d97706;stroke-width:.9;stroke-dasharray:2 2}
.fpack-svg .is-glue{stroke:#b8860b;stroke-width:.9;stroke-dasharray:6 2}
.fpack-svg-label{fill:var(--ink-2);font-family:var(--font-sans);paint-order:stroke;stroke:var(--surface);stroke-width:.7}
.fpack-svg-dim path{stroke:#7b8a9c;stroke-width:.55}
.fpack-svg-dim text{fill:#5f6f82;font-family:var(--font-sans);font-size: 2.8px;paint-order:stroke;stroke:var(--surface);stroke-width:.8}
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
.fpack-viewer{display:flex;flex:1;min-height:0}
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
.fpack-step-fill{display:block;height:100%;border-radius: 3px;background:var(--accent);transition:width 140ms linear}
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
@container (max-width: 560px) {
  .fpack-head{flex-wrap:wrap;gap:6px}
  .fpack-head-side{width:100%;justify-content:space-between}
  .fpack-meta{font-size: 12px;gap:6px}
  .fpack-meta-item:nth-child(n+4),.fpack-meta-sep:nth-child(n+4){display:none}
  .fpack-drawing-body,.fpack-imposition-body{flex-direction:column}
  .fpack-drawing-side,.fpack-imposition-side{width:100%;border-left:0;border-top:1px solid var(--fpack-line);max-height:42%}
  .fpack-viewer{flex-direction:column}
  .fpack-steps{width:100%;border-left:0;border-top:1px solid var(--fpack-line);max-height:44%}
  .fpack-stat-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
  .fpack-risk-summary{grid-template-columns:repeat(2,minmax(0,1fr))}
  .fpack-quote-total{font-size: 24px}
  .fpack-bar-row{grid-template-columns:90px minmax(0,1fr) 74px 38px}
}
@media (prefers-reduced-motion: reduce) {
  .fpack-root *, .fpack-root *::before, .fpack-root *::after{transition-duration:.001ms !important;animation-duration:.001ms !important}
}
`;var Pd=Tt("react/jsx-runtime"),$v="planb-pack-print",Cd="planb-pack-print-style";function Rd(i){let e=[],t=document.getElementById(Cd);t||(t=document.createElement("style"),t.id=Cd,t.setAttribute("data-plugin",$v),t.textContent=Td,document.head.appendChild(t)),e.push(()=>{try{t&&t.parentNode&&t.parentNode.removeChild(t)}catch{}});let n=i&&i.preview;return n&&typeof n.register=="function"&&e.push(n.register({id:"pack-preview",title:"包装印刷方案",kinds:["pack"],order:10,render:(s,r)=>(0,Pd.jsx)(kc,{document:s,context:r})})),i&&i.logger&&typeof i.logger.info=="function"&&i.logger.info("包装印刷方案预览已注册"),()=>{for(let s of e)try{typeof s=="function"&&s()}catch{}}}var Kv={apply:Rd};return Vd(Qv);})();

    return __PACK_ENTRY
  },
})
