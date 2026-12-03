// fabbox-cnc-sim —— 浏览器半部（由 client/client.jsx 构建，请勿直接编辑）。
// 构建：node plugins/fabbox/fabbox-cnc-sim/scripts/build-client.mjs
// 宿主协议：window.__ModuleLoader__.load({ id, factory(require) { return { apply } } });
window.__ModuleLoader__.load({
  id: 'fabbox-cnc-sim',
  factory: (require) => {
var __CNC_ENTRY=(()=>{var xc=Object.defineProperty;var rf=Object.getOwnPropertyDescriptor;var af=Object.getOwnPropertyNames;var of=Object.prototype.hasOwnProperty;var $n=(i=>typeof require<"u"?require:typeof Proxy<"u"?new Proxy(i,{get:(t,e)=>(typeof require<"u"?require:t)[e]}):i)(function(i){if(typeof require<"u")return require.apply(this,arguments);throw Error('Dynamic require of "'+i+'" is not supported')});var cf=(i,t)=>{for(var e in t)xc(i,e,{get:t[e],enumerable:!0})},lf=(i,t,e,n)=>{if(t&&typeof t=="object"||typeof t=="function")for(let s of af(t))!of.call(i,s)&&s!==e&&xc(i,s,{get:()=>t[s],enumerable:!(n=rf(t,s))||n.enumerable});return i};var hf=i=>lf(xc({},"__esModule",{value:!0}),i);var t_={};cf(t_,{CncPreview:()=>eh,apply:()=>$d,default:()=>Qv});var cS=$n("react");var vt=$n("react");var fh="cnc-report/3";var ph={face:"#4f7cf0",contour:"#16a085",pocket:"#7b6cf6",helical:"#2b9fbe",drill:"#e08a1e",program:"#7d8a99",default:"#5b8def"},mh={pass:"合格",deviation:"有偏差",fail:"超差","no-reference":"无图纸参考"},Sn=class extends Error{constructor(t,e=""){super(t),this.name="CncReportError",this.hint=e}};function tt(i,t=0){let e=Number(i);return Number.isFinite(e)?e:t}function fe(i){return Array.isArray(i)?i:[]}function Ot(i,t=""){return typeof i=="string"&&i.trim()?i:t}function Fi(i){let t=String(i||"");if(!t)return new Uint8Array(0);if(typeof atob=="function"){let n=atob(t),s=new Uint8Array(n.length);for(let r=0;r<n.length;r+=1)s[r]=n.charCodeAt(r);return s}let e=globalThis.Buffer;if(e)return new Uint8Array(e.from(t,"base64"));throw new Sn("当前环境无法解码 base64 数据")}function xi(i){let t=Fi(i),e=Math.floor(t.byteLength/2),n=new Int16Array(e),s=new DataView(t.buffer,t.byteOffset,t.byteLength);for(let r=0;r<e;r+=1)n[r]=s.getInt16(r*2,!0);return n}function Th(i,t){if(Array.isArray(i)){if(i.length===0)return{values:[],scale:1,tuple:t};if(Array.isArray(i[0])){let n=[];for(let s of i)n.push(tt(s[0]),tt(s[1]),tt(s[2]));return{values:n,scale:1,tuple:3}}if(typeof i[0]=="object"&&i[0]!==null){let n=[];for(let s of i)n.push(tt(s.x),tt(s.y),tt(s.z),tt(s.r));return{values:n,scale:1,tuple:4}}let e=i.length%t===0?t:2;return{values:i.map(n=>tt(n)),scale:1,tuple:e}}if(typeof i=="string")return{values:xi(i),scale:50,tuple:t};if(i&&typeof i=="object"){let e=tt(i.scale,50)||50,n=Math.round(tt(i.count,0)),s;if(Array.isArray(i.values)){s=i.values.map(o=>tt(o));let a=n>0&&s.length===n*3?3:t;return{values:s,scale:1,tuple:a}}let r=i.data||i.pts||i.points;if(typeof r=="string"){let a=xi(r),o=t;return n>0?a.length===n*3?o=3:a.length===n*2&&(o=2):a.length%3===0&&a.length%2!==0&&(o=3),{values:a,scale:e,tuple:o}}}return{values:[],scale:1,tuple:t}}function uf(i){let{values:t,scale:e,tuple:n}=Th(i,3),s=e||1;if(!t.length)return{count:0,points:new Float32Array(0)};if(n===2){let o=Math.floor(t.length/2),c=new Float32Array(o*3);for(let l=0;l<o;l+=1)c[l*3]=t[l*2]/s,c[l*3+1]=t[l*2+1]/s,c[l*3+2]=0;return{count:o,points:c}}if(n===3){let o=Math.floor(t.length/3),c=new Float32Array(o*3);for(let l=0;l<o*3;l+=1)c[l]=t[l]/s;return{count:o,points:c}}let r=Math.floor(t.length/4),a=new Float32Array(r*3);for(let o=0;o<r;o+=1)a[o*3]=t[o*4]/s,a[o*3+1]=t[o*4+1]/s,a[o*3+2]=t[o*4+2]/s;return{count:r,points:a}}function vc(i){if(!i)return new Float32Array(0);if(Array.isArray(i)){if(i.length===0)return new Float32Array(0);if(Array.isArray(i[0])){let o=new Float32Array(i.length*2);for(let c=0;c<i.length;c+=1)o[c*2]=tt(i[c][0]),o[c*2+1]=tt(i[c][1]);return o}if(typeof i[0]=="object"&&i[0]!==null){let o=new Float32Array(i.length*2);for(let c=0;c<i.length;c+=1)o[c*2]=tt(i[c].x),o[c*2+1]=tt(i[c].y);return o}return Float32Array.from(i.map(o=>tt(o)))}let{values:t,scale:e,tuple:n}=Th(i,2),s=e||1;if(!t.length)return new Float32Array(0);if(n===2){let o=new Float32Array(t.length);for(let c=0;c<t.length;c+=1)o[c]=t[c]/s;return o}let r=Math.floor(t.length/n),a=new Float32Array(r*2);for(let o=0;o<r;o+=1)a[o*2]=t[o*n]/s,a[o*2+1]=t[o*n+1]/s;return a}function df(i){if(!i||typeof i!="object")return null;let t=Math.round(tt(i.cols,0)),e=Math.round(tt(i.rows,0));if(t<2||e<2)return null;let n=tt(i.unit,.02)||.02,s=null;if(Array.isArray(i.values)){let r=i.values;if(r.length>=t*e){s=new Float32Array(t*e);for(let a=0;a<s.length;a+=1){let o=Number(r[a]);s[a]=Number.isFinite(o)?o:NaN}}}else{let r=i.data||i.pts;if(typeof r=="string"){let a=xi(r);s=new Float32Array(t*e);for(let o=0;o<s.length;o+=1){let c=o<a.length?a[o]:-32768;s[o]=c===-32768?NaN:c*n}}}return s?{cols:t,rows:e,x0:tt(i.x0),x1:tt(i.x1),y0:tt(i.y0),y1:tt(i.y1),values:s}:null}function ff(i){if(!i||typeof i!="object")return null;let t=tt(i.scale,100)||100,e=xi(i.positions);if(e.length<9)return null;let n=new Float32Array(e.length);for(let u=0;u<e.length;u+=1)n[u]=e[u]/t;let s=Fi(i.indices),r=Math.floor(s.byteLength/4);if(!r)return null;let a=new Uint32Array(r),o=new DataView(s.buffer,s.byteOffset,s.byteLength),c=n.length/3;for(let u=0;u<r;u+=1){let f=o.getUint32(u*4,!0);if(f>=c)return null;a[u]=f}let l=xi(i.edges),h=new Float32Array(l.length);for(let u=0;u<l.length;u+=1)h[u]=l[u]/t;return{kind:Ot(i.kind,"solid"),positions:n,indices:a,edges:h,groups:fe(i.groups).map(u=>({name:Ot(u&&u.name,"top"),start:Math.max(0,Math.round(tt(u&&u.start,0))),count:Math.max(0,Math.round(tt(u&&u.count,0)))})),bbox:i.bbox&&typeof i.bbox=="object"?i.bbox:null,stats:i.stats&&typeof i.stats=="object"?i.stats:null}}function pf(i){if(!i||typeof i!="object")return null;let t=Math.round(tt(i.cols,0)),e=Math.round(tt(i.rows,0));if(t<2||e<2)return null;let n=t*e,s=tt(i.heightUnit,.02)||.02,r=xi(i.height),a=new Float32Array(n);for(let p=0;p<n;p+=1){let y=p<r.length?r[p]:-32768;a[p]=y===-32768?NaN:y*s}let o=tt(i.diffUnit,.005)||.005,c=xi(i.diff),l=new Float32Array(n);for(let p=0;p<n;p+=1){let y=p<c.length?c[p]:-32768;l[p]=y===-32768?NaN:y*o}let h=Fi(i.time),u=new DataView(h.buffer,h.byteOffset,h.byteLength),f=new Float32Array(n);for(let p=0;p<n;p+=1){let y=p*2;f[p]=y+1<h.byteLength?u.getUint16(y,!0)/65535:0}let d=Fi(i.mask),m=new Uint8Array(n);for(let p=0;p<n;p+=1)m[p]=d[p>>3]>>(p&7)&1;let _=Fi(i.boundary),g=new Uint8Array(n);for(let p=0;p<n;p+=1)g[p]=_[p>>3]>>(p&7)&1;return{cols:t,rows:e,x0:tt(i.x0),x1:tt(i.x1),y0:tt(i.y0),y1:tt(i.y1),height:a,time:f,diff:l,mask:m,boundary:g}}function mf(i){return fe(i).map(t=>{let e=tt(t&&t.scale,100)||100,n=xi(t&&t.data),s=new Float32Array(n.length);for(let r=0;r<n.length;r+=1)s[r]=n[r]/e;return{closed:!t||t.closed!==!1,points:s}}).filter(t=>t.points.length>=6)}function gf(i){if(!i||typeof i!="object")return null;if(i.kind==="3d"){let r=df(i.grid);return r?{kind:"3d",grid:r,notes:fe(i.notes).map(a=>String(a))}:null}let t=fe(i.outerLoops).map(vc).filter(r=>r.length>=6),e=fe(i.innerLoops).map(vc).filter(r=>r.length>=6),n=[];for(let r of fe(i.pockets)){let a=vc(r&&r.loop);a.length>=6&&n.push({loop:a,bottomZ:tt(r.bottomZ)})}let s=[];for(let r of fe(i.holes))!r||typeof r!="object"||s.push({id:Ot(r.id,"H"+(s.length+1)),x:tt(r.x),y:tt(r.y),r:Math.max(.01,tt(r.r,.5)),depth:Math.max(0,tt(r.depth)),through:r.through!==!1,tipAngle:tt(r.tipAngle,118)});return i.kind!=="2d"&&!t.length&&!s.length?null:{kind:"2d",thickness:tt(i.thickness,12),faceDepth:tt(i.faceDepth,1),outerLoops:t,innerLoops:e,pockets:n,holes:s,notes:fe(i.notes).map(r=>String(r))}}function gh(i,t){return typeof t=="string"&&/^#[0-9a-f]{6}$/i.test(t)?t:ph[i]||ph.default}function xf(i){let t=fe(i&&i.tools).filter(r=>r&&typeof r=="object"),e=new Map(t.map(r=>[String(r.id||""),r])),s=fe(i&&i.ops).map((r,a)=>{let o=r&&typeof r=="object"?r:{},c=Ot(o.kind,"pocket"),l=Ot(o.tool,""),h=e.get(l)||null;return{index:Math.round(tt(o.index,a+1)),order:a,label:Ot(o.label,"工序 "+(a+1)),kind:c,tool:l,toolName:Ot(o.toolName,h?Ot(h.name,l):l||"—"),cycle:Ot(o.cycle,""),color:gh(c,o.color),moves:Math.round(tt(o.moves,0)),holes:Math.round(tt(o.holes,0)),pathMm:0,startFraction:0,endFraction:0}});if(!s.length){let r=new Map;for(let a of fe(i&&i.polylines)){let o=Math.round(tt(a&&a.op,0));r.has(o)||r.set(o,{op:o,tool:Ot(a&&a.tool,""),kind:"program"})}for(let a of fe(i&&i.drills)){let o=Math.round(tt(a&&a.op,0));r.has(o)?r.get(o).kind="drill":r.set(o,{op:o,tool:Ot(a&&a.tool,""),kind:"drill"})}for(let a of[...r.values()].sort((o,c)=>o.op-c.op)){let o=e.get(a.tool)||null;s.push({index:a.op+1,order:a.op,label:a.kind==="drill"?"钻孔":"工序 "+(a.op+1),kind:a.kind,tool:a.tool,toolName:o?Ot(o.name,a.tool):a.tool||"—",cycle:"",color:gh(a.kind),moves:0,holes:0,pathMm:0,startFraction:0,endFraction:0})}}return{ops:s,tools:t}}function vf(i){let{ops:t,tools:e}=xf(i),n=new Map(t.map(d=>[d.order,d])),s=new Map(t.map(d=>[d.index,d])),r=[];for(let d of fe(i&&i.polylines)){if(!d||typeof d!="object")continue;let m=uf(d);if(m.count<2)continue;let _=Math.round(tt(d.op,0)),g=n.get(_)||s.get(_)||null;r.push({op:g?g.order:_,tool:Ot(d.tool,g?g.tool:""),rapid:d.rapid===!0||d.rapid===1||d.rapid==="1",feed:tt(d.feed,0),points:m.points,count:m.count})}let a=new Set(r.map(d=>d.op)),o=new Map;for(let d of fe(i&&i.drills)){if(!d||typeof d!="object")continue;let m=Math.round(tt(d.op,0)),_=n.get(m)||s.get(m)||null;if(!_||a.has(_.order))continue;let g=tt(d.x),p=tt(d.y),y=tt(d.rPlane,3),A=tt(d.depth,0),w=e.find(M=>String(M.id)===String(_.tool)),E=tt(w&&w.plungeFeed,0)||200,T=y+10,v={op:_.order,tool:_.tool,rapid:!0,feed:0};o.has(_.order)||o.set(_.order,[]),o.get(_.order).push({...v,points:Float32Array.from([g,p,T,g,p,y]),count:2},{op:_.order,tool:_.tool,rapid:!1,feed:E,points:Float32Array.from([g,p,y,g,p,A]),count:2},{...v,points:Float32Array.from([g,p,A,g,p,y]),count:2})}for(let d of o.values())r.push(...d);r.sort((d,m)=>d.op-m.op);let c=[],l=0;for(let d of r){let{points:m,count:_}=d,g=d.feed>0?d.feed:0;for(let p=0;p+1<_;p+=1){let y=m[p*3],A=m[p*3+1],w=m[p*3+2],E=m[p*3+3],T=m[p*3+4],v=m[p*3+5],M=Math.hypot(E-y,T-A,v-w);M>0&&(c.push({x0:y,y0:A,z0:w,x1:E,y1:T,z1:v,op:d.op,rapid:d.rapid,feed:g,length:M,start:l}),l+=M,c[c.length-1].end=l)}}let h=new Map;for(let d of c){let m=h.get(d.op);m?(m.start=Math.min(m.start,d.start),m.end=Math.max(m.end,d.end),d.rapid||(m.pathMm+=d.length)):h.set(d.op,{start:d.start,end:d.end,pathMm:d.length})}let u=l;for(let d of t){let m=h.get(d.order);d.startFraction=u>0&&m?m.start/u:0,d.endFraction=u>0&&m?m.end/u:0,d.pathMm=m?m.pathMm:0,d.isEmpty=!m&&d.kind!=="drill"}let f=t.filter(d=>!h.has(d.order));if(f.length&&t.length){let d=1/Math.max(1,t.length);for(let m of f)m.startFraction=Math.min(1,(m.order+1)*d),m.endFraction=m.startFraction}return{ops:t,tools:e,lines:r,segments:c,length:u,opRange:h}}function _f(i){let t=[];for(let e of fe(i&&i.holes)){if(!e||typeof e!="object")continue;let n=["ok","warn","fail"].includes(e.status)?e.status:"warn";t.push({id:Ot(e.id,"H"+(t.length+1)),x:tt(e.x),y:tt(e.y),targetX:tt(e.targetX,tt(e.x)),targetY:tt(e.targetY,tt(e.y)),actualX:tt(e.actualX,tt(e.x)),actualY:tt(e.actualY,tt(e.y)),targetDiameter:tt(e.targetDiameter),actualDiameter:tt(e.actualDiameter),diameterDeviation:tt(e.diameterDeviation),positionDeviation:tt(e.positionDeviation),targetDepth:tt(e.targetDepth),actualDepth:tt(e.actualDepth),depthDeviation:tt(e.depthDeviation),status:n})}return t}function xh(i){let t={available:!1,mode:"none",tolerance:.3,verdict:"no-reference",verdictLabel:mh["no-reference"],summary:null,holes:[],profiles:[],notes:[]};if(!i||typeof i!="object")return t;let e=["pass","deviation","fail","no-reference"].includes(i.verdict)?i.verdict:"no-reference";if(!(i.available===!0||i.mode&&i.mode!=="none"))return t;let s=i.summary&&typeof i.summary=="object"?i.summary:{},r={comparedArea:tt(s.comparedArea),residualVolume:tt(s.residualVolume),overcutVolume:tt(s.overcutVolume),maxResidual:tt(s.maxResidual),maxOvercut:tt(s.maxOvercut),rms:tt(s.rms),meanAbs:tt(s.meanAbs),outOfToleranceArea:tt(s.outOfToleranceArea),outOfTolerancePercent:tt(s.outOfTolerancePercent)};return{available:!0,mode:Ot(i.mode,"2.5d-profile"),tolerance:tt(i.tolerance,.3),verdict:e,verdictLabel:Ot(i.verdictLabel,mh[e]),summary:r,holes:_f(i),profiles:fe(i.profiles).map(a=>({id:Ot(a&&a.id,""),label:Ot(a&&a.label,"轮廓"),maxDeviation:tt(a&&a.maxDeviation),rms:tt(a&&a.rms),mismatchArea:tt(a&&a.mismatchArea),status:["ok","warn","fail"].includes(a&&a.status)?a.status:"warn"})),notes:fe(i.notes).map(a=>String(a))}}function vh(i){let t=i&&typeof i=="object"?i:{};return{kind:Ot(t.kind,""),drawing:Ot(t.drawing,""),format:Ot(t.format,""),units:Ot(t.units,"mm"),notes:fe(t.notes).map(e=>String(e))}}function _h(i){return!i||typeof i!="object"?null:{id:Ot(i.id,""),label:Ot(i.label,Ot(i.id,"")),manufacturer:Ot(i.manufacturer,""),family:Ot(i.family,"iso"),extension:Ot(i.extension,""),programNumber:Ot(i.programNumber,""),workOffset:Ot(i.workOffset,""),cannedCycles:fe(i.cannedCycles).map(t=>String(t)),toolLengthComp:Ot(i.toolLengthComp,""),notes:fe(i.notes).map(t=>String(t))}}function yh(i,t){let e=i&&typeof i=="object"?i:{},n=Math.max(.1,tt(e.z,t&&t.thickness?t.thickness:12));return{x:Math.max(.1,tt(e.x,100)),y:Math.max(.1,tt(e.y,80)),z:n,material:Ot(e.material,"未标注材料"),margin:tt(e.margin,0),topZ:tt(e.topZ,0),bottomZ:tt(e.bottomZ,-n)}}function bh(i){let t=i&&typeof i=="object"?i:{};return{workOffset:Ot(t.workOffset,"G54"),datum:Ot(t.datum,"stock-top-center"),units:Ot(t.units,"mm")}}function yf(i){let t=[];for(let e of fe(i&&i.drills))!e||typeof e!="object"||t.push({op:Math.round(tt(e.op,0)),tool:Ot(e.tool,""),x:tt(e.x),y:tt(e.y),r:Math.max(.01,tt(e.r,.5)),depth:tt(e.depth),rPlane:tt(e.rPlane,3)});return t}function Mh(i){let t=i&&typeof i=="object"?i:{},e=[];for(let n of fe(t.items))!n||typeof n!="object"||e.push({severity:["error","warning","info"].includes(n.severity)?n.severity:"info",code:Ot(n.code,""),message:Ot(n.message,""),line:Number.isFinite(Number(n.line))?Math.round(Number(n.line)):null});return{errors:Math.round(tt(t.errors,e.filter(n=>n.severity==="error").length)),warnings:Math.round(tt(t.warnings,e.filter(n=>n.severity==="warning").length)),items:e}}function Sh(i,t){let e=i&&typeof i=="object"?i:{},n=typeof e.text=="string"?e.text:"";return{brand:Ot(e.brand,t?t.id:""),label:Ot(e.label,t?t.label:""),file:Ot(e.file,""),text:n,lines:n?n.replace(/\r\n/g,`
`).split(`
`).length:0}}function wh(i,t,e){let n=i&&i.stats&&typeof i.stats=="object"?i.stats:{},s=tt(n.cuttingMm,t.segments.filter(o=>!o.rapid).reduce((o,c)=>o+c.length,0)),r=tt(n.rapidMm,t.segments.filter(o=>o.rapid).reduce((o,c)=>o+c.length,0)),a=tt(n.durationSec,tt(n.estimatedSeconds,0));if(!(a>0)&&t.length>0)for(let o of t.segments)o.rapid?a+=o.length/15e3*60:a+=o.length/Math.max(1,o.feed||600)*60;return{cuttingMm:s,rapidMm:r,durationSec:a,moves:Math.round(tt(n.moves,t.segments.length)),drills:Math.round(tt(n.drills,fe(i&&i.drills).length)),toolChanges:Math.round(tt(n.toolChanges,Math.max(0,e.length-1))),toolCount:Math.round(tt(n.toolCount,e.length)),operationCount:Math.round(tt(n.operationCount,t.ops.length))}}function Eh(i){return Object.entries(i&&typeof i=="object"?i:{}).filter(([,e])=>typeof e=="string"&&e).map(([e,n])=>({key:e,path:n}))}function bf(i){if(!i||typeof i!="object")return null;let t=a=>{let o=Fi(a),c=Math.floor(o.byteLength/4),l=new DataView(o.buffer,o.byteOffset,o.byteLength),h=new Float32Array(c);for(let u=0;u<c;u+=1)h[u]=l.getFloat32(u*4,!0);return h},e=(a,o)=>{let c=Fi(a),l=new DataView(c.buffer,c.byteOffset,c.byteLength);if(o==="u16"){let f=Math.floor(c.byteLength/2),d=new Uint16Array(f);for(let m=0;m<f;m+=1)d[m]=l.getUint16(m*2,!0);return d}let h=Math.floor(c.byteLength/4),u=new Uint32Array(h);for(let f=0;f<h;f+=1)u[f]=l.getUint32(f*4,!0);return u},n=t(i.positions),s=t(i.normals),r=e(i.indices,i.indexType);return!n.length||!r.length?null:{positions:n,normals:s,indices:r,vertexCount:Math.round(tt(i.vertexCount,n.length/3)),triangleCount:Math.round(tt(i.triangleCount,r.length/3)),segments:Math.round(tt(i.segments,0)),cols:Math.round(tt(i.cols,0))}}function Ah(i){let t=typeof i=="string"?i:"";if(!t.trim())throw new Sn("报告内容为空","重新生成 CNC 报告后再打开。");let e;try{e=JSON.parse(t.replace(/^\uFEFF/,""))}catch{throw new Sn("报告文件无效：不是 CNC 加工报告作业 JSON（schema cnc-report/3）。","请用 cnc_program_generate 或 cnc_program_report 重新生成报告后再打开。")}if(!e||typeof e!="object"||Array.isArray(e))throw new Sn("报告 JSON 结构不正确","重新生成报告后再打开。");let n=Ot(e.schema,"");if(n!==fh)throw new Sn("报告版本不受支持："+(n||"缺少 schema")+"（当前预览需要 "+fh+"）。","请重新生成报告；当前预览只支持 cnc-report/3 作业 JSON。");let s=e.result&&typeof e.result=="object"?e.result:{};if(Ot(e.process,"")==="turning"||s.kind==="turning"&&s.turning){let p=bf(s.turning);if(!p)throw new Sn("报告缺少车削回转体网格（result.turning）。","作业 JSON 可能不完整或已损坏，请重新生成报告。");let y=e.stock&&e.stock.turning&&typeof e.stock.turning=="object"?e.stock.turning:{},A=Math.max(.01,tt(y.radius,tt(e.stock&&e.stock.x,10)/2)),w=Math.max(.01,tt(y.length,tt(e.stock&&e.stock.z,10))),E=yh(e.stock,null),T={ops:[],tools:[],lines:[],segments:[],length:0,opRange:new Map},v=wh(e.plan,T,[]);return{schema:n,name:Ot(e.name,"CNC 车削报告"),generatedAt:Ot(e.generatedAt,""),axes:Math.round(tt(e.axes,2))||2,process:"turning",source:vh(e.source),brand:_h(e.brand),brands:[],stock:{...E,turning:{radius:A,length:w}},setup:bh(e.setup),target:null,mesh:null,field:null,contours:[],targetGrid:null,partMask:null,grid:null,gridStats:{minZ:0,maxZ:0,validCells:0,totalCells:0},turning:p,result:{kind:"turning",removedVolume:tt(s.removedVolume),remainingVolume:tt(s.remainingVolume),stockVolume:tt(s.stockVolume),maxRadius:tt(s.maxRadius,A),minZ:tt(s.minZ,0),maxZ:tt(s.maxZ,w)},compare:xh(null),ops:[],tools:[],drills:[],polylines:[],segments:[],pathLength:0,stats:v,program:Sh(e.program,null),inspection:Mh(e.inspection),artifacts:Eh(e.artifacts),warnings:fe(e.warnings).map(M=>String(M)),limits:fe(e.limits).map(M=>String(M))}}let a=ff(s.mesh);if(!a)throw new Sn("报告缺少实体网格（result.mesh）。","作业 JSON 可能不完整或已损坏，请用 cnc_program_generate 重新生成 v3 报告。");let o=pf(s.field),c=mf(s.contours),l=1/0,h=-1/0,u=0;if(o)for(let p of o.height)Number.isFinite(p)&&(u+=1,p<l&&(l=p),p>h&&(h=p));let f=gf(e.target),d=vf(e.plan),m=_h(e.brand),_=yh(e.stock,f),g=wh(e.plan,d,d.tools);return{schema:n,name:Ot(e.name,"CNC 加工报告"),generatedAt:Ot(e.generatedAt,""),axes:3,process:"milling",source:vh(e.source),brand:m,brands:fe(e.brands).map(p=>({id:Ot(p&&p.id,""),label:Ot(p&&p.label,""),file:Ot(p&&p.file,""),lines:Math.round(tt(p&&p.lines,0))})),stock:_,setup:bh(e.setup),target:f,mesh:a,field:o,contours:c,targetGrid:null,partMask:o?o.mask:null,grid:o?{cols:o.cols,rows:o.rows,x0:o.x0,x1:o.x1,y0:o.y0,y1:o.y1,values:o.height}:null,gridStats:{minZ:u?l:0,maxZ:u?h:0,validCells:u,totalCells:o?o.height.length:0},result:{removedVolume:tt(s.removedVolume),remainingVolume:tt(s.remainingVolume),durationSec:tt(s.durationSec,0),bbox:s.bbox||null},compare:xh(e.compare),ops:d.ops,tools:d.tools,drills:yf(e.plan),polylines:d.lines,segments:d.segments,pathLength:d.length,stats:g,program:Sh(e.program,m),inspection:Mh(e.inspection),artifacts:Eh(e.artifacts),warnings:fe(e.warnings).map(p=>String(p)),limits:fe(e.limits).map(p=>String(p))}}var Ci={LEFT:0,MIDDLE:1,RIGHT:2,ROTATE:0,DOLLY:1,PAN:2},Pi={ROTATE:0,PAN:1,DOLLY_PAN:2,DOLLY_ROTATE:3},lu=0,$c=1,hu=2;var qi=1,uu=2,Ps=3,bn=0,Ce=1,nn=2,Zi=0,Is=1,jc=2,Qc=3,tl=4,du=5;var Ji=100,fu=101,pu=102,mu=103,gu=104,xu=200,vu=201,_u=202,yu=203,el=204,nl=205,bu=206,Mu=207,Su=208,wu=209,Eu=210,Tu=211,Au=212,Ru=213,Cu=214,va=0,_a=1,ya=2,ys=3,ba=4,Ma=5,Sa=6,wa=7,Ka=0,Pu=1,Iu=2,Xn=0,il=1,sl=2,rl=3,wr=4,al=5,ol=6,cl=7;var ll=300,Ki=301,Ns=302,$a=303,ja=304,Ea=1e3,gn=1001,Ta=1002,Ge=1003,Nu=1004;var Er=1005;var We=1006,Qa=1007;var li=1008;var sn=1009,hl=1010,ul=1011,Ls=1012,to=1013,Fn=1014,An=1015,On=1016,eo=1017,no=1018,$i=1020,dl=35902,fl=35899,pl=1021,ml=1022,Bn=1023,ri=1026,hi=1027,Ds=1028,io=1029,Ii=1030,so=1031;var ro=1033,Tr=33776,Ar=33777,Rr=33778,Cr=33779,ao=35840,oo=35841,co=35842,lo=35843,ho=36196,uo=37492,fo=37496,po=37488,mo=37489,Pr=37490,go=37491,xo=37808,vo=37809,_o=37810,yo=37811,bo=37812,Mo=37813,So=37814,wo=37815,Eo=37816,To=37817,Ao=37818,Ro=37819,Co=37820,Po=37821,Io=36492,No=36494,Lo=36495,Do=36283,Uo=36284,Ir=36285,Fo=36286;var Js=2300,Aa=2301,ga=2302,Vc=2303,Gc=2400,Wc=2401,Xc=2402;var Lu=3200;var Nr=0,Du=1,ui="",hn="srgb",Ks="srgb-linear",$s="linear",ue="srgb";var xa=7680,Lr=7681;var gl=34055,xl=34056;var vl=517;var Oo=519,Uu=512,Fu=513,Ou=514,_l=515,Bu=516,ku=517,yl=518,bl=519,Ml=35044;var Sl="300 es",En=2e3,bs=2001;function Mf(i){for(let t=i.length-1;t>=0;--t)if(i[t]>=65535)return!0;return!1}function Sf(i){return ArrayBuffer.isView(i)&&!(i instanceof DataView)}function js(i){return document.createElementNS("http://www.w3.org/1999/xhtml",i)}function zu(){let i=js("canvas");return i.style.display="block",i}var Rh={},Ms=null;function Qs(...i){let t="THREE."+i.shift();Ms?Ms("log",t,...i):console.log(t,...i)}function Hu(i){let t=i[0];if(typeof t=="string"&&t.startsWith("TSL:")){let e=i[1];e&&e.isStackTrace?i[0]+=" "+e.getLocation():i[1]='Stack trace not available. Enable "THREE.Node.captureStackTrace" to capture stack traces.'}return i}function Ft(...i){i=Hu(i);let t="THREE."+i.shift();if(Ms)Ms("warn",t,...i);else{let e=i[0];e&&e.isStackTrace?console.warn(e.getError(t)):console.warn(t,...i)}}function Ht(...i){i=Hu(i);let t="THREE."+i.shift();if(Ms)Ms("error",t,...i);else{let e=i[0];e&&e.isStackTrace?console.error(e.getError(t)):console.error(t,...i)}}function qs(...i){let t=i.join(" ");t in Rh||(Rh[t]=!0,Ft(...i))}function Vu(i,t,e){return new Promise(function(n,s){function r(){switch(i.clientWaitSync(t,i.SYNC_FLUSH_COMMANDS_BIT,0)){case i.WAIT_FAILED:s();break;case i.TIMEOUT_EXPIRED:setTimeout(r,e);break;default:n()}}setTimeout(r,e)})}var Gu={[va]:va,[ya]:Sa,[ba]:ba,[ys]:Ma,[_a]:_a,[Sa]:ya,[wa]:wa,[Ma]:ys},Nn=class{addEventListener(t,e){this._listeners===void 0&&(this._listeners={});let n=this._listeners;n[t]===void 0&&(n[t]=[]),n[t].indexOf(e)===-1&&n[t].push(e)}hasEventListener(t,e){let n=this._listeners;return n===void 0?!1:n[t]!==void 0&&n[t].indexOf(e)!==-1}removeEventListener(t,e){let n=this._listeners;if(n===void 0)return;let s=n[t];if(s!==void 0){let r=s.indexOf(e);r!==-1&&s.splice(r,1)}}dispatchEvent(t){let e=this._listeners;if(e===void 0)return;let n=e[t.type];if(n!==void 0){t.target=this;let s=n.slice(0);for(let r=0,a=s.length;r<a;r++)s[r].call(this,t);t.target=null}}},Qe=["00","01","02","03","04","05","06","07","08","09","0a","0b","0c","0d","0e","0f","10","11","12","13","14","15","16","17","18","19","1a","1b","1c","1d","1e","1f","20","21","22","23","24","25","26","27","28","29","2a","2b","2c","2d","2e","2f","30","31","32","33","34","35","36","37","38","39","3a","3b","3c","3d","3e","3f","40","41","42","43","44","45","46","47","48","49","4a","4b","4c","4d","4e","4f","50","51","52","53","54","55","56","57","58","59","5a","5b","5c","5d","5e","5f","60","61","62","63","64","65","66","67","68","69","6a","6b","6c","6d","6e","6f","70","71","72","73","74","75","76","77","78","79","7a","7b","7c","7d","7e","7f","80","81","82","83","84","85","86","87","88","89","8a","8b","8c","8d","8e","8f","90","91","92","93","94","95","96","97","98","99","9a","9b","9c","9d","9e","9f","a0","a1","a2","a3","a4","a5","a6","a7","a8","a9","aa","ab","ac","ad","ae","af","b0","b1","b2","b3","b4","b5","b6","b7","b8","b9","ba","bb","bc","bd","be","bf","c0","c1","c2","c3","c4","c5","c6","c7","c8","c9","ca","cb","cc","cd","ce","cf","d0","d1","d2","d3","d4","d5","d6","d7","d8","d9","da","db","dc","dd","de","df","e0","e1","e2","e3","e4","e5","e6","e7","e8","e9","ea","eb","ec","ed","ee","ef","f0","f1","f2","f3","f4","f5","f6","f7","f8","f9","fa","fb","fc","fd","fe","ff"],Ch=1234567,vs=Math.PI/180,Ss=180/Math.PI;function Ni(){let i=Math.random()*4294967295|0,t=Math.random()*4294967295|0,e=Math.random()*4294967295|0,n=Math.random()*4294967295|0;return(Qe[i&255]+Qe[i>>8&255]+Qe[i>>16&255]+Qe[i>>24&255]+"-"+Qe[t&255]+Qe[t>>8&255]+"-"+Qe[t>>16&15|64]+Qe[t>>24&255]+"-"+Qe[e&63|128]+Qe[e>>8&255]+"-"+Qe[e>>16&255]+Qe[e>>24&255]+Qe[n&255]+Qe[n>>8&255]+Qe[n>>16&255]+Qe[n>>24&255]).toLowerCase()}function Xt(i,t,e){return Math.max(t,Math.min(e,i))}function wl(i,t){return(i%t+t)%t}function wf(i,t,e,n,s){return n+(i-t)*(s-n)/(e-t)}function Ef(i,t,e){return i!==t?(e-i)/(t-i):0}function Zs(i,t,e){return(1-e)*i+e*t}function Tf(i,t,e,n){return Zs(i,t,1-Math.exp(-e*n))}function Af(i,t=1){return t-Math.abs(wl(i,t*2)-t)}function Rf(i,t,e){return i<=t?0:i>=e?1:(i=(i-t)/(e-t),i*i*(3-2*i))}function Cf(i,t,e){return i<=t?0:i>=e?1:(i=(i-t)/(e-t),i*i*i*(i*(i*6-15)+10))}function Pf(i,t){return i+Math.floor(Math.random()*(t-i+1))}function If(i,t){return i+Math.random()*(t-i)}function Nf(i){return i*(.5-Math.random())}function Lf(i){i!==void 0&&(Ch=i);let t=Ch+=1831565813;return t=Math.imul(t^t>>>15,t|1),t^=t+Math.imul(t^t>>>7,t|61),((t^t>>>14)>>>0)/4294967296}function Df(i){return i*vs}function Uf(i){return i*Ss}function Ff(i){return i>0&&Number.isInteger(i)&&2**Math.round(Math.log2(i))===i}function Of(i){return Math.pow(2,Math.ceil(Math.log(i)/Math.LN2))}function El(i){return Math.pow(2,Math.floor(Math.log(i)/Math.LN2))}function Bf(i,t,e,n,s){let r=Math.cos,a=Math.sin,o=r(e/2),c=a(e/2),l=r((t+n)/2),h=a((t+n)/2),u=r((t-n)/2),f=a((t-n)/2),d=r((n-t)/2),m=a((n-t)/2);switch(s){case"XYX":i.set(o*h,c*u,c*f,o*l);break;case"YZY":i.set(c*f,o*h,c*u,o*l);break;case"ZXZ":i.set(c*u,c*f,o*h,o*l);break;case"XZX":i.set(o*h,c*m,c*d,o*l);break;case"YXY":i.set(c*d,o*h,c*m,o*l);break;case"ZYZ":i.set(c*m,c*d,o*h,o*l);break;default:Ft("MathUtils: .setQuaternionFromProperEuler() encountered an unknown order: "+s)}}function Bo(i){switch(i.constructor){case Uint32Array:return 4294967295;case Uint16Array:return 65535;case Uint8Array:case Uint8ClampedArray:return 255;case Int32Array:return 2147483647;case Int16Array:return 32767;case Int8Array:return 127;default:return}}function Tl(i,t){if(t.constructor===Float32Array)return i;let e=Bo(t);if(e===void 0)throw new Error("THREE.MathUtils: Invalid component type.");return Math.max(i/e,-1)}function Al(i,t){if(t.constructor===Float32Array)return i;let e=Bo(t);if(e===void 0)throw new Error("THREE.MathUtils: Invalid component type.");return Math.round(i*e)}var ji={DEG2RAD:vs,RAD2DEG:Ss,generateUUID:Ni,clamp:Xt,euclideanModulo:wl,mapLinear:wf,inverseLerp:Ef,lerp:Zs,damp:Tf,pingpong:Af,smoothstep:Rf,smootherstep:Cf,randInt:Pf,randFloat:If,randFloatSpread:Nf,seededRandom:Lf,degToRad:Df,radToDeg:Uf,isPowerOfTwo:Ff,ceilPowerOfTwo:Of,floorPowerOfTwo:El,setQuaternionFromProperEuler:Bf,normalize:Al,denormalize:Tl},Ut=class{static{this.prototype.isVector2=!0}constructor(t=0,e=0){this.x=t,this.y=e}get width(){return this.x}set width(t){this.x=t}get height(){return this.y}set height(t){this.y=t}set(t,e){return this.x=t,this.y=e,this}setScalar(t){return this.x=t,this.y=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;default:throw new Error("THREE.Vector2: index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;default:throw new Error("THREE.Vector2: index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y)}copy(t){return this.x=t.x,this.y=t.y,this}add(t){return this.x+=t.x,this.y+=t.y,this}addScalar(t){return this.x+=t,this.y+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this}subScalar(t){return this.x-=t,this.y-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this}multiply(t){return this.x*=t.x,this.y*=t.y,this}multiplyScalar(t){return this.x*=t,this.y*=t,this}divide(t){return this.x/=t.x,this.y/=t.y,this}divideScalar(t){return this.multiplyScalar(1/t)}applyMatrix3(t){let e=this.x,n=this.y,s=t.elements;return this.x=s[0]*e+s[3]*n+s[6],this.y=s[1]*e+s[4]*n+s[7],this}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this}clamp(t,e){return this.x=Xt(this.x,t.x,e.x),this.y=Xt(this.y,t.y,e.y),this}clampScalar(t,e){return this.x=Xt(this.x,t,e),this.y=Xt(this.y,t,e),this}clampLength(t,e){let n=this.length();return this.divideScalar(n||1).multiplyScalar(Xt(n,t,e))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this}negate(){return this.x=-this.x,this.y=-this.y,this}dot(t){return this.x*t.x+this.y*t.y}cross(t){return this.x*t.y-this.y*t.x}lengthSq(){return this.x*this.x+this.y*this.y}length(){return Math.sqrt(this.x*this.x+this.y*this.y)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)}normalize(){return this.divideScalar(this.length()||1)}angle(){return Math.atan2(-this.y,-this.x)+Math.PI}angleTo(t){let e=Math.sqrt(this.lengthSq()*t.lengthSq());if(e===0)return Math.PI/2;let n=this.dot(t)/e;return Math.acos(Xt(n,-1,1))}distanceTo(t){return Math.sqrt(this.distanceToSquared(t))}distanceToSquared(t){let e=this.x-t.x,n=this.y-t.y;return e*e+n*n}manhattanDistanceTo(t){return Math.abs(this.x-t.x)+Math.abs(this.y-t.y)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this}lerpVectors(t,e,n){return this.x=t.x+(e.x-t.x)*n,this.y=t.y+(e.y-t.y)*n,this}equals(t){return t.x===this.x&&t.y===this.y}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this}rotateAround(t,e){let n=Math.cos(e),s=Math.sin(e),r=this.x-t.x,a=this.y-t.y;return this.x=r*n-a*s+t.x,this.y=r*s+a*n+t.y,this}random(){return this.x=Math.random(),this.y=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y}},xn=class{constructor(t=0,e=0,n=0,s=1){this.isQuaternion=!0,this._x=t,this._y=e,this._z=n,this._w=s}static slerpFlat(t,e,n,s,r,a,o){let c=n[s+0],l=n[s+1],h=n[s+2],u=n[s+3],f=r[a+0],d=r[a+1],m=r[a+2],_=r[a+3];if(u!==_||c!==f||l!==d||h!==m){let g=c*f+l*d+h*m+u*_;g<0&&(f=-f,d=-d,m=-m,_=-_,g=-g);let p=1-o;if(g<.9995){let y=Math.acos(g),A=Math.sin(y);p=Math.sin(p*y)/A,o=Math.sin(o*y)/A,c=c*p+f*o,l=l*p+d*o,h=h*p+m*o,u=u*p+_*o}else{c=c*p+f*o,l=l*p+d*o,h=h*p+m*o,u=u*p+_*o;let y=1/Math.sqrt(c*c+l*l+h*h+u*u);c*=y,l*=y,h*=y,u*=y}}t[e]=c,t[e+1]=l,t[e+2]=h,t[e+3]=u}static multiplyQuaternionsFlat(t,e,n,s,r,a){let o=n[s],c=n[s+1],l=n[s+2],h=n[s+3],u=r[a],f=r[a+1],d=r[a+2],m=r[a+3];return t[e]=o*m+h*u+c*d-l*f,t[e+1]=c*m+h*f+l*u-o*d,t[e+2]=l*m+h*d+o*f-c*u,t[e+3]=h*m-o*u-c*f-l*d,t}get x(){return this._x}set x(t){this._x=t,this._onChangeCallback()}get y(){return this._y}set y(t){this._y=t,this._onChangeCallback()}get z(){return this._z}set z(t){this._z=t,this._onChangeCallback()}get w(){return this._w}set w(t){this._w=t,this._onChangeCallback()}set(t,e,n,s){return this._x=t,this._y=e,this._z=n,this._w=s,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._w)}copy(t){return this._x=t.x,this._y=t.y,this._z=t.z,this._w=t.w,this._onChangeCallback(),this}setFromEuler(t,e=!0){let n=t._x,s=t._y,r=t._z,a=t._order,o=Math.cos,c=Math.sin,l=o(n/2),h=o(s/2),u=o(r/2),f=c(n/2),d=c(s/2),m=c(r/2);switch(a){case"XYZ":this._x=f*h*u+l*d*m,this._y=l*d*u-f*h*m,this._z=l*h*m+f*d*u,this._w=l*h*u-f*d*m;break;case"YXZ":this._x=f*h*u+l*d*m,this._y=l*d*u-f*h*m,this._z=l*h*m-f*d*u,this._w=l*h*u+f*d*m;break;case"ZXY":this._x=f*h*u-l*d*m,this._y=l*d*u+f*h*m,this._z=l*h*m+f*d*u,this._w=l*h*u-f*d*m;break;case"ZYX":this._x=f*h*u-l*d*m,this._y=l*d*u+f*h*m,this._z=l*h*m-f*d*u,this._w=l*h*u+f*d*m;break;case"YZX":this._x=f*h*u+l*d*m,this._y=l*d*u+f*h*m,this._z=l*h*m-f*d*u,this._w=l*h*u-f*d*m;break;case"XZY":this._x=f*h*u-l*d*m,this._y=l*d*u-f*h*m,this._z=l*h*m+f*d*u,this._w=l*h*u+f*d*m;break;default:Ft("Quaternion: .setFromEuler() encountered an unknown order: "+a)}return e===!0&&this._onChangeCallback(),this}setFromAxisAngle(t,e){let n=e/2,s=Math.sin(n);return this._x=t.x*s,this._y=t.y*s,this._z=t.z*s,this._w=Math.cos(n),this._onChangeCallback(),this}setFromRotationMatrix(t){let e=t.elements,n=e[0],s=e[4],r=e[8],a=e[1],o=e[5],c=e[9],l=e[2],h=e[6],u=e[10],f=n+o+u;if(f>0){let d=.5/Math.sqrt(f+1);this._w=.25/d,this._x=(h-c)*d,this._y=(r-l)*d,this._z=(a-s)*d}else if(n>o&&n>u){let d=2*Math.sqrt(1+n-o-u);this._w=(h-c)/d,this._x=.25*d,this._y=(s+a)/d,this._z=(r+l)/d}else if(o>u){let d=2*Math.sqrt(1+o-n-u);this._w=(r-l)/d,this._x=(s+a)/d,this._y=.25*d,this._z=(c+h)/d}else{let d=2*Math.sqrt(1+u-n-o);this._w=(a-s)/d,this._x=(r+l)/d,this._y=(c+h)/d,this._z=.25*d}return this._onChangeCallback(),this}setFromUnitVectors(t,e){let n=t.dot(e)+1;return n<1e-8?(n=0,Math.abs(t.x)>Math.abs(t.z)?(this._x=-t.y,this._y=t.x,this._z=0,this._w=n):(this._x=0,this._y=-t.z,this._z=t.y,this._w=n)):(this._x=t.y*e.z-t.z*e.y,this._y=t.z*e.x-t.x*e.z,this._z=t.x*e.y-t.y*e.x,this._w=n),this.normalize()}angleTo(t){return 2*Math.acos(Math.abs(Xt(this.dot(t),-1,1)))}rotateTowards(t,e){let n=this.angleTo(t);if(n===0)return this;let s=Math.min(1,e/n);return this.slerp(t,s),this}identity(){return this.set(0,0,0,1)}invert(){return this.conjugate()}conjugate(){return this._x*=-1,this._y*=-1,this._z*=-1,this._onChangeCallback(),this}dot(t){return this._x*t._x+this._y*t._y+this._z*t._z+this._w*t._w}lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}length(){return Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}normalize(){let t=this.length();return t===0?(this._x=0,this._y=0,this._z=0,this._w=1):(t=1/t,this._x=this._x*t,this._y=this._y*t,this._z=this._z*t,this._w=this._w*t),this._onChangeCallback(),this}multiply(t){return this.multiplyQuaternions(this,t)}premultiply(t){return this.multiplyQuaternions(t,this)}multiplyQuaternions(t,e){let n=t._x,s=t._y,r=t._z,a=t._w,o=e._x,c=e._y,l=e._z,h=e._w;return this._x=n*h+a*o+s*l-r*c,this._y=s*h+a*c+r*o-n*l,this._z=r*h+a*l+n*c-s*o,this._w=a*h-n*o-s*c-r*l,this._onChangeCallback(),this}slerp(t,e){let n=t._x,s=t._y,r=t._z,a=t._w,o=this.dot(t);o<0&&(n=-n,s=-s,r=-r,a=-a,o=-o);let c=1-e;if(o<.9995){let l=Math.acos(o),h=Math.sin(l);c=Math.sin(c*l)/h,e=Math.sin(e*l)/h,this._x=this._x*c+n*e,this._y=this._y*c+s*e,this._z=this._z*c+r*e,this._w=this._w*c+a*e,this._onChangeCallback()}else this._x=this._x*c+n*e,this._y=this._y*c+s*e,this._z=this._z*c+r*e,this._w=this._w*c+a*e,this.normalize();return this}slerpQuaternions(t,e,n){return this.copy(t).slerp(e,n)}random(){let t=2*Math.PI*Math.random(),e=2*Math.PI*Math.random(),n=Math.random(),s=Math.sqrt(1-n),r=Math.sqrt(n);return this.set(s*Math.sin(t),s*Math.cos(t),r*Math.sin(e),r*Math.cos(e))}equals(t){return t._x===this._x&&t._y===this._y&&t._z===this._z&&t._w===this._w}fromArray(t,e=0){return this._x=t[e],this._y=t[e+1],this._z=t[e+2],this._w=t[e+3],this._onChangeCallback(),this}toArray(t=[],e=0){return t[e]=this._x,t[e+1]=this._y,t[e+2]=this._z,t[e+3]=this._w,t}fromBufferAttribute(t,e){return this._x=t.getX(e),this._y=t.getY(e),this._z=t.getZ(e),this._w=t.getW(e),this._onChangeCallback(),this}toJSON(){return this.toArray()}_onChange(t){return this._onChangeCallback=t,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._w}},U=class{static{this.prototype.isVector3=!0}constructor(t=0,e=0,n=0){this.x=t,this.y=e,this.z=n}set(t,e,n){return n===void 0&&(n=this.z),this.x=t,this.y=e,this.z=n,this}setScalar(t){return this.x=t,this.y=t,this.z=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setZ(t){return this.z=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;case 2:this.z=e;break;default:throw new Error("THREE.Vector3: index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;case 2:return this.z;default:throw new Error("THREE.Vector3: index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y,this.z)}copy(t){return this.x=t.x,this.y=t.y,this.z=t.z,this}add(t){return this.x+=t.x,this.y+=t.y,this.z+=t.z,this}addScalar(t){return this.x+=t,this.y+=t,this.z+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this.z=t.z+e.z,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this.z+=t.z*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this.z-=t.z,this}subScalar(t){return this.x-=t,this.y-=t,this.z-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this.z=t.z-e.z,this}multiply(t){return this.x*=t.x,this.y*=t.y,this.z*=t.z,this}multiplyScalar(t){return this.x*=t,this.y*=t,this.z*=t,this}multiplyVectors(t,e){return this.x=t.x*e.x,this.y=t.y*e.y,this.z=t.z*e.z,this}applyEuler(t){return this.applyQuaternion(Ph.setFromEuler(t))}applyAxisAngle(t,e){return this.applyQuaternion(Ph.setFromAxisAngle(t,e))}applyMatrix3(t){let e=this.x,n=this.y,s=this.z,r=t.elements;return this.x=r[0]*e+r[3]*n+r[6]*s,this.y=r[1]*e+r[4]*n+r[7]*s,this.z=r[2]*e+r[5]*n+r[8]*s,this}applyNormalMatrix(t){return this.applyMatrix3(t).normalize()}applyMatrix4(t){let e=this.x,n=this.y,s=this.z,r=t.elements,a=1/(r[3]*e+r[7]*n+r[11]*s+r[15]);return this.x=(r[0]*e+r[4]*n+r[8]*s+r[12])*a,this.y=(r[1]*e+r[5]*n+r[9]*s+r[13])*a,this.z=(r[2]*e+r[6]*n+r[10]*s+r[14])*a,this}applyQuaternion(t){let e=this.x,n=this.y,s=this.z,r=t.x,a=t.y,o=t.z,c=t.w,l=2*(a*s-o*n),h=2*(o*e-r*s),u=2*(r*n-a*e);return this.x=e+c*l+a*u-o*h,this.y=n+c*h+o*l-r*u,this.z=s+c*u+r*h-a*l,this}project(t){return this.applyMatrix4(t.matrixWorldInverse).applyMatrix4(t.projectionMatrix)}unproject(t){return this.applyMatrix4(t.projectionMatrixInverse).applyMatrix4(t.matrixWorld)}transformDirection(t){let e=this.x,n=this.y,s=this.z,r=t.elements;return this.x=r[0]*e+r[4]*n+r[8]*s,this.y=r[1]*e+r[5]*n+r[9]*s,this.z=r[2]*e+r[6]*n+r[10]*s,this.normalize()}divide(t){return this.x/=t.x,this.y/=t.y,this.z/=t.z,this}divideScalar(t){return this.multiplyScalar(1/t)}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this.z=Math.min(this.z,t.z),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this.z=Math.max(this.z,t.z),this}clamp(t,e){return this.x=Xt(this.x,t.x,e.x),this.y=Xt(this.y,t.y,e.y),this.z=Xt(this.z,t.z,e.z),this}clampScalar(t,e){return this.x=Xt(this.x,t,e),this.y=Xt(this.y,t,e),this.z=Xt(this.z,t,e),this}clampLength(t,e){let n=this.length();return this.divideScalar(n||1).multiplyScalar(Xt(n,t,e))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this}dot(t){return this.x*t.x+this.y*t.y+this.z*t.z}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)}normalize(){return this.divideScalar(this.length()||1)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this.z+=(t.z-this.z)*e,this}lerpVectors(t,e,n){return this.x=t.x+(e.x-t.x)*n,this.y=t.y+(e.y-t.y)*n,this.z=t.z+(e.z-t.z)*n,this}cross(t){return this.crossVectors(this,t)}crossVectors(t,e){let n=t.x,s=t.y,r=t.z,a=e.x,o=e.y,c=e.z;return this.x=s*c-r*o,this.y=r*a-n*c,this.z=n*o-s*a,this}projectOnVector(t){let e=t.lengthSq();if(e===0)return this.set(0,0,0);let n=t.dot(this)/e;return this.copy(t).multiplyScalar(n)}projectOnPlane(t){return _c.copy(this).projectOnVector(t),this.sub(_c)}reflect(t){return this.sub(_c.copy(t).multiplyScalar(2*this.dot(t)))}angleTo(t){let e=Math.sqrt(this.lengthSq()*t.lengthSq());if(e===0)return Math.PI/2;let n=this.dot(t)/e;return Math.acos(Xt(n,-1,1))}distanceTo(t){return Math.sqrt(this.distanceToSquared(t))}distanceToSquared(t){let e=this.x-t.x,n=this.y-t.y,s=this.z-t.z;return e*e+n*n+s*s}manhattanDistanceTo(t){return Math.abs(this.x-t.x)+Math.abs(this.y-t.y)+Math.abs(this.z-t.z)}setFromSpherical(t){return this.setFromSphericalCoords(t.radius,t.phi,t.theta)}setFromSphericalCoords(t,e,n){let s=Math.sin(e)*t;return this.x=s*Math.sin(n),this.y=Math.cos(e)*t,this.z=s*Math.cos(n),this}setFromCylindrical(t){return this.setFromCylindricalCoords(t.radius,t.theta,t.y)}setFromCylindricalCoords(t,e,n){return this.x=t*Math.sin(e),this.y=n,this.z=t*Math.cos(e),this}setFromMatrixPosition(t){let e=t.elements;return this.x=e[12],this.y=e[13],this.z=e[14],this}setFromMatrixScale(t){let e=this.setFromMatrixColumn(t,0).length(),n=this.setFromMatrixColumn(t,1).length(),s=this.setFromMatrixColumn(t,2).length();return this.x=e,this.y=n,this.z=s,this}setFromMatrixColumn(t,e){return this.fromArray(t.elements,e*4)}setFromMatrix3Column(t,e){return this.fromArray(t.elements,e*3)}setFromEuler(t){return this.x=t._x,this.y=t._y,this.z=t._z,this}setFromColor(t){return this.x=t.r,this.y=t.g,this.z=t.b,this}equals(t){return t.x===this.x&&t.y===this.y&&t.z===this.z}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this.z=t[e+2],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t[e+2]=this.z,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this.z=t.getZ(e),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this}randomDirection(){let t=Math.random()*Math.PI*2,e=Math.random()*2-1,n=Math.sqrt(1-e*e);return this.x=n*Math.cos(t),this.y=e,this.z=n*Math.sin(t),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z}},_c=new U,Ph=new xn,Vt=class{static{this.prototype.isMatrix3=!0}constructor(t,e,n,s,r,a,o,c,l){this.elements=[1,0,0,0,1,0,0,0,1],t!==void 0&&this.set(t,e,n,s,r,a,o,c,l)}set(t,e,n,s,r,a,o,c,l){let h=this.elements;return h[0]=t,h[1]=s,h[2]=o,h[3]=e,h[4]=r,h[5]=c,h[6]=n,h[7]=a,h[8]=l,this}identity(){return this.set(1,0,0,0,1,0,0,0,1),this}copy(t){let e=this.elements,n=t.elements;return e[0]=n[0],e[1]=n[1],e[2]=n[2],e[3]=n[3],e[4]=n[4],e[5]=n[5],e[6]=n[6],e[7]=n[7],e[8]=n[8],this}extractBasis(t,e,n){return t.setFromMatrix3Column(this,0),e.setFromMatrix3Column(this,1),n.setFromMatrix3Column(this,2),this}setFromMatrix4(t){let e=t.elements;return this.set(e[0],e[4],e[8],e[1],e[5],e[9],e[2],e[6],e[10]),this}multiply(t){return this.multiplyMatrices(this,t)}premultiply(t){return this.multiplyMatrices(t,this)}multiplyMatrices(t,e){let n=t.elements,s=e.elements,r=this.elements,a=n[0],o=n[3],c=n[6],l=n[1],h=n[4],u=n[7],f=n[2],d=n[5],m=n[8],_=s[0],g=s[3],p=s[6],y=s[1],A=s[4],w=s[7],E=s[2],T=s[5],v=s[8];return r[0]=a*_+o*y+c*E,r[3]=a*g+o*A+c*T,r[6]=a*p+o*w+c*v,r[1]=l*_+h*y+u*E,r[4]=l*g+h*A+u*T,r[7]=l*p+h*w+u*v,r[2]=f*_+d*y+m*E,r[5]=f*g+d*A+m*T,r[8]=f*p+d*w+m*v,this}multiplyScalar(t){let e=this.elements;return e[0]*=t,e[3]*=t,e[6]*=t,e[1]*=t,e[4]*=t,e[7]*=t,e[2]*=t,e[5]*=t,e[8]*=t,this}determinant(){let t=this.elements,e=t[0],n=t[1],s=t[2],r=t[3],a=t[4],o=t[5],c=t[6],l=t[7],h=t[8];return e*a*h-e*o*l-n*r*h+n*o*c+s*r*l-s*a*c}invert(){let t=this.elements,e=t[0],n=t[1],s=t[2],r=t[3],a=t[4],o=t[5],c=t[6],l=t[7],h=t[8],u=h*a-o*l,f=o*c-h*r,d=l*r-a*c,m=e*u+n*f+s*d;if(m===0)return this.set(0,0,0,0,0,0,0,0,0);let _=1/m;return t[0]=u*_,t[1]=(s*l-h*n)*_,t[2]=(o*n-s*a)*_,t[3]=f*_,t[4]=(h*e-s*c)*_,t[5]=(s*r-o*e)*_,t[6]=d*_,t[7]=(n*c-l*e)*_,t[8]=(a*e-n*r)*_,this}transpose(){let t,e=this.elements;return t=e[1],e[1]=e[3],e[3]=t,t=e[2],e[2]=e[6],e[6]=t,t=e[5],e[5]=e[7],e[7]=t,this}getNormalMatrix(t){return this.setFromMatrix4(t).invert().transpose()}transposeIntoArray(t){let e=this.elements;return t[0]=e[0],t[1]=e[3],t[2]=e[6],t[3]=e[1],t[4]=e[4],t[5]=e[7],t[6]=e[2],t[7]=e[5],t[8]=e[8],this}setUvTransform(t,e,n,s,r,a,o){let c=Math.cos(r),l=Math.sin(r);return this.set(n*c,n*l,-n*(c*a+l*o)+a+t,-s*l,s*c,-s*(-l*a+c*o)+o+e,0,0,1),this}scale(t,e){return qs("Matrix3: .scale() is deprecated. Use .makeScale() instead."),this.premultiply(yc.makeScale(t,e)),this}rotate(t){return qs("Matrix3: .rotate() is deprecated. Use .makeRotation() instead."),this.premultiply(yc.makeRotation(-t)),this}translate(t,e){return qs("Matrix3: .translate() is deprecated. Use .makeTranslation() instead."),this.premultiply(yc.makeTranslation(t,e)),this}makeTranslation(t,e){return t.isVector2?this.set(1,0,t.x,0,1,t.y,0,0,1):this.set(1,0,t,0,1,e,0,0,1),this}makeRotation(t){let e=Math.cos(t),n=Math.sin(t);return this.set(e,-n,0,n,e,0,0,0,1),this}makeScale(t,e){return this.set(t,0,0,0,e,0,0,0,1),this}equals(t){let e=this.elements,n=t.elements;for(let s=0;s<9;s++)if(e[s]!==n[s])return!1;return!0}fromArray(t,e=0){for(let n=0;n<9;n++)this.elements[n]=t[n+e];return this}toArray(t=[],e=0){let n=this.elements;return t[e]=n[0],t[e+1]=n[1],t[e+2]=n[2],t[e+3]=n[3],t[e+4]=n[4],t[e+5]=n[5],t[e+6]=n[6],t[e+7]=n[7],t[e+8]=n[8],t}clone(){return new this.constructor().fromArray(this.elements)}},yc=new Vt,Ih=new Vt().set(.4123908,.3575843,.1804808,.212639,.7151687,.0721923,.0193308,.1191948,.9505322),Nh=new Vt().set(3.2409699,-1.5373832,-.4986108,-.9692436,1.8759675,.0415551,.0556301,-.203977,1.0569715);function kf(){let i={enabled:!0,workingColorSpace:Ks,spaces:{},convert:function(s,r,a){return this.enabled===!1||r===a||!r||!a||(this.spaces[r].transfer===ue&&(s.r=si(s.r),s.g=si(s.g),s.b=si(s.b)),this.spaces[r].primaries!==this.spaces[a].primaries&&(s.applyMatrix3(this.spaces[r].toXYZ),s.applyMatrix3(this.spaces[a].fromXYZ)),this.spaces[a].transfer===ue&&(s.r=_s(s.r),s.g=_s(s.g),s.b=_s(s.b))),s},workingToColorSpace:function(s,r){return this.convert(s,this.workingColorSpace,r)},colorSpaceToWorking:function(s,r){return this.convert(s,r,this.workingColorSpace)},getPrimaries:function(s){return this.spaces[s].primaries},getTransfer:function(s){return s===ui?$s:this.spaces[s].transfer},getToneMappingMode:function(s){return this.spaces[s].outputColorSpaceConfig.toneMappingMode||"standard"},getLuminanceCoefficients:function(s,r=this.workingColorSpace){return s.fromArray(this.spaces[r].luminanceCoefficients)},define:function(s){Object.assign(this.spaces,s)},_getMatrix:function(s,r,a){return s.copy(this.spaces[a].fromXYZ).multiply(this.spaces[r].toXYZ)},_getDrawingBufferColorSpace:function(s){return this.spaces[s].outputColorSpaceConfig.drawingBufferColorSpace},_getUnpackColorSpace:function(s=this.workingColorSpace){return this.spaces[s].workingColorSpaceConfig.unpackColorSpace}},t=[.64,.33,.3,.6,.15,.06],e=[.2126,.7152,.0722],n=[.3127,.329];return i.define({[Ks]:{primaries:t,whitePoint:n,transfer:$s,toXYZ:Ih,fromXYZ:Nh,luminanceCoefficients:e,workingColorSpaceConfig:{unpackColorSpace:hn},outputColorSpaceConfig:{drawingBufferColorSpace:hn}},[hn]:{primaries:t,whitePoint:n,transfer:ue,toXYZ:Ih,fromXYZ:Nh,luminanceCoefficients:e,outputColorSpaceConfig:{drawingBufferColorSpace:hn}}}),i}var Qt=kf();function si(i){return i<.04045?i*.0773993808:Math.pow(i*.9478672986+.0521327014,2.4)}function _s(i){return i<.0031308?i*12.92:1.055*Math.pow(i,.41666)-.055}var ns,Ra=class{static getDataURL(t,e="image/png"){if(/^data:/i.test(t.src)||typeof HTMLCanvasElement>"u")return t.src;let n;if(t instanceof HTMLCanvasElement)n=t;else{ns===void 0&&(ns=js("canvas")),ns.width=t.width,ns.height=t.height;let s=ns.getContext("2d");t instanceof ImageData?s.putImageData(t,0,0):s.drawImage(t,0,0,t.width,t.height),n=ns}return n.toDataURL(e)}static sRGBToLinear(t){if(typeof HTMLImageElement<"u"&&t instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&t instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&t instanceof ImageBitmap){let e=js("canvas");e.width=t.width,e.height=t.height;let n=e.getContext("2d");n.drawImage(t,0,0,t.width,t.height);let s=n.getImageData(0,0,t.width,t.height),r=s.data;for(let a=0;a<r.length;a++)r[a]=si(r[a]/255)*255;return n.putImageData(s,0,0),e}else if(t.data){let e=t.data.slice(0);for(let n=0;n<e.length;n++)e instanceof Uint8Array||e instanceof Uint8ClampedArray?e[n]=Math.floor(si(e[n]/255)*255):e[n]=si(e[n]);return{data:e,width:t.width,height:t.height}}else return Ft("ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied."),t}},zf=0,ws=class{constructor(t=null){this.isTextureSource=!0,Object.defineProperty(this,"id",{value:zf++}),this.uuid=Ni(),this.data=t,this.dataReady=!0,this.version=0}getSize(t){let e=this.data;return typeof HTMLVideoElement<"u"&&e instanceof HTMLVideoElement?t.set(e.videoWidth,e.videoHeight,0):typeof VideoFrame<"u"&&e instanceof VideoFrame?t.set(e.displayWidth,e.displayHeight,0):e!==null?t.set(e.width||0,e.height||0,e.depth||0):t.set(0,0,0),t}set needsUpdate(t){t===!0&&this.version++}toJSON(t){let e=t===void 0||typeof t=="string";if(!e&&t.images[this.uuid]!==void 0)return t.images[this.uuid];let n={uuid:this.uuid,url:""},s=this.data;if(s!==null){let r;if(Array.isArray(s)){r=[];for(let a=0,o=s.length;a<o;a++)s[a].isDataTexture?r.push(bc(s[a].image)):r.push(bc(s[a]))}else r=bc(s);n.url=r}return e||(t.images[this.uuid]=n),n}};function bc(i){return typeof HTMLImageElement<"u"&&i instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&i instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&i instanceof ImageBitmap?Ra.getDataURL(i):i.data?{data:Array.from(i.data),width:i.width,height:i.height,type:i.data.constructor.name}:(Ft("Texture: Unable to serialize Texture."),{})}var Hf=0,Mc=new U,dn=class i extends Nn{constructor(t=i.DEFAULT_IMAGE,e=i.DEFAULT_MAPPING,n=gn,s=gn,r=We,a=li,o=Bn,c=sn,l=i.DEFAULT_ANISOTROPY,h=ui){super(),this.isTexture=!0,Object.defineProperty(this,"id",{value:Hf++}),this.uuid=Ni(),this.name="",this.source=new ws(t),this.mipmaps=[],this.mapping=e,this.channel=0,this.wrapS=n,this.wrapT=s,this.magFilter=r,this.minFilter=a,this.anisotropy=l,this.format=o,this.internalFormat=null,this.type=c,this.offset=new Ut(0,0),this.repeat=new Ut(1,1),this.center=new Ut(0,0),this.rotation=0,this.matrixAutoUpdate=!0,this.matrix=new Vt,this.generateMipmaps=!0,this.mipmapsAutoUpdate=!0,this.premultiplyAlpha=!1,this.flipY=!0,this.unpackAlignment=4,this.colorSpace=h,this.userData={},this.updateRanges=[],this.version=0,this.onUpdate=null,this.renderTarget=null,this.isRenderTargetTexture=!1,this.isArrayTexture=!!(t&&t.depth&&t.depth>1),this.pmremVersion=0,this.isPMREMTexture=!1,this.normalized=!1}get width(){return this.source.getSize(Mc).x}get height(){return this.source.getSize(Mc).y}get depth(){return this.source.getSize(Mc).z}get image(){return this.source.data}set image(t){this.source.data=t}updateMatrix(){this.matrix.setUvTransform(this.offset.x,this.offset.y,this.repeat.x,this.repeat.y,this.rotation,this.center.x,this.center.y)}addUpdateRange(t,e){this.updateRanges.push({start:t,count:e})}clearUpdateRanges(){this.updateRanges.length=0}clone(){return new this.constructor().copy(this)}copy(t){return this.name=t.name,this.source=t.source,this.mipmaps=t.mipmaps.slice(0),this.mapping=t.mapping,this.channel=t.channel,this.wrapS=t.wrapS,this.wrapT=t.wrapT,this.magFilter=t.magFilter,this.minFilter=t.minFilter,this.anisotropy=t.anisotropy,this.format=t.format,this.internalFormat=t.internalFormat,this.type=t.type,this.normalized=t.normalized,this.offset.copy(t.offset),this.repeat.copy(t.repeat),this.center.copy(t.center),this.rotation=t.rotation,this.matrixAutoUpdate=t.matrixAutoUpdate,this.matrix.copy(t.matrix),this.generateMipmaps=t.generateMipmaps,this.mipmapsAutoUpdate=t.mipmapsAutoUpdate,this.premultiplyAlpha=t.premultiplyAlpha,this.flipY=t.flipY,this.unpackAlignment=t.unpackAlignment,this.colorSpace=t.colorSpace,this.renderTarget=t.renderTarget,this.isRenderTargetTexture=t.isRenderTargetTexture,this.isPMREMTexture=t.isPMREMTexture,this.isArrayTexture=t.isArrayTexture,this.userData=JSON.parse(JSON.stringify(t.userData)),this.needsUpdate=!0,this}setValues(t){for(let e in t){let n=t[e];if(n===void 0){Ft(`Texture.setValues(): parameter '${e}' has value of undefined.`);continue}let s=this[e];if(s===void 0){Ft(`Texture.setValues(): property '${e}' does not exist.`);continue}s&&n&&s.isVector2&&n.isVector2||s&&n&&s.isVector3&&n.isVector3||s&&n&&s.isMatrix3&&n.isMatrix3?s.copy(n):this[e]=n}}toJSON(t){let e=t===void 0||typeof t=="string";if(!e&&t.textures[this.uuid]!==void 0)return t.textures[this.uuid];let n={metadata:{version:4.7,type:"Texture",generator:"Texture.toJSON"},uuid:this.uuid,name:this.name,image:this.source.toJSON(t).uuid,mapping:this.mapping,channel:this.channel,repeat:[this.repeat.x,this.repeat.y],offset:[this.offset.x,this.offset.y],center:[this.center.x,this.center.y],rotation:this.rotation,wrap:[this.wrapS,this.wrapT],format:this.format,internalFormat:this.internalFormat,type:this.type,normalized:this.normalized,colorSpace:this.colorSpace,minFilter:this.minFilter,magFilter:this.magFilter,anisotropy:this.anisotropy,flipY:this.flipY,generateMipmaps:this.generateMipmaps,mipmapsAutoUpdate:this.mipmapsAutoUpdate,premultiplyAlpha:this.premultiplyAlpha,unpackAlignment:this.unpackAlignment};return Object.keys(this.userData).length>0&&(n.userData=this.userData),e||(t.textures[this.uuid]=n),n}dispose(){this.dispatchEvent({type:"dispose"})}transformUv(t){if(this.mapping!==ll)return t;if(t.applyMatrix3(this.matrix),t.x<0||t.x>1)switch(this.wrapS){case Ea:t.x=t.x-Math.floor(t.x);break;case gn:t.x=t.x<0?0:1;break;case Ta:Math.abs(Math.floor(t.x)%2)===1?t.x=Math.ceil(t.x)-t.x:t.x=t.x-Math.floor(t.x);break}if(t.y<0||t.y>1)switch(this.wrapT){case Ea:t.y=t.y-Math.floor(t.y);break;case gn:t.y=t.y<0?0:1;break;case Ta:Math.abs(Math.floor(t.y)%2)===1?t.y=Math.ceil(t.y)-t.y:t.y=t.y-Math.floor(t.y);break}return this.flipY&&(t.y=1-t.y),t}set needsUpdate(t){t===!0&&(this.version++,this.source.needsUpdate=!0)}set needsPMREMUpdate(t){t===!0&&this.pmremVersion++}};dn.DEFAULT_IMAGE=null;dn.DEFAULT_MAPPING=ll;dn.DEFAULT_ANISOTROPY=1;var re=class{static{this.prototype.isVector4=!0}constructor(t=0,e=0,n=0,s=1){this.x=t,this.y=e,this.z=n,this.w=s}get width(){return this.z}set width(t){this.z=t}get height(){return this.w}set height(t){this.w=t}set(t,e,n,s){return this.x=t,this.y=e,this.z=n,this.w=s,this}setScalar(t){return this.x=t,this.y=t,this.z=t,this.w=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setZ(t){return this.z=t,this}setW(t){return this.w=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;case 2:this.z=e;break;case 3:this.w=e;break;default:throw new Error("THREE.Vector4: index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;case 2:return this.z;case 3:return this.w;default:throw new Error("THREE.Vector4: index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y,this.z,this.w)}copy(t){return this.x=t.x,this.y=t.y,this.z=t.z,this.w=t.w!==void 0?t.w:1,this}add(t){return this.x+=t.x,this.y+=t.y,this.z+=t.z,this.w+=t.w,this}addScalar(t){return this.x+=t,this.y+=t,this.z+=t,this.w+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this.z=t.z+e.z,this.w=t.w+e.w,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this.z+=t.z*e,this.w+=t.w*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this.z-=t.z,this.w-=t.w,this}subScalar(t){return this.x-=t,this.y-=t,this.z-=t,this.w-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this.z=t.z-e.z,this.w=t.w-e.w,this}multiply(t){return this.x*=t.x,this.y*=t.y,this.z*=t.z,this.w*=t.w,this}multiplyScalar(t){return this.x*=t,this.y*=t,this.z*=t,this.w*=t,this}applyMatrix4(t){let e=this.x,n=this.y,s=this.z,r=this.w,a=t.elements;return this.x=a[0]*e+a[4]*n+a[8]*s+a[12]*r,this.y=a[1]*e+a[5]*n+a[9]*s+a[13]*r,this.z=a[2]*e+a[6]*n+a[10]*s+a[14]*r,this.w=a[3]*e+a[7]*n+a[11]*s+a[15]*r,this}divide(t){return this.x/=t.x,this.y/=t.y,this.z/=t.z,this.w/=t.w,this}divideScalar(t){return this.multiplyScalar(1/t)}setAxisAngleFromQuaternion(t){this.w=2*Math.acos(t.w);let e=Math.sqrt(1-t.w*t.w);return e<1e-4?(this.x=1,this.y=0,this.z=0):(this.x=t.x/e,this.y=t.y/e,this.z=t.z/e),this}setAxisAngleFromRotationMatrix(t){let e,n,s,r,c=t.elements,l=c[0],h=c[4],u=c[8],f=c[1],d=c[5],m=c[9],_=c[2],g=c[6],p=c[10];if(Math.abs(h-f)<.01&&Math.abs(u-_)<.01&&Math.abs(m-g)<.01){if(Math.abs(h+f)<.1&&Math.abs(u+_)<.1&&Math.abs(m+g)<.1&&Math.abs(l+d+p-3)<.1)return this.set(1,0,0,0),this;e=Math.PI;let A=(l+1)/2,w=(d+1)/2,E=(p+1)/2,T=(h+f)/4,v=(u+_)/4,M=(m+g)/4;return A>w&&A>E?A<.01?(n=0,s=.707106781,r=.707106781):(n=Math.sqrt(A),s=T/n,r=v/n):w>E?w<.01?(n=.707106781,s=0,r=.707106781):(s=Math.sqrt(w),n=T/s,r=M/s):E<.01?(n=.707106781,s=.707106781,r=0):(r=Math.sqrt(E),n=v/r,s=M/r),this.set(n,s,r,e),this}let y=Math.sqrt((g-m)*(g-m)+(u-_)*(u-_)+(f-h)*(f-h));return Math.abs(y)<.001&&(y=1),this.x=(g-m)/y,this.y=(u-_)/y,this.z=(f-h)/y,this.w=Math.acos((l+d+p-1)/2),this}setFromMatrixPosition(t){let e=t.elements;return this.x=e[12],this.y=e[13],this.z=e[14],this.w=e[15],this}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this.z=Math.min(this.z,t.z),this.w=Math.min(this.w,t.w),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this.z=Math.max(this.z,t.z),this.w=Math.max(this.w,t.w),this}clamp(t,e){return this.x=Xt(this.x,t.x,e.x),this.y=Xt(this.y,t.y,e.y),this.z=Xt(this.z,t.z,e.z),this.w=Xt(this.w,t.w,e.w),this}clampScalar(t,e){return this.x=Xt(this.x,t,e),this.y=Xt(this.y,t,e),this.z=Xt(this.z,t,e),this.w=Xt(this.w,t,e),this}clampLength(t,e){let n=this.length();return this.divideScalar(n||1).multiplyScalar(Xt(n,t,e))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this.w=Math.floor(this.w),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this.w=Math.ceil(this.w),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this.w=Math.round(this.w),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this.w=Math.trunc(this.w),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this.w=-this.w,this}dot(t){return this.x*t.x+this.y*t.y+this.z*t.z+this.w*t.w}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)+Math.abs(this.w)}normalize(){return this.divideScalar(this.length()||1)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this.z+=(t.z-this.z)*e,this.w+=(t.w-this.w)*e,this}lerpVectors(t,e,n){return this.x=t.x+(e.x-t.x)*n,this.y=t.y+(e.y-t.y)*n,this.z=t.z+(e.z-t.z)*n,this.w=t.w+(e.w-t.w)*n,this}equals(t){return t.x===this.x&&t.y===this.y&&t.z===this.z&&t.w===this.w}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this.z=t[e+2],this.w=t[e+3],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t[e+2]=this.z,t[e+3]=this.w,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this.z=t.getZ(e),this.w=t.getW(e),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this.w=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z,yield this.w}},Ca=class extends Nn{constructor(t=1,e=1,n={}){super(),n=Object.assign({generateMipmaps:!1,internalFormat:null,minFilter:We,depthBuffer:!0,stencilBuffer:!1,resolveColorBuffer:!0,resolveDepthBuffer:!0,resolveStencilBuffer:!0,storeMultisampledColorBuffer:!0,storeMultisampledDepthBuffer:!0,storeMultisampledStencilBuffer:!0,depthTexture:null,samples:0,count:1,depth:1,multiview:!1,useArrayDepthTexture:!1},n),this.isRenderTarget=!0,this.width=t,this.height=e,this.depth=n.depth,this.scissor=new re(0,0,t,e),this.scissorTest=!1,this.viewport=new re(0,0,t,e),this.textures=[];let s=n.count;for(let r=0;r<s;r++)this.textures[r]=new dn({width:t,height:e,depth:n.depth}),this.textures[r].isRenderTargetTexture=!0,this.textures[r].renderTarget=this;this._setTextureOptions(n),this.depthBuffer=n.depthBuffer,this.stencilBuffer=n.stencilBuffer,this.resolveColorBuffer=n.resolveColorBuffer,this.resolveDepthBuffer=n.resolveDepthBuffer,this.resolveStencilBuffer=n.resolveStencilBuffer,this.storeMultisampledColorBuffer=n.storeMultisampledColorBuffer,this.storeMultisampledDepthBuffer=n.storeMultisampledDepthBuffer,this.storeMultisampledStencilBuffer=n.storeMultisampledStencilBuffer,this._depthTexture=null,this.depthTexture=n.depthTexture,this.samples=n.samples,this.multiview=n.multiview,this.useArrayDepthTexture=n.useArrayDepthTexture}_setTextureOptions(t={}){let e={minFilter:We,generateMipmaps:!1,flipY:!1,internalFormat:null};t.mapping!==void 0&&(e.mapping=t.mapping),t.wrapS!==void 0&&(e.wrapS=t.wrapS),t.wrapT!==void 0&&(e.wrapT=t.wrapT),t.wrapR!==void 0&&(e.wrapR=t.wrapR),t.magFilter!==void 0&&(e.magFilter=t.magFilter),t.minFilter!==void 0&&(e.minFilter=t.minFilter),t.format!==void 0&&(e.format=t.format),t.type!==void 0&&(e.type=t.type),t.anisotropy!==void 0&&(e.anisotropy=t.anisotropy),t.colorSpace!==void 0&&(e.colorSpace=t.colorSpace),t.flipY!==void 0&&(e.flipY=t.flipY),t.generateMipmaps!==void 0&&(e.generateMipmaps=t.generateMipmaps),t.mipmapsAutoUpdate!==void 0&&(e.mipmapsAutoUpdate=t.mipmapsAutoUpdate),t.internalFormat!==void 0&&(e.internalFormat=t.internalFormat);for(let n=0;n<this.textures.length;n++)this.textures[n].setValues(e)}get texture(){return this.textures[0]}set texture(t){this.textures[0]=t}set depthTexture(t){this._depthTexture!==null&&this._depthTexture.renderTarget===this&&(this._depthTexture.renderTarget=null),t!==null&&t.renderTarget===null&&(t.renderTarget=this),this._depthTexture=t}get depthTexture(){return this._depthTexture}setSize(t,e,n=1){if(this.width!==t||this.height!==e||this.depth!==n){this.width=t,this.height=e,this.depth=n;for(let s=0,r=this.textures.length;s<r;s++)this.textures[s].image.width=t,this.textures[s].image.height=e,this.textures[s].image.depth=n,this.textures[s].isData3DTexture!==!0&&(this.textures[s].isArrayTexture=this.textures[s].image.depth>1);this.dispose()}this.viewport.set(0,0,t,e),this.scissor.set(0,0,t,e)}clone(){return new this.constructor().copy(this)}copy(t){this.width=t.width,this.height=t.height,this.depth=t.depth,this.scissor.copy(t.scissor),this.scissorTest=t.scissorTest,this.viewport.copy(t.viewport),this.textures.length=0;for(let e=0,n=t.textures.length;e<n;e++){this.textures[e]=t.textures[e].clone(),this.textures[e].isRenderTargetTexture=!0,this.textures[e].renderTarget=this;let s=Object.assign({},t.textures[e].image);this.textures[e].source=new ws(s)}if(this.depthBuffer=t.depthBuffer,this.stencilBuffer=t.stencilBuffer,this.resolveColorBuffer=t.resolveColorBuffer,this.resolveDepthBuffer=t.resolveDepthBuffer,this.resolveStencilBuffer=t.resolveStencilBuffer,this.storeMultisampledColorBuffer=t.storeMultisampledColorBuffer,this.storeMultisampledDepthBuffer=t.storeMultisampledDepthBuffer,this.storeMultisampledStencilBuffer=t.storeMultisampledStencilBuffer,t.depthTexture!==null)if(t.depthTexture.renderTarget===t){let e=t.depthTexture.clone();e.renderTarget=null,this.depthTexture=e}else this.depthTexture=t.depthTexture;else this.depthTexture=null;return this.samples=t.samples,this.multiview=t.multiview,this.useArrayDepthTexture=t.useArrayDepthTexture,this}dispose(){this.dispatchEvent({type:"dispose"})}},vn=class extends Ca{constructor(t=1,e=1,n={}){super(t,e,n),this.isWebGLRenderTarget=!0}},tr=class extends dn{constructor(t=null,e=1,n=1,s=1){super(null),this.isDataArrayTexture=!0,this.image={data:t,width:e,height:n,depth:s},this.magFilter=Ge,this.minFilter=Ge,this.wrapR=gn,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1,this.layerUpdates=new Set}copy(t){return super.copy(t),this.wrapR=t.wrapR,this}addLayerUpdate(t){this.layerUpdates.add(t)}clearLayerUpdates(){this.layerUpdates.clear()}};var Pa=class extends dn{constructor(t=null,e=1,n=1,s=1){super(null),this.isData3DTexture=!0,this.image={data:t,width:e,height:n,depth:s},this.magFilter=Ge,this.minFilter=Ge,this.wrapR=gn,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}copy(t){return super.copy(t),this.wrapR=t.wrapR,this}};var ce=class i{static{this.prototype.isMatrix4=!0}constructor(t,e,n,s,r,a,o,c,l,h,u,f,d,m,_,g){this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],t!==void 0&&this.set(t,e,n,s,r,a,o,c,l,h,u,f,d,m,_,g)}set(t,e,n,s,r,a,o,c,l,h,u,f,d,m,_,g){let p=this.elements;return p[0]=t,p[4]=e,p[8]=n,p[12]=s,p[1]=r,p[5]=a,p[9]=o,p[13]=c,p[2]=l,p[6]=h,p[10]=u,p[14]=f,p[3]=d,p[7]=m,p[11]=_,p[15]=g,this}identity(){return this.set(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),this}clone(){return new i().fromArray(this.elements)}copy(t){let e=this.elements,n=t.elements;return e[0]=n[0],e[1]=n[1],e[2]=n[2],e[3]=n[3],e[4]=n[4],e[5]=n[5],e[6]=n[6],e[7]=n[7],e[8]=n[8],e[9]=n[9],e[10]=n[10],e[11]=n[11],e[12]=n[12],e[13]=n[13],e[14]=n[14],e[15]=n[15],this}copyPosition(t){let e=this.elements,n=t.elements;return e[12]=n[12],e[13]=n[13],e[14]=n[14],this}setFromMatrix3(t){let e=t.elements;return this.set(e[0],e[3],e[6],0,e[1],e[4],e[7],0,e[2],e[5],e[8],0,0,0,0,1),this}extractBasis(t,e,n){return this.determinantAffine()===0?(t.set(1,0,0),e.set(0,1,0),n.set(0,0,1),this):(t.setFromMatrixColumn(this,0),e.setFromMatrixColumn(this,1),n.setFromMatrixColumn(this,2),this)}makeBasis(t,e,n){return this.set(t.x,e.x,n.x,0,t.y,e.y,n.y,0,t.z,e.z,n.z,0,0,0,0,1),this}extractRotation(t){if(t.determinantAffine()===0)return this.identity();let e=this.elements,n=t.elements,s=1/is.setFromMatrixColumn(t,0).length(),r=1/is.setFromMatrixColumn(t,1).length(),a=1/is.setFromMatrixColumn(t,2).length();return e[0]=n[0]*s,e[1]=n[1]*s,e[2]=n[2]*s,e[3]=0,e[4]=n[4]*r,e[5]=n[5]*r,e[6]=n[6]*r,e[7]=0,e[8]=n[8]*a,e[9]=n[9]*a,e[10]=n[10]*a,e[11]=0,e[12]=0,e[13]=0,e[14]=0,e[15]=1,this}makeRotationFromEuler(t){let e=this.elements,n=t.x,s=t.y,r=t.z,a=Math.cos(n),o=Math.sin(n),c=Math.cos(s),l=Math.sin(s),h=Math.cos(r),u=Math.sin(r);if(t.order==="XYZ"){let f=a*h,d=a*u,m=o*h,_=o*u;e[0]=c*h,e[4]=-c*u,e[8]=l,e[1]=d+m*l,e[5]=f-_*l,e[9]=-o*c,e[2]=_-f*l,e[6]=m+d*l,e[10]=a*c}else if(t.order==="YXZ"){let f=c*h,d=c*u,m=l*h,_=l*u;e[0]=f+_*o,e[4]=m*o-d,e[8]=a*l,e[1]=a*u,e[5]=a*h,e[9]=-o,e[2]=d*o-m,e[6]=_+f*o,e[10]=a*c}else if(t.order==="ZXY"){let f=c*h,d=c*u,m=l*h,_=l*u;e[0]=f-_*o,e[4]=-a*u,e[8]=m+d*o,e[1]=d+m*o,e[5]=a*h,e[9]=_-f*o,e[2]=-a*l,e[6]=o,e[10]=a*c}else if(t.order==="ZYX"){let f=a*h,d=a*u,m=o*h,_=o*u;e[0]=c*h,e[4]=m*l-d,e[8]=f*l+_,e[1]=c*u,e[5]=_*l+f,e[9]=d*l-m,e[2]=-l,e[6]=o*c,e[10]=a*c}else if(t.order==="YZX"){let f=a*c,d=a*l,m=o*c,_=o*l;e[0]=c*h,e[4]=_-f*u,e[8]=m*u+d,e[1]=u,e[5]=a*h,e[9]=-o*h,e[2]=-l*h,e[6]=d*u+m,e[10]=f-_*u}else if(t.order==="XZY"){let f=a*c,d=a*l,m=o*c,_=o*l;e[0]=c*h,e[4]=-u,e[8]=l*h,e[1]=f*u+_,e[5]=a*h,e[9]=d*u-m,e[2]=m*u-d,e[6]=o*h,e[10]=_*u+f}return e[3]=0,e[7]=0,e[11]=0,e[12]=0,e[13]=0,e[14]=0,e[15]=1,this}makeRotationFromQuaternion(t){return this.compose(Vf,t,Gf)}lookAt(t,e,n){let s=this.elements;return pn.subVectors(t,e),pn.lengthSq()===0&&(pn.z=1),pn.normalize(),vi.crossVectors(n,pn),vi.lengthSq()===0&&(Math.abs(n.z)===1?pn.x+=1e-4:pn.z+=1e-4,pn.normalize(),vi.crossVectors(n,pn)),vi.normalize(),Gr.crossVectors(pn,vi),s[0]=vi.x,s[4]=Gr.x,s[8]=pn.x,s[1]=vi.y,s[5]=Gr.y,s[9]=pn.y,s[2]=vi.z,s[6]=Gr.z,s[10]=pn.z,this}multiply(t){return this.multiplyMatrices(this,t)}premultiply(t){return this.multiplyMatrices(t,this)}multiplyMatrices(t,e){let n=t.elements,s=e.elements,r=this.elements,a=n[0],o=n[4],c=n[8],l=n[12],h=n[1],u=n[5],f=n[9],d=n[13],m=n[2],_=n[6],g=n[10],p=n[14],y=n[3],A=n[7],w=n[11],E=n[15],T=s[0],v=s[4],M=s[8],D=s[12],C=s[1],I=s[5],L=s[9],H=s[13],P=s[2],V=s[6],G=s[10],F=s[14],Y=s[3],z=s[7],Z=s[11],j=s[15];return r[0]=a*T+o*C+c*P+l*Y,r[4]=a*v+o*I+c*V+l*z,r[8]=a*M+o*L+c*G+l*Z,r[12]=a*D+o*H+c*F+l*j,r[1]=h*T+u*C+f*P+d*Y,r[5]=h*v+u*I+f*V+d*z,r[9]=h*M+u*L+f*G+d*Z,r[13]=h*D+u*H+f*F+d*j,r[2]=m*T+_*C+g*P+p*Y,r[6]=m*v+_*I+g*V+p*z,r[10]=m*M+_*L+g*G+p*Z,r[14]=m*D+_*H+g*F+p*j,r[3]=y*T+A*C+w*P+E*Y,r[7]=y*v+A*I+w*V+E*z,r[11]=y*M+A*L+w*G+E*Z,r[15]=y*D+A*H+w*F+E*j,this}multiplyScalar(t){let e=this.elements;return e[0]*=t,e[4]*=t,e[8]*=t,e[12]*=t,e[1]*=t,e[5]*=t,e[9]*=t,e[13]*=t,e[2]*=t,e[6]*=t,e[10]*=t,e[14]*=t,e[3]*=t,e[7]*=t,e[11]*=t,e[15]*=t,this}determinant(){let t=this.elements,e=t[0],n=t[4],s=t[8],r=t[12],a=t[1],o=t[5],c=t[9],l=t[13],h=t[2],u=t[6],f=t[10],d=t[14],m=t[3],_=t[7],g=t[11],p=t[15],y=c*d-l*f,A=o*d-l*u,w=o*f-c*u,E=a*d-l*h,T=a*f-c*h,v=a*u-o*h;return e*(_*y-g*A+p*w)-n*(m*y-g*E+p*T)+s*(m*A-_*E+p*v)-r*(m*w-_*T+g*v)}determinantAffine(){let t=this.elements,e=t[0],n=t[4],s=t[8],r=t[1],a=t[5],o=t[9],c=t[2],l=t[6],h=t[10];return e*(a*h-o*l)-n*(r*h-o*c)+s*(r*l-a*c)}transpose(){let t=this.elements,e;return e=t[1],t[1]=t[4],t[4]=e,e=t[2],t[2]=t[8],t[8]=e,e=t[6],t[6]=t[9],t[9]=e,e=t[3],t[3]=t[12],t[12]=e,e=t[7],t[7]=t[13],t[13]=e,e=t[11],t[11]=t[14],t[14]=e,this}setPosition(t,e,n){let s=this.elements;return t.isVector3?(s[12]=t.x,s[13]=t.y,s[14]=t.z):(s[12]=t,s[13]=e,s[14]=n),this}invert(){let t=this.elements,e=t[0],n=t[1],s=t[2],r=t[3],a=t[4],o=t[5],c=t[6],l=t[7],h=t[8],u=t[9],f=t[10],d=t[11],m=t[12],_=t[13],g=t[14],p=t[15],y=e*o-n*a,A=e*c-s*a,w=e*l-r*a,E=n*c-s*o,T=n*l-r*o,v=s*l-r*c,M=h*_-u*m,D=h*g-f*m,C=h*p-d*m,I=u*g-f*_,L=u*p-d*_,H=f*p-d*g,P=y*H-A*L+w*I+E*C-T*D+v*M;if(P===0)return this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);let V=1/P;return t[0]=(o*H-c*L+l*I)*V,t[1]=(s*L-n*H-r*I)*V,t[2]=(_*v-g*T+p*E)*V,t[3]=(f*T-u*v-d*E)*V,t[4]=(c*C-a*H-l*D)*V,t[5]=(e*H-s*C+r*D)*V,t[6]=(g*w-m*v-p*A)*V,t[7]=(h*v-f*w+d*A)*V,t[8]=(a*L-o*C+l*M)*V,t[9]=(n*C-e*L-r*M)*V,t[10]=(m*T-_*w+p*y)*V,t[11]=(u*w-h*T-d*y)*V,t[12]=(o*D-a*I-c*M)*V,t[13]=(e*I-n*D+s*M)*V,t[14]=(_*A-m*E-g*y)*V,t[15]=(h*E-u*A+f*y)*V,this}scale(t){let e=this.elements,n=t.x,s=t.y,r=t.z;return e[0]*=n,e[4]*=s,e[8]*=r,e[1]*=n,e[5]*=s,e[9]*=r,e[2]*=n,e[6]*=s,e[10]*=r,e[3]*=n,e[7]*=s,e[11]*=r,this}getMaxScaleOnAxis(){let t=this.elements,e=t[0]*t[0]+t[1]*t[1]+t[2]*t[2],n=t[4]*t[4]+t[5]*t[5]+t[6]*t[6],s=t[8]*t[8]+t[9]*t[9]+t[10]*t[10];return Math.sqrt(Math.max(e,n,s))}makeTranslation(t,e,n){return t.isVector3?this.set(1,0,0,t.x,0,1,0,t.y,0,0,1,t.z,0,0,0,1):this.set(1,0,0,t,0,1,0,e,0,0,1,n,0,0,0,1),this}makeRotationX(t){let e=Math.cos(t),n=Math.sin(t);return this.set(1,0,0,0,0,e,-n,0,0,n,e,0,0,0,0,1),this}makeRotationY(t){let e=Math.cos(t),n=Math.sin(t);return this.set(e,0,n,0,0,1,0,0,-n,0,e,0,0,0,0,1),this}makeRotationZ(t){let e=Math.cos(t),n=Math.sin(t);return this.set(e,-n,0,0,n,e,0,0,0,0,1,0,0,0,0,1),this}makeRotationAxis(t,e){let n=Math.cos(e),s=Math.sin(e),r=1-n,a=t.x,o=t.y,c=t.z,l=r*a,h=r*o;return this.set(l*a+n,l*o-s*c,l*c+s*o,0,l*o+s*c,h*o+n,h*c-s*a,0,l*c-s*o,h*c+s*a,r*c*c+n,0,0,0,0,1),this}makeScale(t,e,n){return this.set(t,0,0,0,0,e,0,0,0,0,n,0,0,0,0,1),this}makeShear(t,e,n,s,r,a){return this.set(1,n,r,0,t,1,a,0,e,s,1,0,0,0,0,1),this}compose(t,e,n){let s=this.elements,r=e._x,a=e._y,o=e._z,c=e._w,l=r+r,h=a+a,u=o+o,f=r*l,d=r*h,m=r*u,_=a*h,g=a*u,p=o*u,y=c*l,A=c*h,w=c*u,E=n.x,T=n.y,v=n.z;return s[0]=(1-(_+p))*E,s[1]=(d+w)*E,s[2]=(m-A)*E,s[3]=0,s[4]=(d-w)*T,s[5]=(1-(f+p))*T,s[6]=(g+y)*T,s[7]=0,s[8]=(m+A)*v,s[9]=(g-y)*v,s[10]=(1-(f+_))*v,s[11]=0,s[12]=t.x,s[13]=t.y,s[14]=t.z,s[15]=1,this}decompose(t,e,n){let s=this.elements;t.x=s[12],t.y=s[13],t.z=s[14];let r=this.determinantAffine();if(r===0)return n.set(1,1,1),e.identity(),this;let a=is.set(s[0],s[1],s[2]).length(),o=is.set(s[4],s[5],s[6]).length(),c=is.set(s[8],s[9],s[10]).length();r<0&&(a=-a),Cn.copy(this);let l=1/a,h=1/o,u=1/c;return Cn.elements[0]*=l,Cn.elements[1]*=l,Cn.elements[2]*=l,Cn.elements[4]*=h,Cn.elements[5]*=h,Cn.elements[6]*=h,Cn.elements[8]*=u,Cn.elements[9]*=u,Cn.elements[10]*=u,e.setFromRotationMatrix(Cn),n.x=a,n.y=o,n.z=c,this}makePerspective(t,e,n,s,r,a,o=En,c=!1){let l=this.elements,h=2*r/(e-t),u=2*r/(n-s),f=(e+t)/(e-t),d=(n+s)/(n-s),m,_;if(c)m=r/(a-r),_=a*r/(a-r);else if(o===En)m=-(a+r)/(a-r),_=-2*a*r/(a-r);else if(o===bs)m=-a/(a-r),_=-a*r/(a-r);else throw new Error("THREE.Matrix4.makePerspective(): Invalid coordinate system: "+o);return l[0]=h,l[4]=0,l[8]=f,l[12]=0,l[1]=0,l[5]=u,l[9]=d,l[13]=0,l[2]=0,l[6]=0,l[10]=m,l[14]=_,l[3]=0,l[7]=0,l[11]=-1,l[15]=0,this}makeOrthographic(t,e,n,s,r,a,o=En,c=!1){let l=this.elements,h=2/(e-t),u=2/(n-s),f=-(e+t)/(e-t),d=-(n+s)/(n-s),m,_;if(c)m=1/(a-r),_=a/(a-r);else if(o===En)m=-2/(a-r),_=-(a+r)/(a-r);else if(o===bs)m=-1/(a-r),_=-r/(a-r);else throw new Error("THREE.Matrix4.makeOrthographic(): Invalid coordinate system: "+o);return l[0]=h,l[4]=0,l[8]=0,l[12]=f,l[1]=0,l[5]=u,l[9]=0,l[13]=d,l[2]=0,l[6]=0,l[10]=m,l[14]=_,l[3]=0,l[7]=0,l[11]=0,l[15]=1,this}equals(t){let e=this.elements,n=t.elements;for(let s=0;s<16;s++)if(e[s]!==n[s])return!1;return!0}fromArray(t,e=0){for(let n=0;n<16;n++)this.elements[n]=t[n+e];return this}toArray(t=[],e=0){let n=this.elements;return t[e]=n[0],t[e+1]=n[1],t[e+2]=n[2],t[e+3]=n[3],t[e+4]=n[4],t[e+5]=n[5],t[e+6]=n[6],t[e+7]=n[7],t[e+8]=n[8],t[e+9]=n[9],t[e+10]=n[10],t[e+11]=n[11],t[e+12]=n[12],t[e+13]=n[13],t[e+14]=n[14],t[e+15]=n[15],t}},is=new U,Cn=new ce,Vf=new U(0,0,0),Gf=new U(1,1,1),vi=new U,Gr=new U,pn=new U,Lh=new ce,Dh=new xn,Gn=class i{constructor(t=0,e=0,n=0,s=i.DEFAULT_ORDER){this.isEuler=!0,this._x=t,this._y=e,this._z=n,this._order=s}get x(){return this._x}set x(t){this._x=t,this._onChangeCallback()}get y(){return this._y}set y(t){this._y=t,this._onChangeCallback()}get z(){return this._z}set z(t){this._z=t,this._onChangeCallback()}get order(){return this._order}set order(t){this._order=t,this._onChangeCallback()}set(t,e,n,s=this._order){return this._x=t,this._y=e,this._z=n,this._order=s,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._order)}copy(t){return this._x=t._x,this._y=t._y,this._z=t._z,this._order=t._order,this._onChangeCallback(),this}setFromRotationMatrix(t,e=this._order,n=!0){let s=t.elements,r=s[0],a=s[4],o=s[8],c=s[1],l=s[5],h=s[9],u=s[2],f=s[6],d=s[10];switch(e){case"XYZ":this._y=Math.asin(Xt(o,-1,1)),Math.abs(o)<.9999999?(this._x=Math.atan2(-h,d),this._z=Math.atan2(-a,r)):(this._x=Math.atan2(f,l),this._z=0);break;case"YXZ":this._x=Math.asin(-Xt(h,-1,1)),Math.abs(h)<.9999999?(this._y=Math.atan2(o,d),this._z=Math.atan2(c,l)):(this._y=Math.atan2(-u,r),this._z=0);break;case"ZXY":this._x=Math.asin(Xt(f,-1,1)),Math.abs(f)<.9999999?(this._y=Math.atan2(-u,d),this._z=Math.atan2(-a,l)):(this._y=0,this._z=Math.atan2(c,r));break;case"ZYX":this._y=Math.asin(-Xt(u,-1,1)),Math.abs(u)<.9999999?(this._x=Math.atan2(f,d),this._z=Math.atan2(c,r)):(this._x=0,this._z=Math.atan2(-a,l));break;case"YZX":this._z=Math.asin(Xt(c,-1,1)),Math.abs(c)<.9999999?(this._x=Math.atan2(-h,l),this._y=Math.atan2(-u,r)):(this._x=0,this._y=Math.atan2(o,d));break;case"XZY":this._z=Math.asin(-Xt(a,-1,1)),Math.abs(a)<.9999999?(this._x=Math.atan2(f,l),this._y=Math.atan2(o,r)):(this._x=Math.atan2(-h,d),this._y=0);break;default:Ft("Euler: .setFromRotationMatrix() encountered an unknown order: "+e)}return this._order=e,n===!0&&this._onChangeCallback(),this}setFromQuaternion(t,e,n){return Lh.makeRotationFromQuaternion(t),this.setFromRotationMatrix(Lh,e,n)}setFromVector3(t,e=this._order){return this.set(t.x,t.y,t.z,e)}reorder(t){return Dh.setFromEuler(this),this.setFromQuaternion(Dh,t)}equals(t){return t._x===this._x&&t._y===this._y&&t._z===this._z&&t._order===this._order}fromArray(t){return this._x=t[0],this._y=t[1],this._z=t[2],t[3]!==void 0&&(this._order=t[3]),this._onChangeCallback(),this}toArray(t=[],e=0){return t[e]=this._x,t[e+1]=this._y,t[e+2]=this._z,t[e+3]=this._order,t}_onChange(t){return this._onChangeCallback=t,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._order}};Gn.DEFAULT_ORDER="XYZ";var Es=class{constructor(){this.mask=1}set(t){this.mask=(1<<t|0)>>>0}enable(t){this.mask|=1<<t|0}enableAll(){this.mask=-1}toggle(t){this.mask^=1<<t|0}disable(t){this.mask&=~(1<<t|0)}disableAll(){this.mask=0}test(t){return(this.mask&t.mask)!==0}isEnabled(t){return(this.mask&(1<<t|0))!==0}},Wf=0,Uh=new U,ss=new xn,jn=new ce,Wr=new U,zs=new U,Xf=new U,Yf=new xn,Fh=new U(1,0,0),Oh=new U(0,1,0),Bh=new U(0,0,1),kh={type:"added"},qf={type:"removed"},rs={type:"childadded",child:null},Sc={type:"childremoved",child:null},De=class i extends Nn{constructor(){super(),this.isObject3D=!0,Object.defineProperty(this,"id",{value:Wf++}),this.uuid=Ni(),this.name="",this.type="Object3D",this.parent=null,this.children=[],this.up=i.DEFAULT_UP.clone();let t=new U,e=new Gn,n=new xn,s=new U(1,1,1);function r(){n.setFromEuler(e,!1)}function a(){e.setFromQuaternion(n,void 0,!1)}e._onChange(r),n._onChange(a),Object.defineProperties(this,{position:{configurable:!0,enumerable:!0,value:t},rotation:{configurable:!0,enumerable:!0,value:e},quaternion:{configurable:!0,enumerable:!0,value:n},scale:{configurable:!0,enumerable:!0,value:s},modelViewMatrix:{value:new ce},normalMatrix:{value:new Vt}}),this.matrix=new ce,this.matrixWorld=new ce,this.matrixAutoUpdate=i.DEFAULT_MATRIX_AUTO_UPDATE,this.matrixWorldAutoUpdate=i.DEFAULT_MATRIX_WORLD_AUTO_UPDATE,this.matrixWorldNeedsUpdate=!1,this.layers=new Es,this.visible=!0,this.castShadow=!1,this.receiveShadow=!1,this.frustumCulled=!0,this.renderOrder=0,this.animations=[],this.customDepthMaterial=void 0,this.customDistanceMaterial=void 0,this.static=!1,this.userData={},this.pivot=null}onBeforeShadow(){}onAfterShadow(){}onBeforeRender(){}onAfterRender(){}applyMatrix4(t){this.matrixAutoUpdate&&this.updateMatrix(),this.matrix.premultiply(t),this.matrix.decompose(this.position,this.quaternion,this.scale),this.pivot!==null&&this.position.copy(this.pivot).applyMatrix4(this.matrix).sub(this.pivot)}applyQuaternion(t){return this.quaternion.premultiply(t),this}setRotationFromAxisAngle(t,e){this.quaternion.setFromAxisAngle(t,e)}setRotationFromEuler(t){this.quaternion.setFromEuler(t,!0)}setRotationFromMatrix(t){this.quaternion.setFromRotationMatrix(t)}setRotationFromQuaternion(t){this.quaternion.copy(t)}rotateOnAxis(t,e){return ss.setFromAxisAngle(t,e),this.quaternion.multiply(ss),this}rotateOnWorldAxis(t,e){return ss.setFromAxisAngle(t,e),this.quaternion.premultiply(ss),this}rotateX(t){return this.rotateOnAxis(Fh,t)}rotateY(t){return this.rotateOnAxis(Oh,t)}rotateZ(t){return this.rotateOnAxis(Bh,t)}translateOnAxis(t,e){return Uh.copy(t).applyQuaternion(this.quaternion),this.position.add(Uh.multiplyScalar(e)),this}translateX(t){return this.translateOnAxis(Fh,t)}translateY(t){return this.translateOnAxis(Oh,t)}translateZ(t){return this.translateOnAxis(Bh,t)}localToWorld(t){return this.updateWorldMatrix(!0,!1),t.applyMatrix4(this.matrixWorld)}worldToLocal(t){return this.updateWorldMatrix(!0,!1),t.applyMatrix4(jn.copy(this.matrixWorld).invert())}lookAt(t,e,n){t.isVector3?Wr.copy(t):Wr.set(t,e,n);let s=this.parent;this.updateWorldMatrix(!0,!1),zs.setFromMatrixPosition(this.matrixWorld),this.isCamera||this.isLight?jn.lookAt(zs,Wr,this.up):jn.lookAt(Wr,zs,this.up),this.quaternion.setFromRotationMatrix(jn),s&&(jn.extractRotation(s.matrixWorld),ss.setFromRotationMatrix(jn),this.quaternion.premultiply(ss.invert()))}add(t){if(arguments.length>1){for(let e=0;e<arguments.length;e++)this.add(arguments[e]);return this}return t===this?(Ht("Object3D.add: object can't be added as a child of itself.",t),this):(t&&t.isObject3D?(t.removeFromParent(),t.parent=this,this.children.push(t),t.dispatchEvent(kh),rs.child=t,this.dispatchEvent(rs),rs.child=null):Ht("Object3D.add: object not an instance of THREE.Object3D.",t),this)}remove(t){if(arguments.length>1){for(let n=0;n<arguments.length;n++)this.remove(arguments[n]);return this}let e=this.children.indexOf(t);return e!==-1&&(t.parent=null,this.children.splice(e,1),t.dispatchEvent(qf),Sc.child=t,this.dispatchEvent(Sc),Sc.child=null),this}removeFromParent(){let t=this.parent;return t!==null&&t.remove(this),this}clear(){return this.remove(...this.children)}attach(t){return this.updateWorldMatrix(!0,!1),jn.copy(this.matrixWorld).invert(),t.parent!==null&&(t.parent.updateWorldMatrix(!0,!1),jn.multiply(t.parent.matrixWorld)),t.applyMatrix4(jn),t.removeFromParent(),t.parent=this,this.children.push(t),t.updateWorldMatrix(!1,!0),t.dispatchEvent(kh),rs.child=t,this.dispatchEvent(rs),rs.child=null,this}getObjectById(t){return this.getObjectByProperty("id",t)}getObjectByName(t){return this.getObjectByProperty("name",t)}getObjectByProperty(t,e){if(this[t]===e)return this;for(let n=0,s=this.children.length;n<s;n++){let a=this.children[n].getObjectByProperty(t,e);if(a!==void 0)return a}}getObjectsByProperty(t,e,n=[]){this[t]===e&&n.push(this);let s=this.children;for(let r=0,a=s.length;r<a;r++)s[r].getObjectsByProperty(t,e,n);return n}getWorldPosition(t){return this.updateWorldMatrix(!0,!1),t.setFromMatrixPosition(this.matrixWorld)}getWorldQuaternion(t){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(zs,t,Xf),t}getWorldScale(t){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(zs,Yf,t),t}getWorldDirection(t){this.updateWorldMatrix(!0,!1);let e=this.matrixWorld.elements;return t.set(e[8],e[9],e[10]).normalize()}raycast(){}intersectsFrustum(){return!0}traverse(t){t(this);let e=this.children;for(let n=0,s=e.length;n<s;n++)e[n].traverse(t)}traverseVisible(t){if(this.visible===!1)return;t(this);let e=this.children;for(let n=0,s=e.length;n<s;n++)e[n].traverseVisible(t)}traverseAncestors(t){let e=this.parent;e!==null&&(t(e),e.traverseAncestors(t))}updateMatrix(){this.matrix.compose(this.position,this.quaternion,this.scale);let t=this.pivot;if(t!==null){let e=t.x,n=t.y,s=t.z,r=this.matrix.elements;r[12]+=e-r[0]*e-r[4]*n-r[8]*s,r[13]+=n-r[1]*e-r[5]*n-r[9]*s,r[14]+=s-r[2]*e-r[6]*n-r[10]*s}this.matrixWorldNeedsUpdate=!0}updateMatrixWorld(t){this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||t)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,t=!0);let e=this.children;for(let n=0,s=e.length;n<s;n++)e[n].updateMatrixWorld(t)}updateWorldMatrix(t,e,n=!1){let s=this.parent;if(t===!0&&s!==null&&s.updateWorldMatrix(!0,!1),this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||n)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,n=!0),e===!0){let r=this.children;for(let a=0,o=r.length;a<o;a++)r[a].updateWorldMatrix(!1,!0,n)}}toJSON(t){let e=t===void 0||typeof t=="string",n={};e&&(t={geometries:{},materials:{},textures:{},images:{},shapes:{},skeletons:{},animations:{},nodes:{}},n.metadata={version:4.7,type:"Object",generator:"Object3D.toJSON"});let s={};s.uuid=this.uuid,s.type=this.type,s.name=this.name,s.castShadow=this.castShadow,s.receiveShadow=this.receiveShadow,s.visible=this.visible,s.frustumCulled=this.frustumCulled,s.renderOrder=this.renderOrder,s.static=this.static,s.matrixAutoUpdate=this.matrixAutoUpdate,Object.keys(this.userData).length>0&&(s.userData=this.userData),s.layers=this.layers.mask,s.matrix=this.matrix.toArray(),s.up=this.up.toArray(),this.pivot!==null&&(s.pivot=this.pivot.toArray()),this.morphTargetDictionary!==void 0&&(s.morphTargetDictionary=Object.assign({},this.morphTargetDictionary)),this.morphTargetInfluences!==void 0&&(s.morphTargetInfluences=this.morphTargetInfluences.slice()),this.isInstancedMesh&&(s.type="InstancedMesh",s.count=this.count,s.instanceMatrix=this.instanceMatrix.toJSON(),this.instanceColor!==null&&(s.instanceColor=this.instanceColor.toJSON())),this.isBatchedMesh&&(s.type="BatchedMesh",s.perObjectFrustumCulled=this.perObjectFrustumCulled,s.sortObjects=this.sortObjects,s.drawRanges=this._drawRanges,s.reservedRanges=this._reservedRanges,s.geometryInfo=this._geometryInfo.map(o=>({...o,boundingBox:o.boundingBox?o.boundingBox.toJSON():void 0,boundingSphere:o.boundingSphere?o.boundingSphere.toJSON():void 0})),s.instanceInfo=this._instanceInfo.map(o=>({...o})),s.availableInstanceIds=this._availableInstanceIds.slice(),s.availableGeometryIds=this._availableGeometryIds.slice(),s.nextIndexStart=this._nextIndexStart,s.nextVertexStart=this._nextVertexStart,s.geometryCount=this._geometryCount,s.maxInstanceCount=this._maxInstanceCount,s.maxVertexCount=this._maxVertexCount,s.maxIndexCount=this._maxIndexCount,s.geometryInitialized=this._geometryInitialized,s.matricesTexture=this._matricesTexture.toJSON(t),s.indirectTexture=this._indirectTexture.toJSON(t),this._colorsTexture!==null&&(s.colorsTexture=this._colorsTexture.toJSON(t)),this.boundingSphere!==null&&(s.boundingSphere=this.boundingSphere.toJSON()),this.boundingBox!==null&&(s.boundingBox=this.boundingBox.toJSON()));function r(o,c){return o[c.uuid]===void 0&&(o[c.uuid]=c.toJSON(t)),c.uuid}if(this.isScene)this.background&&(this.background.isColor?s.background=this.background.toJSON():this.background.isTexture&&(s.background=this.background.toJSON(t).uuid)),this.environment&&this.environment.isTexture&&this.environment.isRenderTargetTexture!==!0&&(s.environment=this.environment.toJSON(t).uuid);else if(this.isMesh||this.isLine||this.isPoints){s.geometry=r(t.geometries,this.geometry);let o=this.geometry.parameters;if(o!==void 0&&o.shapes!==void 0){let c=o.shapes;if(Array.isArray(c))for(let l=0,h=c.length;l<h;l++){let u=c[l];r(t.shapes,u)}else r(t.shapes,c)}}if(this.isSkinnedMesh&&(s.bindMode=this.bindMode,s.bindMatrix=this.bindMatrix.toArray(),this.skeleton!==void 0&&(r(t.skeletons,this.skeleton),s.skeleton=this.skeleton.uuid)),this.material!==void 0)if(Array.isArray(this.material)){let o=[];for(let c=0,l=this.material.length;c<l;c++)o.push(r(t.materials,this.material[c]));s.material=o}else s.material=r(t.materials,this.material);if(this.children.length>0){s.children=[];for(let o=0;o<this.children.length;o++)s.children.push(this.children[o].toJSON(t).object)}if(this.animations.length>0){s.animations=[];for(let o=0;o<this.animations.length;o++){let c=this.animations[o];s.animations.push(r(t.animations,c))}}if(e){let o=a(t.geometries),c=a(t.materials),l=a(t.textures),h=a(t.images),u=a(t.shapes),f=a(t.skeletons),d=a(t.animations),m=a(t.nodes);o.length>0&&(n.geometries=o),c.length>0&&(n.materials=c),l.length>0&&(n.textures=l),h.length>0&&(n.images=h),u.length>0&&(n.shapes=u),f.length>0&&(n.skeletons=f),d.length>0&&(n.animations=d),m.length>0&&(n.nodes=m)}return n.object=s,n;function a(o){let c=[];for(let l in o){let h=o[l];delete h.metadata,c.push(h)}return c}}clone(t){return new this.constructor().copy(this,t)}copy(t,e=!0){if(this.name=t.name,this.up.copy(t.up),this.position.copy(t.position),this.rotation.order=t.rotation.order,this.quaternion.copy(t.quaternion),this.scale.copy(t.scale),this.pivot=t.pivot!==null?t.pivot.clone():null,this.matrix.copy(t.matrix),this.matrixWorld.copy(t.matrixWorld),this.matrixAutoUpdate=t.matrixAutoUpdate,this.matrixWorldAutoUpdate=t.matrixWorldAutoUpdate,this.matrixWorldNeedsUpdate=t.matrixWorldNeedsUpdate,this.layers.mask=t.layers.mask,this.visible=t.visible,this.castShadow=t.castShadow,this.receiveShadow=t.receiveShadow,this.frustumCulled=t.frustumCulled,this.renderOrder=t.renderOrder,this.static=t.static,this.animations=t.animations.slice(),this.userData=JSON.parse(JSON.stringify(t.userData)),e===!0)for(let n=0;n<t.children.length;n++){let s=t.children[n];this.add(s.clone())}return this}dispose(){this.dispatchEvent({type:"dispose"})}};De.DEFAULT_UP=new U(0,1,0);De.DEFAULT_MATRIX_AUTO_UPDATE=!0;De.DEFAULT_MATRIX_WORLD_AUTO_UPDATE=!0;var ge=class extends De{constructor(){super(),this.isGroup=!0,this.type="Group"}},Zf={type:"move"},Ts=class{constructor(){this._targetRay=null,this._grip=null,this._hand=null}getHandSpace(){return this._hand===null&&(this._hand=new ge,this._hand.matrixAutoUpdate=!1,this._hand.visible=!1,this._hand.joints={},this._hand.inputState={pinching:!1}),this._hand}getTargetRaySpace(){return this._targetRay===null&&(this._targetRay=new ge,this._targetRay.matrixAutoUpdate=!1,this._targetRay.visible=!1,this._targetRay.hasLinearVelocity=!1,this._targetRay.linearVelocity=new U,this._targetRay.hasAngularVelocity=!1,this._targetRay.angularVelocity=new U),this._targetRay}getGripSpace(){return this._grip===null&&(this._grip=new ge,this._grip.matrixAutoUpdate=!1,this._grip.visible=!1,this._grip.hasLinearVelocity=!1,this._grip.linearVelocity=new U,this._grip.hasAngularVelocity=!1,this._grip.angularVelocity=new U,this._grip.eventsEnabled=!1),this._grip}dispatchEvent(t){return this._targetRay!==null&&this._targetRay.dispatchEvent(t),this._grip!==null&&this._grip.dispatchEvent(t),this._hand!==null&&this._hand.dispatchEvent(t),this}connect(t){if(t&&t.hand){let e=this._hand;if(e)for(let n of t.hand.values())this._getHandJoint(e,n)}return this.dispatchEvent({type:"connected",data:t}),this}disconnect(t){return this.dispatchEvent({type:"disconnected",data:t}),this._targetRay!==null&&(this._targetRay.visible=!1),this._grip!==null&&(this._grip.visible=!1),this._hand!==null&&(this._hand.visible=!1),this}update(t,e,n){let s=null,r=null,a=null,o=this._targetRay,c=this._grip,l=this._hand;if(t&&e.session.visibilityState!=="visible-blurred"){if(l&&t.hand){a=!0;for(let _ of t.hand.values()){let g=e.getJointPose(_,n),p=this._getHandJoint(l,_);g!==null&&(p.matrix.fromArray(g.transform.matrix),p.matrix.decompose(p.position,p.quaternion,p.scale),p.matrixWorldNeedsUpdate=!0,p.jointRadius=g.radius),p.visible=g!==null}let h=l.joints["index-finger-tip"],u=l.joints["thumb-tip"],f=h.position.distanceTo(u.position),d=.02,m=.005;l.inputState.pinching&&f>d+m?(l.inputState.pinching=!1,this.dispatchEvent({type:"pinchend",handedness:t.handedness,target:this})):!l.inputState.pinching&&f<=d-m&&(l.inputState.pinching=!0,this.dispatchEvent({type:"pinchstart",handedness:t.handedness,target:this}))}else c!==null&&t.gripSpace&&(r=e.getPose(t.gripSpace,n),r!==null&&(c.matrix.fromArray(r.transform.matrix),c.matrix.decompose(c.position,c.quaternion,c.scale),c.matrixWorldNeedsUpdate=!0,r.linearVelocity?(c.hasLinearVelocity=!0,c.linearVelocity.copy(r.linearVelocity)):c.hasLinearVelocity=!1,r.angularVelocity?(c.hasAngularVelocity=!0,c.angularVelocity.copy(r.angularVelocity)):c.hasAngularVelocity=!1,c.eventsEnabled&&c.dispatchEvent({type:"gripUpdated",data:t,target:this})));o!==null&&(s=e.getPose(t.targetRaySpace,n),s===null&&r!==null&&(s=r),s!==null&&(o.matrix.fromArray(s.transform.matrix),o.matrix.decompose(o.position,o.quaternion,o.scale),o.matrixWorldNeedsUpdate=!0,s.linearVelocity?(o.hasLinearVelocity=!0,o.linearVelocity.copy(s.linearVelocity)):o.hasLinearVelocity=!1,s.angularVelocity?(o.hasAngularVelocity=!0,o.angularVelocity.copy(s.angularVelocity)):o.hasAngularVelocity=!1,this.dispatchEvent(Zf)))}return o!==null&&(o.visible=s!==null),c!==null&&(c.visible=r!==null),l!==null&&(l.visible=a!==null),this}_getHandJoint(t,e){if(t.joints[e.jointName]===void 0){let n=new ge;n.matrixAutoUpdate=!1,n.visible=!1,t.joints[e.jointName]=n,t.add(n)}return t.joints[e.jointName]}},Wu={aliceblue:15792383,antiquewhite:16444375,aqua:65535,aquamarine:8388564,azure:15794175,beige:16119260,bisque:16770244,black:0,blanchedalmond:16772045,blue:255,blueviolet:9055202,brown:10824234,burlywood:14596231,cadetblue:6266528,chartreuse:8388352,chocolate:13789470,coral:16744272,cornflowerblue:6591981,cornsilk:16775388,crimson:14423100,cyan:65535,darkblue:139,darkcyan:35723,darkgoldenrod:12092939,darkgray:11119017,darkgreen:25600,darkgrey:11119017,darkkhaki:12433259,darkmagenta:9109643,darkolivegreen:5597999,darkorange:16747520,darkorchid:10040012,darkred:9109504,darksalmon:15308410,darkseagreen:9419919,darkslateblue:4734347,darkslategray:3100495,darkslategrey:3100495,darkturquoise:52945,darkviolet:9699539,deeppink:16716947,deepskyblue:49151,dimgray:6908265,dimgrey:6908265,dodgerblue:2003199,firebrick:11674146,floralwhite:16775920,forestgreen:2263842,fuchsia:16711935,gainsboro:14474460,ghostwhite:16316671,gold:16766720,goldenrod:14329120,gray:8421504,green:32768,greenyellow:11403055,grey:8421504,honeydew:15794160,hotpink:16738740,indianred:13458524,indigo:4915330,ivory:16777200,khaki:15787660,lavender:15132410,lavenderblush:16773365,lawngreen:8190976,lemonchiffon:16775885,lightblue:11393254,lightcoral:15761536,lightcyan:14745599,lightgoldenrodyellow:16448210,lightgray:13882323,lightgreen:9498256,lightgrey:13882323,lightpink:16758465,lightsalmon:16752762,lightseagreen:2142890,lightskyblue:8900346,lightslategray:7833753,lightslategrey:7833753,lightsteelblue:11584734,lightyellow:16777184,lime:65280,limegreen:3329330,linen:16445670,magenta:16711935,maroon:8388608,mediumaquamarine:6737322,mediumblue:205,mediumorchid:12211667,mediumpurple:9662683,mediumseagreen:3978097,mediumslateblue:8087790,mediumspringgreen:64154,mediumturquoise:4772300,mediumvioletred:13047173,midnightblue:1644912,mintcream:16121850,mistyrose:16770273,moccasin:16770229,navajowhite:16768685,navy:128,oldlace:16643558,olive:8421376,olivedrab:7048739,orange:16753920,orangered:16729344,orchid:14315734,palegoldenrod:15657130,palegreen:10025880,paleturquoise:11529966,palevioletred:14381203,papayawhip:16773077,peachpuff:16767673,peru:13468991,pink:16761035,plum:14524637,powderblue:11591910,purple:8388736,rebeccapurple:6697881,red:16711680,rosybrown:12357519,royalblue:4286945,saddlebrown:9127187,salmon:16416882,sandybrown:16032864,seagreen:3050327,seashell:16774638,sienna:10506797,silver:12632256,skyblue:8900331,slateblue:6970061,slategray:7372944,slategrey:7372944,snow:16775930,springgreen:65407,steelblue:4620980,tan:13808780,teal:32896,thistle:14204888,tomato:16737095,turquoise:4251856,violet:15631086,wheat:16113331,white:16777215,whitesmoke:16119285,yellow:16776960,yellowgreen:10145074},_i={h:0,s:0,l:0},Xr={h:0,s:0,l:0};function wc(i,t,e){return e<0&&(e+=1),e>1&&(e-=1),e<1/6?i+(t-i)*6*e:e<1/2?t:e<2/3?i+(t-i)*6*(2/3-e):i}var Lt=class{constructor(t,e,n){return this.isColor=!0,this.r=1,this.g=1,this.b=1,this.set(t,e,n)}set(t,e,n){if(e===void 0&&n===void 0){let s=t;s&&s.isColor?this.copy(s):typeof s=="number"?this.setHex(s):typeof s=="string"&&this.setStyle(s)}else this.setRGB(t,e,n);return this}setScalar(t){return this.r=t,this.g=t,this.b=t,this}setHex(t,e=hn){return t=Math.floor(t),this.r=(t>>16&255)/255,this.g=(t>>8&255)/255,this.b=(t&255)/255,Qt.colorSpaceToWorking(this,e),this}setRGB(t,e,n,s=Qt.workingColorSpace){return this.r=t,this.g=e,this.b=n,Qt.colorSpaceToWorking(this,s),this}setHSL(t,e,n,s=Qt.workingColorSpace){if(t=wl(t,1),e=Xt(e,0,1),n=Xt(n,0,1),e===0)this.r=this.g=this.b=n;else{let r=n<=.5?n*(1+e):n+e-n*e,a=2*n-r;this.r=wc(a,r,t+1/3),this.g=wc(a,r,t),this.b=wc(a,r,t-1/3)}return Qt.colorSpaceToWorking(this,s),this}setStyle(t,e=hn){function n(r){r!==void 0&&parseFloat(r)<1&&Ft("Color: Alpha component of "+t+" will be ignored.")}let s;if(s=/^(\w+)\(([^\)]*)\)/.exec(t)){let r,a=s[1],o=s[2];switch(a){case"rgb":case"rgba":if(r=/^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o))return n(r[4]),this.setRGB(Math.min(255,parseInt(r[1],10))/255,Math.min(255,parseInt(r[2],10))/255,Math.min(255,parseInt(r[3],10))/255,e);if(r=/^\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o))return n(r[4]),this.setRGB(Math.min(100,parseFloat(r[1]))/100,Math.min(100,parseFloat(r[2]))/100,Math.min(100,parseFloat(r[3]))/100,e);break;case"hsl":case"hsla":if(r=/^\s*([+-]?(?:\d+(?:\.\d+)?|\.\d+))\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o))return n(r[4]),this.setHSL(parseFloat(r[1])/360,parseFloat(r[2])/100,parseFloat(r[3])/100,e);break;default:Ft("Color: Unknown color model "+t)}}else if(s=/^\#([A-Fa-f\d]+)$/.exec(t)){let r=s[1],a=r.length;if(a===3)return this.setRGB(parseInt(r.charAt(0),16)/15,parseInt(r.charAt(1),16)/15,parseInt(r.charAt(2),16)/15,e);if(a===6)return this.setHex(parseInt(r,16),e);Ft("Color: Invalid hex color "+t)}else if(t&&t.length>0)return this.setColorName(t,e);return this}setColorName(t,e=hn){let n=Wu[t.toLowerCase()];return n!==void 0?this.setHex(n,e):Ft("Color: Unknown color "+t),this}clone(){return new this.constructor(this.r,this.g,this.b)}copy(t){return this.r=t.r,this.g=t.g,this.b=t.b,this}copySRGBToLinear(t){return this.r=si(t.r),this.g=si(t.g),this.b=si(t.b),this}copyLinearToSRGB(t){return this.r=_s(t.r),this.g=_s(t.g),this.b=_s(t.b),this}convertSRGBToLinear(){return this.copySRGBToLinear(this),this}convertLinearToSRGB(){return this.copyLinearToSRGB(this),this}getHex(t=hn){return Qt.workingToColorSpace(tn.copy(this),t),Math.round(Xt(tn.r*255,0,255))*65536+Math.round(Xt(tn.g*255,0,255))*256+Math.round(Xt(tn.b*255,0,255))}getHexString(t=hn){return("000000"+this.getHex(t).toString(16)).slice(-6)}getHSL(t,e=Qt.workingColorSpace){Qt.workingToColorSpace(tn.copy(this),e);let n=tn.r,s=tn.g,r=tn.b,a=Math.max(n,s,r),o=Math.min(n,s,r),c,l,h=(o+a)/2;if(o===a)c=0,l=0;else{let u=a-o;switch(l=h<=.5?u/(a+o):u/(2-a-o),a){case n:c=(s-r)/u+(s<r?6:0);break;case s:c=(r-n)/u+2;break;case r:c=(n-s)/u+4;break}c/=6}return t.h=c,t.s=l,t.l=h,t}getRGB(t,e=Qt.workingColorSpace){return Qt.workingToColorSpace(tn.copy(this),e),t.r=tn.r,t.g=tn.g,t.b=tn.b,t}getStyle(t=hn){Qt.workingToColorSpace(tn.copy(this),t);let e=tn.r,n=tn.g,s=tn.b;return t!==hn?`color(${t} ${e.toFixed(3)} ${n.toFixed(3)} ${s.toFixed(3)})`:`rgb(${Math.round(e*255)},${Math.round(n*255)},${Math.round(s*255)})`}offsetHSL(t,e,n){return this.getHSL(_i),this.setHSL(_i.h+t,_i.s+e,_i.l+n)}add(t){return this.r+=t.r,this.g+=t.g,this.b+=t.b,this}addColors(t,e){return this.r=t.r+e.r,this.g=t.g+e.g,this.b=t.b+e.b,this}addScalar(t){return this.r+=t,this.g+=t,this.b+=t,this}sub(t){return this.r=Math.max(0,this.r-t.r),this.g=Math.max(0,this.g-t.g),this.b=Math.max(0,this.b-t.b),this}multiply(t){return this.r*=t.r,this.g*=t.g,this.b*=t.b,this}multiplyScalar(t){return this.r*=t,this.g*=t,this.b*=t,this}lerp(t,e){return this.r+=(t.r-this.r)*e,this.g+=(t.g-this.g)*e,this.b+=(t.b-this.b)*e,this}lerpColors(t,e,n){return this.r=t.r+(e.r-t.r)*n,this.g=t.g+(e.g-t.g)*n,this.b=t.b+(e.b-t.b)*n,this}lerpHSL(t,e){this.getHSL(_i),t.getHSL(Xr);let n=Zs(_i.h,Xr.h,e),s=Zs(_i.s,Xr.s,e),r=Zs(_i.l,Xr.l,e);return this.setHSL(n,s,r),this}setFromVector3(t){return this.r=t.x,this.g=t.y,this.b=t.z,this}applyMatrix3(t){let e=this.r,n=this.g,s=this.b,r=t.elements;return this.r=r[0]*e+r[3]*n+r[6]*s,this.g=r[1]*e+r[4]*n+r[7]*s,this.b=r[2]*e+r[5]*n+r[8]*s,this}equals(t){return t.r===this.r&&t.g===this.g&&t.b===this.b}fromArray(t,e=0){return this.r=t[e],this.g=t[e+1],this.b=t[e+2],this}toArray(t=[],e=0){return t[e]=this.r,t[e+1]=this.g,t[e+2]=this.b,t}fromBufferAttribute(t,e){return this.r=t.getX(e),this.g=t.getY(e),this.b=t.getZ(e),this}toJSON(){return this.getHex()}*[Symbol.iterator](){yield this.r,yield this.g,yield this.b}},tn=new Lt;Lt.NAMES=Wu;var Hi=class extends De{constructor(){super(),this.isScene=!0,this.type="Scene",this.background=null,this.environment=null,this.fog=null,this.backgroundBlurriness=0,this.backgroundIntensity=1,this.backgroundRotation=new Gn,this.environmentIntensity=1,this.environmentRotation=new Gn,this.overrideMaterial=null,typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}copy(t,e){return super.copy(t,e),this.background=t.background!==null?t.background.clone():null,this.environment=t.environment!==null?t.environment.clone():null,this.fog=t.fog!==null?t.fog.clone():null,this.backgroundBlurriness=t.backgroundBlurriness,this.backgroundIntensity=t.backgroundIntensity,this.backgroundRotation.copy(t.backgroundRotation),this.environmentIntensity=t.environmentIntensity,this.environmentRotation.copy(t.environmentRotation),this.overrideMaterial=t.overrideMaterial!==null?t.overrideMaterial.clone():null,this.matrixAutoUpdate=t.matrixAutoUpdate,this}toJSON(t){let e=super.toJSON(t);return this.fog!==null&&(e.object.fog=this.fog.toJSON()),e.object.backgroundBlurriness=this.backgroundBlurriness,e.object.backgroundIntensity=this.backgroundIntensity,e.object.backgroundRotation=this.backgroundRotation.toArray(),e.object.environmentIntensity=this.environmentIntensity,e.object.environmentRotation=this.environmentRotation.toArray(),e}},Pn=new U,Qn=new U,Ec=new U,ti=new U,as=new U,os=new U,zh=new U,Tc=new U,Ac=new U,Rc=new U,Cc=new re,Pc=new re,Ic=new re,ii=class i{constructor(t=new U,e=new U,n=new U){this.a=t,this.b=e,this.c=n}static getNormal(t,e,n,s){s.subVectors(n,e),Pn.subVectors(t,e),s.cross(Pn);let r=s.lengthSq();return r>0?s.multiplyScalar(1/Math.sqrt(r)):s.set(0,0,0)}static getBarycoord(t,e,n,s,r){Pn.subVectors(s,e),Qn.subVectors(n,e),Ec.subVectors(t,e);let a=Pn.dot(Pn),o=Pn.dot(Qn),c=Pn.dot(Ec),l=Qn.dot(Qn),h=Qn.dot(Ec),u=a*l-o*o;if(u===0)return r.set(0,0,0),null;let f=1/u,d=(l*c-o*h)*f,m=(a*h-o*c)*f;return r.set(1-d-m,m,d)}static containsPoint(t,e,n,s){return this.getBarycoord(t,e,n,s,ti)===null?!1:ti.x>=0&&ti.y>=0&&ti.x+ti.y<=1}static getInterpolation(t,e,n,s,r,a,o,c){return this.getBarycoord(t,e,n,s,ti)===null?(c.x=0,c.y=0,"z"in c&&(c.z=0),"w"in c&&(c.w=0),null):(c.setScalar(0),c.addScaledVector(r,ti.x),c.addScaledVector(a,ti.y),c.addScaledVector(o,ti.z),c)}static getInterpolatedAttribute(t,e,n,s,r,a){return Cc.setScalar(0),Pc.setScalar(0),Ic.setScalar(0),Cc.fromBufferAttribute(t,e),Pc.fromBufferAttribute(t,n),Ic.fromBufferAttribute(t,s),a.setScalar(0),a.addScaledVector(Cc,r.x),a.addScaledVector(Pc,r.y),a.addScaledVector(Ic,r.z),a}static isFrontFacing(t,e,n,s){return Pn.subVectors(n,e),Qn.subVectors(t,e),Pn.cross(Qn).dot(s)<0}set(t,e,n){return this.a.copy(t),this.b.copy(e),this.c.copy(n),this}setFromPointsAndIndices(t,e,n,s){return this.a.copy(t[e]),this.b.copy(t[n]),this.c.copy(t[s]),this}setFromAttributeAndIndices(t,e,n,s){return this.a.fromBufferAttribute(t,e),this.b.fromBufferAttribute(t,n),this.c.fromBufferAttribute(t,s),this}clone(){return new this.constructor().copy(this)}copy(t){return this.a.copy(t.a),this.b.copy(t.b),this.c.copy(t.c),this}getArea(){return Pn.subVectors(this.c,this.b),Qn.subVectors(this.a,this.b),Pn.cross(Qn).length()*.5}getMidpoint(t){return t.addVectors(this.a,this.b).add(this.c).multiplyScalar(1/3)}getNormal(t){return i.getNormal(this.a,this.b,this.c,t)}getPlane(t){return t.setFromCoplanarPoints(this.a,this.b,this.c)}getBarycoord(t,e){return i.getBarycoord(t,this.a,this.b,this.c,e)}getInterpolation(t,e,n,s,r){return i.getInterpolation(t,this.a,this.b,this.c,e,n,s,r)}containsPoint(t){return i.containsPoint(t,this.a,this.b,this.c)}isFrontFacing(t){return i.isFrontFacing(this.a,this.b,this.c,t)}intersectsBox(t){return t.intersectsTriangle(this)}closestPointToPoint(t,e){let n=this.a,s=this.b,r=this.c,a,o;as.subVectors(s,n),os.subVectors(r,n),Tc.subVectors(t,n);let c=as.dot(Tc),l=os.dot(Tc);if(c<=0&&l<=0)return e.copy(n);Ac.subVectors(t,s);let h=as.dot(Ac),u=os.dot(Ac);if(h>=0&&u<=h)return e.copy(s);let f=c*u-h*l;if(f<=0&&c>=0&&h<=0&&c-h>0)return a=c/(c-h),e.copy(n).addScaledVector(as,a);Rc.subVectors(t,r);let d=as.dot(Rc),m=os.dot(Rc);if(m>=0&&d<=m)return e.copy(r);let _=d*l-c*m;if(_<=0&&l>=0&&m<=0)return o=l/(l-m),e.copy(n).addScaledVector(os,o);let g=h*m-d*u;if(g<=0&&u-h>=0&&d-m>=0)return zh.subVectors(r,s),o=(u-h)/(u-h+(d-m)),e.copy(s).addScaledVector(zh,o);let p=1/(g+_+f);return a=_*p,o=f*p,e.copy(n).addScaledVector(as,a).addScaledVector(os,o)}equals(t){return t.a.equals(this.a)&&t.b.equals(this.b)&&t.c.equals(this.c)}},Ue=class{constructor(t=new U(1/0,1/0,1/0),e=new U(-1/0,-1/0,-1/0)){this.isBox3=!0,this.min=t,this.max=e}set(t,e){return this.min.copy(t),this.max.copy(e),this}setFromArray(t){this.makeEmpty();for(let e=0,n=t.length;e<n;e+=3)this.expandByPoint(In.fromArray(t,e));return this}setFromBufferAttribute(t){this.makeEmpty();for(let e=0,n=t.count;e<n;e++)this.expandByPoint(In.fromBufferAttribute(t,e));return this}setFromPoints(t){this.makeEmpty();for(let e=0,n=t.length;e<n;e++)this.expandByPoint(t[e]);return this}setFromCenterAndSize(t,e){let n=In.copy(e).multiplyScalar(.5);return this.min.copy(t).sub(n),this.max.copy(t).add(n),this}setFromObject(t,e=!1){return this.makeEmpty(),this.expandByObject(t,e)}clone(){return new this.constructor().copy(this)}copy(t){return this.min.copy(t.min),this.max.copy(t.max),this}makeEmpty(){return this.min.x=this.min.y=this.min.z=1/0,this.max.x=this.max.y=this.max.z=-1/0,this}isEmpty(){return this.max.x<this.min.x||this.max.y<this.min.y||this.max.z<this.min.z}getCenter(t){return this.isEmpty()?t.set(0,0,0):t.addVectors(this.min,this.max).multiplyScalar(.5)}getSize(t){return this.isEmpty()?t.set(0,0,0):t.subVectors(this.max,this.min)}expandByPoint(t){return this.min.min(t),this.max.max(t),this}expandByVector(t){return this.min.sub(t),this.max.add(t),this}expandByScalar(t){return this.min.addScalar(-t),this.max.addScalar(t),this}expandByObject(t,e=!1){t.updateWorldMatrix(!1,!1);let n=t.geometry;if(n!==void 0){let r=n.getAttribute("position");if(e===!0&&r!==void 0&&t.isInstancedMesh!==!0&&t.isBatchedMesh!==!0)for(let a=0,o=r.count;a<o;a++)t.isMesh===!0?t.getVertexPosition(a,In):In.fromBufferAttribute(r,a),In.applyMatrix4(t.matrixWorld),this.expandByPoint(In);else t.boundingBox!==void 0?(t.boundingBox===null&&t.computeBoundingBox(),Yr.copy(t.boundingBox)):(n.boundingBox===null&&n.computeBoundingBox(),Yr.copy(n.boundingBox)),Yr.applyMatrix4(t.matrixWorld),this.union(Yr)}let s=t.children;for(let r=0,a=s.length;r<a;r++)this.expandByObject(s[r],e);return this}containsPoint(t){return t.x>=this.min.x&&t.x<=this.max.x&&t.y>=this.min.y&&t.y<=this.max.y&&t.z>=this.min.z&&t.z<=this.max.z}containsBox(t){return this.min.x<=t.min.x&&t.max.x<=this.max.x&&this.min.y<=t.min.y&&t.max.y<=this.max.y&&this.min.z<=t.min.z&&t.max.z<=this.max.z}getParameter(t,e){return e.set((t.x-this.min.x)/(this.max.x-this.min.x),(t.y-this.min.y)/(this.max.y-this.min.y),(t.z-this.min.z)/(this.max.z-this.min.z))}intersectsBox(t){return t.max.x>=this.min.x&&t.min.x<=this.max.x&&t.max.y>=this.min.y&&t.min.y<=this.max.y&&t.max.z>=this.min.z&&t.min.z<=this.max.z}intersectsSphere(t){return this.clampPoint(t.center,In),In.distanceToSquared(t.center)<=t.radius*t.radius}intersectsPlane(t){let e,n;return t.normal.x>0?(e=t.normal.x*this.min.x,n=t.normal.x*this.max.x):(e=t.normal.x*this.max.x,n=t.normal.x*this.min.x),t.normal.y>0?(e+=t.normal.y*this.min.y,n+=t.normal.y*this.max.y):(e+=t.normal.y*this.max.y,n+=t.normal.y*this.min.y),t.normal.z>0?(e+=t.normal.z*this.min.z,n+=t.normal.z*this.max.z):(e+=t.normal.z*this.max.z,n+=t.normal.z*this.min.z),e<=-t.constant&&n>=-t.constant}intersectsTriangle(t){if(this.isEmpty())return!1;this.getCenter(Hs),qr.subVectors(this.max,Hs),cs.subVectors(t.a,Hs),ls.subVectors(t.b,Hs),hs.subVectors(t.c,Hs),yi.subVectors(ls,cs),bi.subVectors(hs,ls),Oi.subVectors(cs,hs);let e=[0,-yi.z,yi.y,0,-bi.z,bi.y,0,-Oi.z,Oi.y,yi.z,0,-yi.x,bi.z,0,-bi.x,Oi.z,0,-Oi.x,-yi.y,yi.x,0,-bi.y,bi.x,0,-Oi.y,Oi.x,0];return!Nc(e,cs,ls,hs,qr)||(e=[1,0,0,0,1,0,0,0,1],!Nc(e,cs,ls,hs,qr))?!1:(Zr.crossVectors(yi,bi),e=[Zr.x,Zr.y,Zr.z],Nc(e,cs,ls,hs,qr))}clampPoint(t,e){return e.copy(t).clamp(this.min,this.max)}distanceToPoint(t){return this.clampPoint(t,In).distanceTo(t)}getBoundingSphere(t){return this.isEmpty()?t.makeEmpty():(this.getCenter(t.center),t.radius=this.getSize(In).length()*.5),t}intersect(t){return this.min.max(t.min),this.max.min(t.max),this.isEmpty()&&this.makeEmpty(),this}union(t){return this.min.min(t.min),this.max.max(t.max),this}applyMatrix4(t){return this.isEmpty()?this:(ei[0].set(this.min.x,this.min.y,this.min.z).applyMatrix4(t),ei[1].set(this.min.x,this.min.y,this.max.z).applyMatrix4(t),ei[2].set(this.min.x,this.max.y,this.min.z).applyMatrix4(t),ei[3].set(this.min.x,this.max.y,this.max.z).applyMatrix4(t),ei[4].set(this.max.x,this.min.y,this.min.z).applyMatrix4(t),ei[5].set(this.max.x,this.min.y,this.max.z).applyMatrix4(t),ei[6].set(this.max.x,this.max.y,this.min.z).applyMatrix4(t),ei[7].set(this.max.x,this.max.y,this.max.z).applyMatrix4(t),this.setFromPoints(ei),this)}translate(t){return this.min.add(t),this.max.add(t),this}equals(t){return t.min.equals(this.min)&&t.max.equals(this.max)}toJSON(){return{min:this.min.toArray(),max:this.max.toArray()}}fromJSON(t){return this.min.fromArray(t.min),this.max.fromArray(t.max),this}},ei=[new U,new U,new U,new U,new U,new U,new U,new U],In=new U,Yr=new Ue,cs=new U,ls=new U,hs=new U,yi=new U,bi=new U,Oi=new U,Hs=new U,qr=new U,Zr=new U,Bi=new U;function Nc(i,t,e,n,s){for(let r=0,a=i.length-3;r<=a;r+=3){Bi.fromArray(i,r);let o=s.x*Math.abs(Bi.x)+s.y*Math.abs(Bi.y)+s.z*Math.abs(Bi.z),c=t.dot(Bi),l=e.dot(Bi),h=n.dot(Bi);if(Math.max(-Math.max(c,l,h),Math.min(c,l,h))>o)return!1}return!0}var Ne=new U,Jr=new Ut,Jf=0,pe=class extends Nn{constructor(t,e,n=!1){if(super(),Array.isArray(t))throw new TypeError("THREE.BufferAttribute: array should be a Typed Array.");this.isBufferAttribute=!0,Object.defineProperty(this,"id",{value:Jf++}),this.name="",this.array=t,this.itemSize=e,this.count=t!==void 0?t.length/e:0,this.normalized=n,this.usage=Ml,this.updateRanges=[],this.gpuType=An,this.version=0,this._normalizationScale=t!==void 0?Bo(t):void 0}onUploadCallback(){}set needsUpdate(t){t===!0&&this.version++}setUsage(t){return this.usage=t,this}addUpdateRange(t,e){this.updateRanges.push({start:t,count:e})}clearUpdateRanges(){this.updateRanges.length=0}copy(t){return this.name=t.name,this.array=new t.array.constructor(t.array),this.itemSize=t.itemSize,this.count=t.count,this.normalized=t.normalized,this.usage=t.usage,this.gpuType=t.gpuType,this._normalizationScale=t._normalizationScale,this}copyAt(t,e,n){t*=this.itemSize,n*=e.itemSize;for(let s=0,r=this.itemSize;s<r;s++)this.array[t+s]=e.array[n+s];return this}copyArray(t){return this.array.set(t),this}applyMatrix3(t){if(this.itemSize===2)for(let e=0,n=this.count;e<n;e++)Jr.fromBufferAttribute(this,e),Jr.applyMatrix3(t),this.setXY(e,Jr.x,Jr.y);else if(this.itemSize===3)for(let e=0,n=this.count;e<n;e++)Ne.fromBufferAttribute(this,e),Ne.applyMatrix3(t),this.setXYZ(e,Ne.x,Ne.y,Ne.z);return this}applyMatrix4(t){for(let e=0,n=this.count;e<n;e++)Ne.fromBufferAttribute(this,e),Ne.applyMatrix4(t),this.setXYZ(e,Ne.x,Ne.y,Ne.z);return this}applyNormalMatrix(t){for(let e=0,n=this.count;e<n;e++)Ne.fromBufferAttribute(this,e),Ne.applyNormalMatrix(t),this.setXYZ(e,Ne.x,Ne.y,Ne.z);return this}transformDirection(t){for(let e=0,n=this.count;e<n;e++)Ne.fromBufferAttribute(this,e),Ne.transformDirection(t),this.setXYZ(e,Ne.x,Ne.y,Ne.z);return this}set(t,e=0){return this.array.set(t,e),this}getComponent(t,e){let n=this.array[t*this.itemSize+e];return this.normalized&&(n=this._denormalize(n)),n}setComponent(t,e,n){return this.normalized&&(n=this._normalize(n)),this.array[t*this.itemSize+e]=n,this}getX(t){let e=this.array[t*this.itemSize];return this.normalized&&(e=this._denormalize(e)),e}setX(t,e){return this.normalized&&(e=this._normalize(e)),this.array[t*this.itemSize]=e,this}getY(t){let e=this.array[t*this.itemSize+1];return this.normalized&&(e=this._denormalize(e)),e}setY(t,e){return this.normalized&&(e=this._normalize(e)),this.array[t*this.itemSize+1]=e,this}getZ(t){let e=this.array[t*this.itemSize+2];return this.normalized&&(e=this._denormalize(e)),e}setZ(t,e){return this.normalized&&(e=this._normalize(e)),this.array[t*this.itemSize+2]=e,this}getW(t){let e=this.array[t*this.itemSize+3];return this.normalized&&(e=this._denormalize(e)),e}setW(t,e){return this.normalized&&(e=this._normalize(e)),this.array[t*this.itemSize+3]=e,this}setXY(t,e,n){return t*=this.itemSize,this.normalized&&(e=this._normalize(e),n=this._normalize(n)),this.array[t+0]=e,this.array[t+1]=n,this}setXYZ(t,e,n,s){return t*=this.itemSize,this.normalized&&(e=this._normalize(e),n=this._normalize(n),s=this._normalize(s)),this.array[t+0]=e,this.array[t+1]=n,this.array[t+2]=s,this}setXYZW(t,e,n,s,r){return t*=this.itemSize,this.normalized&&(e=this._normalize(e),n=this._normalize(n),s=this._normalize(s),r=this._normalize(r)),this.array[t+0]=e,this.array[t+1]=n,this.array[t+2]=s,this.array[t+3]=r,this}onUpload(t){return this.onUploadCallback=t,this}clone(){return new this.constructor(this.array,this.itemSize).copy(this)}toJSON(){let t={itemSize:this.itemSize,type:this.array.constructor.name,array:Array.from(this.array),normalized:this.normalized};return t.name=this.name,t.usage=this.usage,t.gpuType=this.gpuType,t}dispose(){this.dispatchEvent({type:"dispose"})}_denormalize(t){let e=this._normalizationScale;return e!==void 0?Math.max(t/e,-1):Tl(t,this.array)}_normalize(t){let e=this._normalizationScale;return e!==void 0?Math.round(t*e):Al(t,this.array)}};var er=class extends pe{constructor(t,e,n){super(new Uint16Array(t),e,n)}};var nr=class extends pe{constructor(t,e,n){super(new Uint32Array(t),e,n)}};var ne=class extends pe{constructor(t,e,n){super(new Float32Array(t),e,n)}},Kf=new Ue,Vs=new U,Lc=new U,_n=class{constructor(t=new U,e=-1){this.isSphere=!0,this.center=t,this.radius=e}set(t,e){return this.center.copy(t),this.radius=e,this}setFromPoints(t,e){let n=this.center;e!==void 0?n.copy(e):Kf.setFromPoints(t).getCenter(n);let s=0;for(let r=0,a=t.length;r<a;r++)s=Math.max(s,n.distanceToSquared(t[r]));return this.radius=Math.sqrt(s),this}copy(t){return this.center.copy(t.center),this.radius=t.radius,this}isEmpty(){return this.radius<0}makeEmpty(){return this.center.set(0,0,0),this.radius=-1,this}containsPoint(t){return t.distanceToSquared(this.center)<=this.radius*this.radius}distanceToPoint(t){return t.distanceTo(this.center)-this.radius}intersectsSphere(t){let e=this.radius+t.radius;return t.center.distanceToSquared(this.center)<=e*e}intersectsBox(t){return t.intersectsSphere(this)}intersectsPlane(t){return Math.abs(t.distanceToPoint(this.center))<=this.radius}clampPoint(t,e){let n=this.center.distanceToSquared(t);return e.copy(t),n>this.radius*this.radius&&(e.sub(this.center).normalize(),e.multiplyScalar(this.radius).add(this.center)),e}getBoundingBox(t){return this.isEmpty()?(t.makeEmpty(),t):(t.set(this.center,this.center),t.expandByScalar(this.radius),t)}applyMatrix4(t){return this.center.applyMatrix4(t),this.radius=this.radius*t.getMaxScaleOnAxis(),this}translate(t){return this.center.add(t),this}expandByPoint(t){if(this.isEmpty())return this.center.copy(t),this.radius=0,this;Vs.subVectors(t,this.center);let e=Vs.lengthSq();if(e>this.radius*this.radius){let n=Math.sqrt(e),s=(n-this.radius)*.5;this.center.addScaledVector(Vs,s/n),this.radius+=s}return this}union(t){return t.isEmpty()?this:this.isEmpty()?(this.copy(t),this):(this.center.equals(t.center)===!0?this.radius=Math.max(this.radius,t.radius):(Lc.subVectors(t.center,this.center).setLength(t.radius),this.expandByPoint(Vs.copy(t.center).add(Lc)),this.expandByPoint(Vs.copy(t.center).sub(Lc))),this)}equals(t){return t.center.equals(this.center)&&t.radius===this.radius}clone(){return new this.constructor().copy(this)}toJSON(){return{radius:this.radius,center:this.center.toArray()}}fromJSON(t){return this.radius=t.radius,this.center.fromArray(t.center),this}},$f=0,wn=new ce,Dc=new De,us=new U,mn=new Ue,Gs=new Ue,Ve=new U,xe=class i extends Nn{constructor(){super(),this.isBufferGeometry=!0,Object.defineProperty(this,"id",{value:$f++}),this.uuid=Ni(),this.name="",this.type="BufferGeometry",this.index=null,this.indirect=null,this.indirectOffset=0,this.attributes={},this.morphAttributes={},this.morphTargetsRelative=!1,this.groups=[],this.boundingBox=null,this.boundingSphere=null,this.drawRange={start:0,count:1/0},this.userData={},this._transformed=!1}getIndex(){return this.index}setIndex(t){return Array.isArray(t)?this.index=new(Mf(t)?nr:er)(t,1):this.index=t,this}setIndirect(t,e=0){return this.indirect=t,this.indirectOffset=e,this}getIndirect(){return this.indirect}getAttribute(t){return this.attributes[t]}setAttribute(t,e){return this.attributes[t]=e,this}deleteAttribute(t){return delete this.attributes[t],this}hasAttribute(t){return this.attributes[t]!==void 0}addGroup(t,e,n=0){this.groups.push({start:t,count:e,materialIndex:n})}clearGroups(){this.groups=[]}setDrawRange(t,e){this.drawRange.start=t,this.drawRange.count=e}applyMatrix4(t){let e=this.attributes.position;e!==void 0&&(e.applyMatrix4(t),e.needsUpdate=!0);let n=this.attributes.normal;if(n!==void 0){let r=new Vt().getNormalMatrix(t);n.applyNormalMatrix(r),n.needsUpdate=!0}let s=this.attributes.tangent;return s!==void 0&&(s.transformDirection(t),s.needsUpdate=!0),this.boundingBox!==null&&this.computeBoundingBox(),this.boundingSphere!==null&&this.computeBoundingSphere(),this._transformed=!0,this}applyQuaternion(t){return wn.makeRotationFromQuaternion(t),this.applyMatrix4(wn),this}rotateX(t){return wn.makeRotationX(t),this.applyMatrix4(wn),this}rotateY(t){return wn.makeRotationY(t),this.applyMatrix4(wn),this}rotateZ(t){return wn.makeRotationZ(t),this.applyMatrix4(wn),this}translate(t,e,n){return wn.makeTranslation(t,e,n),this.applyMatrix4(wn),this}scale(t,e,n){return wn.makeScale(t,e,n),this.applyMatrix4(wn),this}lookAt(t){return Dc.lookAt(t),Dc.updateMatrix(),this.applyMatrix4(Dc.matrix),this}center(){return this.computeBoundingBox(),this.boundingBox.getCenter(us).negate(),this.translate(us.x,us.y,us.z),this}setFromPoints(t){let e=this.getAttribute("position");if(e===void 0){let n=[];for(let s=0,r=t.length;s<r;s++){let a=t[s];n.push(a.x,a.y,a.z||0)}this.setAttribute("position",new ne(n,3))}else{let n=Math.min(t.length,e.count);for(let s=0;s<n;s++){let r=t[s];e.setXYZ(s,r.x,r.y,r.z||0)}t.length>e.count&&Ft("BufferGeometry: Buffer size too small for points data. Use .dispose() and create a new geometry."),e.needsUpdate=!0}return this}computeBoundingBox(){this.boundingBox===null&&(this.boundingBox=new Ue);let t=this.attributes.position,e=this.morphAttributes.position;if(t&&t.isGLBufferAttribute){Ht("BufferGeometry.computeBoundingBox(): GLBufferAttribute requires a manual bounding box.",this),this.boundingBox.set(new U(-1/0,-1/0,-1/0),new U(1/0,1/0,1/0));return}if(t!==void 0){if(this.boundingBox.setFromBufferAttribute(t),e)for(let n=0,s=e.length;n<s;n++){let r=e[n];mn.setFromBufferAttribute(r),this.morphTargetsRelative?(Ve.addVectors(this.boundingBox.min,mn.min),this.boundingBox.expandByPoint(Ve),Ve.addVectors(this.boundingBox.max,mn.max),this.boundingBox.expandByPoint(Ve)):(this.boundingBox.expandByPoint(mn.min),this.boundingBox.expandByPoint(mn.max))}}else this.boundingBox.makeEmpty();(isNaN(this.boundingBox.min.x)||isNaN(this.boundingBox.min.y)||isNaN(this.boundingBox.min.z))&&Ht('BufferGeometry.computeBoundingBox(): Computed min/max have NaN values. The "position" attribute is likely to have NaN values.',this)}computeBoundingSphere(){this.boundingSphere===null&&(this.boundingSphere=new _n);let t=this.attributes.position,e=this.morphAttributes.position;if(t&&t.isGLBufferAttribute){Ht("BufferGeometry.computeBoundingSphere(): GLBufferAttribute requires a manual bounding sphere.",this),this.boundingSphere.set(new U,1/0);return}if(t){let n=this.boundingSphere.center;if(mn.setFromBufferAttribute(t),e)for(let r=0,a=e.length;r<a;r++){let o=e[r];Gs.setFromBufferAttribute(o),this.morphTargetsRelative?(Ve.addVectors(mn.min,Gs.min),mn.expandByPoint(Ve),Ve.addVectors(mn.max,Gs.max),mn.expandByPoint(Ve)):(mn.expandByPoint(Gs.min),mn.expandByPoint(Gs.max))}mn.getCenter(n);let s=0;for(let r=0,a=t.count;r<a;r++)Ve.fromBufferAttribute(t,r),s=Math.max(s,n.distanceToSquared(Ve));if(e)for(let r=0,a=e.length;r<a;r++){let o=e[r],c=this.morphTargetsRelative;for(let l=0,h=o.count;l<h;l++)Ve.fromBufferAttribute(o,l),c&&(us.fromBufferAttribute(t,l),Ve.add(us)),s=Math.max(s,n.distanceToSquared(Ve))}this.boundingSphere.radius=Math.sqrt(s),isNaN(this.boundingSphere.radius)&&Ht('BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The "position" attribute is likely to have NaN values.',this)}}computeTangents(){let t=this.index,e=this.attributes;if(t===null||e.position===void 0||e.normal===void 0||e.uv===void 0){Ht("BufferGeometry: .computeTangents() failed. Missing required attributes (index, position, normal or uv)");return}let n=e.position,s=e.normal,r=e.uv,a=this.getAttribute("tangent");(a===void 0||a.count!==n.count)&&(a=new pe(new Float32Array(4*n.count),4),this.setAttribute("tangent",a));let o=[],c=[],l=new Uint8Array(n.count);for(let D=0;D<n.count;D++)o[D]=new U,c[D]=new U;let h=new U,u=new U,f=new U,d=new Ut,m=new Ut,_=new Ut,g=new U,p=new U;function y(D,C,I){l[D]=l[C]=l[I]=1,h.fromBufferAttribute(n,D),u.fromBufferAttribute(n,C),f.fromBufferAttribute(n,I),d.fromBufferAttribute(r,D),m.fromBufferAttribute(r,C),_.fromBufferAttribute(r,I),u.sub(h),f.sub(h),m.sub(d),_.sub(d);let L=1/(m.x*_.y-_.x*m.y);isFinite(L)&&(g.copy(u).multiplyScalar(_.y).addScaledVector(f,-m.y).multiplyScalar(L),p.copy(f).multiplyScalar(m.x).addScaledVector(u,-_.x).multiplyScalar(L),o[D].add(g),o[C].add(g),o[I].add(g),c[D].add(p),c[C].add(p),c[I].add(p))}let A=this.groups;A.length===0&&(A=[{start:0,count:t.count}]);for(let D=0,C=A.length;D<C;++D){let I=A[D],L=I.start,H=I.count;for(let P=L,V=L+H;P<V;P+=3)y(t.getX(P+0),t.getX(P+1),t.getX(P+2))}let w=new U,E=new U,T=new U,v=new U;function M(D){T.fromBufferAttribute(s,D),v.copy(T);let C=o[D];w.copy(C),w.sub(T.multiplyScalar(T.dot(C))).normalize(),E.crossVectors(v,C);let L=E.dot(c[D])<0?-1:1;a.setXYZW(D,w.x,w.y,w.z,L)}for(let D=0,C=n.count;D<C;++D)l[D]&&M(D);this._transformed=!0}computeVertexNormals(){let t=this.index,e=this.getAttribute("position");if(e!==void 0){let n=this.getAttribute("normal");if(n===void 0||n.count!==e.count)n=new pe(new Float32Array(e.count*3),3),this.setAttribute("normal",n);else for(let f=0,d=n.count;f<d;f++)n.setXYZ(f,0,0,0);let s=new U,r=new U,a=new U,o=new U,c=new U,l=new U,h=new U,u=new U;if(t)for(let f=0,d=t.count;f<d;f+=3){let m=t.getX(f+0),_=t.getX(f+1),g=t.getX(f+2);s.fromBufferAttribute(e,m),r.fromBufferAttribute(e,_),a.fromBufferAttribute(e,g),h.subVectors(a,r),u.subVectors(s,r),h.cross(u),o.fromBufferAttribute(n,m),c.fromBufferAttribute(n,_),l.fromBufferAttribute(n,g),o.add(h),c.add(h),l.add(h),n.setXYZ(m,o.x,o.y,o.z),n.setXYZ(_,c.x,c.y,c.z),n.setXYZ(g,l.x,l.y,l.z)}else for(let f=0,d=e.count;f<d;f+=3)s.fromBufferAttribute(e,f+0),r.fromBufferAttribute(e,f+1),a.fromBufferAttribute(e,f+2),h.subVectors(a,r),u.subVectors(s,r),h.cross(u),n.setXYZ(f+0,h.x,h.y,h.z),n.setXYZ(f+1,h.x,h.y,h.z),n.setXYZ(f+2,h.x,h.y,h.z);this.normalizeNormals(),n.needsUpdate=!0}}normalizeNormals(){let t=this.attributes.normal;for(let e=0,n=t.count;e<n;e++)Ve.fromBufferAttribute(t,e),Ve.normalize(),t.setXYZ(e,Ve.x,Ve.y,Ve.z)}toNonIndexed(){function t(o,c){let l=o.array,h=o.itemSize,u=o.normalized,f=new l.constructor(c.length*h),d=0,m=0;for(let _=0,g=c.length;_<g;_++){o.isInterleavedBufferAttribute?d=c[_]*o.data.stride+o.offset:d=c[_]*h;for(let p=0;p<h;p++)f[m++]=l[d++]}return new pe(f,h,u)}if(this.index===null)return Ft("BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed."),this;let e=new i,n=this.index.array,s=this.attributes;for(let o in s){let c=s[o],l=t(c,n);e.setAttribute(o,l)}let r=this.morphAttributes;for(let o in r){let c=[],l=r[o];for(let h=0,u=l.length;h<u;h++){let f=l[h],d=t(f,n);c.push(d)}e.morphAttributes[o]=c}e.morphTargetsRelative=this.morphTargetsRelative;let a=this.groups;for(let o=0,c=a.length;o<c;o++){let l=a[o];e.addGroup(l.start,l.count,l.materialIndex)}return e}toJSON(){let t={metadata:{version:4.7,type:"BufferGeometry",generator:"BufferGeometry.toJSON"}};if(t.uuid=this.uuid,t.type=this.parameters!==void 0&&this._transformed===!0?"BufferGeometry":this.type,t.name=this.name,Object.keys(this.userData).length>0&&(t.userData=this.userData),this.parameters!==void 0&&this._transformed!==!0){let c=this.parameters;for(let l in c)c[l]!==void 0&&(t[l]=c[l]);return t}t.data={attributes:{}};let e=this.index;e!==null&&(t.data.index={type:e.array.constructor.name,array:Array.prototype.slice.call(e.array)});let n=this.attributes;for(let c in n){let l=n[c];t.data.attributes[c]=l.toJSON(t.data)}let s={},r=!1;for(let c in this.morphAttributes){let l=this.morphAttributes[c],h=[];for(let u=0,f=l.length;u<f;u++){let d=l[u];h.push(d.toJSON(t.data))}h.length>0&&(s[c]=h,r=!0)}r&&(t.data.morphAttributes=s,t.data.morphTargetsRelative=this.morphTargetsRelative);let a=this.groups;a.length>0&&(t.data.groups=JSON.parse(JSON.stringify(a)));let o=this.boundingSphere;return o!==null&&(t.data.boundingSphere=o.toJSON()),t}clone(){return new this.constructor().copy(this)}copy(t){this.index=null,this.attributes={},this.morphAttributes={},this.groups=[],this.boundingBox=null,this.boundingSphere=null;let e={};this.name=t.name;let n=t.index;n!==null&&this.setIndex(n.clone());let s=t.attributes;for(let l in s){let h=s[l];this.setAttribute(l,h.clone(e))}let r=t.morphAttributes;for(let l in r){let h=[],u=r[l];for(let f=0,d=u.length;f<d;f++)h.push(u[f].clone(e));this.morphAttributes[l]=h}this.morphTargetsRelative=t.morphTargetsRelative;let a=t.groups;for(let l=0,h=a.length;l<h;l++){let u=a[l];this.addGroup(u.start,u.count,u.materialIndex)}let o=t.boundingBox;o!==null&&(this.boundingBox=o.clone());let c=t.boundingSphere;return c!==null&&(this.boundingSphere=c.clone()),this.drawRange.start=t.drawRange.start,this.drawRange.count=t.drawRange.count,this.userData=t.userData,this._transformed=t._transformed,this}dispose(){this.dispatchEvent({type:"dispose"})}},Ia=class{constructor(t,e){this.isInterleavedBuffer=!0,this.array=t,this.stride=e,this.count=t!==void 0?t.length/e:0,this.usage=Ml,this.updateRanges=[],this.version=0,this.uuid=Ni()}onUploadCallback(){}set needsUpdate(t){t===!0&&this.version++}setUsage(t){return this.usage=t,this}addUpdateRange(t,e){this.updateRanges.push({start:t,count:e})}clearUpdateRanges(){this.updateRanges.length=0}copy(t){return this.array=new t.array.constructor(t.array),this.count=t.count,this.stride=t.stride,this.usage=t.usage,this}copyAt(t,e,n){t*=this.stride,n*=e.stride;for(let s=0,r=this.stride;s<r;s++)this.array[t+s]=e.array[n+s];return this}set(t,e=0){return this.array.set(t,e),this}clone(t){t.arrayBuffers===void 0&&(t.arrayBuffers={});let e=Hh(this.array);t.arrayBuffers[e]===void 0&&(t.arrayBuffers[e]=this.array.slice(0).buffer);let n=new this.array.constructor(t.arrayBuffers[e]),s=new this.constructor(n,this.stride);return s.setUsage(this.usage),s}onUpload(t){return this.onUploadCallback=t,this}toJSON(t){t.arrayBuffers===void 0&&(t.arrayBuffers={});let e=Hh(this.array);t.arrayBuffers[e]===void 0&&(t.arrayBuffers[e]=Array.from(new Uint32Array(this.array.slice(0).buffer)));let n={uuid:this.uuid,buffer:e,type:this.array.constructor.name,stride:this.stride};return n.usage=this.usage,n}};function Hh(i){return i.buffer._uuid===void 0&&(i.buffer._uuid=Ni()),i.byteOffset===0&&i.byteLength===i.buffer.byteLength?i.buffer._uuid:i.buffer._uuid+":"+i.byteOffset+":"+i.byteLength}var ln=new U,Ln=class i{constructor(t,e,n,s=!1){this.isInterleavedBufferAttribute=!0,this.name="",this.data=t,this.itemSize=e,this.offset=n,this.normalized=s,this._normalizationScale=t!==void 0?Bo(t.array):void 0}get count(){return this.data.count}get array(){return this.data.array}set needsUpdate(t){this.data.needsUpdate=t}applyMatrix4(t){for(let e=0,n=this.data.count;e<n;e++)ln.fromBufferAttribute(this,e),ln.applyMatrix4(t),this.setXYZ(e,ln.x,ln.y,ln.z);return this}applyNormalMatrix(t){for(let e=0,n=this.count;e<n;e++)ln.fromBufferAttribute(this,e),ln.applyNormalMatrix(t),this.setXYZ(e,ln.x,ln.y,ln.z);return this}transformDirection(t){for(let e=0,n=this.count;e<n;e++)ln.fromBufferAttribute(this,e),ln.transformDirection(t),this.setXYZ(e,ln.x,ln.y,ln.z);return this}getComponent(t,e){let n=this.array[t*this.data.stride+this.offset+e];return this.normalized&&(n=this._denormalize(n)),n}setComponent(t,e,n){return this.normalized&&(n=this._normalize(n)),this.data.array[t*this.data.stride+this.offset+e]=n,this}setX(t,e){return this.normalized&&(e=this._normalize(e)),this.data.array[t*this.data.stride+this.offset]=e,this}setY(t,e){return this.normalized&&(e=this._normalize(e)),this.data.array[t*this.data.stride+this.offset+1]=e,this}setZ(t,e){return this.normalized&&(e=this._normalize(e)),this.data.array[t*this.data.stride+this.offset+2]=e,this}setW(t,e){return this.normalized&&(e=this._normalize(e)),this.data.array[t*this.data.stride+this.offset+3]=e,this}getX(t){let e=this.data.array[t*this.data.stride+this.offset];return this.normalized&&(e=this._denormalize(e)),e}getY(t){let e=this.data.array[t*this.data.stride+this.offset+1];return this.normalized&&(e=this._denormalize(e)),e}getZ(t){let e=this.data.array[t*this.data.stride+this.offset+2];return this.normalized&&(e=this._denormalize(e)),e}getW(t){let e=this.data.array[t*this.data.stride+this.offset+3];return this.normalized&&(e=this._denormalize(e)),e}setXY(t,e,n){return t=t*this.data.stride+this.offset,this.normalized&&(e=this._normalize(e),n=this._normalize(n)),this.data.array[t+0]=e,this.data.array[t+1]=n,this}setXYZ(t,e,n,s){return t=t*this.data.stride+this.offset,this.normalized&&(e=this._normalize(e),n=this._normalize(n),s=this._normalize(s)),this.data.array[t+0]=e,this.data.array[t+1]=n,this.data.array[t+2]=s,this}setXYZW(t,e,n,s,r){return t=t*this.data.stride+this.offset,this.normalized&&(e=this._normalize(e),n=this._normalize(n),s=this._normalize(s),r=this._normalize(r)),this.data.array[t+0]=e,this.data.array[t+1]=n,this.data.array[t+2]=s,this.data.array[t+3]=r,this}clone(t){if(t===void 0){Qs("InterleavedBufferAttribute.clone(): Cloning an interleaved buffer attribute will de-interleave buffer data.");let e=[];for(let n=0;n<this.count;n++){let s=n*this.data.stride+this.offset;for(let r=0;r<this.itemSize;r++)e.push(this.data.array[s+r])}return new pe(new this.array.constructor(e),this.itemSize,this.normalized)}else return t.interleavedBuffers===void 0&&(t.interleavedBuffers={}),t.interleavedBuffers[this.data.uuid]===void 0&&(t.interleavedBuffers[this.data.uuid]=this.data.clone(t)),new i(t.interleavedBuffers[this.data.uuid],this.itemSize,this.offset,this.normalized)}toJSON(t){if(t===void 0){Qs("InterleavedBufferAttribute.toJSON(): Serializing an interleaved buffer attribute will de-interleave buffer data.");let e=[];for(let n=0;n<this.count;n++){let s=n*this.data.stride+this.offset;for(let r=0;r<this.itemSize;r++)e.push(this.data.array[s+r])}return{itemSize:this.itemSize,type:this.array.constructor.name,array:e,normalized:this.normalized}}else return t.interleavedBuffers===void 0&&(t.interleavedBuffers={}),t.interleavedBuffers[this.data.uuid]===void 0&&(t.interleavedBuffers[this.data.uuid]=this.data.toJSON(t)),{isInterleavedBufferAttribute:!0,itemSize:this.itemSize,data:this.data.uuid,offset:this.offset,normalized:this.normalized}}_denormalize(t){let e=this._normalizationScale;return e!==void 0?Math.max(t/e,-1):Tl(t,this.data.array)}_normalize(t){let e=this._normalizationScale;return e!==void 0?Math.round(t*e):Al(t,this.data.array)}},Uc=new U,jf=new U,Qf=new Vt,qe=class{constructor(t=new U(1,0,0),e=0){this.isPlane=!0,this.normal=t,this.constant=e}set(t,e){return this.normal.copy(t),this.constant=e,this}setComponents(t,e,n,s){return this.normal.set(t,e,n),this.constant=s,this}setFromNormalAndCoplanarPoint(t,e){return this.normal.copy(t),this.constant=-e.dot(this.normal),this}setFromCoplanarPoints(t,e,n){let s=Uc.subVectors(n,e).cross(jf.subVectors(t,e)).normalize();return this.setFromNormalAndCoplanarPoint(s,t),this}copy(t){return this.normal.copy(t.normal),this.constant=t.constant,this}normalize(){let t=1/this.normal.length();return this.normal.multiplyScalar(t),this.constant*=t,this}negate(){return this.constant*=-1,this.normal.negate(),this}distanceToPoint(t){return this.normal.dot(t)+this.constant}distanceToSphere(t){return this.distanceToPoint(t.center)-t.radius}projectPoint(t,e){return e.copy(t).addScaledVector(this.normal,-this.distanceToPoint(t))}intersectLine(t,e,n=!0){let s=t.delta(Uc),r=this.normal.dot(s);if(r===0)return this.distanceToPoint(t.start)===0?e.copy(t.start):null;let a=-(t.start.dot(this.normal)+this.constant)/r;return n===!0&&(a<0||a>1)?null:e.copy(t.start).addScaledVector(s,a)}intersectsLine(t){let e=this.distanceToPoint(t.start),n=this.distanceToPoint(t.end);return e<0&&n>0||n<0&&e>0}intersectsBox(t){return t.intersectsPlane(this)}intersectsSphere(t){return t.intersectsPlane(this)}coplanarPoint(t){return t.copy(this.normal).multiplyScalar(-this.constant)}applyMatrix4(t,e){let n=e||Qf.getNormalMatrix(t),s=this.coplanarPoint(Uc).applyMatrix4(t),r=this.normal.applyMatrix3(n).normalize();return this.constant=-s.dot(r),this}translate(t){return this.constant-=t.dot(this.normal),this}equals(t){return t.normal.equals(this.normal)&&t.constant===this.constant}clone(){return new this.constructor().copy(this)}toJSON(){return{normal:this.normal.toArray(),constant:this.constant}}fromJSON(t){return this.normal.fromArray(t.normal),this.constant=t.constant,this}},tp=0,Dn=class extends Nn{constructor(){super(),this.isMaterial=!0,Object.defineProperty(this,"id",{value:tp++}),this.uuid=Ni(),this.name="",this.type="Material",this.blending=Is,this.side=bn,this.vertexColors=!1,this.opacity=1,this.transparent=!1,this.alphaHash=!1,this.blendSrc=el,this.blendDst=nl,this.blendEquation=Ji,this.blendSrcAlpha=null,this.blendDstAlpha=null,this.blendEquationAlpha=null,this.blendColor=new Lt(0,0,0),this.blendAlpha=0,this.depthFunc=ys,this.depthTest=!0,this.depthWrite=!0,this.stencilWriteMask=255,this.stencilFunc=Oo,this.stencilRef=0,this.stencilFuncMask=255,this.stencilFail=xa,this.stencilZFail=xa,this.stencilZPass=xa,this.stencilWrite=!1,this.clippingPlanes=null,this.clipIntersection=!1,this.clipShadows=!1,this.shadowSide=null,this.colorWrite=!0,this.precision=null,this.polygonOffset=!1,this.polygonOffsetFactor=0,this.polygonOffsetUnits=0,this.dithering=!1,this.alphaToCoverage=!1,this.premultipliedAlpha=!1,this.forceSinglePass=!1,this.allowOverride=!0,this.visible=!0,this.toneMapped=!0,this.userData={},this.version=0,this._alphaTest=0}get alphaTest(){return this._alphaTest}set alphaTest(t){this._alphaTest>0!=t>0&&this.version++,this._alphaTest=t}onBeforeRender(){}onBeforeCompile(){}customProgramCacheKey(){return this.onBeforeCompile.toString()}setValues(t){if(t!==void 0)for(let e in t){let n=t[e];if(n===void 0){Ft(`Material: parameter '${e}' has value of undefined.`);continue}let s=this[e];if(s===void 0){Ft(`Material: '${e}' is not a property of THREE.${this.type}.`);continue}s&&s.isColor?s.set(n):s&&s.isVector2&&n&&n.isVector2||s&&s.isEuler&&n&&n.isEuler||s&&s.isVector3&&n&&n.isVector3?s.copy(n):this[e]=n}}toJSON(t){let e=t===void 0||typeof t=="string";e&&(t={textures:{},images:{}});let n={metadata:{version:4.7,type:"Material",generator:"Material.toJSON"}};n.uuid=this.uuid,n.type=this.type,n.blending=this.blending,n.side=this.side,n.shadowSide=this.shadowSide,n.vertexColors=this.vertexColors,n.opacity=this.opacity,n.transparent=this.transparent,n.blendSrc=this.blendSrc,n.blendDst=this.blendDst,n.blendEquation=this.blendEquation,n.blendSrcAlpha=this.blendSrcAlpha,n.blendDstAlpha=this.blendDstAlpha,n.blendEquationAlpha=this.blendEquationAlpha,n.blendColor=this.blendColor.getHex(),n.blendAlpha=this.blendAlpha,n.depthFunc=this.depthFunc,n.depthTest=this.depthTest,n.depthWrite=this.depthWrite,n.colorWrite=this.colorWrite,n.clipIntersection=this.clipIntersection,n.clipShadows=this.clipShadows,n.stencilWriteMask=this.stencilWriteMask,n.stencilFunc=this.stencilFunc,n.stencilRef=this.stencilRef,n.stencilFuncMask=this.stencilFuncMask,n.stencilFail=this.stencilFail,n.stencilZFail=this.stencilZFail,n.stencilZPass=this.stencilZPass,n.stencilWrite=this.stencilWrite,n.polygonOffset=this.polygonOffset,n.polygonOffsetFactor=this.polygonOffsetFactor,n.polygonOffsetUnits=this.polygonOffsetUnits,n.dithering=this.dithering,n.alphaTest=this.alphaTest,n.alphaHash=this.alphaHash,n.alphaToCoverage=this.alphaToCoverage,n.premultipliedAlpha=this.premultipliedAlpha,n.forceSinglePass=this.forceSinglePass,n.allowOverride=this.allowOverride,n.visible=this.visible,n.toneMapped=this.toneMapped,n.name=this.name,this.color&&this.color.isColor&&(n.color=this.color.getHex()),this.roughness!==void 0&&(n.roughness=this.roughness),this.metalness!==void 0&&(n.metalness=this.metalness),this.sheen!==void 0&&(n.sheen=this.sheen),this.sheenColor&&this.sheenColor.isColor&&(n.sheenColor=this.sheenColor.getHex()),this.sheenRoughness!==void 0&&(n.sheenRoughness=this.sheenRoughness),this.emissive&&this.emissive.isColor&&(n.emissive=this.emissive.getHex()),this.emissiveIntensity!==void 0&&(n.emissiveIntensity=this.emissiveIntensity),this.specular&&this.specular.isColor&&(n.specular=this.specular.getHex()),this.specularIntensity!==void 0&&(n.specularIntensity=this.specularIntensity),this.specularColor&&this.specularColor.isColor&&(n.specularColor=this.specularColor.getHex()),this.shininess!==void 0&&(n.shininess=this.shininess),this.clearcoat!==void 0&&(n.clearcoat=this.clearcoat),this.clearcoatRoughness!==void 0&&(n.clearcoatRoughness=this.clearcoatRoughness),this.diffuseRoughness!==void 0&&(n.diffuseRoughness=this.diffuseRoughness),this.diffuseRoughnessMap&&this.diffuseRoughnessMap.isTexture&&(n.diffuseRoughnessMap=this.diffuseRoughnessMap.toJSON(t).uuid),this.clearcoatMap&&this.clearcoatMap.isTexture&&(n.clearcoatMap=this.clearcoatMap.toJSON(t).uuid),this.clearcoatRoughnessMap&&this.clearcoatRoughnessMap.isTexture&&(n.clearcoatRoughnessMap=this.clearcoatRoughnessMap.toJSON(t).uuid),this.clearcoatNormalMap&&this.clearcoatNormalMap.isTexture&&(n.clearcoatNormalMap=this.clearcoatNormalMap.toJSON(t).uuid,n.clearcoatNormalScale=this.clearcoatNormalScale.toArray()),this.sheenColorMap&&this.sheenColorMap.isTexture&&(n.sheenColorMap=this.sheenColorMap.toJSON(t).uuid),this.sheenRoughnessMap&&this.sheenRoughnessMap.isTexture&&(n.sheenRoughnessMap=this.sheenRoughnessMap.toJSON(t).uuid),this.dispersion!==void 0&&(n.dispersion=this.dispersion),this.retroreflectivity!==void 0&&(n.retroreflectivity=this.retroreflectivity),this.iridescence!==void 0&&(n.iridescence=this.iridescence),this.iridescenceIOR!==void 0&&(n.iridescenceIOR=this.iridescenceIOR),this.iridescenceThicknessMinimum!==void 0&&(n.iridescenceThicknessMinimum=this.iridescenceThicknessMinimum),this.iridescenceThicknessMaximum!==void 0&&(n.iridescenceThicknessMaximum=this.iridescenceThicknessMaximum),this.iridescenceMap&&this.iridescenceMap.isTexture&&(n.iridescenceMap=this.iridescenceMap.toJSON(t).uuid),this.iridescenceThicknessMap&&this.iridescenceThicknessMap.isTexture&&(n.iridescenceThicknessMap=this.iridescenceThicknessMap.toJSON(t).uuid),this.anisotropy!==void 0&&(n.anisotropy=this.anisotropy),this.anisotropyRotation!==void 0&&(n.anisotropyRotation=this.anisotropyRotation),this.anisotropyMap&&this.anisotropyMap.isTexture&&(n.anisotropyMap=this.anisotropyMap.toJSON(t).uuid),this.map&&this.map.isTexture&&(n.map=this.map.toJSON(t).uuid),this.matcap&&this.matcap.isTexture&&(n.matcap=this.matcap.toJSON(t).uuid),this.alphaMap&&this.alphaMap.isTexture&&(n.alphaMap=this.alphaMap.toJSON(t).uuid),this.lightMap&&this.lightMap.isTexture&&(n.lightMap=this.lightMap.toJSON(t).uuid,n.lightMapIntensity=this.lightMapIntensity),this.aoMap&&this.aoMap.isTexture&&(n.aoMap=this.aoMap.toJSON(t).uuid,n.aoMapIntensity=this.aoMapIntensity),this.bumpMap&&this.bumpMap.isTexture&&(n.bumpMap=this.bumpMap.toJSON(t).uuid,n.bumpScale=this.bumpScale),this.normalMap&&this.normalMap.isTexture&&(n.normalMap=this.normalMap.toJSON(t).uuid,n.normalMapType=this.normalMapType,n.normalScale=this.normalScale.toArray()),this.displacementMap&&this.displacementMap.isTexture&&(n.displacementMap=this.displacementMap.toJSON(t).uuid,n.displacementScale=this.displacementScale,n.displacementBias=this.displacementBias),this.roughnessMap&&this.roughnessMap.isTexture&&(n.roughnessMap=this.roughnessMap.toJSON(t).uuid),this.metalnessMap&&this.metalnessMap.isTexture&&(n.metalnessMap=this.metalnessMap.toJSON(t).uuid),this.emissiveMap&&this.emissiveMap.isTexture&&(n.emissiveMap=this.emissiveMap.toJSON(t).uuid),this.specularMap&&this.specularMap.isTexture&&(n.specularMap=this.specularMap.toJSON(t).uuid),this.specularIntensityMap&&this.specularIntensityMap.isTexture&&(n.specularIntensityMap=this.specularIntensityMap.toJSON(t).uuid),this.specularColorMap&&this.specularColorMap.isTexture&&(n.specularColorMap=this.specularColorMap.toJSON(t).uuid),this.envMap&&this.envMap.isTexture&&(n.envMap=this.envMap.toJSON(t).uuid,this.combine!==void 0&&(n.combine=this.combine)),this.envMapRotation!==void 0&&(n.envMapRotation=this.envMapRotation.toArray()),this.envMapIntensity!==void 0&&(n.envMapIntensity=this.envMapIntensity),this.reflectivity!==void 0&&(n.reflectivity=this.reflectivity),this.refractionRatio!==void 0&&(n.refractionRatio=this.refractionRatio),this.gradientMap&&this.gradientMap.isTexture&&(n.gradientMap=this.gradientMap.toJSON(t).uuid),this.transmission!==void 0&&(n.transmission=this.transmission),this.transmissionMap&&this.transmissionMap.isTexture&&(n.transmissionMap=this.transmissionMap.toJSON(t).uuid),this.thickness!==void 0&&(n.thickness=this.thickness),this.thicknessMap&&this.thicknessMap.isTexture&&(n.thicknessMap=this.thicknessMap.toJSON(t).uuid),this.attenuationDistance!==void 0&&(n.attenuationDistance=this.attenuationDistance),this.attenuationColor!==void 0&&(n.attenuationColor=this.attenuationColor.getHex()),this.size!==void 0&&(n.size=this.size),this.sizeAttenuation!==void 0&&(n.sizeAttenuation=this.sizeAttenuation),Array.isArray(this.clippingPlanes)&&this.clippingPlanes.length>0&&(n.clippingPlanes=this.clippingPlanes.map(r=>r.toJSON())),this.rotation!==void 0&&(n.rotation=this.rotation),this.depthPacking!==void 0&&(n.depthPacking=this.depthPacking),this.linewidth!==void 0&&(n.linewidth=this.linewidth),this.linecap!==void 0&&(n.linecap=this.linecap),this.linejoin!==void 0&&(n.linejoin=this.linejoin),this.dashSize!==void 0&&(n.dashSize=this.dashSize),this.gapSize!==void 0&&(n.gapSize=this.gapSize),this.scale!==void 0&&(n.scale=this.scale),this.wireframe!==void 0&&(n.wireframe=this.wireframe),this.wireframeLinewidth!==void 0&&(n.wireframeLinewidth=this.wireframeLinewidth),this.wireframeLinecap!==void 0&&(n.wireframeLinecap=this.wireframeLinecap),this.wireframeLinejoin!==void 0&&(n.wireframeLinejoin=this.wireframeLinejoin),this.flatShading!==void 0&&(n.flatShading=this.flatShading),this.fog!==void 0&&(n.fog=this.fog),Object.keys(this.userData).length>0&&(n.userData=this.userData);function s(r){let a=[];for(let o in r){let c=r[o];delete c.metadata,a.push(c)}return a}if(e){let r=s(t.textures),a=s(t.images);r.length>0&&(n.textures=r),a.length>0&&(n.images=a)}return n}fromJSON(t,e){if(t.uuid!==void 0&&(this.uuid=t.uuid),t.name!==void 0&&(this.name=t.name),t.color!==void 0&&this.color!==void 0&&this.color.setHex(t.color),t.roughness!==void 0&&(this.roughness=t.roughness),t.metalness!==void 0&&(this.metalness=t.metalness),t.sheen!==void 0&&(this.sheen=t.sheen),t.sheenColor!==void 0&&(this.sheenColor=new Lt().setHex(t.sheenColor)),t.sheenRoughness!==void 0&&(this.sheenRoughness=t.sheenRoughness),t.emissive!==void 0&&this.emissive!==void 0&&this.emissive.setHex(t.emissive),t.specular!==void 0&&this.specular!==void 0&&this.specular.setHex(t.specular),t.specularIntensity!==void 0&&(this.specularIntensity=t.specularIntensity),t.specularColor!==void 0&&this.specularColor!==void 0&&this.specularColor.setHex(t.specularColor),t.shininess!==void 0&&(this.shininess=t.shininess),t.clearcoat!==void 0&&(this.clearcoat=t.clearcoat),t.clearcoatRoughness!==void 0&&(this.clearcoatRoughness=t.clearcoatRoughness),t.diffuseRoughness!==void 0&&(this.diffuseRoughness=t.diffuseRoughness),t.dispersion!==void 0&&(this.dispersion=t.dispersion),t.retroreflectivity!==void 0&&(this.retroreflectivity=t.retroreflectivity),t.iridescence!==void 0&&(this.iridescence=t.iridescence),t.iridescenceIOR!==void 0&&(this.iridescenceIOR=t.iridescenceIOR),t.iridescenceThicknessMinimum!==void 0&&(this.iridescenceThicknessMinimum=t.iridescenceThicknessMinimum),t.iridescenceThicknessMaximum!==void 0&&(this.iridescenceThicknessMaximum=t.iridescenceThicknessMaximum),t.iridescenceThicknessRange!==void 0&&(this.iridescenceThicknessMinimum=t.iridescenceThicknessRange[0],this.iridescenceThicknessMaximum=t.iridescenceThicknessRange[1]),t.transmission!==void 0&&(this.transmission=t.transmission),t.thickness!==void 0&&(this.thickness=t.thickness),t.attenuationDistance!==void 0&&(this.attenuationDistance=t.attenuationDistance),t.attenuationColor!==void 0&&this.attenuationColor!==void 0&&this.attenuationColor.setHex(t.attenuationColor),t.anisotropy!==void 0&&(this.anisotropy=t.anisotropy),t.anisotropyRotation!==void 0&&(this.anisotropyRotation=t.anisotropyRotation),t.fog!==void 0&&(this.fog=t.fog),t.flatShading!==void 0&&(this.flatShading=t.flatShading),t.blending!==void 0&&(this.blending=t.blending),t.combine!==void 0&&(this.combine=t.combine),t.side!==void 0&&(this.side=t.side),t.shadowSide!==void 0&&(this.shadowSide=t.shadowSide),t.opacity!==void 0&&(this.opacity=t.opacity),t.transparent!==void 0&&(this.transparent=t.transparent),t.alphaTest!==void 0&&(this.alphaTest=t.alphaTest),t.alphaHash!==void 0&&(this.alphaHash=t.alphaHash),t.depthFunc!==void 0&&(this.depthFunc=t.depthFunc),t.depthTest!==void 0&&(this.depthTest=t.depthTest),t.depthWrite!==void 0&&(this.depthWrite=t.depthWrite),t.colorWrite!==void 0&&(this.colorWrite=t.colorWrite),t.clippingPlanes!==void 0&&(this.clippingPlanes=t.clippingPlanes.map(n=>new qe().fromJSON(n))),t.clipIntersection!==void 0&&(this.clipIntersection=t.clipIntersection),t.clipShadows!==void 0&&(this.clipShadows=t.clipShadows),t.depthPacking!==void 0&&(this.depthPacking=t.depthPacking),t.blendSrc!==void 0&&(this.blendSrc=t.blendSrc),t.blendDst!==void 0&&(this.blendDst=t.blendDst),t.blendEquation!==void 0&&(this.blendEquation=t.blendEquation),t.blendSrcAlpha!==void 0&&(this.blendSrcAlpha=t.blendSrcAlpha),t.blendDstAlpha!==void 0&&(this.blendDstAlpha=t.blendDstAlpha),t.blendEquationAlpha!==void 0&&(this.blendEquationAlpha=t.blendEquationAlpha),t.blendColor!==void 0&&this.blendColor!==void 0&&this.blendColor.setHex(t.blendColor),t.blendAlpha!==void 0&&(this.blendAlpha=t.blendAlpha),t.stencilWriteMask!==void 0&&(this.stencilWriteMask=t.stencilWriteMask),t.stencilFunc!==void 0&&(this.stencilFunc=t.stencilFunc),t.stencilRef!==void 0&&(this.stencilRef=t.stencilRef),t.stencilFuncMask!==void 0&&(this.stencilFuncMask=t.stencilFuncMask),t.stencilFail!==void 0&&(this.stencilFail=t.stencilFail),t.stencilZFail!==void 0&&(this.stencilZFail=t.stencilZFail),t.stencilZPass!==void 0&&(this.stencilZPass=t.stencilZPass),t.stencilWrite!==void 0&&(this.stencilWrite=t.stencilWrite),t.wireframe!==void 0&&(this.wireframe=t.wireframe),t.wireframeLinewidth!==void 0&&(this.wireframeLinewidth=t.wireframeLinewidth),t.wireframeLinecap!==void 0&&(this.wireframeLinecap=t.wireframeLinecap),t.wireframeLinejoin!==void 0&&(this.wireframeLinejoin=t.wireframeLinejoin),t.rotation!==void 0&&(this.rotation=t.rotation),t.linewidth!==void 0&&(this.linewidth=t.linewidth),t.linecap!==void 0&&(this.linecap=t.linecap),t.linejoin!==void 0&&(this.linejoin=t.linejoin),t.dashSize!==void 0&&(this.dashSize=t.dashSize),t.gapSize!==void 0&&(this.gapSize=t.gapSize),t.scale!==void 0&&(this.scale=t.scale),t.polygonOffset!==void 0&&(this.polygonOffset=t.polygonOffset),t.polygonOffsetFactor!==void 0&&(this.polygonOffsetFactor=t.polygonOffsetFactor),t.polygonOffsetUnits!==void 0&&(this.polygonOffsetUnits=t.polygonOffsetUnits),t.dithering!==void 0&&(this.dithering=t.dithering),t.alphaToCoverage!==void 0&&(this.alphaToCoverage=t.alphaToCoverage),t.premultipliedAlpha!==void 0&&(this.premultipliedAlpha=t.premultipliedAlpha),t.forceSinglePass!==void 0&&(this.forceSinglePass=t.forceSinglePass),t.allowOverride!==void 0&&(this.allowOverride=t.allowOverride),t.visible!==void 0&&(this.visible=t.visible),t.toneMapped!==void 0&&(this.toneMapped=t.toneMapped),t.userData!==void 0&&(this.userData=t.userData),t.vertexColors!==void 0&&(typeof t.vertexColors=="number"?this.vertexColors=t.vertexColors>0:this.vertexColors=t.vertexColors),t.size!==void 0&&(this.size=t.size),t.sizeAttenuation!==void 0&&(this.sizeAttenuation=t.sizeAttenuation),t.map!==void 0&&(this.map=e[t.map]||null),t.matcap!==void 0&&(this.matcap=e[t.matcap]||null),t.alphaMap!==void 0&&(this.alphaMap=e[t.alphaMap]||null),t.bumpMap!==void 0&&(this.bumpMap=e[t.bumpMap]||null),t.bumpScale!==void 0&&(this.bumpScale=t.bumpScale),t.normalMap!==void 0&&(this.normalMap=e[t.normalMap]||null),t.normalMapType!==void 0&&(this.normalMapType=t.normalMapType),t.normalScale!==void 0){let n=t.normalScale;Array.isArray(n)===!1&&(n=[n,n]),this.normalScale=new Ut().fromArray(n)}return t.displacementMap!==void 0&&(this.displacementMap=e[t.displacementMap]||null),t.displacementScale!==void 0&&(this.displacementScale=t.displacementScale),t.displacementBias!==void 0&&(this.displacementBias=t.displacementBias),t.roughnessMap!==void 0&&(this.roughnessMap=e[t.roughnessMap]||null),t.metalnessMap!==void 0&&(this.metalnessMap=e[t.metalnessMap]||null),t.emissiveMap!==void 0&&(this.emissiveMap=e[t.emissiveMap]||null),t.emissiveIntensity!==void 0&&(this.emissiveIntensity=t.emissiveIntensity),t.specularMap!==void 0&&(this.specularMap=e[t.specularMap]||null),t.specularIntensityMap!==void 0&&(this.specularIntensityMap=e[t.specularIntensityMap]||null),t.specularColorMap!==void 0&&(this.specularColorMap=e[t.specularColorMap]||null),t.envMap!==void 0&&(this.envMap=e[t.envMap]||null),t.envMapRotation!==void 0&&this.envMapRotation.fromArray(t.envMapRotation),t.envMapIntensity!==void 0&&(this.envMapIntensity=t.envMapIntensity),t.reflectivity!==void 0&&(this.reflectivity=t.reflectivity),t.refractionRatio!==void 0&&(this.refractionRatio=t.refractionRatio),t.lightMap!==void 0&&(this.lightMap=e[t.lightMap]||null),t.lightMapIntensity!==void 0&&(this.lightMapIntensity=t.lightMapIntensity),t.aoMap!==void 0&&(this.aoMap=e[t.aoMap]||null),t.aoMapIntensity!==void 0&&(this.aoMapIntensity=t.aoMapIntensity),t.gradientMap!==void 0&&(this.gradientMap=e[t.gradientMap]||null),t.clearcoatMap!==void 0&&(this.clearcoatMap=e[t.clearcoatMap]||null),t.clearcoatRoughnessMap!==void 0&&(this.clearcoatRoughnessMap=e[t.clearcoatRoughnessMap]||null),t.clearcoatNormalMap!==void 0&&(this.clearcoatNormalMap=e[t.clearcoatNormalMap]||null),t.clearcoatNormalScale!==void 0&&(this.clearcoatNormalScale=new Ut().fromArray(t.clearcoatNormalScale)),t.diffuseRoughnessMap!==void 0&&(this.diffuseRoughnessMap=e[t.diffuseRoughnessMap]||null),t.iridescenceMap!==void 0&&(this.iridescenceMap=e[t.iridescenceMap]||null),t.iridescenceThicknessMap!==void 0&&(this.iridescenceThicknessMap=e[t.iridescenceThicknessMap]||null),t.transmissionMap!==void 0&&(this.transmissionMap=e[t.transmissionMap]||null),t.thicknessMap!==void 0&&(this.thicknessMap=e[t.thicknessMap]||null),t.anisotropyMap!==void 0&&(this.anisotropyMap=e[t.anisotropyMap]||null),t.sheenColorMap!==void 0&&(this.sheenColorMap=e[t.sheenColorMap]||null),t.sheenRoughnessMap!==void 0&&(this.sheenRoughnessMap=e[t.sheenRoughnessMap]||null),this}clone(){return new this.constructor().copy(this)}copy(t){this.name=t.name,this.blending=t.blending,this.side=t.side,this.vertexColors=t.vertexColors,this.opacity=t.opacity,this.transparent=t.transparent,this.blendSrc=t.blendSrc,this.blendDst=t.blendDst,this.blendEquation=t.blendEquation,this.blendSrcAlpha=t.blendSrcAlpha,this.blendDstAlpha=t.blendDstAlpha,this.blendEquationAlpha=t.blendEquationAlpha,this.blendColor.copy(t.blendColor),this.blendAlpha=t.blendAlpha,this.depthFunc=t.depthFunc,this.depthTest=t.depthTest,this.depthWrite=t.depthWrite,this.stencilWriteMask=t.stencilWriteMask,this.stencilFunc=t.stencilFunc,this.stencilRef=t.stencilRef,this.stencilFuncMask=t.stencilFuncMask,this.stencilFail=t.stencilFail,this.stencilZFail=t.stencilZFail,this.stencilZPass=t.stencilZPass,this.stencilWrite=t.stencilWrite;let e=t.clippingPlanes,n=null;if(e!==null){let s=e.length;n=new Array(s);for(let r=0;r!==s;++r)n[r]=e[r].clone()}return this.clippingPlanes=n,this.clipIntersection=t.clipIntersection,this.clipShadows=t.clipShadows,this.shadowSide=t.shadowSide,this.colorWrite=t.colorWrite,this.precision=t.precision,this.polygonOffset=t.polygonOffset,this.polygonOffsetFactor=t.polygonOffsetFactor,this.polygonOffsetUnits=t.polygonOffsetUnits,this.dithering=t.dithering,this.alphaTest=t.alphaTest,this.alphaHash=t.alphaHash,this.alphaToCoverage=t.alphaToCoverage,this.premultipliedAlpha=t.premultipliedAlpha,this.forceSinglePass=t.forceSinglePass,this.allowOverride=t.allowOverride,this.visible=t.visible,this.toneMapped=t.toneMapped,this.userData=JSON.parse(JSON.stringify(t.userData)),this}dispose(){this.dispatchEvent({type:"dispose"})}set needsUpdate(t){t===!0&&this.version++}};var ni=new U,Fc=new U,Kr=new U,$r=new U,Si=class{constructor(t=new U,e=new U(0,0,-1)){this.origin=t,this.direction=e}set(t,e){return this.origin.copy(t),this.direction.copy(e),this}copy(t){return this.origin.copy(t.origin),this.direction.copy(t.direction),this}at(t,e){return e.copy(this.origin).addScaledVector(this.direction,t)}lookAt(t){return this.direction.copy(t).sub(this.origin).normalize(),this}recast(t){return this.origin.copy(this.at(t,ni)),this}closestPointToPoint(t,e){e.subVectors(t,this.origin);let n=e.dot(this.direction);return n<0?e.copy(this.origin):e.copy(this.origin).addScaledVector(this.direction,n)}distanceToPoint(t){return Math.sqrt(this.distanceSqToPoint(t))}distanceSqToPoint(t){let e=ni.subVectors(t,this.origin).dot(this.direction);return e<0?this.origin.distanceToSquared(t):(ni.copy(this.origin).addScaledVector(this.direction,e),ni.distanceToSquared(t))}distanceSqToSegment(t,e,n,s){Fc.copy(t).add(e).multiplyScalar(.5),Kr.copy(e).sub(t).normalize(),$r.copy(this.origin).sub(Fc);let r=t.distanceTo(e)*.5,a=-this.direction.dot(Kr),o=$r.dot(this.direction),c=-$r.dot(Kr),l=$r.lengthSq(),h=Math.abs(1-a*a),u,f,d,m;if(h>0)if(u=a*c-o,f=a*o-c,m=r*h,u>=0)if(f>=-m)if(f<=m){let _=1/h;u*=_,f*=_,d=u*(u+a*f+2*o)+f*(a*u+f+2*c)+l}else f=r,u=Math.max(0,-(a*f+o)),d=-u*u+f*(f+2*c)+l;else f=-r,u=Math.max(0,-(a*f+o)),d=-u*u+f*(f+2*c)+l;else f<=-m?(u=Math.max(0,-(-a*r+o)),f=u>0?-r:Math.min(Math.max(-r,-c),r),d=-u*u+f*(f+2*c)+l):f<=m?(u=0,f=Math.min(Math.max(-r,-c),r),d=f*(f+2*c)+l):(u=Math.max(0,-(a*r+o)),f=u>0?r:Math.min(Math.max(-r,-c),r),d=-u*u+f*(f+2*c)+l);else f=a>0?-r:r,u=Math.max(0,-(a*f+o)),d=-u*u+f*(f+2*c)+l;return n&&n.copy(this.origin).addScaledVector(this.direction,u),s&&s.copy(Fc).addScaledVector(Kr,f),d}intersectSphere(t,e){if(t.radius<0)return null;ni.subVectors(t.center,this.origin);let n=ni.dot(this.direction),s=ni.dot(ni)-n*n,r=t.radius*t.radius;if(s>r)return null;let a=Math.sqrt(r-s),o=n-a,c=n+a;return c<0?null:o<0?this.at(c,e):this.at(o,e)}intersectsSphere(t){return t.radius<0?!1:this.distanceSqToPoint(t.center)<=t.radius*t.radius}distanceToPlane(t){let e=t.normal.dot(this.direction);if(e===0)return t.distanceToPoint(this.origin)===0?0:null;let n=-(this.origin.dot(t.normal)+t.constant)/e;return n>=0?n:null}intersectPlane(t,e){let n=this.distanceToPlane(t);return n===null?null:this.at(n,e)}intersectsPlane(t){let e=t.distanceToPoint(this.origin);return e===0||t.normal.dot(this.direction)*e<0}intersectBox(t,e){let n,s,r,a,o,c,l=1/this.direction.x,h=1/this.direction.y,u=1/this.direction.z,f=this.origin;return l>=0?(n=(t.min.x-f.x)*l,s=(t.max.x-f.x)*l):(n=(t.max.x-f.x)*l,s=(t.min.x-f.x)*l),h>=0?(r=(t.min.y-f.y)*h,a=(t.max.y-f.y)*h):(r=(t.max.y-f.y)*h,a=(t.min.y-f.y)*h),n>a||r>s||((r>n||isNaN(n))&&(n=r),(a<s||isNaN(s))&&(s=a),u>=0?(o=(t.min.z-f.z)*u,c=(t.max.z-f.z)*u):(o=(t.max.z-f.z)*u,c=(t.min.z-f.z)*u),n>c||o>s)||((o>n||n!==n)&&(n=o),(c<s||s!==s)&&(s=c),s<0)?null:this.at(n>=0?n:s,e)}intersectsBox(t){return this.intersectBox(t,ni)!==null}intersectTriangle(t,e,n,s,r){let a=this.origin,o=this.direction,c=o.x,l=o.y,h=o.z,u=t.x-a.x,f=t.y-a.y,d=t.z-a.z,m=e.x-a.x,_=e.y-a.y,g=e.z-a.z,p=n.x-a.x,y=n.y-a.y,A=n.z-a.z,w=Math.abs(c),E=Math.abs(l),T=Math.abs(h),v,M,D,C,I,L,H,P,V,G,F,Y;if(w>=E&&w>=T?(D=c,L=u,V=m,Y=p,c>=0?(v=l,M=h,C=f,I=d,H=_,P=g,G=y,F=A):(v=h,M=l,C=d,I=f,H=g,P=_,G=A,F=y)):E>=T?(D=l,L=f,V=_,Y=y,l>=0?(v=h,M=c,C=d,I=u,H=g,P=m,G=A,F=p):(v=c,M=h,C=u,I=d,H=m,P=g,G=p,F=A)):(D=h,L=d,V=g,Y=A,h>=0?(v=c,M=l,C=u,I=f,H=m,P=_,G=p,F=y):(v=l,M=c,C=f,I=u,H=_,P=m,G=y,F=p)),D===0)return null;let z=v/D,Z=M/D,j=1/D,ut=C-z*L,Et=I-Z*L,K=H-z*V,ot=P-Z*V,_t=G-z*Y,Ct=F-Z*Y,dt=_t*ot-Ct*K,Mt=ut*Ct-Et*_t,kt=K*Et-ot*ut;if(s){if(dt<0||Mt<0||kt<0)return null}else if((dt<0||Mt<0||kt<0)&&(dt>0||Mt>0||kt>0))return null;let St=dt+Mt+kt;if(St===0)return null;let Bt=j*(dt*L+Mt*V+kt*Y);return(St>0?Bt<0:Bt>0)?null:this.at(Bt/St,r)}applyMatrix4(t){return this.origin.applyMatrix4(t),this.direction.transformDirection(t),this}equals(t){return t.origin.equals(this.origin)&&t.direction.equals(this.direction)}clone(){return new this.constructor().copy(this)}},ai=class extends Dn{constructor(t){super(),this.isMeshBasicMaterial=!0,this.type="MeshBasicMaterial",this.color=new Lt(16777215),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new Gn,this.combine=Ka,this.reflectivity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.color.copy(t.color),this.map=t.map,this.lightMap=t.lightMap,this.lightMapIntensity=t.lightMapIntensity,this.aoMap=t.aoMap,this.aoMapIntensity=t.aoMapIntensity,this.specularMap=t.specularMap,this.alphaMap=t.alphaMap,this.envMap=t.envMap,this.envMapRotation.copy(t.envMapRotation),this.combine=t.combine,this.reflectivity=t.reflectivity,this.refractionRatio=t.refractionRatio,this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this.wireframeLinecap=t.wireframeLinecap,this.wireframeLinejoin=t.wireframeLinejoin,this.fog=t.fog,this}},Vh=new ce,ki=new Si,jr=new _n,Gh=new U,Qr=new U,ta=new U,ea=new U,Oc=new U,na=new U,Wh=new U,ia=new U,wt=class extends De{constructor(t=new xe,e=new ai){super(),this.isMesh=!0,this.type="Mesh",this.geometry=t,this.material=e,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.count=1,this.updateMorphTargets()}copy(t,e){return super.copy(t,e),t.morphTargetInfluences!==void 0?this.morphTargetInfluences=t.morphTargetInfluences.slice():this.morphTargetInfluences=void 0,t.morphTargetDictionary!==void 0?this.morphTargetDictionary=Object.assign({},t.morphTargetDictionary):this.morphTargetDictionary=void 0,this.material=Array.isArray(t.material)?t.material.slice():t.material,this.geometry=t.geometry,this}updateMorphTargets(){let e=this.geometry.morphAttributes,n=Object.keys(e);if(n.length>0){let s=e[n[0]];if(s!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let r=0,a=s.length;r<a;r++){let o=s[r].name||String(r);this.morphTargetInfluences.push(0),this.morphTargetDictionary[o]=r}}}}getVertexPosition(t,e){let n=this.geometry,s=n.attributes.position,r=n.morphAttributes.position,a=n.morphTargetsRelative;e.fromBufferAttribute(s,t);let o=this.morphTargetInfluences;if(r&&o){na.set(0,0,0);for(let c=0,l=r.length;c<l;c++){let h=o[c],u=r[c];h!==0&&(Oc.fromBufferAttribute(u,t),a?na.addScaledVector(Oc,h):na.addScaledVector(Oc.sub(e),h))}e.add(na)}return e}intersectsFrustum(t){return t.intersectsObject(this)}raycast(t,e){let n=this.geometry,s=this.material,r=this.matrixWorld;s!==void 0&&(n.boundingSphere===null&&n.computeBoundingSphere(),jr.copy(n.boundingSphere),jr.applyMatrix4(r),ki.copy(t.ray).recast(t.near),!(jr.containsPoint(ki.origin)===!1&&(ki.intersectSphere(jr,Gh)===null||ki.origin.distanceToSquared(Gh)>(t.far-t.near)**2))&&(Vh.copy(r).invert(),ki.copy(t.ray).applyMatrix4(Vh),!(n.boundingBox!==null&&ki.intersectsBox(n.boundingBox)===!1)&&this._computeIntersections(t,e,ki)))}_computeIntersections(t,e,n){let s,r=this.geometry,a=this.material,o=r.index,c=r.attributes.position,l=r.attributes.uv,h=r.attributes.uv1,u=r.attributes.normal,f=r.groups,d=r.drawRange;if(o!==null)if(Array.isArray(a))for(let m=0,_=f.length;m<_;m++){let g=f[m],p=a[g.materialIndex],y=Math.max(g.start,d.start),A=Math.min(o.count,Math.min(g.start+g.count,d.start+d.count));for(let w=y,E=A;w<E;w+=3){let T=o.getX(w),v=o.getX(w+1),M=o.getX(w+2);s=sa(this,p,t,n,l,h,u,T,v,M),s&&(s.faceIndex=Math.floor(w/3),s.face.materialIndex=g.materialIndex,e.push(s))}}else{let m=Math.max(0,d.start),_=Math.min(o.count,d.start+d.count);for(let g=m,p=_;g<p;g+=3){let y=o.getX(g),A=o.getX(g+1),w=o.getX(g+2);s=sa(this,a,t,n,l,h,u,y,A,w),s&&(s.faceIndex=Math.floor(g/3),e.push(s))}}else if(c!==void 0)if(Array.isArray(a))for(let m=0,_=f.length;m<_;m++){let g=f[m],p=a[g.materialIndex],y=Math.max(g.start,d.start),A=Math.min(c.count,Math.min(g.start+g.count,d.start+d.count));for(let w=y,E=A;w<E;w+=3){let T=w,v=w+1,M=w+2;s=sa(this,p,t,n,l,h,u,T,v,M),s&&(s.faceIndex=Math.floor(w/3),s.face.materialIndex=g.materialIndex,e.push(s))}}else{let m=Math.max(0,d.start),_=Math.min(c.count,d.start+d.count);for(let g=m,p=_;g<p;g+=3){let y=g,A=g+1,w=g+2;s=sa(this,a,t,n,l,h,u,y,A,w),s&&(s.faceIndex=Math.floor(g/3),e.push(s))}}}};function ep(i,t,e,n,s,r,a,o){let c;if(t.side===Ce?c=n.intersectTriangle(a,r,s,!0,o):c=n.intersectTriangle(s,r,a,t.side===bn,o),c===null)return null;ia.copy(o),ia.applyMatrix4(i.matrixWorld);let l=e.ray.origin.distanceTo(ia);return l<e.near||l>e.far?null:{distance:l,point:ia.clone(),object:i}}function sa(i,t,e,n,s,r,a,o,c,l){i.getVertexPosition(o,Qr),i.getVertexPosition(c,ta),i.getVertexPosition(l,ea);let h=ep(i,t,e,n,Qr,ta,ea,Wh);if(h){let u=new U;ii.getBarycoord(Wh,Qr,ta,ea,u),s&&(h.uv=ii.getInterpolatedAttribute(s,o,c,l,u,new Ut)),r&&(h.uv1=ii.getInterpolatedAttribute(r,o,c,l,u,new Ut)),a&&(h.normal=ii.getInterpolatedAttribute(a,o,c,l,u,new U),h.normal.dot(n.direction)>0&&h.normal.multiplyScalar(-1));let f={a:o,b:c,c:l,normal:new U,materialIndex:0};ii.getNormal(Qr,ta,ea,f.normal),h.face=f,h.barycoord=u}return h}var Vi=class extends dn{constructor(t=null,e=1,n=1,s,r,a,o,c,l=Ge,h=Ge,u,f){super(null,a,o,c,l,h,s,r,u,f),this.isDataTexture=!0,this.image={data:t,width:e,height:n},this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}};var ir=class extends pe{constructor(t,e,n,s=1){super(t,e,n),this.isInstancedBufferAttribute=!0,this.meshPerAttribute=s}copy(t){return super.copy(t),this.meshPerAttribute=t.meshPerAttribute,this}toJSON(){let t=super.toJSON();return t.meshPerAttribute=this.meshPerAttribute,t.isInstancedBufferAttribute=!0,t}},ds=new ce,Xh=new ce,ra=[],Yh=new Ue,np=new ce,Ws=new wt,Xs=new _n,sr=class extends wt{constructor(t,e,n){super(t,e),this.isInstancedMesh=!0,this.instanceMatrix=new ir(new Float32Array(n*16),16),this.instanceColor=null,this.morphTexture=null,this.count=n,this.boundingBox=null,this.boundingSphere=null;for(let s=0;s<n;s++)this.setMatrixAt(s,np)}computeBoundingBox(){let t=this.geometry,e=this.count;this.boundingBox===null&&(this.boundingBox=new Ue),t.boundingBox===null&&t.computeBoundingBox(),this.boundingBox.makeEmpty();for(let n=0;n<e;n++)this.getMatrixAt(n,ds),Yh.copy(t.boundingBox).applyMatrix4(ds),this.boundingBox.union(Yh)}computeBoundingSphere(){let t=this.geometry,e=this.count;this.boundingSphere===null&&(this.boundingSphere=new _n),t.boundingSphere===null&&t.computeBoundingSphere(),this.boundingSphere.makeEmpty();for(let n=0;n<e;n++)this.getMatrixAt(n,ds),Xs.copy(t.boundingSphere).applyMatrix4(ds),this.boundingSphere.union(Xs)}copy(t,e){return super.copy(t,e),this.instanceMatrix.copy(t.instanceMatrix),this.morphTexture=t.morphTexture!==null?t.morphTexture.clone():null,this.instanceColor=t.instanceColor!==null?t.instanceColor.clone():null,this.count=t.count,this.boundingBox=t.boundingBox!==null?t.boundingBox.clone():null,this.boundingSphere=t.boundingSphere!==null?t.boundingSphere.clone():null,this}getColorAt(t,e){return this.instanceColor===null?e.setRGB(1,1,1):e.fromArray(this.instanceColor.array,t*3)}getMatrixAt(t,e){return e.fromArray(this.instanceMatrix.array,t*16)}getMorphAt(t,e){let n=e.morphTargetInfluences,s=this.morphTexture.source.data.data,r=n.length+1,a=t*r+1;for(let o=0;o<n.length;o++)n[o]=s[a+o]}raycast(t,e){let n=this.matrixWorld,s=this.count;if(Ws.geometry=this.geometry,Ws.material=this.material,Ws.material!==void 0&&(this.boundingSphere===null&&this.computeBoundingSphere(),Xs.copy(this.boundingSphere),Xs.applyMatrix4(n),t.ray.intersectsSphere(Xs)!==!1))for(let r=0;r<s;r++){this.getMatrixAt(r,ds),Xh.multiplyMatrices(n,ds),Ws.matrixWorld=Xh,Ws.raycast(t,ra);for(let a=0,o=ra.length;a<o;a++){let c=ra[a];c.instanceId=r,c.object=this,e.push(c)}ra.length=0}}setColorAt(t,e){return this.instanceColor===null&&(this.instanceColor=new ir(new Float32Array(this.instanceMatrix.count*3).fill(1),3)),e.toArray(this.instanceColor.array,t*3),this}setMatrixAt(t,e){return e.toArray(this.instanceMatrix.array,t*16),this}setMorphAt(t,e){let n=e.morphTargetInfluences,s=n.length+1;this.morphTexture===null&&(this.morphTexture=new Vi(new Float32Array(s*this.count),s,this.count,Ds,An));let r=this.morphTexture.source.data.data,a=0;for(let l=0;l<n.length;l++)a+=n[l];let o=this.geometry.morphTargetsRelative?1:1-a,c=s*t;return r[c]=o,r.set(n,c+1),this}updateMorphTargets(){}dispose(){super.dispose(),this.instanceMatrix.dispose(),this.instanceColor!==null&&this.instanceColor.dispose(),this.morphTexture!==null&&(this.morphTexture.dispose(),this.morphTexture=null)}},zi=new _n,ip=new Ut(.5,.5),aa=new U,wi=class{constructor(t=new qe,e=new qe,n=new qe,s=new qe,r=new qe,a=new qe){this.planes=[t,e,n,s,r,a]}set(t,e,n,s,r,a){let o=this.planes;return o[0].copy(t),o[1].copy(e),o[2].copy(n),o[3].copy(s),o[4].copy(r),o[5].copy(a),this}copy(t){let e=this.planes;for(let n=0;n<6;n++)e[n].copy(t.planes[n]);return this}setFromProjectionMatrix(t,e=En,n=!1){let s=this.planes,r=t.elements,a=r[0],o=r[1],c=r[2],l=r[3],h=r[4],u=r[5],f=r[6],d=r[7],m=r[8],_=r[9],g=r[10],p=r[11],y=r[12],A=r[13],w=r[14],E=r[15];if(s[0].setComponents(l-a,d-h,p-m,E-y).normalize(),s[1].setComponents(l+a,d+h,p+m,E+y).normalize(),s[2].setComponents(l+o,d+u,p+_,E+A).normalize(),s[3].setComponents(l-o,d-u,p-_,E-A).normalize(),n)s[4].setComponents(c,f,g,w).normalize(),s[5].setComponents(l-c,d-f,p-g,E-w).normalize();else if(s[4].setComponents(l-c,d-f,p-g,E-w).normalize(),e===En)s[5].setComponents(l+c,d+f,p+g,E+w).normalize();else if(e===bs)s[5].setComponents(c,f,g,w).normalize();else throw new Error("THREE.Frustum.setFromProjectionMatrix(): Invalid coordinate system: "+e);return this}intersectsObject(t){if(t.boundingSphere!==void 0)t.boundingSphere===null&&t.computeBoundingSphere(),zi.copy(t.boundingSphere).applyMatrix4(t.matrixWorld);else{let e=t.geometry;e.boundingSphere===null&&e.computeBoundingSphere(),zi.copy(e.boundingSphere).applyMatrix4(t.matrixWorld)}return this.intersectsSphere(zi)}intersectsSprite(t){zi.center.set(0,0,0);let e=ip.distanceTo(t.center);return zi.radius=.7071067811865476+e,zi.applyMatrix4(t.matrixWorld),this.intersectsSphere(zi)}intersectsSphere(t){let e=this.planes,n=t.center,s=-t.radius;for(let r=0;r<6;r++)if(e[r].distanceToPoint(n)<s)return!1;return!0}intersectsBox(t){let e=this.planes;for(let n=0;n<6;n++){let s=e[n];if(aa.x=s.normal.x>0?t.max.x:t.min.x,aa.y=s.normal.y>0?t.max.y:t.min.y,aa.z=s.normal.z>0?t.max.z:t.min.z,s.distanceToPoint(aa)<0)return!1}return!0}containsPoint(t){let e=this.planes;for(let n=0;n<6;n++)if(e[n].distanceToPoint(t)<0)return!1;return!0}clone(){return new this.constructor().copy(this)}},qh=new ce,Na=class i{constructor(){this.coordinateSystem=En,this._frustums=[],this._count=0}setFromArrayCamera(t){let e=t.cameras,n=this._frustums;for(let s=0;s<e.length;s++){let r=e[s];qh.multiplyMatrices(r.projectionMatrix,r.matrixWorldInverse),n[s]===void 0&&(n[s]=new wi),n[s].setFromProjectionMatrix(qh,r.coordinateSystem,r.reversedDepth)}return this._count=e.length,this}getFrustum(t){return this._frustums[t]}intersectsObject(t){let e=this._frustums;for(let n=0;n<this._count;n++)if(e[n].intersectsObject(t))return!0;return!1}intersectsSprite(t){let e=this._frustums;for(let n=0;n<this._count;n++)if(e[n].intersectsSprite(t))return!0;return!1}intersectsSphere(t){let e=this._frustums;for(let n=0;n<this._count;n++)if(e[n].intersectsSphere(t))return!0;return!1}intersectsBox(t){let e=this._frustums;for(let n=0;n<this._count;n++)if(e[n].intersectsBox(t))return!0;return!1}containsPoint(t){let e=this._frustums;for(let n=0;n<this._count;n++)if(e[n].containsPoint(t))return!0;return!1}copy(t){this.coordinateSystem=t.coordinateSystem;let e=this._frustums,n=t._frustums;for(let s=0;s<t._count;s++)e[s]===void 0&&(e[s]=new wi),e[s].copy(n[s]);return this._count=t._count,this}clone(){return new i().copy(this)}};var Wn=class extends Dn{constructor(t){super(),this.isLineBasicMaterial=!0,this.type="LineBasicMaterial",this.color=new Lt(16777215),this.map=null,this.linewidth=1,this.linecap="round",this.linejoin="round",this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.color.copy(t.color),this.map=t.map,this.linewidth=t.linewidth,this.linecap=t.linecap,this.linejoin=t.linejoin,this.fog=t.fog,this}},La=new U,Da=new U,Zh=new ce,Ys=new Si,oa=new _n,Bc=new U,Jh=new U,Ua=class extends De{constructor(t=new xe,e=new Wn){super(),this.isLine=!0,this.type="Line",this.geometry=t,this.material=e,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.updateMorphTargets()}copy(t,e){return super.copy(t,e),t.morphTargetInfluences!==void 0?this.morphTargetInfluences=t.morphTargetInfluences.slice():this.morphTargetInfluences=void 0,t.morphTargetDictionary!==void 0?this.morphTargetDictionary=Object.assign({},t.morphTargetDictionary):this.morphTargetDictionary=void 0,this.material=Array.isArray(t.material)?t.material.slice():t.material,this.geometry=t.geometry,this}computeLineDistances(){let t=this.geometry;if(t.index===null){let e=t.attributes.position,n=[0];for(let s=1,r=e.count;s<r;s++)La.fromBufferAttribute(e,s-1),Da.fromBufferAttribute(e,s),n[s]=n[s-1],n[s]+=La.distanceTo(Da);t.setAttribute("lineDistance",new ne(n,1))}else Ft("Line.computeLineDistances(): Computation only possible with non-indexed BufferGeometry.");return this}intersectsFrustum(t){return t.intersectsObject(this)}raycast(t,e){let n=this.geometry,s=this.matrixWorld,r=t.params.Line.threshold,a=n.drawRange;if(n.boundingSphere===null&&n.computeBoundingSphere(),oa.copy(n.boundingSphere),oa.applyMatrix4(s),oa.radius+=r,t.ray.intersectsSphere(oa)===!1)return;Zh.copy(s).invert(),Ys.copy(t.ray).applyMatrix4(Zh);let o=r/((this.scale.x+this.scale.y+this.scale.z)/3),c=o*o,l=this.isLineSegments?2:1,h=n.index,f=n.attributes.position;if(h!==null){let d=Math.max(0,a.start),m=Math.min(h.count,a.start+a.count);for(let _=d,g=m-1;_<g;_+=l){let p=h.getX(_),y=h.getX(_+1),A=ca(this,t,Ys,c,p,y,_);A&&e.push(A)}if(this.isLineLoop){let _=h.getX(m-1),g=h.getX(d),p=ca(this,t,Ys,c,_,g,m-1);p&&e.push(p)}}else{let d=Math.max(0,a.start),m=Math.min(f.count,a.start+a.count);for(let _=d,g=m-1;_<g;_+=l){let p=ca(this,t,Ys,c,_,_+1,_);p&&e.push(p)}if(this.isLineLoop){let _=ca(this,t,Ys,c,m-1,d,m-1);_&&e.push(_)}}}updateMorphTargets(){let e=this.geometry.morphAttributes,n=Object.keys(e);if(n.length>0){let s=e[n[0]];if(s!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let r=0,a=s.length;r<a;r++){let o=s[r].name||String(r);this.morphTargetInfluences.push(0),this.morphTargetDictionary[o]=r}}}}};function ca(i,t,e,n,s,r,a){let o=i.geometry.attributes.position;if(La.fromBufferAttribute(o,s),Da.fromBufferAttribute(o,r),e.distanceSqToSegment(La,Da,Bc,Jh)>n)return;Bc.applyMatrix4(i.matrixWorld);let l=t.ray.origin.distanceTo(Bc);if(!(l<t.near||l>t.far))return{distance:l,point:Jh.clone().applyMatrix4(i.matrixWorld),index:a,face:null,faceIndex:null,barycoord:null,object:i}}var Kh=new U,$h=new U,oi=class extends Ua{constructor(t,e){super(t,e),this.isLineSegments=!0,this.type="LineSegments"}computeLineDistances(){let t=this.geometry;if(t.index===null){let e=t.attributes.position,n=[];for(let s=0,r=e.count;s<r;s+=2)Kh.fromBufferAttribute(e,s),$h.fromBufferAttribute(e,s+1),n[s]=s===0?0:n[s-1],n[s+1]=n[s]+Kh.distanceTo($h);t.setAttribute("lineDistance",new ne(n,1))}else Ft("LineSegments.computeLineDistances(): Computation only possible with non-indexed BufferGeometry.");return this}};var rr=class extends dn{constructor(t=[],e=Ki,n,s,r,a,o,c,l,h){super(t,e,n,s,r,a,o,c,l,h),this.isCubeTexture=!0,this.flipY=!1}get images(){return this.image}set images(t){this.image=t}};var ci=class extends dn{constructor(t,e,n=Fn,s,r,a,o=Ge,c=Ge,l,h=ri,u=1){if(h!==ri&&h!==hi)throw new Error("THREE.DepthTexture: format must be either THREE.DepthFormat or THREE.DepthStencilFormat");let f={width:t,height:e,depth:u};super(f,s,r,a,o,c,h,n,l),this.isDepthTexture=!0,this.flipY=!1,this.generateMipmaps=!1,this.compareFunction=null}copy(t){return super.copy(t),this.source=new ws(Object.assign({},t.image)),this.compareFunction=t.compareFunction,this}toJSON(t){let e=super.toJSON(t);return e.compareFunction=this.compareFunction,e}},ar=class extends ci{constructor(t,e=Fn,n=Ki,s,r,a=Ge,o=Ge,c,l=ri){let h={width:t,height:t,depth:1},u=[h,h,h,h,h,h];super(t,t,e,n,s,r,a,o,c,l),this.image=u,this.isCubeDepthTexture=!0,this.isCubeTexture=!0}get images(){return this.image}set images(t){this.image=t}},or=class extends dn{constructor(t=null){super(),this.sourceTexture=t,this.isExternalTexture=!0}copy(t){return super.copy(t),this.sourceTexture=t.sourceTexture,this}},Re=class i extends xe{constructor(t=1,e=1,n=1,s=1,r=1,a=1){super(),this.type="BoxGeometry",this.parameters={width:t,height:e,depth:n,widthSegments:s,heightSegments:r,depthSegments:a};let o=this;s=Math.floor(s),r=Math.floor(r),a=Math.floor(a);let c=[],l=[],h=[],u=[],f=0,d=0;m("z","y","x",-1,-1,n,e,t,a,r,0),m("z","y","x",1,-1,n,e,-t,a,r,1),m("x","z","y",1,1,t,n,e,s,a,2),m("x","z","y",1,-1,t,n,-e,s,a,3),m("x","y","z",1,-1,t,e,n,s,r,4),m("x","y","z",-1,-1,t,e,-n,s,r,5),this.setIndex(c),this.setAttribute("position",new ne(l,3)),this.setAttribute("normal",new ne(h,3)),this.setAttribute("uv",new ne(u,2));function m(_,g,p,y,A,w,E,T,v,M,D){let C=w/v,I=E/M,L=w/2,H=E/2,P=T/2,V=v+1,G=M+1,F=0,Y=0,z=new U;for(let Z=0;Z<G;Z++){let j=Z*I-H;for(let ut=0;ut<V;ut++){let Et=ut*C-L;z[_]=Et*y,z[g]=j*A,z[p]=P,l.push(z.x,z.y,z.z),z[_]=0,z[g]=0,z[p]=T>0?1:-1,h.push(z.x,z.y,z.z),u.push(ut/v),u.push(1-Z/M),F+=1}}for(let Z=0;Z<M;Z++)for(let j=0;j<v;j++){let ut=f+j+V*Z,Et=f+j+V*(Z+1),K=f+(j+1)+V*(Z+1),ot=f+(j+1)+V*Z;c.push(ut,Et,ot),c.push(Et,K,ot),Y+=6}o.addGroup(d,Y,D),d+=Y,f+=F}}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new i(t.width,t.height,t.depth,t.widthSegments,t.heightSegments,t.depthSegments)}};var Fe=class i extends xe{constructor(t=1,e=1,n=1,s=32,r=1,a=!1,o=0,c=Math.PI*2){super(),this.type="CylinderGeometry",this.parameters={radiusTop:t,radiusBottom:e,height:n,radialSegments:s,heightSegments:r,openEnded:a,thetaStart:o,thetaLength:c};let l=this;s=Math.floor(s),r=Math.floor(r);let h=[],u=[],f=[],d=[],m=0,_=[],g=n/2,p=0;y(),a===!1&&(t>0&&A(!0),e>0&&A(!1)),this.setIndex(h),this.setAttribute("position",new ne(u,3)),this.setAttribute("normal",new ne(f,3)),this.setAttribute("uv",new ne(d,2));function y(){let w=new U,E=new U,T=0,v=(e-t)/n;for(let M=0;M<=r;M++){let D=[],C=M/r,I=C*(e-t)+t;for(let L=0;L<=s;L++){let H=L/s,P=H*c+o,V=Math.sin(P),G=Math.cos(P);E.x=I*V,E.y=-C*n+g,E.z=I*G,u.push(E.x,E.y,E.z),w.set(V,v,G).normalize(),f.push(w.x,w.y,w.z),d.push(H,1-C),D.push(m++)}_.push(D)}for(let M=0;M<s;M++)for(let D=0;D<r;D++){let C=_[D][M],I=_[D+1][M],L=_[D+1][M+1],H=_[D][M+1];(t>0||D!==0)&&(h.push(C,I,H),T+=3),(e>0||D!==r-1)&&(h.push(I,L,H),T+=3)}l.addGroup(p,T,0),p+=T}function A(w){let E=m,T=new Ut,v=new U,M=0,D=w===!0?t:e,C=w===!0?1:-1;for(let L=1;L<=s;L++)u.push(0,g*C,0),f.push(0,C,0),d.push(.5,.5),m++;let I=m;for(let L=0;L<=s;L++){let P=L/s*c+o,V=Math.cos(P),G=Math.sin(P);v.x=D*G,v.y=g*C,v.z=D*V,u.push(v.x,v.y,v.z),f.push(0,C,0),T.x=V*.5+.5,T.y=G*.5*C+.5,d.push(T.x,T.y),m++}for(let L=0;L<s;L++){let H=E+L,P=I+L;w===!0?h.push(P,P+1,H):h.push(P+1,P,H),M+=3}l.addGroup(p,M,w===!0?1:2),p+=M}}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new i(t.radiusTop,t.radiusBottom,t.height,t.radialSegments,t.heightSegments,t.openEnded,t.thetaStart,t.thetaLength)}},cr=class i extends Fe{constructor(t=1,e=1,n=32,s=1,r=!1,a=0,o=Math.PI*2){super(0,t,e,n,s,r,a,o),this.type="ConeGeometry",this.parameters={radius:t,height:e,radialSegments:n,heightSegments:s,openEnded:r,thetaStart:a,thetaLength:o}}static fromJSON(t){return new i(t.radius,t.height,t.radialSegments,t.heightSegments,t.openEnded,t.thetaStart,t.thetaLength)}};var la=new U,ha=new U,kc=new U,ua=new ii,Gi=class extends xe{constructor(t=null,e=1){if(super(),this.type="EdgesGeometry",this.parameters={geometry:t,thresholdAngle:e},t!==null){let s=Math.pow(10,4),r=Math.cos(vs*e),a=t.getIndex(),o=t.getAttribute("position"),c=a?a.count:o.count,l=[0,0,0],h=["a","b","c"],u=new Array(3),f=new Map,d=[];for(let m=0;m<c;m+=3){a?(l[0]=a.getX(m),l[1]=a.getX(m+1),l[2]=a.getX(m+2)):(l[0]=m,l[1]=m+1,l[2]=m+2);let{a:_,b:g,c:p}=ua;if(_.fromBufferAttribute(o,l[0]),g.fromBufferAttribute(o,l[1]),p.fromBufferAttribute(o,l[2]),ua.getNormal(kc),u[0]=`${Math.round(_.x*s)},${Math.round(_.y*s)},${Math.round(_.z*s)}`,u[1]=`${Math.round(g.x*s)},${Math.round(g.y*s)},${Math.round(g.z*s)}`,u[2]=`${Math.round(p.x*s)},${Math.round(p.y*s)},${Math.round(p.z*s)}`,!(u[0]===u[1]||u[1]===u[2]||u[2]===u[0]))for(let y=0;y<3;y++){let A=(y+1)%3,w=u[y],E=u[A],T=ua[h[y]],v=ua[h[A]],M=`${w}_${E}`,D=`${E}_${w}`,C=f.get(D);C?(kc.dot(C.normal)<=r&&(d.push(T.x,T.y,T.z),d.push(v.x,v.y,v.z)),f.set(D,null)):f.has(M)||f.set(M,{index0:l[y],index1:l[A],normal:kc.clone()})}}for(let m of f.values())if(m){let{index0:_,index1:g}=m;la.fromBufferAttribute(o,_),ha.fromBufferAttribute(o,g),d.push(la.x,la.y,la.z),d.push(ha.x,ha.y,ha.z)}this.setAttribute("position",new ne(d,3))}}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}};var Un=class i extends xe{constructor(t=1,e=1,n=1,s=1){super(),this.type="PlaneGeometry",this.parameters={width:t,height:e,widthSegments:n,heightSegments:s};let r=t/2,a=e/2,o=Math.floor(n),c=Math.floor(s),l=o+1,h=c+1,u=t/o,f=e/c,d=[],m=[],_=[],g=[];for(let p=0;p<h;p++){let y=p*f-a;for(let A=0;A<l;A++){let w=A*u-r;m.push(w,-y,0),_.push(0,0,1),g.push(A/o),g.push(1-p/c)}}for(let p=0;p<c;p++)for(let y=0;y<o;y++){let A=y+l*p,w=y+l*(p+1),E=y+1+l*(p+1),T=y+1+l*p;d.push(A,w,T),d.push(w,E,T)}this.setIndex(d),this.setAttribute("position",new ne(m,3)),this.setAttribute("normal",new ne(_,3)),this.setAttribute("uv",new ne(g,2))}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new i(t.width,t.height,t.widthSegments,t.heightSegments)}};var Wi=class i extends xe{constructor(t=1,e=32,n=16,s=0,r=Math.PI*2,a=0,o=Math.PI){super(),this.type="SphereGeometry",this.parameters={radius:t,widthSegments:e,heightSegments:n,phiStart:s,phiLength:r,thetaStart:a,thetaLength:o},e=Math.max(3,Math.floor(e)),n=Math.max(2,Math.floor(n));let c=Math.min(a+o,Math.PI),l=0,h=[],u=new U,f=new U,d=[],m=[],_=[],g=[];for(let p=0;p<=n;p++){let y=[],A=p/n,w=a+A*o,E=t*Math.cos(w),T=Math.sqrt(t*t-E*E),v=0;p===0&&a===0?v=.5/e:p===n&&c===Math.PI&&(v=-.5/e);for(let M=0;M<=e;M++){let D=M/e,C=s+D*r;u.x=-T*Math.cos(C),u.y=E,u.z=T*Math.sin(C),m.push(u.x,u.y,u.z),f.copy(u).normalize(),_.push(f.x,f.y,f.z),g.push(D+v,1-A),y.push(l++)}h.push(y)}for(let p=0;p<n;p++)for(let y=0;y<e;y++){let A=h[p][y+1],w=h[p][y],E=h[p+1][y],T=h[p+1][y+1];(p!==0||a>0)&&d.push(A,w,T),(p!==n-1||c<Math.PI)&&d.push(w,E,T)}this.setIndex(d),this.setAttribute("position",new ne(m,3)),this.setAttribute("normal",new ne(_,3)),this.setAttribute("uv",new ne(g,2))}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new i(t.radius,t.widthSegments,t.heightSegments,t.phiStart,t.phiLength,t.thetaStart,t.thetaLength)}};var lr=class i extends xe{constructor(t=1,e=.4,n=12,s=48,r=Math.PI*2,a=0,o=Math.PI*2){super(),this.type="TorusGeometry",this.parameters={radius:t,tube:e,radialSegments:n,tubularSegments:s,arc:r,thetaStart:a,thetaLength:o},n=Math.floor(n),s=Math.floor(s);let c=[],l=[],h=[],u=[],f=new U,d=new U,m=new U;for(let _=0;_<=n;_++){let g=a+_/n*o;for(let p=0;p<=s;p++){let y=p/s*r;d.x=(t+e*Math.cos(g))*Math.cos(y),d.y=(t+e*Math.cos(g))*Math.sin(y),d.z=e*Math.sin(g),l.push(d.x,d.y,d.z),f.x=t*Math.cos(y),f.y=t*Math.sin(y),m.subVectors(d,f).normalize(),h.push(m.x,m.y,m.z),u.push(p/s),u.push(_/n)}}for(let _=1;_<=n;_++)for(let g=1;g<=s;g++){let p=(s+1)*_+g-1,y=(s+1)*(_-1)+g-1,A=(s+1)*(_-1)+g,w=(s+1)*_+g;c.push(p,y,w),c.push(y,A,w)}this.setIndex(c),this.setAttribute("position",new ne(l,3)),this.setAttribute("normal",new ne(h,3)),this.setAttribute("uv",new ne(u,2))}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new i(t.radius,t.tube,t.radialSegments,t.tubularSegments,t.arc,t.thetaStart,t.thetaLength)}};var hr=class extends xe{constructor(t=null){if(super(),this.type="WireframeGeometry",this.parameters={geometry:t},t!==null){let e=[],n=new Set,s=new U,r=new U;if(t.index!==null){let a=t.attributes.position,o=t.index,c=t.groups;c.length===0&&(c=[{start:0,count:o.count,materialIndex:0}]);for(let l=0,h=c.length;l<h;++l){let u=c[l],f=u.start,d=u.count;for(let m=f,_=f+d;m<_;m+=3)for(let g=0;g<3;g++){let p=o.getX(m+g),y=o.getX(m+(g+1)%3);s.fromBufferAttribute(a,p),r.fromBufferAttribute(a,y),jh(s,r,n)===!0&&(e.push(s.x,s.y,s.z),e.push(r.x,r.y,r.z))}}}else{let a=t.attributes.position;for(let o=0,c=a.count/3;o<c;o++)for(let l=0;l<3;l++){let h=3*o+l,u=3*o+(l+1)%3;s.fromBufferAttribute(a,h),r.fromBufferAttribute(a,u),jh(s,r,n)===!0&&(e.push(s.x,s.y,s.z),e.push(r.x,r.y,r.z))}}this.setAttribute("position",new ne(e,3))}}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}};function jh(i,t,e){let n=`${i.x},${i.y},${i.z}-${t.x},${t.y},${t.z}`,s=`${t.x},${t.y},${t.z}-${i.x},${i.y},${i.z}`;return e.has(n)===!0||e.has(s)===!0?!1:(e.add(n),e.add(s),!0)}var ur=class extends Dn{constructor(t){super(),this.isShadowMaterial=!0,this.type="ShadowMaterial",this.color=new Lt(0),this.transparent=!0,this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.color.copy(t.color),this.fog=t.fog,this}};function Qi(i){let t={};for(let e in i){t[e]={};for(let n in i[e]){let s=i[e][n];if(Qh(s))s.isRenderTargetTexture?(Ft("UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms()."),t[e][n]=null):t[e][n]=s.clone();else if(Array.isArray(s))if(Qh(s[0])){let r=[];for(let a=0,o=s.length;a<o;a++)r[a]=s[a].clone();t[e][n]=r}else t[e][n]=s.slice();else t[e][n]=s}}return t}function rn(i){let t={};for(let e=0;e<i.length;e++){let n=Qi(i[e]);for(let s in n)t[s]=n[s]}return t}function Qh(i){return i&&(i.isColor||i.isMatrix3||i.isMatrix4||i.isVector2||i.isVector3||i.isVector4||i.isTexture||i.isQuaternion)}function sp(i){let t=[];for(let e=0;e<i.length;e++)t.push(i[e].clone());return t}function Rl(i){let t=i.getRenderTarget();return t===null?i.outputColorSpace:t.isXRRenderTarget===!0?t.texture.colorSpace:Qt.workingColorSpace}var Dr={clone:Qi,merge:rn},rp=`void main() {
	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}`,ap=`void main() {
	gl_FragColor = vec4( 1.0, 0.0, 0.0, 1.0 );
}`,Tn=class extends Dn{constructor(t){super(),this.isShaderMaterial=!0,this.type="ShaderMaterial",this.defines={},this.uniforms={},this.uniformsGroups=[],this.vertexShader=rp,this.fragmentShader=ap,this.linewidth=1,this.wireframe=!1,this.wireframeLinewidth=1,this.fog=!1,this.lights=!1,this.clipping=!1,this.forceSinglePass=!0,this.extensions={clipCullDistance:!1,multiDraw:!1},this.defaultAttributeValues={color:[1,1,1],uv:[0,0],uv1:[0,0]},this.index0AttributeName=void 0,this.uniformsNeedUpdate=!1,this.glslVersion=null,t!==void 0&&this.setValues(t)}copy(t){return super.copy(t),this.fragmentShader=t.fragmentShader,this.vertexShader=t.vertexShader,this.uniforms=Qi(t.uniforms),this.uniformsGroups=sp(t.uniformsGroups),this.defines=Object.assign({},t.defines),this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this.fog=t.fog,this.lights=t.lights,this.clipping=t.clipping,this.extensions=Object.assign({},t.extensions),this.glslVersion=t.glslVersion,this.defaultAttributeValues=Object.assign({},t.defaultAttributeValues),this.index0AttributeName=t.index0AttributeName,this.uniformsNeedUpdate=t.uniformsNeedUpdate,this}toJSON(t){let e=super.toJSON(t);e.glslVersion=this.glslVersion,e.uniforms={};for(let s in this.uniforms){let a=this.uniforms[s].value;a&&a.isTexture?e.uniforms[s]={type:"t",value:a.toJSON(t).uuid}:a&&a.isColor?e.uniforms[s]={type:"c",value:a.getHex()}:a&&a.isVector2?e.uniforms[s]={type:"v2",value:a.toArray()}:a&&a.isVector3?e.uniforms[s]={type:"v3",value:a.toArray()}:a&&a.isVector4?e.uniforms[s]={type:"v4",value:a.toArray()}:a&&a.isMatrix3?e.uniforms[s]={type:"m3",value:a.toArray()}:a&&a.isMatrix4?e.uniforms[s]={type:"m4",value:a.toArray()}:e.uniforms[s]={value:a}}Object.keys(this.defines).length>0&&(e.defines=this.defines),e.vertexShader=this.vertexShader,e.fragmentShader=this.fragmentShader,e.lights=this.lights,e.clipping=this.clipping;let n={};for(let s in this.extensions)this.extensions[s]===!0&&(n[s]=!0);return Object.keys(n).length>0&&(e.extensions=n),e}fromJSON(t,e){if(super.fromJSON(t,e),t.uniforms!==void 0)for(let n in t.uniforms){let s=t.uniforms[n];switch(this.uniforms[n]={},s.type){case"t":this.uniforms[n].value=e[s.value]||null;break;case"c":this.uniforms[n].value=new Lt().setHex(s.value);break;case"v2":this.uniforms[n].value=new Ut().fromArray(s.value);break;case"v3":this.uniforms[n].value=new U().fromArray(s.value);break;case"v4":this.uniforms[n].value=new re().fromArray(s.value);break;case"m3":this.uniforms[n].value=new Vt().fromArray(s.value);break;case"m4":this.uniforms[n].value=new ce().fromArray(s.value);break;default:this.uniforms[n].value=s.value}}if(t.defines!==void 0&&(this.defines=t.defines),t.vertexShader!==void 0&&(this.vertexShader=t.vertexShader),t.fragmentShader!==void 0&&(this.fragmentShader=t.fragmentShader),t.glslVersion!==void 0&&(this.glslVersion=t.glslVersion),t.extensions!==void 0)for(let n in t.extensions)this.extensions[n]=t.extensions[n];return t.lights!==void 0&&(this.lights=t.lights),t.clipping!==void 0&&(this.clipping=t.clipping),this}},Fa=class extends Tn{constructor(t){super(t),this.isRawShaderMaterial=!0,this.type="RawShaderMaterial"}},le=class extends Dn{constructor(t){super(),this.isMeshStandardMaterial=!0,this.type="MeshStandardMaterial",this.defines={STANDARD:""},this.color=new Lt(16777215),this.roughness=1,this.metalness=0,this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.emissive=new Lt(0),this.emissiveIntensity=1,this.emissiveMap=null,this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=Nr,this.normalScale=new Ut(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.roughnessMap=null,this.metalnessMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new Gn,this.envMapIntensity=1,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.flatShading=!1,this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.defines={STANDARD:""},this.color.copy(t.color),this.roughness=t.roughness,this.metalness=t.metalness,this.map=t.map,this.lightMap=t.lightMap,this.lightMapIntensity=t.lightMapIntensity,this.aoMap=t.aoMap,this.aoMapIntensity=t.aoMapIntensity,this.emissive.copy(t.emissive),this.emissiveMap=t.emissiveMap,this.emissiveIntensity=t.emissiveIntensity,this.bumpMap=t.bumpMap,this.bumpScale=t.bumpScale,this.normalMap=t.normalMap,this.normalMapType=t.normalMapType,this.normalScale.copy(t.normalScale),this.displacementMap=t.displacementMap,this.displacementScale=t.displacementScale,this.displacementBias=t.displacementBias,this.roughnessMap=t.roughnessMap,this.metalnessMap=t.metalnessMap,this.alphaMap=t.alphaMap,this.envMap=t.envMap,this.envMapRotation.copy(t.envMapRotation),this.envMapIntensity=t.envMapIntensity,this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this.wireframeLinecap=t.wireframeLinecap,this.wireframeLinejoin=t.wireframeLinejoin,this.flatShading=t.flatShading,this.fog=t.fog,this}};var Xi=class extends Dn{constructor(t){super(),this.isMeshLambertMaterial=!0,this.type="MeshLambertMaterial",this.color=new Lt(16777215),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.emissive=new Lt(0),this.emissiveIntensity=1,this.emissiveMap=null,this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=Nr,this.normalScale=new Ut(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new Gn,this.combine=Ka,this.reflectivity=1,this.envMapIntensity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.flatShading=!1,this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.color.copy(t.color),this.map=t.map,this.lightMap=t.lightMap,this.lightMapIntensity=t.lightMapIntensity,this.aoMap=t.aoMap,this.aoMapIntensity=t.aoMapIntensity,this.emissive.copy(t.emissive),this.emissiveMap=t.emissiveMap,this.emissiveIntensity=t.emissiveIntensity,this.bumpMap=t.bumpMap,this.bumpScale=t.bumpScale,this.normalMap=t.normalMap,this.normalMapType=t.normalMapType,this.normalScale.copy(t.normalScale),this.displacementMap=t.displacementMap,this.displacementScale=t.displacementScale,this.displacementBias=t.displacementBias,this.specularMap=t.specularMap,this.alphaMap=t.alphaMap,this.envMap=t.envMap,this.envMapRotation.copy(t.envMapRotation),this.combine=t.combine,this.reflectivity=t.reflectivity,this.envMapIntensity=t.envMapIntensity,this.refractionRatio=t.refractionRatio,this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this.wireframeLinecap=t.wireframeLinecap,this.wireframeLinejoin=t.wireframeLinejoin,this.flatShading=t.flatShading,this.fog=t.fog,this}},Oa=class extends Dn{constructor(t){super(),this.isMeshDepthMaterial=!0,this.type="MeshDepthMaterial",this.depthPacking=Lu,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.wireframe=!1,this.wireframeLinewidth=1,this.setValues(t)}copy(t){return super.copy(t),this.depthPacking=t.depthPacking,this.map=t.map,this.alphaMap=t.alphaMap,this.displacementMap=t.displacementMap,this.displacementScale=t.displacementScale,this.displacementBias=t.displacementBias,this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this}},Ba=class extends Dn{constructor(t){super(),this.isMeshDistanceMaterial=!0,this.type="MeshDistanceMaterial",this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.setValues(t)}copy(t){return super.copy(t),this.map=t.map,this.alphaMap=t.alphaMap,this.displacementMap=t.displacementMap,this.displacementScale=t.displacementScale,this.displacementBias=t.displacementBias,this}};function fs(i,t){return!i||i.constructor===t?i:typeof t.BYTES_PER_ELEMENT=="number"?new t(i):Array.prototype.slice.call(i)}function da(i){return i!==void 0&&i.inTangents!==void 0&&i.outTangents!==void 0}var Ei=class{constructor(t,e,n,s){this.parameterPositions=t,this._cachedIndex=0,this.resultBuffer=s!==void 0?s:new e.constructor(n),this.sampleValues=e,this.valueSize=n,this.settings=null,this.DefaultSettings_={}}evaluate(t){let e=this.parameterPositions,n=this._cachedIndex,s=e[n],r=e[n-1];n:{t:{let a;e:{i:if(!(t<s)){for(let o=n+2;;){if(s===void 0){if(t<r)break i;return n=e.length,this._cachedIndex=n,this.copySampleValue_(n-1)}if(n===o)break;if(r=s,s=e[++n],t<s)break t}a=e.length;break e}if(!(t>=r)){let o=e[1];t<o&&(n=2,r=o);for(let c=n-2;;){if(r===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(n===c)break;if(s=r,r=e[--n-1],t>=r)break t}a=n,n=0;break e}break n}for(;n<a;){let o=n+a>>>1;t<e[o]?a=o:n=o+1}if(s=e[n],r=e[n-1],r===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(s===void 0)return n=e.length,this._cachedIndex=n,this.copySampleValue_(n-1)}this._cachedIndex=n,this.intervalChanged_(n,r,s)}return this.interpolate_(n,r,t,s)}getSettings_(){return this.settings||this.DefaultSettings_}copySampleValue_(t){let e=this.resultBuffer,n=this.sampleValues,s=this.valueSize,r=t*s;for(let a=0;a!==s;++a)e[a]=n[r+a];return e}interpolate_(){throw new Error("THREE.Interpolant: Call to abstract method.")}intervalChanged_(){}},ka=class extends Ei{constructor(t,e,n,s){super(t,e,n,s),this._weightPrev=-0,this._offsetPrev=-0,this._weightNext=-0,this._offsetNext=-0,this.DefaultSettings_={endingStart:Gc,endingEnd:Gc}}intervalChanged_(t,e,n){let s=this.parameterPositions,r=t-2,a=t+1,o=s[r],c=s[a];if(o===void 0)switch(this.getSettings_().endingStart){case Wc:r=t,o=2*e-n;break;case Xc:r=s.length-2,o=e+s[r]-s[r+1];break;default:r=t,o=n}if(c===void 0)switch(this.getSettings_().endingEnd){case Wc:a=t,c=2*n-e;break;case Xc:a=1,c=n+s[1]-s[0];break;default:a=t-1,c=e}let l=(n-e)*.5,h=this.valueSize;this._weightPrev=l/(e-o),this._weightNext=l/(c-n),this._offsetPrev=r*h,this._offsetNext=a*h}interpolate_(t,e,n,s){let r=this.resultBuffer,a=this.sampleValues,o=this.valueSize,c=t*o,l=c-o,h=this._offsetPrev,u=this._offsetNext,f=this._weightPrev,d=this._weightNext,m=(n-e)/(s-e),_=m*m,g=_*m,p=-f*g+2*f*_-f*m,y=(1+f)*g+(-1.5-2*f)*_+(-.5+f)*m+1,A=(-1-d)*g+(1.5+d)*_+.5*m,w=d*g-d*_;for(let E=0;E!==o;++E)r[E]=p*a[h+E]+y*a[l+E]+A*a[c+E]+w*a[u+E];return r}},za=class extends Ei{constructor(t,e,n,s){super(t,e,n,s)}interpolate_(t,e,n,s){let r=this.resultBuffer,a=this.sampleValues,o=this.valueSize,c=t*o,l=c-o,h=(n-e)/(s-e),u=1-h;for(let f=0;f!==o;++f)r[f]=a[l+f]*u+a[c+f]*h;return r}},Ha=class extends Ei{constructor(t,e,n,s){super(t,e,n,s)}interpolate_(t){return this.copySampleValue_(t-1)}},Va=class extends Ei{interpolate_(t,e,n,s){let r=this.resultBuffer,a=this.sampleValues,o=this.valueSize,c=t*o,l=c-o,h=this.inTangents,u=this.outTangents;if(!h||!u){let m=(n-e)/(s-e),_=1-m;for(let g=0;g!==o;++g)r[g]=a[l+g]*_+a[c+g]*m;return r}let f=o*2,d=t-1;for(let m=0;m!==o;++m){let _=a[l+m],g=a[c+m],p=d*f+m*2,y=u[p],A=u[p+1],w=t*f+m*2,E=h[w],T=h[w+1],v=cp(n,e,y,E,s);r[m]=Xu(v,_,A,T,g)}return r}};function Xu(i,t,e,n,s){let r=1-i;return r*r*r*t+3*r*r*i*e+3*r*i*i*n+i*i*i*s}function op(i,t,e,n,s){let r=1-i;return 3*r*r*(e-t)+6*r*i*(n-e)+3*i*i*(s-n)}function cp(i,t,e,n,s){let r=(i-t)/(s-t);for(let a=0;a<8;a++){let o=Xu(r,t,e,n,s)-i;if(Math.abs(o)<1e-10)break;let c=op(r,t,e,n,s);if(Math.abs(c)<1e-10)break;r=Math.max(0,Math.min(1,r-o/c))}return r}var yn=class{constructor(t,e,n,s){if(t===void 0)throw new Error("THREE.KeyframeTrack: track name is undefined");if(e===void 0||e.length===0)throw new Error("THREE.KeyframeTrack: no keyframes in track named "+t);this.name=t,this.times=fs(e,this.TimeBufferType),this.values=fs(n,this.ValueBufferType),this.setInterpolation(s||this.DefaultInterpolation)}static toJSON(t){let e=t.constructor,n;if(e.toJSON!==this.toJSON)n=e.toJSON(t);else{n={name:t.name,times:fs(t.times,Array),values:fs(t.values,Array)};let s=t.getInterpolation();s!==t.DefaultInterpolation&&(n.interpolation=s),da(t.settings)&&(n.settings={inTangents:fs(t.settings.inTangents,Array),outTangents:fs(t.settings.outTangents,Array)})}return n.type=t.ValueTypeName,n}InterpolantFactoryMethodDiscrete(t){return new Ha(this.times,this.values,this.getValueSize(),t)}InterpolantFactoryMethodLinear(t){return new za(this.times,this.values,this.getValueSize(),t)}InterpolantFactoryMethodSmooth(t){return new ka(this.times,this.values,this.getValueSize(),t)}InterpolantFactoryMethodBezier(t){let e=new Va(this.times,this.values,this.getValueSize(),t);return this.settings&&(e.inTangents=this.settings.inTangents,e.outTangents=this.settings.outTangents),e}setInterpolation(t){let e;switch(t){case Js:e=this.InterpolantFactoryMethodDiscrete;break;case Aa:e=this.InterpolantFactoryMethodLinear;break;case ga:e=this.InterpolantFactoryMethodSmooth;break;case Vc:e=this.InterpolantFactoryMethodBezier;break}if(e===void 0){let n="unsupported interpolation for "+this.ValueTypeName+" keyframe track named "+this.name;if(this.createInterpolant===void 0)if(t!==this.DefaultInterpolation)this.setInterpolation(this.DefaultInterpolation);else throw new Error(n);return Ft("KeyframeTrack:",n),this}return this.createInterpolant=e,this}getInterpolation(){switch(this.createInterpolant){case this.InterpolantFactoryMethodDiscrete:return Js;case this.InterpolantFactoryMethodLinear:return Aa;case this.InterpolantFactoryMethodSmooth:return ga;case this.InterpolantFactoryMethodBezier:return Vc}}getValueSize(){return this.values.length/this.times.length}shift(t){if(t!==0){let e=this.times;for(let n=0,s=e.length;n!==s;++n)e[n]+=t;da(this.settings)&&(tu(this.settings.inTangents,t),tu(this.settings.outTangents,t))}return this}scale(t){if(t!==1){let e=this.times;for(let n=0,s=e.length;n!==s;++n)e[n]*=t;da(this.settings)&&(eu(this.settings.inTangents,t),eu(this.settings.outTangents,t))}return this}trim(t,e){let n=this.times,s=n.length,r=0,a=s-1;for(;r!==s&&n[r]<t;)++r;for(;a!==-1&&n[a]>e;)--a;if(++a,r!==0||a!==s){r>=a&&(a=Math.max(a,1),r=a-1);let o=this.getValueSize();this.times=n.slice(r,a),this.values=this.values.slice(r*o,a*o)}return this}validate(){let t=!0,e=this.getValueSize();e-Math.floor(e)!==0&&(Ht("KeyframeTrack: Invalid value size in track.",this),t=!1);let n=this.times,s=this.values,r=n.length;r===0&&(Ht("KeyframeTrack: Track is empty.",this),t=!1);let a=null;for(let o=0;o!==r;o++){let c=n[o];if(typeof c=="number"&&isNaN(c)){Ht("KeyframeTrack: Time is not a valid number.",this,o,c),t=!1;break}if(a!==null&&a>c){Ht("KeyframeTrack: Out of order keys.",this,o,c,a),t=!1;break}a=c}if(s!==void 0&&Sf(s))for(let o=0,c=s.length;o!==c;++o){let l=s[o];if(isNaN(l)){Ht("KeyframeTrack: Value is not a valid number.",this,o,l),t=!1;break}}return t}optimize(){let t=this.times.slice(),e=this.values.slice(),n=this.getValueSize(),s=this.getInterpolation()===ga,r=t.length-1,a=1;for(let o=1;o<r;++o){let c=!1,l=t[o],h=t[o+1];if(l!==h&&(o!==1||l!==t[0]))if(s)c=!0;else{let u=o*n,f=u-n,d=u+n;for(let m=0;m!==n;++m){let _=e[u+m];if(_!==e[f+m]||_!==e[d+m]){c=!0;break}}}if(c){if(o!==a){t[a]=t[o];let u=o*n,f=a*n;for(let d=0;d!==n;++d)e[f+d]=e[u+d]}++a}}if(r>0){t[a]=t[r];for(let o=r*n,c=a*n,l=0;l!==n;++l)e[c+l]=e[o+l];++a}return a!==t.length?(this.times=t.slice(0,a),this.values=e.slice(0,a*n)):(this.times=t,this.values=e),this}clone(){let t=this.times.slice(),e=this.values.slice(),n=this.constructor,s=new n(this.name,t,e);return s.createInterpolant=this.createInterpolant,da(this.settings)&&(s.settings={inTangents:this.settings.inTangents.slice(),outTangents:this.settings.outTangents.slice()}),s}};function tu(i,t){for(let e=0,n=i.length;e!==n;e+=2)i[e]+=t}function eu(i,t){for(let e=0,n=i.length;e!==n;e+=2)i[e]*=t}yn.prototype.ValueTypeName="";yn.prototype.TimeBufferType=Float32Array;yn.prototype.ValueBufferType=Float32Array;yn.prototype.DefaultInterpolation=Aa;var Ti=class extends yn{constructor(t,e,n){super(t,e,n)}};Ti.prototype.ValueTypeName="bool";Ti.prototype.ValueBufferType=Array;Ti.prototype.DefaultInterpolation=Js;Ti.prototype.InterpolantFactoryMethodLinear=void 0;Ti.prototype.InterpolantFactoryMethodSmooth=void 0;var Ga=class extends yn{constructor(t,e,n,s){super(t,e,n,s)}};Ga.prototype.ValueTypeName="color";var Wa=class extends yn{constructor(t,e,n,s){super(t,e,n,s)}};Wa.prototype.ValueTypeName="number";var Xa=class extends Ei{constructor(t,e,n,s){super(t,e,n,s)}interpolate_(t,e,n,s){let r=this.resultBuffer,a=this.sampleValues,o=this.valueSize,c=(n-e)/(s-e),l=t*o;for(let h=l+o;l!==h;l+=4)xn.slerpFlat(r,0,a,l-o,a,l,c);return r}},dr=class extends yn{constructor(t,e,n,s){super(t,e,n,s)}InterpolantFactoryMethodLinear(t){return new Xa(this.times,this.values,this.getValueSize(),t)}};dr.prototype.ValueTypeName="quaternion";dr.prototype.InterpolantFactoryMethodSmooth=void 0;var Ai=class extends yn{constructor(t,e,n){super(t,e,n)}};Ai.prototype.ValueTypeName="string";Ai.prototype.ValueBufferType=Array;Ai.prototype.DefaultInterpolation=Js;Ai.prototype.InterpolantFactoryMethodLinear=void 0;Ai.prototype.InterpolantFactoryMethodSmooth=void 0;var Ya=class extends yn{constructor(t,e,n,s){super(t,e,n,s)}};Ya.prototype.ValueTypeName="vector";var qa=class{constructor(t,e,n){let s=this,r=!1,a=0,o=0,c,l=[];this.onStart=void 0,this.onLoad=t,this.onProgress=e,this.onError=n,this._abortController=null,this.itemStart=function(h){o++,r===!1&&s.onStart!==void 0&&s.onStart(h,a,o),r=!0},this.itemEnd=function(h){a++,s.onProgress!==void 0&&s.onProgress(h,a,o),a===o&&(r=!1,s.onLoad!==void 0&&s.onLoad())},this.itemError=function(h){s.onError!==void 0&&s.onError(h)},this.resolveURL=function(h){return h=h.normalize("NFC"),c?c(h):h},this.setURLModifier=function(h){return c=h,this},this.addHandler=function(h,u){return l.push(h,u),this},this.removeHandler=function(h){let u=l.indexOf(h);return u!==-1&&l.splice(u,2),this},this.getHandler=function(h){for(let u=0,f=l.length;u<f;u+=2){let d=l[u],m=l[u+1];if(d.global&&(d.lastIndex=0),d.test(h))return m}return null},this.abort=function(){return this.abortController.abort(),this._abortController=null,this}}get abortController(){return this._abortController||(this._abortController=new AbortController),this._abortController}},Yu=new qa,Za=class{constructor(t){this.manager=t!==void 0?t:Yu,this.crossOrigin="anonymous",this.withCredentials=!1,this.path="",this.resourcePath="",this.requestHeader={},this.priority="auto",this.cache="default",typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}load(){}loadAsync(t,e){let n=this;return new Promise(function(s,r){n.load(t,s,e,r)})}parse(){}setCrossOrigin(t){return this.crossOrigin=t,this}setWithCredentials(t){return this.withCredentials=t,this}setPath(t){return this.path=t,this}setResourcePath(t){return this.resourcePath=t,this}setRequestHeader(t){return this.requestHeader=t,this}setPriority(t){return this.priority=t,this}setCache(t){return this.cache=t,this}abort(){return this}};Za.DEFAULT_MATERIAL_NAME="__DEFAULT";var As=class extends De{static registerNode(t){this.prototype._lightNode=t}constructor(t,e=1){super(),this.isLight=!0,this.type="Light",this.color=new Lt(t),this.intensity=e}copy(t,e){return super.copy(t,e),this.color.copy(t.color),this.intensity=t.intensity,this}toJSON(t){let e=super.toJSON(t);return e.object.color=this.color.getHex(),e.object.intensity=this.intensity,e}},fr=class extends As{constructor(t,e,n){super(t,n),this.isHemisphereLight=!0,this.type="HemisphereLight",this.position.copy(De.DEFAULT_UP),this.updateMatrix(),this.groundColor=new Lt(e)}copy(t,e){return super.copy(t,e),this.groundColor.copy(t.groundColor),this}toJSON(t){let e=super.toJSON(t);return e.object.groundColor=this.groundColor.getHex(),e}},zc=new ce,nu=new U,iu=new U,pr=class{constructor(t){this.camera=t,this.intensity=1,this.bias=0,this.biasNode=null,this.normalBias=0,this.radius=1,this.blurSamples=8,this.mapSize=new Ut(512,512),this.mapType=sn,this.map=null,this.mapPass=null,this.matrix=new ce,this.autoUpdate=!0,this.needsUpdate=!1,this._frustum=new wi,this._frameExtents=new Ut(1,1),this._viewportCount=1,this._viewports=[new re(0,0,1,1)]}getViewportCount(){return this._viewportCount}getCamera(){return this.camera}getFrustum(){return this._frustum}updateMatrices(t){let e=this.camera;nu.setFromMatrixPosition(t.matrixWorld),e.position.copy(nu),iu.setFromMatrixPosition(t.target.matrixWorld),e.lookAt(iu),e.updateMatrixWorld(),this._updateMatrix(e,this.matrix,this._frustum)}_updateMatrix(t,e,n,s){zc.multiplyMatrices(t.projectionMatrix,t.matrixWorldInverse),n.setFromProjectionMatrix(zc,t.coordinateSystem,t.reversedDepth);let r=this._frameExtents,a=s?s.z/r.x:1,o=s?s.w/r.y:1,c=s?s.x/r.x:0,l=s?s.y/r.y:0;t.coordinateSystem===bs||t.reversedDepth?e.set(.5*a,0,0,.5*a+c,0,.5*o,0,.5*o+l,0,0,1,0,0,0,0,1):e.set(.5*a,0,0,.5*a+c,0,.5*o,0,.5*o+l,0,0,.5,.5,0,0,0,1),e.multiply(zc)}getViewport(t){return this._viewports[t]}getFrameExtents(){return this._frameExtents}dispose(){this.map&&this.map.dispose(),this.mapPass&&this.mapPass.dispose()}copy(t){return this.camera=t.camera.clone(),this.intensity=t.intensity,this.bias=t.bias,this.radius=t.radius,this.autoUpdate=t.autoUpdate,this.needsUpdate=t.needsUpdate,this.normalBias=t.normalBias,this.blurSamples=t.blurSamples,this.mapSize.copy(t.mapSize),this.mapType=t.mapType,this.biasNode=t.biasNode,this}clone(){return new this.constructor().copy(this)}toJSON(){let t={};return t.intensity=this.intensity,t.bias=this.bias,t.normalBias=this.normalBias,t.radius=this.radius,t.blurSamples=this.blurSamples,t.mapSize=this.mapSize.toArray(),t.mapType=this.mapType,t.camera=this.camera.toJSON(!1).object,delete t.camera.matrix,t}},fa=new U,pa=new xn,Vn=new U,mr=class extends De{constructor(){super(),this.isCamera=!0,this.type="Camera",this.matrixWorldInverse=new ce,this.projectionMatrix=new ce,this.projectionMatrixInverse=new ce,this.coordinateSystem=En,this._reversedDepth=!1}get reversedDepth(){return this._reversedDepth}copy(t,e){return super.copy(t,e),this.matrixWorldInverse.copy(t.matrixWorldInverse),this.projectionMatrix.copy(t.projectionMatrix),this.projectionMatrixInverse.copy(t.projectionMatrixInverse),this.coordinateSystem=t.coordinateSystem,this}getWorldDirection(t){return super.getWorldDirection(t).negate()}updateMatrixWorld(t){super.updateMatrixWorld(t),this.matrixWorld.decompose(fa,pa,Vn),Vn.x===1&&Vn.y===1&&Vn.z===1?this.matrixWorldInverse.copy(this.matrixWorld).invert():this.matrixWorldInverse.compose(fa,pa,Vn.set(1,1,1)).invert()}updateWorldMatrix(t,e,n=!1){super.updateWorldMatrix(t,e,n),this.matrixWorld.decompose(fa,pa,Vn),Vn.x===1&&Vn.y===1&&Vn.z===1?this.matrixWorldInverse.copy(this.matrixWorld).invert():this.matrixWorldInverse.compose(fa,pa,Vn.set(1,1,1)).invert()}clone(){return new this.constructor().copy(this)}},Mi=new U,su=new Ut,ru=new Ut,en=class extends mr{constructor(t=50,e=1,n=.1,s=2e3){super(),this.isPerspectiveCamera=!0,this.type="PerspectiveCamera",this.fov=t,this.zoom=1,this.near=n,this.far=s,this.focus=10,this.aspect=e,this.view=null,this.filmGauge=35,this.filmOffset=0,this.updateProjectionMatrix()}copy(t,e){return super.copy(t,e),this.fov=t.fov,this.zoom=t.zoom,this.near=t.near,this.far=t.far,this.focus=t.focus,this.aspect=t.aspect,this.view=t.view===null?null:Object.assign({},t.view),this.filmGauge=t.filmGauge,this.filmOffset=t.filmOffset,this}setFocalLength(t){let e=.5*this.getFilmHeight()/t;this.fov=Ss*2*Math.atan(e),this.updateProjectionMatrix()}getFocalLength(){let t=Math.tan(vs*.5*this.fov);return .5*this.getFilmHeight()/t}getEffectiveFOV(){return Ss*2*Math.atan(Math.tan(vs*.5*this.fov)/this.zoom)}getFilmWidth(){return this.filmGauge*Math.min(this.aspect,1)}getFilmHeight(){return this.filmGauge/Math.max(this.aspect,1)}getViewBounds(t,e,n){Mi.set(-1,-1,.5).applyMatrix4(this.projectionMatrixInverse),e.set(Mi.x,Mi.y).multiplyScalar(-t/Mi.z),Mi.set(1,1,.5).applyMatrix4(this.projectionMatrixInverse),n.set(Mi.x,Mi.y).multiplyScalar(-t/Mi.z)}getViewSize(t,e){return this.getViewBounds(t,su,ru),e.subVectors(ru,su)}setViewOffset(t,e,n,s,r,a){this.aspect=t/e,this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=t,this.view.fullHeight=e,this.view.offsetX=n,this.view.offsetY=s,this.view.width=r,this.view.height=a,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let t=this.near,e=t*Math.tan(vs*.5*this.fov)/this.zoom,n=2*e,s=this.aspect*n,r=-.5*s,a=this.view;if(this.view!==null&&this.view.enabled){let c=a.fullWidth,l=a.fullHeight;r+=a.offsetX*s/c,e-=a.offsetY*n/l,s*=a.width/c,n*=a.height/l}let o=this.filmOffset;o!==0&&(r+=t*o/this.getFilmWidth()),this.projectionMatrix.makePerspective(r,r+s,e,e-n,t,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(t){let e=super.toJSON(t);return e.object.fov=this.fov,e.object.zoom=this.zoom,e.object.near=this.near,e.object.far=this.far,e.object.focus=this.focus,e.object.aspect=this.aspect,this.view!==null&&(e.object.view=Object.assign({},this.view)),e.object.filmGauge=this.filmGauge,e.object.filmOffset=this.filmOffset,e}};var Yc=class extends pr{constructor(){super(new en(90,1,.5,500)),this.isPointLightShadow=!0}},gr=class extends As{constructor(t,e,n=0,s=2){super(t,e),this.isPointLight=!0,this.type="PointLight",this.distance=n,this.decay=s,this.shadow=new Yc}get power(){return this.intensity*4*Math.PI}set power(t){this.intensity=t/(4*Math.PI)}dispose(){super.dispose(),this.shadow.dispose()}copy(t,e){return super.copy(t,e),this.distance=t.distance,this.decay=t.decay,this.shadow=t.shadow.clone(),this}toJSON(t){let e=super.toJSON(t);return e.object.distance=this.distance,e.object.decay=this.decay,e.object.shadow=this.shadow.toJSON(),e}},xr=class extends mr{constructor(t=-1,e=1,n=1,s=-1,r=.1,a=2e3){super(),this.isOrthographicCamera=!0,this.type="OrthographicCamera",this.zoom=1,this.view=null,this.left=t,this.right=e,this.top=n,this.bottom=s,this.near=r,this.far=a,this.updateProjectionMatrix()}copy(t,e){return super.copy(t,e),this.left=t.left,this.right=t.right,this.top=t.top,this.bottom=t.bottom,this.near=t.near,this.far=t.far,this.zoom=t.zoom,this.view=t.view===null?null:Object.assign({},t.view),this}setViewOffset(t,e,n,s,r,a){this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=t,this.view.fullHeight=e,this.view.offsetX=n,this.view.offsetY=s,this.view.width=r,this.view.height=a,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let t=(this.right-this.left)/(2*this.zoom),e=(this.top-this.bottom)/(2*this.zoom),n=(this.right+this.left)/2,s=(this.top+this.bottom)/2,r=n-t,a=n+t,o=s+e,c=s-e;if(this.view!==null&&this.view.enabled){let l=(this.right-this.left)/this.view.fullWidth/this.zoom,h=(this.top-this.bottom)/this.view.fullHeight/this.zoom;r+=l*this.view.offsetX,a=r+l*this.view.width,o-=h*this.view.offsetY,c=o-h*this.view.height}this.projectionMatrix.makeOrthographic(r,a,o,c,this.near,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(t){let e=super.toJSON(t);return e.object.zoom=this.zoom,e.object.left=this.left,e.object.right=this.right,e.object.top=this.top,e.object.bottom=this.bottom,e.object.near=this.near,e.object.far=this.far,this.view!==null&&(e.object.view=Object.assign({},this.view)),e}},qc=class extends pr{constructor(){super(new xr(-5,5,5,-5,.5,500)),this.isDirectionalLightShadow=!0}},Yi=class extends As{constructor(t,e){super(t,e),this.isDirectionalLight=!0,this.type="DirectionalLight",this.position.copy(De.DEFAULT_UP),this.updateMatrix(),this.target=new De,this.shadow=new qc}dispose(){super.dispose(),this.shadow.dispose()}copy(t){return super.copy(t),this.target=t.target.clone(),this.shadow=t.shadow.clone(),this}toJSON(t){let e=super.toJSON(t);return e.object.shadow=this.shadow.toJSON(),e.object.target=this.target.uuid,e}};var vr=class extends xe{constructor(){super(),this.isInstancedBufferGeometry=!0,this.type="InstancedBufferGeometry",this.instanceCount=1/0}copy(t){return super.copy(t),this.instanceCount=t.instanceCount,this}toJSON(){let t=super.toJSON();return t.instanceCount=this.instanceCount,t.isInstancedBufferGeometry=!0,t}};var ps=-90,ms=1,Rs=class extends De{constructor(t,e,n){super(),this.type="CubeCamera",this.renderTarget=n,this.coordinateSystem=null,this.activeMipmapLevel=0;let s=new en(ps,ms,t,e);s.layers=this.layers,this.add(s);let r=new en(ps,ms,t,e);r.layers=this.layers,this.add(r);let a=new en(ps,ms,t,e);a.layers=this.layers,this.add(a);let o=new en(ps,ms,t,e);o.layers=this.layers,this.add(o);let c=new en(ps,ms,t,e);c.layers=this.layers,this.add(c);let l=new en(ps,ms,t,e);l.layers=this.layers,this.add(l)}updateCoordinateSystem(){let t=this.coordinateSystem,e=this.children.concat(),[n,s,r,a,o,c]=e;for(let l of e)this.remove(l);if(t===En)n.up.set(0,1,0),n.lookAt(1,0,0),s.up.set(0,1,0),s.lookAt(-1,0,0),r.up.set(0,0,-1),r.lookAt(0,1,0),a.up.set(0,0,1),a.lookAt(0,-1,0),o.up.set(0,1,0),o.lookAt(0,0,1),c.up.set(0,1,0),c.lookAt(0,0,-1);else if(t===bs)n.up.set(0,-1,0),n.lookAt(-1,0,0),s.up.set(0,-1,0),s.lookAt(1,0,0),r.up.set(0,0,1),r.lookAt(0,1,0),a.up.set(0,0,-1),a.lookAt(0,-1,0),o.up.set(0,-1,0),o.lookAt(0,0,1),c.up.set(0,-1,0),c.lookAt(0,0,-1);else throw new Error("THREE.CubeCamera.updateCoordinateSystem(): Invalid coordinate system: "+t);for(let l of e)this.add(l),l.updateMatrixWorld()}update(t,e){this.parent===null&&this.updateMatrixWorld();let{renderTarget:n,activeMipmapLevel:s}=this;this.coordinateSystem!==t.coordinateSystem&&(this.coordinateSystem=t.coordinateSystem,this.updateCoordinateSystem());let[r,a,o,c,l,h]=this.children,u=t.getRenderTarget(),f=t.getActiveCubeFace(),d=t.getActiveMipmapLevel(),m=t.xr.enabled;t.xr.enabled=!1;let _=n.texture.mipmapsAutoUpdate;n.texture.mipmapsAutoUpdate=!1;let g=!1;t.isWebGLRenderer===!0?g=t.state.buffers.depth.getReversed():g=t.reversedDepthBuffer,t.setRenderTarget(n,0,s),g&&t.autoClear===!1&&t.clearDepth(),t.render(e,r),t.setRenderTarget(n,1,s),g&&t.autoClear===!1&&t.clearDepth(),t.render(e,a),t.setRenderTarget(n,2,s),g&&t.autoClear===!1&&t.clearDepth(),t.render(e,o),t.setRenderTarget(n,3,s),g&&t.autoClear===!1&&t.clearDepth(),t.render(e,c),t.setRenderTarget(n,4,s),g&&t.autoClear===!1&&t.clearDepth(),t.render(e,l),n.texture.mipmapsAutoUpdate=_,t.setRenderTarget(n,5,s),g&&t.autoClear===!1&&t.clearDepth(),t.render(e,h),t.setRenderTarget(u,f,d),t.xr.enabled=m,n.texture.needsPMREMUpdate=!0}},Ja=class extends en{constructor(t=[]){super(),this.isArrayCamera=!0,this.isMultiViewCamera=!1,this.cameras=t,this.perCameraFrustumCulled=!1}};var Cl="\\[\\]\\.:\\/",lp=new RegExp("["+Cl+"]","g"),Pl="[^"+Cl+"]",hp="[^"+Cl.replace("\\.","")+"]",up=/((?:WC+[\/:])*)/.source.replace("WC",Pl),dp=/(WCOD+)?/.source.replace("WCOD",hp),fp=/(?:\.(WC+)(?:\[(.+)\])?)?/.source.replace("WC",Pl),pp=/\.(WC+)(?:\[(.+)\])?/.source.replace("WC",Pl),mp=new RegExp("^"+up+dp+fp+pp+"$"),gp=["material","materials","bones","map"],Zc=class{constructor(t,e,n){let s=n||Se.parseTrackName(e);this._targetGroup=t,this._bindings=t.subscribe_(e,s)}getValue(t,e){this.bind();let n=this._targetGroup.nCachedObjects_,s=this._bindings[n];s!==void 0&&s.getValue(t,e)}setValue(t,e){let n=this._bindings;for(let s=this._targetGroup.nCachedObjects_,r=n.length;s!==r;++s)n[s].setValue(t,e)}bind(){let t=this._bindings;for(let e=this._targetGroup.nCachedObjects_,n=t.length;e!==n;++e)t[e].bind()}unbind(){let t=this._bindings;for(let e=this._targetGroup.nCachedObjects_,n=t.length;e!==n;++e)t[e].unbind()}},Se=class i{constructor(t,e,n){this.path=e,this.parsedPath=n||i.parseTrackName(e),this.node=i.findNode(t,this.parsedPath.nodeName),this.rootNode=t,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}static create(t,e,n){return t&&t.isAnimationObjectGroup?new i.Composite(t,e,n):new i(t,e,n)}static sanitizeNodeName(t){return t.replace(/\s/g,"_").replace(lp,"")}static parseTrackName(t){let e=mp.exec(t);if(e===null)throw new Error("THREE.PropertyBinding: Cannot parse trackName: "+t);let n={nodeName:e[2],objectName:e[3],objectIndex:e[4],propertyName:e[5],propertyIndex:e[6]},s=n.nodeName&&n.nodeName.lastIndexOf(".");if(s!==void 0&&s!==-1){let r=n.nodeName.substring(s+1);gp.indexOf(r)!==-1&&(n.nodeName=n.nodeName.substring(0,s),n.objectName=r)}if(n.propertyName===null||n.propertyName.length===0)throw new Error("THREE.PropertyBinding: can not parse propertyName from trackName: "+t);return n}static findNode(t,e){if(e===void 0||e===""||e==="."||e===-1||e===t.name||e===t.uuid)return t;if(t.skeleton){let n=t.skeleton.getBoneByName(e);if(n!==void 0)return n}if(t.children){let n=function(r){for(let a=0;a<r.length;a++){let o=r[a];if(o.name===e||o.uuid===e)return o;let c=n(o.children);if(c)return c}return null},s=n(t.children);if(s)return s}return null}_getValue_unavailable(){}_setValue_unavailable(){}_getValue_direct(t,e){t[e]=this.targetObject[this.propertyName]}_getValue_array(t,e){let n=this.resolvedProperty;for(let s=0,r=n.length;s!==r;++s)t[e++]=n[s]}_getValue_arrayElement(t,e){t[e]=this.resolvedProperty[this.propertyIndex]}_getValue_toArray(t,e){this.resolvedProperty.toArray(t,e)}_setValue_direct(t,e){this.targetObject[this.propertyName]=t[e]}_setValue_direct_setNeedsUpdate(t,e){this.targetObject[this.propertyName]=t[e],this.targetObject.needsUpdate=!0}_setValue_direct_setMatrixWorldNeedsUpdate(t,e){this.targetObject[this.propertyName]=t[e],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_array(t,e){let n=this.resolvedProperty;for(let s=0,r=n.length;s!==r;++s)n[s]=t[e++]}_setValue_array_setNeedsUpdate(t,e){let n=this.resolvedProperty;for(let s=0,r=n.length;s!==r;++s)n[s]=t[e++];this.targetObject.needsUpdate=!0}_setValue_array_setMatrixWorldNeedsUpdate(t,e){let n=this.resolvedProperty;for(let s=0,r=n.length;s!==r;++s)n[s]=t[e++];this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_arrayElement(t,e){this.resolvedProperty[this.propertyIndex]=t[e]}_setValue_arrayElement_setNeedsUpdate(t,e){this.resolvedProperty[this.propertyIndex]=t[e],this.targetObject.needsUpdate=!0}_setValue_arrayElement_setMatrixWorldNeedsUpdate(t,e){this.resolvedProperty[this.propertyIndex]=t[e],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_fromArray(t,e){this.resolvedProperty.fromArray(t,e)}_setValue_fromArray_setNeedsUpdate(t,e){this.resolvedProperty.fromArray(t,e),this.targetObject.needsUpdate=!0}_setValue_fromArray_setMatrixWorldNeedsUpdate(t,e){this.resolvedProperty.fromArray(t,e),this.targetObject.matrixWorldNeedsUpdate=!0}_getValue_unbound(t,e){this.bind(),this.getValue(t,e)}_setValue_unbound(t,e){this.bind(),this.setValue(t,e)}bind(){let t=this.node,e=this.parsedPath,n=e.objectName,s=e.propertyName,r=e.propertyIndex;if(t||(t=i.findNode(this.rootNode,e.nodeName),this.node=t),this.getValue=this._getValue_unavailable,this.setValue=this._setValue_unavailable,!t){Ft("PropertyBinding: No target node found for track: "+this.path+".");return}if(n){let l=e.objectIndex;switch(n){case"materials":if(!t.material){Ht("PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!t.material.materials){Ht("PropertyBinding: Can not bind to material.materials as node.material does not have a materials array.",this);return}t=t.material.materials;break;case"bones":if(!t.skeleton){Ht("PropertyBinding: Can not bind to bones as node does not have a skeleton.",this);return}t=t.skeleton.bones;for(let h=0;h<t.length;h++)if(t[h].name===l){l=h;break}break;case"map":if("map"in t){t=t.map;break}if(!t.material){Ht("PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!t.material.map){Ht("PropertyBinding: Can not bind to material.map as node.material does not have a map.",this);return}t=t.material.map;break;default:if(t[n]===void 0){Ht("PropertyBinding: Can not bind to objectName of node undefined.",this);return}t=t[n]}if(l!==void 0){if(t[l]===void 0){Ht("PropertyBinding: Trying to bind to objectIndex of objectName, but is undefined.",this,t);return}t=t[l]}}let a=t[s];if(a===void 0){let l=e.nodeName;Ht("PropertyBinding: Trying to update property for track: "+l+"."+s+" but it wasn't found.",t);return}let o=this.Versioning.None;this.targetObject=t,t.isMaterial===!0?o=this.Versioning.NeedsUpdate:t.isObject3D===!0&&(o=this.Versioning.MatrixWorldNeedsUpdate);let c=this.BindingType.Direct;if(r!==void 0){if(s==="morphTargetInfluences"){if(!t.geometry){Ht("PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.",this);return}if(!t.geometry.morphAttributes){Ht("PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.morphAttributes.",this);return}t.morphTargetDictionary[r]!==void 0&&(r=t.morphTargetDictionary[r])}c=this.BindingType.ArrayElement,this.resolvedProperty=a,this.propertyIndex=r}else a.fromArray!==void 0&&a.toArray!==void 0?(c=this.BindingType.HasFromToArray,this.resolvedProperty=a):Array.isArray(a)?(c=this.BindingType.EntireArray,this.resolvedProperty=a):this.propertyName=s;this.getValue=this.GetterByBindingType[c],this.setValue=this.SetterByBindingTypeAndVersioning[c][o]}unbind(){this.node=null,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}};Se.Composite=Zc;Se.prototype.BindingType={Direct:0,EntireArray:1,ArrayElement:2,HasFromToArray:3};Se.prototype.Versioning={None:0,NeedsUpdate:1,MatrixWorldNeedsUpdate:2};Se.prototype.GetterByBindingType=[Se.prototype._getValue_direct,Se.prototype._getValue_array,Se.prototype._getValue_arrayElement,Se.prototype._getValue_toArray];Se.prototype.SetterByBindingTypeAndVersioning=[[Se.prototype._setValue_direct,Se.prototype._setValue_direct_setNeedsUpdate,Se.prototype._setValue_direct_setMatrixWorldNeedsUpdate],[Se.prototype._setValue_array,Se.prototype._setValue_array_setNeedsUpdate,Se.prototype._setValue_array_setMatrixWorldNeedsUpdate],[Se.prototype._setValue_arrayElement,Se.prototype._setValue_arrayElement_setNeedsUpdate,Se.prototype._setValue_arrayElement_setMatrixWorldNeedsUpdate],[Se.prototype._setValue_fromArray,Se.prototype._setValue_fromArray_setNeedsUpdate,Se.prototype._setValue_fromArray_setMatrixWorldNeedsUpdate]];var i_=new Float32Array(1);var Ri=class extends Ia{constructor(t,e,n=1){super(t,e),this.isInstancedInterleavedBuffer=!0,this.meshPerAttribute=n}copy(t){return super.copy(t),this.meshPerAttribute=t.meshPerAttribute,this}clone(t){let e=super.clone(t);return e.meshPerAttribute=this.meshPerAttribute,e}toJSON(t){let e=super.toJSON(t);return e.isInstancedInterleavedBuffer=!0,e.meshPerAttribute=this.meshPerAttribute,e}};var au=new ce,_r=class{constructor(t,e,n=0,s=1/0){this.ray=new Si(t,e),this.near=n,this.far=s,this.camera=null,this.layers=new Es,this.params={Mesh:{},Line:{threshold:1},LOD:{},Points:{threshold:1},Sprite:{}}}set(t,e){this.ray.set(t,e)}setFromCamera(t,e){e.isPerspectiveCamera?(this.ray.origin.setFromMatrixPosition(e.matrixWorld),this.ray.direction.set(t.x,t.y,.5).unproject(e).sub(this.ray.origin).normalize(),this.camera=e):e.isOrthographicCamera?(this.ray.origin.set(t.x,t.y,e.projectionMatrix.elements[14]).unproject(e),this.ray.direction.set(0,0,-1).transformDirection(e.matrixWorld),this.camera=e):Ht("Raycaster: Unsupported camera type: "+e.type)}setFromXRController(t){return au.identity().extractRotation(t.matrixWorld),this.ray.origin.setFromMatrixPosition(t.matrixWorld),this.ray.direction.set(0,0,-1).applyMatrix4(au),this}intersectObject(t,e=!0,n=[]){return Jc(t,this,n,e),n.sort(ou),n}intersectObjects(t,e=!0,n=[]){for(let s=0,r=t.length;s<r;s++)Jc(t[s],this,n,e);return n.sort(ou),n}};function ou(i,t){return i.distance-t.distance}function Jc(i,t,e,n){let s=!0;if(i.layers.test(t.layers)&&i.raycast(t,e)===!1&&(s=!1),s===!0&&n===!0){let r=i.children;for(let a=0,o=r.length;a<o;a++)Jc(r[a],t,e,!0)}}var Cs=class{constructor(t=1,e=0,n=0){this.radius=t,this.phi=e,this.theta=n}set(t,e,n){return this.radius=t,this.phi=e,this.theta=n,this}copy(t){return this.radius=t.radius,this.phi=t.phi,this.theta=t.theta,this}makeSafe(){return this.phi=Xt(this.phi,1e-6,Math.PI-1e-6),this}setFromVector3(t){return this.setFromCartesianCoords(t.x,t.y,t.z)}setFromCartesianCoords(t,e,n){return this.radius=Math.sqrt(t*t+e*e+n*n),this.radius===0?(this.theta=0,this.phi=0):(this.theta=Math.atan2(t,n),this.phi=Math.acos(Xt(e/this.radius,-1,1))),this}clone(){return new this.constructor().copy(this)}};var Kc=class{static{this.prototype.isMatrix2=!0}constructor(t,e,n,s){this.elements=[1,0,0,1],t!==void 0&&this.set(t,e,n,s)}identity(){return this.set(1,0,0,1),this}fromArray(t,e=0){for(let n=0;n<4;n++)this.elements[n]=t[n+e];return this}set(t,e,n,s){let r=this.elements;return r[0]=t,r[2]=e,r[1]=n,r[3]=s,this}};var cu=new U,ma=new U,gs=new U,xs=new U,Hc=new U,xp=new U,vp=new U,yr=class{constructor(t=new U,e=new U){this.start=t,this.end=e}set(t,e){return this.start.copy(t),this.end.copy(e),this}copy(t){return this.start.copy(t.start),this.end.copy(t.end),this}getCenter(t){return t.addVectors(this.start,this.end).multiplyScalar(.5)}delta(t){return t.subVectors(this.end,this.start)}distanceSq(){return this.start.distanceToSquared(this.end)}distance(){return this.start.distanceTo(this.end)}at(t,e){return this.delta(e).multiplyScalar(t).add(this.start)}closestPointToPointParameter(t,e){cu.subVectors(t,this.start),ma.subVectors(this.end,this.start);let n=ma.dot(ma);if(n===0)return 0;let r=ma.dot(cu)/n;return e&&(r=Xt(r,0,1)),r}closestPointToPoint(t,e,n){let s=this.closestPointToPointParameter(t,e);return this.delta(n).multiplyScalar(s).add(this.start)}distanceSqToLine3(t,e=xp,n=vp){let s=10000000000000001e-32,r,a,o=this.start,c=t.start,l=this.end,h=t.end;gs.subVectors(l,o),xs.subVectors(h,c),Hc.subVectors(o,c);let u=gs.dot(gs),f=xs.dot(xs),d=xs.dot(Hc);if(u<=s&&f<=s)return e.copy(o),n.copy(c),e.distanceToSquared(n);if(u<=s)r=0,a=d/f,a=Xt(a,0,1);else{let m=gs.dot(Hc);if(f<=s)a=0,r=Xt(-m/u,0,1);else{let _=gs.dot(xs),g=u*f-_*_;g!==0?r=Xt((_*d-m*f)/g,0,1):r=0,a=(_*r+d)/f,a<0?(a=0,r=Xt(-m/u,0,1)):a>1&&(a=1,r=Xt((_-m)/u,0,1))}}return e.copy(o).addScaledVector(gs,r),n.copy(c).addScaledVector(xs,a),e.distanceToSquared(n)}applyMatrix4(t){return this.start.applyMatrix4(t),this.end.applyMatrix4(t),this}equals(t){return t.start.equals(this.start)&&t.end.equals(this.end)}clone(){return new this.constructor().copy(this)}};var br=class extends oi{constructor(t=10,e=10,n=4473924,s=8947848){n=new Lt(n),s=new Lt(s);let r=e/2,a=t/e,o=t/2,c=[],l=[];for(let f=0,d=0,m=-o;f<=e;f++,m+=a){c.push(-o,0,m,o,0,m),c.push(m,0,-o,m,0,o);let _=f===r?n:s;_.toArray(l,d),d+=3,_.toArray(l,d),d+=3,_.toArray(l,d),d+=3,_.toArray(l,d),d+=3}let h=new xe;h.setAttribute("position",new ne(c,3)),h.setAttribute("color",new ne(l,3));let u=new Wn({vertexColors:!0,toneMapped:!1});super(h,u),this.type="GridHelper"}dispose(){super.dispose(),this.geometry.dispose(),this.material.dispose()}};var Mr=class extends oi{constructor(t=1){let e=[0,0,0,t,0,0,0,0,0,0,t,0,0,0,0,0,0,t],n=[1,0,0,1,.6,0,0,1,0,.6,1,0,0,0,1,0,.6,1],s=new xe;s.setAttribute("position",new ne(e,3)),s.setAttribute("color",new ne(n,3));let r=new Wn({vertexColors:!0,toneMapped:!1});super(s,r),this.type="AxesHelper"}setColors(t,e,n){let s=new Lt,r=this.geometry.attributes.color.array;return s.set(t),s.toArray(r,0),s.toArray(r,3),s.set(e),s.toArray(r,6),s.toArray(r,9),s.set(n),s.toArray(r,12),s.toArray(r,15),this.geometry.attributes.color.needsUpdate=!0,this}dispose(){super.dispose(),this.geometry.dispose(),this.material.dispose()}};var Sr=class extends Nn{constructor(t,e=null){super(),this.object=t,this.domElement=e,this.enabled=!0,this.state=-1,this.keys={},this.mouseButtons={LEFT:null,MIDDLE:null,RIGHT:null},this.touches={ONE:null,TWO:null}}connect(t){this.domElement!==null&&this.disconnect(),this.domElement=t}disconnect(){}dispose(){}update(){}};function Il(i,t,e,n){let s=_p(n);switch(e){case pl:return i*t;case Ds:return i*t/s.components*s.byteLength;case io:return i*t/s.components*s.byteLength;case Ii:return i*t*2/s.components*s.byteLength;case so:return i*t*2/s.components*s.byteLength;case ml:return i*t*3/s.components*s.byteLength;case Bn:return i*t*4/s.components*s.byteLength;case ro:return i*t*4/s.components*s.byteLength;case Tr:case Ar:return Math.floor((i+3)/4)*Math.floor((t+3)/4)*8;case Rr:case Cr:return Math.floor((i+3)/4)*Math.floor((t+3)/4)*16;case oo:case lo:return Math.max(i,16)*Math.max(t,8)/4;case ao:case co:return Math.max(i,8)*Math.max(t,8)/2;case ho:case uo:case po:case mo:return Math.floor((i+3)/4)*Math.floor((t+3)/4)*8;case fo:case Pr:case go:return Math.floor((i+3)/4)*Math.floor((t+3)/4)*16;case xo:return Math.floor((i+3)/4)*Math.floor((t+3)/4)*16;case vo:return Math.floor((i+4)/5)*Math.floor((t+3)/4)*16;case _o:return Math.floor((i+4)/5)*Math.floor((t+4)/5)*16;case yo:return Math.floor((i+5)/6)*Math.floor((t+4)/5)*16;case bo:return Math.floor((i+5)/6)*Math.floor((t+5)/6)*16;case Mo:return Math.floor((i+7)/8)*Math.floor((t+4)/5)*16;case So:return Math.floor((i+7)/8)*Math.floor((t+5)/6)*16;case wo:return Math.floor((i+7)/8)*Math.floor((t+7)/8)*16;case Eo:return Math.floor((i+9)/10)*Math.floor((t+4)/5)*16;case To:return Math.floor((i+9)/10)*Math.floor((t+5)/6)*16;case Ao:return Math.floor((i+9)/10)*Math.floor((t+7)/8)*16;case Ro:return Math.floor((i+9)/10)*Math.floor((t+9)/10)*16;case Co:return Math.floor((i+11)/12)*Math.floor((t+9)/10)*16;case Po:return Math.floor((i+11)/12)*Math.floor((t+11)/12)*16;case Io:case No:case Lo:return Math.ceil(i/4)*Math.ceil(t/4)*16;case Do:case Uo:return Math.ceil(i/4)*Math.ceil(t/4)*8;case Ir:case Fo:return Math.ceil(i/4)*Math.ceil(t/4)*16}throw new Error(`Unable to determine texture byte length for ${e} format.`)}function _p(i){switch(i){case sn:case hl:return{byteLength:1,components:1};case Ls:case ul:case On:return{byteLength:2,components:1};case eo:case no:return{byteLength:2,components:4};case Fn:case to:case An:return{byteLength:4,components:1};case dl:case fl:return{byteLength:4,components:3}}throw new Error(`THREE.TextureUtils: Unknown texture type ${i}.`)}typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("register",{detail:{revision:"187"}}));typeof window<"u"&&(window.__THREE__?Ft("WARNING: Multiple instances of Three.js being imported."):window.__THREE__="187");function pd(){let i=null,t=!1,e=null,n=null;function s(r,a){n=i.requestAnimationFrame(s),e(r,a)}return{start:function(){t!==!0&&e!==null&&i!==null&&(n=i.requestAnimationFrame(s),t=!0)},stop:function(){i!==null&&i.cancelAnimationFrame(n),t=!1},setAnimationLoop:function(r){e=r},setContext:function(r){i=r}}}function bp(i){let t=new WeakMap;function e(o,c){let l=o.array,h=o.usage,u=l.byteLength,f=i.createBuffer();i.bindBuffer(c,f),i.bufferData(c,l,h),o.onUploadCallback();let d;if(l instanceof Float32Array)d=i.FLOAT;else if(typeof Float16Array<"u"&&l instanceof Float16Array)d=i.HALF_FLOAT;else if(l instanceof Uint16Array)o.isFloat16BufferAttribute?d=i.HALF_FLOAT:d=i.UNSIGNED_SHORT;else if(l instanceof Int16Array)d=i.SHORT;else if(l instanceof Uint32Array)d=i.UNSIGNED_INT;else if(l instanceof Int32Array)d=i.INT;else if(l instanceof Int8Array)d=i.BYTE;else if(l instanceof Uint8Array)d=i.UNSIGNED_BYTE;else if(l instanceof Uint8ClampedArray)d=i.UNSIGNED_BYTE;else throw new Error("THREE.WebGLAttributes: Unsupported buffer data format: "+l);return{buffer:f,type:d,bytesPerElement:l.BYTES_PER_ELEMENT,version:o.version,size:u}}function n(o,c,l){let h=c.array,u=c.updateRanges;if(i.bindBuffer(l,o),u.length===0)i.bufferSubData(l,0,h);else{u.sort((d,m)=>d.start-m.start);let f=0;for(let d=1;d<u.length;d++){let m=u[f],_=u[d];_.start<=m.start+m.count+1?m.count=Math.max(m.count,_.start+_.count-m.start):(++f,u[f]=_)}u.length=f+1;for(let d=0,m=u.length;d<m;d++){let _=u[d];i.bufferSubData(l,_.start*h.BYTES_PER_ELEMENT,h,_.start,_.count)}c.clearUpdateRanges()}c.onUploadCallback()}function s(o){return o.isInterleavedBufferAttribute&&(o=o.data),t.get(o)}function r(o){o.isInterleavedBufferAttribute&&(o=o.data);let c=t.get(o);c&&(i.deleteBuffer(c.buffer),t.delete(o))}function a(o,c){if(o.isInterleavedBufferAttribute&&(o=o.data),o.isGLBufferAttribute){let h=t.get(o);(!h||h.version<o.version)&&t.set(o,{buffer:o.buffer,type:o.type,bytesPerElement:o.elementSize,version:o.version});return}let l=t.get(o);if(l===void 0)t.set(o,e(o,c));else if(l.version<o.version){if(l.size!==o.array.byteLength)throw new Error("THREE.WebGLAttributes: The size of the buffer attribute's array buffer does not match the original size. Resizing buffer attributes is not supported.");n(l.buffer,o,c),l.version=o.version}}return{get:s,remove:r,update:a}}var Mp=`#ifdef USE_ALPHAHASH
	if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;
#endif`,Sp=`#ifdef USE_ALPHAHASH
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
#endif`,wp=`#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;
#endif`,Ep=`#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,Tp=`#ifdef USE_ALPHATEST
	#ifdef ALPHA_TO_COVERAGE
	diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );
	if ( diffuseColor.a == 0.0 ) discard;
	#else
	if ( diffuseColor.a < alphaTest ) discard;
	#endif
#endif`,Ap=`#ifdef USE_ALPHATEST
	uniform float alphaTest;
#endif`,Rp=`#ifdef USE_AOMAP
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
#endif`,Cp=`#ifdef USE_AOMAP
	uniform sampler2D aoMap;
	uniform float aoMapIntensity;
#endif`,Pp=`#ifdef USE_BATCHING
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
#endif`,Ip=`#ifdef USE_BATCHING
	mat4 batchingMatrix = getBatchingMatrix( getIndirectIndex( gl_DrawID ) );
#endif`,Np=`vec3 transformed = vec3( position );
#ifdef USE_ALPHAHASH
	vPosition = vec3( position );
#endif`,Lp=`vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
	vec3 objectTangent = vec3( tangent.xyz );
#endif`,Dp=`float G_BlinnPhong_Implicit( ) {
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
} // validated`,Up=`#ifdef USE_IRIDESCENCE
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
#endif`,Fp=`#ifdef USE_BUMPMAP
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
#endif`,Op=`#if NUM_CLIPPING_PLANES > 0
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
#endif`,Bp=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
#endif`,kp=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
#endif`,zp=`#if NUM_CLIPPING_PLANES > 0
	vClipPosition = - mvPosition.xyz;
#endif`,Hp=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	diffuseColor *= vColor;
#endif`,Vp=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#endif`,Gp=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	varying vec4 vColor;
#endif`,Wp=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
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
#endif`,Xp=`#define PI 3.141592653589793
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
} // validated`,Yp=`vec3 transformedNormal = objectNormal;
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
#endif`,qp=`#ifdef USE_DISPLACEMENTMAP
	uniform sampler2D displacementMap;
	uniform float displacementScale;
	uniform float displacementBias;
#endif`,Zp=`#ifdef USE_DISPLACEMENTMAP
	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );
#endif`,Jp=`#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
	#ifdef DECODE_VIDEO_TEXTURE_EMISSIVE
		emissiveColor = sRGBTransferEOTF( emissiveColor );
	#endif
	totalEmissiveRadiance *= emissiveColor.rgb;
#endif`,Kp=`#ifdef USE_EMISSIVEMAP
	uniform sampler2D emissiveMap;
#endif`,$p="gl_FragColor = linearToOutputTexel( gl_FragColor );",jp=`vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferEOTF( in vec4 value ) {
	return vec4( mix( pow( value.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), value.rgb * 0.0773993808, vec3( lessThanEqual( value.rgb, vec3( 0.04045 ) ) ) ), value.a );
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}`,Qp=`#ifdef USE_ENVMAP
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
#endif`,tm=`#ifdef USE_ENVMAP
	uniform float envMapIntensity;
	uniform mat3 envMapRotation;
	uniform samplerCube envMap;
	#ifdef ENVMAP_TYPE_PMREM
		float roughnessToMip( const in float roughness ) {
			float r = clamp( roughness, 0.0, 1.0 );
			return ENVMAP_MAX_LOD * r * ( 2.0 - r );
		}
	#endif
#endif`,em=`#ifdef USE_ENVMAP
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
#endif`,nm=`#ifdef USE_ENVMAP
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		
		varying vec3 vWorldPosition;
	#else
		varying vec3 vReflect;
		uniform float refractionRatio;
	#endif
#endif`,im=`#ifdef USE_ENVMAP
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
#endif`,sm=`#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
#endif`,rm=`#ifdef USE_FOG
	varying float vFogDepth;
#endif`,am=`#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`,om=`#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif`,cm=`#ifdef USE_GRADIENTMAP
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
}`,lm=`#ifdef USE_LIGHTMAP
	uniform sampler2D lightMap;
	uniform float lightMapIntensity;
#endif`,hm=`LambertMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularStrength = specularStrength;`,um=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert`,dm=`uniform bool receiveShadow;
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
#include <lightprobes_pars_fragment>`,fm=`#ifdef USE_ENVMAP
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
#endif`,pm=`ToonMaterial material;
material.diffuseColor = diffuseColor.rgb;`,mm=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`,gm=`BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;`,xm=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong`,vm=`PhysicalMaterial material;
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
#endif`,_m=`uniform sampler2D dfgLUT;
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
}`,ym=`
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
#endif`,bm=`#if defined( RE_IndirectDiffuse )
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
#endif`,Mm=`#if defined( RE_IndirectDiffuse )
	#if defined( LAMBERT ) || defined( PHONG )
		irradiance += iblIrradiance;
	#endif
	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
#if defined( RE_IndirectSpecular )
	RE_IndirectSpecular( radiance, iblIrradiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`,Sm=`#if NUM_LIGHT_PROBE_GRIDS > 0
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
#endif`,wm=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
#endif`,Em=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	uniform float logDepthBufFC;
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,Tm=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,Am=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	vFragDepth = 1.0 + gl_Position.w;
	vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );
#endif`,Rm=`#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif`,Cm=`#ifdef USE_MAP
	uniform sampler2D map;
#endif`,Pm=`#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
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
#endif`,Im=`#if defined( USE_POINTS_UV )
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
#endif`,Nm=`float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
	metalnessFactor *= texelMetalness.b;
#endif`,Lm=`#ifdef USE_METALNESSMAP
	uniform sampler2D metalnessMap;
#endif`,Dm=`#ifdef USE_INSTANCING_MORPH
	float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	float morphTargetBaseInfluence = texelFetch( morphTexture, ivec2( 0, gl_InstanceID ), 0 ).r;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		morphTargetInfluences[i] =  texelFetch( morphTexture, ivec2( i + 1, gl_InstanceID ), 0 ).r;
	}
#endif`,Um=`#if defined( USE_MORPHCOLORS )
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
#endif`,Fm=`#ifdef USE_MORPHNORMALS
	objectNormal *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,Om=`#ifdef USE_MORPHTARGETS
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
#endif`,Bm=`#ifdef USE_MORPHTARGETS
	transformed *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,km=`float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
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
vec3 nonPerturbedNormal = normal;`,zm=`#ifdef USE_NORMALMAP_OBJECTSPACE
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
#endif`,Hm=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,Vm=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,Gm=`#ifndef FLAT_SHADED
	vNormal = normalize( transformedNormal );
	#ifdef USE_TANGENT
		vTangent = normalize( transformedTangent );
		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );
		#ifdef FLIP_SIDED
			vBitangent = - vBitangent;
		#endif
	#endif
#endif`,Wm=`#ifdef USE_NORMALMAP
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
#endif`,Xm=`#ifdef USE_CLEARCOAT
	vec3 clearcoatNormal = nonPerturbedNormal;
#endif`,Ym=`#ifdef USE_CLEARCOAT_NORMALMAP
	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;
	clearcoatMapN.xy *= clearcoatNormalScale;
	clearcoatNormal = normalize( tbn2 * clearcoatMapN );
#endif`,qm=`#ifdef USE_CLEARCOATMAP
	uniform sampler2D clearcoatMap;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform sampler2D clearcoatNormalMap;
	uniform vec2 clearcoatNormalScale;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform sampler2D clearcoatRoughnessMap;
#endif`,Zm=`#ifdef USE_IRIDESCENCEMAP
	uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform sampler2D iridescenceThicknessMap;
#endif`,Jm=`#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );`,Km=`vec3 packNormalToRGB( const in vec3 normal ) {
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
}`,$m=`#ifdef PREMULTIPLIED_ALPHA
	gl_FragColor.rgb *= gl_FragColor.a;
#endif`,jm=`vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`,Qm=`#ifdef DITHERING
	gl_FragColor.rgb = dithering( gl_FragColor.rgb );
#endif`,tg=`#ifdef DITHERING
	vec3 dithering( vec3 color ) {
		float grid_position = rand( gl_FragCoord.xy );
		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );
		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );
		return color + dither_shift_RGB;
	}
#endif`,eg=`float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
	roughnessFactor *= texelRoughness.g;
#endif`,ng=`#ifdef USE_ROUGHNESSMAP
	uniform sampler2D roughnessMap;
#endif`,ig=`#if NUM_SPOT_LIGHT_COORDS > 0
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
#endif`,sg=`#if NUM_SPOT_LIGHT_COORDS > 0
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
#endif`,rg=`#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_SUN_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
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
#endif`,ag=`float getShadowMask() {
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
}`,og=`#ifdef USE_SKINNING
	mat4 boneMatX = getBoneMatrix( skinIndex.x );
	mat4 boneMatY = getBoneMatrix( skinIndex.y );
	mat4 boneMatZ = getBoneMatrix( skinIndex.z );
	mat4 boneMatW = getBoneMatrix( skinIndex.w );
#endif`,cg=`#ifdef USE_SKINNING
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
#endif`,lg=`#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`,hg=`#ifdef USE_SKINNING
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
#endif`,ug=`float specularStrength;
#ifdef USE_SPECULARMAP
	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );
	specularStrength = texelSpecular.r;
#else
	specularStrength = 1.0;
#endif`,dg=`#ifdef USE_SPECULARMAP
	uniform sampler2D specularMap;
#endif`,fg=`#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`,pg=`#ifndef saturate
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
vec3 CustomToneMapping( vec3 color ) { return color; }`,mg=`#ifdef USE_TRANSMISSION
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
#endif`,gg=`#ifdef USE_TRANSMISSION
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
#endif`,xg=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,vg=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,_g=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,yg=`#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
	vec4 worldPosition = vec4( transformed, 1.0 );
	#ifdef USE_BATCHING
		worldPosition = batchingMatrix * worldPosition;
	#endif
	#ifdef USE_INSTANCING
		worldPosition = instanceMatrix * worldPosition;
	#endif
	worldPosition = modelMatrix * worldPosition;
#endif`,bg=`varying vec2 vUv;
uniform mat3 uvTransform;
void main() {
	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	gl_Position = vec4( position.xy, 1.0, 1.0 );
}`,Mg=`uniform sampler2D t2D;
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
}`,Sg=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,wg=`uniform float backgroundBlurriness;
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
}`,Eg=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,Tg=`uniform samplerCube tCube;
uniform float tFlip;
uniform float opacity;
varying vec3 vWorldDirection;
void main() {
	vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );
	gl_FragColor = texColor;
	gl_FragColor.a *= opacity;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,Ag=`#include <common>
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
}`,Rg=`#if DEPTH_PACKING == 3200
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
}`,Cg=`#define DISTANCE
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
}`,Pg=`#define DISTANCE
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
}`,Ig=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
}`,Ng=`uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
	vec3 direction = normalize( vWorldDirection );
	vec2 sampleUV = equirectUv( direction );
	gl_FragColor = texture2D( tEquirect, sampleUV );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,Lg=`uniform float scale;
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
}`,Dg=`uniform vec3 diffuse;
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
}`,Ug=`#include <common>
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
}`,Fg=`uniform vec3 diffuse;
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
}`,Og=`#define LAMBERT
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
}`,Bg=`#define LAMBERT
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
}`,kg=`#define MATCAP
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
}`,zg=`#define MATCAP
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
}`,Hg=`#define NORMAL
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
}`,Vg=`#define NORMAL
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
}`,Gg=`#define PHONG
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
}`,Wg=`#define PHONG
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
}`,Xg=`#define STANDARD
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
}`,Yg=`#define STANDARD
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
}`,qg=`#define TOON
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
}`,Zg=`#define TOON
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
}`,Jg=`uniform float size;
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
}`,Kg=`uniform vec3 diffuse;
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
}`,$g=`#include <common>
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
}`,jg=`uniform vec3 color;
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
}`,Qg=`uniform float rotation;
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
}`,t0=`uniform vec3 diffuse;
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
}`,Zt={alphahash_fragment:Mp,alphahash_pars_fragment:Sp,alphamap_fragment:wp,alphamap_pars_fragment:Ep,alphatest_fragment:Tp,alphatest_pars_fragment:Ap,aomap_fragment:Rp,aomap_pars_fragment:Cp,batching_pars_vertex:Pp,batching_vertex:Ip,begin_vertex:Np,beginnormal_vertex:Lp,bsdfs:Dp,iridescence_fragment:Up,bumpmap_pars_fragment:Fp,clipping_planes_fragment:Op,clipping_planes_pars_fragment:Bp,clipping_planes_pars_vertex:kp,clipping_planes_vertex:zp,color_fragment:Hp,color_pars_fragment:Vp,color_pars_vertex:Gp,color_vertex:Wp,common:Xp,defaultnormal_vertex:Yp,displacementmap_pars_vertex:qp,displacementmap_vertex:Zp,emissivemap_fragment:Jp,emissivemap_pars_fragment:Kp,colorspace_fragment:$p,colorspace_pars_fragment:jp,envmap_fragment:Qp,envmap_common_pars_fragment:tm,envmap_pars_fragment:em,envmap_pars_vertex:nm,envmap_physical_pars_fragment:fm,envmap_vertex:im,fog_vertex:sm,fog_pars_vertex:rm,fog_fragment:am,fog_pars_fragment:om,gradientmap_pars_fragment:cm,lightmap_pars_fragment:lm,lights_lambert_fragment:hm,lights_lambert_pars_fragment:um,lights_pars_begin:dm,lights_toon_fragment:pm,lights_toon_pars_fragment:mm,lights_phong_fragment:gm,lights_phong_pars_fragment:xm,lights_physical_fragment:vm,lights_physical_pars_fragment:_m,lights_fragment_begin:ym,lights_fragment_maps:bm,lights_fragment_end:Mm,lightprobes_pars_fragment:Sm,logdepthbuf_fragment:wm,logdepthbuf_pars_fragment:Em,logdepthbuf_pars_vertex:Tm,logdepthbuf_vertex:Am,map_fragment:Rm,map_pars_fragment:Cm,map_particle_fragment:Pm,map_particle_pars_fragment:Im,metalnessmap_fragment:Nm,metalnessmap_pars_fragment:Lm,morphinstance_vertex:Dm,morphcolor_vertex:Um,morphnormal_vertex:Fm,morphtarget_pars_vertex:Om,morphtarget_vertex:Bm,normal_fragment_begin:km,normal_fragment_maps:zm,normal_pars_fragment:Hm,normal_pars_vertex:Vm,normal_vertex:Gm,normalmap_pars_fragment:Wm,clearcoat_normal_fragment_begin:Xm,clearcoat_normal_fragment_maps:Ym,clearcoat_pars_fragment:qm,iridescence_pars_fragment:Zm,opaque_fragment:Jm,packing:Km,premultiplied_alpha_fragment:$m,project_vertex:jm,dithering_fragment:Qm,dithering_pars_fragment:tg,roughnessmap_fragment:eg,roughnessmap_pars_fragment:ng,shadowmap_pars_fragment:ig,shadowmap_pars_vertex:sg,shadowmap_vertex:rg,shadowmask_pars_fragment:ag,skinbase_vertex:og,skinning_pars_vertex:cg,skinning_vertex:lg,skinnormal_vertex:hg,specularmap_fragment:ug,specularmap_pars_fragment:dg,tonemapping_fragment:fg,tonemapping_pars_fragment:pg,transmission_fragment:mg,transmission_pars_fragment:gg,uv_pars_fragment:xg,uv_pars_vertex:vg,uv_vertex:_g,worldpos_vertex:yg,background_vert:bg,background_frag:Mg,backgroundCube_vert:Sg,backgroundCube_frag:wg,cube_vert:Eg,cube_frag:Tg,depth_vert:Ag,depth_frag:Rg,distance_vert:Cg,distance_frag:Pg,equirect_vert:Ig,equirect_frag:Ng,linedashed_vert:Lg,linedashed_frag:Dg,meshbasic_vert:Ug,meshbasic_frag:Fg,meshlambert_vert:Og,meshlambert_frag:Bg,meshmatcap_vert:kg,meshmatcap_frag:zg,meshnormal_vert:Hg,meshnormal_frag:Vg,meshphong_vert:Gg,meshphong_frag:Wg,meshphysical_vert:Xg,meshphysical_frag:Yg,meshtoon_vert:qg,meshtoon_frag:Zg,points_vert:Jg,points_frag:Kg,shadow_vert:$g,shadow_frag:jg,sprite_vert:Qg,sprite_frag:t0},xt={common:{diffuse:{value:new Lt(16777215)},opacity:{value:1},map:{value:null},mapTransform:{value:new Vt},alphaMap:{value:null},alphaMapTransform:{value:new Vt},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new Vt}},envmap:{envMap:{value:null},envMapRotation:{value:new Vt},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98},dfgLUT:{value:null}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new Vt}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new Vt}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new Vt},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new Vt},normalScale:{value:new Ut(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new Vt},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new Vt}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new Vt}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new Vt}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new Lt(16777215)}},lights:{ambientLightColor:{value:[]},lightProbe:{value:[]},sunLights:{value:[],properties:{direction:{},color:{}}},sunLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},sunShadowMatrix:{value:[]},sunShadowCascade:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null},probesSH:{value:[]},probesMin:{value:[]},probesMax:{value:[]},probesResolution:{value:[]}},points:{diffuse:{value:new Lt(16777215)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new Vt},alphaTest:{value:0},uvTransform:{value:new Vt}},sprite:{diffuse:{value:new Lt(16777215)},opacity:{value:1},center:{value:new Ut(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new Vt},alphaMap:{value:null},alphaMapTransform:{value:new Vt},alphaTest:{value:0}}},un={basic:{uniforms:rn([xt.common,xt.specularmap,xt.envmap,xt.aomap,xt.lightmap,xt.fog]),vertexShader:Zt.meshbasic_vert,fragmentShader:Zt.meshbasic_frag},lambert:{uniforms:rn([xt.common,xt.specularmap,xt.envmap,xt.aomap,xt.lightmap,xt.emissivemap,xt.bumpmap,xt.normalmap,xt.displacementmap,xt.fog,xt.lights,{emissive:{value:new Lt(0)},envMapIntensity:{value:1}}]),vertexShader:Zt.meshlambert_vert,fragmentShader:Zt.meshlambert_frag},phong:{uniforms:rn([xt.common,xt.specularmap,xt.envmap,xt.aomap,xt.lightmap,xt.emissivemap,xt.bumpmap,xt.normalmap,xt.displacementmap,xt.fog,xt.lights,{emissive:{value:new Lt(0)},specular:{value:new Lt(1118481)},shininess:{value:30},envMapIntensity:{value:1}}]),vertexShader:Zt.meshphong_vert,fragmentShader:Zt.meshphong_frag},standard:{uniforms:rn([xt.common,xt.envmap,xt.aomap,xt.lightmap,xt.emissivemap,xt.bumpmap,xt.normalmap,xt.displacementmap,xt.roughnessmap,xt.metalnessmap,xt.fog,xt.lights,{emissive:{value:new Lt(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:Zt.meshphysical_vert,fragmentShader:Zt.meshphysical_frag},toon:{uniforms:rn([xt.common,xt.aomap,xt.lightmap,xt.emissivemap,xt.bumpmap,xt.normalmap,xt.displacementmap,xt.gradientmap,xt.fog,xt.lights,{emissive:{value:new Lt(0)}}]),vertexShader:Zt.meshtoon_vert,fragmentShader:Zt.meshtoon_frag},matcap:{uniforms:rn([xt.common,xt.bumpmap,xt.normalmap,xt.displacementmap,xt.fog,{matcap:{value:null}}]),vertexShader:Zt.meshmatcap_vert,fragmentShader:Zt.meshmatcap_frag},points:{uniforms:rn([xt.points,xt.fog]),vertexShader:Zt.points_vert,fragmentShader:Zt.points_frag},dashed:{uniforms:rn([xt.common,xt.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:Zt.linedashed_vert,fragmentShader:Zt.linedashed_frag},depth:{uniforms:rn([xt.common,xt.displacementmap]),vertexShader:Zt.depth_vert,fragmentShader:Zt.depth_frag},normal:{uniforms:rn([xt.common,xt.bumpmap,xt.normalmap,xt.displacementmap,{opacity:{value:1}}]),vertexShader:Zt.meshnormal_vert,fragmentShader:Zt.meshnormal_frag},sprite:{uniforms:rn([xt.sprite,xt.fog]),vertexShader:Zt.sprite_vert,fragmentShader:Zt.sprite_frag},background:{uniforms:{uvTransform:{value:new Vt},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:Zt.background_vert,fragmentShader:Zt.background_frag},backgroundCube:{uniforms:{envMap:{value:null},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new Vt}},vertexShader:Zt.backgroundCube_vert,fragmentShader:Zt.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:Zt.cube_vert,fragmentShader:Zt.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:Zt.equirect_vert,fragmentShader:Zt.equirect_frag},distance:{uniforms:rn([xt.common,xt.displacementmap,{referencePosition:{value:new U},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:Zt.distance_vert,fragmentShader:Zt.distance_frag},shadow:{uniforms:rn([xt.lights,xt.fog,{color:{value:new Lt(0)},opacity:{value:1}}]),vertexShader:Zt.shadow_vert,fragmentShader:Zt.shadow_frag}};un.physical={uniforms:rn([un.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new Vt},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new Vt},clearcoatNormalScale:{value:new Ut(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new Vt},diffuseRoughness:{value:0},diffuseRoughnessMap:{value:null},diffuseRoughnessMapTransform:{value:new Vt},dispersion:{value:0},retroreflectivity:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new Vt},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new Vt},sheen:{value:0},sheenColor:{value:new Lt(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new Vt},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new Vt},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new Vt},transmissionSamplerSize:{value:new Ut},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new Vt},attenuationDistance:{value:0},attenuationColor:{value:new Lt(0)},specularColor:{value:new Lt(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new Vt},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new Vt},anisotropyVector:{value:new Ut},anisotropyMap:{value:null},anisotropyMapTransform:{value:new Vt}}]),vertexShader:Zt.meshphysical_vert,fragmentShader:Zt.meshphysical_frag};var ko={r:0,b:0,g:0},e0=new ce,md=new Vt;md.set(-1,0,0,0,1,0,0,0,1);function n0(i,t,e,n,s,r){let a=new Lt(0),o=s===!0?0:1,c,l,h=null,u=0,f=null;function d(y){let A=y.isScene===!0?y.background:null;if(A&&A.isTexture){let w=y.backgroundBlurriness>0;A=t.get(A,w)}return A}function m(y){let A=!1,w=d(y);w===null?g(a,o):w&&w.isColor&&(g(w,1),A=!0);let E=i.xr.getEnvironmentBlendMode();E==="additive"?e.buffers.color.setClear(0,0,0,1,r):E==="alpha-blend"&&e.buffers.color.setClear(0,0,0,0,r),(i.autoClear||A)&&(e.buffers.depth.setTest(!0),e.buffers.depth.setMask(!0),e.buffers.color.setMask(!0),i.clear(i.autoClearColor,i.autoClearDepth,i.autoClearStencil))}function _(y,A){let w=d(A);w&&w.isCubeTexture?(l===void 0&&(l=new wt(new Re(1,1,1),new Tn({name:"BackgroundCubeMaterial",uniforms:Qi(un.backgroundCube.uniforms),vertexShader:un.backgroundCube.vertexShader,fragmentShader:un.backgroundCube.fragmentShader,side:Ce,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),l.geometry.deleteAttribute("normal"),l.geometry.deleteAttribute("uv"),l.onBeforeRender=function(E,T,v){this.matrixWorld.copyPosition(v.matrixWorld)},Object.defineProperty(l.material,"envMap",{get:function(){return this.uniforms.envMap.value}}),n.update(l)),l.material.uniforms.envMap.value=w,l.material.uniforms.backgroundBlurriness.value=A.backgroundBlurriness,l.material.uniforms.backgroundIntensity.value=A.backgroundIntensity,l.material.uniforms.backgroundRotation.value.setFromMatrix4(e0.makeRotationFromEuler(A.backgroundRotation)).transpose(),w.isRenderTargetTexture===!1&&l.material.uniforms.backgroundRotation.value.premultiply(md),l.material.toneMapped=Qt.getTransfer(w.colorSpace)!==ue,(h!==w||u!==w.version||f!==i.toneMapping)&&(l.material.needsUpdate=!0,h=w,u=w.version,f=i.toneMapping),l.layers.enableAll(),y.unshift(l,l.geometry,l.material,0,0,null)):w&&w.isTexture&&(c===void 0&&(c=new wt(new Un(2,2),new Tn({name:"BackgroundMaterial",uniforms:Qi(un.background.uniforms),vertexShader:un.background.vertexShader,fragmentShader:un.background.fragmentShader,side:bn,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),c.geometry.deleteAttribute("normal"),Object.defineProperty(c.material,"map",{get:function(){return this.uniforms.t2D.value}}),n.update(c)),c.material.uniforms.t2D.value=w,c.material.uniforms.backgroundIntensity.value=A.backgroundIntensity,c.material.toneMapped=Qt.getTransfer(w.colorSpace)!==ue,w.matrixAutoUpdate===!0&&w.updateMatrix(),c.material.uniforms.uvTransform.value.copy(w.matrix),(h!==w||u!==w.version||f!==i.toneMapping)&&(c.material.needsUpdate=!0,h=w,u=w.version,f=i.toneMapping),c.layers.enableAll(),y.unshift(c,c.geometry,c.material,0,0,null))}function g(y,A){y.getRGB(ko,Rl(i)),e.buffers.color.setClear(ko.r,ko.g,ko.b,A,r)}function p(){l!==void 0&&(l.geometry.dispose(),l.material.dispose(),l=void 0),c!==void 0&&(c.geometry.dispose(),c.material.dispose(),c=void 0)}return{getClearColor:function(){return a},setClearColor:function(y,A=1){a.set(y),o=A,g(a,o)},getClearAlpha:function(){return o},setClearAlpha:function(y){o=y,g(a,o)},render:m,addToRenderList:_,dispose:p}}function i0(i,t){let e=i.getParameter(i.MAX_VERTEX_ATTRIBS),n={},s=f(null),r=s,a=!1;function o(I,L,H,P,V){let G=!1,F=u(I,P,H,L);r!==F&&(r=F,l(r.object)),G=d(I,P,H,V),G&&m(I,P,H,V),V!==null&&t.update(V,i.ELEMENT_ARRAY_BUFFER),(G||a)&&(a=!1,w(I,L,H,P),V!==null&&i.bindBuffer(i.ELEMENT_ARRAY_BUFFER,t.get(V).buffer))}function c(){return i.createVertexArray()}function l(I){return i.bindVertexArray(I)}function h(I){return i.deleteVertexArray(I)}function u(I,L,H,P){let V=P.wireframe===!0,G=n[L.id];G===void 0&&(G={},n[L.id]=G);let F=I.isInstancedMesh===!0?I.id:0,Y=G[F];Y===void 0&&(Y={},G[F]=Y);let z=Y[H.id];z===void 0&&(z={},Y[H.id]=z);let Z=z[V];return Z===void 0&&(Z=f(c()),z[V]=Z),Z}function f(I){let L=[],H=[],P=[];for(let V=0;V<e;V++)L[V]=0,H[V]=0,P[V]=0;return{geometry:null,program:null,wireframe:!1,newAttributes:L,enabledAttributes:H,attributeDivisors:P,object:I,attributes:{},index:null}}function d(I,L,H,P){let V=r.attributes,G=L.attributes,F=0,Y=H.getAttributes();for(let z in Y)if(Y[z].location>=0){let j=V[z],ut=G[z];if(ut===void 0&&(z==="instanceMatrix"&&I.instanceMatrix&&(ut=I.instanceMatrix),z==="instanceColor"&&I.instanceColor&&(ut=I.instanceColor)),j===void 0||j.attribute!==ut||ut&&j.data!==ut.data)return!0;F++}return r.attributesNum!==F||r.index!==P}function m(I,L,H,P){let V={},G=L.attributes,F=0,Y=H.getAttributes();for(let z in Y)if(Y[z].location>=0){let j=G[z];j===void 0&&(z==="instanceMatrix"&&I.instanceMatrix&&(j=I.instanceMatrix),z==="instanceColor"&&I.instanceColor&&(j=I.instanceColor));let ut={};ut.attribute=j,j&&j.data&&(ut.data=j.data),V[z]=ut,F++}r.attributes=V,r.attributesNum=F,r.index=P}function _(){let I=r.newAttributes;for(let L=0,H=I.length;L<H;L++)I[L]=0}function g(I){p(I,0)}function p(I,L){let H=r.newAttributes,P=r.enabledAttributes,V=r.attributeDivisors;H[I]=1,P[I]===0&&(i.enableVertexAttribArray(I),P[I]=1),V[I]!==L&&(i.vertexAttribDivisor(I,L),V[I]=L)}function y(){let I=r.newAttributes,L=r.enabledAttributes;for(let H=0,P=L.length;H<P;H++)L[H]!==I[H]&&(i.disableVertexAttribArray(H),L[H]=0)}function A(I,L,H,P,V,G,F){F===!0?i.vertexAttribIPointer(I,L,H,V,G):i.vertexAttribPointer(I,L,H,P,V,G)}function w(I,L,H,P){_();let V=P.attributes,G=H.getAttributes(),F=L.defaultAttributeValues;for(let Y in G){let z=G[Y];if(z.location>=0){let Z=V[Y];if(Z===void 0&&(Y==="instanceMatrix"&&I.instanceMatrix&&(Z=I.instanceMatrix),Y==="instanceColor"&&I.instanceColor&&(Z=I.instanceColor)),Z!==void 0){let j=Z.normalized,ut=Z.itemSize,Et=t.get(Z);if(Et===void 0)continue;let K=Et.buffer,ot=Et.type,_t=Et.bytesPerElement,Ct=ot===i.INT||ot===i.UNSIGNED_INT||Z.gpuType===to;if(Z.isInterleavedBufferAttribute){let dt=Z.data,Mt=dt.isInterleavedBuffer===!0?dt.stride:dt.itemSize,kt=Z.offset;if(dt.isInstancedInterleavedBuffer||dt.isInstancedBufferAttribute){for(let St=0;St<z.locationSize;St++)p(z.location+St,dt.meshPerAttribute);I.isInstancedMesh!==!0&&P._maxInstanceCount===void 0&&(P._maxInstanceCount=dt.meshPerAttribute*dt.count)}else for(let St=0;St<z.locationSize;St++)g(z.location+St);i.bindBuffer(i.ARRAY_BUFFER,K);for(let St=0;St<z.locationSize;St++)A(z.location+St,ut/z.locationSize,ot,j,Mt*_t,(kt+ut/z.locationSize*St)*_t,Ct)}else{if(Z.isInstancedBufferAttribute){for(let dt=0;dt<z.locationSize;dt++)p(z.location+dt,Z.meshPerAttribute);I.isInstancedMesh!==!0&&P._maxInstanceCount===void 0&&(P._maxInstanceCount=Z.meshPerAttribute*Z.count)}else for(let dt=0;dt<z.locationSize;dt++)g(z.location+dt);i.bindBuffer(i.ARRAY_BUFFER,K);for(let dt=0;dt<z.locationSize;dt++)A(z.location+dt,ut/z.locationSize,ot,j,ut*_t,ut/z.locationSize*dt*_t,Ct)}}else if(F!==void 0){let j=F[Y];if(j!==void 0)switch(j.length){case 2:i.vertexAttrib2fv(z.location,j);break;case 3:i.vertexAttrib3fv(z.location,j);break;case 4:i.vertexAttrib4fv(z.location,j);break;default:i.vertexAttrib1fv(z.location,j)}}}}y()}function E(){D();for(let I in n){let L=n[I];for(let H in L){let P=L[H];for(let V in P){let G=P[V];for(let F in G)h(G[F].object),delete G[F];delete P[V]}}delete n[I]}}function T(I){if(n[I.id]===void 0)return;let L=n[I.id];for(let H in L){let P=L[H];for(let V in P){let G=P[V];for(let F in G)h(G[F].object),delete G[F];delete P[V]}}delete n[I.id]}function v(I){for(let L in n){let H=n[L];for(let P in H){let V=H[P];if(V[I.id]===void 0)continue;let G=V[I.id];for(let F in G)h(G[F].object),delete G[F];delete V[I.id]}}}function M(I){for(let L in n){let H=n[L],P=I.isInstancedMesh===!0?I.id:0,V=H[P];if(V!==void 0){for(let G in V){let F=V[G];for(let Y in F)h(F[Y].object),delete F[Y];delete V[G]}delete H[P],Object.keys(H).length===0&&delete n[L]}}}function D(){C(),a=!0,r!==s&&(r=s,l(r.object))}function C(){s.geometry=null,s.program=null,s.wireframe=!1}return{setup:o,reset:D,resetDefaultState:C,dispose:E,releaseStatesOfGeometry:T,releaseStatesOfObject:M,releaseStatesOfProgram:v,initAttributes:_,enableAttribute:g,disableUnusedAttributes:y}}function s0(i,t,e){let n;function s(c){n=c}function r(c,l){i.drawArrays(n,c,l),e.update(l,n,1)}function a(c,l,h){h!==0&&(i.drawArraysInstanced(n,c,l,h),e.update(l,n,h))}function o(c,l,h){if(h===0)return;t.get("WEBGL_multi_draw").multiDrawArraysWEBGL(n,c,0,l,0,h);let f=0;for(let d=0;d<h;d++)f+=l[d];e.update(f,n,1)}this.setMode=s,this.render=r,this.renderInstances=a,this.renderMultiDraw=o}function r0(i,t,e,n){let s;function r(){if(s!==void 0)return s;if(t.has("EXT_texture_filter_anisotropic")===!0){let v=t.get("EXT_texture_filter_anisotropic");s=i.getParameter(v.MAX_TEXTURE_MAX_ANISOTROPY_EXT)}else s=0;return s}function a(v){return!(v!==Bn&&n.convert(v)!==i.getParameter(i.IMPLEMENTATION_COLOR_READ_FORMAT))}function o(v){let M=v===On&&(t.has("EXT_color_buffer_half_float")||t.has("EXT_color_buffer_float"));return!(v!==sn&&v!==An&&!M&&n.convert(v)!==i.getParameter(i.IMPLEMENTATION_COLOR_READ_TYPE))}function c(v){if(v==="highp"){if(i.getShaderPrecisionFormat(i.VERTEX_SHADER,i.HIGH_FLOAT).precision>0&&i.getShaderPrecisionFormat(i.FRAGMENT_SHADER,i.HIGH_FLOAT).precision>0)return"highp";v="mediump"}return v==="mediump"&&i.getShaderPrecisionFormat(i.VERTEX_SHADER,i.MEDIUM_FLOAT).precision>0&&i.getShaderPrecisionFormat(i.FRAGMENT_SHADER,i.MEDIUM_FLOAT).precision>0?"mediump":"lowp"}let l=e.precision!==void 0?e.precision:"highp",h=c(l);h!==l&&(Ft("WebGLRenderer:",l,"not supported, using",h,"instead."),l=h);let u=e.reversedDepthBuffer===!0&&t.has("EXT_clip_control"),f=e.logarithmicDepthBuffer===!0&&u===!1;e.reversedDepthBuffer===!0&&u===!1&&Ft("WebGLRenderer: Unable to use reversed depth buffer due to missing EXT_clip_control extension. Fallback to default depth buffer."),e.logarithmicDepthBuffer===!0&&u===!0&&Ft("WebGLRenderer: Logarithmic depth buffer is ignored when reversed depth buffer is enabled.");let d=i.getParameter(i.MAX_TEXTURE_IMAGE_UNITS),m=i.getParameter(i.MAX_VERTEX_TEXTURE_IMAGE_UNITS),_=i.getParameter(i.MAX_TEXTURE_SIZE),g=i.getParameter(i.MAX_CUBE_MAP_TEXTURE_SIZE),p=i.getParameter(i.MAX_VERTEX_ATTRIBS),y=i.getParameter(i.MAX_VERTEX_UNIFORM_VECTORS),A=i.getParameter(i.MAX_VARYING_VECTORS),w=i.getParameter(i.MAX_FRAGMENT_UNIFORM_VECTORS),E=i.getParameter(i.MAX_SAMPLES),T=i.getParameter(i.SAMPLES);return{isWebGL2:!0,getMaxAnisotropy:r,getMaxPrecision:c,textureFormatReadable:a,textureTypeReadable:o,precision:l,logarithmicDepthBuffer:f,reversedDepthBuffer:u,maxTextures:d,maxVertexTextures:m,maxTextureSize:_,maxCubemapSize:g,maxAttributes:p,maxVertexUniforms:y,maxVaryings:A,maxFragmentUniforms:w,maxSamples:E,samples:T}}function a0(i){let t=this,e=null,n=0,s=!1,r=!1,a=new qe,o=new Vt,c={value:null,needsUpdate:!1};this.uniform=c,this.numPlanes=0,this.numIntersection=0,this.init=function(u,f){let d=u.length!==0||f||n!==0||s;return s=f,n=u.length,d},this.beginShadows=function(){r=!0,h(null)},this.endShadows=function(){r=!1},this.setGlobalState=function(u,f){e=h(u,f,0)},this.setState=function(u,f,d){let m=u.clippingPlanes,_=u.clipIntersection,g=u.clipShadows,p=i.get(u);if(!s||m===null||m.length===0||r&&!g)r?h(null):l();else{let y=r?0:n,A=y*4,w=p.clippingState||null;c.value=w,w=h(m,f,A,d);for(let E=0;E!==A;++E)w[E]=e[E];p.clippingState=w,this.numIntersection=_?this.numPlanes:0,this.numPlanes+=y}};function l(){c.value!==e&&(c.value=e,c.needsUpdate=n>0),t.numPlanes=n,t.numIntersection=0}function h(u,f,d,m){let _=u!==null?u.length:0,g=null;if(_!==0){if(g=c.value,m!==!0||g===null){let p=d+_*4,y=f.matrixWorldInverse;o.getNormalMatrix(y),(g===null||g.length<p)&&(g=new Float32Array(p));for(let A=0,w=d;A!==_;++A,w+=4)a.copy(u[A]).applyMatrix4(y,o),a.normal.toArray(g,w),g[w+3]=a.constant}c.value=g,c.needsUpdate=!0}return t.numPlanes=_,t.numIntersection=0,g}}var Or=class extends vn{constructor(t=1,e={}){super(t,t,e),this.isWebGLCubeRenderTarget=!0;let n={width:t,height:t,depth:1},s=[n,n,n,n,n,n];this.texture=new rr(s),this._setTextureOptions(e),this.texture.isRenderTargetTexture=!0}fromEquirectangularTexture(t,e){this.texture.type=e.type,this.texture.colorSpace=e.colorSpace,this.texture.generateMipmaps=e.generateMipmaps,this.texture.minFilter=e.minFilter,this.texture.magFilter=e.magFilter;let n={uniforms:{tEquirect:{value:null}},vertexShader:`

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
			`},s=new Re(5,5,5),r=new Tn({name:"CubemapFromEquirect",uniforms:Qi(n.uniforms),vertexShader:n.vertexShader,fragmentShader:n.fragmentShader,side:Ce,blending:Zi});r.uniforms.tEquirect.value=e;let a=new wt(s,r),o=e.minFilter;return e.minFilter===li&&(e.minFilter=We),new Rs(1,10,this).update(t,a),e.minFilter=o,a.geometry.dispose(),a.material.dispose(),this}clear(t,e=!0,n=!0,s=!0){let r=t.getRenderTarget();for(let a=0;a<6;a++)t.setRenderTarget(this,a),t.clear(e,n,s);t.setRenderTarget(r)}},qu=256,o0=3,c0=20,gd=256,xd=16,l0=3,h0=new U,u0=new Lt,Fs=class i{constructor(t){this._renderer=t,this._cubeSize=0,this._sourceTarget=null,this._cubeCamera=new Rs(1,10,null),this._boxMesh=new wt(new Re(5,5,5),null),this._cubemapMaterial=null,this._equirectMaterial=null,this._blurMaterial=null,this._ggxMaterial=null,this._integrationMaterial=null}fromScene(t,e=0,n=.1,s=100,r={}){let{size:a=256,position:o=h0}=r,c=this._renderer;this._setSize(a);let l=this._allocateTarget(),h=this._getSourceTarget(!0);e>0&&(h.texture.mipmapsAutoUpdate=!1);let u=c.autoClear,f=c.autoClearColor,d=c.autoClearDepth,m=c.autoClearStencil,_=t.background;c.autoClear=!0,c.autoClearColor=!0,c.autoClearDepth=!0,c.autoClearStencil=!0,_===null&&(t.background=c.getClearColor(u0));let g=new Rs(n,s,h);return g.position.copy(o),g.update(c,t),c.autoClear=u,c.autoClearColor=f,c.autoClearDepth=d,c.autoClearStencil=m,t.background=_,e>0&&(h.texture.mipmapsAutoUpdate=!0,this._blur(l,e)),this._applyPMREM(l),l}fromEquirectangular(t,e=null){return this._fromTexture(t,e)}fromCubemap(t,e=null){return this._fromTexture(t,e)}compileCubemapShader(){this._cubemapMaterial===null&&(this._cubemapMaterial=Ku(),this._compileMaterial(this._cubemapMaterial))}compileEquirectangularShader(){this._equirectMaterial===null&&(this._equirectMaterial=Ju(),this._compileMaterial(this._equirectMaterial))}dispose(){this._sourceTarget!==null&&this._sourceTarget.dispose(),this._cubemapMaterial!==null&&this._cubemapMaterial.dispose(),this._equirectMaterial!==null&&this._equirectMaterial.dispose(),this._blurMaterial!==null&&this._blurMaterial.dispose(),this._ggxMaterial!==null&&this._ggxMaterial.dispose(),this._integrationMaterial!==null&&this._integrationMaterial.dispose(),this._boxMesh.geometry.dispose()}static lodToRoughness(t,e){return e>0?1-Math.sqrt(1-t/e):0}_setSize(t){this._cubeSize=Math.max(qu,El(t))}_fromTexture(t,e){t.mapping===Ki||t.mapping===Ns?this._setSize(t.image.length===0?qu:t.image[0].width||t.image[0].image.width):this._setSize(t.image.width/4);let n=e||this._allocateTarget();return this._textureToCubemap(t),this._applyPMREM(n),n}_allocateTarget(){let t=this._cubeSize,e=Zu(t,!1,!1),n=Math.log2(t)-o0;for(let s=0;s<=n;s++)e.texture.mipmaps.push({width:t>>s,height:t>>s});return e.texture.name="PMREM",e.texture.isPMREMTexture=!0,e}_getSourceTarget(t=!1){let e=this._cubeSize,n=this._sourceTarget;return(n===null||n.width!==e||t&&n.depthBuffer===!1)&&(n!==null&&n.dispose(),this._sourceTarget=Zu(e,!0,t)),this._sourceTarget}_compileMaterial(t){this._boxMesh.material=t,this._renderer.compile(this._boxMesh,this._cubeCamera.children[0])}_renderCube(t,e,n){let s=this._boxMesh,r=this._cubeCamera;s.material=n,r.renderTarget=t,r.activeMipmapLevel=e;let a=t.width>>e;t.viewport.set(0,0,a,a),r.update(this._renderer,s),t.viewport.set(0,0,t.width,t.height)}_textureToCubemap(t){let e;t.mapping===Ki||t.mapping===Ns?(this._cubemapMaterial===null&&(this._cubemapMaterial=Ku()),e=this._cubemapMaterial,e.uniforms.flipEnvMap.value=t.isRenderTargetTexture===!1?-1:1):(this._equirectMaterial===null&&(this._equirectMaterial=Ju()),e=this._equirectMaterial),e.uniforms.envMap.value=t,this._renderCube(this._getSourceTarget(),0,e)}_applyPMREM(t){this._ggxMaterial===null&&(this._ggxMaterial=d0(),this._integrationMaterial=f0());let e=this._cubeSize,n=t.texture.mipmaps.length-1,s=this._ggxMaterial.uniforms;s.envMap.value=this._sourceTarget.texture;let r=this._integrationMaterial.uniforms;r.envMap.value=this._sourceTarget.texture,r.sourceLod.value=Math.log2(e/xd);for(let a=0;a<=n;a++){let o=i.lodToRoughness(a,n);if(a>n-l0)r.roughness.value=o,this._renderCube(t,a,this._integrationMaterial);else{let c=o>0?Math.log2(e)+.5*Math.log2(6/(gd*Math.pow(o,4)))+.5:0;s.roughness.value=o,s.lodBias.value=c,this._renderCube(t,a,this._ggxMaterial)}}}_blur(t,e){this._blurMaterial===null&&(this._blurMaterial=p0());let n=this._blurMaterial,s=n.uniforms,r=this._sourceTarget;s.sigma.value=Math.min(e,Math.PI)/Math.SQRT2,s.envMap.value=r.texture,this._renderCube(t,0,n),s.envMap.value=t.texture,this._renderCube(r,0,n)}};function Zu(i,t,e){return new Or(i,{minFilter:li,generateMipmaps:t,type:On,colorSpace:Ks,depthBuffer:e})}function Br(i,t,e){return new Tn({name:i,uniforms:t,vertexShader:Zt.cube_vert,fragmentShader:e,side:Ce,blending:Zi,depthTest:!1,depthWrite:!1})}function d0(){return Br("PMREMGGXConvolution",{envMap:{value:null},roughness:{value:0},lodBias:{value:0}},`

		#define GGX_SAMPLES ${gd}u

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
	`)}function f0(){return Br("PMREMGGXIntegration",{envMap:{value:null},roughness:{value:0},sourceLod:{value:0},sourceSize:{value:xd}},`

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
	`)}function p0(){return Br("PMREMSphericalGaussianBlur",{envMap:{value:null},sigma:{value:0}},`

		#define SAMPLES ${c0}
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
	`)}function Ju(){return Br("PMREMEquirectangularToCubemap",{envMap:{value:null}},`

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
	`)}function Ku(){return Br("PMREMCubemapToCubemap",{envMap:{value:null},flipEnvMap:{value:-1}},`

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float flipEnvMap;

		void main() {

			gl_FragColor = vec4( textureCube( envMap, vec3( flipEnvMap * vWorldDirection.x, vWorldDirection.yz ) ).rgb, 1.0 );

		}
	`)}function m0(i){let t=new WeakMap,e=new WeakMap,n=null;function s(f,d=!1){return f==null?null:d?a(f):r(f)}function r(f){if(f&&f.isTexture){let d=f.mapping;if(d===$a||d===ja)if(t.has(f)){let m=t.get(f).texture;return o(m,f.mapping)}else{let m=f.image;if(m&&m.height>0){let _=new Or(m.height);return _.fromEquirectangularTexture(i,f),t.set(f,_),f.addEventListener("dispose",l),o(_.texture,f.mapping)}else return null}}return f}function a(f){if(f&&f.isTexture&&f.isPMREMTexture!==!0){let d=f.mapping,m=d===$a||d===ja,_=d===Ki||d===Ns;if(m||_){let g=e.get(f),p=g!==void 0?g.texture.pmremVersion:0;if(f.isRenderTargetTexture&&f.pmremVersion!==p)return n===null&&(n=new Fs(i)),g=m?n.fromEquirectangular(f,g):n.fromCubemap(f,g),g.texture.pmremVersion=f.pmremVersion,e.set(f,g),g.texture;if(g!==void 0)return g.texture;{let y=f.image;return m&&y&&y.height>0||_&&y&&c(y)?(n===null&&(n=new Fs(i)),g=m?n.fromEquirectangular(f):n.fromCubemap(f),g.texture.pmremVersion=f.pmremVersion,e.set(f,g),f.addEventListener("dispose",h),g.texture):null}}}return f}function o(f,d){return d===$a?f.mapping=Ki:d===ja&&(f.mapping=Ns),f}function c(f){let d=0,m=6;for(let _=0;_<m;_++)f[_]!==void 0&&d++;return d===m}function l(f){let d=f.target;d.removeEventListener("dispose",l);let m=t.get(d);m!==void 0&&(t.delete(d),m.dispose())}function h(f){let d=f.target;d.removeEventListener("dispose",h);let m=e.get(d);m!==void 0&&(e.delete(d),m.dispose())}function u(){t=new WeakMap,e=new WeakMap,n!==null&&(n.dispose(),n=null)}return{get:s,dispose:u}}function g0(i){let t={};function e(n){if(t[n]!==void 0)return t[n];let s=i.getExtension(n);return t[n]=s,s}return{has:function(n){return e(n)!==null},init:function(){e("EXT_color_buffer_float"),e("WEBGL_clip_cull_distance"),e("OES_texture_float_linear"),e("EXT_color_buffer_half_float"),e("WEBGL_multisampled_render_to_texture"),e("WEBGL_render_shared_exponent")},get:function(n){let s=e(n);return s===null&&qs("WebGLRenderer: "+n+" extension not supported."),s}}}function x0(i,t,e,n){let s={},r=new WeakMap,a=new FinalizationRegistry(m=>delete s[m]);function o(m){c(m.target)}function c(m){m.index!==null&&t.remove(m.index);for(let g in m.attributes)t.remove(m.attributes[g]);m.removeEventListener("dispose",o),delete s[m.id],a.unregister(m);let _=r.get(m);_&&(t.remove(_),r.delete(m)),n.releaseStatesOfGeometry(m),m.isInstancedBufferGeometry===!0&&delete m._maxInstanceCount,e.memory.geometries--}function l(m,_){return s[_.id]!==void 0||(_.addEventListener("dispose",o),s[_.id]=new WeakRef(_),a.register(_,_.id,_),e.memory.geometries++),_}function h(m){let _=m.attributes;for(let g in _)t.update(_[g],i.ARRAY_BUFFER)}function u(m){let _=m.index,g=m.attributes.position,p=0;if(g===void 0)return;let y=_!==null?_.array.length:g.array.length/3-1,A=g.count>=65535?nr:er,w=new A(Math.ceil(y/3)*6,1),E=w.array;if(_!==null){let v=_.array;p=_.version;for(let M=0,D=0;M<y;M+=3){let C=v[M+0],I=v[M+1],L=v[M+2];E[D++]=C,E[D++]=I,E[D++]=I,E[D++]=L,E[D++]=L,E[D++]=C}}else{p=g.version;for(let v=0,M=0;v<y;v+=3){let D=v+0,C=v+1,I=v+2;E[M++]=D,E[M++]=C,E[M++]=C,E[M++]=I,E[M++]=I,E[M++]=D}}w.version=p;let T=r.get(m);T&&t.remove(T),r.set(m,w)}function f(m){let _=r.get(m);if(_){let g=m.index;g!==null&&_.version<g.version&&u(m)}else u(m);return r.get(m)}function d(){for(let m in s){let _=s[m].deref();_!==void 0&&c(_)}}return{get:l,update:h,getWireframeAttribute:f,dispose:d}}function v0(i,t,e){let n;function s(u){n=u}let r,a;function o(u){r=u.type,a=u.bytesPerElement}function c(u,f){i.drawElements(n,f,r,u*a),e.update(f,n,1)}function l(u,f,d){d!==0&&(i.drawElementsInstanced(n,f,r,u*a,d),e.update(f,n,d))}function h(u,f,d){if(d===0)return;t.get("WEBGL_multi_draw").multiDrawElementsWEBGL(n,f,0,r,u,0,d);let _=0;for(let g=0;g<d;g++)_+=f[g];e.update(_,n,1)}this.setMode=s,this.setIndex=o,this.render=c,this.renderInstances=l,this.renderMultiDraw=h}function _0(i){let t={geometries:0,textures:0},e={frame:0,calls:0,triangles:0,points:0,lines:0};function n(r,a,o){switch(e.calls++,a){case i.TRIANGLES:e.triangles+=o*(r/3);break;case i.LINES:e.lines+=o*(r/2);break;case i.LINE_STRIP:e.lines+=o*(r-1);break;case i.LINE_LOOP:e.lines+=o*r;break;case i.POINTS:e.points+=o*r;break;default:Ht("WebGLInfo: Unknown draw mode:",a);break}}function s(){e.calls=0,e.triangles=0,e.points=0,e.lines=0}return{memory:t,render:e,programs:null,autoReset:!0,reset:s,update:n}}function y0(i,t,e){let n=new WeakMap,s=new re;function r(a,o,c){let l=a.morphTargetInfluences,h=o.morphAttributes.position||o.morphAttributes.normal||o.morphAttributes.color,u=h!==void 0?h.length:0,f=n.get(o);if(f===void 0||f.count!==u){let D=function(){v.dispose(),n.delete(o),o.removeEventListener("dispose",D)};f!==void 0&&f.texture.dispose();let d=o.morphAttributes.position!==void 0,m=o.morphAttributes.normal!==void 0,_=o.morphAttributes.color!==void 0,g=o.morphAttributes.position||[],p=o.morphAttributes.normal||[],y=o.morphAttributes.color||[],A=0;d===!0&&(A=1),m===!0&&(A=2),_===!0&&(A=3);let w=o.attributes.position.count*A,E=1;w>t.maxTextureSize&&(E=Math.ceil(w/t.maxTextureSize),w=t.maxTextureSize);let T=new Float32Array(w*E*4*u),v=new tr(T,w,E,u);v.type=An,v.needsUpdate=!0;let M=A*4;for(let C=0;C<u;C++){let I=g[C],L=p[C],H=y[C],P=w*E*4*C;for(let V=0;V<I.count;V++){let G=V*M;d===!0&&(s.fromBufferAttribute(I,V),T[P+G+0]=s.x,T[P+G+1]=s.y,T[P+G+2]=s.z,T[P+G+3]=0),m===!0&&(s.fromBufferAttribute(L,V),T[P+G+4]=s.x,T[P+G+5]=s.y,T[P+G+6]=s.z,T[P+G+7]=0),_===!0&&(s.fromBufferAttribute(H,V),T[P+G+8]=s.x,T[P+G+9]=s.y,T[P+G+10]=s.z,T[P+G+11]=H.itemSize===4?s.w:1)}}f={count:u,texture:v,size:new Ut(w,E)},n.set(o,f),o.addEventListener("dispose",D)}if(a.isInstancedMesh===!0&&a.morphTexture!==null)c.getUniforms().setValue(i,"morphTexture",a.morphTexture,e);else{let d=0;for(let _=0;_<l.length;_++)d+=l[_];let m=o.morphTargetsRelative?1:1-d;c.getUniforms().setValue(i,"morphTargetBaseInfluence",m),c.getUniforms().setValue(i,"morphTargetInfluences",l)}c.getUniforms().setValue(i,"morphTargetsTexture",f.texture,e),c.getUniforms().setValue(i,"morphTargetsTextureSize",f.size)}return{update:r}}function b0(i,t,e,n,s){let r=new WeakMap;function a(l){let h=s.render.frame,u=l.geometry,f=t.get(l,u);if(r.get(f)!==h&&(t.update(f),r.set(f,h)),l.isInstancedMesh&&(l.hasEventListener("dispose",c)===!1&&l.addEventListener("dispose",c),r.get(l)!==h&&(e.update(l.instanceMatrix,i.ARRAY_BUFFER),l.instanceColor!==null&&e.update(l.instanceColor,i.ARRAY_BUFFER),r.set(l,h))),l.isSkinnedMesh){let d=l.skeleton;r.get(d)!==h&&(d.update(),r.set(d,h))}return f}function o(){r=new WeakMap}function c(l){let h=l.target;h.removeEventListener("dispose",c),n.releaseStatesOfObject(h),e.remove(h.instanceMatrix),h.instanceColor!==null&&e.remove(h.instanceColor)}return{update:a,dispose:o}}var M0={[il]:"LINEAR_TONE_MAPPING",[sl]:"REINHARD_TONE_MAPPING",[rl]:"CINEON_TONE_MAPPING",[wr]:"ACES_FILMIC_TONE_MAPPING",[ol]:"AGX_TONE_MAPPING",[cl]:"NEUTRAL_TONE_MAPPING",[al]:"CUSTOM_TONE_MAPPING"};function S0(i,t,e,n,s,r){let a=new vn(t,e,{type:i,depthBuffer:s,stencilBuffer:r,samples:n?4:0,storeMultisampledDepthBuffer:!1,storeMultisampledStencilBuffer:!1,resolveDepthBuffer:!1,resolveStencilBuffer:!1}),o=null,c=null,l=null,h=new xe;h.setAttribute("position",new ne([-1,3,0,-1,-1,0,3,-1,0],3)),h.setAttribute("uv",new ne([0,2,0,0,2,0],2));let u=new Fa({uniforms:{tDiffuse:{value:null}},vertexShader:`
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
			}`,depthTest:!1,depthWrite:!1}),f=new wt(h,u),d=new xr(-1,1,1,-1,0,1),m=null,_=null,g=!1,p,y=null,A=[],w=!1;this.setSize=function(E,T){a.setSize(E,T),o!==null&&o.setSize(E,T),c!==null&&c.setSize(E,T);for(let v=0;v<A.length;v++){let M=A[v];M.setSize&&M.setSize(E,T)}},this.setEffects=function(E){A=E,w=A.length>0&&A[0].isRenderPass===!0;let T=a.width,v=a.height;A.length>0&&o===null&&(o=new vn(T,v,{type:On,depthBuffer:!1,stencilBuffer:!1}),c=new vn(T,v,{type:On,depthBuffer:!1,stencilBuffer:!1}));let M=s===!0&&A.some(D=>D.needsDepthTexture===!0);M!==(a.depthTexture!==null)&&(M===!0&&l===null&&(l=new ci(T,v),r===!0&&(l.format=hi,l.type=$i)),a.dispose(),a.depthTexture=M?l:null,a.resolveDepthBuffer=M,a.storeMultisampledDepthBuffer=M);for(let D=0;D<A.length;D++){let C=A[D];C.setSize&&C.setSize(T,v),M&&C.needsDepthTexture===!0&&C.setDepthTexture&&C.setDepthTexture(l)}},this.begin=function(E,T){if(g||E.toneMapping===Xn&&A.length===0)return!1;if(y=T,T!==null){let v=T.width,M=T.height;(a.width!==v||a.height!==M)&&this.setSize(v,M)}return w===!1&&E.setRenderTarget(a),p=E.toneMapping,E.toneMapping=Xn,!0},this.hasRenderPass=function(){return w},this.end=function(E,T){E.toneMapping=p,g=!0;let v=a,M=o;for(let D=0;D<A.length;D++){let C=A[D];C.enabled!==!1&&(C.render(E,M,v,T),C.needsSwap!==!1&&(v=M,M=M===o?c:o))}if(m!==E.outputColorSpace||_!==E.toneMapping){m=E.outputColorSpace,_=E.toneMapping,u.defines={},Qt.getTransfer(m)===ue&&(u.defines.SRGB_TRANSFER="");let D=M0[_];D&&(u.defines[D]=""),u.needsUpdate=!0}u.uniforms.tDiffuse.value=v.texture,E.setRenderTarget(y),E.render(f,d),y=null,g=!1},this.isCompositing=function(){return g},this.dispose=function(){a.dispose(),o!==null&&o.dispose(),c!==null&&c.dispose(),h.dispose(),u.dispose()}}var vd=new dn,_d=new ci(1,1),yd=new ar(1),bd=new tr,Md=new Pa,Sd=new rr,$u=[],ju=[],Qu=new Float32Array(16),td=new Float32Array(9),ed=new Float32Array(4);function Os(i,t,e){let n=i[0];if(n<=0||n>0)return i;let s=t*e,r=$u[s];if(r===void 0&&(r=new Float32Array(s),$u[s]=r),t!==0){n.toArray(r,0);for(let a=1,o=0;a!==t;++a)o+=e,i[a].toArray(r,o)}return r}function Oe(i,t){if(i.length!==t.length)return!1;for(let e=0,n=i.length;e<n;e++)if(i[e]!==t[e])return!1;return!0}function Be(i,t){for(let e=0,n=t.length;e<n;e++)i[e]=t[e]}function Vo(i,t){let e=ju[t];e===void 0&&(e=new Int32Array(t),ju[t]=e);for(let n=0;n!==t;++n)e[n]=i.allocateTextureUnit();return e}function w0(i,t){let e=this.cache;e[0]!==t&&(i.uniform1f(this.addr,t),e[0]=t)}function E0(i,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y)&&(i.uniform2f(this.addr,t.x,t.y),e[0]=t.x,e[1]=t.y);else{if(Oe(e,t))return;i.uniform2fv(this.addr,t),Be(e,t)}}function T0(i,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z)&&(i.uniform3f(this.addr,t.x,t.y,t.z),e[0]=t.x,e[1]=t.y,e[2]=t.z);else if(t.r!==void 0)(e[0]!==t.r||e[1]!==t.g||e[2]!==t.b)&&(i.uniform3f(this.addr,t.r,t.g,t.b),e[0]=t.r,e[1]=t.g,e[2]=t.b);else{if(Oe(e,t))return;i.uniform3fv(this.addr,t),Be(e,t)}}function A0(i,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z||e[3]!==t.w)&&(i.uniform4f(this.addr,t.x,t.y,t.z,t.w),e[0]=t.x,e[1]=t.y,e[2]=t.z,e[3]=t.w);else{if(Oe(e,t))return;i.uniform4fv(this.addr,t),Be(e,t)}}function R0(i,t){let e=this.cache,n=t.elements;if(n===void 0){if(Oe(e,t))return;i.uniformMatrix2fv(this.addr,!1,t),Be(e,t)}else{if(Oe(e,n))return;ed.set(n),i.uniformMatrix2fv(this.addr,!1,ed),Be(e,n)}}function C0(i,t){let e=this.cache,n=t.elements;if(n===void 0){if(Oe(e,t))return;i.uniformMatrix3fv(this.addr,!1,t),Be(e,t)}else{if(Oe(e,n))return;td.set(n),i.uniformMatrix3fv(this.addr,!1,td),Be(e,n)}}function P0(i,t){let e=this.cache,n=t.elements;if(n===void 0){if(Oe(e,t))return;i.uniformMatrix4fv(this.addr,!1,t),Be(e,t)}else{if(Oe(e,n))return;Qu.set(n),i.uniformMatrix4fv(this.addr,!1,Qu),Be(e,n)}}function I0(i,t){let e=this.cache;e[0]!==t&&(i.uniform1i(this.addr,t),e[0]=t)}function N0(i,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y)&&(i.uniform2i(this.addr,t.x,t.y),e[0]=t.x,e[1]=t.y);else{if(Oe(e,t))return;i.uniform2iv(this.addr,t),Be(e,t)}}function L0(i,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z)&&(i.uniform3i(this.addr,t.x,t.y,t.z),e[0]=t.x,e[1]=t.y,e[2]=t.z);else{if(Oe(e,t))return;i.uniform3iv(this.addr,t),Be(e,t)}}function D0(i,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z||e[3]!==t.w)&&(i.uniform4i(this.addr,t.x,t.y,t.z,t.w),e[0]=t.x,e[1]=t.y,e[2]=t.z,e[3]=t.w);else{if(Oe(e,t))return;i.uniform4iv(this.addr,t),Be(e,t)}}function U0(i,t){let e=this.cache;e[0]!==t&&(i.uniform1ui(this.addr,t),e[0]=t)}function F0(i,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y)&&(i.uniform2ui(this.addr,t.x,t.y),e[0]=t.x,e[1]=t.y);else{if(Oe(e,t))return;i.uniform2uiv(this.addr,t),Be(e,t)}}function O0(i,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z)&&(i.uniform3ui(this.addr,t.x,t.y,t.z),e[0]=t.x,e[1]=t.y,e[2]=t.z);else{if(Oe(e,t))return;i.uniform3uiv(this.addr,t),Be(e,t)}}function B0(i,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z||e[3]!==t.w)&&(i.uniform4ui(this.addr,t.x,t.y,t.z,t.w),e[0]=t.x,e[1]=t.y,e[2]=t.z,e[3]=t.w);else{if(Oe(e,t))return;i.uniform4uiv(this.addr,t),Be(e,t)}}function Go(i){return i.version===0&&(i.compareFunction=bl,i.needsUpdate=!0),i}function k0(i,t,e){let n=this.cache,s=e.allocateTextureUnit();n[0]!==s&&(i.uniform1i(this.addr,s),n[0]=s);let r;this.type===i.SAMPLER_2D_SHADOW?r=Go(_d):r=vd,e.setTexture2D(t||r,s)}function z0(i,t,e){let n=this.cache,s=e.allocateTextureUnit();n[0]!==s&&(i.uniform1i(this.addr,s),n[0]=s),e.setTexture3D(t||Md,s)}function H0(i,t,e){let n=this.cache,s=e.allocateTextureUnit();n[0]!==s&&(i.uniform1i(this.addr,s),n[0]=s);let r;this.type===i.SAMPLER_CUBE_SHADOW?r=Go(yd):r=Sd,e.setTextureCube(t||r,s)}function V0(i,t,e){let n=this.cache,s=e.allocateTextureUnit();n[0]!==s&&(i.uniform1i(this.addr,s),n[0]=s),e.setTexture2DArray(t||bd,s)}function G0(i){switch(i){case 5126:return w0;case 35664:return E0;case 35665:return T0;case 35666:return A0;case 35674:return R0;case 35675:return C0;case 35676:return P0;case 5124:case 35670:return I0;case 35667:case 35671:return N0;case 35668:case 35672:return L0;case 35669:case 35673:return D0;case 5125:return U0;case 36294:return F0;case 36295:return O0;case 36296:return B0;case 35678:case 36198:case 36298:case 36306:case 35682:return k0;case 35679:case 36299:case 36307:return z0;case 35680:case 36300:case 36308:case 36293:return H0;case 36289:case 36303:case 36311:case 36292:return V0}}function W0(i,t){i.uniform1fv(this.addr,t)}function X0(i,t){let e=Os(t,this.size,2);i.uniform2fv(this.addr,e)}function Y0(i,t){let e=Os(t,this.size,3);i.uniform3fv(this.addr,e)}function q0(i,t){let e=Os(t,this.size,4);i.uniform4fv(this.addr,e)}function Z0(i,t){let e=Os(t,this.size,4);i.uniformMatrix2fv(this.addr,!1,e)}function J0(i,t){let e=Os(t,this.size,9);i.uniformMatrix3fv(this.addr,!1,e)}function K0(i,t){let e=Os(t,this.size,16);i.uniformMatrix4fv(this.addr,!1,e)}function $0(i,t){i.uniform1iv(this.addr,t)}function j0(i,t){i.uniform2iv(this.addr,t)}function Q0(i,t){i.uniform3iv(this.addr,t)}function tx(i,t){i.uniform4iv(this.addr,t)}function ex(i,t){i.uniform1uiv(this.addr,t)}function nx(i,t){i.uniform2uiv(this.addr,t)}function ix(i,t){i.uniform3uiv(this.addr,t)}function sx(i,t){i.uniform4uiv(this.addr,t)}function rx(i,t,e){let n=this.cache,s=t.length,r=Vo(e,s);Oe(n,r)||(i.uniform1iv(this.addr,r),Be(n,r));let a;this.type===i.SAMPLER_2D_SHADOW?a=Go(_d):a=vd;for(let o=0;o!==s;++o)e.setTexture2D(t[o]||a,r[o])}function ax(i,t,e){let n=this.cache,s=t.length,r=Vo(e,s);Oe(n,r)||(i.uniform1iv(this.addr,r),Be(n,r));for(let a=0;a!==s;++a)e.setTexture3D(t[a]||Md,r[a])}function ox(i,t,e){let n=this.cache,s=t.length,r=Vo(e,s);Oe(n,r)||(i.uniform1iv(this.addr,r),Be(n,r));let a;this.type===i.SAMPLER_CUBE_SHADOW?a=Go(yd):a=Sd;for(let o=0;o!==s;++o)e.setTextureCube(t[o]||a,r[o])}function cx(i,t,e){let n=this.cache,s=t.length,r=Vo(e,s);Oe(n,r)||(i.uniform1iv(this.addr,r),Be(n,r));for(let a=0;a!==s;++a)e.setTexture2DArray(t[a]||bd,r[a])}function lx(i){switch(i){case 5126:return W0;case 35664:return X0;case 35665:return Y0;case 35666:return q0;case 35674:return Z0;case 35675:return J0;case 35676:return K0;case 5124:case 35670:return $0;case 35667:case 35671:return j0;case 35668:case 35672:return Q0;case 35669:case 35673:return tx;case 5125:return ex;case 36294:return nx;case 36295:return ix;case 36296:return sx;case 35678:case 36198:case 36298:case 36306:case 35682:return rx;case 35679:case 36299:case 36307:return ax;case 35680:case 36300:case 36308:case 36293:return ox;case 36289:case 36303:case 36311:case 36292:return cx}}var Dl=class{constructor(t,e,n){this.id=t,this.addr=n,this.cache=[],this.type=e.type,this.setValue=G0(e.type)}},Ul=class{constructor(t,e,n){this.id=t,this.addr=n,this.cache=[],this.type=e.type,this.size=e.size,this.setValue=lx(e.type)}},Fl=class{constructor(t){this.id=t,this.seq=[],this.map={}}setValue(t,e,n){let s=this.seq;for(let r=0,a=s.length;r!==a;++r){let o=s[r];o.setValue(t,e[o.id],n)}}},Nl=/(\w+)(\])?(\[|\.)?/g;function nd(i,t){i.seq.push(t),i.map[t.id]=t}function hx(i,t,e){let n=i.name,s=n.length;for(Nl.lastIndex=0;;){let r=Nl.exec(n),a=Nl.lastIndex,o=r[1],c=r[2]==="]",l=r[3];if(c&&(o=o|0),l===void 0||l==="["&&a+2===s){nd(e,l===void 0?new Dl(o,i,t):new Ul(o,i,t));break}else{let u=e.map[o];u===void 0&&(u=new Fl(o),nd(e,u)),e=u}}}var Us=class{constructor(t,e){this.seq=[],this.map={};let n=t.getProgramParameter(e,t.ACTIVE_UNIFORMS);for(let a=0;a<n;++a){let o=t.getActiveUniform(e,a),c=t.getUniformLocation(e,o.name);hx(o,c,this)}let s=[],r=[];for(let a of this.seq)a.type===t.SAMPLER_2D_SHADOW||a.type===t.SAMPLER_CUBE_SHADOW||a.type===t.SAMPLER_2D_ARRAY_SHADOW?s.push(a):r.push(a);s.length>0&&(this.seq=s.concat(r))}setValue(t,e,n,s){let r=this.map[e];r!==void 0&&r.setValue(t,n,s)}setOptional(t,e,n){let s=e[n];s!==void 0&&this.setValue(t,n,s)}static upload(t,e,n,s){for(let r=0,a=e.length;r!==a;++r){let o=e[r],c=n[o.id];c.needsUpdate!==!1&&o.setValue(t,c.value,s)}}static seqWithValue(t,e){let n=[];for(let s=0,r=t.length;s!==r;++s){let a=t[s];a.id in e&&n.push(a)}return n}};function id(i,t,e){let n=i.createShader(t);return i.shaderSource(n,e),i.compileShader(n),n}var ux=37297,dx=0;function fx(i,t){let e=i.split(`
`),n=[],s=Math.max(t-6,0),r=Math.min(t+6,e.length);for(let a=s;a<r;a++){let o=a+1;n.push(`${o===t?">":" "} ${o}: ${e[a]}`)}return n.join(`
`)}var sd=new Vt;function px(i){Qt._getMatrix(sd,Qt.workingColorSpace,i);let t=`mat3( ${sd.elements.map(e=>e.toFixed(4))} )`;switch(Qt.getTransfer(i)){case $s:return[t,"LinearTransferOETF"];case ue:return[t,"sRGBTransferOETF"];default:return Ft("WebGLProgram: Unsupported color space: ",i),[t,"LinearTransferOETF"]}}function rd(i,t,e){let n=i.getShaderParameter(t,i.COMPILE_STATUS),r=(i.getShaderInfoLog(t)||"").trim();if(n&&r==="")return"";let a=/ERROR: 0:(\d+)/.exec(r);if(a){let o=parseInt(a[1]);return e.toUpperCase()+`

`+r+`

`+fx(i.getShaderSource(t),o)}else return r}function mx(i,t){let e=px(t);return[`vec4 ${i}( vec4 value ) {`,`	return ${e[1]}( vec4( ${e[0]} * value.rgb, value.a ) );`,"}"].join(`
`)}var gx={[il]:"Linear",[sl]:"Reinhard",[rl]:"Cineon",[wr]:"ACESFilmic",[ol]:"AgX",[cl]:"Neutral",[al]:"Custom"};function xx(i,t){let e=gx[t];return e===void 0?(Ft("WebGLProgram: Unsupported toneMapping:",t),"vec3 "+i+"( vec3 color ) { return LinearToneMapping( color ); }"):"vec3 "+i+"( vec3 color ) { return "+e+"ToneMapping( color ); }"}var zo=new U;function vx(){Qt.getLuminanceCoefficients(zo);let i=zo.x.toFixed(4),t=zo.y.toFixed(4),e=zo.z.toFixed(4);return["float luminance( const in vec3 rgb ) {",`	const vec3 weights = vec3( ${i}, ${t}, ${e} );`,"	return dot( weights, rgb );","}"].join(`
`)}function _x(i){return[i.extensionClipCullDistance?"#extension GL_ANGLE_clip_cull_distance : require":"",i.extensionMultiDraw?"#extension GL_ANGLE_multi_draw : require":""].filter(Fr).join(`
`)}function yx(i){let t=[];for(let e in i){let n=i[e];n!==!1&&t.push("#define "+e+" "+n)}return t.join(`
`)}function bx(i,t){let e={},n=i.getProgramParameter(t,i.ACTIVE_ATTRIBUTES);for(let s=0;s<n;s++){let r=i.getActiveAttrib(t,s),a=r.name,o=1;r.type===i.FLOAT_MAT2&&(o=2),r.type===i.FLOAT_MAT3&&(o=3),r.type===i.FLOAT_MAT4&&(o=4),e[a]={type:r.type,location:i.getAttribLocation(t,a),locationSize:o}}return e}function Fr(i){return i!==""}function ad(i,t){let e=t.numSpotLightShadows+t.numSpotLightMaps-t.numSpotLightShadowsWithMaps;return i.replace(/NUM_SUN_LIGHTS/g,t.numSunLights).replace(/NUM_DIR_LIGHTS/g,t.numDirLights).replace(/NUM_SPOT_LIGHTS/g,t.numSpotLights).replace(/NUM_SPOT_LIGHT_MAPS/g,t.numSpotLightMaps).replace(/NUM_SPOT_LIGHT_COORDS/g,e).replace(/NUM_RECT_AREA_LIGHTS/g,t.numRectAreaLights).replace(/NUM_POINT_LIGHTS/g,t.numPointLights).replace(/NUM_HEMI_LIGHTS/g,t.numHemiLights).replace(/NUM_SUN_LIGHT_SHADOWS/g,t.numSunLightShadows).replace(/NUM_DIR_LIGHT_SHADOWS/g,t.numDirLightShadows).replace(/NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS/g,t.numSpotLightShadowsWithMaps).replace(/NUM_SPOT_LIGHT_SHADOWS/g,t.numSpotLightShadows).replace(/NUM_POINT_LIGHT_SHADOWS/g,t.numPointLightShadows).replace(/NUM_LIGHT_PROBE_GRIDS/g,t.numLightProbeGrids)}function od(i,t){return i.replace(/NUM_CLIPPING_PLANES/g,t.numClippingPlanes).replace(/UNION_CLIPPING_PLANES/g,t.numClippingPlanes-t.numClipIntersection)}var Mx=/^[ \t]*#include +<([\w\d./]+)>/gm;function Ol(i){return i.replace(Mx,Sx)}function Sx(i,t){let e=Zt[t];if(e===void 0)throw new Error("THREE.WebGLProgram: Can not resolve #include <"+t+">");return Ol(e)}var wx=/#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g;function cd(i){return i.replace(wx,Ex)}function Ex(i,t,e,n){let s="";for(let r=parseInt(t);r<parseInt(e);r++)s+=n.replace(/\[\s*i\s*\]/g,"[ "+r+" ]").replace(/UNROLLED_LOOP_INDEX/g,r);return s}function ld(i){let t=`precision ${i.precision} float;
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
#define LOW_PRECISION`),t}var Tx={[qi]:"SHADOWMAP_TYPE_PCF",[Ps]:"SHADOWMAP_TYPE_VSM"};function Ax(i){return Tx[i.shadowMapType]||"SHADOWMAP_TYPE_BASIC"}var Rx={[Ns]:"ENVMAP_MODE_REFRACTION"};function Cx(i){return i.envMap===!1?"ENVMAP_MODE_REFLECTION":Rx[i.envMapMode]||"ENVMAP_MODE_REFLECTION"}var Px={[Ka]:"ENVMAP_BLENDING_MULTIPLY",[Pu]:"ENVMAP_BLENDING_MIX",[Iu]:"ENVMAP_BLENDING_ADD"};function Ix(i){return i.envMap===!1?"ENVMAP_BLENDING_NONE":Px[i.combine]||"ENVMAP_BLENDING_NONE"}function Nx(i,t,e,n){let s=i.getContext(),r=e.defines,a=e.vertexShader,o=e.fragmentShader,c=Ax(e),l=e.envMapPMREM===!0?"ENVMAP_TYPE_PMREM":"ENVMAP_TYPE_CUBE",h=Cx(e),u=Ix(e),f=_x(e),d=yx(r),m=s.createProgram(),_,g,p=e.glslVersion?"#version "+e.glslVersion+`
`:"";e.isRawShaderMaterial?(_=["#define SHADER_TYPE "+e.shaderType,"#define SHADER_NAME "+e.shaderName,d].filter(Fr).join(`
`),_.length>0&&(_+=`
`),g=["#define SHADER_TYPE "+e.shaderType,"#define SHADER_NAME "+e.shaderName,d].filter(Fr).join(`
`),g.length>0&&(g+=`
`)):(_=[ld(e),"#define SHADER_TYPE "+e.shaderType,"#define SHADER_NAME "+e.shaderName,d,e.extensionClipCullDistance?"#define USE_CLIP_DISTANCE":"",e.batching?"#define USE_BATCHING":"",e.batchingColor?"#define USE_BATCHING_COLOR":"",e.instancing?"#define USE_INSTANCING":"",e.instancingColor?"#define USE_INSTANCING_COLOR":"",e.instancingMorph?"#define USE_INSTANCING_MORPH":"",e.useFog&&e.fog?"#define USE_FOG":"",e.useFog&&e.fogExp2?"#define FOG_EXP2":"",e.map?"#define USE_MAP":"",e.envMap?"#define USE_ENVMAP":"",e.envMap?"#define "+h:"",e.lightMap?"#define USE_LIGHTMAP":"",e.aoMap?"#define USE_AOMAP":"",e.bumpMap?"#define USE_BUMPMAP":"",e.normalMap?"#define USE_NORMALMAP":"",e.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",e.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",e.displacementMap?"#define USE_DISPLACEMENTMAP":"",e.emissiveMap?"#define USE_EMISSIVEMAP":"",e.anisotropy?"#define USE_ANISOTROPY":"",e.anisotropyMap?"#define USE_ANISOTROPYMAP":"",e.clearcoatMap?"#define USE_CLEARCOATMAP":"",e.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",e.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",e.diffuseRoughnessMap?"#define USE_DIFFUSE_ROUGHNESSMAP":"",e.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",e.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",e.specularMap?"#define USE_SPECULARMAP":"",e.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",e.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",e.roughnessMap?"#define USE_ROUGHNESSMAP":"",e.metalnessMap?"#define USE_METALNESSMAP":"",e.alphaMap?"#define USE_ALPHAMAP":"",e.alphaHash?"#define USE_ALPHAHASH":"",e.transmission?"#define USE_TRANSMISSION":"",e.transmissionMap?"#define USE_TRANSMISSIONMAP":"",e.thicknessMap?"#define USE_THICKNESSMAP":"",e.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",e.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",e.mapUv?"#define MAP_UV "+e.mapUv:"",e.alphaMapUv?"#define ALPHAMAP_UV "+e.alphaMapUv:"",e.lightMapUv?"#define LIGHTMAP_UV "+e.lightMapUv:"",e.aoMapUv?"#define AOMAP_UV "+e.aoMapUv:"",e.emissiveMapUv?"#define EMISSIVEMAP_UV "+e.emissiveMapUv:"",e.bumpMapUv?"#define BUMPMAP_UV "+e.bumpMapUv:"",e.normalMapUv?"#define NORMALMAP_UV "+e.normalMapUv:"",e.displacementMapUv?"#define DISPLACEMENTMAP_UV "+e.displacementMapUv:"",e.metalnessMapUv?"#define METALNESSMAP_UV "+e.metalnessMapUv:"",e.roughnessMapUv?"#define ROUGHNESSMAP_UV "+e.roughnessMapUv:"",e.anisotropyMapUv?"#define ANISOTROPYMAP_UV "+e.anisotropyMapUv:"",e.clearcoatMapUv?"#define CLEARCOATMAP_UV "+e.clearcoatMapUv:"",e.clearcoatNormalMapUv?"#define CLEARCOAT_NORMALMAP_UV "+e.clearcoatNormalMapUv:"",e.clearcoatRoughnessMapUv?"#define CLEARCOAT_ROUGHNESSMAP_UV "+e.clearcoatRoughnessMapUv:"",e.diffuseRoughnessMapUv?"#define DIFFUSE_ROUGHNESSMAP_UV "+e.diffuseRoughnessMapUv:"",e.iridescenceMapUv?"#define IRIDESCENCEMAP_UV "+e.iridescenceMapUv:"",e.iridescenceThicknessMapUv?"#define IRIDESCENCE_THICKNESSMAP_UV "+e.iridescenceThicknessMapUv:"",e.sheenColorMapUv?"#define SHEEN_COLORMAP_UV "+e.sheenColorMapUv:"",e.sheenRoughnessMapUv?"#define SHEEN_ROUGHNESSMAP_UV "+e.sheenRoughnessMapUv:"",e.specularMapUv?"#define SPECULARMAP_UV "+e.specularMapUv:"",e.specularColorMapUv?"#define SPECULAR_COLORMAP_UV "+e.specularColorMapUv:"",e.specularIntensityMapUv?"#define SPECULAR_INTENSITYMAP_UV "+e.specularIntensityMapUv:"",e.transmissionMapUv?"#define TRANSMISSIONMAP_UV "+e.transmissionMapUv:"",e.thicknessMapUv?"#define THICKNESSMAP_UV "+e.thicknessMapUv:"",e.vertexTangents&&e.flatShading===!1?"#define USE_TANGENT":"",e.vertexNormals?"#define HAS_NORMAL":"",e.vertexColors?"#define USE_COLOR":"",e.vertexAlphas?"#define USE_COLOR_ALPHA":"",e.vertexUv1s?"#define USE_UV1":"",e.vertexUv2s?"#define USE_UV2":"",e.vertexUv3s?"#define USE_UV3":"",e.pointsUvs?"#define USE_POINTS_UV":"",e.flatShading?"#define FLAT_SHADED":"",e.skinning?"#define USE_SKINNING":"",e.morphTargets?"#define USE_MORPHTARGETS":"",e.morphNormals&&e.flatShading===!1?"#define USE_MORPHNORMALS":"",e.morphColors?"#define USE_MORPHCOLORS":"",e.morphTargetsCount>0?"#define MORPHTARGETS_TEXTURE_STRIDE "+e.morphTextureStride:"",e.morphTargetsCount>0?"#define MORPHTARGETS_COUNT "+e.morphTargetsCount:"",e.doubleSided?"#define DOUBLE_SIDED":"",e.flipSided?"#define FLIP_SIDED":"",e.shadowMapEnabled?"#define USE_SHADOWMAP":"",e.shadowMapEnabled?"#define "+c:"",e.sizeAttenuation?"#define USE_SIZEATTENUATION":"",e.numLightProbes>0?"#define USE_LIGHT_PROBES":"",e.logarithmicDepthBuffer?"#define USE_LOGARITHMIC_DEPTH_BUFFER":"",e.reversedDepthBuffer?"#define USE_REVERSED_DEPTH_BUFFER":"","uniform mat4 modelMatrix;","uniform mat4 modelViewMatrix;","uniform mat4 projectionMatrix;","uniform mat4 viewMatrix;","uniform mat3 normalMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;","#ifdef USE_INSTANCING","	attribute mat4 instanceMatrix;","#endif","#ifdef USE_INSTANCING_COLOR","	attribute vec3 instanceColor;","#endif","#ifdef USE_INSTANCING_MORPH","	uniform sampler2D morphTexture;","#endif","attribute vec3 position;","attribute vec3 normal;","attribute vec2 uv;","#ifdef USE_UV1","	attribute vec2 uv1;","#endif","#ifdef USE_UV2","	attribute vec2 uv2;","#endif","#ifdef USE_UV3","	attribute vec2 uv3;","#endif","#ifdef USE_TANGENT","	attribute vec4 tangent;","#endif","#if defined( USE_COLOR_ALPHA )","	attribute vec4 color;","#elif defined( USE_COLOR )","	attribute vec3 color;","#endif","#ifdef USE_SKINNING","	attribute vec4 skinIndex;","	attribute vec4 skinWeight;","#endif",`
`].filter(Fr).join(`
`),g=[ld(e),"#define SHADER_TYPE "+e.shaderType,"#define SHADER_NAME "+e.shaderName,d,e.useFog&&e.fog?"#define USE_FOG":"",e.useFog&&e.fogExp2?"#define FOG_EXP2":"",e.alphaToCoverage?"#define ALPHA_TO_COVERAGE":"",e.map?"#define USE_MAP":"",e.matcap?"#define USE_MATCAP":"",e.envMap?"#define USE_ENVMAP":"",e.envMap?"#define "+l:"",e.envMap?"#define "+h:"",e.envMap?"#define "+u:"",e.envMapPMREM?"#define ENVMAP_MAX_LOD "+e.envMapMaxLod+".0":"",e.envMapPMREM?"#define ENVMAP_SIZE "+e.envMapSize+".0":"",e.lightMap?"#define USE_LIGHTMAP":"",e.aoMap?"#define USE_AOMAP":"",e.bumpMap?"#define USE_BUMPMAP":"",e.normalMap?"#define USE_NORMALMAP":"",e.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",e.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",e.packedNormalMap?"#define USE_PACKED_NORMALMAP":"",e.emissiveMap?"#define USE_EMISSIVEMAP":"",e.anisotropy?"#define USE_ANISOTROPY":"",e.anisotropyMap?"#define USE_ANISOTROPYMAP":"",e.clearcoat?"#define USE_CLEARCOAT":"",e.clearcoatMap?"#define USE_CLEARCOATMAP":"",e.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",e.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",e.diffuseRoughness?"#define USE_DIFFUSE_ROUGHNESS":"",e.diffuseRoughnessMap?"#define USE_DIFFUSE_ROUGHNESSMAP":"",e.dispersion?"#define USE_DISPERSION":"",e.retroreflection?"#define USE_RETROREFLECTION":"",e.iridescence?"#define USE_IRIDESCENCE":"",e.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",e.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",e.specularMap?"#define USE_SPECULARMAP":"",e.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",e.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",e.roughnessMap?"#define USE_ROUGHNESSMAP":"",e.metalnessMap?"#define USE_METALNESSMAP":"",e.alphaMap?"#define USE_ALPHAMAP":"",e.alphaTest?"#define USE_ALPHATEST":"",e.alphaHash?"#define USE_ALPHAHASH":"",e.sheen?"#define USE_SHEEN":"",e.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",e.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",e.transmission?"#define USE_TRANSMISSION":"",e.transmissionMap?"#define USE_TRANSMISSIONMAP":"",e.thicknessMap?"#define USE_THICKNESSMAP":"",e.vertexTangents&&e.flatShading===!1?"#define USE_TANGENT":"",e.vertexColors||e.instancingColor?"#define USE_COLOR":"",e.vertexAlphas||e.batchingColor?"#define USE_COLOR_ALPHA":"",e.vertexUv1s?"#define USE_UV1":"",e.vertexUv2s?"#define USE_UV2":"",e.vertexUv3s?"#define USE_UV3":"",e.pointsUvs?"#define USE_POINTS_UV":"",e.gradientMap?"#define USE_GRADIENTMAP":"",e.flatShading?"#define FLAT_SHADED":"",e.doubleSided?"#define DOUBLE_SIDED":"",e.flipSided?"#define FLIP_SIDED":"",e.shadowMapEnabled?"#define USE_SHADOWMAP":"",e.shadowMapEnabled?"#define "+c:"",e.premultipliedAlpha?"#define PREMULTIPLIED_ALPHA":"",e.numLightProbes>0?"#define USE_LIGHT_PROBES":"",e.decodeVideoTexture?"#define DECODE_VIDEO_TEXTURE":"",e.decodeVideoTextureEmissive?"#define DECODE_VIDEO_TEXTURE_EMISSIVE":"",e.logarithmicDepthBuffer?"#define USE_LOGARITHMIC_DEPTH_BUFFER":"",e.reversedDepthBuffer?"#define USE_REVERSED_DEPTH_BUFFER":"","uniform mat4 viewMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;",e.toneMapping!==Xn?"#define TONE_MAPPING":"",e.toneMapping!==Xn?Zt.tonemapping_pars_fragment:"",e.toneMapping!==Xn?xx("toneMapping",e.toneMapping):"",e.dithering?"#define DITHERING":"",e.opaque?"#define OPAQUE":"",Zt.colorspace_pars_fragment,mx("linearToOutputTexel",e.outputColorSpace),vx(),e.useDepthPacking?"#define DEPTH_PACKING "+e.depthPacking:"",`
`].filter(Fr).join(`
`)),a=Ol(a),a=ad(a,e),a=od(a,e),o=Ol(o),o=ad(o,e),o=od(o,e),a=cd(a),o=cd(o),e.isRawShaderMaterial!==!0&&(p=`#version 300 es
`,_=[f,"#define attribute in","#define varying out","#define texture2D texture"].join(`
`)+`
`+_,g=["#define varying in",e.glslVersion===Sl?"":"layout(location = 0) out highp vec4 pc_fragColor;",e.glslVersion===Sl?"":"#define gl_FragColor pc_fragColor","#define gl_FragDepthEXT gl_FragDepth","#define texture2D texture","#define textureCube texture","#define texture2DProj textureProj","#define texture2DLodEXT textureLod","#define texture2DProjLodEXT textureProjLod","#define textureCubeLodEXT textureLod","#define texture2DGradEXT textureGrad","#define texture2DProjGradEXT textureProjGrad","#define textureCubeGradEXT textureGrad"].join(`
`)+`
`+g);let y=p+_+a,A=p+g+o,w=id(s,s.VERTEX_SHADER,y),E=id(s,s.FRAGMENT_SHADER,A);s.attachShader(m,w),s.attachShader(m,E),e.index0AttributeName!==void 0?s.bindAttribLocation(m,0,e.index0AttributeName):e.hasPositionAttribute===!0&&s.bindAttribLocation(m,0,"position"),s.linkProgram(m);function T(C){if(i.debug.checkShaderErrors){let I=s.getProgramInfoLog(m)||"",L=s.getShaderInfoLog(w)||"",H=s.getShaderInfoLog(E)||"",P=I.trim(),V=L.trim(),G=H.trim(),F=!0,Y=!0;if(s.getProgramParameter(m,s.LINK_STATUS)===!1)if(F=!1,typeof i.debug.onShaderError=="function")i.debug.onShaderError(s,m,w,E);else{let z=rd(s,w,"vertex"),Z=rd(s,E,"fragment");Ht("WebGLProgram: Shader Error "+s.getError()+" - VALIDATE_STATUS "+s.getProgramParameter(m,s.VALIDATE_STATUS)+`

Material Name: `+C.name+`
Material Type: `+C.type+`

Program Info Log: `+P+`
`+z+`
`+Z)}else P!==""?Ft("WebGLProgram: Program Info Log:",P):(V===""||G==="")&&(Y=!1);Y&&(C.diagnostics={runnable:F,programLog:P,vertexShader:{log:V,prefix:_},fragmentShader:{log:G,prefix:g}})}s.deleteShader(w),s.deleteShader(E),v=new Us(s,m),M=bx(s,m)}let v;this.getUniforms=function(){return v===void 0&&T(this),v};let M;this.getAttributes=function(){return M===void 0&&T(this),M};let D=e.rendererExtensionParallelShaderCompile===!1;return this.isReady=function(){return D===!1&&(D=s.getProgramParameter(m,ux)),D},this.destroy=function(){n.releaseStatesOfProgram(this),s.deleteProgram(m),this.program=void 0},this.type=e.shaderType,this.name=e.shaderName,this.id=dx++,this.cacheKey=t,this.usedTimes=1,this.program=m,this.vertexShader=w,this.fragmentShader=E,this}var Lx=0,Bl=class{constructor(){this.shaderCache=new Map,this.materialCache=new Map}update(t,e,n){let s=this._getShaderCacheForMaterial(t);return s.has(e)===!1&&(s.add(e),e.usedTimes++),s.has(n)===!1&&(s.add(n),n.usedTimes++),this}remove(t){let e=this.materialCache.get(t);for(let n of e)n.usedTimes--,n.usedTimes===0&&this.shaderCache.delete(n.code);return this.materialCache.delete(t),this}getVertexShaderStage(t){return this._getShaderStage(t.vertexShader)}getFragmentShaderStage(t){return this._getShaderStage(t.fragmentShader)}dispose(){this.shaderCache.clear(),this.materialCache.clear()}_getShaderCacheForMaterial(t){let e=this.materialCache,n=e.get(t);return n===void 0&&(n=new Set,e.set(t,n)),n}_getShaderStage(t){let e=this.shaderCache,n=e.get(t);return n===void 0&&(n=new kl(t),e.set(t,n)),n}},kl=class{constructor(t){this.id=Lx++,this.code=t,this.usedTimes=0}};function Dx(i){return i===Ii||i===Pr||i===Ir}function Ux(i,t,e,n,s,r){let a=new Es,o=new Bl,c=new Set,l=[],h=new Map,u=n.logarithmicDepthBuffer,f={MeshDepthMaterial:"depth",MeshDistanceMaterial:"distance",MeshNormalMaterial:"normal",MeshBasicMaterial:"basic",MeshLambertMaterial:"lambert",MeshPhongMaterial:"phong",MeshToonMaterial:"toon",MeshStandardMaterial:"physical",MeshPhysicalMaterial:"physical",MeshMatcapMaterial:"matcap",LineBasicMaterial:"basic",LineDashedMaterial:"dashed",PointsMaterial:"points",ShadowMaterial:"shadow",SpriteMaterial:"sprite"};function d(v){return c.add(v),v===0?"uv":`uv${v}`}function m(v,M,D,C,I,L){let H=C.fog,P=I.geometry,V=v.isMeshStandardMaterial||v.isMeshLambertMaterial||v.isMeshPhongMaterial?C.environment:null,G=v.isMeshStandardMaterial||v.isMeshLambertMaterial&&!v.envMap||v.isMeshPhongMaterial&&!v.envMap,F=t.get(v.envMap||V,G),Y=f[v.type],z=n.precision;v.precision!==null&&(z=n.getMaxPrecision(v.precision),z!==v.precision&&Ft("WebGLProgram.getParameters:",v.precision,"not supported, using",z,"instead."));let Z=P.morphAttributes.position||P.morphAttributes.normal||P.morphAttributes.color,j=Z!==void 0?Z.length:0,ut=0;P.morphAttributes.position!==void 0&&(ut=1),P.morphAttributes.normal!==void 0&&(ut=2),P.morphAttributes.color!==void 0&&(ut=3);let Et,K,ot,_t;if(Y){let yt=un[Y];Et=yt.vertexShader,K=yt.fragmentShader}else{Et=v.vertexShader,K=v.fragmentShader;let yt=o.getVertexShaderStage(v),de=o.getFragmentShaderStage(v);o.update(v,yt,de),ot=yt.id,_t=de.id}let Ct=i.getRenderTarget(),dt=i.state.buffers.depth.getReversed(),Mt=I.isInstancedMesh===!0,kt=I.isBatchedMesh===!0,St=!!v.map,Bt=!!v.matcap,ee=!!F,qt=ee&&F.isPMREMTexture===!0,Ee=!!v.aoMap,ve=!!v.lightMap,Xe=!!v.bumpMap&&v.wireframe===!1,_e=!!v.normalMap,Mn=!!v.displacementMap,Ae=!!v.emissiveMap,Kt=!!v.metalnessMap,ae=!!v.roughnessMap,an=v.anisotropy>0,k=v.clearcoat>0,on=v.diffuseRoughness>0,ie=v.dispersion>0,ye=v.retroreflectivity>0,ft=v.iridescence>0,Pe=v.sheen>0,Nt=v.transmission>0,zt=an&&!!v.anisotropyMap,R=k&&!!v.clearcoatMap,b=k&&!!v.clearcoatNormalMap,W=k&&!!v.clearcoatRoughnessMap,rt=on&&!!v.diffuseRoughnessMap,it=ft&&!!v.iridescenceMap,lt=ft&&!!v.iridescenceThicknessMap,pt=Pe&&!!v.sheenColorMap,Q=Pe&&!!v.sheenRoughnessMap,et=!!v.specularMap,ht=!!v.specularColorMap,N=!!v.specularIntensityMap,nt=Nt&&!!v.transmissionMap,B=Nt&&!!v.thicknessMap,$=!!v.gradientMap,st=!!v.alphaMap,ct=v.alphaTest>0,Pt=!!v.alphaHash,Gt=!!v.extensions,at=Xn;v.toneMapped&&(Ct===null||Ct.isXRRenderTarget===!0)&&(at=i.toneMapping);let Dt=qt?F.isCompressedCubeTexture?F.image[0].mipmaps:F.mipmaps:null,Yt={shaderID:Y,shaderType:v.type,shaderName:v.name,vertexShader:Et,fragmentShader:K,defines:v.defines,customVertexShaderID:ot,customFragmentShaderID:_t,isRawShaderMaterial:v.isRawShaderMaterial===!0,glslVersion:v.glslVersion,precision:z,batching:kt,batchingColor:kt&&I._colorsTexture!==null,instancing:Mt,instancingColor:Mt&&I.instanceColor!==null,instancingMorph:Mt&&I.morphTexture!==null,outputColorSpace:Ct===null?i.outputColorSpace:Ct.isXRRenderTarget===!0?Ct.texture.colorSpace:Qt.workingColorSpace,alphaToCoverage:!!v.alphaToCoverage,map:St,matcap:Bt,envMap:ee,envMapMode:ee&&F.mapping,envMapPMREM:qt,envMapMaxLod:qt?Dt.length-1:null,envMapSize:qt?Dt[0].width:null,aoMap:Ee,lightMap:ve,bumpMap:Xe,normalMap:_e,displacementMap:Mn,emissiveMap:Ae,normalMapObjectSpace:_e&&v.normalMapType===Du,normalMapTangentSpace:_e&&v.normalMapType===Nr,packedNormalMap:_e&&v.normalMapType===Nr&&Dx(v.normalMap.format),metalnessMap:Kt,roughnessMap:ae,anisotropy:an,anisotropyMap:zt,clearcoat:k,clearcoatMap:R,clearcoatNormalMap:b,clearcoatRoughnessMap:W,diffuseRoughness:on,diffuseRoughnessMap:rt,dispersion:ie,retroreflection:ye,iridescence:ft,iridescenceMap:it,iridescenceThicknessMap:lt,sheen:Pe,sheenColorMap:pt,sheenRoughnessMap:Q,specularMap:et,specularColorMap:ht,specularIntensityMap:N,transmission:Nt,transmissionMap:nt,thicknessMap:B,gradientMap:$,opaque:v.transparent===!1&&v.blending===Is&&v.alphaToCoverage===!1,alphaMap:st,alphaTest:ct,alphaHash:Pt,combine:v.combine,mapUv:St&&d(v.map.channel),aoMapUv:Ee&&d(v.aoMap.channel),lightMapUv:ve&&d(v.lightMap.channel),bumpMapUv:Xe&&d(v.bumpMap.channel),normalMapUv:_e&&d(v.normalMap.channel),displacementMapUv:Mn&&d(v.displacementMap.channel),emissiveMapUv:Ae&&d(v.emissiveMap.channel),metalnessMapUv:Kt&&d(v.metalnessMap.channel),roughnessMapUv:ae&&d(v.roughnessMap.channel),anisotropyMapUv:zt&&d(v.anisotropyMap.channel),clearcoatMapUv:R&&d(v.clearcoatMap.channel),clearcoatNormalMapUv:b&&d(v.clearcoatNormalMap.channel),clearcoatRoughnessMapUv:W&&d(v.clearcoatRoughnessMap.channel),diffuseRoughnessMapUv:rt&&d(v.diffuseRoughnessMap.channel),iridescenceMapUv:it&&d(v.iridescenceMap.channel),iridescenceThicknessMapUv:lt&&d(v.iridescenceThicknessMap.channel),sheenColorMapUv:pt&&d(v.sheenColorMap.channel),sheenRoughnessMapUv:Q&&d(v.sheenRoughnessMap.channel),specularMapUv:et&&d(v.specularMap.channel),specularColorMapUv:ht&&d(v.specularColorMap.channel),specularIntensityMapUv:N&&d(v.specularIntensityMap.channel),transmissionMapUv:nt&&d(v.transmissionMap.channel),thicknessMapUv:B&&d(v.thicknessMap.channel),alphaMapUv:st&&d(v.alphaMap.channel),vertexTangents:!!P.attributes.tangent&&(_e||an),vertexNormals:!!P.attributes.normal,vertexColors:v.vertexColors,vertexAlphas:v.vertexColors===!0&&!!P.attributes.color&&P.attributes.color.itemSize===4,pointsUvs:I.isPoints===!0&&!!P.attributes.uv&&(St||st),fog:!!H,useFog:v.fog===!0,fogExp2:!!H&&H.isFogExp2,flatShading:v.wireframe===!1&&(v.flatShading===!0||P.attributes.normal===void 0&&_e===!1&&(v.isMeshLambertMaterial||v.isMeshPhongMaterial||v.isMeshStandardMaterial||v.isMeshPhysicalMaterial)),sizeAttenuation:v.sizeAttenuation===!0,logarithmicDepthBuffer:u,reversedDepthBuffer:dt,skinning:I.isSkinnedMesh===!0,hasPositionAttribute:P.attributes.position!==void 0,morphTargets:P.morphAttributes.position!==void 0,morphNormals:P.morphAttributes.normal!==void 0,morphColors:P.morphAttributes.color!==void 0,morphTargetsCount:j,morphTextureStride:ut,numSunLights:M.sun.length,numDirLights:M.directional.length,numPointLights:M.point.length,numSpotLights:M.spot.length,numSpotLightMaps:M.spotLightMap.length,numRectAreaLights:M.rectArea.length,numHemiLights:M.hemi.length,numSunLightShadows:M.sunShadowMap.length,numDirLightShadows:M.directionalShadowMap.length,numPointLightShadows:M.pointShadowMap.length,numSpotLightShadows:M.spotShadowMap.length,numSpotLightShadowsWithMaps:M.numSpotLightShadowsWithMaps,numLightProbes:M.numLightProbes,numLightProbeGrids:L.filter(yt=>yt.texture!==null).length,numClippingPlanes:r.numPlanes,numClipIntersection:r.numIntersection,dithering:v.dithering,shadowMapEnabled:i.shadowMap.enabled&&D.length>0,shadowMapType:i.shadowMap.type,toneMapping:at,decodeVideoTexture:St&&v.map.isVideoTexture===!0&&Qt.getTransfer(v.map.colorSpace)===ue,decodeVideoTextureEmissive:Ae&&v.emissiveMap.isVideoTexture===!0&&Qt.getTransfer(v.emissiveMap.colorSpace)===ue,premultipliedAlpha:v.premultipliedAlpha,doubleSided:v.side===nn,flipSided:v.side===Ce,useDepthPacking:v.depthPacking>=0,depthPacking:v.depthPacking||0,index0AttributeName:v.index0AttributeName,extensionClipCullDistance:Gt&&v.extensions.clipCullDistance===!0&&e.has("WEBGL_clip_cull_distance"),extensionMultiDraw:(Gt&&v.extensions.multiDraw===!0||kt)&&e.has("WEBGL_multi_draw"),rendererExtensionParallelShaderCompile:e.has("KHR_parallel_shader_compile"),customProgramCacheKey:v.customProgramCacheKey()};return Yt.vertexUv1s=c.has(1),Yt.vertexUv2s=c.has(2),Yt.vertexUv3s=c.has(3),c.clear(),Yt}function _(v){let M=[];if(v.shaderID?M.push(v.shaderID):(M.push(v.customVertexShaderID),M.push(v.customFragmentShaderID)),v.defines!==void 0)for(let D in v.defines)M.push(D),M.push(v.defines[D]);return v.isRawShaderMaterial===!1&&(g(M,v),p(M,v),M.push(i.outputColorSpace)),M.push(v.customProgramCacheKey),M.join()}function g(v,M){v.push(M.precision),v.push(M.outputColorSpace),v.push(M.envMapMode),v.push(M.envMapPMREM),v.push(M.envMapMaxLod),v.push(M.envMapSize),v.push(M.mapUv),v.push(M.alphaMapUv),v.push(M.lightMapUv),v.push(M.aoMapUv),v.push(M.bumpMapUv),v.push(M.normalMapUv),v.push(M.displacementMapUv),v.push(M.emissiveMapUv),v.push(M.metalnessMapUv),v.push(M.roughnessMapUv),v.push(M.anisotropyMapUv),v.push(M.clearcoatMapUv),v.push(M.clearcoatNormalMapUv),v.push(M.clearcoatRoughnessMapUv),v.push(M.diffuseRoughnessMapUv),v.push(M.iridescenceMapUv),v.push(M.iridescenceThicknessMapUv),v.push(M.sheenColorMapUv),v.push(M.sheenRoughnessMapUv),v.push(M.specularMapUv),v.push(M.specularColorMapUv),v.push(M.specularIntensityMapUv),v.push(M.transmissionMapUv),v.push(M.thicknessMapUv),v.push(M.combine),v.push(M.fogExp2),v.push(M.sizeAttenuation),v.push(M.morphTargetsCount),v.push(M.numSunLights),v.push(M.numDirLights),v.push(M.numPointLights),v.push(M.numSpotLights),v.push(M.numSpotLightMaps),v.push(M.numHemiLights),v.push(M.numRectAreaLights),v.push(M.numSunLightShadows),v.push(M.numDirLightShadows),v.push(M.numPointLightShadows),v.push(M.numSpotLightShadows),v.push(M.numSpotLightShadowsWithMaps),v.push(M.numLightProbes),v.push(M.numLightProbeGrids),v.push(M.shadowMapType),v.push(M.toneMapping),v.push(M.numClippingPlanes),v.push(M.numClipIntersection),v.push(M.depthPacking)}function p(v,M){a.disableAll(),M.instancing&&a.enable(0),M.instancingColor&&a.enable(1),M.instancingMorph&&a.enable(2),M.matcap&&a.enable(3),M.envMap&&a.enable(4),M.normalMapObjectSpace&&a.enable(5),M.normalMapTangentSpace&&a.enable(6),M.clearcoat&&a.enable(7),M.iridescence&&a.enable(8),M.alphaTest&&a.enable(9),M.vertexColors&&a.enable(10),M.vertexAlphas&&a.enable(11),M.vertexUv1s&&a.enable(12),M.vertexUv2s&&a.enable(13),M.vertexUv3s&&a.enable(14),M.vertexTangents&&a.enable(15),M.anisotropy&&a.enable(16),M.alphaHash&&a.enable(17),M.batching&&a.enable(18),M.dispersion&&a.enable(19),M.retroreflection&&a.enable(24),M.diffuseRoughness&&a.enable(25),M.batchingColor&&a.enable(20),M.gradientMap&&a.enable(21),M.packedNormalMap&&a.enable(22),M.vertexNormals&&a.enable(23),v.push(a.mask),a.disableAll(),M.fog&&a.enable(0),M.useFog&&a.enable(1),M.flatShading&&a.enable(2),M.logarithmicDepthBuffer&&a.enable(3),M.reversedDepthBuffer&&a.enable(4),M.skinning&&a.enable(5),M.morphTargets&&a.enable(6),M.morphNormals&&a.enable(7),M.morphColors&&a.enable(8),M.premultipliedAlpha&&a.enable(9),M.shadowMapEnabled&&a.enable(10),M.doubleSided&&a.enable(11),M.flipSided&&a.enable(12),M.useDepthPacking&&a.enable(13),M.dithering&&a.enable(14),M.transmission&&a.enable(15),M.sheen&&a.enable(16),M.opaque&&a.enable(17),M.pointsUvs&&a.enable(18),M.decodeVideoTexture&&a.enable(19),M.decodeVideoTextureEmissive&&a.enable(20),M.alphaToCoverage&&a.enable(21),M.numLightProbeGrids>0&&a.enable(22),M.hasPositionAttribute&&a.enable(23),v.push(a.mask)}function y(v){let M=f[v.type],D;if(M){let C=un[M];D=Dr.clone(C.uniforms)}else D=v.uniforms;return D}function A(v,M){let D=h.get(M);return D!==void 0?++D.usedTimes:(D=new Nx(i,M,v,s),l.push(D),h.set(M,D)),D}function w(v){if(--v.usedTimes===0){let M=l.indexOf(v);l[M]=l[l.length-1],l.pop(),h.delete(v.cacheKey),v.destroy()}}function E(v){o.remove(v)}function T(){o.dispose()}return{getParameters:m,getProgramCacheKey:_,getUniforms:y,acquireProgram:A,releaseProgram:w,releaseShaderCache:E,programs:l,dispose:T}}function Fx(){let i=new WeakMap;function t(a){return i.has(a)}function e(a){let o=i.get(a);return o===void 0&&(o={},i.set(a,o)),o}function n(a){i.delete(a)}function s(a,o,c){i.get(a)[o]=c}function r(){i=new WeakMap}return{has:t,get:e,remove:n,update:s,dispose:r}}function Ox(i,t){return i.groupOrder!==t.groupOrder?i.groupOrder-t.groupOrder:i.renderOrder!==t.renderOrder?i.renderOrder-t.renderOrder:i.material.id!==t.material.id?i.material.id-t.material.id:i.materialVariant!==t.materialVariant?i.materialVariant-t.materialVariant:i.z!==t.z?i.z-t.z:i.id-t.id}function hd(i,t){return i.groupOrder!==t.groupOrder?i.groupOrder-t.groupOrder:i.renderOrder!==t.renderOrder?i.renderOrder-t.renderOrder:i.z!==t.z?t.z-i.z:i.id-t.id}function ud(){let i=[],t=0,e=[],n=[],s=[];function r(){t=0,e.length=0,n.length=0,s.length=0}function a(f){let d=0;return f.isInstancedMesh&&(d+=2),f.isSkinnedMesh&&(d+=1),d}function o(f,d,m,_,g,p){let y=i[t];return y===void 0?(y={id:f.id,object:f,geometry:d,material:m,materialVariant:a(f),groupOrder:_,renderOrder:f.renderOrder,z:g,group:p},i[t]=y):(y.id=f.id,y.object=f,y.geometry=d,y.material=m,y.materialVariant=a(f),y.groupOrder=_,y.renderOrder=f.renderOrder,y.z=g,y.group=p),t++,y}function c(f,d,m,_,g,p,y){y.reversedDepth===!0&&(g=-g);let A=o(f,d,m,_,g,p);m.transmission>0?n.push(A):m.transparent===!0?s.push(A):e.push(A)}function l(f,d,m,_,g,p){let y=o(f,d,m,_,g,p);m.transmission>0?n.unshift(y):m.transparent===!0?s.unshift(y):e.unshift(y)}function h(f,d){e.length>1&&e.sort(f||Ox),n.length>1&&n.sort(d||hd),s.length>1&&s.sort(d||hd)}function u(){for(let f=t,d=i.length;f<d;f++){let m=i[f];if(m.id===null)break;m.id=null,m.object=null,m.geometry=null,m.material=null,m.group=null}}return{opaque:e,transmissive:n,transparent:s,init:r,push:c,unshift:l,finish:u,sort:h}}function Bx(){let i=new WeakMap;function t(n,s){let r=i.get(n),a;return r===void 0?(a=new ud,i.set(n,[a])):s>=r.length?(a=new ud,r.push(a)):a=r[s],a}function e(){i=new WeakMap}return{get:t,dispose:e}}function kx(){let i={};return{get:function(t){if(i[t.id]!==void 0)return i[t.id];let e;switch(t.type){case"SunLight":case"DirectionalLight":e={direction:new U,color:new Lt};break;case"SpotLight":e={position:new U,direction:new U,color:new Lt,distance:0,coneCos:0,penumbraCos:0,decay:0};break;case"PointLight":e={position:new U,color:new Lt,distance:0,decay:0};break;case"HemisphereLight":e={direction:new U,skyColor:new Lt,groundColor:new Lt};break;case"RectAreaLight":e={color:new Lt,position:new U,halfWidth:new U,halfHeight:new U};break}return i[t.id]=e,e}}}function zx(){let i={};return{get:function(t){if(i[t.id]!==void 0)return i[t.id];let e;switch(t.type){case"SunLight":case"DirectionalLight":e={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new Ut};break;case"SpotLight":e={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new Ut};break;case"PointLight":e={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new Ut,shadowCameraNear:1,shadowCameraFar:1e3};break}return i[t.id]=e,e}}}var Hx=0;function Vx(i,t){return(t.castShadow?2:0)-(i.castShadow?2:0)+(t.map?1:0)-(i.map?1:0)}function Gx(i){let t=new kx,e=zx(),n={version:0,hash:{sunLength:-1,directionalLength:-1,pointLength:-1,spotLength:-1,rectAreaLength:-1,hemiLength:-1,numSunShadows:-1,numDirectionalShadows:-1,numPointShadows:-1,numSpotShadows:-1,numSpotMaps:-1,numLightProbes:-1},ambient:[0,0,0],probe:[],sun:[],sunShadow:[],sunShadowMap:[],sunShadowMatrix:[],sunShadowCascade:[],directional:[],directionalShadow:[],directionalShadowMap:[],directionalShadowMatrix:[],spot:[],spotLightMap:[],spotShadow:[],spotShadowMap:[],spotLightMatrix:[],rectArea:[],rectAreaLTC1:null,rectAreaLTC2:null,point:[],pointShadow:[],pointShadowMap:[],pointShadowMatrix:[],hemi:[],numSpotLightShadowsWithMaps:0,numLightProbes:0};for(let l=0;l<9;l++)n.probe.push(new U);let s=new U,r=new ce,a=new ce;function o(l){let h=0,u=0,f=0;for(let L=0;L<9;L++)n.probe[L].set(0,0,0);let d=0,m=0,_=0,g=0,p=0,y=0,A=0,w=0,E=0,T=0,v=0,M=0,D=0,C=0;l.sort(Vx);for(let L=0,H=l.length;L<H;L++){let P=l[L],V=P.color,G=P.intensity,F=P.distance,Y=null;if(P.shadow&&P.shadow.map&&(P.shadow.map.texture.format===Ii?Y=P.shadow.map.texture:Y=P.shadow.map.depthTexture||P.shadow.map.texture),P.isAmbientLight)h+=V.r*G,u+=V.g*G,f+=V.b*G;else if(P.isLightProbe){for(let z=0;z<9;z++)n.probe[z].addScaledVector(P.sh.coefficients[z],G);C++}else if(P.isSunLight){let z=t.get(P);if(z.color.copy(P.color).multiplyScalar(P.intensity),P.castShadow){let Z=P.shadow,j=e.get(P);j.shadowIntensity=Z.intensity,j.shadowBias=Z.bias,j.shadowNormalBias=Z.normalBias,j.shadowRadius=Z.radius,j.shadowMapSize.copy(Z.mapSize).multiply(Z.getFrameExtents()),n.sunShadow[m]=j,n.sunShadowMap[m]=Y;let ut=Z.getViewportCount();for(let Et=0;Et<ut;Et++)n.sunShadowMatrix[_+Et]=Z.getMatrix(Et),n.sunShadowCascade[_+Et]=Z._cascadeData[Et];_+=ut,m++}n.sun[d]=z,d++}else if(P.isDirectionalLight){let z=t.get(P);if(z.color.copy(P.color).multiplyScalar(P.intensity),P.castShadow){let Z=P.shadow,j=e.get(P);j.shadowIntensity=Z.intensity,j.shadowBias=Z.bias,j.shadowNormalBias=Z.normalBias,j.shadowRadius=Z.radius,j.shadowMapSize=Z.mapSize,n.directionalShadow[g]=j,n.directionalShadowMap[g]=Y,n.directionalShadowMatrix[g]=P.shadow.matrix,E++}n.directional[g]=z,g++}else if(P.isSpotLight){let z=t.get(P);z.position.setFromMatrixPosition(P.matrixWorld),z.color.copy(V).multiplyScalar(G),z.distance=F,z.coneCos=Math.cos(P.angle),z.penumbraCos=Math.cos(P.angle*(1-P.penumbra)),z.decay=P.decay,n.spot[y]=z;let Z=P.shadow;if(P.map&&(n.spotLightMap[M]=P.map,M++,Z.updateMatrices(P),P.castShadow&&D++),n.spotLightMatrix[y]=Z.matrix,P.castShadow){let j=e.get(P);j.shadowIntensity=Z.intensity,j.shadowBias=Z.bias,j.shadowNormalBias=Z.normalBias,j.shadowRadius=Z.radius,j.shadowMapSize=Z.mapSize,n.spotShadow[y]=j,n.spotShadowMap[y]=Y,v++}y++}else if(P.isRectAreaLight){let z=t.get(P);z.color.copy(V).multiplyScalar(G),z.halfWidth.set(P.width*.5,0,0),z.halfHeight.set(0,P.height*.5,0),n.rectArea[A]=z,A++}else if(P.isPointLight){let z=t.get(P);if(z.color.copy(P.color).multiplyScalar(P.intensity),z.distance=P.distance,z.decay=P.decay,P.castShadow){let Z=P.shadow,j=e.get(P);j.shadowIntensity=Z.intensity,j.shadowBias=Z.bias,j.shadowNormalBias=Z.normalBias,j.shadowRadius=Z.radius,j.shadowMapSize=Z.mapSize,j.shadowCameraNear=Z.camera.near,j.shadowCameraFar=Z.camera.far,n.pointShadow[p]=j,n.pointShadowMap[p]=Y,n.pointShadowMatrix[p]=P.shadow.matrix,T++}n.point[p]=z,p++}else if(P.isHemisphereLight){let z=t.get(P);z.skyColor.copy(P.color).multiplyScalar(G),z.groundColor.copy(P.groundColor).multiplyScalar(G),n.hemi[w]=z,w++}}A>0&&(i.has("OES_texture_float_linear")===!0?(n.rectAreaLTC1=xt.LTC_FLOAT_1,n.rectAreaLTC2=xt.LTC_FLOAT_2):(n.rectAreaLTC1=xt.LTC_HALF_1,n.rectAreaLTC2=xt.LTC_HALF_2)),n.ambient[0]=h,n.ambient[1]=u,n.ambient[2]=f;let I=n.hash;(I.sunLength!==d||I.directionalLength!==g||I.pointLength!==p||I.spotLength!==y||I.rectAreaLength!==A||I.hemiLength!==w||I.numSunShadows!==m||I.numDirectionalShadows!==E||I.numPointShadows!==T||I.numSpotShadows!==v||I.numSpotMaps!==M||I.numLightProbes!==C)&&(n.sun.length=d,n.directional.length=g,n.spot.length=y,n.rectArea.length=A,n.point.length=p,n.hemi.length=w,n.sunShadow.length=m,n.sunShadowMap.length=m,n.sunShadowMatrix.length=_,n.sunShadowCascade.length=_,n.directionalShadow.length=E,n.directionalShadowMap.length=E,n.directionalShadowMatrix.length=E,n.pointShadow.length=T,n.pointShadowMap.length=T,n.pointShadowMatrix.length=T,n.spotShadow.length=v,n.spotShadowMap.length=v,n.spotLightMatrix.length=v+M-D,n.spotLightMap.length=M,n.numSpotLightShadowsWithMaps=D,n.numLightProbes=C,I.sunLength=d,I.directionalLength=g,I.pointLength=p,I.spotLength=y,I.rectAreaLength=A,I.hemiLength=w,I.numSunShadows=m,I.numDirectionalShadows=E,I.numPointShadows=T,I.numSpotShadows=v,I.numSpotMaps=M,I.numLightProbes=C,n.version=Hx++)}function c(l,h){let u=0,f=0,d=0,m=0,_=0,g=0,p=h.matrixWorldInverse;for(let y=0,A=l.length;y<A;y++){let w=l[y];if(w.isSunLight){let E=n.sun[u];E.direction.setFromMatrixPosition(w.matrixWorld),E.direction.transformDirection(p),u++}else if(w.isDirectionalLight){let E=n.directional[f];E.direction.setFromMatrixPosition(w.matrixWorld),s.setFromMatrixPosition(w.target.matrixWorld),E.direction.sub(s),E.direction.transformDirection(p),f++}else if(w.isSpotLight){let E=n.spot[m];E.position.setFromMatrixPosition(w.matrixWorld),E.position.applyMatrix4(p),E.direction.setFromMatrixPosition(w.matrixWorld),s.setFromMatrixPosition(w.target.matrixWorld),E.direction.sub(s),E.direction.transformDirection(p),m++}else if(w.isRectAreaLight){let E=n.rectArea[_];E.position.setFromMatrixPosition(w.matrixWorld),E.position.applyMatrix4(p),a.identity(),r.copy(w.matrixWorld),r.premultiply(p),a.extractRotation(r),E.halfWidth.set(w.width*.5,0,0),E.halfHeight.set(0,w.height*.5,0),E.halfWidth.applyMatrix4(a),E.halfHeight.applyMatrix4(a),_++}else if(w.isPointLight){let E=n.point[d];E.position.setFromMatrixPosition(w.matrixWorld),E.position.applyMatrix4(p),d++}else if(w.isHemisphereLight){let E=n.hemi[g];E.direction.setFromMatrixPosition(w.matrixWorld),E.direction.transformDirection(p),g++}}}return{setup:o,setupView:c,state:n}}function dd(i){let t=new Gx(i),e=[],n=[],s=[];function r(u){h.camera=u,e.length=0,n.length=0,s.length=0}function a(u){u.isLightProbeGrid?s.push(u):e.push(u)}function o(u){n.push(u)}function c(){t.setup(e),s.sort((u,f)=>u.priority-f.priority||u.id-f.id)}function l(u){t.setupView(e,u)}let h={lightsArray:e,shadowsArray:n,lightProbeGridArray:s,camera:null,lights:t,transmissionRenderTarget:{},textureUnits:0};return{init:r,state:h,setupLights:c,setupLightsView:l,pushLight:a,pushShadow:o}}function Wx(i){let t=new WeakMap;function e(s,r=0){let a=t.get(s),o;return a===void 0?(o=new dd(i),t.set(s,[o])):r>=a.length?(o=new dd(i),a.push(o)):o=a[r],o}function n(){t=new WeakMap}return{get:e,dispose:n}}var Xx=`void main() {
	gl_Position = vec4( position, 1.0 );
}`,Yx=`uniform sampler2D shadow_pass;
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
}`,qx=[new U(1,0,0),new U(-1,0,0),new U(0,1,0),new U(0,-1,0),new U(0,0,1),new U(0,0,-1)],Zx=[new U(0,-1,0),new U(0,-1,0),new U(0,0,1),new U(0,0,-1),new U(0,-1,0),new U(0,-1,0)],fd=new ce,Ur=new U,Ll=new U;function Jx(i,t,e){let n=new wi,s=new Ut,r=new Ut,a=new re,o=new Oa,c=new Ba,l={},h=e.maxTextureSize,u={[bn]:Ce,[Ce]:bn,[nn]:nn},f=new Tn({defines:{VSM_SAMPLES:8},uniforms:{shadow_pass:{value:null},resolution:{value:new Ut},radius:{value:4}},vertexShader:Xx,fragmentShader:Yx}),d=f.clone();d.defines.HORIZONTAL_PASS=1;let m=new xe;m.setAttribute("position",new pe(new Float32Array([-1,-1,.5,3,-1,.5,-1,3,.5]),3));let _=new wt(m,f),g=this;this.enabled=!1,this.autoUpdate=!0,this.needsUpdate=!1,this.type=qi;let p=this.type;this.render=function(T,v,M){if(g.enabled===!1||g.autoUpdate===!1&&g.needsUpdate===!1||T.length===0)return;this.type===uu&&(Ft("WebGLShadowMap: PCFSoftShadowMap has been removed. Using PCFShadowMap instead."),this.type=qi);let D=i.getRenderTarget(),C=i.getActiveCubeFace(),I=i.getActiveMipmapLevel(),L=i.state;L.setBlending(Zi),L.buffers.depth.getReversed()===!0?L.buffers.color.setClear(0,0,0,0):L.buffers.color.setClear(1,1,1,1),L.buffers.depth.setTest(!0),L.setScissorTest(!1);let H=p!==this.type;H&&v.traverse(function(P){P.material&&(Array.isArray(P.material)?P.material.forEach(V=>V.needsUpdate=!0):P.material.needsUpdate=!0)});for(let P=0,V=T.length;P<V;P++){let G=T[P],F=G.shadow;if(F===void 0){Ft("WebGLShadowMap:",G,"has no shadow.");continue}if(F.autoUpdate===!1&&F.needsUpdate===!1)continue;s.copy(F.mapSize);let Y=F.getFrameExtents();s.multiply(Y),r.copy(F.mapSize),(s.x>h||s.y>h)&&(s.x>h&&(r.x=Math.floor(h/Y.x),s.x=r.x*Y.x,F.mapSize.x=r.x),s.y>h&&(r.y=Math.floor(h/Y.y),s.y=r.y*Y.y,F.mapSize.y=r.y));let z=i.state.buffers.depth.getReversed();if(F.camera._reversedDepth=z,F.map===null||H===!0){if(F.map!==null&&(F.map.depthTexture!==null&&(F.map.depthTexture.dispose(),F.map.depthTexture=null),F.map.dispose()),this.type===Ps){if(G.isPointLight){Ft("WebGLShadowMap: VSM shadow maps are not supported for PointLights. Use PCF or BasicShadowMap instead.");continue}F.map=new vn(s.x,s.y,{format:Ii,type:On,minFilter:We,magFilter:We,generateMipmaps:!1}),F.map.texture.name=G.name+".shadowMap",F.map.depthTexture=new ci(s.x,s.y,An),F.map.depthTexture.name=G.name+".shadowMapDepth",F.map.depthTexture.format=ri,F.map.depthTexture.compareFunction=null,F.map.depthTexture.minFilter=Ge,F.map.depthTexture.magFilter=Ge}else G.isPointLight?(F.map=new Or(s.x),F.map.depthTexture=new ar(s.x,Fn)):(F.map=new vn(s.x,s.y),F.map.depthTexture=new ci(s.x,s.y,Fn)),F.map.depthTexture.name=G.name+".shadowMap",F.map.depthTexture.format=ri,this.type===qi?(F.map.depthTexture.compareFunction=z?yl:_l,F.map.depthTexture.minFilter=We,F.map.depthTexture.magFilter=We):(F.map.depthTexture.compareFunction=null,F.map.depthTexture.minFilter=Ge,F.map.depthTexture.magFilter=Ge);F.camera.updateProjectionMatrix()}F.map.isWebGLCubeRenderTarget!==!0&&(F.map.width!==s.x||F.map.height!==s.y)&&F.map.setSize(s.x,s.y);let Z=F.map.isWebGLCubeRenderTarget?6:F.getViewportCount();G.isPointLight!==!0&&F.updateMatrices(G,M);let j=(F.camera.layers.mask&4294967294)!==0?F.camera.layers:M.layers;for(let ut=0;ut<Z;ut++){let Et=F.getCamera(ut);if(G.isPointLight){let K=F.camera,ot=F.matrix,_t=G.distance||K.far;_t!==K.far&&(K.far=_t,K.updateProjectionMatrix()),Ur.setFromMatrixPosition(G.matrixWorld),K.position.copy(Ur),Ll.copy(K.position),Ll.add(qx[ut]),K.up.copy(Zx[ut]),K.lookAt(Ll),K.updateMatrixWorld(),ot.makeTranslation(-Ur.x,-Ur.y,-Ur.z),fd.multiplyMatrices(K.projectionMatrix,K.matrixWorldInverse),F._frustum.setFromProjectionMatrix(fd,K.coordinateSystem,K.reversedDepth)}if(F.map.isWebGLCubeRenderTarget)i.setRenderTarget(F.map,ut),i.clear();else{ut===0&&(i.setRenderTarget(F.map),i.clear());let K=F.getViewport(ut);a.set(r.x*K.x,r.y*K.y,r.x*K.z,r.y*K.w),L.viewport(a)}n=F.getFrustum(ut),w(v,M,Et,G,j,this.type)}F.isPointLightShadow!==!0&&this.type===Ps&&y(F,M),F.needsUpdate=!1}p=this.type,g.needsUpdate=!1,i.setRenderTarget(D,C,I)};function y(T,v){let M=t.update(_);f.defines.VSM_SAMPLES!==T.blurSamples&&(f.defines.VSM_SAMPLES=T.blurSamples,d.defines.VSM_SAMPLES=T.blurSamples,f.needsUpdate=!0,d.needsUpdate=!0),T.mapPass===null?T.mapPass=new vn(s.x,s.y,{format:Ii,type:On}):(T.mapPass.width!==T.map.width||T.mapPass.height!==T.map.height)&&T.mapPass.setSize(T.map.width,T.map.height),f.uniforms.shadow_pass.value=T.map.depthTexture,f.uniforms.resolution.value.set(T.map.width,T.map.height),f.uniforms.radius.value=T.radius,i.setRenderTarget(T.mapPass),i.clear(),i.renderBufferDirect(v,null,M,f,_,null),d.uniforms.shadow_pass.value=T.mapPass.texture,d.uniforms.resolution.value.set(T.map.width,T.map.height),d.uniforms.radius.value=T.radius,i.setRenderTarget(T.map),i.clear(),i.renderBufferDirect(v,null,M,d,_,null)}function A(T,v,M,D){let C=null,I=M.isPointLight===!0?T.customDistanceMaterial:T.customDepthMaterial;if(I!==void 0)C=I;else if(C=M.isPointLight===!0?c:o,i.localClippingEnabled&&v.clipShadows===!0&&Array.isArray(v.clippingPlanes)&&v.clippingPlanes.length!==0||v.displacementMap&&v.displacementScale!==0||v.alphaMap&&v.alphaTest>0||v.map&&v.alphaTest>0||v.alphaToCoverage===!0){let L=C.uuid,H=v.uuid,P=l[L];P===void 0&&(P={},l[L]=P);let V=P[H];V===void 0&&(V=C.clone(),P[H]=V,v.addEventListener("dispose",E)),C=V}if(C.visible=v.visible,C.wireframe=v.wireframe,D===Ps?C.side=v.shadowSide!==null?v.shadowSide:v.side:C.side=v.shadowSide!==null?v.shadowSide:u[v.side],C.alphaMap=v.alphaMap,C.alphaTest=v.alphaToCoverage===!0?.5:v.alphaTest,C.map=v.map,C.clipShadows=v.clipShadows,C.clippingPlanes=v.clippingPlanes,C.clipIntersection=v.clipIntersection,C.displacementMap=v.displacementMap,C.displacementScale=v.displacementScale,C.displacementBias=v.displacementBias,C.wireframeLinewidth=v.wireframeLinewidth,C.linewidth=v.linewidth,M.isPointLight===!0&&C.isMeshDistanceMaterial===!0){let L=i.properties.get(C);L.light=M}return C}function w(T,v,M,D,C,I){if(T.visible===!1)return;if(T.layers.test(C)&&(T.isMesh||T.isLine||T.isPoints)&&(T.castShadow||T.receiveShadow&&I===Ps)&&(!T.frustumCulled||T.intersectsFrustum(n))){T.modelViewMatrix.multiplyMatrices(M.matrixWorldInverse,T.matrixWorld);let P=t.update(T),V=T.material;if(Array.isArray(V)){let G=P.groups;for(let F=0,Y=G.length;F<Y;F++){let z=G[F],Z=V[z.materialIndex];if(Z&&Z.visible){let j=A(T,Z,D,I);T.onBeforeShadow(i,T,v,M,P,j,z),i.renderBufferDirect(M,null,P,j,T,z),T.onAfterShadow(i,T,v,M,P,j,z)}}}else if(V.visible){let G=A(T,V,D,I);T.onBeforeShadow(i,T,v,M,P,G,null),i.renderBufferDirect(M,null,P,G,T,null),T.onAfterShadow(i,T,v,M,P,G,null)}}let H=T.children;for(let P=0,V=H.length;P<V;P++)w(H[P],v,M,D,C,I)}function E(T){T.target.removeEventListener("dispose",E);for(let M in l){let D=l[M],C=T.target.uuid;C in D&&(D[C].dispose(),delete D[C])}}}function Kx(i,t){function e(){let N=!1,nt=new re,B=null,$=new re(0,0,0,0);return{setMask:function(st){B!==st&&!N&&(i.colorMask(st,st,st,st),B=st)},setLocked:function(st){N=st},setClear:function(st,ct,Pt,Gt,at){at===!0&&(st*=Gt,ct*=Gt,Pt*=Gt),nt.set(st,ct,Pt,Gt),$.equals(nt)===!1&&(i.clearColor(st,ct,Pt,Gt),$.copy(nt))},reset:function(){N=!1,B=null,$.set(-1,0,0,0)}}}function n(){let N=!1,nt=!1,B=null,$=null,st=null;return{setReversed:function(ct){if(nt!==ct){let Pt=t.get("EXT_clip_control");ct?Pt.clipControlEXT(Pt.LOWER_LEFT_EXT,Pt.ZERO_TO_ONE_EXT):Pt.clipControlEXT(Pt.LOWER_LEFT_EXT,Pt.NEGATIVE_ONE_TO_ONE_EXT),nt=ct;let Gt=st;st=null,this.setClear(Gt)}},getReversed:function(){return nt},setTest:function(ct){ct?dt(i.DEPTH_TEST):Mt(i.DEPTH_TEST)},setMask:function(ct){B!==ct&&!N&&(i.depthMask(ct),B=ct)},setFunc:function(ct){if(nt&&(ct=Gu[ct]),$!==ct){switch(ct){case va:i.depthFunc(i.NEVER);break;case _a:i.depthFunc(i.ALWAYS);break;case ya:i.depthFunc(i.LESS);break;case ys:i.depthFunc(i.LEQUAL);break;case ba:i.depthFunc(i.EQUAL);break;case Ma:i.depthFunc(i.GEQUAL);break;case Sa:i.depthFunc(i.GREATER);break;case wa:i.depthFunc(i.NOTEQUAL);break;default:i.depthFunc(i.LEQUAL)}$=ct}},setLocked:function(ct){N=ct},setClear:function(ct){st!==ct&&(st=ct,nt&&(ct=1-ct),i.clearDepth(ct))},reset:function(){N=!1,B=null,$=null,st=null,nt=!1}}}function s(){let N=!1,nt=null,B=null,$=null,st=null,ct=null,Pt=null,Gt=null,at=null;return{setTest:function(Dt){N||(Dt?dt(i.STENCIL_TEST):Mt(i.STENCIL_TEST))},setMask:function(Dt){nt!==Dt&&!N&&(i.stencilMask(Dt),nt=Dt)},setFunc:function(Dt,Yt,yt){(B!==Dt||$!==Yt||st!==yt)&&(i.stencilFunc(Dt,Yt,yt),B=Dt,$=Yt,st=yt)},setOp:function(Dt,Yt,yt){(ct!==Dt||Pt!==Yt||Gt!==yt)&&(i.stencilOp(Dt,Yt,yt),ct=Dt,Pt=Yt,Gt=yt)},setLocked:function(Dt){N=Dt},setClear:function(Dt){at!==Dt&&(i.clearStencil(Dt),at=Dt)},reset:function(){N=!1,nt=null,B=null,$=null,st=null,ct=null,Pt=null,Gt=null,at=null}}}let r=new e,a=new n,o=new s,c={},l=new WeakMap,h={},u={},f={},d=new WeakMap,m=[],_=null,g=!1,p=null,y=null,A=null,w=null,E=null,T=null,v=null,M=new Lt(0,0,0),D=0,C=!1,I=null,L=null,H=null,P=null,V=null,G=i.getParameter(i.MAX_COMBINED_TEXTURE_IMAGE_UNITS),F=!1,Y=0,z=i.getParameter(i.VERSION);z.indexOf("WebGL")!==-1?(Y=parseFloat(/^WebGL (\d)/.exec(z)[1]),F=Y>=1):z.indexOf("OpenGL ES")!==-1&&(Y=parseFloat(/^OpenGL ES (\d)/.exec(z)[1]),F=Y>=2);let Z=null,j={},ut=i.getParameter(i.SCISSOR_BOX),Et=i.getParameter(i.VIEWPORT),K=new re().fromArray(ut),ot=new re().fromArray(Et);function _t(N,nt,B,$){let st=new Uint8Array(4),ct=i.createTexture();i.bindTexture(N,ct),i.texParameteri(N,i.TEXTURE_MIN_FILTER,i.NEAREST),i.texParameteri(N,i.TEXTURE_MAG_FILTER,i.NEAREST);for(let Pt=0;Pt<B;Pt++)N===i.TEXTURE_3D||N===i.TEXTURE_2D_ARRAY?i.texImage3D(nt,0,i.RGBA,1,1,$,0,i.RGBA,i.UNSIGNED_BYTE,st):i.texImage2D(nt+Pt,0,i.RGBA,1,1,0,i.RGBA,i.UNSIGNED_BYTE,st);return ct}let Ct={};Ct[i.TEXTURE_2D]=_t(i.TEXTURE_2D,i.TEXTURE_2D,1),Ct[i.TEXTURE_CUBE_MAP]=_t(i.TEXTURE_CUBE_MAP,i.TEXTURE_CUBE_MAP_POSITIVE_X,6),Ct[i.TEXTURE_2D_ARRAY]=_t(i.TEXTURE_2D_ARRAY,i.TEXTURE_2D_ARRAY,1,1),Ct[i.TEXTURE_3D]=_t(i.TEXTURE_3D,i.TEXTURE_3D,1,1),r.setClear(0,0,0,1),a.setClear(1),o.setClear(0),dt(i.DEPTH_TEST),a.setFunc(ys),Xe(!1),_e($c),dt(i.CULL_FACE),Ee(Zi);function dt(N){h[N]!==!0&&(i.enable(N),h[N]=!0)}function Mt(N){h[N]!==!1&&(i.disable(N),h[N]=!1)}function kt(N,nt){return f[N]!==nt?(i.bindFramebuffer(N,nt),f[N]=nt,N===i.DRAW_FRAMEBUFFER&&(f[i.FRAMEBUFFER]=nt),N===i.FRAMEBUFFER&&(f[i.DRAW_FRAMEBUFFER]=nt),!0):!1}function St(N,nt){let B=m,$=!1;if(N){B=d.get(nt),B===void 0&&(B=[],d.set(nt,B));let st=N.textures;if(B.length!==st.length||B[0]!==i.COLOR_ATTACHMENT0){for(let ct=0,Pt=st.length;ct<Pt;ct++)B[ct]=i.COLOR_ATTACHMENT0+ct;B.length=st.length,$=!0}}else B[0]!==i.BACK&&(B[0]=i.BACK,$=!0);$&&i.drawBuffers(B)}function Bt(N){return _!==N?(i.useProgram(N),_=N,!0):!1}let ee={[Ji]:i.FUNC_ADD,[fu]:i.FUNC_SUBTRACT,[pu]:i.FUNC_REVERSE_SUBTRACT};ee[mu]=i.MIN,ee[gu]=i.MAX;let qt={[xu]:i.ZERO,[vu]:i.ONE,[_u]:i.SRC_COLOR,[el]:i.SRC_ALPHA,[Eu]:i.SRC_ALPHA_SATURATE,[Su]:i.DST_COLOR,[bu]:i.DST_ALPHA,[yu]:i.ONE_MINUS_SRC_COLOR,[nl]:i.ONE_MINUS_SRC_ALPHA,[wu]:i.ONE_MINUS_DST_COLOR,[Mu]:i.ONE_MINUS_DST_ALPHA,[Tu]:i.CONSTANT_COLOR,[Au]:i.ONE_MINUS_CONSTANT_COLOR,[Ru]:i.CONSTANT_ALPHA,[Cu]:i.ONE_MINUS_CONSTANT_ALPHA};function Ee(N,nt,B,$,st,ct,Pt,Gt,at,Dt){if(N===Zi){g===!0&&(Mt(i.BLEND),g=!1);return}if(g===!1&&(dt(i.BLEND),g=!0),N!==du){if(N!==p||Dt!==C){if((y!==Ji||E!==Ji)&&(i.blendEquation(i.FUNC_ADD),y=Ji,E=Ji),Dt)switch(N){case Is:i.blendFuncSeparate(i.ONE,i.ONE_MINUS_SRC_ALPHA,i.ONE,i.ONE_MINUS_SRC_ALPHA);break;case jc:i.blendFunc(i.ONE,i.ONE);break;case Qc:i.blendFuncSeparate(i.ZERO,i.ONE_MINUS_SRC_COLOR,i.ZERO,i.ONE);break;case tl:i.blendFuncSeparate(i.DST_COLOR,i.ONE_MINUS_SRC_ALPHA,i.ZERO,i.ONE);break;default:Ht("WebGLState: Invalid blending: ",N);break}else switch(N){case Is:i.blendFuncSeparate(i.SRC_ALPHA,i.ONE_MINUS_SRC_ALPHA,i.ONE,i.ONE_MINUS_SRC_ALPHA);break;case jc:i.blendFuncSeparate(i.SRC_ALPHA,i.ONE,i.ONE,i.ONE);break;case Qc:Ht("WebGLState: SubtractiveBlending requires material.premultipliedAlpha = true");break;case tl:Ht("WebGLState: MultiplyBlending requires material.premultipliedAlpha = true");break;default:Ht("WebGLState: Invalid blending: ",N);break}A=null,w=null,T=null,v=null,M.set(0,0,0),D=0,p=N,C=Dt}return}st=st||nt,ct=ct||B,Pt=Pt||$,(nt!==y||st!==E)&&(i.blendEquationSeparate(ee[nt],ee[st]),y=nt,E=st),(B!==A||$!==w||ct!==T||Pt!==v)&&(i.blendFuncSeparate(qt[B],qt[$],qt[ct],qt[Pt]),A=B,w=$,T=ct,v=Pt),(Gt.equals(M)===!1||at!==D)&&(i.blendColor(Gt.r,Gt.g,Gt.b,at),M.copy(Gt),D=at),p=N,C=!1}function ve(N,nt){N.side===nn?Mt(i.CULL_FACE):dt(i.CULL_FACE);let B=N.side===Ce;nt&&(B=!B),Xe(B),N.blending===Is&&N.transparent===!1?Ee(Zi):Ee(N.blending,N.blendEquation,N.blendSrc,N.blendDst,N.blendEquationAlpha,N.blendSrcAlpha,N.blendDstAlpha,N.blendColor,N.blendAlpha,N.premultipliedAlpha),a.setFunc(N.depthFunc),a.setTest(N.depthTest),a.setMask(N.depthWrite),r.setMask(N.colorWrite);let $=N.stencilWrite;o.setTest($),$&&(o.setMask(N.stencilWriteMask),o.setFunc(N.stencilFunc,N.stencilRef,N.stencilFuncMask),o.setOp(N.stencilFail,N.stencilZFail,N.stencilZPass)),Ae(N.polygonOffset,N.polygonOffsetFactor,N.polygonOffsetUnits),N.alphaToCoverage===!0?dt(i.SAMPLE_ALPHA_TO_COVERAGE):Mt(i.SAMPLE_ALPHA_TO_COVERAGE)}function Xe(N){I!==N&&(N?i.frontFace(i.CW):i.frontFace(i.CCW),I=N)}function _e(N){N!==lu?(dt(i.CULL_FACE),N!==L&&(N===$c?i.cullFace(i.BACK):N===hu?i.cullFace(i.FRONT):i.cullFace(i.FRONT_AND_BACK))):Mt(i.CULL_FACE),L=N}function Mn(N){N!==H&&(F&&i.lineWidth(N),H=N)}function Ae(N,nt,B){N?(dt(i.POLYGON_OFFSET_FILL),(P!==nt||V!==B)&&(P=nt,V=B,a.getReversed()&&(nt=-nt,B=-B),i.polygonOffset(nt,B))):Mt(i.POLYGON_OFFSET_FILL)}function Kt(N){N?dt(i.SCISSOR_TEST):Mt(i.SCISSOR_TEST)}function ae(N){N===void 0&&(N=i.TEXTURE0+G-1),Z!==N&&(i.activeTexture(N),Z=N)}function an(N,nt,B){B===void 0&&(Z===null?B=i.TEXTURE0+G-1:B=Z);let $=j[B];$===void 0&&($={type:void 0,texture:void 0},j[B]=$),($.type!==N||$.texture!==nt)&&(Z!==B&&(i.activeTexture(B),Z=B),i.bindTexture(N,nt||Ct[N]),$.type=N,$.texture=nt)}function k(){let N=j[Z];N!==void 0&&N.type!==void 0&&(i.bindTexture(N.type,null),N.type=void 0,N.texture=void 0)}function on(){try{i.compressedTexImage2D(...arguments)}catch(N){Ht("WebGLState:",N)}}function ie(){try{i.compressedTexImage3D(...arguments)}catch(N){Ht("WebGLState:",N)}}function ye(){try{i.texSubImage2D(...arguments)}catch(N){Ht("WebGLState:",N)}}function ft(){try{i.texSubImage3D(...arguments)}catch(N){Ht("WebGLState:",N)}}function Pe(){try{i.compressedTexSubImage2D(...arguments)}catch(N){Ht("WebGLState:",N)}}function Nt(){try{i.compressedTexSubImage3D(...arguments)}catch(N){Ht("WebGLState:",N)}}function zt(){try{i.texStorage2D(...arguments)}catch(N){Ht("WebGLState:",N)}}function R(){try{i.texStorage3D(...arguments)}catch(N){Ht("WebGLState:",N)}}function b(){try{i.texImage2D(...arguments)}catch(N){Ht("WebGLState:",N)}}function W(){try{i.texImage3D(...arguments)}catch(N){Ht("WebGLState:",N)}}function rt(N){return u[N]!==void 0?u[N]:i.getParameter(N)}function it(N,nt){u[N]!==nt&&(i.pixelStorei(N,nt),u[N]=nt)}function lt(N){K.equals(N)===!1&&(i.scissor(N.x,N.y,N.z,N.w),K.copy(N))}function pt(N){ot.equals(N)===!1&&(i.viewport(N.x,N.y,N.z,N.w),ot.copy(N))}function Q(N,nt){let B=l.get(nt);B===void 0&&(B=new WeakMap,l.set(nt,B));let $=B.get(N);$===void 0&&($=i.getUniformBlockIndex(nt,N.name),i.uniformBlockBinding(nt,$,$),B.set(N,$))}function et(N,nt,B){let st=l.get(nt).get(N);c[st]!==B&&(i.bindBufferBase(i.UNIFORM_BUFFER,st,B),c[st]=B)}function ht(){i.disable(i.BLEND),i.disable(i.CULL_FACE),i.disable(i.DEPTH_TEST),i.disable(i.POLYGON_OFFSET_FILL),i.disable(i.SCISSOR_TEST),i.disable(i.STENCIL_TEST),i.disable(i.SAMPLE_ALPHA_TO_COVERAGE),i.blendEquation(i.FUNC_ADD),i.blendFunc(i.ONE,i.ZERO),i.blendFuncSeparate(i.ONE,i.ZERO,i.ONE,i.ZERO),i.blendColor(0,0,0,0),i.colorMask(!0,!0,!0,!0),i.clearColor(0,0,0,0),i.depthMask(!0),i.depthFunc(i.LESS),a.setReversed(!1),i.clearDepth(1),i.stencilMask(4294967295),i.stencilFunc(i.ALWAYS,0,4294967295),i.stencilOp(i.KEEP,i.KEEP,i.KEEP),i.clearStencil(0),i.cullFace(i.BACK),i.frontFace(i.CCW),i.polygonOffset(0,0),i.activeTexture(i.TEXTURE0),i.bindFramebuffer(i.FRAMEBUFFER,null),i.bindFramebuffer(i.DRAW_FRAMEBUFFER,null),i.bindFramebuffer(i.READ_FRAMEBUFFER,null),i.useProgram(null),i.lineWidth(1),i.scissor(0,0,i.canvas.width,i.canvas.height),i.viewport(0,0,i.canvas.width,i.canvas.height),i.pixelStorei(i.PACK_ALIGNMENT,4),i.pixelStorei(i.UNPACK_ALIGNMENT,4),i.pixelStorei(i.UNPACK_FLIP_Y_WEBGL,!1),i.pixelStorei(i.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),i.pixelStorei(i.UNPACK_COLORSPACE_CONVERSION_WEBGL,i.BROWSER_DEFAULT_WEBGL),i.pixelStorei(i.PACK_ROW_LENGTH,0),i.pixelStorei(i.PACK_SKIP_PIXELS,0),i.pixelStorei(i.PACK_SKIP_ROWS,0),i.pixelStorei(i.UNPACK_ROW_LENGTH,0),i.pixelStorei(i.UNPACK_IMAGE_HEIGHT,0),i.pixelStorei(i.UNPACK_SKIP_PIXELS,0),i.pixelStorei(i.UNPACK_SKIP_ROWS,0),i.pixelStorei(i.UNPACK_SKIP_IMAGES,0),h={},u={},Z=null,j={},f={},c={},d=new WeakMap,m=[],_=null,g=!1,p=null,y=null,A=null,w=null,E=null,T=null,v=null,M=new Lt(0,0,0),D=0,C=!1,I=null,L=null,H=null,P=null,V=null,K.set(0,0,i.canvas.width,i.canvas.height),ot.set(0,0,i.canvas.width,i.canvas.height),r.reset(),a.reset(),o.reset()}return{buffers:{color:r,depth:a,stencil:o},enable:dt,disable:Mt,bindFramebuffer:kt,drawBuffers:St,useProgram:Bt,setBlending:Ee,setMaterial:ve,setFlipSided:Xe,setCullFace:_e,setLineWidth:Mn,setPolygonOffset:Ae,setScissorTest:Kt,activeTexture:ae,bindTexture:an,unbindTexture:k,compressedTexImage2D:on,compressedTexImage3D:ie,texImage2D:b,texImage3D:W,pixelStorei:it,getParameter:rt,updateUBOMapping:Q,uniformBlockBinding:et,texStorage2D:zt,texStorage3D:R,texSubImage2D:ye,texSubImage3D:ft,compressedTexSubImage2D:Pe,compressedTexSubImage3D:Nt,scissor:lt,viewport:pt,reset:ht}}function $x(i,t,e,n,s,r,a){let o=t.has("WEBGL_multisampled_render_to_texture")?t.get("WEBGL_multisampled_render_to_texture"):null,c=typeof navigator>"u"?!1:/OculusBrowser/g.test(navigator.userAgent),l=new Ut,h=new WeakMap,u=new Set,f,d=new WeakMap,m=new Set,_=new FinalizationRegistry(R=>m.delete(R)),g=!1;try{g=typeof OffscreenCanvas<"u"&&new OffscreenCanvas(1,1).getContext("2d")!==null}catch{}function p(R,b){return g?new OffscreenCanvas(R,b):js("canvas")}function y(R,b,W){let rt=1,it=zt(R);if((it.width>W||it.height>W)&&(rt=W/Math.max(it.width,it.height)),rt<1)if(typeof HTMLImageElement<"u"&&R instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&R instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&R instanceof ImageBitmap||typeof VideoFrame<"u"&&R instanceof VideoFrame){let lt=Math.floor(rt*it.width),pt=Math.floor(rt*it.height);f===void 0&&(f=p(lt,pt));let Q=b?p(lt,pt):f;return Q.width=lt,Q.height=pt,Q.getContext("2d").drawImage(R,0,0,lt,pt),Ft("WebGLRenderer: Texture has been resized from ("+it.width+"x"+it.height+") to ("+lt+"x"+pt+")."),Q}else return"data"in R&&Ft("WebGLRenderer: Image in DataTexture is too big ("+it.width+"x"+it.height+")."),R;return R}function A(R){return R.generateMipmaps}function w(R){i.generateMipmap(R)}function E(R){return R.isWebGLCubeRenderTarget?i.TEXTURE_CUBE_MAP:R.isWebGL3DRenderTarget?i.TEXTURE_3D:R.isWebGLArrayRenderTarget||R.isCompressedArrayTexture?i.TEXTURE_2D_ARRAY:i.TEXTURE_2D}function T(R,b,W,rt,it,lt=!1){if(R!==null){if(i[R]!==void 0)return i[R];Ft("WebGLRenderer: Attempt to use non-existing WebGL internal format '"+R+"'")}let pt;rt&&(pt=t.get("EXT_texture_norm16"),pt||Ft("WebGLRenderer: Unable to use normalized textures without EXT_texture_norm16 extension"));let Q=b;if(b===i.RED&&(W===i.FLOAT&&(Q=i.R32F),W===i.HALF_FLOAT&&(Q=i.R16F),W===i.UNSIGNED_BYTE&&(Q=i.R8),W===i.UNSIGNED_SHORT&&pt&&(Q=pt.R16_EXT),W===i.SHORT&&pt&&(Q=pt.R16_SNORM_EXT)),b===i.RED_INTEGER&&(W===i.UNSIGNED_BYTE&&(Q=i.R8UI),W===i.UNSIGNED_SHORT&&(Q=i.R16UI),W===i.UNSIGNED_INT&&(Q=i.R32UI),W===i.BYTE&&(Q=i.R8I),W===i.SHORT&&(Q=i.R16I),W===i.INT&&(Q=i.R32I)),b===i.RG&&(W===i.FLOAT&&(Q=i.RG32F),W===i.HALF_FLOAT&&(Q=i.RG16F),W===i.UNSIGNED_BYTE&&(Q=i.RG8),W===i.UNSIGNED_SHORT&&pt&&(Q=pt.RG16_EXT),W===i.SHORT&&pt&&(Q=pt.RG16_SNORM_EXT)),b===i.RG_INTEGER&&(W===i.UNSIGNED_BYTE&&(Q=i.RG8UI),W===i.UNSIGNED_SHORT&&(Q=i.RG16UI),W===i.UNSIGNED_INT&&(Q=i.RG32UI),W===i.BYTE&&(Q=i.RG8I),W===i.SHORT&&(Q=i.RG16I),W===i.INT&&(Q=i.RG32I)),b===i.RGB_INTEGER&&(W===i.UNSIGNED_BYTE&&(Q=i.RGB8UI),W===i.UNSIGNED_SHORT&&(Q=i.RGB16UI),W===i.UNSIGNED_INT&&(Q=i.RGB32UI),W===i.BYTE&&(Q=i.RGB8I),W===i.SHORT&&(Q=i.RGB16I),W===i.INT&&(Q=i.RGB32I)),b===i.RGBA_INTEGER&&(W===i.UNSIGNED_BYTE&&(Q=i.RGBA8UI),W===i.UNSIGNED_SHORT&&(Q=i.RGBA16UI),W===i.UNSIGNED_INT&&(Q=i.RGBA32UI),W===i.BYTE&&(Q=i.RGBA8I),W===i.SHORT&&(Q=i.RGBA16I),W===i.INT&&(Q=i.RGBA32I)),b===i.RGB&&(W===i.UNSIGNED_SHORT&&pt&&(Q=pt.RGB16_EXT),W===i.SHORT&&pt&&(Q=pt.RGB16_SNORM_EXT),W===i.UNSIGNED_INT_5_9_9_9_REV&&(Q=i.RGB9_E5),W===i.UNSIGNED_INT_10F_11F_11F_REV&&(Q=i.R11F_G11F_B10F)),b===i.RGBA){let et=lt?$s:Qt.getTransfer(it);W===i.FLOAT&&(Q=i.RGBA32F),W===i.HALF_FLOAT&&(Q=i.RGBA16F),W===i.UNSIGNED_BYTE&&(Q=et===ue?i.SRGB8_ALPHA8:i.RGBA8),W===i.UNSIGNED_SHORT&&pt&&(Q=pt.RGBA16_EXT),W===i.SHORT&&pt&&(Q=pt.RGBA16_SNORM_EXT),W===i.UNSIGNED_SHORT_4_4_4_4&&(Q=i.RGBA4),W===i.UNSIGNED_SHORT_5_5_5_1&&(Q=i.RGB5_A1)}return(Q===i.R16F||Q===i.R32F||Q===i.RG16F||Q===i.RG32F||Q===i.RGBA16F||Q===i.RGBA32F)&&t.get("EXT_color_buffer_float"),Q}function v(R,b){let W;return R?b===null||b===Fn||b===$i?W=i.DEPTH24_STENCIL8:b===An?W=i.DEPTH32F_STENCIL8:b===Ls&&(W=i.DEPTH24_STENCIL8,Ft("DepthTexture: 16 bit depth attachment is not supported with stencil. Using 24-bit attachment.")):b===null||b===Fn||b===$i?W=i.DEPTH_COMPONENT24:b===An?W=i.DEPTH_COMPONENT32F:b===Ls&&(W=i.DEPTH_COMPONENT16),W}function M(R,b){return A(R)===!0||R.isFramebufferTexture&&R.minFilter!==Ge&&R.minFilter!==We?Math.log2(Math.max(b.width,b.height))+1:R.mipmaps.length>0?R.mipmaps.length:R.isCompressedTexture&&Array.isArray(R.image)?b.mipmaps.length:1}function D(R){let b=new WeakRef(R);n.get(R).__ref=b,m.add(b),_.register(R,b,b)}function C(R){let b=n.get(R).__ref;b!==void 0&&(m.delete(b),_.unregister(b))}function I(R){H(R.target)}function L(R){P(R.target)}function H(R){R.removeEventListener("dispose",I),C(R),G(R),R.isVideoTexture&&h.delete(R),R.isHTMLTexture&&u.delete(R)}function P(R){R.removeEventListener("dispose",L),C(R),Y(R)}function V(){for(let R of m){let b=R.deref();b!==void 0&&(b.isRenderTarget===!0?P(b):H(b))}m.clear(),u.clear()}function G(R){let b=n.get(R);if(b.__webglInit===void 0)return;let W=R.source,rt=d.get(W);if(rt){let it=rt[b.__cacheKey];it.usedTimes--,it.usedTimes===0&&F(R),Object.keys(rt).length===0&&d.delete(W)}n.remove(R)}function F(R){let b=n.get(R);i.deleteTexture(b.__webglTexture);let W=R.source,rt=d.get(W);delete rt[b.__cacheKey],a.memory.textures--}function Y(R){let b=n.get(R);b.__depthDisposeCallback&&b.__depthDisposeCallback();let W=R.depthTexture;if(W&&W.renderTarget===R&&H(W),R.isWebGLCubeRenderTarget)for(let it=0;it<6;it++){if(Array.isArray(b.__webglFramebuffer[it]))for(let lt=0;lt<b.__webglFramebuffer[it].length;lt++)i.deleteFramebuffer(b.__webglFramebuffer[it][lt]);else i.deleteFramebuffer(b.__webglFramebuffer[it]);b.__webglDepthbuffer&&i.deleteRenderbuffer(b.__webglDepthbuffer[it])}else{if(Array.isArray(b.__webglFramebuffer))for(let it=0;it<b.__webglFramebuffer.length;it++)i.deleteFramebuffer(b.__webglFramebuffer[it]);else i.deleteFramebuffer(b.__webglFramebuffer);if(b.__webglDepthbuffer&&i.deleteRenderbuffer(b.__webglDepthbuffer),b.__webglMultisampledFramebuffer&&i.deleteFramebuffer(b.__webglMultisampledFramebuffer),b.__webglColorRenderbuffer)for(let it=0;it<b.__webglColorRenderbuffer.length;it++)b.__webglColorRenderbuffer[it]&&i.deleteRenderbuffer(b.__webglColorRenderbuffer[it]);b.__webglDepthRenderbuffer&&i.deleteRenderbuffer(b.__webglDepthRenderbuffer)}let rt=R.textures;for(let it=0,lt=rt.length;it<lt;it++){let pt=n.get(rt[it]);pt.__webglTexture&&(i.deleteTexture(pt.__webglTexture),a.memory.textures--),n.remove(rt[it])}n.remove(R)}let z=0;function Z(){z=0}function j(){return z}function ut(R){z=R}function Et(){let R=z;return R>=s.maxTextures&&Ft("WebGLTextures: Trying to use "+(R+1)+" texture units while this GPU supports only "+s.maxTextures),z+=1,R}function K(R){let b=[];return b.push(R.wrapS),b.push(R.wrapT),b.push(R.wrapR||0),b.push(R.magFilter),b.push(R.minFilter),b.push(R.anisotropy),b.push(R.internalFormat),b.push(R.format),b.push(R.type),b.push(R.generateMipmaps),b.push(R.mipmapsAutoUpdate),b.push(R.premultiplyAlpha),b.push(R.flipY),b.push(R.unpackAlignment),b.push(R.colorSpace),b.join()}function ot(R,b){let W=n.get(R);if(R.isVideoTexture&&Pe(R),R.isRenderTargetTexture===!1&&R.isExternalTexture!==!0&&R.version>0&&W.__version!==R.version){let rt=R.image;if(rt===null)Ft("WebGLRenderer: Texture marked for update but no image data found.");else if(rt.complete===!1)Ft("WebGLRenderer: Texture marked for update but image is incomplete");else{ve(W,R,b);return}}else R.isExternalTexture&&(W.__webglTexture=R.sourceTexture?R.sourceTexture:null);e.bindTexture(i.TEXTURE_2D,W.__webglTexture,i.TEXTURE0+b)}function _t(R,b){let W=n.get(R);if(R.isRenderTargetTexture===!1&&R.version>0&&W.__version!==R.version){ve(W,R,b);return}else R.isExternalTexture&&(W.__webglTexture=R.sourceTexture?R.sourceTexture:null);e.bindTexture(i.TEXTURE_2D_ARRAY,W.__webglTexture,i.TEXTURE0+b)}function Ct(R,b){let W=n.get(R);if(R.isRenderTargetTexture===!1&&R.version>0&&W.__version!==R.version){ve(W,R,b);return}e.bindTexture(i.TEXTURE_3D,W.__webglTexture,i.TEXTURE0+b)}function dt(R,b){let W=n.get(R);if(R.version>0&&W.__version!==R.version){Xe(W,R,b);return}e.bindTexture(i.TEXTURE_CUBE_MAP,W.__webglTexture,i.TEXTURE0+b)}let Mt={[Ea]:i.REPEAT,[gn]:i.CLAMP_TO_EDGE,[Ta]:i.MIRRORED_REPEAT},kt={[Ge]:i.NEAREST,[Nu]:i.NEAREST_MIPMAP_NEAREST,[Er]:i.NEAREST_MIPMAP_LINEAR,[We]:i.LINEAR,[Qa]:i.LINEAR_MIPMAP_NEAREST,[li]:i.LINEAR_MIPMAP_LINEAR},St={[Uu]:i.NEVER,[bl]:i.ALWAYS,[Fu]:i.LESS,[_l]:i.LEQUAL,[Ou]:i.EQUAL,[yl]:i.GEQUAL,[Bu]:i.GREATER,[ku]:i.NOTEQUAL};function Bt(R,b){if(b.type===An&&t.has("OES_texture_float_linear")===!1&&(b.magFilter===We||b.magFilter===Qa||b.magFilter===Er||b.magFilter===li||b.minFilter===We||b.minFilter===Qa||b.minFilter===Er||b.minFilter===li)&&Ft("WebGLRenderer: Unable to use linear filtering with floating point textures. OES_texture_float_linear not supported on this device."),i.texParameteri(R,i.TEXTURE_WRAP_S,Mt[b.wrapS]),i.texParameteri(R,i.TEXTURE_WRAP_T,Mt[b.wrapT]),(R===i.TEXTURE_3D||R===i.TEXTURE_2D_ARRAY)&&i.texParameteri(R,i.TEXTURE_WRAP_R,Mt[b.wrapR]),i.texParameteri(R,i.TEXTURE_MAG_FILTER,kt[b.magFilter]),i.texParameteri(R,i.TEXTURE_MIN_FILTER,kt[b.minFilter]),b.compareFunction&&(i.texParameteri(R,i.TEXTURE_COMPARE_MODE,i.COMPARE_REF_TO_TEXTURE),i.texParameteri(R,i.TEXTURE_COMPARE_FUNC,St[b.compareFunction])),t.has("EXT_texture_filter_anisotropic")===!0){if(b.magFilter===Ge||b.minFilter!==Er&&b.minFilter!==li||b.type===An&&t.has("OES_texture_float_linear")===!1)return;if(b.anisotropy>1||n.get(b).__currentAnisotropy){let W=t.get("EXT_texture_filter_anisotropic");i.texParameterf(R,W.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(b.anisotropy,s.getMaxAnisotropy())),n.get(b).__currentAnisotropy=b.anisotropy}}}function ee(R,b){let W=!1;R.__webglInit===void 0&&(R.__webglInit=!0,b.addEventListener("dispose",I),D(b));let rt=b.source,it=d.get(rt);it===void 0&&(it={},d.set(rt,it));let lt=K(b);if(lt!==R.__cacheKey){it[lt]===void 0&&(it[lt]={texture:i.createTexture(),usedTimes:0},a.memory.textures++,W=!0),it[lt].usedTimes++;let pt=it[R.__cacheKey];pt!==void 0&&(it[R.__cacheKey].usedTimes--,pt.usedTimes===0&&F(b)),R.__cacheKey=lt,R.__webglTexture=it[lt].texture}return W}function qt(R,b,W){return Math.floor(Math.floor(R/W)/b)}function Ee(R,b,W,rt){let lt=R.updateRanges;if(lt.length===0)e.texSubImage2D(i.TEXTURE_2D,0,0,0,b.width,b.height,W,rt,b.data);else{lt.sort((N,nt)=>N.start-nt.start);let pt=0;for(let N=1;N<lt.length;N++){let nt=lt[pt],B=lt[N],$=nt.start+nt.count,st=qt(B.start,b.width,4),ct=qt(nt.start,b.width,4);B.start<=$+1&&st===ct&&qt(B.start+B.count-1,b.width,4)===st?nt.count=Math.max(nt.count,B.start+B.count-nt.start):(++pt,lt[pt]=B)}lt.length=pt+1;let Q=e.getParameter(i.UNPACK_ROW_LENGTH),et=e.getParameter(i.UNPACK_SKIP_PIXELS),ht=e.getParameter(i.UNPACK_SKIP_ROWS);e.pixelStorei(i.UNPACK_ROW_LENGTH,b.width);for(let N=0,nt=lt.length;N<nt;N++){let B=lt[N],$=Math.floor(B.start/4),st=Math.ceil(B.count/4),ct=$%b.width,Pt=Math.floor($/b.width),Gt=st,at=1;e.pixelStorei(i.UNPACK_SKIP_PIXELS,ct),e.pixelStorei(i.UNPACK_SKIP_ROWS,Pt),e.texSubImage2D(i.TEXTURE_2D,0,ct,Pt,Gt,at,W,rt,b.data)}R.clearUpdateRanges(),e.pixelStorei(i.UNPACK_ROW_LENGTH,Q),e.pixelStorei(i.UNPACK_SKIP_PIXELS,et),e.pixelStorei(i.UNPACK_SKIP_ROWS,ht)}}function ve(R,b,W){let rt=i.TEXTURE_2D;(b.isDataArrayTexture||b.isCompressedArrayTexture)&&(rt=i.TEXTURE_2D_ARRAY),b.isData3DTexture&&(rt=i.TEXTURE_3D);let it=ee(R,b),lt=b.source;e.bindTexture(rt,R.__webglTexture,i.TEXTURE0+W);let pt=n.get(lt);if(lt.version!==pt.__version||it===!0){if(e.activeTexture(i.TEXTURE0+W),(typeof ImageBitmap<"u"&&b.image instanceof ImageBitmap)===!1){let at=Qt.getPrimaries(Qt.workingColorSpace),Dt=b.colorSpace===ui?null:Qt.getPrimaries(b.colorSpace),Yt=b.colorSpace===ui||at===Dt?i.NONE:i.BROWSER_DEFAULT_WEBGL;e.pixelStorei(i.UNPACK_FLIP_Y_WEBGL,b.flipY),e.pixelStorei(i.UNPACK_PREMULTIPLY_ALPHA_WEBGL,b.premultiplyAlpha),e.pixelStorei(i.UNPACK_COLORSPACE_CONVERSION_WEBGL,Yt)}e.pixelStorei(i.UNPACK_ALIGNMENT,b.unpackAlignment);let et=y(b.image,!1,s.maxTextureSize);et=Nt(b,et);let ht=r.convert(b.format,b.colorSpace),N=r.convert(b.type),nt=T(b.internalFormat,ht,N,b.normalized,b.colorSpace,b.isVideoTexture);Bt(rt,b);let B,$=b.mipmaps,st=b.isVideoTexture!==!0,ct=pt.__version===void 0||it===!0,Pt=lt.dataReady,Gt=M(b,et);if(b.isDepthTexture)nt=v(b.format===hi,b.type),ct&&(st?e.texStorage2D(i.TEXTURE_2D,1,nt,et.width,et.height):e.texImage2D(i.TEXTURE_2D,0,nt,et.width,et.height,0,ht,N,null));else if(b.isDataTexture)if($.length>0){st&&ct&&e.texStorage2D(i.TEXTURE_2D,Gt,nt,$[0].width,$[0].height);for(let at=0,Dt=$.length;at<Dt;at++)B=$[at],st?Pt&&e.texSubImage2D(i.TEXTURE_2D,at,0,0,B.width,B.height,ht,N,B.data):e.texImage2D(i.TEXTURE_2D,at,nt,B.width,B.height,0,ht,N,B.data);b.generateMipmaps=!1}else st?(ct&&e.texStorage2D(i.TEXTURE_2D,Gt,nt,et.width,et.height),Pt&&Ee(b,et,ht,N)):e.texImage2D(i.TEXTURE_2D,0,nt,et.width,et.height,0,ht,N,et.data);else if(b.isCompressedTexture)if(b.isCompressedArrayTexture){st&&ct&&e.texStorage3D(i.TEXTURE_2D_ARRAY,Gt,nt,$[0].width,$[0].height,et.depth);for(let at=0,Dt=$.length;at<Dt;at++)if(B=$[at],b.format!==Bn)if(ht!==null)if(st){if(Pt)if(b.layerUpdates.size>0){let Yt=Il(B.width,B.height,b.format,b.type);for(let yt of b.layerUpdates){let de=B.data.subarray(yt*Yt/B.data.BYTES_PER_ELEMENT,(yt+1)*Yt/B.data.BYTES_PER_ELEMENT);e.compressedTexSubImage3D(i.TEXTURE_2D_ARRAY,at,0,0,yt,B.width,B.height,1,ht,de)}}else e.compressedTexSubImage3D(i.TEXTURE_2D_ARRAY,at,0,0,0,B.width,B.height,et.depth,ht,B.data)}else e.compressedTexImage3D(i.TEXTURE_2D_ARRAY,at,nt,B.width,B.height,et.depth,0,B.data,0,0);else Ft("WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()");else st?Pt&&e.texSubImage3D(i.TEXTURE_2D_ARRAY,at,0,0,0,B.width,B.height,et.depth,ht,N,B.data):e.texImage3D(i.TEXTURE_2D_ARRAY,at,nt,B.width,B.height,et.depth,0,ht,N,B.data);b.layerUpdates.size>0&&b.clearLayerUpdates()}else{st&&ct&&e.texStorage2D(i.TEXTURE_2D,Gt,nt,$[0].width,$[0].height);for(let at=0,Dt=$.length;at<Dt;at++)B=$[at],b.format!==Bn?ht!==null?st?Pt&&e.compressedTexSubImage2D(i.TEXTURE_2D,at,0,0,B.width,B.height,ht,B.data):e.compressedTexImage2D(i.TEXTURE_2D,at,nt,B.width,B.height,0,B.data):Ft("WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()"):st?Pt&&e.texSubImage2D(i.TEXTURE_2D,at,0,0,B.width,B.height,ht,N,B.data):e.texImage2D(i.TEXTURE_2D,at,nt,B.width,B.height,0,ht,N,B.data)}else if(b.isDataArrayTexture)if(st){if(ct&&e.texStorage3D(i.TEXTURE_2D_ARRAY,Gt,nt,et.width,et.height,et.depth),Pt)if(b.layerUpdates.size>0){let at=Il(et.width,et.height,b.format,b.type);for(let Dt of b.layerUpdates){let Yt=et.data.subarray(Dt*at/et.data.BYTES_PER_ELEMENT,(Dt+1)*at/et.data.BYTES_PER_ELEMENT);e.texSubImage3D(i.TEXTURE_2D_ARRAY,0,0,0,Dt,et.width,et.height,1,ht,N,Yt)}b.clearLayerUpdates()}else e.texSubImage3D(i.TEXTURE_2D_ARRAY,0,0,0,0,et.width,et.height,et.depth,ht,N,et.data)}else e.texImage3D(i.TEXTURE_2D_ARRAY,0,nt,et.width,et.height,et.depth,0,ht,N,et.data);else if(b.isData3DTexture)st?(ct&&e.texStorage3D(i.TEXTURE_3D,Gt,nt,et.width,et.height,et.depth),Pt&&e.texSubImage3D(i.TEXTURE_3D,0,0,0,0,et.width,et.height,et.depth,ht,N,et.data)):e.texImage3D(i.TEXTURE_3D,0,nt,et.width,et.height,et.depth,0,ht,N,et.data);else if(b.isFramebufferTexture){if(ct)if(st)e.texStorage2D(i.TEXTURE_2D,Gt,nt,et.width,et.height);else{let at=et.width,Dt=et.height;for(let Yt=0;Yt<Gt;Yt++)e.texImage2D(i.TEXTURE_2D,Yt,nt,at,Dt,0,ht,N,null),at>>=1,Dt>>=1}}else if(b.isHTMLTexture){if("texElementImage2D"in i){let at=i.canvas;if(at.hasAttribute("layoutsubtree")||at.setAttribute("layoutsubtree","true"),et.parentNode!==at){at.appendChild(et),u.add(b),at.onpaint=Dt=>{let Yt=Dt.changedElements;for(let yt of u)Yt.includes(yt.image)&&(yt.needsUpdate=!0)},at.requestPaint();return}if(i.texElementImage2D.length===3)i.texElementImage2D(i.TEXTURE_2D,i.RGBA8,et);else{let Yt=i.RGBA,yt=i.RGBA,de=i.UNSIGNED_BYTE;i.texElementImage2D(i.TEXTURE_2D,0,Yt,yt,de,et)}i.texParameteri(i.TEXTURE_2D,i.TEXTURE_MIN_FILTER,i.LINEAR),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_WRAP_S,i.CLAMP_TO_EDGE),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_WRAP_T,i.CLAMP_TO_EDGE)}}else if($.length>0){if(st&&ct){let at=zt($[0]);e.texStorage2D(i.TEXTURE_2D,Gt,nt,at.width,at.height)}for(let at=0,Dt=$.length;at<Dt;at++)B=$[at],st?Pt&&e.texSubImage2D(i.TEXTURE_2D,at,0,0,ht,N,B):e.texImage2D(i.TEXTURE_2D,at,nt,ht,N,B);b.generateMipmaps=!1}else if(st){if(ct){let at=zt(et);e.texStorage2D(i.TEXTURE_2D,Gt,nt,at.width,at.height)}Pt&&e.texSubImage2D(i.TEXTURE_2D,0,0,0,ht,N,et)}else e.texImage2D(i.TEXTURE_2D,0,nt,ht,N,et);A(b)&&b.mipmapsAutoUpdate===!0&&w(rt),pt.__version=lt.version,b.onUpdate&&b.onUpdate(b)}R.__version=b.version}function Xe(R,b,W){if(b.image.length!==6)return;let rt=ee(R,b),it=b.source;e.bindTexture(i.TEXTURE_CUBE_MAP,R.__webglTexture,i.TEXTURE0+W);let lt=n.get(it);if(it.version!==lt.__version||rt===!0){e.activeTexture(i.TEXTURE0+W);let pt=Qt.getPrimaries(Qt.workingColorSpace),Q=b.colorSpace===ui?null:Qt.getPrimaries(b.colorSpace),et=b.colorSpace===ui||pt===Q?i.NONE:i.BROWSER_DEFAULT_WEBGL;e.pixelStorei(i.UNPACK_FLIP_Y_WEBGL,b.flipY),e.pixelStorei(i.UNPACK_PREMULTIPLY_ALPHA_WEBGL,b.premultiplyAlpha),e.pixelStorei(i.UNPACK_ALIGNMENT,b.unpackAlignment),e.pixelStorei(i.UNPACK_COLORSPACE_CONVERSION_WEBGL,et);let ht=b.isCompressedTexture||b.image[0].isCompressedTexture,N=b.image[0]&&b.image[0].isDataTexture,nt=[];for(let yt=0;yt<6;yt++)!ht&&!N?nt[yt]=y(b.image[yt],!0,s.maxCubemapSize):nt[yt]=N?b.image[yt].image:b.image[yt],nt[yt]=Nt(b,nt[yt]);let B=nt[0],$=r.convert(b.format,b.colorSpace),st=r.convert(b.type),ct=T(b.internalFormat,$,st,b.normalized,b.colorSpace),Pt=b.isVideoTexture!==!0,Gt=lt.__version===void 0||rt===!0,at=it.dataReady,Dt=M(b,B);Bt(i.TEXTURE_CUBE_MAP,b);let Yt;if(b.isDepthTexture){if(ct=v(b.format===hi,b.type),Gt)if(Pt)e.texStorage2D(i.TEXTURE_CUBE_MAP,1,ct,B.width,B.height);else for(let yt=0;yt<6;yt++)e.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+yt,0,ct,B.width,B.height,0,$,st,null)}else if(ht){Pt&&Gt&&e.texStorage2D(i.TEXTURE_CUBE_MAP,Dt,ct,B.width,B.height);for(let yt=0;yt<6;yt++){Yt=nt[yt].mipmaps;for(let de=0;de<Yt.length;de++){let ze=Yt[de];b.format!==Bn?$!==null?Pt?at&&e.compressedTexSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+yt,de,0,0,ze.width,ze.height,$,ze.data):e.compressedTexImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+yt,de,ct,ze.width,ze.height,0,ze.data):Ft("WebGLRenderer: Attempt to load unsupported compressed texture format in .setTextureCube()"):Pt?at&&e.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+yt,de,0,0,ze.width,ze.height,$,st,ze.data):e.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+yt,de,ct,ze.width,ze.height,0,$,st,ze.data)}}}else{if(Yt=b.mipmaps,Pt&&Gt){Yt.length>0&&Dt++;let yt=zt(nt[0]);e.texStorage2D(i.TEXTURE_CUBE_MAP,Dt,ct,yt.width,yt.height)}for(let yt=0;yt<6;yt++)if(N){Pt?at&&e.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+yt,0,0,0,nt[yt].width,nt[yt].height,$,st,nt[yt].data):e.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+yt,0,ct,nt[yt].width,nt[yt].height,0,$,st,nt[yt].data);for(let de=0;de<Yt.length;de++){let mi=Yt[de].image[yt].image;Pt?at&&e.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+yt,de+1,0,0,mi.width,mi.height,$,st,mi.data):e.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+yt,de+1,ct,mi.width,mi.height,0,$,st,mi.data)}}else{Pt?at&&e.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+yt,0,0,0,$,st,nt[yt]):e.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+yt,0,ct,$,st,nt[yt]);for(let de=0;de<Yt.length;de++){let ze=Yt[de];Pt?at&&e.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+yt,de+1,0,0,$,st,ze.image[yt]):e.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+yt,de+1,ct,$,st,ze.image[yt])}}}A(b)&&b.mipmapsAutoUpdate===!0&&w(i.TEXTURE_CUBE_MAP),lt.__version=it.version,b.onUpdate&&b.onUpdate(b)}R.__version=b.version}function _e(R,b,W,rt,it,lt){let pt=r.convert(W.format,W.colorSpace),Q=r.convert(W.type),et=T(W.internalFormat,pt,Q,W.normalized,W.colorSpace),ht=n.get(b),N=n.get(W);if(N.__renderTarget=b,!ht.__hasExternalTextures){let nt=Math.max(1,b.width>>lt),B=Math.max(1,b.height>>lt);it===i.TEXTURE_3D||it===i.TEXTURE_2D_ARRAY?e.texImage3D(it,lt,et,nt,B,b.depth,0,pt,Q,null):e.texImage2D(it,lt,et,nt,B,0,pt,Q,null)}e.bindFramebuffer(i.FRAMEBUFFER,R),ft(b)?o.framebufferTexture2DMultisampleEXT(i.FRAMEBUFFER,rt,it,N.__webglTexture,0,ye(b)):(it===i.TEXTURE_2D||it>=i.TEXTURE_CUBE_MAP_POSITIVE_X&&it<=i.TEXTURE_CUBE_MAP_NEGATIVE_Z)&&i.framebufferTexture2D(i.FRAMEBUFFER,rt,it,N.__webglTexture,lt),e.bindFramebuffer(i.FRAMEBUFFER,null)}function Mn(R,b,W){if(i.bindRenderbuffer(i.RENDERBUFFER,R),b.depthBuffer){let rt=b.depthTexture,it=rt&&rt.isDepthTexture?rt.type:null,lt=v(b.stencilBuffer,it),pt=b.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT;ft(b)?o.renderbufferStorageMultisampleEXT(i.RENDERBUFFER,ye(b),lt,b.width,b.height):W?i.renderbufferStorageMultisample(i.RENDERBUFFER,ye(b),lt,b.width,b.height):i.renderbufferStorage(i.RENDERBUFFER,lt,b.width,b.height),i.framebufferRenderbuffer(i.FRAMEBUFFER,pt,i.RENDERBUFFER,R)}else{let rt=b.textures;for(let it=0;it<rt.length;it++){let lt=rt[it],pt=r.convert(lt.format,lt.colorSpace),Q=r.convert(lt.type),et=T(lt.internalFormat,pt,Q,lt.normalized,lt.colorSpace);ft(b)?o.renderbufferStorageMultisampleEXT(i.RENDERBUFFER,ye(b),et,b.width,b.height):W?i.renderbufferStorageMultisample(i.RENDERBUFFER,ye(b),et,b.width,b.height):i.renderbufferStorage(i.RENDERBUFFER,et,b.width,b.height)}}i.bindRenderbuffer(i.RENDERBUFFER,null)}function Ae(R,b,W){let rt=b.isWebGLCubeRenderTarget===!0;if(e.bindFramebuffer(i.FRAMEBUFFER,R),!(b.depthTexture&&b.depthTexture.isDepthTexture))throw new Error("THREE.WebGLTextures: renderTarget.depthTexture must be an instance of THREE.DepthTexture.");let it=n.get(b.depthTexture);it.__renderTarget=b;let lt=rt?b.depthTexture.image[0]:b.depthTexture.image;(!it.__webglTexture||lt.width!==b.width||lt.height!==b.height)&&(lt.width=b.width,lt.height=b.height,b.depthTexture.needsUpdate=!0),rt?dt(b.depthTexture,0):ot(b.depthTexture,0);let pt=it.__webglTexture,Q=ye(b),et=rt?i.TEXTURE_CUBE_MAP_POSITIVE_X+W:i.TEXTURE_2D,ht=b.depthTexture.format===hi?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT;if(b.depthTexture.format===ri)ft(b)?o.framebufferTexture2DMultisampleEXT(i.FRAMEBUFFER,ht,et,pt,0,Q):i.framebufferTexture2D(i.FRAMEBUFFER,ht,et,pt,0);else if(b.depthTexture.format===hi)ft(b)?o.framebufferTexture2DMultisampleEXT(i.FRAMEBUFFER,ht,et,pt,0,Q):i.framebufferTexture2D(i.FRAMEBUFFER,ht,et,pt,0);else throw new Error("THREE.WebGLTextures: Unknown depthTexture format.")}function Kt(R){let b=n.get(R),W=R.isWebGLCubeRenderTarget===!0;if(b.__boundDepthTexture!==R.depthTexture){let rt=R.depthTexture;if(b.__depthDisposeCallback&&b.__depthDisposeCallback(),rt){let it=()=>{delete b.__boundDepthTexture,delete b.__depthDisposeCallback,rt.removeEventListener("dispose",it)};rt.addEventListener("dispose",it),b.__depthDisposeCallback=it}b.__boundDepthTexture=rt}if(R.depthTexture&&!b.__autoAllocateDepthBuffer)if(W)for(let rt=0;rt<6;rt++)Ae(b.__webglFramebuffer[rt],R,rt);else R.texture.mipmaps.length>0?Ae(b.__webglFramebuffer[0],R,0):Ae(b.__webglFramebuffer,R,0);else if(W){b.__webglDepthbuffer=[];for(let rt=0;rt<6;rt++)if(e.bindFramebuffer(i.FRAMEBUFFER,b.__webglFramebuffer[rt]),b.__webglDepthbuffer[rt]===void 0)b.__webglDepthbuffer[rt]=i.createRenderbuffer(),Mn(b.__webglDepthbuffer[rt],R,!1);else{let it=R.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT,lt=b.__webglDepthbuffer[rt];i.bindRenderbuffer(i.RENDERBUFFER,lt),i.framebufferRenderbuffer(i.FRAMEBUFFER,it,i.RENDERBUFFER,lt)}}else if(R.texture.mipmaps.length>0?e.bindFramebuffer(i.FRAMEBUFFER,b.__webglFramebuffer[0]):e.bindFramebuffer(i.FRAMEBUFFER,b.__webglFramebuffer),b.__webglDepthbuffer===void 0)b.__webglDepthbuffer=i.createRenderbuffer(),Mn(b.__webglDepthbuffer,R,!1);else{let it=R.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT,lt=b.__webglDepthbuffer;i.bindRenderbuffer(i.RENDERBUFFER,lt),i.framebufferRenderbuffer(i.FRAMEBUFFER,it,i.RENDERBUFFER,lt)}e.bindFramebuffer(i.FRAMEBUFFER,null)}function ae(R,b,W){let rt=n.get(R);b!==void 0&&_e(rt.__webglFramebuffer,R,R.texture,i.COLOR_ATTACHMENT0,i.TEXTURE_2D,0),W!==void 0&&Kt(R)}function an(R){let b=R.texture,W=n.get(R),rt=n.get(b);R.addEventListener("dispose",L),D(R);let it=R.textures,lt=R.isWebGLCubeRenderTarget===!0,pt=it.length>1;if(pt||(rt.__webglTexture===void 0&&(rt.__webglTexture=i.createTexture()),rt.__version=b.version,a.memory.textures++),lt){W.__webglFramebuffer=[];for(let Q=0;Q<6;Q++)if(b.mipmaps.length>0){W.__webglFramebuffer[Q]=[];for(let et=0;et<b.mipmaps.length;et++)W.__webglFramebuffer[Q][et]=i.createFramebuffer()}else W.__webglFramebuffer[Q]=i.createFramebuffer()}else{if(b.mipmaps.length>0){W.__webglFramebuffer=[];for(let Q=0;Q<b.mipmaps.length;Q++)W.__webglFramebuffer[Q]=i.createFramebuffer()}else W.__webglFramebuffer=i.createFramebuffer();if(pt)for(let Q=0,et=it.length;Q<et;Q++){let ht=n.get(it[Q]);ht.__webglTexture===void 0&&(ht.__webglTexture=i.createTexture(),a.memory.textures++)}if(R.samples>0&&ft(R)===!1){W.__webglMultisampledFramebuffer=i.createFramebuffer(),W.__webglColorRenderbuffer=[],e.bindFramebuffer(i.FRAMEBUFFER,W.__webglMultisampledFramebuffer);for(let Q=0;Q<it.length;Q++){let et=it[Q];W.__webglColorRenderbuffer[Q]=i.createRenderbuffer(),i.bindRenderbuffer(i.RENDERBUFFER,W.__webglColorRenderbuffer[Q]);let ht=r.convert(et.format,et.colorSpace),N=r.convert(et.type),nt=T(et.internalFormat,ht,N,et.normalized,et.colorSpace,R.isXRRenderTarget===!0),B=ye(R);i.renderbufferStorageMultisample(i.RENDERBUFFER,B,nt,R.width,R.height),i.framebufferRenderbuffer(i.FRAMEBUFFER,i.COLOR_ATTACHMENT0+Q,i.RENDERBUFFER,W.__webglColorRenderbuffer[Q])}i.bindRenderbuffer(i.RENDERBUFFER,null),R.depthBuffer&&(W.__webglDepthRenderbuffer=i.createRenderbuffer(),Mn(W.__webglDepthRenderbuffer,R,!0)),e.bindFramebuffer(i.FRAMEBUFFER,null)}}if(lt){e.bindTexture(i.TEXTURE_CUBE_MAP,rt.__webglTexture),Bt(i.TEXTURE_CUBE_MAP,b);for(let Q=0;Q<6;Q++)if(b.mipmaps.length>0)for(let et=0;et<b.mipmaps.length;et++)_e(W.__webglFramebuffer[Q][et],R,b,i.COLOR_ATTACHMENT0,i.TEXTURE_CUBE_MAP_POSITIVE_X+Q,et);else _e(W.__webglFramebuffer[Q],R,b,i.COLOR_ATTACHMENT0,i.TEXTURE_CUBE_MAP_POSITIVE_X+Q,0);A(b)?w(i.TEXTURE_CUBE_MAP):b.mipmaps.length>0&&i.texParameteri(i.TEXTURE_CUBE_MAP,i.TEXTURE_MAX_LEVEL,b.mipmaps.length-1),e.unbindTexture()}else if(pt){for(let Q=0,et=it.length;Q<et;Q++){let ht=it[Q],N=n.get(ht),nt=i.TEXTURE_2D;(R.isWebGL3DRenderTarget||R.isWebGLArrayRenderTarget)&&(nt=R.isWebGL3DRenderTarget?i.TEXTURE_3D:i.TEXTURE_2D_ARRAY),e.bindTexture(nt,N.__webglTexture),Bt(nt,ht),_e(W.__webglFramebuffer,R,ht,i.COLOR_ATTACHMENT0+Q,nt,0),A(ht)&&w(nt)}e.unbindTexture()}else{let Q=i.TEXTURE_2D;if((R.isWebGL3DRenderTarget||R.isWebGLArrayRenderTarget)&&(Q=R.isWebGL3DRenderTarget?i.TEXTURE_3D:i.TEXTURE_2D_ARRAY),e.bindTexture(Q,rt.__webglTexture),Bt(Q,b),b.mipmaps.length>0)for(let et=0;et<b.mipmaps.length;et++)_e(W.__webglFramebuffer[et],R,b,i.COLOR_ATTACHMENT0,Q,et);else _e(W.__webglFramebuffer,R,b,i.COLOR_ATTACHMENT0,Q,0);A(b)?w(Q):b.mipmaps.length>0&&i.texParameteri(Q,i.TEXTURE_MAX_LEVEL,b.mipmaps.length-1),e.unbindTexture()}R.depthBuffer&&Kt(R)}function k(R){let b=R.textures;for(let W=0,rt=b.length;W<rt;W++){let it=b[W];if(A(it)&&it.mipmapsAutoUpdate===!0){let lt=E(R),pt=n.get(it).__webglTexture;e.bindTexture(lt,pt),w(lt),e.unbindTexture()}}}let on=[];function ie(R){if(R.samples>0){if(ft(R)===!1){let b=R.textures,W=R.width,rt=R.height,it=i.COLOR_BUFFER_BIT,lt=R.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT,pt=n.get(R),Q=b.length>1;if(Q)for(let ht=0;ht<b.length;ht++)e.bindFramebuffer(i.FRAMEBUFFER,pt.__webglMultisampledFramebuffer),i.framebufferRenderbuffer(i.FRAMEBUFFER,i.COLOR_ATTACHMENT0+ht,i.RENDERBUFFER,null),e.bindFramebuffer(i.FRAMEBUFFER,pt.__webglFramebuffer),i.framebufferTexture2D(i.DRAW_FRAMEBUFFER,i.COLOR_ATTACHMENT0+ht,i.TEXTURE_2D,null,0);e.bindFramebuffer(i.READ_FRAMEBUFFER,pt.__webglMultisampledFramebuffer),R.texture.mipmaps.length>0?e.bindFramebuffer(i.DRAW_FRAMEBUFFER,pt.__webglFramebuffer[0]):e.bindFramebuffer(i.DRAW_FRAMEBUFFER,pt.__webglFramebuffer);for(let ht=0;ht<b.length;ht++){if(R.resolveDepthBuffer&&(R.depthBuffer&&(it|=i.DEPTH_BUFFER_BIT),R.stencilBuffer&&R.resolveStencilBuffer&&(it|=i.STENCIL_BUFFER_BIT)),Q){i.framebufferRenderbuffer(i.READ_FRAMEBUFFER,i.COLOR_ATTACHMENT0,i.RENDERBUFFER,pt.__webglColorRenderbuffer[ht]);let N=n.get(b[ht]).__webglTexture;i.framebufferTexture2D(i.DRAW_FRAMEBUFFER,i.COLOR_ATTACHMENT0,i.TEXTURE_2D,N,0)}i.blitFramebuffer(0,0,W,rt,0,0,W,rt,it,i.NEAREST),c===!0&&(on.length=0,on.push(i.COLOR_ATTACHMENT0+ht),R.depthBuffer&&R.storeMultisampledDepthBuffer===!1&&on.push(lt),i.invalidateFramebuffer(i.READ_FRAMEBUFFER,on))}if(e.bindFramebuffer(i.READ_FRAMEBUFFER,null),e.bindFramebuffer(i.DRAW_FRAMEBUFFER,null),Q)for(let ht=0;ht<b.length;ht++){e.bindFramebuffer(i.FRAMEBUFFER,pt.__webglMultisampledFramebuffer),i.framebufferRenderbuffer(i.FRAMEBUFFER,i.COLOR_ATTACHMENT0+ht,i.RENDERBUFFER,pt.__webglColorRenderbuffer[ht]);let N=n.get(b[ht]).__webglTexture;e.bindFramebuffer(i.FRAMEBUFFER,pt.__webglFramebuffer),i.framebufferTexture2D(i.DRAW_FRAMEBUFFER,i.COLOR_ATTACHMENT0+ht,i.TEXTURE_2D,N,0)}e.bindFramebuffer(i.DRAW_FRAMEBUFFER,pt.__webglMultisampledFramebuffer)}else if(R.depthBuffer&&R.storeMultisampledDepthBuffer===!1&&c){let b=R.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT;i.invalidateFramebuffer(i.DRAW_FRAMEBUFFER,[b])}}}function ye(R){return Math.min(s.maxSamples,R.samples)}function ft(R){let b=n.get(R);return R.samples>0&&t.has("WEBGL_multisampled_render_to_texture")===!0&&b.__useRenderToTexture!==!1}function Pe(R){let b=a.render.frame;h.get(R)!==b&&(h.set(R,b),R.update())}function Nt(R,b){let W=R.colorSpace,rt=R.format,it=R.type;return R.isCompressedTexture===!0||R.isVideoTexture===!0||W!==Ks&&W!==ui&&(Qt.getTransfer(W)===ue?(rt!==Bn||it!==sn)&&Ft("WebGLTextures: sRGB encoded textures have to use RGBAFormat and UnsignedByteType."):Ht("WebGLTextures: Unsupported texture color space:",W)),b}function zt(R){return typeof HTMLImageElement<"u"&&R instanceof HTMLImageElement?(l.width=R.naturalWidth||R.width,l.height=R.naturalHeight||R.height):typeof VideoFrame<"u"&&R instanceof VideoFrame?(l.width=R.displayWidth,l.height=R.displayHeight):(l.width=R.width,l.height=R.height),l}this.allocateTextureUnit=Et,this.resetTextureUnits=Z,this.getTextureUnits=j,this.setTextureUnits=ut,this.setTexture2D=ot,this.setTexture2DArray=_t,this.setTexture3D=Ct,this.setTextureCube=dt,this.rebindTextures=ae,this.setupRenderTarget=an,this.updateRenderTargetMipmap=k,this.updateMultisampleRenderTarget=ie,this.setupDepthRenderbuffer=Kt,this.setupFrameBufferTexture=_e,this.useMultisampledRTT=ft,this.dispose=V}function jx(i,t){function e(n,s=ui){let r,a=Qt.getTransfer(s);if(n===sn)return i.UNSIGNED_BYTE;if(n===eo)return i.UNSIGNED_SHORT_4_4_4_4;if(n===no)return i.UNSIGNED_SHORT_5_5_5_1;if(n===dl)return i.UNSIGNED_INT_5_9_9_9_REV;if(n===fl)return i.UNSIGNED_INT_10F_11F_11F_REV;if(n===hl)return i.BYTE;if(n===ul)return i.SHORT;if(n===Ls)return i.UNSIGNED_SHORT;if(n===to)return i.INT;if(n===Fn)return i.UNSIGNED_INT;if(n===An)return i.FLOAT;if(n===On)return i.HALF_FLOAT;if(n===pl)return i.ALPHA;if(n===ml)return i.RGB;if(n===Bn)return i.RGBA;if(n===ri)return i.DEPTH_COMPONENT;if(n===hi)return i.DEPTH_STENCIL;if(n===Ds)return i.RED;if(n===io)return i.RED_INTEGER;if(n===Ii)return i.RG;if(n===so)return i.RG_INTEGER;if(n===ro)return i.RGBA_INTEGER;if(n===Tr||n===Ar||n===Rr||n===Cr)if(a===ue)if(r=t.get("WEBGL_compressed_texture_s3tc_srgb"),r!==null){if(n===Tr)return r.COMPRESSED_SRGB_S3TC_DXT1_EXT;if(n===Ar)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT1_EXT;if(n===Rr)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT3_EXT;if(n===Cr)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT}else return null;else if(r=t.get("WEBGL_compressed_texture_s3tc"),r!==null){if(n===Tr)return r.COMPRESSED_RGB_S3TC_DXT1_EXT;if(n===Ar)return r.COMPRESSED_RGBA_S3TC_DXT1_EXT;if(n===Rr)return r.COMPRESSED_RGBA_S3TC_DXT3_EXT;if(n===Cr)return r.COMPRESSED_RGBA_S3TC_DXT5_EXT}else return null;if(n===ao||n===oo||n===co||n===lo)if(r=t.get("WEBGL_compressed_texture_pvrtc"),r!==null){if(n===ao)return r.COMPRESSED_RGB_PVRTC_4BPPV1_IMG;if(n===oo)return r.COMPRESSED_RGB_PVRTC_2BPPV1_IMG;if(n===co)return r.COMPRESSED_RGBA_PVRTC_4BPPV1_IMG;if(n===lo)return r.COMPRESSED_RGBA_PVRTC_2BPPV1_IMG}else return null;if(n===ho||n===uo||n===fo||n===po||n===mo||n===Pr||n===go)if(r=t.get("WEBGL_compressed_texture_etc"),r!==null){if(n===ho||n===uo)return a===ue?r.COMPRESSED_SRGB8_ETC2:r.COMPRESSED_RGB8_ETC2;if(n===fo)return a===ue?r.COMPRESSED_SRGB8_ALPHA8_ETC2_EAC:r.COMPRESSED_RGBA8_ETC2_EAC;if(n===po)return r.COMPRESSED_R11_EAC;if(n===mo)return r.COMPRESSED_SIGNED_R11_EAC;if(n===Pr)return r.COMPRESSED_RG11_EAC;if(n===go)return r.COMPRESSED_SIGNED_RG11_EAC}else return null;if(n===xo||n===vo||n===_o||n===yo||n===bo||n===Mo||n===So||n===wo||n===Eo||n===To||n===Ao||n===Ro||n===Co||n===Po)if(r=t.get("WEBGL_compressed_texture_astc"),r!==null){if(n===xo)return a===ue?r.COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR:r.COMPRESSED_RGBA_ASTC_4x4_KHR;if(n===vo)return a===ue?r.COMPRESSED_SRGB8_ALPHA8_ASTC_5x4_KHR:r.COMPRESSED_RGBA_ASTC_5x4_KHR;if(n===_o)return a===ue?r.COMPRESSED_SRGB8_ALPHA8_ASTC_5x5_KHR:r.COMPRESSED_RGBA_ASTC_5x5_KHR;if(n===yo)return a===ue?r.COMPRESSED_SRGB8_ALPHA8_ASTC_6x5_KHR:r.COMPRESSED_RGBA_ASTC_6x5_KHR;if(n===bo)return a===ue?r.COMPRESSED_SRGB8_ALPHA8_ASTC_6x6_KHR:r.COMPRESSED_RGBA_ASTC_6x6_KHR;if(n===Mo)return a===ue?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x5_KHR:r.COMPRESSED_RGBA_ASTC_8x5_KHR;if(n===So)return a===ue?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x6_KHR:r.COMPRESSED_RGBA_ASTC_8x6_KHR;if(n===wo)return a===ue?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x8_KHR:r.COMPRESSED_RGBA_ASTC_8x8_KHR;if(n===Eo)return a===ue?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x5_KHR:r.COMPRESSED_RGBA_ASTC_10x5_KHR;if(n===To)return a===ue?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x6_KHR:r.COMPRESSED_RGBA_ASTC_10x6_KHR;if(n===Ao)return a===ue?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x8_KHR:r.COMPRESSED_RGBA_ASTC_10x8_KHR;if(n===Ro)return a===ue?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x10_KHR:r.COMPRESSED_RGBA_ASTC_10x10_KHR;if(n===Co)return a===ue?r.COMPRESSED_SRGB8_ALPHA8_ASTC_12x10_KHR:r.COMPRESSED_RGBA_ASTC_12x10_KHR;if(n===Po)return a===ue?r.COMPRESSED_SRGB8_ALPHA8_ASTC_12x12_KHR:r.COMPRESSED_RGBA_ASTC_12x12_KHR}else return null;if(n===Io||n===No||n===Lo)if(r=t.get("EXT_texture_compression_bptc"),r!==null){if(n===Io)return a===ue?r.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT:r.COMPRESSED_RGBA_BPTC_UNORM_EXT;if(n===No)return r.COMPRESSED_RGB_BPTC_SIGNED_FLOAT_EXT;if(n===Lo)return r.COMPRESSED_RGB_BPTC_UNSIGNED_FLOAT_EXT}else return null;if(n===Do||n===Uo||n===Ir||n===Fo)if(r=t.get("EXT_texture_compression_rgtc"),r!==null){if(n===Do)return r.COMPRESSED_RED_RGTC1_EXT;if(n===Uo)return r.COMPRESSED_SIGNED_RED_RGTC1_EXT;if(n===Ir)return r.COMPRESSED_RED_GREEN_RGTC2_EXT;if(n===Fo)return r.COMPRESSED_SIGNED_RED_GREEN_RGTC2_EXT}else return null;return n===$i?i.UNSIGNED_INT_24_8:i[n]!==void 0?i[n]:null}return{convert:e}}var Qx=`
void main() {

	gl_Position = vec4( position, 1.0 );

}`,tv=`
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

}`,zl=class{constructor(){this.texture=null,this.mesh=null,this.depthNear=0,this.depthFar=0}init(t,e){if(this.texture===null){let n=new or(t.texture);(t.depthNear!==e.depthNear||t.depthFar!==e.depthFar)&&(this.depthNear=t.depthNear,this.depthFar=t.depthFar),this.texture=n}}getMesh(t){if(this.texture!==null&&this.mesh===null){let e=t.cameras[0].viewport,n=new Tn({vertexShader:Qx,fragmentShader:tv,uniforms:{depthColor:{value:this.texture},depthWidth:{value:e.z},depthHeight:{value:e.w}}});this.mesh=new wt(new Un(20,20),n)}return this.mesh}reset(){this.texture=null,this.mesh=null}getDepthTexture(){return this.texture}},Hl=class extends Nn{constructor(t,e){super();let n=this,s=null,r=1,a=null,o="local-floor",c=1,l=null,h=null,u=null,f=null,d=null,m=null,_=typeof XRWebGLBinding<"u",g=new zl,p={},y=e.getContextAttributes(),A=null,w=null,E=[],T=[],v=new Ut,M=null,D=null,C=new en;C.viewport=new re;let I=new en;I.viewport=new re;let L=[C,I],H=new Ja,P=null,V=null;this.cameraAutoUpdate=!0,this.enabled=!1,this.isPresenting=!1,this.getController=function(K){let ot=E[K];return ot===void 0&&(ot=new Ts,E[K]=ot),ot.getTargetRaySpace()},this.getControllerGrip=function(K){let ot=E[K];return ot===void 0&&(ot=new Ts,E[K]=ot),ot.getGripSpace()},this.getHand=function(K){let ot=E[K];return ot===void 0&&(ot=new Ts,E[K]=ot),ot.getHandSpace()};function G(K){let ot=T.indexOf(K.inputSource);if(ot===-1)return;let _t=E[ot];_t!==void 0&&(_t.update(K.inputSource,K.frame,l||a),_t.dispatchEvent({type:K.type,data:K.inputSource}))}function F(){s.removeEventListener("select",G),s.removeEventListener("selectstart",G),s.removeEventListener("selectend",G),s.removeEventListener("squeeze",G),s.removeEventListener("squeezestart",G),s.removeEventListener("squeezeend",G),s.removeEventListener("end",F),s.removeEventListener("inputsourceschange",Y);for(let K=0;K<E.length;K++){let ot=T[K];ot!==null&&(T[K]=null,E[K].disconnect(ot))}P=null,V=null,g.reset();for(let K in p)delete p[K];if(t.setRenderTarget(A),d=null,f=null,u=null,s=null,w=null,Et.stop(),n.isPresenting=!1,t.setPixelRatio(M),t.setSize(v.width,v.height,!1),D!==null){let K=D.camera;K.fov=D.fov,K.zoom=D.zoom,K.updateProjectionMatrix(),D=null}n.dispatchEvent({type:"sessionend"})}this.setFramebufferScaleFactor=function(K){r=K,n.isPresenting===!0&&Ft("WebXRManager: Cannot change framebuffer scale while presenting.")},this.setReferenceSpaceType=function(K){o=K,n.isPresenting===!0&&Ft("WebXRManager: Cannot change reference space type while presenting.")},this.getReferenceSpace=function(){return l||a},this.setReferenceSpace=function(K){l=K},this.getBaseLayer=function(){return f!==null?f:d},this.getBinding=function(){return u===null&&_&&(u=new XRWebGLBinding(s,e)),u},this.getFrame=function(){return m},this.getSession=function(){return s},this.setSession=async function(K){if(s=K,s!==null){if(A=t.getRenderTarget(),s.addEventListener("select",G),s.addEventListener("selectstart",G),s.addEventListener("selectend",G),s.addEventListener("squeeze",G),s.addEventListener("squeezestart",G),s.addEventListener("squeezeend",G),s.addEventListener("end",F),s.addEventListener("inputsourceschange",Y),y.xrCompatible!==!0&&await e.makeXRCompatible(),M=t.getPixelRatio(),t.getSize(v),_&&"createProjectionLayer"in XRWebGLBinding.prototype){let _t=null,Ct=null,dt=null;y.depth&&(dt=y.stencil?e.DEPTH24_STENCIL8:e.DEPTH_COMPONENT24,_t=y.stencil?hi:ri,Ct=y.stencil?$i:Fn);let Mt={colorFormat:e.RGBA8,depthFormat:dt,scaleFactor:r};u=this.getBinding(),f=u.createProjectionLayer(Mt),s.updateRenderState({layers:[f]}),t.setPixelRatio(1),t.setSize(f.textureWidth,f.textureHeight,!1),w=new vn(f.textureWidth,f.textureHeight,{format:Bn,type:sn,depthTexture:new ci(f.textureWidth,f.textureHeight,Ct,void 0,void 0,void 0,void 0,void 0,void 0,_t),stencilBuffer:y.stencil,colorSpace:t.outputColorSpace,samples:y.antialias?4:0,resolveDepthBuffer:f.ignoreDepthValues===!1,resolveStencilBuffer:f.ignoreDepthValues===!1,storeMultisampledDepthBuffer:f.ignoreDepthValues===!1,storeMultisampledStencilBuffer:f.ignoreDepthValues===!1})}else{let _t={antialias:y.antialias,alpha:!0,depth:y.depth,stencil:y.stencil,framebufferScaleFactor:r};d=new XRWebGLLayer(s,e,_t),s.updateRenderState({baseLayer:d}),t.setPixelRatio(1),t.setSize(d.framebufferWidth,d.framebufferHeight,!1),w=new vn(d.framebufferWidth,d.framebufferHeight,{format:Bn,type:sn,colorSpace:t.outputColorSpace,stencilBuffer:y.stencil,resolveDepthBuffer:d.ignoreDepthValues===!1,resolveStencilBuffer:d.ignoreDepthValues===!1,storeMultisampledDepthBuffer:d.ignoreDepthValues===!1,storeMultisampledStencilBuffer:d.ignoreDepthValues===!1})}w.isXRRenderTarget=!0,this.setFoveation(c),l=null,a=await s.requestReferenceSpace(o),Et.setContext(s),Et.start(),n.isPresenting=!0,n.dispatchEvent({type:"sessionstart"})}},this.getEnvironmentBlendMode=function(){if(s!==null)return s.environmentBlendMode},this.getDepthTexture=function(){return g.getDepthTexture()};function Y(K){for(let ot=0;ot<K.removed.length;ot++){let _t=K.removed[ot],Ct=T.indexOf(_t);Ct>=0&&(T[Ct]=null,E[Ct].disconnect(_t))}for(let ot=0;ot<K.added.length;ot++){let _t=K.added[ot],Ct=T.indexOf(_t);if(Ct===-1){for(let Mt=0;Mt<E.length;Mt++)if(Mt>=T.length){T.push(_t),Ct=Mt;break}else if(T[Mt]===null){T[Mt]=_t,Ct=Mt;break}if(Ct===-1)break}let dt=E[Ct];dt&&dt.connect(_t)}}function z(K,ot){ot===null?K.matrixWorld.copy(K.matrix):K.matrixWorld.multiplyMatrices(ot.matrixWorld,K.matrix),K.matrixWorldInverse.copy(K.matrixWorld).invert()}this.updateCamera=function(K){if(s===null)return;let ot=K.near,_t=K.far;g.texture!==null&&(g.depthNear>0&&(ot=g.depthNear),g.depthFar>0&&(_t=g.depthFar)),H.near=I.near=C.near=ot,H.far=I.far=C.far=_t,(P!==H.near||V!==H.far)&&(s.updateRenderState({depthNear:H.near,depthFar:H.far}),P=H.near,V=H.far),H.layers.mask=K.layers.mask|6,C.layers.mask=H.layers.mask&-5,I.layers.mask=H.layers.mask&-3;let Ct=K.parent,dt=H.cameras;z(H,Ct);for(let Mt=0;Mt<dt.length;Mt++)z(dt[Mt],Ct);H.projectionMatrix.copy(C.projectionMatrix),H.projectionMatrixInverse.copy(C.projectionMatrixInverse),D===null&&K.isPerspectiveCamera&&(D={camera:K,fov:K.fov,zoom:K.zoom}),Z(K,H,Ct)};function Z(K,ot,_t){_t===null?K.matrix.copy(ot.matrixWorld):(K.matrix.copy(_t.matrixWorld),K.matrix.invert(),K.matrix.multiply(ot.matrixWorld)),K.matrix.decompose(K.position,K.quaternion,K.scale),K.updateMatrixWorld(!0),K.projectionMatrix.copy(ot.projectionMatrix),K.projectionMatrixInverse.copy(ot.projectionMatrixInverse),K.isPerspectiveCamera&&(K.fov=Ss*2*Math.atan(1/K.projectionMatrix.elements[5]),K.zoom=1)}this.getCamera=function(){return H},this.getFoveation=function(){if(!(f===null&&d===null))return c},this.setFoveation=function(K){c=K,f!==null&&(f.fixedFoveation=K),d!==null&&d.fixedFoveation!==void 0&&(d.fixedFoveation=K)},this.hasDepthSensing=function(){return g.texture!==null},this.getDepthSensingMesh=function(){return g.getMesh(H)},this.getCameraTexture=function(K){return p[K]};let j=null;function ut(K,ot){if(h=ot.getViewerPose(l||a),m=ot,h!==null){let _t=h.views;d!==null&&(t.setRenderTargetFramebuffer(w,d.framebuffer),t.setRenderTarget(w));let Ct=!1;_t.length!==H.cameras.length&&(H.cameras.length=0,Ct=!0);for(let St=0;St<_t.length;St++){let Bt=_t[St],ee=null;if(d!==null)ee=d.getViewport(Bt);else{let Ee=u.getViewSubImage(f,Bt);ee=Ee.viewport,St===0&&(t.setRenderTargetTextures(w,Ee.colorTexture,Ee.depthStencilTexture),t.setRenderTarget(w))}let qt=L[St];qt===void 0&&(qt=new en,qt.layers.enable(St),qt.viewport=new re,L[St]=qt),qt.matrix.fromArray(Bt.transform.matrix),qt.matrix.decompose(qt.position,qt.quaternion,qt.scale),qt.projectionMatrix.fromArray(Bt.projectionMatrix),qt.projectionMatrixInverse.copy(qt.projectionMatrix).invert(),qt.viewport.set(ee.x,ee.y,ee.width,ee.height),St===0&&(H.matrix.copy(qt.matrix),H.matrix.decompose(H.position,H.quaternion,H.scale)),Ct===!0&&H.cameras.push(qt)}let dt=s.enabledFeatures;if(dt&&dt.includes("depth-sensing")&&s.depthUsage=="gpu-optimized"&&_){u=n.getBinding();let St=u.getDepthInformation(_t[0]);St&&St.isValid&&St.texture&&g.init(St,s.renderState)}if(dt&&dt.includes("camera-access")&&_){t.state.unbindTexture(),u=n.getBinding();for(let St=0;St<_t.length;St++){let Bt=_t[St].camera;if(Bt){let ee=p[Bt];ee||(ee=new or,p[Bt]=ee);let qt=u.getCameraImage(Bt);ee.sourceTexture=qt}}}}for(let _t=0;_t<E.length;_t++){let Ct=T[_t],dt=E[_t];Ct!==null&&dt!==void 0&&dt.update(Ct,ot,l||a)}j&&j(K,ot),ot.detectedPlanes&&n.dispatchEvent({type:"planesdetected",data:ot}),m=null}let Et=new pd;Et.setAnimationLoop(ut),this.setAnimationLoop=function(K){j=K},this.dispose=function(){}}},ev=new ce,wd=new Vt;wd.set(-1,0,0,0,1,0,0,0,1);function nv(i,t){function e(g,p){g.matrixAutoUpdate===!0&&g.updateMatrix(),p.value.copy(g.matrix)}function n(g,p){p.color.getRGB(g.fogColor.value,Rl(i)),p.isFog?(g.fogNear.value=p.near,g.fogFar.value=p.far):p.isFogExp2&&(g.fogDensity.value=p.density)}function s(g,p,y,A,w){p.isNodeMaterial?p.uniformsNeedUpdate=!1:p.isMeshBasicMaterial?r(g,p):p.isMeshLambertMaterial?(r(g,p),p.envMap&&(g.envMapIntensity.value=p.envMapIntensity)):p.isMeshToonMaterial?(r(g,p),u(g,p)):p.isMeshPhongMaterial?(r(g,p),h(g,p),p.envMap&&(g.envMapIntensity.value=p.envMapIntensity)):p.isMeshStandardMaterial?(r(g,p),f(g,p),p.isMeshPhysicalMaterial&&d(g,p,w)):p.isMeshMatcapMaterial?(r(g,p),m(g,p)):p.isMeshDepthMaterial?r(g,p):p.isMeshDistanceMaterial?(r(g,p),_(g,p)):p.isMeshNormalMaterial?r(g,p):p.isLineBasicMaterial?(a(g,p),p.isLineDashedMaterial&&o(g,p)):p.isPointsMaterial?c(g,p,y,A):p.isSpriteMaterial?l(g,p):p.isShadowMaterial?(g.color.value.copy(p.color),g.opacity.value=p.opacity):p.isShaderMaterial&&(p.uniformsNeedUpdate=!1)}function r(g,p){g.opacity.value=p.opacity,p.color&&g.diffuse.value.copy(p.color),p.emissive&&g.emissive.value.copy(p.emissive).multiplyScalar(p.emissiveIntensity),p.map&&(g.map.value=p.map,e(p.map,g.mapTransform)),p.alphaMap&&(g.alphaMap.value=p.alphaMap,e(p.alphaMap,g.alphaMapTransform)),p.bumpMap&&(g.bumpMap.value=p.bumpMap,e(p.bumpMap,g.bumpMapTransform),g.bumpScale.value=p.bumpScale,p.side===Ce&&(g.bumpScale.value*=-1)),p.normalMap&&(g.normalMap.value=p.normalMap,e(p.normalMap,g.normalMapTransform),g.normalScale.value.copy(p.normalScale),p.side===Ce&&g.normalScale.value.negate()),p.displacementMap&&(g.displacementMap.value=p.displacementMap,e(p.displacementMap,g.displacementMapTransform),g.displacementScale.value=p.displacementScale,g.displacementBias.value=p.displacementBias),p.emissiveMap&&(g.emissiveMap.value=p.emissiveMap,e(p.emissiveMap,g.emissiveMapTransform)),p.specularMap&&(g.specularMap.value=p.specularMap,e(p.specularMap,g.specularMapTransform)),p.alphaTest>0&&(g.alphaTest.value=p.alphaTest);let y=t.get(p),A=y.envMap,w=y.envMapRotation;A&&(g.envMap.value=A,g.envMapRotation.value.setFromMatrix4(ev.makeRotationFromEuler(w)).transpose(),A.isCubeTexture&&A.isRenderTargetTexture===!1&&g.envMapRotation.value.premultiply(wd),g.reflectivity.value=p.reflectivity,g.ior.value=p.ior,g.refractionRatio.value=p.refractionRatio),p.lightMap&&(g.lightMap.value=p.lightMap,g.lightMapIntensity.value=p.lightMapIntensity,e(p.lightMap,g.lightMapTransform)),p.aoMap&&(g.aoMap.value=p.aoMap,g.aoMapIntensity.value=p.aoMapIntensity,e(p.aoMap,g.aoMapTransform))}function a(g,p){g.diffuse.value.copy(p.color),g.opacity.value=p.opacity,p.map&&(g.map.value=p.map,e(p.map,g.mapTransform))}function o(g,p){g.dashSize.value=p.dashSize,g.totalSize.value=p.dashSize+p.gapSize,g.scale.value=p.scale}function c(g,p,y,A){g.diffuse.value.copy(p.color),g.opacity.value=p.opacity,g.size.value=p.size*y,g.scale.value=A*.5,p.map&&(g.map.value=p.map,e(p.map,g.uvTransform)),p.alphaMap&&(g.alphaMap.value=p.alphaMap,e(p.alphaMap,g.alphaMapTransform)),p.alphaTest>0&&(g.alphaTest.value=p.alphaTest)}function l(g,p){g.diffuse.value.copy(p.color),g.opacity.value=p.opacity,g.rotation.value=p.rotation,p.map&&(g.map.value=p.map,e(p.map,g.mapTransform)),p.alphaMap&&(g.alphaMap.value=p.alphaMap,e(p.alphaMap,g.alphaMapTransform)),p.alphaTest>0&&(g.alphaTest.value=p.alphaTest)}function h(g,p){g.specular.value.copy(p.specular),g.shininess.value=Math.max(p.shininess,1e-4)}function u(g,p){p.gradientMap&&(g.gradientMap.value=p.gradientMap)}function f(g,p){g.metalness.value=p.metalness,p.metalnessMap&&(g.metalnessMap.value=p.metalnessMap,e(p.metalnessMap,g.metalnessMapTransform)),g.roughness.value=p.roughness,p.roughnessMap&&(g.roughnessMap.value=p.roughnessMap,e(p.roughnessMap,g.roughnessMapTransform)),p.envMap&&(g.envMapIntensity.value=p.envMapIntensity)}function d(g,p,y){g.ior.value=p.ior,p.diffuseRoughness>0&&(g.diffuseRoughness.value=p.diffuseRoughness,p.diffuseRoughnessMap&&(g.diffuseRoughnessMap.value=p.diffuseRoughnessMap,e(p.diffuseRoughnessMap,g.diffuseRoughnessMapTransform))),p.sheen>0&&(g.sheenColor.value.copy(p.sheenColor).multiplyScalar(p.sheen),g.sheenRoughness.value=p.sheenRoughness,p.sheenColorMap&&(g.sheenColorMap.value=p.sheenColorMap,e(p.sheenColorMap,g.sheenColorMapTransform)),p.sheenRoughnessMap&&(g.sheenRoughnessMap.value=p.sheenRoughnessMap,e(p.sheenRoughnessMap,g.sheenRoughnessMapTransform))),p.clearcoat>0&&(g.clearcoat.value=p.clearcoat,g.clearcoatRoughness.value=p.clearcoatRoughness,p.clearcoatMap&&(g.clearcoatMap.value=p.clearcoatMap,e(p.clearcoatMap,g.clearcoatMapTransform)),p.clearcoatRoughnessMap&&(g.clearcoatRoughnessMap.value=p.clearcoatRoughnessMap,e(p.clearcoatRoughnessMap,g.clearcoatRoughnessMapTransform)),p.clearcoatNormalMap&&(g.clearcoatNormalMap.value=p.clearcoatNormalMap,e(p.clearcoatNormalMap,g.clearcoatNormalMapTransform),g.clearcoatNormalScale.value.copy(p.clearcoatNormalScale),p.side===Ce&&g.clearcoatNormalScale.value.negate())),p.dispersion>0&&(g.dispersion.value=p.dispersion),p.retroreflectivity>0&&(g.retroreflectivity.value=p.retroreflectivity),p.iridescence>0&&(g.iridescence.value=p.iridescence,g.iridescenceIOR.value=p.iridescenceIOR,g.iridescenceThicknessMinimum.value=p.iridescenceThicknessMinimum,g.iridescenceThicknessMaximum.value=p.iridescenceThicknessMaximum,p.iridescenceMap&&(g.iridescenceMap.value=p.iridescenceMap,e(p.iridescenceMap,g.iridescenceMapTransform)),p.iridescenceThicknessMap&&(g.iridescenceThicknessMap.value=p.iridescenceThicknessMap,e(p.iridescenceThicknessMap,g.iridescenceThicknessMapTransform))),p.transmission>0&&(g.transmission.value=p.transmission,g.transmissionSamplerMap.value=y.texture,g.transmissionSamplerSize.value.set(y.width,y.height),p.transmissionMap&&(g.transmissionMap.value=p.transmissionMap,e(p.transmissionMap,g.transmissionMapTransform)),g.thickness.value=p.thickness,p.thicknessMap&&(g.thicknessMap.value=p.thicknessMap,e(p.thicknessMap,g.thicknessMapTransform)),g.attenuationDistance.value=p.attenuationDistance,g.attenuationColor.value.copy(p.attenuationColor)),p.anisotropy>0&&(g.anisotropyVector.value.set(p.anisotropy*Math.cos(p.anisotropyRotation),p.anisotropy*Math.sin(p.anisotropyRotation)),p.anisotropyMap&&(g.anisotropyMap.value=p.anisotropyMap,e(p.anisotropyMap,g.anisotropyMapTransform))),g.specularIntensity.value=p.specularIntensity,g.specularColor.value.copy(p.specularColor),p.specularColorMap&&(g.specularColorMap.value=p.specularColorMap,e(p.specularColorMap,g.specularColorMapTransform)),p.specularIntensityMap&&(g.specularIntensityMap.value=p.specularIntensityMap,e(p.specularIntensityMap,g.specularIntensityMapTransform))}function m(g,p){p.matcap&&(g.matcap.value=p.matcap)}function _(g,p){let y=t.get(p).light;g.referencePosition.value.setFromMatrixPosition(y.matrixWorld),g.nearDistance.value=y.shadow.camera.near,g.farDistance.value=y.shadow.camera.far}return{refreshFogUniforms:n,refreshMaterialUniforms:s}}function iv(i,t,e,n){let s={},r={};function a(y,A){let w=A.program;n.uniformBlockBinding(y,w,s[y.id])}function o(y,A){let w=s[y.id];w===void 0&&(m(y),w=c(y),s[y.id]=w,y.addEventListener("dispose",g));let E=A.program;n.updateUBOMapping(y,E);let T=t.render.frame;r[y.id]!==T&&(l(y),r[y.id]=T)}function c(y){let A=i.createBuffer(),w=y.__size,E=y.usage;return i.bindBuffer(i.UNIFORM_BUFFER,A),i.bufferData(i.UNIFORM_BUFFER,w,E),i.bindBuffer(i.UNIFORM_BUFFER,null),A}function l(y){let A=s[y.id],w=y.uniforms,E=y.__cache;i.bindBuffer(i.UNIFORM_BUFFER,A);for(let T=0,v=w.length;T<v;T++){let M=w[T];if(Array.isArray(M))for(let D=0,C=M.length;D<C;D++)h(M[D],T,D,E);else h(M,T,0,E)}i.bindBuffer(i.UNIFORM_BUFFER,null)}function h(y,A,w,E){if(f(y,A,w,E)===!0){let T=y.__offset,v=y.value;if(Array.isArray(v)){let M=0;for(let D=0;D<v.length;D++){let C=v[D],I=_(C,!0);u(C,y.__data,M),M+=I.storage/Float32Array.BYTES_PER_ELEMENT}}else u(v,y.__data,0);i.bufferSubData(i.UNIFORM_BUFFER,T,y.__data)}}function u(y,A,w){typeof y=="number"||typeof y=="boolean"?A[w]=y:y.isMatrix3?(A[w]=y.elements[0],A[w+1]=y.elements[1],A[w+2]=y.elements[2],A[w+3]=0,A[w+4]=y.elements[3],A[w+5]=y.elements[4],A[w+6]=y.elements[5],A[w+7]=0,A[w+8]=y.elements[6],A[w+9]=y.elements[7],A[w+10]=y.elements[8],A[w+11]=0):ArrayBuffer.isView(y)?A.set(y.subarray(0,A.length-w),w):y.toArray(A,w)}function f(y,A,w,E){let T=y.value,v=A+"_"+w;if(Array.isArray(T)){E[v]===void 0&&(E[v]=[]);let M=E[v],D=!1;for(let C=0;C<T.length;C++)d(T[C],M,C)===!0&&(D=!0);return D}return d(T,E,v)}function d(y,A,w){if(A[w]===void 0)return typeof y=="number"||typeof y=="boolean"?A[w]=y:ArrayBuffer.isView(y)?A[w]=y.slice():A[w]=y.clone(),!0;{let E=A[w];if(typeof y=="number"||typeof y=="boolean"){if(E!==y)return A[w]=y,!0}else{if(ArrayBuffer.isView(y))return!0;if(E.equals(y)===!1)return E.copy(y),!0}}return!1}function m(y){let A=y.uniforms,w=0,E=16;for(let v=0,M=A.length;v<M;v++){let D=Array.isArray(A[v])?A[v]:[A[v]];for(let C=0,I=D.length;C<I;C++){let L=D[C],H=Array.isArray(L.value)?L.value:[L.value],P=Array.isArray(A[v])||Array.isArray(L.value),V=w;for(let F=0,Y=H.length;F<Y;F++){let z=H[F],Z=_(z,P),j=w%E,ut=j%Z.boundary,Et=j+ut;w+=ut,Et!==0&&E-Et<Z.storage&&(w+=E-Et),F===0&&(V=w),w+=Z.storage}let G=L.type==="int"?Int32Array:L.type==="uint"?Uint32Array:Float32Array;L.__data=new G((w-V)/Float32Array.BYTES_PER_ELEMENT),L.__offset=V}}let T=w%E;return T>0&&(w+=E-T),y.__size=w,y.__cache={},this}function _(y,A){let w={boundary:0,storage:0};return typeof y=="number"||typeof y=="boolean"?(w.boundary=4,w.storage=4):y.isVector2?(w.boundary=8,w.storage=8):y.isVector3||y.isColor?(w.boundary=16,w.storage=12):y.isVector4?(w.boundary=16,w.storage=16):y.isMatrix3?(w.boundary=16,w.storage=48):y.isMatrix4?(w.boundary=16,w.storage=64):y.isTexture?Ft("WebGLRenderer: Texture samplers can not be part of an uniforms group."):ArrayBuffer.isView(y)?(w.boundary=16,w.storage=y.byteLength):Ft("WebGLRenderer: Unsupported uniform value type.",y),A===!0&&(w.boundary=16,w.storage=Math.ceil(w.storage/16)*16),w}function g(y){let A=y.target;A.removeEventListener("dispose",g),i.deleteBuffer(s[A.id]),delete s[A.id],delete r[A.id]}function p(){for(let y in s)i.deleteBuffer(s[y]);s={},r={}}return{bind:a,update:o,dispose:p}}var sv=new Uint16Array([12469,15057,12620,14925,13266,14620,13807,14376,14323,13990,14545,13625,14713,13328,14840,12882,14931,12528,14996,12233,15039,11829,15066,11525,15080,11295,15085,10976,15082,10705,15073,10495,13880,14564,13898,14542,13977,14430,14158,14124,14393,13732,14556,13410,14702,12996,14814,12596,14891,12291,14937,11834,14957,11489,14958,11194,14943,10803,14921,10506,14893,10278,14858,9960,14484,14039,14487,14025,14499,13941,14524,13740,14574,13468,14654,13106,14743,12678,14818,12344,14867,11893,14889,11509,14893,11180,14881,10751,14852,10428,14812,10128,14765,9754,14712,9466,14764,13480,14764,13475,14766,13440,14766,13347,14769,13070,14786,12713,14816,12387,14844,11957,14860,11549,14868,11215,14855,10751,14825,10403,14782,10044,14729,9651,14666,9352,14599,9029,14967,12835,14966,12831,14963,12804,14954,12723,14936,12564,14917,12347,14900,11958,14886,11569,14878,11247,14859,10765,14828,10401,14784,10011,14727,9600,14660,9289,14586,8893,14508,8533,15111,12234,15110,12234,15104,12216,15092,12156,15067,12010,15028,11776,14981,11500,14942,11205,14902,10752,14861,10393,14812,9991,14752,9570,14682,9252,14603,8808,14519,8445,14431,8145,15209,11449,15208,11451,15202,11451,15190,11438,15163,11384,15117,11274,15055,10979,14994,10648,14932,10343,14871,9936,14803,9532,14729,9218,14645,8742,14556,8381,14461,8020,14365,7603,15273,10603,15272,10607,15267,10619,15256,10631,15231,10614,15182,10535,15118,10389,15042,10167,14963,9787,14883,9447,14800,9115,14710,8665,14615,8318,14514,7911,14411,7507,14279,7198,15314,9675,15313,9683,15309,9712,15298,9759,15277,9797,15229,9773,15166,9668,15084,9487,14995,9274,14898,8910,14800,8539,14697,8234,14590,7790,14479,7409,14367,7067,14178,6621,15337,8619,15337,8631,15333,8677,15325,8769,15305,8871,15264,8940,15202,8909,15119,8775,15022,8565,14916,8328,14804,8009,14688,7614,14569,7287,14448,6888,14321,6483,14088,6171,15350,7402,15350,7419,15347,7480,15340,7613,15322,7804,15287,7973,15229,8057,15148,8012,15046,7846,14933,7611,14810,7357,14682,7069,14552,6656,14421,6316,14251,5948,14007,5528,15356,5942,15356,5977,15353,6119,15348,6294,15332,6551,15302,6824,15249,7044,15171,7122,15070,7050,14949,6861,14818,6611,14679,6349,14538,6067,14398,5651,14189,5311,13935,4958,15359,4123,15359,4153,15356,4296,15353,4646,15338,5160,15311,5508,15263,5829,15188,6042,15088,6094,14966,6001,14826,5796,14678,5543,14527,5287,14377,4985,14133,4586,13869,4257,15360,1563,15360,1642,15358,2076,15354,2636,15341,3350,15317,4019,15273,4429,15203,4732,15105,4911,14981,4932,14836,4818,14679,4621,14517,4386,14359,4156,14083,3795,13808,3437,15360,122,15360,137,15358,285,15355,636,15344,1274,15322,2177,15281,2765,15215,3223,15120,3451,14995,3569,14846,3567,14681,3466,14511,3305,14344,3121,14037,2800,13753,2467,15360,0,15360,1,15359,21,15355,89,15346,253,15325,479,15287,796,15225,1148,15133,1492,15008,1749,14856,1882,14685,1886,14506,1783,14324,1608,13996,1398,13702,1183]),Yn=null;function rv(){return Yn===null&&(Yn=new Vi(sv,16,16,Ii,On),Yn.name="DFG_LUT",Yn.minFilter=We,Yn.magFilter=We,Yn.wrapS=gn,Yn.wrapT=gn,Yn.generateMipmaps=!1,Yn.needsUpdate=!0),Yn}var Ho=class{constructor(t={}){let{canvas:e=zu(),context:n=null,depth:s=!0,stencil:r=!1,alpha:a=!1,antialias:o=!1,premultipliedAlpha:c=!0,preserveDrawingBuffer:l=!1,powerPreference:h="default",failIfMajorPerformanceCaveat:u=!1,reversedDepthBuffer:f=!1,outputBufferType:d=sn}=t;this.isWebGLRenderer=!0;let m;if(n!==null){if(typeof WebGLRenderingContext<"u"&&n instanceof WebGLRenderingContext)throw new Error("THREE.WebGLRenderer: WebGL 1 is not supported since r163.");m=n.getContextAttributes().alpha}else m=a;let _=d,g=new Set([ro,so,io]),p=new Set([sn,Fn,Ls,$i,eo,no]),y=new Uint32Array(4),A=new Int32Array(4),w={textures:[],min:[],max:[],resolution:[]},E=null,T=null,v=[],M=[],D=null;this.domElement=e,this.debug={checkShaderErrors:!0,diagnostics:{keywords:!1},onShaderError:null},this.autoClear=!0,this.autoClearColor=!0,this.autoClearDepth=!0,this.autoClearStencil=!0,this.sortObjects=!0,this.clippingPlanes=[],this.localClippingEnabled=!1,this.toneMapping=Xn,this.toneMappingExposure=1,this.transmissionResolutionScale=1;let C=this,I=!1,L=null,H=null,P=null,V=null;this._outputColorSpace=hn;let G=0,F=0,Y=null,z=-1,Z=null,j=new re,ut=new re,Et=null,K=new Lt(0),ot=0,_t=e.width,Ct=e.height,dt=1,Mt=null,kt=null,St=new re(0,0,_t,Ct),Bt=new re(0,0,_t,Ct),ee=!1,qt=new wi,Ee=new Na,ve=!1,Xe=!1,_e=new ce,Mn=new U,Ae=new re,Kt={background:null,fog:null,environment:null,overrideMaterial:null,isScene:!0},ae=!1;function an(){return Y===null?dt:1}let k=n;function on(S,O){return e.getContext(S,O)}let ie,ye,ft,Pe,Nt,zt,R,b,W,rt,it,lt,pt,Q,et,ht,N,nt,B,$,st,ct,Pt;try{let S={alpha:!0,depth:s,stencil:r,antialias:o,premultipliedAlpha:c,preserveDrawingBuffer:l,powerPreference:h,failIfMajorPerformanceCaveat:u};if("setAttribute"in e&&e.setAttribute("data-engine",`three.js r${"187"}`),e.addEventListener("webglcontextlost",Dt,!1),e.addEventListener("webglcontextrestored",Yt,!1),e.addEventListener("webglcontextcreationerror",yt,!1),k===null){let O="webgl2";if(k=on(O,S),k===null)throw on(O)?new Error("THREE.WebGLRenderer: Error creating WebGL context with your selected attributes."):new Error("THREE.WebGLRenderer: Error creating WebGL context.")}Gt()}catch(S){throw e.removeEventListener("webglcontextlost",Dt,!1),e.removeEventListener("webglcontextrestored",Yt,!1),e.removeEventListener("webglcontextcreationerror",yt,!1),Ht("WebGLRenderer: "+S.message),S}function Gt(){ie=new g0(k),ie.init(),st=new jx(k,ie),ye=new r0(k,ie,t,st),ft=new Kx(k,ie),ye.reversedDepthBuffer&&f&&ft.buffers.depth.setReversed(!0),H=k.createFramebuffer(),P=k.createFramebuffer(),V=k.createFramebuffer(),Pe=new _0(k),Nt=new Fx,zt=new $x(k,ie,ft,Nt,ye,st,Pe),R=new m0(C),b=new bp(k),ct=new i0(k,b),W=new x0(k,b,Pe,ct),rt=new b0(k,W,b,ct,Pe),nt=new y0(k,ye,zt),et=new a0(Nt),it=new Ux(C,R,ie,ye,ct,et),lt=new nv(C,Nt),pt=new Bx,Q=new Wx(ie),N=new n0(C,R,ft,rt,m,c),ht=new Jx(C,rt,ye),Pt=new iv(k,Pe,ye,ft),B=new s0(k,ie,Pe),$=new v0(k,ie,Pe),Pe.programs=it.programs,C.capabilities=ye,C.extensions=ie,C.properties=Nt,C.renderLists=pt,C.shadowMap=ht,C.state=ft,C.info=Pe}_!==sn&&(D=new S0(_,e.width,e.height,o,s,r));let at=new Hl(C,k);this.xr=at,this.getContext=function(){return k},this.getContextAttributes=function(){return k.getContextAttributes()},this.forceContextLoss=function(){let S=ie.get("WEBGL_lose_context");S&&S.loseContext()},this.forceContextRestore=function(){let S=ie.get("WEBGL_lose_context");S&&S.restoreContext()},this.getPixelRatio=function(){return dt},this.setPixelRatio=function(S){S!==void 0&&(dt=S,this.setSize(_t,Ct,!1))},this.getSize=function(S){return S.set(_t,Ct)},this.setSize=function(S,O,J=!0){if(at.isPresenting){Ft("WebGLRenderer: Can't change size while VR device is presenting.");return}_t=S,Ct=O,e.width=Math.floor(S*dt),e.height=Math.floor(O*dt),J===!0&&(e.style.width=S+"px",e.style.height=O+"px"),D!==null&&D.setSize(e.width,e.height),this.setViewport(0,0,S,O)},this.getDrawingBufferSize=function(S){return S.set(_t*dt,Ct*dt).floor()},this.setDrawingBufferSize=function(S,O,J){_t=S,Ct=O,dt=J,e.width=Math.floor(S*J),e.height=Math.floor(O*J),this.setViewport(0,0,S,O)},this.setEffects=function(S){if(_===sn){Ht("WebGLRenderer: setEffects() requires outputBufferType set to HalfFloatType or FloatType.");return}if(S){for(let O=0;O<S.length;O++)if(S[O].isOutputPass===!0){Ft("WebGLRenderer: OutputPass is not needed in setEffects(). Tone mapping and color space conversion are applied automatically.");break}}D.setEffects(S||[])},this.getCurrentViewport=function(S){return S.copy(j)},this.getViewport=function(S){return S.copy(St)},this.setViewport=function(S,O,J,X){S.isVector4?St.set(S.x,S.y,S.z,S.w):St.set(S,O,J,X),ft.viewport(j.copy(St).multiplyScalar(an()).round())},this.getScissor=function(S){return S.copy(Bt)},this.setScissor=function(S,O,J,X){S.isVector4?Bt.set(S.x,S.y,S.z,S.w):Bt.set(S,O,J,X),ft.scissor(ut.copy(Bt).multiplyScalar(an()).round())},this.getScissorTest=function(){return ee},this.setScissorTest=function(S){ft.setScissorTest(ee=S)},this.setOpaqueSort=function(S){Mt=S},this.setTransparentSort=function(S){kt=S},this.getClearColor=function(S){return S.copy(N.getClearColor())},this.setClearColor=function(){N.setClearColor(...arguments)},this.getClearAlpha=function(){return N.getClearAlpha()},this.setClearAlpha=function(){N.setClearAlpha(...arguments)},this.clear=function(S=!0,O=!0,J=!0){let X=0;if(S){let q=!1;if(Y!==null){let gt=Y.texture.format;q=g.has(gt)}if(q){let gt=Y.texture.type,Tt=p.has(gt),mt=N.getClearColor(),bt=N.getClearAlpha(),It=mt.r,Wt=mt.g,$t=mt.b;Tt?(y[0]=It,y[1]=Wt,y[2]=$t,y[3]=bt,k.clearBufferuiv(k.COLOR,0,y)):(A[0]=It,A[1]=Wt,A[2]=$t,A[3]=bt,k.clearBufferiv(k.COLOR,0,A))}else X|=k.COLOR_BUFFER_BIT}O&&(X|=k.DEPTH_BUFFER_BIT,this.state.buffers.depth.setMask(!0)),J&&(X|=k.STENCIL_BUFFER_BIT,this.state.buffers.stencil.setMask(4294967295)),X!==0&&k.clear(X)},this.clearColor=function(){this.clear(!0,!1,!1)},this.clearDepth=function(){this.clear(!1,!0,!1)},this.clearStencil=function(){this.clear(!1,!1,!0)},this.setNodesHandler=function(S){S.setRenderer(this),L=S},this.dispose=function(){e.removeEventListener("webglcontextlost",Dt,!1),e.removeEventListener("webglcontextrestored",Yt,!1),e.removeEventListener("webglcontextcreationerror",yt,!1),N.dispose(),pt.dispose(),Q.dispose(),zt.dispose(),Nt.dispose(),R.dispose(),rt.dispose(),W.dispose(),ct.dispose(),Pt.dispose(),it.dispose(),at.dispose(),at.removeEventListener("sessionstart",ih),at.removeEventListener("sessionend",sh),Li.stop()};function Dt(S){S.preventDefault(),Qs("WebGLRenderer: Context Lost."),I=!0}function Yt(){Qs("WebGLRenderer: Context Restored."),I=!1;let S=Pe.autoReset,O=ht.enabled,J=ht.autoUpdate,X=ht.needsUpdate,q=ht.type;Gt(),Pe.autoReset=S,ht.enabled=O,ht.autoUpdate=J,ht.needsUpdate=X,ht.type=q}function yt(S){Ht("WebGLRenderer: A WebGL context could not be created. Reason: ",S.statusMessage)}function de(S){let O=S.target;O.removeEventListener("dispose",de),ze(O)}function ze(S){mi(S),Nt.remove(S)}function mi(S){let O=Nt.get(S).programs;O!==void 0&&(O.forEach(function(J){it.releaseProgram(J)}),S.isShaderMaterial&&it.releaseShaderCache(S))}this.renderBufferDirect=function(S,O,J,X,q,gt){O===null&&(O=Kt);let Tt=q.isMesh&&q.matrixWorld.determinantAffine()<0,mt=ef(S,O,J,X,q);ft.setMaterial(X,Tt);let bt=J.index,It=1;if(X.wireframe===!0){if(bt=W.getWireframeAttribute(J),bt===void 0)return;It=2}let Wt=J.drawRange,$t=J.attributes.position,At=Wt.start*It,jt=(Wt.start+Wt.count)*It;gt!==null&&(At=Math.max(At,gt.start*It),jt=Math.min(jt,(gt.start+gt.count)*It)),bt!==null?(At=Math.max(At,0),jt=Math.min(jt,bt.count)):$t!=null&&(At=Math.max(At,0),jt=Math.min(jt,$t.count));let Ie=jt-At;if(Ie<0||Ie===1/0)return;ct.setup(q,X,mt,J,bt);let be,me=B;if(bt!==null&&(be=b.get(bt),me=$,me.setIndex(be)),q.isMesh)X.wireframe===!0?(ft.setLineWidth(X.wireframeLinewidth*an()),me.setMode(k.LINES)):me.setMode(k.TRIANGLES);else if(q.isLine){let $e=X.linewidth;$e===void 0&&($e=1),ft.setLineWidth($e*an()),q.isLineSegments?me.setMode(k.LINES):q.isLineLoop?me.setMode(k.LINE_LOOP):me.setMode(k.LINE_STRIP)}else q.isPoints?me.setMode(k.POINTS):q.isSprite&&me.setMode(k.TRIANGLES);if(q.isBatchedMesh)if(ie.get("WEBGL_multi_draw"))me.renderMultiDraw(q._multiDrawStarts,q._multiDrawCounts,q._multiDrawCount);else{let $e=q._multiDrawStarts,Rt=q._multiDrawCounts,cn=q._multiDrawCount,oe=bt?b.get(bt).bytesPerElement:1,Di=Nt.get(X).currentProgram.getUniforms();for(let je=0;je<cn;je++)Di.setValue(k,"_gl_DrawID",je),me.render($e[je]/oe,Rt[je])}else if(q.isInstancedMesh)me.renderInstances(At,Ie,q.count);else if(J.isInstancedBufferGeometry){let $e=J._maxInstanceCount!==void 0?J._maxInstanceCount:1/0,Rt=Math.min(J.instanceCount,$e);me.renderInstances(At,Ie,Rt)}else me.render(At,Ie)};function nh(S,O,J,X){L!==null&&S.isNodeMaterial&&L.setObject(X,S),ve===!0&&et.setState(S,J,!1),S.transparent===!0&&S.side===nn&&S.forceSinglePass===!1?(S.side=Ce,S.needsUpdate=!0,ks(S,O,X),S.side=bn,S.needsUpdate=!0,ks(S,O,X),S.side=nn):ks(S,O,X)}this.compile=function(S,O,J=null){J===null&&(J=S),L!==null&&L.renderStart(S,O,J),T=Q.get(J),T.init(O),M.push(T),J.traverseVisible(function(q){q.isLight&&q.layers.test(O.layers)&&(T.pushLight(q),q.castShadow&&T.pushShadow(q))}),S!==J&&S.traverseVisible(function(q){q.isLight&&q.layers.test(O.layers)&&(T.pushLight(q),q.castShadow&&T.pushShadow(q))}),T.setupLights(),L!==null&&L.updateLights(T.state.lightsArray),Xe=this.localClippingEnabled,ve=et.init(this.clippingPlanes,Xe),ve===!0&&et.setGlobalState(this.clippingPlanes,O),L!==null&&ht.render(T.state.shadowsArray,J,O);let X=new Set;return S.traverse(function(q){if(!(q.isMesh||q.isPoints||q.isLine||q.isSprite))return;let gt=q.material;if(gt)if(Array.isArray(gt))for(let Tt=0;Tt<gt.length;Tt++){let mt=gt[Tt];nh(mt,J,O,q),X.add(mt)}else nh(gt,J,O,q),X.add(gt)}),T=M.pop(),L!==null&&L.renderEnd(),X},this.compileAsync=function(S,O,J=null){let X=this.compile(S,O,J);return new Promise(q=>{function gt(){if(X.forEach(function(Tt){let bt=Nt.get(Tt).currentProgram;(bt===void 0||bt.isReady())&&X.delete(Tt)}),X.size===0){q(S);return}setTimeout(gt,10)}ie.get("KHR_parallel_shader_compile")!==null?gt():setTimeout(gt,10)})};let mc=null;function Qd(S){mc&&mc(S)}function ih(){Li.stop()}function sh(){Li.start()}let Li=new pd;Li.setAnimationLoop(Qd),typeof self<"u"&&Li.setContext(self),this.setAnimationLoop=function(S){mc=S,at.setAnimationLoop(S),S===null?Li.stop():Li.start()},at.addEventListener("sessionstart",ih),at.addEventListener("sessionend",sh),this.render=function(S,O){if(O!==void 0&&O.isCamera!==!0){Ht("WebGLRenderer.render: camera is not an instance of THREE.Camera.");return}if(I===!0)return;L!==null&&L.renderStart(S,O);let J=at.enabled===!0&&at.isPresenting===!0,X=D!==null&&(Y===null||J)&&D.begin(C,Y);if(S.matrixWorldAutoUpdate===!0&&S.updateMatrixWorld(),O.parent===null&&O.matrixWorldAutoUpdate===!0&&O.updateMatrixWorld(),at.enabled===!0&&at.isPresenting===!0&&(D===null||D.isCompositing()===!1)&&(at.cameraAutoUpdate===!0&&at.updateCamera(O),O=at.getCamera()),S.isScene===!0&&S.onBeforeRender(C,S,O,Y),T=Q.get(S,M.length),T.init(O),T.state.textureUnits=zt.getTextureUnits(),M.push(T),_e.multiplyMatrices(O.projectionMatrix,O.matrixWorldInverse),O.isArrayCamera?Ee.setFromArrayCamera(O):qt.setFromProjectionMatrix(_e,En,O.reversedDepth),Xe=this.localClippingEnabled,ve=et.init(this.clippingPlanes,Xe),E=pt.get(S,v.length),E.init(),v.push(E),this.info.render.frame++,at.enabled===!0&&at.isPresenting===!0){let Tt=C.xr.getDepthSensingMesh();Tt!==null&&gc(Tt,O,-1/0,C.sortObjects)}gc(S,O,0,C.sortObjects),E.finish(),L!==null&&L.updateLights(T.state.lightsArray),C.sortObjects===!0&&E.sort(Mt,kt),ae=at.enabled===!1||at.isPresenting===!1||at.hasDepthSensing()===!1,ae&&N.addToRenderList(E,S),this.info.autoReset===!0&&this.info.reset(),ve===!0&&et.beginShadows();let q=T.state.shadowsArray;if(ht.render(q,S,O),ve===!0&&et.endShadows(),(X&&D.hasRenderPass())===!1){let Tt=E.opaque,mt=E.transmissive;if(T.setupLights(),O.isArrayCamera){let bt=O.cameras;if(mt.length>0)for(let It=0,Wt=bt.length;It<Wt;It++){let $t=bt[It];ah(Tt,mt,S,$t)}ae&&N.render(S);for(let It=0,Wt=bt.length;It<Wt;It++){let $t=bt[It];rh(E,S,$t,$t.viewport)}}else mt.length>0&&ah(Tt,mt,S,O),ae&&N.render(S),rh(E,S,O)}Y!==null&&F===0&&(zt.updateMultisampleRenderTarget(Y),zt.updateRenderTargetMipmap(Y)),X&&D.end(C),S.isScene===!0&&S.onAfterRender(C,S,O),ct.resetDefaultState(),z=-1,Z=null,M.pop(),M.length>0?(T=M[M.length-1],zt.setTextureUnits(T.state.textureUnits),ve===!0&&et.setGlobalState(C.clippingPlanes,T.state.camera)):T=null,v.pop(),v.length>0?E=v[v.length-1]:E=null,L!==null&&L.renderEnd()};function gc(S,O,J,X){if(S.visible===!1)return;if(S.layers.test(O.layers)){if(S.isGroup)J=S.renderOrder;else if(S.isLOD)S.autoUpdate===!0&&S.update(O);else if(S.isLight)T.pushLight(S),S.castShadow&&T.pushShadow(S);else if(S.isSprite){let Tt=O.isArrayCamera?Ee:qt;if(!S.frustumCulled||S.intersectsFrustum(Tt)){X&&Ae.setFromMatrixPosition(S.matrixWorld).applyMatrix4(_e);let mt=rt.update(S),bt=S.material;bt.visible&&E.push(S,mt,bt,J,Ae.z,null,O)}}else if(S.isMesh||S.isLine||S.isPoints){let Tt=O.isArrayCamera?Ee:qt;if(!S.frustumCulled||S.intersectsFrustum(Tt)){let mt=rt.update(S),bt=S.material;if(X&&(S.boundingSphere!==void 0?(S.boundingSphere===null&&S.computeBoundingSphere(),Ae.copy(S.boundingSphere.center)):(mt.boundingSphere===null&&mt.computeBoundingSphere(),Ae.copy(mt.boundingSphere.center)),Ae.applyMatrix4(S.matrixWorld).applyMatrix4(_e)),Array.isArray(bt)){let It=mt.groups;for(let Wt=0,$t=It.length;Wt<$t;Wt++){let At=It[Wt],jt=bt[At.materialIndex];jt&&jt.visible&&E.push(S,mt,jt,J,Ae.z,At,O)}}else bt.visible&&E.push(S,mt,bt,J,Ae.z,null,O)}}}let gt=S.children;for(let Tt=0,mt=gt.length;Tt<mt;Tt++)gc(gt[Tt],O,J,X)}function rh(S,O,J,X){let{opaque:q,transmissive:gt,transparent:Tt}=S;T.setupLightsView(J),ve===!0&&et.setGlobalState(C.clippingPlanes,J),X&&ft.viewport(j.copy(X)),q.length>0&&Hr(q,O,J),gt.length>0&&Hr(gt,O,J),Tt.length>0&&Hr(Tt,O,J),ft.buffers.depth.setTest(!0),ft.buffers.depth.setMask(!0),ft.buffers.color.setMask(!0),ft.setPolygonOffset(!1)}function ah(S,O,J,X){if((J.isScene===!0?J.overrideMaterial:null)!==null)return;if(T.state.transmissionRenderTarget[X.id]===void 0){let At=ie.has("EXT_color_buffer_half_float")||ie.has("EXT_color_buffer_float");T.state.transmissionRenderTarget[X.id]=new vn(1,1,{generateMipmaps:!0,type:At?On:sn,minFilter:li,samples:Math.max(4,ye.samples),stencilBuffer:r,resolveDepthBuffer:!1,resolveStencilBuffer:!1,storeMultisampledDepthBuffer:!1,storeMultisampledStencilBuffer:!1,colorSpace:Qt.workingColorSpace})}let gt=T.state.transmissionRenderTarget[X.id],Tt=X.viewport||j;gt.setSize(Tt.z*C.transmissionResolutionScale,Tt.w*C.transmissionResolutionScale);let mt=C.getRenderTarget(),bt=C.getActiveCubeFace(),It=C.getActiveMipmapLevel();C.setRenderTarget(gt),C.getClearColor(K),ot=C.getClearAlpha(),ot<1&&C.setClearColor(16777215,.5),C.clear(),ae&&N.render(J);let Wt=C.toneMapping;C.toneMapping=Xn;let $t=X.viewport;if(X.viewport!==void 0&&(X.viewport=void 0),T.setupLightsView(X),ve===!0&&et.setGlobalState(C.clippingPlanes,X),Hr(S,J,X),zt.updateMultisampleRenderTarget(gt),zt.updateRenderTargetMipmap(gt),ie.has("WEBGL_multisampled_render_to_texture")===!1){let At=!1;for(let jt=0,Ie=O.length;jt<Ie;jt++){let be=O[jt],{object:me,geometry:$e,material:Rt,group:cn}=be;if(Rt.side===nn&&me.layers.test(X.layers)){let oe=Rt.side;Rt.side=Ce,Rt.needsUpdate=!0,oh(me,J,X,$e,Rt,cn),Rt.side=oe,Rt.needsUpdate=!0,At=!0}}At===!0&&(zt.updateMultisampleRenderTarget(gt),zt.updateRenderTargetMipmap(gt))}C.setRenderTarget(mt,bt,It),C.setClearColor(K,ot),$t!==void 0&&(X.viewport=$t),C.toneMapping=Wt}function Hr(S,O,J){let X=O.isScene===!0?O.overrideMaterial:null;for(let q=0,gt=S.length;q<gt;q++){let Tt=S[q],{object:mt,geometry:bt,group:It}=Tt,Wt=Tt.material;Wt.allowOverride===!0&&X!==null&&(Wt=X),mt.layers.test(J.layers)&&oh(mt,O,J,bt,Wt,It)}}function oh(S,O,J,X,q,gt){L!==null&&q.isNodeMaterial&&L.setObject(S,q),S.onBeforeRender(C,O,J,X,q,gt),S.modelViewMatrix.multiplyMatrices(J.matrixWorldInverse,S.matrixWorld),S.normalMatrix.getNormalMatrix(S.modelViewMatrix),q.onBeforeRender(C,O,J,X,S,gt),q.transparent===!0&&q.side===nn&&q.forceSinglePass===!1?(q.side=Ce,q.needsUpdate=!0,C.renderBufferDirect(J,O,X,q,S,gt),q.side=bn,q.needsUpdate=!0,C.renderBufferDirect(J,O,X,q,S,gt),q.side=nn):C.renderBufferDirect(J,O,X,q,S,gt),S.onAfterRender(C,O,J,X,q,gt)}function ch(S){let O=0;for(let J of S)J.texture!==null&&O++;return O}function ks(S,O,J){O.isScene!==!0&&(O=Kt);let X=Nt.get(S),q=T.state.lights,gt=T.state.shadowsArray,Tt=q.state.version,mt=it.getParameters(S,q.state,gt,O,J,T.state.lightProbeGridArray),bt=it.getProgramCacheKey(mt),It=X.programs;X.environment=S.isMeshStandardMaterial||S.isMeshLambertMaterial||S.isMeshPhongMaterial?O.environment:null,X.fog=O.fog;let Wt=S.isMeshStandardMaterial||S.isMeshLambertMaterial&&!S.envMap||S.isMeshPhongMaterial&&!S.envMap;X.envMap=R.get(S.envMap||X.environment,Wt),X.envMapRotation=X.environment!==null&&S.envMap===null?O.environmentRotation:S.envMapRotation,It===void 0&&(S.addEventListener("dispose",de),It=new Map,X.programs=It,X.programVariants=new Map);let $t=It.get(bt);if($t!==void 0){if(X.currentProgram===$t&&X.lightsStateVersion===Tt)return hh(S,mt),$t}else mt.uniforms=it.getUniforms(S),L!==null&&S.isNodeMaterial&&L.build(S,J,mt),S.onBeforeCompile(mt,C),$t=it.acquireProgram(mt,bt),It.set(bt,$t),X.uniforms=mt.uniforms;let At=X.uniforms;return(!S.isShaderMaterial&&!S.isRawShaderMaterial||S.clipping===!0)&&(At.clippingPlanes=et.uniform),hh(S,mt),X.needsLights=sf(S),X.lightsStateVersion=Tt,X.needsLights&&(At.ambientLightColor.value=q.state.ambient,At.lightProbe.value=q.state.probe,At.sunLights.value=q.state.sun,At.sunLightShadows.value=q.state.sunShadow,At.directionalLights.value=q.state.directional,At.directionalLightShadows.value=q.state.directionalShadow,At.spotLights.value=q.state.spot,At.spotLightShadows.value=q.state.spotShadow,At.rectAreaLights.value=q.state.rectArea,At.ltc_1.value=q.state.rectAreaLTC1,At.ltc_2.value=q.state.rectAreaLTC2,At.pointLights.value=q.state.point,At.pointLightShadows.value=q.state.pointShadow,At.hemisphereLights.value=q.state.hemi,At.sunShadowMatrix.value=q.state.sunShadowMatrix,At.sunShadowCascade.value=q.state.sunShadowCascade,At.directionalShadowMatrix.value=q.state.directionalShadowMatrix,At.spotLightMatrix.value=q.state.spotLightMatrix,At.spotLightMap.value=q.state.spotLightMap,At.pointShadowMatrix.value=q.state.pointShadowMatrix),X.numLightProbeGrids=ch(T.state.lightProbeGridArray),X.currentProgram=$t,X.uniformsList=null,$t}function tf(S,O,J,X,q){let gt=Nt.get(S),Tt=gt.currentProgram.id+","+X+","+q,mt=gt.programVariants.get(Tt);return mt===void 0?(mt=ks(S,O,J),gt.programVariants.set(Tt,mt)):(gt.currentProgram=mt,gt.uniformsList=null,gt.outputColorSpace=X,gt.toneMapping=q),mt}function lh(S){if(S.uniformsList===null){let O=S.currentProgram.getUniforms();S.uniformsList=Us.seqWithValue(O.seq,S.uniforms)}return S.uniformsList}function hh(S,O){let J=Nt.get(S);J.outputColorSpace=O.outputColorSpace,J.batching=O.batching,J.batchingColor=O.batchingColor,J.instancing=O.instancing,J.instancingColor=O.instancingColor,J.instancingMorph=O.instancingMorph,J.skinning=O.skinning,J.morphTargets=O.morphTargets,J.morphNormals=O.morphNormals,J.morphColors=O.morphColors,J.morphTargetsCount=O.morphTargetsCount,J.numClippingPlanes=O.numClippingPlanes,J.numIntersection=O.numClipIntersection,J.vertexAlphas=O.vertexAlphas,J.vertexTangents=O.vertexTangents,J.toneMapping=O.toneMapping}function ef(S,O,J,X,q){O.isScene!==!0&&(O=Kt),zt.resetTextureUnits();let gt=O.fog,Tt=X.isMeshStandardMaterial||X.isMeshLambertMaterial||X.isMeshPhongMaterial?O.environment:null,mt=Y===null?C.outputColorSpace:Y.isXRRenderTarget===!0?Y.texture.colorSpace:Qt.workingColorSpace,bt=X.isMeshStandardMaterial||X.isMeshLambertMaterial&&!X.envMap||X.isMeshPhongMaterial&&!X.envMap,It=R.get(X.envMap||Tt,bt),Wt=X.vertexColors===!0&&!!J.attributes.color&&J.attributes.color.itemSize===4,$t=!!J.attributes.tangent&&(!!X.normalMap||X.anisotropy>0),At=!!J.morphAttributes.position,jt=!!J.morphAttributes.normal,Ie=!!J.morphAttributes.color,be=Xn;X.toneMapped&&(Y===null||Y.isXRRenderTarget===!0)&&(be=C.toneMapping);let me=J.morphAttributes.position||J.morphAttributes.normal||J.morphAttributes.color,$e=me!==void 0?me.length:0,Rt=Nt.get(X),cn=T.state.lights;if(ve===!0&&(Xe===!0||S!==Z)){let Te=S===Z&&X.id===z;et.setState(X,S,Te)}let oe=!1,Di=!1;X.version===Rt.__version?Rt.needsLights&&Rt.lightsStateVersion!==cn.state.version||q.isBatchedMesh&&Rt.batching===!1||!q.isBatchedMesh&&Rt.batching===!0||q.isBatchedMesh&&Rt.batchingColor===!0&&q._colorsTexture===null||q.isBatchedMesh&&Rt.batchingColor===!1&&q._colorsTexture!==null||q.isInstancedMesh&&Rt.instancing===!1||!q.isInstancedMesh&&Rt.instancing===!0||q.isSkinnedMesh&&Rt.skinning===!1||!q.isSkinnedMesh&&Rt.skinning===!0||q.isInstancedMesh&&Rt.instancingColor===!0&&q.instanceColor===null||q.isInstancedMesh&&Rt.instancingColor===!1&&q.instanceColor!==null||q.isInstancedMesh&&Rt.instancingMorph===!0&&q.morphTexture===null||q.isInstancedMesh&&Rt.instancingMorph===!1&&q.morphTexture!==null||Rt.envMap!==It||X.fog===!0&&Rt.fog!==gt||Rt.numClippingPlanes!==void 0&&(Rt.numClippingPlanes!==et.numPlanes||Rt.numIntersection!==et.numIntersection)||Rt.vertexAlphas!==Wt||Rt.vertexTangents!==$t||Rt.morphTargets!==At||Rt.morphNormals!==jt||Rt.morphColors!==Ie||Rt.morphTargetsCount!==$e||Rt.numLightProbeGrids!==ch(T.state.lightProbeGridArray)?oe=!0:(Rt.outputColorSpace!==mt||Rt.toneMapping!==be)&&(Di=!0):(oe=!0,Rt.__version=X.version);let je=Rt.currentProgram;(oe===!0||Di===!0)&&(je=Di===!0?tf(X,O,q,mt,be):ks(X,O,q),L&&X.isNodeMaterial&&L.onUpdateProgram(X,je,Rt));let Vr=!1,gi=!1,Ui=!1,se=je.getUniforms(),Ye=Rt.uniforms;if(ft.useProgram(je.program)&&(Vr=!0,gi=!0,Ui=!0),X.id!==z&&(z=X.id,gi=!0),Vr||Z!==S){ft.buffers.depth.getReversed()&&S.reversedDepth!==!0&&(S._reversedDepth=!0,S.updateProjectionMatrix()),se.setValue(k,"projectionMatrix",S.projectionMatrix),se.setValue(k,"viewMatrix",S.matrixWorldInverse);let He=se.map.cameraPosition;He!==void 0&&He.setValue(k,Mn.setFromMatrixPosition(S.matrixWorld)),ye.logarithmicDepthBuffer&&se.setValue(k,"logDepthBufFC",2/(Math.log(S.far+1)/Math.LN2)),(X.isMeshPhongMaterial||X.isMeshToonMaterial||X.isMeshLambertMaterial||X.isMeshBasicMaterial||X.isMeshStandardMaterial||X.isShaderMaterial)&&se.setValue(k,"isOrthographic",S.isOrthographicCamera===!0),Z!==S&&(Z=S,gi=!0,Ui=!0)}if(Rt.needsLights&&(cn.state.sunShadowMap.length>0&&se.setValue(k,"sunShadowMap",cn.state.sunShadowMap,zt),cn.state.directionalShadowMap.length>0&&se.setValue(k,"directionalShadowMap",cn.state.directionalShadowMap,zt),cn.state.spotShadowMap.length>0&&se.setValue(k,"spotShadowMap",cn.state.spotShadowMap,zt),cn.state.pointShadowMap.length>0&&se.setValue(k,"pointShadowMap",cn.state.pointShadowMap,zt)),q.isSkinnedMesh){se.setOptional(k,q,"bindMatrix"),se.setOptional(k,q,"bindMatrixInverse");let Te=q.skeleton;Te&&(Te.boneTexture===null&&Te.computeBoneTexture(),se.setValue(k,"boneTexture",Te.boneTexture,zt))}q.isBatchedMesh&&(se.setOptional(k,q,"batchingTexture"),se.setValue(k,"batchingTexture",q._matricesTexture,zt),se.setOptional(k,q,"batchingIdTexture"),se.setValue(k,"batchingIdTexture",q._indirectTexture,zt),se.setOptional(k,q,"batchingColorTexture"),q._colorsTexture!==null&&se.setValue(k,"batchingColorTexture",q._colorsTexture,zt));let Rn=J.morphAttributes;if((Rn.position!==void 0||Rn.normal!==void 0||Rn.color!==void 0)&&nt.update(q,J,je),(gi||Rt.receiveShadow!==q.receiveShadow)&&(Rt.receiveShadow=q.receiveShadow,se.setValue(k,"receiveShadow",q.receiveShadow)),(X.isMeshStandardMaterial||X.isMeshLambertMaterial||X.isMeshPhongMaterial)&&X.envMap===null&&O.environment!==null&&(Ye.envMapIntensity.value=O.environmentIntensity),Ye.dfgLUT!==void 0&&(Ye.dfgLUT.value=rv()),gi){if(se.setValue(k,"toneMappingExposure",C.toneMappingExposure),Rt.needsLights&&nf(Ye,Ui),gt&&X.fog===!0&&lt.refreshFogUniforms(Ye,gt),lt.refreshMaterialUniforms(Ye,X,dt,Ct,T.state.transmissionRenderTarget[S.id]),Rt.needsLights&&Rt.numLightProbeGrids>0){let Te=w,He=0;for(let Kn of T.state.lightProbeGridArray)Kn.texture!==null&&(Te.textures[He]=Kn.texture,Te.min[He]=Kn.boundingBox.min,Te.max[He]=Kn.boundingBox.max,Te.resolution[He]=Kn.resolution,He++);for(let Kn in Te)Te[Kn].length=He;Ye.probesSH.value=Te.textures,Ye.probesMin.value=Te.min,Ye.probesMax.value=Te.max,Ye.probesResolution.value=Te.resolution}Us.upload(k,lh(Rt),Ye,zt)}if(X.isShaderMaterial&&X.uniformsNeedUpdate===!0&&(Us.upload(k,lh(Rt),Ye,zt),X.uniformsNeedUpdate=!1),X.isSpriteMaterial&&se.setValue(k,"center",q.center),se.setValue(k,"modelViewMatrix",q.modelViewMatrix),se.setValue(k,"normalMatrix",q.normalMatrix),se.setValue(k,"modelMatrix",q.matrixWorld),X.uniformsGroups!==void 0){let Te=X.uniformsGroups;for(let He=0,Kn=Te.length;He<Kn;He++){let dh=Te[He];Pt.update(dh,je),Pt.bind(dh,je)}}return je}function nf(S,O){S.ambientLightColor.needsUpdate=O,S.lightProbe.needsUpdate=O,S.sunLights.needsUpdate=O,S.sunLightShadows.needsUpdate=O,S.directionalLights.needsUpdate=O,S.directionalLightShadows.needsUpdate=O,S.pointLights.needsUpdate=O,S.pointLightShadows.needsUpdate=O,S.spotLights.needsUpdate=O,S.spotLightShadows.needsUpdate=O,S.rectAreaLights.needsUpdate=O,S.hemisphereLights.needsUpdate=O}function sf(S){return S.isMeshLambertMaterial||S.isMeshToonMaterial||S.isMeshPhongMaterial||S.isMeshStandardMaterial||S.isShadowMaterial||S.isShaderMaterial&&S.lights===!0}this.getActiveCubeFace=function(){return G},this.getActiveMipmapLevel=function(){return F},this.getRenderTarget=function(){return Y},this.setRenderTargetTextures=function(S,O,J){let X=Nt.get(S);X.__autoAllocateDepthBuffer=S.resolveDepthBuffer===!1,X.__autoAllocateDepthBuffer===!1&&(X.__useRenderToTexture=!1),Nt.get(S.texture).__webglTexture=O,Nt.get(S.depthTexture).__webglTexture=X.__autoAllocateDepthBuffer?void 0:J,X.__hasExternalTextures=!0},this.setRenderTargetFramebuffer=function(S,O){let J=Nt.get(S);J.__webglFramebuffer=O,J.__useDefaultFramebuffer=O===void 0},this.setRenderTarget=function(S,O=0,J=0){Y=S,G=O,F=J;let X=null,q=!1,gt=!1;if(S){let mt=Nt.get(S);if(mt.__useDefaultFramebuffer!==void 0){ft.bindFramebuffer(k.FRAMEBUFFER,mt.__webglFramebuffer),j.copy(S.viewport),ut.copy(S.scissor),Et=S.scissorTest,ft.viewport(j),ft.scissor(ut),ft.setScissorTest(Et),z=-1;return}else if(mt.__webglFramebuffer===void 0)zt.setupRenderTarget(S);else if(mt.__hasExternalTextures)zt.rebindTextures(S,Nt.get(S.texture).__webglTexture,Nt.get(S.depthTexture).__webglTexture);else if(S.depthBuffer){let Wt=S.depthTexture;if(mt.__boundDepthTexture!==Wt){if(Wt!==null&&Nt.has(Wt)&&(S.width!==Wt.image.width||S.height!==Wt.image.height))throw new Error("THREE.WebGLRenderer: Attached DepthTexture is initialized to the incorrect size.");zt.setupDepthRenderbuffer(S)}}let bt=S.texture;(bt.isData3DTexture||bt.isDataArrayTexture||bt.isCompressedArrayTexture)&&(gt=!0);let It=Nt.get(S).__webglFramebuffer;S.isWebGLCubeRenderTarget?(Array.isArray(It[O])?X=It[O][J]:X=It[O],q=!0):S.samples>0&&zt.useMultisampledRTT(S)===!1?X=Nt.get(S).__webglMultisampledFramebuffer:Array.isArray(It)?X=It[J]:X=It,j.copy(S.viewport),ut.copy(S.scissor),Et=S.scissorTest}else j.copy(St).multiplyScalar(dt).floor(),ut.copy(Bt).multiplyScalar(dt).floor(),Et=ee;if(J!==0&&(X=H),ft.bindFramebuffer(k.FRAMEBUFFER,X)&&ft.drawBuffers(S,X),ft.viewport(j),ft.scissor(ut),ft.setScissorTest(Et),q){let mt=Nt.get(S.texture);k.framebufferTexture2D(k.FRAMEBUFFER,k.COLOR_ATTACHMENT0,k.TEXTURE_CUBE_MAP_POSITIVE_X+O,mt.__webglTexture,J)}else if(gt){let mt=O;for(let bt=0;bt<S.textures.length;bt++){let It=Nt.get(S.textures[bt]);k.framebufferTextureLayer(k.FRAMEBUFFER,k.COLOR_ATTACHMENT0+bt,It.__webglTexture,J,mt)}}else if(S!==null&&J!==0){let mt=Nt.get(S.texture);k.framebufferTexture2D(k.FRAMEBUFFER,k.COLOR_ATTACHMENT0,k.TEXTURE_2D,mt.__webglTexture,J)}z=-1};function uh(S){let O=Nt.get(S);return(O.__readFormat!==S.format||O.__readType!==S.type)&&(O.__readFormat=S.format,O.__readType=S.type,O.__formatReadable=ye.textureFormatReadable(S.format),O.__typeReadable=ye.textureTypeReadable(S.type)),O}this.readRenderTargetPixels=function(S,O,J,X,q,gt,Tt,mt=0){if(!(S&&S.isWebGLRenderTarget)){Ht("WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");return}let bt=Nt.get(S).__webglFramebuffer;if(S.isWebGLCubeRenderTarget&&Tt!==void 0&&(bt=bt[Tt],Array.isArray(bt)&&(bt=bt[0])),bt){ft.bindFramebuffer(k.FRAMEBUFFER,bt);try{let It=S.textures[mt],Wt=It.format,$t=It.type;S.textures.length>1&&k.readBuffer(k.COLOR_ATTACHMENT0+mt);let At=uh(It);if(At.__formatReadable===!1){Ht("WebGLRenderer.readRenderTargetPixels: renderTarget is not in RGBA or implementation defined format.");return}if(At.__typeReadable===!1){Ht("WebGLRenderer.readRenderTargetPixels: renderTarget is not in UnsignedByteType or implementation defined type.");return}O>=0&&O<=S.width-X&&J>=0&&J<=S.height-q&&k.readPixels(O,J,X,q,st.convert(Wt),st.convert($t),gt)}finally{let It=Y!==null?Nt.get(Y).__webglFramebuffer:null;ft.bindFramebuffer(k.FRAMEBUFFER,It)}}},this.readRenderTargetPixelsAsync=async function(S,O,J,X,q,gt,Tt,mt=0){if(!(S&&S.isWebGLRenderTarget))throw new Error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");let bt=Nt.get(S).__webglFramebuffer;if(S.isWebGLCubeRenderTarget&&Tt!==void 0&&(bt=bt[Tt],Array.isArray(bt)&&(bt=bt[0])),bt)if(O>=0&&O<=S.width-X&&J>=0&&J<=S.height-q){ft.bindFramebuffer(k.FRAMEBUFFER,bt);let It=S.textures[mt],Wt=It.format,$t=It.type;S.textures.length>1&&k.readBuffer(k.COLOR_ATTACHMENT0+mt);let At=uh(It);if(At.__formatReadable===!1)throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in RGBA or implementation defined format.");if(At.__typeReadable===!1)throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in UnsignedByteType or implementation defined type.");let jt=k.createBuffer();k.bindBuffer(k.PIXEL_PACK_BUFFER,jt),k.bufferData(k.PIXEL_PACK_BUFFER,gt.byteLength,k.STREAM_READ),k.readPixels(O,J,X,q,st.convert(Wt),st.convert($t),0),k.bindBuffer(k.PIXEL_PACK_BUFFER,null);let Ie=Y!==null?Nt.get(Y).__webglFramebuffer:null;ft.bindFramebuffer(k.FRAMEBUFFER,Ie);let be=k.fenceSync(k.SYNC_GPU_COMMANDS_COMPLETE,0);return k.flush(),await Vu(k,be,4),k.bindBuffer(k.PIXEL_PACK_BUFFER,jt),k.getBufferSubData(k.PIXEL_PACK_BUFFER,0,gt),k.bindBuffer(k.PIXEL_PACK_BUFFER,null),k.deleteBuffer(jt),k.deleteSync(be),gt}else throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: requested read bounds are out of range.")},this.copyFramebufferToTexture=function(S,O=null,J=0){let X=Math.pow(2,-J),q=Math.floor(S.image.width*X),gt=Math.floor(S.image.height*X),Tt=O!==null?O.x:0,mt=O!==null?O.y:0;zt.setTexture2D(S,0),k.copyTexSubImage2D(k.TEXTURE_2D,J,0,0,Tt,mt,q,gt),ft.unbindTexture()},this.copyTextureToTexture=function(S,O,J=null,X=null,q=0,gt=0){let Tt,mt,bt,It,Wt,$t,At,jt,Ie,be=S.isCompressedTexture?S.mipmaps[gt]:S.image;if(J!==null)Tt=J.max.x-J.min.x,mt=J.max.y-J.min.y,bt=J.isBox3?J.max.z-J.min.z:1,It=J.min.x,Wt=J.min.y,$t=J.isBox3?J.min.z:0;else{let se=Math.pow(2,-q);Tt=Math.floor(be.width*se),mt=Math.floor(be.height*se),S.isDataArrayTexture?bt=be.depth:S.isData3DTexture?bt=Math.floor(be.depth*se):bt=1,It=0,Wt=0,$t=0}X!==null?(At=X.x,jt=X.y,Ie=X.z):(At=0,jt=0,Ie=0);let me=st.convert(O.format),$e=st.convert(O.type),Rt;O.isData3DTexture?(zt.setTexture3D(O,0),Rt=k.TEXTURE_3D):O.isDataArrayTexture||O.isCompressedArrayTexture?(zt.setTexture2DArray(O,0),Rt=k.TEXTURE_2D_ARRAY):(zt.setTexture2D(O,0),Rt=k.TEXTURE_2D),ft.activeTexture(k.TEXTURE0),ft.pixelStorei(k.UNPACK_FLIP_Y_WEBGL,O.flipY),ft.pixelStorei(k.UNPACK_PREMULTIPLY_ALPHA_WEBGL,O.premultiplyAlpha),ft.pixelStorei(k.UNPACK_ALIGNMENT,O.unpackAlignment);let cn=ft.getParameter(k.UNPACK_ROW_LENGTH),oe=ft.getParameter(k.UNPACK_IMAGE_HEIGHT),Di=ft.getParameter(k.UNPACK_SKIP_PIXELS),je=ft.getParameter(k.UNPACK_SKIP_ROWS),Vr=ft.getParameter(k.UNPACK_SKIP_IMAGES);ft.pixelStorei(k.UNPACK_ROW_LENGTH,be.width),ft.pixelStorei(k.UNPACK_IMAGE_HEIGHT,be.height),ft.pixelStorei(k.UNPACK_SKIP_PIXELS,It),ft.pixelStorei(k.UNPACK_SKIP_ROWS,Wt),ft.pixelStorei(k.UNPACK_SKIP_IMAGES,$t);let gi=S.isDataArrayTexture||S.isData3DTexture,Ui=O.isDataArrayTexture||O.isData3DTexture;if(S.isDepthTexture){let se=Nt.get(S),Ye=Nt.get(O),Rn=Nt.get(se.__renderTarget),Te=Nt.get(Ye.__renderTarget);ft.bindFramebuffer(k.READ_FRAMEBUFFER,Rn.__webglFramebuffer),ft.bindFramebuffer(k.DRAW_FRAMEBUFFER,Te.__webglFramebuffer);for(let He=0;He<bt;He++)gi&&(k.framebufferTextureLayer(k.READ_FRAMEBUFFER,k.COLOR_ATTACHMENT0,Nt.get(S).__webglTexture,q,$t+He),k.framebufferTextureLayer(k.DRAW_FRAMEBUFFER,k.COLOR_ATTACHMENT0,Nt.get(O).__webglTexture,gt,Ie+He)),k.blitFramebuffer(It,Wt,It+Tt,Wt+mt,At,jt,At+Tt,jt+mt,k.DEPTH_BUFFER_BIT,k.NEAREST);ft.bindFramebuffer(k.READ_FRAMEBUFFER,null),ft.bindFramebuffer(k.DRAW_FRAMEBUFFER,null)}else if(q!==0||S.isRenderTargetTexture||Nt.has(S)){let se=Nt.get(S),Ye=Nt.get(O);ft.bindFramebuffer(k.READ_FRAMEBUFFER,P),ft.bindFramebuffer(k.DRAW_FRAMEBUFFER,V);for(let Rn=0;Rn<bt;Rn++)gi?k.framebufferTextureLayer(k.READ_FRAMEBUFFER,k.COLOR_ATTACHMENT0,se.__webglTexture,q,$t+Rn):k.framebufferTexture2D(k.READ_FRAMEBUFFER,k.COLOR_ATTACHMENT0,k.TEXTURE_2D,se.__webglTexture,q),Ui?k.framebufferTextureLayer(k.DRAW_FRAMEBUFFER,k.COLOR_ATTACHMENT0,Ye.__webglTexture,gt,Ie+Rn):k.framebufferTexture2D(k.DRAW_FRAMEBUFFER,k.COLOR_ATTACHMENT0,k.TEXTURE_2D,Ye.__webglTexture,gt),q!==0?k.blitFramebuffer(It,Wt,It+Tt,Wt+mt,At,jt,At+Tt,jt+mt,k.COLOR_BUFFER_BIT,k.NEAREST):Ui?k.copyTexSubImage3D(Rt,gt,At,jt,Ie+Rn,It,Wt,Tt,mt):k.copyTexSubImage2D(Rt,gt,At,jt,It,Wt,Tt,mt);ft.bindFramebuffer(k.READ_FRAMEBUFFER,null),ft.bindFramebuffer(k.DRAW_FRAMEBUFFER,null)}else Ui?S.isDataTexture||S.isData3DTexture?k.texSubImage3D(Rt,gt,At,jt,Ie,Tt,mt,bt,me,$e,be.data):O.isCompressedArrayTexture?k.compressedTexSubImage3D(Rt,gt,At,jt,Ie,Tt,mt,bt,me,be.data):k.texSubImage3D(Rt,gt,At,jt,Ie,Tt,mt,bt,me,$e,be):S.isDataTexture?k.texSubImage2D(k.TEXTURE_2D,gt,At,jt,Tt,mt,me,$e,be.data):S.isCompressedTexture?k.compressedTexSubImage2D(k.TEXTURE_2D,gt,At,jt,be.width,be.height,me,be.data):k.texSubImage2D(k.TEXTURE_2D,gt,At,jt,Tt,mt,me,$e,be);ft.pixelStorei(k.UNPACK_ROW_LENGTH,cn),ft.pixelStorei(k.UNPACK_IMAGE_HEIGHT,oe),ft.pixelStorei(k.UNPACK_SKIP_PIXELS,Di),ft.pixelStorei(k.UNPACK_SKIP_ROWS,je),ft.pixelStorei(k.UNPACK_SKIP_IMAGES,Vr),gt===0&&O.generateMipmaps===!0&&O.mipmapsAutoUpdate===!0&&k.generateMipmap(Rt),ft.unbindTexture()},this.initRenderTarget=function(S){Nt.get(S).__webglFramebuffer===void 0&&zt.setupRenderTarget(S)},this.initTexture=function(S){S.isCubeTexture?zt.setTextureCube(S,0):S.isData3DTexture?zt.setTexture3D(S,0):S.isDataArrayTexture||S.isCompressedArrayTexture?zt.setTexture2DArray(S,0):zt.setTexture2D(S,0),ft.unbindTexture()},this.resetState=function(){G=0,F=0,Y=null,ft.reset(),ct.reset()},typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}get coordinateSystem(){return En}get outputColorSpace(){return this._outputColorSpace}set outputColorSpace(t){this._outputColorSpace=t;let e=this.getContext();e.drawingBufferColorSpace=Qt._getDrawingBufferColorSpace(t),e.unpackColorSpace=Qt._getUnpackColorSpace()}};var Wo=class extends Hi{constructor(){super(),this.name="RoomEnvironment",this.position.y=-3.5;let t=new Re;t.deleteAttribute("uv");let e=new le({side:Ce}),n=new le,s=new gr(16777215,900,28,2);s.position.set(.418,16.199,.3),this.add(s);let r=new wt(t,e);r.position.set(-.757,13.219,.717),r.scale.set(31.713,28.305,28.591),this.add(r);let a=new sr(t,n,6),o=new De;o.position.set(-10.906,2.009,1.846),o.rotation.set(0,-.195,0),o.scale.set(2.328,7.905,4.651),o.updateMatrix(),a.setMatrixAt(0,o.matrix),o.position.set(-5.607,-.754,-.758),o.rotation.set(0,.994,0),o.scale.set(1.97,1.534,3.955),o.updateMatrix(),a.setMatrixAt(1,o.matrix),o.position.set(6.167,.857,7.803),o.rotation.set(0,.561,0),o.scale.set(3.927,6.285,3.687),o.updateMatrix(),a.setMatrixAt(2,o.matrix),o.position.set(-2.017,.018,6.124),o.rotation.set(0,.333,0),o.scale.set(2.002,4.566,2.064),o.updateMatrix(),a.setMatrixAt(3,o.matrix),o.position.set(2.291,-.756,-2.621),o.rotation.set(0,-.286,0),o.scale.set(1.546,1.552,1.496),o.updateMatrix(),a.setMatrixAt(4,o.matrix),o.position.set(-2.193,-.369,-5.547),o.rotation.set(0,.516,0),o.scale.set(3.875,3.487,2.986),o.updateMatrix(),a.setMatrixAt(5,o.matrix),this.add(a);let c=new wt(t,Bs(50));c.position.set(-16.116,14.37,8.208),c.scale.set(.1,2.428,2.739),this.add(c);let l=new wt(t,Bs(50));l.position.set(-16.109,18.021,-8.207),l.scale.set(.1,2.425,2.751),this.add(l);let h=new wt(t,Bs(17));h.position.set(14.904,12.198,-1.832),h.scale.set(.15,4.265,6.331),this.add(h);let u=new wt(t,Bs(43));u.position.set(-.462,8.89,14.52),u.scale.set(4.38,5.441,.088),this.add(u);let f=new wt(t,Bs(20));f.position.set(3.235,11.486,-12.541),f.scale.set(2.5,2,.1),this.add(f);let d=new wt(t,Bs(100));d.position.set(0,20,0),d.scale.set(1,.1,1),this.add(d)}dispose(){let t=new Set;this.traverse(e=>{e.isMesh&&(t.add(e.geometry),t.add(e.material))});for(let e of t)e.dispose()}};function Bs(i){return new Xi({color:0,emissive:16777215,emissiveIntensity:i})}var Ed={type:"change"},Gl={type:"start"},Ad={type:"end"},Xo=new Si,Td=new qe,av=Math.cos(70*ji.DEG2RAD),ke=new U,fn=2*Math.PI,he={NONE:-1,ROTATE:0,DOLLY:1,PAN:2,TOUCH_ROTATE:3,TOUCH_PAN:4,TOUCH_DOLLY_PAN:5,TOUCH_DOLLY_ROTATE:6},Vl=1e-6,Yo=class extends Sr{constructor(t,e=null){super(t,e),this.state=he.NONE,this.target=new U,this.cursor=new U,this.minDistance=0,this.maxDistance=1/0,this.minZoom=0,this.maxZoom=1/0,this.minTargetRadius=0,this.maxTargetRadius=1/0,this.minPolarAngle=0,this.maxPolarAngle=Math.PI,this.minAzimuthAngle=-1/0,this.maxAzimuthAngle=1/0,this.enableDamping=!1,this.dampingFactor=.05,this.enableZoom=!0,this.zoomSpeed=1,this.enableRotate=!0,this.rotateSpeed=1,this.keyRotateSpeed=1,this.enablePan=!0,this.panSpeed=1,this.screenSpacePanning=!0,this.keyPanSpeed=7,this.zoomToCursor=!1,this.autoRotate=!1,this.autoRotateSpeed=2,this.keys={LEFT:"ArrowLeft",UP:"ArrowUp",RIGHT:"ArrowRight",BOTTOM:"ArrowDown"},this.mouseButtons={LEFT:Ci.ROTATE,MIDDLE:Ci.DOLLY,RIGHT:Ci.PAN},this.touches={ONE:Pi.ROTATE,TWO:Pi.DOLLY_PAN},this.target0=this.target.clone(),this.position0=this.object.position.clone(),this.zoom0=this.object.zoom,this._cursorStyle="auto",this._domElementKeyEvents=null,this._lastPosition=new U,this._lastQuaternion=new xn,this._lastTargetPosition=new U,this._quat=new xn().setFromUnitVectors(t.up,new U(0,1,0)),this._quatInverse=this._quat.clone().invert(),this._spherical=new Cs,this._sphericalDelta=new Cs,this._scale=1,this._panOffset=new U,this._rotateStart=new Ut,this._rotateEnd=new Ut,this._rotateDelta=new Ut,this._panStart=new Ut,this._panEnd=new Ut,this._panDelta=new Ut,this._dollyStart=new Ut,this._dollyEnd=new Ut,this._dollyDelta=new Ut,this._dollyDirection=new U,this._mouse=new Ut,this._performCursorZoom=!1,this._pointers=[],this._pointerPositions={},this._controlActive=!1,this._onPointerMove=cv.bind(this),this._onPointerDown=ov.bind(this),this._onPointerUp=lv.bind(this),this._onContextMenu=gv.bind(this),this._onMouseWheel=dv.bind(this),this._onKeyDown=fv.bind(this),this._onTouchStart=pv.bind(this),this._onTouchMove=mv.bind(this),this._onMouseDown=hv.bind(this),this._onMouseMove=uv.bind(this),this._interceptControlDown=xv.bind(this),this._interceptControlUp=vv.bind(this),this.domElement!==null&&this.connect(this.domElement),this.update()}set cursorStyle(t){this._cursorStyle=t,t==="grab"?this.domElement.style.cursor="grab":this.domElement.style.cursor="auto"}get cursorStyle(){return this._cursorStyle}connect(t){super.connect(t),this.domElement.addEventListener("pointerdown",this._onPointerDown),this.domElement.addEventListener("pointercancel",this._onPointerUp),this.domElement.addEventListener("contextmenu",this._onContextMenu),this.domElement.addEventListener("wheel",this._onMouseWheel,{passive:!1}),this.domElement.ownerDocument.addEventListener("keydown",this._interceptControlDown,{passive:!0,capture:!0}),this.domElement.style.touchAction="none"}disconnect(){this.state=he.NONE,this.domElement.removeEventListener("pointerdown",this._onPointerDown),this.domElement.ownerDocument.removeEventListener("pointermove",this._onPointerMove),this.domElement.ownerDocument.removeEventListener("pointerup",this._onPointerUp),this.domElement.removeEventListener("pointercancel",this._onPointerUp),this.domElement.removeEventListener("wheel",this._onMouseWheel),this.domElement.removeEventListener("contextmenu",this._onContextMenu),this.stopListenToKeyEvents(),this.domElement.ownerDocument.removeEventListener("keydown",this._interceptControlDown,{capture:!0}),this.domElement.ownerDocument.removeEventListener("keyup",this._interceptControlUp,{capture:!0}),this._controlActive=!1,this._pointers.length=0,this._pointerPositions={},this.domElement.style.touchAction="",this.domElement.style.cursor="auto"}dispose(){this.disconnect()}getPolarAngle(){return this._spherical.phi}getAzimuthalAngle(){return this._spherical.theta}getDistance(){return this.object.position.distanceTo(this.target)}listenToKeyEvents(t){t.addEventListener("keydown",this._onKeyDown),this._domElementKeyEvents=t}stopListenToKeyEvents(){this._domElementKeyEvents!==null&&(this._domElementKeyEvents.removeEventListener("keydown",this._onKeyDown),this._domElementKeyEvents=null)}saveState(){this.target0.copy(this.target),this.position0.copy(this.object.position),this.zoom0=this.object.zoom}reset(){this.target.copy(this.target0),this.object.position.copy(this.position0),this.object.zoom=this.zoom0,this.object.updateProjectionMatrix(),this.dispatchEvent(Ed),this.update(),this.state=he.NONE}pan(t,e){this._pan(t,e),this.update()}dollyIn(t){this._dollyIn(t),this.update()}dollyOut(t){this._dollyOut(t),this.update()}rotateLeft(t){this._rotateLeft(t),this.update()}rotateUp(t){this._rotateUp(t),this.update()}update(t=null){let e=this.object.position;ke.copy(e).sub(this.target),ke.applyQuaternion(this._quat),this._spherical.setFromVector3(ke),this.autoRotate&&this.state===he.NONE&&this._rotateLeft(this._getAutoRotationAngle(t)),this.enableDamping?(this._spherical.theta+=this._sphericalDelta.theta*this.dampingFactor,this._spherical.phi+=this._sphericalDelta.phi*this.dampingFactor):(this._spherical.theta+=this._sphericalDelta.theta,this._spherical.phi+=this._sphericalDelta.phi);let n=this.minAzimuthAngle,s=this.maxAzimuthAngle;isFinite(n)&&isFinite(s)&&(n<-Math.PI?n+=fn:n>Math.PI&&(n-=fn),s<-Math.PI?s+=fn:s>Math.PI&&(s-=fn),n<=s?this._spherical.theta=Math.max(n,Math.min(s,this._spherical.theta)):this._spherical.theta=this._spherical.theta>(n+s)/2?Math.max(n,this._spherical.theta):Math.min(s,this._spherical.theta)),this._spherical.phi=Math.max(this.minPolarAngle,Math.min(this.maxPolarAngle,this._spherical.phi)),this._spherical.makeSafe(),this.enableDamping===!0?this.target.addScaledVector(this._panOffset,this.dampingFactor):this.target.add(this._panOffset),this.target.sub(this.cursor),this.target.clampLength(this.minTargetRadius,this.maxTargetRadius),this.target.add(this.cursor);let r=!1;if(this.zoomToCursor&&this._performCursorZoom||this.object.isOrthographicCamera)this._spherical.radius=this._clampDistance(this._spherical.radius);else{let a=this._spherical.radius;this._spherical.radius=this._clampDistance(this._spherical.radius*this._scale),r=a!=this._spherical.radius}if(ke.setFromSpherical(this._spherical),ke.applyQuaternion(this._quatInverse),e.copy(this.target).add(ke),this.object.lookAt(this.target),this.enableDamping===!0?(this._sphericalDelta.theta*=1-this.dampingFactor,this._sphericalDelta.phi*=1-this.dampingFactor,this._panOffset.multiplyScalar(1-this.dampingFactor)):(this._sphericalDelta.set(0,0,0),this._panOffset.set(0,0,0)),this.zoomToCursor&&this._performCursorZoom){let a=null;if(this.object.isPerspectiveCamera){let o=ke.length();a=this._clampDistance(o*this._scale);let c=o-a;this.object.position.addScaledVector(this._dollyDirection,c),this.object.updateMatrixWorld(),r=!!c}else if(this.object.isOrthographicCamera){let o=new U(this._mouse.x,this._mouse.y,0);o.unproject(this.object);let c=this.object.zoom;this.object.zoom=Math.max(this.minZoom,Math.min(this.maxZoom,this.object.zoom/this._scale)),this.object.updateProjectionMatrix(),r=c!==this.object.zoom;let l=new U(this._mouse.x,this._mouse.y,0);l.unproject(this.object),this.object.position.sub(l).add(o),this.object.updateMatrixWorld(),a=ke.length()}else console.warn("WARNING: OrbitControls.js encountered an unknown camera type - zoom to cursor disabled."),this.zoomToCursor=!1;a!==null&&(this.screenSpacePanning?this.target.set(0,0,-1).transformDirection(this.object.matrix).multiplyScalar(a).add(this.object.position):(Xo.origin.copy(this.object.position),Xo.direction.set(0,0,-1).transformDirection(this.object.matrix),Math.abs(this.object.up.dot(Xo.direction))<av?this.object.lookAt(this.target):(Td.setFromNormalAndCoplanarPoint(this.object.up,this.target),Xo.intersectPlane(Td,this.target))))}else if(this.object.isOrthographicCamera){let a=this.object.zoom;this.object.zoom=Math.max(this.minZoom,Math.min(this.maxZoom,this.object.zoom/this._scale)),a!==this.object.zoom&&(this.object.updateProjectionMatrix(),r=!0)}return this._scale=1,this._performCursorZoom=!1,r||this._lastPosition.distanceToSquared(this.object.position)>Vl||8*(1-this._lastQuaternion.dot(this.object.quaternion))>Vl||this._lastTargetPosition.distanceToSquared(this.target)>Vl?(this.dispatchEvent(Ed),this._lastPosition.copy(this.object.position),this._lastQuaternion.copy(this.object.quaternion),this._lastTargetPosition.copy(this.target),!0):!1}_getAutoRotationAngle(t){return t!==null?fn/60*this.autoRotateSpeed*t:fn/60/60*this.autoRotateSpeed}_getZoomScale(t){let e=Math.abs(t*.01);return Math.pow(.95,this.zoomSpeed*e)}_rotateLeft(t){this._sphericalDelta.theta-=t}_rotateUp(t){this._sphericalDelta.phi-=t}_panLeft(t,e){ke.setFromMatrixColumn(e,0),ke.multiplyScalar(-t),this._panOffset.add(ke)}_panUp(t,e){this.screenSpacePanning===!0?ke.setFromMatrixColumn(e,1):(ke.setFromMatrixColumn(e,0),ke.crossVectors(this.object.up,ke)),ke.multiplyScalar(t),this._panOffset.add(ke)}_pan(t,e){let n=this.domElement;if(this.object.isPerspectiveCamera){let s=this.object.position;ke.copy(s).sub(this.target);let r=ke.length();r*=Math.tan(this.object.fov/2*Math.PI/180),this._panLeft(2*t*r/n.clientHeight,this.object.matrix),this._panUp(2*e*r/n.clientHeight,this.object.matrix)}else this.object.isOrthographicCamera?(this._panLeft(t*(this.object.right-this.object.left)/this.object.zoom/n.clientWidth,this.object.matrix),this._panUp(e*(this.object.top-this.object.bottom)/this.object.zoom/n.clientHeight,this.object.matrix)):(console.warn("WARNING: OrbitControls.js encountered an unknown camera type - pan disabled."),this.enablePan=!1)}_dollyOut(t){this.object.isPerspectiveCamera||this.object.isOrthographicCamera?this._scale/=t:(console.warn("WARNING: OrbitControls.js encountered an unknown camera type - dolly/zoom disabled."),this.enableZoom=!1)}_dollyIn(t){this.object.isPerspectiveCamera||this.object.isOrthographicCamera?this._scale*=t:(console.warn("WARNING: OrbitControls.js encountered an unknown camera type - dolly/zoom disabled."),this.enableZoom=!1)}_updateZoomParameters(t,e){if(!this.zoomToCursor)return;this._performCursorZoom=!0;let n=this.domElement.getBoundingClientRect(),s=t-n.left,r=e-n.top,a=n.width,o=n.height;this._mouse.x=s/a*2-1,this._mouse.y=-(r/o)*2+1,this._dollyDirection.set(this._mouse.x,this._mouse.y,1).unproject(this.object).sub(this.object.position).normalize()}_clampDistance(t){return Math.max(this.minDistance,Math.min(this.maxDistance,t))}_handleMouseDownRotate(t){this._rotateStart.set(t.clientX,t.clientY)}_handleMouseDownDolly(t){this._updateZoomParameters(t.clientX,t.clientY),this._dollyStart.set(t.clientX,t.clientY)}_handleMouseDownPan(t){this._panStart.set(t.clientX,t.clientY)}_handleMouseMoveRotate(t){this._rotateEnd.set(t.clientX,t.clientY),this._rotateDelta.subVectors(this._rotateEnd,this._rotateStart).multiplyScalar(this.rotateSpeed);let e=this.domElement;this._rotateLeft(fn*this._rotateDelta.x/e.clientHeight),this._rotateUp(fn*this._rotateDelta.y/e.clientHeight),this._rotateStart.copy(this._rotateEnd),this.update()}_handleMouseMoveDolly(t){this._dollyEnd.set(t.clientX,t.clientY),this._dollyDelta.subVectors(this._dollyEnd,this._dollyStart),this._dollyDelta.y>0?this._dollyOut(this._getZoomScale(this._dollyDelta.y)):this._dollyDelta.y<0&&this._dollyIn(this._getZoomScale(this._dollyDelta.y)),this._dollyStart.copy(this._dollyEnd),this.zoomToCursor&&(this._performCursorZoom=!0,this._dollyDirection.set(this._mouse.x,this._mouse.y,1).unproject(this.object).sub(this.object.position).normalize()),this.update()}_handleMouseMovePan(t){this._panEnd.set(t.clientX,t.clientY),this._panDelta.subVectors(this._panEnd,this._panStart).multiplyScalar(this.panSpeed),this._pan(this._panDelta.x,this._panDelta.y),this._panStart.copy(this._panEnd),this.update()}_handleMouseWheel(t){this._updateZoomParameters(t.clientX,t.clientY),t.deltaY<0?this._dollyIn(this._getZoomScale(t.deltaY)):t.deltaY>0&&this._dollyOut(this._getZoomScale(t.deltaY)),this.update()}_handleKeyDown(t){let e=!1;switch(t.code){case this.keys.UP:t.ctrlKey||t.metaKey||t.shiftKey?this.enableRotate&&this._rotateUp(fn*this.keyRotateSpeed/this.domElement.clientHeight):this.enablePan&&this._pan(0,this.keyPanSpeed),e=!0;break;case this.keys.BOTTOM:t.ctrlKey||t.metaKey||t.shiftKey?this.enableRotate&&this._rotateUp(-fn*this.keyRotateSpeed/this.domElement.clientHeight):this.enablePan&&this._pan(0,-this.keyPanSpeed),e=!0;break;case this.keys.LEFT:t.ctrlKey||t.metaKey||t.shiftKey?this.enableRotate&&this._rotateLeft(fn*this.keyRotateSpeed/this.domElement.clientHeight):this.enablePan&&this._pan(this.keyPanSpeed,0),e=!0;break;case this.keys.RIGHT:t.ctrlKey||t.metaKey||t.shiftKey?this.enableRotate&&this._rotateLeft(-fn*this.keyRotateSpeed/this.domElement.clientHeight):this.enablePan&&this._pan(-this.keyPanSpeed,0),e=!0;break}e&&(t.preventDefault(),this.update())}_handleTouchStartRotate(t){if(this._pointers.length===1)this._rotateStart.set(t.pageX,t.pageY);else{let e=this._getSecondPointerPosition(t),n=.5*(t.pageX+e.x),s=.5*(t.pageY+e.y);this._rotateStart.set(n,s)}}_handleTouchStartPan(t){if(this._pointers.length===1)this._panStart.set(t.pageX,t.pageY);else{let e=this._getSecondPointerPosition(t),n=.5*(t.pageX+e.x),s=.5*(t.pageY+e.y);this._panStart.set(n,s)}}_handleTouchStartDolly(t){let e=this._getSecondPointerPosition(t),n=t.pageX-e.x,s=t.pageY-e.y,r=Math.sqrt(n*n+s*s);this._dollyStart.set(0,r)}_handleTouchStartDollyPan(t){this.enableZoom&&this._handleTouchStartDolly(t),this.enablePan&&this._handleTouchStartPan(t)}_handleTouchStartDollyRotate(t){this.enableZoom&&this._handleTouchStartDolly(t),this.enableRotate&&this._handleTouchStartRotate(t)}_handleTouchMoveRotate(t){if(this._pointers.length==1)this._rotateEnd.set(t.pageX,t.pageY);else{let n=this._getSecondPointerPosition(t),s=.5*(t.pageX+n.x),r=.5*(t.pageY+n.y);this._rotateEnd.set(s,r)}this._rotateDelta.subVectors(this._rotateEnd,this._rotateStart).multiplyScalar(this.rotateSpeed);let e=this.domElement;this._rotateLeft(fn*this._rotateDelta.x/e.clientHeight),this._rotateUp(fn*this._rotateDelta.y/e.clientHeight),this._rotateStart.copy(this._rotateEnd)}_handleTouchMovePan(t){if(this._pointers.length===1)this._panEnd.set(t.pageX,t.pageY);else{let e=this._getSecondPointerPosition(t),n=.5*(t.pageX+e.x),s=.5*(t.pageY+e.y);this._panEnd.set(n,s)}this._panDelta.subVectors(this._panEnd,this._panStart).multiplyScalar(this.panSpeed),this._pan(this._panDelta.x,this._panDelta.y),this._panStart.copy(this._panEnd)}_handleTouchMoveDolly(t){let e=this._getSecondPointerPosition(t),n=t.pageX-e.x,s=t.pageY-e.y,r=Math.sqrt(n*n+s*s);this._dollyEnd.set(0,r),this._dollyDelta.set(0,Math.pow(this._dollyEnd.y/this._dollyStart.y,this.zoomSpeed)),this._dollyOut(this._dollyDelta.y),this._dollyStart.copy(this._dollyEnd);let a=(t.pageX+e.x)*.5,o=(t.pageY+e.y)*.5;this._updateZoomParameters(a,o)}_handleTouchMoveDollyPan(t){this.enableZoom&&this._handleTouchMoveDolly(t),this.enablePan&&this._handleTouchMovePan(t)}_handleTouchMoveDollyRotate(t){this.enableZoom&&this._handleTouchMoveDolly(t),this.enableRotate&&this._handleTouchMoveRotate(t)}_addPointer(t){this._pointers.push(t.pointerId)}_removePointer(t){delete this._pointerPositions[t.pointerId];for(let e=0;e<this._pointers.length;e++)if(this._pointers[e]==t.pointerId){this._pointers.splice(e,1);return}}_isTrackingPointer(t){for(let e=0;e<this._pointers.length;e++)if(this._pointers[e]==t.pointerId)return!0;return!1}_trackPointer(t){let e=this._pointerPositions[t.pointerId];e===void 0&&(e=new Ut,this._pointerPositions[t.pointerId]=e),e.set(t.pageX,t.pageY)}_getSecondPointerPosition(t){let e=t.pointerId===this._pointers[0]?this._pointers[1]:this._pointers[0];return this._pointerPositions[e]}_customWheelEvent(t){let e=t.deltaMode,n={clientX:t.clientX,clientY:t.clientY,deltaY:t.deltaY};switch(e){case 1:n.deltaY*=16;break;case 2:n.deltaY*=100;break}return t.ctrlKey&&!this._controlActive&&(n.deltaY*=10),n}};function ov(i){this.enabled!==!1&&(this._pointers.length===0&&(this.domElement.setPointerCapture(i.pointerId),this.domElement.ownerDocument.addEventListener("pointermove",this._onPointerMove),this.domElement.ownerDocument.addEventListener("pointerup",this._onPointerUp)),!this._isTrackingPointer(i)&&(this._addPointer(i),i.pointerType==="touch"?this._onTouchStart(i):this._onMouseDown(i),this._cursorStyle==="grab"&&(this.domElement.style.cursor="grabbing")))}function cv(i){this.enabled!==!1&&(i.pointerType==="touch"?this._onTouchMove(i):this._onMouseMove(i))}function lv(i){switch(this._removePointer(i),this._pointers.length){case 0:this.domElement.releasePointerCapture(i.pointerId),this.domElement.ownerDocument.removeEventListener("pointermove",this._onPointerMove),this.domElement.ownerDocument.removeEventListener("pointerup",this._onPointerUp),this.dispatchEvent(Ad),this.state=he.NONE,this._cursorStyle==="grab"&&(this.domElement.style.cursor="grab");break;case 1:let t=this._pointers[0],e=this._pointerPositions[t];this._onTouchStart({pointerId:t,pageX:e.x,pageY:e.y});break}}function hv(i){let t;switch(i.button){case 0:t=this.mouseButtons.LEFT;break;case 1:t=this.mouseButtons.MIDDLE;break;case 2:t=this.mouseButtons.RIGHT;break;default:t=-1}switch(t){case Ci.DOLLY:if(this.enableZoom===!1)return;this._handleMouseDownDolly(i),this.state=he.DOLLY;break;case Ci.ROTATE:if(i.ctrlKey||i.metaKey||i.shiftKey){if(this.enablePan===!1)return;this._handleMouseDownPan(i),this.state=he.PAN}else{if(this.enableRotate===!1)return;this._handleMouseDownRotate(i),this.state=he.ROTATE}break;case Ci.PAN:if(i.ctrlKey||i.metaKey||i.shiftKey){if(this.enableRotate===!1)return;this._handleMouseDownRotate(i),this.state=he.ROTATE}else{if(this.enablePan===!1)return;this._handleMouseDownPan(i),this.state=he.PAN}break;default:this.state=he.NONE}this.state!==he.NONE&&this.dispatchEvent(Gl)}function uv(i){switch(this.state){case he.ROTATE:if(this.enableRotate===!1)return;this._handleMouseMoveRotate(i);break;case he.DOLLY:if(this.enableZoom===!1)return;this._handleMouseMoveDolly(i);break;case he.PAN:if(this.enablePan===!1)return;this._handleMouseMovePan(i);break}}function dv(i){this.enabled===!1||this.enableZoom===!1||this.state!==he.NONE||(i.preventDefault(),this.dispatchEvent(Gl),this._handleMouseWheel(this._customWheelEvent(i)),this.dispatchEvent(Ad))}function fv(i){this.enabled!==!1&&this._handleKeyDown(i)}function pv(i){switch(this._trackPointer(i),this._pointers.length){case 1:switch(this.touches.ONE){case Pi.ROTATE:if(this.enableRotate===!1){this.state=he.NONE;break}this._handleTouchStartRotate(i),this.state=he.TOUCH_ROTATE;break;case Pi.PAN:if(this.enablePan===!1){this.state=he.NONE;break}this._handleTouchStartPan(i),this.state=he.TOUCH_PAN;break;default:this.state=he.NONE}break;case 2:switch(this.touches.TWO){case Pi.DOLLY_PAN:if(this.enableZoom===!1&&this.enablePan===!1)return;this._handleTouchStartDollyPan(i),this.state=he.TOUCH_DOLLY_PAN;break;case Pi.DOLLY_ROTATE:if(this.enableZoom===!1&&this.enableRotate===!1)return;this._handleTouchStartDollyRotate(i),this.state=he.TOUCH_DOLLY_ROTATE;break;default:this.state=he.NONE}break;default:this.state=he.NONE}this.state!==he.NONE&&this.dispatchEvent(Gl)}function mv(i){switch(this._trackPointer(i),this.state){case he.TOUCH_ROTATE:if(this.enableRotate===!1)return;this._handleTouchMoveRotate(i),this.update();break;case he.TOUCH_PAN:if(this.enablePan===!1)return;this._handleTouchMovePan(i),this.update();break;case he.TOUCH_DOLLY_PAN:if(this.enableZoom===!1&&this.enablePan===!1)return;this._handleTouchMoveDollyPan(i),this.update();break;case he.TOUCH_DOLLY_ROTATE:if(this.enableZoom===!1&&this.enableRotate===!1)return;this._handleTouchMoveDollyRotate(i),this.update();break;default:this.state=he.NONE}}function gv(i){this.enabled!==!1&&i.preventDefault()}function xv(i){i.key==="Control"&&(this._controlActive=!0,this.domElement.ownerDocument.addEventListener("keyup",this._interceptControlUp,{passive:!0,capture:!0}))}function vv(i){i.key==="Control"&&(this._controlActive=!1,this.domElement.ownerDocument.removeEventListener("keyup",this._interceptControlUp,{passive:!0,capture:!0}))}var Rd={iso:{az:-52,polar:62,zoom:1},top:{az:-90,polar:.8,zoom:1.06},front:{az:-90,polar:88,zoom:1.02},near:{az:-54,polar:66,zoom:.52}};function _v(i){return i<.5?2*i*i:1-(-2*i+2)**2/2}function Cd(i,t,e){return i<t?t:i>e?e:i}var qo=class{constructor(t,e={}){this.container=t,this.options=e,this.listeners={frame:[],resize:[]},this.dirty=!0,this.tween=null,this.viewId="iso",this.userZoomed=!1;let n=null;try{n=new Ho({antialias:!0,alpha:!0,powerPreference:"high-performance",stencil:!0})}catch(s){throw new Error("当前窗口不支持 WebGL，3D 结果视图不可用。"+(s&&s.message?"（"+s.message+"）":""))}if(!n||!n.getContext())throw new Error("当前窗口不支持 WebGL，3D 结果视图不可用。");n.setPixelRatio(Math.min(2,Math.max(1,window.devicePixelRatio||1))),n.setClearColor(0,0),n.outputColorSpace=hn,n.toneMapping=wr,n.toneMappingExposure=1.05,n.shadowMap.enabled=!0,n.shadowMap.type=qi,n.shadowMap.autoUpdate=!1,n.shadowMap.needsUpdate=!0,n.localClippingEnabled=!0,n.domElement.className="fcnc-canvas",n.domElement.setAttribute("aria-hidden","true"),t.appendChild(n.domElement),this.renderer=n,this.scene=new Hi,this.camera=new en(32,1,.05,5e4),this.camera.up.set(0,0,1),this.controls=new Yo(this.camera,n.domElement),this.controls.enableDamping=!0,this.controls.dampingFactor=.08,this.controls.screenSpacePanning=!0,this.controls.minDistance=1,this.controls.maxDistance=2e4,this.controls.maxPolarAngle=Math.PI,this.controls.addEventListener("change",()=>{this.userZoomed=!0,this.invalidate()}),this.controls.addEventListener("start",()=>{this.tween=null}),this._initEnvironment(),this._initLights(),this._initGround(),this.bounds={center:new U,radius:50,size:new U(100,100,10)},this.resizeObserver=typeof ResizeObserver<"u"?new ResizeObserver(()=>this.resize()):null,this.resizeObserver&&this.resizeObserver.observe(t),this.animate=this.animate.bind(this),this.raf=requestAnimationFrame(this.animate)}_initEnvironment(){let t=new Fs(this.renderer);t.compileEquirectangularShader(),this.environment=t.fromScene(new Wo,.04).texture,this.scene.environment=this.environment,this.scene.environmentIntensity=.55,t.dispose()}_initLights(){this.hemisphere=new fr(16054527,3820122,.55),this.scene.add(this.hemisphere),this.key=new Yi(16777215,2.3),this.key.castShadow=!0,this.key.shadow.mapSize.set(2048,2048),this.key.shadow.bias=-6e-4,this.key.shadow.normalBias=.4,this.scene.add(this.key),this.scene.add(this.key.target),this.fill=new Yi(14674423,.65),this.scene.add(this.fill),this.rim=new Yi(16777215,.5),this.scene.add(this.rim)}_initGround(){this.ground=new wt(new Un(1,1),new ur({color:2240575,opacity:.18,transparent:!0,depthWrite:!1})),this.ground.receiveShadow=!0,this.ground.renderOrder=-1,this.scene.add(this.ground),this.grid=new br(100,20,10135992,10135992),this.grid.rotation.x=Math.PI/2,this.grid.material.transparent=!0,this.grid.material.opacity=.16,this.grid.material.depthWrite=!1,this.scene.add(this.grid)}onFrame(t){return this.listeners.frame.push(t),()=>{this.listeners.frame=this.listeners.frame.filter(e=>e!==t)}}onResize(t){return this.listeners.resize.push(t),()=>{this.listeners.resize=this.listeners.resize.filter(e=>e!==t)}}invalidate(){this.dirty=!0}updateShadows(){this.renderer&&this.renderer.shadowMap&&(this.renderer.shadowMap.needsUpdate=!0)}setBounds(t,e){let n=new U(t.maxX-t.minX,t.maxY-t.minY,t.maxZ-t.minZ),s=new U(t.minX,t.minY,t.minZ),r=new U(t.maxX,t.maxY,t.maxZ);e&&(s.x=Math.min(s.x,-e.x/2),s.y=Math.min(s.y,-e.y/2),r.x=Math.max(r.x,e.x/2),r.y=Math.max(r.y,e.y/2));let a=s.clone().add(r).multiplyScalar(.5),o=r.clone().sub(s),c=Math.max(1,n.length()/2),l=Math.max(1,o.length()/2);this.bounds={min:s,max:r,center:a,size:o,radius:l,focusRadius:Math.max(c*1.12,l*.78)};let h=Math.max(o.x,o.y,1);this.axes||(this.axes=new Mr(1),this.axes.material.transparent=!0,this.axes.material.opacity=.55,this.axes.material.depthWrite=!1,this.scene.add(this.axes)),this.axes.scale.setScalar(Math.max(2,Math.max(n.x,n.y)*.22)),this.axes.position.set(s.x,s.y,s.z-.1),this.ground.geometry.dispose(),this.ground.geometry=new Un(h*5,h*5),this.ground.position.set(a.x,a.y,s.z-.35),this.grid.scale.setScalar(Math.max(.5,h/100)),this.grid.position.set(a.x,a.y,s.z-.3),this.grid.material.opacity=.14;let u=Math.max(10,this.bounds.radius*2.8);this.key.position.set(a.x+h*.9,a.y-h*1.1,r.z+h*2.2),this.key.target.position.copy(a),this.key.shadow.camera.left=-h*1.8,this.key.shadow.camera.right=h*1.8,this.key.shadow.camera.top=h*1.8,this.key.shadow.camera.bottom=-h*1.8,this.key.shadow.camera.near=.5,this.key.shadow.camera.far=u*6,this.key.shadow.camera.updateProjectionMatrix(),this.updateShadows(),this.fill.position.set(a.x-h*1.2,a.y+h*.8,a.z+h*1.2),this.rim.position.set(a.x+h*.2,a.y+h*1.4,a.z+h*.6),this.resetView(!0)}_cameraTarget(t,e=1){let n=Rd[t]||Rd.iso,s=n.polar*Math.PI/180,r=n.az*Math.PI/180,o=(this.bounds.focusRadius||this.bounds.radius)/Math.sin(this.camera.fov*Math.PI/360)*1.02*(n.zoom||1)*e;return{position:new U(this.bounds.center.x+o*Math.sin(s)*Math.cos(r),this.bounds.center.y+o*Math.sin(s)*Math.sin(r),this.bounds.center.z+o*Math.cos(s)),target:this.bounds.center.clone(),distance:o}}setView(t,e=!1){let n=this._cameraTarget(t);if(this.viewId=t,this.userZoomed=!1,e){this.camera.position.copy(n.position),this.controls.target.copy(n.target),this.camera.lookAt(n.target),this.controls.update(),this.invalidate();return}this.tween={from:this.camera.position.clone(),to:n.position,fromTarget:this.controls.target.clone(),toTarget:n.target,start:performance.now(),duration:360},this.invalidate()}resetView(t=!1){this.setView("iso",t)}zoomBy(t){let e=this.camera.position.clone().sub(this.controls.target),n=Cd(e.length()/t,this.controls.minDistance,this.controls.maxDistance);e.setLength(n),this.camera.position.copy(this.controls.target).add(e),this.controls.update(),this.invalidate()}resize(){let t=Math.max(1,this.container.clientWidth),e=Math.max(1,this.container.clientHeight);this.renderer.setSize(t,e,!1),this.camera.aspect=t/e,this.camera.updateProjectionMatrix();for(let n of this.listeners.resize)try{n({width:t,height:e})}catch{}this.invalidate()}setTheme(t){this.ground.material.color.copy(t.shadow),this.ground.material.opacity=t.shadowOpacity,this.grid.material.color.copy(t.grid),this.grid.material.opacity=t.dark?.28:.14,this.key.intensity=t.dark?1.85:2.3,this.hemisphere.intensity=t.dark?.42:.55,this.scene.environmentIntensity=t.dark?.34:.55,this.renderer.toneMappingExposure=t.dark?.95:1.05,this.axes&&(this.axes.material.opacity=t.dark?.7:.55),this.invalidate()}animate(){this.raf=requestAnimationFrame(this.animate);let t=performance.now();if(this.tween){let e=Cd((t-this.tween.start)/this.tween.duration,0,1),n=_v(e);this.camera.position.lerpVectors(this.tween.from,this.tween.to,n),this.controls.target.lerpVectors(this.tween.fromTarget,this.tween.toTarget,n),e>=1&&(this.tween=null),this.invalidate()}if(this.controls.update(),!!this.dirty){this.dirty=!1,this.renderer.render(this.scene,this.camera);for(let e of this.listeners.frame)try{e()}catch{}}}dispose(){cancelAnimationFrame(this.raf),this.resizeObserver&&this.resizeObserver.disconnect(),this.controls.dispose(),this.scene.traverse(t=>{t.geometry&&t.geometry.dispose(),t.material&&(Array.isArray(t.material)?t.material.forEach(e=>e.dispose()):t.material.dispose())}),this.environment&&this.environment.dispose(),this.renderer.dispose(),this.renderer.domElement.parentNode&&this.renderer.domElement.parentNode.removeChild(this.renderer.domElement)}};function Le(i,t){return new Lt(i||t)}function Wl(i={}){return{dark:!!i.dark,top:Le(i.surfaceTop,"#c3cedd"),floor:Le(i.surfaceTop,"#c3cedd").multiplyScalar(.94),wall:Le(i.side,"#8c9db0"),bottom:Le(i.surfaceDeep,"#6d8094"),residual:Le(i.residual,"#df9a3c"),residualStrong:Le(i.residualStrong,"#c07a12"),overcut:Le(i.overcut,"#cf574a"),match:Le(i.match,"#a9b9cb"),edge:Le(i.boundary,"#1c3047"),target:Le(i.target,"#2f6fed"),stock:Le(i.stock,"#94a5b8"),tool:Le(i.tool,"#dfe6ef"),rapid:Le(i.rapid,"#7d8c9d"),ink:Le(i.ink,"#0b1526"),muted:Le(i.muted,"#7d8ca0"),accent:Le(i.accent,"#2f6fed"),grid:Le(i.grid,"#e4e9f1"),paper:Le(i.paper,"#ffffff"),section:Le(i.dark?"#46607a":"#9fb0c2","#9fb0c2"),shadow:Le(i.dark?"#000000":"#22303f","#22303f"),shadowOpacity:i.dark?.4:.18}}var Pd=new Ue,Zo=new U,kn=class extends vr{constructor(){super(),this.isLineSegmentsGeometry=!0,this.type="LineSegmentsGeometry";let t=[-1,2,0,1,2,0,-1,1,0,1,1,0,-1,0,0,1,0,0,-1,-1,0,1,-1,0],e=[-1,2,1,2,-1,1,1,1,-1,-1,1,-1,-1,-2,1,-2],n=[0,2,1,2,3,1,2,4,3,4,5,3,4,6,5,6,7,5];this.setIndex(n),this.setAttribute("position",new ne(t,3)),this.setAttribute("uv",new ne(e,2))}applyMatrix4(t){let e=this.attributes.instanceStart,n=this.attributes.instanceEnd;return e!==void 0&&(e.applyMatrix4(t),n.applyMatrix4(t),e.needsUpdate=!0),this.boundingBox!==null&&this.computeBoundingBox(),this.boundingSphere!==null&&this.computeBoundingSphere(),this}setPositions(t){let e;t instanceof Float32Array?e=t:Array.isArray(t)&&(e=new Float32Array(t));let n=new Ri(e,6,1);return this.setAttribute("instanceStart",new Ln(n,3,0)),this.setAttribute("instanceEnd",new Ln(n,3,3)),this.instanceCount=this.attributes.instanceStart.count,this.computeBoundingBox(),this.computeBoundingSphere(),this}setColors(t){let e;t instanceof Float32Array?e=t:Array.isArray(t)&&(e=new Float32Array(t));let n=new Ri(e,6,1);return this.setAttribute("instanceColorStart",new Ln(n,3,0)),this.setAttribute("instanceColorEnd",new Ln(n,3,3)),this}fromWireframeGeometry(t){return this.setPositions(t.attributes.position.array),this}fromEdgesGeometry(t){return this.setPositions(t.attributes.position.array),this}fromMesh(t){return this.fromWireframeGeometry(new hr(t.geometry)),this}fromLineSegments(t){let e=t.geometry;return this.setPositions(e.attributes.position.array),this}computeBoundingBox(){this.boundingBox===null&&(this.boundingBox=new Ue);let t=this.attributes.instanceStart,e=this.attributes.instanceEnd;t!==void 0&&e!==void 0&&(this.boundingBox.setFromBufferAttribute(t),Pd.setFromBufferAttribute(e),this.boundingBox.union(Pd))}computeBoundingSphere(){this.boundingSphere===null&&(this.boundingSphere=new _n),this.boundingBox===null&&this.computeBoundingBox();let t=this.attributes.instanceStart,e=this.attributes.instanceEnd;if(t!==void 0&&e!==void 0){let n=this.boundingSphere.center;this.boundingBox.getCenter(n);let s=0;for(let r=0,a=t.count;r<a;r++)Zo.fromBufferAttribute(t,r),s=Math.max(s,n.distanceToSquared(Zo)),Zo.fromBufferAttribute(e,r),s=Math.max(s,n.distanceToSquared(Zo));this.boundingSphere.radius=Math.sqrt(s),isNaN(this.boundingSphere.radius)&&console.error("THREE.LineSegmentsGeometry.computeBoundingSphere(): Computed radius is NaN. The instanced position data is likely to have NaN values.",this)}}toJSON(){}};xt.line={worldUnits:{value:1},linewidth:{value:1},resolution:{value:new Ut},dashOffset:{value:0},dashScale:{value:1},dashSize:{value:1},gapSize:{value:1}};un.line={uniforms:Dr.merge([xt.common,xt.fog,xt.line]),vertexShader:`
		#include <common>
		#include <color_pars_vertex>
		#include <fog_pars_vertex>
		#include <logdepthbuf_pars_vertex>
		#include <clipping_planes_pars_vertex>

		uniform float linewidth;
		uniform vec2 resolution;

		attribute vec3 instanceStart;
		attribute vec3 instanceEnd;

		attribute vec3 instanceColorStart;
		attribute vec3 instanceColorEnd;

		#ifdef WORLD_UNITS

			varying vec4 worldPos;
			varying vec3 worldStart;
			varying vec3 worldEnd;

			#ifdef USE_DASH

				varying vec2 vUv;

			#endif

		#else

			varying vec2 vUv;

		#endif

		#ifdef USE_DASH

			uniform float dashScale;
			attribute float instanceDistanceStart;
			attribute float instanceDistanceEnd;
			varying float vLineDistance;

		#endif

		float trimSegmentAlpha( const in vec4 start, const in vec4 end ) {

			// compute the interpolation factor needed to trim the segment so it terminates
			// between the camera plane and the near plane

			// conservative estimate of the near plane
			float a = projectionMatrix[ 2 ][ 2 ]; // 3nd entry in 3th column
			float b = projectionMatrix[ 3 ][ 2 ]; // 3nd entry in 4th column

			// we need different nearEstimate formula for reversed and default depth buffer
			// a is positive with a reversed depth buffer so it can be used for controlling the code flow
			float nearEstimate = ( a > 0.0 ) ? ( - b / ( a + 1.0 ) ) : ( - 0.5 * b / a );

			return ( nearEstimate - start.z ) / ( end.z - start.z );

		}

		void main() {

			#ifdef USE_COLOR

				vColor.xyz = ( position.y < 0.5 ) ? instanceColorStart : instanceColorEnd;

			#endif

			float aspect = resolution.x / resolution.y;

			// camera space
			vec4 start = modelViewMatrix * vec4( instanceStart, 1.0 );
			vec4 end = modelViewMatrix * vec4( instanceEnd, 1.0 );

			#ifdef USE_DASH

				float lineDistanceStart = dashScale * instanceDistanceStart;
				float lineDistanceEnd = dashScale * instanceDistanceEnd;

			#endif

			#ifdef WORLD_UNITS

				worldStart = start.xyz;
				worldEnd = end.xyz;

			#else

				vUv = uv;

			#endif

			// special case for perspective projection, and segments that terminate either in, or behind, the camera plane
			// clearly the gpu firmware has a way of addressing this issue when projecting into ndc space
			// but we need to perform ndc-space calculations in the shader, so we must address this issue directly
			// perhaps there is a more elegant solution -- WestLangley

			bool perspective = ( projectionMatrix[ 2 ][ 3 ] == - 1.0 ); // 4th entry in the 3rd column

			if ( perspective ) {

				if ( start.z < 0.0 && end.z >= 0.0 ) {

					float alpha = trimSegmentAlpha( start, end );
					end.xyz = mix( start.xyz, end.xyz, alpha );

					#ifdef USE_DASH

						lineDistanceEnd = mix( lineDistanceStart, lineDistanceEnd, alpha );

					#endif

				} else if ( end.z < 0.0 && start.z >= 0.0 ) {

					float alpha = trimSegmentAlpha( end, start );
					start.xyz = mix( end.xyz, start.xyz, alpha );

					#ifdef USE_DASH

						lineDistanceStart = mix( lineDistanceEnd, lineDistanceStart, alpha );

					#endif

				}

			}

			#ifdef USE_DASH

				vLineDistance = ( position.y < 0.5 ) ? lineDistanceStart : lineDistanceEnd;
				vUv = uv;

			#endif

			// clip space
			vec4 clipStart = projectionMatrix * start;
			vec4 clipEnd = projectionMatrix * end;

			// ndc space
			vec3 ndcStart = clipStart.xyz / clipStart.w;
			vec3 ndcEnd = clipEnd.xyz / clipEnd.w;

			// direction
			vec2 dir = ndcEnd.xy - ndcStart.xy;

			// account for clip-space aspect ratio
			dir.x *= aspect;
			dir = normalize( dir );

			#ifdef WORLD_UNITS

				vec3 worldDir = normalize( end.xyz - start.xyz );
				vec3 tmpFwd = perspective ? normalize( mix( start.xyz, end.xyz, 0.5 ) ) : vec3( 0.0, 0.0, - 1.0 );
				vec3 worldUp = normalize( cross( worldDir, tmpFwd ) );
				vec3 worldFwd = cross( worldDir, worldUp );
				worldPos = position.y < 0.5 ? start: end;

				// height offset
				float hw = linewidth * 0.5;
				worldPos.xyz += position.x < 0.0 ? hw * worldUp : - hw * worldUp;

				// don't extend the line if we're rendering dashes because we
				// won't be rendering the endcaps
				#ifndef USE_DASH

					// cap extension
					worldPos.xyz += position.y < 0.5 ? - hw * worldDir : hw * worldDir;

					// add width to the box
					worldPos.xyz += worldFwd * hw;

					// endcaps
					if ( position.y > 1.0 || position.y < 0.0 ) {

						worldPos.xyz -= worldFwd * 2.0 * hw;

					}

				#endif

				// project the worldpos
				vec4 clip = projectionMatrix * worldPos;

				// shift the depth of the projected points so the line
				// segments overlap neatly
				vec3 clipPose = ( position.y < 0.5 ) ? ndcStart : ndcEnd;

				// only shift the depth of vertices in front of the camera (#35137)
				if ( clip.w > 0.0 ) clip.z = clipPose.z * clip.w;

			#else

				vec2 offset = vec2( dir.y, - dir.x );
				// undo aspect ratio adjustment
				dir.x /= aspect;
				offset.x /= aspect;

				// sign flip
				if ( position.x < 0.0 ) offset *= - 1.0;

				// endcaps
				if ( position.y < 0.0 ) {

					offset += - dir;

				} else if ( position.y > 1.0 ) {

					offset += dir;

				}

				// adjust for linewidth
				offset *= linewidth;

				// adjust for clip-space to screen-space conversion // maybe resolution should be based on viewport ...
				offset /= resolution.y;

				// select end
				vec4 clip = ( position.y < 0.5 ) ? clipStart : clipEnd;

				// back to clip space
				offset *= clip.w;

				clip.xy += offset;

			#endif

			gl_Position = clip;

			vec4 mvPosition = ( position.y < 0.5 ) ? start : end; // this is an approximation

			#include <logdepthbuf_vertex>
			#include <clipping_planes_vertex>
			#include <fog_vertex>

		}
		`,fragmentShader:`
		uniform vec3 diffuse;
		uniform float opacity;
		uniform float linewidth;

		#ifdef USE_DASH

			uniform float dashOffset;
			uniform float dashSize;
			uniform float gapSize;

		#endif

		varying float vLineDistance;

		#ifdef WORLD_UNITS

			varying vec4 worldPos;
			varying vec3 worldStart;
			varying vec3 worldEnd;

			#ifdef USE_DASH

				varying vec2 vUv;

			#endif

		#else

			varying vec2 vUv;

		#endif

		#include <common>
		#include <color_pars_fragment>
		#include <fog_pars_fragment>
		#include <logdepthbuf_pars_fragment>
		#include <clipping_planes_pars_fragment>

		vec2 closestLineToLine(vec3 p1, vec3 p2, vec3 p3, vec3 p4) {

			float mua;
			float mub;

			vec3 p13 = p1 - p3;
			vec3 p43 = p4 - p3;

			vec3 p21 = p2 - p1;

			float d1343 = dot( p13, p43 );
			float d4321 = dot( p43, p21 );
			float d1321 = dot( p13, p21 );
			float d4343 = dot( p43, p43 );
			float d2121 = dot( p21, p21 );

			float denom = d2121 * d4343 - d4321 * d4321;

			float numer = d1343 * d4321 - d1321 * d4343;

			mua = numer / denom;
			mua = clamp( mua, 0.0, 1.0 );
			mub = ( d1343 + d4321 * ( mua ) ) / d4343;
			mub = clamp( mub, 0.0, 1.0 );

			return vec2( mua, mub );

		}

		void main() {

			float alpha = opacity;
			vec4 diffuseColor = vec4( diffuse, alpha );

			#include <clipping_planes_fragment>

			#ifdef USE_DASH

				if ( vUv.y < - 1.0 || vUv.y > 1.0 ) discard; // discard endcaps

				if ( mod( vLineDistance + dashOffset, dashSize + gapSize ) > dashSize ) discard; // todo - FIX

			#endif

			#ifdef WORLD_UNITS

				float len;

				if ( isOrthographic ) {

					// View rays are parallel to the z axis so the distance reduces to camera-space XY
					vec2 lineDir = worldEnd.xy - worldStart.xy;
					float t = clamp( dot( worldPos.xy - worldStart.xy, lineDir ) / dot( lineDir, lineDir ), 0.0, 1.0 );
					len = length( worldStart.xy + lineDir * t - worldPos.xy );

				} else {

					// Find the closest points on the view ray and the line segment
					vec3 rayEnd = normalize( worldPos.xyz ) * 1e5;
					vec3 lineDir = worldEnd - worldStart;
					vec2 params = closestLineToLine( worldStart, worldEnd, vec3( 0.0, 0.0, 0.0 ), rayEnd );

					vec3 p1 = worldStart + lineDir * params.x;
					vec3 p2 = rayEnd * params.y;
					vec3 delta = p1 - p2;
					len = length( delta );

				}

				float norm = len / linewidth;

				#ifndef USE_DASH

					#ifdef USE_ALPHA_TO_COVERAGE

						float dnorm = fwidth( norm );
						alpha = 1.0 - smoothstep( 0.5 - dnorm, 0.5 + dnorm, norm );

					#else

						if ( norm > 0.5 ) {

							discard;

						}

					#endif

				#endif

			#else

				#ifdef USE_ALPHA_TO_COVERAGE

					// artifacts appear on some hardware if a derivative is taken within a conditional
					float a = vUv.x;
					float b = ( vUv.y > 0.0 ) ? vUv.y - 1.0 : vUv.y + 1.0;
					float len2 = a * a + b * b;
					float dlen = fwidth( len2 );

					if ( abs( vUv.y ) > 1.0 ) {

						alpha = 1.0 - smoothstep( 1.0 - dlen, 1.0 + dlen, len2 );

					}

				#else

					if ( abs( vUv.y ) > 1.0 ) {

						float a = vUv.x;
						float b = ( vUv.y > 0.0 ) ? vUv.y - 1.0 : vUv.y + 1.0;
						float len2 = a * a + b * b;

						if ( len2 > 1.0 ) discard;

					}

				#endif

			#endif

			#include <logdepthbuf_fragment>
			#include <color_fragment>

			gl_FragColor = vec4( diffuseColor.rgb, alpha );

			#include <tonemapping_fragment>
			#include <colorspace_fragment>
			#include <fog_fragment>
			#include <premultiplied_alpha_fragment>

		}
		`};var zn=class extends Tn{constructor(t){super({type:"LineMaterial",uniforms:Dr.clone(un.line.uniforms),vertexShader:un.line.vertexShader,fragmentShader:un.line.fragmentShader,clipping:!0}),this.isLineMaterial=!0,this.setValues(t)}get color(){return this.uniforms.diffuse.value}set color(t){this.uniforms.diffuse.value=t}get worldUnits(){return"WORLD_UNITS"in this.defines}set worldUnits(t){t===!0!==this.worldUnits&&(this.needsUpdate=!0),t===!0?this.defines.WORLD_UNITS="":delete this.defines.WORLD_UNITS}get linewidth(){return this.uniforms.linewidth.value}set linewidth(t){this.uniforms.linewidth&&(this.uniforms.linewidth.value=t)}get dashed(){return"USE_DASH"in this.defines}set dashed(t){t===!0!==this.dashed&&(this.needsUpdate=!0),t===!0?this.defines.USE_DASH="":delete this.defines.USE_DASH}get dashScale(){return this.uniforms.dashScale.value}set dashScale(t){this.uniforms.dashScale.value=t}get dashSize(){return this.uniforms.dashSize.value}set dashSize(t){this.uniforms.dashSize.value=t}get dashOffset(){return this.uniforms.dashOffset.value}set dashOffset(t){this.uniforms.dashOffset.value=t}get gapSize(){return this.uniforms.gapSize.value}set gapSize(t){this.uniforms.gapSize.value=t}get opacity(){return this.uniforms.opacity.value}set opacity(t){this.uniforms&&(this.uniforms.opacity.value=t)}get resolution(){return this.uniforms.resolution.value}set resolution(t){this.uniforms.resolution.value.copy(t)}get alphaToCoverage(){return"USE_ALPHA_TO_COVERAGE"in this.defines}set alphaToCoverage(t){this.defines&&(t===!0!==this.alphaToCoverage&&(this.needsUpdate=!0),t===!0?this.defines.USE_ALPHA_TO_COVERAGE="":delete this.defines.USE_ALPHA_TO_COVERAGE)}};var Xl=new re,Id=new U,Nd=new U,Ze=new re,Je=new re,qn=new re,Yl=new U,ql=new ce,Ke=new yr,Ld=new U,Jo=new Ue,Ko=new _n,Zn=new re,Jn,ts;function Dd(i,t,e){return Zn.set(0,0,-t,1).applyMatrix4(i.projectionMatrix),Zn.multiplyScalar(1/Zn.w),Zn.x=ts/e.width,Zn.y=ts/e.height,Zn.applyMatrix4(i.projectionMatrixInverse),Zn.multiplyScalar(1/Zn.w),Math.abs(Math.max(Zn.x,Zn.y))}function yv(i,t){let e=i.matrixWorld,n=i.geometry,s=n.attributes.instanceStart,r=n.attributes.instanceEnd,a=Math.min(n.instanceCount,s.count);for(let o=0,c=a;o<c;o++){Ke.start.fromBufferAttribute(s,o),Ke.end.fromBufferAttribute(r,o),Ke.applyMatrix4(e);let l=new U,h=new U;Jn.distanceSqToSegment(Ke.start,Ke.end,h,l),h.distanceTo(l)<ts*.5&&t.push({point:h,pointOnLine:l,distance:Jn.origin.distanceTo(h),object:i,face:null,faceIndex:o,uv:null,uv1:null})}}function bv(i,t,e){let n=t.projectionMatrix,r=i.material.resolution,a=i.matrixWorld,o=i.geometry,c=o.attributes.instanceStart,l=o.attributes.instanceEnd,h=Math.min(o.instanceCount,c.count),u=-t.near;Jn.at(1,qn),qn.w=1,qn.applyMatrix4(t.matrixWorldInverse),qn.applyMatrix4(n),qn.multiplyScalar(1/qn.w),qn.x*=r.x/2,qn.y*=r.y/2,qn.z=0,Yl.copy(qn),ql.multiplyMatrices(t.matrixWorldInverse,a);for(let f=0,d=h;f<d;f++){if(Ze.fromBufferAttribute(c,f),Je.fromBufferAttribute(l,f),Ze.w=1,Je.w=1,Ze.applyMatrix4(ql),Je.applyMatrix4(ql),Ze.z>u&&Je.z>u)continue;if(Ze.z>u){let A=Ze.z-Je.z,w=(Ze.z-u)/A;Ze.lerp(Je,w)}else if(Je.z>u){let A=Je.z-Ze.z,w=(Je.z-u)/A;Je.lerp(Ze,w)}Ze.applyMatrix4(n),Je.applyMatrix4(n),Ze.multiplyScalar(1/Ze.w),Je.multiplyScalar(1/Je.w),Ze.x*=r.x/2,Ze.y*=r.y/2,Je.x*=r.x/2,Je.y*=r.y/2,Ke.start.copy(Ze),Ke.start.z=0,Ke.end.copy(Je),Ke.end.z=0;let _=Ke.closestPointToPointParameter(Yl,!0);Ke.at(_,Ld);let g=ji.lerp(Ze.z,Je.z,_),p=g>=-1&&g<=1,y=Yl.distanceTo(Ld)<ts*.5;if(p&&y){Ke.start.fromBufferAttribute(c,f),Ke.end.fromBufferAttribute(l,f),Ke.start.applyMatrix4(a),Ke.end.applyMatrix4(a);let A=new U,w=new U;Jn.distanceSqToSegment(Ke.start,Ke.end,w,A),e.push({point:w,pointOnLine:A,distance:Jn.origin.distanceTo(w),object:i,face:null,faceIndex:f,uv:null,uv1:null})}}}var fi=class extends wt{constructor(t=new kn,e=new zn({color:Math.random()*16777215})){super(t,e),this.isLineSegments2=!0,this.type="LineSegments2"}computeLineDistances(){let t=this.geometry,e=t.attributes.instanceStart,n=t.attributes.instanceEnd,s=new Float32Array(2*e.count);for(let a=0,o=0,c=e.count;a<c;a++,o+=2)Id.fromBufferAttribute(e,a),Nd.fromBufferAttribute(n,a),s[o]=o===0?0:s[o-1],s[o+1]=s[o]+Id.distanceTo(Nd);let r=new Ri(s,2,1);return t.setAttribute("instanceDistanceStart",new Ln(r,1,0)),t.setAttribute("instanceDistanceEnd",new Ln(r,1,1)),this}raycast(t,e){let n=this.material.worldUnits,s=t.camera;if(s===null&&!n&&console.error('LineSegments2: "Raycaster.camera" needs to be set in order to raycast against LineSegments2 while worldUnits is set to false.'),n===!1&&(this.material.resolution.x===0||this.material.resolution.y===0))return;let r=t.params.Line2!==void 0&&t.params.Line2.threshold||0;Jn=t.ray;let a=this.matrixWorld,o=this.geometry,c=this.material;ts=c.linewidth+r,o.boundingSphere===null&&o.computeBoundingSphere(),Ko.copy(o.boundingSphere).applyMatrix4(a);let l;if(n)l=ts*.5;else{let u=Math.max(s.near,Ko.distanceToPoint(Jn.origin));l=Dd(s,u,c.resolution)}if(Ko.radius+=l,Jn.intersectsSphere(Ko)===!1)return;o.boundingBox===null&&o.computeBoundingBox(),Jo.copy(o.boundingBox).applyMatrix4(a);let h;if(n)h=ts*.5;else{let u=Math.max(s.near,Jo.distanceToPoint(Jn.origin));h=Dd(s,u,c.resolution)}Jo.expandByScalar(h),Jn.intersectsBox(Jo)!==!1&&(n?yv(this,e):bv(this,s,e))}onBeforeRender(t){let e=this.material.uniforms;e&&e.resolution&&(t.getViewport(Xl),this.material.uniforms.resolution.value.set(Xl.z,Xl.w))}};var Mv={top:0,floor:1,wall:2,bottom:3,residual:4};function Ud(i,t,e){let n=!1,s=Math.floor(e.length/2);for(let r=0,a=s-1;r<s;a=r++){let o=e[r*2],c=e[r*2+1],l=e[a*2],h=e[a*2+1];c>t!=h>t&&i<(l-o)*(t-c)/(h-c)+o&&(n=!n)}return n}function Sv(i,t,e){if(!e||e.kind!=="2d")return!1;for(let n of e.innerLoops||[])if(n&&n.length>=6&&Ud(i,t,n))return!0;for(let n of e.holes||[])if(Number.isFinite(n.x)&&Number.isFinite(n.y)&&Number.isFinite(n.r)&&Math.hypot(i-n.x,t-n.y)<=n.r)return!0;for(let n of e.pockets||[]){let s=n.loop||n.ring||n.outer||n.contour;if(s&&s.length>=6&&Ud(i,t,s)||Number.isFinite(n.x)&&Number.isFinite(n.y)&&Number.isFinite(n.r)&&Math.hypot(i-n.x,t-n.y)<=n.r)return!0}return!1}var $o=4;function wv(i){if(!i)return null;let t=i.cols*i.rows,e=new Uint8Array(t);for(let s=0;s<t;s+=1){let r=i.diff[s],o=!(i.boundary&&i.boundary[s])&&Number.isFinite(r)?(Math.max(-$o,Math.min($o,r))/$o+1)/2:.5;e[s]=Math.max(0,Math.min(255,Math.round(o*255)))}let n=new Vi(e,i.cols,i.rows,Ds,sn);return n.minFilter=We,n.magFilter=We,n.wrapS=gn,n.wrapT=gn,n.needsUpdate=!0,n}function Fd(i,t,e,n,s={}){let r=new Xi({color:n.clone?n.clone():n,side:s.side||bn});if(r.envMapIntensity=0,r.clipShadows=!0,!t)return r;let a=wv(t),o={uDeviation:{value:a},uRect:{value:new re(t.x0,t.y0,t.x1-t.x0,t.y1-t.y0)},uCompare:{value:0},uRange:{value:$o},uTolerance:{value:Math.max(.02,e||.3)},uResidual:{value:i.residual.clone()},uOvercut:{value:i.overcut.clone()}};return r.userData.uniforms=o,r.userData.deviationTexture=a,r.onBeforeCompile=c=>{c.uniforms.uDeviation=o.uDeviation,c.uniforms.uRect=o.uRect,c.uniforms.uCompare=o.uCompare,c.uniforms.uRange=o.uRange,c.uniforms.uTolerance=o.uTolerance,c.uniforms.uResidual=o.uResidual,c.uniforms.uOvercut=o.uOvercut,c.vertexShader=c.vertexShader.replace("#include <common>",`#include <common>
varying vec3 vCncWorld;`).replace("#include <begin_vertex>",`#include <begin_vertex>
vCncWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;`),c.fragmentShader=c.fragmentShader.replace("#include <common>",`#include <common>
varying vec3 vCncWorld;
uniform sampler2D uDeviation;
uniform vec4 uRect;
uniform float uCompare;
uniform float uRange;
uniform float uTolerance;
uniform vec3 uResidual;
uniform vec3 uOvercut;`).replace("#include <color_fragment>",`#include <color_fragment>
if (uCompare > 0.5) {
  vec2 cncUv = (vCncWorld.xy - uRect.xy) / max(uRect.zw, vec2(1e-6));
  float encoded = texture2D(uDeviation, clamp(cncUv, 0.0, 1.0)).r;
  float deviation = (encoded * 2.0 - 1.0) * uRange;
  float weight = smoothstep(uTolerance, uTolerance * 2.5, abs(deviation));
  vec3 tint = deviation > 0.0 ? uResidual : uOvercut;
  diffuseColor.rgb = mix(diffuseColor.rgb, tint, weight * 0.92);
}`),r.userData.shader=c},r}var jo=class{constructor(t,e){this.job=t,this.theme=e,this.group=new ge,this.materials=[],this.compare=!1,this.clippingPlanes=[],this.build(t,e)}build(t,e){let n=t.mesh;if(!n||!n.positions||!n.indices)throw new Error("报告缺少实体网格，无法渲染 3D 成型。");let s=new xe;s.setAttribute("position",new pe(n.positions,3)),s.setIndex(new pe(n.indices,1));for(let m of n.groups){let _=Mv[m.name];_===void 0||!m.count||s.addGroup(m.start*3,m.count*3,_)}let r=s.getIndex().array,a=n.positions;for(let m of n.groups)if(!(m.name!=="top"&&m.name!=="floor"))for(let _=m.start*3;_+2<(m.start+m.count)*3;_+=3){let g=r[_],p=r[_+1],y=r[_+2],A=a[p*3]-a[g*3],w=a[p*3+1]-a[g*3+1],E=a[y*3]-a[g*3],T=a[y*3+1]-a[g*3+1];A*T-w*E<0&&(r[_+1]=y,r[_+2]=p)}s.getIndex().needsUpdate=!0,s.computeVertexNormals(),this.geometry=s;let o=new Set(["top","floor","wall","bottom"]);if(n.groups.some(m=>m.name==="residual")){let m=[];for(let _ of n.groups)if(o.has(_.name))for(let g=_.start*3;g<(_.start+_.count)*3;g+=1)m.push(n.indices[g]);this.stencilGeometry=new xe,this.stencilGeometry.setAttribute("position",s.getAttribute("position")),this.stencilGeometry.setIndex(new pe(new Uint32Array(m),1))}else this.stencilGeometry=null;let c=t.compare&&Number.isFinite(t.compare.tolerance)?t.compare.tolerance:.3,l=Fd(e,t.field,c,e.top),h=Fd(e,t.field,c,e.floor),u=new le({color:e.wall,metalness:.32,roughness:.46,flatShading:!0,envMapIntensity:.9}),f=new le({color:e.bottom,metalness:.2,roughness:.62,flatShading:!0,side:bn}),d=new le({color:e.residual,metalness:.18,roughness:.52,flatShading:!0,side:nn});this.materials=[l,h,u,f,d],this.topMaterial=l,this.floorMaterial=h,this.wallMaterial=u,this.bottomMaterial=f,this.residualMaterial=d;for(let m of this.materials)m.clipShadows=!0;if(this.mesh=new wt(s,this.materials),this.mesh.castShadow=!0,this.mesh.receiveShadow=!1,this.mesh.renderOrder=1,this.group.add(this.mesh),n.edges&&n.edges.length>=6){let m=new kn;m.setPositions(Array.from(n.edges)),this.edgeMaterial=new zn({color:e.edge.clone(),linewidth:1.45,transparent:!0,opacity:.72,depthTest:!0,depthWrite:!1,toneMapped:!1}),this.edges=new fi(m,this.edgeMaterial),this.edges.renderOrder=5,this.group.add(this.edges)}}setResolution(t,e){this.edgeMaterial&&this.edgeMaterial.resolution.set(t,e)}buildMachined(){if(this.machinedBuilt)return;this.machinedBuilt=!0;let t=this.job,e=t.mesh,n=t.field,s=e.groups.find(E=>E.name==="top");if(!s||!s.count)return;let r=-t.stock.z,a=(E,T,v)=>{if(!n)return v;let M=Math.max(0,Math.min(n.cols-1,Math.round((E-n.x0)/Math.max(1e-9,n.x1-n.x0)*(n.cols-1)))),D=Math.max(0,Math.min(n.rows-1,Math.round((T-n.y0)/Math.max(1e-9,n.y1-n.y0)*(n.rows-1))));if(n.boundary&&n.boundary[M+D*n.cols])return v;let C=(E-n.x0)/Math.max(1e-9,n.x1-n.x0)*(n.cols-1),I=(T-n.y0)/Math.max(1e-9,n.y1-n.y0)*(n.rows-1),L=Math.max(0,Math.min(n.cols-1,Math.floor(C))),H=Math.max(0,Math.min(n.rows-1,Math.floor(I))),P=Math.min(n.cols-1,L+1),V=Math.min(n.rows-1,H+1),G=C-L,F=I-H,Y=n.height,z=Y[L+H*n.cols],Z=Y[P+H*n.cols],j=Y[L+V*n.cols],ut=Y[P+V*n.cols];if(![z,Z,j,ut].every(Number.isFinite))return v;let Et=(z*(1-G)+Z*G)*(1-F)+(j*(1-G)+ut*G)*F;return t.target&&t.target.kind==="2d"&&Et<-Math.max(0,Number(t.target.faceDepth)||0)-1.5?v:Math.max(r,Math.min(0,Et))},o=Math.max(1,Math.min(7,Math.floor(Math.log(42e3/Math.max(1,s.count))/Math.log(4)))),c=e.indices,l=e.positions,h=s.count,u=[];for(let E=0;E<h;E+=1){let T=(s.start+E)*3,v=c[T],M=c[T+1],D=c[T+2],C=l[M*3]-l[v*3],I=l[M*3+1]-l[v*3+1],L=l[D*3]-l[v*3],H=l[D*3+1]-l[v*3+1];u.push(C*H-I*L<0?[v,D,M]:[v,M,D])}let f=[],d=new Map,m=E=>{let T=d.get(E);if(T!==void 0)return T;let v=l[E*3],M=l[E*3+1],D=l[E*3+2],C=f.length/3;return f.push(v,M,a(v,M,D)),d.set(E,C),C},_=u.map(([E,T,v])=>[m(E),m(T),m(v)]);for(let E=0;E<o;E+=1){let T=new Map,v=(D,C)=>{let I=D<C?D+":"+C:C+":"+D,L=T.get(I);if(L!==void 0)return L;let H=f[D*3],P=f[D*3+1],V=f[D*3+2],G=f[C*3],F=f[C*3+1],Y=f[C*3+2],z=(H+G)/2,Z=(P+F)/2,j=f.length/3;return f.push(z,Z,a(z,Z,(V+Y)/2)),T.set(I,j),j},M=[];for(let[D,C,I]of _){let L=v(D,C),H=v(C,I),P=v(I,D);M.push([D,L,P],[L,C,H],[P,H,I],[L,H,P])}_=M}let g=[];for(let[E,T,v]of _)g.push(E,T,v);let p=new xe;p.setAttribute("position",new pe(new Float32Array(f),3)),p.setIndex(new pe(new Uint32Array(g),1)),p.computeVertexNormals(),this.machinedGeometry=p,this.machinedMesh=new wt(p,this.topMaterial),this.machinedMesh.castShadow=!1,this.machinedMesh.receiveShadow=!1,this.machinedMesh.renderOrder=1,this.machinedMesh.visible=!1,this.group.add(this.machinedMesh);let y=new xe;y.setAttribute("position",this.geometry.getAttribute("position")),y.setAttribute("normal",this.geometry.getAttribute("normal")),y.setIndex(this.geometry.getIndex());let A={floor:0,wall:1,bottom:2};for(let E of e.groups){let T=A[E.name];T===void 0||!E.count||y.addGroup(E.start*3,E.count*3,T)}this.bodyGeometry=y,this.bodyMesh=new wt(y,[this.floorMaterial,this.wallMaterial,this.bottomMaterial]),this.bodyMesh.castShadow=!0,this.bodyMesh.receiveShadow=!0,this.bodyMesh.renderOrder=1,this.bodyMesh.visible=!1,this.group.add(this.bodyMesh);let w=e.groups.find(E=>E.name==="residual");if(w&&w.count&&t.target&&t.target.kind==="2d"){let E=e.positions,T=e.indices,v=[],M=[],D=new Map,C=I=>{let L=D.get(I);if(L!==void 0)return L;let H=v.length/3;return v.push(E[I*3],E[I*3+1],E[I*3+2]),D.set(I,H),H};for(let I=w.start;I<w.start+w.count;I+=1){let L=I*3,H=T[L],P=T[L+1],V=T[L+2],G=(E[H*3]+E[P*3]+E[V*3])/3,F=(E[H*3+1]+E[P*3+1]+E[V*3+1])/3;Sv(G,F,t.target)&&M.push(C(H),C(P),C(V))}if(M.length){let I=new xe;I.setAttribute("position",new ne(v,3)),I.setIndex(new pe(new Uint32Array(M),1)),I.computeVertexNormals(),this.voidResidualGeometry=I,this.voidResidualMesh=new wt(I,this.residualMaterial),this.voidResidualMesh.castShadow=!1,this.voidResidualMesh.receiveShadow=!0,this.voidResidualMesh.renderOrder=1,this.voidResidualMesh.visible=!1,this.group.add(this.voidResidualMesh)}}}setMachinedSurface(t){this.machined=!!t,this.machined&&this.buildMachined();let e=this.machined&&this.machinedMesh&&this.bodyMesh;this.mesh&&(this.mesh.visible=!e),this.machinedMesh&&(this.machinedMesh.visible=!!e),this.bodyMesh&&(this.bodyMesh.visible=!!e),this.voidResidualMesh&&(this.voidResidualMesh.visible=!!e)}get pickables(){if(this.machined&&this.machinedMesh&&this.bodyMesh){let t=[this.machinedMesh,this.bodyMesh];return this.voidResidualMesh&&t.push(this.voidResidualMesh),t}return[this.mesh]}setCompare(t){this.compare=!!t;for(let e of this.materials){let n=e.userData&&e.userData.uniforms;n&&(n.uCompare.value=this.compare?1:0)}}setTheme(t){this.theme=t,this.materials[0].color.copy(t.top),this.materials[1].color.copy(t.floor),this.materials[2].color.copy(t.wall),this.materials[3].color.copy(t.bottom),this.materials[4].color.copy(t.residual);for(let e of this.materials){let n=e.userData&&e.userData.uniforms;n&&(n.uResidual.value.copy(t.residual),n.uOvercut.value.copy(t.overcut))}this.edgeMaterial&&this.edgeMaterial.color.copy(t.edge)}setClipping(t){this.clippingPlanes=t||[];for(let e of this.materials)e.clippingPlanes=this.clippingPlanes,e.clipShadows=!0,e.needsUpdate=!0;this.edgeMaterial&&(this.edgeMaterial.clippingPlanes=this.clippingPlanes,this.edgeMaterial.needsUpdate=!0)}get pickable(){return this.mesh}dispose(){this.stencilGeometry&&this.stencilGeometry.dispose(),this.machinedGeometry&&this.machinedGeometry.dispose(),this.bodyGeometry&&this.bodyGeometry.dispose(),this.voidResidualGeometry&&this.voidResidualGeometry.dispose(),this.geometry&&this.geometry.dispose(),this.edges&&(this.edges.geometry.dispose(),this.edgeMaterial.dispose());for(let t of this.materials)t.userData&&t.userData.deviationTexture&&t.userData.deviationTexture.dispose(),t.dispose()}};function Ev(i,t){let{cols:e,rows:n,x0:s,x1:r,y0:a,y1:o,mask:c,height:l,time:h}=i,u=(r-s)/Math.max(1,e-1),f=(o-a)/Math.max(1,n-1),d=(F,Y)=>F<0||Y<0||F+1>=e||Y+1>=n?!1:Number.isFinite(l[F+Y*e])&&Number.isFinite(l[F+1+Y*e])&&Number.isFinite(l[F+1+(Y+1)*e])&&Number.isFinite(l[F+(Y+1)*e]),m=[];for(let F=0;F+1<n;F+=1)for(let Y=0;Y+1<e;Y+=1)d(Y,F)&&m.push({ix:Y,iy:F});if(!m.length)return null;let _=new Map,g=[],p=[],y=[],A=[];function w(F,Y){let z=F+":"+Y,Z=_.get(z);if(Z!==void 0)return Z;let j=g.length/3;g.push(s+F*u,a+Y*f,0);let ut=l[F+Y*e];return p.push(Number.isFinite(ut)?ut:0),y.push(Math.max(0,Math.min(1,h[F+Y*e]||0))),_.set(z,j),j}for(let F of m){let{ix:Y,iy:z}=F,Z=w(Y,z),j=w(Y+1,z),ut=w(Y+1,z+1),Et=w(Y,z+1);A.push(Z,j,ut,Z,ut,Et)}let E=[],T=[],v=[],M=[];function D(F,Y,z,Z,j){let ut=E.length/3;return E.push(F,Y,z),T.push(Z),v.push(j),ut}let C=(F,Y)=>F>=0&&Y>=0&&F+1<e&&Y+1<n&&d(F,Y);for(let F of m){let{ix:Y,iy:z}=F,Z=[];C(Y-1,z)||Z.push([[Y,z],[Y,z+1]]),C(Y+1,z)||Z.push([[Y+1,z],[Y+1,z+1]]),C(Y,z-1)||Z.push([[Y,z],[Y+1,z]]),C(Y,z+1)||Z.push([[Y,z+1],[Y+1,z+1]]);for(let[[j,ut],[Et,K]]of Z){let ot=l[j+ut*e],_t=l[Et+K*e],Ct=h[j+ut*e],dt=h[Et+K*e],Mt=s+j*u,kt=a+ut*f,St=s+Et*u,Bt=a+K*f,ee=D(Mt,kt,0,Number.isFinite(ot)?ot:0,Math.max(0,Math.min(1,Ct||0))),qt=D(St,Bt,0,Number.isFinite(_t)?_t:0,Math.max(0,Math.min(1,dt||0))),Ee=D(Mt,kt,t,t,0),ve=D(St,Bt,t,t,0);M.push(ee,Ee,ve,ee,ve,qt)}}let I=new Float32Array(g.length+E.length);I.set(g,0),I.set(E,g.length);let L=new Float32Array(p.length+T.length);L.set(p,0),L.set(T,p.length);let H=new Float32Array(y.length+v.length);H.set(y,0),H.set(v,y.length);let P=new Uint32Array(A.length+M.length);P.set(A,0);let V=g.length/3;for(let F=0;F<M.length;F+=1)P[A.length+F]=M[F]+V;let G=new xe;return G.setAttribute("position",new pe(I,3)),G.setAttribute("aFinalZ",new pe(L,1)),G.setAttribute("aTime",new pe(H,1)),G.setIndex(new pe(P,1)),G.computeVertexNormals(),G}var Qo=class{constructor(t,e){this.job=t,this.theme=e,this.group=new ge,this.progress=1,this.finalView=!0,this.clippingPlanes=[],this.buildBox(t,e),this.buildProgress(t,e),this.applyVisibility()}buildBox(t,e){let n=t.stock;this.boxGroup=new ge;let s=new Re(n.x,n.y,n.z);this.boxMaterial=new le({color:e.stock.clone(),transparent:!0,opacity:.05,depthWrite:!1,metalness:.15,roughness:.85,side:Ce}),this.box=new wt(s,this.boxMaterial),this.box.position.set(0,0,-n.z/2),this.box.renderOrder=0,this.boxGroup.add(this.box);let r=new oi(new Gi(s),new Wn({color:e.stock.clone(),transparent:!0,opacity:.32,depthWrite:!1}));r.position.copy(this.box.position),this.boxGroup.add(r),this.boxEdges=r,this.group.add(this.boxGroup)}buildProgress(t,e){this.progressGroup=new ge;let n=t.field;if(!n)return;let s=-t.stock.z,r=Ev(n,s);r&&(this.progressMaterial=new le({color:e.top.clone(),metalness:.28,roughness:.48,flatShading:!0,envMapIntensity:.8,side:nn}),this.progressGeometry=r,this.progressMaterial.onBeforeCompile=a=>{a.uniforms.uCutTime={value:this.progress},a.vertexShader=a.vertexShader.replace("#include <common>",`#include <common>
attribute float aFinalZ;
attribute float aTime;
uniform float uCutTime;`).replace("#include <begin_vertex>",`#include <begin_vertex>
float cncCut = step(aTime, uCutTime);
transformed.z = mix(0.0, aFinalZ, cncCut);`),this.progressMaterial.userData.shader=a},this.progressMesh=new wt(r,this.progressMaterial),this.progressMesh.receiveShadow=!0,this.progressMesh.renderOrder=2,this.progressGroup.add(this.progressMesh),this.group.add(this.progressGroup))}setProgress(t){this.progress=Math.max(0,Math.min(1,t));let e=this.progressMaterial&&this.progressMaterial.userData.shader;e&&(e.uniforms.uCutTime.value=this.progress),this.applyVisibility()}setFinalView(t){this.finalView=!!t,this.applyVisibility()}applyVisibility(){let t=this.progress<.999;this.progressGroup&&(this.progressGroup.visible=!!this.progressMaterial&&t),this.boxGroup&&(this.boxGroup.visible=t||!this.finalView)}setTheme(t){this.theme=t,this.boxMaterial&&this.boxMaterial.color.copy(t.stock),this.boxEdges&&this.boxEdges.material.color.copy(t.stock),this.progressMaterial&&this.progressMaterial.color.copy(t.top)}setClipping(t){this.clippingPlanes=t||[],this.boxMaterial&&(this.boxMaterial.clippingPlanes=this.clippingPlanes),this.progressMaterial&&(this.progressMaterial.clippingPlanes=this.clippingPlanes)}dispose(){this.progressGeometry&&this.progressGeometry.dispose(),this.progressMaterial&&this.progressMaterial.dispose(),this.box&&(this.box.geometry.dispose(),this.boxMaterial.dispose()),this.boxEdges&&(this.boxEdges.geometry.dispose(),this.boxEdges.material.dispose())}};function Tv(i,t,e,n,s=56){let r=[];for(let a=0;a<=s;a+=1){let o=a/s*Math.PI*2;r.push({x:i+Math.cos(o)*e,y:t+Math.sin(o)*e,z:n})}return r}var tc=class{constructor(t,e){this.job=t,this.theme=e,this.group=new ge,this.group.visible=!1,this.build()}build(){let t=this.job.target;if(!t||t.kind!=="2d")return;let e=-(Number(t.faceDepth)||1)+.05,n=[],s=o=>{let c=Math.floor(o.length/2);for(let l=0;l<c;l+=1){let h=(l+1)%c;n.push(o[l*2],o[l*2+1],e,o[h*2],o[h*2+1],e)}};for(let o of t.outerLoops)s(o);for(let o of t.innerLoops)s(o);for(let o of t.pockets)s(o.loop);for(let o of t.holes){let c=Tv(o.x,o.y,o.r,e);for(let l=0;l+1<c.length;l+=1){let h=c[l],u=c[l+1];n.push(h.x,h.y,h.z,u.x,u.y,u.z)}}if(!n.length)return;let r=Math.max(.35,Math.min(2.4,Math.max(this.job.stock.x,this.job.stock.y)/52));this.material=new zn({color:this.theme.target.clone(),linewidth:1.35,dashed:!0,dashSize:r,gapSize:r*.65,transparent:!0,opacity:.9,depthTest:!0,depthWrite:!1,toneMapped:!1});let a=new kn;a.setPositions(n),this.geometry=a,this.line=new fi(a,this.material),this.line.computeLineDistances(),this.line.renderOrder=6,this.group.add(this.line)}setVisible(t){this.group.visible=!!t}setResolution(t,e){this.material&&this.material.resolution.set(t,e)}setTheme(t){this.theme=t,this.material&&this.material.color.copy(t.target)}setClipping(t){this.material&&(this.material.clippingPlanes=t||[],this.material.needsUpdate=!0)}dispose(){this.geometry&&this.geometry.dispose(),this.material&&this.material.dispose()}};function Od(i,t=1){let e=String(i.type||"flat"),n=Math.max(.2,Number(i.diameter)||6),s=n/2,r=Math.max(8,Number(i.length)||40),a=Math.max(0,Number(i.cornerRadius)||0),o=Math.max(30,Math.min(170,Number(i.tipAngle)||118)),c=new ge,l=new le({color:15265526,metalness:.9,roughness:.22,envMapIntensity:1.1}),h=new le({color:11056322,metalness:.85,roughness:.3}),u=new le({color:6253692,metalness:.7,roughness:.42}),f=(y,A,w,E,T,v=24)=>{let M=new wt(new Fe(y,A,w,v),T);return M.rotation.x=Math.PI/2,M.position.z=E+w/2,M.castShadow=!1,c.add(M),M},d=(y,A,w,E=3,T=2.2)=>{let M=A/10;for(let D=0;D<E;D+=1){let C=D/E*Math.PI*2,I=T*Math.PI/10;for(let L=0;L<10;L+=1){let H=C+L*I,P=C+(L+1)*I,V=(H+P)/2,G=new Fe(y*1.006,y*1.006,M*1.02,5,1,!0,V-.16,.32),F=new wt(G,u);F.rotation.x=Math.PI/2,F.rotation.y=-I/2,F.position.z=w+L*M+M/2,c.add(F)}}},m=(y,A)=>{let w=new ge;w.position.z=y;let E=new ge,T=t>1e-6?1/t:1,v=Math.max(2.5,A*T);E.scale.setScalar(t),w.add(E);let M=new le({color:3819092,metalness:.82,roughness:.34}),D=new le({color:13161182,metalness:.88,roughness:.26}),C=new le({color:10134962,metalness:.8,roughness:.3}),I=new le({color:3160646,metalness:.8,roughness:.3}),L=(kt,St)=>(kt.rotation.x=Math.PI/2,kt.position.z=St,kt.castShadow=!1,E.add(kt),kt),H=v*1.06,P=Math.max(H*1.28,v+2.2),V=Math.max(6,v*2.2),G=P*1.16,F=Math.max(2.4,V*.4),Y=Math.max(5,V*.62),z=Math.max(4,v*1.6),Z=G*.98,j=Z*1.9,ut=Math.max(10,j*1.1),Et=j*1.18,K=Math.max(3,Et*.22),ot=Et*.99,_t=Math.max(3,Et*.26),Ct=j*.22,dt=Math.max(5,Ct*2.8),Mt=0;L(new wt(new Fe(P,H,V,26),D),Mt+V/2);for(let kt=0;kt<4;kt+=1){let St=kt/4*Math.PI*2+.4,Bt=new wt(new Re(Math.max(.4,H*.12),Math.max(.4,H*.12),V*.82),I);Bt.position.set(Math.cos(St)*H*.98,Math.sin(St)*H*.98,Mt+V/2),Bt.rotation.z=St+Math.PI/2,Bt.castShadow=!1,E.add(Bt)}L(new wt(new Fe(G,P*.86,F,26),M),Mt+F/2),Mt+=F,L(new wt(new Fe(G,G*.99,Y,26),M),Mt+Y/2);for(let kt=0;kt<6;kt+=1){let St=kt/6*Math.PI*2,Bt=new wt(new Re(G*.34,G*.2,Y*.42),I);Bt.position.set(Math.cos(St)*G*.99,Math.sin(St)*G*.99,Mt+Y/2),Bt.rotation.z=St,Bt.castShadow=!1,E.add(Bt)}Mt+=Y,L(new wt(new Fe(G*.96,G*.96,z,26),C),Mt+z/2),Mt+=z,L(new wt(new Fe(j,Z,ut,26),C),Mt+ut/2),Mt+=ut,L(new wt(new Fe(Et,Et*.97,K,30),C),Mt+K/2),L(new wt(new Fe(Et*1.001,Et*1.001,K*.3,30,1,!0),I),Mt+K*.36),Mt+=K,L(new wt(new Fe(ot,ot,_t,30),M),Mt+_t/2);for(let kt=0;kt<6;kt+=1){let St=kt/6*Math.PI*2+.26,Bt=new wt(new Fe(ot*.08,ot*.08,_t*.5,8),I);Bt.rotation.x=Math.PI/2,Bt.position.set(Math.cos(St)*ot*.8,Math.sin(St)*ot*.8,Mt+_t*.8),Bt.castShadow=!1,E.add(Bt)}return Mt+=_t,L(new wt(new Fe(Ct,Ct*.8,dt,14),I),Mt+dt/2),w},_=(y,A)=>m(y,A);if(e==="drill"){let y=Math.max(.3,s/Math.tan(o*Math.PI/360)),A=new wt(new cr(s,y,24),l);A.rotation.x=Math.PI,A.position.z=y/2,A.castShadow=!1,c.add(A);let w=Math.max(4,Math.min(r*.55,42));f(s,s,w,y,h,20),d(s,w,y,2,3.4);let E=Math.max(.5,r-y-w);return f(s*.72,s*.72,E,y+w,h,16),_(y+w+E,s*.72),c}if(e==="ball"){let y=new wt(new Wi(s,24,16),l);y.position.z=s,y.castShadow=!1,c.add(y);let A=Math.max(.5,r-s*.7);return f(s*.78,s*.78,A,s*.7,h,20),d(s*.78,Math.min(A,r*.4),s*.7,2,2),_(s*.7+A,s*.78),c}if(e==="wire")return f(.2,.2,Math.max(10,r),0,l,8),c;if(e==="face"){let y=Math.max(2,Math.min(10,n*.16));f(s,s,y,0,l,28),f(s*.99,s*.99,.8,0,u,28);let A=6,w=new le({color:15909198,metalness:.55,roughness:.5});for(let T=0;T<A;T+=1){let v=T/A*Math.PI*2,M=new wt(new Re(s*.22,s*.16,y*.5),w);M.position.set(Math.cos(v)*s*.8,Math.sin(v)*s*.8,y*.72),M.rotation.z=v,c.add(M)}let E=Math.max(2,r-y);return f(s*.3,s*.3,E,y,h,18),_(y+E,s*.3),c}let g=Math.max(4,Math.min(r*.52,30));if(f(s,s,g,0,l,24),d(s,g,0,3,2.2),a>.01){let y=new wt(new lr(s-a,a,8,24),l);y.rotation.x=Math.PI/2,y.position.z=a,y.castShadow=!1,c.add(y)}let p=Math.max(.5,r-g);return f(s*.62,s*.62,p,g,h,18),_(g+p,s*.62),c}var ec=class{constructor(t,e){this.job=t,this.theme=e,this.group=new ge,this.lines=[],this.activeOp=null,this.pathLength=Math.max(1,t.pathLength||1),this.toolGroup=new ge,this.toolGroup.visible=!1,this.toolKey="";let n=t.stock||{},s=Math.max(Number(n.x)||40,Number(n.y)||40,Number(n.z)||10);this.toolAssemblyScale=ji.clamp(s/60,.28,1.15),this.buildLines(),this.group.add(this.toolGroup)}buildLines(){let t=new Map;for(let e of this.job.segments||[]){if(e.rapid&&e.z0>1.5&&e.z1>1.5)continue;let n=e.op+":"+(e.rapid?"r":"f");t.has(n)||t.set(n,[]),t.get(n).push(e)}for(let[e,n]of t){let[s,r]=e.split(":"),a=Number(s),o=this.job.ops.find(m=>m.order===a),c=r==="r",l=[],h=[];for(let m of n)l.push(m.x0,m.y0,m.z0,m.x1,m.y1,m.z1),h.push(m.start);let u=new kn;u.setPositions(l);let f=new zn({color:new Lt(c?this.theme.rapid:o?o.color:"#5b8def"),linewidth:c?.9:1.55,transparent:!0,opacity:c?.12:.86,depthTest:!0,depthWrite:!1,toneMapped:!1}),d=new fi(u,f);d.renderOrder=3,this.group.add(d),this.lines.push({line:d,geometry:u,material:f,starts:h,op:a,rapid:c,baseOpacity:f.opacity})}}setResolution(t,e){for(let n of this.lines)n.material.resolution.set(t,e)}setVisible(t){this.group.visible=!!t}setTheme(t){this.theme=t;for(let e of this.lines)if(e.rapid)e.material.color.copy(t.rapid);else{let n=this.job.ops.find(s=>s.order===e.op);e.material.color.set(n?n.color:"#5b8def")}}setActiveOp(t){this.activeOp=t==null?null:Number(t);for(let e of this.lines){let n=this.activeOp===null||e.op===this.activeOp;e.material.opacity=e.baseOpacity*(n?1:.24)}}_upperBound(t,e){let n=0,s=t.length;for(;n<s;){let r=n+s>>1;t[r]<=e?n=r+1:s=r}return n}setProgress(t){let e=Math.max(0,Math.min(1,t))*this.pathLength;for(let n of this.lines){let s=this._upperBound(n.starts,e);n.geometry.instanceCount=Math.max(0,s),n.line.visible=s>0}this.updateTool(t)}updateTool(t){let e=this.job.segments||[];if(!e.length)return;let n=Math.max(0,Math.min(1,t))*this.pathLength,s=e[e.length-1];for(let d of e)if(d.start<=n&&n<=d.end){s=d;break}let r=Math.max(1e-6,s.end-s.start),a=Math.max(0,Math.min(1,(n-s.start)/r)),o=s.x0+(s.x1-s.x0)*a,c=s.y0+(s.y1-s.y0)*a,l=s.z0+(s.z1-s.z0)*a,h=this.job.ops.find(d=>d.order===s.op),u=(this.job.tools||[]).find(d=>String(d.id)===String(s.tool||h&&h.tool))||{type:"flat",diameter:6,length:40};[u.type,u.diameter,u.length,u.cornerRadius,u.tipAngle].join("|")!==this.toolKey&&this.configureTool(u),this.toolGroup.position.set(o,c,l),this.toolGroup.visible=t<.999}configureTool(t){for(let e of[...this.toolGroup.children])this.toolGroup.remove(e),e.traverse(n=>{n.geometry&&n.geometry.dispose(),n.material&&n.material.dispose()});this.toolKey=[t.type,t.diameter,t.length,t.cornerRadius,t.tipAngle].join("|"),this.toolGroup.add(Od(t,this.toolAssemblyScale))}maxAssemblyTopZ(){let t=Math.max(Number(this.job.stock&&this.job.stock.z)||10,10),e=-1/0;for(let s of this.job.segments||[])s.z0>e&&(e=s.z0),s.z1>e&&(e=s.z1);Number.isFinite(e)||(e=t*.35);let n=0;for(let s of this.job.tools||[]){let r=Od(s,this.toolAssemblyScale);r.updateWorldMatrix(!0,!0);let a=new Ue().setFromObject(r);Number.isFinite(a.max.z)&&a.max.z>n&&(n=a.max.z),r.traverse(o=>{o.geometry&&o.geometry.dispose(),o.material&&o.material.dispose()})}return n>0||(n=t*.9),e+n}dispose(){for(let t of this.lines)t.geometry.dispose(),t.material.dispose();this.toolGroup.traverse(t=>{t.geometry&&t.geometry.dispose(),t.material&&t.material.dispose()})}};function Av(i){return i==="y"?new U(0,1,0):i==="z"?new U(0,0,1):new U(1,0,0)}var nc=class{constructor(t){this.scene=t.scene,this.part=t.part,this.stock=t.stock,this.target=t.target||null,this.theme=t.theme,this.bounds=t.bounds,this.renderer=t.renderer,this.enabled=!1,this.partVisible=!0,this.axis="x",this.position=.5,this.plane=new qe(new U(1,0,0),0),this.group=new ge,this.group.visible=!1,this.scene.add(this.group),this.build()}build(){let t=this.part&&this.part.stencilGeometry||this.part&&this.part.geometry;if(!t)return;let e={depthWrite:!1,depthTest:!0,colorWrite:!1,stencilWrite:!0,stencilFunc:Oo,clippingPlanes:[]};this.backMaterial=new ai({...e,side:Ce,stencilZPass:gl}),this.frontMaterial=new ai({...e,side:bn,stencilZPass:xl}),this.backMesh=new wt(t,this.backMaterial),this.frontMesh=new wt(t,this.frontMaterial),this.backMesh.renderOrder=10,this.frontMesh.renderOrder=10,this.group.add(this.backMesh,this.frontMesh);let n=Math.max(10,(this.bounds&&this.bounds.radius?this.bounds.radius:100)*4);this.capMaterial=new le({color:this.theme?this.theme.section.clone():new Lt("#9fb0c2"),metalness:.08,roughness:.72,side:nn,stencilWrite:!0,stencilFunc:vl,stencilFail:Lr,stencilZFail:Lr,stencilZPass:Lr,depthWrite:!1,clippingPlanes:[]}),this.cap=new wt(new Un(n,n),this.capMaterial),this.cap.renderOrder=11,this.group.add(this.cap)}setState(t={}){t.enabled!==void 0&&(this.enabled=!!t.enabled),t.axis&&(this.axis=t.axis),t.position!==void 0&&(this.position=Math.max(0,Math.min(1,Number(t.position)||0))),this.apply()}setPartVisible(t){this.partVisible=t!==!1,this.apply()}setBounds(t){if(this.bounds=t,this.cap){let e=Math.max(10,(t&&t.radius?t.radius:100)*4);this.cap.geometry.dispose(),this.cap.geometry=new Un(e,e)}this.apply()}apply(){if(!this.enabled||!this.bounds){this.group.visible=!1,this.part&&this.part.setClipping([]),this.stock&&this.stock.setClipping([]),this.target&&this.target.setClipping([]);return}let t=Av(this.axis),e=this.bounds.min,n=this.bounds.max,s=this.axis==="x"?e.x:this.axis==="y"?e.y:e.z,r=this.axis==="x"?n.x:this.axis==="y"?n.y:n.z,a=s+(r-s)*this.position;this.plane.set(t,-a),this.group.visible=this.partVisible,this.backMaterial.clippingPlanes=[this.plane],this.frontMaterial.clippingPlanes=[this.plane],this.part&&this.part.setClipping([this.plane]),this.stock&&this.stock.setClipping([this.plane]),this.target&&this.target.setClipping([this.plane]);let o=new U;this.axis==="x"?o.set(a,(e.y+n.y)/2,(e.z+n.z)/2):this.axis==="y"?o.set((e.x+n.x)/2,a,(e.z+n.z)/2):o.set((e.x+n.x)/2,(e.y+n.y)/2,a),this.cap.position.copy(o),this.cap.quaternion.setFromUnitVectors(new U(0,0,1),t)}setTheme(t){this.theme=t,this.capMaterial&&this.capMaterial.color.copy(t.section)}dispose(){this.cap&&(this.cap.geometry.dispose(),this.capMaterial.dispose()),this.backMaterial.dispose(),this.frontMaterial.dispose(),this.group.clear()}};function ic(i){return Number(i).toFixed(2)}var sc=class{constructor(t){this.container=t.container,this.camera=t.camera,this.part=t.part,this.radius=Number(t.radius)||50,this.getSection=t.getSection||(()=>null),this.onChange=t.onChange||(()=>{}),this.theme=t.theme,this.enabled=!1,this.points=[],this.group=new ge,this.group.visible=!1,t.scene.add(this.group),this.raycaster=new _r,this.markers=[],this.buildLabel()}buildLabel(){this.label=document.createElement("div"),this.label.className="fcnc-measure-label",this.label.style.display="none",this.container.appendChild(this.label)}setEnabled(t){this.enabled=!!t,this.enabled||this.clear(),this.container&&(this.container.style.cursor=this.enabled?"crosshair":"")}setTheme(t){this.theme=t,this.material&&this.material.color.copy(t.accent)}setResolution(t,e){this.material&&this.material.resolution.set(t,e)}_canvasRect(){let t=this.container&&this.container.querySelector("canvas");return t?t.getBoundingClientRect():null}_nearestVertex(t,e,n){let s=n||this.part.mesh,r=s&&s.geometry&&s.geometry.getAttribute("position");if(!r)return t;let a=this._canvasRect();if(!a)return t;let o=new U,c=null,l=9;for(let h=0;h<r.count;h+=1){o.fromBufferAttribute(r,h).applyMatrix4(s.matrixWorld).project(this.camera);let u=(o.x*.5+.5)*a.width,f=(-o.y*.5+.5)*a.height,d=Math.hypot(u-e.localX,f-e.localY);d<l&&(l=d,c=new U().fromBufferAttribute(r,h).applyMatrix4(s.matrixWorld))}return c||t}pick(t){if(!this.enabled||!this.part)return;let e=this._canvasRect();if(!e)return;let n=t.clientX-e.left,s=t.clientY-e.top,r=new Ut(n/e.width*2-1,-(s/e.height)*2+1);this.raycaster.setFromCamera(r,this.camera);let a=this.part.pickables||[this.part.pickable],o=this.raycaster.intersectObjects(a,!1);if(!o.length)return;let c=o[0],l=this.getSection();if(l&&l.enabled&&l.plane&&l.plane.distanceToPoint(c.point)<0)return;let h=this._nearestVertex(c.point.clone(),{localX:n,localY:s},c.object);this.addPoint(h)}addPoint(t){this.points.length>=2&&this.clear(!1),this.points.push(t.clone()),this.group.visible=!0;let e=new wt(new Wi(Math.max(.08,this.radius*.011),16,12),new ai({color:this.theme?this.theme.accent:new Lt("#2f6fed"),depthTest:!1}));e.renderOrder=30,e.position.copy(t),this.group.add(e),this.markers.push(e),this.points.length===2&&this.finish()}finish(){let[t,e]=this.points,n=t.distanceTo(e),s=[t.x,t.y,t.z,e.x,e.y,e.z],r=new kn;r.setPositions(s),this.material=new zn({color:this.theme?this.theme.accent.clone():new Lt("#2f6fed"),linewidth:1.6,transparent:!0,opacity:.95,depthTest:!1,toneMapped:!1}),this.line=new fi(r,this.material),this.line.renderOrder=31,this.group.add(this.line),this.label.textContent=ic(n)+` mm
ΔX `+ic(Math.abs(e.x-t.x))+" · ΔY "+ic(Math.abs(e.y-t.y))+" · ΔZ "+ic(Math.abs(e.z-t.z)),this.label.style.display="block",this.onChange({points:[{x:t.x,y:t.y,z:t.z},{x:e.x,y:e.y,z:e.z}],distance:n,dx:Math.abs(e.x-t.x),dy:Math.abs(e.y-t.y),dz:Math.abs(e.z-t.z)}),this.update()}update(){if(this.points.length<2||!this.label)return;let[t,e]=this.points,n=t.clone().add(e).multiplyScalar(.5).project(this.camera),s=this._canvasRect();if(!s)return;let r=(n.x*.5+.5)*s.width,a=(-n.y*.5+.5)*s.height;this.label.style.transform="translate(-50%, -140%) translate("+r.toFixed(1)+"px,"+a.toFixed(1)+"px)"}clear(t=!0){this.points=[];for(let e of this.markers)this.group.remove(e),e.geometry.dispose(),e.material.dispose();this.markers=[],this.line&&(this.group.remove(this.line),this.line.geometry.dispose(),this.material.dispose(),this.line=null,this.material=null),this.group.visible=!1,this.label&&(this.label.style.display="none"),t&&this.onChange(null)}dispose(){this.clear(!1),this.label&&this.label.parentNode&&this.label.parentNode.removeChild(this.label)}};var rc=class{constructor(t,e){this.job=t,this.theme=e,this.group=new ge,this.group.visible=!0,this.disposables=[],this.build(t,e)}build(t,e){let n=t.stock||{},s=Math.max(6,Number(n.x)||40),r=Math.max(6,Number(n.y)||40),a=Math.max(2,Number(n.z)||12),o=e.stock.clone().multiplyScalar(.55),c=e.stock.clone().multiplyScalar(.72),l=new Lt(e.dark?"#8a94a3":"#6f7a88"),h=new le({color:o,metalness:.5,roughness:.62}),u=new le({color:c,metalness:.72,roughness:.4}),f=new le({color:l,metalness:.82,roughness:.32});this.materials=[h,u,f];let d=F=>(this.group.add(F),this.disposables.push(F.geometry),F.castShadow=!0,F.receiveShadow=!0,F),m=Math.max(3,Math.min(14,r*.32)),_=s*2.1,g=r*2.4,p=m;d(new wt(new Re(_,g,p),h)).position.set(0,0,-a/2-p/2);let A=3,w=Math.max(.8,_*.012),E=new le({color:o.clone().multiplyScalar(.4),metalness:.4,roughness:.8});this.materials.push(E);for(let F=0;F<A;F+=1){let Y=(F-(A-1)/2)*(g*.26),z=d(new wt(new Re(_*.985,w,.6),E));z.position.set(0,Y,-a/2-.28),z.castShadow=!1}let T=Math.max(2,a*.66),v=Math.max(4,s*.16),M=Math.max(2.5,s*.09),D=.04*Math.max(s,r),C=s/2+D+M/2,I=Math.max(v*.9,r*.34),L=(F,Y)=>{let z=new ge,Z=new wt(new Re(M,I,T),u);Z.position.z=-a/2+T/2,Z.castShadow=!0,Z.receiveShadow=!0,z.add(Z),this.disposables.push(Z.geometry);let j=new wt(new Re(M*1.25,I*1.15,Math.max(2,T*.22)),u);j.position.z=-a/2-Math.max(2,T*.22)/2+.2,j.castShadow=!0,z.add(j),this.disposables.push(j.geometry);let ut=new wt(new Re(.5,I*.92,T*.8),f);return ut.position.set(-F*(M/2+.25),0,-a/2+T*.5),z.add(ut),this.disposables.push(ut.geometry),z.position.set(F*C,0,0),this.group.add(z),z};this.fixedJaw=L(1,!1),this.movableJaw=L(-1,!0);let H=Math.max(.6,M*.14),P=C*.62,V=d(new wt(new Fe(H,H,P,14),f));V.rotation.z=Math.PI/2,V.position.set(-C-P/2+H,0,-a/2+T*.35);let G=Math.max(1.6,Math.min(M*.7,4));for(let F of[-1,1])d(new wt(new Re(G,G,G*1.1),f)).position.set(F*(s/2-G*.6),r/2+G*.55,-a/2+G*.55)}setVisible(t){this.group.visible=!!t}setTheme(t){this.theme=t,this.materials&&(this.materials[0].color.copy(t.stock.clone().multiplyScalar(.55)),this.materials[1].color.copy(t.stock.clone().multiplyScalar(.72)),this.materials[2].color.set(t.dark?"#8a94a3":"#6f7a88"),this.materials[3]&&this.materials[3].color.copy(t.stock.clone().multiplyScalar(.4)))}dispose(){for(let t of this.disposables)t.dispose();for(let t of this.materials||[])t.dispose();this.group.clear()}};var ac=class{constructor(t,e,n,s={}){if(!t)throw new Error("3D 容器不存在");this.container=t,this.job=e,this.options=s,this.turningMode=e&&e.process==="turning"&&!!e.turning,this.theme=Wl(n),this.scene=new qo(t),this.scene.setTheme(this.theme),this.sectionState={enabled:!1,axis:"x",position:.5},this.measureEnabled=!1,this.progress=1,this.finalView=!0,this.disposed=!1,this.turningMode?this.buildTurning():this.buildMilling(),this.scene.onResize(({width:r,height:a})=>this.setResolution(r,a)),this.scene.resize(),this.scene.invalidate()}buildMilling(){let t=this.job;if(!t.mesh)throw new Error("报告缺少实体网格（result.mesh），请重新生成 v3 报告。");this.part=new jo(t,this.theme),this.scene.scene.add(this.part.group),this.stock=new Qo(t,this.theme),this.scene.scene.add(this.stock.group),this.target=new tc(t,this.theme),this.scene.scene.add(this.target.group),this.toolpath=new ec(t,this.theme),this.scene.scene.add(this.toolpath.group),this.fixture=new rc(t,this.theme),this.scene.scene.add(this.fixture.group);let e={...t.mesh.bbox||Rv(t)},n=this.toolpath.maxAssemblyTopZ();Number.isFinite(n)&&e.maxZ<n+4&&(e.maxZ=n+4),this.scene.setBounds(e,t.stock),this.section=new nc({scene:this.scene.scene,part:this.part,stock:this.stock,target:this.target,theme:this.theme,bounds:this.scene.bounds,renderer:this.scene.renderer}),this.measure=new sc({scene:this.scene.scene,container:this.container,camera:this.scene.camera,part:this.part,radius:this.scene.bounds.focusRadius||this.scene.bounds.radius,getSection:()=>this.sectionState,theme:this.theme,onChange:s=>{typeof this.options.onMeasure=="function"&&this.options.onMeasure(s)}}),this.scene.onFrame(()=>this.measure&&this.measure.update()),this.section.plane=this.section.plane||new qe,this.sectionState.plane=this.section.plane,this.bindPointer(),this.setResolution(this.scene.renderer.domElement.clientWidth,this.scene.renderer.domElement.clientHeight),this.setProgress(1),this.setPathsVisible(!0),this.setTargetVisible(!1),this.setCompareMode(!1),this.setFinalView(!0),this.scene.updateShadows()}buildTurning(){let t=this.job.turning,e=new xe;e.setAttribute("position",new pe(t.positions,3)),t.normals&&t.normals.length===t.positions.length&&e.setAttribute("normal",new pe(t.normals,3)),e.setIndex(new pe(t.indices,1)),e.getAttribute("normal")||e.computeVertexNormals(),this.turningGeometry=e,this.turningMaterial=new le({color:this.theme.top.clone(),metalness:.42,roughness:.38,envMapIntensity:.9}),this.turningMesh=new wt(e,this.turningMaterial),this.turningMesh.castShadow=!0,this.turningMesh.receiveShadow=!0,this.scene.scene.add(this.turningMesh);let n=new oi(new Gi(e,26),new Wn({color:this.theme.edge.clone(),transparent:!0,opacity:.6}));this.turningEdges=n,this.scene.scene.add(n);let s=new Ue().setFromBufferAttribute(e.getAttribute("position")),r=this.job.stock&&this.job.stock.turning?{x:this.job.stock.turning.radius*2,y:this.job.stock.turning.radius*2,z:this.job.stock.turning.length}:{x:20,y:20,z:60};this.scene.setBounds({minX:s.min.x,maxX:s.max.x,minY:s.min.y,maxY:s.max.y,minZ:s.min.z,maxZ:s.max.z},r),this.setProgress(1)}setResolution(t,e){!t||!e||(this.part&&this.part.setResolution(t,e),this.target&&this.target.setResolution(t,e),this.toolpath&&this.toolpath.setResolution(t,e),this.measure&&this.measure.setResolution(t,e))}bindPointer(){let t=this.scene.renderer.domElement;this.pointerHandler=e=>{!this.measureEnabled||!this.measure||e.button===0&&(this.measure.pick(e),this.scene.invalidate())},t.addEventListener("pointerdown",this.pointerHandler)}setTheme(t){this.theme=Wl(t),this.scene.setTheme(this.theme),this.part&&this.part.setTheme(this.theme),this.stock&&this.stock.setTheme(this.theme),this.target&&this.target.setTheme(this.theme),this.toolpath&&this.toolpath.setTheme(this.theme),this.fixture&&this.fixture.setTheme(this.theme),this.section&&this.section.setTheme(this.theme),this.measure&&this.measure.setTheme(this.theme),this.turningMaterial&&this.turningMaterial.color.copy(this.theme.top),this.turningEdges&&this.turningEdges.material.color.copy(this.theme.edge),this.scene.invalidate()}setFixtureVisible(t){this.fixture&&this.fixture.setVisible(t),this.scene.updateShadows(),this.scene.invalidate()}setPathsVisible(t){this.toolpath&&this.toolpath.setVisible(t),this.scene.invalidate()}setTargetVisible(t){this.target&&this.target.setVisible(t),this.scene.invalidate()}setCompareMode(t){this.part&&this.part.setCompare(t),this.scene.invalidate()}setMachinedSurface(t){this.part&&this.part.setMachinedSurface(t),this.scene.updateShadows(),this.scene.invalidate()}setFinalView(t){this.finalView=!!t,this.stock&&this.stock.setFinalView(this.finalView),this.scene.updateShadows(),this.scene.invalidate()}setProgress(t){this.progress=Math.max(0,Math.min(1,Number(t)||0));let e=this.progress>=.999;this.part&&this.part.group.visible!==e&&(this.part.group.visible=e,this.scene.updateShadows()),this.stock&&this.stock.setProgress(this.progress),this.toolpath&&this.toolpath.setProgress(this.progress),this.section&&this.section.setPartVisible(this.progress>=.999),this.scene.invalidate()}setActiveOp(t){this.toolpath&&this.toolpath.setActiveOp(t),this.scene.invalidate()}setView(t){this.scene.setView(t)}zoomBy(t){this.scene.zoomBy(t)}resetView(){this.scene.resetView()}setSection(t){this.sectionState={...this.sectionState,...t||{}},this.section&&(this.section.setState(this.sectionState),this.section.setPartVisible(this.progress>=.999)),this.scene.updateShadows(),this.scene.invalidate()}setMeasureMode(t){this.measureEnabled=!!t,this.measure&&this.measure.setEnabled(this.measureEnabled),this.scene.invalidate()}clearMeasure(){this.measure&&this.measure.clear(),this.scene.invalidate()}resize(){this.scene.resize()}dispose(){this.disposed||(this.disposed=!0,this.pointerHandler&&this.scene.renderer.domElement.removeEventListener("pointerdown",this.pointerHandler),this.measure&&this.measure.dispose(),this.section&&this.section.dispose(),this.part&&this.part.dispose(),this.stock&&this.stock.dispose(),this.target&&this.target.dispose(),this.toolpath&&this.toolpath.dispose(),this.fixture&&this.fixture.dispose(),this.turningGeometry&&this.turningGeometry.dispose(),this.turningMaterial&&this.turningMaterial.dispose(),this.turningEdges&&(this.turningEdges.geometry.dispose(),this.turningEdges.material.dispose()),this.scene.dispose())}};function Rv(i){let t=i.stock||{x:100,y:100,z:10};return{minX:-t.x/2,maxX:t.x/2,minY:-t.y/2,maxY:t.y/2,minZ:-t.z,maxZ:0}}var oc=Math.PI*2;function kr(i,t,e){return i<t?t:i>e?e:i}function Bd(i,t,e,n){if(!i||t<i.x0||t>i.x1||e<i.y0||e>i.y1)return NaN;let s=(t-i.x0)/Math.max(1e-9,i.x1-i.x0)*(i.cols-1),r=(e-i.y0)/Math.max(1e-9,i.y1-i.y0)*(i.rows-1),a=kr(Math.floor(s),0,i.cols-1),o=kr(Math.floor(r),0,i.rows-1),c=Math.min(i.cols-1,a+1),l=Math.min(i.rows-1,o+1),h=s-a,u=r-o,f=i[n],d=f[a+o*i.cols],m=f[c+o*i.cols],_=f[a+l*i.cols],g=f[c+l*i.cols];return[d,m,_,g].every(Number.isFinite)?(d*(1-h)+m*h)*(1-u)+(_*(1-h)+g*h)*u:NaN}var cc=class{constructor(t,e,n,s={}){if(!t)throw new Error("2D 画布不存在");this.canvas=t,this.job=e,this.palette=n||{},this.options={showToolpath:s.showToolpath!==!1,showTarget:s.showTarget!==!1,showCompare:s.showCompare!==!1,onViewChange:s.onViewChange||null,onMeasure:s.onMeasure||null},this.zoom=1,this.pan={x:0,y:0},this.center={x:0,y:0},this.scale=1,this.fitScale=1,this.hover=null,this.measureMode=!1,this.measure=[],this.progress=1,this.activeOp=null,this.dpr=1,this.width=1,this.height=1,this.dirty=!0,this.disposed=!1,this.heatmap=this.buildHeatmap(),this.bounds=this.computeBounds(),this.bind(),this.observer=typeof ResizeObserver<"u"?new ResizeObserver(()=>this.resize()):null,this.observer&&this.observer.observe(t),this.resize(),this.render=this.render.bind(this),this.raf=requestAnimationFrame(this.render)}computeBounds(){let t=this.job.stock||{x:100,y:100},e=-t.x/2,n=t.x/2,s=-t.y/2,r=t.y/2,a=[];if(this.job.target&&Array.isArray(this.job.target.outerLoops))for(let c of this.job.target.outerLoops)a.push(c);for(let c of a)for(let l=0;l+1<c.length;l+=2)e=Math.min(e,c[l]),n=Math.max(n,c[l]),s=Math.min(s,c[l+1]),r=Math.max(r,c[l+1]);let o=.04*Math.max(1,n-e,r-s);return{minX:e-o,maxX:n+o,minY:s-o,maxY:r+o}}buildHeatmap(){let t=this.job.field;if(!t)return null;let e=document.createElement("canvas");e.width=t.cols,e.height=t.rows;let n=e.getContext("2d");if(!n)return null;let s=n.createImageData(t.cols,t.rows),r=this.job.compare&&Number.isFinite(this.job.compare.tolerance)?this.job.compare.tolerance:.3,a=this.hexToRgb(this.palette.residual||"#df9a3c"),o=this.hexToRgb(this.palette.overcut||"#cf574a");for(let c=0;c<t.mask.length;c+=1){if(!t.mask[c])continue;let l=t.diff[c];if(!Number.isFinite(l))continue;let h=Math.abs(l);if(h<=r)continue;let u=l>0?a:o,f=kr((h-r)/Math.max(r,.01),0,1),d=t.boundary&&t.boundary[c],m=Math.round((50+f*150)*(d?.32:1)),_=Math.floor(c/t.cols),g=(c-_*t.cols+(t.rows-1-_)*t.cols)*4;s.data[g]=u[0],s.data[g+1]=u[1],s.data[g+2]=u[2],s.data[g+3]=m}return n.putImageData(s,0,0),e}hexToRgb(t){let e=String(t||"").replace("#","");return e.length!==6?[128,128,128]:[parseInt(e.slice(0,2),16),parseInt(e.slice(2,4),16),parseInt(e.slice(4,6),16)]}bind(){this.onWheel=t=>{t.preventDefault();let e=this.canvas.getBoundingClientRect(),n={x:t.clientX-e.left,y:t.clientY-e.top};this.zoomBy(t.deltaY<0?1.18:1/1.18,n)},this.onPointerDown=t=>{if(t.button!==0)return;let e=this.canvas.getBoundingClientRect(),n={x:t.clientX-e.left,y:t.clientY-e.top};if(this.measureMode){let s=this.screenToWorld(n.x,n.y);if(this.measure.push(s),this.measure.length>2&&(this.measure=[s]),this.measure.length===2&&typeof this.options.onMeasure=="function"){let[r,a]=this.measure,o=Math.hypot(a.x-r.x,a.y-r.y);this.options.onMeasure({points:this.measure.slice(),distance:o,dx:Math.abs(a.x-r.x),dy:Math.abs(a.y-r.y),dz:0})}this.dirty=!0;return}this.dragging={x:t.clientX,y:t.clientY,panX:this.pan.x,panY:this.pan.y};try{this.canvas.setPointerCapture(t.pointerId)}catch{}},this.onPointerMove=t=>{let e=this.canvas.getBoundingClientRect(),n={x:t.clientX-e.left,y:t.clientY-e.top};if(this.dragging){this.pan.x=this.dragging.panX+(t.clientX-this.dragging.x),this.pan.y=this.dragging.panY+(t.clientY-this.dragging.y),this.dirty=!0;return}this.hover=this.screenToWorld(n.x,n.y),this.dirty=!0},this.onPointerUp=t=>{this.dragging=null;try{this.canvas.hasPointerCapture&&this.canvas.hasPointerCapture(t.pointerId)&&this.canvas.releasePointerCapture(t.pointerId)}catch{}},this.onLeave=()=>{this.hover=null,this.dirty=!0},this.onDoubleClick=()=>this.resetView(),this.canvas.addEventListener("wheel",this.onWheel,{passive:!1}),this.canvas.addEventListener("pointerdown",this.onPointerDown),this.canvas.addEventListener("pointermove",this.onPointerMove),this.canvas.addEventListener("pointerup",this.onPointerUp),this.canvas.addEventListener("pointerleave",this.onLeave),this.canvas.addEventListener("dblclick",this.onDoubleClick)}worldToScreen(t,e){return{x:this.width/2+(t-this.center.x)*this.scale+this.pan.x,y:this.height/2-(e-this.center.y)*this.scale+this.pan.y}}screenToWorld(t,e){return{x:this.center.x+(t-this.width/2-this.pan.x)/this.scale,y:this.center.y-(e-this.height/2-this.pan.y)/this.scale}}fit(){let t=this.bounds.maxX-this.bounds.minX,e=this.bounds.maxY-this.bounds.minY;this.center={x:(this.bounds.minX+this.bounds.maxX)/2,y:(this.bounds.minY+this.bounds.maxY)/2},this.scale=Math.max(.01,Math.min(this.width/Math.max(1,t),this.height/Math.max(1,e))*.88),this.fitScale=this.scale,this.zoom=1,this.pan={x:0,y:0},this.notifyView()}resetView(){this.fit(),this.dirty=!0}zoomBy(t,e){let n=e?this.screenToWorld(e.x,e.y):null;if(this.scale=kr(this.scale*t,this.fitScale*.2,this.fitScale*80),this.zoom=this.scale/this.fitScale,n){let s=this.worldToScreen(n.x,n.y);this.pan.x+=e.x-s.x,this.pan.y+=e.y-s.y}this.notifyView(),this.dirty=!0}notifyView(){typeof this.options.onViewChange=="function"&&this.options.onViewChange({percent:Math.round(this.zoom*100),scale:this.scale})}setOptions(t={}){let e=!1;for(let n of["showToolpath","showTarget","showCompare"])t[n]!==void 0&&t[n]!==this.options[n]&&(this.options[n]=!!t[n],e=!0);e&&(this.dirty=!0)}setProgress(t){this.progress=kr(Number(t)||0,0,1),this.dirty=!0}setActiveOp(t){this.activeOp=t==null?null:Number(t),this.dirty=!0}setTheme(t){this.palette=t||{},this.heatmap=this.buildHeatmap(),this.dirty=!0}setMeasureMode(t){this.measureMode=!!t,this.measure=[],typeof this.options.onMeasure=="function"&&this.options.onMeasure(null),this.dirty=!0}clearMeasure(){this.measure=[],typeof this.options.onMeasure=="function"&&this.options.onMeasure(null),this.dirty=!0}resize(){let t=this.canvas.getBoundingClientRect(),e=Math.max(1,t.width||this.canvas.clientWidth),n=Math.max(1,t.height||this.canvas.clientHeight);this.dpr=Math.min(2,Math.max(1,window.devicePixelRatio||1)),this.width=e,this.height=n,this.canvas.width=Math.round(e*this.dpr),this.canvas.height=Math.round(n*this.dpr),this.fit(),this.dirty=!0}render(){if(this.disposed||(this.raf=requestAnimationFrame(this.render),!this.dirty))return;this.dirty=!1;let t=this.canvas.getContext("2d");t&&(t.setTransform(this.dpr,0,0,this.dpr,0,0),t.clearRect(0,0,this.width,this.height),this.drawPaper(t),this.drawHeatmap(t),this.options.showToolpath&&this.drawToolpath(t),this.drawContours(t),this.drawHoles(t),this.drawTarget(t),this.drawMeasure(t),this.drawHover(t),this.drawLegend(t),this.drawScaleBar(t),this.drawZoomBadge(t))}drawPaper(t){let e=this.palette.paper||"#ffffff";t.fillStyle=e,t.fillRect(0,0,this.width,this.height);let n=this.palette.grid||"#e4e9f1",s=Math.max(this.bounds.maxX-this.bounds.minX,this.bounds.maxY-this.bounds.minY),r=[.5,1,2,5,10,20,50,100,200],a=r[r.length-1];for(let p of r)if(p*this.scale>=28){a=p;break}let o=a/5,c=Math.floor(this.bounds.minX/a)*a,l=Math.floor(this.bounds.minY/a)*a,h=(p,y,A,w)=>{t.strokeStyle=y,t.globalAlpha=A,t.lineWidth=w,t.beginPath();let E=Math.floor(this.bounds.minX/p)*p,T=Math.floor(this.bounds.minY/p)*p;for(let v=E;v<=this.bounds.maxX;v+=p){let M=this.worldToScreen(v,this.bounds.maxY),D=this.worldToScreen(v,this.bounds.minY);t.moveTo(M.x,M.y),t.lineTo(D.x,D.y)}for(let v=T;v<=this.bounds.maxY;v+=p){let M=this.worldToScreen(this.bounds.minX,v),D=this.worldToScreen(this.bounds.maxX,v);t.moveTo(M.x,M.y),t.lineTo(D.x,D.y)}t.stroke()};o*this.scale>=7&&h(o,n,this.palette.dark?.18:.28,1),h(a,n,this.palette.dark?.4:.55,1);let u=this.worldToScreen(this.bounds.minX,this.bounds.maxY),f=this.worldToScreen(this.bounds.maxX,this.bounds.minY),d=Math.max(10,Math.min(u.x,f.x)),m=Math.max(10,Math.min(u.y,f.y)),_=Math.min(this.width-20,Math.abs(f.x-u.x)),g=Math.min(this.height-20,Math.abs(f.y-u.y));if(_>24&&g>24){t.save(),t.strokeStyle=this.palette.muted||"#7d8ca0",t.globalAlpha=this.palette.dark?.5:.65,t.lineWidth=1.6,t.strokeRect(d,m,_,g),t.lineWidth=1,t.font="9.5px "+(this.palette.font||"system-ui, sans-serif"),t.fillStyle=this.palette.muted||"#7d8ca0",t.globalAlpha=.85;let p=4,y=a<1?1:0;t.textAlign="center";for(let A=c;A<=this.bounds.maxX;A+=a){let w=this.worldToScreen(A,this.bounds.minY);w.x<d+2||w.x>d+_-2||(t.beginPath(),t.moveTo(w.x,m+g),t.lineTo(w.x,m+g+p),t.stroke(),t.fillText(A.toFixed(y),w.x,m+g+p+10))}t.textAlign="left";for(let A=l;A<=this.bounds.maxY;A+=a){let w=this.worldToScreen(this.bounds.minX,A);w.y<m+2||w.y>m+g-2||(t.beginPath(),t.moveTo(d-p,w.y),t.lineTo(d,w.y),t.stroke(),t.fillText(A.toFixed(y),d-p-4,w.y+3))}t.restore()}t.globalAlpha=1}drawHeatmap(t){if(!this.heatmap||!this.options.showCompare)return;let e=this.job.field;if(!e)return;let n=this.worldToScreen(e.x0,e.y1),s=this.worldToScreen(e.x1,e.y0);t.save(),t.globalAlpha=.62,t.imageSmoothingEnabled=!0,t.drawImage(this.heatmap,0,0,e.cols,e.rows,n.x,n.y,s.x-n.x,s.y-n.y),t.restore()}traceLoop(t,e,n=!0){let s=Math.floor(e.length/2);if(!(s<2)){t.beginPath();for(let r=0;r<s;r+=1){let a=this.worldToScreen(e[r*2],e[r*2+1]);r===0?t.moveTo(a.x,a.y):t.lineTo(a.x,a.y)}n&&t.closePath(),t.stroke()}}traceTarget(t){let e=this.job.target;for(let n of e.outerLoops)this.traceLoop(t,n);for(let n of e.innerLoops)this.traceLoop(t,n);for(let n of e.pockets)this.traceLoop(t,n.loop);for(let n of e.holes){let s=this.worldToScreen(n.x,n.y);t.beginPath(),t.arc(s.x,s.y,Math.max(1,n.r*this.scale),0,oc),t.stroke()}}drawTarget(t){if(!this.options.showTarget||!this.job.target)return;let e=this.job.target;if(e.kind==="2d"){t.save(),t.strokeStyle=this.palette.paper||"#ffffff",t.lineWidth=3.6,t.setLineDash([]),t.globalAlpha=.88,this.traceTarget(t),t.strokeStyle=this.palette.target||"#2f6fed",t.lineWidth=1.35,t.setLineDash([5,4]),t.globalAlpha=.95,this.traceTarget(t),t.setLineDash([]),t.fillStyle=this.palette.target||"#2f6fed";for(let n of[...e.outerLoops,...e.innerLoops]){let s=Math.floor(n.length/2);if(!(s<2))for(let r=0;r<s;r+=1){let a=(r+1)%s,o=(n[r*2]+n[a*2])/2,c=(n[r*2+1]+n[a*2+1])/2,l=this.worldToScreen(o,c);t.beginPath(),t.arc(l.x,l.y,1.6,0,oc),t.fill()}}t.restore()}}drawContours(t){if(!(!this.job.contours||!this.job.contours.length)){t.save(),t.strokeStyle=this.palette.dark?"#57d8b5":"#0b7a63",t.lineWidth=2,t.globalAlpha=.95,t.strokeStyle=this.palette.paper||"#ffffff",t.lineWidth=3.4,t.globalAlpha=.75;for(let e of this.job.contours)this.traceLoop(t,e.points,e.closed);t.strokeStyle=this.palette.dark?"#57d8b5":"#0b7a63",t.lineWidth=2,t.globalAlpha=.95;for(let e of this.job.contours)this.traceLoop(t,e.points,e.closed);t.restore()}}drawToolpath(t){let e=this.job.segments||[];if(!e.length)return;let n=this.progress*Math.max(1,this.job.pathLength||1);t.save(),t.lineWidth=1;for(let s of e){let r=this.activeOp===null||s.op===this.activeOp,a=s.start<=n;t.globalAlpha=r?a?.42:.12:.05,t.strokeStyle=s.rapid?this.palette.rapid||"#7d8c9d":this.opColor(s.op),t.setLineDash(s.rapid?[3,3]:[]);let o=this.worldToScreen(s.x0,s.y0),c=this.worldToScreen(s.x1,s.y1);if(t.beginPath(),t.moveTo(o.x,o.y),t.lineTo(c.x,c.y),t.stroke(),!s.rapid&&r&&a&&this.scale>.12){let l=Math.hypot(c.x-o.x,c.y-o.y);if(l<14)continue;let h=Math.atan2(c.y-o.y,c.x-o.x),u=(o.x+c.x)/2,f=(o.y+c.y)/2,d=Math.min(5,3+l/40);t.save(),t.setLineDash([]),t.globalAlpha=Math.min(.85,.42+.2),t.strokeStyle=this.opColor(s.op),t.lineWidth=1.2,t.beginPath(),t.moveTo(u-d*Math.cos(h-.42),f-d*Math.sin(h-.42)),t.lineTo(u,f),t.lineTo(u-d*Math.cos(h+.42),f-d*Math.sin(h+.42)),t.stroke(),t.restore()}}t.restore()}opColor(t){let e=(this.job.ops||[]).find(n=>n.order===t);return e?e.color:"#5b8def"}drawHoles(t){let e=this.job.compare&&this.job.compare.holes||[];if(e.length){t.save(),t.font="11px "+(this.palette.font||"system-ui, sans-serif");for(let n of e){if(!Number.isFinite(n.actualX)||!Number.isFinite(n.actualY))continue;let s=this.worldToScreen(n.actualX,n.actualY),r=n.status==="fail"?this.palette.overcut||"#cf574a":n.status==="warn"?this.palette.residual||"#df9a3c":this.palette.dark?"#39c6a3":"#0f8f74";t.strokeStyle=r,t.lineWidth=1.2,t.beginPath(),t.arc(s.x,s.y,Math.max(2,n.actualDiameter/2*this.scale),0,oc),t.stroke();let a=Math.max(4,Math.min(9,n.actualDiameter/2*this.scale+3));t.save(),t.globalAlpha=.55,t.setLineDash([]),t.beginPath(),t.moveTo(s.x-a,s.y),t.lineTo(s.x+a,s.y),t.moveTo(s.x,s.y-a),t.lineTo(s.x,s.y+a),t.stroke(),t.restore(),(n.status!=="ok"||this.visibleLabels)&&(t.fillStyle=r,t.fillText(n.id,s.x+6,s.y-6))}t.restore()}}drawMeasure(t){if(this.measure.length){t.save(),t.strokeStyle=this.palette.accent||"#2f6fed",t.fillStyle=this.palette.accent||"#2f6fed",t.lineWidth=1.4;for(let e of this.measure){let n=this.worldToScreen(e.x,e.y);t.beginPath(),t.arc(n.x,n.y,3,0,oc),t.fill()}if(this.measure.length===2){let e=this.worldToScreen(this.measure[0].x,this.measure[0].y),n=this.worldToScreen(this.measure[1].x,this.measure[1].y);t.beginPath(),t.moveTo(e.x,e.y),t.lineTo(n.x,n.y),t.stroke();let s=Math.hypot(this.measure[1].x-this.measure[0].x,this.measure[1].y-this.measure[0].y);this.drawChip(t,(e.x+n.x)/2,(e.y+n.y)/2-12,s.toFixed(2)+" mm")}t.restore()}}drawHover(t){if(!this.hover||!this.job.field)return;let e=Bd(this.job.field,this.hover.x,this.hover.y,"height"),n=Bd(this.job.field,this.hover.x,this.hover.y,"diff");if(!Number.isFinite(e))return;let s=this.worldToScreen(this.hover.x,this.hover.y);t.save(),t.strokeStyle=this.palette.muted||"#7d8ca0",t.globalAlpha=.7,t.setLineDash([2,3]),t.beginPath(),t.moveTo(s.x-9,s.y),t.lineTo(s.x+9,s.y),t.moveTo(s.x,s.y-9),t.lineTo(s.x,s.y+9),t.stroke(),t.globalAlpha=1;let r=["X "+this.hover.x.toFixed(2)+"  Y "+this.hover.y.toFixed(2),"Z "+e.toFixed(2)+" mm",Number.isFinite(n)?"偏差 "+(n>0?"+":"")+n.toFixed(3)+" mm":"偏差 —"];this.drawChip(t,s.x+12,s.y+12,r.join(`
`),"left"),t.restore()}drawChip(t,e,n,s,r="center"){let a=String(s).split(`
`);t.save(),t.font="11px "+(this.palette.font||"system-ui, sans-serif");let o=0;for(let d of a)o=Math.max(o,t.measureText(d).width);let c=6,l=14,h=a.length*l+c,u=r==="left"?e:e-o/2-c,f=r==="left"?n:n-h;t.fillStyle=this.palette.dark?"rgba(10,20,32,0.9)":"rgba(255,255,255,0.94)",t.strokeStyle=this.palette.grid||"#e4e9f1",t.lineWidth=1,t.beginPath(),typeof t.roundRect=="function"?t.roundRect(u,f,o+c*2,h,6):t.rect(u,f,o+c*2,h),t.fill(),t.stroke(),t.fillStyle=this.palette.ink||"#0b1526",a.forEach((d,m)=>t.fillText(d,u+c,f+c+9+m*l)),t.restore()}drawLegend(t){if(!this.options.showCompare)return;let e=this.job.compare&&Number.isFinite(this.job.compare.tolerance)?this.job.compare.tolerance:.3,n=[{color:this.palette.residual||"#df9a3c",label:"残料 > "+e+" mm"},{color:this.palette.overcut||"#cf574a",label:"过切 > "+e+" mm"}];t.save(),t.font="11px "+(this.palette.font||"system-ui, sans-serif");let s=this.height-40;for(let r of n)t.fillStyle=r.color,t.globalAlpha=.8,t.fillRect(14,s-8,10,10),t.globalAlpha=1,t.fillStyle=this.palette.ink||"#0b1526",t.fillText(r.label,30,s+1),s-=17;t.restore()}drawScaleBar(t){let e=this.pickScaleLength(),n=e*this.scale;if(!(n>4))return;let s=this.width-24-n,r=this.height-38;t.save(),t.strokeStyle=this.palette.ink||"#0b1526",t.lineWidth=1.2,t.beginPath(),t.moveTo(s,r),t.lineTo(s+n,r),t.moveTo(s,r-4),t.lineTo(s,r+4),t.moveTo(s+n,r-4),t.lineTo(s+n,r+4),t.stroke(),t.fillStyle=this.palette.ink||"#0b1526",t.font="10.5px "+(this.palette.font||"system-ui, sans-serif"),t.textAlign="center",t.fillText(e+" mm",s+n/2,r-6),t.restore()}pickScaleLength(){let t=110/this.scale,e=[.5,1,2,5,10,20,50,100,200,500],n=e[0];for(let s of e)s<=t&&(n=s);return n}drawZoomBadge(t){if(this.zoom<1.02)return;t.save(),t.fillStyle=this.palette.dark?"rgba(10,20,32,0.8)":"rgba(255,255,255,0.9)",t.strokeStyle=this.palette.grid||"#e4e9f1",t.beginPath();let e=52,n=20,s=this.width-e-14,r=14;typeof t.roundRect=="function"?t.roundRect(s,r,e,n,5):t.rect(s,r,e,n),t.fill(),t.stroke(),t.fillStyle=this.palette.muted||"#7d8ca0",t.font="10.5px "+(this.palette.font||"system-ui, sans-serif"),t.textAlign="center",t.fillText(Math.round(this.zoom*100)+"%",s+e/2,r+14),t.restore()}dispose(){this.disposed=!0,cancelAnimationFrame(this.raf),this.observer&&this.observer.disconnect(),this.canvas.removeEventListener("wheel",this.onWheel),this.canvas.removeEventListener("pointerdown",this.onPointerDown),this.canvas.removeEventListener("pointermove",this.onPointerMove),this.canvas.removeEventListener("pointerup",this.onPointerUp),this.canvas.removeEventListener("pointerleave",this.onLeave),this.canvas.removeEventListener("dblclick",this.onDoubleClick)}};var jM=$n("react"),Me=$n("react/jsx-runtime"),kd={play:["M8 5v14l11-7z"],pause:["M7 5h4v14H7zM13 5h4v14h-4z"],prev:["M18 5v14L8 12z","M6 5v14"],next:["M6 5v14l10-7z","M18 5v14"],reset:["M3 12a9 9 0 1 0 3-6.7","M3 4v5h5"],cube:["m12 2 9 5v10l-9 5-9-5V7z","m3 7 9 5 9-5","M12 12v10"],top:["M3 4h18v16H3z","M7 8h4v3H7zM13 8h4v3h-4z","M7 14h10"],side:["M3 5h18v14H3z","M3 12h18","M9 5v14M15 5v14"],close:["M6 6l12 12","M18 6 6 18"],route:["M4 18c0-6 5-4 5-9a3 3 0 1 1 6 0c0 5 5 3 5 9","M4 18h.01M20 18h.01"],diff:["M12 3v18","M5 8H3v8h2","M19 8h2v8h-2","M9 12h6"],target:["M12 3v3","M12 18v3","M3 12h3","M18 12h3","M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10z"],shield:["M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z","m9 12 2 2 4-4"],bolt:["M13 2 4 14h7l-1 8 9-12h-7z"],activity:["M3 12h4l3-8 4 16 3-8h4"],x:["M6 6l12 12","M18 6 6 18"],table:["M3 4h18v16H3z","M3 9h18M3 14h18M9 4v16M15 4v16"],search:["M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16z","m21 21-4.3-4.3"],plus:["M12 5v14","M5 12h14"],minus:["M5 12h14"],layers:["m12 3 9 5-9 5-9-5z","m3 13 9 5 9-5"],report:["M6 3h9l4 4v14H6z","M15 3v5h4","M9 12h7M9 16h7"],check:["M20 6 9 17l-5-5"],alert:["M12 3 2 20h20L12 3z","M12 9v5","M12 17h.01"],info:["M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z","M12 11v6","M12 7h.01"],refresh:["M21 12a9 9 0 1 1-3-6.7","M21 4v5h-5"],gauge:["M4 19a8 8 0 1 1 16 0","M12 19l4-6","M12 5v2"],clock:["M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z","M12 6v6l4 2"],file:["M6 3h9l4 4v14H6z","M15 3v5h4"],chip:["M7 7h10v10H7z","M9 3v2M12 3v2M15 3v2M9 19v2M12 19v2M15 19v2M3 9h2M3 12h2M3 15h2M19 9h2M19 12h2M19 15h2"],stack:["M4 7h16v13H4z","M7 4h13v13","M9 11h6M9 15h6"],ruler:["M3 17 17 3l4 4L7 21z","M8 12l2 2M11 9l2 2M14 6l2 2"],warning:["M12 3 2 20h20L12 3z","M12 9v5","M12 17h.01"],vise:["M3 6h18v5H3z","M3 13h5v3H3zM16 13h5v3h-5z","M10 13h4v3h-4z","M6 19h12"]};function te({name:i="info",size:t=14,className:e="",strokeWidth:n=1.8}){let s=kd[i]||kd.info;return(0,Me.jsx)("svg",{className:e,width:t,height:t,viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:n,strokeLinecap:"round",strokeLinejoin:"round","aria-hidden":"true",focusable:"false",children:s.map((r,a)=>(0,Me.jsx)("path",{d:r},a))})}function zd({type:i="flat",size:t=16}){let e;return i==="face"?e=(0,Me.jsxs)(Me.Fragment,{children:[(0,Me.jsx)("path",{d:"M4 8h16v4H4z"}),(0,Me.jsx)("path",{d:"M8 4h8v4H8z"}),(0,Me.jsx)("path",{d:"M5 15h3v3H5zM16 15h3v3h-3z"})]}):i==="drill"?e=(0,Me.jsxs)(Me.Fragment,{children:[(0,Me.jsx)("path",{d:"M9 3h6v11H9z"}),(0,Me.jsx)("path",{d:"m9 14 3 6 3-6"}),(0,Me.jsx)("path",{d:"M12 3v17"})]}):i==="ball"?e=(0,Me.jsxs)(Me.Fragment,{children:[(0,Me.jsx)("path",{d:"M9 3h6v8H9z"}),(0,Me.jsx)("path",{d:"M9 11a3 3 0 1 0 6 0"}),(0,Me.jsx)("path",{d:"M12 3v8"})]}):e=(0,Me.jsxs)(Me.Fragment,{children:[(0,Me.jsx)("path",{d:"M9 3h6v12H9z"}),(0,Me.jsx)("path",{d:"M9 15h6"}),(0,Me.jsx)("path",{d:"M12 3v12"})]}),(0,Me.jsx)("svg",{width:t,height:t,viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.7,strokeLinecap:"round",strokeLinejoin:"round","aria-hidden":"true",focusable:"false",children:e})}var x=$n("react/jsx-runtime"),Cv=760,Pv=560,Zl=4e3,Hd=[{id:"3d",label:"3D 成型",icon:"cube"},{id:"2d",label:"2D 对比",icon:"top"},{id:"report",label:"报告",icon:"report"},{id:"program",label:"程序",icon:"file"},{id:"checks",label:"检查",icon:"shield"},{id:"info",label:"说明",icon:"info"}],Iv=[{id:"iso",label:"ISO 等轴测"},{id:"top",label:"顶视图"},{id:"front",label:"前视图"},{id:"near",label:"近景"}],Nv=[.5,1,2,4],Kl={drawing:"图纸导入",template:"内置模板",program:"已有程序"},Lv={face:"面铣",contour:"轮廓",pocket:"型腔",helical:"螺旋铣",drill:"钻孔",program:"程序"},Dv={face:"面铣刀",flat:"平底刀",ball:"球头刀",drill:"钻头"},Vd={ok:"合格",warn:"注意",fail:"超差"},Uv={error:"错误",warning:"警告",info:"提示"},$l={report:"报告 Markdown",html:"报告 HTML",toolpathSvg:"刀路 SVG",result3d:"3D 结果 PNG",compareSvg:"对比 SVG",sectionSvg:"截面 SVG",stl:"结果 STL",toolpathCsv:"刀路 CSV",holesCsv:"孔位 CSV",reportJson:"指标 JSON"},Fv={dark:!1,paper:"#ffffff",grid:"#e4e9f1",surfaceTop:"#c3cedd",surfaceDeep:"#6d8094",side:"#8c9db0",match:"#a9b9cb",residual:"#df9a3c",residualStrong:"#c07a12",overcut:"#cf574a",overcutStrong:"#b03024",target:"#2f6fed",rapid:"#7d8c9d",stock:"#94a5b8",tool:"#dfe6ef",boundary:"#1c3047",ink:"#0b1526",muted:"#7d8ca0",accent:"#2f6fed"},Ov={dark:!0,paper:"#0b141f",grid:"#1c2940",surfaceTop:"#647b92",surfaceDeep:"#2f3f4f",side:"#42576b",match:"#6f8aa5",residual:"#d99a3c",residualStrong:"#f3b95c",overcut:"#cf574a",overcutStrong:"#f07a6d",target:"#7fb0ff",rapid:"#68798c",stock:"#4f6175",tool:"#cfdae6",boundary:"#d3e0ee",ink:"#e8eef6",muted:"#74879b",accent:"#5b8dff"};function Bv(i){let[t,e]=(0,vt.useState)(0);return(0,vt.useEffect)(()=>{let n=i.current;if(!n)return;let s=()=>e(n.getBoundingClientRect().width);if(s(),typeof ResizeObserver=="function"){let r=new ResizeObserver(s);return r.observe(n),()=>r.disconnect()}return window.addEventListener("resize",s),()=>window.removeEventListener("resize",s)},[i]),t}function Gd(){if(typeof document>"u")return!1;let i=document.documentElement;return i.classList.contains("dark")?!0:(i.getAttribute("data-theme")||i.style.colorScheme)==="dark"}function dc(i,t=0){let e=Number(i);return Number.isFinite(e)?e:t}function Jt(i,t=0){let e=Number(i);return Number.isFinite(e)?e.toLocaleString("en-US",{minimumFractionDigits:t,maximumFractionDigits:t}):"—"}function we(i,t=1){let e=Number(i);return Number.isFinite(e)?Jt(e,t)+" mm":"—"}function lc(i,t=2){let e=Number(i);if(!Number.isFinite(e))return"—";let n=Math.abs(e).toFixed(t);return(e>0?"+":e<0?"−":"")+n}function es(i){let t=Math.max(0,Math.round(dc(i))),e=Math.floor(t/3600),n=Math.floor(t%3600/60),s=t%60,r=a=>String(a).padStart(2,"0");return e>0?e+":"+r(n)+":"+r(s):r(n)+":"+r(s)}function fc(i){let t=Number(i);return Number.isFinite(t)?Jt(t,0)+" mm³":"—"}function Jl(i){let t=String(i||"").trim();if(!t)return"—";if(/^\d{4}-\d{2}-\d{2}T/.test(t)){let e=new Date(t);if(!Number.isNaN(e.getTime())){let n=s=>String(s).padStart(2,"0");return e.getFullYear()+"-"+n(e.getMonth()+1)+"-"+n(e.getDate())+" "+n(e.getHours())+":"+n(e.getMinutes())+":"+n(e.getSeconds())}}return t}function jl(i){return i==="pass"?"pass":i==="fail"?"fail":i==="deviation"?"warn":"idle"}function Ql(i){return i.available?i.verdictLabel||"已对比":"无图纸参考"}function Yd(i){return i.available?i.verdict==="pass"?"成形结果在容差范围内。":i.verdict==="deviation"?"存在局部超差，建议复核刀补与余量。":i.verdict==="fail"?"超出容差，程序或装夹需复核。":"未做偏差判定。":"未提供对比图纸，只展示刀路与成型结果。"}function kv(i){return!i||typeof i.closest!="function"?!1:!!i.closest('input, textarea, select, [contenteditable="true"]')}function zv(i,t="—"){let e=String(i||"").replace(/\\/g,"/");if(!e)return t;let n=e.split("/").filter(Boolean);return n.length>3?"…/"+n.slice(-3).join("/"):e}function qd(i){let t=String(i||"").replace(/\\/g,"/"),e=t.split("/").filter(Boolean);return e.length?e[e.length-1]:t}function Zd(i){return"cnc/"+String(i&&i.name||"cnc-report").replace(/[\\/:*?"<>|\s]+/g,"-")}function pc(i,t){let e=Zd(i);if(!t)return e;let n=String(t).replace(/^\.\//,"");return n.startsWith(e+"/")?n:e+"/"+n}function th(i){return i&&i.color?i.color:"var(--accent)"}var hc=/(\([^)]*\)|;.*$)|([A-Z])([+-]?\d*\.?\d+)?/g;function Hv(i){let t=[],e=0,n=0;hc.lastIndex=0;let s=hc.exec(i);for(;s;){if(s.index>e&&t.push((0,x.jsx)("span",{className:"fcnc-token is-plain",children:i.slice(e,s.index)},n++)),s[1])t.push((0,x.jsx)("span",{className:"fcnc-token is-comment",children:s[1]},n++));else{let r=s[2],a=r==="G"||r==="M"?"is-code":r==="X"||r==="Y"||r==="Z"?"is-axis":"is-param";t.push((0,x.jsx)("span",{className:"fcnc-token "+a,children:s[0]},n++))}e=hc.lastIndex,s=hc.exec(i)}return e<i.length&&t.push((0,x.jsx)("span",{className:"fcnc-token is-plain",children:i.slice(e)},n++)),t.length||t.push((0,x.jsx)("span",{className:"fcnc-token is-plain",children:" "},n++)),t}function Vv({tone:i,label:t,dot:e=!0}){return(0,x.jsxs)("span",{className:"fcnc-status is-"+i,children:[e?(0,x.jsx)("span",{className:"fcnc-status-dot"}):null,t]})}function uc({icon:i,children:t,optional:e}){return(0,x.jsxs)("span",{className:"fcnc-meta-item"+(e?" is-optional":""),children:[(0,x.jsx)(te,{name:i,size:10}),t]})}function Gv({job:i}){let t=jl(i.compare.verdict),e=i.stock,n=Kl[i.source.kind]||"报告作业";return(0,x.jsxs)("div",{className:"fcnc-head",children:[(0,x.jsx)("div",{className:"fcnc-emblem",children:(0,x.jsx)(te,{name:"cpu",size:16})}),(0,x.jsxs)("div",{className:"fcnc-head-main",children:[(0,x.jsxs)("div",{className:"fcnc-title-row",children:[(0,x.jsx)("h1",{className:"fcnc-name",children:i.name}),i.brand?(0,x.jsx)("span",{className:"fcnc-head-brand",children:i.brand.label}):null]}),(0,x.jsxs)("div",{className:"fcnc-meta",children:[(0,x.jsxs)(uc,{icon:"chip",children:[i.brand?i.brand.family.toUpperCase():"ISO"," · 3 轴"]}),(0,x.jsx)("span",{className:"fcnc-meta-sep"}),(0,x.jsxs)(uc,{icon:"cube",children:[Jt(e.x,0)," × ",Jt(e.y,0)," × ",Jt(e.z,1)," mm"]}),(0,x.jsx)("span",{className:"fcnc-meta-sep"}),(0,x.jsx)(uc,{icon:"layers",optional:!0,children:e.material}),(0,x.jsx)("span",{className:"fcnc-meta-sep is-optional"}),(0,x.jsxs)(uc,{icon:"file",optional:!0,children:[n,i.source.drawing?" · "+qd(i.source.drawing):""]})]})]}),(0,x.jsxs)("div",{className:"fcnc-head-side",children:[(0,x.jsxs)("span",{className:"fcnc-offline",children:[(0,x.jsx)(te,{name:"bolt",size:9}),"几何仿真"]}),(0,x.jsx)(Vv,{tone:t,label:Ql(i.compare)})]})]})}function Wv({job:i,playing:t,progress:e,preset:n,pathsVisible:s,compareVisible:r,targetVisible:a,finalView:o,fixtureVisible:c,onPlay:l,onPrevOp:h,onNextOp:u,onReset:f,onPreset:d,onSpeed:m,onTogglePaths:_,onToggleCompare:g,onToggleTarget:p,onToggleFinal:y,onToggleFixture:A,onOpenReport:w,tab:E,zoomPercent:T,onZoomIn:v,onZoomOut:M,onZoomReset:D}){let C=i.stats.durationSec,I=e>=.999,L=t?"暂停":I?"重跑":"运行",H=i.compare.summary,P=i.compare.available&&H?Math.max(0,Math.min(100,H.outOfTolerancePercent)):0,V=i.compare.verdict==="pass"?"is-pass":i.compare.verdict==="fail"?"is-fail":i.compare.verdict==="deviation"?"is-warn":"is-pending",G=i.ops.find(Z=>e>=Z.startFraction-1e-6&&e<=Z.endFraction+1e-6)||(e>=1?i.ops[i.ops.length-1]:i.ops[0]),F=i.segments.length>0,Y=!!(i.compare&&i.compare.available),z=i.process==="turning";return(0,x.jsxs)("div",{className:"fcnc-deck",children:[z?null:(0,x.jsxs)("div",{className:"fcnc-transport",children:[(0,x.jsxs)("button",{type:"button",className:"fcnc-play"+(t?" is-running":""),onClick:l,disabled:!F,"aria-label":t?"暂停刀路播放":I?"重新播放刀路":"播放刀路",children:[(0,x.jsx)(te,{name:t?"pause":"play",size:12}),(0,x.jsx)("span",{children:L})]}),(0,x.jsxs)("div",{className:"fcnc-seg",children:[(0,x.jsx)("button",{type:"button",className:"fcnc-icon-btn",onClick:h,disabled:!i.ops.length,"aria-label":"上一工序",title:"上一工序",children:(0,x.jsx)(te,{name:"prev",size:12})}),(0,x.jsx)("button",{type:"button",className:"fcnc-icon-btn",onClick:u,disabled:!i.ops.length,"aria-label":"下一工序",title:"下一工序",children:(0,x.jsx)(te,{name:"next",size:12})}),(0,x.jsx)("button",{type:"button",className:"fcnc-icon-btn",onClick:f,"aria-label":"复位刀路",title:"复位刀路",children:(0,x.jsx)(te,{name:"reset",size:12})})]})]}),(0,x.jsxs)("label",{className:"fcnc-field",children:[(0,x.jsx)("span",{className:"fcnc-field-label",children:"视角"}),(0,x.jsx)("select",{className:"fcnc-select",value:n,onChange:Z=>d(Z.target.value),disabled:E!=="3d","aria-label":"3D 视角",children:Iv.map(Z=>(0,x.jsx)("option",{value:Z.id,children:Z.label},Z.id))})]}),(0,x.jsxs)("div",{className:"fcnc-chips",children:[z?null:(0,x.jsxs)("button",{type:"button",className:"fcnc-chip"+(s?" is-on":""),"aria-pressed":s,"aria-label":"显示刀路",disabled:!F,onClick:_,title:"刀路叠加（按工序着色，快移淡色）",children:[(0,x.jsx)(te,{name:"route",size:11}),(0,x.jsx)("span",{children:"刀路"})]}),z?null:(0,x.jsxs)("button",{type:"button",className:"fcnc-chip"+(r?" is-on":""),"aria-pressed":r,"aria-label":"按偏差着色",disabled:!Y,onClick:g,title:"偏差色 / 加工面着色",children:[(0,x.jsx)(te,{name:"diff",size:11}),(0,x.jsx)("span",{children:"对比"})]}),z?null:(0,x.jsxs)("button",{type:"button",className:"fcnc-chip"+(a?" is-on":""),"aria-pressed":a,"aria-label":"显示目标轮廓",disabled:!i.target,onClick:p,title:"目标轮廓与孔位",children:[(0,x.jsx)(te,{name:"target",size:11}),(0,x.jsx)("span",{children:"目标"})]}),z?null:(0,x.jsxs)("button",{type:"button",className:"fcnc-chip"+(c?" is-on":""),"aria-pressed":c,"aria-label":"显示装夹",onClick:A,title:"工作台与机用虎钳装夹（仅 3D，视觉层）",children:[(0,x.jsx)(te,{name:"vise",size:11}),(0,x.jsx)("span",{children:"装夹"})]}),(0,x.jsxs)("button",{type:"button",className:"fcnc-chip"+(o?" is-on":""),"aria-pressed":o,"aria-label":"成品视图",disabled:E!=="3d",onClick:y,title:o?"成品视图：只显示零件本体":z?"毛坯视图：叠加原始棒料线框":"余料视图：显示完整毛坯结果",children:[(0,x.jsx)(te,{name:"cube",size:11}),(0,x.jsx)("span",{children:"成品"})]})]}),E==="2d"?(0,x.jsxs)("div",{className:"fcnc-zoom",role:"group","aria-label":"2D 视图缩放",children:[(0,x.jsx)("button",{type:"button",className:"fcnc-icon-btn","aria-label":"缩小 2D 视图",title:"缩小",onClick:M,children:(0,x.jsx)(te,{name:"minus",size:12})}),(0,x.jsxs)("span",{className:"fcnc-zoom-value","aria-live":"polite",title:"当前缩放比例",children:[T,"%"]}),(0,x.jsx)("button",{type:"button",className:"fcnc-icon-btn","aria-label":"放大 2D 视图",title:"放大",onClick:v,children:(0,x.jsx)(te,{name:"plus",size:12})}),(0,x.jsx)("button",{type:"button",className:"fcnc-icon-btn fcnc-zoom-reset","aria-label":"复位 2D 视图",title:"复位视图（双击画布同样复位）",onClick:D,children:(0,x.jsx)(te,{name:"reset",size:12})})]}):null,(0,x.jsx)("div",{className:"fcnc-deck-spacer"}),z?null:(0,x.jsxs)("div",{className:"fcnc-clock",title:"刀路进度与当前工序",children:[(0,x.jsxs)("span",{className:"fcnc-clock-time",children:[es(e*C),(0,x.jsxs)("small",{children:["/ ",es(C)]})]}),(0,x.jsxs)("span",{className:"fcnc-clock-meta",children:["工序 ",G?G.index:"—","/",i.ops.length||"—"]})]}),z?null:(0,x.jsxs)("button",{type:"button",className:"fcnc-meter "+V,onClick:w,title:"打开报告页查看对比结论",children:[(0,x.jsx)("span",{className:"fcnc-meter-copy",children:"超差"}),(0,x.jsx)("span",{className:"fcnc-meter-count",children:i.compare.available?Jt(P,2)+"%":"—"}),(0,x.jsx)("span",{className:"fcnc-meter-track",children:(0,x.jsx)("span",{className:"fcnc-meter-fill",style:{width:P+"%"}})})]})]})}function Xv({active:i,onChange:t,warnCount:e,process:n}){let s=n==="turning"?Hd.filter(a=>a.id!=="2d"):Hd,r=n==="turning"?"回转体车削几何仿真 · 不代表实机验证":"三轴钻铣几何仿真 · 不代表实机验证";return(0,x.jsxs)("nav",{className:"fcnc-tabs",role:"tablist","aria-label":"CNC 报告页签",children:[(0,x.jsx)("div",{className:"fcnc-tabgroup",children:s.map(a=>(0,x.jsxs)("button",{type:"button",role:"tab","aria-selected":i===a.id,className:"fcnc-tab"+(i===a.id?" is-active":""),onClick:()=>t(a.id),children:[(0,x.jsx)(te,{name:a.icon,size:11}),a.label,a.id==="checks"&&e?(0,x.jsx)("span",{className:"fcnc-tab-count",children:e}):null]},a.id))}),(0,x.jsx)("span",{className:"fcnc-tabs-note",children:r})]})}function Yv({job:i,progress:t,speed:e,onSeek:n,onSpeed:s}){let r=i.stats.durationSec,a=i.ops.find(o=>t>=o.startFraction-1e-6&&t<=o.endFraction+1e-6)||(t>=1?i.ops[i.ops.length-1]:i.ops[0]);return(0,x.jsx)("div",{className:"fcnc-strip-shell",children:(0,x.jsxs)("div",{className:"fcnc-strip",children:[(0,x.jsx)("span",{className:"fcnc-strip-label",children:"刀路"}),(0,x.jsxs)("span",{className:"fcnc-strip-op",title:a?a.label+" · "+a.toolName:"等待工序",children:[(0,x.jsx)("i",{style:{background:th(a)}}),(0,x.jsx)("b",{children:a?String(a.index).padStart(2,"0"):"—"}),(0,x.jsx)("span",{children:a?a.label:"—"}),(0,x.jsx)("em",{children:a?a.toolName:""})]}),(0,x.jsx)("input",{type:"range",className:"fcnc-scrub",min:"0",max:"1000",step:"1",value:Math.round(t*1e3),onChange:o=>n(Number(o.target.value)/1e3),"aria-label":"刀路播放进度",style:{"--fcnc-progress":Math.round(t*100)+"%"}}),(0,x.jsxs)("span",{className:"fcnc-strip-time",children:[es(t*r)," / ",es(r)]}),(0,x.jsxs)("label",{className:"fcnc-field",children:[(0,x.jsx)("span",{className:"fcnc-field-label",children:"速度"}),(0,x.jsx)("select",{className:"fcnc-select is-narrow",value:String(e),onChange:o=>s(Number(o.target.value)),"aria-label":"播放速度",children:Nv.map(o=>(0,x.jsxs)("option",{value:String(o),children:[o,"×"]},o))})]})]})})}function qv({job:i,activeOp:t,onSelectOp:e}){let n=i.compare,s=n.summary,r=jl(n.verdict),a=s?Math.max(s.maxResidual,s.maxOvercut):NaN,o=i.stats.durationSec,c=h=>es(Math.max(0,h.endFraction-h.startFraction)*o),l=i.artifacts.slice(0,8);return(0,x.jsxs)("aside",{className:"fcnc-side","aria-label":"CNC 报告侧栏",children:[(0,x.jsxs)("section",{className:"fcnc-side-section",children:[(0,x.jsxs)("div",{className:"fcnc-side-head",children:[(0,x.jsx)("span",{className:"fcnc-side-title",children:"对比结论"}),(0,x.jsx)("span",{className:"fcnc-side-count",children:n.available?n.mode:"无图纸"})]}),(0,x.jsxs)("div",{className:"fcnc-side-verdict is-"+r,children:[(0,x.jsx)("span",{className:"fcnc-side-verdict-icon",children:(0,x.jsx)(te,{name:n.verdict==="pass"?"check":n.verdict==="no-reference"?"info":"alert",size:13})}),(0,x.jsxs)("div",{className:"fcnc-side-verdict-body",children:[(0,x.jsx)("strong",{children:Ql(n)}),(0,x.jsx)("span",{children:Yd(n)})]})]}),(0,x.jsxs)("div",{className:"fcnc-side-rows",children:[(0,x.jsxs)("div",{className:"fcnc-side-row",children:[(0,x.jsx)("span",{children:"容差"}),(0,x.jsx)("b",{children:we(n.tolerance,2)})]}),(0,x.jsxs)("div",{className:"fcnc-side-row",children:[(0,x.jsx)("span",{children:"最大残料"}),(0,x.jsx)("b",{children:we(s?s.maxResidual:NaN,2)})]}),(0,x.jsxs)("div",{className:"fcnc-side-row",children:[(0,x.jsx)("span",{children:"最大过切"}),(0,x.jsx)("b",{children:we(s?s.maxOvercut:NaN,2)})]}),(0,x.jsxs)("div",{className:"fcnc-side-row",children:[(0,x.jsx)("span",{children:"最大偏差"}),(0,x.jsx)("b",{children:we(a,2)})]}),(0,x.jsxs)("div",{className:"fcnc-side-row",children:[(0,x.jsx)("span",{children:"超差面积"}),(0,x.jsxs)("b",{children:[Jt(s?s.outOfToleranceArea:NaN,1)," mm²"]})]}),(0,x.jsxs)("div",{className:"fcnc-side-row",children:[(0,x.jsx)("span",{children:"RMS"}),(0,x.jsx)("b",{children:we(s?s.rms:NaN,3)})]})]})]}),(0,x.jsxs)("section",{className:"fcnc-side-section",children:[(0,x.jsxs)("div",{className:"fcnc-side-head",children:[(0,x.jsx)("span",{className:"fcnc-side-title",children:"关键指标"}),(0,x.jsxs)("span",{className:"fcnc-side-count",children:[i.ops.length," 道工序"]})]}),(0,x.jsxs)("div",{className:"fcnc-side-rows",children:[(0,x.jsxs)("div",{className:"fcnc-side-row",children:[(0,x.jsx)("span",{children:"预计时长"}),(0,x.jsx)("b",{children:es(i.stats.durationSec)})]}),(0,x.jsxs)("div",{className:"fcnc-side-row",children:[(0,x.jsx)("span",{children:"切削长度"}),(0,x.jsx)("b",{children:we(i.stats.cuttingMm,0)})]}),(0,x.jsxs)("div",{className:"fcnc-side-row",children:[(0,x.jsx)("span",{children:"快移长度"}),(0,x.jsx)("b",{children:we(i.stats.rapidMm,0)})]}),(0,x.jsxs)("div",{className:"fcnc-side-row",children:[(0,x.jsx)("span",{children:"去除体积"}),(0,x.jsx)("b",{children:fc(i.result.removedVolume)})]}),(0,x.jsxs)("div",{className:"fcnc-side-row",children:[(0,x.jsx)("span",{children:"剩余体积"}),(0,x.jsx)("b",{children:fc(i.result.remainingVolume)})]}),(0,x.jsxs)("div",{className:"fcnc-side-row",children:[(0,x.jsx)("span",{children:"工序 / 刀路点"}),(0,x.jsxs)("b",{children:[i.stats.operationCount," / ",i.stats.moves]})]}),(0,x.jsxs)("div",{className:"fcnc-side-row",children:[(0,x.jsx)("span",{children:"刀具"}),(0,x.jsxs)("b",{children:[i.stats.toolCount," 把 · 换刀 ",i.stats.toolChanges]})]}),(0,x.jsxs)("div",{className:"fcnc-side-row",children:[(0,x.jsx)("span",{children:"刀路总长"}),(0,x.jsx)("b",{children:we(i.pathLength,0)})]})]})]}),(0,x.jsxs)("section",{className:"fcnc-side-section",children:[(0,x.jsxs)("div",{className:"fcnc-side-head",children:[(0,x.jsx)("span",{className:"fcnc-side-title",children:"工序"}),(0,x.jsx)("span",{className:"fcnc-side-count",children:"点击跳转"})]}),i.ops.length?i.ops.map(h=>(0,x.jsxs)("button",{type:"button",className:"fcnc-side-op"+(t===h.order?" is-active":""),onClick:()=>e(h),"aria-label":"跳转到工序 "+h.index+" "+h.label,title:h.label+" · "+h.toolName,children:[(0,x.jsx)("i",{style:{background:th(h)}}),(0,x.jsx)("span",{className:"fcnc-side-op-no",children:String(h.index).padStart(2,"0")}),(0,x.jsx)("span",{className:"fcnc-side-op-name",children:h.label}),(0,x.jsx)("span",{className:"fcnc-side-op-time",children:c(h)})]},h.order)):(0,x.jsx)("div",{className:"fcnc-side-note",children:"作业没有工序记录。"})]}),(0,x.jsxs)("section",{className:"fcnc-side-section",children:[(0,x.jsxs)("div",{className:"fcnc-side-head",children:[(0,x.jsx)("span",{className:"fcnc-side-title",children:"产物"}),(0,x.jsxs)("span",{className:"fcnc-side-count",children:[i.artifacts.length," 项"]})]}),l.length?l.map(h=>(0,x.jsxs)("div",{className:"fcnc-side-artifact",title:pc(i,h.path),children:[(0,x.jsx)(te,{name:"file",size:11}),(0,x.jsx)("span",{className:"fcnc-side-artifact-name",children:$l[h.key]||h.key}),(0,x.jsx)("code",{children:h.path})]},h.key)):(0,x.jsx)("div",{className:"fcnc-side-note",children:"作业没有产物记录。"}),i.artifacts.length>l.length?(0,x.jsxs)("div",{className:"fcnc-side-note",children:["另有 ",i.artifacts.length-l.length," 项，见「检查」页。"]}):null]}),(0,x.jsxs)("div",{className:"fcnc-side-note",children:[(0,x.jsx)("strong",{children:"离线几何仿真"}),"报告由三轴高度场仿真生成，只用于编程复核；不连接机床、不代表实机验收。"]})]})}function Zv({job:i}){let t=i.compare,e=t.summary,n=jl(t.verdict),s=[{label:"对比面积",value:Jt(e?e.comparedArea:NaN,0)+" mm²"},{label:"最大偏差",value:we(e?Math.max(e.maxResidual,e.maxOvercut):NaN,2)},{label:"超差面积",value:Jt(e?e.outOfToleranceArea:NaN,1)+" mm²"},{label:"RMS",value:we(e?e.rms:NaN,3)}];return(0,x.jsxs)("div",{className:"fcnc-run-summary is-"+n,children:[(0,x.jsxs)("div",{className:"fcnc-run-state",children:[(0,x.jsx)("span",{className:"fcnc-run-icon",children:(0,x.jsx)(te,{name:t.verdict==="pass"?"check":t.verdict==="no-reference"?"info":"alert",size:15})}),(0,x.jsxs)("div",{className:"fcnc-run-copy",children:[(0,x.jsx)("strong",{children:Ql(t)}),(0,x.jsxs)("span",{children:[Yd(t),t.available?" · 容差 "+we(t.tolerance,2):""]})]})]}),(0,x.jsx)("div",{className:"fcnc-run-metrics",children:s.map(r=>(0,x.jsxs)("div",{className:"fcnc-metric",children:[(0,x.jsx)("span",{children:r.label}),(0,x.jsx)("strong",{children:r.value})]},r.label))})]})}function Hn({title:i,meta:t,children:e,className:n}){return(0,x.jsxs)("section",{className:"fcnc-panel"+(n?" "+n:""),children:[(0,x.jsxs)("div",{className:"fcnc-panel-head",children:[(0,x.jsx)("span",{className:"fcnc-panel-title",children:i}),t?(0,x.jsx)("span",{className:"fcnc-panel-meta",children:t}):null]}),(0,x.jsx)("div",{className:"fcnc-panel-body",children:e})]})}function zr({icon:i="info",title:t,description:e}){return(0,x.jsxs)("div",{className:"fcnc-empty",children:[(0,x.jsx)("div",{className:"fcnc-empty-icon",children:(0,x.jsx)(te,{name:i,size:15})}),(0,x.jsx)("strong",{children:t}),(0,x.jsx)("span",{children:e})]})}function pi({label:i,value:t,mono:e}){return(0,x.jsxs)("dl",{className:"fcnc-info-cell",children:[(0,x.jsx)("dt",{children:i}),(0,x.jsx)("dd",{className:e?"is-mono":"",title:typeof t=="string"?t:void 0,children:t})]})}function Jv({job:i}){let t=i.compare,e=t.summary,n=i.stock,s=[{label:"对比方式",value:t.available?t.mode:"无图纸参考"},{label:"容差",value:we(t.tolerance,2)},{label:"对比面积",value:Jt(e?e.comparedArea:NaN,0)+" mm²"},{label:"超差面积",value:Jt(e?e.outOfToleranceArea:NaN,1)+" mm²"},{label:"超差占比",value:Jt(e?e.outOfTolerancePercent:NaN,2)+" %"},{label:"最大残料",value:we(e?e.maxResidual:NaN,2)},{label:"最大过切",value:we(e?e.maxOvercut:NaN,2)},{label:"均方根偏差",value:we(e?e.rms:NaN,3)},{label:"平均绝对偏差",value:we(e?e.meanAbs:NaN,3)},{label:"残料体积",value:Jt(e?e.residualVolume:NaN,1)+" mm³"},{label:"过切体积",value:Jt(e?e.overcutVolume:NaN,1)+" mm³"},{label:"对比轮廓 / 孔位",value:(t.profiles.length||0)+" / "+(t.holes.length||0)}];return(0,x.jsxs)("div",{className:"fcnc-content",children:[(0,x.jsx)(Zv,{job:i}),(0,x.jsxs)(Hn,{title:"关键指标",meta:"预计时长 "+es(i.stats.durationSec),children:[(0,x.jsxs)("div",{className:"fcnc-info-grid",children:[(0,x.jsx)(pi,{label:"切削长度",value:we(i.stats.cuttingMm,0)}),(0,x.jsx)(pi,{label:"快移长度",value:we(i.stats.rapidMm,0)}),(0,x.jsx)(pi,{label:"去除体积",value:fc(i.result.removedVolume)}),(0,x.jsx)(pi,{label:"剩余体积",value:fc(i.result.remainingVolume)}),(0,x.jsx)(pi,{label:"工序 / 刀路点",value:i.stats.operationCount+" 道 / "+i.stats.moves}),(0,x.jsx)(pi,{label:"刀具 / 换刀",value:i.stats.toolCount+" 把 / "+i.stats.toolChanges+" 次"}),(0,x.jsx)(pi,{label:"刀路总长",value:we(i.pathLength,0)}),(0,x.jsx)(pi,{label:"毛坯",value:Jt(n.x,0)+" × "+Jt(n.y,0)+" × "+Jt(n.z,1)+" mm"})]}),(0,x.jsx)("div",{className:"fcnc-kv",children:s.map(r=>(0,x.jsxs)("div",{className:"fcnc-kv-row",children:[(0,x.jsx)("span",{className:"fcnc-kv-key",children:r.label}),(0,x.jsx)("span",{className:"fcnc-kv-value",children:r.value})]},r.label))})]}),(0,x.jsx)(Hn,{title:"任务与程序",meta:i.brand?i.brand.label:"—",children:(0,x.jsxs)("div",{className:"fcnc-kv",children:[(0,x.jsxs)("div",{className:"fcnc-kv-row",children:[(0,x.jsx)("span",{className:"fcnc-kv-key",children:"作业来源"}),(0,x.jsx)("span",{className:"fcnc-kv-value",children:Kl[i.source.kind]||"报告作业"})]}),(0,x.jsxs)("div",{className:"fcnc-kv-row",children:[(0,x.jsx)("span",{className:"fcnc-kv-key",children:"来源文件"}),(0,x.jsx)("span",{className:"fcnc-kv-value is-mono",children:i.source.drawing||"—"})]}),(0,x.jsxs)("div",{className:"fcnc-kv-row",children:[(0,x.jsx)("span",{className:"fcnc-kv-key",children:"格式 / 单位"}),(0,x.jsx)("span",{className:"fcnc-kv-value",children:(i.source.format||"—")+" / "+(i.source.units||"mm")})]}),(0,x.jsxs)("div",{className:"fcnc-kv-row",children:[(0,x.jsx)("span",{className:"fcnc-kv-key",children:"主程序品牌"}),(0,x.jsx)("span",{className:"fcnc-kv-value",children:i.brand?i.brand.label:"—"})]}),(0,x.jsxs)("div",{className:"fcnc-kv-row",children:[(0,x.jsx)("span",{className:"fcnc-kv-key",children:"程序文件"}),(0,x.jsx)("span",{className:"fcnc-kv-value is-mono",children:i.program.file||"—"})]}),(0,x.jsxs)("div",{className:"fcnc-kv-row",children:[(0,x.jsx)("span",{className:"fcnc-kv-key",children:"工件坐标"}),(0,x.jsxs)("span",{className:"fcnc-kv-value",children:[i.setup.workOffset," · ",i.setup.datum]})]}),(0,x.jsxs)("div",{className:"fcnc-kv-row",children:[(0,x.jsx)("span",{className:"fcnc-kv-key",children:"材料 / 余量"}),(0,x.jsxs)("span",{className:"fcnc-kv-value",children:[n.material," / ",we(n.margin,0)]})]}),(0,x.jsxs)("div",{className:"fcnc-kv-row",children:[(0,x.jsx)("span",{className:"fcnc-kv-key",children:"生成时间"}),(0,x.jsx)("span",{className:"fcnc-kv-value is-mono",children:Jl(i.generatedAt)})]})]})}),(0,x.jsxs)(Hn,{title:"工序与刀具",meta:i.ops.length+" 道 / "+i.tools.length+" 把",children:[i.ops.length?(0,x.jsx)("div",{className:"fcnc-table-wrap",children:(0,x.jsxs)("table",{className:"fcnc-table",children:[(0,x.jsx)("thead",{children:(0,x.jsxs)("tr",{children:[(0,x.jsx)("th",{scope:"col",children:"序号"}),(0,x.jsx)("th",{scope:"col",children:"工序"}),(0,x.jsx)("th",{scope:"col",children:"类型"}),(0,x.jsx)("th",{scope:"col",children:"刀具"}),(0,x.jsx)("th",{scope:"col",className:"is-num",children:"刀路"}),(0,x.jsx)("th",{scope:"col",className:"is-num",children:"占比"})]})}),(0,x.jsx)("tbody",{children:i.ops.map(r=>(0,x.jsxs)("tr",{children:[(0,x.jsxs)("th",{scope:"row",children:[(0,x.jsx)("span",{className:"fcnc-table-dot",style:{background:th(r)}}),String(r.index).padStart(2,"0")]}),(0,x.jsx)("td",{children:r.label}),(0,x.jsx)("td",{children:Lv[r.kind]||r.kind}),(0,x.jsx)("td",{children:r.toolName}),(0,x.jsx)("td",{className:"is-num",children:r.kind==="drill"?r.holes+" 孔":we(r.pathMm,0)}),(0,x.jsxs)("td",{className:"is-num",children:[Jt(r.startFraction*100,0),"%"]})]},r.order))})]})}):(0,x.jsx)(zr,{icon:"route",title:"没有工序记录",description:"作业 JSON 未提供工序摘要，可能是不完整的报告。"}),i.tools.length?(0,x.jsx)("div",{className:"fcnc-tool-list",children:i.tools.map(r=>(0,x.jsxs)("div",{className:"fcnc-tool-row",children:[(0,x.jsx)("span",{className:"fcnc-tool-icon",children:(0,x.jsx)(zd,{type:r.type,size:16})}),(0,x.jsxs)("span",{className:"fcnc-tool-name",children:[r.id," · ",r.name]}),(0,x.jsxs)("span",{className:"fcnc-tool-spec",children:[Dv[r.type]||r.type," · Ø",Jt(r.diameter,1),r.cornerRadius>0?" · R"+Jt(r.cornerRadius,1):""," · ",r.flutes," 刃 · S",Jt(r.rpm,0)," · F",Jt(r.feed,0)]})]},r.id))}):null,i.drills.length?(0,x.jsx)("div",{className:"fcnc-kv",children:i.drills.slice(0,16).map((r,a)=>(0,x.jsxs)("div",{className:"fcnc-kv-row",children:[(0,x.jsxs)("span",{className:"fcnc-kv-key",children:["孔 ",a+1]}),(0,x.jsxs)("span",{className:"fcnc-kv-value is-mono",children:["X ",lc(r.x,2)," · Y ",lc(r.y,2)," · Ø",Jt(r.r*2,1)," · 深 ",Jt(r.depth,1)]})]},a))}):null]}),(0,x.jsxs)(Hn,{title:"孔位对比",meta:t.available?t.holes.length+" 孔 · 容差 "+we(t.tolerance,2):"无图纸参考",children:[t.available&&t.holes.length?(0,x.jsx)("div",{className:"fcnc-table-wrap",children:(0,x.jsxs)("table",{className:"fcnc-table",children:[(0,x.jsx)("thead",{children:(0,x.jsxs)("tr",{children:[(0,x.jsx)("th",{scope:"col",children:"孔位"}),(0,x.jsx)("th",{scope:"col",className:"is-num",children:"图纸 Ø"}),(0,x.jsx)("th",{scope:"col",className:"is-num",children:"实测 Ø"}),(0,x.jsx)("th",{scope:"col",className:"is-num",children:"Ø 偏差"}),(0,x.jsx)("th",{scope:"col",className:"is-num",children:"位置偏差"}),(0,x.jsx)("th",{scope:"col",className:"is-num",children:"深度偏差"}),(0,x.jsx)("th",{scope:"col",children:"状态"})]})}),(0,x.jsx)("tbody",{children:t.holes.map(r=>(0,x.jsxs)("tr",{children:[(0,x.jsx)("th",{scope:"row",children:r.id}),(0,x.jsx)("td",{className:"is-num",children:Jt(r.targetDiameter,2)}),(0,x.jsx)("td",{className:"is-num",children:Jt(r.actualDiameter,2)}),(0,x.jsx)("td",{className:"is-num"+(Math.abs(r.diameterDeviation)>t.tolerance?" is-warn":""),children:lc(r.diameterDeviation,2)}),(0,x.jsx)("td",{className:"is-num"+(r.positionDeviation>t.tolerance?" is-warn":""),children:Jt(r.positionDeviation,2)}),(0,x.jsx)("td",{className:"is-num"+(Math.abs(r.depthDeviation)>t.tolerance?" is-warn":""),children:lc(r.depthDeviation,2)}),(0,x.jsx)("td",{children:(0,x.jsxs)("span",{className:"fcnc-status is-"+r.status,children:[(0,x.jsx)("span",{className:"fcnc-status-dot"}),Vd[r.status]||r.status]})})]},r.id))})]})}):(0,x.jsx)(zr,{icon:"target",title:t.available?"未检测到孔位":"没有图纸参考",description:t.available?"图纸与结果里都没有可识别的圆孔。":"本次作业未提供 DXF / SVG / STL 图纸，只做刀路与成型检查。"}),t.available&&t.holes.length?(0,x.jsx)("p",{className:"fcnc-panel-note",children:"长度单位 mm；实测值由结果高度场反测，受网格量化误差影响。"}):null]}),t.profiles.length?(0,x.jsx)(Hn,{title:"轮廓偏差",meta:t.profiles.length+" 条",children:(0,x.jsx)("div",{className:"fcnc-profile-list",children:t.profiles.map(r=>(0,x.jsxs)("div",{className:"fcnc-profile",children:[(0,x.jsxs)("span",{className:"fcnc-status is-"+r.status,children:[(0,x.jsx)("span",{className:"fcnc-status-dot"}),Vd[r.status]||r.status]}),(0,x.jsx)("strong",{children:r.label}),(0,x.jsxs)("span",{children:["最大偏差 ",we(r.maxDeviation,2)," · RMS ",we(r.rms,3)]}),(0,x.jsxs)("span",{children:["失配面积 ",Jt(r.mismatchArea,1)," mm²"]})]},r.id||r.label))})}):null,(0,x.jsx)(Hn,{title:"仿真说明",meta:i.warnings.length+i.limits.length+t.notes.length+" 条",children:(0,x.jsxs)("ul",{className:"fcnc-list",children:[t.notes.map((r,a)=>(0,x.jsx)("li",{children:r},"note-"+a)),i.warnings.map((r,a)=>(0,x.jsx)("li",{children:r},"warn-"+a)),i.limits.map((r,a)=>(0,x.jsx)("li",{className:"is-info",children:r},"limit-"+a)),!t.notes.length&&!i.warnings.length&&!i.limits.length?(0,x.jsx)("li",{children:"报告没有额外说明。"}):null]})})]})}function Kv({job:i}){let t=i.brands.length?i.brands:i.brand?[{id:i.brand.id,label:i.brand.label,file:i.program.file,lines:i.program.lines}]:[],e=i.program.brand||(i.brand?i.brand.id:""),[n,s]=(0,vt.useState)(e);(0,vt.useEffect)(()=>{s(e)},[i,e]);let r=i.program,a=(0,vt.useMemo)(()=>r.text?r.text.replace(/\r\n/g,`
`).split(`
`):[],[r.text]),o=a.slice(0,Zl),c=t.find(h=>h.id===n)||{id:e,label:r.label||e,file:r.file,lines:r.lines},l=n!==e;return r.text?(0,x.jsxs)("div",{className:"fcnc-content",children:[(0,x.jsxs)("div",{className:"fcnc-toolbar",children:[(0,x.jsxs)("span",{className:"fcnc-toolbar-title",children:[(0,x.jsx)(te,{name:"file",size:12}),"主程序"]}),t.length>1?(0,x.jsxs)("label",{className:"fcnc-field",children:[(0,x.jsx)("span",{className:"fcnc-field-label",children:"品牌"}),(0,x.jsx)("select",{className:"fcnc-select",value:n,onChange:h=>s(h.target.value),"aria-label":"程序品牌",children:t.map(h=>(0,x.jsx)("option",{value:h.id,children:h.label||h.id},h.id))})]}):(0,x.jsx)("span",{className:"fcnc-toolbar-meta",children:i.brand?i.brand.label:"ISO"}),(0,x.jsx)("span",{className:"fcnc-toolbar-meta is-mono",children:c.file||r.file||"—"}),(0,x.jsxs)("span",{className:"fcnc-toolbar-meta",children:[c.lines||a.length," 行"]})]}),l?(0,x.jsxs)("div",{className:"fcnc-hint",children:["该品牌程序保存在报告目录的 ",(0,x.jsx)("code",{children:c.file||"programs/"}),"；预览只内联主品牌程序文本，可用同目录文件核对。"]}):null,(0,x.jsxs)(Hn,{title:"程序文本",meta:a.length+" 行 · "+(i.brand?i.brand.family.toUpperCase():"ISO"),children:[(0,x.jsx)("div",{className:"fcnc-code",role:"region","aria-label":"主程序文本",children:o.map((h,u)=>(0,x.jsxs)("div",{className:"fcnc-code-row",children:[(0,x.jsx)("span",{className:"fcnc-code-num",children:u+1}),(0,x.jsx)("code",{className:"fcnc-code-text",children:Hv(h)})]},u))}),a.length>Zl?(0,x.jsxs)("p",{className:"fcnc-panel-note",children:["程序较长，只展示前 ",Zl," 行；完整文本见报告目录下的程序文件。"]}):null]})]}):(0,x.jsx)("div",{className:"fcnc-content",children:(0,x.jsx)(Hn,{title:"主程序",meta:"未内联",children:(0,x.jsx)(zr,{icon:"file",title:"没有程序正文",description:"作业 JSON 未附带主程序文本；可从报告目录 programs/ 下查看对应品牌程序。"})})})}function $v({job:i}){let t=i.inspection,e=t.items,n={error:e.filter(s=>s.severity==="error").length,warning:e.filter(s=>s.severity==="warning").length,info:e.filter(s=>s.severity==="info").length};return(0,x.jsxs)("div",{className:"fcnc-content",children:[(0,x.jsxs)("div",{className:"fcnc-statbar",children:[(0,x.jsxs)("div",{className:"fcnc-stat is-error"+(n.error?" is-on":""),children:[(0,x.jsx)("span",{children:"错误"}),(0,x.jsx)("strong",{children:t.errors||n.error})]}),(0,x.jsxs)("div",{className:"fcnc-stat is-warn"+(n.warning?" is-on":""),children:[(0,x.jsx)("span",{children:"警告"}),(0,x.jsx)("strong",{children:t.warnings||n.warning})]}),(0,x.jsxs)("div",{className:"fcnc-stat",children:[(0,x.jsx)("span",{children:"提示"}),(0,x.jsx)("strong",{children:n.info})]}),(0,x.jsxs)("div",{className:"fcnc-stat",children:[(0,x.jsx)("span",{children:"产物"}),(0,x.jsx)("strong",{children:i.artifacts.length})]})]}),(0,x.jsx)(Hn,{title:"程序检查",meta:e.length?n.error+" 错误 · "+n.warning+" 警告":"未发现问题",children:e.length?(0,x.jsx)("div",{className:"fcnc-diagnostic-list",children:e.map((s,r)=>(0,x.jsxs)("div",{className:"fcnc-diagnostic is-"+s.severity,children:[(0,x.jsx)("span",{className:"fcnc-diagnostic-icon",children:(0,x.jsx)(te,{name:s.severity==="error"?"alert":s.severity==="warning"?"warning":"info",size:11})}),(0,x.jsxs)("div",{className:"fcnc-diagnostic-main",children:[(0,x.jsxs)("div",{className:"fcnc-diagnostic-line",children:[(0,x.jsx)("span",{className:"fcnc-diagnostic-sev",children:Uv[s.severity]||s.severity}),s.code?(0,x.jsx)("span",{className:"fcnc-diagnostic-code",children:s.code}):null,s.line!==null&&s.line!==void 0?(0,x.jsxs)("span",{className:"fcnc-diagnostic-lineno",children:["L",s.line]}):null]}),(0,x.jsx)("div",{className:"fcnc-diagnostic-msg",children:s.message||"—"})]})]},r))}):(0,x.jsx)(zr,{icon:"check",title:"未发现程序问题",description:"程序结构、主轴与进给、刀路范围等静态检查通过。"})}),i.warnings.length||i.limits.length?(0,x.jsx)(Hn,{title:"报告提醒",meta:i.warnings.length+i.limits.length+" 条",children:(0,x.jsxs)("ul",{className:"fcnc-list",children:[i.warnings.map((s,r)=>(0,x.jsx)("li",{children:s},"warn-"+r)),i.limits.map((s,r)=>(0,x.jsx)("li",{className:"is-info",children:s},"limit-"+r))]})}):null,(0,x.jsx)(Hn,{title:"产物清单",meta:i.artifacts.length+" 项",children:i.artifacts.length?(0,x.jsx)("div",{className:"fcnc-artifact-list",children:i.artifacts.map(s=>(0,x.jsxs)("div",{className:"fcnc-artifact",children:[(0,x.jsx)("span",{className:"fcnc-artifact-icon",children:(0,x.jsx)(te,{name:"file",size:12})}),(0,x.jsx)("span",{className:"fcnc-artifact-name",children:$l[s.key]||s.key}),(0,x.jsx)("code",{className:"fcnc-artifact-path",children:s.path}),(0,x.jsx)("span",{className:"fcnc-artifact-full",title:pc(i,s.path),children:pc(i,s.path)})]},s.key))}):(0,x.jsx)(zr,{icon:"stack",title:"没有产物记录",description:"作业 JSON 未列出报告产物；重新生成报告时会写入 artifacts 清单。"})})]})}function jv({job:i}){let t=i.stock,e=i.compare,n=i.process==="turning",s=n&&t.turning?"Ø"+Jt(t.turning.radius*2,1)+" × "+Jt(t.turning.length,1)+" mm":Jt(t.x,0)+" × "+Jt(t.y,0)+" × "+Jt(t.z,1)+" mm",r=n?"回转体车削加工报告":"三轴钻铣加工报告",a=[{label:"作业来源",value:Kl[i.source.kind]||"报告作业"},{label:"来源文件",value:i.source.drawing?qd(i.source.drawing):"—"},{label:"主程序品牌",value:i.brand?i.brand.label:"—"},{label:"毛坯",value:s},{label:"工件坐标",value:i.setup.workOffset+" · "+i.setup.datum},{label:"生成时间",value:Jl(i.generatedAt)},{label:"对比方式",value:e.available?e.mode:"无图纸参考"},{label:"报告目录",value:Zd(i)+"/"}];return(0,x.jsxs)("div",{className:"fcnc-content",children:[(0,x.jsxs)("div",{className:"fcnc-info-hero",children:[(0,x.jsx)("span",{className:"fcnc-info-hero-icon",children:(0,x.jsx)(te,{name:"cpu",size:15})}),(0,x.jsxs)("div",{className:"fcnc-info-hero-main",children:[(0,x.jsx)("div",{className:"fcnc-info-hero-title",children:i.name}),(0,x.jsxs)("div",{className:"fcnc-info-hero-sub",children:[i.brand?i.brand.label+" · ":"",r," · ",Jl(i.generatedAt)]})]})]}),(0,x.jsx)("div",{className:"fcnc-info-grid",children:a.map(o=>(0,x.jsx)(pi,{label:o.label,value:o.value,mono:o.label==="来源文件"||o.label==="报告目录"},o.label))}),(0,x.jsxs)("section",{className:"fcnc-info-section",children:[(0,x.jsx)("div",{className:"fcnc-info-section-title",children:"对比口径"}),n?(0,x.jsx)("p",{className:"fcnc-info-p",children:"车削回转体以 (r,z) 轮廓扫掠成实体网格，3D 视图直接呈现加工后外形；本版不重建目标轮廓、不做体素级偏差对比，尺寸核对以图纸标注为准。"}):(0,x.jsxs)("p",{className:"fcnc-info-p",children:["以作业 JSON 内联的目标高度场为基准，对比结果高度场：2D 图纸按外轮廓、内轮廓、型腔与孔位重建目标；3D 目标直接使用目标网格。 偏差只统计目标域内有效格，容差 ",we(e.tolerance,2),"；孔位直径与位置由结果网格反测，存在网格量化误差。"]})]}),(0,x.jsxs)("section",{className:"fcnc-info-section",children:[(0,x.jsx)("div",{className:"fcnc-info-section-title",children:"渲染与读数口径"}),(0,x.jsxs)("ul",{className:"fcnc-list",children:[n?(0,x.jsx)("li",{children:"3D 视图把 (r,z) 轴对称轮廓按角度扫掠为回转体；毛坯线框显示原始棒料，主轴参考线用于核对装夹方向。"}):(0,x.jsx)("li",{children:"2D 对比按图纸点集绘制虚线目标轮廓与真圆孔位；偏差色层用结果/目标高度场的像素级双线性采样，只在零件域内着色，成型边界经 Chaikin 平滑。"}),n?(0,x.jsx)("li",{children:"本版车削通道不生成刀路播放，工序顺序见报告页；热处理等后道不在几何仿真范围内。"}):(0,x.jsx)("li",{children:"3D 成品视图用图纸外轮廓多边形裁剪结果面并生成光滑侧壁，外缘与图纸一致；孔与型腔侧壁仍是 Z 向高度场近似，网格阶梯不体现在外轮廓上。"}),n?null:(0,x.jsx)("li",{children:"2D 支持滚轮缩放、拖拽平移、双击复位，缩放后重新采样；断屑/表面粗糙度不参与几何对比。"})]})]}),(0,x.jsxs)("section",{className:"fcnc-info-section",children:[(0,x.jsx)("div",{className:"fcnc-info-section-title",children:"边界与假设"}),(0,x.jsxs)("ul",{className:"fcnc-list is-info",children:[i.limits.map((o,c)=>(0,x.jsx)("li",{children:o},"limit-"+c)),i.warnings.map((o,c)=>(0,x.jsx)("li",{children:o},"warn-"+c)),!i.limits.length&&!i.warnings.length?(0,x.jsx)("li",{children:"报告没有额外边界说明。"}):null]})]}),(0,x.jsxs)("section",{className:"fcnc-info-section",children:[(0,x.jsx)("div",{className:"fcnc-info-section-title",children:"产物说明"}),(0,x.jsx)("ul",{className:"fcnc-list",children:i.artifacts.length?i.artifacts.map(o=>(0,x.jsxs)("li",{children:[$l[o.key]||o.key,"：",(0,x.jsx)("code",{children:pc(i,o.path)})]},o.key)):(0,x.jsx)("li",{children:"作业没有产物记录。"})})]}),(0,x.jsxs)("section",{className:"fcnc-info-section",children:[(0,x.jsx)("div",{className:"fcnc-info-section-title",children:"数据类型"}),(0,x.jsxs)("p",{className:"fcnc-info-p",children:[".cnc 是报告作业 JSON（schema cnc-report/2），预览只读取其中的刀路、网格与对比数据，不解析 G 代码、不连接机床； 需要更新结果时让 Agent 重新运行 ",(0,x.jsx)("code",{children:"cnc_program_generate"})," 或 ",(0,x.jsx)("code",{children:"cnc_program_report"}),"。"]})]})]})}function Wd({layout:i,title:t,meta:e,children:n,rootRef:s}){return(0,x.jsxs)("div",{className:"fcnc-root",ref:s,"data-layout":i,children:[(0,x.jsxs)("div",{className:"fcnc-head",children:[(0,x.jsx)("div",{className:"fcnc-emblem",children:(0,x.jsx)(te,{name:"cpu",size:16})}),(0,x.jsxs)("div",{className:"fcnc-head-main",children:[(0,x.jsx)("div",{className:"fcnc-title-row",children:(0,x.jsx)("h1",{className:"fcnc-name",children:t})}),(0,x.jsx)("div",{className:"fcnc-meta",children:e})]})]}),(0,x.jsx)("div",{className:"fcnc-stage",children:(0,x.jsx)("div",{className:"fcnc-main",children:(0,x.jsx)("div",{className:"fcnc-content",children:n})})})]})}function Xd({tab:i,section:t,onSection:e,measureMode:n,onToggleMeasure:s,onClearMeasure:r,measurement:a,compareVisible:o,tolerance:c,supportSection:l=!0,machinedSurface:h=!1,onToggleMachined:u=()=>{},supportMachined:f=!0}){let[d,m]=(0,vt.useState)(!1),_=i==="3d",g=_&&l,p=!!a;return(0,x.jsxs)("div",{className:"fcnc-tools"+(d?" is-open":""),role:"toolbar","aria-label":_?"3D 视图工具":"2D 视图工具",children:[(0,x.jsxs)("div",{className:"fcnc-tools-row",children:[g?(0,x.jsxs)("button",{type:"button",className:"fcnc-tool"+(t.enabled?" is-active":""),onClick:()=>{e({...t,enabled:!t.enabled}),m(!t.enabled)},title:"沿 X/Y/Z 剖切零件",children:[(0,x.jsx)(te,{name:"layers",size:12}),(0,x.jsx)("span",{children:"剖切"})]}):null,(0,x.jsxs)("button",{type:"button",className:"fcnc-tool"+(n?" is-active":""),onClick:s,title:"点击两点测量距离（mm）",children:[(0,x.jsx)(te,{name:"ruler",size:12}),(0,x.jsx)("span",{children:"测量"})]}),_&&f?(0,x.jsxs)("button",{type:"button",className:"fcnc-tool"+(h?" is-active":""),onClick:u,title:h?"当前按仿真结果高度显示真实成型面；点击切回名义实体 + 全量残料":"当前显示名义实体 + 全量残料；点击切换到真实成型面","aria-pressed":h,children:[(0,x.jsx)(te,{name:"top",size:12}),(0,x.jsx)("span",{children:"真实面"})]}):null,p?(0,x.jsxs)("button",{type:"button",className:"fcnc-tool",onClick:r,title:"清除测量",children:[(0,x.jsx)(te,{name:"close",size:12}),(0,x.jsx)("span",{children:"清除"})]}):null,g?(0,x.jsx)("button",{type:"button",className:"fcnc-tool"+(d?" is-active":""),onClick:()=>m(y=>!y),title:"剖切参数","aria-expanded":d,children:(0,x.jsx)(te,{name:"gauge",size:12})}):null]}),p?(0,x.jsxs)("div",{className:"fcnc-tools-readout",children:[(0,x.jsxs)("strong",{children:[Jt(a.distance,2)," mm"]}),(0,x.jsxs)("span",{children:["ΔX ",Jt(a.dx,2)," · ΔY ",Jt(a.dy,2),_?" · ΔZ "+Jt(a.dz,2):""]})]}):null,g&&d?(0,x.jsxs)("div",{className:"fcnc-tools-panel",children:[(0,x.jsx)("div",{className:"fcnc-tools-axes",role:"group","aria-label":"剖切轴",children:["x","y","z"].map(y=>(0,x.jsx)("button",{type:"button",className:"fcnc-tools-axis"+(t.axis===y?" is-active":""),onClick:()=>e({...t,axis:y,enabled:!0}),children:y.toUpperCase()},y))}),(0,x.jsxs)("label",{className:"fcnc-tools-slider",children:[(0,x.jsx)("span",{children:"位置"}),(0,x.jsx)("input",{type:"range",min:"0",max:"1",step:"0.01",value:t.position,onChange:y=>e({...t,position:Number(y.target.value),enabled:!0})}),(0,x.jsxs)("span",{className:"tabular",children:[Math.round(t.position*100),"%"]})]}),(0,x.jsx)("div",{className:"fcnc-tools-note",children:"剖切只切零件与毛坯，刀路保持可见；封盖由实体模板生成。"})]}):null,o?(0,x.jsxs)("div",{className:"fcnc-tools-legend","aria-label":"偏差图例",children:[(0,x.jsxs)("span",{children:[(0,x.jsx)("i",{style:{background:"#df9a3c"}}),"残料 > ",Jt(c,2)," mm"]}),(0,x.jsxs)("span",{children:[(0,x.jsx)("i",{style:{background:"#cf574a"}}),"过切 > ",Jt(c,2)," mm"]})]}):null]})}function eh({document:i,context:t}){let e=typeof i?.content=="string"?i.content:"",n=i?.path||"",s=(0,vt.useRef)(null),r=(0,vt.useRef)(null),a=Bv(s),o=a>=Cv?"wide":a>0&&a<Pv?"compact":"regular",[c,l]=(0,vt.useState)(0),h=(0,vt.useMemo)(()=>{try{return{job:Ah(e)}}catch(B){return{error:B instanceof Sn?B:new Sn(B instanceof Error?B.message:String(B))}}},[e,c]),u=h.job||null,[f,d]=(0,vt.useState)(()=>Gd()),[m,_]=(0,vt.useState)("3d"),[g,p]=(0,vt.useState)("iso"),[y,A]=(0,vt.useState)(!0),[w,E]=(0,vt.useState)(!1),[T,v]=(0,vt.useState)(!0),[M,D]=(0,vt.useState)(!0),[C,I]=(0,vt.useState)(!0),[L,H]=(0,vt.useState)(1),[P,V]=(0,vt.useState)(!1),[G,F]=(0,vt.useState)(1),[Y,z]=(0,vt.useState)(null),[Z,j]=(0,vt.useState)(100),[ut,Et]=(0,vt.useState)(!1),[K,ot]=(0,vt.useState)(""),[_t,Ct]=(0,vt.useState)({enabled:!1,axis:"x",position:.5}),[dt,Mt]=(0,vt.useState)(!1),[kt,St]=(0,vt.useState)(!1),[Bt,ee]=(0,vt.useState)(null),[qt,Ee]=(0,vt.useState)(null),[ve,Xe]=(0,vt.useState)(!0),_e=(0,vt.useRef)(null),Mn=(0,vt.useRef)(null),Ae=(0,vt.useRef)(null),Kt=(0,vt.useRef)(null),ae=(0,vt.useRef)(null),an=(0,vt.useRef)(0),k=(0,vt.useRef)(1),on=(0,vt.useRef)("3d"),ie=(0,vt.useCallback)(B=>{let $=Math.min(1,Math.max(0,B));k.current=$,Kt.current?.setProgress($),on.current==="2d"&&ae.current?.setProgress($)},[]),ye=(0,vt.useMemo)(()=>typeof window>"u"||!window.matchMedia?!1:window.matchMedia("(prefers-reduced-motion: reduce)").matches,[]),ft=f?Ov:Fv,Pe=!!(u&&u.compare&&u.compare.available),Nt=!!(u&&u.compare&&u.compare.available&&u.compare.verdict!=="pass"),zt=!!(u&&u.segments.length),R=u?Math.max(1,dc(u.stats.durationSec,60)):1;(0,vt.useEffect)(()=>{u&&(_("3d"),p("iso"),A(!0),E(Nt),v(!!u.target),D(!0),H(1),V(!1),F(1),z(null),j(100),Et(!1),ot(""),Ct({enabled:!1,axis:"x",position:.5}),Mt(!1),St(!1),ee(null),Ee(null),Xe(!0))},[u]),(0,vt.useEffect)(()=>{let B=typeof document<"u"?document.documentElement:null;if(!B||typeof MutationObserver>"u")return;let $=new MutationObserver(()=>d(Gd()));return $.observe(B,{attributes:!0,attributeFilter:["class","data-theme","style"]}),()=>$.disconnect()},[]),(0,vt.useEffect)(()=>{let B=_e.current;if(!u||!B)return;let $=null;Et(!1),ot("");try{$=new ac(B,u,ft,{reduceMotion:ye,onMeasure:ee}),Kt.current=$,$.setCompareMode(Nt),$.setProgress(1),Et(!0)}catch(st){ot(st instanceof Error?st.message:String(st)),Et(!0)}return()=>{Kt.current=null,$&&$.dispose()}},[u,c]),(0,vt.useEffect)(()=>{let B=Ae.current;if(!u||!B||u.process==="turning")return;let $=null;try{$=new cc(B,u,ft,{showToolpath:!0,showTarget:!!u.target,showCompare:Nt,onViewChange:st=>j(st.percent),onMeasure:Ee}),ae.current=$}catch(st){ot(st instanceof Error?st.message:String(st))}return()=>{ae.current=null,$&&$.dispose()}},[u,c]),(0,vt.useEffect)(()=>{Kt.current?.setTheme(ft)},[ft]),(0,vt.useEffect)(()=>{ae.current?.setTheme(ft)},[ft]),(0,vt.useEffect)(()=>{Kt.current?.setPathsVisible(y)},[y]),(0,vt.useEffect)(()=>{Kt.current?.setTargetVisible(T)},[T]),(0,vt.useEffect)(()=>{Kt.current?.setFixtureVisible(C)},[C]),(0,vt.useEffect)(()=>{Kt.current?.setCompareMode(w)},[w]),(0,vt.useEffect)(()=>{Kt.current?.setFinalView(M)},[M]),(0,vt.useEffect)(()=>{on.current=m},[m]),(0,vt.useEffect)(()=>{k.current=L,P||Kt.current?.setProgress(L)},[L,P]),(0,vt.useEffect)(()=>{m!=="2d"||P||ae.current?.setProgress(L)},[m,L,P]),(0,vt.useEffect)(()=>{Kt.current?.setActiveOp(Y)},[Y]),(0,vt.useEffect)(()=>{ae.current?.setOptions({showToolpath:y,showTarget:T,showCompare:w})},[y,T,w]),(0,vt.useEffect)(()=>{ae.current?.setActiveOp(Y)},[Y]),(0,vt.useEffect)(()=>{Kt.current?.setSection(_t)},[_t]),(0,vt.useEffect)(()=>{Kt.current?.setMachinedSurface(ve)},[ve]),(0,vt.useEffect)(()=>{Kt.current?.setMeasureMode(dt),dt||Kt.current?.clearMeasure()},[dt]),(0,vt.useEffect)(()=>{ae.current?.setMeasureMode(kt),kt||ae.current?.clearMeasure()},[kt]),(0,vt.useEffect)(()=>{m==="3d"&&g&&Kt.current?.setView(g),m==="2d"&&(ae.current?.resize(),ae.current?.setProgress(k.current))},[m,g]),(0,vt.useEffect)(()=>{r.current&&(r.current.scrollTop=0)},[m]),(0,vt.useEffect)(()=>{if(!P||!u)return;let B=performance.now(),$=an.current,st=0,ct=0,Pt=Gt=>{let at=Math.min(1,$+(Gt-B)/1e3/R*G);if(ie(at),(Gt-ct>=90||at>=1)&&(ct=Gt,H(at)),at>=1){V(!1);return}st=requestAnimationFrame(Pt)};return st=requestAnimationFrame(Pt),()=>cancelAnimationFrame(st)},[P,u,G,R,ie]);let b=(0,vt.useCallback)(B=>{let $=Math.min(1,Math.max(0,B));V(!1),ie($),H($)},[ie]),W=(0,vt.useCallback)(()=>{if(!u||!zt)return;if(P){V(!1);return}let B=L>=.999?0:L;an.current=B,ie(B),z(null),H(B),V(!0)},[u,zt,P,L,ie]),rt=(0,vt.useCallback)(()=>{V(!1),ie(0),H(0),z(null)},[ie]),it=(0,vt.useMemo)(()=>{if(!u||!u.ops.length)return null;if(L>=1)return u.ops[u.ops.length-1];let B=u.ops[0];for(let $ of u.ops){if($.startFraction>L+1e-6)break;if(B=$,L<=$.endFraction+1e-6)return $}return B},[u,L]),lt=(0,vt.useCallback)(B=>{B&&(V(!1),z(B.order),H(Math.min(1,Math.max(1e-4,B.startFraction))),_($=>$==="report"||$==="checks"||$==="info"?"3d":$))},[]),pt=(0,vt.useCallback)(B=>{if(!u||!u.ops.length)return;let $=it?u.ops.findIndex(ct=>ct.order===it.order):0,st=u.ops[Math.min(u.ops.length-1,Math.max(0,$+B))];lt(st)},[u,it,lt]),Q=(0,vt.useCallback)(B=>{p(B)},[]);if((0,vt.useEffect)(()=>{if(!u)return;let B=$=>{if(!kv($.target)){if($.code==="Space"){$.preventDefault(),W();return}if($.key==="Escape"){(dt||kt)&&($.preventDefault(),Mt(!1),St(!1),Kt.current?.clearMeasure(),ae.current?.clearMeasure());return}$.key==="ArrowLeft"?($.preventDefault(),V(!1),H(st=>Math.max(0,st-.02))):$.key==="ArrowRight"?($.preventDefault(),V(!1),H(st=>Math.min(1,st+.02))):$.key==="Home"?($.preventDefault(),b(0)):$.key==="End"&&($.preventDefault(),b(1))}};return window.addEventListener("keydown",B),()=>window.removeEventListener("keydown",B)},[u,W,b,dt,kt]),h.error)return(0,x.jsx)(Wd,{layout:o,title:"CNC 加工报告",meta:"报告无法解析",rootRef:s,children:(0,x.jsxs)("div",{className:"fcnc-error",role:"alert",children:[(0,x.jsxs)("div",{className:"fcnc-error-title",children:[(0,x.jsx)(te,{name:"alert",size:14}),(0,x.jsx)("span",{children:"报告无法打开"})]}),(0,x.jsx)("div",{className:"fcnc-hint",children:h.error.message}),h.error.hint?(0,x.jsx)("div",{className:"fcnc-hint",children:h.error.hint}):null,(0,x.jsxs)("div",{className:"fcnc-hint",children:["文件：",(0,x.jsx)("code",{children:zv(n,"未知路径")})]}),(0,x.jsx)("div",{className:"fcnc-error-actions",children:(0,x.jsxs)("button",{type:"button",className:"fcnc-btn is-primary",onClick:()=>l(B=>B+1),children:[(0,x.jsx)(te,{name:"refresh",size:12}),"重新读取"]})})]})});if(!u)return null;if(u.gridStats.validCells===0&&u.process!=="turning")return(0,x.jsx)(Wd,{layout:o,title:u.name,meta:"结果网格为空",rootRef:s,children:(0,x.jsxs)("div",{className:"fcnc-error",role:"alert",children:[(0,x.jsxs)("div",{className:"fcnc-error-title",children:[(0,x.jsx)(te,{name:"info",size:14}),(0,x.jsx)("span",{children:"结果网格为空"})]}),(0,x.jsx)("div",{className:"fcnc-hint",children:"作业 JSON 的 result.field 没有有效高度数据，无法显示成型结果。"}),(0,x.jsx)("div",{className:"fcnc-hint",children:"请重新运行仿真生成报告；若持续出现，请检查仿真网格分辨率与刀具参数。"}),(0,x.jsx)("div",{className:"fcnc-error-actions",children:(0,x.jsxs)("button",{type:"button",className:"fcnc-btn is-primary",onClick:()=>l(B=>B+1),children:[(0,x.jsx)(te,{name:"refresh",size:12}),"重新读取"]})})]})});let et=dc(u.inspection.errors)+dc(u.inspection.warnings),ht=m==="3d"||m==="2d",N=ht,nt=!N;return(0,x.jsxs)("div",{className:"fcnc-root",ref:s,"data-layout":o,children:[(0,x.jsx)(Gv,{job:u}),(0,x.jsx)(Wv,{job:u,playing:P,progress:L,speed:G,preset:g,pathsVisible:y,compareVisible:w,targetVisible:T,finalView:M,fixtureVisible:C,tab:m,onPlay:W,onPrevOp:()=>pt(-1),onNextOp:()=>pt(1),onReset:rt,onPreset:Q,onTogglePaths:()=>A(B=>!B),onToggleCompare:()=>E(B=>!B),onToggleTarget:()=>v(B=>!B),onToggleFinal:()=>D(B=>!B),onToggleFixture:()=>I(B=>!B),onOpenReport:()=>_("report"),zoomPercent:Z,onZoomIn:()=>m==="3d"?Kt.current?.zoomBy(1.4):ae.current?.zoomBy(1.6),onZoomOut:()=>m==="3d"?Kt.current?.zoomBy(1/1.4):ae.current?.zoomBy(1/1.6),onZoomReset:()=>m==="3d"?Kt.current?.resetView():ae.current?.resetView()}),(0,x.jsx)(Xv,{active:m,onChange:_,warnCount:et,process:u.process}),ht&&u.process!=="turning"?(0,x.jsx)(Yv,{job:u,progress:L,speed:G,onSeek:b,onSpeed:F}):null,(0,x.jsx)("div",{className:"fcnc-stage",children:(0,x.jsxs)("div",{className:"fcnc-workspace",children:[(0,x.jsxs)("div",{className:"fcnc-main"+(N?" is-canvas":""),ref:r,children:[(0,x.jsxs)("div",{className:"fcnc-view is-3d"+(m==="3d"?"":" is-hidden"),ref:_e,children:[ut?null:(0,x.jsxs)("div",{className:"fcnc-canvas-loading",role:"status",children:[(0,x.jsx)("span",{className:"fcnc-spinner"}),(0,x.jsx)("span",{children:"正在构建 3D 结果视图…"})]}),(0,x.jsx)(Xd,{tab:"3d",supportSection:u.process!=="turning",section:_t,onSection:Ct,measureMode:dt,onToggleMeasure:()=>{Mt(B=>!B),St(!1),ae.current?.clearMeasure(),Kt.current?.clearMeasure()},onClearMeasure:()=>{Kt.current?.clearMeasure(),ee(null)},measurement:Bt,compareVisible:w,tolerance:u.compare.tolerance,machinedSurface:ve,onToggleMachined:()=>Xe(B=>!B),supportMachined:u.process!=="turning"})]}),(0,x.jsxs)("div",{className:"fcnc-view is-2d"+(m==="2d"?"":" is-hidden"),ref:Mn,children:[(0,x.jsx)("canvas",{ref:Ae,className:"fcnc-canvas2d","aria-label":"2D 俯视对比图"}),(0,x.jsx)(Xd,{tab:"2d",supportSection:!1,section:_t,onSection:Ct,measureMode:kt,onToggleMeasure:()=>{St(B=>!B),Mt(!1),Kt.current?.clearMeasure(),ae.current?.clearMeasure()},onClearMeasure:()=>{ae.current?.clearMeasure(),Ee(null)},measurement:qt,compareVisible:!1,tolerance:u.compare.tolerance})]}),m==="3d"&&K?(0,x.jsx)("div",{className:"fcnc-canvas-error",children:(0,x.jsxs)("div",{className:"fcnc-error",role:"alert",children:[(0,x.jsxs)("div",{className:"fcnc-error-title",children:[(0,x.jsx)(te,{name:"alert",size:14}),(0,x.jsx)("span",{children:"3D 视图不可用"})]}),(0,x.jsx)("div",{className:"fcnc-hint",children:K}),(0,x.jsx)("div",{className:"fcnc-hint",children:"可以切换到「2D 对比」继续查看成型结果与刀路。"}),(0,x.jsxs)("div",{className:"fcnc-error-actions",children:[(0,x.jsx)("button",{type:"button",className:"fcnc-btn is-primary",onClick:()=>_("2d"),children:"查看 2D 对比"}),(0,x.jsx)("button",{type:"button",className:"fcnc-btn",onClick:()=>l(B=>B+1),children:"重试"})]})]})}):null,m==="report"?(0,x.jsx)(Jv,{job:u}):null,m==="program"?(0,x.jsx)(Kv,{job:u}):null,m==="checks"?(0,x.jsx)($v,{job:u}):null,m==="info"?(0,x.jsx)(jv,{job:u}):null]}),o==="wide"?(0,x.jsx)(qv,{job:u,activeOp:Y,onSelectOp:lt}):null]})})]})}var Jd=`/* 根 */
.fcnc-root{
  --fcnc-panel:var(--surface);
  --fcnc-canvas:var(--bg);
  --fcnc-focus:color-mix(in srgb,var(--accent) 46%,transparent);
  display:flex;flex-direction:column;height:100%;min-height:0;
  background:var(--fcnc-canvas);color:var(--ink);
  font-family:var(--font-sans);font-size:13px;line-height:1.5;
  container-type:inline-size;
}
.fcnc-root *{box-sizing:border-box}
.fcnc-root :where(button,select,input){font-family:inherit;font-size:inherit;color:inherit}
.fcnc-root :where(button){background:none;border:0;padding:0;margin:0;cursor:pointer}
.fcnc-root :where(button:disabled){cursor:not-allowed;opacity:.42}
.fcnc-root :focus-visible{outline:none;box-shadow:0 0 0 2px var(--fcnc-focus);border-radius:6px}
.fcnc-root ::selection{background:color-mix(in srgb,var(--accent) 22%,transparent)}
.fcnc-root code{font-family:var(--font-mono)}

/* 顶部作业条 */
.fcnc-head{display:flex;align-items:center;gap:10px;min-height:54px;padding:8px 14px;background:var(--fcnc-panel);border-bottom:1px solid var(--line);flex:0 0 auto}
.fcnc-emblem{display:flex;align-items:center;justify-content:center;width:32px;height:32px;flex:0 0 auto;border-radius:9px;border:1px solid color-mix(in srgb,var(--accent) 30%,var(--line));background:linear-gradient(145deg,var(--accent-soft),color-mix(in srgb,var(--accent-soft) 42%,var(--surface)));color:var(--accent-strong)}
.fcnc-head-main{min-width:0;flex:1;display:flex;flex-direction:column;gap:2px}
.fcnc-title-row{display:flex;align-items:center;gap:8px;min-width:0}
.fcnc-name{margin:0;font-size:14.5px;font-weight:650;letter-spacing:-.015em;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
.fcnc-head-brand{display:inline-flex;align-items:center;height:18px;padding:0 6px;border-radius:4px;border:1px solid var(--line);background:var(--surface-muted);color:var(--ink-3);font-size:10px;white-space:nowrap;flex:0 0 auto}
.fcnc-meta{display:flex;align-items:center;gap:10px;min-width:0;color:var(--ink-3);font-size:11.5px;white-space:nowrap;overflow:hidden}
.fcnc-meta-item{display:inline-flex;align-items:center;gap:4px;min-width:0}
.fcnc-meta-item svg{flex:0 0 auto;color:var(--ink-4)}
.fcnc-meta-sep{width:1px;height:9px;background:var(--line);flex:0 0 auto}
.fcnc-head-side{display:flex;align-items:center;gap:7px;flex:0 0 auto}
.fcnc-offline{display:inline-flex;align-items:center;gap:4px;height:20px;padding:0 6px;border:1px solid color-mix(in srgb,var(--amber) 28%,transparent);border-radius:5px;background:var(--amber-soft);color:var(--amber);font-size:10.5px;font-weight:600;white-space:nowrap}
.fcnc-status{display:inline-flex;align-items:center;gap:5px;height:22px;padding:0 7px;border-radius:5px;border:1px solid transparent;font-size:11px;font-weight:600;white-space:nowrap;flex:0 0 auto}
.fcnc-status-dot{width:5px;height:5px;border-radius:50%;background:currentColor;flex:0 0 auto}
.fcnc-status.is-pass{color:var(--success);background:var(--success-soft);border-color:color-mix(in srgb,var(--success) 28%,transparent)}
.fcnc-status.is-warn{color:var(--amber);background:var(--amber-soft);border-color:color-mix(in srgb,var(--amber) 28%,transparent)}
.fcnc-status.is-fail{color:var(--danger);background:var(--danger-soft);border-color:color-mix(in srgb,var(--danger) 28%,transparent)}
.fcnc-status.is-idle{color:var(--ink-3);background:var(--surface-muted);border-color:var(--line)}
.fcnc-status.is-ok{color:var(--success);background:var(--success-soft)}
.fcnc-status.is-warning{color:var(--amber);background:var(--amber-soft)}
.fcnc-status.is-error,.fcnc-status.is-fail{color:var(--danger);background:var(--danger-soft)}

/* 控制条 */
.fcnc-deck{display:flex;align-items:center;gap:7px;min-height:44px;padding:6px 12px;background:var(--surface-muted);border-bottom:1px solid var(--line);flex:0 0 auto;flex-wrap:wrap}
.fcnc-transport{display:flex;align-items:center;gap:5px;flex:0 0 auto}
.fcnc-play{display:inline-flex;align-items:center;justify-content:center;gap:6px;height:30px;padding:0 11px;border-radius:7px;background:var(--accent);color:var(--accent-ink);font-size:12px;font-weight:600;box-shadow:0 1px 2px color-mix(in srgb,var(--ink) 16%,transparent);transition:background-color 120ms ease,transform 120ms ease}
.fcnc-play:hover:not(:disabled){background:var(--accent-strong)}
.fcnc-play:active:not(:disabled){transform:translateY(.5px)}
.fcnc-play.is-running{background:var(--amber);color:#fff}
.fcnc-play.is-running:hover{background:color-mix(in srgb,var(--amber) 88%,#000)}
.fcnc-seg{display:inline-flex;align-items:center;border:1px solid var(--line);border-radius:7px;background:var(--surface);overflow:hidden;height:30px}
.fcnc-seg .fcnc-icon-btn{width:29px;height:28px;border-radius:0}
.fcnc-seg .fcnc-icon-btn + .fcnc-icon-btn{border-left:1px solid var(--line)}
.fcnc-icon-btn{display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:6px;color:var(--ink-3);transition:background-color 120ms ease,color 120ms ease}
.fcnc-icon-btn:hover:not(:disabled){background:var(--hover);color:var(--ink)}
.fcnc-field{display:inline-flex;align-items:center;gap:5px;height:30px;flex:0 1 auto;min-width:0}
.fcnc-field-label{font-size:11px;font-weight:600;color:var(--ink-4);white-space:nowrap}
.fcnc-select{height:30px;max-width:186px;min-width:0;padding:0 24px 0 8px;border:1px solid var(--line);border-radius:7px;background:var(--surface);color:var(--ink-2);font-size:12px;appearance:none;background-image:linear-gradient(45deg,transparent 50%,var(--ink-4) 50%),linear-gradient(135deg,var(--ink-4) 50%,transparent 50%);background-position:calc(100% - 13px) 13px,calc(100% - 9px) 13px;background-size:4px 4px,4px 4px;background-repeat:no-repeat;transition:border-color 120ms ease,background-color 120ms ease}
.fcnc-select:hover:not(:disabled){border-color:var(--line-strong);background-color:var(--hover)}
.fcnc-select:disabled{opacity:.5}
.fcnc-select.is-narrow{max-width:78px}
.fcnc-chips{display:inline-flex;align-items:center;gap:5px;flex:0 1 auto;min-width:0;flex-wrap:wrap}
.fcnc-chip{display:inline-flex;align-items:center;justify-content:center;gap:4px;height:24px;padding:0 8px;border:1px solid var(--line);border-radius:5px;background:var(--surface);color:var(--ink-3);font-size:11px;font-weight:500;white-space:nowrap;transition:background-color 120ms ease,border-color 120ms ease,color 120ms ease}
.fcnc-chip:hover:not(:disabled){border-color:var(--line-strong);background:var(--hover);color:var(--ink)}
.fcnc-chip.is-on{border-color:color-mix(in srgb,var(--accent) 30%,var(--line));background:var(--accent-soft);color:var(--accent-strong)}
.fcnc-zoom{display:inline-flex;align-items:center;height:30px;border:1px solid var(--line);border-radius:7px;background:var(--surface);overflow:hidden;flex:0 0 auto}
.fcnc-zoom .fcnc-icon-btn{width:27px;height:28px;border-radius:0}
.fcnc-zoom .fcnc-icon-btn + .fcnc-icon-btn,.fcnc-zoom .fcnc-zoom-value + .fcnc-icon-btn{border-left:1px solid var(--line)}
.fcnc-zoom-value{display:inline-flex;align-items:center;justify-content:center;min-width:46px;height:28px;padding:0 6px;color:var(--ink-2);font-family:var(--font-mono);font-size:11px;font-variant-numeric:tabular-nums;white-space:nowrap}
.fcnc-zoom-reset{border-left:1px solid var(--line)}
.fcnc-deck-spacer{flex:1 1 12px;min-width:2px}
.fcnc-clock{display:flex;align-items:center;gap:6px;height:30px;padding:0 8px;border:1px solid var(--line);border-radius:7px;background:var(--surface);flex:0 0 auto}
.fcnc-clock-time{display:inline-flex;align-items:baseline;gap:3px;font-variant-numeric:tabular-nums;font-weight:600;font-size:12.5px;color:var(--ink)}
.fcnc-clock-time small{font-size:9.5px;font-weight:500;color:var(--ink-4)}
.fcnc-clock-meta{font-size:10.5px;color:var(--ink-4);font-variant-numeric:tabular-nums;white-space:nowrap}
.fcnc-meter{display:flex;align-items:center;gap:7px;height:30px;padding:0 8px;border:1px solid var(--line);border-radius:7px;background:var(--surface);flex:0 0 auto;text-align:left;transition:border-color 120ms ease,background-color 120ms ease}
.fcnc-meter:hover{border-color:var(--line-strong);background:var(--hover)}
.fcnc-meter-copy{font-size:11px;color:var(--ink-3);white-space:nowrap}
.fcnc-meter-count{font-size:11.5px;font-weight:600;color:var(--ink);font-variant-numeric:tabular-nums;white-space:nowrap}
.fcnc-meter-track{width:34px;height:3px;border-radius:999px;background:var(--line);overflow:hidden;flex:0 0 auto}
.fcnc-meter-fill{display:block;height:100%;border-radius:999px;background:var(--success);transition:width 180ms cubic-bezier(.2,.7,.2,1)}
.fcnc-meter.is-pass .fcnc-meter-fill{background:var(--success)}
.fcnc-meter.is-warn .fcnc-meter-fill{background:var(--amber)}
.fcnc-meter.is-fail .fcnc-meter-fill{background:var(--danger)}
.fcnc-meter.is-pending .fcnc-meter-fill{background:var(--ink-4)}

/* 页签 */
.fcnc-tabs{display:flex;align-items:center;gap:14px;padding:0 12px;background:var(--fcnc-panel);border-bottom:1px solid var(--line);flex:0 0 auto;min-height:37px}
.fcnc-tabgroup{display:flex;align-items:stretch;gap:2px;min-width:0;overflow-x:auto;scrollbar-width:none;-webkit-mask-image:linear-gradient(to right,transparent 0,#000 18px,#000 calc(100% - 18px),transparent 100%);mask-image:linear-gradient(to right,transparent 0,#000 18px,#000 calc(100% - 18px),transparent 100%)}
.fcnc-tabgroup::-webkit-scrollbar{display:none}
.fcnc-tab{display:inline-flex;align-items:center;justify-content:center;gap:5px;height:36px;padding:0 7px;border-radius:0;border-bottom:2px solid transparent;color:var(--ink-3);font-size:12.5px;font-weight:500;white-space:nowrap;flex:0 0 auto;transition:color 120ms ease,border-color 120ms ease}
.fcnc-tab:hover{color:var(--ink);border-bottom-color:var(--line-strong)}
.fcnc-tab.is-active{color:var(--accent-strong);border-bottom-color:var(--accent)}
.fcnc-tab-count{display:inline-flex;align-items:center;justify-content:center;min-width:16px;height:16px;padding:0 4px;border-radius:4px;background:var(--surface-muted);color:var(--ink-4);font-size:9.5px;font-weight:600}
.fcnc-tab.is-active .fcnc-tab-count{background:var(--accent-soft);color:var(--accent-strong)}
.fcnc-tabs-note{display:inline-flex;align-items:center;gap:4px;margin-left:auto;color:var(--ink-4);font-size:11px;white-space:nowrap;min-width:0;overflow:hidden;text-overflow:ellipsis}

/* 刀路进度行 */
.fcnc-strip-shell{position:relative;flex:0 0 auto;background:var(--fcnc-panel);border-bottom:1px solid var(--line);min-height:40px}
.fcnc-strip{display:flex;align-items:center;gap:9px;padding:6px 12px;min-height:40px;flex-wrap:nowrap;overflow:hidden}
.fcnc-strip-label{display:inline-flex;align-items:center;justify-content:center;height:18px;padding:0 6px;border-radius:4px;border:1px solid var(--line);background:var(--surface-muted);color:var(--ink-4);font-size:10px;font-weight:600;flex:0 0 auto}
.fcnc-strip-op{display:inline-flex;align-items:center;gap:5px;min-width:0;max-width:250px;flex:0 1 auto;color:var(--ink-3);font-size:11px}
.fcnc-strip-op i{width:6px;height:6px;border-radius:50%;flex:0 0 auto}
.fcnc-strip-op b{font-variant-numeric:tabular-nums;font-size:10px;color:var(--ink-4);font-weight:600;flex:0 0 auto}
.fcnc-strip-op span{font-size:11.5px;font-weight:600;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;flex:0 1 auto}
.fcnc-strip-op em{font-style:normal;font-size:10.5px;color:var(--ink-4);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;flex:0 1 auto}
.fcnc-scrub{flex:1 1 auto;min-width:80px;height:13px;margin:0;appearance:none;background:transparent;cursor:pointer}
.fcnc-scrub::-webkit-slider-runnable-track{height:3px;border-radius:2px;background:linear-gradient(90deg,var(--accent) 0%,var(--accent) var(--fcnc-progress,0%),var(--line) var(--fcnc-progress,0%),var(--line) 100%)}
.fcnc-scrub::-moz-range-track{height:3px;border-radius:2px;background:var(--line)}
.fcnc-scrub::-moz-range-progress{height:3px;border-radius:2px;background:var(--accent)}
.fcnc-scrub::-webkit-slider-thumb{appearance:none;width:11px;height:11px;margin-top:-4px;border-radius:50%;background:var(--surface);border:2px solid var(--accent)}
.fcnc-scrub::-moz-range-thumb{width:9px;height:9px;border-radius:50%;background:var(--surface);border:2px solid var(--accent)}
.fcnc-strip-time{flex:0 0 auto;font-size:10.5px;color:var(--ink-4);font-variant-numeric:tabular-nums;white-space:nowrap}

/* 阶段 / 工作区 / 画布 */
.fcnc-stage{flex:1;min-height:0;display:flex;flex-direction:column}
.fcnc-workspace{flex:1;min-height:0;display:grid;grid-template-columns:minmax(0,1fr);background:var(--fcnc-canvas)}
.fcnc-main{min-width:0;min-height:0;overflow:auto;background:var(--fcnc-canvas);scrollbar-width:thin;position:relative}
.fcnc-main.is-canvas{overflow:hidden;padding:0}
.fcnc-view{position:absolute;inset:0}
.fcnc-view.is-hidden{visibility:hidden;pointer-events:none}
.fcnc-view.is-3d{background:radial-gradient(96% 86% at 50% 38%,color-mix(in srgb,var(--surface) 34%,var(--bg)) 0%,var(--bg) 74%)}
.fcnc-view.is-2d{background:radial-gradient(96% 86% at 50% 34%,color-mix(in srgb,var(--surface) 30%,var(--bg)) 0%,var(--bg) 72%)}
.fcnc-canvas{position:absolute;inset:0;width:100%;height:100%;display:block;cursor:grab;touch-action:none}
.fcnc-canvas.is-grabbing{cursor:grabbing}
.fcnc-canvas2d{position:absolute;inset:0;width:100%;height:100%;display:block;cursor:crosshair}
.fcnc-canvas-loading{position:absolute;inset:0;z-index:2;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;background:color-mix(in srgb,var(--bg) 78%,transparent);color:var(--ink-3);font-size:11.5px;pointer-events:none}
.fcnc-spinner{width:20px;height:20px;border-radius:50%;border:2px solid color-mix(in srgb,var(--accent) 24%,transparent);border-top-color:var(--accent);animation:fcnc-spin .8s linear infinite}
.fcnc-canvas-error{position:absolute;inset:0;z-index:3;display:flex;align-items:center;justify-content:center;padding:16px;background:color-mix(in srgb,var(--bg) 86%,transparent)}

/* 侧栏 */
.fcnc-side{display:none;min-height:0;overflow:auto;border-left:1px solid var(--line);background:var(--fcnc-panel);scrollbar-width:thin}
.fcnc-side-section{padding:11px 12px;border-bottom:1px solid var(--line)}
.fcnc-side-head{display:flex;align-items:center;gap:6px;margin-bottom:8px}
.fcnc-side-title{font-size:11px;font-weight:600;color:var(--ink-4)}
.fcnc-side-count{margin-left:auto;font-size:10px;color:var(--ink-4);white-space:nowrap}
.fcnc-side-verdict{display:flex;align-items:flex-start;gap:7px;padding:7px 8px;border:1px solid var(--line);border-radius:7px;background:var(--surface-muted)}
.fcnc-side-verdict.is-pass{border-color:color-mix(in srgb,var(--success) 28%,transparent);background:var(--success-soft)}
.fcnc-side-verdict.is-warn{border-color:color-mix(in srgb,var(--amber) 30%,transparent);background:var(--amber-soft)}
.fcnc-side-verdict.is-fail{border-color:color-mix(in srgb,var(--danger) 30%,transparent);background:var(--danger-soft)}
.fcnc-side-verdict-icon{display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;flex:0 0 auto;border-radius:6px;background:color-mix(in srgb,var(--ink) 6%,transparent);color:var(--ink-3)}
.fcnc-side-verdict.is-pass .fcnc-side-verdict-icon{color:var(--success)}
.fcnc-side-verdict.is-warn .fcnc-side-verdict-icon{color:var(--amber)}
.fcnc-side-verdict.is-fail .fcnc-side-verdict-icon{color:var(--danger)}
.fcnc-side-verdict-body{min-width:0;display:flex;flex-direction:column;gap:1px}
.fcnc-side-verdict-body strong{font-size:12px;font-weight:600;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fcnc-side-verdict-body span{font-size:10.5px;line-height:1.5;color:var(--ink-3)}
.fcnc-side-rows{display:flex;flex-direction:column;margin-top:7px}
.fcnc-side-row{display:flex;align-items:baseline;justify-content:space-between;gap:8px;padding:3px 0;border-bottom:1px solid color-mix(in srgb,var(--line) 55%,transparent);font-size:11px;line-height:1.45}
.fcnc-side-row:last-child{border-bottom:0}
.fcnc-side-row span{color:var(--ink-4);white-space:nowrap}
.fcnc-side-row b{font-weight:600;color:var(--ink-2);font-variant-numeric:tabular-nums;text-align:right;min-width:0;overflow-wrap:anywhere}
.fcnc-side-op{display:flex;align-items:center;gap:6px;width:100%;height:27px;padding:0 5px;border-radius:5px;text-align:left;color:var(--ink-3);transition:background-color 120ms ease}
.fcnc-side-op + .fcnc-side-op{margin-top:2px}
.fcnc-side-op:hover{background:var(--hover)}
.fcnc-side-op.is-active{background:var(--accent-soft);color:var(--accent-strong)}
.fcnc-side-op i{width:5px;height:5px;border-radius:50%;flex:0 0 auto}
.fcnc-side-op-no{font-size:10px;font-weight:600;color:var(--ink-4);font-variant-numeric:tabular-nums;flex:0 0 auto}
.fcnc-side-op.is-active .fcnc-side-op-no{color:var(--accent-strong)}
.fcnc-side-op-name{min-width:0;flex:1;font-size:11px;color:inherit;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fcnc-side-op-time{font-size:9.5px;color:var(--ink-4);font-variant-numeric:tabular-nums;flex:0 0 auto}
.fcnc-side-artifact{display:flex;align-items:center;gap:5px;min-height:24px;padding:2px 4px;border-radius:4px;color:var(--ink-3)}
.fcnc-side-artifact svg{color:var(--ink-4);flex:0 0 auto}
.fcnc-side-artifact:hover{background:var(--hover)}
.fcnc-side-artifact-name{font-size:10.5px;color:var(--ink-2);white-space:nowrap;flex:0 0 auto}
.fcnc-side-artifact code{margin-left:auto;font-family:var(--font-mono);font-size:9px;color:var(--ink-4);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
.fcnc-side-note{padding:10px 12px;font-size:11px;line-height:1.65;color:var(--ink-4)}
.fcnc-side-note strong{display:block;color:var(--ink-3);font-weight:600;margin-bottom:2px}

/* 内容容器与卡片 */
.fcnc-content{padding:12px;display:flex;flex-direction:column;gap:10px;max-width:860px;width:100%;margin:0 auto}
.fcnc-panel{border:1px solid var(--line);border-radius:9px;background:var(--surface);overflow:hidden}
.fcnc-panel-head{display:flex;align-items:center;gap:7px;min-height:33px;padding:7px 10px;border-bottom:1px solid var(--line);background:color-mix(in srgb,var(--surface-muted) 64%,var(--surface))}
.fcnc-panel-title{font-size:11px;font-weight:600;color:var(--ink-4)}
.fcnc-panel-meta{margin-left:auto;font-size:10.5px;color:var(--ink-4);white-space:nowrap}
.fcnc-panel-body{padding:10px;display:flex;flex-direction:column;gap:8px}
.fcnc-panel-note{margin:0;font-size:10px;line-height:1.55;color:var(--ink-4)}

/* 运行摘要 */
.fcnc-run-summary{display:flex;align-items:stretch;flex-wrap:wrap;gap:0;border:1px solid var(--line);border-radius:10px;background:var(--surface);overflow:hidden}
.fcnc-run-state{display:flex;align-items:center;gap:9px;padding:11px 12px;min-width:0;flex:1}
.fcnc-run-icon{display:flex;align-items:center;justify-content:center;width:31px;height:31px;flex:0 0 auto;border-radius:8px;border:1px solid var(--line);background:var(--surface-muted);color:var(--ink-3)}
.fcnc-run-summary.is-pass .fcnc-run-icon{border-color:color-mix(in srgb,var(--success) 28%,var(--line));background:var(--success-soft);color:var(--success)}
.fcnc-run-summary.is-fail .fcnc-run-icon{border-color:color-mix(in srgb,var(--danger) 28%,var(--line));background:var(--danger-soft);color:var(--danger)}
.fcnc-run-summary.is-warn .fcnc-run-icon{border-color:color-mix(in srgb,var(--amber) 28%,var(--line));background:var(--amber-soft);color:var(--amber)}
.fcnc-run-copy{min-width:0}
.fcnc-run-copy strong{display:block;font-size:13px;font-weight:600;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fcnc-run-copy span{display:block;margin-top:1px;font-size:11px;color:var(--ink-4);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fcnc-run-metrics{display:flex;align-items:stretch;border-left:1px solid var(--line);flex:0 0 auto}
.fcnc-metric{display:flex;flex-direction:column;justify-content:center;gap:1px;padding:8px 11px;border-left:1px solid color-mix(in srgb,var(--line) 60%,transparent);min-width:72px}
.fcnc-metric:first-child{border-left:0}
.fcnc-metric span{font-size:10px;color:var(--ink-4);white-space:nowrap}
.fcnc-metric strong{font-size:12px;font-weight:600;color:var(--ink);font-variant-numeric:tabular-nums;white-space:nowrap}

/* info 网格 */
.fcnc-info-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}
.fcnc-info-cell{margin:0;padding:7px 8px;border:1px solid var(--line);border-radius:7px;background:var(--surface)}
.fcnc-info-cell dt{font-size:9.5px;font-weight:600;color:var(--ink-4)}
.fcnc-info-cell dd{margin:2px 0 0;font-size:11.5px;color:var(--ink-2);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.fcnc-info-cell dd.is-mono{font-family:var(--font-mono);font-size:10.5px}
.fcnc-info-hero{display:flex;align-items:flex-start;gap:10px;padding:12px;border:1px solid var(--line);border-radius:9px;background:var(--surface)}
.fcnc-info-hero-icon{display:flex;align-items:center;justify-content:center;width:30px;height:30px;flex:0 0 auto;border-radius:8px;border:1px solid color-mix(in srgb,var(--accent) 24%,var(--line));background:var(--accent-soft);color:var(--accent-strong)}
.fcnc-info-hero-main{min-width:0}
.fcnc-info-hero-title{font-size:14px;font-weight:600;color:var(--ink)}
.fcnc-info-hero-sub{margin-top:2px;font-size:11px;color:var(--ink-4);line-height:1.6}
.fcnc-info-section{border:1px solid var(--line);border-radius:9px;background:var(--surface);padding:10px}
.fcnc-info-section-title{display:flex;align-items:center;gap:5px;font-size:10.5px;font-weight:600;color:var(--ink-4);margin-bottom:6px}
.fcnc-info-p{font-size:11.5px;line-height:1.7;color:var(--ink-3);margin:0}
.fcnc-info-p code{font-family:var(--font-mono);font-size:10px;padding:0 3px;border-radius:3px;background:var(--surface-muted);border:1px solid var(--line)}

/* 键值 / 列表 */
.fcnc-kv{display:flex;flex-direction:column}
.fcnc-kv-row{display:flex;align-items:baseline;justify-content:space-between;gap:12px;padding:4px 0;border-bottom:1px solid color-mix(in srgb,var(--line) 55%,transparent);font-size:11px;line-height:1.5}
.fcnc-kv-row:last-child{border-bottom:0}
.fcnc-kv-key{flex:0 0 auto;color:var(--ink-4);white-space:nowrap}
.fcnc-kv-value{min-width:0;text-align:right;color:var(--ink-2);overflow-wrap:anywhere}
.fcnc-kv-value.is-mono{font-family:var(--font-mono);font-size:10.5px}
.fcnc-list{margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:5px}
.fcnc-list li{position:relative;padding-left:12px;font-size:11.5px;line-height:1.65;color:var(--ink-3)}
.fcnc-list li:before{content:"";position:absolute;left:2px;top:7px;width:4px;height:4px;border-radius:50%;background:var(--amber)}
.fcnc-list li.is-info:before{background:var(--accent)}
.fcnc-list li code{font-family:var(--font-mono);font-size:10px;padding:0 3px;border-radius:3px;background:var(--surface-muted);border:1px solid var(--line)}

/* 程序 */
.fcnc-toolbar{display:flex;align-items:center;gap:8px;flex-wrap:wrap;min-height:30px}
.fcnc-toolbar-title{display:inline-flex;align-items:center;gap:5px;font-size:11.5px;font-weight:600;color:var(--ink-4);white-space:nowrap}
.fcnc-toolbar-meta{margin-left:auto;font-size:10.5px;color:var(--ink-4);white-space:nowrap}
.fcnc-toolbar-meta + .fcnc-toolbar-meta{margin-left:0}
.fcnc-toolbar-meta.is-mono{font-family:var(--font-mono);font-size:10px}
.fcnc-code{display:flex;flex-direction:column;background:color-mix(in srgb,var(--surface-muted) 42%,var(--surface));border:1px solid var(--line);border-radius:7px;overflow:auto;padding:5px 0;font-family:var(--font-mono);font-size:10.5px;line-height:17px;scrollbar-width:thin;max-height:none}
.fcnc-code-row{display:flex;min-width:max-content;height:17px;padding-right:10px;white-space:pre}
.fcnc-code-row:hover{background:color-mix(in srgb,var(--hover) 70%,transparent)}
.fcnc-code-num{width:38px;flex:0 0 auto;text-align:right;padding-right:8px;color:var(--ink-4);font-size:10px;user-select:none}
.fcnc-code-text{color:var(--ink-2)}
.fcnc-token.is-comment{color:var(--ink-4)}
.fcnc-token.is-code{color:var(--accent-strong);font-weight:600}
.fcnc-token.is-axis{color:var(--success)}
.fcnc-token.is-param{color:var(--amber)}

/* 表格 */
.fcnc-table-wrap{overflow:auto;border:1px solid var(--line);border-radius:8px;background:var(--surface);scrollbar-width:thin}
.fcnc-table{width:100%;border-collapse:collapse;font-size:11.5px;white-space:nowrap}
.fcnc-table th{position:sticky;top:0;z-index:1;background:var(--surface-muted);border-bottom:1px solid var(--line);padding:6px 8px;text-align:left;font-size:10.5px;font-weight:600;color:var(--ink-4)}
.fcnc-table td{border-bottom:1px solid color-mix(in srgb,var(--line) 64%,transparent);padding:5px 8px;color:var(--ink-2);height:30px}
.fcnc-table tr:last-child td,.fcnc-table tr:last-child th{border-bottom:0}
.fcnc-table tr:hover td{background:color-mix(in srgb,var(--hover) 62%,transparent)}
.fcnc-table tbody th{padding:5px 8px;text-align:left;font-size:11px;font-weight:500;color:var(--ink);border-bottom:1px solid color-mix(in srgb,var(--line) 64%,transparent);white-space:nowrap}
.fcnc-table tbody tr:last-child th{border-bottom:0}
.fcnc-table .is-num{text-align:right;font-variant-numeric:tabular-nums}
.fcnc-table thead th.is-num{text-align:right}
.fcnc-table td.is-warn,.fcnc-table .is-warn{color:var(--amber);font-weight:600}
.fcnc-table-dot{display:inline-block;width:5px;height:5px;border-radius:50%;margin-right:5px;vertical-align:middle}

/* 工序与刀具 */
.fcnc-tool-list{display:flex;flex-direction:column;gap:4px;border-top:1px solid color-mix(in srgb,var(--line) 64%,transparent);padding-top:8px}
.fcnc-tool-row{display:flex;align-items:center;gap:7px;min-height:26px}
.fcnc-tool-icon{display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;flex:0 0 auto;border-radius:5px;background:var(--accent-soft);color:var(--accent-strong)}
.fcnc-tool-name{font-size:11px;font-weight:600;color:var(--ink);white-space:nowrap;flex:0 0 auto}
.fcnc-tool-spec{font-size:10px;color:var(--ink-4);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}

/* 检查 */
.fcnc-statbar{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:1px;border:1px solid var(--line);border-radius:9px;overflow:hidden;background:var(--line)}
.fcnc-stat{display:flex;align-items:baseline;justify-content:space-between;gap:6px;padding:8px 10px;background:var(--surface)}
.fcnc-stat span{font-size:10px;color:var(--ink-4);white-space:nowrap}
.fcnc-stat strong{font-size:14px;font-weight:650;color:var(--ink);font-variant-numeric:tabular-nums}
.fcnc-stat.is-error.is-on strong{color:var(--danger)}
.fcnc-stat.is-warn.is-on strong{color:var(--amber)}
.fcnc-diagnostic-list{display:flex;flex-direction:column}
.fcnc-diagnostic{display:flex;align-items:flex-start;gap:8px;padding:7px 0;border-bottom:1px solid color-mix(in srgb,var(--line) 70%,transparent)}
.fcnc-diagnostic:last-child{border-bottom:0}
.fcnc-diagnostic-icon{display:flex;align-items:center;justify-content:center;width:18px;height:18px;flex:0 0 auto;border-radius:5px;border:1px solid var(--line);background:var(--surface-muted);color:var(--ink-4);margin-top:1px}
.fcnc-diagnostic.is-error .fcnc-diagnostic-icon{border-color:color-mix(in srgb,var(--danger) 25%,var(--line));background:var(--danger-soft);color:var(--danger)}
.fcnc-diagnostic.is-warning .fcnc-diagnostic-icon{border-color:color-mix(in srgb,var(--amber) 28%,var(--line));background:var(--amber-soft);color:var(--amber)}
.fcnc-diagnostic.is-info .fcnc-diagnostic-icon{border-color:color-mix(in srgb,var(--accent) 25%,var(--line));background:var(--accent-soft);color:var(--accent-strong)}
.fcnc-diagnostic-main{min-width:0;flex:1;display:flex;flex-direction:column;gap:2px}
.fcnc-diagnostic-line{display:flex;align-items:center;gap:6px;min-width:0}
.fcnc-diagnostic-sev{font-size:10.5px;font-weight:600;color:var(--ink-2);flex:0 0 auto}
.fcnc-diagnostic.is-error .fcnc-diagnostic-sev{color:var(--danger)}
.fcnc-diagnostic.is-warning .fcnc-diagnostic-sev{color:var(--amber)}
.fcnc-diagnostic-code{padding:0 4px;border-radius:3px;background:var(--surface-muted);border:1px solid var(--line);font-family:var(--font-mono);font-size:9.5px;color:var(--ink-4);flex:0 0 auto}
.fcnc-diagnostic-lineno{margin-left:auto;font-family:var(--font-mono);font-size:9.5px;color:var(--ink-4);flex:0 0 auto}
.fcnc-diagnostic-msg{font-size:11px;line-height:1.6;color:var(--ink-2);word-break:break-word}

/* 轮廓 */
.fcnc-profile-list{display:flex;flex-direction:column;gap:4px}
.fcnc-profile{display:grid;grid-template-columns:auto 1fr;gap:2px 8px;padding:7px 8px;border:1px solid color-mix(in srgb,var(--line) 65%,transparent);border-radius:6px;background:var(--surface-muted);font-size:10px;color:var(--ink-4)}
.fcnc-profile strong{font-size:11px;font-weight:600;color:var(--ink)}
.fcnc-profile span:nth-child(2),.fcnc-profile span:nth-child(3){grid-column:1 / -1}

/* 产物 */
.fcnc-artifact-list{display:flex;flex-direction:column;gap:2px}
.fcnc-artifact{display:flex;align-items:center;gap:6px;min-height:26px;padding:3px 6px;border:1px solid color-mix(in srgb,var(--line) 55%,transparent);border-radius:5px;background:color-mix(in srgb,var(--surface-muted) 55%,var(--surface))}
.fcnc-artifact-icon{color:var(--ink-4);flex:0 0 auto}
.fcnc-artifact-name{font-size:10.5px;color:var(--ink-2);flex:0 0 auto;white-space:nowrap}
.fcnc-artifact-path{margin-left:auto;font-family:var(--font-mono);font-size:9.5px;color:var(--ink-3);white-space:nowrap}
.fcnc-artifact-full{display:none}

/* 空状态 / 错误 / 提示 */
.fcnc-empty{display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:4px;padding:24px 16px;color:var(--ink-3)}
.fcnc-empty-icon{display:flex;align-items:center;justify-content:center;width:34px;height:34px;margin-bottom:3px;border-radius:9px;border:1px solid var(--line);background:var(--surface-muted);color:var(--ink-4)}
.fcnc-empty strong{font-size:11.5px;font-weight:600;color:var(--ink-2)}
.fcnc-empty span{font-size:10px;line-height:1.65;max-width:280px}
.fcnc-error{display:flex;flex-direction:column;align-items:flex-start;gap:7px;padding:14px;border:1px solid color-mix(in srgb,var(--danger) 28%,var(--line));border-radius:9px;background:var(--danger-soft);color:var(--ink);max-width:560px;width:100%}
.fcnc-error-title{display:flex;align-items:center;gap:6px;font-size:12px;font-weight:600;color:var(--danger)}
.fcnc-error-actions{display:flex;gap:6px;flex-wrap:wrap;margin-top:2px}
.fcnc-btn{display:inline-flex;align-items:center;gap:5px;height:27px;padding:0 9px;border:1px solid var(--line);border-radius:6px;background:var(--surface);color:var(--ink-2);font-size:11px;transition:background-color 120ms ease,border-color 120ms ease,color 120ms ease}
.fcnc-btn:hover{background:var(--hover);border-color:var(--line-strong);color:var(--ink)}
.fcnc-btn.is-primary{border-color:transparent;background:var(--accent);color:var(--accent-ink)}
.fcnc-btn.is-primary:hover{background:var(--accent-strong);color:var(--accent-ink)}
.fcnc-hint{font-size:11px;line-height:1.7;color:var(--ink-3)}
.fcnc-hint code{font-family:var(--font-mono);font-size:10px;padding:0 3px;border-radius:3px;background:var(--surface-muted);border:1px solid var(--line)}

/* 动效 */
@keyframes fcnc-spin{to{transform:rotate(360deg)}}

/* 响应式 */
.fcnc-root[data-layout="wide"] .fcnc-workspace{grid-template-columns:minmax(0,1fr) 224px}
.fcnc-root[data-layout="wide"] .fcnc-side{display:block}
.fcnc-root[data-layout="regular"] .fcnc-field-label{display:none}
.fcnc-root[data-layout="regular"] .fcnc-select{max-width:172px}
.fcnc-root[data-layout="regular"] .fcnc-clock-meta{display:none}
.fcnc-root[data-layout="regular"] .fcnc-meter-track{width:24px}
.fcnc-root[data-layout="regular"] .fcnc-meta .fcnc-meta-item.is-optional,.fcnc-root[data-layout="regular"] .fcnc-meta-sep.is-optional{display:none}
.fcnc-root[data-layout="regular"] .fcnc-tabs-note{display:none}
.fcnc-root[data-layout="compact"] .fcnc-head{padding:7px 10px;min-height:50px}
.fcnc-root[data-layout="compact"] .fcnc-emblem{width:28px;height:28px;border-radius:8px}
.fcnc-root[data-layout="compact"] .fcnc-meta{display:none}
.fcnc-root[data-layout="compact"] .fcnc-offline{display:none}
.fcnc-root[data-layout="compact"] .fcnc-name{font-size:13px}
.fcnc-root[data-layout="compact"] .fcnc-deck{padding:5px 8px;gap:4px}
.fcnc-root[data-layout="compact"] .fcnc-deck-spacer{display:none}
.fcnc-root[data-layout="compact"] .fcnc-meter{padding:0 6px;gap:4px}
.fcnc-root[data-layout="compact"] .fcnc-meter-track{display:none}
.fcnc-root[data-layout="compact"] .fcnc-clock{padding:0 6px}
.fcnc-root[data-layout="compact"] .fcnc-clock-meta{display:none}
.fcnc-root[data-layout="compact"] .fcnc-play{padding:0 9px;height:29px}
.fcnc-root[data-layout="compact"] .fcnc-field-label{display:none}
.fcnc-root[data-layout="compact"] .fcnc-select{max-width:112px}
.fcnc-root[data-layout="compact"] .fcnc-chips{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none}
.fcnc-root[data-layout="compact"] .fcnc-chips::-webkit-scrollbar{display:none}
.fcnc-root[data-layout="compact"] .fcnc-chip span{display:none}
.fcnc-root[data-layout="compact"] .fcnc-chip{width:26px;padding:0;flex:0 0 auto}
.fcnc-root[data-layout="compact"] .fcnc-zoom{display:none}
.fcnc-root[data-layout="compact"] .fcnc-tabs{padding:0 9px;gap:6px;min-height:36px}
.fcnc-root[data-layout="compact"] .fcnc-tabs-note{display:none}
.fcnc-root[data-layout="compact"] .fcnc-tab{height:35px;padding:0 5px;font-size:11.5px}
.fcnc-root[data-layout="compact"] .fcnc-strip{padding:5px 9px;gap:6px}
.fcnc-root[data-layout="compact"] .fcnc-strip-op{max-width:150px}
.fcnc-root[data-layout="compact"] .fcnc-strip-op em{display:none}
.fcnc-root[data-layout="compact"] .fcnc-strip-time{display:none}
.fcnc-root[data-layout="compact"] .fcnc-content{padding:9px;gap:8px}
.fcnc-root[data-layout="compact"] .fcnc-run-metrics{display:none}
.fcnc-root[data-layout="compact"] .fcnc-run-state{padding:9px 10px}
.fcnc-root[data-layout="compact"] .fcnc-info-grid{grid-template-columns:1fr}
.fcnc-root[data-layout="compact"] .fcnc-statbar{grid-template-columns:repeat(2,minmax(0,1fr))}
.fcnc-root[data-layout="compact"] .fcnc-table th:nth-child(5),.fcnc-root[data-layout="compact"] .fcnc-table td:nth-child(5){display:none}
.fcnc-root[data-layout="compact"] .fcnc-artifact-full{display:none}
/* 3D / 2D 画布工具与测量标签 */
.fcnc-tools{position:absolute;top:10px;right:10px;z-index:3;display:flex;flex-direction:column;gap:6px;align-items:flex-end;pointer-events:none}
.fcnc-tools-row{display:flex;gap:3px;padding:3px;border:1px solid var(--line);border-radius:8px;background:color-mix(in srgb,var(--surface) 88%,transparent);box-shadow:var(--shadow-sm);pointer-events:auto;backdrop-filter:blur(6px)}
.fcnc-tool{display:inline-flex;align-items:center;gap:4px;height:24px;padding:0 7px;border:none;border-radius:5px;background:transparent;color:var(--ink-3);font-size:11px;cursor:pointer;white-space:nowrap}
.fcnc-tool:hover{background:var(--hover);color:var(--ink)}
.fcnc-tool.is-active{background:var(--accent-soft);color:var(--accent-strong)}
.fcnc-tools-readout{display:flex;flex-direction:column;gap:1px;padding:5px 8px;border:1px solid var(--line);border-radius:7px;background:color-mix(in srgb,var(--surface) 92%,transparent);box-shadow:var(--shadow-sm);pointer-events:auto;font-size:10.5px;color:var(--ink-3);text-align:right}
.fcnc-tools-readout strong{font-size:12px;font-weight:600;color:var(--ink);font-variant-numeric:tabular-nums}
.fcnc-tools-panel{width:214px;padding:9px;border:1px solid var(--line);border-radius:8px;background:color-mix(in srgb,var(--surface) 94%,transparent);box-shadow:var(--shadow-md);pointer-events:auto;display:flex;flex-direction:column;gap:8px}
.fcnc-tools-axes{display:flex;gap:4px}
.fcnc-tools-axis{flex:1;height:24px;border:1px solid var(--line);border-radius:5px;background:var(--surface-muted);color:var(--ink-3);font-size:11px;cursor:pointer}
.fcnc-tools-axis:hover{border-color:var(--line-strong);color:var(--ink)}
.fcnc-tools-axis.is-active{border-color:color-mix(in srgb,var(--accent) 42%,transparent);background:var(--accent-soft);color:var(--accent-strong)}
.fcnc-tools-slider{display:flex;align-items:center;gap:6px;font-size:10.5px;color:var(--ink-4)}
.fcnc-tools-slider input{flex:1;min-width:0;accent-color:var(--accent)}
.fcnc-tools-slider .tabular{min-width:30px;text-align:right;font-variant-numeric:tabular-nums}
.fcnc-tools-note{font-size:10px;line-height:1.45;color:var(--ink-4)}
.fcnc-tools-legend{display:flex;flex-direction:column;gap:3px;padding:5px 8px;border:1px solid var(--line);border-radius:7px;background:color-mix(in srgb,var(--surface) 90%,transparent);pointer-events:auto;font-size:10px;color:var(--ink-3)}
.fcnc-tools-legend span{display:flex;align-items:center;gap:5px}
.fcnc-tools-legend i{display:inline-block;width:9px;height:9px;border-radius:2px}
.fcnc-measure-label{position:absolute;left:0;top:0;z-index:4;padding:4px 7px;border:1px solid var(--line-strong);border-radius:6px;background:color-mix(in srgb,var(--surface) 94%,transparent);box-shadow:var(--shadow-sm);color:var(--ink);font-size:10.5px;line-height:1.45;white-space:pre-line;pointer-events:none;font-variant-numeric:tabular-nums}
.fcnc-root[data-layout="compact"] .fcnc-tools{top:7px;right:7px}
.fcnc-root[data-layout="compact"] .fcnc-tool span{display:none}
.fcnc-root[data-layout="compact"] .fcnc-tool{width:24px;padding:0;justify-content:center}
@media (prefers-reduced-motion: reduce){
  .fcnc-root *{transition:none !important;animation:none !important}
}
`;var jd=$n("react/jsx-runtime"),Kd="fabbox-cnc-sim-style";function $d(i){let t=[],e=document.getElementById(Kd);e||(e=document.createElement("style"),e.id=Kd,e.setAttribute("data-plugin","fabbox-cnc-sim"),e.textContent=Jd,document.head.appendChild(e)),t.push(()=>{try{e&&e.parentNode&&e.parentNode.removeChild(e)}catch{}});let n=i&&i.preview;return n&&typeof n.register=="function"&&t.push(n.register({id:"cnc-simulation",title:"CNC 加工报告",kinds:["cnc"],order:10,render:(s,r)=>(0,jd.jsx)(eh,{document:s,context:r})})),i&&i.logger&&typeof i.logger.info=="function"&&i.logger.info("CNC 加工报告预览已注册"),()=>{for(let s of t)try{typeof s=="function"&&s()}catch{}}}var Qv={apply:$d};return hf(t_);})();

    return __CNC_ENTRY
  },
})
