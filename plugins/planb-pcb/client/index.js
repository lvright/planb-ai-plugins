window.__ModuleLoader__.load({
  id: 'planb-pcb',
  // 由 client/client.jsx 构建，请勿直接编辑；构建：node plugins/planb/planb-pcb/scripts/build-client.mjs
  factory: (require) => {
var __PCB_ENTRY=(()=>{var Af=Object.create;var Hr=Object.defineProperty;var Tf=Object.getOwnPropertyDescriptor;var Cf=Object.getOwnPropertyNames;var Rf=Object.getPrototypeOf,Nf=Object.prototype.hasOwnProperty;var Tt=(i=>typeof require<"u"?require:typeof Proxy<"u"?new Proxy(i,{get:(e,t)=>(typeof require<"u"?require:e)[t]}):i)(function(i){if(typeof require<"u")return require.apply(this,arguments);throw Error('Dynamic require of "'+i+'" is not supported')});var Pf=(i,e)=>{for(var t in e)Hr(i,t,{get:e[t],enumerable:!0})},gh=(i,e,t,n)=>{if(e&&typeof e=="object"||typeof e=="function")for(let s of Cf(e))!Nf.call(i,s)&&s!==t&&Hr(i,s,{get:()=>e[s],enumerable:!(n=Tf(e,s))||n.enumerable});return i};var If=(i,e,t)=>(t=i!=null?Af(Rf(i)):{},gh(e||!i||!i.__esModule?Hr(t,"default",{value:i,enumerable:!0}):t,i)),Lf=i=>gh(Hr({},"__esModule",{value:!0}),i);var Tv={};Pf(Tv,{PcbPreview:()=>sh,apply:()=>vf,default:()=>Av});var vS=Tt("react");var Qe=Tt("react");function Ei(i,e,t){let n=Number(i),s=Number(e),r=Number(t);return!Number.isFinite(n)||n<s?s:n>r?r:n}function we(i,e=0){let t=typeof i=="number"?i:Number(i);if(!Number.isFinite(t))return"—";let n=Math.max(0,Math.min(4,Math.round(e)));try{return t.toLocaleString("zh-CN",{minimumFractionDigits:n,maximumFractionDigits:n})}catch{return n>0?t.toFixed(n):String(Math.round(t))}}function gl(i,e=2){let t=Number(i);return Number.isFinite(t)?we(t,e)+" mm":"—"}function vh(i){let e=Number(i);return!Number.isFinite(e)||e<0?"—":e>=1e6?we(e/1e6,2)+" m²":e>=1e4?we(e/100,1)+" cm²":we(e,0)+" mm²"}function _h(i){let e=Number(i);if(!Number.isFinite(e)||e<=0)return"—";let t=new Date(e);if(Number.isNaN(t.getTime()))return"—";let n=s=>s<10?"0"+s:String(s);return t.getFullYear()+"-"+n(t.getMonth()+1)+"-"+n(t.getDate())+" "+n(t.getHours())+":"+n(t.getMinutes())}function Wr(i,e="CNY"){let t=Number(i);if(!Number.isFinite(t))return"—";let n=String(e||"CNY").toUpperCase(),s=n==="USD"?"$":n==="CNY"?"¥":"";return(s||n+" ")+we(t,2)}function Ls(i){let t=String(i||"").split(/[\\/]/).filter(n=>n!=="");return t.length>0?t[t.length-1]:""}function Wi(i){let e=String(i||"").trim();if(!e)return"";let t=Math.max(e.lastIndexOf("/"),e.lastIndexOf("\\"));return t<=0?"":e.slice(0,t)}function xl(i){let e=String(i||"").trim();return e?e.startsWith("/")||/^[a-zA-Z]:[\\/]/.test(e)||/^\\\\/.test(e):!1}function xh(i){return String(i||"").trim().replace(/\\/g,"/").replace(/\/+$/,"")}function yh(i,e){let t=xh(i),n=xh(e);return!t||!n?!1:t===n||t.indexOf(n+"/")===0}function Mh(i,e="project"){return(String(i||"").normalize("NFKC").replace(/[^\p{L}\p{N}._-]+/gu,"-").replace(/^-+|-+$/g,"")||e).slice(0,80)}function Xr(i){let e=1/0,t=1/0,n=-1/0,s=-1/0,r=(l,h)=>{let f=Number(l),u=Number(h);!Number.isFinite(f)||!Number.isFinite(u)||(f<e&&(e=f),u<t&&(t=u),f>n&&(n=f),u>s&&(s=u))},a=(l,h,f,u)=>{let d=Number(l),m=Number(h),b=Math.abs(Number(f)||0),p=Math.abs(Number(u)||0);r(d,m),r(d+b,m+p)},o=l=>{if(Array.isArray(l))for(let h of l)Array.isArray(h)?r(h[0],h[1]):h&&typeof h=="object"&&r(h.x,h.y)},c=Array.isArray(i)?i:[];for(let l of c)if(!(!l||typeof l!="object"))switch(l.t){case"line":r(l.x1,l.y1),r(l.x2,l.y2);break;case"rect":case"sheet":a(l.x,l.y,l.w,l.h);break;case"circle":{let h=Number(l.cx??l.x),f=Number(l.cy??l.y),u=Math.abs(Number(l.r)||0);r(h-u,f-u),r(h+u,f+u);break}case"arc":r(l.sx,l.sy),r(l.mx,l.my),r(l.ex,l.ey);break;case"poly":case"zone":o(l.points);break;case"pad":{let h=Math.abs(Number(l.w)||0),f=Math.abs(Number(l.h)||0),u=Number(l.x),d=Number(l.y);r(u-h/2,d-f/2),r(u+h/2,d+f/2);break}case"via":{let h=Math.abs(Number(l.size)||0);r(Number(l.x)-h/2,Number(l.y)-h/2),r(Number(l.x)+h/2,Number(l.y)+h/2);break}case"text":case"label":case"junction":r(l.x,l.y);break;case"pin":r(l.x,l.y),r(l.x2,l.y2);break;default:break}return!Number.isFinite(e)||!Number.isFinite(t)?null:{x:e,y:t,w:Math.max(n-e,1),h:Math.max(s-t,1)}}function bh(i){let e=i==null?"":String(i);return/[",\r\n]/.test(e)?'"'+e.replace(/"/g,'""')+'"':e}function Df(i){return(Array.isArray(i)?i:[]).map(t=>Array.isArray(t)?t.map(bh).join(","):bh(t)).join(`\r
`)}function Uf(i,e,t="text/plain;charset=utf-8"){try{if(typeof document>"u"||typeof Blob>"u"||typeof URL>"u")return!1;let n=new Blob([e],{type:t}),s=URL.createObjectURL(n),r=document.createElement("a");return r.href=s,r.download=String(i||"download.txt"),r.rel="noopener",r.style.display="none",r.click(),setTimeout(()=>{try{URL.revokeObjectURL(s)}catch{}},800),!0}catch{return!1}}function Sh(i,e){return Uf(i,"\uFEFF"+Df(e),"text/csv;charset=utf-8")}var wh="/pcb/api",Ff=9e3,Of=320,kf=i=>new Promise(e=>setTimeout(e,i)),Xi=null;function hn(i){return i==null?"未知错误":typeof i=="string"?i.trim()||"未知错误":typeof i.message=="string"&&i.message.trim()?i.message.trim():"请求失败，请重试"}function Bf(i=Ff){return Xi||(Xi=(async()=>{let e=Date.now(),t=null,n=0;for(;Date.now()-e<i;){try{let o=await fetch(wh+"/ping",{headers:{accept:"application/json"},cache:"no-store"});if(n=o.status,o.ok){let c=null;try{c=await o.json()}catch{c=null}if(c&&c.ok)return c;t=new Error("宿主 PCB 服务返回了异常响应")}else t=new Error("宿主 PCB 服务暂不可用（HTTP "+o.status+"）")}catch(o){t=new Error("无法连接宿主 PCB 服务："+hn(o))}await kf(Of)}let s=Math.round(i/1e3),r=n?"（最近状态码 "+n+"）":"",a=t?"："+t.message:"";throw new Error("宿主半部在 "+s+" 秒内未就绪"+r+a+"。请确认插件宿主半部已启用后重试。")})(),Xi.catch(()=>{Xi=null}),Xi)}async function Ai(i,e={}){await Bf();let n={method:e.method||"GET",headers:{accept:"application/json"},cache:"no-store"};e.body!==void 0&&(n.headers["content-type"]="application/json",n.body=JSON.stringify(e.body));let s=null;try{s=await fetch(wh+i,n)}catch(a){throw new Error("请求宿主 PCB 服务失败："+hn(a))}let r=null;try{r=await s.json()}catch{r=null}if(!s.ok||!r||r.ok===!1){let a=r&&typeof r.error=="string"&&r.error?r.error:"请求失败（HTTP "+s.status+"）";throw new Error(a)}return r}function Ti(i,e){let t=String(i||"").trim();if(!t)throw new Error(e);return t}function qi(i,e){return String(e||"").trim()||Wi(i)}async function Eh(i){let e=Ti(i,"缺少工作区路径，无法扫描工程。"),t=await Ai("/projects?workspace="+encodeURIComponent(e));return{workspace:t.workspace||e,projects:Array.isArray(t.projects)?t.projects:[]}}async function Ah(i,e){let t=Ti(i,"缺少工程路径。"),n=qi(t,e),s=["path="+encodeURIComponent(t)];n&&s.push("workspace="+encodeURIComponent(n));let r=await Ai("/project?"+s.join("&"));if(!r||!r.model)throw new Error("宿主没有返回工程数据，请检查工程文件是否可读。");return r.model}async function Th(i,e,t){let n=Ti(i,"缺少工程路径，无法估算报价。"),s=qi(n,t),r={path:n,inputs:e&&typeof e=="object"?e:{}};s&&(r.workspace=s);let a=await Ai("/quote",{method:"POST",body:r});if(!a||!a.quote)throw new Error("宿主没有返回报价数据，请稍后重试。");return a.quote}async function Yi(i,e){let t=Ti(i,"缺少工程路径，无法仿真。"),n=qi(t,e),s=["path="+encodeURIComponent(t)];n&&s.push("workspace="+encodeURIComponent(n));let r=await Ai("/sim-info?"+s.join("&"));if(!r||!r.info)throw new Error("宿主没有返回仿真信息。");return r.info}async function Ch(i,e,t){let n=Ti(i,"缺少工程路径，无法仿真。"),s=qi(n,e),r={path:n,...t&&typeof t=="object"?t:{}};s&&(r.workspace=s);let a=await Ai("/simulate",{method:"POST",body:r});if(!a||!a.result)throw new Error("宿主没有返回仿真结果。");return a.result}async function Rh(i,e,t,n){let s=Ti(i,"缺少工程路径，无法导入模型。"),r=qi(s,e),a={path:s,filename:String(t||"model.lib"),content:String(n||"")};r&&(a.workspace=r);let o=await Ai("/sim-model-import",{method:"POST",body:a});return{models:Array.isArray(o.models)?o.models:[],bindings:o.bindings||{}}}async function Nh(i,e,t){let n=Ti(i,"缺少工程路径，无法删除模型。"),s=qi(n,e),r={path:n,filename:String(t||"")};s&&(r.workspace=s);let a=await Ai("/sim-model-delete",{method:"POST",body:r});return{models:Array.isArray(a.models)?a.models:[],bindings:a.bindings||{}}}var vl=Tt("react/jsx-runtime"),Ph={"circuit-board":["M7 4h10a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3z","M9 9h6v6H9z","M9 2v2","M15 2v2","M9 20v2","M15 20v2","M2 9h2","M2 15h2","M20 9h2","M20 15h2"],refresh:["M21 12a9 9 0 1 1-2.64-6.36","M21 3v6h-6"],reload:["M20 12a8 8 0 1 1-2.34-5.66","M20 4v6h-6"],"chevron-down":["M6 9l6 6 6-6"],"chevron-right":["M9 6l6 6-6 6"],"chevron-up":["M6 15l6-6 6 6"],search:["M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16z","M21 21l-4.3-4.3"],download:["M12 3v12","M7 10l5 5 5-5","M4 20h16"],layers:["M12 3l9 5-9 5-9-5z","M3 13l9 5 9-5"],chip:["M7 7h10v10H7z","M9 3v2","M12 3v2","M15 3v2","M9 19v2","M12 19v2","M15 19v2","M3 9h2","M3 12h2","M3 15h2","M19 9h2","M19 12h2","M19 15h2"],waypoints:["M12 3a2 2 0 1 0 0 4 2 2 0 0 0 0-4","M5 15a2 2 0 1 0 0 4 2 2 0 0 0 0-4","M19 15a2 2 0 1 0 0 4 2 2 0 0 0 0-4","M10.8 6.6 6.2 15.4","M13.2 6.6 17.8 15.4"],shield:["M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z","M9 12l2 2 4-4"],calculator:["M5 3h14v18H5z","M8 7h8","M8 11h.01","M12 11h.01","M16 11h.01","M8 15h.01","M12 15h.01","M16 15h.01","M8 19h.01","M12 19h.01","M16 19h.01"],schematic:["M3 4h18v16H3z","M7 8h4v4H7z","M15 8h3","M15 12h3","M7 16h11"],wave:["M2 12h3l3-8 4 16 3-8h7"],fit:["M4 9V5h4","M20 9V5h-4","M4 15v4h4","M20 15v4h-4"],"zoom-in":["M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13z","M21 21l-5-5","M8 10.5h5","M10.5 8v5"],"zoom-out":["M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13z","M21 21l-5-5","M8 10.5h5"],ruler:["M3 17 17 3l4 4L7 21z","M8 12l2 2","M11 9l2 2","M14 6l2 2"],info:["M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z","M12 11v6","M12 7h.01"],warning:["M12 3 2 20h20L12 3z","M12 9v5","M12 17h.01"],"alert-circle":["M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z","M12 8v5","M12 16h.01"],check:["M20 6 9 17l-5-5"],"check-circle":["M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z","M8 12l3 3 5-6"],folder:["M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"],file:["M6 3h9l4 4v14H6z","M15 3v5h4"],table:["M3 4h18v16H3z","M3 9h18","M3 14h18","M9 4v16","M15 4v16"],close:["M6 6l12 12","M18 6 6 18"],eye:["M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12z","M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z"],"eye-off":["M3 3l18 18","M10.6 10.6a3 3 0 0 0 4.2 4.2","M9.9 5.2A10.7 10.7 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-2.6 3.6","M6.1 6.1A17 17 0 0 0 2 12s3.5 7 10 7a10.6 10.6 0 0 0 4-1.2"],stack:["M4 7h16v13H4z","M7 4h13v13","M9 11h6","M9 15h6"],crosshair:["M12 19a7 7 0 1 0 0-14 7 7 0 0 0 0 14z","M12 2v4","M12 18v4","M2 12h4","M18 12h4"],clock:["M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z","M12 7v5l3 2"],box:["M12 2 21 7v10l-9 5-9-5V7z","M3 7l9 5 9-5","M12 12v10"],plus:["M12 5v14","M5 12h14"],minus:["M5 12h14"]};function Ze(i){let{name:e="info",size:t=16,className:n="",strokeWidth:s=1.8}=i||{},r=Ph[e]||Ph.info;return(0,vl.jsx)("svg",{className:n,width:t,height:t,viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:s,strokeLinecap:"round",strokeLinejoin:"round","aria-hidden":"true",focusable:"false",children:r.map((a,o)=>(0,vl.jsx)("path",{d:a},o))})}var Lt=Tt("react");var Pt=Tt("react");var zf=25.4,Uh=96/zf,Gf=.6,Vf=5;function Ih(i,e,t=24,n=.02,s=200){let r=Number(e&&e.width)||0,a=Number(e&&e.height)||0;if(r<=0||a<=0)return null;let o=Math.max(Number(i&&i.w)||0,.01),c=Math.max(Number(i&&i.h)||0,.01),l=Math.max(r-t*2,40),h=Math.max(a-t*2,40),f=Ei(Math.min(l/o,h/c),n,s),u=Number(i&&i.x)||0,d=Number(i&&i.y)||0;return{scale:f,tx:(r-o*f)/2-u*f,ty:(a-c*f)/2-d*f}}function Fh(i,e,t){return{scale:Ei(Number(i&&i.scale)||1,e,t),tx:Number(i&&i.tx)||0,ty:Number(i&&i.ty)||0}}function Lh(i,e,t,n,s=.02,r=200){let a=Fh(i,s,r),o=Ei(a.scale*(Number(e)||1),s,r),c=o/a.scale;return{scale:o,tx:t-(t-a.tx)*c,ty:n-(n-a.ty)*c}}function Hf(i,e,t,n,s=.02,r=200){let a=Fh(i,s,r),o=Ei(Number(e)||1,s,r),c=o/a.scale;return{scale:o,tx:t-(t-a.tx)*c,ty:n-(n-a.ty)*c}}function qr(i,e,t){let n=i&&i.scale>0?i.scale:1;return{x:(e-i.tx)/n,y:(t-i.ty)/n}}function tn(i,e,t=Gf,n=24){let s=e>0?e:1;return Ei((Number(i)||0)*s,t,n)/s}function Ln(i,e,t=Vf,n=28){let s=e>0?e:1;return Ei((Number(i)||0)*s,t,n)/s}function Yr(i){return(Number(i)||0)/Uh*100}function Zr(i,e=84){let t=i>0?i:1,n=e/t,s=[.01,.02,.05,.1,.2,.5,1,2,5,10,20,50,100,200,500,1e3,2e3],r=s[s.length-1];for(let a of s)if(a>=n){r=a;break}return{mm:r,px:r*t}}function Dh(i){try{return!i||typeof i.closest!="function"?!1:!!i.closest("button,input,label,select,a,textarea")}catch{return!1}}function Wf(i){let[e,t]=(0,Pt.useState)({width:0,height:0});return(0,Pt.useEffect)(()=>{let n=i&&i.current;if(!n)return;let s=()=>{let a=n.clientWidth||0,o=n.clientHeight||0;t(c=>c.width===a&&c.height===o?c:{width:a,height:o})};if(s(),typeof ResizeObserver>"u")return typeof window<"u"&&window.addEventListener("resize",s),()=>{typeof window<"u"&&window.removeEventListener("resize",s)};let r=new ResizeObserver(s);return r.observe(n),()=>r.disconnect()},[i]),e}function Jr(i={}){let e=i.containerRef,t=i.bbox||null,n=Number.isFinite(i.padding)?i.padding:24,s=Number.isFinite(i.minScale)?i.minScale:.02,r=Number.isFinite(i.maxScale)?i.maxScale:200,a=i.onHover,o=Wf(e),[c,l]=(0,Pt.useState)({scale:1,tx:0,ty:0}),[h,f]=(0,Pt.useState)(!1),u=(0,Pt.useRef)(c);u.current=c;let d=(0,Pt.useRef)(a);d.current=a;let m=(0,Pt.useRef)(!1),b=(0,Pt.useRef)(null),p=t?[t.x,t.y,t.w,t.h].map(C=>Number(C)||0).join(","):"",g=(0,Pt.useCallback)(()=>{let C=Ih(t,o,n,s,r);C&&(m.current=!1,l(C))},[p,o.width,o.height,n,s,r]);(0,Pt.useEffect)(()=>{m.current=!1},[p]),(0,Pt.useEffect)(()=>{if(m.current)return;let C=Ih(t,o,n,s,r);C&&l(C)},[p,o.width,o.height,n,s,r]),(0,Pt.useEffect)(()=>{let C=e&&e.current;if(!C||typeof C.addEventListener!="function")return;let R=N=>{typeof N.preventDefault=="function"&&N.preventDefault();let O=C.getBoundingClientRect(),z=N.clientX-O.left,P=N.clientY-O.top,G=N.deltaMode===1?16:N.deltaMode===2?O.height:1,J=Math.exp(-Number(N.deltaY||0)*G*.0015);m.current=!0,l(D=>Lh(D,J,z,P,s,r))};return C.addEventListener("wheel",R,{passive:!1}),()=>C.removeEventListener("wheel",R)},[e,s,r]);let w=(0,Pt.useCallback)(C=>{let R=e&&e.current,N=R?R.clientWidth:o.width,O=R?R.clientHeight:o.height;m.current=!0,l(z=>Lh(z,C,N/2,O/2,s,r))},[e,o.width,o.height,s,r]),_=(0,Pt.useCallback)(C=>{let R=e&&e.current,N=R?R.clientWidth:o.width,O=R?R.clientHeight:o.height;m.current=!0,l(z=>Hf(z,C,N/2,O/2,s,r))},[e,o.width,o.height,s,r]),y=(0,Pt.useCallback)(C=>{if(!C||C.button!==0||Dh(C.target))return;let R=e&&e.current;if(!R)return;let N=u.current;b.current={pointerId:C.pointerId,startX:C.clientX,startY:C.clientY,tx:N.tx,ty:N.ty},f(!0);try{R.setPointerCapture(C.pointerId)}catch{}typeof C.preventDefault=="function"&&C.preventDefault()},[e]),E=(0,Pt.useCallback)(C=>{let R=e&&e.current;if(!R)return;let N=R.getBoundingClientRect();d.current&&d.current(C.clientX-N.left,C.clientY-N.top);let O=b.current;!O||O.pointerId!==C.pointerId||(m.current=!0,l({scale:u.current.scale,tx:O.tx+(C.clientX-O.startX),ty:O.ty+(C.clientY-O.startY)}))},[e]),A=(0,Pt.useCallback)(C=>{let R=b.current;if(!R)return;b.current=null,f(!1);let N=e&&e.current;if(N)try{N.releasePointerCapture(R.pointerId)}catch{}if(N&&d.current&&C){let O=N.getBoundingClientRect();d.current(C.clientX-O.left,C.clientY-O.top)}},[e]),x=(0,Pt.useCallback)(()=>{d.current&&d.current(null,null)},[]),S=(0,Pt.useCallback)(C=>{Dh(C&&C.target)||g()},[g]);return{view:c,size:o,dragging:h,fit:g,zoomBy:w,zoomIn:()=>w(1.3),zoomOut:()=>w(1/1.3),actualSize:()=>_(Uh),handlers:{onPointerDown:y,onPointerMove:E,onPointerUp:A,onPointerCancel:A,onPointerLeave:x,onDoubleClick:S}}}var De=Tt("react/jsx-runtime"),Ds=[],Gh="#10151c",Sl="#d6d8d2",wl="#e8dca0",Vh="#d4af37",Hh="#9aa4b2",Zi="#ffcf6b",_l={"F.Cu":"#c83434","B.Cu":"#4d7fc4"},Oh=["#3aa17e","#b56ec4","#c79a3a","#4aa3c8","#a8a84a","#c46a9a"];function Ri(i){let e=String(i||"");return e?e==="Edge.Cuts"?"edge":e==="F.Cu"||e==="B.Cu"||/^In\d+\.Cu$/i.test(e)?"copper":e.endsWith(".SilkS")?"silkscreen":e.endsWith(".Mask")?"soldermask":e.endsWith(".Paste")?"paste":e.endsWith(".Fab")?"fab":e.endsWith(".CrtYd")?"courtyard":e.startsWith("Dwgs.")||e.startsWith("Cmts.")?"user":e==="via"?"via":"other":"other"}function Ci(i,e){let t=String(i||"");if(!/^#[0-9a-fA-F]{6}$/.test(t))return t;let n=parseInt(t.slice(1,3),16),s=parseInt(t.slice(3,5),16),r=parseInt(t.slice(5,7),16);return"rgba("+n+","+s+","+r+","+e+")"}function kh(i,e){let t=String(i||"");if(_l[t])return _l[t];let n=/^In(\d+)\.Cu$/i.exec(t);if(n){let s=(Number(n[1])-1)%Oh.length;return Oh[s<0?0:s]}return t==="Edge.Cuts"?Sl:t==="F.SilkS"||t==="B.SilkS"?wl:t==="F.Mask"||t==="B.Mask"?"#6f8f5a":t==="F.Paste"||t==="B.Paste"?"#b8a06a":t==="F.Fab"||t==="B.Fab"?"#8c98a8":t==="F.CrtYd"||t==="B.CrtYd"?"#5f6b7c":t.startsWith("Dwgs.")||t.startsWith("Cmts.")||t.startsWith("User.")?"#9aa4b2":e==="copper"?_l["F.Cu"]:e==="silkscreen"?wl:e==="edge"?Sl:e==="soldermask"?"#6f8f5a":e==="paste"?"#b8a06a":e==="fab"?"#8c98a8":e==="courtyard"?"#5f6b7c":"#9aa4b2"}function Xf(i,e){if(i.length>0)return i;let t=new Map;for(let n of e){let s=String(n&&n.layer||"");!s||t.has(s)||t.set(s,{name:s,kind:Ri(s),visible:!0})}return Array.from(t.values())}function yl(i){let e=new Set;for(let t of i){let n=String(t&&t.name||"");if(!n)continue;let s=t.kind||Ri(n);(s==="copper"||s==="silkscreen"||s==="edge")&&t.visible!==!1||e.add(n)}return e}function Ml(i){let e=String(i&&i.layer||"");return e||(i&&i.t==="via"?"via":"")}function Bh(i){if(!Array.isArray(i)||i.length<2)return"";let e=[];for(let t of i)Array.isArray(t)?e.push(Number(t[0])+","+Number(t[1])):t&&typeof t=="object"&&e.push(Number(t.x)+","+Number(t.y));return e.join(" ")}function qf(i){let e=String(i||"").toLowerCase();return e==="left"||e==="start"?"start":e==="right"||e==="end"?"end":"middle"}function El(i){let e=Number(i&&i.sx),t=Number(i&&i.sy),n=Number(i&&i.mx),s=Number(i&&i.my),r=Number(i&&i.ex),a=Number(i&&i.ey);if(![e,t,n,s,r,a].every(S=>Number.isFinite(S)))return"";let o=2*(e*(s-a)+n*(a-t)+r*(t-s));if(Math.abs(o)<1e-9)return"M "+e+" "+t+" L "+n+" "+s+" L "+r+" "+a;let c=e*e+t*t,l=n*n+s*s,h=r*r+a*a,f=(c*(s-a)+l*(a-t)+h*(t-s))/o,u=(c*(r-n)+l*(e-r)+h*(n-e))/o,d=Math.hypot(e-f,t-u),m=Math.PI*2,b=S=>(S%m+m)%m,p=Math.atan2(t-u,e-f),g=Math.atan2(s-u,n-f),w=Math.atan2(a-u,r-f),_=b(g-p),y=b(w-p),E=1,A=y>Math.PI?1:0;if(y<1e-9)return"M "+e+" "+t+" L "+n+" "+s+" L "+r+" "+a;_>y&&(E=0,A=m-y>Math.PI?1:0);let x=S=>Math.round(S*1e3)/1e3;return"M "+x(e)+" "+x(t)+" A "+x(d)+" "+x(d)+" 0 "+A+" "+E+" "+x(r)+" "+x(a)}function zh(i){if(!i)return 50;if(i.t==="zone")return 0;if(i.t==="pad")return 30;if(i.t==="via")return 40;if(i.t==="text")return 70;let e=Ri(i.layer);return e==="edge"?90:e==="silkscreen"?60:e==="soldermask"||e==="paste"||e==="fab"||e==="courtyard"||e==="user"?50:20}function Yf(i){return i?i.t==="pad"||i.t==="via"||i.t==="zone"?!0:Ri(i.layer)==="copper":!1}function Zf(i,e,t){if(!i||typeof i!="object")return null;let n="i"+e,s=t.scale,r=d=>tn(d,s),a=t.colorOf(i.layer||(i.t==="via"?"via":"")),o=typeof i.net=="string"?i.net:"",c=t.highlightNet!==""&&o!==""&&o===t.highlightNet,h=t.highlightNet!==""&&!c&&Yf(i)?.22:1,f=c?Zi:a,u=c?1.8:1;if(i.t==="line")return(0,De.jsx)("line",{x1:Number(i.x1),y1:Number(i.y1),x2:Number(i.x2),y2:Number(i.y2),stroke:f,strokeWidth:r(i.width)*u,strokeLinecap:i.cap==="round"?"round":"butt",opacity:h},n);if(i.t==="rect"){let d=i.fill?typeof i.fill=="string"?i.fill:Ci(f,.28):"none";return(0,De.jsx)("rect",{x:Number(i.x),y:Number(i.y),width:Math.abs(Number(i.w)||0),height:Math.abs(Number(i.h)||0),rx:Number(i.rx)||0,fill:d,stroke:f,strokeWidth:r(i.width),opacity:h},n)}if(i.t==="circle"){let d=Number(i.cx??i.x),m=Number(i.cy??i.y),b=i.fill?typeof i.fill=="string"?i.fill:Ci(f,.28):"none";return(0,De.jsx)("circle",{cx:d,cy:m,r:Math.abs(Number(i.r)||0),fill:b,stroke:f,strokeWidth:r(i.width),opacity:h},n)}if(i.t==="arc")return(0,De.jsx)("path",{d:El(i),fill:"none",stroke:f,strokeWidth:r(i.width)*u,strokeLinecap:"round",opacity:h},n);if(i.t==="poly"){let d=Bh(i.points);return d?i.fill?(0,De.jsx)("polygon",{points:d,fill:typeof i.fill=="string"?i.fill:Ci(f,.28),stroke:f,strokeWidth:r(i.width)*u,strokeLinejoin:"round",opacity:h},n):(0,De.jsx)("polyline",{points:d,fill:"none",stroke:f,strokeWidth:r(i.width)*u,strokeLinecap:i.cap==="round"?"round":"butt",strokeLinejoin:"round",opacity:h},n):null}if(i.t==="zone"){let d=Bh(i.points);if(!d)return null;let m=c?Zi:a;return(0,De.jsx)("polygon",{points:d,fill:Ci(m,c?.4:.22),stroke:Ci(m,.55),strokeWidth:r(.05),strokeLinejoin:"round",opacity:h},n)}if(i.t==="pad")return Jf(i,n,t,c,h);if(i.t==="via"){let d=Math.abs(Number(i.size)||.6),m=Math.abs(Number(i.drill)||0),b=Number(i.x),p=Number(i.y),g=c?Zi:Hh;return(0,De.jsxs)("g",{transform:"translate("+b+" "+p+")",opacity:h,children:[(0,De.jsx)("circle",{r:d/2,fill:g,stroke:"#0b1016",strokeWidth:r(.06)}),m>0?(0,De.jsx)("circle",{r:m/2,fill:Gh}):null]},n)}if(i.t==="text"){let d=Ln(i.height||1,s),m=Number(i.angle)||0,b=m?"rotate("+m+" "+Number(i.x)+" "+Number(i.y)+")":void 0;return(0,De.jsx)("text",{x:Number(i.x),y:Number(i.y),fill:a,fontSize:d,textAnchor:qf(i.align),dominantBaseline:"central",transform:b,style:{fontFamily:"var(--font-sans)"},opacity:h,children:String(i.text===void 0||i.text===null?"":i.text)},n)}return null}function Jf(i,e,t,n,s){let r=t.scale,a=_=>tn(_,r),o=Number(i.x),c=Number(i.y),l=Math.abs(Number(i.w)||0),h=Math.abs(Number(i.h)||0),f=Number(i.angle)||0,u=String(i.shape||"rect").toLowerCase(),d=n?Zi:Vh,m=n?"#fff0c2":"rgba(8,12,18,0.55)",b=a(.06),p=Number(i.rx),g=null;if(u==="circle")g=(0,De.jsx)("ellipse",{rx:l/2,ry:h/2,fill:d,stroke:m,strokeWidth:b});else if(u==="oval"){let _=Math.min(l,h)/2;g=(0,De.jsx)("rect",{x:-l/2,y:-h/2,width:l,height:h,rx:_,fill:d,stroke:m,strokeWidth:b})}else if(u==="roundrect"){let _=Number.isFinite(p)&&p>0?p:Math.min(l,h)*.25;g=(0,De.jsx)("rect",{x:-l/2,y:-h/2,width:l,height:h,rx:_,fill:d,stroke:m,strokeWidth:b})}else if(u==="trapezoid"){let _=Math.min(l,h)*.22,y=-l/2+_+","+-h/2+" "+l/2+","+-h/2+" "+l/2+","+h/2+" "+-l/2+","+h/2;g=(0,De.jsx)("polygon",{points:y,fill:d,stroke:m,strokeWidth:b})}else u==="custom"?g=(0,De.jsx)("rect",{x:-l/2,y:-h/2,width:l,height:h,rx:Math.min(l,h)*.08,fill:d,stroke:m,strokeWidth:b}):g=(0,De.jsx)("rect",{x:-l/2,y:-h/2,width:l,height:h,fill:d,stroke:m,strokeWidth:b});let w=Math.abs(Number(i.drill)||0);return(0,De.jsxs)("g",{transform:"translate("+o+" "+c+")"+(f?" rotate("+f+")":""),opacity:s,children:[g,w>0?(0,De.jsx)("circle",{r:w/2,fill:Gh}):null]},e)}function $f(){return[{label:"铜层",color:"#c83434"},{label:"丝印",color:wl},{label:"板框",color:Sl},{label:"焊盘",color:Vh},{label:"过孔",color:Hh}]}function Wh(i){let e=i&&i.model?i.model:null,t=i&&i.highlightNet?i.highlightNet:"",n=i&&Array.isArray(i.highlightRefs)?i.highlightRefs:Ds,s=e&&e.board?e.board:null,r=e&&e.pcb?e.pcb:{},a=Array.isArray(r.items)?r.items:Ds,o=Array.isArray(s&&s.layers)?s.layers:Ds,c=Array.isArray(r.footprints)?r.footprints:Ds,l=(0,Lt.useMemo)(()=>Xf(o,a),[o,a]),h=l.map(oe=>oe.name).join("|"),[f,u]=(0,Lt.useState)(()=>yl(l)),[d,m]=(0,Lt.useState)(!0),[b,p]=(0,Lt.useState)(null);(0,Lt.useEffect)(()=>{u(yl(l))},[h]);let g=(0,Lt.useMemo)(()=>{let oe=new Map;for(let de of l)oe.set(de.name,de.kind||Ri(de.name));return oe},[h]),w=(0,Lt.useCallback)(oe=>kh(oe,g.get(oe)),[g]),_=(0,Lt.useMemo)(()=>{let oe=new Map;for(let de of a)oe.set(Ml(de),(oe.get(Ml(de))||0)+1);return oe},[a]),y=(0,Lt.useMemo)(()=>s&&s.bbox&&Number(s.bbox.w)>0&&Number(s.bbox.h)>0?s.bbox:Xr(a),[s,a]),E=(0,Lt.useRef)(null),A=(0,Lt.useCallback)((oe,de)=>{p(oe==null?null:{px:oe,py:de})},[]),x=Jr({containerRef:E,bbox:y,padding:28,onHover:A}),S=Math.max(Math.round(x.view.scale*1e3)/1e3,.001),C=(0,Lt.useMemo)(()=>{for(let oe of l)if((oe.kind||Ri(oe.name))==="copper"&&!f.has(oe.name))return!0;return!1},[l,f]),R=(0,Lt.useMemo)(()=>{let oe=[],de=[];for(let H=0;H<a.length;H++){let he=a[H];if(!(!he||typeof he!="object")){if(he.t==="via"){if(!C)continue}else{let ve=Ml(he);if(ve&&f.has(ve))continue}de.push({item:he,index:H})}}de.sort((H,he)=>zh(H.item)-zh(he.item)||H.index-he.index);for(let H of de){let he=Zf(H.item,H.index,{scale:S,colorOf:w,highlightNet:t});he&&oe.push(he)}return oe},[a,f,C,S,t,w]),N=(0,Lt.useMemo)(()=>{if(!n.length)return Ds;let oe=new Set(n),de=[];for(let H of c){if(!H||!oe.has(H.ref))continue;let he=Math.max(2,20/S);de.push((0,De.jsxs)("g",{children:[(0,De.jsx)("circle",{cx:Number(H.x),cy:Number(H.y),r:he,fill:"none",stroke:Zi,strokeWidth:tn(.24,S),strokeDasharray:tn(2.2,S)+" "+tn(1.4,S)}),(0,De.jsx)("text",{x:Number(H.x),y:Number(H.y)-he-tn(1.6,S),fill:Zi,fontSize:Ln(1.1,S),textAnchor:"middle",style:{fontFamily:"var(--font-mono)"},children:H.ref})]},"fp-"+H.ref))}return de},[c,n,S]),O=(0,Lt.useCallback)(oe=>{u(de=>{let H=new Set(de);return H.has(oe)?H.delete(oe):H.add(oe),H})},[]),z=(0,Lt.useCallback)(()=>u(new Set),[]),P=(0,Lt.useCallback)(()=>u(yl(l)),[h]),G=b?qr(x.view,b.px,b.py):null,J=Zr(x.view.scale),D=Number(s&&s.bbox&&s.bbox.w)||0,K=Number(s&&s.bbox&&s.bbox.h)||0,q=!!(s&&(s.bbox||a.length>0)),j=Math.max(x.size.width,1),se=Math.max(x.size.height,1);return(0,De.jsxs)("div",{className:"fpcb-canvas"+(x.dragging?" is-dragging":""),ref:E,...x.handlers,children:[(0,De.jsx)("svg",{className:"fpcb-svg",width:"100%",height:"100%",viewBox:"0 0 "+j+" "+se,preserveAspectRatio:"xMidYMid meet",role:"img","aria-label":"PCB 布局预览",children:(0,De.jsxs)("g",{transform:"translate("+x.view.tx+" "+x.view.ty+") scale("+x.view.scale+")",children:[R,N]})}),(0,De.jsxs)("div",{className:"fpcb-canvas-tools",role:"group","aria-label":"视图操作",children:[(0,De.jsx)("button",{type:"button",className:"fpcb-tool",title:"适配（双击画布）","aria-label":"适配画布",onClick:x.fit,children:(0,De.jsx)(Ze,{name:"fit",size:15})}),(0,De.jsx)("button",{type:"button",className:"fpcb-tool",title:"放大","aria-label":"放大",onClick:x.zoomIn,children:(0,De.jsx)(Ze,{name:"zoom-in",size:15})}),(0,De.jsx)("button",{type:"button",className:"fpcb-tool",title:"缩小","aria-label":"缩小",onClick:x.zoomOut,children:(0,De.jsx)(Ze,{name:"zoom-out",size:15})}),(0,De.jsx)("button",{type:"button",className:"fpcb-tool fpcb-tool--text",title:"1:1 实际尺寸（96 dpi）","aria-label":"1 比 1 实际尺寸",onClick:x.actualSize,children:"1:1"}),(0,De.jsx)("button",{type:"button",className:"fpcb-tool"+(d?" is-on":""),title:"图层显隐","aria-label":"图层显隐","aria-pressed":d,onClick:()=>m(oe=>!oe),children:(0,De.jsx)(Ze,{name:"layers",size:15})})]}),d?(0,De.jsxs)("div",{className:"fpcb-legend",role:"group","aria-label":"图层显隐",children:[(0,De.jsxs)("div",{className:"fpcb-legend-head",children:[(0,De.jsx)("span",{className:"fpcb-legend-title",children:"图层"}),(0,De.jsx)("button",{type:"button",className:"fpcb-legend-action",onClick:z,children:"全显"}),(0,De.jsx)("button",{type:"button",className:"fpcb-legend-action",onClick:P,children:"默认"})]}),(0,De.jsxs)("div",{className:"fpcb-legend-list",children:[l.map(oe=>{let de=String(oe.name||""),H=oe.kind||Ri(de),he=!f.has(de);return(0,De.jsxs)("label",{className:"fpcb-legend-item",children:[(0,De.jsx)("input",{type:"checkbox",checked:he,onChange:()=>O(de)}),(0,De.jsx)("span",{className:"fpcb-legend-swatch",style:{background:kh(de,H)}}),(0,De.jsx)("span",{className:"fpcb-legend-name",title:de,children:de}),(0,De.jsx)("span",{className:"fpcb-legend-count",children:we(_.get(de)||0,0)})]},de)}),l.length===0?(0,De.jsx)("span",{className:"fpcb-legend-empty",children:"没有图层信息"}):null]})]}):null,a.length===0?(0,De.jsxs)("div",{className:"fpcb-canvas-empty",children:[(0,De.jsx)(Ze,{name:"circuit-board",size:26}),(0,De.jsx)("strong",{children:"没有可渲染的 PCB 图元"}),(0,De.jsx)("span",{children:q?"工程有板框信息，但解析结果没有图元。":"该工程没有可解析的 .kicad_pcb / .epcb2，或 PCB 文件为空。"})]}):null,(0,De.jsxs)("div",{className:"fpcb-canvas-foot",children:[(0,De.jsx)("span",{className:"fpcb-foot-item fpcb-mono",title:"光标坐标",children:G?we(G.x,2)+", "+we(G.y,2)+" mm":"— , — mm"}),(0,De.jsxs)("span",{className:"fpcb-foot-item",children:["板框 ",we(D,2)," × ",we(K,2)," mm"]}),(0,De.jsxs)("span",{className:"fpcb-foot-item",children:["缩放 ",we(Yr(x.view.scale),0),"%"]}),(0,De.jsxs)("span",{className:"fpcb-foot-item fpcb-foot-scale",children:[(0,De.jsx)("i",{style:{width:Math.max(12,Math.round(J.px))+"px"}}),(0,De.jsxs)("em",{children:[J.mm>=1?we(J.mm,0):we(J.mm,2)," mm"]})]}),(0,De.jsxs)("span",{className:"fpcb-foot-item",children:["图元 ",we(a.length,0)]}),(0,De.jsx)("span",{className:"fpcb-foot-legend",children:$f().map(oe=>(0,De.jsxs)("span",{className:"fpcb-foot-legend-item",children:[(0,De.jsx)("i",{style:{background:oe.color}}),oe.label]},oe.label))})]})]})}var Xn=Tt("react");var Ke=Tt("react/jsx-runtime"),Xh=[],Mt={wire:"#2f8f4e",pin:"#aa3333",fill:"#f2e6a8",outline:"#8a1f1f",label:"#2f6fed",junction:"#2f8f4e",text:"#d8d2c0",sheet:"#8a1f1f"};function Kf(i){if(!i)return Mt.outline;if(i.t==="pin")return Mt.pin;if(i.t==="junction")return Mt.junction;if(i.t==="label")return Mt.label;if(i.t==="sheet")return Mt.sheet;if(i.t==="text")return Mt.text;let e=String(i.layer||"");return e==="sch-wire"?Mt.wire:e==="sch-pin"?Mt.pin:Mt.outline}function qh(i){return i?i.t==="sheet"?5:i.layer==="sch-fill"||i.fill===!0?10:i.t==="line"||i.t==="rect"||i.t==="circle"||i.t==="arc"||i.t==="poly"?i.layer==="sch-wire"?30:20:i.t==="pin"?40:i.t==="junction"?50:i.t==="label"?60:i.t==="text"?70:25:40}function jf(i){if(!Array.isArray(i)||i.length<2)return"";let e=[];for(let t of i)Array.isArray(t)?e.push(Number(t[0])+","+Number(t[1])):t&&typeof t=="object"&&e.push(Number(t.x)+","+Number(t.y));return e.join(" ")}function Qf(i){return i>.35?"start":i<-.35?"end":"middle"}function ep(i,e,t){let n=Number(i.x),s=Number(i.y),r=Number(i.x2),a=Number(i.y2);if(![n,s,r,a].every(_=>Number.isFinite(_)))return null;let o=tn(i.width||.15,t,.6,2.4),c=r-n,l=a-s,h=Math.hypot(c,l)||1,f=c/h,u=l/h,d=-u,m=f,b=Ln(.85,t,5,12),p=Ln(1.05,t,5.5,14),g=i.number===void 0||i.number===null?"":String(i.number),w=i.name===void 0||i.name===null?"":String(i.name);return(0,Ke.jsxs)("g",{children:[(0,Ke.jsx)("line",{x1:n,y1:s,x2:r,y2:a,stroke:Mt.pin,strokeWidth:o,strokeLinecap:"round"}),g?(0,Ke.jsx)("text",{x:n+c*.5+d*.62,y:s+l*.5+m*.62,fill:Mt.pin,fontSize:b,textAnchor:"middle",dominantBaseline:"central",style:{fontFamily:"var(--font-mono)"},children:g}):null,w?(0,Ke.jsx)("text",{x:r+f*.72,y:a+u*.72,fill:Mt.pin,fontSize:p,textAnchor:Qf(f),dominantBaseline:"central",style:{fontFamily:"var(--font-sans)"},children:w}):null]},"pin"+e)}function tp(i,e,t){if(!i||typeof i!="object")return null;let n=t.scale,s="s"+e,r=Kf(i),a=tn(i.width||.15,n,.6,2.4);if(i.t==="pin")return ep(i,e,n);if(i.t==="junction"){let c=Math.max(.36,2.8/n);return(0,Ke.jsx)("circle",{cx:Number(i.x),cy:Number(i.y),r:c,fill:Mt.junction,stroke:Mt.junction,strokeWidth:tn(.08,n)},s)}if(i.t==="label"){let c=Ln(i.height||1.15,n,5.5,14),l=Number(i.angle)||0,h=String(i.kind||"local"),f=String(i.text===void 0||i.text===null?"":i.text),u=c*.62,d=Math.max(c*1.4,f.length*u+c*.7),m=c*1.45,b=h==="global"?-m*.55:h==="hier"?m*.55:0,p=l===180||l===90,g=p?Number(i.x)-d:Number(i.x),w=Number(i.y)+b-m/2;return(0,Ke.jsxs)("g",{transform:l?"rotate("+l+" "+Number(i.x)+" "+Number(i.y)+")":void 0,children:[(0,Ke.jsx)("rect",{x:g,y:w,width:d,height:m,rx:m/2,fill:"var(--surface)",fillOpacity:"0.92",stroke:Mt.label,strokeOpacity:"0.45",strokeWidth:tn(.06,n)}),(0,Ke.jsx)("text",{x:p?Number(i.x)-c*.35:Number(i.x)+c*.35,y:Number(i.y)+b,fill:Mt.label,fontSize:c,textAnchor:p?"end":"start",dominantBaseline:"central",style:{fontFamily:"var(--font-sans)",fontWeight:h==="global"?600:400},children:f})]},s)}if(i.t==="sheet"){let c=Number(i.x),l=Number(i.y),h=Math.abs(Number(i.w)||0),f=Math.abs(Number(i.h)||0);return(0,Ke.jsxs)("g",{children:[(0,Ke.jsx)("rect",{x:c,y:l,width:h,height:f,fill:"none",stroke:Mt.sheet,strokeWidth:a,strokeDasharray:tn(1.4,n)+" "+tn(.9,n)}),i.name?(0,Ke.jsx)("text",{x:c+tn(.4,n),y:l+Ln(1.2,n),fill:Mt.label,fontSize:Ln(1.2,n,5.5,14),dominantBaseline:"central",style:{fontFamily:"var(--font-sans)"},children:String(i.name)}):null]},s)}if(i.t==="text"){let c=Number(i.angle)||0;return(0,Ke.jsx)("text",{x:Number(i.x),y:Number(i.y),fill:Mt.text,fontSize:Ln(i.height||1.2,n,5.5,16),textAnchor:"middle",dominantBaseline:"central",transform:c?"rotate("+c+" "+Number(i.x)+" "+Number(i.y)+")":void 0,style:{fontFamily:"var(--font-sans)"},children:String(i.text===void 0||i.text===null?"":i.text)},s)}let o=i.layer==="sch-fill"||i.fill?Ci(Mt.fill,.5):"none";if(i.t==="line")return(0,Ke.jsx)("line",{x1:Number(i.x1),y1:Number(i.y1),x2:Number(i.x2),y2:Number(i.y2),stroke:r,strokeWidth:a,strokeLinecap:"round"},s);if(i.t==="rect")return(0,Ke.jsx)("rect",{x:Number(i.x),y:Number(i.y),width:Math.abs(Number(i.w)||0),height:Math.abs(Number(i.h)||0),rx:Number(i.rx)||0,fill:o,stroke:r,strokeWidth:a},s);if(i.t==="circle")return(0,Ke.jsx)("circle",{cx:Number(i.cx??i.x),cy:Number(i.cy??i.y),r:Math.abs(Number(i.r)||0),fill:o,stroke:r,strokeWidth:a},s);if(i.t==="arc")return(0,Ke.jsx)("path",{d:El(i),fill:"none",stroke:r,strokeWidth:a,strokeLinecap:"round"},s);if(i.t==="poly"){let c=jf(i.points);return c?i.fill?(0,Ke.jsx)("polygon",{points:c,fill:o,stroke:r,strokeWidth:a,strokeLinejoin:"round"},s):(0,Ke.jsx)("polyline",{points:c,fill:"none",stroke:r,strokeWidth:a,strokeLinecap:"round",strokeLinejoin:"round"},s):null}return null}function np(){return[{label:"连线",color:Mt.wire},{label:"引脚",color:Mt.pin},{label:"符号",color:Mt.outline},{label:"填充",color:Mt.fill},{label:"标签",color:Mt.label},{label:"节点",color:Mt.junction}]}function Yh(i){let e=i&&i.model?i.model:null,t=e&&e.schematic?e.schematic:{},n=Array.isArray(t.items)?t.items:Xh,s=Array.isArray(t.symbols)?t.symbols:Xh,r=(0,Xn.useRef)(null),[a,o]=(0,Xn.useState)(null),c=(0,Xn.useMemo)(()=>t.bbox&&Number(t.bbox.w)>0&&Number(t.bbox.h)>0?t.bbox:Xr(n),[t,n]),l=(0,Xn.useCallback)((_,y)=>{o(_==null?null:{px:_,py:y})},[]),h=Jr({containerRef:r,bbox:c,padding:30,onHover:l}),f=Math.max(Math.round(h.view.scale*1e3)/1e3,.001),u=(0,Xn.useMemo)(()=>{let _=n.map((E,A)=>({item:E,index:A}));_.sort((E,A)=>qh(E.item)-qh(A.item)||E.index-A.index);let y=[];for(let E of _){let A=tp(E.item,E.index,{scale:f});A&&y.push(A)}return y},[n,f]),d=a?qr(h.view,a.px,a.py):null,m=Zr(h.view.scale),b=Number(t.bbox&&t.bbox.w)||0,p=Number(t.bbox&&t.bbox.h)||0,g=Math.max(h.size.width,1),w=Math.max(h.size.height,1);return(0,Ke.jsxs)("div",{className:"fpcb-canvas"+(h.dragging?" is-dragging":""),ref:r,...h.handlers,children:[(0,Ke.jsx)("svg",{className:"fpcb-svg",width:"100%",height:"100%",viewBox:"0 0 "+g+" "+w,preserveAspectRatio:"xMidYMid meet",role:"img","aria-label":"原理图预览",children:(0,Ke.jsx)("g",{transform:"translate("+h.view.tx+" "+h.view.ty+") scale("+h.view.scale+")",children:u})}),(0,Ke.jsxs)("div",{className:"fpcb-canvas-tools",role:"group","aria-label":"视图操作",children:[(0,Ke.jsx)("button",{type:"button",className:"fpcb-tool",title:"适配（双击画布）","aria-label":"适配画布",onClick:h.fit,children:(0,Ke.jsx)(Ze,{name:"fit",size:15})}),(0,Ke.jsx)("button",{type:"button",className:"fpcb-tool",title:"放大","aria-label":"放大",onClick:h.zoomIn,children:(0,Ke.jsx)(Ze,{name:"zoom-in",size:15})}),(0,Ke.jsx)("button",{type:"button",className:"fpcb-tool",title:"缩小","aria-label":"缩小",onClick:h.zoomOut,children:(0,Ke.jsx)(Ze,{name:"zoom-out",size:15})}),(0,Ke.jsx)("button",{type:"button",className:"fpcb-tool fpcb-tool--text",title:"1:1 实际尺寸（96 dpi）","aria-label":"1 比 1 实际尺寸",onClick:h.actualSize,children:"1:1"})]}),n.length===0?(0,Ke.jsxs)("div",{className:"fpcb-canvas-empty",children:[(0,Ke.jsx)(Ze,{name:"schematic",size:26}),(0,Ke.jsx)("strong",{children:"没有可渲染的原理图图元"}),(0,Ke.jsx)("span",{children:s.length>0?"工程有符号数据，但解析结果没有图元。":"该工程没有可解析的 .kicad_sch / .esch2，或原理图为空。"})]}):null,(0,Ke.jsxs)("div",{className:"fpcb-canvas-foot",children:[(0,Ke.jsx)("span",{className:"fpcb-foot-item fpcb-mono",title:"光标坐标",children:d?we(d.x,2)+", "+we(d.y,2)+" mm":"— , — mm"}),(0,Ke.jsx)("span",{className:"fpcb-foot-item",title:"原理图用同名网络标签连接（全局标签）",children:"同名标签即相连"}),(0,Ke.jsxs)("span",{className:"fpcb-foot-item",children:["图纸 ",we(b,1)," × ",we(p,1)," mm"]}),(0,Ke.jsxs)("span",{className:"fpcb-foot-item",children:["缩放 ",we(Yr(h.view.scale),0),"%"]}),(0,Ke.jsxs)("span",{className:"fpcb-foot-item fpcb-foot-scale",children:[(0,Ke.jsx)("i",{style:{width:Math.max(12,Math.round(m.px))+"px"}}),(0,Ke.jsxs)("em",{children:[m.mm>=1?we(m.mm,0):we(m.mm,2)," mm"]})]}),(0,Ke.jsxs)("span",{className:"fpcb-foot-item",children:["图元 ",we(n.length,0)]}),(0,Ke.jsx)("span",{className:"fpcb-foot-legend",children:np().map(_=>(0,Ke.jsxs)("span",{className:"fpcb-foot-legend-item",children:[(0,Ke.jsx)("i",{style:{background:_.color}}),_.label]},_.label))})]})]})}var ln=If(Tt("react"),1);var Nu=0,hc=1,Pu=2;var Cr=1,xo=2,As=3,bi=0,on=1,zn=2,Bi=0,Ts=1,uc=2,dc=3,fc=4,Iu=5;var zi=100,Lu=101,Du=102,Uu=103,Fu=104,Ou=200,ku=201,Bu=202,zu=203,pc=204,mc=205,Gu=206,Vu=207,Hu=208,Wu=209,Xu=210,qu=211,Yu=212,Zu=213,Ju=214,Ra=0,Na=1,Pa=2,fs=3,Ia=4,La=5,Da=6,Ua=7,gc=0,$u=1,Ku=2,Gn=0,xc=1,bc=2,vc=3,_c=4,yc=5,Mc=6,Sc=7;var wc=300,Gi=301,Cs=302,bo=303,vo=304,Ui=1e3,Fn=1001,Fa=1002,Vt=1003,ju=1004;var Rr=1005;var rn=1006,_o=1007;var ni=1008;var cn=1009,Ec=1010,Ac=1011,Rs=1012,yo=1013,Rn=1014,Nn=1015,Pn=1016,Mo=1017,So=1018,Vi=1020,Tc=35902,Cc=35899,Rc=1021,Nc=1022,In=1023,Qn=1026,ii=1027,Pc=1028,wo=1029,vi=1030,Eo=1031;var Ao=1033,Nr=33776,Pr=33777,Ir=33778,Lr=33779,To=35840,Co=35841,Ro=35842,No=35843,Po=36196,Io=37492,Lo=37496,Do=37488,Uo=37489,Dr=37490,Fo=37491,Oo=37808,ko=37809,Bo=37810,zo=37811,Go=37812,Vo=37813,Ho=37814,Wo=37815,Xo=37816,qo=37817,Yo=37818,Zo=37819,Jo=37820,$o=37821,Ko=36492,jo=36494,Qo=36495,el=36283,tl=36284,Ur=36285,nl=36286;var Ys=2300,Oa=2301,Aa=2302,Ql=2303,ec=2400,tc=2401,nc=2402;var Qu=3200;var il=0,ed=1,si="",fn="srgb",Zs="srgb-linear",Js="linear",mt="srgb";var Ta=7680;var td=519,nd=512,id=513,sd=514,Ic=515,rd=516,ad=517,Lc=518,Dc=519,Uc=35044;var Fc="300 es",vn=2e3,ps=2001;function ip(i){for(let e=i.length-1;e>=0;--e)if(i[e]>=65535)return!0;return!1}function sp(i){return ArrayBuffer.isView(i)&&!(i instanceof DataView)}function $s(i){return document.createElementNS("http://www.w3.org/1999/xhtml",i)}function od(){let i=$s("canvas");return i.style.display="block",i}var Zh={},ms=null;function Ks(...i){let e="THREE."+i.shift();ms?ms("log",e,...i):console.log(e,...i)}function ld(i){let e=i[0];if(typeof e=="string"&&e.startsWith("TSL:")){let t=i[1];t&&t.isStackTrace?i[0]+=" "+t.getLocation():i[1]='Stack trace not available. Enable "THREE.Node.captureStackTrace" to capture stack traces.'}return i}function Xe(...i){i=ld(i);let e="THREE."+i.shift();if(ms)ms("warn",e,...i);else{let t=i[0];t&&t.isStackTrace?console.warn(t.getError(e)):console.warn(e,...i)}}function Ye(...i){i=ld(i);let e="THREE."+i.shift();if(ms)ms("error",e,...i);else{let t=i[0];t&&t.isStackTrace?console.error(t.getError(e)):console.error(e,...i)}}function Ws(...i){let e=i.join(" ");e in Zh||(Zh[e]=!0,Xe(...i))}function cd(i,e,t){return new Promise(function(n,s){function r(){switch(i.clientWaitSync(e,i.SYNC_FLUSH_COMMANDS_BIT,0)){case i.WAIT_FAILED:s();break;case i.TIMEOUT_EXPIRED:setTimeout(r,t);break;default:n()}}setTimeout(r,t)})}var hd={[Ra]:Ra,[Pa]:Da,[Ia]:Ia,[fs]:La,[Na]:Na,[Da]:Pa,[Ua]:Ua,[La]:fs},On=class{addEventListener(e,t){this._listeners===void 0&&(this._listeners={});let n=this._listeners;n[e]===void 0&&(n[e]=[]),n[e].indexOf(t)===-1&&n[e].push(t)}hasEventListener(e,t){let n=this._listeners;return n===void 0?!1:n[e]!==void 0&&n[e].indexOf(t)!==-1}removeEventListener(e,t){let n=this._listeners;if(n===void 0)return;let s=n[e];if(s!==void 0){let r=s.indexOf(t);r!==-1&&s.splice(r,1)}}dispatchEvent(e){let t=this._listeners;if(t===void 0)return;let n=t[e.type];if(n!==void 0){e.target=this;let s=n.slice(0);for(let r=0,a=s.length;r<a;r++)s[r].call(this,e);e.target=null}}},$t=["00","01","02","03","04","05","06","07","08","09","0a","0b","0c","0d","0e","0f","10","11","12","13","14","15","16","17","18","19","1a","1b","1c","1d","1e","1f","20","21","22","23","24","25","26","27","28","29","2a","2b","2c","2d","2e","2f","30","31","32","33","34","35","36","37","38","39","3a","3b","3c","3d","3e","3f","40","41","42","43","44","45","46","47","48","49","4a","4b","4c","4d","4e","4f","50","51","52","53","54","55","56","57","58","59","5a","5b","5c","5d","5e","5f","60","61","62","63","64","65","66","67","68","69","6a","6b","6c","6d","6e","6f","70","71","72","73","74","75","76","77","78","79","7a","7b","7c","7d","7e","7f","80","81","82","83","84","85","86","87","88","89","8a","8b","8c","8d","8e","8f","90","91","92","93","94","95","96","97","98","99","9a","9b","9c","9d","9e","9f","a0","a1","a2","a3","a4","a5","a6","a7","a8","a9","aa","ab","ac","ad","ae","af","b0","b1","b2","b3","b4","b5","b6","b7","b8","b9","ba","bb","bc","bd","be","bf","c0","c1","c2","c3","c4","c5","c6","c7","c8","c9","ca","cb","cc","cd","ce","cf","d0","d1","d2","d3","d4","d5","d6","d7","d8","d9","da","db","dc","dd","de","df","e0","e1","e2","e3","e4","e5","e6","e7","e8","e9","ea","eb","ec","ed","ee","ef","f0","f1","f2","f3","f4","f5","f6","f7","f8","f9","fa","fb","fc","fd","fe","ff"];var Ca=Math.PI/180,ka=180/Math.PI;function _i(){let i=Math.random()*4294967295|0,e=Math.random()*4294967295|0,t=Math.random()*4294967295|0,n=Math.random()*4294967295|0;return($t[i&255]+$t[i>>8&255]+$t[i>>16&255]+$t[i>>24&255]+"-"+$t[e&255]+$t[e>>8&255]+"-"+$t[e>>16&15|64]+$t[e>>24&255]+"-"+$t[t&63|128]+$t[t>>8&255]+"-"+$t[t>>16&255]+$t[t>>24&255]+$t[n&255]+$t[n>>8&255]+$t[n>>16&255]+$t[n>>24&255]).toLowerCase()}function ot(i,e,t){return Math.max(e,Math.min(t,i))}function rp(i,e){return(i%e+e)%e}function Al(i,e,t){return(1-t)*i+t*e}function ud(i){return Math.pow(2,Math.floor(Math.log(i)/Math.LN2))}function sl(i){switch(i.constructor){case Uint32Array:return 4294967295;case Uint16Array:return 65535;case Uint8Array:case Uint8ClampedArray:return 255;case Int32Array:return 2147483647;case Int16Array:return 32767;case Int8Array:return 127;default:return}}function dd(i,e){if(e.constructor===Float32Array)return i;let t=sl(e);if(t===void 0)throw new Error("THREE.MathUtils: Invalid component type.");return Math.max(i/t,-1)}function fd(i,e){if(e.constructor===Float32Array)return i;let t=sl(e);if(t===void 0)throw new Error("THREE.MathUtils: Invalid component type.");return Math.round(i*t)}var Me=class{static{this.prototype.isVector2=!0}constructor(e=0,t=0){this.x=e,this.y=t}get width(){return this.x}set width(e){this.x=e}get height(){return this.y}set height(e){this.y=e}set(e,t){return this.x=e,this.y=t,this}setScalar(e){return this.x=e,this.y=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;default:throw new Error("THREE.Vector2: index is out of range: "+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;default:throw new Error("THREE.Vector2: index is out of range: "+e)}}clone(){return new this.constructor(this.x,this.y)}copy(e){return this.x=e.x,this.y=e.y,this}add(e){return this.x+=e.x,this.y+=e.y,this}addScalar(e){return this.x+=e,this.y+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this}subScalar(e){return this.x-=e,this.y-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this}multiply(e){return this.x*=e.x,this.y*=e.y,this}multiplyScalar(e){return this.x*=e,this.y*=e,this}divide(e){return this.x/=e.x,this.y/=e.y,this}divideScalar(e){return this.multiplyScalar(1/e)}applyMatrix3(e){let t=this.x,n=this.y,s=e.elements;return this.x=s[0]*t+s[3]*n+s[6],this.y=s[1]*t+s[4]*n+s[7],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this}clamp(e,t){return this.x=ot(this.x,e.x,t.x),this.y=ot(this.y,e.y,t.y),this}clampScalar(e,t){return this.x=ot(this.x,e,t),this.y=ot(this.y,e,t),this}clampLength(e,t){let n=this.length();return this.divideScalar(n||1).multiplyScalar(ot(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this}negate(){return this.x=-this.x,this.y=-this.y,this}dot(e){return this.x*e.x+this.y*e.y}cross(e){return this.x*e.y-this.y*e.x}lengthSq(){return this.x*this.x+this.y*this.y}length(){return Math.sqrt(this.x*this.x+this.y*this.y)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)}normalize(){return this.divideScalar(this.length()||1)}angle(){return Math.atan2(-this.y,-this.x)+Math.PI}angleTo(e){let t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;let n=this.dot(e)/t;return Math.acos(ot(n,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){let t=this.x-e.x,n=this.y-e.y;return t*t+n*n}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this}equals(e){return e.x===this.x&&e.y===this.y}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this}rotateAround(e,t){let n=Math.cos(t),s=Math.sin(t),r=this.x-e.x,a=this.y-e.y;return this.x=r*n-a*s+e.x,this.y=r*s+a*n+e.y,this}random(){return this.x=Math.random(),this.y=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y}},kn=class{constructor(e=0,t=0,n=0,s=1){this.isQuaternion=!0,this._x=e,this._y=t,this._z=n,this._w=s}static slerpFlat(e,t,n,s,r,a,o){let c=n[s+0],l=n[s+1],h=n[s+2],f=n[s+3],u=r[a+0],d=r[a+1],m=r[a+2],b=r[a+3];if(f!==b||c!==u||l!==d||h!==m){let p=c*u+l*d+h*m+f*b;p<0&&(u=-u,d=-d,m=-m,b=-b,p=-p);let g=1-o;if(p<.9995){let w=Math.acos(p),_=Math.sin(w);g=Math.sin(g*w)/_,o=Math.sin(o*w)/_,c=c*g+u*o,l=l*g+d*o,h=h*g+m*o,f=f*g+b*o}else{c=c*g+u*o,l=l*g+d*o,h=h*g+m*o,f=f*g+b*o;let w=1/Math.sqrt(c*c+l*l+h*h+f*f);c*=w,l*=w,h*=w,f*=w}}e[t]=c,e[t+1]=l,e[t+2]=h,e[t+3]=f}static multiplyQuaternionsFlat(e,t,n,s,r,a){let o=n[s],c=n[s+1],l=n[s+2],h=n[s+3],f=r[a],u=r[a+1],d=r[a+2],m=r[a+3];return e[t]=o*m+h*f+c*d-l*u,e[t+1]=c*m+h*u+l*f-o*d,e[t+2]=l*m+h*d+o*u-c*f,e[t+3]=h*m-o*f-c*u-l*d,e}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get w(){return this._w}set w(e){this._w=e,this._onChangeCallback()}set(e,t,n,s){return this._x=e,this._y=t,this._z=n,this._w=s,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._w)}copy(e){return this._x=e.x,this._y=e.y,this._z=e.z,this._w=e.w,this._onChangeCallback(),this}setFromEuler(e,t=!0){let n=e._x,s=e._y,r=e._z,a=e._order,o=Math.cos,c=Math.sin,l=o(n/2),h=o(s/2),f=o(r/2),u=c(n/2),d=c(s/2),m=c(r/2);switch(a){case"XYZ":this._x=u*h*f+l*d*m,this._y=l*d*f-u*h*m,this._z=l*h*m+u*d*f,this._w=l*h*f-u*d*m;break;case"YXZ":this._x=u*h*f+l*d*m,this._y=l*d*f-u*h*m,this._z=l*h*m-u*d*f,this._w=l*h*f+u*d*m;break;case"ZXY":this._x=u*h*f-l*d*m,this._y=l*d*f+u*h*m,this._z=l*h*m+u*d*f,this._w=l*h*f-u*d*m;break;case"ZYX":this._x=u*h*f-l*d*m,this._y=l*d*f+u*h*m,this._z=l*h*m-u*d*f,this._w=l*h*f+u*d*m;break;case"YZX":this._x=u*h*f+l*d*m,this._y=l*d*f+u*h*m,this._z=l*h*m-u*d*f,this._w=l*h*f-u*d*m;break;case"XZY":this._x=u*h*f-l*d*m,this._y=l*d*f-u*h*m,this._z=l*h*m+u*d*f,this._w=l*h*f+u*d*m;break;default:Xe("Quaternion: .setFromEuler() encountered an unknown order: "+a)}return t===!0&&this._onChangeCallback(),this}setFromAxisAngle(e,t){let n=t/2,s=Math.sin(n);return this._x=e.x*s,this._y=e.y*s,this._z=e.z*s,this._w=Math.cos(n),this._onChangeCallback(),this}setFromRotationMatrix(e){let t=e.elements,n=t[0],s=t[4],r=t[8],a=t[1],o=t[5],c=t[9],l=t[2],h=t[6],f=t[10],u=n+o+f;if(u>0){let d=.5/Math.sqrt(u+1);this._w=.25/d,this._x=(h-c)*d,this._y=(r-l)*d,this._z=(a-s)*d}else if(n>o&&n>f){let d=2*Math.sqrt(1+n-o-f);this._w=(h-c)/d,this._x=.25*d,this._y=(s+a)/d,this._z=(r+l)/d}else if(o>f){let d=2*Math.sqrt(1+o-n-f);this._w=(r-l)/d,this._x=(s+a)/d,this._y=.25*d,this._z=(c+h)/d}else{let d=2*Math.sqrt(1+f-n-o);this._w=(a-s)/d,this._x=(r+l)/d,this._y=(c+h)/d,this._z=.25*d}return this._onChangeCallback(),this}setFromUnitVectors(e,t){let n=e.dot(t)+1;return n<1e-8?(n=0,Math.abs(e.x)>Math.abs(e.z)?(this._x=-e.y,this._y=e.x,this._z=0,this._w=n):(this._x=0,this._y=-e.z,this._z=e.y,this._w=n)):(this._x=e.y*t.z-e.z*t.y,this._y=e.z*t.x-e.x*t.z,this._z=e.x*t.y-e.y*t.x,this._w=n),this.normalize()}angleTo(e){return 2*Math.acos(Math.abs(ot(this.dot(e),-1,1)))}rotateTowards(e,t){let n=this.angleTo(e);if(n===0)return this;let s=Math.min(1,t/n);return this.slerp(e,s),this}identity(){return this.set(0,0,0,1)}invert(){return this.conjugate()}conjugate(){return this._x*=-1,this._y*=-1,this._z*=-1,this._onChangeCallback(),this}dot(e){return this._x*e._x+this._y*e._y+this._z*e._z+this._w*e._w}lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}length(){return Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}normalize(){let e=this.length();return e===0?(this._x=0,this._y=0,this._z=0,this._w=1):(e=1/e,this._x=this._x*e,this._y=this._y*e,this._z=this._z*e,this._w=this._w*e),this._onChangeCallback(),this}multiply(e){return this.multiplyQuaternions(this,e)}premultiply(e){return this.multiplyQuaternions(e,this)}multiplyQuaternions(e,t){let n=e._x,s=e._y,r=e._z,a=e._w,o=t._x,c=t._y,l=t._z,h=t._w;return this._x=n*h+a*o+s*l-r*c,this._y=s*h+a*c+r*o-n*l,this._z=r*h+a*l+n*c-s*o,this._w=a*h-n*o-s*c-r*l,this._onChangeCallback(),this}slerp(e,t){let n=e._x,s=e._y,r=e._z,a=e._w,o=this.dot(e);o<0&&(n=-n,s=-s,r=-r,a=-a,o=-o);let c=1-t;if(o<.9995){let l=Math.acos(o),h=Math.sin(l);c=Math.sin(c*l)/h,t=Math.sin(t*l)/h,this._x=this._x*c+n*t,this._y=this._y*c+s*t,this._z=this._z*c+r*t,this._w=this._w*c+a*t,this._onChangeCallback()}else this._x=this._x*c+n*t,this._y=this._y*c+s*t,this._z=this._z*c+r*t,this._w=this._w*c+a*t,this.normalize();return this}slerpQuaternions(e,t,n){return this.copy(e).slerp(t,n)}random(){let e=2*Math.PI*Math.random(),t=2*Math.PI*Math.random(),n=Math.random(),s=Math.sqrt(1-n),r=Math.sqrt(n);return this.set(s*Math.sin(e),s*Math.cos(e),r*Math.sin(t),r*Math.cos(t))}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._w===this._w}fromArray(e,t=0){return this._x=e[t],this._y=e[t+1],this._z=e[t+2],this._w=e[t+3],this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._w,e}fromBufferAttribute(e,t){return this._x=e.getX(t),this._y=e.getY(t),this._z=e.getZ(t),this._w=e.getW(t),this._onChangeCallback(),this}toJSON(){return this.toArray()}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._w}},B=class{static{this.prototype.isVector3=!0}constructor(e=0,t=0,n=0){this.x=e,this.y=t,this.z=n}set(e,t,n){return n===void 0&&(n=this.z),this.x=e,this.y=t,this.z=n,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;default:throw new Error("THREE.Vector3: index is out of range: "+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;default:throw new Error("THREE.Vector3: index is out of range: "+e)}}clone(){return new this.constructor(this.x,this.y,this.z)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this}multiplyVectors(e,t){return this.x=e.x*t.x,this.y=e.y*t.y,this.z=e.z*t.z,this}applyEuler(e){return this.applyQuaternion(Jh.setFromEuler(e))}applyAxisAngle(e,t){return this.applyQuaternion(Jh.setFromAxisAngle(e,t))}applyMatrix3(e){let t=this.x,n=this.y,s=this.z,r=e.elements;return this.x=r[0]*t+r[3]*n+r[6]*s,this.y=r[1]*t+r[4]*n+r[7]*s,this.z=r[2]*t+r[5]*n+r[8]*s,this}applyNormalMatrix(e){return this.applyMatrix3(e).normalize()}applyMatrix4(e){let t=this.x,n=this.y,s=this.z,r=e.elements,a=1/(r[3]*t+r[7]*n+r[11]*s+r[15]);return this.x=(r[0]*t+r[4]*n+r[8]*s+r[12])*a,this.y=(r[1]*t+r[5]*n+r[9]*s+r[13])*a,this.z=(r[2]*t+r[6]*n+r[10]*s+r[14])*a,this}applyQuaternion(e){let t=this.x,n=this.y,s=this.z,r=e.x,a=e.y,o=e.z,c=e.w,l=2*(a*s-o*n),h=2*(o*t-r*s),f=2*(r*n-a*t);return this.x=t+c*l+a*f-o*h,this.y=n+c*h+o*l-r*f,this.z=s+c*f+r*h-a*l,this}project(e){return this.applyMatrix4(e.matrixWorldInverse).applyMatrix4(e.projectionMatrix)}unproject(e){return this.applyMatrix4(e.projectionMatrixInverse).applyMatrix4(e.matrixWorld)}transformDirection(e){let t=this.x,n=this.y,s=this.z,r=e.elements;return this.x=r[0]*t+r[4]*n+r[8]*s,this.y=r[1]*t+r[5]*n+r[9]*s,this.z=r[2]*t+r[6]*n+r[10]*s,this.normalize()}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this}divideScalar(e){return this.multiplyScalar(1/e)}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this}clamp(e,t){return this.x=ot(this.x,e.x,t.x),this.y=ot(this.y,e.y,t.y),this.z=ot(this.z,e.z,t.z),this}clampScalar(e,t){return this.x=ot(this.x,e,t),this.y=ot(this.y,e,t),this.z=ot(this.z,e,t),this}clampLength(e,t){let n=this.length();return this.divideScalar(n||1).multiplyScalar(ot(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this.z=e.z+(t.z-e.z)*n,this}cross(e){return this.crossVectors(this,e)}crossVectors(e,t){let n=e.x,s=e.y,r=e.z,a=t.x,o=t.y,c=t.z;return this.x=s*c-r*o,this.y=r*a-n*c,this.z=n*o-s*a,this}projectOnVector(e){let t=e.lengthSq();if(t===0)return this.set(0,0,0);let n=e.dot(this)/t;return this.copy(e).multiplyScalar(n)}projectOnPlane(e){return Tl.copy(this).projectOnVector(e),this.sub(Tl)}reflect(e){return this.sub(Tl.copy(e).multiplyScalar(2*this.dot(e)))}angleTo(e){let t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;let n=this.dot(e)/t;return Math.acos(ot(n,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){let t=this.x-e.x,n=this.y-e.y,s=this.z-e.z;return t*t+n*n+s*s}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)+Math.abs(this.z-e.z)}setFromSpherical(e){return this.setFromSphericalCoords(e.radius,e.phi,e.theta)}setFromSphericalCoords(e,t,n){let s=Math.sin(t)*e;return this.x=s*Math.sin(n),this.y=Math.cos(t)*e,this.z=s*Math.cos(n),this}setFromCylindrical(e){return this.setFromCylindricalCoords(e.radius,e.theta,e.y)}setFromCylindricalCoords(e,t,n){return this.x=e*Math.sin(t),this.y=n,this.z=e*Math.cos(t),this}setFromMatrixPosition(e){let t=e.elements;return this.x=t[12],this.y=t[13],this.z=t[14],this}setFromMatrixScale(e){let t=this.setFromMatrixColumn(e,0).length(),n=this.setFromMatrixColumn(e,1).length(),s=this.setFromMatrixColumn(e,2).length();return this.x=t,this.y=n,this.z=s,this}setFromMatrixColumn(e,t){return this.fromArray(e.elements,t*4)}setFromMatrix3Column(e,t){return this.fromArray(e.elements,t*3)}setFromEuler(e){return this.x=e._x,this.y=e._y,this.z=e._z,this}setFromColor(e){return this.x=e.r,this.y=e.g,this.z=e.b,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this.z=e.getZ(t),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this}randomDirection(){let e=Math.random()*Math.PI*2,t=Math.random()*2-1,n=Math.sqrt(1-t*t);return this.x=n*Math.cos(e),this.y=t,this.z=n*Math.sin(e),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z}},Tl=new B,Jh=new kn,je=class{static{this.prototype.isMatrix3=!0}constructor(e,t,n,s,r,a,o,c,l){this.elements=[1,0,0,0,1,0,0,0,1],e!==void 0&&this.set(e,t,n,s,r,a,o,c,l)}set(e,t,n,s,r,a,o,c,l){let h=this.elements;return h[0]=e,h[1]=s,h[2]=o,h[3]=t,h[4]=r,h[5]=c,h[6]=n,h[7]=a,h[8]=l,this}identity(){return this.set(1,0,0,0,1,0,0,0,1),this}copy(e){let t=this.elements,n=e.elements;return t[0]=n[0],t[1]=n[1],t[2]=n[2],t[3]=n[3],t[4]=n[4],t[5]=n[5],t[6]=n[6],t[7]=n[7],t[8]=n[8],this}extractBasis(e,t,n){return e.setFromMatrix3Column(this,0),t.setFromMatrix3Column(this,1),n.setFromMatrix3Column(this,2),this}setFromMatrix4(e){let t=e.elements;return this.set(t[0],t[4],t[8],t[1],t[5],t[9],t[2],t[6],t[10]),this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){let n=e.elements,s=t.elements,r=this.elements,a=n[0],o=n[3],c=n[6],l=n[1],h=n[4],f=n[7],u=n[2],d=n[5],m=n[8],b=s[0],p=s[3],g=s[6],w=s[1],_=s[4],y=s[7],E=s[2],A=s[5],x=s[8];return r[0]=a*b+o*w+c*E,r[3]=a*p+o*_+c*A,r[6]=a*g+o*y+c*x,r[1]=l*b+h*w+f*E,r[4]=l*p+h*_+f*A,r[7]=l*g+h*y+f*x,r[2]=u*b+d*w+m*E,r[5]=u*p+d*_+m*A,r[8]=u*g+d*y+m*x,this}multiplyScalar(e){let t=this.elements;return t[0]*=e,t[3]*=e,t[6]*=e,t[1]*=e,t[4]*=e,t[7]*=e,t[2]*=e,t[5]*=e,t[8]*=e,this}determinant(){let e=this.elements,t=e[0],n=e[1],s=e[2],r=e[3],a=e[4],o=e[5],c=e[6],l=e[7],h=e[8];return t*a*h-t*o*l-n*r*h+n*o*c+s*r*l-s*a*c}invert(){let e=this.elements,t=e[0],n=e[1],s=e[2],r=e[3],a=e[4],o=e[5],c=e[6],l=e[7],h=e[8],f=h*a-o*l,u=o*c-h*r,d=l*r-a*c,m=t*f+n*u+s*d;if(m===0)return this.set(0,0,0,0,0,0,0,0,0);let b=1/m;return e[0]=f*b,e[1]=(s*l-h*n)*b,e[2]=(o*n-s*a)*b,e[3]=u*b,e[4]=(h*t-s*c)*b,e[5]=(s*r-o*t)*b,e[6]=d*b,e[7]=(n*c-l*t)*b,e[8]=(a*t-n*r)*b,this}transpose(){let e,t=this.elements;return e=t[1],t[1]=t[3],t[3]=e,e=t[2],t[2]=t[6],t[6]=e,e=t[5],t[5]=t[7],t[7]=e,this}getNormalMatrix(e){return this.setFromMatrix4(e).invert().transpose()}transposeIntoArray(e){let t=this.elements;return e[0]=t[0],e[1]=t[3],e[2]=t[6],e[3]=t[1],e[4]=t[4],e[5]=t[7],e[6]=t[2],e[7]=t[5],e[8]=t[8],this}setUvTransform(e,t,n,s,r,a,o){let c=Math.cos(r),l=Math.sin(r);return this.set(n*c,n*l,-n*(c*a+l*o)+a+e,-s*l,s*c,-s*(-l*a+c*o)+o+t,0,0,1),this}scale(e,t){return Ws("Matrix3: .scale() is deprecated. Use .makeScale() instead."),this.premultiply(Cl.makeScale(e,t)),this}rotate(e){return Ws("Matrix3: .rotate() is deprecated. Use .makeRotation() instead."),this.premultiply(Cl.makeRotation(-e)),this}translate(e,t){return Ws("Matrix3: .translate() is deprecated. Use .makeTranslation() instead."),this.premultiply(Cl.makeTranslation(e,t)),this}makeTranslation(e,t){return e.isVector2?this.set(1,0,e.x,0,1,e.y,0,0,1):this.set(1,0,e,0,1,t,0,0,1),this}makeRotation(e){let t=Math.cos(e),n=Math.sin(e);return this.set(t,-n,0,n,t,0,0,0,1),this}makeScale(e,t){return this.set(e,0,0,0,t,0,0,0,1),this}equals(e){let t=this.elements,n=e.elements;for(let s=0;s<9;s++)if(t[s]!==n[s])return!1;return!0}fromArray(e,t=0){for(let n=0;n<9;n++)this.elements[n]=e[n+t];return this}toArray(e=[],t=0){let n=this.elements;return e[t]=n[0],e[t+1]=n[1],e[t+2]=n[2],e[t+3]=n[3],e[t+4]=n[4],e[t+5]=n[5],e[t+6]=n[6],e[t+7]=n[7],e[t+8]=n[8],e}clone(){return new this.constructor().fromArray(this.elements)}},Cl=new je,$h=new je().set(.4123908,.3575843,.1804808,.212639,.7151687,.0721923,.0193308,.1191948,.9505322),Kh=new je().set(3.2409699,-1.5373832,-.4986108,-.9692436,1.8759675,.0415551,.0556301,-.203977,1.0569715);function ap(){let i={enabled:!0,workingColorSpace:Zs,spaces:{},convert:function(s,r,a){return this.enabled===!1||r===a||!r||!a||(this.spaces[r].transfer===mt&&(s.r=jn(s.r),s.g=jn(s.g),s.b=jn(s.b)),this.spaces[r].primaries!==this.spaces[a].primaries&&(s.applyMatrix3(this.spaces[r].toXYZ),s.applyMatrix3(this.spaces[a].fromXYZ)),this.spaces[a].transfer===mt&&(s.r=ds(s.r),s.g=ds(s.g),s.b=ds(s.b))),s},workingToColorSpace:function(s,r){return this.convert(s,this.workingColorSpace,r)},colorSpaceToWorking:function(s,r){return this.convert(s,r,this.workingColorSpace)},getPrimaries:function(s){return this.spaces[s].primaries},getTransfer:function(s){return s===si?Js:this.spaces[s].transfer},getToneMappingMode:function(s){return this.spaces[s].outputColorSpaceConfig.toneMappingMode||"standard"},getLuminanceCoefficients:function(s,r=this.workingColorSpace){return s.fromArray(this.spaces[r].luminanceCoefficients)},define:function(s){Object.assign(this.spaces,s)},_getMatrix:function(s,r,a){return s.copy(this.spaces[a].fromXYZ).multiply(this.spaces[r].toXYZ)},_getDrawingBufferColorSpace:function(s){return this.spaces[s].outputColorSpaceConfig.drawingBufferColorSpace},_getUnpackColorSpace:function(s=this.workingColorSpace){return this.spaces[s].workingColorSpaceConfig.unpackColorSpace}},e=[.64,.33,.3,.6,.15,.06],t=[.2126,.7152,.0722],n=[.3127,.329];return i.define({[Zs]:{primaries:e,whitePoint:n,transfer:Js,toXYZ:$h,fromXYZ:Kh,luminanceCoefficients:t,workingColorSpaceConfig:{unpackColorSpace:fn},outputColorSpaceConfig:{drawingBufferColorSpace:fn}},[fn]:{primaries:e,whitePoint:n,transfer:mt,toXYZ:$h,fromXYZ:Kh,luminanceCoefficients:t,outputColorSpaceConfig:{drawingBufferColorSpace:fn}}}),i}var ht=ap();function jn(i){return i<.04045?i*.0773993808:Math.pow(i*.9478672986+.0521327014,2.4)}function ds(i){return i<.0031308?i*12.92:1.055*Math.pow(i,.41666)-.055}var Ji,Ba=class{static getDataURL(e,t="image/png"){if(/^data:/i.test(e.src)||typeof HTMLCanvasElement>"u")return e.src;let n;if(e instanceof HTMLCanvasElement)n=e;else{Ji===void 0&&(Ji=$s("canvas")),Ji.width=e.width,Ji.height=e.height;let s=Ji.getContext("2d");e instanceof ImageData?s.putImageData(e,0,0):s.drawImage(e,0,0,e.width,e.height),n=Ji}return n.toDataURL(t)}static sRGBToLinear(e){if(typeof HTMLImageElement<"u"&&e instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&e instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&e instanceof ImageBitmap){let t=$s("canvas");t.width=e.width,t.height=e.height;let n=t.getContext("2d");n.drawImage(e,0,0,e.width,e.height);let s=n.getImageData(0,0,e.width,e.height),r=s.data;for(let a=0;a<r.length;a++)r[a]=jn(r[a]/255)*255;return n.putImageData(s,0,0),t}else if(e.data){let t=e.data.slice(0);for(let n=0;n<t.length;n++)t instanceof Uint8Array||t instanceof Uint8ClampedArray?t[n]=Math.floor(jn(t[n]/255)*255):t[n]=jn(t[n]);return{data:t,width:e.width,height:e.height}}else return Xe("ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied."),e}},op=0,gs=class{constructor(e=null){this.isTextureSource=!0,Object.defineProperty(this,"id",{value:op++}),this.uuid=_i(),this.data=e,this.dataReady=!0,this.version=0}getSize(e){let t=this.data;return typeof HTMLVideoElement<"u"&&t instanceof HTMLVideoElement?e.set(t.videoWidth,t.videoHeight,0):typeof VideoFrame<"u"&&t instanceof VideoFrame?e.set(t.displayWidth,t.displayHeight,0):t!==null?e.set(t.width||0,t.height||0,t.depth||0):e.set(0,0,0),e}set needsUpdate(e){e===!0&&this.version++}toJSON(e){let t=e===void 0||typeof e=="string";if(!t&&e.images[this.uuid]!==void 0)return e.images[this.uuid];let n={uuid:this.uuid,url:""},s=this.data;if(s!==null){let r;if(Array.isArray(s)){r=[];for(let a=0,o=s.length;a<o;a++)s[a].isDataTexture?r.push(Rl(s[a].image)):r.push(Rl(s[a]))}else r=Rl(s);n.url=r}return t||(e.images[this.uuid]=n),n}};function Rl(i){return typeof HTMLImageElement<"u"&&i instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&i instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&i instanceof ImageBitmap?Ba.getDataURL(i):i.data?{data:Array.from(i.data),width:i.width,height:i.height,type:i.data.constructor.name}:(Xe("Texture: Unable to serialize Texture."),{})}var lp=0,Nl=new B,an=class i extends On{constructor(e=i.DEFAULT_IMAGE,t=i.DEFAULT_MAPPING,n=Fn,s=Fn,r=rn,a=ni,o=In,c=cn,l=i.DEFAULT_ANISOTROPY,h=si){super(),this.isTexture=!0,Object.defineProperty(this,"id",{value:lp++}),this.uuid=_i(),this.name="",this.source=new gs(e),this.mipmaps=[],this.mapping=t,this.channel=0,this.wrapS=n,this.wrapT=s,this.magFilter=r,this.minFilter=a,this.anisotropy=l,this.format=o,this.internalFormat=null,this.type=c,this.offset=new Me(0,0),this.repeat=new Me(1,1),this.center=new Me(0,0),this.rotation=0,this.matrixAutoUpdate=!0,this.matrix=new je,this.generateMipmaps=!0,this.mipmapsAutoUpdate=!0,this.premultiplyAlpha=!1,this.flipY=!0,this.unpackAlignment=4,this.colorSpace=h,this.userData={},this.updateRanges=[],this.version=0,this.onUpdate=null,this.renderTarget=null,this.isRenderTargetTexture=!1,this.isArrayTexture=!!(e&&e.depth&&e.depth>1),this.pmremVersion=0,this.isPMREMTexture=!1,this.normalized=!1}get width(){return this.source.getSize(Nl).x}get height(){return this.source.getSize(Nl).y}get depth(){return this.source.getSize(Nl).z}get image(){return this.source.data}set image(e){this.source.data=e}updateMatrix(){this.matrix.setUvTransform(this.offset.x,this.offset.y,this.repeat.x,this.repeat.y,this.rotation,this.center.x,this.center.y)}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}clone(){return new this.constructor().copy(this)}copy(e){return this.name=e.name,this.source=e.source,this.mipmaps=e.mipmaps.slice(0),this.mapping=e.mapping,this.channel=e.channel,this.wrapS=e.wrapS,this.wrapT=e.wrapT,this.magFilter=e.magFilter,this.minFilter=e.minFilter,this.anisotropy=e.anisotropy,this.format=e.format,this.internalFormat=e.internalFormat,this.type=e.type,this.normalized=e.normalized,this.offset.copy(e.offset),this.repeat.copy(e.repeat),this.center.copy(e.center),this.rotation=e.rotation,this.matrixAutoUpdate=e.matrixAutoUpdate,this.matrix.copy(e.matrix),this.generateMipmaps=e.generateMipmaps,this.mipmapsAutoUpdate=e.mipmapsAutoUpdate,this.premultiplyAlpha=e.premultiplyAlpha,this.flipY=e.flipY,this.unpackAlignment=e.unpackAlignment,this.colorSpace=e.colorSpace,this.renderTarget=e.renderTarget,this.isRenderTargetTexture=e.isRenderTargetTexture,this.isPMREMTexture=e.isPMREMTexture,this.isArrayTexture=e.isArrayTexture,this.userData=JSON.parse(JSON.stringify(e.userData)),this.needsUpdate=!0,this}setValues(e){for(let t in e){let n=e[t];if(n===void 0){Xe(`Texture.setValues(): parameter '${t}' has value of undefined.`);continue}let s=this[t];if(s===void 0){Xe(`Texture.setValues(): property '${t}' does not exist.`);continue}s&&n&&s.isVector2&&n.isVector2||s&&n&&s.isVector3&&n.isVector3||s&&n&&s.isMatrix3&&n.isMatrix3?s.copy(n):this[t]=n}}toJSON(e){let t=e===void 0||typeof e=="string";if(!t&&e.textures[this.uuid]!==void 0)return e.textures[this.uuid];let n={metadata:{version:4.7,type:"Texture",generator:"Texture.toJSON"},uuid:this.uuid,name:this.name,image:this.source.toJSON(e).uuid,mapping:this.mapping,channel:this.channel,repeat:[this.repeat.x,this.repeat.y],offset:[this.offset.x,this.offset.y],center:[this.center.x,this.center.y],rotation:this.rotation,wrap:[this.wrapS,this.wrapT],format:this.format,internalFormat:this.internalFormat,type:this.type,normalized:this.normalized,colorSpace:this.colorSpace,minFilter:this.minFilter,magFilter:this.magFilter,anisotropy:this.anisotropy,flipY:this.flipY,generateMipmaps:this.generateMipmaps,mipmapsAutoUpdate:this.mipmapsAutoUpdate,premultiplyAlpha:this.premultiplyAlpha,unpackAlignment:this.unpackAlignment};return Object.keys(this.userData).length>0&&(n.userData=this.userData),t||(e.textures[this.uuid]=n),n}dispose(){this.dispatchEvent({type:"dispose"})}transformUv(e){if(this.mapping!==wc)return e;if(e.applyMatrix3(this.matrix),e.x<0||e.x>1)switch(this.wrapS){case Ui:e.x=e.x-Math.floor(e.x);break;case Fn:e.x=e.x<0?0:1;break;case Fa:Math.abs(Math.floor(e.x)%2)===1?e.x=Math.ceil(e.x)-e.x:e.x=e.x-Math.floor(e.x);break}if(e.y<0||e.y>1)switch(this.wrapT){case Ui:e.y=e.y-Math.floor(e.y);break;case Fn:e.y=e.y<0?0:1;break;case Fa:Math.abs(Math.floor(e.y)%2)===1?e.y=Math.ceil(e.y)-e.y:e.y=e.y-Math.floor(e.y);break}return this.flipY&&(e.y=1-e.y),e}set needsUpdate(e){e===!0&&(this.version++,this.source.needsUpdate=!0)}set needsPMREMUpdate(e){e===!0&&this.pmremVersion++}};an.DEFAULT_IMAGE=null;an.DEFAULT_MAPPING=wc;an.DEFAULT_ANISOTROPY=1;var Ct=class{static{this.prototype.isVector4=!0}constructor(e=0,t=0,n=0,s=1){this.x=e,this.y=t,this.z=n,this.w=s}get width(){return this.z}set width(e){this.z=e}get height(){return this.w}set height(e){this.w=e}set(e,t,n,s){return this.x=e,this.y=t,this.z=n,this.w=s,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this.w=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setW(e){return this.w=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;case 3:this.w=t;break;default:throw new Error("THREE.Vector4: index is out of range: "+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;case 3:return this.w;default:throw new Error("THREE.Vector4: index is out of range: "+e)}}clone(){return new this.constructor(this.x,this.y,this.z,this.w)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this.w=e.w!==void 0?e.w:1,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this.w+=e.w,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this.w+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this.w=e.w+t.w,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this.w+=e.w*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this.w-=e.w,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this.w-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this.w=e.w-t.w,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this.w*=e.w,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this.w*=e,this}applyMatrix4(e){let t=this.x,n=this.y,s=this.z,r=this.w,a=e.elements;return this.x=a[0]*t+a[4]*n+a[8]*s+a[12]*r,this.y=a[1]*t+a[5]*n+a[9]*s+a[13]*r,this.z=a[2]*t+a[6]*n+a[10]*s+a[14]*r,this.w=a[3]*t+a[7]*n+a[11]*s+a[15]*r,this}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this.w/=e.w,this}divideScalar(e){return this.multiplyScalar(1/e)}setAxisAngleFromQuaternion(e){this.w=2*Math.acos(e.w);let t=Math.sqrt(1-e.w*e.w);return t<1e-4?(this.x=1,this.y=0,this.z=0):(this.x=e.x/t,this.y=e.y/t,this.z=e.z/t),this}setAxisAngleFromRotationMatrix(e){let t,n,s,r,c=e.elements,l=c[0],h=c[4],f=c[8],u=c[1],d=c[5],m=c[9],b=c[2],p=c[6],g=c[10];if(Math.abs(h-u)<.01&&Math.abs(f-b)<.01&&Math.abs(m-p)<.01){if(Math.abs(h+u)<.1&&Math.abs(f+b)<.1&&Math.abs(m+p)<.1&&Math.abs(l+d+g-3)<.1)return this.set(1,0,0,0),this;t=Math.PI;let _=(l+1)/2,y=(d+1)/2,E=(g+1)/2,A=(h+u)/4,x=(f+b)/4,S=(m+p)/4;return _>y&&_>E?_<.01?(n=0,s=.707106781,r=.707106781):(n=Math.sqrt(_),s=A/n,r=x/n):y>E?y<.01?(n=.707106781,s=0,r=.707106781):(s=Math.sqrt(y),n=A/s,r=S/s):E<.01?(n=.707106781,s=.707106781,r=0):(r=Math.sqrt(E),n=x/r,s=S/r),this.set(n,s,r,t),this}let w=Math.sqrt((p-m)*(p-m)+(f-b)*(f-b)+(u-h)*(u-h));return Math.abs(w)<.001&&(w=1),this.x=(p-m)/w,this.y=(f-b)/w,this.z=(u-h)/w,this.w=Math.acos((l+d+g-1)/2),this}setFromMatrixPosition(e){let t=e.elements;return this.x=t[12],this.y=t[13],this.z=t[14],this.w=t[15],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this.w=Math.min(this.w,e.w),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this.w=Math.max(this.w,e.w),this}clamp(e,t){return this.x=ot(this.x,e.x,t.x),this.y=ot(this.y,e.y,t.y),this.z=ot(this.z,e.z,t.z),this.w=ot(this.w,e.w,t.w),this}clampScalar(e,t){return this.x=ot(this.x,e,t),this.y=ot(this.y,e,t),this.z=ot(this.z,e,t),this.w=ot(this.w,e,t),this}clampLength(e,t){let n=this.length();return this.divideScalar(n||1).multiplyScalar(ot(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this.w=Math.floor(this.w),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this.w=Math.ceil(this.w),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this.w=Math.round(this.w),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this.w=Math.trunc(this.w),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this.w=-this.w,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z+this.w*e.w}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)+Math.abs(this.w)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this.w+=(e.w-this.w)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this.z=e.z+(t.z-e.z)*n,this.w=e.w+(t.w-e.w)*n,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z&&e.w===this.w}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this.w=e[t+3],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e[t+3]=this.w,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this.z=e.getZ(t),this.w=e.getW(t),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this.w=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z,yield this.w}},za=class extends On{constructor(e=1,t=1,n={}){super(),n=Object.assign({generateMipmaps:!1,internalFormat:null,minFilter:rn,depthBuffer:!0,stencilBuffer:!1,resolveColorBuffer:!0,resolveDepthBuffer:!0,resolveStencilBuffer:!0,storeMultisampledColorBuffer:!0,storeMultisampledDepthBuffer:!0,storeMultisampledStencilBuffer:!0,depthTexture:null,samples:0,count:1,depth:1,multiview:!1,useArrayDepthTexture:!1},n),this.isRenderTarget=!0,this.width=e,this.height=t,this.depth=n.depth,this.scissor=new Ct(0,0,e,t),this.scissorTest=!1,this.viewport=new Ct(0,0,e,t),this.textures=[];let s=n.count;for(let r=0;r<s;r++)this.textures[r]=new an({width:e,height:t,depth:n.depth}),this.textures[r].isRenderTargetTexture=!0,this.textures[r].renderTarget=this;this._setTextureOptions(n),this.depthBuffer=n.depthBuffer,this.stencilBuffer=n.stencilBuffer,this.resolveColorBuffer=n.resolveColorBuffer,this.resolveDepthBuffer=n.resolveDepthBuffer,this.resolveStencilBuffer=n.resolveStencilBuffer,this.storeMultisampledColorBuffer=n.storeMultisampledColorBuffer,this.storeMultisampledDepthBuffer=n.storeMultisampledDepthBuffer,this.storeMultisampledStencilBuffer=n.storeMultisampledStencilBuffer,this._depthTexture=null,this.depthTexture=n.depthTexture,this.samples=n.samples,this.multiview=n.multiview,this.useArrayDepthTexture=n.useArrayDepthTexture}_setTextureOptions(e={}){let t={minFilter:rn,generateMipmaps:!1,flipY:!1,internalFormat:null};e.mapping!==void 0&&(t.mapping=e.mapping),e.wrapS!==void 0&&(t.wrapS=e.wrapS),e.wrapT!==void 0&&(t.wrapT=e.wrapT),e.wrapR!==void 0&&(t.wrapR=e.wrapR),e.magFilter!==void 0&&(t.magFilter=e.magFilter),e.minFilter!==void 0&&(t.minFilter=e.minFilter),e.format!==void 0&&(t.format=e.format),e.type!==void 0&&(t.type=e.type),e.anisotropy!==void 0&&(t.anisotropy=e.anisotropy),e.colorSpace!==void 0&&(t.colorSpace=e.colorSpace),e.flipY!==void 0&&(t.flipY=e.flipY),e.generateMipmaps!==void 0&&(t.generateMipmaps=e.generateMipmaps),e.mipmapsAutoUpdate!==void 0&&(t.mipmapsAutoUpdate=e.mipmapsAutoUpdate),e.internalFormat!==void 0&&(t.internalFormat=e.internalFormat);for(let n=0;n<this.textures.length;n++)this.textures[n].setValues(t)}get texture(){return this.textures[0]}set texture(e){this.textures[0]=e}set depthTexture(e){this._depthTexture!==null&&this._depthTexture.renderTarget===this&&(this._depthTexture.renderTarget=null),e!==null&&e.renderTarget===null&&(e.renderTarget=this),this._depthTexture=e}get depthTexture(){return this._depthTexture}setSize(e,t,n=1){if(this.width!==e||this.height!==t||this.depth!==n){this.width=e,this.height=t,this.depth=n;for(let s=0,r=this.textures.length;s<r;s++)this.textures[s].image.width=e,this.textures[s].image.height=t,this.textures[s].image.depth=n,this.textures[s].isData3DTexture!==!0&&(this.textures[s].isArrayTexture=this.textures[s].image.depth>1);this.dispose()}this.viewport.set(0,0,e,t),this.scissor.set(0,0,e,t)}clone(){return new this.constructor().copy(this)}copy(e){this.width=e.width,this.height=e.height,this.depth=e.depth,this.scissor.copy(e.scissor),this.scissorTest=e.scissorTest,this.viewport.copy(e.viewport),this.textures.length=0;for(let t=0,n=e.textures.length;t<n;t++){this.textures[t]=e.textures[t].clone(),this.textures[t].isRenderTargetTexture=!0,this.textures[t].renderTarget=this;let s=Object.assign({},e.textures[t].image);this.textures[t].source=new gs(s)}if(this.depthBuffer=e.depthBuffer,this.stencilBuffer=e.stencilBuffer,this.resolveColorBuffer=e.resolveColorBuffer,this.resolveDepthBuffer=e.resolveDepthBuffer,this.resolveStencilBuffer=e.resolveStencilBuffer,this.storeMultisampledColorBuffer=e.storeMultisampledColorBuffer,this.storeMultisampledDepthBuffer=e.storeMultisampledDepthBuffer,this.storeMultisampledStencilBuffer=e.storeMultisampledStencilBuffer,e.depthTexture!==null)if(e.depthTexture.renderTarget===e){let t=e.depthTexture.clone();t.renderTarget=null,this.depthTexture=t}else this.depthTexture=e.depthTexture;else this.depthTexture=null;return this.samples=e.samples,this.multiview=e.multiview,this.useArrayDepthTexture=e.useArrayDepthTexture,this}dispose(){this.dispatchEvent({type:"dispose"})}},pn=class extends za{constructor(e=1,t=1,n={}){super(e,t,n),this.isWebGLRenderTarget=!0}},js=class extends an{constructor(e=null,t=1,n=1,s=1){super(null),this.isDataArrayTexture=!0,this.image={data:e,width:t,height:n,depth:s},this.magFilter=Vt,this.minFilter=Vt,this.wrapR=Fn,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1,this.layerUpdates=new Set}copy(e){return super.copy(e),this.wrapR=e.wrapR,this}addLayerUpdate(e){this.layerUpdates.add(e)}clearLayerUpdates(){this.layerUpdates.clear()}};var Ga=class extends an{constructor(e=null,t=1,n=1,s=1){super(null),this.isData3DTexture=!0,this.image={data:e,width:t,height:n,depth:s},this.magFilter=Vt,this.minFilter=Vt,this.wrapR=Fn,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}copy(e){return super.copy(e),this.wrapR=e.wrapR,this}};var St=class i{static{this.prototype.isMatrix4=!0}constructor(e,t,n,s,r,a,o,c,l,h,f,u,d,m,b,p){this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],e!==void 0&&this.set(e,t,n,s,r,a,o,c,l,h,f,u,d,m,b,p)}set(e,t,n,s,r,a,o,c,l,h,f,u,d,m,b,p){let g=this.elements;return g[0]=e,g[4]=t,g[8]=n,g[12]=s,g[1]=r,g[5]=a,g[9]=o,g[13]=c,g[2]=l,g[6]=h,g[10]=f,g[14]=u,g[3]=d,g[7]=m,g[11]=b,g[15]=p,this}identity(){return this.set(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),this}clone(){return new i().fromArray(this.elements)}copy(e){let t=this.elements,n=e.elements;return t[0]=n[0],t[1]=n[1],t[2]=n[2],t[3]=n[3],t[4]=n[4],t[5]=n[5],t[6]=n[6],t[7]=n[7],t[8]=n[8],t[9]=n[9],t[10]=n[10],t[11]=n[11],t[12]=n[12],t[13]=n[13],t[14]=n[14],t[15]=n[15],this}copyPosition(e){let t=this.elements,n=e.elements;return t[12]=n[12],t[13]=n[13],t[14]=n[14],this}setFromMatrix3(e){let t=e.elements;return this.set(t[0],t[3],t[6],0,t[1],t[4],t[7],0,t[2],t[5],t[8],0,0,0,0,1),this}extractBasis(e,t,n){return this.determinantAffine()===0?(e.set(1,0,0),t.set(0,1,0),n.set(0,0,1),this):(e.setFromMatrixColumn(this,0),t.setFromMatrixColumn(this,1),n.setFromMatrixColumn(this,2),this)}makeBasis(e,t,n){return this.set(e.x,t.x,n.x,0,e.y,t.y,n.y,0,e.z,t.z,n.z,0,0,0,0,1),this}extractRotation(e){if(e.determinantAffine()===0)return this.identity();let t=this.elements,n=e.elements,s=1/$i.setFromMatrixColumn(e,0).length(),r=1/$i.setFromMatrixColumn(e,1).length(),a=1/$i.setFromMatrixColumn(e,2).length();return t[0]=n[0]*s,t[1]=n[1]*s,t[2]=n[2]*s,t[3]=0,t[4]=n[4]*r,t[5]=n[5]*r,t[6]=n[6]*r,t[7]=0,t[8]=n[8]*a,t[9]=n[9]*a,t[10]=n[10]*a,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,this}makeRotationFromEuler(e){let t=this.elements,n=e.x,s=e.y,r=e.z,a=Math.cos(n),o=Math.sin(n),c=Math.cos(s),l=Math.sin(s),h=Math.cos(r),f=Math.sin(r);if(e.order==="XYZ"){let u=a*h,d=a*f,m=o*h,b=o*f;t[0]=c*h,t[4]=-c*f,t[8]=l,t[1]=d+m*l,t[5]=u-b*l,t[9]=-o*c,t[2]=b-u*l,t[6]=m+d*l,t[10]=a*c}else if(e.order==="YXZ"){let u=c*h,d=c*f,m=l*h,b=l*f;t[0]=u+b*o,t[4]=m*o-d,t[8]=a*l,t[1]=a*f,t[5]=a*h,t[9]=-o,t[2]=d*o-m,t[6]=b+u*o,t[10]=a*c}else if(e.order==="ZXY"){let u=c*h,d=c*f,m=l*h,b=l*f;t[0]=u-b*o,t[4]=-a*f,t[8]=m+d*o,t[1]=d+m*o,t[5]=a*h,t[9]=b-u*o,t[2]=-a*l,t[6]=o,t[10]=a*c}else if(e.order==="ZYX"){let u=a*h,d=a*f,m=o*h,b=o*f;t[0]=c*h,t[4]=m*l-d,t[8]=u*l+b,t[1]=c*f,t[5]=b*l+u,t[9]=d*l-m,t[2]=-l,t[6]=o*c,t[10]=a*c}else if(e.order==="YZX"){let u=a*c,d=a*l,m=o*c,b=o*l;t[0]=c*h,t[4]=b-u*f,t[8]=m*f+d,t[1]=f,t[5]=a*h,t[9]=-o*h,t[2]=-l*h,t[6]=d*f+m,t[10]=u-b*f}else if(e.order==="XZY"){let u=a*c,d=a*l,m=o*c,b=o*l;t[0]=c*h,t[4]=-f,t[8]=l*h,t[1]=u*f+b,t[5]=a*h,t[9]=d*f-m,t[2]=m*f-d,t[6]=o*h,t[10]=b*f+u}return t[3]=0,t[7]=0,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,this}makeRotationFromQuaternion(e){return this.compose(cp,e,hp)}lookAt(e,t,n){let s=this.elements;return un.subVectors(e,t),un.lengthSq()===0&&(un.z=1),un.normalize(),li.crossVectors(n,un),li.lengthSq()===0&&(Math.abs(n.z)===1?un.x+=1e-4:un.z+=1e-4,un.normalize(),li.crossVectors(n,un)),li.normalize(),$r.crossVectors(un,li),s[0]=li.x,s[4]=$r.x,s[8]=un.x,s[1]=li.y,s[5]=$r.y,s[9]=un.y,s[2]=li.z,s[6]=$r.z,s[10]=un.z,this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){let n=e.elements,s=t.elements,r=this.elements,a=n[0],o=n[4],c=n[8],l=n[12],h=n[1],f=n[5],u=n[9],d=n[13],m=n[2],b=n[6],p=n[10],g=n[14],w=n[3],_=n[7],y=n[11],E=n[15],A=s[0],x=s[4],S=s[8],C=s[12],R=s[1],N=s[5],O=s[9],z=s[13],P=s[2],G=s[6],J=s[10],D=s[14],K=s[3],q=s[7],j=s[11],se=s[15];return r[0]=a*A+o*R+c*P+l*K,r[4]=a*x+o*N+c*G+l*q,r[8]=a*S+o*O+c*J+l*j,r[12]=a*C+o*z+c*D+l*se,r[1]=h*A+f*R+u*P+d*K,r[5]=h*x+f*N+u*G+d*q,r[9]=h*S+f*O+u*J+d*j,r[13]=h*C+f*z+u*D+d*se,r[2]=m*A+b*R+p*P+g*K,r[6]=m*x+b*N+p*G+g*q,r[10]=m*S+b*O+p*J+g*j,r[14]=m*C+b*z+p*D+g*se,r[3]=w*A+_*R+y*P+E*K,r[7]=w*x+_*N+y*G+E*q,r[11]=w*S+_*O+y*J+E*j,r[15]=w*C+_*z+y*D+E*se,this}multiplyScalar(e){let t=this.elements;return t[0]*=e,t[4]*=e,t[8]*=e,t[12]*=e,t[1]*=e,t[5]*=e,t[9]*=e,t[13]*=e,t[2]*=e,t[6]*=e,t[10]*=e,t[14]*=e,t[3]*=e,t[7]*=e,t[11]*=e,t[15]*=e,this}determinant(){let e=this.elements,t=e[0],n=e[4],s=e[8],r=e[12],a=e[1],o=e[5],c=e[9],l=e[13],h=e[2],f=e[6],u=e[10],d=e[14],m=e[3],b=e[7],p=e[11],g=e[15],w=c*d-l*u,_=o*d-l*f,y=o*u-c*f,E=a*d-l*h,A=a*u-c*h,x=a*f-o*h;return t*(b*w-p*_+g*y)-n*(m*w-p*E+g*A)+s*(m*_-b*E+g*x)-r*(m*y-b*A+p*x)}determinantAffine(){let e=this.elements,t=e[0],n=e[4],s=e[8],r=e[1],a=e[5],o=e[9],c=e[2],l=e[6],h=e[10];return t*(a*h-o*l)-n*(r*h-o*c)+s*(r*l-a*c)}transpose(){let e=this.elements,t;return t=e[1],e[1]=e[4],e[4]=t,t=e[2],e[2]=e[8],e[8]=t,t=e[6],e[6]=e[9],e[9]=t,t=e[3],e[3]=e[12],e[12]=t,t=e[7],e[7]=e[13],e[13]=t,t=e[11],e[11]=e[14],e[14]=t,this}setPosition(e,t,n){let s=this.elements;return e.isVector3?(s[12]=e.x,s[13]=e.y,s[14]=e.z):(s[12]=e,s[13]=t,s[14]=n),this}invert(){let e=this.elements,t=e[0],n=e[1],s=e[2],r=e[3],a=e[4],o=e[5],c=e[6],l=e[7],h=e[8],f=e[9],u=e[10],d=e[11],m=e[12],b=e[13],p=e[14],g=e[15],w=t*o-n*a,_=t*c-s*a,y=t*l-r*a,E=n*c-s*o,A=n*l-r*o,x=s*l-r*c,S=h*b-f*m,C=h*p-u*m,R=h*g-d*m,N=f*p-u*b,O=f*g-d*b,z=u*g-d*p,P=w*z-_*O+y*N+E*R-A*C+x*S;if(P===0)return this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);let G=1/P;return e[0]=(o*z-c*O+l*N)*G,e[1]=(s*O-n*z-r*N)*G,e[2]=(b*x-p*A+g*E)*G,e[3]=(u*A-f*x-d*E)*G,e[4]=(c*R-a*z-l*C)*G,e[5]=(t*z-s*R+r*C)*G,e[6]=(p*y-m*x-g*_)*G,e[7]=(h*x-u*y+d*_)*G,e[8]=(a*O-o*R+l*S)*G,e[9]=(n*R-t*O-r*S)*G,e[10]=(m*A-b*y+g*w)*G,e[11]=(f*y-h*A-d*w)*G,e[12]=(o*C-a*N-c*S)*G,e[13]=(t*N-n*C+s*S)*G,e[14]=(b*_-m*E-p*w)*G,e[15]=(h*E-f*_+u*w)*G,this}scale(e){let t=this.elements,n=e.x,s=e.y,r=e.z;return t[0]*=n,t[4]*=s,t[8]*=r,t[1]*=n,t[5]*=s,t[9]*=r,t[2]*=n,t[6]*=s,t[10]*=r,t[3]*=n,t[7]*=s,t[11]*=r,this}getMaxScaleOnAxis(){let e=this.elements,t=e[0]*e[0]+e[1]*e[1]+e[2]*e[2],n=e[4]*e[4]+e[5]*e[5]+e[6]*e[6],s=e[8]*e[8]+e[9]*e[9]+e[10]*e[10];return Math.sqrt(Math.max(t,n,s))}makeTranslation(e,t,n){return e.isVector3?this.set(1,0,0,e.x,0,1,0,e.y,0,0,1,e.z,0,0,0,1):this.set(1,0,0,e,0,1,0,t,0,0,1,n,0,0,0,1),this}makeRotationX(e){let t=Math.cos(e),n=Math.sin(e);return this.set(1,0,0,0,0,t,-n,0,0,n,t,0,0,0,0,1),this}makeRotationY(e){let t=Math.cos(e),n=Math.sin(e);return this.set(t,0,n,0,0,1,0,0,-n,0,t,0,0,0,0,1),this}makeRotationZ(e){let t=Math.cos(e),n=Math.sin(e);return this.set(t,-n,0,0,n,t,0,0,0,0,1,0,0,0,0,1),this}makeRotationAxis(e,t){let n=Math.cos(t),s=Math.sin(t),r=1-n,a=e.x,o=e.y,c=e.z,l=r*a,h=r*o;return this.set(l*a+n,l*o-s*c,l*c+s*o,0,l*o+s*c,h*o+n,h*c-s*a,0,l*c-s*o,h*c+s*a,r*c*c+n,0,0,0,0,1),this}makeScale(e,t,n){return this.set(e,0,0,0,0,t,0,0,0,0,n,0,0,0,0,1),this}makeShear(e,t,n,s,r,a){return this.set(1,n,r,0,e,1,a,0,t,s,1,0,0,0,0,1),this}compose(e,t,n){let s=this.elements,r=t._x,a=t._y,o=t._z,c=t._w,l=r+r,h=a+a,f=o+o,u=r*l,d=r*h,m=r*f,b=a*h,p=a*f,g=o*f,w=c*l,_=c*h,y=c*f,E=n.x,A=n.y,x=n.z;return s[0]=(1-(b+g))*E,s[1]=(d+y)*E,s[2]=(m-_)*E,s[3]=0,s[4]=(d-y)*A,s[5]=(1-(u+g))*A,s[6]=(p+w)*A,s[7]=0,s[8]=(m+_)*x,s[9]=(p-w)*x,s[10]=(1-(u+b))*x,s[11]=0,s[12]=e.x,s[13]=e.y,s[14]=e.z,s[15]=1,this}decompose(e,t,n){let s=this.elements;e.x=s[12],e.y=s[13],e.z=s[14];let r=this.determinantAffine();if(r===0)return n.set(1,1,1),t.identity(),this;let a=$i.set(s[0],s[1],s[2]).length(),o=$i.set(s[4],s[5],s[6]).length(),c=$i.set(s[8],s[9],s[10]).length();r<0&&(a=-a),Mn.copy(this);let l=1/a,h=1/o,f=1/c;return Mn.elements[0]*=l,Mn.elements[1]*=l,Mn.elements[2]*=l,Mn.elements[4]*=h,Mn.elements[5]*=h,Mn.elements[6]*=h,Mn.elements[8]*=f,Mn.elements[9]*=f,Mn.elements[10]*=f,t.setFromRotationMatrix(Mn),n.x=a,n.y=o,n.z=c,this}makePerspective(e,t,n,s,r,a,o=vn,c=!1){let l=this.elements,h=2*r/(t-e),f=2*r/(n-s),u=(t+e)/(t-e),d=(n+s)/(n-s),m,b;if(c)m=r/(a-r),b=a*r/(a-r);else if(o===vn)m=-(a+r)/(a-r),b=-2*a*r/(a-r);else if(o===ps)m=-a/(a-r),b=-a*r/(a-r);else throw new Error("THREE.Matrix4.makePerspective(): Invalid coordinate system: "+o);return l[0]=h,l[4]=0,l[8]=u,l[12]=0,l[1]=0,l[5]=f,l[9]=d,l[13]=0,l[2]=0,l[6]=0,l[10]=m,l[14]=b,l[3]=0,l[7]=0,l[11]=-1,l[15]=0,this}makeOrthographic(e,t,n,s,r,a,o=vn,c=!1){let l=this.elements,h=2/(t-e),f=2/(n-s),u=-(t+e)/(t-e),d=-(n+s)/(n-s),m,b;if(c)m=1/(a-r),b=a/(a-r);else if(o===vn)m=-2/(a-r),b=-(a+r)/(a-r);else if(o===ps)m=-1/(a-r),b=-r/(a-r);else throw new Error("THREE.Matrix4.makeOrthographic(): Invalid coordinate system: "+o);return l[0]=h,l[4]=0,l[8]=0,l[12]=u,l[1]=0,l[5]=f,l[9]=0,l[13]=d,l[2]=0,l[6]=0,l[10]=m,l[14]=b,l[3]=0,l[7]=0,l[11]=0,l[15]=1,this}equals(e){let t=this.elements,n=e.elements;for(let s=0;s<16;s++)if(t[s]!==n[s])return!1;return!0}fromArray(e,t=0){for(let n=0;n<16;n++)this.elements[n]=e[n+t];return this}toArray(e=[],t=0){let n=this.elements;return e[t]=n[0],e[t+1]=n[1],e[t+2]=n[2],e[t+3]=n[3],e[t+4]=n[4],e[t+5]=n[5],e[t+6]=n[6],e[t+7]=n[7],e[t+8]=n[8],e[t+9]=n[9],e[t+10]=n[10],e[t+11]=n[11],e[t+12]=n[12],e[t+13]=n[13],e[t+14]=n[14],e[t+15]=n[15],e}},$i=new B,Mn=new St,cp=new B(0,0,0),hp=new B(1,1,1),li=new B,$r=new B,un=new B,jh=new St,Qh=new kn,ei=class i{constructor(e=0,t=0,n=0,s=i.DEFAULT_ORDER){this.isEuler=!0,this._x=e,this._y=t,this._z=n,this._order=s}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get order(){return this._order}set order(e){this._order=e,this._onChangeCallback()}set(e,t,n,s=this._order){return this._x=e,this._y=t,this._z=n,this._order=s,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._order)}copy(e){return this._x=e._x,this._y=e._y,this._z=e._z,this._order=e._order,this._onChangeCallback(),this}setFromRotationMatrix(e,t=this._order,n=!0){let s=e.elements,r=s[0],a=s[4],o=s[8],c=s[1],l=s[5],h=s[9],f=s[2],u=s[6],d=s[10];switch(t){case"XYZ":this._y=Math.asin(ot(o,-1,1)),Math.abs(o)<.9999999?(this._x=Math.atan2(-h,d),this._z=Math.atan2(-a,r)):(this._x=Math.atan2(u,l),this._z=0);break;case"YXZ":this._x=Math.asin(-ot(h,-1,1)),Math.abs(h)<.9999999?(this._y=Math.atan2(o,d),this._z=Math.atan2(c,l)):(this._y=Math.atan2(-f,r),this._z=0);break;case"ZXY":this._x=Math.asin(ot(u,-1,1)),Math.abs(u)<.9999999?(this._y=Math.atan2(-f,d),this._z=Math.atan2(-a,l)):(this._y=0,this._z=Math.atan2(c,r));break;case"ZYX":this._y=Math.asin(-ot(f,-1,1)),Math.abs(f)<.9999999?(this._x=Math.atan2(u,d),this._z=Math.atan2(c,r)):(this._x=0,this._z=Math.atan2(-a,l));break;case"YZX":this._z=Math.asin(ot(c,-1,1)),Math.abs(c)<.9999999?(this._x=Math.atan2(-h,l),this._y=Math.atan2(-f,r)):(this._x=0,this._y=Math.atan2(o,d));break;case"XZY":this._z=Math.asin(-ot(a,-1,1)),Math.abs(a)<.9999999?(this._x=Math.atan2(u,l),this._y=Math.atan2(o,r)):(this._x=Math.atan2(-h,d),this._y=0);break;default:Xe("Euler: .setFromRotationMatrix() encountered an unknown order: "+t)}return this._order=t,n===!0&&this._onChangeCallback(),this}setFromQuaternion(e,t,n){return jh.makeRotationFromQuaternion(e),this.setFromRotationMatrix(jh,t,n)}setFromVector3(e,t=this._order){return this.set(e.x,e.y,e.z,t)}reorder(e){return Qh.setFromEuler(this),this.setFromQuaternion(Qh,e)}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._order===this._order}fromArray(e){return this._x=e[0],this._y=e[1],this._z=e[2],e[3]!==void 0&&(this._order=e[3]),this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._order,e}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._order}};ei.DEFAULT_ORDER="XYZ";var Qs=class{constructor(){this.mask=1}set(e){this.mask=(1<<e|0)>>>0}enable(e){this.mask|=1<<e|0}enableAll(){this.mask=-1}toggle(e){this.mask^=1<<e|0}disable(e){this.mask&=~(1<<e|0)}disableAll(){this.mask=0}test(e){return(this.mask&e.mask)!==0}isEnabled(e){return(this.mask&(1<<e|0))!==0}},up=0,eu=new B,Ki=new kn,qn=new St,Kr=new B,Us=new B,dp=new B,fp=new kn,tu=new B(1,0,0),nu=new B(0,1,0),iu=new B(0,0,1),su={type:"added"},pp={type:"removed"},ji={type:"childadded",child:null},Pl={type:"childremoved",child:null},Ht=class i extends On{constructor(){super(),this.isObject3D=!0,Object.defineProperty(this,"id",{value:up++}),this.uuid=_i(),this.name="",this.type="Object3D",this.parent=null,this.children=[],this.up=i.DEFAULT_UP.clone();let e=new B,t=new ei,n=new kn,s=new B(1,1,1);function r(){n.setFromEuler(t,!1)}function a(){t.setFromQuaternion(n,void 0,!1)}t._onChange(r),n._onChange(a),Object.defineProperties(this,{position:{configurable:!0,enumerable:!0,value:e},rotation:{configurable:!0,enumerable:!0,value:t},quaternion:{configurable:!0,enumerable:!0,value:n},scale:{configurable:!0,enumerable:!0,value:s},modelViewMatrix:{value:new St},normalMatrix:{value:new je}}),this.matrix=new St,this.matrixWorld=new St,this.matrixAutoUpdate=i.DEFAULT_MATRIX_AUTO_UPDATE,this.matrixWorldAutoUpdate=i.DEFAULT_MATRIX_WORLD_AUTO_UPDATE,this.matrixWorldNeedsUpdate=!1,this.layers=new Qs,this.visible=!0,this.castShadow=!1,this.receiveShadow=!1,this.frustumCulled=!0,this.renderOrder=0,this.animations=[],this.customDepthMaterial=void 0,this.customDistanceMaterial=void 0,this.static=!1,this.userData={},this.pivot=null}onBeforeShadow(){}onAfterShadow(){}onBeforeRender(){}onAfterRender(){}applyMatrix4(e){this.matrixAutoUpdate&&this.updateMatrix(),this.matrix.premultiply(e),this.matrix.decompose(this.position,this.quaternion,this.scale),this.pivot!==null&&this.position.copy(this.pivot).applyMatrix4(this.matrix).sub(this.pivot)}applyQuaternion(e){return this.quaternion.premultiply(e),this}setRotationFromAxisAngle(e,t){this.quaternion.setFromAxisAngle(e,t)}setRotationFromEuler(e){this.quaternion.setFromEuler(e,!0)}setRotationFromMatrix(e){this.quaternion.setFromRotationMatrix(e)}setRotationFromQuaternion(e){this.quaternion.copy(e)}rotateOnAxis(e,t){return Ki.setFromAxisAngle(e,t),this.quaternion.multiply(Ki),this}rotateOnWorldAxis(e,t){return Ki.setFromAxisAngle(e,t),this.quaternion.premultiply(Ki),this}rotateX(e){return this.rotateOnAxis(tu,e)}rotateY(e){return this.rotateOnAxis(nu,e)}rotateZ(e){return this.rotateOnAxis(iu,e)}translateOnAxis(e,t){return eu.copy(e).applyQuaternion(this.quaternion),this.position.add(eu.multiplyScalar(t)),this}translateX(e){return this.translateOnAxis(tu,e)}translateY(e){return this.translateOnAxis(nu,e)}translateZ(e){return this.translateOnAxis(iu,e)}localToWorld(e){return this.updateWorldMatrix(!0,!1),e.applyMatrix4(this.matrixWorld)}worldToLocal(e){return this.updateWorldMatrix(!0,!1),e.applyMatrix4(qn.copy(this.matrixWorld).invert())}lookAt(e,t,n){e.isVector3?Kr.copy(e):Kr.set(e,t,n);let s=this.parent;this.updateWorldMatrix(!0,!1),Us.setFromMatrixPosition(this.matrixWorld),this.isCamera||this.isLight?qn.lookAt(Us,Kr,this.up):qn.lookAt(Kr,Us,this.up),this.quaternion.setFromRotationMatrix(qn),s&&(qn.extractRotation(s.matrixWorld),Ki.setFromRotationMatrix(qn),this.quaternion.premultiply(Ki.invert()))}add(e){if(arguments.length>1){for(let t=0;t<arguments.length;t++)this.add(arguments[t]);return this}return e===this?(Ye("Object3D.add: object can't be added as a child of itself.",e),this):(e&&e.isObject3D?(e.removeFromParent(),e.parent=this,this.children.push(e),e.dispatchEvent(su),ji.child=e,this.dispatchEvent(ji),ji.child=null):Ye("Object3D.add: object not an instance of THREE.Object3D.",e),this)}remove(e){if(arguments.length>1){for(let n=0;n<arguments.length;n++)this.remove(arguments[n]);return this}let t=this.children.indexOf(e);return t!==-1&&(e.parent=null,this.children.splice(t,1),e.dispatchEvent(pp),Pl.child=e,this.dispatchEvent(Pl),Pl.child=null),this}removeFromParent(){let e=this.parent;return e!==null&&e.remove(this),this}clear(){return this.remove(...this.children)}attach(e){return this.updateWorldMatrix(!0,!1),qn.copy(this.matrixWorld).invert(),e.parent!==null&&(e.parent.updateWorldMatrix(!0,!1),qn.multiply(e.parent.matrixWorld)),e.applyMatrix4(qn),e.removeFromParent(),e.parent=this,this.children.push(e),e.updateWorldMatrix(!1,!0),e.dispatchEvent(su),ji.child=e,this.dispatchEvent(ji),ji.child=null,this}getObjectById(e){return this.getObjectByProperty("id",e)}getObjectByName(e){return this.getObjectByProperty("name",e)}getObjectByProperty(e,t){if(this[e]===t)return this;for(let n=0,s=this.children.length;n<s;n++){let a=this.children[n].getObjectByProperty(e,t);if(a!==void 0)return a}}getObjectsByProperty(e,t,n=[]){this[e]===t&&n.push(this);let s=this.children;for(let r=0,a=s.length;r<a;r++)s[r].getObjectsByProperty(e,t,n);return n}getWorldPosition(e){return this.updateWorldMatrix(!0,!1),e.setFromMatrixPosition(this.matrixWorld)}getWorldQuaternion(e){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(Us,e,dp),e}getWorldScale(e){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(Us,fp,e),e}getWorldDirection(e){this.updateWorldMatrix(!0,!1);let t=this.matrixWorld.elements;return e.set(t[8],t[9],t[10]).normalize()}raycast(){}intersectsFrustum(){return!0}traverse(e){e(this);let t=this.children;for(let n=0,s=t.length;n<s;n++)t[n].traverse(e)}traverseVisible(e){if(this.visible===!1)return;e(this);let t=this.children;for(let n=0,s=t.length;n<s;n++)t[n].traverseVisible(e)}traverseAncestors(e){let t=this.parent;t!==null&&(e(t),t.traverseAncestors(e))}updateMatrix(){this.matrix.compose(this.position,this.quaternion,this.scale);let e=this.pivot;if(e!==null){let t=e.x,n=e.y,s=e.z,r=this.matrix.elements;r[12]+=t-r[0]*t-r[4]*n-r[8]*s,r[13]+=n-r[1]*t-r[5]*n-r[9]*s,r[14]+=s-r[2]*t-r[6]*n-r[10]*s}this.matrixWorldNeedsUpdate=!0}updateMatrixWorld(e){this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||e)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,e=!0);let t=this.children;for(let n=0,s=t.length;n<s;n++)t[n].updateMatrixWorld(e)}updateWorldMatrix(e,t,n=!1){let s=this.parent;if(e===!0&&s!==null&&s.updateWorldMatrix(!0,!1),this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||n)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,n=!0),t===!0){let r=this.children;for(let a=0,o=r.length;a<o;a++)r[a].updateWorldMatrix(!1,!0,n)}}toJSON(e){let t=e===void 0||typeof e=="string",n={};t&&(e={geometries:{},materials:{},textures:{},images:{},shapes:{},skeletons:{},animations:{},nodes:{}},n.metadata={version:4.7,type:"Object",generator:"Object3D.toJSON"});let s={};s.uuid=this.uuid,s.type=this.type,s.name=this.name,s.castShadow=this.castShadow,s.receiveShadow=this.receiveShadow,s.visible=this.visible,s.frustumCulled=this.frustumCulled,s.renderOrder=this.renderOrder,s.static=this.static,s.matrixAutoUpdate=this.matrixAutoUpdate,Object.keys(this.userData).length>0&&(s.userData=this.userData),s.layers=this.layers.mask,s.matrix=this.matrix.toArray(),s.up=this.up.toArray(),this.pivot!==null&&(s.pivot=this.pivot.toArray()),this.morphTargetDictionary!==void 0&&(s.morphTargetDictionary=Object.assign({},this.morphTargetDictionary)),this.morphTargetInfluences!==void 0&&(s.morphTargetInfluences=this.morphTargetInfluences.slice()),this.isInstancedMesh&&(s.type="InstancedMesh",s.count=this.count,s.instanceMatrix=this.instanceMatrix.toJSON(),this.instanceColor!==null&&(s.instanceColor=this.instanceColor.toJSON())),this.isBatchedMesh&&(s.type="BatchedMesh",s.perObjectFrustumCulled=this.perObjectFrustumCulled,s.sortObjects=this.sortObjects,s.drawRanges=this._drawRanges,s.reservedRanges=this._reservedRanges,s.geometryInfo=this._geometryInfo.map(o=>({...o,boundingBox:o.boundingBox?o.boundingBox.toJSON():void 0,boundingSphere:o.boundingSphere?o.boundingSphere.toJSON():void 0})),s.instanceInfo=this._instanceInfo.map(o=>({...o})),s.availableInstanceIds=this._availableInstanceIds.slice(),s.availableGeometryIds=this._availableGeometryIds.slice(),s.nextIndexStart=this._nextIndexStart,s.nextVertexStart=this._nextVertexStart,s.geometryCount=this._geometryCount,s.maxInstanceCount=this._maxInstanceCount,s.maxVertexCount=this._maxVertexCount,s.maxIndexCount=this._maxIndexCount,s.geometryInitialized=this._geometryInitialized,s.matricesTexture=this._matricesTexture.toJSON(e),s.indirectTexture=this._indirectTexture.toJSON(e),this._colorsTexture!==null&&(s.colorsTexture=this._colorsTexture.toJSON(e)),this.boundingSphere!==null&&(s.boundingSphere=this.boundingSphere.toJSON()),this.boundingBox!==null&&(s.boundingBox=this.boundingBox.toJSON()));function r(o,c){return o[c.uuid]===void 0&&(o[c.uuid]=c.toJSON(e)),c.uuid}if(this.isScene)this.background&&(this.background.isColor?s.background=this.background.toJSON():this.background.isTexture&&(s.background=this.background.toJSON(e).uuid)),this.environment&&this.environment.isTexture&&this.environment.isRenderTargetTexture!==!0&&(s.environment=this.environment.toJSON(e).uuid);else if(this.isMesh||this.isLine||this.isPoints){s.geometry=r(e.geometries,this.geometry);let o=this.geometry.parameters;if(o!==void 0&&o.shapes!==void 0){let c=o.shapes;if(Array.isArray(c))for(let l=0,h=c.length;l<h;l++){let f=c[l];r(e.shapes,f)}else r(e.shapes,c)}}if(this.isSkinnedMesh&&(s.bindMode=this.bindMode,s.bindMatrix=this.bindMatrix.toArray(),this.skeleton!==void 0&&(r(e.skeletons,this.skeleton),s.skeleton=this.skeleton.uuid)),this.material!==void 0)if(Array.isArray(this.material)){let o=[];for(let c=0,l=this.material.length;c<l;c++)o.push(r(e.materials,this.material[c]));s.material=o}else s.material=r(e.materials,this.material);if(this.children.length>0){s.children=[];for(let o=0;o<this.children.length;o++)s.children.push(this.children[o].toJSON(e).object)}if(this.animations.length>0){s.animations=[];for(let o=0;o<this.animations.length;o++){let c=this.animations[o];s.animations.push(r(e.animations,c))}}if(t){let o=a(e.geometries),c=a(e.materials),l=a(e.textures),h=a(e.images),f=a(e.shapes),u=a(e.skeletons),d=a(e.animations),m=a(e.nodes);o.length>0&&(n.geometries=o),c.length>0&&(n.materials=c),l.length>0&&(n.textures=l),h.length>0&&(n.images=h),f.length>0&&(n.shapes=f),u.length>0&&(n.skeletons=u),d.length>0&&(n.animations=d),m.length>0&&(n.nodes=m)}return n.object=s,n;function a(o){let c=[];for(let l in o){let h=o[l];delete h.metadata,c.push(h)}return c}}clone(e){return new this.constructor().copy(this,e)}copy(e,t=!0){if(this.name=e.name,this.up.copy(e.up),this.position.copy(e.position),this.rotation.order=e.rotation.order,this.quaternion.copy(e.quaternion),this.scale.copy(e.scale),this.pivot=e.pivot!==null?e.pivot.clone():null,this.matrix.copy(e.matrix),this.matrixWorld.copy(e.matrixWorld),this.matrixAutoUpdate=e.matrixAutoUpdate,this.matrixWorldAutoUpdate=e.matrixWorldAutoUpdate,this.matrixWorldNeedsUpdate=e.matrixWorldNeedsUpdate,this.layers.mask=e.layers.mask,this.visible=e.visible,this.castShadow=e.castShadow,this.receiveShadow=e.receiveShadow,this.frustumCulled=e.frustumCulled,this.renderOrder=e.renderOrder,this.static=e.static,this.animations=e.animations.slice(),this.userData=JSON.parse(JSON.stringify(e.userData)),t===!0)for(let n=0;n<e.children.length;n++){let s=e.children[n];this.add(s.clone())}return this}dispose(){this.dispatchEvent({type:"dispose"})}};Ht.DEFAULT_UP=new B(0,1,0);Ht.DEFAULT_MATRIX_AUTO_UPDATE=!0;Ht.DEFAULT_MATRIX_WORLD_AUTO_UPDATE=!0;var Kn=class extends Ht{constructor(){super(),this.isGroup=!0,this.type="Group"}},mp={type:"move"},xs=class{constructor(){this._targetRay=null,this._grip=null,this._hand=null}getHandSpace(){return this._hand===null&&(this._hand=new Kn,this._hand.matrixAutoUpdate=!1,this._hand.visible=!1,this._hand.joints={},this._hand.inputState={pinching:!1}),this._hand}getTargetRaySpace(){return this._targetRay===null&&(this._targetRay=new Kn,this._targetRay.matrixAutoUpdate=!1,this._targetRay.visible=!1,this._targetRay.hasLinearVelocity=!1,this._targetRay.linearVelocity=new B,this._targetRay.hasAngularVelocity=!1,this._targetRay.angularVelocity=new B),this._targetRay}getGripSpace(){return this._grip===null&&(this._grip=new Kn,this._grip.matrixAutoUpdate=!1,this._grip.visible=!1,this._grip.hasLinearVelocity=!1,this._grip.linearVelocity=new B,this._grip.hasAngularVelocity=!1,this._grip.angularVelocity=new B,this._grip.eventsEnabled=!1),this._grip}dispatchEvent(e){return this._targetRay!==null&&this._targetRay.dispatchEvent(e),this._grip!==null&&this._grip.dispatchEvent(e),this._hand!==null&&this._hand.dispatchEvent(e),this}connect(e){if(e&&e.hand){let t=this._hand;if(t)for(let n of e.hand.values())this._getHandJoint(t,n)}return this.dispatchEvent({type:"connected",data:e}),this}disconnect(e){return this.dispatchEvent({type:"disconnected",data:e}),this._targetRay!==null&&(this._targetRay.visible=!1),this._grip!==null&&(this._grip.visible=!1),this._hand!==null&&(this._hand.visible=!1),this}update(e,t,n){let s=null,r=null,a=null,o=this._targetRay,c=this._grip,l=this._hand;if(e&&t.session.visibilityState!=="visible-blurred"){if(l&&e.hand){a=!0;for(let b of e.hand.values()){let p=t.getJointPose(b,n),g=this._getHandJoint(l,b);p!==null&&(g.matrix.fromArray(p.transform.matrix),g.matrix.decompose(g.position,g.quaternion,g.scale),g.matrixWorldNeedsUpdate=!0,g.jointRadius=p.radius),g.visible=p!==null}let h=l.joints["index-finger-tip"],f=l.joints["thumb-tip"],u=h.position.distanceTo(f.position),d=.02,m=.005;l.inputState.pinching&&u>d+m?(l.inputState.pinching=!1,this.dispatchEvent({type:"pinchend",handedness:e.handedness,target:this})):!l.inputState.pinching&&u<=d-m&&(l.inputState.pinching=!0,this.dispatchEvent({type:"pinchstart",handedness:e.handedness,target:this}))}else c!==null&&e.gripSpace&&(r=t.getPose(e.gripSpace,n),r!==null&&(c.matrix.fromArray(r.transform.matrix),c.matrix.decompose(c.position,c.quaternion,c.scale),c.matrixWorldNeedsUpdate=!0,r.linearVelocity?(c.hasLinearVelocity=!0,c.linearVelocity.copy(r.linearVelocity)):c.hasLinearVelocity=!1,r.angularVelocity?(c.hasAngularVelocity=!0,c.angularVelocity.copy(r.angularVelocity)):c.hasAngularVelocity=!1,c.eventsEnabled&&c.dispatchEvent({type:"gripUpdated",data:e,target:this})));o!==null&&(s=t.getPose(e.targetRaySpace,n),s===null&&r!==null&&(s=r),s!==null&&(o.matrix.fromArray(s.transform.matrix),o.matrix.decompose(o.position,o.quaternion,o.scale),o.matrixWorldNeedsUpdate=!0,s.linearVelocity?(o.hasLinearVelocity=!0,o.linearVelocity.copy(s.linearVelocity)):o.hasLinearVelocity=!1,s.angularVelocity?(o.hasAngularVelocity=!0,o.angularVelocity.copy(s.angularVelocity)):o.hasAngularVelocity=!1,this.dispatchEvent(mp)))}return o!==null&&(o.visible=s!==null),c!==null&&(c.visible=r!==null),l!==null&&(l.visible=a!==null),this}_getHandJoint(e,t){if(e.joints[t.jointName]===void 0){let n=new Kn;n.matrixAutoUpdate=!1,n.visible=!1,e.joints[t.jointName]=n,e.add(n)}return e.joints[t.jointName]}},pd={aliceblue:15792383,antiquewhite:16444375,aqua:65535,aquamarine:8388564,azure:15794175,beige:16119260,bisque:16770244,black:0,blanchedalmond:16772045,blue:255,blueviolet:9055202,brown:10824234,burlywood:14596231,cadetblue:6266528,chartreuse:8388352,chocolate:13789470,coral:16744272,cornflowerblue:6591981,cornsilk:16775388,crimson:14423100,cyan:65535,darkblue:139,darkcyan:35723,darkgoldenrod:12092939,darkgray:11119017,darkgreen:25600,darkgrey:11119017,darkkhaki:12433259,darkmagenta:9109643,darkolivegreen:5597999,darkorange:16747520,darkorchid:10040012,darkred:9109504,darksalmon:15308410,darkseagreen:9419919,darkslateblue:4734347,darkslategray:3100495,darkslategrey:3100495,darkturquoise:52945,darkviolet:9699539,deeppink:16716947,deepskyblue:49151,dimgray:6908265,dimgrey:6908265,dodgerblue:2003199,firebrick:11674146,floralwhite:16775920,forestgreen:2263842,fuchsia:16711935,gainsboro:14474460,ghostwhite:16316671,gold:16766720,goldenrod:14329120,gray:8421504,green:32768,greenyellow:11403055,grey:8421504,honeydew:15794160,hotpink:16738740,indianred:13458524,indigo:4915330,ivory:16777200,khaki:15787660,lavender:15132410,lavenderblush:16773365,lawngreen:8190976,lemonchiffon:16775885,lightblue:11393254,lightcoral:15761536,lightcyan:14745599,lightgoldenrodyellow:16448210,lightgray:13882323,lightgreen:9498256,lightgrey:13882323,lightpink:16758465,lightsalmon:16752762,lightseagreen:2142890,lightskyblue:8900346,lightslategray:7833753,lightslategrey:7833753,lightsteelblue:11584734,lightyellow:16777184,lime:65280,limegreen:3329330,linen:16445670,magenta:16711935,maroon:8388608,mediumaquamarine:6737322,mediumblue:205,mediumorchid:12211667,mediumpurple:9662683,mediumseagreen:3978097,mediumslateblue:8087790,mediumspringgreen:64154,mediumturquoise:4772300,mediumvioletred:13047173,midnightblue:1644912,mintcream:16121850,mistyrose:16770273,moccasin:16770229,navajowhite:16768685,navy:128,oldlace:16643558,olive:8421376,olivedrab:7048739,orange:16753920,orangered:16729344,orchid:14315734,palegoldenrod:15657130,palegreen:10025880,paleturquoise:11529966,palevioletred:14381203,papayawhip:16773077,peachpuff:16767673,peru:13468991,pink:16761035,plum:14524637,powderblue:11591910,purple:8388736,rebeccapurple:6697881,red:16711680,rosybrown:12357519,royalblue:4286945,saddlebrown:9127187,salmon:16416882,sandybrown:16032864,seagreen:3050327,seashell:16774638,sienna:10506797,silver:12632256,skyblue:8900331,slateblue:6970061,slategray:7372944,slategrey:7372944,snow:16775930,springgreen:65407,steelblue:4620980,tan:13808780,teal:32896,thistle:14204888,tomato:16737095,turquoise:4251856,violet:15631086,wheat:16113331,white:16777215,whitesmoke:16119285,yellow:16776960,yellowgreen:10145074},ci={h:0,s:0,l:0},jr={h:0,s:0,l:0};function Il(i,e,t){return t<0&&(t+=1),t>1&&(t-=1),t<1/6?i+(e-i)*6*t:t<1/2?e:t<2/3?i+(e-i)*6*(2/3-t):i}var st=class{constructor(e,t,n){return this.isColor=!0,this.r=1,this.g=1,this.b=1,this.set(e,t,n)}set(e,t,n){if(t===void 0&&n===void 0){let s=e;s&&s.isColor?this.copy(s):typeof s=="number"?this.setHex(s):typeof s=="string"&&this.setStyle(s)}else this.setRGB(e,t,n);return this}setScalar(e){return this.r=e,this.g=e,this.b=e,this}setHex(e,t=fn){return e=Math.floor(e),this.r=(e>>16&255)/255,this.g=(e>>8&255)/255,this.b=(e&255)/255,ht.colorSpaceToWorking(this,t),this}setRGB(e,t,n,s=ht.workingColorSpace){return this.r=e,this.g=t,this.b=n,ht.colorSpaceToWorking(this,s),this}setHSL(e,t,n,s=ht.workingColorSpace){if(e=rp(e,1),t=ot(t,0,1),n=ot(n,0,1),t===0)this.r=this.g=this.b=n;else{let r=n<=.5?n*(1+t):n+t-n*t,a=2*n-r;this.r=Il(a,r,e+1/3),this.g=Il(a,r,e),this.b=Il(a,r,e-1/3)}return ht.colorSpaceToWorking(this,s),this}setStyle(e,t=fn){function n(r){r!==void 0&&parseFloat(r)<1&&Xe("Color: Alpha component of "+e+" will be ignored.")}let s;if(s=/^(\w+)\(([^\)]*)\)/.exec(e)){let r,a=s[1],o=s[2];switch(a){case"rgb":case"rgba":if(r=/^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o))return n(r[4]),this.setRGB(Math.min(255,parseInt(r[1],10))/255,Math.min(255,parseInt(r[2],10))/255,Math.min(255,parseInt(r[3],10))/255,t);if(r=/^\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o))return n(r[4]),this.setRGB(Math.min(100,parseFloat(r[1]))/100,Math.min(100,parseFloat(r[2]))/100,Math.min(100,parseFloat(r[3]))/100,t);break;case"hsl":case"hsla":if(r=/^\s*([+-]?(?:\d+(?:\.\d+)?|\.\d+))\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o))return n(r[4]),this.setHSL(parseFloat(r[1])/360,parseFloat(r[2])/100,parseFloat(r[3])/100,t);break;default:Xe("Color: Unknown color model "+e)}}else if(s=/^\#([A-Fa-f\d]+)$/.exec(e)){let r=s[1],a=r.length;if(a===3)return this.setRGB(parseInt(r.charAt(0),16)/15,parseInt(r.charAt(1),16)/15,parseInt(r.charAt(2),16)/15,t);if(a===6)return this.setHex(parseInt(r,16),t);Xe("Color: Invalid hex color "+e)}else if(e&&e.length>0)return this.setColorName(e,t);return this}setColorName(e,t=fn){let n=pd[e.toLowerCase()];return n!==void 0?this.setHex(n,t):Xe("Color: Unknown color "+e),this}clone(){return new this.constructor(this.r,this.g,this.b)}copy(e){return this.r=e.r,this.g=e.g,this.b=e.b,this}copySRGBToLinear(e){return this.r=jn(e.r),this.g=jn(e.g),this.b=jn(e.b),this}copyLinearToSRGB(e){return this.r=ds(e.r),this.g=ds(e.g),this.b=ds(e.b),this}convertSRGBToLinear(){return this.copySRGBToLinear(this),this}convertLinearToSRGB(){return this.copyLinearToSRGB(this),this}getHex(e=fn){return ht.workingToColorSpace(Kt.copy(this),e),Math.round(ot(Kt.r*255,0,255))*65536+Math.round(ot(Kt.g*255,0,255))*256+Math.round(ot(Kt.b*255,0,255))}getHexString(e=fn){return("000000"+this.getHex(e).toString(16)).slice(-6)}getHSL(e,t=ht.workingColorSpace){ht.workingToColorSpace(Kt.copy(this),t);let n=Kt.r,s=Kt.g,r=Kt.b,a=Math.max(n,s,r),o=Math.min(n,s,r),c,l,h=(o+a)/2;if(o===a)c=0,l=0;else{let f=a-o;switch(l=h<=.5?f/(a+o):f/(2-a-o),a){case n:c=(s-r)/f+(s<r?6:0);break;case s:c=(r-n)/f+2;break;case r:c=(n-s)/f+4;break}c/=6}return e.h=c,e.s=l,e.l=h,e}getRGB(e,t=ht.workingColorSpace){return ht.workingToColorSpace(Kt.copy(this),t),e.r=Kt.r,e.g=Kt.g,e.b=Kt.b,e}getStyle(e=fn){ht.workingToColorSpace(Kt.copy(this),e);let t=Kt.r,n=Kt.g,s=Kt.b;return e!==fn?`color(${e} ${t.toFixed(3)} ${n.toFixed(3)} ${s.toFixed(3)})`:`rgb(${Math.round(t*255)},${Math.round(n*255)},${Math.round(s*255)})`}offsetHSL(e,t,n){return this.getHSL(ci),this.setHSL(ci.h+e,ci.s+t,ci.l+n)}add(e){return this.r+=e.r,this.g+=e.g,this.b+=e.b,this}addColors(e,t){return this.r=e.r+t.r,this.g=e.g+t.g,this.b=e.b+t.b,this}addScalar(e){return this.r+=e,this.g+=e,this.b+=e,this}sub(e){return this.r=Math.max(0,this.r-e.r),this.g=Math.max(0,this.g-e.g),this.b=Math.max(0,this.b-e.b),this}multiply(e){return this.r*=e.r,this.g*=e.g,this.b*=e.b,this}multiplyScalar(e){return this.r*=e,this.g*=e,this.b*=e,this}lerp(e,t){return this.r+=(e.r-this.r)*t,this.g+=(e.g-this.g)*t,this.b+=(e.b-this.b)*t,this}lerpColors(e,t,n){return this.r=e.r+(t.r-e.r)*n,this.g=e.g+(t.g-e.g)*n,this.b=e.b+(t.b-e.b)*n,this}lerpHSL(e,t){this.getHSL(ci),e.getHSL(jr);let n=Al(ci.h,jr.h,t),s=Al(ci.s,jr.s,t),r=Al(ci.l,jr.l,t);return this.setHSL(n,s,r),this}setFromVector3(e){return this.r=e.x,this.g=e.y,this.b=e.z,this}applyMatrix3(e){let t=this.r,n=this.g,s=this.b,r=e.elements;return this.r=r[0]*t+r[3]*n+r[6]*s,this.g=r[1]*t+r[4]*n+r[7]*s,this.b=r[2]*t+r[5]*n+r[8]*s,this}equals(e){return e.r===this.r&&e.g===this.g&&e.b===this.b}fromArray(e,t=0){return this.r=e[t],this.g=e[t+1],this.b=e[t+2],this}toArray(e=[],t=0){return e[t]=this.r,e[t+1]=this.g,e[t+2]=this.b,e}fromBufferAttribute(e,t){return this.r=e.getX(t),this.g=e.getY(t),this.b=e.getZ(t),this}toJSON(){return this.getHex()}*[Symbol.iterator](){yield this.r,yield this.g,yield this.b}},Kt=new st;st.NAMES=pd;var er=class i{constructor(e,t=1,n=1e3){this.isFog=!0,this.name="",this.color=new st(e),this.near=t,this.far=n}clone(){return new i(this.color,this.near,this.far)}toJSON(){return{type:"Fog",name:this.name,color:this.color.getHex(),near:this.near,far:this.far}}},tr=class extends Ht{constructor(){super(),this.isScene=!0,this.type="Scene",this.background=null,this.environment=null,this.fog=null,this.backgroundBlurriness=0,this.backgroundIntensity=1,this.backgroundRotation=new ei,this.environmentIntensity=1,this.environmentRotation=new ei,this.overrideMaterial=null,typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}copy(e,t){return super.copy(e,t),this.background=e.background!==null?e.background.clone():null,this.environment=e.environment!==null?e.environment.clone():null,this.fog=e.fog!==null?e.fog.clone():null,this.backgroundBlurriness=e.backgroundBlurriness,this.backgroundIntensity=e.backgroundIntensity,this.backgroundRotation.copy(e.backgroundRotation),this.environmentIntensity=e.environmentIntensity,this.environmentRotation.copy(e.environmentRotation),this.overrideMaterial=e.overrideMaterial!==null?e.overrideMaterial.clone():null,this.matrixAutoUpdate=e.matrixAutoUpdate,this}toJSON(e){let t=super.toJSON(e);return this.fog!==null&&(t.object.fog=this.fog.toJSON()),t.object.backgroundBlurriness=this.backgroundBlurriness,t.object.backgroundIntensity=this.backgroundIntensity,t.object.backgroundRotation=this.backgroundRotation.toArray(),t.object.environmentIntensity=this.environmentIntensity,t.object.environmentRotation=this.environmentRotation.toArray(),t}},Sn=new B,Yn=new B,Ll=new B,Zn=new B,Qi=new B,es=new B,ru=new B,Dl=new B,Ul=new B,Fl=new B,Ol=new Ct,kl=new Ct,Bl=new Ct,Un=class i{constructor(e=new B,t=new B,n=new B){this.a=e,this.b=t,this.c=n}static getNormal(e,t,n,s){s.subVectors(n,t),Sn.subVectors(e,t),s.cross(Sn);let r=s.lengthSq();return r>0?s.multiplyScalar(1/Math.sqrt(r)):s.set(0,0,0)}static getBarycoord(e,t,n,s,r){Sn.subVectors(s,t),Yn.subVectors(n,t),Ll.subVectors(e,t);let a=Sn.dot(Sn),o=Sn.dot(Yn),c=Sn.dot(Ll),l=Yn.dot(Yn),h=Yn.dot(Ll),f=a*l-o*o;if(f===0)return r.set(0,0,0),null;let u=1/f,d=(l*c-o*h)*u,m=(a*h-o*c)*u;return r.set(1-d-m,m,d)}static containsPoint(e,t,n,s){return this.getBarycoord(e,t,n,s,Zn)===null?!1:Zn.x>=0&&Zn.y>=0&&Zn.x+Zn.y<=1}static getInterpolation(e,t,n,s,r,a,o,c){return this.getBarycoord(e,t,n,s,Zn)===null?(c.x=0,c.y=0,"z"in c&&(c.z=0),"w"in c&&(c.w=0),null):(c.setScalar(0),c.addScaledVector(r,Zn.x),c.addScaledVector(a,Zn.y),c.addScaledVector(o,Zn.z),c)}static getInterpolatedAttribute(e,t,n,s,r,a){return Ol.setScalar(0),kl.setScalar(0),Bl.setScalar(0),Ol.fromBufferAttribute(e,t),kl.fromBufferAttribute(e,n),Bl.fromBufferAttribute(e,s),a.setScalar(0),a.addScaledVector(Ol,r.x),a.addScaledVector(kl,r.y),a.addScaledVector(Bl,r.z),a}static isFrontFacing(e,t,n,s){return Sn.subVectors(n,t),Yn.subVectors(e,t),Sn.cross(Yn).dot(s)<0}set(e,t,n){return this.a.copy(e),this.b.copy(t),this.c.copy(n),this}setFromPointsAndIndices(e,t,n,s){return this.a.copy(e[t]),this.b.copy(e[n]),this.c.copy(e[s]),this}setFromAttributeAndIndices(e,t,n,s){return this.a.fromBufferAttribute(e,t),this.b.fromBufferAttribute(e,n),this.c.fromBufferAttribute(e,s),this}clone(){return new this.constructor().copy(this)}copy(e){return this.a.copy(e.a),this.b.copy(e.b),this.c.copy(e.c),this}getArea(){return Sn.subVectors(this.c,this.b),Yn.subVectors(this.a,this.b),Sn.cross(Yn).length()*.5}getMidpoint(e){return e.addVectors(this.a,this.b).add(this.c).multiplyScalar(1/3)}getNormal(e){return i.getNormal(this.a,this.b,this.c,e)}getPlane(e){return e.setFromCoplanarPoints(this.a,this.b,this.c)}getBarycoord(e,t){return i.getBarycoord(e,this.a,this.b,this.c,t)}getInterpolation(e,t,n,s,r){return i.getInterpolation(e,this.a,this.b,this.c,t,n,s,r)}containsPoint(e){return i.containsPoint(e,this.a,this.b,this.c)}isFrontFacing(e){return i.isFrontFacing(this.a,this.b,this.c,e)}intersectsBox(e){return e.intersectsTriangle(this)}closestPointToPoint(e,t){let n=this.a,s=this.b,r=this.c,a,o;Qi.subVectors(s,n),es.subVectors(r,n),Dl.subVectors(e,n);let c=Qi.dot(Dl),l=es.dot(Dl);if(c<=0&&l<=0)return t.copy(n);Ul.subVectors(e,s);let h=Qi.dot(Ul),f=es.dot(Ul);if(h>=0&&f<=h)return t.copy(s);let u=c*f-h*l;if(u<=0&&c>=0&&h<=0&&c-h>0)return a=c/(c-h),t.copy(n).addScaledVector(Qi,a);Fl.subVectors(e,r);let d=Qi.dot(Fl),m=es.dot(Fl);if(m>=0&&d<=m)return t.copy(r);let b=d*l-c*m;if(b<=0&&l>=0&&m<=0)return o=l/(l-m),t.copy(n).addScaledVector(es,o);let p=h*m-d*f;if(p<=0&&f-h>=0&&d-m>=0)return ru.subVectors(r,s),o=(f-h)/(f-h+(d-m)),t.copy(s).addScaledVector(ru,o);let g=1/(p+b+u);return a=b*g,o=u*g,t.copy(n).addScaledVector(Qi,a).addScaledVector(es,o)}equals(e){return e.a.equals(this.a)&&e.b.equals(this.b)&&e.c.equals(this.c)}},fi=class{constructor(e=new B(1/0,1/0,1/0),t=new B(-1/0,-1/0,-1/0)){this.isBox3=!0,this.min=e,this.max=t}set(e,t){return this.min.copy(e),this.max.copy(t),this}setFromArray(e){this.makeEmpty();for(let t=0,n=e.length;t<n;t+=3)this.expandByPoint(wn.fromArray(e,t));return this}setFromBufferAttribute(e){this.makeEmpty();for(let t=0,n=e.count;t<n;t++)this.expandByPoint(wn.fromBufferAttribute(e,t));return this}setFromPoints(e){this.makeEmpty();for(let t=0,n=e.length;t<n;t++)this.expandByPoint(e[t]);return this}setFromCenterAndSize(e,t){let n=wn.copy(t).multiplyScalar(.5);return this.min.copy(e).sub(n),this.max.copy(e).add(n),this}setFromObject(e,t=!1){return this.makeEmpty(),this.expandByObject(e,t)}clone(){return new this.constructor().copy(this)}copy(e){return this.min.copy(e.min),this.max.copy(e.max),this}makeEmpty(){return this.min.x=this.min.y=this.min.z=1/0,this.max.x=this.max.y=this.max.z=-1/0,this}isEmpty(){return this.max.x<this.min.x||this.max.y<this.min.y||this.max.z<this.min.z}getCenter(e){return this.isEmpty()?e.set(0,0,0):e.addVectors(this.min,this.max).multiplyScalar(.5)}getSize(e){return this.isEmpty()?e.set(0,0,0):e.subVectors(this.max,this.min)}expandByPoint(e){return this.min.min(e),this.max.max(e),this}expandByVector(e){return this.min.sub(e),this.max.add(e),this}expandByScalar(e){return this.min.addScalar(-e),this.max.addScalar(e),this}expandByObject(e,t=!1){e.updateWorldMatrix(!1,!1);let n=e.geometry;if(n!==void 0){let r=n.getAttribute("position");if(t===!0&&r!==void 0&&e.isInstancedMesh!==!0&&e.isBatchedMesh!==!0)for(let a=0,o=r.count;a<o;a++)e.isMesh===!0?e.getVertexPosition(a,wn):wn.fromBufferAttribute(r,a),wn.applyMatrix4(e.matrixWorld),this.expandByPoint(wn);else e.boundingBox!==void 0?(e.boundingBox===null&&e.computeBoundingBox(),Qr.copy(e.boundingBox)):(n.boundingBox===null&&n.computeBoundingBox(),Qr.copy(n.boundingBox)),Qr.applyMatrix4(e.matrixWorld),this.union(Qr)}let s=e.children;for(let r=0,a=s.length;r<a;r++)this.expandByObject(s[r],t);return this}containsPoint(e){return e.x>=this.min.x&&e.x<=this.max.x&&e.y>=this.min.y&&e.y<=this.max.y&&e.z>=this.min.z&&e.z<=this.max.z}containsBox(e){return this.min.x<=e.min.x&&e.max.x<=this.max.x&&this.min.y<=e.min.y&&e.max.y<=this.max.y&&this.min.z<=e.min.z&&e.max.z<=this.max.z}getParameter(e,t){return t.set((e.x-this.min.x)/(this.max.x-this.min.x),(e.y-this.min.y)/(this.max.y-this.min.y),(e.z-this.min.z)/(this.max.z-this.min.z))}intersectsBox(e){return e.max.x>=this.min.x&&e.min.x<=this.max.x&&e.max.y>=this.min.y&&e.min.y<=this.max.y&&e.max.z>=this.min.z&&e.min.z<=this.max.z}intersectsSphere(e){return this.clampPoint(e.center,wn),wn.distanceToSquared(e.center)<=e.radius*e.radius}intersectsPlane(e){let t,n;return e.normal.x>0?(t=e.normal.x*this.min.x,n=e.normal.x*this.max.x):(t=e.normal.x*this.max.x,n=e.normal.x*this.min.x),e.normal.y>0?(t+=e.normal.y*this.min.y,n+=e.normal.y*this.max.y):(t+=e.normal.y*this.max.y,n+=e.normal.y*this.min.y),e.normal.z>0?(t+=e.normal.z*this.min.z,n+=e.normal.z*this.max.z):(t+=e.normal.z*this.max.z,n+=e.normal.z*this.min.z),t<=-e.constant&&n>=-e.constant}intersectsTriangle(e){if(this.isEmpty())return!1;this.getCenter(Fs),ea.subVectors(this.max,Fs),ts.subVectors(e.a,Fs),ns.subVectors(e.b,Fs),is.subVectors(e.c,Fs),hi.subVectors(ns,ts),ui.subVectors(is,ns),Ni.subVectors(ts,is);let t=[0,-hi.z,hi.y,0,-ui.z,ui.y,0,-Ni.z,Ni.y,hi.z,0,-hi.x,ui.z,0,-ui.x,Ni.z,0,-Ni.x,-hi.y,hi.x,0,-ui.y,ui.x,0,-Ni.y,Ni.x,0];return!zl(t,ts,ns,is,ea)||(t=[1,0,0,0,1,0,0,0,1],!zl(t,ts,ns,is,ea))?!1:(ta.crossVectors(hi,ui),t=[ta.x,ta.y,ta.z],zl(t,ts,ns,is,ea))}clampPoint(e,t){return t.copy(e).clamp(this.min,this.max)}distanceToPoint(e){return this.clampPoint(e,wn).distanceTo(e)}getBoundingSphere(e){return this.isEmpty()?e.makeEmpty():(this.getCenter(e.center),e.radius=this.getSize(wn).length()*.5),e}intersect(e){return this.min.max(e.min),this.max.min(e.max),this.isEmpty()&&this.makeEmpty(),this}union(e){return this.min.min(e.min),this.max.max(e.max),this}applyMatrix4(e){return this.isEmpty()?this:(Jn[0].set(this.min.x,this.min.y,this.min.z).applyMatrix4(e),Jn[1].set(this.min.x,this.min.y,this.max.z).applyMatrix4(e),Jn[2].set(this.min.x,this.max.y,this.min.z).applyMatrix4(e),Jn[3].set(this.min.x,this.max.y,this.max.z).applyMatrix4(e),Jn[4].set(this.max.x,this.min.y,this.min.z).applyMatrix4(e),Jn[5].set(this.max.x,this.min.y,this.max.z).applyMatrix4(e),Jn[6].set(this.max.x,this.max.y,this.min.z).applyMatrix4(e),Jn[7].set(this.max.x,this.max.y,this.max.z).applyMatrix4(e),this.setFromPoints(Jn),this)}translate(e){return this.min.add(e),this.max.add(e),this}equals(e){return e.min.equals(this.min)&&e.max.equals(this.max)}toJSON(){return{min:this.min.toArray(),max:this.max.toArray()}}fromJSON(e){return this.min.fromArray(e.min),this.max.fromArray(e.max),this}},Jn=[new B,new B,new B,new B,new B,new B,new B,new B],wn=new B,Qr=new fi,ts=new B,ns=new B,is=new B,hi=new B,ui=new B,Ni=new B,Fs=new B,ea=new B,ta=new B,Pi=new B;function zl(i,e,t,n,s){for(let r=0,a=i.length-3;r<=a;r+=3){Pi.fromArray(i,r);let o=s.x*Math.abs(Pi.x)+s.y*Math.abs(Pi.y)+s.z*Math.abs(Pi.z),c=e.dot(Pi),l=t.dot(Pi),h=n.dot(Pi);if(Math.max(-Math.max(c,l,h),Math.min(c,l,h))>o)return!1}return!0}var Ut=new B,na=new Me,gp=0,An=class extends On{constructor(e,t,n=!1){if(super(),Array.isArray(e))throw new TypeError("THREE.BufferAttribute: array should be a Typed Array.");this.isBufferAttribute=!0,Object.defineProperty(this,"id",{value:gp++}),this.name="",this.array=e,this.itemSize=t,this.count=e!==void 0?e.length/t:0,this.normalized=n,this.usage=Uc,this.updateRanges=[],this.gpuType=Nn,this.version=0,this._normalizationScale=e!==void 0?sl(e):void 0}onUploadCallback(){}set needsUpdate(e){e===!0&&this.version++}setUsage(e){return this.usage=e,this}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}copy(e){return this.name=e.name,this.array=new e.array.constructor(e.array),this.itemSize=e.itemSize,this.count=e.count,this.normalized=e.normalized,this.usage=e.usage,this.gpuType=e.gpuType,this._normalizationScale=e._normalizationScale,this}copyAt(e,t,n){e*=this.itemSize,n*=t.itemSize;for(let s=0,r=this.itemSize;s<r;s++)this.array[e+s]=t.array[n+s];return this}copyArray(e){return this.array.set(e),this}applyMatrix3(e){if(this.itemSize===2)for(let t=0,n=this.count;t<n;t++)na.fromBufferAttribute(this,t),na.applyMatrix3(e),this.setXY(t,na.x,na.y);else if(this.itemSize===3)for(let t=0,n=this.count;t<n;t++)Ut.fromBufferAttribute(this,t),Ut.applyMatrix3(e),this.setXYZ(t,Ut.x,Ut.y,Ut.z);return this}applyMatrix4(e){for(let t=0,n=this.count;t<n;t++)Ut.fromBufferAttribute(this,t),Ut.applyMatrix4(e),this.setXYZ(t,Ut.x,Ut.y,Ut.z);return this}applyNormalMatrix(e){for(let t=0,n=this.count;t<n;t++)Ut.fromBufferAttribute(this,t),Ut.applyNormalMatrix(e),this.setXYZ(t,Ut.x,Ut.y,Ut.z);return this}transformDirection(e){for(let t=0,n=this.count;t<n;t++)Ut.fromBufferAttribute(this,t),Ut.transformDirection(e),this.setXYZ(t,Ut.x,Ut.y,Ut.z);return this}set(e,t=0){return this.array.set(e,t),this}getComponent(e,t){let n=this.array[e*this.itemSize+t];return this.normalized&&(n=this._denormalize(n)),n}setComponent(e,t,n){return this.normalized&&(n=this._normalize(n)),this.array[e*this.itemSize+t]=n,this}getX(e){let t=this.array[e*this.itemSize];return this.normalized&&(t=this._denormalize(t)),t}setX(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize]=t,this}getY(e){let t=this.array[e*this.itemSize+1];return this.normalized&&(t=this._denormalize(t)),t}setY(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize+1]=t,this}getZ(e){let t=this.array[e*this.itemSize+2];return this.normalized&&(t=this._denormalize(t)),t}setZ(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize+2]=t,this}getW(e){let t=this.array[e*this.itemSize+3];return this.normalized&&(t=this._denormalize(t)),t}setW(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize+3]=t,this}setXY(e,t,n){return e*=this.itemSize,this.normalized&&(t=this._normalize(t),n=this._normalize(n)),this.array[e+0]=t,this.array[e+1]=n,this}setXYZ(e,t,n,s){return e*=this.itemSize,this.normalized&&(t=this._normalize(t),n=this._normalize(n),s=this._normalize(s)),this.array[e+0]=t,this.array[e+1]=n,this.array[e+2]=s,this}setXYZW(e,t,n,s,r){return e*=this.itemSize,this.normalized&&(t=this._normalize(t),n=this._normalize(n),s=this._normalize(s),r=this._normalize(r)),this.array[e+0]=t,this.array[e+1]=n,this.array[e+2]=s,this.array[e+3]=r,this}onUpload(e){return this.onUploadCallback=e,this}clone(){return new this.constructor(this.array,this.itemSize).copy(this)}toJSON(){let e={itemSize:this.itemSize,type:this.array.constructor.name,array:Array.from(this.array),normalized:this.normalized};return e.name=this.name,e.usage=this.usage,e.gpuType=this.gpuType,e}dispose(){this.dispatchEvent({type:"dispose"})}_denormalize(e){let t=this._normalizationScale;return t!==void 0?Math.max(e/t,-1):dd(e,this.array)}_normalize(e){let t=this._normalizationScale;return t!==void 0?Math.round(e*t):fd(e,this.array)}};var nr=class extends An{constructor(e,t,n){super(new Uint16Array(e),t,n)}};var ir=class extends An{constructor(e,t,n){super(new Uint32Array(e),t,n)}};var Ft=class extends An{constructor(e,t,n){super(new Float32Array(e),t,n)}},xp=new fi,Os=new B,Gl=new B,Fi=class{constructor(e=new B,t=-1){this.isSphere=!0,this.center=e,this.radius=t}set(e,t){return this.center.copy(e),this.radius=t,this}setFromPoints(e,t){let n=this.center;t!==void 0?n.copy(t):xp.setFromPoints(e).getCenter(n);let s=0;for(let r=0,a=e.length;r<a;r++)s=Math.max(s,n.distanceToSquared(e[r]));return this.radius=Math.sqrt(s),this}copy(e){return this.center.copy(e.center),this.radius=e.radius,this}isEmpty(){return this.radius<0}makeEmpty(){return this.center.set(0,0,0),this.radius=-1,this}containsPoint(e){return e.distanceToSquared(this.center)<=this.radius*this.radius}distanceToPoint(e){return e.distanceTo(this.center)-this.radius}intersectsSphere(e){let t=this.radius+e.radius;return e.center.distanceToSquared(this.center)<=t*t}intersectsBox(e){return e.intersectsSphere(this)}intersectsPlane(e){return Math.abs(e.distanceToPoint(this.center))<=this.radius}clampPoint(e,t){let n=this.center.distanceToSquared(e);return t.copy(e),n>this.radius*this.radius&&(t.sub(this.center).normalize(),t.multiplyScalar(this.radius).add(this.center)),t}getBoundingBox(e){return this.isEmpty()?(e.makeEmpty(),e):(e.set(this.center,this.center),e.expandByScalar(this.radius),e)}applyMatrix4(e){return this.center.applyMatrix4(e),this.radius=this.radius*e.getMaxScaleOnAxis(),this}translate(e){return this.center.add(e),this}expandByPoint(e){if(this.isEmpty())return this.center.copy(e),this.radius=0,this;Os.subVectors(e,this.center);let t=Os.lengthSq();if(t>this.radius*this.radius){let n=Math.sqrt(t),s=(n-this.radius)*.5;this.center.addScaledVector(Os,s/n),this.radius+=s}return this}union(e){return e.isEmpty()?this:this.isEmpty()?(this.copy(e),this):(this.center.equals(e.center)===!0?this.radius=Math.max(this.radius,e.radius):(Gl.subVectors(e.center,this.center).setLength(e.radius),this.expandByPoint(Os.copy(e.center).add(Gl)),this.expandByPoint(Os.copy(e.center).sub(Gl))),this)}equals(e){return e.center.equals(this.center)&&e.radius===this.radius}clone(){return new this.constructor().copy(this)}toJSON(){return{radius:this.radius,center:this.center.toArray()}}fromJSON(e){return this.radius=e.radius,this.center.fromArray(e.center),this}},bp=0,bn=new St,Vl=new Ht,ss=new B,dn=new fi,ks=new fi,Gt=new B,mn=class i extends On{constructor(){super(),this.isBufferGeometry=!0,Object.defineProperty(this,"id",{value:bp++}),this.uuid=_i(),this.name="",this.type="BufferGeometry",this.index=null,this.indirect=null,this.indirectOffset=0,this.attributes={},this.morphAttributes={},this.morphTargetsRelative=!1,this.groups=[],this.boundingBox=null,this.boundingSphere=null,this.drawRange={start:0,count:1/0},this.userData={},this._transformed=!1}getIndex(){return this.index}setIndex(e){return Array.isArray(e)?this.index=new(ip(e)?ir:nr)(e,1):this.index=e,this}setIndirect(e,t=0){return this.indirect=e,this.indirectOffset=t,this}getIndirect(){return this.indirect}getAttribute(e){return this.attributes[e]}setAttribute(e,t){return this.attributes[e]=t,this}deleteAttribute(e){return delete this.attributes[e],this}hasAttribute(e){return this.attributes[e]!==void 0}addGroup(e,t,n=0){this.groups.push({start:e,count:t,materialIndex:n})}clearGroups(){this.groups=[]}setDrawRange(e,t){this.drawRange.start=e,this.drawRange.count=t}applyMatrix4(e){let t=this.attributes.position;t!==void 0&&(t.applyMatrix4(e),t.needsUpdate=!0);let n=this.attributes.normal;if(n!==void 0){let r=new je().getNormalMatrix(e);n.applyNormalMatrix(r),n.needsUpdate=!0}let s=this.attributes.tangent;return s!==void 0&&(s.transformDirection(e),s.needsUpdate=!0),this.boundingBox!==null&&this.computeBoundingBox(),this.boundingSphere!==null&&this.computeBoundingSphere(),this._transformed=!0,this}applyQuaternion(e){return bn.makeRotationFromQuaternion(e),this.applyMatrix4(bn),this}rotateX(e){return bn.makeRotationX(e),this.applyMatrix4(bn),this}rotateY(e){return bn.makeRotationY(e),this.applyMatrix4(bn),this}rotateZ(e){return bn.makeRotationZ(e),this.applyMatrix4(bn),this}translate(e,t,n){return bn.makeTranslation(e,t,n),this.applyMatrix4(bn),this}scale(e,t,n){return bn.makeScale(e,t,n),this.applyMatrix4(bn),this}lookAt(e){return Vl.lookAt(e),Vl.updateMatrix(),this.applyMatrix4(Vl.matrix),this}center(){return this.computeBoundingBox(),this.boundingBox.getCenter(ss).negate(),this.translate(ss.x,ss.y,ss.z),this}setFromPoints(e){let t=this.getAttribute("position");if(t===void 0){let n=[];for(let s=0,r=e.length;s<r;s++){let a=e[s];n.push(a.x,a.y,a.z||0)}this.setAttribute("position",new Ft(n,3))}else{let n=Math.min(e.length,t.count);for(let s=0;s<n;s++){let r=e[s];t.setXYZ(s,r.x,r.y,r.z||0)}e.length>t.count&&Xe("BufferGeometry: Buffer size too small for points data. Use .dispose() and create a new geometry."),t.needsUpdate=!0}return this}computeBoundingBox(){this.boundingBox===null&&(this.boundingBox=new fi);let e=this.attributes.position,t=this.morphAttributes.position;if(e&&e.isGLBufferAttribute){Ye("BufferGeometry.computeBoundingBox(): GLBufferAttribute requires a manual bounding box.",this),this.boundingBox.set(new B(-1/0,-1/0,-1/0),new B(1/0,1/0,1/0));return}if(e!==void 0){if(this.boundingBox.setFromBufferAttribute(e),t)for(let n=0,s=t.length;n<s;n++){let r=t[n];dn.setFromBufferAttribute(r),this.morphTargetsRelative?(Gt.addVectors(this.boundingBox.min,dn.min),this.boundingBox.expandByPoint(Gt),Gt.addVectors(this.boundingBox.max,dn.max),this.boundingBox.expandByPoint(Gt)):(this.boundingBox.expandByPoint(dn.min),this.boundingBox.expandByPoint(dn.max))}}else this.boundingBox.makeEmpty();(isNaN(this.boundingBox.min.x)||isNaN(this.boundingBox.min.y)||isNaN(this.boundingBox.min.z))&&Ye('BufferGeometry.computeBoundingBox(): Computed min/max have NaN values. The "position" attribute is likely to have NaN values.',this)}computeBoundingSphere(){this.boundingSphere===null&&(this.boundingSphere=new Fi);let e=this.attributes.position,t=this.morphAttributes.position;if(e&&e.isGLBufferAttribute){Ye("BufferGeometry.computeBoundingSphere(): GLBufferAttribute requires a manual bounding sphere.",this),this.boundingSphere.set(new B,1/0);return}if(e){let n=this.boundingSphere.center;if(dn.setFromBufferAttribute(e),t)for(let r=0,a=t.length;r<a;r++){let o=t[r];ks.setFromBufferAttribute(o),this.morphTargetsRelative?(Gt.addVectors(dn.min,ks.min),dn.expandByPoint(Gt),Gt.addVectors(dn.max,ks.max),dn.expandByPoint(Gt)):(dn.expandByPoint(ks.min),dn.expandByPoint(ks.max))}dn.getCenter(n);let s=0;for(let r=0,a=e.count;r<a;r++)Gt.fromBufferAttribute(e,r),s=Math.max(s,n.distanceToSquared(Gt));if(t)for(let r=0,a=t.length;r<a;r++){let o=t[r],c=this.morphTargetsRelative;for(let l=0,h=o.count;l<h;l++)Gt.fromBufferAttribute(o,l),c&&(ss.fromBufferAttribute(e,l),Gt.add(ss)),s=Math.max(s,n.distanceToSquared(Gt))}this.boundingSphere.radius=Math.sqrt(s),isNaN(this.boundingSphere.radius)&&Ye('BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The "position" attribute is likely to have NaN values.',this)}}computeTangents(){let e=this.index,t=this.attributes;if(e===null||t.position===void 0||t.normal===void 0||t.uv===void 0){Ye("BufferGeometry: .computeTangents() failed. Missing required attributes (index, position, normal or uv)");return}let n=t.position,s=t.normal,r=t.uv,a=this.getAttribute("tangent");(a===void 0||a.count!==n.count)&&(a=new An(new Float32Array(4*n.count),4),this.setAttribute("tangent",a));let o=[],c=[],l=new Uint8Array(n.count);for(let C=0;C<n.count;C++)o[C]=new B,c[C]=new B;let h=new B,f=new B,u=new B,d=new Me,m=new Me,b=new Me,p=new B,g=new B;function w(C,R,N){l[C]=l[R]=l[N]=1,h.fromBufferAttribute(n,C),f.fromBufferAttribute(n,R),u.fromBufferAttribute(n,N),d.fromBufferAttribute(r,C),m.fromBufferAttribute(r,R),b.fromBufferAttribute(r,N),f.sub(h),u.sub(h),m.sub(d),b.sub(d);let O=1/(m.x*b.y-b.x*m.y);isFinite(O)&&(p.copy(f).multiplyScalar(b.y).addScaledVector(u,-m.y).multiplyScalar(O),g.copy(u).multiplyScalar(m.x).addScaledVector(f,-b.x).multiplyScalar(O),o[C].add(p),o[R].add(p),o[N].add(p),c[C].add(g),c[R].add(g),c[N].add(g))}let _=this.groups;_.length===0&&(_=[{start:0,count:e.count}]);for(let C=0,R=_.length;C<R;++C){let N=_[C],O=N.start,z=N.count;for(let P=O,G=O+z;P<G;P+=3)w(e.getX(P+0),e.getX(P+1),e.getX(P+2))}let y=new B,E=new B,A=new B,x=new B;function S(C){A.fromBufferAttribute(s,C),x.copy(A);let R=o[C];y.copy(R),y.sub(A.multiplyScalar(A.dot(R))).normalize(),E.crossVectors(x,R);let O=E.dot(c[C])<0?-1:1;a.setXYZW(C,y.x,y.y,y.z,O)}for(let C=0,R=n.count;C<R;++C)l[C]&&S(C);this._transformed=!0}computeVertexNormals(){let e=this.index,t=this.getAttribute("position");if(t!==void 0){let n=this.getAttribute("normal");if(n===void 0||n.count!==t.count)n=new An(new Float32Array(t.count*3),3),this.setAttribute("normal",n);else for(let u=0,d=n.count;u<d;u++)n.setXYZ(u,0,0,0);let s=new B,r=new B,a=new B,o=new B,c=new B,l=new B,h=new B,f=new B;if(e)for(let u=0,d=e.count;u<d;u+=3){let m=e.getX(u+0),b=e.getX(u+1),p=e.getX(u+2);s.fromBufferAttribute(t,m),r.fromBufferAttribute(t,b),a.fromBufferAttribute(t,p),h.subVectors(a,r),f.subVectors(s,r),h.cross(f),o.fromBufferAttribute(n,m),c.fromBufferAttribute(n,b),l.fromBufferAttribute(n,p),o.add(h),c.add(h),l.add(h),n.setXYZ(m,o.x,o.y,o.z),n.setXYZ(b,c.x,c.y,c.z),n.setXYZ(p,l.x,l.y,l.z)}else for(let u=0,d=t.count;u<d;u+=3)s.fromBufferAttribute(t,u+0),r.fromBufferAttribute(t,u+1),a.fromBufferAttribute(t,u+2),h.subVectors(a,r),f.subVectors(s,r),h.cross(f),n.setXYZ(u+0,h.x,h.y,h.z),n.setXYZ(u+1,h.x,h.y,h.z),n.setXYZ(u+2,h.x,h.y,h.z);this.normalizeNormals(),n.needsUpdate=!0}}normalizeNormals(){let e=this.attributes.normal;for(let t=0,n=e.count;t<n;t++)Gt.fromBufferAttribute(e,t),Gt.normalize(),e.setXYZ(t,Gt.x,Gt.y,Gt.z)}toNonIndexed(){function e(o,c){let l=o.array,h=o.itemSize,f=o.normalized,u=new l.constructor(c.length*h),d=0,m=0;for(let b=0,p=c.length;b<p;b++){o.isInterleavedBufferAttribute?d=c[b]*o.data.stride+o.offset:d=c[b]*h;for(let g=0;g<h;g++)u[m++]=l[d++]}return new An(u,h,f)}if(this.index===null)return Xe("BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed."),this;let t=new i,n=this.index.array,s=this.attributes;for(let o in s){let c=s[o],l=e(c,n);t.setAttribute(o,l)}let r=this.morphAttributes;for(let o in r){let c=[],l=r[o];for(let h=0,f=l.length;h<f;h++){let u=l[h],d=e(u,n);c.push(d)}t.morphAttributes[o]=c}t.morphTargetsRelative=this.morphTargetsRelative;let a=this.groups;for(let o=0,c=a.length;o<c;o++){let l=a[o];t.addGroup(l.start,l.count,l.materialIndex)}return t}toJSON(){let e={metadata:{version:4.7,type:"BufferGeometry",generator:"BufferGeometry.toJSON"}};if(e.uuid=this.uuid,e.type=this.parameters!==void 0&&this._transformed===!0?"BufferGeometry":this.type,e.name=this.name,Object.keys(this.userData).length>0&&(e.userData=this.userData),this.parameters!==void 0&&this._transformed!==!0){let c=this.parameters;for(let l in c)c[l]!==void 0&&(e[l]=c[l]);return e}e.data={attributes:{}};let t=this.index;t!==null&&(e.data.index={type:t.array.constructor.name,array:Array.prototype.slice.call(t.array)});let n=this.attributes;for(let c in n){let l=n[c];e.data.attributes[c]=l.toJSON(e.data)}let s={},r=!1;for(let c in this.morphAttributes){let l=this.morphAttributes[c],h=[];for(let f=0,u=l.length;f<u;f++){let d=l[f];h.push(d.toJSON(e.data))}h.length>0&&(s[c]=h,r=!0)}r&&(e.data.morphAttributes=s,e.data.morphTargetsRelative=this.morphTargetsRelative);let a=this.groups;a.length>0&&(e.data.groups=JSON.parse(JSON.stringify(a)));let o=this.boundingSphere;return o!==null&&(e.data.boundingSphere=o.toJSON()),e}clone(){return new this.constructor().copy(this)}copy(e){this.index=null,this.attributes={},this.morphAttributes={},this.groups=[],this.boundingBox=null,this.boundingSphere=null;let t={};this.name=e.name;let n=e.index;n!==null&&this.setIndex(n.clone());let s=e.attributes;for(let l in s){let h=s[l];this.setAttribute(l,h.clone(t))}let r=e.morphAttributes;for(let l in r){let h=[],f=r[l];for(let u=0,d=f.length;u<d;u++)h.push(f[u].clone(t));this.morphAttributes[l]=h}this.morphTargetsRelative=e.morphTargetsRelative;let a=e.groups;for(let l=0,h=a.length;l<h;l++){let f=a[l];this.addGroup(f.start,f.count,f.materialIndex)}let o=e.boundingBox;o!==null&&(this.boundingBox=o.clone());let c=e.boundingSphere;return c!==null&&(this.boundingSphere=c.clone()),this.drawRange.start=e.drawRange.start,this.drawRange.count=e.drawRange.count,this.userData=e.userData,this._transformed=e._transformed,this}dispose(){this.dispatchEvent({type:"dispose"})}},Va=class{constructor(e,t){this.isInterleavedBuffer=!0,this.array=e,this.stride=t,this.count=e!==void 0?e.length/t:0,this.usage=Uc,this.updateRanges=[],this.version=0,this.uuid=_i()}onUploadCallback(){}set needsUpdate(e){e===!0&&this.version++}setUsage(e){return this.usage=e,this}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}copy(e){return this.array=new e.array.constructor(e.array),this.count=e.count,this.stride=e.stride,this.usage=e.usage,this}copyAt(e,t,n){e*=this.stride,n*=t.stride;for(let s=0,r=this.stride;s<r;s++)this.array[e+s]=t.array[n+s];return this}set(e,t=0){return this.array.set(e,t),this}clone(e){e.arrayBuffers===void 0&&(e.arrayBuffers={});let t=au(this.array);e.arrayBuffers[t]===void 0&&(e.arrayBuffers[t]=this.array.slice(0).buffer);let n=new this.array.constructor(e.arrayBuffers[t]),s=new this.constructor(n,this.stride);return s.setUsage(this.usage),s}onUpload(e){return this.onUploadCallback=e,this}toJSON(e){e.arrayBuffers===void 0&&(e.arrayBuffers={});let t=au(this.array);e.arrayBuffers[t]===void 0&&(e.arrayBuffers[t]=Array.from(new Uint32Array(this.array.slice(0).buffer)));let n={uuid:this.uuid,buffer:t,type:this.array.constructor.name,stride:this.stride};return n.usage=this.usage,n}};function au(i){return i.buffer._uuid===void 0&&(i.buffer._uuid=_i()),i.byteOffset===0&&i.byteLength===i.buffer.byteLength?i.buffer._uuid:i.buffer._uuid+":"+i.byteOffset+":"+i.byteLength}var nn=new B,sr=class i{constructor(e,t,n,s=!1){this.isInterleavedBufferAttribute=!0,this.name="",this.data=e,this.itemSize=t,this.offset=n,this.normalized=s,this._normalizationScale=e!==void 0?sl(e.array):void 0}get count(){return this.data.count}get array(){return this.data.array}set needsUpdate(e){this.data.needsUpdate=e}applyMatrix4(e){for(let t=0,n=this.data.count;t<n;t++)nn.fromBufferAttribute(this,t),nn.applyMatrix4(e),this.setXYZ(t,nn.x,nn.y,nn.z);return this}applyNormalMatrix(e){for(let t=0,n=this.count;t<n;t++)nn.fromBufferAttribute(this,t),nn.applyNormalMatrix(e),this.setXYZ(t,nn.x,nn.y,nn.z);return this}transformDirection(e){for(let t=0,n=this.count;t<n;t++)nn.fromBufferAttribute(this,t),nn.transformDirection(e),this.setXYZ(t,nn.x,nn.y,nn.z);return this}getComponent(e,t){let n=this.array[e*this.data.stride+this.offset+t];return this.normalized&&(n=this._denormalize(n)),n}setComponent(e,t,n){return this.normalized&&(n=this._normalize(n)),this.data.array[e*this.data.stride+this.offset+t]=n,this}setX(e,t){return this.normalized&&(t=this._normalize(t)),this.data.array[e*this.data.stride+this.offset]=t,this}setY(e,t){return this.normalized&&(t=this._normalize(t)),this.data.array[e*this.data.stride+this.offset+1]=t,this}setZ(e,t){return this.normalized&&(t=this._normalize(t)),this.data.array[e*this.data.stride+this.offset+2]=t,this}setW(e,t){return this.normalized&&(t=this._normalize(t)),this.data.array[e*this.data.stride+this.offset+3]=t,this}getX(e){let t=this.data.array[e*this.data.stride+this.offset];return this.normalized&&(t=this._denormalize(t)),t}getY(e){let t=this.data.array[e*this.data.stride+this.offset+1];return this.normalized&&(t=this._denormalize(t)),t}getZ(e){let t=this.data.array[e*this.data.stride+this.offset+2];return this.normalized&&(t=this._denormalize(t)),t}getW(e){let t=this.data.array[e*this.data.stride+this.offset+3];return this.normalized&&(t=this._denormalize(t)),t}setXY(e,t,n){return e=e*this.data.stride+this.offset,this.normalized&&(t=this._normalize(t),n=this._normalize(n)),this.data.array[e+0]=t,this.data.array[e+1]=n,this}setXYZ(e,t,n,s){return e=e*this.data.stride+this.offset,this.normalized&&(t=this._normalize(t),n=this._normalize(n),s=this._normalize(s)),this.data.array[e+0]=t,this.data.array[e+1]=n,this.data.array[e+2]=s,this}setXYZW(e,t,n,s,r){return e=e*this.data.stride+this.offset,this.normalized&&(t=this._normalize(t),n=this._normalize(n),s=this._normalize(s),r=this._normalize(r)),this.data.array[e+0]=t,this.data.array[e+1]=n,this.data.array[e+2]=s,this.data.array[e+3]=r,this}clone(e){if(e===void 0){Ks("InterleavedBufferAttribute.clone(): Cloning an interleaved buffer attribute will de-interleave buffer data.");let t=[];for(let n=0;n<this.count;n++){let s=n*this.data.stride+this.offset;for(let r=0;r<this.itemSize;r++)t.push(this.data.array[s+r])}return new An(new this.array.constructor(t),this.itemSize,this.normalized)}else return e.interleavedBuffers===void 0&&(e.interleavedBuffers={}),e.interleavedBuffers[this.data.uuid]===void 0&&(e.interleavedBuffers[this.data.uuid]=this.data.clone(e)),new i(e.interleavedBuffers[this.data.uuid],this.itemSize,this.offset,this.normalized)}toJSON(e){if(e===void 0){Ks("InterleavedBufferAttribute.toJSON(): Serializing an interleaved buffer attribute will de-interleave buffer data.");let t=[];for(let n=0;n<this.count;n++){let s=n*this.data.stride+this.offset;for(let r=0;r<this.itemSize;r++)t.push(this.data.array[s+r])}return{itemSize:this.itemSize,type:this.array.constructor.name,array:t,normalized:this.normalized}}else return e.interleavedBuffers===void 0&&(e.interleavedBuffers={}),e.interleavedBuffers[this.data.uuid]===void 0&&(e.interleavedBuffers[this.data.uuid]=this.data.toJSON(e)),{isInterleavedBufferAttribute:!0,itemSize:this.itemSize,data:this.data.uuid,offset:this.offset,normalized:this.normalized}}_denormalize(e){let t=this._normalizationScale;return t!==void 0?Math.max(e/t,-1):dd(e,this.data.array)}_normalize(e){let t=this._normalizationScale;return t!==void 0?Math.round(e*t):fd(e,this.data.array)}},Hl=new B,vp=new B,_p=new je,En=class{constructor(e=new B(1,0,0),t=0){this.isPlane=!0,this.normal=e,this.constant=t}set(e,t){return this.normal.copy(e),this.constant=t,this}setComponents(e,t,n,s){return this.normal.set(e,t,n),this.constant=s,this}setFromNormalAndCoplanarPoint(e,t){return this.normal.copy(e),this.constant=-t.dot(this.normal),this}setFromCoplanarPoints(e,t,n){let s=Hl.subVectors(n,t).cross(vp.subVectors(e,t)).normalize();return this.setFromNormalAndCoplanarPoint(s,e),this}copy(e){return this.normal.copy(e.normal),this.constant=e.constant,this}normalize(){let e=1/this.normal.length();return this.normal.multiplyScalar(e),this.constant*=e,this}negate(){return this.constant*=-1,this.normal.negate(),this}distanceToPoint(e){return this.normal.dot(e)+this.constant}distanceToSphere(e){return this.distanceToPoint(e.center)-e.radius}projectPoint(e,t){return t.copy(e).addScaledVector(this.normal,-this.distanceToPoint(e))}intersectLine(e,t,n=!0){let s=e.delta(Hl),r=this.normal.dot(s);if(r===0)return this.distanceToPoint(e.start)===0?t.copy(e.start):null;let a=-(e.start.dot(this.normal)+this.constant)/r;return n===!0&&(a<0||a>1)?null:t.copy(e.start).addScaledVector(s,a)}intersectsLine(e){let t=this.distanceToPoint(e.start),n=this.distanceToPoint(e.end);return t<0&&n>0||n<0&&t>0}intersectsBox(e){return e.intersectsPlane(this)}intersectsSphere(e){return e.intersectsPlane(this)}coplanarPoint(e){return e.copy(this.normal).multiplyScalar(-this.constant)}applyMatrix4(e,t){let n=t||_p.getNormalMatrix(e),s=this.coplanarPoint(Hl).applyMatrix4(e),r=this.normal.applyMatrix3(n).normalize();return this.constant=-s.dot(r),this}translate(e){return this.constant-=e.dot(this.normal),this}equals(e){return e.normal.equals(this.normal)&&e.constant===this.constant}clone(){return new this.constructor().copy(this)}toJSON(){return{normal:this.normal.toArray(),constant:this.constant}}fromJSON(e){return this.normal.fromArray(e.normal),this.constant=e.constant,this}},yp=0,Tn=class extends On{constructor(){super(),this.isMaterial=!0,Object.defineProperty(this,"id",{value:yp++}),this.uuid=_i(),this.name="",this.type="Material",this.blending=Ts,this.side=bi,this.vertexColors=!1,this.opacity=1,this.transparent=!1,this.alphaHash=!1,this.blendSrc=pc,this.blendDst=mc,this.blendEquation=zi,this.blendSrcAlpha=null,this.blendDstAlpha=null,this.blendEquationAlpha=null,this.blendColor=new st(0,0,0),this.blendAlpha=0,this.depthFunc=fs,this.depthTest=!0,this.depthWrite=!0,this.stencilWriteMask=255,this.stencilFunc=td,this.stencilRef=0,this.stencilFuncMask=255,this.stencilFail=Ta,this.stencilZFail=Ta,this.stencilZPass=Ta,this.stencilWrite=!1,this.clippingPlanes=null,this.clipIntersection=!1,this.clipShadows=!1,this.shadowSide=null,this.colorWrite=!0,this.precision=null,this.polygonOffset=!1,this.polygonOffsetFactor=0,this.polygonOffsetUnits=0,this.dithering=!1,this.alphaToCoverage=!1,this.premultipliedAlpha=!1,this.forceSinglePass=!1,this.allowOverride=!0,this.visible=!0,this.toneMapped=!0,this.userData={},this.version=0,this._alphaTest=0}get alphaTest(){return this._alphaTest}set alphaTest(e){this._alphaTest>0!=e>0&&this.version++,this._alphaTest=e}onBeforeRender(){}onBeforeCompile(){}customProgramCacheKey(){return this.onBeforeCompile.toString()}setValues(e){if(e!==void 0)for(let t in e){let n=e[t];if(n===void 0){Xe(`Material: parameter '${t}' has value of undefined.`);continue}let s=this[t];if(s===void 0){Xe(`Material: '${t}' is not a property of THREE.${this.type}.`);continue}s&&s.isColor?s.set(n):s&&s.isVector2&&n&&n.isVector2||s&&s.isEuler&&n&&n.isEuler||s&&s.isVector3&&n&&n.isVector3?s.copy(n):this[t]=n}}toJSON(e){let t=e===void 0||typeof e=="string";t&&(e={textures:{},images:{}});let n={metadata:{version:4.7,type:"Material",generator:"Material.toJSON"}};n.uuid=this.uuid,n.type=this.type,n.blending=this.blending,n.side=this.side,n.shadowSide=this.shadowSide,n.vertexColors=this.vertexColors,n.opacity=this.opacity,n.transparent=this.transparent,n.blendSrc=this.blendSrc,n.blendDst=this.blendDst,n.blendEquation=this.blendEquation,n.blendSrcAlpha=this.blendSrcAlpha,n.blendDstAlpha=this.blendDstAlpha,n.blendEquationAlpha=this.blendEquationAlpha,n.blendColor=this.blendColor.getHex(),n.blendAlpha=this.blendAlpha,n.depthFunc=this.depthFunc,n.depthTest=this.depthTest,n.depthWrite=this.depthWrite,n.colorWrite=this.colorWrite,n.clipIntersection=this.clipIntersection,n.clipShadows=this.clipShadows,n.stencilWriteMask=this.stencilWriteMask,n.stencilFunc=this.stencilFunc,n.stencilRef=this.stencilRef,n.stencilFuncMask=this.stencilFuncMask,n.stencilFail=this.stencilFail,n.stencilZFail=this.stencilZFail,n.stencilZPass=this.stencilZPass,n.stencilWrite=this.stencilWrite,n.polygonOffset=this.polygonOffset,n.polygonOffsetFactor=this.polygonOffsetFactor,n.polygonOffsetUnits=this.polygonOffsetUnits,n.dithering=this.dithering,n.alphaTest=this.alphaTest,n.alphaHash=this.alphaHash,n.alphaToCoverage=this.alphaToCoverage,n.premultipliedAlpha=this.premultipliedAlpha,n.forceSinglePass=this.forceSinglePass,n.allowOverride=this.allowOverride,n.visible=this.visible,n.toneMapped=this.toneMapped,n.name=this.name,this.color&&this.color.isColor&&(n.color=this.color.getHex()),this.roughness!==void 0&&(n.roughness=this.roughness),this.metalness!==void 0&&(n.metalness=this.metalness),this.sheen!==void 0&&(n.sheen=this.sheen),this.sheenColor&&this.sheenColor.isColor&&(n.sheenColor=this.sheenColor.getHex()),this.sheenRoughness!==void 0&&(n.sheenRoughness=this.sheenRoughness),this.emissive&&this.emissive.isColor&&(n.emissive=this.emissive.getHex()),this.emissiveIntensity!==void 0&&(n.emissiveIntensity=this.emissiveIntensity),this.specular&&this.specular.isColor&&(n.specular=this.specular.getHex()),this.specularIntensity!==void 0&&(n.specularIntensity=this.specularIntensity),this.specularColor&&this.specularColor.isColor&&(n.specularColor=this.specularColor.getHex()),this.shininess!==void 0&&(n.shininess=this.shininess),this.clearcoat!==void 0&&(n.clearcoat=this.clearcoat),this.clearcoatRoughness!==void 0&&(n.clearcoatRoughness=this.clearcoatRoughness),this.diffuseRoughness!==void 0&&(n.diffuseRoughness=this.diffuseRoughness),this.diffuseRoughnessMap&&this.diffuseRoughnessMap.isTexture&&(n.diffuseRoughnessMap=this.diffuseRoughnessMap.toJSON(e).uuid),this.clearcoatMap&&this.clearcoatMap.isTexture&&(n.clearcoatMap=this.clearcoatMap.toJSON(e).uuid),this.clearcoatRoughnessMap&&this.clearcoatRoughnessMap.isTexture&&(n.clearcoatRoughnessMap=this.clearcoatRoughnessMap.toJSON(e).uuid),this.clearcoatNormalMap&&this.clearcoatNormalMap.isTexture&&(n.clearcoatNormalMap=this.clearcoatNormalMap.toJSON(e).uuid,n.clearcoatNormalScale=this.clearcoatNormalScale.toArray()),this.sheenColorMap&&this.sheenColorMap.isTexture&&(n.sheenColorMap=this.sheenColorMap.toJSON(e).uuid),this.sheenRoughnessMap&&this.sheenRoughnessMap.isTexture&&(n.sheenRoughnessMap=this.sheenRoughnessMap.toJSON(e).uuid),this.dispersion!==void 0&&(n.dispersion=this.dispersion),this.retroreflectivity!==void 0&&(n.retroreflectivity=this.retroreflectivity),this.iridescence!==void 0&&(n.iridescence=this.iridescence),this.iridescenceIOR!==void 0&&(n.iridescenceIOR=this.iridescenceIOR),this.iridescenceThicknessMinimum!==void 0&&(n.iridescenceThicknessMinimum=this.iridescenceThicknessMinimum),this.iridescenceThicknessMaximum!==void 0&&(n.iridescenceThicknessMaximum=this.iridescenceThicknessMaximum),this.iridescenceMap&&this.iridescenceMap.isTexture&&(n.iridescenceMap=this.iridescenceMap.toJSON(e).uuid),this.iridescenceThicknessMap&&this.iridescenceThicknessMap.isTexture&&(n.iridescenceThicknessMap=this.iridescenceThicknessMap.toJSON(e).uuid),this.anisotropy!==void 0&&(n.anisotropy=this.anisotropy),this.anisotropyRotation!==void 0&&(n.anisotropyRotation=this.anisotropyRotation),this.anisotropyMap&&this.anisotropyMap.isTexture&&(n.anisotropyMap=this.anisotropyMap.toJSON(e).uuid),this.map&&this.map.isTexture&&(n.map=this.map.toJSON(e).uuid),this.matcap&&this.matcap.isTexture&&(n.matcap=this.matcap.toJSON(e).uuid),this.alphaMap&&this.alphaMap.isTexture&&(n.alphaMap=this.alphaMap.toJSON(e).uuid),this.lightMap&&this.lightMap.isTexture&&(n.lightMap=this.lightMap.toJSON(e).uuid,n.lightMapIntensity=this.lightMapIntensity),this.aoMap&&this.aoMap.isTexture&&(n.aoMap=this.aoMap.toJSON(e).uuid,n.aoMapIntensity=this.aoMapIntensity),this.bumpMap&&this.bumpMap.isTexture&&(n.bumpMap=this.bumpMap.toJSON(e).uuid,n.bumpScale=this.bumpScale),this.normalMap&&this.normalMap.isTexture&&(n.normalMap=this.normalMap.toJSON(e).uuid,n.normalMapType=this.normalMapType,n.normalScale=this.normalScale.toArray()),this.displacementMap&&this.displacementMap.isTexture&&(n.displacementMap=this.displacementMap.toJSON(e).uuid,n.displacementScale=this.displacementScale,n.displacementBias=this.displacementBias),this.roughnessMap&&this.roughnessMap.isTexture&&(n.roughnessMap=this.roughnessMap.toJSON(e).uuid),this.metalnessMap&&this.metalnessMap.isTexture&&(n.metalnessMap=this.metalnessMap.toJSON(e).uuid),this.emissiveMap&&this.emissiveMap.isTexture&&(n.emissiveMap=this.emissiveMap.toJSON(e).uuid),this.specularMap&&this.specularMap.isTexture&&(n.specularMap=this.specularMap.toJSON(e).uuid),this.specularIntensityMap&&this.specularIntensityMap.isTexture&&(n.specularIntensityMap=this.specularIntensityMap.toJSON(e).uuid),this.specularColorMap&&this.specularColorMap.isTexture&&(n.specularColorMap=this.specularColorMap.toJSON(e).uuid),this.envMap&&this.envMap.isTexture&&(n.envMap=this.envMap.toJSON(e).uuid,this.combine!==void 0&&(n.combine=this.combine)),this.envMapRotation!==void 0&&(n.envMapRotation=this.envMapRotation.toArray()),this.envMapIntensity!==void 0&&(n.envMapIntensity=this.envMapIntensity),this.reflectivity!==void 0&&(n.reflectivity=this.reflectivity),this.refractionRatio!==void 0&&(n.refractionRatio=this.refractionRatio),this.gradientMap&&this.gradientMap.isTexture&&(n.gradientMap=this.gradientMap.toJSON(e).uuid),this.transmission!==void 0&&(n.transmission=this.transmission),this.transmissionMap&&this.transmissionMap.isTexture&&(n.transmissionMap=this.transmissionMap.toJSON(e).uuid),this.thickness!==void 0&&(n.thickness=this.thickness),this.thicknessMap&&this.thicknessMap.isTexture&&(n.thicknessMap=this.thicknessMap.toJSON(e).uuid),this.attenuationDistance!==void 0&&(n.attenuationDistance=this.attenuationDistance),this.attenuationColor!==void 0&&(n.attenuationColor=this.attenuationColor.getHex()),this.size!==void 0&&(n.size=this.size),this.sizeAttenuation!==void 0&&(n.sizeAttenuation=this.sizeAttenuation),Array.isArray(this.clippingPlanes)&&this.clippingPlanes.length>0&&(n.clippingPlanes=this.clippingPlanes.map(r=>r.toJSON())),this.rotation!==void 0&&(n.rotation=this.rotation),this.depthPacking!==void 0&&(n.depthPacking=this.depthPacking),this.linewidth!==void 0&&(n.linewidth=this.linewidth),this.linecap!==void 0&&(n.linecap=this.linecap),this.linejoin!==void 0&&(n.linejoin=this.linejoin),this.dashSize!==void 0&&(n.dashSize=this.dashSize),this.gapSize!==void 0&&(n.gapSize=this.gapSize),this.scale!==void 0&&(n.scale=this.scale),this.wireframe!==void 0&&(n.wireframe=this.wireframe),this.wireframeLinewidth!==void 0&&(n.wireframeLinewidth=this.wireframeLinewidth),this.wireframeLinecap!==void 0&&(n.wireframeLinecap=this.wireframeLinecap),this.wireframeLinejoin!==void 0&&(n.wireframeLinejoin=this.wireframeLinejoin),this.flatShading!==void 0&&(n.flatShading=this.flatShading),this.fog!==void 0&&(n.fog=this.fog),Object.keys(this.userData).length>0&&(n.userData=this.userData);function s(r){let a=[];for(let o in r){let c=r[o];delete c.metadata,a.push(c)}return a}if(t){let r=s(e.textures),a=s(e.images);r.length>0&&(n.textures=r),a.length>0&&(n.images=a)}return n}fromJSON(e,t){if(e.uuid!==void 0&&(this.uuid=e.uuid),e.name!==void 0&&(this.name=e.name),e.color!==void 0&&this.color!==void 0&&this.color.setHex(e.color),e.roughness!==void 0&&(this.roughness=e.roughness),e.metalness!==void 0&&(this.metalness=e.metalness),e.sheen!==void 0&&(this.sheen=e.sheen),e.sheenColor!==void 0&&(this.sheenColor=new st().setHex(e.sheenColor)),e.sheenRoughness!==void 0&&(this.sheenRoughness=e.sheenRoughness),e.emissive!==void 0&&this.emissive!==void 0&&this.emissive.setHex(e.emissive),e.specular!==void 0&&this.specular!==void 0&&this.specular.setHex(e.specular),e.specularIntensity!==void 0&&(this.specularIntensity=e.specularIntensity),e.specularColor!==void 0&&this.specularColor!==void 0&&this.specularColor.setHex(e.specularColor),e.shininess!==void 0&&(this.shininess=e.shininess),e.clearcoat!==void 0&&(this.clearcoat=e.clearcoat),e.clearcoatRoughness!==void 0&&(this.clearcoatRoughness=e.clearcoatRoughness),e.diffuseRoughness!==void 0&&(this.diffuseRoughness=e.diffuseRoughness),e.dispersion!==void 0&&(this.dispersion=e.dispersion),e.retroreflectivity!==void 0&&(this.retroreflectivity=e.retroreflectivity),e.iridescence!==void 0&&(this.iridescence=e.iridescence),e.iridescenceIOR!==void 0&&(this.iridescenceIOR=e.iridescenceIOR),e.iridescenceThicknessMinimum!==void 0&&(this.iridescenceThicknessMinimum=e.iridescenceThicknessMinimum),e.iridescenceThicknessMaximum!==void 0&&(this.iridescenceThicknessMaximum=e.iridescenceThicknessMaximum),e.iridescenceThicknessRange!==void 0&&(this.iridescenceThicknessMinimum=e.iridescenceThicknessRange[0],this.iridescenceThicknessMaximum=e.iridescenceThicknessRange[1]),e.transmission!==void 0&&(this.transmission=e.transmission),e.thickness!==void 0&&(this.thickness=e.thickness),e.attenuationDistance!==void 0&&(this.attenuationDistance=e.attenuationDistance),e.attenuationColor!==void 0&&this.attenuationColor!==void 0&&this.attenuationColor.setHex(e.attenuationColor),e.anisotropy!==void 0&&(this.anisotropy=e.anisotropy),e.anisotropyRotation!==void 0&&(this.anisotropyRotation=e.anisotropyRotation),e.fog!==void 0&&(this.fog=e.fog),e.flatShading!==void 0&&(this.flatShading=e.flatShading),e.blending!==void 0&&(this.blending=e.blending),e.combine!==void 0&&(this.combine=e.combine),e.side!==void 0&&(this.side=e.side),e.shadowSide!==void 0&&(this.shadowSide=e.shadowSide),e.opacity!==void 0&&(this.opacity=e.opacity),e.transparent!==void 0&&(this.transparent=e.transparent),e.alphaTest!==void 0&&(this.alphaTest=e.alphaTest),e.alphaHash!==void 0&&(this.alphaHash=e.alphaHash),e.depthFunc!==void 0&&(this.depthFunc=e.depthFunc),e.depthTest!==void 0&&(this.depthTest=e.depthTest),e.depthWrite!==void 0&&(this.depthWrite=e.depthWrite),e.colorWrite!==void 0&&(this.colorWrite=e.colorWrite),e.clippingPlanes!==void 0&&(this.clippingPlanes=e.clippingPlanes.map(n=>new En().fromJSON(n))),e.clipIntersection!==void 0&&(this.clipIntersection=e.clipIntersection),e.clipShadows!==void 0&&(this.clipShadows=e.clipShadows),e.depthPacking!==void 0&&(this.depthPacking=e.depthPacking),e.blendSrc!==void 0&&(this.blendSrc=e.blendSrc),e.blendDst!==void 0&&(this.blendDst=e.blendDst),e.blendEquation!==void 0&&(this.blendEquation=e.blendEquation),e.blendSrcAlpha!==void 0&&(this.blendSrcAlpha=e.blendSrcAlpha),e.blendDstAlpha!==void 0&&(this.blendDstAlpha=e.blendDstAlpha),e.blendEquationAlpha!==void 0&&(this.blendEquationAlpha=e.blendEquationAlpha),e.blendColor!==void 0&&this.blendColor!==void 0&&this.blendColor.setHex(e.blendColor),e.blendAlpha!==void 0&&(this.blendAlpha=e.blendAlpha),e.stencilWriteMask!==void 0&&(this.stencilWriteMask=e.stencilWriteMask),e.stencilFunc!==void 0&&(this.stencilFunc=e.stencilFunc),e.stencilRef!==void 0&&(this.stencilRef=e.stencilRef),e.stencilFuncMask!==void 0&&(this.stencilFuncMask=e.stencilFuncMask),e.stencilFail!==void 0&&(this.stencilFail=e.stencilFail),e.stencilZFail!==void 0&&(this.stencilZFail=e.stencilZFail),e.stencilZPass!==void 0&&(this.stencilZPass=e.stencilZPass),e.stencilWrite!==void 0&&(this.stencilWrite=e.stencilWrite),e.wireframe!==void 0&&(this.wireframe=e.wireframe),e.wireframeLinewidth!==void 0&&(this.wireframeLinewidth=e.wireframeLinewidth),e.wireframeLinecap!==void 0&&(this.wireframeLinecap=e.wireframeLinecap),e.wireframeLinejoin!==void 0&&(this.wireframeLinejoin=e.wireframeLinejoin),e.rotation!==void 0&&(this.rotation=e.rotation),e.linewidth!==void 0&&(this.linewidth=e.linewidth),e.linecap!==void 0&&(this.linecap=e.linecap),e.linejoin!==void 0&&(this.linejoin=e.linejoin),e.dashSize!==void 0&&(this.dashSize=e.dashSize),e.gapSize!==void 0&&(this.gapSize=e.gapSize),e.scale!==void 0&&(this.scale=e.scale),e.polygonOffset!==void 0&&(this.polygonOffset=e.polygonOffset),e.polygonOffsetFactor!==void 0&&(this.polygonOffsetFactor=e.polygonOffsetFactor),e.polygonOffsetUnits!==void 0&&(this.polygonOffsetUnits=e.polygonOffsetUnits),e.dithering!==void 0&&(this.dithering=e.dithering),e.alphaToCoverage!==void 0&&(this.alphaToCoverage=e.alphaToCoverage),e.premultipliedAlpha!==void 0&&(this.premultipliedAlpha=e.premultipliedAlpha),e.forceSinglePass!==void 0&&(this.forceSinglePass=e.forceSinglePass),e.allowOverride!==void 0&&(this.allowOverride=e.allowOverride),e.visible!==void 0&&(this.visible=e.visible),e.toneMapped!==void 0&&(this.toneMapped=e.toneMapped),e.userData!==void 0&&(this.userData=e.userData),e.vertexColors!==void 0&&(typeof e.vertexColors=="number"?this.vertexColors=e.vertexColors>0:this.vertexColors=e.vertexColors),e.size!==void 0&&(this.size=e.size),e.sizeAttenuation!==void 0&&(this.sizeAttenuation=e.sizeAttenuation),e.map!==void 0&&(this.map=t[e.map]||null),e.matcap!==void 0&&(this.matcap=t[e.matcap]||null),e.alphaMap!==void 0&&(this.alphaMap=t[e.alphaMap]||null),e.bumpMap!==void 0&&(this.bumpMap=t[e.bumpMap]||null),e.bumpScale!==void 0&&(this.bumpScale=e.bumpScale),e.normalMap!==void 0&&(this.normalMap=t[e.normalMap]||null),e.normalMapType!==void 0&&(this.normalMapType=e.normalMapType),e.normalScale!==void 0){let n=e.normalScale;Array.isArray(n)===!1&&(n=[n,n]),this.normalScale=new Me().fromArray(n)}return e.displacementMap!==void 0&&(this.displacementMap=t[e.displacementMap]||null),e.displacementScale!==void 0&&(this.displacementScale=e.displacementScale),e.displacementBias!==void 0&&(this.displacementBias=e.displacementBias),e.roughnessMap!==void 0&&(this.roughnessMap=t[e.roughnessMap]||null),e.metalnessMap!==void 0&&(this.metalnessMap=t[e.metalnessMap]||null),e.emissiveMap!==void 0&&(this.emissiveMap=t[e.emissiveMap]||null),e.emissiveIntensity!==void 0&&(this.emissiveIntensity=e.emissiveIntensity),e.specularMap!==void 0&&(this.specularMap=t[e.specularMap]||null),e.specularIntensityMap!==void 0&&(this.specularIntensityMap=t[e.specularIntensityMap]||null),e.specularColorMap!==void 0&&(this.specularColorMap=t[e.specularColorMap]||null),e.envMap!==void 0&&(this.envMap=t[e.envMap]||null),e.envMapRotation!==void 0&&this.envMapRotation.fromArray(e.envMapRotation),e.envMapIntensity!==void 0&&(this.envMapIntensity=e.envMapIntensity),e.reflectivity!==void 0&&(this.reflectivity=e.reflectivity),e.refractionRatio!==void 0&&(this.refractionRatio=e.refractionRatio),e.lightMap!==void 0&&(this.lightMap=t[e.lightMap]||null),e.lightMapIntensity!==void 0&&(this.lightMapIntensity=e.lightMapIntensity),e.aoMap!==void 0&&(this.aoMap=t[e.aoMap]||null),e.aoMapIntensity!==void 0&&(this.aoMapIntensity=e.aoMapIntensity),e.gradientMap!==void 0&&(this.gradientMap=t[e.gradientMap]||null),e.clearcoatMap!==void 0&&(this.clearcoatMap=t[e.clearcoatMap]||null),e.clearcoatRoughnessMap!==void 0&&(this.clearcoatRoughnessMap=t[e.clearcoatRoughnessMap]||null),e.clearcoatNormalMap!==void 0&&(this.clearcoatNormalMap=t[e.clearcoatNormalMap]||null),e.clearcoatNormalScale!==void 0&&(this.clearcoatNormalScale=new Me().fromArray(e.clearcoatNormalScale)),e.diffuseRoughnessMap!==void 0&&(this.diffuseRoughnessMap=t[e.diffuseRoughnessMap]||null),e.iridescenceMap!==void 0&&(this.iridescenceMap=t[e.iridescenceMap]||null),e.iridescenceThicknessMap!==void 0&&(this.iridescenceThicknessMap=t[e.iridescenceThicknessMap]||null),e.transmissionMap!==void 0&&(this.transmissionMap=t[e.transmissionMap]||null),e.thicknessMap!==void 0&&(this.thicknessMap=t[e.thicknessMap]||null),e.anisotropyMap!==void 0&&(this.anisotropyMap=t[e.anisotropyMap]||null),e.sheenColorMap!==void 0&&(this.sheenColorMap=t[e.sheenColorMap]||null),e.sheenRoughnessMap!==void 0&&(this.sheenRoughnessMap=t[e.sheenRoughnessMap]||null),this}clone(){return new this.constructor().copy(this)}copy(e){this.name=e.name,this.blending=e.blending,this.side=e.side,this.vertexColors=e.vertexColors,this.opacity=e.opacity,this.transparent=e.transparent,this.blendSrc=e.blendSrc,this.blendDst=e.blendDst,this.blendEquation=e.blendEquation,this.blendSrcAlpha=e.blendSrcAlpha,this.blendDstAlpha=e.blendDstAlpha,this.blendEquationAlpha=e.blendEquationAlpha,this.blendColor.copy(e.blendColor),this.blendAlpha=e.blendAlpha,this.depthFunc=e.depthFunc,this.depthTest=e.depthTest,this.depthWrite=e.depthWrite,this.stencilWriteMask=e.stencilWriteMask,this.stencilFunc=e.stencilFunc,this.stencilRef=e.stencilRef,this.stencilFuncMask=e.stencilFuncMask,this.stencilFail=e.stencilFail,this.stencilZFail=e.stencilZFail,this.stencilZPass=e.stencilZPass,this.stencilWrite=e.stencilWrite;let t=e.clippingPlanes,n=null;if(t!==null){let s=t.length;n=new Array(s);for(let r=0;r!==s;++r)n[r]=t[r].clone()}return this.clippingPlanes=n,this.clipIntersection=e.clipIntersection,this.clipShadows=e.clipShadows,this.shadowSide=e.shadowSide,this.colorWrite=e.colorWrite,this.precision=e.precision,this.polygonOffset=e.polygonOffset,this.polygonOffsetFactor=e.polygonOffsetFactor,this.polygonOffsetUnits=e.polygonOffsetUnits,this.dithering=e.dithering,this.alphaTest=e.alphaTest,this.alphaHash=e.alphaHash,this.alphaToCoverage=e.alphaToCoverage,this.premultipliedAlpha=e.premultipliedAlpha,this.forceSinglePass=e.forceSinglePass,this.allowOverride=e.allowOverride,this.visible=e.visible,this.toneMapped=e.toneMapped,this.userData=JSON.parse(JSON.stringify(e.userData)),this}dispose(){this.dispatchEvent({type:"dispose"})}set needsUpdate(e){e===!0&&this.version++}},bs=class extends Tn{constructor(e){super(),this.isSpriteMaterial=!0,this.type="SpriteMaterial",this.color=new st(16777215),this.map=null,this.alphaMap=null,this.rotation=0,this.sizeAttenuation=!0,this.transparent=!0,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.alphaMap=e.alphaMap,this.rotation=e.rotation,this.sizeAttenuation=e.sizeAttenuation,this.fog=e.fog,this}},rs,Bs=new B,as=new B,os=new B,ls=new Me,zs=new Me,md=new St,ia=new B,Gs=new B,sa=new B,ou=new Me,Wl=new Me,lu=new Me,rr=class extends Ht{constructor(e=new bs){if(super(),this.isSprite=!0,this.type="Sprite",rs===void 0){rs=new mn;let t=new Float32Array([-.5,-.5,0,0,0,.5,-.5,0,1,0,.5,.5,0,1,1,-.5,.5,0,0,1]),n=new Va(t,5);rs.setIndex([0,1,2,0,2,3]),rs.setAttribute("position",new sr(n,3,0,!1)),rs.setAttribute("uv",new sr(n,2,3,!1))}this.geometry=rs,this.material=e,this.center=new Me(.5,.5),this.count=1}intersectsFrustum(e){return e.intersectsSprite(this)}raycast(e,t){e.camera===null&&Ye('Sprite: "Raycaster.camera" needs to be set in order to raycast against sprites.'),as.setFromMatrixScale(this.matrixWorld),md.copy(e.camera.matrixWorld),this.modelViewMatrix.multiplyMatrices(e.camera.matrixWorldInverse,this.matrixWorld),os.setFromMatrixPosition(this.modelViewMatrix),e.camera.isPerspectiveCamera&&this.material.sizeAttenuation===!1&&as.multiplyScalar(-os.z);let n=this.material.rotation,s,r;n!==0&&(r=Math.cos(n),s=Math.sin(n));let a=this.center;ra(ia.set(-.5,-.5,0),os,a,as,s,r),ra(Gs.set(.5,-.5,0),os,a,as,s,r),ra(sa.set(.5,.5,0),os,a,as,s,r),ou.set(0,0),Wl.set(1,0),lu.set(1,1);let o=e.ray.intersectTriangle(ia,Gs,sa,!1,Bs);if(o===null&&(ra(Gs.set(-.5,.5,0),os,a,as,s,r),Wl.set(0,1),o=e.ray.intersectTriangle(ia,sa,Gs,!1,Bs),o===null))return;let c=e.ray.origin.distanceTo(Bs);c<e.near||c>e.far||t.push({distance:c,point:Bs.clone(),uv:Un.getInterpolation(Bs,ia,Gs,sa,ou,Wl,lu,new Me),face:null,object:this})}copy(e,t){return super.copy(e,t),e.center!==void 0&&this.center.copy(e.center),this.material=e.material,this}toJSON(e){let t=super.toJSON(e);return t.object.center=this.center.toArray(),t}};function ra(i,e,t,n,s,r){ls.subVectors(i,t).addScalar(.5).multiply(n),s!==void 0?(zs.x=r*ls.x-s*ls.y,zs.y=s*ls.x+r*ls.y):zs.copy(ls),i.copy(e),i.x+=zs.x,i.y+=zs.y,i.applyMatrix4(md)}var $n=new B,Xl=new B,aa=new B,oa=new B,ar=class{constructor(e=new B,t=new B(0,0,-1)){this.origin=e,this.direction=t}set(e,t){return this.origin.copy(e),this.direction.copy(t),this}copy(e){return this.origin.copy(e.origin),this.direction.copy(e.direction),this}at(e,t){return t.copy(this.origin).addScaledVector(this.direction,e)}lookAt(e){return this.direction.copy(e).sub(this.origin).normalize(),this}recast(e){return this.origin.copy(this.at(e,$n)),this}closestPointToPoint(e,t){t.subVectors(e,this.origin);let n=t.dot(this.direction);return n<0?t.copy(this.origin):t.copy(this.origin).addScaledVector(this.direction,n)}distanceToPoint(e){return Math.sqrt(this.distanceSqToPoint(e))}distanceSqToPoint(e){let t=$n.subVectors(e,this.origin).dot(this.direction);return t<0?this.origin.distanceToSquared(e):($n.copy(this.origin).addScaledVector(this.direction,t),$n.distanceToSquared(e))}distanceSqToSegment(e,t,n,s){Xl.copy(e).add(t).multiplyScalar(.5),aa.copy(t).sub(e).normalize(),oa.copy(this.origin).sub(Xl);let r=e.distanceTo(t)*.5,a=-this.direction.dot(aa),o=oa.dot(this.direction),c=-oa.dot(aa),l=oa.lengthSq(),h=Math.abs(1-a*a),f,u,d,m;if(h>0)if(f=a*c-o,u=a*o-c,m=r*h,f>=0)if(u>=-m)if(u<=m){let b=1/h;f*=b,u*=b,d=f*(f+a*u+2*o)+u*(a*f+u+2*c)+l}else u=r,f=Math.max(0,-(a*u+o)),d=-f*f+u*(u+2*c)+l;else u=-r,f=Math.max(0,-(a*u+o)),d=-f*f+u*(u+2*c)+l;else u<=-m?(f=Math.max(0,-(-a*r+o)),u=f>0?-r:Math.min(Math.max(-r,-c),r),d=-f*f+u*(u+2*c)+l):u<=m?(f=0,u=Math.min(Math.max(-r,-c),r),d=u*(u+2*c)+l):(f=Math.max(0,-(a*r+o)),u=f>0?r:Math.min(Math.max(-r,-c),r),d=-f*f+u*(u+2*c)+l);else u=a>0?-r:r,f=Math.max(0,-(a*u+o)),d=-f*f+u*(u+2*c)+l;return n&&n.copy(this.origin).addScaledVector(this.direction,f),s&&s.copy(Xl).addScaledVector(aa,u),d}intersectSphere(e,t){if(e.radius<0)return null;$n.subVectors(e.center,this.origin);let n=$n.dot(this.direction),s=$n.dot($n)-n*n,r=e.radius*e.radius;if(s>r)return null;let a=Math.sqrt(r-s),o=n-a,c=n+a;return c<0?null:o<0?this.at(c,t):this.at(o,t)}intersectsSphere(e){return e.radius<0?!1:this.distanceSqToPoint(e.center)<=e.radius*e.radius}distanceToPlane(e){let t=e.normal.dot(this.direction);if(t===0)return e.distanceToPoint(this.origin)===0?0:null;let n=-(this.origin.dot(e.normal)+e.constant)/t;return n>=0?n:null}intersectPlane(e,t){let n=this.distanceToPlane(e);return n===null?null:this.at(n,t)}intersectsPlane(e){let t=e.distanceToPoint(this.origin);return t===0||e.normal.dot(this.direction)*t<0}intersectBox(e,t){let n,s,r,a,o,c,l=1/this.direction.x,h=1/this.direction.y,f=1/this.direction.z,u=this.origin;return l>=0?(n=(e.min.x-u.x)*l,s=(e.max.x-u.x)*l):(n=(e.max.x-u.x)*l,s=(e.min.x-u.x)*l),h>=0?(r=(e.min.y-u.y)*h,a=(e.max.y-u.y)*h):(r=(e.max.y-u.y)*h,a=(e.min.y-u.y)*h),n>a||r>s||((r>n||isNaN(n))&&(n=r),(a<s||isNaN(s))&&(s=a),f>=0?(o=(e.min.z-u.z)*f,c=(e.max.z-u.z)*f):(o=(e.max.z-u.z)*f,c=(e.min.z-u.z)*f),n>c||o>s)||((o>n||n!==n)&&(n=o),(c<s||s!==s)&&(s=c),s<0)?null:this.at(n>=0?n:s,t)}intersectsBox(e){return this.intersectBox(e,$n)!==null}intersectTriangle(e,t,n,s,r){let a=this.origin,o=this.direction,c=o.x,l=o.y,h=o.z,f=e.x-a.x,u=e.y-a.y,d=e.z-a.z,m=t.x-a.x,b=t.y-a.y,p=t.z-a.z,g=n.x-a.x,w=n.y-a.y,_=n.z-a.z,y=Math.abs(c),E=Math.abs(l),A=Math.abs(h),x,S,C,R,N,O,z,P,G,J,D,K;if(y>=E&&y>=A?(C=c,O=f,G=m,K=g,c>=0?(x=l,S=h,R=u,N=d,z=b,P=p,J=w,D=_):(x=h,S=l,R=d,N=u,z=p,P=b,J=_,D=w)):E>=A?(C=l,O=u,G=b,K=w,l>=0?(x=h,S=c,R=d,N=f,z=p,P=m,J=_,D=g):(x=c,S=h,R=f,N=d,z=m,P=p,J=g,D=_)):(C=h,O=d,G=p,K=_,h>=0?(x=c,S=l,R=f,N=u,z=m,P=b,J=g,D=w):(x=l,S=c,R=u,N=f,z=b,P=m,J=w,D=g)),C===0)return null;let q=x/C,j=S/C,se=1/C,oe=R-q*O,de=N-j*O,H=z-q*G,he=P-j*G,ve=J-q*K,Ge=D-j*K,Te=ve*he-Ge*H,Be=oe*Ge-de*ve,vt=H*de-he*oe;if(s){if(Te<0||Be<0||vt<0)return null}else if((Te<0||Be<0||vt<0)&&(Te>0||Be>0||vt>0))return null;let Ve=Te+Be+vt;if(Ve===0)return null;let tt=se*(Te*O+Be*G+vt*K);return(Ve>0?tt<0:tt>0)?null:this.at(tt/Ve,r)}applyMatrix4(e){return this.origin.applyMatrix4(e),this.direction.transformDirection(e),this}equals(e){return e.origin.equals(this.origin)&&e.direction.equals(this.direction)}clone(){return new this.constructor().copy(this)}},Ha=class extends Tn{constructor(e){super(),this.isMeshBasicMaterial=!0,this.type="MeshBasicMaterial",this.color=new st(16777215),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new ei,this.combine=gc,this.reflectivity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.specularMap=e.specularMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapRotation.copy(e.envMapRotation),this.combine=e.combine,this.reflectivity=e.reflectivity,this.refractionRatio=e.refractionRatio,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.fog=e.fog,this}},cu=new St,Ii=new ar,la=new Fi,hu=new B,ca=new B,ha=new B,ua=new B,ql=new B,da=new B,uu=new B,fa=new B,ft=class extends Ht{constructor(e=new mn,t=new Ha){super(),this.isMesh=!0,this.type="Mesh",this.geometry=e,this.material=t,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.count=1,this.updateMorphTargets()}copy(e,t){return super.copy(e,t),e.morphTargetInfluences!==void 0?this.morphTargetInfluences=e.morphTargetInfluences.slice():this.morphTargetInfluences=void 0,e.morphTargetDictionary!==void 0?this.morphTargetDictionary=Object.assign({},e.morphTargetDictionary):this.morphTargetDictionary=void 0,this.material=Array.isArray(e.material)?e.material.slice():e.material,this.geometry=e.geometry,this}updateMorphTargets(){let t=this.geometry.morphAttributes,n=Object.keys(t);if(n.length>0){let s=t[n[0]];if(s!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let r=0,a=s.length;r<a;r++){let o=s[r].name||String(r);this.morphTargetInfluences.push(0),this.morphTargetDictionary[o]=r}}}}getVertexPosition(e,t){let n=this.geometry,s=n.attributes.position,r=n.morphAttributes.position,a=n.morphTargetsRelative;t.fromBufferAttribute(s,e);let o=this.morphTargetInfluences;if(r&&o){da.set(0,0,0);for(let c=0,l=r.length;c<l;c++){let h=o[c],f=r[c];h!==0&&(ql.fromBufferAttribute(f,e),a?da.addScaledVector(ql,h):da.addScaledVector(ql.sub(t),h))}t.add(da)}return t}intersectsFrustum(e){return e.intersectsObject(this)}raycast(e,t){let n=this.geometry,s=this.material,r=this.matrixWorld;s!==void 0&&(n.boundingSphere===null&&n.computeBoundingSphere(),la.copy(n.boundingSphere),la.applyMatrix4(r),Ii.copy(e.ray).recast(e.near),!(la.containsPoint(Ii.origin)===!1&&(Ii.intersectSphere(la,hu)===null||Ii.origin.distanceToSquared(hu)>(e.far-e.near)**2))&&(cu.copy(r).invert(),Ii.copy(e.ray).applyMatrix4(cu),!(n.boundingBox!==null&&Ii.intersectsBox(n.boundingBox)===!1)&&this._computeIntersections(e,t,Ii)))}_computeIntersections(e,t,n){let s,r=this.geometry,a=this.material,o=r.index,c=r.attributes.position,l=r.attributes.uv,h=r.attributes.uv1,f=r.attributes.normal,u=r.groups,d=r.drawRange;if(o!==null)if(Array.isArray(a))for(let m=0,b=u.length;m<b;m++){let p=u[m],g=a[p.materialIndex],w=Math.max(p.start,d.start),_=Math.min(o.count,Math.min(p.start+p.count,d.start+d.count));for(let y=w,E=_;y<E;y+=3){let A=o.getX(y),x=o.getX(y+1),S=o.getX(y+2);s=pa(this,g,e,n,l,h,f,A,x,S),s&&(s.faceIndex=Math.floor(y/3),s.face.materialIndex=p.materialIndex,t.push(s))}}else{let m=Math.max(0,d.start),b=Math.min(o.count,d.start+d.count);for(let p=m,g=b;p<g;p+=3){let w=o.getX(p),_=o.getX(p+1),y=o.getX(p+2);s=pa(this,a,e,n,l,h,f,w,_,y),s&&(s.faceIndex=Math.floor(p/3),t.push(s))}}else if(c!==void 0)if(Array.isArray(a))for(let m=0,b=u.length;m<b;m++){let p=u[m],g=a[p.materialIndex],w=Math.max(p.start,d.start),_=Math.min(c.count,Math.min(p.start+p.count,d.start+d.count));for(let y=w,E=_;y<E;y+=3){let A=y,x=y+1,S=y+2;s=pa(this,g,e,n,l,h,f,A,x,S),s&&(s.faceIndex=Math.floor(y/3),s.face.materialIndex=p.materialIndex,t.push(s))}}else{let m=Math.max(0,d.start),b=Math.min(c.count,d.start+d.count);for(let p=m,g=b;p<g;p+=3){let w=p,_=p+1,y=p+2;s=pa(this,a,e,n,l,h,f,w,_,y),s&&(s.faceIndex=Math.floor(p/3),t.push(s))}}}};function Mp(i,e,t,n,s,r,a,o){let c;if(e.side===on?c=n.intersectTriangle(a,r,s,!0,o):c=n.intersectTriangle(s,r,a,e.side===bi,o),c===null)return null;fa.copy(o),fa.applyMatrix4(i.matrixWorld);let l=t.ray.origin.distanceTo(fa);return l<t.near||l>t.far?null:{distance:l,point:fa.clone(),object:i}}function pa(i,e,t,n,s,r,a,o,c,l){i.getVertexPosition(o,ca),i.getVertexPosition(c,ha),i.getVertexPosition(l,ua);let h=Mp(i,e,t,n,ca,ha,ua,uu);if(h){let f=new B;Un.getBarycoord(uu,ca,ha,ua,f),s&&(h.uv=Un.getInterpolatedAttribute(s,o,c,l,f,new Me)),r&&(h.uv1=Un.getInterpolatedAttribute(r,o,c,l,f,new Me)),a&&(h.normal=Un.getInterpolatedAttribute(a,o,c,l,f,new B),h.normal.dot(n.direction)>0&&h.normal.multiplyScalar(-1));let u={a:o,b:c,c:l,normal:new B,materialIndex:0};Un.getNormal(ca,ha,ua,u.normal),h.face=u,h.barycoord=f}return h}var Wa=class extends an{constructor(e=null,t=1,n=1,s,r,a,o,c,l=Vt,h=Vt,f,u){super(null,a,o,c,l,h,s,r,f,u),this.isDataTexture=!0,this.image={data:e,width:t,height:n},this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}};var Li=new Fi,Sp=new Me(.5,.5),ma=new B,pi=class{constructor(e=new En,t=new En,n=new En,s=new En,r=new En,a=new En){this.planes=[e,t,n,s,r,a]}set(e,t,n,s,r,a){let o=this.planes;return o[0].copy(e),o[1].copy(t),o[2].copy(n),o[3].copy(s),o[4].copy(r),o[5].copy(a),this}copy(e){let t=this.planes;for(let n=0;n<6;n++)t[n].copy(e.planes[n]);return this}setFromProjectionMatrix(e,t=vn,n=!1){let s=this.planes,r=e.elements,a=r[0],o=r[1],c=r[2],l=r[3],h=r[4],f=r[5],u=r[6],d=r[7],m=r[8],b=r[9],p=r[10],g=r[11],w=r[12],_=r[13],y=r[14],E=r[15];if(s[0].setComponents(l-a,d-h,g-m,E-w).normalize(),s[1].setComponents(l+a,d+h,g+m,E+w).normalize(),s[2].setComponents(l+o,d+f,g+b,E+_).normalize(),s[3].setComponents(l-o,d-f,g-b,E-_).normalize(),n)s[4].setComponents(c,u,p,y).normalize(),s[5].setComponents(l-c,d-u,g-p,E-y).normalize();else if(s[4].setComponents(l-c,d-u,g-p,E-y).normalize(),t===vn)s[5].setComponents(l+c,d+u,g+p,E+y).normalize();else if(t===ps)s[5].setComponents(c,u,p,y).normalize();else throw new Error("THREE.Frustum.setFromProjectionMatrix(): Invalid coordinate system: "+t);return this}intersectsObject(e){if(e.boundingSphere!==void 0)e.boundingSphere===null&&e.computeBoundingSphere(),Li.copy(e.boundingSphere).applyMatrix4(e.matrixWorld);else{let t=e.geometry;t.boundingSphere===null&&t.computeBoundingSphere(),Li.copy(t.boundingSphere).applyMatrix4(e.matrixWorld)}return this.intersectsSphere(Li)}intersectsSprite(e){Li.center.set(0,0,0);let t=Sp.distanceTo(e.center);return Li.radius=.7071067811865476+t,Li.applyMatrix4(e.matrixWorld),this.intersectsSphere(Li)}intersectsSphere(e){let t=this.planes,n=e.center,s=-e.radius;for(let r=0;r<6;r++)if(t[r].distanceToPoint(n)<s)return!1;return!0}intersectsBox(e){let t=this.planes;for(let n=0;n<6;n++){let s=t[n];if(ma.x=s.normal.x>0?e.max.x:e.min.x,ma.y=s.normal.y>0?e.max.y:e.min.y,ma.z=s.normal.z>0?e.max.z:e.min.z,s.distanceToPoint(ma)<0)return!1}return!0}containsPoint(e){let t=this.planes;for(let n=0;n<6;n++)if(t[n].distanceToPoint(e)<0)return!1;return!0}clone(){return new this.constructor().copy(this)}},du=new St,Xa=class i{constructor(){this.coordinateSystem=vn,this._frustums=[],this._count=0}setFromArrayCamera(e){let t=e.cameras,n=this._frustums;for(let s=0;s<t.length;s++){let r=t[s];du.multiplyMatrices(r.projectionMatrix,r.matrixWorldInverse),n[s]===void 0&&(n[s]=new pi),n[s].setFromProjectionMatrix(du,r.coordinateSystem,r.reversedDepth)}return this._count=t.length,this}getFrustum(e){return this._frustums[e]}intersectsObject(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsObject(e))return!0;return!1}intersectsSprite(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsSprite(e))return!0;return!1}intersectsSphere(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsSphere(e))return!0;return!1}intersectsBox(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsBox(e))return!0;return!1}containsPoint(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].containsPoint(e))return!0;return!1}copy(e){this.coordinateSystem=e.coordinateSystem;let t=this._frustums,n=e._frustums;for(let s=0;s<e._count;s++)t[s]===void 0&&(t[s]=new pi),t[s].copy(n[s]);return this._count=e._count,this}clone(){return new i().copy(this)}};var vs=class extends Tn{constructor(e){super(),this.isLineBasicMaterial=!0,this.type="LineBasicMaterial",this.color=new st(16777215),this.map=null,this.linewidth=1,this.linecap="round",this.linejoin="round",this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.linewidth=e.linewidth,this.linecap=e.linecap,this.linejoin=e.linejoin,this.fog=e.fog,this}},qa=new B,Ya=new B,fu=new St,Vs=new ar,ga=new Fi,Yl=new B,pu=new B,Za=class extends Ht{constructor(e=new mn,t=new vs){super(),this.isLine=!0,this.type="Line",this.geometry=e,this.material=t,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.updateMorphTargets()}copy(e,t){return super.copy(e,t),e.morphTargetInfluences!==void 0?this.morphTargetInfluences=e.morphTargetInfluences.slice():this.morphTargetInfluences=void 0,e.morphTargetDictionary!==void 0?this.morphTargetDictionary=Object.assign({},e.morphTargetDictionary):this.morphTargetDictionary=void 0,this.material=Array.isArray(e.material)?e.material.slice():e.material,this.geometry=e.geometry,this}computeLineDistances(){let e=this.geometry;if(e.index===null){let t=e.attributes.position,n=[0];for(let s=1,r=t.count;s<r;s++)qa.fromBufferAttribute(t,s-1),Ya.fromBufferAttribute(t,s),n[s]=n[s-1],n[s]+=qa.distanceTo(Ya);e.setAttribute("lineDistance",new Ft(n,1))}else Xe("Line.computeLineDistances(): Computation only possible with non-indexed BufferGeometry.");return this}intersectsFrustum(e){return e.intersectsObject(this)}raycast(e,t){let n=this.geometry,s=this.matrixWorld,r=e.params.Line.threshold,a=n.drawRange;if(n.boundingSphere===null&&n.computeBoundingSphere(),ga.copy(n.boundingSphere),ga.applyMatrix4(s),ga.radius+=r,e.ray.intersectsSphere(ga)===!1)return;fu.copy(s).invert(),Vs.copy(e.ray).applyMatrix4(fu);let o=r/((this.scale.x+this.scale.y+this.scale.z)/3),c=o*o,l=this.isLineSegments?2:1,h=n.index,u=n.attributes.position;if(h!==null){let d=Math.max(0,a.start),m=Math.min(h.count,a.start+a.count);for(let b=d,p=m-1;b<p;b+=l){let g=h.getX(b),w=h.getX(b+1),_=xa(this,e,Vs,c,g,w,b);_&&t.push(_)}if(this.isLineLoop){let b=h.getX(m-1),p=h.getX(d),g=xa(this,e,Vs,c,b,p,m-1);g&&t.push(g)}}else{let d=Math.max(0,a.start),m=Math.min(u.count,a.start+a.count);for(let b=d,p=m-1;b<p;b+=l){let g=xa(this,e,Vs,c,b,b+1,b);g&&t.push(g)}if(this.isLineLoop){let b=xa(this,e,Vs,c,m-1,d,m-1);b&&t.push(b)}}}updateMorphTargets(){let t=this.geometry.morphAttributes,n=Object.keys(t);if(n.length>0){let s=t[n[0]];if(s!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let r=0,a=s.length;r<a;r++){let o=s[r].name||String(r);this.morphTargetInfluences.push(0),this.morphTargetDictionary[o]=r}}}}};function xa(i,e,t,n,s,r,a){let o=i.geometry.attributes.position;if(qa.fromBufferAttribute(o,s),Ya.fromBufferAttribute(o,r),t.distanceSqToSegment(qa,Ya,Yl,pu)>n)return;Yl.applyMatrix4(i.matrixWorld);let l=e.ray.origin.distanceTo(Yl);if(!(l<e.near||l>e.far))return{distance:l,point:pu.clone().applyMatrix4(i.matrixWorld),index:a,face:null,faceIndex:null,barycoord:null,object:i}}var mu=new B,gu=new B,or=class extends Za{constructor(e,t){super(e,t),this.isLineSegments=!0,this.type="LineSegments"}computeLineDistances(){let e=this.geometry;if(e.index===null){let t=e.attributes.position,n=[];for(let s=0,r=t.count;s<r;s+=2)mu.fromBufferAttribute(t,s),gu.fromBufferAttribute(t,s+1),n[s]=s===0?0:n[s-1],n[s+1]=n[s]+mu.distanceTo(gu);e.setAttribute("lineDistance",new Ft(n,1))}else Xe("LineSegments.computeLineDistances(): Computation only possible with non-indexed BufferGeometry.");return this}};var lr=class extends an{constructor(e=[],t=Gi,n,s,r,a,o,c,l,h){super(e,t,n,s,r,a,o,c,l,h),this.isCubeTexture=!0,this.flipY=!1}get images(){return this.image}set images(e){this.image=e}},_s=class extends an{constructor(e,t,n,s,r,a,o,c,l){super(e,t,n,s,r,a,o,c,l),this.isCanvasTexture=!0,this.needsUpdate=!0}};var ti=class extends an{constructor(e,t,n=Rn,s,r,a,o=Vt,c=Vt,l,h=Qn,f=1){if(h!==Qn&&h!==ii)throw new Error("THREE.DepthTexture: format must be either THREE.DepthFormat or THREE.DepthStencilFormat");let u={width:e,height:t,depth:f};super(u,s,r,a,o,c,h,n,l),this.isDepthTexture=!0,this.flipY=!1,this.generateMipmaps=!1,this.compareFunction=null}copy(e){return super.copy(e),this.source=new gs(Object.assign({},e.image)),this.compareFunction=e.compareFunction,this}toJSON(e){let t=super.toJSON(e);return t.compareFunction=this.compareFunction,t}},cr=class extends ti{constructor(e,t=Rn,n=Gi,s,r,a=Vt,o=Vt,c,l=Qn){let h={width:e,height:e,depth:1},f=[h,h,h,h,h,h];super(e,e,t,n,s,r,a,o,c,l),this.image=f,this.isCubeDepthTexture=!0,this.isCubeTexture=!0}get images(){return this.image}set images(e){this.image=e}},hr=class extends an{constructor(e=null){super(),this.sourceTexture=e,this.isExternalTexture=!0}copy(e){return super.copy(e),this.sourceTexture=e.sourceTexture,this}},Wt=class i extends mn{constructor(e=1,t=1,n=1,s=1,r=1,a=1){super(),this.type="BoxGeometry",this.parameters={width:e,height:t,depth:n,widthSegments:s,heightSegments:r,depthSegments:a};let o=this;s=Math.floor(s),r=Math.floor(r),a=Math.floor(a);let c=[],l=[],h=[],f=[],u=0,d=0;m("z","y","x",-1,-1,n,t,e,a,r,0),m("z","y","x",1,-1,n,t,-e,a,r,1),m("x","z","y",1,1,e,n,t,s,a,2),m("x","z","y",1,-1,e,n,-t,s,a,3),m("x","y","z",1,-1,e,t,n,s,r,4),m("x","y","z",-1,-1,e,t,-n,s,r,5),this.setIndex(c),this.setAttribute("position",new Ft(l,3)),this.setAttribute("normal",new Ft(h,3)),this.setAttribute("uv",new Ft(f,2));function m(b,p,g,w,_,y,E,A,x,S,C){let R=y/x,N=E/S,O=y/2,z=E/2,P=A/2,G=x+1,J=S+1,D=0,K=0,q=new B;for(let j=0;j<J;j++){let se=j*N-z;for(let oe=0;oe<G;oe++){let de=oe*R-O;q[b]=de*w,q[p]=se*_,q[g]=P,l.push(q.x,q.y,q.z),q[b]=0,q[p]=0,q[g]=A>0?1:-1,h.push(q.x,q.y,q.z),f.push(oe/x),f.push(1-j/S),D+=1}}for(let j=0;j<S;j++)for(let se=0;se<x;se++){let oe=u+se+G*j,de=u+se+G*(j+1),H=u+(se+1)+G*(j+1),he=u+(se+1)+G*j;c.push(oe,de,he),c.push(de,H,he),K+=6}o.addGroup(d,K,C),d+=K,u+=D}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new i(e.width,e.height,e.depth,e.widthSegments,e.heightSegments,e.depthSegments)}};var Cn=class i extends mn{constructor(e=1,t=1,n=1,s=32,r=1,a=!1,o=0,c=Math.PI*2){super(),this.type="CylinderGeometry",this.parameters={radiusTop:e,radiusBottom:t,height:n,radialSegments:s,heightSegments:r,openEnded:a,thetaStart:o,thetaLength:c};let l=this;s=Math.floor(s),r=Math.floor(r);let h=[],f=[],u=[],d=[],m=0,b=[],p=n/2,g=0;w(),a===!1&&(e>0&&_(!0),t>0&&_(!1)),this.setIndex(h),this.setAttribute("position",new Ft(f,3)),this.setAttribute("normal",new Ft(u,3)),this.setAttribute("uv",new Ft(d,2));function w(){let y=new B,E=new B,A=0,x=(t-e)/n;for(let S=0;S<=r;S++){let C=[],R=S/r,N=R*(t-e)+e;for(let O=0;O<=s;O++){let z=O/s,P=z*c+o,G=Math.sin(P),J=Math.cos(P);E.x=N*G,E.y=-R*n+p,E.z=N*J,f.push(E.x,E.y,E.z),y.set(G,x,J).normalize(),u.push(y.x,y.y,y.z),d.push(z,1-R),C.push(m++)}b.push(C)}for(let S=0;S<s;S++)for(let C=0;C<r;C++){let R=b[C][S],N=b[C+1][S],O=b[C+1][S+1],z=b[C][S+1];(e>0||C!==0)&&(h.push(R,N,z),A+=3),(t>0||C!==r-1)&&(h.push(N,O,z),A+=3)}l.addGroup(g,A,0),g+=A}function _(y){let E=m,A=new Me,x=new B,S=0,C=y===!0?e:t,R=y===!0?1:-1;for(let O=1;O<=s;O++)f.push(0,p*R,0),u.push(0,R,0),d.push(.5,.5),m++;let N=m;for(let O=0;O<=s;O++){let P=O/s*c+o,G=Math.cos(P),J=Math.sin(P);x.x=C*J,x.y=p*R,x.z=C*G,f.push(x.x,x.y,x.z),u.push(0,R,0),A.x=G*.5+.5,A.y=J*.5*R+.5,d.push(A.x,A.y),m++}for(let O=0;O<s;O++){let z=E+O,P=N+O;y===!0?h.push(P,P+1,z):h.push(P+1,P,z),S+=3}l.addGroup(g,S,y===!0?1:2),g+=S}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new i(e.radiusTop,e.radiusBottom,e.height,e.radialSegments,e.heightSegments,e.openEnded,e.thetaStart,e.thetaLength)}};var ba=new B,va=new B,Zl=new B,_a=new Un,ur=class extends mn{constructor(e=null,t=1){if(super(),this.type="EdgesGeometry",this.parameters={geometry:e,thresholdAngle:t},e!==null){let s=Math.pow(10,4),r=Math.cos(Ca*t),a=e.getIndex(),o=e.getAttribute("position"),c=a?a.count:o.count,l=[0,0,0],h=["a","b","c"],f=new Array(3),u=new Map,d=[];for(let m=0;m<c;m+=3){a?(l[0]=a.getX(m),l[1]=a.getX(m+1),l[2]=a.getX(m+2)):(l[0]=m,l[1]=m+1,l[2]=m+2);let{a:b,b:p,c:g}=_a;if(b.fromBufferAttribute(o,l[0]),p.fromBufferAttribute(o,l[1]),g.fromBufferAttribute(o,l[2]),_a.getNormal(Zl),f[0]=`${Math.round(b.x*s)},${Math.round(b.y*s)},${Math.round(b.z*s)}`,f[1]=`${Math.round(p.x*s)},${Math.round(p.y*s)},${Math.round(p.z*s)}`,f[2]=`${Math.round(g.x*s)},${Math.round(g.y*s)},${Math.round(g.z*s)}`,!(f[0]===f[1]||f[1]===f[2]||f[2]===f[0]))for(let w=0;w<3;w++){let _=(w+1)%3,y=f[w],E=f[_],A=_a[h[w]],x=_a[h[_]],S=`${y}_${E}`,C=`${E}_${y}`,R=u.get(C);R?(Zl.dot(R.normal)<=r&&(d.push(A.x,A.y,A.z),d.push(x.x,x.y,x.z)),u.set(C,null)):u.has(S)||u.set(S,{index0:l[w],index1:l[_],normal:Zl.clone()})}}for(let m of u.values())if(m){let{index0:b,index1:p}=m;ba.fromBufferAttribute(o,b),va.fromBufferAttribute(o,p),d.push(ba.x,ba.y,ba.z),d.push(va.x,va.y,va.z)}this.setAttribute("position",new Ft(d,3))}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}},gn=class{constructor(){this.type="Curve",this.arcLengthDivisions=200,this.needsUpdate=!1,this.cacheArcLengths=null}getPoint(){Xe("Curve: .getPoint() not implemented.")}getPointAt(e,t){let n=this.getUtoTmapping(e);return this.getPoint(n,t)}getPoints(e=5){let t=[];for(let n=0;n<=e;n++)t.push(this.getPoint(n/e));return t}getSpacedPoints(e=5){let t=[];for(let n=0;n<=e;n++)t.push(this.getPointAt(n/e));return t}getLength(){let e=this.getLengths();return e[e.length-1]}getLengths(e=this.arcLengthDivisions){if(this.cacheArcLengths&&this.cacheArcLengths.length===e+1&&!this.needsUpdate)return this.cacheArcLengths;this.needsUpdate=!1;let t=[],n,s=this.getPoint(0),r=0;t.push(0);for(let a=1;a<=e;a++)n=this.getPoint(a/e),r+=n.distanceTo(s),t.push(r),s=n;return this.cacheArcLengths=t,t}updateArcLengths(){this.needsUpdate=!0,this.getLengths()}getUtoTmapping(e,t=null){let n=this.getLengths(),s=0,r=n.length,a;t?a=t:a=e*n[r-1];let o=0,c=r-1,l;for(;o<=c;)if(s=Math.floor(o+(c-o)/2),l=n[s]-a,l<0)o=s+1;else if(l>0)c=s-1;else{c=s;break}if(s=c,n[s]===a)return s/(r-1);let h=n[s],u=n[s+1]-h,d=(a-h)/u;return(s+d)/(r-1)}getTangent(e,t){let s=e-1e-4,r=e+1e-4;s<0&&(s=0),r>1&&(r=1);let a=this.getPoint(s),o=this.getPoint(r),c=t||(a.isVector2?new Me:new B);return c.copy(o).sub(a).normalize(),c}getTangentAt(e,t){let n=this.getUtoTmapping(e);return this.getTangent(n,t)}computeFrenetFrames(e,t=!1){let n=new B,s=[],r=[],a=[],o=new B,c=new St;for(let d=0;d<=e;d++){let m=d/e;s[d]=this.getTangentAt(m,new B)}r[0]=new B,a[0]=new B;let l=Number.MAX_VALUE,h=Math.abs(s[0].x),f=Math.abs(s[0].y),u=Math.abs(s[0].z);h<=l&&(l=h,n.set(1,0,0)),f<=l&&(l=f,n.set(0,1,0)),u<=l&&n.set(0,0,1),o.crossVectors(s[0],n).normalize(),r[0].crossVectors(s[0],o),a[0].crossVectors(s[0],r[0]);for(let d=1;d<=e;d++){if(r[d]=r[d-1].clone(),a[d]=a[d-1].clone(),o.crossVectors(s[d-1],s[d]),o.length()>Number.EPSILON){o.normalize();let m=Math.acos(ot(s[d-1].dot(s[d]),-1,1));r[d].applyMatrix4(c.makeRotationAxis(o,m))}a[d].crossVectors(s[d],r[d])}if(t===!0){let d=Math.acos(ot(r[0].dot(r[e]),-1,1));d/=e,s[0].dot(o.crossVectors(r[0],r[e]))>0&&(d=-d);for(let m=1;m<=e;m++)r[m].applyMatrix4(c.makeRotationAxis(s[m],d*m)),a[m].crossVectors(s[m],r[m])}return{tangents:s,normals:r,binormals:a}}clone(){return new this.constructor().copy(this)}copy(e){return this.arcLengthDivisions=e.arcLengthDivisions,this.cacheArcLengths=null,this}toJSON(){let e={metadata:{version:4.7,type:"Curve",generator:"Curve.toJSON"}};return e.arcLengthDivisions=this.arcLengthDivisions,e.type=this.type,e}fromJSON(e){return this.arcLengthDivisions=e.arcLengthDivisions,this.cacheArcLengths=null,this}},ys=class extends gn{constructor(e=0,t=0,n=1,s=1,r=0,a=Math.PI*2,o=!1,c=0){super(),this.isEllipseCurve=!0,this.type="EllipseCurve",this.aX=e,this.aY=t,this.xRadius=n,this.yRadius=s,this.aStartAngle=r,this.aEndAngle=a,this.aClockwise=o,this.aRotation=c}getPoint(e,t=new Me){let n=t,s=Math.PI*2,r=this.aEndAngle-this.aStartAngle,a=Math.abs(r)<Number.EPSILON;for(;r<0;)r+=s;for(;r>s;)r-=s;r<Number.EPSILON&&(a?r=0:r=s),this.aClockwise===!0&&!a&&(r===s?r=-s:r=r-s);let o=this.aStartAngle+e*r,c=this.aX+this.xRadius*Math.cos(o),l=this.aY+this.yRadius*Math.sin(o);if(this.aRotation!==0){let h=Math.cos(this.aRotation),f=Math.sin(this.aRotation),u=c-this.aX,d=l-this.aY;c=u*h-d*f+this.aX,l=u*f+d*h+this.aY}return n.set(c,l)}copy(e){return super.copy(e),this.aX=e.aX,this.aY=e.aY,this.xRadius=e.xRadius,this.yRadius=e.yRadius,this.aStartAngle=e.aStartAngle,this.aEndAngle=e.aEndAngle,this.aClockwise=e.aClockwise,this.aRotation=e.aRotation,this}toJSON(){let e=super.toJSON();return e.aX=this.aX,e.aY=this.aY,e.xRadius=this.xRadius,e.yRadius=this.yRadius,e.aStartAngle=this.aStartAngle,e.aEndAngle=this.aEndAngle,e.aClockwise=this.aClockwise,e.aRotation=this.aRotation,e}fromJSON(e){return super.fromJSON(e),this.aX=e.aX,this.aY=e.aY,this.xRadius=e.xRadius,this.yRadius=e.yRadius,this.aStartAngle=e.aStartAngle,this.aEndAngle=e.aEndAngle,this.aClockwise=e.aClockwise,this.aRotation=e.aRotation,this}},Ja=class extends ys{constructor(e,t,n,s,r,a){super(e,t,n,n,s,r,a),this.isArcCurve=!0,this.type="ArcCurve"}};function Oc(){let i=0,e=0,t=0,n=0;function s(r,a,o,c){i=r,e=o,t=-3*r+3*a-2*o-c,n=2*r-2*a+o+c}return{initCatmullRom:function(r,a,o,c,l){s(a,o,l*(o-r),l*(c-a))},initNonuniformCatmullRom:function(r,a,o,c,l,h,f){let u=(a-r)/l-(o-r)/(l+h)+(o-a)/h,d=(o-a)/h-(c-a)/(h+f)+(c-o)/f;u*=h,d*=h,s(a,o,u,d)},calc:function(r){let a=r*r,o=a*r;return i+e*r+t*a+n*o}}}var xu=new B,bu=new B,Jl=new Oc,$l=new Oc,Kl=new Oc,$a=class extends gn{constructor(e=[],t=!1,n="centripetal",s=.5){super(),this.isCatmullRomCurve3=!0,this.type="CatmullRomCurve3",this.points=e,this.closed=t,this.curveType=n,this.tension=s}getPoint(e,t=new B){let n=t,s=this.points,r=s.length,a=(r-(this.closed?0:1))*e,o=Math.floor(a),c=a-o;this.closed?o+=o>0?0:(Math.floor(Math.abs(o)/r)+1)*r:c===0&&o===r-1&&(o=r-2,c=1);let l,h;this.closed||o>0?l=s[(o-1)%r]:(bu.subVectors(s[0],s[1]).add(s[0]),l=bu);let f=s[o%r],u=s[(o+1)%r];if(this.closed||o+2<r?h=s[(o+2)%r]:(xu.subVectors(s[r-1],s[r-2]).add(s[r-1]),h=xu),this.curveType==="centripetal"||this.curveType==="chordal"){let d=this.curveType==="chordal"?.5:.25,m=Math.pow(l.distanceToSquared(f),d),b=Math.pow(f.distanceToSquared(u),d),p=Math.pow(u.distanceToSquared(h),d);b<1e-4&&(b=1),m<1e-4&&(m=b),p<1e-4&&(p=b),Jl.initNonuniformCatmullRom(l.x,f.x,u.x,h.x,m,b,p),$l.initNonuniformCatmullRom(l.y,f.y,u.y,h.y,m,b,p),Kl.initNonuniformCatmullRom(l.z,f.z,u.z,h.z,m,b,p)}else this.curveType==="catmullrom"&&(Jl.initCatmullRom(l.x,f.x,u.x,h.x,this.tension),$l.initCatmullRom(l.y,f.y,u.y,h.y,this.tension),Kl.initCatmullRom(l.z,f.z,u.z,h.z,this.tension));return n.set(Jl.calc(c),$l.calc(c),Kl.calc(c)),n}copy(e){super.copy(e),this.points=[];for(let t=0,n=e.points.length;t<n;t++){let s=e.points[t];this.points.push(s.clone())}return this.closed=e.closed,this.curveType=e.curveType,this.tension=e.tension,this}toJSON(){let e=super.toJSON();e.points=[];for(let t=0,n=this.points.length;t<n;t++){let s=this.points[t];e.points.push(s.toArray())}return e.closed=this.closed,e.curveType=this.curveType,e.tension=this.tension,e}fromJSON(e){super.fromJSON(e),this.points=[];for(let t=0,n=e.points.length;t<n;t++){let s=e.points[t];this.points.push(new B().fromArray(s))}return this.closed=e.closed,this.curveType=e.curveType,this.tension=e.tension,this}};function vu(i,e,t,n,s){let r=(n-e)*.5,a=(s-t)*.5,o=i*i,c=i*o;return(2*t-2*n+r+a)*c+(-3*t+3*n-2*r-a)*o+r*i+t}function wp(i,e){let t=1-i;return t*t*e}function Ep(i,e){return 2*(1-i)*i*e}function Ap(i,e){return i*i*e}function Xs(i,e,t,n){return wp(i,e)+Ep(i,t)+Ap(i,n)}function Tp(i,e){let t=1-i;return t*t*t*e}function Cp(i,e){let t=1-i;return 3*t*t*i*e}function Rp(i,e){return 3*(1-i)*i*i*e}function Np(i,e){return i*i*i*e}function qs(i,e,t,n,s){return Tp(i,e)+Cp(i,t)+Rp(i,n)+Np(i,s)}var dr=class extends gn{constructor(e=new Me,t=new Me,n=new Me,s=new Me){super(),this.isCubicBezierCurve=!0,this.type="CubicBezierCurve",this.v0=e,this.v1=t,this.v2=n,this.v3=s}getPoint(e,t=new Me){let n=t,s=this.v0,r=this.v1,a=this.v2,o=this.v3;return n.set(qs(e,s.x,r.x,a.x,o.x),qs(e,s.y,r.y,a.y,o.y)),n}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this.v3.copy(e.v3),this}toJSON(){let e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e.v3=this.v3.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this.v3.fromArray(e.v3),this}},Ka=class extends gn{constructor(e=new B,t=new B,n=new B,s=new B){super(),this.isCubicBezierCurve3=!0,this.type="CubicBezierCurve3",this.v0=e,this.v1=t,this.v2=n,this.v3=s}getPoint(e,t=new B){let n=t,s=this.v0,r=this.v1,a=this.v2,o=this.v3;return n.set(qs(e,s.x,r.x,a.x,o.x),qs(e,s.y,r.y,a.y,o.y),qs(e,s.z,r.z,a.z,o.z)),n}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this.v3.copy(e.v3),this}toJSON(){let e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e.v3=this.v3.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this.v3.fromArray(e.v3),this}},fr=class extends gn{constructor(e=new Me,t=new Me){super(),this.isLineCurve=!0,this.type="LineCurve",this.v1=e,this.v2=t}getPoint(e,t=new Me){let n=t;return e===1?n.copy(this.v2):(n.copy(this.v2).sub(this.v1),n.multiplyScalar(e).add(this.v1)),n}getPointAt(e,t){return this.getPoint(e,t)}getTangent(e,t=new Me){return t.subVectors(this.v2,this.v1).normalize()}getTangentAt(e,t){return this.getTangent(e,t)}copy(e){return super.copy(e),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){let e=super.toJSON();return e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}},ja=class extends gn{constructor(e=new B,t=new B){super(),this.isLineCurve3=!0,this.type="LineCurve3",this.v1=e,this.v2=t}getPoint(e,t=new B){let n=t;return e===1?n.copy(this.v2):(n.copy(this.v2).sub(this.v1),n.multiplyScalar(e).add(this.v1)),n}getPointAt(e,t){return this.getPoint(e,t)}getTangent(e,t=new B){return t.subVectors(this.v2,this.v1).normalize()}getTangentAt(e,t){return this.getTangent(e,t)}copy(e){return super.copy(e),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){let e=super.toJSON();return e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}},pr=class extends gn{constructor(e=new Me,t=new Me,n=new Me){super(),this.isQuadraticBezierCurve=!0,this.type="QuadraticBezierCurve",this.v0=e,this.v1=t,this.v2=n}getPoint(e,t=new Me){let n=t,s=this.v0,r=this.v1,a=this.v2;return n.set(Xs(e,s.x,r.x,a.x),Xs(e,s.y,r.y,a.y)),n}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){let e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}},Qa=class extends gn{constructor(e=new B,t=new B,n=new B){super(),this.isQuadraticBezierCurve3=!0,this.type="QuadraticBezierCurve3",this.v0=e,this.v1=t,this.v2=n}getPoint(e,t=new B){let n=t,s=this.v0,r=this.v1,a=this.v2;return n.set(Xs(e,s.x,r.x,a.x),Xs(e,s.y,r.y,a.y),Xs(e,s.z,r.z,a.z)),n}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){let e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}},mr=class extends gn{constructor(e=[]){super(),this.isSplineCurve=!0,this.type="SplineCurve",this.points=e}getPoint(e,t=new Me){let n=t,s=this.points,r=(s.length-1)*e,a=Math.floor(r),o=r-a,c=s[a===0?a:a-1],l=s[a],h=s[a>s.length-2?s.length-1:a+1],f=s[a>s.length-3?s.length-1:a+2];return n.set(vu(o,c.x,l.x,h.x,f.x),vu(o,c.y,l.y,h.y,f.y)),n}copy(e){super.copy(e),this.points=[];for(let t=0,n=e.points.length;t<n;t++){let s=e.points[t];this.points.push(s.clone())}return this}toJSON(){let e=super.toJSON();e.points=[];for(let t=0,n=this.points.length;t<n;t++){let s=this.points[t];e.points.push(s.toArray())}return e}fromJSON(e){super.fromJSON(e),this.points=[];for(let t=0,n=e.points.length;t<n;t++){let s=e.points[t];this.points.push(new Me().fromArray(s))}return this}},ic=Object.freeze({__proto__:null,ArcCurve:Ja,CatmullRomCurve3:$a,CubicBezierCurve:dr,CubicBezierCurve3:Ka,EllipseCurve:ys,LineCurve:fr,LineCurve3:ja,QuadraticBezierCurve:pr,QuadraticBezierCurve3:Qa,SplineCurve:mr}),eo=class extends gn{constructor(){super(),this.type="CurvePath",this.curves=[],this.autoClose=!1,this.cacheLengths=null}add(e){this.curves.push(e)}closePath(){let e=this.curves[0].getPoint(0),t=this.curves[this.curves.length-1].getPoint(1);if(!e.equals(t)){let n=e.isVector2===!0?"LineCurve":"LineCurve3";this.curves.push(new ic[n](t,e))}return this}getPoint(e,t){let n=e*this.getLength(),s=this.getCurveLengths(),r=0;for(;r<s.length;){if(s[r]>=n){let a=s[r]-n,o=this.curves[r],c=o.getLength(),l=c===0?0:1-a/c;return o.getPointAt(l,t)}r++}return null}getLength(){let e=this.getCurveLengths();return e[e.length-1]}updateArcLengths(){this.needsUpdate=!0,this.cacheLengths=null,this.getCurveLengths()}getCurveLengths(){if(this.cacheLengths&&this.cacheLengths.length===this.curves.length)return this.cacheLengths;let e=[],t=0;for(let n=0,s=this.curves.length;n<s;n++)t+=this.curves[n].getLength(),e.push(t);return this.cacheLengths=e,e}getSpacedPoints(e=40){let t=[];for(let n=0;n<=e;n++)t.push(this.getPoint(n/e));return this.autoClose&&t.push(t[0]),t}getPoints(e=12){let t=[],n;for(let s=0,r=this.curves;s<r.length;s++){let a=r[s],o=a.isEllipseCurve?e*2:a.isLineCurve||a.isLineCurve3?1:a.isSplineCurve?e*a.points.length:e,c=a.getPoints(o);for(let l=0;l<c.length;l++){let h=c[l];n&&n.equals(h)||(t.push(h),n=h)}}return this.autoClose&&t.length>1&&!t[t.length-1].equals(t[0])&&t.push(t[0]),t}copy(e){super.copy(e),this.curves=[];for(let t=0,n=e.curves.length;t<n;t++){let s=e.curves[t];this.curves.push(s.clone())}return this.autoClose=e.autoClose,this.cacheLengths=null,this}toJSON(){let e=super.toJSON();e.autoClose=this.autoClose,e.curves=[];for(let t=0,n=this.curves.length;t<n;t++){let s=this.curves[t];e.curves.push(s.toJSON())}return e}fromJSON(e){super.fromJSON(e),this.autoClose=e.autoClose,this.curves=[];for(let t=0,n=e.curves.length;t<n;t++){let s=e.curves[t];this.curves.push(new ic[s.type]().fromJSON(s))}return this.cacheLengths=null,this}},gr=class extends eo{constructor(e){super(),this.type="Path",this.currentPoint=new Me,e&&this.setFromPoints(e)}setFromPoints(e){this.moveTo(e[0].x,e[0].y);for(let t=1,n=e.length;t<n;t++)this.lineTo(e[t].x,e[t].y);return this}moveTo(e,t){return this.currentPoint.set(e,t),this}lineTo(e,t){let n=new fr(this.currentPoint.clone(),new Me(e,t));return this.curves.push(n),this.currentPoint.set(e,t),this}quadraticCurveTo(e,t,n,s){let r=new pr(this.currentPoint.clone(),new Me(e,t),new Me(n,s));return this.curves.push(r),this.currentPoint.set(n,s),this}bezierCurveTo(e,t,n,s,r,a){let o=new dr(this.currentPoint.clone(),new Me(e,t),new Me(n,s),new Me(r,a));return this.curves.push(o),this.currentPoint.set(r,a),this}splineThru(e){let t=[this.currentPoint.clone()].concat(e),n=new mr(t);return this.curves.push(n),this.currentPoint.copy(e[e.length-1]),this}arc(e,t,n,s,r,a){let o=this.currentPoint.x,c=this.currentPoint.y;return this.absarc(e+o,t+c,n,s,r,a),this}absarc(e,t,n,s,r,a){return this.absellipse(e,t,n,n,s,r,a),this}ellipse(e,t,n,s,r,a,o,c){let l=this.currentPoint.x,h=this.currentPoint.y;return this.absellipse(e+l,t+h,n,s,r,a,o,c),this}absellipse(e,t,n,s,r,a,o,c){let l=new ys(e,t,n,s,r,a,o,c);if(this.curves.length>0){let f=l.getPoint(0);f.equals(this.currentPoint)||this.lineTo(f.x,f.y)}this.curves.push(l);let h=l.getPoint(1);return this.currentPoint.copy(h),this}copy(e){return super.copy(e),this.currentPoint.copy(e.currentPoint),this}toJSON(){let e=super.toJSON();return e.currentPoint=this.currentPoint.toArray(),e}fromJSON(e){return super.fromJSON(e),this.currentPoint.fromArray(e.currentPoint),this}},Ms=class extends gr{constructor(e){super(e),this.uuid=_i(),this.type="Shape",this.holes=[]}getPointsHoles(e){let t=[];for(let n=0,s=this.holes.length;n<s;n++)t[n]=this.holes[n].getPoints(e);return t}extractPoints(e){return{shape:this.getPoints(e),holes:this.getPointsHoles(e)}}copy(e){super.copy(e),this.holes=[];for(let t=0,n=e.holes.length;t<n;t++){let s=e.holes[t];this.holes.push(s.clone())}return this}toJSON(){let e=super.toJSON();e.uuid=this.uuid,e.holes=[];for(let t=0,n=this.holes.length;t<n;t++){let s=this.holes[t];e.holes.push(s.toJSON())}return e}fromJSON(e){super.fromJSON(e),this.uuid=e.uuid,this.holes=[];for(let t=0,n=e.holes.length;t<n;t++){let s=e.holes[t];this.holes.push(new gr().fromJSON(s))}return this}};function Pp(i,e,t=2){let n=e&&e.length,s=n?e[0]*t:i.length,r=gd(i,0,s,t,!0),a=[];if(!r||r.next===r.prev)return a;let o,c,l;if(n&&(r=Fp(i,e,r,t)),i.length>80*t){o=i[0],c=i[1];let h=o,f=c;for(let u=t;u<s;u+=t){let d=i[u],m=i[u+1];d<o&&(o=d),m<c&&(c=m),d>h&&(h=d),m>f&&(f=m)}l=Math.max(h-o,f-c),l=l!==0?32767/l:0}return xr(r,a,t,o,c,l,0),a}function gd(i,e,t,n,s){let r;if(s===Yp(i,e,t,n)>0)for(let a=e;a<t;a+=n)r=_u(a/n|0,i[a],i[a+1],r);else for(let a=t-n;a>=e;a-=n)r=_u(a/n|0,i[a],i[a+1],r);return r&&Ss(r,r.next)&&(vr(r),r=r.next),r}function Oi(i,e){if(!i)return i;e||(e=i);let t=i,n;do if(n=!1,!t.steiner&&(Ss(t,t.next)||It(t.prev,t,t.next)===0)){if(vr(t),t=e=t.prev,t===t.next)break;n=!0}else t=t.next;while(n||t!==e);return e}function xr(i,e,t,n,s,r,a){if(!i)return;!a&&r&&Gp(i,n,s,r);let o=i;for(;i.prev!==i.next;){let c=i.prev,l=i.next;if(r?Lp(i,n,s,r):Ip(i)){e.push(c.i,i.i,l.i),vr(i),i=l.next,o=l.next;continue}if(i=l,i===o){a?a===1?(i=Dp(Oi(i),e),xr(i,e,t,n,s,r,2)):a===2&&Up(i,e,t,n,s,r):xr(Oi(i),e,t,n,s,r,1);break}}}function Ip(i){let e=i.prev,t=i,n=i.next;if(It(e,t,n)>=0)return!1;let s=e.x,r=t.x,a=n.x,o=e.y,c=t.y,l=n.y,h=Math.min(s,r,a),f=Math.min(o,c,l),u=Math.max(s,r,a),d=Math.max(o,c,l),m=n.next;for(;m!==e;){if(m.x>=h&&m.x<=u&&m.y>=f&&m.y<=d&&Hs(s,o,r,c,a,l,m.x,m.y)&&It(m.prev,m,m.next)>=0)return!1;m=m.next}return!0}function Lp(i,e,t,n){let s=i.prev,r=i,a=i.next;if(It(s,r,a)>=0)return!1;let o=s.x,c=r.x,l=a.x,h=s.y,f=r.y,u=a.y,d=Math.min(o,c,l),m=Math.min(h,f,u),b=Math.max(o,c,l),p=Math.max(h,f,u),g=sc(d,m,e,t,n),w=sc(b,p,e,t,n),_=i.prevZ,y=i.nextZ;for(;_&&_.z>=g&&y&&y.z<=w;){if(_.x>=d&&_.x<=b&&_.y>=m&&_.y<=p&&_!==s&&_!==a&&Hs(o,h,c,f,l,u,_.x,_.y)&&It(_.prev,_,_.next)>=0||(_=_.prevZ,y.x>=d&&y.x<=b&&y.y>=m&&y.y<=p&&y!==s&&y!==a&&Hs(o,h,c,f,l,u,y.x,y.y)&&It(y.prev,y,y.next)>=0))return!1;y=y.nextZ}for(;_&&_.z>=g;){if(_.x>=d&&_.x<=b&&_.y>=m&&_.y<=p&&_!==s&&_!==a&&Hs(o,h,c,f,l,u,_.x,_.y)&&It(_.prev,_,_.next)>=0)return!1;_=_.prevZ}for(;y&&y.z<=w;){if(y.x>=d&&y.x<=b&&y.y>=m&&y.y<=p&&y!==s&&y!==a&&Hs(o,h,c,f,l,u,y.x,y.y)&&It(y.prev,y,y.next)>=0)return!1;y=y.nextZ}return!0}function Dp(i,e){let t=i;do{let n=t.prev,s=t.next.next;!Ss(n,s)&&bd(n,t,t.next,s)&&br(n,s)&&br(s,n)&&(e.push(n.i,t.i,s.i),vr(t),vr(t.next),t=i=s),t=t.next}while(t!==i);return Oi(t)}function Up(i,e,t,n,s,r){let a=i;do{let o=a.next.next;for(;o!==a.prev;){if(a.i!==o.i&&Wp(a,o)){let c=vd(a,o);a=Oi(a,a.next),c=Oi(c,c.next),xr(a,e,t,n,s,r,0),xr(c,e,t,n,s,r,0);return}o=o.next}a=a.next}while(a!==i)}function Fp(i,e,t,n){let s=[];for(let r=0,a=e.length;r<a;r++){let o=e[r]*n,c=r<a-1?e[r+1]*n:i.length,l=gd(i,o,c,n,!1);l===l.next&&(l.steiner=!0),s.push(Hp(l))}s.sort(Op);for(let r=0;r<s.length;r++)t=kp(s[r],t);return t}function Op(i,e){let t=i.x-e.x;if(t===0&&(t=i.y-e.y,t===0)){let n=(i.next.y-i.y)/(i.next.x-i.x),s=(e.next.y-e.y)/(e.next.x-e.x);t=n-s}return t}function kp(i,e){let t=Bp(i,e);if(!t)return e;let n=vd(t,i);return Oi(n,n.next),Oi(t,t.next)}function Bp(i,e){let t=e,n=i.x,s=i.y,r=-1/0,a;if(Ss(i,t))return t;do{if(Ss(i,t.next))return t.next;if(s<=t.y&&s>=t.next.y&&t.next.y!==t.y){let f=t.x+(s-t.y)*(t.next.x-t.x)/(t.next.y-t.y);if(f<=n&&f>r&&(r=f,a=t.x<t.next.x?t:t.next,f===n))return a}t=t.next}while(t!==e);if(!a)return null;let o=a,c=a.x,l=a.y,h=1/0;t=a;do{if(n>=t.x&&t.x>=c&&n!==t.x&&xd(s<l?n:r,s,c,l,s<l?r:n,s,t.x,t.y)){let f=Math.abs(s-t.y)/(n-t.x);br(t,i)&&(f<h||f===h&&(t.x>a.x||t.x===a.x&&zp(a,t)))&&(a=t,h=f)}t=t.next}while(t!==o);return a}function zp(i,e){return It(i.prev,i,e.prev)<0&&It(e.next,i,i.next)<0}function Gp(i,e,t,n){let s=i;do s.z===0&&(s.z=sc(s.x,s.y,e,t,n)),s.prevZ=s.prev,s.nextZ=s.next,s=s.next;while(s!==i);s.prevZ.nextZ=null,s.prevZ=null,Vp(s)}function Vp(i){let e,t=1;do{let n=i,s;i=null;let r=null;for(e=0;n;){e++;let a=n,o=0;for(let l=0;l<t&&(o++,a=a.nextZ,!!a);l++);let c=t;for(;o>0||c>0&&a;)o!==0&&(c===0||!a||n.z<=a.z)?(s=n,n=n.nextZ,o--):(s=a,a=a.nextZ,c--),r?r.nextZ=s:i=s,s.prevZ=r,r=s;n=a}r.nextZ=null,t*=2}while(e>1);return i}function sc(i,e,t,n,s){return i=(i-t)*s|0,e=(e-n)*s|0,i=(i|i<<8)&16711935,i=(i|i<<4)&252645135,i=(i|i<<2)&858993459,i=(i|i<<1)&1431655765,e=(e|e<<8)&16711935,e=(e|e<<4)&252645135,e=(e|e<<2)&858993459,e=(e|e<<1)&1431655765,i|e<<1}function Hp(i){let e=i,t=i;do(e.x<t.x||e.x===t.x&&e.y<t.y)&&(t=e),e=e.next;while(e!==i);return t}function xd(i,e,t,n,s,r,a,o){return(s-a)*(e-o)>=(i-a)*(r-o)&&(i-a)*(n-o)>=(t-a)*(e-o)&&(t-a)*(r-o)>=(s-a)*(n-o)}function Hs(i,e,t,n,s,r,a,o){return!(i===a&&e===o)&&xd(i,e,t,n,s,r,a,o)}function Wp(i,e){return i.next.i!==e.i&&i.prev.i!==e.i&&!Xp(i,e)&&(br(i,e)&&br(e,i)&&qp(i,e)&&(It(i.prev,i,e.prev)||It(i,e.prev,e))||Ss(i,e)&&It(i.prev,i,i.next)>0&&It(e.prev,e,e.next)>0)}function It(i,e,t){return(e.y-i.y)*(t.x-e.x)-(e.x-i.x)*(t.y-e.y)}function Ss(i,e){return i.x===e.x&&i.y===e.y}function bd(i,e,t,n){let s=Ma(It(i,e,t)),r=Ma(It(i,e,n)),a=Ma(It(t,n,i)),o=Ma(It(t,n,e));return!!(s!==r&&a!==o||s===0&&ya(i,t,e)||r===0&&ya(i,n,e)||a===0&&ya(t,i,n)||o===0&&ya(t,e,n))}function ya(i,e,t){return e.x<=Math.max(i.x,t.x)&&e.x>=Math.min(i.x,t.x)&&e.y<=Math.max(i.y,t.y)&&e.y>=Math.min(i.y,t.y)}function Ma(i){return i>0?1:i<0?-1:0}function Xp(i,e){let t=i;do{if(t.i!==i.i&&t.next.i!==i.i&&t.i!==e.i&&t.next.i!==e.i&&bd(t,t.next,i,e))return!0;t=t.next}while(t!==i);return!1}function br(i,e){return It(i.prev,i,i.next)<0?It(i,e,i.next)>=0&&It(i,i.prev,e)>=0:It(i,e,i.prev)<0||It(i,i.next,e)<0}function qp(i,e){let t=i,n=!1,s=(i.x+e.x)/2,r=(i.y+e.y)/2;do t.y>r!=t.next.y>r&&t.next.y!==t.y&&s<(t.next.x-t.x)*(r-t.y)/(t.next.y-t.y)+t.x&&(n=!n),t=t.next;while(t!==i);return n}function vd(i,e){let t=rc(i.i,i.x,i.y),n=rc(e.i,e.x,e.y),s=i.next,r=e.prev;return i.next=e,e.prev=i,t.next=s,s.prev=t,n.next=t,t.prev=n,r.next=n,n.prev=r,n}function _u(i,e,t,n){let s=rc(i,e,t);return n?(s.next=n.next,s.prev=n,n.next.prev=s,n.next=s):(s.prev=s,s.next=s),s}function vr(i){i.next.prev=i.prev,i.prev.next=i.next,i.prevZ&&(i.prevZ.nextZ=i.nextZ),i.nextZ&&(i.nextZ.prevZ=i.prevZ)}function rc(i,e,t){return{i,x:e,y:t,prev:null,next:null,z:0,prevZ:null,nextZ:null,steiner:!1}}function Yp(i,e,t,n){let s=0;for(let r=e,a=t-n;r<t;r+=n)s+=(i[a]-i[r])*(i[r+1]+i[a+1]),a=r;return s}var ac=class{static triangulate(e,t,n=2){return Pp(e,t,n)}},Di=class i{static area(e){let t=e.length,n=0;for(let s=t-1,r=0;r<t;s=r++)n+=e[s].x*e[r].y-e[r].x*e[s].y;return n*.5}static isClockWise(e){return i.area(e)<0}static triangulateShape(e,t){let n=[],s=[],r=[];yu(e),Mu(n,e);let a=e.length;t.forEach(yu);for(let c=0;c<t.length;c++)s.push(a),a+=t[c].length,Mu(n,t[c]);let o=ac.triangulate(n,s);for(let c=0;c<o.length;c+=3)r.push(o.slice(c,c+3));return r}};function yu(i){let e=i.length;e>2&&i[e-1].equals(i[0])&&i.pop()}function Mu(i,e){for(let t=0;t<e.length;t++)i.push(e[t].x),i.push(e[t].y)}var _r=class i extends mn{constructor(e=new Ms([new Me(.5,.5),new Me(-.5,.5),new Me(-.5,-.5),new Me(.5,-.5)]),t={}){super(),this.type="ExtrudeGeometry",this.parameters={shapes:e,options:t},e=Array.isArray(e)?e:[e];let n=this,s=[],r=[];for(let o=0,c=e.length;o<c;o++){let l=e[o];a(l)}this.setAttribute("position",new Ft(s,3)),this.setAttribute("uv",new Ft(r,2)),this.computeVertexNormals();function a(o){let c=[],l=t.curveSegments!==void 0?t.curveSegments:12,h=t.steps!==void 0?t.steps:1,f=t.depth!==void 0?t.depth:1,u=t.bevelEnabled!==void 0?t.bevelEnabled:!0,d=t.bevelThickness!==void 0?t.bevelThickness:.2,m=t.bevelSize!==void 0?t.bevelSize:d-.1,b=t.bevelOffset!==void 0?t.bevelOffset:0,p=t.bevelSegments!==void 0?t.bevelSegments:3,g=t.extrudePath,w=t.UVGenerator!==void 0?t.UVGenerator:Zp,_,y=!1,E,A,x,S;if(g){_=g.getSpacedPoints(h),y=!0,u=!1;let ae=g.isCatmullRomCurve3?g.closed:!1;E=g.computeFrenetFrames(h,ae),A=new B,x=new B,S=new B}u||(p=0,d=0,m=0,b=0);let C=o.extractPoints(l),R=C.shape,N=C.holes;if(!Di.isClockWise(R)){R=R.reverse();for(let ae=0,ge=N.length;ae<ge;ae++){let xe=N[ae];Di.isClockWise(xe)&&(N[ae]=xe.reverse())}}function z(ae){let xe=10000000000000001e-36,Pe=ae[0];for(let k=1;k<=ae.length;k++){let ie=k%ae.length,le=ae[ie],Oe=le.x-Pe.x,Je=le.y-Pe.y,Ie=Oe*Oe+Je*Je,U=Math.max(Math.abs(le.x),Math.abs(le.y),Math.abs(Pe.x),Math.abs(Pe.y)),_t=xe*U*U;if(Ie<=_t){ae.splice(ie,1),k--;continue}Pe=le}}z(R),N.forEach(z);let P=N.length,G=R;for(let ae=0;ae<P;ae++){let ge=N[ae];R=R.concat(ge)}function J(ae,ge,xe){return ge||Ye("ExtrudeGeometry: vec does not exist"),ae.clone().addScaledVector(ge,xe)}let D=R.length;function K(ae,ge,xe){let Pe,k,ie,le=ae.x-ge.x,Oe=ae.y-ge.y,Je=xe.x-ae.x,Ie=xe.y-ae.y,U=le*le+Oe*Oe,_t=le*Ie-Oe*Je;if(Math.abs(_t)>Number.EPSILON){let $e=Math.sqrt(U),gt=Math.sqrt(Je*Je+Ie*Ie),_e=ge.x-Oe/$e,pt=ge.y+le/$e,He=xe.x-Ie/gt,qe=xe.y+Je/gt,T=((He-_e)*Ie-(qe-pt)*Je)/(le*Ie-Oe*Je);Pe=_e+le*T-ae.x,k=pt+Oe*T-ae.y;let v=Pe*Pe+k*k;if(v<=2)return new Me(Pe,k);ie=Math.sqrt(v/2)}else{let $e=!1;le>Number.EPSILON?Je>Number.EPSILON&&($e=!0):le<-Number.EPSILON?Je<-Number.EPSILON&&($e=!0):Math.sign(Oe)===Math.sign(Ie)&&($e=!0),$e?(Pe=-Oe,k=le,ie=Math.sqrt(U)):(Pe=le,k=Oe,ie=Math.sqrt(U/2))}return new Me(Pe/ie,k/ie)}let q=[];for(let ae=0,ge=G.length,xe=ge-1,Pe=ae+1;ae<ge;ae++,xe++,Pe++)xe===ge&&(xe=0),Pe===ge&&(Pe=0),q[ae]=K(G[ae],G[xe],G[Pe]);let j=[],se,oe=q.concat();for(let ae=0,ge=P;ae<ge;ae++){let xe=N[ae];se=[];for(let Pe=0,k=xe.length,ie=k-1,le=Pe+1;Pe<k;Pe++,ie++,le++)ie===k&&(ie=0),le===k&&(le=0),se[Pe]=K(xe[Pe],xe[ie],xe[le]);j.push(se),oe=oe.concat(se)}let de;if(p===0)de=Di.triangulateShape(G,N);else{let ae=[],ge=[];for(let xe=0;xe<p;xe++){let Pe=xe/p,k=d*Math.cos(Pe*Math.PI/2),ie=m*Math.sin(Pe*Math.PI/2)+b;for(let le=0,Oe=G.length;le<Oe;le++){let Je=J(G[le],q[le],ie);Be(Je.x,Je.y,-k),Pe===0&&ae.push(Je)}for(let le=0,Oe=P;le<Oe;le++){let Je=N[le];se=j[le];let Ie=[];for(let U=0,_t=Je.length;U<_t;U++){let $e=J(Je[U],se[U],ie);Be($e.x,$e.y,-k),Pe===0&&Ie.push($e)}Pe===0&&ge.push(Ie)}}de=Di.triangulateShape(ae,ge)}let H=de.length,he=m+b;for(let ae=0;ae<D;ae++){let ge=u?J(R[ae],oe[ae],he):R[ae];y?(x.copy(E.normals[0]).multiplyScalar(ge.x),A.copy(E.binormals[0]).multiplyScalar(ge.y),S.copy(_[0]).add(x).add(A),Be(S.x,S.y,S.z)):Be(ge.x,ge.y,0)}for(let ae=1;ae<=h;ae++)for(let ge=0;ge<D;ge++){let xe=u?J(R[ge],oe[ge],he):R[ge];y?(x.copy(E.normals[ae]).multiplyScalar(xe.x),A.copy(E.binormals[ae]).multiplyScalar(xe.y),S.copy(_[ae]).add(x).add(A),Be(S.x,S.y,S.z)):Be(xe.x,xe.y,f/h*ae)}for(let ae=p-1;ae>=0;ae--){let ge=ae/p,xe=d*Math.cos(ge*Math.PI/2),Pe=m*Math.sin(ge*Math.PI/2)+b;for(let k=0,ie=G.length;k<ie;k++){let le=J(G[k],q[k],Pe);Be(le.x,le.y,f+xe)}for(let k=0,ie=N.length;k<ie;k++){let le=N[k];se=j[k];for(let Oe=0,Je=le.length;Oe<Je;Oe++){let Ie=J(le[Oe],se[Oe],Pe);y?Be(Ie.x,Ie.y+_[h-1].y,_[h-1].x+xe):Be(Ie.x,Ie.y,f+xe)}}}ve(),Ge();function ve(){let ae=s.length/3;if(u){let ge=0,xe=D*ge;for(let Pe=0;Pe<H;Pe++){let k=de[Pe];vt(k[2]+xe,k[1]+xe,k[0]+xe)}ge=h+p*2,xe=D*ge;for(let Pe=0;Pe<H;Pe++){let k=de[Pe];vt(k[0]+xe,k[1]+xe,k[2]+xe)}}else{for(let ge=0;ge<H;ge++){let xe=de[ge];vt(xe[2],xe[1],xe[0])}for(let ge=0;ge<H;ge++){let xe=de[ge];vt(xe[0]+D*h,xe[1]+D*h,xe[2]+D*h)}}n.addGroup(ae,s.length/3-ae,0)}function Ge(){let ae=s.length/3,ge=0;Te(G,ge),ge+=G.length;for(let xe=0,Pe=N.length;xe<Pe;xe++){let k=N[xe];Te(k,ge),ge+=k.length}n.addGroup(ae,s.length/3-ae,1)}function Te(ae,ge){let xe=ae.length;for(;--xe>=0;){let Pe=xe,k=xe-1;k<0&&(k=ae.length-1);for(let ie=0,le=h+p*2;ie<le;ie++){let Oe=D*ie,Je=D*(ie+1),Ie=ge+Pe+Oe,U=ge+k+Oe,_t=ge+k+Je,$e=ge+Pe+Je;Ve(Ie,U,_t,$e)}}}function Be(ae,ge,xe){c.push(ae),c.push(ge),c.push(xe)}function vt(ae,ge,xe){tt(ae),tt(ge),tt(xe);let Pe=s.length/3,k=w.generateTopUV(n,s,Pe-3,Pe-2,Pe-1);nt(k[0]),nt(k[1]),nt(k[2])}function Ve(ae,ge,xe,Pe){tt(ae),tt(ge),tt(Pe),tt(ge),tt(xe),tt(Pe);let k=s.length/3,ie=w.generateSideWallUV(n,s,k-6,k-3,k-2,k-1);nt(ie[0]),nt(ie[1]),nt(ie[3]),nt(ie[1]),nt(ie[2]),nt(ie[3])}function tt(ae){s.push(c[ae*3+0]),s.push(c[ae*3+1]),s.push(c[ae*3+2])}function nt(ae){r.push(ae.x),r.push(ae.y)}}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}toJSON(){let e=super.toJSON(),t=this.parameters.shapes,n=this.parameters.options;return Jp(t,n,e)}static fromJSON(e,t){let n=[];for(let r=0,a=e.shapes.length;r<a;r++){let o=t[e.shapes[r]];n.push(o)}let s=e.options.extrudePath;return s!==void 0&&(e.options.extrudePath=new ic[s.type]().fromJSON(s)),new i(n,e.options)}},Zp={generateTopUV:function(i,e,t,n,s){let r=e[t*3],a=e[t*3+1],o=e[n*3],c=e[n*3+1],l=e[s*3],h=e[s*3+1];return[new Me(r,a),new Me(o,c),new Me(l,h)]},generateSideWallUV:function(i,e,t,n,s,r){let a=e[t*3],o=e[t*3+1],c=e[t*3+2],l=e[n*3],h=e[n*3+1],f=e[n*3+2],u=e[s*3],d=e[s*3+1],m=e[s*3+2],b=e[r*3],p=e[r*3+1],g=e[r*3+2];return Math.abs(o-h)<Math.abs(a-l)?[new Me(a,1-c),new Me(l,1-f),new Me(u,1-m),new Me(b,1-g)]:[new Me(o,1-c),new Me(h,1-f),new Me(d,1-m),new Me(p,1-g)]}};function Jp(i,e,t){if(t.shapes=[],Array.isArray(i))for(let n=0,s=i.length;n<s;n++){let r=i[n];t.shapes.push(r.uuid)}else t.shapes.push(i.uuid);return t.options=Object.assign({},e),e.extrudePath!==void 0&&(t.options.extrudePath=e.extrudePath.toJSON()),t}var ki=class i extends mn{constructor(e=1,t=1,n=1,s=1){super(),this.type="PlaneGeometry",this.parameters={width:e,height:t,widthSegments:n,heightSegments:s};let r=e/2,a=t/2,o=Math.floor(n),c=Math.floor(s),l=o+1,h=c+1,f=e/o,u=t/c,d=[],m=[],b=[],p=[];for(let g=0;g<h;g++){let w=g*u-a;for(let _=0;_<l;_++){let y=_*f-r;m.push(y,-w,0),b.push(0,0,1),p.push(_/o),p.push(1-g/c)}}for(let g=0;g<c;g++)for(let w=0;w<o;w++){let _=w+l*g,y=w+l*(g+1),E=w+1+l*(g+1),A=w+1+l*g;d.push(_,y,A),d.push(y,E,A)}this.setIndex(d),this.setAttribute("position",new Ft(m,3)),this.setAttribute("normal",new Ft(b,3)),this.setAttribute("uv",new Ft(p,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new i(e.width,e.height,e.widthSegments,e.heightSegments)}};var yr=class extends Tn{constructor(e){super(),this.isShadowMaterial=!0,this.type="ShadowMaterial",this.color=new st(0),this.transparent=!0,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.fog=e.fog,this}};function Hi(i){let e={};for(let t in i){e[t]={};for(let n in i[t]){let s=i[t][n];if(Su(s))s.isRenderTargetTexture?(Xe("UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms()."),e[t][n]=null):e[t][n]=s.clone();else if(Array.isArray(s))if(Su(s[0])){let r=[];for(let a=0,o=s.length;a<o;a++)r[a]=s[a].clone();e[t][n]=r}else e[t][n]=s.slice();else e[t][n]=s}}return e}function jt(i){let e={};for(let t=0;t<i.length;t++){let n=Hi(i[t]);for(let s in n)e[s]=n[s]}return e}function Su(i){return i&&(i.isColor||i.isMatrix3||i.isMatrix4||i.isVector2||i.isVector3||i.isVector4||i.isTexture||i.isQuaternion)}function $p(i){let e=[];for(let t=0;t<i.length;t++)e.push(i[t].clone());return e}function kc(i){let e=i.getRenderTarget();return e===null?i.outputColorSpace:e.isXRRenderTarget===!0?e.texture.colorSpace:ht.workingColorSpace}var _d={clone:Hi,merge:jt},Kp=`void main() {
	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}`,jp=`void main() {
	gl_FragColor = vec4( 1.0, 0.0, 0.0, 1.0 );
}`,Bn=class extends Tn{constructor(e){super(),this.isShaderMaterial=!0,this.type="ShaderMaterial",this.defines={},this.uniforms={},this.uniformsGroups=[],this.vertexShader=Kp,this.fragmentShader=jp,this.linewidth=1,this.wireframe=!1,this.wireframeLinewidth=1,this.fog=!1,this.lights=!1,this.clipping=!1,this.forceSinglePass=!0,this.extensions={clipCullDistance:!1,multiDraw:!1},this.defaultAttributeValues={color:[1,1,1],uv:[0,0],uv1:[0,0]},this.index0AttributeName=void 0,this.uniformsNeedUpdate=!1,this.glslVersion=null,e!==void 0&&this.setValues(e)}copy(e){return super.copy(e),this.fragmentShader=e.fragmentShader,this.vertexShader=e.vertexShader,this.uniforms=Hi(e.uniforms),this.uniformsGroups=$p(e.uniformsGroups),this.defines=Object.assign({},e.defines),this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.fog=e.fog,this.lights=e.lights,this.clipping=e.clipping,this.extensions=Object.assign({},e.extensions),this.glslVersion=e.glslVersion,this.defaultAttributeValues=Object.assign({},e.defaultAttributeValues),this.index0AttributeName=e.index0AttributeName,this.uniformsNeedUpdate=e.uniformsNeedUpdate,this}toJSON(e){let t=super.toJSON(e);t.glslVersion=this.glslVersion,t.uniforms={};for(let s in this.uniforms){let a=this.uniforms[s].value;a&&a.isTexture?t.uniforms[s]={type:"t",value:a.toJSON(e).uuid}:a&&a.isColor?t.uniforms[s]={type:"c",value:a.getHex()}:a&&a.isVector2?t.uniforms[s]={type:"v2",value:a.toArray()}:a&&a.isVector3?t.uniforms[s]={type:"v3",value:a.toArray()}:a&&a.isVector4?t.uniforms[s]={type:"v4",value:a.toArray()}:a&&a.isMatrix3?t.uniforms[s]={type:"m3",value:a.toArray()}:a&&a.isMatrix4?t.uniforms[s]={type:"m4",value:a.toArray()}:t.uniforms[s]={value:a}}Object.keys(this.defines).length>0&&(t.defines=this.defines),t.vertexShader=this.vertexShader,t.fragmentShader=this.fragmentShader,t.lights=this.lights,t.clipping=this.clipping;let n={};for(let s in this.extensions)this.extensions[s]===!0&&(n[s]=!0);return Object.keys(n).length>0&&(t.extensions=n),t}fromJSON(e,t){if(super.fromJSON(e,t),e.uniforms!==void 0)for(let n in e.uniforms){let s=e.uniforms[n];switch(this.uniforms[n]={},s.type){case"t":this.uniforms[n].value=t[s.value]||null;break;case"c":this.uniforms[n].value=new st().setHex(s.value);break;case"v2":this.uniforms[n].value=new Me().fromArray(s.value);break;case"v3":this.uniforms[n].value=new B().fromArray(s.value);break;case"v4":this.uniforms[n].value=new Ct().fromArray(s.value);break;case"m3":this.uniforms[n].value=new je().fromArray(s.value);break;case"m4":this.uniforms[n].value=new St().fromArray(s.value);break;default:this.uniforms[n].value=s.value}}if(e.defines!==void 0&&(this.defines=e.defines),e.vertexShader!==void 0&&(this.vertexShader=e.vertexShader),e.fragmentShader!==void 0&&(this.fragmentShader=e.fragmentShader),e.glslVersion!==void 0&&(this.glslVersion=e.glslVersion),e.extensions!==void 0)for(let n in e.extensions)this.extensions[n]=e.extensions[n];return e.lights!==void 0&&(this.lights=e.lights),e.clipping!==void 0&&(this.clipping=e.clipping),this}},to=class extends Bn{constructor(e){super(e),this.isRawShaderMaterial=!0,this.type="RawShaderMaterial"}},Mr=class extends Tn{constructor(e){super(),this.isMeshStandardMaterial=!0,this.type="MeshStandardMaterial",this.defines={STANDARD:""},this.color=new st(16777215),this.roughness=1,this.metalness=0,this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.emissive=new st(0),this.emissiveIntensity=1,this.emissiveMap=null,this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=il,this.normalScale=new Me(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.roughnessMap=null,this.metalnessMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new ei,this.envMapIntensity=1,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.flatShading=!1,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.defines={STANDARD:""},this.color.copy(e.color),this.roughness=e.roughness,this.metalness=e.metalness,this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.emissive.copy(e.emissive),this.emissiveMap=e.emissiveMap,this.emissiveIntensity=e.emissiveIntensity,this.bumpMap=e.bumpMap,this.bumpScale=e.bumpScale,this.normalMap=e.normalMap,this.normalMapType=e.normalMapType,this.normalScale.copy(e.normalScale),this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.roughnessMap=e.roughnessMap,this.metalnessMap=e.metalnessMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapRotation.copy(e.envMapRotation),this.envMapIntensity=e.envMapIntensity,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.flatShading=e.flatShading,this.fog=e.fog,this}};var no=class extends Tn{constructor(e){super(),this.isMeshDepthMaterial=!0,this.type="MeshDepthMaterial",this.depthPacking=Qu,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.wireframe=!1,this.wireframeLinewidth=1,this.setValues(e)}copy(e){return super.copy(e),this.depthPacking=e.depthPacking,this.map=e.map,this.alphaMap=e.alphaMap,this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this}},io=class extends Tn{constructor(e){super(),this.isMeshDistanceMaterial=!0,this.type="MeshDistanceMaterial",this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.setValues(e)}copy(e){return super.copy(e),this.map=e.map,this.alphaMap=e.alphaMap,this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this}};function cs(i,e){return!i||i.constructor===e?i:typeof e.BYTES_PER_ELEMENT=="number"?new e(i):Array.prototype.slice.call(i)}function Sa(i){return i!==void 0&&i.inTangents!==void 0&&i.outTangents!==void 0}var mi=class{constructor(e,t,n,s){this.parameterPositions=e,this._cachedIndex=0,this.resultBuffer=s!==void 0?s:new t.constructor(n),this.sampleValues=t,this.valueSize=n,this.settings=null,this.DefaultSettings_={}}evaluate(e){let t=this.parameterPositions,n=this._cachedIndex,s=t[n],r=t[n-1];n:{e:{let a;t:{i:if(!(e<s)){for(let o=n+2;;){if(s===void 0){if(e<r)break i;return n=t.length,this._cachedIndex=n,this.copySampleValue_(n-1)}if(n===o)break;if(r=s,s=t[++n],e<s)break e}a=t.length;break t}if(!(e>=r)){let o=t[1];e<o&&(n=2,r=o);for(let c=n-2;;){if(r===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(n===c)break;if(s=r,r=t[--n-1],e>=r)break e}a=n,n=0;break t}break n}for(;n<a;){let o=n+a>>>1;e<t[o]?a=o:n=o+1}if(s=t[n],r=t[n-1],r===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(s===void 0)return n=t.length,this._cachedIndex=n,this.copySampleValue_(n-1)}this._cachedIndex=n,this.intervalChanged_(n,r,s)}return this.interpolate_(n,r,e,s)}getSettings_(){return this.settings||this.DefaultSettings_}copySampleValue_(e){let t=this.resultBuffer,n=this.sampleValues,s=this.valueSize,r=e*s;for(let a=0;a!==s;++a)t[a]=n[r+a];return t}interpolate_(){throw new Error("THREE.Interpolant: Call to abstract method.")}intervalChanged_(){}},so=class extends mi{constructor(e,t,n,s){super(e,t,n,s),this._weightPrev=-0,this._offsetPrev=-0,this._weightNext=-0,this._offsetNext=-0,this.DefaultSettings_={endingStart:ec,endingEnd:ec}}intervalChanged_(e,t,n){let s=this.parameterPositions,r=e-2,a=e+1,o=s[r],c=s[a];if(o===void 0)switch(this.getSettings_().endingStart){case tc:r=e,o=2*t-n;break;case nc:r=s.length-2,o=t+s[r]-s[r+1];break;default:r=e,o=n}if(c===void 0)switch(this.getSettings_().endingEnd){case tc:a=e,c=2*n-t;break;case nc:a=1,c=n+s[1]-s[0];break;default:a=e-1,c=t}let l=(n-t)*.5,h=this.valueSize;this._weightPrev=l/(t-o),this._weightNext=l/(c-n),this._offsetPrev=r*h,this._offsetNext=a*h}interpolate_(e,t,n,s){let r=this.resultBuffer,a=this.sampleValues,o=this.valueSize,c=e*o,l=c-o,h=this._offsetPrev,f=this._offsetNext,u=this._weightPrev,d=this._weightNext,m=(n-t)/(s-t),b=m*m,p=b*m,g=-u*p+2*u*b-u*m,w=(1+u)*p+(-1.5-2*u)*b+(-.5+u)*m+1,_=(-1-d)*p+(1.5+d)*b+.5*m,y=d*p-d*b;for(let E=0;E!==o;++E)r[E]=g*a[h+E]+w*a[l+E]+_*a[c+E]+y*a[f+E];return r}},ro=class extends mi{constructor(e,t,n,s){super(e,t,n,s)}interpolate_(e,t,n,s){let r=this.resultBuffer,a=this.sampleValues,o=this.valueSize,c=e*o,l=c-o,h=(n-t)/(s-t),f=1-h;for(let u=0;u!==o;++u)r[u]=a[l+u]*f+a[c+u]*h;return r}},ao=class extends mi{constructor(e,t,n,s){super(e,t,n,s)}interpolate_(e){return this.copySampleValue_(e-1)}},oo=class extends mi{interpolate_(e,t,n,s){let r=this.resultBuffer,a=this.sampleValues,o=this.valueSize,c=e*o,l=c-o,h=this.inTangents,f=this.outTangents;if(!h||!f){let m=(n-t)/(s-t),b=1-m;for(let p=0;p!==o;++p)r[p]=a[l+p]*b+a[c+p]*m;return r}let u=o*2,d=e-1;for(let m=0;m!==o;++m){let b=a[l+m],p=a[c+m],g=d*u+m*2,w=f[g],_=f[g+1],y=e*u+m*2,E=h[y],A=h[y+1],x=em(n,t,w,E,s);r[m]=yd(x,b,_,A,p)}return r}};function yd(i,e,t,n,s){let r=1-i;return r*r*r*e+3*r*r*i*t+3*r*i*i*n+i*i*i*s}function Qp(i,e,t,n,s){let r=1-i;return 3*r*r*(t-e)+6*r*i*(n-t)+3*i*i*(s-n)}function em(i,e,t,n,s){let r=(i-e)/(s-e);for(let a=0;a<8;a++){let o=yd(r,e,t,n,s)-i;if(Math.abs(o)<1e-10)break;let c=Qp(r,e,t,n,s);if(Math.abs(c)<1e-10)break;r=Math.max(0,Math.min(1,r-o/c))}return r}var xn=class{constructor(e,t,n,s){if(e===void 0)throw new Error("THREE.KeyframeTrack: track name is undefined");if(t===void 0||t.length===0)throw new Error("THREE.KeyframeTrack: no keyframes in track named "+e);this.name=e,this.times=cs(t,this.TimeBufferType),this.values=cs(n,this.ValueBufferType),this.setInterpolation(s||this.DefaultInterpolation)}static toJSON(e){let t=e.constructor,n;if(t.toJSON!==this.toJSON)n=t.toJSON(e);else{n={name:e.name,times:cs(e.times,Array),values:cs(e.values,Array)};let s=e.getInterpolation();s!==e.DefaultInterpolation&&(n.interpolation=s),Sa(e.settings)&&(n.settings={inTangents:cs(e.settings.inTangents,Array),outTangents:cs(e.settings.outTangents,Array)})}return n.type=e.ValueTypeName,n}InterpolantFactoryMethodDiscrete(e){return new ao(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodLinear(e){return new ro(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodSmooth(e){return new so(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodBezier(e){let t=new oo(this.times,this.values,this.getValueSize(),e);return this.settings&&(t.inTangents=this.settings.inTangents,t.outTangents=this.settings.outTangents),t}setInterpolation(e){let t;switch(e){case Ys:t=this.InterpolantFactoryMethodDiscrete;break;case Oa:t=this.InterpolantFactoryMethodLinear;break;case Aa:t=this.InterpolantFactoryMethodSmooth;break;case Ql:t=this.InterpolantFactoryMethodBezier;break}if(t===void 0){let n="unsupported interpolation for "+this.ValueTypeName+" keyframe track named "+this.name;if(this.createInterpolant===void 0)if(e!==this.DefaultInterpolation)this.setInterpolation(this.DefaultInterpolation);else throw new Error(n);return Xe("KeyframeTrack:",n),this}return this.createInterpolant=t,this}getInterpolation(){switch(this.createInterpolant){case this.InterpolantFactoryMethodDiscrete:return Ys;case this.InterpolantFactoryMethodLinear:return Oa;case this.InterpolantFactoryMethodSmooth:return Aa;case this.InterpolantFactoryMethodBezier:return Ql}}getValueSize(){return this.values.length/this.times.length}shift(e){if(e!==0){let t=this.times;for(let n=0,s=t.length;n!==s;++n)t[n]+=e;Sa(this.settings)&&(wu(this.settings.inTangents,e),wu(this.settings.outTangents,e))}return this}scale(e){if(e!==1){let t=this.times;for(let n=0,s=t.length;n!==s;++n)t[n]*=e;Sa(this.settings)&&(Eu(this.settings.inTangents,e),Eu(this.settings.outTangents,e))}return this}trim(e,t){let n=this.times,s=n.length,r=0,a=s-1;for(;r!==s&&n[r]<e;)++r;for(;a!==-1&&n[a]>t;)--a;if(++a,r!==0||a!==s){r>=a&&(a=Math.max(a,1),r=a-1);let o=this.getValueSize();this.times=n.slice(r,a),this.values=this.values.slice(r*o,a*o)}return this}validate(){let e=!0,t=this.getValueSize();t-Math.floor(t)!==0&&(Ye("KeyframeTrack: Invalid value size in track.",this),e=!1);let n=this.times,s=this.values,r=n.length;r===0&&(Ye("KeyframeTrack: Track is empty.",this),e=!1);let a=null;for(let o=0;o!==r;o++){let c=n[o];if(typeof c=="number"&&isNaN(c)){Ye("KeyframeTrack: Time is not a valid number.",this,o,c),e=!1;break}if(a!==null&&a>c){Ye("KeyframeTrack: Out of order keys.",this,o,c,a),e=!1;break}a=c}if(s!==void 0&&sp(s))for(let o=0,c=s.length;o!==c;++o){let l=s[o];if(isNaN(l)){Ye("KeyframeTrack: Value is not a valid number.",this,o,l),e=!1;break}}return e}optimize(){let e=this.times.slice(),t=this.values.slice(),n=this.getValueSize(),s=this.getInterpolation()===Aa,r=e.length-1,a=1;for(let o=1;o<r;++o){let c=!1,l=e[o],h=e[o+1];if(l!==h&&(o!==1||l!==e[0]))if(s)c=!0;else{let f=o*n,u=f-n,d=f+n;for(let m=0;m!==n;++m){let b=t[f+m];if(b!==t[u+m]||b!==t[d+m]){c=!0;break}}}if(c){if(o!==a){e[a]=e[o];let f=o*n,u=a*n;for(let d=0;d!==n;++d)t[u+d]=t[f+d]}++a}}if(r>0){e[a]=e[r];for(let o=r*n,c=a*n,l=0;l!==n;++l)t[c+l]=t[o+l];++a}return a!==e.length?(this.times=e.slice(0,a),this.values=t.slice(0,a*n)):(this.times=e,this.values=t),this}clone(){let e=this.times.slice(),t=this.values.slice(),n=this.constructor,s=new n(this.name,e,t);return s.createInterpolant=this.createInterpolant,Sa(this.settings)&&(s.settings={inTangents:this.settings.inTangents.slice(),outTangents:this.settings.outTangents.slice()}),s}};function wu(i,e){for(let t=0,n=i.length;t!==n;t+=2)i[t]+=e}function Eu(i,e){for(let t=0,n=i.length;t!==n;t+=2)i[t]*=e}xn.prototype.ValueTypeName="";xn.prototype.TimeBufferType=Float32Array;xn.prototype.ValueBufferType=Float32Array;xn.prototype.DefaultInterpolation=Oa;var gi=class extends xn{constructor(e,t,n){super(e,t,n)}};gi.prototype.ValueTypeName="bool";gi.prototype.ValueBufferType=Array;gi.prototype.DefaultInterpolation=Ys;gi.prototype.InterpolantFactoryMethodLinear=void 0;gi.prototype.InterpolantFactoryMethodSmooth=void 0;var lo=class extends xn{constructor(e,t,n,s){super(e,t,n,s)}};lo.prototype.ValueTypeName="color";var co=class extends xn{constructor(e,t,n,s){super(e,t,n,s)}};co.prototype.ValueTypeName="number";var ho=class extends mi{constructor(e,t,n,s){super(e,t,n,s)}interpolate_(e,t,n,s){let r=this.resultBuffer,a=this.sampleValues,o=this.valueSize,c=(n-t)/(s-t),l=e*o;for(let h=l+o;l!==h;l+=4)kn.slerpFlat(r,0,a,l-o,a,l,c);return r}},Sr=class extends xn{constructor(e,t,n,s){super(e,t,n,s)}InterpolantFactoryMethodLinear(e){return new ho(this.times,this.values,this.getValueSize(),e)}};Sr.prototype.ValueTypeName="quaternion";Sr.prototype.InterpolantFactoryMethodSmooth=void 0;var xi=class extends xn{constructor(e,t,n){super(e,t,n)}};xi.prototype.ValueTypeName="string";xi.prototype.ValueBufferType=Array;xi.prototype.DefaultInterpolation=Ys;xi.prototype.InterpolantFactoryMethodLinear=void 0;xi.prototype.InterpolantFactoryMethodSmooth=void 0;var uo=class extends xn{constructor(e,t,n,s){super(e,t,n,s)}};uo.prototype.ValueTypeName="vector";var fo=class{constructor(e,t,n){let s=this,r=!1,a=0,o=0,c,l=[];this.onStart=void 0,this.onLoad=e,this.onProgress=t,this.onError=n,this._abortController=null,this.itemStart=function(h){o++,r===!1&&s.onStart!==void 0&&s.onStart(h,a,o),r=!0},this.itemEnd=function(h){a++,s.onProgress!==void 0&&s.onProgress(h,a,o),a===o&&(r=!1,s.onLoad!==void 0&&s.onLoad())},this.itemError=function(h){s.onError!==void 0&&s.onError(h)},this.resolveURL=function(h){return h=h.normalize("NFC"),c?c(h):h},this.setURLModifier=function(h){return c=h,this},this.addHandler=function(h,f){return l.push(h,f),this},this.removeHandler=function(h){let f=l.indexOf(h);return f!==-1&&l.splice(f,2),this},this.getHandler=function(h){for(let f=0,u=l.length;f<u;f+=2){let d=l[f],m=l[f+1];if(d.global&&(d.lastIndex=0),d.test(h))return m}return null},this.abort=function(){return this.abortController.abort(),this._abortController=null,this}}get abortController(){return this._abortController||(this._abortController=new AbortController),this._abortController}},Md=new fo,po=class{constructor(e){this.manager=e!==void 0?e:Md,this.crossOrigin="anonymous",this.withCredentials=!1,this.path="",this.resourcePath="",this.requestHeader={},this.priority="auto",this.cache="default",typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}load(){}loadAsync(e,t){let n=this;return new Promise(function(s,r){n.load(e,s,t,r)})}parse(){}setCrossOrigin(e){return this.crossOrigin=e,this}setWithCredentials(e){return this.withCredentials=e,this}setPath(e){return this.path=e,this}setResourcePath(e){return this.resourcePath=e,this}setRequestHeader(e){return this.requestHeader=e,this}setPriority(e){return this.priority=e,this}setCache(e){return this.cache=e,this}abort(){return this}};po.DEFAULT_MATERIAL_NAME="__DEFAULT";var wr=class extends Ht{static registerNode(e){this.prototype._lightNode=e}constructor(e,t=1){super(),this.isLight=!0,this.type="Light",this.color=new st(e),this.intensity=t}copy(e,t){return super.copy(e,t),this.color.copy(e.color),this.intensity=e.intensity,this}toJSON(e){let t=super.toJSON(e);return t.object.color=this.color.getHex(),t.object.intensity=this.intensity,t}},Er=class extends wr{constructor(e,t,n){super(e,n),this.isHemisphereLight=!0,this.type="HemisphereLight",this.position.copy(Ht.DEFAULT_UP),this.updateMatrix(),this.groundColor=new st(t)}copy(e,t){return super.copy(e,t),this.groundColor.copy(e.groundColor),this}toJSON(e){let t=super.toJSON(e);return t.object.groundColor=this.groundColor.getHex(),t}},jl=new St,Au=new B,Tu=new B,mo=class{constructor(e){this.camera=e,this.intensity=1,this.bias=0,this.biasNode=null,this.normalBias=0,this.radius=1,this.blurSamples=8,this.mapSize=new Me(512,512),this.mapType=cn,this.map=null,this.mapPass=null,this.matrix=new St,this.autoUpdate=!0,this.needsUpdate=!1,this._frustum=new pi,this._frameExtents=new Me(1,1),this._viewportCount=1,this._viewports=[new Ct(0,0,1,1)]}getViewportCount(){return this._viewportCount}getCamera(){return this.camera}getFrustum(){return this._frustum}updateMatrices(e){let t=this.camera;Au.setFromMatrixPosition(e.matrixWorld),t.position.copy(Au),Tu.setFromMatrixPosition(e.target.matrixWorld),t.lookAt(Tu),t.updateMatrixWorld(),this._updateMatrix(t,this.matrix,this._frustum)}_updateMatrix(e,t,n,s){jl.multiplyMatrices(e.projectionMatrix,e.matrixWorldInverse),n.setFromProjectionMatrix(jl,e.coordinateSystem,e.reversedDepth);let r=this._frameExtents,a=s?s.z/r.x:1,o=s?s.w/r.y:1,c=s?s.x/r.x:0,l=s?s.y/r.y:0;e.coordinateSystem===ps||e.reversedDepth?t.set(.5*a,0,0,.5*a+c,0,.5*o,0,.5*o+l,0,0,1,0,0,0,0,1):t.set(.5*a,0,0,.5*a+c,0,.5*o,0,.5*o+l,0,0,.5,.5,0,0,0,1),t.multiply(jl)}getViewport(e){return this._viewports[e]}getFrameExtents(){return this._frameExtents}dispose(){this.map&&this.map.dispose(),this.mapPass&&this.mapPass.dispose()}copy(e){return this.camera=e.camera.clone(),this.intensity=e.intensity,this.bias=e.bias,this.radius=e.radius,this.autoUpdate=e.autoUpdate,this.needsUpdate=e.needsUpdate,this.normalBias=e.normalBias,this.blurSamples=e.blurSamples,this.mapSize.copy(e.mapSize),this.mapType=e.mapType,this.biasNode=e.biasNode,this}clone(){return new this.constructor().copy(this)}toJSON(){let e={};return e.intensity=this.intensity,e.bias=this.bias,e.normalBias=this.normalBias,e.radius=this.radius,e.blurSamples=this.blurSamples,e.mapSize=this.mapSize.toArray(),e.mapType=this.mapType,e.camera=this.camera.toJSON(!1).object,delete e.camera.matrix,e}},wa=new B,Ea=new kn,Dn=new B,Ar=class extends Ht{constructor(){super(),this.isCamera=!0,this.type="Camera",this.matrixWorldInverse=new St,this.projectionMatrix=new St,this.projectionMatrixInverse=new St,this.coordinateSystem=vn,this._reversedDepth=!1}get reversedDepth(){return this._reversedDepth}copy(e,t){return super.copy(e,t),this.matrixWorldInverse.copy(e.matrixWorldInverse),this.projectionMatrix.copy(e.projectionMatrix),this.projectionMatrixInverse.copy(e.projectionMatrixInverse),this.coordinateSystem=e.coordinateSystem,this}getWorldDirection(e){return super.getWorldDirection(e).negate()}updateMatrixWorld(e){super.updateMatrixWorld(e),this.matrixWorld.decompose(wa,Ea,Dn),Dn.x===1&&Dn.y===1&&Dn.z===1?this.matrixWorldInverse.copy(this.matrixWorld).invert():this.matrixWorldInverse.compose(wa,Ea,Dn.set(1,1,1)).invert()}updateWorldMatrix(e,t,n=!1){super.updateWorldMatrix(e,t,n),this.matrixWorld.decompose(wa,Ea,Dn),Dn.x===1&&Dn.y===1&&Dn.z===1?this.matrixWorldInverse.copy(this.matrixWorld).invert():this.matrixWorldInverse.compose(wa,Ea,Dn.set(1,1,1)).invert()}clone(){return new this.constructor().copy(this)}},di=new B,Cu=new Me,Ru=new Me,sn=class extends Ar{constructor(e=50,t=1,n=.1,s=2e3){super(),this.isPerspectiveCamera=!0,this.type="PerspectiveCamera",this.fov=e,this.zoom=1,this.near=n,this.far=s,this.focus=10,this.aspect=t,this.view=null,this.filmGauge=35,this.filmOffset=0,this.updateProjectionMatrix()}copy(e,t){return super.copy(e,t),this.fov=e.fov,this.zoom=e.zoom,this.near=e.near,this.far=e.far,this.focus=e.focus,this.aspect=e.aspect,this.view=e.view===null?null:Object.assign({},e.view),this.filmGauge=e.filmGauge,this.filmOffset=e.filmOffset,this}setFocalLength(e){let t=.5*this.getFilmHeight()/e;this.fov=ka*2*Math.atan(t),this.updateProjectionMatrix()}getFocalLength(){let e=Math.tan(Ca*.5*this.fov);return .5*this.getFilmHeight()/e}getEffectiveFOV(){return ka*2*Math.atan(Math.tan(Ca*.5*this.fov)/this.zoom)}getFilmWidth(){return this.filmGauge*Math.min(this.aspect,1)}getFilmHeight(){return this.filmGauge/Math.max(this.aspect,1)}getViewBounds(e,t,n){di.set(-1,-1,.5).applyMatrix4(this.projectionMatrixInverse),t.set(di.x,di.y).multiplyScalar(-e/di.z),di.set(1,1,.5).applyMatrix4(this.projectionMatrixInverse),n.set(di.x,di.y).multiplyScalar(-e/di.z)}getViewSize(e,t){return this.getViewBounds(e,Cu,Ru),t.subVectors(Ru,Cu)}setViewOffset(e,t,n,s,r,a){this.aspect=e/t,this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=e,this.view.fullHeight=t,this.view.offsetX=n,this.view.offsetY=s,this.view.width=r,this.view.height=a,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let e=this.near,t=e*Math.tan(Ca*.5*this.fov)/this.zoom,n=2*t,s=this.aspect*n,r=-.5*s,a=this.view;if(this.view!==null&&this.view.enabled){let c=a.fullWidth,l=a.fullHeight;r+=a.offsetX*s/c,t-=a.offsetY*n/l,s*=a.width/c,n*=a.height/l}let o=this.filmOffset;o!==0&&(r+=e*o/this.getFilmWidth()),this.projectionMatrix.makePerspective(r,r+s,t,t-n,e,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(e){let t=super.toJSON(e);return t.object.fov=this.fov,t.object.zoom=this.zoom,t.object.near=this.near,t.object.far=this.far,t.object.focus=this.focus,t.object.aspect=this.aspect,this.view!==null&&(t.object.view=Object.assign({},this.view)),t.object.filmGauge=this.filmGauge,t.object.filmOffset=this.filmOffset,t}};var Tr=class extends Ar{constructor(e=-1,t=1,n=1,s=-1,r=.1,a=2e3){super(),this.isOrthographicCamera=!0,this.type="OrthographicCamera",this.zoom=1,this.view=null,this.left=e,this.right=t,this.top=n,this.bottom=s,this.near=r,this.far=a,this.updateProjectionMatrix()}copy(e,t){return super.copy(e,t),this.left=e.left,this.right=e.right,this.top=e.top,this.bottom=e.bottom,this.near=e.near,this.far=e.far,this.zoom=e.zoom,this.view=e.view===null?null:Object.assign({},e.view),this}setViewOffset(e,t,n,s,r,a){this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=e,this.view.fullHeight=t,this.view.offsetX=n,this.view.offsetY=s,this.view.width=r,this.view.height=a,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let e=(this.right-this.left)/(2*this.zoom),t=(this.top-this.bottom)/(2*this.zoom),n=(this.right+this.left)/2,s=(this.top+this.bottom)/2,r=n-e,a=n+e,o=s+t,c=s-t;if(this.view!==null&&this.view.enabled){let l=(this.right-this.left)/this.view.fullWidth/this.zoom,h=(this.top-this.bottom)/this.view.fullHeight/this.zoom;r+=l*this.view.offsetX,a=r+l*this.view.width,o-=h*this.view.offsetY,c=o-h*this.view.height}this.projectionMatrix.makeOrthographic(r,a,o,c,this.near,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(e){let t=super.toJSON(e);return t.object.zoom=this.zoom,t.object.left=this.left,t.object.right=this.right,t.object.top=this.top,t.object.bottom=this.bottom,t.object.near=this.near,t.object.far=this.far,this.view!==null&&(t.object.view=Object.assign({},this.view)),t}},oc=class extends mo{constructor(){super(new Tr(-5,5,5,-5,.5,500)),this.isDirectionalLightShadow=!0}},ws=class extends wr{constructor(e,t){super(e,t),this.isDirectionalLight=!0,this.type="DirectionalLight",this.position.copy(Ht.DEFAULT_UP),this.updateMatrix(),this.target=new Ht,this.shadow=new oc}dispose(){super.dispose(),this.shadow.dispose()}copy(e){return super.copy(e),this.target=e.target.clone(),this.shadow=e.shadow.clone(),this}toJSON(e){let t=super.toJSON(e);return t.object.shadow=this.shadow.toJSON(),t.object.target=this.target.uuid,t}};var hs=-90,us=1,Es=class extends Ht{constructor(e,t,n){super(),this.type="CubeCamera",this.renderTarget=n,this.coordinateSystem=null,this.activeMipmapLevel=0;let s=new sn(hs,us,e,t);s.layers=this.layers,this.add(s);let r=new sn(hs,us,e,t);r.layers=this.layers,this.add(r);let a=new sn(hs,us,e,t);a.layers=this.layers,this.add(a);let o=new sn(hs,us,e,t);o.layers=this.layers,this.add(o);let c=new sn(hs,us,e,t);c.layers=this.layers,this.add(c);let l=new sn(hs,us,e,t);l.layers=this.layers,this.add(l)}updateCoordinateSystem(){let e=this.coordinateSystem,t=this.children.concat(),[n,s,r,a,o,c]=t;for(let l of t)this.remove(l);if(e===vn)n.up.set(0,1,0),n.lookAt(1,0,0),s.up.set(0,1,0),s.lookAt(-1,0,0),r.up.set(0,0,-1),r.lookAt(0,1,0),a.up.set(0,0,1),a.lookAt(0,-1,0),o.up.set(0,1,0),o.lookAt(0,0,1),c.up.set(0,1,0),c.lookAt(0,0,-1);else if(e===ps)n.up.set(0,-1,0),n.lookAt(-1,0,0),s.up.set(0,-1,0),s.lookAt(1,0,0),r.up.set(0,0,1),r.lookAt(0,1,0),a.up.set(0,0,-1),a.lookAt(0,-1,0),o.up.set(0,-1,0),o.lookAt(0,0,1),c.up.set(0,-1,0),c.lookAt(0,0,-1);else throw new Error("THREE.CubeCamera.updateCoordinateSystem(): Invalid coordinate system: "+e);for(let l of t)this.add(l),l.updateMatrixWorld()}update(e,t){this.parent===null&&this.updateMatrixWorld();let{renderTarget:n,activeMipmapLevel:s}=this;this.coordinateSystem!==e.coordinateSystem&&(this.coordinateSystem=e.coordinateSystem,this.updateCoordinateSystem());let[r,a,o,c,l,h]=this.children,f=e.getRenderTarget(),u=e.getActiveCubeFace(),d=e.getActiveMipmapLevel(),m=e.xr.enabled;e.xr.enabled=!1;let b=n.texture.mipmapsAutoUpdate;n.texture.mipmapsAutoUpdate=!1;let p=!1;e.isWebGLRenderer===!0?p=e.state.buffers.depth.getReversed():p=e.reversedDepthBuffer,e.setRenderTarget(n,0,s),p&&e.autoClear===!1&&e.clearDepth(),e.render(t,r),e.setRenderTarget(n,1,s),p&&e.autoClear===!1&&e.clearDepth(),e.render(t,a),e.setRenderTarget(n,2,s),p&&e.autoClear===!1&&e.clearDepth(),e.render(t,o),e.setRenderTarget(n,3,s),p&&e.autoClear===!1&&e.clearDepth(),e.render(t,c),e.setRenderTarget(n,4,s),p&&e.autoClear===!1&&e.clearDepth(),e.render(t,l),n.texture.mipmapsAutoUpdate=b,e.setRenderTarget(n,5,s),p&&e.autoClear===!1&&e.clearDepth(),e.render(t,h),e.setRenderTarget(f,u,d),e.xr.enabled=m,n.texture.needsPMREMUpdate=!0}},go=class extends sn{constructor(e=[]){super(),this.isArrayCamera=!0,this.isMultiViewCamera=!1,this.cameras=e,this.perCameraFrustumCulled=!1}};var Bc="\\[\\]\\.:\\/",tm=new RegExp("["+Bc+"]","g"),zc="[^"+Bc+"]",nm="[^"+Bc.replace("\\.","")+"]",im=/((?:WC+[\/:])*)/.source.replace("WC",zc),sm=/(WCOD+)?/.source.replace("WCOD",nm),rm=/(?:\.(WC+)(?:\[(.+)\])?)?/.source.replace("WC",zc),am=/\.(WC+)(?:\[(.+)\])?/.source.replace("WC",zc),om=new RegExp("^"+im+sm+rm+am+"$"),lm=["material","materials","bones","map"],lc=class{constructor(e,t,n){let s=n||At.parseTrackName(t);this._targetGroup=e,this._bindings=e.subscribe_(t,s)}getValue(e,t){this.bind();let n=this._targetGroup.nCachedObjects_,s=this._bindings[n];s!==void 0&&s.getValue(e,t)}setValue(e,t){let n=this._bindings;for(let s=this._targetGroup.nCachedObjects_,r=n.length;s!==r;++s)n[s].setValue(e,t)}bind(){let e=this._bindings;for(let t=this._targetGroup.nCachedObjects_,n=e.length;t!==n;++t)e[t].bind()}unbind(){let e=this._bindings;for(let t=this._targetGroup.nCachedObjects_,n=e.length;t!==n;++t)e[t].unbind()}},At=class i{constructor(e,t,n){this.path=t,this.parsedPath=n||i.parseTrackName(t),this.node=i.findNode(e,this.parsedPath.nodeName),this.rootNode=e,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}static create(e,t,n){return e&&e.isAnimationObjectGroup?new i.Composite(e,t,n):new i(e,t,n)}static sanitizeNodeName(e){return e.replace(/\s/g,"_").replace(tm,"")}static parseTrackName(e){let t=om.exec(e);if(t===null)throw new Error("THREE.PropertyBinding: Cannot parse trackName: "+e);let n={nodeName:t[2],objectName:t[3],objectIndex:t[4],propertyName:t[5],propertyIndex:t[6]},s=n.nodeName&&n.nodeName.lastIndexOf(".");if(s!==void 0&&s!==-1){let r=n.nodeName.substring(s+1);lm.indexOf(r)!==-1&&(n.nodeName=n.nodeName.substring(0,s),n.objectName=r)}if(n.propertyName===null||n.propertyName.length===0)throw new Error("THREE.PropertyBinding: can not parse propertyName from trackName: "+e);return n}static findNode(e,t){if(t===void 0||t===""||t==="."||t===-1||t===e.name||t===e.uuid)return e;if(e.skeleton){let n=e.skeleton.getBoneByName(t);if(n!==void 0)return n}if(e.children){let n=function(r){for(let a=0;a<r.length;a++){let o=r[a];if(o.name===t||o.uuid===t)return o;let c=n(o.children);if(c)return c}return null},s=n(e.children);if(s)return s}return null}_getValue_unavailable(){}_setValue_unavailable(){}_getValue_direct(e,t){e[t]=this.targetObject[this.propertyName]}_getValue_array(e,t){let n=this.resolvedProperty;for(let s=0,r=n.length;s!==r;++s)e[t++]=n[s]}_getValue_arrayElement(e,t){e[t]=this.resolvedProperty[this.propertyIndex]}_getValue_toArray(e,t){this.resolvedProperty.toArray(e,t)}_setValue_direct(e,t){this.targetObject[this.propertyName]=e[t]}_setValue_direct_setNeedsUpdate(e,t){this.targetObject[this.propertyName]=e[t],this.targetObject.needsUpdate=!0}_setValue_direct_setMatrixWorldNeedsUpdate(e,t){this.targetObject[this.propertyName]=e[t],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_array(e,t){let n=this.resolvedProperty;for(let s=0,r=n.length;s!==r;++s)n[s]=e[t++]}_setValue_array_setNeedsUpdate(e,t){let n=this.resolvedProperty;for(let s=0,r=n.length;s!==r;++s)n[s]=e[t++];this.targetObject.needsUpdate=!0}_setValue_array_setMatrixWorldNeedsUpdate(e,t){let n=this.resolvedProperty;for(let s=0,r=n.length;s!==r;++s)n[s]=e[t++];this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_arrayElement(e,t){this.resolvedProperty[this.propertyIndex]=e[t]}_setValue_arrayElement_setNeedsUpdate(e,t){this.resolvedProperty[this.propertyIndex]=e[t],this.targetObject.needsUpdate=!0}_setValue_arrayElement_setMatrixWorldNeedsUpdate(e,t){this.resolvedProperty[this.propertyIndex]=e[t],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_fromArray(e,t){this.resolvedProperty.fromArray(e,t)}_setValue_fromArray_setNeedsUpdate(e,t){this.resolvedProperty.fromArray(e,t),this.targetObject.needsUpdate=!0}_setValue_fromArray_setMatrixWorldNeedsUpdate(e,t){this.resolvedProperty.fromArray(e,t),this.targetObject.matrixWorldNeedsUpdate=!0}_getValue_unbound(e,t){this.bind(),this.getValue(e,t)}_setValue_unbound(e,t){this.bind(),this.setValue(e,t)}bind(){let e=this.node,t=this.parsedPath,n=t.objectName,s=t.propertyName,r=t.propertyIndex;if(e||(e=i.findNode(this.rootNode,t.nodeName),this.node=e),this.getValue=this._getValue_unavailable,this.setValue=this._setValue_unavailable,!e){Xe("PropertyBinding: No target node found for track: "+this.path+".");return}if(n){let l=t.objectIndex;switch(n){case"materials":if(!e.material){Ye("PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!e.material.materials){Ye("PropertyBinding: Can not bind to material.materials as node.material does not have a materials array.",this);return}e=e.material.materials;break;case"bones":if(!e.skeleton){Ye("PropertyBinding: Can not bind to bones as node does not have a skeleton.",this);return}e=e.skeleton.bones;for(let h=0;h<e.length;h++)if(e[h].name===l){l=h;break}break;case"map":if("map"in e){e=e.map;break}if(!e.material){Ye("PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!e.material.map){Ye("PropertyBinding: Can not bind to material.map as node.material does not have a map.",this);return}e=e.material.map;break;default:if(e[n]===void 0){Ye("PropertyBinding: Can not bind to objectName of node undefined.",this);return}e=e[n]}if(l!==void 0){if(e[l]===void 0){Ye("PropertyBinding: Trying to bind to objectIndex of objectName, but is undefined.",this,e);return}e=e[l]}}let a=e[s];if(a===void 0){let l=t.nodeName;Ye("PropertyBinding: Trying to update property for track: "+l+"."+s+" but it wasn't found.",e);return}let o=this.Versioning.None;this.targetObject=e,e.isMaterial===!0?o=this.Versioning.NeedsUpdate:e.isObject3D===!0&&(o=this.Versioning.MatrixWorldNeedsUpdate);let c=this.BindingType.Direct;if(r!==void 0){if(s==="morphTargetInfluences"){if(!e.geometry){Ye("PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.",this);return}if(!e.geometry.morphAttributes){Ye("PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.morphAttributes.",this);return}e.morphTargetDictionary[r]!==void 0&&(r=e.morphTargetDictionary[r])}c=this.BindingType.ArrayElement,this.resolvedProperty=a,this.propertyIndex=r}else a.fromArray!==void 0&&a.toArray!==void 0?(c=this.BindingType.HasFromToArray,this.resolvedProperty=a):Array.isArray(a)?(c=this.BindingType.EntireArray,this.resolvedProperty=a):this.propertyName=s;this.getValue=this.GetterByBindingType[c],this.setValue=this.SetterByBindingTypeAndVersioning[c][o]}unbind(){this.node=null,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}};At.Composite=lc;At.prototype.BindingType={Direct:0,EntireArray:1,ArrayElement:2,HasFromToArray:3};At.prototype.Versioning={None:0,NeedsUpdate:1,MatrixWorldNeedsUpdate:2};At.prototype.GetterByBindingType=[At.prototype._getValue_direct,At.prototype._getValue_array,At.prototype._getValue_arrayElement,At.prototype._getValue_toArray];At.prototype.SetterByBindingTypeAndVersioning=[[At.prototype._setValue_direct,At.prototype._setValue_direct_setNeedsUpdate,At.prototype._setValue_direct_setMatrixWorldNeedsUpdate],[At.prototype._setValue_array,At.prototype._setValue_array_setNeedsUpdate,At.prototype._setValue_array_setMatrixWorldNeedsUpdate],[At.prototype._setValue_arrayElement,At.prototype._setValue_arrayElement_setNeedsUpdate,At.prototype._setValue_arrayElement_setMatrixWorldNeedsUpdate],[At.prototype._setValue_fromArray,At.prototype._setValue_fromArray_setNeedsUpdate,At.prototype._setValue_fromArray_setMatrixWorldNeedsUpdate]];var Hv=new Float32Array(1);var cc=class{static{this.prototype.isMatrix2=!0}constructor(e,t,n,s){this.elements=[1,0,0,1],e!==void 0&&this.set(e,t,n,s)}identity(){return this.set(1,0,0,1),this}fromArray(e,t=0){for(let n=0;n<4;n++)this.elements[n]=e[n+t];return this}set(e,t,n,s){let r=this.elements;return r[0]=e,r[2]=t,r[1]=n,r[3]=s,this}};function Gc(i,e,t,n){let s=cm(n);switch(t){case Rc:return i*e;case Pc:return i*e/s.components*s.byteLength;case wo:return i*e/s.components*s.byteLength;case vi:return i*e*2/s.components*s.byteLength;case Eo:return i*e*2/s.components*s.byteLength;case Nc:return i*e*3/s.components*s.byteLength;case In:return i*e*4/s.components*s.byteLength;case Ao:return i*e*4/s.components*s.byteLength;case Nr:case Pr:return Math.floor((i+3)/4)*Math.floor((e+3)/4)*8;case Ir:case Lr:return Math.floor((i+3)/4)*Math.floor((e+3)/4)*16;case Co:case No:return Math.max(i,16)*Math.max(e,8)/4;case To:case Ro:return Math.max(i,8)*Math.max(e,8)/2;case Po:case Io:case Do:case Uo:return Math.floor((i+3)/4)*Math.floor((e+3)/4)*8;case Lo:case Dr:case Fo:return Math.floor((i+3)/4)*Math.floor((e+3)/4)*16;case Oo:return Math.floor((i+3)/4)*Math.floor((e+3)/4)*16;case ko:return Math.floor((i+4)/5)*Math.floor((e+3)/4)*16;case Bo:return Math.floor((i+4)/5)*Math.floor((e+4)/5)*16;case zo:return Math.floor((i+5)/6)*Math.floor((e+4)/5)*16;case Go:return Math.floor((i+5)/6)*Math.floor((e+5)/6)*16;case Vo:return Math.floor((i+7)/8)*Math.floor((e+4)/5)*16;case Ho:return Math.floor((i+7)/8)*Math.floor((e+5)/6)*16;case Wo:return Math.floor((i+7)/8)*Math.floor((e+7)/8)*16;case Xo:return Math.floor((i+9)/10)*Math.floor((e+4)/5)*16;case qo:return Math.floor((i+9)/10)*Math.floor((e+5)/6)*16;case Yo:return Math.floor((i+9)/10)*Math.floor((e+7)/8)*16;case Zo:return Math.floor((i+9)/10)*Math.floor((e+9)/10)*16;case Jo:return Math.floor((i+11)/12)*Math.floor((e+9)/10)*16;case $o:return Math.floor((i+11)/12)*Math.floor((e+11)/12)*16;case Ko:case jo:case Qo:return Math.ceil(i/4)*Math.ceil(e/4)*16;case el:case tl:return Math.ceil(i/4)*Math.ceil(e/4)*8;case Ur:case nl:return Math.ceil(i/4)*Math.ceil(e/4)*16}throw new Error(`Unable to determine texture byte length for ${t} format.`)}function cm(i){switch(i){case cn:case Ec:return{byteLength:1,components:1};case Rs:case Ac:case Pn:return{byteLength:2,components:1};case Mo:case So:return{byteLength:2,components:4};case Rn:case yo:case Nn:return{byteLength:4,components:1};case Tc:case Cc:return{byteLength:4,components:3}}throw new Error(`THREE.TextureUtils: Unknown texture type ${i}.`)}typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("register",{detail:{revision:"187"}}));typeof window<"u"&&(window.__THREE__?Xe("WARNING: Multiple instances of Three.js being imported."):window.__THREE__="187");function Wd(){let i=null,e=!1,t=null,n=null;function s(r,a){n=i.requestAnimationFrame(s),t(r,a)}return{start:function(){e!==!0&&t!==null&&i!==null&&(n=i.requestAnimationFrame(s),e=!0)},stop:function(){i!==null&&i.cancelAnimationFrame(n),e=!1},setAnimationLoop:function(r){t=r},setContext:function(r){i=r}}}function um(i){let e=new WeakMap;function t(o,c){let l=o.array,h=o.usage,f=l.byteLength,u=i.createBuffer();i.bindBuffer(c,u),i.bufferData(c,l,h),o.onUploadCallback();let d;if(l instanceof Float32Array)d=i.FLOAT;else if(typeof Float16Array<"u"&&l instanceof Float16Array)d=i.HALF_FLOAT;else if(l instanceof Uint16Array)o.isFloat16BufferAttribute?d=i.HALF_FLOAT:d=i.UNSIGNED_SHORT;else if(l instanceof Int16Array)d=i.SHORT;else if(l instanceof Uint32Array)d=i.UNSIGNED_INT;else if(l instanceof Int32Array)d=i.INT;else if(l instanceof Int8Array)d=i.BYTE;else if(l instanceof Uint8Array)d=i.UNSIGNED_BYTE;else if(l instanceof Uint8ClampedArray)d=i.UNSIGNED_BYTE;else throw new Error("THREE.WebGLAttributes: Unsupported buffer data format: "+l);return{buffer:u,type:d,bytesPerElement:l.BYTES_PER_ELEMENT,version:o.version,size:f}}function n(o,c,l){let h=c.array,f=c.updateRanges;if(i.bindBuffer(l,o),f.length===0)i.bufferSubData(l,0,h);else{f.sort((d,m)=>d.start-m.start);let u=0;for(let d=1;d<f.length;d++){let m=f[u],b=f[d];b.start<=m.start+m.count+1?m.count=Math.max(m.count,b.start+b.count-m.start):(++u,f[u]=b)}f.length=u+1;for(let d=0,m=f.length;d<m;d++){let b=f[d];i.bufferSubData(l,b.start*h.BYTES_PER_ELEMENT,h,b.start,b.count)}c.clearUpdateRanges()}c.onUploadCallback()}function s(o){return o.isInterleavedBufferAttribute&&(o=o.data),e.get(o)}function r(o){o.isInterleavedBufferAttribute&&(o=o.data);let c=e.get(o);c&&(i.deleteBuffer(c.buffer),e.delete(o))}function a(o,c){if(o.isInterleavedBufferAttribute&&(o=o.data),o.isGLBufferAttribute){let h=e.get(o);(!h||h.version<o.version)&&e.set(o,{buffer:o.buffer,type:o.type,bytesPerElement:o.elementSize,version:o.version});return}let l=e.get(o);if(l===void 0)e.set(o,t(o,c));else if(l.version<o.version){if(l.size!==o.array.byteLength)throw new Error("THREE.WebGLAttributes: The size of the buffer attribute's array buffer does not match the original size. Resizing buffer attributes is not supported.");n(l.buffer,o,c),l.version=o.version}}return{get:s,remove:r,update:a}}var dm=`#ifdef USE_ALPHAHASH
	if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;
#endif`,fm=`#ifdef USE_ALPHAHASH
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
#endif`,pm=`#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;
#endif`,mm=`#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,gm=`#ifdef USE_ALPHATEST
	#ifdef ALPHA_TO_COVERAGE
	diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );
	if ( diffuseColor.a == 0.0 ) discard;
	#else
	if ( diffuseColor.a < alphaTest ) discard;
	#endif
#endif`,xm=`#ifdef USE_ALPHATEST
	uniform float alphaTest;
#endif`,bm=`#ifdef USE_AOMAP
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
#endif`,vm=`#ifdef USE_AOMAP
	uniform sampler2D aoMap;
	uniform float aoMapIntensity;
#endif`,_m=`#ifdef USE_BATCHING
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
#endif`,ym=`#ifdef USE_BATCHING
	mat4 batchingMatrix = getBatchingMatrix( getIndirectIndex( gl_DrawID ) );
#endif`,Mm=`vec3 transformed = vec3( position );
#ifdef USE_ALPHAHASH
	vPosition = vec3( position );
#endif`,Sm=`vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
	vec3 objectTangent = vec3( tangent.xyz );
#endif`,wm=`float G_BlinnPhong_Implicit( ) {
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
} // validated`,Em=`#ifdef USE_IRIDESCENCE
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
#endif`,Am=`#ifdef USE_BUMPMAP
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
#endif`,Tm=`#if NUM_CLIPPING_PLANES > 0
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
#endif`,Cm=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
#endif`,Rm=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
#endif`,Nm=`#if NUM_CLIPPING_PLANES > 0
	vClipPosition = - mvPosition.xyz;
#endif`,Pm=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	diffuseColor *= vColor;
#endif`,Im=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#endif`,Lm=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	varying vec4 vColor;
#endif`,Dm=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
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
#endif`,Um=`#define PI 3.141592653589793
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
} // validated`,Fm=`vec3 transformedNormal = objectNormal;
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
#endif`,Om=`#ifdef USE_DISPLACEMENTMAP
	uniform sampler2D displacementMap;
	uniform float displacementScale;
	uniform float displacementBias;
#endif`,km=`#ifdef USE_DISPLACEMENTMAP
	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );
#endif`,Bm=`#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
	#ifdef DECODE_VIDEO_TEXTURE_EMISSIVE
		emissiveColor = sRGBTransferEOTF( emissiveColor );
	#endif
	totalEmissiveRadiance *= emissiveColor.rgb;
#endif`,zm=`#ifdef USE_EMISSIVEMAP
	uniform sampler2D emissiveMap;
#endif`,Gm="gl_FragColor = linearToOutputTexel( gl_FragColor );",Vm=`vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferEOTF( in vec4 value ) {
	return vec4( mix( pow( value.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), value.rgb * 0.0773993808, vec3( lessThanEqual( value.rgb, vec3( 0.04045 ) ) ) ), value.a );
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}`,Hm=`#ifdef USE_ENVMAP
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
#endif`,Wm=`#ifdef USE_ENVMAP
	uniform float envMapIntensity;
	uniform mat3 envMapRotation;
	uniform samplerCube envMap;
	#ifdef ENVMAP_TYPE_PMREM
		float roughnessToMip( const in float roughness ) {
			float r = clamp( roughness, 0.0, 1.0 );
			return ENVMAP_MAX_LOD * r * ( 2.0 - r );
		}
	#endif
#endif`,Xm=`#ifdef USE_ENVMAP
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
#endif`,qm=`#ifdef USE_ENVMAP
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		
		varying vec3 vWorldPosition;
	#else
		varying vec3 vReflect;
		uniform float refractionRatio;
	#endif
#endif`,Ym=`#ifdef USE_ENVMAP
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
#endif`,Zm=`#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
#endif`,Jm=`#ifdef USE_FOG
	varying float vFogDepth;
#endif`,$m=`#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`,Km=`#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif`,jm=`#ifdef USE_GRADIENTMAP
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
}`,Qm=`#ifdef USE_LIGHTMAP
	uniform sampler2D lightMap;
	uniform float lightMapIntensity;
#endif`,eg=`LambertMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularStrength = specularStrength;`,tg=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert`,ng=`uniform bool receiveShadow;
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
#include <lightprobes_pars_fragment>`,ig=`#ifdef USE_ENVMAP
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
#endif`,sg=`ToonMaterial material;
material.diffuseColor = diffuseColor.rgb;`,rg=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`,ag=`BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;`,og=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong`,lg=`PhysicalMaterial material;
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
#endif`,cg=`uniform sampler2D dfgLUT;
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
}`,hg=`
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
#endif`,ug=`#if defined( RE_IndirectDiffuse )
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
#endif`,dg=`#if defined( RE_IndirectDiffuse )
	#if defined( LAMBERT ) || defined( PHONG )
		irradiance += iblIrradiance;
	#endif
	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
#if defined( RE_IndirectSpecular )
	RE_IndirectSpecular( radiance, iblIrradiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`,fg=`#if NUM_LIGHT_PROBE_GRIDS > 0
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
#endif`,pg=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
#endif`,mg=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	uniform float logDepthBufFC;
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,gg=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,xg=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	vFragDepth = 1.0 + gl_Position.w;
	vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );
#endif`,bg=`#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif`,vg=`#ifdef USE_MAP
	uniform sampler2D map;
#endif`,_g=`#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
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
#endif`,yg=`#if defined( USE_POINTS_UV )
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
#endif`,Mg=`float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
	metalnessFactor *= texelMetalness.b;
#endif`,Sg=`#ifdef USE_METALNESSMAP
	uniform sampler2D metalnessMap;
#endif`,wg=`#ifdef USE_INSTANCING_MORPH
	float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	float morphTargetBaseInfluence = texelFetch( morphTexture, ivec2( 0, gl_InstanceID ), 0 ).r;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		morphTargetInfluences[i] =  texelFetch( morphTexture, ivec2( i + 1, gl_InstanceID ), 0 ).r;
	}
#endif`,Eg=`#if defined( USE_MORPHCOLORS )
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
#endif`,Ag=`#ifdef USE_MORPHNORMALS
	objectNormal *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,Tg=`#ifdef USE_MORPHTARGETS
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
#endif`,Cg=`#ifdef USE_MORPHTARGETS
	transformed *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,Rg=`float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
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
vec3 nonPerturbedNormal = normal;`,Ng=`#ifdef USE_NORMALMAP_OBJECTSPACE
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
#endif`,Pg=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,Ig=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,Lg=`#ifndef FLAT_SHADED
	vNormal = normalize( transformedNormal );
	#ifdef USE_TANGENT
		vTangent = normalize( transformedTangent );
		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );
		#ifdef FLIP_SIDED
			vBitangent = - vBitangent;
		#endif
	#endif
#endif`,Dg=`#ifdef USE_NORMALMAP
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
#endif`,Ug=`#ifdef USE_CLEARCOAT
	vec3 clearcoatNormal = nonPerturbedNormal;
#endif`,Fg=`#ifdef USE_CLEARCOAT_NORMALMAP
	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;
	clearcoatMapN.xy *= clearcoatNormalScale;
	clearcoatNormal = normalize( tbn2 * clearcoatMapN );
#endif`,Og=`#ifdef USE_CLEARCOATMAP
	uniform sampler2D clearcoatMap;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform sampler2D clearcoatNormalMap;
	uniform vec2 clearcoatNormalScale;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform sampler2D clearcoatRoughnessMap;
#endif`,kg=`#ifdef USE_IRIDESCENCEMAP
	uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform sampler2D iridescenceThicknessMap;
#endif`,Bg=`#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );`,zg=`vec3 packNormalToRGB( const in vec3 normal ) {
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
}`,Gg=`#ifdef PREMULTIPLIED_ALPHA
	gl_FragColor.rgb *= gl_FragColor.a;
#endif`,Vg=`vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`,Hg=`#ifdef DITHERING
	gl_FragColor.rgb = dithering( gl_FragColor.rgb );
#endif`,Wg=`#ifdef DITHERING
	vec3 dithering( vec3 color ) {
		float grid_position = rand( gl_FragCoord.xy );
		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );
		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );
		return color + dither_shift_RGB;
	}
#endif`,Xg=`float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
	roughnessFactor *= texelRoughness.g;
#endif`,qg=`#ifdef USE_ROUGHNESSMAP
	uniform sampler2D roughnessMap;
#endif`,Yg=`#if NUM_SPOT_LIGHT_COORDS > 0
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
#endif`,Zg=`#if NUM_SPOT_LIGHT_COORDS > 0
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
#endif`,Jg=`#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_SUN_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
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
#endif`,$g=`float getShadowMask() {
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
}`,Kg=`#ifdef USE_SKINNING
	mat4 boneMatX = getBoneMatrix( skinIndex.x );
	mat4 boneMatY = getBoneMatrix( skinIndex.y );
	mat4 boneMatZ = getBoneMatrix( skinIndex.z );
	mat4 boneMatW = getBoneMatrix( skinIndex.w );
#endif`,jg=`#ifdef USE_SKINNING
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
#endif`,Qg=`#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`,e0=`#ifdef USE_SKINNING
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
#endif`,t0=`float specularStrength;
#ifdef USE_SPECULARMAP
	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );
	specularStrength = texelSpecular.r;
#else
	specularStrength = 1.0;
#endif`,n0=`#ifdef USE_SPECULARMAP
	uniform sampler2D specularMap;
#endif`,i0=`#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`,s0=`#ifndef saturate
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
vec3 CustomToneMapping( vec3 color ) { return color; }`,r0=`#ifdef USE_TRANSMISSION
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
#endif`,a0=`#ifdef USE_TRANSMISSION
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
#endif`,o0=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,l0=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,c0=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,h0=`#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
	vec4 worldPosition = vec4( transformed, 1.0 );
	#ifdef USE_BATCHING
		worldPosition = batchingMatrix * worldPosition;
	#endif
	#ifdef USE_INSTANCING
		worldPosition = instanceMatrix * worldPosition;
	#endif
	worldPosition = modelMatrix * worldPosition;
#endif`,u0=`varying vec2 vUv;
uniform mat3 uvTransform;
void main() {
	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	gl_Position = vec4( position.xy, 1.0, 1.0 );
}`,d0=`uniform sampler2D t2D;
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
}`,f0=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,p0=`uniform float backgroundBlurriness;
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
}`,m0=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,g0=`uniform samplerCube tCube;
uniform float tFlip;
uniform float opacity;
varying vec3 vWorldDirection;
void main() {
	vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );
	gl_FragColor = texColor;
	gl_FragColor.a *= opacity;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,x0=`#include <common>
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
}`,b0=`#if DEPTH_PACKING == 3200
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
}`,v0=`#define DISTANCE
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
}`,_0=`#define DISTANCE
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
}`,y0=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
}`,M0=`uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
	vec3 direction = normalize( vWorldDirection );
	vec2 sampleUV = equirectUv( direction );
	gl_FragColor = texture2D( tEquirect, sampleUV );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,S0=`uniform float scale;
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
}`,w0=`uniform vec3 diffuse;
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
}`,E0=`#include <common>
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
}`,A0=`uniform vec3 diffuse;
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
}`,T0=`#define LAMBERT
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
}`,C0=`#define LAMBERT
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
}`,R0=`#define MATCAP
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
}`,N0=`#define MATCAP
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
}`,P0=`#define NORMAL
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
}`,I0=`#define NORMAL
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
}`,L0=`#define PHONG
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
}`,D0=`#define PHONG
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
}`,U0=`#define STANDARD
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
}`,F0=`#define STANDARD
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
}`,O0=`#define TOON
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
}`,k0=`#define TOON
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
}`,B0=`uniform float size;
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
}`,z0=`uniform vec3 diffuse;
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
}`,G0=`#include <common>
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
}`,V0=`uniform vec3 color;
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
}`,H0=`uniform float rotation;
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
}`,W0=`uniform vec3 diffuse;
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
}`,at={alphahash_fragment:dm,alphahash_pars_fragment:fm,alphamap_fragment:pm,alphamap_pars_fragment:mm,alphatest_fragment:gm,alphatest_pars_fragment:xm,aomap_fragment:bm,aomap_pars_fragment:vm,batching_pars_vertex:_m,batching_vertex:ym,begin_vertex:Mm,beginnormal_vertex:Sm,bsdfs:wm,iridescence_fragment:Em,bumpmap_pars_fragment:Am,clipping_planes_fragment:Tm,clipping_planes_pars_fragment:Cm,clipping_planes_pars_vertex:Rm,clipping_planes_vertex:Nm,color_fragment:Pm,color_pars_fragment:Im,color_pars_vertex:Lm,color_vertex:Dm,common:Um,defaultnormal_vertex:Fm,displacementmap_pars_vertex:Om,displacementmap_vertex:km,emissivemap_fragment:Bm,emissivemap_pars_fragment:zm,colorspace_fragment:Gm,colorspace_pars_fragment:Vm,envmap_fragment:Hm,envmap_common_pars_fragment:Wm,envmap_pars_fragment:Xm,envmap_pars_vertex:qm,envmap_physical_pars_fragment:ig,envmap_vertex:Ym,fog_vertex:Zm,fog_pars_vertex:Jm,fog_fragment:$m,fog_pars_fragment:Km,gradientmap_pars_fragment:jm,lightmap_pars_fragment:Qm,lights_lambert_fragment:eg,lights_lambert_pars_fragment:tg,lights_pars_begin:ng,lights_toon_fragment:sg,lights_toon_pars_fragment:rg,lights_phong_fragment:ag,lights_phong_pars_fragment:og,lights_physical_fragment:lg,lights_physical_pars_fragment:cg,lights_fragment_begin:hg,lights_fragment_maps:ug,lights_fragment_end:dg,lightprobes_pars_fragment:fg,logdepthbuf_fragment:pg,logdepthbuf_pars_fragment:mg,logdepthbuf_pars_vertex:gg,logdepthbuf_vertex:xg,map_fragment:bg,map_pars_fragment:vg,map_particle_fragment:_g,map_particle_pars_fragment:yg,metalnessmap_fragment:Mg,metalnessmap_pars_fragment:Sg,morphinstance_vertex:wg,morphcolor_vertex:Eg,morphnormal_vertex:Ag,morphtarget_pars_vertex:Tg,morphtarget_vertex:Cg,normal_fragment_begin:Rg,normal_fragment_maps:Ng,normal_pars_fragment:Pg,normal_pars_vertex:Ig,normal_vertex:Lg,normalmap_pars_fragment:Dg,clearcoat_normal_fragment_begin:Ug,clearcoat_normal_fragment_maps:Fg,clearcoat_pars_fragment:Og,iridescence_pars_fragment:kg,opaque_fragment:Bg,packing:zg,premultiplied_alpha_fragment:Gg,project_vertex:Vg,dithering_fragment:Hg,dithering_pars_fragment:Wg,roughnessmap_fragment:Xg,roughnessmap_pars_fragment:qg,shadowmap_pars_fragment:Yg,shadowmap_pars_vertex:Zg,shadowmap_vertex:Jg,shadowmask_pars_fragment:$g,skinbase_vertex:Kg,skinning_pars_vertex:jg,skinning_vertex:Qg,skinnormal_vertex:e0,specularmap_fragment:t0,specularmap_pars_fragment:n0,tonemapping_fragment:i0,tonemapping_pars_fragment:s0,transmission_fragment:r0,transmission_pars_fragment:a0,uv_pars_fragment:o0,uv_pars_vertex:l0,uv_vertex:c0,worldpos_vertex:h0,background_vert:u0,background_frag:d0,backgroundCube_vert:f0,backgroundCube_frag:p0,cube_vert:m0,cube_frag:g0,depth_vert:x0,depth_frag:b0,distance_vert:v0,distance_frag:_0,equirect_vert:y0,equirect_frag:M0,linedashed_vert:S0,linedashed_frag:w0,meshbasic_vert:E0,meshbasic_frag:A0,meshlambert_vert:T0,meshlambert_frag:C0,meshmatcap_vert:R0,meshmatcap_frag:N0,meshnormal_vert:P0,meshnormal_frag:I0,meshphong_vert:L0,meshphong_frag:D0,meshphysical_vert:U0,meshphysical_frag:F0,meshtoon_vert:O0,meshtoon_frag:k0,points_vert:B0,points_frag:z0,shadow_vert:G0,shadow_frag:V0,sprite_vert:H0,sprite_frag:W0},Re={common:{diffuse:{value:new st(16777215)},opacity:{value:1},map:{value:null},mapTransform:{value:new je},alphaMap:{value:null},alphaMapTransform:{value:new je},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new je}},envmap:{envMap:{value:null},envMapRotation:{value:new je},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98},dfgLUT:{value:null}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new je}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new je}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new je},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new je},normalScale:{value:new Me(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new je},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new je}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new je}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new je}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new st(16777215)}},lights:{ambientLightColor:{value:[]},lightProbe:{value:[]},sunLights:{value:[],properties:{direction:{},color:{}}},sunLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},sunShadowMatrix:{value:[]},sunShadowCascade:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null},probesSH:{value:[]},probesMin:{value:[]},probesMax:{value:[]},probesResolution:{value:[]}},points:{diffuse:{value:new st(16777215)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new je},alphaTest:{value:0},uvTransform:{value:new je}},sprite:{diffuse:{value:new st(16777215)},opacity:{value:1},center:{value:new Me(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new je},alphaMap:{value:null},alphaMapTransform:{value:new je},alphaTest:{value:0}}},Hn={basic:{uniforms:jt([Re.common,Re.specularmap,Re.envmap,Re.aomap,Re.lightmap,Re.fog]),vertexShader:at.meshbasic_vert,fragmentShader:at.meshbasic_frag},lambert:{uniforms:jt([Re.common,Re.specularmap,Re.envmap,Re.aomap,Re.lightmap,Re.emissivemap,Re.bumpmap,Re.normalmap,Re.displacementmap,Re.fog,Re.lights,{emissive:{value:new st(0)},envMapIntensity:{value:1}}]),vertexShader:at.meshlambert_vert,fragmentShader:at.meshlambert_frag},phong:{uniforms:jt([Re.common,Re.specularmap,Re.envmap,Re.aomap,Re.lightmap,Re.emissivemap,Re.bumpmap,Re.normalmap,Re.displacementmap,Re.fog,Re.lights,{emissive:{value:new st(0)},specular:{value:new st(1118481)},shininess:{value:30},envMapIntensity:{value:1}}]),vertexShader:at.meshphong_vert,fragmentShader:at.meshphong_frag},standard:{uniforms:jt([Re.common,Re.envmap,Re.aomap,Re.lightmap,Re.emissivemap,Re.bumpmap,Re.normalmap,Re.displacementmap,Re.roughnessmap,Re.metalnessmap,Re.fog,Re.lights,{emissive:{value:new st(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:at.meshphysical_vert,fragmentShader:at.meshphysical_frag},toon:{uniforms:jt([Re.common,Re.aomap,Re.lightmap,Re.emissivemap,Re.bumpmap,Re.normalmap,Re.displacementmap,Re.gradientmap,Re.fog,Re.lights,{emissive:{value:new st(0)}}]),vertexShader:at.meshtoon_vert,fragmentShader:at.meshtoon_frag},matcap:{uniforms:jt([Re.common,Re.bumpmap,Re.normalmap,Re.displacementmap,Re.fog,{matcap:{value:null}}]),vertexShader:at.meshmatcap_vert,fragmentShader:at.meshmatcap_frag},points:{uniforms:jt([Re.points,Re.fog]),vertexShader:at.points_vert,fragmentShader:at.points_frag},dashed:{uniforms:jt([Re.common,Re.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:at.linedashed_vert,fragmentShader:at.linedashed_frag},depth:{uniforms:jt([Re.common,Re.displacementmap]),vertexShader:at.depth_vert,fragmentShader:at.depth_frag},normal:{uniforms:jt([Re.common,Re.bumpmap,Re.normalmap,Re.displacementmap,{opacity:{value:1}}]),vertexShader:at.meshnormal_vert,fragmentShader:at.meshnormal_frag},sprite:{uniforms:jt([Re.sprite,Re.fog]),vertexShader:at.sprite_vert,fragmentShader:at.sprite_frag},background:{uniforms:{uvTransform:{value:new je},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:at.background_vert,fragmentShader:at.background_frag},backgroundCube:{uniforms:{envMap:{value:null},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new je}},vertexShader:at.backgroundCube_vert,fragmentShader:at.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:at.cube_vert,fragmentShader:at.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:at.equirect_vert,fragmentShader:at.equirect_frag},distance:{uniforms:jt([Re.common,Re.displacementmap,{referencePosition:{value:new B},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:at.distance_vert,fragmentShader:at.distance_frag},shadow:{uniforms:jt([Re.lights,Re.fog,{color:{value:new st(0)},opacity:{value:1}}]),vertexShader:at.shadow_vert,fragmentShader:at.shadow_frag}};Hn.physical={uniforms:jt([Hn.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new je},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new je},clearcoatNormalScale:{value:new Me(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new je},diffuseRoughness:{value:0},diffuseRoughnessMap:{value:null},diffuseRoughnessMapTransform:{value:new je},dispersion:{value:0},retroreflectivity:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new je},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new je},sheen:{value:0},sheenColor:{value:new st(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new je},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new je},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new je},transmissionSamplerSize:{value:new Me},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new je},attenuationDistance:{value:0},attenuationColor:{value:new st(0)},specularColor:{value:new st(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new je},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new je},anisotropyVector:{value:new Me},anisotropyMap:{value:null},anisotropyMapTransform:{value:new je}}]),vertexShader:at.meshphysical_vert,fragmentShader:at.meshphysical_frag};var rl={r:0,b:0,g:0},X0=new St,Xd=new je;Xd.set(-1,0,0,0,1,0,0,0,1);function q0(i,e,t,n,s,r){let a=new st(0),o=s===!0?0:1,c,l,h=null,f=0,u=null;function d(w){let _=w.isScene===!0?w.background:null;if(_&&_.isTexture){let y=w.backgroundBlurriness>0;_=e.get(_,y)}return _}function m(w){let _=!1,y=d(w);y===null?p(a,o):y&&y.isColor&&(p(y,1),_=!0);let E=i.xr.getEnvironmentBlendMode();E==="additive"?t.buffers.color.setClear(0,0,0,1,r):E==="alpha-blend"&&t.buffers.color.setClear(0,0,0,0,r),(i.autoClear||_)&&(t.buffers.depth.setTest(!0),t.buffers.depth.setMask(!0),t.buffers.color.setMask(!0),i.clear(i.autoClearColor,i.autoClearDepth,i.autoClearStencil))}function b(w,_){let y=d(_);y&&y.isCubeTexture?(l===void 0&&(l=new ft(new Wt(1,1,1),new Bn({name:"BackgroundCubeMaterial",uniforms:Hi(Hn.backgroundCube.uniforms),vertexShader:Hn.backgroundCube.vertexShader,fragmentShader:Hn.backgroundCube.fragmentShader,side:on,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),l.geometry.deleteAttribute("normal"),l.geometry.deleteAttribute("uv"),l.onBeforeRender=function(E,A,x){this.matrixWorld.copyPosition(x.matrixWorld)},Object.defineProperty(l.material,"envMap",{get:function(){return this.uniforms.envMap.value}}),n.update(l)),l.material.uniforms.envMap.value=y,l.material.uniforms.backgroundBlurriness.value=_.backgroundBlurriness,l.material.uniforms.backgroundIntensity.value=_.backgroundIntensity,l.material.uniforms.backgroundRotation.value.setFromMatrix4(X0.makeRotationFromEuler(_.backgroundRotation)).transpose(),y.isRenderTargetTexture===!1&&l.material.uniforms.backgroundRotation.value.premultiply(Xd),l.material.toneMapped=ht.getTransfer(y.colorSpace)!==mt,(h!==y||f!==y.version||u!==i.toneMapping)&&(l.material.needsUpdate=!0,h=y,f=y.version,u=i.toneMapping),l.layers.enableAll(),w.unshift(l,l.geometry,l.material,0,0,null)):y&&y.isTexture&&(c===void 0&&(c=new ft(new ki(2,2),new Bn({name:"BackgroundMaterial",uniforms:Hi(Hn.background.uniforms),vertexShader:Hn.background.vertexShader,fragmentShader:Hn.background.fragmentShader,side:bi,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),c.geometry.deleteAttribute("normal"),Object.defineProperty(c.material,"map",{get:function(){return this.uniforms.t2D.value}}),n.update(c)),c.material.uniforms.t2D.value=y,c.material.uniforms.backgroundIntensity.value=_.backgroundIntensity,c.material.toneMapped=ht.getTransfer(y.colorSpace)!==mt,y.matrixAutoUpdate===!0&&y.updateMatrix(),c.material.uniforms.uvTransform.value.copy(y.matrix),(h!==y||f!==y.version||u!==i.toneMapping)&&(c.material.needsUpdate=!0,h=y,f=y.version,u=i.toneMapping),c.layers.enableAll(),w.unshift(c,c.geometry,c.material,0,0,null))}function p(w,_){w.getRGB(rl,kc(i)),t.buffers.color.setClear(rl.r,rl.g,rl.b,_,r)}function g(){l!==void 0&&(l.geometry.dispose(),l.material.dispose(),l=void 0),c!==void 0&&(c.geometry.dispose(),c.material.dispose(),c=void 0)}return{getClearColor:function(){return a},setClearColor:function(w,_=1){a.set(w),o=_,p(a,o)},getClearAlpha:function(){return o},setClearAlpha:function(w){o=w,p(a,o)},render:m,addToRenderList:b,dispose:g}}function Y0(i,e){let t=i.getParameter(i.MAX_VERTEX_ATTRIBS),n={},s=u(null),r=s,a=!1;function o(N,O,z,P,G){let J=!1,D=f(N,P,z,O);r!==D&&(r=D,l(r.object)),J=d(N,P,z,G),J&&m(N,P,z,G),G!==null&&e.update(G,i.ELEMENT_ARRAY_BUFFER),(J||a)&&(a=!1,y(N,O,z,P),G!==null&&i.bindBuffer(i.ELEMENT_ARRAY_BUFFER,e.get(G).buffer))}function c(){return i.createVertexArray()}function l(N){return i.bindVertexArray(N)}function h(N){return i.deleteVertexArray(N)}function f(N,O,z,P){let G=P.wireframe===!0,J=n[O.id];J===void 0&&(J={},n[O.id]=J);let D=N.isInstancedMesh===!0?N.id:0,K=J[D];K===void 0&&(K={},J[D]=K);let q=K[z.id];q===void 0&&(q={},K[z.id]=q);let j=q[G];return j===void 0&&(j=u(c()),q[G]=j),j}function u(N){let O=[],z=[],P=[];for(let G=0;G<t;G++)O[G]=0,z[G]=0,P[G]=0;return{geometry:null,program:null,wireframe:!1,newAttributes:O,enabledAttributes:z,attributeDivisors:P,object:N,attributes:{},index:null}}function d(N,O,z,P){let G=r.attributes,J=O.attributes,D=0,K=z.getAttributes();for(let q in K)if(K[q].location>=0){let se=G[q],oe=J[q];if(oe===void 0&&(q==="instanceMatrix"&&N.instanceMatrix&&(oe=N.instanceMatrix),q==="instanceColor"&&N.instanceColor&&(oe=N.instanceColor)),se===void 0||se.attribute!==oe||oe&&se.data!==oe.data)return!0;D++}return r.attributesNum!==D||r.index!==P}function m(N,O,z,P){let G={},J=O.attributes,D=0,K=z.getAttributes();for(let q in K)if(K[q].location>=0){let se=J[q];se===void 0&&(q==="instanceMatrix"&&N.instanceMatrix&&(se=N.instanceMatrix),q==="instanceColor"&&N.instanceColor&&(se=N.instanceColor));let oe={};oe.attribute=se,se&&se.data&&(oe.data=se.data),G[q]=oe,D++}r.attributes=G,r.attributesNum=D,r.index=P}function b(){let N=r.newAttributes;for(let O=0,z=N.length;O<z;O++)N[O]=0}function p(N){g(N,0)}function g(N,O){let z=r.newAttributes,P=r.enabledAttributes,G=r.attributeDivisors;z[N]=1,P[N]===0&&(i.enableVertexAttribArray(N),P[N]=1),G[N]!==O&&(i.vertexAttribDivisor(N,O),G[N]=O)}function w(){let N=r.newAttributes,O=r.enabledAttributes;for(let z=0,P=O.length;z<P;z++)O[z]!==N[z]&&(i.disableVertexAttribArray(z),O[z]=0)}function _(N,O,z,P,G,J,D){D===!0?i.vertexAttribIPointer(N,O,z,G,J):i.vertexAttribPointer(N,O,z,P,G,J)}function y(N,O,z,P){b();let G=P.attributes,J=z.getAttributes(),D=O.defaultAttributeValues;for(let K in J){let q=J[K];if(q.location>=0){let j=G[K];if(j===void 0&&(K==="instanceMatrix"&&N.instanceMatrix&&(j=N.instanceMatrix),K==="instanceColor"&&N.instanceColor&&(j=N.instanceColor)),j!==void 0){let se=j.normalized,oe=j.itemSize,de=e.get(j);if(de===void 0)continue;let H=de.buffer,he=de.type,ve=de.bytesPerElement,Ge=he===i.INT||he===i.UNSIGNED_INT||j.gpuType===yo;if(j.isInterleavedBufferAttribute){let Te=j.data,Be=Te.isInterleavedBuffer===!0?Te.stride:Te.itemSize,vt=j.offset;if(Te.isInstancedInterleavedBuffer||Te.isInstancedBufferAttribute){for(let Ve=0;Ve<q.locationSize;Ve++)g(q.location+Ve,Te.meshPerAttribute);N.isInstancedMesh!==!0&&P._maxInstanceCount===void 0&&(P._maxInstanceCount=Te.meshPerAttribute*Te.count)}else for(let Ve=0;Ve<q.locationSize;Ve++)p(q.location+Ve);i.bindBuffer(i.ARRAY_BUFFER,H);for(let Ve=0;Ve<q.locationSize;Ve++)_(q.location+Ve,oe/q.locationSize,he,se,Be*ve,(vt+oe/q.locationSize*Ve)*ve,Ge)}else{if(j.isInstancedBufferAttribute){for(let Te=0;Te<q.locationSize;Te++)g(q.location+Te,j.meshPerAttribute);N.isInstancedMesh!==!0&&P._maxInstanceCount===void 0&&(P._maxInstanceCount=j.meshPerAttribute*j.count)}else for(let Te=0;Te<q.locationSize;Te++)p(q.location+Te);i.bindBuffer(i.ARRAY_BUFFER,H);for(let Te=0;Te<q.locationSize;Te++)_(q.location+Te,oe/q.locationSize,he,se,oe*ve,oe/q.locationSize*Te*ve,Ge)}}else if(D!==void 0){let se=D[K];if(se!==void 0)switch(se.length){case 2:i.vertexAttrib2fv(q.location,se);break;case 3:i.vertexAttrib3fv(q.location,se);break;case 4:i.vertexAttrib4fv(q.location,se);break;default:i.vertexAttrib1fv(q.location,se)}}}}w()}function E(){C();for(let N in n){let O=n[N];for(let z in O){let P=O[z];for(let G in P){let J=P[G];for(let D in J)h(J[D].object),delete J[D];delete P[G]}}delete n[N]}}function A(N){if(n[N.id]===void 0)return;let O=n[N.id];for(let z in O){let P=O[z];for(let G in P){let J=P[G];for(let D in J)h(J[D].object),delete J[D];delete P[G]}}delete n[N.id]}function x(N){for(let O in n){let z=n[O];for(let P in z){let G=z[P];if(G[N.id]===void 0)continue;let J=G[N.id];for(let D in J)h(J[D].object),delete J[D];delete G[N.id]}}}function S(N){for(let O in n){let z=n[O],P=N.isInstancedMesh===!0?N.id:0,G=z[P];if(G!==void 0){for(let J in G){let D=G[J];for(let K in D)h(D[K].object),delete D[K];delete G[J]}delete z[P],Object.keys(z).length===0&&delete n[O]}}}function C(){R(),a=!0,r!==s&&(r=s,l(r.object))}function R(){s.geometry=null,s.program=null,s.wireframe=!1}return{setup:o,reset:C,resetDefaultState:R,dispose:E,releaseStatesOfGeometry:A,releaseStatesOfObject:S,releaseStatesOfProgram:x,initAttributes:b,enableAttribute:p,disableUnusedAttributes:w}}function Z0(i,e,t){let n;function s(c){n=c}function r(c,l){i.drawArrays(n,c,l),t.update(l,n,1)}function a(c,l,h){h!==0&&(i.drawArraysInstanced(n,c,l,h),t.update(l,n,h))}function o(c,l,h){if(h===0)return;e.get("WEBGL_multi_draw").multiDrawArraysWEBGL(n,c,0,l,0,h);let u=0;for(let d=0;d<h;d++)u+=l[d];t.update(u,n,1)}this.setMode=s,this.render=r,this.renderInstances=a,this.renderMultiDraw=o}function J0(i,e,t,n){let s;function r(){if(s!==void 0)return s;if(e.has("EXT_texture_filter_anisotropic")===!0){let x=e.get("EXT_texture_filter_anisotropic");s=i.getParameter(x.MAX_TEXTURE_MAX_ANISOTROPY_EXT)}else s=0;return s}function a(x){return!(x!==In&&n.convert(x)!==i.getParameter(i.IMPLEMENTATION_COLOR_READ_FORMAT))}function o(x){let S=x===Pn&&(e.has("EXT_color_buffer_half_float")||e.has("EXT_color_buffer_float"));return!(x!==cn&&x!==Nn&&!S&&n.convert(x)!==i.getParameter(i.IMPLEMENTATION_COLOR_READ_TYPE))}function c(x){if(x==="highp"){if(i.getShaderPrecisionFormat(i.VERTEX_SHADER,i.HIGH_FLOAT).precision>0&&i.getShaderPrecisionFormat(i.FRAGMENT_SHADER,i.HIGH_FLOAT).precision>0)return"highp";x="mediump"}return x==="mediump"&&i.getShaderPrecisionFormat(i.VERTEX_SHADER,i.MEDIUM_FLOAT).precision>0&&i.getShaderPrecisionFormat(i.FRAGMENT_SHADER,i.MEDIUM_FLOAT).precision>0?"mediump":"lowp"}let l=t.precision!==void 0?t.precision:"highp",h=c(l);h!==l&&(Xe("WebGLRenderer:",l,"not supported, using",h,"instead."),l=h);let f=t.reversedDepthBuffer===!0&&e.has("EXT_clip_control"),u=t.logarithmicDepthBuffer===!0&&f===!1;t.reversedDepthBuffer===!0&&f===!1&&Xe("WebGLRenderer: Unable to use reversed depth buffer due to missing EXT_clip_control extension. Fallback to default depth buffer."),t.logarithmicDepthBuffer===!0&&f===!0&&Xe("WebGLRenderer: Logarithmic depth buffer is ignored when reversed depth buffer is enabled.");let d=i.getParameter(i.MAX_TEXTURE_IMAGE_UNITS),m=i.getParameter(i.MAX_VERTEX_TEXTURE_IMAGE_UNITS),b=i.getParameter(i.MAX_TEXTURE_SIZE),p=i.getParameter(i.MAX_CUBE_MAP_TEXTURE_SIZE),g=i.getParameter(i.MAX_VERTEX_ATTRIBS),w=i.getParameter(i.MAX_VERTEX_UNIFORM_VECTORS),_=i.getParameter(i.MAX_VARYING_VECTORS),y=i.getParameter(i.MAX_FRAGMENT_UNIFORM_VECTORS),E=i.getParameter(i.MAX_SAMPLES),A=i.getParameter(i.SAMPLES);return{isWebGL2:!0,getMaxAnisotropy:r,getMaxPrecision:c,textureFormatReadable:a,textureTypeReadable:o,precision:l,logarithmicDepthBuffer:u,reversedDepthBuffer:f,maxTextures:d,maxVertexTextures:m,maxTextureSize:b,maxCubemapSize:p,maxAttributes:g,maxVertexUniforms:w,maxVaryings:_,maxFragmentUniforms:y,maxSamples:E,samples:A}}function $0(i){let e=this,t=null,n=0,s=!1,r=!1,a=new En,o=new je,c={value:null,needsUpdate:!1};this.uniform=c,this.numPlanes=0,this.numIntersection=0,this.init=function(f,u){let d=f.length!==0||u||n!==0||s;return s=u,n=f.length,d},this.beginShadows=function(){r=!0,h(null)},this.endShadows=function(){r=!1},this.setGlobalState=function(f,u){t=h(f,u,0)},this.setState=function(f,u,d){let m=f.clippingPlanes,b=f.clipIntersection,p=f.clipShadows,g=i.get(f);if(!s||m===null||m.length===0||r&&!p)r?h(null):l();else{let w=r?0:n,_=w*4,y=g.clippingState||null;c.value=y,y=h(m,u,_,d);for(let E=0;E!==_;++E)y[E]=t[E];g.clippingState=y,this.numIntersection=b?this.numPlanes:0,this.numPlanes+=w}};function l(){c.value!==t&&(c.value=t,c.needsUpdate=n>0),e.numPlanes=n,e.numIntersection=0}function h(f,u,d,m){let b=f!==null?f.length:0,p=null;if(b!==0){if(p=c.value,m!==!0||p===null){let g=d+b*4,w=u.matrixWorldInverse;o.getNormalMatrix(w),(p===null||p.length<g)&&(p=new Float32Array(g));for(let _=0,y=d;_!==b;++_,y+=4)a.copy(f[_]).applyMatrix4(w,o),a.normal.toArray(p,y),p[y+3]=a.constant}c.value=p,c.needsUpdate=!0}return e.numPlanes=b,e.numIntersection=0,p}}var kr=class extends pn{constructor(e=1,t={}){super(e,e,t),this.isWebGLCubeRenderTarget=!0;let n={width:e,height:e,depth:1},s=[n,n,n,n,n,n];this.texture=new lr(s),this._setTextureOptions(t),this.texture.isRenderTargetTexture=!0}fromEquirectangularTexture(e,t){this.texture.type=t.type,this.texture.colorSpace=t.colorSpace,this.texture.generateMipmaps=t.generateMipmaps,this.texture.minFilter=t.minFilter,this.texture.magFilter=t.magFilter;let n={uniforms:{tEquirect:{value:null}},vertexShader:`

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
			`},s=new Wt(5,5,5),r=new Bn({name:"CubemapFromEquirect",uniforms:Hi(n.uniforms),vertexShader:n.vertexShader,fragmentShader:n.fragmentShader,side:on,blending:Bi});r.uniforms.tEquirect.value=t;let a=new ft(s,r),o=t.minFilter;return t.minFilter===ni&&(t.minFilter=rn),new Es(1,10,this).update(e,a),t.minFilter=o,a.geometry.dispose(),a.material.dispose(),this}clear(e,t=!0,n=!0,s=!0){let r=e.getRenderTarget();for(let a=0;a<6;a++)e.setRenderTarget(this,a),e.clear(t,n,s);e.setRenderTarget(r)}},Sd=256,K0=3,j0=20,qd=256,Yd=16,Q0=3,ex=new B,tx=new st,ol=class i{constructor(e){this._renderer=e,this._cubeSize=0,this._sourceTarget=null,this._cubeCamera=new Es(1,10,null),this._boxMesh=new ft(new Wt(5,5,5),null),this._cubemapMaterial=null,this._equirectMaterial=null,this._blurMaterial=null,this._ggxMaterial=null,this._integrationMaterial=null}fromScene(e,t=0,n=.1,s=100,r={}){let{size:a=256,position:o=ex}=r,c=this._renderer;this._setSize(a);let l=this._allocateTarget(),h=this._getSourceTarget(!0);t>0&&(h.texture.mipmapsAutoUpdate=!1);let f=c.autoClear,u=c.autoClearColor,d=c.autoClearDepth,m=c.autoClearStencil,b=e.background;c.autoClear=!0,c.autoClearColor=!0,c.autoClearDepth=!0,c.autoClearStencil=!0,b===null&&(e.background=c.getClearColor(tx));let p=new Es(n,s,h);return p.position.copy(o),p.update(c,e),c.autoClear=f,c.autoClearColor=u,c.autoClearDepth=d,c.autoClearStencil=m,e.background=b,t>0&&(h.texture.mipmapsAutoUpdate=!0,this._blur(l,t)),this._applyPMREM(l),l}fromEquirectangular(e,t=null){return this._fromTexture(e,t)}fromCubemap(e,t=null){return this._fromTexture(e,t)}compileCubemapShader(){this._cubemapMaterial===null&&(this._cubemapMaterial=Ad(),this._compileMaterial(this._cubemapMaterial))}compileEquirectangularShader(){this._equirectMaterial===null&&(this._equirectMaterial=Ed(),this._compileMaterial(this._equirectMaterial))}dispose(){this._sourceTarget!==null&&this._sourceTarget.dispose(),this._cubemapMaterial!==null&&this._cubemapMaterial.dispose(),this._equirectMaterial!==null&&this._equirectMaterial.dispose(),this._blurMaterial!==null&&this._blurMaterial.dispose(),this._ggxMaterial!==null&&this._ggxMaterial.dispose(),this._integrationMaterial!==null&&this._integrationMaterial.dispose(),this._boxMesh.geometry.dispose()}static lodToRoughness(e,t){return t>0?1-Math.sqrt(1-e/t):0}_setSize(e){this._cubeSize=Math.max(Sd,ud(e))}_fromTexture(e,t){e.mapping===Gi||e.mapping===Cs?this._setSize(e.image.length===0?Sd:e.image[0].width||e.image[0].image.width):this._setSize(e.image.width/4);let n=t||this._allocateTarget();return this._textureToCubemap(e),this._applyPMREM(n),n}_allocateTarget(){let e=this._cubeSize,t=wd(e,!1,!1),n=Math.log2(e)-K0;for(let s=0;s<=n;s++)t.texture.mipmaps.push({width:e>>s,height:e>>s});return t.texture.name="PMREM",t.texture.isPMREMTexture=!0,t}_getSourceTarget(e=!1){let t=this._cubeSize,n=this._sourceTarget;return(n===null||n.width!==t||e&&n.depthBuffer===!1)&&(n!==null&&n.dispose(),this._sourceTarget=wd(t,!0,e)),this._sourceTarget}_compileMaterial(e){this._boxMesh.material=e,this._renderer.compile(this._boxMesh,this._cubeCamera.children[0])}_renderCube(e,t,n){let s=this._boxMesh,r=this._cubeCamera;s.material=n,r.renderTarget=e,r.activeMipmapLevel=t;let a=e.width>>t;e.viewport.set(0,0,a,a),r.update(this._renderer,s),e.viewport.set(0,0,e.width,e.height)}_textureToCubemap(e){let t;e.mapping===Gi||e.mapping===Cs?(this._cubemapMaterial===null&&(this._cubemapMaterial=Ad()),t=this._cubemapMaterial,t.uniforms.flipEnvMap.value=e.isRenderTargetTexture===!1?-1:1):(this._equirectMaterial===null&&(this._equirectMaterial=Ed()),t=this._equirectMaterial),t.uniforms.envMap.value=e,this._renderCube(this._getSourceTarget(),0,t)}_applyPMREM(e){this._ggxMaterial===null&&(this._ggxMaterial=nx(),this._integrationMaterial=ix());let t=this._cubeSize,n=e.texture.mipmaps.length-1,s=this._ggxMaterial.uniforms;s.envMap.value=this._sourceTarget.texture;let r=this._integrationMaterial.uniforms;r.envMap.value=this._sourceTarget.texture,r.sourceLod.value=Math.log2(t/Yd);for(let a=0;a<=n;a++){let o=i.lodToRoughness(a,n);if(a>n-Q0)r.roughness.value=o,this._renderCube(e,a,this._integrationMaterial);else{let c=o>0?Math.log2(t)+.5*Math.log2(6/(qd*Math.pow(o,4)))+.5:0;s.roughness.value=o,s.lodBias.value=c,this._renderCube(e,a,this._ggxMaterial)}}}_blur(e,t){this._blurMaterial===null&&(this._blurMaterial=sx());let n=this._blurMaterial,s=n.uniforms,r=this._sourceTarget;s.sigma.value=Math.min(t,Math.PI)/Math.SQRT2,s.envMap.value=r.texture,this._renderCube(e,0,n),s.envMap.value=e.texture,this._renderCube(r,0,n)}};function wd(i,e,t){return new kr(i,{minFilter:ni,generateMipmaps:e,type:Pn,colorSpace:Zs,depthBuffer:t})}function Br(i,e,t){return new Bn({name:i,uniforms:e,vertexShader:at.cube_vert,fragmentShader:t,side:on,blending:Bi,depthTest:!1,depthWrite:!1})}function nx(){return Br("PMREMGGXConvolution",{envMap:{value:null},roughness:{value:0},lodBias:{value:0}},`

		#define GGX_SAMPLES ${qd}u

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
	`)}function ix(){return Br("PMREMGGXIntegration",{envMap:{value:null},roughness:{value:0},sourceLod:{value:0},sourceSize:{value:Yd}},`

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
	`)}function sx(){return Br("PMREMSphericalGaussianBlur",{envMap:{value:null},sigma:{value:0}},`

		#define SAMPLES ${j0}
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
	`)}function Ed(){return Br("PMREMEquirectangularToCubemap",{envMap:{value:null}},`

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
	`)}function Ad(){return Br("PMREMCubemapToCubemap",{envMap:{value:null},flipEnvMap:{value:-1}},`

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float flipEnvMap;

		void main() {

			gl_FragColor = vec4( textureCube( envMap, vec3( flipEnvMap * vWorldDirection.x, vWorldDirection.yz ) ).rgb, 1.0 );

		}
	`)}function rx(i){let e=new WeakMap,t=new WeakMap,n=null;function s(u,d=!1){return u==null?null:d?a(u):r(u)}function r(u){if(u&&u.isTexture){let d=u.mapping;if(d===bo||d===vo)if(e.has(u)){let m=e.get(u).texture;return o(m,u.mapping)}else{let m=u.image;if(m&&m.height>0){let b=new kr(m.height);return b.fromEquirectangularTexture(i,u),e.set(u,b),u.addEventListener("dispose",l),o(b.texture,u.mapping)}else return null}}return u}function a(u){if(u&&u.isTexture&&u.isPMREMTexture!==!0){let d=u.mapping,m=d===bo||d===vo,b=d===Gi||d===Cs;if(m||b){let p=t.get(u),g=p!==void 0?p.texture.pmremVersion:0;if(u.isRenderTargetTexture&&u.pmremVersion!==g)return n===null&&(n=new ol(i)),p=m?n.fromEquirectangular(u,p):n.fromCubemap(u,p),p.texture.pmremVersion=u.pmremVersion,t.set(u,p),p.texture;if(p!==void 0)return p.texture;{let w=u.image;return m&&w&&w.height>0||b&&w&&c(w)?(n===null&&(n=new ol(i)),p=m?n.fromEquirectangular(u):n.fromCubemap(u),p.texture.pmremVersion=u.pmremVersion,t.set(u,p),u.addEventListener("dispose",h),p.texture):null}}}return u}function o(u,d){return d===bo?u.mapping=Gi:d===vo&&(u.mapping=Cs),u}function c(u){let d=0,m=6;for(let b=0;b<m;b++)u[b]!==void 0&&d++;return d===m}function l(u){let d=u.target;d.removeEventListener("dispose",l);let m=e.get(d);m!==void 0&&(e.delete(d),m.dispose())}function h(u){let d=u.target;d.removeEventListener("dispose",h);let m=t.get(d);m!==void 0&&(t.delete(d),m.dispose())}function f(){e=new WeakMap,t=new WeakMap,n!==null&&(n.dispose(),n=null)}return{get:s,dispose:f}}function ax(i){let e={};function t(n){if(e[n]!==void 0)return e[n];let s=i.getExtension(n);return e[n]=s,s}return{has:function(n){return t(n)!==null},init:function(){t("EXT_color_buffer_float"),t("WEBGL_clip_cull_distance"),t("OES_texture_float_linear"),t("EXT_color_buffer_half_float"),t("WEBGL_multisampled_render_to_texture"),t("WEBGL_render_shared_exponent")},get:function(n){let s=t(n);return s===null&&Ws("WebGLRenderer: "+n+" extension not supported."),s}}}function ox(i,e,t,n){let s={},r=new WeakMap,a=new FinalizationRegistry(m=>delete s[m]);function o(m){c(m.target)}function c(m){m.index!==null&&e.remove(m.index);for(let p in m.attributes)e.remove(m.attributes[p]);m.removeEventListener("dispose",o),delete s[m.id],a.unregister(m);let b=r.get(m);b&&(e.remove(b),r.delete(m)),n.releaseStatesOfGeometry(m),m.isInstancedBufferGeometry===!0&&delete m._maxInstanceCount,t.memory.geometries--}function l(m,b){return s[b.id]!==void 0||(b.addEventListener("dispose",o),s[b.id]=new WeakRef(b),a.register(b,b.id,b),t.memory.geometries++),b}function h(m){let b=m.attributes;for(let p in b)e.update(b[p],i.ARRAY_BUFFER)}function f(m){let b=m.index,p=m.attributes.position,g=0;if(p===void 0)return;let w=b!==null?b.array.length:p.array.length/3-1,_=p.count>=65535?ir:nr,y=new _(Math.ceil(w/3)*6,1),E=y.array;if(b!==null){let x=b.array;g=b.version;for(let S=0,C=0;S<w;S+=3){let R=x[S+0],N=x[S+1],O=x[S+2];E[C++]=R,E[C++]=N,E[C++]=N,E[C++]=O,E[C++]=O,E[C++]=R}}else{g=p.version;for(let x=0,S=0;x<w;x+=3){let C=x+0,R=x+1,N=x+2;E[S++]=C,E[S++]=R,E[S++]=R,E[S++]=N,E[S++]=N,E[S++]=C}}y.version=g;let A=r.get(m);A&&e.remove(A),r.set(m,y)}function u(m){let b=r.get(m);if(b){let p=m.index;p!==null&&b.version<p.version&&f(m)}else f(m);return r.get(m)}function d(){for(let m in s){let b=s[m].deref();b!==void 0&&c(b)}}return{get:l,update:h,getWireframeAttribute:u,dispose:d}}function lx(i,e,t){let n;function s(f){n=f}let r,a;function o(f){r=f.type,a=f.bytesPerElement}function c(f,u){i.drawElements(n,u,r,f*a),t.update(u,n,1)}function l(f,u,d){d!==0&&(i.drawElementsInstanced(n,u,r,f*a,d),t.update(u,n,d))}function h(f,u,d){if(d===0)return;e.get("WEBGL_multi_draw").multiDrawElementsWEBGL(n,u,0,r,f,0,d);let b=0;for(let p=0;p<d;p++)b+=u[p];t.update(b,n,1)}this.setMode=s,this.setIndex=o,this.render=c,this.renderInstances=l,this.renderMultiDraw=h}function cx(i){let e={geometries:0,textures:0},t={frame:0,calls:0,triangles:0,points:0,lines:0};function n(r,a,o){switch(t.calls++,a){case i.TRIANGLES:t.triangles+=o*(r/3);break;case i.LINES:t.lines+=o*(r/2);break;case i.LINE_STRIP:t.lines+=o*(r-1);break;case i.LINE_LOOP:t.lines+=o*r;break;case i.POINTS:t.points+=o*r;break;default:Ye("WebGLInfo: Unknown draw mode:",a);break}}function s(){t.calls=0,t.triangles=0,t.points=0,t.lines=0}return{memory:e,render:t,programs:null,autoReset:!0,reset:s,update:n}}function hx(i,e,t){let n=new WeakMap,s=new Ct;function r(a,o,c){let l=a.morphTargetInfluences,h=o.morphAttributes.position||o.morphAttributes.normal||o.morphAttributes.color,f=h!==void 0?h.length:0,u=n.get(o);if(u===void 0||u.count!==f){let C=function(){x.dispose(),n.delete(o),o.removeEventListener("dispose",C)};u!==void 0&&u.texture.dispose();let d=o.morphAttributes.position!==void 0,m=o.morphAttributes.normal!==void 0,b=o.morphAttributes.color!==void 0,p=o.morphAttributes.position||[],g=o.morphAttributes.normal||[],w=o.morphAttributes.color||[],_=0;d===!0&&(_=1),m===!0&&(_=2),b===!0&&(_=3);let y=o.attributes.position.count*_,E=1;y>e.maxTextureSize&&(E=Math.ceil(y/e.maxTextureSize),y=e.maxTextureSize);let A=new Float32Array(y*E*4*f),x=new js(A,y,E,f);x.type=Nn,x.needsUpdate=!0;let S=_*4;for(let R=0;R<f;R++){let N=p[R],O=g[R],z=w[R],P=y*E*4*R;for(let G=0;G<N.count;G++){let J=G*S;d===!0&&(s.fromBufferAttribute(N,G),A[P+J+0]=s.x,A[P+J+1]=s.y,A[P+J+2]=s.z,A[P+J+3]=0),m===!0&&(s.fromBufferAttribute(O,G),A[P+J+4]=s.x,A[P+J+5]=s.y,A[P+J+6]=s.z,A[P+J+7]=0),b===!0&&(s.fromBufferAttribute(z,G),A[P+J+8]=s.x,A[P+J+9]=s.y,A[P+J+10]=s.z,A[P+J+11]=z.itemSize===4?s.w:1)}}u={count:f,texture:x,size:new Me(y,E)},n.set(o,u),o.addEventListener("dispose",C)}if(a.isInstancedMesh===!0&&a.morphTexture!==null)c.getUniforms().setValue(i,"morphTexture",a.morphTexture,t);else{let d=0;for(let b=0;b<l.length;b++)d+=l[b];let m=o.morphTargetsRelative?1:1-d;c.getUniforms().setValue(i,"morphTargetBaseInfluence",m),c.getUniforms().setValue(i,"morphTargetInfluences",l)}c.getUniforms().setValue(i,"morphTargetsTexture",u.texture,t),c.getUniforms().setValue(i,"morphTargetsTextureSize",u.size)}return{update:r}}function ux(i,e,t,n,s){let r=new WeakMap;function a(l){let h=s.render.frame,f=l.geometry,u=e.get(l,f);if(r.get(u)!==h&&(e.update(u),r.set(u,h)),l.isInstancedMesh&&(l.hasEventListener("dispose",c)===!1&&l.addEventListener("dispose",c),r.get(l)!==h&&(t.update(l.instanceMatrix,i.ARRAY_BUFFER),l.instanceColor!==null&&t.update(l.instanceColor,i.ARRAY_BUFFER),r.set(l,h))),l.isSkinnedMesh){let d=l.skeleton;r.get(d)!==h&&(d.update(),r.set(d,h))}return u}function o(){r=new WeakMap}function c(l){let h=l.target;h.removeEventListener("dispose",c),n.releaseStatesOfObject(h),t.remove(h.instanceMatrix),h.instanceColor!==null&&t.remove(h.instanceColor)}return{update:a,dispose:o}}var dx={[xc]:"LINEAR_TONE_MAPPING",[bc]:"REINHARD_TONE_MAPPING",[vc]:"CINEON_TONE_MAPPING",[_c]:"ACES_FILMIC_TONE_MAPPING",[Mc]:"AGX_TONE_MAPPING",[Sc]:"NEUTRAL_TONE_MAPPING",[yc]:"CUSTOM_TONE_MAPPING"};function fx(i,e,t,n,s,r){let a=new pn(e,t,{type:i,depthBuffer:s,stencilBuffer:r,samples:n?4:0,storeMultisampledDepthBuffer:!1,storeMultisampledStencilBuffer:!1,resolveDepthBuffer:!1,resolveStencilBuffer:!1}),o=null,c=null,l=null,h=new mn;h.setAttribute("position",new Ft([-1,3,0,-1,-1,0,3,-1,0],3)),h.setAttribute("uv",new Ft([0,2,0,0,2,0],2));let f=new to({uniforms:{tDiffuse:{value:null}},vertexShader:`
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
			}`,depthTest:!1,depthWrite:!1}),u=new ft(h,f),d=new Tr(-1,1,1,-1,0,1),m=null,b=null,p=!1,g,w=null,_=[],y=!1;this.setSize=function(E,A){a.setSize(E,A),o!==null&&o.setSize(E,A),c!==null&&c.setSize(E,A);for(let x=0;x<_.length;x++){let S=_[x];S.setSize&&S.setSize(E,A)}},this.setEffects=function(E){_=E,y=_.length>0&&_[0].isRenderPass===!0;let A=a.width,x=a.height;_.length>0&&o===null&&(o=new pn(A,x,{type:Pn,depthBuffer:!1,stencilBuffer:!1}),c=new pn(A,x,{type:Pn,depthBuffer:!1,stencilBuffer:!1}));let S=s===!0&&_.some(C=>C.needsDepthTexture===!0);S!==(a.depthTexture!==null)&&(S===!0&&l===null&&(l=new ti(A,x),r===!0&&(l.format=ii,l.type=Vi)),a.dispose(),a.depthTexture=S?l:null,a.resolveDepthBuffer=S,a.storeMultisampledDepthBuffer=S);for(let C=0;C<_.length;C++){let R=_[C];R.setSize&&R.setSize(A,x),S&&R.needsDepthTexture===!0&&R.setDepthTexture&&R.setDepthTexture(l)}},this.begin=function(E,A){if(p||E.toneMapping===Gn&&_.length===0)return!1;if(w=A,A!==null){let x=A.width,S=A.height;(a.width!==x||a.height!==S)&&this.setSize(x,S)}return y===!1&&E.setRenderTarget(a),g=E.toneMapping,E.toneMapping=Gn,!0},this.hasRenderPass=function(){return y},this.end=function(E,A){E.toneMapping=g,p=!0;let x=a,S=o;for(let C=0;C<_.length;C++){let R=_[C];R.enabled!==!1&&(R.render(E,S,x,A),R.needsSwap!==!1&&(x=S,S=S===o?c:o))}if(m!==E.outputColorSpace||b!==E.toneMapping){m=E.outputColorSpace,b=E.toneMapping,f.defines={},ht.getTransfer(m)===mt&&(f.defines.SRGB_TRANSFER="");let C=dx[b];C&&(f.defines[C]=""),f.needsUpdate=!0}f.uniforms.tDiffuse.value=x.texture,E.setRenderTarget(w),E.render(u,d),w=null,p=!1},this.isCompositing=function(){return p},this.dispose=function(){a.dispose(),o!==null&&o.dispose(),c!==null&&c.dispose(),h.dispose(),f.dispose()}}var Zd=new an,Jd=new ti(1,1),$d=new cr(1),Kd=new js,jd=new Ga,Qd=new lr,Td=[],Cd=[],Rd=new Float32Array(16),Nd=new Float32Array(9),Pd=new Float32Array(4);function Ps(i,e,t){let n=i[0];if(n<=0||n>0)return i;let s=e*t,r=Td[s];if(r===void 0&&(r=new Float32Array(s),Td[s]=r),e!==0){n.toArray(r,0);for(let a=1,o=0;a!==e;++a)o+=t,i[a].toArray(r,o)}return r}function Ot(i,e){if(i.length!==e.length)return!1;for(let t=0,n=i.length;t<n;t++)if(i[t]!==e[t])return!1;return!0}function kt(i,e){for(let t=0,n=e.length;t<n;t++)i[t]=e[t]}function cl(i,e){let t=Cd[e];t===void 0&&(t=new Int32Array(e),Cd[e]=t);for(let n=0;n!==e;++n)t[n]=i.allocateTextureUnit();return t}function px(i,e){let t=this.cache;t[0]!==e&&(i.uniform1f(this.addr,e),t[0]=e)}function mx(i,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y)&&(i.uniform2f(this.addr,e.x,e.y),t[0]=e.x,t[1]=e.y);else{if(Ot(t,e))return;i.uniform2fv(this.addr,e),kt(t,e)}}function gx(i,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z)&&(i.uniform3f(this.addr,e.x,e.y,e.z),t[0]=e.x,t[1]=e.y,t[2]=e.z);else if(e.r!==void 0)(t[0]!==e.r||t[1]!==e.g||t[2]!==e.b)&&(i.uniform3f(this.addr,e.r,e.g,e.b),t[0]=e.r,t[1]=e.g,t[2]=e.b);else{if(Ot(t,e))return;i.uniform3fv(this.addr,e),kt(t,e)}}function xx(i,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z||t[3]!==e.w)&&(i.uniform4f(this.addr,e.x,e.y,e.z,e.w),t[0]=e.x,t[1]=e.y,t[2]=e.z,t[3]=e.w);else{if(Ot(t,e))return;i.uniform4fv(this.addr,e),kt(t,e)}}function bx(i,e){let t=this.cache,n=e.elements;if(n===void 0){if(Ot(t,e))return;i.uniformMatrix2fv(this.addr,!1,e),kt(t,e)}else{if(Ot(t,n))return;Pd.set(n),i.uniformMatrix2fv(this.addr,!1,Pd),kt(t,n)}}function vx(i,e){let t=this.cache,n=e.elements;if(n===void 0){if(Ot(t,e))return;i.uniformMatrix3fv(this.addr,!1,e),kt(t,e)}else{if(Ot(t,n))return;Nd.set(n),i.uniformMatrix3fv(this.addr,!1,Nd),kt(t,n)}}function _x(i,e){let t=this.cache,n=e.elements;if(n===void 0){if(Ot(t,e))return;i.uniformMatrix4fv(this.addr,!1,e),kt(t,e)}else{if(Ot(t,n))return;Rd.set(n),i.uniformMatrix4fv(this.addr,!1,Rd),kt(t,n)}}function yx(i,e){let t=this.cache;t[0]!==e&&(i.uniform1i(this.addr,e),t[0]=e)}function Mx(i,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y)&&(i.uniform2i(this.addr,e.x,e.y),t[0]=e.x,t[1]=e.y);else{if(Ot(t,e))return;i.uniform2iv(this.addr,e),kt(t,e)}}function Sx(i,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z)&&(i.uniform3i(this.addr,e.x,e.y,e.z),t[0]=e.x,t[1]=e.y,t[2]=e.z);else{if(Ot(t,e))return;i.uniform3iv(this.addr,e),kt(t,e)}}function wx(i,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z||t[3]!==e.w)&&(i.uniform4i(this.addr,e.x,e.y,e.z,e.w),t[0]=e.x,t[1]=e.y,t[2]=e.z,t[3]=e.w);else{if(Ot(t,e))return;i.uniform4iv(this.addr,e),kt(t,e)}}function Ex(i,e){let t=this.cache;t[0]!==e&&(i.uniform1ui(this.addr,e),t[0]=e)}function Ax(i,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y)&&(i.uniform2ui(this.addr,e.x,e.y),t[0]=e.x,t[1]=e.y);else{if(Ot(t,e))return;i.uniform2uiv(this.addr,e),kt(t,e)}}function Tx(i,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z)&&(i.uniform3ui(this.addr,e.x,e.y,e.z),t[0]=e.x,t[1]=e.y,t[2]=e.z);else{if(Ot(t,e))return;i.uniform3uiv(this.addr,e),kt(t,e)}}function Cx(i,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z||t[3]!==e.w)&&(i.uniform4ui(this.addr,e.x,e.y,e.z,e.w),t[0]=e.x,t[1]=e.y,t[2]=e.z,t[3]=e.w);else{if(Ot(t,e))return;i.uniform4uiv(this.addr,e),kt(t,e)}}function hl(i){return i.version===0&&(i.compareFunction=Dc,i.needsUpdate=!0),i}function Rx(i,e,t){let n=this.cache,s=t.allocateTextureUnit();n[0]!==s&&(i.uniform1i(this.addr,s),n[0]=s);let r;this.type===i.SAMPLER_2D_SHADOW?r=hl(Jd):r=Zd,t.setTexture2D(e||r,s)}function Nx(i,e,t){let n=this.cache,s=t.allocateTextureUnit();n[0]!==s&&(i.uniform1i(this.addr,s),n[0]=s),t.setTexture3D(e||jd,s)}function Px(i,e,t){let n=this.cache,s=t.allocateTextureUnit();n[0]!==s&&(i.uniform1i(this.addr,s),n[0]=s);let r;this.type===i.SAMPLER_CUBE_SHADOW?r=hl($d):r=Qd,t.setTextureCube(e||r,s)}function Ix(i,e,t){let n=this.cache,s=t.allocateTextureUnit();n[0]!==s&&(i.uniform1i(this.addr,s),n[0]=s),t.setTexture2DArray(e||Kd,s)}function Lx(i){switch(i){case 5126:return px;case 35664:return mx;case 35665:return gx;case 35666:return xx;case 35674:return bx;case 35675:return vx;case 35676:return _x;case 5124:case 35670:return yx;case 35667:case 35671:return Mx;case 35668:case 35672:return Sx;case 35669:case 35673:return wx;case 5125:return Ex;case 36294:return Ax;case 36295:return Tx;case 36296:return Cx;case 35678:case 36198:case 36298:case 36306:case 35682:return Rx;case 35679:case 36299:case 36307:return Nx;case 35680:case 36300:case 36308:case 36293:return Px;case 36289:case 36303:case 36311:case 36292:return Ix}}function Dx(i,e){i.uniform1fv(this.addr,e)}function Ux(i,e){let t=Ps(e,this.size,2);i.uniform2fv(this.addr,t)}function Fx(i,e){let t=Ps(e,this.size,3);i.uniform3fv(this.addr,t)}function Ox(i,e){let t=Ps(e,this.size,4);i.uniform4fv(this.addr,t)}function kx(i,e){let t=Ps(e,this.size,4);i.uniformMatrix2fv(this.addr,!1,t)}function Bx(i,e){let t=Ps(e,this.size,9);i.uniformMatrix3fv(this.addr,!1,t)}function zx(i,e){let t=Ps(e,this.size,16);i.uniformMatrix4fv(this.addr,!1,t)}function Gx(i,e){i.uniform1iv(this.addr,e)}function Vx(i,e){i.uniform2iv(this.addr,e)}function Hx(i,e){i.uniform3iv(this.addr,e)}function Wx(i,e){i.uniform4iv(this.addr,e)}function Xx(i,e){i.uniform1uiv(this.addr,e)}function qx(i,e){i.uniform2uiv(this.addr,e)}function Yx(i,e){i.uniform3uiv(this.addr,e)}function Zx(i,e){i.uniform4uiv(this.addr,e)}function Jx(i,e,t){let n=this.cache,s=e.length,r=cl(t,s);Ot(n,r)||(i.uniform1iv(this.addr,r),kt(n,r));let a;this.type===i.SAMPLER_2D_SHADOW?a=hl(Jd):a=Zd;for(let o=0;o!==s;++o)t.setTexture2D(e[o]||a,r[o])}function $x(i,e,t){let n=this.cache,s=e.length,r=cl(t,s);Ot(n,r)||(i.uniform1iv(this.addr,r),kt(n,r));for(let a=0;a!==s;++a)t.setTexture3D(e[a]||jd,r[a])}function Kx(i,e,t){let n=this.cache,s=e.length,r=cl(t,s);Ot(n,r)||(i.uniform1iv(this.addr,r),kt(n,r));let a;this.type===i.SAMPLER_CUBE_SHADOW?a=hl($d):a=Qd;for(let o=0;o!==s;++o)t.setTextureCube(e[o]||a,r[o])}function jx(i,e,t){let n=this.cache,s=e.length,r=cl(t,s);Ot(n,r)||(i.uniform1iv(this.addr,r),kt(n,r));for(let a=0;a!==s;++a)t.setTexture2DArray(e[a]||Kd,r[a])}function Qx(i){switch(i){case 5126:return Dx;case 35664:return Ux;case 35665:return Fx;case 35666:return Ox;case 35674:return kx;case 35675:return Bx;case 35676:return zx;case 5124:case 35670:return Gx;case 35667:case 35671:return Vx;case 35668:case 35672:return Hx;case 35669:case 35673:return Wx;case 5125:return Xx;case 36294:return qx;case 36295:return Yx;case 36296:return Zx;case 35678:case 36198:case 36298:case 36306:case 35682:return Jx;case 35679:case 36299:case 36307:return $x;case 35680:case 36300:case 36308:case 36293:return Kx;case 36289:case 36303:case 36311:case 36292:return jx}}var Wc=class{constructor(e,t,n){this.id=e,this.addr=n,this.cache=[],this.type=t.type,this.setValue=Lx(t.type)}},Xc=class{constructor(e,t,n){this.id=e,this.addr=n,this.cache=[],this.type=t.type,this.size=t.size,this.setValue=Qx(t.type)}},qc=class{constructor(e){this.id=e,this.seq=[],this.map={}}setValue(e,t,n){let s=this.seq;for(let r=0,a=s.length;r!==a;++r){let o=s[r];o.setValue(e,t[o.id],n)}}},Vc=/(\w+)(\])?(\[|\.)?/g;function Id(i,e){i.seq.push(e),i.map[e.id]=e}function eb(i,e,t){let n=i.name,s=n.length;for(Vc.lastIndex=0;;){let r=Vc.exec(n),a=Vc.lastIndex,o=r[1],c=r[2]==="]",l=r[3];if(c&&(o=o|0),l===void 0||l==="["&&a+2===s){Id(t,l===void 0?new Wc(o,i,e):new Xc(o,i,e));break}else{let f=t.map[o];f===void 0&&(f=new qc(o),Id(t,f)),t=f}}}var Ns=class{constructor(e,t){this.seq=[],this.map={};let n=e.getProgramParameter(t,e.ACTIVE_UNIFORMS);for(let a=0;a<n;++a){let o=e.getActiveUniform(t,a),c=e.getUniformLocation(t,o.name);eb(o,c,this)}let s=[],r=[];for(let a of this.seq)a.type===e.SAMPLER_2D_SHADOW||a.type===e.SAMPLER_CUBE_SHADOW||a.type===e.SAMPLER_2D_ARRAY_SHADOW?s.push(a):r.push(a);s.length>0&&(this.seq=s.concat(r))}setValue(e,t,n,s){let r=this.map[t];r!==void 0&&r.setValue(e,n,s)}setOptional(e,t,n){let s=t[n];s!==void 0&&this.setValue(e,n,s)}static upload(e,t,n,s){for(let r=0,a=t.length;r!==a;++r){let o=t[r],c=n[o.id];c.needsUpdate!==!1&&o.setValue(e,c.value,s)}}static seqWithValue(e,t){let n=[];for(let s=0,r=e.length;s!==r;++s){let a=e[s];a.id in t&&n.push(a)}return n}};function Ld(i,e,t){let n=i.createShader(e);return i.shaderSource(n,t),i.compileShader(n),n}var tb=37297,nb=0;function ib(i,e){let t=i.split(`
`),n=[],s=Math.max(e-6,0),r=Math.min(e+6,t.length);for(let a=s;a<r;a++){let o=a+1;n.push(`${o===e?">":" "} ${o}: ${t[a]}`)}return n.join(`
`)}var Dd=new je;function sb(i){ht._getMatrix(Dd,ht.workingColorSpace,i);let e=`mat3( ${Dd.elements.map(t=>t.toFixed(4))} )`;switch(ht.getTransfer(i)){case Js:return[e,"LinearTransferOETF"];case mt:return[e,"sRGBTransferOETF"];default:return Xe("WebGLProgram: Unsupported color space: ",i),[e,"LinearTransferOETF"]}}function Ud(i,e,t){let n=i.getShaderParameter(e,i.COMPILE_STATUS),r=(i.getShaderInfoLog(e)||"").trim();if(n&&r==="")return"";let a=/ERROR: 0:(\d+)/.exec(r);if(a){let o=parseInt(a[1]);return t.toUpperCase()+`

`+r+`

`+ib(i.getShaderSource(e),o)}else return r}function rb(i,e){let t=sb(e);return[`vec4 ${i}( vec4 value ) {`,`	return ${t[1]}( vec4( ${t[0]} * value.rgb, value.a ) );`,"}"].join(`
`)}var ab={[xc]:"Linear",[bc]:"Reinhard",[vc]:"Cineon",[_c]:"ACESFilmic",[Mc]:"AgX",[Sc]:"Neutral",[yc]:"Custom"};function ob(i,e){let t=ab[e];return t===void 0?(Xe("WebGLProgram: Unsupported toneMapping:",e),"vec3 "+i+"( vec3 color ) { return LinearToneMapping( color ); }"):"vec3 "+i+"( vec3 color ) { return "+t+"ToneMapping( color ); }"}var al=new B;function lb(){ht.getLuminanceCoefficients(al);let i=al.x.toFixed(4),e=al.y.toFixed(4),t=al.z.toFixed(4);return["float luminance( const in vec3 rgb ) {",`	const vec3 weights = vec3( ${i}, ${e}, ${t} );`,"	return dot( weights, rgb );","}"].join(`
`)}function cb(i){return[i.extensionClipCullDistance?"#extension GL_ANGLE_clip_cull_distance : require":"",i.extensionMultiDraw?"#extension GL_ANGLE_multi_draw : require":""].filter(Or).join(`
`)}function hb(i){let e=[];for(let t in i){let n=i[t];n!==!1&&e.push("#define "+t+" "+n)}return e.join(`
`)}function ub(i,e){let t={},n=i.getProgramParameter(e,i.ACTIVE_ATTRIBUTES);for(let s=0;s<n;s++){let r=i.getActiveAttrib(e,s),a=r.name,o=1;r.type===i.FLOAT_MAT2&&(o=2),r.type===i.FLOAT_MAT3&&(o=3),r.type===i.FLOAT_MAT4&&(o=4),t[a]={type:r.type,location:i.getAttribLocation(e,a),locationSize:o}}return t}function Or(i){return i!==""}function Fd(i,e){let t=e.numSpotLightShadows+e.numSpotLightMaps-e.numSpotLightShadowsWithMaps;return i.replace(/NUM_SUN_LIGHTS/g,e.numSunLights).replace(/NUM_DIR_LIGHTS/g,e.numDirLights).replace(/NUM_SPOT_LIGHTS/g,e.numSpotLights).replace(/NUM_SPOT_LIGHT_MAPS/g,e.numSpotLightMaps).replace(/NUM_SPOT_LIGHT_COORDS/g,t).replace(/NUM_RECT_AREA_LIGHTS/g,e.numRectAreaLights).replace(/NUM_POINT_LIGHTS/g,e.numPointLights).replace(/NUM_HEMI_LIGHTS/g,e.numHemiLights).replace(/NUM_SUN_LIGHT_SHADOWS/g,e.numSunLightShadows).replace(/NUM_DIR_LIGHT_SHADOWS/g,e.numDirLightShadows).replace(/NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS/g,e.numSpotLightShadowsWithMaps).replace(/NUM_SPOT_LIGHT_SHADOWS/g,e.numSpotLightShadows).replace(/NUM_POINT_LIGHT_SHADOWS/g,e.numPointLightShadows).replace(/NUM_LIGHT_PROBE_GRIDS/g,e.numLightProbeGrids)}function Od(i,e){return i.replace(/NUM_CLIPPING_PLANES/g,e.numClippingPlanes).replace(/UNION_CLIPPING_PLANES/g,e.numClippingPlanes-e.numClipIntersection)}var db=/^[ \t]*#include +<([\w\d./]+)>/gm;function Yc(i){return i.replace(db,fb)}function fb(i,e){let t=at[e];if(t===void 0)throw new Error("THREE.WebGLProgram: Can not resolve #include <"+e+">");return Yc(t)}var pb=/#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g;function kd(i){return i.replace(pb,mb)}function mb(i,e,t,n){let s="";for(let r=parseInt(e);r<parseInt(t);r++)s+=n.replace(/\[\s*i\s*\]/g,"[ "+r+" ]").replace(/UNROLLED_LOOP_INDEX/g,r);return s}function Bd(i){let e=`precision ${i.precision} float;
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
#define LOW_PRECISION`),e}var gb={[Cr]:"SHADOWMAP_TYPE_PCF",[As]:"SHADOWMAP_TYPE_VSM"};function xb(i){return gb[i.shadowMapType]||"SHADOWMAP_TYPE_BASIC"}var bb={[Cs]:"ENVMAP_MODE_REFRACTION"};function vb(i){return i.envMap===!1?"ENVMAP_MODE_REFLECTION":bb[i.envMapMode]||"ENVMAP_MODE_REFLECTION"}var _b={[gc]:"ENVMAP_BLENDING_MULTIPLY",[$u]:"ENVMAP_BLENDING_MIX",[Ku]:"ENVMAP_BLENDING_ADD"};function yb(i){return i.envMap===!1?"ENVMAP_BLENDING_NONE":_b[i.combine]||"ENVMAP_BLENDING_NONE"}function Mb(i,e,t,n){let s=i.getContext(),r=t.defines,a=t.vertexShader,o=t.fragmentShader,c=xb(t),l=t.envMapPMREM===!0?"ENVMAP_TYPE_PMREM":"ENVMAP_TYPE_CUBE",h=vb(t),f=yb(t),u=cb(t),d=hb(r),m=s.createProgram(),b,p,g=t.glslVersion?"#version "+t.glslVersion+`
`:"";t.isRawShaderMaterial?(b=["#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,d].filter(Or).join(`
`),b.length>0&&(b+=`
`),p=["#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,d].filter(Or).join(`
`),p.length>0&&(p+=`
`)):(b=[Bd(t),"#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,d,t.extensionClipCullDistance?"#define USE_CLIP_DISTANCE":"",t.batching?"#define USE_BATCHING":"",t.batchingColor?"#define USE_BATCHING_COLOR":"",t.instancing?"#define USE_INSTANCING":"",t.instancingColor?"#define USE_INSTANCING_COLOR":"",t.instancingMorph?"#define USE_INSTANCING_MORPH":"",t.useFog&&t.fog?"#define USE_FOG":"",t.useFog&&t.fogExp2?"#define FOG_EXP2":"",t.map?"#define USE_MAP":"",t.envMap?"#define USE_ENVMAP":"",t.envMap?"#define "+h:"",t.lightMap?"#define USE_LIGHTMAP":"",t.aoMap?"#define USE_AOMAP":"",t.bumpMap?"#define USE_BUMPMAP":"",t.normalMap?"#define USE_NORMALMAP":"",t.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",t.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",t.displacementMap?"#define USE_DISPLACEMENTMAP":"",t.emissiveMap?"#define USE_EMISSIVEMAP":"",t.anisotropy?"#define USE_ANISOTROPY":"",t.anisotropyMap?"#define USE_ANISOTROPYMAP":"",t.clearcoatMap?"#define USE_CLEARCOATMAP":"",t.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",t.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",t.diffuseRoughnessMap?"#define USE_DIFFUSE_ROUGHNESSMAP":"",t.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",t.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",t.specularMap?"#define USE_SPECULARMAP":"",t.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",t.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",t.roughnessMap?"#define USE_ROUGHNESSMAP":"",t.metalnessMap?"#define USE_METALNESSMAP":"",t.alphaMap?"#define USE_ALPHAMAP":"",t.alphaHash?"#define USE_ALPHAHASH":"",t.transmission?"#define USE_TRANSMISSION":"",t.transmissionMap?"#define USE_TRANSMISSIONMAP":"",t.thicknessMap?"#define USE_THICKNESSMAP":"",t.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",t.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",t.mapUv?"#define MAP_UV "+t.mapUv:"",t.alphaMapUv?"#define ALPHAMAP_UV "+t.alphaMapUv:"",t.lightMapUv?"#define LIGHTMAP_UV "+t.lightMapUv:"",t.aoMapUv?"#define AOMAP_UV "+t.aoMapUv:"",t.emissiveMapUv?"#define EMISSIVEMAP_UV "+t.emissiveMapUv:"",t.bumpMapUv?"#define BUMPMAP_UV "+t.bumpMapUv:"",t.normalMapUv?"#define NORMALMAP_UV "+t.normalMapUv:"",t.displacementMapUv?"#define DISPLACEMENTMAP_UV "+t.displacementMapUv:"",t.metalnessMapUv?"#define METALNESSMAP_UV "+t.metalnessMapUv:"",t.roughnessMapUv?"#define ROUGHNESSMAP_UV "+t.roughnessMapUv:"",t.anisotropyMapUv?"#define ANISOTROPYMAP_UV "+t.anisotropyMapUv:"",t.clearcoatMapUv?"#define CLEARCOATMAP_UV "+t.clearcoatMapUv:"",t.clearcoatNormalMapUv?"#define CLEARCOAT_NORMALMAP_UV "+t.clearcoatNormalMapUv:"",t.clearcoatRoughnessMapUv?"#define CLEARCOAT_ROUGHNESSMAP_UV "+t.clearcoatRoughnessMapUv:"",t.diffuseRoughnessMapUv?"#define DIFFUSE_ROUGHNESSMAP_UV "+t.diffuseRoughnessMapUv:"",t.iridescenceMapUv?"#define IRIDESCENCEMAP_UV "+t.iridescenceMapUv:"",t.iridescenceThicknessMapUv?"#define IRIDESCENCE_THICKNESSMAP_UV "+t.iridescenceThicknessMapUv:"",t.sheenColorMapUv?"#define SHEEN_COLORMAP_UV "+t.sheenColorMapUv:"",t.sheenRoughnessMapUv?"#define SHEEN_ROUGHNESSMAP_UV "+t.sheenRoughnessMapUv:"",t.specularMapUv?"#define SPECULARMAP_UV "+t.specularMapUv:"",t.specularColorMapUv?"#define SPECULAR_COLORMAP_UV "+t.specularColorMapUv:"",t.specularIntensityMapUv?"#define SPECULAR_INTENSITYMAP_UV "+t.specularIntensityMapUv:"",t.transmissionMapUv?"#define TRANSMISSIONMAP_UV "+t.transmissionMapUv:"",t.thicknessMapUv?"#define THICKNESSMAP_UV "+t.thicknessMapUv:"",t.vertexTangents&&t.flatShading===!1?"#define USE_TANGENT":"",t.vertexNormals?"#define HAS_NORMAL":"",t.vertexColors?"#define USE_COLOR":"",t.vertexAlphas?"#define USE_COLOR_ALPHA":"",t.vertexUv1s?"#define USE_UV1":"",t.vertexUv2s?"#define USE_UV2":"",t.vertexUv3s?"#define USE_UV3":"",t.pointsUvs?"#define USE_POINTS_UV":"",t.flatShading?"#define FLAT_SHADED":"",t.skinning?"#define USE_SKINNING":"",t.morphTargets?"#define USE_MORPHTARGETS":"",t.morphNormals&&t.flatShading===!1?"#define USE_MORPHNORMALS":"",t.morphColors?"#define USE_MORPHCOLORS":"",t.morphTargetsCount>0?"#define MORPHTARGETS_TEXTURE_STRIDE "+t.morphTextureStride:"",t.morphTargetsCount>0?"#define MORPHTARGETS_COUNT "+t.morphTargetsCount:"",t.doubleSided?"#define DOUBLE_SIDED":"",t.flipSided?"#define FLIP_SIDED":"",t.shadowMapEnabled?"#define USE_SHADOWMAP":"",t.shadowMapEnabled?"#define "+c:"",t.sizeAttenuation?"#define USE_SIZEATTENUATION":"",t.numLightProbes>0?"#define USE_LIGHT_PROBES":"",t.logarithmicDepthBuffer?"#define USE_LOGARITHMIC_DEPTH_BUFFER":"",t.reversedDepthBuffer?"#define USE_REVERSED_DEPTH_BUFFER":"","uniform mat4 modelMatrix;","uniform mat4 modelViewMatrix;","uniform mat4 projectionMatrix;","uniform mat4 viewMatrix;","uniform mat3 normalMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;","#ifdef USE_INSTANCING","	attribute mat4 instanceMatrix;","#endif","#ifdef USE_INSTANCING_COLOR","	attribute vec3 instanceColor;","#endif","#ifdef USE_INSTANCING_MORPH","	uniform sampler2D morphTexture;","#endif","attribute vec3 position;","attribute vec3 normal;","attribute vec2 uv;","#ifdef USE_UV1","	attribute vec2 uv1;","#endif","#ifdef USE_UV2","	attribute vec2 uv2;","#endif","#ifdef USE_UV3","	attribute vec2 uv3;","#endif","#ifdef USE_TANGENT","	attribute vec4 tangent;","#endif","#if defined( USE_COLOR_ALPHA )","	attribute vec4 color;","#elif defined( USE_COLOR )","	attribute vec3 color;","#endif","#ifdef USE_SKINNING","	attribute vec4 skinIndex;","	attribute vec4 skinWeight;","#endif",`
`].filter(Or).join(`
`),p=[Bd(t),"#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,d,t.useFog&&t.fog?"#define USE_FOG":"",t.useFog&&t.fogExp2?"#define FOG_EXP2":"",t.alphaToCoverage?"#define ALPHA_TO_COVERAGE":"",t.map?"#define USE_MAP":"",t.matcap?"#define USE_MATCAP":"",t.envMap?"#define USE_ENVMAP":"",t.envMap?"#define "+l:"",t.envMap?"#define "+h:"",t.envMap?"#define "+f:"",t.envMapPMREM?"#define ENVMAP_MAX_LOD "+t.envMapMaxLod+".0":"",t.envMapPMREM?"#define ENVMAP_SIZE "+t.envMapSize+".0":"",t.lightMap?"#define USE_LIGHTMAP":"",t.aoMap?"#define USE_AOMAP":"",t.bumpMap?"#define USE_BUMPMAP":"",t.normalMap?"#define USE_NORMALMAP":"",t.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",t.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",t.packedNormalMap?"#define USE_PACKED_NORMALMAP":"",t.emissiveMap?"#define USE_EMISSIVEMAP":"",t.anisotropy?"#define USE_ANISOTROPY":"",t.anisotropyMap?"#define USE_ANISOTROPYMAP":"",t.clearcoat?"#define USE_CLEARCOAT":"",t.clearcoatMap?"#define USE_CLEARCOATMAP":"",t.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",t.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",t.diffuseRoughness?"#define USE_DIFFUSE_ROUGHNESS":"",t.diffuseRoughnessMap?"#define USE_DIFFUSE_ROUGHNESSMAP":"",t.dispersion?"#define USE_DISPERSION":"",t.retroreflection?"#define USE_RETROREFLECTION":"",t.iridescence?"#define USE_IRIDESCENCE":"",t.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",t.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",t.specularMap?"#define USE_SPECULARMAP":"",t.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",t.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",t.roughnessMap?"#define USE_ROUGHNESSMAP":"",t.metalnessMap?"#define USE_METALNESSMAP":"",t.alphaMap?"#define USE_ALPHAMAP":"",t.alphaTest?"#define USE_ALPHATEST":"",t.alphaHash?"#define USE_ALPHAHASH":"",t.sheen?"#define USE_SHEEN":"",t.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",t.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",t.transmission?"#define USE_TRANSMISSION":"",t.transmissionMap?"#define USE_TRANSMISSIONMAP":"",t.thicknessMap?"#define USE_THICKNESSMAP":"",t.vertexTangents&&t.flatShading===!1?"#define USE_TANGENT":"",t.vertexColors||t.instancingColor?"#define USE_COLOR":"",t.vertexAlphas||t.batchingColor?"#define USE_COLOR_ALPHA":"",t.vertexUv1s?"#define USE_UV1":"",t.vertexUv2s?"#define USE_UV2":"",t.vertexUv3s?"#define USE_UV3":"",t.pointsUvs?"#define USE_POINTS_UV":"",t.gradientMap?"#define USE_GRADIENTMAP":"",t.flatShading?"#define FLAT_SHADED":"",t.doubleSided?"#define DOUBLE_SIDED":"",t.flipSided?"#define FLIP_SIDED":"",t.shadowMapEnabled?"#define USE_SHADOWMAP":"",t.shadowMapEnabled?"#define "+c:"",t.premultipliedAlpha?"#define PREMULTIPLIED_ALPHA":"",t.numLightProbes>0?"#define USE_LIGHT_PROBES":"",t.decodeVideoTexture?"#define DECODE_VIDEO_TEXTURE":"",t.decodeVideoTextureEmissive?"#define DECODE_VIDEO_TEXTURE_EMISSIVE":"",t.logarithmicDepthBuffer?"#define USE_LOGARITHMIC_DEPTH_BUFFER":"",t.reversedDepthBuffer?"#define USE_REVERSED_DEPTH_BUFFER":"","uniform mat4 viewMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;",t.toneMapping!==Gn?"#define TONE_MAPPING":"",t.toneMapping!==Gn?at.tonemapping_pars_fragment:"",t.toneMapping!==Gn?ob("toneMapping",t.toneMapping):"",t.dithering?"#define DITHERING":"",t.opaque?"#define OPAQUE":"",at.colorspace_pars_fragment,rb("linearToOutputTexel",t.outputColorSpace),lb(),t.useDepthPacking?"#define DEPTH_PACKING "+t.depthPacking:"",`
`].filter(Or).join(`
`)),a=Yc(a),a=Fd(a,t),a=Od(a,t),o=Yc(o),o=Fd(o,t),o=Od(o,t),a=kd(a),o=kd(o),t.isRawShaderMaterial!==!0&&(g=`#version 300 es
`,b=[u,"#define attribute in","#define varying out","#define texture2D texture"].join(`
`)+`
`+b,p=["#define varying in",t.glslVersion===Fc?"":"layout(location = 0) out highp vec4 pc_fragColor;",t.glslVersion===Fc?"":"#define gl_FragColor pc_fragColor","#define gl_FragDepthEXT gl_FragDepth","#define texture2D texture","#define textureCube texture","#define texture2DProj textureProj","#define texture2DLodEXT textureLod","#define texture2DProjLodEXT textureProjLod","#define textureCubeLodEXT textureLod","#define texture2DGradEXT textureGrad","#define texture2DProjGradEXT textureProjGrad","#define textureCubeGradEXT textureGrad"].join(`
`)+`
`+p);let w=g+b+a,_=g+p+o,y=Ld(s,s.VERTEX_SHADER,w),E=Ld(s,s.FRAGMENT_SHADER,_);s.attachShader(m,y),s.attachShader(m,E),t.index0AttributeName!==void 0?s.bindAttribLocation(m,0,t.index0AttributeName):t.hasPositionAttribute===!0&&s.bindAttribLocation(m,0,"position"),s.linkProgram(m);function A(R){if(i.debug.checkShaderErrors){let N=s.getProgramInfoLog(m)||"",O=s.getShaderInfoLog(y)||"",z=s.getShaderInfoLog(E)||"",P=N.trim(),G=O.trim(),J=z.trim(),D=!0,K=!0;if(s.getProgramParameter(m,s.LINK_STATUS)===!1)if(D=!1,typeof i.debug.onShaderError=="function")i.debug.onShaderError(s,m,y,E);else{let q=Ud(s,y,"vertex"),j=Ud(s,E,"fragment");Ye("WebGLProgram: Shader Error "+s.getError()+" - VALIDATE_STATUS "+s.getProgramParameter(m,s.VALIDATE_STATUS)+`

Material Name: `+R.name+`
Material Type: `+R.type+`

Program Info Log: `+P+`
`+q+`
`+j)}else P!==""?Xe("WebGLProgram: Program Info Log:",P):(G===""||J==="")&&(K=!1);K&&(R.diagnostics={runnable:D,programLog:P,vertexShader:{log:G,prefix:b},fragmentShader:{log:J,prefix:p}})}s.deleteShader(y),s.deleteShader(E),x=new Ns(s,m),S=ub(s,m)}let x;this.getUniforms=function(){return x===void 0&&A(this),x};let S;this.getAttributes=function(){return S===void 0&&A(this),S};let C=t.rendererExtensionParallelShaderCompile===!1;return this.isReady=function(){return C===!1&&(C=s.getProgramParameter(m,tb)),C},this.destroy=function(){n.releaseStatesOfProgram(this),s.deleteProgram(m),this.program=void 0},this.type=t.shaderType,this.name=t.shaderName,this.id=nb++,this.cacheKey=e,this.usedTimes=1,this.program=m,this.vertexShader=y,this.fragmentShader=E,this}var Sb=0,Zc=class{constructor(){this.shaderCache=new Map,this.materialCache=new Map}update(e,t,n){let s=this._getShaderCacheForMaterial(e);return s.has(t)===!1&&(s.add(t),t.usedTimes++),s.has(n)===!1&&(s.add(n),n.usedTimes++),this}remove(e){let t=this.materialCache.get(e);for(let n of t)n.usedTimes--,n.usedTimes===0&&this.shaderCache.delete(n.code);return this.materialCache.delete(e),this}getVertexShaderStage(e){return this._getShaderStage(e.vertexShader)}getFragmentShaderStage(e){return this._getShaderStage(e.fragmentShader)}dispose(){this.shaderCache.clear(),this.materialCache.clear()}_getShaderCacheForMaterial(e){let t=this.materialCache,n=t.get(e);return n===void 0&&(n=new Set,t.set(e,n)),n}_getShaderStage(e){let t=this.shaderCache,n=t.get(e);return n===void 0&&(n=new Jc(e),t.set(e,n)),n}},Jc=class{constructor(e){this.id=Sb++,this.code=e,this.usedTimes=0}};function wb(i){return i===vi||i===Dr||i===Ur}function Eb(i,e,t,n,s,r){let a=new Qs,o=new Zc,c=new Set,l=[],h=new Map,f=n.logarithmicDepthBuffer,u={MeshDepthMaterial:"depth",MeshDistanceMaterial:"distance",MeshNormalMaterial:"normal",MeshBasicMaterial:"basic",MeshLambertMaterial:"lambert",MeshPhongMaterial:"phong",MeshToonMaterial:"toon",MeshStandardMaterial:"physical",MeshPhysicalMaterial:"physical",MeshMatcapMaterial:"matcap",LineBasicMaterial:"basic",LineDashedMaterial:"dashed",PointsMaterial:"points",ShadowMaterial:"shadow",SpriteMaterial:"sprite"};function d(x){return c.add(x),x===0?"uv":`uv${x}`}function m(x,S,C,R,N,O){let z=R.fog,P=N.geometry,G=x.isMeshStandardMaterial||x.isMeshLambertMaterial||x.isMeshPhongMaterial?R.environment:null,J=x.isMeshStandardMaterial||x.isMeshLambertMaterial&&!x.envMap||x.isMeshPhongMaterial&&!x.envMap,D=e.get(x.envMap||G,J),K=u[x.type],q=n.precision;x.precision!==null&&(q=n.getMaxPrecision(x.precision),q!==x.precision&&Xe("WebGLProgram.getParameters:",x.precision,"not supported, using",q,"instead."));let j=P.morphAttributes.position||P.morphAttributes.normal||P.morphAttributes.color,se=j!==void 0?j.length:0,oe=0;P.morphAttributes.position!==void 0&&(oe=1),P.morphAttributes.normal!==void 0&&(oe=2),P.morphAttributes.color!==void 0&&(oe=3);let de,H,he,ve;if(K){let Ce=Hn[K];de=Ce.vertexShader,H=Ce.fragmentShader}else{de=x.vertexShader,H=x.fragmentShader;let Ce=o.getVertexShaderStage(x),xt=o.getFragmentShaderStage(x);o.update(x,Ce,xt),he=Ce.id,ve=xt.id}let Ge=i.getRenderTarget(),Te=i.state.buffers.depth.getReversed(),Be=N.isInstancedMesh===!0,vt=N.isBatchedMesh===!0,Ve=!!x.map,tt=!!x.matcap,nt=!!D,ae=nt&&D.isPMREMTexture===!0,ge=!!x.aoMap,xe=!!x.lightMap,Pe=!!x.bumpMap&&x.wireframe===!1,k=!!x.normalMap,ie=!!x.displacementMap,le=!!x.emissiveMap,Oe=!!x.metalnessMap,Je=!!x.roughnessMap,Ie=x.anisotropy>0,U=x.clearcoat>0,_t=x.diffuseRoughness>0,$e=x.dispersion>0,gt=x.retroreflectivity>0,_e=x.iridescence>0,pt=x.sheen>0,He=x.transmission>0,qe=Ie&&!!x.anisotropyMap,T=U&&!!x.clearcoatMap,v=U&&!!x.clearcoatNormalMap,W=U&&!!x.clearcoatRoughnessMap,V=_t&&!!x.diffuseRoughnessMap,Q=_e&&!!x.iridescenceMap,ue=_e&&!!x.iridescenceThicknessMap,pe=pt&&!!x.sheenColorMap,ee=pt&&!!x.sheenRoughnessMap,te=!!x.specularMap,me=!!x.specularColorMap,I=!!x.specularIntensityMap,re=He&&!!x.transmissionMap,ne=He&&!!x.thicknessMap,Se=!!x.gradientMap,be=!!x.alphaMap,ye=x.alphaTest>0,ze=!!x.alphaHash,rt=!!x.extensions,fe=Gn;x.toneMapped&&(Ge===null||Ge.isXRRenderTarget===!0)&&(fe=i.toneMapping);let We=ae?D.isCompressedCubeTexture?D.image[0].mipmaps:D.mipmaps:null,it={shaderID:K,shaderType:x.type,shaderName:x.name,vertexShader:de,fragmentShader:H,defines:x.defines,customVertexShaderID:he,customFragmentShaderID:ve,isRawShaderMaterial:x.isRawShaderMaterial===!0,glslVersion:x.glslVersion,precision:q,batching:vt,batchingColor:vt&&N._colorsTexture!==null,instancing:Be,instancingColor:Be&&N.instanceColor!==null,instancingMorph:Be&&N.morphTexture!==null,outputColorSpace:Ge===null?i.outputColorSpace:Ge.isXRRenderTarget===!0?Ge.texture.colorSpace:ht.workingColorSpace,alphaToCoverage:!!x.alphaToCoverage,map:Ve,matcap:tt,envMap:nt,envMapMode:nt&&D.mapping,envMapPMREM:ae,envMapMaxLod:ae?We.length-1:null,envMapSize:ae?We[0].width:null,aoMap:ge,lightMap:xe,bumpMap:Pe,normalMap:k,displacementMap:ie,emissiveMap:le,normalMapObjectSpace:k&&x.normalMapType===ed,normalMapTangentSpace:k&&x.normalMapType===il,packedNormalMap:k&&x.normalMapType===il&&wb(x.normalMap.format),metalnessMap:Oe,roughnessMap:Je,anisotropy:Ie,anisotropyMap:qe,clearcoat:U,clearcoatMap:T,clearcoatNormalMap:v,clearcoatRoughnessMap:W,diffuseRoughness:_t,diffuseRoughnessMap:V,dispersion:$e,retroreflection:gt,iridescence:_e,iridescenceMap:Q,iridescenceThicknessMap:ue,sheen:pt,sheenColorMap:pe,sheenRoughnessMap:ee,specularMap:te,specularColorMap:me,specularIntensityMap:I,transmission:He,transmissionMap:re,thicknessMap:ne,gradientMap:Se,opaque:x.transparent===!1&&x.blending===Ts&&x.alphaToCoverage===!1,alphaMap:be,alphaTest:ye,alphaHash:ze,combine:x.combine,mapUv:Ve&&d(x.map.channel),aoMapUv:ge&&d(x.aoMap.channel),lightMapUv:xe&&d(x.lightMap.channel),bumpMapUv:Pe&&d(x.bumpMap.channel),normalMapUv:k&&d(x.normalMap.channel),displacementMapUv:ie&&d(x.displacementMap.channel),emissiveMapUv:le&&d(x.emissiveMap.channel),metalnessMapUv:Oe&&d(x.metalnessMap.channel),roughnessMapUv:Je&&d(x.roughnessMap.channel),anisotropyMapUv:qe&&d(x.anisotropyMap.channel),clearcoatMapUv:T&&d(x.clearcoatMap.channel),clearcoatNormalMapUv:v&&d(x.clearcoatNormalMap.channel),clearcoatRoughnessMapUv:W&&d(x.clearcoatRoughnessMap.channel),diffuseRoughnessMapUv:V&&d(x.diffuseRoughnessMap.channel),iridescenceMapUv:Q&&d(x.iridescenceMap.channel),iridescenceThicknessMapUv:ue&&d(x.iridescenceThicknessMap.channel),sheenColorMapUv:pe&&d(x.sheenColorMap.channel),sheenRoughnessMapUv:ee&&d(x.sheenRoughnessMap.channel),specularMapUv:te&&d(x.specularMap.channel),specularColorMapUv:me&&d(x.specularColorMap.channel),specularIntensityMapUv:I&&d(x.specularIntensityMap.channel),transmissionMapUv:re&&d(x.transmissionMap.channel),thicknessMapUv:ne&&d(x.thicknessMap.channel),alphaMapUv:be&&d(x.alphaMap.channel),vertexTangents:!!P.attributes.tangent&&(k||Ie),vertexNormals:!!P.attributes.normal,vertexColors:x.vertexColors,vertexAlphas:x.vertexColors===!0&&!!P.attributes.color&&P.attributes.color.itemSize===4,pointsUvs:N.isPoints===!0&&!!P.attributes.uv&&(Ve||be),fog:!!z,useFog:x.fog===!0,fogExp2:!!z&&z.isFogExp2,flatShading:x.wireframe===!1&&(x.flatShading===!0||P.attributes.normal===void 0&&k===!1&&(x.isMeshLambertMaterial||x.isMeshPhongMaterial||x.isMeshStandardMaterial||x.isMeshPhysicalMaterial)),sizeAttenuation:x.sizeAttenuation===!0,logarithmicDepthBuffer:f,reversedDepthBuffer:Te,skinning:N.isSkinnedMesh===!0,hasPositionAttribute:P.attributes.position!==void 0,morphTargets:P.morphAttributes.position!==void 0,morphNormals:P.morphAttributes.normal!==void 0,morphColors:P.morphAttributes.color!==void 0,morphTargetsCount:se,morphTextureStride:oe,numSunLights:S.sun.length,numDirLights:S.directional.length,numPointLights:S.point.length,numSpotLights:S.spot.length,numSpotLightMaps:S.spotLightMap.length,numRectAreaLights:S.rectArea.length,numHemiLights:S.hemi.length,numSunLightShadows:S.sunShadowMap.length,numDirLightShadows:S.directionalShadowMap.length,numPointLightShadows:S.pointShadowMap.length,numSpotLightShadows:S.spotShadowMap.length,numSpotLightShadowsWithMaps:S.numSpotLightShadowsWithMaps,numLightProbes:S.numLightProbes,numLightProbeGrids:O.filter(Ce=>Ce.texture!==null).length,numClippingPlanes:r.numPlanes,numClipIntersection:r.numIntersection,dithering:x.dithering,shadowMapEnabled:i.shadowMap.enabled&&C.length>0,shadowMapType:i.shadowMap.type,toneMapping:fe,decodeVideoTexture:Ve&&x.map.isVideoTexture===!0&&ht.getTransfer(x.map.colorSpace)===mt,decodeVideoTextureEmissive:le&&x.emissiveMap.isVideoTexture===!0&&ht.getTransfer(x.emissiveMap.colorSpace)===mt,premultipliedAlpha:x.premultipliedAlpha,doubleSided:x.side===zn,flipSided:x.side===on,useDepthPacking:x.depthPacking>=0,depthPacking:x.depthPacking||0,index0AttributeName:x.index0AttributeName,extensionClipCullDistance:rt&&x.extensions.clipCullDistance===!0&&t.has("WEBGL_clip_cull_distance"),extensionMultiDraw:(rt&&x.extensions.multiDraw===!0||vt)&&t.has("WEBGL_multi_draw"),rendererExtensionParallelShaderCompile:t.has("KHR_parallel_shader_compile"),customProgramCacheKey:x.customProgramCacheKey()};return it.vertexUv1s=c.has(1),it.vertexUv2s=c.has(2),it.vertexUv3s=c.has(3),c.clear(),it}function b(x){let S=[];if(x.shaderID?S.push(x.shaderID):(S.push(x.customVertexShaderID),S.push(x.customFragmentShaderID)),x.defines!==void 0)for(let C in x.defines)S.push(C),S.push(x.defines[C]);return x.isRawShaderMaterial===!1&&(p(S,x),g(S,x),S.push(i.outputColorSpace)),S.push(x.customProgramCacheKey),S.join()}function p(x,S){x.push(S.precision),x.push(S.outputColorSpace),x.push(S.envMapMode),x.push(S.envMapPMREM),x.push(S.envMapMaxLod),x.push(S.envMapSize),x.push(S.mapUv),x.push(S.alphaMapUv),x.push(S.lightMapUv),x.push(S.aoMapUv),x.push(S.bumpMapUv),x.push(S.normalMapUv),x.push(S.displacementMapUv),x.push(S.emissiveMapUv),x.push(S.metalnessMapUv),x.push(S.roughnessMapUv),x.push(S.anisotropyMapUv),x.push(S.clearcoatMapUv),x.push(S.clearcoatNormalMapUv),x.push(S.clearcoatRoughnessMapUv),x.push(S.diffuseRoughnessMapUv),x.push(S.iridescenceMapUv),x.push(S.iridescenceThicknessMapUv),x.push(S.sheenColorMapUv),x.push(S.sheenRoughnessMapUv),x.push(S.specularMapUv),x.push(S.specularColorMapUv),x.push(S.specularIntensityMapUv),x.push(S.transmissionMapUv),x.push(S.thicknessMapUv),x.push(S.combine),x.push(S.fogExp2),x.push(S.sizeAttenuation),x.push(S.morphTargetsCount),x.push(S.numSunLights),x.push(S.numDirLights),x.push(S.numPointLights),x.push(S.numSpotLights),x.push(S.numSpotLightMaps),x.push(S.numHemiLights),x.push(S.numRectAreaLights),x.push(S.numSunLightShadows),x.push(S.numDirLightShadows),x.push(S.numPointLightShadows),x.push(S.numSpotLightShadows),x.push(S.numSpotLightShadowsWithMaps),x.push(S.numLightProbes),x.push(S.numLightProbeGrids),x.push(S.shadowMapType),x.push(S.toneMapping),x.push(S.numClippingPlanes),x.push(S.numClipIntersection),x.push(S.depthPacking)}function g(x,S){a.disableAll(),S.instancing&&a.enable(0),S.instancingColor&&a.enable(1),S.instancingMorph&&a.enable(2),S.matcap&&a.enable(3),S.envMap&&a.enable(4),S.normalMapObjectSpace&&a.enable(5),S.normalMapTangentSpace&&a.enable(6),S.clearcoat&&a.enable(7),S.iridescence&&a.enable(8),S.alphaTest&&a.enable(9),S.vertexColors&&a.enable(10),S.vertexAlphas&&a.enable(11),S.vertexUv1s&&a.enable(12),S.vertexUv2s&&a.enable(13),S.vertexUv3s&&a.enable(14),S.vertexTangents&&a.enable(15),S.anisotropy&&a.enable(16),S.alphaHash&&a.enable(17),S.batching&&a.enable(18),S.dispersion&&a.enable(19),S.retroreflection&&a.enable(24),S.diffuseRoughness&&a.enable(25),S.batchingColor&&a.enable(20),S.gradientMap&&a.enable(21),S.packedNormalMap&&a.enable(22),S.vertexNormals&&a.enable(23),x.push(a.mask),a.disableAll(),S.fog&&a.enable(0),S.useFog&&a.enable(1),S.flatShading&&a.enable(2),S.logarithmicDepthBuffer&&a.enable(3),S.reversedDepthBuffer&&a.enable(4),S.skinning&&a.enable(5),S.morphTargets&&a.enable(6),S.morphNormals&&a.enable(7),S.morphColors&&a.enable(8),S.premultipliedAlpha&&a.enable(9),S.shadowMapEnabled&&a.enable(10),S.doubleSided&&a.enable(11),S.flipSided&&a.enable(12),S.useDepthPacking&&a.enable(13),S.dithering&&a.enable(14),S.transmission&&a.enable(15),S.sheen&&a.enable(16),S.opaque&&a.enable(17),S.pointsUvs&&a.enable(18),S.decodeVideoTexture&&a.enable(19),S.decodeVideoTextureEmissive&&a.enable(20),S.alphaToCoverage&&a.enable(21),S.numLightProbeGrids>0&&a.enable(22),S.hasPositionAttribute&&a.enable(23),x.push(a.mask)}function w(x){let S=u[x.type],C;if(S){let R=Hn[S];C=_d.clone(R.uniforms)}else C=x.uniforms;return C}function _(x,S){let C=h.get(S);return C!==void 0?++C.usedTimes:(C=new Mb(i,S,x,s),l.push(C),h.set(S,C)),C}function y(x){if(--x.usedTimes===0){let S=l.indexOf(x);l[S]=l[l.length-1],l.pop(),h.delete(x.cacheKey),x.destroy()}}function E(x){o.remove(x)}function A(){o.dispose()}return{getParameters:m,getProgramCacheKey:b,getUniforms:w,acquireProgram:_,releaseProgram:y,releaseShaderCache:E,programs:l,dispose:A}}function Ab(){let i=new WeakMap;function e(a){return i.has(a)}function t(a){let o=i.get(a);return o===void 0&&(o={},i.set(a,o)),o}function n(a){i.delete(a)}function s(a,o,c){i.get(a)[o]=c}function r(){i=new WeakMap}return{has:e,get:t,remove:n,update:s,dispose:r}}function Tb(i,e){return i.groupOrder!==e.groupOrder?i.groupOrder-e.groupOrder:i.renderOrder!==e.renderOrder?i.renderOrder-e.renderOrder:i.material.id!==e.material.id?i.material.id-e.material.id:i.materialVariant!==e.materialVariant?i.materialVariant-e.materialVariant:i.z!==e.z?i.z-e.z:i.id-e.id}function zd(i,e){return i.groupOrder!==e.groupOrder?i.groupOrder-e.groupOrder:i.renderOrder!==e.renderOrder?i.renderOrder-e.renderOrder:i.z!==e.z?e.z-i.z:i.id-e.id}function Gd(){let i=[],e=0,t=[],n=[],s=[];function r(){e=0,t.length=0,n.length=0,s.length=0}function a(u){let d=0;return u.isInstancedMesh&&(d+=2),u.isSkinnedMesh&&(d+=1),d}function o(u,d,m,b,p,g){let w=i[e];return w===void 0?(w={id:u.id,object:u,geometry:d,material:m,materialVariant:a(u),groupOrder:b,renderOrder:u.renderOrder,z:p,group:g},i[e]=w):(w.id=u.id,w.object=u,w.geometry=d,w.material=m,w.materialVariant=a(u),w.groupOrder=b,w.renderOrder=u.renderOrder,w.z=p,w.group=g),e++,w}function c(u,d,m,b,p,g,w){w.reversedDepth===!0&&(p=-p);let _=o(u,d,m,b,p,g);m.transmission>0?n.push(_):m.transparent===!0?s.push(_):t.push(_)}function l(u,d,m,b,p,g){let w=o(u,d,m,b,p,g);m.transmission>0?n.unshift(w):m.transparent===!0?s.unshift(w):t.unshift(w)}function h(u,d){t.length>1&&t.sort(u||Tb),n.length>1&&n.sort(d||zd),s.length>1&&s.sort(d||zd)}function f(){for(let u=e,d=i.length;u<d;u++){let m=i[u];if(m.id===null)break;m.id=null,m.object=null,m.geometry=null,m.material=null,m.group=null}}return{opaque:t,transmissive:n,transparent:s,init:r,push:c,unshift:l,finish:f,sort:h}}function Cb(){let i=new WeakMap;function e(n,s){let r=i.get(n),a;return r===void 0?(a=new Gd,i.set(n,[a])):s>=r.length?(a=new Gd,r.push(a)):a=r[s],a}function t(){i=new WeakMap}return{get:e,dispose:t}}function Rb(){let i={};return{get:function(e){if(i[e.id]!==void 0)return i[e.id];let t;switch(e.type){case"SunLight":case"DirectionalLight":t={direction:new B,color:new st};break;case"SpotLight":t={position:new B,direction:new B,color:new st,distance:0,coneCos:0,penumbraCos:0,decay:0};break;case"PointLight":t={position:new B,color:new st,distance:0,decay:0};break;case"HemisphereLight":t={direction:new B,skyColor:new st,groundColor:new st};break;case"RectAreaLight":t={color:new st,position:new B,halfWidth:new B,halfHeight:new B};break}return i[e.id]=t,t}}}function Nb(){let i={};return{get:function(e){if(i[e.id]!==void 0)return i[e.id];let t;switch(e.type){case"SunLight":case"DirectionalLight":t={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new Me};break;case"SpotLight":t={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new Me};break;case"PointLight":t={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new Me,shadowCameraNear:1,shadowCameraFar:1e3};break}return i[e.id]=t,t}}}var Pb=0;function Ib(i,e){return(e.castShadow?2:0)-(i.castShadow?2:0)+(e.map?1:0)-(i.map?1:0)}function Lb(i){let e=new Rb,t=Nb(),n={version:0,hash:{sunLength:-1,directionalLength:-1,pointLength:-1,spotLength:-1,rectAreaLength:-1,hemiLength:-1,numSunShadows:-1,numDirectionalShadows:-1,numPointShadows:-1,numSpotShadows:-1,numSpotMaps:-1,numLightProbes:-1},ambient:[0,0,0],probe:[],sun:[],sunShadow:[],sunShadowMap:[],sunShadowMatrix:[],sunShadowCascade:[],directional:[],directionalShadow:[],directionalShadowMap:[],directionalShadowMatrix:[],spot:[],spotLightMap:[],spotShadow:[],spotShadowMap:[],spotLightMatrix:[],rectArea:[],rectAreaLTC1:null,rectAreaLTC2:null,point:[],pointShadow:[],pointShadowMap:[],pointShadowMatrix:[],hemi:[],numSpotLightShadowsWithMaps:0,numLightProbes:0};for(let l=0;l<9;l++)n.probe.push(new B);let s=new B,r=new St,a=new St;function o(l){let h=0,f=0,u=0;for(let O=0;O<9;O++)n.probe[O].set(0,0,0);let d=0,m=0,b=0,p=0,g=0,w=0,_=0,y=0,E=0,A=0,x=0,S=0,C=0,R=0;l.sort(Ib);for(let O=0,z=l.length;O<z;O++){let P=l[O],G=P.color,J=P.intensity,D=P.distance,K=null;if(P.shadow&&P.shadow.map&&(P.shadow.map.texture.format===vi?K=P.shadow.map.texture:K=P.shadow.map.depthTexture||P.shadow.map.texture),P.isAmbientLight)h+=G.r*J,f+=G.g*J,u+=G.b*J;else if(P.isLightProbe){for(let q=0;q<9;q++)n.probe[q].addScaledVector(P.sh.coefficients[q],J);R++}else if(P.isSunLight){let q=e.get(P);if(q.color.copy(P.color).multiplyScalar(P.intensity),P.castShadow){let j=P.shadow,se=t.get(P);se.shadowIntensity=j.intensity,se.shadowBias=j.bias,se.shadowNormalBias=j.normalBias,se.shadowRadius=j.radius,se.shadowMapSize.copy(j.mapSize).multiply(j.getFrameExtents()),n.sunShadow[m]=se,n.sunShadowMap[m]=K;let oe=j.getViewportCount();for(let de=0;de<oe;de++)n.sunShadowMatrix[b+de]=j.getMatrix(de),n.sunShadowCascade[b+de]=j._cascadeData[de];b+=oe,m++}n.sun[d]=q,d++}else if(P.isDirectionalLight){let q=e.get(P);if(q.color.copy(P.color).multiplyScalar(P.intensity),P.castShadow){let j=P.shadow,se=t.get(P);se.shadowIntensity=j.intensity,se.shadowBias=j.bias,se.shadowNormalBias=j.normalBias,se.shadowRadius=j.radius,se.shadowMapSize=j.mapSize,n.directionalShadow[p]=se,n.directionalShadowMap[p]=K,n.directionalShadowMatrix[p]=P.shadow.matrix,E++}n.directional[p]=q,p++}else if(P.isSpotLight){let q=e.get(P);q.position.setFromMatrixPosition(P.matrixWorld),q.color.copy(G).multiplyScalar(J),q.distance=D,q.coneCos=Math.cos(P.angle),q.penumbraCos=Math.cos(P.angle*(1-P.penumbra)),q.decay=P.decay,n.spot[w]=q;let j=P.shadow;if(P.map&&(n.spotLightMap[S]=P.map,S++,j.updateMatrices(P),P.castShadow&&C++),n.spotLightMatrix[w]=j.matrix,P.castShadow){let se=t.get(P);se.shadowIntensity=j.intensity,se.shadowBias=j.bias,se.shadowNormalBias=j.normalBias,se.shadowRadius=j.radius,se.shadowMapSize=j.mapSize,n.spotShadow[w]=se,n.spotShadowMap[w]=K,x++}w++}else if(P.isRectAreaLight){let q=e.get(P);q.color.copy(G).multiplyScalar(J),q.halfWidth.set(P.width*.5,0,0),q.halfHeight.set(0,P.height*.5,0),n.rectArea[_]=q,_++}else if(P.isPointLight){let q=e.get(P);if(q.color.copy(P.color).multiplyScalar(P.intensity),q.distance=P.distance,q.decay=P.decay,P.castShadow){let j=P.shadow,se=t.get(P);se.shadowIntensity=j.intensity,se.shadowBias=j.bias,se.shadowNormalBias=j.normalBias,se.shadowRadius=j.radius,se.shadowMapSize=j.mapSize,se.shadowCameraNear=j.camera.near,se.shadowCameraFar=j.camera.far,n.pointShadow[g]=se,n.pointShadowMap[g]=K,n.pointShadowMatrix[g]=P.shadow.matrix,A++}n.point[g]=q,g++}else if(P.isHemisphereLight){let q=e.get(P);q.skyColor.copy(P.color).multiplyScalar(J),q.groundColor.copy(P.groundColor).multiplyScalar(J),n.hemi[y]=q,y++}}_>0&&(i.has("OES_texture_float_linear")===!0?(n.rectAreaLTC1=Re.LTC_FLOAT_1,n.rectAreaLTC2=Re.LTC_FLOAT_2):(n.rectAreaLTC1=Re.LTC_HALF_1,n.rectAreaLTC2=Re.LTC_HALF_2)),n.ambient[0]=h,n.ambient[1]=f,n.ambient[2]=u;let N=n.hash;(N.sunLength!==d||N.directionalLength!==p||N.pointLength!==g||N.spotLength!==w||N.rectAreaLength!==_||N.hemiLength!==y||N.numSunShadows!==m||N.numDirectionalShadows!==E||N.numPointShadows!==A||N.numSpotShadows!==x||N.numSpotMaps!==S||N.numLightProbes!==R)&&(n.sun.length=d,n.directional.length=p,n.spot.length=w,n.rectArea.length=_,n.point.length=g,n.hemi.length=y,n.sunShadow.length=m,n.sunShadowMap.length=m,n.sunShadowMatrix.length=b,n.sunShadowCascade.length=b,n.directionalShadow.length=E,n.directionalShadowMap.length=E,n.directionalShadowMatrix.length=E,n.pointShadow.length=A,n.pointShadowMap.length=A,n.pointShadowMatrix.length=A,n.spotShadow.length=x,n.spotShadowMap.length=x,n.spotLightMatrix.length=x+S-C,n.spotLightMap.length=S,n.numSpotLightShadowsWithMaps=C,n.numLightProbes=R,N.sunLength=d,N.directionalLength=p,N.pointLength=g,N.spotLength=w,N.rectAreaLength=_,N.hemiLength=y,N.numSunShadows=m,N.numDirectionalShadows=E,N.numPointShadows=A,N.numSpotShadows=x,N.numSpotMaps=S,N.numLightProbes=R,n.version=Pb++)}function c(l,h){let f=0,u=0,d=0,m=0,b=0,p=0,g=h.matrixWorldInverse;for(let w=0,_=l.length;w<_;w++){let y=l[w];if(y.isSunLight){let E=n.sun[f];E.direction.setFromMatrixPosition(y.matrixWorld),E.direction.transformDirection(g),f++}else if(y.isDirectionalLight){let E=n.directional[u];E.direction.setFromMatrixPosition(y.matrixWorld),s.setFromMatrixPosition(y.target.matrixWorld),E.direction.sub(s),E.direction.transformDirection(g),u++}else if(y.isSpotLight){let E=n.spot[m];E.position.setFromMatrixPosition(y.matrixWorld),E.position.applyMatrix4(g),E.direction.setFromMatrixPosition(y.matrixWorld),s.setFromMatrixPosition(y.target.matrixWorld),E.direction.sub(s),E.direction.transformDirection(g),m++}else if(y.isRectAreaLight){let E=n.rectArea[b];E.position.setFromMatrixPosition(y.matrixWorld),E.position.applyMatrix4(g),a.identity(),r.copy(y.matrixWorld),r.premultiply(g),a.extractRotation(r),E.halfWidth.set(y.width*.5,0,0),E.halfHeight.set(0,y.height*.5,0),E.halfWidth.applyMatrix4(a),E.halfHeight.applyMatrix4(a),b++}else if(y.isPointLight){let E=n.point[d];E.position.setFromMatrixPosition(y.matrixWorld),E.position.applyMatrix4(g),d++}else if(y.isHemisphereLight){let E=n.hemi[p];E.direction.setFromMatrixPosition(y.matrixWorld),E.direction.transformDirection(g),p++}}}return{setup:o,setupView:c,state:n}}function Vd(i){let e=new Lb(i),t=[],n=[],s=[];function r(f){h.camera=f,t.length=0,n.length=0,s.length=0}function a(f){f.isLightProbeGrid?s.push(f):t.push(f)}function o(f){n.push(f)}function c(){e.setup(t),s.sort((f,u)=>f.priority-u.priority||f.id-u.id)}function l(f){e.setupView(t,f)}let h={lightsArray:t,shadowsArray:n,lightProbeGridArray:s,camera:null,lights:e,transmissionRenderTarget:{},textureUnits:0};return{init:r,state:h,setupLights:c,setupLightsView:l,pushLight:a,pushShadow:o}}function Db(i){let e=new WeakMap;function t(s,r=0){let a=e.get(s),o;return a===void 0?(o=new Vd(i),e.set(s,[o])):r>=a.length?(o=new Vd(i),a.push(o)):o=a[r],o}function n(){e=new WeakMap}return{get:t,dispose:n}}var Ub=`void main() {
	gl_Position = vec4( position, 1.0 );
}`,Fb=`uniform sampler2D shadow_pass;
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
}`,Ob=[new B(1,0,0),new B(-1,0,0),new B(0,1,0),new B(0,-1,0),new B(0,0,1),new B(0,0,-1)],kb=[new B(0,-1,0),new B(0,-1,0),new B(0,0,1),new B(0,0,-1),new B(0,-1,0),new B(0,-1,0)],Hd=new St,Fr=new B,Hc=new B;function Bb(i,e,t){let n=new pi,s=new Me,r=new Me,a=new Ct,o=new no,c=new io,l={},h=t.maxTextureSize,f={[bi]:on,[on]:bi,[zn]:zn},u=new Bn({defines:{VSM_SAMPLES:8},uniforms:{shadow_pass:{value:null},resolution:{value:new Me},radius:{value:4}},vertexShader:Ub,fragmentShader:Fb}),d=u.clone();d.defines.HORIZONTAL_PASS=1;let m=new mn;m.setAttribute("position",new An(new Float32Array([-1,-1,.5,3,-1,.5,-1,3,.5]),3));let b=new ft(m,u),p=this;this.enabled=!1,this.autoUpdate=!0,this.needsUpdate=!1,this.type=Cr;let g=this.type;this.render=function(A,x,S){if(p.enabled===!1||p.autoUpdate===!1&&p.needsUpdate===!1||A.length===0)return;this.type===xo&&(Xe("WebGLShadowMap: PCFSoftShadowMap has been removed. Using PCFShadowMap instead."),this.type=Cr);let C=i.getRenderTarget(),R=i.getActiveCubeFace(),N=i.getActiveMipmapLevel(),O=i.state;O.setBlending(Bi),O.buffers.depth.getReversed()===!0?O.buffers.color.setClear(0,0,0,0):O.buffers.color.setClear(1,1,1,1),O.buffers.depth.setTest(!0),O.setScissorTest(!1);let z=g!==this.type;z&&x.traverse(function(P){P.material&&(Array.isArray(P.material)?P.material.forEach(G=>G.needsUpdate=!0):P.material.needsUpdate=!0)});for(let P=0,G=A.length;P<G;P++){let J=A[P],D=J.shadow;if(D===void 0){Xe("WebGLShadowMap:",J,"has no shadow.");continue}if(D.autoUpdate===!1&&D.needsUpdate===!1)continue;s.copy(D.mapSize);let K=D.getFrameExtents();s.multiply(K),r.copy(D.mapSize),(s.x>h||s.y>h)&&(s.x>h&&(r.x=Math.floor(h/K.x),s.x=r.x*K.x,D.mapSize.x=r.x),s.y>h&&(r.y=Math.floor(h/K.y),s.y=r.y*K.y,D.mapSize.y=r.y));let q=i.state.buffers.depth.getReversed();if(D.camera._reversedDepth=q,D.map===null||z===!0){if(D.map!==null&&(D.map.depthTexture!==null&&(D.map.depthTexture.dispose(),D.map.depthTexture=null),D.map.dispose()),this.type===As){if(J.isPointLight){Xe("WebGLShadowMap: VSM shadow maps are not supported for PointLights. Use PCF or BasicShadowMap instead.");continue}D.map=new pn(s.x,s.y,{format:vi,type:Pn,minFilter:rn,magFilter:rn,generateMipmaps:!1}),D.map.texture.name=J.name+".shadowMap",D.map.depthTexture=new ti(s.x,s.y,Nn),D.map.depthTexture.name=J.name+".shadowMapDepth",D.map.depthTexture.format=Qn,D.map.depthTexture.compareFunction=null,D.map.depthTexture.minFilter=Vt,D.map.depthTexture.magFilter=Vt}else J.isPointLight?(D.map=new kr(s.x),D.map.depthTexture=new cr(s.x,Rn)):(D.map=new pn(s.x,s.y),D.map.depthTexture=new ti(s.x,s.y,Rn)),D.map.depthTexture.name=J.name+".shadowMap",D.map.depthTexture.format=Qn,this.type===Cr?(D.map.depthTexture.compareFunction=q?Lc:Ic,D.map.depthTexture.minFilter=rn,D.map.depthTexture.magFilter=rn):(D.map.depthTexture.compareFunction=null,D.map.depthTexture.minFilter=Vt,D.map.depthTexture.magFilter=Vt);D.camera.updateProjectionMatrix()}D.map.isWebGLCubeRenderTarget!==!0&&(D.map.width!==s.x||D.map.height!==s.y)&&D.map.setSize(s.x,s.y);let j=D.map.isWebGLCubeRenderTarget?6:D.getViewportCount();J.isPointLight!==!0&&D.updateMatrices(J,S);let se=(D.camera.layers.mask&4294967294)!==0?D.camera.layers:S.layers;for(let oe=0;oe<j;oe++){let de=D.getCamera(oe);if(J.isPointLight){let H=D.camera,he=D.matrix,ve=J.distance||H.far;ve!==H.far&&(H.far=ve,H.updateProjectionMatrix()),Fr.setFromMatrixPosition(J.matrixWorld),H.position.copy(Fr),Hc.copy(H.position),Hc.add(Ob[oe]),H.up.copy(kb[oe]),H.lookAt(Hc),H.updateMatrixWorld(),he.makeTranslation(-Fr.x,-Fr.y,-Fr.z),Hd.multiplyMatrices(H.projectionMatrix,H.matrixWorldInverse),D._frustum.setFromProjectionMatrix(Hd,H.coordinateSystem,H.reversedDepth)}if(D.map.isWebGLCubeRenderTarget)i.setRenderTarget(D.map,oe),i.clear();else{oe===0&&(i.setRenderTarget(D.map),i.clear());let H=D.getViewport(oe);a.set(r.x*H.x,r.y*H.y,r.x*H.z,r.y*H.w),O.viewport(a)}n=D.getFrustum(oe),y(x,S,de,J,se,this.type)}D.isPointLightShadow!==!0&&this.type===As&&w(D,S),D.needsUpdate=!1}g=this.type,p.needsUpdate=!1,i.setRenderTarget(C,R,N)};function w(A,x){let S=e.update(b);u.defines.VSM_SAMPLES!==A.blurSamples&&(u.defines.VSM_SAMPLES=A.blurSamples,d.defines.VSM_SAMPLES=A.blurSamples,u.needsUpdate=!0,d.needsUpdate=!0),A.mapPass===null?A.mapPass=new pn(s.x,s.y,{format:vi,type:Pn}):(A.mapPass.width!==A.map.width||A.mapPass.height!==A.map.height)&&A.mapPass.setSize(A.map.width,A.map.height),u.uniforms.shadow_pass.value=A.map.depthTexture,u.uniforms.resolution.value.set(A.map.width,A.map.height),u.uniforms.radius.value=A.radius,i.setRenderTarget(A.mapPass),i.clear(),i.renderBufferDirect(x,null,S,u,b,null),d.uniforms.shadow_pass.value=A.mapPass.texture,d.uniforms.resolution.value.set(A.map.width,A.map.height),d.uniforms.radius.value=A.radius,i.setRenderTarget(A.map),i.clear(),i.renderBufferDirect(x,null,S,d,b,null)}function _(A,x,S,C){let R=null,N=S.isPointLight===!0?A.customDistanceMaterial:A.customDepthMaterial;if(N!==void 0)R=N;else if(R=S.isPointLight===!0?c:o,i.localClippingEnabled&&x.clipShadows===!0&&Array.isArray(x.clippingPlanes)&&x.clippingPlanes.length!==0||x.displacementMap&&x.displacementScale!==0||x.alphaMap&&x.alphaTest>0||x.map&&x.alphaTest>0||x.alphaToCoverage===!0){let O=R.uuid,z=x.uuid,P=l[O];P===void 0&&(P={},l[O]=P);let G=P[z];G===void 0&&(G=R.clone(),P[z]=G,x.addEventListener("dispose",E)),R=G}if(R.visible=x.visible,R.wireframe=x.wireframe,C===As?R.side=x.shadowSide!==null?x.shadowSide:x.side:R.side=x.shadowSide!==null?x.shadowSide:f[x.side],R.alphaMap=x.alphaMap,R.alphaTest=x.alphaToCoverage===!0?.5:x.alphaTest,R.map=x.map,R.clipShadows=x.clipShadows,R.clippingPlanes=x.clippingPlanes,R.clipIntersection=x.clipIntersection,R.displacementMap=x.displacementMap,R.displacementScale=x.displacementScale,R.displacementBias=x.displacementBias,R.wireframeLinewidth=x.wireframeLinewidth,R.linewidth=x.linewidth,S.isPointLight===!0&&R.isMeshDistanceMaterial===!0){let O=i.properties.get(R);O.light=S}return R}function y(A,x,S,C,R,N){if(A.visible===!1)return;if(A.layers.test(R)&&(A.isMesh||A.isLine||A.isPoints)&&(A.castShadow||A.receiveShadow&&N===As)&&(!A.frustumCulled||A.intersectsFrustum(n))){A.modelViewMatrix.multiplyMatrices(S.matrixWorldInverse,A.matrixWorld);let P=e.update(A),G=A.material;if(Array.isArray(G)){let J=P.groups;for(let D=0,K=J.length;D<K;D++){let q=J[D],j=G[q.materialIndex];if(j&&j.visible){let se=_(A,j,C,N);A.onBeforeShadow(i,A,x,S,P,se,q),i.renderBufferDirect(S,null,P,se,A,q),A.onAfterShadow(i,A,x,S,P,se,q)}}}else if(G.visible){let J=_(A,G,C,N);A.onBeforeShadow(i,A,x,S,P,J,null),i.renderBufferDirect(S,null,P,J,A,null),A.onAfterShadow(i,A,x,S,P,J,null)}}let z=A.children;for(let P=0,G=z.length;P<G;P++)y(z[P],x,S,C,R,N)}function E(A){A.target.removeEventListener("dispose",E);for(let S in l){let C=l[S],R=A.target.uuid;R in C&&(C[R].dispose(),delete C[R])}}}function zb(i,e){function t(){let I=!1,re=new Ct,ne=null,Se=new Ct(0,0,0,0);return{setMask:function(be){ne!==be&&!I&&(i.colorMask(be,be,be,be),ne=be)},setLocked:function(be){I=be},setClear:function(be,ye,ze,rt,fe){fe===!0&&(be*=rt,ye*=rt,ze*=rt),re.set(be,ye,ze,rt),Se.equals(re)===!1&&(i.clearColor(be,ye,ze,rt),Se.copy(re))},reset:function(){I=!1,ne=null,Se.set(-1,0,0,0)}}}function n(){let I=!1,re=!1,ne=null,Se=null,be=null;return{setReversed:function(ye){if(re!==ye){let ze=e.get("EXT_clip_control");ye?ze.clipControlEXT(ze.LOWER_LEFT_EXT,ze.ZERO_TO_ONE_EXT):ze.clipControlEXT(ze.LOWER_LEFT_EXT,ze.NEGATIVE_ONE_TO_ONE_EXT),re=ye;let rt=be;be=null,this.setClear(rt)}},getReversed:function(){return re},setTest:function(ye){ye?Te(i.DEPTH_TEST):Be(i.DEPTH_TEST)},setMask:function(ye){ne!==ye&&!I&&(i.depthMask(ye),ne=ye)},setFunc:function(ye){if(re&&(ye=hd[ye]),Se!==ye){switch(ye){case Ra:i.depthFunc(i.NEVER);break;case Na:i.depthFunc(i.ALWAYS);break;case Pa:i.depthFunc(i.LESS);break;case fs:i.depthFunc(i.LEQUAL);break;case Ia:i.depthFunc(i.EQUAL);break;case La:i.depthFunc(i.GEQUAL);break;case Da:i.depthFunc(i.GREATER);break;case Ua:i.depthFunc(i.NOTEQUAL);break;default:i.depthFunc(i.LEQUAL)}Se=ye}},setLocked:function(ye){I=ye},setClear:function(ye){be!==ye&&(be=ye,re&&(ye=1-ye),i.clearDepth(ye))},reset:function(){I=!1,ne=null,Se=null,be=null,re=!1}}}function s(){let I=!1,re=null,ne=null,Se=null,be=null,ye=null,ze=null,rt=null,fe=null;return{setTest:function(We){I||(We?Te(i.STENCIL_TEST):Be(i.STENCIL_TEST))},setMask:function(We){re!==We&&!I&&(i.stencilMask(We),re=We)},setFunc:function(We,it,Ce){(ne!==We||Se!==it||be!==Ce)&&(i.stencilFunc(We,it,Ce),ne=We,Se=it,be=Ce)},setOp:function(We,it,Ce){(ye!==We||ze!==it||rt!==Ce)&&(i.stencilOp(We,it,Ce),ye=We,ze=it,rt=Ce)},setLocked:function(We){I=We},setClear:function(We){fe!==We&&(i.clearStencil(We),fe=We)},reset:function(){I=!1,re=null,ne=null,Se=null,be=null,ye=null,ze=null,rt=null,fe=null}}}let r=new t,a=new n,o=new s,c={},l=new WeakMap,h={},f={},u={},d=new WeakMap,m=[],b=null,p=!1,g=null,w=null,_=null,y=null,E=null,A=null,x=null,S=new st(0,0,0),C=0,R=!1,N=null,O=null,z=null,P=null,G=null,J=i.getParameter(i.MAX_COMBINED_TEXTURE_IMAGE_UNITS),D=!1,K=0,q=i.getParameter(i.VERSION);q.indexOf("WebGL")!==-1?(K=parseFloat(/^WebGL (\d)/.exec(q)[1]),D=K>=1):q.indexOf("OpenGL ES")!==-1&&(K=parseFloat(/^OpenGL ES (\d)/.exec(q)[1]),D=K>=2);let j=null,se={},oe=i.getParameter(i.SCISSOR_BOX),de=i.getParameter(i.VIEWPORT),H=new Ct().fromArray(oe),he=new Ct().fromArray(de);function ve(I,re,ne,Se){let be=new Uint8Array(4),ye=i.createTexture();i.bindTexture(I,ye),i.texParameteri(I,i.TEXTURE_MIN_FILTER,i.NEAREST),i.texParameteri(I,i.TEXTURE_MAG_FILTER,i.NEAREST);for(let ze=0;ze<ne;ze++)I===i.TEXTURE_3D||I===i.TEXTURE_2D_ARRAY?i.texImage3D(re,0,i.RGBA,1,1,Se,0,i.RGBA,i.UNSIGNED_BYTE,be):i.texImage2D(re+ze,0,i.RGBA,1,1,0,i.RGBA,i.UNSIGNED_BYTE,be);return ye}let Ge={};Ge[i.TEXTURE_2D]=ve(i.TEXTURE_2D,i.TEXTURE_2D,1),Ge[i.TEXTURE_CUBE_MAP]=ve(i.TEXTURE_CUBE_MAP,i.TEXTURE_CUBE_MAP_POSITIVE_X,6),Ge[i.TEXTURE_2D_ARRAY]=ve(i.TEXTURE_2D_ARRAY,i.TEXTURE_2D_ARRAY,1,1),Ge[i.TEXTURE_3D]=ve(i.TEXTURE_3D,i.TEXTURE_3D,1,1),r.setClear(0,0,0,1),a.setClear(1),o.setClear(0),Te(i.DEPTH_TEST),a.setFunc(fs),Pe(!1),k(hc),Te(i.CULL_FACE),ge(Bi);function Te(I){h[I]!==!0&&(i.enable(I),h[I]=!0)}function Be(I){h[I]!==!1&&(i.disable(I),h[I]=!1)}function vt(I,re){return u[I]!==re?(i.bindFramebuffer(I,re),u[I]=re,I===i.DRAW_FRAMEBUFFER&&(u[i.FRAMEBUFFER]=re),I===i.FRAMEBUFFER&&(u[i.DRAW_FRAMEBUFFER]=re),!0):!1}function Ve(I,re){let ne=m,Se=!1;if(I){ne=d.get(re),ne===void 0&&(ne=[],d.set(re,ne));let be=I.textures;if(ne.length!==be.length||ne[0]!==i.COLOR_ATTACHMENT0){for(let ye=0,ze=be.length;ye<ze;ye++)ne[ye]=i.COLOR_ATTACHMENT0+ye;ne.length=be.length,Se=!0}}else ne[0]!==i.BACK&&(ne[0]=i.BACK,Se=!0);Se&&i.drawBuffers(ne)}function tt(I){return b!==I?(i.useProgram(I),b=I,!0):!1}let nt={[zi]:i.FUNC_ADD,[Lu]:i.FUNC_SUBTRACT,[Du]:i.FUNC_REVERSE_SUBTRACT};nt[Uu]=i.MIN,nt[Fu]=i.MAX;let ae={[Ou]:i.ZERO,[ku]:i.ONE,[Bu]:i.SRC_COLOR,[pc]:i.SRC_ALPHA,[Xu]:i.SRC_ALPHA_SATURATE,[Hu]:i.DST_COLOR,[Gu]:i.DST_ALPHA,[zu]:i.ONE_MINUS_SRC_COLOR,[mc]:i.ONE_MINUS_SRC_ALPHA,[Wu]:i.ONE_MINUS_DST_COLOR,[Vu]:i.ONE_MINUS_DST_ALPHA,[qu]:i.CONSTANT_COLOR,[Yu]:i.ONE_MINUS_CONSTANT_COLOR,[Zu]:i.CONSTANT_ALPHA,[Ju]:i.ONE_MINUS_CONSTANT_ALPHA};function ge(I,re,ne,Se,be,ye,ze,rt,fe,We){if(I===Bi){p===!0&&(Be(i.BLEND),p=!1);return}if(p===!1&&(Te(i.BLEND),p=!0),I!==Iu){if(I!==g||We!==R){if((w!==zi||E!==zi)&&(i.blendEquation(i.FUNC_ADD),w=zi,E=zi),We)switch(I){case Ts:i.blendFuncSeparate(i.ONE,i.ONE_MINUS_SRC_ALPHA,i.ONE,i.ONE_MINUS_SRC_ALPHA);break;case uc:i.blendFunc(i.ONE,i.ONE);break;case dc:i.blendFuncSeparate(i.ZERO,i.ONE_MINUS_SRC_COLOR,i.ZERO,i.ONE);break;case fc:i.blendFuncSeparate(i.DST_COLOR,i.ONE_MINUS_SRC_ALPHA,i.ZERO,i.ONE);break;default:Ye("WebGLState: Invalid blending: ",I);break}else switch(I){case Ts:i.blendFuncSeparate(i.SRC_ALPHA,i.ONE_MINUS_SRC_ALPHA,i.ONE,i.ONE_MINUS_SRC_ALPHA);break;case uc:i.blendFuncSeparate(i.SRC_ALPHA,i.ONE,i.ONE,i.ONE);break;case dc:Ye("WebGLState: SubtractiveBlending requires material.premultipliedAlpha = true");break;case fc:Ye("WebGLState: MultiplyBlending requires material.premultipliedAlpha = true");break;default:Ye("WebGLState: Invalid blending: ",I);break}_=null,y=null,A=null,x=null,S.set(0,0,0),C=0,g=I,R=We}return}be=be||re,ye=ye||ne,ze=ze||Se,(re!==w||be!==E)&&(i.blendEquationSeparate(nt[re],nt[be]),w=re,E=be),(ne!==_||Se!==y||ye!==A||ze!==x)&&(i.blendFuncSeparate(ae[ne],ae[Se],ae[ye],ae[ze]),_=ne,y=Se,A=ye,x=ze),(rt.equals(S)===!1||fe!==C)&&(i.blendColor(rt.r,rt.g,rt.b,fe),S.copy(rt),C=fe),g=I,R=!1}function xe(I,re){I.side===zn?Be(i.CULL_FACE):Te(i.CULL_FACE);let ne=I.side===on;re&&(ne=!ne),Pe(ne),I.blending===Ts&&I.transparent===!1?ge(Bi):ge(I.blending,I.blendEquation,I.blendSrc,I.blendDst,I.blendEquationAlpha,I.blendSrcAlpha,I.blendDstAlpha,I.blendColor,I.blendAlpha,I.premultipliedAlpha),a.setFunc(I.depthFunc),a.setTest(I.depthTest),a.setMask(I.depthWrite),r.setMask(I.colorWrite);let Se=I.stencilWrite;o.setTest(Se),Se&&(o.setMask(I.stencilWriteMask),o.setFunc(I.stencilFunc,I.stencilRef,I.stencilFuncMask),o.setOp(I.stencilFail,I.stencilZFail,I.stencilZPass)),le(I.polygonOffset,I.polygonOffsetFactor,I.polygonOffsetUnits),I.alphaToCoverage===!0?Te(i.SAMPLE_ALPHA_TO_COVERAGE):Be(i.SAMPLE_ALPHA_TO_COVERAGE)}function Pe(I){N!==I&&(I?i.frontFace(i.CW):i.frontFace(i.CCW),N=I)}function k(I){I!==Nu?(Te(i.CULL_FACE),I!==O&&(I===hc?i.cullFace(i.BACK):I===Pu?i.cullFace(i.FRONT):i.cullFace(i.FRONT_AND_BACK))):Be(i.CULL_FACE),O=I}function ie(I){I!==z&&(D&&i.lineWidth(I),z=I)}function le(I,re,ne){I?(Te(i.POLYGON_OFFSET_FILL),(P!==re||G!==ne)&&(P=re,G=ne,a.getReversed()&&(re=-re,ne=-ne),i.polygonOffset(re,ne))):Be(i.POLYGON_OFFSET_FILL)}function Oe(I){I?Te(i.SCISSOR_TEST):Be(i.SCISSOR_TEST)}function Je(I){I===void 0&&(I=i.TEXTURE0+J-1),j!==I&&(i.activeTexture(I),j=I)}function Ie(I,re,ne){ne===void 0&&(j===null?ne=i.TEXTURE0+J-1:ne=j);let Se=se[ne];Se===void 0&&(Se={type:void 0,texture:void 0},se[ne]=Se),(Se.type!==I||Se.texture!==re)&&(j!==ne&&(i.activeTexture(ne),j=ne),i.bindTexture(I,re||Ge[I]),Se.type=I,Se.texture=re)}function U(){let I=se[j];I!==void 0&&I.type!==void 0&&(i.bindTexture(I.type,null),I.type=void 0,I.texture=void 0)}function _t(){try{i.compressedTexImage2D(...arguments)}catch(I){Ye("WebGLState:",I)}}function $e(){try{i.compressedTexImage3D(...arguments)}catch(I){Ye("WebGLState:",I)}}function gt(){try{i.texSubImage2D(...arguments)}catch(I){Ye("WebGLState:",I)}}function _e(){try{i.texSubImage3D(...arguments)}catch(I){Ye("WebGLState:",I)}}function pt(){try{i.compressedTexSubImage2D(...arguments)}catch(I){Ye("WebGLState:",I)}}function He(){try{i.compressedTexSubImage3D(...arguments)}catch(I){Ye("WebGLState:",I)}}function qe(){try{i.texStorage2D(...arguments)}catch(I){Ye("WebGLState:",I)}}function T(){try{i.texStorage3D(...arguments)}catch(I){Ye("WebGLState:",I)}}function v(){try{i.texImage2D(...arguments)}catch(I){Ye("WebGLState:",I)}}function W(){try{i.texImage3D(...arguments)}catch(I){Ye("WebGLState:",I)}}function V(I){return f[I]!==void 0?f[I]:i.getParameter(I)}function Q(I,re){f[I]!==re&&(i.pixelStorei(I,re),f[I]=re)}function ue(I){H.equals(I)===!1&&(i.scissor(I.x,I.y,I.z,I.w),H.copy(I))}function pe(I){he.equals(I)===!1&&(i.viewport(I.x,I.y,I.z,I.w),he.copy(I))}function ee(I,re){let ne=l.get(re);ne===void 0&&(ne=new WeakMap,l.set(re,ne));let Se=ne.get(I);Se===void 0&&(Se=i.getUniformBlockIndex(re,I.name),i.uniformBlockBinding(re,Se,Se),ne.set(I,Se))}function te(I,re,ne){let be=l.get(re).get(I);c[be]!==ne&&(i.bindBufferBase(i.UNIFORM_BUFFER,be,ne),c[be]=ne)}function me(){i.disable(i.BLEND),i.disable(i.CULL_FACE),i.disable(i.DEPTH_TEST),i.disable(i.POLYGON_OFFSET_FILL),i.disable(i.SCISSOR_TEST),i.disable(i.STENCIL_TEST),i.disable(i.SAMPLE_ALPHA_TO_COVERAGE),i.blendEquation(i.FUNC_ADD),i.blendFunc(i.ONE,i.ZERO),i.blendFuncSeparate(i.ONE,i.ZERO,i.ONE,i.ZERO),i.blendColor(0,0,0,0),i.colorMask(!0,!0,!0,!0),i.clearColor(0,0,0,0),i.depthMask(!0),i.depthFunc(i.LESS),a.setReversed(!1),i.clearDepth(1),i.stencilMask(4294967295),i.stencilFunc(i.ALWAYS,0,4294967295),i.stencilOp(i.KEEP,i.KEEP,i.KEEP),i.clearStencil(0),i.cullFace(i.BACK),i.frontFace(i.CCW),i.polygonOffset(0,0),i.activeTexture(i.TEXTURE0),i.bindFramebuffer(i.FRAMEBUFFER,null),i.bindFramebuffer(i.DRAW_FRAMEBUFFER,null),i.bindFramebuffer(i.READ_FRAMEBUFFER,null),i.useProgram(null),i.lineWidth(1),i.scissor(0,0,i.canvas.width,i.canvas.height),i.viewport(0,0,i.canvas.width,i.canvas.height),i.pixelStorei(i.PACK_ALIGNMENT,4),i.pixelStorei(i.UNPACK_ALIGNMENT,4),i.pixelStorei(i.UNPACK_FLIP_Y_WEBGL,!1),i.pixelStorei(i.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),i.pixelStorei(i.UNPACK_COLORSPACE_CONVERSION_WEBGL,i.BROWSER_DEFAULT_WEBGL),i.pixelStorei(i.PACK_ROW_LENGTH,0),i.pixelStorei(i.PACK_SKIP_PIXELS,0),i.pixelStorei(i.PACK_SKIP_ROWS,0),i.pixelStorei(i.UNPACK_ROW_LENGTH,0),i.pixelStorei(i.UNPACK_IMAGE_HEIGHT,0),i.pixelStorei(i.UNPACK_SKIP_PIXELS,0),i.pixelStorei(i.UNPACK_SKIP_ROWS,0),i.pixelStorei(i.UNPACK_SKIP_IMAGES,0),h={},f={},j=null,se={},u={},c={},d=new WeakMap,m=[],b=null,p=!1,g=null,w=null,_=null,y=null,E=null,A=null,x=null,S=new st(0,0,0),C=0,R=!1,N=null,O=null,z=null,P=null,G=null,H.set(0,0,i.canvas.width,i.canvas.height),he.set(0,0,i.canvas.width,i.canvas.height),r.reset(),a.reset(),o.reset()}return{buffers:{color:r,depth:a,stencil:o},enable:Te,disable:Be,bindFramebuffer:vt,drawBuffers:Ve,useProgram:tt,setBlending:ge,setMaterial:xe,setFlipSided:Pe,setCullFace:k,setLineWidth:ie,setPolygonOffset:le,setScissorTest:Oe,activeTexture:Je,bindTexture:Ie,unbindTexture:U,compressedTexImage2D:_t,compressedTexImage3D:$e,texImage2D:v,texImage3D:W,pixelStorei:Q,getParameter:V,updateUBOMapping:ee,uniformBlockBinding:te,texStorage2D:qe,texStorage3D:T,texSubImage2D:gt,texSubImage3D:_e,compressedTexSubImage2D:pt,compressedTexSubImage3D:He,scissor:ue,viewport:pe,reset:me}}function Gb(i,e,t,n,s,r,a){let o=e.has("WEBGL_multisampled_render_to_texture")?e.get("WEBGL_multisampled_render_to_texture"):null,c=typeof navigator>"u"?!1:/OculusBrowser/g.test(navigator.userAgent),l=new Me,h=new WeakMap,f=new Set,u,d=new WeakMap,m=new Set,b=new FinalizationRegistry(T=>m.delete(T)),p=!1;try{p=typeof OffscreenCanvas<"u"&&new OffscreenCanvas(1,1).getContext("2d")!==null}catch{}function g(T,v){return p?new OffscreenCanvas(T,v):$s("canvas")}function w(T,v,W){let V=1,Q=qe(T);if((Q.width>W||Q.height>W)&&(V=W/Math.max(Q.width,Q.height)),V<1)if(typeof HTMLImageElement<"u"&&T instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&T instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&T instanceof ImageBitmap||typeof VideoFrame<"u"&&T instanceof VideoFrame){let ue=Math.floor(V*Q.width),pe=Math.floor(V*Q.height);u===void 0&&(u=g(ue,pe));let ee=v?g(ue,pe):u;return ee.width=ue,ee.height=pe,ee.getContext("2d").drawImage(T,0,0,ue,pe),Xe("WebGLRenderer: Texture has been resized from ("+Q.width+"x"+Q.height+") to ("+ue+"x"+pe+")."),ee}else return"data"in T&&Xe("WebGLRenderer: Image in DataTexture is too big ("+Q.width+"x"+Q.height+")."),T;return T}function _(T){return T.generateMipmaps}function y(T){i.generateMipmap(T)}function E(T){return T.isWebGLCubeRenderTarget?i.TEXTURE_CUBE_MAP:T.isWebGL3DRenderTarget?i.TEXTURE_3D:T.isWebGLArrayRenderTarget||T.isCompressedArrayTexture?i.TEXTURE_2D_ARRAY:i.TEXTURE_2D}function A(T,v,W,V,Q,ue=!1){if(T!==null){if(i[T]!==void 0)return i[T];Xe("WebGLRenderer: Attempt to use non-existing WebGL internal format '"+T+"'")}let pe;V&&(pe=e.get("EXT_texture_norm16"),pe||Xe("WebGLRenderer: Unable to use normalized textures without EXT_texture_norm16 extension"));let ee=v;if(v===i.RED&&(W===i.FLOAT&&(ee=i.R32F),W===i.HALF_FLOAT&&(ee=i.R16F),W===i.UNSIGNED_BYTE&&(ee=i.R8),W===i.UNSIGNED_SHORT&&pe&&(ee=pe.R16_EXT),W===i.SHORT&&pe&&(ee=pe.R16_SNORM_EXT)),v===i.RED_INTEGER&&(W===i.UNSIGNED_BYTE&&(ee=i.R8UI),W===i.UNSIGNED_SHORT&&(ee=i.R16UI),W===i.UNSIGNED_INT&&(ee=i.R32UI),W===i.BYTE&&(ee=i.R8I),W===i.SHORT&&(ee=i.R16I),W===i.INT&&(ee=i.R32I)),v===i.RG&&(W===i.FLOAT&&(ee=i.RG32F),W===i.HALF_FLOAT&&(ee=i.RG16F),W===i.UNSIGNED_BYTE&&(ee=i.RG8),W===i.UNSIGNED_SHORT&&pe&&(ee=pe.RG16_EXT),W===i.SHORT&&pe&&(ee=pe.RG16_SNORM_EXT)),v===i.RG_INTEGER&&(W===i.UNSIGNED_BYTE&&(ee=i.RG8UI),W===i.UNSIGNED_SHORT&&(ee=i.RG16UI),W===i.UNSIGNED_INT&&(ee=i.RG32UI),W===i.BYTE&&(ee=i.RG8I),W===i.SHORT&&(ee=i.RG16I),W===i.INT&&(ee=i.RG32I)),v===i.RGB_INTEGER&&(W===i.UNSIGNED_BYTE&&(ee=i.RGB8UI),W===i.UNSIGNED_SHORT&&(ee=i.RGB16UI),W===i.UNSIGNED_INT&&(ee=i.RGB32UI),W===i.BYTE&&(ee=i.RGB8I),W===i.SHORT&&(ee=i.RGB16I),W===i.INT&&(ee=i.RGB32I)),v===i.RGBA_INTEGER&&(W===i.UNSIGNED_BYTE&&(ee=i.RGBA8UI),W===i.UNSIGNED_SHORT&&(ee=i.RGBA16UI),W===i.UNSIGNED_INT&&(ee=i.RGBA32UI),W===i.BYTE&&(ee=i.RGBA8I),W===i.SHORT&&(ee=i.RGBA16I),W===i.INT&&(ee=i.RGBA32I)),v===i.RGB&&(W===i.UNSIGNED_SHORT&&pe&&(ee=pe.RGB16_EXT),W===i.SHORT&&pe&&(ee=pe.RGB16_SNORM_EXT),W===i.UNSIGNED_INT_5_9_9_9_REV&&(ee=i.RGB9_E5),W===i.UNSIGNED_INT_10F_11F_11F_REV&&(ee=i.R11F_G11F_B10F)),v===i.RGBA){let te=ue?Js:ht.getTransfer(Q);W===i.FLOAT&&(ee=i.RGBA32F),W===i.HALF_FLOAT&&(ee=i.RGBA16F),W===i.UNSIGNED_BYTE&&(ee=te===mt?i.SRGB8_ALPHA8:i.RGBA8),W===i.UNSIGNED_SHORT&&pe&&(ee=pe.RGBA16_EXT),W===i.SHORT&&pe&&(ee=pe.RGBA16_SNORM_EXT),W===i.UNSIGNED_SHORT_4_4_4_4&&(ee=i.RGBA4),W===i.UNSIGNED_SHORT_5_5_5_1&&(ee=i.RGB5_A1)}return(ee===i.R16F||ee===i.R32F||ee===i.RG16F||ee===i.RG32F||ee===i.RGBA16F||ee===i.RGBA32F)&&e.get("EXT_color_buffer_float"),ee}function x(T,v){let W;return T?v===null||v===Rn||v===Vi?W=i.DEPTH24_STENCIL8:v===Nn?W=i.DEPTH32F_STENCIL8:v===Rs&&(W=i.DEPTH24_STENCIL8,Xe("DepthTexture: 16 bit depth attachment is not supported with stencil. Using 24-bit attachment.")):v===null||v===Rn||v===Vi?W=i.DEPTH_COMPONENT24:v===Nn?W=i.DEPTH_COMPONENT32F:v===Rs&&(W=i.DEPTH_COMPONENT16),W}function S(T,v){return _(T)===!0||T.isFramebufferTexture&&T.minFilter!==Vt&&T.minFilter!==rn?Math.log2(Math.max(v.width,v.height))+1:T.mipmaps.length>0?T.mipmaps.length:T.isCompressedTexture&&Array.isArray(T.image)?v.mipmaps.length:1}function C(T){let v=new WeakRef(T);n.get(T).__ref=v,m.add(v),b.register(T,v,v)}function R(T){let v=n.get(T).__ref;v!==void 0&&(m.delete(v),b.unregister(v))}function N(T){z(T.target)}function O(T){P(T.target)}function z(T){T.removeEventListener("dispose",N),R(T),J(T),T.isVideoTexture&&h.delete(T),T.isHTMLTexture&&f.delete(T)}function P(T){T.removeEventListener("dispose",O),R(T),K(T)}function G(){for(let T of m){let v=T.deref();v!==void 0&&(v.isRenderTarget===!0?P(v):z(v))}m.clear(),f.clear()}function J(T){let v=n.get(T);if(v.__webglInit===void 0)return;let W=T.source,V=d.get(W);if(V){let Q=V[v.__cacheKey];Q.usedTimes--,Q.usedTimes===0&&D(T),Object.keys(V).length===0&&d.delete(W)}n.remove(T)}function D(T){let v=n.get(T);i.deleteTexture(v.__webglTexture);let W=T.source,V=d.get(W);delete V[v.__cacheKey],a.memory.textures--}function K(T){let v=n.get(T);v.__depthDisposeCallback&&v.__depthDisposeCallback();let W=T.depthTexture;if(W&&W.renderTarget===T&&z(W),T.isWebGLCubeRenderTarget)for(let Q=0;Q<6;Q++){if(Array.isArray(v.__webglFramebuffer[Q]))for(let ue=0;ue<v.__webglFramebuffer[Q].length;ue++)i.deleteFramebuffer(v.__webglFramebuffer[Q][ue]);else i.deleteFramebuffer(v.__webglFramebuffer[Q]);v.__webglDepthbuffer&&i.deleteRenderbuffer(v.__webglDepthbuffer[Q])}else{if(Array.isArray(v.__webglFramebuffer))for(let Q=0;Q<v.__webglFramebuffer.length;Q++)i.deleteFramebuffer(v.__webglFramebuffer[Q]);else i.deleteFramebuffer(v.__webglFramebuffer);if(v.__webglDepthbuffer&&i.deleteRenderbuffer(v.__webglDepthbuffer),v.__webglMultisampledFramebuffer&&i.deleteFramebuffer(v.__webglMultisampledFramebuffer),v.__webglColorRenderbuffer)for(let Q=0;Q<v.__webglColorRenderbuffer.length;Q++)v.__webglColorRenderbuffer[Q]&&i.deleteRenderbuffer(v.__webglColorRenderbuffer[Q]);v.__webglDepthRenderbuffer&&i.deleteRenderbuffer(v.__webglDepthRenderbuffer)}let V=T.textures;for(let Q=0,ue=V.length;Q<ue;Q++){let pe=n.get(V[Q]);pe.__webglTexture&&(i.deleteTexture(pe.__webglTexture),a.memory.textures--),n.remove(V[Q])}n.remove(T)}let q=0;function j(){q=0}function se(){return q}function oe(T){q=T}function de(){let T=q;return T>=s.maxTextures&&Xe("WebGLTextures: Trying to use "+(T+1)+" texture units while this GPU supports only "+s.maxTextures),q+=1,T}function H(T){let v=[];return v.push(T.wrapS),v.push(T.wrapT),v.push(T.wrapR||0),v.push(T.magFilter),v.push(T.minFilter),v.push(T.anisotropy),v.push(T.internalFormat),v.push(T.format),v.push(T.type),v.push(T.generateMipmaps),v.push(T.mipmapsAutoUpdate),v.push(T.premultiplyAlpha),v.push(T.flipY),v.push(T.unpackAlignment),v.push(T.colorSpace),v.join()}function he(T,v){let W=n.get(T);if(T.isVideoTexture&&pt(T),T.isRenderTargetTexture===!1&&T.isExternalTexture!==!0&&T.version>0&&W.__version!==T.version){let V=T.image;if(V===null)Xe("WebGLRenderer: Texture marked for update but no image data found.");else if(V.complete===!1)Xe("WebGLRenderer: Texture marked for update but image is incomplete");else{xe(W,T,v);return}}else T.isExternalTexture&&(W.__webglTexture=T.sourceTexture?T.sourceTexture:null);t.bindTexture(i.TEXTURE_2D,W.__webglTexture,i.TEXTURE0+v)}function ve(T,v){let W=n.get(T);if(T.isRenderTargetTexture===!1&&T.version>0&&W.__version!==T.version){xe(W,T,v);return}else T.isExternalTexture&&(W.__webglTexture=T.sourceTexture?T.sourceTexture:null);t.bindTexture(i.TEXTURE_2D_ARRAY,W.__webglTexture,i.TEXTURE0+v)}function Ge(T,v){let W=n.get(T);if(T.isRenderTargetTexture===!1&&T.version>0&&W.__version!==T.version){xe(W,T,v);return}t.bindTexture(i.TEXTURE_3D,W.__webglTexture,i.TEXTURE0+v)}function Te(T,v){let W=n.get(T);if(T.version>0&&W.__version!==T.version){Pe(W,T,v);return}t.bindTexture(i.TEXTURE_CUBE_MAP,W.__webglTexture,i.TEXTURE0+v)}let Be={[Ui]:i.REPEAT,[Fn]:i.CLAMP_TO_EDGE,[Fa]:i.MIRRORED_REPEAT},vt={[Vt]:i.NEAREST,[ju]:i.NEAREST_MIPMAP_NEAREST,[Rr]:i.NEAREST_MIPMAP_LINEAR,[rn]:i.LINEAR,[_o]:i.LINEAR_MIPMAP_NEAREST,[ni]:i.LINEAR_MIPMAP_LINEAR},Ve={[nd]:i.NEVER,[Dc]:i.ALWAYS,[id]:i.LESS,[Ic]:i.LEQUAL,[sd]:i.EQUAL,[Lc]:i.GEQUAL,[rd]:i.GREATER,[ad]:i.NOTEQUAL};function tt(T,v){if(v.type===Nn&&e.has("OES_texture_float_linear")===!1&&(v.magFilter===rn||v.magFilter===_o||v.magFilter===Rr||v.magFilter===ni||v.minFilter===rn||v.minFilter===_o||v.minFilter===Rr||v.minFilter===ni)&&Xe("WebGLRenderer: Unable to use linear filtering with floating point textures. OES_texture_float_linear not supported on this device."),i.texParameteri(T,i.TEXTURE_WRAP_S,Be[v.wrapS]),i.texParameteri(T,i.TEXTURE_WRAP_T,Be[v.wrapT]),(T===i.TEXTURE_3D||T===i.TEXTURE_2D_ARRAY)&&i.texParameteri(T,i.TEXTURE_WRAP_R,Be[v.wrapR]),i.texParameteri(T,i.TEXTURE_MAG_FILTER,vt[v.magFilter]),i.texParameteri(T,i.TEXTURE_MIN_FILTER,vt[v.minFilter]),v.compareFunction&&(i.texParameteri(T,i.TEXTURE_COMPARE_MODE,i.COMPARE_REF_TO_TEXTURE),i.texParameteri(T,i.TEXTURE_COMPARE_FUNC,Ve[v.compareFunction])),e.has("EXT_texture_filter_anisotropic")===!0){if(v.magFilter===Vt||v.minFilter!==Rr&&v.minFilter!==ni||v.type===Nn&&e.has("OES_texture_float_linear")===!1)return;if(v.anisotropy>1||n.get(v).__currentAnisotropy){let W=e.get("EXT_texture_filter_anisotropic");i.texParameterf(T,W.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(v.anisotropy,s.getMaxAnisotropy())),n.get(v).__currentAnisotropy=v.anisotropy}}}function nt(T,v){let W=!1;T.__webglInit===void 0&&(T.__webglInit=!0,v.addEventListener("dispose",N),C(v));let V=v.source,Q=d.get(V);Q===void 0&&(Q={},d.set(V,Q));let ue=H(v);if(ue!==T.__cacheKey){Q[ue]===void 0&&(Q[ue]={texture:i.createTexture(),usedTimes:0},a.memory.textures++,W=!0),Q[ue].usedTimes++;let pe=Q[T.__cacheKey];pe!==void 0&&(Q[T.__cacheKey].usedTimes--,pe.usedTimes===0&&D(v)),T.__cacheKey=ue,T.__webglTexture=Q[ue].texture}return W}function ae(T,v,W){return Math.floor(Math.floor(T/W)/v)}function ge(T,v,W,V){let ue=T.updateRanges;if(ue.length===0)t.texSubImage2D(i.TEXTURE_2D,0,0,0,v.width,v.height,W,V,v.data);else{ue.sort((I,re)=>I.start-re.start);let pe=0;for(let I=1;I<ue.length;I++){let re=ue[pe],ne=ue[I],Se=re.start+re.count,be=ae(ne.start,v.width,4),ye=ae(re.start,v.width,4);ne.start<=Se+1&&be===ye&&ae(ne.start+ne.count-1,v.width,4)===be?re.count=Math.max(re.count,ne.start+ne.count-re.start):(++pe,ue[pe]=ne)}ue.length=pe+1;let ee=t.getParameter(i.UNPACK_ROW_LENGTH),te=t.getParameter(i.UNPACK_SKIP_PIXELS),me=t.getParameter(i.UNPACK_SKIP_ROWS);t.pixelStorei(i.UNPACK_ROW_LENGTH,v.width);for(let I=0,re=ue.length;I<re;I++){let ne=ue[I],Se=Math.floor(ne.start/4),be=Math.ceil(ne.count/4),ye=Se%v.width,ze=Math.floor(Se/v.width),rt=be,fe=1;t.pixelStorei(i.UNPACK_SKIP_PIXELS,ye),t.pixelStorei(i.UNPACK_SKIP_ROWS,ze),t.texSubImage2D(i.TEXTURE_2D,0,ye,ze,rt,fe,W,V,v.data)}T.clearUpdateRanges(),t.pixelStorei(i.UNPACK_ROW_LENGTH,ee),t.pixelStorei(i.UNPACK_SKIP_PIXELS,te),t.pixelStorei(i.UNPACK_SKIP_ROWS,me)}}function xe(T,v,W){let V=i.TEXTURE_2D;(v.isDataArrayTexture||v.isCompressedArrayTexture)&&(V=i.TEXTURE_2D_ARRAY),v.isData3DTexture&&(V=i.TEXTURE_3D);let Q=nt(T,v),ue=v.source;t.bindTexture(V,T.__webglTexture,i.TEXTURE0+W);let pe=n.get(ue);if(ue.version!==pe.__version||Q===!0){if(t.activeTexture(i.TEXTURE0+W),(typeof ImageBitmap<"u"&&v.image instanceof ImageBitmap)===!1){let fe=ht.getPrimaries(ht.workingColorSpace),We=v.colorSpace===si?null:ht.getPrimaries(v.colorSpace),it=v.colorSpace===si||fe===We?i.NONE:i.BROWSER_DEFAULT_WEBGL;t.pixelStorei(i.UNPACK_FLIP_Y_WEBGL,v.flipY),t.pixelStorei(i.UNPACK_PREMULTIPLY_ALPHA_WEBGL,v.premultiplyAlpha),t.pixelStorei(i.UNPACK_COLORSPACE_CONVERSION_WEBGL,it)}t.pixelStorei(i.UNPACK_ALIGNMENT,v.unpackAlignment);let te=w(v.image,!1,s.maxTextureSize);te=He(v,te);let me=r.convert(v.format,v.colorSpace),I=r.convert(v.type),re=A(v.internalFormat,me,I,v.normalized,v.colorSpace,v.isVideoTexture);tt(V,v);let ne,Se=v.mipmaps,be=v.isVideoTexture!==!0,ye=pe.__version===void 0||Q===!0,ze=ue.dataReady,rt=S(v,te);if(v.isDepthTexture)re=x(v.format===ii,v.type),ye&&(be?t.texStorage2D(i.TEXTURE_2D,1,re,te.width,te.height):t.texImage2D(i.TEXTURE_2D,0,re,te.width,te.height,0,me,I,null));else if(v.isDataTexture)if(Se.length>0){be&&ye&&t.texStorage2D(i.TEXTURE_2D,rt,re,Se[0].width,Se[0].height);for(let fe=0,We=Se.length;fe<We;fe++)ne=Se[fe],be?ze&&t.texSubImage2D(i.TEXTURE_2D,fe,0,0,ne.width,ne.height,me,I,ne.data):t.texImage2D(i.TEXTURE_2D,fe,re,ne.width,ne.height,0,me,I,ne.data);v.generateMipmaps=!1}else be?(ye&&t.texStorage2D(i.TEXTURE_2D,rt,re,te.width,te.height),ze&&ge(v,te,me,I)):t.texImage2D(i.TEXTURE_2D,0,re,te.width,te.height,0,me,I,te.data);else if(v.isCompressedTexture)if(v.isCompressedArrayTexture){be&&ye&&t.texStorage3D(i.TEXTURE_2D_ARRAY,rt,re,Se[0].width,Se[0].height,te.depth);for(let fe=0,We=Se.length;fe<We;fe++)if(ne=Se[fe],v.format!==In)if(me!==null)if(be){if(ze)if(v.layerUpdates.size>0){let it=Gc(ne.width,ne.height,v.format,v.type);for(let Ce of v.layerUpdates){let xt=ne.data.subarray(Ce*it/ne.data.BYTES_PER_ELEMENT,(Ce+1)*it/ne.data.BYTES_PER_ELEMENT);t.compressedTexSubImage3D(i.TEXTURE_2D_ARRAY,fe,0,0,Ce,ne.width,ne.height,1,me,xt)}}else t.compressedTexSubImage3D(i.TEXTURE_2D_ARRAY,fe,0,0,0,ne.width,ne.height,te.depth,me,ne.data)}else t.compressedTexImage3D(i.TEXTURE_2D_ARRAY,fe,re,ne.width,ne.height,te.depth,0,ne.data,0,0);else Xe("WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()");else be?ze&&t.texSubImage3D(i.TEXTURE_2D_ARRAY,fe,0,0,0,ne.width,ne.height,te.depth,me,I,ne.data):t.texImage3D(i.TEXTURE_2D_ARRAY,fe,re,ne.width,ne.height,te.depth,0,me,I,ne.data);v.layerUpdates.size>0&&v.clearLayerUpdates()}else{be&&ye&&t.texStorage2D(i.TEXTURE_2D,rt,re,Se[0].width,Se[0].height);for(let fe=0,We=Se.length;fe<We;fe++)ne=Se[fe],v.format!==In?me!==null?be?ze&&t.compressedTexSubImage2D(i.TEXTURE_2D,fe,0,0,ne.width,ne.height,me,ne.data):t.compressedTexImage2D(i.TEXTURE_2D,fe,re,ne.width,ne.height,0,ne.data):Xe("WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()"):be?ze&&t.texSubImage2D(i.TEXTURE_2D,fe,0,0,ne.width,ne.height,me,I,ne.data):t.texImage2D(i.TEXTURE_2D,fe,re,ne.width,ne.height,0,me,I,ne.data)}else if(v.isDataArrayTexture)if(be){if(ye&&t.texStorage3D(i.TEXTURE_2D_ARRAY,rt,re,te.width,te.height,te.depth),ze)if(v.layerUpdates.size>0){let fe=Gc(te.width,te.height,v.format,v.type);for(let We of v.layerUpdates){let it=te.data.subarray(We*fe/te.data.BYTES_PER_ELEMENT,(We+1)*fe/te.data.BYTES_PER_ELEMENT);t.texSubImage3D(i.TEXTURE_2D_ARRAY,0,0,0,We,te.width,te.height,1,me,I,it)}v.clearLayerUpdates()}else t.texSubImage3D(i.TEXTURE_2D_ARRAY,0,0,0,0,te.width,te.height,te.depth,me,I,te.data)}else t.texImage3D(i.TEXTURE_2D_ARRAY,0,re,te.width,te.height,te.depth,0,me,I,te.data);else if(v.isData3DTexture)be?(ye&&t.texStorage3D(i.TEXTURE_3D,rt,re,te.width,te.height,te.depth),ze&&t.texSubImage3D(i.TEXTURE_3D,0,0,0,0,te.width,te.height,te.depth,me,I,te.data)):t.texImage3D(i.TEXTURE_3D,0,re,te.width,te.height,te.depth,0,me,I,te.data);else if(v.isFramebufferTexture){if(ye)if(be)t.texStorage2D(i.TEXTURE_2D,rt,re,te.width,te.height);else{let fe=te.width,We=te.height;for(let it=0;it<rt;it++)t.texImage2D(i.TEXTURE_2D,it,re,fe,We,0,me,I,null),fe>>=1,We>>=1}}else if(v.isHTMLTexture){if("texElementImage2D"in i){let fe=i.canvas;if(fe.hasAttribute("layoutsubtree")||fe.setAttribute("layoutsubtree","true"),te.parentNode!==fe){fe.appendChild(te),f.add(v),fe.onpaint=We=>{let it=We.changedElements;for(let Ce of f)it.includes(Ce.image)&&(Ce.needsUpdate=!0)},fe.requestPaint();return}if(i.texElementImage2D.length===3)i.texElementImage2D(i.TEXTURE_2D,i.RGBA8,te);else{let it=i.RGBA,Ce=i.RGBA,xt=i.UNSIGNED_BYTE;i.texElementImage2D(i.TEXTURE_2D,0,it,Ce,xt,te)}i.texParameteri(i.TEXTURE_2D,i.TEXTURE_MIN_FILTER,i.LINEAR),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_WRAP_S,i.CLAMP_TO_EDGE),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_WRAP_T,i.CLAMP_TO_EDGE)}}else if(Se.length>0){if(be&&ye){let fe=qe(Se[0]);t.texStorage2D(i.TEXTURE_2D,rt,re,fe.width,fe.height)}for(let fe=0,We=Se.length;fe<We;fe++)ne=Se[fe],be?ze&&t.texSubImage2D(i.TEXTURE_2D,fe,0,0,me,I,ne):t.texImage2D(i.TEXTURE_2D,fe,re,me,I,ne);v.generateMipmaps=!1}else if(be){if(ye){let fe=qe(te);t.texStorage2D(i.TEXTURE_2D,rt,re,fe.width,fe.height)}ze&&t.texSubImage2D(i.TEXTURE_2D,0,0,0,me,I,te)}else t.texImage2D(i.TEXTURE_2D,0,re,me,I,te);_(v)&&v.mipmapsAutoUpdate===!0&&y(V),pe.__version=ue.version,v.onUpdate&&v.onUpdate(v)}T.__version=v.version}function Pe(T,v,W){if(v.image.length!==6)return;let V=nt(T,v),Q=v.source;t.bindTexture(i.TEXTURE_CUBE_MAP,T.__webglTexture,i.TEXTURE0+W);let ue=n.get(Q);if(Q.version!==ue.__version||V===!0){t.activeTexture(i.TEXTURE0+W);let pe=ht.getPrimaries(ht.workingColorSpace),ee=v.colorSpace===si?null:ht.getPrimaries(v.colorSpace),te=v.colorSpace===si||pe===ee?i.NONE:i.BROWSER_DEFAULT_WEBGL;t.pixelStorei(i.UNPACK_FLIP_Y_WEBGL,v.flipY),t.pixelStorei(i.UNPACK_PREMULTIPLY_ALPHA_WEBGL,v.premultiplyAlpha),t.pixelStorei(i.UNPACK_ALIGNMENT,v.unpackAlignment),t.pixelStorei(i.UNPACK_COLORSPACE_CONVERSION_WEBGL,te);let me=v.isCompressedTexture||v.image[0].isCompressedTexture,I=v.image[0]&&v.image[0].isDataTexture,re=[];for(let Ce=0;Ce<6;Ce++)!me&&!I?re[Ce]=w(v.image[Ce],!0,s.maxCubemapSize):re[Ce]=I?v.image[Ce].image:v.image[Ce],re[Ce]=He(v,re[Ce]);let ne=re[0],Se=r.convert(v.format,v.colorSpace),be=r.convert(v.type),ye=A(v.internalFormat,Se,be,v.normalized,v.colorSpace),ze=v.isVideoTexture!==!0,rt=ue.__version===void 0||V===!0,fe=Q.dataReady,We=S(v,ne);tt(i.TEXTURE_CUBE_MAP,v);let it;if(v.isDepthTexture){if(ye=x(v.format===ii,v.type),rt)if(ze)t.texStorage2D(i.TEXTURE_CUBE_MAP,1,ye,ne.width,ne.height);else for(let Ce=0;Ce<6;Ce++)t.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+Ce,0,ye,ne.width,ne.height,0,Se,be,null)}else if(me){ze&&rt&&t.texStorage2D(i.TEXTURE_CUBE_MAP,We,ye,ne.width,ne.height);for(let Ce=0;Ce<6;Ce++){it=re[Ce].mipmaps;for(let xt=0;xt<it.length;xt++){let Bt=it[xt];v.format!==In?Se!==null?ze?fe&&t.compressedTexSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+Ce,xt,0,0,Bt.width,Bt.height,Se,Bt.data):t.compressedTexImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+Ce,xt,ye,Bt.width,Bt.height,0,Bt.data):Xe("WebGLRenderer: Attempt to load unsupported compressed texture format in .setTextureCube()"):ze?fe&&t.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+Ce,xt,0,0,Bt.width,Bt.height,Se,be,Bt.data):t.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+Ce,xt,ye,Bt.width,Bt.height,0,Se,be,Bt.data)}}}else{if(it=v.mipmaps,ze&&rt){it.length>0&&We++;let Ce=qe(re[0]);t.texStorage2D(i.TEXTURE_CUBE_MAP,We,ye,Ce.width,Ce.height)}for(let Ce=0;Ce<6;Ce++)if(I){ze?fe&&t.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+Ce,0,0,0,re[Ce].width,re[Ce].height,Se,be,re[Ce].data):t.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+Ce,0,ye,re[Ce].width,re[Ce].height,0,Se,be,re[Ce].data);for(let xt=0;xt<it.length;xt++){let ai=it[xt].image[Ce].image;ze?fe&&t.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+Ce,xt+1,0,0,ai.width,ai.height,Se,be,ai.data):t.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+Ce,xt+1,ye,ai.width,ai.height,0,Se,be,ai.data)}}else{ze?fe&&t.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+Ce,0,0,0,Se,be,re[Ce]):t.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+Ce,0,ye,Se,be,re[Ce]);for(let xt=0;xt<it.length;xt++){let Bt=it[xt];ze?fe&&t.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+Ce,xt+1,0,0,Se,be,Bt.image[Ce]):t.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+Ce,xt+1,ye,Se,be,Bt.image[Ce])}}}_(v)&&v.mipmapsAutoUpdate===!0&&y(i.TEXTURE_CUBE_MAP),ue.__version=Q.version,v.onUpdate&&v.onUpdate(v)}T.__version=v.version}function k(T,v,W,V,Q,ue){let pe=r.convert(W.format,W.colorSpace),ee=r.convert(W.type),te=A(W.internalFormat,pe,ee,W.normalized,W.colorSpace),me=n.get(v),I=n.get(W);if(I.__renderTarget=v,!me.__hasExternalTextures){let re=Math.max(1,v.width>>ue),ne=Math.max(1,v.height>>ue);Q===i.TEXTURE_3D||Q===i.TEXTURE_2D_ARRAY?t.texImage3D(Q,ue,te,re,ne,v.depth,0,pe,ee,null):t.texImage2D(Q,ue,te,re,ne,0,pe,ee,null)}t.bindFramebuffer(i.FRAMEBUFFER,T),_e(v)?o.framebufferTexture2DMultisampleEXT(i.FRAMEBUFFER,V,Q,I.__webglTexture,0,gt(v)):(Q===i.TEXTURE_2D||Q>=i.TEXTURE_CUBE_MAP_POSITIVE_X&&Q<=i.TEXTURE_CUBE_MAP_NEGATIVE_Z)&&i.framebufferTexture2D(i.FRAMEBUFFER,V,Q,I.__webglTexture,ue),t.bindFramebuffer(i.FRAMEBUFFER,null)}function ie(T,v,W){if(i.bindRenderbuffer(i.RENDERBUFFER,T),v.depthBuffer){let V=v.depthTexture,Q=V&&V.isDepthTexture?V.type:null,ue=x(v.stencilBuffer,Q),pe=v.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT;_e(v)?o.renderbufferStorageMultisampleEXT(i.RENDERBUFFER,gt(v),ue,v.width,v.height):W?i.renderbufferStorageMultisample(i.RENDERBUFFER,gt(v),ue,v.width,v.height):i.renderbufferStorage(i.RENDERBUFFER,ue,v.width,v.height),i.framebufferRenderbuffer(i.FRAMEBUFFER,pe,i.RENDERBUFFER,T)}else{let V=v.textures;for(let Q=0;Q<V.length;Q++){let ue=V[Q],pe=r.convert(ue.format,ue.colorSpace),ee=r.convert(ue.type),te=A(ue.internalFormat,pe,ee,ue.normalized,ue.colorSpace);_e(v)?o.renderbufferStorageMultisampleEXT(i.RENDERBUFFER,gt(v),te,v.width,v.height):W?i.renderbufferStorageMultisample(i.RENDERBUFFER,gt(v),te,v.width,v.height):i.renderbufferStorage(i.RENDERBUFFER,te,v.width,v.height)}}i.bindRenderbuffer(i.RENDERBUFFER,null)}function le(T,v,W){let V=v.isWebGLCubeRenderTarget===!0;if(t.bindFramebuffer(i.FRAMEBUFFER,T),!(v.depthTexture&&v.depthTexture.isDepthTexture))throw new Error("THREE.WebGLTextures: renderTarget.depthTexture must be an instance of THREE.DepthTexture.");let Q=n.get(v.depthTexture);Q.__renderTarget=v;let ue=V?v.depthTexture.image[0]:v.depthTexture.image;(!Q.__webglTexture||ue.width!==v.width||ue.height!==v.height)&&(ue.width=v.width,ue.height=v.height,v.depthTexture.needsUpdate=!0),V?Te(v.depthTexture,0):he(v.depthTexture,0);let pe=Q.__webglTexture,ee=gt(v),te=V?i.TEXTURE_CUBE_MAP_POSITIVE_X+W:i.TEXTURE_2D,me=v.depthTexture.format===ii?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT;if(v.depthTexture.format===Qn)_e(v)?o.framebufferTexture2DMultisampleEXT(i.FRAMEBUFFER,me,te,pe,0,ee):i.framebufferTexture2D(i.FRAMEBUFFER,me,te,pe,0);else if(v.depthTexture.format===ii)_e(v)?o.framebufferTexture2DMultisampleEXT(i.FRAMEBUFFER,me,te,pe,0,ee):i.framebufferTexture2D(i.FRAMEBUFFER,me,te,pe,0);else throw new Error("THREE.WebGLTextures: Unknown depthTexture format.")}function Oe(T){let v=n.get(T),W=T.isWebGLCubeRenderTarget===!0;if(v.__boundDepthTexture!==T.depthTexture){let V=T.depthTexture;if(v.__depthDisposeCallback&&v.__depthDisposeCallback(),V){let Q=()=>{delete v.__boundDepthTexture,delete v.__depthDisposeCallback,V.removeEventListener("dispose",Q)};V.addEventListener("dispose",Q),v.__depthDisposeCallback=Q}v.__boundDepthTexture=V}if(T.depthTexture&&!v.__autoAllocateDepthBuffer)if(W)for(let V=0;V<6;V++)le(v.__webglFramebuffer[V],T,V);else T.texture.mipmaps.length>0?le(v.__webglFramebuffer[0],T,0):le(v.__webglFramebuffer,T,0);else if(W){v.__webglDepthbuffer=[];for(let V=0;V<6;V++)if(t.bindFramebuffer(i.FRAMEBUFFER,v.__webglFramebuffer[V]),v.__webglDepthbuffer[V]===void 0)v.__webglDepthbuffer[V]=i.createRenderbuffer(),ie(v.__webglDepthbuffer[V],T,!1);else{let Q=T.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT,ue=v.__webglDepthbuffer[V];i.bindRenderbuffer(i.RENDERBUFFER,ue),i.framebufferRenderbuffer(i.FRAMEBUFFER,Q,i.RENDERBUFFER,ue)}}else if(T.texture.mipmaps.length>0?t.bindFramebuffer(i.FRAMEBUFFER,v.__webglFramebuffer[0]):t.bindFramebuffer(i.FRAMEBUFFER,v.__webglFramebuffer),v.__webglDepthbuffer===void 0)v.__webglDepthbuffer=i.createRenderbuffer(),ie(v.__webglDepthbuffer,T,!1);else{let Q=T.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT,ue=v.__webglDepthbuffer;i.bindRenderbuffer(i.RENDERBUFFER,ue),i.framebufferRenderbuffer(i.FRAMEBUFFER,Q,i.RENDERBUFFER,ue)}t.bindFramebuffer(i.FRAMEBUFFER,null)}function Je(T,v,W){let V=n.get(T);v!==void 0&&k(V.__webglFramebuffer,T,T.texture,i.COLOR_ATTACHMENT0,i.TEXTURE_2D,0),W!==void 0&&Oe(T)}function Ie(T){let v=T.texture,W=n.get(T),V=n.get(v);T.addEventListener("dispose",O),C(T);let Q=T.textures,ue=T.isWebGLCubeRenderTarget===!0,pe=Q.length>1;if(pe||(V.__webglTexture===void 0&&(V.__webglTexture=i.createTexture()),V.__version=v.version,a.memory.textures++),ue){W.__webglFramebuffer=[];for(let ee=0;ee<6;ee++)if(v.mipmaps.length>0){W.__webglFramebuffer[ee]=[];for(let te=0;te<v.mipmaps.length;te++)W.__webglFramebuffer[ee][te]=i.createFramebuffer()}else W.__webglFramebuffer[ee]=i.createFramebuffer()}else{if(v.mipmaps.length>0){W.__webglFramebuffer=[];for(let ee=0;ee<v.mipmaps.length;ee++)W.__webglFramebuffer[ee]=i.createFramebuffer()}else W.__webglFramebuffer=i.createFramebuffer();if(pe)for(let ee=0,te=Q.length;ee<te;ee++){let me=n.get(Q[ee]);me.__webglTexture===void 0&&(me.__webglTexture=i.createTexture(),a.memory.textures++)}if(T.samples>0&&_e(T)===!1){W.__webglMultisampledFramebuffer=i.createFramebuffer(),W.__webglColorRenderbuffer=[],t.bindFramebuffer(i.FRAMEBUFFER,W.__webglMultisampledFramebuffer);for(let ee=0;ee<Q.length;ee++){let te=Q[ee];W.__webglColorRenderbuffer[ee]=i.createRenderbuffer(),i.bindRenderbuffer(i.RENDERBUFFER,W.__webglColorRenderbuffer[ee]);let me=r.convert(te.format,te.colorSpace),I=r.convert(te.type),re=A(te.internalFormat,me,I,te.normalized,te.colorSpace,T.isXRRenderTarget===!0),ne=gt(T);i.renderbufferStorageMultisample(i.RENDERBUFFER,ne,re,T.width,T.height),i.framebufferRenderbuffer(i.FRAMEBUFFER,i.COLOR_ATTACHMENT0+ee,i.RENDERBUFFER,W.__webglColorRenderbuffer[ee])}i.bindRenderbuffer(i.RENDERBUFFER,null),T.depthBuffer&&(W.__webglDepthRenderbuffer=i.createRenderbuffer(),ie(W.__webglDepthRenderbuffer,T,!0)),t.bindFramebuffer(i.FRAMEBUFFER,null)}}if(ue){t.bindTexture(i.TEXTURE_CUBE_MAP,V.__webglTexture),tt(i.TEXTURE_CUBE_MAP,v);for(let ee=0;ee<6;ee++)if(v.mipmaps.length>0)for(let te=0;te<v.mipmaps.length;te++)k(W.__webglFramebuffer[ee][te],T,v,i.COLOR_ATTACHMENT0,i.TEXTURE_CUBE_MAP_POSITIVE_X+ee,te);else k(W.__webglFramebuffer[ee],T,v,i.COLOR_ATTACHMENT0,i.TEXTURE_CUBE_MAP_POSITIVE_X+ee,0);_(v)?y(i.TEXTURE_CUBE_MAP):v.mipmaps.length>0&&i.texParameteri(i.TEXTURE_CUBE_MAP,i.TEXTURE_MAX_LEVEL,v.mipmaps.length-1),t.unbindTexture()}else if(pe){for(let ee=0,te=Q.length;ee<te;ee++){let me=Q[ee],I=n.get(me),re=i.TEXTURE_2D;(T.isWebGL3DRenderTarget||T.isWebGLArrayRenderTarget)&&(re=T.isWebGL3DRenderTarget?i.TEXTURE_3D:i.TEXTURE_2D_ARRAY),t.bindTexture(re,I.__webglTexture),tt(re,me),k(W.__webglFramebuffer,T,me,i.COLOR_ATTACHMENT0+ee,re,0),_(me)&&y(re)}t.unbindTexture()}else{let ee=i.TEXTURE_2D;if((T.isWebGL3DRenderTarget||T.isWebGLArrayRenderTarget)&&(ee=T.isWebGL3DRenderTarget?i.TEXTURE_3D:i.TEXTURE_2D_ARRAY),t.bindTexture(ee,V.__webglTexture),tt(ee,v),v.mipmaps.length>0)for(let te=0;te<v.mipmaps.length;te++)k(W.__webglFramebuffer[te],T,v,i.COLOR_ATTACHMENT0,ee,te);else k(W.__webglFramebuffer,T,v,i.COLOR_ATTACHMENT0,ee,0);_(v)?y(ee):v.mipmaps.length>0&&i.texParameteri(ee,i.TEXTURE_MAX_LEVEL,v.mipmaps.length-1),t.unbindTexture()}T.depthBuffer&&Oe(T)}function U(T){let v=T.textures;for(let W=0,V=v.length;W<V;W++){let Q=v[W];if(_(Q)&&Q.mipmapsAutoUpdate===!0){let ue=E(T),pe=n.get(Q).__webglTexture;t.bindTexture(ue,pe),y(ue),t.unbindTexture()}}}let _t=[];function $e(T){if(T.samples>0){if(_e(T)===!1){let v=T.textures,W=T.width,V=T.height,Q=i.COLOR_BUFFER_BIT,ue=T.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT,pe=n.get(T),ee=v.length>1;if(ee)for(let me=0;me<v.length;me++)t.bindFramebuffer(i.FRAMEBUFFER,pe.__webglMultisampledFramebuffer),i.framebufferRenderbuffer(i.FRAMEBUFFER,i.COLOR_ATTACHMENT0+me,i.RENDERBUFFER,null),t.bindFramebuffer(i.FRAMEBUFFER,pe.__webglFramebuffer),i.framebufferTexture2D(i.DRAW_FRAMEBUFFER,i.COLOR_ATTACHMENT0+me,i.TEXTURE_2D,null,0);t.bindFramebuffer(i.READ_FRAMEBUFFER,pe.__webglMultisampledFramebuffer),T.texture.mipmaps.length>0?t.bindFramebuffer(i.DRAW_FRAMEBUFFER,pe.__webglFramebuffer[0]):t.bindFramebuffer(i.DRAW_FRAMEBUFFER,pe.__webglFramebuffer);for(let me=0;me<v.length;me++){if(T.resolveDepthBuffer&&(T.depthBuffer&&(Q|=i.DEPTH_BUFFER_BIT),T.stencilBuffer&&T.resolveStencilBuffer&&(Q|=i.STENCIL_BUFFER_BIT)),ee){i.framebufferRenderbuffer(i.READ_FRAMEBUFFER,i.COLOR_ATTACHMENT0,i.RENDERBUFFER,pe.__webglColorRenderbuffer[me]);let I=n.get(v[me]).__webglTexture;i.framebufferTexture2D(i.DRAW_FRAMEBUFFER,i.COLOR_ATTACHMENT0,i.TEXTURE_2D,I,0)}i.blitFramebuffer(0,0,W,V,0,0,W,V,Q,i.NEAREST),c===!0&&(_t.length=0,_t.push(i.COLOR_ATTACHMENT0+me),T.depthBuffer&&T.storeMultisampledDepthBuffer===!1&&_t.push(ue),i.invalidateFramebuffer(i.READ_FRAMEBUFFER,_t))}if(t.bindFramebuffer(i.READ_FRAMEBUFFER,null),t.bindFramebuffer(i.DRAW_FRAMEBUFFER,null),ee)for(let me=0;me<v.length;me++){t.bindFramebuffer(i.FRAMEBUFFER,pe.__webglMultisampledFramebuffer),i.framebufferRenderbuffer(i.FRAMEBUFFER,i.COLOR_ATTACHMENT0+me,i.RENDERBUFFER,pe.__webglColorRenderbuffer[me]);let I=n.get(v[me]).__webglTexture;t.bindFramebuffer(i.FRAMEBUFFER,pe.__webglFramebuffer),i.framebufferTexture2D(i.DRAW_FRAMEBUFFER,i.COLOR_ATTACHMENT0+me,i.TEXTURE_2D,I,0)}t.bindFramebuffer(i.DRAW_FRAMEBUFFER,pe.__webglMultisampledFramebuffer)}else if(T.depthBuffer&&T.storeMultisampledDepthBuffer===!1&&c){let v=T.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT;i.invalidateFramebuffer(i.DRAW_FRAMEBUFFER,[v])}}}function gt(T){return Math.min(s.maxSamples,T.samples)}function _e(T){let v=n.get(T);return T.samples>0&&e.has("WEBGL_multisampled_render_to_texture")===!0&&v.__useRenderToTexture!==!1}function pt(T){let v=a.render.frame;h.get(T)!==v&&(h.set(T,v),T.update())}function He(T,v){let W=T.colorSpace,V=T.format,Q=T.type;return T.isCompressedTexture===!0||T.isVideoTexture===!0||W!==Zs&&W!==si&&(ht.getTransfer(W)===mt?(V!==In||Q!==cn)&&Xe("WebGLTextures: sRGB encoded textures have to use RGBAFormat and UnsignedByteType."):Ye("WebGLTextures: Unsupported texture color space:",W)),v}function qe(T){return typeof HTMLImageElement<"u"&&T instanceof HTMLImageElement?(l.width=T.naturalWidth||T.width,l.height=T.naturalHeight||T.height):typeof VideoFrame<"u"&&T instanceof VideoFrame?(l.width=T.displayWidth,l.height=T.displayHeight):(l.width=T.width,l.height=T.height),l}this.allocateTextureUnit=de,this.resetTextureUnits=j,this.getTextureUnits=se,this.setTextureUnits=oe,this.setTexture2D=he,this.setTexture2DArray=ve,this.setTexture3D=Ge,this.setTextureCube=Te,this.rebindTextures=Je,this.setupRenderTarget=Ie,this.updateRenderTargetMipmap=U,this.updateMultisampleRenderTarget=$e,this.setupDepthRenderbuffer=Oe,this.setupFrameBufferTexture=k,this.useMultisampledRTT=_e,this.dispose=G}function Vb(i,e){function t(n,s=si){let r,a=ht.getTransfer(s);if(n===cn)return i.UNSIGNED_BYTE;if(n===Mo)return i.UNSIGNED_SHORT_4_4_4_4;if(n===So)return i.UNSIGNED_SHORT_5_5_5_1;if(n===Tc)return i.UNSIGNED_INT_5_9_9_9_REV;if(n===Cc)return i.UNSIGNED_INT_10F_11F_11F_REV;if(n===Ec)return i.BYTE;if(n===Ac)return i.SHORT;if(n===Rs)return i.UNSIGNED_SHORT;if(n===yo)return i.INT;if(n===Rn)return i.UNSIGNED_INT;if(n===Nn)return i.FLOAT;if(n===Pn)return i.HALF_FLOAT;if(n===Rc)return i.ALPHA;if(n===Nc)return i.RGB;if(n===In)return i.RGBA;if(n===Qn)return i.DEPTH_COMPONENT;if(n===ii)return i.DEPTH_STENCIL;if(n===Pc)return i.RED;if(n===wo)return i.RED_INTEGER;if(n===vi)return i.RG;if(n===Eo)return i.RG_INTEGER;if(n===Ao)return i.RGBA_INTEGER;if(n===Nr||n===Pr||n===Ir||n===Lr)if(a===mt)if(r=e.get("WEBGL_compressed_texture_s3tc_srgb"),r!==null){if(n===Nr)return r.COMPRESSED_SRGB_S3TC_DXT1_EXT;if(n===Pr)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT1_EXT;if(n===Ir)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT3_EXT;if(n===Lr)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT}else return null;else if(r=e.get("WEBGL_compressed_texture_s3tc"),r!==null){if(n===Nr)return r.COMPRESSED_RGB_S3TC_DXT1_EXT;if(n===Pr)return r.COMPRESSED_RGBA_S3TC_DXT1_EXT;if(n===Ir)return r.COMPRESSED_RGBA_S3TC_DXT3_EXT;if(n===Lr)return r.COMPRESSED_RGBA_S3TC_DXT5_EXT}else return null;if(n===To||n===Co||n===Ro||n===No)if(r=e.get("WEBGL_compressed_texture_pvrtc"),r!==null){if(n===To)return r.COMPRESSED_RGB_PVRTC_4BPPV1_IMG;if(n===Co)return r.COMPRESSED_RGB_PVRTC_2BPPV1_IMG;if(n===Ro)return r.COMPRESSED_RGBA_PVRTC_4BPPV1_IMG;if(n===No)return r.COMPRESSED_RGBA_PVRTC_2BPPV1_IMG}else return null;if(n===Po||n===Io||n===Lo||n===Do||n===Uo||n===Dr||n===Fo)if(r=e.get("WEBGL_compressed_texture_etc"),r!==null){if(n===Po||n===Io)return a===mt?r.COMPRESSED_SRGB8_ETC2:r.COMPRESSED_RGB8_ETC2;if(n===Lo)return a===mt?r.COMPRESSED_SRGB8_ALPHA8_ETC2_EAC:r.COMPRESSED_RGBA8_ETC2_EAC;if(n===Do)return r.COMPRESSED_R11_EAC;if(n===Uo)return r.COMPRESSED_SIGNED_R11_EAC;if(n===Dr)return r.COMPRESSED_RG11_EAC;if(n===Fo)return r.COMPRESSED_SIGNED_RG11_EAC}else return null;if(n===Oo||n===ko||n===Bo||n===zo||n===Go||n===Vo||n===Ho||n===Wo||n===Xo||n===qo||n===Yo||n===Zo||n===Jo||n===$o)if(r=e.get("WEBGL_compressed_texture_astc"),r!==null){if(n===Oo)return a===mt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR:r.COMPRESSED_RGBA_ASTC_4x4_KHR;if(n===ko)return a===mt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_5x4_KHR:r.COMPRESSED_RGBA_ASTC_5x4_KHR;if(n===Bo)return a===mt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_5x5_KHR:r.COMPRESSED_RGBA_ASTC_5x5_KHR;if(n===zo)return a===mt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_6x5_KHR:r.COMPRESSED_RGBA_ASTC_6x5_KHR;if(n===Go)return a===mt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_6x6_KHR:r.COMPRESSED_RGBA_ASTC_6x6_KHR;if(n===Vo)return a===mt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x5_KHR:r.COMPRESSED_RGBA_ASTC_8x5_KHR;if(n===Ho)return a===mt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x6_KHR:r.COMPRESSED_RGBA_ASTC_8x6_KHR;if(n===Wo)return a===mt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x8_KHR:r.COMPRESSED_RGBA_ASTC_8x8_KHR;if(n===Xo)return a===mt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x5_KHR:r.COMPRESSED_RGBA_ASTC_10x5_KHR;if(n===qo)return a===mt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x6_KHR:r.COMPRESSED_RGBA_ASTC_10x6_KHR;if(n===Yo)return a===mt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x8_KHR:r.COMPRESSED_RGBA_ASTC_10x8_KHR;if(n===Zo)return a===mt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x10_KHR:r.COMPRESSED_RGBA_ASTC_10x10_KHR;if(n===Jo)return a===mt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_12x10_KHR:r.COMPRESSED_RGBA_ASTC_12x10_KHR;if(n===$o)return a===mt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_12x12_KHR:r.COMPRESSED_RGBA_ASTC_12x12_KHR}else return null;if(n===Ko||n===jo||n===Qo)if(r=e.get("EXT_texture_compression_bptc"),r!==null){if(n===Ko)return a===mt?r.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT:r.COMPRESSED_RGBA_BPTC_UNORM_EXT;if(n===jo)return r.COMPRESSED_RGB_BPTC_SIGNED_FLOAT_EXT;if(n===Qo)return r.COMPRESSED_RGB_BPTC_UNSIGNED_FLOAT_EXT}else return null;if(n===el||n===tl||n===Ur||n===nl)if(r=e.get("EXT_texture_compression_rgtc"),r!==null){if(n===el)return r.COMPRESSED_RED_RGTC1_EXT;if(n===tl)return r.COMPRESSED_SIGNED_RED_RGTC1_EXT;if(n===Ur)return r.COMPRESSED_RED_GREEN_RGTC2_EXT;if(n===nl)return r.COMPRESSED_SIGNED_RED_GREEN_RGTC2_EXT}else return null;return n===Vi?i.UNSIGNED_INT_24_8:i[n]!==void 0?i[n]:null}return{convert:t}}var Hb=`
void main() {

	gl_Position = vec4( position, 1.0 );

}`,Wb=`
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

}`,$c=class{constructor(){this.texture=null,this.mesh=null,this.depthNear=0,this.depthFar=0}init(e,t){if(this.texture===null){let n=new hr(e.texture);(e.depthNear!==t.depthNear||e.depthFar!==t.depthFar)&&(this.depthNear=e.depthNear,this.depthFar=e.depthFar),this.texture=n}}getMesh(e){if(this.texture!==null&&this.mesh===null){let t=e.cameras[0].viewport,n=new Bn({vertexShader:Hb,fragmentShader:Wb,uniforms:{depthColor:{value:this.texture},depthWidth:{value:t.z},depthHeight:{value:t.w}}});this.mesh=new ft(new ki(20,20),n)}return this.mesh}reset(){this.texture=null,this.mesh=null}getDepthTexture(){return this.texture}},Kc=class extends On{constructor(e,t){super();let n=this,s=null,r=1,a=null,o="local-floor",c=1,l=null,h=null,f=null,u=null,d=null,m=null,b=typeof XRWebGLBinding<"u",p=new $c,g={},w=t.getContextAttributes(),_=null,y=null,E=[],A=[],x=new Me,S=null,C=null,R=new sn;R.viewport=new Ct;let N=new sn;N.viewport=new Ct;let O=[R,N],z=new go,P=null,G=null;this.cameraAutoUpdate=!0,this.enabled=!1,this.isPresenting=!1,this.getController=function(H){let he=E[H];return he===void 0&&(he=new xs,E[H]=he),he.getTargetRaySpace()},this.getControllerGrip=function(H){let he=E[H];return he===void 0&&(he=new xs,E[H]=he),he.getGripSpace()},this.getHand=function(H){let he=E[H];return he===void 0&&(he=new xs,E[H]=he),he.getHandSpace()};function J(H){let he=A.indexOf(H.inputSource);if(he===-1)return;let ve=E[he];ve!==void 0&&(ve.update(H.inputSource,H.frame,l||a),ve.dispatchEvent({type:H.type,data:H.inputSource}))}function D(){s.removeEventListener("select",J),s.removeEventListener("selectstart",J),s.removeEventListener("selectend",J),s.removeEventListener("squeeze",J),s.removeEventListener("squeezestart",J),s.removeEventListener("squeezeend",J),s.removeEventListener("end",D),s.removeEventListener("inputsourceschange",K);for(let H=0;H<E.length;H++){let he=A[H];he!==null&&(A[H]=null,E[H].disconnect(he))}P=null,G=null,p.reset();for(let H in g)delete g[H];if(e.setRenderTarget(_),d=null,u=null,f=null,s=null,y=null,de.stop(),n.isPresenting=!1,e.setPixelRatio(S),e.setSize(x.width,x.height,!1),C!==null){let H=C.camera;H.fov=C.fov,H.zoom=C.zoom,H.updateProjectionMatrix(),C=null}n.dispatchEvent({type:"sessionend"})}this.setFramebufferScaleFactor=function(H){r=H,n.isPresenting===!0&&Xe("WebXRManager: Cannot change framebuffer scale while presenting.")},this.setReferenceSpaceType=function(H){o=H,n.isPresenting===!0&&Xe("WebXRManager: Cannot change reference space type while presenting.")},this.getReferenceSpace=function(){return l||a},this.setReferenceSpace=function(H){l=H},this.getBaseLayer=function(){return u!==null?u:d},this.getBinding=function(){return f===null&&b&&(f=new XRWebGLBinding(s,t)),f},this.getFrame=function(){return m},this.getSession=function(){return s},this.setSession=async function(H){if(s=H,s!==null){if(_=e.getRenderTarget(),s.addEventListener("select",J),s.addEventListener("selectstart",J),s.addEventListener("selectend",J),s.addEventListener("squeeze",J),s.addEventListener("squeezestart",J),s.addEventListener("squeezeend",J),s.addEventListener("end",D),s.addEventListener("inputsourceschange",K),w.xrCompatible!==!0&&await t.makeXRCompatible(),S=e.getPixelRatio(),e.getSize(x),b&&"createProjectionLayer"in XRWebGLBinding.prototype){let ve=null,Ge=null,Te=null;w.depth&&(Te=w.stencil?t.DEPTH24_STENCIL8:t.DEPTH_COMPONENT24,ve=w.stencil?ii:Qn,Ge=w.stencil?Vi:Rn);let Be={colorFormat:t.RGBA8,depthFormat:Te,scaleFactor:r};f=this.getBinding(),u=f.createProjectionLayer(Be),s.updateRenderState({layers:[u]}),e.setPixelRatio(1),e.setSize(u.textureWidth,u.textureHeight,!1),y=new pn(u.textureWidth,u.textureHeight,{format:In,type:cn,depthTexture:new ti(u.textureWidth,u.textureHeight,Ge,void 0,void 0,void 0,void 0,void 0,void 0,ve),stencilBuffer:w.stencil,colorSpace:e.outputColorSpace,samples:w.antialias?4:0,resolveDepthBuffer:u.ignoreDepthValues===!1,resolveStencilBuffer:u.ignoreDepthValues===!1,storeMultisampledDepthBuffer:u.ignoreDepthValues===!1,storeMultisampledStencilBuffer:u.ignoreDepthValues===!1})}else{let ve={antialias:w.antialias,alpha:!0,depth:w.depth,stencil:w.stencil,framebufferScaleFactor:r};d=new XRWebGLLayer(s,t,ve),s.updateRenderState({baseLayer:d}),e.setPixelRatio(1),e.setSize(d.framebufferWidth,d.framebufferHeight,!1),y=new pn(d.framebufferWidth,d.framebufferHeight,{format:In,type:cn,colorSpace:e.outputColorSpace,stencilBuffer:w.stencil,resolveDepthBuffer:d.ignoreDepthValues===!1,resolveStencilBuffer:d.ignoreDepthValues===!1,storeMultisampledDepthBuffer:d.ignoreDepthValues===!1,storeMultisampledStencilBuffer:d.ignoreDepthValues===!1})}y.isXRRenderTarget=!0,this.setFoveation(c),l=null,a=await s.requestReferenceSpace(o),de.setContext(s),de.start(),n.isPresenting=!0,n.dispatchEvent({type:"sessionstart"})}},this.getEnvironmentBlendMode=function(){if(s!==null)return s.environmentBlendMode},this.getDepthTexture=function(){return p.getDepthTexture()};function K(H){for(let he=0;he<H.removed.length;he++){let ve=H.removed[he],Ge=A.indexOf(ve);Ge>=0&&(A[Ge]=null,E[Ge].disconnect(ve))}for(let he=0;he<H.added.length;he++){let ve=H.added[he],Ge=A.indexOf(ve);if(Ge===-1){for(let Be=0;Be<E.length;Be++)if(Be>=A.length){A.push(ve),Ge=Be;break}else if(A[Be]===null){A[Be]=ve,Ge=Be;break}if(Ge===-1)break}let Te=E[Ge];Te&&Te.connect(ve)}}function q(H,he){he===null?H.matrixWorld.copy(H.matrix):H.matrixWorld.multiplyMatrices(he.matrixWorld,H.matrix),H.matrixWorldInverse.copy(H.matrixWorld).invert()}this.updateCamera=function(H){if(s===null)return;let he=H.near,ve=H.far;p.texture!==null&&(p.depthNear>0&&(he=p.depthNear),p.depthFar>0&&(ve=p.depthFar)),z.near=N.near=R.near=he,z.far=N.far=R.far=ve,(P!==z.near||G!==z.far)&&(s.updateRenderState({depthNear:z.near,depthFar:z.far}),P=z.near,G=z.far),z.layers.mask=H.layers.mask|6,R.layers.mask=z.layers.mask&-5,N.layers.mask=z.layers.mask&-3;let Ge=H.parent,Te=z.cameras;q(z,Ge);for(let Be=0;Be<Te.length;Be++)q(Te[Be],Ge);z.projectionMatrix.copy(R.projectionMatrix),z.projectionMatrixInverse.copy(R.projectionMatrixInverse),C===null&&H.isPerspectiveCamera&&(C={camera:H,fov:H.fov,zoom:H.zoom}),j(H,z,Ge)};function j(H,he,ve){ve===null?H.matrix.copy(he.matrixWorld):(H.matrix.copy(ve.matrixWorld),H.matrix.invert(),H.matrix.multiply(he.matrixWorld)),H.matrix.decompose(H.position,H.quaternion,H.scale),H.updateMatrixWorld(!0),H.projectionMatrix.copy(he.projectionMatrix),H.projectionMatrixInverse.copy(he.projectionMatrixInverse),H.isPerspectiveCamera&&(H.fov=ka*2*Math.atan(1/H.projectionMatrix.elements[5]),H.zoom=1)}this.getCamera=function(){return z},this.getFoveation=function(){if(!(u===null&&d===null))return c},this.setFoveation=function(H){c=H,u!==null&&(u.fixedFoveation=H),d!==null&&d.fixedFoveation!==void 0&&(d.fixedFoveation=H)},this.hasDepthSensing=function(){return p.texture!==null},this.getDepthSensingMesh=function(){return p.getMesh(z)},this.getCameraTexture=function(H){return g[H]};let se=null;function oe(H,he){if(h=he.getViewerPose(l||a),m=he,h!==null){let ve=h.views;d!==null&&(e.setRenderTargetFramebuffer(y,d.framebuffer),e.setRenderTarget(y));let Ge=!1;ve.length!==z.cameras.length&&(z.cameras.length=0,Ge=!0);for(let Ve=0;Ve<ve.length;Ve++){let tt=ve[Ve],nt=null;if(d!==null)nt=d.getViewport(tt);else{let ge=f.getViewSubImage(u,tt);nt=ge.viewport,Ve===0&&(e.setRenderTargetTextures(y,ge.colorTexture,ge.depthStencilTexture),e.setRenderTarget(y))}let ae=O[Ve];ae===void 0&&(ae=new sn,ae.layers.enable(Ve),ae.viewport=new Ct,O[Ve]=ae),ae.matrix.fromArray(tt.transform.matrix),ae.matrix.decompose(ae.position,ae.quaternion,ae.scale),ae.projectionMatrix.fromArray(tt.projectionMatrix),ae.projectionMatrixInverse.copy(ae.projectionMatrix).invert(),ae.viewport.set(nt.x,nt.y,nt.width,nt.height),Ve===0&&(z.matrix.copy(ae.matrix),z.matrix.decompose(z.position,z.quaternion,z.scale)),Ge===!0&&z.cameras.push(ae)}let Te=s.enabledFeatures;if(Te&&Te.includes("depth-sensing")&&s.depthUsage=="gpu-optimized"&&b){f=n.getBinding();let Ve=f.getDepthInformation(ve[0]);Ve&&Ve.isValid&&Ve.texture&&p.init(Ve,s.renderState)}if(Te&&Te.includes("camera-access")&&b){e.state.unbindTexture(),f=n.getBinding();for(let Ve=0;Ve<ve.length;Ve++){let tt=ve[Ve].camera;if(tt){let nt=g[tt];nt||(nt=new hr,g[tt]=nt);let ae=f.getCameraImage(tt);nt.sourceTexture=ae}}}}for(let ve=0;ve<E.length;ve++){let Ge=A[ve],Te=E[ve];Ge!==null&&Te!==void 0&&Te.update(Ge,he,l||a)}se&&se(H,he),he.detectedPlanes&&n.dispatchEvent({type:"planesdetected",data:he}),m=null}let de=new Wd;de.setAnimationLoop(oe),this.setAnimationLoop=function(H){se=H},this.dispose=function(){}}},Xb=new St,ef=new je;ef.set(-1,0,0,0,1,0,0,0,1);function qb(i,e){function t(p,g){p.matrixAutoUpdate===!0&&p.updateMatrix(),g.value.copy(p.matrix)}function n(p,g){g.color.getRGB(p.fogColor.value,kc(i)),g.isFog?(p.fogNear.value=g.near,p.fogFar.value=g.far):g.isFogExp2&&(p.fogDensity.value=g.density)}function s(p,g,w,_,y){g.isNodeMaterial?g.uniformsNeedUpdate=!1:g.isMeshBasicMaterial?r(p,g):g.isMeshLambertMaterial?(r(p,g),g.envMap&&(p.envMapIntensity.value=g.envMapIntensity)):g.isMeshToonMaterial?(r(p,g),f(p,g)):g.isMeshPhongMaterial?(r(p,g),h(p,g),g.envMap&&(p.envMapIntensity.value=g.envMapIntensity)):g.isMeshStandardMaterial?(r(p,g),u(p,g),g.isMeshPhysicalMaterial&&d(p,g,y)):g.isMeshMatcapMaterial?(r(p,g),m(p,g)):g.isMeshDepthMaterial?r(p,g):g.isMeshDistanceMaterial?(r(p,g),b(p,g)):g.isMeshNormalMaterial?r(p,g):g.isLineBasicMaterial?(a(p,g),g.isLineDashedMaterial&&o(p,g)):g.isPointsMaterial?c(p,g,w,_):g.isSpriteMaterial?l(p,g):g.isShadowMaterial?(p.color.value.copy(g.color),p.opacity.value=g.opacity):g.isShaderMaterial&&(g.uniformsNeedUpdate=!1)}function r(p,g){p.opacity.value=g.opacity,g.color&&p.diffuse.value.copy(g.color),g.emissive&&p.emissive.value.copy(g.emissive).multiplyScalar(g.emissiveIntensity),g.map&&(p.map.value=g.map,t(g.map,p.mapTransform)),g.alphaMap&&(p.alphaMap.value=g.alphaMap,t(g.alphaMap,p.alphaMapTransform)),g.bumpMap&&(p.bumpMap.value=g.bumpMap,t(g.bumpMap,p.bumpMapTransform),p.bumpScale.value=g.bumpScale,g.side===on&&(p.bumpScale.value*=-1)),g.normalMap&&(p.normalMap.value=g.normalMap,t(g.normalMap,p.normalMapTransform),p.normalScale.value.copy(g.normalScale),g.side===on&&p.normalScale.value.negate()),g.displacementMap&&(p.displacementMap.value=g.displacementMap,t(g.displacementMap,p.displacementMapTransform),p.displacementScale.value=g.displacementScale,p.displacementBias.value=g.displacementBias),g.emissiveMap&&(p.emissiveMap.value=g.emissiveMap,t(g.emissiveMap,p.emissiveMapTransform)),g.specularMap&&(p.specularMap.value=g.specularMap,t(g.specularMap,p.specularMapTransform)),g.alphaTest>0&&(p.alphaTest.value=g.alphaTest);let w=e.get(g),_=w.envMap,y=w.envMapRotation;_&&(p.envMap.value=_,p.envMapRotation.value.setFromMatrix4(Xb.makeRotationFromEuler(y)).transpose(),_.isCubeTexture&&_.isRenderTargetTexture===!1&&p.envMapRotation.value.premultiply(ef),p.reflectivity.value=g.reflectivity,p.ior.value=g.ior,p.refractionRatio.value=g.refractionRatio),g.lightMap&&(p.lightMap.value=g.lightMap,p.lightMapIntensity.value=g.lightMapIntensity,t(g.lightMap,p.lightMapTransform)),g.aoMap&&(p.aoMap.value=g.aoMap,p.aoMapIntensity.value=g.aoMapIntensity,t(g.aoMap,p.aoMapTransform))}function a(p,g){p.diffuse.value.copy(g.color),p.opacity.value=g.opacity,g.map&&(p.map.value=g.map,t(g.map,p.mapTransform))}function o(p,g){p.dashSize.value=g.dashSize,p.totalSize.value=g.dashSize+g.gapSize,p.scale.value=g.scale}function c(p,g,w,_){p.diffuse.value.copy(g.color),p.opacity.value=g.opacity,p.size.value=g.size*w,p.scale.value=_*.5,g.map&&(p.map.value=g.map,t(g.map,p.uvTransform)),g.alphaMap&&(p.alphaMap.value=g.alphaMap,t(g.alphaMap,p.alphaMapTransform)),g.alphaTest>0&&(p.alphaTest.value=g.alphaTest)}function l(p,g){p.diffuse.value.copy(g.color),p.opacity.value=g.opacity,p.rotation.value=g.rotation,g.map&&(p.map.value=g.map,t(g.map,p.mapTransform)),g.alphaMap&&(p.alphaMap.value=g.alphaMap,t(g.alphaMap,p.alphaMapTransform)),g.alphaTest>0&&(p.alphaTest.value=g.alphaTest)}function h(p,g){p.specular.value.copy(g.specular),p.shininess.value=Math.max(g.shininess,1e-4)}function f(p,g){g.gradientMap&&(p.gradientMap.value=g.gradientMap)}function u(p,g){p.metalness.value=g.metalness,g.metalnessMap&&(p.metalnessMap.value=g.metalnessMap,t(g.metalnessMap,p.metalnessMapTransform)),p.roughness.value=g.roughness,g.roughnessMap&&(p.roughnessMap.value=g.roughnessMap,t(g.roughnessMap,p.roughnessMapTransform)),g.envMap&&(p.envMapIntensity.value=g.envMapIntensity)}function d(p,g,w){p.ior.value=g.ior,g.diffuseRoughness>0&&(p.diffuseRoughness.value=g.diffuseRoughness,g.diffuseRoughnessMap&&(p.diffuseRoughnessMap.value=g.diffuseRoughnessMap,t(g.diffuseRoughnessMap,p.diffuseRoughnessMapTransform))),g.sheen>0&&(p.sheenColor.value.copy(g.sheenColor).multiplyScalar(g.sheen),p.sheenRoughness.value=g.sheenRoughness,g.sheenColorMap&&(p.sheenColorMap.value=g.sheenColorMap,t(g.sheenColorMap,p.sheenColorMapTransform)),g.sheenRoughnessMap&&(p.sheenRoughnessMap.value=g.sheenRoughnessMap,t(g.sheenRoughnessMap,p.sheenRoughnessMapTransform))),g.clearcoat>0&&(p.clearcoat.value=g.clearcoat,p.clearcoatRoughness.value=g.clearcoatRoughness,g.clearcoatMap&&(p.clearcoatMap.value=g.clearcoatMap,t(g.clearcoatMap,p.clearcoatMapTransform)),g.clearcoatRoughnessMap&&(p.clearcoatRoughnessMap.value=g.clearcoatRoughnessMap,t(g.clearcoatRoughnessMap,p.clearcoatRoughnessMapTransform)),g.clearcoatNormalMap&&(p.clearcoatNormalMap.value=g.clearcoatNormalMap,t(g.clearcoatNormalMap,p.clearcoatNormalMapTransform),p.clearcoatNormalScale.value.copy(g.clearcoatNormalScale),g.side===on&&p.clearcoatNormalScale.value.negate())),g.dispersion>0&&(p.dispersion.value=g.dispersion),g.retroreflectivity>0&&(p.retroreflectivity.value=g.retroreflectivity),g.iridescence>0&&(p.iridescence.value=g.iridescence,p.iridescenceIOR.value=g.iridescenceIOR,p.iridescenceThicknessMinimum.value=g.iridescenceThicknessMinimum,p.iridescenceThicknessMaximum.value=g.iridescenceThicknessMaximum,g.iridescenceMap&&(p.iridescenceMap.value=g.iridescenceMap,t(g.iridescenceMap,p.iridescenceMapTransform)),g.iridescenceThicknessMap&&(p.iridescenceThicknessMap.value=g.iridescenceThicknessMap,t(g.iridescenceThicknessMap,p.iridescenceThicknessMapTransform))),g.transmission>0&&(p.transmission.value=g.transmission,p.transmissionSamplerMap.value=w.texture,p.transmissionSamplerSize.value.set(w.width,w.height),g.transmissionMap&&(p.transmissionMap.value=g.transmissionMap,t(g.transmissionMap,p.transmissionMapTransform)),p.thickness.value=g.thickness,g.thicknessMap&&(p.thicknessMap.value=g.thicknessMap,t(g.thicknessMap,p.thicknessMapTransform)),p.attenuationDistance.value=g.attenuationDistance,p.attenuationColor.value.copy(g.attenuationColor)),g.anisotropy>0&&(p.anisotropyVector.value.set(g.anisotropy*Math.cos(g.anisotropyRotation),g.anisotropy*Math.sin(g.anisotropyRotation)),g.anisotropyMap&&(p.anisotropyMap.value=g.anisotropyMap,t(g.anisotropyMap,p.anisotropyMapTransform))),p.specularIntensity.value=g.specularIntensity,p.specularColor.value.copy(g.specularColor),g.specularColorMap&&(p.specularColorMap.value=g.specularColorMap,t(g.specularColorMap,p.specularColorMapTransform)),g.specularIntensityMap&&(p.specularIntensityMap.value=g.specularIntensityMap,t(g.specularIntensityMap,p.specularIntensityMapTransform))}function m(p,g){g.matcap&&(p.matcap.value=g.matcap)}function b(p,g){let w=e.get(g).light;p.referencePosition.value.setFromMatrixPosition(w.matrixWorld),p.nearDistance.value=w.shadow.camera.near,p.farDistance.value=w.shadow.camera.far}return{refreshFogUniforms:n,refreshMaterialUniforms:s}}function Yb(i,e,t,n){let s={},r={};function a(w,_){let y=_.program;n.uniformBlockBinding(w,y,s[w.id])}function o(w,_){let y=s[w.id];y===void 0&&(m(w),y=c(w),s[w.id]=y,w.addEventListener("dispose",p));let E=_.program;n.updateUBOMapping(w,E);let A=e.render.frame;r[w.id]!==A&&(l(w),r[w.id]=A)}function c(w){let _=i.createBuffer(),y=w.__size,E=w.usage;return i.bindBuffer(i.UNIFORM_BUFFER,_),i.bufferData(i.UNIFORM_BUFFER,y,E),i.bindBuffer(i.UNIFORM_BUFFER,null),_}function l(w){let _=s[w.id],y=w.uniforms,E=w.__cache;i.bindBuffer(i.UNIFORM_BUFFER,_);for(let A=0,x=y.length;A<x;A++){let S=y[A];if(Array.isArray(S))for(let C=0,R=S.length;C<R;C++)h(S[C],A,C,E);else h(S,A,0,E)}i.bindBuffer(i.UNIFORM_BUFFER,null)}function h(w,_,y,E){if(u(w,_,y,E)===!0){let A=w.__offset,x=w.value;if(Array.isArray(x)){let S=0;for(let C=0;C<x.length;C++){let R=x[C],N=b(R,!0);f(R,w.__data,S),S+=N.storage/Float32Array.BYTES_PER_ELEMENT}}else f(x,w.__data,0);i.bufferSubData(i.UNIFORM_BUFFER,A,w.__data)}}function f(w,_,y){typeof w=="number"||typeof w=="boolean"?_[y]=w:w.isMatrix3?(_[y]=w.elements[0],_[y+1]=w.elements[1],_[y+2]=w.elements[2],_[y+3]=0,_[y+4]=w.elements[3],_[y+5]=w.elements[4],_[y+6]=w.elements[5],_[y+7]=0,_[y+8]=w.elements[6],_[y+9]=w.elements[7],_[y+10]=w.elements[8],_[y+11]=0):ArrayBuffer.isView(w)?_.set(w.subarray(0,_.length-y),y):w.toArray(_,y)}function u(w,_,y,E){let A=w.value,x=_+"_"+y;if(Array.isArray(A)){E[x]===void 0&&(E[x]=[]);let S=E[x],C=!1;for(let R=0;R<A.length;R++)d(A[R],S,R)===!0&&(C=!0);return C}return d(A,E,x)}function d(w,_,y){if(_[y]===void 0)return typeof w=="number"||typeof w=="boolean"?_[y]=w:ArrayBuffer.isView(w)?_[y]=w.slice():_[y]=w.clone(),!0;{let E=_[y];if(typeof w=="number"||typeof w=="boolean"){if(E!==w)return _[y]=w,!0}else{if(ArrayBuffer.isView(w))return!0;if(E.equals(w)===!1)return E.copy(w),!0}}return!1}function m(w){let _=w.uniforms,y=0,E=16;for(let x=0,S=_.length;x<S;x++){let C=Array.isArray(_[x])?_[x]:[_[x]];for(let R=0,N=C.length;R<N;R++){let O=C[R],z=Array.isArray(O.value)?O.value:[O.value],P=Array.isArray(_[x])||Array.isArray(O.value),G=y;for(let D=0,K=z.length;D<K;D++){let q=z[D],j=b(q,P),se=y%E,oe=se%j.boundary,de=se+oe;y+=oe,de!==0&&E-de<j.storage&&(y+=E-de),D===0&&(G=y),y+=j.storage}let J=O.type==="int"?Int32Array:O.type==="uint"?Uint32Array:Float32Array;O.__data=new J((y-G)/Float32Array.BYTES_PER_ELEMENT),O.__offset=G}}let A=y%E;return A>0&&(y+=E-A),w.__size=y,w.__cache={},this}function b(w,_){let y={boundary:0,storage:0};return typeof w=="number"||typeof w=="boolean"?(y.boundary=4,y.storage=4):w.isVector2?(y.boundary=8,y.storage=8):w.isVector3||w.isColor?(y.boundary=16,y.storage=12):w.isVector4?(y.boundary=16,y.storage=16):w.isMatrix3?(y.boundary=16,y.storage=48):w.isMatrix4?(y.boundary=16,y.storage=64):w.isTexture?Xe("WebGLRenderer: Texture samplers can not be part of an uniforms group."):ArrayBuffer.isView(w)?(y.boundary=16,y.storage=w.byteLength):Xe("WebGLRenderer: Unsupported uniform value type.",w),_===!0&&(y.boundary=16,y.storage=Math.ceil(y.storage/16)*16),y}function p(w){let _=w.target;_.removeEventListener("dispose",p),i.deleteBuffer(s[_.id]),delete s[_.id],delete r[_.id]}function g(){for(let w in s)i.deleteBuffer(s[w]);s={},r={}}return{bind:a,update:o,dispose:g}}var Zb=new Uint16Array([12469,15057,12620,14925,13266,14620,13807,14376,14323,13990,14545,13625,14713,13328,14840,12882,14931,12528,14996,12233,15039,11829,15066,11525,15080,11295,15085,10976,15082,10705,15073,10495,13880,14564,13898,14542,13977,14430,14158,14124,14393,13732,14556,13410,14702,12996,14814,12596,14891,12291,14937,11834,14957,11489,14958,11194,14943,10803,14921,10506,14893,10278,14858,9960,14484,14039,14487,14025,14499,13941,14524,13740,14574,13468,14654,13106,14743,12678,14818,12344,14867,11893,14889,11509,14893,11180,14881,10751,14852,10428,14812,10128,14765,9754,14712,9466,14764,13480,14764,13475,14766,13440,14766,13347,14769,13070,14786,12713,14816,12387,14844,11957,14860,11549,14868,11215,14855,10751,14825,10403,14782,10044,14729,9651,14666,9352,14599,9029,14967,12835,14966,12831,14963,12804,14954,12723,14936,12564,14917,12347,14900,11958,14886,11569,14878,11247,14859,10765,14828,10401,14784,10011,14727,9600,14660,9289,14586,8893,14508,8533,15111,12234,15110,12234,15104,12216,15092,12156,15067,12010,15028,11776,14981,11500,14942,11205,14902,10752,14861,10393,14812,9991,14752,9570,14682,9252,14603,8808,14519,8445,14431,8145,15209,11449,15208,11451,15202,11451,15190,11438,15163,11384,15117,11274,15055,10979,14994,10648,14932,10343,14871,9936,14803,9532,14729,9218,14645,8742,14556,8381,14461,8020,14365,7603,15273,10603,15272,10607,15267,10619,15256,10631,15231,10614,15182,10535,15118,10389,15042,10167,14963,9787,14883,9447,14800,9115,14710,8665,14615,8318,14514,7911,14411,7507,14279,7198,15314,9675,15313,9683,15309,9712,15298,9759,15277,9797,15229,9773,15166,9668,15084,9487,14995,9274,14898,8910,14800,8539,14697,8234,14590,7790,14479,7409,14367,7067,14178,6621,15337,8619,15337,8631,15333,8677,15325,8769,15305,8871,15264,8940,15202,8909,15119,8775,15022,8565,14916,8328,14804,8009,14688,7614,14569,7287,14448,6888,14321,6483,14088,6171,15350,7402,15350,7419,15347,7480,15340,7613,15322,7804,15287,7973,15229,8057,15148,8012,15046,7846,14933,7611,14810,7357,14682,7069,14552,6656,14421,6316,14251,5948,14007,5528,15356,5942,15356,5977,15353,6119,15348,6294,15332,6551,15302,6824,15249,7044,15171,7122,15070,7050,14949,6861,14818,6611,14679,6349,14538,6067,14398,5651,14189,5311,13935,4958,15359,4123,15359,4153,15356,4296,15353,4646,15338,5160,15311,5508,15263,5829,15188,6042,15088,6094,14966,6001,14826,5796,14678,5543,14527,5287,14377,4985,14133,4586,13869,4257,15360,1563,15360,1642,15358,2076,15354,2636,15341,3350,15317,4019,15273,4429,15203,4732,15105,4911,14981,4932,14836,4818,14679,4621,14517,4386,14359,4156,14083,3795,13808,3437,15360,122,15360,137,15358,285,15355,636,15344,1274,15322,2177,15281,2765,15215,3223,15120,3451,14995,3569,14846,3567,14681,3466,14511,3305,14344,3121,14037,2800,13753,2467,15360,0,15360,1,15359,21,15355,89,15346,253,15325,479,15287,796,15225,1148,15133,1492,15008,1749,14856,1882,14685,1886,14506,1783,14324,1608,13996,1398,13702,1183]),Vn=null;function Jb(){return Vn===null&&(Vn=new Wa(Zb,16,16,vi,Pn),Vn.name="DFG_LUT",Vn.minFilter=rn,Vn.magFilter=rn,Vn.wrapS=Fn,Vn.wrapT=Fn,Vn.generateMipmaps=!1,Vn.needsUpdate=!0),Vn}var ll=class{constructor(e={}){let{canvas:t=od(),context:n=null,depth:s=!0,stencil:r=!1,alpha:a=!1,antialias:o=!1,premultipliedAlpha:c=!0,preserveDrawingBuffer:l=!1,powerPreference:h="default",failIfMajorPerformanceCaveat:f=!1,reversedDepthBuffer:u=!1,outputBufferType:d=cn}=e;this.isWebGLRenderer=!0;let m;if(n!==null){if(typeof WebGLRenderingContext<"u"&&n instanceof WebGLRenderingContext)throw new Error("THREE.WebGLRenderer: WebGL 1 is not supported since r163.");m=n.getContextAttributes().alpha}else m=a;let b=d,p=new Set([Ao,Eo,wo]),g=new Set([cn,Rn,Rs,Vi,Mo,So]),w=new Uint32Array(4),_=new Int32Array(4),y={textures:[],min:[],max:[],resolution:[]},E=null,A=null,x=[],S=[],C=null;this.domElement=t,this.debug={checkShaderErrors:!0,diagnostics:{keywords:!1},onShaderError:null},this.autoClear=!0,this.autoClearColor=!0,this.autoClearDepth=!0,this.autoClearStencil=!0,this.sortObjects=!0,this.clippingPlanes=[],this.localClippingEnabled=!1,this.toneMapping=Gn,this.toneMappingExposure=1,this.transmissionResolutionScale=1;let R=this,N=!1,O=null,z=null,P=null,G=null;this._outputColorSpace=fn;let J=0,D=0,K=null,q=-1,j=null,se=new Ct,oe=new Ct,de=null,H=new st(0),he=0,ve=t.width,Ge=t.height,Te=1,Be=null,vt=null,Ve=new Ct(0,0,ve,Ge),tt=new Ct(0,0,ve,Ge),nt=!1,ae=new pi,ge=new Xa,xe=!1,Pe=!1,k=new St,ie=new B,le=new Ct,Oe={background:null,fog:null,environment:null,overrideMaterial:null,isScene:!0},Je=!1;function Ie(){return K===null?Te:1}let U=n;function _t(M,F){return t.getContext(M,F)}let $e,gt,_e,pt,He,qe,T,v,W,V,Q,ue,pe,ee,te,me,I,re,ne,Se,be,ye,ze;try{let M={alpha:!0,depth:s,stencil:r,antialias:o,premultipliedAlpha:c,preserveDrawingBuffer:l,powerPreference:h,failIfMajorPerformanceCaveat:f};if("setAttribute"in t&&t.setAttribute("data-engine",`three.js r${"187"}`),t.addEventListener("webglcontextlost",We,!1),t.addEventListener("webglcontextrestored",it,!1),t.addEventListener("webglcontextcreationerror",Ce,!1),U===null){let F="webgl2";if(U=_t(F,M),U===null)throw _t(F)?new Error("THREE.WebGLRenderer: Error creating WebGL context with your selected attributes."):new Error("THREE.WebGLRenderer: Error creating WebGL context.")}rt()}catch(M){throw t.removeEventListener("webglcontextlost",We,!1),t.removeEventListener("webglcontextrestored",it,!1),t.removeEventListener("webglcontextcreationerror",Ce,!1),Ye("WebGLRenderer: "+M.message),M}function rt(){$e=new ax(U),$e.init(),be=new Vb(U,$e),gt=new J0(U,$e,e,be),_e=new zb(U,$e),gt.reversedDepthBuffer&&u&&_e.buffers.depth.setReversed(!0),z=U.createFramebuffer(),P=U.createFramebuffer(),G=U.createFramebuffer(),pt=new cx(U),He=new Ab,qe=new Gb(U,$e,_e,He,gt,be,pt),T=new rx(R),v=new um(U),ye=new Y0(U,v),W=new ox(U,v,pt,ye),V=new ux(U,W,v,ye,pt),re=new hx(U,gt,qe),te=new $0(He),Q=new Eb(R,T,$e,gt,ye,te),ue=new qb(R,He),pe=new Cb,ee=new Db($e),I=new q0(R,T,_e,V,m,c),me=new Bb(R,V,gt),ze=new Yb(U,pt,gt,_e),ne=new Z0(U,$e,pt),Se=new lx(U,$e,pt),pt.programs=Q.programs,R.capabilities=gt,R.extensions=$e,R.properties=He,R.renderLists=pe,R.shadowMap=me,R.state=_e,R.info=pt}b!==cn&&(C=new fx(b,t.width,t.height,o,s,r));let fe=new Kc(R,U);this.xr=fe,this.getContext=function(){return U},this.getContextAttributes=function(){return U.getContextAttributes()},this.forceContextLoss=function(){let M=$e.get("WEBGL_lose_context");M&&M.loseContext()},this.forceContextRestore=function(){let M=$e.get("WEBGL_lose_context");M&&M.restoreContext()},this.getPixelRatio=function(){return Te},this.setPixelRatio=function(M){M!==void 0&&(Te=M,this.setSize(ve,Ge,!1))},this.getSize=function(M){return M.set(ve,Ge)},this.setSize=function(M,F,$=!0){if(fe.isPresenting){Xe("WebGLRenderer: Can't change size while VR device is presenting.");return}ve=M,Ge=F,t.width=Math.floor(M*Te),t.height=Math.floor(F*Te),$===!0&&(t.style.width=M+"px",t.style.height=F+"px"),C!==null&&C.setSize(t.width,t.height),this.setViewport(0,0,M,F)},this.getDrawingBufferSize=function(M){return M.set(ve*Te,Ge*Te).floor()},this.setDrawingBufferSize=function(M,F,$){ve=M,Ge=F,Te=$,t.width=Math.floor(M*$),t.height=Math.floor(F*$),this.setViewport(0,0,M,F)},this.setEffects=function(M){if(b===cn){Ye("WebGLRenderer: setEffects() requires outputBufferType set to HalfFloatType or FloatType.");return}if(M){for(let F=0;F<M.length;F++)if(M[F].isOutputPass===!0){Xe("WebGLRenderer: OutputPass is not needed in setEffects(). Tone mapping and color space conversion are applied automatically.");break}}C.setEffects(M||[])},this.getCurrentViewport=function(M){return M.copy(se)},this.getViewport=function(M){return M.copy(Ve)},this.setViewport=function(M,F,$,X){M.isVector4?Ve.set(M.x,M.y,M.z,M.w):Ve.set(M,F,$,X),_e.viewport(se.copy(Ve).multiplyScalar(Ie()).round())},this.getScissor=function(M){return M.copy(tt)},this.setScissor=function(M,F,$,X){M.isVector4?tt.set(M.x,M.y,M.z,M.w):tt.set(M,F,$,X),_e.scissor(oe.copy(tt).multiplyScalar(Ie()).round())},this.getScissorTest=function(){return nt},this.setScissorTest=function(M){_e.setScissorTest(nt=M)},this.setOpaqueSort=function(M){Be=M},this.setTransparentSort=function(M){vt=M},this.getClearColor=function(M){return M.copy(I.getClearColor())},this.setClearColor=function(){I.setClearColor(...arguments)},this.getClearAlpha=function(){return I.getClearAlpha()},this.setClearAlpha=function(){I.setClearAlpha(...arguments)},this.clear=function(M=!0,F=!0,$=!0){let X=0;if(M){let Y=!1;if(K!==null){let Ae=K.texture.format;Y=p.has(Ae)}if(Y){let Ae=K.texture.type,Le=g.has(Ae),Ee=I.getClearColor(),Ne=I.getClearAlpha(),ke=Ee.r,et=Ee.g,lt=Ee.b;Le?(w[0]=ke,w[1]=et,w[2]=lt,w[3]=Ne,U.clearBufferuiv(U.COLOR,0,w)):(_[0]=ke,_[1]=et,_[2]=lt,_[3]=Ne,U.clearBufferiv(U.COLOR,0,_))}else X|=U.COLOR_BUFFER_BIT}F&&(X|=U.DEPTH_BUFFER_BIT,this.state.buffers.depth.setMask(!0)),$&&(X|=U.STENCIL_BUFFER_BIT,this.state.buffers.stencil.setMask(4294967295)),X!==0&&U.clear(X)},this.clearColor=function(){this.clear(!0,!1,!1)},this.clearDepth=function(){this.clear(!1,!0,!1)},this.clearStencil=function(){this.clear(!1,!1,!0)},this.setNodesHandler=function(M){M.setRenderer(this),O=M},this.dispose=function(){t.removeEventListener("webglcontextlost",We,!1),t.removeEventListener("webglcontextrestored",it,!1),t.removeEventListener("webglcontextcreationerror",Ce,!1),I.dispose(),pe.dispose(),ee.dispose(),qe.dispose(),He.dispose(),T.dispose(),V.dispose(),W.dispose(),ye.dispose(),ze.dispose(),Q.dispose(),fe.dispose(),fe.removeEventListener("sessionstart",ah),fe.removeEventListener("sessionend",oh),Mi.stop()};function We(M){M.preventDefault(),Ks("WebGLRenderer: Context Lost."),N=!0}function it(){Ks("WebGLRenderer: Context Restored."),N=!1;let M=pt.autoReset,F=me.enabled,$=me.autoUpdate,X=me.needsUpdate,Y=me.type;rt(),pt.autoReset=M,me.enabled=F,me.autoUpdate=$,me.needsUpdate=X,me.type=Y}function Ce(M){Ye("WebGLRenderer: A WebGL context could not be created. Reason: ",M.statusMessage)}function xt(M){let F=M.target;F.removeEventListener("dispose",xt),Bt(F)}function Bt(M){ai(M),He.remove(M)}function ai(M){let F=He.get(M).programs;F!==void 0&&(F.forEach(function($){Q.releaseProgram($)}),M.isShaderMaterial&&Q.releaseShaderCache(M))}this.renderBufferDirect=function(M,F,$,X,Y,Ae){F===null&&(F=Oe);let Le=Y.isMesh&&Y.matrixWorld.determinantAffine()<0,Ee=Sf(M,F,$,X,Y);_e.setMaterial(X,Le);let Ne=$.index,ke=1;if(X.wireframe===!0){if(Ne=W.getWireframeAttribute($),Ne===void 0)return;ke=2}let et=$.drawRange,lt=$.attributes.position,Ue=et.start*ke,ct=(et.start+et.count)*ke;Ae!==null&&(Ue=Math.max(Ue,Ae.start*ke),ct=Math.min(ct,(Ae.start+Ae.count)*ke)),Ne!==null?(Ue=Math.max(Ue,0),ct=Math.min(ct,Ne.count)):lt!=null&&(Ue=Math.max(Ue,0),ct=Math.min(ct,lt.count));let Dt=ct-Ue;if(Dt<0||Dt===1/0)return;ye.setup(Y,X,Ee,$,Ne);let wt,yt=ne;if(Ne!==null&&(wt=v.get(Ne),yt=Se,yt.setIndex(wt)),Y.isMesh)X.wireframe===!0?(_e.setLineWidth(X.wireframeLinewidth*Ie()),yt.setMode(U.LINES)):yt.setMode(U.TRIANGLES);else if(Y.isLine){let Zt=X.linewidth;Zt===void 0&&(Zt=1),_e.setLineWidth(Zt*Ie()),Y.isLineSegments?yt.setMode(U.LINES):Y.isLineLoop?yt.setMode(U.LINE_LOOP):yt.setMode(U.LINE_STRIP)}else Y.isPoints?yt.setMode(U.POINTS):Y.isSprite&&yt.setMode(U.TRIANGLES);if(Y.isBatchedMesh)if($e.get("WEBGL_multi_draw"))yt.renderMultiDraw(Y._multiDrawStarts,Y._multiDrawCounts,Y._multiDrawCount);else{let Zt=Y._multiDrawStarts,Fe=Y._multiDrawCounts,en=Y._multiDrawCount,dt=Ne?v.get(Ne).bytesPerElement:1,Si=He.get(X).currentProgram.getUniforms();for(let Jt=0;Jt<en;Jt++)Si.setValue(U,"_gl_DrawID",Jt),yt.render(Zt[Jt]/dt,Fe[Jt])}else if(Y.isInstancedMesh)yt.renderInstances(Ue,Dt,Y.count);else if($.isInstancedBufferGeometry){let Zt=$._maxInstanceCount!==void 0?$._maxInstanceCount:1/0,Fe=Math.min($.instanceCount,Zt);yt.renderInstances(Ue,Dt,Fe)}else yt.render(Ue,Dt)};function rh(M,F,$,X){O!==null&&M.isNodeMaterial&&O.setObject(X,M),xe===!0&&te.setState(M,$,!1),M.transparent===!0&&M.side===zn&&M.forceSinglePass===!1?(M.side=on,M.needsUpdate=!0,Is(M,F,X),M.side=bi,M.needsUpdate=!0,Is(M,F,X),M.side=zn):Is(M,F,X)}this.compile=function(M,F,$=null){$===null&&($=M),O!==null&&O.renderStart(M,F,$),A=ee.get($),A.init(F),S.push(A),$.traverseVisible(function(Y){Y.isLight&&Y.layers.test(F.layers)&&(A.pushLight(Y),Y.castShadow&&A.pushShadow(Y))}),M!==$&&M.traverseVisible(function(Y){Y.isLight&&Y.layers.test(F.layers)&&(A.pushLight(Y),Y.castShadow&&A.pushShadow(Y))}),A.setupLights(),O!==null&&O.updateLights(A.state.lightsArray),Pe=this.localClippingEnabled,xe=te.init(this.clippingPlanes,Pe),xe===!0&&te.setGlobalState(this.clippingPlanes,F),O!==null&&me.render(A.state.shadowsArray,$,F);let X=new Set;return M.traverse(function(Y){if(!(Y.isMesh||Y.isPoints||Y.isLine||Y.isSprite))return;let Ae=Y.material;if(Ae)if(Array.isArray(Ae))for(let Le=0;Le<Ae.length;Le++){let Ee=Ae[Le];rh(Ee,$,F,Y),X.add(Ee)}else rh(Ae,$,F,Y),X.add(Ae)}),A=S.pop(),O!==null&&O.renderEnd(),X},this.compileAsync=function(M,F,$=null){let X=this.compile(M,F,$);return new Promise(Y=>{function Ae(){if(X.forEach(function(Le){let Ne=He.get(Le).currentProgram;(Ne===void 0||Ne.isReady())&&X.delete(Le)}),X.size===0){Y(M);return}setTimeout(Ae,10)}$e.get("KHR_parallel_shader_compile")!==null?Ae():setTimeout(Ae,10)})};let pl=null;function yf(M){pl&&pl(M)}function ah(){Mi.stop()}function oh(){Mi.start()}let Mi=new Wd;Mi.setAnimationLoop(yf),typeof self<"u"&&Mi.setContext(self),this.setAnimationLoop=function(M){pl=M,fe.setAnimationLoop(M),M===null?Mi.stop():Mi.start()},fe.addEventListener("sessionstart",ah),fe.addEventListener("sessionend",oh),this.render=function(M,F){if(F!==void 0&&F.isCamera!==!0){Ye("WebGLRenderer.render: camera is not an instance of THREE.Camera.");return}if(N===!0)return;O!==null&&O.renderStart(M,F);let $=fe.enabled===!0&&fe.isPresenting===!0,X=C!==null&&(K===null||$)&&C.begin(R,K);if(M.matrixWorldAutoUpdate===!0&&M.updateMatrixWorld(),F.parent===null&&F.matrixWorldAutoUpdate===!0&&F.updateMatrixWorld(),fe.enabled===!0&&fe.isPresenting===!0&&(C===null||C.isCompositing()===!1)&&(fe.cameraAutoUpdate===!0&&fe.updateCamera(F),F=fe.getCamera()),M.isScene===!0&&M.onBeforeRender(R,M,F,K),A=ee.get(M,S.length),A.init(F),A.state.textureUnits=qe.getTextureUnits(),S.push(A),k.multiplyMatrices(F.projectionMatrix,F.matrixWorldInverse),F.isArrayCamera?ge.setFromArrayCamera(F):ae.setFromProjectionMatrix(k,vn,F.reversedDepth),Pe=this.localClippingEnabled,xe=te.init(this.clippingPlanes,Pe),E=pe.get(M,x.length),E.init(),x.push(E),this.info.render.frame++,fe.enabled===!0&&fe.isPresenting===!0){let Le=R.xr.getDepthSensingMesh();Le!==null&&ml(Le,F,-1/0,R.sortObjects)}ml(M,F,0,R.sortObjects),E.finish(),O!==null&&O.updateLights(A.state.lightsArray),R.sortObjects===!0&&E.sort(Be,vt),Je=fe.enabled===!1||fe.isPresenting===!1||fe.hasDepthSensing()===!1,Je&&I.addToRenderList(E,M),this.info.autoReset===!0&&this.info.reset(),xe===!0&&te.beginShadows();let Y=A.state.shadowsArray;if(me.render(Y,M,F),xe===!0&&te.endShadows(),(X&&C.hasRenderPass())===!1){let Le=E.opaque,Ee=E.transmissive;if(A.setupLights(),F.isArrayCamera){let Ne=F.cameras;if(Ee.length>0)for(let ke=0,et=Ne.length;ke<et;ke++){let lt=Ne[ke];ch(Le,Ee,M,lt)}Je&&I.render(M);for(let ke=0,et=Ne.length;ke<et;ke++){let lt=Ne[ke];lh(E,M,lt,lt.viewport)}}else Ee.length>0&&ch(Le,Ee,M,F),Je&&I.render(M),lh(E,M,F)}K!==null&&D===0&&(qe.updateMultisampleRenderTarget(K),qe.updateRenderTargetMipmap(K)),X&&C.end(R),M.isScene===!0&&M.onAfterRender(R,M,F),ye.resetDefaultState(),q=-1,j=null,S.pop(),S.length>0?(A=S[S.length-1],qe.setTextureUnits(A.state.textureUnits),xe===!0&&te.setGlobalState(R.clippingPlanes,A.state.camera)):A=null,x.pop(),x.length>0?E=x[x.length-1]:E=null,O!==null&&O.renderEnd()};function ml(M,F,$,X){if(M.visible===!1)return;if(M.layers.test(F.layers)){if(M.isGroup)$=M.renderOrder;else if(M.isLOD)M.autoUpdate===!0&&M.update(F);else if(M.isLight)A.pushLight(M),M.castShadow&&A.pushShadow(M);else if(M.isSprite){let Le=F.isArrayCamera?ge:ae;if(!M.frustumCulled||M.intersectsFrustum(Le)){X&&le.setFromMatrixPosition(M.matrixWorld).applyMatrix4(k);let Ee=V.update(M),Ne=M.material;Ne.visible&&E.push(M,Ee,Ne,$,le.z,null,F)}}else if(M.isMesh||M.isLine||M.isPoints){let Le=F.isArrayCamera?ge:ae;if(!M.frustumCulled||M.intersectsFrustum(Le)){let Ee=V.update(M),Ne=M.material;if(X&&(M.boundingSphere!==void 0?(M.boundingSphere===null&&M.computeBoundingSphere(),le.copy(M.boundingSphere.center)):(Ee.boundingSphere===null&&Ee.computeBoundingSphere(),le.copy(Ee.boundingSphere.center)),le.applyMatrix4(M.matrixWorld).applyMatrix4(k)),Array.isArray(Ne)){let ke=Ee.groups;for(let et=0,lt=ke.length;et<lt;et++){let Ue=ke[et],ct=Ne[Ue.materialIndex];ct&&ct.visible&&E.push(M,Ee,ct,$,le.z,Ue,F)}}else Ne.visible&&E.push(M,Ee,Ne,$,le.z,null,F)}}}let Ae=M.children;for(let Le=0,Ee=Ae.length;Le<Ee;Le++)ml(Ae[Le],F,$,X)}function lh(M,F,$,X){let{opaque:Y,transmissive:Ae,transparent:Le}=M;A.setupLightsView($),xe===!0&&te.setGlobalState(R.clippingPlanes,$),X&&_e.viewport(se.copy(X)),Y.length>0&&Gr(Y,F,$),Ae.length>0&&Gr(Ae,F,$),Le.length>0&&Gr(Le,F,$),_e.buffers.depth.setTest(!0),_e.buffers.depth.setMask(!0),_e.buffers.color.setMask(!0),_e.setPolygonOffset(!1)}function ch(M,F,$,X){if(($.isScene===!0?$.overrideMaterial:null)!==null)return;if(A.state.transmissionRenderTarget[X.id]===void 0){let Ue=$e.has("EXT_color_buffer_half_float")||$e.has("EXT_color_buffer_float");A.state.transmissionRenderTarget[X.id]=new pn(1,1,{generateMipmaps:!0,type:Ue?Pn:cn,minFilter:ni,samples:Math.max(4,gt.samples),stencilBuffer:r,resolveDepthBuffer:!1,resolveStencilBuffer:!1,storeMultisampledDepthBuffer:!1,storeMultisampledStencilBuffer:!1,colorSpace:ht.workingColorSpace})}let Ae=A.state.transmissionRenderTarget[X.id],Le=X.viewport||se;Ae.setSize(Le.z*R.transmissionResolutionScale,Le.w*R.transmissionResolutionScale);let Ee=R.getRenderTarget(),Ne=R.getActiveCubeFace(),ke=R.getActiveMipmapLevel();R.setRenderTarget(Ae),R.getClearColor(H),he=R.getClearAlpha(),he<1&&R.setClearColor(16777215,.5),R.clear(),Je&&I.render($);let et=R.toneMapping;R.toneMapping=Gn;let lt=X.viewport;if(X.viewport!==void 0&&(X.viewport=void 0),A.setupLightsView(X),xe===!0&&te.setGlobalState(R.clippingPlanes,X),Gr(M,$,X),qe.updateMultisampleRenderTarget(Ae),qe.updateRenderTargetMipmap(Ae),$e.has("WEBGL_multisampled_render_to_texture")===!1){let Ue=!1;for(let ct=0,Dt=F.length;ct<Dt;ct++){let wt=F[ct],{object:yt,geometry:Zt,material:Fe,group:en}=wt;if(Fe.side===zn&&yt.layers.test(X.layers)){let dt=Fe.side;Fe.side=on,Fe.needsUpdate=!0,hh(yt,$,X,Zt,Fe,en),Fe.side=dt,Fe.needsUpdate=!0,Ue=!0}}Ue===!0&&(qe.updateMultisampleRenderTarget(Ae),qe.updateRenderTargetMipmap(Ae))}R.setRenderTarget(Ee,Ne,ke),R.setClearColor(H,he),lt!==void 0&&(X.viewport=lt),R.toneMapping=et}function Gr(M,F,$){let X=F.isScene===!0?F.overrideMaterial:null;for(let Y=0,Ae=M.length;Y<Ae;Y++){let Le=M[Y],{object:Ee,geometry:Ne,group:ke}=Le,et=Le.material;et.allowOverride===!0&&X!==null&&(et=X),Ee.layers.test($.layers)&&hh(Ee,F,$,Ne,et,ke)}}function hh(M,F,$,X,Y,Ae){O!==null&&Y.isNodeMaterial&&O.setObject(M,Y),M.onBeforeRender(R,F,$,X,Y,Ae),M.modelViewMatrix.multiplyMatrices($.matrixWorldInverse,M.matrixWorld),M.normalMatrix.getNormalMatrix(M.modelViewMatrix),Y.onBeforeRender(R,F,$,X,M,Ae),Y.transparent===!0&&Y.side===zn&&Y.forceSinglePass===!1?(Y.side=on,Y.needsUpdate=!0,R.renderBufferDirect($,F,X,Y,M,Ae),Y.side=bi,Y.needsUpdate=!0,R.renderBufferDirect($,F,X,Y,M,Ae),Y.side=zn):R.renderBufferDirect($,F,X,Y,M,Ae),M.onAfterRender(R,F,$,X,Y,Ae)}function uh(M){let F=0;for(let $ of M)$.texture!==null&&F++;return F}function Is(M,F,$){F.isScene!==!0&&(F=Oe);let X=He.get(M),Y=A.state.lights,Ae=A.state.shadowsArray,Le=Y.state.version,Ee=Q.getParameters(M,Y.state,Ae,F,$,A.state.lightProbeGridArray),Ne=Q.getProgramCacheKey(Ee),ke=X.programs;X.environment=M.isMeshStandardMaterial||M.isMeshLambertMaterial||M.isMeshPhongMaterial?F.environment:null,X.fog=F.fog;let et=M.isMeshStandardMaterial||M.isMeshLambertMaterial&&!M.envMap||M.isMeshPhongMaterial&&!M.envMap;X.envMap=T.get(M.envMap||X.environment,et),X.envMapRotation=X.environment!==null&&M.envMap===null?F.environmentRotation:M.envMapRotation,ke===void 0&&(M.addEventListener("dispose",xt),ke=new Map,X.programs=ke,X.programVariants=new Map);let lt=ke.get(Ne);if(lt!==void 0){if(X.currentProgram===lt&&X.lightsStateVersion===Le)return fh(M,Ee),lt}else Ee.uniforms=Q.getUniforms(M),O!==null&&M.isNodeMaterial&&O.build(M,$,Ee),M.onBeforeCompile(Ee,R),lt=Q.acquireProgram(Ee,Ne),ke.set(Ne,lt),X.uniforms=Ee.uniforms;let Ue=X.uniforms;return(!M.isShaderMaterial&&!M.isRawShaderMaterial||M.clipping===!0)&&(Ue.clippingPlanes=te.uniform),fh(M,Ee),X.needsLights=Ef(M),X.lightsStateVersion=Le,X.needsLights&&(Ue.ambientLightColor.value=Y.state.ambient,Ue.lightProbe.value=Y.state.probe,Ue.sunLights.value=Y.state.sun,Ue.sunLightShadows.value=Y.state.sunShadow,Ue.directionalLights.value=Y.state.directional,Ue.directionalLightShadows.value=Y.state.directionalShadow,Ue.spotLights.value=Y.state.spot,Ue.spotLightShadows.value=Y.state.spotShadow,Ue.rectAreaLights.value=Y.state.rectArea,Ue.ltc_1.value=Y.state.rectAreaLTC1,Ue.ltc_2.value=Y.state.rectAreaLTC2,Ue.pointLights.value=Y.state.point,Ue.pointLightShadows.value=Y.state.pointShadow,Ue.hemisphereLights.value=Y.state.hemi,Ue.sunShadowMatrix.value=Y.state.sunShadowMatrix,Ue.sunShadowCascade.value=Y.state.sunShadowCascade,Ue.directionalShadowMatrix.value=Y.state.directionalShadowMatrix,Ue.spotLightMatrix.value=Y.state.spotLightMatrix,Ue.spotLightMap.value=Y.state.spotLightMap,Ue.pointShadowMatrix.value=Y.state.pointShadowMatrix),X.numLightProbeGrids=uh(A.state.lightProbeGridArray),X.currentProgram=lt,X.uniformsList=null,lt}function Mf(M,F,$,X,Y){let Ae=He.get(M),Le=Ae.currentProgram.id+","+X+","+Y,Ee=Ae.programVariants.get(Le);return Ee===void 0?(Ee=Is(M,F,$),Ae.programVariants.set(Le,Ee)):(Ae.currentProgram=Ee,Ae.uniformsList=null,Ae.outputColorSpace=X,Ae.toneMapping=Y),Ee}function dh(M){if(M.uniformsList===null){let F=M.currentProgram.getUniforms();M.uniformsList=Ns.seqWithValue(F.seq,M.uniforms)}return M.uniformsList}function fh(M,F){let $=He.get(M);$.outputColorSpace=F.outputColorSpace,$.batching=F.batching,$.batchingColor=F.batchingColor,$.instancing=F.instancing,$.instancingColor=F.instancingColor,$.instancingMorph=F.instancingMorph,$.skinning=F.skinning,$.morphTargets=F.morphTargets,$.morphNormals=F.morphNormals,$.morphColors=F.morphColors,$.morphTargetsCount=F.morphTargetsCount,$.numClippingPlanes=F.numClippingPlanes,$.numIntersection=F.numClipIntersection,$.vertexAlphas=F.vertexAlphas,$.vertexTangents=F.vertexTangents,$.toneMapping=F.toneMapping}function Sf(M,F,$,X,Y){F.isScene!==!0&&(F=Oe),qe.resetTextureUnits();let Ae=F.fog,Le=X.isMeshStandardMaterial||X.isMeshLambertMaterial||X.isMeshPhongMaterial?F.environment:null,Ee=K===null?R.outputColorSpace:K.isXRRenderTarget===!0?K.texture.colorSpace:ht.workingColorSpace,Ne=X.isMeshStandardMaterial||X.isMeshLambertMaterial&&!X.envMap||X.isMeshPhongMaterial&&!X.envMap,ke=T.get(X.envMap||Le,Ne),et=X.vertexColors===!0&&!!$.attributes.color&&$.attributes.color.itemSize===4,lt=!!$.attributes.tangent&&(!!X.normalMap||X.anisotropy>0),Ue=!!$.morphAttributes.position,ct=!!$.morphAttributes.normal,Dt=!!$.morphAttributes.color,wt=Gn;X.toneMapped&&(K===null||K.isXRRenderTarget===!0)&&(wt=R.toneMapping);let yt=$.morphAttributes.position||$.morphAttributes.normal||$.morphAttributes.color,Zt=yt!==void 0?yt.length:0,Fe=He.get(X),en=A.state.lights;if(xe===!0&&(Pe===!0||M!==j)){let Nt=M===j&&X.id===q;te.setState(X,M,Nt)}let dt=!1,Si=!1;X.version===Fe.__version?Fe.needsLights&&Fe.lightsStateVersion!==en.state.version||Y.isBatchedMesh&&Fe.batching===!1||!Y.isBatchedMesh&&Fe.batching===!0||Y.isBatchedMesh&&Fe.batchingColor===!0&&Y._colorsTexture===null||Y.isBatchedMesh&&Fe.batchingColor===!1&&Y._colorsTexture!==null||Y.isInstancedMesh&&Fe.instancing===!1||!Y.isInstancedMesh&&Fe.instancing===!0||Y.isSkinnedMesh&&Fe.skinning===!1||!Y.isSkinnedMesh&&Fe.skinning===!0||Y.isInstancedMesh&&Fe.instancingColor===!0&&Y.instanceColor===null||Y.isInstancedMesh&&Fe.instancingColor===!1&&Y.instanceColor!==null||Y.isInstancedMesh&&Fe.instancingMorph===!0&&Y.morphTexture===null||Y.isInstancedMesh&&Fe.instancingMorph===!1&&Y.morphTexture!==null||Fe.envMap!==ke||X.fog===!0&&Fe.fog!==Ae||Fe.numClippingPlanes!==void 0&&(Fe.numClippingPlanes!==te.numPlanes||Fe.numIntersection!==te.numIntersection)||Fe.vertexAlphas!==et||Fe.vertexTangents!==lt||Fe.morphTargets!==Ue||Fe.morphNormals!==ct||Fe.morphColors!==Dt||Fe.morphTargetsCount!==Zt||Fe.numLightProbeGrids!==uh(A.state.lightProbeGridArray)?dt=!0:(Fe.outputColorSpace!==Ee||Fe.toneMapping!==wt)&&(Si=!0):(dt=!0,Fe.__version=X.version);let Jt=Fe.currentProgram;(dt===!0||Si===!0)&&(Jt=Si===!0?Mf(X,F,Y,Ee,wt):Is(X,F,Y),O&&X.isNodeMaterial&&O.onUpdateProgram(X,Jt,Fe));let Vr=!1,oi=!1,wi=!1,ut=Jt.getUniforms(),qt=Fe.uniforms;if(_e.useProgram(Jt.program)&&(Vr=!0,oi=!0,wi=!0),X.id!==q&&(q=X.id,oi=!0),Vr||j!==M){_e.buffers.depth.getReversed()&&M.reversedDepth!==!0&&(M._reversedDepth=!0,M.updateProjectionMatrix()),ut.setValue(U,"projectionMatrix",M.projectionMatrix),ut.setValue(U,"viewMatrix",M.matrixWorldInverse);let zt=ut.map.cameraPosition;zt!==void 0&&zt.setValue(U,ie.setFromMatrixPosition(M.matrixWorld)),gt.logarithmicDepthBuffer&&ut.setValue(U,"logDepthBufFC",2/(Math.log(M.far+1)/Math.LN2)),(X.isMeshPhongMaterial||X.isMeshToonMaterial||X.isMeshLambertMaterial||X.isMeshBasicMaterial||X.isMeshStandardMaterial||X.isShaderMaterial)&&ut.setValue(U,"isOrthographic",M.isOrthographicCamera===!0),j!==M&&(j=M,oi=!0,wi=!0)}if(Fe.needsLights&&(en.state.sunShadowMap.length>0&&ut.setValue(U,"sunShadowMap",en.state.sunShadowMap,qe),en.state.directionalShadowMap.length>0&&ut.setValue(U,"directionalShadowMap",en.state.directionalShadowMap,qe),en.state.spotShadowMap.length>0&&ut.setValue(U,"spotShadowMap",en.state.spotShadowMap,qe),en.state.pointShadowMap.length>0&&ut.setValue(U,"pointShadowMap",en.state.pointShadowMap,qe)),Y.isSkinnedMesh){ut.setOptional(U,Y,"bindMatrix"),ut.setOptional(U,Y,"bindMatrixInverse");let Nt=Y.skeleton;Nt&&(Nt.boneTexture===null&&Nt.computeBoneTexture(),ut.setValue(U,"boneTexture",Nt.boneTexture,qe))}Y.isBatchedMesh&&(ut.setOptional(U,Y,"batchingTexture"),ut.setValue(U,"batchingTexture",Y._matricesTexture,qe),ut.setOptional(U,Y,"batchingIdTexture"),ut.setValue(U,"batchingIdTexture",Y._indirectTexture,qe),ut.setOptional(U,Y,"batchingColorTexture"),Y._colorsTexture!==null&&ut.setValue(U,"batchingColorTexture",Y._colorsTexture,qe));let yn=$.morphAttributes;if((yn.position!==void 0||yn.normal!==void 0||yn.color!==void 0)&&re.update(Y,$,Jt),(oi||Fe.receiveShadow!==Y.receiveShadow)&&(Fe.receiveShadow=Y.receiveShadow,ut.setValue(U,"receiveShadow",Y.receiveShadow)),(X.isMeshStandardMaterial||X.isMeshLambertMaterial||X.isMeshPhongMaterial)&&X.envMap===null&&F.environment!==null&&(qt.envMapIntensity.value=F.environmentIntensity),qt.dfgLUT!==void 0&&(qt.dfgLUT.value=Jb()),oi){if(ut.setValue(U,"toneMappingExposure",R.toneMappingExposure),Fe.needsLights&&wf(qt,wi),Ae&&X.fog===!0&&ue.refreshFogUniforms(qt,Ae),ue.refreshMaterialUniforms(qt,X,Te,Ge,A.state.transmissionRenderTarget[M.id]),Fe.needsLights&&Fe.numLightProbeGrids>0){let Nt=y,zt=0;for(let Wn of A.state.lightProbeGridArray)Wn.texture!==null&&(Nt.textures[zt]=Wn.texture,Nt.min[zt]=Wn.boundingBox.min,Nt.max[zt]=Wn.boundingBox.max,Nt.resolution[zt]=Wn.resolution,zt++);for(let Wn in Nt)Nt[Wn].length=zt;qt.probesSH.value=Nt.textures,qt.probesMin.value=Nt.min,qt.probesMax.value=Nt.max,qt.probesResolution.value=Nt.resolution}Ns.upload(U,dh(Fe),qt,qe)}if(X.isShaderMaterial&&X.uniformsNeedUpdate===!0&&(Ns.upload(U,dh(Fe),qt,qe),X.uniformsNeedUpdate=!1),X.isSpriteMaterial&&ut.setValue(U,"center",Y.center),ut.setValue(U,"modelViewMatrix",Y.modelViewMatrix),ut.setValue(U,"normalMatrix",Y.normalMatrix),ut.setValue(U,"modelMatrix",Y.matrixWorld),X.uniformsGroups!==void 0){let Nt=X.uniformsGroups;for(let zt=0,Wn=Nt.length;zt<Wn;zt++){let mh=Nt[zt];ze.update(mh,Jt),ze.bind(mh,Jt)}}return Jt}function wf(M,F){M.ambientLightColor.needsUpdate=F,M.lightProbe.needsUpdate=F,M.sunLights.needsUpdate=F,M.sunLightShadows.needsUpdate=F,M.directionalLights.needsUpdate=F,M.directionalLightShadows.needsUpdate=F,M.pointLights.needsUpdate=F,M.pointLightShadows.needsUpdate=F,M.spotLights.needsUpdate=F,M.spotLightShadows.needsUpdate=F,M.rectAreaLights.needsUpdate=F,M.hemisphereLights.needsUpdate=F}function Ef(M){return M.isMeshLambertMaterial||M.isMeshToonMaterial||M.isMeshPhongMaterial||M.isMeshStandardMaterial||M.isShadowMaterial||M.isShaderMaterial&&M.lights===!0}this.getActiveCubeFace=function(){return J},this.getActiveMipmapLevel=function(){return D},this.getRenderTarget=function(){return K},this.setRenderTargetTextures=function(M,F,$){let X=He.get(M);X.__autoAllocateDepthBuffer=M.resolveDepthBuffer===!1,X.__autoAllocateDepthBuffer===!1&&(X.__useRenderToTexture=!1),He.get(M.texture).__webglTexture=F,He.get(M.depthTexture).__webglTexture=X.__autoAllocateDepthBuffer?void 0:$,X.__hasExternalTextures=!0},this.setRenderTargetFramebuffer=function(M,F){let $=He.get(M);$.__webglFramebuffer=F,$.__useDefaultFramebuffer=F===void 0},this.setRenderTarget=function(M,F=0,$=0){K=M,J=F,D=$;let X=null,Y=!1,Ae=!1;if(M){let Ee=He.get(M);if(Ee.__useDefaultFramebuffer!==void 0){_e.bindFramebuffer(U.FRAMEBUFFER,Ee.__webglFramebuffer),se.copy(M.viewport),oe.copy(M.scissor),de=M.scissorTest,_e.viewport(se),_e.scissor(oe),_e.setScissorTest(de),q=-1;return}else if(Ee.__webglFramebuffer===void 0)qe.setupRenderTarget(M);else if(Ee.__hasExternalTextures)qe.rebindTextures(M,He.get(M.texture).__webglTexture,He.get(M.depthTexture).__webglTexture);else if(M.depthBuffer){let et=M.depthTexture;if(Ee.__boundDepthTexture!==et){if(et!==null&&He.has(et)&&(M.width!==et.image.width||M.height!==et.image.height))throw new Error("THREE.WebGLRenderer: Attached DepthTexture is initialized to the incorrect size.");qe.setupDepthRenderbuffer(M)}}let Ne=M.texture;(Ne.isData3DTexture||Ne.isDataArrayTexture||Ne.isCompressedArrayTexture)&&(Ae=!0);let ke=He.get(M).__webglFramebuffer;M.isWebGLCubeRenderTarget?(Array.isArray(ke[F])?X=ke[F][$]:X=ke[F],Y=!0):M.samples>0&&qe.useMultisampledRTT(M)===!1?X=He.get(M).__webglMultisampledFramebuffer:Array.isArray(ke)?X=ke[$]:X=ke,se.copy(M.viewport),oe.copy(M.scissor),de=M.scissorTest}else se.copy(Ve).multiplyScalar(Te).floor(),oe.copy(tt).multiplyScalar(Te).floor(),de=nt;if($!==0&&(X=z),_e.bindFramebuffer(U.FRAMEBUFFER,X)&&_e.drawBuffers(M,X),_e.viewport(se),_e.scissor(oe),_e.setScissorTest(de),Y){let Ee=He.get(M.texture);U.framebufferTexture2D(U.FRAMEBUFFER,U.COLOR_ATTACHMENT0,U.TEXTURE_CUBE_MAP_POSITIVE_X+F,Ee.__webglTexture,$)}else if(Ae){let Ee=F;for(let Ne=0;Ne<M.textures.length;Ne++){let ke=He.get(M.textures[Ne]);U.framebufferTextureLayer(U.FRAMEBUFFER,U.COLOR_ATTACHMENT0+Ne,ke.__webglTexture,$,Ee)}}else if(M!==null&&$!==0){let Ee=He.get(M.texture);U.framebufferTexture2D(U.FRAMEBUFFER,U.COLOR_ATTACHMENT0,U.TEXTURE_2D,Ee.__webglTexture,$)}q=-1};function ph(M){let F=He.get(M);return(F.__readFormat!==M.format||F.__readType!==M.type)&&(F.__readFormat=M.format,F.__readType=M.type,F.__formatReadable=gt.textureFormatReadable(M.format),F.__typeReadable=gt.textureTypeReadable(M.type)),F}this.readRenderTargetPixels=function(M,F,$,X,Y,Ae,Le,Ee=0){if(!(M&&M.isWebGLRenderTarget)){Ye("WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");return}let Ne=He.get(M).__webglFramebuffer;if(M.isWebGLCubeRenderTarget&&Le!==void 0&&(Ne=Ne[Le],Array.isArray(Ne)&&(Ne=Ne[0])),Ne){_e.bindFramebuffer(U.FRAMEBUFFER,Ne);try{let ke=M.textures[Ee],et=ke.format,lt=ke.type;M.textures.length>1&&U.readBuffer(U.COLOR_ATTACHMENT0+Ee);let Ue=ph(ke);if(Ue.__formatReadable===!1){Ye("WebGLRenderer.readRenderTargetPixels: renderTarget is not in RGBA or implementation defined format.");return}if(Ue.__typeReadable===!1){Ye("WebGLRenderer.readRenderTargetPixels: renderTarget is not in UnsignedByteType or implementation defined type.");return}F>=0&&F<=M.width-X&&$>=0&&$<=M.height-Y&&U.readPixels(F,$,X,Y,be.convert(et),be.convert(lt),Ae)}finally{let ke=K!==null?He.get(K).__webglFramebuffer:null;_e.bindFramebuffer(U.FRAMEBUFFER,ke)}}},this.readRenderTargetPixelsAsync=async function(M,F,$,X,Y,Ae,Le,Ee=0){if(!(M&&M.isWebGLRenderTarget))throw new Error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");let Ne=He.get(M).__webglFramebuffer;if(M.isWebGLCubeRenderTarget&&Le!==void 0&&(Ne=Ne[Le],Array.isArray(Ne)&&(Ne=Ne[0])),Ne)if(F>=0&&F<=M.width-X&&$>=0&&$<=M.height-Y){_e.bindFramebuffer(U.FRAMEBUFFER,Ne);let ke=M.textures[Ee],et=ke.format,lt=ke.type;M.textures.length>1&&U.readBuffer(U.COLOR_ATTACHMENT0+Ee);let Ue=ph(ke);if(Ue.__formatReadable===!1)throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in RGBA or implementation defined format.");if(Ue.__typeReadable===!1)throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in UnsignedByteType or implementation defined type.");let ct=U.createBuffer();U.bindBuffer(U.PIXEL_PACK_BUFFER,ct),U.bufferData(U.PIXEL_PACK_BUFFER,Ae.byteLength,U.STREAM_READ),U.readPixels(F,$,X,Y,be.convert(et),be.convert(lt),0),U.bindBuffer(U.PIXEL_PACK_BUFFER,null);let Dt=K!==null?He.get(K).__webglFramebuffer:null;_e.bindFramebuffer(U.FRAMEBUFFER,Dt);let wt=U.fenceSync(U.SYNC_GPU_COMMANDS_COMPLETE,0);return U.flush(),await cd(U,wt,4),U.bindBuffer(U.PIXEL_PACK_BUFFER,ct),U.getBufferSubData(U.PIXEL_PACK_BUFFER,0,Ae),U.bindBuffer(U.PIXEL_PACK_BUFFER,null),U.deleteBuffer(ct),U.deleteSync(wt),Ae}else throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: requested read bounds are out of range.")},this.copyFramebufferToTexture=function(M,F=null,$=0){let X=Math.pow(2,-$),Y=Math.floor(M.image.width*X),Ae=Math.floor(M.image.height*X),Le=F!==null?F.x:0,Ee=F!==null?F.y:0;qe.setTexture2D(M,0),U.copyTexSubImage2D(U.TEXTURE_2D,$,0,0,Le,Ee,Y,Ae),_e.unbindTexture()},this.copyTextureToTexture=function(M,F,$=null,X=null,Y=0,Ae=0){let Le,Ee,Ne,ke,et,lt,Ue,ct,Dt,wt=M.isCompressedTexture?M.mipmaps[Ae]:M.image;if($!==null)Le=$.max.x-$.min.x,Ee=$.max.y-$.min.y,Ne=$.isBox3?$.max.z-$.min.z:1,ke=$.min.x,et=$.min.y,lt=$.isBox3?$.min.z:0;else{let ut=Math.pow(2,-Y);Le=Math.floor(wt.width*ut),Ee=Math.floor(wt.height*ut),M.isDataArrayTexture?Ne=wt.depth:M.isData3DTexture?Ne=Math.floor(wt.depth*ut):Ne=1,ke=0,et=0,lt=0}X!==null?(Ue=X.x,ct=X.y,Dt=X.z):(Ue=0,ct=0,Dt=0);let yt=be.convert(F.format),Zt=be.convert(F.type),Fe;F.isData3DTexture?(qe.setTexture3D(F,0),Fe=U.TEXTURE_3D):F.isDataArrayTexture||F.isCompressedArrayTexture?(qe.setTexture2DArray(F,0),Fe=U.TEXTURE_2D_ARRAY):(qe.setTexture2D(F,0),Fe=U.TEXTURE_2D),_e.activeTexture(U.TEXTURE0),_e.pixelStorei(U.UNPACK_FLIP_Y_WEBGL,F.flipY),_e.pixelStorei(U.UNPACK_PREMULTIPLY_ALPHA_WEBGL,F.premultiplyAlpha),_e.pixelStorei(U.UNPACK_ALIGNMENT,F.unpackAlignment);let en=_e.getParameter(U.UNPACK_ROW_LENGTH),dt=_e.getParameter(U.UNPACK_IMAGE_HEIGHT),Si=_e.getParameter(U.UNPACK_SKIP_PIXELS),Jt=_e.getParameter(U.UNPACK_SKIP_ROWS),Vr=_e.getParameter(U.UNPACK_SKIP_IMAGES);_e.pixelStorei(U.UNPACK_ROW_LENGTH,wt.width),_e.pixelStorei(U.UNPACK_IMAGE_HEIGHT,wt.height),_e.pixelStorei(U.UNPACK_SKIP_PIXELS,ke),_e.pixelStorei(U.UNPACK_SKIP_ROWS,et),_e.pixelStorei(U.UNPACK_SKIP_IMAGES,lt);let oi=M.isDataArrayTexture||M.isData3DTexture,wi=F.isDataArrayTexture||F.isData3DTexture;if(M.isDepthTexture){let ut=He.get(M),qt=He.get(F),yn=He.get(ut.__renderTarget),Nt=He.get(qt.__renderTarget);_e.bindFramebuffer(U.READ_FRAMEBUFFER,yn.__webglFramebuffer),_e.bindFramebuffer(U.DRAW_FRAMEBUFFER,Nt.__webglFramebuffer);for(let zt=0;zt<Ne;zt++)oi&&(U.framebufferTextureLayer(U.READ_FRAMEBUFFER,U.COLOR_ATTACHMENT0,He.get(M).__webglTexture,Y,lt+zt),U.framebufferTextureLayer(U.DRAW_FRAMEBUFFER,U.COLOR_ATTACHMENT0,He.get(F).__webglTexture,Ae,Dt+zt)),U.blitFramebuffer(ke,et,ke+Le,et+Ee,Ue,ct,Ue+Le,ct+Ee,U.DEPTH_BUFFER_BIT,U.NEAREST);_e.bindFramebuffer(U.READ_FRAMEBUFFER,null),_e.bindFramebuffer(U.DRAW_FRAMEBUFFER,null)}else if(Y!==0||M.isRenderTargetTexture||He.has(M)){let ut=He.get(M),qt=He.get(F);_e.bindFramebuffer(U.READ_FRAMEBUFFER,P),_e.bindFramebuffer(U.DRAW_FRAMEBUFFER,G);for(let yn=0;yn<Ne;yn++)oi?U.framebufferTextureLayer(U.READ_FRAMEBUFFER,U.COLOR_ATTACHMENT0,ut.__webglTexture,Y,lt+yn):U.framebufferTexture2D(U.READ_FRAMEBUFFER,U.COLOR_ATTACHMENT0,U.TEXTURE_2D,ut.__webglTexture,Y),wi?U.framebufferTextureLayer(U.DRAW_FRAMEBUFFER,U.COLOR_ATTACHMENT0,qt.__webglTexture,Ae,Dt+yn):U.framebufferTexture2D(U.DRAW_FRAMEBUFFER,U.COLOR_ATTACHMENT0,U.TEXTURE_2D,qt.__webglTexture,Ae),Y!==0?U.blitFramebuffer(ke,et,ke+Le,et+Ee,Ue,ct,Ue+Le,ct+Ee,U.COLOR_BUFFER_BIT,U.NEAREST):wi?U.copyTexSubImage3D(Fe,Ae,Ue,ct,Dt+yn,ke,et,Le,Ee):U.copyTexSubImage2D(Fe,Ae,Ue,ct,ke,et,Le,Ee);_e.bindFramebuffer(U.READ_FRAMEBUFFER,null),_e.bindFramebuffer(U.DRAW_FRAMEBUFFER,null)}else wi?M.isDataTexture||M.isData3DTexture?U.texSubImage3D(Fe,Ae,Ue,ct,Dt,Le,Ee,Ne,yt,Zt,wt.data):F.isCompressedArrayTexture?U.compressedTexSubImage3D(Fe,Ae,Ue,ct,Dt,Le,Ee,Ne,yt,wt.data):U.texSubImage3D(Fe,Ae,Ue,ct,Dt,Le,Ee,Ne,yt,Zt,wt):M.isDataTexture?U.texSubImage2D(U.TEXTURE_2D,Ae,Ue,ct,Le,Ee,yt,Zt,wt.data):M.isCompressedTexture?U.compressedTexSubImage2D(U.TEXTURE_2D,Ae,Ue,ct,wt.width,wt.height,yt,wt.data):U.texSubImage2D(U.TEXTURE_2D,Ae,Ue,ct,Le,Ee,yt,Zt,wt);_e.pixelStorei(U.UNPACK_ROW_LENGTH,en),_e.pixelStorei(U.UNPACK_IMAGE_HEIGHT,dt),_e.pixelStorei(U.UNPACK_SKIP_PIXELS,Si),_e.pixelStorei(U.UNPACK_SKIP_ROWS,Jt),_e.pixelStorei(U.UNPACK_SKIP_IMAGES,Vr),Ae===0&&F.generateMipmaps===!0&&F.mipmapsAutoUpdate===!0&&U.generateMipmap(Fe),_e.unbindTexture()},this.initRenderTarget=function(M){He.get(M).__webglFramebuffer===void 0&&qe.setupRenderTarget(M)},this.initTexture=function(M){M.isCubeTexture?qe.setTextureCube(M,0):M.isData3DTexture?qe.setTexture3D(M,0):M.isDataArrayTexture||M.isCompressedArrayTexture?qe.setTexture2DArray(M,0):qe.setTexture2D(M,0),_e.unbindTexture()},this.resetState=function(){J=0,D=0,K=null,_e.reset(),ye.reset()},typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}get coordinateSystem(){return vn}get outputColorSpace(){return this._outputColorSpace}set outputColorSpace(e){this._outputColorSpace=e;let t=this.getContext();t.drawingBufferColorSpace=ht._getDrawingBufferColorSpace(e),t.unpackColorSpace=ht._getUnpackColorSpace()}};var Et=Tt("react/jsx-runtime"),Rt={board:875578,boardEdge:671015,copperTop:13120564,copperBottom:3108789,pad:14200906,hole:659220,silk:15265269,via:12174031,bodyDark:1777446,bodyGray:2764857,resistor:2303790,capacitor:7031343,inductor:3027772,fuse:14209732,led:12597547,diode:1909031,pin:13214247,housing:1514015,ic:1184791},tf={resistor:.5,capacitor:.7,inductor:.7,fuse:.7,led:.8,diode:.8,pinheader:2.5,chip:1.2,button:1.5,unknown:.9};function ul(i){return i.userData.noShadow=!0,i}function Xt(i,e={}){return new Mr({color:i,roughness:.55,metalness:.15,...e})}function Kb(){let i=document.createElement("canvas");i.width=256,i.height=256;let e=i.getContext("2d");if(!e)return null;e.fillStyle="#0d5c3a",e.fillRect(0,0,256,256);for(let n=0;n<2600;n+=1){let s=.02+Math.random()*.05;e.fillStyle=Math.random()>.5?"rgba(255,255,255,"+s+")":"rgba(0,0,0,"+s+")",e.fillRect(Math.random()*256,Math.random()*256,2,2)}let t=new _s(i);return t.wrapS=Ui,t.wrapT=Ui,t.repeat.set(3,2),t}function jb(i){i&&(i.traverse(e=>{e.geometry&&e.geometry.dispose(),e.material&&(Array.isArray(e.material)?e.material.forEach(t=>t.dispose()):e.material.dispose(),e.material.map&&e.material.map.dispose())}),i.clear())}function Qb(i){let e=String(i&&i.libId||"").toLowerCase(),t=String(i&&i.ref||"").toUpperCase();return/pin_?header|pinrow|connector|header/.test(e)||t.startsWith("J")?"pinheader":/led/.test(e)||t.startsWith("D")?"led":/diode/.test(e)?"diode":/fuse/.test(e)||t.startsWith("F")?"fuse":/capacitor|cap_|_cap\b|cap\d/.test(e)||t.startsWith("C")?"capacitor":/inductor|ind_|_ind\b/.test(e)||t.startsWith("L")?"inductor":/resistor|res_|_res\b|res\d/.test(e)||t.startsWith("R")?"resistor":/button|switch|sw_/.test(e)||t.startsWith("SW")||t.startsWith("S")?"button":/chip|ic_|soic|qfn|tssop|opamp|mcu|regulator|u\d/.test(e)||t.startsWith("U")?"chip":"unknown"}function ev(i,e=3.2){let t=document.createElement("canvas");t.width=128,t.height=64;let n=t.getContext("2d");if(!n)return null;n.clearRect(0,0,128,64),n.font="600 30px -apple-system, BlinkMacSystemFont, sans-serif",n.textAlign="center",n.textBaseline="middle",n.fillStyle="rgba(9,14,20,0.55)",n.fillRect(8,15,112,34),n.fillStyle="#eef3fb",n.fillText(String(i||"").slice(0,7),64,33);let s=new _s(t);s.needsUpdate=!0;let r=new rr(new bs({map:s,transparent:!0,depthWrite:!1,opacity:.92}));return r.scale.set(e,e/2,1),r}function tv(i,e){let t=e.bbox||{w:40,h:30},n=Math.max(.4,Number(e.thicknessMm)||1.6),s=Math.min(2.5,Math.min(t.w,t.h)*.06),r=new Ms,a=-t.w/2,o=-t.h/2;r.moveTo(a+s,o),r.lineTo(a+t.w-s,o),r.quadraticCurveTo(a+t.w,o,a+t.w,o+s),r.lineTo(a+t.w,o+t.h-s),r.quadraticCurveTo(a+t.w,o+t.h,a+t.w-s,o+t.h),r.lineTo(a+s,o+t.h),r.quadraticCurveTo(a,o+t.h,a,o+t.h-s),r.lineTo(a,o+s),r.quadraticCurveTo(a,o,a+s,o);let c=new _r(r,{depth:n,bevelEnabled:!1,curveSegments:6}),l=Kb(),h=new ft(c,Xt(Rt.board,{roughness:.55,metalness:.05,map:l||null}));h.rotation.x=-Math.PI/2,h.position.set(t.x+t.w/2,-n/2,t.y+t.h/2),i.add(h);let f=new or(new ur(c),new vs({color:Rt.boardEdge,transparent:!0,opacity:.9}));return f.rotation.copy(h.rotation),f.position.copy(h.position),i.add(f),n}function nv(i,e,t,n){let s=!String(e.layer||"F.Cu").startsWith("B."),r=e.x2-e.x1,a=e.y2-e.y1,o=Math.hypot(r,a);if(o<=.01)return;let c=Math.max(.08,Number(e.width)||.25),l=n!=="copper",h=l?.025:.05,f=l?Xt(1010241,{metalness:.12,roughness:.28}):Xt(s?Rt.copperTop:Rt.copperBottom,{metalness:.35,roughness:.5}),u=s?t/2+h/2:-t/2-h/2,d=ul(new ft(new Wt(o,h,c),f));d.position.set((e.x1+e.x2)/2,u,(e.y1+e.y2)/2),d.rotation.y=-Math.atan2(a,r),i.add(d);let m=new Cn(c/2,c/2,h,14);for(let b of[{x:e.x1,y:e.y1},{x:e.x2,y:e.y2}]){let p=ul(new ft(m,f));p.position.set(b.x,u,b.y),i.add(p)}}function iv(i,e,t){let n=!String(e.layer||"F.Cu").startsWith("B."),s=Math.max(.15,Number(e.w)||.5),r=Math.max(.15,Number(e.h)||.5),a=(n?1:-1)*(t/2+.035),o=Xt(Rt.pad,{metalness:.65,roughness:.35}),c;if(e.shape==="circle"||e.shape==="oval"){let l=Math.max(s,r)/2;c=new ft(new Cn(l,l,.06,24),o)}else c=new ft(new Wt(s,.06,r),o),Number(e.angle)&&(c.rotation.y=-(Number(e.angle)*Math.PI)/180);if(ul(c),c.position.set(e.x,a,e.y),i.add(c),Number(e.drill)>0){let l=Math.max(.2,Number(e.drill)),h=new ft(new Cn(l/2,l/2,t+.3,20),Xt(Rt.hole,{roughness:1}));h.position.set(e.x,0,e.y),i.add(h)}}function sv(i,e,t){let n=e.x2-e.x1,s=e.y2-e.y1,r=Math.hypot(n,s);if(r<=.01)return;let a=Math.max(.08,Number(e.width)||.12),o=ul(new ft(new Wt(r,.02,a),Xt(Rt.silk,{roughness:.9,metalness:0})));o.position.set((e.x1+e.x2)/2,t/2+.015,(e.y1+e.y2)/2),o.rotation.y=-Math.atan2(s,n),i.add(o)}function nf(i,e,t,n,s,r,a,o){let c=new ft(new Wt(n,r,s),a);c.position.set(e,o,t),i.add(c)}function rv(i,e,t,n){let s=e.bbox;if(!s||!(s.w>0)||!(s.h>0))return;let r=Qb(e),a=tf[r]||tf.unknown,o=s.x+s.w/2,c=s.y+s.h/2,l=Math.max(.4,s.w),h=Math.max(.35,s.h),f=n/2,u=t.filter(E=>Math.abs(E.x-o)<=Math.max(1.2,l/2+.8)&&Math.abs(E.y-c)<=Math.max(1.2,h/2+.8));if(r==="pinheader"){let E=Math.max(2,a),A=new ft(new Wt(l+.5,E,h+.5),Xt(Rt.housing,{roughness:.85}));A.position.set(o,f+E/2,c),i.add(A);for(let x of u){let S=new ft(new Cn(.32,.32,2.4,12),Xt(Rt.pin,{metalness:.7,roughness:.3}));S.position.set(x.x,f+2.2,x.y),i.add(S);let C=new ft(new Wt(.6,.5,.6),Xt(Rt.pin,{metalness:.7,roughness:.3}));C.position.set(x.x,f+3.4,x.y),i.add(C)}return}if(r==="chip"){let E=new ft(new Wt(l,a,h),Xt(Rt.ic,{roughness:.6}));E.position.set(o,f+a/2,c),i.add(E);let A=Xt(Rt.pin,{metalness:.7,roughness:.35});for(let S of u){let C=new ft(new Wt(.35,.22,.5),A);C.position.set(S.x,f+.11,S.y),i.add(C)}let x=new ft(new Cn(.18,.18,.04,14),Xt(Rt.silk,{roughness:.9}));x.position.set(s.x+l*.18,f+a+.02,s.y+h*.18),i.add(x);return}if(r==="button"){let E=new ft(new Wt(l,.9,h),Xt(Rt.housing,{roughness:.85}));E.position.set(o,f+.45,c),i.add(E);let A=new ft(new Cn(Math.min(l,h)*.32,Math.min(l,h)*.32,1.1,20),Xt(Rt.bodyGray,{roughness:.7}));A.position.set(o,f+1.35,c),i.add(A);return}let d={resistor:Rt.resistor,capacitor:Rt.capacitor,inductor:Rt.inductor,fuse:Rt.fuse,led:Rt.led,diode:Rt.diode,unknown:Rt.bodyGray},m=r==="capacitor"?Math.max(.6,a):Math.max(.35,Math.min(1.1,a)),b=Xt(d[r]||Rt.bodyGray,{roughness:r==="led"?.25:.6,metalness:.05,...r==="led"?{emissive:5902864,emissiveIntensity:.6,transparent:!0,opacity:.92}:{}}),p=Math.max(.25,l*.62),g=new ft(new Wt(p,m,h*.86),b);g.position.set(o,f+m/2,c),i.add(g);let w=Math.max(.12,l*.2),_=Xt(13225170,{metalness:.75,roughness:.3});if(nf(i,o-p/2-w/2+.02,c,w,h*.9,Math.max(.16,m*.55),_,f+Math.max(.16,m*.55)/2),nf(i,o+p/2+w/2-.02,c,w,h*.9,Math.max(.16,m*.55),_,f+Math.max(.16,m*.55)/2),r==="diode"||r==="led"){let E=new ft(new Wt(.12,m*.7,h*.88),Xt(14673132,{roughness:.8}));E.position.set(o+p/2-.14,f+m/2,c),i.add(E)}let y=ev(e.ref,Math.min(3.2,Math.max(2,l*.85)));y&&(y.position.set(o,f+m+1.2,c),i.add(y))}function av(i,e="realistic"){let t=new Kn,n=i&&i.board||{},s=tv(t,n),r=i&&i.pcb&&i.pcb.items||[],a=i&&i.pcb&&i.pcb.footprints||[],o=n.bbox?n.bbox.x+n.bbox.w/2:0,c=n.bbox?n.bbox.y+n.bbox.h/2:0;t.position.set(-o,0,-c);let l=[];for(let h of r)if(h.t==="line")h.layer==="F.Cu"||h.layer==="B.Cu"?nv(t,h,s,e):(h.layer==="F.SilkS"||h.layer==="B.SilkS")&&sv(t,h,s);else if(h.t==="pad")l.push(h);else if(h.t==="via"){let f=Math.max(.15,(Number(h.size)||.6)/2),u=new ft(new Cn(f,f,s+.15,16),Xt(Rt.via,{metalness:.6,roughness:.3}));u.position.set(h.x,0,h.y),t.add(u)}for(let h of l)iv(t,h,s);for(let h of a)rv(t,h,l,s);return{group:t,bbox:n.bbox||{w:40,h:30},thickness:s}}function sf({model:i}){let e=(0,ln.useRef)(null),t=(0,ln.useRef)(null),[n,s]=(0,ln.useState)(!1),[r,a]=(0,ln.useState)(""),[o,c]=(0,ln.useState)("iso"),[l,h]=(0,ln.useState)("realistic"),f=(0,ln.useCallback)(u=>{let d=t.current;if(!d)return;let{camera:m,target:b,radius:p}=d,g={iso:{theta:Math.PI/4,phi:Math.PI/3.1,distance:p*2.3},top:{theta:0,phi:.02,distance:p*2.1},bottom:{theta:0,phi:Math.PI-.02,distance:p*2.1}},w=g[u]||g.iso;d.theta=w.theta,d.phi=w.phi,d.distance=w.distance;let _=Math.sin(d.phi);m.position.set(b.x+d.distance*_*Math.sin(d.theta),b.y+d.distance*Math.cos(d.phi),b.z+d.distance*_*Math.cos(d.theta)),m.up.set(0,0,-1),m.lookAt(b),c(u)},[]);return(0,ln.useEffect)(()=>{let u=e.current;if(!u)return;let d;try{d=new ll({antialias:!0,alpha:!1,powerPreference:"low-power"})}catch{a("当前环境不支持 WebGL，3D 视图不可用。");return}d.setPixelRatio(Math.min(2,window.devicePixelRatio||1)),d.setSize(u.clientWidth||640,u.clientHeight||420),d.setClearColor(790807,1),d.shadowMap.enabled=!0,d.shadowMap.type=xo,u.appendChild(d.domElement);let m=new tr;m.fog=new er(790807,260,900);let b=new sn(38,(u.clientWidth||640)/(u.clientHeight||420),.1,5e3);b.up.set(0,0,-1),m.add(new Er(15266047,659992,1.4));let p=new ws(16777215,2.2);p.position.set(80,160,60),p.castShadow=!0,p.shadow.mapSize.set(2048,2048),p.shadow.camera.near=10,p.shadow.camera.far=500,p.shadow.camera.left=-80,p.shadow.camera.right=80,p.shadow.camera.top=80,p.shadow.camera.bottom=-80,m.add(p);let g=D=>{let K=Math.max(12,D*.75);p.shadow.camera.left=-K,p.shadow.camera.right=K,p.shadow.camera.top=K,p.shadow.camera.bottom=-K,p.shadow.camera.updateProjectionMatrix()},w=new ws(11125480,.9);w.position.set(-120,90,-70),m.add(w);let _=av(i,l);m.add(_.group);let y=new ft(new ki(600,600),new yr({opacity:.28}));y.rotation.x=-Math.PI/2,y.position.y=-Math.max(1.2,_.thickness/2+.6)-.4,y.receiveShadow=!0,m.add(y),_.group.traverse(D=>{D.isMesh&&(D.castShadow=!D.userData.noShadow,D.receiveShadow=!D.userData.noShadow)}),g(Math.max(_.bbox.w,_.bbox.h));let E=new B(0,.4,0),A=Math.max(12,Math.hypot(_.bbox.w,_.bbox.h)/2*1.15),x={camera:b,target:E,radius:A,theta:Math.PI/4,phi:Math.PI/3.1,distance:A*2.3,dragging:!1,lastX:0,lastY:0};t.current=x;let S=Math.sin(x.phi);b.position.set(E.x+x.distance*S*Math.sin(x.theta),E.y+x.distance*Math.cos(x.phi),E.z+x.distance*S*Math.cos(x.theta)),b.lookAt(E);let C=D=>{x.dragging=!0,x.lastX=D.clientX,x.lastY=D.clientY,d.domElement.setPointerCapture?.(D.pointerId)},R=D=>{if(!x.dragging)return;let K=D.clientX-x.lastX,q=D.clientY-x.lastY;x.lastX=D.clientX,x.lastY=D.clientY,x.theta-=K*.008,x.phi=Math.min(Math.PI-.02,Math.max(.02,x.phi-q*.006));let j=Math.sin(x.phi);b.position.set(E.x+x.distance*j*Math.sin(x.theta),E.y+x.distance*Math.cos(x.phi),E.z+x.distance*j*Math.cos(x.theta)),b.lookAt(E)},N=()=>{x.dragging=!1},O=D=>{D.preventDefault(),x.distance=Math.min(A*12,Math.max(A*.35,x.distance*(D.deltaY>0?1.12:.9)));let K=Math.sin(x.phi);b.position.set(E.x+x.distance*K*Math.sin(x.theta),E.y+x.distance*Math.cos(x.phi),E.z+x.distance*K*Math.cos(x.theta)),b.lookAt(E)};d.domElement.addEventListener("pointerdown",C),d.domElement.addEventListener("pointermove",R),d.domElement.addEventListener("pointerup",N),d.domElement.addEventListener("pointerleave",N),d.domElement.addEventListener("wheel",O,{passive:!1});let z=()=>{let D=u.clientWidth||640,K=u.clientHeight||420;d.setSize(D,K),b.aspect=D/K,b.updateProjectionMatrix()},P=new ResizeObserver(z);P.observe(u),z();let G=0,J=()=>{G=requestAnimationFrame(J),d.render(m,b)};return J(),s(!0),()=>{cancelAnimationFrame(G),P.disconnect(),d.domElement.removeEventListener("pointerdown",C),d.domElement.removeEventListener("pointermove",R),d.domElement.removeEventListener("pointerup",N),d.domElement.removeEventListener("pointerleave",N),d.domElement.removeEventListener("wheel",O),jb(_.group),y.geometry.dispose(),y.material.dispose(),d.dispose(),d.domElement.parentNode&&d.domElement.parentNode.removeChild(d.domElement),t.current=null}},[i,l]),r?(0,Et.jsxs)("div",{className:"fpcb-3d fpcb-3d--error",children:[(0,Et.jsx)(Ze,{name:"alert-circle",size:26}),(0,Et.jsx)("strong",{children:"3D 视图不可用"}),(0,Et.jsx)("span",{children:r})]}):(0,Et.jsxs)("div",{className:"fpcb-3d",children:[(0,Et.jsx)("div",{ref:e,className:"fpcb-3d-stage","aria-label":"PCB 3D 预览"}),(0,Et.jsxs)("div",{className:"fpcb-3d-tools",role:"group","aria-label":"3D 视图操作",children:[(0,Et.jsx)("button",{type:"button",className:"fpcb-3d-tool"+(o==="iso"?" is-on":""),onClick:()=>f("iso"),children:"等轴测"}),(0,Et.jsx)("button",{type:"button",className:"fpcb-3d-tool"+(o==="top"?" is-on":""),onClick:()=>f("top"),children:"顶视"}),(0,Et.jsx)("button",{type:"button",className:"fpcb-3d-tool"+(o==="bottom"?" is-on":""),onClick:()=>f("bottom"),children:"底视"}),(0,Et.jsx)("button",{type:"button",className:"fpcb-3d-tool",onClick:()=>f("iso"),children:"适配"}),(0,Et.jsx)("span",{className:"fpcb-3d-sep","aria-hidden":"true"}),(0,Et.jsx)("button",{type:"button",className:"fpcb-3d-tool"+(l==="realistic"?" is-on":""),onClick:()=>h("realistic"),title:"按成品板外观显示：铜箔在阻焊层下",children:"成品外观"}),(0,Et.jsx)("button",{type:"button",className:"fpcb-3d-tool"+(l==="copper"?" is-on":""),onClick:()=>h("copper"),title:"透出铜层：顶层红 / 底层蓝",children:"铜层视图"})]}),(0,Et.jsxs)("div",{className:"fpcb-3d-foot",children:[(0,Et.jsx)("span",{children:n?"拖拽旋转 · 滚轮缩放 · 双击复位":"正在构建 3D 场景…"}),(0,Et.jsxs)("span",{className:"fpcb-3d-legend",children:[(0,Et.jsx)("i",{className:"is-board"}),"板体",l==="copper"?(0,Et.jsxs)(ln.default.Fragment,{children:[(0,Et.jsx)("i",{className:"is-top"}),"顶层铜",(0,Et.jsx)("i",{className:"is-bottom"}),"底层铜"]}):(0,Et.jsxs)(ln.default.Fragment,{children:[(0,Et.jsx)("i",{className:"is-top"}),"铜箔（阻焊下）"]}),(0,Et.jsx)("i",{className:"is-part"}),"器件"]})]})]})}var bt=Tt("react");var Z=Tt("react/jsx-runtime"),jc=[{id:"op",label:"工作点"},{id:"tran",label:"瞬态"},{id:"ac",label:"AC 扫描"},{id:"dc",label:"DC 扫描"}],yi=["#2f6fed","#d97706","#1f7a55","#c93b2f","#7c3aed","#0891b2","#4d7c0f","#be185d"];function dl(i){let e=Number(i);if(!Number.isFinite(e))return"-";if(e===0)return"0";let t=Math.abs(e);return t>=1e3||t<.01?e.toExponential(1).replace("e+","e"):t>=1?String(Math.round(e*100)/100):String(Math.round(e*1e3)/1e3)}function ov(i){return i?i.name||"V1":"电源"}function lv(i,e){let t=new Blob([e],{type:"text/csv;charset=utf-8"}),n=URL.createObjectURL(t),s=document.createElement("a");s.href=n,s.download=i,document.body.appendChild(s),s.click(),s.remove(),setTimeout(()=>URL.revokeObjectURL(n),1e3)}function cv(i){let e=String(i??"");return/[",\n]/.test(e)?'"'+e.replace(/"/g,'""')+'"':e}function hv(i){let e=i.result,t=i.mode==="phase"?"phase":"magnitude",[n,s]=(0,bt.useState)(null),[r,a]=(0,bt.useState)(!1);if(!e||!e.plot)return null;let o=e.plot,c=o.traces,l=c.filter(D=>i.selected.includes(D.name));if(!l.length)return(0,Z.jsx)("div",{className:"fpcb-sim-empty",children:"选择至少一条波形显示。"});let h=D=>t==="phase"&&Array.isArray(D.phases)?D.phases:D.values,f=820,u=360,d={left:58,right:16,top:18,bottom:40},m=f-d.left-d.right,b=u-d.top-d.bottom,p=o.x.length?o.x:[0],g=Math.min(...p),w=Math.max(...p);g===w&&(g-=1,w+=1);let _=[];for(let D of l)for(let K of h(D))Number.isFinite(K)&&_.push(K);let y=Math.min(..._),E=Math.max(..._);(!Number.isFinite(y)||!Number.isFinite(E))&&(y=-1,E=1),y===E&&(y-=.5,E+=.5);let A=E-y;y-=A*.08,E+=A*.08;let x=D=>d.left+(D-g)/(w-g)*m,S=D=>d.top+(1-(D-y)/(E-y))*b,C=[0,.25,.5,.75,1],R=[0,.25,.5,.75,1],N=o.x.length,O=(D,K)=>{let q=K.getBoundingClientRect(),j=(D-q.left)/Math.max(1,q.width)*f,se=Math.max(0,Math.min(1,(j-d.left)/m));return Math.max(0,Math.min(N-1,Math.round(se*(N-1))))},z=n,P=z!==null&&N?o.x[z]:null,G=D=>K=>{r&&!D||(s(O(K.clientX,K.currentTarget)),D&&a(!0))},J=()=>{r||s(null)};return(0,Z.jsxs)("div",{className:"fpcb-sim-wave",children:[z!==null&&N?(0,Z.jsxs)("div",{className:"fpcb-sim-cursor",children:[(0,Z.jsxs)("span",{className:"fpcb-sim-cursor-x",children:[o.xName," = ",dl(P)]}),l.slice(0,6).map(D=>(0,Z.jsxs)("span",{className:"fpcb-sim-cursor-item",children:[(0,Z.jsx)("i",{style:{background:yi[Math.max(0,c.findIndex(K=>K.name===D.name))%yi.length]}}),D.name," = ",dl(h(D)[z]),t==="phase"?"°":""]},D.name))]}):(0,Z.jsx)("div",{className:"fpcb-sim-cursor is-empty",children:"在波形上移动查看游标读数，点击可固定"}),(0,Z.jsxs)("svg",{viewBox:"0 0 "+f+" "+u,role:"img","aria-label":"仿真波形",onMouseMove:G(!1),onMouseLeave:J,onClick:G(!0),children:[(0,Z.jsx)("rect",{x:d.left,y:d.top,width:m,height:b,fill:"var(--surface-muted)",stroke:"var(--line)"}),C.map(D=>{let K=d.top+D*b,q=E-D*(E-y);return(0,Z.jsxs)("g",{children:[(0,Z.jsx)("line",{x1:d.left,y1:K,x2:f-d.right,y2:K,stroke:"var(--line)",strokeDasharray:"2 4"}),(0,Z.jsx)("text",{x:d.left-8,y:K+4,textAnchor:"end",className:"fpcb-sim-tick",children:dl(q)})]},"y"+D)}),R.map(D=>{let K=d.left+D*m,q=g+D*(w-g);return(0,Z.jsxs)("g",{children:[(0,Z.jsx)("line",{x1:K,y1:d.top,x2:K,y2:u-d.bottom,stroke:"var(--line)",strokeDasharray:"2 4"}),(0,Z.jsx)("text",{x:K,y:u-d.bottom+16,textAnchor:"middle",className:"fpcb-sim-tick",children:dl(q)})]},"x"+D)}),(0,Z.jsxs)("text",{x:d.left+m/2,y:u-6,textAnchor:"middle",className:"fpcb-sim-axis",children:[o.xName,o.complex?t==="phase"?"（相位 °）":"（幅值）":""]}),l.map(D=>{let K=yi[Math.max(0,c.findIndex(j=>j.name===D.name))%yi.length],q=h(D).map((j,se)=>x(o.x[se])+","+S(j)).join(" ");return(0,Z.jsx)("polyline",{points:q,fill:"none",stroke:K,strokeWidth:"1.6",strokeLinejoin:"round"},D.name)}),z!==null&&N?(0,Z.jsxs)("g",{children:[(0,Z.jsx)("line",{x1:x(o.x[z]),y1:d.top,x2:x(o.x[z]),y2:u-d.bottom,stroke:"var(--accent)",strokeDasharray:"3 3"}),l.map(D=>{let K=yi[Math.max(0,c.findIndex(j=>j.name===D.name))%yi.length],q=h(D)[z];return(0,Z.jsx)("circle",{cx:x(o.x[z]),cy:S(q),r:"3",fill:K,stroke:"var(--surface)",strokeWidth:"1"},D.name)})]}):null]})]})}function uv(i){let e=i&&Array.isArray(i.terminals)?i.terminals:[];if(!e.length)return"";let t=new Set((i&&Array.isArray(i.unsupported)?i.unsupported:[]).map(r=>r&&r.ref)),n=r=>String(r).split(".")[0],s=r=>!t.has(n(r));return e.find(r=>/^[RCL]/i.test(n(r))&&s(r))||e.find(r=>/^D/i.test(n(r))&&s(r))||e.find(r=>s(r))||e.find(r=>/^U\d/.test(r))||e.find(r=>/^J\d/.test(r))||e[0]}function rf(i,e=0){return{name:"V"+(e+1),kind:"pulse",positive:uv(i),negative:"0",v1:0,v2:5,delay:0,rise:1e-6,fall:1e-6,width:5e-4,period:.001,dc:5,ac:1}}function Yt(i){let{label:e,value:t,onChange:n,hint:s}=i;return(0,Z.jsxs)("label",{className:"fpcb-sim-field",children:[(0,Z.jsx)("span",{children:e}),(0,Z.jsx)("input",{className:"fpcb-input",type:"number",step:"any",value:t,placeholder:s||"",onChange:r=>n(r.target.value===""?"":Number(r.target.value))})]})}function Qc(i){let e=typeof i.projectPath=="string"?i.projectPath:"",t=typeof i.workspace=="string"?i.workspace:"",[n,s]=(0,bt.useState)(null),[r,a]=(0,bt.useState)("idle"),[o,c]=(0,bt.useState)(""),[l,h]=(0,bt.useState)("tran"),[f,u]=(0,bt.useState)([]),[d,m]=(0,bt.useState)(!1),[b,p]=(0,bt.useState)({tstep:1e-6,tstop:.001}),[g,w]=(0,bt.useState)({points:20,fstart:1,fstop:1e6}),[_,y]=(0,bt.useState)({source:"V1",start:0,stop:5,step:1}),[E,A]=(0,bt.useState)(!1),[x,S]=(0,bt.useState)(""),[C,R]=(0,bt.useState)(null),[N,O]=(0,bt.useState)([]),[z,P]=(0,bt.useState)(!1),[G,J]=(0,bt.useState)({}),[D,K]=(0,bt.useState)("magnitude"),[q,j]=(0,bt.useState)(!1);(0,bt.useEffect)(()=>{let k=!1;if(s(null),a("loading"),c(""),R(null),O([]),S(""),!e){a("idle");return}return Yi(e,t).then(ie=>{k||(s(ie),a("ready"),J(ie.bindings&&typeof ie.bindings=="object"?ie.bindings:{}),m(!1),u([rf(ie,0)]))}).catch(ie=>{k||(a("error"),c(hn(ie)))}),()=>{k=!0}},[e,t]);let se=(0,bt.useMemo)(()=>n&&Array.isArray(n.terminals)?n.terminals:[],[n]),oe=(0,bt.useMemo)(()=>n&&Array.isArray(n.nodes)?n.nodes:[],[n]),de=(0,bt.useMemo)(()=>{if(n&&Array.isArray(n.subckts))return n.subckts;let k=n&&Array.isArray(n.models)?n.models:[],ie=[];for(let le of k)for(let Oe of le.subckts||[])ie.push({name:Oe.name,pins:Oe.pins,file:le.file});return ie},[n]),H=n&&Array.isArray(n.unsupported)?n.unsupported:[],he=n&&Array.isArray(n.warnings)?n.warnings:[],ve=(k,ie)=>{m(!0),u(le=>le.map((Oe,Je)=>Je===k?{...Oe,...ie}:Oe))},Ge=()=>{m(!0),u(k=>[...k,rf(n,k.length)])},Te=k=>{m(!0),u(ie=>ie.filter((le,Oe)=>Oe!==k))},Be=async k=>{let ie=Array.from(k.target.files||[]);if(k.target.value="",!!ie.length){j(!0),S("");try{for(let Oe of ie){let Je=await Oe.text();await Rh(e,t,Oe.name,Je)}let le=await Yi(e,t);s(le),J(le.bindings&&typeof le.bindings=="object"?le.bindings:{})}catch(le){S(hn(le))}finally{j(!1)}}},vt=async k=>{j(!0),S("");try{await Nh(e,t,k);let ie=await Yi(e,t);s(ie),J(ie.bindings&&typeof ie.bindings=="object"?ie.bindings:{})}catch(ie){S(hn(ie))}finally{j(!1)}},Ve=(k,ie)=>{J(le=>{let Oe={...le};return ie?Oe[k]={subckt:ie}:delete Oe[k],Oe})},tt=()=>{if(!C||!C.plot)return;let k=C.plot,ie=k.traces.filter(Ie=>N.includes(Ie.name));if(!ie.length)return;let le=[k.xName];for(let Ie of ie)le.push(Ie.name+(k.complex?"_magnitude":"")),k.complex&&le.push(Ie.name+"_phase");let Oe=[le.join(",")];for(let Ie=0;Ie<k.x.length;Ie+=1){let U=[k.x[Ie]];for(let _t of ie)U.push(_t.values[Ie]),k.complex&&U.push(_t.phases?_t.phases[Ie]:"");Oe.push(U.map(cv).join(","))}let Je=String(e||"").split(/[\\/]/).filter(Boolean).pop()||"pcb";lv(Je+"-sim-"+C.analysis+".csv",Oe.join(`
`))},nt=async()=>{if(e){A(!0),S("");try{let k={analysis:l,sources:f,tran:b,ac:g,dc:_,maxPoints:1200,bindings:G};l==="dc"&&(k.dc={..._,source:f[0]&&f[0].name||_.source});let ie=await Ch(e,t,k);R(ie);let le=ie&&ie.plot?ie.plot.traces:[],Oe=le.filter(Ie=>Ie.name.startsWith("v(")),Je=(Oe.length?Oe:le).slice(0,4).map(Ie=>Ie.name);O(Je),Yi(e,t).then(Ie=>{s(Ie),J(Ie.bindings&&typeof Ie.bindings=="object"?Ie.bindings:{})}).catch(()=>{})}catch(k){S(hn(k)),R(null)}finally{A(!1)}}},ae=k=>{O(ie=>ie.includes(k)?ie.filter(le=>le!==k):[...ie,k])},ge=r==="ready"&&n&&n.hasCircuit&&n.ngspice&&n.ngspice.available,Pe=C&&C.plot?C.plot.traces:[];return(0,Z.jsxs)("div",{className:"fpcb-sim",children:[(0,Z.jsxs)("div",{className:"fpcb-sim-bar",children:[(0,Z.jsx)("div",{className:"fpcb-sim-analysis",role:"tablist","aria-label":"分析类型",children:jc.map(k=>(0,Z.jsx)("button",{type:"button",role:"tab","aria-selected":l===k.id,className:"fpcb-sim-tab"+(l===k.id?" is-on":""),onClick:()=>h(k.id),children:k.label},k.id))}),(0,Z.jsx)("span",{className:"fpcb-sim-engine",children:n&&n.ngspice&&n.ngspice.available?"ngspice "+(n.ngspice.version||"")+(String(n.ngspice.binary||"").includes("/native/ngspice/")?" · 内置":" · "+(n.ngspice.binary||"")):r==="loading"?"检测仿真引擎…":"ngspice 不可用"}),(0,Z.jsxs)("button",{type:"button",className:"fpcb-btn fpcb-btn--primary",onClick:nt,disabled:!ge||E,children:[(0,Z.jsx)(Ze,{name:"wave",size:14}),E?"仿真中…":"运行仿真"]})]}),r==="loading"?(0,Z.jsx)("div",{className:"fpcb-sim-empty",children:"读取工程与仿真支持信息…"}):null,r==="error"?(0,Z.jsx)("div",{className:"fpcb-sim-error",children:o}):null,n&&n.hasCircuit===!1?(0,Z.jsx)("div",{className:"fpcb-sim-empty",children:"这个工程没有 circuit.json，不能仿真。请用 PlanB 生成工程后再试。"}):null,n&&n.hasCircuit&&n.ngspice&&!n.ngspice.available?(0,Z.jsx)("div",{className:"fpcb-sim-error",children:"没有找到 ngspice。请安装 ngspice（或设置 PLANB_NGSPICE 指向可执行文件），然后重新打开页面。"}):null,ge?(0,Z.jsxs)("div",{className:"fpcb-sim-body",children:[(0,Z.jsxs)("section",{className:"fpcb-sim-controls","aria-label":"仿真设置",children:[(0,Z.jsxs)("div",{className:"fpcb-sim-group",children:[(0,Z.jsxs)("div",{className:"fpcb-sim-group-head",children:[(0,Z.jsx)("span",{children:"激励源"}),(0,Z.jsx)("button",{type:"button",className:"fpcb-btn fpcb-btn--tiny",onClick:Ge,children:"添加电源"})]}),f.length===0?(0,Z.jsx)("p",{className:"fpcb-sim-note",children:"还没有电源。没有激励源时工作点结果会接近 0，请先添加一个电压源。"}):null,l==="tran"&&f.length>0&&f.every(k=>(k.kind||"dc")==="dc")?(0,Z.jsx)("p",{className:"fpcb-sim-note",children:"瞬态分析里直流源是恒定值，波形会是平直线；把激励类型改成脉冲/正弦，或切换到 AC/DC 扫描。"}):null,f.map((k,ie)=>(0,Z.jsxs)("div",{className:"fpcb-sim-source",children:[(0,Z.jsxs)("div",{className:"fpcb-sim-source-row",children:[(0,Z.jsx)("input",{className:"fpcb-input",value:k.name||"",placeholder:"名称","aria-label":"电源名称",onChange:le=>ve(ie,{name:le.target.value})}),(0,Z.jsxs)("select",{className:"fpcb-select",value:k.kind||"dc","aria-label":"激励类型",onChange:le=>ve(ie,{kind:le.target.value}),children:[(0,Z.jsx)("option",{value:"dc",children:"直流 / AC"}),(0,Z.jsx)("option",{value:"sine",children:"正弦"}),(0,Z.jsx)("option",{value:"pulse",children:"脉冲"})]}),(0,Z.jsx)("button",{type:"button",className:"fpcb-icon-btn","aria-label":"删除电源 "+ov(k),title:"删除电源",onClick:()=>Te(ie),children:(0,Z.jsx)(Ze,{name:"close",size:12})})]}),(0,Z.jsxs)("div",{className:"fpcb-sim-source-row",children:[(0,Z.jsx)("input",{className:"fpcb-input",list:"fpcb-sim-terminals",value:k.positive||"",placeholder:"正端，如 U1.VIN","aria-label":"正端",onChange:le=>ve(ie,{positive:le.target.value})}),(0,Z.jsx)("input",{className:"fpcb-input",list:"fpcb-sim-terminals",value:k.negative||"",placeholder:"负端，如 0","aria-label":"负端",onChange:le=>ve(ie,{negative:le.target.value})})]}),k.kind==="sine"?(0,Z.jsxs)("div",{className:"fpcb-sim-source-row",children:[(0,Z.jsx)(Yt,{label:"偏置",value:k.offset??0,onChange:le=>ve(ie,{offset:le})}),(0,Z.jsx)(Yt,{label:"幅值",value:k.amplitude??1,onChange:le=>ve(ie,{amplitude:le})}),(0,Z.jsx)(Yt,{label:"频率",value:k.frequency??1e3,onChange:le=>ve(ie,{frequency:le})})]}):k.kind==="pulse"?(0,Z.jsxs)("div",{className:"fpcb-sim-source-row",children:[(0,Z.jsx)(Yt,{label:"低电平",value:k.v1??0,onChange:le=>ve(ie,{v1:le})}),(0,Z.jsx)(Yt,{label:"高电平",value:k.v2??5,onChange:le=>ve(ie,{v2:le})}),(0,Z.jsx)(Yt,{label:"周期",value:k.period??.002,onChange:le=>ve(ie,{period:le})}),(0,Z.jsx)(Yt,{label:"脉宽",value:k.width??.001,onChange:le=>ve(ie,{width:le})})]}):(0,Z.jsxs)("div",{className:"fpcb-sim-source-row",children:[(0,Z.jsx)(Yt,{label:"直流电压",value:k.dc??0,onChange:le=>ve(ie,{dc:le})}),(0,Z.jsx)(Yt,{label:"AC 幅值",value:k.ac??0,onChange:le=>ve(ie,{ac:le})})]})]},ie))]}),(0,Z.jsxs)("div",{className:"fpcb-sim-group",children:[(0,Z.jsxs)("div",{className:"fpcb-sim-group-head",children:[(0,Z.jsx)("span",{children:"SPICE 模型库"}),(0,Z.jsxs)("label",{className:"fpcb-btn fpcb-btn--tiny",children:[q?"导入中…":"导入模型",(0,Z.jsx)("input",{type:"file",accept:".lib,.mod,.subckt,.cir,.sp,.inc,.txt",multiple:!0,hidden:!0,onChange:Be})]})]}),(n.models||[]).length?(n.models||[]).map(k=>(0,Z.jsxs)("div",{className:"fpcb-sim-model",children:[(0,Z.jsxs)("div",{className:"fpcb-sim-model-head",children:[(0,Z.jsx)("code",{children:k.file}),(0,Z.jsx)("button",{type:"button",className:"fpcb-icon-btn","aria-label":"删除模型 "+k.file,title:"删除模型",onClick:()=>vt(k.file),children:(0,Z.jsx)(Ze,{name:"close",size:12})})]}),(0,Z.jsx)("div",{className:"fpcb-sim-model-subckts",children:(k.subckts||[]).length?k.subckts.map(ie=>(0,Z.jsxs)("span",{className:"fpcb-sim-chip",children:[ie.name," · ",ie.pins.length,"p"]},ie.name)):(0,Z.jsx)("span",{className:"fpcb-sim-note",children:"没有解析到 .subckt"})})]},k.file)):(0,Z.jsx)("p",{className:"fpcb-sim-note",children:"还没有厂商模型。导入 .lib/.mod/.subckt 后，可把芯片/USB 绑定到子电路再仿真。"}),H.length?(0,Z.jsxs)("div",{className:"fpcb-sim-bind",children:[(0,Z.jsx)("div",{className:"fpcb-sim-bind-head",children:"器件绑定"}),H.map(k=>(0,Z.jsxs)("label",{className:"fpcb-sim-bind-row",children:[(0,Z.jsxs)("span",{children:[k.ref," · ",k.type]}),(0,Z.jsxs)("select",{className:"fpcb-select",value:G[k.ref]&&G[k.ref].subckt||"",onChange:ie=>Ve(k.ref,ie.target.value),children:[(0,Z.jsx)("option",{value:"",children:"不绑定"}),de.map(ie=>(0,Z.jsxs)("option",{value:ie.name,children:[ie.name,"（",ie.pins.length," 引脚）"]},ie.name+":"+(ie.file||"")))]})]},k.ref)),(0,Z.jsx)("p",{className:"fpcb-sim-note",children:"按器件引脚顺序映射到子电路引脚顺序；引脚数不一致会拒绝绑定。"})]}):null]}),(0,Z.jsxs)("div",{className:"fpcb-sim-group",children:[(0,Z.jsx)("div",{className:"fpcb-sim-group-head",children:(0,Z.jsxs)("span",{children:[jc.find(k=>k.id===l)?jc.find(k=>k.id===l).label:"分析","参数"]})}),l==="tran"?(0,Z.jsxs)("div",{className:"fpcb-sim-source-row",children:[(0,Z.jsx)(Yt,{label:"步长 s",value:b.tstep,onChange:k=>p(ie=>({...ie,tstep:k}))}),(0,Z.jsx)(Yt,{label:"总时长 s",value:b.tstop,onChange:k=>p(ie=>({...ie,tstop:k}))})]}):null,l==="ac"?(0,Z.jsxs)("div",{className:"fpcb-sim-source-row",children:[(0,Z.jsx)(Yt,{label:"每十倍频点",value:g.points,onChange:k=>w(ie=>({...ie,points:k}))}),(0,Z.jsx)(Yt,{label:"起始 Hz",value:g.fstart,onChange:k=>w(ie=>({...ie,fstart:k}))}),(0,Z.jsx)(Yt,{label:"终止 Hz",value:g.fstop,onChange:k=>w(ie=>({...ie,fstop:k}))})]}):null,l==="dc"?(0,Z.jsxs)("div",{className:"fpcb-sim-source-row",children:[(0,Z.jsx)(Yt,{label:"起始 V",value:_.start,onChange:k=>y(ie=>({...ie,start:k}))}),(0,Z.jsx)(Yt,{label:"终止 V",value:_.stop,onChange:k=>y(ie=>({...ie,stop:k}))}),(0,Z.jsx)(Yt,{label:"步长 V",value:_.step,onChange:k=>y(ie=>({...ie,step:k}))})]}):null,l==="op"?(0,Z.jsx)("p",{className:"fpcb-sim-note",children:"工作点：只计算静态节点电压与支路电流，不需要额外参数。"}):null]}),H.length?(0,Z.jsxs)("div",{className:"fpcb-sim-note",children:[(0,Z.jsxs)("strong",{children:["跳过 ",H.length," 个无 SPICE 模型的器件："]}),H.map(k=>k.ref+"（"+k.type+"）").join("、")]}):null,he.length?(0,Z.jsx)("div",{className:"fpcb-sim-note",children:he.join("；")}):null]}),(0,Z.jsxs)("section",{className:"fpcb-sim-plot","aria-label":"仿真波形",children:[x?(0,Z.jsx)("div",{className:"fpcb-sim-error",children:x}):null,C&&C.plot?(0,Z.jsxs)("div",{className:"fpcb-sim-plot-head",children:[(0,Z.jsxs)("span",{children:[C.analysis==="op"?"工作点":C.analysis==="tran"?"瞬态":C.analysis==="ac"?"AC 扫描":"DC 扫描","· ",C.plot.points," 点 · ",C.plot.traces.length," 变量 · ",(C.durationMs/1e3).toFixed(2)," s"]}),(0,Z.jsxs)("div",{className:"fpcb-sim-plot-tools",children:[C.plot.complex?(0,Z.jsxs)("div",{className:"fpcb-sim-analysis",role:"tablist","aria-label":"AC 显示模式",children:[(0,Z.jsx)("button",{type:"button",role:"tab","aria-selected":D==="magnitude",className:"fpcb-sim-tab"+(D==="magnitude"?" is-on":""),onClick:()=>K("magnitude"),children:"幅值"}),(0,Z.jsx)("button",{type:"button",role:"tab","aria-selected":D==="phase",className:"fpcb-sim-tab"+(D==="phase"?" is-on":""),onClick:()=>K("phase"),children:"相位"})]}):null,(0,Z.jsx)("button",{type:"button",className:"fpcb-btn fpcb-btn--tiny",onClick:tt,children:"导出 CSV"}),(0,Z.jsxs)("span",{className:"fpcb-sim-plot-engine",children:["ngspice ",C.version||""]})]})]}):null,!C&&!x?(0,Z.jsxs)("div",{className:"fpcb-sim-empty",children:[(0,Z.jsx)(Ze,{name:"wave",size:20}),(0,Z.jsx)("p",{children:"设置激励源与分析参数后点“运行仿真”。"}),(0,Z.jsx)("p",{className:"fpcb-sim-note",children:"只支持 R/C/L/二极管/LED；芯片、连接器需要 SPICE 模型后才能仿真。"})]}):null,C?(0,Z.jsx)(hv,{result:C,selected:N,mode:D}):null,C?(0,Z.jsx)("div",{className:"fpcb-sim-legend",children:Pe.map((k,ie)=>(0,Z.jsxs)("button",{type:"button",className:"fpcb-sim-legend-item"+(N.includes(k.name)?" is-on":""),onClick:()=>ae(k.name),title:k.type,children:[(0,Z.jsx)("i",{style:{background:N.includes(k.name)?yi[ie%yi.length]:"var(--ink-4)"}}),k.name]},k.name))}):null,C&&C.plot&&C.plot.traces.length===0?(0,Z.jsx)("div",{className:"fpcb-sim-note",children:"没有可绘制的变量；检查激励源与网表。"}):null]})]}):null,(0,Z.jsxs)("datalist",{id:"fpcb-sim-terminals",children:[["0","gnd"].map(k=>(0,Z.jsx)("option",{value:k},k)),oe.map(k=>(0,Z.jsx)("option",{value:k.node},k.node)),se.map(k=>(0,Z.jsx)("option",{value:k},k))]}),n&&n.netlist?(0,Z.jsxs)("div",{className:"fpcb-sim-netlist",children:[(0,Z.jsxs)("button",{type:"button",className:"fpcb-sim-netlist-toggle",onClick:()=>P(k=>!k),children:[(0,Z.jsx)(Ze,{name:z?"chevron-down":"chevron-right",size:12}),"网表预览（'op' 模式）",z?"（点击收起）":"（点击展开）"]}),z?(0,Z.jsx)("pre",{children:C&&C.netlist?C.netlist:n.netlist}):null]}):null]})}function af(i){let e=typeof i.projectPath=="string"?i.projectPath:"",t=typeof i.workspace=="string"?i.workspace:"",[n,s]=(0,bt.useState)(null),[r,a]=(0,bt.useState)("");return(0,bt.useEffect)(()=>{let o=!1;if(s(null),a(""),!!e)return Yi(e,t).then(c=>{o||s(c)}).catch(c=>{o||a(hn(c))}),()=>{o=!0}},[e,t]),r?(0,Z.jsx)("div",{className:"fpcb-panel",children:(0,Z.jsx)("p",{className:"fpcb-note",children:r})}):n?(0,Z.jsxs)("div",{className:"fpcb-panel",children:[(0,Z.jsxs)("section",{className:"fpcb-block",children:[(0,Z.jsx)("h3",{className:"fpcb-block-title",children:"仿真引擎"}),(0,Z.jsx)("p",{className:"fpcb-note",children:n.ngspice&&n.ngspice.available?"ngspice "+(n.ngspice.version||"")+"（"+(n.ngspice.binary||"")+"）":"未找到 ngspice。安装 ngspice 或设置 PLANB_NGSPICE 后可用。"})]}),(0,Z.jsxs)("section",{className:"fpcb-block",children:[(0,Z.jsxs)("h3",{className:"fpcb-block-title",children:["节点（",n.nodes?n.nodes.length:0,"）"]}),(0,Z.jsx)("p",{className:"fpcb-note",children:"接地节点为 0；其余节点名 N1… 由 circuit.json 的网络自动编号。"}),(0,Z.jsx)("div",{className:"fpcb-sim-node-list",children:(n.nodes||[]).slice(0,12).map(o=>(0,Z.jsxs)("div",{className:"fpcb-sim-node",children:[(0,Z.jsx)("code",{children:o.node}),(0,Z.jsx)("span",{children:(o.ports||[]).slice(0,4).join("、")})]},o.node))})]}),(0,Z.jsxs)("section",{className:"fpcb-block",children:[(0,Z.jsxs)("h3",{className:"fpcb-block-title",children:["跳过器件（",n.unsupported?n.unsupported.length:0,"）"]}),(n.unsupported||[]).length?(0,Z.jsx)("ul",{className:"fpcb-list",children:n.unsupported.map(o=>(0,Z.jsxs)("li",{children:[o.ref," · ",o.type," · ",o.reason]},o.ref))}):(0,Z.jsx)("p",{className:"fpcb-note",children:"无。"})]}),(0,Z.jsxs)("section",{className:"fpcb-block",children:[(0,Z.jsx)("h3",{className:"fpcb-block-title",children:"支持范围"}),(0,Z.jsx)("p",{className:"fpcb-note",children:"电阻 / 电容 / 电感 / 二极管 / LED / 保险丝。芯片、USB、连接器、按键没有 SPICE 模型时会被跳过；不做 PCB 级 SI/PI/EMC 仿真。"})]})]}):(0,Z.jsx)("div",{className:"fpcb-panel",children:(0,Z.jsx)("p",{className:"fpcb-note",children:"读取仿真支持信息…"})})}var Qt=Tt("react");var L=Tt("react/jsx-runtime"),nh=[{id:"error",label:"错误",icon:"alert-circle"},{id:"warn",label:"警告",icon:"warning"},{id:"info",label:"提示",icon:"info"}],of={copper:"铜层",silkscreen:"丝印",edge:"板框",soldermask:"阻焊",mask:"阻焊",paste:"钢网",fab:"装配",courtyard:"外框",user:"用户",dielectric:"介质",core:"芯板",other:"其它",via:"过孔"},dv=[{value:"HASL",label:"有铅喷锡（HASL）"},{value:"LeadFree-HASL",label:"无铅喷锡"},{value:"ENIG",label:"沉金（ENIG）"},{value:"OSP",label:"OSP"},{value:"Immersion-Silver",label:"沉银"}],fv=["0.8","1.0","1.2","1.6","2.0","2.5","3.0"],pv=["1","2","3"],mv=["2","3","5","7","10"];function lf(i,e){let t=String(i??"");return t.length>e?t.slice(0,e-1)+"…":t}function cf(i){return of[i]||of.other}function eh(i){let e=String(i||"");if(!e)return"";let t=e.split(/[\\/]/);return t[t.length-1]||e}function _n(i){return(0,L.jsxs)("div",{className:"fpcb-section-head",children:[(0,L.jsx)("h3",{className:"fpcb-section-title",children:i.title}),i.extra?(0,L.jsx)("span",{className:"fpcb-section-extra",children:i.extra}):null]})}function ri(i){return(0,L.jsxs)("div",{className:"fpcb-empty-panel",children:[(0,L.jsx)("span",{className:"fpcb-empty-panel-icon","aria-hidden":"true",children:(0,L.jsx)(Ze,{name:i.icon||"info",size:22})}),(0,L.jsx)("strong",{children:i.title}),i.text?(0,L.jsx)("span",{children:i.text}):null,i.children||null]})}function hf(i){let e=Array.isArray(i.items)?i.items:[];return(0,L.jsx)("div",{className:"fpcb-stat-grid",children:e.map(t=>(0,L.jsxs)("div",{className:"fpcb-stat",children:[(0,L.jsx)("span",{className:"fpcb-stat-label",children:t.label}),(0,L.jsxs)("span",{className:"fpcb-stat-value",children:[t.value,t.unit?(0,L.jsx)("em",{className:"fpcb-stat-unit",children:t.unit}):null]})]},t.label))})}function gv(i){let e=Array.isArray(i.rows)?i.rows:[];return(0,L.jsx)("dl",{className:"fpcb-meta",children:e.map(t=>(0,L.jsxs)("div",{className:"fpcb-meta-row",children:[(0,L.jsx)("dt",{className:"fpcb-meta-key",children:t.key}),(0,L.jsx)("dd",{className:"fpcb-meta-value"+(t.mono?" fpcb-mono":""),title:typeof t.value=="string"?t.value:void 0,children:t.value})]},t.key))})}function uf(i){let e=i.model||{},t=e.project||{},n=e.board||null,s=e.pcb||{},r=e.schematic||{},a=n&&n.stats||{},c=(e.checks||{items:[],summary:{}}).summary||{},l=Array.isArray(t.warnings)?t.warnings:[],h=Array.isArray(t.schematicFiles)?t.schematicFiles:[],f=Array.isArray(r.sheets)?r.sheets:[],u=Array.isArray(r.symbols)?r.symbols:[],d=Array.isArray(r.items)?r.items:[],m=n&&n.bbox?n.bbox:null,b=n?[{label:"板框",value:m?we(m.w,2)+" × "+we(m.h,2):"—",unit:"mm"},{label:"面积",value:vh(n.areaMm2)},{label:"板厚",value:we(n.thicknessMm,2),unit:"mm"},{label:"铜层",value:we(n.copperLayerCount,0),unit:"层"},{label:"器件",value:we(a.componentCount??a.footprints,0)},{label:"焊盘",value:we(a.pads,0)},{label:"网络",value:we(a.nets,0)},{label:"走线总长",value:we(a.trackLengthMm,1),unit:"mm"},{label:"过孔",value:we(a.vias,0)},{label:"铺铜区",value:we(a.zones,0)},{label:"钻孔",value:we(a.drillCount,0)},{label:"板框闭合",value:n.outlineClosed===!1?"未闭合":n.outlineClosed===!0?"已闭合":"—"}]:[];return(0,L.jsxs)("div",{className:"fpcb-panel",children:[(0,L.jsx)(_n,{title:"工程元信息"}),(0,L.jsx)(gv,{rows:[{key:"工程名",value:t.name||"—"},{key:"标题",value:t.title||"—"},{key:"工程文件",value:eh(t.proFile)||"—",mono:!0},{key:"PCB 文件",value:eh(t.boardFile)||"—",mono:!0},{key:"原理图",value:h.length?h.map(p=>eh(p)).join("、"):"—",mono:h.length>0},{key:"生成器",value:t.generator||"—"},{key:"格式版本",value:t.formatVersion||"—"},{key:"数据生成时间",value:_h(e.generatedAt)},{key:"数据 schema",value:e.schema||"—",mono:!0}]}),n?(0,L.jsxs)(L.Fragment,{children:[(0,L.jsx)(_n,{title:"板级统计",extra:n.layers?we((n.layers||[]).length,0)+" 个图层":""}),(0,L.jsx)(hf,{items:b})]}):(0,L.jsx)(ri,{icon:"circuit-board",title:"工程里没有可解析的 PCB",text:"没有找到 .kicad_pcb / .epcb2 或 PCB 文件为空；仍可查看原理图与 BOM。"}),(0,L.jsx)(_n,{title:"设计检查概要"}),(0,L.jsxs)("div",{className:"fpcb-chip-row",children:[nh.map(p=>(0,L.jsxs)("span",{className:"fpcb-badge fpcb-badge--"+p.id,children:[(0,L.jsx)(Ze,{name:p.icon,size:12}),p.label," ",we(c[p.id]||0,0)]},p.id)),(0,L.jsx)("span",{className:"fpcb-hint",children:"在「检查」视图查看明细"})]}),i.view==="sch"?(0,L.jsxs)(L.Fragment,{children:[(0,L.jsx)(_n,{title:"原理图",extra:h.length?we(h.length,0)+" 张图纸文件":""}),d.length>0||u.length>0?(0,L.jsxs)(L.Fragment,{children:[(0,L.jsx)(hf,{items:[{label:"图纸尺寸",value:r.bbox?we(r.bbox.w,1)+" × "+we(r.bbox.h,1):"—",unit:"mm"},{label:"符号",value:we(u.length,0)},{label:"图元",value:we(d.length,0)},{label:"图纸页",value:we(f.length,0)}]}),f.length>0?(0,L.jsx)("div",{className:"fpcb-chip-row",children:f.map((p,g)=>(0,L.jsxs)("span",{className:"fpcb-chip",children:[p&&p.name?p.name:"图纸 "+(g+1),p&&p.page?" · 第 "+p.page+" 页":""]},(p&&p.name?p.name:"sheet")+g))}):null]}):(0,L.jsx)(ri,{icon:"schematic",title:"没有可解析的原理图",text:"工程没有 .kicad_sch / .esch2，或原理图文件为空。"})]}):null,(0,L.jsx)(_n,{title:"解析警告",extra:l.length?we(l.length,0)+" 条":""}),l.length>0?(0,L.jsx)("ul",{className:"fpcb-warning-list",children:l.map((p,g)=>(0,L.jsxs)("li",{className:"fpcb-warning-item",children:[(0,L.jsx)(Ze,{name:"warning",size:13}),(0,L.jsx)("span",{children:String(p)})]},g))}):(0,L.jsx)("p",{className:"fpcb-muted",children:"没有解析警告；数据来自对原生工程文件的只读解析。"}),(0,L.jsx)("p",{className:"fpcb-note",children:"只读分析：插件不会修改工程文件，也不做编辑、自动布线或 Gerber 输出。"})]})}function df(i){let e=i.model||{},t=e.board||null,n=e.pcb||{},s=Array.isArray(n.items)?n.items:[],r=Array.isArray(t&&t.layers)?t.layers:[],a=Array.isArray(t&&t.stackup)?t.stackup:[],o=(0,Qt.useMemo)(()=>{let l=new Map;for(let h of s){let f=String(h&&h.layer||"");f&&l.set(f,(l.get(f)||0)+1)}return l},[s]),c=(0,Qt.useMemo)(()=>{let l=0;for(let h of a)l+=Number(h&&h.thicknessMm)||0;return l},[a]);return!t&&a.length===0?(0,L.jsx)(ri,{icon:"layers",title:"没有层叠信息",text:"工程里没有可解析的 .kicad_pcb / .epcb2 或 .kicad_pro 叠层数据。"}):(0,L.jsxs)("div",{className:"fpcb-panel",children:[(0,L.jsx)(_n,{title:"图层",extra:we(r.length,0)+" 层"}),r.length>0?(0,L.jsx)("div",{className:"fpcb-table-wrap",children:(0,L.jsxs)("table",{className:"fpcb-table",children:[(0,L.jsx)("thead",{children:(0,L.jsxs)("tr",{children:[(0,L.jsx)("th",{children:"层名"}),(0,L.jsx)("th",{children:"类型"}),(0,L.jsx)("th",{children:"默认可见"}),(0,L.jsx)("th",{className:"fpcb-cell-num",children:"图元"})]})}),(0,L.jsx)("tbody",{children:r.map(l=>(0,L.jsxs)("tr",{children:[(0,L.jsx)("td",{className:"fpcb-mono",children:l.name||"—"}),(0,L.jsx)("td",{children:cf(l.kind)}),(0,L.jsx)("td",{children:l.visible===!1?"否":"是"}),(0,L.jsx)("td",{className:"fpcb-cell-num",children:we(o.get(String(l.name||""))||0,0)})]},String(l.name||"")))})]})}):(0,L.jsx)("p",{className:"fpcb-muted",children:"工程没有图层清单。"}),(0,L.jsx)(_n,{title:"叠层",extra:c>0?"合计 "+gl(c,3):""}),a.length>0?(0,L.jsx)("div",{className:"fpcb-table-wrap",children:(0,L.jsxs)("table",{className:"fpcb-table",children:[(0,L.jsx)("thead",{children:(0,L.jsxs)("tr",{children:[(0,L.jsx)("th",{children:"层名"}),(0,L.jsx)("th",{children:"类型"}),(0,L.jsx)("th",{className:"fpcb-cell-num",children:"厚度"})]})}),(0,L.jsx)("tbody",{children:a.map((l,h)=>(0,L.jsxs)("tr",{children:[(0,L.jsx)("td",{className:"fpcb-mono",children:l.name||"—"}),(0,L.jsx)("td",{children:cf(l.type||l.kind)}),(0,L.jsx)("td",{className:"fpcb-cell-num",children:l.thicknessMm===void 0?"—":gl(l.thicknessMm,3)})]},(l&&l.name?l.name:"layer")+h))})]})}):(0,L.jsx)("p",{className:"fpcb-muted",children:"工程没有提供叠层厚度；板厚以板级统计为准。"}),(0,L.jsx)("p",{className:"fpcb-note",children:"叠层与铜层数来自工程文件记录，不反推厂商工艺。"})]})}function ff(i){let e=i.model||{},t=e.project||{},n=e.bom||{rows:[],totals:{}},s=Array.isArray(n.rows)?n.rows:[],r=n.totals||{},a=Array.isArray(i.highlightRefs)?i.highlightRefs:[],[o,c]=(0,Qt.useState)(""),l=(0,Qt.useMemo)(()=>{let u=o.trim().toLowerCase();return u?s.filter(d=>{let m=Array.isArray(d.refs)?d.refs.join(" ").toLowerCase():"",b=String(d.value||"").toLowerCase(),p=String(d.footprint||"").toLowerCase();return m.indexOf(u)>=0||b.indexOf(u)>=0||p.indexOf(u)>=0}):s},[s,o]),h=()=>{let d=[["位号","数量","值","封装","DNP","库 ID"]];for(let m of s)d.push([Array.isArray(m.refs)?m.refs.join(" "):"",m.qty===void 0?"":m.qty,m.value||"",m.footprint||"",m.dnp?"是":"否",m.libId||""]);Sh(Mh(t.name||"pcb","pcb")+"-bom.csv",d)},f=u=>{if(!u||!Array.isArray(u.refs)||a.length===0||u.refs.length!==a.length)return!1;for(let d of u.refs)if(a.indexOf(d)<0)return!1;return!0};return(0,L.jsxs)("div",{className:"fpcb-panel",children:[(0,L.jsxs)("div",{className:"fpcb-panel-tools",children:[(0,L.jsxs)("label",{className:"fpcb-search",children:[(0,L.jsx)(Ze,{name:"search",size:14}),(0,L.jsx)("input",{type:"search",value:o,placeholder:"搜索位号 / 值 / 封装","aria-label":"搜索 BOM",onChange:u=>c(u.target.value)})]}),(0,L.jsxs)("button",{type:"button",className:"fpcb-btn",onClick:h,disabled:s.length===0,children:[(0,L.jsx)(Ze,{name:"download",size:14}),"下载 CSV"]})]}),(0,L.jsxs)("p",{className:"fpcb-hint",children:["共 ",we(r.lines??s.length,0)," 行 / ",we(r.components,0)," 件",Number(r.dnp)>0?" · DNP "+we(r.dnp,0)+" 件":"",a.length>0?" · 已高亮 "+a.join("、"):""]}),s.length===0?(0,L.jsx)(ri,{icon:"chip",title:"没有 BOM 数据",text:"工程没有可解析的原理图，或原理图里没有位号；BOM 由原理图符号生成。"}):l.length===0?(0,L.jsx)(ri,{icon:"search",title:"没有匹配的 BOM 行",text:"换个位号、值或封装关键词试试。"}):(0,L.jsx)("div",{className:"fpcb-table-wrap",children:(0,L.jsxs)("table",{className:"fpcb-table fpcb-table--bom",children:[(0,L.jsx)("thead",{children:(0,L.jsxs)("tr",{children:[(0,L.jsx)("th",{children:"位号"}),(0,L.jsx)("th",{className:"fpcb-cell-num",children:"数量"}),(0,L.jsx)("th",{children:"值"}),(0,L.jsx)("th",{children:"封装"}),(0,L.jsx)("th",{children:"DNP"})]})}),(0,L.jsx)("tbody",{children:l.map((u,d)=>{let m=f(u);return(0,L.jsxs)("tr",{className:m?"is-selected":void 0,onClick:()=>i.onToggleRefs&&i.onToggleRefs(Array.isArray(u.refs)?u.refs:[]),title:"点击在画布上高亮这些位号",children:[(0,L.jsx)("td",{className:"fpcb-mono",title:Array.isArray(u.refs)?u.refs.join("、"):"",children:lf(Array.isArray(u.refs)?u.refs.join("、"):"—",28)}),(0,L.jsx)("td",{className:"fpcb-cell-num",children:we(u.qty,0)}),(0,L.jsx)("td",{children:u.value||"—"}),(0,L.jsx)("td",{className:"fpcb-mono",title:u.footprint||"",children:lf(u.footprint||"—",26)}),(0,L.jsx)("td",{children:u.dnp?(0,L.jsx)("span",{className:"fpcb-badge fpcb-badge--warn",children:"DNP"}):(0,L.jsx)("span",{className:"fpcb-muted",children:"—"})})]},(u.value||"row")+d)})})]})}),(0,L.jsx)("p",{className:"fpcb-note",children:"BOM 由原理图符号按「值 + 封装」分组合并；DNP 位号仍保留在表中。"})]})}function pf(i){let e=i.model||{},t=Array.isArray(e.nets)?e.nets:[],n=i.highlightNet||"",[s,r]=(0,Qt.useState)(""),[a,o]=(0,Qt.useState)(""),c=(0,Qt.useMemo)(()=>{let h=s.trim().toLowerCase();return h?t.filter(f=>String(f&&f.name||"").toLowerCase().indexOf(h)>=0):t},[t,s]),l=h=>{o(f=>f===h?"":h)};return(0,L.jsxs)("div",{className:"fpcb-panel",children:[(0,L.jsxs)("div",{className:"fpcb-panel-tools",children:[(0,L.jsxs)("label",{className:"fpcb-search",children:[(0,L.jsx)(Ze,{name:"search",size:14}),(0,L.jsx)("input",{type:"search",value:s,placeholder:"搜索网络名","aria-label":"搜索网络",onChange:h=>r(h.target.value)})]}),n?(0,L.jsxs)("button",{type:"button",className:"fpcb-btn",onClick:()=>i.onToggleNet&&i.onToggleNet(""),children:[(0,L.jsx)(Ze,{name:"close",size:13}),"清除高亮"]}):null]}),(0,L.jsxs)("p",{className:"fpcb-hint",children:["共 ",we(t.length,0)," 个网络",n?" · 画布高亮 "+n:""]}),t.length===0?(0,L.jsx)(ri,{icon:"waypoints",title:"没有网络数据",text:"PCB 没有网络或未布线；网络表从 PCB 焊盘归属导出。"}):c.length===0?(0,L.jsx)(ri,{icon:"search",title:"没有匹配的网络",text:"换个网络名关键词试试。"}):(0,L.jsx)("ul",{className:"fpcb-net-list",children:c.map((h,f)=>{let u=String(h&&h.name||""),d=Array.isArray(h&&h.pins)?h.pins:[],m=Number(h&&(h.pinCount??h.padCount))||d.length,b=a===u,p=n===u;return(0,L.jsxs)("li",{className:"fpcb-net-row"+(p?" is-active":""),children:[(0,L.jsxs)("div",{className:"fpcb-net-head",children:[(0,L.jsx)("button",{type:"button",className:"fpcb-net-toggle","aria-expanded":b,"aria-label":b?"收起焊盘":"展开焊盘",onClick:()=>l(u),children:(0,L.jsx)(Ze,{name:b?"chevron-down":"chevron-right",size:14})}),(0,L.jsx)("button",{type:"button",className:"fpcb-net-name",title:i.onToggleNet?"点击在画布上高亮该网络":u,"aria-pressed":p,onClick:()=>i.onToggleNet&&i.onToggleNet(p?"":u),children:u||"（未命名网络）"}),(0,L.jsxs)("span",{className:"fpcb-badge fpcb-badge--muted",children:[we(m,0)," 焊盘"]})]}),b?d.length>0?(0,L.jsxs)("div",{className:"fpcb-pin-list",children:[d.slice(0,60).map((g,w)=>(0,L.jsxs)("span",{className:"fpcb-chip fpcb-chip--mono",children:[String(g&&g.ref||""),g&&g.pin!==void 0?"."+String(g.pin):""]},w)),d.length>60?(0,L.jsxs)("span",{className:"fpcb-hint",children:["其余 ",we(d.length-60,0)," 个焊盘略"]}):null]}):(0,L.jsx)("p",{className:"fpcb-muted",children:"模型没有逐焊盘明细。"}):null]},u+f)})}),(0,L.jsx)("p",{className:"fpcb-note",children:"高亮只影响画布绘制，不修改工程数据。"})]})}function mf(i){let t=(i.model||{}).checks||{items:[],summary:{}},n=Array.isArray(t.items)?t.items:[],s=t.summary||{},r=(0,Qt.useMemo)(()=>{let a={error:[],warn:[],info:[]};for(let o of n){let c=o&&a[o.level]?o.level:"info";a[c].push(o)}return a},[n]);return(0,L.jsxs)("div",{className:"fpcb-panel",children:[(0,L.jsx)("div",{className:"fpcb-chip-row",children:nh.map(a=>(0,L.jsxs)("span",{className:"fpcb-badge fpcb-badge--"+a.id,children:[(0,L.jsx)(Ze,{name:a.icon,size:12}),a.label," ",we(s[a.id]??r[a.id].length,0)]},a.id))}),n.length===0?(0,L.jsx)(ri,{icon:"shield",title:"没有检查项",text:"工程数据不足或检查未运行；检查由 PCB 与原理图解析结果生成。"}):nh.map(a=>{let o=r[a.id];return!o||o.length===0?null:(0,L.jsxs)("section",{className:"fpcb-check-group",children:[(0,L.jsx)(_n,{title:a.label,extra:we(o.length,0)+" 条"}),(0,L.jsx)("ul",{className:"fpcb-check-list",children:o.map((c,l)=>(0,L.jsxs)("li",{className:"fpcb-check-item fpcb-check-item--"+a.id,children:[(0,L.jsx)("span",{className:"fpcb-check-icon","aria-hidden":"true",children:(0,L.jsx)(Ze,{name:a.icon,size:14})}),(0,L.jsxs)("div",{className:"fpcb-check-body",children:[(0,L.jsx)("div",{className:"fpcb-check-title",children:c&&c.title?c.title:"检查项"}),c&&c.detail?(0,L.jsx)("div",{className:"fpcb-check-detail",children:String(c.detail)}):null,c&&Array.isArray(c.refs)&&c.refs.length>0?(0,L.jsx)("div",{className:"fpcb-chip-row",children:c.refs.slice(0,12).map((h,f)=>(0,L.jsx)("span",{className:"fpcb-chip fpcb-chip--mono",children:String(h)},f))}):null]})]},(c&&c.id?c.id:a.id)+l))})]},a.id)}),(0,L.jsx)("p",{className:"fpcb-note",children:"检查按规则实现，不等价于厂商 DRC/ERC 全量校验。"})]})}function th(i){let e=i&&i.quote?i.quote:null,t=i&&i.board?i.board:null,n=e&&e.inputs||{},s=t&&t.bbox?t.bbox:{};return{qty:String(n.qty||10),layers:String(n.layers||t&&t.copperLayerCount||2),thicknessMm:String(n.thicknessMm||t&&t.thicknessMm||1.6),copperOz:String(n.copperOz||1),surface:n.surface||"HASL",leadTimeDays:String(n.leadTimeDays||5)}}function gf(i){let e=i.model||{},t=e.board||null,n=t&&t.stats||{},[s,r]=(0,Qt.useState)(()=>th(e)),[a,o]=(0,Qt.useState)(()=>e.quote?e.quote:null),[c,l]=(0,Qt.useState)("idle"),[h,f]=(0,Qt.useState)("");(0,Qt.useEffect)(()=>{r(th(e)),o(e&&e.quote?e.quote:null),l("idle"),f("")},[e]);let u=(_,y)=>{r(E=>({...E,[_]:y}))},d=async()=>{if(c!=="loading"){l("loading"),f("");try{let _={qty:Number(s.qty)||1,layers:Number(s.layers)||2,thicknessMm:Number(s.thicknessMm)||1.6,copperOz:Number(s.copperOz)||1,surface:s.surface,leadTimeDays:Number(s.leadTimeDays)||5},y=await Th(i.projectPath,_,i.workspace);o(y),r(th({quote:y,board:t})),l("idle")}catch(_){l("idle"),f(hn(_))}}},m=a&&Array.isArray(a.assumptions)?a.assumptions:[],b=a&&Array.isArray(a.notes)?a.notes:[],p=a&&Array.isArray(a.warnings)?a.warnings:[],g=a&&Array.isArray(a.lines)?a.lines:[],w=a&&a.currency?a.currency:"CNY";return(0,L.jsxs)("div",{className:"fpcb-panel",children:[(0,L.jsx)(_n,{title:"报价参数",extra:t&&t.bbox?we(t.bbox.w,1)+" × "+we(t.bbox.h,1)+" mm":""}),(0,L.jsxs)("div",{className:"fpcb-form-grid",children:[(0,L.jsxs)("label",{className:"fpcb-form-field",children:[(0,L.jsx)("span",{className:"fpcb-form-label",children:"数量（片）"}),(0,L.jsx)("input",{className:"fpcb-input",type:"number",min:"1",max:"100000",value:s.qty,onChange:_=>u("qty",_.target.value)})]}),(0,L.jsxs)("label",{className:"fpcb-form-field",children:[(0,L.jsx)("span",{className:"fpcb-form-label",children:"层数"}),(0,L.jsx)("input",{className:"fpcb-input",type:"number",min:"1",max:"32",value:s.layers,onChange:_=>u("layers",_.target.value)})]}),(0,L.jsxs)("label",{className:"fpcb-form-field",children:[(0,L.jsx)("span",{className:"fpcb-form-label",children:"板厚"}),(0,L.jsx)("select",{className:"fpcb-select",value:s.thicknessMm,onChange:_=>u("thicknessMm",_.target.value),children:fv.map(_=>(0,L.jsxs)("option",{value:_,children:[_," mm"]},_))})]}),(0,L.jsxs)("label",{className:"fpcb-form-field",children:[(0,L.jsx)("span",{className:"fpcb-form-label",children:"铜厚"}),(0,L.jsx)("select",{className:"fpcb-select",value:s.copperOz,onChange:_=>u("copperOz",_.target.value),children:pv.map(_=>(0,L.jsxs)("option",{value:_,children:[_," oz"]},_))})]}),(0,L.jsxs)("label",{className:"fpcb-form-field fpcb-form-field--wide",children:[(0,L.jsx)("span",{className:"fpcb-form-label",children:"表面处理"}),(0,L.jsx)("select",{className:"fpcb-select",value:s.surface,onChange:_=>u("surface",_.target.value),children:dv.map(_=>(0,L.jsx)("option",{value:_.value,children:_.label},_.value))})]}),(0,L.jsxs)("label",{className:"fpcb-form-field",children:[(0,L.jsx)("span",{className:"fpcb-form-label",children:"交期"}),(0,L.jsx)("select",{className:"fpcb-select",value:s.leadTimeDays,onChange:_=>u("leadTimeDays",_.target.value),children:mv.map(_=>(0,L.jsxs)("option",{value:_,children:[_," 天"]},_))})]})]}),(0,L.jsxs)("div",{className:"fpcb-panel-tools",children:[(0,L.jsxs)("button",{type:"button",className:"fpcb-btn fpcb-btn--primary",onClick:d,disabled:c==="loading",children:[(0,L.jsx)(Ze,{name:c==="loading"?"refresh":"calculator",size:14}),c==="loading"?"估算中…":"重新估算"]}),(0,L.jsxs)("span",{className:"fpcb-hint",children:["参考孔数 ",we(n.drillCount,0),"，贴片焊盘 ",we(n.pads,0)]})]}),(0,L.jsx)("p",{className:"fpcb-note fpcb-note--strong",children:"规则化估算，正式报价以厂商询价为准；不构成合同或下单依据。"}),h?(0,L.jsxs)("div",{className:"fpcb-error-box",role:"alert",children:[(0,L.jsx)(Ze,{name:"alert-circle",size:15}),(0,L.jsxs)("div",{children:[(0,L.jsx)("strong",{children:"估算失败"}),(0,L.jsx)("span",{children:h}),(0,L.jsx)("button",{type:"button",className:"fpcb-btn fpcb-btn--tiny",onClick:d,children:"重试"})]})]}):null,a?(0,L.jsxs)(L.Fragment,{children:[(0,L.jsx)(_n,{title:"分项",extra:a.schema||""}),(0,L.jsx)("div",{className:"fpcb-table-wrap",children:(0,L.jsxs)("table",{className:"fpcb-table fpcb-quote-table",children:[(0,L.jsx)("thead",{children:(0,L.jsxs)("tr",{children:[(0,L.jsx)("th",{children:"项目"}),(0,L.jsx)("th",{children:"说明"}),(0,L.jsx)("th",{className:"fpcb-cell-num",children:"金额"})]})}),(0,L.jsx)("tbody",{children:g.map((_,y)=>(0,L.jsxs)("tr",{children:[(0,L.jsx)("td",{children:_&&_.label?_.label:"—"}),(0,L.jsx)("td",{className:"fpcb-muted",children:_&&_.detail?String(_.detail):"—"}),(0,L.jsx)("td",{className:"fpcb-cell-num",children:Wr(_&&_.amount,w)})]},(_&&_.key?_.key:"line")+y))})]})}),(0,L.jsxs)("div",{className:"fpcb-quote-total",children:[(0,L.jsxs)("div",{children:[(0,L.jsx)("span",{className:"fpcb-quote-total-label",children:"合计"}),(0,L.jsx)("strong",{children:Wr(a.total,w)})]}),(0,L.jsxs)("div",{children:[(0,L.jsx)("span",{className:"fpcb-quote-total-label",children:"单片"}),(0,L.jsx)("strong",{children:Wr(a.unitPrice,w)})]}),(0,L.jsx)("span",{className:"fpcb-badge fpcb-badge--muted",children:w})]}),m.length>0?(0,L.jsxs)(L.Fragment,{children:[(0,L.jsx)(_n,{title:"估算假设"}),(0,L.jsx)("ul",{className:"fpcb-assume-list",children:m.map((_,y)=>(0,L.jsx)("li",{children:String(_)},y))})]}):null,b.length>0?(0,L.jsxs)(L.Fragment,{children:[(0,L.jsx)(_n,{title:"说明"}),(0,L.jsx)("ul",{className:"fpcb-assume-list",children:b.map((_,y)=>(0,L.jsx)("li",{children:String(_)},y))})]}):null,p.length>0?(0,L.jsx)("ul",{className:"fpcb-warning-list",children:p.map((_,y)=>(0,L.jsxs)("li",{className:"fpcb-warning-item",children:[(0,L.jsx)(Ze,{name:"warning",size:13}),(0,L.jsx)("span",{children:String(_)})]},y))}):null]}):(0,L.jsx)(ri,{icon:"calculator",title:"还没有报价数据",text:"工程缺少板框尺寸，或宿主未返回报价；填写参数后点「重新估算」。",children:(0,L.jsx)("button",{type:"button",className:"fpcb-btn fpcb-btn--soft",onClick:d,disabled:c==="loading",children:"按当前参数估算"})})]})}var fl={schema:"planb-pcb/project@1",generatedAt:1795950409915,project:{name:"demo-buck",title:"Demo Buck Converter",dir:"/tmp/demo-buck",proFile:"/tmp/demo-buck/demo-buck.kicad_pro",boardFile:"/tmp/demo-buck/demo-buck.kicad_pcb",schematicFiles:["/tmp/demo-buck/demo-buck.kicad_sch"],generator:"openpe",formatVersion:"20260206",warnings:[]},board:{bbox:{x:40,y:50,w:100,h:80},areaMm2:8e3,thicknessMm:1.6,copperLayerCount:2,layers:[{name:"F.Cu",kind:"copper",visible:!0},{name:"B.Cu",kind:"copper",visible:!0},{name:"F.SilkS",kind:"silkscreen",visible:!0},{name:"B.SilkS",kind:"silkscreen",visible:!1},{name:"Edge.Cuts",kind:"edge",visible:!0}],stackup:[{name:"F.Cu",type:"copper",thicknessMm:.035},{name:"Dielectric",type:"core",thicknessMm:1.53},{name:"B.Cu",type:"copper",thicknessMm:.035}],outlineClosed:!0,stats:{footprints:21,pads:120,segments:94,vias:14,zones:2,nets:14,trackLengthMm:123.4,drillCount:30,componentCount:21}},pcb:{items:[{t:"poly",layer:"Edge.Cuts",points:[[40,50],[140,50],[140,130],[40,130],[40,50]],width:.1,fill:!1},{t:"line",layer:"F.Cu",x1:60,y1:70,x2:80,y2:70,width:.25,cap:"round"},{t:"line",layer:"B.Cu",x1:62,y1:90,x2:96,y2:90,width:.4,cap:"round"},{t:"zone",layer:"B.Cu",points:[[45,55],[80,55],[80,75],[45,75]],net:"GND",fill:!0},{t:"pad",layer:"F.Cu",x:70,y:80,w:1.5,h:.9,shape:"roundrect",rx:.2,angle:0,drill:0,net:"GND",pin:"1"},{t:"pad",layer:"F.Cu",x:76,y:80,w:1.5,h:.9,shape:"rect",angle:90,drill:0,net:"/VIN",pin:"2"},{t:"pad",layer:"F.Cu",x:90,y:100,w:2,h:2,shape:"circle",drill:1,net:"GND",pin:"3"},{t:"via",x:100,y:100,size:.6,drill:.3,net:"GND"},{t:"via",x:110,y:100,size:.6,drill:.3,net:"/VOUT"},{t:"rect",layer:"F.SilkS",x:68,y:78,w:10,h:5,width:.15,fill:!1},{t:"text",layer:"F.SilkS",x:73,y:76,text:"U1",height:1,angle:0},{t:"text",layer:"F.SilkS",x:50,y:120,text:"Demo Buck",height:1.5,angle:0},{t:"circle",layer:"F.SilkS",x:120,y:116,cx:120,cy:116,r:1.5,width:.15,fill:!1},{t:"arc",layer:"Edge.Cuts",sx:140,sy:60,mx:145,my:70,ex:140,ey:80,width:.1}],footprints:[{ref:"U1",value:"LM25017",libId:"Package_SON:WSON-8",x:73,y:80,angle:0,layer:"F.Cu"},{ref:"C1",value:"10uF",libId:"Capacitor_SMD:C_0805",x:60,y:70,angle:0,layer:"F.Cu"},{ref:"R1",value:"10k",libId:"Resistor_SMD:R_0603",x:90,y:110,angle:90,layer:"F.Cu"}],nets:[{id:1,name:"GND",padCount:40},{id:2,name:"/VIN",padCount:8},{id:9,name:"/VOUT",padCount:6}],pins:[{ref:"U1",pin:"1",net:"GND",x:70,y:80,layer:"F.Cu"},{ref:"U1",pin:"2",net:"/VIN",x:76,y:80,layer:"F.Cu"}]},schematic:{bbox:{x:20,y:20,w:200,h:120},items:[{t:"rect",layer:"sch",x:80,y:60,w:20,h:15,width:.2,fill:!1},{t:"pin",x:76,y:65,x2:80,y2:65,name:"VIN",number:"1",length:4,angle:180},{t:"pin",x:100,y:70,x2:104,y2:70,name:"SW",number:"8",length:4,angle:0},{t:"line",layer:"sch-wire",x1:104,y1:70,x2:120,y2:70,width:.15},{t:"junction",x:120,y:70},{t:"label",x:120,y:70,text:"/VOUT",angle:0,kind:"local"},{t:"circle",layer:"sch",cx:160,cy:100,r:3,width:.2,fill:!1},{t:"text",x:84,y:58,text:"U1 LM25017",height:1.5,angle:0}],sheets:[{path:"/",page:"1",name:"Root"}],symbols:[{ref:"U1",value:"LM25017",libId:"Regulator_Switching:LM25017",unit:1,dnp:!1,inBom:!0,footprint:"Package_SON:WSON-8",x:90,y:67,angle:0}]},bom:{rows:[{value:"LM25017",footprint:"Package_SON:WSON-8",qty:1,refs:["U1"],dnp:!1,libId:"Regulator_Switching:LM25017"},{value:"10uF",footprint:"Capacitor_SMD:C_0805",qty:3,refs:["C1","C2","C3"],dnp:!1,libId:"Device:C"},{value:"10k",footprint:"Resistor_SMD:R_0603",qty:2,refs:["R1","R2"],dnp:!0,libId:"Device:R"}],totals:{lines:3,components:6,dnp:2}},nets:[{name:"GND",pinCount:40,pins:[{ref:"U1",pin:"1"},{ref:"C1",pin:"2"}]},{name:"/VIN",pinCount:8,pins:[{ref:"U1",pin:"2"}]}],checks:{items:[{id:"outline-closed",level:"info",title:"板框闭合",detail:"板框首尾相接，闭合判定通过",refs:[]},{id:"thin-track",level:"warn",title:"线宽偏小",detail:"2 段走线宽度 0.12 mm 小于阈值 0.15 mm",refs:[]},{id:"single-pin-net",level:"warn",title:"单端网络",detail:"网络 Net-(C5-Pad1) 只有 1 个焊盘",refs:[]}],summary:{error:0,warn:2,info:1}},quote:{inputs:{widthMm:100,heightMm:80,layers:2,qty:10,thicknessMm:1.6,copperOz:1,surface:"HASL",leadTimeDays:5},lines:[{key:"engineering",label:"工程费",amount:80,detail:"一次性"},{key:"material",label:"板材与开料",amount:45.6,detail:"0.008 m² × 2 层"},{key:"drill",label:"钻孔",amount:30,detail:"30 孔"},{key:"surface",label:"表面处理",amount:12,detail:"HASL"}],total:167.6,unitPrice:16.76,currency:"CNY",assumptions:["按 100 × 80 mm、2 层、10 片估算"],notes:["规则化工程估算，正式报价以厂商询价为准"]}};var ce=Tt("react/jsx-runtime"),zr=[],bv=[{id:"pcb",label:"PCB",icon:"circuit-board"},{id:"sch",label:"原理图",icon:"schematic"},{id:"3d",label:"3D",icon:"cube"},{id:"stackup",label:"层叠",icon:"layers"},{id:"bom",label:"BOM",icon:"chip"},{id:"nets",label:"网络",icon:"waypoints"},{id:"checks",label:"检查",icon:"shield"},{id:"quote",label:"报价",icon:"calculator"},{id:"sim",label:"仿真",icon:"wave"}],vv={pcb:"概览",sch:"概览","3d":"3D 概览",stackup:"层叠",bom:"BOM",nets:"网络",checks:"检查",quote:"报价",sim:"仿真"};function _v(i){try{if(!i||typeof i!="object")return"";let e=typeof i.sessionId=="string"?i.sessionId:"",t=i.useSessions;if(!e||typeof t!="function")return"";let n=t(o=>o);if(!n||typeof n!="object")return"";let s=n.byId;if(!s||typeof s!="object")return"";let r=s[e];return r&&typeof r.cwd=="string"?r.cwd:""}catch{return""}}function ih(i){return!i||typeof i!="object"?"":String(i.proFile||i.boardFile||i.dir||"")}function yv(i){let e=i&&i.schematic;return e?!!(Array.isArray(e.items)&&e.items.length>0||Array.isArray(e.symbols)&&e.symbols.length>0):!1}function Mv(i){let e=i&&i.project||{},t=i&&i.board,n=t&&t.stats||{},s=[];return(e.title||e.name)&&s.push(e.title||e.name),t&&t.bbox&&s.push(we(t.bbox.w,2)+" × "+we(t.bbox.h,2)+" mm"),n.componentCount!==void 0&&s.push(we(n.componentCount,0)+" 器件"),n.nets!==void 0&&s.push(we(n.nets,0)+" 网络"),n.vias!==void 0&&s.push(we(n.vias,0)+" 过孔"),s.join(" · ")}function Sv(i){let e=i&&typeof i=="object"?i:{},t=e.preview===!0,n=typeof e.documentPath=="string"?e.documentPath:"",[s,r]=(0,Qe.useState)(""),[a,o]=(0,Qe.useState)({status:"idle",projects:zr,error:"",at:0}),[c,l]=(0,Qe.useState)(""),[h,f]=(0,Qe.useState)(null),[u,d]=(0,Qe.useState)("idle"),[m,b]=(0,Qe.useState)(""),[p,g]=(0,Qe.useState)("pcb"),[w,_]=(0,Qe.useState)(""),[y,E]=(0,Qe.useState)([]),[A,x]=(0,Qe.useState)(""),[S,C]=(0,Qe.useState)(""),[R,N]=(0,Qe.useState)(!1),O=(0,Qe.useRef)(""),z=(0,Qe.useRef)(""),P=(0,Qe.useRef)(!1),G=(0,Qe.useRef)(""),J=(0,Qe.useRef)(""),D=(0,Qe.useRef)(null),K=(0,Qe.useRef)(0);z.current=c;let q=(0,Qe.useCallback)(V=>{O.current=V,r(V)},[]),j=_v(e),se=(0,Qe.useMemo)(()=>{try{return typeof window>"u"||!window.location?!1:new URLSearchParams(window.location.search).get("mock")==="1"}catch{return!1}},[]),oe=(0,Qe.useCallback)(()=>{let V=fl&&fl.project||{},Q={name:V.name||"demo",dir:V.dir||"",proFile:V.proFile||"",boardFile:V.boardFile||"",schematicFiles:Array.isArray(V.schematicFiles)?V.schematicFiles:[],sizeBytes:0,mtimeMs:0,hasBoard:!0,hasSchematic:!0};N(!0),o({status:"ready",projects:[Q],error:"",at:Date.now()}),l(Q.proFile||Q.boardFile||"mock"),f(fl),d("ready"),b(""),_(""),E([])},[]),de=(0,Qe.useCallback)(async(V,Q)=>{let ue=String(V||"").trim();if(!ue)return;let pe=String(Q===void 0?O.current:Q||"").trim(),ee=pe;ee?xl(ue)&&!yh(ue,pe)&&(ee=Wi(ue)):ee=Wi(ue),l(ue),z.current=ue,_(""),E([]),d("loading"),b("");let te=K.current+1;K.current=te;try{let me=await Ah(ue,ee);if(K.current!==te)return;N(!1),f(me),d("ready"),g(I=>I!=="sch"||yv(me)?I:"pcb")}catch(me){if(K.current!==te)return;if(se&&!R){oe();return}f(null),d("error"),b(hn(me))}},[se,R,oe]),H=(0,Qe.useCallback)(async V=>{let Q=String(V===void 0?O.current:V||"").trim();if(!Q){o({status:"idle",projects:zr,error:"",at:Date.now()});return}o(ue=>({status:"loading",projects:ue.projects||zr,error:"",at:ue.at}));try{let ue=await Eh(Q),pe=Array.isArray(ue.projects)?ue.projects:zr;if(o({status:"ready",projects:pe,error:"",at:Date.now()}),pe.length===0){l(""),z.current="",f(null),d("idle");return}let ee=z.current,te=null;for(let me of pe)ih(me)===ee&&(te=me);te||(te=pe[0]),de(ih(te),Q)}catch(ue){if(se){oe();return}o({status:"error",projects:zr,error:hn(ue),at:Date.now()}),f(null),d("idle")}},[de,se,oe]);(0,Qe.useEffect)(()=>{!j||j===J.current||(J.current=j,q(j),H(j))},[j,H,q]),(0,Qe.useEffect)(()=>{if(!t||!n||G.current===n)return;G.current=n;let V=Wi(n);q(V),de(n,V)},[t,n,de,q]),(0,Qe.useEffect)(()=>{!se||P.current||j||(P.current=!0,oe())},[se,j,oe]);let he=(0,Qe.useCallback)(()=>{H(O.current)},[H]),ve=(0,Qe.useCallback)(()=>{if(R){oe();return}if(z.current){de(z.current,O.current);return}O.current.trim()&&H(O.current)},[de,H,R,oe]),Ge=(0,Qe.useCallback)(V=>{let Q=V.target.value;Q&&de(Q,O.current)},[de]),Te=(0,Qe.useCallback)(V=>{q(V.target.value)},[q]),Be=(0,Qe.useCallback)(()=>{let V=D.current;V&&typeof V.focus=="function"&&V.focus()},[]),vt=(0,Qe.useCallback)(V=>{V.key==="Enter"&&(V.preventDefault(),he())},[he]),Ve=(0,Qe.useCallback)(()=>{let V=A.trim();if(!V){C("请输入工程路径：.kicad_pro / .kicad_pcb / .kicad_sch / .eprj3，或工程目录。");return}if(!xl(V)&&!O.current.trim()){C("请输入绝对路径，或先填写工作区路径后再用相对路径。");return}C(""),de(V,O.current)},[A,de]),tt=(0,Qe.useCallback)(V=>{V.key==="Enter"&&(V.preventDefault(),Ve())},[Ve]),nt=(0,Qe.useCallback)(V=>{if(!Array.isArray(V)||V.length===0){E([]);return}E(Q=>Q.length===V.length&&V.every(pe=>Q.indexOf(pe)>=0)?[]:V.slice(0,200))},[]),ae=(0,Qe.useCallback)(V=>{let Q=String(V||"");_(ue=>ue===Q?"":Q)},[]),ge=(0,Qe.useCallback)(V=>{V.key==="Escape"&&(_(""),E([]))},[]),xe=a.projects,Pe=(0,Qe.useMemo)(()=>{for(let V of xe)if(ih(V)===c)return!0;return!1},[xe,c]),k=(0,Qe.useMemo)(()=>{if(!h)return"";if(p==="bom"){let V=h.bom&&h.bom.totals||{};return we(V.lines||0,0)+" 行"}if(p==="nets")return we(Array.isArray(h.nets)?h.nets.length:0,0)+" 个网络";if(p==="checks"){let V=h.checks&&h.checks.summary||{};return"错误 "+we(V.error||0,0)+" · 警告 "+we(V.warn||0,0)}if(p==="stackup"){let V=h.board&&Array.isArray(h.board.layers)?h.board.layers:[];return we(V.length,0)+" 个图层"}return p==="quote"?h.quote?"合计 "+we(h.quote.total,2)+" "+String(h.quote.currency||"CNY"):"暂无报价":"只读解析"},[h,p]),ie=(0,Qe.useMemo)(()=>u==="ready"&&h?Mv(h):t?u==="loading"?"正在解析工程文件":"":a.status==="ready"?"工作区 "+(s||"—")+" · 发现 "+we(a.projects.length,0)+" 个工程":s?"工作区 "+s:"未从会话取得工作区，请手动填写工程目录的绝对路径",[u,h,a.status,a.projects.length,s]),le=t?!1:!s.trim(),Oe=()=>t&&!n?(0,ce.jsxs)("div",{className:"fpcb-state",children:[(0,ce.jsx)("span",{className:"fpcb-state-icon",children:(0,ce.jsx)(Ze,{name:"alert-circle",size:30})}),(0,ce.jsx)("div",{className:"fpcb-state-title",children:"没有拿到工程文件路径"}),(0,ce.jsx)("div",{className:"fpcb-state-text",children:"请在工作区文件列表里点击 .kicad_pro / .kicad_pcb / .kicad_sch / .eprj3 文件，或让对话生成后再打开。"})]}):u==="loading"?(0,ce.jsxs)("div",{className:"fpcb-state","aria-busy":"true",children:[(0,ce.jsx)("span",{className:"fpcb-spinner"}),(0,ce.jsx)("div",{className:"fpcb-state-title",children:"正在解析工程…"}),(0,ce.jsxs)("div",{className:"fpcb-state-text",children:[Ls(c)||"工程"," 的 PCB、原理图与元数据正在读取。"]})]}):u==="error"?(0,ce.jsxs)("div",{className:"fpcb-state",role:"alert",children:[(0,ce.jsx)("span",{className:"fpcb-state-icon",children:(0,ce.jsx)(Ze,{name:"alert-circle",size:30})}),(0,ce.jsx)("div",{className:"fpcb-state-title",children:"工程解析失败"}),(0,ce.jsx)("div",{className:"fpcb-state-text",children:m}),(0,ce.jsxs)("div",{className:"fpcb-state-actions",children:[(0,ce.jsxs)("button",{type:"button",className:"fpcb-btn fpcb-btn--primary",onClick:ve,children:[(0,ce.jsx)(Ze,{name:"refresh",size:14}),"重试"]}),t?null:(0,ce.jsx)("button",{type:"button",className:"fpcb-btn",onClick:he,children:"重新扫描工作区"})]})]}):h?p==="sch"?(0,ce.jsx)(Yh,{model:h}):p==="3d"?(0,ce.jsx)(sf,{model:h}):p==="sim"?(0,ce.jsx)(Qc,{projectPath:c,workspace:s}):(0,ce.jsx)(Wh,{model:h,highlightNet:w,highlightRefs:y}):a.status==="loading"?(0,ce.jsxs)("div",{className:"fpcb-state","aria-busy":"true",children:[(0,ce.jsx)("span",{className:"fpcb-spinner"}),(0,ce.jsx)("div",{className:"fpcb-state-title",children:"正在扫描工作区…"}),(0,ce.jsx)("div",{className:"fpcb-state-text",children:s||"未设置工作区"})]}):a.status==="error"?(0,ce.jsxs)("div",{className:"fpcb-state",role:"alert",children:[(0,ce.jsx)("span",{className:"fpcb-state-icon",children:(0,ce.jsx)(Ze,{name:"alert-circle",size:30})}),(0,ce.jsx)("div",{className:"fpcb-state-title",children:"读取工作区失败"}),(0,ce.jsx)("div",{className:"fpcb-state-text",children:a.error}),(0,ce.jsx)("div",{className:"fpcb-state-text",children:"确认工作区路径是宿主可访问的绝对路径；插件只读取其中的 .kicad_* 与 .eprj3 工程。"}),(0,ce.jsx)("div",{className:"fpcb-state-actions",children:(0,ce.jsxs)("button",{type:"button",className:"fpcb-btn fpcb-btn--primary",onClick:he,children:[(0,ce.jsx)(Ze,{name:"refresh",size:14}),"重新扫描"]})})]}):a.status==="ready"?(0,ce.jsxs)("div",{className:"fpcb-state",children:[(0,ce.jsx)("span",{className:"fpcb-state-icon",children:(0,ce.jsx)(Ze,{name:"folder",size:30})}),(0,ce.jsx)("div",{className:"fpcb-state-title",children:"工作区里没有发现 PCB 工程"}),(0,ce.jsx)("div",{className:"fpcb-state-text",children:"把 .kicad_pro（连同同名 .kicad_pcb / .kicad_sch）或 .eprj3 工程放进工作区后点「重新扫描」；也可以在上方直接输入单个工程文件的绝对路径。"}),(0,ce.jsx)("div",{className:"fpcb-state-actions",children:(0,ce.jsxs)("button",{type:"button",className:"fpcb-btn fpcb-btn--primary",onClick:he,disabled:le,children:[(0,ce.jsx)(Ze,{name:"refresh",size:14}),"重新扫描"]})})]}):(0,ce.jsxs)("div",{className:"fpcb-state",children:[(0,ce.jsx)("span",{className:"fpcb-state-icon",children:(0,ce.jsx)(Ze,{name:"circuit-board",size:30})}),(0,ce.jsx)("div",{className:"fpcb-state-title",children:"选择或载入一个工程"}),(0,ce.jsx)("div",{className:"fpcb-state-text",children:le?"当前会话没有取到工作区路径；先在上方填写工作区绝对路径，或直接输入工程文件绝对路径。":"点上方「重新扫描」扫描工作区里的 .kicad_pro / .eprj3；也可以直接输入单个工程文件的绝对路径。"}),(0,ce.jsxs)("div",{className:"fpcb-state-actions",children:[(0,ce.jsxs)("button",{type:"button",className:"fpcb-btn fpcb-btn--primary",onClick:he,disabled:le,children:[(0,ce.jsx)(Ze,{name:"refresh",size:14}),"扫描工作区"]}),(0,ce.jsx)("button",{type:"button",className:"fpcb-btn",onClick:Be,children:"输入工程路径"})]})]}),Je=()=>u==="loading"?(0,ce.jsxs)("div",{className:"fpcb-panel","aria-busy":"true",children:[(0,ce.jsx)("div",{className:"fpcb-skel-line",style:{width:"46%"}}),(0,ce.jsx)("div",{className:"fpcb-skel-line",style:{width:"82%"}}),(0,ce.jsx)("div",{className:"fpcb-skel-line",style:{width:"64%"}}),(0,ce.jsx)("div",{className:"fpcb-skel-line",style:{width:"74%"}}),(0,ce.jsx)("div",{className:"fpcb-skel-line",style:{width:"52%"}})]}):h?p==="stackup"?(0,ce.jsx)(df,{model:h}):p==="bom"?(0,ce.jsx)(ff,{model:h,highlightRefs:y,onToggleRefs:nt}):p==="nets"?(0,ce.jsx)(pf,{model:h,highlightNet:w,onToggleNet:ae}):p==="checks"?(0,ce.jsx)(mf,{model:h}):p==="quote"?(0,ce.jsx)(gf,{model:h,projectPath:c,workspace:s}):p==="sim"?(0,ce.jsx)(af,{projectPath:c,workspace:s}):(0,ce.jsx)(uf,{model:h,view:p}):(0,ce.jsxs)("div",{className:"fpcb-empty-panel",children:[(0,ce.jsx)("span",{className:"fpcb-empty-panel-icon","aria-hidden":"true",children:(0,ce.jsx)(Ze,{name:"info",size:22})}),(0,ce.jsx)("strong",{children:"选择工程后显示信息"}),(0,ce.jsx)("span",{children:"概览、层叠、BOM、网络、检查与报价都在这里展示；当前没有加载中的工程。"})]}),Ie=h&&h.board?h.board:null,U=Ie&&Ie.stats||{},_t=Ie&&Ie.bbox?Ie.bbox:null,$e=h&&h.checks&&h.checks.summary||{},gt=h&&h.project&&(h.project.title||h.project.name)||(h?"":Ls(n))||"PCB 工程",_e=h&&h.project?Ls(h.project.boardFile||h.project.proFile||""):Ls(n),pt=[];_t&&pt.push({icon:"ruler",text:we(_t.w,1)+" × "+we(_t.h,1)+" mm"}),Ie&&pt.push({icon:"layers",text:we(Ie.copperLayerCount,0)+" 层 / "+we(Ie.thicknessMm,2)+" mm"}),U.componentCount!==void 0&&pt.push({icon:"chip",text:we(U.componentCount,0)+" 器件"}),U.nets!==void 0&&pt.push({icon:"waypoints",text:we(U.nets,0)+" 网络"}),U.trackLengthMm!==void 0&&pt.push({icon:"route",text:we(U.trackLengthMm,1)+" mm 走线"});let He={stackup:Ie&&Array.isArray(Ie.layers)?Ie.layers.length:0,bom:h&&h.bom&&h.bom.totals&&h.bom.totals.lines||0,nets:h&&Array.isArray(h.nets)?h.nets.length:0,checks:($e.error||0)+($e.warn||0),quote:h&&h.quote?Math.round(Number(h.quote.total)||0):0},qe=bv.map(V=>({...V,count:He[V.id]||0})),T=p!=="pcb"&&p!=="sch"&&p!=="3d",v=h?($e.error||0)>0?"error":($e.warn||0)>0?"warn":"ok":"idle",W=h?($e.error||0)>0?"检查 "+we($e.error,0)+" 错误":($e.warn||0)>0?"检查 "+we($e.warn,0)+" 警告":"检查通过":u==="loading"?"解析中":"等待工程";return(0,ce.jsxs)("div",{className:"fpcb-root",onKeyDown:ge,children:[(0,ce.jsxs)("header",{className:"fpcb-head",children:[(0,ce.jsx)("div",{className:"fpcb-emblem","aria-hidden":"true",children:(0,ce.jsx)(Ze,{name:"circuit-board",size:18})}),(0,ce.jsxs)("div",{className:"fpcb-head-main",children:[(0,ce.jsxs)("div",{className:"fpcb-title-row",children:[(0,ce.jsx)("h1",{className:"fpcb-name",children:gt}),_e?(0,ce.jsx)("span",{className:"fpcb-file-chip",children:_e}):null,R?(0,ce.jsx)("span",{className:"fpcb-tag is-mock",children:"开发预览 mock"}):null,(0,ce.jsx)("span",{className:"fpcb-tag",children:"只读解析"})]}),(0,ce.jsxs)("div",{className:"fpcb-head-meta",children:[pt.map((V,Q)=>(0,ce.jsxs)("span",{className:"fpcb-head-meta-item",children:[Q>0?(0,ce.jsx)("span",{className:"fpcb-head-meta-sep"}):null,(0,ce.jsx)(Ze,{name:V.icon,size:12}),V.text]},V.icon+Q)),pt.length?null:(0,ce.jsx)("span",{className:"fpcb-head-meta-item is-muted",children:ie||"等待解析工程文件"})]})]}),(0,ce.jsxs)("div",{className:"fpcb-head-side",children:[(0,ce.jsxs)("span",{className:"fpcb-status is-"+v,children:[(0,ce.jsx)("span",{className:"fpcb-status-dot"}),W]}),(0,ce.jsx)("button",{type:"button",className:"fpcb-icon-btn",onClick:ve,disabled:u==="loading"||!c&&le,"aria-label":"重新解析",title:"重新解析",children:(0,ce.jsx)(Ze,{name:"reload",size:14})})]})]}),(0,ce.jsxs)("nav",{className:"fpcb-tabs",role:"tablist","aria-label":"工作台视图",children:[(0,ce.jsx)("div",{className:"fpcb-tabs-rail",children:qe.map(V=>(0,ce.jsxs)("button",{type:"button",role:"tab","aria-selected":p===V.id,className:"fpcb-tab"+(p===V.id?" is-on":""),onClick:()=>g(V.id),children:[(0,ce.jsx)(Ze,{name:V.icon,size:14}),(0,ce.jsx)("span",{children:V.label}),V.count?(0,ce.jsx)("span",{className:"fpcb-count",children:we(V.count,0)}):null]},V.id))}),(0,ce.jsx)("span",{className:"fpcb-tabs-hint",children:p==="sim"?"仿真产物写入工程 sim/ 目录":"只读 · 原生工程文件解析"})]}),T?(0,ce.jsx)("div",{className:"fpcb-report scroll-thin",children:(0,ce.jsx)("div",{className:"fpcb-report-inner"+(p==="sim"?" fpcb-report-inner--wide":""),children:u==="ready"&&h?p==="sim"?(0,ce.jsx)(Qc,{projectPath:c,workspace:s}):Je():Oe()})}):(0,ce.jsxs)("div",{className:"fpcb-body",children:[(0,ce.jsx)("section",{className:"fpcb-stage","aria-label":"工程预览",children:Oe()}),(0,ce.jsxs)("aside",{className:"fpcb-side","aria-label":"信息面板",children:[(0,ce.jsxs)("div",{className:"fpcb-side-head",children:[(0,ce.jsx)("h2",{className:"fpcb-side-title",children:vv[p]||"概览"}),(0,ce.jsx)("span",{className:"fpcb-hint",children:k})]}),(0,ce.jsx)("div",{className:"fpcb-side-body",children:Je()})]})]})]})}function sh(i){let e=i&&typeof i=="object"?i:{},t=e.document&&typeof e.document=="object"?e.document:null,n=e.context&&typeof e.context=="object"?e.context:null,s=(t&&typeof t.path=="string"?t.path:"")||(n&&typeof n.path=="string"?n.path:"");return(0,ce.jsx)(Sv,{preview:!0,documentPath:s})}var xf=[".fpcb-root{display:flex;flex-direction:column;height:100%;min-height:100%;box-sizing:border-box;background:var(--bg);color:var(--ink);font-family:var(--font-sans);font-size: 14px;line-height:1.5;container-type:inline-size}",".fpcb-root *,.fpcb-root *::before,.fpcb-root *::after{box-sizing:border-box}",".fpcb-head{display:flex;flex-direction:column;gap:10px;padding:14px 18px 12px;border-bottom:1px solid var(--line);background:var(--surface);flex-shrink:0}",".fpcb-head-top{display:flex;align-items:flex-start;justify-content:space-between;gap:14px;flex-wrap:wrap}",".fpcb-head-main{min-width:0;display:flex;flex-direction:column;gap:4px}",".fpcb-title{margin:0;display:flex;align-items:center;gap:7px;font-size: 16px;font-weight:600;letter-spacing:-0.01em;color:var(--ink)}",".fpcb-title>svg{color:var(--accent);flex-shrink:0}",".fpcb-sub{font-size: 12px;color:var(--ink-3);line-height:1.5;word-break:break-word}",".fpcb-head-actions{display:flex;align-items:center;gap:6px;flex-wrap:wrap}",".fpcb-workspace-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap}",".fpcb-workspace{display:flex;align-items:center;gap:8px;flex:1 1 380px;min-width:0}",".fpcb-field-label{font-size: 12px;color:var(--ink-3);flex-shrink:0}",".fpcb-input,.fpcb-select{box-sizing:border-box;height:30px;padding:0 9px;border:1px solid var(--line);border-radius:var(--r-sm);background:var(--surface-muted);color:var(--ink);font-family:inherit;font-size: 14px;min-width:0}",".fpcb-input::placeholder{color:var(--ink-4)}",".fpcb-input:focus,.fpcb-select:focus{outline:none;border-color:var(--accent);background:var(--surface);box-shadow:0 0 0 3px color-mix(in srgb,var(--accent) 16%,transparent)}",".fpcb-workspace .fpcb-input{flex:1 1 auto;min-width:0;font-family:var(--font-mono);font-size: 12px}",".fpcb-btn{display:inline-flex;align-items:center;gap:5px;height:30px;padding:0 10px;border:1px solid var(--line);border-radius:var(--r-sm);background:var(--surface);color:var(--ink-2);font-family:inherit;font-size: 14px;line-height:1;cursor:pointer;transition:background-color .15s,color .15s,border-color .15s}",".fpcb-btn:hover{background:var(--hover);color:var(--ink);border-color:var(--line-strong)}",".fpcb-btn:focus-visible{outline:none;box-shadow:0 0 0 3px color-mix(in srgb,var(--accent) 26%,transparent)}",".fpcb-btn:disabled{opacity:.5;cursor:not-allowed}",".fpcb-btn--primary{background:var(--accent);border-color:var(--accent);color:var(--accent-ink);font-weight:500}",".fpcb-btn--primary:hover{background:var(--accent-strong);border-color:var(--accent-strong);color:var(--accent-ink)}",".fpcb-btn--soft{background:var(--accent-soft);border-color:color-mix(in srgb,var(--accent) 22%,var(--line));color:var(--accent-text)}",".fpcb-btn--tiny{height:24px;padding:0 8px;font-size: 12px}",".fpcb-btn--icon{width:30px;padding:0;justify-content:center}",".fpcb-toolbar{display:flex;align-items:center;gap:8px;flex-wrap:wrap}",".fpcb-field{display:flex;align-items:center;gap:6px;font-size: 12px;color:var(--ink-3)}",".fpcb-field .fpcb-select{min-width:220px;max-width:340px}",".fpcb-manual{display:flex;align-items:center;gap:6px;flex:1 1 320px;min-width:0}",".fpcb-manual .fpcb-input{flex:1 1 auto;min-width:0;font-family:var(--font-mono);font-size: 12px}",".fpcb-views{display:flex;align-items:center;gap:2px;padding:2px;border:1px solid var(--line);border-radius:var(--r-sm);background:var(--surface-muted);margin-left:auto}",".fpcb-view{display:inline-flex;align-items:center;gap:5px;height:26px;padding:0 9px;border:0;border-radius:var(--r-xs);background:transparent;color:var(--ink-3);font-family:inherit;font-size: 12px;cursor:pointer;white-space:nowrap;transition:background-color .15s,color .15s}",".fpcb-view:hover{color:var(--ink);background:var(--hover)}",".fpcb-view.is-on{background:var(--surface);color:var(--ink);box-shadow:var(--shadow-sm);font-weight:500}",".fpcb-view:focus-visible{outline:none;box-shadow:0 0 0 2px color-mix(in srgb,var(--accent) 40%,transparent)}",".fpcb-badge{display:inline-flex;align-items:center;gap:4px;height:20px;padding:0 7px;border:1px solid var(--line);border-radius: 999px;background:var(--surface-muted);color:var(--ink-3);font-size: 12px;font-weight:500;white-space:nowrap}",".fpcb-badge--muted{color:var(--ink-3)}",".fpcb-badge--error{color:var(--danger);border-color:color-mix(in srgb,var(--danger) 30%,var(--line));background:var(--danger-soft)}",".fpcb-badge--warn{color:var(--amber-strong);border-color:color-mix(in srgb,var(--amber) 32%,var(--line));background:var(--amber-soft)}",".fpcb-badge--info{color:var(--ink-3)}",".fpcb-badge--mock{color:var(--amber-strong);border-color:color-mix(in srgb,var(--amber) 32%,var(--line));background:var(--amber-soft)}",".fpcb-hint{font-size: 12px;color:var(--ink-3);line-height:1.5}",".fpcb-muted{color:var(--ink-3)}",".fpcb-mono{font-family:var(--font-mono)}",".fpcb-error-inline{display:flex;align-items:center;gap:6px;font-size: 12px;color:var(--danger)}",".fpcb-body{display:grid;grid-template-columns:minmax(0,1fr) clamp(360px,30cqw,420px);flex:1 1 auto;min-height:0}",".fpcb-preview{position:relative;display:flex;flex-direction:column;min-width:0;min-height:360px;overflow:hidden;background:var(--surface-muted)}",".fpcb-side{display:flex;flex-direction:column;min-width:0;min-height:0;width:100%;border-left:1px solid var(--line);background:var(--surface)}",".fpcb-side-head{display:flex;align-items:baseline;justify-content:space-between;gap:8px;padding:12px 16px 8px;border-bottom:1px solid var(--line);flex-shrink:0;background:var(--surface)}",".fpcb-side-title{margin:0;font-size: 14px;font-weight:600;color:var(--ink)}",".fpcb-side-body{flex:1 1 auto;min-height:0;overflow-y:auto;padding:12px 16px 24px}",".fpcb-canvas{--fpcb-canvas-bg:#10151c;--fpcb-canvas-dot:#1b2432;--fpcb-canvas-ink:#cfd8e6;--fpcb-canvas-ink-dim:#8294ad;--fpcb-canvas-panel:rgba(14,20,28,.94);--fpcb-canvas-line:rgba(148,170,200,.24);--fpcb-canvas-line-soft:rgba(148,170,200,.18);--fpcb-canvas-hover:rgba(148,170,200,.16);--fpcb-canvas-active:rgba(148,170,200,.22);--fpcb-canvas-focus:#6f9bff;position:relative;flex:1 1 auto;min-height:360px;width:100%;overflow:hidden;cursor:grab;user-select:none;touch-action:none;background-color:var(--fpcb-canvas-bg);background-image:radial-gradient(circle,var(--fpcb-canvas-dot) 1px,transparent 1px);background-size:16px 16px;color:var(--fpcb-canvas-ink)}",".fpcb-canvas.is-dragging{cursor:grabbing}",".fpcb-svg{display:block;width:100%;height:100%}",".fpcb-canvas-tools{position:absolute;top:10px;right:10px;display:flex;align-items:center;gap:2px;padding:2px;border:1px solid var(--fpcb-canvas-line);border-radius:var(--r-sm);background:var(--fpcb-canvas-panel);z-index:3}",".fpcb-tool{display:inline-flex;align-items:center;justify-content:center;min-width:26px;height:26px;padding:0 4px;border:0;border-radius:var(--r-xs);background:transparent;color:var(--fpcb-canvas-ink-dim);font-family:inherit;font-size: 12px;cursor:pointer}",".fpcb-tool:hover{background:var(--fpcb-canvas-hover);color:var(--fpcb-canvas-ink)}",".fpcb-tool.is-on{background:var(--fpcb-canvas-active);color:var(--fpcb-canvas-ink)}",".fpcb-tool:focus-visible{outline:none;box-shadow:0 0 0 2px var(--fpcb-canvas-focus)}",".fpcb-tool--text{font-family:var(--font-mono);font-size: 12px;letter-spacing:.02em}",".fpcb-legend{position:absolute;top:10px;left:10px;width:200px;max-height:calc(100% - 78px);display:flex;flex-direction:column;overflow:hidden;border:1px solid var(--fpcb-canvas-line);border-radius:var(--r-sm);background:var(--fpcb-canvas-panel);color:var(--fpcb-canvas-ink);z-index:2}",".fpcb-legend-head{display:flex;align-items:center;gap:6px;padding:5px 8px;border-bottom:1px solid var(--fpcb-canvas-line-soft)}",".fpcb-legend-title{flex:1;font-size: 12px;font-weight:500;color:var(--fpcb-canvas-ink-dim)}",".fpcb-legend-action{border:0;background:transparent;color:var(--fpcb-canvas-ink-dim);font-family:inherit;font-size: 12px;cursor:pointer;padding:0 2px}",".fpcb-legend-action:hover{color:var(--fpcb-canvas-ink)}",".fpcb-legend-list{display:flex;flex-direction:column;gap:1px;padding:4px;overflow-y:auto;min-height:0}",".fpcb-legend-item{display:flex;align-items:center;gap:6px;padding:2px 4px;border-radius: 4px;font-size: 12px;cursor:pointer}",".fpcb-legend-item:hover{background:var(--fpcb-canvas-hover)}",".fpcb-legend-item input{width:12px;height:12px;margin:0;accent-color:var(--fpcb-canvas-focus)}",".fpcb-legend-swatch{width:8px;height:8px;border-radius: 2px;flex-shrink:0}",".fpcb-legend-name{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-family:var(--font-mono);font-size: 12px}",".fpcb-legend-count{color:var(--fpcb-canvas-ink-dim);font-size: 12px;font-variant-numeric:tabular-nums}",".fpcb-legend-empty{padding:6px;font-size: 12px;color:var(--fpcb-canvas-ink-dim)}",".fpcb-canvas-empty{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);display:flex;flex-direction:column;align-items:center;gap:6px;max-width:340px;padding:18px 22px;border:1px dashed var(--fpcb-canvas-line);border-radius:var(--r-md);background:var(--fpcb-canvas-panel);color:var(--fpcb-canvas-ink-dim);text-align:center;z-index:2}",".fpcb-canvas-empty strong{color:var(--fpcb-canvas-ink);font-size: 14px;font-weight:500}",".fpcb-canvas-empty span{font-size: 12px;line-height:1.6}",".fpcb-canvas-foot{position:absolute;left:0;right:0;bottom:0;display:flex;align-items:center;gap:12px;padding:5px 10px;border-top:1px solid var(--fpcb-canvas-line-soft);background:var(--fpcb-canvas-panel);color:var(--fpcb-canvas-ink-dim);font-size: 12px;white-space:nowrap;overflow:hidden;z-index:3}",".fpcb-foot-item{display:inline-flex;align-items:center;gap:5px;font-variant-numeric:tabular-nums;flex-shrink:0}",".fpcb-foot-scale i{display:inline-block;height:6px;border-left:1px solid currentColor;border-right:1px solid currentColor;border-bottom:1px solid currentColor}",".fpcb-foot-scale em{font-style:normal}",".fpcb-foot-legend{display:flex;align-items:center;gap:8px;margin-left:auto;overflow:hidden}",".fpcb-foot-legend-item{display:inline-flex;align-items:center;gap:4px;flex-shrink:0}",".fpcb-foot-legend-item i{width:7px;height:7px;border-radius: 2px}",".fpcb-state{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;flex:1 1 auto;min-height:360px;padding:32px;text-align:center;background:var(--surface-muted);color:var(--ink-3)}",".fpcb-state-icon{color:var(--ink-4)}",".fpcb-state-title{font-size: 14px;font-weight:500;color:var(--ink-2)}",".fpcb-state-text{max-width:440px;font-size: 12px;line-height:1.7;color:var(--ink-3)}",".fpcb-state-actions{display:flex;gap:8px;flex-wrap:wrap;justify-content:center;margin-top:2px}",".fpcb-spinner{width:18px;height:18px;border-radius:50%;border:2px solid color-mix(in srgb,var(--ink) 16%,transparent);border-top-color:var(--accent);animation:fpcb-spin .8s linear infinite}",".fpcb-skeleton{display:flex;flex-direction:column;gap:10px;flex:1 1 auto;min-height:360px;padding:24px;background:var(--surface-muted)}",".fpcb-skel-line{height:12px;border-radius: 8px;background:linear-gradient(90deg,var(--line) 25%,var(--surface-muted) 37%,var(--line) 63%);background-size:400% 100%;animation:fpcb-shimmer 1.4s ease infinite}",".fpcb-panel{display:flex;flex-direction:column;gap:10px}",".fpcb-section-head{display:flex;align-items:baseline;justify-content:space-between;gap:8px;margin-top:4px}",".fpcb-section-title{margin:0;font-size: 12px;font-weight:600;color:var(--ink);letter-spacing:.01em}",".fpcb-section-extra{font-size: 12px;color:var(--ink-3);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",".fpcb-stat-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}",".fpcb-stat{display:flex;flex-direction:column;gap:2px;min-width:0;padding:8px 9px;border:1px solid var(--line);border-radius:var(--r-sm);background:var(--surface-muted)}",".fpcb-stat-label{font-size: 12px;color:var(--ink-3)}",".fpcb-stat-value{font-size: 14px;font-weight:500;color:var(--ink);font-variant-numeric:tabular-nums;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",".fpcb-stat-unit{margin-left:3px;font-size: 12px;font-style:normal;font-weight:400;color:var(--ink-3)}",".fpcb-meta{display:flex;flex-direction:column;margin:0;border:1px solid var(--line);border-radius:var(--r-sm);overflow:hidden;background:var(--surface)}",".fpcb-meta-row{display:grid;grid-template-columns:82px minmax(0,1fr);gap:8px;padding:6px 9px;border-top:1px solid var(--line)}",".fpcb-meta-row:first-child{border-top:0}",".fpcb-meta-key{color:var(--ink-3);font-size: 12px}",".fpcb-meta-value{margin:0;color:var(--ink-2);font-size: 12px;word-break:break-all}",".fpcb-chip-row{display:flex;flex-wrap:wrap;align-items:center;gap:5px}",".fpcb-chip{display:inline-flex;align-items:center;height:20px;padding:0 7px;border:1px solid var(--line);border-radius: 999px;background:var(--surface-muted);color:var(--ink-2);font-size: 12px}",".fpcb-chip--mono{font-family:var(--font-mono);font-size: 12px}",".fpcb-warning-list{margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:5px}",".fpcb-warning-item{display:flex;align-items:flex-start;gap:6px;padding:7px 9px;border:1px solid color-mix(in srgb,var(--amber) 30%,var(--line));border-radius:var(--r-sm);background:var(--amber-soft);color:var(--amber-strong);font-size: 12px;line-height:1.55}",".fpcb-warning-item svg{flex-shrink:0;margin-top:1px}",".fpcb-note{margin:0;font-size: 12px;line-height:1.6;color:var(--ink-3)}",".fpcb-note--strong{color:var(--ink-2);font-weight:500}",".fpcb-empty-panel{display:flex;flex-direction:column;align-items:center;gap:6px;padding:22px 16px;border:1px dashed var(--line-strong);border-radius:var(--r-md);background:var(--surface-muted);text-align:center;font-size: 12px;line-height:1.6;color:var(--ink-3)}",".fpcb-empty-panel strong{font-size: 14px;font-weight:500;color:var(--ink-2)}",".fpcb-empty-panel-icon{color:var(--ink-4)}",".fpcb-table-wrap{overflow:hidden;border:1px solid var(--line);border-radius:var(--r-sm);background:var(--surface)}",".fpcb-table{width:100%;border-collapse:collapse;font-size: 12px}",".fpcb-table th{padding:6px 8px;border-bottom:1px solid var(--line);background:var(--surface-muted);color:var(--ink-3);font-weight:500;text-align:left;white-space:nowrap}",".fpcb-table td{padding:6px 8px;border-top:1px solid var(--line);color:var(--ink-2);vertical-align:top;word-break:break-word}",".fpcb-table tbody tr:first-child td{border-top:0}",".fpcb-table--bom tbody tr{cursor:pointer}",".fpcb-table--bom tbody tr:hover{background:var(--hover)}",".fpcb-table tbody tr.is-selected{background:var(--accent-soft)}",".fpcb-cell-num{text-align:right;font-variant-numeric:tabular-nums}",".fpcb-panel-tools{display:flex;align-items:center;gap:8px;flex-wrap:wrap}",".fpcb-search{position:relative;display:flex;align-items:center;flex:1 1 auto;min-width:120px;color:var(--ink-4)}",".fpcb-search>svg{position:absolute;left:8px;pointer-events:none}",".fpcb-search input{box-sizing:border-box;width:100%;height:30px;padding:0 8px 0 27px;border:1px solid var(--line);border-radius:var(--r-sm);background:var(--surface-muted);color:var(--ink);font-family:inherit;font-size: 12px}",".fpcb-search input:focus{outline:none;border-color:var(--accent);background:var(--surface);box-shadow:0 0 0 3px color-mix(in srgb,var(--accent) 16%,transparent)}",".fpcb-net-list{display:flex;flex-direction:column;gap:3px;margin:0;padding:0;list-style:none}",".fpcb-net-row{overflow:hidden;border:1px solid var(--line);border-radius:var(--r-sm);background:var(--surface)}",".fpcb-net-row.is-active{border-color:color-mix(in srgb,var(--accent) 42%,var(--line));background:var(--accent-soft)}",".fpcb-net-head{display:flex;align-items:center;gap:6px;min-height:30px;padding:4px 8px 4px 4px}",".fpcb-net-toggle{display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;flex-shrink:0;border:0;border-radius: 4px;background:transparent;color:var(--ink-3);cursor:pointer}",".fpcb-net-toggle:hover{background:var(--hover);color:var(--ink)}",".fpcb-net-name{flex:1;min-width:0;padding:2px 0;overflow:hidden;border:0;background:transparent;color:var(--ink-2);font-family:var(--font-mono);font-size: 12px;text-align:left;text-overflow:ellipsis;white-space:nowrap;cursor:pointer}",".fpcb-net-name:hover{color:var(--accent-text)}",".fpcb-net-name:focus-visible{outline:none;box-shadow:0 0 0 2px color-mix(in srgb,var(--accent) 40%,transparent)}",".fpcb-pin-list{display:flex;flex-wrap:wrap;gap:4px;padding:2px 8px 8px 30px}",".fpcb-check-group{display:flex;flex-direction:column;gap:6px}",".fpcb-check-list{display:flex;flex-direction:column;gap:5px;margin:0;padding:0;list-style:none}",".fpcb-check-item{display:flex;gap:7px;padding:8px 9px;border:1px solid var(--line);border-radius:var(--r-sm);background:var(--surface)}",".fpcb-check-icon{flex-shrink:0;margin-top:1px}",".fpcb-check-item--error .fpcb-check-icon{color:var(--danger)}",".fpcb-check-item--warn .fpcb-check-icon{color:var(--amber)}",".fpcb-check-item--info .fpcb-check-icon{color:var(--ink-3)}",".fpcb-check-body{display:flex;flex-direction:column;gap:4px;min-width:0}",".fpcb-check-title{font-size: 12px;font-weight:500;color:var(--ink)}",".fpcb-check-detail{font-size: 12px;line-height:1.6;color:var(--ink-2)}",".fpcb-form-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}",".fpcb-form-field{display:flex;flex-direction:column;gap:4px;min-width:0}",".fpcb-form-field--wide{grid-column:span 2}",".fpcb-form-label{font-size: 12px;color:var(--ink-3)}",".fpcb-form-field .fpcb-input,.fpcb-form-field .fpcb-select{width:100%}",".fpcb-quote-total{display:flex;align-items:center;gap:18px;flex-wrap:wrap;padding:10px 12px;border:1px solid color-mix(in srgb,var(--accent) 24%,var(--line));border-radius:var(--r-sm);background:var(--accent-soft)}",".fpcb-quote-total>div{display:flex;flex-direction:column;gap:2px}",".fpcb-quote-total-label{font-size: 12px;color:var(--ink-3)}",".fpcb-quote-total strong{font-size: 16px;font-weight:600;color:var(--ink);font-variant-numeric:tabular-nums}",".fpcb-assume-list{display:flex;flex-direction:column;gap:3px;margin:0;padding-left:16px;font-size: 12px;line-height:1.6;color:var(--ink-2)}",".fpcb-error-box{display:flex;gap:7px;padding:9px 10px;border:1px solid color-mix(in srgb,var(--danger) 30%,var(--line));border-radius:var(--r-sm);background:var(--danger-soft);color:var(--danger);font-size: 12px;line-height:1.6}",".fpcb-error-box>div{display:flex;flex-direction:column;align-items:flex-start;gap:4px}",".fpcb-error-box strong{font-size: 12px}","@keyframes fpcb-spin{to{transform:rotate(360deg)}}","@keyframes fpcb-shimmer{0%{background-position:100% 0}100%{background-position:0 0}}","@container (max-width:1180px){","  .fpcb-body{grid-template-columns:minmax(0,1fr);grid-template-rows:minmax(360px,52vh) auto;overflow-y:auto}","  .fpcb-preview{min-height:360px}","  .fpcb-side{width:auto;border-left:0;border-top:1px solid var(--line)}","  .fpcb-side-body{overflow:visible}","  .fpcb-side-head{position:sticky;top:0;z-index:1}","}","@container (max-width:860px){","  .fpcb-head{padding:12px 12px 10px}","  .fpcb-views{width:100%;margin-left:0;justify-content:flex-start;overflow-x:auto}","  .fpcb-field .fpcb-select{min-width:0;width:100%}","  .fpcb-toolbar{align-items:stretch}","  .fpcb-form-grid{grid-template-columns:repeat(2,minmax(0,1fr))}","  .fpcb-foot-legend{display:none}","  .fpcb-legend{width:172px}","  .fpcb-stat-grid{grid-template-columns:repeat(2,minmax(0,1fr))}","}","@media (prefers-reduced-motion:reduce){","  .fpcb-root *,.fpcb-root *::before,.fpcb-root *::after{animation-duration:.001ms !important;animation-iteration-count:1 !important;transition-duration:.001ms !important}","}",".fpcb-head{flex-direction:row;align-items:center;gap:12px;padding:12px 16px;flex-shrink:0}",".fpcb-emblem{display:flex;align-items:center;justify-content:center;width:34px;height:34px;flex:0 0 auto;border:1px solid var(--line);border-radius: 10px;background:var(--surface-muted);color:var(--accent)}",".fpcb-head-main{display:flex;flex-direction:column;gap:4px;min-width:0;flex:1 1 auto}",".fpcb-title-row{display:flex;align-items:center;gap:8px;min-width:0}",".fpcb-name{margin:0;font-size: 16px;font-weight:600;line-height:1.25;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",".fpcb-file-chip{display:inline-flex;align-items:center;height:19px;padding:0 7px;border-radius: 8px;background:var(--surface-muted);border:1px solid var(--line);color:var(--ink-3);font-family:var(--font-mono);font-size: 12px;white-space:nowrap}",".fpcb-tag{display:inline-flex;align-items:center;height:18px;padding:0 7px;border-radius: 999px;background:var(--accent-soft);color:var(--accent-text);font-size: 12px;font-weight:500;white-space:nowrap}",".fpcb-tag.is-mock{background:var(--amber-soft);color:var(--amber-strong)}",".fpcb-head-meta{display:flex;align-items:center;gap:2px;flex-wrap:wrap;color:var(--ink-3);font-size: 12px;min-height:15px}",".fpcb-head-meta-item{display:inline-flex;align-items:center;gap:5px;white-space:nowrap}",".fpcb-head-meta-item.is-muted{color:var(--ink-4)}",".fpcb-head-meta-sep{display:inline-block;width:1px;height:10px;margin:0 7px;background:var(--line-strong)}",".fpcb-head-side{display:flex;align-items:center;gap:8px;flex:0 0 auto;margin-left:auto}",".fpcb-status{display:inline-flex;align-items:center;gap:6px;height:24px;padding:0 9px;border-radius: 999px;border:1px solid var(--line);background:var(--surface-muted);color:var(--ink-2);font-size: 12px;white-space:nowrap}",".fpcb-status-dot{width:6px;height:6px;border-radius:50%;background:var(--ink-4)}",".fpcb-status.is-ok{background:var(--success-soft);border-color:color-mix(in srgb,var(--success) 24%,var(--line));color:var(--success)}",".fpcb-status.is-ok .fpcb-status-dot{background:var(--success)}",".fpcb-status.is-warn{background:var(--amber-soft);border-color:color-mix(in srgb,var(--amber) 26%,var(--line));color:var(--amber-strong)}",".fpcb-status.is-warn .fpcb-status-dot{background:var(--amber)}",".fpcb-status.is-error{background:var(--danger-soft);border-color:color-mix(in srgb,var(--danger) 26%,var(--line));color:var(--danger)}",".fpcb-status.is-error .fpcb-status-dot{background:var(--danger)}",".fpcb-icon-btn{display:inline-flex;align-items:center;justify-content:center;width:26px;height:26px;border:1px solid var(--line);border-radius:var(--r-sm);background:var(--surface);color:var(--ink-3);cursor:pointer}",".fpcb-icon-btn:hover{background:var(--hover);color:var(--ink)}",".fpcb-icon-btn:disabled{opacity:.5;cursor:default}",".fpcb-icon-btn:focus-visible{outline:none;box-shadow:0 0 0 2px color-mix(in srgb,var(--accent) 40%,transparent)}",".fpcb-tabs{display:flex;align-items:center;gap:2px;padding:0 16px;border-bottom:1px solid var(--line);background:var(--surface);flex-shrink:0;min-width:0}",".fpcb-tabs-rail{display:flex;align-items:center;gap:2px;flex:1 1 auto;min-width:0;overflow-x:auto;scrollbar-width:none;-ms-overflow-style:none;-webkit-mask-image:linear-gradient(to right,transparent 0,#000 20px,#000 calc(100% - 20px),transparent 100%);mask-image:linear-gradient(to right,transparent 0,#000 20px,#000 calc(100% - 20px),transparent 100%)}",".fpcb-tabs-rail::-webkit-scrollbar{display:none}",".fpcb-tab{display:inline-flex;align-items:center;gap:6px;height:36px;padding:0 10px;border:0;border-bottom:2px solid transparent;background:transparent;color:var(--ink-3);font-family:inherit;font-size: 12px;cursor:pointer;white-space:nowrap}",".fpcb-tab:hover{color:var(--ink)}",".fpcb-tab.is-on{color:var(--accent-text);border-bottom-color:var(--accent);font-weight:500}",".fpcb-tab:focus-visible{outline:none;box-shadow:inset 0 0 0 2px color-mix(in srgb,var(--accent) 40%,transparent)}",".fpcb-count{display:inline-flex;align-items:center;justify-content:center;min-width:16px;height:16px;padding:0 4px;border-radius: 999px;background:var(--surface-muted);border:1px solid var(--line);color:var(--ink-4);font-size: 12px;font-weight:500}",".fpcb-tab.is-on .fpcb-count{background:var(--accent-soft);border-color:transparent;color:var(--accent-text)}",".fpcb-tabs-hint{margin-left:12px;flex-shrink:0;color:var(--ink-4);font-size: 12px;white-space:nowrap}",".fpcb-stage{position:relative;display:flex;flex-direction:column;min-width:0;min-height:0;flex:1 1 auto;overflow:hidden;background:var(--surface-muted)}",".fpcb-report{flex:1 1 auto;min-height:0;overflow-y:auto;background:var(--surface-muted)}",".fpcb-report-inner{max-width:1080px;margin:0 auto;padding:16px 20px 32px;display:flex;flex-direction:column;gap:14px}",".fpcb-report-inner--wide{max-width:100%}","@container (max-width:900px){.fpcb-tabs-hint{display:none}}","@container (max-width:720px){.fpcb-head{gap:10px;padding:10px 12px}.fpcb-emblem{display:none}.fpcb-file-chip{display:none}.fpcb-head-side .fpcb-status{display:none}}",".fpcb-3d{position:relative;display:flex;flex-direction:column;flex:1 1 auto;min-height:0;background:#10151c;color:#cfd8e6}",".fpcb-3d-stage{flex:1 1 auto;min-height:0;position:relative}",".fpcb-3d-stage canvas{display:block;width:100%;height:100%}",".fpcb-3d-tools{position:absolute;top:10px;right:10px;display:flex;align-items:center;gap:2px;padding:2px;border:1px solid rgba(148,170,200,.3);border-radius:var(--r-sm);background:rgba(14,20,28,.92)}",".fpcb-3d-tool{height:26px;padding:0 9px;border:0;border-radius:var(--r-xs);background:transparent;color:#8294ad;font-family:inherit;font-size: 12px;cursor:pointer}",".fpcb-3d-tool:hover{background:rgba(148,170,200,.16);color:#e6edf7}",".fpcb-3d-tool.is-on{background:rgba(111,155,255,.22);color:#dbe7ff}",".fpcb-3d-sep{width:1px;height:14px;margin:0 4px;background:rgba(148,170,200,.28)}",".fpcb-3d-tool:focus-visible{outline:none;box-shadow:0 0 0 2px #6f9bff}",".fpcb-3d-foot{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-shrink:0;height:30px;padding:0 12px;border-top:1px solid rgba(148,170,200,.18);background:rgba(12,18,26,.92);color:#8294ad;font-size: 12px}",".fpcb-3d-legend{display:inline-flex;align-items:center;gap:10px;white-space:nowrap}",".fpcb-3d-legend i{display:inline-block;width:8px;height:8px;margin-right:4px;border-radius: 2px}",".fpcb-3d-legend i.is-board{background:#0f3a2c}",".fpcb-3d-legend i.is-top{background:#d4a531}",".fpcb-3d-legend i.is-bottom{background:#4d7fc4}",".fpcb-3d-legend i.is-part{background:#2b3442}",".fpcb-3d--error{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;height:100%;color:#8294ad}",".fpcb-sim{display:flex;flex-direction:column;gap:10px;padding:10px 2px 2px;min-height:0;height:100%;box-sizing:border-box}",".fpcb-sim-bar{display:flex;align-items:center;gap:10px;flex-wrap:wrap}",".fpcb-sim-analysis{display:inline-flex;align-items:center;padding:2px;border:1px solid var(--line);border-radius:var(--r-sm);background:var(--surface-muted)}",".fpcb-sim-tab{height:26px;padding:0 10px;border:0;border-radius: 4px;background:transparent;color:var(--ink-3);font-family:inherit;font-size: 12px;cursor:pointer}",".fpcb-sim-tab:hover{color:var(--ink);background:var(--hover)}",".fpcb-sim-tab.is-on{background:var(--surface);color:var(--ink);font-weight:600;box-shadow:0 1px 2px rgba(15,23,42,.08)}",".fpcb-sim-engine{margin-left:auto;color:var(--ink-3);font-size: 12px;font-family:var(--font-mono);min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",".fpcb-sim-body{display:grid;grid-template-columns:minmax(280px,340px) minmax(0,1fr);gap:12px;min-height:0;flex:1 1 auto;align-items:start}",".fpcb-sim-controls{display:flex;flex-direction:column;gap:10px;padding:12px;border:1px solid var(--line);border-radius:var(--r-md);background:var(--surface);min-width:0}",".fpcb-sim-plot{display:flex;flex-direction:column;gap:8px;padding:12px;border:1px solid var(--line);border-radius:var(--r-md);background:var(--surface);min-width:0;min-height:280px}",".fpcb-sim-group{display:flex;flex-direction:column;gap:8px;padding-top:8px;border-top:1px solid var(--line)}",".fpcb-sim-group:first-child{padding-top:0;border-top:0}",".fpcb-sim-group-head{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size: 12px;font-weight:600;color:var(--ink-2)}",".fpcb-sim-source{display:flex;flex-direction:column;gap:6px;padding:8px;border:1px solid var(--line);border-radius:var(--r-sm);background:var(--surface-muted)}",".fpcb-sim-source-row{display:flex;align-items:center;gap:6px;flex-wrap:wrap}",".fpcb-sim-source-row .fpcb-input{flex:1 1 96px;min-width:0;height:28px;font-size: 12px}",".fpcb-sim-source-row .fpcb-select{flex:0 1 110px;height:28px;font-size: 12px}",".fpcb-sim-field{display:flex;align-items:center;gap:5px;font-size: 12px;color:var(--ink-3);flex:1 1 100px;min-width:0}",".fpcb-sim-field .fpcb-input{height:26px;font-size: 12px;flex:1 1 auto;min-width:0}",".fpcb-sim-field>span{white-space:nowrap}",".fpcb-sim-note{margin:0;color:var(--ink-3);font-size: 12px;line-height:1.55;word-break:break-word}",".fpcb-sim-error{padding:9px 11px;border:1px solid color-mix(in srgb,var(--danger) 34%,var(--line));border-radius:var(--r-sm);background:color-mix(in srgb,var(--danger) 7%,var(--surface));color:var(--danger);font-size: 12px;line-height:1.55;white-space:pre-wrap;word-break:break-word}",".fpcb-sim-empty{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;min-height:200px;padding:18px;color:var(--ink-3);font-size: 12px;text-align:center}",".fpcb-sim-empty p{margin:0}",".fpcb-sim-plot-head{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size: 12px;color:var(--ink-3)}",".fpcb-sim-plot-engine{font-family:var(--font-mono);font-size: 12px;color:var(--ink-4)}",".fpcb-sim-wave{width:100%;min-height:220px}",".fpcb-sim-wave svg{display:block;width:100%;height:auto}",".fpcb-sim-tick{fill:var(--ink-4);font-size: 12px;font-family:var(--font-mono)}",".fpcb-sim-axis{fill:var(--ink-3);font-size: 12px}",".fpcb-sim-legend{display:flex;align-items:center;gap:5px;flex-wrap:wrap;max-height:96px;overflow:auto}",".fpcb-sim-legend-item{display:inline-flex;align-items:center;gap:5px;height:24px;padding:0 8px;border:1px solid var(--line);border-radius: 999px;background:var(--surface);color:var(--ink-3);font-family:var(--font-mono);font-size: 12px;cursor:pointer}",".fpcb-sim-legend-item i{width:7px;height:7px;border-radius:50%;background:var(--ink-4)}",".fpcb-sim-legend-item.is-on{color:var(--ink);border-color:var(--line-strong)}",".fpcb-sim-netlist{border-top:1px solid var(--line);padding-top:8px}",".fpcb-sim-netlist-toggle{display:inline-flex;align-items:center;gap:5px;border:0;background:transparent;color:var(--ink-3);font-family:inherit;font-size: 12px;cursor:pointer;padding:0}",".fpcb-sim-netlist-toggle:hover{color:var(--ink)}",".fpcb-sim-netlist pre{margin:8px 0 0;max-height:240px;overflow:auto;padding:10px;border:1px solid var(--line);border-radius:var(--r-sm);background:var(--surface-muted);color:var(--ink-2);font-family:var(--font-mono);font-size: 12px;line-height:1.55;white-space:pre;tab-size:2}",".fpcb-sim-node-list{display:flex;flex-direction:column;gap:4px;max-height:220px;overflow:auto}",".fpcb-sim-node{display:flex;align-items:baseline;gap:8px;font-size: 12px;color:var(--ink-3);min-width:0}",".fpcb-sim-node code{flex-shrink:0;color:var(--accent);font-family:var(--font-mono);font-size: 12px}",".fpcb-sim-node span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",".fpcb-block{display:flex;flex-direction:column;gap:6px;padding-bottom:10px;border-bottom:1px solid var(--line)}",".fpcb-block:last-child{border-bottom:0;padding-bottom:0}",".fpcb-block-title{margin:0;font-size: 12px;font-weight:600;color:var(--ink-2)}",".fpcb-list{margin:0;padding-left:16px;color:var(--ink-3);font-size: 12px;line-height:1.6}",".fpcb-sim-plot-tools{display:inline-flex;align-items:center;gap:6px;flex-wrap:wrap;justify-content:flex-end}",".fpcb-sim-model{display:flex;flex-direction:column;gap:5px;padding:7px 8px;border:1px solid var(--line);border-radius:var(--r-sm);background:var(--surface-muted)}",".fpcb-sim-model-head{display:flex;align-items:center;justify-content:space-between;gap:6px}",".fpcb-sim-model-head code{font-family:var(--font-mono);font-size: 12px;color:var(--ink);word-break:break-all}",".fpcb-sim-model-subckts{display:flex;flex-wrap:wrap;gap:4px}",".fpcb-sim-chip{display:inline-flex;align-items:center;height:20px;padding:0 6px;border:1px solid var(--line);border-radius: 999px;background:var(--surface);color:var(--ink-2);font-family:var(--font-mono);font-size: 12px}",".fpcb-sim-bind{display:flex;flex-direction:column;gap:5px}",".fpcb-sim-bind-head{font-size: 12px;color:var(--ink-2);font-weight:600}",".fpcb-sim-bind-row{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size: 12px;color:var(--ink-3)}",".fpcb-sim-bind-row>span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",".fpcb-sim-bind-row .fpcb-select{flex:0 1 150px;height:26px;font-size: 12px;min-width:0}",".fpcb-sim-cursor{display:flex;align-items:center;gap:10px;min-height:22px;padding:0 2px;color:var(--ink-3);font-family:var(--font-mono);font-size: 12px;flex-wrap:wrap}",".fpcb-sim-cursor.is-empty{color:var(--ink-4);font-family:var(--font-sans)}",".fpcb-sim-cursor-x{color:var(--ink-2)}",".fpcb-sim-cursor-item{display:inline-flex;align-items:center;gap:4px}",".fpcb-sim-cursor-item i{width:6px;height:6px;border-radius:50%}","@container (max-width: 1024px){.fpcb-sim-body{grid-template-columns:minmax(250px,300px) minmax(0,1fr)}.fpcb-sim-controls,.fpcb-sim-plot{padding:10px}}","@container (max-width: 880px){.fpcb-sim-body{grid-template-columns:1fr}.fpcb-sim-plot{min-height:280px}.fpcb-sim-controls{order:2}.fpcb-sim-plot{order:1}.fpcb-sim-engine{white-space:normal;text-align:right}}","@container (max-width: 640px){.fpcb-sim{padding:6px 0 2px}.fpcb-sim-bar{gap:6px}.fpcb-sim-engine{display:none}.fpcb-sim-body{gap:8px}.fpcb-sim-analysis{flex-wrap:wrap}.fpcb-sim-source-row .fpcb-input,.fpcb-sim-source-row .fpcb-select{flex-basis:100%}.fpcb-sim-field{flex-basis:100%}.fpcb-sim-legend{max-height:none}.fpcb-sim-bind-row{flex-wrap:wrap}.fpcb-sim-bind-row .fpcb-select{flex-basis:100%}.fpcb-sim-cursor{font-size: 12px}.fpcb-report-inner{padding:10px 10px 24px}}"].join(`
`);var _f=Tt("react/jsx-runtime"),wv="planb-pcb",bf="planb-pcb-style";function Ev(i){let e=()=>{if(typeof document>"u"||!document.head)return()=>{};let t=document.getElementById(bf);return t||(t=document.createElement("style"),t.id=bf,t.setAttribute("data-plugin",wv),t.textContent=xf,document.head.appendChild(t)),()=>{try{t&&t.parentNode&&t.parentNode.removeChild(t)}catch{}}};if(i&&typeof i.effect=="function")try{return i.effect(e,"pcb-style"),null}catch{return e()}return e()}function vf(i){let e=[],t=Ev(i);typeof t=="function"&&e.push(t);let n=i&&i.preview;if(n&&typeof n.register=="function"&&e.push(n.register({id:"pcb-workbench",title:"PCB 工程",kinds:["pcb"],order:10,render:(s,r)=>(0,_f.jsx)(sh,{document:s,context:r})})),i&&i.logger&&typeof i.logger.info=="function")try{i.logger.info("PCB 工程预览已注册：点击 .kicad_* / .eprj3 打开工作台")}catch{}return()=>{for(let s of e)try{typeof s=="function"&&s()}catch{}}}var Av={apply:vf};return Lf(Tv);})();

    return __PCB_ENTRY
  },
})
