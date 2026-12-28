// planb-injection-mold —— 浏览器半部（由 client/client.jsx 构建，请勿直接编辑）。
// 构建：node plugins/planb/planb-injection-mold/scripts/build-client.mjs
// 宿主协议：window.__ModuleLoader__.load({ id, factory(require) { return { apply } } });
window.__ModuleLoader__.load({
  id: 'planb-injection-mold',
  factory: (require) => {
var __MOLD_ENTRY=(()=>{var ko=Object.defineProperty;var kd=Object.getOwnPropertyDescriptor;var zd=Object.getOwnPropertyNames;var Vd=Object.prototype.hasOwnProperty;var Fe=(i=>typeof require<"u"?require:typeof Proxy<"u"?new Proxy(i,{get:(t,e)=>(typeof require<"u"?require:t)[e]}):i)(function(i){if(typeof require<"u")return require.apply(this,arguments);throw Error('Dynamic require of "'+i+'" is not supported')});var Gd=(i,t)=>{for(var e in t)ko(i,e,{get:t[e],enumerable:!0})},Hd=(i,t,e,n)=>{if(t&&typeof t=="object"||typeof t=="function")for(let s of zd(t))!Vd.call(i,s)&&s!==e&&ko(i,s,{get:()=>t[s],enumerable:!(n=kd(t,s))||n.enumerable});return i};var Wd=i=>Hd(ko({},"__esModule",{value:!0}),i);var y_={};Gd(y_,{MoldPreview:()=>Mc,apply:()=>Id,default:()=>__});var AS=Fe("react");var Sr=Fe("react");var _n=Uint8Array,Xi=Uint16Array,Xd=Int32Array,Dc=new _n([0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0,0,0,0]),Uc=new _n([0,0,0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13,0,0]),qd=new _n([16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15]),Fc=function(i,t){for(var e=new Xi(31),n=0;n<31;++n)e[n]=t+=1<<i[n-1];for(var s=new Xd(e[30]),n=1;n<30;++n)for(var r=e[n];r<e[n+1];++r)s[r]=r-e[n]<<5|n;return{b:e,r:s}},Oc=Fc(Dc,2),Bc=Oc.b,Yd=Oc.r;Bc[28]=258,Yd[258]=28;var kc=Fc(Uc,0),Zd=kc.b,M_=kc.r,Go=new Xi(32768);for(ce=0;ce<32768;++ce)qn=(ce&43690)>>1|(ce&21845)<<1,qn=(qn&52428)>>2|(qn&13107)<<2,qn=(qn&61680)>>4|(qn&3855)<<4,Go[ce]=((qn&65280)>>8|(qn&255)<<8)>>1;var qn,ce,Ns=(function(i,t,e){for(var n=i.length,s=0,r=new Xi(t);s<n;++s)i[s]&&++r[i[s]-1];var a=new Xi(t);for(s=1;s<t;++s)a[s]=a[s-1]+r[s-1]<<1;var o;if(e){o=new Xi(1<<t);var l=15-t;for(s=0;s<n;++s)if(i[s])for(var c=s<<4|i[s],h=t-i[s],u=a[i[s]-1]++<<h,d=u|(1<<h)-1;u<=d;++u)o[Go[u]>>l]=c}else for(o=new Xi(n),s=0;s<n;++s)i[s]&&(o[s]=Go[a[i[s]-1]++]>>15-i[s]);return o}),Is=new _n(288);for(ce=0;ce<144;++ce)Is[ce]=8;var ce;for(ce=144;ce<256;++ce)Is[ce]=9;var ce;for(ce=256;ce<280;++ce)Is[ce]=7;var ce;for(ce=280;ce<288;++ce)Is[ce]=8;var ce,zc=new _n(32);for(ce=0;ce<32;++ce)zc[ce]=5;var ce;var Jd=Ns(Is,9,1);var Kd=Ns(zc,5,1),zo=function(i){for(var t=i[0],e=1;e<i.length;++e)i[e]>t&&(t=i[e]);return t},En=function(i,t,e){var n=t/8|0;return(i[n]|i[n+1]<<8)>>(t&7)&e},Vo=function(i,t){var e=t/8|0;return(i[e]|i[e+1]<<8|i[e+2]<<16)>>(t&7)},$d=function(i){return(i+7)/8|0},jd=function(i,t,e){return(t==null||t<0)&&(t=0),(e==null||e>i.length)&&(e=i.length),new _n(i.subarray(t,e))};var Qd=["unexpected EOF","invalid block type","invalid length/literal","invalid distance","stream finished","no stream handler",,"no callback","invalid UTF-8 data","extra field too long","date not in range 1980-2099","filename too long","stream finishing","invalid zip data"],Yn=function(i,t,e){var n=new Error(t||Qd[i]);if(n.code=i,Error.captureStackTrace&&Error.captureStackTrace(n,Yn),!e)throw n;return n},tf=function(i,t,e,n){var s=i.length,r=n?n.length:0;if(!s||t.f&&!t.l)return e||new _n(0);var a=!e,o=a||t.i!=2,l=t.i;a&&(e=new _n(s*3));var c=function(Ct){var Yt=e.length;if(Ct>Yt){var Qt=new _n(Math.max(Yt*2,Ct));Qt.set(e),e=Qt}},h=t.f||0,u=t.p||0,d=t.b||0,m=t.l,g=t.d,x=t.m,f=t.n,p=s*8;do{if(!m){h=En(i,u,1);var b=En(i,u+1,3);if(u+=3,b)if(b==1)m=Jd,g=Kd,x=9,f=5;else if(b==2){var E=En(i,u,31)+257,v=En(i,u+10,15)+4,M=E+En(i,u+5,31)+1;u+=14;for(var O=new _n(M),D=new _n(19),U=0;U<v;++U)D[qd[U]]=En(i,u+U*3,7);u+=v*3;for(var H=zo(D),Z=(1<<H)-1,I=Ns(D,H,1),U=0;U<M;){var q=I[En(i,u,Z)];u+=q&15;var T=q>>4;if(T<16)O[U++]=T;else{var J=0,W=0;for(T==16?(W=3+En(i,u,3),u+=2,J=O[U-1]):T==17?(W=3+En(i,u,7),u+=3):T==18&&(W=11+En(i,u,127),u+=7);W--;)O[U++]=J}}var st=O.subarray(0,E),Y=O.subarray(E);x=zo(st),f=zo(Y),m=Ns(st,x,1),g=Ns(Y,f,1)}else Yn(1);else{var T=$d(u)+4,S=i[T-4]|i[T-3]<<8,R=T+S;if(R>s){l&&Yn(0);break}o&&c(d+S),e.set(i.subarray(T,R),d),t.b=d+=S,t.p=u=R*8,t.f=h;continue}if(u>p){l&&Yn(0);break}}o&&c(d+131072);for(var it=(1<<x)-1,rt=(1<<f)-1,St=u;;St=u){var J=m[Vo(i,u)&it],Ft=J>>4;if(u+=J&15,u>p){l&&Yn(0);break}if(J||Yn(2),Ft<256)e[d++]=Ft;else if(Ft==256){St=u,m=null;break}else{var $=Ft-254;if(Ft>264){var U=Ft-257,mt=Dc[U];$=En(i,u,(1<<mt)-1)+Bc[U],u+=mt}var Et=g[Vo(i,u)&rt],Lt=Et>>4;Et||Yn(3),u+=Et&15;var Y=Zd[Lt];if(Lt>3){var mt=Uc[Lt];Y+=Vo(i,u)&(1<<mt)-1,u+=mt}if(u>p){l&&Yn(0);break}o&&c(d+131072);var ut=d+$;if(d<Y){var zt=r-Y,pe=Math.min(Y,ut);for(zt+d<0&&Yn(3);d<pe;++d)e[d]=n[zt+d]}for(;d<ut;++d)e[d]=e[d-Y]}}t.l=m,t.p=St,t.b=d,t.f=h,m&&(h=1,t.m=x,t.d=g,t.n=f)}while(!h);return d!=e.length&&a?jd(e,0,d):e.subarray(0,d)};var ef=new _n(0);function Vc(i,t){return tf(i,{i:2},t&&t.out,t&&t.dictionary)}var nf=typeof TextDecoder<"u"&&new TextDecoder,sf=0;try{nf.decode(ef,{stream:!0}),sf=1}catch{}var Gc="planb-mold/scene/v1",Cr={plate:"模板",insert:"镶件",product:"产品",pin:"顶针",screw:"螺钉",cooling:"冷却",slider:"滑块",sprue:"浇口套",other:"其他"},Hc={plate:"#7f8c9b",insert:"#5a7d8c",product:"#d9a441",pin:"#b9c2cc",screw:"#9aa6b2",cooling:"#3f9ed8",slider:"#b06a3b",sprue:"#8d7cc0"},rf={"bottom-clamp":"动模座板","top-clamp":"定模座板","cavity-plate":"定模板（A 板）","core-plate":"动模板（B 板）","support-plate":"支承板",spacer:"方铁","ejector-retainer":"顶针固定板","ejector-plate":"顶针推板","cavity-insert":"型腔镶件","core-insert":"型芯镶件",product:"产品","guide-pin":"导柱","guide-bushing":"导套","return-pin":"回针","ejector-pin":"顶针",spring:"复位弹簧","support-pillar":"支撑柱","dowel-pin":"圆柱销","locating-ring":"定位圈","sprue-bushing":"浇口套","water-fitting":"水嘴","water-plug":"水路堵头",screw:"螺钉","eye-bolt":"吊环",slider:"滑块",lifter:"斜顶",baffle:"隔水片","hot-nozzle":"热喷嘴",other:"其他"},af={"bottom-clamp":"#5b6f8c","top-clamp":"#6f8fb8","cavity-plate":"#3f6fa8","core-plate":"#4e6a8a","support-plate":"#64748b",spacer:"#7c8794","ejector-retainer":"#8a93a3","ejector-plate":"#9aa3b2","cavity-insert":"#2f9e8f","core-insert":"#2f7f9e",product:"#f59e0b","guide-pin":"#c2cedb","guide-bushing":"#a3b8cc","return-pin":"#7c9bb5","ejector-pin":"#6f9fc4",spring:"#8ab06a","support-pillar":"#8b95a3","dowel-pin":"#a8b6c2","locating-ring":"#9a7fd1","sprue-bushing":"#b98fd9","water-fitting":"#2b9fd8","water-plug":"#4fc3f7",screw:"#8f9aa6","eye-bolt":"#a3a3a3",slider:"#c2703b",lifter:"#c9a03f",baffle:"#26a69a","hot-nozzle":"#d45b5b",other:"#7f8c9b"};function Zc(i,t=""){return rf[i]||Cr[t]||Cr.other}function Rr(i,t="",e=""){return af[i]||e||Hc[t]||Hc.other}var of=["设计","备料","加工","热处理","表面","装配","试模","验收"],Jc=["high","medium","low"],lf={high:"高",medium:"中",low:"低"},Ls={suitable:{label:"常规适合",short:"工艺可行",tone:"ok"},conditional:{label:"有条件通过",short:"有条件可行",tone:"warn"},"not-recommended":{label:"不建议开模",short:"不建议开模",tone:"bad"}},Ds={machining:"加工级（L3-A）",schematic:"示意级"},Kc="加工",cn=class extends Error{constructor(t,e="",n="invalid"){super(t),this.name="MoldSceneError",this.hint=e,this.code=n}};function et(i,t=0){let e=Number(i);return Number.isFinite(e)?e:t}function Ar(i,t,e){return i<t?t:i>e?e:i}function re(i){return Array.isArray(i)?i:[]}function Mt(i){return i&&typeof i=="object"&&!Array.isArray(i)?i:{}}function k(i,t=""){return typeof i=="string"&&i.trim()?i.trim():t}function yn(i){return re(i).map(t=>typeof t=="string"?t.trim():"").filter(t=>t!=="")}function be(i,t=2){let e=10**t;return Math.round(et(i)*e)/e}function cf(i){let t=k(i);return/^#[0-9a-fA-F]{3}$|^#[0-9a-fA-F]{6}$/.test(t)?t.toLowerCase():""}function Pr(i){let t=typeof i=="string"?i.trim():"";if(!t)return new Uint8Array(0);if(typeof atob=="function"){let n=atob(t),s=new Uint8Array(n.length);for(let r=0;r<n.length;r+=1)s[r]=n.charCodeAt(r);return s}let e=globalThis.Buffer;if(e){let n=e.from(t,"base64");return new Uint8Array(n.buffer,n.byteOffset,n.byteLength)}throw new cn("当前环境无法解码网格数据","请在浏览器或 Node 环境中打开方案文件。","decode")}function hf(i){let t=Pr(i),e=Math.floor(t.byteLength/2),n=new Int16Array(e),s=new DataView(t.buffer,t.byteOffset,t.byteLength);for(let r=0;r<e;r+=1)n[r]=s.getInt16(r*2,!0);return n}function uf(i){let t=Pr(i),e=Math.floor(t.byteLength/2),n=new Uint16Array(e),s=new DataView(t.buffer,t.byteOffset,t.byteLength);for(let r=0;r<e;r+=1)n[r]=s.getUint16(r*2,!0);return n}function df(i){let t=Pr(i),e=Math.floor(t.byteLength/4),n=new Uint32Array(e),s=new DataView(t.buffer,t.byteOffset,t.byteLength);for(let r=0;r<e;r+=1)n[r]=s.getUint32(r*4,!0);return n}function ff(i){let t=Mt(i&&i.mesh);if(!t.positions)return{ok:!1,reason:"网格缺少顶点数据"};let e=et(t.scale,0);if(!(e>0))return{ok:!1,reason:"网格缩放比例无效"};try{let n=hf(t.positions);if(n.length<9||n.length%3!==0)return{ok:!1,reason:"顶点数量不合法"};let s=n.length/3,r=new Float32Array(n.length);for(let c=0;c<n.length;c+=1)r[c]=n[c]/e;let a=t.wide?df(t.indices):uf(t.indices);if(a.length<3)return{ok:!1,reason:"三角面索引缺失"};let o=new Uint32Array(a.length),l=0;for(let c=0;c+2<a.length;c+=3){let h=a[c],u=a[c+1],d=a[c+2];h>=s||u>=s||d>=s||(o[l]=h,o[l+1]=u,o[l+2]=d,l+=3)}return l===0?{ok:!1,reason:"三角面索引全部越界"}:{ok:!0,positions:r,indices:o.subarray(0,l),vertexCount:s}}catch(n){return{ok:!1,reason:n instanceof Error?n.message:String(n)}}}function pf(i,t){let e=Mt(i),n=k(e.category,"plate"),s=k(e.role),r=ff(e),a=Mt(e.explode);return{id:k(e.id,"part-"+(t+1)),name:k(e.name,Cr[n]||"零件")+(k(e.id)?"":" "+(t+1)),category:n,role:s,color:Rr(s,n,cf(e.color)),visible:e.visible!==!1,opacity:Ar(et(e.opacity,1),.05,1),explode:{xMm:et(a.xMm),yMm:et(a.yMm),zMm:et(a.zMm)},positions:r.ok?r.positions:null,indices:r.ok?r.indices:null,meshError:r.ok?"":r.reason}}function Ut(i){let t=Number(i);return Number.isFinite(t)?t:null}function Wc(i){if(typeof i=="string")return i.trim();let t=Mt(i);return k(t.name,k(t.id,""))}function Ho(i){if(typeof i=="string")return i.trim();let t=Ut(i);return t===null?"":String(t)}function Xc(i,t){let e=Mt(i);return{code:k(e.code,"fit-"+(t+1)),title:k(e.title,"工艺可行性注意"),detail:k(e.detail),severity:Jc.includes(k(e.severity))?k(e.severity):"medium",alternatives:yn(e.alternatives)}}function mf(i){let t=Mt(i),e=k(t.verdict);if(!Ls[e])return null;let n=Mt(t.material);return{verdict:e,label:Ls[e].label,confidence:k(t.confidence),summary:k(t.summary),process:k(t.process),supportedProcess:k(t.supportedProcess),productTypeLabel:k(t.productTypeLabel,k(t.productType)),materialDisplay:k(n.display,k(n.input)),blockers:re(t.blockers).map(Xc).filter(s=>s.title!==""),cautions:re(t.cautions).map(Xc).filter(s=>s.title!==""),alternatives:yn(t.alternatives),disclaimer:k(t.disclaimer)}}function qc(i,t){let e=Mt(i),n={a:Wc(e.a),b:Wc(e.b),aName:k(e.aName),bName:k(e.bName),kind:k(e.kind),kindLabel:k(e.kindLabel,k(e.kind)),reason:k(e.reason),reasonText:k(e.reasonText,k(e.reason)),minDistMm:Ut(e.minDistMm)};return t&&(n.overlapMm3=Ut(e.overlapMm3),n.tolerance=Ho(e.tolerance)),n}function gf(i){let t=Mt(i);if(Object.keys(t).length===0)return null;let e=Mt(t.summary),n=re(t.expectedContacts).map(l=>qc(l,!1)).filter(l=>l.a!==""||l.b!==""),s=re(t.unexpected),r=s.map(l=>qc(l,!0)).filter(l=>l.a!==""||l.b!==""||l.reason!==""),a=Ut(t.checkedPairs),o=Ut(e.checkedPairs);return{checkedPairs:a!==null?a:o!==null?o:n.length+r.length,criterion:k(t.criterion,k(e.criterion)),expectedContacts:n,unexpected:r,skippedUnexpected:s.length-r.length,status:k(e.status,k(t.status)),elapsedMs:Ut(e.elapsedMs)!==null?Ut(e.elapsedMs):Ut(t.elapsedMs),limitedDistancePairs:Ut(e.limitedDistancePairs)!==null?Ut(e.limitedDistancePairs):Ut(t.limitedDistancePairs),overlapProbedPairs:Ut(e.overlapProbedPairs)!==null?Ut(e.overlapProbedPairs):Ut(t.overlapProbedPairs),clearPairs:Ut(e.clearPairs)!==null?Ut(e.clearPairs):Ut(t.clearPairs)}}function vf(i){let t=Mt(i);if(Object.keys(t).length===0)return null;let e=Mt(t.assembly),n=Mt(t.drawings),s=(...h)=>{for(let u of h){let d=Ut(u);if(d!==null)return d}return null},r=s(t.assemblyMs,e.totalMs,t.assemblyTotalMs),a=s(t.drawingsMs,n.totalMs,t.drawingsTotalMs),o=s(t.totalMs,t.total,r!==null&&a!==null?r+a:null),l=[{key:"plan",label:"加工计划",ms:s(e.planMs,t.planMs)},{key:"parts",label:"零件建模",ms:s(e.partsMs,t.partsMs)},{key:"booleans",label:"布尔切除",ms:s(e.booleansMs,t.booleansMs)},{key:"hlr",label:"HLR 投影",ms:s(e.hlrMs,t.hlrMs)}].filter(h=>h.ms!==null&&h.ms>0),c=[{key:"load",label:"加载模型",ms:s(n.loadMs,t.loadMs)},{key:"build",label:"构建图纸",ms:s(n.buildMs,t.buildMs)},{key:"write",label:"写出文件",ms:s(n.writeMs,t.writeMs)}].filter(h=>h.ms!==null&&h.ms>0);return r===null&&a===null&&o===null&&l.length===0&&c.length===0?null:{assemblyMs:r,drawingsMs:a,totalMs:o,assemblyItems:l,drawingItems:c}}function xf(i){let t=Mt(i),e=re(t.checks).map(s=>{let r=Mt(s);return{id:k(r.id),label:k(r.label,k(r.id,"校核项")),status:k(r.status,"warn"),detail:k(r.detail),value:Ut(r.value),limit:Ho(r.limit)}}).filter(s=>s.label!=="");if(e.length===0)return null;let n=Mt(t.summary);return{checks:e,summary:{pass:et(n.pass),warn:et(n.warn),fail:et(n.fail)},note:k(t.note)}}function _f(i){let t=Mt(i),e=re(t.checks).map(r=>{let a=Mt(r);return{id:k(a.id),label:k(a.label,k(a.id,"校核项")),status:k(a.status,"warn"),detail:k(a.detail),value:Ut(a.value),limit:Ho(a.limit)}}).filter(r=>r.label!=="");if(e.length===0)return null;let n=Mt(t.summary),s=Mt(t.mechanism);return{checks:e,summary:{pass:et(n.pass),warn:et(n.warn),fail:et(n.fail)},mechanism:{sliderCount:et(s.sliderCount),lifterCount:et(s.lifterCount),anglePinCount:et(s.anglePinCount),sliderStrokeMm:re(s.sliderStrokeMm).map(r=>et(r)).filter(r=>r>0),lifterStrokeMm:re(s.lifterStrokeMm).map(r=>et(r)).filter(r=>r>0),hotRunner:s.hotRunner===!0,nozzleCount:et(s.nozzleCount),valvePinCount:et(s.valvePinCount),circuitCount:et(s.circuitCount),baffleCount:et(s.baffleCount),bubblerCount:et(s.bubblerCount),junctionBlockCount:et(s.junctionBlockCount),minSliderClearanceMm:Ut(s.minSliderClearanceMm),minNozzleCoaxialMm:Ut(s.minNozzleCoaxialMm),ejectorTravelMm:Ut(s.ejectorTravelMm),undercutCount:et(s.undercutCount)},note:k(t.note)}}function yf(i){let t=Mt(i);if(Object.keys(t).length===0)return null;let e=Mt(t.material),n=Mt(t.process),s=Mt(t.temperatureRangeC),r=yn(t.files),a=k(t.status),o=k(t.calculixStatus,a),l=k(t.openfoamStatus);return!a&&!o&&!l&&r.length===0?null:{schema:k(t.schema,"planb-mold/cae/v1"),status:a,calculixStatus:o,openfoamStatus:l,solverFound:t.solverFound===!0,solverPath:k(t.solverPath),solverVersion:k(t.solverVersion),runExecuted:t.runExecuted===!0,durationMs:et(t.durationMs),maxDisplacementMm:Ut(t.maxDisplacementMm),maxVonMisesMPa:Ut(t.maxVonMisesMPa),nodeCount:et(t.nodeCount),elementCount:et(t.elementCount),elementType:k(t.elementType),meshSizeMm:Ut(t.meshSizeMm),temperatureRangeC:{min:Ut(s.min),max:Ut(s.max)},openfoamSolverFound:t.openfoamSolverFound===!0,caseDir:k(t.caseDir),materialId:k(t.materialId,k(e.id,"ABS")),material:{materialId:k(e.id,k(e.materialId,k(t.materialId,"ABS"))),youngMPa:Ut(e.youngMPa),poisson:Ut(e.poisson),alphaPerK:Ut(e.alphaPerK),densityTPerMm3:Ut(e.densityTPerMm3)},process:{meltTempC:Ut(n.meltTempC),moldTempC:Ut(n.moldTempC),gradientK:Ut(n.gradientK),temperatureDropK:Ut(n.temperatureDropK),injectionTimeS:Ut(n.injectionTimeS),packingPressureMPa:Ut(n.packingPressureMPa),coolingTimeS:Ut(n.coolingTimeS),shotWeightG:Ut(n.shotWeightG)},resultsSource:k(t.resultsSource,"none"),files:r.slice(0,24),warnings:yn(t.warnings).slice(0,8),limits:yn(t.limits).slice(0,6)}}function bf(i){let t=Mt(i),e=re(t.checks).map(s=>{let r=Mt(s);return{id:k(r.id),label:k(r.label,k(r.id,"对齐项")),status:k(r.status,"warn"),detail:k(r.detail)}}).filter(s=>s.label!=="");if(e.length===0)return null;let n=Mt(t.summary);return{ok:t.ok!==!1&&et(n.warn)===0&&et(n.fail)===0,summary:{pass:et(n.pass),warn:et(n.warn),fail:et(n.fail)},checks:e,toleranceMm:Ut(t.toleranceMm)}}function Mf(i){let t=Mt(i);return Object.keys(t).length===0?null:{mode:k(t.mode,"open-close"),durationMs:Ar(et(t.durationMs,5200),1200,2e4),holdMs:Ar(et(t.holdMs,600),0,4e3),label:k(t.label,"开合模动画"),explodeMax:Ar(et(t.explodeMax,1),.2,1)}}function Sf(i,t){let e=Mt(i);if(Object.keys(e).length===0)return null;let n=gf(e.interference),s=xf(e.validation),r=bf(e.alignment),a=_f(e.mechanismValidation),o=yf(e.cae),l=vf(e.timings),c=Mt(e.drawings),h=Mt(c.totals),u=et(e.partsCount),d=et(e.solidCount),m=et(e.holes),g=et(e.pockets),x=et(e.counterbores),f=et(e.coolingBores),p=et(e.gates),b=n?n.expectedContacts.length:et(e.expectedContacts),T=n?n.unexpected.length:et(e.unexpectedInterference),S=n&&n.checkedPairs>0?n.checkedPairs:et(e.interferencePairs),R={sheets:et(h.sheets),dimensionEntities:et(h.dimensionEntities)};return u>0||d>0||m>0||g>0||x>0||f>0||p>0||n!==null||s!==null||r!==null||a!==null||o!==null||l!==null||R.sheets>0||R.dimensionEntities>0?{detail:k(e.detail,t),opening:e.opening||null,degraded:!!e.degraded,partsCount:u,solidCount:d,holes:m,pockets:g,counterbores:x,coolingBores:f,gates:p,interferencePairs:S,expectedContacts:b,unexpectedInterference:T,summary:k(e.summary),interference:n,validation:s,alignment:r,mechanismValidation:a,cae:o,timings:l,detailCheck:Object.keys(Mt(e.detailCheck)).length>0?Mt(e.detailCheck):null,detailFeatureSummary:Object.keys(Mt(e.detailFeatureSummary)).length>0?Mt(e.detailFeatureSummary):null,drawings:R.sheets>0||R.dimensionEntities>0?R:null}:null}function wf(i){let t=Mt(i);if(Object.keys(t).length===0)return null;let e=Ut(t.lowCny)!==null?Ut(t.lowCny):Ut(t.low),n=Ut(t.typicalCny)!==null?Ut(t.typicalCny):Ut(t.typical)!==null?Ut(t.typical):Ut(t.totalCny),s=Ut(t.highCny)!==null?Ut(t.highCny):Ut(t.high);return e===null&&n===null&&s===null?null:{lowCny:e===null?null:be(e),typicalCny:n===null?null:be(n),highCny:s===null?null:be(s),lowPct:Ut(t.lowPct),highPct:Ut(t.highPct),confidence:k(t.confidence),method:k(t.method),basis:yn(t.basis),factors:re(t.factors).map(r=>{let a=Mt(r);return{id:k(a.id,"factor"),name:k(a.name,k(a.id,"规则因子")),lowPct:Ut(a.lowPct),highPct:Ut(a.highPct),note:k(a.note)}}).filter(r=>r.name!=="")}}function Tf(i){let t=re(i).map((s,r)=>{let a=Mt(s);return{id:k(a.id,"driver-"+(r+1)),name:k(a.name,k(a.label,k(a.id,"成本项"))),amountCny:be(et(a.amountCny)),sharePct:et(a.sharePct),note:k(a.note)}}).filter(s=>s.name!==""),e=t.reduce((s,r)=>s+r.sharePct,0);if(e>0&&e<=1.5&&t.every(s=>s.sharePct<=1.0001))for(let s of t)s.sharePct=be(s.sharePct*100,1);return t}function Ef(i){return re(i).map(t=>{if(typeof t=="string")return t.trim();let e=Mt(t);return k(e.text,k(e.note,k(e.title)))}).filter(t=>t!=="")}function Af(i){let t=Mt(i),e=re(t.lines).map((h,u)=>{let d=Mt(h),m=Number.isFinite(Number(d.amountCny))?be(et(d.amountCny)):be(et(d.qty)*et(d.unitPriceCny));return{no:et(d.no,u+1),group:k(d.group,"other"),item:k(d.item,"明细 "+(u+1)),spec:k(d.spec),qty:et(d.qty),unit:k(d.unit,"项"),unitPriceCny:be(et(d.unitPriceCny)),amountCny:m,note:k(d.note)}}),n=be(et(t.totalCny,e.reduce((h,u)=>h+u.amountCny,0))),s=re(t.groups).map(h=>{let u=Mt(h);return{id:k(u.id,"other"),name:k(u.name,k(u.id,"其他")),amountCny:be(et(u.amountCny)),sharePct:et(u.sharePct)}}).filter(h=>h.amountCny!==0||h.sharePct!==0);if(s.length===0&&e.length>0){let h=new Map;for(let u of e){let d=h.get(u.group)||{id:u.group,name:u.group,amountCny:0,sharePct:0};d.amountCny=be(d.amountCny+u.amountCny),h.set(u.group,d)}s=Array.from(h.values())}let r=s.reduce((h,u)=>h+u.sharePct,0),a=r>0&&r<=1.5&&s.every(h=>h.sharePct<=1.0001);for(let h of s)a&&(h.sharePct=be(h.sharePct*100,1)),h.sharePct===0&&n>0&&(h.sharePct=be(h.amountCny/n*100,1));let o=re(t.sensitivity).map(h=>{let u=Mt(h);return{factor:k(u.factor,"factor"),label:k(u.label,k(u.factor,"敏感性")),options:re(u.options).map(d=>{let m=Mt(d);return{label:k(m.label,"方案"),totalCny:be(et(m.totalCny))}})}}).filter(h=>h.options.length>0),l=Mt(t.terms),c=Mt(t.rfq);return{currency:k(t.currency,"CNY"),region:k(t.region),regionName:k(t.regionName),lines:e,groups:s,totalCny:n,perCavityCny:be(et(t.perCavityCny,0)),sensitivity:o,terms:{validDays:et(l.validDays,30),payment:k(l.payment),deliveryDays:et(l.deliveryDays),warranty:k(l.warranty)},quoteNo:k(t.quoteNo),notes:yn(t.notes),estimate:wf(t.estimateRange),drivers:Tf(t.drivers),assumptions:Ef(t.assumptions),disclaimer:k(t.disclaimer),hasRfq:Object.keys(c).length>0}}function Cf(i,t){let e=Mt(i);return{productName:k(e.productName,t.name),material:k(e.material,k(Mt(t.product).material)),cavityCount:et(e.cavityCount),moldBase:k(e.moldBase),gateType:k(e.gateType),leadTimeDays:et(e.leadTimeDays),totalCny:be(et(e.totalCny)),headline:k(e.headline)}}function Rf(i){let t=25165824;function e(n){if(!n.svgDeflate)return typeof n.svg=="string"?n.svg:"";let s=n.svgBytes;if(!Number.isSafeInteger(s)||s<1||s>Math.min(t,6*1024*1024))throw new cn("内嵌图纸大小异常","请打开单独导出的图纸。","drawing");t-=s;try{let r=Vc(Pr(n.svgDeflate),{out:new Uint8Array(s+1)});if(r.length===s)return new TextDecoder("utf-8",{fatal:!0}).decode(r)}catch{}throw new cn("内嵌图纸数据损坏","请重新生成图纸。","drawing")}return re(i).map((n,s)=>{let r=Mt(n);return{id:k(r.id,"sheet-"+(s+1)),title:k(r.title,"图纸 "+(s+1)),sheetSize:k(r.sheetSize),widthMm:et(r.widthMm),heightMm:et(r.heightMm),svg:e(r)}}).filter(n=>n.id!=="")}function Pf(i){return re(i).map((t,e)=>{let n=Mt(t),s=k(n.severity,"medium");return{severity:Jc.includes(s)?s:"medium",code:k(n.code,"risk-"+(e+1)),title:k(n.title,"未命名风险"),detail:k(n.detail),suggestion:k(n.suggestion)}}).filter(t=>t.title!=="")}function Nf(i){return re(i).map((t,e)=>{let n=Mt(t);return{seq:et(n.seq,e+1),stage:k(n.stage,Kc),operation:k(n.operation,"工序 "+(e+1)),equipment:k(n.equipment),workshop:k(n.workshop),setupHours:et(n.setupHours),runHours:et(n.runHours),qty:et(n.qty,1),rateCnyPerHour:et(n.rateCnyPerHour),amountCny:be(et(n.amountCny)),days:et(n.days),note:k(n.note)}}).sort((t,e)=>t.seq-e.seq)}function If(i){return re(i).map(t=>{let e=Mt(t),n=et(e.qty),s=be(et(e.unitPriceCny));return{no:et(e.no),category:k(e.category,"other"),name:k(e.name,"标准件"),spec:k(e.spec),standard:k(e.standard),material:k(e.material),qty:n,unit:k(e.unit,"件"),unitPriceCny:s,amountCny:be(et(e.amountCny),2)||be(n*s)}}).filter(t=>t.name!=="")}function Lf(i){let t=Mt(i),e=Mt(t.cavity),n=Mt(t.moldBase),s=Mt(t.gating),r=Mt(t.cooling),a=Mt(t.ejection),o=Mt(t.machine),l=yn(t.keySpecs),c=yn(Mt(t.summary).keySpecs);return{design:t,parting:Mt(t.parting),summary:Mt(t.summary),inserts:re(t.inserts).map(h=>{let u=Mt(h);return{id:k(u.id),kind:k(u.kind,"cavity"),name:k(u.name,"镶件"),materialName:k(u.materialName,k(u.materialId)),hardnessHRC:k(u.hardnessHRC),priceCny:be(et(u.priceCny))}}),cavity:{count:et(e.count,1),layout:k(e.layout,"1x1"),pitchXMm:et(e.pitchXMm),pitchYMm:et(e.pitchYMm),instances:re(e.instances).map(h=>{let u=Mt(h);return{index:et(u.index),label:k(u.label),cxMm:et(u.cxMm),cyMm:et(u.cyMm),rotationDeg:et(u.rotationDeg)}})},moldBase:{seriesId:k(n.seriesId),seriesName:k(n.seriesName,"模架"),brand:k(n.brand),code:k(n.code),wMm:et(n.wMm),lMm:et(n.lMm),heightMm:et(n.heightMm),material:k(n.material),weightKg:et(n.weightKg),priceCny:be(et(n.priceCny)),plates:re(n.plates).map(h=>{let u=Mt(h);return{id:k(u.id),name:k(u.name,"模板"),thicknessMm:et(u.thicknessMm),wMm:et(u.wMm),lMm:et(u.lMm),material:k(u.material),role:k(u.role)}}),plateStack:Mt(n.plateStack),guide:Mt(n.guide),machineMinT:et(n.machineMinT),machineMaxT:et(n.machineMaxT)},gating:{type:k(s.type),gate:Mt(s.gate),runner:Mt(s.runner),sprue:Mt(s.sprue),hotRunner:s.hotRunner&&typeof s.hotRunner=="object"?s.hotRunner:null},cooling:{medium:k(r.medium),diameterMm:et(r.diameterMm),distanceToSurfaceMm:et(r.distanceToSurfaceMm),pitchMm:et(r.pitchMm),circuits:re(r.circuits),totalLengthMm:et(r.totalLengthMm),fittings:re(r.fittings)},ejection:{type:k(a.type),pins:re(a.pins),pinSummary:Mt(a.pinSummary),springs:re(a.springs),koHole:Mt(a.koHole)},sliders:re(t.sliders).map(h=>{let u=Mt(h);return{id:k(u.id),kind:k(u.kind,"slider"),direction:k(u.direction),strokeMm:et(u.strokeMm),materialId:k(u.materialId),priceCny:be(et(u.priceCny)),note:k(u.note)}}),machine:{tonnageT:et(o.tonnageT),modelHint:k(o.modelHint),shotWeightG:et(o.shotWeightG),clampForceT:et(o.clampForceT),projectedAreaCm2:et(o.projectedAreaCm2),safetyFactor:et(o.safetyFactor)},keySpecs:l.length>0?l:c}}function Df(i){let t=Mt(i),e=re(t.bboxMm).map(n=>et(n));for(;e.length<3;)e.push(0);return{bboxMm:e.slice(0,3),volumeCm3:et(t.volumeCm3),weightG:et(t.weightG),projectedAreaCm2:et(t.projectedAreaCm2),wallThicknessMm:et(t.wallThicknessMm),draftMinDeg:et(t.draftMinDeg),material:k(t.material)}}function $c(i){if(i==null)throw new cn("方案文件内容为空","请确认模具方案文件已生成并重新打开。","empty");let t=i;if(typeof i=="string"){let r=i.trim();if(!r)throw new cn("方案文件内容为空","请重新生成模具方案后再打开。","empty");try{t=JSON.parse(r)}catch{throw new cn("方案文件内容无法识别","文件可能在传输或保存时被截断；请重新生成模具方案后再打开。","not-json")}}if(!t||typeof t!="object"||Array.isArray(t))throw new cn("方案文件结构不正确","请重新生成模具方案后再打开。","not-object");if(t.schema!==Gc)throw new cn("方案文件版本不兼容","当前文件不是可用的注塑模具方案（文件版本不匹配）；请重新生成模具方案后再打开。","schema");let e=k(t.detail),n=e==="machining"||e==="schematic"?e:k(Mt(t.manufacturing).detail)==="machining"?"machining":"schematic",s={schema:Gc,version:k(t.version,"1.0.0"),id:k(t.id),detail:n,detailLabel:Ds[n]||Ds.schematic,name:k(t.name,k(Mt(t.summary).productName,"模具方案")),generatedAt:k(t.generatedAt),schemaVersion:k(t.schemaVersion),title:k(t.title),product:Df(t.product),design:Lf(t.design),animation:Mf(t.animation),parts:re(t.parts).map(pf),drawings:Rf(t.drawings),bom:If(t.bom),process:Nf(t.process),cost:Af(t.cost),manufacturing:Sf(t.manufacturing,n),processFit:mf(t.processFit),risks:Pf(t.risks),assumptions:yn(t.assumptions),boundaries:yn(t.boundaries),warnings:yn(t.warnings),artifacts:re(t.artifacts).map((r,a)=>{let o=Mt(r);return{id:k(o.id,"artifact-"+(a+1)),label:k(o.label,"交付文件"),path:k(o.path),format:k(o.format)}}).filter(r=>r.path!=="")};return s.summary=Cf(t.summary,s),s.stats=Uf(s),s}function Uf(i){let t=i.risks.filter(a=>a.severity==="high").length,e=i.risks.filter(a=>a.severity==="medium").length,n=i.risks.filter(a=>a.severity==="low").length,s=i.parts.filter(a=>a.positions&&a.indices),r=qi(s);return{riskCount:i.risks.length,riskHigh:t,riskMedium:e,riskLow:n,renderableParts:s.length,meshErrors:i.parts.length-s.length,bomCount:i.bom.length,processCount:i.process.length,drawingCount:i.drawings.length,totalHours:be(i.process.reduce((a,o)=>a+o.setupHours+o.runHours,0),1),detail:i.detail,manufacturingAvailable:!!i.manufacturing,manufacturingParts:i.manufacturing?i.manufacturing.partsCount:0,manufacturingPairs:i.manufacturing?i.manufacturing.interferencePairs:0,manufacturingUnexpected:i.manufacturing?i.manufacturing.interference?i.manufacturing.interference.unexpected.length:i.manufacturing.unexpectedInterference:0,processFitVerdict:i.processFit?i.processFit.verdict:"",bounds:r}}function qi(i){let t=1/0,e=1/0,n=1/0,s=-1/0,r=-1/0,a=-1/0,o=!1;for(let c of i){let h=c&&c.positions;if(!(!h||h.length<3))for(let u=0;u+2<h.length;u+=3){o=!0;let d=h[u],m=h[u+1],g=h[u+2];d<t&&(t=d),m<e&&(e=m),g<n&&(n=g),d>s&&(s=d),m>r&&(r=m),g>a&&(a=g)}}if(!o)return null;let l={x:s-t,y:r-e,z:a-n};return{min:{x:t,y:e,z:n},max:{x:s,y:r,z:a},center:{x:(t+s)/2,y:(e+r)/2,z:(n+a)/2},size:l,radius:Math.max(1,Math.hypot(l.x,l.y,l.z)/2)}}function jc(i){let t=new Map;for(let n of re(i)){let s=k(n.stage,Kc),r=t.get(s)||{stage:s,rows:[],hours:0,amountCny:0};r.rows.push(n),r.hours+=et(n.setupHours)+et(n.runHours),r.amountCny+=et(n.amountCny),t.set(s,r)}let e=[];for(let n of of){let s=t.get(n);s&&(e.push(s),t.delete(n))}for(let n of t.values())e.push(n);return e}function Qc(i){let t=new Map;for(let e of re(i)){let n=k(e.category,"other"),s=t.get(n)||{id:n,rows:[],amountCny:0,qty:0};s.rows.push(e),s.amountCny+=et(e.amountCny),s.qty+=et(e.qty),t.set(n,s)}return Array.from(t.values())}var Er=["plate","insert","product","slider","cooling","pin","screw","sprue","other"];function Wo(i){return[...re(i)].sort((t,e)=>{let n=Er.indexOf(t.category),s=Er.indexOf(e.category),r=n===-1?Er.length:n,a=s===-1?Er.length:s;return r-a})}function th(i){return Cr[i]||k(i,"零件")}function eh(i){return lf[i]||"中"}function nh(i){return{side:"侧浇口","pin-point":"点浇口","hot-runner":"热流道"}[i]||k(i,"—")}function ih(i){return{"ejector-pins":"顶针顶出",stripper:"推板顶出",sleeve:"推管顶出"}[i]||k(i,"—")}function sh(i){return i==="lifter"?"斜顶":"滑块"}function ct(i,t=0){let e=Number(i);return Number.isFinite(e)?e.toLocaleString("en-US",{minimumFractionDigits:t,maximumFractionDigits:t}):"—"}function ui(i,t=1){let e=Number(i);return Number.isFinite(e)?ct(e,t)+" mm":"—"}function Me(i,t=2){let e=Number(i);return Number.isFinite(e)?"¥ "+ct(e,t):"—"}function Yi(i,t=1){let e=Number(i);return Number.isFinite(e)?ct(e,t)+"%":"—"}function Zn(i){let t=Number(i);return!Number.isFinite(t)||t<=0?"—":ct(t,0)+" 天"}function Nr(i){let t=Number(i);return Number.isFinite(t)?ct(t,1)+" h":"—"}function rh(i){let t=Number(i);return!Number.isFinite(t)||t<=0?"—":ct(t,1)+" kg"}function Zi(i){let t=Number(i);return!Number.isFinite(t)||t<0?"—":t<1e3?ct(t,0)+" ms":t<6e4?ct(t/1e3,1)+" s":ct(t/6e4,1)+" min"}function ah(i){let t=Number(i);return Number.isFinite(t)?ct(t,t!==0&&Math.abs(t)<1?3:2)+" mm³":"—"}var Yc={high:"高",medium:"中",low:"低"};function Ir(i){let t=k(i).toLowerCase();if(Yc[t])return Yc[t];let e=Number(i);return Number.isFinite(e)?Yi(e<=1?e*100:e,0):""}function oh(i){let t=k(i);if(!t)return"—";let e=new Date(t);if(Number.isNaN(e.getTime()))return t;let n=s=>String(s).padStart(2,"0");return e.getFullYear()+"-"+n(e.getMonth()+1)+"-"+n(e.getDate())+" "+n(e.getHours())+":"+n(e.getMinutes())}function Xo(i,t="—"){let e=typeof i=="string"?i.replace(/\\/g,"/"):"";return e?e.split("/").filter(Boolean).slice(-2).join("/")||e:t}var Jt=Fe("react");var Mi={LEFT:0,MIDDLE:1,RIGHT:2,ROTATE:0,DOLLY:1,PAN:2},Si={ROTATE:0,PAN:1,DOLLY_PAN:2,DOLLY_ROTATE:3},Fh=0,bl=1,Oh=2;var hr=1,Bh=2,ys=3,wi=0,en=1,wn=2,Oi=0,bs=1,Ml=2,Sl=3,wl=4,kh=5;var Bi=100,zh=101,Vh=102,Gh=103,Hh=104,Wh=200,Xh=201,qh=202,Yh=203,Tl=204,El=205,Zh=206,Jh=207,Kh=208,$h=209,jh=210,Qh=211,tu=212,eu=213,nu=214,aa=0,oa=1,la=2,hs=3,ca=4,ha=5,ua=6,da=7,Al=0,iu=1,su=2,zn=0,Cl=1,Rl=2,Pl=3,Nl=4,Il=5,Ll=6,Dl=7;var Ul=300,ki=301,Ms=302,za=303,Va=304,fa=1e3,On=1001,pa=1002,Be=1003,ru=1004;var ur=1005;var tn=1006,Ga=1007;var ai=1008;var on=1009,Fl=1010,Ol=1011,Ss=1012,Ha=1013,Nn=1014,In=1015,Ln=1016,Wa=1017,Xa=1018,zi=1020,Bl=35902,kl=35899,zl=1021,Vl=1022,Dn=1023,ni=1026,oi=1027,Gl=1028,qa=1029,Ti=1030,Ya=1031;var Za=1033,dr=33776,fr=33777,pr=33778,mr=33779,Ja=35840,Ka=35841,$a=35842,ja=35843,Qa=36196,to=37492,eo=37496,no=37488,io=37489,gr=37490,so=37491,ro=37808,ao=37809,oo=37810,lo=37811,co=37812,ho=37813,uo=37814,fo=37815,po=37816,mo=37817,go=37818,vo=37819,xo=37820,_o=37821,yo=36492,bo=36494,Mo=36495,So=36283,wo=36284,vr=36285,To=36286;var Gs=2300,ma=2301,sa=2302,pl=2303,ml=2400,gl=2401,vl=2402;var au=3200;var Eo=0,ou=1,li="",$e="srgb",Hs="srgb-linear",Ws="linear",de="srgb";var ra=7680;var lu=519,cu=512,hu=513,uu=514,Hl=515,du=516,fu=517,Wl=518,Xl=519,pu=35044;var ql="300 es",Mn=2e3,us=2001;function Ff(i){for(let t=i.length-1;t>=0;--t)if(i[t]>=65535)return!0;return!1}function Of(i){return ArrayBuffer.isView(i)&&!(i instanceof DataView)}function Xs(i){return document.createElementNS("http://www.w3.org/1999/xhtml",i)}function mu(){let i=Xs("canvas");return i.style.display="block",i}var lh={},ds=null;function Yl(...i){let t="THREE."+i.shift();ds?ds("log",t,...i):console.log(t,...i)}function gu(i){let t=i[0];if(typeof t=="string"&&t.startsWith("TSL:")){let e=i[1];e&&e.isStackTrace?i[0]+=" "+e.getLocation():i[1]='Stack trace not available. Enable "THREE.Node.captureStackTrace" to capture stack traces.'}return i}function Bt(...i){i=gu(i);let t="THREE."+i.shift();if(ds)ds("warn",t,...i);else{let e=i[0];e&&e.isStackTrace?console.warn(e.getError(t)):console.warn(t,...i)}}function Vt(...i){i=gu(i);let t="THREE."+i.shift();if(ds)ds("error",t,...i);else{let e=i[0];e&&e.isStackTrace?console.error(e.getError(t)):console.error(t,...i)}}function zs(...i){let t=i.join(" ");t in lh||(lh[t]=!0,Bt(...i))}function vu(i,t,e){return new Promise(function(n,s){function r(){switch(i.clientWaitSync(t,i.SYNC_FLUSH_COMMANDS_BIT,0)){case i.WAIT_FAILED:s();break;case i.TIMEOUT_EXPIRED:setTimeout(r,e);break;default:n()}}setTimeout(r,e)})}var xu={[aa]:aa,[la]:ua,[ca]:ca,[hs]:ha,[oa]:oa,[ua]:la,[da]:da,[ha]:hs},Pn=class{addEventListener(t,e){this._listeners===void 0&&(this._listeners={});let n=this._listeners;n[t]===void 0&&(n[t]=[]),n[t].indexOf(e)===-1&&n[t].push(e)}hasEventListener(t,e){let n=this._listeners;return n===void 0?!1:n[t]!==void 0&&n[t].indexOf(e)!==-1}removeEventListener(t,e){let n=this._listeners;if(n===void 0)return;let s=n[t];if(s!==void 0){let r=s.indexOf(e);r!==-1&&s.splice(r,1)}}dispatchEvent(t){let e=this._listeners;if(e===void 0)return;let n=e[t.type];if(n!==void 0){t.target=this;let s=n.slice(0);for(let r=0,a=s.length;r<a;r++)s[r].call(this,t);t.target=null}}},Xe=["00","01","02","03","04","05","06","07","08","09","0a","0b","0c","0d","0e","0f","10","11","12","13","14","15","16","17","18","19","1a","1b","1c","1d","1e","1f","20","21","22","23","24","25","26","27","28","29","2a","2b","2c","2d","2e","2f","30","31","32","33","34","35","36","37","38","39","3a","3b","3c","3d","3e","3f","40","41","42","43","44","45","46","47","48","49","4a","4b","4c","4d","4e","4f","50","51","52","53","54","55","56","57","58","59","5a","5b","5c","5d","5e","5f","60","61","62","63","64","65","66","67","68","69","6a","6b","6c","6d","6e","6f","70","71","72","73","74","75","76","77","78","79","7a","7b","7c","7d","7e","7f","80","81","82","83","84","85","86","87","88","89","8a","8b","8c","8d","8e","8f","90","91","92","93","94","95","96","97","98","99","9a","9b","9c","9d","9e","9f","a0","a1","a2","a3","a4","a5","a6","a7","a8","a9","aa","ab","ac","ad","ae","af","b0","b1","b2","b3","b4","b5","b6","b7","b8","b9","ba","bb","bc","bd","be","bf","c0","c1","c2","c3","c4","c5","c6","c7","c8","c9","ca","cb","cc","cd","ce","cf","d0","d1","d2","d3","d4","d5","d6","d7","d8","d9","da","db","dc","dd","de","df","e0","e1","e2","e3","e4","e5","e6","e7","e8","e9","ea","eb","ec","ed","ee","ef","f0","f1","f2","f3","f4","f5","f6","f7","f8","f9","fa","fb","fc","fd","fe","ff"],ch=1234567,ls=Math.PI/180,fs=180/Math.PI;function ws(){let i=Math.random()*4294967295|0,t=Math.random()*4294967295|0,e=Math.random()*4294967295|0,n=Math.random()*4294967295|0;return(Xe[i&255]+Xe[i>>8&255]+Xe[i>>16&255]+Xe[i>>24&255]+"-"+Xe[t&255]+Xe[t>>8&255]+"-"+Xe[t>>16&15|64]+Xe[t>>24&255]+"-"+Xe[e&63|128]+Xe[e>>8&255]+"-"+Xe[e>>16&255]+Xe[e>>24&255]+Xe[n&255]+Xe[n>>8&255]+Xe[n>>16&255]+Xe[n>>24&255]).toLowerCase()}function te(i,t,e){return Math.max(t,Math.min(e,i))}function Zl(i,t){return(i%t+t)%t}function Bf(i,t,e,n,s){return n+(i-t)*(s-n)/(e-t)}function kf(i,t,e){return i!==t?(e-i)/(t-i):0}function Vs(i,t,e){return(1-e)*i+e*t}function zf(i,t,e,n){return Vs(i,t,1-Math.exp(-e*n))}function Vf(i,t=1){return t-Math.abs(Zl(i,t*2)-t)}function Gf(i,t,e){return i<=t?0:i>=e?1:(i=(i-t)/(e-t),i*i*(3-2*i))}function Hf(i,t,e){return i<=t?0:i>=e?1:(i=(i-t)/(e-t),i*i*i*(i*(i*6-15)+10))}function Wf(i,t){return i+Math.floor(Math.random()*(t-i+1))}function Xf(i,t){return i+Math.random()*(t-i)}function qf(i){return i*(.5-Math.random())}function Yf(i){i!==void 0&&(ch=i);let t=ch+=1831565813;return t=Math.imul(t^t>>>15,t|1),t^=t+Math.imul(t^t>>>7,t|61),((t^t>>>14)>>>0)/4294967296}function Zf(i){return i*ls}function Jf(i){return i*fs}function Kf(i){return i>0&&Number.isInteger(i)&&2**Math.round(Math.log2(i))===i}function $f(i){return Math.pow(2,Math.ceil(Math.log(i)/Math.LN2))}function Jl(i){return Math.pow(2,Math.floor(Math.log(i)/Math.LN2))}function jf(i,t,e,n,s){let r=Math.cos,a=Math.sin,o=r(e/2),l=a(e/2),c=r((t+n)/2),h=a((t+n)/2),u=r((t-n)/2),d=a((t-n)/2),m=r((n-t)/2),g=a((n-t)/2);switch(s){case"XYX":i.set(o*h,l*u,l*d,o*c);break;case"YZY":i.set(l*d,o*h,l*u,o*c);break;case"ZXZ":i.set(l*u,l*d,o*h,o*c);break;case"XZX":i.set(o*h,l*g,l*m,o*c);break;case"YXY":i.set(l*m,o*h,l*g,o*c);break;case"ZYZ":i.set(l*g,l*m,o*h,o*c);break;default:Bt("MathUtils: .setQuaternionFromProperEuler() encountered an unknown order: "+s)}}function Kl(i){switch(i.constructor){case Uint32Array:return 4294967295;case Uint16Array:return 65535;case Uint8Array:case Uint8ClampedArray:return 255;case Int32Array:return 2147483647;case Int16Array:return 32767;case Int8Array:return 127;default:return}}function _u(i,t){if(t.constructor===Float32Array)return i;let e=Kl(t);if(e===void 0)throw new Error("THREE.MathUtils: Invalid component type.");return Math.max(i/e,-1)}function yu(i,t){if(t.constructor===Float32Array)return i;let e=Kl(t);if(e===void 0)throw new Error("THREE.MathUtils: Invalid component type.");return Math.round(i*e)}var $l={DEG2RAD:ls,RAD2DEG:fs,generateUUID:ws,clamp:te,euclideanModulo:Zl,mapLinear:Bf,inverseLerp:kf,lerp:Vs,damp:zf,pingpong:Vf,smoothstep:Gf,smootherstep:Hf,randInt:Wf,randFloat:Xf,randFloatSpread:qf,seededRandom:Yf,degToRad:Zf,radToDeg:Jf,isPowerOfTwo:Kf,ceilPowerOfTwo:$f,floorPowerOfTwo:Jl,setQuaternionFromProperEuler:jf,normalize:yu,denormalize:_u},Gt=class{static{this.prototype.isVector2=!0}constructor(t=0,e=0){this.x=t,this.y=e}get width(){return this.x}set width(t){this.x=t}get height(){return this.y}set height(t){this.y=t}set(t,e){return this.x=t,this.y=e,this}setScalar(t){return this.x=t,this.y=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;default:throw new Error("THREE.Vector2: index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;default:throw new Error("THREE.Vector2: index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y)}copy(t){return this.x=t.x,this.y=t.y,this}add(t){return this.x+=t.x,this.y+=t.y,this}addScalar(t){return this.x+=t,this.y+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this}subScalar(t){return this.x-=t,this.y-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this}multiply(t){return this.x*=t.x,this.y*=t.y,this}multiplyScalar(t){return this.x*=t,this.y*=t,this}divide(t){return this.x/=t.x,this.y/=t.y,this}divideScalar(t){return this.multiplyScalar(1/t)}applyMatrix3(t){let e=this.x,n=this.y,s=t.elements;return this.x=s[0]*e+s[3]*n+s[6],this.y=s[1]*e+s[4]*n+s[7],this}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this}clamp(t,e){return this.x=te(this.x,t.x,e.x),this.y=te(this.y,t.y,e.y),this}clampScalar(t,e){return this.x=te(this.x,t,e),this.y=te(this.y,t,e),this}clampLength(t,e){let n=this.length();return this.divideScalar(n||1).multiplyScalar(te(n,t,e))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this}negate(){return this.x=-this.x,this.y=-this.y,this}dot(t){return this.x*t.x+this.y*t.y}cross(t){return this.x*t.y-this.y*t.x}lengthSq(){return this.x*this.x+this.y*this.y}length(){return Math.sqrt(this.x*this.x+this.y*this.y)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)}normalize(){return this.divideScalar(this.length()||1)}angle(){return Math.atan2(-this.y,-this.x)+Math.PI}angleTo(t){let e=Math.sqrt(this.lengthSq()*t.lengthSq());if(e===0)return Math.PI/2;let n=this.dot(t)/e;return Math.acos(te(n,-1,1))}distanceTo(t){return Math.sqrt(this.distanceToSquared(t))}distanceToSquared(t){let e=this.x-t.x,n=this.y-t.y;return e*e+n*n}manhattanDistanceTo(t){return Math.abs(this.x-t.x)+Math.abs(this.y-t.y)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this}lerpVectors(t,e,n){return this.x=t.x+(e.x-t.x)*n,this.y=t.y+(e.y-t.y)*n,this}equals(t){return t.x===this.x&&t.y===this.y}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this}rotateAround(t,e){let n=Math.cos(e),s=Math.sin(e),r=this.x-t.x,a=this.y-t.y;return this.x=r*n-a*s+t.x,this.y=r*s+a*n+t.y,this}random(){return this.x=Math.random(),this.y=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y}},fn=class{constructor(t=0,e=0,n=0,s=1){this.isQuaternion=!0,this._x=t,this._y=e,this._z=n,this._w=s}static slerpFlat(t,e,n,s,r,a,o){let l=n[s+0],c=n[s+1],h=n[s+2],u=n[s+3],d=r[a+0],m=r[a+1],g=r[a+2],x=r[a+3];if(u!==x||l!==d||c!==m||h!==g){let f=l*d+c*m+h*g+u*x;f<0&&(d=-d,m=-m,g=-g,x=-x,f=-f);let p=1-o;if(f<.9995){let b=Math.acos(f),T=Math.sin(b);p=Math.sin(p*b)/T,o=Math.sin(o*b)/T,l=l*p+d*o,c=c*p+m*o,h=h*p+g*o,u=u*p+x*o}else{l=l*p+d*o,c=c*p+m*o,h=h*p+g*o,u=u*p+x*o;let b=1/Math.sqrt(l*l+c*c+h*h+u*u);l*=b,c*=b,h*=b,u*=b}}t[e]=l,t[e+1]=c,t[e+2]=h,t[e+3]=u}static multiplyQuaternionsFlat(t,e,n,s,r,a){let o=n[s],l=n[s+1],c=n[s+2],h=n[s+3],u=r[a],d=r[a+1],m=r[a+2],g=r[a+3];return t[e]=o*g+h*u+l*m-c*d,t[e+1]=l*g+h*d+c*u-o*m,t[e+2]=c*g+h*m+o*d-l*u,t[e+3]=h*g-o*u-l*d-c*m,t}get x(){return this._x}set x(t){this._x=t,this._onChangeCallback()}get y(){return this._y}set y(t){this._y=t,this._onChangeCallback()}get z(){return this._z}set z(t){this._z=t,this._onChangeCallback()}get w(){return this._w}set w(t){this._w=t,this._onChangeCallback()}set(t,e,n,s){return this._x=t,this._y=e,this._z=n,this._w=s,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._w)}copy(t){return this._x=t.x,this._y=t.y,this._z=t.z,this._w=t.w,this._onChangeCallback(),this}setFromEuler(t,e=!0){let n=t._x,s=t._y,r=t._z,a=t._order,o=Math.cos,l=Math.sin,c=o(n/2),h=o(s/2),u=o(r/2),d=l(n/2),m=l(s/2),g=l(r/2);switch(a){case"XYZ":this._x=d*h*u+c*m*g,this._y=c*m*u-d*h*g,this._z=c*h*g+d*m*u,this._w=c*h*u-d*m*g;break;case"YXZ":this._x=d*h*u+c*m*g,this._y=c*m*u-d*h*g,this._z=c*h*g-d*m*u,this._w=c*h*u+d*m*g;break;case"ZXY":this._x=d*h*u-c*m*g,this._y=c*m*u+d*h*g,this._z=c*h*g+d*m*u,this._w=c*h*u-d*m*g;break;case"ZYX":this._x=d*h*u-c*m*g,this._y=c*m*u+d*h*g,this._z=c*h*g-d*m*u,this._w=c*h*u+d*m*g;break;case"YZX":this._x=d*h*u+c*m*g,this._y=c*m*u+d*h*g,this._z=c*h*g-d*m*u,this._w=c*h*u-d*m*g;break;case"XZY":this._x=d*h*u-c*m*g,this._y=c*m*u-d*h*g,this._z=c*h*g+d*m*u,this._w=c*h*u+d*m*g;break;default:Bt("Quaternion: .setFromEuler() encountered an unknown order: "+a)}return e===!0&&this._onChangeCallback(),this}setFromAxisAngle(t,e){let n=e/2,s=Math.sin(n);return this._x=t.x*s,this._y=t.y*s,this._z=t.z*s,this._w=Math.cos(n),this._onChangeCallback(),this}setFromRotationMatrix(t){let e=t.elements,n=e[0],s=e[4],r=e[8],a=e[1],o=e[5],l=e[9],c=e[2],h=e[6],u=e[10],d=n+o+u;if(d>0){let m=.5/Math.sqrt(d+1);this._w=.25/m,this._x=(h-l)*m,this._y=(r-c)*m,this._z=(a-s)*m}else if(n>o&&n>u){let m=2*Math.sqrt(1+n-o-u);this._w=(h-l)/m,this._x=.25*m,this._y=(s+a)/m,this._z=(r+c)/m}else if(o>u){let m=2*Math.sqrt(1+o-n-u);this._w=(r-c)/m,this._x=(s+a)/m,this._y=.25*m,this._z=(l+h)/m}else{let m=2*Math.sqrt(1+u-n-o);this._w=(a-s)/m,this._x=(r+c)/m,this._y=(l+h)/m,this._z=.25*m}return this._onChangeCallback(),this}setFromUnitVectors(t,e){let n=t.dot(e)+1;return n<1e-8?(n=0,Math.abs(t.x)>Math.abs(t.z)?(this._x=-t.y,this._y=t.x,this._z=0,this._w=n):(this._x=0,this._y=-t.z,this._z=t.y,this._w=n)):(this._x=t.y*e.z-t.z*e.y,this._y=t.z*e.x-t.x*e.z,this._z=t.x*e.y-t.y*e.x,this._w=n),this.normalize()}angleTo(t){return 2*Math.acos(Math.abs(te(this.dot(t),-1,1)))}rotateTowards(t,e){let n=this.angleTo(t);if(n===0)return this;let s=Math.min(1,e/n);return this.slerp(t,s),this}identity(){return this.set(0,0,0,1)}invert(){return this.conjugate()}conjugate(){return this._x*=-1,this._y*=-1,this._z*=-1,this._onChangeCallback(),this}dot(t){return this._x*t._x+this._y*t._y+this._z*t._z+this._w*t._w}lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}length(){return Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}normalize(){let t=this.length();return t===0?(this._x=0,this._y=0,this._z=0,this._w=1):(t=1/t,this._x=this._x*t,this._y=this._y*t,this._z=this._z*t,this._w=this._w*t),this._onChangeCallback(),this}multiply(t){return this.multiplyQuaternions(this,t)}premultiply(t){return this.multiplyQuaternions(t,this)}multiplyQuaternions(t,e){let n=t._x,s=t._y,r=t._z,a=t._w,o=e._x,l=e._y,c=e._z,h=e._w;return this._x=n*h+a*o+s*c-r*l,this._y=s*h+a*l+r*o-n*c,this._z=r*h+a*c+n*l-s*o,this._w=a*h-n*o-s*l-r*c,this._onChangeCallback(),this}slerp(t,e){let n=t._x,s=t._y,r=t._z,a=t._w,o=this.dot(t);o<0&&(n=-n,s=-s,r=-r,a=-a,o=-o);let l=1-e;if(o<.9995){let c=Math.acos(o),h=Math.sin(c);l=Math.sin(l*c)/h,e=Math.sin(e*c)/h,this._x=this._x*l+n*e,this._y=this._y*l+s*e,this._z=this._z*l+r*e,this._w=this._w*l+a*e,this._onChangeCallback()}else this._x=this._x*l+n*e,this._y=this._y*l+s*e,this._z=this._z*l+r*e,this._w=this._w*l+a*e,this.normalize();return this}slerpQuaternions(t,e,n){return this.copy(t).slerp(e,n)}random(){let t=2*Math.PI*Math.random(),e=2*Math.PI*Math.random(),n=Math.random(),s=Math.sqrt(1-n),r=Math.sqrt(n);return this.set(s*Math.sin(t),s*Math.cos(t),r*Math.sin(e),r*Math.cos(e))}equals(t){return t._x===this._x&&t._y===this._y&&t._z===this._z&&t._w===this._w}fromArray(t,e=0){return this._x=t[e],this._y=t[e+1],this._z=t[e+2],this._w=t[e+3],this._onChangeCallback(),this}toArray(t=[],e=0){return t[e]=this._x,t[e+1]=this._y,t[e+2]=this._z,t[e+3]=this._w,t}fromBufferAttribute(t,e){return this._x=t.getX(e),this._y=t.getY(e),this._z=t.getZ(e),this._w=t.getW(e),this._onChangeCallback(),this}toJSON(){return this.toArray()}_onChange(t){return this._onChangeCallback=t,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._w}},B=class{static{this.prototype.isVector3=!0}constructor(t=0,e=0,n=0){this.x=t,this.y=e,this.z=n}set(t,e,n){return n===void 0&&(n=this.z),this.x=t,this.y=e,this.z=n,this}setScalar(t){return this.x=t,this.y=t,this.z=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setZ(t){return this.z=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;case 2:this.z=e;break;default:throw new Error("THREE.Vector3: index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;case 2:return this.z;default:throw new Error("THREE.Vector3: index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y,this.z)}copy(t){return this.x=t.x,this.y=t.y,this.z=t.z,this}add(t){return this.x+=t.x,this.y+=t.y,this.z+=t.z,this}addScalar(t){return this.x+=t,this.y+=t,this.z+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this.z=t.z+e.z,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this.z+=t.z*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this.z-=t.z,this}subScalar(t){return this.x-=t,this.y-=t,this.z-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this.z=t.z-e.z,this}multiply(t){return this.x*=t.x,this.y*=t.y,this.z*=t.z,this}multiplyScalar(t){return this.x*=t,this.y*=t,this.z*=t,this}multiplyVectors(t,e){return this.x=t.x*e.x,this.y=t.y*e.y,this.z=t.z*e.z,this}applyEuler(t){return this.applyQuaternion(hh.setFromEuler(t))}applyAxisAngle(t,e){return this.applyQuaternion(hh.setFromAxisAngle(t,e))}applyMatrix3(t){let e=this.x,n=this.y,s=this.z,r=t.elements;return this.x=r[0]*e+r[3]*n+r[6]*s,this.y=r[1]*e+r[4]*n+r[7]*s,this.z=r[2]*e+r[5]*n+r[8]*s,this}applyNormalMatrix(t){return this.applyMatrix3(t).normalize()}applyMatrix4(t){let e=this.x,n=this.y,s=this.z,r=t.elements,a=1/(r[3]*e+r[7]*n+r[11]*s+r[15]);return this.x=(r[0]*e+r[4]*n+r[8]*s+r[12])*a,this.y=(r[1]*e+r[5]*n+r[9]*s+r[13])*a,this.z=(r[2]*e+r[6]*n+r[10]*s+r[14])*a,this}applyQuaternion(t){let e=this.x,n=this.y,s=this.z,r=t.x,a=t.y,o=t.z,l=t.w,c=2*(a*s-o*n),h=2*(o*e-r*s),u=2*(r*n-a*e);return this.x=e+l*c+a*u-o*h,this.y=n+l*h+o*c-r*u,this.z=s+l*u+r*h-a*c,this}project(t){return this.applyMatrix4(t.matrixWorldInverse).applyMatrix4(t.projectionMatrix)}unproject(t){return this.applyMatrix4(t.projectionMatrixInverse).applyMatrix4(t.matrixWorld)}transformDirection(t){let e=this.x,n=this.y,s=this.z,r=t.elements;return this.x=r[0]*e+r[4]*n+r[8]*s,this.y=r[1]*e+r[5]*n+r[9]*s,this.z=r[2]*e+r[6]*n+r[10]*s,this.normalize()}divide(t){return this.x/=t.x,this.y/=t.y,this.z/=t.z,this}divideScalar(t){return this.multiplyScalar(1/t)}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this.z=Math.min(this.z,t.z),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this.z=Math.max(this.z,t.z),this}clamp(t,e){return this.x=te(this.x,t.x,e.x),this.y=te(this.y,t.y,e.y),this.z=te(this.z,t.z,e.z),this}clampScalar(t,e){return this.x=te(this.x,t,e),this.y=te(this.y,t,e),this.z=te(this.z,t,e),this}clampLength(t,e){let n=this.length();return this.divideScalar(n||1).multiplyScalar(te(n,t,e))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this}dot(t){return this.x*t.x+this.y*t.y+this.z*t.z}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)}normalize(){return this.divideScalar(this.length()||1)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this.z+=(t.z-this.z)*e,this}lerpVectors(t,e,n){return this.x=t.x+(e.x-t.x)*n,this.y=t.y+(e.y-t.y)*n,this.z=t.z+(e.z-t.z)*n,this}cross(t){return this.crossVectors(this,t)}crossVectors(t,e){let n=t.x,s=t.y,r=t.z,a=e.x,o=e.y,l=e.z;return this.x=s*l-r*o,this.y=r*a-n*l,this.z=n*o-s*a,this}projectOnVector(t){let e=t.lengthSq();if(e===0)return this.set(0,0,0);let n=t.dot(this)/e;return this.copy(t).multiplyScalar(n)}projectOnPlane(t){return qo.copy(this).projectOnVector(t),this.sub(qo)}reflect(t){return this.sub(qo.copy(t).multiplyScalar(2*this.dot(t)))}angleTo(t){let e=Math.sqrt(this.lengthSq()*t.lengthSq());if(e===0)return Math.PI/2;let n=this.dot(t)/e;return Math.acos(te(n,-1,1))}distanceTo(t){return Math.sqrt(this.distanceToSquared(t))}distanceToSquared(t){let e=this.x-t.x,n=this.y-t.y,s=this.z-t.z;return e*e+n*n+s*s}manhattanDistanceTo(t){return Math.abs(this.x-t.x)+Math.abs(this.y-t.y)+Math.abs(this.z-t.z)}setFromSpherical(t){return this.setFromSphericalCoords(t.radius,t.phi,t.theta)}setFromSphericalCoords(t,e,n){let s=Math.sin(e)*t;return this.x=s*Math.sin(n),this.y=Math.cos(e)*t,this.z=s*Math.cos(n),this}setFromCylindrical(t){return this.setFromCylindricalCoords(t.radius,t.theta,t.y)}setFromCylindricalCoords(t,e,n){return this.x=t*Math.sin(e),this.y=n,this.z=t*Math.cos(e),this}setFromMatrixPosition(t){let e=t.elements;return this.x=e[12],this.y=e[13],this.z=e[14],this}setFromMatrixScale(t){let e=this.setFromMatrixColumn(t,0).length(),n=this.setFromMatrixColumn(t,1).length(),s=this.setFromMatrixColumn(t,2).length();return this.x=e,this.y=n,this.z=s,this}setFromMatrixColumn(t,e){return this.fromArray(t.elements,e*4)}setFromMatrix3Column(t,e){return this.fromArray(t.elements,e*3)}setFromEuler(t){return this.x=t._x,this.y=t._y,this.z=t._z,this}setFromColor(t){return this.x=t.r,this.y=t.g,this.z=t.b,this}equals(t){return t.x===this.x&&t.y===this.y&&t.z===this.z}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this.z=t[e+2],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t[e+2]=this.z,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this.z=t.getZ(e),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this}randomDirection(){let t=Math.random()*Math.PI*2,e=Math.random()*2-1,n=Math.sqrt(1-e*e);return this.x=n*Math.cos(t),this.y=e,this.z=n*Math.sin(t),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z}},qo=new B,hh=new fn,Ht=class{static{this.prototype.isMatrix3=!0}constructor(t,e,n,s,r,a,o,l,c){this.elements=[1,0,0,0,1,0,0,0,1],t!==void 0&&this.set(t,e,n,s,r,a,o,l,c)}set(t,e,n,s,r,a,o,l,c){let h=this.elements;return h[0]=t,h[1]=s,h[2]=o,h[3]=e,h[4]=r,h[5]=l,h[6]=n,h[7]=a,h[8]=c,this}identity(){return this.set(1,0,0,0,1,0,0,0,1),this}copy(t){let e=this.elements,n=t.elements;return e[0]=n[0],e[1]=n[1],e[2]=n[2],e[3]=n[3],e[4]=n[4],e[5]=n[5],e[6]=n[6],e[7]=n[7],e[8]=n[8],this}extractBasis(t,e,n){return t.setFromMatrix3Column(this,0),e.setFromMatrix3Column(this,1),n.setFromMatrix3Column(this,2),this}setFromMatrix4(t){let e=t.elements;return this.set(e[0],e[4],e[8],e[1],e[5],e[9],e[2],e[6],e[10]),this}multiply(t){return this.multiplyMatrices(this,t)}premultiply(t){return this.multiplyMatrices(t,this)}multiplyMatrices(t,e){let n=t.elements,s=e.elements,r=this.elements,a=n[0],o=n[3],l=n[6],c=n[1],h=n[4],u=n[7],d=n[2],m=n[5],g=n[8],x=s[0],f=s[3],p=s[6],b=s[1],T=s[4],S=s[7],R=s[2],E=s[5],v=s[8];return r[0]=a*x+o*b+l*R,r[3]=a*f+o*T+l*E,r[6]=a*p+o*S+l*v,r[1]=c*x+h*b+u*R,r[4]=c*f+h*T+u*E,r[7]=c*p+h*S+u*v,r[2]=d*x+m*b+g*R,r[5]=d*f+m*T+g*E,r[8]=d*p+m*S+g*v,this}multiplyScalar(t){let e=this.elements;return e[0]*=t,e[3]*=t,e[6]*=t,e[1]*=t,e[4]*=t,e[7]*=t,e[2]*=t,e[5]*=t,e[8]*=t,this}determinant(){let t=this.elements,e=t[0],n=t[1],s=t[2],r=t[3],a=t[4],o=t[5],l=t[6],c=t[7],h=t[8];return e*a*h-e*o*c-n*r*h+n*o*l+s*r*c-s*a*l}invert(){let t=this.elements,e=t[0],n=t[1],s=t[2],r=t[3],a=t[4],o=t[5],l=t[6],c=t[7],h=t[8],u=h*a-o*c,d=o*l-h*r,m=c*r-a*l,g=e*u+n*d+s*m;if(g===0)return this.set(0,0,0,0,0,0,0,0,0);let x=1/g;return t[0]=u*x,t[1]=(s*c-h*n)*x,t[2]=(o*n-s*a)*x,t[3]=d*x,t[4]=(h*e-s*l)*x,t[5]=(s*r-o*e)*x,t[6]=m*x,t[7]=(n*l-c*e)*x,t[8]=(a*e-n*r)*x,this}transpose(){let t,e=this.elements;return t=e[1],e[1]=e[3],e[3]=t,t=e[2],e[2]=e[6],e[6]=t,t=e[5],e[5]=e[7],e[7]=t,this}getNormalMatrix(t){return this.setFromMatrix4(t).invert().transpose()}transposeIntoArray(t){let e=this.elements;return t[0]=e[0],t[1]=e[3],t[2]=e[6],t[3]=e[1],t[4]=e[4],t[5]=e[7],t[6]=e[2],t[7]=e[5],t[8]=e[8],this}setUvTransform(t,e,n,s,r,a,o){let l=Math.cos(r),c=Math.sin(r);return this.set(n*l,n*c,-n*(l*a+c*o)+a+t,-s*c,s*l,-s*(-c*a+l*o)+o+e,0,0,1),this}scale(t,e){return zs("Matrix3: .scale() is deprecated. Use .makeScale() instead."),this.premultiply(Yo.makeScale(t,e)),this}rotate(t){return zs("Matrix3: .rotate() is deprecated. Use .makeRotation() instead."),this.premultiply(Yo.makeRotation(-t)),this}translate(t,e){return zs("Matrix3: .translate() is deprecated. Use .makeTranslation() instead."),this.premultiply(Yo.makeTranslation(t,e)),this}makeTranslation(t,e){return t.isVector2?this.set(1,0,t.x,0,1,t.y,0,0,1):this.set(1,0,t,0,1,e,0,0,1),this}makeRotation(t){let e=Math.cos(t),n=Math.sin(t);return this.set(e,-n,0,n,e,0,0,0,1),this}makeScale(t,e){return this.set(t,0,0,0,e,0,0,0,1),this}equals(t){let e=this.elements,n=t.elements;for(let s=0;s<9;s++)if(e[s]!==n[s])return!1;return!0}fromArray(t,e=0){for(let n=0;n<9;n++)this.elements[n]=t[n+e];return this}toArray(t=[],e=0){let n=this.elements;return t[e]=n[0],t[e+1]=n[1],t[e+2]=n[2],t[e+3]=n[3],t[e+4]=n[4],t[e+5]=n[5],t[e+6]=n[6],t[e+7]=n[7],t[e+8]=n[8],t}clone(){return new this.constructor().fromArray(this.elements)}},Yo=new Ht,uh=new Ht().set(.4123908,.3575843,.1804808,.212639,.7151687,.0721923,.0193308,.1191948,.9505322),dh=new Ht().set(3.2409699,-1.5373832,-.4986108,-.9692436,1.8759675,.0415551,.0556301,-.203977,1.0569715);function Qf(){let i={enabled:!0,workingColorSpace:Hs,spaces:{},convert:function(s,r,a){return this.enabled===!1||r===a||!r||!a||(this.spaces[r].transfer===de&&(s.r=ei(s.r),s.g=ei(s.g),s.b=ei(s.b)),this.spaces[r].primaries!==this.spaces[a].primaries&&(s.applyMatrix3(this.spaces[r].toXYZ),s.applyMatrix3(this.spaces[a].fromXYZ)),this.spaces[a].transfer===de&&(s.r=cs(s.r),s.g=cs(s.g),s.b=cs(s.b))),s},workingToColorSpace:function(s,r){return this.convert(s,this.workingColorSpace,r)},colorSpaceToWorking:function(s,r){return this.convert(s,r,this.workingColorSpace)},getPrimaries:function(s){return this.spaces[s].primaries},getTransfer:function(s){return s===li?Ws:this.spaces[s].transfer},getToneMappingMode:function(s){return this.spaces[s].outputColorSpaceConfig.toneMappingMode||"standard"},getLuminanceCoefficients:function(s,r=this.workingColorSpace){return s.fromArray(this.spaces[r].luminanceCoefficients)},define:function(s){Object.assign(this.spaces,s)},_getMatrix:function(s,r,a){return s.copy(this.spaces[a].fromXYZ).multiply(this.spaces[r].toXYZ)},_getDrawingBufferColorSpace:function(s){return this.spaces[s].outputColorSpaceConfig.drawingBufferColorSpace},_getUnpackColorSpace:function(s=this.workingColorSpace){return this.spaces[s].workingColorSpaceConfig.unpackColorSpace}},t=[.64,.33,.3,.6,.15,.06],e=[.2126,.7152,.0722],n=[.3127,.329];return i.define({[Hs]:{primaries:t,whitePoint:n,transfer:Ws,toXYZ:uh,fromXYZ:dh,luminanceCoefficients:e,workingColorSpaceConfig:{unpackColorSpace:$e},outputColorSpaceConfig:{drawingBufferColorSpace:$e}},[$e]:{primaries:t,whitePoint:n,transfer:de,toXYZ:uh,fromXYZ:dh,luminanceCoefficients:e,outputColorSpaceConfig:{drawingBufferColorSpace:$e}}}),i}var ie=Qf();function ei(i){return i<.04045?i*.0773993808:Math.pow(i*.9478672986+.0521327014,2.4)}function cs(i){return i<.0031308?i*12.92:1.055*Math.pow(i,.41666)-.055}var Ji,ga=class{static getDataURL(t,e="image/png"){if(/^data:/i.test(t.src)||typeof HTMLCanvasElement>"u")return t.src;let n;if(t instanceof HTMLCanvasElement)n=t;else{Ji===void 0&&(Ji=Xs("canvas")),Ji.width=t.width,Ji.height=t.height;let s=Ji.getContext("2d");t instanceof ImageData?s.putImageData(t,0,0):s.drawImage(t,0,0,t.width,t.height),n=Ji}return n.toDataURL(e)}static sRGBToLinear(t){if(typeof HTMLImageElement<"u"&&t instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&t instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&t instanceof ImageBitmap){let e=Xs("canvas");e.width=t.width,e.height=t.height;let n=e.getContext("2d");n.drawImage(t,0,0,t.width,t.height);let s=n.getImageData(0,0,t.width,t.height),r=s.data;for(let a=0;a<r.length;a++)r[a]=ei(r[a]/255)*255;return n.putImageData(s,0,0),e}else if(t.data){let e=t.data.slice(0);for(let n=0;n<e.length;n++)e instanceof Uint8Array||e instanceof Uint8ClampedArray?e[n]=Math.floor(ei(e[n]/255)*255):e[n]=ei(e[n]);return{data:e,width:t.width,height:t.height}}else return Bt("ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied."),t}},tp=0,ps=class{constructor(t=null){this.isTextureSource=!0,Object.defineProperty(this,"id",{value:tp++}),this.uuid=ws(),this.data=t,this.dataReady=!0,this.version=0}getSize(t){let e=this.data;return typeof HTMLVideoElement<"u"&&e instanceof HTMLVideoElement?t.set(e.videoWidth,e.videoHeight,0):typeof VideoFrame<"u"&&e instanceof VideoFrame?t.set(e.displayWidth,e.displayHeight,0):e!==null?t.set(e.width||0,e.height||0,e.depth||0):t.set(0,0,0),t}set needsUpdate(t){t===!0&&this.version++}toJSON(t){let e=t===void 0||typeof t=="string";if(!e&&t.images[this.uuid]!==void 0)return t.images[this.uuid];let n={uuid:this.uuid,url:""},s=this.data;if(s!==null){let r;if(Array.isArray(s)){r=[];for(let a=0,o=s.length;a<o;a++)s[a].isDataTexture?r.push(Zo(s[a].image)):r.push(Zo(s[a]))}else r=Zo(s);n.url=r}return e||(t.images[this.uuid]=n),n}};function Zo(i){return typeof HTMLImageElement<"u"&&i instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&i instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&i instanceof ImageBitmap?ga.getDataURL(i):i.data?{data:Array.from(i.data),width:i.width,height:i.height,type:i.data.constructor.name}:(Bt("Texture: Unable to serialize Texture."),{})}var ep=0,Jo=new B,an=class i extends Pn{constructor(t=i.DEFAULT_IMAGE,e=i.DEFAULT_MAPPING,n=On,s=On,r=tn,a=ai,o=Dn,l=on,c=i.DEFAULT_ANISOTROPY,h=li){super(),this.isTexture=!0,Object.defineProperty(this,"id",{value:ep++}),this.uuid=ws(),this.name="",this.source=new ps(t),this.mipmaps=[],this.mapping=e,this.channel=0,this.wrapS=n,this.wrapT=s,this.magFilter=r,this.minFilter=a,this.anisotropy=c,this.format=o,this.internalFormat=null,this.type=l,this.offset=new Gt(0,0),this.repeat=new Gt(1,1),this.center=new Gt(0,0),this.rotation=0,this.matrixAutoUpdate=!0,this.matrix=new Ht,this.generateMipmaps=!0,this.mipmapsAutoUpdate=!0,this.premultiplyAlpha=!1,this.flipY=!0,this.unpackAlignment=4,this.colorSpace=h,this.userData={},this.updateRanges=[],this.version=0,this.onUpdate=null,this.renderTarget=null,this.isRenderTargetTexture=!1,this.isArrayTexture=!!(t&&t.depth&&t.depth>1),this.pmremVersion=0,this.isPMREMTexture=!1,this.normalized=!1}get width(){return this.source.getSize(Jo).x}get height(){return this.source.getSize(Jo).y}get depth(){return this.source.getSize(Jo).z}get image(){return this.source.data}set image(t){this.source.data=t}updateMatrix(){this.matrix.setUvTransform(this.offset.x,this.offset.y,this.repeat.x,this.repeat.y,this.rotation,this.center.x,this.center.y)}addUpdateRange(t,e){this.updateRanges.push({start:t,count:e})}clearUpdateRanges(){this.updateRanges.length=0}clone(){return new this.constructor().copy(this)}copy(t){return this.name=t.name,this.source=t.source,this.mipmaps=t.mipmaps.slice(0),this.mapping=t.mapping,this.channel=t.channel,this.wrapS=t.wrapS,this.wrapT=t.wrapT,this.magFilter=t.magFilter,this.minFilter=t.minFilter,this.anisotropy=t.anisotropy,this.format=t.format,this.internalFormat=t.internalFormat,this.type=t.type,this.normalized=t.normalized,this.offset.copy(t.offset),this.repeat.copy(t.repeat),this.center.copy(t.center),this.rotation=t.rotation,this.matrixAutoUpdate=t.matrixAutoUpdate,this.matrix.copy(t.matrix),this.generateMipmaps=t.generateMipmaps,this.mipmapsAutoUpdate=t.mipmapsAutoUpdate,this.premultiplyAlpha=t.premultiplyAlpha,this.flipY=t.flipY,this.unpackAlignment=t.unpackAlignment,this.colorSpace=t.colorSpace,this.renderTarget=t.renderTarget,this.isRenderTargetTexture=t.isRenderTargetTexture,this.isPMREMTexture=t.isPMREMTexture,this.isArrayTexture=t.isArrayTexture,this.userData=JSON.parse(JSON.stringify(t.userData)),this.needsUpdate=!0,this}setValues(t){for(let e in t){let n=t[e];if(n===void 0){Bt(`Texture.setValues(): parameter '${e}' has value of undefined.`);continue}let s=this[e];if(s===void 0){Bt(`Texture.setValues(): property '${e}' does not exist.`);continue}s&&n&&s.isVector2&&n.isVector2||s&&n&&s.isVector3&&n.isVector3||s&&n&&s.isMatrix3&&n.isMatrix3?s.copy(n):this[e]=n}}toJSON(t){let e=t===void 0||typeof t=="string";if(!e&&t.textures[this.uuid]!==void 0)return t.textures[this.uuid];let n={metadata:{version:4.7,type:"Texture",generator:"Texture.toJSON"},uuid:this.uuid,name:this.name,image:this.source.toJSON(t).uuid,mapping:this.mapping,channel:this.channel,repeat:[this.repeat.x,this.repeat.y],offset:[this.offset.x,this.offset.y],center:[this.center.x,this.center.y],rotation:this.rotation,wrap:[this.wrapS,this.wrapT],format:this.format,internalFormat:this.internalFormat,type:this.type,normalized:this.normalized,colorSpace:this.colorSpace,minFilter:this.minFilter,magFilter:this.magFilter,anisotropy:this.anisotropy,flipY:this.flipY,generateMipmaps:this.generateMipmaps,mipmapsAutoUpdate:this.mipmapsAutoUpdate,premultiplyAlpha:this.premultiplyAlpha,unpackAlignment:this.unpackAlignment};return Object.keys(this.userData).length>0&&(n.userData=this.userData),e||(t.textures[this.uuid]=n),n}dispose(){this.dispatchEvent({type:"dispose"})}transformUv(t){if(this.mapping!==Ul)return t;if(t.applyMatrix3(this.matrix),t.x<0||t.x>1)switch(this.wrapS){case fa:t.x=t.x-Math.floor(t.x);break;case On:t.x=t.x<0?0:1;break;case pa:Math.abs(Math.floor(t.x)%2)===1?t.x=Math.ceil(t.x)-t.x:t.x=t.x-Math.floor(t.x);break}if(t.y<0||t.y>1)switch(this.wrapT){case fa:t.y=t.y-Math.floor(t.y);break;case On:t.y=t.y<0?0:1;break;case pa:Math.abs(Math.floor(t.y)%2)===1?t.y=Math.ceil(t.y)-t.y:t.y=t.y-Math.floor(t.y);break}return this.flipY&&(t.y=1-t.y),t}set needsUpdate(t){t===!0&&(this.version++,this.source.needsUpdate=!0)}set needsPMREMUpdate(t){t===!0&&this.pmremVersion++}};an.DEFAULT_IMAGE=null;an.DEFAULT_MAPPING=Ul;an.DEFAULT_ANISOTROPY=1;var Se=class{static{this.prototype.isVector4=!0}constructor(t=0,e=0,n=0,s=1){this.x=t,this.y=e,this.z=n,this.w=s}get width(){return this.z}set width(t){this.z=t}get height(){return this.w}set height(t){this.w=t}set(t,e,n,s){return this.x=t,this.y=e,this.z=n,this.w=s,this}setScalar(t){return this.x=t,this.y=t,this.z=t,this.w=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setZ(t){return this.z=t,this}setW(t){return this.w=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;case 2:this.z=e;break;case 3:this.w=e;break;default:throw new Error("THREE.Vector4: index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;case 2:return this.z;case 3:return this.w;default:throw new Error("THREE.Vector4: index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y,this.z,this.w)}copy(t){return this.x=t.x,this.y=t.y,this.z=t.z,this.w=t.w!==void 0?t.w:1,this}add(t){return this.x+=t.x,this.y+=t.y,this.z+=t.z,this.w+=t.w,this}addScalar(t){return this.x+=t,this.y+=t,this.z+=t,this.w+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this.z=t.z+e.z,this.w=t.w+e.w,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this.z+=t.z*e,this.w+=t.w*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this.z-=t.z,this.w-=t.w,this}subScalar(t){return this.x-=t,this.y-=t,this.z-=t,this.w-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this.z=t.z-e.z,this.w=t.w-e.w,this}multiply(t){return this.x*=t.x,this.y*=t.y,this.z*=t.z,this.w*=t.w,this}multiplyScalar(t){return this.x*=t,this.y*=t,this.z*=t,this.w*=t,this}applyMatrix4(t){let e=this.x,n=this.y,s=this.z,r=this.w,a=t.elements;return this.x=a[0]*e+a[4]*n+a[8]*s+a[12]*r,this.y=a[1]*e+a[5]*n+a[9]*s+a[13]*r,this.z=a[2]*e+a[6]*n+a[10]*s+a[14]*r,this.w=a[3]*e+a[7]*n+a[11]*s+a[15]*r,this}divide(t){return this.x/=t.x,this.y/=t.y,this.z/=t.z,this.w/=t.w,this}divideScalar(t){return this.multiplyScalar(1/t)}setAxisAngleFromQuaternion(t){this.w=2*Math.acos(t.w);let e=Math.sqrt(1-t.w*t.w);return e<1e-4?(this.x=1,this.y=0,this.z=0):(this.x=t.x/e,this.y=t.y/e,this.z=t.z/e),this}setAxisAngleFromRotationMatrix(t){let e,n,s,r,l=t.elements,c=l[0],h=l[4],u=l[8],d=l[1],m=l[5],g=l[9],x=l[2],f=l[6],p=l[10];if(Math.abs(h-d)<.01&&Math.abs(u-x)<.01&&Math.abs(g-f)<.01){if(Math.abs(h+d)<.1&&Math.abs(u+x)<.1&&Math.abs(g+f)<.1&&Math.abs(c+m+p-3)<.1)return this.set(1,0,0,0),this;e=Math.PI;let T=(c+1)/2,S=(m+1)/2,R=(p+1)/2,E=(h+d)/4,v=(u+x)/4,M=(g+f)/4;return T>S&&T>R?T<.01?(n=0,s=.707106781,r=.707106781):(n=Math.sqrt(T),s=E/n,r=v/n):S>R?S<.01?(n=.707106781,s=0,r=.707106781):(s=Math.sqrt(S),n=E/s,r=M/s):R<.01?(n=.707106781,s=.707106781,r=0):(r=Math.sqrt(R),n=v/r,s=M/r),this.set(n,s,r,e),this}let b=Math.sqrt((f-g)*(f-g)+(u-x)*(u-x)+(d-h)*(d-h));return Math.abs(b)<.001&&(b=1),this.x=(f-g)/b,this.y=(u-x)/b,this.z=(d-h)/b,this.w=Math.acos((c+m+p-1)/2),this}setFromMatrixPosition(t){let e=t.elements;return this.x=e[12],this.y=e[13],this.z=e[14],this.w=e[15],this}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this.z=Math.min(this.z,t.z),this.w=Math.min(this.w,t.w),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this.z=Math.max(this.z,t.z),this.w=Math.max(this.w,t.w),this}clamp(t,e){return this.x=te(this.x,t.x,e.x),this.y=te(this.y,t.y,e.y),this.z=te(this.z,t.z,e.z),this.w=te(this.w,t.w,e.w),this}clampScalar(t,e){return this.x=te(this.x,t,e),this.y=te(this.y,t,e),this.z=te(this.z,t,e),this.w=te(this.w,t,e),this}clampLength(t,e){let n=this.length();return this.divideScalar(n||1).multiplyScalar(te(n,t,e))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this.w=Math.floor(this.w),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this.w=Math.ceil(this.w),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this.w=Math.round(this.w),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this.w=Math.trunc(this.w),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this.w=-this.w,this}dot(t){return this.x*t.x+this.y*t.y+this.z*t.z+this.w*t.w}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)+Math.abs(this.w)}normalize(){return this.divideScalar(this.length()||1)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this.z+=(t.z-this.z)*e,this.w+=(t.w-this.w)*e,this}lerpVectors(t,e,n){return this.x=t.x+(e.x-t.x)*n,this.y=t.y+(e.y-t.y)*n,this.z=t.z+(e.z-t.z)*n,this.w=t.w+(e.w-t.w)*n,this}equals(t){return t.x===this.x&&t.y===this.y&&t.z===this.z&&t.w===this.w}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this.z=t[e+2],this.w=t[e+3],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t[e+2]=this.z,t[e+3]=this.w,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this.z=t.getZ(e),this.w=t.getW(e),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this.w=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z,yield this.w}},va=class extends Pn{constructor(t=1,e=1,n={}){super(),n=Object.assign({generateMipmaps:!1,internalFormat:null,minFilter:tn,depthBuffer:!0,stencilBuffer:!1,resolveColorBuffer:!0,resolveDepthBuffer:!0,resolveStencilBuffer:!0,storeMultisampledColorBuffer:!0,storeMultisampledDepthBuffer:!0,storeMultisampledStencilBuffer:!0,depthTexture:null,samples:0,count:1,depth:1,multiview:!1,useArrayDepthTexture:!1},n),this.isRenderTarget=!0,this.width=t,this.height=e,this.depth=n.depth,this.scissor=new Se(0,0,t,e),this.scissorTest=!1,this.viewport=new Se(0,0,t,e),this.textures=[];let s=n.count;for(let r=0;r<s;r++)this.textures[r]=new an({width:t,height:e,depth:n.depth}),this.textures[r].isRenderTargetTexture=!0,this.textures[r].renderTarget=this;this._setTextureOptions(n),this.depthBuffer=n.depthBuffer,this.stencilBuffer=n.stencilBuffer,this.resolveColorBuffer=n.resolveColorBuffer,this.resolveDepthBuffer=n.resolveDepthBuffer,this.resolveStencilBuffer=n.resolveStencilBuffer,this.storeMultisampledColorBuffer=n.storeMultisampledColorBuffer,this.storeMultisampledDepthBuffer=n.storeMultisampledDepthBuffer,this.storeMultisampledStencilBuffer=n.storeMultisampledStencilBuffer,this._depthTexture=null,this.depthTexture=n.depthTexture,this.samples=n.samples,this.multiview=n.multiview,this.useArrayDepthTexture=n.useArrayDepthTexture}_setTextureOptions(t={}){let e={minFilter:tn,generateMipmaps:!1,flipY:!1,internalFormat:null};t.mapping!==void 0&&(e.mapping=t.mapping),t.wrapS!==void 0&&(e.wrapS=t.wrapS),t.wrapT!==void 0&&(e.wrapT=t.wrapT),t.wrapR!==void 0&&(e.wrapR=t.wrapR),t.magFilter!==void 0&&(e.magFilter=t.magFilter),t.minFilter!==void 0&&(e.minFilter=t.minFilter),t.format!==void 0&&(e.format=t.format),t.type!==void 0&&(e.type=t.type),t.anisotropy!==void 0&&(e.anisotropy=t.anisotropy),t.colorSpace!==void 0&&(e.colorSpace=t.colorSpace),t.flipY!==void 0&&(e.flipY=t.flipY),t.generateMipmaps!==void 0&&(e.generateMipmaps=t.generateMipmaps),t.mipmapsAutoUpdate!==void 0&&(e.mipmapsAutoUpdate=t.mipmapsAutoUpdate),t.internalFormat!==void 0&&(e.internalFormat=t.internalFormat);for(let n=0;n<this.textures.length;n++)this.textures[n].setValues(e)}get texture(){return this.textures[0]}set texture(t){this.textures[0]=t}set depthTexture(t){this._depthTexture!==null&&this._depthTexture.renderTarget===this&&(this._depthTexture.renderTarget=null),t!==null&&t.renderTarget===null&&(t.renderTarget=this),this._depthTexture=t}get depthTexture(){return this._depthTexture}setSize(t,e,n=1){if(this.width!==t||this.height!==e||this.depth!==n){this.width=t,this.height=e,this.depth=n;for(let s=0,r=this.textures.length;s<r;s++)this.textures[s].image.width=t,this.textures[s].image.height=e,this.textures[s].image.depth=n,this.textures[s].isData3DTexture!==!0&&(this.textures[s].isArrayTexture=this.textures[s].image.depth>1);this.dispose()}this.viewport.set(0,0,t,e),this.scissor.set(0,0,t,e)}clone(){return new this.constructor().copy(this)}copy(t){this.width=t.width,this.height=t.height,this.depth=t.depth,this.scissor.copy(t.scissor),this.scissorTest=t.scissorTest,this.viewport.copy(t.viewport),this.textures.length=0;for(let e=0,n=t.textures.length;e<n;e++){this.textures[e]=t.textures[e].clone(),this.textures[e].isRenderTargetTexture=!0,this.textures[e].renderTarget=this;let s=Object.assign({},t.textures[e].image);this.textures[e].source=new ps(s)}if(this.depthBuffer=t.depthBuffer,this.stencilBuffer=t.stencilBuffer,this.resolveColorBuffer=t.resolveColorBuffer,this.resolveDepthBuffer=t.resolveDepthBuffer,this.resolveStencilBuffer=t.resolveStencilBuffer,this.storeMultisampledColorBuffer=t.storeMultisampledColorBuffer,this.storeMultisampledDepthBuffer=t.storeMultisampledDepthBuffer,this.storeMultisampledStencilBuffer=t.storeMultisampledStencilBuffer,t.depthTexture!==null)if(t.depthTexture.renderTarget===t){let e=t.depthTexture.clone();e.renderTarget=null,this.depthTexture=e}else this.depthTexture=t.depthTexture;else this.depthTexture=null;return this.samples=t.samples,this.multiview=t.multiview,this.useArrayDepthTexture=t.useArrayDepthTexture,this}dispose(){this.dispatchEvent({type:"dispose"})}},pn=class extends va{constructor(t=1,e=1,n={}){super(t,e,n),this.isWebGLRenderTarget=!0}},qs=class extends an{constructor(t=null,e=1,n=1,s=1){super(null),this.isDataArrayTexture=!0,this.image={data:t,width:e,height:n,depth:s},this.magFilter=Be,this.minFilter=Be,this.wrapR=On,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1,this.layerUpdates=new Set}copy(t){return super.copy(t),this.wrapR=t.wrapR,this}addLayerUpdate(t){this.layerUpdates.add(t)}clearLayerUpdates(){this.layerUpdates.clear()}};var xa=class extends an{constructor(t=null,e=1,n=1,s=1){super(null),this.isData3DTexture=!0,this.image={data:t,width:e,height:n,depth:s},this.magFilter=Be,this.minFilter=Be,this.wrapR=On,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}copy(t){return super.copy(t),this.wrapR=t.wrapR,this}};var xe=class i{static{this.prototype.isMatrix4=!0}constructor(t,e,n,s,r,a,o,l,c,h,u,d,m,g,x,f){this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],t!==void 0&&this.set(t,e,n,s,r,a,o,l,c,h,u,d,m,g,x,f)}set(t,e,n,s,r,a,o,l,c,h,u,d,m,g,x,f){let p=this.elements;return p[0]=t,p[4]=e,p[8]=n,p[12]=s,p[1]=r,p[5]=a,p[9]=o,p[13]=l,p[2]=c,p[6]=h,p[10]=u,p[14]=d,p[3]=m,p[7]=g,p[11]=x,p[15]=f,this}identity(){return this.set(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),this}clone(){return new i().fromArray(this.elements)}copy(t){let e=this.elements,n=t.elements;return e[0]=n[0],e[1]=n[1],e[2]=n[2],e[3]=n[3],e[4]=n[4],e[5]=n[5],e[6]=n[6],e[7]=n[7],e[8]=n[8],e[9]=n[9],e[10]=n[10],e[11]=n[11],e[12]=n[12],e[13]=n[13],e[14]=n[14],e[15]=n[15],this}copyPosition(t){let e=this.elements,n=t.elements;return e[12]=n[12],e[13]=n[13],e[14]=n[14],this}setFromMatrix3(t){let e=t.elements;return this.set(e[0],e[3],e[6],0,e[1],e[4],e[7],0,e[2],e[5],e[8],0,0,0,0,1),this}extractBasis(t,e,n){return this.determinantAffine()===0?(t.set(1,0,0),e.set(0,1,0),n.set(0,0,1),this):(t.setFromMatrixColumn(this,0),e.setFromMatrixColumn(this,1),n.setFromMatrixColumn(this,2),this)}makeBasis(t,e,n){return this.set(t.x,e.x,n.x,0,t.y,e.y,n.y,0,t.z,e.z,n.z,0,0,0,0,1),this}extractRotation(t){if(t.determinantAffine()===0)return this.identity();let e=this.elements,n=t.elements,s=1/Ki.setFromMatrixColumn(t,0).length(),r=1/Ki.setFromMatrixColumn(t,1).length(),a=1/Ki.setFromMatrixColumn(t,2).length();return e[0]=n[0]*s,e[1]=n[1]*s,e[2]=n[2]*s,e[3]=0,e[4]=n[4]*r,e[5]=n[5]*r,e[6]=n[6]*r,e[7]=0,e[8]=n[8]*a,e[9]=n[9]*a,e[10]=n[10]*a,e[11]=0,e[12]=0,e[13]=0,e[14]=0,e[15]=1,this}makeRotationFromEuler(t){let e=this.elements,n=t.x,s=t.y,r=t.z,a=Math.cos(n),o=Math.sin(n),l=Math.cos(s),c=Math.sin(s),h=Math.cos(r),u=Math.sin(r);if(t.order==="XYZ"){let d=a*h,m=a*u,g=o*h,x=o*u;e[0]=l*h,e[4]=-l*u,e[8]=c,e[1]=m+g*c,e[5]=d-x*c,e[9]=-o*l,e[2]=x-d*c,e[6]=g+m*c,e[10]=a*l}else if(t.order==="YXZ"){let d=l*h,m=l*u,g=c*h,x=c*u;e[0]=d+x*o,e[4]=g*o-m,e[8]=a*c,e[1]=a*u,e[5]=a*h,e[9]=-o,e[2]=m*o-g,e[6]=x+d*o,e[10]=a*l}else if(t.order==="ZXY"){let d=l*h,m=l*u,g=c*h,x=c*u;e[0]=d-x*o,e[4]=-a*u,e[8]=g+m*o,e[1]=m+g*o,e[5]=a*h,e[9]=x-d*o,e[2]=-a*c,e[6]=o,e[10]=a*l}else if(t.order==="ZYX"){let d=a*h,m=a*u,g=o*h,x=o*u;e[0]=l*h,e[4]=g*c-m,e[8]=d*c+x,e[1]=l*u,e[5]=x*c+d,e[9]=m*c-g,e[2]=-c,e[6]=o*l,e[10]=a*l}else if(t.order==="YZX"){let d=a*l,m=a*c,g=o*l,x=o*c;e[0]=l*h,e[4]=x-d*u,e[8]=g*u+m,e[1]=u,e[5]=a*h,e[9]=-o*h,e[2]=-c*h,e[6]=m*u+g,e[10]=d-x*u}else if(t.order==="XZY"){let d=a*l,m=a*c,g=o*l,x=o*c;e[0]=l*h,e[4]=-u,e[8]=c*h,e[1]=d*u+x,e[5]=a*h,e[9]=m*u-g,e[2]=g*u-m,e[6]=o*h,e[10]=x*u+d}return e[3]=0,e[7]=0,e[11]=0,e[12]=0,e[13]=0,e[14]=0,e[15]=1,this}makeRotationFromQuaternion(t){return this.compose(np,t,ip)}lookAt(t,e,n){let s=this.elements;return hn.subVectors(t,e),hn.lengthSq()===0&&(hn.z=1),hn.normalize(),di.crossVectors(n,hn),di.lengthSq()===0&&(Math.abs(n.z)===1?hn.x+=1e-4:hn.z+=1e-4,hn.normalize(),di.crossVectors(n,hn)),di.normalize(),Lr.crossVectors(hn,di),s[0]=di.x,s[4]=Lr.x,s[8]=hn.x,s[1]=di.y,s[5]=Lr.y,s[9]=hn.y,s[2]=di.z,s[6]=Lr.z,s[10]=hn.z,this}multiply(t){return this.multiplyMatrices(this,t)}premultiply(t){return this.multiplyMatrices(t,this)}multiplyMatrices(t,e){let n=t.elements,s=e.elements,r=this.elements,a=n[0],o=n[4],l=n[8],c=n[12],h=n[1],u=n[5],d=n[9],m=n[13],g=n[2],x=n[6],f=n[10],p=n[14],b=n[3],T=n[7],S=n[11],R=n[15],E=s[0],v=s[4],M=s[8],O=s[12],D=s[1],U=s[5],H=s[9],Z=s[13],I=s[2],q=s[6],J=s[10],W=s[14],st=s[3],Y=s[7],it=s[11],rt=s[15];return r[0]=a*E+o*D+l*I+c*st,r[4]=a*v+o*U+l*q+c*Y,r[8]=a*M+o*H+l*J+c*it,r[12]=a*O+o*Z+l*W+c*rt,r[1]=h*E+u*D+d*I+m*st,r[5]=h*v+u*U+d*q+m*Y,r[9]=h*M+u*H+d*J+m*it,r[13]=h*O+u*Z+d*W+m*rt,r[2]=g*E+x*D+f*I+p*st,r[6]=g*v+x*U+f*q+p*Y,r[10]=g*M+x*H+f*J+p*it,r[14]=g*O+x*Z+f*W+p*rt,r[3]=b*E+T*D+S*I+R*st,r[7]=b*v+T*U+S*q+R*Y,r[11]=b*M+T*H+S*J+R*it,r[15]=b*O+T*Z+S*W+R*rt,this}multiplyScalar(t){let e=this.elements;return e[0]*=t,e[4]*=t,e[8]*=t,e[12]*=t,e[1]*=t,e[5]*=t,e[9]*=t,e[13]*=t,e[2]*=t,e[6]*=t,e[10]*=t,e[14]*=t,e[3]*=t,e[7]*=t,e[11]*=t,e[15]*=t,this}determinant(){let t=this.elements,e=t[0],n=t[4],s=t[8],r=t[12],a=t[1],o=t[5],l=t[9],c=t[13],h=t[2],u=t[6],d=t[10],m=t[14],g=t[3],x=t[7],f=t[11],p=t[15],b=l*m-c*d,T=o*m-c*u,S=o*d-l*u,R=a*m-c*h,E=a*d-l*h,v=a*u-o*h;return e*(x*b-f*T+p*S)-n*(g*b-f*R+p*E)+s*(g*T-x*R+p*v)-r*(g*S-x*E+f*v)}determinantAffine(){let t=this.elements,e=t[0],n=t[4],s=t[8],r=t[1],a=t[5],o=t[9],l=t[2],c=t[6],h=t[10];return e*(a*h-o*c)-n*(r*h-o*l)+s*(r*c-a*l)}transpose(){let t=this.elements,e;return e=t[1],t[1]=t[4],t[4]=e,e=t[2],t[2]=t[8],t[8]=e,e=t[6],t[6]=t[9],t[9]=e,e=t[3],t[3]=t[12],t[12]=e,e=t[7],t[7]=t[13],t[13]=e,e=t[11],t[11]=t[14],t[14]=e,this}setPosition(t,e,n){let s=this.elements;return t.isVector3?(s[12]=t.x,s[13]=t.y,s[14]=t.z):(s[12]=t,s[13]=e,s[14]=n),this}invert(){let t=this.elements,e=t[0],n=t[1],s=t[2],r=t[3],a=t[4],o=t[5],l=t[6],c=t[7],h=t[8],u=t[9],d=t[10],m=t[11],g=t[12],x=t[13],f=t[14],p=t[15],b=e*o-n*a,T=e*l-s*a,S=e*c-r*a,R=n*l-s*o,E=n*c-r*o,v=s*c-r*l,M=h*x-u*g,O=h*f-d*g,D=h*p-m*g,U=u*f-d*x,H=u*p-m*x,Z=d*p-m*f,I=b*Z-T*H+S*U+R*D-E*O+v*M;if(I===0)return this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);let q=1/I;return t[0]=(o*Z-l*H+c*U)*q,t[1]=(s*H-n*Z-r*U)*q,t[2]=(x*v-f*E+p*R)*q,t[3]=(d*E-u*v-m*R)*q,t[4]=(l*D-a*Z-c*O)*q,t[5]=(e*Z-s*D+r*O)*q,t[6]=(f*S-g*v-p*T)*q,t[7]=(h*v-d*S+m*T)*q,t[8]=(a*H-o*D+c*M)*q,t[9]=(n*D-e*H-r*M)*q,t[10]=(g*E-x*S+p*b)*q,t[11]=(u*S-h*E-m*b)*q,t[12]=(o*O-a*U-l*M)*q,t[13]=(e*U-n*O+s*M)*q,t[14]=(x*T-g*R-f*b)*q,t[15]=(h*R-u*T+d*b)*q,this}scale(t){let e=this.elements,n=t.x,s=t.y,r=t.z;return e[0]*=n,e[4]*=s,e[8]*=r,e[1]*=n,e[5]*=s,e[9]*=r,e[2]*=n,e[6]*=s,e[10]*=r,e[3]*=n,e[7]*=s,e[11]*=r,this}getMaxScaleOnAxis(){let t=this.elements,e=t[0]*t[0]+t[1]*t[1]+t[2]*t[2],n=t[4]*t[4]+t[5]*t[5]+t[6]*t[6],s=t[8]*t[8]+t[9]*t[9]+t[10]*t[10];return Math.sqrt(Math.max(e,n,s))}makeTranslation(t,e,n){return t.isVector3?this.set(1,0,0,t.x,0,1,0,t.y,0,0,1,t.z,0,0,0,1):this.set(1,0,0,t,0,1,0,e,0,0,1,n,0,0,0,1),this}makeRotationX(t){let e=Math.cos(t),n=Math.sin(t);return this.set(1,0,0,0,0,e,-n,0,0,n,e,0,0,0,0,1),this}makeRotationY(t){let e=Math.cos(t),n=Math.sin(t);return this.set(e,0,n,0,0,1,0,0,-n,0,e,0,0,0,0,1),this}makeRotationZ(t){let e=Math.cos(t),n=Math.sin(t);return this.set(e,-n,0,0,n,e,0,0,0,0,1,0,0,0,0,1),this}makeRotationAxis(t,e){let n=Math.cos(e),s=Math.sin(e),r=1-n,a=t.x,o=t.y,l=t.z,c=r*a,h=r*o;return this.set(c*a+n,c*o-s*l,c*l+s*o,0,c*o+s*l,h*o+n,h*l-s*a,0,c*l-s*o,h*l+s*a,r*l*l+n,0,0,0,0,1),this}makeScale(t,e,n){return this.set(t,0,0,0,0,e,0,0,0,0,n,0,0,0,0,1),this}makeShear(t,e,n,s,r,a){return this.set(1,n,r,0,t,1,a,0,e,s,1,0,0,0,0,1),this}compose(t,e,n){let s=this.elements,r=e._x,a=e._y,o=e._z,l=e._w,c=r+r,h=a+a,u=o+o,d=r*c,m=r*h,g=r*u,x=a*h,f=a*u,p=o*u,b=l*c,T=l*h,S=l*u,R=n.x,E=n.y,v=n.z;return s[0]=(1-(x+p))*R,s[1]=(m+S)*R,s[2]=(g-T)*R,s[3]=0,s[4]=(m-S)*E,s[5]=(1-(d+p))*E,s[6]=(f+b)*E,s[7]=0,s[8]=(g+T)*v,s[9]=(f-b)*v,s[10]=(1-(d+x))*v,s[11]=0,s[12]=t.x,s[13]=t.y,s[14]=t.z,s[15]=1,this}decompose(t,e,n){let s=this.elements;t.x=s[12],t.y=s[13],t.z=s[14];let r=this.determinantAffine();if(r===0)return n.set(1,1,1),e.identity(),this;let a=Ki.set(s[0],s[1],s[2]).length(),o=Ki.set(s[4],s[5],s[6]).length(),l=Ki.set(s[8],s[9],s[10]).length();r<0&&(a=-a),An.copy(this);let c=1/a,h=1/o,u=1/l;return An.elements[0]*=c,An.elements[1]*=c,An.elements[2]*=c,An.elements[4]*=h,An.elements[5]*=h,An.elements[6]*=h,An.elements[8]*=u,An.elements[9]*=u,An.elements[10]*=u,e.setFromRotationMatrix(An),n.x=a,n.y=o,n.z=l,this}makePerspective(t,e,n,s,r,a,o=Mn,l=!1){let c=this.elements,h=2*r/(e-t),u=2*r/(n-s),d=(e+t)/(e-t),m=(n+s)/(n-s),g,x;if(l)g=r/(a-r),x=a*r/(a-r);else if(o===Mn)g=-(a+r)/(a-r),x=-2*a*r/(a-r);else if(o===us)g=-a/(a-r),x=-a*r/(a-r);else throw new Error("THREE.Matrix4.makePerspective(): Invalid coordinate system: "+o);return c[0]=h,c[4]=0,c[8]=d,c[12]=0,c[1]=0,c[5]=u,c[9]=m,c[13]=0,c[2]=0,c[6]=0,c[10]=g,c[14]=x,c[3]=0,c[7]=0,c[11]=-1,c[15]=0,this}makeOrthographic(t,e,n,s,r,a,o=Mn,l=!1){let c=this.elements,h=2/(e-t),u=2/(n-s),d=-(e+t)/(e-t),m=-(n+s)/(n-s),g,x;if(l)g=1/(a-r),x=a/(a-r);else if(o===Mn)g=-2/(a-r),x=-(a+r)/(a-r);else if(o===us)g=-1/(a-r),x=-r/(a-r);else throw new Error("THREE.Matrix4.makeOrthographic(): Invalid coordinate system: "+o);return c[0]=h,c[4]=0,c[8]=0,c[12]=d,c[1]=0,c[5]=u,c[9]=0,c[13]=m,c[2]=0,c[6]=0,c[10]=g,c[14]=x,c[3]=0,c[7]=0,c[11]=0,c[15]=1,this}equals(t){let e=this.elements,n=t.elements;for(let s=0;s<16;s++)if(e[s]!==n[s])return!1;return!0}fromArray(t,e=0){for(let n=0;n<16;n++)this.elements[n]=t[n+e];return this}toArray(t=[],e=0){let n=this.elements;return t[e]=n[0],t[e+1]=n[1],t[e+2]=n[2],t[e+3]=n[3],t[e+4]=n[4],t[e+5]=n[5],t[e+6]=n[6],t[e+7]=n[7],t[e+8]=n[8],t[e+9]=n[9],t[e+10]=n[10],t[e+11]=n[11],t[e+12]=n[12],t[e+13]=n[13],t[e+14]=n[14],t[e+15]=n[15],t}},Ki=new B,An=new xe,np=new B(0,0,0),ip=new B(1,1,1),di=new B,Lr=new B,hn=new B,fh=new xe,ph=new fn,ii=class i{constructor(t=0,e=0,n=0,s=i.DEFAULT_ORDER){this.isEuler=!0,this._x=t,this._y=e,this._z=n,this._order=s}get x(){return this._x}set x(t){this._x=t,this._onChangeCallback()}get y(){return this._y}set y(t){this._y=t,this._onChangeCallback()}get z(){return this._z}set z(t){this._z=t,this._onChangeCallback()}get order(){return this._order}set order(t){this._order=t,this._onChangeCallback()}set(t,e,n,s=this._order){return this._x=t,this._y=e,this._z=n,this._order=s,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._order)}copy(t){return this._x=t._x,this._y=t._y,this._z=t._z,this._order=t._order,this._onChangeCallback(),this}setFromRotationMatrix(t,e=this._order,n=!0){let s=t.elements,r=s[0],a=s[4],o=s[8],l=s[1],c=s[5],h=s[9],u=s[2],d=s[6],m=s[10];switch(e){case"XYZ":this._y=Math.asin(te(o,-1,1)),Math.abs(o)<.9999999?(this._x=Math.atan2(-h,m),this._z=Math.atan2(-a,r)):(this._x=Math.atan2(d,c),this._z=0);break;case"YXZ":this._x=Math.asin(-te(h,-1,1)),Math.abs(h)<.9999999?(this._y=Math.atan2(o,m),this._z=Math.atan2(l,c)):(this._y=Math.atan2(-u,r),this._z=0);break;case"ZXY":this._x=Math.asin(te(d,-1,1)),Math.abs(d)<.9999999?(this._y=Math.atan2(-u,m),this._z=Math.atan2(-a,c)):(this._y=0,this._z=Math.atan2(l,r));break;case"ZYX":this._y=Math.asin(-te(u,-1,1)),Math.abs(u)<.9999999?(this._x=Math.atan2(d,m),this._z=Math.atan2(l,r)):(this._x=0,this._z=Math.atan2(-a,c));break;case"YZX":this._z=Math.asin(te(l,-1,1)),Math.abs(l)<.9999999?(this._x=Math.atan2(-h,c),this._y=Math.atan2(-u,r)):(this._x=0,this._y=Math.atan2(o,m));break;case"XZY":this._z=Math.asin(-te(a,-1,1)),Math.abs(a)<.9999999?(this._x=Math.atan2(d,c),this._y=Math.atan2(o,r)):(this._x=Math.atan2(-h,m),this._y=0);break;default:Bt("Euler: .setFromRotationMatrix() encountered an unknown order: "+e)}return this._order=e,n===!0&&this._onChangeCallback(),this}setFromQuaternion(t,e,n){return fh.makeRotationFromQuaternion(t),this.setFromRotationMatrix(fh,e,n)}setFromVector3(t,e=this._order){return this.set(t.x,t.y,t.z,e)}reorder(t){return ph.setFromEuler(this),this.setFromQuaternion(ph,t)}equals(t){return t._x===this._x&&t._y===this._y&&t._z===this._z&&t._order===this._order}fromArray(t){return this._x=t[0],this._y=t[1],this._z=t[2],t[3]!==void 0&&(this._order=t[3]),this._onChangeCallback(),this}toArray(t=[],e=0){return t[e]=this._x,t[e+1]=this._y,t[e+2]=this._z,t[e+3]=this._order,t}_onChange(t){return this._onChangeCallback=t,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._order}};ii.DEFAULT_ORDER="XYZ";var Ys=class{constructor(){this.mask=1}set(t){this.mask=(1<<t|0)>>>0}enable(t){this.mask|=1<<t|0}enableAll(){this.mask=-1}toggle(t){this.mask^=1<<t|0}disable(t){this.mask&=~(1<<t|0)}disableAll(){this.mask=0}test(t){return(this.mask&t.mask)!==0}isEnabled(t){return(this.mask&(1<<t|0))!==0}},sp=0,mh=new B,$i=new fn,Jn=new xe,Dr=new B,Us=new B,rp=new B,ap=new fn,gh=new B(1,0,0),vh=new B(0,1,0),xh=new B(0,0,1),_h={type:"added"},op={type:"removed"},ji={type:"childadded",child:null},Ko={type:"childremoved",child:null},Ge=class i extends Pn{constructor(){super(),this.isObject3D=!0,Object.defineProperty(this,"id",{value:sp++}),this.uuid=ws(),this.name="",this.type="Object3D",this.parent=null,this.children=[],this.up=i.DEFAULT_UP.clone();let t=new B,e=new ii,n=new fn,s=new B(1,1,1);function r(){n.setFromEuler(e,!1)}function a(){e.setFromQuaternion(n,void 0,!1)}e._onChange(r),n._onChange(a),Object.defineProperties(this,{position:{configurable:!0,enumerable:!0,value:t},rotation:{configurable:!0,enumerable:!0,value:e},quaternion:{configurable:!0,enumerable:!0,value:n},scale:{configurable:!0,enumerable:!0,value:s},modelViewMatrix:{value:new xe},normalMatrix:{value:new Ht}}),this.matrix=new xe,this.matrixWorld=new xe,this.matrixAutoUpdate=i.DEFAULT_MATRIX_AUTO_UPDATE,this.matrixWorldAutoUpdate=i.DEFAULT_MATRIX_WORLD_AUTO_UPDATE,this.matrixWorldNeedsUpdate=!1,this.layers=new Ys,this.visible=!0,this.castShadow=!1,this.receiveShadow=!1,this.frustumCulled=!0,this.renderOrder=0,this.animations=[],this.customDepthMaterial=void 0,this.customDistanceMaterial=void 0,this.static=!1,this.userData={},this.pivot=null}onBeforeShadow(){}onAfterShadow(){}onBeforeRender(){}onAfterRender(){}applyMatrix4(t){this.matrixAutoUpdate&&this.updateMatrix(),this.matrix.premultiply(t),this.matrix.decompose(this.position,this.quaternion,this.scale),this.pivot!==null&&this.position.copy(this.pivot).applyMatrix4(this.matrix).sub(this.pivot)}applyQuaternion(t){return this.quaternion.premultiply(t),this}setRotationFromAxisAngle(t,e){this.quaternion.setFromAxisAngle(t,e)}setRotationFromEuler(t){this.quaternion.setFromEuler(t,!0)}setRotationFromMatrix(t){this.quaternion.setFromRotationMatrix(t)}setRotationFromQuaternion(t){this.quaternion.copy(t)}rotateOnAxis(t,e){return $i.setFromAxisAngle(t,e),this.quaternion.multiply($i),this}rotateOnWorldAxis(t,e){return $i.setFromAxisAngle(t,e),this.quaternion.premultiply($i),this}rotateX(t){return this.rotateOnAxis(gh,t)}rotateY(t){return this.rotateOnAxis(vh,t)}rotateZ(t){return this.rotateOnAxis(xh,t)}translateOnAxis(t,e){return mh.copy(t).applyQuaternion(this.quaternion),this.position.add(mh.multiplyScalar(e)),this}translateX(t){return this.translateOnAxis(gh,t)}translateY(t){return this.translateOnAxis(vh,t)}translateZ(t){return this.translateOnAxis(xh,t)}localToWorld(t){return this.updateWorldMatrix(!0,!1),t.applyMatrix4(this.matrixWorld)}worldToLocal(t){return this.updateWorldMatrix(!0,!1),t.applyMatrix4(Jn.copy(this.matrixWorld).invert())}lookAt(t,e,n){t.isVector3?Dr.copy(t):Dr.set(t,e,n);let s=this.parent;this.updateWorldMatrix(!0,!1),Us.setFromMatrixPosition(this.matrixWorld),this.isCamera||this.isLight?Jn.lookAt(Us,Dr,this.up):Jn.lookAt(Dr,Us,this.up),this.quaternion.setFromRotationMatrix(Jn),s&&(Jn.extractRotation(s.matrixWorld),$i.setFromRotationMatrix(Jn),this.quaternion.premultiply($i.invert()))}add(t){if(arguments.length>1){for(let e=0;e<arguments.length;e++)this.add(arguments[e]);return this}return t===this?(Vt("Object3D.add: object can't be added as a child of itself.",t),this):(t&&t.isObject3D?(t.removeFromParent(),t.parent=this,this.children.push(t),t.dispatchEvent(_h),ji.child=t,this.dispatchEvent(ji),ji.child=null):Vt("Object3D.add: object not an instance of THREE.Object3D.",t),this)}remove(t){if(arguments.length>1){for(let n=0;n<arguments.length;n++)this.remove(arguments[n]);return this}let e=this.children.indexOf(t);return e!==-1&&(t.parent=null,this.children.splice(e,1),t.dispatchEvent(op),Ko.child=t,this.dispatchEvent(Ko),Ko.child=null),this}removeFromParent(){let t=this.parent;return t!==null&&t.remove(this),this}clear(){return this.remove(...this.children)}attach(t){return this.updateWorldMatrix(!0,!1),Jn.copy(this.matrixWorld).invert(),t.parent!==null&&(t.parent.updateWorldMatrix(!0,!1),Jn.multiply(t.parent.matrixWorld)),t.applyMatrix4(Jn),t.removeFromParent(),t.parent=this,this.children.push(t),t.updateWorldMatrix(!1,!0),t.dispatchEvent(_h),ji.child=t,this.dispatchEvent(ji),ji.child=null,this}getObjectById(t){return this.getObjectByProperty("id",t)}getObjectByName(t){return this.getObjectByProperty("name",t)}getObjectByProperty(t,e){if(this[t]===e)return this;for(let n=0,s=this.children.length;n<s;n++){let a=this.children[n].getObjectByProperty(t,e);if(a!==void 0)return a}}getObjectsByProperty(t,e,n=[]){this[t]===e&&n.push(this);let s=this.children;for(let r=0,a=s.length;r<a;r++)s[r].getObjectsByProperty(t,e,n);return n}getWorldPosition(t){return this.updateWorldMatrix(!0,!1),t.setFromMatrixPosition(this.matrixWorld)}getWorldQuaternion(t){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(Us,t,rp),t}getWorldScale(t){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(Us,ap,t),t}getWorldDirection(t){this.updateWorldMatrix(!0,!1);let e=this.matrixWorld.elements;return t.set(e[8],e[9],e[10]).normalize()}raycast(){}intersectsFrustum(){return!0}traverse(t){t(this);let e=this.children;for(let n=0,s=e.length;n<s;n++)e[n].traverse(t)}traverseVisible(t){if(this.visible===!1)return;t(this);let e=this.children;for(let n=0,s=e.length;n<s;n++)e[n].traverseVisible(t)}traverseAncestors(t){let e=this.parent;e!==null&&(t(e),e.traverseAncestors(t))}updateMatrix(){this.matrix.compose(this.position,this.quaternion,this.scale);let t=this.pivot;if(t!==null){let e=t.x,n=t.y,s=t.z,r=this.matrix.elements;r[12]+=e-r[0]*e-r[4]*n-r[8]*s,r[13]+=n-r[1]*e-r[5]*n-r[9]*s,r[14]+=s-r[2]*e-r[6]*n-r[10]*s}this.matrixWorldNeedsUpdate=!0}updateMatrixWorld(t){this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||t)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,t=!0);let e=this.children;for(let n=0,s=e.length;n<s;n++)e[n].updateMatrixWorld(t)}updateWorldMatrix(t,e,n=!1){let s=this.parent;if(t===!0&&s!==null&&s.updateWorldMatrix(!0,!1),this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||n)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,n=!0),e===!0){let r=this.children;for(let a=0,o=r.length;a<o;a++)r[a].updateWorldMatrix(!1,!0,n)}}toJSON(t){let e=t===void 0||typeof t=="string",n={};e&&(t={geometries:{},materials:{},textures:{},images:{},shapes:{},skeletons:{},animations:{},nodes:{}},n.metadata={version:4.7,type:"Object",generator:"Object3D.toJSON"});let s={};s.uuid=this.uuid,s.type=this.type,s.name=this.name,s.castShadow=this.castShadow,s.receiveShadow=this.receiveShadow,s.visible=this.visible,s.frustumCulled=this.frustumCulled,s.renderOrder=this.renderOrder,s.static=this.static,s.matrixAutoUpdate=this.matrixAutoUpdate,Object.keys(this.userData).length>0&&(s.userData=this.userData),s.layers=this.layers.mask,s.matrix=this.matrix.toArray(),s.up=this.up.toArray(),this.pivot!==null&&(s.pivot=this.pivot.toArray()),this.morphTargetDictionary!==void 0&&(s.morphTargetDictionary=Object.assign({},this.morphTargetDictionary)),this.morphTargetInfluences!==void 0&&(s.morphTargetInfluences=this.morphTargetInfluences.slice()),this.isInstancedMesh&&(s.type="InstancedMesh",s.count=this.count,s.instanceMatrix=this.instanceMatrix.toJSON(),this.instanceColor!==null&&(s.instanceColor=this.instanceColor.toJSON())),this.isBatchedMesh&&(s.type="BatchedMesh",s.perObjectFrustumCulled=this.perObjectFrustumCulled,s.sortObjects=this.sortObjects,s.drawRanges=this._drawRanges,s.reservedRanges=this._reservedRanges,s.geometryInfo=this._geometryInfo.map(o=>({...o,boundingBox:o.boundingBox?o.boundingBox.toJSON():void 0,boundingSphere:o.boundingSphere?o.boundingSphere.toJSON():void 0})),s.instanceInfo=this._instanceInfo.map(o=>({...o})),s.availableInstanceIds=this._availableInstanceIds.slice(),s.availableGeometryIds=this._availableGeometryIds.slice(),s.nextIndexStart=this._nextIndexStart,s.nextVertexStart=this._nextVertexStart,s.geometryCount=this._geometryCount,s.maxInstanceCount=this._maxInstanceCount,s.maxVertexCount=this._maxVertexCount,s.maxIndexCount=this._maxIndexCount,s.geometryInitialized=this._geometryInitialized,s.matricesTexture=this._matricesTexture.toJSON(t),s.indirectTexture=this._indirectTexture.toJSON(t),this._colorsTexture!==null&&(s.colorsTexture=this._colorsTexture.toJSON(t)),this.boundingSphere!==null&&(s.boundingSphere=this.boundingSphere.toJSON()),this.boundingBox!==null&&(s.boundingBox=this.boundingBox.toJSON()));function r(o,l){return o[l.uuid]===void 0&&(o[l.uuid]=l.toJSON(t)),l.uuid}if(this.isScene)this.background&&(this.background.isColor?s.background=this.background.toJSON():this.background.isTexture&&(s.background=this.background.toJSON(t).uuid)),this.environment&&this.environment.isTexture&&this.environment.isRenderTargetTexture!==!0&&(s.environment=this.environment.toJSON(t).uuid);else if(this.isMesh||this.isLine||this.isPoints){s.geometry=r(t.geometries,this.geometry);let o=this.geometry.parameters;if(o!==void 0&&o.shapes!==void 0){let l=o.shapes;if(Array.isArray(l))for(let c=0,h=l.length;c<h;c++){let u=l[c];r(t.shapes,u)}else r(t.shapes,l)}}if(this.isSkinnedMesh&&(s.bindMode=this.bindMode,s.bindMatrix=this.bindMatrix.toArray(),this.skeleton!==void 0&&(r(t.skeletons,this.skeleton),s.skeleton=this.skeleton.uuid)),this.material!==void 0)if(Array.isArray(this.material)){let o=[];for(let l=0,c=this.material.length;l<c;l++)o.push(r(t.materials,this.material[l]));s.material=o}else s.material=r(t.materials,this.material);if(this.children.length>0){s.children=[];for(let o=0;o<this.children.length;o++)s.children.push(this.children[o].toJSON(t).object)}if(this.animations.length>0){s.animations=[];for(let o=0;o<this.animations.length;o++){let l=this.animations[o];s.animations.push(r(t.animations,l))}}if(e){let o=a(t.geometries),l=a(t.materials),c=a(t.textures),h=a(t.images),u=a(t.shapes),d=a(t.skeletons),m=a(t.animations),g=a(t.nodes);o.length>0&&(n.geometries=o),l.length>0&&(n.materials=l),c.length>0&&(n.textures=c),h.length>0&&(n.images=h),u.length>0&&(n.shapes=u),d.length>0&&(n.skeletons=d),m.length>0&&(n.animations=m),g.length>0&&(n.nodes=g)}return n.object=s,n;function a(o){let l=[];for(let c in o){let h=o[c];delete h.metadata,l.push(h)}return l}}clone(t){return new this.constructor().copy(this,t)}copy(t,e=!0){if(this.name=t.name,this.up.copy(t.up),this.position.copy(t.position),this.rotation.order=t.rotation.order,this.quaternion.copy(t.quaternion),this.scale.copy(t.scale),this.pivot=t.pivot!==null?t.pivot.clone():null,this.matrix.copy(t.matrix),this.matrixWorld.copy(t.matrixWorld),this.matrixAutoUpdate=t.matrixAutoUpdate,this.matrixWorldAutoUpdate=t.matrixWorldAutoUpdate,this.matrixWorldNeedsUpdate=t.matrixWorldNeedsUpdate,this.layers.mask=t.layers.mask,this.visible=t.visible,this.castShadow=t.castShadow,this.receiveShadow=t.receiveShadow,this.frustumCulled=t.frustumCulled,this.renderOrder=t.renderOrder,this.static=t.static,this.animations=t.animations.slice(),this.userData=JSON.parse(JSON.stringify(t.userData)),e===!0)for(let n=0;n<t.children.length;n++){let s=t.children[n];this.add(s.clone())}return this}dispose(){this.dispatchEvent({type:"dispose"})}};Ge.DEFAULT_UP=new B(0,1,0);Ge.DEFAULT_MATRIX_AUTO_UPDATE=!0;Ge.DEFAULT_MATRIX_WORLD_AUTO_UPDATE=!0;var Bn=class extends Ge{constructor(){super(),this.isGroup=!0,this.type="Group"}},lp={type:"move"},ms=class{constructor(){this._targetRay=null,this._grip=null,this._hand=null}getHandSpace(){return this._hand===null&&(this._hand=new Bn,this._hand.matrixAutoUpdate=!1,this._hand.visible=!1,this._hand.joints={},this._hand.inputState={pinching:!1}),this._hand}getTargetRaySpace(){return this._targetRay===null&&(this._targetRay=new Bn,this._targetRay.matrixAutoUpdate=!1,this._targetRay.visible=!1,this._targetRay.hasLinearVelocity=!1,this._targetRay.linearVelocity=new B,this._targetRay.hasAngularVelocity=!1,this._targetRay.angularVelocity=new B),this._targetRay}getGripSpace(){return this._grip===null&&(this._grip=new Bn,this._grip.matrixAutoUpdate=!1,this._grip.visible=!1,this._grip.hasLinearVelocity=!1,this._grip.linearVelocity=new B,this._grip.hasAngularVelocity=!1,this._grip.angularVelocity=new B,this._grip.eventsEnabled=!1),this._grip}dispatchEvent(t){return this._targetRay!==null&&this._targetRay.dispatchEvent(t),this._grip!==null&&this._grip.dispatchEvent(t),this._hand!==null&&this._hand.dispatchEvent(t),this}connect(t){if(t&&t.hand){let e=this._hand;if(e)for(let n of t.hand.values())this._getHandJoint(e,n)}return this.dispatchEvent({type:"connected",data:t}),this}disconnect(t){return this.dispatchEvent({type:"disconnected",data:t}),this._targetRay!==null&&(this._targetRay.visible=!1),this._grip!==null&&(this._grip.visible=!1),this._hand!==null&&(this._hand.visible=!1),this}update(t,e,n){let s=null,r=null,a=null,o=this._targetRay,l=this._grip,c=this._hand;if(t&&e.session.visibilityState!=="visible-blurred"){if(c&&t.hand){a=!0;for(let x of t.hand.values()){let f=e.getJointPose(x,n),p=this._getHandJoint(c,x);f!==null&&(p.matrix.fromArray(f.transform.matrix),p.matrix.decompose(p.position,p.quaternion,p.scale),p.matrixWorldNeedsUpdate=!0,p.jointRadius=f.radius),p.visible=f!==null}let h=c.joints["index-finger-tip"],u=c.joints["thumb-tip"],d=h.position.distanceTo(u.position),m=.02,g=.005;c.inputState.pinching&&d>m+g?(c.inputState.pinching=!1,this.dispatchEvent({type:"pinchend",handedness:t.handedness,target:this})):!c.inputState.pinching&&d<=m-g&&(c.inputState.pinching=!0,this.dispatchEvent({type:"pinchstart",handedness:t.handedness,target:this}))}else l!==null&&t.gripSpace&&(r=e.getPose(t.gripSpace,n),r!==null&&(l.matrix.fromArray(r.transform.matrix),l.matrix.decompose(l.position,l.quaternion,l.scale),l.matrixWorldNeedsUpdate=!0,r.linearVelocity?(l.hasLinearVelocity=!0,l.linearVelocity.copy(r.linearVelocity)):l.hasLinearVelocity=!1,r.angularVelocity?(l.hasAngularVelocity=!0,l.angularVelocity.copy(r.angularVelocity)):l.hasAngularVelocity=!1,l.eventsEnabled&&l.dispatchEvent({type:"gripUpdated",data:t,target:this})));o!==null&&(s=e.getPose(t.targetRaySpace,n),s===null&&r!==null&&(s=r),s!==null&&(o.matrix.fromArray(s.transform.matrix),o.matrix.decompose(o.position,o.quaternion,o.scale),o.matrixWorldNeedsUpdate=!0,s.linearVelocity?(o.hasLinearVelocity=!0,o.linearVelocity.copy(s.linearVelocity)):o.hasLinearVelocity=!1,s.angularVelocity?(o.hasAngularVelocity=!0,o.angularVelocity.copy(s.angularVelocity)):o.hasAngularVelocity=!1,this.dispatchEvent(lp)))}return o!==null&&(o.visible=s!==null),l!==null&&(l.visible=r!==null),c!==null&&(c.visible=a!==null),this}_getHandJoint(t,e){if(t.joints[e.jointName]===void 0){let n=new Bn;n.matrixAutoUpdate=!1,n.visible=!1,t.joints[e.jointName]=n,t.add(n)}return t.joints[e.jointName]}},bu={aliceblue:15792383,antiquewhite:16444375,aqua:65535,aquamarine:8388564,azure:15794175,beige:16119260,bisque:16770244,black:0,blanchedalmond:16772045,blue:255,blueviolet:9055202,brown:10824234,burlywood:14596231,cadetblue:6266528,chartreuse:8388352,chocolate:13789470,coral:16744272,cornflowerblue:6591981,cornsilk:16775388,crimson:14423100,cyan:65535,darkblue:139,darkcyan:35723,darkgoldenrod:12092939,darkgray:11119017,darkgreen:25600,darkgrey:11119017,darkkhaki:12433259,darkmagenta:9109643,darkolivegreen:5597999,darkorange:16747520,darkorchid:10040012,darkred:9109504,darksalmon:15308410,darkseagreen:9419919,darkslateblue:4734347,darkslategray:3100495,darkslategrey:3100495,darkturquoise:52945,darkviolet:9699539,deeppink:16716947,deepskyblue:49151,dimgray:6908265,dimgrey:6908265,dodgerblue:2003199,firebrick:11674146,floralwhite:16775920,forestgreen:2263842,fuchsia:16711935,gainsboro:14474460,ghostwhite:16316671,gold:16766720,goldenrod:14329120,gray:8421504,green:32768,greenyellow:11403055,grey:8421504,honeydew:15794160,hotpink:16738740,indianred:13458524,indigo:4915330,ivory:16777200,khaki:15787660,lavender:15132410,lavenderblush:16773365,lawngreen:8190976,lemonchiffon:16775885,lightblue:11393254,lightcoral:15761536,lightcyan:14745599,lightgoldenrodyellow:16448210,lightgray:13882323,lightgreen:9498256,lightgrey:13882323,lightpink:16758465,lightsalmon:16752762,lightseagreen:2142890,lightskyblue:8900346,lightslategray:7833753,lightslategrey:7833753,lightsteelblue:11584734,lightyellow:16777184,lime:65280,limegreen:3329330,linen:16445670,magenta:16711935,maroon:8388608,mediumaquamarine:6737322,mediumblue:205,mediumorchid:12211667,mediumpurple:9662683,mediumseagreen:3978097,mediumslateblue:8087790,mediumspringgreen:64154,mediumturquoise:4772300,mediumvioletred:13047173,midnightblue:1644912,mintcream:16121850,mistyrose:16770273,moccasin:16770229,navajowhite:16768685,navy:128,oldlace:16643558,olive:8421376,olivedrab:7048739,orange:16753920,orangered:16729344,orchid:14315734,palegoldenrod:15657130,palegreen:10025880,paleturquoise:11529966,palevioletred:14381203,papayawhip:16773077,peachpuff:16767673,peru:13468991,pink:16761035,plum:14524637,powderblue:11591910,purple:8388736,rebeccapurple:6697881,red:16711680,rosybrown:12357519,royalblue:4286945,saddlebrown:9127187,salmon:16416882,sandybrown:16032864,seagreen:3050327,seashell:16774638,sienna:10506797,silver:12632256,skyblue:8900331,slateblue:6970061,slategray:7372944,slategrey:7372944,snow:16775930,springgreen:65407,steelblue:4620980,tan:13808780,teal:32896,thistle:14204888,tomato:16737095,turquoise:4251856,violet:15631086,wheat:16113331,white:16777215,whitesmoke:16119285,yellow:16776960,yellowgreen:10145074},fi={h:0,s:0,l:0},Ur={h:0,s:0,l:0};function $o(i,t,e){return e<0&&(e+=1),e>1&&(e-=1),e<1/6?i+(t-i)*6*e:e<1/2?t:e<2/3?i+(t-i)*6*(2/3-e):i}var Xt=class{constructor(t,e,n){return this.isColor=!0,this.r=1,this.g=1,this.b=1,this.set(t,e,n)}set(t,e,n){if(e===void 0&&n===void 0){let s=t;s&&s.isColor?this.copy(s):typeof s=="number"?this.setHex(s):typeof s=="string"&&this.setStyle(s)}else this.setRGB(t,e,n);return this}setScalar(t){return this.r=t,this.g=t,this.b=t,this}setHex(t,e=$e){return t=Math.floor(t),this.r=(t>>16&255)/255,this.g=(t>>8&255)/255,this.b=(t&255)/255,ie.colorSpaceToWorking(this,e),this}setRGB(t,e,n,s=ie.workingColorSpace){return this.r=t,this.g=e,this.b=n,ie.colorSpaceToWorking(this,s),this}setHSL(t,e,n,s=ie.workingColorSpace){if(t=Zl(t,1),e=te(e,0,1),n=te(n,0,1),e===0)this.r=this.g=this.b=n;else{let r=n<=.5?n*(1+e):n+e-n*e,a=2*n-r;this.r=$o(a,r,t+1/3),this.g=$o(a,r,t),this.b=$o(a,r,t-1/3)}return ie.colorSpaceToWorking(this,s),this}setStyle(t,e=$e){function n(r){r!==void 0&&parseFloat(r)<1&&Bt("Color: Alpha component of "+t+" will be ignored.")}let s;if(s=/^(\w+)\(([^\)]*)\)/.exec(t)){let r,a=s[1],o=s[2];switch(a){case"rgb":case"rgba":if(r=/^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o))return n(r[4]),this.setRGB(Math.min(255,parseInt(r[1],10))/255,Math.min(255,parseInt(r[2],10))/255,Math.min(255,parseInt(r[3],10))/255,e);if(r=/^\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o))return n(r[4]),this.setRGB(Math.min(100,parseFloat(r[1]))/100,Math.min(100,parseFloat(r[2]))/100,Math.min(100,parseFloat(r[3]))/100,e);break;case"hsl":case"hsla":if(r=/^\s*([+-]?(?:\d+(?:\.\d+)?|\.\d+))\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o))return n(r[4]),this.setHSL(parseFloat(r[1])/360,parseFloat(r[2])/100,parseFloat(r[3])/100,e);break;default:Bt("Color: Unknown color model "+t)}}else if(s=/^\#([A-Fa-f\d]+)$/.exec(t)){let r=s[1],a=r.length;if(a===3)return this.setRGB(parseInt(r.charAt(0),16)/15,parseInt(r.charAt(1),16)/15,parseInt(r.charAt(2),16)/15,e);if(a===6)return this.setHex(parseInt(r,16),e);Bt("Color: Invalid hex color "+t)}else if(t&&t.length>0)return this.setColorName(t,e);return this}setColorName(t,e=$e){let n=bu[t.toLowerCase()];return n!==void 0?this.setHex(n,e):Bt("Color: Unknown color "+t),this}clone(){return new this.constructor(this.r,this.g,this.b)}copy(t){return this.r=t.r,this.g=t.g,this.b=t.b,this}copySRGBToLinear(t){return this.r=ei(t.r),this.g=ei(t.g),this.b=ei(t.b),this}copyLinearToSRGB(t){return this.r=cs(t.r),this.g=cs(t.g),this.b=cs(t.b),this}convertSRGBToLinear(){return this.copySRGBToLinear(this),this}convertLinearToSRGB(){return this.copyLinearToSRGB(this),this}getHex(t=$e){return ie.workingToColorSpace(qe.copy(this),t),Math.round(te(qe.r*255,0,255))*65536+Math.round(te(qe.g*255,0,255))*256+Math.round(te(qe.b*255,0,255))}getHexString(t=$e){return("000000"+this.getHex(t).toString(16)).slice(-6)}getHSL(t,e=ie.workingColorSpace){ie.workingToColorSpace(qe.copy(this),e);let n=qe.r,s=qe.g,r=qe.b,a=Math.max(n,s,r),o=Math.min(n,s,r),l,c,h=(o+a)/2;if(o===a)l=0,c=0;else{let u=a-o;switch(c=h<=.5?u/(a+o):u/(2-a-o),a){case n:l=(s-r)/u+(s<r?6:0);break;case s:l=(r-n)/u+2;break;case r:l=(n-s)/u+4;break}l/=6}return t.h=l,t.s=c,t.l=h,t}getRGB(t,e=ie.workingColorSpace){return ie.workingToColorSpace(qe.copy(this),e),t.r=qe.r,t.g=qe.g,t.b=qe.b,t}getStyle(t=$e){ie.workingToColorSpace(qe.copy(this),t);let e=qe.r,n=qe.g,s=qe.b;return t!==$e?`color(${t} ${e.toFixed(3)} ${n.toFixed(3)} ${s.toFixed(3)})`:`rgb(${Math.round(e*255)},${Math.round(n*255)},${Math.round(s*255)})`}offsetHSL(t,e,n){return this.getHSL(fi),this.setHSL(fi.h+t,fi.s+e,fi.l+n)}add(t){return this.r+=t.r,this.g+=t.g,this.b+=t.b,this}addColors(t,e){return this.r=t.r+e.r,this.g=t.g+e.g,this.b=t.b+e.b,this}addScalar(t){return this.r+=t,this.g+=t,this.b+=t,this}sub(t){return this.r=Math.max(0,this.r-t.r),this.g=Math.max(0,this.g-t.g),this.b=Math.max(0,this.b-t.b),this}multiply(t){return this.r*=t.r,this.g*=t.g,this.b*=t.b,this}multiplyScalar(t){return this.r*=t,this.g*=t,this.b*=t,this}lerp(t,e){return this.r+=(t.r-this.r)*e,this.g+=(t.g-this.g)*e,this.b+=(t.b-this.b)*e,this}lerpColors(t,e,n){return this.r=t.r+(e.r-t.r)*n,this.g=t.g+(e.g-t.g)*n,this.b=t.b+(e.b-t.b)*n,this}lerpHSL(t,e){this.getHSL(fi),t.getHSL(Ur);let n=Vs(fi.h,Ur.h,e),s=Vs(fi.s,Ur.s,e),r=Vs(fi.l,Ur.l,e);return this.setHSL(n,s,r),this}setFromVector3(t){return this.r=t.x,this.g=t.y,this.b=t.z,this}applyMatrix3(t){let e=this.r,n=this.g,s=this.b,r=t.elements;return this.r=r[0]*e+r[3]*n+r[6]*s,this.g=r[1]*e+r[4]*n+r[7]*s,this.b=r[2]*e+r[5]*n+r[8]*s,this}equals(t){return t.r===this.r&&t.g===this.g&&t.b===this.b}fromArray(t,e=0){return this.r=t[e],this.g=t[e+1],this.b=t[e+2],this}toArray(t=[],e=0){return t[e]=this.r,t[e+1]=this.g,t[e+2]=this.b,t}fromBufferAttribute(t,e){return this.r=t.getX(e),this.g=t.getY(e),this.b=t.getZ(e),this}toJSON(){return this.getHex()}*[Symbol.iterator](){yield this.r,yield this.g,yield this.b}},qe=new Xt;Xt.NAMES=bu;var Zs=class extends Ge{constructor(){super(),this.isScene=!0,this.type="Scene",this.background=null,this.environment=null,this.fog=null,this.backgroundBlurriness=0,this.backgroundIntensity=1,this.backgroundRotation=new ii,this.environmentIntensity=1,this.environmentRotation=new ii,this.overrideMaterial=null,typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}copy(t,e){return super.copy(t,e),this.background=t.background!==null?t.background.clone():null,this.environment=t.environment!==null?t.environment.clone():null,this.fog=t.fog!==null?t.fog.clone():null,this.backgroundBlurriness=t.backgroundBlurriness,this.backgroundIntensity=t.backgroundIntensity,this.backgroundRotation.copy(t.backgroundRotation),this.environmentIntensity=t.environmentIntensity,this.environmentRotation.copy(t.environmentRotation),this.overrideMaterial=t.overrideMaterial!==null?t.overrideMaterial.clone():null,this.matrixAutoUpdate=t.matrixAutoUpdate,this}toJSON(t){let e=super.toJSON(t);return this.fog!==null&&(e.object.fog=this.fog.toJSON()),e.object.backgroundBlurriness=this.backgroundBlurriness,e.object.backgroundIntensity=this.backgroundIntensity,e.object.backgroundRotation=this.backgroundRotation.toArray(),e.object.environmentIntensity=this.environmentIntensity,e.object.environmentRotation=this.environmentRotation.toArray(),e}},Cn=new B,Kn=new B,jo=new B,$n=new B,Qi=new B,ts=new B,yh=new B,Qo=new B,tl=new B,el=new B,nl=new Se,il=new Se,sl=new Se,ti=class i{constructor(t=new B,e=new B,n=new B){this.a=t,this.b=e,this.c=n}static getNormal(t,e,n,s){s.subVectors(n,e),Cn.subVectors(t,e),s.cross(Cn);let r=s.lengthSq();return r>0?s.multiplyScalar(1/Math.sqrt(r)):s.set(0,0,0)}static getBarycoord(t,e,n,s,r){Cn.subVectors(s,e),Kn.subVectors(n,e),jo.subVectors(t,e);let a=Cn.dot(Cn),o=Cn.dot(Kn),l=Cn.dot(jo),c=Kn.dot(Kn),h=Kn.dot(jo),u=a*c-o*o;if(u===0)return r.set(0,0,0),null;let d=1/u,m=(c*l-o*h)*d,g=(a*h-o*l)*d;return r.set(1-m-g,g,m)}static containsPoint(t,e,n,s){return this.getBarycoord(t,e,n,s,$n)===null?!1:$n.x>=0&&$n.y>=0&&$n.x+$n.y<=1}static getInterpolation(t,e,n,s,r,a,o,l){return this.getBarycoord(t,e,n,s,$n)===null?(l.x=0,l.y=0,"z"in l&&(l.z=0),"w"in l&&(l.w=0),null):(l.setScalar(0),l.addScaledVector(r,$n.x),l.addScaledVector(a,$n.y),l.addScaledVector(o,$n.z),l)}static getInterpolatedAttribute(t,e,n,s,r,a){return nl.setScalar(0),il.setScalar(0),sl.setScalar(0),nl.fromBufferAttribute(t,e),il.fromBufferAttribute(t,n),sl.fromBufferAttribute(t,s),a.setScalar(0),a.addScaledVector(nl,r.x),a.addScaledVector(il,r.y),a.addScaledVector(sl,r.z),a}static isFrontFacing(t,e,n,s){return Cn.subVectors(n,e),Kn.subVectors(t,e),Cn.cross(Kn).dot(s)<0}set(t,e,n){return this.a.copy(t),this.b.copy(e),this.c.copy(n),this}setFromPointsAndIndices(t,e,n,s){return this.a.copy(t[e]),this.b.copy(t[n]),this.c.copy(t[s]),this}setFromAttributeAndIndices(t,e,n,s){return this.a.fromBufferAttribute(t,e),this.b.fromBufferAttribute(t,n),this.c.fromBufferAttribute(t,s),this}clone(){return new this.constructor().copy(this)}copy(t){return this.a.copy(t.a),this.b.copy(t.b),this.c.copy(t.c),this}getArea(){return Cn.subVectors(this.c,this.b),Kn.subVectors(this.a,this.b),Cn.cross(Kn).length()*.5}getMidpoint(t){return t.addVectors(this.a,this.b).add(this.c).multiplyScalar(1/3)}getNormal(t){return i.getNormal(this.a,this.b,this.c,t)}getPlane(t){return t.setFromCoplanarPoints(this.a,this.b,this.c)}getBarycoord(t,e){return i.getBarycoord(t,this.a,this.b,this.c,e)}getInterpolation(t,e,n,s,r){return i.getInterpolation(t,this.a,this.b,this.c,e,n,s,r)}containsPoint(t){return i.containsPoint(t,this.a,this.b,this.c)}isFrontFacing(t){return i.isFrontFacing(this.a,this.b,this.c,t)}intersectsBox(t){return t.intersectsTriangle(this)}closestPointToPoint(t,e){let n=this.a,s=this.b,r=this.c,a,o;Qi.subVectors(s,n),ts.subVectors(r,n),Qo.subVectors(t,n);let l=Qi.dot(Qo),c=ts.dot(Qo);if(l<=0&&c<=0)return e.copy(n);tl.subVectors(t,s);let h=Qi.dot(tl),u=ts.dot(tl);if(h>=0&&u<=h)return e.copy(s);let d=l*u-h*c;if(d<=0&&l>=0&&h<=0&&l-h>0)return a=l/(l-h),e.copy(n).addScaledVector(Qi,a);el.subVectors(t,r);let m=Qi.dot(el),g=ts.dot(el);if(g>=0&&m<=g)return e.copy(r);let x=m*c-l*g;if(x<=0&&c>=0&&g<=0)return o=c/(c-g),e.copy(n).addScaledVector(ts,o);let f=h*g-m*u;if(f<=0&&u-h>=0&&m-g>=0)return yh.subVectors(r,s),o=(u-h)/(u-h+(m-g)),e.copy(s).addScaledVector(yh,o);let p=1/(f+x+d);return a=x*p,o=d*p,e.copy(n).addScaledVector(Qi,a).addScaledVector(ts,o)}equals(t){return t.a.equals(this.a)&&t.b.equals(this.b)&&t.c.equals(this.c)}},vi=class{constructor(t=new B(1/0,1/0,1/0),e=new B(-1/0,-1/0,-1/0)){this.isBox3=!0,this.min=t,this.max=e}set(t,e){return this.min.copy(t),this.max.copy(e),this}setFromArray(t){this.makeEmpty();for(let e=0,n=t.length;e<n;e+=3)this.expandByPoint(Rn.fromArray(t,e));return this}setFromBufferAttribute(t){this.makeEmpty();for(let e=0,n=t.count;e<n;e++)this.expandByPoint(Rn.fromBufferAttribute(t,e));return this}setFromPoints(t){this.makeEmpty();for(let e=0,n=t.length;e<n;e++)this.expandByPoint(t[e]);return this}setFromCenterAndSize(t,e){let n=Rn.copy(e).multiplyScalar(.5);return this.min.copy(t).sub(n),this.max.copy(t).add(n),this}setFromObject(t,e=!1){return this.makeEmpty(),this.expandByObject(t,e)}clone(){return new this.constructor().copy(this)}copy(t){return this.min.copy(t.min),this.max.copy(t.max),this}makeEmpty(){return this.min.x=this.min.y=this.min.z=1/0,this.max.x=this.max.y=this.max.z=-1/0,this}isEmpty(){return this.max.x<this.min.x||this.max.y<this.min.y||this.max.z<this.min.z}getCenter(t){return this.isEmpty()?t.set(0,0,0):t.addVectors(this.min,this.max).multiplyScalar(.5)}getSize(t){return this.isEmpty()?t.set(0,0,0):t.subVectors(this.max,this.min)}expandByPoint(t){return this.min.min(t),this.max.max(t),this}expandByVector(t){return this.min.sub(t),this.max.add(t),this}expandByScalar(t){return this.min.addScalar(-t),this.max.addScalar(t),this}expandByObject(t,e=!1){t.updateWorldMatrix(!1,!1);let n=t.geometry;if(n!==void 0){let r=n.getAttribute("position");if(e===!0&&r!==void 0&&t.isInstancedMesh!==!0&&t.isBatchedMesh!==!0)for(let a=0,o=r.count;a<o;a++)t.isMesh===!0?t.getVertexPosition(a,Rn):Rn.fromBufferAttribute(r,a),Rn.applyMatrix4(t.matrixWorld),this.expandByPoint(Rn);else t.boundingBox!==void 0?(t.boundingBox===null&&t.computeBoundingBox(),Fr.copy(t.boundingBox)):(n.boundingBox===null&&n.computeBoundingBox(),Fr.copy(n.boundingBox)),Fr.applyMatrix4(t.matrixWorld),this.union(Fr)}let s=t.children;for(let r=0,a=s.length;r<a;r++)this.expandByObject(s[r],e);return this}containsPoint(t){return t.x>=this.min.x&&t.x<=this.max.x&&t.y>=this.min.y&&t.y<=this.max.y&&t.z>=this.min.z&&t.z<=this.max.z}containsBox(t){return this.min.x<=t.min.x&&t.max.x<=this.max.x&&this.min.y<=t.min.y&&t.max.y<=this.max.y&&this.min.z<=t.min.z&&t.max.z<=this.max.z}getParameter(t,e){return e.set((t.x-this.min.x)/(this.max.x-this.min.x),(t.y-this.min.y)/(this.max.y-this.min.y),(t.z-this.min.z)/(this.max.z-this.min.z))}intersectsBox(t){return t.max.x>=this.min.x&&t.min.x<=this.max.x&&t.max.y>=this.min.y&&t.min.y<=this.max.y&&t.max.z>=this.min.z&&t.min.z<=this.max.z}intersectsSphere(t){return this.clampPoint(t.center,Rn),Rn.distanceToSquared(t.center)<=t.radius*t.radius}intersectsPlane(t){let e,n;return t.normal.x>0?(e=t.normal.x*this.min.x,n=t.normal.x*this.max.x):(e=t.normal.x*this.max.x,n=t.normal.x*this.min.x),t.normal.y>0?(e+=t.normal.y*this.min.y,n+=t.normal.y*this.max.y):(e+=t.normal.y*this.max.y,n+=t.normal.y*this.min.y),t.normal.z>0?(e+=t.normal.z*this.min.z,n+=t.normal.z*this.max.z):(e+=t.normal.z*this.max.z,n+=t.normal.z*this.min.z),e<=-t.constant&&n>=-t.constant}intersectsTriangle(t){if(this.isEmpty())return!1;this.getCenter(Fs),Or.subVectors(this.max,Fs),es.subVectors(t.a,Fs),ns.subVectors(t.b,Fs),is.subVectors(t.c,Fs),pi.subVectors(ns,es),mi.subVectors(is,ns),Ri.subVectors(es,is);let e=[0,-pi.z,pi.y,0,-mi.z,mi.y,0,-Ri.z,Ri.y,pi.z,0,-pi.x,mi.z,0,-mi.x,Ri.z,0,-Ri.x,-pi.y,pi.x,0,-mi.y,mi.x,0,-Ri.y,Ri.x,0];return!rl(e,es,ns,is,Or)||(e=[1,0,0,0,1,0,0,0,1],!rl(e,es,ns,is,Or))?!1:(Br.crossVectors(pi,mi),e=[Br.x,Br.y,Br.z],rl(e,es,ns,is,Or))}clampPoint(t,e){return e.copy(t).clamp(this.min,this.max)}distanceToPoint(t){return this.clampPoint(t,Rn).distanceTo(t)}getBoundingSphere(t){return this.isEmpty()?t.makeEmpty():(this.getCenter(t.center),t.radius=this.getSize(Rn).length()*.5),t}intersect(t){return this.min.max(t.min),this.max.min(t.max),this.isEmpty()&&this.makeEmpty(),this}union(t){return this.min.min(t.min),this.max.max(t.max),this}applyMatrix4(t){return this.isEmpty()?this:(jn[0].set(this.min.x,this.min.y,this.min.z).applyMatrix4(t),jn[1].set(this.min.x,this.min.y,this.max.z).applyMatrix4(t),jn[2].set(this.min.x,this.max.y,this.min.z).applyMatrix4(t),jn[3].set(this.min.x,this.max.y,this.max.z).applyMatrix4(t),jn[4].set(this.max.x,this.min.y,this.min.z).applyMatrix4(t),jn[5].set(this.max.x,this.min.y,this.max.z).applyMatrix4(t),jn[6].set(this.max.x,this.max.y,this.min.z).applyMatrix4(t),jn[7].set(this.max.x,this.max.y,this.max.z).applyMatrix4(t),this.setFromPoints(jn),this)}translate(t){return this.min.add(t),this.max.add(t),this}equals(t){return t.min.equals(this.min)&&t.max.equals(this.max)}toJSON(){return{min:this.min.toArray(),max:this.max.toArray()}}fromJSON(t){return this.min.fromArray(t.min),this.max.fromArray(t.max),this}},jn=[new B,new B,new B,new B,new B,new B,new B,new B],Rn=new B,Fr=new vi,es=new B,ns=new B,is=new B,pi=new B,mi=new B,Ri=new B,Fs=new B,Or=new B,Br=new B,Pi=new B;function rl(i,t,e,n,s){for(let r=0,a=i.length-3;r<=a;r+=3){Pi.fromArray(i,r);let o=s.x*Math.abs(Pi.x)+s.y*Math.abs(Pi.y)+s.z*Math.abs(Pi.z),l=t.dot(Pi),c=e.dot(Pi),h=n.dot(Pi);if(Math.max(-Math.max(l,c,h),Math.min(l,c,h))>o)return!1}return!0}var Re=new B,kr=new Gt,cp=0,dn=class extends Pn{constructor(t,e,n=!1){if(super(),Array.isArray(t))throw new TypeError("THREE.BufferAttribute: array should be a Typed Array.");this.isBufferAttribute=!0,Object.defineProperty(this,"id",{value:cp++}),this.name="",this.array=t,this.itemSize=e,this.count=t!==void 0?t.length/e:0,this.normalized=n,this.usage=pu,this.updateRanges=[],this.gpuType=In,this.version=0,this._normalizationScale=t!==void 0?Kl(t):void 0}onUploadCallback(){}set needsUpdate(t){t===!0&&this.version++}setUsage(t){return this.usage=t,this}addUpdateRange(t,e){this.updateRanges.push({start:t,count:e})}clearUpdateRanges(){this.updateRanges.length=0}copy(t){return this.name=t.name,this.array=new t.array.constructor(t.array),this.itemSize=t.itemSize,this.count=t.count,this.normalized=t.normalized,this.usage=t.usage,this.gpuType=t.gpuType,this._normalizationScale=t._normalizationScale,this}copyAt(t,e,n){t*=this.itemSize,n*=e.itemSize;for(let s=0,r=this.itemSize;s<r;s++)this.array[t+s]=e.array[n+s];return this}copyArray(t){return this.array.set(t),this}applyMatrix3(t){if(this.itemSize===2)for(let e=0,n=this.count;e<n;e++)kr.fromBufferAttribute(this,e),kr.applyMatrix3(t),this.setXY(e,kr.x,kr.y);else if(this.itemSize===3)for(let e=0,n=this.count;e<n;e++)Re.fromBufferAttribute(this,e),Re.applyMatrix3(t),this.setXYZ(e,Re.x,Re.y,Re.z);return this}applyMatrix4(t){for(let e=0,n=this.count;e<n;e++)Re.fromBufferAttribute(this,e),Re.applyMatrix4(t),this.setXYZ(e,Re.x,Re.y,Re.z);return this}applyNormalMatrix(t){for(let e=0,n=this.count;e<n;e++)Re.fromBufferAttribute(this,e),Re.applyNormalMatrix(t),this.setXYZ(e,Re.x,Re.y,Re.z);return this}transformDirection(t){for(let e=0,n=this.count;e<n;e++)Re.fromBufferAttribute(this,e),Re.transformDirection(t),this.setXYZ(e,Re.x,Re.y,Re.z);return this}set(t,e=0){return this.array.set(t,e),this}getComponent(t,e){let n=this.array[t*this.itemSize+e];return this.normalized&&(n=this._denormalize(n)),n}setComponent(t,e,n){return this.normalized&&(n=this._normalize(n)),this.array[t*this.itemSize+e]=n,this}getX(t){let e=this.array[t*this.itemSize];return this.normalized&&(e=this._denormalize(e)),e}setX(t,e){return this.normalized&&(e=this._normalize(e)),this.array[t*this.itemSize]=e,this}getY(t){let e=this.array[t*this.itemSize+1];return this.normalized&&(e=this._denormalize(e)),e}setY(t,e){return this.normalized&&(e=this._normalize(e)),this.array[t*this.itemSize+1]=e,this}getZ(t){let e=this.array[t*this.itemSize+2];return this.normalized&&(e=this._denormalize(e)),e}setZ(t,e){return this.normalized&&(e=this._normalize(e)),this.array[t*this.itemSize+2]=e,this}getW(t){let e=this.array[t*this.itemSize+3];return this.normalized&&(e=this._denormalize(e)),e}setW(t,e){return this.normalized&&(e=this._normalize(e)),this.array[t*this.itemSize+3]=e,this}setXY(t,e,n){return t*=this.itemSize,this.normalized&&(e=this._normalize(e),n=this._normalize(n)),this.array[t+0]=e,this.array[t+1]=n,this}setXYZ(t,e,n,s){return t*=this.itemSize,this.normalized&&(e=this._normalize(e),n=this._normalize(n),s=this._normalize(s)),this.array[t+0]=e,this.array[t+1]=n,this.array[t+2]=s,this}setXYZW(t,e,n,s,r){return t*=this.itemSize,this.normalized&&(e=this._normalize(e),n=this._normalize(n),s=this._normalize(s),r=this._normalize(r)),this.array[t+0]=e,this.array[t+1]=n,this.array[t+2]=s,this.array[t+3]=r,this}onUpload(t){return this.onUploadCallback=t,this}clone(){return new this.constructor(this.array,this.itemSize).copy(this)}toJSON(){let t={itemSize:this.itemSize,type:this.array.constructor.name,array:Array.from(this.array),normalized:this.normalized};return t.name=this.name,t.usage=this.usage,t.gpuType=this.gpuType,t}dispose(){this.dispatchEvent({type:"dispose"})}_denormalize(t){let e=this._normalizationScale;return e!==void 0?Math.max(t/e,-1):_u(t,this.array)}_normalize(t){let e=this._normalizationScale;return e!==void 0?Math.round(t*e):yu(t,this.array)}};var Js=class extends dn{constructor(t,e,n){super(new Uint16Array(t),e,n)}};var Ks=class extends dn{constructor(t,e,n){super(new Uint32Array(t),e,n)}};var Ve=class extends dn{constructor(t,e,n){super(new Float32Array(t),e,n)}},hp=new vi,Os=new B,al=new B,Li=class{constructor(t=new B,e=-1){this.isSphere=!0,this.center=t,this.radius=e}set(t,e){return this.center.copy(t),this.radius=e,this}setFromPoints(t,e){let n=this.center;e!==void 0?n.copy(e):hp.setFromPoints(t).getCenter(n);let s=0;for(let r=0,a=t.length;r<a;r++)s=Math.max(s,n.distanceToSquared(t[r]));return this.radius=Math.sqrt(s),this}copy(t){return this.center.copy(t.center),this.radius=t.radius,this}isEmpty(){return this.radius<0}makeEmpty(){return this.center.set(0,0,0),this.radius=-1,this}containsPoint(t){return t.distanceToSquared(this.center)<=this.radius*this.radius}distanceToPoint(t){return t.distanceTo(this.center)-this.radius}intersectsSphere(t){let e=this.radius+t.radius;return t.center.distanceToSquared(this.center)<=e*e}intersectsBox(t){return t.intersectsSphere(this)}intersectsPlane(t){return Math.abs(t.distanceToPoint(this.center))<=this.radius}clampPoint(t,e){let n=this.center.distanceToSquared(t);return e.copy(t),n>this.radius*this.radius&&(e.sub(this.center).normalize(),e.multiplyScalar(this.radius).add(this.center)),e}getBoundingBox(t){return this.isEmpty()?(t.makeEmpty(),t):(t.set(this.center,this.center),t.expandByScalar(this.radius),t)}applyMatrix4(t){return this.center.applyMatrix4(t),this.radius=this.radius*t.getMaxScaleOnAxis(),this}translate(t){return this.center.add(t),this}expandByPoint(t){if(this.isEmpty())return this.center.copy(t),this.radius=0,this;Os.subVectors(t,this.center);let e=Os.lengthSq();if(e>this.radius*this.radius){let n=Math.sqrt(e),s=(n-this.radius)*.5;this.center.addScaledVector(Os,s/n),this.radius+=s}return this}union(t){return t.isEmpty()?this:this.isEmpty()?(this.copy(t),this):(this.center.equals(t.center)===!0?this.radius=Math.max(this.radius,t.radius):(al.subVectors(t.center,this.center).setLength(t.radius),this.expandByPoint(Os.copy(t.center).add(al)),this.expandByPoint(Os.copy(t.center).sub(al))),this)}equals(t){return t.center.equals(this.center)&&t.radius===this.radius}clone(){return new this.constructor().copy(this)}toJSON(){return{radius:this.radius,center:this.center.toArray()}}fromJSON(t){return this.radius=t.radius,this.center.fromArray(t.center),this}},up=0,bn=new xe,ol=new Ge,ss=new B,un=new vi,Bs=new vi,Oe=new B,mn=class i extends Pn{constructor(){super(),this.isBufferGeometry=!0,Object.defineProperty(this,"id",{value:up++}),this.uuid=ws(),this.name="",this.type="BufferGeometry",this.index=null,this.indirect=null,this.indirectOffset=0,this.attributes={},this.morphAttributes={},this.morphTargetsRelative=!1,this.groups=[],this.boundingBox=null,this.boundingSphere=null,this.drawRange={start:0,count:1/0},this.userData={},this._transformed=!1}getIndex(){return this.index}setIndex(t){return Array.isArray(t)?this.index=new(Ff(t)?Ks:Js)(t,1):this.index=t,this}setIndirect(t,e=0){return this.indirect=t,this.indirectOffset=e,this}getIndirect(){return this.indirect}getAttribute(t){return this.attributes[t]}setAttribute(t,e){return this.attributes[t]=e,this}deleteAttribute(t){return delete this.attributes[t],this}hasAttribute(t){return this.attributes[t]!==void 0}addGroup(t,e,n=0){this.groups.push({start:t,count:e,materialIndex:n})}clearGroups(){this.groups=[]}setDrawRange(t,e){this.drawRange.start=t,this.drawRange.count=e}applyMatrix4(t){let e=this.attributes.position;e!==void 0&&(e.applyMatrix4(t),e.needsUpdate=!0);let n=this.attributes.normal;if(n!==void 0){let r=new Ht().getNormalMatrix(t);n.applyNormalMatrix(r),n.needsUpdate=!0}let s=this.attributes.tangent;return s!==void 0&&(s.transformDirection(t),s.needsUpdate=!0),this.boundingBox!==null&&this.computeBoundingBox(),this.boundingSphere!==null&&this.computeBoundingSphere(),this._transformed=!0,this}applyQuaternion(t){return bn.makeRotationFromQuaternion(t),this.applyMatrix4(bn),this}rotateX(t){return bn.makeRotationX(t),this.applyMatrix4(bn),this}rotateY(t){return bn.makeRotationY(t),this.applyMatrix4(bn),this}rotateZ(t){return bn.makeRotationZ(t),this.applyMatrix4(bn),this}translate(t,e,n){return bn.makeTranslation(t,e,n),this.applyMatrix4(bn),this}scale(t,e,n){return bn.makeScale(t,e,n),this.applyMatrix4(bn),this}lookAt(t){return ol.lookAt(t),ol.updateMatrix(),this.applyMatrix4(ol.matrix),this}center(){return this.computeBoundingBox(),this.boundingBox.getCenter(ss).negate(),this.translate(ss.x,ss.y,ss.z),this}setFromPoints(t){let e=this.getAttribute("position");if(e===void 0){let n=[];for(let s=0,r=t.length;s<r;s++){let a=t[s];n.push(a.x,a.y,a.z||0)}this.setAttribute("position",new Ve(n,3))}else{let n=Math.min(t.length,e.count);for(let s=0;s<n;s++){let r=t[s];e.setXYZ(s,r.x,r.y,r.z||0)}t.length>e.count&&Bt("BufferGeometry: Buffer size too small for points data. Use .dispose() and create a new geometry."),e.needsUpdate=!0}return this}computeBoundingBox(){this.boundingBox===null&&(this.boundingBox=new vi);let t=this.attributes.position,e=this.morphAttributes.position;if(t&&t.isGLBufferAttribute){Vt("BufferGeometry.computeBoundingBox(): GLBufferAttribute requires a manual bounding box.",this),this.boundingBox.set(new B(-1/0,-1/0,-1/0),new B(1/0,1/0,1/0));return}if(t!==void 0){if(this.boundingBox.setFromBufferAttribute(t),e)for(let n=0,s=e.length;n<s;n++){let r=e[n];un.setFromBufferAttribute(r),this.morphTargetsRelative?(Oe.addVectors(this.boundingBox.min,un.min),this.boundingBox.expandByPoint(Oe),Oe.addVectors(this.boundingBox.max,un.max),this.boundingBox.expandByPoint(Oe)):(this.boundingBox.expandByPoint(un.min),this.boundingBox.expandByPoint(un.max))}}else this.boundingBox.makeEmpty();(isNaN(this.boundingBox.min.x)||isNaN(this.boundingBox.min.y)||isNaN(this.boundingBox.min.z))&&Vt('BufferGeometry.computeBoundingBox(): Computed min/max have NaN values. The "position" attribute is likely to have NaN values.',this)}computeBoundingSphere(){this.boundingSphere===null&&(this.boundingSphere=new Li);let t=this.attributes.position,e=this.morphAttributes.position;if(t&&t.isGLBufferAttribute){Vt("BufferGeometry.computeBoundingSphere(): GLBufferAttribute requires a manual bounding sphere.",this),this.boundingSphere.set(new B,1/0);return}if(t){let n=this.boundingSphere.center;if(un.setFromBufferAttribute(t),e)for(let r=0,a=e.length;r<a;r++){let o=e[r];Bs.setFromBufferAttribute(o),this.morphTargetsRelative?(Oe.addVectors(un.min,Bs.min),un.expandByPoint(Oe),Oe.addVectors(un.max,Bs.max),un.expandByPoint(Oe)):(un.expandByPoint(Bs.min),un.expandByPoint(Bs.max))}un.getCenter(n);let s=0;for(let r=0,a=t.count;r<a;r++)Oe.fromBufferAttribute(t,r),s=Math.max(s,n.distanceToSquared(Oe));if(e)for(let r=0,a=e.length;r<a;r++){let o=e[r],l=this.morphTargetsRelative;for(let c=0,h=o.count;c<h;c++)Oe.fromBufferAttribute(o,c),l&&(ss.fromBufferAttribute(t,c),Oe.add(ss)),s=Math.max(s,n.distanceToSquared(Oe))}this.boundingSphere.radius=Math.sqrt(s),isNaN(this.boundingSphere.radius)&&Vt('BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The "position" attribute is likely to have NaN values.',this)}}computeTangents(){let t=this.index,e=this.attributes;if(t===null||e.position===void 0||e.normal===void 0||e.uv===void 0){Vt("BufferGeometry: .computeTangents() failed. Missing required attributes (index, position, normal or uv)");return}let n=e.position,s=e.normal,r=e.uv,a=this.getAttribute("tangent");(a===void 0||a.count!==n.count)&&(a=new dn(new Float32Array(4*n.count),4),this.setAttribute("tangent",a));let o=[],l=[],c=new Uint8Array(n.count);for(let O=0;O<n.count;O++)o[O]=new B,l[O]=new B;let h=new B,u=new B,d=new B,m=new Gt,g=new Gt,x=new Gt,f=new B,p=new B;function b(O,D,U){c[O]=c[D]=c[U]=1,h.fromBufferAttribute(n,O),u.fromBufferAttribute(n,D),d.fromBufferAttribute(n,U),m.fromBufferAttribute(r,O),g.fromBufferAttribute(r,D),x.fromBufferAttribute(r,U),u.sub(h),d.sub(h),g.sub(m),x.sub(m);let H=1/(g.x*x.y-x.x*g.y);isFinite(H)&&(f.copy(u).multiplyScalar(x.y).addScaledVector(d,-g.y).multiplyScalar(H),p.copy(d).multiplyScalar(g.x).addScaledVector(u,-x.x).multiplyScalar(H),o[O].add(f),o[D].add(f),o[U].add(f),l[O].add(p),l[D].add(p),l[U].add(p))}let T=this.groups;T.length===0&&(T=[{start:0,count:t.count}]);for(let O=0,D=T.length;O<D;++O){let U=T[O],H=U.start,Z=U.count;for(let I=H,q=H+Z;I<q;I+=3)b(t.getX(I+0),t.getX(I+1),t.getX(I+2))}let S=new B,R=new B,E=new B,v=new B;function M(O){E.fromBufferAttribute(s,O),v.copy(E);let D=o[O];S.copy(D),S.sub(E.multiplyScalar(E.dot(D))).normalize(),R.crossVectors(v,D);let H=R.dot(l[O])<0?-1:1;a.setXYZW(O,S.x,S.y,S.z,H)}for(let O=0,D=n.count;O<D;++O)c[O]&&M(O);this._transformed=!0}computeVertexNormals(){let t=this.index,e=this.getAttribute("position");if(e!==void 0){let n=this.getAttribute("normal");if(n===void 0||n.count!==e.count)n=new dn(new Float32Array(e.count*3),3),this.setAttribute("normal",n);else for(let d=0,m=n.count;d<m;d++)n.setXYZ(d,0,0,0);let s=new B,r=new B,a=new B,o=new B,l=new B,c=new B,h=new B,u=new B;if(t)for(let d=0,m=t.count;d<m;d+=3){let g=t.getX(d+0),x=t.getX(d+1),f=t.getX(d+2);s.fromBufferAttribute(e,g),r.fromBufferAttribute(e,x),a.fromBufferAttribute(e,f),h.subVectors(a,r),u.subVectors(s,r),h.cross(u),o.fromBufferAttribute(n,g),l.fromBufferAttribute(n,x),c.fromBufferAttribute(n,f),o.add(h),l.add(h),c.add(h),n.setXYZ(g,o.x,o.y,o.z),n.setXYZ(x,l.x,l.y,l.z),n.setXYZ(f,c.x,c.y,c.z)}else for(let d=0,m=e.count;d<m;d+=3)s.fromBufferAttribute(e,d+0),r.fromBufferAttribute(e,d+1),a.fromBufferAttribute(e,d+2),h.subVectors(a,r),u.subVectors(s,r),h.cross(u),n.setXYZ(d+0,h.x,h.y,h.z),n.setXYZ(d+1,h.x,h.y,h.z),n.setXYZ(d+2,h.x,h.y,h.z);this.normalizeNormals(),n.needsUpdate=!0}}normalizeNormals(){let t=this.attributes.normal;for(let e=0,n=t.count;e<n;e++)Oe.fromBufferAttribute(t,e),Oe.normalize(),t.setXYZ(e,Oe.x,Oe.y,Oe.z)}toNonIndexed(){function t(o,l){let c=o.array,h=o.itemSize,u=o.normalized,d=new c.constructor(l.length*h),m=0,g=0;for(let x=0,f=l.length;x<f;x++){o.isInterleavedBufferAttribute?m=l[x]*o.data.stride+o.offset:m=l[x]*h;for(let p=0;p<h;p++)d[g++]=c[m++]}return new dn(d,h,u)}if(this.index===null)return Bt("BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed."),this;let e=new i,n=this.index.array,s=this.attributes;for(let o in s){let l=s[o],c=t(l,n);e.setAttribute(o,c)}let r=this.morphAttributes;for(let o in r){let l=[],c=r[o];for(let h=0,u=c.length;h<u;h++){let d=c[h],m=t(d,n);l.push(m)}e.morphAttributes[o]=l}e.morphTargetsRelative=this.morphTargetsRelative;let a=this.groups;for(let o=0,l=a.length;o<l;o++){let c=a[o];e.addGroup(c.start,c.count,c.materialIndex)}return e}toJSON(){let t={metadata:{version:4.7,type:"BufferGeometry",generator:"BufferGeometry.toJSON"}};if(t.uuid=this.uuid,t.type=this.parameters!==void 0&&this._transformed===!0?"BufferGeometry":this.type,t.name=this.name,Object.keys(this.userData).length>0&&(t.userData=this.userData),this.parameters!==void 0&&this._transformed!==!0){let l=this.parameters;for(let c in l)l[c]!==void 0&&(t[c]=l[c]);return t}t.data={attributes:{}};let e=this.index;e!==null&&(t.data.index={type:e.array.constructor.name,array:Array.prototype.slice.call(e.array)});let n=this.attributes;for(let l in n){let c=n[l];t.data.attributes[l]=c.toJSON(t.data)}let s={},r=!1;for(let l in this.morphAttributes){let c=this.morphAttributes[l],h=[];for(let u=0,d=c.length;u<d;u++){let m=c[u];h.push(m.toJSON(t.data))}h.length>0&&(s[l]=h,r=!0)}r&&(t.data.morphAttributes=s,t.data.morphTargetsRelative=this.morphTargetsRelative);let a=this.groups;a.length>0&&(t.data.groups=JSON.parse(JSON.stringify(a)));let o=this.boundingSphere;return o!==null&&(t.data.boundingSphere=o.toJSON()),t}clone(){return new this.constructor().copy(this)}copy(t){this.index=null,this.attributes={},this.morphAttributes={},this.groups=[],this.boundingBox=null,this.boundingSphere=null;let e={};this.name=t.name;let n=t.index;n!==null&&this.setIndex(n.clone());let s=t.attributes;for(let c in s){let h=s[c];this.setAttribute(c,h.clone(e))}let r=t.morphAttributes;for(let c in r){let h=[],u=r[c];for(let d=0,m=u.length;d<m;d++)h.push(u[d].clone(e));this.morphAttributes[c]=h}this.morphTargetsRelative=t.morphTargetsRelative;let a=t.groups;for(let c=0,h=a.length;c<h;c++){let u=a[c];this.addGroup(u.start,u.count,u.materialIndex)}let o=t.boundingBox;o!==null&&(this.boundingBox=o.clone());let l=t.boundingSphere;return l!==null&&(this.boundingSphere=l.clone()),this.drawRange.start=t.drawRange.start,this.drawRange.count=t.drawRange.count,this.userData=t.userData,this._transformed=t._transformed,this}dispose(){this.dispatchEvent({type:"dispose"})}};var ll=new B,dp=new B,fp=new Ht,je=class{constructor(t=new B(1,0,0),e=0){this.isPlane=!0,this.normal=t,this.constant=e}set(t,e){return this.normal.copy(t),this.constant=e,this}setComponents(t,e,n,s){return this.normal.set(t,e,n),this.constant=s,this}setFromNormalAndCoplanarPoint(t,e){return this.normal.copy(t),this.constant=-e.dot(this.normal),this}setFromCoplanarPoints(t,e,n){let s=ll.subVectors(n,e).cross(dp.subVectors(t,e)).normalize();return this.setFromNormalAndCoplanarPoint(s,t),this}copy(t){return this.normal.copy(t.normal),this.constant=t.constant,this}normalize(){let t=1/this.normal.length();return this.normal.multiplyScalar(t),this.constant*=t,this}negate(){return this.constant*=-1,this.normal.negate(),this}distanceToPoint(t){return this.normal.dot(t)+this.constant}distanceToSphere(t){return this.distanceToPoint(t.center)-t.radius}projectPoint(t,e){return e.copy(t).addScaledVector(this.normal,-this.distanceToPoint(t))}intersectLine(t,e,n=!0){let s=t.delta(ll),r=this.normal.dot(s);if(r===0)return this.distanceToPoint(t.start)===0?e.copy(t.start):null;let a=-(t.start.dot(this.normal)+this.constant)/r;return n===!0&&(a<0||a>1)?null:e.copy(t.start).addScaledVector(s,a)}intersectsLine(t){let e=this.distanceToPoint(t.start),n=this.distanceToPoint(t.end);return e<0&&n>0||n<0&&e>0}intersectsBox(t){return t.intersectsPlane(this)}intersectsSphere(t){return t.intersectsPlane(this)}coplanarPoint(t){return t.copy(this.normal).multiplyScalar(-this.constant)}applyMatrix4(t,e){let n=e||fp.getNormalMatrix(t),s=this.coplanarPoint(ll).applyMatrix4(t),r=this.normal.applyMatrix3(n).normalize();return this.constant=-s.dot(r),this}translate(t){return this.constant-=t.dot(this.normal),this}equals(t){return t.normal.equals(this.normal)&&t.constant===this.constant}clone(){return new this.constructor().copy(this)}toJSON(){return{normal:this.normal.toArray(),constant:this.constant}}fromJSON(t){return this.normal.fromArray(t.normal),this.constant=t.constant,this}},pp=0,si=class extends Pn{constructor(){super(),this.isMaterial=!0,Object.defineProperty(this,"id",{value:pp++}),this.uuid=ws(),this.name="",this.type="Material",this.blending=bs,this.side=wi,this.vertexColors=!1,this.opacity=1,this.transparent=!1,this.alphaHash=!1,this.blendSrc=Tl,this.blendDst=El,this.blendEquation=Bi,this.blendSrcAlpha=null,this.blendDstAlpha=null,this.blendEquationAlpha=null,this.blendColor=new Xt(0,0,0),this.blendAlpha=0,this.depthFunc=hs,this.depthTest=!0,this.depthWrite=!0,this.stencilWriteMask=255,this.stencilFunc=lu,this.stencilRef=0,this.stencilFuncMask=255,this.stencilFail=ra,this.stencilZFail=ra,this.stencilZPass=ra,this.stencilWrite=!1,this.clippingPlanes=null,this.clipIntersection=!1,this.clipShadows=!1,this.shadowSide=null,this.colorWrite=!0,this.precision=null,this.polygonOffset=!1,this.polygonOffsetFactor=0,this.polygonOffsetUnits=0,this.dithering=!1,this.alphaToCoverage=!1,this.premultipliedAlpha=!1,this.forceSinglePass=!1,this.allowOverride=!0,this.visible=!0,this.toneMapped=!0,this.userData={},this.version=0,this._alphaTest=0}get alphaTest(){return this._alphaTest}set alphaTest(t){this._alphaTest>0!=t>0&&this.version++,this._alphaTest=t}onBeforeRender(){}onBeforeCompile(){}customProgramCacheKey(){return this.onBeforeCompile.toString()}setValues(t){if(t!==void 0)for(let e in t){let n=t[e];if(n===void 0){Bt(`Material: parameter '${e}' has value of undefined.`);continue}let s=this[e];if(s===void 0){Bt(`Material: '${e}' is not a property of THREE.${this.type}.`);continue}s&&s.isColor?s.set(n):s&&s.isVector2&&n&&n.isVector2||s&&s.isEuler&&n&&n.isEuler||s&&s.isVector3&&n&&n.isVector3?s.copy(n):this[e]=n}}toJSON(t){let e=t===void 0||typeof t=="string";e&&(t={textures:{},images:{}});let n={metadata:{version:4.7,type:"Material",generator:"Material.toJSON"}};n.uuid=this.uuid,n.type=this.type,n.blending=this.blending,n.side=this.side,n.shadowSide=this.shadowSide,n.vertexColors=this.vertexColors,n.opacity=this.opacity,n.transparent=this.transparent,n.blendSrc=this.blendSrc,n.blendDst=this.blendDst,n.blendEquation=this.blendEquation,n.blendSrcAlpha=this.blendSrcAlpha,n.blendDstAlpha=this.blendDstAlpha,n.blendEquationAlpha=this.blendEquationAlpha,n.blendColor=this.blendColor.getHex(),n.blendAlpha=this.blendAlpha,n.depthFunc=this.depthFunc,n.depthTest=this.depthTest,n.depthWrite=this.depthWrite,n.colorWrite=this.colorWrite,n.clipIntersection=this.clipIntersection,n.clipShadows=this.clipShadows,n.stencilWriteMask=this.stencilWriteMask,n.stencilFunc=this.stencilFunc,n.stencilRef=this.stencilRef,n.stencilFuncMask=this.stencilFuncMask,n.stencilFail=this.stencilFail,n.stencilZFail=this.stencilZFail,n.stencilZPass=this.stencilZPass,n.stencilWrite=this.stencilWrite,n.polygonOffset=this.polygonOffset,n.polygonOffsetFactor=this.polygonOffsetFactor,n.polygonOffsetUnits=this.polygonOffsetUnits,n.dithering=this.dithering,n.alphaTest=this.alphaTest,n.alphaHash=this.alphaHash,n.alphaToCoverage=this.alphaToCoverage,n.premultipliedAlpha=this.premultipliedAlpha,n.forceSinglePass=this.forceSinglePass,n.allowOverride=this.allowOverride,n.visible=this.visible,n.toneMapped=this.toneMapped,n.name=this.name,this.color&&this.color.isColor&&(n.color=this.color.getHex()),this.roughness!==void 0&&(n.roughness=this.roughness),this.metalness!==void 0&&(n.metalness=this.metalness),this.sheen!==void 0&&(n.sheen=this.sheen),this.sheenColor&&this.sheenColor.isColor&&(n.sheenColor=this.sheenColor.getHex()),this.sheenRoughness!==void 0&&(n.sheenRoughness=this.sheenRoughness),this.emissive&&this.emissive.isColor&&(n.emissive=this.emissive.getHex()),this.emissiveIntensity!==void 0&&(n.emissiveIntensity=this.emissiveIntensity),this.specular&&this.specular.isColor&&(n.specular=this.specular.getHex()),this.specularIntensity!==void 0&&(n.specularIntensity=this.specularIntensity),this.specularColor&&this.specularColor.isColor&&(n.specularColor=this.specularColor.getHex()),this.shininess!==void 0&&(n.shininess=this.shininess),this.clearcoat!==void 0&&(n.clearcoat=this.clearcoat),this.clearcoatRoughness!==void 0&&(n.clearcoatRoughness=this.clearcoatRoughness),this.diffuseRoughness!==void 0&&(n.diffuseRoughness=this.diffuseRoughness),this.diffuseRoughnessMap&&this.diffuseRoughnessMap.isTexture&&(n.diffuseRoughnessMap=this.diffuseRoughnessMap.toJSON(t).uuid),this.clearcoatMap&&this.clearcoatMap.isTexture&&(n.clearcoatMap=this.clearcoatMap.toJSON(t).uuid),this.clearcoatRoughnessMap&&this.clearcoatRoughnessMap.isTexture&&(n.clearcoatRoughnessMap=this.clearcoatRoughnessMap.toJSON(t).uuid),this.clearcoatNormalMap&&this.clearcoatNormalMap.isTexture&&(n.clearcoatNormalMap=this.clearcoatNormalMap.toJSON(t).uuid,n.clearcoatNormalScale=this.clearcoatNormalScale.toArray()),this.sheenColorMap&&this.sheenColorMap.isTexture&&(n.sheenColorMap=this.sheenColorMap.toJSON(t).uuid),this.sheenRoughnessMap&&this.sheenRoughnessMap.isTexture&&(n.sheenRoughnessMap=this.sheenRoughnessMap.toJSON(t).uuid),this.dispersion!==void 0&&(n.dispersion=this.dispersion),this.retroreflectivity!==void 0&&(n.retroreflectivity=this.retroreflectivity),this.iridescence!==void 0&&(n.iridescence=this.iridescence),this.iridescenceIOR!==void 0&&(n.iridescenceIOR=this.iridescenceIOR),this.iridescenceThicknessMinimum!==void 0&&(n.iridescenceThicknessMinimum=this.iridescenceThicknessMinimum),this.iridescenceThicknessMaximum!==void 0&&(n.iridescenceThicknessMaximum=this.iridescenceThicknessMaximum),this.iridescenceMap&&this.iridescenceMap.isTexture&&(n.iridescenceMap=this.iridescenceMap.toJSON(t).uuid),this.iridescenceThicknessMap&&this.iridescenceThicknessMap.isTexture&&(n.iridescenceThicknessMap=this.iridescenceThicknessMap.toJSON(t).uuid),this.anisotropy!==void 0&&(n.anisotropy=this.anisotropy),this.anisotropyRotation!==void 0&&(n.anisotropyRotation=this.anisotropyRotation),this.anisotropyMap&&this.anisotropyMap.isTexture&&(n.anisotropyMap=this.anisotropyMap.toJSON(t).uuid),this.map&&this.map.isTexture&&(n.map=this.map.toJSON(t).uuid),this.matcap&&this.matcap.isTexture&&(n.matcap=this.matcap.toJSON(t).uuid),this.alphaMap&&this.alphaMap.isTexture&&(n.alphaMap=this.alphaMap.toJSON(t).uuid),this.lightMap&&this.lightMap.isTexture&&(n.lightMap=this.lightMap.toJSON(t).uuid,n.lightMapIntensity=this.lightMapIntensity),this.aoMap&&this.aoMap.isTexture&&(n.aoMap=this.aoMap.toJSON(t).uuid,n.aoMapIntensity=this.aoMapIntensity),this.bumpMap&&this.bumpMap.isTexture&&(n.bumpMap=this.bumpMap.toJSON(t).uuid,n.bumpScale=this.bumpScale),this.normalMap&&this.normalMap.isTexture&&(n.normalMap=this.normalMap.toJSON(t).uuid,n.normalMapType=this.normalMapType,n.normalScale=this.normalScale.toArray()),this.displacementMap&&this.displacementMap.isTexture&&(n.displacementMap=this.displacementMap.toJSON(t).uuid,n.displacementScale=this.displacementScale,n.displacementBias=this.displacementBias),this.roughnessMap&&this.roughnessMap.isTexture&&(n.roughnessMap=this.roughnessMap.toJSON(t).uuid),this.metalnessMap&&this.metalnessMap.isTexture&&(n.metalnessMap=this.metalnessMap.toJSON(t).uuid),this.emissiveMap&&this.emissiveMap.isTexture&&(n.emissiveMap=this.emissiveMap.toJSON(t).uuid),this.specularMap&&this.specularMap.isTexture&&(n.specularMap=this.specularMap.toJSON(t).uuid),this.specularIntensityMap&&this.specularIntensityMap.isTexture&&(n.specularIntensityMap=this.specularIntensityMap.toJSON(t).uuid),this.specularColorMap&&this.specularColorMap.isTexture&&(n.specularColorMap=this.specularColorMap.toJSON(t).uuid),this.envMap&&this.envMap.isTexture&&(n.envMap=this.envMap.toJSON(t).uuid,this.combine!==void 0&&(n.combine=this.combine)),this.envMapRotation!==void 0&&(n.envMapRotation=this.envMapRotation.toArray()),this.envMapIntensity!==void 0&&(n.envMapIntensity=this.envMapIntensity),this.reflectivity!==void 0&&(n.reflectivity=this.reflectivity),this.refractionRatio!==void 0&&(n.refractionRatio=this.refractionRatio),this.gradientMap&&this.gradientMap.isTexture&&(n.gradientMap=this.gradientMap.toJSON(t).uuid),this.transmission!==void 0&&(n.transmission=this.transmission),this.transmissionMap&&this.transmissionMap.isTexture&&(n.transmissionMap=this.transmissionMap.toJSON(t).uuid),this.thickness!==void 0&&(n.thickness=this.thickness),this.thicknessMap&&this.thicknessMap.isTexture&&(n.thicknessMap=this.thicknessMap.toJSON(t).uuid),this.attenuationDistance!==void 0&&(n.attenuationDistance=this.attenuationDistance),this.attenuationColor!==void 0&&(n.attenuationColor=this.attenuationColor.getHex()),this.size!==void 0&&(n.size=this.size),this.sizeAttenuation!==void 0&&(n.sizeAttenuation=this.sizeAttenuation),Array.isArray(this.clippingPlanes)&&this.clippingPlanes.length>0&&(n.clippingPlanes=this.clippingPlanes.map(r=>r.toJSON())),this.rotation!==void 0&&(n.rotation=this.rotation),this.depthPacking!==void 0&&(n.depthPacking=this.depthPacking),this.linewidth!==void 0&&(n.linewidth=this.linewidth),this.linecap!==void 0&&(n.linecap=this.linecap),this.linejoin!==void 0&&(n.linejoin=this.linejoin),this.dashSize!==void 0&&(n.dashSize=this.dashSize),this.gapSize!==void 0&&(n.gapSize=this.gapSize),this.scale!==void 0&&(n.scale=this.scale),this.wireframe!==void 0&&(n.wireframe=this.wireframe),this.wireframeLinewidth!==void 0&&(n.wireframeLinewidth=this.wireframeLinewidth),this.wireframeLinecap!==void 0&&(n.wireframeLinecap=this.wireframeLinecap),this.wireframeLinejoin!==void 0&&(n.wireframeLinejoin=this.wireframeLinejoin),this.flatShading!==void 0&&(n.flatShading=this.flatShading),this.fog!==void 0&&(n.fog=this.fog),Object.keys(this.userData).length>0&&(n.userData=this.userData);function s(r){let a=[];for(let o in r){let l=r[o];delete l.metadata,a.push(l)}return a}if(e){let r=s(t.textures),a=s(t.images);r.length>0&&(n.textures=r),a.length>0&&(n.images=a)}return n}fromJSON(t,e){if(t.uuid!==void 0&&(this.uuid=t.uuid),t.name!==void 0&&(this.name=t.name),t.color!==void 0&&this.color!==void 0&&this.color.setHex(t.color),t.roughness!==void 0&&(this.roughness=t.roughness),t.metalness!==void 0&&(this.metalness=t.metalness),t.sheen!==void 0&&(this.sheen=t.sheen),t.sheenColor!==void 0&&(this.sheenColor=new Xt().setHex(t.sheenColor)),t.sheenRoughness!==void 0&&(this.sheenRoughness=t.sheenRoughness),t.emissive!==void 0&&this.emissive!==void 0&&this.emissive.setHex(t.emissive),t.specular!==void 0&&this.specular!==void 0&&this.specular.setHex(t.specular),t.specularIntensity!==void 0&&(this.specularIntensity=t.specularIntensity),t.specularColor!==void 0&&this.specularColor!==void 0&&this.specularColor.setHex(t.specularColor),t.shininess!==void 0&&(this.shininess=t.shininess),t.clearcoat!==void 0&&(this.clearcoat=t.clearcoat),t.clearcoatRoughness!==void 0&&(this.clearcoatRoughness=t.clearcoatRoughness),t.diffuseRoughness!==void 0&&(this.diffuseRoughness=t.diffuseRoughness),t.dispersion!==void 0&&(this.dispersion=t.dispersion),t.retroreflectivity!==void 0&&(this.retroreflectivity=t.retroreflectivity),t.iridescence!==void 0&&(this.iridescence=t.iridescence),t.iridescenceIOR!==void 0&&(this.iridescenceIOR=t.iridescenceIOR),t.iridescenceThicknessMinimum!==void 0&&(this.iridescenceThicknessMinimum=t.iridescenceThicknessMinimum),t.iridescenceThicknessMaximum!==void 0&&(this.iridescenceThicknessMaximum=t.iridescenceThicknessMaximum),t.iridescenceThicknessRange!==void 0&&(this.iridescenceThicknessMinimum=t.iridescenceThicknessRange[0],this.iridescenceThicknessMaximum=t.iridescenceThicknessRange[1]),t.transmission!==void 0&&(this.transmission=t.transmission),t.thickness!==void 0&&(this.thickness=t.thickness),t.attenuationDistance!==void 0&&(this.attenuationDistance=t.attenuationDistance),t.attenuationColor!==void 0&&this.attenuationColor!==void 0&&this.attenuationColor.setHex(t.attenuationColor),t.anisotropy!==void 0&&(this.anisotropy=t.anisotropy),t.anisotropyRotation!==void 0&&(this.anisotropyRotation=t.anisotropyRotation),t.fog!==void 0&&(this.fog=t.fog),t.flatShading!==void 0&&(this.flatShading=t.flatShading),t.blending!==void 0&&(this.blending=t.blending),t.combine!==void 0&&(this.combine=t.combine),t.side!==void 0&&(this.side=t.side),t.shadowSide!==void 0&&(this.shadowSide=t.shadowSide),t.opacity!==void 0&&(this.opacity=t.opacity),t.transparent!==void 0&&(this.transparent=t.transparent),t.alphaTest!==void 0&&(this.alphaTest=t.alphaTest),t.alphaHash!==void 0&&(this.alphaHash=t.alphaHash),t.depthFunc!==void 0&&(this.depthFunc=t.depthFunc),t.depthTest!==void 0&&(this.depthTest=t.depthTest),t.depthWrite!==void 0&&(this.depthWrite=t.depthWrite),t.colorWrite!==void 0&&(this.colorWrite=t.colorWrite),t.clippingPlanes!==void 0&&(this.clippingPlanes=t.clippingPlanes.map(n=>new je().fromJSON(n))),t.clipIntersection!==void 0&&(this.clipIntersection=t.clipIntersection),t.clipShadows!==void 0&&(this.clipShadows=t.clipShadows),t.depthPacking!==void 0&&(this.depthPacking=t.depthPacking),t.blendSrc!==void 0&&(this.blendSrc=t.blendSrc),t.blendDst!==void 0&&(this.blendDst=t.blendDst),t.blendEquation!==void 0&&(this.blendEquation=t.blendEquation),t.blendSrcAlpha!==void 0&&(this.blendSrcAlpha=t.blendSrcAlpha),t.blendDstAlpha!==void 0&&(this.blendDstAlpha=t.blendDstAlpha),t.blendEquationAlpha!==void 0&&(this.blendEquationAlpha=t.blendEquationAlpha),t.blendColor!==void 0&&this.blendColor!==void 0&&this.blendColor.setHex(t.blendColor),t.blendAlpha!==void 0&&(this.blendAlpha=t.blendAlpha),t.stencilWriteMask!==void 0&&(this.stencilWriteMask=t.stencilWriteMask),t.stencilFunc!==void 0&&(this.stencilFunc=t.stencilFunc),t.stencilRef!==void 0&&(this.stencilRef=t.stencilRef),t.stencilFuncMask!==void 0&&(this.stencilFuncMask=t.stencilFuncMask),t.stencilFail!==void 0&&(this.stencilFail=t.stencilFail),t.stencilZFail!==void 0&&(this.stencilZFail=t.stencilZFail),t.stencilZPass!==void 0&&(this.stencilZPass=t.stencilZPass),t.stencilWrite!==void 0&&(this.stencilWrite=t.stencilWrite),t.wireframe!==void 0&&(this.wireframe=t.wireframe),t.wireframeLinewidth!==void 0&&(this.wireframeLinewidth=t.wireframeLinewidth),t.wireframeLinecap!==void 0&&(this.wireframeLinecap=t.wireframeLinecap),t.wireframeLinejoin!==void 0&&(this.wireframeLinejoin=t.wireframeLinejoin),t.rotation!==void 0&&(this.rotation=t.rotation),t.linewidth!==void 0&&(this.linewidth=t.linewidth),t.linecap!==void 0&&(this.linecap=t.linecap),t.linejoin!==void 0&&(this.linejoin=t.linejoin),t.dashSize!==void 0&&(this.dashSize=t.dashSize),t.gapSize!==void 0&&(this.gapSize=t.gapSize),t.scale!==void 0&&(this.scale=t.scale),t.polygonOffset!==void 0&&(this.polygonOffset=t.polygonOffset),t.polygonOffsetFactor!==void 0&&(this.polygonOffsetFactor=t.polygonOffsetFactor),t.polygonOffsetUnits!==void 0&&(this.polygonOffsetUnits=t.polygonOffsetUnits),t.dithering!==void 0&&(this.dithering=t.dithering),t.alphaToCoverage!==void 0&&(this.alphaToCoverage=t.alphaToCoverage),t.premultipliedAlpha!==void 0&&(this.premultipliedAlpha=t.premultipliedAlpha),t.forceSinglePass!==void 0&&(this.forceSinglePass=t.forceSinglePass),t.allowOverride!==void 0&&(this.allowOverride=t.allowOverride),t.visible!==void 0&&(this.visible=t.visible),t.toneMapped!==void 0&&(this.toneMapped=t.toneMapped),t.userData!==void 0&&(this.userData=t.userData),t.vertexColors!==void 0&&(typeof t.vertexColors=="number"?this.vertexColors=t.vertexColors>0:this.vertexColors=t.vertexColors),t.size!==void 0&&(this.size=t.size),t.sizeAttenuation!==void 0&&(this.sizeAttenuation=t.sizeAttenuation),t.map!==void 0&&(this.map=e[t.map]||null),t.matcap!==void 0&&(this.matcap=e[t.matcap]||null),t.alphaMap!==void 0&&(this.alphaMap=e[t.alphaMap]||null),t.bumpMap!==void 0&&(this.bumpMap=e[t.bumpMap]||null),t.bumpScale!==void 0&&(this.bumpScale=t.bumpScale),t.normalMap!==void 0&&(this.normalMap=e[t.normalMap]||null),t.normalMapType!==void 0&&(this.normalMapType=t.normalMapType),t.normalScale!==void 0){let n=t.normalScale;Array.isArray(n)===!1&&(n=[n,n]),this.normalScale=new Gt().fromArray(n)}return t.displacementMap!==void 0&&(this.displacementMap=e[t.displacementMap]||null),t.displacementScale!==void 0&&(this.displacementScale=t.displacementScale),t.displacementBias!==void 0&&(this.displacementBias=t.displacementBias),t.roughnessMap!==void 0&&(this.roughnessMap=e[t.roughnessMap]||null),t.metalnessMap!==void 0&&(this.metalnessMap=e[t.metalnessMap]||null),t.emissiveMap!==void 0&&(this.emissiveMap=e[t.emissiveMap]||null),t.emissiveIntensity!==void 0&&(this.emissiveIntensity=t.emissiveIntensity),t.specularMap!==void 0&&(this.specularMap=e[t.specularMap]||null),t.specularIntensityMap!==void 0&&(this.specularIntensityMap=e[t.specularIntensityMap]||null),t.specularColorMap!==void 0&&(this.specularColorMap=e[t.specularColorMap]||null),t.envMap!==void 0&&(this.envMap=e[t.envMap]||null),t.envMapRotation!==void 0&&this.envMapRotation.fromArray(t.envMapRotation),t.envMapIntensity!==void 0&&(this.envMapIntensity=t.envMapIntensity),t.reflectivity!==void 0&&(this.reflectivity=t.reflectivity),t.refractionRatio!==void 0&&(this.refractionRatio=t.refractionRatio),t.lightMap!==void 0&&(this.lightMap=e[t.lightMap]||null),t.lightMapIntensity!==void 0&&(this.lightMapIntensity=t.lightMapIntensity),t.aoMap!==void 0&&(this.aoMap=e[t.aoMap]||null),t.aoMapIntensity!==void 0&&(this.aoMapIntensity=t.aoMapIntensity),t.gradientMap!==void 0&&(this.gradientMap=e[t.gradientMap]||null),t.clearcoatMap!==void 0&&(this.clearcoatMap=e[t.clearcoatMap]||null),t.clearcoatRoughnessMap!==void 0&&(this.clearcoatRoughnessMap=e[t.clearcoatRoughnessMap]||null),t.clearcoatNormalMap!==void 0&&(this.clearcoatNormalMap=e[t.clearcoatNormalMap]||null),t.clearcoatNormalScale!==void 0&&(this.clearcoatNormalScale=new Gt().fromArray(t.clearcoatNormalScale)),t.diffuseRoughnessMap!==void 0&&(this.diffuseRoughnessMap=e[t.diffuseRoughnessMap]||null),t.iridescenceMap!==void 0&&(this.iridescenceMap=e[t.iridescenceMap]||null),t.iridescenceThicknessMap!==void 0&&(this.iridescenceThicknessMap=e[t.iridescenceThicknessMap]||null),t.transmissionMap!==void 0&&(this.transmissionMap=e[t.transmissionMap]||null),t.thicknessMap!==void 0&&(this.thicknessMap=e[t.thicknessMap]||null),t.anisotropyMap!==void 0&&(this.anisotropyMap=e[t.anisotropyMap]||null),t.sheenColorMap!==void 0&&(this.sheenColorMap=e[t.sheenColorMap]||null),t.sheenRoughnessMap!==void 0&&(this.sheenRoughnessMap=e[t.sheenRoughnessMap]||null),this}clone(){return new this.constructor().copy(this)}copy(t){this.name=t.name,this.blending=t.blending,this.side=t.side,this.vertexColors=t.vertexColors,this.opacity=t.opacity,this.transparent=t.transparent,this.blendSrc=t.blendSrc,this.blendDst=t.blendDst,this.blendEquation=t.blendEquation,this.blendSrcAlpha=t.blendSrcAlpha,this.blendDstAlpha=t.blendDstAlpha,this.blendEquationAlpha=t.blendEquationAlpha,this.blendColor.copy(t.blendColor),this.blendAlpha=t.blendAlpha,this.depthFunc=t.depthFunc,this.depthTest=t.depthTest,this.depthWrite=t.depthWrite,this.stencilWriteMask=t.stencilWriteMask,this.stencilFunc=t.stencilFunc,this.stencilRef=t.stencilRef,this.stencilFuncMask=t.stencilFuncMask,this.stencilFail=t.stencilFail,this.stencilZFail=t.stencilZFail,this.stencilZPass=t.stencilZPass,this.stencilWrite=t.stencilWrite;let e=t.clippingPlanes,n=null;if(e!==null){let s=e.length;n=new Array(s);for(let r=0;r!==s;++r)n[r]=e[r].clone()}return this.clippingPlanes=n,this.clipIntersection=t.clipIntersection,this.clipShadows=t.clipShadows,this.shadowSide=t.shadowSide,this.colorWrite=t.colorWrite,this.precision=t.precision,this.polygonOffset=t.polygonOffset,this.polygonOffsetFactor=t.polygonOffsetFactor,this.polygonOffsetUnits=t.polygonOffsetUnits,this.dithering=t.dithering,this.alphaTest=t.alphaTest,this.alphaHash=t.alphaHash,this.alphaToCoverage=t.alphaToCoverage,this.premultipliedAlpha=t.premultipliedAlpha,this.forceSinglePass=t.forceSinglePass,this.allowOverride=t.allowOverride,this.visible=t.visible,this.toneMapped=t.toneMapped,this.userData=JSON.parse(JSON.stringify(t.userData)),this}dispose(){this.dispatchEvent({type:"dispose"})}set needsUpdate(t){t===!0&&this.version++}};var Qn=new B,cl=new B,zr=new B,Vr=new B,Di=class{constructor(t=new B,e=new B(0,0,-1)){this.origin=t,this.direction=e}set(t,e){return this.origin.copy(t),this.direction.copy(e),this}copy(t){return this.origin.copy(t.origin),this.direction.copy(t.direction),this}at(t,e){return e.copy(this.origin).addScaledVector(this.direction,t)}lookAt(t){return this.direction.copy(t).sub(this.origin).normalize(),this}recast(t){return this.origin.copy(this.at(t,Qn)),this}closestPointToPoint(t,e){e.subVectors(t,this.origin);let n=e.dot(this.direction);return n<0?e.copy(this.origin):e.copy(this.origin).addScaledVector(this.direction,n)}distanceToPoint(t){return Math.sqrt(this.distanceSqToPoint(t))}distanceSqToPoint(t){let e=Qn.subVectors(t,this.origin).dot(this.direction);return e<0?this.origin.distanceToSquared(t):(Qn.copy(this.origin).addScaledVector(this.direction,e),Qn.distanceToSquared(t))}distanceSqToSegment(t,e,n,s){cl.copy(t).add(e).multiplyScalar(.5),zr.copy(e).sub(t).normalize(),Vr.copy(this.origin).sub(cl);let r=t.distanceTo(e)*.5,a=-this.direction.dot(zr),o=Vr.dot(this.direction),l=-Vr.dot(zr),c=Vr.lengthSq(),h=Math.abs(1-a*a),u,d,m,g;if(h>0)if(u=a*l-o,d=a*o-l,g=r*h,u>=0)if(d>=-g)if(d<=g){let x=1/h;u*=x,d*=x,m=u*(u+a*d+2*o)+d*(a*u+d+2*l)+c}else d=r,u=Math.max(0,-(a*d+o)),m=-u*u+d*(d+2*l)+c;else d=-r,u=Math.max(0,-(a*d+o)),m=-u*u+d*(d+2*l)+c;else d<=-g?(u=Math.max(0,-(-a*r+o)),d=u>0?-r:Math.min(Math.max(-r,-l),r),m=-u*u+d*(d+2*l)+c):d<=g?(u=0,d=Math.min(Math.max(-r,-l),r),m=d*(d+2*l)+c):(u=Math.max(0,-(a*r+o)),d=u>0?r:Math.min(Math.max(-r,-l),r),m=-u*u+d*(d+2*l)+c);else d=a>0?-r:r,u=Math.max(0,-(a*d+o)),m=-u*u+d*(d+2*l)+c;return n&&n.copy(this.origin).addScaledVector(this.direction,u),s&&s.copy(cl).addScaledVector(zr,d),m}intersectSphere(t,e){if(t.radius<0)return null;Qn.subVectors(t.center,this.origin);let n=Qn.dot(this.direction),s=Qn.dot(Qn)-n*n,r=t.radius*t.radius;if(s>r)return null;let a=Math.sqrt(r-s),o=n-a,l=n+a;return l<0?null:o<0?this.at(l,e):this.at(o,e)}intersectsSphere(t){return t.radius<0?!1:this.distanceSqToPoint(t.center)<=t.radius*t.radius}distanceToPlane(t){let e=t.normal.dot(this.direction);if(e===0)return t.distanceToPoint(this.origin)===0?0:null;let n=-(this.origin.dot(t.normal)+t.constant)/e;return n>=0?n:null}intersectPlane(t,e){let n=this.distanceToPlane(t);return n===null?null:this.at(n,e)}intersectsPlane(t){let e=t.distanceToPoint(this.origin);return e===0||t.normal.dot(this.direction)*e<0}intersectBox(t,e){let n,s,r,a,o,l,c=1/this.direction.x,h=1/this.direction.y,u=1/this.direction.z,d=this.origin;return c>=0?(n=(t.min.x-d.x)*c,s=(t.max.x-d.x)*c):(n=(t.max.x-d.x)*c,s=(t.min.x-d.x)*c),h>=0?(r=(t.min.y-d.y)*h,a=(t.max.y-d.y)*h):(r=(t.max.y-d.y)*h,a=(t.min.y-d.y)*h),n>a||r>s||((r>n||isNaN(n))&&(n=r),(a<s||isNaN(s))&&(s=a),u>=0?(o=(t.min.z-d.z)*u,l=(t.max.z-d.z)*u):(o=(t.max.z-d.z)*u,l=(t.min.z-d.z)*u),n>l||o>s)||((o>n||n!==n)&&(n=o),(l<s||s!==s)&&(s=l),s<0)?null:this.at(n>=0?n:s,e)}intersectsBox(t){return this.intersectBox(t,Qn)!==null}intersectTriangle(t,e,n,s,r){let a=this.origin,o=this.direction,l=o.x,c=o.y,h=o.z,u=t.x-a.x,d=t.y-a.y,m=t.z-a.z,g=e.x-a.x,x=e.y-a.y,f=e.z-a.z,p=n.x-a.x,b=n.y-a.y,T=n.z-a.z,S=Math.abs(l),R=Math.abs(c),E=Math.abs(h),v,M,O,D,U,H,Z,I,q,J,W,st;if(S>=R&&S>=E?(O=l,H=u,q=g,st=p,l>=0?(v=c,M=h,D=d,U=m,Z=x,I=f,J=b,W=T):(v=h,M=c,D=m,U=d,Z=f,I=x,J=T,W=b)):R>=E?(O=c,H=d,q=x,st=b,c>=0?(v=h,M=l,D=m,U=u,Z=f,I=g,J=T,W=p):(v=l,M=h,D=u,U=m,Z=g,I=f,J=p,W=T)):(O=h,H=m,q=f,st=T,h>=0?(v=l,M=c,D=u,U=d,Z=g,I=x,J=p,W=b):(v=c,M=l,D=d,U=u,Z=x,I=g,J=b,W=p)),O===0)return null;let Y=v/O,it=M/O,rt=1/O,St=D-Y*H,Ft=U-it*H,$=Z-Y*q,mt=I-it*q,Et=J-Y*st,Lt=W-it*st,ut=Et*mt-Lt*$,zt=St*Lt-Ft*Et,pe=$*Ft-mt*St;if(s){if(ut<0||zt<0||pe<0)return null}else if((ut<0||zt<0||pe<0)&&(ut>0||zt>0||pe>0))return null;let Ct=ut+zt+pe;if(Ct===0)return null;let Yt=rt*(ut*H+zt*q+pe*st);return(Ct>0?Yt<0:Yt>0)?null:this.at(Yt/Ct,r)}applyMatrix4(t){return this.origin.applyMatrix4(t),this.direction.transformDirection(t),this}equals(t){return t.origin.equals(this.origin)&&t.direction.equals(this.direction)}clone(){return new this.constructor().copy(this)}},_a=class extends si{constructor(t){super(),this.isMeshBasicMaterial=!0,this.type="MeshBasicMaterial",this.color=new Xt(16777215),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new ii,this.combine=Al,this.reflectivity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.color.copy(t.color),this.map=t.map,this.lightMap=t.lightMap,this.lightMapIntensity=t.lightMapIntensity,this.aoMap=t.aoMap,this.aoMapIntensity=t.aoMapIntensity,this.specularMap=t.specularMap,this.alphaMap=t.alphaMap,this.envMap=t.envMap,this.envMapRotation.copy(t.envMapRotation),this.combine=t.combine,this.reflectivity=t.reflectivity,this.refractionRatio=t.refractionRatio,this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this.wireframeLinecap=t.wireframeLinecap,this.wireframeLinejoin=t.wireframeLinejoin,this.fog=t.fog,this}},bh=new xe,Ni=new Di,Gr=new Li,Mh=new B,Hr=new B,Wr=new B,Xr=new B,hl=new B,qr=new B,Sh=new B,Yr=new B,Sn=class extends Ge{constructor(t=new mn,e=new _a){super(),this.isMesh=!0,this.type="Mesh",this.geometry=t,this.material=e,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.count=1,this.updateMorphTargets()}copy(t,e){return super.copy(t,e),t.morphTargetInfluences!==void 0?this.morphTargetInfluences=t.morphTargetInfluences.slice():this.morphTargetInfluences=void 0,t.morphTargetDictionary!==void 0?this.morphTargetDictionary=Object.assign({},t.morphTargetDictionary):this.morphTargetDictionary=void 0,this.material=Array.isArray(t.material)?t.material.slice():t.material,this.geometry=t.geometry,this}updateMorphTargets(){let e=this.geometry.morphAttributes,n=Object.keys(e);if(n.length>0){let s=e[n[0]];if(s!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let r=0,a=s.length;r<a;r++){let o=s[r].name||String(r);this.morphTargetInfluences.push(0),this.morphTargetDictionary[o]=r}}}}getVertexPosition(t,e){let n=this.geometry,s=n.attributes.position,r=n.morphAttributes.position,a=n.morphTargetsRelative;e.fromBufferAttribute(s,t);let o=this.morphTargetInfluences;if(r&&o){qr.set(0,0,0);for(let l=0,c=r.length;l<c;l++){let h=o[l],u=r[l];h!==0&&(hl.fromBufferAttribute(u,t),a?qr.addScaledVector(hl,h):qr.addScaledVector(hl.sub(e),h))}e.add(qr)}return e}intersectsFrustum(t){return t.intersectsObject(this)}raycast(t,e){let n=this.geometry,s=this.material,r=this.matrixWorld;s!==void 0&&(n.boundingSphere===null&&n.computeBoundingSphere(),Gr.copy(n.boundingSphere),Gr.applyMatrix4(r),Ni.copy(t.ray).recast(t.near),!(Gr.containsPoint(Ni.origin)===!1&&(Ni.intersectSphere(Gr,Mh)===null||Ni.origin.distanceToSquared(Mh)>(t.far-t.near)**2))&&(bh.copy(r).invert(),Ni.copy(t.ray).applyMatrix4(bh),!(n.boundingBox!==null&&Ni.intersectsBox(n.boundingBox)===!1)&&this._computeIntersections(t,e,Ni)))}_computeIntersections(t,e,n){let s,r=this.geometry,a=this.material,o=r.index,l=r.attributes.position,c=r.attributes.uv,h=r.attributes.uv1,u=r.attributes.normal,d=r.groups,m=r.drawRange;if(o!==null)if(Array.isArray(a))for(let g=0,x=d.length;g<x;g++){let f=d[g],p=a[f.materialIndex],b=Math.max(f.start,m.start),T=Math.min(o.count,Math.min(f.start+f.count,m.start+m.count));for(let S=b,R=T;S<R;S+=3){let E=o.getX(S),v=o.getX(S+1),M=o.getX(S+2);s=Zr(this,p,t,n,c,h,u,E,v,M),s&&(s.faceIndex=Math.floor(S/3),s.face.materialIndex=f.materialIndex,e.push(s))}}else{let g=Math.max(0,m.start),x=Math.min(o.count,m.start+m.count);for(let f=g,p=x;f<p;f+=3){let b=o.getX(f),T=o.getX(f+1),S=o.getX(f+2);s=Zr(this,a,t,n,c,h,u,b,T,S),s&&(s.faceIndex=Math.floor(f/3),e.push(s))}}else if(l!==void 0)if(Array.isArray(a))for(let g=0,x=d.length;g<x;g++){let f=d[g],p=a[f.materialIndex],b=Math.max(f.start,m.start),T=Math.min(l.count,Math.min(f.start+f.count,m.start+m.count));for(let S=b,R=T;S<R;S+=3){let E=S,v=S+1,M=S+2;s=Zr(this,p,t,n,c,h,u,E,v,M),s&&(s.faceIndex=Math.floor(S/3),s.face.materialIndex=f.materialIndex,e.push(s))}}else{let g=Math.max(0,m.start),x=Math.min(l.count,m.start+m.count);for(let f=g,p=x;f<p;f+=3){let b=f,T=f+1,S=f+2;s=Zr(this,a,t,n,c,h,u,b,T,S),s&&(s.faceIndex=Math.floor(f/3),e.push(s))}}}};function mp(i,t,e,n,s,r,a,o){let l;if(t.side===en?l=n.intersectTriangle(a,r,s,!0,o):l=n.intersectTriangle(s,r,a,t.side===wi,o),l===null)return null;Yr.copy(o),Yr.applyMatrix4(i.matrixWorld);let c=e.ray.origin.distanceTo(Yr);return c<e.near||c>e.far?null:{distance:c,point:Yr.clone(),object:i}}function Zr(i,t,e,n,s,r,a,o,l,c){i.getVertexPosition(o,Hr),i.getVertexPosition(l,Wr),i.getVertexPosition(c,Xr);let h=mp(i,t,e,n,Hr,Wr,Xr,Sh);if(h){let u=new B;ti.getBarycoord(Sh,Hr,Wr,Xr,u),s&&(h.uv=ti.getInterpolatedAttribute(s,o,l,c,u,new Gt)),r&&(h.uv1=ti.getInterpolatedAttribute(r,o,l,c,u,new Gt)),a&&(h.normal=ti.getInterpolatedAttribute(a,o,l,c,u,new B),h.normal.dot(n.direction)>0&&h.normal.multiplyScalar(-1));let d={a:o,b:l,c,normal:new B,materialIndex:0};ti.getNormal(Hr,Wr,Xr,d.normal),h.face=d,h.barycoord=u}return h}var ya=class extends an{constructor(t=null,e=1,n=1,s,r,a,o,l,c=Be,h=Be,u,d){super(null,a,o,l,c,h,s,r,u,d),this.isDataTexture=!0,this.image={data:t,width:e,height:n},this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}};var Ii=new Li,gp=new Gt(.5,.5),Jr=new B,xi=class{constructor(t=new je,e=new je,n=new je,s=new je,r=new je,a=new je){this.planes=[t,e,n,s,r,a]}set(t,e,n,s,r,a){let o=this.planes;return o[0].copy(t),o[1].copy(e),o[2].copy(n),o[3].copy(s),o[4].copy(r),o[5].copy(a),this}copy(t){let e=this.planes;for(let n=0;n<6;n++)e[n].copy(t.planes[n]);return this}setFromProjectionMatrix(t,e=Mn,n=!1){let s=this.planes,r=t.elements,a=r[0],o=r[1],l=r[2],c=r[3],h=r[4],u=r[5],d=r[6],m=r[7],g=r[8],x=r[9],f=r[10],p=r[11],b=r[12],T=r[13],S=r[14],R=r[15];if(s[0].setComponents(c-a,m-h,p-g,R-b).normalize(),s[1].setComponents(c+a,m+h,p+g,R+b).normalize(),s[2].setComponents(c+o,m+u,p+x,R+T).normalize(),s[3].setComponents(c-o,m-u,p-x,R-T).normalize(),n)s[4].setComponents(l,d,f,S).normalize(),s[5].setComponents(c-l,m-d,p-f,R-S).normalize();else if(s[4].setComponents(c-l,m-d,p-f,R-S).normalize(),e===Mn)s[5].setComponents(c+l,m+d,p+f,R+S).normalize();else if(e===us)s[5].setComponents(l,d,f,S).normalize();else throw new Error("THREE.Frustum.setFromProjectionMatrix(): Invalid coordinate system: "+e);return this}intersectsObject(t){if(t.boundingSphere!==void 0)t.boundingSphere===null&&t.computeBoundingSphere(),Ii.copy(t.boundingSphere).applyMatrix4(t.matrixWorld);else{let e=t.geometry;e.boundingSphere===null&&e.computeBoundingSphere(),Ii.copy(e.boundingSphere).applyMatrix4(t.matrixWorld)}return this.intersectsSphere(Ii)}intersectsSprite(t){Ii.center.set(0,0,0);let e=gp.distanceTo(t.center);return Ii.radius=.7071067811865476+e,Ii.applyMatrix4(t.matrixWorld),this.intersectsSphere(Ii)}intersectsSphere(t){let e=this.planes,n=t.center,s=-t.radius;for(let r=0;r<6;r++)if(e[r].distanceToPoint(n)<s)return!1;return!0}intersectsBox(t){let e=this.planes;for(let n=0;n<6;n++){let s=e[n];if(Jr.x=s.normal.x>0?t.max.x:t.min.x,Jr.y=s.normal.y>0?t.max.y:t.min.y,Jr.z=s.normal.z>0?t.max.z:t.min.z,s.distanceToPoint(Jr)<0)return!1}return!0}containsPoint(t){let e=this.planes;for(let n=0;n<6;n++)if(e[n].distanceToPoint(t)<0)return!1;return!0}clone(){return new this.constructor().copy(this)}},wh=new xe,ba=class i{constructor(){this.coordinateSystem=Mn,this._frustums=[],this._count=0}setFromArrayCamera(t){let e=t.cameras,n=this._frustums;for(let s=0;s<e.length;s++){let r=e[s];wh.multiplyMatrices(r.projectionMatrix,r.matrixWorldInverse),n[s]===void 0&&(n[s]=new xi),n[s].setFromProjectionMatrix(wh,r.coordinateSystem,r.reversedDepth)}return this._count=e.length,this}getFrustum(t){return this._frustums[t]}intersectsObject(t){let e=this._frustums;for(let n=0;n<this._count;n++)if(e[n].intersectsObject(t))return!0;return!1}intersectsSprite(t){let e=this._frustums;for(let n=0;n<this._count;n++)if(e[n].intersectsSprite(t))return!0;return!1}intersectsSphere(t){let e=this._frustums;for(let n=0;n<this._count;n++)if(e[n].intersectsSphere(t))return!0;return!1}intersectsBox(t){let e=this._frustums;for(let n=0;n<this._count;n++)if(e[n].intersectsBox(t))return!0;return!1}containsPoint(t){let e=this._frustums;for(let n=0;n<this._count;n++)if(e[n].containsPoint(t))return!0;return!1}copy(t){this.coordinateSystem=t.coordinateSystem;let e=this._frustums,n=t._frustums;for(let s=0;s<t._count;s++)e[s]===void 0&&(e[s]=new xi),e[s].copy(n[s]);return this._count=t._count,this}clone(){return new i().copy(this)}};var Ui=class extends si{constructor(t){super(),this.isLineBasicMaterial=!0,this.type="LineBasicMaterial",this.color=new Xt(16777215),this.map=null,this.linewidth=1,this.linecap="round",this.linejoin="round",this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.color.copy(t.color),this.map=t.map,this.linewidth=t.linewidth,this.linecap=t.linecap,this.linejoin=t.linejoin,this.fog=t.fog,this}},Ma=new B,Sa=new B,Th=new xe,ks=new Di,Kr=new Li,ul=new B,Eh=new B,wa=class extends Ge{constructor(t=new mn,e=new Ui){super(),this.isLine=!0,this.type="Line",this.geometry=t,this.material=e,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.updateMorphTargets()}copy(t,e){return super.copy(t,e),t.morphTargetInfluences!==void 0?this.morphTargetInfluences=t.morphTargetInfluences.slice():this.morphTargetInfluences=void 0,t.morphTargetDictionary!==void 0?this.morphTargetDictionary=Object.assign({},t.morphTargetDictionary):this.morphTargetDictionary=void 0,this.material=Array.isArray(t.material)?t.material.slice():t.material,this.geometry=t.geometry,this}computeLineDistances(){let t=this.geometry;if(t.index===null){let e=t.attributes.position,n=[0];for(let s=1,r=e.count;s<r;s++)Ma.fromBufferAttribute(e,s-1),Sa.fromBufferAttribute(e,s),n[s]=n[s-1],n[s]+=Ma.distanceTo(Sa);t.setAttribute("lineDistance",new Ve(n,1))}else Bt("Line.computeLineDistances(): Computation only possible with non-indexed BufferGeometry.");return this}intersectsFrustum(t){return t.intersectsObject(this)}raycast(t,e){let n=this.geometry,s=this.matrixWorld,r=t.params.Line.threshold,a=n.drawRange;if(n.boundingSphere===null&&n.computeBoundingSphere(),Kr.copy(n.boundingSphere),Kr.applyMatrix4(s),Kr.radius+=r,t.ray.intersectsSphere(Kr)===!1)return;Th.copy(s).invert(),ks.copy(t.ray).applyMatrix4(Th);let o=r/((this.scale.x+this.scale.y+this.scale.z)/3),l=o*o,c=this.isLineSegments?2:1,h=n.index,d=n.attributes.position;if(h!==null){let m=Math.max(0,a.start),g=Math.min(h.count,a.start+a.count);for(let x=m,f=g-1;x<f;x+=c){let p=h.getX(x),b=h.getX(x+1),T=$r(this,t,ks,l,p,b,x);T&&e.push(T)}if(this.isLineLoop){let x=h.getX(g-1),f=h.getX(m),p=$r(this,t,ks,l,x,f,g-1);p&&e.push(p)}}else{let m=Math.max(0,a.start),g=Math.min(d.count,a.start+a.count);for(let x=m,f=g-1;x<f;x+=c){let p=$r(this,t,ks,l,x,x+1,x);p&&e.push(p)}if(this.isLineLoop){let x=$r(this,t,ks,l,g-1,m,g-1);x&&e.push(x)}}}updateMorphTargets(){let e=this.geometry.morphAttributes,n=Object.keys(e);if(n.length>0){let s=e[n[0]];if(s!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let r=0,a=s.length;r<a;r++){let o=s[r].name||String(r);this.morphTargetInfluences.push(0),this.morphTargetDictionary[o]=r}}}}};function $r(i,t,e,n,s,r,a){let o=i.geometry.attributes.position;if(Ma.fromBufferAttribute(o,s),Sa.fromBufferAttribute(o,r),e.distanceSqToSegment(Ma,Sa,ul,Eh)>n)return;ul.applyMatrix4(i.matrixWorld);let c=t.ray.origin.distanceTo(ul);if(!(c<t.near||c>t.far))return{distance:c,point:Eh.clone().applyMatrix4(i.matrixWorld),index:a,face:null,faceIndex:null,barycoord:null,object:i}}var Ah=new B,Ch=new B,gs=class extends wa{constructor(t,e){super(t,e),this.isLineSegments=!0,this.type="LineSegments"}computeLineDistances(){let t=this.geometry;if(t.index===null){let e=t.attributes.position,n=[];for(let s=0,r=e.count;s<r;s+=2)Ah.fromBufferAttribute(e,s),Ch.fromBufferAttribute(e,s+1),n[s]=s===0?0:n[s-1],n[s+1]=n[s]+Ah.distanceTo(Ch);t.setAttribute("lineDistance",new Ve(n,1))}else Bt("LineSegments.computeLineDistances(): Computation only possible with non-indexed BufferGeometry.");return this}};var $s=class extends an{constructor(t=[],e=ki,n,s,r,a,o,l,c,h){super(t,e,n,s,r,a,o,l,c,h),this.isCubeTexture=!0,this.flipY=!1}get images(){return this.image}set images(t){this.image=t}};var ri=class extends an{constructor(t,e,n=Nn,s,r,a,o=Be,l=Be,c,h=ni,u=1){if(h!==ni&&h!==oi)throw new Error("THREE.DepthTexture: format must be either THREE.DepthFormat or THREE.DepthStencilFormat");let d={width:t,height:e,depth:u};super(d,s,r,a,o,l,h,n,c),this.isDepthTexture=!0,this.flipY=!1,this.generateMipmaps=!1,this.compareFunction=null}copy(t){return super.copy(t),this.source=new ps(Object.assign({},t.image)),this.compareFunction=t.compareFunction,this}toJSON(t){let e=super.toJSON(t);return e.compareFunction=this.compareFunction,e}},js=class extends ri{constructor(t,e=Nn,n=ki,s,r,a=Be,o=Be,l,c=ni){let h={width:t,height:t,depth:1},u=[h,h,h,h,h,h];super(t,t,e,n,s,r,a,o,l,c),this.image=u,this.isCubeDepthTexture=!0,this.isCubeTexture=!0}get images(){return this.image}set images(t){this.image=t}},Qs=class extends an{constructor(t=null){super(),this.sourceTexture=t,this.isExternalTexture=!0}copy(t){return super.copy(t),this.sourceTexture=t.sourceTexture,this}},vs=class i extends mn{constructor(t=1,e=1,n=1,s=1,r=1,a=1){super(),this.type="BoxGeometry",this.parameters={width:t,height:e,depth:n,widthSegments:s,heightSegments:r,depthSegments:a};let o=this;s=Math.floor(s),r=Math.floor(r),a=Math.floor(a);let l=[],c=[],h=[],u=[],d=0,m=0;g("z","y","x",-1,-1,n,e,t,a,r,0),g("z","y","x",1,-1,n,e,-t,a,r,1),g("x","z","y",1,1,t,n,e,s,a,2),g("x","z","y",1,-1,t,n,-e,s,a,3),g("x","y","z",1,-1,t,e,n,s,r,4),g("x","y","z",-1,-1,t,e,-n,s,r,5),this.setIndex(l),this.setAttribute("position",new Ve(c,3)),this.setAttribute("normal",new Ve(h,3)),this.setAttribute("uv",new Ve(u,2));function g(x,f,p,b,T,S,R,E,v,M,O){let D=S/v,U=R/M,H=S/2,Z=R/2,I=E/2,q=v+1,J=M+1,W=0,st=0,Y=new B;for(let it=0;it<J;it++){let rt=it*U-Z;for(let St=0;St<q;St++){let Ft=St*D-H;Y[x]=Ft*b,Y[f]=rt*T,Y[p]=I,c.push(Y.x,Y.y,Y.z),Y[x]=0,Y[f]=0,Y[p]=E>0?1:-1,h.push(Y.x,Y.y,Y.z),u.push(St/v),u.push(1-it/M),W+=1}}for(let it=0;it<M;it++)for(let rt=0;rt<v;rt++){let St=d+rt+q*it,Ft=d+rt+q*(it+1),$=d+(rt+1)+q*(it+1),mt=d+(rt+1)+q*it;l.push(St,Ft,mt),l.push(Ft,$,mt),st+=6}o.addGroup(m,st,O),m+=st,d+=W}}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new i(t.width,t.height,t.depth,t.widthSegments,t.heightSegments,t.depthSegments)}};var jr=new B,Qr=new B,dl=new B,ta=new ti,tr=class extends mn{constructor(t=null,e=1){if(super(),this.type="EdgesGeometry",this.parameters={geometry:t,thresholdAngle:e},t!==null){let s=Math.pow(10,4),r=Math.cos(ls*e),a=t.getIndex(),o=t.getAttribute("position"),l=a?a.count:o.count,c=[0,0,0],h=["a","b","c"],u=new Array(3),d=new Map,m=[];for(let g=0;g<l;g+=3){a?(c[0]=a.getX(g),c[1]=a.getX(g+1),c[2]=a.getX(g+2)):(c[0]=g,c[1]=g+1,c[2]=g+2);let{a:x,b:f,c:p}=ta;if(x.fromBufferAttribute(o,c[0]),f.fromBufferAttribute(o,c[1]),p.fromBufferAttribute(o,c[2]),ta.getNormal(dl),u[0]=`${Math.round(x.x*s)},${Math.round(x.y*s)},${Math.round(x.z*s)}`,u[1]=`${Math.round(f.x*s)},${Math.round(f.y*s)},${Math.round(f.z*s)}`,u[2]=`${Math.round(p.x*s)},${Math.round(p.y*s)},${Math.round(p.z*s)}`,!(u[0]===u[1]||u[1]===u[2]||u[2]===u[0]))for(let b=0;b<3;b++){let T=(b+1)%3,S=u[b],R=u[T],E=ta[h[b]],v=ta[h[T]],M=`${S}_${R}`,O=`${R}_${S}`,D=d.get(O);D?(dl.dot(D.normal)<=r&&(m.push(E.x,E.y,E.z),m.push(v.x,v.y,v.z)),d.set(O,null)):d.has(M)||d.set(M,{index0:c[b],index1:c[T],normal:dl.clone()})}}for(let g of d.values())if(g){let{index0:x,index1:f}=g;jr.fromBufferAttribute(o,x),Qr.fromBufferAttribute(o,f),m.push(jr.x,jr.y,jr.z),m.push(Qr.x,Qr.y,Qr.z)}this.setAttribute("position",new Ve(m,3))}}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}};var er=class i extends mn{constructor(t=1,e=1,n=1,s=1){super(),this.type="PlaneGeometry",this.parameters={width:t,height:e,widthSegments:n,heightSegments:s};let r=t/2,a=e/2,o=Math.floor(n),l=Math.floor(s),c=o+1,h=l+1,u=t/o,d=e/l,m=[],g=[],x=[],f=[];for(let p=0;p<h;p++){let b=p*d-a;for(let T=0;T<c;T++){let S=T*u-r;g.push(S,-b,0),x.push(0,0,1),f.push(T/o),f.push(1-p/l)}}for(let p=0;p<l;p++)for(let b=0;b<o;b++){let T=b+c*p,S=b+c*(p+1),R=b+1+c*(p+1),E=b+1+c*p;m.push(T,S,E),m.push(S,R,E)}this.setIndex(m),this.setAttribute("position",new Ve(g,3)),this.setAttribute("normal",new Ve(x,3)),this.setAttribute("uv",new Ve(f,2))}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new i(t.width,t.height,t.widthSegments,t.heightSegments)}};function Vi(i){let t={};for(let e in i){t[e]={};for(let n in i[e]){let s=i[e][n];if(Rh(s))s.isRenderTargetTexture?(Bt("UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms()."),t[e][n]=null):t[e][n]=s.clone();else if(Array.isArray(s))if(Rh(s[0])){let r=[];for(let a=0,o=s.length;a<o;a++)r[a]=s[a].clone();t[e][n]=r}else t[e][n]=s.slice();else t[e][n]=s}}return t}function Ye(i){let t={};for(let e=0;e<i.length;e++){let n=Vi(i[e]);for(let s in n)t[s]=n[s]}return t}function Rh(i){return i&&(i.isColor||i.isMatrix3||i.isMatrix4||i.isVector2||i.isVector3||i.isVector4||i.isTexture||i.isQuaternion)}function vp(i){let t=[];for(let e=0;e<i.length;e++)t.push(i[e].clone());return t}function jl(i){let t=i.getRenderTarget();return t===null?i.outputColorSpace:t.isXRRenderTarget===!0?t.texture.colorSpace:ie.workingColorSpace}var Mu={clone:Vi,merge:Ye},xp=`void main() {
	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}`,_p=`void main() {
	gl_FragColor = vec4( 1.0, 0.0, 0.0, 1.0 );
}`,kn=class extends si{constructor(t){super(),this.isShaderMaterial=!0,this.type="ShaderMaterial",this.defines={},this.uniforms={},this.uniformsGroups=[],this.vertexShader=xp,this.fragmentShader=_p,this.linewidth=1,this.wireframe=!1,this.wireframeLinewidth=1,this.fog=!1,this.lights=!1,this.clipping=!1,this.forceSinglePass=!0,this.extensions={clipCullDistance:!1,multiDraw:!1},this.defaultAttributeValues={color:[1,1,1],uv:[0,0],uv1:[0,0]},this.index0AttributeName=void 0,this.uniformsNeedUpdate=!1,this.glslVersion=null,t!==void 0&&this.setValues(t)}copy(t){return super.copy(t),this.fragmentShader=t.fragmentShader,this.vertexShader=t.vertexShader,this.uniforms=Vi(t.uniforms),this.uniformsGroups=vp(t.uniformsGroups),this.defines=Object.assign({},t.defines),this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this.fog=t.fog,this.lights=t.lights,this.clipping=t.clipping,this.extensions=Object.assign({},t.extensions),this.glslVersion=t.glslVersion,this.defaultAttributeValues=Object.assign({},t.defaultAttributeValues),this.index0AttributeName=t.index0AttributeName,this.uniformsNeedUpdate=t.uniformsNeedUpdate,this}toJSON(t){let e=super.toJSON(t);e.glslVersion=this.glslVersion,e.uniforms={};for(let s in this.uniforms){let a=this.uniforms[s].value;a&&a.isTexture?e.uniforms[s]={type:"t",value:a.toJSON(t).uuid}:a&&a.isColor?e.uniforms[s]={type:"c",value:a.getHex()}:a&&a.isVector2?e.uniforms[s]={type:"v2",value:a.toArray()}:a&&a.isVector3?e.uniforms[s]={type:"v3",value:a.toArray()}:a&&a.isVector4?e.uniforms[s]={type:"v4",value:a.toArray()}:a&&a.isMatrix3?e.uniforms[s]={type:"m3",value:a.toArray()}:a&&a.isMatrix4?e.uniforms[s]={type:"m4",value:a.toArray()}:e.uniforms[s]={value:a}}Object.keys(this.defines).length>0&&(e.defines=this.defines),e.vertexShader=this.vertexShader,e.fragmentShader=this.fragmentShader,e.lights=this.lights,e.clipping=this.clipping;let n={};for(let s in this.extensions)this.extensions[s]===!0&&(n[s]=!0);return Object.keys(n).length>0&&(e.extensions=n),e}fromJSON(t,e){if(super.fromJSON(t,e),t.uniforms!==void 0)for(let n in t.uniforms){let s=t.uniforms[n];switch(this.uniforms[n]={},s.type){case"t":this.uniforms[n].value=e[s.value]||null;break;case"c":this.uniforms[n].value=new Xt().setHex(s.value);break;case"v2":this.uniforms[n].value=new Gt().fromArray(s.value);break;case"v3":this.uniforms[n].value=new B().fromArray(s.value);break;case"v4":this.uniforms[n].value=new Se().fromArray(s.value);break;case"m3":this.uniforms[n].value=new Ht().fromArray(s.value);break;case"m4":this.uniforms[n].value=new xe().fromArray(s.value);break;default:this.uniforms[n].value=s.value}}if(t.defines!==void 0&&(this.defines=t.defines),t.vertexShader!==void 0&&(this.vertexShader=t.vertexShader),t.fragmentShader!==void 0&&(this.fragmentShader=t.fragmentShader),t.glslVersion!==void 0&&(this.glslVersion=t.glslVersion),t.extensions!==void 0)for(let n in t.extensions)this.extensions[n]=t.extensions[n];return t.lights!==void 0&&(this.lights=t.lights),t.clipping!==void 0&&(this.clipping=t.clipping),this}},Ta=class extends kn{constructor(t){super(t),this.isRawShaderMaterial=!0,this.type="RawShaderMaterial"}},nr=class extends si{constructor(t){super(),this.isMeshStandardMaterial=!0,this.type="MeshStandardMaterial",this.defines={STANDARD:""},this.color=new Xt(16777215),this.roughness=1,this.metalness=0,this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.emissive=new Xt(0),this.emissiveIntensity=1,this.emissiveMap=null,this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=Eo,this.normalScale=new Gt(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.roughnessMap=null,this.metalnessMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new ii,this.envMapIntensity=1,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.flatShading=!1,this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.defines={STANDARD:""},this.color.copy(t.color),this.roughness=t.roughness,this.metalness=t.metalness,this.map=t.map,this.lightMap=t.lightMap,this.lightMapIntensity=t.lightMapIntensity,this.aoMap=t.aoMap,this.aoMapIntensity=t.aoMapIntensity,this.emissive.copy(t.emissive),this.emissiveMap=t.emissiveMap,this.emissiveIntensity=t.emissiveIntensity,this.bumpMap=t.bumpMap,this.bumpScale=t.bumpScale,this.normalMap=t.normalMap,this.normalMapType=t.normalMapType,this.normalScale.copy(t.normalScale),this.displacementMap=t.displacementMap,this.displacementScale=t.displacementScale,this.displacementBias=t.displacementBias,this.roughnessMap=t.roughnessMap,this.metalnessMap=t.metalnessMap,this.alphaMap=t.alphaMap,this.envMap=t.envMap,this.envMapRotation.copy(t.envMapRotation),this.envMapIntensity=t.envMapIntensity,this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this.wireframeLinecap=t.wireframeLinecap,this.wireframeLinejoin=t.wireframeLinejoin,this.flatShading=t.flatShading,this.fog=t.fog,this}};var Ea=class extends si{constructor(t){super(),this.isMeshDepthMaterial=!0,this.type="MeshDepthMaterial",this.depthPacking=au,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.wireframe=!1,this.wireframeLinewidth=1,this.setValues(t)}copy(t){return super.copy(t),this.depthPacking=t.depthPacking,this.map=t.map,this.alphaMap=t.alphaMap,this.displacementMap=t.displacementMap,this.displacementScale=t.displacementScale,this.displacementBias=t.displacementBias,this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this}},Aa=class extends si{constructor(t){super(),this.isMeshDistanceMaterial=!0,this.type="MeshDistanceMaterial",this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.setValues(t)}copy(t){return super.copy(t),this.map=t.map,this.alphaMap=t.alphaMap,this.displacementMap=t.displacementMap,this.displacementScale=t.displacementScale,this.displacementBias=t.displacementBias,this}};function rs(i,t){return!i||i.constructor===t?i:typeof t.BYTES_PER_ELEMENT=="number"?new t(i):Array.prototype.slice.call(i)}function ea(i){return i!==void 0&&i.inTangents!==void 0&&i.outTangents!==void 0}var _i=class{constructor(t,e,n,s){this.parameterPositions=t,this._cachedIndex=0,this.resultBuffer=s!==void 0?s:new e.constructor(n),this.sampleValues=e,this.valueSize=n,this.settings=null,this.DefaultSettings_={}}evaluate(t){let e=this.parameterPositions,n=this._cachedIndex,s=e[n],r=e[n-1];n:{t:{let a;e:{i:if(!(t<s)){for(let o=n+2;;){if(s===void 0){if(t<r)break i;return n=e.length,this._cachedIndex=n,this.copySampleValue_(n-1)}if(n===o)break;if(r=s,s=e[++n],t<s)break t}a=e.length;break e}if(!(t>=r)){let o=e[1];t<o&&(n=2,r=o);for(let l=n-2;;){if(r===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(n===l)break;if(s=r,r=e[--n-1],t>=r)break t}a=n,n=0;break e}break n}for(;n<a;){let o=n+a>>>1;t<e[o]?a=o:n=o+1}if(s=e[n],r=e[n-1],r===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(s===void 0)return n=e.length,this._cachedIndex=n,this.copySampleValue_(n-1)}this._cachedIndex=n,this.intervalChanged_(n,r,s)}return this.interpolate_(n,r,t,s)}getSettings_(){return this.settings||this.DefaultSettings_}copySampleValue_(t){let e=this.resultBuffer,n=this.sampleValues,s=this.valueSize,r=t*s;for(let a=0;a!==s;++a)e[a]=n[r+a];return e}interpolate_(){throw new Error("THREE.Interpolant: Call to abstract method.")}intervalChanged_(){}},Ca=class extends _i{constructor(t,e,n,s){super(t,e,n,s),this._weightPrev=-0,this._offsetPrev=-0,this._weightNext=-0,this._offsetNext=-0,this.DefaultSettings_={endingStart:ml,endingEnd:ml}}intervalChanged_(t,e,n){let s=this.parameterPositions,r=t-2,a=t+1,o=s[r],l=s[a];if(o===void 0)switch(this.getSettings_().endingStart){case gl:r=t,o=2*e-n;break;case vl:r=s.length-2,o=e+s[r]-s[r+1];break;default:r=t,o=n}if(l===void 0)switch(this.getSettings_().endingEnd){case gl:a=t,l=2*n-e;break;case vl:a=1,l=n+s[1]-s[0];break;default:a=t-1,l=e}let c=(n-e)*.5,h=this.valueSize;this._weightPrev=c/(e-o),this._weightNext=c/(l-n),this._offsetPrev=r*h,this._offsetNext=a*h}interpolate_(t,e,n,s){let r=this.resultBuffer,a=this.sampleValues,o=this.valueSize,l=t*o,c=l-o,h=this._offsetPrev,u=this._offsetNext,d=this._weightPrev,m=this._weightNext,g=(n-e)/(s-e),x=g*g,f=x*g,p=-d*f+2*d*x-d*g,b=(1+d)*f+(-1.5-2*d)*x+(-.5+d)*g+1,T=(-1-m)*f+(1.5+m)*x+.5*g,S=m*f-m*x;for(let R=0;R!==o;++R)r[R]=p*a[h+R]+b*a[c+R]+T*a[l+R]+S*a[u+R];return r}},Ra=class extends _i{constructor(t,e,n,s){super(t,e,n,s)}interpolate_(t,e,n,s){let r=this.resultBuffer,a=this.sampleValues,o=this.valueSize,l=t*o,c=l-o,h=(n-e)/(s-e),u=1-h;for(let d=0;d!==o;++d)r[d]=a[c+d]*u+a[l+d]*h;return r}},Pa=class extends _i{constructor(t,e,n,s){super(t,e,n,s)}interpolate_(t){return this.copySampleValue_(t-1)}},Na=class extends _i{interpolate_(t,e,n,s){let r=this.resultBuffer,a=this.sampleValues,o=this.valueSize,l=t*o,c=l-o,h=this.inTangents,u=this.outTangents;if(!h||!u){let g=(n-e)/(s-e),x=1-g;for(let f=0;f!==o;++f)r[f]=a[c+f]*x+a[l+f]*g;return r}let d=o*2,m=t-1;for(let g=0;g!==o;++g){let x=a[c+g],f=a[l+g],p=m*d+g*2,b=u[p],T=u[p+1],S=t*d+g*2,R=h[S],E=h[S+1],v=bp(n,e,b,R,s);r[g]=Su(v,x,T,E,f)}return r}};function Su(i,t,e,n,s){let r=1-i;return r*r*r*t+3*r*r*i*e+3*r*i*i*n+i*i*i*s}function yp(i,t,e,n,s){let r=1-i;return 3*r*r*(e-t)+6*r*i*(n-e)+3*i*i*(s-n)}function bp(i,t,e,n,s){let r=(i-t)/(s-t);for(let a=0;a<8;a++){let o=Su(r,t,e,n,s)-i;if(Math.abs(o)<1e-10)break;let l=yp(r,t,e,n,s);if(Math.abs(l)<1e-10)break;r=Math.max(0,Math.min(1,r-o/l))}return r}var gn=class{constructor(t,e,n,s){if(t===void 0)throw new Error("THREE.KeyframeTrack: track name is undefined");if(e===void 0||e.length===0)throw new Error("THREE.KeyframeTrack: no keyframes in track named "+t);this.name=t,this.times=rs(e,this.TimeBufferType),this.values=rs(n,this.ValueBufferType),this.setInterpolation(s||this.DefaultInterpolation)}static toJSON(t){let e=t.constructor,n;if(e.toJSON!==this.toJSON)n=e.toJSON(t);else{n={name:t.name,times:rs(t.times,Array),values:rs(t.values,Array)};let s=t.getInterpolation();s!==t.DefaultInterpolation&&(n.interpolation=s),ea(t.settings)&&(n.settings={inTangents:rs(t.settings.inTangents,Array),outTangents:rs(t.settings.outTangents,Array)})}return n.type=t.ValueTypeName,n}InterpolantFactoryMethodDiscrete(t){return new Pa(this.times,this.values,this.getValueSize(),t)}InterpolantFactoryMethodLinear(t){return new Ra(this.times,this.values,this.getValueSize(),t)}InterpolantFactoryMethodSmooth(t){return new Ca(this.times,this.values,this.getValueSize(),t)}InterpolantFactoryMethodBezier(t){let e=new Na(this.times,this.values,this.getValueSize(),t);return this.settings&&(e.inTangents=this.settings.inTangents,e.outTangents=this.settings.outTangents),e}setInterpolation(t){let e;switch(t){case Gs:e=this.InterpolantFactoryMethodDiscrete;break;case ma:e=this.InterpolantFactoryMethodLinear;break;case sa:e=this.InterpolantFactoryMethodSmooth;break;case pl:e=this.InterpolantFactoryMethodBezier;break}if(e===void 0){let n="unsupported interpolation for "+this.ValueTypeName+" keyframe track named "+this.name;if(this.createInterpolant===void 0)if(t!==this.DefaultInterpolation)this.setInterpolation(this.DefaultInterpolation);else throw new Error(n);return Bt("KeyframeTrack:",n),this}return this.createInterpolant=e,this}getInterpolation(){switch(this.createInterpolant){case this.InterpolantFactoryMethodDiscrete:return Gs;case this.InterpolantFactoryMethodLinear:return ma;case this.InterpolantFactoryMethodSmooth:return sa;case this.InterpolantFactoryMethodBezier:return pl}}getValueSize(){return this.values.length/this.times.length}shift(t){if(t!==0){let e=this.times;for(let n=0,s=e.length;n!==s;++n)e[n]+=t;ea(this.settings)&&(Ph(this.settings.inTangents,t),Ph(this.settings.outTangents,t))}return this}scale(t){if(t!==1){let e=this.times;for(let n=0,s=e.length;n!==s;++n)e[n]*=t;ea(this.settings)&&(Nh(this.settings.inTangents,t),Nh(this.settings.outTangents,t))}return this}trim(t,e){let n=this.times,s=n.length,r=0,a=s-1;for(;r!==s&&n[r]<t;)++r;for(;a!==-1&&n[a]>e;)--a;if(++a,r!==0||a!==s){r>=a&&(a=Math.max(a,1),r=a-1);let o=this.getValueSize();this.times=n.slice(r,a),this.values=this.values.slice(r*o,a*o)}return this}validate(){let t=!0,e=this.getValueSize();e-Math.floor(e)!==0&&(Vt("KeyframeTrack: Invalid value size in track.",this),t=!1);let n=this.times,s=this.values,r=n.length;r===0&&(Vt("KeyframeTrack: Track is empty.",this),t=!1);let a=null;for(let o=0;o!==r;o++){let l=n[o];if(typeof l=="number"&&isNaN(l)){Vt("KeyframeTrack: Time is not a valid number.",this,o,l),t=!1;break}if(a!==null&&a>l){Vt("KeyframeTrack: Out of order keys.",this,o,l,a),t=!1;break}a=l}if(s!==void 0&&Of(s))for(let o=0,l=s.length;o!==l;++o){let c=s[o];if(isNaN(c)){Vt("KeyframeTrack: Value is not a valid number.",this,o,c),t=!1;break}}return t}optimize(){let t=this.times.slice(),e=this.values.slice(),n=this.getValueSize(),s=this.getInterpolation()===sa,r=t.length-1,a=1;for(let o=1;o<r;++o){let l=!1,c=t[o],h=t[o+1];if(c!==h&&(o!==1||c!==t[0]))if(s)l=!0;else{let u=o*n,d=u-n,m=u+n;for(let g=0;g!==n;++g){let x=e[u+g];if(x!==e[d+g]||x!==e[m+g]){l=!0;break}}}if(l){if(o!==a){t[a]=t[o];let u=o*n,d=a*n;for(let m=0;m!==n;++m)e[d+m]=e[u+m]}++a}}if(r>0){t[a]=t[r];for(let o=r*n,l=a*n,c=0;c!==n;++c)e[l+c]=e[o+c];++a}return a!==t.length?(this.times=t.slice(0,a),this.values=e.slice(0,a*n)):(this.times=t,this.values=e),this}clone(){let t=this.times.slice(),e=this.values.slice(),n=this.constructor,s=new n(this.name,t,e);return s.createInterpolant=this.createInterpolant,ea(this.settings)&&(s.settings={inTangents:this.settings.inTangents.slice(),outTangents:this.settings.outTangents.slice()}),s}};function Ph(i,t){for(let e=0,n=i.length;e!==n;e+=2)i[e]+=t}function Nh(i,t){for(let e=0,n=i.length;e!==n;e+=2)i[e]*=t}gn.prototype.ValueTypeName="";gn.prototype.TimeBufferType=Float32Array;gn.prototype.ValueBufferType=Float32Array;gn.prototype.DefaultInterpolation=ma;var yi=class extends gn{constructor(t,e,n){super(t,e,n)}};yi.prototype.ValueTypeName="bool";yi.prototype.ValueBufferType=Array;yi.prototype.DefaultInterpolation=Gs;yi.prototype.InterpolantFactoryMethodLinear=void 0;yi.prototype.InterpolantFactoryMethodSmooth=void 0;var Ia=class extends gn{constructor(t,e,n,s){super(t,e,n,s)}};Ia.prototype.ValueTypeName="color";var La=class extends gn{constructor(t,e,n,s){super(t,e,n,s)}};La.prototype.ValueTypeName="number";var Da=class extends _i{constructor(t,e,n,s){super(t,e,n,s)}interpolate_(t,e,n,s){let r=this.resultBuffer,a=this.sampleValues,o=this.valueSize,l=(n-e)/(s-e),c=t*o;for(let h=c+o;c!==h;c+=4)fn.slerpFlat(r,0,a,c-o,a,c,l);return r}},ir=class extends gn{constructor(t,e,n,s){super(t,e,n,s)}InterpolantFactoryMethodLinear(t){return new Da(this.times,this.values,this.getValueSize(),t)}};ir.prototype.ValueTypeName="quaternion";ir.prototype.InterpolantFactoryMethodSmooth=void 0;var bi=class extends gn{constructor(t,e,n){super(t,e,n)}};bi.prototype.ValueTypeName="string";bi.prototype.ValueBufferType=Array;bi.prototype.DefaultInterpolation=Gs;bi.prototype.InterpolantFactoryMethodLinear=void 0;bi.prototype.InterpolantFactoryMethodSmooth=void 0;var Ua=class extends gn{constructor(t,e,n,s){super(t,e,n,s)}};Ua.prototype.ValueTypeName="vector";var Fa=class{constructor(t,e,n){let s=this,r=!1,a=0,o=0,l,c=[];this.onStart=void 0,this.onLoad=t,this.onProgress=e,this.onError=n,this._abortController=null,this.itemStart=function(h){o++,r===!1&&s.onStart!==void 0&&s.onStart(h,a,o),r=!0},this.itemEnd=function(h){a++,s.onProgress!==void 0&&s.onProgress(h,a,o),a===o&&(r=!1,s.onLoad!==void 0&&s.onLoad())},this.itemError=function(h){s.onError!==void 0&&s.onError(h)},this.resolveURL=function(h){return h=h.normalize("NFC"),l?l(h):h},this.setURLModifier=function(h){return l=h,this},this.addHandler=function(h,u){return c.push(h,u),this},this.removeHandler=function(h){let u=c.indexOf(h);return u!==-1&&c.splice(u,2),this},this.getHandler=function(h){for(let u=0,d=c.length;u<d;u+=2){let m=c[u],g=c[u+1];if(m.global&&(m.lastIndex=0),m.test(h))return g}return null},this.abort=function(){return this.abortController.abort(),this._abortController=null,this}}get abortController(){return this._abortController||(this._abortController=new AbortController),this._abortController}},wu=new Fa,Oa=class{constructor(t){this.manager=t!==void 0?t:wu,this.crossOrigin="anonymous",this.withCredentials=!1,this.path="",this.resourcePath="",this.requestHeader={},this.priority="auto",this.cache="default",typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}load(){}loadAsync(t,e){let n=this;return new Promise(function(s,r){n.load(t,s,e,r)})}parse(){}setCrossOrigin(t){return this.crossOrigin=t,this}setWithCredentials(t){return this.withCredentials=t,this}setPath(t){return this.path=t,this}setResourcePath(t){return this.resourcePath=t,this}setRequestHeader(t){return this.requestHeader=t,this}setPriority(t){return this.priority=t,this}setCache(t){return this.cache=t,this}abort(){return this}};Oa.DEFAULT_MATERIAL_NAME="__DEFAULT";var sr=class extends Ge{static registerNode(t){this.prototype._lightNode=t}constructor(t,e=1){super(),this.isLight=!0,this.type="Light",this.color=new Xt(t),this.intensity=e}copy(t,e){return super.copy(t,e),this.color.copy(t.color),this.intensity=t.intensity,this}toJSON(t){let e=super.toJSON(t);return e.object.color=this.color.getHex(),e.object.intensity=this.intensity,e}},rr=class extends sr{constructor(t,e,n){super(t,n),this.isHemisphereLight=!0,this.type="HemisphereLight",this.position.copy(Ge.DEFAULT_UP),this.updateMatrix(),this.groundColor=new Xt(e)}copy(t,e){return super.copy(t,e),this.groundColor.copy(t.groundColor),this}toJSON(t){let e=super.toJSON(t);return e.object.groundColor=this.groundColor.getHex(),e}},fl=new xe,Ih=new B,Lh=new B,Ba=class{constructor(t){this.camera=t,this.intensity=1,this.bias=0,this.biasNode=null,this.normalBias=0,this.radius=1,this.blurSamples=8,this.mapSize=new Gt(512,512),this.mapType=on,this.map=null,this.mapPass=null,this.matrix=new xe,this.autoUpdate=!0,this.needsUpdate=!1,this._frustum=new xi,this._frameExtents=new Gt(1,1),this._viewportCount=1,this._viewports=[new Se(0,0,1,1)]}getViewportCount(){return this._viewportCount}getCamera(){return this.camera}getFrustum(){return this._frustum}updateMatrices(t){let e=this.camera;Ih.setFromMatrixPosition(t.matrixWorld),e.position.copy(Ih),Lh.setFromMatrixPosition(t.target.matrixWorld),e.lookAt(Lh),e.updateMatrixWorld(),this._updateMatrix(e,this.matrix,this._frustum)}_updateMatrix(t,e,n,s){fl.multiplyMatrices(t.projectionMatrix,t.matrixWorldInverse),n.setFromProjectionMatrix(fl,t.coordinateSystem,t.reversedDepth);let r=this._frameExtents,a=s?s.z/r.x:1,o=s?s.w/r.y:1,l=s?s.x/r.x:0,c=s?s.y/r.y:0;t.coordinateSystem===us||t.reversedDepth?e.set(.5*a,0,0,.5*a+l,0,.5*o,0,.5*o+c,0,0,1,0,0,0,0,1):e.set(.5*a,0,0,.5*a+l,0,.5*o,0,.5*o+c,0,0,.5,.5,0,0,0,1),e.multiply(fl)}getViewport(t){return this._viewports[t]}getFrameExtents(){return this._frameExtents}dispose(){this.map&&this.map.dispose(),this.mapPass&&this.mapPass.dispose()}copy(t){return this.camera=t.camera.clone(),this.intensity=t.intensity,this.bias=t.bias,this.radius=t.radius,this.autoUpdate=t.autoUpdate,this.needsUpdate=t.needsUpdate,this.normalBias=t.normalBias,this.blurSamples=t.blurSamples,this.mapSize.copy(t.mapSize),this.mapType=t.mapType,this.biasNode=t.biasNode,this}clone(){return new this.constructor().copy(this)}toJSON(){let t={};return t.intensity=this.intensity,t.bias=this.bias,t.normalBias=this.normalBias,t.radius=this.radius,t.blurSamples=this.blurSamples,t.mapSize=this.mapSize.toArray(),t.mapType=this.mapType,t.camera=this.camera.toJSON(!1).object,delete t.camera.matrix,t}},na=new B,ia=new fn,Fn=new B,ar=class extends Ge{constructor(){super(),this.isCamera=!0,this.type="Camera",this.matrixWorldInverse=new xe,this.projectionMatrix=new xe,this.projectionMatrixInverse=new xe,this.coordinateSystem=Mn,this._reversedDepth=!1}get reversedDepth(){return this._reversedDepth}copy(t,e){return super.copy(t,e),this.matrixWorldInverse.copy(t.matrixWorldInverse),this.projectionMatrix.copy(t.projectionMatrix),this.projectionMatrixInverse.copy(t.projectionMatrixInverse),this.coordinateSystem=t.coordinateSystem,this}getWorldDirection(t){return super.getWorldDirection(t).negate()}updateMatrixWorld(t){super.updateMatrixWorld(t),this.matrixWorld.decompose(na,ia,Fn),Fn.x===1&&Fn.y===1&&Fn.z===1?this.matrixWorldInverse.copy(this.matrixWorld).invert():this.matrixWorldInverse.compose(na,ia,Fn.set(1,1,1)).invert()}updateWorldMatrix(t,e,n=!1){super.updateWorldMatrix(t,e,n),this.matrixWorld.decompose(na,ia,Fn),Fn.x===1&&Fn.y===1&&Fn.z===1?this.matrixWorldInverse.copy(this.matrixWorld).invert():this.matrixWorldInverse.compose(na,ia,Fn.set(1,1,1)).invert()}clone(){return new this.constructor().copy(this)}},gi=new B,Dh=new Gt,Uh=new Gt,Qe=class extends ar{constructor(t=50,e=1,n=.1,s=2e3){super(),this.isPerspectiveCamera=!0,this.type="PerspectiveCamera",this.fov=t,this.zoom=1,this.near=n,this.far=s,this.focus=10,this.aspect=e,this.view=null,this.filmGauge=35,this.filmOffset=0,this.updateProjectionMatrix()}copy(t,e){return super.copy(t,e),this.fov=t.fov,this.zoom=t.zoom,this.near=t.near,this.far=t.far,this.focus=t.focus,this.aspect=t.aspect,this.view=t.view===null?null:Object.assign({},t.view),this.filmGauge=t.filmGauge,this.filmOffset=t.filmOffset,this}setFocalLength(t){let e=.5*this.getFilmHeight()/t;this.fov=fs*2*Math.atan(e),this.updateProjectionMatrix()}getFocalLength(){let t=Math.tan(ls*.5*this.fov);return .5*this.getFilmHeight()/t}getEffectiveFOV(){return fs*2*Math.atan(Math.tan(ls*.5*this.fov)/this.zoom)}getFilmWidth(){return this.filmGauge*Math.min(this.aspect,1)}getFilmHeight(){return this.filmGauge/Math.max(this.aspect,1)}getViewBounds(t,e,n){gi.set(-1,-1,.5).applyMatrix4(this.projectionMatrixInverse),e.set(gi.x,gi.y).multiplyScalar(-t/gi.z),gi.set(1,1,.5).applyMatrix4(this.projectionMatrixInverse),n.set(gi.x,gi.y).multiplyScalar(-t/gi.z)}getViewSize(t,e){return this.getViewBounds(t,Dh,Uh),e.subVectors(Uh,Dh)}setViewOffset(t,e,n,s,r,a){this.aspect=t/e,this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=t,this.view.fullHeight=e,this.view.offsetX=n,this.view.offsetY=s,this.view.width=r,this.view.height=a,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let t=this.near,e=t*Math.tan(ls*.5*this.fov)/this.zoom,n=2*e,s=this.aspect*n,r=-.5*s,a=this.view;if(this.view!==null&&this.view.enabled){let l=a.fullWidth,c=a.fullHeight;r+=a.offsetX*s/l,e-=a.offsetY*n/c,s*=a.width/l,n*=a.height/c}let o=this.filmOffset;o!==0&&(r+=t*o/this.getFilmWidth()),this.projectionMatrix.makePerspective(r,r+s,e,e-n,t,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(t){let e=super.toJSON(t);return e.object.fov=this.fov,e.object.zoom=this.zoom,e.object.near=this.near,e.object.far=this.far,e.object.focus=this.focus,e.object.aspect=this.aspect,this.view!==null&&(e.object.view=Object.assign({},this.view)),e.object.filmGauge=this.filmGauge,e.object.filmOffset=this.filmOffset,e}};var or=class extends ar{constructor(t=-1,e=1,n=1,s=-1,r=.1,a=2e3){super(),this.isOrthographicCamera=!0,this.type="OrthographicCamera",this.zoom=1,this.view=null,this.left=t,this.right=e,this.top=n,this.bottom=s,this.near=r,this.far=a,this.updateProjectionMatrix()}copy(t,e){return super.copy(t,e),this.left=t.left,this.right=t.right,this.top=t.top,this.bottom=t.bottom,this.near=t.near,this.far=t.far,this.zoom=t.zoom,this.view=t.view===null?null:Object.assign({},t.view),this}setViewOffset(t,e,n,s,r,a){this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=t,this.view.fullHeight=e,this.view.offsetX=n,this.view.offsetY=s,this.view.width=r,this.view.height=a,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let t=(this.right-this.left)/(2*this.zoom),e=(this.top-this.bottom)/(2*this.zoom),n=(this.right+this.left)/2,s=(this.top+this.bottom)/2,r=n-t,a=n+t,o=s+e,l=s-e;if(this.view!==null&&this.view.enabled){let c=(this.right-this.left)/this.view.fullWidth/this.zoom,h=(this.top-this.bottom)/this.view.fullHeight/this.zoom;r+=c*this.view.offsetX,a=r+c*this.view.width,o-=h*this.view.offsetY,l=o-h*this.view.height}this.projectionMatrix.makeOrthographic(r,a,o,l,this.near,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(t){let e=super.toJSON(t);return e.object.zoom=this.zoom,e.object.left=this.left,e.object.right=this.right,e.object.top=this.top,e.object.bottom=this.bottom,e.object.near=this.near,e.object.far=this.far,this.view!==null&&(e.object.view=Object.assign({},this.view)),e}},xl=class extends Ba{constructor(){super(new or(-5,5,5,-5,.5,500)),this.isDirectionalLightShadow=!0}},Fi=class extends sr{constructor(t,e){super(t,e),this.isDirectionalLight=!0,this.type="DirectionalLight",this.position.copy(Ge.DEFAULT_UP),this.updateMatrix(),this.target=new Ge,this.shadow=new xl}dispose(){super.dispose(),this.shadow.dispose()}copy(t){return super.copy(t),this.target=t.target.clone(),this.shadow=t.shadow.clone(),this}toJSON(t){let e=super.toJSON(t);return e.object.shadow=this.shadow.toJSON(),e.object.target=this.target.uuid,e}};var as=-90,os=1,xs=class extends Ge{constructor(t,e,n){super(),this.type="CubeCamera",this.renderTarget=n,this.coordinateSystem=null,this.activeMipmapLevel=0;let s=new Qe(as,os,t,e);s.layers=this.layers,this.add(s);let r=new Qe(as,os,t,e);r.layers=this.layers,this.add(r);let a=new Qe(as,os,t,e);a.layers=this.layers,this.add(a);let o=new Qe(as,os,t,e);o.layers=this.layers,this.add(o);let l=new Qe(as,os,t,e);l.layers=this.layers,this.add(l);let c=new Qe(as,os,t,e);c.layers=this.layers,this.add(c)}updateCoordinateSystem(){let t=this.coordinateSystem,e=this.children.concat(),[n,s,r,a,o,l]=e;for(let c of e)this.remove(c);if(t===Mn)n.up.set(0,1,0),n.lookAt(1,0,0),s.up.set(0,1,0),s.lookAt(-1,0,0),r.up.set(0,0,-1),r.lookAt(0,1,0),a.up.set(0,0,1),a.lookAt(0,-1,0),o.up.set(0,1,0),o.lookAt(0,0,1),l.up.set(0,1,0),l.lookAt(0,0,-1);else if(t===us)n.up.set(0,-1,0),n.lookAt(-1,0,0),s.up.set(0,-1,0),s.lookAt(1,0,0),r.up.set(0,0,1),r.lookAt(0,1,0),a.up.set(0,0,-1),a.lookAt(0,-1,0),o.up.set(0,-1,0),o.lookAt(0,0,1),l.up.set(0,-1,0),l.lookAt(0,0,-1);else throw new Error("THREE.CubeCamera.updateCoordinateSystem(): Invalid coordinate system: "+t);for(let c of e)this.add(c),c.updateMatrixWorld()}update(t,e){this.parent===null&&this.updateMatrixWorld();let{renderTarget:n,activeMipmapLevel:s}=this;this.coordinateSystem!==t.coordinateSystem&&(this.coordinateSystem=t.coordinateSystem,this.updateCoordinateSystem());let[r,a,o,l,c,h]=this.children,u=t.getRenderTarget(),d=t.getActiveCubeFace(),m=t.getActiveMipmapLevel(),g=t.xr.enabled;t.xr.enabled=!1;let x=n.texture.mipmapsAutoUpdate;n.texture.mipmapsAutoUpdate=!1;let f=!1;t.isWebGLRenderer===!0?f=t.state.buffers.depth.getReversed():f=t.reversedDepthBuffer,t.setRenderTarget(n,0,s),f&&t.autoClear===!1&&t.clearDepth(),t.render(e,r),t.setRenderTarget(n,1,s),f&&t.autoClear===!1&&t.clearDepth(),t.render(e,a),t.setRenderTarget(n,2,s),f&&t.autoClear===!1&&t.clearDepth(),t.render(e,o),t.setRenderTarget(n,3,s),f&&t.autoClear===!1&&t.clearDepth(),t.render(e,l),t.setRenderTarget(n,4,s),f&&t.autoClear===!1&&t.clearDepth(),t.render(e,c),n.texture.mipmapsAutoUpdate=x,t.setRenderTarget(n,5,s),f&&t.autoClear===!1&&t.clearDepth(),t.render(e,h),t.setRenderTarget(u,d,m),t.xr.enabled=g,n.texture.needsPMREMUpdate=!0}},ka=class extends Qe{constructor(t=[]){super(),this.isArrayCamera=!0,this.isMultiViewCamera=!1,this.cameras=t,this.perCameraFrustumCulled=!1}};var Ql="\\[\\]\\.:\\/",Mp=new RegExp("["+Ql+"]","g"),tc="[^"+Ql+"]",Sp="[^"+Ql.replace("\\.","")+"]",wp=/((?:WC+[\/:])*)/.source.replace("WC",tc),Tp=/(WCOD+)?/.source.replace("WCOD",Sp),Ep=/(?:\.(WC+)(?:\[(.+)\])?)?/.source.replace("WC",tc),Ap=/\.(WC+)(?:\[(.+)\])?/.source.replace("WC",tc),Cp=new RegExp("^"+wp+Tp+Ep+Ap+"$"),Rp=["material","materials","bones","map"],_l=class{constructor(t,e,n){let s=n||ve.parseTrackName(e);this._targetGroup=t,this._bindings=t.subscribe_(e,s)}getValue(t,e){this.bind();let n=this._targetGroup.nCachedObjects_,s=this._bindings[n];s!==void 0&&s.getValue(t,e)}setValue(t,e){let n=this._bindings;for(let s=this._targetGroup.nCachedObjects_,r=n.length;s!==r;++s)n[s].setValue(t,e)}bind(){let t=this._bindings;for(let e=this._targetGroup.nCachedObjects_,n=t.length;e!==n;++e)t[e].bind()}unbind(){let t=this._bindings;for(let e=this._targetGroup.nCachedObjects_,n=t.length;e!==n;++e)t[e].unbind()}},ve=class i{constructor(t,e,n){this.path=e,this.parsedPath=n||i.parseTrackName(e),this.node=i.findNode(t,this.parsedPath.nodeName),this.rootNode=t,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}static create(t,e,n){return t&&t.isAnimationObjectGroup?new i.Composite(t,e,n):new i(t,e,n)}static sanitizeNodeName(t){return t.replace(/\s/g,"_").replace(Mp,"")}static parseTrackName(t){let e=Cp.exec(t);if(e===null)throw new Error("THREE.PropertyBinding: Cannot parse trackName: "+t);let n={nodeName:e[2],objectName:e[3],objectIndex:e[4],propertyName:e[5],propertyIndex:e[6]},s=n.nodeName&&n.nodeName.lastIndexOf(".");if(s!==void 0&&s!==-1){let r=n.nodeName.substring(s+1);Rp.indexOf(r)!==-1&&(n.nodeName=n.nodeName.substring(0,s),n.objectName=r)}if(n.propertyName===null||n.propertyName.length===0)throw new Error("THREE.PropertyBinding: can not parse propertyName from trackName: "+t);return n}static findNode(t,e){if(e===void 0||e===""||e==="."||e===-1||e===t.name||e===t.uuid)return t;if(t.skeleton){let n=t.skeleton.getBoneByName(e);if(n!==void 0)return n}if(t.children){let n=function(r){for(let a=0;a<r.length;a++){let o=r[a];if(o.name===e||o.uuid===e)return o;let l=n(o.children);if(l)return l}return null},s=n(t.children);if(s)return s}return null}_getValue_unavailable(){}_setValue_unavailable(){}_getValue_direct(t,e){t[e]=this.targetObject[this.propertyName]}_getValue_array(t,e){let n=this.resolvedProperty;for(let s=0,r=n.length;s!==r;++s)t[e++]=n[s]}_getValue_arrayElement(t,e){t[e]=this.resolvedProperty[this.propertyIndex]}_getValue_toArray(t,e){this.resolvedProperty.toArray(t,e)}_setValue_direct(t,e){this.targetObject[this.propertyName]=t[e]}_setValue_direct_setNeedsUpdate(t,e){this.targetObject[this.propertyName]=t[e],this.targetObject.needsUpdate=!0}_setValue_direct_setMatrixWorldNeedsUpdate(t,e){this.targetObject[this.propertyName]=t[e],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_array(t,e){let n=this.resolvedProperty;for(let s=0,r=n.length;s!==r;++s)n[s]=t[e++]}_setValue_array_setNeedsUpdate(t,e){let n=this.resolvedProperty;for(let s=0,r=n.length;s!==r;++s)n[s]=t[e++];this.targetObject.needsUpdate=!0}_setValue_array_setMatrixWorldNeedsUpdate(t,e){let n=this.resolvedProperty;for(let s=0,r=n.length;s!==r;++s)n[s]=t[e++];this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_arrayElement(t,e){this.resolvedProperty[this.propertyIndex]=t[e]}_setValue_arrayElement_setNeedsUpdate(t,e){this.resolvedProperty[this.propertyIndex]=t[e],this.targetObject.needsUpdate=!0}_setValue_arrayElement_setMatrixWorldNeedsUpdate(t,e){this.resolvedProperty[this.propertyIndex]=t[e],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_fromArray(t,e){this.resolvedProperty.fromArray(t,e)}_setValue_fromArray_setNeedsUpdate(t,e){this.resolvedProperty.fromArray(t,e),this.targetObject.needsUpdate=!0}_setValue_fromArray_setMatrixWorldNeedsUpdate(t,e){this.resolvedProperty.fromArray(t,e),this.targetObject.matrixWorldNeedsUpdate=!0}_getValue_unbound(t,e){this.bind(),this.getValue(t,e)}_setValue_unbound(t,e){this.bind(),this.setValue(t,e)}bind(){let t=this.node,e=this.parsedPath,n=e.objectName,s=e.propertyName,r=e.propertyIndex;if(t||(t=i.findNode(this.rootNode,e.nodeName),this.node=t),this.getValue=this._getValue_unavailable,this.setValue=this._setValue_unavailable,!t){Bt("PropertyBinding: No target node found for track: "+this.path+".");return}if(n){let c=e.objectIndex;switch(n){case"materials":if(!t.material){Vt("PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!t.material.materials){Vt("PropertyBinding: Can not bind to material.materials as node.material does not have a materials array.",this);return}t=t.material.materials;break;case"bones":if(!t.skeleton){Vt("PropertyBinding: Can not bind to bones as node does not have a skeleton.",this);return}t=t.skeleton.bones;for(let h=0;h<t.length;h++)if(t[h].name===c){c=h;break}break;case"map":if("map"in t){t=t.map;break}if(!t.material){Vt("PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!t.material.map){Vt("PropertyBinding: Can not bind to material.map as node.material does not have a map.",this);return}t=t.material.map;break;default:if(t[n]===void 0){Vt("PropertyBinding: Can not bind to objectName of node undefined.",this);return}t=t[n]}if(c!==void 0){if(t[c]===void 0){Vt("PropertyBinding: Trying to bind to objectIndex of objectName, but is undefined.",this,t);return}t=t[c]}}let a=t[s];if(a===void 0){let c=e.nodeName;Vt("PropertyBinding: Trying to update property for track: "+c+"."+s+" but it wasn't found.",t);return}let o=this.Versioning.None;this.targetObject=t,t.isMaterial===!0?o=this.Versioning.NeedsUpdate:t.isObject3D===!0&&(o=this.Versioning.MatrixWorldNeedsUpdate);let l=this.BindingType.Direct;if(r!==void 0){if(s==="morphTargetInfluences"){if(!t.geometry){Vt("PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.",this);return}if(!t.geometry.morphAttributes){Vt("PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.morphAttributes.",this);return}t.morphTargetDictionary[r]!==void 0&&(r=t.morphTargetDictionary[r])}l=this.BindingType.ArrayElement,this.resolvedProperty=a,this.propertyIndex=r}else a.fromArray!==void 0&&a.toArray!==void 0?(l=this.BindingType.HasFromToArray,this.resolvedProperty=a):Array.isArray(a)?(l=this.BindingType.EntireArray,this.resolvedProperty=a):this.propertyName=s;this.getValue=this.GetterByBindingType[l],this.setValue=this.SetterByBindingTypeAndVersioning[l][o]}unbind(){this.node=null,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}};ve.Composite=_l;ve.prototype.BindingType={Direct:0,EntireArray:1,ArrayElement:2,HasFromToArray:3};ve.prototype.Versioning={None:0,NeedsUpdate:1,MatrixWorldNeedsUpdate:2};ve.prototype.GetterByBindingType=[ve.prototype._getValue_direct,ve.prototype._getValue_array,ve.prototype._getValue_arrayElement,ve.prototype._getValue_toArray];ve.prototype.SetterByBindingTypeAndVersioning=[[ve.prototype._setValue_direct,ve.prototype._setValue_direct_setNeedsUpdate,ve.prototype._setValue_direct_setMatrixWorldNeedsUpdate],[ve.prototype._setValue_array,ve.prototype._setValue_array_setNeedsUpdate,ve.prototype._setValue_array_setMatrixWorldNeedsUpdate],[ve.prototype._setValue_arrayElement,ve.prototype._setValue_arrayElement_setNeedsUpdate,ve.prototype._setValue_arrayElement_setMatrixWorldNeedsUpdate],[ve.prototype._setValue_fromArray,ve.prototype._setValue_fromArray_setNeedsUpdate,ve.prototype._setValue_fromArray_setMatrixWorldNeedsUpdate]];var E_=new Float32Array(1);var _s=class{constructor(t=1,e=0,n=0){this.radius=t,this.phi=e,this.theta=n}set(t,e,n){return this.radius=t,this.phi=e,this.theta=n,this}copy(t){return this.radius=t.radius,this.phi=t.phi,this.theta=t.theta,this}makeSafe(){return this.phi=te(this.phi,1e-6,Math.PI-1e-6),this}setFromVector3(t){return this.setFromCartesianCoords(t.x,t.y,t.z)}setFromCartesianCoords(t,e,n){return this.radius=Math.sqrt(t*t+e*e+n*n),this.radius===0?(this.theta=0,this.phi=0):(this.theta=Math.atan2(t,n),this.phi=Math.acos(te(e/this.radius,-1,1))),this}clone(){return new this.constructor().copy(this)}};var yl=class{static{this.prototype.isMatrix2=!0}constructor(t,e,n,s){this.elements=[1,0,0,1],t!==void 0&&this.set(t,e,n,s)}identity(){return this.set(1,0,0,1),this}fromArray(t,e=0){for(let n=0;n<4;n++)this.elements[n]=t[n+e];return this}set(t,e,n,s){let r=this.elements;return r[0]=t,r[2]=e,r[1]=n,r[3]=s,this}};var lr=class extends gs{constructor(t=10,e=10,n=4473924,s=8947848){n=new Xt(n),s=new Xt(s);let r=e/2,a=t/e,o=t/2,l=[],c=[];for(let d=0,m=0,g=-o;d<=e;d++,g+=a){l.push(-o,0,g,o,0,g),l.push(g,0,-o,g,0,o);let x=d===r?n:s;x.toArray(c,m),m+=3,x.toArray(c,m),m+=3,x.toArray(c,m),m+=3,x.toArray(c,m),m+=3}let h=new mn;h.setAttribute("position",new Ve(l,3)),h.setAttribute("color",new Ve(c,3));let u=new Ui({vertexColors:!0,toneMapped:!1});super(h,u),this.type="GridHelper"}dispose(){super.dispose(),this.geometry.dispose(),this.material.dispose()}};var cr=class extends Pn{constructor(t,e=null){super(),this.object=t,this.domElement=e,this.enabled=!0,this.state=-1,this.keys={},this.mouseButtons={LEFT:null,MIDDLE:null,RIGHT:null},this.touches={ONE:null,TWO:null}}connect(t){this.domElement!==null&&this.disconnect(),this.domElement=t}disconnect(){}dispose(){}update(){}};function ec(i,t,e,n){let s=Pp(n);switch(e){case zl:return i*t;case Gl:return i*t/s.components*s.byteLength;case qa:return i*t/s.components*s.byteLength;case Ti:return i*t*2/s.components*s.byteLength;case Ya:return i*t*2/s.components*s.byteLength;case Vl:return i*t*3/s.components*s.byteLength;case Dn:return i*t*4/s.components*s.byteLength;case Za:return i*t*4/s.components*s.byteLength;case dr:case fr:return Math.floor((i+3)/4)*Math.floor((t+3)/4)*8;case pr:case mr:return Math.floor((i+3)/4)*Math.floor((t+3)/4)*16;case Ka:case ja:return Math.max(i,16)*Math.max(t,8)/4;case Ja:case $a:return Math.max(i,8)*Math.max(t,8)/2;case Qa:case to:case no:case io:return Math.floor((i+3)/4)*Math.floor((t+3)/4)*8;case eo:case gr:case so:return Math.floor((i+3)/4)*Math.floor((t+3)/4)*16;case ro:return Math.floor((i+3)/4)*Math.floor((t+3)/4)*16;case ao:return Math.floor((i+4)/5)*Math.floor((t+3)/4)*16;case oo:return Math.floor((i+4)/5)*Math.floor((t+4)/5)*16;case lo:return Math.floor((i+5)/6)*Math.floor((t+4)/5)*16;case co:return Math.floor((i+5)/6)*Math.floor((t+5)/6)*16;case ho:return Math.floor((i+7)/8)*Math.floor((t+4)/5)*16;case uo:return Math.floor((i+7)/8)*Math.floor((t+5)/6)*16;case fo:return Math.floor((i+7)/8)*Math.floor((t+7)/8)*16;case po:return Math.floor((i+9)/10)*Math.floor((t+4)/5)*16;case mo:return Math.floor((i+9)/10)*Math.floor((t+5)/6)*16;case go:return Math.floor((i+9)/10)*Math.floor((t+7)/8)*16;case vo:return Math.floor((i+9)/10)*Math.floor((t+9)/10)*16;case xo:return Math.floor((i+11)/12)*Math.floor((t+9)/10)*16;case _o:return Math.floor((i+11)/12)*Math.floor((t+11)/12)*16;case yo:case bo:case Mo:return Math.ceil(i/4)*Math.ceil(t/4)*16;case So:case wo:return Math.ceil(i/4)*Math.ceil(t/4)*8;case vr:case To:return Math.ceil(i/4)*Math.ceil(t/4)*16}throw new Error(`Unable to determine texture byte length for ${e} format.`)}function Pp(i){switch(i){case on:case Fl:return{byteLength:1,components:1};case Ss:case Ol:case Ln:return{byteLength:2,components:1};case Wa:case Xa:return{byteLength:2,components:4};case Nn:case Ha:case In:return{byteLength:4,components:1};case Bl:case kl:return{byteLength:4,components:3}}throw new Error(`THREE.TextureUtils: Unknown texture type ${i}.`)}typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("register",{detail:{revision:"187"}}));typeof window<"u"&&(window.__THREE__?Bt("WARNING: Multiple instances of Three.js being imported."):window.__THREE__="187");function qu(){let i=null,t=!1,e=null,n=null;function s(r,a){n=i.requestAnimationFrame(s),e(r,a)}return{start:function(){t!==!0&&e!==null&&i!==null&&(n=i.requestAnimationFrame(s),t=!0)},stop:function(){i!==null&&i.cancelAnimationFrame(n),t=!1},setAnimationLoop:function(r){e=r},setContext:function(r){i=r}}}function Ip(i){let t=new WeakMap;function e(o,l){let c=o.array,h=o.usage,u=c.byteLength,d=i.createBuffer();i.bindBuffer(l,d),i.bufferData(l,c,h),o.onUploadCallback();let m;if(c instanceof Float32Array)m=i.FLOAT;else if(typeof Float16Array<"u"&&c instanceof Float16Array)m=i.HALF_FLOAT;else if(c instanceof Uint16Array)o.isFloat16BufferAttribute?m=i.HALF_FLOAT:m=i.UNSIGNED_SHORT;else if(c instanceof Int16Array)m=i.SHORT;else if(c instanceof Uint32Array)m=i.UNSIGNED_INT;else if(c instanceof Int32Array)m=i.INT;else if(c instanceof Int8Array)m=i.BYTE;else if(c instanceof Uint8Array)m=i.UNSIGNED_BYTE;else if(c instanceof Uint8ClampedArray)m=i.UNSIGNED_BYTE;else throw new Error("THREE.WebGLAttributes: Unsupported buffer data format: "+c);return{buffer:d,type:m,bytesPerElement:c.BYTES_PER_ELEMENT,version:o.version,size:u}}function n(o,l,c){let h=l.array,u=l.updateRanges;if(i.bindBuffer(c,o),u.length===0)i.bufferSubData(c,0,h);else{u.sort((m,g)=>m.start-g.start);let d=0;for(let m=1;m<u.length;m++){let g=u[d],x=u[m];x.start<=g.start+g.count+1?g.count=Math.max(g.count,x.start+x.count-g.start):(++d,u[d]=x)}u.length=d+1;for(let m=0,g=u.length;m<g;m++){let x=u[m];i.bufferSubData(c,x.start*h.BYTES_PER_ELEMENT,h,x.start,x.count)}l.clearUpdateRanges()}l.onUploadCallback()}function s(o){return o.isInterleavedBufferAttribute&&(o=o.data),t.get(o)}function r(o){o.isInterleavedBufferAttribute&&(o=o.data);let l=t.get(o);l&&(i.deleteBuffer(l.buffer),t.delete(o))}function a(o,l){if(o.isInterleavedBufferAttribute&&(o=o.data),o.isGLBufferAttribute){let h=t.get(o);(!h||h.version<o.version)&&t.set(o,{buffer:o.buffer,type:o.type,bytesPerElement:o.elementSize,version:o.version});return}let c=t.get(o);if(c===void 0)t.set(o,e(o,l));else if(c.version<o.version){if(c.size!==o.array.byteLength)throw new Error("THREE.WebGLAttributes: The size of the buffer attribute's array buffer does not match the original size. Resizing buffer attributes is not supported.");n(c.buffer,o,l),c.version=o.version}}return{get:s,remove:r,update:a}}var Lp=`#ifdef USE_ALPHAHASH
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
#endif`,kp=`#ifdef USE_AOMAP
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
#endif`,zp=`#ifdef USE_AOMAP
	uniform sampler2D aoMap;
	uniform float aoMapIntensity;
#endif`,Vp=`#ifdef USE_BATCHING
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
#endif`,Gp=`#ifdef USE_BATCHING
	mat4 batchingMatrix = getBatchingMatrix( getIndirectIndex( gl_DrawID ) );
#endif`,Hp=`vec3 transformed = vec3( position );
#ifdef USE_ALPHAHASH
	vPosition = vec3( position );
#endif`,Wp=`vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
	vec3 objectTangent = vec3( tangent.xyz );
#endif`,Xp=`float G_BlinnPhong_Implicit( ) {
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
} // validated`,qp=`#ifdef USE_IRIDESCENCE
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
#endif`,Yp=`#ifdef USE_BUMPMAP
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
#endif`,Zp=`#if NUM_CLIPPING_PLANES > 0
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
#endif`,Jp=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
#endif`,Kp=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
#endif`,$p=`#if NUM_CLIPPING_PLANES > 0
	vClipPosition = - mvPosition.xyz;
#endif`,jp=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	diffuseColor *= vColor;
#endif`,Qp=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#endif`,tm=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	varying vec4 vColor;
#endif`,em=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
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
#endif`,nm=`#define PI 3.141592653589793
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
} // validated`,im=`vec3 transformedNormal = objectNormal;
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
#endif`,sm=`#ifdef USE_DISPLACEMENTMAP
	uniform sampler2D displacementMap;
	uniform float displacementScale;
	uniform float displacementBias;
#endif`,rm=`#ifdef USE_DISPLACEMENTMAP
	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );
#endif`,am=`#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
	#ifdef DECODE_VIDEO_TEXTURE_EMISSIVE
		emissiveColor = sRGBTransferEOTF( emissiveColor );
	#endif
	totalEmissiveRadiance *= emissiveColor.rgb;
#endif`,om=`#ifdef USE_EMISSIVEMAP
	uniform sampler2D emissiveMap;
#endif`,lm="gl_FragColor = linearToOutputTexel( gl_FragColor );",cm=`vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferEOTF( in vec4 value ) {
	return vec4( mix( pow( value.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), value.rgb * 0.0773993808, vec3( lessThanEqual( value.rgb, vec3( 0.04045 ) ) ) ), value.a );
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}`,hm=`#ifdef USE_ENVMAP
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
#endif`,um=`#ifdef USE_ENVMAP
	uniform float envMapIntensity;
	uniform mat3 envMapRotation;
	uniform samplerCube envMap;
	#ifdef ENVMAP_TYPE_PMREM
		float roughnessToMip( const in float roughness ) {
			float r = clamp( roughness, 0.0, 1.0 );
			return ENVMAP_MAX_LOD * r * ( 2.0 - r );
		}
	#endif
#endif`,dm=`#ifdef USE_ENVMAP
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
#endif`,fm=`#ifdef USE_ENVMAP
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		
		varying vec3 vWorldPosition;
	#else
		varying vec3 vReflect;
		uniform float refractionRatio;
	#endif
#endif`,pm=`#ifdef USE_ENVMAP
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
#endif`,mm=`#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
#endif`,gm=`#ifdef USE_FOG
	varying float vFogDepth;
#endif`,vm=`#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`,xm=`#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif`,_m=`#ifdef USE_GRADIENTMAP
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
}`,ym=`#ifdef USE_LIGHTMAP
	uniform sampler2D lightMap;
	uniform float lightMapIntensity;
#endif`,bm=`LambertMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularStrength = specularStrength;`,Mm=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert`,Sm=`uniform bool receiveShadow;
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
#include <lightprobes_pars_fragment>`,wm=`#ifdef USE_ENVMAP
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
#endif`,Tm=`ToonMaterial material;
material.diffuseColor = diffuseColor.rgb;`,Em=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`,Am=`BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;`,Cm=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong`,Rm=`PhysicalMaterial material;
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
#endif`,Pm=`uniform sampler2D dfgLUT;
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
#endif`,Im=`#if defined( RE_IndirectDiffuse )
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
#endif`,Lm=`#if defined( RE_IndirectDiffuse )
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
#endif`,km=`#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif`,zm=`#ifdef USE_MAP
	uniform sampler2D map;
#endif`,Vm=`#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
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
#endif`,Gm=`#if defined( USE_POINTS_UV )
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
#endif`,Hm=`float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
	metalnessFactor *= texelMetalness.b;
#endif`,Wm=`#ifdef USE_METALNESSMAP
	uniform sampler2D metalnessMap;
#endif`,Xm=`#ifdef USE_INSTANCING_MORPH
	float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	float morphTargetBaseInfluence = texelFetch( morphTexture, ivec2( 0, gl_InstanceID ), 0 ).r;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		morphTargetInfluences[i] =  texelFetch( morphTexture, ivec2( i + 1, gl_InstanceID ), 0 ).r;
	}
#endif`,qm=`#if defined( USE_MORPHCOLORS )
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
#endif`,Ym=`#ifdef USE_MORPHNORMALS
	objectNormal *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,Zm=`#ifdef USE_MORPHTARGETS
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
#endif`,Jm=`#ifdef USE_MORPHTARGETS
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
vec3 nonPerturbedNormal = normal;`,$m=`#ifdef USE_NORMALMAP_OBJECTSPACE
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
#endif`,Qm=`#ifndef FLAT_SHADED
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
#endif`,eg=`#ifdef USE_NORMALMAP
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
#endif`,ng=`#ifdef USE_CLEARCOAT
	vec3 clearcoatNormal = nonPerturbedNormal;
#endif`,ig=`#ifdef USE_CLEARCOAT_NORMALMAP
	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;
	clearcoatMapN.xy *= clearcoatNormalScale;
	clearcoatNormal = normalize( tbn2 * clearcoatMapN );
#endif`,sg=`#ifdef USE_CLEARCOATMAP
	uniform sampler2D clearcoatMap;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform sampler2D clearcoatNormalMap;
	uniform vec2 clearcoatNormalScale;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform sampler2D clearcoatRoughnessMap;
#endif`,rg=`#ifdef USE_IRIDESCENCEMAP
	uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform sampler2D iridescenceThicknessMap;
#endif`,ag=`#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );`,og=`vec3 packNormalToRGB( const in vec3 normal ) {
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
}`,lg=`#ifdef PREMULTIPLIED_ALPHA
	gl_FragColor.rgb *= gl_FragColor.a;
#endif`,cg=`vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`,hg=`#ifdef DITHERING
	gl_FragColor.rgb = dithering( gl_FragColor.rgb );
#endif`,ug=`#ifdef DITHERING
	vec3 dithering( vec3 color ) {
		float grid_position = rand( gl_FragCoord.xy );
		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );
		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );
		return color + dither_shift_RGB;
	}
#endif`,dg=`float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
	roughnessFactor *= texelRoughness.g;
#endif`,fg=`#ifdef USE_ROUGHNESSMAP
	uniform sampler2D roughnessMap;
#endif`,pg=`#if NUM_SPOT_LIGHT_COORDS > 0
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
#endif`,mg=`#if NUM_SPOT_LIGHT_COORDS > 0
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
#endif`,gg=`#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_SUN_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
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
}`,xg=`#ifdef USE_SKINNING
	mat4 boneMatX = getBoneMatrix( skinIndex.x );
	mat4 boneMatY = getBoneMatrix( skinIndex.y );
	mat4 boneMatZ = getBoneMatrix( skinIndex.z );
	mat4 boneMatW = getBoneMatrix( skinIndex.w );
#endif`,_g=`#ifdef USE_SKINNING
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
#endif`,yg=`#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`,bg=`#ifdef USE_SKINNING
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
#endif`,Mg=`float specularStrength;
#ifdef USE_SPECULARMAP
	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );
	specularStrength = texelSpecular.r;
#else
	specularStrength = 1.0;
#endif`,Sg=`#ifdef USE_SPECULARMAP
	uniform sampler2D specularMap;
#endif`,wg=`#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`,Tg=`#ifndef saturate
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
vec3 CustomToneMapping( vec3 color ) { return color; }`,Eg=`#ifdef USE_TRANSMISSION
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
#endif`,Ag=`#ifdef USE_TRANSMISSION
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
#endif`,Cg=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,Rg=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,Pg=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,Ig=`varying vec2 vUv;
uniform mat3 uvTransform;
void main() {
	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	gl_Position = vec4( position.xy, 1.0, 1.0 );
}`,Lg=`uniform sampler2D t2D;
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
}`,kg=`#if DEPTH_PACKING == 3200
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
}`,zg=`#define DISTANCE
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
}`,Vg=`#define DISTANCE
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
}`,Gg=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
}`,Hg=`uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
	vec3 direction = normalize( vWorldDirection );
	vec2 sampleUV = equirectUv( direction );
	gl_FragColor = texture2D( tEquirect, sampleUV );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,Wg=`uniform float scale;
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
}`,Xg=`uniform vec3 diffuse;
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
}`,qg=`#include <common>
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
}`,Yg=`uniform vec3 diffuse;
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
}`,Zg=`#define LAMBERT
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
}`,Jg=`#define LAMBERT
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
}`,$g=`#define MATCAP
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
}`,Qg=`#define NORMAL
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
}`,e0=`#define PHONG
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
}`,n0=`#define STANDARD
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
}`,i0=`#define STANDARD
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
}`,s0=`#define TOON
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
}`,r0=`#define TOON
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
}`,a0=`uniform float size;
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
}`,o0=`uniform vec3 diffuse;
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
}`,l0=`#include <common>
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
}`,c0=`uniform vec3 color;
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
}`,h0=`uniform float rotation;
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
}`,u0=`uniform vec3 diffuse;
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
}`,jt={alphahash_fragment:Lp,alphahash_pars_fragment:Dp,alphamap_fragment:Up,alphamap_pars_fragment:Fp,alphatest_fragment:Op,alphatest_pars_fragment:Bp,aomap_fragment:kp,aomap_pars_fragment:zp,batching_pars_vertex:Vp,batching_vertex:Gp,begin_vertex:Hp,beginnormal_vertex:Wp,bsdfs:Xp,iridescence_fragment:qp,bumpmap_pars_fragment:Yp,clipping_planes_fragment:Zp,clipping_planes_pars_fragment:Jp,clipping_planes_pars_vertex:Kp,clipping_planes_vertex:$p,color_fragment:jp,color_pars_fragment:Qp,color_pars_vertex:tm,color_vertex:em,common:nm,defaultnormal_vertex:im,displacementmap_pars_vertex:sm,displacementmap_vertex:rm,emissivemap_fragment:am,emissivemap_pars_fragment:om,colorspace_fragment:lm,colorspace_pars_fragment:cm,envmap_fragment:hm,envmap_common_pars_fragment:um,envmap_pars_fragment:dm,envmap_pars_vertex:fm,envmap_physical_pars_fragment:wm,envmap_vertex:pm,fog_vertex:mm,fog_pars_vertex:gm,fog_fragment:vm,fog_pars_fragment:xm,gradientmap_pars_fragment:_m,lightmap_pars_fragment:ym,lights_lambert_fragment:bm,lights_lambert_pars_fragment:Mm,lights_pars_begin:Sm,lights_toon_fragment:Tm,lights_toon_pars_fragment:Em,lights_phong_fragment:Am,lights_phong_pars_fragment:Cm,lights_physical_fragment:Rm,lights_physical_pars_fragment:Pm,lights_fragment_begin:Nm,lights_fragment_maps:Im,lights_fragment_end:Lm,lightprobes_pars_fragment:Dm,logdepthbuf_fragment:Um,logdepthbuf_pars_fragment:Fm,logdepthbuf_pars_vertex:Om,logdepthbuf_vertex:Bm,map_fragment:km,map_pars_fragment:zm,map_particle_fragment:Vm,map_particle_pars_fragment:Gm,metalnessmap_fragment:Hm,metalnessmap_pars_fragment:Wm,morphinstance_vertex:Xm,morphcolor_vertex:qm,morphnormal_vertex:Ym,morphtarget_pars_vertex:Zm,morphtarget_vertex:Jm,normal_fragment_begin:Km,normal_fragment_maps:$m,normal_pars_fragment:jm,normal_pars_vertex:Qm,normal_vertex:tg,normalmap_pars_fragment:eg,clearcoat_normal_fragment_begin:ng,clearcoat_normal_fragment_maps:ig,clearcoat_pars_fragment:sg,iridescence_pars_fragment:rg,opaque_fragment:ag,packing:og,premultiplied_alpha_fragment:lg,project_vertex:cg,dithering_fragment:hg,dithering_pars_fragment:ug,roughnessmap_fragment:dg,roughnessmap_pars_fragment:fg,shadowmap_pars_fragment:pg,shadowmap_pars_vertex:mg,shadowmap_vertex:gg,shadowmask_pars_fragment:vg,skinbase_vertex:xg,skinning_pars_vertex:_g,skinning_vertex:yg,skinnormal_vertex:bg,specularmap_fragment:Mg,specularmap_pars_fragment:Sg,tonemapping_fragment:wg,tonemapping_pars_fragment:Tg,transmission_fragment:Eg,transmission_pars_fragment:Ag,uv_pars_fragment:Cg,uv_pars_vertex:Rg,uv_vertex:Pg,worldpos_vertex:Ng,background_vert:Ig,background_frag:Lg,backgroundCube_vert:Dg,backgroundCube_frag:Ug,cube_vert:Fg,cube_frag:Og,depth_vert:Bg,depth_frag:kg,distance_vert:zg,distance_frag:Vg,equirect_vert:Gg,equirect_frag:Hg,linedashed_vert:Wg,linedashed_frag:Xg,meshbasic_vert:qg,meshbasic_frag:Yg,meshlambert_vert:Zg,meshlambert_frag:Jg,meshmatcap_vert:Kg,meshmatcap_frag:$g,meshnormal_vert:jg,meshnormal_frag:Qg,meshphong_vert:t0,meshphong_frag:e0,meshphysical_vert:n0,meshphysical_frag:i0,meshtoon_vert:s0,meshtoon_frag:r0,points_vert:a0,points_frag:o0,shadow_vert:l0,shadow_frag:c0,sprite_vert:h0,sprite_frag:u0},Tt={common:{diffuse:{value:new Xt(16777215)},opacity:{value:1},map:{value:null},mapTransform:{value:new Ht},alphaMap:{value:null},alphaMapTransform:{value:new Ht},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new Ht}},envmap:{envMap:{value:null},envMapRotation:{value:new Ht},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98},dfgLUT:{value:null}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new Ht}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new Ht}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new Ht},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new Ht},normalScale:{value:new Gt(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new Ht},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new Ht}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new Ht}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new Ht}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new Xt(16777215)}},lights:{ambientLightColor:{value:[]},lightProbe:{value:[]},sunLights:{value:[],properties:{direction:{},color:{}}},sunLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},sunShadowMatrix:{value:[]},sunShadowCascade:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null},probesSH:{value:[]},probesMin:{value:[]},probesMax:{value:[]},probesResolution:{value:[]}},points:{diffuse:{value:new Xt(16777215)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new Ht},alphaTest:{value:0},uvTransform:{value:new Ht}},sprite:{diffuse:{value:new Xt(16777215)},opacity:{value:1},center:{value:new Gt(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new Ht},alphaMap:{value:null},alphaMapTransform:{value:new Ht},alphaTest:{value:0}}},Gn={basic:{uniforms:Ye([Tt.common,Tt.specularmap,Tt.envmap,Tt.aomap,Tt.lightmap,Tt.fog]),vertexShader:jt.meshbasic_vert,fragmentShader:jt.meshbasic_frag},lambert:{uniforms:Ye([Tt.common,Tt.specularmap,Tt.envmap,Tt.aomap,Tt.lightmap,Tt.emissivemap,Tt.bumpmap,Tt.normalmap,Tt.displacementmap,Tt.fog,Tt.lights,{emissive:{value:new Xt(0)},envMapIntensity:{value:1}}]),vertexShader:jt.meshlambert_vert,fragmentShader:jt.meshlambert_frag},phong:{uniforms:Ye([Tt.common,Tt.specularmap,Tt.envmap,Tt.aomap,Tt.lightmap,Tt.emissivemap,Tt.bumpmap,Tt.normalmap,Tt.displacementmap,Tt.fog,Tt.lights,{emissive:{value:new Xt(0)},specular:{value:new Xt(1118481)},shininess:{value:30},envMapIntensity:{value:1}}]),vertexShader:jt.meshphong_vert,fragmentShader:jt.meshphong_frag},standard:{uniforms:Ye([Tt.common,Tt.envmap,Tt.aomap,Tt.lightmap,Tt.emissivemap,Tt.bumpmap,Tt.normalmap,Tt.displacementmap,Tt.roughnessmap,Tt.metalnessmap,Tt.fog,Tt.lights,{emissive:{value:new Xt(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:jt.meshphysical_vert,fragmentShader:jt.meshphysical_frag},toon:{uniforms:Ye([Tt.common,Tt.aomap,Tt.lightmap,Tt.emissivemap,Tt.bumpmap,Tt.normalmap,Tt.displacementmap,Tt.gradientmap,Tt.fog,Tt.lights,{emissive:{value:new Xt(0)}}]),vertexShader:jt.meshtoon_vert,fragmentShader:jt.meshtoon_frag},matcap:{uniforms:Ye([Tt.common,Tt.bumpmap,Tt.normalmap,Tt.displacementmap,Tt.fog,{matcap:{value:null}}]),vertexShader:jt.meshmatcap_vert,fragmentShader:jt.meshmatcap_frag},points:{uniforms:Ye([Tt.points,Tt.fog]),vertexShader:jt.points_vert,fragmentShader:jt.points_frag},dashed:{uniforms:Ye([Tt.common,Tt.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:jt.linedashed_vert,fragmentShader:jt.linedashed_frag},depth:{uniforms:Ye([Tt.common,Tt.displacementmap]),vertexShader:jt.depth_vert,fragmentShader:jt.depth_frag},normal:{uniforms:Ye([Tt.common,Tt.bumpmap,Tt.normalmap,Tt.displacementmap,{opacity:{value:1}}]),vertexShader:jt.meshnormal_vert,fragmentShader:jt.meshnormal_frag},sprite:{uniforms:Ye([Tt.sprite,Tt.fog]),vertexShader:jt.sprite_vert,fragmentShader:jt.sprite_frag},background:{uniforms:{uvTransform:{value:new Ht},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:jt.background_vert,fragmentShader:jt.background_frag},backgroundCube:{uniforms:{envMap:{value:null},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new Ht}},vertexShader:jt.backgroundCube_vert,fragmentShader:jt.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:jt.cube_vert,fragmentShader:jt.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:jt.equirect_vert,fragmentShader:jt.equirect_frag},distance:{uniforms:Ye([Tt.common,Tt.displacementmap,{referencePosition:{value:new B},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:jt.distance_vert,fragmentShader:jt.distance_frag},shadow:{uniforms:Ye([Tt.lights,Tt.fog,{color:{value:new Xt(0)},opacity:{value:1}}]),vertexShader:jt.shadow_vert,fragmentShader:jt.shadow_frag}};Gn.physical={uniforms:Ye([Gn.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new Ht},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new Ht},clearcoatNormalScale:{value:new Gt(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new Ht},diffuseRoughness:{value:0},diffuseRoughnessMap:{value:null},diffuseRoughnessMapTransform:{value:new Ht},dispersion:{value:0},retroreflectivity:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new Ht},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new Ht},sheen:{value:0},sheenColor:{value:new Xt(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new Ht},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new Ht},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new Ht},transmissionSamplerSize:{value:new Gt},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new Ht},attenuationDistance:{value:0},attenuationColor:{value:new Xt(0)},specularColor:{value:new Xt(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new Ht},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new Ht},anisotropyVector:{value:new Gt},anisotropyMap:{value:null},anisotropyMapTransform:{value:new Ht}}]),vertexShader:jt.meshphysical_vert,fragmentShader:jt.meshphysical_frag};var Ao={r:0,b:0,g:0},d0=new xe,Yu=new Ht;Yu.set(-1,0,0,0,1,0,0,0,1);function f0(i,t,e,n,s,r){let a=new Xt(0),o=s===!0?0:1,l,c,h=null,u=0,d=null;function m(b){let T=b.isScene===!0?b.background:null;if(T&&T.isTexture){let S=b.backgroundBlurriness>0;T=t.get(T,S)}return T}function g(b){let T=!1,S=m(b);S===null?f(a,o):S&&S.isColor&&(f(S,1),T=!0);let R=i.xr.getEnvironmentBlendMode();R==="additive"?e.buffers.color.setClear(0,0,0,1,r):R==="alpha-blend"&&e.buffers.color.setClear(0,0,0,0,r),(i.autoClear||T)&&(e.buffers.depth.setTest(!0),e.buffers.depth.setMask(!0),e.buffers.color.setMask(!0),i.clear(i.autoClearColor,i.autoClearDepth,i.autoClearStencil))}function x(b,T){let S=m(T);S&&S.isCubeTexture?(c===void 0&&(c=new Sn(new vs(1,1,1),new kn({name:"BackgroundCubeMaterial",uniforms:Vi(Gn.backgroundCube.uniforms),vertexShader:Gn.backgroundCube.vertexShader,fragmentShader:Gn.backgroundCube.fragmentShader,side:en,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),c.geometry.deleteAttribute("normal"),c.geometry.deleteAttribute("uv"),c.onBeforeRender=function(R,E,v){this.matrixWorld.copyPosition(v.matrixWorld)},Object.defineProperty(c.material,"envMap",{get:function(){return this.uniforms.envMap.value}}),n.update(c)),c.material.uniforms.envMap.value=S,c.material.uniforms.backgroundBlurriness.value=T.backgroundBlurriness,c.material.uniforms.backgroundIntensity.value=T.backgroundIntensity,c.material.uniforms.backgroundRotation.value.setFromMatrix4(d0.makeRotationFromEuler(T.backgroundRotation)).transpose(),S.isRenderTargetTexture===!1&&c.material.uniforms.backgroundRotation.value.premultiply(Yu),c.material.toneMapped=ie.getTransfer(S.colorSpace)!==de,(h!==S||u!==S.version||d!==i.toneMapping)&&(c.material.needsUpdate=!0,h=S,u=S.version,d=i.toneMapping),c.layers.enableAll(),b.unshift(c,c.geometry,c.material,0,0,null)):S&&S.isTexture&&(l===void 0&&(l=new Sn(new er(2,2),new kn({name:"BackgroundMaterial",uniforms:Vi(Gn.background.uniforms),vertexShader:Gn.background.vertexShader,fragmentShader:Gn.background.fragmentShader,side:wi,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),l.geometry.deleteAttribute("normal"),Object.defineProperty(l.material,"map",{get:function(){return this.uniforms.t2D.value}}),n.update(l)),l.material.uniforms.t2D.value=S,l.material.uniforms.backgroundIntensity.value=T.backgroundIntensity,l.material.toneMapped=ie.getTransfer(S.colorSpace)!==de,S.matrixAutoUpdate===!0&&S.updateMatrix(),l.material.uniforms.uvTransform.value.copy(S.matrix),(h!==S||u!==S.version||d!==i.toneMapping)&&(l.material.needsUpdate=!0,h=S,u=S.version,d=i.toneMapping),l.layers.enableAll(),b.unshift(l,l.geometry,l.material,0,0,null))}function f(b,T){b.getRGB(Ao,jl(i)),e.buffers.color.setClear(Ao.r,Ao.g,Ao.b,T,r)}function p(){c!==void 0&&(c.geometry.dispose(),c.material.dispose(),c=void 0),l!==void 0&&(l.geometry.dispose(),l.material.dispose(),l=void 0)}return{getClearColor:function(){return a},setClearColor:function(b,T=1){a.set(b),o=T,f(a,o)},getClearAlpha:function(){return o},setClearAlpha:function(b){o=b,f(a,o)},render:g,addToRenderList:x,dispose:p}}function p0(i,t){let e=i.getParameter(i.MAX_VERTEX_ATTRIBS),n={},s=d(null),r=s,a=!1;function o(U,H,Z,I,q){let J=!1,W=u(U,I,Z,H);r!==W&&(r=W,c(r.object)),J=m(U,I,Z,q),J&&g(U,I,Z,q),q!==null&&t.update(q,i.ELEMENT_ARRAY_BUFFER),(J||a)&&(a=!1,S(U,H,Z,I),q!==null&&i.bindBuffer(i.ELEMENT_ARRAY_BUFFER,t.get(q).buffer))}function l(){return i.createVertexArray()}function c(U){return i.bindVertexArray(U)}function h(U){return i.deleteVertexArray(U)}function u(U,H,Z,I){let q=I.wireframe===!0,J=n[H.id];J===void 0&&(J={},n[H.id]=J);let W=U.isInstancedMesh===!0?U.id:0,st=J[W];st===void 0&&(st={},J[W]=st);let Y=st[Z.id];Y===void 0&&(Y={},st[Z.id]=Y);let it=Y[q];return it===void 0&&(it=d(l()),Y[q]=it),it}function d(U){let H=[],Z=[],I=[];for(let q=0;q<e;q++)H[q]=0,Z[q]=0,I[q]=0;return{geometry:null,program:null,wireframe:!1,newAttributes:H,enabledAttributes:Z,attributeDivisors:I,object:U,attributes:{},index:null}}function m(U,H,Z,I){let q=r.attributes,J=H.attributes,W=0,st=Z.getAttributes();for(let Y in st)if(st[Y].location>=0){let rt=q[Y],St=J[Y];if(St===void 0&&(Y==="instanceMatrix"&&U.instanceMatrix&&(St=U.instanceMatrix),Y==="instanceColor"&&U.instanceColor&&(St=U.instanceColor)),rt===void 0||rt.attribute!==St||St&&rt.data!==St.data)return!0;W++}return r.attributesNum!==W||r.index!==I}function g(U,H,Z,I){let q={},J=H.attributes,W=0,st=Z.getAttributes();for(let Y in st)if(st[Y].location>=0){let rt=J[Y];rt===void 0&&(Y==="instanceMatrix"&&U.instanceMatrix&&(rt=U.instanceMatrix),Y==="instanceColor"&&U.instanceColor&&(rt=U.instanceColor));let St={};St.attribute=rt,rt&&rt.data&&(St.data=rt.data),q[Y]=St,W++}r.attributes=q,r.attributesNum=W,r.index=I}function x(){let U=r.newAttributes;for(let H=0,Z=U.length;H<Z;H++)U[H]=0}function f(U){p(U,0)}function p(U,H){let Z=r.newAttributes,I=r.enabledAttributes,q=r.attributeDivisors;Z[U]=1,I[U]===0&&(i.enableVertexAttribArray(U),I[U]=1),q[U]!==H&&(i.vertexAttribDivisor(U,H),q[U]=H)}function b(){let U=r.newAttributes,H=r.enabledAttributes;for(let Z=0,I=H.length;Z<I;Z++)H[Z]!==U[Z]&&(i.disableVertexAttribArray(Z),H[Z]=0)}function T(U,H,Z,I,q,J,W){W===!0?i.vertexAttribIPointer(U,H,Z,q,J):i.vertexAttribPointer(U,H,Z,I,q,J)}function S(U,H,Z,I){x();let q=I.attributes,J=Z.getAttributes(),W=H.defaultAttributeValues;for(let st in J){let Y=J[st];if(Y.location>=0){let it=q[st];if(it===void 0&&(st==="instanceMatrix"&&U.instanceMatrix&&(it=U.instanceMatrix),st==="instanceColor"&&U.instanceColor&&(it=U.instanceColor)),it!==void 0){let rt=it.normalized,St=it.itemSize,Ft=t.get(it);if(Ft===void 0)continue;let $=Ft.buffer,mt=Ft.type,Et=Ft.bytesPerElement,Lt=mt===i.INT||mt===i.UNSIGNED_INT||it.gpuType===Ha;if(it.isInterleavedBufferAttribute){let ut=it.data,zt=ut.isInterleavedBuffer===!0?ut.stride:ut.itemSize,pe=it.offset;if(ut.isInstancedInterleavedBuffer||ut.isInstancedBufferAttribute){for(let Ct=0;Ct<Y.locationSize;Ct++)p(Y.location+Ct,ut.meshPerAttribute);U.isInstancedMesh!==!0&&I._maxInstanceCount===void 0&&(I._maxInstanceCount=ut.meshPerAttribute*ut.count)}else for(let Ct=0;Ct<Y.locationSize;Ct++)f(Y.location+Ct);i.bindBuffer(i.ARRAY_BUFFER,$);for(let Ct=0;Ct<Y.locationSize;Ct++)T(Y.location+Ct,St/Y.locationSize,mt,rt,zt*Et,(pe+St/Y.locationSize*Ct)*Et,Lt)}else{if(it.isInstancedBufferAttribute){for(let ut=0;ut<Y.locationSize;ut++)p(Y.location+ut,it.meshPerAttribute);U.isInstancedMesh!==!0&&I._maxInstanceCount===void 0&&(I._maxInstanceCount=it.meshPerAttribute*it.count)}else for(let ut=0;ut<Y.locationSize;ut++)f(Y.location+ut);i.bindBuffer(i.ARRAY_BUFFER,$);for(let ut=0;ut<Y.locationSize;ut++)T(Y.location+ut,St/Y.locationSize,mt,rt,St*Et,St/Y.locationSize*ut*Et,Lt)}}else if(W!==void 0){let rt=W[st];if(rt!==void 0)switch(rt.length){case 2:i.vertexAttrib2fv(Y.location,rt);break;case 3:i.vertexAttrib3fv(Y.location,rt);break;case 4:i.vertexAttrib4fv(Y.location,rt);break;default:i.vertexAttrib1fv(Y.location,rt)}}}}b()}function R(){O();for(let U in n){let H=n[U];for(let Z in H){let I=H[Z];for(let q in I){let J=I[q];for(let W in J)h(J[W].object),delete J[W];delete I[q]}}delete n[U]}}function E(U){if(n[U.id]===void 0)return;let H=n[U.id];for(let Z in H){let I=H[Z];for(let q in I){let J=I[q];for(let W in J)h(J[W].object),delete J[W];delete I[q]}}delete n[U.id]}function v(U){for(let H in n){let Z=n[H];for(let I in Z){let q=Z[I];if(q[U.id]===void 0)continue;let J=q[U.id];for(let W in J)h(J[W].object),delete J[W];delete q[U.id]}}}function M(U){for(let H in n){let Z=n[H],I=U.isInstancedMesh===!0?U.id:0,q=Z[I];if(q!==void 0){for(let J in q){let W=q[J];for(let st in W)h(W[st].object),delete W[st];delete q[J]}delete Z[I],Object.keys(Z).length===0&&delete n[H]}}}function O(){D(),a=!0,r!==s&&(r=s,c(r.object))}function D(){s.geometry=null,s.program=null,s.wireframe=!1}return{setup:o,reset:O,resetDefaultState:D,dispose:R,releaseStatesOfGeometry:E,releaseStatesOfObject:M,releaseStatesOfProgram:v,initAttributes:x,enableAttribute:f,disableUnusedAttributes:b}}function m0(i,t,e){let n;function s(l){n=l}function r(l,c){i.drawArrays(n,l,c),e.update(c,n,1)}function a(l,c,h){h!==0&&(i.drawArraysInstanced(n,l,c,h),e.update(c,n,h))}function o(l,c,h){if(h===0)return;t.get("WEBGL_multi_draw").multiDrawArraysWEBGL(n,l,0,c,0,h);let d=0;for(let m=0;m<h;m++)d+=c[m];e.update(d,n,1)}this.setMode=s,this.render=r,this.renderInstances=a,this.renderMultiDraw=o}function g0(i,t,e,n){let s;function r(){if(s!==void 0)return s;if(t.has("EXT_texture_filter_anisotropic")===!0){let v=t.get("EXT_texture_filter_anisotropic");s=i.getParameter(v.MAX_TEXTURE_MAX_ANISOTROPY_EXT)}else s=0;return s}function a(v){return!(v!==Dn&&n.convert(v)!==i.getParameter(i.IMPLEMENTATION_COLOR_READ_FORMAT))}function o(v){let M=v===Ln&&(t.has("EXT_color_buffer_half_float")||t.has("EXT_color_buffer_float"));return!(v!==on&&v!==In&&!M&&n.convert(v)!==i.getParameter(i.IMPLEMENTATION_COLOR_READ_TYPE))}function l(v){if(v==="highp"){if(i.getShaderPrecisionFormat(i.VERTEX_SHADER,i.HIGH_FLOAT).precision>0&&i.getShaderPrecisionFormat(i.FRAGMENT_SHADER,i.HIGH_FLOAT).precision>0)return"highp";v="mediump"}return v==="mediump"&&i.getShaderPrecisionFormat(i.VERTEX_SHADER,i.MEDIUM_FLOAT).precision>0&&i.getShaderPrecisionFormat(i.FRAGMENT_SHADER,i.MEDIUM_FLOAT).precision>0?"mediump":"lowp"}let c=e.precision!==void 0?e.precision:"highp",h=l(c);h!==c&&(Bt("WebGLRenderer:",c,"not supported, using",h,"instead."),c=h);let u=e.reversedDepthBuffer===!0&&t.has("EXT_clip_control"),d=e.logarithmicDepthBuffer===!0&&u===!1;e.reversedDepthBuffer===!0&&u===!1&&Bt("WebGLRenderer: Unable to use reversed depth buffer due to missing EXT_clip_control extension. Fallback to default depth buffer."),e.logarithmicDepthBuffer===!0&&u===!0&&Bt("WebGLRenderer: Logarithmic depth buffer is ignored when reversed depth buffer is enabled.");let m=i.getParameter(i.MAX_TEXTURE_IMAGE_UNITS),g=i.getParameter(i.MAX_VERTEX_TEXTURE_IMAGE_UNITS),x=i.getParameter(i.MAX_TEXTURE_SIZE),f=i.getParameter(i.MAX_CUBE_MAP_TEXTURE_SIZE),p=i.getParameter(i.MAX_VERTEX_ATTRIBS),b=i.getParameter(i.MAX_VERTEX_UNIFORM_VECTORS),T=i.getParameter(i.MAX_VARYING_VECTORS),S=i.getParameter(i.MAX_FRAGMENT_UNIFORM_VECTORS),R=i.getParameter(i.MAX_SAMPLES),E=i.getParameter(i.SAMPLES);return{isWebGL2:!0,getMaxAnisotropy:r,getMaxPrecision:l,textureFormatReadable:a,textureTypeReadable:o,precision:c,logarithmicDepthBuffer:d,reversedDepthBuffer:u,maxTextures:m,maxVertexTextures:g,maxTextureSize:x,maxCubemapSize:f,maxAttributes:p,maxVertexUniforms:b,maxVaryings:T,maxFragmentUniforms:S,maxSamples:R,samples:E}}function v0(i){let t=this,e=null,n=0,s=!1,r=!1,a=new je,o=new Ht,l={value:null,needsUpdate:!1};this.uniform=l,this.numPlanes=0,this.numIntersection=0,this.init=function(u,d){let m=u.length!==0||d||n!==0||s;return s=d,n=u.length,m},this.beginShadows=function(){r=!0,h(null)},this.endShadows=function(){r=!1},this.setGlobalState=function(u,d){e=h(u,d,0)},this.setState=function(u,d,m){let g=u.clippingPlanes,x=u.clipIntersection,f=u.clipShadows,p=i.get(u);if(!s||g===null||g.length===0||r&&!f)r?h(null):c();else{let b=r?0:n,T=b*4,S=p.clippingState||null;l.value=S,S=h(g,d,T,m);for(let R=0;R!==T;++R)S[R]=e[R];p.clippingState=S,this.numIntersection=x?this.numPlanes:0,this.numPlanes+=b}};function c(){l.value!==e&&(l.value=e,l.needsUpdate=n>0),t.numPlanes=n,t.numIntersection=0}function h(u,d,m,g){let x=u!==null?u.length:0,f=null;if(x!==0){if(f=l.value,g!==!0||f===null){let p=m+x*4,b=d.matrixWorldInverse;o.getNormalMatrix(b),(f===null||f.length<p)&&(f=new Float32Array(p));for(let T=0,S=m;T!==x;++T,S+=4)a.copy(u[T]).applyMatrix4(b,o),a.normal.toArray(f,S),f[S+3]=a.constant}l.value=f,l.needsUpdate=!0}return t.numPlanes=x,t.numIntersection=0,f}}var yr=class extends pn{constructor(t=1,e={}){super(t,t,e),this.isWebGLCubeRenderTarget=!0;let n={width:t,height:t,depth:1},s=[n,n,n,n,n,n];this.texture=new $s(s),this._setTextureOptions(e),this.texture.isRenderTargetTexture=!0}fromEquirectangularTexture(t,e){this.texture.type=e.type,this.texture.colorSpace=e.colorSpace,this.texture.generateMipmaps=e.generateMipmaps,this.texture.minFilter=e.minFilter,this.texture.magFilter=e.magFilter;let n={uniforms:{tEquirect:{value:null}},vertexShader:`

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
			`},s=new vs(5,5,5),r=new kn({name:"CubemapFromEquirect",uniforms:Vi(n.uniforms),vertexShader:n.vertexShader,fragmentShader:n.fragmentShader,side:en,blending:Oi});r.uniforms.tEquirect.value=e;let a=new Sn(s,r),o=e.minFilter;return e.minFilter===ai&&(e.minFilter=tn),new xs(1,10,this).update(t,a),e.minFilter=o,a.geometry.dispose(),a.material.dispose(),this}clear(t,e=!0,n=!0,s=!0){let r=t.getRenderTarget();for(let a=0;a<6;a++)t.setRenderTarget(this,a),t.clear(e,n,s);t.setRenderTarget(r)}},Tu=256,x0=3,_0=20,Zu=256,Ju=16,y0=3,b0=new B,M0=new Xt,Ro=class i{constructor(t){this._renderer=t,this._cubeSize=0,this._sourceTarget=null,this._cubeCamera=new xs(1,10,null),this._boxMesh=new Sn(new vs(5,5,5),null),this._cubemapMaterial=null,this._equirectMaterial=null,this._blurMaterial=null,this._ggxMaterial=null,this._integrationMaterial=null}fromScene(t,e=0,n=.1,s=100,r={}){let{size:a=256,position:o=b0}=r,l=this._renderer;this._setSize(a);let c=this._allocateTarget(),h=this._getSourceTarget(!0);e>0&&(h.texture.mipmapsAutoUpdate=!1);let u=l.autoClear,d=l.autoClearColor,m=l.autoClearDepth,g=l.autoClearStencil,x=t.background;l.autoClear=!0,l.autoClearColor=!0,l.autoClearDepth=!0,l.autoClearStencil=!0,x===null&&(t.background=l.getClearColor(M0));let f=new xs(n,s,h);return f.position.copy(o),f.update(l,t),l.autoClear=u,l.autoClearColor=d,l.autoClearDepth=m,l.autoClearStencil=g,t.background=x,e>0&&(h.texture.mipmapsAutoUpdate=!0,this._blur(c,e)),this._applyPMREM(c),c}fromEquirectangular(t,e=null){return this._fromTexture(t,e)}fromCubemap(t,e=null){return this._fromTexture(t,e)}compileCubemapShader(){this._cubemapMaterial===null&&(this._cubemapMaterial=Cu(),this._compileMaterial(this._cubemapMaterial))}compileEquirectangularShader(){this._equirectMaterial===null&&(this._equirectMaterial=Au(),this._compileMaterial(this._equirectMaterial))}dispose(){this._sourceTarget!==null&&this._sourceTarget.dispose(),this._cubemapMaterial!==null&&this._cubemapMaterial.dispose(),this._equirectMaterial!==null&&this._equirectMaterial.dispose(),this._blurMaterial!==null&&this._blurMaterial.dispose(),this._ggxMaterial!==null&&this._ggxMaterial.dispose(),this._integrationMaterial!==null&&this._integrationMaterial.dispose(),this._boxMesh.geometry.dispose()}static lodToRoughness(t,e){return e>0?1-Math.sqrt(1-t/e):0}_setSize(t){this._cubeSize=Math.max(Tu,Jl(t))}_fromTexture(t,e){t.mapping===ki||t.mapping===Ms?this._setSize(t.image.length===0?Tu:t.image[0].width||t.image[0].image.width):this._setSize(t.image.width/4);let n=e||this._allocateTarget();return this._textureToCubemap(t),this._applyPMREM(n),n}_allocateTarget(){let t=this._cubeSize,e=Eu(t,!1,!1),n=Math.log2(t)-x0;for(let s=0;s<=n;s++)e.texture.mipmaps.push({width:t>>s,height:t>>s});return e.texture.name="PMREM",e.texture.isPMREMTexture=!0,e}_getSourceTarget(t=!1){let e=this._cubeSize,n=this._sourceTarget;return(n===null||n.width!==e||t&&n.depthBuffer===!1)&&(n!==null&&n.dispose(),this._sourceTarget=Eu(e,!0,t)),this._sourceTarget}_compileMaterial(t){this._boxMesh.material=t,this._renderer.compile(this._boxMesh,this._cubeCamera.children[0])}_renderCube(t,e,n){let s=this._boxMesh,r=this._cubeCamera;s.material=n,r.renderTarget=t,r.activeMipmapLevel=e;let a=t.width>>e;t.viewport.set(0,0,a,a),r.update(this._renderer,s),t.viewport.set(0,0,t.width,t.height)}_textureToCubemap(t){let e;t.mapping===ki||t.mapping===Ms?(this._cubemapMaterial===null&&(this._cubemapMaterial=Cu()),e=this._cubemapMaterial,e.uniforms.flipEnvMap.value=t.isRenderTargetTexture===!1?-1:1):(this._equirectMaterial===null&&(this._equirectMaterial=Au()),e=this._equirectMaterial),e.uniforms.envMap.value=t,this._renderCube(this._getSourceTarget(),0,e)}_applyPMREM(t){this._ggxMaterial===null&&(this._ggxMaterial=S0(),this._integrationMaterial=w0());let e=this._cubeSize,n=t.texture.mipmaps.length-1,s=this._ggxMaterial.uniforms;s.envMap.value=this._sourceTarget.texture;let r=this._integrationMaterial.uniforms;r.envMap.value=this._sourceTarget.texture,r.sourceLod.value=Math.log2(e/Ju);for(let a=0;a<=n;a++){let o=i.lodToRoughness(a,n);if(a>n-y0)r.roughness.value=o,this._renderCube(t,a,this._integrationMaterial);else{let l=o>0?Math.log2(e)+.5*Math.log2(6/(Zu*Math.pow(o,4)))+.5:0;s.roughness.value=o,s.lodBias.value=l,this._renderCube(t,a,this._ggxMaterial)}}}_blur(t,e){this._blurMaterial===null&&(this._blurMaterial=T0());let n=this._blurMaterial,s=n.uniforms,r=this._sourceTarget;s.sigma.value=Math.min(e,Math.PI)/Math.SQRT2,s.envMap.value=r.texture,this._renderCube(t,0,n),s.envMap.value=t.texture,this._renderCube(r,0,n)}};function Eu(i,t,e){return new yr(i,{minFilter:ai,generateMipmaps:t,type:Ln,colorSpace:Hs,depthBuffer:e})}function br(i,t,e){return new kn({name:i,uniforms:t,vertexShader:jt.cube_vert,fragmentShader:e,side:en,blending:Oi,depthTest:!1,depthWrite:!1})}function S0(){return br("PMREMGGXConvolution",{envMap:{value:null},roughness:{value:0},lodBias:{value:0}},`

		#define GGX_SAMPLES ${Zu}u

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
	`)}function w0(){return br("PMREMGGXIntegration",{envMap:{value:null},roughness:{value:0},sourceLod:{value:0},sourceSize:{value:Ju}},`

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
	`)}function T0(){return br("PMREMSphericalGaussianBlur",{envMap:{value:null},sigma:{value:0}},`

		#define SAMPLES ${_0}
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
	`)}function Au(){return br("PMREMEquirectangularToCubemap",{envMap:{value:null}},`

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
	`)}function Cu(){return br("PMREMCubemapToCubemap",{envMap:{value:null},flipEnvMap:{value:-1}},`

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float flipEnvMap;

		void main() {

			gl_FragColor = vec4( textureCube( envMap, vec3( flipEnvMap * vWorldDirection.x, vWorldDirection.yz ) ).rgb, 1.0 );

		}
	`)}function E0(i){let t=new WeakMap,e=new WeakMap,n=null;function s(d,m=!1){return d==null?null:m?a(d):r(d)}function r(d){if(d&&d.isTexture){let m=d.mapping;if(m===za||m===Va)if(t.has(d)){let g=t.get(d).texture;return o(g,d.mapping)}else{let g=d.image;if(g&&g.height>0){let x=new yr(g.height);return x.fromEquirectangularTexture(i,d),t.set(d,x),d.addEventListener("dispose",c),o(x.texture,d.mapping)}else return null}}return d}function a(d){if(d&&d.isTexture&&d.isPMREMTexture!==!0){let m=d.mapping,g=m===za||m===Va,x=m===ki||m===Ms;if(g||x){let f=e.get(d),p=f!==void 0?f.texture.pmremVersion:0;if(d.isRenderTargetTexture&&d.pmremVersion!==p)return n===null&&(n=new Ro(i)),f=g?n.fromEquirectangular(d,f):n.fromCubemap(d,f),f.texture.pmremVersion=d.pmremVersion,e.set(d,f),f.texture;if(f!==void 0)return f.texture;{let b=d.image;return g&&b&&b.height>0||x&&b&&l(b)?(n===null&&(n=new Ro(i)),f=g?n.fromEquirectangular(d):n.fromCubemap(d),f.texture.pmremVersion=d.pmremVersion,e.set(d,f),d.addEventListener("dispose",h),f.texture):null}}}return d}function o(d,m){return m===za?d.mapping=ki:m===Va&&(d.mapping=Ms),d}function l(d){let m=0,g=6;for(let x=0;x<g;x++)d[x]!==void 0&&m++;return m===g}function c(d){let m=d.target;m.removeEventListener("dispose",c);let g=t.get(m);g!==void 0&&(t.delete(m),g.dispose())}function h(d){let m=d.target;m.removeEventListener("dispose",h);let g=e.get(m);g!==void 0&&(e.delete(m),g.dispose())}function u(){t=new WeakMap,e=new WeakMap,n!==null&&(n.dispose(),n=null)}return{get:s,dispose:u}}function A0(i){let t={};function e(n){if(t[n]!==void 0)return t[n];let s=i.getExtension(n);return t[n]=s,s}return{has:function(n){return e(n)!==null},init:function(){e("EXT_color_buffer_float"),e("WEBGL_clip_cull_distance"),e("OES_texture_float_linear"),e("EXT_color_buffer_half_float"),e("WEBGL_multisampled_render_to_texture"),e("WEBGL_render_shared_exponent")},get:function(n){let s=e(n);return s===null&&zs("WebGLRenderer: "+n+" extension not supported."),s}}}function C0(i,t,e,n){let s={},r=new WeakMap,a=new FinalizationRegistry(g=>delete s[g]);function o(g){l(g.target)}function l(g){g.index!==null&&t.remove(g.index);for(let f in g.attributes)t.remove(g.attributes[f]);g.removeEventListener("dispose",o),delete s[g.id],a.unregister(g);let x=r.get(g);x&&(t.remove(x),r.delete(g)),n.releaseStatesOfGeometry(g),g.isInstancedBufferGeometry===!0&&delete g._maxInstanceCount,e.memory.geometries--}function c(g,x){return s[x.id]!==void 0||(x.addEventListener("dispose",o),s[x.id]=new WeakRef(x),a.register(x,x.id,x),e.memory.geometries++),x}function h(g){let x=g.attributes;for(let f in x)t.update(x[f],i.ARRAY_BUFFER)}function u(g){let x=g.index,f=g.attributes.position,p=0;if(f===void 0)return;let b=x!==null?x.array.length:f.array.length/3-1,T=f.count>=65535?Ks:Js,S=new T(Math.ceil(b/3)*6,1),R=S.array;if(x!==null){let v=x.array;p=x.version;for(let M=0,O=0;M<b;M+=3){let D=v[M+0],U=v[M+1],H=v[M+2];R[O++]=D,R[O++]=U,R[O++]=U,R[O++]=H,R[O++]=H,R[O++]=D}}else{p=f.version;for(let v=0,M=0;v<b;v+=3){let O=v+0,D=v+1,U=v+2;R[M++]=O,R[M++]=D,R[M++]=D,R[M++]=U,R[M++]=U,R[M++]=O}}S.version=p;let E=r.get(g);E&&t.remove(E),r.set(g,S)}function d(g){let x=r.get(g);if(x){let f=g.index;f!==null&&x.version<f.version&&u(g)}else u(g);return r.get(g)}function m(){for(let g in s){let x=s[g].deref();x!==void 0&&l(x)}}return{get:c,update:h,getWireframeAttribute:d,dispose:m}}function R0(i,t,e){let n;function s(u){n=u}let r,a;function o(u){r=u.type,a=u.bytesPerElement}function l(u,d){i.drawElements(n,d,r,u*a),e.update(d,n,1)}function c(u,d,m){m!==0&&(i.drawElementsInstanced(n,d,r,u*a,m),e.update(d,n,m))}function h(u,d,m){if(m===0)return;t.get("WEBGL_multi_draw").multiDrawElementsWEBGL(n,d,0,r,u,0,m);let x=0;for(let f=0;f<m;f++)x+=d[f];e.update(x,n,1)}this.setMode=s,this.setIndex=o,this.render=l,this.renderInstances=c,this.renderMultiDraw=h}function P0(i){let t={geometries:0,textures:0},e={frame:0,calls:0,triangles:0,points:0,lines:0};function n(r,a,o){switch(e.calls++,a){case i.TRIANGLES:e.triangles+=o*(r/3);break;case i.LINES:e.lines+=o*(r/2);break;case i.LINE_STRIP:e.lines+=o*(r-1);break;case i.LINE_LOOP:e.lines+=o*r;break;case i.POINTS:e.points+=o*r;break;default:Vt("WebGLInfo: Unknown draw mode:",a);break}}function s(){e.calls=0,e.triangles=0,e.points=0,e.lines=0}return{memory:t,render:e,programs:null,autoReset:!0,reset:s,update:n}}function N0(i,t,e){let n=new WeakMap,s=new Se;function r(a,o,l){let c=a.morphTargetInfluences,h=o.morphAttributes.position||o.morphAttributes.normal||o.morphAttributes.color,u=h!==void 0?h.length:0,d=n.get(o);if(d===void 0||d.count!==u){let O=function(){v.dispose(),n.delete(o),o.removeEventListener("dispose",O)};d!==void 0&&d.texture.dispose();let m=o.morphAttributes.position!==void 0,g=o.morphAttributes.normal!==void 0,x=o.morphAttributes.color!==void 0,f=o.morphAttributes.position||[],p=o.morphAttributes.normal||[],b=o.morphAttributes.color||[],T=0;m===!0&&(T=1),g===!0&&(T=2),x===!0&&(T=3);let S=o.attributes.position.count*T,R=1;S>t.maxTextureSize&&(R=Math.ceil(S/t.maxTextureSize),S=t.maxTextureSize);let E=new Float32Array(S*R*4*u),v=new qs(E,S,R,u);v.type=In,v.needsUpdate=!0;let M=T*4;for(let D=0;D<u;D++){let U=f[D],H=p[D],Z=b[D],I=S*R*4*D;for(let q=0;q<U.count;q++){let J=q*M;m===!0&&(s.fromBufferAttribute(U,q),E[I+J+0]=s.x,E[I+J+1]=s.y,E[I+J+2]=s.z,E[I+J+3]=0),g===!0&&(s.fromBufferAttribute(H,q),E[I+J+4]=s.x,E[I+J+5]=s.y,E[I+J+6]=s.z,E[I+J+7]=0),x===!0&&(s.fromBufferAttribute(Z,q),E[I+J+8]=s.x,E[I+J+9]=s.y,E[I+J+10]=s.z,E[I+J+11]=Z.itemSize===4?s.w:1)}}d={count:u,texture:v,size:new Gt(S,R)},n.set(o,d),o.addEventListener("dispose",O)}if(a.isInstancedMesh===!0&&a.morphTexture!==null)l.getUniforms().setValue(i,"morphTexture",a.morphTexture,e);else{let m=0;for(let x=0;x<c.length;x++)m+=c[x];let g=o.morphTargetsRelative?1:1-m;l.getUniforms().setValue(i,"morphTargetBaseInfluence",g),l.getUniforms().setValue(i,"morphTargetInfluences",c)}l.getUniforms().setValue(i,"morphTargetsTexture",d.texture,e),l.getUniforms().setValue(i,"morphTargetsTextureSize",d.size)}return{update:r}}function I0(i,t,e,n,s){let r=new WeakMap;function a(c){let h=s.render.frame,u=c.geometry,d=t.get(c,u);if(r.get(d)!==h&&(t.update(d),r.set(d,h)),c.isInstancedMesh&&(c.hasEventListener("dispose",l)===!1&&c.addEventListener("dispose",l),r.get(c)!==h&&(e.update(c.instanceMatrix,i.ARRAY_BUFFER),c.instanceColor!==null&&e.update(c.instanceColor,i.ARRAY_BUFFER),r.set(c,h))),c.isSkinnedMesh){let m=c.skeleton;r.get(m)!==h&&(m.update(),r.set(m,h))}return d}function o(){r=new WeakMap}function l(c){let h=c.target;h.removeEventListener("dispose",l),n.releaseStatesOfObject(h),e.remove(h.instanceMatrix),h.instanceColor!==null&&e.remove(h.instanceColor)}return{update:a,dispose:o}}var L0={[Cl]:"LINEAR_TONE_MAPPING",[Rl]:"REINHARD_TONE_MAPPING",[Pl]:"CINEON_TONE_MAPPING",[Nl]:"ACES_FILMIC_TONE_MAPPING",[Ll]:"AGX_TONE_MAPPING",[Dl]:"NEUTRAL_TONE_MAPPING",[Il]:"CUSTOM_TONE_MAPPING"};function D0(i,t,e,n,s,r){let a=new pn(t,e,{type:i,depthBuffer:s,stencilBuffer:r,samples:n?4:0,storeMultisampledDepthBuffer:!1,storeMultisampledStencilBuffer:!1,resolveDepthBuffer:!1,resolveStencilBuffer:!1}),o=null,l=null,c=null,h=new mn;h.setAttribute("position",new Ve([-1,3,0,-1,-1,0,3,-1,0],3)),h.setAttribute("uv",new Ve([0,2,0,0,2,0],2));let u=new Ta({uniforms:{tDiffuse:{value:null}},vertexShader:`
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
			}`,depthTest:!1,depthWrite:!1}),d=new Sn(h,u),m=new or(-1,1,1,-1,0,1),g=null,x=null,f=!1,p,b=null,T=[],S=!1;this.setSize=function(R,E){a.setSize(R,E),o!==null&&o.setSize(R,E),l!==null&&l.setSize(R,E);for(let v=0;v<T.length;v++){let M=T[v];M.setSize&&M.setSize(R,E)}},this.setEffects=function(R){T=R,S=T.length>0&&T[0].isRenderPass===!0;let E=a.width,v=a.height;T.length>0&&o===null&&(o=new pn(E,v,{type:Ln,depthBuffer:!1,stencilBuffer:!1}),l=new pn(E,v,{type:Ln,depthBuffer:!1,stencilBuffer:!1}));let M=s===!0&&T.some(O=>O.needsDepthTexture===!0);M!==(a.depthTexture!==null)&&(M===!0&&c===null&&(c=new ri(E,v),r===!0&&(c.format=oi,c.type=zi)),a.dispose(),a.depthTexture=M?c:null,a.resolveDepthBuffer=M,a.storeMultisampledDepthBuffer=M);for(let O=0;O<T.length;O++){let D=T[O];D.setSize&&D.setSize(E,v),M&&D.needsDepthTexture===!0&&D.setDepthTexture&&D.setDepthTexture(c)}},this.begin=function(R,E){if(f||R.toneMapping===zn&&T.length===0)return!1;if(b=E,E!==null){let v=E.width,M=E.height;(a.width!==v||a.height!==M)&&this.setSize(v,M)}return S===!1&&R.setRenderTarget(a),p=R.toneMapping,R.toneMapping=zn,!0},this.hasRenderPass=function(){return S},this.end=function(R,E){R.toneMapping=p,f=!0;let v=a,M=o;for(let O=0;O<T.length;O++){let D=T[O];D.enabled!==!1&&(D.render(R,M,v,E),D.needsSwap!==!1&&(v=M,M=M===o?l:o))}if(g!==R.outputColorSpace||x!==R.toneMapping){g=R.outputColorSpace,x=R.toneMapping,u.defines={},ie.getTransfer(g)===de&&(u.defines.SRGB_TRANSFER="");let O=L0[x];O&&(u.defines[O]=""),u.needsUpdate=!0}u.uniforms.tDiffuse.value=v.texture,R.setRenderTarget(b),R.render(d,m),b=null,f=!1},this.isCompositing=function(){return f},this.dispose=function(){a.dispose(),o!==null&&o.dispose(),l!==null&&l.dispose(),h.dispose(),u.dispose()}}var Ku=new an,$u=new ri(1,1),ju=new js(1),Qu=new qs,td=new xa,ed=new $s,Ru=[],Pu=[],Nu=new Float32Array(16),Iu=new Float32Array(9),Lu=new Float32Array(4);function Es(i,t,e){let n=i[0];if(n<=0||n>0)return i;let s=t*e,r=Ru[s];if(r===void 0&&(r=new Float32Array(s),Ru[s]=r),t!==0){n.toArray(r,0);for(let a=1,o=0;a!==t;++a)o+=e,i[a].toArray(r,o)}return r}function Ne(i,t){if(i.length!==t.length)return!1;for(let e=0,n=i.length;e<n;e++)if(i[e]!==t[e])return!1;return!0}function Ie(i,t){for(let e=0,n=t.length;e<n;e++)i[e]=t[e]}function No(i,t){let e=Pu[t];e===void 0&&(e=new Int32Array(t),Pu[t]=e);for(let n=0;n!==t;++n)e[n]=i.allocateTextureUnit();return e}function U0(i,t){let e=this.cache;e[0]!==t&&(i.uniform1f(this.addr,t),e[0]=t)}function F0(i,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y)&&(i.uniform2f(this.addr,t.x,t.y),e[0]=t.x,e[1]=t.y);else{if(Ne(e,t))return;i.uniform2fv(this.addr,t),Ie(e,t)}}function O0(i,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z)&&(i.uniform3f(this.addr,t.x,t.y,t.z),e[0]=t.x,e[1]=t.y,e[2]=t.z);else if(t.r!==void 0)(e[0]!==t.r||e[1]!==t.g||e[2]!==t.b)&&(i.uniform3f(this.addr,t.r,t.g,t.b),e[0]=t.r,e[1]=t.g,e[2]=t.b);else{if(Ne(e,t))return;i.uniform3fv(this.addr,t),Ie(e,t)}}function B0(i,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z||e[3]!==t.w)&&(i.uniform4f(this.addr,t.x,t.y,t.z,t.w),e[0]=t.x,e[1]=t.y,e[2]=t.z,e[3]=t.w);else{if(Ne(e,t))return;i.uniform4fv(this.addr,t),Ie(e,t)}}function k0(i,t){let e=this.cache,n=t.elements;if(n===void 0){if(Ne(e,t))return;i.uniformMatrix2fv(this.addr,!1,t),Ie(e,t)}else{if(Ne(e,n))return;Lu.set(n),i.uniformMatrix2fv(this.addr,!1,Lu),Ie(e,n)}}function z0(i,t){let e=this.cache,n=t.elements;if(n===void 0){if(Ne(e,t))return;i.uniformMatrix3fv(this.addr,!1,t),Ie(e,t)}else{if(Ne(e,n))return;Iu.set(n),i.uniformMatrix3fv(this.addr,!1,Iu),Ie(e,n)}}function V0(i,t){let e=this.cache,n=t.elements;if(n===void 0){if(Ne(e,t))return;i.uniformMatrix4fv(this.addr,!1,t),Ie(e,t)}else{if(Ne(e,n))return;Nu.set(n),i.uniformMatrix4fv(this.addr,!1,Nu),Ie(e,n)}}function G0(i,t){let e=this.cache;e[0]!==t&&(i.uniform1i(this.addr,t),e[0]=t)}function H0(i,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y)&&(i.uniform2i(this.addr,t.x,t.y),e[0]=t.x,e[1]=t.y);else{if(Ne(e,t))return;i.uniform2iv(this.addr,t),Ie(e,t)}}function W0(i,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z)&&(i.uniform3i(this.addr,t.x,t.y,t.z),e[0]=t.x,e[1]=t.y,e[2]=t.z);else{if(Ne(e,t))return;i.uniform3iv(this.addr,t),Ie(e,t)}}function X0(i,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z||e[3]!==t.w)&&(i.uniform4i(this.addr,t.x,t.y,t.z,t.w),e[0]=t.x,e[1]=t.y,e[2]=t.z,e[3]=t.w);else{if(Ne(e,t))return;i.uniform4iv(this.addr,t),Ie(e,t)}}function q0(i,t){let e=this.cache;e[0]!==t&&(i.uniform1ui(this.addr,t),e[0]=t)}function Y0(i,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y)&&(i.uniform2ui(this.addr,t.x,t.y),e[0]=t.x,e[1]=t.y);else{if(Ne(e,t))return;i.uniform2uiv(this.addr,t),Ie(e,t)}}function Z0(i,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z)&&(i.uniform3ui(this.addr,t.x,t.y,t.z),e[0]=t.x,e[1]=t.y,e[2]=t.z);else{if(Ne(e,t))return;i.uniform3uiv(this.addr,t),Ie(e,t)}}function J0(i,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z||e[3]!==t.w)&&(i.uniform4ui(this.addr,t.x,t.y,t.z,t.w),e[0]=t.x,e[1]=t.y,e[2]=t.z,e[3]=t.w);else{if(Ne(e,t))return;i.uniform4uiv(this.addr,t),Ie(e,t)}}function Io(i){return i.version===0&&(i.compareFunction=Xl,i.needsUpdate=!0),i}function K0(i,t,e){let n=this.cache,s=e.allocateTextureUnit();n[0]!==s&&(i.uniform1i(this.addr,s),n[0]=s);let r;this.type===i.SAMPLER_2D_SHADOW?r=Io($u):r=Ku,e.setTexture2D(t||r,s)}function $0(i,t,e){let n=this.cache,s=e.allocateTextureUnit();n[0]!==s&&(i.uniform1i(this.addr,s),n[0]=s),e.setTexture3D(t||td,s)}function j0(i,t,e){let n=this.cache,s=e.allocateTextureUnit();n[0]!==s&&(i.uniform1i(this.addr,s),n[0]=s);let r;this.type===i.SAMPLER_CUBE_SHADOW?r=Io(ju):r=ed,e.setTextureCube(t||r,s)}function Q0(i,t,e){let n=this.cache,s=e.allocateTextureUnit();n[0]!==s&&(i.uniform1i(this.addr,s),n[0]=s),e.setTexture2DArray(t||Qu,s)}function tv(i){switch(i){case 5126:return U0;case 35664:return F0;case 35665:return O0;case 35666:return B0;case 35674:return k0;case 35675:return z0;case 35676:return V0;case 5124:case 35670:return G0;case 35667:case 35671:return H0;case 35668:case 35672:return W0;case 35669:case 35673:return X0;case 5125:return q0;case 36294:return Y0;case 36295:return Z0;case 36296:return J0;case 35678:case 36198:case 36298:case 36306:case 35682:return K0;case 35679:case 36299:case 36307:return $0;case 35680:case 36300:case 36308:case 36293:return j0;case 36289:case 36303:case 36311:case 36292:return Q0}}function ev(i,t){i.uniform1fv(this.addr,t)}function nv(i,t){let e=Es(t,this.size,2);i.uniform2fv(this.addr,e)}function iv(i,t){let e=Es(t,this.size,3);i.uniform3fv(this.addr,e)}function sv(i,t){let e=Es(t,this.size,4);i.uniform4fv(this.addr,e)}function rv(i,t){let e=Es(t,this.size,4);i.uniformMatrix2fv(this.addr,!1,e)}function av(i,t){let e=Es(t,this.size,9);i.uniformMatrix3fv(this.addr,!1,e)}function ov(i,t){let e=Es(t,this.size,16);i.uniformMatrix4fv(this.addr,!1,e)}function lv(i,t){i.uniform1iv(this.addr,t)}function cv(i,t){i.uniform2iv(this.addr,t)}function hv(i,t){i.uniform3iv(this.addr,t)}function uv(i,t){i.uniform4iv(this.addr,t)}function dv(i,t){i.uniform1uiv(this.addr,t)}function fv(i,t){i.uniform2uiv(this.addr,t)}function pv(i,t){i.uniform3uiv(this.addr,t)}function mv(i,t){i.uniform4uiv(this.addr,t)}function gv(i,t,e){let n=this.cache,s=t.length,r=No(e,s);Ne(n,r)||(i.uniform1iv(this.addr,r),Ie(n,r));let a;this.type===i.SAMPLER_2D_SHADOW?a=Io($u):a=Ku;for(let o=0;o!==s;++o)e.setTexture2D(t[o]||a,r[o])}function vv(i,t,e){let n=this.cache,s=t.length,r=No(e,s);Ne(n,r)||(i.uniform1iv(this.addr,r),Ie(n,r));for(let a=0;a!==s;++a)e.setTexture3D(t[a]||td,r[a])}function xv(i,t,e){let n=this.cache,s=t.length,r=No(e,s);Ne(n,r)||(i.uniform1iv(this.addr,r),Ie(n,r));let a;this.type===i.SAMPLER_CUBE_SHADOW?a=Io(ju):a=ed;for(let o=0;o!==s;++o)e.setTextureCube(t[o]||a,r[o])}function _v(i,t,e){let n=this.cache,s=t.length,r=No(e,s);Ne(n,r)||(i.uniform1iv(this.addr,r),Ie(n,r));for(let a=0;a!==s;++a)e.setTexture2DArray(t[a]||Qu,r[a])}function yv(i){switch(i){case 5126:return ev;case 35664:return nv;case 35665:return iv;case 35666:return sv;case 35674:return rv;case 35675:return av;case 35676:return ov;case 5124:case 35670:return lv;case 35667:case 35671:return cv;case 35668:case 35672:return hv;case 35669:case 35673:return uv;case 5125:return dv;case 36294:return fv;case 36295:return pv;case 36296:return mv;case 35678:case 36198:case 36298:case 36306:case 35682:return gv;case 35679:case 36299:case 36307:return vv;case 35680:case 36300:case 36308:case 36293:return xv;case 36289:case 36303:case 36311:case 36292:return _v}}var sc=class{constructor(t,e,n){this.id=t,this.addr=n,this.cache=[],this.type=e.type,this.setValue=tv(e.type)}},rc=class{constructor(t,e,n){this.id=t,this.addr=n,this.cache=[],this.type=e.type,this.size=e.size,this.setValue=yv(e.type)}},ac=class{constructor(t){this.id=t,this.seq=[],this.map={}}setValue(t,e,n){let s=this.seq;for(let r=0,a=s.length;r!==a;++r){let o=s[r];o.setValue(t,e[o.id],n)}}},nc=/(\w+)(\])?(\[|\.)?/g;function Du(i,t){i.seq.push(t),i.map[t.id]=t}function bv(i,t,e){let n=i.name,s=n.length;for(nc.lastIndex=0;;){let r=nc.exec(n),a=nc.lastIndex,o=r[1],l=r[2]==="]",c=r[3];if(l&&(o=o|0),c===void 0||c==="["&&a+2===s){Du(e,c===void 0?new sc(o,i,t):new rc(o,i,t));break}else{let u=e.map[o];u===void 0&&(u=new ac(o),Du(e,u)),e=u}}}var Ts=class{constructor(t,e){this.seq=[],this.map={};let n=t.getProgramParameter(e,t.ACTIVE_UNIFORMS);for(let a=0;a<n;++a){let o=t.getActiveUniform(e,a),l=t.getUniformLocation(e,o.name);bv(o,l,this)}let s=[],r=[];for(let a of this.seq)a.type===t.SAMPLER_2D_SHADOW||a.type===t.SAMPLER_CUBE_SHADOW||a.type===t.SAMPLER_2D_ARRAY_SHADOW?s.push(a):r.push(a);s.length>0&&(this.seq=s.concat(r))}setValue(t,e,n,s){let r=this.map[e];r!==void 0&&r.setValue(t,n,s)}setOptional(t,e,n){let s=e[n];s!==void 0&&this.setValue(t,n,s)}static upload(t,e,n,s){for(let r=0,a=e.length;r!==a;++r){let o=e[r],l=n[o.id];l.needsUpdate!==!1&&o.setValue(t,l.value,s)}}static seqWithValue(t,e){let n=[];for(let s=0,r=t.length;s!==r;++s){let a=t[s];a.id in e&&n.push(a)}return n}};function Uu(i,t,e){let n=i.createShader(t);return i.shaderSource(n,e),i.compileShader(n),n}var Mv=37297,Sv=0;function wv(i,t){let e=i.split(`
`),n=[],s=Math.max(t-6,0),r=Math.min(t+6,e.length);for(let a=s;a<r;a++){let o=a+1;n.push(`${o===t?">":" "} ${o}: ${e[a]}`)}return n.join(`
`)}var Fu=new Ht;function Tv(i){ie._getMatrix(Fu,ie.workingColorSpace,i);let t=`mat3( ${Fu.elements.map(e=>e.toFixed(4))} )`;switch(ie.getTransfer(i)){case Ws:return[t,"LinearTransferOETF"];case de:return[t,"sRGBTransferOETF"];default:return Bt("WebGLProgram: Unsupported color space: ",i),[t,"LinearTransferOETF"]}}function Ou(i,t,e){let n=i.getShaderParameter(t,i.COMPILE_STATUS),r=(i.getShaderInfoLog(t)||"").trim();if(n&&r==="")return"";let a=/ERROR: 0:(\d+)/.exec(r);if(a){let o=parseInt(a[1]);return e.toUpperCase()+`

`+r+`

`+wv(i.getShaderSource(t),o)}else return r}function Ev(i,t){let e=Tv(t);return[`vec4 ${i}( vec4 value ) {`,`	return ${e[1]}( vec4( ${e[0]} * value.rgb, value.a ) );`,"}"].join(`
`)}var Av={[Cl]:"Linear",[Rl]:"Reinhard",[Pl]:"Cineon",[Nl]:"ACESFilmic",[Ll]:"AgX",[Dl]:"Neutral",[Il]:"Custom"};function Cv(i,t){let e=Av[t];return e===void 0?(Bt("WebGLProgram: Unsupported toneMapping:",t),"vec3 "+i+"( vec3 color ) { return LinearToneMapping( color ); }"):"vec3 "+i+"( vec3 color ) { return "+e+"ToneMapping( color ); }"}var Co=new B;function Rv(){ie.getLuminanceCoefficients(Co);let i=Co.x.toFixed(4),t=Co.y.toFixed(4),e=Co.z.toFixed(4);return["float luminance( const in vec3 rgb ) {",`	const vec3 weights = vec3( ${i}, ${t}, ${e} );`,"	return dot( weights, rgb );","}"].join(`
`)}function Pv(i){return[i.extensionClipCullDistance?"#extension GL_ANGLE_clip_cull_distance : require":"",i.extensionMultiDraw?"#extension GL_ANGLE_multi_draw : require":""].filter(_r).join(`
`)}function Nv(i){let t=[];for(let e in i){let n=i[e];n!==!1&&t.push("#define "+e+" "+n)}return t.join(`
`)}function Iv(i,t){let e={},n=i.getProgramParameter(t,i.ACTIVE_ATTRIBUTES);for(let s=0;s<n;s++){let r=i.getActiveAttrib(t,s),a=r.name,o=1;r.type===i.FLOAT_MAT2&&(o=2),r.type===i.FLOAT_MAT3&&(o=3),r.type===i.FLOAT_MAT4&&(o=4),e[a]={type:r.type,location:i.getAttribLocation(t,a),locationSize:o}}return e}function _r(i){return i!==""}function Bu(i,t){let e=t.numSpotLightShadows+t.numSpotLightMaps-t.numSpotLightShadowsWithMaps;return i.replace(/NUM_SUN_LIGHTS/g,t.numSunLights).replace(/NUM_DIR_LIGHTS/g,t.numDirLights).replace(/NUM_SPOT_LIGHTS/g,t.numSpotLights).replace(/NUM_SPOT_LIGHT_MAPS/g,t.numSpotLightMaps).replace(/NUM_SPOT_LIGHT_COORDS/g,e).replace(/NUM_RECT_AREA_LIGHTS/g,t.numRectAreaLights).replace(/NUM_POINT_LIGHTS/g,t.numPointLights).replace(/NUM_HEMI_LIGHTS/g,t.numHemiLights).replace(/NUM_SUN_LIGHT_SHADOWS/g,t.numSunLightShadows).replace(/NUM_DIR_LIGHT_SHADOWS/g,t.numDirLightShadows).replace(/NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS/g,t.numSpotLightShadowsWithMaps).replace(/NUM_SPOT_LIGHT_SHADOWS/g,t.numSpotLightShadows).replace(/NUM_POINT_LIGHT_SHADOWS/g,t.numPointLightShadows).replace(/NUM_LIGHT_PROBE_GRIDS/g,t.numLightProbeGrids)}function ku(i,t){return i.replace(/NUM_CLIPPING_PLANES/g,t.numClippingPlanes).replace(/UNION_CLIPPING_PLANES/g,t.numClippingPlanes-t.numClipIntersection)}var Lv=/^[ \t]*#include +<([\w\d./]+)>/gm;function oc(i){return i.replace(Lv,Dv)}function Dv(i,t){let e=jt[t];if(e===void 0)throw new Error("THREE.WebGLProgram: Can not resolve #include <"+t+">");return oc(e)}var Uv=/#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g;function zu(i){return i.replace(Uv,Fv)}function Fv(i,t,e,n){let s="";for(let r=parseInt(t);r<parseInt(e);r++)s+=n.replace(/\[\s*i\s*\]/g,"[ "+r+" ]").replace(/UNROLLED_LOOP_INDEX/g,r);return s}function Vu(i){let t=`precision ${i.precision} float;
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
	`;return i.precision==="highp"?t+=`
#define HIGH_PRECISION`:i.precision==="mediump"?t+=`
#define MEDIUM_PRECISION`:i.precision==="lowp"&&(t+=`
#define LOW_PRECISION`),t}var Ov={[hr]:"SHADOWMAP_TYPE_PCF",[ys]:"SHADOWMAP_TYPE_VSM"};function Bv(i){return Ov[i.shadowMapType]||"SHADOWMAP_TYPE_BASIC"}var kv={[Ms]:"ENVMAP_MODE_REFRACTION"};function zv(i){return i.envMap===!1?"ENVMAP_MODE_REFLECTION":kv[i.envMapMode]||"ENVMAP_MODE_REFLECTION"}var Vv={[Al]:"ENVMAP_BLENDING_MULTIPLY",[iu]:"ENVMAP_BLENDING_MIX",[su]:"ENVMAP_BLENDING_ADD"};function Gv(i){return i.envMap===!1?"ENVMAP_BLENDING_NONE":Vv[i.combine]||"ENVMAP_BLENDING_NONE"}function Hv(i,t,e,n){let s=i.getContext(),r=e.defines,a=e.vertexShader,o=e.fragmentShader,l=Bv(e),c=e.envMapPMREM===!0?"ENVMAP_TYPE_PMREM":"ENVMAP_TYPE_CUBE",h=zv(e),u=Gv(e),d=Pv(e),m=Nv(r),g=s.createProgram(),x,f,p=e.glslVersion?"#version "+e.glslVersion+`
`:"";e.isRawShaderMaterial?(x=["#define SHADER_TYPE "+e.shaderType,"#define SHADER_NAME "+e.shaderName,m].filter(_r).join(`
`),x.length>0&&(x+=`
`),f=["#define SHADER_TYPE "+e.shaderType,"#define SHADER_NAME "+e.shaderName,m].filter(_r).join(`
`),f.length>0&&(f+=`
`)):(x=[Vu(e),"#define SHADER_TYPE "+e.shaderType,"#define SHADER_NAME "+e.shaderName,m,e.extensionClipCullDistance?"#define USE_CLIP_DISTANCE":"",e.batching?"#define USE_BATCHING":"",e.batchingColor?"#define USE_BATCHING_COLOR":"",e.instancing?"#define USE_INSTANCING":"",e.instancingColor?"#define USE_INSTANCING_COLOR":"",e.instancingMorph?"#define USE_INSTANCING_MORPH":"",e.useFog&&e.fog?"#define USE_FOG":"",e.useFog&&e.fogExp2?"#define FOG_EXP2":"",e.map?"#define USE_MAP":"",e.envMap?"#define USE_ENVMAP":"",e.envMap?"#define "+h:"",e.lightMap?"#define USE_LIGHTMAP":"",e.aoMap?"#define USE_AOMAP":"",e.bumpMap?"#define USE_BUMPMAP":"",e.normalMap?"#define USE_NORMALMAP":"",e.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",e.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",e.displacementMap?"#define USE_DISPLACEMENTMAP":"",e.emissiveMap?"#define USE_EMISSIVEMAP":"",e.anisotropy?"#define USE_ANISOTROPY":"",e.anisotropyMap?"#define USE_ANISOTROPYMAP":"",e.clearcoatMap?"#define USE_CLEARCOATMAP":"",e.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",e.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",e.diffuseRoughnessMap?"#define USE_DIFFUSE_ROUGHNESSMAP":"",e.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",e.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",e.specularMap?"#define USE_SPECULARMAP":"",e.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",e.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",e.roughnessMap?"#define USE_ROUGHNESSMAP":"",e.metalnessMap?"#define USE_METALNESSMAP":"",e.alphaMap?"#define USE_ALPHAMAP":"",e.alphaHash?"#define USE_ALPHAHASH":"",e.transmission?"#define USE_TRANSMISSION":"",e.transmissionMap?"#define USE_TRANSMISSIONMAP":"",e.thicknessMap?"#define USE_THICKNESSMAP":"",e.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",e.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",e.mapUv?"#define MAP_UV "+e.mapUv:"",e.alphaMapUv?"#define ALPHAMAP_UV "+e.alphaMapUv:"",e.lightMapUv?"#define LIGHTMAP_UV "+e.lightMapUv:"",e.aoMapUv?"#define AOMAP_UV "+e.aoMapUv:"",e.emissiveMapUv?"#define EMISSIVEMAP_UV "+e.emissiveMapUv:"",e.bumpMapUv?"#define BUMPMAP_UV "+e.bumpMapUv:"",e.normalMapUv?"#define NORMALMAP_UV "+e.normalMapUv:"",e.displacementMapUv?"#define DISPLACEMENTMAP_UV "+e.displacementMapUv:"",e.metalnessMapUv?"#define METALNESSMAP_UV "+e.metalnessMapUv:"",e.roughnessMapUv?"#define ROUGHNESSMAP_UV "+e.roughnessMapUv:"",e.anisotropyMapUv?"#define ANISOTROPYMAP_UV "+e.anisotropyMapUv:"",e.clearcoatMapUv?"#define CLEARCOATMAP_UV "+e.clearcoatMapUv:"",e.clearcoatNormalMapUv?"#define CLEARCOAT_NORMALMAP_UV "+e.clearcoatNormalMapUv:"",e.clearcoatRoughnessMapUv?"#define CLEARCOAT_ROUGHNESSMAP_UV "+e.clearcoatRoughnessMapUv:"",e.diffuseRoughnessMapUv?"#define DIFFUSE_ROUGHNESSMAP_UV "+e.diffuseRoughnessMapUv:"",e.iridescenceMapUv?"#define IRIDESCENCEMAP_UV "+e.iridescenceMapUv:"",e.iridescenceThicknessMapUv?"#define IRIDESCENCE_THICKNESSMAP_UV "+e.iridescenceThicknessMapUv:"",e.sheenColorMapUv?"#define SHEEN_COLORMAP_UV "+e.sheenColorMapUv:"",e.sheenRoughnessMapUv?"#define SHEEN_ROUGHNESSMAP_UV "+e.sheenRoughnessMapUv:"",e.specularMapUv?"#define SPECULARMAP_UV "+e.specularMapUv:"",e.specularColorMapUv?"#define SPECULAR_COLORMAP_UV "+e.specularColorMapUv:"",e.specularIntensityMapUv?"#define SPECULAR_INTENSITYMAP_UV "+e.specularIntensityMapUv:"",e.transmissionMapUv?"#define TRANSMISSIONMAP_UV "+e.transmissionMapUv:"",e.thicknessMapUv?"#define THICKNESSMAP_UV "+e.thicknessMapUv:"",e.vertexTangents&&e.flatShading===!1?"#define USE_TANGENT":"",e.vertexNormals?"#define HAS_NORMAL":"",e.vertexColors?"#define USE_COLOR":"",e.vertexAlphas?"#define USE_COLOR_ALPHA":"",e.vertexUv1s?"#define USE_UV1":"",e.vertexUv2s?"#define USE_UV2":"",e.vertexUv3s?"#define USE_UV3":"",e.pointsUvs?"#define USE_POINTS_UV":"",e.flatShading?"#define FLAT_SHADED":"",e.skinning?"#define USE_SKINNING":"",e.morphTargets?"#define USE_MORPHTARGETS":"",e.morphNormals&&e.flatShading===!1?"#define USE_MORPHNORMALS":"",e.morphColors?"#define USE_MORPHCOLORS":"",e.morphTargetsCount>0?"#define MORPHTARGETS_TEXTURE_STRIDE "+e.morphTextureStride:"",e.morphTargetsCount>0?"#define MORPHTARGETS_COUNT "+e.morphTargetsCount:"",e.doubleSided?"#define DOUBLE_SIDED":"",e.flipSided?"#define FLIP_SIDED":"",e.shadowMapEnabled?"#define USE_SHADOWMAP":"",e.shadowMapEnabled?"#define "+l:"",e.sizeAttenuation?"#define USE_SIZEATTENUATION":"",e.numLightProbes>0?"#define USE_LIGHT_PROBES":"",e.logarithmicDepthBuffer?"#define USE_LOGARITHMIC_DEPTH_BUFFER":"",e.reversedDepthBuffer?"#define USE_REVERSED_DEPTH_BUFFER":"","uniform mat4 modelMatrix;","uniform mat4 modelViewMatrix;","uniform mat4 projectionMatrix;","uniform mat4 viewMatrix;","uniform mat3 normalMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;","#ifdef USE_INSTANCING","	attribute mat4 instanceMatrix;","#endif","#ifdef USE_INSTANCING_COLOR","	attribute vec3 instanceColor;","#endif","#ifdef USE_INSTANCING_MORPH","	uniform sampler2D morphTexture;","#endif","attribute vec3 position;","attribute vec3 normal;","attribute vec2 uv;","#ifdef USE_UV1","	attribute vec2 uv1;","#endif","#ifdef USE_UV2","	attribute vec2 uv2;","#endif","#ifdef USE_UV3","	attribute vec2 uv3;","#endif","#ifdef USE_TANGENT","	attribute vec4 tangent;","#endif","#if defined( USE_COLOR_ALPHA )","	attribute vec4 color;","#elif defined( USE_COLOR )","	attribute vec3 color;","#endif","#ifdef USE_SKINNING","	attribute vec4 skinIndex;","	attribute vec4 skinWeight;","#endif",`
`].filter(_r).join(`
`),f=[Vu(e),"#define SHADER_TYPE "+e.shaderType,"#define SHADER_NAME "+e.shaderName,m,e.useFog&&e.fog?"#define USE_FOG":"",e.useFog&&e.fogExp2?"#define FOG_EXP2":"",e.alphaToCoverage?"#define ALPHA_TO_COVERAGE":"",e.map?"#define USE_MAP":"",e.matcap?"#define USE_MATCAP":"",e.envMap?"#define USE_ENVMAP":"",e.envMap?"#define "+c:"",e.envMap?"#define "+h:"",e.envMap?"#define "+u:"",e.envMapPMREM?"#define ENVMAP_MAX_LOD "+e.envMapMaxLod+".0":"",e.envMapPMREM?"#define ENVMAP_SIZE "+e.envMapSize+".0":"",e.lightMap?"#define USE_LIGHTMAP":"",e.aoMap?"#define USE_AOMAP":"",e.bumpMap?"#define USE_BUMPMAP":"",e.normalMap?"#define USE_NORMALMAP":"",e.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",e.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",e.packedNormalMap?"#define USE_PACKED_NORMALMAP":"",e.emissiveMap?"#define USE_EMISSIVEMAP":"",e.anisotropy?"#define USE_ANISOTROPY":"",e.anisotropyMap?"#define USE_ANISOTROPYMAP":"",e.clearcoat?"#define USE_CLEARCOAT":"",e.clearcoatMap?"#define USE_CLEARCOATMAP":"",e.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",e.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",e.diffuseRoughness?"#define USE_DIFFUSE_ROUGHNESS":"",e.diffuseRoughnessMap?"#define USE_DIFFUSE_ROUGHNESSMAP":"",e.dispersion?"#define USE_DISPERSION":"",e.retroreflection?"#define USE_RETROREFLECTION":"",e.iridescence?"#define USE_IRIDESCENCE":"",e.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",e.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",e.specularMap?"#define USE_SPECULARMAP":"",e.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",e.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",e.roughnessMap?"#define USE_ROUGHNESSMAP":"",e.metalnessMap?"#define USE_METALNESSMAP":"",e.alphaMap?"#define USE_ALPHAMAP":"",e.alphaTest?"#define USE_ALPHATEST":"",e.alphaHash?"#define USE_ALPHAHASH":"",e.sheen?"#define USE_SHEEN":"",e.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",e.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",e.transmission?"#define USE_TRANSMISSION":"",e.transmissionMap?"#define USE_TRANSMISSIONMAP":"",e.thicknessMap?"#define USE_THICKNESSMAP":"",e.vertexTangents&&e.flatShading===!1?"#define USE_TANGENT":"",e.vertexColors||e.instancingColor?"#define USE_COLOR":"",e.vertexAlphas||e.batchingColor?"#define USE_COLOR_ALPHA":"",e.vertexUv1s?"#define USE_UV1":"",e.vertexUv2s?"#define USE_UV2":"",e.vertexUv3s?"#define USE_UV3":"",e.pointsUvs?"#define USE_POINTS_UV":"",e.gradientMap?"#define USE_GRADIENTMAP":"",e.flatShading?"#define FLAT_SHADED":"",e.doubleSided?"#define DOUBLE_SIDED":"",e.flipSided?"#define FLIP_SIDED":"",e.shadowMapEnabled?"#define USE_SHADOWMAP":"",e.shadowMapEnabled?"#define "+l:"",e.premultipliedAlpha?"#define PREMULTIPLIED_ALPHA":"",e.numLightProbes>0?"#define USE_LIGHT_PROBES":"",e.decodeVideoTexture?"#define DECODE_VIDEO_TEXTURE":"",e.decodeVideoTextureEmissive?"#define DECODE_VIDEO_TEXTURE_EMISSIVE":"",e.logarithmicDepthBuffer?"#define USE_LOGARITHMIC_DEPTH_BUFFER":"",e.reversedDepthBuffer?"#define USE_REVERSED_DEPTH_BUFFER":"","uniform mat4 viewMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;",e.toneMapping!==zn?"#define TONE_MAPPING":"",e.toneMapping!==zn?jt.tonemapping_pars_fragment:"",e.toneMapping!==zn?Cv("toneMapping",e.toneMapping):"",e.dithering?"#define DITHERING":"",e.opaque?"#define OPAQUE":"",jt.colorspace_pars_fragment,Ev("linearToOutputTexel",e.outputColorSpace),Rv(),e.useDepthPacking?"#define DEPTH_PACKING "+e.depthPacking:"",`
`].filter(_r).join(`
`)),a=oc(a),a=Bu(a,e),a=ku(a,e),o=oc(o),o=Bu(o,e),o=ku(o,e),a=zu(a),o=zu(o),e.isRawShaderMaterial!==!0&&(p=`#version 300 es
`,x=[d,"#define attribute in","#define varying out","#define texture2D texture"].join(`
`)+`
`+x,f=["#define varying in",e.glslVersion===ql?"":"layout(location = 0) out highp vec4 pc_fragColor;",e.glslVersion===ql?"":"#define gl_FragColor pc_fragColor","#define gl_FragDepthEXT gl_FragDepth","#define texture2D texture","#define textureCube texture","#define texture2DProj textureProj","#define texture2DLodEXT textureLod","#define texture2DProjLodEXT textureProjLod","#define textureCubeLodEXT textureLod","#define texture2DGradEXT textureGrad","#define texture2DProjGradEXT textureProjGrad","#define textureCubeGradEXT textureGrad"].join(`
`)+`
`+f);let b=p+x+a,T=p+f+o,S=Uu(s,s.VERTEX_SHADER,b),R=Uu(s,s.FRAGMENT_SHADER,T);s.attachShader(g,S),s.attachShader(g,R),e.index0AttributeName!==void 0?s.bindAttribLocation(g,0,e.index0AttributeName):e.hasPositionAttribute===!0&&s.bindAttribLocation(g,0,"position"),s.linkProgram(g);function E(D){if(i.debug.checkShaderErrors){let U=s.getProgramInfoLog(g)||"",H=s.getShaderInfoLog(S)||"",Z=s.getShaderInfoLog(R)||"",I=U.trim(),q=H.trim(),J=Z.trim(),W=!0,st=!0;if(s.getProgramParameter(g,s.LINK_STATUS)===!1)if(W=!1,typeof i.debug.onShaderError=="function")i.debug.onShaderError(s,g,S,R);else{let Y=Ou(s,S,"vertex"),it=Ou(s,R,"fragment");Vt("WebGLProgram: Shader Error "+s.getError()+" - VALIDATE_STATUS "+s.getProgramParameter(g,s.VALIDATE_STATUS)+`

Material Name: `+D.name+`
Material Type: `+D.type+`

Program Info Log: `+I+`
`+Y+`
`+it)}else I!==""?Bt("WebGLProgram: Program Info Log:",I):(q===""||J==="")&&(st=!1);st&&(D.diagnostics={runnable:W,programLog:I,vertexShader:{log:q,prefix:x},fragmentShader:{log:J,prefix:f}})}s.deleteShader(S),s.deleteShader(R),v=new Ts(s,g),M=Iv(s,g)}let v;this.getUniforms=function(){return v===void 0&&E(this),v};let M;this.getAttributes=function(){return M===void 0&&E(this),M};let O=e.rendererExtensionParallelShaderCompile===!1;return this.isReady=function(){return O===!1&&(O=s.getProgramParameter(g,Mv)),O},this.destroy=function(){n.releaseStatesOfProgram(this),s.deleteProgram(g),this.program=void 0},this.type=e.shaderType,this.name=e.shaderName,this.id=Sv++,this.cacheKey=t,this.usedTimes=1,this.program=g,this.vertexShader=S,this.fragmentShader=R,this}var Wv=0,lc=class{constructor(){this.shaderCache=new Map,this.materialCache=new Map}update(t,e,n){let s=this._getShaderCacheForMaterial(t);return s.has(e)===!1&&(s.add(e),e.usedTimes++),s.has(n)===!1&&(s.add(n),n.usedTimes++),this}remove(t){let e=this.materialCache.get(t);for(let n of e)n.usedTimes--,n.usedTimes===0&&this.shaderCache.delete(n.code);return this.materialCache.delete(t),this}getVertexShaderStage(t){return this._getShaderStage(t.vertexShader)}getFragmentShaderStage(t){return this._getShaderStage(t.fragmentShader)}dispose(){this.shaderCache.clear(),this.materialCache.clear()}_getShaderCacheForMaterial(t){let e=this.materialCache,n=e.get(t);return n===void 0&&(n=new Set,e.set(t,n)),n}_getShaderStage(t){let e=this.shaderCache,n=e.get(t);return n===void 0&&(n=new cc(t),e.set(t,n)),n}},cc=class{constructor(t){this.id=Wv++,this.code=t,this.usedTimes=0}};function Xv(i){return i===Ti||i===gr||i===vr}function qv(i,t,e,n,s,r){let a=new Ys,o=new lc,l=new Set,c=[],h=new Map,u=n.logarithmicDepthBuffer,d={MeshDepthMaterial:"depth",MeshDistanceMaterial:"distance",MeshNormalMaterial:"normal",MeshBasicMaterial:"basic",MeshLambertMaterial:"lambert",MeshPhongMaterial:"phong",MeshToonMaterial:"toon",MeshStandardMaterial:"physical",MeshPhysicalMaterial:"physical",MeshMatcapMaterial:"matcap",LineBasicMaterial:"basic",LineDashedMaterial:"dashed",PointsMaterial:"points",ShadowMaterial:"shadow",SpriteMaterial:"sprite"};function m(v){return l.add(v),v===0?"uv":`uv${v}`}function g(v,M,O,D,U,H){let Z=D.fog,I=U.geometry,q=v.isMeshStandardMaterial||v.isMeshLambertMaterial||v.isMeshPhongMaterial?D.environment:null,J=v.isMeshStandardMaterial||v.isMeshLambertMaterial&&!v.envMap||v.isMeshPhongMaterial&&!v.envMap,W=t.get(v.envMap||q,J),st=d[v.type],Y=n.precision;v.precision!==null&&(Y=n.getMaxPrecision(v.precision),Y!==v.precision&&Bt("WebGLProgram.getParameters:",v.precision,"not supported, using",Y,"instead."));let it=I.morphAttributes.position||I.morphAttributes.normal||I.morphAttributes.color,rt=it!==void 0?it.length:0,St=0;I.morphAttributes.position!==void 0&&(St=1),I.morphAttributes.normal!==void 0&&(St=2),I.morphAttributes.color!==void 0&&(St=3);let Ft,$,mt,Et;if(st){let wt=Gn[st];Ft=wt.vertexShader,$=wt.fragmentShader}else{Ft=v.vertexShader,$=v.fragmentShader;let wt=o.getVertexShaderStage(v),fe=o.getFragmentShaderStage(v);o.update(v,wt,fe),mt=wt.id,Et=fe.id}let Lt=i.getRenderTarget(),ut=i.state.buffers.depth.getReversed(),zt=U.isInstancedMesh===!0,pe=U.isBatchedMesh===!0,Ct=!!v.map,Yt=!!v.matcap,Qt=!!W,Kt=Qt&&W.isPMREMTexture===!0,Ae=!!v.aoMap,Te=!!v.lightMap,ke=!!v.bumpMap&&v.wireframe===!1,dt=!!v.normalMap,ue=!!v.displacementMap,oe=!!v.emissiveMap,Ze=!!v.metalnessMap,Je=!!v.roughnessMap,vn=v.anisotropy>0,F=v.clearcoat>0,xn=v.diffuseRoughness>0,_e=v.dispersion>0,ye=v.retroreflectivity>0,bt=v.iridescence>0,Pe=v.sheen>0,kt=v.transmission>0,Wt=vn&&!!v.anisotropyMap,w=F&&!!v.clearcoatMap,_=F&&!!v.clearcoatNormalMap,V=F&&!!v.clearcoatRoughnessMap,at=xn&&!!v.diffuseRoughnessMap,nt=bt&&!!v.iridescenceMap,ft=bt&&!!v.iridescenceThicknessMap,_t=Pe&&!!v.sheenColorMap,j=Pe&&!!v.sheenRoughnessMap,Q=!!v.specularMap,gt=!!v.specularColorMap,N=!!v.specularIntensityMap,tt=kt&&!!v.transmissionMap,K=kt&&!!v.thicknessMap,vt=!!v.gradientMap,ht=!!v.alphaMap,pt=v.alphaTest>0,Dt=!!v.alphaHash,$t=!!v.extensions,lt=zn;v.toneMapped&&(Lt===null||Lt.isXRRenderTarget===!0)&&(lt=i.toneMapping);let Ot=Kt?W.isCompressedCubeTexture?W.image[0].mipmaps:W.mipmaps:null,Zt={shaderID:st,shaderType:v.type,shaderName:v.name,vertexShader:Ft,fragmentShader:$,defines:v.defines,customVertexShaderID:mt,customFragmentShaderID:Et,isRawShaderMaterial:v.isRawShaderMaterial===!0,glslVersion:v.glslVersion,precision:Y,batching:pe,batchingColor:pe&&U._colorsTexture!==null,instancing:zt,instancingColor:zt&&U.instanceColor!==null,instancingMorph:zt&&U.morphTexture!==null,outputColorSpace:Lt===null?i.outputColorSpace:Lt.isXRRenderTarget===!0?Lt.texture.colorSpace:ie.workingColorSpace,alphaToCoverage:!!v.alphaToCoverage,map:Ct,matcap:Yt,envMap:Qt,envMapMode:Qt&&W.mapping,envMapPMREM:Kt,envMapMaxLod:Kt?Ot.length-1:null,envMapSize:Kt?Ot[0].width:null,aoMap:Ae,lightMap:Te,bumpMap:ke,normalMap:dt,displacementMap:ue,emissiveMap:oe,normalMapObjectSpace:dt&&v.normalMapType===ou,normalMapTangentSpace:dt&&v.normalMapType===Eo,packedNormalMap:dt&&v.normalMapType===Eo&&Xv(v.normalMap.format),metalnessMap:Ze,roughnessMap:Je,anisotropy:vn,anisotropyMap:Wt,clearcoat:F,clearcoatMap:w,clearcoatNormalMap:_,clearcoatRoughnessMap:V,diffuseRoughness:xn,diffuseRoughnessMap:at,dispersion:_e,retroreflection:ye,iridescence:bt,iridescenceMap:nt,iridescenceThicknessMap:ft,sheen:Pe,sheenColorMap:_t,sheenRoughnessMap:j,specularMap:Q,specularColorMap:gt,specularIntensityMap:N,transmission:kt,transmissionMap:tt,thicknessMap:K,gradientMap:vt,opaque:v.transparent===!1&&v.blending===bs&&v.alphaToCoverage===!1,alphaMap:ht,alphaTest:pt,alphaHash:Dt,combine:v.combine,mapUv:Ct&&m(v.map.channel),aoMapUv:Ae&&m(v.aoMap.channel),lightMapUv:Te&&m(v.lightMap.channel),bumpMapUv:ke&&m(v.bumpMap.channel),normalMapUv:dt&&m(v.normalMap.channel),displacementMapUv:ue&&m(v.displacementMap.channel),emissiveMapUv:oe&&m(v.emissiveMap.channel),metalnessMapUv:Ze&&m(v.metalnessMap.channel),roughnessMapUv:Je&&m(v.roughnessMap.channel),anisotropyMapUv:Wt&&m(v.anisotropyMap.channel),clearcoatMapUv:w&&m(v.clearcoatMap.channel),clearcoatNormalMapUv:_&&m(v.clearcoatNormalMap.channel),clearcoatRoughnessMapUv:V&&m(v.clearcoatRoughnessMap.channel),diffuseRoughnessMapUv:at&&m(v.diffuseRoughnessMap.channel),iridescenceMapUv:nt&&m(v.iridescenceMap.channel),iridescenceThicknessMapUv:ft&&m(v.iridescenceThicknessMap.channel),sheenColorMapUv:_t&&m(v.sheenColorMap.channel),sheenRoughnessMapUv:j&&m(v.sheenRoughnessMap.channel),specularMapUv:Q&&m(v.specularMap.channel),specularColorMapUv:gt&&m(v.specularColorMap.channel),specularIntensityMapUv:N&&m(v.specularIntensityMap.channel),transmissionMapUv:tt&&m(v.transmissionMap.channel),thicknessMapUv:K&&m(v.thicknessMap.channel),alphaMapUv:ht&&m(v.alphaMap.channel),vertexTangents:!!I.attributes.tangent&&(dt||vn),vertexNormals:!!I.attributes.normal,vertexColors:v.vertexColors,vertexAlphas:v.vertexColors===!0&&!!I.attributes.color&&I.attributes.color.itemSize===4,pointsUvs:U.isPoints===!0&&!!I.attributes.uv&&(Ct||ht),fog:!!Z,useFog:v.fog===!0,fogExp2:!!Z&&Z.isFogExp2,flatShading:v.wireframe===!1&&(v.flatShading===!0||I.attributes.normal===void 0&&dt===!1&&(v.isMeshLambertMaterial||v.isMeshPhongMaterial||v.isMeshStandardMaterial||v.isMeshPhysicalMaterial)),sizeAttenuation:v.sizeAttenuation===!0,logarithmicDepthBuffer:u,reversedDepthBuffer:ut,skinning:U.isSkinnedMesh===!0,hasPositionAttribute:I.attributes.position!==void 0,morphTargets:I.morphAttributes.position!==void 0,morphNormals:I.morphAttributes.normal!==void 0,morphColors:I.morphAttributes.color!==void 0,morphTargetsCount:rt,morphTextureStride:St,numSunLights:M.sun.length,numDirLights:M.directional.length,numPointLights:M.point.length,numSpotLights:M.spot.length,numSpotLightMaps:M.spotLightMap.length,numRectAreaLights:M.rectArea.length,numHemiLights:M.hemi.length,numSunLightShadows:M.sunShadowMap.length,numDirLightShadows:M.directionalShadowMap.length,numPointLightShadows:M.pointShadowMap.length,numSpotLightShadows:M.spotShadowMap.length,numSpotLightShadowsWithMaps:M.numSpotLightShadowsWithMaps,numLightProbes:M.numLightProbes,numLightProbeGrids:H.filter(wt=>wt.texture!==null).length,numClippingPlanes:r.numPlanes,numClipIntersection:r.numIntersection,dithering:v.dithering,shadowMapEnabled:i.shadowMap.enabled&&O.length>0,shadowMapType:i.shadowMap.type,toneMapping:lt,decodeVideoTexture:Ct&&v.map.isVideoTexture===!0&&ie.getTransfer(v.map.colorSpace)===de,decodeVideoTextureEmissive:oe&&v.emissiveMap.isVideoTexture===!0&&ie.getTransfer(v.emissiveMap.colorSpace)===de,premultipliedAlpha:v.premultipliedAlpha,doubleSided:v.side===wn,flipSided:v.side===en,useDepthPacking:v.depthPacking>=0,depthPacking:v.depthPacking||0,index0AttributeName:v.index0AttributeName,extensionClipCullDistance:$t&&v.extensions.clipCullDistance===!0&&e.has("WEBGL_clip_cull_distance"),extensionMultiDraw:($t&&v.extensions.multiDraw===!0||pe)&&e.has("WEBGL_multi_draw"),rendererExtensionParallelShaderCompile:e.has("KHR_parallel_shader_compile"),customProgramCacheKey:v.customProgramCacheKey()};return Zt.vertexUv1s=l.has(1),Zt.vertexUv2s=l.has(2),Zt.vertexUv3s=l.has(3),l.clear(),Zt}function x(v){let M=[];if(v.shaderID?M.push(v.shaderID):(M.push(v.customVertexShaderID),M.push(v.customFragmentShaderID)),v.defines!==void 0)for(let O in v.defines)M.push(O),M.push(v.defines[O]);return v.isRawShaderMaterial===!1&&(f(M,v),p(M,v),M.push(i.outputColorSpace)),M.push(v.customProgramCacheKey),M.join()}function f(v,M){v.push(M.precision),v.push(M.outputColorSpace),v.push(M.envMapMode),v.push(M.envMapPMREM),v.push(M.envMapMaxLod),v.push(M.envMapSize),v.push(M.mapUv),v.push(M.alphaMapUv),v.push(M.lightMapUv),v.push(M.aoMapUv),v.push(M.bumpMapUv),v.push(M.normalMapUv),v.push(M.displacementMapUv),v.push(M.emissiveMapUv),v.push(M.metalnessMapUv),v.push(M.roughnessMapUv),v.push(M.anisotropyMapUv),v.push(M.clearcoatMapUv),v.push(M.clearcoatNormalMapUv),v.push(M.clearcoatRoughnessMapUv),v.push(M.diffuseRoughnessMapUv),v.push(M.iridescenceMapUv),v.push(M.iridescenceThicknessMapUv),v.push(M.sheenColorMapUv),v.push(M.sheenRoughnessMapUv),v.push(M.specularMapUv),v.push(M.specularColorMapUv),v.push(M.specularIntensityMapUv),v.push(M.transmissionMapUv),v.push(M.thicknessMapUv),v.push(M.combine),v.push(M.fogExp2),v.push(M.sizeAttenuation),v.push(M.morphTargetsCount),v.push(M.numSunLights),v.push(M.numDirLights),v.push(M.numPointLights),v.push(M.numSpotLights),v.push(M.numSpotLightMaps),v.push(M.numHemiLights),v.push(M.numRectAreaLights),v.push(M.numSunLightShadows),v.push(M.numDirLightShadows),v.push(M.numPointLightShadows),v.push(M.numSpotLightShadows),v.push(M.numSpotLightShadowsWithMaps),v.push(M.numLightProbes),v.push(M.numLightProbeGrids),v.push(M.shadowMapType),v.push(M.toneMapping),v.push(M.numClippingPlanes),v.push(M.numClipIntersection),v.push(M.depthPacking)}function p(v,M){a.disableAll(),M.instancing&&a.enable(0),M.instancingColor&&a.enable(1),M.instancingMorph&&a.enable(2),M.matcap&&a.enable(3),M.envMap&&a.enable(4),M.normalMapObjectSpace&&a.enable(5),M.normalMapTangentSpace&&a.enable(6),M.clearcoat&&a.enable(7),M.iridescence&&a.enable(8),M.alphaTest&&a.enable(9),M.vertexColors&&a.enable(10),M.vertexAlphas&&a.enable(11),M.vertexUv1s&&a.enable(12),M.vertexUv2s&&a.enable(13),M.vertexUv3s&&a.enable(14),M.vertexTangents&&a.enable(15),M.anisotropy&&a.enable(16),M.alphaHash&&a.enable(17),M.batching&&a.enable(18),M.dispersion&&a.enable(19),M.retroreflection&&a.enable(24),M.diffuseRoughness&&a.enable(25),M.batchingColor&&a.enable(20),M.gradientMap&&a.enable(21),M.packedNormalMap&&a.enable(22),M.vertexNormals&&a.enable(23),v.push(a.mask),a.disableAll(),M.fog&&a.enable(0),M.useFog&&a.enable(1),M.flatShading&&a.enable(2),M.logarithmicDepthBuffer&&a.enable(3),M.reversedDepthBuffer&&a.enable(4),M.skinning&&a.enable(5),M.morphTargets&&a.enable(6),M.morphNormals&&a.enable(7),M.morphColors&&a.enable(8),M.premultipliedAlpha&&a.enable(9),M.shadowMapEnabled&&a.enable(10),M.doubleSided&&a.enable(11),M.flipSided&&a.enable(12),M.useDepthPacking&&a.enable(13),M.dithering&&a.enable(14),M.transmission&&a.enable(15),M.sheen&&a.enable(16),M.opaque&&a.enable(17),M.pointsUvs&&a.enable(18),M.decodeVideoTexture&&a.enable(19),M.decodeVideoTextureEmissive&&a.enable(20),M.alphaToCoverage&&a.enable(21),M.numLightProbeGrids>0&&a.enable(22),M.hasPositionAttribute&&a.enable(23),v.push(a.mask)}function b(v){let M=d[v.type],O;if(M){let D=Gn[M];O=Mu.clone(D.uniforms)}else O=v.uniforms;return O}function T(v,M){let O=h.get(M);return O!==void 0?++O.usedTimes:(O=new Hv(i,M,v,s),c.push(O),h.set(M,O)),O}function S(v){if(--v.usedTimes===0){let M=c.indexOf(v);c[M]=c[c.length-1],c.pop(),h.delete(v.cacheKey),v.destroy()}}function R(v){o.remove(v)}function E(){o.dispose()}return{getParameters:g,getProgramCacheKey:x,getUniforms:b,acquireProgram:T,releaseProgram:S,releaseShaderCache:R,programs:c,dispose:E}}function Yv(){let i=new WeakMap;function t(a){return i.has(a)}function e(a){let o=i.get(a);return o===void 0&&(o={},i.set(a,o)),o}function n(a){i.delete(a)}function s(a,o,l){i.get(a)[o]=l}function r(){i=new WeakMap}return{has:t,get:e,remove:n,update:s,dispose:r}}function Zv(i,t){return i.groupOrder!==t.groupOrder?i.groupOrder-t.groupOrder:i.renderOrder!==t.renderOrder?i.renderOrder-t.renderOrder:i.material.id!==t.material.id?i.material.id-t.material.id:i.materialVariant!==t.materialVariant?i.materialVariant-t.materialVariant:i.z!==t.z?i.z-t.z:i.id-t.id}function Gu(i,t){return i.groupOrder!==t.groupOrder?i.groupOrder-t.groupOrder:i.renderOrder!==t.renderOrder?i.renderOrder-t.renderOrder:i.z!==t.z?t.z-i.z:i.id-t.id}function Hu(){let i=[],t=0,e=[],n=[],s=[];function r(){t=0,e.length=0,n.length=0,s.length=0}function a(d){let m=0;return d.isInstancedMesh&&(m+=2),d.isSkinnedMesh&&(m+=1),m}function o(d,m,g,x,f,p){let b=i[t];return b===void 0?(b={id:d.id,object:d,geometry:m,material:g,materialVariant:a(d),groupOrder:x,renderOrder:d.renderOrder,z:f,group:p},i[t]=b):(b.id=d.id,b.object=d,b.geometry=m,b.material=g,b.materialVariant=a(d),b.groupOrder=x,b.renderOrder=d.renderOrder,b.z=f,b.group=p),t++,b}function l(d,m,g,x,f,p,b){b.reversedDepth===!0&&(f=-f);let T=o(d,m,g,x,f,p);g.transmission>0?n.push(T):g.transparent===!0?s.push(T):e.push(T)}function c(d,m,g,x,f,p){let b=o(d,m,g,x,f,p);g.transmission>0?n.unshift(b):g.transparent===!0?s.unshift(b):e.unshift(b)}function h(d,m){e.length>1&&e.sort(d||Zv),n.length>1&&n.sort(m||Gu),s.length>1&&s.sort(m||Gu)}function u(){for(let d=t,m=i.length;d<m;d++){let g=i[d];if(g.id===null)break;g.id=null,g.object=null,g.geometry=null,g.material=null,g.group=null}}return{opaque:e,transmissive:n,transparent:s,init:r,push:l,unshift:c,finish:u,sort:h}}function Jv(){let i=new WeakMap;function t(n,s){let r=i.get(n),a;return r===void 0?(a=new Hu,i.set(n,[a])):s>=r.length?(a=new Hu,r.push(a)):a=r[s],a}function e(){i=new WeakMap}return{get:t,dispose:e}}function Kv(){let i={};return{get:function(t){if(i[t.id]!==void 0)return i[t.id];let e;switch(t.type){case"SunLight":case"DirectionalLight":e={direction:new B,color:new Xt};break;case"SpotLight":e={position:new B,direction:new B,color:new Xt,distance:0,coneCos:0,penumbraCos:0,decay:0};break;case"PointLight":e={position:new B,color:new Xt,distance:0,decay:0};break;case"HemisphereLight":e={direction:new B,skyColor:new Xt,groundColor:new Xt};break;case"RectAreaLight":e={color:new Xt,position:new B,halfWidth:new B,halfHeight:new B};break}return i[t.id]=e,e}}}function $v(){let i={};return{get:function(t){if(i[t.id]!==void 0)return i[t.id];let e;switch(t.type){case"SunLight":case"DirectionalLight":e={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new Gt};break;case"SpotLight":e={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new Gt};break;case"PointLight":e={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new Gt,shadowCameraNear:1,shadowCameraFar:1e3};break}return i[t.id]=e,e}}}var jv=0;function Qv(i,t){return(t.castShadow?2:0)-(i.castShadow?2:0)+(t.map?1:0)-(i.map?1:0)}function tx(i){let t=new Kv,e=$v(),n={version:0,hash:{sunLength:-1,directionalLength:-1,pointLength:-1,spotLength:-1,rectAreaLength:-1,hemiLength:-1,numSunShadows:-1,numDirectionalShadows:-1,numPointShadows:-1,numSpotShadows:-1,numSpotMaps:-1,numLightProbes:-1},ambient:[0,0,0],probe:[],sun:[],sunShadow:[],sunShadowMap:[],sunShadowMatrix:[],sunShadowCascade:[],directional:[],directionalShadow:[],directionalShadowMap:[],directionalShadowMatrix:[],spot:[],spotLightMap:[],spotShadow:[],spotShadowMap:[],spotLightMatrix:[],rectArea:[],rectAreaLTC1:null,rectAreaLTC2:null,point:[],pointShadow:[],pointShadowMap:[],pointShadowMatrix:[],hemi:[],numSpotLightShadowsWithMaps:0,numLightProbes:0};for(let c=0;c<9;c++)n.probe.push(new B);let s=new B,r=new xe,a=new xe;function o(c){let h=0,u=0,d=0;for(let H=0;H<9;H++)n.probe[H].set(0,0,0);let m=0,g=0,x=0,f=0,p=0,b=0,T=0,S=0,R=0,E=0,v=0,M=0,O=0,D=0;c.sort(Qv);for(let H=0,Z=c.length;H<Z;H++){let I=c[H],q=I.color,J=I.intensity,W=I.distance,st=null;if(I.shadow&&I.shadow.map&&(I.shadow.map.texture.format===Ti?st=I.shadow.map.texture:st=I.shadow.map.depthTexture||I.shadow.map.texture),I.isAmbientLight)h+=q.r*J,u+=q.g*J,d+=q.b*J;else if(I.isLightProbe){for(let Y=0;Y<9;Y++)n.probe[Y].addScaledVector(I.sh.coefficients[Y],J);D++}else if(I.isSunLight){let Y=t.get(I);if(Y.color.copy(I.color).multiplyScalar(I.intensity),I.castShadow){let it=I.shadow,rt=e.get(I);rt.shadowIntensity=it.intensity,rt.shadowBias=it.bias,rt.shadowNormalBias=it.normalBias,rt.shadowRadius=it.radius,rt.shadowMapSize.copy(it.mapSize).multiply(it.getFrameExtents()),n.sunShadow[g]=rt,n.sunShadowMap[g]=st;let St=it.getViewportCount();for(let Ft=0;Ft<St;Ft++)n.sunShadowMatrix[x+Ft]=it.getMatrix(Ft),n.sunShadowCascade[x+Ft]=it._cascadeData[Ft];x+=St,g++}n.sun[m]=Y,m++}else if(I.isDirectionalLight){let Y=t.get(I);if(Y.color.copy(I.color).multiplyScalar(I.intensity),I.castShadow){let it=I.shadow,rt=e.get(I);rt.shadowIntensity=it.intensity,rt.shadowBias=it.bias,rt.shadowNormalBias=it.normalBias,rt.shadowRadius=it.radius,rt.shadowMapSize=it.mapSize,n.directionalShadow[f]=rt,n.directionalShadowMap[f]=st,n.directionalShadowMatrix[f]=I.shadow.matrix,R++}n.directional[f]=Y,f++}else if(I.isSpotLight){let Y=t.get(I);Y.position.setFromMatrixPosition(I.matrixWorld),Y.color.copy(q).multiplyScalar(J),Y.distance=W,Y.coneCos=Math.cos(I.angle),Y.penumbraCos=Math.cos(I.angle*(1-I.penumbra)),Y.decay=I.decay,n.spot[b]=Y;let it=I.shadow;if(I.map&&(n.spotLightMap[M]=I.map,M++,it.updateMatrices(I),I.castShadow&&O++),n.spotLightMatrix[b]=it.matrix,I.castShadow){let rt=e.get(I);rt.shadowIntensity=it.intensity,rt.shadowBias=it.bias,rt.shadowNormalBias=it.normalBias,rt.shadowRadius=it.radius,rt.shadowMapSize=it.mapSize,n.spotShadow[b]=rt,n.spotShadowMap[b]=st,v++}b++}else if(I.isRectAreaLight){let Y=t.get(I);Y.color.copy(q).multiplyScalar(J),Y.halfWidth.set(I.width*.5,0,0),Y.halfHeight.set(0,I.height*.5,0),n.rectArea[T]=Y,T++}else if(I.isPointLight){let Y=t.get(I);if(Y.color.copy(I.color).multiplyScalar(I.intensity),Y.distance=I.distance,Y.decay=I.decay,I.castShadow){let it=I.shadow,rt=e.get(I);rt.shadowIntensity=it.intensity,rt.shadowBias=it.bias,rt.shadowNormalBias=it.normalBias,rt.shadowRadius=it.radius,rt.shadowMapSize=it.mapSize,rt.shadowCameraNear=it.camera.near,rt.shadowCameraFar=it.camera.far,n.pointShadow[p]=rt,n.pointShadowMap[p]=st,n.pointShadowMatrix[p]=I.shadow.matrix,E++}n.point[p]=Y,p++}else if(I.isHemisphereLight){let Y=t.get(I);Y.skyColor.copy(I.color).multiplyScalar(J),Y.groundColor.copy(I.groundColor).multiplyScalar(J),n.hemi[S]=Y,S++}}T>0&&(i.has("OES_texture_float_linear")===!0?(n.rectAreaLTC1=Tt.LTC_FLOAT_1,n.rectAreaLTC2=Tt.LTC_FLOAT_2):(n.rectAreaLTC1=Tt.LTC_HALF_1,n.rectAreaLTC2=Tt.LTC_HALF_2)),n.ambient[0]=h,n.ambient[1]=u,n.ambient[2]=d;let U=n.hash;(U.sunLength!==m||U.directionalLength!==f||U.pointLength!==p||U.spotLength!==b||U.rectAreaLength!==T||U.hemiLength!==S||U.numSunShadows!==g||U.numDirectionalShadows!==R||U.numPointShadows!==E||U.numSpotShadows!==v||U.numSpotMaps!==M||U.numLightProbes!==D)&&(n.sun.length=m,n.directional.length=f,n.spot.length=b,n.rectArea.length=T,n.point.length=p,n.hemi.length=S,n.sunShadow.length=g,n.sunShadowMap.length=g,n.sunShadowMatrix.length=x,n.sunShadowCascade.length=x,n.directionalShadow.length=R,n.directionalShadowMap.length=R,n.directionalShadowMatrix.length=R,n.pointShadow.length=E,n.pointShadowMap.length=E,n.pointShadowMatrix.length=E,n.spotShadow.length=v,n.spotShadowMap.length=v,n.spotLightMatrix.length=v+M-O,n.spotLightMap.length=M,n.numSpotLightShadowsWithMaps=O,n.numLightProbes=D,U.sunLength=m,U.directionalLength=f,U.pointLength=p,U.spotLength=b,U.rectAreaLength=T,U.hemiLength=S,U.numSunShadows=g,U.numDirectionalShadows=R,U.numPointShadows=E,U.numSpotShadows=v,U.numSpotMaps=M,U.numLightProbes=D,n.version=jv++)}function l(c,h){let u=0,d=0,m=0,g=0,x=0,f=0,p=h.matrixWorldInverse;for(let b=0,T=c.length;b<T;b++){let S=c[b];if(S.isSunLight){let R=n.sun[u];R.direction.setFromMatrixPosition(S.matrixWorld),R.direction.transformDirection(p),u++}else if(S.isDirectionalLight){let R=n.directional[d];R.direction.setFromMatrixPosition(S.matrixWorld),s.setFromMatrixPosition(S.target.matrixWorld),R.direction.sub(s),R.direction.transformDirection(p),d++}else if(S.isSpotLight){let R=n.spot[g];R.position.setFromMatrixPosition(S.matrixWorld),R.position.applyMatrix4(p),R.direction.setFromMatrixPosition(S.matrixWorld),s.setFromMatrixPosition(S.target.matrixWorld),R.direction.sub(s),R.direction.transformDirection(p),g++}else if(S.isRectAreaLight){let R=n.rectArea[x];R.position.setFromMatrixPosition(S.matrixWorld),R.position.applyMatrix4(p),a.identity(),r.copy(S.matrixWorld),r.premultiply(p),a.extractRotation(r),R.halfWidth.set(S.width*.5,0,0),R.halfHeight.set(0,S.height*.5,0),R.halfWidth.applyMatrix4(a),R.halfHeight.applyMatrix4(a),x++}else if(S.isPointLight){let R=n.point[m];R.position.setFromMatrixPosition(S.matrixWorld),R.position.applyMatrix4(p),m++}else if(S.isHemisphereLight){let R=n.hemi[f];R.direction.setFromMatrixPosition(S.matrixWorld),R.direction.transformDirection(p),f++}}}return{setup:o,setupView:l,state:n}}function Wu(i){let t=new tx(i),e=[],n=[],s=[];function r(u){h.camera=u,e.length=0,n.length=0,s.length=0}function a(u){u.isLightProbeGrid?s.push(u):e.push(u)}function o(u){n.push(u)}function l(){t.setup(e),s.sort((u,d)=>u.priority-d.priority||u.id-d.id)}function c(u){t.setupView(e,u)}let h={lightsArray:e,shadowsArray:n,lightProbeGridArray:s,camera:null,lights:t,transmissionRenderTarget:{},textureUnits:0};return{init:r,state:h,setupLights:l,setupLightsView:c,pushLight:a,pushShadow:o}}function ex(i){let t=new WeakMap;function e(s,r=0){let a=t.get(s),o;return a===void 0?(o=new Wu(i),t.set(s,[o])):r>=a.length?(o=new Wu(i),a.push(o)):o=a[r],o}function n(){t=new WeakMap}return{get:e,dispose:n}}var nx=`void main() {
	gl_Position = vec4( position, 1.0 );
}`,ix=`uniform sampler2D shadow_pass;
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
}`,sx=[new B(1,0,0),new B(-1,0,0),new B(0,1,0),new B(0,-1,0),new B(0,0,1),new B(0,0,-1)],rx=[new B(0,-1,0),new B(0,-1,0),new B(0,0,1),new B(0,0,-1),new B(0,-1,0),new B(0,-1,0)],Xu=new xe,xr=new B,ic=new B;function ax(i,t,e){let n=new xi,s=new Gt,r=new Gt,a=new Se,o=new Ea,l=new Aa,c={},h=e.maxTextureSize,u={[wi]:en,[en]:wi,[wn]:wn},d=new kn({defines:{VSM_SAMPLES:8},uniforms:{shadow_pass:{value:null},resolution:{value:new Gt},radius:{value:4}},vertexShader:nx,fragmentShader:ix}),m=d.clone();m.defines.HORIZONTAL_PASS=1;let g=new mn;g.setAttribute("position",new dn(new Float32Array([-1,-1,.5,3,-1,.5,-1,3,.5]),3));let x=new Sn(g,d),f=this;this.enabled=!1,this.autoUpdate=!0,this.needsUpdate=!1,this.type=hr;let p=this.type;this.render=function(E,v,M){if(f.enabled===!1||f.autoUpdate===!1&&f.needsUpdate===!1||E.length===0)return;this.type===Bh&&(Bt("WebGLShadowMap: PCFSoftShadowMap has been removed. Using PCFShadowMap instead."),this.type=hr);let O=i.getRenderTarget(),D=i.getActiveCubeFace(),U=i.getActiveMipmapLevel(),H=i.state;H.setBlending(Oi),H.buffers.depth.getReversed()===!0?H.buffers.color.setClear(0,0,0,0):H.buffers.color.setClear(1,1,1,1),H.buffers.depth.setTest(!0),H.setScissorTest(!1);let Z=p!==this.type;Z&&v.traverse(function(I){I.material&&(Array.isArray(I.material)?I.material.forEach(q=>q.needsUpdate=!0):I.material.needsUpdate=!0)});for(let I=0,q=E.length;I<q;I++){let J=E[I],W=J.shadow;if(W===void 0){Bt("WebGLShadowMap:",J,"has no shadow.");continue}if(W.autoUpdate===!1&&W.needsUpdate===!1)continue;s.copy(W.mapSize);let st=W.getFrameExtents();s.multiply(st),r.copy(W.mapSize),(s.x>h||s.y>h)&&(s.x>h&&(r.x=Math.floor(h/st.x),s.x=r.x*st.x,W.mapSize.x=r.x),s.y>h&&(r.y=Math.floor(h/st.y),s.y=r.y*st.y,W.mapSize.y=r.y));let Y=i.state.buffers.depth.getReversed();if(W.camera._reversedDepth=Y,W.map===null||Z===!0){if(W.map!==null&&(W.map.depthTexture!==null&&(W.map.depthTexture.dispose(),W.map.depthTexture=null),W.map.dispose()),this.type===ys){if(J.isPointLight){Bt("WebGLShadowMap: VSM shadow maps are not supported for PointLights. Use PCF or BasicShadowMap instead.");continue}W.map=new pn(s.x,s.y,{format:Ti,type:Ln,minFilter:tn,magFilter:tn,generateMipmaps:!1}),W.map.texture.name=J.name+".shadowMap",W.map.depthTexture=new ri(s.x,s.y,In),W.map.depthTexture.name=J.name+".shadowMapDepth",W.map.depthTexture.format=ni,W.map.depthTexture.compareFunction=null,W.map.depthTexture.minFilter=Be,W.map.depthTexture.magFilter=Be}else J.isPointLight?(W.map=new yr(s.x),W.map.depthTexture=new js(s.x,Nn)):(W.map=new pn(s.x,s.y),W.map.depthTexture=new ri(s.x,s.y,Nn)),W.map.depthTexture.name=J.name+".shadowMap",W.map.depthTexture.format=ni,this.type===hr?(W.map.depthTexture.compareFunction=Y?Wl:Hl,W.map.depthTexture.minFilter=tn,W.map.depthTexture.magFilter=tn):(W.map.depthTexture.compareFunction=null,W.map.depthTexture.minFilter=Be,W.map.depthTexture.magFilter=Be);W.camera.updateProjectionMatrix()}W.map.isWebGLCubeRenderTarget!==!0&&(W.map.width!==s.x||W.map.height!==s.y)&&W.map.setSize(s.x,s.y);let it=W.map.isWebGLCubeRenderTarget?6:W.getViewportCount();J.isPointLight!==!0&&W.updateMatrices(J,M);let rt=(W.camera.layers.mask&4294967294)!==0?W.camera.layers:M.layers;for(let St=0;St<it;St++){let Ft=W.getCamera(St);if(J.isPointLight){let $=W.camera,mt=W.matrix,Et=J.distance||$.far;Et!==$.far&&($.far=Et,$.updateProjectionMatrix()),xr.setFromMatrixPosition(J.matrixWorld),$.position.copy(xr),ic.copy($.position),ic.add(sx[St]),$.up.copy(rx[St]),$.lookAt(ic),$.updateMatrixWorld(),mt.makeTranslation(-xr.x,-xr.y,-xr.z),Xu.multiplyMatrices($.projectionMatrix,$.matrixWorldInverse),W._frustum.setFromProjectionMatrix(Xu,$.coordinateSystem,$.reversedDepth)}if(W.map.isWebGLCubeRenderTarget)i.setRenderTarget(W.map,St),i.clear();else{St===0&&(i.setRenderTarget(W.map),i.clear());let $=W.getViewport(St);a.set(r.x*$.x,r.y*$.y,r.x*$.z,r.y*$.w),H.viewport(a)}n=W.getFrustum(St),S(v,M,Ft,J,rt,this.type)}W.isPointLightShadow!==!0&&this.type===ys&&b(W,M),W.needsUpdate=!1}p=this.type,f.needsUpdate=!1,i.setRenderTarget(O,D,U)};function b(E,v){let M=t.update(x);d.defines.VSM_SAMPLES!==E.blurSamples&&(d.defines.VSM_SAMPLES=E.blurSamples,m.defines.VSM_SAMPLES=E.blurSamples,d.needsUpdate=!0,m.needsUpdate=!0),E.mapPass===null?E.mapPass=new pn(s.x,s.y,{format:Ti,type:Ln}):(E.mapPass.width!==E.map.width||E.mapPass.height!==E.map.height)&&E.mapPass.setSize(E.map.width,E.map.height),d.uniforms.shadow_pass.value=E.map.depthTexture,d.uniforms.resolution.value.set(E.map.width,E.map.height),d.uniforms.radius.value=E.radius,i.setRenderTarget(E.mapPass),i.clear(),i.renderBufferDirect(v,null,M,d,x,null),m.uniforms.shadow_pass.value=E.mapPass.texture,m.uniforms.resolution.value.set(E.map.width,E.map.height),m.uniforms.radius.value=E.radius,i.setRenderTarget(E.map),i.clear(),i.renderBufferDirect(v,null,M,m,x,null)}function T(E,v,M,O){let D=null,U=M.isPointLight===!0?E.customDistanceMaterial:E.customDepthMaterial;if(U!==void 0)D=U;else if(D=M.isPointLight===!0?l:o,i.localClippingEnabled&&v.clipShadows===!0&&Array.isArray(v.clippingPlanes)&&v.clippingPlanes.length!==0||v.displacementMap&&v.displacementScale!==0||v.alphaMap&&v.alphaTest>0||v.map&&v.alphaTest>0||v.alphaToCoverage===!0){let H=D.uuid,Z=v.uuid,I=c[H];I===void 0&&(I={},c[H]=I);let q=I[Z];q===void 0&&(q=D.clone(),I[Z]=q,v.addEventListener("dispose",R)),D=q}if(D.visible=v.visible,D.wireframe=v.wireframe,O===ys?D.side=v.shadowSide!==null?v.shadowSide:v.side:D.side=v.shadowSide!==null?v.shadowSide:u[v.side],D.alphaMap=v.alphaMap,D.alphaTest=v.alphaToCoverage===!0?.5:v.alphaTest,D.map=v.map,D.clipShadows=v.clipShadows,D.clippingPlanes=v.clippingPlanes,D.clipIntersection=v.clipIntersection,D.displacementMap=v.displacementMap,D.displacementScale=v.displacementScale,D.displacementBias=v.displacementBias,D.wireframeLinewidth=v.wireframeLinewidth,D.linewidth=v.linewidth,M.isPointLight===!0&&D.isMeshDistanceMaterial===!0){let H=i.properties.get(D);H.light=M}return D}function S(E,v,M,O,D,U){if(E.visible===!1)return;if(E.layers.test(D)&&(E.isMesh||E.isLine||E.isPoints)&&(E.castShadow||E.receiveShadow&&U===ys)&&(!E.frustumCulled||E.intersectsFrustum(n))){E.modelViewMatrix.multiplyMatrices(M.matrixWorldInverse,E.matrixWorld);let I=t.update(E),q=E.material;if(Array.isArray(q)){let J=I.groups;for(let W=0,st=J.length;W<st;W++){let Y=J[W],it=q[Y.materialIndex];if(it&&it.visible){let rt=T(E,it,O,U);E.onBeforeShadow(i,E,v,M,I,rt,Y),i.renderBufferDirect(M,null,I,rt,E,Y),E.onAfterShadow(i,E,v,M,I,rt,Y)}}}else if(q.visible){let J=T(E,q,O,U);E.onBeforeShadow(i,E,v,M,I,J,null),i.renderBufferDirect(M,null,I,J,E,null),E.onAfterShadow(i,E,v,M,I,J,null)}}let Z=E.children;for(let I=0,q=Z.length;I<q;I++)S(Z[I],v,M,O,D,U)}function R(E){E.target.removeEventListener("dispose",R);for(let M in c){let O=c[M],D=E.target.uuid;D in O&&(O[D].dispose(),delete O[D])}}}function ox(i,t){function e(){let N=!1,tt=new Se,K=null,vt=new Se(0,0,0,0);return{setMask:function(ht){K!==ht&&!N&&(i.colorMask(ht,ht,ht,ht),K=ht)},setLocked:function(ht){N=ht},setClear:function(ht,pt,Dt,$t,lt){lt===!0&&(ht*=$t,pt*=$t,Dt*=$t),tt.set(ht,pt,Dt,$t),vt.equals(tt)===!1&&(i.clearColor(ht,pt,Dt,$t),vt.copy(tt))},reset:function(){N=!1,K=null,vt.set(-1,0,0,0)}}}function n(){let N=!1,tt=!1,K=null,vt=null,ht=null;return{setReversed:function(pt){if(tt!==pt){let Dt=t.get("EXT_clip_control");pt?Dt.clipControlEXT(Dt.LOWER_LEFT_EXT,Dt.ZERO_TO_ONE_EXT):Dt.clipControlEXT(Dt.LOWER_LEFT_EXT,Dt.NEGATIVE_ONE_TO_ONE_EXT),tt=pt;let $t=ht;ht=null,this.setClear($t)}},getReversed:function(){return tt},setTest:function(pt){pt?ut(i.DEPTH_TEST):zt(i.DEPTH_TEST)},setMask:function(pt){K!==pt&&!N&&(i.depthMask(pt),K=pt)},setFunc:function(pt){if(tt&&(pt=xu[pt]),vt!==pt){switch(pt){case aa:i.depthFunc(i.NEVER);break;case oa:i.depthFunc(i.ALWAYS);break;case la:i.depthFunc(i.LESS);break;case hs:i.depthFunc(i.LEQUAL);break;case ca:i.depthFunc(i.EQUAL);break;case ha:i.depthFunc(i.GEQUAL);break;case ua:i.depthFunc(i.GREATER);break;case da:i.depthFunc(i.NOTEQUAL);break;default:i.depthFunc(i.LEQUAL)}vt=pt}},setLocked:function(pt){N=pt},setClear:function(pt){ht!==pt&&(ht=pt,tt&&(pt=1-pt),i.clearDepth(pt))},reset:function(){N=!1,K=null,vt=null,ht=null,tt=!1}}}function s(){let N=!1,tt=null,K=null,vt=null,ht=null,pt=null,Dt=null,$t=null,lt=null;return{setTest:function(Ot){N||(Ot?ut(i.STENCIL_TEST):zt(i.STENCIL_TEST))},setMask:function(Ot){tt!==Ot&&!N&&(i.stencilMask(Ot),tt=Ot)},setFunc:function(Ot,Zt,wt){(K!==Ot||vt!==Zt||ht!==wt)&&(i.stencilFunc(Ot,Zt,wt),K=Ot,vt=Zt,ht=wt)},setOp:function(Ot,Zt,wt){(pt!==Ot||Dt!==Zt||$t!==wt)&&(i.stencilOp(Ot,Zt,wt),pt=Ot,Dt=Zt,$t=wt)},setLocked:function(Ot){N=Ot},setClear:function(Ot){lt!==Ot&&(i.clearStencil(Ot),lt=Ot)},reset:function(){N=!1,tt=null,K=null,vt=null,ht=null,pt=null,Dt=null,$t=null,lt=null}}}let r=new e,a=new n,o=new s,l={},c=new WeakMap,h={},u={},d={},m=new WeakMap,g=[],x=null,f=!1,p=null,b=null,T=null,S=null,R=null,E=null,v=null,M=new Xt(0,0,0),O=0,D=!1,U=null,H=null,Z=null,I=null,q=null,J=i.getParameter(i.MAX_COMBINED_TEXTURE_IMAGE_UNITS),W=!1,st=0,Y=i.getParameter(i.VERSION);Y.indexOf("WebGL")!==-1?(st=parseFloat(/^WebGL (\d)/.exec(Y)[1]),W=st>=1):Y.indexOf("OpenGL ES")!==-1&&(st=parseFloat(/^OpenGL ES (\d)/.exec(Y)[1]),W=st>=2);let it=null,rt={},St=i.getParameter(i.SCISSOR_BOX),Ft=i.getParameter(i.VIEWPORT),$=new Se().fromArray(St),mt=new Se().fromArray(Ft);function Et(N,tt,K,vt){let ht=new Uint8Array(4),pt=i.createTexture();i.bindTexture(N,pt),i.texParameteri(N,i.TEXTURE_MIN_FILTER,i.NEAREST),i.texParameteri(N,i.TEXTURE_MAG_FILTER,i.NEAREST);for(let Dt=0;Dt<K;Dt++)N===i.TEXTURE_3D||N===i.TEXTURE_2D_ARRAY?i.texImage3D(tt,0,i.RGBA,1,1,vt,0,i.RGBA,i.UNSIGNED_BYTE,ht):i.texImage2D(tt+Dt,0,i.RGBA,1,1,0,i.RGBA,i.UNSIGNED_BYTE,ht);return pt}let Lt={};Lt[i.TEXTURE_2D]=Et(i.TEXTURE_2D,i.TEXTURE_2D,1),Lt[i.TEXTURE_CUBE_MAP]=Et(i.TEXTURE_CUBE_MAP,i.TEXTURE_CUBE_MAP_POSITIVE_X,6),Lt[i.TEXTURE_2D_ARRAY]=Et(i.TEXTURE_2D_ARRAY,i.TEXTURE_2D_ARRAY,1,1),Lt[i.TEXTURE_3D]=Et(i.TEXTURE_3D,i.TEXTURE_3D,1,1),r.setClear(0,0,0,1),a.setClear(1),o.setClear(0),ut(i.DEPTH_TEST),a.setFunc(hs),ke(!1),dt(bl),ut(i.CULL_FACE),Ae(Oi);function ut(N){h[N]!==!0&&(i.enable(N),h[N]=!0)}function zt(N){h[N]!==!1&&(i.disable(N),h[N]=!1)}function pe(N,tt){return d[N]!==tt?(i.bindFramebuffer(N,tt),d[N]=tt,N===i.DRAW_FRAMEBUFFER&&(d[i.FRAMEBUFFER]=tt),N===i.FRAMEBUFFER&&(d[i.DRAW_FRAMEBUFFER]=tt),!0):!1}function Ct(N,tt){let K=g,vt=!1;if(N){K=m.get(tt),K===void 0&&(K=[],m.set(tt,K));let ht=N.textures;if(K.length!==ht.length||K[0]!==i.COLOR_ATTACHMENT0){for(let pt=0,Dt=ht.length;pt<Dt;pt++)K[pt]=i.COLOR_ATTACHMENT0+pt;K.length=ht.length,vt=!0}}else K[0]!==i.BACK&&(K[0]=i.BACK,vt=!0);vt&&i.drawBuffers(K)}function Yt(N){return x!==N?(i.useProgram(N),x=N,!0):!1}let Qt={[Bi]:i.FUNC_ADD,[zh]:i.FUNC_SUBTRACT,[Vh]:i.FUNC_REVERSE_SUBTRACT};Qt[Gh]=i.MIN,Qt[Hh]=i.MAX;let Kt={[Wh]:i.ZERO,[Xh]:i.ONE,[qh]:i.SRC_COLOR,[Tl]:i.SRC_ALPHA,[jh]:i.SRC_ALPHA_SATURATE,[Kh]:i.DST_COLOR,[Zh]:i.DST_ALPHA,[Yh]:i.ONE_MINUS_SRC_COLOR,[El]:i.ONE_MINUS_SRC_ALPHA,[$h]:i.ONE_MINUS_DST_COLOR,[Jh]:i.ONE_MINUS_DST_ALPHA,[Qh]:i.CONSTANT_COLOR,[tu]:i.ONE_MINUS_CONSTANT_COLOR,[eu]:i.CONSTANT_ALPHA,[nu]:i.ONE_MINUS_CONSTANT_ALPHA};function Ae(N,tt,K,vt,ht,pt,Dt,$t,lt,Ot){if(N===Oi){f===!0&&(zt(i.BLEND),f=!1);return}if(f===!1&&(ut(i.BLEND),f=!0),N!==kh){if(N!==p||Ot!==D){if((b!==Bi||R!==Bi)&&(i.blendEquation(i.FUNC_ADD),b=Bi,R=Bi),Ot)switch(N){case bs:i.blendFuncSeparate(i.ONE,i.ONE_MINUS_SRC_ALPHA,i.ONE,i.ONE_MINUS_SRC_ALPHA);break;case Ml:i.blendFunc(i.ONE,i.ONE);break;case Sl:i.blendFuncSeparate(i.ZERO,i.ONE_MINUS_SRC_COLOR,i.ZERO,i.ONE);break;case wl:i.blendFuncSeparate(i.DST_COLOR,i.ONE_MINUS_SRC_ALPHA,i.ZERO,i.ONE);break;default:Vt("WebGLState: Invalid blending: ",N);break}else switch(N){case bs:i.blendFuncSeparate(i.SRC_ALPHA,i.ONE_MINUS_SRC_ALPHA,i.ONE,i.ONE_MINUS_SRC_ALPHA);break;case Ml:i.blendFuncSeparate(i.SRC_ALPHA,i.ONE,i.ONE,i.ONE);break;case Sl:Vt("WebGLState: SubtractiveBlending requires material.premultipliedAlpha = true");break;case wl:Vt("WebGLState: MultiplyBlending requires material.premultipliedAlpha = true");break;default:Vt("WebGLState: Invalid blending: ",N);break}T=null,S=null,E=null,v=null,M.set(0,0,0),O=0,p=N,D=Ot}return}ht=ht||tt,pt=pt||K,Dt=Dt||vt,(tt!==b||ht!==R)&&(i.blendEquationSeparate(Qt[tt],Qt[ht]),b=tt,R=ht),(K!==T||vt!==S||pt!==E||Dt!==v)&&(i.blendFuncSeparate(Kt[K],Kt[vt],Kt[pt],Kt[Dt]),T=K,S=vt,E=pt,v=Dt),($t.equals(M)===!1||lt!==O)&&(i.blendColor($t.r,$t.g,$t.b,lt),M.copy($t),O=lt),p=N,D=!1}function Te(N,tt){N.side===wn?zt(i.CULL_FACE):ut(i.CULL_FACE);let K=N.side===en;tt&&(K=!K),ke(K),N.blending===bs&&N.transparent===!1?Ae(Oi):Ae(N.blending,N.blendEquation,N.blendSrc,N.blendDst,N.blendEquationAlpha,N.blendSrcAlpha,N.blendDstAlpha,N.blendColor,N.blendAlpha,N.premultipliedAlpha),a.setFunc(N.depthFunc),a.setTest(N.depthTest),a.setMask(N.depthWrite),r.setMask(N.colorWrite);let vt=N.stencilWrite;o.setTest(vt),vt&&(o.setMask(N.stencilWriteMask),o.setFunc(N.stencilFunc,N.stencilRef,N.stencilFuncMask),o.setOp(N.stencilFail,N.stencilZFail,N.stencilZPass)),oe(N.polygonOffset,N.polygonOffsetFactor,N.polygonOffsetUnits),N.alphaToCoverage===!0?ut(i.SAMPLE_ALPHA_TO_COVERAGE):zt(i.SAMPLE_ALPHA_TO_COVERAGE)}function ke(N){U!==N&&(N?i.frontFace(i.CW):i.frontFace(i.CCW),U=N)}function dt(N){N!==Fh?(ut(i.CULL_FACE),N!==H&&(N===bl?i.cullFace(i.BACK):N===Oh?i.cullFace(i.FRONT):i.cullFace(i.FRONT_AND_BACK))):zt(i.CULL_FACE),H=N}function ue(N){N!==Z&&(W&&i.lineWidth(N),Z=N)}function oe(N,tt,K){N?(ut(i.POLYGON_OFFSET_FILL),(I!==tt||q!==K)&&(I=tt,q=K,a.getReversed()&&(tt=-tt,K=-K),i.polygonOffset(tt,K))):zt(i.POLYGON_OFFSET_FILL)}function Ze(N){N?ut(i.SCISSOR_TEST):zt(i.SCISSOR_TEST)}function Je(N){N===void 0&&(N=i.TEXTURE0+J-1),it!==N&&(i.activeTexture(N),it=N)}function vn(N,tt,K){K===void 0&&(it===null?K=i.TEXTURE0+J-1:K=it);let vt=rt[K];vt===void 0&&(vt={type:void 0,texture:void 0},rt[K]=vt),(vt.type!==N||vt.texture!==tt)&&(it!==K&&(i.activeTexture(K),it=K),i.bindTexture(N,tt||Lt[N]),vt.type=N,vt.texture=tt)}function F(){let N=rt[it];N!==void 0&&N.type!==void 0&&(i.bindTexture(N.type,null),N.type=void 0,N.texture=void 0)}function xn(){try{i.compressedTexImage2D(...arguments)}catch(N){Vt("WebGLState:",N)}}function _e(){try{i.compressedTexImage3D(...arguments)}catch(N){Vt("WebGLState:",N)}}function ye(){try{i.texSubImage2D(...arguments)}catch(N){Vt("WebGLState:",N)}}function bt(){try{i.texSubImage3D(...arguments)}catch(N){Vt("WebGLState:",N)}}function Pe(){try{i.compressedTexSubImage2D(...arguments)}catch(N){Vt("WebGLState:",N)}}function kt(){try{i.compressedTexSubImage3D(...arguments)}catch(N){Vt("WebGLState:",N)}}function Wt(){try{i.texStorage2D(...arguments)}catch(N){Vt("WebGLState:",N)}}function w(){try{i.texStorage3D(...arguments)}catch(N){Vt("WebGLState:",N)}}function _(){try{i.texImage2D(...arguments)}catch(N){Vt("WebGLState:",N)}}function V(){try{i.texImage3D(...arguments)}catch(N){Vt("WebGLState:",N)}}function at(N){return u[N]!==void 0?u[N]:i.getParameter(N)}function nt(N,tt){u[N]!==tt&&(i.pixelStorei(N,tt),u[N]=tt)}function ft(N){$.equals(N)===!1&&(i.scissor(N.x,N.y,N.z,N.w),$.copy(N))}function _t(N){mt.equals(N)===!1&&(i.viewport(N.x,N.y,N.z,N.w),mt.copy(N))}function j(N,tt){let K=c.get(tt);K===void 0&&(K=new WeakMap,c.set(tt,K));let vt=K.get(N);vt===void 0&&(vt=i.getUniformBlockIndex(tt,N.name),i.uniformBlockBinding(tt,vt,vt),K.set(N,vt))}function Q(N,tt,K){let ht=c.get(tt).get(N);l[ht]!==K&&(i.bindBufferBase(i.UNIFORM_BUFFER,ht,K),l[ht]=K)}function gt(){i.disable(i.BLEND),i.disable(i.CULL_FACE),i.disable(i.DEPTH_TEST),i.disable(i.POLYGON_OFFSET_FILL),i.disable(i.SCISSOR_TEST),i.disable(i.STENCIL_TEST),i.disable(i.SAMPLE_ALPHA_TO_COVERAGE),i.blendEquation(i.FUNC_ADD),i.blendFunc(i.ONE,i.ZERO),i.blendFuncSeparate(i.ONE,i.ZERO,i.ONE,i.ZERO),i.blendColor(0,0,0,0),i.colorMask(!0,!0,!0,!0),i.clearColor(0,0,0,0),i.depthMask(!0),i.depthFunc(i.LESS),a.setReversed(!1),i.clearDepth(1),i.stencilMask(4294967295),i.stencilFunc(i.ALWAYS,0,4294967295),i.stencilOp(i.KEEP,i.KEEP,i.KEEP),i.clearStencil(0),i.cullFace(i.BACK),i.frontFace(i.CCW),i.polygonOffset(0,0),i.activeTexture(i.TEXTURE0),i.bindFramebuffer(i.FRAMEBUFFER,null),i.bindFramebuffer(i.DRAW_FRAMEBUFFER,null),i.bindFramebuffer(i.READ_FRAMEBUFFER,null),i.useProgram(null),i.lineWidth(1),i.scissor(0,0,i.canvas.width,i.canvas.height),i.viewport(0,0,i.canvas.width,i.canvas.height),i.pixelStorei(i.PACK_ALIGNMENT,4),i.pixelStorei(i.UNPACK_ALIGNMENT,4),i.pixelStorei(i.UNPACK_FLIP_Y_WEBGL,!1),i.pixelStorei(i.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),i.pixelStorei(i.UNPACK_COLORSPACE_CONVERSION_WEBGL,i.BROWSER_DEFAULT_WEBGL),i.pixelStorei(i.PACK_ROW_LENGTH,0),i.pixelStorei(i.PACK_SKIP_PIXELS,0),i.pixelStorei(i.PACK_SKIP_ROWS,0),i.pixelStorei(i.UNPACK_ROW_LENGTH,0),i.pixelStorei(i.UNPACK_IMAGE_HEIGHT,0),i.pixelStorei(i.UNPACK_SKIP_PIXELS,0),i.pixelStorei(i.UNPACK_SKIP_ROWS,0),i.pixelStorei(i.UNPACK_SKIP_IMAGES,0),h={},u={},it=null,rt={},d={},l={},m=new WeakMap,g=[],x=null,f=!1,p=null,b=null,T=null,S=null,R=null,E=null,v=null,M=new Xt(0,0,0),O=0,D=!1,U=null,H=null,Z=null,I=null,q=null,$.set(0,0,i.canvas.width,i.canvas.height),mt.set(0,0,i.canvas.width,i.canvas.height),r.reset(),a.reset(),o.reset()}return{buffers:{color:r,depth:a,stencil:o},enable:ut,disable:zt,bindFramebuffer:pe,drawBuffers:Ct,useProgram:Yt,setBlending:Ae,setMaterial:Te,setFlipSided:ke,setCullFace:dt,setLineWidth:ue,setPolygonOffset:oe,setScissorTest:Ze,activeTexture:Je,bindTexture:vn,unbindTexture:F,compressedTexImage2D:xn,compressedTexImage3D:_e,texImage2D:_,texImage3D:V,pixelStorei:nt,getParameter:at,updateUBOMapping:j,uniformBlockBinding:Q,texStorage2D:Wt,texStorage3D:w,texSubImage2D:ye,texSubImage3D:bt,compressedTexSubImage2D:Pe,compressedTexSubImage3D:kt,scissor:ft,viewport:_t,reset:gt}}function lx(i,t,e,n,s,r,a){let o=t.has("WEBGL_multisampled_render_to_texture")?t.get("WEBGL_multisampled_render_to_texture"):null,l=typeof navigator>"u"?!1:/OculusBrowser/g.test(navigator.userAgent),c=new Gt,h=new WeakMap,u=new Set,d,m=new WeakMap,g=new Set,x=new FinalizationRegistry(w=>g.delete(w)),f=!1;try{f=typeof OffscreenCanvas<"u"&&new OffscreenCanvas(1,1).getContext("2d")!==null}catch{}function p(w,_){return f?new OffscreenCanvas(w,_):Xs("canvas")}function b(w,_,V){let at=1,nt=Wt(w);if((nt.width>V||nt.height>V)&&(at=V/Math.max(nt.width,nt.height)),at<1)if(typeof HTMLImageElement<"u"&&w instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&w instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&w instanceof ImageBitmap||typeof VideoFrame<"u"&&w instanceof VideoFrame){let ft=Math.floor(at*nt.width),_t=Math.floor(at*nt.height);d===void 0&&(d=p(ft,_t));let j=_?p(ft,_t):d;return j.width=ft,j.height=_t,j.getContext("2d").drawImage(w,0,0,ft,_t),Bt("WebGLRenderer: Texture has been resized from ("+nt.width+"x"+nt.height+") to ("+ft+"x"+_t+")."),j}else return"data"in w&&Bt("WebGLRenderer: Image in DataTexture is too big ("+nt.width+"x"+nt.height+")."),w;return w}function T(w){return w.generateMipmaps}function S(w){i.generateMipmap(w)}function R(w){return w.isWebGLCubeRenderTarget?i.TEXTURE_CUBE_MAP:w.isWebGL3DRenderTarget?i.TEXTURE_3D:w.isWebGLArrayRenderTarget||w.isCompressedArrayTexture?i.TEXTURE_2D_ARRAY:i.TEXTURE_2D}function E(w,_,V,at,nt,ft=!1){if(w!==null){if(i[w]!==void 0)return i[w];Bt("WebGLRenderer: Attempt to use non-existing WebGL internal format '"+w+"'")}let _t;at&&(_t=t.get("EXT_texture_norm16"),_t||Bt("WebGLRenderer: Unable to use normalized textures without EXT_texture_norm16 extension"));let j=_;if(_===i.RED&&(V===i.FLOAT&&(j=i.R32F),V===i.HALF_FLOAT&&(j=i.R16F),V===i.UNSIGNED_BYTE&&(j=i.R8),V===i.UNSIGNED_SHORT&&_t&&(j=_t.R16_EXT),V===i.SHORT&&_t&&(j=_t.R16_SNORM_EXT)),_===i.RED_INTEGER&&(V===i.UNSIGNED_BYTE&&(j=i.R8UI),V===i.UNSIGNED_SHORT&&(j=i.R16UI),V===i.UNSIGNED_INT&&(j=i.R32UI),V===i.BYTE&&(j=i.R8I),V===i.SHORT&&(j=i.R16I),V===i.INT&&(j=i.R32I)),_===i.RG&&(V===i.FLOAT&&(j=i.RG32F),V===i.HALF_FLOAT&&(j=i.RG16F),V===i.UNSIGNED_BYTE&&(j=i.RG8),V===i.UNSIGNED_SHORT&&_t&&(j=_t.RG16_EXT),V===i.SHORT&&_t&&(j=_t.RG16_SNORM_EXT)),_===i.RG_INTEGER&&(V===i.UNSIGNED_BYTE&&(j=i.RG8UI),V===i.UNSIGNED_SHORT&&(j=i.RG16UI),V===i.UNSIGNED_INT&&(j=i.RG32UI),V===i.BYTE&&(j=i.RG8I),V===i.SHORT&&(j=i.RG16I),V===i.INT&&(j=i.RG32I)),_===i.RGB_INTEGER&&(V===i.UNSIGNED_BYTE&&(j=i.RGB8UI),V===i.UNSIGNED_SHORT&&(j=i.RGB16UI),V===i.UNSIGNED_INT&&(j=i.RGB32UI),V===i.BYTE&&(j=i.RGB8I),V===i.SHORT&&(j=i.RGB16I),V===i.INT&&(j=i.RGB32I)),_===i.RGBA_INTEGER&&(V===i.UNSIGNED_BYTE&&(j=i.RGBA8UI),V===i.UNSIGNED_SHORT&&(j=i.RGBA16UI),V===i.UNSIGNED_INT&&(j=i.RGBA32UI),V===i.BYTE&&(j=i.RGBA8I),V===i.SHORT&&(j=i.RGBA16I),V===i.INT&&(j=i.RGBA32I)),_===i.RGB&&(V===i.UNSIGNED_SHORT&&_t&&(j=_t.RGB16_EXT),V===i.SHORT&&_t&&(j=_t.RGB16_SNORM_EXT),V===i.UNSIGNED_INT_5_9_9_9_REV&&(j=i.RGB9_E5),V===i.UNSIGNED_INT_10F_11F_11F_REV&&(j=i.R11F_G11F_B10F)),_===i.RGBA){let Q=ft?Ws:ie.getTransfer(nt);V===i.FLOAT&&(j=i.RGBA32F),V===i.HALF_FLOAT&&(j=i.RGBA16F),V===i.UNSIGNED_BYTE&&(j=Q===de?i.SRGB8_ALPHA8:i.RGBA8),V===i.UNSIGNED_SHORT&&_t&&(j=_t.RGBA16_EXT),V===i.SHORT&&_t&&(j=_t.RGBA16_SNORM_EXT),V===i.UNSIGNED_SHORT_4_4_4_4&&(j=i.RGBA4),V===i.UNSIGNED_SHORT_5_5_5_1&&(j=i.RGB5_A1)}return(j===i.R16F||j===i.R32F||j===i.RG16F||j===i.RG32F||j===i.RGBA16F||j===i.RGBA32F)&&t.get("EXT_color_buffer_float"),j}function v(w,_){let V;return w?_===null||_===Nn||_===zi?V=i.DEPTH24_STENCIL8:_===In?V=i.DEPTH32F_STENCIL8:_===Ss&&(V=i.DEPTH24_STENCIL8,Bt("DepthTexture: 16 bit depth attachment is not supported with stencil. Using 24-bit attachment.")):_===null||_===Nn||_===zi?V=i.DEPTH_COMPONENT24:_===In?V=i.DEPTH_COMPONENT32F:_===Ss&&(V=i.DEPTH_COMPONENT16),V}function M(w,_){return T(w)===!0||w.isFramebufferTexture&&w.minFilter!==Be&&w.minFilter!==tn?Math.log2(Math.max(_.width,_.height))+1:w.mipmaps.length>0?w.mipmaps.length:w.isCompressedTexture&&Array.isArray(w.image)?_.mipmaps.length:1}function O(w){let _=new WeakRef(w);n.get(w).__ref=_,g.add(_),x.register(w,_,_)}function D(w){let _=n.get(w).__ref;_!==void 0&&(g.delete(_),x.unregister(_))}function U(w){Z(w.target)}function H(w){I(w.target)}function Z(w){w.removeEventListener("dispose",U),D(w),J(w),w.isVideoTexture&&h.delete(w),w.isHTMLTexture&&u.delete(w)}function I(w){w.removeEventListener("dispose",H),D(w),st(w)}function q(){for(let w of g){let _=w.deref();_!==void 0&&(_.isRenderTarget===!0?I(_):Z(_))}g.clear(),u.clear()}function J(w){let _=n.get(w);if(_.__webglInit===void 0)return;let V=w.source,at=m.get(V);if(at){let nt=at[_.__cacheKey];nt.usedTimes--,nt.usedTimes===0&&W(w),Object.keys(at).length===0&&m.delete(V)}n.remove(w)}function W(w){let _=n.get(w);i.deleteTexture(_.__webglTexture);let V=w.source,at=m.get(V);delete at[_.__cacheKey],a.memory.textures--}function st(w){let _=n.get(w);_.__depthDisposeCallback&&_.__depthDisposeCallback();let V=w.depthTexture;if(V&&V.renderTarget===w&&Z(V),w.isWebGLCubeRenderTarget)for(let nt=0;nt<6;nt++){if(Array.isArray(_.__webglFramebuffer[nt]))for(let ft=0;ft<_.__webglFramebuffer[nt].length;ft++)i.deleteFramebuffer(_.__webglFramebuffer[nt][ft]);else i.deleteFramebuffer(_.__webglFramebuffer[nt]);_.__webglDepthbuffer&&i.deleteRenderbuffer(_.__webglDepthbuffer[nt])}else{if(Array.isArray(_.__webglFramebuffer))for(let nt=0;nt<_.__webglFramebuffer.length;nt++)i.deleteFramebuffer(_.__webglFramebuffer[nt]);else i.deleteFramebuffer(_.__webglFramebuffer);if(_.__webglDepthbuffer&&i.deleteRenderbuffer(_.__webglDepthbuffer),_.__webglMultisampledFramebuffer&&i.deleteFramebuffer(_.__webglMultisampledFramebuffer),_.__webglColorRenderbuffer)for(let nt=0;nt<_.__webglColorRenderbuffer.length;nt++)_.__webglColorRenderbuffer[nt]&&i.deleteRenderbuffer(_.__webglColorRenderbuffer[nt]);_.__webglDepthRenderbuffer&&i.deleteRenderbuffer(_.__webglDepthRenderbuffer)}let at=w.textures;for(let nt=0,ft=at.length;nt<ft;nt++){let _t=n.get(at[nt]);_t.__webglTexture&&(i.deleteTexture(_t.__webglTexture),a.memory.textures--),n.remove(at[nt])}n.remove(w)}let Y=0;function it(){Y=0}function rt(){return Y}function St(w){Y=w}function Ft(){let w=Y;return w>=s.maxTextures&&Bt("WebGLTextures: Trying to use "+(w+1)+" texture units while this GPU supports only "+s.maxTextures),Y+=1,w}function $(w){let _=[];return _.push(w.wrapS),_.push(w.wrapT),_.push(w.wrapR||0),_.push(w.magFilter),_.push(w.minFilter),_.push(w.anisotropy),_.push(w.internalFormat),_.push(w.format),_.push(w.type),_.push(w.generateMipmaps),_.push(w.mipmapsAutoUpdate),_.push(w.premultiplyAlpha),_.push(w.flipY),_.push(w.unpackAlignment),_.push(w.colorSpace),_.join()}function mt(w,_){let V=n.get(w);if(w.isVideoTexture&&Pe(w),w.isRenderTargetTexture===!1&&w.isExternalTexture!==!0&&w.version>0&&V.__version!==w.version){let at=w.image;if(at===null)Bt("WebGLRenderer: Texture marked for update but no image data found.");else if(at.complete===!1)Bt("WebGLRenderer: Texture marked for update but image is incomplete");else{Te(V,w,_);return}}else w.isExternalTexture&&(V.__webglTexture=w.sourceTexture?w.sourceTexture:null);e.bindTexture(i.TEXTURE_2D,V.__webglTexture,i.TEXTURE0+_)}function Et(w,_){let V=n.get(w);if(w.isRenderTargetTexture===!1&&w.version>0&&V.__version!==w.version){Te(V,w,_);return}else w.isExternalTexture&&(V.__webglTexture=w.sourceTexture?w.sourceTexture:null);e.bindTexture(i.TEXTURE_2D_ARRAY,V.__webglTexture,i.TEXTURE0+_)}function Lt(w,_){let V=n.get(w);if(w.isRenderTargetTexture===!1&&w.version>0&&V.__version!==w.version){Te(V,w,_);return}e.bindTexture(i.TEXTURE_3D,V.__webglTexture,i.TEXTURE0+_)}function ut(w,_){let V=n.get(w);if(w.version>0&&V.__version!==w.version){ke(V,w,_);return}e.bindTexture(i.TEXTURE_CUBE_MAP,V.__webglTexture,i.TEXTURE0+_)}let zt={[fa]:i.REPEAT,[On]:i.CLAMP_TO_EDGE,[pa]:i.MIRRORED_REPEAT},pe={[Be]:i.NEAREST,[ru]:i.NEAREST_MIPMAP_NEAREST,[ur]:i.NEAREST_MIPMAP_LINEAR,[tn]:i.LINEAR,[Ga]:i.LINEAR_MIPMAP_NEAREST,[ai]:i.LINEAR_MIPMAP_LINEAR},Ct={[cu]:i.NEVER,[Xl]:i.ALWAYS,[hu]:i.LESS,[Hl]:i.LEQUAL,[uu]:i.EQUAL,[Wl]:i.GEQUAL,[du]:i.GREATER,[fu]:i.NOTEQUAL};function Yt(w,_){if(_.type===In&&t.has("OES_texture_float_linear")===!1&&(_.magFilter===tn||_.magFilter===Ga||_.magFilter===ur||_.magFilter===ai||_.minFilter===tn||_.minFilter===Ga||_.minFilter===ur||_.minFilter===ai)&&Bt("WebGLRenderer: Unable to use linear filtering with floating point textures. OES_texture_float_linear not supported on this device."),i.texParameteri(w,i.TEXTURE_WRAP_S,zt[_.wrapS]),i.texParameteri(w,i.TEXTURE_WRAP_T,zt[_.wrapT]),(w===i.TEXTURE_3D||w===i.TEXTURE_2D_ARRAY)&&i.texParameteri(w,i.TEXTURE_WRAP_R,zt[_.wrapR]),i.texParameteri(w,i.TEXTURE_MAG_FILTER,pe[_.magFilter]),i.texParameteri(w,i.TEXTURE_MIN_FILTER,pe[_.minFilter]),_.compareFunction&&(i.texParameteri(w,i.TEXTURE_COMPARE_MODE,i.COMPARE_REF_TO_TEXTURE),i.texParameteri(w,i.TEXTURE_COMPARE_FUNC,Ct[_.compareFunction])),t.has("EXT_texture_filter_anisotropic")===!0){if(_.magFilter===Be||_.minFilter!==ur&&_.minFilter!==ai||_.type===In&&t.has("OES_texture_float_linear")===!1)return;if(_.anisotropy>1||n.get(_).__currentAnisotropy){let V=t.get("EXT_texture_filter_anisotropic");i.texParameterf(w,V.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(_.anisotropy,s.getMaxAnisotropy())),n.get(_).__currentAnisotropy=_.anisotropy}}}function Qt(w,_){let V=!1;w.__webglInit===void 0&&(w.__webglInit=!0,_.addEventListener("dispose",U),O(_));let at=_.source,nt=m.get(at);nt===void 0&&(nt={},m.set(at,nt));let ft=$(_);if(ft!==w.__cacheKey){nt[ft]===void 0&&(nt[ft]={texture:i.createTexture(),usedTimes:0},a.memory.textures++,V=!0),nt[ft].usedTimes++;let _t=nt[w.__cacheKey];_t!==void 0&&(nt[w.__cacheKey].usedTimes--,_t.usedTimes===0&&W(_)),w.__cacheKey=ft,w.__webglTexture=nt[ft].texture}return V}function Kt(w,_,V){return Math.floor(Math.floor(w/V)/_)}function Ae(w,_,V,at){let ft=w.updateRanges;if(ft.length===0)e.texSubImage2D(i.TEXTURE_2D,0,0,0,_.width,_.height,V,at,_.data);else{ft.sort((N,tt)=>N.start-tt.start);let _t=0;for(let N=1;N<ft.length;N++){let tt=ft[_t],K=ft[N],vt=tt.start+tt.count,ht=Kt(K.start,_.width,4),pt=Kt(tt.start,_.width,4);K.start<=vt+1&&ht===pt&&Kt(K.start+K.count-1,_.width,4)===ht?tt.count=Math.max(tt.count,K.start+K.count-tt.start):(++_t,ft[_t]=K)}ft.length=_t+1;let j=e.getParameter(i.UNPACK_ROW_LENGTH),Q=e.getParameter(i.UNPACK_SKIP_PIXELS),gt=e.getParameter(i.UNPACK_SKIP_ROWS);e.pixelStorei(i.UNPACK_ROW_LENGTH,_.width);for(let N=0,tt=ft.length;N<tt;N++){let K=ft[N],vt=Math.floor(K.start/4),ht=Math.ceil(K.count/4),pt=vt%_.width,Dt=Math.floor(vt/_.width),$t=ht,lt=1;e.pixelStorei(i.UNPACK_SKIP_PIXELS,pt),e.pixelStorei(i.UNPACK_SKIP_ROWS,Dt),e.texSubImage2D(i.TEXTURE_2D,0,pt,Dt,$t,lt,V,at,_.data)}w.clearUpdateRanges(),e.pixelStorei(i.UNPACK_ROW_LENGTH,j),e.pixelStorei(i.UNPACK_SKIP_PIXELS,Q),e.pixelStorei(i.UNPACK_SKIP_ROWS,gt)}}function Te(w,_,V){let at=i.TEXTURE_2D;(_.isDataArrayTexture||_.isCompressedArrayTexture)&&(at=i.TEXTURE_2D_ARRAY),_.isData3DTexture&&(at=i.TEXTURE_3D);let nt=Qt(w,_),ft=_.source;e.bindTexture(at,w.__webglTexture,i.TEXTURE0+V);let _t=n.get(ft);if(ft.version!==_t.__version||nt===!0){if(e.activeTexture(i.TEXTURE0+V),(typeof ImageBitmap<"u"&&_.image instanceof ImageBitmap)===!1){let lt=ie.getPrimaries(ie.workingColorSpace),Ot=_.colorSpace===li?null:ie.getPrimaries(_.colorSpace),Zt=_.colorSpace===li||lt===Ot?i.NONE:i.BROWSER_DEFAULT_WEBGL;e.pixelStorei(i.UNPACK_FLIP_Y_WEBGL,_.flipY),e.pixelStorei(i.UNPACK_PREMULTIPLY_ALPHA_WEBGL,_.premultiplyAlpha),e.pixelStorei(i.UNPACK_COLORSPACE_CONVERSION_WEBGL,Zt)}e.pixelStorei(i.UNPACK_ALIGNMENT,_.unpackAlignment);let Q=b(_.image,!1,s.maxTextureSize);Q=kt(_,Q);let gt=r.convert(_.format,_.colorSpace),N=r.convert(_.type),tt=E(_.internalFormat,gt,N,_.normalized,_.colorSpace,_.isVideoTexture);Yt(at,_);let K,vt=_.mipmaps,ht=_.isVideoTexture!==!0,pt=_t.__version===void 0||nt===!0,Dt=ft.dataReady,$t=M(_,Q);if(_.isDepthTexture)tt=v(_.format===oi,_.type),pt&&(ht?e.texStorage2D(i.TEXTURE_2D,1,tt,Q.width,Q.height):e.texImage2D(i.TEXTURE_2D,0,tt,Q.width,Q.height,0,gt,N,null));else if(_.isDataTexture)if(vt.length>0){ht&&pt&&e.texStorage2D(i.TEXTURE_2D,$t,tt,vt[0].width,vt[0].height);for(let lt=0,Ot=vt.length;lt<Ot;lt++)K=vt[lt],ht?Dt&&e.texSubImage2D(i.TEXTURE_2D,lt,0,0,K.width,K.height,gt,N,K.data):e.texImage2D(i.TEXTURE_2D,lt,tt,K.width,K.height,0,gt,N,K.data);_.generateMipmaps=!1}else ht?(pt&&e.texStorage2D(i.TEXTURE_2D,$t,tt,Q.width,Q.height),Dt&&Ae(_,Q,gt,N)):e.texImage2D(i.TEXTURE_2D,0,tt,Q.width,Q.height,0,gt,N,Q.data);else if(_.isCompressedTexture)if(_.isCompressedArrayTexture){ht&&pt&&e.texStorage3D(i.TEXTURE_2D_ARRAY,$t,tt,vt[0].width,vt[0].height,Q.depth);for(let lt=0,Ot=vt.length;lt<Ot;lt++)if(K=vt[lt],_.format!==Dn)if(gt!==null)if(ht){if(Dt)if(_.layerUpdates.size>0){let Zt=ec(K.width,K.height,_.format,_.type);for(let wt of _.layerUpdates){let fe=K.data.subarray(wt*Zt/K.data.BYTES_PER_ELEMENT,(wt+1)*Zt/K.data.BYTES_PER_ELEMENT);e.compressedTexSubImage3D(i.TEXTURE_2D_ARRAY,lt,0,0,wt,K.width,K.height,1,gt,fe)}}else e.compressedTexSubImage3D(i.TEXTURE_2D_ARRAY,lt,0,0,0,K.width,K.height,Q.depth,gt,K.data)}else e.compressedTexImage3D(i.TEXTURE_2D_ARRAY,lt,tt,K.width,K.height,Q.depth,0,K.data,0,0);else Bt("WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()");else ht?Dt&&e.texSubImage3D(i.TEXTURE_2D_ARRAY,lt,0,0,0,K.width,K.height,Q.depth,gt,N,K.data):e.texImage3D(i.TEXTURE_2D_ARRAY,lt,tt,K.width,K.height,Q.depth,0,gt,N,K.data);_.layerUpdates.size>0&&_.clearLayerUpdates()}else{ht&&pt&&e.texStorage2D(i.TEXTURE_2D,$t,tt,vt[0].width,vt[0].height);for(let lt=0,Ot=vt.length;lt<Ot;lt++)K=vt[lt],_.format!==Dn?gt!==null?ht?Dt&&e.compressedTexSubImage2D(i.TEXTURE_2D,lt,0,0,K.width,K.height,gt,K.data):e.compressedTexImage2D(i.TEXTURE_2D,lt,tt,K.width,K.height,0,K.data):Bt("WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()"):ht?Dt&&e.texSubImage2D(i.TEXTURE_2D,lt,0,0,K.width,K.height,gt,N,K.data):e.texImage2D(i.TEXTURE_2D,lt,tt,K.width,K.height,0,gt,N,K.data)}else if(_.isDataArrayTexture)if(ht){if(pt&&e.texStorage3D(i.TEXTURE_2D_ARRAY,$t,tt,Q.width,Q.height,Q.depth),Dt)if(_.layerUpdates.size>0){let lt=ec(Q.width,Q.height,_.format,_.type);for(let Ot of _.layerUpdates){let Zt=Q.data.subarray(Ot*lt/Q.data.BYTES_PER_ELEMENT,(Ot+1)*lt/Q.data.BYTES_PER_ELEMENT);e.texSubImage3D(i.TEXTURE_2D_ARRAY,0,0,0,Ot,Q.width,Q.height,1,gt,N,Zt)}_.clearLayerUpdates()}else e.texSubImage3D(i.TEXTURE_2D_ARRAY,0,0,0,0,Q.width,Q.height,Q.depth,gt,N,Q.data)}else e.texImage3D(i.TEXTURE_2D_ARRAY,0,tt,Q.width,Q.height,Q.depth,0,gt,N,Q.data);else if(_.isData3DTexture)ht?(pt&&e.texStorage3D(i.TEXTURE_3D,$t,tt,Q.width,Q.height,Q.depth),Dt&&e.texSubImage3D(i.TEXTURE_3D,0,0,0,0,Q.width,Q.height,Q.depth,gt,N,Q.data)):e.texImage3D(i.TEXTURE_3D,0,tt,Q.width,Q.height,Q.depth,0,gt,N,Q.data);else if(_.isFramebufferTexture){if(pt)if(ht)e.texStorage2D(i.TEXTURE_2D,$t,tt,Q.width,Q.height);else{let lt=Q.width,Ot=Q.height;for(let Zt=0;Zt<$t;Zt++)e.texImage2D(i.TEXTURE_2D,Zt,tt,lt,Ot,0,gt,N,null),lt>>=1,Ot>>=1}}else if(_.isHTMLTexture){if("texElementImage2D"in i){let lt=i.canvas;if(lt.hasAttribute("layoutsubtree")||lt.setAttribute("layoutsubtree","true"),Q.parentNode!==lt){lt.appendChild(Q),u.add(_),lt.onpaint=Ot=>{let Zt=Ot.changedElements;for(let wt of u)Zt.includes(wt.image)&&(wt.needsUpdate=!0)},lt.requestPaint();return}if(i.texElementImage2D.length===3)i.texElementImage2D(i.TEXTURE_2D,i.RGBA8,Q);else{let Zt=i.RGBA,wt=i.RGBA,fe=i.UNSIGNED_BYTE;i.texElementImage2D(i.TEXTURE_2D,0,Zt,wt,fe,Q)}i.texParameteri(i.TEXTURE_2D,i.TEXTURE_MIN_FILTER,i.LINEAR),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_WRAP_S,i.CLAMP_TO_EDGE),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_WRAP_T,i.CLAMP_TO_EDGE)}}else if(vt.length>0){if(ht&&pt){let lt=Wt(vt[0]);e.texStorage2D(i.TEXTURE_2D,$t,tt,lt.width,lt.height)}for(let lt=0,Ot=vt.length;lt<Ot;lt++)K=vt[lt],ht?Dt&&e.texSubImage2D(i.TEXTURE_2D,lt,0,0,gt,N,K):e.texImage2D(i.TEXTURE_2D,lt,tt,gt,N,K);_.generateMipmaps=!1}else if(ht){if(pt){let lt=Wt(Q);e.texStorage2D(i.TEXTURE_2D,$t,tt,lt.width,lt.height)}Dt&&e.texSubImage2D(i.TEXTURE_2D,0,0,0,gt,N,Q)}else e.texImage2D(i.TEXTURE_2D,0,tt,gt,N,Q);T(_)&&_.mipmapsAutoUpdate===!0&&S(at),_t.__version=ft.version,_.onUpdate&&_.onUpdate(_)}w.__version=_.version}function ke(w,_,V){if(_.image.length!==6)return;let at=Qt(w,_),nt=_.source;e.bindTexture(i.TEXTURE_CUBE_MAP,w.__webglTexture,i.TEXTURE0+V);let ft=n.get(nt);if(nt.version!==ft.__version||at===!0){e.activeTexture(i.TEXTURE0+V);let _t=ie.getPrimaries(ie.workingColorSpace),j=_.colorSpace===li?null:ie.getPrimaries(_.colorSpace),Q=_.colorSpace===li||_t===j?i.NONE:i.BROWSER_DEFAULT_WEBGL;e.pixelStorei(i.UNPACK_FLIP_Y_WEBGL,_.flipY),e.pixelStorei(i.UNPACK_PREMULTIPLY_ALPHA_WEBGL,_.premultiplyAlpha),e.pixelStorei(i.UNPACK_ALIGNMENT,_.unpackAlignment),e.pixelStorei(i.UNPACK_COLORSPACE_CONVERSION_WEBGL,Q);let gt=_.isCompressedTexture||_.image[0].isCompressedTexture,N=_.image[0]&&_.image[0].isDataTexture,tt=[];for(let wt=0;wt<6;wt++)!gt&&!N?tt[wt]=b(_.image[wt],!0,s.maxCubemapSize):tt[wt]=N?_.image[wt].image:_.image[wt],tt[wt]=kt(_,tt[wt]);let K=tt[0],vt=r.convert(_.format,_.colorSpace),ht=r.convert(_.type),pt=E(_.internalFormat,vt,ht,_.normalized,_.colorSpace),Dt=_.isVideoTexture!==!0,$t=ft.__version===void 0||at===!0,lt=nt.dataReady,Ot=M(_,K);Yt(i.TEXTURE_CUBE_MAP,_);let Zt;if(_.isDepthTexture){if(pt=v(_.format===oi,_.type),$t)if(Dt)e.texStorage2D(i.TEXTURE_CUBE_MAP,1,pt,K.width,K.height);else for(let wt=0;wt<6;wt++)e.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+wt,0,pt,K.width,K.height,0,vt,ht,null)}else if(gt){Dt&&$t&&e.texStorage2D(i.TEXTURE_CUBE_MAP,Ot,pt,K.width,K.height);for(let wt=0;wt<6;wt++){Zt=tt[wt].mipmaps;for(let fe=0;fe<Zt.length;fe++){let De=Zt[fe];_.format!==Dn?vt!==null?Dt?lt&&e.compressedTexSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+wt,fe,0,0,De.width,De.height,vt,De.data):e.compressedTexImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+wt,fe,pt,De.width,De.height,0,De.data):Bt("WebGLRenderer: Attempt to load unsupported compressed texture format in .setTextureCube()"):Dt?lt&&e.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+wt,fe,0,0,De.width,De.height,vt,ht,De.data):e.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+wt,fe,pt,De.width,De.height,0,vt,ht,De.data)}}}else{if(Zt=_.mipmaps,Dt&&$t){Zt.length>0&&Ot++;let wt=Wt(tt[0]);e.texStorage2D(i.TEXTURE_CUBE_MAP,Ot,pt,wt.width,wt.height)}for(let wt=0;wt<6;wt++)if(N){Dt?lt&&e.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+wt,0,0,0,tt[wt].width,tt[wt].height,vt,ht,tt[wt].data):e.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+wt,0,pt,tt[wt].width,tt[wt].height,0,vt,ht,tt[wt].data);for(let fe=0;fe<Zt.length;fe++){let ci=Zt[fe].image[wt].image;Dt?lt&&e.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+wt,fe+1,0,0,ci.width,ci.height,vt,ht,ci.data):e.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+wt,fe+1,pt,ci.width,ci.height,0,vt,ht,ci.data)}}else{Dt?lt&&e.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+wt,0,0,0,vt,ht,tt[wt]):e.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+wt,0,pt,vt,ht,tt[wt]);for(let fe=0;fe<Zt.length;fe++){let De=Zt[fe];Dt?lt&&e.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+wt,fe+1,0,0,vt,ht,De.image[wt]):e.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+wt,fe+1,pt,vt,ht,De.image[wt])}}}T(_)&&_.mipmapsAutoUpdate===!0&&S(i.TEXTURE_CUBE_MAP),ft.__version=nt.version,_.onUpdate&&_.onUpdate(_)}w.__version=_.version}function dt(w,_,V,at,nt,ft){let _t=r.convert(V.format,V.colorSpace),j=r.convert(V.type),Q=E(V.internalFormat,_t,j,V.normalized,V.colorSpace),gt=n.get(_),N=n.get(V);if(N.__renderTarget=_,!gt.__hasExternalTextures){let tt=Math.max(1,_.width>>ft),K=Math.max(1,_.height>>ft);nt===i.TEXTURE_3D||nt===i.TEXTURE_2D_ARRAY?e.texImage3D(nt,ft,Q,tt,K,_.depth,0,_t,j,null):e.texImage2D(nt,ft,Q,tt,K,0,_t,j,null)}e.bindFramebuffer(i.FRAMEBUFFER,w),bt(_)?o.framebufferTexture2DMultisampleEXT(i.FRAMEBUFFER,at,nt,N.__webglTexture,0,ye(_)):(nt===i.TEXTURE_2D||nt>=i.TEXTURE_CUBE_MAP_POSITIVE_X&&nt<=i.TEXTURE_CUBE_MAP_NEGATIVE_Z)&&i.framebufferTexture2D(i.FRAMEBUFFER,at,nt,N.__webglTexture,ft),e.bindFramebuffer(i.FRAMEBUFFER,null)}function ue(w,_,V){if(i.bindRenderbuffer(i.RENDERBUFFER,w),_.depthBuffer){let at=_.depthTexture,nt=at&&at.isDepthTexture?at.type:null,ft=v(_.stencilBuffer,nt),_t=_.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT;bt(_)?o.renderbufferStorageMultisampleEXT(i.RENDERBUFFER,ye(_),ft,_.width,_.height):V?i.renderbufferStorageMultisample(i.RENDERBUFFER,ye(_),ft,_.width,_.height):i.renderbufferStorage(i.RENDERBUFFER,ft,_.width,_.height),i.framebufferRenderbuffer(i.FRAMEBUFFER,_t,i.RENDERBUFFER,w)}else{let at=_.textures;for(let nt=0;nt<at.length;nt++){let ft=at[nt],_t=r.convert(ft.format,ft.colorSpace),j=r.convert(ft.type),Q=E(ft.internalFormat,_t,j,ft.normalized,ft.colorSpace);bt(_)?o.renderbufferStorageMultisampleEXT(i.RENDERBUFFER,ye(_),Q,_.width,_.height):V?i.renderbufferStorageMultisample(i.RENDERBUFFER,ye(_),Q,_.width,_.height):i.renderbufferStorage(i.RENDERBUFFER,Q,_.width,_.height)}}i.bindRenderbuffer(i.RENDERBUFFER,null)}function oe(w,_,V){let at=_.isWebGLCubeRenderTarget===!0;if(e.bindFramebuffer(i.FRAMEBUFFER,w),!(_.depthTexture&&_.depthTexture.isDepthTexture))throw new Error("THREE.WebGLTextures: renderTarget.depthTexture must be an instance of THREE.DepthTexture.");let nt=n.get(_.depthTexture);nt.__renderTarget=_;let ft=at?_.depthTexture.image[0]:_.depthTexture.image;(!nt.__webglTexture||ft.width!==_.width||ft.height!==_.height)&&(ft.width=_.width,ft.height=_.height,_.depthTexture.needsUpdate=!0),at?ut(_.depthTexture,0):mt(_.depthTexture,0);let _t=nt.__webglTexture,j=ye(_),Q=at?i.TEXTURE_CUBE_MAP_POSITIVE_X+V:i.TEXTURE_2D,gt=_.depthTexture.format===oi?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT;if(_.depthTexture.format===ni)bt(_)?o.framebufferTexture2DMultisampleEXT(i.FRAMEBUFFER,gt,Q,_t,0,j):i.framebufferTexture2D(i.FRAMEBUFFER,gt,Q,_t,0);else if(_.depthTexture.format===oi)bt(_)?o.framebufferTexture2DMultisampleEXT(i.FRAMEBUFFER,gt,Q,_t,0,j):i.framebufferTexture2D(i.FRAMEBUFFER,gt,Q,_t,0);else throw new Error("THREE.WebGLTextures: Unknown depthTexture format.")}function Ze(w){let _=n.get(w),V=w.isWebGLCubeRenderTarget===!0;if(_.__boundDepthTexture!==w.depthTexture){let at=w.depthTexture;if(_.__depthDisposeCallback&&_.__depthDisposeCallback(),at){let nt=()=>{delete _.__boundDepthTexture,delete _.__depthDisposeCallback,at.removeEventListener("dispose",nt)};at.addEventListener("dispose",nt),_.__depthDisposeCallback=nt}_.__boundDepthTexture=at}if(w.depthTexture&&!_.__autoAllocateDepthBuffer)if(V)for(let at=0;at<6;at++)oe(_.__webglFramebuffer[at],w,at);else w.texture.mipmaps.length>0?oe(_.__webglFramebuffer[0],w,0):oe(_.__webglFramebuffer,w,0);else if(V){_.__webglDepthbuffer=[];for(let at=0;at<6;at++)if(e.bindFramebuffer(i.FRAMEBUFFER,_.__webglFramebuffer[at]),_.__webglDepthbuffer[at]===void 0)_.__webglDepthbuffer[at]=i.createRenderbuffer(),ue(_.__webglDepthbuffer[at],w,!1);else{let nt=w.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT,ft=_.__webglDepthbuffer[at];i.bindRenderbuffer(i.RENDERBUFFER,ft),i.framebufferRenderbuffer(i.FRAMEBUFFER,nt,i.RENDERBUFFER,ft)}}else if(w.texture.mipmaps.length>0?e.bindFramebuffer(i.FRAMEBUFFER,_.__webglFramebuffer[0]):e.bindFramebuffer(i.FRAMEBUFFER,_.__webglFramebuffer),_.__webglDepthbuffer===void 0)_.__webglDepthbuffer=i.createRenderbuffer(),ue(_.__webglDepthbuffer,w,!1);else{let nt=w.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT,ft=_.__webglDepthbuffer;i.bindRenderbuffer(i.RENDERBUFFER,ft),i.framebufferRenderbuffer(i.FRAMEBUFFER,nt,i.RENDERBUFFER,ft)}e.bindFramebuffer(i.FRAMEBUFFER,null)}function Je(w,_,V){let at=n.get(w);_!==void 0&&dt(at.__webglFramebuffer,w,w.texture,i.COLOR_ATTACHMENT0,i.TEXTURE_2D,0),V!==void 0&&Ze(w)}function vn(w){let _=w.texture,V=n.get(w),at=n.get(_);w.addEventListener("dispose",H),O(w);let nt=w.textures,ft=w.isWebGLCubeRenderTarget===!0,_t=nt.length>1;if(_t||(at.__webglTexture===void 0&&(at.__webglTexture=i.createTexture()),at.__version=_.version,a.memory.textures++),ft){V.__webglFramebuffer=[];for(let j=0;j<6;j++)if(_.mipmaps.length>0){V.__webglFramebuffer[j]=[];for(let Q=0;Q<_.mipmaps.length;Q++)V.__webglFramebuffer[j][Q]=i.createFramebuffer()}else V.__webglFramebuffer[j]=i.createFramebuffer()}else{if(_.mipmaps.length>0){V.__webglFramebuffer=[];for(let j=0;j<_.mipmaps.length;j++)V.__webglFramebuffer[j]=i.createFramebuffer()}else V.__webglFramebuffer=i.createFramebuffer();if(_t)for(let j=0,Q=nt.length;j<Q;j++){let gt=n.get(nt[j]);gt.__webglTexture===void 0&&(gt.__webglTexture=i.createTexture(),a.memory.textures++)}if(w.samples>0&&bt(w)===!1){V.__webglMultisampledFramebuffer=i.createFramebuffer(),V.__webglColorRenderbuffer=[],e.bindFramebuffer(i.FRAMEBUFFER,V.__webglMultisampledFramebuffer);for(let j=0;j<nt.length;j++){let Q=nt[j];V.__webglColorRenderbuffer[j]=i.createRenderbuffer(),i.bindRenderbuffer(i.RENDERBUFFER,V.__webglColorRenderbuffer[j]);let gt=r.convert(Q.format,Q.colorSpace),N=r.convert(Q.type),tt=E(Q.internalFormat,gt,N,Q.normalized,Q.colorSpace,w.isXRRenderTarget===!0),K=ye(w);i.renderbufferStorageMultisample(i.RENDERBUFFER,K,tt,w.width,w.height),i.framebufferRenderbuffer(i.FRAMEBUFFER,i.COLOR_ATTACHMENT0+j,i.RENDERBUFFER,V.__webglColorRenderbuffer[j])}i.bindRenderbuffer(i.RENDERBUFFER,null),w.depthBuffer&&(V.__webglDepthRenderbuffer=i.createRenderbuffer(),ue(V.__webglDepthRenderbuffer,w,!0)),e.bindFramebuffer(i.FRAMEBUFFER,null)}}if(ft){e.bindTexture(i.TEXTURE_CUBE_MAP,at.__webglTexture),Yt(i.TEXTURE_CUBE_MAP,_);for(let j=0;j<6;j++)if(_.mipmaps.length>0)for(let Q=0;Q<_.mipmaps.length;Q++)dt(V.__webglFramebuffer[j][Q],w,_,i.COLOR_ATTACHMENT0,i.TEXTURE_CUBE_MAP_POSITIVE_X+j,Q);else dt(V.__webglFramebuffer[j],w,_,i.COLOR_ATTACHMENT0,i.TEXTURE_CUBE_MAP_POSITIVE_X+j,0);T(_)?S(i.TEXTURE_CUBE_MAP):_.mipmaps.length>0&&i.texParameteri(i.TEXTURE_CUBE_MAP,i.TEXTURE_MAX_LEVEL,_.mipmaps.length-1),e.unbindTexture()}else if(_t){for(let j=0,Q=nt.length;j<Q;j++){let gt=nt[j],N=n.get(gt),tt=i.TEXTURE_2D;(w.isWebGL3DRenderTarget||w.isWebGLArrayRenderTarget)&&(tt=w.isWebGL3DRenderTarget?i.TEXTURE_3D:i.TEXTURE_2D_ARRAY),e.bindTexture(tt,N.__webglTexture),Yt(tt,gt),dt(V.__webglFramebuffer,w,gt,i.COLOR_ATTACHMENT0+j,tt,0),T(gt)&&S(tt)}e.unbindTexture()}else{let j=i.TEXTURE_2D;if((w.isWebGL3DRenderTarget||w.isWebGLArrayRenderTarget)&&(j=w.isWebGL3DRenderTarget?i.TEXTURE_3D:i.TEXTURE_2D_ARRAY),e.bindTexture(j,at.__webglTexture),Yt(j,_),_.mipmaps.length>0)for(let Q=0;Q<_.mipmaps.length;Q++)dt(V.__webglFramebuffer[Q],w,_,i.COLOR_ATTACHMENT0,j,Q);else dt(V.__webglFramebuffer,w,_,i.COLOR_ATTACHMENT0,j,0);T(_)?S(j):_.mipmaps.length>0&&i.texParameteri(j,i.TEXTURE_MAX_LEVEL,_.mipmaps.length-1),e.unbindTexture()}w.depthBuffer&&Ze(w)}function F(w){let _=w.textures;for(let V=0,at=_.length;V<at;V++){let nt=_[V];if(T(nt)&&nt.mipmapsAutoUpdate===!0){let ft=R(w),_t=n.get(nt).__webglTexture;e.bindTexture(ft,_t),S(ft),e.unbindTexture()}}}let xn=[];function _e(w){if(w.samples>0){if(bt(w)===!1){let _=w.textures,V=w.width,at=w.height,nt=i.COLOR_BUFFER_BIT,ft=w.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT,_t=n.get(w),j=_.length>1;if(j)for(let gt=0;gt<_.length;gt++)e.bindFramebuffer(i.FRAMEBUFFER,_t.__webglMultisampledFramebuffer),i.framebufferRenderbuffer(i.FRAMEBUFFER,i.COLOR_ATTACHMENT0+gt,i.RENDERBUFFER,null),e.bindFramebuffer(i.FRAMEBUFFER,_t.__webglFramebuffer),i.framebufferTexture2D(i.DRAW_FRAMEBUFFER,i.COLOR_ATTACHMENT0+gt,i.TEXTURE_2D,null,0);e.bindFramebuffer(i.READ_FRAMEBUFFER,_t.__webglMultisampledFramebuffer),w.texture.mipmaps.length>0?e.bindFramebuffer(i.DRAW_FRAMEBUFFER,_t.__webglFramebuffer[0]):e.bindFramebuffer(i.DRAW_FRAMEBUFFER,_t.__webglFramebuffer);for(let gt=0;gt<_.length;gt++){if(w.resolveDepthBuffer&&(w.depthBuffer&&(nt|=i.DEPTH_BUFFER_BIT),w.stencilBuffer&&w.resolveStencilBuffer&&(nt|=i.STENCIL_BUFFER_BIT)),j){i.framebufferRenderbuffer(i.READ_FRAMEBUFFER,i.COLOR_ATTACHMENT0,i.RENDERBUFFER,_t.__webglColorRenderbuffer[gt]);let N=n.get(_[gt]).__webglTexture;i.framebufferTexture2D(i.DRAW_FRAMEBUFFER,i.COLOR_ATTACHMENT0,i.TEXTURE_2D,N,0)}i.blitFramebuffer(0,0,V,at,0,0,V,at,nt,i.NEAREST),l===!0&&(xn.length=0,xn.push(i.COLOR_ATTACHMENT0+gt),w.depthBuffer&&w.storeMultisampledDepthBuffer===!1&&xn.push(ft),i.invalidateFramebuffer(i.READ_FRAMEBUFFER,xn))}if(e.bindFramebuffer(i.READ_FRAMEBUFFER,null),e.bindFramebuffer(i.DRAW_FRAMEBUFFER,null),j)for(let gt=0;gt<_.length;gt++){e.bindFramebuffer(i.FRAMEBUFFER,_t.__webglMultisampledFramebuffer),i.framebufferRenderbuffer(i.FRAMEBUFFER,i.COLOR_ATTACHMENT0+gt,i.RENDERBUFFER,_t.__webglColorRenderbuffer[gt]);let N=n.get(_[gt]).__webglTexture;e.bindFramebuffer(i.FRAMEBUFFER,_t.__webglFramebuffer),i.framebufferTexture2D(i.DRAW_FRAMEBUFFER,i.COLOR_ATTACHMENT0+gt,i.TEXTURE_2D,N,0)}e.bindFramebuffer(i.DRAW_FRAMEBUFFER,_t.__webglMultisampledFramebuffer)}else if(w.depthBuffer&&w.storeMultisampledDepthBuffer===!1&&l){let _=w.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT;i.invalidateFramebuffer(i.DRAW_FRAMEBUFFER,[_])}}}function ye(w){return Math.min(s.maxSamples,w.samples)}function bt(w){let _=n.get(w);return w.samples>0&&t.has("WEBGL_multisampled_render_to_texture")===!0&&_.__useRenderToTexture!==!1}function Pe(w){let _=a.render.frame;h.get(w)!==_&&(h.set(w,_),w.update())}function kt(w,_){let V=w.colorSpace,at=w.format,nt=w.type;return w.isCompressedTexture===!0||w.isVideoTexture===!0||V!==Hs&&V!==li&&(ie.getTransfer(V)===de?(at!==Dn||nt!==on)&&Bt("WebGLTextures: sRGB encoded textures have to use RGBAFormat and UnsignedByteType."):Vt("WebGLTextures: Unsupported texture color space:",V)),_}function Wt(w){return typeof HTMLImageElement<"u"&&w instanceof HTMLImageElement?(c.width=w.naturalWidth||w.width,c.height=w.naturalHeight||w.height):typeof VideoFrame<"u"&&w instanceof VideoFrame?(c.width=w.displayWidth,c.height=w.displayHeight):(c.width=w.width,c.height=w.height),c}this.allocateTextureUnit=Ft,this.resetTextureUnits=it,this.getTextureUnits=rt,this.setTextureUnits=St,this.setTexture2D=mt,this.setTexture2DArray=Et,this.setTexture3D=Lt,this.setTextureCube=ut,this.rebindTextures=Je,this.setupRenderTarget=vn,this.updateRenderTargetMipmap=F,this.updateMultisampleRenderTarget=_e,this.setupDepthRenderbuffer=Ze,this.setupFrameBufferTexture=dt,this.useMultisampledRTT=bt,this.dispose=q}function cx(i,t){function e(n,s=li){let r,a=ie.getTransfer(s);if(n===on)return i.UNSIGNED_BYTE;if(n===Wa)return i.UNSIGNED_SHORT_4_4_4_4;if(n===Xa)return i.UNSIGNED_SHORT_5_5_5_1;if(n===Bl)return i.UNSIGNED_INT_5_9_9_9_REV;if(n===kl)return i.UNSIGNED_INT_10F_11F_11F_REV;if(n===Fl)return i.BYTE;if(n===Ol)return i.SHORT;if(n===Ss)return i.UNSIGNED_SHORT;if(n===Ha)return i.INT;if(n===Nn)return i.UNSIGNED_INT;if(n===In)return i.FLOAT;if(n===Ln)return i.HALF_FLOAT;if(n===zl)return i.ALPHA;if(n===Vl)return i.RGB;if(n===Dn)return i.RGBA;if(n===ni)return i.DEPTH_COMPONENT;if(n===oi)return i.DEPTH_STENCIL;if(n===Gl)return i.RED;if(n===qa)return i.RED_INTEGER;if(n===Ti)return i.RG;if(n===Ya)return i.RG_INTEGER;if(n===Za)return i.RGBA_INTEGER;if(n===dr||n===fr||n===pr||n===mr)if(a===de)if(r=t.get("WEBGL_compressed_texture_s3tc_srgb"),r!==null){if(n===dr)return r.COMPRESSED_SRGB_S3TC_DXT1_EXT;if(n===fr)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT1_EXT;if(n===pr)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT3_EXT;if(n===mr)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT}else return null;else if(r=t.get("WEBGL_compressed_texture_s3tc"),r!==null){if(n===dr)return r.COMPRESSED_RGB_S3TC_DXT1_EXT;if(n===fr)return r.COMPRESSED_RGBA_S3TC_DXT1_EXT;if(n===pr)return r.COMPRESSED_RGBA_S3TC_DXT3_EXT;if(n===mr)return r.COMPRESSED_RGBA_S3TC_DXT5_EXT}else return null;if(n===Ja||n===Ka||n===$a||n===ja)if(r=t.get("WEBGL_compressed_texture_pvrtc"),r!==null){if(n===Ja)return r.COMPRESSED_RGB_PVRTC_4BPPV1_IMG;if(n===Ka)return r.COMPRESSED_RGB_PVRTC_2BPPV1_IMG;if(n===$a)return r.COMPRESSED_RGBA_PVRTC_4BPPV1_IMG;if(n===ja)return r.COMPRESSED_RGBA_PVRTC_2BPPV1_IMG}else return null;if(n===Qa||n===to||n===eo||n===no||n===io||n===gr||n===so)if(r=t.get("WEBGL_compressed_texture_etc"),r!==null){if(n===Qa||n===to)return a===de?r.COMPRESSED_SRGB8_ETC2:r.COMPRESSED_RGB8_ETC2;if(n===eo)return a===de?r.COMPRESSED_SRGB8_ALPHA8_ETC2_EAC:r.COMPRESSED_RGBA8_ETC2_EAC;if(n===no)return r.COMPRESSED_R11_EAC;if(n===io)return r.COMPRESSED_SIGNED_R11_EAC;if(n===gr)return r.COMPRESSED_RG11_EAC;if(n===so)return r.COMPRESSED_SIGNED_RG11_EAC}else return null;if(n===ro||n===ao||n===oo||n===lo||n===co||n===ho||n===uo||n===fo||n===po||n===mo||n===go||n===vo||n===xo||n===_o)if(r=t.get("WEBGL_compressed_texture_astc"),r!==null){if(n===ro)return a===de?r.COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR:r.COMPRESSED_RGBA_ASTC_4x4_KHR;if(n===ao)return a===de?r.COMPRESSED_SRGB8_ALPHA8_ASTC_5x4_KHR:r.COMPRESSED_RGBA_ASTC_5x4_KHR;if(n===oo)return a===de?r.COMPRESSED_SRGB8_ALPHA8_ASTC_5x5_KHR:r.COMPRESSED_RGBA_ASTC_5x5_KHR;if(n===lo)return a===de?r.COMPRESSED_SRGB8_ALPHA8_ASTC_6x5_KHR:r.COMPRESSED_RGBA_ASTC_6x5_KHR;if(n===co)return a===de?r.COMPRESSED_SRGB8_ALPHA8_ASTC_6x6_KHR:r.COMPRESSED_RGBA_ASTC_6x6_KHR;if(n===ho)return a===de?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x5_KHR:r.COMPRESSED_RGBA_ASTC_8x5_KHR;if(n===uo)return a===de?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x6_KHR:r.COMPRESSED_RGBA_ASTC_8x6_KHR;if(n===fo)return a===de?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x8_KHR:r.COMPRESSED_RGBA_ASTC_8x8_KHR;if(n===po)return a===de?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x5_KHR:r.COMPRESSED_RGBA_ASTC_10x5_KHR;if(n===mo)return a===de?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x6_KHR:r.COMPRESSED_RGBA_ASTC_10x6_KHR;if(n===go)return a===de?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x8_KHR:r.COMPRESSED_RGBA_ASTC_10x8_KHR;if(n===vo)return a===de?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x10_KHR:r.COMPRESSED_RGBA_ASTC_10x10_KHR;if(n===xo)return a===de?r.COMPRESSED_SRGB8_ALPHA8_ASTC_12x10_KHR:r.COMPRESSED_RGBA_ASTC_12x10_KHR;if(n===_o)return a===de?r.COMPRESSED_SRGB8_ALPHA8_ASTC_12x12_KHR:r.COMPRESSED_RGBA_ASTC_12x12_KHR}else return null;if(n===yo||n===bo||n===Mo)if(r=t.get("EXT_texture_compression_bptc"),r!==null){if(n===yo)return a===de?r.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT:r.COMPRESSED_RGBA_BPTC_UNORM_EXT;if(n===bo)return r.COMPRESSED_RGB_BPTC_SIGNED_FLOAT_EXT;if(n===Mo)return r.COMPRESSED_RGB_BPTC_UNSIGNED_FLOAT_EXT}else return null;if(n===So||n===wo||n===vr||n===To)if(r=t.get("EXT_texture_compression_rgtc"),r!==null){if(n===So)return r.COMPRESSED_RED_RGTC1_EXT;if(n===wo)return r.COMPRESSED_SIGNED_RED_RGTC1_EXT;if(n===vr)return r.COMPRESSED_RED_GREEN_RGTC2_EXT;if(n===To)return r.COMPRESSED_SIGNED_RED_GREEN_RGTC2_EXT}else return null;return n===zi?i.UNSIGNED_INT_24_8:i[n]!==void 0?i[n]:null}return{convert:e}}var hx=`
void main() {

	gl_Position = vec4( position, 1.0 );

}`,ux=`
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

}`,hc=class{constructor(){this.texture=null,this.mesh=null,this.depthNear=0,this.depthFar=0}init(t,e){if(this.texture===null){let n=new Qs(t.texture);(t.depthNear!==e.depthNear||t.depthFar!==e.depthFar)&&(this.depthNear=t.depthNear,this.depthFar=t.depthFar),this.texture=n}}getMesh(t){if(this.texture!==null&&this.mesh===null){let e=t.cameras[0].viewport,n=new kn({vertexShader:hx,fragmentShader:ux,uniforms:{depthColor:{value:this.texture},depthWidth:{value:e.z},depthHeight:{value:e.w}}});this.mesh=new Sn(new er(20,20),n)}return this.mesh}reset(){this.texture=null,this.mesh=null}getDepthTexture(){return this.texture}},uc=class extends Pn{constructor(t,e){super();let n=this,s=null,r=1,a=null,o="local-floor",l=1,c=null,h=null,u=null,d=null,m=null,g=null,x=typeof XRWebGLBinding<"u",f=new hc,p={},b=e.getContextAttributes(),T=null,S=null,R=[],E=[],v=new Gt,M=null,O=null,D=new Qe;D.viewport=new Se;let U=new Qe;U.viewport=new Se;let H=[D,U],Z=new ka,I=null,q=null;this.cameraAutoUpdate=!0,this.enabled=!1,this.isPresenting=!1,this.getController=function($){let mt=R[$];return mt===void 0&&(mt=new ms,R[$]=mt),mt.getTargetRaySpace()},this.getControllerGrip=function($){let mt=R[$];return mt===void 0&&(mt=new ms,R[$]=mt),mt.getGripSpace()},this.getHand=function($){let mt=R[$];return mt===void 0&&(mt=new ms,R[$]=mt),mt.getHandSpace()};function J($){let mt=E.indexOf($.inputSource);if(mt===-1)return;let Et=R[mt];Et!==void 0&&(Et.update($.inputSource,$.frame,c||a),Et.dispatchEvent({type:$.type,data:$.inputSource}))}function W(){s.removeEventListener("select",J),s.removeEventListener("selectstart",J),s.removeEventListener("selectend",J),s.removeEventListener("squeeze",J),s.removeEventListener("squeezestart",J),s.removeEventListener("squeezeend",J),s.removeEventListener("end",W),s.removeEventListener("inputsourceschange",st);for(let $=0;$<R.length;$++){let mt=E[$];mt!==null&&(E[$]=null,R[$].disconnect(mt))}I=null,q=null,f.reset();for(let $ in p)delete p[$];if(t.setRenderTarget(T),m=null,d=null,u=null,s=null,S=null,Ft.stop(),n.isPresenting=!1,t.setPixelRatio(M),t.setSize(v.width,v.height,!1),O!==null){let $=O.camera;$.fov=O.fov,$.zoom=O.zoom,$.updateProjectionMatrix(),O=null}n.dispatchEvent({type:"sessionend"})}this.setFramebufferScaleFactor=function($){r=$,n.isPresenting===!0&&Bt("WebXRManager: Cannot change framebuffer scale while presenting.")},this.setReferenceSpaceType=function($){o=$,n.isPresenting===!0&&Bt("WebXRManager: Cannot change reference space type while presenting.")},this.getReferenceSpace=function(){return c||a},this.setReferenceSpace=function($){c=$},this.getBaseLayer=function(){return d!==null?d:m},this.getBinding=function(){return u===null&&x&&(u=new XRWebGLBinding(s,e)),u},this.getFrame=function(){return g},this.getSession=function(){return s},this.setSession=async function($){if(s=$,s!==null){if(T=t.getRenderTarget(),s.addEventListener("select",J),s.addEventListener("selectstart",J),s.addEventListener("selectend",J),s.addEventListener("squeeze",J),s.addEventListener("squeezestart",J),s.addEventListener("squeezeend",J),s.addEventListener("end",W),s.addEventListener("inputsourceschange",st),b.xrCompatible!==!0&&await e.makeXRCompatible(),M=t.getPixelRatio(),t.getSize(v),x&&"createProjectionLayer"in XRWebGLBinding.prototype){let Et=null,Lt=null,ut=null;b.depth&&(ut=b.stencil?e.DEPTH24_STENCIL8:e.DEPTH_COMPONENT24,Et=b.stencil?oi:ni,Lt=b.stencil?zi:Nn);let zt={colorFormat:e.RGBA8,depthFormat:ut,scaleFactor:r};u=this.getBinding(),d=u.createProjectionLayer(zt),s.updateRenderState({layers:[d]}),t.setPixelRatio(1),t.setSize(d.textureWidth,d.textureHeight,!1),S=new pn(d.textureWidth,d.textureHeight,{format:Dn,type:on,depthTexture:new ri(d.textureWidth,d.textureHeight,Lt,void 0,void 0,void 0,void 0,void 0,void 0,Et),stencilBuffer:b.stencil,colorSpace:t.outputColorSpace,samples:b.antialias?4:0,resolveDepthBuffer:d.ignoreDepthValues===!1,resolveStencilBuffer:d.ignoreDepthValues===!1,storeMultisampledDepthBuffer:d.ignoreDepthValues===!1,storeMultisampledStencilBuffer:d.ignoreDepthValues===!1})}else{let Et={antialias:b.antialias,alpha:!0,depth:b.depth,stencil:b.stencil,framebufferScaleFactor:r};m=new XRWebGLLayer(s,e,Et),s.updateRenderState({baseLayer:m}),t.setPixelRatio(1),t.setSize(m.framebufferWidth,m.framebufferHeight,!1),S=new pn(m.framebufferWidth,m.framebufferHeight,{format:Dn,type:on,colorSpace:t.outputColorSpace,stencilBuffer:b.stencil,resolveDepthBuffer:m.ignoreDepthValues===!1,resolveStencilBuffer:m.ignoreDepthValues===!1,storeMultisampledDepthBuffer:m.ignoreDepthValues===!1,storeMultisampledStencilBuffer:m.ignoreDepthValues===!1})}S.isXRRenderTarget=!0,this.setFoveation(l),c=null,a=await s.requestReferenceSpace(o),Ft.setContext(s),Ft.start(),n.isPresenting=!0,n.dispatchEvent({type:"sessionstart"})}},this.getEnvironmentBlendMode=function(){if(s!==null)return s.environmentBlendMode},this.getDepthTexture=function(){return f.getDepthTexture()};function st($){for(let mt=0;mt<$.removed.length;mt++){let Et=$.removed[mt],Lt=E.indexOf(Et);Lt>=0&&(E[Lt]=null,R[Lt].disconnect(Et))}for(let mt=0;mt<$.added.length;mt++){let Et=$.added[mt],Lt=E.indexOf(Et);if(Lt===-1){for(let zt=0;zt<R.length;zt++)if(zt>=E.length){E.push(Et),Lt=zt;break}else if(E[zt]===null){E[zt]=Et,Lt=zt;break}if(Lt===-1)break}let ut=R[Lt];ut&&ut.connect(Et)}}function Y($,mt){mt===null?$.matrixWorld.copy($.matrix):$.matrixWorld.multiplyMatrices(mt.matrixWorld,$.matrix),$.matrixWorldInverse.copy($.matrixWorld).invert()}this.updateCamera=function($){if(s===null)return;let mt=$.near,Et=$.far;f.texture!==null&&(f.depthNear>0&&(mt=f.depthNear),f.depthFar>0&&(Et=f.depthFar)),Z.near=U.near=D.near=mt,Z.far=U.far=D.far=Et,(I!==Z.near||q!==Z.far)&&(s.updateRenderState({depthNear:Z.near,depthFar:Z.far}),I=Z.near,q=Z.far),Z.layers.mask=$.layers.mask|6,D.layers.mask=Z.layers.mask&-5,U.layers.mask=Z.layers.mask&-3;let Lt=$.parent,ut=Z.cameras;Y(Z,Lt);for(let zt=0;zt<ut.length;zt++)Y(ut[zt],Lt);Z.projectionMatrix.copy(D.projectionMatrix),Z.projectionMatrixInverse.copy(D.projectionMatrixInverse),O===null&&$.isPerspectiveCamera&&(O={camera:$,fov:$.fov,zoom:$.zoom}),it($,Z,Lt)};function it($,mt,Et){Et===null?$.matrix.copy(mt.matrixWorld):($.matrix.copy(Et.matrixWorld),$.matrix.invert(),$.matrix.multiply(mt.matrixWorld)),$.matrix.decompose($.position,$.quaternion,$.scale),$.updateMatrixWorld(!0),$.projectionMatrix.copy(mt.projectionMatrix),$.projectionMatrixInverse.copy(mt.projectionMatrixInverse),$.isPerspectiveCamera&&($.fov=fs*2*Math.atan(1/$.projectionMatrix.elements[5]),$.zoom=1)}this.getCamera=function(){return Z},this.getFoveation=function(){if(!(d===null&&m===null))return l},this.setFoveation=function($){l=$,d!==null&&(d.fixedFoveation=$),m!==null&&m.fixedFoveation!==void 0&&(m.fixedFoveation=$)},this.hasDepthSensing=function(){return f.texture!==null},this.getDepthSensingMesh=function(){return f.getMesh(Z)},this.getCameraTexture=function($){return p[$]};let rt=null;function St($,mt){if(h=mt.getViewerPose(c||a),g=mt,h!==null){let Et=h.views;m!==null&&(t.setRenderTargetFramebuffer(S,m.framebuffer),t.setRenderTarget(S));let Lt=!1;Et.length!==Z.cameras.length&&(Z.cameras.length=0,Lt=!0);for(let Ct=0;Ct<Et.length;Ct++){let Yt=Et[Ct],Qt=null;if(m!==null)Qt=m.getViewport(Yt);else{let Ae=u.getViewSubImage(d,Yt);Qt=Ae.viewport,Ct===0&&(t.setRenderTargetTextures(S,Ae.colorTexture,Ae.depthStencilTexture),t.setRenderTarget(S))}let Kt=H[Ct];Kt===void 0&&(Kt=new Qe,Kt.layers.enable(Ct),Kt.viewport=new Se,H[Ct]=Kt),Kt.matrix.fromArray(Yt.transform.matrix),Kt.matrix.decompose(Kt.position,Kt.quaternion,Kt.scale),Kt.projectionMatrix.fromArray(Yt.projectionMatrix),Kt.projectionMatrixInverse.copy(Kt.projectionMatrix).invert(),Kt.viewport.set(Qt.x,Qt.y,Qt.width,Qt.height),Ct===0&&(Z.matrix.copy(Kt.matrix),Z.matrix.decompose(Z.position,Z.quaternion,Z.scale)),Lt===!0&&Z.cameras.push(Kt)}let ut=s.enabledFeatures;if(ut&&ut.includes("depth-sensing")&&s.depthUsage=="gpu-optimized"&&x){u=n.getBinding();let Ct=u.getDepthInformation(Et[0]);Ct&&Ct.isValid&&Ct.texture&&f.init(Ct,s.renderState)}if(ut&&ut.includes("camera-access")&&x){t.state.unbindTexture(),u=n.getBinding();for(let Ct=0;Ct<Et.length;Ct++){let Yt=Et[Ct].camera;if(Yt){let Qt=p[Yt];Qt||(Qt=new Qs,p[Yt]=Qt);let Kt=u.getCameraImage(Yt);Qt.sourceTexture=Kt}}}}for(let Et=0;Et<R.length;Et++){let Lt=E[Et],ut=R[Et];Lt!==null&&ut!==void 0&&ut.update(Lt,mt,c||a)}rt&&rt($,mt),mt.detectedPlanes&&n.dispatchEvent({type:"planesdetected",data:mt}),g=null}let Ft=new qu;Ft.setAnimationLoop(St),this.setAnimationLoop=function($){rt=$},this.dispose=function(){}}},dx=new xe,nd=new Ht;nd.set(-1,0,0,0,1,0,0,0,1);function fx(i,t){function e(f,p){f.matrixAutoUpdate===!0&&f.updateMatrix(),p.value.copy(f.matrix)}function n(f,p){p.color.getRGB(f.fogColor.value,jl(i)),p.isFog?(f.fogNear.value=p.near,f.fogFar.value=p.far):p.isFogExp2&&(f.fogDensity.value=p.density)}function s(f,p,b,T,S){p.isNodeMaterial?p.uniformsNeedUpdate=!1:p.isMeshBasicMaterial?r(f,p):p.isMeshLambertMaterial?(r(f,p),p.envMap&&(f.envMapIntensity.value=p.envMapIntensity)):p.isMeshToonMaterial?(r(f,p),u(f,p)):p.isMeshPhongMaterial?(r(f,p),h(f,p),p.envMap&&(f.envMapIntensity.value=p.envMapIntensity)):p.isMeshStandardMaterial?(r(f,p),d(f,p),p.isMeshPhysicalMaterial&&m(f,p,S)):p.isMeshMatcapMaterial?(r(f,p),g(f,p)):p.isMeshDepthMaterial?r(f,p):p.isMeshDistanceMaterial?(r(f,p),x(f,p)):p.isMeshNormalMaterial?r(f,p):p.isLineBasicMaterial?(a(f,p),p.isLineDashedMaterial&&o(f,p)):p.isPointsMaterial?l(f,p,b,T):p.isSpriteMaterial?c(f,p):p.isShadowMaterial?(f.color.value.copy(p.color),f.opacity.value=p.opacity):p.isShaderMaterial&&(p.uniformsNeedUpdate=!1)}function r(f,p){f.opacity.value=p.opacity,p.color&&f.diffuse.value.copy(p.color),p.emissive&&f.emissive.value.copy(p.emissive).multiplyScalar(p.emissiveIntensity),p.map&&(f.map.value=p.map,e(p.map,f.mapTransform)),p.alphaMap&&(f.alphaMap.value=p.alphaMap,e(p.alphaMap,f.alphaMapTransform)),p.bumpMap&&(f.bumpMap.value=p.bumpMap,e(p.bumpMap,f.bumpMapTransform),f.bumpScale.value=p.bumpScale,p.side===en&&(f.bumpScale.value*=-1)),p.normalMap&&(f.normalMap.value=p.normalMap,e(p.normalMap,f.normalMapTransform),f.normalScale.value.copy(p.normalScale),p.side===en&&f.normalScale.value.negate()),p.displacementMap&&(f.displacementMap.value=p.displacementMap,e(p.displacementMap,f.displacementMapTransform),f.displacementScale.value=p.displacementScale,f.displacementBias.value=p.displacementBias),p.emissiveMap&&(f.emissiveMap.value=p.emissiveMap,e(p.emissiveMap,f.emissiveMapTransform)),p.specularMap&&(f.specularMap.value=p.specularMap,e(p.specularMap,f.specularMapTransform)),p.alphaTest>0&&(f.alphaTest.value=p.alphaTest);let b=t.get(p),T=b.envMap,S=b.envMapRotation;T&&(f.envMap.value=T,f.envMapRotation.value.setFromMatrix4(dx.makeRotationFromEuler(S)).transpose(),T.isCubeTexture&&T.isRenderTargetTexture===!1&&f.envMapRotation.value.premultiply(nd),f.reflectivity.value=p.reflectivity,f.ior.value=p.ior,f.refractionRatio.value=p.refractionRatio),p.lightMap&&(f.lightMap.value=p.lightMap,f.lightMapIntensity.value=p.lightMapIntensity,e(p.lightMap,f.lightMapTransform)),p.aoMap&&(f.aoMap.value=p.aoMap,f.aoMapIntensity.value=p.aoMapIntensity,e(p.aoMap,f.aoMapTransform))}function a(f,p){f.diffuse.value.copy(p.color),f.opacity.value=p.opacity,p.map&&(f.map.value=p.map,e(p.map,f.mapTransform))}function o(f,p){f.dashSize.value=p.dashSize,f.totalSize.value=p.dashSize+p.gapSize,f.scale.value=p.scale}function l(f,p,b,T){f.diffuse.value.copy(p.color),f.opacity.value=p.opacity,f.size.value=p.size*b,f.scale.value=T*.5,p.map&&(f.map.value=p.map,e(p.map,f.uvTransform)),p.alphaMap&&(f.alphaMap.value=p.alphaMap,e(p.alphaMap,f.alphaMapTransform)),p.alphaTest>0&&(f.alphaTest.value=p.alphaTest)}function c(f,p){f.diffuse.value.copy(p.color),f.opacity.value=p.opacity,f.rotation.value=p.rotation,p.map&&(f.map.value=p.map,e(p.map,f.mapTransform)),p.alphaMap&&(f.alphaMap.value=p.alphaMap,e(p.alphaMap,f.alphaMapTransform)),p.alphaTest>0&&(f.alphaTest.value=p.alphaTest)}function h(f,p){f.specular.value.copy(p.specular),f.shininess.value=Math.max(p.shininess,1e-4)}function u(f,p){p.gradientMap&&(f.gradientMap.value=p.gradientMap)}function d(f,p){f.metalness.value=p.metalness,p.metalnessMap&&(f.metalnessMap.value=p.metalnessMap,e(p.metalnessMap,f.metalnessMapTransform)),f.roughness.value=p.roughness,p.roughnessMap&&(f.roughnessMap.value=p.roughnessMap,e(p.roughnessMap,f.roughnessMapTransform)),p.envMap&&(f.envMapIntensity.value=p.envMapIntensity)}function m(f,p,b){f.ior.value=p.ior,p.diffuseRoughness>0&&(f.diffuseRoughness.value=p.diffuseRoughness,p.diffuseRoughnessMap&&(f.diffuseRoughnessMap.value=p.diffuseRoughnessMap,e(p.diffuseRoughnessMap,f.diffuseRoughnessMapTransform))),p.sheen>0&&(f.sheenColor.value.copy(p.sheenColor).multiplyScalar(p.sheen),f.sheenRoughness.value=p.sheenRoughness,p.sheenColorMap&&(f.sheenColorMap.value=p.sheenColorMap,e(p.sheenColorMap,f.sheenColorMapTransform)),p.sheenRoughnessMap&&(f.sheenRoughnessMap.value=p.sheenRoughnessMap,e(p.sheenRoughnessMap,f.sheenRoughnessMapTransform))),p.clearcoat>0&&(f.clearcoat.value=p.clearcoat,f.clearcoatRoughness.value=p.clearcoatRoughness,p.clearcoatMap&&(f.clearcoatMap.value=p.clearcoatMap,e(p.clearcoatMap,f.clearcoatMapTransform)),p.clearcoatRoughnessMap&&(f.clearcoatRoughnessMap.value=p.clearcoatRoughnessMap,e(p.clearcoatRoughnessMap,f.clearcoatRoughnessMapTransform)),p.clearcoatNormalMap&&(f.clearcoatNormalMap.value=p.clearcoatNormalMap,e(p.clearcoatNormalMap,f.clearcoatNormalMapTransform),f.clearcoatNormalScale.value.copy(p.clearcoatNormalScale),p.side===en&&f.clearcoatNormalScale.value.negate())),p.dispersion>0&&(f.dispersion.value=p.dispersion),p.retroreflectivity>0&&(f.retroreflectivity.value=p.retroreflectivity),p.iridescence>0&&(f.iridescence.value=p.iridescence,f.iridescenceIOR.value=p.iridescenceIOR,f.iridescenceThicknessMinimum.value=p.iridescenceThicknessMinimum,f.iridescenceThicknessMaximum.value=p.iridescenceThicknessMaximum,p.iridescenceMap&&(f.iridescenceMap.value=p.iridescenceMap,e(p.iridescenceMap,f.iridescenceMapTransform)),p.iridescenceThicknessMap&&(f.iridescenceThicknessMap.value=p.iridescenceThicknessMap,e(p.iridescenceThicknessMap,f.iridescenceThicknessMapTransform))),p.transmission>0&&(f.transmission.value=p.transmission,f.transmissionSamplerMap.value=b.texture,f.transmissionSamplerSize.value.set(b.width,b.height),p.transmissionMap&&(f.transmissionMap.value=p.transmissionMap,e(p.transmissionMap,f.transmissionMapTransform)),f.thickness.value=p.thickness,p.thicknessMap&&(f.thicknessMap.value=p.thicknessMap,e(p.thicknessMap,f.thicknessMapTransform)),f.attenuationDistance.value=p.attenuationDistance,f.attenuationColor.value.copy(p.attenuationColor)),p.anisotropy>0&&(f.anisotropyVector.value.set(p.anisotropy*Math.cos(p.anisotropyRotation),p.anisotropy*Math.sin(p.anisotropyRotation)),p.anisotropyMap&&(f.anisotropyMap.value=p.anisotropyMap,e(p.anisotropyMap,f.anisotropyMapTransform))),f.specularIntensity.value=p.specularIntensity,f.specularColor.value.copy(p.specularColor),p.specularColorMap&&(f.specularColorMap.value=p.specularColorMap,e(p.specularColorMap,f.specularColorMapTransform)),p.specularIntensityMap&&(f.specularIntensityMap.value=p.specularIntensityMap,e(p.specularIntensityMap,f.specularIntensityMapTransform))}function g(f,p){p.matcap&&(f.matcap.value=p.matcap)}function x(f,p){let b=t.get(p).light;f.referencePosition.value.setFromMatrixPosition(b.matrixWorld),f.nearDistance.value=b.shadow.camera.near,f.farDistance.value=b.shadow.camera.far}return{refreshFogUniforms:n,refreshMaterialUniforms:s}}function px(i,t,e,n){let s={},r={};function a(b,T){let S=T.program;n.uniformBlockBinding(b,S,s[b.id])}function o(b,T){let S=s[b.id];S===void 0&&(g(b),S=l(b),s[b.id]=S,b.addEventListener("dispose",f));let R=T.program;n.updateUBOMapping(b,R);let E=t.render.frame;r[b.id]!==E&&(c(b),r[b.id]=E)}function l(b){let T=i.createBuffer(),S=b.__size,R=b.usage;return i.bindBuffer(i.UNIFORM_BUFFER,T),i.bufferData(i.UNIFORM_BUFFER,S,R),i.bindBuffer(i.UNIFORM_BUFFER,null),T}function c(b){let T=s[b.id],S=b.uniforms,R=b.__cache;i.bindBuffer(i.UNIFORM_BUFFER,T);for(let E=0,v=S.length;E<v;E++){let M=S[E];if(Array.isArray(M))for(let O=0,D=M.length;O<D;O++)h(M[O],E,O,R);else h(M,E,0,R)}i.bindBuffer(i.UNIFORM_BUFFER,null)}function h(b,T,S,R){if(d(b,T,S,R)===!0){let E=b.__offset,v=b.value;if(Array.isArray(v)){let M=0;for(let O=0;O<v.length;O++){let D=v[O],U=x(D,!0);u(D,b.__data,M),M+=U.storage/Float32Array.BYTES_PER_ELEMENT}}else u(v,b.__data,0);i.bufferSubData(i.UNIFORM_BUFFER,E,b.__data)}}function u(b,T,S){typeof b=="number"||typeof b=="boolean"?T[S]=b:b.isMatrix3?(T[S]=b.elements[0],T[S+1]=b.elements[1],T[S+2]=b.elements[2],T[S+3]=0,T[S+4]=b.elements[3],T[S+5]=b.elements[4],T[S+6]=b.elements[5],T[S+7]=0,T[S+8]=b.elements[6],T[S+9]=b.elements[7],T[S+10]=b.elements[8],T[S+11]=0):ArrayBuffer.isView(b)?T.set(b.subarray(0,T.length-S),S):b.toArray(T,S)}function d(b,T,S,R){let E=b.value,v=T+"_"+S;if(Array.isArray(E)){R[v]===void 0&&(R[v]=[]);let M=R[v],O=!1;for(let D=0;D<E.length;D++)m(E[D],M,D)===!0&&(O=!0);return O}return m(E,R,v)}function m(b,T,S){if(T[S]===void 0)return typeof b=="number"||typeof b=="boolean"?T[S]=b:ArrayBuffer.isView(b)?T[S]=b.slice():T[S]=b.clone(),!0;{let R=T[S];if(typeof b=="number"||typeof b=="boolean"){if(R!==b)return T[S]=b,!0}else{if(ArrayBuffer.isView(b))return!0;if(R.equals(b)===!1)return R.copy(b),!0}}return!1}function g(b){let T=b.uniforms,S=0,R=16;for(let v=0,M=T.length;v<M;v++){let O=Array.isArray(T[v])?T[v]:[T[v]];for(let D=0,U=O.length;D<U;D++){let H=O[D],Z=Array.isArray(H.value)?H.value:[H.value],I=Array.isArray(T[v])||Array.isArray(H.value),q=S;for(let W=0,st=Z.length;W<st;W++){let Y=Z[W],it=x(Y,I),rt=S%R,St=rt%it.boundary,Ft=rt+St;S+=St,Ft!==0&&R-Ft<it.storage&&(S+=R-Ft),W===0&&(q=S),S+=it.storage}let J=H.type==="int"?Int32Array:H.type==="uint"?Uint32Array:Float32Array;H.__data=new J((S-q)/Float32Array.BYTES_PER_ELEMENT),H.__offset=q}}let E=S%R;return E>0&&(S+=R-E),b.__size=S,b.__cache={},this}function x(b,T){let S={boundary:0,storage:0};return typeof b=="number"||typeof b=="boolean"?(S.boundary=4,S.storage=4):b.isVector2?(S.boundary=8,S.storage=8):b.isVector3||b.isColor?(S.boundary=16,S.storage=12):b.isVector4?(S.boundary=16,S.storage=16):b.isMatrix3?(S.boundary=16,S.storage=48):b.isMatrix4?(S.boundary=16,S.storage=64):b.isTexture?Bt("WebGLRenderer: Texture samplers can not be part of an uniforms group."):ArrayBuffer.isView(b)?(S.boundary=16,S.storage=b.byteLength):Bt("WebGLRenderer: Unsupported uniform value type.",b),T===!0&&(S.boundary=16,S.storage=Math.ceil(S.storage/16)*16),S}function f(b){let T=b.target;T.removeEventListener("dispose",f),i.deleteBuffer(s[T.id]),delete s[T.id],delete r[T.id]}function p(){for(let b in s)i.deleteBuffer(s[b]);s={},r={}}return{bind:a,update:o,dispose:p}}var mx=new Uint16Array([12469,15057,12620,14925,13266,14620,13807,14376,14323,13990,14545,13625,14713,13328,14840,12882,14931,12528,14996,12233,15039,11829,15066,11525,15080,11295,15085,10976,15082,10705,15073,10495,13880,14564,13898,14542,13977,14430,14158,14124,14393,13732,14556,13410,14702,12996,14814,12596,14891,12291,14937,11834,14957,11489,14958,11194,14943,10803,14921,10506,14893,10278,14858,9960,14484,14039,14487,14025,14499,13941,14524,13740,14574,13468,14654,13106,14743,12678,14818,12344,14867,11893,14889,11509,14893,11180,14881,10751,14852,10428,14812,10128,14765,9754,14712,9466,14764,13480,14764,13475,14766,13440,14766,13347,14769,13070,14786,12713,14816,12387,14844,11957,14860,11549,14868,11215,14855,10751,14825,10403,14782,10044,14729,9651,14666,9352,14599,9029,14967,12835,14966,12831,14963,12804,14954,12723,14936,12564,14917,12347,14900,11958,14886,11569,14878,11247,14859,10765,14828,10401,14784,10011,14727,9600,14660,9289,14586,8893,14508,8533,15111,12234,15110,12234,15104,12216,15092,12156,15067,12010,15028,11776,14981,11500,14942,11205,14902,10752,14861,10393,14812,9991,14752,9570,14682,9252,14603,8808,14519,8445,14431,8145,15209,11449,15208,11451,15202,11451,15190,11438,15163,11384,15117,11274,15055,10979,14994,10648,14932,10343,14871,9936,14803,9532,14729,9218,14645,8742,14556,8381,14461,8020,14365,7603,15273,10603,15272,10607,15267,10619,15256,10631,15231,10614,15182,10535,15118,10389,15042,10167,14963,9787,14883,9447,14800,9115,14710,8665,14615,8318,14514,7911,14411,7507,14279,7198,15314,9675,15313,9683,15309,9712,15298,9759,15277,9797,15229,9773,15166,9668,15084,9487,14995,9274,14898,8910,14800,8539,14697,8234,14590,7790,14479,7409,14367,7067,14178,6621,15337,8619,15337,8631,15333,8677,15325,8769,15305,8871,15264,8940,15202,8909,15119,8775,15022,8565,14916,8328,14804,8009,14688,7614,14569,7287,14448,6888,14321,6483,14088,6171,15350,7402,15350,7419,15347,7480,15340,7613,15322,7804,15287,7973,15229,8057,15148,8012,15046,7846,14933,7611,14810,7357,14682,7069,14552,6656,14421,6316,14251,5948,14007,5528,15356,5942,15356,5977,15353,6119,15348,6294,15332,6551,15302,6824,15249,7044,15171,7122,15070,7050,14949,6861,14818,6611,14679,6349,14538,6067,14398,5651,14189,5311,13935,4958,15359,4123,15359,4153,15356,4296,15353,4646,15338,5160,15311,5508,15263,5829,15188,6042,15088,6094,14966,6001,14826,5796,14678,5543,14527,5287,14377,4985,14133,4586,13869,4257,15360,1563,15360,1642,15358,2076,15354,2636,15341,3350,15317,4019,15273,4429,15203,4732,15105,4911,14981,4932,14836,4818,14679,4621,14517,4386,14359,4156,14083,3795,13808,3437,15360,122,15360,137,15358,285,15355,636,15344,1274,15322,2177,15281,2765,15215,3223,15120,3451,14995,3569,14846,3567,14681,3466,14511,3305,14344,3121,14037,2800,13753,2467,15360,0,15360,1,15359,21,15355,89,15346,253,15325,479,15287,796,15225,1148,15133,1492,15008,1749,14856,1882,14685,1886,14506,1783,14324,1608,13996,1398,13702,1183]),Vn=null;function gx(){return Vn===null&&(Vn=new ya(mx,16,16,Ti,Ln),Vn.name="DFG_LUT",Vn.minFilter=tn,Vn.magFilter=tn,Vn.wrapS=On,Vn.wrapT=On,Vn.generateMipmaps=!1,Vn.needsUpdate=!0),Vn}var Po=class{constructor(t={}){let{canvas:e=mu(),context:n=null,depth:s=!0,stencil:r=!1,alpha:a=!1,antialias:o=!1,premultipliedAlpha:l=!0,preserveDrawingBuffer:c=!1,powerPreference:h="default",failIfMajorPerformanceCaveat:u=!1,reversedDepthBuffer:d=!1,outputBufferType:m=on}=t;this.isWebGLRenderer=!0;let g;if(n!==null){if(typeof WebGLRenderingContext<"u"&&n instanceof WebGLRenderingContext)throw new Error("THREE.WebGLRenderer: WebGL 1 is not supported since r163.");g=n.getContextAttributes().alpha}else g=a;let x=m,f=new Set([Za,Ya,qa]),p=new Set([on,Nn,Ss,zi,Wa,Xa]),b=new Uint32Array(4),T=new Int32Array(4),S={textures:[],min:[],max:[],resolution:[]},R=null,E=null,v=[],M=[],O=null;this.domElement=e,this.debug={checkShaderErrors:!0,diagnostics:{keywords:!1},onShaderError:null},this.autoClear=!0,this.autoClearColor=!0,this.autoClearDepth=!0,this.autoClearStencil=!0,this.sortObjects=!0,this.clippingPlanes=[],this.localClippingEnabled=!1,this.toneMapping=zn,this.toneMappingExposure=1,this.transmissionResolutionScale=1;let D=this,U=!1,H=null,Z=null,I=null,q=null;this._outputColorSpace=$e;let J=0,W=0,st=null,Y=-1,it=null,rt=new Se,St=new Se,Ft=null,$=new Xt(0),mt=0,Et=e.width,Lt=e.height,ut=1,zt=null,pe=null,Ct=new Se(0,0,Et,Lt),Yt=new Se(0,0,Et,Lt),Qt=!1,Kt=new xi,Ae=new ba,Te=!1,ke=!1,dt=new xe,ue=new B,oe=new Se,Ze={background:null,fog:null,environment:null,overrideMaterial:null,isScene:!0},Je=!1;function vn(){return st===null?ut:1}let F=n;function xn(y,L){return e.getContext(y,L)}let _e,ye,bt,Pe,kt,Wt,w,_,V,at,nt,ft,_t,j,Q,gt,N,tt,K,vt,ht,pt,Dt;try{let y={alpha:!0,depth:s,stencil:r,antialias:o,premultipliedAlpha:l,preserveDrawingBuffer:c,powerPreference:h,failIfMajorPerformanceCaveat:u};if("setAttribute"in e&&e.setAttribute("data-engine",`three.js r${"187"}`),e.addEventListener("webglcontextlost",Ot,!1),e.addEventListener("webglcontextrestored",Zt,!1),e.addEventListener("webglcontextcreationerror",wt,!1),F===null){let L="webgl2";if(F=xn(L,y),F===null)throw xn(L)?new Error("THREE.WebGLRenderer: Error creating WebGL context with your selected attributes."):new Error("THREE.WebGLRenderer: Error creating WebGL context.")}$t()}catch(y){throw e.removeEventListener("webglcontextlost",Ot,!1),e.removeEventListener("webglcontextrestored",Zt,!1),e.removeEventListener("webglcontextcreationerror",wt,!1),Vt("WebGLRenderer: "+y.message),y}function $t(){_e=new A0(F),_e.init(),ht=new cx(F,_e),ye=new g0(F,_e,t,ht),bt=new ox(F,_e),ye.reversedDepthBuffer&&d&&bt.buffers.depth.setReversed(!0),Z=F.createFramebuffer(),I=F.createFramebuffer(),q=F.createFramebuffer(),Pe=new P0(F),kt=new Yv,Wt=new lx(F,_e,bt,kt,ye,ht,Pe),w=new E0(D),_=new Ip(F),pt=new p0(F,_),V=new C0(F,_,Pe,pt),at=new I0(F,V,_,pt,Pe),tt=new N0(F,ye,Wt),Q=new v0(kt),nt=new qv(D,w,_e,ye,pt,Q),ft=new fx(D,kt),_t=new Jv,j=new ex(_e),N=new f0(D,w,bt,at,g,l),gt=new ax(D,at,ye),Dt=new px(F,Pe,ye,bt),K=new m0(F,_e,Pe),vt=new R0(F,_e,Pe),Pe.programs=nt.programs,D.capabilities=ye,D.extensions=_e,D.properties=kt,D.renderLists=_t,D.shadowMap=gt,D.state=bt,D.info=Pe}x!==on&&(O=new D0(x,e.width,e.height,o,s,r));let lt=new uc(D,F);this.xr=lt,this.getContext=function(){return F},this.getContextAttributes=function(){return F.getContextAttributes()},this.forceContextLoss=function(){let y=_e.get("WEBGL_lose_context");y&&y.loseContext()},this.forceContextRestore=function(){let y=_e.get("WEBGL_lose_context");y&&y.restoreContext()},this.getPixelRatio=function(){return ut},this.setPixelRatio=function(y){y!==void 0&&(ut=y,this.setSize(Et,Lt,!1))},this.getSize=function(y){return y.set(Et,Lt)},this.setSize=function(y,L,X=!0){if(lt.isPresenting){Bt("WebGLRenderer: Can't change size while VR device is presenting.");return}Et=y,Lt=L,e.width=Math.floor(y*ut),e.height=Math.floor(L*ut),X===!0&&(e.style.width=y+"px",e.style.height=L+"px"),O!==null&&O.setSize(e.width,e.height),this.setViewport(0,0,y,L)},this.getDrawingBufferSize=function(y){return y.set(Et*ut,Lt*ut).floor()},this.setDrawingBufferSize=function(y,L,X){Et=y,Lt=L,ut=X,e.width=Math.floor(y*X),e.height=Math.floor(L*X),this.setViewport(0,0,y,L)},this.setEffects=function(y){if(x===on){Vt("WebGLRenderer: setEffects() requires outputBufferType set to HalfFloatType or FloatType.");return}if(y){for(let L=0;L<y.length;L++)if(y[L].isOutputPass===!0){Bt("WebGLRenderer: OutputPass is not needed in setEffects(). Tone mapping and color space conversion are applied automatically.");break}}O.setEffects(y||[])},this.getCurrentViewport=function(y){return y.copy(rt)},this.getViewport=function(y){return y.copy(Ct)},this.setViewport=function(y,L,X,z){y.isVector4?Ct.set(y.x,y.y,y.z,y.w):Ct.set(y,L,X,z),bt.viewport(rt.copy(Ct).multiplyScalar(vn()).round())},this.getScissor=function(y){return y.copy(Yt)},this.setScissor=function(y,L,X,z){y.isVector4?Yt.set(y.x,y.y,y.z,y.w):Yt.set(y,L,X,z),bt.scissor(St.copy(Yt).multiplyScalar(vn()).round())},this.getScissorTest=function(){return Qt},this.setScissorTest=function(y){bt.setScissorTest(Qt=y)},this.setOpaqueSort=function(y){zt=y},this.setTransparentSort=function(y){pe=y},this.getClearColor=function(y){return y.copy(N.getClearColor())},this.setClearColor=function(){N.setClearColor(...arguments)},this.getClearAlpha=function(){return N.getClearAlpha()},this.setClearAlpha=function(){N.setClearAlpha(...arguments)},this.clear=function(y=!0,L=!0,X=!0){let z=0;if(y){let G=!1;if(st!==null){let yt=st.texture.format;G=f.has(yt)}if(G){let yt=st.texture.type,Rt=p.has(yt),xt=N.getClearColor(),At=N.getClearAlpha(),It=xt.r,qt=xt.g,ee=xt.b;Rt?(b[0]=It,b[1]=qt,b[2]=ee,b[3]=At,F.clearBufferuiv(F.COLOR,0,b)):(T[0]=It,T[1]=qt,T[2]=ee,T[3]=At,F.clearBufferiv(F.COLOR,0,T))}else z|=F.COLOR_BUFFER_BIT}L&&(z|=F.DEPTH_BUFFER_BIT,this.state.buffers.depth.setMask(!0)),X&&(z|=F.STENCIL_BUFFER_BIT,this.state.buffers.stencil.setMask(4294967295)),z!==0&&F.clear(z)},this.clearColor=function(){this.clear(!0,!1,!1)},this.clearDepth=function(){this.clear(!1,!0,!1)},this.clearStencil=function(){this.clear(!1,!1,!0)},this.setNodesHandler=function(y){y.setRenderer(this),H=y},this.dispose=function(){e.removeEventListener("webglcontextlost",Ot,!1),e.removeEventListener("webglcontextrestored",Zt,!1),e.removeEventListener("webglcontextcreationerror",wt,!1),N.dispose(),_t.dispose(),j.dispose(),Wt.dispose(),kt.dispose(),w.dispose(),at.dispose(),V.dispose(),pt.dispose(),Dt.dispose(),nt.dispose(),lt.dispose(),lt.removeEventListener("sessionstart",wc),lt.removeEventListener("sessionend",Tc),Ei.stop()};function Ot(y){y.preventDefault(),Yl("WebGLRenderer: Context Lost."),U=!0}function Zt(){Yl("WebGLRenderer: Context Restored."),U=!1;let y=Pe.autoReset,L=gt.enabled,X=gt.autoUpdate,z=gt.needsUpdate,G=gt.type;$t(),Pe.autoReset=y,gt.enabled=L,gt.autoUpdate=X,gt.needsUpdate=z,gt.type=G}function wt(y){Vt("WebGLRenderer: A WebGL context could not be created. Reason: ",y.statusMessage)}function fe(y){let L=y.target;L.removeEventListener("dispose",fe),De(L)}function De(y){ci(y),kt.remove(y)}function ci(y){let L=kt.get(y).programs;L!==void 0&&(L.forEach(function(X){nt.releaseProgram(X)}),y.isShaderMaterial&&nt.releaseShaderCache(y))}this.renderBufferDirect=function(y,L,X,z,G,yt){L===null&&(L=Ze);let Rt=G.isMesh&&G.matrixWorld.determinantAffine()<0,xt=Fd(y,L,X,z,G);bt.setMaterial(z,Rt);let At=X.index,It=1;if(z.wireframe===!0){if(At=V.getWireframeAttribute(X),At===void 0)return;It=2}let qt=X.drawRange,ee=X.attributes.position,Pt=qt.start*It,ne=(qt.start+qt.count)*It;yt!==null&&(Pt=Math.max(Pt,yt.start*It),ne=Math.min(ne,(yt.start+yt.count)*It)),At!==null?(Pt=Math.max(Pt,0),ne=Math.min(ne,At.count)):ee!=null&&(Pt=Math.max(Pt,0),ne=Math.min(ne,ee.count));let Ce=ne-Pt;if(Ce<0||Ce===1/0)return;pt.setup(G,z,xt,X,At);let ge,me=K;if(At!==null&&(ge=_.get(At),me=vt,me.setIndex(ge)),G.isMesh)z.wireframe===!0?(bt.setLineWidth(z.wireframeLinewidth*vn()),me.setMode(F.LINES)):me.setMode(F.TRIANGLES);else if(G.isLine){let He=z.linewidth;He===void 0&&(He=1),bt.setLineWidth(He*vn()),G.isLineSegments?me.setMode(F.LINES):G.isLineLoop?me.setMode(F.LINE_LOOP):me.setMode(F.LINE_STRIP)}else G.isPoints?me.setMode(F.POINTS):G.isSprite&&me.setMode(F.TRIANGLES);if(G.isBatchedMesh)if(_e.get("WEBGL_multi_draw"))me.renderMultiDraw(G._multiDrawStarts,G._multiDrawCounts,G._multiDrawCount);else{let He=G._multiDrawStarts,Nt=G._multiDrawCounts,Ke=G._multiDrawCount,le=At?_.get(At).bytesPerElement:1,Ai=kt.get(z).currentProgram.getUniforms();for(let We=0;We<Ke;We++)Ai.setValue(F,"_gl_DrawID",We),me.render(He[We]/le,Nt[We])}else if(G.isInstancedMesh)me.renderInstances(Pt,Ce,G.count);else if(X.isInstancedBufferGeometry){let He=X._maxInstanceCount!==void 0?X._maxInstanceCount:1/0,Nt=Math.min(X.instanceCount,He);me.renderInstances(Pt,Ce,Nt)}else me.render(Pt,Ce)};function Sc(y,L,X,z){H!==null&&y.isNodeMaterial&&H.setObject(z,y),Te===!0&&Q.setState(y,X,!1),y.transparent===!0&&y.side===wn&&y.forceSinglePass===!1?(y.side=en,y.needsUpdate=!0,Ps(y,L,z),y.side=wi,y.needsUpdate=!0,Ps(y,L,z),y.side=wn):Ps(y,L,z)}this.compile=function(y,L,X=null){X===null&&(X=y),H!==null&&H.renderStart(y,L,X),E=j.get(X),E.init(L),M.push(E),X.traverseVisible(function(G){G.isLight&&G.layers.test(L.layers)&&(E.pushLight(G),G.castShadow&&E.pushShadow(G))}),y!==X&&y.traverseVisible(function(G){G.isLight&&G.layers.test(L.layers)&&(E.pushLight(G),G.castShadow&&E.pushShadow(G))}),E.setupLights(),H!==null&&H.updateLights(E.state.lightsArray),ke=this.localClippingEnabled,Te=Q.init(this.clippingPlanes,ke),Te===!0&&Q.setGlobalState(this.clippingPlanes,L),H!==null&&gt.render(E.state.shadowsArray,X,L);let z=new Set;return y.traverse(function(G){if(!(G.isMesh||G.isPoints||G.isLine||G.isSprite))return;let yt=G.material;if(yt)if(Array.isArray(yt))for(let Rt=0;Rt<yt.length;Rt++){let xt=yt[Rt];Sc(xt,X,L,G),z.add(xt)}else Sc(yt,X,L,G),z.add(yt)}),E=M.pop(),H!==null&&H.renderEnd(),z},this.compileAsync=function(y,L,X=null){let z=this.compile(y,L,X);return new Promise(G=>{function yt(){if(z.forEach(function(Rt){let At=kt.get(Rt).currentProgram;(At===void 0||At.isReady())&&z.delete(Rt)}),z.size===0){G(y);return}setTimeout(yt,10)}_e.get("KHR_parallel_shader_compile")!==null?yt():setTimeout(yt,10)})};let Oo=null;function Dd(y){Oo&&Oo(y)}function wc(){Ei.stop()}function Tc(){Ei.start()}let Ei=new qu;Ei.setAnimationLoop(Dd),typeof self<"u"&&Ei.setContext(self),this.setAnimationLoop=function(y){Oo=y,lt.setAnimationLoop(y),y===null?Ei.stop():Ei.start()},lt.addEventListener("sessionstart",wc),lt.addEventListener("sessionend",Tc),this.render=function(y,L){if(L!==void 0&&L.isCamera!==!0){Vt("WebGLRenderer.render: camera is not an instance of THREE.Camera.");return}if(U===!0)return;H!==null&&H.renderStart(y,L);let X=lt.enabled===!0&&lt.isPresenting===!0,z=O!==null&&(st===null||X)&&O.begin(D,st);if(y.matrixWorldAutoUpdate===!0&&y.updateMatrixWorld(),L.parent===null&&L.matrixWorldAutoUpdate===!0&&L.updateMatrixWorld(),lt.enabled===!0&&lt.isPresenting===!0&&(O===null||O.isCompositing()===!1)&&(lt.cameraAutoUpdate===!0&&lt.updateCamera(L),L=lt.getCamera()),y.isScene===!0&&y.onBeforeRender(D,y,L,st),E=j.get(y,M.length),E.init(L),E.state.textureUnits=Wt.getTextureUnits(),M.push(E),dt.multiplyMatrices(L.projectionMatrix,L.matrixWorldInverse),L.isArrayCamera?Ae.setFromArrayCamera(L):Kt.setFromProjectionMatrix(dt,Mn,L.reversedDepth),ke=this.localClippingEnabled,Te=Q.init(this.clippingPlanes,ke),R=_t.get(y,v.length),R.init(),v.push(R),this.info.render.frame++,lt.enabled===!0&&lt.isPresenting===!0){let Rt=D.xr.getDepthSensingMesh();Rt!==null&&Bo(Rt,L,-1/0,D.sortObjects)}Bo(y,L,0,D.sortObjects),R.finish(),H!==null&&H.updateLights(E.state.lightsArray),D.sortObjects===!0&&R.sort(zt,pe),Je=lt.enabled===!1||lt.isPresenting===!1||lt.hasDepthSensing()===!1,Je&&N.addToRenderList(R,y),this.info.autoReset===!0&&this.info.reset(),Te===!0&&Q.beginShadows();let G=E.state.shadowsArray;if(gt.render(G,y,L),Te===!0&&Q.endShadows(),(z&&O.hasRenderPass())===!1){let Rt=R.opaque,xt=R.transmissive;if(E.setupLights(),L.isArrayCamera){let At=L.cameras;if(xt.length>0)for(let It=0,qt=At.length;It<qt;It++){let ee=At[It];Ac(Rt,xt,y,ee)}Je&&N.render(y);for(let It=0,qt=At.length;It<qt;It++){let ee=At[It];Ec(R,y,ee,ee.viewport)}}else xt.length>0&&Ac(Rt,xt,y,L),Je&&N.render(y),Ec(R,y,L)}st!==null&&W===0&&(Wt.updateMultisampleRenderTarget(st),Wt.updateRenderTargetMipmap(st)),z&&O.end(D),y.isScene===!0&&y.onAfterRender(D,y,L),pt.resetDefaultState(),Y=-1,it=null,M.pop(),M.length>0?(E=M[M.length-1],Wt.setTextureUnits(E.state.textureUnits),Te===!0&&Q.setGlobalState(D.clippingPlanes,E.state.camera)):E=null,v.pop(),v.length>0?R=v[v.length-1]:R=null,H!==null&&H.renderEnd()};function Bo(y,L,X,z){if(y.visible===!1)return;if(y.layers.test(L.layers)){if(y.isGroup)X=y.renderOrder;else if(y.isLOD)y.autoUpdate===!0&&y.update(L);else if(y.isLight)E.pushLight(y),y.castShadow&&E.pushShadow(y);else if(y.isSprite){let Rt=L.isArrayCamera?Ae:Kt;if(!y.frustumCulled||y.intersectsFrustum(Rt)){z&&oe.setFromMatrixPosition(y.matrixWorld).applyMatrix4(dt);let xt=at.update(y),At=y.material;At.visible&&R.push(y,xt,At,X,oe.z,null,L)}}else if(y.isMesh||y.isLine||y.isPoints){let Rt=L.isArrayCamera?Ae:Kt;if(!y.frustumCulled||y.intersectsFrustum(Rt)){let xt=at.update(y),At=y.material;if(z&&(y.boundingSphere!==void 0?(y.boundingSphere===null&&y.computeBoundingSphere(),oe.copy(y.boundingSphere.center)):(xt.boundingSphere===null&&xt.computeBoundingSphere(),oe.copy(xt.boundingSphere.center)),oe.applyMatrix4(y.matrixWorld).applyMatrix4(dt)),Array.isArray(At)){let It=xt.groups;for(let qt=0,ee=It.length;qt<ee;qt++){let Pt=It[qt],ne=At[Pt.materialIndex];ne&&ne.visible&&R.push(y,xt,ne,X,oe.z,Pt,L)}}else At.visible&&R.push(y,xt,At,X,oe.z,null,L)}}}let yt=y.children;for(let Rt=0,xt=yt.length;Rt<xt;Rt++)Bo(yt[Rt],L,X,z)}function Ec(y,L,X,z){let{opaque:G,transmissive:yt,transparent:Rt}=y;E.setupLightsView(X),Te===!0&&Q.setGlobalState(D.clippingPlanes,X),z&&bt.viewport(rt.copy(z)),G.length>0&&wr(G,L,X),yt.length>0&&wr(yt,L,X),Rt.length>0&&wr(Rt,L,X),bt.buffers.depth.setTest(!0),bt.buffers.depth.setMask(!0),bt.buffers.color.setMask(!0),bt.setPolygonOffset(!1)}function Ac(y,L,X,z){if((X.isScene===!0?X.overrideMaterial:null)!==null)return;if(E.state.transmissionRenderTarget[z.id]===void 0){let Pt=_e.has("EXT_color_buffer_half_float")||_e.has("EXT_color_buffer_float");E.state.transmissionRenderTarget[z.id]=new pn(1,1,{generateMipmaps:!0,type:Pt?Ln:on,minFilter:ai,samples:Math.max(4,ye.samples),stencilBuffer:r,resolveDepthBuffer:!1,resolveStencilBuffer:!1,storeMultisampledDepthBuffer:!1,storeMultisampledStencilBuffer:!1,colorSpace:ie.workingColorSpace})}let yt=E.state.transmissionRenderTarget[z.id],Rt=z.viewport||rt;yt.setSize(Rt.z*D.transmissionResolutionScale,Rt.w*D.transmissionResolutionScale);let xt=D.getRenderTarget(),At=D.getActiveCubeFace(),It=D.getActiveMipmapLevel();D.setRenderTarget(yt),D.getClearColor($),mt=D.getClearAlpha(),mt<1&&D.setClearColor(16777215,.5),D.clear(),Je&&N.render(X);let qt=D.toneMapping;D.toneMapping=zn;let ee=z.viewport;if(z.viewport!==void 0&&(z.viewport=void 0),E.setupLightsView(z),Te===!0&&Q.setGlobalState(D.clippingPlanes,z),wr(y,X,z),Wt.updateMultisampleRenderTarget(yt),Wt.updateRenderTargetMipmap(yt),_e.has("WEBGL_multisampled_render_to_texture")===!1){let Pt=!1;for(let ne=0,Ce=L.length;ne<Ce;ne++){let ge=L[ne],{object:me,geometry:He,material:Nt,group:Ke}=ge;if(Nt.side===wn&&me.layers.test(z.layers)){let le=Nt.side;Nt.side=en,Nt.needsUpdate=!0,Cc(me,X,z,He,Nt,Ke),Nt.side=le,Nt.needsUpdate=!0,Pt=!0}}Pt===!0&&(Wt.updateMultisampleRenderTarget(yt),Wt.updateRenderTargetMipmap(yt))}D.setRenderTarget(xt,At,It),D.setClearColor($,mt),ee!==void 0&&(z.viewport=ee),D.toneMapping=qt}function wr(y,L,X){let z=L.isScene===!0?L.overrideMaterial:null;for(let G=0,yt=y.length;G<yt;G++){let Rt=y[G],{object:xt,geometry:At,group:It}=Rt,qt=Rt.material;qt.allowOverride===!0&&z!==null&&(qt=z),xt.layers.test(X.layers)&&Cc(xt,L,X,At,qt,It)}}function Cc(y,L,X,z,G,yt){H!==null&&G.isNodeMaterial&&H.setObject(y,G),y.onBeforeRender(D,L,X,z,G,yt),y.modelViewMatrix.multiplyMatrices(X.matrixWorldInverse,y.matrixWorld),y.normalMatrix.getNormalMatrix(y.modelViewMatrix),G.onBeforeRender(D,L,X,z,y,yt),G.transparent===!0&&G.side===wn&&G.forceSinglePass===!1?(G.side=en,G.needsUpdate=!0,D.renderBufferDirect(X,L,z,G,y,yt),G.side=wi,G.needsUpdate=!0,D.renderBufferDirect(X,L,z,G,y,yt),G.side=wn):D.renderBufferDirect(X,L,z,G,y,yt),y.onAfterRender(D,L,X,z,G,yt)}function Rc(y){let L=0;for(let X of y)X.texture!==null&&L++;return L}function Ps(y,L,X){L.isScene!==!0&&(L=Ze);let z=kt.get(y),G=E.state.lights,yt=E.state.shadowsArray,Rt=G.state.version,xt=nt.getParameters(y,G.state,yt,L,X,E.state.lightProbeGridArray),At=nt.getProgramCacheKey(xt),It=z.programs;z.environment=y.isMeshStandardMaterial||y.isMeshLambertMaterial||y.isMeshPhongMaterial?L.environment:null,z.fog=L.fog;let qt=y.isMeshStandardMaterial||y.isMeshLambertMaterial&&!y.envMap||y.isMeshPhongMaterial&&!y.envMap;z.envMap=w.get(y.envMap||z.environment,qt),z.envMapRotation=z.environment!==null&&y.envMap===null?L.environmentRotation:y.envMapRotation,It===void 0&&(y.addEventListener("dispose",fe),It=new Map,z.programs=It,z.programVariants=new Map);let ee=It.get(At);if(ee!==void 0){if(z.currentProgram===ee&&z.lightsStateVersion===Rt)return Nc(y,xt),ee}else xt.uniforms=nt.getUniforms(y),H!==null&&y.isNodeMaterial&&H.build(y,X,xt),y.onBeforeCompile(xt,D),ee=nt.acquireProgram(xt,At),It.set(At,ee),z.uniforms=xt.uniforms;let Pt=z.uniforms;return(!y.isShaderMaterial&&!y.isRawShaderMaterial||y.clipping===!0)&&(Pt.clippingPlanes=Q.uniform),Nc(y,xt),z.needsLights=Bd(y),z.lightsStateVersion=Rt,z.needsLights&&(Pt.ambientLightColor.value=G.state.ambient,Pt.lightProbe.value=G.state.probe,Pt.sunLights.value=G.state.sun,Pt.sunLightShadows.value=G.state.sunShadow,Pt.directionalLights.value=G.state.directional,Pt.directionalLightShadows.value=G.state.directionalShadow,Pt.spotLights.value=G.state.spot,Pt.spotLightShadows.value=G.state.spotShadow,Pt.rectAreaLights.value=G.state.rectArea,Pt.ltc_1.value=G.state.rectAreaLTC1,Pt.ltc_2.value=G.state.rectAreaLTC2,Pt.pointLights.value=G.state.point,Pt.pointLightShadows.value=G.state.pointShadow,Pt.hemisphereLights.value=G.state.hemi,Pt.sunShadowMatrix.value=G.state.sunShadowMatrix,Pt.sunShadowCascade.value=G.state.sunShadowCascade,Pt.directionalShadowMatrix.value=G.state.directionalShadowMatrix,Pt.spotLightMatrix.value=G.state.spotLightMatrix,Pt.spotLightMap.value=G.state.spotLightMap,Pt.pointShadowMatrix.value=G.state.pointShadowMatrix),z.numLightProbeGrids=Rc(E.state.lightProbeGridArray),z.currentProgram=ee,z.uniformsList=null,ee}function Ud(y,L,X,z,G){let yt=kt.get(y),Rt=yt.currentProgram.id+","+z+","+G,xt=yt.programVariants.get(Rt);return xt===void 0?(xt=Ps(y,L,X),yt.programVariants.set(Rt,xt)):(yt.currentProgram=xt,yt.uniformsList=null,yt.outputColorSpace=z,yt.toneMapping=G),xt}function Pc(y){if(y.uniformsList===null){let L=y.currentProgram.getUniforms();y.uniformsList=Ts.seqWithValue(L.seq,y.uniforms)}return y.uniformsList}function Nc(y,L){let X=kt.get(y);X.outputColorSpace=L.outputColorSpace,X.batching=L.batching,X.batchingColor=L.batchingColor,X.instancing=L.instancing,X.instancingColor=L.instancingColor,X.instancingMorph=L.instancingMorph,X.skinning=L.skinning,X.morphTargets=L.morphTargets,X.morphNormals=L.morphNormals,X.morphColors=L.morphColors,X.morphTargetsCount=L.morphTargetsCount,X.numClippingPlanes=L.numClippingPlanes,X.numIntersection=L.numClipIntersection,X.vertexAlphas=L.vertexAlphas,X.vertexTangents=L.vertexTangents,X.toneMapping=L.toneMapping}function Fd(y,L,X,z,G){L.isScene!==!0&&(L=Ze),Wt.resetTextureUnits();let yt=L.fog,Rt=z.isMeshStandardMaterial||z.isMeshLambertMaterial||z.isMeshPhongMaterial?L.environment:null,xt=st===null?D.outputColorSpace:st.isXRRenderTarget===!0?st.texture.colorSpace:ie.workingColorSpace,At=z.isMeshStandardMaterial||z.isMeshLambertMaterial&&!z.envMap||z.isMeshPhongMaterial&&!z.envMap,It=w.get(z.envMap||Rt,At),qt=z.vertexColors===!0&&!!X.attributes.color&&X.attributes.color.itemSize===4,ee=!!X.attributes.tangent&&(!!z.normalMap||z.anisotropy>0),Pt=!!X.morphAttributes.position,ne=!!X.morphAttributes.normal,Ce=!!X.morphAttributes.color,ge=zn;z.toneMapped&&(st===null||st.isXRRenderTarget===!0)&&(ge=D.toneMapping);let me=X.morphAttributes.position||X.morphAttributes.normal||X.morphAttributes.color,He=me!==void 0?me.length:0,Nt=kt.get(z),Ke=E.state.lights;if(Te===!0&&(ke===!0||y!==it)){let we=y===it&&z.id===Y;Q.setState(z,y,we)}let le=!1,Ai=!1;z.version===Nt.__version?Nt.needsLights&&Nt.lightsStateVersion!==Ke.state.version||G.isBatchedMesh&&Nt.batching===!1||!G.isBatchedMesh&&Nt.batching===!0||G.isBatchedMesh&&Nt.batchingColor===!0&&G._colorsTexture===null||G.isBatchedMesh&&Nt.batchingColor===!1&&G._colorsTexture!==null||G.isInstancedMesh&&Nt.instancing===!1||!G.isInstancedMesh&&Nt.instancing===!0||G.isSkinnedMesh&&Nt.skinning===!1||!G.isSkinnedMesh&&Nt.skinning===!0||G.isInstancedMesh&&Nt.instancingColor===!0&&G.instanceColor===null||G.isInstancedMesh&&Nt.instancingColor===!1&&G.instanceColor!==null||G.isInstancedMesh&&Nt.instancingMorph===!0&&G.morphTexture===null||G.isInstancedMesh&&Nt.instancingMorph===!1&&G.morphTexture!==null||Nt.envMap!==It||z.fog===!0&&Nt.fog!==yt||Nt.numClippingPlanes!==void 0&&(Nt.numClippingPlanes!==Q.numPlanes||Nt.numIntersection!==Q.numIntersection)||Nt.vertexAlphas!==qt||Nt.vertexTangents!==ee||Nt.morphTargets!==Pt||Nt.morphNormals!==ne||Nt.morphColors!==Ce||Nt.morphTargetsCount!==He||Nt.numLightProbeGrids!==Rc(E.state.lightProbeGridArray)?le=!0:(Nt.outputColorSpace!==xt||Nt.toneMapping!==ge)&&(Ai=!0):(le=!0,Nt.__version=z.version);let We=Nt.currentProgram;(le===!0||Ai===!0)&&(We=Ai===!0?Ud(z,L,G,xt,ge):Ps(z,L,G),H&&z.isNodeMaterial&&H.onUpdateProgram(z,We,Nt));let Tr=!1,hi=!1,Ci=!1,ae=We.getUniforms(),ze=Nt.uniforms;if(bt.useProgram(We.program)&&(Tr=!0,hi=!0,Ci=!0),z.id!==Y&&(Y=z.id,hi=!0),Tr||it!==y){bt.buffers.depth.getReversed()&&y.reversedDepth!==!0&&(y._reversedDepth=!0,y.updateProjectionMatrix()),ae.setValue(F,"projectionMatrix",y.projectionMatrix),ae.setValue(F,"viewMatrix",y.matrixWorldInverse);let Ue=ae.map.cameraPosition;Ue!==void 0&&Ue.setValue(F,ue.setFromMatrixPosition(y.matrixWorld)),ye.logarithmicDepthBuffer&&ae.setValue(F,"logDepthBufFC",2/(Math.log(y.far+1)/Math.LN2)),(z.isMeshPhongMaterial||z.isMeshToonMaterial||z.isMeshLambertMaterial||z.isMeshBasicMaterial||z.isMeshStandardMaterial||z.isShaderMaterial)&&ae.setValue(F,"isOrthographic",y.isOrthographicCamera===!0),it!==y&&(it=y,hi=!0,Ci=!0)}if(Nt.needsLights&&(Ke.state.sunShadowMap.length>0&&ae.setValue(F,"sunShadowMap",Ke.state.sunShadowMap,Wt),Ke.state.directionalShadowMap.length>0&&ae.setValue(F,"directionalShadowMap",Ke.state.directionalShadowMap,Wt),Ke.state.spotShadowMap.length>0&&ae.setValue(F,"spotShadowMap",Ke.state.spotShadowMap,Wt),Ke.state.pointShadowMap.length>0&&ae.setValue(F,"pointShadowMap",Ke.state.pointShadowMap,Wt)),G.isSkinnedMesh){ae.setOptional(F,G,"bindMatrix"),ae.setOptional(F,G,"bindMatrixInverse");let we=G.skeleton;we&&(we.boneTexture===null&&we.computeBoneTexture(),ae.setValue(F,"boneTexture",we.boneTexture,Wt))}G.isBatchedMesh&&(ae.setOptional(F,G,"batchingTexture"),ae.setValue(F,"batchingTexture",G._matricesTexture,Wt),ae.setOptional(F,G,"batchingIdTexture"),ae.setValue(F,"batchingIdTexture",G._indirectTexture,Wt),ae.setOptional(F,G,"batchingColorTexture"),G._colorsTexture!==null&&ae.setValue(F,"batchingColorTexture",G._colorsTexture,Wt));let Tn=X.morphAttributes;if((Tn.position!==void 0||Tn.normal!==void 0||Tn.color!==void 0)&&tt.update(G,X,We),(hi||Nt.receiveShadow!==G.receiveShadow)&&(Nt.receiveShadow=G.receiveShadow,ae.setValue(F,"receiveShadow",G.receiveShadow)),(z.isMeshStandardMaterial||z.isMeshLambertMaterial||z.isMeshPhongMaterial)&&z.envMap===null&&L.environment!==null&&(ze.envMapIntensity.value=L.environmentIntensity),ze.dfgLUT!==void 0&&(ze.dfgLUT.value=gx()),hi){if(ae.setValue(F,"toneMappingExposure",D.toneMappingExposure),Nt.needsLights&&Od(ze,Ci),yt&&z.fog===!0&&ft.refreshFogUniforms(ze,yt),ft.refreshMaterialUniforms(ze,z,ut,Lt,E.state.transmissionRenderTarget[y.id]),Nt.needsLights&&Nt.numLightProbeGrids>0){let we=S,Ue=0;for(let Xn of E.state.lightProbeGridArray)Xn.texture!==null&&(we.textures[Ue]=Xn.texture,we.min[Ue]=Xn.boundingBox.min,we.max[Ue]=Xn.boundingBox.max,we.resolution[Ue]=Xn.resolution,Ue++);for(let Xn in we)we[Xn].length=Ue;ze.probesSH.value=we.textures,ze.probesMin.value=we.min,ze.probesMax.value=we.max,ze.probesResolution.value=we.resolution}Ts.upload(F,Pc(Nt),ze,Wt)}if(z.isShaderMaterial&&z.uniformsNeedUpdate===!0&&(Ts.upload(F,Pc(Nt),ze,Wt),z.uniformsNeedUpdate=!1),z.isSpriteMaterial&&ae.setValue(F,"center",G.center),ae.setValue(F,"modelViewMatrix",G.modelViewMatrix),ae.setValue(F,"normalMatrix",G.normalMatrix),ae.setValue(F,"modelMatrix",G.matrixWorld),z.uniformsGroups!==void 0){let we=z.uniformsGroups;for(let Ue=0,Xn=we.length;Ue<Xn;Ue++){let Lc=we[Ue];Dt.update(Lc,We),Dt.bind(Lc,We)}}return We}function Od(y,L){y.ambientLightColor.needsUpdate=L,y.lightProbe.needsUpdate=L,y.sunLights.needsUpdate=L,y.sunLightShadows.needsUpdate=L,y.directionalLights.needsUpdate=L,y.directionalLightShadows.needsUpdate=L,y.pointLights.needsUpdate=L,y.pointLightShadows.needsUpdate=L,y.spotLights.needsUpdate=L,y.spotLightShadows.needsUpdate=L,y.rectAreaLights.needsUpdate=L,y.hemisphereLights.needsUpdate=L}function Bd(y){return y.isMeshLambertMaterial||y.isMeshToonMaterial||y.isMeshPhongMaterial||y.isMeshStandardMaterial||y.isShadowMaterial||y.isShaderMaterial&&y.lights===!0}this.getActiveCubeFace=function(){return J},this.getActiveMipmapLevel=function(){return W},this.getRenderTarget=function(){return st},this.setRenderTargetTextures=function(y,L,X){let z=kt.get(y);z.__autoAllocateDepthBuffer=y.resolveDepthBuffer===!1,z.__autoAllocateDepthBuffer===!1&&(z.__useRenderToTexture=!1),kt.get(y.texture).__webglTexture=L,kt.get(y.depthTexture).__webglTexture=z.__autoAllocateDepthBuffer?void 0:X,z.__hasExternalTextures=!0},this.setRenderTargetFramebuffer=function(y,L){let X=kt.get(y);X.__webglFramebuffer=L,X.__useDefaultFramebuffer=L===void 0},this.setRenderTarget=function(y,L=0,X=0){st=y,J=L,W=X;let z=null,G=!1,yt=!1;if(y){let xt=kt.get(y);if(xt.__useDefaultFramebuffer!==void 0){bt.bindFramebuffer(F.FRAMEBUFFER,xt.__webglFramebuffer),rt.copy(y.viewport),St.copy(y.scissor),Ft=y.scissorTest,bt.viewport(rt),bt.scissor(St),bt.setScissorTest(Ft),Y=-1;return}else if(xt.__webglFramebuffer===void 0)Wt.setupRenderTarget(y);else if(xt.__hasExternalTextures)Wt.rebindTextures(y,kt.get(y.texture).__webglTexture,kt.get(y.depthTexture).__webglTexture);else if(y.depthBuffer){let qt=y.depthTexture;if(xt.__boundDepthTexture!==qt){if(qt!==null&&kt.has(qt)&&(y.width!==qt.image.width||y.height!==qt.image.height))throw new Error("THREE.WebGLRenderer: Attached DepthTexture is initialized to the incorrect size.");Wt.setupDepthRenderbuffer(y)}}let At=y.texture;(At.isData3DTexture||At.isDataArrayTexture||At.isCompressedArrayTexture)&&(yt=!0);let It=kt.get(y).__webglFramebuffer;y.isWebGLCubeRenderTarget?(Array.isArray(It[L])?z=It[L][X]:z=It[L],G=!0):y.samples>0&&Wt.useMultisampledRTT(y)===!1?z=kt.get(y).__webglMultisampledFramebuffer:Array.isArray(It)?z=It[X]:z=It,rt.copy(y.viewport),St.copy(y.scissor),Ft=y.scissorTest}else rt.copy(Ct).multiplyScalar(ut).floor(),St.copy(Yt).multiplyScalar(ut).floor(),Ft=Qt;if(X!==0&&(z=Z),bt.bindFramebuffer(F.FRAMEBUFFER,z)&&bt.drawBuffers(y,z),bt.viewport(rt),bt.scissor(St),bt.setScissorTest(Ft),G){let xt=kt.get(y.texture);F.framebufferTexture2D(F.FRAMEBUFFER,F.COLOR_ATTACHMENT0,F.TEXTURE_CUBE_MAP_POSITIVE_X+L,xt.__webglTexture,X)}else if(yt){let xt=L;for(let At=0;At<y.textures.length;At++){let It=kt.get(y.textures[At]);F.framebufferTextureLayer(F.FRAMEBUFFER,F.COLOR_ATTACHMENT0+At,It.__webglTexture,X,xt)}}else if(y!==null&&X!==0){let xt=kt.get(y.texture);F.framebufferTexture2D(F.FRAMEBUFFER,F.COLOR_ATTACHMENT0,F.TEXTURE_2D,xt.__webglTexture,X)}Y=-1};function Ic(y){let L=kt.get(y);return(L.__readFormat!==y.format||L.__readType!==y.type)&&(L.__readFormat=y.format,L.__readType=y.type,L.__formatReadable=ye.textureFormatReadable(y.format),L.__typeReadable=ye.textureTypeReadable(y.type)),L}this.readRenderTargetPixels=function(y,L,X,z,G,yt,Rt,xt=0){if(!(y&&y.isWebGLRenderTarget)){Vt("WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");return}let At=kt.get(y).__webglFramebuffer;if(y.isWebGLCubeRenderTarget&&Rt!==void 0&&(At=At[Rt],Array.isArray(At)&&(At=At[0])),At){bt.bindFramebuffer(F.FRAMEBUFFER,At);try{let It=y.textures[xt],qt=It.format,ee=It.type;y.textures.length>1&&F.readBuffer(F.COLOR_ATTACHMENT0+xt);let Pt=Ic(It);if(Pt.__formatReadable===!1){Vt("WebGLRenderer.readRenderTargetPixels: renderTarget is not in RGBA or implementation defined format.");return}if(Pt.__typeReadable===!1){Vt("WebGLRenderer.readRenderTargetPixels: renderTarget is not in UnsignedByteType or implementation defined type.");return}L>=0&&L<=y.width-z&&X>=0&&X<=y.height-G&&F.readPixels(L,X,z,G,ht.convert(qt),ht.convert(ee),yt)}finally{let It=st!==null?kt.get(st).__webglFramebuffer:null;bt.bindFramebuffer(F.FRAMEBUFFER,It)}}},this.readRenderTargetPixelsAsync=async function(y,L,X,z,G,yt,Rt,xt=0){if(!(y&&y.isWebGLRenderTarget))throw new Error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");let At=kt.get(y).__webglFramebuffer;if(y.isWebGLCubeRenderTarget&&Rt!==void 0&&(At=At[Rt],Array.isArray(At)&&(At=At[0])),At)if(L>=0&&L<=y.width-z&&X>=0&&X<=y.height-G){bt.bindFramebuffer(F.FRAMEBUFFER,At);let It=y.textures[xt],qt=It.format,ee=It.type;y.textures.length>1&&F.readBuffer(F.COLOR_ATTACHMENT0+xt);let Pt=Ic(It);if(Pt.__formatReadable===!1)throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in RGBA or implementation defined format.");if(Pt.__typeReadable===!1)throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in UnsignedByteType or implementation defined type.");let ne=F.createBuffer();F.bindBuffer(F.PIXEL_PACK_BUFFER,ne),F.bufferData(F.PIXEL_PACK_BUFFER,yt.byteLength,F.STREAM_READ),F.readPixels(L,X,z,G,ht.convert(qt),ht.convert(ee),0),F.bindBuffer(F.PIXEL_PACK_BUFFER,null);let Ce=st!==null?kt.get(st).__webglFramebuffer:null;bt.bindFramebuffer(F.FRAMEBUFFER,Ce);let ge=F.fenceSync(F.SYNC_GPU_COMMANDS_COMPLETE,0);return F.flush(),await vu(F,ge,4),F.bindBuffer(F.PIXEL_PACK_BUFFER,ne),F.getBufferSubData(F.PIXEL_PACK_BUFFER,0,yt),F.bindBuffer(F.PIXEL_PACK_BUFFER,null),F.deleteBuffer(ne),F.deleteSync(ge),yt}else throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: requested read bounds are out of range.")},this.copyFramebufferToTexture=function(y,L=null,X=0){let z=Math.pow(2,-X),G=Math.floor(y.image.width*z),yt=Math.floor(y.image.height*z),Rt=L!==null?L.x:0,xt=L!==null?L.y:0;Wt.setTexture2D(y,0),F.copyTexSubImage2D(F.TEXTURE_2D,X,0,0,Rt,xt,G,yt),bt.unbindTexture()},this.copyTextureToTexture=function(y,L,X=null,z=null,G=0,yt=0){let Rt,xt,At,It,qt,ee,Pt,ne,Ce,ge=y.isCompressedTexture?y.mipmaps[yt]:y.image;if(X!==null)Rt=X.max.x-X.min.x,xt=X.max.y-X.min.y,At=X.isBox3?X.max.z-X.min.z:1,It=X.min.x,qt=X.min.y,ee=X.isBox3?X.min.z:0;else{let ae=Math.pow(2,-G);Rt=Math.floor(ge.width*ae),xt=Math.floor(ge.height*ae),y.isDataArrayTexture?At=ge.depth:y.isData3DTexture?At=Math.floor(ge.depth*ae):At=1,It=0,qt=0,ee=0}z!==null?(Pt=z.x,ne=z.y,Ce=z.z):(Pt=0,ne=0,Ce=0);let me=ht.convert(L.format),He=ht.convert(L.type),Nt;L.isData3DTexture?(Wt.setTexture3D(L,0),Nt=F.TEXTURE_3D):L.isDataArrayTexture||L.isCompressedArrayTexture?(Wt.setTexture2DArray(L,0),Nt=F.TEXTURE_2D_ARRAY):(Wt.setTexture2D(L,0),Nt=F.TEXTURE_2D),bt.activeTexture(F.TEXTURE0),bt.pixelStorei(F.UNPACK_FLIP_Y_WEBGL,L.flipY),bt.pixelStorei(F.UNPACK_PREMULTIPLY_ALPHA_WEBGL,L.premultiplyAlpha),bt.pixelStorei(F.UNPACK_ALIGNMENT,L.unpackAlignment);let Ke=bt.getParameter(F.UNPACK_ROW_LENGTH),le=bt.getParameter(F.UNPACK_IMAGE_HEIGHT),Ai=bt.getParameter(F.UNPACK_SKIP_PIXELS),We=bt.getParameter(F.UNPACK_SKIP_ROWS),Tr=bt.getParameter(F.UNPACK_SKIP_IMAGES);bt.pixelStorei(F.UNPACK_ROW_LENGTH,ge.width),bt.pixelStorei(F.UNPACK_IMAGE_HEIGHT,ge.height),bt.pixelStorei(F.UNPACK_SKIP_PIXELS,It),bt.pixelStorei(F.UNPACK_SKIP_ROWS,qt),bt.pixelStorei(F.UNPACK_SKIP_IMAGES,ee);let hi=y.isDataArrayTexture||y.isData3DTexture,Ci=L.isDataArrayTexture||L.isData3DTexture;if(y.isDepthTexture){let ae=kt.get(y),ze=kt.get(L),Tn=kt.get(ae.__renderTarget),we=kt.get(ze.__renderTarget);bt.bindFramebuffer(F.READ_FRAMEBUFFER,Tn.__webglFramebuffer),bt.bindFramebuffer(F.DRAW_FRAMEBUFFER,we.__webglFramebuffer);for(let Ue=0;Ue<At;Ue++)hi&&(F.framebufferTextureLayer(F.READ_FRAMEBUFFER,F.COLOR_ATTACHMENT0,kt.get(y).__webglTexture,G,ee+Ue),F.framebufferTextureLayer(F.DRAW_FRAMEBUFFER,F.COLOR_ATTACHMENT0,kt.get(L).__webglTexture,yt,Ce+Ue)),F.blitFramebuffer(It,qt,It+Rt,qt+xt,Pt,ne,Pt+Rt,ne+xt,F.DEPTH_BUFFER_BIT,F.NEAREST);bt.bindFramebuffer(F.READ_FRAMEBUFFER,null),bt.bindFramebuffer(F.DRAW_FRAMEBUFFER,null)}else if(G!==0||y.isRenderTargetTexture||kt.has(y)){let ae=kt.get(y),ze=kt.get(L);bt.bindFramebuffer(F.READ_FRAMEBUFFER,I),bt.bindFramebuffer(F.DRAW_FRAMEBUFFER,q);for(let Tn=0;Tn<At;Tn++)hi?F.framebufferTextureLayer(F.READ_FRAMEBUFFER,F.COLOR_ATTACHMENT0,ae.__webglTexture,G,ee+Tn):F.framebufferTexture2D(F.READ_FRAMEBUFFER,F.COLOR_ATTACHMENT0,F.TEXTURE_2D,ae.__webglTexture,G),Ci?F.framebufferTextureLayer(F.DRAW_FRAMEBUFFER,F.COLOR_ATTACHMENT0,ze.__webglTexture,yt,Ce+Tn):F.framebufferTexture2D(F.DRAW_FRAMEBUFFER,F.COLOR_ATTACHMENT0,F.TEXTURE_2D,ze.__webglTexture,yt),G!==0?F.blitFramebuffer(It,qt,It+Rt,qt+xt,Pt,ne,Pt+Rt,ne+xt,F.COLOR_BUFFER_BIT,F.NEAREST):Ci?F.copyTexSubImage3D(Nt,yt,Pt,ne,Ce+Tn,It,qt,Rt,xt):F.copyTexSubImage2D(Nt,yt,Pt,ne,It,qt,Rt,xt);bt.bindFramebuffer(F.READ_FRAMEBUFFER,null),bt.bindFramebuffer(F.DRAW_FRAMEBUFFER,null)}else Ci?y.isDataTexture||y.isData3DTexture?F.texSubImage3D(Nt,yt,Pt,ne,Ce,Rt,xt,At,me,He,ge.data):L.isCompressedArrayTexture?F.compressedTexSubImage3D(Nt,yt,Pt,ne,Ce,Rt,xt,At,me,ge.data):F.texSubImage3D(Nt,yt,Pt,ne,Ce,Rt,xt,At,me,He,ge):y.isDataTexture?F.texSubImage2D(F.TEXTURE_2D,yt,Pt,ne,Rt,xt,me,He,ge.data):y.isCompressedTexture?F.compressedTexSubImage2D(F.TEXTURE_2D,yt,Pt,ne,ge.width,ge.height,me,ge.data):F.texSubImage2D(F.TEXTURE_2D,yt,Pt,ne,Rt,xt,me,He,ge);bt.pixelStorei(F.UNPACK_ROW_LENGTH,Ke),bt.pixelStorei(F.UNPACK_IMAGE_HEIGHT,le),bt.pixelStorei(F.UNPACK_SKIP_PIXELS,Ai),bt.pixelStorei(F.UNPACK_SKIP_ROWS,We),bt.pixelStorei(F.UNPACK_SKIP_IMAGES,Tr),yt===0&&L.generateMipmaps===!0&&L.mipmapsAutoUpdate===!0&&F.generateMipmap(Nt),bt.unbindTexture()},this.initRenderTarget=function(y){kt.get(y).__webglFramebuffer===void 0&&Wt.setupRenderTarget(y)},this.initTexture=function(y){y.isCubeTexture?Wt.setTextureCube(y,0):y.isData3DTexture?Wt.setTexture3D(y,0):y.isDataArrayTexture||y.isCompressedArrayTexture?Wt.setTexture2DArray(y,0):Wt.setTexture2D(y,0),bt.unbindTexture()},this.resetState=function(){J=0,W=0,st=null,bt.reset(),pt.reset()},typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}get coordinateSystem(){return Mn}get outputColorSpace(){return this._outputColorSpace}set outputColorSpace(t){this._outputColorSpace=t;let e=this.getContext();e.drawingBufferColorSpace=ie._getDrawingBufferColorSpace(t),e.unpackColorSpace=ie._getUnpackColorSpace()}};var id={type:"change"},fc={type:"start"},rd={type:"end"},Lo=new Di,sd=new je,xx=Math.cos(70*$l.DEG2RAD),Le=new B,ln=2*Math.PI,he={NONE:-1,ROTATE:0,DOLLY:1,PAN:2,TOUCH_ROTATE:3,TOUCH_PAN:4,TOUCH_DOLLY_PAN:5,TOUCH_DOLLY_ROTATE:6},dc=1e-6,Do=class extends cr{constructor(t,e=null){super(t,e),this.state=he.NONE,this.target=new B,this.cursor=new B,this.minDistance=0,this.maxDistance=1/0,this.minZoom=0,this.maxZoom=1/0,this.minTargetRadius=0,this.maxTargetRadius=1/0,this.minPolarAngle=0,this.maxPolarAngle=Math.PI,this.minAzimuthAngle=-1/0,this.maxAzimuthAngle=1/0,this.enableDamping=!1,this.dampingFactor=.05,this.enableZoom=!0,this.zoomSpeed=1,this.enableRotate=!0,this.rotateSpeed=1,this.keyRotateSpeed=1,this.enablePan=!0,this.panSpeed=1,this.screenSpacePanning=!0,this.keyPanSpeed=7,this.zoomToCursor=!1,this.autoRotate=!1,this.autoRotateSpeed=2,this.keys={LEFT:"ArrowLeft",UP:"ArrowUp",RIGHT:"ArrowRight",BOTTOM:"ArrowDown"},this.mouseButtons={LEFT:Mi.ROTATE,MIDDLE:Mi.DOLLY,RIGHT:Mi.PAN},this.touches={ONE:Si.ROTATE,TWO:Si.DOLLY_PAN},this.target0=this.target.clone(),this.position0=this.object.position.clone(),this.zoom0=this.object.zoom,this._cursorStyle="auto",this._domElementKeyEvents=null,this._lastPosition=new B,this._lastQuaternion=new fn,this._lastTargetPosition=new B,this._quat=new fn().setFromUnitVectors(t.up,new B(0,1,0)),this._quatInverse=this._quat.clone().invert(),this._spherical=new _s,this._sphericalDelta=new _s,this._scale=1,this._panOffset=new B,this._rotateStart=new Gt,this._rotateEnd=new Gt,this._rotateDelta=new Gt,this._panStart=new Gt,this._panEnd=new Gt,this._panDelta=new Gt,this._dollyStart=new Gt,this._dollyEnd=new Gt,this._dollyDelta=new Gt,this._dollyDirection=new B,this._mouse=new Gt,this._performCursorZoom=!1,this._pointers=[],this._pointerPositions={},this._controlActive=!1,this._onPointerMove=yx.bind(this),this._onPointerDown=_x.bind(this),this._onPointerUp=bx.bind(this),this._onContextMenu=Cx.bind(this),this._onMouseWheel=wx.bind(this),this._onKeyDown=Tx.bind(this),this._onTouchStart=Ex.bind(this),this._onTouchMove=Ax.bind(this),this._onMouseDown=Mx.bind(this),this._onMouseMove=Sx.bind(this),this._interceptControlDown=Rx.bind(this),this._interceptControlUp=Px.bind(this),this.domElement!==null&&this.connect(this.domElement),this.update()}set cursorStyle(t){this._cursorStyle=t,t==="grab"?this.domElement.style.cursor="grab":this.domElement.style.cursor="auto"}get cursorStyle(){return this._cursorStyle}connect(t){super.connect(t),this.domElement.addEventListener("pointerdown",this._onPointerDown),this.domElement.addEventListener("pointercancel",this._onPointerUp),this.domElement.addEventListener("contextmenu",this._onContextMenu),this.domElement.addEventListener("wheel",this._onMouseWheel,{passive:!1}),this.domElement.ownerDocument.addEventListener("keydown",this._interceptControlDown,{passive:!0,capture:!0}),this.domElement.style.touchAction="none"}disconnect(){this.state=he.NONE,this.domElement.removeEventListener("pointerdown",this._onPointerDown),this.domElement.ownerDocument.removeEventListener("pointermove",this._onPointerMove),this.domElement.ownerDocument.removeEventListener("pointerup",this._onPointerUp),this.domElement.removeEventListener("pointercancel",this._onPointerUp),this.domElement.removeEventListener("wheel",this._onMouseWheel),this.domElement.removeEventListener("contextmenu",this._onContextMenu),this.stopListenToKeyEvents(),this.domElement.ownerDocument.removeEventListener("keydown",this._interceptControlDown,{capture:!0}),this.domElement.ownerDocument.removeEventListener("keyup",this._interceptControlUp,{capture:!0}),this._controlActive=!1,this._pointers.length=0,this._pointerPositions={},this.domElement.style.touchAction="",this.domElement.style.cursor="auto"}dispose(){this.disconnect()}getPolarAngle(){return this._spherical.phi}getAzimuthalAngle(){return this._spherical.theta}getDistance(){return this.object.position.distanceTo(this.target)}listenToKeyEvents(t){t.addEventListener("keydown",this._onKeyDown),this._domElementKeyEvents=t}stopListenToKeyEvents(){this._domElementKeyEvents!==null&&(this._domElementKeyEvents.removeEventListener("keydown",this._onKeyDown),this._domElementKeyEvents=null)}saveState(){this.target0.copy(this.target),this.position0.copy(this.object.position),this.zoom0=this.object.zoom}reset(){this.target.copy(this.target0),this.object.position.copy(this.position0),this.object.zoom=this.zoom0,this.object.updateProjectionMatrix(),this.dispatchEvent(id),this.update(),this.state=he.NONE}pan(t,e){this._pan(t,e),this.update()}dollyIn(t){this._dollyIn(t),this.update()}dollyOut(t){this._dollyOut(t),this.update()}rotateLeft(t){this._rotateLeft(t),this.update()}rotateUp(t){this._rotateUp(t),this.update()}update(t=null){let e=this.object.position;Le.copy(e).sub(this.target),Le.applyQuaternion(this._quat),this._spherical.setFromVector3(Le),this.autoRotate&&this.state===he.NONE&&this._rotateLeft(this._getAutoRotationAngle(t)),this.enableDamping?(this._spherical.theta+=this._sphericalDelta.theta*this.dampingFactor,this._spherical.phi+=this._sphericalDelta.phi*this.dampingFactor):(this._spherical.theta+=this._sphericalDelta.theta,this._spherical.phi+=this._sphericalDelta.phi);let n=this.minAzimuthAngle,s=this.maxAzimuthAngle;isFinite(n)&&isFinite(s)&&(n<-Math.PI?n+=ln:n>Math.PI&&(n-=ln),s<-Math.PI?s+=ln:s>Math.PI&&(s-=ln),n<=s?this._spherical.theta=Math.max(n,Math.min(s,this._spherical.theta)):this._spherical.theta=this._spherical.theta>(n+s)/2?Math.max(n,this._spherical.theta):Math.min(s,this._spherical.theta)),this._spherical.phi=Math.max(this.minPolarAngle,Math.min(this.maxPolarAngle,this._spherical.phi)),this._spherical.makeSafe(),this.enableDamping===!0?this.target.addScaledVector(this._panOffset,this.dampingFactor):this.target.add(this._panOffset),this.target.sub(this.cursor),this.target.clampLength(this.minTargetRadius,this.maxTargetRadius),this.target.add(this.cursor);let r=!1;if(this.zoomToCursor&&this._performCursorZoom||this.object.isOrthographicCamera)this._spherical.radius=this._clampDistance(this._spherical.radius);else{let a=this._spherical.radius;this._spherical.radius=this._clampDistance(this._spherical.radius*this._scale),r=a!=this._spherical.radius}if(Le.setFromSpherical(this._spherical),Le.applyQuaternion(this._quatInverse),e.copy(this.target).add(Le),this.object.lookAt(this.target),this.enableDamping===!0?(this._sphericalDelta.theta*=1-this.dampingFactor,this._sphericalDelta.phi*=1-this.dampingFactor,this._panOffset.multiplyScalar(1-this.dampingFactor)):(this._sphericalDelta.set(0,0,0),this._panOffset.set(0,0,0)),this.zoomToCursor&&this._performCursorZoom){let a=null;if(this.object.isPerspectiveCamera){let o=Le.length();a=this._clampDistance(o*this._scale);let l=o-a;this.object.position.addScaledVector(this._dollyDirection,l),this.object.updateMatrixWorld(),r=!!l}else if(this.object.isOrthographicCamera){let o=new B(this._mouse.x,this._mouse.y,0);o.unproject(this.object);let l=this.object.zoom;this.object.zoom=Math.max(this.minZoom,Math.min(this.maxZoom,this.object.zoom/this._scale)),this.object.updateProjectionMatrix(),r=l!==this.object.zoom;let c=new B(this._mouse.x,this._mouse.y,0);c.unproject(this.object),this.object.position.sub(c).add(o),this.object.updateMatrixWorld(),a=Le.length()}else console.warn("WARNING: OrbitControls.js encountered an unknown camera type - zoom to cursor disabled."),this.zoomToCursor=!1;a!==null&&(this.screenSpacePanning?this.target.set(0,0,-1).transformDirection(this.object.matrix).multiplyScalar(a).add(this.object.position):(Lo.origin.copy(this.object.position),Lo.direction.set(0,0,-1).transformDirection(this.object.matrix),Math.abs(this.object.up.dot(Lo.direction))<xx?this.object.lookAt(this.target):(sd.setFromNormalAndCoplanarPoint(this.object.up,this.target),Lo.intersectPlane(sd,this.target))))}else if(this.object.isOrthographicCamera){let a=this.object.zoom;this.object.zoom=Math.max(this.minZoom,Math.min(this.maxZoom,this.object.zoom/this._scale)),a!==this.object.zoom&&(this.object.updateProjectionMatrix(),r=!0)}return this._scale=1,this._performCursorZoom=!1,r||this._lastPosition.distanceToSquared(this.object.position)>dc||8*(1-this._lastQuaternion.dot(this.object.quaternion))>dc||this._lastTargetPosition.distanceToSquared(this.target)>dc?(this.dispatchEvent(id),this._lastPosition.copy(this.object.position),this._lastQuaternion.copy(this.object.quaternion),this._lastTargetPosition.copy(this.target),!0):!1}_getAutoRotationAngle(t){return t!==null?ln/60*this.autoRotateSpeed*t:ln/60/60*this.autoRotateSpeed}_getZoomScale(t){let e=Math.abs(t*.01);return Math.pow(.95,this.zoomSpeed*e)}_rotateLeft(t){this._sphericalDelta.theta-=t}_rotateUp(t){this._sphericalDelta.phi-=t}_panLeft(t,e){Le.setFromMatrixColumn(e,0),Le.multiplyScalar(-t),this._panOffset.add(Le)}_panUp(t,e){this.screenSpacePanning===!0?Le.setFromMatrixColumn(e,1):(Le.setFromMatrixColumn(e,0),Le.crossVectors(this.object.up,Le)),Le.multiplyScalar(t),this._panOffset.add(Le)}_pan(t,e){let n=this.domElement;if(this.object.isPerspectiveCamera){let s=this.object.position;Le.copy(s).sub(this.target);let r=Le.length();r*=Math.tan(this.object.fov/2*Math.PI/180),this._panLeft(2*t*r/n.clientHeight,this.object.matrix),this._panUp(2*e*r/n.clientHeight,this.object.matrix)}else this.object.isOrthographicCamera?(this._panLeft(t*(this.object.right-this.object.left)/this.object.zoom/n.clientWidth,this.object.matrix),this._panUp(e*(this.object.top-this.object.bottom)/this.object.zoom/n.clientHeight,this.object.matrix)):(console.warn("WARNING: OrbitControls.js encountered an unknown camera type - pan disabled."),this.enablePan=!1)}_dollyOut(t){this.object.isPerspectiveCamera||this.object.isOrthographicCamera?this._scale/=t:(console.warn("WARNING: OrbitControls.js encountered an unknown camera type - dolly/zoom disabled."),this.enableZoom=!1)}_dollyIn(t){this.object.isPerspectiveCamera||this.object.isOrthographicCamera?this._scale*=t:(console.warn("WARNING: OrbitControls.js encountered an unknown camera type - dolly/zoom disabled."),this.enableZoom=!1)}_updateZoomParameters(t,e){if(!this.zoomToCursor)return;this._performCursorZoom=!0;let n=this.domElement.getBoundingClientRect(),s=t-n.left,r=e-n.top,a=n.width,o=n.height;this._mouse.x=s/a*2-1,this._mouse.y=-(r/o)*2+1,this._dollyDirection.set(this._mouse.x,this._mouse.y,1).unproject(this.object).sub(this.object.position).normalize()}_clampDistance(t){return Math.max(this.minDistance,Math.min(this.maxDistance,t))}_handleMouseDownRotate(t){this._rotateStart.set(t.clientX,t.clientY)}_handleMouseDownDolly(t){this._updateZoomParameters(t.clientX,t.clientY),this._dollyStart.set(t.clientX,t.clientY)}_handleMouseDownPan(t){this._panStart.set(t.clientX,t.clientY)}_handleMouseMoveRotate(t){this._rotateEnd.set(t.clientX,t.clientY),this._rotateDelta.subVectors(this._rotateEnd,this._rotateStart).multiplyScalar(this.rotateSpeed);let e=this.domElement;this._rotateLeft(ln*this._rotateDelta.x/e.clientHeight),this._rotateUp(ln*this._rotateDelta.y/e.clientHeight),this._rotateStart.copy(this._rotateEnd),this.update()}_handleMouseMoveDolly(t){this._dollyEnd.set(t.clientX,t.clientY),this._dollyDelta.subVectors(this._dollyEnd,this._dollyStart),this._dollyDelta.y>0?this._dollyOut(this._getZoomScale(this._dollyDelta.y)):this._dollyDelta.y<0&&this._dollyIn(this._getZoomScale(this._dollyDelta.y)),this._dollyStart.copy(this._dollyEnd),this.zoomToCursor&&(this._performCursorZoom=!0,this._dollyDirection.set(this._mouse.x,this._mouse.y,1).unproject(this.object).sub(this.object.position).normalize()),this.update()}_handleMouseMovePan(t){this._panEnd.set(t.clientX,t.clientY),this._panDelta.subVectors(this._panEnd,this._panStart).multiplyScalar(this.panSpeed),this._pan(this._panDelta.x,this._panDelta.y),this._panStart.copy(this._panEnd),this.update()}_handleMouseWheel(t){this._updateZoomParameters(t.clientX,t.clientY),t.deltaY<0?this._dollyIn(this._getZoomScale(t.deltaY)):t.deltaY>0&&this._dollyOut(this._getZoomScale(t.deltaY)),this.update()}_handleKeyDown(t){let e=!1;switch(t.code){case this.keys.UP:t.ctrlKey||t.metaKey||t.shiftKey?this.enableRotate&&this._rotateUp(ln*this.keyRotateSpeed/this.domElement.clientHeight):this.enablePan&&this._pan(0,this.keyPanSpeed),e=!0;break;case this.keys.BOTTOM:t.ctrlKey||t.metaKey||t.shiftKey?this.enableRotate&&this._rotateUp(-ln*this.keyRotateSpeed/this.domElement.clientHeight):this.enablePan&&this._pan(0,-this.keyPanSpeed),e=!0;break;case this.keys.LEFT:t.ctrlKey||t.metaKey||t.shiftKey?this.enableRotate&&this._rotateLeft(ln*this.keyRotateSpeed/this.domElement.clientHeight):this.enablePan&&this._pan(this.keyPanSpeed,0),e=!0;break;case this.keys.RIGHT:t.ctrlKey||t.metaKey||t.shiftKey?this.enableRotate&&this._rotateLeft(-ln*this.keyRotateSpeed/this.domElement.clientHeight):this.enablePan&&this._pan(-this.keyPanSpeed,0),e=!0;break}e&&(t.preventDefault(),this.update())}_handleTouchStartRotate(t){if(this._pointers.length===1)this._rotateStart.set(t.pageX,t.pageY);else{let e=this._getSecondPointerPosition(t),n=.5*(t.pageX+e.x),s=.5*(t.pageY+e.y);this._rotateStart.set(n,s)}}_handleTouchStartPan(t){if(this._pointers.length===1)this._panStart.set(t.pageX,t.pageY);else{let e=this._getSecondPointerPosition(t),n=.5*(t.pageX+e.x),s=.5*(t.pageY+e.y);this._panStart.set(n,s)}}_handleTouchStartDolly(t){let e=this._getSecondPointerPosition(t),n=t.pageX-e.x,s=t.pageY-e.y,r=Math.sqrt(n*n+s*s);this._dollyStart.set(0,r)}_handleTouchStartDollyPan(t){this.enableZoom&&this._handleTouchStartDolly(t),this.enablePan&&this._handleTouchStartPan(t)}_handleTouchStartDollyRotate(t){this.enableZoom&&this._handleTouchStartDolly(t),this.enableRotate&&this._handleTouchStartRotate(t)}_handleTouchMoveRotate(t){if(this._pointers.length==1)this._rotateEnd.set(t.pageX,t.pageY);else{let n=this._getSecondPointerPosition(t),s=.5*(t.pageX+n.x),r=.5*(t.pageY+n.y);this._rotateEnd.set(s,r)}this._rotateDelta.subVectors(this._rotateEnd,this._rotateStart).multiplyScalar(this.rotateSpeed);let e=this.domElement;this._rotateLeft(ln*this._rotateDelta.x/e.clientHeight),this._rotateUp(ln*this._rotateDelta.y/e.clientHeight),this._rotateStart.copy(this._rotateEnd)}_handleTouchMovePan(t){if(this._pointers.length===1)this._panEnd.set(t.pageX,t.pageY);else{let e=this._getSecondPointerPosition(t),n=.5*(t.pageX+e.x),s=.5*(t.pageY+e.y);this._panEnd.set(n,s)}this._panDelta.subVectors(this._panEnd,this._panStart).multiplyScalar(this.panSpeed),this._pan(this._panDelta.x,this._panDelta.y),this._panStart.copy(this._panEnd)}_handleTouchMoveDolly(t){let e=this._getSecondPointerPosition(t),n=t.pageX-e.x,s=t.pageY-e.y,r=Math.sqrt(n*n+s*s);this._dollyEnd.set(0,r),this._dollyDelta.set(0,Math.pow(this._dollyEnd.y/this._dollyStart.y,this.zoomSpeed)),this._dollyOut(this._dollyDelta.y),this._dollyStart.copy(this._dollyEnd);let a=(t.pageX+e.x)*.5,o=(t.pageY+e.y)*.5;this._updateZoomParameters(a,o)}_handleTouchMoveDollyPan(t){this.enableZoom&&this._handleTouchMoveDolly(t),this.enablePan&&this._handleTouchMovePan(t)}_handleTouchMoveDollyRotate(t){this.enableZoom&&this._handleTouchMoveDolly(t),this.enableRotate&&this._handleTouchMoveRotate(t)}_addPointer(t){this._pointers.push(t.pointerId)}_removePointer(t){delete this._pointerPositions[t.pointerId];for(let e=0;e<this._pointers.length;e++)if(this._pointers[e]==t.pointerId){this._pointers.splice(e,1);return}}_isTrackingPointer(t){for(let e=0;e<this._pointers.length;e++)if(this._pointers[e]==t.pointerId)return!0;return!1}_trackPointer(t){let e=this._pointerPositions[t.pointerId];e===void 0&&(e=new Gt,this._pointerPositions[t.pointerId]=e),e.set(t.pageX,t.pageY)}_getSecondPointerPosition(t){let e=t.pointerId===this._pointers[0]?this._pointers[1]:this._pointers[0];return this._pointerPositions[e]}_customWheelEvent(t){let e=t.deltaMode,n={clientX:t.clientX,clientY:t.clientY,deltaY:t.deltaY};switch(e){case 1:n.deltaY*=16;break;case 2:n.deltaY*=100;break}return t.ctrlKey&&!this._controlActive&&(n.deltaY*=10),n}};function _x(i){this.enabled!==!1&&(this._pointers.length===0&&(this.domElement.setPointerCapture(i.pointerId),this.domElement.ownerDocument.addEventListener("pointermove",this._onPointerMove),this.domElement.ownerDocument.addEventListener("pointerup",this._onPointerUp)),!this._isTrackingPointer(i)&&(this._addPointer(i),i.pointerType==="touch"?this._onTouchStart(i):this._onMouseDown(i),this._cursorStyle==="grab"&&(this.domElement.style.cursor="grabbing")))}function yx(i){this.enabled!==!1&&(i.pointerType==="touch"?this._onTouchMove(i):this._onMouseMove(i))}function bx(i){switch(this._removePointer(i),this._pointers.length){case 0:this.domElement.releasePointerCapture(i.pointerId),this.domElement.ownerDocument.removeEventListener("pointermove",this._onPointerMove),this.domElement.ownerDocument.removeEventListener("pointerup",this._onPointerUp),this.dispatchEvent(rd),this.state=he.NONE,this._cursorStyle==="grab"&&(this.domElement.style.cursor="grab");break;case 1:let t=this._pointers[0],e=this._pointerPositions[t];this._onTouchStart({pointerId:t,pageX:e.x,pageY:e.y});break}}function Mx(i){let t;switch(i.button){case 0:t=this.mouseButtons.LEFT;break;case 1:t=this.mouseButtons.MIDDLE;break;case 2:t=this.mouseButtons.RIGHT;break;default:t=-1}switch(t){case Mi.DOLLY:if(this.enableZoom===!1)return;this._handleMouseDownDolly(i),this.state=he.DOLLY;break;case Mi.ROTATE:if(i.ctrlKey||i.metaKey||i.shiftKey){if(this.enablePan===!1)return;this._handleMouseDownPan(i),this.state=he.PAN}else{if(this.enableRotate===!1)return;this._handleMouseDownRotate(i),this.state=he.ROTATE}break;case Mi.PAN:if(i.ctrlKey||i.metaKey||i.shiftKey){if(this.enableRotate===!1)return;this._handleMouseDownRotate(i),this.state=he.ROTATE}else{if(this.enablePan===!1)return;this._handleMouseDownPan(i),this.state=he.PAN}break;default:this.state=he.NONE}this.state!==he.NONE&&this.dispatchEvent(fc)}function Sx(i){switch(this.state){case he.ROTATE:if(this.enableRotate===!1)return;this._handleMouseMoveRotate(i);break;case he.DOLLY:if(this.enableZoom===!1)return;this._handleMouseMoveDolly(i);break;case he.PAN:if(this.enablePan===!1)return;this._handleMouseMovePan(i);break}}function wx(i){this.enabled===!1||this.enableZoom===!1||this.state!==he.NONE||(i.preventDefault(),this.dispatchEvent(fc),this._handleMouseWheel(this._customWheelEvent(i)),this.dispatchEvent(rd))}function Tx(i){this.enabled!==!1&&this._handleKeyDown(i)}function Ex(i){switch(this._trackPointer(i),this._pointers.length){case 1:switch(this.touches.ONE){case Si.ROTATE:if(this.enableRotate===!1){this.state=he.NONE;break}this._handleTouchStartRotate(i),this.state=he.TOUCH_ROTATE;break;case Si.PAN:if(this.enablePan===!1){this.state=he.NONE;break}this._handleTouchStartPan(i),this.state=he.TOUCH_PAN;break;default:this.state=he.NONE}break;case 2:switch(this.touches.TWO){case Si.DOLLY_PAN:if(this.enableZoom===!1&&this.enablePan===!1)return;this._handleTouchStartDollyPan(i),this.state=he.TOUCH_DOLLY_PAN;break;case Si.DOLLY_ROTATE:if(this.enableZoom===!1&&this.enableRotate===!1)return;this._handleTouchStartDollyRotate(i),this.state=he.TOUCH_DOLLY_ROTATE;break;default:this.state=he.NONE}break;default:this.state=he.NONE}this.state!==he.NONE&&this.dispatchEvent(fc)}function Ax(i){switch(this._trackPointer(i),this.state){case he.TOUCH_ROTATE:if(this.enableRotate===!1)return;this._handleTouchMoveRotate(i),this.update();break;case he.TOUCH_PAN:if(this.enablePan===!1)return;this._handleTouchMovePan(i),this.update();break;case he.TOUCH_DOLLY_PAN:if(this.enableZoom===!1&&this.enablePan===!1)return;this._handleTouchMoveDollyPan(i),this.update();break;case he.TOUCH_DOLLY_ROTATE:if(this.enableZoom===!1&&this.enableRotate===!1)return;this._handleTouchMoveDollyRotate(i),this.update();break;default:this.state=he.NONE}}function Cx(i){this.enabled!==!1&&i.preventDefault()}function Rx(i){i.key==="Control"&&(this._controlActive=!0,this.domElement.ownerDocument.addEventListener("keyup",this._interceptControlUp,{passive:!0,capture:!0}))}function Px(i){i.key==="Control"&&(this._controlActive=!1,this.domElement.ownerDocument.removeEventListener("keyup",this._interceptControlUp,{passive:!0,capture:!0}))}function Nx(i){return Number.isFinite(Number(i))}function Ix(i){let t=i&&i.positions;if(!t||t.length<3)return null;let e=[1/0,1/0,1/0,-1/0,-1/0,-1/0];for(let n=0;n+2<t.length;n+=3)for(let s=0;s<3;s+=1){let r=Number(t[n+s]);Number.isFinite(r)&&(e[s]=Math.min(e[s],r),e[s+3]=Math.max(e[s+3],r))}return e.every(Number.isFinite)?e:null}function Lx(i,t){return!Array.isArray(t)||t.length<6||!i?!1:i.every((e,n)=>Math.abs(e-Number(t[n]))<=.75)}function Dx(i,t){let e=(Array.isArray(i)?i:[]).filter(s=>Array.isArray(s)&&s.length>=3&&s.every(Nx)).map(s=>[Number(s[0]),Number(s[1]),Number(s[2])]).sort((s,r)=>s[0]-r[0]);if(!e.length)return[0,0];if(t<=e[0][0])return[e[0][1],e[0][2]];let n=e[e.length-1];if(t>=n[0])return[n[1],n[2]];for(let s=1;s<e.length;s+=1){let r=e[s],a=e[s-1];if(t>r[0])continue;let o=Math.max(1e-9,r[0]-a[0]),l=(t-a[0])/o;return[a[1]+(r[1]-a[1])*l,a[2]+(r[2]-a[2])*l]}return[n[1],n[2]]}function pc(i,t){let e=Array.isArray(t&&t.parts)?t.parts:[],n=new Map(e.filter(o=>Array.isArray(o)&&o[0]).map(o=>[String(o[0]),o])),s=new Map;for(let o of e){if(!Array.isArray(o)||!o[1])continue;let l=String(o[1]);s.has(l)||s.set(l,[]),s.get(l).push(o)}let r=new Set,a=0;for(let o of i||[]){let l=Ix(o),c=n.get(String(o.id))||null;if(!c&&o.name&&s.get(String(o.name))?.length===1&&(c=s.get(String(o.name))[0]),!c&&l){let u=e.filter(d=>Array.isArray(d)&&!r.has(d)&&Lx(l,d[3]));u.length===1&&(c=u[0])}if(!c||r.has(c))continue;r.add(c);let h=Array.isArray(c[2])?c[2].map(Number).filter(Number.isFinite):[];h.length<1||h[0]!==0&&h[0]!==1||(o.motionAttachment=[h[0],h.length>1?h[1]:null],a+=1)}return{matched:a,total:e.length,complete:e.length>0&&a===e.length}}function mc(i,t){let e=Array.isArray(i&&i.parts)?i.parts:[],n=t&&typeof t=="object"?t:null,s=pc(e,n),r=Number(n&&n.travel),a=Number.isFinite(r)&&r>0,o=!!(n&&(n.review||Number(n.trapped)>0||n.profiled||n.sequenceReview)),l="";return n?n.sequenceReview?l=n.sequenceReview:a?s.complete||(l=`逐件模型未完整匹配开模归属（${s.matched}/${s.total}），已停用运动复核。`):l="开模行程数据无效，请重新生成加工级模具。":l="该装配没有加工级开模行程，请重新生成加工级模具。",{available:!l,travel:a?r:0,warning:o,review:!!(n&&n.review),trapped:Number(n&&n.trapped)||0,profiled:!!(n&&n.profiled),reason:l,attachments:s}}function ad(i,t,e){if(!Array.isArray(i)||i.length===0)return{x:0,y:0,z:0};let n=Number(i[0])===1,s=Number.isInteger(i[1])?i[1]:-1,r=s>=0?Dx(e&&e[s]?.samples,t):[0,0];return{x:r[0],y:r[1],z:n?-t:0}}var ot=Fe("react/jsx-runtime"),As="当前环境不支持三维预览";function Ux(i,t=""){let n=(Array.isArray(i&&i.artifacts)?i.artifacts:[]).find(o=>o&&(o.id==="3d-step"||/\.(step|stp)$/i.test(String(o.path||"")))),s=n&&typeof n.path=="string"?n.path.trim():"";if(!s||s.startsWith("/")||!t||!t.includes("/"))return s;let r=t.slice(0,t.lastIndexOf("/")),a=s.split("/");for(let o=a.length-2;o>=0;o-=1)if(r.endsWith("/"+a[o]))return r+"/"+a.slice(o+1).join("/");return s}var gc=new B(1,-1.18,.86).normalize(),cd=34,Mr=cd*Math.PI/360,vc={dark:!1,grid:"#d2dae6"};function xc(i){if(typeof window>"u"||typeof document>"u")return{...vc};let t=document.documentElement,e=t.classList.contains("dark")||t.getAttribute("data-theme")==="dark";try{let n=window.getComputedStyle(i||t);return{dark:e,grid:((r,a)=>n.getPropertyValue(r).trim()||a)("--line",vc.grid)}}catch{return{...vc,dark:e}}}function Fx(i){if(!i||!i.positions||!i.indices||i.positions.length<9||i.indices.length<3)return null;let t=new mn;return t.setAttribute("position",new dn(i.positions,3)),t.setIndex(new dn(i.indices,1)),t.computeVertexNormals(),t.computeBoundingBox(),t}var _c=class{constructor(t,e,n={}){if(!t)throw new Error("三维视图容器不存在");if(typeof window>"u"||typeof document>"u")throw new Error(As);this.container=t,this.sceneData=e||{},this.options=n,this.palette=xc(t),this.parts=[],this.visibleMap=new Map,this.explode=0,this.wireframe=!1,this.transparent=!1,this.isolated="",this.sectionMode="none",this.sectionPlane=new je(new B(0,0,-1),0),this.cavityMode=!1,this.sectionBeforeCavity="none",this.openingMm=0,this.openingMotion=mc(this.sceneData,this.sceneData.manufacturing&&this.sceneData.manufacturing.opening),this.animationConfig=e&&e.animation||{durationMs:5200,holdMs:600,explodeMax:1},this.formingConfig=e&&e.formingAnimation||null,this.productEntries=[],this.productBase=new Map,this.formingOpen=0,this.invalidate=this.invalidate.bind(this),this.dirty=!0,this.frame=0,this.disposed=!1,this.tick=this.tick.bind(this);try{this.renderer=new Po({antialias:!0,alpha:!0,powerPreference:"default"})}catch{throw new Error(As)}if(!this.renderer||!this.renderer.getContext())throw new Error(As);this.renderer.setClearColor(0,0),this.renderer.setPixelRatio(Math.min(2,Math.max(1,window.devicePixelRatio||1))),this.renderer.outputColorSpace=$e,this.renderer.domElement.className="fmold-canvas",this.renderer.domElement.setAttribute("aria-hidden","true"),t.appendChild(this.renderer.domElement),this.buildScene();for(let s of this.parts)s.part.category==="product"&&(this.productEntries.push(s),this.productBase.set(s,{color:s.material.color.clone(),emissive:s.material.emissive.clone(),emissiveIntensity:s.material.emissiveIntensity,opacity:s.material.opacity}));this.bindResize(),this.bindTheme(),this.resize(),this.fitCamera(),this.invalidate()}buildScene(){this.scene=new Zs,this.camera=new Qe(cd,1,.5,1e5),this.camera.up.set(0,0,1),this.hemisphere=new rr(16777215,this.palette.dark?2765372:14673647,this.palette.dark?1.35:1.7),this.scene.add(this.hemisphere),this.key=new Fi(16777215,2),this.fill=new Fi(14674423,.65),this.rim=new Fi(16777215,.45),this.scene.add(this.key),this.scene.add(this.key.target),this.scene.add(this.fill),this.scene.add(this.rim),this.root=new Bn,this.scene.add(this.root);let t=Array.isArray(this.sceneData.parts)?Wo(this.sceneData.parts):[];for(let e of t){let n=Fx(e);if(!n)continue;let s=new nr({color:new Xt(Rr(e.role,e.category,e.color)),metalness:.12,roughness:.64,side:wn,transparent:e.opacity<1,opacity:e.opacity,depthWrite:e.opacity>=1}),r=new Sn(n,s),a=new Bn;a.add(r);let o=new tr(n,32),l=new Ui({color:988970,transparent:!0,opacity:.3}),c=new gs(o,l);a.add(c),this.root.add(a),this.parts.push({part:e,group:a,mesh:r,edge:c,material:s,geometry:n,edgeGeometry:o,edgeMaterial:l,baseOpacity:e.opacity}),this.visibleMap.set(e.id,e.visible!==!1)}this.applyVisibility()}bindResize(){this.resize=()=>{if(this.disposed)return;let t=Math.max(1,this.container.clientWidth),e=Math.max(1,this.container.clientHeight);this.renderer.setSize(t,e,!1),this.camera.aspect=t/e,this.camera.fov=Math.atan(Math.tan(Mr)/Math.min(1,this.camera.aspect))*360/Math.PI,this.camera.updateProjectionMatrix(),this.invalidate()},typeof ResizeObserver=="function"?(this.observer=new ResizeObserver(this.resize),this.observer.observe(this.container)):(this.onWindowResize=this.resize,window.addEventListener("resize",this.onWindowResize))}bindTheme(){if(typeof MutationObserver>"u")return;let t=document.documentElement;this.themeObserver=new MutationObserver(()=>this.setTheme(xc(this.container))),this.themeObserver.observe(t,{attributes:!0,attributeFilter:["class","data-theme","style"]})}createControls(){this.controls=new Do(this.camera,this.renderer.domElement),this.controls.enableDamping=!0,this.controls.dampingFactor=.09,this.controls.screenSpacePanning=!0,this.controls.zoomSpeed=.9,this.controls.addEventListener("change",()=>this.invalidate()),this.controls.addEventListener("start",()=>{this.tween=null})}fitCamera(){let t=qi(this.parts.filter(r=>r.part.visible!==!1&&!r.part.shotOnly).map(r=>r.part))||{min:{x:0,y:0,z:0},max:{x:100,y:100,z:100},center:{x:0,y:0,z:0},size:{x:100,y:100,z:100},radius:86};this.bounds=t;let e=new B(t.center.x,t.center.y,t.center.z),n=Math.max(1,t.radius);this.camera.near=Math.max(.1,n/400),this.camera.far=Math.max(5e3,n*120),this.camera.updateProjectionMatrix(),this.controls||this.createControls(),this.controls.target.copy(e),this.controls.minDistance=Math.max(.5,n*.08),this.controls.maxDistance=Math.max(n*2,n*18);let s=n*1.06/Math.sin(Mr);this.camera.position.copy(e).add(gc.clone().multiplyScalar(s)),this.camera.lookAt(e),this.controls.update(),this.initialView={position:this.camera.position.clone(),target:e.clone(),minDistance:this.controls.minDistance,maxDistance:this.controls.maxDistance},this.buildGround(t),this.lightScene(t),this.invalidate()}buildGround(t){this.grid&&(this.scene.remove(this.grid),this.grid.geometry.dispose(),this.grid.material.dispose());let e=Math.max(20,t.size.x,t.size.y)*2.2,n=20;this.grid=new lr(e,n,new Xt(this.palette.grid),new Xt(this.palette.grid)),this.grid.rotation.x=Math.PI/2,this.grid.position.set(t.center.x,t.center.y,t.min.z-Math.max(.5,t.size.z*.03)),this.grid.material.transparent=!0,this.grid.material.opacity=this.palette.dark?.32:.5,this.grid.material.depthWrite=!1,this.scene.add(this.grid)}lightScene(t){let e=new B(t.center.x,t.center.y,t.center.z),n=Math.max(1,t.radius);this.key.position.set(e.x+n*1.4,e.y-n*1.8,e.z+n*2.2),this.key.target.position.copy(e),this.fill.position.set(e.x-n*2,e.y+n*1.2,e.z+n*.6),this.rim.position.set(e.x-n*1.2,e.y-n*1.6,e.z+n*.4),this.hemisphere.position.copy(e)}invalidate(){this.disposed||(this.dirty=!0,this.frame||(this.frame=window.requestAnimationFrame(this.tick)))}tick(){if(this.frame=0,this.disposed)return;let t=!1;if(this.controls)try{t=this.controls.update()}catch{t=!1}(this.dirty||t)&&(this.dirty=!1,this.renderer.render(this.scene,this.camera)),t&&this.invalidate()}setTheme(t){this.palette=t||xc(this.container),this.grid&&(this.grid.material.color.set(this.palette.grid),this.grid.material.opacity=this.palette.dark?.32:.5),this.hemisphere&&(this.hemisphere.groundColor=new Xt(this.palette.dark?2765372:14673647)),this.invalidate()}setVisibleMap(t){t&&typeof t.forEach=="function"&&t.forEach((e,n)=>this.visibleMap.set(n,e!==!1)),this.applyVisibility(),this.invalidate()}setVisible(t,e){this.visibleMap.set(t,e!==!1),this.applyVisibility(),this.invalidate()}setIsolate(t){this.isolated=typeof t=="string"?t:"",this.applyVisibility(),this.invalidate()}applyVisibility(){for(let t of this.parts){let e=this.visibleMap.get(t.part.id)!==!1,n=this.isolated===""||this.isolated===t.part.id;t.group.visible=e&&n}}setExplode(t){let e=Math.max(0,Math.min(1,Number(t)||0));e!==this.explode&&(this.explode=e,this.applyTransforms(),this.invalidate())}applyTransforms(){let t=this.openingMotion||{travel:0},e=this.sceneData.manufacturing?.opening?.sliders||[];for(let n of this.parts){let s=ad(n.part.motionAttachment,this.openingMm,e);n.group.position.set((Number(n.part.explode?.xMm)||0)*this.explode+s.x,(Number(n.part.explode?.yMm)||0)*this.explode+s.y,(Number(n.part.explode?.zMm)||0)*this.explode+s.z)}}setOpening(t){if(!this.openingMotion?.available)return!1;let e=Math.max(0,Math.min(this.openingMotion.travel,Number(t)||0));return Math.abs(e-this.openingMm)<1e-6||(this.openingMm=e,this.applyTransforms(),this.invalidate()),!0}setWireframe(t){let e=!!t;if(e!==this.wireframe){this.wireframe=e;for(let n of this.parts)n.material.wireframe=e;this.invalidate()}}setTransparent(t){let e=!!t;if(e!==this.transparent){this.transparent=e;for(let n of this.parts)n.material.transparent=e||n.baseOpacity<1,n.material.opacity=e?Math.min(n.baseOpacity,.32):n.baseOpacity,n.material.depthWrite=!e&&n.baseOpacity>=1,n.material.needsUpdate=!0;this.invalidate()}}applyClipPlane(t){this.renderer.localClippingEnabled=!!t;for(let e of this.parts)e.material.clippingPlanes=t?[t]:[],e.edgeMaterial.clippingPlanes=e.material.clippingPlanes,e.material.clipShadows=!!t,e.material.needsUpdate=!0,e.edgeMaterial.needsUpdate=!0;this.invalidate()}setSection(t){let e=["none","x","y","z"].includes(String(t))?String(t):"none";if(this.sectionMode=e,this.cavityMode&&e!=="none"&&(this.cavityMode=!1,this.restoreCavityAppearance()),e==="none"){this.applyClipPlane(null);return}let s=(this.bounds||{center:{x:0,y:0,z:0},size:{x:100,y:100,z:100}}).center;e==="x"?this.sectionPlane.set(new B(-1,0,0),s.x):e==="y"?this.sectionPlane.set(new B(0,-1,0),s.y):this.sectionPlane.set(new B(0,0,-1),s.z),this.applyClipPlane(this.sectionPlane),this.initialView&&this.resetView()}restoreCavityAppearance(){for(let t of this.parts){let e=t.part.role==="product"||t.part.category==="product";t.material.opacity=t.baseOpacity,t.material.transparent=t.baseOpacity<1,t.material.depthWrite=!0,t.material.color.set(Rr(t.part.role,t.part.category,t.part.color)),e&&(t.material.emissive.set(0),t.material.emissiveIntensity=0)}this.invalidate()}setCavityView(t){let e=!!t;if(e===this.cavityMode)return;if(this.cavityMode=e,!e){this.restoreCavityAppearance(),this.applyClipPlane(this.sectionMode==="none"?null:this.sectionPlane),this.initialView&&this.resetView();return}this.sectionBeforeCavity=this.sectionMode;let n=this.parts.filter(c=>c.part.role==="product"||c.part.category==="product"),s=qi(n.map(c=>c.part))||this.bounds,r=s?s.max.z:0,a=Math.max(.4,(s?s.size.z:10)*.04);this.sectionPlane.set(new B(0,0,-1),r+a),this.applyClipPlane(this.sectionPlane);for(let c of this.parts){let h=c.part.role==="product"||c.part.category==="product",u=c.part.role==="cavity-insert"||c.part.role==="core-insert"||c.part.category==="insert";h?(c.material.opacity=1,c.material.transparent=!1,c.material.depthWrite=!0,c.material.depthTest=!0,c.material.color.set("#f59e0b"),c.material.emissive.set("#b45309"),c.material.emissiveIntensity=.45,c.mesh.renderOrder=3):u?(c.material.opacity=.16,c.material.transparent=!0,c.material.depthWrite=!1,c.mesh.renderOrder=1):(c.material.opacity=.09,c.material.transparent=!0,c.material.depthWrite=!1,c.mesh.renderOrder=0),c.material.needsUpdate=!0}this.controls||this.createControls();let o=new B(s.center.x,s.center.y,s.center.z),l=Math.max(10,s.radius);this.controls.target.copy(o),this.camera.position.copy(o).add(new B(.75,-.95,.95).normalize().multiplyScalar(l*1.06/Math.sin(Mr))),this.camera.lookAt(o),this.controls.update(),this.invalidate()}setAnimation(t){t?this.setOpening(this.openingMotion?.travel||0):this.setOpening(0)}setForming(t){let e=Math.max(0,Math.min(1,Number(t)||0));this.setOpening(e*(this.openingMotion?.travel||0))}stopAllModes(){this.cavityMode=!1,this.sectionMode="none",this.restoreCavityAppearance();for(let t of this.parts)t.mesh.renderOrder=0;this.applyClipPlane(null),this.setExplode(0),this.setForming(0)}focusParts(t){let e=new Set(Array.isArray(t)?t:[]),n=this.parts.filter(o=>e.has(o.part.id)),s=qi(n.map(o=>o.part));if(!s)return!1;let r=new B(s.center.x,s.center.y,s.center.z),a=Math.max(1,s.radius);return this.controls||this.createControls(),this.controls.target.copy(r),this.controls.minDistance=Math.max(.5,a*.05),this.controls.maxDistance=Math.max(a*2,a*18),this.camera.position.copy(r).add(gc.clone().multiplyScalar(a*1.06/Math.sin(Mr))),this.camera.lookAt(r),this.controls.update(),this.invalidate(),!0}focusCategory(t){let e=qi(this.parts.filter(a=>a.part.category===t).map(a=>a.part));if(!e)return!1;let n=new B(e.center.x,e.center.y,e.center.z),s=Math.max(1,e.radius);this.controls||this.createControls(),this.controls.target.copy(n);let r=s*2.6/Math.sin(Mr);this.camera.position.copy(n).add(gc.clone().multiplyScalar(r)),this.camera.lookAt(n),this.controls.update();for(let a of this.parts){let o=a.part.category===t;a.material.emissive.set(o?a.material.color:0),a.material.emissiveIntensity=o?.3:0}return this.invalidate(),!0}clearCategoryFocus(){for(let t of this.parts)t.material.emissiveIntensity=0;this.invalidate()}resetView(){if(!this.initialView){this.fitCamera();return}this.camera.position.copy(this.initialView.position),this.controls.target.copy(this.initialView.target),this.controls.minDistance=this.initialView.minDistance,this.controls.maxDistance=this.initialView.maxDistance,this.controls.update(),this.invalidate()}dispose(){if(this.disposed)return;this.disposed=!0,this.frame&&(window.cancelAnimationFrame(this.frame),this.frame=0),this.observer&&this.observer.disconnect(),this.onWindowResize&&window.removeEventListener("resize",this.onWindowResize),this.themeObserver&&this.themeObserver.disconnect(),this.controls&&this.controls.dispose();for(let e of this.parts)e.geometry.dispose(),e.material.dispose(),e.edgeGeometry?.dispose(),e.edgeMaterial?.dispose();this.grid&&(this.grid.geometry.dispose(),this.grid.material.dispose());try{this.renderer.dispose()}catch{}let t=this.renderer&&this.renderer.domElement;t&&t.parentNode&&t.parentNode.removeChild(t),this.parts=[]}};function Uo(i){let t=new Map;for(let e of i)t.set(e.id,e.visible!==!1);return t}function Un({active:i,disabled:t,title:e,onClick:n,children:s}){return(0,ot.jsx)("button",{type:"button",className:"fmold-chip is-sm"+(i?" is-on":""),onClick:n,disabled:t,title:e,"aria-pressed":i===void 0?void 0:i,children:s})}function Ox({off:i}){return(0,ot.jsxs)("svg",{width:"13",height:"13",viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:"1.8",strokeLinecap:"round",strokeLinejoin:"round","aria-hidden":"true",children:[(0,ot.jsx)("path",{d:"M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6-10-6-10-6Z"}),(0,ot.jsx)("circle",{cx:"12",cy:"12",r:"2.6"}),i?(0,ot.jsx)("path",{d:"M4 4l16 16"}):null]})}function Bx(){return(0,ot.jsxs)("svg",{width:"13",height:"13",viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:"1.8",strokeLinecap:"round",strokeLinejoin:"round","aria-hidden":"true",children:[(0,ot.jsx)("circle",{cx:"12",cy:"12",r:"7"}),(0,ot.jsx)("path",{d:"M12 2v4M12 18v4M2 12h4M18 12h4"})]})}function od({scene:i,docPath:t=""}){let e=(0,Jt.useRef)(null),n=(0,Jt.useRef)(null),s=(0,Jt.useMemo)(()=>Hx(i),[i]),r=(0,Jt.useMemo)(()=>Wo(Array.isArray(s&&s.parts)?s.parts:[]),[s]),a=(0,Jt.useMemo)(()=>r.filter(dt=>dt.positions&&dt.indices),[r]),[o,l]=(0,Jt.useState)(""),[c,h]=(0,Jt.useState)(!1),[u,d]=(0,Jt.useState)(()=>Uo(r)),[m,g]=(0,Jt.useState)(""),[x,f]=(0,Jt.useState)(0),[p,b]=(0,Jt.useState)(!1),[T,S]=(0,Jt.useState)(!1),[R,E]=(0,Jt.useState)(!1),[v,M]=(0,Jt.useState)(0),[O,D]=(0,Jt.useState)("none"),[U,H]=(0,Jt.useState)(!1),[Z,I]=(0,Jt.useState)(!1),q=s&&s.shotModel||null,J=(0,Jt.useMemo)(()=>Z&&q?r.filter(dt=>q.partIds.includes(dt.id)):r.filter(dt=>!dt.shotOnly),[r,Z,q]),W=(0,Jt.useMemo)(()=>r.some(dt=>(dt.role==="product"||dt.category==="product")&&dt.positions),[r]);(0,Jt.useEffect)(()=>{d(Uo(r)),g(""),f(0),b(!1),S(!1),E(!1),M(0),D("none"),H(!1),I(!1)},[s,r]),(0,Jt.useEffect)(()=>{if(!(!q||!n.current||!c))if(Z){let dt=new Set(q.partIds),ue=new Map(r.map(oe=>[oe.id,dt.has(oe.id)]));d(ue),g(""),D("none"),H(!1),M(0),f(0),n.current.setVisibleMap(ue),n.current.setExplode(0),n.current.focusParts(q.partIds)}else{let dt=Uo(r);d(dt),n.current.setVisibleMap(dt),n.current.resetView()}},[Z,c,q]),(0,Jt.useEffect)(()=>{let dt=e.current;if(!dt||a.length===0)return;let ue=null;l(""),h(!1);try{ue=new _c(dt,s),n.current=ue,h(!0)}catch(oe){n.current=null,l(oe instanceof Error?oe.message:String(oe))}return()=>{n.current=null,h(!1),ue&&ue.dispose()}},[s,a.length]),(0,Jt.useEffect)(()=>{n.current&&n.current.setVisibleMap(u)},[u]),(0,Jt.useEffect)(()=>{n.current&&n.current.setIsolate(m)},[m]),(0,Jt.useEffect)(()=>{n.current&&n.current.setExplode(x)},[x]),(0,Jt.useEffect)(()=>{n.current&&n.current.setWireframe(p)},[p]),(0,Jt.useEffect)(()=>{n.current&&n.current.setTransparent(T)},[T]),(0,Jt.useEffect)(()=>{n.current&&n.current.setOpening(v)},[v,c]),(0,Jt.useEffect)(()=>{n.current&&n.current.setSection(O)},[O]),(0,Jt.useEffect)(()=>{n.current&&n.current.setCavityView(U)},[U]),(0,Jt.useEffect)(()=>{n.current&&(R?n.current.focusCategory("product"):n.current.clearCategoryFocus())},[R,c]);let st=c&&!o,Y=(0,Jt.useCallback)(()=>{E(dt=>!dt&&n.current&&!n.current.focusCategory("product")?!1:!dt)},[]),it=(0,Jt.useCallback)(()=>{d(Uo(r)),g(""),f(0),b(!1),S(!1),E(!1),M(0),D("none"),H(!1),I(!1),n.current&&(n.current.stopAllModes(),n.current.clearCategoryFocus(),n.current.resetView())},[r]),rt=s&&s.design||{},St=rt.moldBase||{},Ft=rt.cavity||{},$=s&&s.stats||{},mt=Math.max(0,Number($.meshErrors)||0),Et=s&&s.manufacturing||{},Lt=Et.opening||null,ut=(0,Jt.useMemo)(()=>mc(s,Lt),[s,Lt]),zt=Et.detailCheck||s&&s.detailCheck||null,pe=Et.detailFeatureSummary||s&&s.detailFeatureSummary||null,Ct=zt&&zt.summary?zt.summary:null,Yt=Et.validation||null,Qt=Et.alignment||null,Kt=(Yt&&Yt.summary?(Number(Yt.summary.warn)||0)+(Number(Yt.summary.fail)||0):0)+(Qt&&Qt.summary?(Number(Qt.summary.warn)||0)+(Number(Qt.summary.fail)||0):0),Ae=Yt&&Yt.summary&&Number(Yt.summary.pass)||0,Te=Qt&&Qt.summary&&Number(Qt.summary.pass)||0,ke=St.wMm>0&&St.lMm>0&&St.heightMm>0?St.wMm+" × "+St.lMm+" × "+St.heightMm+" mm":"";return(0,ot.jsxs)("div",{className:"fmold-viewer",children:[(0,ot.jsxs)("div",{className:"fmold-viewer-stage",children:[(0,ot.jsxs)("div",{className:"fmold-viewer-toolbar",children:[(0,ot.jsxs)("label",{className:"fmold-field",children:[(0,ot.jsx)("span",{className:"fmold-field-label",children:"分解"}),(0,ot.jsx)("input",{type:"range",className:"fmold-slider",min:"0",max:"1",step:"0.01",value:x,onChange:dt=>f(Number(dt.target.value)),"aria-label":"分解视图",disabled:!st}),(0,ot.jsxs)("span",{className:"fmold-field-value",children:[Math.round(x*100),"%"]})]}),ut.available?(0,ot.jsxs)("label",{className:"fmold-field",title:"沿加工级校核的动模与侧芯行程拖动复核",children:[(0,ot.jsx)("span",{className:"fmold-field-label",children:"开模"}),(0,ot.jsx)("input",{type:"range",className:"fmold-slider",min:"0",max:ut.travel,step:"0.01",value:v,onChange:dt=>M(Number(dt.target.value)),"aria-label":"开模行程复核",disabled:!st||Z}),(0,ot.jsxs)("span",{className:"fmold-field-value",children:[v.toFixed(1)," mm"]})]}):null,(0,ot.jsx)(Un,{active:p,disabled:!st,title:"切换线框显示",onClick:()=>b(dt=>!dt),children:"线框"}),(0,ot.jsx)(Un,{active:T,disabled:!st,title:"半透明显示内部结构",onClick:()=>S(dt=>!dt),children:"透明"}),(0,ot.jsx)(Un,{active:O==="x",disabled:!st,title:"沿 X 方向剖切看内部",onClick:()=>D(O==="x"?"none":"x"),children:"X 剖"}),(0,ot.jsx)(Un,{active:O==="y",disabled:!st,title:"沿 Y 方向剖切看内部",onClick:()=>D(O==="y"?"none":"y"),children:"Y 剖"}),(0,ot.jsx)(Un,{active:O==="z",disabled:!st,title:"沿 Z 方向剖切看内部",onClick:()=>D(O==="z"?"none":"z"),children:"Z 剖"}),(0,ot.jsx)(Un,{active:O==="none",disabled:!st,title:"关闭剖切",onClick:()=>D("none"),children:"关"}),(0,ot.jsx)(Un,{active:U,disabled:!st,title:"Z 剖切到产品顶面，俯视产品在型腔/型芯之间的贴合",onClick:()=>{H(dt=>{let ue=!dt;return ue&&(M(0),D("none"),I(!1)),ue})},children:"型腔视图"}),q?(0,ot.jsx)(Un,{active:Z,disabled:!st,title:"展示尚未脱模的制件；只有设计数据明确时才显示直浇口凝料",onClick:()=>{I(dt=>{let ue=!dt;return ue&&(M(0),H(!1),D("none")),ue})},children:"成型件"}):null,W?(0,ot.jsx)(Un,{active:R,disabled:!st,title:"相机聚焦产品成型位置并高亮产品实体",onClick:Y,children:"定位产品"}):null,(0,ot.jsx)(Un,{disabled:!st,title:"相机回到初始视图",onClick:()=>n.current&&n.current.resetView(),children:"重置视图"}),(0,ot.jsx)(Un,{disabled:!st,title:"恢复默认显隐、分解与显示模式",onClick:it,children:"重置显示"}),(0,ot.jsx)("span",{className:"fmold-toolbar-spacer"}),(0,ot.jsxs)("span",{className:"fmold-muted",style:{fontSize:12,whiteSpace:"nowrap"},children:[J.filter(dt=>dt.positions&&dt.indices).length," / ",J.length," 个零件 · 单位 mm"]})]}),!ut.available&&ut.reason?(0,ot.jsxs)("div",{className:"fmold-opening-warning",role:"status",children:[(0,ot.jsx)("strong",{children:"开模行程不可用"}),ut.reason]}):null,(0,ot.jsxs)("div",{className:"fmold-viewer-host",ref:e,children:[(0,ot.jsxs)("div",{className:"fmold-canvas-overlay",children:[ke?(0,ot.jsxs)("span",{className:"fmold-canvas-chip is-accent",title:"模架外形尺寸",children:["模架 ",ke]}):null,St.seriesName||St.code?(0,ot.jsxs)("span",{className:"fmold-canvas-chip",children:[St.seriesName,St.code?" "+St.code:""]}):null,Ft.count>0?(0,ot.jsxs)("span",{className:"fmold-canvas-chip",children:[Ft.count," 腔 · ",Ft.layout||"1x1"]}):null,x>0?(0,ot.jsxs)("span",{className:"fmold-canvas-chip",children:["分解 ",Math.round(x*100),"%"]}):null,O!=="none"?(0,ot.jsxs)("span",{className:"fmold-canvas-chip",children:["剖切 ",O.toUpperCase()]}):null,U?(0,ot.jsx)("span",{className:"fmold-canvas-chip is-accent",children:"型腔视图 · Z 剖"}):null,Z?(0,ot.jsx)("span",{className:"fmold-canvas-chip is-accent",children:q?.label||"成型件 · 仅制品"}):null,ut.available&&ut.warning?(0,ot.jsx)("span",{className:"fmold-canvas-chip is-warn",title:"开模过程存在待复核项，拖动仅用于几何复核，不代表可安全开模",children:ut.trapped>0?`发现 ${ut.trapped} 处脱离受阻 · 仅供复核`:"开模机构须复核 · 仅供几何复核"}):null,Yt||Qt?(0,ot.jsxs)("span",{className:"fmold-canvas-chip "+(Kt>0?"is-warn":"is-accent"),title:"装配校验来自 assembly-check；对齐校验来自模板中心/导柱导套/产品镶件/回针弹簧的中心检查",children:[Kt>0?"装配警告 "+Kt+" 项":"装配校验通过",Ae+Te>0?" · "+(Ae+Te)+" 项":""]}):null,m?(0,ot.jsx)("span",{className:"fmold-canvas-chip",children:"隔离 1 个零件"}):null,R?(0,ot.jsx)("span",{className:"fmold-canvas-chip is-accent",children:"已聚焦产品成型位置"}):null,Ct?(0,ot.jsxs)("span",{className:"fmold-canvas-chip"+(Number(Ct.warn)+Number(Ct.fail)>0?" is-warn":" is-accent"),title:"细节校核：通过 "+(Ct.pass||0)+" / 警告 "+(Ct.warn||0)+" / 失败 "+(Ct.fail||0),children:["细节校核 · "+(Number(Ct.warn)+Number(Ct.fail)>0?Number(Ct.warn)+Number(Ct.fail)+" 项待复核":(Ct.pass||0)+" 项通过"),pe&&(pe.featureCount||pe.total)?" · 特征 "+(pe.featureCount||pe.total):""]}):null,mt>0?(0,ot.jsxs)("span",{className:"fmold-canvas-chip is-warn",children:[mt," 个零件缺网格"]}):null]}),o?null:(0,ot.jsx)("div",{className:"fmold-canvas-hint",children:"拖拽旋转 · 滚轮缩放 · 右键平移"}),o?(0,ot.jsxs)("div",{className:"fmold-canvas-fallback",role:"alert",children:[(0,ot.jsxs)("div",{className:"fmold-canvas-fallback-title",children:[(0,ot.jsxs)("svg",{width:"15",height:"15",viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:"1.8",strokeLinecap:"round",strokeLinejoin:"round","aria-hidden":"true",children:[(0,ot.jsx)("path",{d:"M12 3 2.6 20h18.8L12 3Z"}),(0,ot.jsx)("path",{d:"M12 9v5M12 17v.4"})]}),(0,ot.jsx)("span",{children:o===As?As:"三维视图初始化失败"})]}),(0,ot.jsx)("div",{className:"fmold-canvas-fallback-desc",children:o===As?"当前窗口或系统没有可用的三维图形环境；概览、二维图纸、物料清单、工艺、报价与风险页签不受影响。":o})]}):null,a.length===0?(0,ot.jsxs)("div",{className:"fmold-canvas-fallback",role:"status",children:[(0,ot.jsx)("div",{className:"fmold-canvas-fallback-title",children:"暂无可显示的三维网格"}),(0,ot.jsx)("div",{className:"fmold-canvas-fallback-desc",children:"方案中没有可用的三维网格数据；请确认生成方案时开启了三维装配，或查看二维图纸页签。"})]}):null]})]}),(0,ot.jsxs)("aside",{className:"fmold-parts",children:[(0,ot.jsxs)("div",{className:"fmold-parts-head",children:[(0,ot.jsx)("span",{className:"fmold-parts-title",children:"零件列表"}),(0,ot.jsx)("span",{className:"fmold-muted",style:{fontSize:12},children:J.length}),(0,ot.jsxs)("span",{className:"fmold-parts-actions",children:[(0,ot.jsx)("button",{type:"button",className:"fmold-chip is-sm",onClick:it,title:"全部显示并恢复默认状态",children:"全部显示"}),m?(0,ot.jsx)("button",{type:"button",className:"fmold-chip is-sm is-on",onClick:()=>g(""),title:"取消隔离",children:"取消隔离"}):null]})]}),(0,ot.jsx)("div",{className:"fmold-parts-list",children:J.length===0?(0,ot.jsxs)("div",{className:"fmold-empty",style:{minHeight:120},children:[(0,ot.jsx)("div",{className:"fmold-empty-title",children:"没有零件"}),(0,ot.jsx)("div",{className:"fmold-empty-desc",children:"方案中没有三维零件数据。"})]}):J.map(dt=>{let ue=u.get(dt.id)===!1,oe=m===dt.id,Ze=!!(dt.positions&&dt.indices),Je=dt.role==="product"||dt.category==="product";return(0,ot.jsxs)("div",{className:"fmold-part-row"+(ue?" is-hidden":"")+(oe?" is-isolated":"")+(Je&&R?" is-product":""),children:[(0,ot.jsx)("span",{className:"fmold-part-swatch",style:{background:dt.color},title:"颜色 "+dt.color}),(0,ot.jsxs)("span",{className:"fmold-part-main",children:[(0,ot.jsx)("span",{className:"fmold-part-name",title:dt.name,children:dt.name}),(0,ot.jsxs)("span",{className:"fmold-part-cat",children:[dt.role?Zc(dt.role,dt.category):th(dt.category),Je?" · 成型位置":"",Ze?"":" · 无网格",dt.explode.xMm||dt.explode.yMm||dt.explode.zMm?" · 可分解":""]})]}),(0,ot.jsxs)("span",{className:"fmold-part-actions",children:[(0,ot.jsx)("button",{type:"button",className:"fmold-icon-btn"+(ue?"":" is-on"),onClick:()=>toggleVisible(dt.id),"aria-label":ue?"显示零件 "+dt.name:"隐藏零件 "+dt.name,title:ue?"显示":"隐藏",children:(0,ot.jsx)(Ox,{off:ue})}),(0,ot.jsx)("button",{type:"button",className:"fmold-icon-btn"+(oe?" is-on":""),onClick:()=>g(oe?"":dt.id),"aria-label":oe?"取消隔离 "+dt.name:"隔离零件 "+dt.name,title:oe?"取消隔离":"隔离",disabled:!Ze,children:(0,ot.jsx)(Bx,{})})]})]},dt.id)})})]})]})}function kx(i,t){let e=String(i||"");return/条料|带料|坯料|料带/.test(e)?"strip":/产品|制件|工件/.test(e)?"product":/凸模|冲头|冲孔|落料|冲裁/.test(e)?t==="injection"?"insert":"punch":/凹模|型腔镶件|镶块/.test(e)?t==="injection"?"insert":"die":/型芯镶件|型芯/.test(e)?t==="injection"?"insert":"punch":/导柱|导套|导向/.test(e)?t==="injection"?"pin":"guide":/弹簧/.test(e)?t==="injection"?"pin":"spring":/顶针|顶杆|回针/.test(e)?t==="injection"?"pin":"other":/水嘴|水路|冷却|堵头|隔水片/.test(e)?t==="injection"?"cooling":"other":/滑块|斜顶/.test(e)?t==="injection"?"slider":"other":/浇口|流道|喷嘴|定位圈/.test(e)?t==="injection"?"sprue":"other":/螺钉|螺栓|销|吊环/.test(e)?t==="injection"?"screw":"fastener":/模板|模座|板|垫|座/.test(e)?"plate":"other"}var ld=["#3b82f6","#ef4444","#10b981","#f59e0b","#8b5cf6","#06b6d4","#ec4899","#84cc16"],yc={insert:"#22c55e",product:"#f59e0b",slider:"#f97316",cooling:"#06b6d4",pin:"#facc15",screw:"#64748b",spring:"#a855f7",sprue:"#b45309",punch:"#f97316",die:"#14b8a6",guide:"#06b6d4",fastener:"#64748b",strip:"#facc15",other:"#8b5cf6"};function zx(i,t,e){let n=String(i||"");if(t==="insert"){if(/型腔|凹模/.test(n))return"#ef4444";if(/型芯|凸模/.test(n))return"#22c55e"}if(t==="plate"){let s=0;for(let r=0;r<n.length;r+=1)s=s*31+n.charCodeAt(r)>>>0;return ld[(s+e)%ld.length]}return yc[t]||"#8b5cf6"}function Vx(i,t){return t==="injection"?i==="plate"?.2:i==="insert"?.55:i==="product"?.9:i==="sprue"||i==="other"?.78:1:i==="plate"?.24:i==="die"?.5:i==="strip"?.85:i==="other"?.78:1}function hd(i,t,e,n=24){let s=[],r=[],a=(l,c)=>{let h=s.length/3;for(let u=0;u<n;u+=1){let d=u/n*Math.PI*2;s.push(t+Math.cos(d)*c,e+Math.sin(d)*c,l)}return h},o=(Array.isArray(i)?i:[]).filter(l=>Array.isArray(l)&&l.length>=2&&Number.isFinite(Number(l[0]))&&Number(l[1])>0).sort((l,c)=>Number(l[0])-Number(c[0])).map(l=>a(Number(l[0]),Number(l[1])));for(let l=1;l<o.length;l+=1){let c=o[l-1],h=o[l];for(let u=0;u<n;u+=1){let d=(u+1)%n;r.push(c+u,h+u,h+d,c+u,h+d,c+d)}}if(o.length){let l=o[0],c=o[o.length-1],h=s.length/3,u=i.slice().sort((g,x)=>Number(g[0])-Number(x[0]))[0];s.push(t,e,Number(u[0]));let d=i.slice().sort((g,x)=>Number(g[0])-Number(x[0])).at(-1),m=s.length/3;s.push(t,e,Number(d[0]));for(let g=0;g<n;g+=1){let x=(g+1)%n;r.push(h,l+g,l+x,m,c+x,c+g)}}return{positions:s,indices:r}}function Gx(i){let t=i&&i.positions;if(!t||t.length<3)return null;let e=[1/0,1/0,1/0],n=[-1/0,-1/0,-1/0];for(let s=0;s+2<t.length;s+=3)for(let r=0;r<3;r+=1){let a=Number(t[s+r]);Number.isFinite(a)&&(e[r]=Math.min(e[r],a),n[r]=Math.max(n[r],a))}return e.every(Number.isFinite)&&n.every(Number.isFinite)?{min:e,max:n,center:e.map((s,r)=>(s+n[r])/2)}:null}function Hx(i){if(!i||i.shotModel||!Array.isArray(i.parts))return i;let t=i.parts.slice(),e=t.findIndex(r=>r&&(r.category==="product"||r.role==="product")&&r.positions);if(e<0)return i;let n=Array.isArray(i.manufacturing?.opening?.rings)?i.manufacturing.opening.rings:null,s=[t[e].id];if(n&&n.length>=2){let r=t.find(c=>c&&(c.category==="sprue"||/浇口套|sprue[-_ ]?bushing/i.test(String(c.name||"")))&&c.positions),a=Gx(r),o=a?a.center:[0,0,0],l=hd(n,o[0],o[1]);if(l.positions.length>=9&&l.indices.length>=3){let c="shot-sprue";t.push({id:c,name:"直浇口锥形凝料",category:"sprue",role:"sprue",color:yc.sprue,visible:!1,opacity:1,shotOnly:!0,explode:{xMm:0,yMm:0,zMm:0},positions:new Float32Array(l.positions),indices:new Uint32Array(l.indices)}),s.push(c)}}return{...i,parts:t,shotModel:{partIds:s,label:s.length>1?"成型件（直浇口凝料）":"成型件（仅制品）"}}}function Wx(i,t,e="injection"){let n=Array.isArray(t&&t.meshes)?t.meshes:[];if(n.length===0)return null;let s=n.map(g=>{let x=g.positions||[],f=[1/0,1/0,1/0],p=[-1/0,-1/0,-1/0];for(let b=0;b<x.length;b+=3)for(let T=0;T<3;T+=1){let S=x[b+T];S<f[T]&&(f[T]=S),S>p[T]&&(p[T]=S)}return{min:f,max:p,center:[(f[0]+p[0])/2,(f[1]+p[1])/2,(f[2]+p[2])/2]}}),r=[1/0,1/0,1/0],a=[-1/0,-1/0,-1/0];s.forEach(g=>{for(let x=0;x<3;x+=1)r[x]=Math.min(r[x],g.min[x]),a[x]=Math.max(a[x],g.max[x])});let o=[(r[0]+a[0])/2,(r[1]+a[1])/2,(r[2]+a[2])/2],l=[a[0]-r[0],a[1]-r[1],a[2]-r[2]],c=Math.max(l[0],l[1],l[2])||1,h=n.map((g,x)=>{let f=kx(g.name,e),p=s[x].center[0]-o[0],b=s[x].center[1]-o[1],T=s[x].center[2]-o[2],S=Math.sqrt(p*p+b*b+T*T)||1,R=c*.12,E="fixed",v=String(g.name||"");return e==="hardware"?f==="strip"||f==="product"?E="product":/导柱/.test(v)?E="fixed":s[x].center[2]>o[2]&&(E="upper"):f==="product"?E="product":/顶针|回针|顶杆|弹簧|支撑柱|顶针板/.test(v)?E="ejector":s[x].center[2]<=o[2]&&(E="moving"),{id:g.id||"step-part-"+(x+1),name:g.name||"三维零件 "+(x+1),category:f,color:zx(g.name,f,x),visible:!0,opacity:Vx(f,e),motionGroup:E,explode:{xMm:p/S*R,yMm:b/S*R,zMm:T/S*R},positions:g.positions instanceof Float32Array?g.positions:new Float32Array(g.positions||[]),indices:g.indices instanceof Uint32Array?g.indices:new Uint32Array(g.indices||[])}}),u=i&&i.manufacturing&&i.manufacturing.opening,d=u?pc(h,u):{matched:0,total:0,complete:!1},m=null;if(e==="injection"){let g=h.findIndex(f=>f.category==="product"),x=Array.isArray(i&&i.product&&i.product.bboxMm)?i.product.bboxMm.map(Number).filter(f=>f>0):[];if(x.length===3){let f=x.slice().sort((T,S)=>T-S),p=-1,b=1/0;if(s.forEach((T,S)=>{let E=[T.max[0]-T.min[0],T.max[1]-T.min[1],T.max[2]-T.min[2]].sort((v,M)=>v-M).reduce((v,M,O)=>v+Math.abs(M-f[O])/Math.max(1,f[O]),0);E<b&&(b=E,p=S)}),p>=0&&b<.6&&(g<0||p!==g)){g=p,h[p].category="product";let T=Array.isArray(i&&i.parts)?i.parts.find(S=>S&&S.category==="product"):null;T&&T.name&&(h[p].name=T.name)}}if(g>=0){let f=s[g],p=(R,E,v,M)=>{let O={id:R,name:E,category:"sprue",color:M,visible:!1,opacity:1,shotOnly:!0,explode:{xMm:0,yMm:0,zMm:0},positions:new Float32Array(v.positions),indices:new Uint32Array(v.indices)};return h.push(O),O.id},b=i&&i.manufacturing&&i.manufacturing.opening,T=Array.isArray(b&&b.rings)?b.rings:null,S=[h[g].id];if(T&&T.length>=2){let R=n.findIndex(M=>/浇口套|sprue[-_ ]?bushing/i.test(String(M.name||""))),E=R>=0?s[R].center:[0,0,0],v=hd(T,E[0],E[1]);v.positions.length>=9&&v.indices.length>=3&&S.push(p("shot-sprue","直浇口锥形凝料",v,yc.sprue))}m={partIds:S,label:S.length>1?"成型件（直浇口凝料）":"成型件（仅制品）"}}}return{...i,detail:i&&i.detail?i.detail:"machining",parts:h,stats:{...i&&i.stats?i.stats:{},renderableParts:h.length,meshErrors:0},manufacturing:{...i&&i.manufacturing?i.manufacturing:{},partsCount:h.length,solidCount:h.length,...u?{openingBinding:d}:{}},...m?{shotModel:m}:{},formingAnimation:e==="hardware"?{mode:e,strokeMm:Math.max(20,Math.min(240,l[2]*.45))}:{mode:e,strokeMm:Math.max(40,Math.min(320,l[2]*.5)),ejectMm:Math.max(20,l[2]*.12)}}}function ud({scene:i,docPath:t=""}){let e=Ux(i,t),[n,s]=(0,Jt.useState)(e?{status:"loading",scene:null,error:""}:{status:"fallback",scene:i,error:""});return(0,Jt.useEffect)(()=>{if(!e){s({status:"fallback",scene:i,error:""});return}let r=!1;s({status:"loading",scene:null,error:""});let a=typeof window<"u"?window.__PLANB__:null,o=a&&a.host;if(!o||typeof o.readPreviewCadMesh!="function"){s({status:"fallback",scene:i,error:"当前环境未提供三维模型读取能力，已回退预览网格"});return}return o.readPreviewCadMesh(e).then(l=>{if(r)return;if(!l||l.error)throw new Error(l&&l.error?l.error:"无法读取三维装配模型");let c=Wx(i,l,"injection");if(!c)throw new Error("三维装配模型没有可渲染实体");s({status:"ready",scene:c,error:""})}).catch(l=>{r||s({status:"fallback",scene:i,error:l instanceof Error?l.message:String(l)})}),()=>{r=!0}},[e,i]),n.status==="loading"?(0,ot.jsxs)("div",{className:"fmold-native3d",children:[(0,ot.jsx)("div",{className:"fmold-native3d-bar",children:(0,ot.jsx)("span",{className:"fmold-native3d-title",children:"模具三维 · 正在读取完整三维装配模型…"})}),(0,ot.jsxs)("div",{className:"fmold-loading",children:[(0,ot.jsx)("span",{className:"fmold-spinner"}),"正在加载模具装配三维模型的完整零件网格"]})]}):n.status==="fallback"?(0,ot.jsxs)("div",{className:"fmold-native3d",children:[(0,ot.jsxs)("div",{className:"fmold-native3d-bar",children:[(0,ot.jsx)("span",{className:"fmold-native3d-title",children:"模具三维 · 预览网格"}),n.error?(0,ot.jsx)("span",{className:"fmold-native3d-error",children:n.error}):null]}),(0,ot.jsx)("div",{className:"fmold-native3d-body",children:(0,ot.jsx)(od,{scene:n.scene,docPath:t})})]}):(0,ot.jsx)(od,{scene:n.scene,docPath:t})}var Cs=Fe("react");var se=Fe("react/jsx-runtime"),dd=50,fd=200,pd=10,gd=["script","foreignobject","iframe","object","embed","link","meta"];function Xx(i){let t=typeof i=="string"?i.trim().toLowerCase():"";return t===""?!1:t.startsWith("#")||t.startsWith("data:image/")}function qx(i){let t=i;for(let e of gd){let n=new RegExp("<\\s*"+e+"\\b[\\s\\S]*?<\\s*/\\s*"+e+"\\s*>","gi"),s=new RegExp("<\\s*"+e+"\\b[^>]*?/?\\s*>","gi");t=t.replace(n,"").replace(s,"")}return t}function Yx(i){return i.replace(/\son[a-zA-Z]+\s*=\s*"[^"]*"/g,"").replace(/\son[a-zA-Z]+\s*=\s*'[^']*'/g,"").replace(/\son[a-zA-Z]+\s*=\s*[^\s>]+/g,"").replace(/\s(href|xlink:href)\s*=\s*"\s*javascript:[^"]*"/gi,"").replace(/\s(href|xlink:href)\s*=\s*'\s*javascript:[^']*'/gi,"").replace(/\sstyle\s*=\s*"[^"]*(javascript:|expression\s*\()[^"]*"/gi,"")}function Zx(i){if(typeof i!="string")return"";let t=i.trim();if(!t||(t=t.replace(/<\?xml[\s\S]*?\?>/gi,"").replace(/<!--[\s\S]*?-->/g,"").trim(),!/^<svg[\s>]/i.test(t)))return"";t=qx(t),t=Yx(t);let e=t.toLowerCase().lastIndexOf("</svg>");return e===-1?"":t.slice(0,e+6).trim()}function Jx(i,t){let n=new DOMParser().parseFromString(i,"image/svg+xml"),s=n.documentElement;if(!s||(s.tagName||"").toLowerCase()!=="svg"||n.getElementsByTagName("parsererror").length>0)return"";let a=Array.from(n.getElementsByTagName("*")),o=[];for(let l of a){let c=(l.tagName||"").toLowerCase();if(gd.includes(c)){o.push(l);continue}for(let h of Array.from(l.attributes)){let u=h.name.toLowerCase();if(u.startsWith("on")){l.removeAttribute(h.name);continue}if(u==="href"||u==="xlink:href"){Xx(h.value)||l.removeAttribute(h.name);continue}u==="style"&&/(javascript:|expression\s*\()/i.test(h.value)&&l.removeAttribute(h.name)}}for(let l of o)l.parentNode&&l.parentNode.removeChild(l);if(typeof s.outerHTML=="string"&&s.outerHTML.trim()!=="")return s.outerHTML;if(typeof XMLSerializer<"u")try{return new XMLSerializer().serializeToString(s)}catch{return t}return t}function Kx(i){let t=Zx(i);if(!t)return"";if(typeof DOMParser>"u"||typeof document>"u")return t;try{return Jx(t,t)}catch{return t}}function md({title:i,desc:t}){return(0,se.jsxs)("div",{className:"fmold-empty",children:[(0,se.jsx)("div",{className:"fmold-empty-icon","aria-hidden":"true",children:(0,se.jsxs)("svg",{width:"18",height:"18",viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:"1.8",strokeLinecap:"round",strokeLinejoin:"round",children:[(0,se.jsx)("rect",{x:"3",y:"5",width:"18",height:"14",rx:"2"}),(0,se.jsx)("path",{d:"M3 9h18M8 5v14"})]})}),(0,se.jsx)("div",{className:"fmold-empty-title",children:i}),(0,se.jsx)("div",{className:"fmold-empty-desc",children:t})]})}function vd({drawings:i}){let t=(0,Cs.useMemo)(()=>Array.isArray(i)?i:[],[i]),[e,n]=(0,Cs.useState)(""),[s,r]=(0,Cs.useState)(100),a=t.find(c=>c.id===e)||t[0]||null,o=(0,Cs.useMemo)(()=>a?Kx(a.svg):"",[a]);if(t.length===0)return(0,se.jsx)(md,{title:"方案未包含二维图纸",desc:"方案中还没有二维图纸；请在生成方案时开启二维图纸后查看总装图与镶件图。"});let l=c=>r(Math.max(dd,Math.min(fd,c)));return(0,se.jsxs)("div",{className:"fmold-drawing",children:[(0,se.jsxs)("div",{className:"fmold-drawing-toolbar",children:[(0,se.jsxs)("label",{className:"fmold-field",children:[(0,se.jsx)("span",{className:"fmold-field-label",children:"图纸"}),(0,se.jsx)("select",{className:"fmold-select",value:a?a.id:"",onChange:c=>n(c.target.value),"aria-label":"选择图纸",children:t.map((c,h)=>(0,se.jsxs)("option",{value:c.id,children:[h+1,". ",c.title]},c.id))})]}),a?(0,se.jsxs)("span",{className:"fmold-drawing-meta",children:[a.sheetSize?(0,se.jsx)("span",{className:"fmold-tag",children:a.sheetSize}):null,a.widthMm>0&&a.heightMm>0?(0,se.jsxs)("span",{className:"fmold-mono",children:[ui(a.widthMm,0)," × ",ui(a.heightMm,0)]}):null]}):null,(0,se.jsx)("span",{className:"fmold-toolbar-spacer"}),(0,se.jsxs)("span",{className:"fmold-zoom",children:[(0,se.jsx)("button",{type:"button",className:"fmold-icon-btn",onClick:()=>l(s-pd),disabled:s<=dd,"aria-label":"缩小图纸",children:(0,se.jsx)("svg",{width:"13",height:"13",viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:"2",strokeLinecap:"round",children:(0,se.jsx)("path",{d:"M5 12h14"})})}),(0,se.jsxs)("span",{className:"fmold-zoom-value","aria-live":"polite",children:[s,"%"]}),(0,se.jsx)("button",{type:"button",className:"fmold-icon-btn",onClick:()=>l(s+pd),disabled:s>=fd,"aria-label":"放大图纸",children:(0,se.jsx)("svg",{width:"13",height:"13",viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:"2",strokeLinecap:"round",children:(0,se.jsx)("path",{d:"M12 5v14M5 12h14"})})}),(0,se.jsx)("button",{type:"button",className:"fmold-icon-btn",onClick:()=>r(100),disabled:s===100,"aria-label":"恢复 100% 缩放",children:(0,se.jsx)("svg",{width:"13",height:"13",viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:"1.8",strokeLinecap:"round",strokeLinejoin:"round",children:(0,se.jsx)("path",{d:"M4 9V5h4M20 9V5h-4M4 15v4h4M20 15v4h-4"})})})]})]}),o?(0,se.jsx)("div",{className:"fmold-drawing-stage",children:(0,se.jsxs)("div",{className:"fmold-drawing-sheet",style:{width:s+"%"},children:[(0,se.jsx)("div",{dangerouslySetInnerHTML:{__html:o}}),(0,se.jsxs)("div",{className:"fmold-drawing-note",children:[a.title,a.sheetSize?" · "+a.sheetSize+" 图幅":""," · 已过滤脚本与事件属性"]})]})}):(0,se.jsx)(md,{title:"该图纸无法显示",desc:"图纸 SVG 为空，或包含 script / 事件属性等不安全内容，已被清理。可切到其他图纸，或重新生成方案。"})]})}var dS=Fe("react");var C=Fe("react/jsx-runtime"),xd={factory:(0,C.jsxs)(C.Fragment,{children:[(0,C.jsx)("path",{d:"M3 20V9l6 3V9l6 3V5h6v15H3Z"}),(0,C.jsx)("path",{d:"M7 20v-4M12 20v-4M17 20v-4"})]}),alert:(0,C.jsxs)(C.Fragment,{children:[(0,C.jsx)("path",{d:"M12 3 2.8 20h18.4L12 3Z"}),(0,C.jsx)("path",{d:"M12 9v5M12 17v.4"})]}),check:(0,C.jsx)("path",{d:"M20 6 9 17l-5-5"}),clock:(0,C.jsxs)(C.Fragment,{children:[(0,C.jsx)("circle",{cx:"12",cy:"12",r:"9"}),(0,C.jsx)("path",{d:"M12 7v5l3.5 2"})]}),sheet:(0,C.jsxs)(C.Fragment,{children:[(0,C.jsx)("rect",{x:"4",y:"3",width:"16",height:"18",rx:"2"}),(0,C.jsx)("path",{d:"M8 8h8M8 12h8M8 16h5"})]}),cae:(0,C.jsxs)(C.Fragment,{children:[(0,C.jsx)("path",{d:"M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.7 3h10.6a2 2 0 0 0 1.7-3l-5-9V3"}),(0,C.jsx)("path",{d:"M7.5 15h9"})]})};function Hn({name:i,size:t=13}){return(0,C.jsx)("svg",{width:t,height:t,viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:"1.8",strokeLinecap:"round",strokeLinejoin:"round","aria-hidden":"true",children:xd[i]||xd.alert})}function Hi({title:i,sub:t,side:e}){return(0,C.jsxs)("div",{className:"fmold-section-head",children:[(0,C.jsx)("h3",{className:"fmold-section-title",children:i}),t?(0,C.jsx)("span",{className:"fmold-section-sub",children:t}):null,e?(0,C.jsx)("span",{className:"fmold-section-side",children:e}):null]})}function Gi(i){let t=typeof i=="string"?i.trim():"";return t===""?"—":t}function Ee({label:i,value:t,sub:e,tone:n}){return(0,C.jsxs)("div",{className:"fmold-stat",children:[(0,C.jsx)("span",{className:"fmold-stat-label",children:i}),(0,C.jsx)("span",{className:"fmold-stat-value"+(n?" "+n:""),children:t}),e?(0,C.jsx)("span",{className:"fmold-stat-sub",children:e}):null]})}function _d({items:i}){return!i||i.length===0?null:(0,C.jsx)("div",{className:"fmold-mfg-breakdown",children:i.map(t=>(0,C.jsxs)("span",{className:"fmold-mfg-chip",children:[(0,C.jsx)("span",{children:t.label}),(0,C.jsx)("b",{children:Zi(t.ms)})]},t.key))})}function $x({manufacturing:i}){let t=i.timings;return(0,C.jsxs)("div",{className:"fmold-section",style:{marginBottom:0},children:[(0,C.jsx)(Hi,{title:"装配与出图耗时",sub:"宿主实测"}),(0,C.jsx)("div",{className:"fmold-card fmold-card-pad",children:t?(0,C.jsxs)("div",{className:"fmold-mfg-timing",children:[(0,C.jsxs)("div",{className:"fmold-mfg-timing-row",children:[(0,C.jsx)("span",{className:"fmold-mfg-timing-label",children:"三维装配"}),(0,C.jsx)("span",{className:"fmold-mfg-timing-value",children:Zi(t.assemblyMs)})]}),(0,C.jsx)(_d,{items:t.assemblyItems}),(0,C.jsxs)("div",{className:"fmold-mfg-timing-row",children:[(0,C.jsx)("span",{className:"fmold-mfg-timing-label",children:"二维出图"}),(0,C.jsx)("span",{className:"fmold-mfg-timing-value",children:Zi(t.drawingsMs)})]}),(0,C.jsx)(_d,{items:t.drawingItems}),t.totalMs!==null?(0,C.jsxs)("div",{className:"fmold-mfg-timing-total",children:[(0,C.jsx)("span",{children:"合计"}),(0,C.jsx)("b",{children:Zi(t.totalMs)})]}):null]}):(0,C.jsx)("div",{className:"fmold-muted",style:{fontSize:12},children:"方案未内联装配/出图耗时（旧版 .mold）；按加工级重新生成后可见。"})})]})}function jx({manufacturing:i,scene:t}){let e=i.drawings&&i.drawings.sheets>0?i.drawings.sheets:t.drawings.length,n=i.drawings?i.drawings.dimensionEntities:0;return(0,C.jsxs)("div",{className:"fmold-section",style:{marginBottom:0},children:[(0,C.jsx)(Hi,{title:"加工图",sub:e>0?e+" 张":""}),(0,C.jsxs)("div",{className:"fmold-card fmold-card-pad",children:[(0,C.jsxs)("div",{className:"fmold-kv",children:[(0,C.jsxs)("div",{className:"fmold-kv-row",children:[(0,C.jsx)("span",{className:"fmold-kv-label",children:"图纸张数"}),(0,C.jsx)("span",{className:"fmold-kv-value",children:e>0?ct(e,0)+" 张":"—"})]}),(0,C.jsxs)("div",{className:"fmold-kv-row",children:[(0,C.jsx)("span",{className:"fmold-kv-label",children:"尺寸标注"}),(0,C.jsx)("span",{className:"fmold-kv-value",children:n>0?ct(n,0)+" 个":"—"})]}),(0,C.jsxs)("div",{className:"fmold-kv-row",children:[(0,C.jsx)("span",{className:"fmold-kv-label",children:"干涉判据"}),(0,C.jsx)("span",{className:"fmold-kv-value",children:"最小距离 / 重叠体积"})]})]}),t.drawings.length>0?(0,C.jsx)("div",{className:"fmold-mfg-drawings",children:t.drawings.slice(0,5).map(s=>(0,C.jsx)("span",{className:"fmold-tag",title:s.sheetSize?"图幅 "+s.sheetSize:"",children:s.title},s.id))}):(0,C.jsx)("div",{className:"fmold-muted",style:{fontSize:12,marginTop:6},children:"方案中没有图纸预览；二维图纸见方案目录中的图纸文件。"})]})]})}function Qx({unexpected:i}){return i>0?(0,C.jsxs)("span",{className:"fmold-badge is-bad",children:[(0,C.jsx)(Hn,{name:"alert",size:11}),"发现 ",i," 处非预期干涉"]}):(0,C.jsxs)("span",{className:"fmold-badge is-ok",children:[(0,C.jsx)(Hn,{name:"check",size:11}),"干涉检查通过"]})}function t_({interference:i}){let t=i.unexpected,e=t.every(n=>!n.kind&&!n.reason&&!n.tolerance);return(0,C.jsxs)(C.Fragment,{children:[(0,C.jsx)("div",{className:"fmold-table-scroll",children:(0,C.jsxs)("table",{className:"fmold-table fmold-interference-table",children:[(0,C.jsx)("thead",{children:(0,C.jsxs)("tr",{children:[(0,C.jsx)("th",{className:"is-num",style:{width:38},children:"序号"}),(0,C.jsx)("th",{children:"A 零件"}),(0,C.jsx)("th",{children:"B 零件"}),(0,C.jsx)("th",{children:"类型"}),(0,C.jsx)("th",{children:"原因"}),(0,C.jsx)("th",{className:"is-num",children:"最小距离"}),(0,C.jsx)("th",{className:"is-num",children:"重叠体积"}),(0,C.jsx)("th",{className:"is-num",children:"允许偏差"})]})}),(0,C.jsx)("tbody",{children:t.map((n,s)=>(0,C.jsxs)("tr",{children:[(0,C.jsx)("td",{className:"is-num",children:ct(s+1,0)}),(0,C.jsx)("td",{className:"is-strong",children:Gi(n.aName||n.a)}),(0,C.jsx)("td",{children:Gi(n.bName||n.b)}),(0,C.jsx)("td",{children:Gi(n.kindLabel||n.kind)}),(0,C.jsx)("td",{className:"fmold-interference-reason",title:n.reasonText||n.reason,children:Gi(n.reasonText||n.reason)}),(0,C.jsx)("td",{className:"is-num",children:n.minDistMm===null?"—":ui(n.minDistMm,3)}),(0,C.jsx)("td",{className:"is-num",children:n.overlapMm3===null?"—":ah(n.overlapMm3)}),(0,C.jsx)("td",{className:"is-num",children:Gi(n.tolerance)})]},(n.a||"a")+"-"+(n.b||"b")+"-"+s))})]})}),e?(0,C.jsx)("div",{className:"fmold-table-empty",children:"当前报告的非预期干涉只记录 A/B 零件与最小距离（旧版报告未写类型/原因/允许偏差）；按加工级重新生成后可见完整判据。"}):null]})}function e_({manufacturing:i,interference:t,unexpected:e,expected:n,pairs:s}){let r=!!t,a=e>0;return(0,C.jsxs)("div",{className:"fmold-section","data-mold-interference":"1",children:[(0,C.jsx)(Hi,{title:"干涉检查",sub:r?"逐对最小距离 / 重叠体积":"仅内联汇总计数",side:(0,C.jsx)(Qx,{unexpected:e})}),(0,C.jsxs)("div",{className:"fmold-card fmold-interference"+(a?" is-warn":""),children:[(0,C.jsxs)("div",{className:"fmold-interference-summary",children:[(0,C.jsxs)("div",{className:"fmold-interference-count",children:[(0,C.jsx)("span",{className:"fmold-interference-count-label",children:"检查对数"}),(0,C.jsx)("b",{children:ct(s,0)})]}),(0,C.jsxs)("div",{className:"fmold-interference-count",children:[(0,C.jsx)("span",{className:"fmold-interference-count-label",children:"预期接触"}),(0,C.jsx)("b",{children:ct(n,0)})]}),(0,C.jsxs)("div",{className:"fmold-interference-count"+(a?" is-bad":""),children:[(0,C.jsx)("span",{className:"fmold-interference-count-label",children:"非预期干涉"}),(0,C.jsx)("b",{children:ct(e,0)})]}),t&&t.elapsedMs!==null?(0,C.jsxs)("div",{className:"fmold-interference-count",children:[(0,C.jsx)("span",{className:"fmold-interference-count-label",children:"检查耗时"}),(0,C.jsx)("b",{children:Zi(t.elapsedMs)})]}):null,t&&t.limitedDistancePairs!==null?(0,C.jsxs)("span",{className:"fmold-mfg-chip",title:"重叠体积探测有时间预算，超出预算的配合对只做最小距离检查",children:[(0,C.jsx)("span",{children:"仅距离检查"}),(0,C.jsxs)("b",{children:[ct(t.limitedDistancePairs,0)," 对"]})]}):null,t&&t.overlapProbedPairs!==null?(0,C.jsxs)("span",{className:"fmold-mfg-chip",children:[(0,C.jsx)("span",{children:"重叠体积探测"}),(0,C.jsxs)("b",{children:[ct(t.overlapProbedPairs,0)," 对"]})]}):null]}),(0,C.jsxs)("div",{className:"fmold-interference-criterion",children:[(0,C.jsx)("span",{className:"fmold-interference-criterion-label",children:"判据"}),(0,C.jsx)("span",{children:t&&t.criterion?t.criterion:"以装配报告 interference.summary.criterion 为准；当前方案未内联判据文本。"})]}),r?e>0?(0,C.jsx)(t_,{interference:t}):(0,C.jsxs)("div",{className:"fmold-interference-ok",children:[(0,C.jsx)(Hn,{name:"check",size:13}),(0,C.jsxs)("span",{children:["未发现非预期干涉：共 ",ct(s,0)," 对检查，",ct(n,0)," 对为预期接触。"]})]}):(0,C.jsxs)("div",{className:"fmold-note"+(a?" is-danger":""),children:[(0,C.jsx)(Hn,{name:a?"alert":"clock",size:13}),(0,C.jsxs)("span",{children:["旧方案未包含 pair 明细，仅能显示干涉汇总计数（",ct(s,0)," 对 / 预期 ",ct(n,0)," / 非预期 ",ct(e,0),"）。 请按加工级重新生成方案后查看 A/B 零件、原因、最小距离与公差。"]})]}),r&&t.skippedUnexpected>0?(0,C.jsxs)("div",{className:"fmold-table-empty",children:["有 ",t.skippedUnexpected," 条非预期记录缺少 A/B 零件名，已省略；详细记录已保存在方案报告中。"]}):null,r&&e>0&&t.expectedContacts.length>0?(0,C.jsxs)("div",{className:"fmold-interference-expect",children:["另有 ",ct(t.expectedContacts.length,0)," 对预期接触（如板叠、镶件沉台、导柱导套），未逐条展开。"]}):null]})]})}function n_({validation:i}){if(!i)return(0,C.jsxs)("div",{className:"fmold-section","data-mold-mechanism":"0",children:[(0,C.jsx)(Hi,{title:"机构校核",sub:"滑块 / 斜顶 / 热流道 / 冷却",side:(0,C.jsx)("span",{className:"fmold-badge is-warn",children:"未包含"})}),(0,C.jsx)("div",{className:"fmold-card fmold-card-pad",children:(0,C.jsxs)("div",{className:"fmold-note",children:[(0,C.jsx)(Hn,{name:"clock",size:13}),(0,C.jsx)("span",{children:"当前方案没有机构校核（示意级或旧版方案）。按加工级重新生成后可见滑块、斜顶、热流道、冷却及全行程间隙校核；机构几何仍以三维模型与图纸为准。"})]})})]});let t=i.summary||{pass:0,warn:0,fail:0},e=Array.isArray(i.checks)?i.checks:[],n=i.mechanism||{},s={pass:"通过",warn:"警告",fail:"失败"},r={pass:"check",warn:"alert",fail:"alert"},a=Array.isArray(n.sliderStrokeMm)?n.sliderStrokeMm:[],o=Array.isArray(n.lifterStrokeMm)?n.lifterStrokeMm:[],l=n.minSliderClearanceMm,c=l!=null&&l<.5?"is-bad":void 0,h=t.fail>0?"is-bad":t.warn>0?"is-warn":"is-ok";return(0,C.jsxs)("div",{className:"fmold-section fmold-mechanism","data-mold-mechanism":"1","data-slider-count":n.sliderCount||0,"data-lifter-count":n.lifterCount||0,"data-nozzle-count":n.nozzleCount||0,"data-circuit-count":n.circuitCount||0,"data-baffle-count":n.baffleCount||0,"data-min-clearance":l??"",children:[(0,C.jsx)(Hi,{title:"机构校核",sub:"滑块 / 斜顶 / 热流道 / 冷却 · 行程 / 角度 / 同轴 / 间隙 / 物料清单",side:(0,C.jsx)("span",{className:"fmold-badge "+(t.fail>0?"is-bad":t.warn>0?"is-warn":"is-ok"),children:t.fail>0?"有失败项":t.warn>0?"有警告项":"全部通过"})}),(0,C.jsxs)("div",{className:"fmold-card fmold-validation",children:[(0,C.jsxs)("div",{className:"fmold-cards fmold-mfg-cards",children:[(0,C.jsx)(Ee,{label:"滑块",value:ct(n.sliderCount,0)+" 组",sub:a.length>0?"行程 "+a.map(u=>ct(u,1)).join(" / ")+" mm":"未触发/无数据"}),(0,C.jsx)(Ee,{label:"斜顶",value:ct(n.lifterCount,0)+" 组",sub:o.length>0?"行程 "+o.map(u=>ct(u,1)).join(" / ")+" mm":"未触发/无数据"}),(0,C.jsx)(Ee,{label:"斜导柱",value:ct(n.anglePinCount,0)+" 支",sub:"角度 12–20°"}),(0,C.jsx)(Ee,{label:"热流道",value:n.hotRunner?ct(n.nozzleCount,0)+" 喷嘴":"冷流道",sub:n.hotRunner?"阀针 "+ct(n.valvePinCount,0)+" 支 · 偏心 "+ct(n.minNozzleCoaxialMm,3)+" mm":"未配置热喷嘴"}),(0,C.jsx)(Ee,{label:"冷却机构",value:ct(n.circuitCount,0)+" 回路",sub:"隔水片 "+ct(n.baffleCount,0)+" · 喷泉管 "+ct(n.bubblerCount,0)+" · 集水块 "+ct(n.junctionBlockCount,0)}),(0,C.jsx)(Ee,{label:"全行程最小间隙",value:l==null?"—":ct(l,3)+" mm",sub:"要求 ≥ 0.5 mm",tone:c}),(0,C.jsx)(Ee,{label:"机构物料清单 / 校核",value:ct(e.length,0)+" 项",sub:"通过 "+ct(t.pass,0)+" · 警告 "+ct(t.warn,0)+" · 失败 "+ct(t.fail,0)})]}),(0,C.jsxs)("div",{className:"fmold-validation-summary",children:[(0,C.jsxs)("span",{className:"fmold-validation-chip is-ok",children:["通过 ",(0,C.jsx)("b",{children:ct(t.pass,0)})]}),(0,C.jsxs)("span",{className:"fmold-validation-chip is-warn",children:["警告 ",(0,C.jsx)("b",{children:ct(t.warn,0)})]}),(0,C.jsxs)("span",{className:"fmold-validation-chip is-bad",children:["失败 ",(0,C.jsx)("b",{children:ct(t.fail,0)})]}),i.note?(0,C.jsx)("span",{className:"fmold-validation-note",children:i.note}):null]}),e.length>0?(0,C.jsx)("div",{className:"fmold-table-scroll",children:(0,C.jsxs)("table",{className:"fmold-table fmold-validation-table fmold-mechanism-table",children:[(0,C.jsx)("thead",{children:(0,C.jsxs)("tr",{children:[(0,C.jsx)("th",{children:"检查项"}),(0,C.jsx)("th",{children:"状态"}),(0,C.jsx)("th",{children:"结果 / 依据"})]})}),(0,C.jsx)("tbody",{children:e.map((u,d)=>(0,C.jsxs)("tr",{children:[(0,C.jsx)("td",{className:"is-strong",children:u.label}),(0,C.jsx)("td",{children:(0,C.jsxs)("span",{className:"fmold-badge "+(u.status==="pass"?"is-ok":u.status==="fail"?"is-bad":"is-warn"),children:[(0,C.jsx)(Hn,{name:r[u.status]||"alert",size:10}),s[u.status]||u.status]})}),(0,C.jsx)("td",{children:Gi(u.detail)})]},(u.id||"check")+"-"+d))})]})}):(0,C.jsx)("div",{className:"fmold-muted",style:{fontSize:12,padding:"8px 12px"},children:"机构校核没有逐项记录；请重新生成 machining 方案。"})]})]})}function yd({cae:i}){if(!i)return null;let t=i.calculixStatus||i.status||"",e=i.openfoamStatus||"",n=e==="solver-missing"||i.openfoamSolverFound!==!0,s=i.runExecuted===!0&&(i.maxDisplacementMm!==null||i.maxVonMisesMPa!==null),r=i.temperatureRangeC||{},a=r.min!==null&&r.min!==void 0&&r.max!==null&&r.max!==void 0?ct(r.min,0)+"–"+ct(r.max,0)+" °C":"—",o=t==="completed"?"已实际运行":t==="solver-missing"?"无求解器":t==="solver-failed"?"求解失败":t==="exported"?"仅导出":t||"—",l=n?"未实际运行":e==="completed"?"已实际运行":"仅导出",c=i.process||{},h=i.material||{};return(0,C.jsxs)("div",{className:"fmold-section fmold-cae","data-cae":"1","data-cae-status":i.status||"","data-cae-calculix-status":t,"data-cae-openfoam-status":e,"data-cae-max-disp":i.maxDisplacementMm===null||i.maxDisplacementMm===void 0?"":i.maxDisplacementMm,"data-cae-max-von":i.maxVonMisesMPa===null||i.maxVonMisesMPa===void 0?"":i.maxVonMisesMPa,"data-cae-nodes":i.nodeCount||0,"data-cae-elements":i.elementCount||0,"data-cae-mesh-mm":i.meshSizeMm===null||i.meshSizeMm===void 0?"":i.meshSizeMm,"data-cae-run-executed":i.runExecuted?"1":"0","data-cae-case":i.caseDir||"",children:[(0,C.jsx)(Hi,{title:"CAE 分析（研究级）",sub:"热弹性分析趋势 · 注塑流动分析计算包",side:(0,C.jsx)("span",{className:"fmold-badge "+(s?"is-ok":"is-warn"),children:s?"已解析结果":"未实际运行 / 无结果"})}),(0,C.jsxs)("div",{className:"fmold-card fmold-card-pad",children:[(0,C.jsxs)("div",{className:"fmold-cards fmold-mfg-cards",children:[(0,C.jsx)(Ee,{label:"热弹性分析",value:o,sub:i.solverFound?"已检测到求解器"+(i.solverVersion?" "+i.solverVersion:""):"未检测到求解器",tone:t==="solver-failed"?"is-bad":void 0}),(0,C.jsx)(Ee,{label:"网格",value:ct(i.nodeCount,0)+" 节点",sub:ct(i.elementCount,0)+" 单元 "+(i.elementType==="C3D4"?"四面体单元":i.elementType||"网格单元")+(i.meshSizeMm!==null&&i.meshSizeMm!==void 0?" · "+ct(i.meshSizeMm,1)+" mm":"")}),(0,C.jsx)(Ee,{label:"最大位移",value:s&&i.maxDisplacementMm!==null&&i.maxDisplacementMm!==void 0?ui(i.maxDisplacementMm,4):"—",sub:s?"来自实际求解结果":"未实际运行 / 无有效结果"}),(0,C.jsx)(Ee,{label:"最大 von Mises",value:s&&i.maxVonMisesMPa!==null&&i.maxVonMisesMPa!==void 0?ct(i.maxVonMisesMPa,2)+" MPa":"—",sub:"简化热弹性趋势"}),(0,C.jsx)(Ee,{label:"节点温度",value:a,sub:c.temperatureDropK!==null&&c.temperatureDropK!==void 0?"温降 "+ct(c.temperatureDropK,0)+" K":"未记录"}),(0,C.jsx)(Ee,{label:"注塑流动分析",value:l,sub:n?"未安装求解器，仅导出计算包":"计算包已导出",tone:e==="solver-failed"?"is-bad":void 0})]}),n?(0,C.jsxs)("div",{className:"fmold-note fmold-cae-note",children:[(0,C.jsx)(Hn,{name:"alert",size:13}),(0,C.jsx)("span",{children:"未安装注塑流动分析求解器：已导出计算包但未实际运行，不提供填充、保压与冷却结果；安装求解器后可运行计算案例并复核。"})]}):null,s?null:(0,C.jsxs)("div",{className:"fmold-note fmold-cae-note",children:[(0,C.jsx)(Hn,{name:"clock",size:13}),(0,C.jsx)("span",{children:"热弹性分析没有产生可解析结果（未请求运行、未检测到求解器或解析失败）：卡片如实显示未实际运行，不提供仿真数值。"})]}),i.files&&i.files.length>0?(0,C.jsx)("div",{className:"fmold-cae-files",children:i.files.slice(0,10).map(u=>(0,C.jsx)("code",{className:"fmold-cae-file",children:u},u))}):null,(0,C.jsxs)("div",{className:"fmold-cae-boundary",children:["研究级 / 非产线签核：材料 ",i.materialId||h.materialId||"ABS"," 为目录参考值，温度场、约束与网格均为简化设置；结果仅用于趋势判断，需专业 CAE 工程师复核，不能替代专业模流或有限元签核。",h.youngMPa!==null&&h.youngMPa!==void 0&&Number(h.youngMPa)>0?" 弹性模量 "+ct(h.youngMPa,0)+" MPa / 泊松比 "+ct(h.poisson,2)+"。":""]})]})]})}function bd({scene:i}){let t=i.detail==="schematic";return(0,C.jsx)("div",{className:"fmold-mfg","data-mold-panel":"manufacturing","data-manufacturing":"0",children:(0,C.jsxs)("div",{className:"fmold-empty",children:[(0,C.jsx)("div",{className:"fmold-empty-icon","aria-hidden":"true",children:(0,C.jsx)(Hn,{name:"factory",size:18})}),(0,C.jsx)("div",{className:"fmold-empty-title",children:"方案未包含制造数据"}),(0,C.jsx)("div",{className:"fmold-empty-desc",children:t?"当前是示意级方案，只含示意装配与示意图纸，没有加工计划、孔系与干涉检查。":"当前方案没有制造摘要（旧版生成或未包含）：无法展示加工计划、装配耗时与干涉检查。"}),(0,C.jsx)("div",{className:"fmold-empty-action",children:"下一步：按加工级重新生成方案，再打开新的模具方案预览。"})]})})}function i_({validation:i}){if(!i)return null;let t=i.summary||{pass:0,warn:0,fail:0},e=Array.isArray(i.checks)?i.checks:[],n={pass:"通过",warn:"警告",fail:"失败"},s={pass:"check",warn:"alert",fail:"alert"};return(0,C.jsxs)("div",{className:"fmold-section","data-mold-validation":"1",children:[(0,C.jsx)(Hi,{title:"结构校核",sub:"板叠 / 配合 / 啮合 / 行程 / 弹簧 / 物料清单一致性",side:(0,C.jsx)("span",{className:"fmold-badge "+(t.fail>0?"is-bad":t.warn>0?"is-warn":"is-ok"),children:t.fail>0?"有失败项":t.warn>0?"有警告项":"全部通过"})}),(0,C.jsxs)("div",{className:"fmold-card fmold-validation",children:[(0,C.jsxs)("div",{className:"fmold-validation-summary",children:[(0,C.jsxs)("span",{className:"fmold-validation-chip is-ok",children:["通过 ",(0,C.jsx)("b",{children:ct(t.pass,0)})]}),(0,C.jsxs)("span",{className:"fmold-validation-chip is-warn",children:["警告 ",(0,C.jsx)("b",{children:ct(t.warn,0)})]}),(0,C.jsxs)("span",{className:"fmold-validation-chip is-bad",children:["失败 ",(0,C.jsx)("b",{children:ct(t.fail,0)})]}),i.note?(0,C.jsx)("span",{className:"fmold-validation-note",children:i.note}):null]}),(0,C.jsx)("div",{className:"fmold-table-scroll",children:(0,C.jsxs)("table",{className:"fmold-table fmold-validation-table",children:[(0,C.jsx)("thead",{children:(0,C.jsxs)("tr",{children:[(0,C.jsx)("th",{children:"检查项"}),(0,C.jsx)("th",{children:"状态"}),(0,C.jsx)("th",{children:"结果 / 依据"})]})}),(0,C.jsx)("tbody",{children:e.map((r,a)=>(0,C.jsxs)("tr",{children:[(0,C.jsx)("td",{className:"is-strong",children:r.label}),(0,C.jsx)("td",{children:(0,C.jsxs)("span",{className:"fmold-badge "+(r.status==="pass"?"is-ok":r.status==="fail"?"is-bad":"is-warn"),children:[(0,C.jsx)(Hn,{name:s[r.status]||"alert",size:10}),n[r.status]||r.status]})}),(0,C.jsx)("td",{children:Gi(r.detail)})]},(r.id||"check")+"-"+a))})]})})]})]})}function Md({scene:i}){let t=i.manufacturing;if(!t)return(0,C.jsx)(bd,{scene:i});let e=Ds[t.detail]||i.detailLabel||Ds.schematic,n=t.interference,s=n?n.unexpected.length:t.unexpectedInterference,r=n?n.expectedContacts.length:t.expectedContacts,a=n&&n.checkedPairs>0?n.checkedPairs:t.interferencePairs,o=t.cae||null;return!(n||t.validation||t.mechanismValidation||t.timings||t.drawings||t.partsCount>0||t.solidCount>0||t.holes>0||t.pockets>0||t.counterbores>0||t.coolingBores>0||t.gates>0)?o?(0,C.jsxs)("section",{className:"fmold-mfg","data-mold-panel":"manufacturing","data-manufacturing":"0","data-has-pairs":"0","data-unexpected":"0","data-expected":"0","data-pairs":"0","data-cae":"1",children:[(0,C.jsxs)("div",{className:"fmold-mfg-banner",children:[(0,C.jsx)("span",{className:"fmold-badge is-accent",children:e}),(0,C.jsx)("span",{className:"fmold-mfg-banner-text",children:"本方案只包含 CAE 分析摘要，没有加工级几何数据（示意级方案或旧版方案）。"})]}),(0,C.jsx)(yd,{cae:o})]}):(0,C.jsx)(bd,{scene:i}):(0,C.jsxs)("section",{className:"fmold-mfg","data-mold-panel":"manufacturing","data-manufacturing":"1","data-has-pairs":n?"1":"0","data-unexpected":s,"data-expected":r,"data-pairs":a,"data-cae":o?"1":"0",children:[(0,C.jsxs)("div",{className:"fmold-mfg-banner",children:[(0,C.jsx)("span",{className:"fmold-badge is-accent",children:e}),(0,C.jsx)("span",{className:"fmold-mfg-banner-text",children:"加工计划与干涉检查摘要来自加工级装配成果。"}),t.summary?(0,C.jsx)("span",{className:"fmold-mfg-banner-summary",children:t.summary}):null]}),(0,C.jsx)(yd,{cae:o}),(0,C.jsxs)("div",{className:"fmold-cards fmold-mfg-cards",children:[(0,C.jsx)(Ee,{label:"零件数",value:ct(t.partsCount,0),sub:"逐件模型"}),(0,C.jsx)(Ee,{label:"实体数",value:ct(t.solidCount,0),sub:"装配实体"}),(0,C.jsx)(Ee,{label:"孔",value:ct(t.holes,0),sub:"模板孔系"}),(0,C.jsx)(Ee,{label:"沉头孔",value:ct(t.counterbores,0),sub:"螺钉沉头"}),(0,C.jsx)(Ee,{label:"开框 / 沉台",value:ct(t.pockets,0),sub:"镶件座"}),(0,C.jsx)(Ee,{label:"冷却钻孔",value:ct(t.coolingBores,0),sub:"水路钻孔"}),(0,C.jsx)(Ee,{label:"浇口",value:ct(t.gates,0),sub:"浇注切除"}),(0,C.jsx)(Ee,{label:"干涉检查",value:ct(a,0)+" 对",sub:"预期 "+ct(r,0)+" · 非预期 "+ct(s,0),tone:s>0?"is-bad":void 0})]}),(0,C.jsxs)("div",{className:"fmold-overview-cols fmold-mfg-cols",children:[(0,C.jsx)($x,{manufacturing:t}),(0,C.jsx)(jx,{manufacturing:t,scene:i})]}),(0,C.jsx)(e_,{manufacturing:t,interference:n,unexpected:s,expected:r,pairs:a}),(0,C.jsx)(i_,{validation:t.validation}),(0,C.jsx)(n_,{validation:t.mechanismValidation})]})}var Wn=Fe("react");var P=Fe("react/jsx-runtime"),s_={"mold-base":"模架",moldbase:"模架","guide-pin":"导柱","guide-bush":"导套","guide-bushing":"导套","return-pin":"回针","ejector-pin":"顶针",spring:"弹簧",screw:"螺钉",dowel:"销钉","dowel-pin":"销钉","lifting-eye":"吊环","eye-bolt":"吊环","locating-ring":"定位圈","sprue-bushing":"浇口套","water-fitting":"水嘴","water-plug":"堵头","hot-runner":"热流道",slider:"滑块",lifter:"斜顶",cooling:"冷却件","o-ring":"密封圈","ejector-sleeve":"顶管","ejector-guide-pin":"顶针板导柱","stop-pin":"限位钉",other:"其他"},r_={material:"材料","standard-parts":"标准件",machining:"加工",design:"设计",trial:"试模",surface:"表面处理",overhead:"管理费",management:"管理费",profit:"利润",tax:"税金",risk:"风险预留",other:"其他"};function Sd(i){let t=typeof i=="string"?i.trim():"";return t?s_[t.toLowerCase()]||t:"其他"}function bc(i){let t=typeof i.id=="string"?i.id:"",e=typeof i.name=="string"?i.name.trim():"";return e&&e!==t?e:r_[t.toLowerCase()]||e||t||"其他"}function nn(i){let t=typeof i=="string"?i.trim():"";return t===""?"—":t}function Rs({title:i,sub:t,side:e}){return(0,P.jsxs)("div",{className:"fmold-section-head",children:[(0,P.jsx)("h3",{className:"fmold-section-title",children:i}),t?(0,P.jsx)("span",{className:"fmold-section-sub",children:t}):null,e?(0,P.jsx)("span",{className:"fmold-section-side",children:e}):null]})}function Fo({title:i,desc:t}){return(0,P.jsxs)("div",{className:"fmold-empty",children:[(0,P.jsx)("div",{className:"fmold-empty-icon","aria-hidden":"true",children:(0,P.jsx)("svg",{width:"18",height:"18",viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:"1.8",strokeLinecap:"round",strokeLinejoin:"round",children:(0,P.jsx)("path",{d:"M4 6h16M4 12h16M4 18h10"})})}),(0,P.jsx)("div",{className:"fmold-empty-title",children:i}),(0,P.jsx)("div",{className:"fmold-empty-desc",children:t})]})}function wd({rows:i}){let t=Array.isArray(i)?i:[],e=(0,Wn.useMemo)(()=>Qc(t),[t]),[n,s]=(0,Wn.useState)("all"),r=n==="all"?t:t.filter(o=>(o.category||"other")===n),a=(0,Wn.useMemo)(()=>{let o=0,l=0;for(let c of r)o+=Number(c.qty)||0,l+=Number(c.amountCny)||0;return{qty:o,amount:l}},[r]);return t.length===0?(0,P.jsx)(Fo,{title:"物料清单为空",desc:"方案中没有标准件明细；请重新生成方案后查看物料清单。"}):(0,P.jsxs)("div",{className:"fmold-bom",children:[(0,P.jsxs)("div",{className:"fmold-table-toolbar fmold-bom-toolbar",children:[(0,P.jsxs)("div",{className:"fmold-chips",role:"group","aria-label":"物料清单类别过滤",children:[(0,P.jsxs)("button",{type:"button",className:"fmold-chip is-sm"+(n==="all"?" is-on":""),onClick:()=>s("all"),children:["全部 ",t.length]}),e.map(o=>(0,P.jsxs)("button",{type:"button",className:"fmold-chip is-sm"+(n===o.id?" is-on":""),onClick:()=>s(o.id),children:[Sd(o.id)," ",o.rows.length]},o.id))]}),(0,P.jsx)("span",{className:"fmold-muted",style:{marginLeft:"auto",fontSize:12,whiteSpace:"nowrap"},children:"单价与金额为参考估算（CNY）"})]}),(0,P.jsxs)("div",{className:"fmold-card fmold-bom-card",children:[(0,P.jsx)("div",{className:"fmold-table-scroll",children:(0,P.jsxs)("table",{className:"fmold-table",children:[(0,P.jsx)("thead",{children:(0,P.jsxs)("tr",{children:[(0,P.jsx)("th",{className:"is-num",style:{width:40},children:"序号"}),(0,P.jsx)("th",{children:"类别"}),(0,P.jsx)("th",{children:"名称"}),(0,P.jsx)("th",{children:"规格"}),(0,P.jsx)("th",{children:"标准"}),(0,P.jsx)("th",{children:"材质"}),(0,P.jsx)("th",{className:"is-num",children:"数量"}),(0,P.jsx)("th",{children:"单位"}),(0,P.jsx)("th",{className:"is-num",children:"单价"}),(0,P.jsx)("th",{className:"is-num",children:"金额"})]})}),(0,P.jsx)("tbody",{children:r.map((o,l)=>(0,P.jsxs)("tr",{children:[(0,P.jsx)("td",{className:"is-num",children:ct(o.no||l+1,0)}),(0,P.jsx)("td",{children:(0,P.jsx)("span",{className:"fmold-tag",children:Sd(o.category)})}),(0,P.jsx)("td",{className:"is-strong",children:nn(o.name)}),(0,P.jsx)("td",{children:nn(o.spec)}),(0,P.jsx)("td",{className:"is-mono",children:nn(o.standard)}),(0,P.jsx)("td",{children:nn(o.material)}),(0,P.jsx)("td",{className:"is-num",children:ct(o.qty,o.qty%1===0?0:1)}),(0,P.jsx)("td",{children:nn(o.unit)}),(0,P.jsx)("td",{className:"is-num",children:Me(o.unitPriceCny)}),(0,P.jsx)("td",{className:"is-num",children:Me(o.amountCny)})]},(o.no||l+1)+"-"+o.name+"-"+l))})]})}),(0,P.jsxs)("div",{className:"fmold-table-foot",children:[(0,P.jsxs)("span",{children:["显示 ",r.length," / ",t.length," 项"]}),(0,P.jsxs)("span",{children:["数量合计 ",(0,P.jsx)("strong",{children:ct(a.qty,a.qty%1===0?0:1)})]}),(0,P.jsxs)("span",{children:["金额合计 ",(0,P.jsx)("strong",{children:Me(a.amount)})]})]})]})]})}function Td({route:i,leadTimeDays:t}){let e=Array.isArray(i)?i:[],n=(0,Wn.useMemo)(()=>jc(e),[e]),s=(0,Wn.useMemo)(()=>{let r=0,a=0;for(let o of e)r+=(Number(o.setupHours)||0)+(Number(o.runHours)||0),a+=Number(o.amountCny)||0;return{hours:r,amount:a}},[e]);return e.length===0?(0,P.jsx)(Fo,{title:"工艺路线为空",desc:"方案中还没有工序数据；请重新生成方案后查看模具加工工艺。"}):(0,P.jsxs)("div",{children:[(0,P.jsxs)("div",{className:"fmold-table-toolbar fmold-process-toolbar",children:[(0,P.jsxs)("span",{className:"fmold-muted",style:{fontSize:12},children:["共 ",e.length," 道工序 · 合计 ",Nr(s.hours)," · ",Me(s.amount)]}),(0,P.jsxs)("span",{className:"fmold-badge is-accent",style:{marginLeft:"auto"},children:["交期 ",Zn(t)]})]}),(0,P.jsx)("div",{children:n.map((r,a)=>(0,P.jsxs)("div",{className:"fmold-stage-group",children:[(0,P.jsxs)("div",{className:"fmold-stage-head",children:[(0,P.jsxs)("span",{className:"fmold-stage-name",children:[(0,P.jsx)("span",{className:"fmold-stage-index",children:r.rows.length}),r.stage]}),(0,P.jsxs)("span",{className:"fmold-stage-meta",children:[(0,P.jsx)("span",{children:Nr(r.hours)}),(0,P.jsx)("span",{children:Me(r.amountCny)})]})]}),(0,P.jsx)("div",{className:"fmold-table-scroll",children:(0,P.jsxs)("table",{className:"fmold-table",children:[(0,P.jsx)("thead",{children:(0,P.jsxs)("tr",{children:[(0,P.jsx)("th",{className:"is-num",style:{width:40},children:"序号"}),(0,P.jsx)("th",{children:"工序"}),(0,P.jsx)("th",{children:"设备"}),(0,P.jsx)("th",{children:"车间"}),(0,P.jsx)("th",{className:"is-num",children:"准备 h"}),(0,P.jsx)("th",{className:"is-num",children:"加工 h"}),(0,P.jsx)("th",{className:"is-num",children:"数量"}),(0,P.jsx)("th",{className:"is-num",children:"费率"}),(0,P.jsx)("th",{className:"is-num",children:"金额"}),(0,P.jsx)("th",{className:"is-num",children:"天"}),(0,P.jsx)("th",{children:"备注"})]})}),(0,P.jsx)("tbody",{children:r.rows.map((o,l)=>(0,P.jsxs)("tr",{children:[(0,P.jsx)("td",{className:"is-num",children:ct(o.seq||l+1,0)}),(0,P.jsx)("td",{className:"is-strong",children:nn(o.operation)}),(0,P.jsx)("td",{children:nn(o.equipment)}),(0,P.jsx)("td",{children:nn(o.workshop)}),(0,P.jsx)("td",{className:"is-num",children:ct(o.setupHours,1)}),(0,P.jsx)("td",{className:"is-num",children:ct(o.runHours,1)}),(0,P.jsx)("td",{className:"is-num",children:ct(o.qty,0)}),(0,P.jsx)("td",{className:"is-num",children:Me(o.rateCnyPerHour)}),(0,P.jsx)("td",{className:"is-num",children:Me(o.amountCny)}),(0,P.jsx)("td",{className:"is-num",children:ct(o.days,1)}),(0,P.jsx)("td",{className:"is-mono",children:nn(o.note)})]},(o.seq||l+1)+"-"+o.operation+"-"+l))})]})})]},r.stage+"-"+a))}),(0,P.jsxs)("div",{className:"fmold-table-foot",children:[(0,P.jsxs)("span",{children:["工序 ",e.length," 道"]}),(0,P.jsxs)("span",{children:["合计工时 ",(0,P.jsx)("strong",{children:Nr(s.hours)})]}),(0,P.jsxs)("span",{children:["合计金额 ",(0,P.jsx)("strong",{children:Me(s.amount)})]}),(0,P.jsxs)("span",{children:["交期 ",(0,P.jsx)("strong",{children:Zn(t)})]})]})]})}function a_({sensitivity:i}){let t=Array.isArray(i)?i:[],e=(0,Wn.useMemo)(()=>{let n=[];for(let s of t)for(let r of s.options)n.includes(r.label)||n.push(r.label);return n},[t]);return t.length===0||e.length===0?(0,P.jsx)("div",{className:"fmold-table-empty",children:"方案未提供敏感性分析。"}):(0,P.jsx)("div",{className:"fmold-sensitivity-scroll",children:(0,P.jsxs)("table",{className:"fmold-table fmold-sensitivity",children:[(0,P.jsx)("thead",{children:(0,P.jsxs)("tr",{children:[(0,P.jsx)("th",{children:"变化因子"}),e.map((n,s)=>(0,P.jsx)("th",{className:"is-num",children:n},n+"-"+s))]})}),(0,P.jsx)("tbody",{children:t.map(n=>{let s=n.options.map(a=>a.totalCny),r=Math.min(...s);return(0,P.jsxs)("tr",{children:[(0,P.jsx)("td",{className:"is-strong",children:n.label}),e.map((a,o)=>{let l=n.options.find(c=>c.label===a);return l?(0,P.jsx)("td",{className:"is-num"+(l.totalCny===r?" is-best":""),children:Me(l.totalCny)},a+"-"+o):(0,P.jsx)("td",{className:"is-num",children:"—"},a+"-"+o)})]},n.factor)})})]})})}function Ed({cost:i}){let t=i&&typeof i=="object"?i:{},e=Array.isArray(t.lines)?t.lines:[],n=Array.isArray(t.groups)?t.groups:[],s=Number(t.totalCny)||0,r=t.terms&&typeof t.terms=="object"?t.terms:{},a=t.estimate&&typeof t.estimate=="object"?t.estimate:null,o=Array.isArray(t.drivers)?t.drivers:[],l=Array.isArray(t.assumptions)?t.assumptions:[];if(e.length===0&&n.length===0&&s===0&&!a)return(0,P.jsx)(Fo,{title:"报价数据为空",desc:"方案中还没有报价明细；请重新生成方案后查看模具报价。"});let c=n.reduce((x,f)=>x+(Number(f.amountCny)||0),0),h=Array.isArray(t.sensitivity)?t.sensitivity:[],u=a&&a.typicalCny!==null?a.typicalCny:s,d=a&&a.lowPct!==null?"-"+Yi(a.lowPct,1):"",m=a&&a.highPct!==null?"+"+Yi(a.highPct,1):"",g=!a||!a.confidence?"is-medium":a.confidence==="high"?"is-ok":a.confidence==="medium"?"is-medium":"is-bad";return(0,P.jsxs)("div",{children:[a?(0,P.jsxs)("div",{className:"fmold-estimate","data-cost-estimate":"1",children:[(0,P.jsxs)("div",{className:"fmold-estimate-main",children:[(0,P.jsx)("span",{className:"fmold-estimate-label",children:"规则估算区间"}),(0,P.jsx)("span",{className:"fmold-estimate-typical",children:Me(u)}),(0,P.jsxs)("span",{className:"fmold-estimate-range",children:["区间 ",a.lowCny!==null?Me(a.lowCny):"—"," – ",a.highCny!==null?Me(a.highCny):"—",d||m?"（"+d+(d&&m?" / ":"")+m+"）":""]}),(0,P.jsxs)("span",{className:"fmold-estimate-note",children:[a.method||"规则区间"," · 规则估算，非厂商报价"]})]}),(0,P.jsxs)("div",{className:"fmold-estimate-side",children:[a.confidence?(0,P.jsxs)("span",{className:"fmold-badge "+g,title:"估算置信度由可解释规则给出",children:["置信度 ",Ir(a.confidence)||a.confidence]}):null,a.basis.length>0?(0,P.jsx)("span",{className:"fmold-estimate-basis",children:a.basis.join(" · ")}):null,t.hasRfq?(0,P.jsx)("span",{className:"fmold-badge is-accent",children:"已生成供应商询价包"}):null]})]}):null,(0,P.jsxs)("div",{className:"fmold-quote-summary",children:[(0,P.jsxs)("div",{className:"fmold-quote-total",children:[(0,P.jsx)("span",{className:"fmold-quote-total-label",children:"模具总价（参考估算）"}),(0,P.jsx)("span",{className:"fmold-quote-total-value",children:Me(s)}),(0,P.jsxs)("span",{className:"fmold-quote-total-sub",children:[t.currency||"CNY"," · ",t.regionName||t.region||"未指定地区"]})]}),(0,P.jsxs)("div",{className:"fmold-stat",children:[(0,P.jsx)("span",{className:"fmold-stat-label",children:"单腔分摊"}),(0,P.jsx)("span",{className:"fmold-stat-value",children:Me(t.perCavityCny)}),(0,P.jsx)("span",{className:"fmold-stat-sub",children:"按腔数平摊的模具成本"})]}),(0,P.jsxs)("div",{className:"fmold-stat",children:[(0,P.jsx)("span",{className:"fmold-stat-label",children:"报价单号"}),(0,P.jsx)("span",{className:"fmold-stat-value fmold-mono",style:{fontSize:14},children:t.quoteNo||"—"}),(0,P.jsx)("span",{className:"fmold-stat-sub",children:"由输入内容确定性派生"})]}),(0,P.jsxs)("div",{className:"fmold-stat",children:[(0,P.jsx)("span",{className:"fmold-stat-label",children:"报价有效期"}),(0,P.jsx)("span",{className:"fmold-stat-value",children:Zn(r.validDays)}),(0,P.jsxs)("span",{className:"fmold-stat-sub",children:["交付周期 ",Zn(r.deliveryDays)]})]})]}),(0,P.jsxs)("div",{className:"fmold-quote-block",children:[(0,P.jsx)(Rs,{title:"成本分组",sub:"明细合计 "+Me(c)}),(0,P.jsx)("div",{className:"fmold-card fmold-card-pad",children:n.length===0?(0,P.jsx)("div",{className:"fmold-table-empty",children:"没有成本分组数据。"}):n.map(x=>{let f=Math.max(0,Math.min(100,Number(x.sharePct)||0));return(0,P.jsxs)("div",{className:"fmold-group-row",children:[(0,P.jsx)("span",{className:"fmold-group-name",title:bc(x),children:bc(x)}),(0,P.jsx)("span",{className:"fmold-bar-track",role:"presentation",children:(0,P.jsx)("span",{className:"fmold-bar-fill",style:{width:f+"%"}})}),(0,P.jsx)("span",{className:"fmold-group-amount",children:Me(x.amountCny)}),(0,P.jsx)("span",{className:"fmold-group-share",children:Yi(f,1)})]},x.id)})})]}),o.length>0?(0,P.jsxs)("div",{className:"fmold-quote-block",children:[(0,P.jsx)(Rs,{title:"成本驱动",sub:"共 "+o.length+" 项 · 规则估算"}),(0,P.jsx)("div",{className:"fmold-card fmold-card-pad",children:o.map(x=>{let f=Math.max(0,Math.min(100,Number(x.sharePct)||0));return(0,P.jsxs)("div",{className:"fmold-group-row",children:[(0,P.jsx)("span",{className:"fmold-group-name",title:x.note||x.name,children:x.name}),(0,P.jsx)("span",{className:"fmold-bar-track",role:"presentation",children:(0,P.jsx)("span",{className:"fmold-bar-fill",style:{width:f+"%"}})}),(0,P.jsx)("span",{className:"fmold-group-amount",children:Me(x.amountCny)}),(0,P.jsx)("span",{className:"fmold-group-share",children:Yi(f,1)})]},x.id)})})]}):null,(0,P.jsxs)("div",{className:"fmold-quote-block",children:[(0,P.jsx)(Rs,{title:"报价明细",sub:"共 "+e.length+" 行"}),(0,P.jsxs)("div",{className:"fmold-card",style:{overflow:"hidden"},children:[e.length===0?(0,P.jsx)("div",{className:"fmold-table-empty",children:"没有报价明细。"}):(0,P.jsx)("div",{className:"fmold-table-scroll",children:(0,P.jsxs)("table",{className:"fmold-table",children:[(0,P.jsx)("thead",{children:(0,P.jsxs)("tr",{children:[(0,P.jsx)("th",{className:"is-num",style:{width:40},children:"序号"}),(0,P.jsx)("th",{children:"分组"}),(0,P.jsx)("th",{children:"项目"}),(0,P.jsx)("th",{children:"规格"}),(0,P.jsx)("th",{className:"is-num",children:"数量"}),(0,P.jsx)("th",{children:"单位"}),(0,P.jsx)("th",{className:"is-num",children:"单价"}),(0,P.jsx)("th",{className:"is-num",children:"金额"}),(0,P.jsx)("th",{children:"备注"})]})}),(0,P.jsx)("tbody",{children:e.map((x,f)=>(0,P.jsxs)("tr",{children:[(0,P.jsx)("td",{className:"is-num",children:ct(x.no||f+1,0)}),(0,P.jsx)("td",{children:(0,P.jsx)("span",{className:"fmold-tag",children:bc({id:x.group,name:""})})}),(0,P.jsx)("td",{className:"is-strong",children:nn(x.item)}),(0,P.jsx)("td",{children:nn(x.spec)}),(0,P.jsx)("td",{className:"is-num",children:ct(x.qty,x.qty%1===0?0:1)}),(0,P.jsx)("td",{children:nn(x.unit)}),(0,P.jsx)("td",{className:"is-num",children:Me(x.unitPriceCny)}),(0,P.jsx)("td",{className:"is-num",children:Me(x.amountCny)}),(0,P.jsx)("td",{className:"is-mono",children:nn(x.note)})]},(x.no||f+1)+"-"+x.item+"-"+f))})]})}),(0,P.jsxs)("div",{className:"fmold-table-foot",children:[(0,P.jsxs)("span",{children:["合计 ",(0,P.jsx)("strong",{children:Me(s)})]}),(0,P.jsx)("span",{children:"含税口径以条款为准"})]})]})]}),(0,P.jsxs)("div",{className:"fmold-quote-block",children:[(0,P.jsx)(Rs,{title:"敏感性分析",sub:"其他条件不变时总价随参数变化"}),(0,P.jsxs)("div",{className:"fmold-card",style:{overflow:"hidden"},children:[(0,P.jsx)(a_,{sensitivity:h}),h.length>0?(0,P.jsxs)("div",{className:"fmold-table-foot",children:[(0,P.jsx)("span",{children:"蓝色为同因子下最低总价"}),(0,P.jsx)("span",{children:"仅作报价参考，实际以评审为准"})]}):null]})]}),(0,P.jsxs)("div",{className:"fmold-quote-block",children:[(0,P.jsx)(Rs,{title:"报价条款"}),(0,P.jsxs)("div",{className:"fmold-card fmold-card-pad",children:[(0,P.jsxs)("div",{className:"fmold-terms",children:[(0,P.jsx)("span",{className:"fmold-terms-label",children:"报价有效期"}),(0,P.jsx)("span",{className:"fmold-terms-value",children:Zn(r.validDays)}),(0,P.jsx)("span",{className:"fmold-terms-label",children:"交付周期"}),(0,P.jsx)("span",{className:"fmold-terms-value",children:Zn(r.deliveryDays)}),(0,P.jsx)("span",{className:"fmold-terms-label",children:"付款方式"}),(0,P.jsx)("span",{className:"fmold-terms-value",children:nn(r.payment)}),(0,P.jsx)("span",{className:"fmold-terms-label",children:"质保"}),(0,P.jsx)("span",{className:"fmold-terms-value",children:nn(r.warranty)})]}),Array.isArray(t.notes)&&t.notes.length>0?(0,P.jsx)("ul",{className:"fmold-list",style:{marginTop:9},children:t.notes.map((x,f)=>(0,P.jsx)("li",{className:"fmold-list-item",children:x},f))}):null]})]}),l.length>0?(0,P.jsxs)("div",{className:"fmold-quote-block",children:[(0,P.jsx)(Rs,{title:"估算假设",sub:l.length+" 条"}),(0,P.jsxs)("div",{className:"fmold-card fmold-card-pad",children:[(0,P.jsx)("ul",{className:"fmold-list",children:l.map((x,f)=>(0,P.jsx)("li",{className:"fmold-list-item is-assume",children:x},f))}),(0,P.jsx)("div",{className:"fmold-estimate-disclaimer",children:"以上为规则估算口径；实际价格随地区、供应商、精度与交期波动，以厂商报价为准。"})]})]}):null]})}function Ad({risks:i}){let t=Array.isArray(i)?i:[],e={high:0,medium:1,low:2},n=(0,Wn.useMemo)(()=>[...t].sort((r,a)=>(e[r.severity]??3)-(e[a.severity]??3)),[t]),s=(0,Wn.useMemo)(()=>{let r={high:0,medium:0,low:0};for(let a of t)r[a.severity]!==void 0&&(r[a.severity]+=1);return r},[t]);return t.length===0?(0,P.jsx)(Fo,{title:"未识别到 DFM 风险",desc:"方案的风险清单为空，说明产品分析没有给出拔模、壁厚、倒扣等风险项；仍建议出图前人工复核。"}):(0,P.jsxs)("div",{children:[(0,P.jsxs)("div",{className:"fmold-table-toolbar",children:[(0,P.jsxs)("span",{className:"fmold-risk-counts",children:[(0,P.jsxs)("span",{className:"fmold-badge is-high",children:["高 ",s.high]}),(0,P.jsxs)("span",{className:"fmold-badge is-medium",children:["中 ",s.medium]}),(0,P.jsxs)("span",{className:"fmold-badge is-low",children:["低 ",s.low]})]}),(0,P.jsx)("span",{className:"fmold-muted",style:{marginLeft:"auto",fontSize:12},children:"按严重程度排序"})]}),(0,P.jsx)("div",{className:"fmold-panel",style:{padding:"12px 12px 20px"},children:(0,P.jsx)("div",{className:"fmold-risk-list",children:n.map(r=>(0,P.jsxs)("article",{className:"fmold-risk is-"+r.severity,children:[(0,P.jsxs)("div",{className:"fmold-risk-head",children:[(0,P.jsx)("span",{className:"fmold-badge is-"+r.severity,children:eh(r.severity)}),(0,P.jsx)("span",{className:"fmold-risk-title",children:r.title}),(0,P.jsx)("span",{className:"fmold-risk-code",children:r.code})]}),r.detail?(0,P.jsx)("div",{className:"fmold-risk-detail",children:r.detail}):null,r.suggestion?(0,P.jsxs)("div",{className:"fmold-risk-suggestion",children:[(0,P.jsx)("b",{children:"建议："}),r.suggestion]}):null]},r.code+"-"+r.title))})})]})}var A=Fe("react/jsx-runtime"),o_=[{id:"overview",label:"概览",icon:"grid"},{id:"3d",label:"3D",icon:"cube"},{id:"2d",label:"2D 图纸",icon:"sheet"},{id:"manufacturing",label:"制造",icon:"factory"},{id:"bom",label:"BOM",icon:"list"},{id:"process",label:"工艺",icon:"route"},{id:"quote",label:"报价",icon:"quote"},{id:"risks",label:"风险",icon:"alert"}],Cd={mold:(0,A.jsxs)(A.Fragment,{children:[(0,A.jsx)("path",{d:"M4 7.5 12 3l8 4.5v9L12 21l-8-4.5v-9Z"}),(0,A.jsx)("path",{d:"M4 7.5 12 12l8-4.5M12 12v9"})]}),grid:(0,A.jsxs)(A.Fragment,{children:[(0,A.jsx)("rect",{x:"3",y:"3",width:"7",height:"7",rx:"1.5"}),(0,A.jsx)("rect",{x:"14",y:"3",width:"7",height:"7",rx:"1.5"}),(0,A.jsx)("rect",{x:"3",y:"14",width:"7",height:"7",rx:"1.5"}),(0,A.jsx)("rect",{x:"14",y:"14",width:"7",height:"7",rx:"1.5"})]}),cube:(0,A.jsxs)(A.Fragment,{children:[(0,A.jsx)("path",{d:"M12 3 4 7v10l8 4 8-4V7l-8-4Z"}),(0,A.jsx)("path",{d:"M4 7l8 4 8-4M12 11v10"})]}),sheet:(0,A.jsxs)(A.Fragment,{children:[(0,A.jsx)("rect",{x:"4",y:"3",width:"16",height:"18",rx:"2"}),(0,A.jsx)("path",{d:"M8 8h8M8 12h8M8 16h5"})]}),list:(0,A.jsxs)(A.Fragment,{children:[(0,A.jsx)("path",{d:"M8 6h13M8 12h13M8 18h13"}),(0,A.jsx)("path",{d:"M3.5 6h.01M3.5 12h.01M3.5 18h.01"})]}),route:(0,A.jsxs)(A.Fragment,{children:[(0,A.jsx)("circle",{cx:"6",cy:"6",r:"2.5"}),(0,A.jsx)("circle",{cx:"18",cy:"18",r:"2.5"}),(0,A.jsx)("path",{d:"M8.5 6H14a4 4 0 0 1 4 4v5.5"})]}),quote:(0,A.jsxs)(A.Fragment,{children:[(0,A.jsx)("path",{d:"M6 3h12a1 1 0 0 1 1 1v17l-3-2-2 2-2-2-2 2-2-2-3 2V4a1 1 0 0 1 1-1Z"}),(0,A.jsx)("path",{d:"M9 8h6M9 12h6"})]}),alert:(0,A.jsxs)(A.Fragment,{children:[(0,A.jsx)("path",{d:"M12 3 2.8 20h18.4L12 3Z"}),(0,A.jsx)("path",{d:"M12 9v5M12 17v.4"})]}),info:(0,A.jsxs)(A.Fragment,{children:[(0,A.jsx)("circle",{cx:"12",cy:"12",r:"9"}),(0,A.jsx)("path",{d:"M12 11v6M12 7.5v.4"})]}),refresh:(0,A.jsxs)(A.Fragment,{children:[(0,A.jsx)("path",{d:"M20 11a8 8 0 1 0-2.3 6"}),(0,A.jsx)("path",{d:"M20 5v6h-6"})]}),clock:(0,A.jsxs)(A.Fragment,{children:[(0,A.jsx)("circle",{cx:"12",cy:"12",r:"9"}),(0,A.jsx)("path",{d:"M12 7v5l3.5 2"})]}),layers:(0,A.jsxs)(A.Fragment,{children:[(0,A.jsx)("path",{d:"M12 3 3 8l9 5 9-5-9-5Z"}),(0,A.jsx)("path",{d:"m3 13 9 5 9-5"})]}),material:(0,A.jsxs)(A.Fragment,{children:[(0,A.jsx)("circle",{cx:"12",cy:"12",r:"7.5"}),(0,A.jsx)("path",{d:"M12 4.5v15M4.5 12h15"})]}),file:(0,A.jsxs)(A.Fragment,{children:[(0,A.jsx)("path",{d:"M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5Z"}),(0,A.jsx)("path",{d:"M14 3v5h5"})]}),factory:(0,A.jsxs)(A.Fragment,{children:[(0,A.jsx)("path",{d:"M3 20V9l6 3V9l6 3V5h6v15H3Z"}),(0,A.jsx)("path",{d:"M7 20v-4M12 20v-4M17 20v-4"})]}),check:(0,A.jsx)("path",{d:"M20 6 9 17l-5-5"})};function rn({name:i,size:t=14}){return(0,A.jsx)("svg",{width:t,height:t,viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:"1.8",strokeLinecap:"round",strokeLinejoin:"round","aria-hidden":"true",children:Cd[i]||Cd.info})}function Wi({title:i,sub:t,side:e}){return(0,A.jsxs)("div",{className:"fmold-section-head",children:[(0,A.jsx)("h3",{className:"fmold-section-title",children:i}),t?(0,A.jsx)("span",{className:"fmold-section-sub",children:t}):null,e?(0,A.jsx)("span",{className:"fmold-section-side",children:e}):null]})}function sn({label:i,value:t}){return(0,A.jsxs)("div",{className:"fmold-kv-row",children:[(0,A.jsx)("span",{className:"fmold-kv-label",children:i}),(0,A.jsx)("span",{className:"fmold-kv-value",children:t})]})}function l_({fit:i}){if(!i)return null;let t=Ls[i.verdict],e=t.tone==="ok"?"is-ok":t.tone==="warn"?"is-medium":"is-bad",n=[...i.blockers.map(r=>({...r,hard:!0})),...i.cautions.map(r=>({...r,hard:!1}))],s=n.slice(0,4);return(0,A.jsxs)("div",{className:"fmold-fit is-"+t.tone,"data-process-fit":i.verdict,children:[(0,A.jsxs)("div",{className:"fmold-fit-head",children:[(0,A.jsx)("span",{className:"fmold-badge "+e,children:t.label}),(0,A.jsx)("span",{className:"fmold-fit-title",children:i.summary||"工艺可行性已判定，未提供判定说明。"}),i.confidence?(0,A.jsxs)("span",{className:"fmold-fit-confidence",children:["置信度 ",Ir(i.confidence)||i.confidence]}):null]}),i.materialDisplay||i.productTypeLabel||i.supportedProcess?(0,A.jsxs)("div",{className:"fmold-fit-meta",children:[i.materialDisplay?"材料 "+i.materialDisplay:"",i.productTypeLabel?" · 产品类型 "+i.productTypeLabel:"",i.supportedProcess?" · 适用工艺 "+i.supportedProcess:""]}):null,s.length>0?(0,A.jsxs)("ul",{className:"fmold-fit-list",children:[s.map((r,a)=>(0,A.jsxs)("li",{className:"fmold-fit-item",children:[(0,A.jsxs)("b",{children:[r.hard?"硬性限制":"注意","："]}),r.title,r.detail?" — "+r.detail:""]},(r.code||"fit")+"-"+a)),n.length>s.length?(0,A.jsxs)("li",{className:"fmold-fit-item",children:["另有 ",n.length-s.length," 条注意项，详见报告「工艺可行性」章节。"]}):null]}):null,i.alternatives.length>0?(0,A.jsxs)("div",{className:"fmold-fit-alt",children:["替代工艺：",i.alternatives.join("、")]}):null,i.disclaimer?(0,A.jsx)("div",{className:"fmold-fit-disclaimer",children:i.disclaimer}):null]})}function c_(i){return!Array.isArray(i)||i.length<3?"—":ct(i[0],1)+" × "+ct(i[1],1)+" × "+ct(i[2],1)+" mm"}function h_(i){let t=i.stats,e=i.warnings.length;return t.riskHigh>0?{className:"is-warn",text:"含 "+t.riskHigh+" 项高风险"}:e>0?{className:"is-warn",text:e+" 条注意事项"}:t.meshErrors>0?{className:"is-warn",text:"部分零件缺网格"}:{className:"is-ready",text:"方案就绪"}}function u_(i){return i==="ok"?"is-ready":i==="warn"?"is-warn":"is-err"}function d_({scene:i}){let t=i.summary,e=i.design,n=h_(i),s=i.processFit,r=s?Ls[s.verdict]:null;return(0,A.jsxs)("header",{className:"fmold-head",children:[(0,A.jsx)("span",{className:"fmold-emblem","aria-hidden":"true",children:(0,A.jsx)(rn,{name:"mold",size:17})}),(0,A.jsxs)("div",{className:"fmold-head-main",children:[(0,A.jsxs)("div",{className:"fmold-title-row",children:[(0,A.jsx)("h2",{className:"fmold-name",title:i.name,children:i.name}),(0,A.jsx)("span",{className:"fmold-head-brand",children:"注塑模具工程"}),i.version?(0,A.jsxs)("span",{className:"fmold-badge is-accent",children:["v",i.version]}):null]}),(0,A.jsxs)("div",{className:"fmold-meta",children:[(0,A.jsxs)("span",{className:"fmold-meta-item",children:[(0,A.jsx)(rn,{name:"material",size:12}),t.material||"材质未知"]}),(0,A.jsx)("span",{className:"fmold-meta-sep"}),(0,A.jsxs)("span",{className:"fmold-meta-item",children:[(0,A.jsx)(rn,{name:"layers",size:12}),e.cavity.count||1," 腔"]}),(0,A.jsx)("span",{className:"fmold-meta-sep"}),(0,A.jsxs)("span",{className:"fmold-meta-item is-secondary",children:[(0,A.jsx)(rn,{name:"cube",size:12}),e.moldBase.code||e.moldBase.seriesName||"模架待定"]}),(0,A.jsx)("span",{className:"fmold-meta-sep is-secondary"}),(0,A.jsxs)("span",{className:"fmold-meta-item is-secondary",children:[(0,A.jsx)(rn,{name:"clock",size:12}),oh(i.generatedAt)]})]})]}),(0,A.jsxs)("div",{className:"fmold-head-side",children:[r?(0,A.jsxs)("span",{className:"fmold-status "+u_(r.tone),title:"工艺可行性："+r.label+(s.summary?"。"+s.summary:""),"data-process-fit":s.verdict,children:[(0,A.jsx)("span",{className:"fmold-status-dot"}),r.short]}):null,(0,A.jsx)("span",{className:"fmold-status is-idle",title:"方案文件已包含全部数据，可离线查看",children:"离线预览"}),(0,A.jsxs)("span",{className:"fmold-status "+n.className,children:[(0,A.jsx)("span",{className:"fmold-status-dot"}),n.text]})]})]})}function f_({tab:i,onChange:t,scene:e}){let n=e.stats,s={"3d":n.renderableParts,"2d":n.drawingCount,manufacturing:n.manufacturingAvailable?n.manufacturingPairs>0?n.manufacturingPairs:n.manufacturingParts:void 0,bom:n.bomCount,process:n.processCount,risks:n.riskCount};return(0,A.jsxs)("nav",{className:"fmold-tabs",children:[(0,A.jsx)("div",{className:"fmold-tabgroup",role:"tablist","aria-label":"模具方案页签",children:o_.map(r=>{let a=s[r.id],o=r.id==="risks"&&n.riskHigh>0||r.id==="manufacturing"&&n.manufacturingUnexpected>0;return(0,A.jsxs)("button",{type:"button",role:"tab","aria-selected":i===r.id,className:"fmold-tab"+(i===r.id?" is-active":"")+(o?" is-alert":""),onClick:()=>t(r.id),children:[(0,A.jsx)(rn,{name:r.icon,size:13}),(0,A.jsx)("span",{children:r.label}),a!==void 0?(0,A.jsx)("span",{className:"fmold-tab-count",children:a}):null]},r.id)})}),(0,A.jsxs)("span",{className:"fmold-tabs-note",children:[(0,A.jsx)(rn,{name:"info",size:11}),"只读模具方案"]})]})}function p_({scene:i}){let t=i.summary,e=i.product,n=i.design,s=n.moldBase,r=n.cavity,a=n.gating,o=n.cooling,l=n.ejection,c=n.machine,h=i.cost,u=i.stats,d=t.leadTimeDays||h.terms&&h.terms.deliveryDays||0,m=t.totalCny||h.totalCny,g=l.pinSummary||{},x=Number(g.count)||l.pins.length,f=nh(a.type),p=a.gate&&(a.gate.kind||a.gate.location)?String(a.gate.kind||a.gate.location):a.runner&&a.runner.diameterMm>0?"主流道 Φ"+ct(a.runner.diameterMm,1)+" mm":"浇注系统待定";return(0,A.jsxs)("div",{children:[t.headline?(0,A.jsxs)("div",{className:"fmold-headline",children:[(0,A.jsx)(rn,{name:"check",size:13}),(0,A.jsx)("span",{children:t.headline})]}):null,(0,A.jsx)(l_,{fit:i.processFit}),(0,A.jsxs)("div",{className:"fmold-cards",style:{marginBottom:12},children:[(0,A.jsxs)("div",{className:"fmold-stat",children:[(0,A.jsx)("span",{className:"fmold-stat-label",children:"型腔数量"}),(0,A.jsxs)("span",{className:"fmold-stat-value is-accent",children:[ct(r.count||1,0)," 腔"]}),(0,A.jsxs)("span",{className:"fmold-stat-sub",children:["排布 ",r.layout||"1x1"]})]}),(0,A.jsxs)("div",{className:"fmold-stat",children:[(0,A.jsx)("span",{className:"fmold-stat-label",children:"模架"}),(0,A.jsx)("span",{className:"fmold-stat-value",children:s.code||s.seriesName||"—"}),(0,A.jsx)("span",{className:"fmold-stat-sub",children:s.wMm>0?s.wMm+" × "+s.lMm+" × "+s.heightMm+" mm":s.seriesName||"尺寸待定"})]}),(0,A.jsxs)("div",{className:"fmold-stat",children:[(0,A.jsx)("span",{className:"fmold-stat-label",children:"浇注系统"}),(0,A.jsx)("span",{className:"fmold-stat-value",children:f}),(0,A.jsx)("span",{className:"fmold-stat-sub",title:p,children:p})]}),(0,A.jsxs)("div",{className:"fmold-stat",children:[(0,A.jsx)("span",{className:"fmold-stat-label",children:"模具交期"}),(0,A.jsx)("span",{className:"fmold-stat-value",children:Zn(d)}),(0,A.jsx)("span",{className:"fmold-stat-sub",children:"自设计启动起算"})]}),(0,A.jsxs)("div",{className:"fmold-stat",children:[(0,A.jsx)("span",{className:"fmold-stat-label",children:"模具总价"}),(0,A.jsx)("span",{className:"fmold-stat-value is-accent",children:Me(m)}),(0,A.jsx)("span",{className:"fmold-stat-sub",children:h.perCavityCny>0?"单腔 "+Me(h.perCavityCny):"参考估算"})]}),(0,A.jsxs)("div",{className:"fmold-stat",children:[(0,A.jsx)("span",{className:"fmold-stat-label",children:"DFM 风险"}),(0,A.jsxs)("span",{className:"fmold-stat-value",children:[ct(u.riskCount,0)," 项"]}),(0,A.jsxs)("span",{className:"fmold-stat-sub",children:["高 ",u.riskHigh," · 中 ",u.riskMedium," · 低 ",u.riskLow]})]})]}),(0,A.jsxs)("div",{className:"fmold-overview-cols",style:{marginBottom:12},children:[(0,A.jsxs)("div",{className:"fmold-section",style:{marginBottom:0},children:[(0,A.jsx)(Wi,{title:"产品参数",sub:e.material||t.material||""}),(0,A.jsx)("div",{className:"fmold-card fmold-card-pad",children:(0,A.jsxs)("div",{className:"fmold-kv",children:[(0,A.jsx)(sn,{label:"外形尺寸",value:c_(e.bboxMm)}),(0,A.jsx)(sn,{label:"体积",value:e.volumeCm3>0?ct(e.volumeCm3,2)+" cm³":"—"}),(0,A.jsx)(sn,{label:"单件重量",value:e.weightG>0?ct(e.weightG,1)+" g":"—"}),(0,A.jsx)(sn,{label:"投影面积",value:e.projectedAreaCm2>0?ct(e.projectedAreaCm2,1)+" cm²":"—"}),(0,A.jsx)(sn,{label:"壁厚",value:e.wallThicknessMm>0?ui(e.wallThicknessMm,2):"—"}),(0,A.jsx)(sn,{label:"最小拔模角",value:e.draftMinDeg>0?ct(e.draftMinDeg,1)+"°":"—"}),(0,A.jsx)(sn,{label:"材质",value:e.material||t.material||"—"})]})})]}),(0,A.jsxs)("div",{className:"fmold-section",style:{marginBottom:0},children:[(0,A.jsx)(Wi,{title:"模具规格"}),(0,A.jsx)("div",{className:"fmold-card fmold-card-pad",children:(0,A.jsxs)("div",{className:"fmold-kv",children:[(0,A.jsx)(sn,{label:"模架型号",value:(s.seriesName||"")+(s.code?" "+s.code:"")||"—"}),(0,A.jsx)(sn,{label:"模板材料",value:s.material||"—"}),(0,A.jsx)(sn,{label:"模架重量",value:rh(s.weightKg)}),(0,A.jsx)(sn,{label:"镶件",value:n.inserts.length>0?n.inserts.length+" 件":"—"}),(0,A.jsx)(sn,{label:"顶出方式",value:(ih(l.type)||"—")+(x>0?" · "+x+" 支":"")}),(0,A.jsx)(sn,{label:"冷却",value:o.diameterMm>0?"Φ"+ct(o.diameterMm,1)+" mm · "+o.circuits.length+" 回路"+(o.totalLengthMm>0?" · "+ct(o.totalLengthMm,0)+" mm":""):"—"}),(0,A.jsx)(sn,{label:"滑块 / 斜顶",value:n.sliders.length>0?n.sliders.map(b=>sh(b.kind)).join("、"):"无"}),(0,A.jsx)(sn,{label:"注塑机",value:c.tonnageT>0?ct(c.tonnageT,0)+" T"+(c.modelHint?" · "+c.modelHint:""):"—"})]})})]})]}),(0,A.jsxs)("div",{className:"fmold-section",children:[(0,A.jsx)(Wi,{title:"关键规格",sub:n.keySpecs.length+" 条"}),(0,A.jsx)("div",{className:"fmold-card fmold-card-pad",children:n.keySpecs.length>0?(0,A.jsx)("ul",{className:"fmold-list",children:n.keySpecs.map((b,T)=>(0,A.jsx)("li",{className:"fmold-list-item",children:b},T))}):(0,A.jsx)("div",{className:"fmold-muted",children:"方案未提供关键规格。"})})]}),i.assumptions.length>0||i.boundaries.length>0?(0,A.jsxs)("div",{className:"fmold-overview-cols",children:[(0,A.jsxs)("div",{className:"fmold-section",style:{marginBottom:0},children:[(0,A.jsx)(Wi,{title:"假设",sub:i.assumptions.length+" 条"}),(0,A.jsx)("div",{className:"fmold-card fmold-card-pad",children:i.assumptions.length>0?(0,A.jsx)("ul",{className:"fmold-list",children:i.assumptions.map((b,T)=>(0,A.jsx)("li",{className:"fmold-list-item is-assume",children:b},T))}):(0,A.jsx)("div",{className:"fmold-muted",children:"方案未记录假设。"})})]}),(0,A.jsxs)("div",{className:"fmold-section",style:{marginBottom:0},children:[(0,A.jsx)(Wi,{title:"边界",sub:i.boundaries.length+" 条"}),(0,A.jsx)("div",{className:"fmold-card fmold-card-pad",children:i.boundaries.length>0?(0,A.jsx)("ul",{className:"fmold-list",children:i.boundaries.map((b,T)=>(0,A.jsx)("li",{className:"fmold-list-item is-bound",children:b},T))}):(0,A.jsx)("div",{className:"fmold-muted",children:"方案未记录能力边界。"})})]})]}):null,i.warnings.length>0?(0,A.jsxs)("div",{className:"fmold-section",style:{marginTop:12},children:[(0,A.jsx)(Wi,{title:"注意事项",sub:i.warnings.length+" 条"}),(0,A.jsx)("div",{style:{display:"flex",flexDirection:"column",gap:6},children:i.warnings.map((b,T)=>(0,A.jsxs)("div",{className:"fmold-note",children:[(0,A.jsx)(rn,{name:"alert",size:13}),(0,A.jsx)("span",{children:b})]},T))})]}):null,i.artifacts.length>0?(0,A.jsxs)("div",{className:"fmold-section",children:[(0,A.jsx)(Wi,{title:"交付文件",sub:i.artifacts.length+" 个"}),(0,A.jsx)("div",{className:"fmold-artifacts",children:i.artifacts.map(b=>(0,A.jsxs)("div",{className:"fmold-artifact",title:b.path,children:[(0,A.jsx)(rn,{name:"file",size:13}),(0,A.jsxs)("span",{className:"fmold-artifact-main",children:[(0,A.jsx)("span",{className:"fmold-artifact-label",children:b.label}),(0,A.jsx)("span",{className:"fmold-artifact-path",children:Xo(b.path)})]}),b.format?(0,A.jsx)("span",{className:"fmold-badge fmold-artifact-format",children:b.format.toUpperCase()}):null]},b.id+b.path))})]}):null]})}function m_({tab:i,scene:t,docPath:e=""}){switch(i){case"3d":return(0,A.jsx)("div",{className:"fmold-panel is-flush",children:(0,A.jsx)(ud,{scene:t,docPath:e})});case"2d":return(0,A.jsx)("div",{className:"fmold-panel is-flush",children:(0,A.jsx)(vd,{drawings:t.drawings})});case"manufacturing":return(0,A.jsx)("div",{className:"fmold-panel",children:(0,A.jsx)(Md,{scene:t})});case"bom":return(0,A.jsx)("div",{className:"fmold-panel",children:(0,A.jsx)(wd,{rows:t.bom})});case"process":return(0,A.jsx)("div",{className:"fmold-panel",children:(0,A.jsx)(Td,{route:t.process,leadTimeDays:t.summary.leadTimeDays||t.cost.terms.deliveryDays})});case"quote":return(0,A.jsx)("div",{className:"fmold-panel",children:(0,A.jsx)(Ed,{cost:t.cost})});case"risks":return(0,A.jsx)("div",{className:"fmold-panel is-plain",children:(0,A.jsx)(Ad,{risks:t.risks})});default:return(0,A.jsx)("div",{className:"fmold-panel",children:(0,A.jsx)(p_,{scene:t})})}}function Rd({title:i,meta:t,children:e}){return(0,A.jsxs)("div",{className:"fmold-root",children:[(0,A.jsxs)("header",{className:"fmold-head",children:[(0,A.jsx)("span",{className:"fmold-emblem","aria-hidden":"true",children:(0,A.jsx)(rn,{name:"mold",size:17})}),(0,A.jsxs)("div",{className:"fmold-head-main",children:[(0,A.jsxs)("div",{className:"fmold-title-row",children:[(0,A.jsx)("h2",{className:"fmold-name",children:i}),(0,A.jsx)("span",{className:"fmold-head-brand",children:"注塑模具工程"})]}),(0,A.jsx)("div",{className:"fmold-meta",children:(0,A.jsxs)("span",{className:"fmold-meta-item",children:[(0,A.jsx)(rn,{name:"alert",size:12}),t]})})]})]}),(0,A.jsx)("div",{className:"fmold-body",children:(0,A.jsx)("div",{className:"fmold-error-body",children:e})})]})}function g_({error:i,filePath:t,onRetry:e}){let n=i.code==="schema",s=n?"方案文件版本不兼容":"方案文件无法解析",r=n&&i.hint||i.message,a=n?"":i.hint;return(0,A.jsxs)("div",{className:"fmold-error-card",role:"alert",children:[(0,A.jsxs)("div",{className:"fmold-error-title",children:[(0,A.jsx)(rn,{name:"alert",size:15}),(0,A.jsx)("span",{children:s})]}),(0,A.jsx)("div",{className:"fmold-error-text",children:r}),a?(0,A.jsx)("div",{className:"fmold-error-hint",children:a}):null,(0,A.jsxs)("div",{className:"fmold-error-hint",children:["文件：",(0,A.jsx)("code",{children:Xo(t,"未知路径")})]}),(0,A.jsxs)("div",{className:"fmold-error-actions",children:[(0,A.jsxs)("button",{type:"button",className:"fmold-btn is-primary",onClick:e,children:[(0,A.jsx)(rn,{name:"refresh",size:12}),"重新解析"]}),(0,A.jsx)("span",{className:"fmold-muted",style:{fontSize:12},children:"若文件缺失，请在方案目录重新生成模具方案。"})]})]})}function v_(){return(0,A.jsxs)("div",{className:"fmold-empty",children:[(0,A.jsx)("div",{className:"fmold-empty-icon","aria-hidden":"true",children:(0,A.jsx)(rn,{name:"mold",size:18})}),(0,A.jsx)("div",{className:"fmold-empty-title",children:"未读取到方案内容"}),(0,A.jsx)("div",{className:"fmold-empty-desc",children:"无法读取模具方案内容；文件可能已被移动、超出预览大小上限，或不是注塑模具方案。"})]})}function Mc({document:i,context:t}){let[e,n]=(0,Sr.useState)("overview"),[s,r]=(0,Sr.useState)(0),a=i&&typeof i.content=="string"?i.content:"",o=i&&i.path||(t&&typeof t.path=="string"?t.path:""),l=(0,Sr.useMemo)(()=>{try{return{scene:$c(a)}}catch(h){return{error:h instanceof cn?h:new cn(h instanceof Error?h.message:String(h),"预览无法解析方案数据，请重新生成模具方案。","invalid")}}},[a,s]);if(l.error)return(0,A.jsx)(Rd,{title:"注塑模具方案",meta:"方案无法解析",children:(0,A.jsx)(g_,{error:l.error,filePath:o,onRetry:()=>r(h=>h+1)})});if(!l.scene)return(0,A.jsx)(Rd,{title:"注塑模具方案",meta:"方案内容为空",children:(0,A.jsx)(v_,{})});let c=l.scene;return(0,A.jsxs)("div",{className:"fmold-root","data-planb-plugin":"planb-injection-mold",children:[(0,A.jsx)(d_,{scene:c}),(0,A.jsx)(f_,{tab:e,onChange:n,scene:c}),(0,A.jsx)("div",{className:"fmold-body",children:(0,A.jsx)(m_,{tab:e,scene:c,docPath:o})})]})}var Pd=`/* 根容器 */
.fmold-root{
  --fmold-canvas:var(--bg);
  --fmold-panel:var(--surface);
  --fmold-focus:color-mix(in srgb,var(--accent) 46%,transparent);
  display:flex;flex-direction:column;height:100%;min-height:0;
  background:var(--fmold-canvas);color:var(--ink);
  font-family:var(--font-sans);font-size: 14px;line-height:1.5;
  container-type:inline-size;
}
.fmold-root *{box-sizing:border-box}
.fmold-root :where(button,select,input){font-family:inherit;font-size:inherit;color:inherit}
.fmold-root :where(button){background:none;border:0;padding:0;margin:0;cursor:pointer}
.fmold-root :where(button:disabled){cursor:not-allowed;opacity:.42}
.fmold-root :focus-visible{outline:none;box-shadow:0 0 0 2px var(--fmold-focus);border-radius: 8px}
.fmold-root ::selection{background:color-mix(in srgb,var(--accent) 22%,transparent)}
.fmold-root code,.fmold-mono{font-family:var(--font-mono)}
.fmold-muted{color:var(--ink-4)}
.fmold-tabular{font-variant-numeric:tabular-nums}

/* 顶部标题条 */
.fmold-head{display:flex;align-items:center;gap:10px;min-height:54px;padding:8px 14px;background:var(--fmold-panel);border-bottom:1px solid var(--line);flex:0 0 auto}
.fmold-emblem{display:flex;align-items:center;justify-content:center;width:32px;height:32px;flex:0 0 auto;border-radius: 10px;border:1px solid color-mix(in srgb,var(--accent) 30%,var(--line));background:linear-gradient(145deg,var(--accent-soft),color-mix(in srgb,var(--accent-soft) 42%,var(--surface)));color:var(--accent-strong)}
.fmold-head-main{min-width:0;flex:1;display:flex;flex-direction:column;gap:2px}
.fmold-title-row{display:flex;align-items:center;gap:8px;min-width:0}
.fmold-name{margin:0;font-size: 16px;font-weight: 600;letter-spacing:-.015em;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
.fmold-head-brand{display:inline-flex;align-items:center;height:18px;padding:0 6px;border-radius: 4px;border:1px solid var(--line);background:var(--surface-muted);color:var(--ink-3);font-size: 12px;white-space:nowrap;flex:0 0 auto}
.fmold-meta{display:flex;align-items:center;gap:10px;min-width:0;color:var(--ink-3);font-size: 12px;white-space:nowrap;overflow:hidden}
.fmold-meta-item{display:inline-flex;align-items:center;gap:4px;min-width:0}
.fmold-meta-item svg{flex:0 0 auto;color:var(--ink-4)}
.fmold-meta-sep{width:1px;height:9px;background:var(--line);flex:0 0 auto}
.fmold-head-side{display:flex;align-items:center;gap:6px;flex:0 0 auto}
.fmold-status{display:inline-flex;align-items:center;gap:5px;height:22px;padding:0 7px;border-radius: 8px;border:1px solid transparent;font-size: 12px;font-weight:600;white-space:nowrap;flex:0 0 auto}
.fmold-status-dot{width:5px;height:5px;border-radius:50%;background:currentColor;flex:0 0 auto}
.fmold-status.is-ready{color:var(--success);background:var(--success-soft);border-color:color-mix(in srgb,var(--success) 28%,transparent)}
.fmold-status.is-warn{color:var(--amber);background:var(--amber-soft);border-color:color-mix(in srgb,var(--amber) 28%,transparent)}
.fmold-status.is-err{color:var(--danger);background:var(--danger-soft);border-color:color-mix(in srgb,var(--danger) 28%,transparent)}
.fmold-status.is-idle{color:var(--ink-3);background:var(--surface-muted);border-color:var(--line)}

/* 页签 */
.fmold-tabs{display:flex;align-items:center;gap:12px;padding:0 12px;background:var(--fmold-panel);border-bottom:1px solid var(--line);flex:0 0 auto;min-height:37px}
.fmold-tabgroup{display:flex;align-items:stretch;gap:2px;min-width:0;overflow-x:auto;scrollbar-width:none;-webkit-mask-image:linear-gradient(to right,transparent 0,#000 18px,#000 calc(100% - 18px),transparent 100%);mask-image:linear-gradient(to right,transparent 0,#000 18px,#000 calc(100% - 18px),transparent 100%)}
.fmold-tabgroup::-webkit-scrollbar{display:none}
.fmold-tab{display:inline-flex;align-items:center;justify-content:center;gap:5px;height:36px;padding:0 8px;border-bottom:2px solid transparent;color:var(--ink-3);font-size: 14px;font-weight:500;white-space:nowrap;flex:0 0 auto;transition:color 120ms ease,border-color 120ms ease}
.fmold-tab:hover{color:var(--ink);border-bottom-color:var(--line-strong)}
.fmold-tab.is-active{color:var(--accent-strong);border-bottom-color:var(--accent)}
.fmold-tab-count{display:inline-flex;align-items:center;justify-content:center;min-width:16px;height:16px;padding:0 4px;border-radius: 4px;background:var(--surface-muted);color:var(--ink-4);font-size: 12px;font-weight:600}
.fmold-tab.is-active .fmold-tab-count{background:var(--accent-soft);color:var(--accent-strong)}
.fmold-tab.is-alert .fmold-tab-count{background:var(--danger-soft);color:var(--danger)}
.fmold-tabs-note{display:inline-flex;align-items:center;gap:4px;margin-left:auto;color:var(--ink-4);font-size: 12px;white-space:nowrap;min-width:0;overflow:hidden;text-overflow:ellipsis}

/* 内容区 */
.fmold-body{position:relative;flex:1;min-height:0;display:flex;flex-direction:column}
.fmold-panel{flex:1;min-height:0;overflow:auto;padding:14px 16px 26px}
.fmold-panel.is-flush{padding:0;overflow:hidden;display:flex;flex-direction:column}
.fmold-panel.is-plain{padding:0;overflow:auto;display:block}
.fmold-section{margin-bottom:14px}
.fmold-section:last-child{margin-bottom:0}
.fmold-section-head{display:flex;align-items:center;gap:8px;margin:0 0 8px;min-width:0}
.fmold-section-title{display:inline-flex;align-items:center;gap:6px;margin:0;font-size: 14px;font-weight: 600;color:var(--ink);white-space:nowrap}
.fmold-section-title::before{content:"";width:3px;height:11px;border-radius: 2px;background:var(--accent);flex:0 0 auto}
.fmold-section-sub{color:var(--ink-4);font-size: 12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
.fmold-section-side{margin-left:auto;display:inline-flex;align-items:center;gap:6px;flex:0 0 auto}
.fmold-card{border:1px solid var(--line);border-radius: 10px;background:var(--fmold-panel)}
.fmold-card-pad{padding:11px 13px}
.fmold-cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(148px,1fr));gap:8px}
.fmold-stat{display:flex;flex-direction:column;gap:3px;padding:9px 11px;border:1px solid var(--line);border-radius: 10px;background:var(--fmold-panel);min-width:0}
.fmold-stat-label{font-size: 12px;font-weight:600;color:var(--ink-4);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fmold-stat-value{font-size: 16px;font-weight: 600;letter-spacing:-.01em;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-variant-numeric:tabular-nums}
.fmold-stat-value.is-accent{color:var(--accent-strong)}
.fmold-stat-sub{font-size: 12px;color:var(--ink-4);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fmold-overview-cols{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:12px;align-items:start}
.fmold-headline{display:flex;align-items:flex-start;gap:8px;padding:9px 12px;border:1px solid color-mix(in srgb,var(--accent) 22%,var(--line));border-radius: 10px;background:var(--accent-soft);color:var(--accent-strong);font-size: 12px;line-height:1.55;margin-bottom:12px}
.fmold-headline svg{flex:0 0 auto;margin-top:1px}
.fmold-kv{display:grid;grid-template-columns:auto minmax(0,1fr);gap:0;font-size: 12px}
.fmold-kv-row{display:contents}
.fmold-kv-label{padding:4px 10px 4px 0;color:var(--ink-3);white-space:nowrap;border-bottom:1px dashed color-mix(in srgb,var(--line) 72%,transparent)}
.fmold-kv-value{padding:4px 0;color:var(--ink);text-align:right;font-variant-numeric:tabular-nums;border-bottom:1px dashed color-mix(in srgb,var(--line) 72%,transparent);overflow-wrap:anywhere}
.fmold-kv-row:last-child .fmold-kv-label,.fmold-kv-row:last-child .fmold-kv-value{border-bottom:0}
.fmold-chips{display:flex;align-items:center;flex-wrap:wrap;gap:5px}
.fmold-chip{display:inline-flex;align-items:center;justify-content:center;gap:4px;height:24px;padding:0 8px;border:1px solid var(--line);border-radius: 8px;background:var(--fmold-panel);color:var(--ink-3);font-size: 12px;font-weight:500;white-space:nowrap;transition:background-color 120ms ease,border-color 120ms ease,color 120ms ease}
.fmold-chip:hover:not(:disabled){border-color:var(--line-strong);background:var(--hover);color:var(--ink)}
.fmold-chip.is-on{border-color:color-mix(in srgb,var(--accent) 30%,var(--line));background:var(--accent-soft);color:var(--accent-strong)}
.fmold-chip.is-sm{height:21px;padding:0 6px;font-size: 12px}
.fmold-badge{display:inline-flex;align-items:center;gap:4px;height:19px;padding:0 6px;border-radius: 4px;border:1px solid var(--line);background:var(--surface-muted);color:var(--ink-3);font-size: 12px;font-weight:600;white-space:nowrap;flex:0 0 auto}
.fmold-badge.is-high{color:var(--danger);background:var(--danger-soft);border-color:color-mix(in srgb,var(--danger) 26%,transparent)}
.fmold-badge.is-medium{color:var(--amber);background:var(--amber-soft);border-color:color-mix(in srgb,var(--amber) 26%,transparent)}
.fmold-badge.is-low{color:var(--success);background:var(--success-soft);border-color:color-mix(in srgb,var(--success) 26%,transparent)}
.fmold-badge.is-accent{color:var(--accent-strong);background:var(--accent-soft);border-color:color-mix(in srgb,var(--accent) 26%,transparent)}
.fmold-list{display:flex;flex-direction:column;gap:5px;margin:0;padding:0;list-style:none}
.fmold-list-item{position:relative;padding-left:14px;font-size: 12px;line-height:1.55;color:var(--ink-2);overflow-wrap:anywhere}
.fmold-list-item::before{content:"";position:absolute;left:3px;top:.62em;width:4px;height:4px;border-radius:50%;background:var(--ink-4)}
.fmold-list-item.is-assume::before,.fmold-list-item.is-bound::before{background:var(--amber);border-radius: 1px;width:5px;height:2px;top:.86em}
.fmold-list-item.is-warn::before{background:var(--danger);border-radius: 1px;width:5px;height:2px;top:.86em}
.fmold-note{display:flex;align-items:flex-start;gap:6px;padding:7px 10px;border-radius: 8px;border:1px solid color-mix(in srgb,var(--amber) 24%,transparent);background:var(--amber-soft);color:var(--ink-2);font-size: 12px;line-height:1.55}
.fmold-note svg{flex:0 0 auto;margin-top:1px;color:var(--amber)}
.fmold-note.is-danger{border-color:color-mix(in srgb,var(--danger) 24%,transparent);background:var(--danger-soft)}
.fmold-note.is-danger svg{color:var(--danger)}
.fmold-artifacts{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:6px}
.fmold-artifact{display:flex;align-items:center;gap:8px;min-width:0;padding:6px 9px;border:1px solid var(--line);border-radius: 8px;background:var(--fmold-panel)}
.fmold-artifact-main{min-width:0;flex:1;display:flex;flex-direction:column;gap:1px}
.fmold-artifact-label{font-size: 12px;font-weight:600;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fmold-artifact-path{font-family:var(--font-mono);font-size: 12px;color:var(--ink-4);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fmold-artifact-format{flex:0 0 auto}

/* 空状态 / 错误状态 */
.fmold-empty{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;min-height:180px;padding:26px 20px;text-align:center;color:var(--ink-3)}
.fmold-empty-icon{display:flex;align-items:center;justify-content:center;width:38px;height:38px;border-radius: 10px;border:1px solid var(--line);background:var(--surface-muted);color:var(--ink-4)}
.fmold-empty-title{font-size: 14px;font-weight: 600;color:var(--ink-2)}
.fmold-empty-desc{max-width:420px;font-size: 12px;line-height:1.6;color:var(--ink-4);overflow-wrap:anywhere}
.fmold-error-body{flex:1;min-height:0;display:flex;align-items:center;justify-content:center;padding:24px;overflow:auto}
.fmold-error-card{width:100%;max-width:540px;border:1px solid var(--line);border-radius: 14px;background:var(--fmold-panel);box-shadow:var(--shadow-sm);padding:18px 20px}
.fmold-error-title{display:flex;align-items:center;gap:7px;font-size: 14px;font-weight: 600;color:var(--danger)}
.fmold-error-text{margin-top:8px;font-size: 12px;line-height:1.6;color:var(--ink-3);overflow-wrap:anywhere}
.fmold-error-hint{margin-top:6px;font-size: 12px;line-height:1.6;color:var(--ink-2);overflow-wrap:anywhere}
.fmold-error-actions{display:flex;align-items:center;gap:6px;margin-top:14px;flex-wrap:wrap}
.fmold-btn{display:inline-flex;align-items:center;justify-content:center;gap:5px;height:28px;padding:0 10px;border:1px solid var(--line);border-radius: 8px;background:var(--fmold-panel);color:var(--ink-2);font-size: 12px;font-weight:600;white-space:nowrap;transition:background-color 120ms ease,border-color 120ms ease,color 120ms ease}
.fmold-btn:hover:not(:disabled){border-color:var(--line-strong);background:var(--hover);color:var(--ink)}
.fmold-btn.is-primary{border-color:transparent;background:var(--accent);color:var(--accent-ink)}
.fmold-btn.is-primary:hover:not(:disabled){background:var(--accent-strong)}
.fmold-btn.is-sm{height:24px;padding:0 7px;font-size: 12px;border-radius: 8px}
.fmold-icon-btn{display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;border-radius: 8px;color:var(--ink-4);transition:background-color 120ms ease,color 120ms ease;flex:0 0 auto}
.fmold-icon-btn:hover:not(:disabled){background:var(--hover);color:var(--ink)}
.fmold-icon-btn.is-on{color:var(--accent-strong);background:var(--accent-soft)}
.fmold-icon-btn.is-danger:hover:not(:disabled){color:var(--danger);background:var(--danger-soft)}

/* 3D 视图 */
.fmold-viewer{flex:1;min-height:0;display:grid;grid-template-columns:minmax(0,1fr) 262px;overflow:hidden}
.fmold-native3d{display:flex;flex-direction:column;height:100%;min-height:0;background:var(--surface)}
.fmold-loading{display:flex;flex:1;flex-direction:column;align-items:center;justify-content:center;gap:8px;min-height:160px;padding:24px;color:var(--ink-4);font-size: 12px}
.fmold-spinner{width:16px;height:16px;border-radius:50%;border:2px solid var(--line);border-top-color:var(--accent);animation:fmold-spin 720ms linear infinite}
@keyframes fmold-spin{to{transform:rotate(360deg)}}
.fmold-native3d-main{display:flex;flex:1;min-height:0;min-width:0}
.fmold-native3d-stage{display:flex;flex-direction:column;flex:1;min-width:0;min-height:0}
.fmold-native3d-side{display:flex;flex-direction:column;flex:0 0 210px;min-height:0;border-left:1px solid var(--line);background:var(--surface-muted)}
.fmold-native3d-side-head{display:flex;align-items:center;gap:8px;flex:0 0 auto;min-height:34px;padding:6px 10px;border-bottom:1px solid var(--line);font-size: 12px;font-weight:600;color:var(--ink)}
.fmold-native3d-side-head b{margin-left:auto;font-weight:600;color:var(--ink-3);font-variant-numeric:tabular-nums}
.fmold-native3d-side-list{flex:1;min-height:0;overflow:auto;padding:3px 0}
.fmold-native3d-part{display:flex;align-items:center;gap:6px;min-height:23px;padding:2px 9px;font-size: 12px;color:var(--ink-2)}
.fmold-native3d-part:hover{background:var(--hover)}
.fmold-native3d-part-dot{width:7px;height:7px;border-radius: 2px;flex:0 0 auto}
.fmold-native3d-part-name{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.fmold-native3d-part-cat{margin-left:auto;flex:0 0 auto;color:var(--ink-4);font-size: 12px}
.fmold-native3d-part-actions{display:flex;gap:2px;margin-left:auto;flex:0 0 auto}
.fmold-native3d-part-actions button{width:20px;height:18px;border:1px solid transparent;border-radius: 4px;background:transparent;color:var(--ink-4);font-size: 12px;line-height:1;cursor:pointer}
.fmold-native3d-part-actions button:hover{border-color:var(--line);background:var(--surface);color:var(--ink-2)}
.fmold-native3d-part.is-hidden{opacity:.42}
.fmold-native3d-part.is-isolated{background:var(--accent-soft)}
.fmold-native3d-part.is-isolated .fmold-native3d-part-name{color:var(--accent-strong)}
.fmold-native3d-bar{display:flex;align-items:center;gap:8px;flex:0 0 auto;min-height:32px;padding:5px 10px;border-bottom:1px solid var(--line);background:var(--surface-muted);font-size: 12px;color:var(--ink-2)}
.fmold-native3d-toolbar{display:flex;align-items:center;gap:5px;flex-wrap:wrap;flex:0 0 auto;min-height:34px;padding:5px 10px;border-bottom:1px solid var(--line);background:var(--surface-muted);font-size: 12px;color:var(--ink-2)}
.fmold-native3d-sep{width:1px;height:16px;background:var(--line);margin:0 2px}
.fmold-native3d-explode{display:flex;align-items:center;gap:5px;margin-left:auto;color:var(--ink-3);font-size: 12px;white-space:nowrap}
.fmold-native3d-explode input{width:90px;accent-color:var(--accent)}
.fmold-native3d-explode b{min-width:28px;color:var(--ink-2);font-weight:600;font-variant-numeric:tabular-nums}
.fmold-native3d-action.is-active{background:var(--accent-soft);border-color:color-mix(in srgb,var(--accent) 40%,transparent);color:var(--accent-strong)}
.fmold-native3d-title{font-weight:600;color:var(--ink)}
.fmold-native3d-action{margin-left:auto;height:23px;padding:0 9px;border:1px solid var(--line-strong);border-radius: 8px;background:transparent;color:var(--accent-strong);font-size: 12px;white-space:nowrap;cursor:pointer}
.fmold-native3d-action:hover{background:var(--accent-soft)}
.fmold-native3d-error{color:var(--danger);font-size: 12px;overflow-wrap:anywhere}
.fmold-native3d-body{display:flex;flex:1;min-height:0;overflow:hidden}
.fmold-native3d-body>div{width:100%;height:100%;min-height:0}
.fmold-viewer-stage{position:relative;display:flex;flex-direction:column;min-width:0;min-height:0;background:var(--surface-muted)}
.fmold-viewer-toolbar{display:flex;align-items:center;gap:7px;flex-wrap:wrap;padding:6px 10px;background:var(--fmold-panel);border-bottom:1px solid var(--line);flex:0 0 auto;min-height:38px;z-index:2}
.fmold-field{display:inline-flex;align-items:center;gap:5px;min-width:0;flex:0 1 auto}
.fmold-field-label{font-size: 12px;font-weight:600;color:var(--ink-4);white-space:nowrap}
.fmold-slider{width:96px;height:16px;accent-color:var(--accent);cursor:pointer;flex:0 1 auto;min-width:64px}
.fmold-field-value{min-width:34px;font-family:var(--font-mono);font-size: 12px;color:var(--ink-3);font-variant-numeric:tabular-nums;text-align:right}
.fmold-toolbar-spacer{flex:1 1 8px;min-width:2px}
.fmold-opening-warning{flex:0 0 auto;max-height:5.5em;overflow:auto;overflow-wrap:anywhere;padding:6px 10px;border-bottom:1px solid var(--line);background:var(--warning-soft);color:var(--ink-2);font-size:12px;line-height:1.5}
.fmold-opening-warning strong{margin-right:8px;font-weight:600;color:var(--warning-strong)}
.fmold-viewer-host{position:relative;flex:1;min-height:0;overflow:hidden}
.fmold-canvas{display:block;width:100%;height:100%}
.fmold-canvas-overlay{position:absolute;left:10px;top:10px;display:flex;align-items:center;flex-wrap:wrap;gap:5px;pointer-events:none;z-index:1;max-width:calc(100% - 20px)}
.fmold-canvas-chip{display:inline-flex;align-items:center;gap:4px;height:21px;padding:0 7px;border-radius: 8px;border:1px solid color-mix(in srgb,var(--line) 86%,transparent);background:color-mix(in srgb,var(--fmold-panel) 88%,transparent);color:var(--ink-2);font-size: 12px;font-weight:500;white-space:nowrap;box-shadow:var(--shadow-sm)}
.fmold-canvas-chip.is-accent{color:var(--accent-strong);border-color:color-mix(in srgb,var(--accent) 26%,transparent)}
.fmold-canvas-chip[title]{pointer-events:auto;cursor:help}
.fmold-canvas-chip.is-warn{color:var(--amber);border-color:color-mix(in srgb,var(--amber) 30%,transparent);background:var(--amber-soft)}
.fmold-canvas-hint{position:absolute;right:10px;bottom:8px;color:var(--ink-4);font-size: 12px;pointer-events:none;z-index:1;text-shadow:0 1px 0 var(--surface)}
.fmold-canvas-fallback{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;padding:24px;text-align:center;background:var(--surface-muted);z-index:2}
.fmold-canvas-fallback-title{display:flex;align-items:center;gap:6px;font-size: 14px;font-weight: 600;color:var(--ink-2)}
.fmold-canvas-fallback-desc{max-width:400px;font-size: 12px;line-height:1.6;color:var(--ink-4);overflow-wrap:anywhere}
.fmold-parts{display:flex;flex-direction:column;min-height:0;min-width:0;background:var(--fmold-panel);border-left:1px solid var(--line)}
.fmold-parts-head{display:flex;align-items:center;gap:6px;padding:8px 10px;border-bottom:1px solid var(--line);flex:0 0 auto;min-height:34px}
.fmold-parts-title{font-size: 12px;font-weight: 600;color:var(--ink-2);white-space:nowrap}
.fmold-parts-actions{margin-left:auto;display:inline-flex;align-items:center;gap:2px;flex:0 0 auto}
.fmold-parts-list{flex:1;min-height:0;overflow:auto;padding:3px 0}
.fmold-part-row{display:flex;align-items:center;gap:6px;padding:4px 9px 4px 10px;border-bottom:1px solid color-mix(in srgb,var(--line) 56%,transparent);min-width:0;transition:background-color 120ms ease}
.fmold-part-row:hover{background:var(--hover)}
.fmold-part-row.is-hidden .fmold-part-main{opacity:.45}
.fmold-part-row.is-isolated{background:var(--accent-soft)}
/* 定位产品时高亮产品行，与画布自发光强调同语义。 */
.fmold-part-row.is-product{background:color-mix(in srgb,var(--amber) 10%,transparent)}
.fmold-part-row.is-product .fmold-part-swatch{box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--amber) 55%,transparent)}
.fmold-part-swatch{width:9px;height:9px;border-radius: 2px;flex:0 0 auto;box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--ink) 16%,transparent)}
.fmold-part-main{min-width:0;flex:1;display:flex;flex-direction:column;gap:0}
.fmold-part-name{font-size: 12px;font-weight:500;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fmold-part-cat{font-size: 12px;color:var(--ink-4);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fmold-part-actions{display:inline-flex;align-items:center;gap:1px;flex:0 0 auto;opacity:.72;transition:opacity 120ms ease}
.fmold-part-row:hover .fmold-part-actions,.fmold-part-row.is-isolated .fmold-part-actions{opacity:1}

/* 2D 图纸 */
.fmold-drawing{flex:1;min-height:0;display:flex;flex-direction:column;overflow:hidden}
.fmold-drawing-toolbar{display:flex;align-items:center;gap:7px;flex-wrap:wrap;padding:7px 12px;background:var(--fmold-panel);border-bottom:1px solid var(--line);flex:0 0 auto;min-height:40px}
.fmold-select{height:28px;max-width:260px;min-width:0;padding:0 24px 0 8px;border:1px solid var(--line);border-radius: 8px;background:var(--fmold-panel);color:var(--ink-2);font-size: 12px;appearance:none;background-image:linear-gradient(45deg,transparent 50%,var(--ink-4) 50%),linear-gradient(135deg,var(--ink-4) 50%,transparent 50%);background-position:calc(100% - 13px) 12px,calc(100% - 9px) 12px;background-size:4px 4px,4px 4px;background-repeat:no-repeat;transition:border-color 120ms ease,background-color 120ms ease}
.fmold-select:hover:not(:disabled){border-color:var(--line-strong);background-color:var(--hover)}
.fmold-select:disabled{opacity:.5}
.fmold-drawing-meta{display:inline-flex;align-items:center;gap:8px;min-width:0;color:var(--ink-4);font-size: 12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fmold-zoom{display:inline-flex;align-items:center;height:28px;border:1px solid var(--line);border-radius: 8px;background:var(--fmold-panel);overflow:hidden;flex:0 0 auto}
.fmold-zoom .fmold-icon-btn{width:26px;height:27px;border-radius:0}
.fmold-zoom .fmold-icon-btn + .fmold-icon-btn,.fmold-zoom-value + .fmold-icon-btn{border-left:1px solid var(--line)}
.fmold-zoom-value{display:inline-flex;align-items:center;justify-content:center;min-width:48px;height:27px;padding:0 6px;color:var(--ink-2);font-family:var(--font-mono);font-size: 12px;font-variant-numeric:tabular-nums;white-space:nowrap}
.fmold-drawing-stage{flex:1;min-height:0;overflow:auto;padding:16px;display:flex;align-items:flex-start;justify-content:center;background:var(--fmold-canvas)}
.fmold-drawing-sheet{flex:0 0 auto;min-width:280px;background:#ffffff;border:1px solid var(--line-strong);border-radius: 3px;box-shadow:var(--shadow-md);overflow:hidden;transition:width 160ms cubic-bezier(.2,.7,.2,1)}
.fmold-drawing-sheet svg{display:block;width:100%;height:auto}
.fmold-drawing-note{display:flex;align-items:center;justify-content:center;padding:3px 8px;background:#ffffff;border-top:1px solid color-mix(in srgb,var(--line) 70%,transparent);color:#5b6573;font-size: 12px}

/* 表格 */
.fmold-table-toolbar{display:flex;align-items:center;gap:6px;flex-wrap:wrap;padding:7px 12px;background:var(--fmold-panel);border-bottom:1px solid var(--line);flex:0 0 auto;min-height:40px}
.fmold-process-toolbar{margin:0 0 10px;border:1px solid var(--line);border-radius: 10px;padding:8px 12px;background:var(--fmold-panel)}
.fmold-table-scroll{overflow:auto;min-width:0}
.fmold-table{width:100%;border-collapse:collapse;font-size: 12px;font-variant-numeric:tabular-nums}
.fmold-table th{position:sticky;top:0;z-index:1;padding:6px 9px;border-bottom:1px solid var(--line);background:var(--surface-muted);color:var(--ink-3);font-size: 12px;font-weight: 600;text-align:left;white-space:nowrap}
.fmold-table td{padding:5px 9px;border-bottom:1px solid color-mix(in srgb,var(--line) 62%,transparent);color:var(--ink-2);vertical-align:top;line-height:1.5}
.fmold-table tbody tr:hover td{background:var(--hover)}
.fmold-table .is-num{text-align:right;white-space:nowrap}
.fmold-table .is-mono{font-family:var(--font-mono);font-size: 12px}
.fmold-table .is-strong{color:var(--ink);font-weight:600}
.fmold-table-foot{display:flex;align-items:center;justify-content:flex-end;gap:16px;padding:8px 12px;border-top:1px solid var(--line);background:var(--surface-muted);font-size: 12px;color:var(--ink-3);flex-wrap:wrap}
.fmold-table-foot strong{color:var(--ink);font-weight: 600;font-variant-numeric:tabular-nums}
.fmold-stage-group{border:1px solid var(--line);border-radius: 10px;background:var(--fmold-panel);overflow:hidden;margin-bottom:9px}
.fmold-stage-head{display:flex;align-items:center;gap:8px;padding:7px 11px;background:var(--surface-muted);border-bottom:1px solid var(--line);min-width:0;flex-wrap:wrap}
.fmold-stage-name{display:inline-flex;align-items:center;gap:6px;font-size: 12px;font-weight: 600;color:var(--ink)}
.fmold-stage-index{display:inline-flex;align-items:center;justify-content:center;min-width:17px;height:17px;padding:0 4px;border-radius: 4px;background:var(--accent-soft);color:var(--accent-strong);font-size: 12px;font-weight: 600}
.fmold-stage-meta{margin-left:auto;display:inline-flex;align-items:center;gap:10px;color:var(--ink-4);font-size: 12px;white-space:nowrap;font-variant-numeric:tabular-nums}
.fmold-tag{display:inline-flex;align-items:center;height:17px;padding:0 5px;border-radius: 3px;background:var(--surface-muted);border:1px solid var(--line);color:var(--ink-3);font-size: 12px;font-weight:500;white-space:nowrap}
.fmold-table-empty{padding:8px 12px;color:var(--ink-4);font-size: 12px}

/* 报价 */
.fmold-quote-summary{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:8px;margin-bottom:12px}
.fmold-quote-total{display:flex;flex-direction:column;gap:2px;padding:10px 12px;border:1px solid color-mix(in srgb,var(--accent) 26%,var(--line));border-radius: 10px;background:var(--accent-soft);min-width:0}
.fmold-quote-total-label{font-size: 12px;font-weight:600;color:var(--accent-strong)}
.fmold-quote-total-value{font-size: 20px;font-weight: 600;letter-spacing:-.02em;color:var(--accent-strong);font-variant-numeric:tabular-nums;white-space:nowrap}
.fmold-quote-total-sub{font-size: 12px;color:var(--ink-3)}
.fmold-group-row{display:grid;grid-template-columns:minmax(90px,150px) minmax(0,1fr) 92px 48px;align-items:center;gap:10px;padding:4px 0}
.fmold-group-name{font-size: 12px;color:var(--ink-2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fmold-bar-track{height:6px;border-radius: 999px;background:var(--surface-muted);overflow:hidden;min-width:40px}
.fmold-bar-fill{display:block;height:100%;border-radius: 999px;background:var(--accent);transition:width 180ms cubic-bezier(.2,.7,.2,1)}
.fmold-group-amount{font-size: 12px;color:var(--ink);text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}
.fmold-group-share{font-size: 12px;color:var(--ink-4);text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}
.fmold-quote-block{margin-bottom:14px}
.fmold-quote-block:last-child{margin-bottom:0}
.fmold-quote-cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px}
.fmold-terms{display:grid;grid-template-columns:auto minmax(0,1fr);gap:4px 12px;font-size: 12px;line-height:1.55}
.fmold-terms-label{color:var(--ink-4);white-space:nowrap}
.fmold-terms-value{color:var(--ink-2);overflow-wrap:anywhere}
.fmold-sensitivity-scroll{overflow-x:auto}
.fmold-sensitivity td.is-best{color:var(--accent-strong);font-weight: 600;background:var(--accent-soft)}

/* 风险 */
.fmold-risk-counts{display:inline-flex;align-items:center;gap:5px;flex-wrap:wrap}
.fmold-risk-list{display:flex;flex-direction:column;gap:8px}
.fmold-risk{border:1px solid var(--line);border-left:3px solid var(--ink-4);border-radius: 10px;background:var(--fmold-panel);padding:9px 12px;min-width:0}
.fmold-risk.is-high{border-left-color:var(--danger)}
.fmold-risk.is-medium{border-left-color:var(--amber)}
.fmold-risk.is-low{border-left-color:var(--success)}
.fmold-risk-head{display:flex;align-items:center;gap:7px;min-width:0;flex-wrap:wrap}
.fmold-risk-title{font-size: 14px;font-weight: 600;color:var(--ink);min-width:0;overflow-wrap:anywhere}
.fmold-risk-code{margin-left:auto;font-family:var(--font-mono);font-size: 12px;color:var(--ink-4);white-space:nowrap;flex:0 0 auto}
.fmold-risk-detail{margin-top:5px;font-size: 12px;line-height:1.6;color:var(--ink-2);overflow-wrap:anywhere}
.fmold-risk-suggestion{margin-top:6px;padding:6px 9px;border-radius: 8px;background:var(--surface-muted);font-size: 12px;line-height:1.6;color:var(--ink-3);overflow-wrap:anywhere}
.fmold-risk-suggestion b{color:var(--ink-2);font-weight:600}

/* 制造页：加工摘要、耗时、干涉检查 */
.fmold-mfg{display:flex;flex-direction:column;min-width:0}
.fmold-mfg-banner{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px;padding:7px 10px;border:1px solid var(--line);border-radius: 10px;background:var(--surface-muted);font-size: 12px;color:var(--ink-3)}
.fmold-mfg-banner-text{min-width:0;overflow-wrap:anywhere}
.fmold-mfg-banner-summary{margin-left:auto;color:var(--ink-4);font-size: 12px;white-space:nowrap}
.fmold-mfg-cards{margin-bottom:12px}
.fmold-mfg-cols{margin-bottom:14px;align-items:stretch}
.fmold-stat-value.is-bad{color:var(--danger)}
.fmold-mfg-timing{display:flex;flex-direction:column;gap:6px}
.fmold-mfg-timing-row{display:flex;align-items:baseline;justify-content:space-between;gap:10px;font-size: 12px}
.fmold-mfg-timing-label{color:var(--ink-3)}
.fmold-mfg-timing-value{font-weight: 600;color:var(--ink);font-variant-numeric:tabular-nums}
.fmold-mfg-timing-total{display:flex;align-items:baseline;justify-content:space-between;margin-top:2px;padding-top:6px;border-top:1px dashed var(--line);font-size: 12px;color:var(--ink-3)}
.fmold-mfg-timing-total b{color:var(--ink-2);font-weight: 600;font-variant-numeric:tabular-nums}
.fmold-mfg-breakdown{display:flex;flex-wrap:wrap;gap:4px}
.fmold-mfg-chip{display:inline-flex;align-items:center;gap:5px;height:20px;padding:0 6px;border-radius: 4px;border:1px solid var(--line);background:var(--surface-muted);color:var(--ink-4);font-size: 12px;white-space:nowrap;max-width:100%;overflow:hidden;text-overflow:ellipsis}
.fmold-mfg-chip b{color:var(--ink-2);font-weight: 600;font-variant-numeric:tabular-nums}
.fmold-mfg-drawings{display:flex;flex-wrap:wrap;gap:4px;margin-top:8px}
.fmold-mfg-drawings .fmold-tag{max-width:100%;overflow:hidden;text-overflow:ellipsis}

/* 工艺可行性判定 */
.fmold-fit{display:flex;flex-direction:column;gap:6px;margin-bottom:12px;padding:10px 12px;border:1px solid color-mix(in srgb,var(--accent) 20%,var(--line));border-left:3px solid var(--accent);border-radius: 10px;background:var(--accent-soft);min-width:0}
.fmold-fit.is-warn{border-color:color-mix(in srgb,var(--amber) 26%,var(--line));border-left-color:var(--amber);background:color-mix(in srgb,var(--amber-soft) 62%,var(--surface))}
.fmold-fit.is-bad{border-color:color-mix(in srgb,var(--danger) 26%,var(--line));border-left-color:var(--danger);background:color-mix(in srgb,var(--danger-soft) 62%,var(--surface))}
.fmold-fit-head{display:flex;align-items:center;gap:7px;flex-wrap:wrap;min-width:0}
.fmold-fit-title{min-width:0;flex:1;font-size: 12px;font-weight:600;color:var(--ink);overflow-wrap:anywhere}
.fmold-fit-confidence{flex:0 0 auto;font-size: 12px;color:var(--ink-3);white-space:nowrap}
.fmold-fit-meta{font-size: 12px;color:var(--ink-3);overflow-wrap:anywhere}
.fmold-fit-list{display:flex;flex-direction:column;gap:3px;margin:0;padding:0;list-style:none}
.fmold-fit-item{position:relative;padding-left:12px;font-size: 12px;line-height:1.55;color:var(--ink-2);overflow-wrap:anywhere}
.fmold-fit-item::before{content:"";position:absolute;left:2px;top:.66em;width:4px;height:4px;border-radius:50%;background:var(--amber)}
.fmold-fit.is-bad .fmold-fit-item::before{background:var(--danger)}
.fmold-fit-item b{font-weight:600;color:var(--ink-2)}
.fmold-fit-alt,.fmold-fit-disclaimer{font-size: 12px;color:var(--ink-3);line-height:1.55;overflow-wrap:anywhere}
.fmold-badge.is-ok{color:var(--success);background:var(--success-soft);border-color:color-mix(in srgb,var(--success) 26%,transparent)}
.fmold-badge.is-bad{color:var(--danger);background:var(--danger-soft);border-color:color-mix(in srgb,var(--danger) 26%,transparent)}

/* 干涉检查卡片 */
.fmold-interference{overflow:hidden}
.fmold-interference.is-warn{border-color:color-mix(in srgb,var(--danger) 26%,var(--line))}
.fmold-interference-summary{display:flex;align-items:center;gap:14px;flex-wrap:wrap;padding:9px 12px;border-bottom:1px solid var(--line);background:var(--surface-muted)}
.fmold-interference-count{display:flex;flex-direction:column;gap:1px;min-width:62px}
.fmold-interference-count-label{font-size: 12px;color:var(--ink-4);white-space:nowrap}
.fmold-interference-count b{font-size: 16px;color:var(--ink);font-weight: 600;font-variant-numeric:tabular-nums;white-space:nowrap}
.fmold-interference-count.is-bad b{color:var(--danger)}
.fmold-validation-summary{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:8px 12px;border-bottom:1px solid var(--line);background:var(--surface-muted)}
.fmold-validation-chip{display:inline-flex;align-items:center;gap:4px;height:22px;padding:0 8px;border-radius: 8px;border:1px solid var(--line);font-size: 12px;color:var(--ink-3)}
.fmold-validation-chip.is-ok{color:var(--success);border-color:color-mix(in srgb,var(--success) 26%,transparent);background:var(--success-soft)}
.fmold-validation-chip.is-warn{color:var(--amber);border-color:color-mix(in srgb,var(--amber) 26%,transparent);background:var(--amber-soft)}
.fmold-validation-chip.is-bad{color:var(--danger);border-color:color-mix(in srgb,var(--danger) 26%,transparent);background:var(--danger-soft)}
.fmold-validation-chip b{font-variant-numeric:tabular-nums}
.fmold-validation-note{font-size: 12px;color:var(--ink-4);line-height:1.45}
.fmold-validation-table td:last-child{color:var(--ink-2)}
.fmold-mechanism .fmold-cards{margin-bottom:10px}
.fmold-mechanism-table td:last-child{color:var(--ink-2)}
.fmold-interference-criterion{display:flex;align-items:flex-start;gap:7px;padding:8px 12px;border-bottom:1px solid color-mix(in srgb,var(--line) 70%,transparent);font-size: 12px;line-height:1.55;color:var(--ink-3);overflow-wrap:anywhere}
.fmold-interference-criterion-label{flex:0 0 auto;color:var(--ink-4);font-weight:600}
.fmold-interference-table .fmold-interference-reason{max-width:220px;min-width:120px;overflow-wrap:anywhere}
.fmold-interference-ok{display:flex;align-items:center;gap:7px;padding:10px 12px;color:var(--success);font-size: 12px}
.fmold-interference .fmold-note{margin:10px 12px}
.fmold-interference-expect{padding:8px 12px;border-top:1px dashed color-mix(in srgb,var(--line) 80%,transparent);font-size: 12px;color:var(--ink-4);overflow-wrap:anywhere}

/* BOM 卡片化：与工艺页一致的内边距与圆角 */
.fmold-bom{display:flex;flex-direction:column;min-width:0}
.fmold-bom-toolbar{margin:0 0 10px;border:1px solid var(--line);border-radius: 10px;padding:8px 12px;background:var(--fmold-panel)}
.fmold-bom-card{display:flex;flex-direction:column;overflow:hidden}

/* 报价估算区间 */
.fmold-estimate{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:12px;padding:11px 13px;border:1px solid color-mix(in srgb,var(--accent) 26%,var(--line));border-left:3px solid var(--accent);border-radius: 10px;background:var(--accent-soft);min-width:0}
.fmold-estimate-main{display:flex;flex-direction:column;gap:2px;min-width:0}
.fmold-estimate-label{font-size: 12px;font-weight:600;color:var(--accent-strong)}
.fmold-estimate-typical{font-size: 24px;font-weight: 600;letter-spacing:-.02em;color:var(--accent-strong);font-variant-numeric:tabular-nums;white-space:nowrap}
.fmold-estimate-range{font-size: 12px;color:var(--ink-2);font-variant-numeric:tabular-nums;overflow-wrap:anywhere}
.fmold-estimate-note{font-size: 12px;color:var(--ink-3)}
.fmold-estimate-side{display:flex;flex-direction:column;align-items:flex-end;gap:5px;min-width:0}
.fmold-estimate-basis{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;font-size: 12px;color:var(--ink-3);text-align:right;max-width:360px;overflow-wrap:anywhere;line-height:1.5}
.fmold-estimate-disclaimer{margin-top:8px;font-size: 12px;color:var(--ink-4);line-height:1.55}
.fmold-empty-action{margin-top:4px;max-width:460px;font-size: 12px;line-height:1.6;color:var(--ink-3);overflow-wrap:anywhere}

/* 小屏：单栏、页签横向滚动、表格横向滚动 */
@container (max-width: 840px){
  .fmold-overview-cols{grid-template-columns:minmax(0,1fr)}
  .fmold-viewer{grid-template-columns:minmax(0,1fr);grid-template-rows:minmax(280px,1fr) minmax(0,216px)}
  .fmold-parts{border-left:0;border-top:1px solid var(--line)}
  .fmold-meta-item.is-secondary,.fmold-meta-sep.is-secondary{display:none}
  .fmold-group-row{grid-template-columns:minmax(80px,120px) minmax(0,1fr) 78px 42px;gap:7px}
  .fmold-mfg-banner-summary{margin-left:0}
  .fmold-estimate{flex-direction:column}
  .fmold-estimate-side{align-items:flex-start}
  .fmold-estimate-basis{text-align:left;max-width:none}
}
@container (max-width: 600px){
  .fmold-head{padding:7px 10px}
  .fmold-tabs{padding:0 8px}
  .fmold-panel{padding:11px 10px 20px}
  .fmold-cards{grid-template-columns:repeat(auto-fit,minmax(118px,1fr))}
  .fmold-stat-value{font-size: 14px}
  .fmold-quote-total-value{font-size: 18px}
  .fmold-viewer{grid-template-rows:minmax(240px,1fr) minmax(0,190px)}
  .fmold-viewer-toolbar{padding:5px 8px;gap:5px}
  .fmold-slider{width:72px}
  .fmold-drawing-stage{padding:8px}
  .fmold-table{font-size: 12px}
  .fmold-table th,.fmold-table td{padding:5px 6px}
  .fmold-group-row{grid-template-columns:minmax(72px,1fr) 78px 38px}
  .fmold-bar-track{display:none}
  .fmold-tabs-note{display:none}
  .fmold-stage-meta{gap:7px}
  .fmold-mfg-banner{padding:6px 8px;font-size: 12px}
  .fmold-estimate{padding:9px 10px}
  .fmold-estimate-typical{font-size: 20px}
  .fmold-interference-count{min-width:56px}
  .fmold-interference-criterion{padding:7px 9px}
  .fmold-mfg-timing-row{font-size: 12px}
}
@media (prefers-reduced-motion: reduce){
  .fmold-bar-fill,.fmold-drawing-sheet,.fmold-chip,.fmold-btn,.fmold-tab,.fmold-part-row,.fmold-icon-btn{transition:none}
}
.fmold-cae{margin-bottom:14px}
.fmold-cae-note{margin-top:9px}
.fmold-cae-files{display:flex;flex-wrap:wrap;gap:4px;margin-top:9px}
.fmold-cae-file{font-family:var(--font-mono);font-size: 12px;color:var(--ink-3);background:var(--surface-muted);border:1px solid var(--line);border-radius: 4px;padding:2px 5px;max-width:100%;overflow-wrap:anywhere}
.fmold-cae-boundary{margin-top:10px;padding-top:8px;border-top:1px dashed var(--line);font-size: 12px;color:var(--ink-4);line-height:1.65}
`;var Ld=Fe("react/jsx-runtime"),x_="planb-injection-mold",Nd="planb-injection-mold-style";function Id(i){let t=[],e=document.getElementById(Nd);e||(e=document.createElement("style"),e.id=Nd,e.setAttribute("data-plugin",x_),e.textContent=Pd,document.head.appendChild(e)),t.push(()=>{try{e&&e.parentNode&&e.parentNode.removeChild(e)}catch{}});let n=i&&i.preview;return n&&typeof n.register=="function"&&t.push(n.register({id:"mold-preview",title:"注塑模具方案",kinds:["mold"],order:10,render:(s,r)=>(0,Ld.jsx)(Mc,{document:s,context:r})})),i&&i.logger&&typeof i.logger.info=="function"&&i.logger.info("注塑模具方案预览已注册"),()=>{for(let s of t)try{typeof s=="function"&&s()}catch{}}}var __={apply:Id};return Wd(y_);})();

    return __MOLD_ENTRY
  },
})
