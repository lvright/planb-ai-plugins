// planb-hardware-mold —— 浏览器半部（由 client/client.jsx 构建，请勿直接编辑）。
// 构建：node plugins/planb/planb-hardware-mold/scripts/build-client.mjs
// 宿主协议：window.__ModuleLoader__.load({ id, factory(require) { return { apply } } });
window.__ModuleLoader__.load({
  id: 'planb-hardware-mold',
  factory: (require) => {
var __HMOLD_ENTRY=(()=>{var Co=Object.defineProperty;var pu=Object.getOwnPropertyDescriptor;var mu=Object.getOwnPropertyNames;var gu=Object.prototype.hasOwnProperty;var $e=(i=>typeof require<"u"?require:typeof Proxy<"u"?new Proxy(i,{get:(t,e)=>(typeof require<"u"?require:t)[e]}):i)(function(i){if(typeof require<"u")return require.apply(this,arguments);throw Error('Dynamic require of "'+i+'" is not supported')});var xu=(i,t)=>{for(var e in t)Co(i,e,{get:t[e],enumerable:!0})},_u=(i,t,e,n)=>{if(t&&typeof t=="object"||typeof t=="function")for(let s of mu(t))!gu.call(i,s)&&s!==e&&Co(i,s,{get:()=>t[s],enumerable:!(n=pu(t,s))||n.enumerable});return i};var vu=i=>_u(Co({},"__esModule",{value:!0}),i);var k_={};xu(k_,{HardwareMoldPreview:()=>oc,apply:()=>ou,default:()=>B_});var BM=$e("react");var dr=$e("react");var vc="planb-hardware-mold/scene/v1",xr={plate:"模板",punch:"冲头",die:"凹模",guide:"导向",spring:"弹簧",fastener:"紧固件",strip:"条料",other:"其他"},yc={plate:"#7f8c9b",punch:"#c08a4a",die:"#5a7d8c",guide:"#9aa6b2",spring:"#a9b4bf",fastener:"#7d8794",strip:"#d9a441",other:"#8d7cc0"},yu={"upper-shoe":"上模座","lower-shoe":"下模座","upper-backing":"上垫板","lower-backing":"下垫板","punch-holder":"凸模固定板","die-holder":"凹模固定板","die-insert":"凹模镶块","die-plate":"凹模板","backing-plate":"垫板",stripper:"卸料板","punch-retainer":"凸模固定板","blank-holder":"压边圈",ejector:"顶件块","draw-punch":"拉深凸模",punch:"冲头",die:"凹模","guide-post":"导柱","guide-bushing":"导套",spring:"弹簧",screw:"螺钉","dowel-pin":"圆柱销",dowel:"圆柱销","stripper-bolt":"卸料螺钉","ejector-pin":"顶杆",fastener:"紧固件","limit-block":"限位柱",product:"产品",strip:"条料",plate:"模板",other:"其他"},bu={"upper-shoe":"#3f6d9c","lower-shoe":"#6a8ea6","upper-backing":"#4e7a8a","lower-backing":"#7aa0ad","punch-holder":"#6b6fa8","die-holder":"#8a7fa3","die-insert":"#4f8a84","die-plate":"#4f7f8a","backing-plate":"#5c7f8f",stripper:"#7f9a86","punch-retainer":"#6b6fa8","blank-holder":"#c08d4e",ejector:"#a67c52","draw-punch":"#c2703d",punch:"#d19a45",die:"#4f7f8a","guide-post":"#8e9aa8","guide-bushing":"#b8c2cc",spring:"#8aa06b",screw:"#7d8794","dowel-pin":"#9aa5b1",fastener:"#7d8794","limit-block":"#8b8f96",product:"#d9a441",strip:"#d9a441",plate:"#7f8c9b",other:"#8d7cc0"},wc=["upper-shoe","upper-backing","punch-holder","draw-punch","blank-holder"],Mu=[["product",["product-ghost","product","产品","ghost"]],["strip",["strip","条料","带料","工序件"]],["draw-punch",["punch-draw","拉深凸模","draw-punch"]],["ejector",["ejector","顶件块","顶件","推件块"]],["spring",["spring","弹簧"]],["blank-holder",["blank-holder","blankholder","压边圈","压边"]],["die-insert",["die-insert","die insert","凹模镶块","镶块"]],["die-holder",["die-holder","凹模固定板"]],["die-plate",["die-plate","die plate","凹模板"]],["backing-plate",["backing-plate","backing plate"]],["stripper",["stripper","卸料板","退料板"]],["upper-backing",["upper-backing","上垫板"]],["lower-backing",["lower-backing","下垫板"]],["punch-holder",["punch-holder","punchretainer","punch-retainer","retainer","凸模固定板","冲头固定板","上固定板","固定板"]],["upper-shoe",["upper-shoe","upper shoe","上模座"]],["lower-shoe",["lower-shoe","lower shoe","下模座"]],["guide-post",["guide-post","导柱"]],["guide-bushing",["guide-bushing","导套"]],["dowel-pin",["dowel","销"]],["screw",["screw","螺钉","螺栓"]],["limit-block",["limit-block","限位块","限位柱"]],["die",["die","凹模"]],["punch",["punch","冲头","凸模","切断","落料","修边","冲孔"]]],Su={strip:"product",plate:"plate",punch:"punch",die:"die",guide:"guide",spring:"spring",fastener:"fastener",other:"other"};function wu(i){let t=i&&typeof i=="object"?i:{},e=typeof t.role=="string"?t.role.trim().toLowerCase():"";if(/^[a-z][a-z0-9-]{1,31}$/.test(e))return e;let n=(String(t.id||"")+" "+String(t.name||"")).toLowerCase();for(let[s,r]of Mu)for(let a of r)if(n.includes(a))return s;return Su[String(t.category||"other")]||"other"}function Ro(i){return yu[String(i||"")]||xr[String(i||"")]||"零件"}function Tu(i){return bu[String(i||"")]||""}function bs(i){return!i||typeof i!="object"?!1:i.role==="product"||i.role==="strip"||i.category==="strip"}var pr=["strip","plate","die","punch","guide","spring","fastener","other"],Tc=["high","medium","low"],Eu={high:"高",medium:"中",low:"低"},ys={suitable:{label:"常规适合",short:"工艺可行",tone:"ok"},conditional:{label:"有条件通过",short:"有条件可行",tone:"warn"},"not-recommended":{label:"不建议开模",short:"不建议开模",tone:"bad"}},_r={machining:"加工级",schematic:"示意级"},vr={circle:"圆孔",rect:"矩形开口",slot:"长槽开口","rounded-rect":"圆角矩形开口",polygon:"异形开口"},Au={"bent-flat-pattern":"弯曲展开（中面展开）","flat-view":"平板视图"},Ec={hole:"圆孔冲头",profile:"异形冲头",blank:"落料凸模","cut-off":"切断凸模",bend:"折弯凸模",insert:"凹模镶块"},Ac=["self-made","punch","purchased","other"],Mi={"self-made":"自制件",punch:"冲头",purchased:"外购件",other:"其他"},mr=["设计","备料","下料","粗加工","加工","热处理","精加工","表面处理","电火花","装配","试模","检验","验收"],gr={plate:"self-made",plates:"self-made","self-made":"self-made",selfmade:"self-made",self_made:"self-made",die:"self-made",dies:"self-made",insert:"self-made","die-insert":"self-made",punch:"punch",punches:"punch",standard:"purchased","standard-part":"purchased","standard-parts":"purchased",standardparts:"purchased",purchased:"purchased",purchase:"purchased",bought:"purchased",outsource:"purchased",guide:"purchased",spring:"purchased",fastener:"purchased",自制件:"self-made",自制:"self-made",冲头:"punch",凸模:"punch",外购件:"purchased",外购:"purchased",标准件:"purchased"},Mn=class extends Error{constructor(t,e="",n="invalid"){super(t),this.name="HardwareSceneError",this.hint=e,this.code=n}};function H(i,t=0){let e=Number(i);return Number.isFinite(e)?e:t}function Cu(i,t,e){return i<t?t:i>e?e:i}function re(i){return Array.isArray(i)?i:[]}function Ut(i){return i&&typeof i=="object"&&!Array.isArray(i)?i:{}}function U(i,t=""){return typeof i=="string"&&i.trim()?i.trim():t}function gn(i){return re(i).map(t=>typeof t=="string"?t.trim():"").filter(t=>t!=="")}function It(i,t=2){let e=10**t;return Math.round(H(i)*e)/e}function jt(i){if(typeof i!="number"&&typeof i!="string")return null;let t=Number(i);return Number.isFinite(t)?t:null}function Ru(i){let t=U(i);return/^#[0-9a-fA-F]{3}$|^#[0-9a-fA-F]{6}$/.test(t)?t.toLowerCase():""}function Po(i){let t=typeof i=="string"?i.trim():"";if(!t)return new Uint8Array(0);if(typeof atob=="function"){let n=atob(t),s=new Uint8Array(n.length);for(let r=0;r<n.length;r+=1)s[r]=n.charCodeAt(r);return s}let e=globalThis.Buffer;if(e){let n=e.from(t,"base64");return new Uint8Array(n.buffer,n.byteOffset,n.byteLength)}throw new Mn("当前环境无法解码网格数据","请在浏览器或 Node 环境中打开方案文件。","decode")}function Pu(i){let t=Po(i),e=Math.floor(t.byteLength/2),n=new Int16Array(e),s=new DataView(t.buffer,t.byteOffset,t.byteLength);for(let r=0;r<e;r+=1)n[r]=s.getInt16(r*2,!0);return n}function Nu(i){let t=Po(i),e=Math.floor(t.byteLength/2),n=new Uint16Array(e),s=new DataView(t.buffer,t.byteOffset,t.byteLength);for(let r=0;r<e;r+=1)n[r]=s.getUint16(r*2,!0);return n}function Iu(i){let t=Po(i),e=Math.floor(t.byteLength/4),n=new Uint32Array(e),s=new DataView(t.buffer,t.byteOffset,t.byteLength);for(let r=0;r<e;r+=1)n[r]=s.getUint32(r*4,!0);return n}function Lu(i){let t=Ut(i&&i.mesh);if(!t.positions)return{ok:!1,reason:"网格缺少顶点数据"};let e=H(t.scale,0);if(!(e>0))return{ok:!1,reason:"网格缩放比例无效"};try{let n=Pu(t.positions);if(n.length<9||n.length%3!==0)return{ok:!1,reason:"顶点数量不合法"};let s=n.length/3,r=new Float32Array(n.length);for(let c=0;c<n.length;c+=1)r[c]=n[c]/e;let a=t.wide?Iu(t.indices):Nu(t.indices);if(a.length<3)return{ok:!1,reason:"三角面索引缺失"};let o=new Uint32Array(a.length),l=0;for(let c=0;c+2<a.length;c+=3){let d=a[c],p=a[c+1],h=a[c+2];d>=s||p>=s||h>=s||(o[l]=d,o[l+1]=p,o[l+2]=h,l+=3)}return l===0?{ok:!1,reason:"三角面索引全部越界"}:{ok:!0,positions:r,indices:o.subarray(0,l),vertexCount:s}}catch(n){return{ok:!1,reason:n instanceof Error?n.message:String(n)}}}function Du(i,t){let e=Ut(i),n=U(e.category,"plate"),s=Lu(e),r=Ut(e.explode),a=Object.prototype.hasOwnProperty.call(xr,n),o=wu(e),l=["fixed","upper","stripper","spring"].includes(String(e.motionGroup))?String(e.motionGroup):"";return{id:U(e.id,"part-"+(t+1)),name:U(e.name,(a?xr[n]:"零件")+" "+(t+1)),role:o,motionGroup:l,caseRole:Ro(o),category:a?n:"other",color:Tu(o)||Ru(e.color)||yc[n]||yc.other,visible:e.visible!==!1,opacity:Cu(H(e.opacity,1),.05,1),explode:{xMm:H(r.xMm),yMm:H(r.yMm),zMm:H(r.zMm)},positions:s.ok?s.positions:null,indices:s.ok?s.indices:null,vertexCount:s.ok?s.vertexCount:0,triangleCount:s.ok?s.indices.length/3:0,meshError:s.ok?"":s.reason}}function bc(i,t){let e=Ut(i);return{code:U(e.code,"fit-"+(t+1)),title:U(e.title,"工艺可行性注意"),detail:U(e.detail),severity:Tc.includes(U(e.severity))?U(e.severity):"medium"}}function Uu(i){let t=Ut(i),e=U(t.verdict);if(!ys[e])return null;let n=Ut(t.evidence);return{verdict:e,label:ys[e].label,summary:U(t.summary),confidence:U(t.confidence),material:U(t.material),materialDisplay:U(t.materialDisplay,U(t.material)),productType:U(t.productType),productTypeLabel:U(t.productTypeLabel,U(t.productType)),supportedProcess:U(t.supportedProcess),evidence:{thicknessMm:jt(n.thicknessMm),blankAreaCm2:jt(n.blankAreaCm2),holeCount:jt(n.holeCount),openingCount:jt(n.openingCount),minHoleDiameterMm:jt(n.minHoleDiameterMm),minHoleToEdgeMm:jt(n.minHoleToEdgeMm),bendCount:jt(n.bendCount),quantity:jt(n.quantity),precision:U(n.precision),sourceBase:U(n.sourceBase)},checks:re(t.checks).map(s=>{let r=Ut(s);return{code:U(r.code,"check"),level:U(r.level,"ok"),title:U(r.title,"判定项"),detail:U(r.detail)}}).filter(s=>s.title!==""),blockers:re(t.blockers).map(bc).filter(s=>s.title!==""),cautions:re(t.cautions).map(bc).filter(s=>s.title!==""),alternatives:gn(t.alternatives),assumptions:gn(t.assumptions)}}function Mc(i){if(Array.isArray(i))return i.length;let t=jt(i);return t!==null?t:0}function Fu(i,t){let e=Ut(i),n=U(e.shape,"polygon"),s=vr[n]||"开口",r=re(e.pointsMm).map(a=>Array.isArray(a)?a.map(o=>H(o)).slice(0,2):null).filter(a=>Array.isArray(a)&&a.length===2);return{id:U(e.id,"O"+(t+1)),shape:n,shapeLabel:s,name:U(e.name,s),stage:U(e.stage),through:e.through!==!1,diameterMm:H(e.diameterMm),widthMm:H(e.widthMm),heightMm:H(e.heightMm),areaMm2:It(H(e.areaMm2),2),perimeterMm:It(H(e.perimeterMm),2),xMm:H(e.xMm),yMm:H(e.yMm),pointsMm:r,profile:n!=="circle"}}function Ou(i,t,e){let n=Ut(i),s=H(n.lengthMm,H(t.blankLengthMm)),r=H(n.widthMm,H(t.blankWidthMm)),a=s>0&&r>0,o=U(n.mode),l=!U(n.mode)&&a,c=o||(l?e>0?"bent-flat-pattern":"flat-view":"");return{source:U(n.source,l?"design.part":""),mode:c,modeLabel:Au[c]||c||"未标注",developed:a?n.developed===void 0?!0:n.developed===!0:!1,lengthMm:It(s,2),widthMm:It(r,2),thicknessMm:It(H(n.thicknessMm,H(t.thicknessMm)),3),measuredThicknessMm:It(H(n.measuredThicknessMm),3),webWidthMm:It(H(n.webWidthMm),2),flangeBottomMm:It(H(n.flangeBottomMm),2),flangeTopMm:It(H(n.flangeTopMm),2),bendCount:H(n.bendCount,e),note:U(n.note,l?"宿主 scene 未内联 flatPattern，展开尺寸取自 design.part 的展开毛坯字段":""),inferred:l}}function Bu(i,t,e){let n=i.filter(a=>a.shape==="circle").length||(i.length===0?t:0),s=i.length||e||n,r={};for(let a of i)r[a.shape]=(r[a.shape]||0)+1;return{total:s,circle:Math.min(n,s||n),profile:Math.max(0,s-Math.min(n,s||n)),byShape:r}}function ku(i,t){let e=Ut(i),n=Ut(t.part),s=re(e.bboxMm).map(u=>H(u));for(;s.length<3;)s.push(0);let r=jt(e.thicknessMm)!==null?H(e.thicknessMm):H(n.thicknessMm),a=jt(e.flatAreaCm2)!==null?H(e.flatAreaCm2):It(H(n.flatAreaMm2)/100,2),o=Mc(e.bends)||H(n.bendCount),l=Mc(e.holes)||H(n.holeCount),c=re(e.openings).map(Fu),d=c.length||H(e.openingCount,H(n.openingCount)),p=Ou(e.flatPattern||n.flatPattern,n,o),h=Bu(c,l,d);return{bboxMm:[s[0],s[1],r>0?r:s[2]],flatAreaCm2:It(a,2),weightG:H(e.weightG,H(n.weightG)),thicknessMm:r,material:U(e.material,U(n.materialName,U(n.materialId))),holeCount:l,bendCount:o,openings:c,openingCount:h.total,openingPerimeterMm:It(H(e.openingPerimeterMm,H(n.openingPerimeterMm)),2),openingStats:h,flatPattern:p}}function zu(i){let t=Ut(i);return{id:U(t.id),name:U(t.name,"模板"),role:U(t.role),thicknessMm:H(t.thicknessMm),wMm:H(t.wMm),lMm:H(t.lMm),materialId:U(t.materialId),materialName:U(t.materialName,U(t.materialId)),hardnessHRC:U(t.hardnessHRC),weightKg:H(t.weightKg),priceCny:It(H(t.priceCny))}}function Gu(i){let t=Ut(i),e=U(t.kind,"hole"),n=U(t.shape);return{id:U(t.id),name:U(t.name,"冲头"),kind:e,kindLabel:Ec[e]||"冲头",shape:n,shapeLabel:n?vr[n]||n:"",profile:e==="profile",diameterMm:H(t.diameterMm),widthMm:H(t.widthMm),heightMm:H(t.heightMm),areaMm2:It(H(t.areaMm2),2),perimeterMm:It(H(t.perimeterMm),2),pointsMm:re(t.pointsMm).length,lengthMm:H(t.lengthMm),quantity:H(t.quantity,1),materialId:U(t.materialId),materialName:U(t.materialName,U(t.materialId)),hardnessHRC:U(t.hardnessHRC),priceCny:It(H(t.priceCny))}}function Vu(i){let t=Ut(i),e=H(t.quantity,H(t.qty,1)),n=jt(t.unitPriceCny),s=jt(t.priceCny)!==null?H(t.priceCny):It(e*(n!==null?n:0));return{id:U(t.id),category:U(t.category,"other"),name:U(t.name,"标准件"),spec:U(t.spec),standard:U(t.standard),material:U(t.material,U(t.materialId)),quantity:e,unit:U(t.unit,"件"),unitPriceCny:It(n!==null?n:e>0?s/e:0),priceCny:It(s)}}function Hu(i){let t=Ut(i),e=Ut(t.part),n=Ut(t.dieType),s=Ut(t.processPlan),r=Ut(t.strip),a=Ut(t.clearance),o=Ut(t.force),l=Ut(t.dieBase),c=Ut(t.press),d=Ut(t.summary),p=gn(t.keySpecs),h=gn(d.keySpecs),u=re(s.operations).map((g,v)=>{let m=Ut(g);return{seq:H(m.seq,v+1),id:U(m.id,"operation-"+(v+1)),name:U(m.name,"工序 "+(v+1)),station:H(m.station,1),note:U(m.note)}});return{part:{name:U(e.name),materialId:U(e.materialId),materialName:U(e.materialName,U(e.materialId)),thicknessMm:H(e.thicknessMm),blankLengthMm:H(e.blankLengthMm),blankWidthMm:H(e.blankWidthMm),flatAreaMm2:H(e.flatAreaMm2),weightG:H(e.weightG),holeCount:H(e.holeCount),openingCount:H(e.openingCount),bendCount:H(e.bendCount),flatPerimeterMm:H(e.flatPerimeterMm),openingPerimeterMm:H(e.openingPerimeterMm),features:Ut(e.features),outline:re(e.outline).length},dieType:{id:U(n.id),name:U(n.name,"模具类型待定"),reason:U(n.reason),stationCount:H(n.stationCount)},processPlan:{operations:u,stationCount:H(s.stationCount,u.length>0?Math.max(...u.map(g=>g.station)):1)},strip:{mode:U(r.mode,"none"),widthMm:H(r.widthMm),pitchMm:H(r.pitchMm),bridgeMm:H(r.bridgeMm),edgeMm:H(r.edgeMm),rowCount:H(r.rowCount,1),utilizationPct:H(r.utilizationPct),materialWeightPer1000Kg:H(r.materialWeightPer1000Kg),coilWidthMm:H(r.coilWidthMm),stages:re(r.stages)},clearance:{punchingMm:H(a.punchingMm),bendingMm:H(a.bendingMm),factorPct:H(a.factorPct),basis:U(a.basis)},force:{shearingKn:H(o.shearingKn),strippingKn:H(o.strippingKn),bendingKn:H(o.bendingKn),totalKn:H(o.totalKn),pressTonnageT:H(o.pressTonnageT),pressSeriesT:H(o.pressSeriesT),safetyFactor:H(o.safetyFactor)},dieBase:{seriesId:U(l.seriesId),seriesName:U(l.seriesName,"模架"),brand:U(l.brand),code:U(l.code),wMm:H(l.wMm),lMm:H(l.lMm),hMm:H(l.closingHeightMm,H(l.hMm)),upperShoeMm:H(l.upperShoeMm),lowerShoeMm:H(l.lowerShoeMm),guidePostDiaMm:H(l.guidePostDiaMm),guidePostCount:H(l.guidePostCount),material:U(l.material),weightKg:H(l.weightKg),priceCny:It(H(l.priceCny))},plates:re(t.plates).map(zu),punches:re(t.punches).map(Gu),bends:re(t.bends).map((g,v)=>{let m=Ut(g);return{id:U(m.id,"B"+(v+1)),angleDeg:H(m.angleDeg),radiusMm:H(m.radiusMm),lengthMm:H(m.lengthMm),direction:U(m.direction),note:U(m.note)}}),standardParts:re(t.standardParts).map(Vu),press:{tonnageT:H(c.tonnageT),model:U(c.model),shutHeightMm:H(c.shutHeightMm),strokeMm:H(c.strokeMm),tableWMm:H(c.tableWMm),tableLMm:H(c.tableLMm)},keySpecs:p.length>0?p:h,summary:{oneLiner:U(d.oneLiner)},assumptions:gn(t.assumptions),warnings:gn(t.warnings)}}function Wu(i,t=""){let e=[i.group,i.bomGroup,i.kind,i.source,i.type,i.category,i.partType];for(let n of e){let s=U(n).toLowerCase();if(s){if(gr[s])return gr[s];if(gr[U(n)])return gr[U(n)]}}return t||"other"}function Xu(i,t,e=""){let n=Ut(i),s=H(n.qty,H(n.quantity,1)),r=It(H(n.unitPriceCny,H(n.unitPrice))),a=jt(n.amountCny),o=jt(n.priceCny),l=It(a!==null?a:o!==null?o:s*r),c=r>0?r:s>0?It(l/s):0;return{no:H(n.no,t+1),id:U(n.id,U(n.punchId,U(n.partId,""))),group:Wu(n,e),name:U(n.name,U(n.item,"明细 "+(t+1))),spec:U(n.spec,U(n.specification)),standard:U(n.standard,U(n.standardCode)),material:U(n.material,U(n.materialName,U(n.materialId))),qty:s,unit:U(n.unit,"件"),unitPriceCny:c,amountCny:l,note:U(n.note),kind:U(n.kind,U(n.punchKind,"")),shape:U(n.shape,""),profile:n.profile===!0,kindLabel:"",shapeLabel:""}}function qu(i){let t=[i.wMm,i.lMm,i.thicknessMm].filter(e=>e>0);return t.length>0?t.join(" × ")+" mm":""}function Yu(i){let t=[];return i.diameterMm>0&&t.push("Φ"+Pt(i.diameterMm,1)),i.lengthMm>0&&t.push("× "+Pt(i.lengthMm,0)+" mm"),t.join(" ")}function Zu(i){let t=[];for(let e of i.plates)t.push({group:"self-made",name:e.name,spec:qu(e),standard:"自制",material:e.materialName,qty:1,unit:"件",unitPriceCny:e.priceCny,amountCny:e.priceCny,note:e.role?"工作板 "+e.hardnessHRC:""});for(let e of i.punches){let n=e.quantity>0?e.quantity:1;t.push({group:"punch",name:e.name,spec:Yu(e),standard:"自制",material:e.hardnessHRC?e.materialName+" "+e.hardnessHRC:e.materialName,qty:n,unit:"件",unitPriceCny:n>0?It(e.priceCny/n):e.priceCny,amountCny:e.priceCny,note:e.kind,kind:e.kind,shape:e.shape,widthMm:e.widthMm,heightMm:e.heightMm})}for(let e of i.standardParts)t.push({group:"purchased",name:e.name,spec:e.spec,standard:e.standard,material:e.material,qty:e.quantity>0?e.quantity:1,unit:e.unit,unitPriceCny:e.unitPriceCny,amountCny:e.priceCny,note:e.category});return t}function Ku(i,t){let e=re(i),n=e.length>0?e:Zu(t),s=new Map;for(let r of t.punches)r.id&&s.set(r.id,r);return n.map((r,a)=>{let o=Xu(r,a);if(o.group!=="punch")return o;let l=s.get(o.id)||t.punches.find(g=>g.name===o.name)||null,c=l?l.kind:o.kind||(/异形/.test(o.name)?"profile":"hole"),d=l?l.shape:o.shape,p=l?l.widthMm:H(r.widthMm),h=l?l.heightMm:H(r.heightMm),u=c==="profile"||/异形/.test(o.name)||/异形/.test(o.note);return u&&o.spec===""&&p>0&&h>0&&(o.spec=(vr[d]||"异形开口")+" "+Pt(p,1)+"×"+Pt(h,1)+" mm"),{...o,kind:c,shape:d,profile:u,kindLabel:Ec[c]||"冲头",shapeLabel:d?vr[d]||d:""}}).filter(r=>r.name!=="")}function Ju(i){return re(i).map((t,e)=>{let n=Ut(t);return{id:U(n.id,"sheet-"+(e+1)),title:U(n.title,"图纸 "+(e+1)),sheetSize:U(n.sheetSize),widthMm:H(n.widthMm),heightMm:H(n.heightMm),svg:typeof n.svg=="string"?n.svg:""}}).filter(t=>t.id!=="")}function $u(i){return re(i).map((t,e)=>{let n=Ut(t),s=U(n.severity,"medium");return{severity:Tc.includes(s)?s:"medium",code:U(n.code,U(n.id,"risk-"+(e+1))),title:U(n.title,U(n.name,"未命名风险")),detail:U(n.detail,U(n.description)),suggestion:U(n.suggestion,U(n.recommendation))}}).filter(t=>t.title!=="")}function ju(i,t){let e=Ut(i),n=H(e.setupHours),s=H(e.runHours),r=jt(e.hours),a=r!==null?r:n+s,o=H(e.rateCnyPerHour),l=jt(e.amountCny);return{seq:H(e.seq,t+1),stage:U(e.stage,U(e.group,"加工")),id:U(e.id,"op-"+(t+1)),name:U(e.name,U(e.operation,U(e.title,"工序 "+(t+1)))),workshop:U(e.workshop,U(e.equipment,"")),hours:It(a,1),setupHours:n,runHours:s,rateCnyPerHour:It(o),amountCny:It(l!==null?l:a*o),note:U(e.note)}}function Qu(i,t){let e=re(i);return e.length>0?e.map((n,s)=>ju(n,s)).sort((n,s)=>n.seq-s.seq):t.processPlan.operations.map(n=>({seq:n.seq,stage:"加工",id:n.id,name:n.name,workshop:"",hours:0,setupHours:0,runHours:0,rateCnyPerHour:0,amountCny:0,note:n.note}))}var tf=[{id:"direct",label:"直接成本",field:"directCostCny"},{id:"design",label:"设计",field:"designCny"},{id:"material",label:"材料",field:"materialCny"},{id:"standard-parts",label:"标准件",field:"standardPartsCny"},{id:"machining",label:"加工",field:"machiningCny"},{id:"heat-treatment",label:"热处理",field:"heatTreatmentCny"},{id:"tryout",label:"试模",field:"tryoutCny"},{id:"management",label:"管理费",field:"managementCny"},{id:"risk-reserve",label:"风险储备",field:"riskReserveCny"},{id:"profit",label:"利润",field:"profitCny"},{id:"tax",label:"税金",field:"taxCny"}];function ef(i){let t=Ut(i);if(Object.keys(t).length===0)return null;let e=jt(t.lowCny)!==null?jt(t.lowCny):jt(t.low),n=jt(t.highCny)!==null?jt(t.highCny):jt(t.high),s=jt(t.typicalCny)!==null?jt(t.typicalCny):jt(t.totalCny);return e===null&&n===null&&s===null?null:{lowCny:e===null?null:It(e),typicalCny:s===null?null:It(s),highCny:n===null?null:It(n),lowPct:jt(t.lowPct),highPct:jt(t.highPct),confidence:U(t.confidence),method:U(t.method),basis:gn(t.basis)}}function nf(i){return re(i).map((e,n)=>{let s=Ut(e);return{id:U(s.id,"driver-"+(n+1)),name:U(s.name,U(s.label,U(s.id,"成本项"))),impact:U(s.impact),amountCny:jt(s.amountCny)!==null?It(H(s.amountCny)):null,note:U(s.note)}}).filter(e=>e.name!=="")}function sf(i){let t=[],e=[];for(let n of re(i)){let s=Ut(n),r=re(s.options).map(l=>{let c=Ut(l);return{label:U(c.label,"方案"),totalCny:It(H(c.totalCny))}}).filter(l=>l.label!=="");if(r.length>0){e.push({factor:U(s.factor,U(s.id,"factor")),label:U(s.label,U(s.factor,"敏感性")),options:r});continue}let a=U(s.label,U(s.factor,U(s.id,"敏感性")));if(!a)continue;let o=jt(s.deltaPct);t.push({id:U(s.id,"sensitivity-"+(t.length+1)),label:a,deltaPct:o===null?null:It(o,1),totalCny:jt(s.totalCny)!==null?It(H(s.totalCny)):null,note:U(s.note)})}return{rows:t,matrix:e}}function rf(i){let t=Ut(i),e=re(t.lines).map((p,h)=>{let u=Ut(p),g=H(u.qty,1),v=It(H(u.unitPriceCny)),m=jt(u.amountCny)!==null?It(H(u.amountCny)):It(g*v);return{no:H(u.no,h+1),id:U(u.id,"line-"+(h+1)),group:U(u.group,"other"),item:U(u.item,U(u.name,"明细 "+(h+1))),spec:U(u.spec),qty:g,unit:U(u.unit,"项"),unitPriceCny:v,amountCny:m,note:U(u.note)}}).filter(p=>p.item!==""),n=It(H(t.totalCny,e.reduce((p,h)=>p+h.amountCny,0))),s=re(t.groups).map(p=>{let h=Ut(p);return{id:U(h.id,"other"),name:U(h.name,U(h.id,"其他")),amountCny:It(H(h.amountCny)),sharePct:H(h.pct,H(h.sharePct))}}).filter(p=>p.amountCny!==0||p.sharePct!==0);if(s.length===0&&e.length>0){let p=new Map;for(let h of e){let u=p.get(h.group)||{id:h.group,name:h.group,amountCny:0,sharePct:0};u.amountCny=It(u.amountCny+h.amountCny),p.set(h.group,u)}s=Array.from(p.values())}let r=s.reduce((p,h)=>p+h.sharePct,0),a=r>0&&r<=1.5&&s.every(p=>p.sharePct<=1.0001);for(let p of s)a&&(p.sharePct=It(p.sharePct*100,1)),p.sharePct===0&&n>0&&(p.sharePct=It(p.amountCny/n*100,1));let o=tf.map(p=>({id:p.id,label:p.label,amountCny:It(H(t[p.field]))})).filter(p=>p.amountCny>0),l=Ut(t.terms),c=Ut(t.rfq),d=sf(t.sensitivity);return{currency:U(t.currency,"CNY"),region:U(t.region),regionName:U(t.regionName),lines:e,groups:s,breakdown:o,totalCny:n,exTaxCny:It(H(t.exTaxCny)),perPartCny:It(H(t.perPartCny)),quoteNo:U(t.quoteNo),terms:{payment:U(l.payment),leadTimeDays:H(l.leadTimeDays),validityDays:H(l.validityDays,30),note:U(l.note)},estimate:ef(t.estimateRange),drivers:nf(t.drivers),sensitivity:d.rows,sensitivityMatrix:d.matrix,notes:gn(t.notes),assumptions:gn(t.assumptions),disclaimer:U(t.disclaimer),hasRfq:Object.keys(c).length>0,rfqTitle:U(c.title)}}function af(i,t){let e=Ut(i);if(Object.keys(e).length===0)return null;let n=Ut(e.interference),s=Ut(n.summary),r=Ut(e.timings),a=Object.keys(n).length>0,o=re(n.unexpected),l=re(n.expectedContacts),c=jt(n.checkedPairs),d=jt(s.checkedPairs),p=jt(n.unexpectedPairs),h=jt(s.unexpectedPairs),u=jt(n.expectedContacts),g=jt(s.expectedContacts),v={detail:U(e.detail,t),motion:Ut(e.motion),degraded:e.degraded===!0||n.degraded===!0||re(n.needsReview).length>0,platesCount:H(e.platesCount,H(e.plateCount)),holes:H(e.holes),punches:H(e.punches),partsCount:H(e.partsCount),solidCount:H(e.solidCount),interference:a?{checkedPairs:c!==null?c:d!==null?d:l.length+o.length,unexpectedPairs:p!==null?p:h!==null?h:o.length,expectedContacts:u!==null?u:g!==null?g:l.length,summary:U(s.text,U(n.text,U(e.summary)))}:null,timings:Object.keys(r).length>0?r:null,detailCheck:Object.keys(Ut(e.detailCheck)).length>0?Ut(e.detailCheck):null,detailFeatureSummary:Object.keys(Ut(e.detailFeatureSummary)).length>0?Ut(e.detailFeatureSummary):null};return v.platesCount>0||v.holes>0||v.punches>0||v.partsCount>0||v.solidCount>0||v.interference!==null||v.detailCheck!==null||v.detailFeatureSummary!==null?v:null}function of(i,t){let e=Ut(i),n=t.design,s=t.cost,r=U(e.dieType,n.dieType.name),a=U(e.dieBase,(n.dieBase.seriesName+(n.dieBase.code?" "+n.dieBase.code:"")).trim()),o=H(e.stations)||n.dieType.stationCount||n.processPlan.stationCount;return{partName:U(e.partName,U(n.part.name,t.name)),material:U(e.material,U(t.product.material,n.part.materialName)),thicknessMm:H(e.thicknessMm,t.product.thicknessMm),dieType:r,dieBase:a,stations:o>0?o:0,pressTonnageT:H(e.pressTonnageT,n.press.tonnageT||n.force.pressTonnageT),leadTimeDays:H(e.leadTimeDays,s.terms.leadTimeDays),totalCny:It(H(e.totalCny,s.totalCny)),currency:U(e.currency,s.currency||"CNY"),headline:U(e.headline,n.summary.oneLiner)}}function lf(i){return re(i).map((t,e)=>{let n=Ut(t);return{id:U(n.id,"artifact-"+(e+1)),label:U(n.label,"交付文件"),path:U(n.path),format:U(n.format)}}).filter(t=>t.path!=="")}function cf(i){let t=i.design.punches.filter(e=>e.kind==="profile");for(let e of i.parts){if(e.category!=="punch"){e.profilePunch=!1;continue}let n=t.some(s=>s.id&&e.id===s.id||s.id&&e.id.endsWith("-"+s.id)||s.name&&e.name===s.name||s.name&&e.name.includes(s.name.replace(/^异形冲头\s*/,"")));e.profilePunch=n||/异形/.test(e.name)}}function Cc(i){if(i==null)throw new Mn("方案文件内容为空","请确认五金模具方案文件已生成并被正确打开。","empty");let t=i;if(typeof i=="string"){let a=i.trim();if(!a)throw new Mn("方案文件内容为空","请重新生成五金模具方案后再打开。","empty");try{t=JSON.parse(a)}catch{throw new Mn("方案文件内容格式不正确","文件可能不完整或已损坏，请重新生成五金模具方案后再打开。","not-json")}}if(!t||typeof t!="object"||Array.isArray(t))throw new Mn("方案文件结构不完整","请重新生成五金模具方案后再打开。","not-object");if(t.schema!==vc)throw new Mn("不是有效的五金模具方案文件","方案文件版本不兼容，请重新生成五金模具方案后再打开。","schema");let e=U(t.detail),n=af(t.manufacturing,e),s=e==="machining"||e==="schematic"?e:n&&n.detail==="machining"?"machining":"schematic",r={schema:vc,version:U(t.version,"1.0.0"),id:U(t.id),detail:s,detailLabel:_r[s]||_r.schematic,name:U(t.name,U(Ut(t.summary).partName,"五金模具方案")+" 五金模具方案"),generatedAt:U(t.generatedAt),animation:Ut(t.animation),design:Hu(t.design),drawings:Ju(t.drawings),parts:re(t.parts).map(Du),cost:rf(t.cost),processFit:Uu(t.processFit),risks:$u(t.risks),assumptions:gn(t.assumptions),boundaries:gn(t.boundaries),warnings:gn(t.warnings),artifacts:lf(t.artifacts),manufacturing:n};return r.product=ku(t.product,r.design),r.bom=Ku(t.bom,r.design),cf(r),r.processFit&&r.processFit.evidence.openingCount===null&&r.product.openingStats.total>0&&(r.processFit.evidence.openingCount=r.product.openingStats.total),r.process=Qu(t.process,r.design),r.processFromPlan=re(t.process).length===0&&r.design.processPlan.operations.length>0,r.summary=of(t.summary,r),r.stats=hf(r),r}function hf(i){let t=i.risks.filter(a=>a.severity==="high").length,e=i.risks.filter(a=>a.severity==="medium").length,n=i.risks.filter(a=>a.severity==="low").length,s=i.parts.filter(a=>a.positions&&a.indices),r=Ac.map(a=>{let o=i.bom.filter(l=>l.group===a);return{id:a,label:Mi[a],count:o.length,qty:o.reduce((l,c)=>l+c.qty,0),amountCny:It(o.reduce((l,c)=>l+c.amountCny,0))}}).filter(a=>a.count>0);return{riskCount:i.risks.length,riskHigh:t,riskMedium:e,riskLow:n,renderableParts:s.length,meshErrors:i.parts.length-s.length,triangleCount:s.reduce((a,o)=>a+o.triangleCount,0),bomCount:i.bom.length,bomByGroup:r,bomAmountCny:It(i.bom.reduce((a,o)=>a+o.amountCny,0)),processCount:i.process.length,totalHours:It(i.process.reduce((a,o)=>a+o.hours,0),1),processAmountCny:It(i.process.reduce((a,o)=>a+o.amountCny,0)),stageCount:new Set(i.process.map(a=>a.stage)).size,drawingCount:i.drawings.length,partsCount:i.parts.length,openingCount:i.product.openingStats.total,openingCircleCount:i.product.openingStats.circle,openingProfileCount:i.product.openingStats.profile,openingPerimeterMm:i.product.openingPerimeterMm,flatPatternLengthMm:i.product.flatPattern.lengthMm,flatPatternWidthMm:i.product.flatPattern.widthMm,flatPatternMode:i.product.flatPattern.mode,bendCount:i.product.bendCount,profilePunchCount:i.design.punches.filter(a=>a.kind==="profile").length,bomProfilePunchCount:i.bom.filter(a=>a.profile).length,partProfilePunchCount:i.parts.filter(a=>a.profilePunch).length,detail:i.detail,processFitVerdict:i.processFit?i.processFit.verdict:"",manufacturing:!!i.manufacturing,stations:i.summary?i.summary.stations:0,bounds:Ms(s)}}function Rc(i){let t=Array.isArray(i)?i.filter(h=>h&&h.positions):[],e=h=>{let u=h.positions,g=[1/0,1/0,1/0],v=[-1/0,-1/0,-1/0];for(let m=0;m<u.length;m+=3)for(let f=0;f<3;f+=1)u[m+f]<g[f]&&(g[f]=u[m+f]),u[m+f]>v[f]&&(v[f]=u[m+f]);return{min:g,max:v,center:[(g[0]+v[0])/2,(g[1]+v[1])/2,(g[2]+v[2])/2],size:[v[0]-g[0],v[1]-g[1],v[2]-g[2]]}},n=[],s=(h,u,g,v)=>n.push({id:h,label:u,status:g?"pass":"warn",detail:v}),r=t.map(h=>({part:h,bounds:e(h)})),a=r.filter(h=>(h.part.category==="plate"||h.part.category==="die")&&h.bounds.size[0]>50&&h.bounds.size[1]>50);if(a.length){let h=Math.max(...a.map(v=>Math.max(Math.abs(v.bounds.center[0]),Math.abs(v.bounds.center[1]))));s("plate-center","模板中心",h<=1,"模板 "+a.length+" 块，最大中心偏心 "+h.toFixed(2)+" mm（要求 ≤1.0）");let u=a.slice().sort((v,m)=>v.bounds.min[2]-m.bounds.min[2]),g=0;for(let v=1;v<u.length;v+=1)g=Math.max(g,Math.abs(u[v].bounds.min[2]-u[v-1].bounds.max[2]));s("plate-stack","模板叠装",g<=1,"相邻模板最大间隙 "+g.toFixed(2)+" mm（要求 ≤1.0）")}let o=r.filter(h=>h.part.category==="guide");if(o.length>=4){let h=o.filter(m=>/导柱/.test(m.part.name)),u=o.filter(m=>/导套/.test(m.part.name)),g=Math.min(h.length,u.length),v=0;for(let m=0;m<g;m+=1)v=Math.max(v,Math.hypot(h[m].bounds.center[0]-u[m].bounds.center[0],h[m].bounds.center[1]-u[m].bounds.center[1]));s("guide-coaxial","导柱/导套同轴",g>0&&v<=.5,"配对数 "+g+"，最大偏心 "+v.toFixed(2)+" mm（要求 ≤0.5）")}let l=r.find(h=>h.part.role==="product"||h.part.category==="product"||h.part.role==="product-ghost"),c=r.find(h=>h.part.category==="die");if(l&&c){let h=Math.hypot(l.bounds.center[0]-c.bounds.center[0],l.bounds.center[1]-c.bounds.center[1]);s("product-cavity","产品/型腔中心",h<=1,"产品与凹模中心偏差 "+h.toFixed(2)+" mm（要求 ≤1.0）")}let d=r.filter(h=>h.part.category==="fastener");if(d.length&&a.length){let h=a.reduce((g,v)=>({minX:Math.min(g.minX,v.bounds.min[0]),maxX:Math.max(g.maxX,v.bounds.max[0]),minY:Math.min(g.minY,v.bounds.min[1]),maxY:Math.max(g.maxY,v.bounds.max[1])}),{minX:1/0,maxX:-1/0,minY:1/0,maxY:-1/0}),u=d.filter(g=>g.bounds.center[0]<h.minX-1||g.bounds.center[0]>h.maxX+1||g.bounds.center[1]<h.minY-1||g.bounds.center[1]>h.maxY+1).length;s("fastener-inside","紧固件范围",u===0,"紧固件 "+d.length+" 件，超出板叠外框 "+u+" 件")}return{summary:{pass:n.filter(h=>h.status==="pass").length,warn:n.filter(h=>h.status!=="pass").length,fail:0},checks:n}}function Ms(i){let t=1/0,e=1/0,n=1/0,s=-1/0,r=-1/0,a=-1/0,o=!1;for(let c of i){let d=c&&c.positions;if(!(!d||d.length<3))for(let p=0;p+2<d.length;p+=3){o=!0;let h=d[p],u=d[p+1],g=d[p+2];h<t&&(t=h),u<e&&(e=u),g<n&&(n=g),h>s&&(s=h),u>r&&(r=u),g>a&&(a=g)}}if(!o)return null;let l={x:s-t,y:r-e,z:a-n};return{min:{x:t,y:e,z:n},max:{x:s,y:r,z:a},center:{x:(t+s)/2,y:(e+r)/2,z:(n+a)/2},size:l,radius:Math.max(1,Math.hypot(l.x,l.y,l.z)/2)}}function Pc(i){let t=new Map,e=0;for(let s of re(i)){let r=U(s.stage,"加工"),a=t.get(r)||{stage:r,rows:[],hours:0,amountCny:0,firstSeq:H(s.seq,e+1)};a.rows.push(s),a.hours+=H(s.hours),a.amountCny+=H(s.amountCny),a.firstSeq=Math.min(a.firstSeq,H(s.seq,e+1)),t.set(r,a),e+=1}let n=Array.from(t.values());return n.sort((s,r)=>{if(s.firstSeq!==r.firstSeq)return s.firstSeq-r.firstSeq;let a=mr.indexOf(s.stage),o=mr.indexOf(r.stage);return(a===-1?mr.length:a)-(o===-1?mr.length:o)}),n.map(s=>({stage:s.stage,rows:s.rows,hours:It(s.hours,1),amountCny:It(s.amountCny)}))}function Nc(i){let t=new Map;for(let e of re(i)){let n=Mi[e.group]?e.group:"other",s=t.get(n)||{id:n,label:Mi[n],rows:[],qty:0,amountCny:0};s.rows.push(e),s.qty+=H(e.qty),s.amountCny+=H(e.amountCny),t.set(n,s)}return Ac.filter(e=>t.has(e)).map(e=>{let n=t.get(e);return{...n,count:n.rows.length,amountCny:It(n.amountCny)}})}function No(i){return[...re(i)].sort((t,e)=>{let n=pr.indexOf(t.category),s=pr.indexOf(e.category),r=n===-1?pr.length:n,a=s===-1?pr.length:s;return r-a})}function Ic(i){return xr[i]||U(i,"零件")}function Lc(i){let t=i&&typeof i=="object"?i:{total:0,circle:0,profile:0};return t.total?"共 "+Pt(t.total,0)+" 个（圆孔 "+Pt(t.circle,0)+" / 异形 "+Pt(t.profile,0)+"）":"—"}function Dc(i){return Eu[i]||"中"}function Uc(i){let t=typeof i=="string"?i:U(Ut(i).name);return{auto:"自动选型",single:"单工序模",compound:"复合模",progressive:"连续模"}[t]||U(t,"—")}function yr(i){return{none:"无排样","single-row":"单排","double-row":"双排"}[U(i)]||U(i,"—")}function Pt(i,t=0){let e=Number(i);return Number.isFinite(e)?e.toLocaleString("en-US",{minimumFractionDigits:t,maximumFractionDigits:t}):"—"}function je(i,t=1){let e=Number(i);return Number.isFinite(e)?Pt(e,t)+" mm":"—"}function pe(i,t=2){let e=Number(i);return Number.isFinite(e)?"¥ "+Pt(e,t):"—"}function Si(i,t=1){let e=Number(i);return Number.isFinite(e)?Pt(e,t)+"%":"—"}function zn(i){let t=Number(i);return!Number.isFinite(t)||t<=0?"—":Pt(t,0)+" 天"}function Bi(i){let t=Number(i);return Number.isFinite(t)?Pt(t,1)+" h":"—"}function br(i){let t=Number(i);return!Number.isFinite(t)||t<=0?"—":Pt(t,1)+" kN"}function Ss(i){let t=Number(i);return!Number.isFinite(t)||t<=0?"—":Pt(t,0)+" T"}function Fc(i){let t=Number(i);return!Number.isFinite(t)||t<=0?"—":Pt(t,1)+" kg"}function Oc(i){let t=Number(i);return!Number.isFinite(t)||t<=0?"—":Pt(t,1)+" g"}var Sc={high:"高",medium:"中",low:"低"};function Mr(i){let t=U(i).toLowerCase();if(Sc[t])return Sc[t];let e=Number(i);return Number.isFinite(e)?Si(e<=1?e*100:e,0):""}function Bc(i){let t=U(i);if(!t)return"—";let e=new Date(t);if(Number.isNaN(e.getTime()))return t;let n=s=>String(s).padStart(2,"0");return e.getFullYear()+"-"+n(e.getMonth()+1)+"-"+n(e.getDate())+" "+n(e.getHours())+":"+n(e.getMinutes())}function Io(i,t="—"){let e=typeof i=="string"?i.replace(/\\/g,"/"):"";return e?e.split("/").filter(Boolean).slice(-2).join("/")||e:t}var Wt=$e("react");var fi={LEFT:0,MIDDLE:1,RIGHT:2,ROTATE:0,DOLLY:1,PAN:2},pi={ROTATE:0,PAN:1,DOLLY_PAN:2,DOLLY_ROTATE:3},fh=0,ll=1,ph=2;var Qs=1,mh=2,hs=3,mi=0,nn=1,yn=2,Ii=0,ds=1,cl=2,hl=3,dl=4,gh=5;var Li=100,xh=101,_h=102,vh=103,yh=104,bh=200,Mh=201,Sh=202,wh=203,ul=204,fl=205,Th=206,Eh=207,Ah=208,Ch=209,Rh=210,Ph=211,Nh=212,Ih=213,Lh=214,Jr=0,$r=1,jr=2,ts=3,Qr=4,ta=5,ea=6,na=7,pl=0,Dh=1,Uh=2,Fn=0,ml=1,gl=2,xl=3,_l=4,vl=5,yl=6,bl=7;var Ml=300,Di=301,us=302,Pa=303,Na=304,ia=1e3,Ln=1001,sa=1002,Be=1003,Fh=1004;var tr=1005;var en=1006,Ia=1007;var jn=1008;var an=1009,Sl=1010,wl=1011,fs=1012,La=1013,An=1014,Cn=1015,Rn=1016,Da=1017,Ua=1018,Ui=1020,Tl=35902,El=35899,Al=1021,Cl=1022,Pn=1023,Zn=1026,Qn=1027,Rl=1028,Fa=1029,gi=1030,Oa=1031;var Ba=1033,er=33776,nr=33777,ir=33778,sr=33779,ka=35840,za=35841,Ga=35842,Va=35843,Ha=36196,Wa=37492,Xa=37496,qa=37488,Ya=37489,rr=37490,Za=37491,Ka=37808,Ja=37809,$a=37810,ja=37811,Qa=37812,to=37813,eo=37814,no=37815,io=37816,so=37817,ro=37818,ao=37819,oo=37820,lo=37821,co=36492,ho=36494,uo=36495,fo=36283,po=36284,ar=36285,mo=36286;var Ns=2300,ra=2301,Zr=2302,el=2303,nl=2400,il=2401,sl=2402;var Oh=3200;var go=0,Bh=1,ti="",Qe="srgb",Is="srgb-linear",Ls="linear",he="srgb";var Kr=7680;var kh=519,zh=512,Gh=513,Vh=514,Pl=515,Hh=516,Wh=517,Nl=518,Il=519,Xh=35044;var Ll="300 es",_n=2e3,es=2001;function df(i){for(let t=i.length-1;t>=0;--t)if(i[t]>=65535)return!0;return!1}function uf(i){return ArrayBuffer.isView(i)&&!(i instanceof DataView)}function Ds(i){return document.createElementNS("http://www.w3.org/1999/xhtml",i)}function qh(){let i=Ds("canvas");return i.style.display="block",i}var kc={},ns=null;function Dl(...i){let t="THREE."+i.shift();ns?ns("log",t,...i):console.log(t,...i)}function Yh(i){let t=i[0];if(typeof t=="string"&&t.startsWith("TSL:")){let e=i[1];e&&e.isStackTrace?i[0]+=" "+e.getLocation():i[1]='Stack trace not available. Enable "THREE.Node.captureStackTrace" to capture stack traces.'}return i}function Ft(...i){i=Yh(i);let t="THREE."+i.shift();if(ns)ns("warn",t,...i);else{let e=i[0];e&&e.isStackTrace?console.warn(e.getError(t)):console.warn(t,...i)}}function zt(...i){i=Yh(i);let t="THREE."+i.shift();if(ns)ns("error",t,...i);else{let e=i[0];e&&e.isStackTrace?console.error(e.getError(t)):console.error(t,...i)}}function Rs(...i){let t=i.join(" ");t in kc||(kc[t]=!0,Ft(...i))}function Zh(i,t,e){return new Promise(function(n,s){function r(){switch(i.clientWaitSync(t,i.SYNC_FLUSH_COMMANDS_BIT,0)){case i.WAIT_FAILED:s();break;case i.TIMEOUT_EXPIRED:setTimeout(r,e);break;default:n()}}setTimeout(r,e)})}var Kh={[Jr]:Jr,[jr]:ea,[Qr]:Qr,[ts]:ta,[$r]:$r,[ea]:jr,[na]:na,[ta]:ts},En=class{addEventListener(t,e){this._listeners===void 0&&(this._listeners={});let n=this._listeners;n[t]===void 0&&(n[t]=[]),n[t].indexOf(e)===-1&&n[t].push(e)}hasEventListener(t,e){let n=this._listeners;return n===void 0?!1:n[t]!==void 0&&n[t].indexOf(e)!==-1}removeEventListener(t,e){let n=this._listeners;if(n===void 0)return;let s=n[t];if(s!==void 0){let r=s.indexOf(e);r!==-1&&s.splice(r,1)}}dispatchEvent(t){let e=this._listeners;if(e===void 0)return;let n=e[t.type];if(n!==void 0){t.target=this;let s=n.slice(0);for(let r=0,a=s.length;r<a;r++)s[r].call(this,t);t.target=null}}},qe=["00","01","02","03","04","05","06","07","08","09","0a","0b","0c","0d","0e","0f","10","11","12","13","14","15","16","17","18","19","1a","1b","1c","1d","1e","1f","20","21","22","23","24","25","26","27","28","29","2a","2b","2c","2d","2e","2f","30","31","32","33","34","35","36","37","38","39","3a","3b","3c","3d","3e","3f","40","41","42","43","44","45","46","47","48","49","4a","4b","4c","4d","4e","4f","50","51","52","53","54","55","56","57","58","59","5a","5b","5c","5d","5e","5f","60","61","62","63","64","65","66","67","68","69","6a","6b","6c","6d","6e","6f","70","71","72","73","74","75","76","77","78","79","7a","7b","7c","7d","7e","7f","80","81","82","83","84","85","86","87","88","89","8a","8b","8c","8d","8e","8f","90","91","92","93","94","95","96","97","98","99","9a","9b","9c","9d","9e","9f","a0","a1","a2","a3","a4","a5","a6","a7","a8","a9","aa","ab","ac","ad","ae","af","b0","b1","b2","b3","b4","b5","b6","b7","b8","b9","ba","bb","bc","bd","be","bf","c0","c1","c2","c3","c4","c5","c6","c7","c8","c9","ca","cb","cc","cd","ce","cf","d0","d1","d2","d3","d4","d5","d6","d7","d8","d9","da","db","dc","dd","de","df","e0","e1","e2","e3","e4","e5","e6","e7","e8","e9","ea","eb","ec","ed","ee","ef","f0","f1","f2","f3","f4","f5","f6","f7","f8","f9","fa","fb","fc","fd","fe","ff"],zc=1234567,ji=Math.PI/180,is=180/Math.PI;function ps(){let i=Math.random()*4294967295|0,t=Math.random()*4294967295|0,e=Math.random()*4294967295|0,n=Math.random()*4294967295|0;return(qe[i&255]+qe[i>>8&255]+qe[i>>16&255]+qe[i>>24&255]+"-"+qe[t&255]+qe[t>>8&255]+"-"+qe[t>>16&15|64]+qe[t>>24&255]+"-"+qe[e&63|128]+qe[e>>8&255]+"-"+qe[e>>16&255]+qe[e>>24&255]+qe[n&255]+qe[n>>8&255]+qe[n>>16&255]+qe[n>>24&255]).toLowerCase()}function Qt(i,t,e){return Math.max(t,Math.min(e,i))}function Ul(i,t){return(i%t+t)%t}function ff(i,t,e,n,s){return n+(i-t)*(s-n)/(e-t)}function pf(i,t,e){return i!==t?(e-i)/(t-i):0}function Ps(i,t,e){return(1-e)*i+e*t}function mf(i,t,e,n){return Ps(i,t,1-Math.exp(-e*n))}function gf(i,t=1){return t-Math.abs(Ul(i,t*2)-t)}function xf(i,t,e){return i<=t?0:i>=e?1:(i=(i-t)/(e-t),i*i*(3-2*i))}function _f(i,t,e){return i<=t?0:i>=e?1:(i=(i-t)/(e-t),i*i*i*(i*(i*6-15)+10))}function vf(i,t){return i+Math.floor(Math.random()*(t-i+1))}function yf(i,t){return i+Math.random()*(t-i)}function bf(i){return i*(.5-Math.random())}function Mf(i){i!==void 0&&(zc=i);let t=zc+=1831565813;return t=Math.imul(t^t>>>15,t|1),t^=t+Math.imul(t^t>>>7,t|61),((t^t>>>14)>>>0)/4294967296}function Sf(i){return i*ji}function wf(i){return i*is}function Tf(i){return i>0&&Number.isInteger(i)&&2**Math.round(Math.log2(i))===i}function Ef(i){return Math.pow(2,Math.ceil(Math.log(i)/Math.LN2))}function Fl(i){return Math.pow(2,Math.floor(Math.log(i)/Math.LN2))}function Af(i,t,e,n,s){let r=Math.cos,a=Math.sin,o=r(e/2),l=a(e/2),c=r((t+n)/2),d=a((t+n)/2),p=r((t-n)/2),h=a((t-n)/2),u=r((n-t)/2),g=a((n-t)/2);switch(s){case"XYX":i.set(o*d,l*p,l*h,o*c);break;case"YZY":i.set(l*h,o*d,l*p,o*c);break;case"ZXZ":i.set(l*p,l*h,o*d,o*c);break;case"XZX":i.set(o*d,l*g,l*u,o*c);break;case"YXY":i.set(l*u,o*d,l*g,o*c);break;case"ZYZ":i.set(l*g,l*u,o*d,o*c);break;default:Ft("MathUtils: .setQuaternionFromProperEuler() encountered an unknown order: "+s)}}function Ol(i){switch(i.constructor){case Uint32Array:return 4294967295;case Uint16Array:return 65535;case Uint8Array:case Uint8ClampedArray:return 255;case Int32Array:return 2147483647;case Int16Array:return 32767;case Int8Array:return 127;default:return}}function Jh(i,t){if(t.constructor===Float32Array)return i;let e=Ol(t);if(e===void 0)throw new Error("THREE.MathUtils: Invalid component type.");return Math.max(i/e,-1)}function $h(i,t){if(t.constructor===Float32Array)return i;let e=Ol(t);if(e===void 0)throw new Error("THREE.MathUtils: Invalid component type.");return Math.round(i*e)}var Bl={DEG2RAD:ji,RAD2DEG:is,generateUUID:ps,clamp:Qt,euclideanModulo:Ul,mapLinear:ff,inverseLerp:pf,lerp:Ps,damp:mf,pingpong:gf,smoothstep:xf,smootherstep:_f,randInt:vf,randFloat:yf,randFloatSpread:bf,seededRandom:Mf,degToRad:Sf,radToDeg:wf,isPowerOfTwo:Tf,ceilPowerOfTwo:Ef,floorPowerOfTwo:Fl,setQuaternionFromProperEuler:Af,normalize:$h,denormalize:Jh},Gt=class{static{this.prototype.isVector2=!0}constructor(t=0,e=0){this.x=t,this.y=e}get width(){return this.x}set width(t){this.x=t}get height(){return this.y}set height(t){this.y=t}set(t,e){return this.x=t,this.y=e,this}setScalar(t){return this.x=t,this.y=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;default:throw new Error("THREE.Vector2: index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;default:throw new Error("THREE.Vector2: index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y)}copy(t){return this.x=t.x,this.y=t.y,this}add(t){return this.x+=t.x,this.y+=t.y,this}addScalar(t){return this.x+=t,this.y+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this}subScalar(t){return this.x-=t,this.y-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this}multiply(t){return this.x*=t.x,this.y*=t.y,this}multiplyScalar(t){return this.x*=t,this.y*=t,this}divide(t){return this.x/=t.x,this.y/=t.y,this}divideScalar(t){return this.multiplyScalar(1/t)}applyMatrix3(t){let e=this.x,n=this.y,s=t.elements;return this.x=s[0]*e+s[3]*n+s[6],this.y=s[1]*e+s[4]*n+s[7],this}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this}clamp(t,e){return this.x=Qt(this.x,t.x,e.x),this.y=Qt(this.y,t.y,e.y),this}clampScalar(t,e){return this.x=Qt(this.x,t,e),this.y=Qt(this.y,t,e),this}clampLength(t,e){let n=this.length();return this.divideScalar(n||1).multiplyScalar(Qt(n,t,e))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this}negate(){return this.x=-this.x,this.y=-this.y,this}dot(t){return this.x*t.x+this.y*t.y}cross(t){return this.x*t.y-this.y*t.x}lengthSq(){return this.x*this.x+this.y*this.y}length(){return Math.sqrt(this.x*this.x+this.y*this.y)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)}normalize(){return this.divideScalar(this.length()||1)}angle(){return Math.atan2(-this.y,-this.x)+Math.PI}angleTo(t){let e=Math.sqrt(this.lengthSq()*t.lengthSq());if(e===0)return Math.PI/2;let n=this.dot(t)/e;return Math.acos(Qt(n,-1,1))}distanceTo(t){return Math.sqrt(this.distanceToSquared(t))}distanceToSquared(t){let e=this.x-t.x,n=this.y-t.y;return e*e+n*n}manhattanDistanceTo(t){return Math.abs(this.x-t.x)+Math.abs(this.y-t.y)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this}lerpVectors(t,e,n){return this.x=t.x+(e.x-t.x)*n,this.y=t.y+(e.y-t.y)*n,this}equals(t){return t.x===this.x&&t.y===this.y}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this}rotateAround(t,e){let n=Math.cos(e),s=Math.sin(e),r=this.x-t.x,a=this.y-t.y;return this.x=r*n-a*s+t.x,this.y=r*s+a*n+t.y,this}random(){return this.x=Math.random(),this.y=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y}},un=class{constructor(t=0,e=0,n=0,s=1){this.isQuaternion=!0,this._x=t,this._y=e,this._z=n,this._w=s}static slerpFlat(t,e,n,s,r,a,o){let l=n[s+0],c=n[s+1],d=n[s+2],p=n[s+3],h=r[a+0],u=r[a+1],g=r[a+2],v=r[a+3];if(p!==v||l!==h||c!==u||d!==g){let m=l*h+c*u+d*g+p*v;m<0&&(h=-h,u=-u,g=-g,v=-v,m=-m);let f=1-o;if(m<.9995){let M=Math.acos(m),C=Math.sin(M);f=Math.sin(f*M)/C,o=Math.sin(o*M)/C,l=l*f+h*o,c=c*f+u*o,d=d*f+g*o,p=p*f+v*o}else{l=l*f+h*o,c=c*f+u*o,d=d*f+g*o,p=p*f+v*o;let M=1/Math.sqrt(l*l+c*c+d*d+p*p);l*=M,c*=M,d*=M,p*=M}}t[e]=l,t[e+1]=c,t[e+2]=d,t[e+3]=p}static multiplyQuaternionsFlat(t,e,n,s,r,a){let o=n[s],l=n[s+1],c=n[s+2],d=n[s+3],p=r[a],h=r[a+1],u=r[a+2],g=r[a+3];return t[e]=o*g+d*p+l*u-c*h,t[e+1]=l*g+d*h+c*p-o*u,t[e+2]=c*g+d*u+o*h-l*p,t[e+3]=d*g-o*p-l*h-c*u,t}get x(){return this._x}set x(t){this._x=t,this._onChangeCallback()}get y(){return this._y}set y(t){this._y=t,this._onChangeCallback()}get z(){return this._z}set z(t){this._z=t,this._onChangeCallback()}get w(){return this._w}set w(t){this._w=t,this._onChangeCallback()}set(t,e,n,s){return this._x=t,this._y=e,this._z=n,this._w=s,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._w)}copy(t){return this._x=t.x,this._y=t.y,this._z=t.z,this._w=t.w,this._onChangeCallback(),this}setFromEuler(t,e=!0){let n=t._x,s=t._y,r=t._z,a=t._order,o=Math.cos,l=Math.sin,c=o(n/2),d=o(s/2),p=o(r/2),h=l(n/2),u=l(s/2),g=l(r/2);switch(a){case"XYZ":this._x=h*d*p+c*u*g,this._y=c*u*p-h*d*g,this._z=c*d*g+h*u*p,this._w=c*d*p-h*u*g;break;case"YXZ":this._x=h*d*p+c*u*g,this._y=c*u*p-h*d*g,this._z=c*d*g-h*u*p,this._w=c*d*p+h*u*g;break;case"ZXY":this._x=h*d*p-c*u*g,this._y=c*u*p+h*d*g,this._z=c*d*g+h*u*p,this._w=c*d*p-h*u*g;break;case"ZYX":this._x=h*d*p-c*u*g,this._y=c*u*p+h*d*g,this._z=c*d*g-h*u*p,this._w=c*d*p+h*u*g;break;case"YZX":this._x=h*d*p+c*u*g,this._y=c*u*p+h*d*g,this._z=c*d*g-h*u*p,this._w=c*d*p-h*u*g;break;case"XZY":this._x=h*d*p-c*u*g,this._y=c*u*p-h*d*g,this._z=c*d*g+h*u*p,this._w=c*d*p+h*u*g;break;default:Ft("Quaternion: .setFromEuler() encountered an unknown order: "+a)}return e===!0&&this._onChangeCallback(),this}setFromAxisAngle(t,e){let n=e/2,s=Math.sin(n);return this._x=t.x*s,this._y=t.y*s,this._z=t.z*s,this._w=Math.cos(n),this._onChangeCallback(),this}setFromRotationMatrix(t){let e=t.elements,n=e[0],s=e[4],r=e[8],a=e[1],o=e[5],l=e[9],c=e[2],d=e[6],p=e[10],h=n+o+p;if(h>0){let u=.5/Math.sqrt(h+1);this._w=.25/u,this._x=(d-l)*u,this._y=(r-c)*u,this._z=(a-s)*u}else if(n>o&&n>p){let u=2*Math.sqrt(1+n-o-p);this._w=(d-l)/u,this._x=.25*u,this._y=(s+a)/u,this._z=(r+c)/u}else if(o>p){let u=2*Math.sqrt(1+o-n-p);this._w=(r-c)/u,this._x=(s+a)/u,this._y=.25*u,this._z=(l+d)/u}else{let u=2*Math.sqrt(1+p-n-o);this._w=(a-s)/u,this._x=(r+c)/u,this._y=(l+d)/u,this._z=.25*u}return this._onChangeCallback(),this}setFromUnitVectors(t,e){let n=t.dot(e)+1;return n<1e-8?(n=0,Math.abs(t.x)>Math.abs(t.z)?(this._x=-t.y,this._y=t.x,this._z=0,this._w=n):(this._x=0,this._y=-t.z,this._z=t.y,this._w=n)):(this._x=t.y*e.z-t.z*e.y,this._y=t.z*e.x-t.x*e.z,this._z=t.x*e.y-t.y*e.x,this._w=n),this.normalize()}angleTo(t){return 2*Math.acos(Math.abs(Qt(this.dot(t),-1,1)))}rotateTowards(t,e){let n=this.angleTo(t);if(n===0)return this;let s=Math.min(1,e/n);return this.slerp(t,s),this}identity(){return this.set(0,0,0,1)}invert(){return this.conjugate()}conjugate(){return this._x*=-1,this._y*=-1,this._z*=-1,this._onChangeCallback(),this}dot(t){return this._x*t._x+this._y*t._y+this._z*t._z+this._w*t._w}lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}length(){return Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}normalize(){let t=this.length();return t===0?(this._x=0,this._y=0,this._z=0,this._w=1):(t=1/t,this._x=this._x*t,this._y=this._y*t,this._z=this._z*t,this._w=this._w*t),this._onChangeCallback(),this}multiply(t){return this.multiplyQuaternions(this,t)}premultiply(t){return this.multiplyQuaternions(t,this)}multiplyQuaternions(t,e){let n=t._x,s=t._y,r=t._z,a=t._w,o=e._x,l=e._y,c=e._z,d=e._w;return this._x=n*d+a*o+s*c-r*l,this._y=s*d+a*l+r*o-n*c,this._z=r*d+a*c+n*l-s*o,this._w=a*d-n*o-s*l-r*c,this._onChangeCallback(),this}slerp(t,e){let n=t._x,s=t._y,r=t._z,a=t._w,o=this.dot(t);o<0&&(n=-n,s=-s,r=-r,a=-a,o=-o);let l=1-e;if(o<.9995){let c=Math.acos(o),d=Math.sin(c);l=Math.sin(l*c)/d,e=Math.sin(e*c)/d,this._x=this._x*l+n*e,this._y=this._y*l+s*e,this._z=this._z*l+r*e,this._w=this._w*l+a*e,this._onChangeCallback()}else this._x=this._x*l+n*e,this._y=this._y*l+s*e,this._z=this._z*l+r*e,this._w=this._w*l+a*e,this.normalize();return this}slerpQuaternions(t,e,n){return this.copy(t).slerp(e,n)}random(){let t=2*Math.PI*Math.random(),e=2*Math.PI*Math.random(),n=Math.random(),s=Math.sqrt(1-n),r=Math.sqrt(n);return this.set(s*Math.sin(t),s*Math.cos(t),r*Math.sin(e),r*Math.cos(e))}equals(t){return t._x===this._x&&t._y===this._y&&t._z===this._z&&t._w===this._w}fromArray(t,e=0){return this._x=t[e],this._y=t[e+1],this._z=t[e+2],this._w=t[e+3],this._onChangeCallback(),this}toArray(t=[],e=0){return t[e]=this._x,t[e+1]=this._y,t[e+2]=this._z,t[e+3]=this._w,t}fromBufferAttribute(t,e){return this._x=t.getX(e),this._y=t.getY(e),this._z=t.getZ(e),this._w=t.getW(e),this._onChangeCallback(),this}toJSON(){return this.toArray()}_onChange(t){return this._onChangeCallback=t,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._w}},O=class{static{this.prototype.isVector3=!0}constructor(t=0,e=0,n=0){this.x=t,this.y=e,this.z=n}set(t,e,n){return n===void 0&&(n=this.z),this.x=t,this.y=e,this.z=n,this}setScalar(t){return this.x=t,this.y=t,this.z=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setZ(t){return this.z=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;case 2:this.z=e;break;default:throw new Error("THREE.Vector3: index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;case 2:return this.z;default:throw new Error("THREE.Vector3: index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y,this.z)}copy(t){return this.x=t.x,this.y=t.y,this.z=t.z,this}add(t){return this.x+=t.x,this.y+=t.y,this.z+=t.z,this}addScalar(t){return this.x+=t,this.y+=t,this.z+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this.z=t.z+e.z,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this.z+=t.z*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this.z-=t.z,this}subScalar(t){return this.x-=t,this.y-=t,this.z-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this.z=t.z-e.z,this}multiply(t){return this.x*=t.x,this.y*=t.y,this.z*=t.z,this}multiplyScalar(t){return this.x*=t,this.y*=t,this.z*=t,this}multiplyVectors(t,e){return this.x=t.x*e.x,this.y=t.y*e.y,this.z=t.z*e.z,this}applyEuler(t){return this.applyQuaternion(Gc.setFromEuler(t))}applyAxisAngle(t,e){return this.applyQuaternion(Gc.setFromAxisAngle(t,e))}applyMatrix3(t){let e=this.x,n=this.y,s=this.z,r=t.elements;return this.x=r[0]*e+r[3]*n+r[6]*s,this.y=r[1]*e+r[4]*n+r[7]*s,this.z=r[2]*e+r[5]*n+r[8]*s,this}applyNormalMatrix(t){return this.applyMatrix3(t).normalize()}applyMatrix4(t){let e=this.x,n=this.y,s=this.z,r=t.elements,a=1/(r[3]*e+r[7]*n+r[11]*s+r[15]);return this.x=(r[0]*e+r[4]*n+r[8]*s+r[12])*a,this.y=(r[1]*e+r[5]*n+r[9]*s+r[13])*a,this.z=(r[2]*e+r[6]*n+r[10]*s+r[14])*a,this}applyQuaternion(t){let e=this.x,n=this.y,s=this.z,r=t.x,a=t.y,o=t.z,l=t.w,c=2*(a*s-o*n),d=2*(o*e-r*s),p=2*(r*n-a*e);return this.x=e+l*c+a*p-o*d,this.y=n+l*d+o*c-r*p,this.z=s+l*p+r*d-a*c,this}project(t){return this.applyMatrix4(t.matrixWorldInverse).applyMatrix4(t.projectionMatrix)}unproject(t){return this.applyMatrix4(t.projectionMatrixInverse).applyMatrix4(t.matrixWorld)}transformDirection(t){let e=this.x,n=this.y,s=this.z,r=t.elements;return this.x=r[0]*e+r[4]*n+r[8]*s,this.y=r[1]*e+r[5]*n+r[9]*s,this.z=r[2]*e+r[6]*n+r[10]*s,this.normalize()}divide(t){return this.x/=t.x,this.y/=t.y,this.z/=t.z,this}divideScalar(t){return this.multiplyScalar(1/t)}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this.z=Math.min(this.z,t.z),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this.z=Math.max(this.z,t.z),this}clamp(t,e){return this.x=Qt(this.x,t.x,e.x),this.y=Qt(this.y,t.y,e.y),this.z=Qt(this.z,t.z,e.z),this}clampScalar(t,e){return this.x=Qt(this.x,t,e),this.y=Qt(this.y,t,e),this.z=Qt(this.z,t,e),this}clampLength(t,e){let n=this.length();return this.divideScalar(n||1).multiplyScalar(Qt(n,t,e))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this}dot(t){return this.x*t.x+this.y*t.y+this.z*t.z}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)}normalize(){return this.divideScalar(this.length()||1)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this.z+=(t.z-this.z)*e,this}lerpVectors(t,e,n){return this.x=t.x+(e.x-t.x)*n,this.y=t.y+(e.y-t.y)*n,this.z=t.z+(e.z-t.z)*n,this}cross(t){return this.crossVectors(this,t)}crossVectors(t,e){let n=t.x,s=t.y,r=t.z,a=e.x,o=e.y,l=e.z;return this.x=s*l-r*o,this.y=r*a-n*l,this.z=n*o-s*a,this}projectOnVector(t){let e=t.lengthSq();if(e===0)return this.set(0,0,0);let n=t.dot(this)/e;return this.copy(t).multiplyScalar(n)}projectOnPlane(t){return Lo.copy(this).projectOnVector(t),this.sub(Lo)}reflect(t){return this.sub(Lo.copy(t).multiplyScalar(2*this.dot(t)))}angleTo(t){let e=Math.sqrt(this.lengthSq()*t.lengthSq());if(e===0)return Math.PI/2;let n=this.dot(t)/e;return Math.acos(Qt(n,-1,1))}distanceTo(t){return Math.sqrt(this.distanceToSquared(t))}distanceToSquared(t){let e=this.x-t.x,n=this.y-t.y,s=this.z-t.z;return e*e+n*n+s*s}manhattanDistanceTo(t){return Math.abs(this.x-t.x)+Math.abs(this.y-t.y)+Math.abs(this.z-t.z)}setFromSpherical(t){return this.setFromSphericalCoords(t.radius,t.phi,t.theta)}setFromSphericalCoords(t,e,n){let s=Math.sin(e)*t;return this.x=s*Math.sin(n),this.y=Math.cos(e)*t,this.z=s*Math.cos(n),this}setFromCylindrical(t){return this.setFromCylindricalCoords(t.radius,t.theta,t.y)}setFromCylindricalCoords(t,e,n){return this.x=t*Math.sin(e),this.y=n,this.z=t*Math.cos(e),this}setFromMatrixPosition(t){let e=t.elements;return this.x=e[12],this.y=e[13],this.z=e[14],this}setFromMatrixScale(t){let e=this.setFromMatrixColumn(t,0).length(),n=this.setFromMatrixColumn(t,1).length(),s=this.setFromMatrixColumn(t,2).length();return this.x=e,this.y=n,this.z=s,this}setFromMatrixColumn(t,e){return this.fromArray(t.elements,e*4)}setFromMatrix3Column(t,e){return this.fromArray(t.elements,e*3)}setFromEuler(t){return this.x=t._x,this.y=t._y,this.z=t._z,this}setFromColor(t){return this.x=t.r,this.y=t.g,this.z=t.b,this}equals(t){return t.x===this.x&&t.y===this.y&&t.z===this.z}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this.z=t[e+2],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t[e+2]=this.z,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this.z=t.getZ(e),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this}randomDirection(){let t=Math.random()*Math.PI*2,e=Math.random()*2-1,n=Math.sqrt(1-e*e);return this.x=n*Math.cos(t),this.y=e,this.z=n*Math.sin(t),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z}},Lo=new O,Gc=new un,Vt=class{static{this.prototype.isMatrix3=!0}constructor(t,e,n,s,r,a,o,l,c){this.elements=[1,0,0,0,1,0,0,0,1],t!==void 0&&this.set(t,e,n,s,r,a,o,l,c)}set(t,e,n,s,r,a,o,l,c){let d=this.elements;return d[0]=t,d[1]=s,d[2]=o,d[3]=e,d[4]=r,d[5]=l,d[6]=n,d[7]=a,d[8]=c,this}identity(){return this.set(1,0,0,0,1,0,0,0,1),this}copy(t){let e=this.elements,n=t.elements;return e[0]=n[0],e[1]=n[1],e[2]=n[2],e[3]=n[3],e[4]=n[4],e[5]=n[5],e[6]=n[6],e[7]=n[7],e[8]=n[8],this}extractBasis(t,e,n){return t.setFromMatrix3Column(this,0),e.setFromMatrix3Column(this,1),n.setFromMatrix3Column(this,2),this}setFromMatrix4(t){let e=t.elements;return this.set(e[0],e[4],e[8],e[1],e[5],e[9],e[2],e[6],e[10]),this}multiply(t){return this.multiplyMatrices(this,t)}premultiply(t){return this.multiplyMatrices(t,this)}multiplyMatrices(t,e){let n=t.elements,s=e.elements,r=this.elements,a=n[0],o=n[3],l=n[6],c=n[1],d=n[4],p=n[7],h=n[2],u=n[5],g=n[8],v=s[0],m=s[3],f=s[6],M=s[1],C=s[4],T=s[7],R=s[2],A=s[5],x=s[8];return r[0]=a*v+o*M+l*R,r[3]=a*m+o*C+l*A,r[6]=a*f+o*T+l*x,r[1]=c*v+d*M+p*R,r[4]=c*m+d*C+p*A,r[7]=c*f+d*T+p*x,r[2]=h*v+u*M+g*R,r[5]=h*m+u*C+g*A,r[8]=h*f+u*T+g*x,this}multiplyScalar(t){let e=this.elements;return e[0]*=t,e[3]*=t,e[6]*=t,e[1]*=t,e[4]*=t,e[7]*=t,e[2]*=t,e[5]*=t,e[8]*=t,this}determinant(){let t=this.elements,e=t[0],n=t[1],s=t[2],r=t[3],a=t[4],o=t[5],l=t[6],c=t[7],d=t[8];return e*a*d-e*o*c-n*r*d+n*o*l+s*r*c-s*a*l}invert(){let t=this.elements,e=t[0],n=t[1],s=t[2],r=t[3],a=t[4],o=t[5],l=t[6],c=t[7],d=t[8],p=d*a-o*c,h=o*l-d*r,u=c*r-a*l,g=e*p+n*h+s*u;if(g===0)return this.set(0,0,0,0,0,0,0,0,0);let v=1/g;return t[0]=p*v,t[1]=(s*c-d*n)*v,t[2]=(o*n-s*a)*v,t[3]=h*v,t[4]=(d*e-s*l)*v,t[5]=(s*r-o*e)*v,t[6]=u*v,t[7]=(n*l-c*e)*v,t[8]=(a*e-n*r)*v,this}transpose(){let t,e=this.elements;return t=e[1],e[1]=e[3],e[3]=t,t=e[2],e[2]=e[6],e[6]=t,t=e[5],e[5]=e[7],e[7]=t,this}getNormalMatrix(t){return this.setFromMatrix4(t).invert().transpose()}transposeIntoArray(t){let e=this.elements;return t[0]=e[0],t[1]=e[3],t[2]=e[6],t[3]=e[1],t[4]=e[4],t[5]=e[7],t[6]=e[2],t[7]=e[5],t[8]=e[8],this}setUvTransform(t,e,n,s,r,a,o){let l=Math.cos(r),c=Math.sin(r);return this.set(n*l,n*c,-n*(l*a+c*o)+a+t,-s*c,s*l,-s*(-c*a+l*o)+o+e,0,0,1),this}scale(t,e){return Rs("Matrix3: .scale() is deprecated. Use .makeScale() instead."),this.premultiply(Do.makeScale(t,e)),this}rotate(t){return Rs("Matrix3: .rotate() is deprecated. Use .makeRotation() instead."),this.premultiply(Do.makeRotation(-t)),this}translate(t,e){return Rs("Matrix3: .translate() is deprecated. Use .makeTranslation() instead."),this.premultiply(Do.makeTranslation(t,e)),this}makeTranslation(t,e){return t.isVector2?this.set(1,0,t.x,0,1,t.y,0,0,1):this.set(1,0,t,0,1,e,0,0,1),this}makeRotation(t){let e=Math.cos(t),n=Math.sin(t);return this.set(e,-n,0,n,e,0,0,0,1),this}makeScale(t,e){return this.set(t,0,0,0,e,0,0,0,1),this}equals(t){let e=this.elements,n=t.elements;for(let s=0;s<9;s++)if(e[s]!==n[s])return!1;return!0}fromArray(t,e=0){for(let n=0;n<9;n++)this.elements[n]=t[n+e];return this}toArray(t=[],e=0){let n=this.elements;return t[e]=n[0],t[e+1]=n[1],t[e+2]=n[2],t[e+3]=n[3],t[e+4]=n[4],t[e+5]=n[5],t[e+6]=n[6],t[e+7]=n[7],t[e+8]=n[8],t}clone(){return new this.constructor().fromArray(this.elements)}},Do=new Vt,Vc=new Vt().set(.4123908,.3575843,.1804808,.212639,.7151687,.0721923,.0193308,.1191948,.9505322),Hc=new Vt().set(3.2409699,-1.5373832,-.4986108,-.9692436,1.8759675,.0415551,.0556301,-.203977,1.0569715);function Cf(){let i={enabled:!0,workingColorSpace:Is,spaces:{},convert:function(s,r,a){return this.enabled===!1||r===a||!r||!a||(this.spaces[r].transfer===he&&(s.r=Yn(s.r),s.g=Yn(s.g),s.b=Yn(s.b)),this.spaces[r].primaries!==this.spaces[a].primaries&&(s.applyMatrix3(this.spaces[r].toXYZ),s.applyMatrix3(this.spaces[a].fromXYZ)),this.spaces[a].transfer===he&&(s.r=Qi(s.r),s.g=Qi(s.g),s.b=Qi(s.b))),s},workingToColorSpace:function(s,r){return this.convert(s,this.workingColorSpace,r)},colorSpaceToWorking:function(s,r){return this.convert(s,r,this.workingColorSpace)},getPrimaries:function(s){return this.spaces[s].primaries},getTransfer:function(s){return s===ti?Ls:this.spaces[s].transfer},getToneMappingMode:function(s){return this.spaces[s].outputColorSpaceConfig.toneMappingMode||"standard"},getLuminanceCoefficients:function(s,r=this.workingColorSpace){return s.fromArray(this.spaces[r].luminanceCoefficients)},define:function(s){Object.assign(this.spaces,s)},_getMatrix:function(s,r,a){return s.copy(this.spaces[a].fromXYZ).multiply(this.spaces[r].toXYZ)},_getDrawingBufferColorSpace:function(s){return this.spaces[s].outputColorSpaceConfig.drawingBufferColorSpace},_getUnpackColorSpace:function(s=this.workingColorSpace){return this.spaces[s].workingColorSpaceConfig.unpackColorSpace}},t=[.64,.33,.3,.6,.15,.06],e=[.2126,.7152,.0722],n=[.3127,.329];return i.define({[Is]:{primaries:t,whitePoint:n,transfer:Ls,toXYZ:Vc,fromXYZ:Hc,luminanceCoefficients:e,workingColorSpaceConfig:{unpackColorSpace:Qe},outputColorSpaceConfig:{drawingBufferColorSpace:Qe}},[Qe]:{primaries:t,whitePoint:n,transfer:he,toXYZ:Vc,fromXYZ:Hc,luminanceCoefficients:e,outputColorSpaceConfig:{drawingBufferColorSpace:Qe}}}),i}var ne=Cf();function Yn(i){return i<.04045?i*.0773993808:Math.pow(i*.9478672986+.0521327014,2.4)}function Qi(i){return i<.0031308?i*12.92:1.055*Math.pow(i,.41666)-.055}var ki,aa=class{static getDataURL(t,e="image/png"){if(/^data:/i.test(t.src)||typeof HTMLCanvasElement>"u")return t.src;let n;if(t instanceof HTMLCanvasElement)n=t;else{ki===void 0&&(ki=Ds("canvas")),ki.width=t.width,ki.height=t.height;let s=ki.getContext("2d");t instanceof ImageData?s.putImageData(t,0,0):s.drawImage(t,0,0,t.width,t.height),n=ki}return n.toDataURL(e)}static sRGBToLinear(t){if(typeof HTMLImageElement<"u"&&t instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&t instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&t instanceof ImageBitmap){let e=Ds("canvas");e.width=t.width,e.height=t.height;let n=e.getContext("2d");n.drawImage(t,0,0,t.width,t.height);let s=n.getImageData(0,0,t.width,t.height),r=s.data;for(let a=0;a<r.length;a++)r[a]=Yn(r[a]/255)*255;return n.putImageData(s,0,0),e}else if(t.data){let e=t.data.slice(0);for(let n=0;n<e.length;n++)e instanceof Uint8Array||e instanceof Uint8ClampedArray?e[n]=Math.floor(Yn(e[n]/255)*255):e[n]=Yn(e[n]);return{data:e,width:t.width,height:t.height}}else return Ft("ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied."),t}},Rf=0,ss=class{constructor(t=null){this.isTextureSource=!0,Object.defineProperty(this,"id",{value:Rf++}),this.uuid=ps(),this.data=t,this.dataReady=!0,this.version=0}getSize(t){let e=this.data;return typeof HTMLVideoElement<"u"&&e instanceof HTMLVideoElement?t.set(e.videoWidth,e.videoHeight,0):typeof VideoFrame<"u"&&e instanceof VideoFrame?t.set(e.displayWidth,e.displayHeight,0):e!==null?t.set(e.width||0,e.height||0,e.depth||0):t.set(0,0,0),t}set needsUpdate(t){t===!0&&this.version++}toJSON(t){let e=t===void 0||typeof t=="string";if(!e&&t.images[this.uuid]!==void 0)return t.images[this.uuid];let n={uuid:this.uuid,url:""},s=this.data;if(s!==null){let r;if(Array.isArray(s)){r=[];for(let a=0,o=s.length;a<o;a++)s[a].isDataTexture?r.push(Uo(s[a].image)):r.push(Uo(s[a]))}else r=Uo(s);n.url=r}return e||(t.images[this.uuid]=n),n}};function Uo(i){return typeof HTMLImageElement<"u"&&i instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&i instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&i instanceof ImageBitmap?aa.getDataURL(i):i.data?{data:Array.from(i.data),width:i.width,height:i.height,type:i.data.constructor.name}:(Ft("Texture: Unable to serialize Texture."),{})}var Pf=0,Fo=new O,rn=class i extends En{constructor(t=i.DEFAULT_IMAGE,e=i.DEFAULT_MAPPING,n=Ln,s=Ln,r=en,a=jn,o=Pn,l=an,c=i.DEFAULT_ANISOTROPY,d=ti){super(),this.isTexture=!0,Object.defineProperty(this,"id",{value:Pf++}),this.uuid=ps(),this.name="",this.source=new ss(t),this.mipmaps=[],this.mapping=e,this.channel=0,this.wrapS=n,this.wrapT=s,this.magFilter=r,this.minFilter=a,this.anisotropy=c,this.format=o,this.internalFormat=null,this.type=l,this.offset=new Gt(0,0),this.repeat=new Gt(1,1),this.center=new Gt(0,0),this.rotation=0,this.matrixAutoUpdate=!0,this.matrix=new Vt,this.generateMipmaps=!0,this.mipmapsAutoUpdate=!0,this.premultiplyAlpha=!1,this.flipY=!0,this.unpackAlignment=4,this.colorSpace=d,this.userData={},this.updateRanges=[],this.version=0,this.onUpdate=null,this.renderTarget=null,this.isRenderTargetTexture=!1,this.isArrayTexture=!!(t&&t.depth&&t.depth>1),this.pmremVersion=0,this.isPMREMTexture=!1,this.normalized=!1}get width(){return this.source.getSize(Fo).x}get height(){return this.source.getSize(Fo).y}get depth(){return this.source.getSize(Fo).z}get image(){return this.source.data}set image(t){this.source.data=t}updateMatrix(){this.matrix.setUvTransform(this.offset.x,this.offset.y,this.repeat.x,this.repeat.y,this.rotation,this.center.x,this.center.y)}addUpdateRange(t,e){this.updateRanges.push({start:t,count:e})}clearUpdateRanges(){this.updateRanges.length=0}clone(){return new this.constructor().copy(this)}copy(t){return this.name=t.name,this.source=t.source,this.mipmaps=t.mipmaps.slice(0),this.mapping=t.mapping,this.channel=t.channel,this.wrapS=t.wrapS,this.wrapT=t.wrapT,this.magFilter=t.magFilter,this.minFilter=t.minFilter,this.anisotropy=t.anisotropy,this.format=t.format,this.internalFormat=t.internalFormat,this.type=t.type,this.normalized=t.normalized,this.offset.copy(t.offset),this.repeat.copy(t.repeat),this.center.copy(t.center),this.rotation=t.rotation,this.matrixAutoUpdate=t.matrixAutoUpdate,this.matrix.copy(t.matrix),this.generateMipmaps=t.generateMipmaps,this.mipmapsAutoUpdate=t.mipmapsAutoUpdate,this.premultiplyAlpha=t.premultiplyAlpha,this.flipY=t.flipY,this.unpackAlignment=t.unpackAlignment,this.colorSpace=t.colorSpace,this.renderTarget=t.renderTarget,this.isRenderTargetTexture=t.isRenderTargetTexture,this.isPMREMTexture=t.isPMREMTexture,this.isArrayTexture=t.isArrayTexture,this.userData=JSON.parse(JSON.stringify(t.userData)),this.needsUpdate=!0,this}setValues(t){for(let e in t){let n=t[e];if(n===void 0){Ft(`Texture.setValues(): parameter '${e}' has value of undefined.`);continue}let s=this[e];if(s===void 0){Ft(`Texture.setValues(): property '${e}' does not exist.`);continue}s&&n&&s.isVector2&&n.isVector2||s&&n&&s.isVector3&&n.isVector3||s&&n&&s.isMatrix3&&n.isMatrix3?s.copy(n):this[e]=n}}toJSON(t){let e=t===void 0||typeof t=="string";if(!e&&t.textures[this.uuid]!==void 0)return t.textures[this.uuid];let n={metadata:{version:4.7,type:"Texture",generator:"Texture.toJSON"},uuid:this.uuid,name:this.name,image:this.source.toJSON(t).uuid,mapping:this.mapping,channel:this.channel,repeat:[this.repeat.x,this.repeat.y],offset:[this.offset.x,this.offset.y],center:[this.center.x,this.center.y],rotation:this.rotation,wrap:[this.wrapS,this.wrapT],format:this.format,internalFormat:this.internalFormat,type:this.type,normalized:this.normalized,colorSpace:this.colorSpace,minFilter:this.minFilter,magFilter:this.magFilter,anisotropy:this.anisotropy,flipY:this.flipY,generateMipmaps:this.generateMipmaps,mipmapsAutoUpdate:this.mipmapsAutoUpdate,premultiplyAlpha:this.premultiplyAlpha,unpackAlignment:this.unpackAlignment};return Object.keys(this.userData).length>0&&(n.userData=this.userData),e||(t.textures[this.uuid]=n),n}dispose(){this.dispatchEvent({type:"dispose"})}transformUv(t){if(this.mapping!==Ml)return t;if(t.applyMatrix3(this.matrix),t.x<0||t.x>1)switch(this.wrapS){case ia:t.x=t.x-Math.floor(t.x);break;case Ln:t.x=t.x<0?0:1;break;case sa:Math.abs(Math.floor(t.x)%2)===1?t.x=Math.ceil(t.x)-t.x:t.x=t.x-Math.floor(t.x);break}if(t.y<0||t.y>1)switch(this.wrapT){case ia:t.y=t.y-Math.floor(t.y);break;case Ln:t.y=t.y<0?0:1;break;case sa:Math.abs(Math.floor(t.y)%2)===1?t.y=Math.ceil(t.y)-t.y:t.y=t.y-Math.floor(t.y);break}return this.flipY&&(t.y=1-t.y),t}set needsUpdate(t){t===!0&&(this.version++,this.source.needsUpdate=!0)}set needsPMREMUpdate(t){t===!0&&this.pmremVersion++}};rn.DEFAULT_IMAGE=null;rn.DEFAULT_MAPPING=Ml;rn.DEFAULT_ANISOTROPY=1;var be=class{static{this.prototype.isVector4=!0}constructor(t=0,e=0,n=0,s=1){this.x=t,this.y=e,this.z=n,this.w=s}get width(){return this.z}set width(t){this.z=t}get height(){return this.w}set height(t){this.w=t}set(t,e,n,s){return this.x=t,this.y=e,this.z=n,this.w=s,this}setScalar(t){return this.x=t,this.y=t,this.z=t,this.w=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setZ(t){return this.z=t,this}setW(t){return this.w=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;case 2:this.z=e;break;case 3:this.w=e;break;default:throw new Error("THREE.Vector4: index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;case 2:return this.z;case 3:return this.w;default:throw new Error("THREE.Vector4: index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y,this.z,this.w)}copy(t){return this.x=t.x,this.y=t.y,this.z=t.z,this.w=t.w!==void 0?t.w:1,this}add(t){return this.x+=t.x,this.y+=t.y,this.z+=t.z,this.w+=t.w,this}addScalar(t){return this.x+=t,this.y+=t,this.z+=t,this.w+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this.z=t.z+e.z,this.w=t.w+e.w,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this.z+=t.z*e,this.w+=t.w*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this.z-=t.z,this.w-=t.w,this}subScalar(t){return this.x-=t,this.y-=t,this.z-=t,this.w-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this.z=t.z-e.z,this.w=t.w-e.w,this}multiply(t){return this.x*=t.x,this.y*=t.y,this.z*=t.z,this.w*=t.w,this}multiplyScalar(t){return this.x*=t,this.y*=t,this.z*=t,this.w*=t,this}applyMatrix4(t){let e=this.x,n=this.y,s=this.z,r=this.w,a=t.elements;return this.x=a[0]*e+a[4]*n+a[8]*s+a[12]*r,this.y=a[1]*e+a[5]*n+a[9]*s+a[13]*r,this.z=a[2]*e+a[6]*n+a[10]*s+a[14]*r,this.w=a[3]*e+a[7]*n+a[11]*s+a[15]*r,this}divide(t){return this.x/=t.x,this.y/=t.y,this.z/=t.z,this.w/=t.w,this}divideScalar(t){return this.multiplyScalar(1/t)}setAxisAngleFromQuaternion(t){this.w=2*Math.acos(t.w);let e=Math.sqrt(1-t.w*t.w);return e<1e-4?(this.x=1,this.y=0,this.z=0):(this.x=t.x/e,this.y=t.y/e,this.z=t.z/e),this}setAxisAngleFromRotationMatrix(t){let e,n,s,r,l=t.elements,c=l[0],d=l[4],p=l[8],h=l[1],u=l[5],g=l[9],v=l[2],m=l[6],f=l[10];if(Math.abs(d-h)<.01&&Math.abs(p-v)<.01&&Math.abs(g-m)<.01){if(Math.abs(d+h)<.1&&Math.abs(p+v)<.1&&Math.abs(g+m)<.1&&Math.abs(c+u+f-3)<.1)return this.set(1,0,0,0),this;e=Math.PI;let C=(c+1)/2,T=(u+1)/2,R=(f+1)/2,A=(d+h)/4,x=(p+v)/4,S=(g+m)/4;return C>T&&C>R?C<.01?(n=0,s=.707106781,r=.707106781):(n=Math.sqrt(C),s=A/n,r=x/n):T>R?T<.01?(n=.707106781,s=0,r=.707106781):(s=Math.sqrt(T),n=A/s,r=S/s):R<.01?(n=.707106781,s=.707106781,r=0):(r=Math.sqrt(R),n=x/r,s=S/r),this.set(n,s,r,e),this}let M=Math.sqrt((m-g)*(m-g)+(p-v)*(p-v)+(h-d)*(h-d));return Math.abs(M)<.001&&(M=1),this.x=(m-g)/M,this.y=(p-v)/M,this.z=(h-d)/M,this.w=Math.acos((c+u+f-1)/2),this}setFromMatrixPosition(t){let e=t.elements;return this.x=e[12],this.y=e[13],this.z=e[14],this.w=e[15],this}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this.z=Math.min(this.z,t.z),this.w=Math.min(this.w,t.w),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this.z=Math.max(this.z,t.z),this.w=Math.max(this.w,t.w),this}clamp(t,e){return this.x=Qt(this.x,t.x,e.x),this.y=Qt(this.y,t.y,e.y),this.z=Qt(this.z,t.z,e.z),this.w=Qt(this.w,t.w,e.w),this}clampScalar(t,e){return this.x=Qt(this.x,t,e),this.y=Qt(this.y,t,e),this.z=Qt(this.z,t,e),this.w=Qt(this.w,t,e),this}clampLength(t,e){let n=this.length();return this.divideScalar(n||1).multiplyScalar(Qt(n,t,e))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this.w=Math.floor(this.w),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this.w=Math.ceil(this.w),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this.w=Math.round(this.w),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this.w=Math.trunc(this.w),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this.w=-this.w,this}dot(t){return this.x*t.x+this.y*t.y+this.z*t.z+this.w*t.w}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)+Math.abs(this.w)}normalize(){return this.divideScalar(this.length()||1)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this.z+=(t.z-this.z)*e,this.w+=(t.w-this.w)*e,this}lerpVectors(t,e,n){return this.x=t.x+(e.x-t.x)*n,this.y=t.y+(e.y-t.y)*n,this.z=t.z+(e.z-t.z)*n,this.w=t.w+(e.w-t.w)*n,this}equals(t){return t.x===this.x&&t.y===this.y&&t.z===this.z&&t.w===this.w}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this.z=t[e+2],this.w=t[e+3],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t[e+2]=this.z,t[e+3]=this.w,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this.z=t.getZ(e),this.w=t.getW(e),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this.w=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z,yield this.w}},oa=class extends En{constructor(t=1,e=1,n={}){super(),n=Object.assign({generateMipmaps:!1,internalFormat:null,minFilter:en,depthBuffer:!0,stencilBuffer:!1,resolveColorBuffer:!0,resolveDepthBuffer:!0,resolveStencilBuffer:!0,storeMultisampledColorBuffer:!0,storeMultisampledDepthBuffer:!0,storeMultisampledStencilBuffer:!0,depthTexture:null,samples:0,count:1,depth:1,multiview:!1,useArrayDepthTexture:!1},n),this.isRenderTarget=!0,this.width=t,this.height=e,this.depth=n.depth,this.scissor=new be(0,0,t,e),this.scissorTest=!1,this.viewport=new be(0,0,t,e),this.textures=[];let s=n.count;for(let r=0;r<s;r++)this.textures[r]=new rn({width:t,height:e,depth:n.depth}),this.textures[r].isRenderTargetTexture=!0,this.textures[r].renderTarget=this;this._setTextureOptions(n),this.depthBuffer=n.depthBuffer,this.stencilBuffer=n.stencilBuffer,this.resolveColorBuffer=n.resolveColorBuffer,this.resolveDepthBuffer=n.resolveDepthBuffer,this.resolveStencilBuffer=n.resolveStencilBuffer,this.storeMultisampledColorBuffer=n.storeMultisampledColorBuffer,this.storeMultisampledDepthBuffer=n.storeMultisampledDepthBuffer,this.storeMultisampledStencilBuffer=n.storeMultisampledStencilBuffer,this._depthTexture=null,this.depthTexture=n.depthTexture,this.samples=n.samples,this.multiview=n.multiview,this.useArrayDepthTexture=n.useArrayDepthTexture}_setTextureOptions(t={}){let e={minFilter:en,generateMipmaps:!1,flipY:!1,internalFormat:null};t.mapping!==void 0&&(e.mapping=t.mapping),t.wrapS!==void 0&&(e.wrapS=t.wrapS),t.wrapT!==void 0&&(e.wrapT=t.wrapT),t.wrapR!==void 0&&(e.wrapR=t.wrapR),t.magFilter!==void 0&&(e.magFilter=t.magFilter),t.minFilter!==void 0&&(e.minFilter=t.minFilter),t.format!==void 0&&(e.format=t.format),t.type!==void 0&&(e.type=t.type),t.anisotropy!==void 0&&(e.anisotropy=t.anisotropy),t.colorSpace!==void 0&&(e.colorSpace=t.colorSpace),t.flipY!==void 0&&(e.flipY=t.flipY),t.generateMipmaps!==void 0&&(e.generateMipmaps=t.generateMipmaps),t.mipmapsAutoUpdate!==void 0&&(e.mipmapsAutoUpdate=t.mipmapsAutoUpdate),t.internalFormat!==void 0&&(e.internalFormat=t.internalFormat);for(let n=0;n<this.textures.length;n++)this.textures[n].setValues(e)}get texture(){return this.textures[0]}set texture(t){this.textures[0]=t}set depthTexture(t){this._depthTexture!==null&&this._depthTexture.renderTarget===this&&(this._depthTexture.renderTarget=null),t!==null&&t.renderTarget===null&&(t.renderTarget=this),this._depthTexture=t}get depthTexture(){return this._depthTexture}setSize(t,e,n=1){if(this.width!==t||this.height!==e||this.depth!==n){this.width=t,this.height=e,this.depth=n;for(let s=0,r=this.textures.length;s<r;s++)this.textures[s].image.width=t,this.textures[s].image.height=e,this.textures[s].image.depth=n,this.textures[s].isData3DTexture!==!0&&(this.textures[s].isArrayTexture=this.textures[s].image.depth>1);this.dispose()}this.viewport.set(0,0,t,e),this.scissor.set(0,0,t,e)}clone(){return new this.constructor().copy(this)}copy(t){this.width=t.width,this.height=t.height,this.depth=t.depth,this.scissor.copy(t.scissor),this.scissorTest=t.scissorTest,this.viewport.copy(t.viewport),this.textures.length=0;for(let e=0,n=t.textures.length;e<n;e++){this.textures[e]=t.textures[e].clone(),this.textures[e].isRenderTargetTexture=!0,this.textures[e].renderTarget=this;let s=Object.assign({},t.textures[e].image);this.textures[e].source=new ss(s)}if(this.depthBuffer=t.depthBuffer,this.stencilBuffer=t.stencilBuffer,this.resolveColorBuffer=t.resolveColorBuffer,this.resolveDepthBuffer=t.resolveDepthBuffer,this.resolveStencilBuffer=t.resolveStencilBuffer,this.storeMultisampledColorBuffer=t.storeMultisampledColorBuffer,this.storeMultisampledDepthBuffer=t.storeMultisampledDepthBuffer,this.storeMultisampledStencilBuffer=t.storeMultisampledStencilBuffer,t.depthTexture!==null)if(t.depthTexture.renderTarget===t){let e=t.depthTexture.clone();e.renderTarget=null,this.depthTexture=e}else this.depthTexture=t.depthTexture;else this.depthTexture=null;return this.samples=t.samples,this.multiview=t.multiview,this.useArrayDepthTexture=t.useArrayDepthTexture,this}dispose(){this.dispatchEvent({type:"dispose"})}},fn=class extends oa{constructor(t=1,e=1,n={}){super(t,e,n),this.isWebGLRenderTarget=!0}},Us=class extends rn{constructor(t=null,e=1,n=1,s=1){super(null),this.isDataArrayTexture=!0,this.image={data:t,width:e,height:n,depth:s},this.magFilter=Be,this.minFilter=Be,this.wrapR=Ln,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1,this.layerUpdates=new Set}copy(t){return super.copy(t),this.wrapR=t.wrapR,this}addLayerUpdate(t){this.layerUpdates.add(t)}clearLayerUpdates(){this.layerUpdates.clear()}};var la=class extends rn{constructor(t=null,e=1,n=1,s=1){super(null),this.isData3DTexture=!0,this.image={data:t,width:e,height:n,depth:s},this.magFilter=Be,this.minFilter=Be,this.wrapR=Ln,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}copy(t){return super.copy(t),this.wrapR=t.wrapR,this}};var ye=class i{static{this.prototype.isMatrix4=!0}constructor(t,e,n,s,r,a,o,l,c,d,p,h,u,g,v,m){this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],t!==void 0&&this.set(t,e,n,s,r,a,o,l,c,d,p,h,u,g,v,m)}set(t,e,n,s,r,a,o,l,c,d,p,h,u,g,v,m){let f=this.elements;return f[0]=t,f[4]=e,f[8]=n,f[12]=s,f[1]=r,f[5]=a,f[9]=o,f[13]=l,f[2]=c,f[6]=d,f[10]=p,f[14]=h,f[3]=u,f[7]=g,f[11]=v,f[15]=m,this}identity(){return this.set(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),this}clone(){return new i().fromArray(this.elements)}copy(t){let e=this.elements,n=t.elements;return e[0]=n[0],e[1]=n[1],e[2]=n[2],e[3]=n[3],e[4]=n[4],e[5]=n[5],e[6]=n[6],e[7]=n[7],e[8]=n[8],e[9]=n[9],e[10]=n[10],e[11]=n[11],e[12]=n[12],e[13]=n[13],e[14]=n[14],e[15]=n[15],this}copyPosition(t){let e=this.elements,n=t.elements;return e[12]=n[12],e[13]=n[13],e[14]=n[14],this}setFromMatrix3(t){let e=t.elements;return this.set(e[0],e[3],e[6],0,e[1],e[4],e[7],0,e[2],e[5],e[8],0,0,0,0,1),this}extractBasis(t,e,n){return this.determinantAffine()===0?(t.set(1,0,0),e.set(0,1,0),n.set(0,0,1),this):(t.setFromMatrixColumn(this,0),e.setFromMatrixColumn(this,1),n.setFromMatrixColumn(this,2),this)}makeBasis(t,e,n){return this.set(t.x,e.x,n.x,0,t.y,e.y,n.y,0,t.z,e.z,n.z,0,0,0,0,1),this}extractRotation(t){if(t.determinantAffine()===0)return this.identity();let e=this.elements,n=t.elements,s=1/zi.setFromMatrixColumn(t,0).length(),r=1/zi.setFromMatrixColumn(t,1).length(),a=1/zi.setFromMatrixColumn(t,2).length();return e[0]=n[0]*s,e[1]=n[1]*s,e[2]=n[2]*s,e[3]=0,e[4]=n[4]*r,e[5]=n[5]*r,e[6]=n[6]*r,e[7]=0,e[8]=n[8]*a,e[9]=n[9]*a,e[10]=n[10]*a,e[11]=0,e[12]=0,e[13]=0,e[14]=0,e[15]=1,this}makeRotationFromEuler(t){let e=this.elements,n=t.x,s=t.y,r=t.z,a=Math.cos(n),o=Math.sin(n),l=Math.cos(s),c=Math.sin(s),d=Math.cos(r),p=Math.sin(r);if(t.order==="XYZ"){let h=a*d,u=a*p,g=o*d,v=o*p;e[0]=l*d,e[4]=-l*p,e[8]=c,e[1]=u+g*c,e[5]=h-v*c,e[9]=-o*l,e[2]=v-h*c,e[6]=g+u*c,e[10]=a*l}else if(t.order==="YXZ"){let h=l*d,u=l*p,g=c*d,v=c*p;e[0]=h+v*o,e[4]=g*o-u,e[8]=a*c,e[1]=a*p,e[5]=a*d,e[9]=-o,e[2]=u*o-g,e[6]=v+h*o,e[10]=a*l}else if(t.order==="ZXY"){let h=l*d,u=l*p,g=c*d,v=c*p;e[0]=h-v*o,e[4]=-a*p,e[8]=g+u*o,e[1]=u+g*o,e[5]=a*d,e[9]=v-h*o,e[2]=-a*c,e[6]=o,e[10]=a*l}else if(t.order==="ZYX"){let h=a*d,u=a*p,g=o*d,v=o*p;e[0]=l*d,e[4]=g*c-u,e[8]=h*c+v,e[1]=l*p,e[5]=v*c+h,e[9]=u*c-g,e[2]=-c,e[6]=o*l,e[10]=a*l}else if(t.order==="YZX"){let h=a*l,u=a*c,g=o*l,v=o*c;e[0]=l*d,e[4]=v-h*p,e[8]=g*p+u,e[1]=p,e[5]=a*d,e[9]=-o*d,e[2]=-c*d,e[6]=u*p+g,e[10]=h-v*p}else if(t.order==="XZY"){let h=a*l,u=a*c,g=o*l,v=o*c;e[0]=l*d,e[4]=-p,e[8]=c*d,e[1]=h*p+v,e[5]=a*d,e[9]=u*p-g,e[2]=g*p-u,e[6]=o*d,e[10]=v*p+h}return e[3]=0,e[7]=0,e[11]=0,e[12]=0,e[13]=0,e[14]=0,e[15]=1,this}makeRotationFromQuaternion(t){return this.compose(Nf,t,If)}lookAt(t,e,n){let s=this.elements;return cn.subVectors(t,e),cn.lengthSq()===0&&(cn.z=1),cn.normalize(),ii.crossVectors(n,cn),ii.lengthSq()===0&&(Math.abs(n.z)===1?cn.x+=1e-4:cn.z+=1e-4,cn.normalize(),ii.crossVectors(n,cn)),ii.normalize(),Sr.crossVectors(cn,ii),s[0]=ii.x,s[4]=Sr.x,s[8]=cn.x,s[1]=ii.y,s[5]=Sr.y,s[9]=cn.y,s[2]=ii.z,s[6]=Sr.z,s[10]=cn.z,this}multiply(t){return this.multiplyMatrices(this,t)}premultiply(t){return this.multiplyMatrices(t,this)}multiplyMatrices(t,e){let n=t.elements,s=e.elements,r=this.elements,a=n[0],o=n[4],l=n[8],c=n[12],d=n[1],p=n[5],h=n[9],u=n[13],g=n[2],v=n[6],m=n[10],f=n[14],M=n[3],C=n[7],T=n[11],R=n[15],A=s[0],x=s[4],S=s[8],B=s[12],I=s[1],F=s[5],V=s[9],K=s[13],N=s[2],W=s[6],j=s[10],q=s[14],st=s[3],Y=s[7],nt=s[11],it=s[15];return r[0]=a*A+o*I+l*N+c*st,r[4]=a*x+o*F+l*W+c*Y,r[8]=a*S+o*V+l*j+c*nt,r[12]=a*B+o*K+l*q+c*it,r[1]=d*A+p*I+h*N+u*st,r[5]=d*x+p*F+h*W+u*Y,r[9]=d*S+p*V+h*j+u*nt,r[13]=d*B+p*K+h*q+u*it,r[2]=g*A+v*I+m*N+f*st,r[6]=g*x+v*F+m*W+f*Y,r[10]=g*S+v*V+m*j+f*nt,r[14]=g*B+v*K+m*q+f*it,r[3]=M*A+C*I+T*N+R*st,r[7]=M*x+C*F+T*W+R*Y,r[11]=M*S+C*V+T*j+R*nt,r[15]=M*B+C*K+T*q+R*it,this}multiplyScalar(t){let e=this.elements;return e[0]*=t,e[4]*=t,e[8]*=t,e[12]*=t,e[1]*=t,e[5]*=t,e[9]*=t,e[13]*=t,e[2]*=t,e[6]*=t,e[10]*=t,e[14]*=t,e[3]*=t,e[7]*=t,e[11]*=t,e[15]*=t,this}determinant(){let t=this.elements,e=t[0],n=t[4],s=t[8],r=t[12],a=t[1],o=t[5],l=t[9],c=t[13],d=t[2],p=t[6],h=t[10],u=t[14],g=t[3],v=t[7],m=t[11],f=t[15],M=l*u-c*h,C=o*u-c*p,T=o*h-l*p,R=a*u-c*d,A=a*h-l*d,x=a*p-o*d;return e*(v*M-m*C+f*T)-n*(g*M-m*R+f*A)+s*(g*C-v*R+f*x)-r*(g*T-v*A+m*x)}determinantAffine(){let t=this.elements,e=t[0],n=t[4],s=t[8],r=t[1],a=t[5],o=t[9],l=t[2],c=t[6],d=t[10];return e*(a*d-o*c)-n*(r*d-o*l)+s*(r*c-a*l)}transpose(){let t=this.elements,e;return e=t[1],t[1]=t[4],t[4]=e,e=t[2],t[2]=t[8],t[8]=e,e=t[6],t[6]=t[9],t[9]=e,e=t[3],t[3]=t[12],t[12]=e,e=t[7],t[7]=t[13],t[13]=e,e=t[11],t[11]=t[14],t[14]=e,this}setPosition(t,e,n){let s=this.elements;return t.isVector3?(s[12]=t.x,s[13]=t.y,s[14]=t.z):(s[12]=t,s[13]=e,s[14]=n),this}invert(){let t=this.elements,e=t[0],n=t[1],s=t[2],r=t[3],a=t[4],o=t[5],l=t[6],c=t[7],d=t[8],p=t[9],h=t[10],u=t[11],g=t[12],v=t[13],m=t[14],f=t[15],M=e*o-n*a,C=e*l-s*a,T=e*c-r*a,R=n*l-s*o,A=n*c-r*o,x=s*c-r*l,S=d*v-p*g,B=d*m-h*g,I=d*f-u*g,F=p*m-h*v,V=p*f-u*v,K=h*f-u*m,N=M*K-C*V+T*F+R*I-A*B+x*S;if(N===0)return this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);let W=1/N;return t[0]=(o*K-l*V+c*F)*W,t[1]=(s*V-n*K-r*F)*W,t[2]=(v*x-m*A+f*R)*W,t[3]=(h*A-p*x-u*R)*W,t[4]=(l*I-a*K-c*B)*W,t[5]=(e*K-s*I+r*B)*W,t[6]=(m*T-g*x-f*C)*W,t[7]=(d*x-h*T+u*C)*W,t[8]=(a*V-o*I+c*S)*W,t[9]=(n*I-e*V-r*S)*W,t[10]=(g*A-v*T+f*M)*W,t[11]=(p*T-d*A-u*M)*W,t[12]=(o*B-a*F-l*S)*W,t[13]=(e*F-n*B+s*S)*W,t[14]=(v*C-g*R-m*M)*W,t[15]=(d*R-p*C+h*M)*W,this}scale(t){let e=this.elements,n=t.x,s=t.y,r=t.z;return e[0]*=n,e[4]*=s,e[8]*=r,e[1]*=n,e[5]*=s,e[9]*=r,e[2]*=n,e[6]*=s,e[10]*=r,e[3]*=n,e[7]*=s,e[11]*=r,this}getMaxScaleOnAxis(){let t=this.elements,e=t[0]*t[0]+t[1]*t[1]+t[2]*t[2],n=t[4]*t[4]+t[5]*t[5]+t[6]*t[6],s=t[8]*t[8]+t[9]*t[9]+t[10]*t[10];return Math.sqrt(Math.max(e,n,s))}makeTranslation(t,e,n){return t.isVector3?this.set(1,0,0,t.x,0,1,0,t.y,0,0,1,t.z,0,0,0,1):this.set(1,0,0,t,0,1,0,e,0,0,1,n,0,0,0,1),this}makeRotationX(t){let e=Math.cos(t),n=Math.sin(t);return this.set(1,0,0,0,0,e,-n,0,0,n,e,0,0,0,0,1),this}makeRotationY(t){let e=Math.cos(t),n=Math.sin(t);return this.set(e,0,n,0,0,1,0,0,-n,0,e,0,0,0,0,1),this}makeRotationZ(t){let e=Math.cos(t),n=Math.sin(t);return this.set(e,-n,0,0,n,e,0,0,0,0,1,0,0,0,0,1),this}makeRotationAxis(t,e){let n=Math.cos(e),s=Math.sin(e),r=1-n,a=t.x,o=t.y,l=t.z,c=r*a,d=r*o;return this.set(c*a+n,c*o-s*l,c*l+s*o,0,c*o+s*l,d*o+n,d*l-s*a,0,c*l-s*o,d*l+s*a,r*l*l+n,0,0,0,0,1),this}makeScale(t,e,n){return this.set(t,0,0,0,0,e,0,0,0,0,n,0,0,0,0,1),this}makeShear(t,e,n,s,r,a){return this.set(1,n,r,0,t,1,a,0,e,s,1,0,0,0,0,1),this}compose(t,e,n){let s=this.elements,r=e._x,a=e._y,o=e._z,l=e._w,c=r+r,d=a+a,p=o+o,h=r*c,u=r*d,g=r*p,v=a*d,m=a*p,f=o*p,M=l*c,C=l*d,T=l*p,R=n.x,A=n.y,x=n.z;return s[0]=(1-(v+f))*R,s[1]=(u+T)*R,s[2]=(g-C)*R,s[3]=0,s[4]=(u-T)*A,s[5]=(1-(h+f))*A,s[6]=(m+M)*A,s[7]=0,s[8]=(g+C)*x,s[9]=(m-M)*x,s[10]=(1-(h+v))*x,s[11]=0,s[12]=t.x,s[13]=t.y,s[14]=t.z,s[15]=1,this}decompose(t,e,n){let s=this.elements;t.x=s[12],t.y=s[13],t.z=s[14];let r=this.determinantAffine();if(r===0)return n.set(1,1,1),e.identity(),this;let a=zi.set(s[0],s[1],s[2]).length(),o=zi.set(s[4],s[5],s[6]).length(),l=zi.set(s[8],s[9],s[10]).length();r<0&&(a=-a),Sn.copy(this);let c=1/a,d=1/o,p=1/l;return Sn.elements[0]*=c,Sn.elements[1]*=c,Sn.elements[2]*=c,Sn.elements[4]*=d,Sn.elements[5]*=d,Sn.elements[6]*=d,Sn.elements[8]*=p,Sn.elements[9]*=p,Sn.elements[10]*=p,e.setFromRotationMatrix(Sn),n.x=a,n.y=o,n.z=l,this}makePerspective(t,e,n,s,r,a,o=_n,l=!1){let c=this.elements,d=2*r/(e-t),p=2*r/(n-s),h=(e+t)/(e-t),u=(n+s)/(n-s),g,v;if(l)g=r/(a-r),v=a*r/(a-r);else if(o===_n)g=-(a+r)/(a-r),v=-2*a*r/(a-r);else if(o===es)g=-a/(a-r),v=-a*r/(a-r);else throw new Error("THREE.Matrix4.makePerspective(): Invalid coordinate system: "+o);return c[0]=d,c[4]=0,c[8]=h,c[12]=0,c[1]=0,c[5]=p,c[9]=u,c[13]=0,c[2]=0,c[6]=0,c[10]=g,c[14]=v,c[3]=0,c[7]=0,c[11]=-1,c[15]=0,this}makeOrthographic(t,e,n,s,r,a,o=_n,l=!1){let c=this.elements,d=2/(e-t),p=2/(n-s),h=-(e+t)/(e-t),u=-(n+s)/(n-s),g,v;if(l)g=1/(a-r),v=a/(a-r);else if(o===_n)g=-2/(a-r),v=-(a+r)/(a-r);else if(o===es)g=-1/(a-r),v=-r/(a-r);else throw new Error("THREE.Matrix4.makeOrthographic(): Invalid coordinate system: "+o);return c[0]=d,c[4]=0,c[8]=0,c[12]=h,c[1]=0,c[5]=p,c[9]=0,c[13]=u,c[2]=0,c[6]=0,c[10]=g,c[14]=v,c[3]=0,c[7]=0,c[11]=0,c[15]=1,this}equals(t){let e=this.elements,n=t.elements;for(let s=0;s<16;s++)if(e[s]!==n[s])return!1;return!0}fromArray(t,e=0){for(let n=0;n<16;n++)this.elements[n]=t[n+e];return this}toArray(t=[],e=0){let n=this.elements;return t[e]=n[0],t[e+1]=n[1],t[e+2]=n[2],t[e+3]=n[3],t[e+4]=n[4],t[e+5]=n[5],t[e+6]=n[6],t[e+7]=n[7],t[e+8]=n[8],t[e+9]=n[9],t[e+10]=n[10],t[e+11]=n[11],t[e+12]=n[12],t[e+13]=n[13],t[e+14]=n[14],t[e+15]=n[15],t}},zi=new O,Sn=new ye,Nf=new O(0,0,0),If=new O(1,1,1),ii=new O,Sr=new O,cn=new O,Wc=new ye,Xc=new un,Kn=class i{constructor(t=0,e=0,n=0,s=i.DEFAULT_ORDER){this.isEuler=!0,this._x=t,this._y=e,this._z=n,this._order=s}get x(){return this._x}set x(t){this._x=t,this._onChangeCallback()}get y(){return this._y}set y(t){this._y=t,this._onChangeCallback()}get z(){return this._z}set z(t){this._z=t,this._onChangeCallback()}get order(){return this._order}set order(t){this._order=t,this._onChangeCallback()}set(t,e,n,s=this._order){return this._x=t,this._y=e,this._z=n,this._order=s,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._order)}copy(t){return this._x=t._x,this._y=t._y,this._z=t._z,this._order=t._order,this._onChangeCallback(),this}setFromRotationMatrix(t,e=this._order,n=!0){let s=t.elements,r=s[0],a=s[4],o=s[8],l=s[1],c=s[5],d=s[9],p=s[2],h=s[6],u=s[10];switch(e){case"XYZ":this._y=Math.asin(Qt(o,-1,1)),Math.abs(o)<.9999999?(this._x=Math.atan2(-d,u),this._z=Math.atan2(-a,r)):(this._x=Math.atan2(h,c),this._z=0);break;case"YXZ":this._x=Math.asin(-Qt(d,-1,1)),Math.abs(d)<.9999999?(this._y=Math.atan2(o,u),this._z=Math.atan2(l,c)):(this._y=Math.atan2(-p,r),this._z=0);break;case"ZXY":this._x=Math.asin(Qt(h,-1,1)),Math.abs(h)<.9999999?(this._y=Math.atan2(-p,u),this._z=Math.atan2(-a,c)):(this._y=0,this._z=Math.atan2(l,r));break;case"ZYX":this._y=Math.asin(-Qt(p,-1,1)),Math.abs(p)<.9999999?(this._x=Math.atan2(h,u),this._z=Math.atan2(l,r)):(this._x=0,this._z=Math.atan2(-a,c));break;case"YZX":this._z=Math.asin(Qt(l,-1,1)),Math.abs(l)<.9999999?(this._x=Math.atan2(-d,c),this._y=Math.atan2(-p,r)):(this._x=0,this._y=Math.atan2(o,u));break;case"XZY":this._z=Math.asin(-Qt(a,-1,1)),Math.abs(a)<.9999999?(this._x=Math.atan2(h,c),this._y=Math.atan2(o,r)):(this._x=Math.atan2(-d,u),this._y=0);break;default:Ft("Euler: .setFromRotationMatrix() encountered an unknown order: "+e)}return this._order=e,n===!0&&this._onChangeCallback(),this}setFromQuaternion(t,e,n){return Wc.makeRotationFromQuaternion(t),this.setFromRotationMatrix(Wc,e,n)}setFromVector3(t,e=this._order){return this.set(t.x,t.y,t.z,e)}reorder(t){return Xc.setFromEuler(this),this.setFromQuaternion(Xc,t)}equals(t){return t._x===this._x&&t._y===this._y&&t._z===this._z&&t._order===this._order}fromArray(t){return this._x=t[0],this._y=t[1],this._z=t[2],t[3]!==void 0&&(this._order=t[3]),this._onChangeCallback(),this}toArray(t=[],e=0){return t[e]=this._x,t[e+1]=this._y,t[e+2]=this._z,t[e+3]=this._order,t}_onChange(t){return this._onChangeCallback=t,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._order}};Kn.DEFAULT_ORDER="XYZ";var Fs=class{constructor(){this.mask=1}set(t){this.mask=(1<<t|0)>>>0}enable(t){this.mask|=1<<t|0}enableAll(){this.mask=-1}toggle(t){this.mask^=1<<t|0}disable(t){this.mask&=~(1<<t|0)}disableAll(){this.mask=0}test(t){return(this.mask&t.mask)!==0}isEnabled(t){return(this.mask&(1<<t|0))!==0}},Lf=0,qc=new O,Gi=new un,Gn=new ye,wr=new O,ws=new O,Df=new O,Uf=new un,Yc=new O(1,0,0),Zc=new O(0,1,0),Kc=new O(0,0,1),Jc={type:"added"},Ff={type:"removed"},Vi={type:"childadded",child:null},Oo={type:"childremoved",child:null},Ve=class i extends En{constructor(){super(),this.isObject3D=!0,Object.defineProperty(this,"id",{value:Lf++}),this.uuid=ps(),this.name="",this.type="Object3D",this.parent=null,this.children=[],this.up=i.DEFAULT_UP.clone();let t=new O,e=new Kn,n=new un,s=new O(1,1,1);function r(){n.setFromEuler(e,!1)}function a(){e.setFromQuaternion(n,void 0,!1)}e._onChange(r),n._onChange(a),Object.defineProperties(this,{position:{configurable:!0,enumerable:!0,value:t},rotation:{configurable:!0,enumerable:!0,value:e},quaternion:{configurable:!0,enumerable:!0,value:n},scale:{configurable:!0,enumerable:!0,value:s},modelViewMatrix:{value:new ye},normalMatrix:{value:new Vt}}),this.matrix=new ye,this.matrixWorld=new ye,this.matrixAutoUpdate=i.DEFAULT_MATRIX_AUTO_UPDATE,this.matrixWorldAutoUpdate=i.DEFAULT_MATRIX_WORLD_AUTO_UPDATE,this.matrixWorldNeedsUpdate=!1,this.layers=new Fs,this.visible=!0,this.castShadow=!1,this.receiveShadow=!1,this.frustumCulled=!0,this.renderOrder=0,this.animations=[],this.customDepthMaterial=void 0,this.customDistanceMaterial=void 0,this.static=!1,this.userData={},this.pivot=null}onBeforeShadow(){}onAfterShadow(){}onBeforeRender(){}onAfterRender(){}applyMatrix4(t){this.matrixAutoUpdate&&this.updateMatrix(),this.matrix.premultiply(t),this.matrix.decompose(this.position,this.quaternion,this.scale),this.pivot!==null&&this.position.copy(this.pivot).applyMatrix4(this.matrix).sub(this.pivot)}applyQuaternion(t){return this.quaternion.premultiply(t),this}setRotationFromAxisAngle(t,e){this.quaternion.setFromAxisAngle(t,e)}setRotationFromEuler(t){this.quaternion.setFromEuler(t,!0)}setRotationFromMatrix(t){this.quaternion.setFromRotationMatrix(t)}setRotationFromQuaternion(t){this.quaternion.copy(t)}rotateOnAxis(t,e){return Gi.setFromAxisAngle(t,e),this.quaternion.multiply(Gi),this}rotateOnWorldAxis(t,e){return Gi.setFromAxisAngle(t,e),this.quaternion.premultiply(Gi),this}rotateX(t){return this.rotateOnAxis(Yc,t)}rotateY(t){return this.rotateOnAxis(Zc,t)}rotateZ(t){return this.rotateOnAxis(Kc,t)}translateOnAxis(t,e){return qc.copy(t).applyQuaternion(this.quaternion),this.position.add(qc.multiplyScalar(e)),this}translateX(t){return this.translateOnAxis(Yc,t)}translateY(t){return this.translateOnAxis(Zc,t)}translateZ(t){return this.translateOnAxis(Kc,t)}localToWorld(t){return this.updateWorldMatrix(!0,!1),t.applyMatrix4(this.matrixWorld)}worldToLocal(t){return this.updateWorldMatrix(!0,!1),t.applyMatrix4(Gn.copy(this.matrixWorld).invert())}lookAt(t,e,n){t.isVector3?wr.copy(t):wr.set(t,e,n);let s=this.parent;this.updateWorldMatrix(!0,!1),ws.setFromMatrixPosition(this.matrixWorld),this.isCamera||this.isLight?Gn.lookAt(ws,wr,this.up):Gn.lookAt(wr,ws,this.up),this.quaternion.setFromRotationMatrix(Gn),s&&(Gn.extractRotation(s.matrixWorld),Gi.setFromRotationMatrix(Gn),this.quaternion.premultiply(Gi.invert()))}add(t){if(arguments.length>1){for(let e=0;e<arguments.length;e++)this.add(arguments[e]);return this}return t===this?(zt("Object3D.add: object can't be added as a child of itself.",t),this):(t&&t.isObject3D?(t.removeFromParent(),t.parent=this,this.children.push(t),t.dispatchEvent(Jc),Vi.child=t,this.dispatchEvent(Vi),Vi.child=null):zt("Object3D.add: object not an instance of THREE.Object3D.",t),this)}remove(t){if(arguments.length>1){for(let n=0;n<arguments.length;n++)this.remove(arguments[n]);return this}let e=this.children.indexOf(t);return e!==-1&&(t.parent=null,this.children.splice(e,1),t.dispatchEvent(Ff),Oo.child=t,this.dispatchEvent(Oo),Oo.child=null),this}removeFromParent(){let t=this.parent;return t!==null&&t.remove(this),this}clear(){return this.remove(...this.children)}attach(t){return this.updateWorldMatrix(!0,!1),Gn.copy(this.matrixWorld).invert(),t.parent!==null&&(t.parent.updateWorldMatrix(!0,!1),Gn.multiply(t.parent.matrixWorld)),t.applyMatrix4(Gn),t.removeFromParent(),t.parent=this,this.children.push(t),t.updateWorldMatrix(!1,!0),t.dispatchEvent(Jc),Vi.child=t,this.dispatchEvent(Vi),Vi.child=null,this}getObjectById(t){return this.getObjectByProperty("id",t)}getObjectByName(t){return this.getObjectByProperty("name",t)}getObjectByProperty(t,e){if(this[t]===e)return this;for(let n=0,s=this.children.length;n<s;n++){let a=this.children[n].getObjectByProperty(t,e);if(a!==void 0)return a}}getObjectsByProperty(t,e,n=[]){this[t]===e&&n.push(this);let s=this.children;for(let r=0,a=s.length;r<a;r++)s[r].getObjectsByProperty(t,e,n);return n}getWorldPosition(t){return this.updateWorldMatrix(!0,!1),t.setFromMatrixPosition(this.matrixWorld)}getWorldQuaternion(t){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(ws,t,Df),t}getWorldScale(t){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(ws,Uf,t),t}getWorldDirection(t){this.updateWorldMatrix(!0,!1);let e=this.matrixWorld.elements;return t.set(e[8],e[9],e[10]).normalize()}raycast(){}intersectsFrustum(){return!0}traverse(t){t(this);let e=this.children;for(let n=0,s=e.length;n<s;n++)e[n].traverse(t)}traverseVisible(t){if(this.visible===!1)return;t(this);let e=this.children;for(let n=0,s=e.length;n<s;n++)e[n].traverseVisible(t)}traverseAncestors(t){let e=this.parent;e!==null&&(t(e),e.traverseAncestors(t))}updateMatrix(){this.matrix.compose(this.position,this.quaternion,this.scale);let t=this.pivot;if(t!==null){let e=t.x,n=t.y,s=t.z,r=this.matrix.elements;r[12]+=e-r[0]*e-r[4]*n-r[8]*s,r[13]+=n-r[1]*e-r[5]*n-r[9]*s,r[14]+=s-r[2]*e-r[6]*n-r[10]*s}this.matrixWorldNeedsUpdate=!0}updateMatrixWorld(t){this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||t)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,t=!0);let e=this.children;for(let n=0,s=e.length;n<s;n++)e[n].updateMatrixWorld(t)}updateWorldMatrix(t,e,n=!1){let s=this.parent;if(t===!0&&s!==null&&s.updateWorldMatrix(!0,!1),this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||n)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,n=!0),e===!0){let r=this.children;for(let a=0,o=r.length;a<o;a++)r[a].updateWorldMatrix(!1,!0,n)}}toJSON(t){let e=t===void 0||typeof t=="string",n={};e&&(t={geometries:{},materials:{},textures:{},images:{},shapes:{},skeletons:{},animations:{},nodes:{}},n.metadata={version:4.7,type:"Object",generator:"Object3D.toJSON"});let s={};s.uuid=this.uuid,s.type=this.type,s.name=this.name,s.castShadow=this.castShadow,s.receiveShadow=this.receiveShadow,s.visible=this.visible,s.frustumCulled=this.frustumCulled,s.renderOrder=this.renderOrder,s.static=this.static,s.matrixAutoUpdate=this.matrixAutoUpdate,Object.keys(this.userData).length>0&&(s.userData=this.userData),s.layers=this.layers.mask,s.matrix=this.matrix.toArray(),s.up=this.up.toArray(),this.pivot!==null&&(s.pivot=this.pivot.toArray()),this.morphTargetDictionary!==void 0&&(s.morphTargetDictionary=Object.assign({},this.morphTargetDictionary)),this.morphTargetInfluences!==void 0&&(s.morphTargetInfluences=this.morphTargetInfluences.slice()),this.isInstancedMesh&&(s.type="InstancedMesh",s.count=this.count,s.instanceMatrix=this.instanceMatrix.toJSON(),this.instanceColor!==null&&(s.instanceColor=this.instanceColor.toJSON())),this.isBatchedMesh&&(s.type="BatchedMesh",s.perObjectFrustumCulled=this.perObjectFrustumCulled,s.sortObjects=this.sortObjects,s.drawRanges=this._drawRanges,s.reservedRanges=this._reservedRanges,s.geometryInfo=this._geometryInfo.map(o=>({...o,boundingBox:o.boundingBox?o.boundingBox.toJSON():void 0,boundingSphere:o.boundingSphere?o.boundingSphere.toJSON():void 0})),s.instanceInfo=this._instanceInfo.map(o=>({...o})),s.availableInstanceIds=this._availableInstanceIds.slice(),s.availableGeometryIds=this._availableGeometryIds.slice(),s.nextIndexStart=this._nextIndexStart,s.nextVertexStart=this._nextVertexStart,s.geometryCount=this._geometryCount,s.maxInstanceCount=this._maxInstanceCount,s.maxVertexCount=this._maxVertexCount,s.maxIndexCount=this._maxIndexCount,s.geometryInitialized=this._geometryInitialized,s.matricesTexture=this._matricesTexture.toJSON(t),s.indirectTexture=this._indirectTexture.toJSON(t),this._colorsTexture!==null&&(s.colorsTexture=this._colorsTexture.toJSON(t)),this.boundingSphere!==null&&(s.boundingSphere=this.boundingSphere.toJSON()),this.boundingBox!==null&&(s.boundingBox=this.boundingBox.toJSON()));function r(o,l){return o[l.uuid]===void 0&&(o[l.uuid]=l.toJSON(t)),l.uuid}if(this.isScene)this.background&&(this.background.isColor?s.background=this.background.toJSON():this.background.isTexture&&(s.background=this.background.toJSON(t).uuid)),this.environment&&this.environment.isTexture&&this.environment.isRenderTargetTexture!==!0&&(s.environment=this.environment.toJSON(t).uuid);else if(this.isMesh||this.isLine||this.isPoints){s.geometry=r(t.geometries,this.geometry);let o=this.geometry.parameters;if(o!==void 0&&o.shapes!==void 0){let l=o.shapes;if(Array.isArray(l))for(let c=0,d=l.length;c<d;c++){let p=l[c];r(t.shapes,p)}else r(t.shapes,l)}}if(this.isSkinnedMesh&&(s.bindMode=this.bindMode,s.bindMatrix=this.bindMatrix.toArray(),this.skeleton!==void 0&&(r(t.skeletons,this.skeleton),s.skeleton=this.skeleton.uuid)),this.material!==void 0)if(Array.isArray(this.material)){let o=[];for(let l=0,c=this.material.length;l<c;l++)o.push(r(t.materials,this.material[l]));s.material=o}else s.material=r(t.materials,this.material);if(this.children.length>0){s.children=[];for(let o=0;o<this.children.length;o++)s.children.push(this.children[o].toJSON(t).object)}if(this.animations.length>0){s.animations=[];for(let o=0;o<this.animations.length;o++){let l=this.animations[o];s.animations.push(r(t.animations,l))}}if(e){let o=a(t.geometries),l=a(t.materials),c=a(t.textures),d=a(t.images),p=a(t.shapes),h=a(t.skeletons),u=a(t.animations),g=a(t.nodes);o.length>0&&(n.geometries=o),l.length>0&&(n.materials=l),c.length>0&&(n.textures=c),d.length>0&&(n.images=d),p.length>0&&(n.shapes=p),h.length>0&&(n.skeletons=h),u.length>0&&(n.animations=u),g.length>0&&(n.nodes=g)}return n.object=s,n;function a(o){let l=[];for(let c in o){let d=o[c];delete d.metadata,l.push(d)}return l}}clone(t){return new this.constructor().copy(this,t)}copy(t,e=!0){if(this.name=t.name,this.up.copy(t.up),this.position.copy(t.position),this.rotation.order=t.rotation.order,this.quaternion.copy(t.quaternion),this.scale.copy(t.scale),this.pivot=t.pivot!==null?t.pivot.clone():null,this.matrix.copy(t.matrix),this.matrixWorld.copy(t.matrixWorld),this.matrixAutoUpdate=t.matrixAutoUpdate,this.matrixWorldAutoUpdate=t.matrixWorldAutoUpdate,this.matrixWorldNeedsUpdate=t.matrixWorldNeedsUpdate,this.layers.mask=t.layers.mask,this.visible=t.visible,this.castShadow=t.castShadow,this.receiveShadow=t.receiveShadow,this.frustumCulled=t.frustumCulled,this.renderOrder=t.renderOrder,this.static=t.static,this.animations=t.animations.slice(),this.userData=JSON.parse(JSON.stringify(t.userData)),e===!0)for(let n=0;n<t.children.length;n++){let s=t.children[n];this.add(s.clone())}return this}dispose(){this.dispatchEvent({type:"dispose"})}};Ve.DEFAULT_UP=new O(0,1,0);Ve.DEFAULT_MATRIX_AUTO_UPDATE=!0;Ve.DEFAULT_MATRIX_WORLD_AUTO_UPDATE=!0;var Dn=class extends Ve{constructor(){super(),this.isGroup=!0,this.type="Group"}},Of={type:"move"},rs=class{constructor(){this._targetRay=null,this._grip=null,this._hand=null}getHandSpace(){return this._hand===null&&(this._hand=new Dn,this._hand.matrixAutoUpdate=!1,this._hand.visible=!1,this._hand.joints={},this._hand.inputState={pinching:!1}),this._hand}getTargetRaySpace(){return this._targetRay===null&&(this._targetRay=new Dn,this._targetRay.matrixAutoUpdate=!1,this._targetRay.visible=!1,this._targetRay.hasLinearVelocity=!1,this._targetRay.linearVelocity=new O,this._targetRay.hasAngularVelocity=!1,this._targetRay.angularVelocity=new O),this._targetRay}getGripSpace(){return this._grip===null&&(this._grip=new Dn,this._grip.matrixAutoUpdate=!1,this._grip.visible=!1,this._grip.hasLinearVelocity=!1,this._grip.linearVelocity=new O,this._grip.hasAngularVelocity=!1,this._grip.angularVelocity=new O,this._grip.eventsEnabled=!1),this._grip}dispatchEvent(t){return this._targetRay!==null&&this._targetRay.dispatchEvent(t),this._grip!==null&&this._grip.dispatchEvent(t),this._hand!==null&&this._hand.dispatchEvent(t),this}connect(t){if(t&&t.hand){let e=this._hand;if(e)for(let n of t.hand.values())this._getHandJoint(e,n)}return this.dispatchEvent({type:"connected",data:t}),this}disconnect(t){return this.dispatchEvent({type:"disconnected",data:t}),this._targetRay!==null&&(this._targetRay.visible=!1),this._grip!==null&&(this._grip.visible=!1),this._hand!==null&&(this._hand.visible=!1),this}update(t,e,n){let s=null,r=null,a=null,o=this._targetRay,l=this._grip,c=this._hand;if(t&&e.session.visibilityState!=="visible-blurred"){if(c&&t.hand){a=!0;for(let v of t.hand.values()){let m=e.getJointPose(v,n),f=this._getHandJoint(c,v);m!==null&&(f.matrix.fromArray(m.transform.matrix),f.matrix.decompose(f.position,f.quaternion,f.scale),f.matrixWorldNeedsUpdate=!0,f.jointRadius=m.radius),f.visible=m!==null}let d=c.joints["index-finger-tip"],p=c.joints["thumb-tip"],h=d.position.distanceTo(p.position),u=.02,g=.005;c.inputState.pinching&&h>u+g?(c.inputState.pinching=!1,this.dispatchEvent({type:"pinchend",handedness:t.handedness,target:this})):!c.inputState.pinching&&h<=u-g&&(c.inputState.pinching=!0,this.dispatchEvent({type:"pinchstart",handedness:t.handedness,target:this}))}else l!==null&&t.gripSpace&&(r=e.getPose(t.gripSpace,n),r!==null&&(l.matrix.fromArray(r.transform.matrix),l.matrix.decompose(l.position,l.quaternion,l.scale),l.matrixWorldNeedsUpdate=!0,r.linearVelocity?(l.hasLinearVelocity=!0,l.linearVelocity.copy(r.linearVelocity)):l.hasLinearVelocity=!1,r.angularVelocity?(l.hasAngularVelocity=!0,l.angularVelocity.copy(r.angularVelocity)):l.hasAngularVelocity=!1,l.eventsEnabled&&l.dispatchEvent({type:"gripUpdated",data:t,target:this})));o!==null&&(s=e.getPose(t.targetRaySpace,n),s===null&&r!==null&&(s=r),s!==null&&(o.matrix.fromArray(s.transform.matrix),o.matrix.decompose(o.position,o.quaternion,o.scale),o.matrixWorldNeedsUpdate=!0,s.linearVelocity?(o.hasLinearVelocity=!0,o.linearVelocity.copy(s.linearVelocity)):o.hasLinearVelocity=!1,s.angularVelocity?(o.hasAngularVelocity=!0,o.angularVelocity.copy(s.angularVelocity)):o.hasAngularVelocity=!1,this.dispatchEvent(Of)))}return o!==null&&(o.visible=s!==null),l!==null&&(l.visible=r!==null),c!==null&&(c.visible=a!==null),this}_getHandJoint(t,e){if(t.joints[e.jointName]===void 0){let n=new Dn;n.matrixAutoUpdate=!1,n.visible=!1,t.joints[e.jointName]=n,t.add(n)}return t.joints[e.jointName]}},jh={aliceblue:15792383,antiquewhite:16444375,aqua:65535,aquamarine:8388564,azure:15794175,beige:16119260,bisque:16770244,black:0,blanchedalmond:16772045,blue:255,blueviolet:9055202,brown:10824234,burlywood:14596231,cadetblue:6266528,chartreuse:8388352,chocolate:13789470,coral:16744272,cornflowerblue:6591981,cornsilk:16775388,crimson:14423100,cyan:65535,darkblue:139,darkcyan:35723,darkgoldenrod:12092939,darkgray:11119017,darkgreen:25600,darkgrey:11119017,darkkhaki:12433259,darkmagenta:9109643,darkolivegreen:5597999,darkorange:16747520,darkorchid:10040012,darkred:9109504,darksalmon:15308410,darkseagreen:9419919,darkslateblue:4734347,darkslategray:3100495,darkslategrey:3100495,darkturquoise:52945,darkviolet:9699539,deeppink:16716947,deepskyblue:49151,dimgray:6908265,dimgrey:6908265,dodgerblue:2003199,firebrick:11674146,floralwhite:16775920,forestgreen:2263842,fuchsia:16711935,gainsboro:14474460,ghostwhite:16316671,gold:16766720,goldenrod:14329120,gray:8421504,green:32768,greenyellow:11403055,grey:8421504,honeydew:15794160,hotpink:16738740,indianred:13458524,indigo:4915330,ivory:16777200,khaki:15787660,lavender:15132410,lavenderblush:16773365,lawngreen:8190976,lemonchiffon:16775885,lightblue:11393254,lightcoral:15761536,lightcyan:14745599,lightgoldenrodyellow:16448210,lightgray:13882323,lightgreen:9498256,lightgrey:13882323,lightpink:16758465,lightsalmon:16752762,lightseagreen:2142890,lightskyblue:8900346,lightslategray:7833753,lightslategrey:7833753,lightsteelblue:11584734,lightyellow:16777184,lime:65280,limegreen:3329330,linen:16445670,magenta:16711935,maroon:8388608,mediumaquamarine:6737322,mediumblue:205,mediumorchid:12211667,mediumpurple:9662683,mediumseagreen:3978097,mediumslateblue:8087790,mediumspringgreen:64154,mediumturquoise:4772300,mediumvioletred:13047173,midnightblue:1644912,mintcream:16121850,mistyrose:16770273,moccasin:16770229,navajowhite:16768685,navy:128,oldlace:16643558,olive:8421376,olivedrab:7048739,orange:16753920,orangered:16729344,orchid:14315734,palegoldenrod:15657130,palegreen:10025880,paleturquoise:11529966,palevioletred:14381203,papayawhip:16773077,peachpuff:16767673,peru:13468991,pink:16761035,plum:14524637,powderblue:11591910,purple:8388736,rebeccapurple:6697881,red:16711680,rosybrown:12357519,royalblue:4286945,saddlebrown:9127187,salmon:16416882,sandybrown:16032864,seagreen:3050327,seashell:16774638,sienna:10506797,silver:12632256,skyblue:8900331,slateblue:6970061,slategray:7372944,slategrey:7372944,snow:16775930,springgreen:65407,steelblue:4620980,tan:13808780,teal:32896,thistle:14204888,tomato:16737095,turquoise:4251856,violet:15631086,wheat:16113331,white:16777215,whitesmoke:16119285,yellow:16776960,yellowgreen:10145074},si={h:0,s:0,l:0},Tr={h:0,s:0,l:0};function Bo(i,t,e){return e<0&&(e+=1),e>1&&(e-=1),e<1/6?i+(t-i)*6*e:e<1/2?t:e<2/3?i+(t-i)*6*(2/3-e):i}var Ht=class{constructor(t,e,n){return this.isColor=!0,this.r=1,this.g=1,this.b=1,this.set(t,e,n)}set(t,e,n){if(e===void 0&&n===void 0){let s=t;s&&s.isColor?this.copy(s):typeof s=="number"?this.setHex(s):typeof s=="string"&&this.setStyle(s)}else this.setRGB(t,e,n);return this}setScalar(t){return this.r=t,this.g=t,this.b=t,this}setHex(t,e=Qe){return t=Math.floor(t),this.r=(t>>16&255)/255,this.g=(t>>8&255)/255,this.b=(t&255)/255,ne.colorSpaceToWorking(this,e),this}setRGB(t,e,n,s=ne.workingColorSpace){return this.r=t,this.g=e,this.b=n,ne.colorSpaceToWorking(this,s),this}setHSL(t,e,n,s=ne.workingColorSpace){if(t=Ul(t,1),e=Qt(e,0,1),n=Qt(n,0,1),e===0)this.r=this.g=this.b=n;else{let r=n<=.5?n*(1+e):n+e-n*e,a=2*n-r;this.r=Bo(a,r,t+1/3),this.g=Bo(a,r,t),this.b=Bo(a,r,t-1/3)}return ne.colorSpaceToWorking(this,s),this}setStyle(t,e=Qe){function n(r){r!==void 0&&parseFloat(r)<1&&Ft("Color: Alpha component of "+t+" will be ignored.")}let s;if(s=/^(\w+)\(([^\)]*)\)/.exec(t)){let r,a=s[1],o=s[2];switch(a){case"rgb":case"rgba":if(r=/^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o))return n(r[4]),this.setRGB(Math.min(255,parseInt(r[1],10))/255,Math.min(255,parseInt(r[2],10))/255,Math.min(255,parseInt(r[3],10))/255,e);if(r=/^\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o))return n(r[4]),this.setRGB(Math.min(100,parseFloat(r[1]))/100,Math.min(100,parseFloat(r[2]))/100,Math.min(100,parseFloat(r[3]))/100,e);break;case"hsl":case"hsla":if(r=/^\s*([+-]?(?:\d+(?:\.\d+)?|\.\d+))\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o))return n(r[4]),this.setHSL(parseFloat(r[1])/360,parseFloat(r[2])/100,parseFloat(r[3])/100,e);break;default:Ft("Color: Unknown color model "+t)}}else if(s=/^\#([A-Fa-f\d]+)$/.exec(t)){let r=s[1],a=r.length;if(a===3)return this.setRGB(parseInt(r.charAt(0),16)/15,parseInt(r.charAt(1),16)/15,parseInt(r.charAt(2),16)/15,e);if(a===6)return this.setHex(parseInt(r,16),e);Ft("Color: Invalid hex color "+t)}else if(t&&t.length>0)return this.setColorName(t,e);return this}setColorName(t,e=Qe){let n=jh[t.toLowerCase()];return n!==void 0?this.setHex(n,e):Ft("Color: Unknown color "+t),this}clone(){return new this.constructor(this.r,this.g,this.b)}copy(t){return this.r=t.r,this.g=t.g,this.b=t.b,this}copySRGBToLinear(t){return this.r=Yn(t.r),this.g=Yn(t.g),this.b=Yn(t.b),this}copyLinearToSRGB(t){return this.r=Qi(t.r),this.g=Qi(t.g),this.b=Qi(t.b),this}convertSRGBToLinear(){return this.copySRGBToLinear(this),this}convertLinearToSRGB(){return this.copyLinearToSRGB(this),this}getHex(t=Qe){return ne.workingToColorSpace(Ye.copy(this),t),Math.round(Qt(Ye.r*255,0,255))*65536+Math.round(Qt(Ye.g*255,0,255))*256+Math.round(Qt(Ye.b*255,0,255))}getHexString(t=Qe){return("000000"+this.getHex(t).toString(16)).slice(-6)}getHSL(t,e=ne.workingColorSpace){ne.workingToColorSpace(Ye.copy(this),e);let n=Ye.r,s=Ye.g,r=Ye.b,a=Math.max(n,s,r),o=Math.min(n,s,r),l,c,d=(o+a)/2;if(o===a)l=0,c=0;else{let p=a-o;switch(c=d<=.5?p/(a+o):p/(2-a-o),a){case n:l=(s-r)/p+(s<r?6:0);break;case s:l=(r-n)/p+2;break;case r:l=(n-s)/p+4;break}l/=6}return t.h=l,t.s=c,t.l=d,t}getRGB(t,e=ne.workingColorSpace){return ne.workingToColorSpace(Ye.copy(this),e),t.r=Ye.r,t.g=Ye.g,t.b=Ye.b,t}getStyle(t=Qe){ne.workingToColorSpace(Ye.copy(this),t);let e=Ye.r,n=Ye.g,s=Ye.b;return t!==Qe?`color(${t} ${e.toFixed(3)} ${n.toFixed(3)} ${s.toFixed(3)})`:`rgb(${Math.round(e*255)},${Math.round(n*255)},${Math.round(s*255)})`}offsetHSL(t,e,n){return this.getHSL(si),this.setHSL(si.h+t,si.s+e,si.l+n)}add(t){return this.r+=t.r,this.g+=t.g,this.b+=t.b,this}addColors(t,e){return this.r=t.r+e.r,this.g=t.g+e.g,this.b=t.b+e.b,this}addScalar(t){return this.r+=t,this.g+=t,this.b+=t,this}sub(t){return this.r=Math.max(0,this.r-t.r),this.g=Math.max(0,this.g-t.g),this.b=Math.max(0,this.b-t.b),this}multiply(t){return this.r*=t.r,this.g*=t.g,this.b*=t.b,this}multiplyScalar(t){return this.r*=t,this.g*=t,this.b*=t,this}lerp(t,e){return this.r+=(t.r-this.r)*e,this.g+=(t.g-this.g)*e,this.b+=(t.b-this.b)*e,this}lerpColors(t,e,n){return this.r=t.r+(e.r-t.r)*n,this.g=t.g+(e.g-t.g)*n,this.b=t.b+(e.b-t.b)*n,this}lerpHSL(t,e){this.getHSL(si),t.getHSL(Tr);let n=Ps(si.h,Tr.h,e),s=Ps(si.s,Tr.s,e),r=Ps(si.l,Tr.l,e);return this.setHSL(n,s,r),this}setFromVector3(t){return this.r=t.x,this.g=t.y,this.b=t.z,this}applyMatrix3(t){let e=this.r,n=this.g,s=this.b,r=t.elements;return this.r=r[0]*e+r[3]*n+r[6]*s,this.g=r[1]*e+r[4]*n+r[7]*s,this.b=r[2]*e+r[5]*n+r[8]*s,this}equals(t){return t.r===this.r&&t.g===this.g&&t.b===this.b}fromArray(t,e=0){return this.r=t[e],this.g=t[e+1],this.b=t[e+2],this}toArray(t=[],e=0){return t[e]=this.r,t[e+1]=this.g,t[e+2]=this.b,t}fromBufferAttribute(t,e){return this.r=t.getX(e),this.g=t.getY(e),this.b=t.getZ(e),this}toJSON(){return this.getHex()}*[Symbol.iterator](){yield this.r,yield this.g,yield this.b}},Ye=new Ht;Ht.NAMES=jh;var Os=class extends Ve{constructor(){super(),this.isScene=!0,this.type="Scene",this.background=null,this.environment=null,this.fog=null,this.backgroundBlurriness=0,this.backgroundIntensity=1,this.backgroundRotation=new Kn,this.environmentIntensity=1,this.environmentRotation=new Kn,this.overrideMaterial=null,typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}copy(t,e){return super.copy(t,e),this.background=t.background!==null?t.background.clone():null,this.environment=t.environment!==null?t.environment.clone():null,this.fog=t.fog!==null?t.fog.clone():null,this.backgroundBlurriness=t.backgroundBlurriness,this.backgroundIntensity=t.backgroundIntensity,this.backgroundRotation.copy(t.backgroundRotation),this.environmentIntensity=t.environmentIntensity,this.environmentRotation.copy(t.environmentRotation),this.overrideMaterial=t.overrideMaterial!==null?t.overrideMaterial.clone():null,this.matrixAutoUpdate=t.matrixAutoUpdate,this}toJSON(t){let e=super.toJSON(t);return this.fog!==null&&(e.object.fog=this.fog.toJSON()),e.object.backgroundBlurriness=this.backgroundBlurriness,e.object.backgroundIntensity=this.backgroundIntensity,e.object.backgroundRotation=this.backgroundRotation.toArray(),e.object.environmentIntensity=this.environmentIntensity,e.object.environmentRotation=this.environmentRotation.toArray(),e}},wn=new O,Vn=new O,ko=new O,Hn=new O,Hi=new O,Wi=new O,$c=new O,zo=new O,Go=new O,Vo=new O,Ho=new be,Wo=new be,Xo=new be,qn=class i{constructor(t=new O,e=new O,n=new O){this.a=t,this.b=e,this.c=n}static getNormal(t,e,n,s){s.subVectors(n,e),wn.subVectors(t,e),s.cross(wn);let r=s.lengthSq();return r>0?s.multiplyScalar(1/Math.sqrt(r)):s.set(0,0,0)}static getBarycoord(t,e,n,s,r){wn.subVectors(s,e),Vn.subVectors(n,e),ko.subVectors(t,e);let a=wn.dot(wn),o=wn.dot(Vn),l=wn.dot(ko),c=Vn.dot(Vn),d=Vn.dot(ko),p=a*c-o*o;if(p===0)return r.set(0,0,0),null;let h=1/p,u=(c*l-o*d)*h,g=(a*d-o*l)*h;return r.set(1-u-g,g,u)}static containsPoint(t,e,n,s){return this.getBarycoord(t,e,n,s,Hn)===null?!1:Hn.x>=0&&Hn.y>=0&&Hn.x+Hn.y<=1}static getInterpolation(t,e,n,s,r,a,o,l){return this.getBarycoord(t,e,n,s,Hn)===null?(l.x=0,l.y=0,"z"in l&&(l.z=0),"w"in l&&(l.w=0),null):(l.setScalar(0),l.addScaledVector(r,Hn.x),l.addScaledVector(a,Hn.y),l.addScaledVector(o,Hn.z),l)}static getInterpolatedAttribute(t,e,n,s,r,a){return Ho.setScalar(0),Wo.setScalar(0),Xo.setScalar(0),Ho.fromBufferAttribute(t,e),Wo.fromBufferAttribute(t,n),Xo.fromBufferAttribute(t,s),a.setScalar(0),a.addScaledVector(Ho,r.x),a.addScaledVector(Wo,r.y),a.addScaledVector(Xo,r.z),a}static isFrontFacing(t,e,n,s){return wn.subVectors(n,e),Vn.subVectors(t,e),wn.cross(Vn).dot(s)<0}set(t,e,n){return this.a.copy(t),this.b.copy(e),this.c.copy(n),this}setFromPointsAndIndices(t,e,n,s){return this.a.copy(t[e]),this.b.copy(t[n]),this.c.copy(t[s]),this}setFromAttributeAndIndices(t,e,n,s){return this.a.fromBufferAttribute(t,e),this.b.fromBufferAttribute(t,n),this.c.fromBufferAttribute(t,s),this}clone(){return new this.constructor().copy(this)}copy(t){return this.a.copy(t.a),this.b.copy(t.b),this.c.copy(t.c),this}getArea(){return wn.subVectors(this.c,this.b),Vn.subVectors(this.a,this.b),wn.cross(Vn).length()*.5}getMidpoint(t){return t.addVectors(this.a,this.b).add(this.c).multiplyScalar(1/3)}getNormal(t){return i.getNormal(this.a,this.b,this.c,t)}getPlane(t){return t.setFromCoplanarPoints(this.a,this.b,this.c)}getBarycoord(t,e){return i.getBarycoord(t,this.a,this.b,this.c,e)}getInterpolation(t,e,n,s,r){return i.getInterpolation(t,this.a,this.b,this.c,e,n,s,r)}containsPoint(t){return i.containsPoint(t,this.a,this.b,this.c)}isFrontFacing(t){return i.isFrontFacing(this.a,this.b,this.c,t)}intersectsBox(t){return t.intersectsTriangle(this)}closestPointToPoint(t,e){let n=this.a,s=this.b,r=this.c,a,o;Hi.subVectors(s,n),Wi.subVectors(r,n),zo.subVectors(t,n);let l=Hi.dot(zo),c=Wi.dot(zo);if(l<=0&&c<=0)return e.copy(n);Go.subVectors(t,s);let d=Hi.dot(Go),p=Wi.dot(Go);if(d>=0&&p<=d)return e.copy(s);let h=l*p-d*c;if(h<=0&&l>=0&&d<=0&&l-d>0)return a=l/(l-d),e.copy(n).addScaledVector(Hi,a);Vo.subVectors(t,r);let u=Hi.dot(Vo),g=Wi.dot(Vo);if(g>=0&&u<=g)return e.copy(r);let v=u*c-l*g;if(v<=0&&c>=0&&g<=0)return o=c/(c-g),e.copy(n).addScaledVector(Wi,o);let m=d*g-u*p;if(m<=0&&p-d>=0&&u-g>=0)return $c.subVectors(r,s),o=(p-d)/(p-d+(u-g)),e.copy(s).addScaledVector($c,o);let f=1/(m+v+h);return a=v*f,o=h*f,e.copy(n).addScaledVector(Hi,a).addScaledVector(Wi,o)}equals(t){return t.a.equals(this.a)&&t.b.equals(this.b)&&t.c.equals(this.c)}},li=class{constructor(t=new O(1/0,1/0,1/0),e=new O(-1/0,-1/0,-1/0)){this.isBox3=!0,this.min=t,this.max=e}set(t,e){return this.min.copy(t),this.max.copy(e),this}setFromArray(t){this.makeEmpty();for(let e=0,n=t.length;e<n;e+=3)this.expandByPoint(Tn.fromArray(t,e));return this}setFromBufferAttribute(t){this.makeEmpty();for(let e=0,n=t.count;e<n;e++)this.expandByPoint(Tn.fromBufferAttribute(t,e));return this}setFromPoints(t){this.makeEmpty();for(let e=0,n=t.length;e<n;e++)this.expandByPoint(t[e]);return this}setFromCenterAndSize(t,e){let n=Tn.copy(e).multiplyScalar(.5);return this.min.copy(t).sub(n),this.max.copy(t).add(n),this}setFromObject(t,e=!1){return this.makeEmpty(),this.expandByObject(t,e)}clone(){return new this.constructor().copy(this)}copy(t){return this.min.copy(t.min),this.max.copy(t.max),this}makeEmpty(){return this.min.x=this.min.y=this.min.z=1/0,this.max.x=this.max.y=this.max.z=-1/0,this}isEmpty(){return this.max.x<this.min.x||this.max.y<this.min.y||this.max.z<this.min.z}getCenter(t){return this.isEmpty()?t.set(0,0,0):t.addVectors(this.min,this.max).multiplyScalar(.5)}getSize(t){return this.isEmpty()?t.set(0,0,0):t.subVectors(this.max,this.min)}expandByPoint(t){return this.min.min(t),this.max.max(t),this}expandByVector(t){return this.min.sub(t),this.max.add(t),this}expandByScalar(t){return this.min.addScalar(-t),this.max.addScalar(t),this}expandByObject(t,e=!1){t.updateWorldMatrix(!1,!1);let n=t.geometry;if(n!==void 0){let r=n.getAttribute("position");if(e===!0&&r!==void 0&&t.isInstancedMesh!==!0&&t.isBatchedMesh!==!0)for(let a=0,o=r.count;a<o;a++)t.isMesh===!0?t.getVertexPosition(a,Tn):Tn.fromBufferAttribute(r,a),Tn.applyMatrix4(t.matrixWorld),this.expandByPoint(Tn);else t.boundingBox!==void 0?(t.boundingBox===null&&t.computeBoundingBox(),Er.copy(t.boundingBox)):(n.boundingBox===null&&n.computeBoundingBox(),Er.copy(n.boundingBox)),Er.applyMatrix4(t.matrixWorld),this.union(Er)}let s=t.children;for(let r=0,a=s.length;r<a;r++)this.expandByObject(s[r],e);return this}containsPoint(t){return t.x>=this.min.x&&t.x<=this.max.x&&t.y>=this.min.y&&t.y<=this.max.y&&t.z>=this.min.z&&t.z<=this.max.z}containsBox(t){return this.min.x<=t.min.x&&t.max.x<=this.max.x&&this.min.y<=t.min.y&&t.max.y<=this.max.y&&this.min.z<=t.min.z&&t.max.z<=this.max.z}getParameter(t,e){return e.set((t.x-this.min.x)/(this.max.x-this.min.x),(t.y-this.min.y)/(this.max.y-this.min.y),(t.z-this.min.z)/(this.max.z-this.min.z))}intersectsBox(t){return t.max.x>=this.min.x&&t.min.x<=this.max.x&&t.max.y>=this.min.y&&t.min.y<=this.max.y&&t.max.z>=this.min.z&&t.min.z<=this.max.z}intersectsSphere(t){return this.clampPoint(t.center,Tn),Tn.distanceToSquared(t.center)<=t.radius*t.radius}intersectsPlane(t){let e,n;return t.normal.x>0?(e=t.normal.x*this.min.x,n=t.normal.x*this.max.x):(e=t.normal.x*this.max.x,n=t.normal.x*this.min.x),t.normal.y>0?(e+=t.normal.y*this.min.y,n+=t.normal.y*this.max.y):(e+=t.normal.y*this.max.y,n+=t.normal.y*this.min.y),t.normal.z>0?(e+=t.normal.z*this.min.z,n+=t.normal.z*this.max.z):(e+=t.normal.z*this.max.z,n+=t.normal.z*this.min.z),e<=-t.constant&&n>=-t.constant}intersectsTriangle(t){if(this.isEmpty())return!1;this.getCenter(Ts),Ar.subVectors(this.max,Ts),Xi.subVectors(t.a,Ts),qi.subVectors(t.b,Ts),Yi.subVectors(t.c,Ts),ri.subVectors(qi,Xi),ai.subVectors(Yi,qi),wi.subVectors(Xi,Yi);let e=[0,-ri.z,ri.y,0,-ai.z,ai.y,0,-wi.z,wi.y,ri.z,0,-ri.x,ai.z,0,-ai.x,wi.z,0,-wi.x,-ri.y,ri.x,0,-ai.y,ai.x,0,-wi.y,wi.x,0];return!qo(e,Xi,qi,Yi,Ar)||(e=[1,0,0,0,1,0,0,0,1],!qo(e,Xi,qi,Yi,Ar))?!1:(Cr.crossVectors(ri,ai),e=[Cr.x,Cr.y,Cr.z],qo(e,Xi,qi,Yi,Ar))}clampPoint(t,e){return e.copy(t).clamp(this.min,this.max)}distanceToPoint(t){return this.clampPoint(t,Tn).distanceTo(t)}getBoundingSphere(t){return this.isEmpty()?t.makeEmpty():(this.getCenter(t.center),t.radius=this.getSize(Tn).length()*.5),t}intersect(t){return this.min.max(t.min),this.max.min(t.max),this.isEmpty()&&this.makeEmpty(),this}union(t){return this.min.min(t.min),this.max.max(t.max),this}applyMatrix4(t){return this.isEmpty()?this:(Wn[0].set(this.min.x,this.min.y,this.min.z).applyMatrix4(t),Wn[1].set(this.min.x,this.min.y,this.max.z).applyMatrix4(t),Wn[2].set(this.min.x,this.max.y,this.min.z).applyMatrix4(t),Wn[3].set(this.min.x,this.max.y,this.max.z).applyMatrix4(t),Wn[4].set(this.max.x,this.min.y,this.min.z).applyMatrix4(t),Wn[5].set(this.max.x,this.min.y,this.max.z).applyMatrix4(t),Wn[6].set(this.max.x,this.max.y,this.min.z).applyMatrix4(t),Wn[7].set(this.max.x,this.max.y,this.max.z).applyMatrix4(t),this.setFromPoints(Wn),this)}translate(t){return this.min.add(t),this.max.add(t),this}equals(t){return t.min.equals(this.min)&&t.max.equals(this.max)}toJSON(){return{min:this.min.toArray(),max:this.max.toArray()}}fromJSON(t){return this.min.fromArray(t.min),this.max.fromArray(t.max),this}},Wn=[new O,new O,new O,new O,new O,new O,new O,new O],Tn=new O,Er=new li,Xi=new O,qi=new O,Yi=new O,ri=new O,ai=new O,wi=new O,Ts=new O,Ar=new O,Cr=new O,Ti=new O;function qo(i,t,e,n,s){for(let r=0,a=i.length-3;r<=a;r+=3){Ti.fromArray(i,r);let o=s.x*Math.abs(Ti.x)+s.y*Math.abs(Ti.y)+s.z*Math.abs(Ti.z),l=t.dot(Ti),c=e.dot(Ti),d=n.dot(Ti);if(Math.max(-Math.max(l,c,d),Math.min(l,c,d))>o)return!1}return!0}var Re=new O,Rr=new Gt,Bf=0,dn=class extends En{constructor(t,e,n=!1){if(super(),Array.isArray(t))throw new TypeError("THREE.BufferAttribute: array should be a Typed Array.");this.isBufferAttribute=!0,Object.defineProperty(this,"id",{value:Bf++}),this.name="",this.array=t,this.itemSize=e,this.count=t!==void 0?t.length/e:0,this.normalized=n,this.usage=Xh,this.updateRanges=[],this.gpuType=Cn,this.version=0,this._normalizationScale=t!==void 0?Ol(t):void 0}onUploadCallback(){}set needsUpdate(t){t===!0&&this.version++}setUsage(t){return this.usage=t,this}addUpdateRange(t,e){this.updateRanges.push({start:t,count:e})}clearUpdateRanges(){this.updateRanges.length=0}copy(t){return this.name=t.name,this.array=new t.array.constructor(t.array),this.itemSize=t.itemSize,this.count=t.count,this.normalized=t.normalized,this.usage=t.usage,this.gpuType=t.gpuType,this._normalizationScale=t._normalizationScale,this}copyAt(t,e,n){t*=this.itemSize,n*=e.itemSize;for(let s=0,r=this.itemSize;s<r;s++)this.array[t+s]=e.array[n+s];return this}copyArray(t){return this.array.set(t),this}applyMatrix3(t){if(this.itemSize===2)for(let e=0,n=this.count;e<n;e++)Rr.fromBufferAttribute(this,e),Rr.applyMatrix3(t),this.setXY(e,Rr.x,Rr.y);else if(this.itemSize===3)for(let e=0,n=this.count;e<n;e++)Re.fromBufferAttribute(this,e),Re.applyMatrix3(t),this.setXYZ(e,Re.x,Re.y,Re.z);return this}applyMatrix4(t){for(let e=0,n=this.count;e<n;e++)Re.fromBufferAttribute(this,e),Re.applyMatrix4(t),this.setXYZ(e,Re.x,Re.y,Re.z);return this}applyNormalMatrix(t){for(let e=0,n=this.count;e<n;e++)Re.fromBufferAttribute(this,e),Re.applyNormalMatrix(t),this.setXYZ(e,Re.x,Re.y,Re.z);return this}transformDirection(t){for(let e=0,n=this.count;e<n;e++)Re.fromBufferAttribute(this,e),Re.transformDirection(t),this.setXYZ(e,Re.x,Re.y,Re.z);return this}set(t,e=0){return this.array.set(t,e),this}getComponent(t,e){let n=this.array[t*this.itemSize+e];return this.normalized&&(n=this._denormalize(n)),n}setComponent(t,e,n){return this.normalized&&(n=this._normalize(n)),this.array[t*this.itemSize+e]=n,this}getX(t){let e=this.array[t*this.itemSize];return this.normalized&&(e=this._denormalize(e)),e}setX(t,e){return this.normalized&&(e=this._normalize(e)),this.array[t*this.itemSize]=e,this}getY(t){let e=this.array[t*this.itemSize+1];return this.normalized&&(e=this._denormalize(e)),e}setY(t,e){return this.normalized&&(e=this._normalize(e)),this.array[t*this.itemSize+1]=e,this}getZ(t){let e=this.array[t*this.itemSize+2];return this.normalized&&(e=this._denormalize(e)),e}setZ(t,e){return this.normalized&&(e=this._normalize(e)),this.array[t*this.itemSize+2]=e,this}getW(t){let e=this.array[t*this.itemSize+3];return this.normalized&&(e=this._denormalize(e)),e}setW(t,e){return this.normalized&&(e=this._normalize(e)),this.array[t*this.itemSize+3]=e,this}setXY(t,e,n){return t*=this.itemSize,this.normalized&&(e=this._normalize(e),n=this._normalize(n)),this.array[t+0]=e,this.array[t+1]=n,this}setXYZ(t,e,n,s){return t*=this.itemSize,this.normalized&&(e=this._normalize(e),n=this._normalize(n),s=this._normalize(s)),this.array[t+0]=e,this.array[t+1]=n,this.array[t+2]=s,this}setXYZW(t,e,n,s,r){return t*=this.itemSize,this.normalized&&(e=this._normalize(e),n=this._normalize(n),s=this._normalize(s),r=this._normalize(r)),this.array[t+0]=e,this.array[t+1]=n,this.array[t+2]=s,this.array[t+3]=r,this}onUpload(t){return this.onUploadCallback=t,this}clone(){return new this.constructor(this.array,this.itemSize).copy(this)}toJSON(){let t={itemSize:this.itemSize,type:this.array.constructor.name,array:Array.from(this.array),normalized:this.normalized};return t.name=this.name,t.usage=this.usage,t.gpuType=this.gpuType,t}dispose(){this.dispatchEvent({type:"dispose"})}_denormalize(t){let e=this._normalizationScale;return e!==void 0?Math.max(t/e,-1):Jh(t,this.array)}_normalize(t){let e=this._normalizationScale;return e!==void 0?Math.round(t*e):$h(t,this.array)}};var Bs=class extends dn{constructor(t,e,n){super(new Uint16Array(t),e,n)}};var ks=class extends dn{constructor(t,e,n){super(new Uint32Array(t),e,n)}};var Ge=class extends dn{constructor(t,e,n){super(new Float32Array(t),e,n)}},kf=new li,Es=new O,Yo=new O,Ci=class{constructor(t=new O,e=-1){this.isSphere=!0,this.center=t,this.radius=e}set(t,e){return this.center.copy(t),this.radius=e,this}setFromPoints(t,e){let n=this.center;e!==void 0?n.copy(e):kf.setFromPoints(t).getCenter(n);let s=0;for(let r=0,a=t.length;r<a;r++)s=Math.max(s,n.distanceToSquared(t[r]));return this.radius=Math.sqrt(s),this}copy(t){return this.center.copy(t.center),this.radius=t.radius,this}isEmpty(){return this.radius<0}makeEmpty(){return this.center.set(0,0,0),this.radius=-1,this}containsPoint(t){return t.distanceToSquared(this.center)<=this.radius*this.radius}distanceToPoint(t){return t.distanceTo(this.center)-this.radius}intersectsSphere(t){let e=this.radius+t.radius;return t.center.distanceToSquared(this.center)<=e*e}intersectsBox(t){return t.intersectsSphere(this)}intersectsPlane(t){return Math.abs(t.distanceToPoint(this.center))<=this.radius}clampPoint(t,e){let n=this.center.distanceToSquared(t);return e.copy(t),n>this.radius*this.radius&&(e.sub(this.center).normalize(),e.multiplyScalar(this.radius).add(this.center)),e}getBoundingBox(t){return this.isEmpty()?(t.makeEmpty(),t):(t.set(this.center,this.center),t.expandByScalar(this.radius),t)}applyMatrix4(t){return this.center.applyMatrix4(t),this.radius=this.radius*t.getMaxScaleOnAxis(),this}translate(t){return this.center.add(t),this}expandByPoint(t){if(this.isEmpty())return this.center.copy(t),this.radius=0,this;Es.subVectors(t,this.center);let e=Es.lengthSq();if(e>this.radius*this.radius){let n=Math.sqrt(e),s=(n-this.radius)*.5;this.center.addScaledVector(Es,s/n),this.radius+=s}return this}union(t){return t.isEmpty()?this:this.isEmpty()?(this.copy(t),this):(this.center.equals(t.center)===!0?this.radius=Math.max(this.radius,t.radius):(Yo.subVectors(t.center,this.center).setLength(t.radius),this.expandByPoint(Es.copy(t.center).add(Yo)),this.expandByPoint(Es.copy(t.center).sub(Yo))),this)}equals(t){return t.center.equals(this.center)&&t.radius===this.radius}clone(){return new this.constructor().copy(this)}toJSON(){return{radius:this.radius,center:this.center.toArray()}}fromJSON(t){return this.radius=t.radius,this.center.fromArray(t.center),this}},zf=0,xn=new ye,Zo=new Ve,Zi=new O,hn=new li,As=new li,Oe=new O,pn=class i extends En{constructor(){super(),this.isBufferGeometry=!0,Object.defineProperty(this,"id",{value:zf++}),this.uuid=ps(),this.name="",this.type="BufferGeometry",this.index=null,this.indirect=null,this.indirectOffset=0,this.attributes={},this.morphAttributes={},this.morphTargetsRelative=!1,this.groups=[],this.boundingBox=null,this.boundingSphere=null,this.drawRange={start:0,count:1/0},this.userData={},this._transformed=!1}getIndex(){return this.index}setIndex(t){return Array.isArray(t)?this.index=new(df(t)?ks:Bs)(t,1):this.index=t,this}setIndirect(t,e=0){return this.indirect=t,this.indirectOffset=e,this}getIndirect(){return this.indirect}getAttribute(t){return this.attributes[t]}setAttribute(t,e){return this.attributes[t]=e,this}deleteAttribute(t){return delete this.attributes[t],this}hasAttribute(t){return this.attributes[t]!==void 0}addGroup(t,e,n=0){this.groups.push({start:t,count:e,materialIndex:n})}clearGroups(){this.groups=[]}setDrawRange(t,e){this.drawRange.start=t,this.drawRange.count=e}applyMatrix4(t){let e=this.attributes.position;e!==void 0&&(e.applyMatrix4(t),e.needsUpdate=!0);let n=this.attributes.normal;if(n!==void 0){let r=new Vt().getNormalMatrix(t);n.applyNormalMatrix(r),n.needsUpdate=!0}let s=this.attributes.tangent;return s!==void 0&&(s.transformDirection(t),s.needsUpdate=!0),this.boundingBox!==null&&this.computeBoundingBox(),this.boundingSphere!==null&&this.computeBoundingSphere(),this._transformed=!0,this}applyQuaternion(t){return xn.makeRotationFromQuaternion(t),this.applyMatrix4(xn),this}rotateX(t){return xn.makeRotationX(t),this.applyMatrix4(xn),this}rotateY(t){return xn.makeRotationY(t),this.applyMatrix4(xn),this}rotateZ(t){return xn.makeRotationZ(t),this.applyMatrix4(xn),this}translate(t,e,n){return xn.makeTranslation(t,e,n),this.applyMatrix4(xn),this}scale(t,e,n){return xn.makeScale(t,e,n),this.applyMatrix4(xn),this}lookAt(t){return Zo.lookAt(t),Zo.updateMatrix(),this.applyMatrix4(Zo.matrix),this}center(){return this.computeBoundingBox(),this.boundingBox.getCenter(Zi).negate(),this.translate(Zi.x,Zi.y,Zi.z),this}setFromPoints(t){let e=this.getAttribute("position");if(e===void 0){let n=[];for(let s=0,r=t.length;s<r;s++){let a=t[s];n.push(a.x,a.y,a.z||0)}this.setAttribute("position",new Ge(n,3))}else{let n=Math.min(t.length,e.count);for(let s=0;s<n;s++){let r=t[s];e.setXYZ(s,r.x,r.y,r.z||0)}t.length>e.count&&Ft("BufferGeometry: Buffer size too small for points data. Use .dispose() and create a new geometry."),e.needsUpdate=!0}return this}computeBoundingBox(){this.boundingBox===null&&(this.boundingBox=new li);let t=this.attributes.position,e=this.morphAttributes.position;if(t&&t.isGLBufferAttribute){zt("BufferGeometry.computeBoundingBox(): GLBufferAttribute requires a manual bounding box.",this),this.boundingBox.set(new O(-1/0,-1/0,-1/0),new O(1/0,1/0,1/0));return}if(t!==void 0){if(this.boundingBox.setFromBufferAttribute(t),e)for(let n=0,s=e.length;n<s;n++){let r=e[n];hn.setFromBufferAttribute(r),this.morphTargetsRelative?(Oe.addVectors(this.boundingBox.min,hn.min),this.boundingBox.expandByPoint(Oe),Oe.addVectors(this.boundingBox.max,hn.max),this.boundingBox.expandByPoint(Oe)):(this.boundingBox.expandByPoint(hn.min),this.boundingBox.expandByPoint(hn.max))}}else this.boundingBox.makeEmpty();(isNaN(this.boundingBox.min.x)||isNaN(this.boundingBox.min.y)||isNaN(this.boundingBox.min.z))&&zt('BufferGeometry.computeBoundingBox(): Computed min/max have NaN values. The "position" attribute is likely to have NaN values.',this)}computeBoundingSphere(){this.boundingSphere===null&&(this.boundingSphere=new Ci);let t=this.attributes.position,e=this.morphAttributes.position;if(t&&t.isGLBufferAttribute){zt("BufferGeometry.computeBoundingSphere(): GLBufferAttribute requires a manual bounding sphere.",this),this.boundingSphere.set(new O,1/0);return}if(t){let n=this.boundingSphere.center;if(hn.setFromBufferAttribute(t),e)for(let r=0,a=e.length;r<a;r++){let o=e[r];As.setFromBufferAttribute(o),this.morphTargetsRelative?(Oe.addVectors(hn.min,As.min),hn.expandByPoint(Oe),Oe.addVectors(hn.max,As.max),hn.expandByPoint(Oe)):(hn.expandByPoint(As.min),hn.expandByPoint(As.max))}hn.getCenter(n);let s=0;for(let r=0,a=t.count;r<a;r++)Oe.fromBufferAttribute(t,r),s=Math.max(s,n.distanceToSquared(Oe));if(e)for(let r=0,a=e.length;r<a;r++){let o=e[r],l=this.morphTargetsRelative;for(let c=0,d=o.count;c<d;c++)Oe.fromBufferAttribute(o,c),l&&(Zi.fromBufferAttribute(t,c),Oe.add(Zi)),s=Math.max(s,n.distanceToSquared(Oe))}this.boundingSphere.radius=Math.sqrt(s),isNaN(this.boundingSphere.radius)&&zt('BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The "position" attribute is likely to have NaN values.',this)}}computeTangents(){let t=this.index,e=this.attributes;if(t===null||e.position===void 0||e.normal===void 0||e.uv===void 0){zt("BufferGeometry: .computeTangents() failed. Missing required attributes (index, position, normal or uv)");return}let n=e.position,s=e.normal,r=e.uv,a=this.getAttribute("tangent");(a===void 0||a.count!==n.count)&&(a=new dn(new Float32Array(4*n.count),4),this.setAttribute("tangent",a));let o=[],l=[],c=new Uint8Array(n.count);for(let B=0;B<n.count;B++)o[B]=new O,l[B]=new O;let d=new O,p=new O,h=new O,u=new Gt,g=new Gt,v=new Gt,m=new O,f=new O;function M(B,I,F){c[B]=c[I]=c[F]=1,d.fromBufferAttribute(n,B),p.fromBufferAttribute(n,I),h.fromBufferAttribute(n,F),u.fromBufferAttribute(r,B),g.fromBufferAttribute(r,I),v.fromBufferAttribute(r,F),p.sub(d),h.sub(d),g.sub(u),v.sub(u);let V=1/(g.x*v.y-v.x*g.y);isFinite(V)&&(m.copy(p).multiplyScalar(v.y).addScaledVector(h,-g.y).multiplyScalar(V),f.copy(h).multiplyScalar(g.x).addScaledVector(p,-v.x).multiplyScalar(V),o[B].add(m),o[I].add(m),o[F].add(m),l[B].add(f),l[I].add(f),l[F].add(f))}let C=this.groups;C.length===0&&(C=[{start:0,count:t.count}]);for(let B=0,I=C.length;B<I;++B){let F=C[B],V=F.start,K=F.count;for(let N=V,W=V+K;N<W;N+=3)M(t.getX(N+0),t.getX(N+1),t.getX(N+2))}let T=new O,R=new O,A=new O,x=new O;function S(B){A.fromBufferAttribute(s,B),x.copy(A);let I=o[B];T.copy(I),T.sub(A.multiplyScalar(A.dot(I))).normalize(),R.crossVectors(x,I);let V=R.dot(l[B])<0?-1:1;a.setXYZW(B,T.x,T.y,T.z,V)}for(let B=0,I=n.count;B<I;++B)c[B]&&S(B);this._transformed=!0}computeVertexNormals(){let t=this.index,e=this.getAttribute("position");if(e!==void 0){let n=this.getAttribute("normal");if(n===void 0||n.count!==e.count)n=new dn(new Float32Array(e.count*3),3),this.setAttribute("normal",n);else for(let h=0,u=n.count;h<u;h++)n.setXYZ(h,0,0,0);let s=new O,r=new O,a=new O,o=new O,l=new O,c=new O,d=new O,p=new O;if(t)for(let h=0,u=t.count;h<u;h+=3){let g=t.getX(h+0),v=t.getX(h+1),m=t.getX(h+2);s.fromBufferAttribute(e,g),r.fromBufferAttribute(e,v),a.fromBufferAttribute(e,m),d.subVectors(a,r),p.subVectors(s,r),d.cross(p),o.fromBufferAttribute(n,g),l.fromBufferAttribute(n,v),c.fromBufferAttribute(n,m),o.add(d),l.add(d),c.add(d),n.setXYZ(g,o.x,o.y,o.z),n.setXYZ(v,l.x,l.y,l.z),n.setXYZ(m,c.x,c.y,c.z)}else for(let h=0,u=e.count;h<u;h+=3)s.fromBufferAttribute(e,h+0),r.fromBufferAttribute(e,h+1),a.fromBufferAttribute(e,h+2),d.subVectors(a,r),p.subVectors(s,r),d.cross(p),n.setXYZ(h+0,d.x,d.y,d.z),n.setXYZ(h+1,d.x,d.y,d.z),n.setXYZ(h+2,d.x,d.y,d.z);this.normalizeNormals(),n.needsUpdate=!0}}normalizeNormals(){let t=this.attributes.normal;for(let e=0,n=t.count;e<n;e++)Oe.fromBufferAttribute(t,e),Oe.normalize(),t.setXYZ(e,Oe.x,Oe.y,Oe.z)}toNonIndexed(){function t(o,l){let c=o.array,d=o.itemSize,p=o.normalized,h=new c.constructor(l.length*d),u=0,g=0;for(let v=0,m=l.length;v<m;v++){o.isInterleavedBufferAttribute?u=l[v]*o.data.stride+o.offset:u=l[v]*d;for(let f=0;f<d;f++)h[g++]=c[u++]}return new dn(h,d,p)}if(this.index===null)return Ft("BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed."),this;let e=new i,n=this.index.array,s=this.attributes;for(let o in s){let l=s[o],c=t(l,n);e.setAttribute(o,c)}let r=this.morphAttributes;for(let o in r){let l=[],c=r[o];for(let d=0,p=c.length;d<p;d++){let h=c[d],u=t(h,n);l.push(u)}e.morphAttributes[o]=l}e.morphTargetsRelative=this.morphTargetsRelative;let a=this.groups;for(let o=0,l=a.length;o<l;o++){let c=a[o];e.addGroup(c.start,c.count,c.materialIndex)}return e}toJSON(){let t={metadata:{version:4.7,type:"BufferGeometry",generator:"BufferGeometry.toJSON"}};if(t.uuid=this.uuid,t.type=this.parameters!==void 0&&this._transformed===!0?"BufferGeometry":this.type,t.name=this.name,Object.keys(this.userData).length>0&&(t.userData=this.userData),this.parameters!==void 0&&this._transformed!==!0){let l=this.parameters;for(let c in l)l[c]!==void 0&&(t[c]=l[c]);return t}t.data={attributes:{}};let e=this.index;e!==null&&(t.data.index={type:e.array.constructor.name,array:Array.prototype.slice.call(e.array)});let n=this.attributes;for(let l in n){let c=n[l];t.data.attributes[l]=c.toJSON(t.data)}let s={},r=!1;for(let l in this.morphAttributes){let c=this.morphAttributes[l],d=[];for(let p=0,h=c.length;p<h;p++){let u=c[p];d.push(u.toJSON(t.data))}d.length>0&&(s[l]=d,r=!0)}r&&(t.data.morphAttributes=s,t.data.morphTargetsRelative=this.morphTargetsRelative);let a=this.groups;a.length>0&&(t.data.groups=JSON.parse(JSON.stringify(a)));let o=this.boundingSphere;return o!==null&&(t.data.boundingSphere=o.toJSON()),t}clone(){return new this.constructor().copy(this)}copy(t){this.index=null,this.attributes={},this.morphAttributes={},this.groups=[],this.boundingBox=null,this.boundingSphere=null;let e={};this.name=t.name;let n=t.index;n!==null&&this.setIndex(n.clone());let s=t.attributes;for(let c in s){let d=s[c];this.setAttribute(c,d.clone(e))}let r=t.morphAttributes;for(let c in r){let d=[],p=r[c];for(let h=0,u=p.length;h<u;h++)d.push(p[h].clone(e));this.morphAttributes[c]=d}this.morphTargetsRelative=t.morphTargetsRelative;let a=t.groups;for(let c=0,d=a.length;c<d;c++){let p=a[c];this.addGroup(p.start,p.count,p.materialIndex)}let o=t.boundingBox;o!==null&&(this.boundingBox=o.clone());let l=t.boundingSphere;return l!==null&&(this.boundingSphere=l.clone()),this.drawRange.start=t.drawRange.start,this.drawRange.count=t.drawRange.count,this.userData=t.userData,this._transformed=t._transformed,this}dispose(){this.dispatchEvent({type:"dispose"})}};var Ko=new O,Gf=new O,Vf=new Vt,ze=class{constructor(t=new O(1,0,0),e=0){this.isPlane=!0,this.normal=t,this.constant=e}set(t,e){return this.normal.copy(t),this.constant=e,this}setComponents(t,e,n,s){return this.normal.set(t,e,n),this.constant=s,this}setFromNormalAndCoplanarPoint(t,e){return this.normal.copy(t),this.constant=-e.dot(this.normal),this}setFromCoplanarPoints(t,e,n){let s=Ko.subVectors(n,e).cross(Gf.subVectors(t,e)).normalize();return this.setFromNormalAndCoplanarPoint(s,t),this}copy(t){return this.normal.copy(t.normal),this.constant=t.constant,this}normalize(){let t=1/this.normal.length();return this.normal.multiplyScalar(t),this.constant*=t,this}negate(){return this.constant*=-1,this.normal.negate(),this}distanceToPoint(t){return this.normal.dot(t)+this.constant}distanceToSphere(t){return this.distanceToPoint(t.center)-t.radius}projectPoint(t,e){return e.copy(t).addScaledVector(this.normal,-this.distanceToPoint(t))}intersectLine(t,e,n=!0){let s=t.delta(Ko),r=this.normal.dot(s);if(r===0)return this.distanceToPoint(t.start)===0?e.copy(t.start):null;let a=-(t.start.dot(this.normal)+this.constant)/r;return n===!0&&(a<0||a>1)?null:e.copy(t.start).addScaledVector(s,a)}intersectsLine(t){let e=this.distanceToPoint(t.start),n=this.distanceToPoint(t.end);return e<0&&n>0||n<0&&e>0}intersectsBox(t){return t.intersectsPlane(this)}intersectsSphere(t){return t.intersectsPlane(this)}coplanarPoint(t){return t.copy(this.normal).multiplyScalar(-this.constant)}applyMatrix4(t,e){let n=e||Vf.getNormalMatrix(t),s=this.coplanarPoint(Ko).applyMatrix4(t),r=this.normal.applyMatrix3(n).normalize();return this.constant=-s.dot(r),this}translate(t){return this.constant-=t.dot(this.normal),this}equals(t){return t.normal.equals(this.normal)&&t.constant===this.constant}clone(){return new this.constructor().copy(this)}toJSON(){return{normal:this.normal.toArray(),constant:this.constant}}fromJSON(t){return this.normal.fromArray(t.normal),this.constant=t.constant,this}},Hf=0,Jn=class extends En{constructor(){super(),this.isMaterial=!0,Object.defineProperty(this,"id",{value:Hf++}),this.uuid=ps(),this.name="",this.type="Material",this.blending=ds,this.side=mi,this.vertexColors=!1,this.opacity=1,this.transparent=!1,this.alphaHash=!1,this.blendSrc=ul,this.blendDst=fl,this.blendEquation=Li,this.blendSrcAlpha=null,this.blendDstAlpha=null,this.blendEquationAlpha=null,this.blendColor=new Ht(0,0,0),this.blendAlpha=0,this.depthFunc=ts,this.depthTest=!0,this.depthWrite=!0,this.stencilWriteMask=255,this.stencilFunc=kh,this.stencilRef=0,this.stencilFuncMask=255,this.stencilFail=Kr,this.stencilZFail=Kr,this.stencilZPass=Kr,this.stencilWrite=!1,this.clippingPlanes=null,this.clipIntersection=!1,this.clipShadows=!1,this.shadowSide=null,this.colorWrite=!0,this.precision=null,this.polygonOffset=!1,this.polygonOffsetFactor=0,this.polygonOffsetUnits=0,this.dithering=!1,this.alphaToCoverage=!1,this.premultipliedAlpha=!1,this.forceSinglePass=!1,this.allowOverride=!0,this.visible=!0,this.toneMapped=!0,this.userData={},this.version=0,this._alphaTest=0}get alphaTest(){return this._alphaTest}set alphaTest(t){this._alphaTest>0!=t>0&&this.version++,this._alphaTest=t}onBeforeRender(){}onBeforeCompile(){}customProgramCacheKey(){return this.onBeforeCompile.toString()}setValues(t){if(t!==void 0)for(let e in t){let n=t[e];if(n===void 0){Ft(`Material: parameter '${e}' has value of undefined.`);continue}let s=this[e];if(s===void 0){Ft(`Material: '${e}' is not a property of THREE.${this.type}.`);continue}s&&s.isColor?s.set(n):s&&s.isVector2&&n&&n.isVector2||s&&s.isEuler&&n&&n.isEuler||s&&s.isVector3&&n&&n.isVector3?s.copy(n):this[e]=n}}toJSON(t){let e=t===void 0||typeof t=="string";e&&(t={textures:{},images:{}});let n={metadata:{version:4.7,type:"Material",generator:"Material.toJSON"}};n.uuid=this.uuid,n.type=this.type,n.blending=this.blending,n.side=this.side,n.shadowSide=this.shadowSide,n.vertexColors=this.vertexColors,n.opacity=this.opacity,n.transparent=this.transparent,n.blendSrc=this.blendSrc,n.blendDst=this.blendDst,n.blendEquation=this.blendEquation,n.blendSrcAlpha=this.blendSrcAlpha,n.blendDstAlpha=this.blendDstAlpha,n.blendEquationAlpha=this.blendEquationAlpha,n.blendColor=this.blendColor.getHex(),n.blendAlpha=this.blendAlpha,n.depthFunc=this.depthFunc,n.depthTest=this.depthTest,n.depthWrite=this.depthWrite,n.colorWrite=this.colorWrite,n.clipIntersection=this.clipIntersection,n.clipShadows=this.clipShadows,n.stencilWriteMask=this.stencilWriteMask,n.stencilFunc=this.stencilFunc,n.stencilRef=this.stencilRef,n.stencilFuncMask=this.stencilFuncMask,n.stencilFail=this.stencilFail,n.stencilZFail=this.stencilZFail,n.stencilZPass=this.stencilZPass,n.stencilWrite=this.stencilWrite,n.polygonOffset=this.polygonOffset,n.polygonOffsetFactor=this.polygonOffsetFactor,n.polygonOffsetUnits=this.polygonOffsetUnits,n.dithering=this.dithering,n.alphaTest=this.alphaTest,n.alphaHash=this.alphaHash,n.alphaToCoverage=this.alphaToCoverage,n.premultipliedAlpha=this.premultipliedAlpha,n.forceSinglePass=this.forceSinglePass,n.allowOverride=this.allowOverride,n.visible=this.visible,n.toneMapped=this.toneMapped,n.name=this.name,this.color&&this.color.isColor&&(n.color=this.color.getHex()),this.roughness!==void 0&&(n.roughness=this.roughness),this.metalness!==void 0&&(n.metalness=this.metalness),this.sheen!==void 0&&(n.sheen=this.sheen),this.sheenColor&&this.sheenColor.isColor&&(n.sheenColor=this.sheenColor.getHex()),this.sheenRoughness!==void 0&&(n.sheenRoughness=this.sheenRoughness),this.emissive&&this.emissive.isColor&&(n.emissive=this.emissive.getHex()),this.emissiveIntensity!==void 0&&(n.emissiveIntensity=this.emissiveIntensity),this.specular&&this.specular.isColor&&(n.specular=this.specular.getHex()),this.specularIntensity!==void 0&&(n.specularIntensity=this.specularIntensity),this.specularColor&&this.specularColor.isColor&&(n.specularColor=this.specularColor.getHex()),this.shininess!==void 0&&(n.shininess=this.shininess),this.clearcoat!==void 0&&(n.clearcoat=this.clearcoat),this.clearcoatRoughness!==void 0&&(n.clearcoatRoughness=this.clearcoatRoughness),this.diffuseRoughness!==void 0&&(n.diffuseRoughness=this.diffuseRoughness),this.diffuseRoughnessMap&&this.diffuseRoughnessMap.isTexture&&(n.diffuseRoughnessMap=this.diffuseRoughnessMap.toJSON(t).uuid),this.clearcoatMap&&this.clearcoatMap.isTexture&&(n.clearcoatMap=this.clearcoatMap.toJSON(t).uuid),this.clearcoatRoughnessMap&&this.clearcoatRoughnessMap.isTexture&&(n.clearcoatRoughnessMap=this.clearcoatRoughnessMap.toJSON(t).uuid),this.clearcoatNormalMap&&this.clearcoatNormalMap.isTexture&&(n.clearcoatNormalMap=this.clearcoatNormalMap.toJSON(t).uuid,n.clearcoatNormalScale=this.clearcoatNormalScale.toArray()),this.sheenColorMap&&this.sheenColorMap.isTexture&&(n.sheenColorMap=this.sheenColorMap.toJSON(t).uuid),this.sheenRoughnessMap&&this.sheenRoughnessMap.isTexture&&(n.sheenRoughnessMap=this.sheenRoughnessMap.toJSON(t).uuid),this.dispersion!==void 0&&(n.dispersion=this.dispersion),this.retroreflectivity!==void 0&&(n.retroreflectivity=this.retroreflectivity),this.iridescence!==void 0&&(n.iridescence=this.iridescence),this.iridescenceIOR!==void 0&&(n.iridescenceIOR=this.iridescenceIOR),this.iridescenceThicknessMinimum!==void 0&&(n.iridescenceThicknessMinimum=this.iridescenceThicknessMinimum),this.iridescenceThicknessMaximum!==void 0&&(n.iridescenceThicknessMaximum=this.iridescenceThicknessMaximum),this.iridescenceMap&&this.iridescenceMap.isTexture&&(n.iridescenceMap=this.iridescenceMap.toJSON(t).uuid),this.iridescenceThicknessMap&&this.iridescenceThicknessMap.isTexture&&(n.iridescenceThicknessMap=this.iridescenceThicknessMap.toJSON(t).uuid),this.anisotropy!==void 0&&(n.anisotropy=this.anisotropy),this.anisotropyRotation!==void 0&&(n.anisotropyRotation=this.anisotropyRotation),this.anisotropyMap&&this.anisotropyMap.isTexture&&(n.anisotropyMap=this.anisotropyMap.toJSON(t).uuid),this.map&&this.map.isTexture&&(n.map=this.map.toJSON(t).uuid),this.matcap&&this.matcap.isTexture&&(n.matcap=this.matcap.toJSON(t).uuid),this.alphaMap&&this.alphaMap.isTexture&&(n.alphaMap=this.alphaMap.toJSON(t).uuid),this.lightMap&&this.lightMap.isTexture&&(n.lightMap=this.lightMap.toJSON(t).uuid,n.lightMapIntensity=this.lightMapIntensity),this.aoMap&&this.aoMap.isTexture&&(n.aoMap=this.aoMap.toJSON(t).uuid,n.aoMapIntensity=this.aoMapIntensity),this.bumpMap&&this.bumpMap.isTexture&&(n.bumpMap=this.bumpMap.toJSON(t).uuid,n.bumpScale=this.bumpScale),this.normalMap&&this.normalMap.isTexture&&(n.normalMap=this.normalMap.toJSON(t).uuid,n.normalMapType=this.normalMapType,n.normalScale=this.normalScale.toArray()),this.displacementMap&&this.displacementMap.isTexture&&(n.displacementMap=this.displacementMap.toJSON(t).uuid,n.displacementScale=this.displacementScale,n.displacementBias=this.displacementBias),this.roughnessMap&&this.roughnessMap.isTexture&&(n.roughnessMap=this.roughnessMap.toJSON(t).uuid),this.metalnessMap&&this.metalnessMap.isTexture&&(n.metalnessMap=this.metalnessMap.toJSON(t).uuid),this.emissiveMap&&this.emissiveMap.isTexture&&(n.emissiveMap=this.emissiveMap.toJSON(t).uuid),this.specularMap&&this.specularMap.isTexture&&(n.specularMap=this.specularMap.toJSON(t).uuid),this.specularIntensityMap&&this.specularIntensityMap.isTexture&&(n.specularIntensityMap=this.specularIntensityMap.toJSON(t).uuid),this.specularColorMap&&this.specularColorMap.isTexture&&(n.specularColorMap=this.specularColorMap.toJSON(t).uuid),this.envMap&&this.envMap.isTexture&&(n.envMap=this.envMap.toJSON(t).uuid,this.combine!==void 0&&(n.combine=this.combine)),this.envMapRotation!==void 0&&(n.envMapRotation=this.envMapRotation.toArray()),this.envMapIntensity!==void 0&&(n.envMapIntensity=this.envMapIntensity),this.reflectivity!==void 0&&(n.reflectivity=this.reflectivity),this.refractionRatio!==void 0&&(n.refractionRatio=this.refractionRatio),this.gradientMap&&this.gradientMap.isTexture&&(n.gradientMap=this.gradientMap.toJSON(t).uuid),this.transmission!==void 0&&(n.transmission=this.transmission),this.transmissionMap&&this.transmissionMap.isTexture&&(n.transmissionMap=this.transmissionMap.toJSON(t).uuid),this.thickness!==void 0&&(n.thickness=this.thickness),this.thicknessMap&&this.thicknessMap.isTexture&&(n.thicknessMap=this.thicknessMap.toJSON(t).uuid),this.attenuationDistance!==void 0&&(n.attenuationDistance=this.attenuationDistance),this.attenuationColor!==void 0&&(n.attenuationColor=this.attenuationColor.getHex()),this.size!==void 0&&(n.size=this.size),this.sizeAttenuation!==void 0&&(n.sizeAttenuation=this.sizeAttenuation),Array.isArray(this.clippingPlanes)&&this.clippingPlanes.length>0&&(n.clippingPlanes=this.clippingPlanes.map(r=>r.toJSON())),this.rotation!==void 0&&(n.rotation=this.rotation),this.depthPacking!==void 0&&(n.depthPacking=this.depthPacking),this.linewidth!==void 0&&(n.linewidth=this.linewidth),this.linecap!==void 0&&(n.linecap=this.linecap),this.linejoin!==void 0&&(n.linejoin=this.linejoin),this.dashSize!==void 0&&(n.dashSize=this.dashSize),this.gapSize!==void 0&&(n.gapSize=this.gapSize),this.scale!==void 0&&(n.scale=this.scale),this.wireframe!==void 0&&(n.wireframe=this.wireframe),this.wireframeLinewidth!==void 0&&(n.wireframeLinewidth=this.wireframeLinewidth),this.wireframeLinecap!==void 0&&(n.wireframeLinecap=this.wireframeLinecap),this.wireframeLinejoin!==void 0&&(n.wireframeLinejoin=this.wireframeLinejoin),this.flatShading!==void 0&&(n.flatShading=this.flatShading),this.fog!==void 0&&(n.fog=this.fog),Object.keys(this.userData).length>0&&(n.userData=this.userData);function s(r){let a=[];for(let o in r){let l=r[o];delete l.metadata,a.push(l)}return a}if(e){let r=s(t.textures),a=s(t.images);r.length>0&&(n.textures=r),a.length>0&&(n.images=a)}return n}fromJSON(t,e){if(t.uuid!==void 0&&(this.uuid=t.uuid),t.name!==void 0&&(this.name=t.name),t.color!==void 0&&this.color!==void 0&&this.color.setHex(t.color),t.roughness!==void 0&&(this.roughness=t.roughness),t.metalness!==void 0&&(this.metalness=t.metalness),t.sheen!==void 0&&(this.sheen=t.sheen),t.sheenColor!==void 0&&(this.sheenColor=new Ht().setHex(t.sheenColor)),t.sheenRoughness!==void 0&&(this.sheenRoughness=t.sheenRoughness),t.emissive!==void 0&&this.emissive!==void 0&&this.emissive.setHex(t.emissive),t.specular!==void 0&&this.specular!==void 0&&this.specular.setHex(t.specular),t.specularIntensity!==void 0&&(this.specularIntensity=t.specularIntensity),t.specularColor!==void 0&&this.specularColor!==void 0&&this.specularColor.setHex(t.specularColor),t.shininess!==void 0&&(this.shininess=t.shininess),t.clearcoat!==void 0&&(this.clearcoat=t.clearcoat),t.clearcoatRoughness!==void 0&&(this.clearcoatRoughness=t.clearcoatRoughness),t.diffuseRoughness!==void 0&&(this.diffuseRoughness=t.diffuseRoughness),t.dispersion!==void 0&&(this.dispersion=t.dispersion),t.retroreflectivity!==void 0&&(this.retroreflectivity=t.retroreflectivity),t.iridescence!==void 0&&(this.iridescence=t.iridescence),t.iridescenceIOR!==void 0&&(this.iridescenceIOR=t.iridescenceIOR),t.iridescenceThicknessMinimum!==void 0&&(this.iridescenceThicknessMinimum=t.iridescenceThicknessMinimum),t.iridescenceThicknessMaximum!==void 0&&(this.iridescenceThicknessMaximum=t.iridescenceThicknessMaximum),t.iridescenceThicknessRange!==void 0&&(this.iridescenceThicknessMinimum=t.iridescenceThicknessRange[0],this.iridescenceThicknessMaximum=t.iridescenceThicknessRange[1]),t.transmission!==void 0&&(this.transmission=t.transmission),t.thickness!==void 0&&(this.thickness=t.thickness),t.attenuationDistance!==void 0&&(this.attenuationDistance=t.attenuationDistance),t.attenuationColor!==void 0&&this.attenuationColor!==void 0&&this.attenuationColor.setHex(t.attenuationColor),t.anisotropy!==void 0&&(this.anisotropy=t.anisotropy),t.anisotropyRotation!==void 0&&(this.anisotropyRotation=t.anisotropyRotation),t.fog!==void 0&&(this.fog=t.fog),t.flatShading!==void 0&&(this.flatShading=t.flatShading),t.blending!==void 0&&(this.blending=t.blending),t.combine!==void 0&&(this.combine=t.combine),t.side!==void 0&&(this.side=t.side),t.shadowSide!==void 0&&(this.shadowSide=t.shadowSide),t.opacity!==void 0&&(this.opacity=t.opacity),t.transparent!==void 0&&(this.transparent=t.transparent),t.alphaTest!==void 0&&(this.alphaTest=t.alphaTest),t.alphaHash!==void 0&&(this.alphaHash=t.alphaHash),t.depthFunc!==void 0&&(this.depthFunc=t.depthFunc),t.depthTest!==void 0&&(this.depthTest=t.depthTest),t.depthWrite!==void 0&&(this.depthWrite=t.depthWrite),t.colorWrite!==void 0&&(this.colorWrite=t.colorWrite),t.clippingPlanes!==void 0&&(this.clippingPlanes=t.clippingPlanes.map(n=>new ze().fromJSON(n))),t.clipIntersection!==void 0&&(this.clipIntersection=t.clipIntersection),t.clipShadows!==void 0&&(this.clipShadows=t.clipShadows),t.depthPacking!==void 0&&(this.depthPacking=t.depthPacking),t.blendSrc!==void 0&&(this.blendSrc=t.blendSrc),t.blendDst!==void 0&&(this.blendDst=t.blendDst),t.blendEquation!==void 0&&(this.blendEquation=t.blendEquation),t.blendSrcAlpha!==void 0&&(this.blendSrcAlpha=t.blendSrcAlpha),t.blendDstAlpha!==void 0&&(this.blendDstAlpha=t.blendDstAlpha),t.blendEquationAlpha!==void 0&&(this.blendEquationAlpha=t.blendEquationAlpha),t.blendColor!==void 0&&this.blendColor!==void 0&&this.blendColor.setHex(t.blendColor),t.blendAlpha!==void 0&&(this.blendAlpha=t.blendAlpha),t.stencilWriteMask!==void 0&&(this.stencilWriteMask=t.stencilWriteMask),t.stencilFunc!==void 0&&(this.stencilFunc=t.stencilFunc),t.stencilRef!==void 0&&(this.stencilRef=t.stencilRef),t.stencilFuncMask!==void 0&&(this.stencilFuncMask=t.stencilFuncMask),t.stencilFail!==void 0&&(this.stencilFail=t.stencilFail),t.stencilZFail!==void 0&&(this.stencilZFail=t.stencilZFail),t.stencilZPass!==void 0&&(this.stencilZPass=t.stencilZPass),t.stencilWrite!==void 0&&(this.stencilWrite=t.stencilWrite),t.wireframe!==void 0&&(this.wireframe=t.wireframe),t.wireframeLinewidth!==void 0&&(this.wireframeLinewidth=t.wireframeLinewidth),t.wireframeLinecap!==void 0&&(this.wireframeLinecap=t.wireframeLinecap),t.wireframeLinejoin!==void 0&&(this.wireframeLinejoin=t.wireframeLinejoin),t.rotation!==void 0&&(this.rotation=t.rotation),t.linewidth!==void 0&&(this.linewidth=t.linewidth),t.linecap!==void 0&&(this.linecap=t.linecap),t.linejoin!==void 0&&(this.linejoin=t.linejoin),t.dashSize!==void 0&&(this.dashSize=t.dashSize),t.gapSize!==void 0&&(this.gapSize=t.gapSize),t.scale!==void 0&&(this.scale=t.scale),t.polygonOffset!==void 0&&(this.polygonOffset=t.polygonOffset),t.polygonOffsetFactor!==void 0&&(this.polygonOffsetFactor=t.polygonOffsetFactor),t.polygonOffsetUnits!==void 0&&(this.polygonOffsetUnits=t.polygonOffsetUnits),t.dithering!==void 0&&(this.dithering=t.dithering),t.alphaToCoverage!==void 0&&(this.alphaToCoverage=t.alphaToCoverage),t.premultipliedAlpha!==void 0&&(this.premultipliedAlpha=t.premultipliedAlpha),t.forceSinglePass!==void 0&&(this.forceSinglePass=t.forceSinglePass),t.allowOverride!==void 0&&(this.allowOverride=t.allowOverride),t.visible!==void 0&&(this.visible=t.visible),t.toneMapped!==void 0&&(this.toneMapped=t.toneMapped),t.userData!==void 0&&(this.userData=t.userData),t.vertexColors!==void 0&&(typeof t.vertexColors=="number"?this.vertexColors=t.vertexColors>0:this.vertexColors=t.vertexColors),t.size!==void 0&&(this.size=t.size),t.sizeAttenuation!==void 0&&(this.sizeAttenuation=t.sizeAttenuation),t.map!==void 0&&(this.map=e[t.map]||null),t.matcap!==void 0&&(this.matcap=e[t.matcap]||null),t.alphaMap!==void 0&&(this.alphaMap=e[t.alphaMap]||null),t.bumpMap!==void 0&&(this.bumpMap=e[t.bumpMap]||null),t.bumpScale!==void 0&&(this.bumpScale=t.bumpScale),t.normalMap!==void 0&&(this.normalMap=e[t.normalMap]||null),t.normalMapType!==void 0&&(this.normalMapType=t.normalMapType),t.normalScale!==void 0){let n=t.normalScale;Array.isArray(n)===!1&&(n=[n,n]),this.normalScale=new Gt().fromArray(n)}return t.displacementMap!==void 0&&(this.displacementMap=e[t.displacementMap]||null),t.displacementScale!==void 0&&(this.displacementScale=t.displacementScale),t.displacementBias!==void 0&&(this.displacementBias=t.displacementBias),t.roughnessMap!==void 0&&(this.roughnessMap=e[t.roughnessMap]||null),t.metalnessMap!==void 0&&(this.metalnessMap=e[t.metalnessMap]||null),t.emissiveMap!==void 0&&(this.emissiveMap=e[t.emissiveMap]||null),t.emissiveIntensity!==void 0&&(this.emissiveIntensity=t.emissiveIntensity),t.specularMap!==void 0&&(this.specularMap=e[t.specularMap]||null),t.specularIntensityMap!==void 0&&(this.specularIntensityMap=e[t.specularIntensityMap]||null),t.specularColorMap!==void 0&&(this.specularColorMap=e[t.specularColorMap]||null),t.envMap!==void 0&&(this.envMap=e[t.envMap]||null),t.envMapRotation!==void 0&&this.envMapRotation.fromArray(t.envMapRotation),t.envMapIntensity!==void 0&&(this.envMapIntensity=t.envMapIntensity),t.reflectivity!==void 0&&(this.reflectivity=t.reflectivity),t.refractionRatio!==void 0&&(this.refractionRatio=t.refractionRatio),t.lightMap!==void 0&&(this.lightMap=e[t.lightMap]||null),t.lightMapIntensity!==void 0&&(this.lightMapIntensity=t.lightMapIntensity),t.aoMap!==void 0&&(this.aoMap=e[t.aoMap]||null),t.aoMapIntensity!==void 0&&(this.aoMapIntensity=t.aoMapIntensity),t.gradientMap!==void 0&&(this.gradientMap=e[t.gradientMap]||null),t.clearcoatMap!==void 0&&(this.clearcoatMap=e[t.clearcoatMap]||null),t.clearcoatRoughnessMap!==void 0&&(this.clearcoatRoughnessMap=e[t.clearcoatRoughnessMap]||null),t.clearcoatNormalMap!==void 0&&(this.clearcoatNormalMap=e[t.clearcoatNormalMap]||null),t.clearcoatNormalScale!==void 0&&(this.clearcoatNormalScale=new Gt().fromArray(t.clearcoatNormalScale)),t.diffuseRoughnessMap!==void 0&&(this.diffuseRoughnessMap=e[t.diffuseRoughnessMap]||null),t.iridescenceMap!==void 0&&(this.iridescenceMap=e[t.iridescenceMap]||null),t.iridescenceThicknessMap!==void 0&&(this.iridescenceThicknessMap=e[t.iridescenceThicknessMap]||null),t.transmissionMap!==void 0&&(this.transmissionMap=e[t.transmissionMap]||null),t.thicknessMap!==void 0&&(this.thicknessMap=e[t.thicknessMap]||null),t.anisotropyMap!==void 0&&(this.anisotropyMap=e[t.anisotropyMap]||null),t.sheenColorMap!==void 0&&(this.sheenColorMap=e[t.sheenColorMap]||null),t.sheenRoughnessMap!==void 0&&(this.sheenRoughnessMap=e[t.sheenRoughnessMap]||null),this}clone(){return new this.constructor().copy(this)}copy(t){this.name=t.name,this.blending=t.blending,this.side=t.side,this.vertexColors=t.vertexColors,this.opacity=t.opacity,this.transparent=t.transparent,this.blendSrc=t.blendSrc,this.blendDst=t.blendDst,this.blendEquation=t.blendEquation,this.blendSrcAlpha=t.blendSrcAlpha,this.blendDstAlpha=t.blendDstAlpha,this.blendEquationAlpha=t.blendEquationAlpha,this.blendColor.copy(t.blendColor),this.blendAlpha=t.blendAlpha,this.depthFunc=t.depthFunc,this.depthTest=t.depthTest,this.depthWrite=t.depthWrite,this.stencilWriteMask=t.stencilWriteMask,this.stencilFunc=t.stencilFunc,this.stencilRef=t.stencilRef,this.stencilFuncMask=t.stencilFuncMask,this.stencilFail=t.stencilFail,this.stencilZFail=t.stencilZFail,this.stencilZPass=t.stencilZPass,this.stencilWrite=t.stencilWrite;let e=t.clippingPlanes,n=null;if(e!==null){let s=e.length;n=new Array(s);for(let r=0;r!==s;++r)n[r]=e[r].clone()}return this.clippingPlanes=n,this.clipIntersection=t.clipIntersection,this.clipShadows=t.clipShadows,this.shadowSide=t.shadowSide,this.colorWrite=t.colorWrite,this.precision=t.precision,this.polygonOffset=t.polygonOffset,this.polygonOffsetFactor=t.polygonOffsetFactor,this.polygonOffsetUnits=t.polygonOffsetUnits,this.dithering=t.dithering,this.alphaTest=t.alphaTest,this.alphaHash=t.alphaHash,this.alphaToCoverage=t.alphaToCoverage,this.premultipliedAlpha=t.premultipliedAlpha,this.forceSinglePass=t.forceSinglePass,this.allowOverride=t.allowOverride,this.visible=t.visible,this.toneMapped=t.toneMapped,this.userData=JSON.parse(JSON.stringify(t.userData)),this}dispose(){this.dispatchEvent({type:"dispose"})}set needsUpdate(t){t===!0&&this.version++}};var Xn=new O,Jo=new O,Pr=new O,Nr=new O,Ri=class{constructor(t=new O,e=new O(0,0,-1)){this.origin=t,this.direction=e}set(t,e){return this.origin.copy(t),this.direction.copy(e),this}copy(t){return this.origin.copy(t.origin),this.direction.copy(t.direction),this}at(t,e){return e.copy(this.origin).addScaledVector(this.direction,t)}lookAt(t){return this.direction.copy(t).sub(this.origin).normalize(),this}recast(t){return this.origin.copy(this.at(t,Xn)),this}closestPointToPoint(t,e){e.subVectors(t,this.origin);let n=e.dot(this.direction);return n<0?e.copy(this.origin):e.copy(this.origin).addScaledVector(this.direction,n)}distanceToPoint(t){return Math.sqrt(this.distanceSqToPoint(t))}distanceSqToPoint(t){let e=Xn.subVectors(t,this.origin).dot(this.direction);return e<0?this.origin.distanceToSquared(t):(Xn.copy(this.origin).addScaledVector(this.direction,e),Xn.distanceToSquared(t))}distanceSqToSegment(t,e,n,s){Jo.copy(t).add(e).multiplyScalar(.5),Pr.copy(e).sub(t).normalize(),Nr.copy(this.origin).sub(Jo);let r=t.distanceTo(e)*.5,a=-this.direction.dot(Pr),o=Nr.dot(this.direction),l=-Nr.dot(Pr),c=Nr.lengthSq(),d=Math.abs(1-a*a),p,h,u,g;if(d>0)if(p=a*l-o,h=a*o-l,g=r*d,p>=0)if(h>=-g)if(h<=g){let v=1/d;p*=v,h*=v,u=p*(p+a*h+2*o)+h*(a*p+h+2*l)+c}else h=r,p=Math.max(0,-(a*h+o)),u=-p*p+h*(h+2*l)+c;else h=-r,p=Math.max(0,-(a*h+o)),u=-p*p+h*(h+2*l)+c;else h<=-g?(p=Math.max(0,-(-a*r+o)),h=p>0?-r:Math.min(Math.max(-r,-l),r),u=-p*p+h*(h+2*l)+c):h<=g?(p=0,h=Math.min(Math.max(-r,-l),r),u=h*(h+2*l)+c):(p=Math.max(0,-(a*r+o)),h=p>0?r:Math.min(Math.max(-r,-l),r),u=-p*p+h*(h+2*l)+c);else h=a>0?-r:r,p=Math.max(0,-(a*h+o)),u=-p*p+h*(h+2*l)+c;return n&&n.copy(this.origin).addScaledVector(this.direction,p),s&&s.copy(Jo).addScaledVector(Pr,h),u}intersectSphere(t,e){if(t.radius<0)return null;Xn.subVectors(t.center,this.origin);let n=Xn.dot(this.direction),s=Xn.dot(Xn)-n*n,r=t.radius*t.radius;if(s>r)return null;let a=Math.sqrt(r-s),o=n-a,l=n+a;return l<0?null:o<0?this.at(l,e):this.at(o,e)}intersectsSphere(t){return t.radius<0?!1:this.distanceSqToPoint(t.center)<=t.radius*t.radius}distanceToPlane(t){let e=t.normal.dot(this.direction);if(e===0)return t.distanceToPoint(this.origin)===0?0:null;let n=-(this.origin.dot(t.normal)+t.constant)/e;return n>=0?n:null}intersectPlane(t,e){let n=this.distanceToPlane(t);return n===null?null:this.at(n,e)}intersectsPlane(t){let e=t.distanceToPoint(this.origin);return e===0||t.normal.dot(this.direction)*e<0}intersectBox(t,e){let n,s,r,a,o,l,c=1/this.direction.x,d=1/this.direction.y,p=1/this.direction.z,h=this.origin;return c>=0?(n=(t.min.x-h.x)*c,s=(t.max.x-h.x)*c):(n=(t.max.x-h.x)*c,s=(t.min.x-h.x)*c),d>=0?(r=(t.min.y-h.y)*d,a=(t.max.y-h.y)*d):(r=(t.max.y-h.y)*d,a=(t.min.y-h.y)*d),n>a||r>s||((r>n||isNaN(n))&&(n=r),(a<s||isNaN(s))&&(s=a),p>=0?(o=(t.min.z-h.z)*p,l=(t.max.z-h.z)*p):(o=(t.max.z-h.z)*p,l=(t.min.z-h.z)*p),n>l||o>s)||((o>n||n!==n)&&(n=o),(l<s||s!==s)&&(s=l),s<0)?null:this.at(n>=0?n:s,e)}intersectsBox(t){return this.intersectBox(t,Xn)!==null}intersectTriangle(t,e,n,s,r){let a=this.origin,o=this.direction,l=o.x,c=o.y,d=o.z,p=t.x-a.x,h=t.y-a.y,u=t.z-a.z,g=e.x-a.x,v=e.y-a.y,m=e.z-a.z,f=n.x-a.x,M=n.y-a.y,C=n.z-a.z,T=Math.abs(l),R=Math.abs(c),A=Math.abs(d),x,S,B,I,F,V,K,N,W,j,q,st;if(T>=R&&T>=A?(B=l,V=p,W=g,st=f,l>=0?(x=c,S=d,I=h,F=u,K=v,N=m,j=M,q=C):(x=d,S=c,I=u,F=h,K=m,N=v,j=C,q=M)):R>=A?(B=c,V=h,W=v,st=M,c>=0?(x=d,S=l,I=u,F=p,K=m,N=g,j=C,q=f):(x=l,S=d,I=p,F=u,K=g,N=m,j=f,q=C)):(B=d,V=u,W=m,st=C,d>=0?(x=l,S=c,I=p,F=h,K=g,N=v,j=f,q=M):(x=c,S=l,I=h,F=p,K=v,N=g,j=M,q=f)),B===0)return null;let Y=x/B,nt=S/B,it=1/B,wt=I-Y*V,kt=F-nt*V,$=K-Y*W,xt=N-nt*W,vt=j-Y*st,Et=q-nt*st,yt=vt*xt-Et*$,Xt=wt*Et-kt*vt,we=$*kt-xt*wt;if(s){if(yt<0||Xt<0||we<0)return null}else if((yt<0||Xt<0||we<0)&&(yt>0||Xt>0||we>0))return null;let Ot=yt+Xt+we;if(Ot===0)return null;let ae=it*(yt*V+Xt*W+we*st);return(Ot>0?ae<0:ae>0)?null:this.at(ae/Ot,r)}applyMatrix4(t){return this.origin.applyMatrix4(t),this.direction.transformDirection(t),this}equals(t){return t.origin.equals(this.origin)&&t.direction.equals(this.direction)}clone(){return new this.constructor().copy(this)}},ca=class extends Jn{constructor(t){super(),this.isMeshBasicMaterial=!0,this.type="MeshBasicMaterial",this.color=new Ht(16777215),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new Kn,this.combine=pl,this.reflectivity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.color.copy(t.color),this.map=t.map,this.lightMap=t.lightMap,this.lightMapIntensity=t.lightMapIntensity,this.aoMap=t.aoMap,this.aoMapIntensity=t.aoMapIntensity,this.specularMap=t.specularMap,this.alphaMap=t.alphaMap,this.envMap=t.envMap,this.envMapRotation.copy(t.envMapRotation),this.combine=t.combine,this.reflectivity=t.reflectivity,this.refractionRatio=t.refractionRatio,this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this.wireframeLinecap=t.wireframeLinecap,this.wireframeLinejoin=t.wireframeLinejoin,this.fog=t.fog,this}},jc=new ye,Ei=new Ri,Ir=new Ci,Qc=new O,Lr=new O,Dr=new O,Ur=new O,$o=new O,Fr=new O,th=new O,Or=new O,vn=class extends Ve{constructor(t=new pn,e=new ca){super(),this.isMesh=!0,this.type="Mesh",this.geometry=t,this.material=e,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.count=1,this.updateMorphTargets()}copy(t,e){return super.copy(t,e),t.morphTargetInfluences!==void 0?this.morphTargetInfluences=t.morphTargetInfluences.slice():this.morphTargetInfluences=void 0,t.morphTargetDictionary!==void 0?this.morphTargetDictionary=Object.assign({},t.morphTargetDictionary):this.morphTargetDictionary=void 0,this.material=Array.isArray(t.material)?t.material.slice():t.material,this.geometry=t.geometry,this}updateMorphTargets(){let e=this.geometry.morphAttributes,n=Object.keys(e);if(n.length>0){let s=e[n[0]];if(s!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let r=0,a=s.length;r<a;r++){let o=s[r].name||String(r);this.morphTargetInfluences.push(0),this.morphTargetDictionary[o]=r}}}}getVertexPosition(t,e){let n=this.geometry,s=n.attributes.position,r=n.morphAttributes.position,a=n.morphTargetsRelative;e.fromBufferAttribute(s,t);let o=this.morphTargetInfluences;if(r&&o){Fr.set(0,0,0);for(let l=0,c=r.length;l<c;l++){let d=o[l],p=r[l];d!==0&&($o.fromBufferAttribute(p,t),a?Fr.addScaledVector($o,d):Fr.addScaledVector($o.sub(e),d))}e.add(Fr)}return e}intersectsFrustum(t){return t.intersectsObject(this)}raycast(t,e){let n=this.geometry,s=this.material,r=this.matrixWorld;s!==void 0&&(n.boundingSphere===null&&n.computeBoundingSphere(),Ir.copy(n.boundingSphere),Ir.applyMatrix4(r),Ei.copy(t.ray).recast(t.near),!(Ir.containsPoint(Ei.origin)===!1&&(Ei.intersectSphere(Ir,Qc)===null||Ei.origin.distanceToSquared(Qc)>(t.far-t.near)**2))&&(jc.copy(r).invert(),Ei.copy(t.ray).applyMatrix4(jc),!(n.boundingBox!==null&&Ei.intersectsBox(n.boundingBox)===!1)&&this._computeIntersections(t,e,Ei)))}_computeIntersections(t,e,n){let s,r=this.geometry,a=this.material,o=r.index,l=r.attributes.position,c=r.attributes.uv,d=r.attributes.uv1,p=r.attributes.normal,h=r.groups,u=r.drawRange;if(o!==null)if(Array.isArray(a))for(let g=0,v=h.length;g<v;g++){let m=h[g],f=a[m.materialIndex],M=Math.max(m.start,u.start),C=Math.min(o.count,Math.min(m.start+m.count,u.start+u.count));for(let T=M,R=C;T<R;T+=3){let A=o.getX(T),x=o.getX(T+1),S=o.getX(T+2);s=Br(this,f,t,n,c,d,p,A,x,S),s&&(s.faceIndex=Math.floor(T/3),s.face.materialIndex=m.materialIndex,e.push(s))}}else{let g=Math.max(0,u.start),v=Math.min(o.count,u.start+u.count);for(let m=g,f=v;m<f;m+=3){let M=o.getX(m),C=o.getX(m+1),T=o.getX(m+2);s=Br(this,a,t,n,c,d,p,M,C,T),s&&(s.faceIndex=Math.floor(m/3),e.push(s))}}else if(l!==void 0)if(Array.isArray(a))for(let g=0,v=h.length;g<v;g++){let m=h[g],f=a[m.materialIndex],M=Math.max(m.start,u.start),C=Math.min(l.count,Math.min(m.start+m.count,u.start+u.count));for(let T=M,R=C;T<R;T+=3){let A=T,x=T+1,S=T+2;s=Br(this,f,t,n,c,d,p,A,x,S),s&&(s.faceIndex=Math.floor(T/3),s.face.materialIndex=m.materialIndex,e.push(s))}}else{let g=Math.max(0,u.start),v=Math.min(l.count,u.start+u.count);for(let m=g,f=v;m<f;m+=3){let M=m,C=m+1,T=m+2;s=Br(this,a,t,n,c,d,p,M,C,T),s&&(s.faceIndex=Math.floor(m/3),e.push(s))}}}};function Wf(i,t,e,n,s,r,a,o){let l;if(t.side===nn?l=n.intersectTriangle(a,r,s,!0,o):l=n.intersectTriangle(s,r,a,t.side===mi,o),l===null)return null;Or.copy(o),Or.applyMatrix4(i.matrixWorld);let c=e.ray.origin.distanceTo(Or);return c<e.near||c>e.far?null:{distance:c,point:Or.clone(),object:i}}function Br(i,t,e,n,s,r,a,o,l,c){i.getVertexPosition(o,Lr),i.getVertexPosition(l,Dr),i.getVertexPosition(c,Ur);let d=Wf(i,t,e,n,Lr,Dr,Ur,th);if(d){let p=new O;qn.getBarycoord(th,Lr,Dr,Ur,p),s&&(d.uv=qn.getInterpolatedAttribute(s,o,l,c,p,new Gt)),r&&(d.uv1=qn.getInterpolatedAttribute(r,o,l,c,p,new Gt)),a&&(d.normal=qn.getInterpolatedAttribute(a,o,l,c,p,new O),d.normal.dot(n.direction)>0&&d.normal.multiplyScalar(-1));let h={a:o,b:l,c,normal:new O,materialIndex:0};qn.getNormal(Lr,Dr,Ur,h.normal),d.face=h,d.barycoord=p}return d}var ha=class extends rn{constructor(t=null,e=1,n=1,s,r,a,o,l,c=Be,d=Be,p,h){super(null,a,o,l,c,d,s,r,p,h),this.isDataTexture=!0,this.image={data:t,width:e,height:n},this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}};var Ai=new Ci,Xf=new Gt(.5,.5),kr=new O,ci=class{constructor(t=new ze,e=new ze,n=new ze,s=new ze,r=new ze,a=new ze){this.planes=[t,e,n,s,r,a]}set(t,e,n,s,r,a){let o=this.planes;return o[0].copy(t),o[1].copy(e),o[2].copy(n),o[3].copy(s),o[4].copy(r),o[5].copy(a),this}copy(t){let e=this.planes;for(let n=0;n<6;n++)e[n].copy(t.planes[n]);return this}setFromProjectionMatrix(t,e=_n,n=!1){let s=this.planes,r=t.elements,a=r[0],o=r[1],l=r[2],c=r[3],d=r[4],p=r[5],h=r[6],u=r[7],g=r[8],v=r[9],m=r[10],f=r[11],M=r[12],C=r[13],T=r[14],R=r[15];if(s[0].setComponents(c-a,u-d,f-g,R-M).normalize(),s[1].setComponents(c+a,u+d,f+g,R+M).normalize(),s[2].setComponents(c+o,u+p,f+v,R+C).normalize(),s[3].setComponents(c-o,u-p,f-v,R-C).normalize(),n)s[4].setComponents(l,h,m,T).normalize(),s[5].setComponents(c-l,u-h,f-m,R-T).normalize();else if(s[4].setComponents(c-l,u-h,f-m,R-T).normalize(),e===_n)s[5].setComponents(c+l,u+h,f+m,R+T).normalize();else if(e===es)s[5].setComponents(l,h,m,T).normalize();else throw new Error("THREE.Frustum.setFromProjectionMatrix(): Invalid coordinate system: "+e);return this}intersectsObject(t){if(t.boundingSphere!==void 0)t.boundingSphere===null&&t.computeBoundingSphere(),Ai.copy(t.boundingSphere).applyMatrix4(t.matrixWorld);else{let e=t.geometry;e.boundingSphere===null&&e.computeBoundingSphere(),Ai.copy(e.boundingSphere).applyMatrix4(t.matrixWorld)}return this.intersectsSphere(Ai)}intersectsSprite(t){Ai.center.set(0,0,0);let e=Xf.distanceTo(t.center);return Ai.radius=.7071067811865476+e,Ai.applyMatrix4(t.matrixWorld),this.intersectsSphere(Ai)}intersectsSphere(t){let e=this.planes,n=t.center,s=-t.radius;for(let r=0;r<6;r++)if(e[r].distanceToPoint(n)<s)return!1;return!0}intersectsBox(t){let e=this.planes;for(let n=0;n<6;n++){let s=e[n];if(kr.x=s.normal.x>0?t.max.x:t.min.x,kr.y=s.normal.y>0?t.max.y:t.min.y,kr.z=s.normal.z>0?t.max.z:t.min.z,s.distanceToPoint(kr)<0)return!1}return!0}containsPoint(t){let e=this.planes;for(let n=0;n<6;n++)if(e[n].distanceToPoint(t)<0)return!1;return!0}clone(){return new this.constructor().copy(this)}},eh=new ye,da=class i{constructor(){this.coordinateSystem=_n,this._frustums=[],this._count=0}setFromArrayCamera(t){let e=t.cameras,n=this._frustums;for(let s=0;s<e.length;s++){let r=e[s];eh.multiplyMatrices(r.projectionMatrix,r.matrixWorldInverse),n[s]===void 0&&(n[s]=new ci),n[s].setFromProjectionMatrix(eh,r.coordinateSystem,r.reversedDepth)}return this._count=e.length,this}getFrustum(t){return this._frustums[t]}intersectsObject(t){let e=this._frustums;for(let n=0;n<this._count;n++)if(e[n].intersectsObject(t))return!0;return!1}intersectsSprite(t){let e=this._frustums;for(let n=0;n<this._count;n++)if(e[n].intersectsSprite(t))return!0;return!1}intersectsSphere(t){let e=this._frustums;for(let n=0;n<this._count;n++)if(e[n].intersectsSphere(t))return!0;return!1}intersectsBox(t){let e=this._frustums;for(let n=0;n<this._count;n++)if(e[n].intersectsBox(t))return!0;return!1}containsPoint(t){let e=this._frustums;for(let n=0;n<this._count;n++)if(e[n].containsPoint(t))return!0;return!1}copy(t){this.coordinateSystem=t.coordinateSystem;let e=this._frustums,n=t._frustums;for(let s=0;s<t._count;s++)e[s]===void 0&&(e[s]=new ci),e[s].copy(n[s]);return this._count=t._count,this}clone(){return new i().copy(this)}};var Pi=class extends Jn{constructor(t){super(),this.isLineBasicMaterial=!0,this.type="LineBasicMaterial",this.color=new Ht(16777215),this.map=null,this.linewidth=1,this.linecap="round",this.linejoin="round",this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.color.copy(t.color),this.map=t.map,this.linewidth=t.linewidth,this.linecap=t.linecap,this.linejoin=t.linejoin,this.fog=t.fog,this}},ua=new O,fa=new O,nh=new ye,Cs=new Ri,zr=new Ci,jo=new O,ih=new O,pa=class extends Ve{constructor(t=new pn,e=new Pi){super(),this.isLine=!0,this.type="Line",this.geometry=t,this.material=e,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.updateMorphTargets()}copy(t,e){return super.copy(t,e),t.morphTargetInfluences!==void 0?this.morphTargetInfluences=t.morphTargetInfluences.slice():this.morphTargetInfluences=void 0,t.morphTargetDictionary!==void 0?this.morphTargetDictionary=Object.assign({},t.morphTargetDictionary):this.morphTargetDictionary=void 0,this.material=Array.isArray(t.material)?t.material.slice():t.material,this.geometry=t.geometry,this}computeLineDistances(){let t=this.geometry;if(t.index===null){let e=t.attributes.position,n=[0];for(let s=1,r=e.count;s<r;s++)ua.fromBufferAttribute(e,s-1),fa.fromBufferAttribute(e,s),n[s]=n[s-1],n[s]+=ua.distanceTo(fa);t.setAttribute("lineDistance",new Ge(n,1))}else Ft("Line.computeLineDistances(): Computation only possible with non-indexed BufferGeometry.");return this}intersectsFrustum(t){return t.intersectsObject(this)}raycast(t,e){let n=this.geometry,s=this.matrixWorld,r=t.params.Line.threshold,a=n.drawRange;if(n.boundingSphere===null&&n.computeBoundingSphere(),zr.copy(n.boundingSphere),zr.applyMatrix4(s),zr.radius+=r,t.ray.intersectsSphere(zr)===!1)return;nh.copy(s).invert(),Cs.copy(t.ray).applyMatrix4(nh);let o=r/((this.scale.x+this.scale.y+this.scale.z)/3),l=o*o,c=this.isLineSegments?2:1,d=n.index,h=n.attributes.position;if(d!==null){let u=Math.max(0,a.start),g=Math.min(d.count,a.start+a.count);for(let v=u,m=g-1;v<m;v+=c){let f=d.getX(v),M=d.getX(v+1),C=Gr(this,t,Cs,l,f,M,v);C&&e.push(C)}if(this.isLineLoop){let v=d.getX(g-1),m=d.getX(u),f=Gr(this,t,Cs,l,v,m,g-1);f&&e.push(f)}}else{let u=Math.max(0,a.start),g=Math.min(h.count,a.start+a.count);for(let v=u,m=g-1;v<m;v+=c){let f=Gr(this,t,Cs,l,v,v+1,v);f&&e.push(f)}if(this.isLineLoop){let v=Gr(this,t,Cs,l,g-1,u,g-1);v&&e.push(v)}}}updateMorphTargets(){let e=this.geometry.morphAttributes,n=Object.keys(e);if(n.length>0){let s=e[n[0]];if(s!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let r=0,a=s.length;r<a;r++){let o=s[r].name||String(r);this.morphTargetInfluences.push(0),this.morphTargetDictionary[o]=r}}}}};function Gr(i,t,e,n,s,r,a){let o=i.geometry.attributes.position;if(ua.fromBufferAttribute(o,s),fa.fromBufferAttribute(o,r),e.distanceSqToSegment(ua,fa,jo,ih)>n)return;jo.applyMatrix4(i.matrixWorld);let c=t.ray.origin.distanceTo(jo);if(!(c<t.near||c>t.far))return{distance:c,point:ih.clone().applyMatrix4(i.matrixWorld),index:a,face:null,faceIndex:null,barycoord:null,object:i}}var sh=new O,rh=new O,as=class extends pa{constructor(t,e){super(t,e),this.isLineSegments=!0,this.type="LineSegments"}computeLineDistances(){let t=this.geometry;if(t.index===null){let e=t.attributes.position,n=[];for(let s=0,r=e.count;s<r;s+=2)sh.fromBufferAttribute(e,s),rh.fromBufferAttribute(e,s+1),n[s]=s===0?0:n[s-1],n[s+1]=n[s]+sh.distanceTo(rh);t.setAttribute("lineDistance",new Ge(n,1))}else Ft("LineSegments.computeLineDistances(): Computation only possible with non-indexed BufferGeometry.");return this}};var zs=class extends rn{constructor(t=[],e=Di,n,s,r,a,o,l,c,d){super(t,e,n,s,r,a,o,l,c,d),this.isCubeTexture=!0,this.flipY=!1}get images(){return this.image}set images(t){this.image=t}};var $n=class extends rn{constructor(t,e,n=An,s,r,a,o=Be,l=Be,c,d=Zn,p=1){if(d!==Zn&&d!==Qn)throw new Error("THREE.DepthTexture: format must be either THREE.DepthFormat or THREE.DepthStencilFormat");let h={width:t,height:e,depth:p};super(h,s,r,a,o,l,d,n,c),this.isDepthTexture=!0,this.flipY=!1,this.generateMipmaps=!1,this.compareFunction=null}copy(t){return super.copy(t),this.source=new ss(Object.assign({},t.image)),this.compareFunction=t.compareFunction,this}toJSON(t){let e=super.toJSON(t);return e.compareFunction=this.compareFunction,e}},Gs=class extends $n{constructor(t,e=An,n=Di,s,r,a=Be,o=Be,l,c=Zn){let d={width:t,height:t,depth:1},p=[d,d,d,d,d,d];super(t,t,e,n,s,r,a,o,l,c),this.image=p,this.isCubeDepthTexture=!0,this.isCubeTexture=!0}get images(){return this.image}set images(t){this.image=t}},Vs=class extends rn{constructor(t=null){super(),this.sourceTexture=t,this.isExternalTexture=!0}copy(t){return super.copy(t),this.sourceTexture=t.sourceTexture,this}},os=class i extends pn{constructor(t=1,e=1,n=1,s=1,r=1,a=1){super(),this.type="BoxGeometry",this.parameters={width:t,height:e,depth:n,widthSegments:s,heightSegments:r,depthSegments:a};let o=this;s=Math.floor(s),r=Math.floor(r),a=Math.floor(a);let l=[],c=[],d=[],p=[],h=0,u=0;g("z","y","x",-1,-1,n,e,t,a,r,0),g("z","y","x",1,-1,n,e,-t,a,r,1),g("x","z","y",1,1,t,n,e,s,a,2),g("x","z","y",1,-1,t,n,-e,s,a,3),g("x","y","z",1,-1,t,e,n,s,r,4),g("x","y","z",-1,-1,t,e,-n,s,r,5),this.setIndex(l),this.setAttribute("position",new Ge(c,3)),this.setAttribute("normal",new Ge(d,3)),this.setAttribute("uv",new Ge(p,2));function g(v,m,f,M,C,T,R,A,x,S,B){let I=T/x,F=R/S,V=T/2,K=R/2,N=A/2,W=x+1,j=S+1,q=0,st=0,Y=new O;for(let nt=0;nt<j;nt++){let it=nt*F-K;for(let wt=0;wt<W;wt++){let kt=wt*I-V;Y[v]=kt*M,Y[m]=it*C,Y[f]=N,c.push(Y.x,Y.y,Y.z),Y[v]=0,Y[m]=0,Y[f]=A>0?1:-1,d.push(Y.x,Y.y,Y.z),p.push(wt/x),p.push(1-nt/S),q+=1}}for(let nt=0;nt<S;nt++)for(let it=0;it<x;it++){let wt=h+it+W*nt,kt=h+it+W*(nt+1),$=h+(it+1)+W*(nt+1),xt=h+(it+1)+W*nt;l.push(wt,kt,xt),l.push(kt,$,xt),st+=6}o.addGroup(u,st,B),u+=st,h+=q}}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new i(t.width,t.height,t.depth,t.widthSegments,t.heightSegments,t.depthSegments)}};var Vr=new O,Hr=new O,Qo=new O,Wr=new qn,Hs=class extends pn{constructor(t=null,e=1){if(super(),this.type="EdgesGeometry",this.parameters={geometry:t,thresholdAngle:e},t!==null){let s=Math.pow(10,4),r=Math.cos(ji*e),a=t.getIndex(),o=t.getAttribute("position"),l=a?a.count:o.count,c=[0,0,0],d=["a","b","c"],p=new Array(3),h=new Map,u=[];for(let g=0;g<l;g+=3){a?(c[0]=a.getX(g),c[1]=a.getX(g+1),c[2]=a.getX(g+2)):(c[0]=g,c[1]=g+1,c[2]=g+2);let{a:v,b:m,c:f}=Wr;if(v.fromBufferAttribute(o,c[0]),m.fromBufferAttribute(o,c[1]),f.fromBufferAttribute(o,c[2]),Wr.getNormal(Qo),p[0]=`${Math.round(v.x*s)},${Math.round(v.y*s)},${Math.round(v.z*s)}`,p[1]=`${Math.round(m.x*s)},${Math.round(m.y*s)},${Math.round(m.z*s)}`,p[2]=`${Math.round(f.x*s)},${Math.round(f.y*s)},${Math.round(f.z*s)}`,!(p[0]===p[1]||p[1]===p[2]||p[2]===p[0]))for(let M=0;M<3;M++){let C=(M+1)%3,T=p[M],R=p[C],A=Wr[d[M]],x=Wr[d[C]],S=`${T}_${R}`,B=`${R}_${T}`,I=h.get(B);I?(Qo.dot(I.normal)<=r&&(u.push(A.x,A.y,A.z),u.push(x.x,x.y,x.z)),h.set(B,null)):h.has(S)||h.set(S,{index0:c[M],index1:c[C],normal:Qo.clone()})}}for(let g of h.values())if(g){let{index0:v,index1:m}=g;Vr.fromBufferAttribute(o,v),Hr.fromBufferAttribute(o,m),u.push(Vr.x,Vr.y,Vr.z),u.push(Hr.x,Hr.y,Hr.z)}this.setAttribute("position",new Ge(u,3))}}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}};var Ws=class i extends pn{constructor(t=1,e=1,n=1,s=1){super(),this.type="PlaneGeometry",this.parameters={width:t,height:e,widthSegments:n,heightSegments:s};let r=t/2,a=e/2,o=Math.floor(n),l=Math.floor(s),c=o+1,d=l+1,p=t/o,h=e/l,u=[],g=[],v=[],m=[];for(let f=0;f<d;f++){let M=f*h-a;for(let C=0;C<c;C++){let T=C*p-r;g.push(T,-M,0),v.push(0,0,1),m.push(C/o),m.push(1-f/l)}}for(let f=0;f<l;f++)for(let M=0;M<o;M++){let C=M+c*f,T=M+c*(f+1),R=M+1+c*(f+1),A=M+1+c*f;u.push(C,T,A),u.push(T,R,A)}this.setIndex(u),this.setAttribute("position",new Ge(g,3)),this.setAttribute("normal",new Ge(v,3)),this.setAttribute("uv",new Ge(m,2))}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new i(t.width,t.height,t.widthSegments,t.heightSegments)}};function Fi(i){let t={};for(let e in i){t[e]={};for(let n in i[e]){let s=i[e][n];if(ah(s))s.isRenderTargetTexture?(Ft("UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms()."),t[e][n]=null):t[e][n]=s.clone();else if(Array.isArray(s))if(ah(s[0])){let r=[];for(let a=0,o=s.length;a<o;a++)r[a]=s[a].clone();t[e][n]=r}else t[e][n]=s.slice();else t[e][n]=s}}return t}function Ze(i){let t={};for(let e=0;e<i.length;e++){let n=Fi(i[e]);for(let s in n)t[s]=n[s]}return t}function ah(i){return i&&(i.isColor||i.isMatrix3||i.isMatrix4||i.isVector2||i.isVector3||i.isVector4||i.isTexture||i.isQuaternion)}function qf(i){let t=[];for(let e=0;e<i.length;e++)t.push(i[e].clone());return t}function kl(i){let t=i.getRenderTarget();return t===null?i.outputColorSpace:t.isXRRenderTarget===!0?t.texture.colorSpace:ne.workingColorSpace}var Qh={clone:Fi,merge:Ze},Yf=`void main() {
	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}`,Zf=`void main() {
	gl_FragColor = vec4( 1.0, 0.0, 0.0, 1.0 );
}`,Un=class extends Jn{constructor(t){super(),this.isShaderMaterial=!0,this.type="ShaderMaterial",this.defines={},this.uniforms={},this.uniformsGroups=[],this.vertexShader=Yf,this.fragmentShader=Zf,this.linewidth=1,this.wireframe=!1,this.wireframeLinewidth=1,this.fog=!1,this.lights=!1,this.clipping=!1,this.forceSinglePass=!0,this.extensions={clipCullDistance:!1,multiDraw:!1},this.defaultAttributeValues={color:[1,1,1],uv:[0,0],uv1:[0,0]},this.index0AttributeName=void 0,this.uniformsNeedUpdate=!1,this.glslVersion=null,t!==void 0&&this.setValues(t)}copy(t){return super.copy(t),this.fragmentShader=t.fragmentShader,this.vertexShader=t.vertexShader,this.uniforms=Fi(t.uniforms),this.uniformsGroups=qf(t.uniformsGroups),this.defines=Object.assign({},t.defines),this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this.fog=t.fog,this.lights=t.lights,this.clipping=t.clipping,this.extensions=Object.assign({},t.extensions),this.glslVersion=t.glslVersion,this.defaultAttributeValues=Object.assign({},t.defaultAttributeValues),this.index0AttributeName=t.index0AttributeName,this.uniformsNeedUpdate=t.uniformsNeedUpdate,this}toJSON(t){let e=super.toJSON(t);e.glslVersion=this.glslVersion,e.uniforms={};for(let s in this.uniforms){let a=this.uniforms[s].value;a&&a.isTexture?e.uniforms[s]={type:"t",value:a.toJSON(t).uuid}:a&&a.isColor?e.uniforms[s]={type:"c",value:a.getHex()}:a&&a.isVector2?e.uniforms[s]={type:"v2",value:a.toArray()}:a&&a.isVector3?e.uniforms[s]={type:"v3",value:a.toArray()}:a&&a.isVector4?e.uniforms[s]={type:"v4",value:a.toArray()}:a&&a.isMatrix3?e.uniforms[s]={type:"m3",value:a.toArray()}:a&&a.isMatrix4?e.uniforms[s]={type:"m4",value:a.toArray()}:e.uniforms[s]={value:a}}Object.keys(this.defines).length>0&&(e.defines=this.defines),e.vertexShader=this.vertexShader,e.fragmentShader=this.fragmentShader,e.lights=this.lights,e.clipping=this.clipping;let n={};for(let s in this.extensions)this.extensions[s]===!0&&(n[s]=!0);return Object.keys(n).length>0&&(e.extensions=n),e}fromJSON(t,e){if(super.fromJSON(t,e),t.uniforms!==void 0)for(let n in t.uniforms){let s=t.uniforms[n];switch(this.uniforms[n]={},s.type){case"t":this.uniforms[n].value=e[s.value]||null;break;case"c":this.uniforms[n].value=new Ht().setHex(s.value);break;case"v2":this.uniforms[n].value=new Gt().fromArray(s.value);break;case"v3":this.uniforms[n].value=new O().fromArray(s.value);break;case"v4":this.uniforms[n].value=new be().fromArray(s.value);break;case"m3":this.uniforms[n].value=new Vt().fromArray(s.value);break;case"m4":this.uniforms[n].value=new ye().fromArray(s.value);break;default:this.uniforms[n].value=s.value}}if(t.defines!==void 0&&(this.defines=t.defines),t.vertexShader!==void 0&&(this.vertexShader=t.vertexShader),t.fragmentShader!==void 0&&(this.fragmentShader=t.fragmentShader),t.glslVersion!==void 0&&(this.glslVersion=t.glslVersion),t.extensions!==void 0)for(let n in t.extensions)this.extensions[n]=t.extensions[n];return t.lights!==void 0&&(this.lights=t.lights),t.clipping!==void 0&&(this.clipping=t.clipping),this}},ma=class extends Un{constructor(t){super(t),this.isRawShaderMaterial=!0,this.type="RawShaderMaterial"}},Xs=class extends Jn{constructor(t){super(),this.isMeshStandardMaterial=!0,this.type="MeshStandardMaterial",this.defines={STANDARD:""},this.color=new Ht(16777215),this.roughness=1,this.metalness=0,this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.emissive=new Ht(0),this.emissiveIntensity=1,this.emissiveMap=null,this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=go,this.normalScale=new Gt(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.roughnessMap=null,this.metalnessMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new Kn,this.envMapIntensity=1,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.flatShading=!1,this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.defines={STANDARD:""},this.color.copy(t.color),this.roughness=t.roughness,this.metalness=t.metalness,this.map=t.map,this.lightMap=t.lightMap,this.lightMapIntensity=t.lightMapIntensity,this.aoMap=t.aoMap,this.aoMapIntensity=t.aoMapIntensity,this.emissive.copy(t.emissive),this.emissiveMap=t.emissiveMap,this.emissiveIntensity=t.emissiveIntensity,this.bumpMap=t.bumpMap,this.bumpScale=t.bumpScale,this.normalMap=t.normalMap,this.normalMapType=t.normalMapType,this.normalScale.copy(t.normalScale),this.displacementMap=t.displacementMap,this.displacementScale=t.displacementScale,this.displacementBias=t.displacementBias,this.roughnessMap=t.roughnessMap,this.metalnessMap=t.metalnessMap,this.alphaMap=t.alphaMap,this.envMap=t.envMap,this.envMapRotation.copy(t.envMapRotation),this.envMapIntensity=t.envMapIntensity,this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this.wireframeLinecap=t.wireframeLinecap,this.wireframeLinejoin=t.wireframeLinejoin,this.flatShading=t.flatShading,this.fog=t.fog,this}};var ga=class extends Jn{constructor(t){super(),this.isMeshDepthMaterial=!0,this.type="MeshDepthMaterial",this.depthPacking=Oh,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.wireframe=!1,this.wireframeLinewidth=1,this.setValues(t)}copy(t){return super.copy(t),this.depthPacking=t.depthPacking,this.map=t.map,this.alphaMap=t.alphaMap,this.displacementMap=t.displacementMap,this.displacementScale=t.displacementScale,this.displacementBias=t.displacementBias,this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this}},xa=class extends Jn{constructor(t){super(),this.isMeshDistanceMaterial=!0,this.type="MeshDistanceMaterial",this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.setValues(t)}copy(t){return super.copy(t),this.map=t.map,this.alphaMap=t.alphaMap,this.displacementMap=t.displacementMap,this.displacementScale=t.displacementScale,this.displacementBias=t.displacementBias,this}};function Ki(i,t){return!i||i.constructor===t?i:typeof t.BYTES_PER_ELEMENT=="number"?new t(i):Array.prototype.slice.call(i)}function Xr(i){return i!==void 0&&i.inTangents!==void 0&&i.outTangents!==void 0}var hi=class{constructor(t,e,n,s){this.parameterPositions=t,this._cachedIndex=0,this.resultBuffer=s!==void 0?s:new e.constructor(n),this.sampleValues=e,this.valueSize=n,this.settings=null,this.DefaultSettings_={}}evaluate(t){let e=this.parameterPositions,n=this._cachedIndex,s=e[n],r=e[n-1];n:{t:{let a;e:{i:if(!(t<s)){for(let o=n+2;;){if(s===void 0){if(t<r)break i;return n=e.length,this._cachedIndex=n,this.copySampleValue_(n-1)}if(n===o)break;if(r=s,s=e[++n],t<s)break t}a=e.length;break e}if(!(t>=r)){let o=e[1];t<o&&(n=2,r=o);for(let l=n-2;;){if(r===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(n===l)break;if(s=r,r=e[--n-1],t>=r)break t}a=n,n=0;break e}break n}for(;n<a;){let o=n+a>>>1;t<e[o]?a=o:n=o+1}if(s=e[n],r=e[n-1],r===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(s===void 0)return n=e.length,this._cachedIndex=n,this.copySampleValue_(n-1)}this._cachedIndex=n,this.intervalChanged_(n,r,s)}return this.interpolate_(n,r,t,s)}getSettings_(){return this.settings||this.DefaultSettings_}copySampleValue_(t){let e=this.resultBuffer,n=this.sampleValues,s=this.valueSize,r=t*s;for(let a=0;a!==s;++a)e[a]=n[r+a];return e}interpolate_(){throw new Error("THREE.Interpolant: Call to abstract method.")}intervalChanged_(){}},_a=class extends hi{constructor(t,e,n,s){super(t,e,n,s),this._weightPrev=-0,this._offsetPrev=-0,this._weightNext=-0,this._offsetNext=-0,this.DefaultSettings_={endingStart:nl,endingEnd:nl}}intervalChanged_(t,e,n){let s=this.parameterPositions,r=t-2,a=t+1,o=s[r],l=s[a];if(o===void 0)switch(this.getSettings_().endingStart){case il:r=t,o=2*e-n;break;case sl:r=s.length-2,o=e+s[r]-s[r+1];break;default:r=t,o=n}if(l===void 0)switch(this.getSettings_().endingEnd){case il:a=t,l=2*n-e;break;case sl:a=1,l=n+s[1]-s[0];break;default:a=t-1,l=e}let c=(n-e)*.5,d=this.valueSize;this._weightPrev=c/(e-o),this._weightNext=c/(l-n),this._offsetPrev=r*d,this._offsetNext=a*d}interpolate_(t,e,n,s){let r=this.resultBuffer,a=this.sampleValues,o=this.valueSize,l=t*o,c=l-o,d=this._offsetPrev,p=this._offsetNext,h=this._weightPrev,u=this._weightNext,g=(n-e)/(s-e),v=g*g,m=v*g,f=-h*m+2*h*v-h*g,M=(1+h)*m+(-1.5-2*h)*v+(-.5+h)*g+1,C=(-1-u)*m+(1.5+u)*v+.5*g,T=u*m-u*v;for(let R=0;R!==o;++R)r[R]=f*a[d+R]+M*a[c+R]+C*a[l+R]+T*a[p+R];return r}},va=class extends hi{constructor(t,e,n,s){super(t,e,n,s)}interpolate_(t,e,n,s){let r=this.resultBuffer,a=this.sampleValues,o=this.valueSize,l=t*o,c=l-o,d=(n-e)/(s-e),p=1-d;for(let h=0;h!==o;++h)r[h]=a[c+h]*p+a[l+h]*d;return r}},ya=class extends hi{constructor(t,e,n,s){super(t,e,n,s)}interpolate_(t){return this.copySampleValue_(t-1)}},ba=class extends hi{interpolate_(t,e,n,s){let r=this.resultBuffer,a=this.sampleValues,o=this.valueSize,l=t*o,c=l-o,d=this.inTangents,p=this.outTangents;if(!d||!p){let g=(n-e)/(s-e),v=1-g;for(let m=0;m!==o;++m)r[m]=a[c+m]*v+a[l+m]*g;return r}let h=o*2,u=t-1;for(let g=0;g!==o;++g){let v=a[c+g],m=a[l+g],f=u*h+g*2,M=p[f],C=p[f+1],T=t*h+g*2,R=d[T],A=d[T+1],x=Jf(n,e,M,R,s);r[g]=td(x,v,C,A,m)}return r}};function td(i,t,e,n,s){let r=1-i;return r*r*r*t+3*r*r*i*e+3*r*i*i*n+i*i*i*s}function Kf(i,t,e,n,s){let r=1-i;return 3*r*r*(e-t)+6*r*i*(n-e)+3*i*i*(s-n)}function Jf(i,t,e,n,s){let r=(i-t)/(s-t);for(let a=0;a<8;a++){let o=td(r,t,e,n,s)-i;if(Math.abs(o)<1e-10)break;let l=Kf(r,t,e,n,s);if(Math.abs(l)<1e-10)break;r=Math.max(0,Math.min(1,r-o/l))}return r}var mn=class{constructor(t,e,n,s){if(t===void 0)throw new Error("THREE.KeyframeTrack: track name is undefined");if(e===void 0||e.length===0)throw new Error("THREE.KeyframeTrack: no keyframes in track named "+t);this.name=t,this.times=Ki(e,this.TimeBufferType),this.values=Ki(n,this.ValueBufferType),this.setInterpolation(s||this.DefaultInterpolation)}static toJSON(t){let e=t.constructor,n;if(e.toJSON!==this.toJSON)n=e.toJSON(t);else{n={name:t.name,times:Ki(t.times,Array),values:Ki(t.values,Array)};let s=t.getInterpolation();s!==t.DefaultInterpolation&&(n.interpolation=s),Xr(t.settings)&&(n.settings={inTangents:Ki(t.settings.inTangents,Array),outTangents:Ki(t.settings.outTangents,Array)})}return n.type=t.ValueTypeName,n}InterpolantFactoryMethodDiscrete(t){return new ya(this.times,this.values,this.getValueSize(),t)}InterpolantFactoryMethodLinear(t){return new va(this.times,this.values,this.getValueSize(),t)}InterpolantFactoryMethodSmooth(t){return new _a(this.times,this.values,this.getValueSize(),t)}InterpolantFactoryMethodBezier(t){let e=new ba(this.times,this.values,this.getValueSize(),t);return this.settings&&(e.inTangents=this.settings.inTangents,e.outTangents=this.settings.outTangents),e}setInterpolation(t){let e;switch(t){case Ns:e=this.InterpolantFactoryMethodDiscrete;break;case ra:e=this.InterpolantFactoryMethodLinear;break;case Zr:e=this.InterpolantFactoryMethodSmooth;break;case el:e=this.InterpolantFactoryMethodBezier;break}if(e===void 0){let n="unsupported interpolation for "+this.ValueTypeName+" keyframe track named "+this.name;if(this.createInterpolant===void 0)if(t!==this.DefaultInterpolation)this.setInterpolation(this.DefaultInterpolation);else throw new Error(n);return Ft("KeyframeTrack:",n),this}return this.createInterpolant=e,this}getInterpolation(){switch(this.createInterpolant){case this.InterpolantFactoryMethodDiscrete:return Ns;case this.InterpolantFactoryMethodLinear:return ra;case this.InterpolantFactoryMethodSmooth:return Zr;case this.InterpolantFactoryMethodBezier:return el}}getValueSize(){return this.values.length/this.times.length}shift(t){if(t!==0){let e=this.times;for(let n=0,s=e.length;n!==s;++n)e[n]+=t;Xr(this.settings)&&(oh(this.settings.inTangents,t),oh(this.settings.outTangents,t))}return this}scale(t){if(t!==1){let e=this.times;for(let n=0,s=e.length;n!==s;++n)e[n]*=t;Xr(this.settings)&&(lh(this.settings.inTangents,t),lh(this.settings.outTangents,t))}return this}trim(t,e){let n=this.times,s=n.length,r=0,a=s-1;for(;r!==s&&n[r]<t;)++r;for(;a!==-1&&n[a]>e;)--a;if(++a,r!==0||a!==s){r>=a&&(a=Math.max(a,1),r=a-1);let o=this.getValueSize();this.times=n.slice(r,a),this.values=this.values.slice(r*o,a*o)}return this}validate(){let t=!0,e=this.getValueSize();e-Math.floor(e)!==0&&(zt("KeyframeTrack: Invalid value size in track.",this),t=!1);let n=this.times,s=this.values,r=n.length;r===0&&(zt("KeyframeTrack: Track is empty.",this),t=!1);let a=null;for(let o=0;o!==r;o++){let l=n[o];if(typeof l=="number"&&isNaN(l)){zt("KeyframeTrack: Time is not a valid number.",this,o,l),t=!1;break}if(a!==null&&a>l){zt("KeyframeTrack: Out of order keys.",this,o,l,a),t=!1;break}a=l}if(s!==void 0&&uf(s))for(let o=0,l=s.length;o!==l;++o){let c=s[o];if(isNaN(c)){zt("KeyframeTrack: Value is not a valid number.",this,o,c),t=!1;break}}return t}optimize(){let t=this.times.slice(),e=this.values.slice(),n=this.getValueSize(),s=this.getInterpolation()===Zr,r=t.length-1,a=1;for(let o=1;o<r;++o){let l=!1,c=t[o],d=t[o+1];if(c!==d&&(o!==1||c!==t[0]))if(s)l=!0;else{let p=o*n,h=p-n,u=p+n;for(let g=0;g!==n;++g){let v=e[p+g];if(v!==e[h+g]||v!==e[u+g]){l=!0;break}}}if(l){if(o!==a){t[a]=t[o];let p=o*n,h=a*n;for(let u=0;u!==n;++u)e[h+u]=e[p+u]}++a}}if(r>0){t[a]=t[r];for(let o=r*n,l=a*n,c=0;c!==n;++c)e[l+c]=e[o+c];++a}return a!==t.length?(this.times=t.slice(0,a),this.values=e.slice(0,a*n)):(this.times=t,this.values=e),this}clone(){let t=this.times.slice(),e=this.values.slice(),n=this.constructor,s=new n(this.name,t,e);return s.createInterpolant=this.createInterpolant,Xr(this.settings)&&(s.settings={inTangents:this.settings.inTangents.slice(),outTangents:this.settings.outTangents.slice()}),s}};function oh(i,t){for(let e=0,n=i.length;e!==n;e+=2)i[e]+=t}function lh(i,t){for(let e=0,n=i.length;e!==n;e+=2)i[e]*=t}mn.prototype.ValueTypeName="";mn.prototype.TimeBufferType=Float32Array;mn.prototype.ValueBufferType=Float32Array;mn.prototype.DefaultInterpolation=ra;var di=class extends mn{constructor(t,e,n){super(t,e,n)}};di.prototype.ValueTypeName="bool";di.prototype.ValueBufferType=Array;di.prototype.DefaultInterpolation=Ns;di.prototype.InterpolantFactoryMethodLinear=void 0;di.prototype.InterpolantFactoryMethodSmooth=void 0;var Ma=class extends mn{constructor(t,e,n,s){super(t,e,n,s)}};Ma.prototype.ValueTypeName="color";var Sa=class extends mn{constructor(t,e,n,s){super(t,e,n,s)}};Sa.prototype.ValueTypeName="number";var wa=class extends hi{constructor(t,e,n,s){super(t,e,n,s)}interpolate_(t,e,n,s){let r=this.resultBuffer,a=this.sampleValues,o=this.valueSize,l=(n-e)/(s-e),c=t*o;for(let d=c+o;c!==d;c+=4)un.slerpFlat(r,0,a,c-o,a,c,l);return r}},qs=class extends mn{constructor(t,e,n,s){super(t,e,n,s)}InterpolantFactoryMethodLinear(t){return new wa(this.times,this.values,this.getValueSize(),t)}};qs.prototype.ValueTypeName="quaternion";qs.prototype.InterpolantFactoryMethodSmooth=void 0;var ui=class extends mn{constructor(t,e,n){super(t,e,n)}};ui.prototype.ValueTypeName="string";ui.prototype.ValueBufferType=Array;ui.prototype.DefaultInterpolation=Ns;ui.prototype.InterpolantFactoryMethodLinear=void 0;ui.prototype.InterpolantFactoryMethodSmooth=void 0;var Ta=class extends mn{constructor(t,e,n,s){super(t,e,n,s)}};Ta.prototype.ValueTypeName="vector";var Ea=class{constructor(t,e,n){let s=this,r=!1,a=0,o=0,l,c=[];this.onStart=void 0,this.onLoad=t,this.onProgress=e,this.onError=n,this._abortController=null,this.itemStart=function(d){o++,r===!1&&s.onStart!==void 0&&s.onStart(d,a,o),r=!0},this.itemEnd=function(d){a++,s.onProgress!==void 0&&s.onProgress(d,a,o),a===o&&(r=!1,s.onLoad!==void 0&&s.onLoad())},this.itemError=function(d){s.onError!==void 0&&s.onError(d)},this.resolveURL=function(d){return d=d.normalize("NFC"),l?l(d):d},this.setURLModifier=function(d){return l=d,this},this.addHandler=function(d,p){return c.push(d,p),this},this.removeHandler=function(d){let p=c.indexOf(d);return p!==-1&&c.splice(p,2),this},this.getHandler=function(d){for(let p=0,h=c.length;p<h;p+=2){let u=c[p],g=c[p+1];if(u.global&&(u.lastIndex=0),u.test(d))return g}return null},this.abort=function(){return this.abortController.abort(),this._abortController=null,this}}get abortController(){return this._abortController||(this._abortController=new AbortController),this._abortController}},ed=new Ea,Aa=class{constructor(t){this.manager=t!==void 0?t:ed,this.crossOrigin="anonymous",this.withCredentials=!1,this.path="",this.resourcePath="",this.requestHeader={},this.priority="auto",this.cache="default",typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}load(){}loadAsync(t,e){let n=this;return new Promise(function(s,r){n.load(t,s,e,r)})}parse(){}setCrossOrigin(t){return this.crossOrigin=t,this}setWithCredentials(t){return this.withCredentials=t,this}setPath(t){return this.path=t,this}setResourcePath(t){return this.resourcePath=t,this}setRequestHeader(t){return this.requestHeader=t,this}setPriority(t){return this.priority=t,this}setCache(t){return this.cache=t,this}abort(){return this}};Aa.DEFAULT_MATERIAL_NAME="__DEFAULT";var Ys=class extends Ve{static registerNode(t){this.prototype._lightNode=t}constructor(t,e=1){super(),this.isLight=!0,this.type="Light",this.color=new Ht(t),this.intensity=e}copy(t,e){return super.copy(t,e),this.color.copy(t.color),this.intensity=t.intensity,this}toJSON(t){let e=super.toJSON(t);return e.object.color=this.color.getHex(),e.object.intensity=this.intensity,e}},Zs=class extends Ys{constructor(t,e,n){super(t,n),this.isHemisphereLight=!0,this.type="HemisphereLight",this.position.copy(Ve.DEFAULT_UP),this.updateMatrix(),this.groundColor=new Ht(e)}copy(t,e){return super.copy(t,e),this.groundColor.copy(t.groundColor),this}toJSON(t){let e=super.toJSON(t);return e.object.groundColor=this.groundColor.getHex(),e}},tl=new ye,ch=new O,hh=new O,Ca=class{constructor(t){this.camera=t,this.intensity=1,this.bias=0,this.biasNode=null,this.normalBias=0,this.radius=1,this.blurSamples=8,this.mapSize=new Gt(512,512),this.mapType=an,this.map=null,this.mapPass=null,this.matrix=new ye,this.autoUpdate=!0,this.needsUpdate=!1,this._frustum=new ci,this._frameExtents=new Gt(1,1),this._viewportCount=1,this._viewports=[new be(0,0,1,1)]}getViewportCount(){return this._viewportCount}getCamera(){return this.camera}getFrustum(){return this._frustum}updateMatrices(t){let e=this.camera;ch.setFromMatrixPosition(t.matrixWorld),e.position.copy(ch),hh.setFromMatrixPosition(t.target.matrixWorld),e.lookAt(hh),e.updateMatrixWorld(),this._updateMatrix(e,this.matrix,this._frustum)}_updateMatrix(t,e,n,s){tl.multiplyMatrices(t.projectionMatrix,t.matrixWorldInverse),n.setFromProjectionMatrix(tl,t.coordinateSystem,t.reversedDepth);let r=this._frameExtents,a=s?s.z/r.x:1,o=s?s.w/r.y:1,l=s?s.x/r.x:0,c=s?s.y/r.y:0;t.coordinateSystem===es||t.reversedDepth?e.set(.5*a,0,0,.5*a+l,0,.5*o,0,.5*o+c,0,0,1,0,0,0,0,1):e.set(.5*a,0,0,.5*a+l,0,.5*o,0,.5*o+c,0,0,.5,.5,0,0,0,1),e.multiply(tl)}getViewport(t){return this._viewports[t]}getFrameExtents(){return this._frameExtents}dispose(){this.map&&this.map.dispose(),this.mapPass&&this.mapPass.dispose()}copy(t){return this.camera=t.camera.clone(),this.intensity=t.intensity,this.bias=t.bias,this.radius=t.radius,this.autoUpdate=t.autoUpdate,this.needsUpdate=t.needsUpdate,this.normalBias=t.normalBias,this.blurSamples=t.blurSamples,this.mapSize.copy(t.mapSize),this.mapType=t.mapType,this.biasNode=t.biasNode,this}clone(){return new this.constructor().copy(this)}toJSON(){let t={};return t.intensity=this.intensity,t.bias=this.bias,t.normalBias=this.normalBias,t.radius=this.radius,t.blurSamples=this.blurSamples,t.mapSize=this.mapSize.toArray(),t.mapType=this.mapType,t.camera=this.camera.toJSON(!1).object,delete t.camera.matrix,t}},qr=new O,Yr=new un,In=new O,Ks=class extends Ve{constructor(){super(),this.isCamera=!0,this.type="Camera",this.matrixWorldInverse=new ye,this.projectionMatrix=new ye,this.projectionMatrixInverse=new ye,this.coordinateSystem=_n,this._reversedDepth=!1}get reversedDepth(){return this._reversedDepth}copy(t,e){return super.copy(t,e),this.matrixWorldInverse.copy(t.matrixWorldInverse),this.projectionMatrix.copy(t.projectionMatrix),this.projectionMatrixInverse.copy(t.projectionMatrixInverse),this.coordinateSystem=t.coordinateSystem,this}getWorldDirection(t){return super.getWorldDirection(t).negate()}updateMatrixWorld(t){super.updateMatrixWorld(t),this.matrixWorld.decompose(qr,Yr,In),In.x===1&&In.y===1&&In.z===1?this.matrixWorldInverse.copy(this.matrixWorld).invert():this.matrixWorldInverse.compose(qr,Yr,In.set(1,1,1)).invert()}updateWorldMatrix(t,e,n=!1){super.updateWorldMatrix(t,e,n),this.matrixWorld.decompose(qr,Yr,In),In.x===1&&In.y===1&&In.z===1?this.matrixWorldInverse.copy(this.matrixWorld).invert():this.matrixWorldInverse.compose(qr,Yr,In.set(1,1,1)).invert()}clone(){return new this.constructor().copy(this)}},oi=new O,dh=new Gt,uh=new Gt,tn=class extends Ks{constructor(t=50,e=1,n=.1,s=2e3){super(),this.isPerspectiveCamera=!0,this.type="PerspectiveCamera",this.fov=t,this.zoom=1,this.near=n,this.far=s,this.focus=10,this.aspect=e,this.view=null,this.filmGauge=35,this.filmOffset=0,this.updateProjectionMatrix()}copy(t,e){return super.copy(t,e),this.fov=t.fov,this.zoom=t.zoom,this.near=t.near,this.far=t.far,this.focus=t.focus,this.aspect=t.aspect,this.view=t.view===null?null:Object.assign({},t.view),this.filmGauge=t.filmGauge,this.filmOffset=t.filmOffset,this}setFocalLength(t){let e=.5*this.getFilmHeight()/t;this.fov=is*2*Math.atan(e),this.updateProjectionMatrix()}getFocalLength(){let t=Math.tan(ji*.5*this.fov);return .5*this.getFilmHeight()/t}getEffectiveFOV(){return is*2*Math.atan(Math.tan(ji*.5*this.fov)/this.zoom)}getFilmWidth(){return this.filmGauge*Math.min(this.aspect,1)}getFilmHeight(){return this.filmGauge/Math.max(this.aspect,1)}getViewBounds(t,e,n){oi.set(-1,-1,.5).applyMatrix4(this.projectionMatrixInverse),e.set(oi.x,oi.y).multiplyScalar(-t/oi.z),oi.set(1,1,.5).applyMatrix4(this.projectionMatrixInverse),n.set(oi.x,oi.y).multiplyScalar(-t/oi.z)}getViewSize(t,e){return this.getViewBounds(t,dh,uh),e.subVectors(uh,dh)}setViewOffset(t,e,n,s,r,a){this.aspect=t/e,this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=t,this.view.fullHeight=e,this.view.offsetX=n,this.view.offsetY=s,this.view.width=r,this.view.height=a,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let t=this.near,e=t*Math.tan(ji*.5*this.fov)/this.zoom,n=2*e,s=this.aspect*n,r=-.5*s,a=this.view;if(this.view!==null&&this.view.enabled){let l=a.fullWidth,c=a.fullHeight;r+=a.offsetX*s/l,e-=a.offsetY*n/c,s*=a.width/l,n*=a.height/c}let o=this.filmOffset;o!==0&&(r+=t*o/this.getFilmWidth()),this.projectionMatrix.makePerspective(r,r+s,e,e-n,t,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(t){let e=super.toJSON(t);return e.object.fov=this.fov,e.object.zoom=this.zoom,e.object.near=this.near,e.object.far=this.far,e.object.focus=this.focus,e.object.aspect=this.aspect,this.view!==null&&(e.object.view=Object.assign({},this.view)),e.object.filmGauge=this.filmGauge,e.object.filmOffset=this.filmOffset,e}};var Js=class extends Ks{constructor(t=-1,e=1,n=1,s=-1,r=.1,a=2e3){super(),this.isOrthographicCamera=!0,this.type="OrthographicCamera",this.zoom=1,this.view=null,this.left=t,this.right=e,this.top=n,this.bottom=s,this.near=r,this.far=a,this.updateProjectionMatrix()}copy(t,e){return super.copy(t,e),this.left=t.left,this.right=t.right,this.top=t.top,this.bottom=t.bottom,this.near=t.near,this.far=t.far,this.zoom=t.zoom,this.view=t.view===null?null:Object.assign({},t.view),this}setViewOffset(t,e,n,s,r,a){this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=t,this.view.fullHeight=e,this.view.offsetX=n,this.view.offsetY=s,this.view.width=r,this.view.height=a,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let t=(this.right-this.left)/(2*this.zoom),e=(this.top-this.bottom)/(2*this.zoom),n=(this.right+this.left)/2,s=(this.top+this.bottom)/2,r=n-t,a=n+t,o=s+e,l=s-e;if(this.view!==null&&this.view.enabled){let c=(this.right-this.left)/this.view.fullWidth/this.zoom,d=(this.top-this.bottom)/this.view.fullHeight/this.zoom;r+=c*this.view.offsetX,a=r+c*this.view.width,o-=d*this.view.offsetY,l=o-d*this.view.height}this.projectionMatrix.makeOrthographic(r,a,o,l,this.near,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(t){let e=super.toJSON(t);return e.object.zoom=this.zoom,e.object.left=this.left,e.object.right=this.right,e.object.top=this.top,e.object.bottom=this.bottom,e.object.near=this.near,e.object.far=this.far,this.view!==null&&(e.object.view=Object.assign({},this.view)),e}},rl=class extends Ca{constructor(){super(new Js(-5,5,5,-5,.5,500)),this.isDirectionalLightShadow=!0}},Ni=class extends Ys{constructor(t,e){super(t,e),this.isDirectionalLight=!0,this.type="DirectionalLight",this.position.copy(Ve.DEFAULT_UP),this.updateMatrix(),this.target=new Ve,this.shadow=new rl}dispose(){super.dispose(),this.shadow.dispose()}copy(t){return super.copy(t),this.target=t.target.clone(),this.shadow=t.shadow.clone(),this}toJSON(t){let e=super.toJSON(t);return e.object.shadow=this.shadow.toJSON(),e.object.target=this.target.uuid,e}};var Ji=-90,$i=1,ls=class extends Ve{constructor(t,e,n){super(),this.type="CubeCamera",this.renderTarget=n,this.coordinateSystem=null,this.activeMipmapLevel=0;let s=new tn(Ji,$i,t,e);s.layers=this.layers,this.add(s);let r=new tn(Ji,$i,t,e);r.layers=this.layers,this.add(r);let a=new tn(Ji,$i,t,e);a.layers=this.layers,this.add(a);let o=new tn(Ji,$i,t,e);o.layers=this.layers,this.add(o);let l=new tn(Ji,$i,t,e);l.layers=this.layers,this.add(l);let c=new tn(Ji,$i,t,e);c.layers=this.layers,this.add(c)}updateCoordinateSystem(){let t=this.coordinateSystem,e=this.children.concat(),[n,s,r,a,o,l]=e;for(let c of e)this.remove(c);if(t===_n)n.up.set(0,1,0),n.lookAt(1,0,0),s.up.set(0,1,0),s.lookAt(-1,0,0),r.up.set(0,0,-1),r.lookAt(0,1,0),a.up.set(0,0,1),a.lookAt(0,-1,0),o.up.set(0,1,0),o.lookAt(0,0,1),l.up.set(0,1,0),l.lookAt(0,0,-1);else if(t===es)n.up.set(0,-1,0),n.lookAt(-1,0,0),s.up.set(0,-1,0),s.lookAt(1,0,0),r.up.set(0,0,1),r.lookAt(0,1,0),a.up.set(0,0,-1),a.lookAt(0,-1,0),o.up.set(0,-1,0),o.lookAt(0,0,1),l.up.set(0,-1,0),l.lookAt(0,0,-1);else throw new Error("THREE.CubeCamera.updateCoordinateSystem(): Invalid coordinate system: "+t);for(let c of e)this.add(c),c.updateMatrixWorld()}update(t,e){this.parent===null&&this.updateMatrixWorld();let{renderTarget:n,activeMipmapLevel:s}=this;this.coordinateSystem!==t.coordinateSystem&&(this.coordinateSystem=t.coordinateSystem,this.updateCoordinateSystem());let[r,a,o,l,c,d]=this.children,p=t.getRenderTarget(),h=t.getActiveCubeFace(),u=t.getActiveMipmapLevel(),g=t.xr.enabled;t.xr.enabled=!1;let v=n.texture.mipmapsAutoUpdate;n.texture.mipmapsAutoUpdate=!1;let m=!1;t.isWebGLRenderer===!0?m=t.state.buffers.depth.getReversed():m=t.reversedDepthBuffer,t.setRenderTarget(n,0,s),m&&t.autoClear===!1&&t.clearDepth(),t.render(e,r),t.setRenderTarget(n,1,s),m&&t.autoClear===!1&&t.clearDepth(),t.render(e,a),t.setRenderTarget(n,2,s),m&&t.autoClear===!1&&t.clearDepth(),t.render(e,o),t.setRenderTarget(n,3,s),m&&t.autoClear===!1&&t.clearDepth(),t.render(e,l),t.setRenderTarget(n,4,s),m&&t.autoClear===!1&&t.clearDepth(),t.render(e,c),n.texture.mipmapsAutoUpdate=v,t.setRenderTarget(n,5,s),m&&t.autoClear===!1&&t.clearDepth(),t.render(e,d),t.setRenderTarget(p,h,u),t.xr.enabled=g,n.texture.needsPMREMUpdate=!0}},Ra=class extends tn{constructor(t=[]){super(),this.isArrayCamera=!0,this.isMultiViewCamera=!1,this.cameras=t,this.perCameraFrustumCulled=!1}};var zl="\\[\\]\\.:\\/",$f=new RegExp("["+zl+"]","g"),Gl="[^"+zl+"]",jf="[^"+zl.replace("\\.","")+"]",Qf=/((?:WC+[\/:])*)/.source.replace("WC",Gl),tp=/(WCOD+)?/.source.replace("WCOD",jf),ep=/(?:\.(WC+)(?:\[(.+)\])?)?/.source.replace("WC",Gl),np=/\.(WC+)(?:\[(.+)\])?/.source.replace("WC",Gl),ip=new RegExp("^"+Qf+tp+ep+np+"$"),sp=["material","materials","bones","map"],al=class{constructor(t,e,n){let s=n||ve.parseTrackName(e);this._targetGroup=t,this._bindings=t.subscribe_(e,s)}getValue(t,e){this.bind();let n=this._targetGroup.nCachedObjects_,s=this._bindings[n];s!==void 0&&s.getValue(t,e)}setValue(t,e){let n=this._bindings;for(let s=this._targetGroup.nCachedObjects_,r=n.length;s!==r;++s)n[s].setValue(t,e)}bind(){let t=this._bindings;for(let e=this._targetGroup.nCachedObjects_,n=t.length;e!==n;++e)t[e].bind()}unbind(){let t=this._bindings;for(let e=this._targetGroup.nCachedObjects_,n=t.length;e!==n;++e)t[e].unbind()}},ve=class i{constructor(t,e,n){this.path=e,this.parsedPath=n||i.parseTrackName(e),this.node=i.findNode(t,this.parsedPath.nodeName),this.rootNode=t,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}static create(t,e,n){return t&&t.isAnimationObjectGroup?new i.Composite(t,e,n):new i(t,e,n)}static sanitizeNodeName(t){return t.replace(/\s/g,"_").replace($f,"")}static parseTrackName(t){let e=ip.exec(t);if(e===null)throw new Error("THREE.PropertyBinding: Cannot parse trackName: "+t);let n={nodeName:e[2],objectName:e[3],objectIndex:e[4],propertyName:e[5],propertyIndex:e[6]},s=n.nodeName&&n.nodeName.lastIndexOf(".");if(s!==void 0&&s!==-1){let r=n.nodeName.substring(s+1);sp.indexOf(r)!==-1&&(n.nodeName=n.nodeName.substring(0,s),n.objectName=r)}if(n.propertyName===null||n.propertyName.length===0)throw new Error("THREE.PropertyBinding: can not parse propertyName from trackName: "+t);return n}static findNode(t,e){if(e===void 0||e===""||e==="."||e===-1||e===t.name||e===t.uuid)return t;if(t.skeleton){let n=t.skeleton.getBoneByName(e);if(n!==void 0)return n}if(t.children){let n=function(r){for(let a=0;a<r.length;a++){let o=r[a];if(o.name===e||o.uuid===e)return o;let l=n(o.children);if(l)return l}return null},s=n(t.children);if(s)return s}return null}_getValue_unavailable(){}_setValue_unavailable(){}_getValue_direct(t,e){t[e]=this.targetObject[this.propertyName]}_getValue_array(t,e){let n=this.resolvedProperty;for(let s=0,r=n.length;s!==r;++s)t[e++]=n[s]}_getValue_arrayElement(t,e){t[e]=this.resolvedProperty[this.propertyIndex]}_getValue_toArray(t,e){this.resolvedProperty.toArray(t,e)}_setValue_direct(t,e){this.targetObject[this.propertyName]=t[e]}_setValue_direct_setNeedsUpdate(t,e){this.targetObject[this.propertyName]=t[e],this.targetObject.needsUpdate=!0}_setValue_direct_setMatrixWorldNeedsUpdate(t,e){this.targetObject[this.propertyName]=t[e],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_array(t,e){let n=this.resolvedProperty;for(let s=0,r=n.length;s!==r;++s)n[s]=t[e++]}_setValue_array_setNeedsUpdate(t,e){let n=this.resolvedProperty;for(let s=0,r=n.length;s!==r;++s)n[s]=t[e++];this.targetObject.needsUpdate=!0}_setValue_array_setMatrixWorldNeedsUpdate(t,e){let n=this.resolvedProperty;for(let s=0,r=n.length;s!==r;++s)n[s]=t[e++];this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_arrayElement(t,e){this.resolvedProperty[this.propertyIndex]=t[e]}_setValue_arrayElement_setNeedsUpdate(t,e){this.resolvedProperty[this.propertyIndex]=t[e],this.targetObject.needsUpdate=!0}_setValue_arrayElement_setMatrixWorldNeedsUpdate(t,e){this.resolvedProperty[this.propertyIndex]=t[e],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_fromArray(t,e){this.resolvedProperty.fromArray(t,e)}_setValue_fromArray_setNeedsUpdate(t,e){this.resolvedProperty.fromArray(t,e),this.targetObject.needsUpdate=!0}_setValue_fromArray_setMatrixWorldNeedsUpdate(t,e){this.resolvedProperty.fromArray(t,e),this.targetObject.matrixWorldNeedsUpdate=!0}_getValue_unbound(t,e){this.bind(),this.getValue(t,e)}_setValue_unbound(t,e){this.bind(),this.setValue(t,e)}bind(){let t=this.node,e=this.parsedPath,n=e.objectName,s=e.propertyName,r=e.propertyIndex;if(t||(t=i.findNode(this.rootNode,e.nodeName),this.node=t),this.getValue=this._getValue_unavailable,this.setValue=this._setValue_unavailable,!t){Ft("PropertyBinding: No target node found for track: "+this.path+".");return}if(n){let c=e.objectIndex;switch(n){case"materials":if(!t.material){zt("PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!t.material.materials){zt("PropertyBinding: Can not bind to material.materials as node.material does not have a materials array.",this);return}t=t.material.materials;break;case"bones":if(!t.skeleton){zt("PropertyBinding: Can not bind to bones as node does not have a skeleton.",this);return}t=t.skeleton.bones;for(let d=0;d<t.length;d++)if(t[d].name===c){c=d;break}break;case"map":if("map"in t){t=t.map;break}if(!t.material){zt("PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!t.material.map){zt("PropertyBinding: Can not bind to material.map as node.material does not have a map.",this);return}t=t.material.map;break;default:if(t[n]===void 0){zt("PropertyBinding: Can not bind to objectName of node undefined.",this);return}t=t[n]}if(c!==void 0){if(t[c]===void 0){zt("PropertyBinding: Trying to bind to objectIndex of objectName, but is undefined.",this,t);return}t=t[c]}}let a=t[s];if(a===void 0){let c=e.nodeName;zt("PropertyBinding: Trying to update property for track: "+c+"."+s+" but it wasn't found.",t);return}let o=this.Versioning.None;this.targetObject=t,t.isMaterial===!0?o=this.Versioning.NeedsUpdate:t.isObject3D===!0&&(o=this.Versioning.MatrixWorldNeedsUpdate);let l=this.BindingType.Direct;if(r!==void 0){if(s==="morphTargetInfluences"){if(!t.geometry){zt("PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.",this);return}if(!t.geometry.morphAttributes){zt("PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.morphAttributes.",this);return}t.morphTargetDictionary[r]!==void 0&&(r=t.morphTargetDictionary[r])}l=this.BindingType.ArrayElement,this.resolvedProperty=a,this.propertyIndex=r}else a.fromArray!==void 0&&a.toArray!==void 0?(l=this.BindingType.HasFromToArray,this.resolvedProperty=a):Array.isArray(a)?(l=this.BindingType.EntireArray,this.resolvedProperty=a):this.propertyName=s;this.getValue=this.GetterByBindingType[l],this.setValue=this.SetterByBindingTypeAndVersioning[l][o]}unbind(){this.node=null,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}};ve.Composite=al;ve.prototype.BindingType={Direct:0,EntireArray:1,ArrayElement:2,HasFromToArray:3};ve.prototype.Versioning={None:0,NeedsUpdate:1,MatrixWorldNeedsUpdate:2};ve.prototype.GetterByBindingType=[ve.prototype._getValue_direct,ve.prototype._getValue_array,ve.prototype._getValue_arrayElement,ve.prototype._getValue_toArray];ve.prototype.SetterByBindingTypeAndVersioning=[[ve.prototype._setValue_direct,ve.prototype._setValue_direct_setNeedsUpdate,ve.prototype._setValue_direct_setMatrixWorldNeedsUpdate],[ve.prototype._setValue_array,ve.prototype._setValue_array_setNeedsUpdate,ve.prototype._setValue_array_setMatrixWorldNeedsUpdate],[ve.prototype._setValue_arrayElement,ve.prototype._setValue_arrayElement_setNeedsUpdate,ve.prototype._setValue_arrayElement_setMatrixWorldNeedsUpdate],[ve.prototype._setValue_fromArray,ve.prototype._setValue_fromArray_setNeedsUpdate,ve.prototype._setValue_fromArray_setMatrixWorldNeedsUpdate]];var V_=new Float32Array(1);var cs=class{constructor(t=1,e=0,n=0){this.radius=t,this.phi=e,this.theta=n}set(t,e,n){return this.radius=t,this.phi=e,this.theta=n,this}copy(t){return this.radius=t.radius,this.phi=t.phi,this.theta=t.theta,this}makeSafe(){return this.phi=Qt(this.phi,1e-6,Math.PI-1e-6),this}setFromVector3(t){return this.setFromCartesianCoords(t.x,t.y,t.z)}setFromCartesianCoords(t,e,n){return this.radius=Math.sqrt(t*t+e*e+n*n),this.radius===0?(this.theta=0,this.phi=0):(this.theta=Math.atan2(t,n),this.phi=Math.acos(Qt(e/this.radius,-1,1))),this}clone(){return new this.constructor().copy(this)}};var ol=class{static{this.prototype.isMatrix2=!0}constructor(t,e,n,s){this.elements=[1,0,0,1],t!==void 0&&this.set(t,e,n,s)}identity(){return this.set(1,0,0,1),this}fromArray(t,e=0){for(let n=0;n<4;n++)this.elements[n]=t[n+e];return this}set(t,e,n,s){let r=this.elements;return r[0]=t,r[2]=e,r[1]=n,r[3]=s,this}};var $s=class extends as{constructor(t=10,e=10,n=4473924,s=8947848){n=new Ht(n),s=new Ht(s);let r=e/2,a=t/e,o=t/2,l=[],c=[];for(let h=0,u=0,g=-o;h<=e;h++,g+=a){l.push(-o,0,g,o,0,g),l.push(g,0,-o,g,0,o);let v=h===r?n:s;v.toArray(c,u),u+=3,v.toArray(c,u),u+=3,v.toArray(c,u),u+=3,v.toArray(c,u),u+=3}let d=new pn;d.setAttribute("position",new Ge(l,3)),d.setAttribute("color",new Ge(c,3));let p=new Pi({vertexColors:!0,toneMapped:!1});super(d,p),this.type="GridHelper"}dispose(){super.dispose(),this.geometry.dispose(),this.material.dispose()}};var js=class extends En{constructor(t,e=null){super(),this.object=t,this.domElement=e,this.enabled=!0,this.state=-1,this.keys={},this.mouseButtons={LEFT:null,MIDDLE:null,RIGHT:null},this.touches={ONE:null,TWO:null}}connect(t){this.domElement!==null&&this.disconnect(),this.domElement=t}disconnect(){}dispose(){}update(){}};function Vl(i,t,e,n){let s=rp(n);switch(e){case Al:return i*t;case Rl:return i*t/s.components*s.byteLength;case Fa:return i*t/s.components*s.byteLength;case gi:return i*t*2/s.components*s.byteLength;case Oa:return i*t*2/s.components*s.byteLength;case Cl:return i*t*3/s.components*s.byteLength;case Pn:return i*t*4/s.components*s.byteLength;case Ba:return i*t*4/s.components*s.byteLength;case er:case nr:return Math.floor((i+3)/4)*Math.floor((t+3)/4)*8;case ir:case sr:return Math.floor((i+3)/4)*Math.floor((t+3)/4)*16;case za:case Va:return Math.max(i,16)*Math.max(t,8)/4;case ka:case Ga:return Math.max(i,8)*Math.max(t,8)/2;case Ha:case Wa:case qa:case Ya:return Math.floor((i+3)/4)*Math.floor((t+3)/4)*8;case Xa:case rr:case Za:return Math.floor((i+3)/4)*Math.floor((t+3)/4)*16;case Ka:return Math.floor((i+3)/4)*Math.floor((t+3)/4)*16;case Ja:return Math.floor((i+4)/5)*Math.floor((t+3)/4)*16;case $a:return Math.floor((i+4)/5)*Math.floor((t+4)/5)*16;case ja:return Math.floor((i+5)/6)*Math.floor((t+4)/5)*16;case Qa:return Math.floor((i+5)/6)*Math.floor((t+5)/6)*16;case to:return Math.floor((i+7)/8)*Math.floor((t+4)/5)*16;case eo:return Math.floor((i+7)/8)*Math.floor((t+5)/6)*16;case no:return Math.floor((i+7)/8)*Math.floor((t+7)/8)*16;case io:return Math.floor((i+9)/10)*Math.floor((t+4)/5)*16;case so:return Math.floor((i+9)/10)*Math.floor((t+5)/6)*16;case ro:return Math.floor((i+9)/10)*Math.floor((t+7)/8)*16;case ao:return Math.floor((i+9)/10)*Math.floor((t+9)/10)*16;case oo:return Math.floor((i+11)/12)*Math.floor((t+9)/10)*16;case lo:return Math.floor((i+11)/12)*Math.floor((t+11)/12)*16;case co:case ho:case uo:return Math.ceil(i/4)*Math.ceil(t/4)*16;case fo:case po:return Math.ceil(i/4)*Math.ceil(t/4)*8;case ar:case mo:return Math.ceil(i/4)*Math.ceil(t/4)*16}throw new Error(`Unable to determine texture byte length for ${e} format.`)}function rp(i){switch(i){case an:case Sl:return{byteLength:1,components:1};case fs:case wl:case Rn:return{byteLength:2,components:1};case Da:case Ua:return{byteLength:2,components:4};case An:case La:case Cn:return{byteLength:4,components:1};case Tl:case El:return{byteLength:4,components:3}}throw new Error(`THREE.TextureUtils: Unknown texture type ${i}.`)}typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("register",{detail:{revision:"187"}}));typeof window<"u"&&(window.__THREE__?Ft("WARNING: Multiple instances of Three.js being imported."):window.__THREE__="187");function Sd(){let i=null,t=!1,e=null,n=null;function s(r,a){n=i.requestAnimationFrame(s),e(r,a)}return{start:function(){t!==!0&&e!==null&&i!==null&&(n=i.requestAnimationFrame(s),t=!0)},stop:function(){i!==null&&i.cancelAnimationFrame(n),t=!1},setAnimationLoop:function(r){e=r},setContext:function(r){i=r}}}function op(i){let t=new WeakMap;function e(o,l){let c=o.array,d=o.usage,p=c.byteLength,h=i.createBuffer();i.bindBuffer(l,h),i.bufferData(l,c,d),o.onUploadCallback();let u;if(c instanceof Float32Array)u=i.FLOAT;else if(typeof Float16Array<"u"&&c instanceof Float16Array)u=i.HALF_FLOAT;else if(c instanceof Uint16Array)o.isFloat16BufferAttribute?u=i.HALF_FLOAT:u=i.UNSIGNED_SHORT;else if(c instanceof Int16Array)u=i.SHORT;else if(c instanceof Uint32Array)u=i.UNSIGNED_INT;else if(c instanceof Int32Array)u=i.INT;else if(c instanceof Int8Array)u=i.BYTE;else if(c instanceof Uint8Array)u=i.UNSIGNED_BYTE;else if(c instanceof Uint8ClampedArray)u=i.UNSIGNED_BYTE;else throw new Error("THREE.WebGLAttributes: Unsupported buffer data format: "+c);return{buffer:h,type:u,bytesPerElement:c.BYTES_PER_ELEMENT,version:o.version,size:p}}function n(o,l,c){let d=l.array,p=l.updateRanges;if(i.bindBuffer(c,o),p.length===0)i.bufferSubData(c,0,d);else{p.sort((u,g)=>u.start-g.start);let h=0;for(let u=1;u<p.length;u++){let g=p[h],v=p[u];v.start<=g.start+g.count+1?g.count=Math.max(g.count,v.start+v.count-g.start):(++h,p[h]=v)}p.length=h+1;for(let u=0,g=p.length;u<g;u++){let v=p[u];i.bufferSubData(c,v.start*d.BYTES_PER_ELEMENT,d,v.start,v.count)}l.clearUpdateRanges()}l.onUploadCallback()}function s(o){return o.isInterleavedBufferAttribute&&(o=o.data),t.get(o)}function r(o){o.isInterleavedBufferAttribute&&(o=o.data);let l=t.get(o);l&&(i.deleteBuffer(l.buffer),t.delete(o))}function a(o,l){if(o.isInterleavedBufferAttribute&&(o=o.data),o.isGLBufferAttribute){let d=t.get(o);(!d||d.version<o.version)&&t.set(o,{buffer:o.buffer,type:o.type,bytesPerElement:o.elementSize,version:o.version});return}let c=t.get(o);if(c===void 0)t.set(o,e(o,l));else if(c.version<o.version){if(c.size!==o.array.byteLength)throw new Error("THREE.WebGLAttributes: The size of the buffer attribute's array buffer does not match the original size. Resizing buffer attributes is not supported.");n(c.buffer,o,l),c.version=o.version}}return{get:s,remove:r,update:a}}var lp=`#ifdef USE_ALPHAHASH
	if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;
#endif`,cp=`#ifdef USE_ALPHAHASH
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
#endif`,hp=`#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;
#endif`,dp=`#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,up=`#ifdef USE_ALPHATEST
	#ifdef ALPHA_TO_COVERAGE
	diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );
	if ( diffuseColor.a == 0.0 ) discard;
	#else
	if ( diffuseColor.a < alphaTest ) discard;
	#endif
#endif`,fp=`#ifdef USE_ALPHATEST
	uniform float alphaTest;
#endif`,pp=`#ifdef USE_AOMAP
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
#endif`,mp=`#ifdef USE_AOMAP
	uniform sampler2D aoMap;
	uniform float aoMapIntensity;
#endif`,gp=`#ifdef USE_BATCHING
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
#endif`,xp=`#ifdef USE_BATCHING
	mat4 batchingMatrix = getBatchingMatrix( getIndirectIndex( gl_DrawID ) );
#endif`,_p=`vec3 transformed = vec3( position );
#ifdef USE_ALPHAHASH
	vPosition = vec3( position );
#endif`,vp=`vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
	vec3 objectTangent = vec3( tangent.xyz );
#endif`,yp=`float G_BlinnPhong_Implicit( ) {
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
} // validated`,bp=`#ifdef USE_IRIDESCENCE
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
#endif`,Mp=`#ifdef USE_BUMPMAP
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
#endif`,Sp=`#if NUM_CLIPPING_PLANES > 0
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
#endif`,wp=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
#endif`,Tp=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
#endif`,Ep=`#if NUM_CLIPPING_PLANES > 0
	vClipPosition = - mvPosition.xyz;
#endif`,Ap=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	diffuseColor *= vColor;
#endif`,Cp=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#endif`,Rp=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	varying vec4 vColor;
#endif`,Pp=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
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
#endif`,Np=`#define PI 3.141592653589793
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
} // validated`,Ip=`vec3 transformedNormal = objectNormal;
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
#endif`,Lp=`#ifdef USE_DISPLACEMENTMAP
	uniform sampler2D displacementMap;
	uniform float displacementScale;
	uniform float displacementBias;
#endif`,Dp=`#ifdef USE_DISPLACEMENTMAP
	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );
#endif`,Up=`#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
	#ifdef DECODE_VIDEO_TEXTURE_EMISSIVE
		emissiveColor = sRGBTransferEOTF( emissiveColor );
	#endif
	totalEmissiveRadiance *= emissiveColor.rgb;
#endif`,Fp=`#ifdef USE_EMISSIVEMAP
	uniform sampler2D emissiveMap;
#endif`,Op="gl_FragColor = linearToOutputTexel( gl_FragColor );",Bp=`vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferEOTF( in vec4 value ) {
	return vec4( mix( pow( value.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), value.rgb * 0.0773993808, vec3( lessThanEqual( value.rgb, vec3( 0.04045 ) ) ) ), value.a );
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}`,kp=`#ifdef USE_ENVMAP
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
#endif`,zp=`#ifdef USE_ENVMAP
	uniform float envMapIntensity;
	uniform mat3 envMapRotation;
	uniform samplerCube envMap;
	#ifdef ENVMAP_TYPE_PMREM
		float roughnessToMip( const in float roughness ) {
			float r = clamp( roughness, 0.0, 1.0 );
			return ENVMAP_MAX_LOD * r * ( 2.0 - r );
		}
	#endif
#endif`,Gp=`#ifdef USE_ENVMAP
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
#endif`,Vp=`#ifdef USE_ENVMAP
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		
		varying vec3 vWorldPosition;
	#else
		varying vec3 vReflect;
		uniform float refractionRatio;
	#endif
#endif`,Hp=`#ifdef USE_ENVMAP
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
#endif`,Wp=`#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
#endif`,Xp=`#ifdef USE_FOG
	varying float vFogDepth;
#endif`,qp=`#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`,Yp=`#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif`,Zp=`#ifdef USE_GRADIENTMAP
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
}`,Kp=`#ifdef USE_LIGHTMAP
	uniform sampler2D lightMap;
	uniform float lightMapIntensity;
#endif`,Jp=`LambertMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularStrength = specularStrength;`,$p=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert`,jp=`uniform bool receiveShadow;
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
#include <lightprobes_pars_fragment>`,Qp=`#ifdef USE_ENVMAP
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
#endif`,tm=`ToonMaterial material;
material.diffuseColor = diffuseColor.rgb;`,em=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`,nm=`BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;`,im=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong`,sm=`PhysicalMaterial material;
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
#endif`,rm=`uniform sampler2D dfgLUT;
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
}`,am=`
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
#endif`,om=`#if defined( RE_IndirectDiffuse )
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
#endif`,lm=`#if defined( RE_IndirectDiffuse )
	#if defined( LAMBERT ) || defined( PHONG )
		irradiance += iblIrradiance;
	#endif
	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
#if defined( RE_IndirectSpecular )
	RE_IndirectSpecular( radiance, iblIrradiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`,cm=`#if NUM_LIGHT_PROBE_GRIDS > 0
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
#endif`,hm=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
#endif`,dm=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	uniform float logDepthBufFC;
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,um=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,fm=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	vFragDepth = 1.0 + gl_Position.w;
	vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );
#endif`,pm=`#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif`,mm=`#ifdef USE_MAP
	uniform sampler2D map;
#endif`,gm=`#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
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
#endif`,xm=`#if defined( USE_POINTS_UV )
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
#endif`,_m=`float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
	metalnessFactor *= texelMetalness.b;
#endif`,vm=`#ifdef USE_METALNESSMAP
	uniform sampler2D metalnessMap;
#endif`,ym=`#ifdef USE_INSTANCING_MORPH
	float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	float morphTargetBaseInfluence = texelFetch( morphTexture, ivec2( 0, gl_InstanceID ), 0 ).r;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		morphTargetInfluences[i] =  texelFetch( morphTexture, ivec2( i + 1, gl_InstanceID ), 0 ).r;
	}
#endif`,bm=`#if defined( USE_MORPHCOLORS )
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
#endif`,Mm=`#ifdef USE_MORPHNORMALS
	objectNormal *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,Sm=`#ifdef USE_MORPHTARGETS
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
#endif`,wm=`#ifdef USE_MORPHTARGETS
	transformed *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,Tm=`float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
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
vec3 nonPerturbedNormal = normal;`,Em=`#ifdef USE_NORMALMAP_OBJECTSPACE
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
#endif`,Am=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,Cm=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,Rm=`#ifndef FLAT_SHADED
	vNormal = normalize( transformedNormal );
	#ifdef USE_TANGENT
		vTangent = normalize( transformedTangent );
		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );
		#ifdef FLIP_SIDED
			vBitangent = - vBitangent;
		#endif
	#endif
#endif`,Pm=`#ifdef USE_NORMALMAP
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
#endif`,Nm=`#ifdef USE_CLEARCOAT
	vec3 clearcoatNormal = nonPerturbedNormal;
#endif`,Im=`#ifdef USE_CLEARCOAT_NORMALMAP
	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;
	clearcoatMapN.xy *= clearcoatNormalScale;
	clearcoatNormal = normalize( tbn2 * clearcoatMapN );
#endif`,Lm=`#ifdef USE_CLEARCOATMAP
	uniform sampler2D clearcoatMap;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform sampler2D clearcoatNormalMap;
	uniform vec2 clearcoatNormalScale;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform sampler2D clearcoatRoughnessMap;
#endif`,Dm=`#ifdef USE_IRIDESCENCEMAP
	uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform sampler2D iridescenceThicknessMap;
#endif`,Um=`#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );`,Fm=`vec3 packNormalToRGB( const in vec3 normal ) {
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
}`,Om=`#ifdef PREMULTIPLIED_ALPHA
	gl_FragColor.rgb *= gl_FragColor.a;
#endif`,Bm=`vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`,km=`#ifdef DITHERING
	gl_FragColor.rgb = dithering( gl_FragColor.rgb );
#endif`,zm=`#ifdef DITHERING
	vec3 dithering( vec3 color ) {
		float grid_position = rand( gl_FragCoord.xy );
		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );
		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );
		return color + dither_shift_RGB;
	}
#endif`,Gm=`float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
	roughnessFactor *= texelRoughness.g;
#endif`,Vm=`#ifdef USE_ROUGHNESSMAP
	uniform sampler2D roughnessMap;
#endif`,Hm=`#if NUM_SPOT_LIGHT_COORDS > 0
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
#endif`,Wm=`#if NUM_SPOT_LIGHT_COORDS > 0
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
#endif`,Xm=`#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_SUN_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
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
#endif`,qm=`float getShadowMask() {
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
}`,Ym=`#ifdef USE_SKINNING
	mat4 boneMatX = getBoneMatrix( skinIndex.x );
	mat4 boneMatY = getBoneMatrix( skinIndex.y );
	mat4 boneMatZ = getBoneMatrix( skinIndex.z );
	mat4 boneMatW = getBoneMatrix( skinIndex.w );
#endif`,Zm=`#ifdef USE_SKINNING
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
#endif`,Km=`#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`,Jm=`#ifdef USE_SKINNING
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
#endif`,$m=`float specularStrength;
#ifdef USE_SPECULARMAP
	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );
	specularStrength = texelSpecular.r;
#else
	specularStrength = 1.0;
#endif`,jm=`#ifdef USE_SPECULARMAP
	uniform sampler2D specularMap;
#endif`,Qm=`#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`,tg=`#ifndef saturate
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
vec3 CustomToneMapping( vec3 color ) { return color; }`,eg=`#ifdef USE_TRANSMISSION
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
#endif`,ng=`#ifdef USE_TRANSMISSION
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
#endif`,ig=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,sg=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,rg=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,ag=`#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
	vec4 worldPosition = vec4( transformed, 1.0 );
	#ifdef USE_BATCHING
		worldPosition = batchingMatrix * worldPosition;
	#endif
	#ifdef USE_INSTANCING
		worldPosition = instanceMatrix * worldPosition;
	#endif
	worldPosition = modelMatrix * worldPosition;
#endif`,og=`varying vec2 vUv;
uniform mat3 uvTransform;
void main() {
	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	gl_Position = vec4( position.xy, 1.0, 1.0 );
}`,lg=`uniform sampler2D t2D;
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
}`,cg=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,hg=`uniform float backgroundBlurriness;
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
}`,dg=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,ug=`uniform samplerCube tCube;
uniform float tFlip;
uniform float opacity;
varying vec3 vWorldDirection;
void main() {
	vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );
	gl_FragColor = texColor;
	gl_FragColor.a *= opacity;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,fg=`#include <common>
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
}`,pg=`#if DEPTH_PACKING == 3200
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
}`,mg=`#define DISTANCE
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
}`,gg=`#define DISTANCE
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
}`,xg=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
}`,_g=`uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
	vec3 direction = normalize( vWorldDirection );
	vec2 sampleUV = equirectUv( direction );
	gl_FragColor = texture2D( tEquirect, sampleUV );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,vg=`uniform float scale;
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
}`,yg=`uniform vec3 diffuse;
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
}`,bg=`#include <common>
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
}`,Mg=`uniform vec3 diffuse;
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
}`,Sg=`#define LAMBERT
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
}`,wg=`#define LAMBERT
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
}`,Tg=`#define MATCAP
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
}`,Eg=`#define MATCAP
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
}`,Ag=`#define NORMAL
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
}`,Cg=`#define NORMAL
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
}`,Rg=`#define PHONG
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
}`,Pg=`#define PHONG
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
}`,Ng=`#define STANDARD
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
}`,Ig=`#define STANDARD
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
}`,Lg=`#define TOON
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
}`,Dg=`#define TOON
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
}`,Ug=`uniform float size;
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
}`,Fg=`uniform vec3 diffuse;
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
}`,Og=`#include <common>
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
}`,Bg=`uniform vec3 color;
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
}`,kg=`uniform float rotation;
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
}`,zg=`uniform vec3 diffuse;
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
}`,Jt={alphahash_fragment:lp,alphahash_pars_fragment:cp,alphamap_fragment:hp,alphamap_pars_fragment:dp,alphatest_fragment:up,alphatest_pars_fragment:fp,aomap_fragment:pp,aomap_pars_fragment:mp,batching_pars_vertex:gp,batching_vertex:xp,begin_vertex:_p,beginnormal_vertex:vp,bsdfs:yp,iridescence_fragment:bp,bumpmap_pars_fragment:Mp,clipping_planes_fragment:Sp,clipping_planes_pars_fragment:wp,clipping_planes_pars_vertex:Tp,clipping_planes_vertex:Ep,color_fragment:Ap,color_pars_fragment:Cp,color_pars_vertex:Rp,color_vertex:Pp,common:Np,defaultnormal_vertex:Ip,displacementmap_pars_vertex:Lp,displacementmap_vertex:Dp,emissivemap_fragment:Up,emissivemap_pars_fragment:Fp,colorspace_fragment:Op,colorspace_pars_fragment:Bp,envmap_fragment:kp,envmap_common_pars_fragment:zp,envmap_pars_fragment:Gp,envmap_pars_vertex:Vp,envmap_physical_pars_fragment:Qp,envmap_vertex:Hp,fog_vertex:Wp,fog_pars_vertex:Xp,fog_fragment:qp,fog_pars_fragment:Yp,gradientmap_pars_fragment:Zp,lightmap_pars_fragment:Kp,lights_lambert_fragment:Jp,lights_lambert_pars_fragment:$p,lights_pars_begin:jp,lights_toon_fragment:tm,lights_toon_pars_fragment:em,lights_phong_fragment:nm,lights_phong_pars_fragment:im,lights_physical_fragment:sm,lights_physical_pars_fragment:rm,lights_fragment_begin:am,lights_fragment_maps:om,lights_fragment_end:lm,lightprobes_pars_fragment:cm,logdepthbuf_fragment:hm,logdepthbuf_pars_fragment:dm,logdepthbuf_pars_vertex:um,logdepthbuf_vertex:fm,map_fragment:pm,map_pars_fragment:mm,map_particle_fragment:gm,map_particle_pars_fragment:xm,metalnessmap_fragment:_m,metalnessmap_pars_fragment:vm,morphinstance_vertex:ym,morphcolor_vertex:bm,morphnormal_vertex:Mm,morphtarget_pars_vertex:Sm,morphtarget_vertex:wm,normal_fragment_begin:Tm,normal_fragment_maps:Em,normal_pars_fragment:Am,normal_pars_vertex:Cm,normal_vertex:Rm,normalmap_pars_fragment:Pm,clearcoat_normal_fragment_begin:Nm,clearcoat_normal_fragment_maps:Im,clearcoat_pars_fragment:Lm,iridescence_pars_fragment:Dm,opaque_fragment:Um,packing:Fm,premultiplied_alpha_fragment:Om,project_vertex:Bm,dithering_fragment:km,dithering_pars_fragment:zm,roughnessmap_fragment:Gm,roughnessmap_pars_fragment:Vm,shadowmap_pars_fragment:Hm,shadowmap_pars_vertex:Wm,shadowmap_vertex:Xm,shadowmask_pars_fragment:qm,skinbase_vertex:Ym,skinning_pars_vertex:Zm,skinning_vertex:Km,skinnormal_vertex:Jm,specularmap_fragment:$m,specularmap_pars_fragment:jm,tonemapping_fragment:Qm,tonemapping_pars_fragment:tg,transmission_fragment:eg,transmission_pars_fragment:ng,uv_pars_fragment:ig,uv_pars_vertex:sg,uv_vertex:rg,worldpos_vertex:ag,background_vert:og,background_frag:lg,backgroundCube_vert:cg,backgroundCube_frag:hg,cube_vert:dg,cube_frag:ug,depth_vert:fg,depth_frag:pg,distance_vert:mg,distance_frag:gg,equirect_vert:xg,equirect_frag:_g,linedashed_vert:vg,linedashed_frag:yg,meshbasic_vert:bg,meshbasic_frag:Mg,meshlambert_vert:Sg,meshlambert_frag:wg,meshmatcap_vert:Tg,meshmatcap_frag:Eg,meshnormal_vert:Ag,meshnormal_frag:Cg,meshphong_vert:Rg,meshphong_frag:Pg,meshphysical_vert:Ng,meshphysical_frag:Ig,meshtoon_vert:Lg,meshtoon_frag:Dg,points_vert:Ug,points_frag:Fg,shadow_vert:Og,shadow_frag:Bg,sprite_vert:kg,sprite_frag:zg},Mt={common:{diffuse:{value:new Ht(16777215)},opacity:{value:1},map:{value:null},mapTransform:{value:new Vt},alphaMap:{value:null},alphaMapTransform:{value:new Vt},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new Vt}},envmap:{envMap:{value:null},envMapRotation:{value:new Vt},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98},dfgLUT:{value:null}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new Vt}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new Vt}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new Vt},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new Vt},normalScale:{value:new Gt(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new Vt},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new Vt}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new Vt}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new Vt}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new Ht(16777215)}},lights:{ambientLightColor:{value:[]},lightProbe:{value:[]},sunLights:{value:[],properties:{direction:{},color:{}}},sunLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},sunShadowMatrix:{value:[]},sunShadowCascade:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null},probesSH:{value:[]},probesMin:{value:[]},probesMax:{value:[]},probesResolution:{value:[]}},points:{diffuse:{value:new Ht(16777215)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new Vt},alphaTest:{value:0},uvTransform:{value:new Vt}},sprite:{diffuse:{value:new Ht(16777215)},opacity:{value:1},center:{value:new Gt(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new Vt},alphaMap:{value:null},alphaMapTransform:{value:new Vt},alphaTest:{value:0}}},Bn={basic:{uniforms:Ze([Mt.common,Mt.specularmap,Mt.envmap,Mt.aomap,Mt.lightmap,Mt.fog]),vertexShader:Jt.meshbasic_vert,fragmentShader:Jt.meshbasic_frag},lambert:{uniforms:Ze([Mt.common,Mt.specularmap,Mt.envmap,Mt.aomap,Mt.lightmap,Mt.emissivemap,Mt.bumpmap,Mt.normalmap,Mt.displacementmap,Mt.fog,Mt.lights,{emissive:{value:new Ht(0)},envMapIntensity:{value:1}}]),vertexShader:Jt.meshlambert_vert,fragmentShader:Jt.meshlambert_frag},phong:{uniforms:Ze([Mt.common,Mt.specularmap,Mt.envmap,Mt.aomap,Mt.lightmap,Mt.emissivemap,Mt.bumpmap,Mt.normalmap,Mt.displacementmap,Mt.fog,Mt.lights,{emissive:{value:new Ht(0)},specular:{value:new Ht(1118481)},shininess:{value:30},envMapIntensity:{value:1}}]),vertexShader:Jt.meshphong_vert,fragmentShader:Jt.meshphong_frag},standard:{uniforms:Ze([Mt.common,Mt.envmap,Mt.aomap,Mt.lightmap,Mt.emissivemap,Mt.bumpmap,Mt.normalmap,Mt.displacementmap,Mt.roughnessmap,Mt.metalnessmap,Mt.fog,Mt.lights,{emissive:{value:new Ht(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:Jt.meshphysical_vert,fragmentShader:Jt.meshphysical_frag},toon:{uniforms:Ze([Mt.common,Mt.aomap,Mt.lightmap,Mt.emissivemap,Mt.bumpmap,Mt.normalmap,Mt.displacementmap,Mt.gradientmap,Mt.fog,Mt.lights,{emissive:{value:new Ht(0)}}]),vertexShader:Jt.meshtoon_vert,fragmentShader:Jt.meshtoon_frag},matcap:{uniforms:Ze([Mt.common,Mt.bumpmap,Mt.normalmap,Mt.displacementmap,Mt.fog,{matcap:{value:null}}]),vertexShader:Jt.meshmatcap_vert,fragmentShader:Jt.meshmatcap_frag},points:{uniforms:Ze([Mt.points,Mt.fog]),vertexShader:Jt.points_vert,fragmentShader:Jt.points_frag},dashed:{uniforms:Ze([Mt.common,Mt.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:Jt.linedashed_vert,fragmentShader:Jt.linedashed_frag},depth:{uniforms:Ze([Mt.common,Mt.displacementmap]),vertexShader:Jt.depth_vert,fragmentShader:Jt.depth_frag},normal:{uniforms:Ze([Mt.common,Mt.bumpmap,Mt.normalmap,Mt.displacementmap,{opacity:{value:1}}]),vertexShader:Jt.meshnormal_vert,fragmentShader:Jt.meshnormal_frag},sprite:{uniforms:Ze([Mt.sprite,Mt.fog]),vertexShader:Jt.sprite_vert,fragmentShader:Jt.sprite_frag},background:{uniforms:{uvTransform:{value:new Vt},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:Jt.background_vert,fragmentShader:Jt.background_frag},backgroundCube:{uniforms:{envMap:{value:null},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new Vt}},vertexShader:Jt.backgroundCube_vert,fragmentShader:Jt.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:Jt.cube_vert,fragmentShader:Jt.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:Jt.equirect_vert,fragmentShader:Jt.equirect_frag},distance:{uniforms:Ze([Mt.common,Mt.displacementmap,{referencePosition:{value:new O},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:Jt.distance_vert,fragmentShader:Jt.distance_frag},shadow:{uniforms:Ze([Mt.lights,Mt.fog,{color:{value:new Ht(0)},opacity:{value:1}}]),vertexShader:Jt.shadow_vert,fragmentShader:Jt.shadow_frag}};Bn.physical={uniforms:Ze([Bn.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new Vt},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new Vt},clearcoatNormalScale:{value:new Gt(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new Vt},diffuseRoughness:{value:0},diffuseRoughnessMap:{value:null},diffuseRoughnessMapTransform:{value:new Vt},dispersion:{value:0},retroreflectivity:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new Vt},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new Vt},sheen:{value:0},sheenColor:{value:new Ht(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new Vt},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new Vt},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new Vt},transmissionSamplerSize:{value:new Gt},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new Vt},attenuationDistance:{value:0},attenuationColor:{value:new Ht(0)},specularColor:{value:new Ht(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new Vt},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new Vt},anisotropyVector:{value:new Gt},anisotropyMap:{value:null},anisotropyMapTransform:{value:new Vt}}]),vertexShader:Jt.meshphysical_vert,fragmentShader:Jt.meshphysical_frag};var xo={r:0,b:0,g:0},Gg=new ye,wd=new Vt;wd.set(-1,0,0,0,1,0,0,0,1);function Vg(i,t,e,n,s,r){let a=new Ht(0),o=s===!0?0:1,l,c,d=null,p=0,h=null;function u(M){let C=M.isScene===!0?M.background:null;if(C&&C.isTexture){let T=M.backgroundBlurriness>0;C=t.get(C,T)}return C}function g(M){let C=!1,T=u(M);T===null?m(a,o):T&&T.isColor&&(m(T,1),C=!0);let R=i.xr.getEnvironmentBlendMode();R==="additive"?e.buffers.color.setClear(0,0,0,1,r):R==="alpha-blend"&&e.buffers.color.setClear(0,0,0,0,r),(i.autoClear||C)&&(e.buffers.depth.setTest(!0),e.buffers.depth.setMask(!0),e.buffers.color.setMask(!0),i.clear(i.autoClearColor,i.autoClearDepth,i.autoClearStencil))}function v(M,C){let T=u(C);T&&T.isCubeTexture?(c===void 0&&(c=new vn(new os(1,1,1),new Un({name:"BackgroundCubeMaterial",uniforms:Fi(Bn.backgroundCube.uniforms),vertexShader:Bn.backgroundCube.vertexShader,fragmentShader:Bn.backgroundCube.fragmentShader,side:nn,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),c.geometry.deleteAttribute("normal"),c.geometry.deleteAttribute("uv"),c.onBeforeRender=function(R,A,x){this.matrixWorld.copyPosition(x.matrixWorld)},Object.defineProperty(c.material,"envMap",{get:function(){return this.uniforms.envMap.value}}),n.update(c)),c.material.uniforms.envMap.value=T,c.material.uniforms.backgroundBlurriness.value=C.backgroundBlurriness,c.material.uniforms.backgroundIntensity.value=C.backgroundIntensity,c.material.uniforms.backgroundRotation.value.setFromMatrix4(Gg.makeRotationFromEuler(C.backgroundRotation)).transpose(),T.isRenderTargetTexture===!1&&c.material.uniforms.backgroundRotation.value.premultiply(wd),c.material.toneMapped=ne.getTransfer(T.colorSpace)!==he,(d!==T||p!==T.version||h!==i.toneMapping)&&(c.material.needsUpdate=!0,d=T,p=T.version,h=i.toneMapping),c.layers.enableAll(),M.unshift(c,c.geometry,c.material,0,0,null)):T&&T.isTexture&&(l===void 0&&(l=new vn(new Ws(2,2),new Un({name:"BackgroundMaterial",uniforms:Fi(Bn.background.uniforms),vertexShader:Bn.background.vertexShader,fragmentShader:Bn.background.fragmentShader,side:mi,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),l.geometry.deleteAttribute("normal"),Object.defineProperty(l.material,"map",{get:function(){return this.uniforms.t2D.value}}),n.update(l)),l.material.uniforms.t2D.value=T,l.material.uniforms.backgroundIntensity.value=C.backgroundIntensity,l.material.toneMapped=ne.getTransfer(T.colorSpace)!==he,T.matrixAutoUpdate===!0&&T.updateMatrix(),l.material.uniforms.uvTransform.value.copy(T.matrix),(d!==T||p!==T.version||h!==i.toneMapping)&&(l.material.needsUpdate=!0,d=T,p=T.version,h=i.toneMapping),l.layers.enableAll(),M.unshift(l,l.geometry,l.material,0,0,null))}function m(M,C){M.getRGB(xo,kl(i)),e.buffers.color.setClear(xo.r,xo.g,xo.b,C,r)}function f(){c!==void 0&&(c.geometry.dispose(),c.material.dispose(),c=void 0),l!==void 0&&(l.geometry.dispose(),l.material.dispose(),l=void 0)}return{getClearColor:function(){return a},setClearColor:function(M,C=1){a.set(M),o=C,m(a,o)},getClearAlpha:function(){return o},setClearAlpha:function(M){o=M,m(a,o)},render:g,addToRenderList:v,dispose:f}}function Hg(i,t){let e=i.getParameter(i.MAX_VERTEX_ATTRIBS),n={},s=h(null),r=s,a=!1;function o(F,V,K,N,W){let j=!1,q=p(F,N,K,V);r!==q&&(r=q,c(r.object)),j=u(F,N,K,W),j&&g(F,N,K,W),W!==null&&t.update(W,i.ELEMENT_ARRAY_BUFFER),(j||a)&&(a=!1,T(F,V,K,N),W!==null&&i.bindBuffer(i.ELEMENT_ARRAY_BUFFER,t.get(W).buffer))}function l(){return i.createVertexArray()}function c(F){return i.bindVertexArray(F)}function d(F){return i.deleteVertexArray(F)}function p(F,V,K,N){let W=N.wireframe===!0,j=n[V.id];j===void 0&&(j={},n[V.id]=j);let q=F.isInstancedMesh===!0?F.id:0,st=j[q];st===void 0&&(st={},j[q]=st);let Y=st[K.id];Y===void 0&&(Y={},st[K.id]=Y);let nt=Y[W];return nt===void 0&&(nt=h(l()),Y[W]=nt),nt}function h(F){let V=[],K=[],N=[];for(let W=0;W<e;W++)V[W]=0,K[W]=0,N[W]=0;return{geometry:null,program:null,wireframe:!1,newAttributes:V,enabledAttributes:K,attributeDivisors:N,object:F,attributes:{},index:null}}function u(F,V,K,N){let W=r.attributes,j=V.attributes,q=0,st=K.getAttributes();for(let Y in st)if(st[Y].location>=0){let it=W[Y],wt=j[Y];if(wt===void 0&&(Y==="instanceMatrix"&&F.instanceMatrix&&(wt=F.instanceMatrix),Y==="instanceColor"&&F.instanceColor&&(wt=F.instanceColor)),it===void 0||it.attribute!==wt||wt&&it.data!==wt.data)return!0;q++}return r.attributesNum!==q||r.index!==N}function g(F,V,K,N){let W={},j=V.attributes,q=0,st=K.getAttributes();for(let Y in st)if(st[Y].location>=0){let it=j[Y];it===void 0&&(Y==="instanceMatrix"&&F.instanceMatrix&&(it=F.instanceMatrix),Y==="instanceColor"&&F.instanceColor&&(it=F.instanceColor));let wt={};wt.attribute=it,it&&it.data&&(wt.data=it.data),W[Y]=wt,q++}r.attributes=W,r.attributesNum=q,r.index=N}function v(){let F=r.newAttributes;for(let V=0,K=F.length;V<K;V++)F[V]=0}function m(F){f(F,0)}function f(F,V){let K=r.newAttributes,N=r.enabledAttributes,W=r.attributeDivisors;K[F]=1,N[F]===0&&(i.enableVertexAttribArray(F),N[F]=1),W[F]!==V&&(i.vertexAttribDivisor(F,V),W[F]=V)}function M(){let F=r.newAttributes,V=r.enabledAttributes;for(let K=0,N=V.length;K<N;K++)V[K]!==F[K]&&(i.disableVertexAttribArray(K),V[K]=0)}function C(F,V,K,N,W,j,q){q===!0?i.vertexAttribIPointer(F,V,K,W,j):i.vertexAttribPointer(F,V,K,N,W,j)}function T(F,V,K,N){v();let W=N.attributes,j=K.getAttributes(),q=V.defaultAttributeValues;for(let st in j){let Y=j[st];if(Y.location>=0){let nt=W[st];if(nt===void 0&&(st==="instanceMatrix"&&F.instanceMatrix&&(nt=F.instanceMatrix),st==="instanceColor"&&F.instanceColor&&(nt=F.instanceColor)),nt!==void 0){let it=nt.normalized,wt=nt.itemSize,kt=t.get(nt);if(kt===void 0)continue;let $=kt.buffer,xt=kt.type,vt=kt.bytesPerElement,Et=xt===i.INT||xt===i.UNSIGNED_INT||nt.gpuType===La;if(nt.isInterleavedBufferAttribute){let yt=nt.data,Xt=yt.isInterleavedBuffer===!0?yt.stride:yt.itemSize,we=nt.offset;if(yt.isInstancedInterleavedBuffer||yt.isInstancedBufferAttribute){for(let Ot=0;Ot<Y.locationSize;Ot++)f(Y.location+Ot,yt.meshPerAttribute);F.isInstancedMesh!==!0&&N._maxInstanceCount===void 0&&(N._maxInstanceCount=yt.meshPerAttribute*yt.count)}else for(let Ot=0;Ot<Y.locationSize;Ot++)m(Y.location+Ot);i.bindBuffer(i.ARRAY_BUFFER,$);for(let Ot=0;Ot<Y.locationSize;Ot++)C(Y.location+Ot,wt/Y.locationSize,xt,it,Xt*vt,(we+wt/Y.locationSize*Ot)*vt,Et)}else{if(nt.isInstancedBufferAttribute){for(let yt=0;yt<Y.locationSize;yt++)f(Y.location+yt,nt.meshPerAttribute);F.isInstancedMesh!==!0&&N._maxInstanceCount===void 0&&(N._maxInstanceCount=nt.meshPerAttribute*nt.count)}else for(let yt=0;yt<Y.locationSize;yt++)m(Y.location+yt);i.bindBuffer(i.ARRAY_BUFFER,$);for(let yt=0;yt<Y.locationSize;yt++)C(Y.location+yt,wt/Y.locationSize,xt,it,wt*vt,wt/Y.locationSize*yt*vt,Et)}}else if(q!==void 0){let it=q[st];if(it!==void 0)switch(it.length){case 2:i.vertexAttrib2fv(Y.location,it);break;case 3:i.vertexAttrib3fv(Y.location,it);break;case 4:i.vertexAttrib4fv(Y.location,it);break;default:i.vertexAttrib1fv(Y.location,it)}}}}M()}function R(){B();for(let F in n){let V=n[F];for(let K in V){let N=V[K];for(let W in N){let j=N[W];for(let q in j)d(j[q].object),delete j[q];delete N[W]}}delete n[F]}}function A(F){if(n[F.id]===void 0)return;let V=n[F.id];for(let K in V){let N=V[K];for(let W in N){let j=N[W];for(let q in j)d(j[q].object),delete j[q];delete N[W]}}delete n[F.id]}function x(F){for(let V in n){let K=n[V];for(let N in K){let W=K[N];if(W[F.id]===void 0)continue;let j=W[F.id];for(let q in j)d(j[q].object),delete j[q];delete W[F.id]}}}function S(F){for(let V in n){let K=n[V],N=F.isInstancedMesh===!0?F.id:0,W=K[N];if(W!==void 0){for(let j in W){let q=W[j];for(let st in q)d(q[st].object),delete q[st];delete W[j]}delete K[N],Object.keys(K).length===0&&delete n[V]}}}function B(){I(),a=!0,r!==s&&(r=s,c(r.object))}function I(){s.geometry=null,s.program=null,s.wireframe=!1}return{setup:o,reset:B,resetDefaultState:I,dispose:R,releaseStatesOfGeometry:A,releaseStatesOfObject:S,releaseStatesOfProgram:x,initAttributes:v,enableAttribute:m,disableUnusedAttributes:M}}function Wg(i,t,e){let n;function s(l){n=l}function r(l,c){i.drawArrays(n,l,c),e.update(c,n,1)}function a(l,c,d){d!==0&&(i.drawArraysInstanced(n,l,c,d),e.update(c,n,d))}function o(l,c,d){if(d===0)return;t.get("WEBGL_multi_draw").multiDrawArraysWEBGL(n,l,0,c,0,d);let h=0;for(let u=0;u<d;u++)h+=c[u];e.update(h,n,1)}this.setMode=s,this.render=r,this.renderInstances=a,this.renderMultiDraw=o}function Xg(i,t,e,n){let s;function r(){if(s!==void 0)return s;if(t.has("EXT_texture_filter_anisotropic")===!0){let x=t.get("EXT_texture_filter_anisotropic");s=i.getParameter(x.MAX_TEXTURE_MAX_ANISOTROPY_EXT)}else s=0;return s}function a(x){return!(x!==Pn&&n.convert(x)!==i.getParameter(i.IMPLEMENTATION_COLOR_READ_FORMAT))}function o(x){let S=x===Rn&&(t.has("EXT_color_buffer_half_float")||t.has("EXT_color_buffer_float"));return!(x!==an&&x!==Cn&&!S&&n.convert(x)!==i.getParameter(i.IMPLEMENTATION_COLOR_READ_TYPE))}function l(x){if(x==="highp"){if(i.getShaderPrecisionFormat(i.VERTEX_SHADER,i.HIGH_FLOAT).precision>0&&i.getShaderPrecisionFormat(i.FRAGMENT_SHADER,i.HIGH_FLOAT).precision>0)return"highp";x="mediump"}return x==="mediump"&&i.getShaderPrecisionFormat(i.VERTEX_SHADER,i.MEDIUM_FLOAT).precision>0&&i.getShaderPrecisionFormat(i.FRAGMENT_SHADER,i.MEDIUM_FLOAT).precision>0?"mediump":"lowp"}let c=e.precision!==void 0?e.precision:"highp",d=l(c);d!==c&&(Ft("WebGLRenderer:",c,"not supported, using",d,"instead."),c=d);let p=e.reversedDepthBuffer===!0&&t.has("EXT_clip_control"),h=e.logarithmicDepthBuffer===!0&&p===!1;e.reversedDepthBuffer===!0&&p===!1&&Ft("WebGLRenderer: Unable to use reversed depth buffer due to missing EXT_clip_control extension. Fallback to default depth buffer."),e.logarithmicDepthBuffer===!0&&p===!0&&Ft("WebGLRenderer: Logarithmic depth buffer is ignored when reversed depth buffer is enabled.");let u=i.getParameter(i.MAX_TEXTURE_IMAGE_UNITS),g=i.getParameter(i.MAX_VERTEX_TEXTURE_IMAGE_UNITS),v=i.getParameter(i.MAX_TEXTURE_SIZE),m=i.getParameter(i.MAX_CUBE_MAP_TEXTURE_SIZE),f=i.getParameter(i.MAX_VERTEX_ATTRIBS),M=i.getParameter(i.MAX_VERTEX_UNIFORM_VECTORS),C=i.getParameter(i.MAX_VARYING_VECTORS),T=i.getParameter(i.MAX_FRAGMENT_UNIFORM_VECTORS),R=i.getParameter(i.MAX_SAMPLES),A=i.getParameter(i.SAMPLES);return{isWebGL2:!0,getMaxAnisotropy:r,getMaxPrecision:l,textureFormatReadable:a,textureTypeReadable:o,precision:c,logarithmicDepthBuffer:h,reversedDepthBuffer:p,maxTextures:u,maxVertexTextures:g,maxTextureSize:v,maxCubemapSize:m,maxAttributes:f,maxVertexUniforms:M,maxVaryings:C,maxFragmentUniforms:T,maxSamples:R,samples:A}}function qg(i){let t=this,e=null,n=0,s=!1,r=!1,a=new ze,o=new Vt,l={value:null,needsUpdate:!1};this.uniform=l,this.numPlanes=0,this.numIntersection=0,this.init=function(p,h){let u=p.length!==0||h||n!==0||s;return s=h,n=p.length,u},this.beginShadows=function(){r=!0,d(null)},this.endShadows=function(){r=!1},this.setGlobalState=function(p,h){e=d(p,h,0)},this.setState=function(p,h,u){let g=p.clippingPlanes,v=p.clipIntersection,m=p.clipShadows,f=i.get(p);if(!s||g===null||g.length===0||r&&!m)r?d(null):c();else{let M=r?0:n,C=M*4,T=f.clippingState||null;l.value=T,T=d(g,h,C,u);for(let R=0;R!==C;++R)T[R]=e[R];f.clippingState=T,this.numIntersection=v?this.numPlanes:0,this.numPlanes+=M}};function c(){l.value!==e&&(l.value=e,l.needsUpdate=n>0),t.numPlanes=n,t.numIntersection=0}function d(p,h,u,g){let v=p!==null?p.length:0,m=null;if(v!==0){if(m=l.value,g!==!0||m===null){let f=u+v*4,M=h.matrixWorldInverse;o.getNormalMatrix(M),(m===null||m.length<f)&&(m=new Float32Array(f));for(let C=0,T=u;C!==v;++C,T+=4)a.copy(p[C]).applyMatrix4(M,o),a.normal.toArray(m,T),m[T+3]=a.constant}l.value=m,l.needsUpdate=!0}return t.numPlanes=v,t.numIntersection=0,m}}var cr=class extends fn{constructor(t=1,e={}){super(t,t,e),this.isWebGLCubeRenderTarget=!0;let n={width:t,height:t,depth:1},s=[n,n,n,n,n,n];this.texture=new zs(s),this._setTextureOptions(e),this.texture.isRenderTargetTexture=!0}fromEquirectangularTexture(t,e){this.texture.type=e.type,this.texture.colorSpace=e.colorSpace,this.texture.generateMipmaps=e.generateMipmaps,this.texture.minFilter=e.minFilter,this.texture.magFilter=e.magFilter;let n={uniforms:{tEquirect:{value:null}},vertexShader:`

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
			`},s=new os(5,5,5),r=new Un({name:"CubemapFromEquirect",uniforms:Fi(n.uniforms),vertexShader:n.vertexShader,fragmentShader:n.fragmentShader,side:nn,blending:Ii});r.uniforms.tEquirect.value=e;let a=new vn(s,r),o=e.minFilter;return e.minFilter===jn&&(e.minFilter=en),new ls(1,10,this).update(t,a),e.minFilter=o,a.geometry.dispose(),a.material.dispose(),this}clear(t,e=!0,n=!0,s=!0){let r=t.getRenderTarget();for(let a=0;a<6;a++)t.setRenderTarget(this,a),t.clear(e,n,s);t.setRenderTarget(r)}},nd=256,Yg=3,Zg=20,Td=256,Ed=16,Kg=3,Jg=new O,$g=new Ht,vo=class i{constructor(t){this._renderer=t,this._cubeSize=0,this._sourceTarget=null,this._cubeCamera=new ls(1,10,null),this._boxMesh=new vn(new os(5,5,5),null),this._cubemapMaterial=null,this._equirectMaterial=null,this._blurMaterial=null,this._ggxMaterial=null,this._integrationMaterial=null}fromScene(t,e=0,n=.1,s=100,r={}){let{size:a=256,position:o=Jg}=r,l=this._renderer;this._setSize(a);let c=this._allocateTarget(),d=this._getSourceTarget(!0);e>0&&(d.texture.mipmapsAutoUpdate=!1);let p=l.autoClear,h=l.autoClearColor,u=l.autoClearDepth,g=l.autoClearStencil,v=t.background;l.autoClear=!0,l.autoClearColor=!0,l.autoClearDepth=!0,l.autoClearStencil=!0,v===null&&(t.background=l.getClearColor($g));let m=new ls(n,s,d);return m.position.copy(o),m.update(l,t),l.autoClear=p,l.autoClearColor=h,l.autoClearDepth=u,l.autoClearStencil=g,t.background=v,e>0&&(d.texture.mipmapsAutoUpdate=!0,this._blur(c,e)),this._applyPMREM(c),c}fromEquirectangular(t,e=null){return this._fromTexture(t,e)}fromCubemap(t,e=null){return this._fromTexture(t,e)}compileCubemapShader(){this._cubemapMaterial===null&&(this._cubemapMaterial=rd(),this._compileMaterial(this._cubemapMaterial))}compileEquirectangularShader(){this._equirectMaterial===null&&(this._equirectMaterial=sd(),this._compileMaterial(this._equirectMaterial))}dispose(){this._sourceTarget!==null&&this._sourceTarget.dispose(),this._cubemapMaterial!==null&&this._cubemapMaterial.dispose(),this._equirectMaterial!==null&&this._equirectMaterial.dispose(),this._blurMaterial!==null&&this._blurMaterial.dispose(),this._ggxMaterial!==null&&this._ggxMaterial.dispose(),this._integrationMaterial!==null&&this._integrationMaterial.dispose(),this._boxMesh.geometry.dispose()}static lodToRoughness(t,e){return e>0?1-Math.sqrt(1-t/e):0}_setSize(t){this._cubeSize=Math.max(nd,Fl(t))}_fromTexture(t,e){t.mapping===Di||t.mapping===us?this._setSize(t.image.length===0?nd:t.image[0].width||t.image[0].image.width):this._setSize(t.image.width/4);let n=e||this._allocateTarget();return this._textureToCubemap(t),this._applyPMREM(n),n}_allocateTarget(){let t=this._cubeSize,e=id(t,!1,!1),n=Math.log2(t)-Yg;for(let s=0;s<=n;s++)e.texture.mipmaps.push({width:t>>s,height:t>>s});return e.texture.name="PMREM",e.texture.isPMREMTexture=!0,e}_getSourceTarget(t=!1){let e=this._cubeSize,n=this._sourceTarget;return(n===null||n.width!==e||t&&n.depthBuffer===!1)&&(n!==null&&n.dispose(),this._sourceTarget=id(e,!0,t)),this._sourceTarget}_compileMaterial(t){this._boxMesh.material=t,this._renderer.compile(this._boxMesh,this._cubeCamera.children[0])}_renderCube(t,e,n){let s=this._boxMesh,r=this._cubeCamera;s.material=n,r.renderTarget=t,r.activeMipmapLevel=e;let a=t.width>>e;t.viewport.set(0,0,a,a),r.update(this._renderer,s),t.viewport.set(0,0,t.width,t.height)}_textureToCubemap(t){let e;t.mapping===Di||t.mapping===us?(this._cubemapMaterial===null&&(this._cubemapMaterial=rd()),e=this._cubemapMaterial,e.uniforms.flipEnvMap.value=t.isRenderTargetTexture===!1?-1:1):(this._equirectMaterial===null&&(this._equirectMaterial=sd()),e=this._equirectMaterial),e.uniforms.envMap.value=t,this._renderCube(this._getSourceTarget(),0,e)}_applyPMREM(t){this._ggxMaterial===null&&(this._ggxMaterial=jg(),this._integrationMaterial=Qg());let e=this._cubeSize,n=t.texture.mipmaps.length-1,s=this._ggxMaterial.uniforms;s.envMap.value=this._sourceTarget.texture;let r=this._integrationMaterial.uniforms;r.envMap.value=this._sourceTarget.texture,r.sourceLod.value=Math.log2(e/Ed);for(let a=0;a<=n;a++){let o=i.lodToRoughness(a,n);if(a>n-Kg)r.roughness.value=o,this._renderCube(t,a,this._integrationMaterial);else{let l=o>0?Math.log2(e)+.5*Math.log2(6/(Td*Math.pow(o,4)))+.5:0;s.roughness.value=o,s.lodBias.value=l,this._renderCube(t,a,this._ggxMaterial)}}}_blur(t,e){this._blurMaterial===null&&(this._blurMaterial=t0());let n=this._blurMaterial,s=n.uniforms,r=this._sourceTarget;s.sigma.value=Math.min(e,Math.PI)/Math.SQRT2,s.envMap.value=r.texture,this._renderCube(t,0,n),s.envMap.value=t.texture,this._renderCube(r,0,n)}};function id(i,t,e){return new cr(i,{minFilter:jn,generateMipmaps:t,type:Rn,colorSpace:Is,depthBuffer:e})}function hr(i,t,e){return new Un({name:i,uniforms:t,vertexShader:Jt.cube_vert,fragmentShader:e,side:nn,blending:Ii,depthTest:!1,depthWrite:!1})}function jg(){return hr("PMREMGGXConvolution",{envMap:{value:null},roughness:{value:0},lodBias:{value:0}},`

		#define GGX_SAMPLES ${Td}u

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
	`)}function Qg(){return hr("PMREMGGXIntegration",{envMap:{value:null},roughness:{value:0},sourceLod:{value:0},sourceSize:{value:Ed}},`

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
	`)}function t0(){return hr("PMREMSphericalGaussianBlur",{envMap:{value:null},sigma:{value:0}},`

		#define SAMPLES ${Zg}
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
	`)}function sd(){return hr("PMREMEquirectangularToCubemap",{envMap:{value:null}},`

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
	`)}function rd(){return hr("PMREMCubemapToCubemap",{envMap:{value:null},flipEnvMap:{value:-1}},`

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float flipEnvMap;

		void main() {

			gl_FragColor = vec4( textureCube( envMap, vec3( flipEnvMap * vWorldDirection.x, vWorldDirection.yz ) ).rgb, 1.0 );

		}
	`)}function e0(i){let t=new WeakMap,e=new WeakMap,n=null;function s(h,u=!1){return h==null?null:u?a(h):r(h)}function r(h){if(h&&h.isTexture){let u=h.mapping;if(u===Pa||u===Na)if(t.has(h)){let g=t.get(h).texture;return o(g,h.mapping)}else{let g=h.image;if(g&&g.height>0){let v=new cr(g.height);return v.fromEquirectangularTexture(i,h),t.set(h,v),h.addEventListener("dispose",c),o(v.texture,h.mapping)}else return null}}return h}function a(h){if(h&&h.isTexture&&h.isPMREMTexture!==!0){let u=h.mapping,g=u===Pa||u===Na,v=u===Di||u===us;if(g||v){let m=e.get(h),f=m!==void 0?m.texture.pmremVersion:0;if(h.isRenderTargetTexture&&h.pmremVersion!==f)return n===null&&(n=new vo(i)),m=g?n.fromEquirectangular(h,m):n.fromCubemap(h,m),m.texture.pmremVersion=h.pmremVersion,e.set(h,m),m.texture;if(m!==void 0)return m.texture;{let M=h.image;return g&&M&&M.height>0||v&&M&&l(M)?(n===null&&(n=new vo(i)),m=g?n.fromEquirectangular(h):n.fromCubemap(h),m.texture.pmremVersion=h.pmremVersion,e.set(h,m),h.addEventListener("dispose",d),m.texture):null}}}return h}function o(h,u){return u===Pa?h.mapping=Di:u===Na&&(h.mapping=us),h}function l(h){let u=0,g=6;for(let v=0;v<g;v++)h[v]!==void 0&&u++;return u===g}function c(h){let u=h.target;u.removeEventListener("dispose",c);let g=t.get(u);g!==void 0&&(t.delete(u),g.dispose())}function d(h){let u=h.target;u.removeEventListener("dispose",d);let g=e.get(u);g!==void 0&&(e.delete(u),g.dispose())}function p(){t=new WeakMap,e=new WeakMap,n!==null&&(n.dispose(),n=null)}return{get:s,dispose:p}}function n0(i){let t={};function e(n){if(t[n]!==void 0)return t[n];let s=i.getExtension(n);return t[n]=s,s}return{has:function(n){return e(n)!==null},init:function(){e("EXT_color_buffer_float"),e("WEBGL_clip_cull_distance"),e("OES_texture_float_linear"),e("EXT_color_buffer_half_float"),e("WEBGL_multisampled_render_to_texture"),e("WEBGL_render_shared_exponent")},get:function(n){let s=e(n);return s===null&&Rs("WebGLRenderer: "+n+" extension not supported."),s}}}function i0(i,t,e,n){let s={},r=new WeakMap,a=new FinalizationRegistry(g=>delete s[g]);function o(g){l(g.target)}function l(g){g.index!==null&&t.remove(g.index);for(let m in g.attributes)t.remove(g.attributes[m]);g.removeEventListener("dispose",o),delete s[g.id],a.unregister(g);let v=r.get(g);v&&(t.remove(v),r.delete(g)),n.releaseStatesOfGeometry(g),g.isInstancedBufferGeometry===!0&&delete g._maxInstanceCount,e.memory.geometries--}function c(g,v){return s[v.id]!==void 0||(v.addEventListener("dispose",o),s[v.id]=new WeakRef(v),a.register(v,v.id,v),e.memory.geometries++),v}function d(g){let v=g.attributes;for(let m in v)t.update(v[m],i.ARRAY_BUFFER)}function p(g){let v=g.index,m=g.attributes.position,f=0;if(m===void 0)return;let M=v!==null?v.array.length:m.array.length/3-1,C=m.count>=65535?ks:Bs,T=new C(Math.ceil(M/3)*6,1),R=T.array;if(v!==null){let x=v.array;f=v.version;for(let S=0,B=0;S<M;S+=3){let I=x[S+0],F=x[S+1],V=x[S+2];R[B++]=I,R[B++]=F,R[B++]=F,R[B++]=V,R[B++]=V,R[B++]=I}}else{f=m.version;for(let x=0,S=0;x<M;x+=3){let B=x+0,I=x+1,F=x+2;R[S++]=B,R[S++]=I,R[S++]=I,R[S++]=F,R[S++]=F,R[S++]=B}}T.version=f;let A=r.get(g);A&&t.remove(A),r.set(g,T)}function h(g){let v=r.get(g);if(v){let m=g.index;m!==null&&v.version<m.version&&p(g)}else p(g);return r.get(g)}function u(){for(let g in s){let v=s[g].deref();v!==void 0&&l(v)}}return{get:c,update:d,getWireframeAttribute:h,dispose:u}}function s0(i,t,e){let n;function s(p){n=p}let r,a;function o(p){r=p.type,a=p.bytesPerElement}function l(p,h){i.drawElements(n,h,r,p*a),e.update(h,n,1)}function c(p,h,u){u!==0&&(i.drawElementsInstanced(n,h,r,p*a,u),e.update(h,n,u))}function d(p,h,u){if(u===0)return;t.get("WEBGL_multi_draw").multiDrawElementsWEBGL(n,h,0,r,p,0,u);let v=0;for(let m=0;m<u;m++)v+=h[m];e.update(v,n,1)}this.setMode=s,this.setIndex=o,this.render=l,this.renderInstances=c,this.renderMultiDraw=d}function r0(i){let t={geometries:0,textures:0},e={frame:0,calls:0,triangles:0,points:0,lines:0};function n(r,a,o){switch(e.calls++,a){case i.TRIANGLES:e.triangles+=o*(r/3);break;case i.LINES:e.lines+=o*(r/2);break;case i.LINE_STRIP:e.lines+=o*(r-1);break;case i.LINE_LOOP:e.lines+=o*r;break;case i.POINTS:e.points+=o*r;break;default:zt("WebGLInfo: Unknown draw mode:",a);break}}function s(){e.calls=0,e.triangles=0,e.points=0,e.lines=0}return{memory:t,render:e,programs:null,autoReset:!0,reset:s,update:n}}function a0(i,t,e){let n=new WeakMap,s=new be;function r(a,o,l){let c=a.morphTargetInfluences,d=o.morphAttributes.position||o.morphAttributes.normal||o.morphAttributes.color,p=d!==void 0?d.length:0,h=n.get(o);if(h===void 0||h.count!==p){let B=function(){x.dispose(),n.delete(o),o.removeEventListener("dispose",B)};h!==void 0&&h.texture.dispose();let u=o.morphAttributes.position!==void 0,g=o.morphAttributes.normal!==void 0,v=o.morphAttributes.color!==void 0,m=o.morphAttributes.position||[],f=o.morphAttributes.normal||[],M=o.morphAttributes.color||[],C=0;u===!0&&(C=1),g===!0&&(C=2),v===!0&&(C=3);let T=o.attributes.position.count*C,R=1;T>t.maxTextureSize&&(R=Math.ceil(T/t.maxTextureSize),T=t.maxTextureSize);let A=new Float32Array(T*R*4*p),x=new Us(A,T,R,p);x.type=Cn,x.needsUpdate=!0;let S=C*4;for(let I=0;I<p;I++){let F=m[I],V=f[I],K=M[I],N=T*R*4*I;for(let W=0;W<F.count;W++){let j=W*S;u===!0&&(s.fromBufferAttribute(F,W),A[N+j+0]=s.x,A[N+j+1]=s.y,A[N+j+2]=s.z,A[N+j+3]=0),g===!0&&(s.fromBufferAttribute(V,W),A[N+j+4]=s.x,A[N+j+5]=s.y,A[N+j+6]=s.z,A[N+j+7]=0),v===!0&&(s.fromBufferAttribute(K,W),A[N+j+8]=s.x,A[N+j+9]=s.y,A[N+j+10]=s.z,A[N+j+11]=K.itemSize===4?s.w:1)}}h={count:p,texture:x,size:new Gt(T,R)},n.set(o,h),o.addEventListener("dispose",B)}if(a.isInstancedMesh===!0&&a.morphTexture!==null)l.getUniforms().setValue(i,"morphTexture",a.morphTexture,e);else{let u=0;for(let v=0;v<c.length;v++)u+=c[v];let g=o.morphTargetsRelative?1:1-u;l.getUniforms().setValue(i,"morphTargetBaseInfluence",g),l.getUniforms().setValue(i,"morphTargetInfluences",c)}l.getUniforms().setValue(i,"morphTargetsTexture",h.texture,e),l.getUniforms().setValue(i,"morphTargetsTextureSize",h.size)}return{update:r}}function o0(i,t,e,n,s){let r=new WeakMap;function a(c){let d=s.render.frame,p=c.geometry,h=t.get(c,p);if(r.get(h)!==d&&(t.update(h),r.set(h,d)),c.isInstancedMesh&&(c.hasEventListener("dispose",l)===!1&&c.addEventListener("dispose",l),r.get(c)!==d&&(e.update(c.instanceMatrix,i.ARRAY_BUFFER),c.instanceColor!==null&&e.update(c.instanceColor,i.ARRAY_BUFFER),r.set(c,d))),c.isSkinnedMesh){let u=c.skeleton;r.get(u)!==d&&(u.update(),r.set(u,d))}return h}function o(){r=new WeakMap}function l(c){let d=c.target;d.removeEventListener("dispose",l),n.releaseStatesOfObject(d),e.remove(d.instanceMatrix),d.instanceColor!==null&&e.remove(d.instanceColor)}return{update:a,dispose:o}}var l0={[ml]:"LINEAR_TONE_MAPPING",[gl]:"REINHARD_TONE_MAPPING",[xl]:"CINEON_TONE_MAPPING",[_l]:"ACES_FILMIC_TONE_MAPPING",[yl]:"AGX_TONE_MAPPING",[bl]:"NEUTRAL_TONE_MAPPING",[vl]:"CUSTOM_TONE_MAPPING"};function c0(i,t,e,n,s,r){let a=new fn(t,e,{type:i,depthBuffer:s,stencilBuffer:r,samples:n?4:0,storeMultisampledDepthBuffer:!1,storeMultisampledStencilBuffer:!1,resolveDepthBuffer:!1,resolveStencilBuffer:!1}),o=null,l=null,c=null,d=new pn;d.setAttribute("position",new Ge([-1,3,0,-1,-1,0,3,-1,0],3)),d.setAttribute("uv",new Ge([0,2,0,0,2,0],2));let p=new ma({uniforms:{tDiffuse:{value:null}},vertexShader:`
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
			}`,depthTest:!1,depthWrite:!1}),h=new vn(d,p),u=new Js(-1,1,1,-1,0,1),g=null,v=null,m=!1,f,M=null,C=[],T=!1;this.setSize=function(R,A){a.setSize(R,A),o!==null&&o.setSize(R,A),l!==null&&l.setSize(R,A);for(let x=0;x<C.length;x++){let S=C[x];S.setSize&&S.setSize(R,A)}},this.setEffects=function(R){C=R,T=C.length>0&&C[0].isRenderPass===!0;let A=a.width,x=a.height;C.length>0&&o===null&&(o=new fn(A,x,{type:Rn,depthBuffer:!1,stencilBuffer:!1}),l=new fn(A,x,{type:Rn,depthBuffer:!1,stencilBuffer:!1}));let S=s===!0&&C.some(B=>B.needsDepthTexture===!0);S!==(a.depthTexture!==null)&&(S===!0&&c===null&&(c=new $n(A,x),r===!0&&(c.format=Qn,c.type=Ui)),a.dispose(),a.depthTexture=S?c:null,a.resolveDepthBuffer=S,a.storeMultisampledDepthBuffer=S);for(let B=0;B<C.length;B++){let I=C[B];I.setSize&&I.setSize(A,x),S&&I.needsDepthTexture===!0&&I.setDepthTexture&&I.setDepthTexture(c)}},this.begin=function(R,A){if(m||R.toneMapping===Fn&&C.length===0)return!1;if(M=A,A!==null){let x=A.width,S=A.height;(a.width!==x||a.height!==S)&&this.setSize(x,S)}return T===!1&&R.setRenderTarget(a),f=R.toneMapping,R.toneMapping=Fn,!0},this.hasRenderPass=function(){return T},this.end=function(R,A){R.toneMapping=f,m=!0;let x=a,S=o;for(let B=0;B<C.length;B++){let I=C[B];I.enabled!==!1&&(I.render(R,S,x,A),I.needsSwap!==!1&&(x=S,S=S===o?l:o))}if(g!==R.outputColorSpace||v!==R.toneMapping){g=R.outputColorSpace,v=R.toneMapping,p.defines={},ne.getTransfer(g)===he&&(p.defines.SRGB_TRANSFER="");let B=l0[v];B&&(p.defines[B]=""),p.needsUpdate=!0}p.uniforms.tDiffuse.value=x.texture,R.setRenderTarget(M),R.render(h,u),M=null,m=!1},this.isCompositing=function(){return m},this.dispose=function(){a.dispose(),o!==null&&o.dispose(),l!==null&&l.dispose(),d.dispose(),p.dispose()}}var Ad=new rn,Cd=new $n(1,1),Rd=new Gs(1),Pd=new Us,Nd=new la,Id=new zs,ad=[],od=[],ld=new Float32Array(16),cd=new Float32Array(9),hd=new Float32Array(4);function gs(i,t,e){let n=i[0];if(n<=0||n>0)return i;let s=t*e,r=ad[s];if(r===void 0&&(r=new Float32Array(s),ad[s]=r),t!==0){n.toArray(r,0);for(let a=1,o=0;a!==t;++a)o+=e,i[a].toArray(r,o)}return r}function Ie(i,t){if(i.length!==t.length)return!1;for(let e=0,n=i.length;e<n;e++)if(i[e]!==t[e])return!1;return!0}function Le(i,t){for(let e=0,n=t.length;e<n;e++)i[e]=t[e]}function bo(i,t){let e=od[t];e===void 0&&(e=new Int32Array(t),od[t]=e);for(let n=0;n!==t;++n)e[n]=i.allocateTextureUnit();return e}function h0(i,t){let e=this.cache;e[0]!==t&&(i.uniform1f(this.addr,t),e[0]=t)}function d0(i,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y)&&(i.uniform2f(this.addr,t.x,t.y),e[0]=t.x,e[1]=t.y);else{if(Ie(e,t))return;i.uniform2fv(this.addr,t),Le(e,t)}}function u0(i,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z)&&(i.uniform3f(this.addr,t.x,t.y,t.z),e[0]=t.x,e[1]=t.y,e[2]=t.z);else if(t.r!==void 0)(e[0]!==t.r||e[1]!==t.g||e[2]!==t.b)&&(i.uniform3f(this.addr,t.r,t.g,t.b),e[0]=t.r,e[1]=t.g,e[2]=t.b);else{if(Ie(e,t))return;i.uniform3fv(this.addr,t),Le(e,t)}}function f0(i,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z||e[3]!==t.w)&&(i.uniform4f(this.addr,t.x,t.y,t.z,t.w),e[0]=t.x,e[1]=t.y,e[2]=t.z,e[3]=t.w);else{if(Ie(e,t))return;i.uniform4fv(this.addr,t),Le(e,t)}}function p0(i,t){let e=this.cache,n=t.elements;if(n===void 0){if(Ie(e,t))return;i.uniformMatrix2fv(this.addr,!1,t),Le(e,t)}else{if(Ie(e,n))return;hd.set(n),i.uniformMatrix2fv(this.addr,!1,hd),Le(e,n)}}function m0(i,t){let e=this.cache,n=t.elements;if(n===void 0){if(Ie(e,t))return;i.uniformMatrix3fv(this.addr,!1,t),Le(e,t)}else{if(Ie(e,n))return;cd.set(n),i.uniformMatrix3fv(this.addr,!1,cd),Le(e,n)}}function g0(i,t){let e=this.cache,n=t.elements;if(n===void 0){if(Ie(e,t))return;i.uniformMatrix4fv(this.addr,!1,t),Le(e,t)}else{if(Ie(e,n))return;ld.set(n),i.uniformMatrix4fv(this.addr,!1,ld),Le(e,n)}}function x0(i,t){let e=this.cache;e[0]!==t&&(i.uniform1i(this.addr,t),e[0]=t)}function _0(i,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y)&&(i.uniform2i(this.addr,t.x,t.y),e[0]=t.x,e[1]=t.y);else{if(Ie(e,t))return;i.uniform2iv(this.addr,t),Le(e,t)}}function v0(i,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z)&&(i.uniform3i(this.addr,t.x,t.y,t.z),e[0]=t.x,e[1]=t.y,e[2]=t.z);else{if(Ie(e,t))return;i.uniform3iv(this.addr,t),Le(e,t)}}function y0(i,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z||e[3]!==t.w)&&(i.uniform4i(this.addr,t.x,t.y,t.z,t.w),e[0]=t.x,e[1]=t.y,e[2]=t.z,e[3]=t.w);else{if(Ie(e,t))return;i.uniform4iv(this.addr,t),Le(e,t)}}function b0(i,t){let e=this.cache;e[0]!==t&&(i.uniform1ui(this.addr,t),e[0]=t)}function M0(i,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y)&&(i.uniform2ui(this.addr,t.x,t.y),e[0]=t.x,e[1]=t.y);else{if(Ie(e,t))return;i.uniform2uiv(this.addr,t),Le(e,t)}}function S0(i,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z)&&(i.uniform3ui(this.addr,t.x,t.y,t.z),e[0]=t.x,e[1]=t.y,e[2]=t.z);else{if(Ie(e,t))return;i.uniform3uiv(this.addr,t),Le(e,t)}}function w0(i,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z||e[3]!==t.w)&&(i.uniform4ui(this.addr,t.x,t.y,t.z,t.w),e[0]=t.x,e[1]=t.y,e[2]=t.z,e[3]=t.w);else{if(Ie(e,t))return;i.uniform4uiv(this.addr,t),Le(e,t)}}function Mo(i){return i.version===0&&(i.compareFunction=Il,i.needsUpdate=!0),i}function T0(i,t,e){let n=this.cache,s=e.allocateTextureUnit();n[0]!==s&&(i.uniform1i(this.addr,s),n[0]=s);let r;this.type===i.SAMPLER_2D_SHADOW?r=Mo(Cd):r=Ad,e.setTexture2D(t||r,s)}function E0(i,t,e){let n=this.cache,s=e.allocateTextureUnit();n[0]!==s&&(i.uniform1i(this.addr,s),n[0]=s),e.setTexture3D(t||Nd,s)}function A0(i,t,e){let n=this.cache,s=e.allocateTextureUnit();n[0]!==s&&(i.uniform1i(this.addr,s),n[0]=s);let r;this.type===i.SAMPLER_CUBE_SHADOW?r=Mo(Rd):r=Id,e.setTextureCube(t||r,s)}function C0(i,t,e){let n=this.cache,s=e.allocateTextureUnit();n[0]!==s&&(i.uniform1i(this.addr,s),n[0]=s),e.setTexture2DArray(t||Pd,s)}function R0(i){switch(i){case 5126:return h0;case 35664:return d0;case 35665:return u0;case 35666:return f0;case 35674:return p0;case 35675:return m0;case 35676:return g0;case 5124:case 35670:return x0;case 35667:case 35671:return _0;case 35668:case 35672:return v0;case 35669:case 35673:return y0;case 5125:return b0;case 36294:return M0;case 36295:return S0;case 36296:return w0;case 35678:case 36198:case 36298:case 36306:case 35682:return T0;case 35679:case 36299:case 36307:return E0;case 35680:case 36300:case 36308:case 36293:return A0;case 36289:case 36303:case 36311:case 36292:return C0}}function P0(i,t){i.uniform1fv(this.addr,t)}function N0(i,t){let e=gs(t,this.size,2);i.uniform2fv(this.addr,e)}function I0(i,t){let e=gs(t,this.size,3);i.uniform3fv(this.addr,e)}function L0(i,t){let e=gs(t,this.size,4);i.uniform4fv(this.addr,e)}function D0(i,t){let e=gs(t,this.size,4);i.uniformMatrix2fv(this.addr,!1,e)}function U0(i,t){let e=gs(t,this.size,9);i.uniformMatrix3fv(this.addr,!1,e)}function F0(i,t){let e=gs(t,this.size,16);i.uniformMatrix4fv(this.addr,!1,e)}function O0(i,t){i.uniform1iv(this.addr,t)}function B0(i,t){i.uniform2iv(this.addr,t)}function k0(i,t){i.uniform3iv(this.addr,t)}function z0(i,t){i.uniform4iv(this.addr,t)}function G0(i,t){i.uniform1uiv(this.addr,t)}function V0(i,t){i.uniform2uiv(this.addr,t)}function H0(i,t){i.uniform3uiv(this.addr,t)}function W0(i,t){i.uniform4uiv(this.addr,t)}function X0(i,t,e){let n=this.cache,s=t.length,r=bo(e,s);Ie(n,r)||(i.uniform1iv(this.addr,r),Le(n,r));let a;this.type===i.SAMPLER_2D_SHADOW?a=Mo(Cd):a=Ad;for(let o=0;o!==s;++o)e.setTexture2D(t[o]||a,r[o])}function q0(i,t,e){let n=this.cache,s=t.length,r=bo(e,s);Ie(n,r)||(i.uniform1iv(this.addr,r),Le(n,r));for(let a=0;a!==s;++a)e.setTexture3D(t[a]||Nd,r[a])}function Y0(i,t,e){let n=this.cache,s=t.length,r=bo(e,s);Ie(n,r)||(i.uniform1iv(this.addr,r),Le(n,r));let a;this.type===i.SAMPLER_CUBE_SHADOW?a=Mo(Rd):a=Id;for(let o=0;o!==s;++o)e.setTextureCube(t[o]||a,r[o])}function Z0(i,t,e){let n=this.cache,s=t.length,r=bo(e,s);Ie(n,r)||(i.uniform1iv(this.addr,r),Le(n,r));for(let a=0;a!==s;++a)e.setTexture2DArray(t[a]||Pd,r[a])}function K0(i){switch(i){case 5126:return P0;case 35664:return N0;case 35665:return I0;case 35666:return L0;case 35674:return D0;case 35675:return U0;case 35676:return F0;case 5124:case 35670:return O0;case 35667:case 35671:return B0;case 35668:case 35672:return k0;case 35669:case 35673:return z0;case 5125:return G0;case 36294:return V0;case 36295:return H0;case 36296:return W0;case 35678:case 36198:case 36298:case 36306:case 35682:return X0;case 35679:case 36299:case 36307:return q0;case 35680:case 36300:case 36308:case 36293:return Y0;case 36289:case 36303:case 36311:case 36292:return Z0}}var Xl=class{constructor(t,e,n){this.id=t,this.addr=n,this.cache=[],this.type=e.type,this.setValue=R0(e.type)}},ql=class{constructor(t,e,n){this.id=t,this.addr=n,this.cache=[],this.type=e.type,this.size=e.size,this.setValue=K0(e.type)}},Yl=class{constructor(t){this.id=t,this.seq=[],this.map={}}setValue(t,e,n){let s=this.seq;for(let r=0,a=s.length;r!==a;++r){let o=s[r];o.setValue(t,e[o.id],n)}}},Hl=/(\w+)(\])?(\[|\.)?/g;function dd(i,t){i.seq.push(t),i.map[t.id]=t}function J0(i,t,e){let n=i.name,s=n.length;for(Hl.lastIndex=0;;){let r=Hl.exec(n),a=Hl.lastIndex,o=r[1],l=r[2]==="]",c=r[3];if(l&&(o=o|0),c===void 0||c==="["&&a+2===s){dd(e,c===void 0?new Xl(o,i,t):new ql(o,i,t));break}else{let p=e.map[o];p===void 0&&(p=new Yl(o),dd(e,p)),e=p}}}var ms=class{constructor(t,e){this.seq=[],this.map={};let n=t.getProgramParameter(e,t.ACTIVE_UNIFORMS);for(let a=0;a<n;++a){let o=t.getActiveUniform(e,a),l=t.getUniformLocation(e,o.name);J0(o,l,this)}let s=[],r=[];for(let a of this.seq)a.type===t.SAMPLER_2D_SHADOW||a.type===t.SAMPLER_CUBE_SHADOW||a.type===t.SAMPLER_2D_ARRAY_SHADOW?s.push(a):r.push(a);s.length>0&&(this.seq=s.concat(r))}setValue(t,e,n,s){let r=this.map[e];r!==void 0&&r.setValue(t,n,s)}setOptional(t,e,n){let s=e[n];s!==void 0&&this.setValue(t,n,s)}static upload(t,e,n,s){for(let r=0,a=e.length;r!==a;++r){let o=e[r],l=n[o.id];l.needsUpdate!==!1&&o.setValue(t,l.value,s)}}static seqWithValue(t,e){let n=[];for(let s=0,r=t.length;s!==r;++s){let a=t[s];a.id in e&&n.push(a)}return n}};function ud(i,t,e){let n=i.createShader(t);return i.shaderSource(n,e),i.compileShader(n),n}var $0=37297,j0=0;function Q0(i,t){let e=i.split(`
`),n=[],s=Math.max(t-6,0),r=Math.min(t+6,e.length);for(let a=s;a<r;a++){let o=a+1;n.push(`${o===t?">":" "} ${o}: ${e[a]}`)}return n.join(`
`)}var fd=new Vt;function tx(i){ne._getMatrix(fd,ne.workingColorSpace,i);let t=`mat3( ${fd.elements.map(e=>e.toFixed(4))} )`;switch(ne.getTransfer(i)){case Ls:return[t,"LinearTransferOETF"];case he:return[t,"sRGBTransferOETF"];default:return Ft("WebGLProgram: Unsupported color space: ",i),[t,"LinearTransferOETF"]}}function pd(i,t,e){let n=i.getShaderParameter(t,i.COMPILE_STATUS),r=(i.getShaderInfoLog(t)||"").trim();if(n&&r==="")return"";let a=/ERROR: 0:(\d+)/.exec(r);if(a){let o=parseInt(a[1]);return e.toUpperCase()+`

`+r+`

`+Q0(i.getShaderSource(t),o)}else return r}function ex(i,t){let e=tx(t);return[`vec4 ${i}( vec4 value ) {`,`	return ${e[1]}( vec4( ${e[0]} * value.rgb, value.a ) );`,"}"].join(`
`)}var nx={[ml]:"Linear",[gl]:"Reinhard",[xl]:"Cineon",[_l]:"ACESFilmic",[yl]:"AgX",[bl]:"Neutral",[vl]:"Custom"};function ix(i,t){let e=nx[t];return e===void 0?(Ft("WebGLProgram: Unsupported toneMapping:",t),"vec3 "+i+"( vec3 color ) { return LinearToneMapping( color ); }"):"vec3 "+i+"( vec3 color ) { return "+e+"ToneMapping( color ); }"}var _o=new O;function sx(){ne.getLuminanceCoefficients(_o);let i=_o.x.toFixed(4),t=_o.y.toFixed(4),e=_o.z.toFixed(4);return["float luminance( const in vec3 rgb ) {",`	const vec3 weights = vec3( ${i}, ${t}, ${e} );`,"	return dot( weights, rgb );","}"].join(`
`)}function rx(i){return[i.extensionClipCullDistance?"#extension GL_ANGLE_clip_cull_distance : require":"",i.extensionMultiDraw?"#extension GL_ANGLE_multi_draw : require":""].filter(lr).join(`
`)}function ax(i){let t=[];for(let e in i){let n=i[e];n!==!1&&t.push("#define "+e+" "+n)}return t.join(`
`)}function ox(i,t){let e={},n=i.getProgramParameter(t,i.ACTIVE_ATTRIBUTES);for(let s=0;s<n;s++){let r=i.getActiveAttrib(t,s),a=r.name,o=1;r.type===i.FLOAT_MAT2&&(o=2),r.type===i.FLOAT_MAT3&&(o=3),r.type===i.FLOAT_MAT4&&(o=4),e[a]={type:r.type,location:i.getAttribLocation(t,a),locationSize:o}}return e}function lr(i){return i!==""}function md(i,t){let e=t.numSpotLightShadows+t.numSpotLightMaps-t.numSpotLightShadowsWithMaps;return i.replace(/NUM_SUN_LIGHTS/g,t.numSunLights).replace(/NUM_DIR_LIGHTS/g,t.numDirLights).replace(/NUM_SPOT_LIGHTS/g,t.numSpotLights).replace(/NUM_SPOT_LIGHT_MAPS/g,t.numSpotLightMaps).replace(/NUM_SPOT_LIGHT_COORDS/g,e).replace(/NUM_RECT_AREA_LIGHTS/g,t.numRectAreaLights).replace(/NUM_POINT_LIGHTS/g,t.numPointLights).replace(/NUM_HEMI_LIGHTS/g,t.numHemiLights).replace(/NUM_SUN_LIGHT_SHADOWS/g,t.numSunLightShadows).replace(/NUM_DIR_LIGHT_SHADOWS/g,t.numDirLightShadows).replace(/NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS/g,t.numSpotLightShadowsWithMaps).replace(/NUM_SPOT_LIGHT_SHADOWS/g,t.numSpotLightShadows).replace(/NUM_POINT_LIGHT_SHADOWS/g,t.numPointLightShadows).replace(/NUM_LIGHT_PROBE_GRIDS/g,t.numLightProbeGrids)}function gd(i,t){return i.replace(/NUM_CLIPPING_PLANES/g,t.numClippingPlanes).replace(/UNION_CLIPPING_PLANES/g,t.numClippingPlanes-t.numClipIntersection)}var lx=/^[ \t]*#include +<([\w\d./]+)>/gm;function Zl(i){return i.replace(lx,cx)}function cx(i,t){let e=Jt[t];if(e===void 0)throw new Error("THREE.WebGLProgram: Can not resolve #include <"+t+">");return Zl(e)}var hx=/#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g;function xd(i){return i.replace(hx,dx)}function dx(i,t,e,n){let s="";for(let r=parseInt(t);r<parseInt(e);r++)s+=n.replace(/\[\s*i\s*\]/g,"[ "+r+" ]").replace(/UNROLLED_LOOP_INDEX/g,r);return s}function _d(i){let t=`precision ${i.precision} float;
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
#define LOW_PRECISION`),t}var ux={[Qs]:"SHADOWMAP_TYPE_PCF",[hs]:"SHADOWMAP_TYPE_VSM"};function fx(i){return ux[i.shadowMapType]||"SHADOWMAP_TYPE_BASIC"}var px={[us]:"ENVMAP_MODE_REFRACTION"};function mx(i){return i.envMap===!1?"ENVMAP_MODE_REFLECTION":px[i.envMapMode]||"ENVMAP_MODE_REFLECTION"}var gx={[pl]:"ENVMAP_BLENDING_MULTIPLY",[Dh]:"ENVMAP_BLENDING_MIX",[Uh]:"ENVMAP_BLENDING_ADD"};function xx(i){return i.envMap===!1?"ENVMAP_BLENDING_NONE":gx[i.combine]||"ENVMAP_BLENDING_NONE"}function _x(i,t,e,n){let s=i.getContext(),r=e.defines,a=e.vertexShader,o=e.fragmentShader,l=fx(e),c=e.envMapPMREM===!0?"ENVMAP_TYPE_PMREM":"ENVMAP_TYPE_CUBE",d=mx(e),p=xx(e),h=rx(e),u=ax(r),g=s.createProgram(),v,m,f=e.glslVersion?"#version "+e.glslVersion+`
`:"";e.isRawShaderMaterial?(v=["#define SHADER_TYPE "+e.shaderType,"#define SHADER_NAME "+e.shaderName,u].filter(lr).join(`
`),v.length>0&&(v+=`
`),m=["#define SHADER_TYPE "+e.shaderType,"#define SHADER_NAME "+e.shaderName,u].filter(lr).join(`
`),m.length>0&&(m+=`
`)):(v=[_d(e),"#define SHADER_TYPE "+e.shaderType,"#define SHADER_NAME "+e.shaderName,u,e.extensionClipCullDistance?"#define USE_CLIP_DISTANCE":"",e.batching?"#define USE_BATCHING":"",e.batchingColor?"#define USE_BATCHING_COLOR":"",e.instancing?"#define USE_INSTANCING":"",e.instancingColor?"#define USE_INSTANCING_COLOR":"",e.instancingMorph?"#define USE_INSTANCING_MORPH":"",e.useFog&&e.fog?"#define USE_FOG":"",e.useFog&&e.fogExp2?"#define FOG_EXP2":"",e.map?"#define USE_MAP":"",e.envMap?"#define USE_ENVMAP":"",e.envMap?"#define "+d:"",e.lightMap?"#define USE_LIGHTMAP":"",e.aoMap?"#define USE_AOMAP":"",e.bumpMap?"#define USE_BUMPMAP":"",e.normalMap?"#define USE_NORMALMAP":"",e.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",e.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",e.displacementMap?"#define USE_DISPLACEMENTMAP":"",e.emissiveMap?"#define USE_EMISSIVEMAP":"",e.anisotropy?"#define USE_ANISOTROPY":"",e.anisotropyMap?"#define USE_ANISOTROPYMAP":"",e.clearcoatMap?"#define USE_CLEARCOATMAP":"",e.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",e.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",e.diffuseRoughnessMap?"#define USE_DIFFUSE_ROUGHNESSMAP":"",e.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",e.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",e.specularMap?"#define USE_SPECULARMAP":"",e.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",e.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",e.roughnessMap?"#define USE_ROUGHNESSMAP":"",e.metalnessMap?"#define USE_METALNESSMAP":"",e.alphaMap?"#define USE_ALPHAMAP":"",e.alphaHash?"#define USE_ALPHAHASH":"",e.transmission?"#define USE_TRANSMISSION":"",e.transmissionMap?"#define USE_TRANSMISSIONMAP":"",e.thicknessMap?"#define USE_THICKNESSMAP":"",e.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",e.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",e.mapUv?"#define MAP_UV "+e.mapUv:"",e.alphaMapUv?"#define ALPHAMAP_UV "+e.alphaMapUv:"",e.lightMapUv?"#define LIGHTMAP_UV "+e.lightMapUv:"",e.aoMapUv?"#define AOMAP_UV "+e.aoMapUv:"",e.emissiveMapUv?"#define EMISSIVEMAP_UV "+e.emissiveMapUv:"",e.bumpMapUv?"#define BUMPMAP_UV "+e.bumpMapUv:"",e.normalMapUv?"#define NORMALMAP_UV "+e.normalMapUv:"",e.displacementMapUv?"#define DISPLACEMENTMAP_UV "+e.displacementMapUv:"",e.metalnessMapUv?"#define METALNESSMAP_UV "+e.metalnessMapUv:"",e.roughnessMapUv?"#define ROUGHNESSMAP_UV "+e.roughnessMapUv:"",e.anisotropyMapUv?"#define ANISOTROPYMAP_UV "+e.anisotropyMapUv:"",e.clearcoatMapUv?"#define CLEARCOATMAP_UV "+e.clearcoatMapUv:"",e.clearcoatNormalMapUv?"#define CLEARCOAT_NORMALMAP_UV "+e.clearcoatNormalMapUv:"",e.clearcoatRoughnessMapUv?"#define CLEARCOAT_ROUGHNESSMAP_UV "+e.clearcoatRoughnessMapUv:"",e.diffuseRoughnessMapUv?"#define DIFFUSE_ROUGHNESSMAP_UV "+e.diffuseRoughnessMapUv:"",e.iridescenceMapUv?"#define IRIDESCENCEMAP_UV "+e.iridescenceMapUv:"",e.iridescenceThicknessMapUv?"#define IRIDESCENCE_THICKNESSMAP_UV "+e.iridescenceThicknessMapUv:"",e.sheenColorMapUv?"#define SHEEN_COLORMAP_UV "+e.sheenColorMapUv:"",e.sheenRoughnessMapUv?"#define SHEEN_ROUGHNESSMAP_UV "+e.sheenRoughnessMapUv:"",e.specularMapUv?"#define SPECULARMAP_UV "+e.specularMapUv:"",e.specularColorMapUv?"#define SPECULAR_COLORMAP_UV "+e.specularColorMapUv:"",e.specularIntensityMapUv?"#define SPECULAR_INTENSITYMAP_UV "+e.specularIntensityMapUv:"",e.transmissionMapUv?"#define TRANSMISSIONMAP_UV "+e.transmissionMapUv:"",e.thicknessMapUv?"#define THICKNESSMAP_UV "+e.thicknessMapUv:"",e.vertexTangents&&e.flatShading===!1?"#define USE_TANGENT":"",e.vertexNormals?"#define HAS_NORMAL":"",e.vertexColors?"#define USE_COLOR":"",e.vertexAlphas?"#define USE_COLOR_ALPHA":"",e.vertexUv1s?"#define USE_UV1":"",e.vertexUv2s?"#define USE_UV2":"",e.vertexUv3s?"#define USE_UV3":"",e.pointsUvs?"#define USE_POINTS_UV":"",e.flatShading?"#define FLAT_SHADED":"",e.skinning?"#define USE_SKINNING":"",e.morphTargets?"#define USE_MORPHTARGETS":"",e.morphNormals&&e.flatShading===!1?"#define USE_MORPHNORMALS":"",e.morphColors?"#define USE_MORPHCOLORS":"",e.morphTargetsCount>0?"#define MORPHTARGETS_TEXTURE_STRIDE "+e.morphTextureStride:"",e.morphTargetsCount>0?"#define MORPHTARGETS_COUNT "+e.morphTargetsCount:"",e.doubleSided?"#define DOUBLE_SIDED":"",e.flipSided?"#define FLIP_SIDED":"",e.shadowMapEnabled?"#define USE_SHADOWMAP":"",e.shadowMapEnabled?"#define "+l:"",e.sizeAttenuation?"#define USE_SIZEATTENUATION":"",e.numLightProbes>0?"#define USE_LIGHT_PROBES":"",e.logarithmicDepthBuffer?"#define USE_LOGARITHMIC_DEPTH_BUFFER":"",e.reversedDepthBuffer?"#define USE_REVERSED_DEPTH_BUFFER":"","uniform mat4 modelMatrix;","uniform mat4 modelViewMatrix;","uniform mat4 projectionMatrix;","uniform mat4 viewMatrix;","uniform mat3 normalMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;","#ifdef USE_INSTANCING","	attribute mat4 instanceMatrix;","#endif","#ifdef USE_INSTANCING_COLOR","	attribute vec3 instanceColor;","#endif","#ifdef USE_INSTANCING_MORPH","	uniform sampler2D morphTexture;","#endif","attribute vec3 position;","attribute vec3 normal;","attribute vec2 uv;","#ifdef USE_UV1","	attribute vec2 uv1;","#endif","#ifdef USE_UV2","	attribute vec2 uv2;","#endif","#ifdef USE_UV3","	attribute vec2 uv3;","#endif","#ifdef USE_TANGENT","	attribute vec4 tangent;","#endif","#if defined( USE_COLOR_ALPHA )","	attribute vec4 color;","#elif defined( USE_COLOR )","	attribute vec3 color;","#endif","#ifdef USE_SKINNING","	attribute vec4 skinIndex;","	attribute vec4 skinWeight;","#endif",`
`].filter(lr).join(`
`),m=[_d(e),"#define SHADER_TYPE "+e.shaderType,"#define SHADER_NAME "+e.shaderName,u,e.useFog&&e.fog?"#define USE_FOG":"",e.useFog&&e.fogExp2?"#define FOG_EXP2":"",e.alphaToCoverage?"#define ALPHA_TO_COVERAGE":"",e.map?"#define USE_MAP":"",e.matcap?"#define USE_MATCAP":"",e.envMap?"#define USE_ENVMAP":"",e.envMap?"#define "+c:"",e.envMap?"#define "+d:"",e.envMap?"#define "+p:"",e.envMapPMREM?"#define ENVMAP_MAX_LOD "+e.envMapMaxLod+".0":"",e.envMapPMREM?"#define ENVMAP_SIZE "+e.envMapSize+".0":"",e.lightMap?"#define USE_LIGHTMAP":"",e.aoMap?"#define USE_AOMAP":"",e.bumpMap?"#define USE_BUMPMAP":"",e.normalMap?"#define USE_NORMALMAP":"",e.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",e.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",e.packedNormalMap?"#define USE_PACKED_NORMALMAP":"",e.emissiveMap?"#define USE_EMISSIVEMAP":"",e.anisotropy?"#define USE_ANISOTROPY":"",e.anisotropyMap?"#define USE_ANISOTROPYMAP":"",e.clearcoat?"#define USE_CLEARCOAT":"",e.clearcoatMap?"#define USE_CLEARCOATMAP":"",e.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",e.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",e.diffuseRoughness?"#define USE_DIFFUSE_ROUGHNESS":"",e.diffuseRoughnessMap?"#define USE_DIFFUSE_ROUGHNESSMAP":"",e.dispersion?"#define USE_DISPERSION":"",e.retroreflection?"#define USE_RETROREFLECTION":"",e.iridescence?"#define USE_IRIDESCENCE":"",e.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",e.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",e.specularMap?"#define USE_SPECULARMAP":"",e.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",e.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",e.roughnessMap?"#define USE_ROUGHNESSMAP":"",e.metalnessMap?"#define USE_METALNESSMAP":"",e.alphaMap?"#define USE_ALPHAMAP":"",e.alphaTest?"#define USE_ALPHATEST":"",e.alphaHash?"#define USE_ALPHAHASH":"",e.sheen?"#define USE_SHEEN":"",e.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",e.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",e.transmission?"#define USE_TRANSMISSION":"",e.transmissionMap?"#define USE_TRANSMISSIONMAP":"",e.thicknessMap?"#define USE_THICKNESSMAP":"",e.vertexTangents&&e.flatShading===!1?"#define USE_TANGENT":"",e.vertexColors||e.instancingColor?"#define USE_COLOR":"",e.vertexAlphas||e.batchingColor?"#define USE_COLOR_ALPHA":"",e.vertexUv1s?"#define USE_UV1":"",e.vertexUv2s?"#define USE_UV2":"",e.vertexUv3s?"#define USE_UV3":"",e.pointsUvs?"#define USE_POINTS_UV":"",e.gradientMap?"#define USE_GRADIENTMAP":"",e.flatShading?"#define FLAT_SHADED":"",e.doubleSided?"#define DOUBLE_SIDED":"",e.flipSided?"#define FLIP_SIDED":"",e.shadowMapEnabled?"#define USE_SHADOWMAP":"",e.shadowMapEnabled?"#define "+l:"",e.premultipliedAlpha?"#define PREMULTIPLIED_ALPHA":"",e.numLightProbes>0?"#define USE_LIGHT_PROBES":"",e.decodeVideoTexture?"#define DECODE_VIDEO_TEXTURE":"",e.decodeVideoTextureEmissive?"#define DECODE_VIDEO_TEXTURE_EMISSIVE":"",e.logarithmicDepthBuffer?"#define USE_LOGARITHMIC_DEPTH_BUFFER":"",e.reversedDepthBuffer?"#define USE_REVERSED_DEPTH_BUFFER":"","uniform mat4 viewMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;",e.toneMapping!==Fn?"#define TONE_MAPPING":"",e.toneMapping!==Fn?Jt.tonemapping_pars_fragment:"",e.toneMapping!==Fn?ix("toneMapping",e.toneMapping):"",e.dithering?"#define DITHERING":"",e.opaque?"#define OPAQUE":"",Jt.colorspace_pars_fragment,ex("linearToOutputTexel",e.outputColorSpace),sx(),e.useDepthPacking?"#define DEPTH_PACKING "+e.depthPacking:"",`
`].filter(lr).join(`
`)),a=Zl(a),a=md(a,e),a=gd(a,e),o=Zl(o),o=md(o,e),o=gd(o,e),a=xd(a),o=xd(o),e.isRawShaderMaterial!==!0&&(f=`#version 300 es
`,v=[h,"#define attribute in","#define varying out","#define texture2D texture"].join(`
`)+`
`+v,m=["#define varying in",e.glslVersion===Ll?"":"layout(location = 0) out highp vec4 pc_fragColor;",e.glslVersion===Ll?"":"#define gl_FragColor pc_fragColor","#define gl_FragDepthEXT gl_FragDepth","#define texture2D texture","#define textureCube texture","#define texture2DProj textureProj","#define texture2DLodEXT textureLod","#define texture2DProjLodEXT textureProjLod","#define textureCubeLodEXT textureLod","#define texture2DGradEXT textureGrad","#define texture2DProjGradEXT textureProjGrad","#define textureCubeGradEXT textureGrad"].join(`
`)+`
`+m);let M=f+v+a,C=f+m+o,T=ud(s,s.VERTEX_SHADER,M),R=ud(s,s.FRAGMENT_SHADER,C);s.attachShader(g,T),s.attachShader(g,R),e.index0AttributeName!==void 0?s.bindAttribLocation(g,0,e.index0AttributeName):e.hasPositionAttribute===!0&&s.bindAttribLocation(g,0,"position"),s.linkProgram(g);function A(I){if(i.debug.checkShaderErrors){let F=s.getProgramInfoLog(g)||"",V=s.getShaderInfoLog(T)||"",K=s.getShaderInfoLog(R)||"",N=F.trim(),W=V.trim(),j=K.trim(),q=!0,st=!0;if(s.getProgramParameter(g,s.LINK_STATUS)===!1)if(q=!1,typeof i.debug.onShaderError=="function")i.debug.onShaderError(s,g,T,R);else{let Y=pd(s,T,"vertex"),nt=pd(s,R,"fragment");zt("WebGLProgram: Shader Error "+s.getError()+" - VALIDATE_STATUS "+s.getProgramParameter(g,s.VALIDATE_STATUS)+`

Material Name: `+I.name+`
Material Type: `+I.type+`

Program Info Log: `+N+`
`+Y+`
`+nt)}else N!==""?Ft("WebGLProgram: Program Info Log:",N):(W===""||j==="")&&(st=!1);st&&(I.diagnostics={runnable:q,programLog:N,vertexShader:{log:W,prefix:v},fragmentShader:{log:j,prefix:m}})}s.deleteShader(T),s.deleteShader(R),x=new ms(s,g),S=ox(s,g)}let x;this.getUniforms=function(){return x===void 0&&A(this),x};let S;this.getAttributes=function(){return S===void 0&&A(this),S};let B=e.rendererExtensionParallelShaderCompile===!1;return this.isReady=function(){return B===!1&&(B=s.getProgramParameter(g,$0)),B},this.destroy=function(){n.releaseStatesOfProgram(this),s.deleteProgram(g),this.program=void 0},this.type=e.shaderType,this.name=e.shaderName,this.id=j0++,this.cacheKey=t,this.usedTimes=1,this.program=g,this.vertexShader=T,this.fragmentShader=R,this}var vx=0,Kl=class{constructor(){this.shaderCache=new Map,this.materialCache=new Map}update(t,e,n){let s=this._getShaderCacheForMaterial(t);return s.has(e)===!1&&(s.add(e),e.usedTimes++),s.has(n)===!1&&(s.add(n),n.usedTimes++),this}remove(t){let e=this.materialCache.get(t);for(let n of e)n.usedTimes--,n.usedTimes===0&&this.shaderCache.delete(n.code);return this.materialCache.delete(t),this}getVertexShaderStage(t){return this._getShaderStage(t.vertexShader)}getFragmentShaderStage(t){return this._getShaderStage(t.fragmentShader)}dispose(){this.shaderCache.clear(),this.materialCache.clear()}_getShaderCacheForMaterial(t){let e=this.materialCache,n=e.get(t);return n===void 0&&(n=new Set,e.set(t,n)),n}_getShaderStage(t){let e=this.shaderCache,n=e.get(t);return n===void 0&&(n=new Jl(t),e.set(t,n)),n}},Jl=class{constructor(t){this.id=vx++,this.code=t,this.usedTimes=0}};function yx(i){return i===gi||i===rr||i===ar}function bx(i,t,e,n,s,r){let a=new Fs,o=new Kl,l=new Set,c=[],d=new Map,p=n.logarithmicDepthBuffer,h={MeshDepthMaterial:"depth",MeshDistanceMaterial:"distance",MeshNormalMaterial:"normal",MeshBasicMaterial:"basic",MeshLambertMaterial:"lambert",MeshPhongMaterial:"phong",MeshToonMaterial:"toon",MeshStandardMaterial:"physical",MeshPhysicalMaterial:"physical",MeshMatcapMaterial:"matcap",LineBasicMaterial:"basic",LineDashedMaterial:"dashed",PointsMaterial:"points",ShadowMaterial:"shadow",SpriteMaterial:"sprite"};function u(x){return l.add(x),x===0?"uv":`uv${x}`}function g(x,S,B,I,F,V){let K=I.fog,N=F.geometry,W=x.isMeshStandardMaterial||x.isMeshLambertMaterial||x.isMeshPhongMaterial?I.environment:null,j=x.isMeshStandardMaterial||x.isMeshLambertMaterial&&!x.envMap||x.isMeshPhongMaterial&&!x.envMap,q=t.get(x.envMap||W,j),st=h[x.type],Y=n.precision;x.precision!==null&&(Y=n.getMaxPrecision(x.precision),Y!==x.precision&&Ft("WebGLProgram.getParameters:",x.precision,"not supported, using",Y,"instead."));let nt=N.morphAttributes.position||N.morphAttributes.normal||N.morphAttributes.color,it=nt!==void 0?nt.length:0,wt=0;N.morphAttributes.position!==void 0&&(wt=1),N.morphAttributes.normal!==void 0&&(wt=2),N.morphAttributes.color!==void 0&&(wt=3);let kt,$,xt,vt;if(st){let bt=Bn[st];kt=bt.vertexShader,$=bt.fragmentShader}else{kt=x.vertexShader,$=x.fragmentShader;let bt=o.getVertexShaderStage(x),ue=o.getFragmentShaderStage(x);o.update(x,bt,ue),xt=bt.id,vt=ue.id}let Et=i.getRenderTarget(),yt=i.state.buffers.depth.getReversed(),Xt=F.isInstancedMesh===!0,we=F.isBatchedMesh===!0,Ot=!!x.map,ae=!!x.matcap,oe=!!q,Yt=oe&&q.isPMREMTexture===!0,Te=!!x.aoMap,xe=!!x.lightMap,Pe=!!x.bumpMap&&x.wireframe===!1,_e=!!x.normalMap,ln=!!x.displacementMap,Ee=!!x.emissiveMap,Ke=!!x.metalnessMap,ot=!!x.roughnessMap,$t=x.anisotropy>0,D=x.clearcoat>0,Ne=x.diffuseRoughness>0,de=x.dispersion>0,me=x.retroreflectivity>0,_t=x.iridescence>0,Me=x.sheen>0,Lt=x.transmission>0,Bt=$t&&!!x.anisotropyMap,w=D&&!!x.clearcoatMap,_=D&&!!x.clearcoatNormalMap,z=D&&!!x.clearcoatRoughnessMap,at=Ne&&!!x.diffuseRoughnessMap,et=_t&&!!x.iridescenceMap,ht=_t&&!!x.iridescenceThicknessMap,mt=Me&&!!x.sheenColorMap,J=Me&&!!x.sheenRoughnessMap,Q=!!x.specularMap,ut=!!x.specularColorMap,P=!!x.specularIntensityMap,tt=Lt&&!!x.transmissionMap,Z=Lt&&!!x.thicknessMap,ft=!!x.gradientMap,ct=!!x.alphaMap,dt=x.alphaTest>0,Nt=!!x.alphaHash,Kt=!!x.extensions,lt=Fn;x.toneMapped&&(Et===null||Et.isXRRenderTarget===!0)&&(lt=i.toneMapping);let Dt=Yt?q.isCompressedCubeTexture?q.image[0].mipmaps:q.mipmaps:null,Zt={shaderID:st,shaderType:x.type,shaderName:x.name,vertexShader:kt,fragmentShader:$,defines:x.defines,customVertexShaderID:xt,customFragmentShaderID:vt,isRawShaderMaterial:x.isRawShaderMaterial===!0,glslVersion:x.glslVersion,precision:Y,batching:we,batchingColor:we&&F._colorsTexture!==null,instancing:Xt,instancingColor:Xt&&F.instanceColor!==null,instancingMorph:Xt&&F.morphTexture!==null,outputColorSpace:Et===null?i.outputColorSpace:Et.isXRRenderTarget===!0?Et.texture.colorSpace:ne.workingColorSpace,alphaToCoverage:!!x.alphaToCoverage,map:Ot,matcap:ae,envMap:oe,envMapMode:oe&&q.mapping,envMapPMREM:Yt,envMapMaxLod:Yt?Dt.length-1:null,envMapSize:Yt?Dt[0].width:null,aoMap:Te,lightMap:xe,bumpMap:Pe,normalMap:_e,displacementMap:ln,emissiveMap:Ee,normalMapObjectSpace:_e&&x.normalMapType===Bh,normalMapTangentSpace:_e&&x.normalMapType===go,packedNormalMap:_e&&x.normalMapType===go&&yx(x.normalMap.format),metalnessMap:Ke,roughnessMap:ot,anisotropy:$t,anisotropyMap:Bt,clearcoat:D,clearcoatMap:w,clearcoatNormalMap:_,clearcoatRoughnessMap:z,diffuseRoughness:Ne,diffuseRoughnessMap:at,dispersion:de,retroreflection:me,iridescence:_t,iridescenceMap:et,iridescenceThicknessMap:ht,sheen:Me,sheenColorMap:mt,sheenRoughnessMap:J,specularMap:Q,specularColorMap:ut,specularIntensityMap:P,transmission:Lt,transmissionMap:tt,thicknessMap:Z,gradientMap:ft,opaque:x.transparent===!1&&x.blending===ds&&x.alphaToCoverage===!1,alphaMap:ct,alphaTest:dt,alphaHash:Nt,combine:x.combine,mapUv:Ot&&u(x.map.channel),aoMapUv:Te&&u(x.aoMap.channel),lightMapUv:xe&&u(x.lightMap.channel),bumpMapUv:Pe&&u(x.bumpMap.channel),normalMapUv:_e&&u(x.normalMap.channel),displacementMapUv:ln&&u(x.displacementMap.channel),emissiveMapUv:Ee&&u(x.emissiveMap.channel),metalnessMapUv:Ke&&u(x.metalnessMap.channel),roughnessMapUv:ot&&u(x.roughnessMap.channel),anisotropyMapUv:Bt&&u(x.anisotropyMap.channel),clearcoatMapUv:w&&u(x.clearcoatMap.channel),clearcoatNormalMapUv:_&&u(x.clearcoatNormalMap.channel),clearcoatRoughnessMapUv:z&&u(x.clearcoatRoughnessMap.channel),diffuseRoughnessMapUv:at&&u(x.diffuseRoughnessMap.channel),iridescenceMapUv:et&&u(x.iridescenceMap.channel),iridescenceThicknessMapUv:ht&&u(x.iridescenceThicknessMap.channel),sheenColorMapUv:mt&&u(x.sheenColorMap.channel),sheenRoughnessMapUv:J&&u(x.sheenRoughnessMap.channel),specularMapUv:Q&&u(x.specularMap.channel),specularColorMapUv:ut&&u(x.specularColorMap.channel),specularIntensityMapUv:P&&u(x.specularIntensityMap.channel),transmissionMapUv:tt&&u(x.transmissionMap.channel),thicknessMapUv:Z&&u(x.thicknessMap.channel),alphaMapUv:ct&&u(x.alphaMap.channel),vertexTangents:!!N.attributes.tangent&&(_e||$t),vertexNormals:!!N.attributes.normal,vertexColors:x.vertexColors,vertexAlphas:x.vertexColors===!0&&!!N.attributes.color&&N.attributes.color.itemSize===4,pointsUvs:F.isPoints===!0&&!!N.attributes.uv&&(Ot||ct),fog:!!K,useFog:x.fog===!0,fogExp2:!!K&&K.isFogExp2,flatShading:x.wireframe===!1&&(x.flatShading===!0||N.attributes.normal===void 0&&_e===!1&&(x.isMeshLambertMaterial||x.isMeshPhongMaterial||x.isMeshStandardMaterial||x.isMeshPhysicalMaterial)),sizeAttenuation:x.sizeAttenuation===!0,logarithmicDepthBuffer:p,reversedDepthBuffer:yt,skinning:F.isSkinnedMesh===!0,hasPositionAttribute:N.attributes.position!==void 0,morphTargets:N.morphAttributes.position!==void 0,morphNormals:N.morphAttributes.normal!==void 0,morphColors:N.morphAttributes.color!==void 0,morphTargetsCount:it,morphTextureStride:wt,numSunLights:S.sun.length,numDirLights:S.directional.length,numPointLights:S.point.length,numSpotLights:S.spot.length,numSpotLightMaps:S.spotLightMap.length,numRectAreaLights:S.rectArea.length,numHemiLights:S.hemi.length,numSunLightShadows:S.sunShadowMap.length,numDirLightShadows:S.directionalShadowMap.length,numPointLightShadows:S.pointShadowMap.length,numSpotLightShadows:S.spotShadowMap.length,numSpotLightShadowsWithMaps:S.numSpotLightShadowsWithMaps,numLightProbes:S.numLightProbes,numLightProbeGrids:V.filter(bt=>bt.texture!==null).length,numClippingPlanes:r.numPlanes,numClipIntersection:r.numIntersection,dithering:x.dithering,shadowMapEnabled:i.shadowMap.enabled&&B.length>0,shadowMapType:i.shadowMap.type,toneMapping:lt,decodeVideoTexture:Ot&&x.map.isVideoTexture===!0&&ne.getTransfer(x.map.colorSpace)===he,decodeVideoTextureEmissive:Ee&&x.emissiveMap.isVideoTexture===!0&&ne.getTransfer(x.emissiveMap.colorSpace)===he,premultipliedAlpha:x.premultipliedAlpha,doubleSided:x.side===yn,flipSided:x.side===nn,useDepthPacking:x.depthPacking>=0,depthPacking:x.depthPacking||0,index0AttributeName:x.index0AttributeName,extensionClipCullDistance:Kt&&x.extensions.clipCullDistance===!0&&e.has("WEBGL_clip_cull_distance"),extensionMultiDraw:(Kt&&x.extensions.multiDraw===!0||we)&&e.has("WEBGL_multi_draw"),rendererExtensionParallelShaderCompile:e.has("KHR_parallel_shader_compile"),customProgramCacheKey:x.customProgramCacheKey()};return Zt.vertexUv1s=l.has(1),Zt.vertexUv2s=l.has(2),Zt.vertexUv3s=l.has(3),l.clear(),Zt}function v(x){let S=[];if(x.shaderID?S.push(x.shaderID):(S.push(x.customVertexShaderID),S.push(x.customFragmentShaderID)),x.defines!==void 0)for(let B in x.defines)S.push(B),S.push(x.defines[B]);return x.isRawShaderMaterial===!1&&(m(S,x),f(S,x),S.push(i.outputColorSpace)),S.push(x.customProgramCacheKey),S.join()}function m(x,S){x.push(S.precision),x.push(S.outputColorSpace),x.push(S.envMapMode),x.push(S.envMapPMREM),x.push(S.envMapMaxLod),x.push(S.envMapSize),x.push(S.mapUv),x.push(S.alphaMapUv),x.push(S.lightMapUv),x.push(S.aoMapUv),x.push(S.bumpMapUv),x.push(S.normalMapUv),x.push(S.displacementMapUv),x.push(S.emissiveMapUv),x.push(S.metalnessMapUv),x.push(S.roughnessMapUv),x.push(S.anisotropyMapUv),x.push(S.clearcoatMapUv),x.push(S.clearcoatNormalMapUv),x.push(S.clearcoatRoughnessMapUv),x.push(S.diffuseRoughnessMapUv),x.push(S.iridescenceMapUv),x.push(S.iridescenceThicknessMapUv),x.push(S.sheenColorMapUv),x.push(S.sheenRoughnessMapUv),x.push(S.specularMapUv),x.push(S.specularColorMapUv),x.push(S.specularIntensityMapUv),x.push(S.transmissionMapUv),x.push(S.thicknessMapUv),x.push(S.combine),x.push(S.fogExp2),x.push(S.sizeAttenuation),x.push(S.morphTargetsCount),x.push(S.numSunLights),x.push(S.numDirLights),x.push(S.numPointLights),x.push(S.numSpotLights),x.push(S.numSpotLightMaps),x.push(S.numHemiLights),x.push(S.numRectAreaLights),x.push(S.numSunLightShadows),x.push(S.numDirLightShadows),x.push(S.numPointLightShadows),x.push(S.numSpotLightShadows),x.push(S.numSpotLightShadowsWithMaps),x.push(S.numLightProbes),x.push(S.numLightProbeGrids),x.push(S.shadowMapType),x.push(S.toneMapping),x.push(S.numClippingPlanes),x.push(S.numClipIntersection),x.push(S.depthPacking)}function f(x,S){a.disableAll(),S.instancing&&a.enable(0),S.instancingColor&&a.enable(1),S.instancingMorph&&a.enable(2),S.matcap&&a.enable(3),S.envMap&&a.enable(4),S.normalMapObjectSpace&&a.enable(5),S.normalMapTangentSpace&&a.enable(6),S.clearcoat&&a.enable(7),S.iridescence&&a.enable(8),S.alphaTest&&a.enable(9),S.vertexColors&&a.enable(10),S.vertexAlphas&&a.enable(11),S.vertexUv1s&&a.enable(12),S.vertexUv2s&&a.enable(13),S.vertexUv3s&&a.enable(14),S.vertexTangents&&a.enable(15),S.anisotropy&&a.enable(16),S.alphaHash&&a.enable(17),S.batching&&a.enable(18),S.dispersion&&a.enable(19),S.retroreflection&&a.enable(24),S.diffuseRoughness&&a.enable(25),S.batchingColor&&a.enable(20),S.gradientMap&&a.enable(21),S.packedNormalMap&&a.enable(22),S.vertexNormals&&a.enable(23),x.push(a.mask),a.disableAll(),S.fog&&a.enable(0),S.useFog&&a.enable(1),S.flatShading&&a.enable(2),S.logarithmicDepthBuffer&&a.enable(3),S.reversedDepthBuffer&&a.enable(4),S.skinning&&a.enable(5),S.morphTargets&&a.enable(6),S.morphNormals&&a.enable(7),S.morphColors&&a.enable(8),S.premultipliedAlpha&&a.enable(9),S.shadowMapEnabled&&a.enable(10),S.doubleSided&&a.enable(11),S.flipSided&&a.enable(12),S.useDepthPacking&&a.enable(13),S.dithering&&a.enable(14),S.transmission&&a.enable(15),S.sheen&&a.enable(16),S.opaque&&a.enable(17),S.pointsUvs&&a.enable(18),S.decodeVideoTexture&&a.enable(19),S.decodeVideoTextureEmissive&&a.enable(20),S.alphaToCoverage&&a.enable(21),S.numLightProbeGrids>0&&a.enable(22),S.hasPositionAttribute&&a.enable(23),x.push(a.mask)}function M(x){let S=h[x.type],B;if(S){let I=Bn[S];B=Qh.clone(I.uniforms)}else B=x.uniforms;return B}function C(x,S){let B=d.get(S);return B!==void 0?++B.usedTimes:(B=new _x(i,S,x,s),c.push(B),d.set(S,B)),B}function T(x){if(--x.usedTimes===0){let S=c.indexOf(x);c[S]=c[c.length-1],c.pop(),d.delete(x.cacheKey),x.destroy()}}function R(x){o.remove(x)}function A(){o.dispose()}return{getParameters:g,getProgramCacheKey:v,getUniforms:M,acquireProgram:C,releaseProgram:T,releaseShaderCache:R,programs:c,dispose:A}}function Mx(){let i=new WeakMap;function t(a){return i.has(a)}function e(a){let o=i.get(a);return o===void 0&&(o={},i.set(a,o)),o}function n(a){i.delete(a)}function s(a,o,l){i.get(a)[o]=l}function r(){i=new WeakMap}return{has:t,get:e,remove:n,update:s,dispose:r}}function Sx(i,t){return i.groupOrder!==t.groupOrder?i.groupOrder-t.groupOrder:i.renderOrder!==t.renderOrder?i.renderOrder-t.renderOrder:i.material.id!==t.material.id?i.material.id-t.material.id:i.materialVariant!==t.materialVariant?i.materialVariant-t.materialVariant:i.z!==t.z?i.z-t.z:i.id-t.id}function vd(i,t){return i.groupOrder!==t.groupOrder?i.groupOrder-t.groupOrder:i.renderOrder!==t.renderOrder?i.renderOrder-t.renderOrder:i.z!==t.z?t.z-i.z:i.id-t.id}function yd(){let i=[],t=0,e=[],n=[],s=[];function r(){t=0,e.length=0,n.length=0,s.length=0}function a(h){let u=0;return h.isInstancedMesh&&(u+=2),h.isSkinnedMesh&&(u+=1),u}function o(h,u,g,v,m,f){let M=i[t];return M===void 0?(M={id:h.id,object:h,geometry:u,material:g,materialVariant:a(h),groupOrder:v,renderOrder:h.renderOrder,z:m,group:f},i[t]=M):(M.id=h.id,M.object=h,M.geometry=u,M.material=g,M.materialVariant=a(h),M.groupOrder=v,M.renderOrder=h.renderOrder,M.z=m,M.group=f),t++,M}function l(h,u,g,v,m,f,M){M.reversedDepth===!0&&(m=-m);let C=o(h,u,g,v,m,f);g.transmission>0?n.push(C):g.transparent===!0?s.push(C):e.push(C)}function c(h,u,g,v,m,f){let M=o(h,u,g,v,m,f);g.transmission>0?n.unshift(M):g.transparent===!0?s.unshift(M):e.unshift(M)}function d(h,u){e.length>1&&e.sort(h||Sx),n.length>1&&n.sort(u||vd),s.length>1&&s.sort(u||vd)}function p(){for(let h=t,u=i.length;h<u;h++){let g=i[h];if(g.id===null)break;g.id=null,g.object=null,g.geometry=null,g.material=null,g.group=null}}return{opaque:e,transmissive:n,transparent:s,init:r,push:l,unshift:c,finish:p,sort:d}}function wx(){let i=new WeakMap;function t(n,s){let r=i.get(n),a;return r===void 0?(a=new yd,i.set(n,[a])):s>=r.length?(a=new yd,r.push(a)):a=r[s],a}function e(){i=new WeakMap}return{get:t,dispose:e}}function Tx(){let i={};return{get:function(t){if(i[t.id]!==void 0)return i[t.id];let e;switch(t.type){case"SunLight":case"DirectionalLight":e={direction:new O,color:new Ht};break;case"SpotLight":e={position:new O,direction:new O,color:new Ht,distance:0,coneCos:0,penumbraCos:0,decay:0};break;case"PointLight":e={position:new O,color:new Ht,distance:0,decay:0};break;case"HemisphereLight":e={direction:new O,skyColor:new Ht,groundColor:new Ht};break;case"RectAreaLight":e={color:new Ht,position:new O,halfWidth:new O,halfHeight:new O};break}return i[t.id]=e,e}}}function Ex(){let i={};return{get:function(t){if(i[t.id]!==void 0)return i[t.id];let e;switch(t.type){case"SunLight":case"DirectionalLight":e={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new Gt};break;case"SpotLight":e={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new Gt};break;case"PointLight":e={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new Gt,shadowCameraNear:1,shadowCameraFar:1e3};break}return i[t.id]=e,e}}}var Ax=0;function Cx(i,t){return(t.castShadow?2:0)-(i.castShadow?2:0)+(t.map?1:0)-(i.map?1:0)}function Rx(i){let t=new Tx,e=Ex(),n={version:0,hash:{sunLength:-1,directionalLength:-1,pointLength:-1,spotLength:-1,rectAreaLength:-1,hemiLength:-1,numSunShadows:-1,numDirectionalShadows:-1,numPointShadows:-1,numSpotShadows:-1,numSpotMaps:-1,numLightProbes:-1},ambient:[0,0,0],probe:[],sun:[],sunShadow:[],sunShadowMap:[],sunShadowMatrix:[],sunShadowCascade:[],directional:[],directionalShadow:[],directionalShadowMap:[],directionalShadowMatrix:[],spot:[],spotLightMap:[],spotShadow:[],spotShadowMap:[],spotLightMatrix:[],rectArea:[],rectAreaLTC1:null,rectAreaLTC2:null,point:[],pointShadow:[],pointShadowMap:[],pointShadowMatrix:[],hemi:[],numSpotLightShadowsWithMaps:0,numLightProbes:0};for(let c=0;c<9;c++)n.probe.push(new O);let s=new O,r=new ye,a=new ye;function o(c){let d=0,p=0,h=0;for(let V=0;V<9;V++)n.probe[V].set(0,0,0);let u=0,g=0,v=0,m=0,f=0,M=0,C=0,T=0,R=0,A=0,x=0,S=0,B=0,I=0;c.sort(Cx);for(let V=0,K=c.length;V<K;V++){let N=c[V],W=N.color,j=N.intensity,q=N.distance,st=null;if(N.shadow&&N.shadow.map&&(N.shadow.map.texture.format===gi?st=N.shadow.map.texture:st=N.shadow.map.depthTexture||N.shadow.map.texture),N.isAmbientLight)d+=W.r*j,p+=W.g*j,h+=W.b*j;else if(N.isLightProbe){for(let Y=0;Y<9;Y++)n.probe[Y].addScaledVector(N.sh.coefficients[Y],j);I++}else if(N.isSunLight){let Y=t.get(N);if(Y.color.copy(N.color).multiplyScalar(N.intensity),N.castShadow){let nt=N.shadow,it=e.get(N);it.shadowIntensity=nt.intensity,it.shadowBias=nt.bias,it.shadowNormalBias=nt.normalBias,it.shadowRadius=nt.radius,it.shadowMapSize.copy(nt.mapSize).multiply(nt.getFrameExtents()),n.sunShadow[g]=it,n.sunShadowMap[g]=st;let wt=nt.getViewportCount();for(let kt=0;kt<wt;kt++)n.sunShadowMatrix[v+kt]=nt.getMatrix(kt),n.sunShadowCascade[v+kt]=nt._cascadeData[kt];v+=wt,g++}n.sun[u]=Y,u++}else if(N.isDirectionalLight){let Y=t.get(N);if(Y.color.copy(N.color).multiplyScalar(N.intensity),N.castShadow){let nt=N.shadow,it=e.get(N);it.shadowIntensity=nt.intensity,it.shadowBias=nt.bias,it.shadowNormalBias=nt.normalBias,it.shadowRadius=nt.radius,it.shadowMapSize=nt.mapSize,n.directionalShadow[m]=it,n.directionalShadowMap[m]=st,n.directionalShadowMatrix[m]=N.shadow.matrix,R++}n.directional[m]=Y,m++}else if(N.isSpotLight){let Y=t.get(N);Y.position.setFromMatrixPosition(N.matrixWorld),Y.color.copy(W).multiplyScalar(j),Y.distance=q,Y.coneCos=Math.cos(N.angle),Y.penumbraCos=Math.cos(N.angle*(1-N.penumbra)),Y.decay=N.decay,n.spot[M]=Y;let nt=N.shadow;if(N.map&&(n.spotLightMap[S]=N.map,S++,nt.updateMatrices(N),N.castShadow&&B++),n.spotLightMatrix[M]=nt.matrix,N.castShadow){let it=e.get(N);it.shadowIntensity=nt.intensity,it.shadowBias=nt.bias,it.shadowNormalBias=nt.normalBias,it.shadowRadius=nt.radius,it.shadowMapSize=nt.mapSize,n.spotShadow[M]=it,n.spotShadowMap[M]=st,x++}M++}else if(N.isRectAreaLight){let Y=t.get(N);Y.color.copy(W).multiplyScalar(j),Y.halfWidth.set(N.width*.5,0,0),Y.halfHeight.set(0,N.height*.5,0),n.rectArea[C]=Y,C++}else if(N.isPointLight){let Y=t.get(N);if(Y.color.copy(N.color).multiplyScalar(N.intensity),Y.distance=N.distance,Y.decay=N.decay,N.castShadow){let nt=N.shadow,it=e.get(N);it.shadowIntensity=nt.intensity,it.shadowBias=nt.bias,it.shadowNormalBias=nt.normalBias,it.shadowRadius=nt.radius,it.shadowMapSize=nt.mapSize,it.shadowCameraNear=nt.camera.near,it.shadowCameraFar=nt.camera.far,n.pointShadow[f]=it,n.pointShadowMap[f]=st,n.pointShadowMatrix[f]=N.shadow.matrix,A++}n.point[f]=Y,f++}else if(N.isHemisphereLight){let Y=t.get(N);Y.skyColor.copy(N.color).multiplyScalar(j),Y.groundColor.copy(N.groundColor).multiplyScalar(j),n.hemi[T]=Y,T++}}C>0&&(i.has("OES_texture_float_linear")===!0?(n.rectAreaLTC1=Mt.LTC_FLOAT_1,n.rectAreaLTC2=Mt.LTC_FLOAT_2):(n.rectAreaLTC1=Mt.LTC_HALF_1,n.rectAreaLTC2=Mt.LTC_HALF_2)),n.ambient[0]=d,n.ambient[1]=p,n.ambient[2]=h;let F=n.hash;(F.sunLength!==u||F.directionalLength!==m||F.pointLength!==f||F.spotLength!==M||F.rectAreaLength!==C||F.hemiLength!==T||F.numSunShadows!==g||F.numDirectionalShadows!==R||F.numPointShadows!==A||F.numSpotShadows!==x||F.numSpotMaps!==S||F.numLightProbes!==I)&&(n.sun.length=u,n.directional.length=m,n.spot.length=M,n.rectArea.length=C,n.point.length=f,n.hemi.length=T,n.sunShadow.length=g,n.sunShadowMap.length=g,n.sunShadowMatrix.length=v,n.sunShadowCascade.length=v,n.directionalShadow.length=R,n.directionalShadowMap.length=R,n.directionalShadowMatrix.length=R,n.pointShadow.length=A,n.pointShadowMap.length=A,n.pointShadowMatrix.length=A,n.spotShadow.length=x,n.spotShadowMap.length=x,n.spotLightMatrix.length=x+S-B,n.spotLightMap.length=S,n.numSpotLightShadowsWithMaps=B,n.numLightProbes=I,F.sunLength=u,F.directionalLength=m,F.pointLength=f,F.spotLength=M,F.rectAreaLength=C,F.hemiLength=T,F.numSunShadows=g,F.numDirectionalShadows=R,F.numPointShadows=A,F.numSpotShadows=x,F.numSpotMaps=S,F.numLightProbes=I,n.version=Ax++)}function l(c,d){let p=0,h=0,u=0,g=0,v=0,m=0,f=d.matrixWorldInverse;for(let M=0,C=c.length;M<C;M++){let T=c[M];if(T.isSunLight){let R=n.sun[p];R.direction.setFromMatrixPosition(T.matrixWorld),R.direction.transformDirection(f),p++}else if(T.isDirectionalLight){let R=n.directional[h];R.direction.setFromMatrixPosition(T.matrixWorld),s.setFromMatrixPosition(T.target.matrixWorld),R.direction.sub(s),R.direction.transformDirection(f),h++}else if(T.isSpotLight){let R=n.spot[g];R.position.setFromMatrixPosition(T.matrixWorld),R.position.applyMatrix4(f),R.direction.setFromMatrixPosition(T.matrixWorld),s.setFromMatrixPosition(T.target.matrixWorld),R.direction.sub(s),R.direction.transformDirection(f),g++}else if(T.isRectAreaLight){let R=n.rectArea[v];R.position.setFromMatrixPosition(T.matrixWorld),R.position.applyMatrix4(f),a.identity(),r.copy(T.matrixWorld),r.premultiply(f),a.extractRotation(r),R.halfWidth.set(T.width*.5,0,0),R.halfHeight.set(0,T.height*.5,0),R.halfWidth.applyMatrix4(a),R.halfHeight.applyMatrix4(a),v++}else if(T.isPointLight){let R=n.point[u];R.position.setFromMatrixPosition(T.matrixWorld),R.position.applyMatrix4(f),u++}else if(T.isHemisphereLight){let R=n.hemi[m];R.direction.setFromMatrixPosition(T.matrixWorld),R.direction.transformDirection(f),m++}}}return{setup:o,setupView:l,state:n}}function bd(i){let t=new Rx(i),e=[],n=[],s=[];function r(p){d.camera=p,e.length=0,n.length=0,s.length=0}function a(p){p.isLightProbeGrid?s.push(p):e.push(p)}function o(p){n.push(p)}function l(){t.setup(e),s.sort((p,h)=>p.priority-h.priority||p.id-h.id)}function c(p){t.setupView(e,p)}let d={lightsArray:e,shadowsArray:n,lightProbeGridArray:s,camera:null,lights:t,transmissionRenderTarget:{},textureUnits:0};return{init:r,state:d,setupLights:l,setupLightsView:c,pushLight:a,pushShadow:o}}function Px(i){let t=new WeakMap;function e(s,r=0){let a=t.get(s),o;return a===void 0?(o=new bd(i),t.set(s,[o])):r>=a.length?(o=new bd(i),a.push(o)):o=a[r],o}function n(){t=new WeakMap}return{get:e,dispose:n}}var Nx=`void main() {
	gl_Position = vec4( position, 1.0 );
}`,Ix=`uniform sampler2D shadow_pass;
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
}`,Lx=[new O(1,0,0),new O(-1,0,0),new O(0,1,0),new O(0,-1,0),new O(0,0,1),new O(0,0,-1)],Dx=[new O(0,-1,0),new O(0,-1,0),new O(0,0,1),new O(0,0,-1),new O(0,-1,0),new O(0,-1,0)],Md=new ye,or=new O,Wl=new O;function Ux(i,t,e){let n=new ci,s=new Gt,r=new Gt,a=new be,o=new ga,l=new xa,c={},d=e.maxTextureSize,p={[mi]:nn,[nn]:mi,[yn]:yn},h=new Un({defines:{VSM_SAMPLES:8},uniforms:{shadow_pass:{value:null},resolution:{value:new Gt},radius:{value:4}},vertexShader:Nx,fragmentShader:Ix}),u=h.clone();u.defines.HORIZONTAL_PASS=1;let g=new pn;g.setAttribute("position",new dn(new Float32Array([-1,-1,.5,3,-1,.5,-1,3,.5]),3));let v=new vn(g,h),m=this;this.enabled=!1,this.autoUpdate=!0,this.needsUpdate=!1,this.type=Qs;let f=this.type;this.render=function(A,x,S){if(m.enabled===!1||m.autoUpdate===!1&&m.needsUpdate===!1||A.length===0)return;this.type===mh&&(Ft("WebGLShadowMap: PCFSoftShadowMap has been removed. Using PCFShadowMap instead."),this.type=Qs);let B=i.getRenderTarget(),I=i.getActiveCubeFace(),F=i.getActiveMipmapLevel(),V=i.state;V.setBlending(Ii),V.buffers.depth.getReversed()===!0?V.buffers.color.setClear(0,0,0,0):V.buffers.color.setClear(1,1,1,1),V.buffers.depth.setTest(!0),V.setScissorTest(!1);let K=f!==this.type;K&&x.traverse(function(N){N.material&&(Array.isArray(N.material)?N.material.forEach(W=>W.needsUpdate=!0):N.material.needsUpdate=!0)});for(let N=0,W=A.length;N<W;N++){let j=A[N],q=j.shadow;if(q===void 0){Ft("WebGLShadowMap:",j,"has no shadow.");continue}if(q.autoUpdate===!1&&q.needsUpdate===!1)continue;s.copy(q.mapSize);let st=q.getFrameExtents();s.multiply(st),r.copy(q.mapSize),(s.x>d||s.y>d)&&(s.x>d&&(r.x=Math.floor(d/st.x),s.x=r.x*st.x,q.mapSize.x=r.x),s.y>d&&(r.y=Math.floor(d/st.y),s.y=r.y*st.y,q.mapSize.y=r.y));let Y=i.state.buffers.depth.getReversed();if(q.camera._reversedDepth=Y,q.map===null||K===!0){if(q.map!==null&&(q.map.depthTexture!==null&&(q.map.depthTexture.dispose(),q.map.depthTexture=null),q.map.dispose()),this.type===hs){if(j.isPointLight){Ft("WebGLShadowMap: VSM shadow maps are not supported for PointLights. Use PCF or BasicShadowMap instead.");continue}q.map=new fn(s.x,s.y,{format:gi,type:Rn,minFilter:en,magFilter:en,generateMipmaps:!1}),q.map.texture.name=j.name+".shadowMap",q.map.depthTexture=new $n(s.x,s.y,Cn),q.map.depthTexture.name=j.name+".shadowMapDepth",q.map.depthTexture.format=Zn,q.map.depthTexture.compareFunction=null,q.map.depthTexture.minFilter=Be,q.map.depthTexture.magFilter=Be}else j.isPointLight?(q.map=new cr(s.x),q.map.depthTexture=new Gs(s.x,An)):(q.map=new fn(s.x,s.y),q.map.depthTexture=new $n(s.x,s.y,An)),q.map.depthTexture.name=j.name+".shadowMap",q.map.depthTexture.format=Zn,this.type===Qs?(q.map.depthTexture.compareFunction=Y?Nl:Pl,q.map.depthTexture.minFilter=en,q.map.depthTexture.magFilter=en):(q.map.depthTexture.compareFunction=null,q.map.depthTexture.minFilter=Be,q.map.depthTexture.magFilter=Be);q.camera.updateProjectionMatrix()}q.map.isWebGLCubeRenderTarget!==!0&&(q.map.width!==s.x||q.map.height!==s.y)&&q.map.setSize(s.x,s.y);let nt=q.map.isWebGLCubeRenderTarget?6:q.getViewportCount();j.isPointLight!==!0&&q.updateMatrices(j,S);let it=(q.camera.layers.mask&4294967294)!==0?q.camera.layers:S.layers;for(let wt=0;wt<nt;wt++){let kt=q.getCamera(wt);if(j.isPointLight){let $=q.camera,xt=q.matrix,vt=j.distance||$.far;vt!==$.far&&($.far=vt,$.updateProjectionMatrix()),or.setFromMatrixPosition(j.matrixWorld),$.position.copy(or),Wl.copy($.position),Wl.add(Lx[wt]),$.up.copy(Dx[wt]),$.lookAt(Wl),$.updateMatrixWorld(),xt.makeTranslation(-or.x,-or.y,-or.z),Md.multiplyMatrices($.projectionMatrix,$.matrixWorldInverse),q._frustum.setFromProjectionMatrix(Md,$.coordinateSystem,$.reversedDepth)}if(q.map.isWebGLCubeRenderTarget)i.setRenderTarget(q.map,wt),i.clear();else{wt===0&&(i.setRenderTarget(q.map),i.clear());let $=q.getViewport(wt);a.set(r.x*$.x,r.y*$.y,r.x*$.z,r.y*$.w),V.viewport(a)}n=q.getFrustum(wt),T(x,S,kt,j,it,this.type)}q.isPointLightShadow!==!0&&this.type===hs&&M(q,S),q.needsUpdate=!1}f=this.type,m.needsUpdate=!1,i.setRenderTarget(B,I,F)};function M(A,x){let S=t.update(v);h.defines.VSM_SAMPLES!==A.blurSamples&&(h.defines.VSM_SAMPLES=A.blurSamples,u.defines.VSM_SAMPLES=A.blurSamples,h.needsUpdate=!0,u.needsUpdate=!0),A.mapPass===null?A.mapPass=new fn(s.x,s.y,{format:gi,type:Rn}):(A.mapPass.width!==A.map.width||A.mapPass.height!==A.map.height)&&A.mapPass.setSize(A.map.width,A.map.height),h.uniforms.shadow_pass.value=A.map.depthTexture,h.uniforms.resolution.value.set(A.map.width,A.map.height),h.uniforms.radius.value=A.radius,i.setRenderTarget(A.mapPass),i.clear(),i.renderBufferDirect(x,null,S,h,v,null),u.uniforms.shadow_pass.value=A.mapPass.texture,u.uniforms.resolution.value.set(A.map.width,A.map.height),u.uniforms.radius.value=A.radius,i.setRenderTarget(A.map),i.clear(),i.renderBufferDirect(x,null,S,u,v,null)}function C(A,x,S,B){let I=null,F=S.isPointLight===!0?A.customDistanceMaterial:A.customDepthMaterial;if(F!==void 0)I=F;else if(I=S.isPointLight===!0?l:o,i.localClippingEnabled&&x.clipShadows===!0&&Array.isArray(x.clippingPlanes)&&x.clippingPlanes.length!==0||x.displacementMap&&x.displacementScale!==0||x.alphaMap&&x.alphaTest>0||x.map&&x.alphaTest>0||x.alphaToCoverage===!0){let V=I.uuid,K=x.uuid,N=c[V];N===void 0&&(N={},c[V]=N);let W=N[K];W===void 0&&(W=I.clone(),N[K]=W,x.addEventListener("dispose",R)),I=W}if(I.visible=x.visible,I.wireframe=x.wireframe,B===hs?I.side=x.shadowSide!==null?x.shadowSide:x.side:I.side=x.shadowSide!==null?x.shadowSide:p[x.side],I.alphaMap=x.alphaMap,I.alphaTest=x.alphaToCoverage===!0?.5:x.alphaTest,I.map=x.map,I.clipShadows=x.clipShadows,I.clippingPlanes=x.clippingPlanes,I.clipIntersection=x.clipIntersection,I.displacementMap=x.displacementMap,I.displacementScale=x.displacementScale,I.displacementBias=x.displacementBias,I.wireframeLinewidth=x.wireframeLinewidth,I.linewidth=x.linewidth,S.isPointLight===!0&&I.isMeshDistanceMaterial===!0){let V=i.properties.get(I);V.light=S}return I}function T(A,x,S,B,I,F){if(A.visible===!1)return;if(A.layers.test(I)&&(A.isMesh||A.isLine||A.isPoints)&&(A.castShadow||A.receiveShadow&&F===hs)&&(!A.frustumCulled||A.intersectsFrustum(n))){A.modelViewMatrix.multiplyMatrices(S.matrixWorldInverse,A.matrixWorld);let N=t.update(A),W=A.material;if(Array.isArray(W)){let j=N.groups;for(let q=0,st=j.length;q<st;q++){let Y=j[q],nt=W[Y.materialIndex];if(nt&&nt.visible){let it=C(A,nt,B,F);A.onBeforeShadow(i,A,x,S,N,it,Y),i.renderBufferDirect(S,null,N,it,A,Y),A.onAfterShadow(i,A,x,S,N,it,Y)}}}else if(W.visible){let j=C(A,W,B,F);A.onBeforeShadow(i,A,x,S,N,j,null),i.renderBufferDirect(S,null,N,j,A,null),A.onAfterShadow(i,A,x,S,N,j,null)}}let K=A.children;for(let N=0,W=K.length;N<W;N++)T(K[N],x,S,B,I,F)}function R(A){A.target.removeEventListener("dispose",R);for(let S in c){let B=c[S],I=A.target.uuid;I in B&&(B[I].dispose(),delete B[I])}}}function Fx(i,t){function e(){let P=!1,tt=new be,Z=null,ft=new be(0,0,0,0);return{setMask:function(ct){Z!==ct&&!P&&(i.colorMask(ct,ct,ct,ct),Z=ct)},setLocked:function(ct){P=ct},setClear:function(ct,dt,Nt,Kt,lt){lt===!0&&(ct*=Kt,dt*=Kt,Nt*=Kt),tt.set(ct,dt,Nt,Kt),ft.equals(tt)===!1&&(i.clearColor(ct,dt,Nt,Kt),ft.copy(tt))},reset:function(){P=!1,Z=null,ft.set(-1,0,0,0)}}}function n(){let P=!1,tt=!1,Z=null,ft=null,ct=null;return{setReversed:function(dt){if(tt!==dt){let Nt=t.get("EXT_clip_control");dt?Nt.clipControlEXT(Nt.LOWER_LEFT_EXT,Nt.ZERO_TO_ONE_EXT):Nt.clipControlEXT(Nt.LOWER_LEFT_EXT,Nt.NEGATIVE_ONE_TO_ONE_EXT),tt=dt;let Kt=ct;ct=null,this.setClear(Kt)}},getReversed:function(){return tt},setTest:function(dt){dt?yt(i.DEPTH_TEST):Xt(i.DEPTH_TEST)},setMask:function(dt){Z!==dt&&!P&&(i.depthMask(dt),Z=dt)},setFunc:function(dt){if(tt&&(dt=Kh[dt]),ft!==dt){switch(dt){case Jr:i.depthFunc(i.NEVER);break;case $r:i.depthFunc(i.ALWAYS);break;case jr:i.depthFunc(i.LESS);break;case ts:i.depthFunc(i.LEQUAL);break;case Qr:i.depthFunc(i.EQUAL);break;case ta:i.depthFunc(i.GEQUAL);break;case ea:i.depthFunc(i.GREATER);break;case na:i.depthFunc(i.NOTEQUAL);break;default:i.depthFunc(i.LEQUAL)}ft=dt}},setLocked:function(dt){P=dt},setClear:function(dt){ct!==dt&&(ct=dt,tt&&(dt=1-dt),i.clearDepth(dt))},reset:function(){P=!1,Z=null,ft=null,ct=null,tt=!1}}}function s(){let P=!1,tt=null,Z=null,ft=null,ct=null,dt=null,Nt=null,Kt=null,lt=null;return{setTest:function(Dt){P||(Dt?yt(i.STENCIL_TEST):Xt(i.STENCIL_TEST))},setMask:function(Dt){tt!==Dt&&!P&&(i.stencilMask(Dt),tt=Dt)},setFunc:function(Dt,Zt,bt){(Z!==Dt||ft!==Zt||ct!==bt)&&(i.stencilFunc(Dt,Zt,bt),Z=Dt,ft=Zt,ct=bt)},setOp:function(Dt,Zt,bt){(dt!==Dt||Nt!==Zt||Kt!==bt)&&(i.stencilOp(Dt,Zt,bt),dt=Dt,Nt=Zt,Kt=bt)},setLocked:function(Dt){P=Dt},setClear:function(Dt){lt!==Dt&&(i.clearStencil(Dt),lt=Dt)},reset:function(){P=!1,tt=null,Z=null,ft=null,ct=null,dt=null,Nt=null,Kt=null,lt=null}}}let r=new e,a=new n,o=new s,l={},c=new WeakMap,d={},p={},h={},u=new WeakMap,g=[],v=null,m=!1,f=null,M=null,C=null,T=null,R=null,A=null,x=null,S=new Ht(0,0,0),B=0,I=!1,F=null,V=null,K=null,N=null,W=null,j=i.getParameter(i.MAX_COMBINED_TEXTURE_IMAGE_UNITS),q=!1,st=0,Y=i.getParameter(i.VERSION);Y.indexOf("WebGL")!==-1?(st=parseFloat(/^WebGL (\d)/.exec(Y)[1]),q=st>=1):Y.indexOf("OpenGL ES")!==-1&&(st=parseFloat(/^OpenGL ES (\d)/.exec(Y)[1]),q=st>=2);let nt=null,it={},wt=i.getParameter(i.SCISSOR_BOX),kt=i.getParameter(i.VIEWPORT),$=new be().fromArray(wt),xt=new be().fromArray(kt);function vt(P,tt,Z,ft){let ct=new Uint8Array(4),dt=i.createTexture();i.bindTexture(P,dt),i.texParameteri(P,i.TEXTURE_MIN_FILTER,i.NEAREST),i.texParameteri(P,i.TEXTURE_MAG_FILTER,i.NEAREST);for(let Nt=0;Nt<Z;Nt++)P===i.TEXTURE_3D||P===i.TEXTURE_2D_ARRAY?i.texImage3D(tt,0,i.RGBA,1,1,ft,0,i.RGBA,i.UNSIGNED_BYTE,ct):i.texImage2D(tt+Nt,0,i.RGBA,1,1,0,i.RGBA,i.UNSIGNED_BYTE,ct);return dt}let Et={};Et[i.TEXTURE_2D]=vt(i.TEXTURE_2D,i.TEXTURE_2D,1),Et[i.TEXTURE_CUBE_MAP]=vt(i.TEXTURE_CUBE_MAP,i.TEXTURE_CUBE_MAP_POSITIVE_X,6),Et[i.TEXTURE_2D_ARRAY]=vt(i.TEXTURE_2D_ARRAY,i.TEXTURE_2D_ARRAY,1,1),Et[i.TEXTURE_3D]=vt(i.TEXTURE_3D,i.TEXTURE_3D,1,1),r.setClear(0,0,0,1),a.setClear(1),o.setClear(0),yt(i.DEPTH_TEST),a.setFunc(ts),Pe(!1),_e(ll),yt(i.CULL_FACE),Te(Ii);function yt(P){d[P]!==!0&&(i.enable(P),d[P]=!0)}function Xt(P){d[P]!==!1&&(i.disable(P),d[P]=!1)}function we(P,tt){return h[P]!==tt?(i.bindFramebuffer(P,tt),h[P]=tt,P===i.DRAW_FRAMEBUFFER&&(h[i.FRAMEBUFFER]=tt),P===i.FRAMEBUFFER&&(h[i.DRAW_FRAMEBUFFER]=tt),!0):!1}function Ot(P,tt){let Z=g,ft=!1;if(P){Z=u.get(tt),Z===void 0&&(Z=[],u.set(tt,Z));let ct=P.textures;if(Z.length!==ct.length||Z[0]!==i.COLOR_ATTACHMENT0){for(let dt=0,Nt=ct.length;dt<Nt;dt++)Z[dt]=i.COLOR_ATTACHMENT0+dt;Z.length=ct.length,ft=!0}}else Z[0]!==i.BACK&&(Z[0]=i.BACK,ft=!0);ft&&i.drawBuffers(Z)}function ae(P){return v!==P?(i.useProgram(P),v=P,!0):!1}let oe={[Li]:i.FUNC_ADD,[xh]:i.FUNC_SUBTRACT,[_h]:i.FUNC_REVERSE_SUBTRACT};oe[vh]=i.MIN,oe[yh]=i.MAX;let Yt={[bh]:i.ZERO,[Mh]:i.ONE,[Sh]:i.SRC_COLOR,[ul]:i.SRC_ALPHA,[Rh]:i.SRC_ALPHA_SATURATE,[Ah]:i.DST_COLOR,[Th]:i.DST_ALPHA,[wh]:i.ONE_MINUS_SRC_COLOR,[fl]:i.ONE_MINUS_SRC_ALPHA,[Ch]:i.ONE_MINUS_DST_COLOR,[Eh]:i.ONE_MINUS_DST_ALPHA,[Ph]:i.CONSTANT_COLOR,[Nh]:i.ONE_MINUS_CONSTANT_COLOR,[Ih]:i.CONSTANT_ALPHA,[Lh]:i.ONE_MINUS_CONSTANT_ALPHA};function Te(P,tt,Z,ft,ct,dt,Nt,Kt,lt,Dt){if(P===Ii){m===!0&&(Xt(i.BLEND),m=!1);return}if(m===!1&&(yt(i.BLEND),m=!0),P!==gh){if(P!==f||Dt!==I){if((M!==Li||R!==Li)&&(i.blendEquation(i.FUNC_ADD),M=Li,R=Li),Dt)switch(P){case ds:i.blendFuncSeparate(i.ONE,i.ONE_MINUS_SRC_ALPHA,i.ONE,i.ONE_MINUS_SRC_ALPHA);break;case cl:i.blendFunc(i.ONE,i.ONE);break;case hl:i.blendFuncSeparate(i.ZERO,i.ONE_MINUS_SRC_COLOR,i.ZERO,i.ONE);break;case dl:i.blendFuncSeparate(i.DST_COLOR,i.ONE_MINUS_SRC_ALPHA,i.ZERO,i.ONE);break;default:zt("WebGLState: Invalid blending: ",P);break}else switch(P){case ds:i.blendFuncSeparate(i.SRC_ALPHA,i.ONE_MINUS_SRC_ALPHA,i.ONE,i.ONE_MINUS_SRC_ALPHA);break;case cl:i.blendFuncSeparate(i.SRC_ALPHA,i.ONE,i.ONE,i.ONE);break;case hl:zt("WebGLState: SubtractiveBlending requires material.premultipliedAlpha = true");break;case dl:zt("WebGLState: MultiplyBlending requires material.premultipliedAlpha = true");break;default:zt("WebGLState: Invalid blending: ",P);break}C=null,T=null,A=null,x=null,S.set(0,0,0),B=0,f=P,I=Dt}return}ct=ct||tt,dt=dt||Z,Nt=Nt||ft,(tt!==M||ct!==R)&&(i.blendEquationSeparate(oe[tt],oe[ct]),M=tt,R=ct),(Z!==C||ft!==T||dt!==A||Nt!==x)&&(i.blendFuncSeparate(Yt[Z],Yt[ft],Yt[dt],Yt[Nt]),C=Z,T=ft,A=dt,x=Nt),(Kt.equals(S)===!1||lt!==B)&&(i.blendColor(Kt.r,Kt.g,Kt.b,lt),S.copy(Kt),B=lt),f=P,I=!1}function xe(P,tt){P.side===yn?Xt(i.CULL_FACE):yt(i.CULL_FACE);let Z=P.side===nn;tt&&(Z=!Z),Pe(Z),P.blending===ds&&P.transparent===!1?Te(Ii):Te(P.blending,P.blendEquation,P.blendSrc,P.blendDst,P.blendEquationAlpha,P.blendSrcAlpha,P.blendDstAlpha,P.blendColor,P.blendAlpha,P.premultipliedAlpha),a.setFunc(P.depthFunc),a.setTest(P.depthTest),a.setMask(P.depthWrite),r.setMask(P.colorWrite);let ft=P.stencilWrite;o.setTest(ft),ft&&(o.setMask(P.stencilWriteMask),o.setFunc(P.stencilFunc,P.stencilRef,P.stencilFuncMask),o.setOp(P.stencilFail,P.stencilZFail,P.stencilZPass)),Ee(P.polygonOffset,P.polygonOffsetFactor,P.polygonOffsetUnits),P.alphaToCoverage===!0?yt(i.SAMPLE_ALPHA_TO_COVERAGE):Xt(i.SAMPLE_ALPHA_TO_COVERAGE)}function Pe(P){F!==P&&(P?i.frontFace(i.CW):i.frontFace(i.CCW),F=P)}function _e(P){P!==fh?(yt(i.CULL_FACE),P!==V&&(P===ll?i.cullFace(i.BACK):P===ph?i.cullFace(i.FRONT):i.cullFace(i.FRONT_AND_BACK))):Xt(i.CULL_FACE),V=P}function ln(P){P!==K&&(q&&i.lineWidth(P),K=P)}function Ee(P,tt,Z){P?(yt(i.POLYGON_OFFSET_FILL),(N!==tt||W!==Z)&&(N=tt,W=Z,a.getReversed()&&(tt=-tt,Z=-Z),i.polygonOffset(tt,Z))):Xt(i.POLYGON_OFFSET_FILL)}function Ke(P){P?yt(i.SCISSOR_TEST):Xt(i.SCISSOR_TEST)}function ot(P){P===void 0&&(P=i.TEXTURE0+j-1),nt!==P&&(i.activeTexture(P),nt=P)}function $t(P,tt,Z){Z===void 0&&(nt===null?Z=i.TEXTURE0+j-1:Z=nt);let ft=it[Z];ft===void 0&&(ft={type:void 0,texture:void 0},it[Z]=ft),(ft.type!==P||ft.texture!==tt)&&(nt!==Z&&(i.activeTexture(Z),nt=Z),i.bindTexture(P,tt||Et[P]),ft.type=P,ft.texture=tt)}function D(){let P=it[nt];P!==void 0&&P.type!==void 0&&(i.bindTexture(P.type,null),P.type=void 0,P.texture=void 0)}function Ne(){try{i.compressedTexImage2D(...arguments)}catch(P){zt("WebGLState:",P)}}function de(){try{i.compressedTexImage3D(...arguments)}catch(P){zt("WebGLState:",P)}}function me(){try{i.texSubImage2D(...arguments)}catch(P){zt("WebGLState:",P)}}function _t(){try{i.texSubImage3D(...arguments)}catch(P){zt("WebGLState:",P)}}function Me(){try{i.compressedTexSubImage2D(...arguments)}catch(P){zt("WebGLState:",P)}}function Lt(){try{i.compressedTexSubImage3D(...arguments)}catch(P){zt("WebGLState:",P)}}function Bt(){try{i.texStorage2D(...arguments)}catch(P){zt("WebGLState:",P)}}function w(){try{i.texStorage3D(...arguments)}catch(P){zt("WebGLState:",P)}}function _(){try{i.texImage2D(...arguments)}catch(P){zt("WebGLState:",P)}}function z(){try{i.texImage3D(...arguments)}catch(P){zt("WebGLState:",P)}}function at(P){return p[P]!==void 0?p[P]:i.getParameter(P)}function et(P,tt){p[P]!==tt&&(i.pixelStorei(P,tt),p[P]=tt)}function ht(P){$.equals(P)===!1&&(i.scissor(P.x,P.y,P.z,P.w),$.copy(P))}function mt(P){xt.equals(P)===!1&&(i.viewport(P.x,P.y,P.z,P.w),xt.copy(P))}function J(P,tt){let Z=c.get(tt);Z===void 0&&(Z=new WeakMap,c.set(tt,Z));let ft=Z.get(P);ft===void 0&&(ft=i.getUniformBlockIndex(tt,P.name),i.uniformBlockBinding(tt,ft,ft),Z.set(P,ft))}function Q(P,tt,Z){let ct=c.get(tt).get(P);l[ct]!==Z&&(i.bindBufferBase(i.UNIFORM_BUFFER,ct,Z),l[ct]=Z)}function ut(){i.disable(i.BLEND),i.disable(i.CULL_FACE),i.disable(i.DEPTH_TEST),i.disable(i.POLYGON_OFFSET_FILL),i.disable(i.SCISSOR_TEST),i.disable(i.STENCIL_TEST),i.disable(i.SAMPLE_ALPHA_TO_COVERAGE),i.blendEquation(i.FUNC_ADD),i.blendFunc(i.ONE,i.ZERO),i.blendFuncSeparate(i.ONE,i.ZERO,i.ONE,i.ZERO),i.blendColor(0,0,0,0),i.colorMask(!0,!0,!0,!0),i.clearColor(0,0,0,0),i.depthMask(!0),i.depthFunc(i.LESS),a.setReversed(!1),i.clearDepth(1),i.stencilMask(4294967295),i.stencilFunc(i.ALWAYS,0,4294967295),i.stencilOp(i.KEEP,i.KEEP,i.KEEP),i.clearStencil(0),i.cullFace(i.BACK),i.frontFace(i.CCW),i.polygonOffset(0,0),i.activeTexture(i.TEXTURE0),i.bindFramebuffer(i.FRAMEBUFFER,null),i.bindFramebuffer(i.DRAW_FRAMEBUFFER,null),i.bindFramebuffer(i.READ_FRAMEBUFFER,null),i.useProgram(null),i.lineWidth(1),i.scissor(0,0,i.canvas.width,i.canvas.height),i.viewport(0,0,i.canvas.width,i.canvas.height),i.pixelStorei(i.PACK_ALIGNMENT,4),i.pixelStorei(i.UNPACK_ALIGNMENT,4),i.pixelStorei(i.UNPACK_FLIP_Y_WEBGL,!1),i.pixelStorei(i.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),i.pixelStorei(i.UNPACK_COLORSPACE_CONVERSION_WEBGL,i.BROWSER_DEFAULT_WEBGL),i.pixelStorei(i.PACK_ROW_LENGTH,0),i.pixelStorei(i.PACK_SKIP_PIXELS,0),i.pixelStorei(i.PACK_SKIP_ROWS,0),i.pixelStorei(i.UNPACK_ROW_LENGTH,0),i.pixelStorei(i.UNPACK_IMAGE_HEIGHT,0),i.pixelStorei(i.UNPACK_SKIP_PIXELS,0),i.pixelStorei(i.UNPACK_SKIP_ROWS,0),i.pixelStorei(i.UNPACK_SKIP_IMAGES,0),d={},p={},nt=null,it={},h={},l={},u=new WeakMap,g=[],v=null,m=!1,f=null,M=null,C=null,T=null,R=null,A=null,x=null,S=new Ht(0,0,0),B=0,I=!1,F=null,V=null,K=null,N=null,W=null,$.set(0,0,i.canvas.width,i.canvas.height),xt.set(0,0,i.canvas.width,i.canvas.height),r.reset(),a.reset(),o.reset()}return{buffers:{color:r,depth:a,stencil:o},enable:yt,disable:Xt,bindFramebuffer:we,drawBuffers:Ot,useProgram:ae,setBlending:Te,setMaterial:xe,setFlipSided:Pe,setCullFace:_e,setLineWidth:ln,setPolygonOffset:Ee,setScissorTest:Ke,activeTexture:ot,bindTexture:$t,unbindTexture:D,compressedTexImage2D:Ne,compressedTexImage3D:de,texImage2D:_,texImage3D:z,pixelStorei:et,getParameter:at,updateUBOMapping:J,uniformBlockBinding:Q,texStorage2D:Bt,texStorage3D:w,texSubImage2D:me,texSubImage3D:_t,compressedTexSubImage2D:Me,compressedTexSubImage3D:Lt,scissor:ht,viewport:mt,reset:ut}}function Ox(i,t,e,n,s,r,a){let o=t.has("WEBGL_multisampled_render_to_texture")?t.get("WEBGL_multisampled_render_to_texture"):null,l=typeof navigator>"u"?!1:/OculusBrowser/g.test(navigator.userAgent),c=new Gt,d=new WeakMap,p=new Set,h,u=new WeakMap,g=new Set,v=new FinalizationRegistry(w=>g.delete(w)),m=!1;try{m=typeof OffscreenCanvas<"u"&&new OffscreenCanvas(1,1).getContext("2d")!==null}catch{}function f(w,_){return m?new OffscreenCanvas(w,_):Ds("canvas")}function M(w,_,z){let at=1,et=Bt(w);if((et.width>z||et.height>z)&&(at=z/Math.max(et.width,et.height)),at<1)if(typeof HTMLImageElement<"u"&&w instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&w instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&w instanceof ImageBitmap||typeof VideoFrame<"u"&&w instanceof VideoFrame){let ht=Math.floor(at*et.width),mt=Math.floor(at*et.height);h===void 0&&(h=f(ht,mt));let J=_?f(ht,mt):h;return J.width=ht,J.height=mt,J.getContext("2d").drawImage(w,0,0,ht,mt),Ft("WebGLRenderer: Texture has been resized from ("+et.width+"x"+et.height+") to ("+ht+"x"+mt+")."),J}else return"data"in w&&Ft("WebGLRenderer: Image in DataTexture is too big ("+et.width+"x"+et.height+")."),w;return w}function C(w){return w.generateMipmaps}function T(w){i.generateMipmap(w)}function R(w){return w.isWebGLCubeRenderTarget?i.TEXTURE_CUBE_MAP:w.isWebGL3DRenderTarget?i.TEXTURE_3D:w.isWebGLArrayRenderTarget||w.isCompressedArrayTexture?i.TEXTURE_2D_ARRAY:i.TEXTURE_2D}function A(w,_,z,at,et,ht=!1){if(w!==null){if(i[w]!==void 0)return i[w];Ft("WebGLRenderer: Attempt to use non-existing WebGL internal format '"+w+"'")}let mt;at&&(mt=t.get("EXT_texture_norm16"),mt||Ft("WebGLRenderer: Unable to use normalized textures without EXT_texture_norm16 extension"));let J=_;if(_===i.RED&&(z===i.FLOAT&&(J=i.R32F),z===i.HALF_FLOAT&&(J=i.R16F),z===i.UNSIGNED_BYTE&&(J=i.R8),z===i.UNSIGNED_SHORT&&mt&&(J=mt.R16_EXT),z===i.SHORT&&mt&&(J=mt.R16_SNORM_EXT)),_===i.RED_INTEGER&&(z===i.UNSIGNED_BYTE&&(J=i.R8UI),z===i.UNSIGNED_SHORT&&(J=i.R16UI),z===i.UNSIGNED_INT&&(J=i.R32UI),z===i.BYTE&&(J=i.R8I),z===i.SHORT&&(J=i.R16I),z===i.INT&&(J=i.R32I)),_===i.RG&&(z===i.FLOAT&&(J=i.RG32F),z===i.HALF_FLOAT&&(J=i.RG16F),z===i.UNSIGNED_BYTE&&(J=i.RG8),z===i.UNSIGNED_SHORT&&mt&&(J=mt.RG16_EXT),z===i.SHORT&&mt&&(J=mt.RG16_SNORM_EXT)),_===i.RG_INTEGER&&(z===i.UNSIGNED_BYTE&&(J=i.RG8UI),z===i.UNSIGNED_SHORT&&(J=i.RG16UI),z===i.UNSIGNED_INT&&(J=i.RG32UI),z===i.BYTE&&(J=i.RG8I),z===i.SHORT&&(J=i.RG16I),z===i.INT&&(J=i.RG32I)),_===i.RGB_INTEGER&&(z===i.UNSIGNED_BYTE&&(J=i.RGB8UI),z===i.UNSIGNED_SHORT&&(J=i.RGB16UI),z===i.UNSIGNED_INT&&(J=i.RGB32UI),z===i.BYTE&&(J=i.RGB8I),z===i.SHORT&&(J=i.RGB16I),z===i.INT&&(J=i.RGB32I)),_===i.RGBA_INTEGER&&(z===i.UNSIGNED_BYTE&&(J=i.RGBA8UI),z===i.UNSIGNED_SHORT&&(J=i.RGBA16UI),z===i.UNSIGNED_INT&&(J=i.RGBA32UI),z===i.BYTE&&(J=i.RGBA8I),z===i.SHORT&&(J=i.RGBA16I),z===i.INT&&(J=i.RGBA32I)),_===i.RGB&&(z===i.UNSIGNED_SHORT&&mt&&(J=mt.RGB16_EXT),z===i.SHORT&&mt&&(J=mt.RGB16_SNORM_EXT),z===i.UNSIGNED_INT_5_9_9_9_REV&&(J=i.RGB9_E5),z===i.UNSIGNED_INT_10F_11F_11F_REV&&(J=i.R11F_G11F_B10F)),_===i.RGBA){let Q=ht?Ls:ne.getTransfer(et);z===i.FLOAT&&(J=i.RGBA32F),z===i.HALF_FLOAT&&(J=i.RGBA16F),z===i.UNSIGNED_BYTE&&(J=Q===he?i.SRGB8_ALPHA8:i.RGBA8),z===i.UNSIGNED_SHORT&&mt&&(J=mt.RGBA16_EXT),z===i.SHORT&&mt&&(J=mt.RGBA16_SNORM_EXT),z===i.UNSIGNED_SHORT_4_4_4_4&&(J=i.RGBA4),z===i.UNSIGNED_SHORT_5_5_5_1&&(J=i.RGB5_A1)}return(J===i.R16F||J===i.R32F||J===i.RG16F||J===i.RG32F||J===i.RGBA16F||J===i.RGBA32F)&&t.get("EXT_color_buffer_float"),J}function x(w,_){let z;return w?_===null||_===An||_===Ui?z=i.DEPTH24_STENCIL8:_===Cn?z=i.DEPTH32F_STENCIL8:_===fs&&(z=i.DEPTH24_STENCIL8,Ft("DepthTexture: 16 bit depth attachment is not supported with stencil. Using 24-bit attachment.")):_===null||_===An||_===Ui?z=i.DEPTH_COMPONENT24:_===Cn?z=i.DEPTH_COMPONENT32F:_===fs&&(z=i.DEPTH_COMPONENT16),z}function S(w,_){return C(w)===!0||w.isFramebufferTexture&&w.minFilter!==Be&&w.minFilter!==en?Math.log2(Math.max(_.width,_.height))+1:w.mipmaps.length>0?w.mipmaps.length:w.isCompressedTexture&&Array.isArray(w.image)?_.mipmaps.length:1}function B(w){let _=new WeakRef(w);n.get(w).__ref=_,g.add(_),v.register(w,_,_)}function I(w){let _=n.get(w).__ref;_!==void 0&&(g.delete(_),v.unregister(_))}function F(w){K(w.target)}function V(w){N(w.target)}function K(w){w.removeEventListener("dispose",F),I(w),j(w),w.isVideoTexture&&d.delete(w),w.isHTMLTexture&&p.delete(w)}function N(w){w.removeEventListener("dispose",V),I(w),st(w)}function W(){for(let w of g){let _=w.deref();_!==void 0&&(_.isRenderTarget===!0?N(_):K(_))}g.clear(),p.clear()}function j(w){let _=n.get(w);if(_.__webglInit===void 0)return;let z=w.source,at=u.get(z);if(at){let et=at[_.__cacheKey];et.usedTimes--,et.usedTimes===0&&q(w),Object.keys(at).length===0&&u.delete(z)}n.remove(w)}function q(w){let _=n.get(w);i.deleteTexture(_.__webglTexture);let z=w.source,at=u.get(z);delete at[_.__cacheKey],a.memory.textures--}function st(w){let _=n.get(w);_.__depthDisposeCallback&&_.__depthDisposeCallback();let z=w.depthTexture;if(z&&z.renderTarget===w&&K(z),w.isWebGLCubeRenderTarget)for(let et=0;et<6;et++){if(Array.isArray(_.__webglFramebuffer[et]))for(let ht=0;ht<_.__webglFramebuffer[et].length;ht++)i.deleteFramebuffer(_.__webglFramebuffer[et][ht]);else i.deleteFramebuffer(_.__webglFramebuffer[et]);_.__webglDepthbuffer&&i.deleteRenderbuffer(_.__webglDepthbuffer[et])}else{if(Array.isArray(_.__webglFramebuffer))for(let et=0;et<_.__webglFramebuffer.length;et++)i.deleteFramebuffer(_.__webglFramebuffer[et]);else i.deleteFramebuffer(_.__webglFramebuffer);if(_.__webglDepthbuffer&&i.deleteRenderbuffer(_.__webglDepthbuffer),_.__webglMultisampledFramebuffer&&i.deleteFramebuffer(_.__webglMultisampledFramebuffer),_.__webglColorRenderbuffer)for(let et=0;et<_.__webglColorRenderbuffer.length;et++)_.__webglColorRenderbuffer[et]&&i.deleteRenderbuffer(_.__webglColorRenderbuffer[et]);_.__webglDepthRenderbuffer&&i.deleteRenderbuffer(_.__webglDepthRenderbuffer)}let at=w.textures;for(let et=0,ht=at.length;et<ht;et++){let mt=n.get(at[et]);mt.__webglTexture&&(i.deleteTexture(mt.__webglTexture),a.memory.textures--),n.remove(at[et])}n.remove(w)}let Y=0;function nt(){Y=0}function it(){return Y}function wt(w){Y=w}function kt(){let w=Y;return w>=s.maxTextures&&Ft("WebGLTextures: Trying to use "+(w+1)+" texture units while this GPU supports only "+s.maxTextures),Y+=1,w}function $(w){let _=[];return _.push(w.wrapS),_.push(w.wrapT),_.push(w.wrapR||0),_.push(w.magFilter),_.push(w.minFilter),_.push(w.anisotropy),_.push(w.internalFormat),_.push(w.format),_.push(w.type),_.push(w.generateMipmaps),_.push(w.mipmapsAutoUpdate),_.push(w.premultiplyAlpha),_.push(w.flipY),_.push(w.unpackAlignment),_.push(w.colorSpace),_.join()}function xt(w,_){let z=n.get(w);if(w.isVideoTexture&&Me(w),w.isRenderTargetTexture===!1&&w.isExternalTexture!==!0&&w.version>0&&z.__version!==w.version){let at=w.image;if(at===null)Ft("WebGLRenderer: Texture marked for update but no image data found.");else if(at.complete===!1)Ft("WebGLRenderer: Texture marked for update but image is incomplete");else{xe(z,w,_);return}}else w.isExternalTexture&&(z.__webglTexture=w.sourceTexture?w.sourceTexture:null);e.bindTexture(i.TEXTURE_2D,z.__webglTexture,i.TEXTURE0+_)}function vt(w,_){let z=n.get(w);if(w.isRenderTargetTexture===!1&&w.version>0&&z.__version!==w.version){xe(z,w,_);return}else w.isExternalTexture&&(z.__webglTexture=w.sourceTexture?w.sourceTexture:null);e.bindTexture(i.TEXTURE_2D_ARRAY,z.__webglTexture,i.TEXTURE0+_)}function Et(w,_){let z=n.get(w);if(w.isRenderTargetTexture===!1&&w.version>0&&z.__version!==w.version){xe(z,w,_);return}e.bindTexture(i.TEXTURE_3D,z.__webglTexture,i.TEXTURE0+_)}function yt(w,_){let z=n.get(w);if(w.version>0&&z.__version!==w.version){Pe(z,w,_);return}e.bindTexture(i.TEXTURE_CUBE_MAP,z.__webglTexture,i.TEXTURE0+_)}let Xt={[ia]:i.REPEAT,[Ln]:i.CLAMP_TO_EDGE,[sa]:i.MIRRORED_REPEAT},we={[Be]:i.NEAREST,[Fh]:i.NEAREST_MIPMAP_NEAREST,[tr]:i.NEAREST_MIPMAP_LINEAR,[en]:i.LINEAR,[Ia]:i.LINEAR_MIPMAP_NEAREST,[jn]:i.LINEAR_MIPMAP_LINEAR},Ot={[zh]:i.NEVER,[Il]:i.ALWAYS,[Gh]:i.LESS,[Pl]:i.LEQUAL,[Vh]:i.EQUAL,[Nl]:i.GEQUAL,[Hh]:i.GREATER,[Wh]:i.NOTEQUAL};function ae(w,_){if(_.type===Cn&&t.has("OES_texture_float_linear")===!1&&(_.magFilter===en||_.magFilter===Ia||_.magFilter===tr||_.magFilter===jn||_.minFilter===en||_.minFilter===Ia||_.minFilter===tr||_.minFilter===jn)&&Ft("WebGLRenderer: Unable to use linear filtering with floating point textures. OES_texture_float_linear not supported on this device."),i.texParameteri(w,i.TEXTURE_WRAP_S,Xt[_.wrapS]),i.texParameteri(w,i.TEXTURE_WRAP_T,Xt[_.wrapT]),(w===i.TEXTURE_3D||w===i.TEXTURE_2D_ARRAY)&&i.texParameteri(w,i.TEXTURE_WRAP_R,Xt[_.wrapR]),i.texParameteri(w,i.TEXTURE_MAG_FILTER,we[_.magFilter]),i.texParameteri(w,i.TEXTURE_MIN_FILTER,we[_.minFilter]),_.compareFunction&&(i.texParameteri(w,i.TEXTURE_COMPARE_MODE,i.COMPARE_REF_TO_TEXTURE),i.texParameteri(w,i.TEXTURE_COMPARE_FUNC,Ot[_.compareFunction])),t.has("EXT_texture_filter_anisotropic")===!0){if(_.magFilter===Be||_.minFilter!==tr&&_.minFilter!==jn||_.type===Cn&&t.has("OES_texture_float_linear")===!1)return;if(_.anisotropy>1||n.get(_).__currentAnisotropy){let z=t.get("EXT_texture_filter_anisotropic");i.texParameterf(w,z.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(_.anisotropy,s.getMaxAnisotropy())),n.get(_).__currentAnisotropy=_.anisotropy}}}function oe(w,_){let z=!1;w.__webglInit===void 0&&(w.__webglInit=!0,_.addEventListener("dispose",F),B(_));let at=_.source,et=u.get(at);et===void 0&&(et={},u.set(at,et));let ht=$(_);if(ht!==w.__cacheKey){et[ht]===void 0&&(et[ht]={texture:i.createTexture(),usedTimes:0},a.memory.textures++,z=!0),et[ht].usedTimes++;let mt=et[w.__cacheKey];mt!==void 0&&(et[w.__cacheKey].usedTimes--,mt.usedTimes===0&&q(_)),w.__cacheKey=ht,w.__webglTexture=et[ht].texture}return z}function Yt(w,_,z){return Math.floor(Math.floor(w/z)/_)}function Te(w,_,z,at){let ht=w.updateRanges;if(ht.length===0)e.texSubImage2D(i.TEXTURE_2D,0,0,0,_.width,_.height,z,at,_.data);else{ht.sort((P,tt)=>P.start-tt.start);let mt=0;for(let P=1;P<ht.length;P++){let tt=ht[mt],Z=ht[P],ft=tt.start+tt.count,ct=Yt(Z.start,_.width,4),dt=Yt(tt.start,_.width,4);Z.start<=ft+1&&ct===dt&&Yt(Z.start+Z.count-1,_.width,4)===ct?tt.count=Math.max(tt.count,Z.start+Z.count-tt.start):(++mt,ht[mt]=Z)}ht.length=mt+1;let J=e.getParameter(i.UNPACK_ROW_LENGTH),Q=e.getParameter(i.UNPACK_SKIP_PIXELS),ut=e.getParameter(i.UNPACK_SKIP_ROWS);e.pixelStorei(i.UNPACK_ROW_LENGTH,_.width);for(let P=0,tt=ht.length;P<tt;P++){let Z=ht[P],ft=Math.floor(Z.start/4),ct=Math.ceil(Z.count/4),dt=ft%_.width,Nt=Math.floor(ft/_.width),Kt=ct,lt=1;e.pixelStorei(i.UNPACK_SKIP_PIXELS,dt),e.pixelStorei(i.UNPACK_SKIP_ROWS,Nt),e.texSubImage2D(i.TEXTURE_2D,0,dt,Nt,Kt,lt,z,at,_.data)}w.clearUpdateRanges(),e.pixelStorei(i.UNPACK_ROW_LENGTH,J),e.pixelStorei(i.UNPACK_SKIP_PIXELS,Q),e.pixelStorei(i.UNPACK_SKIP_ROWS,ut)}}function xe(w,_,z){let at=i.TEXTURE_2D;(_.isDataArrayTexture||_.isCompressedArrayTexture)&&(at=i.TEXTURE_2D_ARRAY),_.isData3DTexture&&(at=i.TEXTURE_3D);let et=oe(w,_),ht=_.source;e.bindTexture(at,w.__webglTexture,i.TEXTURE0+z);let mt=n.get(ht);if(ht.version!==mt.__version||et===!0){if(e.activeTexture(i.TEXTURE0+z),(typeof ImageBitmap<"u"&&_.image instanceof ImageBitmap)===!1){let lt=ne.getPrimaries(ne.workingColorSpace),Dt=_.colorSpace===ti?null:ne.getPrimaries(_.colorSpace),Zt=_.colorSpace===ti||lt===Dt?i.NONE:i.BROWSER_DEFAULT_WEBGL;e.pixelStorei(i.UNPACK_FLIP_Y_WEBGL,_.flipY),e.pixelStorei(i.UNPACK_PREMULTIPLY_ALPHA_WEBGL,_.premultiplyAlpha),e.pixelStorei(i.UNPACK_COLORSPACE_CONVERSION_WEBGL,Zt)}e.pixelStorei(i.UNPACK_ALIGNMENT,_.unpackAlignment);let Q=M(_.image,!1,s.maxTextureSize);Q=Lt(_,Q);let ut=r.convert(_.format,_.colorSpace),P=r.convert(_.type),tt=A(_.internalFormat,ut,P,_.normalized,_.colorSpace,_.isVideoTexture);ae(at,_);let Z,ft=_.mipmaps,ct=_.isVideoTexture!==!0,dt=mt.__version===void 0||et===!0,Nt=ht.dataReady,Kt=S(_,Q);if(_.isDepthTexture)tt=x(_.format===Qn,_.type),dt&&(ct?e.texStorage2D(i.TEXTURE_2D,1,tt,Q.width,Q.height):e.texImage2D(i.TEXTURE_2D,0,tt,Q.width,Q.height,0,ut,P,null));else if(_.isDataTexture)if(ft.length>0){ct&&dt&&e.texStorage2D(i.TEXTURE_2D,Kt,tt,ft[0].width,ft[0].height);for(let lt=0,Dt=ft.length;lt<Dt;lt++)Z=ft[lt],ct?Nt&&e.texSubImage2D(i.TEXTURE_2D,lt,0,0,Z.width,Z.height,ut,P,Z.data):e.texImage2D(i.TEXTURE_2D,lt,tt,Z.width,Z.height,0,ut,P,Z.data);_.generateMipmaps=!1}else ct?(dt&&e.texStorage2D(i.TEXTURE_2D,Kt,tt,Q.width,Q.height),Nt&&Te(_,Q,ut,P)):e.texImage2D(i.TEXTURE_2D,0,tt,Q.width,Q.height,0,ut,P,Q.data);else if(_.isCompressedTexture)if(_.isCompressedArrayTexture){ct&&dt&&e.texStorage3D(i.TEXTURE_2D_ARRAY,Kt,tt,ft[0].width,ft[0].height,Q.depth);for(let lt=0,Dt=ft.length;lt<Dt;lt++)if(Z=ft[lt],_.format!==Pn)if(ut!==null)if(ct){if(Nt)if(_.layerUpdates.size>0){let Zt=Vl(Z.width,Z.height,_.format,_.type);for(let bt of _.layerUpdates){let ue=Z.data.subarray(bt*Zt/Z.data.BYTES_PER_ELEMENT,(bt+1)*Zt/Z.data.BYTES_PER_ELEMENT);e.compressedTexSubImage3D(i.TEXTURE_2D_ARRAY,lt,0,0,bt,Z.width,Z.height,1,ut,ue)}}else e.compressedTexSubImage3D(i.TEXTURE_2D_ARRAY,lt,0,0,0,Z.width,Z.height,Q.depth,ut,Z.data)}else e.compressedTexImage3D(i.TEXTURE_2D_ARRAY,lt,tt,Z.width,Z.height,Q.depth,0,Z.data,0,0);else Ft("WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()");else ct?Nt&&e.texSubImage3D(i.TEXTURE_2D_ARRAY,lt,0,0,0,Z.width,Z.height,Q.depth,ut,P,Z.data):e.texImage3D(i.TEXTURE_2D_ARRAY,lt,tt,Z.width,Z.height,Q.depth,0,ut,P,Z.data);_.layerUpdates.size>0&&_.clearLayerUpdates()}else{ct&&dt&&e.texStorage2D(i.TEXTURE_2D,Kt,tt,ft[0].width,ft[0].height);for(let lt=0,Dt=ft.length;lt<Dt;lt++)Z=ft[lt],_.format!==Pn?ut!==null?ct?Nt&&e.compressedTexSubImage2D(i.TEXTURE_2D,lt,0,0,Z.width,Z.height,ut,Z.data):e.compressedTexImage2D(i.TEXTURE_2D,lt,tt,Z.width,Z.height,0,Z.data):Ft("WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()"):ct?Nt&&e.texSubImage2D(i.TEXTURE_2D,lt,0,0,Z.width,Z.height,ut,P,Z.data):e.texImage2D(i.TEXTURE_2D,lt,tt,Z.width,Z.height,0,ut,P,Z.data)}else if(_.isDataArrayTexture)if(ct){if(dt&&e.texStorage3D(i.TEXTURE_2D_ARRAY,Kt,tt,Q.width,Q.height,Q.depth),Nt)if(_.layerUpdates.size>0){let lt=Vl(Q.width,Q.height,_.format,_.type);for(let Dt of _.layerUpdates){let Zt=Q.data.subarray(Dt*lt/Q.data.BYTES_PER_ELEMENT,(Dt+1)*lt/Q.data.BYTES_PER_ELEMENT);e.texSubImage3D(i.TEXTURE_2D_ARRAY,0,0,0,Dt,Q.width,Q.height,1,ut,P,Zt)}_.clearLayerUpdates()}else e.texSubImage3D(i.TEXTURE_2D_ARRAY,0,0,0,0,Q.width,Q.height,Q.depth,ut,P,Q.data)}else e.texImage3D(i.TEXTURE_2D_ARRAY,0,tt,Q.width,Q.height,Q.depth,0,ut,P,Q.data);else if(_.isData3DTexture)ct?(dt&&e.texStorage3D(i.TEXTURE_3D,Kt,tt,Q.width,Q.height,Q.depth),Nt&&e.texSubImage3D(i.TEXTURE_3D,0,0,0,0,Q.width,Q.height,Q.depth,ut,P,Q.data)):e.texImage3D(i.TEXTURE_3D,0,tt,Q.width,Q.height,Q.depth,0,ut,P,Q.data);else if(_.isFramebufferTexture){if(dt)if(ct)e.texStorage2D(i.TEXTURE_2D,Kt,tt,Q.width,Q.height);else{let lt=Q.width,Dt=Q.height;for(let Zt=0;Zt<Kt;Zt++)e.texImage2D(i.TEXTURE_2D,Zt,tt,lt,Dt,0,ut,P,null),lt>>=1,Dt>>=1}}else if(_.isHTMLTexture){if("texElementImage2D"in i){let lt=i.canvas;if(lt.hasAttribute("layoutsubtree")||lt.setAttribute("layoutsubtree","true"),Q.parentNode!==lt){lt.appendChild(Q),p.add(_),lt.onpaint=Dt=>{let Zt=Dt.changedElements;for(let bt of p)Zt.includes(bt.image)&&(bt.needsUpdate=!0)},lt.requestPaint();return}if(i.texElementImage2D.length===3)i.texElementImage2D(i.TEXTURE_2D,i.RGBA8,Q);else{let Zt=i.RGBA,bt=i.RGBA,ue=i.UNSIGNED_BYTE;i.texElementImage2D(i.TEXTURE_2D,0,Zt,bt,ue,Q)}i.texParameteri(i.TEXTURE_2D,i.TEXTURE_MIN_FILTER,i.LINEAR),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_WRAP_S,i.CLAMP_TO_EDGE),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_WRAP_T,i.CLAMP_TO_EDGE)}}else if(ft.length>0){if(ct&&dt){let lt=Bt(ft[0]);e.texStorage2D(i.TEXTURE_2D,Kt,tt,lt.width,lt.height)}for(let lt=0,Dt=ft.length;lt<Dt;lt++)Z=ft[lt],ct?Nt&&e.texSubImage2D(i.TEXTURE_2D,lt,0,0,ut,P,Z):e.texImage2D(i.TEXTURE_2D,lt,tt,ut,P,Z);_.generateMipmaps=!1}else if(ct){if(dt){let lt=Bt(Q);e.texStorage2D(i.TEXTURE_2D,Kt,tt,lt.width,lt.height)}Nt&&e.texSubImage2D(i.TEXTURE_2D,0,0,0,ut,P,Q)}else e.texImage2D(i.TEXTURE_2D,0,tt,ut,P,Q);C(_)&&_.mipmapsAutoUpdate===!0&&T(at),mt.__version=ht.version,_.onUpdate&&_.onUpdate(_)}w.__version=_.version}function Pe(w,_,z){if(_.image.length!==6)return;let at=oe(w,_),et=_.source;e.bindTexture(i.TEXTURE_CUBE_MAP,w.__webglTexture,i.TEXTURE0+z);let ht=n.get(et);if(et.version!==ht.__version||at===!0){e.activeTexture(i.TEXTURE0+z);let mt=ne.getPrimaries(ne.workingColorSpace),J=_.colorSpace===ti?null:ne.getPrimaries(_.colorSpace),Q=_.colorSpace===ti||mt===J?i.NONE:i.BROWSER_DEFAULT_WEBGL;e.pixelStorei(i.UNPACK_FLIP_Y_WEBGL,_.flipY),e.pixelStorei(i.UNPACK_PREMULTIPLY_ALPHA_WEBGL,_.premultiplyAlpha),e.pixelStorei(i.UNPACK_ALIGNMENT,_.unpackAlignment),e.pixelStorei(i.UNPACK_COLORSPACE_CONVERSION_WEBGL,Q);let ut=_.isCompressedTexture||_.image[0].isCompressedTexture,P=_.image[0]&&_.image[0].isDataTexture,tt=[];for(let bt=0;bt<6;bt++)!ut&&!P?tt[bt]=M(_.image[bt],!0,s.maxCubemapSize):tt[bt]=P?_.image[bt].image:_.image[bt],tt[bt]=Lt(_,tt[bt]);let Z=tt[0],ft=r.convert(_.format,_.colorSpace),ct=r.convert(_.type),dt=A(_.internalFormat,ft,ct,_.normalized,_.colorSpace),Nt=_.isVideoTexture!==!0,Kt=ht.__version===void 0||at===!0,lt=et.dataReady,Dt=S(_,Z);ae(i.TEXTURE_CUBE_MAP,_);let Zt;if(_.isDepthTexture){if(dt=x(_.format===Qn,_.type),Kt)if(Nt)e.texStorage2D(i.TEXTURE_CUBE_MAP,1,dt,Z.width,Z.height);else for(let bt=0;bt<6;bt++)e.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+bt,0,dt,Z.width,Z.height,0,ft,ct,null)}else if(ut){Nt&&Kt&&e.texStorage2D(i.TEXTURE_CUBE_MAP,Dt,dt,Z.width,Z.height);for(let bt=0;bt<6;bt++){Zt=tt[bt].mipmaps;for(let ue=0;ue<Zt.length;ue++){let Ue=Zt[ue];_.format!==Pn?ft!==null?Nt?lt&&e.compressedTexSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+bt,ue,0,0,Ue.width,Ue.height,ft,Ue.data):e.compressedTexImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+bt,ue,dt,Ue.width,Ue.height,0,Ue.data):Ft("WebGLRenderer: Attempt to load unsupported compressed texture format in .setTextureCube()"):Nt?lt&&e.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+bt,ue,0,0,Ue.width,Ue.height,ft,ct,Ue.data):e.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+bt,ue,dt,Ue.width,Ue.height,0,ft,ct,Ue.data)}}}else{if(Zt=_.mipmaps,Nt&&Kt){Zt.length>0&&Dt++;let bt=Bt(tt[0]);e.texStorage2D(i.TEXTURE_CUBE_MAP,Dt,dt,bt.width,bt.height)}for(let bt=0;bt<6;bt++)if(P){Nt?lt&&e.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+bt,0,0,0,tt[bt].width,tt[bt].height,ft,ct,tt[bt].data):e.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+bt,0,dt,tt[bt].width,tt[bt].height,0,ft,ct,tt[bt].data);for(let ue=0;ue<Zt.length;ue++){let ei=Zt[ue].image[bt].image;Nt?lt&&e.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+bt,ue+1,0,0,ei.width,ei.height,ft,ct,ei.data):e.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+bt,ue+1,dt,ei.width,ei.height,0,ft,ct,ei.data)}}else{Nt?lt&&e.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+bt,0,0,0,ft,ct,tt[bt]):e.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+bt,0,dt,ft,ct,tt[bt]);for(let ue=0;ue<Zt.length;ue++){let Ue=Zt[ue];Nt?lt&&e.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+bt,ue+1,0,0,ft,ct,Ue.image[bt]):e.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+bt,ue+1,dt,ft,ct,Ue.image[bt])}}}C(_)&&_.mipmapsAutoUpdate===!0&&T(i.TEXTURE_CUBE_MAP),ht.__version=et.version,_.onUpdate&&_.onUpdate(_)}w.__version=_.version}function _e(w,_,z,at,et,ht){let mt=r.convert(z.format,z.colorSpace),J=r.convert(z.type),Q=A(z.internalFormat,mt,J,z.normalized,z.colorSpace),ut=n.get(_),P=n.get(z);if(P.__renderTarget=_,!ut.__hasExternalTextures){let tt=Math.max(1,_.width>>ht),Z=Math.max(1,_.height>>ht);et===i.TEXTURE_3D||et===i.TEXTURE_2D_ARRAY?e.texImage3D(et,ht,Q,tt,Z,_.depth,0,mt,J,null):e.texImage2D(et,ht,Q,tt,Z,0,mt,J,null)}e.bindFramebuffer(i.FRAMEBUFFER,w),_t(_)?o.framebufferTexture2DMultisampleEXT(i.FRAMEBUFFER,at,et,P.__webglTexture,0,me(_)):(et===i.TEXTURE_2D||et>=i.TEXTURE_CUBE_MAP_POSITIVE_X&&et<=i.TEXTURE_CUBE_MAP_NEGATIVE_Z)&&i.framebufferTexture2D(i.FRAMEBUFFER,at,et,P.__webglTexture,ht),e.bindFramebuffer(i.FRAMEBUFFER,null)}function ln(w,_,z){if(i.bindRenderbuffer(i.RENDERBUFFER,w),_.depthBuffer){let at=_.depthTexture,et=at&&at.isDepthTexture?at.type:null,ht=x(_.stencilBuffer,et),mt=_.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT;_t(_)?o.renderbufferStorageMultisampleEXT(i.RENDERBUFFER,me(_),ht,_.width,_.height):z?i.renderbufferStorageMultisample(i.RENDERBUFFER,me(_),ht,_.width,_.height):i.renderbufferStorage(i.RENDERBUFFER,ht,_.width,_.height),i.framebufferRenderbuffer(i.FRAMEBUFFER,mt,i.RENDERBUFFER,w)}else{let at=_.textures;for(let et=0;et<at.length;et++){let ht=at[et],mt=r.convert(ht.format,ht.colorSpace),J=r.convert(ht.type),Q=A(ht.internalFormat,mt,J,ht.normalized,ht.colorSpace);_t(_)?o.renderbufferStorageMultisampleEXT(i.RENDERBUFFER,me(_),Q,_.width,_.height):z?i.renderbufferStorageMultisample(i.RENDERBUFFER,me(_),Q,_.width,_.height):i.renderbufferStorage(i.RENDERBUFFER,Q,_.width,_.height)}}i.bindRenderbuffer(i.RENDERBUFFER,null)}function Ee(w,_,z){let at=_.isWebGLCubeRenderTarget===!0;if(e.bindFramebuffer(i.FRAMEBUFFER,w),!(_.depthTexture&&_.depthTexture.isDepthTexture))throw new Error("THREE.WebGLTextures: renderTarget.depthTexture must be an instance of THREE.DepthTexture.");let et=n.get(_.depthTexture);et.__renderTarget=_;let ht=at?_.depthTexture.image[0]:_.depthTexture.image;(!et.__webglTexture||ht.width!==_.width||ht.height!==_.height)&&(ht.width=_.width,ht.height=_.height,_.depthTexture.needsUpdate=!0),at?yt(_.depthTexture,0):xt(_.depthTexture,0);let mt=et.__webglTexture,J=me(_),Q=at?i.TEXTURE_CUBE_MAP_POSITIVE_X+z:i.TEXTURE_2D,ut=_.depthTexture.format===Qn?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT;if(_.depthTexture.format===Zn)_t(_)?o.framebufferTexture2DMultisampleEXT(i.FRAMEBUFFER,ut,Q,mt,0,J):i.framebufferTexture2D(i.FRAMEBUFFER,ut,Q,mt,0);else if(_.depthTexture.format===Qn)_t(_)?o.framebufferTexture2DMultisampleEXT(i.FRAMEBUFFER,ut,Q,mt,0,J):i.framebufferTexture2D(i.FRAMEBUFFER,ut,Q,mt,0);else throw new Error("THREE.WebGLTextures: Unknown depthTexture format.")}function Ke(w){let _=n.get(w),z=w.isWebGLCubeRenderTarget===!0;if(_.__boundDepthTexture!==w.depthTexture){let at=w.depthTexture;if(_.__depthDisposeCallback&&_.__depthDisposeCallback(),at){let et=()=>{delete _.__boundDepthTexture,delete _.__depthDisposeCallback,at.removeEventListener("dispose",et)};at.addEventListener("dispose",et),_.__depthDisposeCallback=et}_.__boundDepthTexture=at}if(w.depthTexture&&!_.__autoAllocateDepthBuffer)if(z)for(let at=0;at<6;at++)Ee(_.__webglFramebuffer[at],w,at);else w.texture.mipmaps.length>0?Ee(_.__webglFramebuffer[0],w,0):Ee(_.__webglFramebuffer,w,0);else if(z){_.__webglDepthbuffer=[];for(let at=0;at<6;at++)if(e.bindFramebuffer(i.FRAMEBUFFER,_.__webglFramebuffer[at]),_.__webglDepthbuffer[at]===void 0)_.__webglDepthbuffer[at]=i.createRenderbuffer(),ln(_.__webglDepthbuffer[at],w,!1);else{let et=w.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT,ht=_.__webglDepthbuffer[at];i.bindRenderbuffer(i.RENDERBUFFER,ht),i.framebufferRenderbuffer(i.FRAMEBUFFER,et,i.RENDERBUFFER,ht)}}else if(w.texture.mipmaps.length>0?e.bindFramebuffer(i.FRAMEBUFFER,_.__webglFramebuffer[0]):e.bindFramebuffer(i.FRAMEBUFFER,_.__webglFramebuffer),_.__webglDepthbuffer===void 0)_.__webglDepthbuffer=i.createRenderbuffer(),ln(_.__webglDepthbuffer,w,!1);else{let et=w.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT,ht=_.__webglDepthbuffer;i.bindRenderbuffer(i.RENDERBUFFER,ht),i.framebufferRenderbuffer(i.FRAMEBUFFER,et,i.RENDERBUFFER,ht)}e.bindFramebuffer(i.FRAMEBUFFER,null)}function ot(w,_,z){let at=n.get(w);_!==void 0&&_e(at.__webglFramebuffer,w,w.texture,i.COLOR_ATTACHMENT0,i.TEXTURE_2D,0),z!==void 0&&Ke(w)}function $t(w){let _=w.texture,z=n.get(w),at=n.get(_);w.addEventListener("dispose",V),B(w);let et=w.textures,ht=w.isWebGLCubeRenderTarget===!0,mt=et.length>1;if(mt||(at.__webglTexture===void 0&&(at.__webglTexture=i.createTexture()),at.__version=_.version,a.memory.textures++),ht){z.__webglFramebuffer=[];for(let J=0;J<6;J++)if(_.mipmaps.length>0){z.__webglFramebuffer[J]=[];for(let Q=0;Q<_.mipmaps.length;Q++)z.__webglFramebuffer[J][Q]=i.createFramebuffer()}else z.__webglFramebuffer[J]=i.createFramebuffer()}else{if(_.mipmaps.length>0){z.__webglFramebuffer=[];for(let J=0;J<_.mipmaps.length;J++)z.__webglFramebuffer[J]=i.createFramebuffer()}else z.__webglFramebuffer=i.createFramebuffer();if(mt)for(let J=0,Q=et.length;J<Q;J++){let ut=n.get(et[J]);ut.__webglTexture===void 0&&(ut.__webglTexture=i.createTexture(),a.memory.textures++)}if(w.samples>0&&_t(w)===!1){z.__webglMultisampledFramebuffer=i.createFramebuffer(),z.__webglColorRenderbuffer=[],e.bindFramebuffer(i.FRAMEBUFFER,z.__webglMultisampledFramebuffer);for(let J=0;J<et.length;J++){let Q=et[J];z.__webglColorRenderbuffer[J]=i.createRenderbuffer(),i.bindRenderbuffer(i.RENDERBUFFER,z.__webglColorRenderbuffer[J]);let ut=r.convert(Q.format,Q.colorSpace),P=r.convert(Q.type),tt=A(Q.internalFormat,ut,P,Q.normalized,Q.colorSpace,w.isXRRenderTarget===!0),Z=me(w);i.renderbufferStorageMultisample(i.RENDERBUFFER,Z,tt,w.width,w.height),i.framebufferRenderbuffer(i.FRAMEBUFFER,i.COLOR_ATTACHMENT0+J,i.RENDERBUFFER,z.__webglColorRenderbuffer[J])}i.bindRenderbuffer(i.RENDERBUFFER,null),w.depthBuffer&&(z.__webglDepthRenderbuffer=i.createRenderbuffer(),ln(z.__webglDepthRenderbuffer,w,!0)),e.bindFramebuffer(i.FRAMEBUFFER,null)}}if(ht){e.bindTexture(i.TEXTURE_CUBE_MAP,at.__webglTexture),ae(i.TEXTURE_CUBE_MAP,_);for(let J=0;J<6;J++)if(_.mipmaps.length>0)for(let Q=0;Q<_.mipmaps.length;Q++)_e(z.__webglFramebuffer[J][Q],w,_,i.COLOR_ATTACHMENT0,i.TEXTURE_CUBE_MAP_POSITIVE_X+J,Q);else _e(z.__webglFramebuffer[J],w,_,i.COLOR_ATTACHMENT0,i.TEXTURE_CUBE_MAP_POSITIVE_X+J,0);C(_)?T(i.TEXTURE_CUBE_MAP):_.mipmaps.length>0&&i.texParameteri(i.TEXTURE_CUBE_MAP,i.TEXTURE_MAX_LEVEL,_.mipmaps.length-1),e.unbindTexture()}else if(mt){for(let J=0,Q=et.length;J<Q;J++){let ut=et[J],P=n.get(ut),tt=i.TEXTURE_2D;(w.isWebGL3DRenderTarget||w.isWebGLArrayRenderTarget)&&(tt=w.isWebGL3DRenderTarget?i.TEXTURE_3D:i.TEXTURE_2D_ARRAY),e.bindTexture(tt,P.__webglTexture),ae(tt,ut),_e(z.__webglFramebuffer,w,ut,i.COLOR_ATTACHMENT0+J,tt,0),C(ut)&&T(tt)}e.unbindTexture()}else{let J=i.TEXTURE_2D;if((w.isWebGL3DRenderTarget||w.isWebGLArrayRenderTarget)&&(J=w.isWebGL3DRenderTarget?i.TEXTURE_3D:i.TEXTURE_2D_ARRAY),e.bindTexture(J,at.__webglTexture),ae(J,_),_.mipmaps.length>0)for(let Q=0;Q<_.mipmaps.length;Q++)_e(z.__webglFramebuffer[Q],w,_,i.COLOR_ATTACHMENT0,J,Q);else _e(z.__webglFramebuffer,w,_,i.COLOR_ATTACHMENT0,J,0);C(_)?T(J):_.mipmaps.length>0&&i.texParameteri(J,i.TEXTURE_MAX_LEVEL,_.mipmaps.length-1),e.unbindTexture()}w.depthBuffer&&Ke(w)}function D(w){let _=w.textures;for(let z=0,at=_.length;z<at;z++){let et=_[z];if(C(et)&&et.mipmapsAutoUpdate===!0){let ht=R(w),mt=n.get(et).__webglTexture;e.bindTexture(ht,mt),T(ht),e.unbindTexture()}}}let Ne=[];function de(w){if(w.samples>0){if(_t(w)===!1){let _=w.textures,z=w.width,at=w.height,et=i.COLOR_BUFFER_BIT,ht=w.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT,mt=n.get(w),J=_.length>1;if(J)for(let ut=0;ut<_.length;ut++)e.bindFramebuffer(i.FRAMEBUFFER,mt.__webglMultisampledFramebuffer),i.framebufferRenderbuffer(i.FRAMEBUFFER,i.COLOR_ATTACHMENT0+ut,i.RENDERBUFFER,null),e.bindFramebuffer(i.FRAMEBUFFER,mt.__webglFramebuffer),i.framebufferTexture2D(i.DRAW_FRAMEBUFFER,i.COLOR_ATTACHMENT0+ut,i.TEXTURE_2D,null,0);e.bindFramebuffer(i.READ_FRAMEBUFFER,mt.__webglMultisampledFramebuffer),w.texture.mipmaps.length>0?e.bindFramebuffer(i.DRAW_FRAMEBUFFER,mt.__webglFramebuffer[0]):e.bindFramebuffer(i.DRAW_FRAMEBUFFER,mt.__webglFramebuffer);for(let ut=0;ut<_.length;ut++){if(w.resolveDepthBuffer&&(w.depthBuffer&&(et|=i.DEPTH_BUFFER_BIT),w.stencilBuffer&&w.resolveStencilBuffer&&(et|=i.STENCIL_BUFFER_BIT)),J){i.framebufferRenderbuffer(i.READ_FRAMEBUFFER,i.COLOR_ATTACHMENT0,i.RENDERBUFFER,mt.__webglColorRenderbuffer[ut]);let P=n.get(_[ut]).__webglTexture;i.framebufferTexture2D(i.DRAW_FRAMEBUFFER,i.COLOR_ATTACHMENT0,i.TEXTURE_2D,P,0)}i.blitFramebuffer(0,0,z,at,0,0,z,at,et,i.NEAREST),l===!0&&(Ne.length=0,Ne.push(i.COLOR_ATTACHMENT0+ut),w.depthBuffer&&w.storeMultisampledDepthBuffer===!1&&Ne.push(ht),i.invalidateFramebuffer(i.READ_FRAMEBUFFER,Ne))}if(e.bindFramebuffer(i.READ_FRAMEBUFFER,null),e.bindFramebuffer(i.DRAW_FRAMEBUFFER,null),J)for(let ut=0;ut<_.length;ut++){e.bindFramebuffer(i.FRAMEBUFFER,mt.__webglMultisampledFramebuffer),i.framebufferRenderbuffer(i.FRAMEBUFFER,i.COLOR_ATTACHMENT0+ut,i.RENDERBUFFER,mt.__webglColorRenderbuffer[ut]);let P=n.get(_[ut]).__webglTexture;e.bindFramebuffer(i.FRAMEBUFFER,mt.__webglFramebuffer),i.framebufferTexture2D(i.DRAW_FRAMEBUFFER,i.COLOR_ATTACHMENT0+ut,i.TEXTURE_2D,P,0)}e.bindFramebuffer(i.DRAW_FRAMEBUFFER,mt.__webglMultisampledFramebuffer)}else if(w.depthBuffer&&w.storeMultisampledDepthBuffer===!1&&l){let _=w.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT;i.invalidateFramebuffer(i.DRAW_FRAMEBUFFER,[_])}}}function me(w){return Math.min(s.maxSamples,w.samples)}function _t(w){let _=n.get(w);return w.samples>0&&t.has("WEBGL_multisampled_render_to_texture")===!0&&_.__useRenderToTexture!==!1}function Me(w){let _=a.render.frame;d.get(w)!==_&&(d.set(w,_),w.update())}function Lt(w,_){let z=w.colorSpace,at=w.format,et=w.type;return w.isCompressedTexture===!0||w.isVideoTexture===!0||z!==Is&&z!==ti&&(ne.getTransfer(z)===he?(at!==Pn||et!==an)&&Ft("WebGLTextures: sRGB encoded textures have to use RGBAFormat and UnsignedByteType."):zt("WebGLTextures: Unsupported texture color space:",z)),_}function Bt(w){return typeof HTMLImageElement<"u"&&w instanceof HTMLImageElement?(c.width=w.naturalWidth||w.width,c.height=w.naturalHeight||w.height):typeof VideoFrame<"u"&&w instanceof VideoFrame?(c.width=w.displayWidth,c.height=w.displayHeight):(c.width=w.width,c.height=w.height),c}this.allocateTextureUnit=kt,this.resetTextureUnits=nt,this.getTextureUnits=it,this.setTextureUnits=wt,this.setTexture2D=xt,this.setTexture2DArray=vt,this.setTexture3D=Et,this.setTextureCube=yt,this.rebindTextures=ot,this.setupRenderTarget=$t,this.updateRenderTargetMipmap=D,this.updateMultisampleRenderTarget=de,this.setupDepthRenderbuffer=Ke,this.setupFrameBufferTexture=_e,this.useMultisampledRTT=_t,this.dispose=W}function Bx(i,t){function e(n,s=ti){let r,a=ne.getTransfer(s);if(n===an)return i.UNSIGNED_BYTE;if(n===Da)return i.UNSIGNED_SHORT_4_4_4_4;if(n===Ua)return i.UNSIGNED_SHORT_5_5_5_1;if(n===Tl)return i.UNSIGNED_INT_5_9_9_9_REV;if(n===El)return i.UNSIGNED_INT_10F_11F_11F_REV;if(n===Sl)return i.BYTE;if(n===wl)return i.SHORT;if(n===fs)return i.UNSIGNED_SHORT;if(n===La)return i.INT;if(n===An)return i.UNSIGNED_INT;if(n===Cn)return i.FLOAT;if(n===Rn)return i.HALF_FLOAT;if(n===Al)return i.ALPHA;if(n===Cl)return i.RGB;if(n===Pn)return i.RGBA;if(n===Zn)return i.DEPTH_COMPONENT;if(n===Qn)return i.DEPTH_STENCIL;if(n===Rl)return i.RED;if(n===Fa)return i.RED_INTEGER;if(n===gi)return i.RG;if(n===Oa)return i.RG_INTEGER;if(n===Ba)return i.RGBA_INTEGER;if(n===er||n===nr||n===ir||n===sr)if(a===he)if(r=t.get("WEBGL_compressed_texture_s3tc_srgb"),r!==null){if(n===er)return r.COMPRESSED_SRGB_S3TC_DXT1_EXT;if(n===nr)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT1_EXT;if(n===ir)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT3_EXT;if(n===sr)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT}else return null;else if(r=t.get("WEBGL_compressed_texture_s3tc"),r!==null){if(n===er)return r.COMPRESSED_RGB_S3TC_DXT1_EXT;if(n===nr)return r.COMPRESSED_RGBA_S3TC_DXT1_EXT;if(n===ir)return r.COMPRESSED_RGBA_S3TC_DXT3_EXT;if(n===sr)return r.COMPRESSED_RGBA_S3TC_DXT5_EXT}else return null;if(n===ka||n===za||n===Ga||n===Va)if(r=t.get("WEBGL_compressed_texture_pvrtc"),r!==null){if(n===ka)return r.COMPRESSED_RGB_PVRTC_4BPPV1_IMG;if(n===za)return r.COMPRESSED_RGB_PVRTC_2BPPV1_IMG;if(n===Ga)return r.COMPRESSED_RGBA_PVRTC_4BPPV1_IMG;if(n===Va)return r.COMPRESSED_RGBA_PVRTC_2BPPV1_IMG}else return null;if(n===Ha||n===Wa||n===Xa||n===qa||n===Ya||n===rr||n===Za)if(r=t.get("WEBGL_compressed_texture_etc"),r!==null){if(n===Ha||n===Wa)return a===he?r.COMPRESSED_SRGB8_ETC2:r.COMPRESSED_RGB8_ETC2;if(n===Xa)return a===he?r.COMPRESSED_SRGB8_ALPHA8_ETC2_EAC:r.COMPRESSED_RGBA8_ETC2_EAC;if(n===qa)return r.COMPRESSED_R11_EAC;if(n===Ya)return r.COMPRESSED_SIGNED_R11_EAC;if(n===rr)return r.COMPRESSED_RG11_EAC;if(n===Za)return r.COMPRESSED_SIGNED_RG11_EAC}else return null;if(n===Ka||n===Ja||n===$a||n===ja||n===Qa||n===to||n===eo||n===no||n===io||n===so||n===ro||n===ao||n===oo||n===lo)if(r=t.get("WEBGL_compressed_texture_astc"),r!==null){if(n===Ka)return a===he?r.COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR:r.COMPRESSED_RGBA_ASTC_4x4_KHR;if(n===Ja)return a===he?r.COMPRESSED_SRGB8_ALPHA8_ASTC_5x4_KHR:r.COMPRESSED_RGBA_ASTC_5x4_KHR;if(n===$a)return a===he?r.COMPRESSED_SRGB8_ALPHA8_ASTC_5x5_KHR:r.COMPRESSED_RGBA_ASTC_5x5_KHR;if(n===ja)return a===he?r.COMPRESSED_SRGB8_ALPHA8_ASTC_6x5_KHR:r.COMPRESSED_RGBA_ASTC_6x5_KHR;if(n===Qa)return a===he?r.COMPRESSED_SRGB8_ALPHA8_ASTC_6x6_KHR:r.COMPRESSED_RGBA_ASTC_6x6_KHR;if(n===to)return a===he?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x5_KHR:r.COMPRESSED_RGBA_ASTC_8x5_KHR;if(n===eo)return a===he?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x6_KHR:r.COMPRESSED_RGBA_ASTC_8x6_KHR;if(n===no)return a===he?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x8_KHR:r.COMPRESSED_RGBA_ASTC_8x8_KHR;if(n===io)return a===he?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x5_KHR:r.COMPRESSED_RGBA_ASTC_10x5_KHR;if(n===so)return a===he?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x6_KHR:r.COMPRESSED_RGBA_ASTC_10x6_KHR;if(n===ro)return a===he?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x8_KHR:r.COMPRESSED_RGBA_ASTC_10x8_KHR;if(n===ao)return a===he?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x10_KHR:r.COMPRESSED_RGBA_ASTC_10x10_KHR;if(n===oo)return a===he?r.COMPRESSED_SRGB8_ALPHA8_ASTC_12x10_KHR:r.COMPRESSED_RGBA_ASTC_12x10_KHR;if(n===lo)return a===he?r.COMPRESSED_SRGB8_ALPHA8_ASTC_12x12_KHR:r.COMPRESSED_RGBA_ASTC_12x12_KHR}else return null;if(n===co||n===ho||n===uo)if(r=t.get("EXT_texture_compression_bptc"),r!==null){if(n===co)return a===he?r.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT:r.COMPRESSED_RGBA_BPTC_UNORM_EXT;if(n===ho)return r.COMPRESSED_RGB_BPTC_SIGNED_FLOAT_EXT;if(n===uo)return r.COMPRESSED_RGB_BPTC_UNSIGNED_FLOAT_EXT}else return null;if(n===fo||n===po||n===ar||n===mo)if(r=t.get("EXT_texture_compression_rgtc"),r!==null){if(n===fo)return r.COMPRESSED_RED_RGTC1_EXT;if(n===po)return r.COMPRESSED_SIGNED_RED_RGTC1_EXT;if(n===ar)return r.COMPRESSED_RED_GREEN_RGTC2_EXT;if(n===mo)return r.COMPRESSED_SIGNED_RED_GREEN_RGTC2_EXT}else return null;return n===Ui?i.UNSIGNED_INT_24_8:i[n]!==void 0?i[n]:null}return{convert:e}}var kx=`
void main() {

	gl_Position = vec4( position, 1.0 );

}`,zx=`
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

}`,$l=class{constructor(){this.texture=null,this.mesh=null,this.depthNear=0,this.depthFar=0}init(t,e){if(this.texture===null){let n=new Vs(t.texture);(t.depthNear!==e.depthNear||t.depthFar!==e.depthFar)&&(this.depthNear=t.depthNear,this.depthFar=t.depthFar),this.texture=n}}getMesh(t){if(this.texture!==null&&this.mesh===null){let e=t.cameras[0].viewport,n=new Un({vertexShader:kx,fragmentShader:zx,uniforms:{depthColor:{value:this.texture},depthWidth:{value:e.z},depthHeight:{value:e.w}}});this.mesh=new vn(new Ws(20,20),n)}return this.mesh}reset(){this.texture=null,this.mesh=null}getDepthTexture(){return this.texture}},jl=class extends En{constructor(t,e){super();let n=this,s=null,r=1,a=null,o="local-floor",l=1,c=null,d=null,p=null,h=null,u=null,g=null,v=typeof XRWebGLBinding<"u",m=new $l,f={},M=e.getContextAttributes(),C=null,T=null,R=[],A=[],x=new Gt,S=null,B=null,I=new tn;I.viewport=new be;let F=new tn;F.viewport=new be;let V=[I,F],K=new Ra,N=null,W=null;this.cameraAutoUpdate=!0,this.enabled=!1,this.isPresenting=!1,this.getController=function($){let xt=R[$];return xt===void 0&&(xt=new rs,R[$]=xt),xt.getTargetRaySpace()},this.getControllerGrip=function($){let xt=R[$];return xt===void 0&&(xt=new rs,R[$]=xt),xt.getGripSpace()},this.getHand=function($){let xt=R[$];return xt===void 0&&(xt=new rs,R[$]=xt),xt.getHandSpace()};function j($){let xt=A.indexOf($.inputSource);if(xt===-1)return;let vt=R[xt];vt!==void 0&&(vt.update($.inputSource,$.frame,c||a),vt.dispatchEvent({type:$.type,data:$.inputSource}))}function q(){s.removeEventListener("select",j),s.removeEventListener("selectstart",j),s.removeEventListener("selectend",j),s.removeEventListener("squeeze",j),s.removeEventListener("squeezestart",j),s.removeEventListener("squeezeend",j),s.removeEventListener("end",q),s.removeEventListener("inputsourceschange",st);for(let $=0;$<R.length;$++){let xt=A[$];xt!==null&&(A[$]=null,R[$].disconnect(xt))}N=null,W=null,m.reset();for(let $ in f)delete f[$];if(t.setRenderTarget(C),u=null,h=null,p=null,s=null,T=null,kt.stop(),n.isPresenting=!1,t.setPixelRatio(S),t.setSize(x.width,x.height,!1),B!==null){let $=B.camera;$.fov=B.fov,$.zoom=B.zoom,$.updateProjectionMatrix(),B=null}n.dispatchEvent({type:"sessionend"})}this.setFramebufferScaleFactor=function($){r=$,n.isPresenting===!0&&Ft("WebXRManager: Cannot change framebuffer scale while presenting.")},this.setReferenceSpaceType=function($){o=$,n.isPresenting===!0&&Ft("WebXRManager: Cannot change reference space type while presenting.")},this.getReferenceSpace=function(){return c||a},this.setReferenceSpace=function($){c=$},this.getBaseLayer=function(){return h!==null?h:u},this.getBinding=function(){return p===null&&v&&(p=new XRWebGLBinding(s,e)),p},this.getFrame=function(){return g},this.getSession=function(){return s},this.setSession=async function($){if(s=$,s!==null){if(C=t.getRenderTarget(),s.addEventListener("select",j),s.addEventListener("selectstart",j),s.addEventListener("selectend",j),s.addEventListener("squeeze",j),s.addEventListener("squeezestart",j),s.addEventListener("squeezeend",j),s.addEventListener("end",q),s.addEventListener("inputsourceschange",st),M.xrCompatible!==!0&&await e.makeXRCompatible(),S=t.getPixelRatio(),t.getSize(x),v&&"createProjectionLayer"in XRWebGLBinding.prototype){let vt=null,Et=null,yt=null;M.depth&&(yt=M.stencil?e.DEPTH24_STENCIL8:e.DEPTH_COMPONENT24,vt=M.stencil?Qn:Zn,Et=M.stencil?Ui:An);let Xt={colorFormat:e.RGBA8,depthFormat:yt,scaleFactor:r};p=this.getBinding(),h=p.createProjectionLayer(Xt),s.updateRenderState({layers:[h]}),t.setPixelRatio(1),t.setSize(h.textureWidth,h.textureHeight,!1),T=new fn(h.textureWidth,h.textureHeight,{format:Pn,type:an,depthTexture:new $n(h.textureWidth,h.textureHeight,Et,void 0,void 0,void 0,void 0,void 0,void 0,vt),stencilBuffer:M.stencil,colorSpace:t.outputColorSpace,samples:M.antialias?4:0,resolveDepthBuffer:h.ignoreDepthValues===!1,resolveStencilBuffer:h.ignoreDepthValues===!1,storeMultisampledDepthBuffer:h.ignoreDepthValues===!1,storeMultisampledStencilBuffer:h.ignoreDepthValues===!1})}else{let vt={antialias:M.antialias,alpha:!0,depth:M.depth,stencil:M.stencil,framebufferScaleFactor:r};u=new XRWebGLLayer(s,e,vt),s.updateRenderState({baseLayer:u}),t.setPixelRatio(1),t.setSize(u.framebufferWidth,u.framebufferHeight,!1),T=new fn(u.framebufferWidth,u.framebufferHeight,{format:Pn,type:an,colorSpace:t.outputColorSpace,stencilBuffer:M.stencil,resolveDepthBuffer:u.ignoreDepthValues===!1,resolveStencilBuffer:u.ignoreDepthValues===!1,storeMultisampledDepthBuffer:u.ignoreDepthValues===!1,storeMultisampledStencilBuffer:u.ignoreDepthValues===!1})}T.isXRRenderTarget=!0,this.setFoveation(l),c=null,a=await s.requestReferenceSpace(o),kt.setContext(s),kt.start(),n.isPresenting=!0,n.dispatchEvent({type:"sessionstart"})}},this.getEnvironmentBlendMode=function(){if(s!==null)return s.environmentBlendMode},this.getDepthTexture=function(){return m.getDepthTexture()};function st($){for(let xt=0;xt<$.removed.length;xt++){let vt=$.removed[xt],Et=A.indexOf(vt);Et>=0&&(A[Et]=null,R[Et].disconnect(vt))}for(let xt=0;xt<$.added.length;xt++){let vt=$.added[xt],Et=A.indexOf(vt);if(Et===-1){for(let Xt=0;Xt<R.length;Xt++)if(Xt>=A.length){A.push(vt),Et=Xt;break}else if(A[Xt]===null){A[Xt]=vt,Et=Xt;break}if(Et===-1)break}let yt=R[Et];yt&&yt.connect(vt)}}function Y($,xt){xt===null?$.matrixWorld.copy($.matrix):$.matrixWorld.multiplyMatrices(xt.matrixWorld,$.matrix),$.matrixWorldInverse.copy($.matrixWorld).invert()}this.updateCamera=function($){if(s===null)return;let xt=$.near,vt=$.far;m.texture!==null&&(m.depthNear>0&&(xt=m.depthNear),m.depthFar>0&&(vt=m.depthFar)),K.near=F.near=I.near=xt,K.far=F.far=I.far=vt,(N!==K.near||W!==K.far)&&(s.updateRenderState({depthNear:K.near,depthFar:K.far}),N=K.near,W=K.far),K.layers.mask=$.layers.mask|6,I.layers.mask=K.layers.mask&-5,F.layers.mask=K.layers.mask&-3;let Et=$.parent,yt=K.cameras;Y(K,Et);for(let Xt=0;Xt<yt.length;Xt++)Y(yt[Xt],Et);K.projectionMatrix.copy(I.projectionMatrix),K.projectionMatrixInverse.copy(I.projectionMatrixInverse),B===null&&$.isPerspectiveCamera&&(B={camera:$,fov:$.fov,zoom:$.zoom}),nt($,K,Et)};function nt($,xt,vt){vt===null?$.matrix.copy(xt.matrixWorld):($.matrix.copy(vt.matrixWorld),$.matrix.invert(),$.matrix.multiply(xt.matrixWorld)),$.matrix.decompose($.position,$.quaternion,$.scale),$.updateMatrixWorld(!0),$.projectionMatrix.copy(xt.projectionMatrix),$.projectionMatrixInverse.copy(xt.projectionMatrixInverse),$.isPerspectiveCamera&&($.fov=is*2*Math.atan(1/$.projectionMatrix.elements[5]),$.zoom=1)}this.getCamera=function(){return K},this.getFoveation=function(){if(!(h===null&&u===null))return l},this.setFoveation=function($){l=$,h!==null&&(h.fixedFoveation=$),u!==null&&u.fixedFoveation!==void 0&&(u.fixedFoveation=$)},this.hasDepthSensing=function(){return m.texture!==null},this.getDepthSensingMesh=function(){return m.getMesh(K)},this.getCameraTexture=function($){return f[$]};let it=null;function wt($,xt){if(d=xt.getViewerPose(c||a),g=xt,d!==null){let vt=d.views;u!==null&&(t.setRenderTargetFramebuffer(T,u.framebuffer),t.setRenderTarget(T));let Et=!1;vt.length!==K.cameras.length&&(K.cameras.length=0,Et=!0);for(let Ot=0;Ot<vt.length;Ot++){let ae=vt[Ot],oe=null;if(u!==null)oe=u.getViewport(ae);else{let Te=p.getViewSubImage(h,ae);oe=Te.viewport,Ot===0&&(t.setRenderTargetTextures(T,Te.colorTexture,Te.depthStencilTexture),t.setRenderTarget(T))}let Yt=V[Ot];Yt===void 0&&(Yt=new tn,Yt.layers.enable(Ot),Yt.viewport=new be,V[Ot]=Yt),Yt.matrix.fromArray(ae.transform.matrix),Yt.matrix.decompose(Yt.position,Yt.quaternion,Yt.scale),Yt.projectionMatrix.fromArray(ae.projectionMatrix),Yt.projectionMatrixInverse.copy(Yt.projectionMatrix).invert(),Yt.viewport.set(oe.x,oe.y,oe.width,oe.height),Ot===0&&(K.matrix.copy(Yt.matrix),K.matrix.decompose(K.position,K.quaternion,K.scale)),Et===!0&&K.cameras.push(Yt)}let yt=s.enabledFeatures;if(yt&&yt.includes("depth-sensing")&&s.depthUsage=="gpu-optimized"&&v){p=n.getBinding();let Ot=p.getDepthInformation(vt[0]);Ot&&Ot.isValid&&Ot.texture&&m.init(Ot,s.renderState)}if(yt&&yt.includes("camera-access")&&v){t.state.unbindTexture(),p=n.getBinding();for(let Ot=0;Ot<vt.length;Ot++){let ae=vt[Ot].camera;if(ae){let oe=f[ae];oe||(oe=new Vs,f[ae]=oe);let Yt=p.getCameraImage(ae);oe.sourceTexture=Yt}}}}for(let vt=0;vt<R.length;vt++){let Et=A[vt],yt=R[vt];Et!==null&&yt!==void 0&&yt.update(Et,xt,c||a)}it&&it($,xt),xt.detectedPlanes&&n.dispatchEvent({type:"planesdetected",data:xt}),g=null}let kt=new Sd;kt.setAnimationLoop(wt),this.setAnimationLoop=function($){it=$},this.dispose=function(){}}},Gx=new ye,Ld=new Vt;Ld.set(-1,0,0,0,1,0,0,0,1);function Vx(i,t){function e(m,f){m.matrixAutoUpdate===!0&&m.updateMatrix(),f.value.copy(m.matrix)}function n(m,f){f.color.getRGB(m.fogColor.value,kl(i)),f.isFog?(m.fogNear.value=f.near,m.fogFar.value=f.far):f.isFogExp2&&(m.fogDensity.value=f.density)}function s(m,f,M,C,T){f.isNodeMaterial?f.uniformsNeedUpdate=!1:f.isMeshBasicMaterial?r(m,f):f.isMeshLambertMaterial?(r(m,f),f.envMap&&(m.envMapIntensity.value=f.envMapIntensity)):f.isMeshToonMaterial?(r(m,f),p(m,f)):f.isMeshPhongMaterial?(r(m,f),d(m,f),f.envMap&&(m.envMapIntensity.value=f.envMapIntensity)):f.isMeshStandardMaterial?(r(m,f),h(m,f),f.isMeshPhysicalMaterial&&u(m,f,T)):f.isMeshMatcapMaterial?(r(m,f),g(m,f)):f.isMeshDepthMaterial?r(m,f):f.isMeshDistanceMaterial?(r(m,f),v(m,f)):f.isMeshNormalMaterial?r(m,f):f.isLineBasicMaterial?(a(m,f),f.isLineDashedMaterial&&o(m,f)):f.isPointsMaterial?l(m,f,M,C):f.isSpriteMaterial?c(m,f):f.isShadowMaterial?(m.color.value.copy(f.color),m.opacity.value=f.opacity):f.isShaderMaterial&&(f.uniformsNeedUpdate=!1)}function r(m,f){m.opacity.value=f.opacity,f.color&&m.diffuse.value.copy(f.color),f.emissive&&m.emissive.value.copy(f.emissive).multiplyScalar(f.emissiveIntensity),f.map&&(m.map.value=f.map,e(f.map,m.mapTransform)),f.alphaMap&&(m.alphaMap.value=f.alphaMap,e(f.alphaMap,m.alphaMapTransform)),f.bumpMap&&(m.bumpMap.value=f.bumpMap,e(f.bumpMap,m.bumpMapTransform),m.bumpScale.value=f.bumpScale,f.side===nn&&(m.bumpScale.value*=-1)),f.normalMap&&(m.normalMap.value=f.normalMap,e(f.normalMap,m.normalMapTransform),m.normalScale.value.copy(f.normalScale),f.side===nn&&m.normalScale.value.negate()),f.displacementMap&&(m.displacementMap.value=f.displacementMap,e(f.displacementMap,m.displacementMapTransform),m.displacementScale.value=f.displacementScale,m.displacementBias.value=f.displacementBias),f.emissiveMap&&(m.emissiveMap.value=f.emissiveMap,e(f.emissiveMap,m.emissiveMapTransform)),f.specularMap&&(m.specularMap.value=f.specularMap,e(f.specularMap,m.specularMapTransform)),f.alphaTest>0&&(m.alphaTest.value=f.alphaTest);let M=t.get(f),C=M.envMap,T=M.envMapRotation;C&&(m.envMap.value=C,m.envMapRotation.value.setFromMatrix4(Gx.makeRotationFromEuler(T)).transpose(),C.isCubeTexture&&C.isRenderTargetTexture===!1&&m.envMapRotation.value.premultiply(Ld),m.reflectivity.value=f.reflectivity,m.ior.value=f.ior,m.refractionRatio.value=f.refractionRatio),f.lightMap&&(m.lightMap.value=f.lightMap,m.lightMapIntensity.value=f.lightMapIntensity,e(f.lightMap,m.lightMapTransform)),f.aoMap&&(m.aoMap.value=f.aoMap,m.aoMapIntensity.value=f.aoMapIntensity,e(f.aoMap,m.aoMapTransform))}function a(m,f){m.diffuse.value.copy(f.color),m.opacity.value=f.opacity,f.map&&(m.map.value=f.map,e(f.map,m.mapTransform))}function o(m,f){m.dashSize.value=f.dashSize,m.totalSize.value=f.dashSize+f.gapSize,m.scale.value=f.scale}function l(m,f,M,C){m.diffuse.value.copy(f.color),m.opacity.value=f.opacity,m.size.value=f.size*M,m.scale.value=C*.5,f.map&&(m.map.value=f.map,e(f.map,m.uvTransform)),f.alphaMap&&(m.alphaMap.value=f.alphaMap,e(f.alphaMap,m.alphaMapTransform)),f.alphaTest>0&&(m.alphaTest.value=f.alphaTest)}function c(m,f){m.diffuse.value.copy(f.color),m.opacity.value=f.opacity,m.rotation.value=f.rotation,f.map&&(m.map.value=f.map,e(f.map,m.mapTransform)),f.alphaMap&&(m.alphaMap.value=f.alphaMap,e(f.alphaMap,m.alphaMapTransform)),f.alphaTest>0&&(m.alphaTest.value=f.alphaTest)}function d(m,f){m.specular.value.copy(f.specular),m.shininess.value=Math.max(f.shininess,1e-4)}function p(m,f){f.gradientMap&&(m.gradientMap.value=f.gradientMap)}function h(m,f){m.metalness.value=f.metalness,f.metalnessMap&&(m.metalnessMap.value=f.metalnessMap,e(f.metalnessMap,m.metalnessMapTransform)),m.roughness.value=f.roughness,f.roughnessMap&&(m.roughnessMap.value=f.roughnessMap,e(f.roughnessMap,m.roughnessMapTransform)),f.envMap&&(m.envMapIntensity.value=f.envMapIntensity)}function u(m,f,M){m.ior.value=f.ior,f.diffuseRoughness>0&&(m.diffuseRoughness.value=f.diffuseRoughness,f.diffuseRoughnessMap&&(m.diffuseRoughnessMap.value=f.diffuseRoughnessMap,e(f.diffuseRoughnessMap,m.diffuseRoughnessMapTransform))),f.sheen>0&&(m.sheenColor.value.copy(f.sheenColor).multiplyScalar(f.sheen),m.sheenRoughness.value=f.sheenRoughness,f.sheenColorMap&&(m.sheenColorMap.value=f.sheenColorMap,e(f.sheenColorMap,m.sheenColorMapTransform)),f.sheenRoughnessMap&&(m.sheenRoughnessMap.value=f.sheenRoughnessMap,e(f.sheenRoughnessMap,m.sheenRoughnessMapTransform))),f.clearcoat>0&&(m.clearcoat.value=f.clearcoat,m.clearcoatRoughness.value=f.clearcoatRoughness,f.clearcoatMap&&(m.clearcoatMap.value=f.clearcoatMap,e(f.clearcoatMap,m.clearcoatMapTransform)),f.clearcoatRoughnessMap&&(m.clearcoatRoughnessMap.value=f.clearcoatRoughnessMap,e(f.clearcoatRoughnessMap,m.clearcoatRoughnessMapTransform)),f.clearcoatNormalMap&&(m.clearcoatNormalMap.value=f.clearcoatNormalMap,e(f.clearcoatNormalMap,m.clearcoatNormalMapTransform),m.clearcoatNormalScale.value.copy(f.clearcoatNormalScale),f.side===nn&&m.clearcoatNormalScale.value.negate())),f.dispersion>0&&(m.dispersion.value=f.dispersion),f.retroreflectivity>0&&(m.retroreflectivity.value=f.retroreflectivity),f.iridescence>0&&(m.iridescence.value=f.iridescence,m.iridescenceIOR.value=f.iridescenceIOR,m.iridescenceThicknessMinimum.value=f.iridescenceThicknessMinimum,m.iridescenceThicknessMaximum.value=f.iridescenceThicknessMaximum,f.iridescenceMap&&(m.iridescenceMap.value=f.iridescenceMap,e(f.iridescenceMap,m.iridescenceMapTransform)),f.iridescenceThicknessMap&&(m.iridescenceThicknessMap.value=f.iridescenceThicknessMap,e(f.iridescenceThicknessMap,m.iridescenceThicknessMapTransform))),f.transmission>0&&(m.transmission.value=f.transmission,m.transmissionSamplerMap.value=M.texture,m.transmissionSamplerSize.value.set(M.width,M.height),f.transmissionMap&&(m.transmissionMap.value=f.transmissionMap,e(f.transmissionMap,m.transmissionMapTransform)),m.thickness.value=f.thickness,f.thicknessMap&&(m.thicknessMap.value=f.thicknessMap,e(f.thicknessMap,m.thicknessMapTransform)),m.attenuationDistance.value=f.attenuationDistance,m.attenuationColor.value.copy(f.attenuationColor)),f.anisotropy>0&&(m.anisotropyVector.value.set(f.anisotropy*Math.cos(f.anisotropyRotation),f.anisotropy*Math.sin(f.anisotropyRotation)),f.anisotropyMap&&(m.anisotropyMap.value=f.anisotropyMap,e(f.anisotropyMap,m.anisotropyMapTransform))),m.specularIntensity.value=f.specularIntensity,m.specularColor.value.copy(f.specularColor),f.specularColorMap&&(m.specularColorMap.value=f.specularColorMap,e(f.specularColorMap,m.specularColorMapTransform)),f.specularIntensityMap&&(m.specularIntensityMap.value=f.specularIntensityMap,e(f.specularIntensityMap,m.specularIntensityMapTransform))}function g(m,f){f.matcap&&(m.matcap.value=f.matcap)}function v(m,f){let M=t.get(f).light;m.referencePosition.value.setFromMatrixPosition(M.matrixWorld),m.nearDistance.value=M.shadow.camera.near,m.farDistance.value=M.shadow.camera.far}return{refreshFogUniforms:n,refreshMaterialUniforms:s}}function Hx(i,t,e,n){let s={},r={};function a(M,C){let T=C.program;n.uniformBlockBinding(M,T,s[M.id])}function o(M,C){let T=s[M.id];T===void 0&&(g(M),T=l(M),s[M.id]=T,M.addEventListener("dispose",m));let R=C.program;n.updateUBOMapping(M,R);let A=t.render.frame;r[M.id]!==A&&(c(M),r[M.id]=A)}function l(M){let C=i.createBuffer(),T=M.__size,R=M.usage;return i.bindBuffer(i.UNIFORM_BUFFER,C),i.bufferData(i.UNIFORM_BUFFER,T,R),i.bindBuffer(i.UNIFORM_BUFFER,null),C}function c(M){let C=s[M.id],T=M.uniforms,R=M.__cache;i.bindBuffer(i.UNIFORM_BUFFER,C);for(let A=0,x=T.length;A<x;A++){let S=T[A];if(Array.isArray(S))for(let B=0,I=S.length;B<I;B++)d(S[B],A,B,R);else d(S,A,0,R)}i.bindBuffer(i.UNIFORM_BUFFER,null)}function d(M,C,T,R){if(h(M,C,T,R)===!0){let A=M.__offset,x=M.value;if(Array.isArray(x)){let S=0;for(let B=0;B<x.length;B++){let I=x[B],F=v(I,!0);p(I,M.__data,S),S+=F.storage/Float32Array.BYTES_PER_ELEMENT}}else p(x,M.__data,0);i.bufferSubData(i.UNIFORM_BUFFER,A,M.__data)}}function p(M,C,T){typeof M=="number"||typeof M=="boolean"?C[T]=M:M.isMatrix3?(C[T]=M.elements[0],C[T+1]=M.elements[1],C[T+2]=M.elements[2],C[T+3]=0,C[T+4]=M.elements[3],C[T+5]=M.elements[4],C[T+6]=M.elements[5],C[T+7]=0,C[T+8]=M.elements[6],C[T+9]=M.elements[7],C[T+10]=M.elements[8],C[T+11]=0):ArrayBuffer.isView(M)?C.set(M.subarray(0,C.length-T),T):M.toArray(C,T)}function h(M,C,T,R){let A=M.value,x=C+"_"+T;if(Array.isArray(A)){R[x]===void 0&&(R[x]=[]);let S=R[x],B=!1;for(let I=0;I<A.length;I++)u(A[I],S,I)===!0&&(B=!0);return B}return u(A,R,x)}function u(M,C,T){if(C[T]===void 0)return typeof M=="number"||typeof M=="boolean"?C[T]=M:ArrayBuffer.isView(M)?C[T]=M.slice():C[T]=M.clone(),!0;{let R=C[T];if(typeof M=="number"||typeof M=="boolean"){if(R!==M)return C[T]=M,!0}else{if(ArrayBuffer.isView(M))return!0;if(R.equals(M)===!1)return R.copy(M),!0}}return!1}function g(M){let C=M.uniforms,T=0,R=16;for(let x=0,S=C.length;x<S;x++){let B=Array.isArray(C[x])?C[x]:[C[x]];for(let I=0,F=B.length;I<F;I++){let V=B[I],K=Array.isArray(V.value)?V.value:[V.value],N=Array.isArray(C[x])||Array.isArray(V.value),W=T;for(let q=0,st=K.length;q<st;q++){let Y=K[q],nt=v(Y,N),it=T%R,wt=it%nt.boundary,kt=it+wt;T+=wt,kt!==0&&R-kt<nt.storage&&(T+=R-kt),q===0&&(W=T),T+=nt.storage}let j=V.type==="int"?Int32Array:V.type==="uint"?Uint32Array:Float32Array;V.__data=new j((T-W)/Float32Array.BYTES_PER_ELEMENT),V.__offset=W}}let A=T%R;return A>0&&(T+=R-A),M.__size=T,M.__cache={},this}function v(M,C){let T={boundary:0,storage:0};return typeof M=="number"||typeof M=="boolean"?(T.boundary=4,T.storage=4):M.isVector2?(T.boundary=8,T.storage=8):M.isVector3||M.isColor?(T.boundary=16,T.storage=12):M.isVector4?(T.boundary=16,T.storage=16):M.isMatrix3?(T.boundary=16,T.storage=48):M.isMatrix4?(T.boundary=16,T.storage=64):M.isTexture?Ft("WebGLRenderer: Texture samplers can not be part of an uniforms group."):ArrayBuffer.isView(M)?(T.boundary=16,T.storage=M.byteLength):Ft("WebGLRenderer: Unsupported uniform value type.",M),C===!0&&(T.boundary=16,T.storage=Math.ceil(T.storage/16)*16),T}function m(M){let C=M.target;C.removeEventListener("dispose",m),i.deleteBuffer(s[C.id]),delete s[C.id],delete r[C.id]}function f(){for(let M in s)i.deleteBuffer(s[M]);s={},r={}}return{bind:a,update:o,dispose:f}}var Wx=new Uint16Array([12469,15057,12620,14925,13266,14620,13807,14376,14323,13990,14545,13625,14713,13328,14840,12882,14931,12528,14996,12233,15039,11829,15066,11525,15080,11295,15085,10976,15082,10705,15073,10495,13880,14564,13898,14542,13977,14430,14158,14124,14393,13732,14556,13410,14702,12996,14814,12596,14891,12291,14937,11834,14957,11489,14958,11194,14943,10803,14921,10506,14893,10278,14858,9960,14484,14039,14487,14025,14499,13941,14524,13740,14574,13468,14654,13106,14743,12678,14818,12344,14867,11893,14889,11509,14893,11180,14881,10751,14852,10428,14812,10128,14765,9754,14712,9466,14764,13480,14764,13475,14766,13440,14766,13347,14769,13070,14786,12713,14816,12387,14844,11957,14860,11549,14868,11215,14855,10751,14825,10403,14782,10044,14729,9651,14666,9352,14599,9029,14967,12835,14966,12831,14963,12804,14954,12723,14936,12564,14917,12347,14900,11958,14886,11569,14878,11247,14859,10765,14828,10401,14784,10011,14727,9600,14660,9289,14586,8893,14508,8533,15111,12234,15110,12234,15104,12216,15092,12156,15067,12010,15028,11776,14981,11500,14942,11205,14902,10752,14861,10393,14812,9991,14752,9570,14682,9252,14603,8808,14519,8445,14431,8145,15209,11449,15208,11451,15202,11451,15190,11438,15163,11384,15117,11274,15055,10979,14994,10648,14932,10343,14871,9936,14803,9532,14729,9218,14645,8742,14556,8381,14461,8020,14365,7603,15273,10603,15272,10607,15267,10619,15256,10631,15231,10614,15182,10535,15118,10389,15042,10167,14963,9787,14883,9447,14800,9115,14710,8665,14615,8318,14514,7911,14411,7507,14279,7198,15314,9675,15313,9683,15309,9712,15298,9759,15277,9797,15229,9773,15166,9668,15084,9487,14995,9274,14898,8910,14800,8539,14697,8234,14590,7790,14479,7409,14367,7067,14178,6621,15337,8619,15337,8631,15333,8677,15325,8769,15305,8871,15264,8940,15202,8909,15119,8775,15022,8565,14916,8328,14804,8009,14688,7614,14569,7287,14448,6888,14321,6483,14088,6171,15350,7402,15350,7419,15347,7480,15340,7613,15322,7804,15287,7973,15229,8057,15148,8012,15046,7846,14933,7611,14810,7357,14682,7069,14552,6656,14421,6316,14251,5948,14007,5528,15356,5942,15356,5977,15353,6119,15348,6294,15332,6551,15302,6824,15249,7044,15171,7122,15070,7050,14949,6861,14818,6611,14679,6349,14538,6067,14398,5651,14189,5311,13935,4958,15359,4123,15359,4153,15356,4296,15353,4646,15338,5160,15311,5508,15263,5829,15188,6042,15088,6094,14966,6001,14826,5796,14678,5543,14527,5287,14377,4985,14133,4586,13869,4257,15360,1563,15360,1642,15358,2076,15354,2636,15341,3350,15317,4019,15273,4429,15203,4732,15105,4911,14981,4932,14836,4818,14679,4621,14517,4386,14359,4156,14083,3795,13808,3437,15360,122,15360,137,15358,285,15355,636,15344,1274,15322,2177,15281,2765,15215,3223,15120,3451,14995,3569,14846,3567,14681,3466,14511,3305,14344,3121,14037,2800,13753,2467,15360,0,15360,1,15359,21,15355,89,15346,253,15325,479,15287,796,15225,1148,15133,1492,15008,1749,14856,1882,14685,1886,14506,1783,14324,1608,13996,1398,13702,1183]),On=null;function Xx(){return On===null&&(On=new ha(Wx,16,16,gi,Rn),On.name="DFG_LUT",On.minFilter=en,On.magFilter=en,On.wrapS=Ln,On.wrapT=Ln,On.generateMipmaps=!1,On.needsUpdate=!0),On}var yo=class{constructor(t={}){let{canvas:e=qh(),context:n=null,depth:s=!0,stencil:r=!1,alpha:a=!1,antialias:o=!1,premultipliedAlpha:l=!0,preserveDrawingBuffer:c=!1,powerPreference:d="default",failIfMajorPerformanceCaveat:p=!1,reversedDepthBuffer:h=!1,outputBufferType:u=an}=t;this.isWebGLRenderer=!0;let g;if(n!==null){if(typeof WebGLRenderingContext<"u"&&n instanceof WebGLRenderingContext)throw new Error("THREE.WebGLRenderer: WebGL 1 is not supported since r163.");g=n.getContextAttributes().alpha}else g=a;let v=u,m=new Set([Ba,Oa,Fa]),f=new Set([an,An,fs,Ui,Da,Ua]),M=new Uint32Array(4),C=new Int32Array(4),T={textures:[],min:[],max:[],resolution:[]},R=null,A=null,x=[],S=[],B=null;this.domElement=e,this.debug={checkShaderErrors:!0,diagnostics:{keywords:!1},onShaderError:null},this.autoClear=!0,this.autoClearColor=!0,this.autoClearDepth=!0,this.autoClearStencil=!0,this.sortObjects=!0,this.clippingPlanes=[],this.localClippingEnabled=!1,this.toneMapping=Fn,this.toneMappingExposure=1,this.transmissionResolutionScale=1;let I=this,F=!1,V=null,K=null,N=null,W=null;this._outputColorSpace=Qe;let j=0,q=0,st=null,Y=-1,nt=null,it=new be,wt=new be,kt=null,$=new Ht(0),xt=0,vt=e.width,Et=e.height,yt=1,Xt=null,we=null,Ot=new be(0,0,vt,Et),ae=new be(0,0,vt,Et),oe=!1,Yt=new ci,Te=new da,xe=!1,Pe=!1,_e=new ye,ln=new O,Ee=new be,Ke={background:null,fog:null,environment:null,overrideMaterial:null,isScene:!0},ot=!1;function $t(){return st===null?yt:1}let D=n;function Ne(y,L){return e.getContext(y,L)}let de,me,_t,Me,Lt,Bt,w,_,z,at,et,ht,mt,J,Q,ut,P,tt,Z,ft,ct,dt,Nt;try{let y={alpha:!0,depth:s,stencil:r,antialias:o,premultipliedAlpha:l,preserveDrawingBuffer:c,powerPreference:d,failIfMajorPerformanceCaveat:p};if("setAttribute"in e&&e.setAttribute("data-engine",`three.js r${"187"}`),e.addEventListener("webglcontextlost",Dt,!1),e.addEventListener("webglcontextrestored",Zt,!1),e.addEventListener("webglcontextcreationerror",bt,!1),D===null){let L="webgl2";if(D=Ne(L,y),D===null)throw Ne(L)?new Error("THREE.WebGLRenderer: Error creating WebGL context with your selected attributes."):new Error("THREE.WebGLRenderer: Error creating WebGL context.")}Kt()}catch(y){throw e.removeEventListener("webglcontextlost",Dt,!1),e.removeEventListener("webglcontextrestored",Zt,!1),e.removeEventListener("webglcontextcreationerror",bt,!1),zt("WebGLRenderer: "+y.message),y}function Kt(){de=new n0(D),de.init(),ct=new Bx(D,de),me=new Xg(D,de,t,ct),_t=new Fx(D,de),me.reversedDepthBuffer&&h&&_t.buffers.depth.setReversed(!0),K=D.createFramebuffer(),N=D.createFramebuffer(),W=D.createFramebuffer(),Me=new r0(D),Lt=new Mx,Bt=new Ox(D,de,_t,Lt,me,ct,Me),w=new e0(I),_=new op(D),dt=new Hg(D,_),z=new i0(D,_,Me,dt),at=new o0(D,z,_,dt,Me),tt=new a0(D,me,Bt),Q=new qg(Lt),et=new bx(I,w,de,me,dt,Q),ht=new Vx(I,Lt),mt=new wx,J=new Px(de),P=new Vg(I,w,_t,at,g,l),ut=new Ux(I,at,me),Nt=new Hx(D,Me,me,_t),Z=new Wg(D,de,Me),ft=new s0(D,de,Me),Me.programs=et.programs,I.capabilities=me,I.extensions=de,I.properties=Lt,I.renderLists=mt,I.shadowMap=ut,I.state=_t,I.info=Me}v!==an&&(B=new c0(v,e.width,e.height,o,s,r));let lt=new jl(I,D);this.xr=lt,this.getContext=function(){return D},this.getContextAttributes=function(){return D.getContextAttributes()},this.forceContextLoss=function(){let y=de.get("WEBGL_lose_context");y&&y.loseContext()},this.forceContextRestore=function(){let y=de.get("WEBGL_lose_context");y&&y.restoreContext()},this.getPixelRatio=function(){return yt},this.setPixelRatio=function(y){y!==void 0&&(yt=y,this.setSize(vt,Et,!1))},this.getSize=function(y){return y.set(vt,Et)},this.setSize=function(y,L,X=!0){if(lt.isPresenting){Ft("WebGLRenderer: Can't change size while VR device is presenting.");return}vt=y,Et=L,e.width=Math.floor(y*yt),e.height=Math.floor(L*yt),X===!0&&(e.style.width=y+"px",e.style.height=L+"px"),B!==null&&B.setSize(e.width,e.height),this.setViewport(0,0,y,L)},this.getDrawingBufferSize=function(y){return y.set(vt*yt,Et*yt).floor()},this.setDrawingBufferSize=function(y,L,X){vt=y,Et=L,yt=X,e.width=Math.floor(y*X),e.height=Math.floor(L*X),this.setViewport(0,0,y,L)},this.setEffects=function(y){if(v===an){zt("WebGLRenderer: setEffects() requires outputBufferType set to HalfFloatType or FloatType.");return}if(y){for(let L=0;L<y.length;L++)if(y[L].isOutputPass===!0){Ft("WebGLRenderer: OutputPass is not needed in setEffects(). Tone mapping and color space conversion are applied automatically.");break}}B.setEffects(y||[])},this.getCurrentViewport=function(y){return y.copy(it)},this.getViewport=function(y){return y.copy(Ot)},this.setViewport=function(y,L,X,k){y.isVector4?Ot.set(y.x,y.y,y.z,y.w):Ot.set(y,L,X,k),_t.viewport(it.copy(Ot).multiplyScalar($t()).round())},this.getScissor=function(y){return y.copy(ae)},this.setScissor=function(y,L,X,k){y.isVector4?ae.set(y.x,y.y,y.z,y.w):ae.set(y,L,X,k),_t.scissor(wt.copy(ae).multiplyScalar($t()).round())},this.getScissorTest=function(){return oe},this.setScissorTest=function(y){_t.setScissorTest(oe=y)},this.setOpaqueSort=function(y){Xt=y},this.setTransparentSort=function(y){we=y},this.getClearColor=function(y){return y.copy(P.getClearColor())},this.setClearColor=function(){P.setClearColor(...arguments)},this.getClearAlpha=function(){return P.getClearAlpha()},this.setClearAlpha=function(){P.setClearAlpha(...arguments)},this.clear=function(y=!0,L=!0,X=!0){let k=0;if(y){let G=!1;if(st!==null){let gt=st.texture.format;G=m.has(gt)}if(G){let gt=st.texture.type,Tt=f.has(gt),pt=P.getClearColor(),St=P.getClearAlpha(),Rt=pt.r,qt=pt.g,te=pt.b;Tt?(M[0]=Rt,M[1]=qt,M[2]=te,M[3]=St,D.clearBufferuiv(D.COLOR,0,M)):(C[0]=Rt,C[1]=qt,C[2]=te,C[3]=St,D.clearBufferiv(D.COLOR,0,C))}else k|=D.COLOR_BUFFER_BIT}L&&(k|=D.DEPTH_BUFFER_BIT,this.state.buffers.depth.setMask(!0)),X&&(k|=D.STENCIL_BUFFER_BIT,this.state.buffers.stencil.setMask(4294967295)),k!==0&&D.clear(k)},this.clearColor=function(){this.clear(!0,!1,!1)},this.clearDepth=function(){this.clear(!1,!0,!1)},this.clearStencil=function(){this.clear(!1,!1,!0)},this.setNodesHandler=function(y){y.setRenderer(this),V=y},this.dispose=function(){e.removeEventListener("webglcontextlost",Dt,!1),e.removeEventListener("webglcontextrestored",Zt,!1),e.removeEventListener("webglcontextcreationerror",bt,!1),P.dispose(),mt.dispose(),J.dispose(),Bt.dispose(),Lt.dispose(),w.dispose(),at.dispose(),z.dispose(),dt.dispose(),Nt.dispose(),et.dispose(),lt.dispose(),lt.removeEventListener("sessionstart",cc),lt.removeEventListener("sessionend",hc),vi.stop()};function Dt(y){y.preventDefault(),Dl("WebGLRenderer: Context Lost."),F=!0}function Zt(){Dl("WebGLRenderer: Context Restored."),F=!1;let y=Me.autoReset,L=ut.enabled,X=ut.autoUpdate,k=ut.needsUpdate,G=ut.type;Kt(),Me.autoReset=y,ut.enabled=L,ut.autoUpdate=X,ut.needsUpdate=k,ut.type=G}function bt(y){zt("WebGLRenderer: A WebGL context could not be created. Reason: ",y.statusMessage)}function ue(y){let L=y.target;L.removeEventListener("dispose",ue),Ue(L)}function Ue(y){ei(y),Lt.remove(y)}function ei(y){let L=Lt.get(y).programs;L!==void 0&&(L.forEach(function(X){et.releaseProgram(X)}),y.isShaderMaterial&&et.releaseShaderCache(y))}this.renderBufferDirect=function(y,L,X,k,G,gt){L===null&&(L=Ke);let Tt=G.isMesh&&G.matrixWorld.determinantAffine()<0,pt=du(y,L,X,k,G);_t.setMaterial(k,Tt);let St=X.index,Rt=1;if(k.wireframe===!0){if(St=z.getWireframeAttribute(X),St===void 0)return;Rt=2}let qt=X.drawRange,te=X.attributes.position,At=qt.start*Rt,ee=(qt.start+qt.count)*Rt;gt!==null&&(At=Math.max(At,gt.start*Rt),ee=Math.min(ee,(gt.start+gt.count)*Rt)),St!==null?(At=Math.max(At,0),ee=Math.min(ee,St.count)):te!=null&&(At=Math.max(At,0),ee=Math.min(ee,te.count));let Ce=ee-At;if(Ce<0||Ce===1/0)return;dt.setup(G,k,pt,X,St);let ge,fe=Z;if(St!==null&&(ge=_.get(St),fe=ft,fe.setIndex(ge)),G.isMesh)k.wireframe===!0?(_t.setLineWidth(k.wireframeLinewidth*$t()),fe.setMode(D.LINES)):fe.setMode(D.TRIANGLES);else if(G.isLine){let We=k.linewidth;We===void 0&&(We=1),_t.setLineWidth(We*$t()),G.isLineSegments?fe.setMode(D.LINES):G.isLineLoop?fe.setMode(D.LINE_LOOP):fe.setMode(D.LINE_STRIP)}else G.isPoints?fe.setMode(D.POINTS):G.isSprite&&fe.setMode(D.TRIANGLES);if(G.isBatchedMesh)if(de.get("WEBGL_multi_draw"))fe.renderMultiDraw(G._multiDrawStarts,G._multiDrawCounts,G._multiDrawCount);else{let We=G._multiDrawStarts,Ct=G._multiDrawCounts,Je=G._multiDrawCount,le=St?_.get(St).bytesPerElement:1,yi=Lt.get(k).currentProgram.getUniforms();for(let Xe=0;Xe<Je;Xe++)yi.setValue(D,"_gl_DrawID",Xe),fe.render(We[Xe]/le,Ct[Xe])}else if(G.isInstancedMesh)fe.renderInstances(At,Ce,G.count);else if(X.isInstancedBufferGeometry){let We=X._maxInstanceCount!==void 0?X._maxInstanceCount:1/0,Ct=Math.min(X.instanceCount,We);fe.renderInstances(At,Ce,Ct)}else fe.render(At,Ce)};function lc(y,L,X,k){V!==null&&y.isNodeMaterial&&V.setObject(k,y),xe===!0&&Q.setState(y,X,!1),y.transparent===!0&&y.side===yn&&y.forceSinglePass===!1?(y.side=nn,y.needsUpdate=!0,vs(y,L,k),y.side=mi,y.needsUpdate=!0,vs(y,L,k),y.side=yn):vs(y,L,k)}this.compile=function(y,L,X=null){X===null&&(X=y),V!==null&&V.renderStart(y,L,X),A=J.get(X),A.init(L),S.push(A),X.traverseVisible(function(G){G.isLight&&G.layers.test(L.layers)&&(A.pushLight(G),G.castShadow&&A.pushShadow(G))}),y!==X&&y.traverseVisible(function(G){G.isLight&&G.layers.test(L.layers)&&(A.pushLight(G),G.castShadow&&A.pushShadow(G))}),A.setupLights(),V!==null&&V.updateLights(A.state.lightsArray),Pe=this.localClippingEnabled,xe=Q.init(this.clippingPlanes,Pe),xe===!0&&Q.setGlobalState(this.clippingPlanes,L),V!==null&&ut.render(A.state.shadowsArray,X,L);let k=new Set;return y.traverse(function(G){if(!(G.isMesh||G.isPoints||G.isLine||G.isSprite))return;let gt=G.material;if(gt)if(Array.isArray(gt))for(let Tt=0;Tt<gt.length;Tt++){let pt=gt[Tt];lc(pt,X,L,G),k.add(pt)}else lc(gt,X,L,G),k.add(gt)}),A=S.pop(),V!==null&&V.renderEnd(),k},this.compileAsync=function(y,L,X=null){let k=this.compile(y,L,X);return new Promise(G=>{function gt(){if(k.forEach(function(Tt){let St=Lt.get(Tt).currentProgram;(St===void 0||St.isReady())&&k.delete(Tt)}),k.size===0){G(y);return}setTimeout(gt,10)}de.get("KHR_parallel_shader_compile")!==null?gt():setTimeout(gt,10)})};let Eo=null;function cu(y){Eo&&Eo(y)}function cc(){vi.stop()}function hc(){vi.start()}let vi=new Sd;vi.setAnimationLoop(cu),typeof self<"u"&&vi.setContext(self),this.setAnimationLoop=function(y){Eo=y,lt.setAnimationLoop(y),y===null?vi.stop():vi.start()},lt.addEventListener("sessionstart",cc),lt.addEventListener("sessionend",hc),this.render=function(y,L){if(L!==void 0&&L.isCamera!==!0){zt("WebGLRenderer.render: camera is not an instance of THREE.Camera.");return}if(F===!0)return;V!==null&&V.renderStart(y,L);let X=lt.enabled===!0&&lt.isPresenting===!0,k=B!==null&&(st===null||X)&&B.begin(I,st);if(y.matrixWorldAutoUpdate===!0&&y.updateMatrixWorld(),L.parent===null&&L.matrixWorldAutoUpdate===!0&&L.updateMatrixWorld(),lt.enabled===!0&&lt.isPresenting===!0&&(B===null||B.isCompositing()===!1)&&(lt.cameraAutoUpdate===!0&&lt.updateCamera(L),L=lt.getCamera()),y.isScene===!0&&y.onBeforeRender(I,y,L,st),A=J.get(y,S.length),A.init(L),A.state.textureUnits=Bt.getTextureUnits(),S.push(A),_e.multiplyMatrices(L.projectionMatrix,L.matrixWorldInverse),L.isArrayCamera?Te.setFromArrayCamera(L):Yt.setFromProjectionMatrix(_e,_n,L.reversedDepth),Pe=this.localClippingEnabled,xe=Q.init(this.clippingPlanes,Pe),R=mt.get(y,x.length),R.init(),x.push(R),this.info.render.frame++,lt.enabled===!0&&lt.isPresenting===!0){let Tt=I.xr.getDepthSensingMesh();Tt!==null&&Ao(Tt,L,-1/0,I.sortObjects)}Ao(y,L,0,I.sortObjects),R.finish(),V!==null&&V.updateLights(A.state.lightsArray),I.sortObjects===!0&&R.sort(Xt,we),ot=lt.enabled===!1||lt.isPresenting===!1||lt.hasDepthSensing()===!1,ot&&P.addToRenderList(R,y),this.info.autoReset===!0&&this.info.reset(),xe===!0&&Q.beginShadows();let G=A.state.shadowsArray;if(ut.render(G,y,L),xe===!0&&Q.endShadows(),(k&&B.hasRenderPass())===!1){let Tt=R.opaque,pt=R.transmissive;if(A.setupLights(),L.isArrayCamera){let St=L.cameras;if(pt.length>0)for(let Rt=0,qt=St.length;Rt<qt;Rt++){let te=St[Rt];uc(Tt,pt,y,te)}ot&&P.render(y);for(let Rt=0,qt=St.length;Rt<qt;Rt++){let te=St[Rt];dc(R,y,te,te.viewport)}}else pt.length>0&&uc(Tt,pt,y,L),ot&&P.render(y),dc(R,y,L)}st!==null&&q===0&&(Bt.updateMultisampleRenderTarget(st),Bt.updateRenderTargetMipmap(st)),k&&B.end(I),y.isScene===!0&&y.onAfterRender(I,y,L),dt.resetDefaultState(),Y=-1,nt=null,S.pop(),S.length>0?(A=S[S.length-1],Bt.setTextureUnits(A.state.textureUnits),xe===!0&&Q.setGlobalState(I.clippingPlanes,A.state.camera)):A=null,x.pop(),x.length>0?R=x[x.length-1]:R=null,V!==null&&V.renderEnd()};function Ao(y,L,X,k){if(y.visible===!1)return;if(y.layers.test(L.layers)){if(y.isGroup)X=y.renderOrder;else if(y.isLOD)y.autoUpdate===!0&&y.update(L);else if(y.isLight)A.pushLight(y),y.castShadow&&A.pushShadow(y);else if(y.isSprite){let Tt=L.isArrayCamera?Te:Yt;if(!y.frustumCulled||y.intersectsFrustum(Tt)){k&&Ee.setFromMatrixPosition(y.matrixWorld).applyMatrix4(_e);let pt=at.update(y),St=y.material;St.visible&&R.push(y,pt,St,X,Ee.z,null,L)}}else if(y.isMesh||y.isLine||y.isPoints){let Tt=L.isArrayCamera?Te:Yt;if(!y.frustumCulled||y.intersectsFrustum(Tt)){let pt=at.update(y),St=y.material;if(k&&(y.boundingSphere!==void 0?(y.boundingSphere===null&&y.computeBoundingSphere(),Ee.copy(y.boundingSphere.center)):(pt.boundingSphere===null&&pt.computeBoundingSphere(),Ee.copy(pt.boundingSphere.center)),Ee.applyMatrix4(y.matrixWorld).applyMatrix4(_e)),Array.isArray(St)){let Rt=pt.groups;for(let qt=0,te=Rt.length;qt<te;qt++){let At=Rt[qt],ee=St[At.materialIndex];ee&&ee.visible&&R.push(y,pt,ee,X,Ee.z,At,L)}}else St.visible&&R.push(y,pt,St,X,Ee.z,null,L)}}}let gt=y.children;for(let Tt=0,pt=gt.length;Tt<pt;Tt++)Ao(gt[Tt],L,X,k)}function dc(y,L,X,k){let{opaque:G,transmissive:gt,transparent:Tt}=y;A.setupLightsView(X),xe===!0&&Q.setGlobalState(I.clippingPlanes,X),k&&_t.viewport(it.copy(k)),G.length>0&&ur(G,L,X),gt.length>0&&ur(gt,L,X),Tt.length>0&&ur(Tt,L,X),_t.buffers.depth.setTest(!0),_t.buffers.depth.setMask(!0),_t.buffers.color.setMask(!0),_t.setPolygonOffset(!1)}function uc(y,L,X,k){if((X.isScene===!0?X.overrideMaterial:null)!==null)return;if(A.state.transmissionRenderTarget[k.id]===void 0){let At=de.has("EXT_color_buffer_half_float")||de.has("EXT_color_buffer_float");A.state.transmissionRenderTarget[k.id]=new fn(1,1,{generateMipmaps:!0,type:At?Rn:an,minFilter:jn,samples:Math.max(4,me.samples),stencilBuffer:r,resolveDepthBuffer:!1,resolveStencilBuffer:!1,storeMultisampledDepthBuffer:!1,storeMultisampledStencilBuffer:!1,colorSpace:ne.workingColorSpace})}let gt=A.state.transmissionRenderTarget[k.id],Tt=k.viewport||it;gt.setSize(Tt.z*I.transmissionResolutionScale,Tt.w*I.transmissionResolutionScale);let pt=I.getRenderTarget(),St=I.getActiveCubeFace(),Rt=I.getActiveMipmapLevel();I.setRenderTarget(gt),I.getClearColor($),xt=I.getClearAlpha(),xt<1&&I.setClearColor(16777215,.5),I.clear(),ot&&P.render(X);let qt=I.toneMapping;I.toneMapping=Fn;let te=k.viewport;if(k.viewport!==void 0&&(k.viewport=void 0),A.setupLightsView(k),xe===!0&&Q.setGlobalState(I.clippingPlanes,k),ur(y,X,k),Bt.updateMultisampleRenderTarget(gt),Bt.updateRenderTargetMipmap(gt),de.has("WEBGL_multisampled_render_to_texture")===!1){let At=!1;for(let ee=0,Ce=L.length;ee<Ce;ee++){let ge=L[ee],{object:fe,geometry:We,material:Ct,group:Je}=ge;if(Ct.side===yn&&fe.layers.test(k.layers)){let le=Ct.side;Ct.side=nn,Ct.needsUpdate=!0,fc(fe,X,k,We,Ct,Je),Ct.side=le,Ct.needsUpdate=!0,At=!0}}At===!0&&(Bt.updateMultisampleRenderTarget(gt),Bt.updateRenderTargetMipmap(gt))}I.setRenderTarget(pt,St,Rt),I.setClearColor($,xt),te!==void 0&&(k.viewport=te),I.toneMapping=qt}function ur(y,L,X){let k=L.isScene===!0?L.overrideMaterial:null;for(let G=0,gt=y.length;G<gt;G++){let Tt=y[G],{object:pt,geometry:St,group:Rt}=Tt,qt=Tt.material;qt.allowOverride===!0&&k!==null&&(qt=k),pt.layers.test(X.layers)&&fc(pt,L,X,St,qt,Rt)}}function fc(y,L,X,k,G,gt){V!==null&&G.isNodeMaterial&&V.setObject(y,G),y.onBeforeRender(I,L,X,k,G,gt),y.modelViewMatrix.multiplyMatrices(X.matrixWorldInverse,y.matrixWorld),y.normalMatrix.getNormalMatrix(y.modelViewMatrix),G.onBeforeRender(I,L,X,k,y,gt),G.transparent===!0&&G.side===yn&&G.forceSinglePass===!1?(G.side=nn,G.needsUpdate=!0,I.renderBufferDirect(X,L,k,G,y,gt),G.side=mi,G.needsUpdate=!0,I.renderBufferDirect(X,L,k,G,y,gt),G.side=yn):I.renderBufferDirect(X,L,k,G,y,gt),y.onAfterRender(I,L,X,k,G,gt)}function pc(y){let L=0;for(let X of y)X.texture!==null&&L++;return L}function vs(y,L,X){L.isScene!==!0&&(L=Ke);let k=Lt.get(y),G=A.state.lights,gt=A.state.shadowsArray,Tt=G.state.version,pt=et.getParameters(y,G.state,gt,L,X,A.state.lightProbeGridArray),St=et.getProgramCacheKey(pt),Rt=k.programs;k.environment=y.isMeshStandardMaterial||y.isMeshLambertMaterial||y.isMeshPhongMaterial?L.environment:null,k.fog=L.fog;let qt=y.isMeshStandardMaterial||y.isMeshLambertMaterial&&!y.envMap||y.isMeshPhongMaterial&&!y.envMap;k.envMap=w.get(y.envMap||k.environment,qt),k.envMapRotation=k.environment!==null&&y.envMap===null?L.environmentRotation:y.envMapRotation,Rt===void 0&&(y.addEventListener("dispose",ue),Rt=new Map,k.programs=Rt,k.programVariants=new Map);let te=Rt.get(St);if(te!==void 0){if(k.currentProgram===te&&k.lightsStateVersion===Tt)return gc(y,pt),te}else pt.uniforms=et.getUniforms(y),V!==null&&y.isNodeMaterial&&V.build(y,X,pt),y.onBeforeCompile(pt,I),te=et.acquireProgram(pt,St),Rt.set(St,te),k.uniforms=pt.uniforms;let At=k.uniforms;return(!y.isShaderMaterial&&!y.isRawShaderMaterial||y.clipping===!0)&&(At.clippingPlanes=Q.uniform),gc(y,pt),k.needsLights=fu(y),k.lightsStateVersion=Tt,k.needsLights&&(At.ambientLightColor.value=G.state.ambient,At.lightProbe.value=G.state.probe,At.sunLights.value=G.state.sun,At.sunLightShadows.value=G.state.sunShadow,At.directionalLights.value=G.state.directional,At.directionalLightShadows.value=G.state.directionalShadow,At.spotLights.value=G.state.spot,At.spotLightShadows.value=G.state.spotShadow,At.rectAreaLights.value=G.state.rectArea,At.ltc_1.value=G.state.rectAreaLTC1,At.ltc_2.value=G.state.rectAreaLTC2,At.pointLights.value=G.state.point,At.pointLightShadows.value=G.state.pointShadow,At.hemisphereLights.value=G.state.hemi,At.sunShadowMatrix.value=G.state.sunShadowMatrix,At.sunShadowCascade.value=G.state.sunShadowCascade,At.directionalShadowMatrix.value=G.state.directionalShadowMatrix,At.spotLightMatrix.value=G.state.spotLightMatrix,At.spotLightMap.value=G.state.spotLightMap,At.pointShadowMatrix.value=G.state.pointShadowMatrix),k.numLightProbeGrids=pc(A.state.lightProbeGridArray),k.currentProgram=te,k.uniformsList=null,te}function hu(y,L,X,k,G){let gt=Lt.get(y),Tt=gt.currentProgram.id+","+k+","+G,pt=gt.programVariants.get(Tt);return pt===void 0?(pt=vs(y,L,X),gt.programVariants.set(Tt,pt)):(gt.currentProgram=pt,gt.uniformsList=null,gt.outputColorSpace=k,gt.toneMapping=G),pt}function mc(y){if(y.uniformsList===null){let L=y.currentProgram.getUniforms();y.uniformsList=ms.seqWithValue(L.seq,y.uniforms)}return y.uniformsList}function gc(y,L){let X=Lt.get(y);X.outputColorSpace=L.outputColorSpace,X.batching=L.batching,X.batchingColor=L.batchingColor,X.instancing=L.instancing,X.instancingColor=L.instancingColor,X.instancingMorph=L.instancingMorph,X.skinning=L.skinning,X.morphTargets=L.morphTargets,X.morphNormals=L.morphNormals,X.morphColors=L.morphColors,X.morphTargetsCount=L.morphTargetsCount,X.numClippingPlanes=L.numClippingPlanes,X.numIntersection=L.numClipIntersection,X.vertexAlphas=L.vertexAlphas,X.vertexTangents=L.vertexTangents,X.toneMapping=L.toneMapping}function du(y,L,X,k,G){L.isScene!==!0&&(L=Ke),Bt.resetTextureUnits();let gt=L.fog,Tt=k.isMeshStandardMaterial||k.isMeshLambertMaterial||k.isMeshPhongMaterial?L.environment:null,pt=st===null?I.outputColorSpace:st.isXRRenderTarget===!0?st.texture.colorSpace:ne.workingColorSpace,St=k.isMeshStandardMaterial||k.isMeshLambertMaterial&&!k.envMap||k.isMeshPhongMaterial&&!k.envMap,Rt=w.get(k.envMap||Tt,St),qt=k.vertexColors===!0&&!!X.attributes.color&&X.attributes.color.itemSize===4,te=!!X.attributes.tangent&&(!!k.normalMap||k.anisotropy>0),At=!!X.morphAttributes.position,ee=!!X.morphAttributes.normal,Ce=!!X.morphAttributes.color,ge=Fn;k.toneMapped&&(st===null||st.isXRRenderTarget===!0)&&(ge=I.toneMapping);let fe=X.morphAttributes.position||X.morphAttributes.normal||X.morphAttributes.color,We=fe!==void 0?fe.length:0,Ct=Lt.get(k),Je=A.state.lights;if(xe===!0&&(Pe===!0||y!==nt)){let Se=y===nt&&k.id===Y;Q.setState(k,y,Se)}let le=!1,yi=!1;k.version===Ct.__version?Ct.needsLights&&Ct.lightsStateVersion!==Je.state.version||G.isBatchedMesh&&Ct.batching===!1||!G.isBatchedMesh&&Ct.batching===!0||G.isBatchedMesh&&Ct.batchingColor===!0&&G._colorsTexture===null||G.isBatchedMesh&&Ct.batchingColor===!1&&G._colorsTexture!==null||G.isInstancedMesh&&Ct.instancing===!1||!G.isInstancedMesh&&Ct.instancing===!0||G.isSkinnedMesh&&Ct.skinning===!1||!G.isSkinnedMesh&&Ct.skinning===!0||G.isInstancedMesh&&Ct.instancingColor===!0&&G.instanceColor===null||G.isInstancedMesh&&Ct.instancingColor===!1&&G.instanceColor!==null||G.isInstancedMesh&&Ct.instancingMorph===!0&&G.morphTexture===null||G.isInstancedMesh&&Ct.instancingMorph===!1&&G.morphTexture!==null||Ct.envMap!==Rt||k.fog===!0&&Ct.fog!==gt||Ct.numClippingPlanes!==void 0&&(Ct.numClippingPlanes!==Q.numPlanes||Ct.numIntersection!==Q.numIntersection)||Ct.vertexAlphas!==qt||Ct.vertexTangents!==te||Ct.morphTargets!==At||Ct.morphNormals!==ee||Ct.morphColors!==Ce||Ct.morphTargetsCount!==We||Ct.numLightProbeGrids!==pc(A.state.lightProbeGridArray)?le=!0:(Ct.outputColorSpace!==pt||Ct.toneMapping!==ge)&&(yi=!0):(le=!0,Ct.__version=k.version);let Xe=Ct.currentProgram;(le===!0||yi===!0)&&(Xe=yi===!0?hu(k,L,G,pt,ge):vs(k,L,G),V&&k.isNodeMaterial&&V.onUpdateProgram(k,Xe,Ct));let fr=!1,ni=!1,bi=!1,se=Xe.getUniforms(),ke=Ct.uniforms;if(_t.useProgram(Xe.program)&&(fr=!0,ni=!0,bi=!0),k.id!==Y&&(Y=k.id,ni=!0),fr||nt!==y){_t.buffers.depth.getReversed()&&y.reversedDepth!==!0&&(y._reversedDepth=!0,y.updateProjectionMatrix()),se.setValue(D,"projectionMatrix",y.projectionMatrix),se.setValue(D,"viewMatrix",y.matrixWorldInverse);let Fe=se.map.cameraPosition;Fe!==void 0&&Fe.setValue(D,ln.setFromMatrixPosition(y.matrixWorld)),me.logarithmicDepthBuffer&&se.setValue(D,"logDepthBufFC",2/(Math.log(y.far+1)/Math.LN2)),(k.isMeshPhongMaterial||k.isMeshToonMaterial||k.isMeshLambertMaterial||k.isMeshBasicMaterial||k.isMeshStandardMaterial||k.isShaderMaterial)&&se.setValue(D,"isOrthographic",y.isOrthographicCamera===!0),nt!==y&&(nt=y,ni=!0,bi=!0)}if(Ct.needsLights&&(Je.state.sunShadowMap.length>0&&se.setValue(D,"sunShadowMap",Je.state.sunShadowMap,Bt),Je.state.directionalShadowMap.length>0&&se.setValue(D,"directionalShadowMap",Je.state.directionalShadowMap,Bt),Je.state.spotShadowMap.length>0&&se.setValue(D,"spotShadowMap",Je.state.spotShadowMap,Bt),Je.state.pointShadowMap.length>0&&se.setValue(D,"pointShadowMap",Je.state.pointShadowMap,Bt)),G.isSkinnedMesh){se.setOptional(D,G,"bindMatrix"),se.setOptional(D,G,"bindMatrixInverse");let Se=G.skeleton;Se&&(Se.boneTexture===null&&Se.computeBoneTexture(),se.setValue(D,"boneTexture",Se.boneTexture,Bt))}G.isBatchedMesh&&(se.setOptional(D,G,"batchingTexture"),se.setValue(D,"batchingTexture",G._matricesTexture,Bt),se.setOptional(D,G,"batchingIdTexture"),se.setValue(D,"batchingIdTexture",G._indirectTexture,Bt),se.setOptional(D,G,"batchingColorTexture"),G._colorsTexture!==null&&se.setValue(D,"batchingColorTexture",G._colorsTexture,Bt));let bn=X.morphAttributes;if((bn.position!==void 0||bn.normal!==void 0||bn.color!==void 0)&&tt.update(G,X,Xe),(ni||Ct.receiveShadow!==G.receiveShadow)&&(Ct.receiveShadow=G.receiveShadow,se.setValue(D,"receiveShadow",G.receiveShadow)),(k.isMeshStandardMaterial||k.isMeshLambertMaterial||k.isMeshPhongMaterial)&&k.envMap===null&&L.environment!==null&&(ke.envMapIntensity.value=L.environmentIntensity),ke.dfgLUT!==void 0&&(ke.dfgLUT.value=Xx()),ni){if(se.setValue(D,"toneMappingExposure",I.toneMappingExposure),Ct.needsLights&&uu(ke,bi),gt&&k.fog===!0&&ht.refreshFogUniforms(ke,gt),ht.refreshMaterialUniforms(ke,k,yt,Et,A.state.transmissionRenderTarget[y.id]),Ct.needsLights&&Ct.numLightProbeGrids>0){let Se=T,Fe=0;for(let kn of A.state.lightProbeGridArray)kn.texture!==null&&(Se.textures[Fe]=kn.texture,Se.min[Fe]=kn.boundingBox.min,Se.max[Fe]=kn.boundingBox.max,Se.resolution[Fe]=kn.resolution,Fe++);for(let kn in Se)Se[kn].length=Fe;ke.probesSH.value=Se.textures,ke.probesMin.value=Se.min,ke.probesMax.value=Se.max,ke.probesResolution.value=Se.resolution}ms.upload(D,mc(Ct),ke,Bt)}if(k.isShaderMaterial&&k.uniformsNeedUpdate===!0&&(ms.upload(D,mc(Ct),ke,Bt),k.uniformsNeedUpdate=!1),k.isSpriteMaterial&&se.setValue(D,"center",G.center),se.setValue(D,"modelViewMatrix",G.modelViewMatrix),se.setValue(D,"normalMatrix",G.normalMatrix),se.setValue(D,"modelMatrix",G.matrixWorld),k.uniformsGroups!==void 0){let Se=k.uniformsGroups;for(let Fe=0,kn=Se.length;Fe<kn;Fe++){let _c=Se[Fe];Nt.update(_c,Xe),Nt.bind(_c,Xe)}}return Xe}function uu(y,L){y.ambientLightColor.needsUpdate=L,y.lightProbe.needsUpdate=L,y.sunLights.needsUpdate=L,y.sunLightShadows.needsUpdate=L,y.directionalLights.needsUpdate=L,y.directionalLightShadows.needsUpdate=L,y.pointLights.needsUpdate=L,y.pointLightShadows.needsUpdate=L,y.spotLights.needsUpdate=L,y.spotLightShadows.needsUpdate=L,y.rectAreaLights.needsUpdate=L,y.hemisphereLights.needsUpdate=L}function fu(y){return y.isMeshLambertMaterial||y.isMeshToonMaterial||y.isMeshPhongMaterial||y.isMeshStandardMaterial||y.isShadowMaterial||y.isShaderMaterial&&y.lights===!0}this.getActiveCubeFace=function(){return j},this.getActiveMipmapLevel=function(){return q},this.getRenderTarget=function(){return st},this.setRenderTargetTextures=function(y,L,X){let k=Lt.get(y);k.__autoAllocateDepthBuffer=y.resolveDepthBuffer===!1,k.__autoAllocateDepthBuffer===!1&&(k.__useRenderToTexture=!1),Lt.get(y.texture).__webglTexture=L,Lt.get(y.depthTexture).__webglTexture=k.__autoAllocateDepthBuffer?void 0:X,k.__hasExternalTextures=!0},this.setRenderTargetFramebuffer=function(y,L){let X=Lt.get(y);X.__webglFramebuffer=L,X.__useDefaultFramebuffer=L===void 0},this.setRenderTarget=function(y,L=0,X=0){st=y,j=L,q=X;let k=null,G=!1,gt=!1;if(y){let pt=Lt.get(y);if(pt.__useDefaultFramebuffer!==void 0){_t.bindFramebuffer(D.FRAMEBUFFER,pt.__webglFramebuffer),it.copy(y.viewport),wt.copy(y.scissor),kt=y.scissorTest,_t.viewport(it),_t.scissor(wt),_t.setScissorTest(kt),Y=-1;return}else if(pt.__webglFramebuffer===void 0)Bt.setupRenderTarget(y);else if(pt.__hasExternalTextures)Bt.rebindTextures(y,Lt.get(y.texture).__webglTexture,Lt.get(y.depthTexture).__webglTexture);else if(y.depthBuffer){let qt=y.depthTexture;if(pt.__boundDepthTexture!==qt){if(qt!==null&&Lt.has(qt)&&(y.width!==qt.image.width||y.height!==qt.image.height))throw new Error("THREE.WebGLRenderer: Attached DepthTexture is initialized to the incorrect size.");Bt.setupDepthRenderbuffer(y)}}let St=y.texture;(St.isData3DTexture||St.isDataArrayTexture||St.isCompressedArrayTexture)&&(gt=!0);let Rt=Lt.get(y).__webglFramebuffer;y.isWebGLCubeRenderTarget?(Array.isArray(Rt[L])?k=Rt[L][X]:k=Rt[L],G=!0):y.samples>0&&Bt.useMultisampledRTT(y)===!1?k=Lt.get(y).__webglMultisampledFramebuffer:Array.isArray(Rt)?k=Rt[X]:k=Rt,it.copy(y.viewport),wt.copy(y.scissor),kt=y.scissorTest}else it.copy(Ot).multiplyScalar(yt).floor(),wt.copy(ae).multiplyScalar(yt).floor(),kt=oe;if(X!==0&&(k=K),_t.bindFramebuffer(D.FRAMEBUFFER,k)&&_t.drawBuffers(y,k),_t.viewport(it),_t.scissor(wt),_t.setScissorTest(kt),G){let pt=Lt.get(y.texture);D.framebufferTexture2D(D.FRAMEBUFFER,D.COLOR_ATTACHMENT0,D.TEXTURE_CUBE_MAP_POSITIVE_X+L,pt.__webglTexture,X)}else if(gt){let pt=L;for(let St=0;St<y.textures.length;St++){let Rt=Lt.get(y.textures[St]);D.framebufferTextureLayer(D.FRAMEBUFFER,D.COLOR_ATTACHMENT0+St,Rt.__webglTexture,X,pt)}}else if(y!==null&&X!==0){let pt=Lt.get(y.texture);D.framebufferTexture2D(D.FRAMEBUFFER,D.COLOR_ATTACHMENT0,D.TEXTURE_2D,pt.__webglTexture,X)}Y=-1};function xc(y){let L=Lt.get(y);return(L.__readFormat!==y.format||L.__readType!==y.type)&&(L.__readFormat=y.format,L.__readType=y.type,L.__formatReadable=me.textureFormatReadable(y.format),L.__typeReadable=me.textureTypeReadable(y.type)),L}this.readRenderTargetPixels=function(y,L,X,k,G,gt,Tt,pt=0){if(!(y&&y.isWebGLRenderTarget)){zt("WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");return}let St=Lt.get(y).__webglFramebuffer;if(y.isWebGLCubeRenderTarget&&Tt!==void 0&&(St=St[Tt],Array.isArray(St)&&(St=St[0])),St){_t.bindFramebuffer(D.FRAMEBUFFER,St);try{let Rt=y.textures[pt],qt=Rt.format,te=Rt.type;y.textures.length>1&&D.readBuffer(D.COLOR_ATTACHMENT0+pt);let At=xc(Rt);if(At.__formatReadable===!1){zt("WebGLRenderer.readRenderTargetPixels: renderTarget is not in RGBA or implementation defined format.");return}if(At.__typeReadable===!1){zt("WebGLRenderer.readRenderTargetPixels: renderTarget is not in UnsignedByteType or implementation defined type.");return}L>=0&&L<=y.width-k&&X>=0&&X<=y.height-G&&D.readPixels(L,X,k,G,ct.convert(qt),ct.convert(te),gt)}finally{let Rt=st!==null?Lt.get(st).__webglFramebuffer:null;_t.bindFramebuffer(D.FRAMEBUFFER,Rt)}}},this.readRenderTargetPixelsAsync=async function(y,L,X,k,G,gt,Tt,pt=0){if(!(y&&y.isWebGLRenderTarget))throw new Error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");let St=Lt.get(y).__webglFramebuffer;if(y.isWebGLCubeRenderTarget&&Tt!==void 0&&(St=St[Tt],Array.isArray(St)&&(St=St[0])),St)if(L>=0&&L<=y.width-k&&X>=0&&X<=y.height-G){_t.bindFramebuffer(D.FRAMEBUFFER,St);let Rt=y.textures[pt],qt=Rt.format,te=Rt.type;y.textures.length>1&&D.readBuffer(D.COLOR_ATTACHMENT0+pt);let At=xc(Rt);if(At.__formatReadable===!1)throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in RGBA or implementation defined format.");if(At.__typeReadable===!1)throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in UnsignedByteType or implementation defined type.");let ee=D.createBuffer();D.bindBuffer(D.PIXEL_PACK_BUFFER,ee),D.bufferData(D.PIXEL_PACK_BUFFER,gt.byteLength,D.STREAM_READ),D.readPixels(L,X,k,G,ct.convert(qt),ct.convert(te),0),D.bindBuffer(D.PIXEL_PACK_BUFFER,null);let Ce=st!==null?Lt.get(st).__webglFramebuffer:null;_t.bindFramebuffer(D.FRAMEBUFFER,Ce);let ge=D.fenceSync(D.SYNC_GPU_COMMANDS_COMPLETE,0);return D.flush(),await Zh(D,ge,4),D.bindBuffer(D.PIXEL_PACK_BUFFER,ee),D.getBufferSubData(D.PIXEL_PACK_BUFFER,0,gt),D.bindBuffer(D.PIXEL_PACK_BUFFER,null),D.deleteBuffer(ee),D.deleteSync(ge),gt}else throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: requested read bounds are out of range.")},this.copyFramebufferToTexture=function(y,L=null,X=0){let k=Math.pow(2,-X),G=Math.floor(y.image.width*k),gt=Math.floor(y.image.height*k),Tt=L!==null?L.x:0,pt=L!==null?L.y:0;Bt.setTexture2D(y,0),D.copyTexSubImage2D(D.TEXTURE_2D,X,0,0,Tt,pt,G,gt),_t.unbindTexture()},this.copyTextureToTexture=function(y,L,X=null,k=null,G=0,gt=0){let Tt,pt,St,Rt,qt,te,At,ee,Ce,ge=y.isCompressedTexture?y.mipmaps[gt]:y.image;if(X!==null)Tt=X.max.x-X.min.x,pt=X.max.y-X.min.y,St=X.isBox3?X.max.z-X.min.z:1,Rt=X.min.x,qt=X.min.y,te=X.isBox3?X.min.z:0;else{let se=Math.pow(2,-G);Tt=Math.floor(ge.width*se),pt=Math.floor(ge.height*se),y.isDataArrayTexture?St=ge.depth:y.isData3DTexture?St=Math.floor(ge.depth*se):St=1,Rt=0,qt=0,te=0}k!==null?(At=k.x,ee=k.y,Ce=k.z):(At=0,ee=0,Ce=0);let fe=ct.convert(L.format),We=ct.convert(L.type),Ct;L.isData3DTexture?(Bt.setTexture3D(L,0),Ct=D.TEXTURE_3D):L.isDataArrayTexture||L.isCompressedArrayTexture?(Bt.setTexture2DArray(L,0),Ct=D.TEXTURE_2D_ARRAY):(Bt.setTexture2D(L,0),Ct=D.TEXTURE_2D),_t.activeTexture(D.TEXTURE0),_t.pixelStorei(D.UNPACK_FLIP_Y_WEBGL,L.flipY),_t.pixelStorei(D.UNPACK_PREMULTIPLY_ALPHA_WEBGL,L.premultiplyAlpha),_t.pixelStorei(D.UNPACK_ALIGNMENT,L.unpackAlignment);let Je=_t.getParameter(D.UNPACK_ROW_LENGTH),le=_t.getParameter(D.UNPACK_IMAGE_HEIGHT),yi=_t.getParameter(D.UNPACK_SKIP_PIXELS),Xe=_t.getParameter(D.UNPACK_SKIP_ROWS),fr=_t.getParameter(D.UNPACK_SKIP_IMAGES);_t.pixelStorei(D.UNPACK_ROW_LENGTH,ge.width),_t.pixelStorei(D.UNPACK_IMAGE_HEIGHT,ge.height),_t.pixelStorei(D.UNPACK_SKIP_PIXELS,Rt),_t.pixelStorei(D.UNPACK_SKIP_ROWS,qt),_t.pixelStorei(D.UNPACK_SKIP_IMAGES,te);let ni=y.isDataArrayTexture||y.isData3DTexture,bi=L.isDataArrayTexture||L.isData3DTexture;if(y.isDepthTexture){let se=Lt.get(y),ke=Lt.get(L),bn=Lt.get(se.__renderTarget),Se=Lt.get(ke.__renderTarget);_t.bindFramebuffer(D.READ_FRAMEBUFFER,bn.__webglFramebuffer),_t.bindFramebuffer(D.DRAW_FRAMEBUFFER,Se.__webglFramebuffer);for(let Fe=0;Fe<St;Fe++)ni&&(D.framebufferTextureLayer(D.READ_FRAMEBUFFER,D.COLOR_ATTACHMENT0,Lt.get(y).__webglTexture,G,te+Fe),D.framebufferTextureLayer(D.DRAW_FRAMEBUFFER,D.COLOR_ATTACHMENT0,Lt.get(L).__webglTexture,gt,Ce+Fe)),D.blitFramebuffer(Rt,qt,Rt+Tt,qt+pt,At,ee,At+Tt,ee+pt,D.DEPTH_BUFFER_BIT,D.NEAREST);_t.bindFramebuffer(D.READ_FRAMEBUFFER,null),_t.bindFramebuffer(D.DRAW_FRAMEBUFFER,null)}else if(G!==0||y.isRenderTargetTexture||Lt.has(y)){let se=Lt.get(y),ke=Lt.get(L);_t.bindFramebuffer(D.READ_FRAMEBUFFER,N),_t.bindFramebuffer(D.DRAW_FRAMEBUFFER,W);for(let bn=0;bn<St;bn++)ni?D.framebufferTextureLayer(D.READ_FRAMEBUFFER,D.COLOR_ATTACHMENT0,se.__webglTexture,G,te+bn):D.framebufferTexture2D(D.READ_FRAMEBUFFER,D.COLOR_ATTACHMENT0,D.TEXTURE_2D,se.__webglTexture,G),bi?D.framebufferTextureLayer(D.DRAW_FRAMEBUFFER,D.COLOR_ATTACHMENT0,ke.__webglTexture,gt,Ce+bn):D.framebufferTexture2D(D.DRAW_FRAMEBUFFER,D.COLOR_ATTACHMENT0,D.TEXTURE_2D,ke.__webglTexture,gt),G!==0?D.blitFramebuffer(Rt,qt,Rt+Tt,qt+pt,At,ee,At+Tt,ee+pt,D.COLOR_BUFFER_BIT,D.NEAREST):bi?D.copyTexSubImage3D(Ct,gt,At,ee,Ce+bn,Rt,qt,Tt,pt):D.copyTexSubImage2D(Ct,gt,At,ee,Rt,qt,Tt,pt);_t.bindFramebuffer(D.READ_FRAMEBUFFER,null),_t.bindFramebuffer(D.DRAW_FRAMEBUFFER,null)}else bi?y.isDataTexture||y.isData3DTexture?D.texSubImage3D(Ct,gt,At,ee,Ce,Tt,pt,St,fe,We,ge.data):L.isCompressedArrayTexture?D.compressedTexSubImage3D(Ct,gt,At,ee,Ce,Tt,pt,St,fe,ge.data):D.texSubImage3D(Ct,gt,At,ee,Ce,Tt,pt,St,fe,We,ge):y.isDataTexture?D.texSubImage2D(D.TEXTURE_2D,gt,At,ee,Tt,pt,fe,We,ge.data):y.isCompressedTexture?D.compressedTexSubImage2D(D.TEXTURE_2D,gt,At,ee,ge.width,ge.height,fe,ge.data):D.texSubImage2D(D.TEXTURE_2D,gt,At,ee,Tt,pt,fe,We,ge);_t.pixelStorei(D.UNPACK_ROW_LENGTH,Je),_t.pixelStorei(D.UNPACK_IMAGE_HEIGHT,le),_t.pixelStorei(D.UNPACK_SKIP_PIXELS,yi),_t.pixelStorei(D.UNPACK_SKIP_ROWS,Xe),_t.pixelStorei(D.UNPACK_SKIP_IMAGES,fr),gt===0&&L.generateMipmaps===!0&&L.mipmapsAutoUpdate===!0&&D.generateMipmap(Ct),_t.unbindTexture()},this.initRenderTarget=function(y){Lt.get(y).__webglFramebuffer===void 0&&Bt.setupRenderTarget(y)},this.initTexture=function(y){y.isCubeTexture?Bt.setTextureCube(y,0):y.isData3DTexture?Bt.setTexture3D(y,0):y.isDataArrayTexture||y.isCompressedArrayTexture?Bt.setTexture2DArray(y,0):Bt.setTexture2D(y,0),_t.unbindTexture()},this.resetState=function(){j=0,q=0,st=null,_t.reset(),dt.reset()},typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}get coordinateSystem(){return _n}get outputColorSpace(){return this._outputColorSpace}set outputColorSpace(t){this._outputColorSpace=t;let e=this.getContext();e.drawingBufferColorSpace=ne._getDrawingBufferColorSpace(t),e.unpackColorSpace=ne._getUnpackColorSpace()}};var Dd=new Set(["upper","fixed","stripper","spring"]);function Ud(i){let t=[1/0,1/0,1/0,-1/0,-1/0,-1/0];for(let e=0;e<i.length;e+=3)for(let n=0;n<3;n+=1){let s=i[e+n];t[n]=Math.min(t[n],s),t[n+3]=Math.max(t[n+3],s)}return t}function Fd(i,t){let e=new Map;for(let s of i||[])!s.positions||!s.motionGroup||(e.has(s.name)||e.set(s.name,[]),e.get(s.name).push({part:s,box:Ud(s.positions)}));let n=new Set;return t.map(s=>{let r=e.get(s.name);if(!r?.length)return null;let a=Ud(s.positions||[]),o=r.filter(({box:l})=>l.every((c,d)=>Math.abs(a[d]-c)<.5));return o.length!==1||n.has(o[0].part.id)?null:(n.add(o[0].part.id),o[0].part)})}function Ql(i){let t=i.manufacturing,e=t?.motion;if(i.detail!=="machining"||!e?.status)return{reason:"请重建加工级装配以获取行程"};if(t.degraded||e.status==="fail"||t.interference?.unexpectedPairs)return{reason:"装配或行程校核未通过，请先复核方案"};let{strokeMm:n,releaseMm:s,stages:r}=e,a=Array.isArray(r)?r.at(-1):null;if(!["pass","warn"].includes(e.status)||!Number.isFinite(n)||!Number.isFinite(s)||!(n>s&&s>0)||a?.label!=="上止点"||!Number.isFinite(a.upperLiftMm)||Math.abs(a.upperLiftMm-n)>.001||!Number.isFinite(a.stripperLiftMm)||Math.abs(a.stripperLiftMm-(n-s))>.001)return{reason:"缺少有效行程，请核对压力机与限位"};let o=(i.parts||[]).filter(c=>c.id!=="product-ghost"),l=new Set(o.map(c=>c.motionGroup));return o.length!==t.partsCount||i.expectedParts!==void 0&&o.length!==i.expectedParts||o.some(c=>!c.positions?.length||!c.indices?.length||!Dd.has(c.motionGroup))||![...Dd].every(c=>l.has(c))?{reason:"运动零件未完整匹配，请重建装配"}:{strokeMm:n,releaseMm:s,warning:e.status==="warn"}}function Od(i,t,e,n){let s=Math.max(0,t-e);if(i==="spring"){let r=n.max.z-n.min.z,a=r>0?Math.min(t,e)/r:0;return{scale:1+a,z:s-n.min.z*a}}return{scale:1,z:i==="upper"?t:i==="stripper"?s:0}}var Bd={type:"change"},ec={type:"start"},zd={type:"end"},So=new Ri,kd=new ze,Yx=Math.cos(70*Bl.DEG2RAD),De=new O,on=2*Math.PI,ce={NONE:-1,ROTATE:0,DOLLY:1,PAN:2,TOUCH_ROTATE:3,TOUCH_PAN:4,TOUCH_DOLLY_PAN:5,TOUCH_DOLLY_ROTATE:6},tc=1e-6,wo=class extends js{constructor(t,e=null){super(t,e),this.state=ce.NONE,this.target=new O,this.cursor=new O,this.minDistance=0,this.maxDistance=1/0,this.minZoom=0,this.maxZoom=1/0,this.minTargetRadius=0,this.maxTargetRadius=1/0,this.minPolarAngle=0,this.maxPolarAngle=Math.PI,this.minAzimuthAngle=-1/0,this.maxAzimuthAngle=1/0,this.enableDamping=!1,this.dampingFactor=.05,this.enableZoom=!0,this.zoomSpeed=1,this.enableRotate=!0,this.rotateSpeed=1,this.keyRotateSpeed=1,this.enablePan=!0,this.panSpeed=1,this.screenSpacePanning=!0,this.keyPanSpeed=7,this.zoomToCursor=!1,this.autoRotate=!1,this.autoRotateSpeed=2,this.keys={LEFT:"ArrowLeft",UP:"ArrowUp",RIGHT:"ArrowRight",BOTTOM:"ArrowDown"},this.mouseButtons={LEFT:fi.ROTATE,MIDDLE:fi.DOLLY,RIGHT:fi.PAN},this.touches={ONE:pi.ROTATE,TWO:pi.DOLLY_PAN},this.target0=this.target.clone(),this.position0=this.object.position.clone(),this.zoom0=this.object.zoom,this._cursorStyle="auto",this._domElementKeyEvents=null,this._lastPosition=new O,this._lastQuaternion=new un,this._lastTargetPosition=new O,this._quat=new un().setFromUnitVectors(t.up,new O(0,1,0)),this._quatInverse=this._quat.clone().invert(),this._spherical=new cs,this._sphericalDelta=new cs,this._scale=1,this._panOffset=new O,this._rotateStart=new Gt,this._rotateEnd=new Gt,this._rotateDelta=new Gt,this._panStart=new Gt,this._panEnd=new Gt,this._panDelta=new Gt,this._dollyStart=new Gt,this._dollyEnd=new Gt,this._dollyDelta=new Gt,this._dollyDirection=new O,this._mouse=new Gt,this._performCursorZoom=!1,this._pointers=[],this._pointerPositions={},this._controlActive=!1,this._onPointerMove=Kx.bind(this),this._onPointerDown=Zx.bind(this),this._onPointerUp=Jx.bind(this),this._onContextMenu=i_.bind(this),this._onMouseWheel=Qx.bind(this),this._onKeyDown=t_.bind(this),this._onTouchStart=e_.bind(this),this._onTouchMove=n_.bind(this),this._onMouseDown=$x.bind(this),this._onMouseMove=jx.bind(this),this._interceptControlDown=s_.bind(this),this._interceptControlUp=r_.bind(this),this.domElement!==null&&this.connect(this.domElement),this.update()}set cursorStyle(t){this._cursorStyle=t,t==="grab"?this.domElement.style.cursor="grab":this.domElement.style.cursor="auto"}get cursorStyle(){return this._cursorStyle}connect(t){super.connect(t),this.domElement.addEventListener("pointerdown",this._onPointerDown),this.domElement.addEventListener("pointercancel",this._onPointerUp),this.domElement.addEventListener("contextmenu",this._onContextMenu),this.domElement.addEventListener("wheel",this._onMouseWheel,{passive:!1}),this.domElement.ownerDocument.addEventListener("keydown",this._interceptControlDown,{passive:!0,capture:!0}),this.domElement.style.touchAction="none"}disconnect(){this.state=ce.NONE,this.domElement.removeEventListener("pointerdown",this._onPointerDown),this.domElement.ownerDocument.removeEventListener("pointermove",this._onPointerMove),this.domElement.ownerDocument.removeEventListener("pointerup",this._onPointerUp),this.domElement.removeEventListener("pointercancel",this._onPointerUp),this.domElement.removeEventListener("wheel",this._onMouseWheel),this.domElement.removeEventListener("contextmenu",this._onContextMenu),this.stopListenToKeyEvents(),this.domElement.ownerDocument.removeEventListener("keydown",this._interceptControlDown,{capture:!0}),this.domElement.ownerDocument.removeEventListener("keyup",this._interceptControlUp,{capture:!0}),this._controlActive=!1,this._pointers.length=0,this._pointerPositions={},this.domElement.style.touchAction="",this.domElement.style.cursor="auto"}dispose(){this.disconnect()}getPolarAngle(){return this._spherical.phi}getAzimuthalAngle(){return this._spherical.theta}getDistance(){return this.object.position.distanceTo(this.target)}listenToKeyEvents(t){t.addEventListener("keydown",this._onKeyDown),this._domElementKeyEvents=t}stopListenToKeyEvents(){this._domElementKeyEvents!==null&&(this._domElementKeyEvents.removeEventListener("keydown",this._onKeyDown),this._domElementKeyEvents=null)}saveState(){this.target0.copy(this.target),this.position0.copy(this.object.position),this.zoom0=this.object.zoom}reset(){this.target.copy(this.target0),this.object.position.copy(this.position0),this.object.zoom=this.zoom0,this.object.updateProjectionMatrix(),this.dispatchEvent(Bd),this.update(),this.state=ce.NONE}pan(t,e){this._pan(t,e),this.update()}dollyIn(t){this._dollyIn(t),this.update()}dollyOut(t){this._dollyOut(t),this.update()}rotateLeft(t){this._rotateLeft(t),this.update()}rotateUp(t){this._rotateUp(t),this.update()}update(t=null){let e=this.object.position;De.copy(e).sub(this.target),De.applyQuaternion(this._quat),this._spherical.setFromVector3(De),this.autoRotate&&this.state===ce.NONE&&this._rotateLeft(this._getAutoRotationAngle(t)),this.enableDamping?(this._spherical.theta+=this._sphericalDelta.theta*this.dampingFactor,this._spherical.phi+=this._sphericalDelta.phi*this.dampingFactor):(this._spherical.theta+=this._sphericalDelta.theta,this._spherical.phi+=this._sphericalDelta.phi);let n=this.minAzimuthAngle,s=this.maxAzimuthAngle;isFinite(n)&&isFinite(s)&&(n<-Math.PI?n+=on:n>Math.PI&&(n-=on),s<-Math.PI?s+=on:s>Math.PI&&(s-=on),n<=s?this._spherical.theta=Math.max(n,Math.min(s,this._spherical.theta)):this._spherical.theta=this._spherical.theta>(n+s)/2?Math.max(n,this._spherical.theta):Math.min(s,this._spherical.theta)),this._spherical.phi=Math.max(this.minPolarAngle,Math.min(this.maxPolarAngle,this._spherical.phi)),this._spherical.makeSafe(),this.enableDamping===!0?this.target.addScaledVector(this._panOffset,this.dampingFactor):this.target.add(this._panOffset),this.target.sub(this.cursor),this.target.clampLength(this.minTargetRadius,this.maxTargetRadius),this.target.add(this.cursor);let r=!1;if(this.zoomToCursor&&this._performCursorZoom||this.object.isOrthographicCamera)this._spherical.radius=this._clampDistance(this._spherical.radius);else{let a=this._spherical.radius;this._spherical.radius=this._clampDistance(this._spherical.radius*this._scale),r=a!=this._spherical.radius}if(De.setFromSpherical(this._spherical),De.applyQuaternion(this._quatInverse),e.copy(this.target).add(De),this.object.lookAt(this.target),this.enableDamping===!0?(this._sphericalDelta.theta*=1-this.dampingFactor,this._sphericalDelta.phi*=1-this.dampingFactor,this._panOffset.multiplyScalar(1-this.dampingFactor)):(this._sphericalDelta.set(0,0,0),this._panOffset.set(0,0,0)),this.zoomToCursor&&this._performCursorZoom){let a=null;if(this.object.isPerspectiveCamera){let o=De.length();a=this._clampDistance(o*this._scale);let l=o-a;this.object.position.addScaledVector(this._dollyDirection,l),this.object.updateMatrixWorld(),r=!!l}else if(this.object.isOrthographicCamera){let o=new O(this._mouse.x,this._mouse.y,0);o.unproject(this.object);let l=this.object.zoom;this.object.zoom=Math.max(this.minZoom,Math.min(this.maxZoom,this.object.zoom/this._scale)),this.object.updateProjectionMatrix(),r=l!==this.object.zoom;let c=new O(this._mouse.x,this._mouse.y,0);c.unproject(this.object),this.object.position.sub(c).add(o),this.object.updateMatrixWorld(),a=De.length()}else console.warn("WARNING: OrbitControls.js encountered an unknown camera type - zoom to cursor disabled."),this.zoomToCursor=!1;a!==null&&(this.screenSpacePanning?this.target.set(0,0,-1).transformDirection(this.object.matrix).multiplyScalar(a).add(this.object.position):(So.origin.copy(this.object.position),So.direction.set(0,0,-1).transformDirection(this.object.matrix),Math.abs(this.object.up.dot(So.direction))<Yx?this.object.lookAt(this.target):(kd.setFromNormalAndCoplanarPoint(this.object.up,this.target),So.intersectPlane(kd,this.target))))}else if(this.object.isOrthographicCamera){let a=this.object.zoom;this.object.zoom=Math.max(this.minZoom,Math.min(this.maxZoom,this.object.zoom/this._scale)),a!==this.object.zoom&&(this.object.updateProjectionMatrix(),r=!0)}return this._scale=1,this._performCursorZoom=!1,r||this._lastPosition.distanceToSquared(this.object.position)>tc||8*(1-this._lastQuaternion.dot(this.object.quaternion))>tc||this._lastTargetPosition.distanceToSquared(this.target)>tc?(this.dispatchEvent(Bd),this._lastPosition.copy(this.object.position),this._lastQuaternion.copy(this.object.quaternion),this._lastTargetPosition.copy(this.target),!0):!1}_getAutoRotationAngle(t){return t!==null?on/60*this.autoRotateSpeed*t:on/60/60*this.autoRotateSpeed}_getZoomScale(t){let e=Math.abs(t*.01);return Math.pow(.95,this.zoomSpeed*e)}_rotateLeft(t){this._sphericalDelta.theta-=t}_rotateUp(t){this._sphericalDelta.phi-=t}_panLeft(t,e){De.setFromMatrixColumn(e,0),De.multiplyScalar(-t),this._panOffset.add(De)}_panUp(t,e){this.screenSpacePanning===!0?De.setFromMatrixColumn(e,1):(De.setFromMatrixColumn(e,0),De.crossVectors(this.object.up,De)),De.multiplyScalar(t),this._panOffset.add(De)}_pan(t,e){let n=this.domElement;if(this.object.isPerspectiveCamera){let s=this.object.position;De.copy(s).sub(this.target);let r=De.length();r*=Math.tan(this.object.fov/2*Math.PI/180),this._panLeft(2*t*r/n.clientHeight,this.object.matrix),this._panUp(2*e*r/n.clientHeight,this.object.matrix)}else this.object.isOrthographicCamera?(this._panLeft(t*(this.object.right-this.object.left)/this.object.zoom/n.clientWidth,this.object.matrix),this._panUp(e*(this.object.top-this.object.bottom)/this.object.zoom/n.clientHeight,this.object.matrix)):(console.warn("WARNING: OrbitControls.js encountered an unknown camera type - pan disabled."),this.enablePan=!1)}_dollyOut(t){this.object.isPerspectiveCamera||this.object.isOrthographicCamera?this._scale/=t:(console.warn("WARNING: OrbitControls.js encountered an unknown camera type - dolly/zoom disabled."),this.enableZoom=!1)}_dollyIn(t){this.object.isPerspectiveCamera||this.object.isOrthographicCamera?this._scale*=t:(console.warn("WARNING: OrbitControls.js encountered an unknown camera type - dolly/zoom disabled."),this.enableZoom=!1)}_updateZoomParameters(t,e){if(!this.zoomToCursor)return;this._performCursorZoom=!0;let n=this.domElement.getBoundingClientRect(),s=t-n.left,r=e-n.top,a=n.width,o=n.height;this._mouse.x=s/a*2-1,this._mouse.y=-(r/o)*2+1,this._dollyDirection.set(this._mouse.x,this._mouse.y,1).unproject(this.object).sub(this.object.position).normalize()}_clampDistance(t){return Math.max(this.minDistance,Math.min(this.maxDistance,t))}_handleMouseDownRotate(t){this._rotateStart.set(t.clientX,t.clientY)}_handleMouseDownDolly(t){this._updateZoomParameters(t.clientX,t.clientY),this._dollyStart.set(t.clientX,t.clientY)}_handleMouseDownPan(t){this._panStart.set(t.clientX,t.clientY)}_handleMouseMoveRotate(t){this._rotateEnd.set(t.clientX,t.clientY),this._rotateDelta.subVectors(this._rotateEnd,this._rotateStart).multiplyScalar(this.rotateSpeed);let e=this.domElement;this._rotateLeft(on*this._rotateDelta.x/e.clientHeight),this._rotateUp(on*this._rotateDelta.y/e.clientHeight),this._rotateStart.copy(this._rotateEnd),this.update()}_handleMouseMoveDolly(t){this._dollyEnd.set(t.clientX,t.clientY),this._dollyDelta.subVectors(this._dollyEnd,this._dollyStart),this._dollyDelta.y>0?this._dollyOut(this._getZoomScale(this._dollyDelta.y)):this._dollyDelta.y<0&&this._dollyIn(this._getZoomScale(this._dollyDelta.y)),this._dollyStart.copy(this._dollyEnd),this.zoomToCursor&&(this._performCursorZoom=!0,this._dollyDirection.set(this._mouse.x,this._mouse.y,1).unproject(this.object).sub(this.object.position).normalize()),this.update()}_handleMouseMovePan(t){this._panEnd.set(t.clientX,t.clientY),this._panDelta.subVectors(this._panEnd,this._panStart).multiplyScalar(this.panSpeed),this._pan(this._panDelta.x,this._panDelta.y),this._panStart.copy(this._panEnd),this.update()}_handleMouseWheel(t){this._updateZoomParameters(t.clientX,t.clientY),t.deltaY<0?this._dollyIn(this._getZoomScale(t.deltaY)):t.deltaY>0&&this._dollyOut(this._getZoomScale(t.deltaY)),this.update()}_handleKeyDown(t){let e=!1;switch(t.code){case this.keys.UP:t.ctrlKey||t.metaKey||t.shiftKey?this.enableRotate&&this._rotateUp(on*this.keyRotateSpeed/this.domElement.clientHeight):this.enablePan&&this._pan(0,this.keyPanSpeed),e=!0;break;case this.keys.BOTTOM:t.ctrlKey||t.metaKey||t.shiftKey?this.enableRotate&&this._rotateUp(-on*this.keyRotateSpeed/this.domElement.clientHeight):this.enablePan&&this._pan(0,-this.keyPanSpeed),e=!0;break;case this.keys.LEFT:t.ctrlKey||t.metaKey||t.shiftKey?this.enableRotate&&this._rotateLeft(on*this.keyRotateSpeed/this.domElement.clientHeight):this.enablePan&&this._pan(this.keyPanSpeed,0),e=!0;break;case this.keys.RIGHT:t.ctrlKey||t.metaKey||t.shiftKey?this.enableRotate&&this._rotateLeft(-on*this.keyRotateSpeed/this.domElement.clientHeight):this.enablePan&&this._pan(-this.keyPanSpeed,0),e=!0;break}e&&(t.preventDefault(),this.update())}_handleTouchStartRotate(t){if(this._pointers.length===1)this._rotateStart.set(t.pageX,t.pageY);else{let e=this._getSecondPointerPosition(t),n=.5*(t.pageX+e.x),s=.5*(t.pageY+e.y);this._rotateStart.set(n,s)}}_handleTouchStartPan(t){if(this._pointers.length===1)this._panStart.set(t.pageX,t.pageY);else{let e=this._getSecondPointerPosition(t),n=.5*(t.pageX+e.x),s=.5*(t.pageY+e.y);this._panStart.set(n,s)}}_handleTouchStartDolly(t){let e=this._getSecondPointerPosition(t),n=t.pageX-e.x,s=t.pageY-e.y,r=Math.sqrt(n*n+s*s);this._dollyStart.set(0,r)}_handleTouchStartDollyPan(t){this.enableZoom&&this._handleTouchStartDolly(t),this.enablePan&&this._handleTouchStartPan(t)}_handleTouchStartDollyRotate(t){this.enableZoom&&this._handleTouchStartDolly(t),this.enableRotate&&this._handleTouchStartRotate(t)}_handleTouchMoveRotate(t){if(this._pointers.length==1)this._rotateEnd.set(t.pageX,t.pageY);else{let n=this._getSecondPointerPosition(t),s=.5*(t.pageX+n.x),r=.5*(t.pageY+n.y);this._rotateEnd.set(s,r)}this._rotateDelta.subVectors(this._rotateEnd,this._rotateStart).multiplyScalar(this.rotateSpeed);let e=this.domElement;this._rotateLeft(on*this._rotateDelta.x/e.clientHeight),this._rotateUp(on*this._rotateDelta.y/e.clientHeight),this._rotateStart.copy(this._rotateEnd)}_handleTouchMovePan(t){if(this._pointers.length===1)this._panEnd.set(t.pageX,t.pageY);else{let e=this._getSecondPointerPosition(t),n=.5*(t.pageX+e.x),s=.5*(t.pageY+e.y);this._panEnd.set(n,s)}this._panDelta.subVectors(this._panEnd,this._panStart).multiplyScalar(this.panSpeed),this._pan(this._panDelta.x,this._panDelta.y),this._panStart.copy(this._panEnd)}_handleTouchMoveDolly(t){let e=this._getSecondPointerPosition(t),n=t.pageX-e.x,s=t.pageY-e.y,r=Math.sqrt(n*n+s*s);this._dollyEnd.set(0,r),this._dollyDelta.set(0,Math.pow(this._dollyEnd.y/this._dollyStart.y,this.zoomSpeed)),this._dollyOut(this._dollyDelta.y),this._dollyStart.copy(this._dollyEnd);let a=(t.pageX+e.x)*.5,o=(t.pageY+e.y)*.5;this._updateZoomParameters(a,o)}_handleTouchMoveDollyPan(t){this.enableZoom&&this._handleTouchMoveDolly(t),this.enablePan&&this._handleTouchMovePan(t)}_handleTouchMoveDollyRotate(t){this.enableZoom&&this._handleTouchMoveDolly(t),this.enableRotate&&this._handleTouchMoveRotate(t)}_addPointer(t){this._pointers.push(t.pointerId)}_removePointer(t){delete this._pointerPositions[t.pointerId];for(let e=0;e<this._pointers.length;e++)if(this._pointers[e]==t.pointerId){this._pointers.splice(e,1);return}}_isTrackingPointer(t){for(let e=0;e<this._pointers.length;e++)if(this._pointers[e]==t.pointerId)return!0;return!1}_trackPointer(t){let e=this._pointerPositions[t.pointerId];e===void 0&&(e=new Gt,this._pointerPositions[t.pointerId]=e),e.set(t.pageX,t.pageY)}_getSecondPointerPosition(t){let e=t.pointerId===this._pointers[0]?this._pointers[1]:this._pointers[0];return this._pointerPositions[e]}_customWheelEvent(t){let e=t.deltaMode,n={clientX:t.clientX,clientY:t.clientY,deltaY:t.deltaY};switch(e){case 1:n.deltaY*=16;break;case 2:n.deltaY*=100;break}return t.ctrlKey&&!this._controlActive&&(n.deltaY*=10),n}};function Zx(i){this.enabled!==!1&&(this._pointers.length===0&&(this.domElement.setPointerCapture(i.pointerId),this.domElement.ownerDocument.addEventListener("pointermove",this._onPointerMove),this.domElement.ownerDocument.addEventListener("pointerup",this._onPointerUp)),!this._isTrackingPointer(i)&&(this._addPointer(i),i.pointerType==="touch"?this._onTouchStart(i):this._onMouseDown(i),this._cursorStyle==="grab"&&(this.domElement.style.cursor="grabbing")))}function Kx(i){this.enabled!==!1&&(i.pointerType==="touch"?this._onTouchMove(i):this._onMouseMove(i))}function Jx(i){switch(this._removePointer(i),this._pointers.length){case 0:this.domElement.releasePointerCapture(i.pointerId),this.domElement.ownerDocument.removeEventListener("pointermove",this._onPointerMove),this.domElement.ownerDocument.removeEventListener("pointerup",this._onPointerUp),this.dispatchEvent(zd),this.state=ce.NONE,this._cursorStyle==="grab"&&(this.domElement.style.cursor="grab");break;case 1:let t=this._pointers[0],e=this._pointerPositions[t];this._onTouchStart({pointerId:t,pageX:e.x,pageY:e.y});break}}function $x(i){let t;switch(i.button){case 0:t=this.mouseButtons.LEFT;break;case 1:t=this.mouseButtons.MIDDLE;break;case 2:t=this.mouseButtons.RIGHT;break;default:t=-1}switch(t){case fi.DOLLY:if(this.enableZoom===!1)return;this._handleMouseDownDolly(i),this.state=ce.DOLLY;break;case fi.ROTATE:if(i.ctrlKey||i.metaKey||i.shiftKey){if(this.enablePan===!1)return;this._handleMouseDownPan(i),this.state=ce.PAN}else{if(this.enableRotate===!1)return;this._handleMouseDownRotate(i),this.state=ce.ROTATE}break;case fi.PAN:if(i.ctrlKey||i.metaKey||i.shiftKey){if(this.enableRotate===!1)return;this._handleMouseDownRotate(i),this.state=ce.ROTATE}else{if(this.enablePan===!1)return;this._handleMouseDownPan(i),this.state=ce.PAN}break;default:this.state=ce.NONE}this.state!==ce.NONE&&this.dispatchEvent(ec)}function jx(i){switch(this.state){case ce.ROTATE:if(this.enableRotate===!1)return;this._handleMouseMoveRotate(i);break;case ce.DOLLY:if(this.enableZoom===!1)return;this._handleMouseMoveDolly(i);break;case ce.PAN:if(this.enablePan===!1)return;this._handleMouseMovePan(i);break}}function Qx(i){this.enabled===!1||this.enableZoom===!1||this.state!==ce.NONE||(i.preventDefault(),this.dispatchEvent(ec),this._handleMouseWheel(this._customWheelEvent(i)),this.dispatchEvent(zd))}function t_(i){this.enabled!==!1&&this._handleKeyDown(i)}function e_(i){switch(this._trackPointer(i),this._pointers.length){case 1:switch(this.touches.ONE){case pi.ROTATE:if(this.enableRotate===!1){this.state=ce.NONE;break}this._handleTouchStartRotate(i),this.state=ce.TOUCH_ROTATE;break;case pi.PAN:if(this.enablePan===!1){this.state=ce.NONE;break}this._handleTouchStartPan(i),this.state=ce.TOUCH_PAN;break;default:this.state=ce.NONE}break;case 2:switch(this.touches.TWO){case pi.DOLLY_PAN:if(this.enableZoom===!1&&this.enablePan===!1)return;this._handleTouchStartDollyPan(i),this.state=ce.TOUCH_DOLLY_PAN;break;case pi.DOLLY_ROTATE:if(this.enableZoom===!1&&this.enableRotate===!1)return;this._handleTouchStartDollyRotate(i),this.state=ce.TOUCH_DOLLY_ROTATE;break;default:this.state=ce.NONE}break;default:this.state=ce.NONE}this.state!==ce.NONE&&this.dispatchEvent(ec)}function n_(i){switch(this._trackPointer(i),this.state){case ce.TOUCH_ROTATE:if(this.enableRotate===!1)return;this._handleTouchMoveRotate(i),this.update();break;case ce.TOUCH_PAN:if(this.enablePan===!1)return;this._handleTouchMovePan(i),this.update();break;case ce.TOUCH_DOLLY_PAN:if(this.enableZoom===!1&&this.enablePan===!1)return;this._handleTouchMoveDollyPan(i),this.update();break;case ce.TOUCH_DOLLY_ROTATE:if(this.enableZoom===!1&&this.enableRotate===!1)return;this._handleTouchMoveDollyRotate(i),this.update();break;default:this.state=ce.NONE}}function i_(i){this.enabled!==!1&&i.preventDefault()}function s_(i){i.key==="Control"&&(this._controlActive=!0,this.domElement.ownerDocument.addEventListener("keyup",this._interceptControlUp,{passive:!0,capture:!0}))}function r_(i){i.key==="Control"&&(this._controlActive=!1,this.domElement.ownerDocument.removeEventListener("keyup",this._interceptControlUp,{passive:!0,capture:!0}))}var rt=$e("react/jsx-runtime"),xs="当前环境不支持 3D 预览";function a_(i,t=""){let n=(Array.isArray(i&&i.artifacts)?i.artifacts:[]).find(o=>o&&(o.id==="3d-step"||/\.(step|stp)$/i.test(String(o.path||"")))),s=n&&typeof n.path=="string"?n.path.trim():"";if(!s||s.startsWith("/")||!t||!t.includes("/"))return s;let r=t.slice(0,t.lastIndexOf("/")),a=s.split("/");for(let o=a.length-2;o>=0;o-=1)if(r.endsWith("/"+a[o]))return r+"/"+a.slice(o+1).join("/");return s}var Gd=new O(1,-1.18,.86).normalize(),nc={dark:!1,grid:"#d2dae6"};function o_(i){let t=Number(i);return Number.isFinite(t)?t:0}function ic(i){if(typeof window>"u"||typeof document>"u")return{...nc};let t=document.documentElement,e=t.classList.contains("dark")||t.getAttribute("data-theme")==="dark";try{let n=window.getComputedStyle(i||t);return{dark:e,grid:((r,a)=>n.getPropertyValue(r).trim()||a)("--line",nc.grid)}}catch{return{...nc,dark:e}}}function l_(i){if(!i||!i.positions||!i.indices||i.positions.length<9||i.indices.length<3)return null;let t=new pn;return t.setAttribute("position",new dn(i.positions,3)),t.setIndex(new dn(i.indices,1)),t.computeVertexNormals(),t.computeBoundingBox(),t}var rc=class{constructor(t,e,n={}){if(!t)throw new Error("3D 容器不存在");if(typeof window>"u"||typeof document>"u")throw new Error(xs);this.container=t,this.sceneData=e||{},this.options=n,this.formingConfig=Ql(e),this.formingOpen=0,this.palette=ic(t),this.parts=[],this.visibleMap=new Map,this.explode=0,this.wireframe=!1,this.transparent=!1,this.isolated="",this.section="off",this.cavity=!1,this.clippingPlanes=[],this.productEntries=[],this.dirty=!0,this.frame=0,this.disposed=!1,this.tick=this.tick.bind(this);try{this.renderer=new yo({antialias:!0,alpha:!0,powerPreference:"default"})}catch{throw new Error(xs)}if(!this.renderer||!this.renderer.getContext())throw new Error(xs);this.renderer.setClearColor(0,0),this.renderer.localClippingEnabled=!0,this.renderer.setPixelRatio(Math.min(2,Math.max(1,window.devicePixelRatio||1))),this.renderer.outputColorSpace=Qe,this.renderer.domElement.className="fhmold-canvas",this.renderer.domElement.setAttribute("aria-hidden","true"),t.appendChild(this.renderer.domElement),this.buildScene(),this.bindResize(),this.bindTheme(),this.resize(),this.fitCamera(),this.invalidate()}buildScene(){this.scene=new Os,this.camera=new tn(34,1,.5,1e5),this.camera.up.set(0,0,1),this.hemisphere=new Zs(16777215,this.palette.dark?2765372:14673647,this.palette.dark?1.35:1.7),this.scene.add(this.hemisphere),this.key=new Ni(16777215,2),this.fill=new Ni(14674423,.65),this.rim=new Ni(16777215,.45),this.scene.add(this.key),this.scene.add(this.key.target),this.scene.add(this.fill),this.scene.add(this.rim),this.root=new Dn,this.scene.add(this.root);let t=Array.isArray(this.sceneData.parts)?No(this.sceneData.parts):[];for(let e of t){let n=l_(e);if(!n)continue;let s=e.role==="product",r=s?Math.min(.45,Math.max(.2,Number(e.opacity)||.45)):e.opacity,a=new Xs({color:new Ht(e.color||(s?"#d9a441":"#7f8c9b")),metalness:s?.05:.12,roughness:s?.5:.64,side:yn,transparent:s||e.opacity<1,opacity:r,depthWrite:!s&&r>=1,polygonOffset:s,polygonOffsetFactor:s?-2:0,polygonOffsetUnits:s?-2:0,clippingPlanes:this.clippingPlanes}),o=new vn(n,a),l=new Dn;l.add(o);let c=new Hs(n,32),d=new Pi({color:988970,transparent:!0,opacity:.3}),p=new as(c,d);l.add(p),this.root.add(l),this.parts.push({part:e,group:l,mesh:o,edge:p,material:a,geometry:n,edgeGeometry:c,edgeMaterial:d,baseOpacity:r}),this.visibleMap.set(e.id,e.visible!==!1)}this.productEntries=this.parts.filter(e=>bs(e.part)),this.applyVisibility()}bindResize(){this.resize=()=>{if(this.disposed)return;let t=Math.max(1,this.container.clientWidth),e=Math.max(1,this.container.clientHeight),s=this.initialView&&Math.abs(this.camera.aspect-t/e)>.01&&this.camera.position.distanceTo(this.initialView.position)<.001&&this.controls.target.distanceTo(this.initialView.target)<.001;this.renderer.setSize(t,e,!1),this.camera.aspect=t/e,this.camera.updateProjectionMatrix(),s&&this.fitCamera(),this.invalidate()},typeof ResizeObserver=="function"?(this.observer=new ResizeObserver(this.resize),this.observer.observe(this.container)):(this.onWindowResize=this.resize,window.addEventListener("resize",this.onWindowResize))}bindTheme(){if(typeof MutationObserver>"u")return;let t=document.documentElement;this.themeObserver=new MutationObserver(()=>this.setTheme(ic(this.container))),this.themeObserver.observe(t,{attributes:!0,attributeFilter:["class","data-theme","style"]})}createControls(){this.controls=new wo(this.camera,this.renderer.domElement),this.controls.enableDamping=!0,this.controls.dampingFactor=.09,this.controls.screenSpacePanning=!0,this.controls.zoomSpeed=.9,this.controls.addEventListener("change",()=>this.invalidate()),this.controls.addEventListener("start",()=>{this.tween=null})}fitCamera(){let t=Ms(this.parts.filter(o=>o.part.visible!==!1).map(o=>o.part))||{min:{x:0,y:0,z:0},max:{x:100,y:100,z:100},center:{x:0,y:0,z:0},size:{x:100,y:100,z:100},radius:86};this.bounds=t,this.productBounds=Ms(this.productEntries.map(o=>o.part));let e=this.formingConfig.strokeMm||0,n=new O(t.center.x,t.center.y,t.center.z+e/2),s=Math.max(1,Math.hypot(t.size.x,t.size.y,t.size.z+e)/2);this.camera.near=Math.max(.1,s/400),this.camera.far=Math.max(5e3,s*120),this.camera.updateProjectionMatrix(),this.controls||this.createControls(),this.controls.target.copy(n),this.controls.minDistance=Math.max(.5,s*.08),this.controls.maxDistance=Math.max(s*2,s*18);let r=Math.atan(Math.tan(this.camera.fov*Math.PI/360)*Math.min(1,this.camera.aspect)),a=s*1.06/Math.sin(r);this.camera.position.copy(n).add(Gd.clone().multiplyScalar(a)),this.camera.lookAt(n),this.controls.update(),this.initialView={position:this.camera.position.clone(),target:n.clone()},this.buildGround(t),this.lightScene(t),this.invalidate()}buildGround(t){this.grid&&(this.scene.remove(this.grid),this.grid.geometry.dispose(),this.grid.material.dispose());let e=Math.max(20,t.size.x,t.size.y)*2.2,n=20;this.grid=new $s(e,n,new Ht(this.palette.grid),new Ht(this.palette.grid)),this.grid.rotation.x=Math.PI/2,this.grid.position.set(t.center.x,t.center.y,t.min.z-Math.max(.5,t.size.z*.03)),this.grid.material.transparent=!0,this.grid.material.opacity=this.palette.dark?.32:.5,this.grid.material.depthWrite=!1,this.scene.add(this.grid)}lightScene(t){let e=new O(t.center.x,t.center.y,t.center.z),n=Math.max(1,t.radius);this.key.position.set(e.x+n*1.4,e.y-n*1.8,e.z+n*2.2),this.key.target.position.copy(e),this.fill.position.set(e.x-n*2,e.y+n*1.2,e.z+n*.6),this.rim.position.set(e.x-n*1.2,e.y-n*1.6,e.z+n*.4),this.hemisphere.position.copy(e)}invalidate(){this.disposed||(this.dirty=!0,this.frame||(this.frame=window.requestAnimationFrame(this.tick)))}tick(){if(this.frame=0,this.disposed)return;let t=!1;if(this.controls)try{t=this.controls.update()}catch{t=!1}(this.dirty||t)&&(this.dirty=!1,this.renderer.render(this.scene,this.camera)),t&&this.invalidate()}setTheme(t){this.palette=t||ic(this.container),this.grid&&(this.grid.material.color.set(this.palette.grid),this.grid.material.opacity=this.palette.dark?.32:.5),this.hemisphere&&(this.hemisphere.groundColor=new Ht(this.palette.dark?2765372:14673647)),this.invalidate()}setVisibleMap(t){t&&typeof t.forEach=="function"&&t.forEach((e,n)=>this.visibleMap.set(n,e!==!1)),this.applyVisibility(),this.invalidate()}setVisible(t,e){this.visibleMap.set(t,e!==!1),this.applyVisibility(),this.invalidate()}setIsolate(t){this.isolated=typeof t=="string"?t:"",this.applyVisibility(),this.invalidate()}applyVisibility(){for(let t of this.parts){let e=this.visibleMap.get(t.part.id)===!1,n=this.isolated===""||this.isolated===t.part.id,s=this.cavity&&wc.includes(t.part.role),r=this.cavity&&bs(t.part);t.group.visible=n&&!s&&(r||!e)}}buildClipPlane(t,e){let n=o_(e);return t==="x"?new ze(new O(-1,0,0),n):t==="y"?new ze(new O(0,-1,0),n):new ze(new O(0,0,-1),n)}updateClipping(){let t=[];if(this.cavity)t.push(this.buildClipPlane("z",this.productTopZ()+.4));else if(this.section!=="off"){let e=this.bounds,n=e?e.center:{x:0,y:0,z:0},s=this.section==="z"?n.z:this.section==="x"?n.x:n.y;t.push(this.buildClipPlane(this.section,s))}this.clippingPlanes=t;for(let e of this.parts)e.material.clippingPlanes=t,e.material.needsUpdate=!0;this.invalidate()}setSection(t){this.section=["off","x","y","z"].includes(t)?t:"off",this.updateClipping()}productTopZ(){let t=this.productBounds||this.bounds;return t?t.max.z:0}setProductHighlight(t){let e=!!t;for(let n of this.parts){let s=bs(n.part),r=n.part.role==="die-insert"||n.part.role==="die"||n.part.role==="draw-punch";e&&(s||r)?(n.material.emissive.copy(n.material.color),n.material.emissiveIntensity=s?.5:.14):(n.material.emissive.setRGB(0,0,0),n.material.emissiveIntensity=0)}this.invalidate()}setCavity(t){let e=!!t;return e&&!this.productBounds?!1:(this.cavity=e,this.applyVisibility(),this.updateClipping(),this.setProductHighlight(e),e?this.setCavityCamera():this.resetView(),this.invalidate(),!0)}setCavityCamera(){let t=this.productBounds||this.bounds;if(!t||!this.controls)return;let e=new O(t.center.x,t.center.y,t.center.z),n=Math.max(1,t.radius),s=new O(.1,-.18,1).normalize(),r=n/(.45*Math.sin(this.camera.fov*Math.PI/360));this.controls.target.copy(e),this.camera.position.copy(e).add(s.multiplyScalar(r)),this.camera.lookAt(e),this.controls.update()}setExplode(t){let e=Math.max(0,Math.min(1,Number(t)||0));if(!(e===this.explode&&this.formingOpen===0)){this.explode=e;for(let n of this.parts)n.group.scale.z=1,n.group.position.set(n.part.explode.xMm*e,n.part.explode.yMm*e,n.part.explode.zMm*e);this.formingOpen=0,this.invalidate()}}setForming(t){let{strokeMm:e,releaseMm:n,reason:s}=this.formingConfig;if(s)return;this.formingOpen=Math.max(0,Math.min(1,Number(t)||0)),this.explode=0;let r=e*this.formingOpen;for(let a of this.parts){let o=Od(a.part.motionGroup,r,n,a.geometry.boundingBox);a.group.scale.z=o.scale,a.group.position.set(0,0,o.z)}this.invalidate()}setWireframe(t){let e=!!t;if(e!==this.wireframe){this.wireframe=e;for(let n of this.parts)n.material.wireframe=e;this.invalidate()}}setTransparent(t){let e=!!t;if(e!==this.transparent){this.transparent=e;for(let n of this.parts)n.material.transparent=e||n.baseOpacity<1,n.material.opacity=e?Math.min(n.baseOpacity,.32):n.baseOpacity,n.material.depthWrite=!e&&n.baseOpacity>=1,n.material.needsUpdate=!0;this.invalidate()}}focusCategory(t){let e=Ms(this.parts.filter(a=>a.part.category===t).map(a=>a.part));if(!e)return!1;let n=new O(e.center.x,e.center.y,e.center.z),s=Math.max(1,e.radius);this.controls||this.createControls(),this.controls.target.copy(n);let r=s*2.6/Math.sin(this.camera.fov*Math.PI/360);this.camera.position.copy(n).add(Gd.clone().multiplyScalar(r)),this.camera.lookAt(n),this.controls.update();for(let a of this.parts){let o=a.part.category===t;a.material.emissive.copy(o?a.material.color:Ht.BLACK),a.material.emissiveIntensity=o?.3:0}return this.invalidate(),!0}clearCategoryFocus(){for(let t of this.parts)t.material.emissiveIntensity=0;this.invalidate()}resetView(){if(!this.initialView){this.fitCamera();return}this.camera.position.copy(this.initialView.position),this.controls.target.copy(this.initialView.target),this.controls.update(),this.invalidate()}dispose(){if(this.disposed)return;this.disposed=!0,this.frame&&(window.cancelAnimationFrame(this.frame),this.frame=0),this.observer&&this.observer.disconnect(),this.onWindowResize&&window.removeEventListener("resize",this.onWindowResize),this.themeObserver&&this.themeObserver.disconnect(),this.controls&&this.controls.dispose();for(let e of this.parts)e.geometry.dispose(),e.material.dispose(),e.edgeGeometry?.dispose(),e.edgeMaterial?.dispose();this.grid&&(this.grid.geometry.dispose(),this.grid.material.dispose());try{this.renderer.dispose()}catch{}let t=this.renderer&&this.renderer.domElement;t&&t.parentNode&&t.parentNode.removeChild(t),this.parts=[]}};function sc(i){let t=new Map;for(let e of i)t.set(e.id,e.visible!==!1);return t}function xi({active:i,disabled:t,title:e,onClick:n,children:s}){return(0,rt.jsx)("button",{type:"button",className:"fhmold-chip is-sm"+(i?" is-on":""),onClick:n,disabled:t,title:e,"aria-pressed":i===void 0?void 0:i,children:s})}function c_({off:i}){return(0,rt.jsxs)("svg",{width:"13",height:"13",viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:"1.8",strokeLinecap:"round",strokeLinejoin:"round","aria-hidden":"true",children:[(0,rt.jsx)("path",{d:"M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6-10-6-10-6Z"}),(0,rt.jsx)("circle",{cx:"12",cy:"12",r:"2.6"}),i?(0,rt.jsx)("path",{d:"M4 4l16 16"}):null]})}function h_(){return(0,rt.jsxs)("svg",{width:"13",height:"13",viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:"1.8",strokeLinecap:"round",strokeLinejoin:"round","aria-hidden":"true",children:[(0,rt.jsx)("circle",{cx:"12",cy:"12",r:"7"}),(0,rt.jsx)("path",{d:"M12 2v4M12 18v4M2 12h4M18 12h4"})]})}function Vd({scene:i,docPath:t=""}){let e=(0,Wt.useRef)(null),n=(0,Wt.useRef)(null),s=(0,Wt.useMemo)(()=>No(Array.isArray(i&&i.parts)?i.parts:[]),[i]),r=(0,Wt.useMemo)(()=>s.filter(ot=>ot.positions&&ot.indices),[s]),[a,o]=(0,Wt.useState)(""),[l,c]=(0,Wt.useState)(!1),[d,p]=(0,Wt.useState)(()=>sc(s)),[h,u]=(0,Wt.useState)(""),[g,v]=(0,Wt.useState)(0),[m,f]=(0,Wt.useState)(!1),[M,C]=(0,Wt.useState)(!1),[T,R]=(0,Wt.useState)(!1),[A,x]=(0,Wt.useState)(!1),[S,B]=(0,Wt.useState)(0),I=(0,Wt.useMemo)(()=>Ql(i),[i]),F=S*(I.strokeMm||0),[V,K]=(0,Wt.useState)("off"),[N,W]=(0,Wt.useState)(!1),[j,q]=(0,Wt.useState)(""),[st,Y]=(0,Wt.useState)(()=>typeof window>"u"||typeof window.matchMedia!="function"?!1:window.matchMedia("(prefers-reduced-motion: reduce)").matches);(0,Wt.useEffect)(()=>{let ot=window.matchMedia?.("(prefers-reduced-motion: reduce)"),$t=()=>{Y(ot.matches),ot.matches&&x(!1)};return ot?.addEventListener?.("change",$t),()=>ot?.removeEventListener?.("change",$t)},[]);let nt=(0,Wt.useMemo)(()=>{let ot=i&&i.animation||{},$t=(D,Ne)=>Number.isFinite(Number(D))?Math.min(6e3,Math.max(0,Number(D))):Ne;return{closeMs:Math.max(400,$t(ot.closeMs,1500)),holdMs:$t(ot.holdMs,700),openMs:Math.max(400,$t(ot.openMs,1500)),restMs:$t(ot.restMs,400)}},[i]),it=(0,Wt.useMemo)(()=>s.some(ot=>bs(ot)&&ot.positions),[s]),wt=(0,Wt.useMemo)(()=>Rc(s),[s]),kt=i&&i.manufacturing||{},$=kt.detailCheck||i&&i.detailCheck||null,xt=kt.detailFeatureSummary||i&&i.detailFeatureSummary||null,vt=$&&$.summary?$.summary:null;(0,Wt.useEffect)(()=>{p(sc(s)),u(""),v(0),f(!1),C(!1),R(!1),x(!1),B(0),K("off"),W(!1),q("")},[i,s]),(0,Wt.useEffect)(()=>{let ot=e.current;if(!ot||r.length===0)return;let $t=null;o(""),c(!1);try{$t=new rc(ot,i),n.current=$t,c(!0)}catch(D){n.current=null,o(D instanceof Error?D.message:String(D))}return()=>{n.current=null,c(!1),$t&&$t.dispose()}},[i,r.length]),(0,Wt.useEffect)(()=>{n.current&&n.current.setVisibleMap(d)},[d]),(0,Wt.useEffect)(()=>{n.current&&n.current.setIsolate(h)},[h]),(0,Wt.useEffect)(()=>{g>0?n.current?.setExplode(g):I.reason?n.current?.setExplode(0):n.current?.setForming(S)},[g,S,I]),(0,Wt.useEffect)(()=>{n.current&&n.current.setWireframe(m)},[m]),(0,Wt.useEffect)(()=>{n.current&&n.current.setTransparent(M)},[M]),(0,Wt.useEffect)(()=>{n.current&&(T?n.current.focusCategory("strip"):n.current.clearCategoryFocus())},[T,l]),(0,Wt.useEffect)(()=>{n.current&&typeof n.current.setSection=="function"&&n.current.setSection(V)},[V,l]),(0,Wt.useEffect)(()=>{let ot=n.current;!ot||typeof ot.setCavity!="function"||(N?ot.setCavity(!0)||(W(!1),q("当前场景没有产品/条料网格，无法进入型腔视图；请先按加工级重建 3D 或查看 2D 排样图")):ot.cavity&&ot.setCavity(!1))},[N,l]),(0,Wt.useEffect)(()=>{if(!A||!l||a||st||I.reason)return;let{openMs:ot,restMs:$t,closeMs:D,holdMs:Ne}=nt,de=ot+$t+D+Ne,me=n.current?.formingOpen||0,_t=performance.now()-Math.acos(1-2*me)*ot/Math.PI,Me=0,Lt=()=>{let Bt=(performance.now()-_t)%de,w=Bt<ot?Bt/ot:1-Math.max(0,Math.min(1,(Bt-ot-$t)/D));B((1-Math.cos(w*Math.PI))/2),Me=window.requestAnimationFrame(Lt)};return Me=window.requestAnimationFrame(Lt),()=>window.cancelAnimationFrame(Me)},[A,l,a,st,nt,I]);let Et=l&&!a,yt=(0,Wt.useCallback)(()=>{R(ot=>!ot&&n.current&&!n.current.focusCategory("strip")?!1:!ot)},[]),Xt=(0,Wt.useCallback)(()=>{W(!1),v(0),st?B(ot=>ot>0?0:1):x(ot=>!ot)},[st]),we=(0,Wt.useCallback)(()=>{x(!1),W(!1),K(ot=>{let $t=["off","x","y","z"];return $t[($t.indexOf(ot)+1)%$t.length]})},[]),Ot=(0,Wt.useCallback)(()=>{x(!1),B(0),W(ot=>(ot||v(0),!ot))},[]),ae=(0,Wt.useCallback)(()=>{p(sc(s)),u(""),v(0),f(!1),C(!1),R(!1),x(!1),B(0),K("off"),W(!1),q(""),n.current?.setForming(0),n.current&&n.current.clearCategoryFocus()},[s]),oe=i&&i.design||{},Yt=oe.dieBase||{},Te=oe.dieType||{},xe=oe.strip||{},Pe=oe.press||{},_e=i&&i.stats||{},ln=Math.max(0,Number(_e.meshErrors)||0),Ee=Yt.wMm>0&&Yt.lMm>0&&Yt.hMm>0?Yt.wMm+" × "+Yt.lMm+" × "+Yt.hMm+" mm":"",Ke=xe.mode&&xe.mode!=="none"&&xe.widthMm>0?yr(xe.mode)+" 条宽 "+Pt(xe.widthMm,1)+" mm":"";return(0,rt.jsxs)("div",{className:"fhmold-viewer",children:[(0,rt.jsxs)("div",{className:"fhmold-viewer-stage",children:[(0,rt.jsxs)("div",{className:"fhmold-viewer-toolbar",children:[(0,rt.jsxs)("label",{className:"fhmold-field",children:[(0,rt.jsx)("span",{className:"fhmold-field-label",children:"分解"}),(0,rt.jsx)("input",{type:"range",className:"fhmold-slider",min:"0",max:"1",step:"0.01",value:g,onChange:ot=>{x(!1),B(0),v(Number(ot.target.value))},"aria-label":"分解视图",disabled:!Et}),(0,rt.jsxs)("span",{className:"fhmold-field-value",children:[Math.round(g*100),"%"]})]}),(0,rt.jsx)(xi,{active:V!=="off",disabled:!Et,title:"循环剖切：关 → X → Y → Z（Three.js 局部裁剪平面）",onClick:we,children:"剖切 "+(V==="off"?"关":V.toUpperCase())}),(0,rt.jsx)(xi,{active:N,disabled:!Et,title:"隐藏上模/凸模/压边圈，沿产品顶面 Z 剖切并俯视型腔，产品高亮",onClick:Ot,children:"型腔视图"}),(0,rt.jsx)(xi,{active:m,disabled:!Et,title:"切换线框显示",onClick:()=>f(ot=>!ot),children:"线框"}),(0,rt.jsx)(xi,{active:M,disabled:!Et,title:"半透明显示内部结构",onClick:()=>C(ot=>!ot),children:"透明"}),it?(0,rt.jsx)(xi,{active:T,disabled:!Et,title:"相机聚焦条料/落料件位置并高亮实体",onClick:yt,children:"定位产品"}):null,(0,rt.jsx)(xi,{disabled:!Et,title:"相机回到初始视图",onClick:()=>n.current&&n.current.resetView(),children:"重置视图"}),(0,rt.jsx)(xi,{disabled:!Et,title:"恢复默认显隐、分解与显示模式",onClick:ae,children:"重置显示"}),(0,rt.jsx)("span",{className:"fhmold-toolbar-spacer"}),(0,rt.jsxs)("span",{className:"fhmold-muted",style:{fontSize:12,whiteSpace:"nowrap"},children:[r.length," / ",s.length," 个零件 · 单位 mm"]})]}),(0,rt.jsxs)("div",{className:"fhmold-motion",children:[(0,rt.jsx)(xi,{active:A||st&&S>0,disabled:!Et||!!I.reason,title:I.reason||"按装配行程预览上模和卸料或压边机构",onClick:Xt,children:st?S>0?"闭模":"开模":A?"暂停开合":"开合预览"}),I.reason?(0,rt.jsx)("span",{children:I.reason}):(0,rt.jsxs)(rt.Fragment,{children:[(0,rt.jsxs)("label",{className:"fhmold-field",children:[(0,rt.jsx)("span",{children:"上模"}),(0,rt.jsx)("input",{type:"range",className:"fhmold-slider",min:"0",max:I.strokeMm,step:"any",value:F,disabled:!Et,"aria-label":"上模行程","aria-valuetext":Pt(F,2)+" mm",onChange:ot=>{x(!1),W(!1),v(0),B(Number(ot.target.value)/I.strokeMm)}}),(0,rt.jsxs)("span",{children:[Pt(F,2)," / ",Pt(I.strokeMm,1)," mm"]})]}),(0,rt.jsxs)("span",{children:[s.some(ot=>ot.id==="blank-holder")?"压边圈":"卸料板"," ",Pt(Math.max(0,F-I.releaseMm),2)," mm"]}),(0,rt.jsxs)("span",{className:I.warning?"is-warn":"",children:[I.warning?"开合待复核 · ":"","仅轴向预览，未模拟成形或顶出"]})]})]}),(0,rt.jsxs)("div",{className:"fhmold-viewer-host",ref:e,children:[(0,rt.jsxs)("div",{className:"fhmold-canvas-overlay",children:[Ee?(0,rt.jsxs)("span",{className:"fhmold-canvas-chip is-accent",title:"模架外形尺寸",children:["模架 ",Ee]}):null,Te.name?(0,rt.jsxs)("span",{className:"fhmold-canvas-chip",children:[Te.name,Te.stationCount>1?" · "+Te.stationCount+" 工位":""]}):null,Ke?(0,rt.jsx)("span",{className:"fhmold-canvas-chip",children:Ke}):null,Pe.tonnageT>0?(0,rt.jsxs)("span",{className:"fhmold-canvas-chip",children:[Ss(Pe.tonnageT),Pe.model?" · "+Pe.model:""]}):null,g>0?(0,rt.jsxs)("span",{className:"fhmold-canvas-chip",children:["分解 ",Math.round(g*100),"%"]}):null,V!=="off"?(0,rt.jsx)("span",{className:"fhmold-canvas-chip",children:"剖切 "+V.toUpperCase()+" 向"}):null,N?(0,rt.jsx)("span",{className:"fhmold-canvas-chip is-accent",children:"型腔视图 · 产品对照"}):null,j?(0,rt.jsx)("span",{className:"fhmold-canvas-chip is-warn",children:j}):null,h?(0,rt.jsx)("span",{className:"fhmold-canvas-chip",children:"隔离 1 个零件"}):null,T?(0,rt.jsx)("span",{className:"fhmold-canvas-chip is-accent",children:"已聚焦条料 / 落料件"}):null,wt.summary.pass+wt.summary.warn>0?(0,rt.jsx)("span",{className:"fhmold-canvas-chip"+(wt.summary.warn>0?" is-warn":" is-accent"),title:wt.checks.map(ot=>ot.label+"："+ot.detail+"（"+ot.status+"）").join(`
`),children:"装配校验 · "+(wt.summary.warn>0?wt.summary.warn+" 项警告":wt.summary.pass+" 项通过")}):null,vt?(0,rt.jsxs)("span",{className:"fhmold-canvas-chip"+(Number(vt.warn)+Number(vt.fail)>0?" is-warn":" is-accent"),title:"细节校核：通过 "+(vt.pass||0)+" / 警告 "+(vt.warn||0)+" / 失败 "+(vt.fail||0),children:["细节校核 · "+(Number(vt.warn)+Number(vt.fail)>0?Number(vt.warn)+Number(vt.fail)+" 项待复核":(vt.pass||0)+" 项通过"),xt&&(xt.featureCount||xt.total)?" · 特征 "+(xt.featureCount||xt.total):""]}):null,ln>0?(0,rt.jsxs)("span",{className:"fhmold-canvas-chip is-warn",children:[ln," 个零件缺网格"]}):null]}),Et?(0,rt.jsx)("div",{className:"fhmold-canvas-hint",children:"拖拽旋转 · 滚轮缩放 · 右键平移"}):null,!a&&!l&&r.length>0?(0,rt.jsxs)("div",{className:"fhmold-canvas-fallback",role:"status",children:[(0,rt.jsx)("div",{className:"fhmold-spinner","aria-hidden":"true"}),(0,rt.jsx)("div",{className:"fhmold-canvas-fallback-desc",children:"正在初始化 3D 视图…"})]}):null,a?(0,rt.jsxs)("div",{className:"fhmold-canvas-fallback",role:"alert",children:[(0,rt.jsxs)("div",{className:"fhmold-canvas-fallback-title",children:[(0,rt.jsxs)("svg",{width:"15",height:"15",viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:"1.8",strokeLinecap:"round",strokeLinejoin:"round","aria-hidden":"true",children:[(0,rt.jsx)("path",{d:"M12 3 2.6 20h18.8L12 3Z"}),(0,rt.jsx)("path",{d:"M12 9v5M12 17v.4"})]}),(0,rt.jsx)("span",{children:a===xs?xs:"3D 视图初始化失败"})]}),(0,rt.jsx)("div",{className:"fhmold-canvas-fallback-desc",children:a===xs?"当前窗口或系统没有可用的 WebGL 上下文；概览、2D 图纸、BOM、工艺、报价与风险页签不受影响。":a})]}):null,r.length===0?(0,rt.jsxs)("div",{className:"fhmold-canvas-fallback",role:"status",children:[(0,rt.jsx)("div",{className:"fhmold-canvas-fallback-title",children:"暂无可显示的 3D 网格"}),(0,rt.jsx)("div",{className:"fhmold-canvas-fallback-desc",children:"方案中没有可显示的三维模型；请确认生成方案时开启了三维构建，或查看二维图纸页签。"})]}):null]})]}),(0,rt.jsxs)("aside",{className:"fhmold-parts",children:[(0,rt.jsxs)("div",{className:"fhmold-parts-head",children:[(0,rt.jsx)("span",{className:"fhmold-parts-title",children:"零件列表"}),(0,rt.jsx)("span",{className:"fhmold-muted",style:{fontSize:12},children:s.length}),(0,rt.jsxs)("span",{className:"fhmold-parts-actions",children:[(0,rt.jsx)("button",{type:"button",className:"fhmold-chip is-sm",onClick:ae,title:"全部显示并恢复默认状态",children:"全部显示"}),h?(0,rt.jsx)("button",{type:"button",className:"fhmold-chip is-sm is-on",onClick:()=>u(""),title:"取消隔离",children:"取消隔离"}):null]})]}),(0,rt.jsx)("div",{className:"fhmold-parts-list",children:s.length===0?(0,rt.jsxs)("div",{className:"fhmold-empty",style:{minHeight:120},children:[(0,rt.jsx)("div",{className:"fhmold-empty-title",children:"没有零件"}),(0,rt.jsx)("div",{className:"fhmold-empty-desc",children:"方案中没有三维装配零件。"})]}):s.map(ot=>{let $t=d.get(ot.id)===!1,D=h===ot.id,Ne=!!(ot.positions&&ot.indices),de=ot.category==="strip";return(0,rt.jsxs)("div",{className:"fhmold-part-row"+($t?" is-hidden":"")+(D?" is-isolated":"")+(de&&T?" is-product":""),children:[(0,rt.jsx)("span",{className:"fhmold-part-swatch",style:{background:ot.color},title:"颜色 "+ot.color}),(0,rt.jsxs)("span",{className:"fhmold-part-main",children:[(0,rt.jsx)("span",{className:"fhmold-part-name",title:ot.name,children:ot.name}),(0,rt.jsxs)("span",{className:"fhmold-part-cat",children:[Ro(ot.role)," · ",Ic(ot.category),ot.role==="product"?" · 产品 ghost":"",ot.profilePunch?" · 异形冲头":"",de?" · 成型位置":"",Ne?"":" · 无网格",ot.explode.xMm||ot.explode.yMm||ot.explode.zMm?" · 可分解":""]})]}),(0,rt.jsxs)("span",{className:"fhmold-part-actions",children:[(0,rt.jsx)("button",{type:"button",className:"fhmold-icon-btn"+($t?"":" is-on"),onClick:()=>toggleVisible(ot.id),"aria-label":$t?"显示零件 "+ot.name:"隐藏零件 "+ot.name,title:$t?"显示":"隐藏",children:(0,rt.jsx)(c_,{off:$t})}),(0,rt.jsx)("button",{type:"button",className:"fhmold-icon-btn"+(D?" is-on":""),onClick:()=>u(D?"":ot.id),"aria-label":D?"取消隔离 "+ot.name:"隔离零件 "+ot.name,title:D?"取消隔离":"隔离",disabled:!Ne,children:(0,rt.jsx)(h_,{})})]})]},ot.id)})})]})]})}function d_(i,t){let e=String(i||"");return/条料|带料|坯料|料带/.test(e)?"strip":/产品|制件|工件/.test(e)?"product":/凸模|冲头|冲孔|落料|冲裁/.test(e)?t==="injection"?"insert":"punch":/凹模|镶块/.test(e)?t==="injection"?"insert":"die":/导柱|导套|导向/.test(e)?t==="injection"?"pin":"guide":/弹簧/.test(e)?t==="injection"?"pin":"spring":/顶针|顶杆|回针/.test(e)?t==="injection"?"pin":"other":/水嘴|水路|冷却|堵头|隔水片/.test(e)?t==="injection"?"cooling":"other":/滑块|斜顶/.test(e)?t==="injection"?"slider":"other":/浇口|流道|喷嘴|定位圈/.test(e)?t==="injection"?"sprue":"other":/螺钉|螺栓|销|吊环/.test(e)?t==="injection"?"screw":"fastener":/模板|模座|板|垫|座/.test(e)?"plate":"other"}var Hd=["#3b82f6","#ef4444","#10b981","#f59e0b","#8b5cf6","#06b6d4","#ec4899","#84cc16"],u_={insert:"#22c55e",product:"#f59e0b",slider:"#f97316",cooling:"#06b6d4",pin:"#facc15",screw:"#64748b",spring:"#a855f7",sprue:"#b45309",punch:"#f97316",die:"#14b8a6",guide:"#06b6d4",fastener:"#64748b",strip:"#facc15",other:"#8b5cf6"};function f_(i,t,e){let n=String(i||"");if(t==="insert"){if(/型腔|凹模/.test(n))return"#ef4444";if(/型芯|凸模/.test(n))return"#22c55e"}if(t==="plate"){let s=0;for(let r=0;r<n.length;r+=1)s=s*31+n.charCodeAt(r)>>>0;return Hd[(s+e)%Hd.length]}return u_[t]||"#8b5cf6"}function p_(i,t){return t==="injection"?i==="plate"?.2:i==="insert"?.55:i==="product"?.9:i==="sprue"||i==="other"?.78:1:i==="plate"?.24:i==="die"?.5:i==="strip"?.85:i==="other"?.78:1}function m_(i,t,e="hardware"){let n=Array.isArray(t&&t.meshes)?t.meshes:[];if(n.length===0)return null;let s=n.map(h=>{let u=h.positions||[],g=[1/0,1/0,1/0],v=[-1/0,-1/0,-1/0];for(let m=0;m<u.length;m+=3)for(let f=0;f<3;f+=1){let M=u[m+f];M<g[f]&&(g[f]=M),M>v[f]&&(v[f]=M)}return{min:g,max:v,center:[(g[0]+v[0])/2,(g[1]+v[1])/2,(g[2]+v[2])/2]}}),r=[1/0,1/0,1/0],a=[-1/0,-1/0,-1/0];s.forEach(h=>{for(let u=0;u<3;u+=1)r[u]=Math.min(r[u],h.min[u]),a[u]=Math.max(a[u],h.max[u])});let o=[(r[0]+a[0])/2,(r[1]+a[1])/2,(r[2]+a[2])/2],l=[a[0]-r[0],a[1]-r[1],a[2]-r[2]],c=Math.max(l[0],l[1],l[2])||1,d=Fd(i.parts,n),p=n.map((h,u)=>{let g=d[u],v=g?.category||d_(h.name,e),m=s[u].center[0]-o[0],f=s[u].center[1]-o[1],M=s[u].center[2]-o[2],C=Math.sqrt(m*m+f*f+M*M)||1,T=c*.12;return{id:g?.id||"step-part-"+(u+1),role:g?.role,name:h.name||"STEP 零件 "+(u+1),category:v,color:g?.color||f_(h.name,v,u),visible:!0,opacity:g?.opacity??p_(v,e),motionGroup:g?.motionGroup||"",explode:{xMm:m/C*T,yMm:f/C*T,zMm:M/C*T},positions:h.positions instanceof Float32Array?h.positions:new Float32Array(h.positions||[]),indices:h.indices instanceof Uint32Array?h.indices:new Uint32Array(h.indices||[])}});return{...i,detail:i&&i.detail?i.detail:"machining",parts:p,stats:{...i&&i.stats?i.stats:{},renderableParts:p.length,meshErrors:0},manufacturing:{...i&&i.manufacturing?i.manufacturing:{},partsCount:p.length,solidCount:p.length},expectedParts:i.manufacturing?.partsCount||0}}function Wd({scene:i,docPath:t=""}){let e=a_(i,t),[n,s]=(0,Wt.useState)(e?{status:"loading",scene:null,error:""}:{status:"fallback",scene:i,error:""});return(0,Wt.useEffect)(()=>{if(!e){s({status:"fallback",scene:i,error:""});return}let r=!1;s({status:"loading",scene:null,error:""});let a=typeof window<"u"?window.__PLANB__:null,o=a&&a.host;if(!o||typeof o.readPreviewCadMesh!="function"){s({status:"fallback",scene:i,error:"当前宿主未提供 STEP 网格读取接口，已回退预览网格"});return}return o.readPreviewCadMesh(e).then(l=>{if(r)return;if(!l||l.error)throw new Error(l&&l.error?l.error:"无法读取 STEP 装配");let c=m_(i,l,"hardware");if(!c)throw new Error("STEP 装配没有可渲染实体");s({status:"ready",scene:c,error:""})}).catch(l=>{r||s({status:"fallback",scene:i,error:l instanceof Error?l.message:String(l)})}),()=>{r=!0}},[e,i]),n.status==="loading"?(0,rt.jsxs)("div",{className:"fhmold-native3d",children:[(0,rt.jsx)("div",{className:"fhmold-native3d-bar",children:(0,rt.jsx)("span",{className:"fhmold-native3d-title",children:"模具 3D · 正在读取完整 STEP 装配…"})}),(0,rt.jsxs)("div",{className:"fhmold-loading",children:[(0,rt.jsx)("span",{className:"fhmold-spinner"}),"加载完整装配零件模型"]})]}):n.status==="fallback"?(0,rt.jsxs)("div",{className:"fhmold-native3d",children:[(0,rt.jsxs)("div",{className:"fhmold-native3d-bar",children:[(0,rt.jsx)("span",{className:"fhmold-native3d-title",children:"模具 3D · 预览网格"}),n.error?(0,rt.jsx)("span",{className:"fhmold-native3d-error",children:n.error}):null]}),(0,rt.jsx)("div",{className:"fhmold-native3d-body",children:(0,rt.jsx)(Vd,{scene:n.scene,docPath:t})})]}):(0,rt.jsx)(Vd,{scene:n.scene,docPath:t})}var _s=$e("react");var ie=$e("react/jsx-runtime"),Xd=50,qd=200,Yd=10,Kd=["script","foreignobject","iframe","object","embed","link","meta"];function g_(i){let t=typeof i=="string"?i.trim().toLowerCase():"";return t===""?!1:t.startsWith("#")||t.startsWith("data:image/")}function x_(i){let t=i;for(let e of Kd){let n=new RegExp("<\\s*"+e+"\\b[\\s\\S]*?<\\s*/\\s*"+e+"\\s*>","gi"),s=new RegExp("<\\s*"+e+"\\b[^>]*?/?\\s*>","gi");t=t.replace(n,"").replace(s,"")}return t}function __(i){return i.replace(/\son[a-zA-Z]+\s*=\s*"[^"]*"/g,"").replace(/\son[a-zA-Z]+\s*=\s*'[^']*'/g,"").replace(/\son[a-zA-Z]+\s*=\s*[^\s>]+/g,"").replace(/\s(href|xlink:href)\s*=\s*"\s*javascript:[^"]*"/gi,"").replace(/\s(href|xlink:href)\s*=\s*'\s*javascript:[^']*'/gi,"").replace(/\sstyle\s*=\s*"[^"]*(javascript:|expression\s*\()[^"]*"/gi,"")}function v_(i){if(typeof i!="string")return"";let t=i.trim();if(!t||(t=t.replace(/<\?xml[\s\S]*?\?>/gi,"").replace(/<!--[\s\S]*?-->/g,"").trim(),!/^<svg[\s>]/i.test(t)))return"";t=x_(t),t=__(t);let e=t.toLowerCase().lastIndexOf("</svg>");return e===-1?"":t.slice(0,e+6).trim()}function y_(i,t){let n=new DOMParser().parseFromString(i,"image/svg+xml"),s=n.documentElement;if(!s||(s.tagName||"").toLowerCase()!=="svg"||n.getElementsByTagName("parsererror").length>0)return"";let a=Array.from(n.getElementsByTagName("*")),o=[];for(let l of a){let c=(l.tagName||"").toLowerCase();if(Kd.includes(c)){o.push(l);continue}for(let d of Array.from(l.attributes)){let p=d.name.toLowerCase();if(p.startsWith("on")){l.removeAttribute(d.name);continue}if(p==="href"||p==="xlink:href"){g_(d.value)||l.removeAttribute(d.name);continue}p==="style"&&/(javascript:|expression\s*\()/i.test(d.value)&&l.removeAttribute(d.name)}}for(let l of o)l.parentNode&&l.parentNode.removeChild(l);if(typeof s.outerHTML=="string"&&s.outerHTML.trim()!=="")return s.outerHTML;if(typeof XMLSerializer<"u")try{return new XMLSerializer().serializeToString(s)}catch{return t}return t}function b_(i){let t=v_(i);if(!t)return"";if(typeof DOMParser>"u"||typeof document>"u")return t;try{return y_(t,t)}catch{return t}}function Zd({title:i,desc:t}){return(0,ie.jsxs)("div",{className:"fhmold-empty",children:[(0,ie.jsx)("div",{className:"fhmold-empty-icon","aria-hidden":"true",children:(0,ie.jsxs)("svg",{width:"18",height:"18",viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:"1.8",strokeLinecap:"round",strokeLinejoin:"round",children:[(0,ie.jsx)("rect",{x:"3",y:"5",width:"18",height:"14",rx:"2"}),(0,ie.jsx)("path",{d:"M3 9h18M8 5v14"})]})}),(0,ie.jsx)("div",{className:"fhmold-empty-title",children:i}),(0,ie.jsx)("div",{className:"fhmold-empty-desc",children:t})]})}function Jd({drawings:i}){let t=(0,_s.useMemo)(()=>Array.isArray(i)?i:[],[i]),[e,n]=(0,_s.useState)(""),[s,r]=(0,_s.useState)(100),a=t.find(c=>c.id===e)||t[0]||null,o=(0,_s.useMemo)(()=>a?b_(a.svg):"",[a]);if(t.length===0)return(0,ie.jsx)(Zd,{title:"方案未包含二维图纸",desc:"方案中没有二维图纸；生成方案时启用出图后可查看模具总装图、排样图、凸模固定板与凹模板、零件明细。"});let l=c=>r(Math.max(Xd,Math.min(qd,c)));return(0,ie.jsxs)("div",{className:"fhmold-drawing",children:[(0,ie.jsxs)("div",{className:"fhmold-drawing-toolbar",children:[(0,ie.jsxs)("label",{className:"fhmold-field",children:[(0,ie.jsx)("span",{className:"fhmold-field-label",children:"图纸"}),(0,ie.jsx)("select",{className:"fhmold-select",value:a?a.id:"",onChange:c=>n(c.target.value),"aria-label":"选择图纸",children:t.map((c,d)=>(0,ie.jsxs)("option",{value:c.id,children:[d+1,". ",c.title]},c.id))})]}),a?(0,ie.jsxs)("span",{className:"fhmold-drawing-meta",children:[a.sheetSize?(0,ie.jsx)("span",{className:"fhmold-tag",children:a.sheetSize}):null,a.widthMm>0&&a.heightMm>0?(0,ie.jsxs)("span",{className:"fhmold-mono",children:[je(a.widthMm,0)," × ",je(a.heightMm,0)]}):null]}):null,(0,ie.jsx)("span",{className:"fhmold-toolbar-spacer"}),(0,ie.jsxs)("span",{className:"fhmold-zoom",children:[(0,ie.jsx)("button",{type:"button",className:"fhmold-icon-btn",onClick:()=>l(s-Yd),disabled:s<=Xd,"aria-label":"缩小图纸",children:(0,ie.jsx)("svg",{width:"13",height:"13",viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:"2",strokeLinecap:"round",children:(0,ie.jsx)("path",{d:"M5 12h14"})})}),(0,ie.jsxs)("span",{className:"fhmold-zoom-value","aria-live":"polite",children:[s,"%"]}),(0,ie.jsx)("button",{type:"button",className:"fhmold-icon-btn",onClick:()=>l(s+Yd),disabled:s>=qd,"aria-label":"放大图纸",children:(0,ie.jsx)("svg",{width:"13",height:"13",viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:"2",strokeLinecap:"round",children:(0,ie.jsx)("path",{d:"M12 5v14M5 12h14"})})}),(0,ie.jsx)("button",{type:"button",className:"fhmold-icon-btn",onClick:()=>r(100),disabled:s===100,"aria-label":"恢复 100% 缩放",children:(0,ie.jsx)("svg",{width:"13",height:"13",viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:"1.8",strokeLinecap:"round",strokeLinejoin:"round",children:(0,ie.jsx)("path",{d:"M4 9V5h4M20 9V5h-4M4 15v4h4M20 15v4h-4"})})})]})]}),o?(0,ie.jsx)("div",{className:"fhmold-drawing-stage",children:(0,ie.jsxs)("div",{className:"fhmold-drawing-sheet",style:{width:s+"%"},children:[(0,ie.jsx)("div",{dangerouslySetInnerHTML:{__html:o}}),(0,ie.jsxs)("div",{className:"fhmold-drawing-note",children:[a.title,a.sheetSize?" · "+a.sheetSize+" 图幅":""," · 已通过安全检查"]})]})}):(0,ie.jsx)(Zd,{title:"该图纸无法显示",desc:"图纸内容为空或未通过安全检查，已隐藏显示。可切换其他图纸，或重新生成方案。"})]})}var Nn=$e("react");var E=$e("react/jsx-runtime"),$d={design:"设计",material:"材料","standard-parts":"标准件",standardParts:"标准件",machining:"加工","heat-treatment":"热处理",heatTreatment:"热处理",tryout:"试模",management:"管理费","risk-reserve":"风险储备",risk:"风险储备",profit:"利润",tax:"税金",other:"其他"};function ac(i){let t=typeof i.id=="string"?i.id:"",e=typeof i.name=="string"?i.name.trim():"";return e&&e!==t?e:$d[t]||$d[t.toLowerCase()]||e||t||"其他"}function sn(i){let t=typeof i=="string"?i.trim():"";return t===""?"—":t}var M_={high:"高",medium:"中",low:"低"};function S_(i){let t=typeof i=="string"?i.trim():"";return t?M_[t.toLowerCase()]||t:""}function Oi({title:i,sub:t,side:e}){return(0,E.jsxs)("div",{className:"fhmold-section-head",children:[(0,E.jsx)("h3",{className:"fhmold-section-title",children:i}),t?(0,E.jsx)("span",{className:"fhmold-section-sub",children:t}):null,e?(0,E.jsx)("span",{className:"fhmold-section-side",children:e}):null]})}function To({title:i,desc:t}){return(0,E.jsxs)("div",{className:"fhmold-empty",children:[(0,E.jsx)("div",{className:"fhmold-empty-icon","aria-hidden":"true",children:(0,E.jsx)("svg",{width:"18",height:"18",viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:"1.8",strokeLinecap:"round",strokeLinejoin:"round",children:(0,E.jsx)("path",{d:"M4 6h16M4 12h16M4 18h10"})})}),(0,E.jsx)("div",{className:"fhmold-empty-title",children:i}),(0,E.jsx)("div",{className:"fhmold-empty-desc",children:t})]})}function jd({rows:i}){let t=Array.isArray(i)?i:[],e=(0,Nn.useMemo)(()=>Nc(t),[t]),n=(0,Nn.useMemo)(()=>t.filter(l=>l.group==="punch"&&l.profile),[t]),[s,r]=(0,Nn.useState)("all"),a=s==="all"?t:t.filter(l=>(l.group||"other")===s),o=(0,Nn.useMemo)(()=>{let l=0,c=0;for(let d of a)l+=Number(d.qty)||0,c+=Number(d.amountCny)||0;return{qty:l,amount:c}},[a]);return t.length===0?(0,E.jsx)(To,{title:"物料清单为空",desc:"方案中还没有物料明细；请重新生成完整方案后再查看。"}):(0,E.jsxs)("div",{className:"fhmold-bom",children:[(0,E.jsx)("div",{className:"fhmold-bom-summary",children:e.map(l=>(0,E.jsxs)("div",{className:"fhmold-bom-group",children:[(0,E.jsxs)("span",{className:"fhmold-bom-group-head",children:[(0,E.jsx)("span",{className:"fhmold-tag is-"+l.id,children:Mi[l.id]}),(0,E.jsxs)("span",{className:"fhmold-bom-group-count",children:[l.count," 项"]})]}),(0,E.jsx)("span",{className:"fhmold-bom-group-amount",children:pe(l.amountCny)}),(0,E.jsxs)("span",{className:"fhmold-bom-group-sub",children:["数量 ",Pt(l.qty,l.qty%1===0?0:1),l.id==="punch"&&n.length>0?" · 异形 "+n.length+" 项":""]})]},l.id))}),(0,E.jsxs)("div",{className:"fhmold-table-toolbar is-card",children:[(0,E.jsxs)("div",{className:"fhmold-chips",role:"group","aria-label":"BOM 分组过滤",children:[(0,E.jsxs)("button",{type:"button",className:"fhmold-chip is-sm"+(s==="all"?" is-on":""),onClick:()=>r("all"),children:["全部 ",t.length]}),e.map(l=>(0,E.jsxs)("button",{type:"button",className:"fhmold-chip is-sm"+(s===l.id?" is-on":""),onClick:()=>r(l.id),children:[Mi[l.id]," ",l.count]},l.id))]}),(0,E.jsxs)("span",{className:"fhmold-muted",style:{marginLeft:"auto",display:"inline-flex",alignItems:"center",gap:6,fontSize:12,whiteSpace:"nowrap"},children:[n.length>0?(0,E.jsxs)("span",{className:"fhmold-tag is-punch",title:"矩形/长槽/端子口等异形冲头单独保留在冲头分组",children:["异形冲头 ",n.length," 项"]}):null,"单价与金额为参考估算（CNY）"]})]}),(0,E.jsxs)("div",{className:"fhmold-card fhmold-bom-card",children:[(0,E.jsx)("div",{className:"fhmold-table-scroll",children:(0,E.jsxs)("table",{className:"fhmold-table",children:[(0,E.jsx)("thead",{children:(0,E.jsxs)("tr",{children:[(0,E.jsx)("th",{className:"is-num",style:{width:40},children:"序号"}),(0,E.jsx)("th",{children:"分组"}),(0,E.jsx)("th",{children:"名称"}),(0,E.jsx)("th",{children:"规格"}),(0,E.jsx)("th",{children:"标准"}),(0,E.jsx)("th",{children:"材质"}),(0,E.jsx)("th",{className:"is-num",children:"数量"}),(0,E.jsx)("th",{children:"单位"}),(0,E.jsx)("th",{className:"is-num",children:"单价"}),(0,E.jsx)("th",{className:"is-num",children:"金额"})]})}),(0,E.jsx)("tbody",{children:a.map((l,c)=>(0,E.jsxs)("tr",{children:[(0,E.jsx)("td",{className:"is-num",children:Pt(l.no||c+1,0)}),(0,E.jsx)("td",{children:(0,E.jsx)("span",{className:"fhmold-tag is-"+l.group,children:Mi[l.group]||"其他"})}),(0,E.jsxs)("td",{className:"is-strong",children:[sn(l.name),l.profile?(0,E.jsx)("span",{className:"fhmold-tag is-punch",style:{marginLeft:6},title:l.kindLabel+(l.shapeLabel?" · "+l.shapeLabel:""),children:"异形冲头"}):null]}),(0,E.jsx)("td",{children:sn(l.spec)}),(0,E.jsx)("td",{className:"is-mono",children:sn(l.standard)}),(0,E.jsx)("td",{children:sn(l.material)}),(0,E.jsx)("td",{className:"is-num",children:Pt(l.qty,l.qty%1===0?0:1)}),(0,E.jsx)("td",{children:sn(l.unit)}),(0,E.jsx)("td",{className:"is-num",children:pe(l.unitPriceCny)}),(0,E.jsx)("td",{className:"is-num",children:pe(l.amountCny)})]},(l.no||c+1)+"-"+l.name+"-"+c))})]})}),(0,E.jsxs)("div",{className:"fhmold-table-foot",children:[(0,E.jsxs)("span",{className:"is-left",children:["显示 ",a.length," / ",t.length," 项"]}),(0,E.jsxs)("span",{children:["数量合计 ",(0,E.jsx)("strong",{children:Pt(o.qty,o.qty%1===0?0:1)})]}),(0,E.jsxs)("span",{children:["金额合计 ",(0,E.jsx)("strong",{children:pe(o.amount)})]})]})]})]})}function Qd({route:i,leadTimeDays:t,fallbackPlan:e}){let n=Array.isArray(i)?i:[],s=(0,Nn.useMemo)(()=>Pc(n),[n]),r=(0,Nn.useMemo)(()=>{let a=0,o=0;for(let l of n)a+=Number(l.hours)||0,o+=Number(l.amountCny)||0;return{hours:a,amount:o}},[n]);return n.length===0?(0,E.jsx)(To,{title:"工艺路线为空",desc:"方案中还没有工序安排；请重新生成方案后查看模具加工工艺。"}):(0,E.jsxs)("div",{children:[(0,E.jsxs)("div",{className:"fhmold-table-toolbar is-card",children:[(0,E.jsxs)("span",{className:"fhmold-muted",style:{fontSize:12},children:["共 ",n.length," 道工序 · ",s.length," 个阶段 · 合计 ",Bi(r.hours)," · ",pe(r.amount)]}),(0,E.jsxs)("span",{className:"fhmold-badge is-accent",style:{marginLeft:"auto"},children:["交期 ",zn(t)]})]}),e?(0,E.jsxs)("div",{className:"fhmold-mfg-banner",children:[(0,E.jsx)("b",{children:"工序计划来自设计方案"}),(0,E.jsx)("span",{children:"方案未内联制造工时与费率，下表只展示设计工序顺序；工时与金额以方案制造工艺章节为准。"})]}):null,(0,E.jsx)("div",{children:s.map((a,o)=>(0,E.jsxs)("div",{className:"fhmold-stage-group",children:[(0,E.jsxs)("div",{className:"fhmold-stage-head",children:[(0,E.jsxs)("span",{className:"fhmold-stage-name",children:[(0,E.jsx)("span",{className:"fhmold-stage-index",children:a.rows.length}),a.stage]}),(0,E.jsxs)("span",{className:"fhmold-stage-meta",children:[(0,E.jsx)("span",{children:Bi(a.hours)}),(0,E.jsx)("span",{children:pe(a.amountCny)})]})]}),(0,E.jsx)("div",{className:"fhmold-table-scroll",children:(0,E.jsxs)("table",{className:"fhmold-table",children:[(0,E.jsx)("thead",{children:(0,E.jsxs)("tr",{children:[(0,E.jsx)("th",{className:"is-num",style:{width:40},children:"序号"}),(0,E.jsx)("th",{children:"工序"}),(0,E.jsx)("th",{children:"车间"}),(0,E.jsx)("th",{className:"is-num",children:"工时 h"}),(0,E.jsx)("th",{className:"is-num",children:"费率"}),(0,E.jsx)("th",{className:"is-num",children:"金额"}),(0,E.jsx)("th",{children:"备注"})]})}),(0,E.jsx)("tbody",{children:a.rows.map((l,c)=>(0,E.jsxs)("tr",{children:[(0,E.jsx)("td",{className:"is-num",children:Pt(l.seq||c+1,0)}),(0,E.jsx)("td",{className:"is-strong",children:sn(l.name)}),(0,E.jsx)("td",{children:sn(l.workshop)}),(0,E.jsx)("td",{className:"is-num",children:l.hours>0?Pt(l.hours,1):"—"}),(0,E.jsx)("td",{className:"is-num",children:l.rateCnyPerHour>0?pe(l.rateCnyPerHour):"—"}),(0,E.jsx)("td",{className:"is-num",children:l.amountCny>0?pe(l.amountCny):"—"}),(0,E.jsx)("td",{className:"is-mono",children:sn(l.note)})]},(l.seq||c+1)+"-"+l.name+"-"+c))})]})})]},a.stage+"-"+o))}),(0,E.jsxs)("div",{className:"fhmold-table-foot",children:[(0,E.jsxs)("span",{children:["工序 ",n.length," 道"]}),(0,E.jsxs)("span",{children:["合计工时 ",(0,E.jsx)("strong",{children:Bi(r.hours)})]}),(0,E.jsxs)("span",{children:["合计金额 ",(0,E.jsx)("strong",{children:pe(r.amount)})]}),(0,E.jsxs)("span",{children:["交期 ",(0,E.jsx)("strong",{children:zn(t)})]})]})]})}function w_({matrix:i}){let t=(0,Nn.useMemo)(()=>{let e=[];for(let n of i)for(let s of n.options)e.includes(s.label)||e.push(s.label);return e},[i]);return i.length===0||t.length===0?null:(0,E.jsx)("div",{className:"fhmold-sensitivity-scroll",children:(0,E.jsxs)("table",{className:"fhmold-table",children:[(0,E.jsx)("thead",{children:(0,E.jsxs)("tr",{children:[(0,E.jsx)("th",{children:"变化因子"}),t.map((e,n)=>(0,E.jsx)("th",{className:"is-num",children:e},e+"-"+n))]})}),(0,E.jsx)("tbody",{children:i.map(e=>{let n=e.options.map(r=>r.totalCny),s=Math.min(...n);return(0,E.jsxs)("tr",{children:[(0,E.jsx)("td",{className:"is-strong",children:e.label}),t.map((r,a)=>{let o=e.options.find(l=>l.label===r);return o?(0,E.jsx)("td",{className:"is-num"+(o.totalCny===s?" is-best":""),children:pe(o.totalCny)},r+"-"+a):(0,E.jsx)("td",{className:"is-num",children:"—"},r+"-"+a)})]},e.factor)})})]})})}function T_({rows:i}){if(i.length===0)return null;let t=i.map(n=>n.totalCny).filter(n=>typeof n=="number"),e=t.length>0?Math.min(...t):null;return(0,E.jsx)("div",{className:"fhmold-sensitivity-scroll",children:(0,E.jsxs)("table",{className:"fhmold-table",children:[(0,E.jsx)("thead",{children:(0,E.jsxs)("tr",{children:[(0,E.jsx)("th",{children:"变化因子"}),(0,E.jsx)("th",{className:"is-num",children:"总价"}),(0,E.jsx)("th",{className:"is-num",children:"变化幅度"}),(0,E.jsx)("th",{children:"说明"})]})}),(0,E.jsx)("tbody",{children:i.map(n=>{let s=n.deltaPct===null?"":n.deltaPct>0?" fhmold-delta is-up":n.deltaPct<0?" fhmold-delta is-down":" fhmold-delta";return(0,E.jsxs)("tr",{children:[(0,E.jsx)("td",{className:"is-strong",children:n.label}),(0,E.jsx)("td",{className:"is-num"+(e!==null&&n.totalCny===e?" is-best":""),children:n.totalCny!==null?pe(n.totalCny):"—"}),(0,E.jsx)("td",{className:"is-num"+s,children:n.deltaPct===null?"—":(n.deltaPct>0?"+":"")+Si(n.deltaPct,1)}),(0,E.jsx)("td",{className:"is-mono",children:sn(n.note)})]},n.id)})})]})})}function tu({cost:i}){let t=i&&typeof i=="object"?i:{},e=Array.isArray(t.lines)?t.lines:[],n=Array.isArray(t.groups)?t.groups:[],s=Number(t.totalCny)||0,r=t.terms&&typeof t.terms=="object"?t.terms:{},a=t.estimate&&typeof t.estimate=="object"?t.estimate:null,o=Array.isArray(t.drivers)?t.drivers:[],l=Array.isArray(t.assumptions)?t.assumptions:[],c=Array.isArray(t.sensitivity)?t.sensitivity:[],d=Array.isArray(t.sensitivityMatrix)?t.sensitivityMatrix:[];if(e.length===0&&n.length===0&&s===0&&!a)return(0,E.jsx)(To,{title:"报价数据为空",desc:"方案中还没有报价明细；请重新生成方案或重算报价后查看。"});let p=n.reduce((f,M)=>f+(Number(M.amountCny)||0),0),h=a&&a.typicalCny!==null&&a.typicalCny!==void 0?a.typicalCny:s,u=a&&typeof a.lowPct=="number"?"-"+Si(a.lowPct,1):"",g=a&&typeof a.highPct=="number"?"+"+Si(a.highPct,1):"",v=!a||!a.confidence?"is-medium":a.confidence==="high"?"is-ok":a.confidence==="medium"?"is-medium":"is-bad",m=c.length>0||d.length>0;return(0,E.jsxs)("div",{children:[a?(0,E.jsxs)("div",{className:"fhmold-estimate","data-cost-estimate":"1",children:[(0,E.jsxs)("div",{className:"fhmold-estimate-main",children:[(0,E.jsx)("span",{className:"fhmold-estimate-label",children:"规则估算区间"}),(0,E.jsx)("span",{className:"fhmold-estimate-typical",children:pe(h)}),(0,E.jsxs)("span",{className:"fhmold-estimate-range",children:["区间 ",typeof a.lowCny=="number"?pe(a.lowCny):"—"," – ",typeof a.highCny=="number"?pe(a.highCny):"—",u||g?"（"+u+(u&&g?" / ":"")+g+"）":""]}),(0,E.jsxs)("span",{className:"fhmold-estimate-note",children:[a.method||"规则区间"," · 规则估算，非厂商报价"]})]}),(0,E.jsxs)("div",{className:"fhmold-estimate-side",children:[a.confidence?(0,E.jsxs)("span",{className:"fhmold-badge "+v,title:"估算置信度由可解释规则给出",children:["置信度 ",Mr(a.confidence)||a.confidence]}):null,a.basis.length>0?(0,E.jsx)("span",{className:"fhmold-estimate-basis",children:a.basis.join(" · ")}):null,t.hasRfq?(0,E.jsx)("span",{className:"fhmold-badge is-accent",children:"已生成供应商询价包"}):null]})]}):null,(0,E.jsxs)("div",{className:"fhmold-quote-summary",children:[(0,E.jsxs)("div",{className:"fhmold-quote-total",children:[(0,E.jsx)("span",{className:"fhmold-quote-total-label",children:"模具总价（参考估算）"}),(0,E.jsx)("span",{className:"fhmold-quote-total-value",children:pe(s)}),(0,E.jsxs)("span",{className:"fhmold-quote-total-sub",children:[t.currency||"CNY"," · ",t.regionName||t.region||"未指定地区"]})]}),(0,E.jsxs)("div",{className:"fhmold-stat",children:[(0,E.jsx)("span",{className:"fhmold-stat-label",children:"单件分摊"}),(0,E.jsx)("span",{className:"fhmold-stat-value",children:t.perPartCny>0?pe(t.perPartCny):"—"}),(0,E.jsx)("span",{className:"fhmold-stat-sub",children:"模具总价按订单量摊销"})]}),(0,E.jsxs)("div",{className:"fhmold-stat",children:[(0,E.jsx)("span",{className:"fhmold-stat-label",children:"报价单号"}),(0,E.jsx)("span",{className:"fhmold-stat-value fhmold-mono",style:{fontSize:14},children:t.quoteNo||"—"}),(0,E.jsx)("span",{className:"fhmold-stat-sub",children:"由输入内容确定性派生"})]}),(0,E.jsxs)("div",{className:"fhmold-stat",children:[(0,E.jsx)("span",{className:"fhmold-stat-label",children:"报价有效期"}),(0,E.jsx)("span",{className:"fhmold-stat-value",children:zn(r.validityDays)}),(0,E.jsxs)("span",{className:"fhmold-stat-sub",children:["交付周期 ",zn(r.leadTimeDays)]})]})]}),(0,E.jsxs)("div",{className:"fhmold-quote-block",children:[(0,E.jsx)(Oi,{title:"成本分组",sub:"分组合计 "+pe(p)}),(0,E.jsx)("div",{className:"fhmold-card fhmold-card-pad",children:n.length===0?(0,E.jsx)("div",{className:"fhmold-table-empty",children:"没有成本分组数据。"}):n.map(f=>{let M=Math.max(0,Math.min(100,Number(f.sharePct)||0));return(0,E.jsxs)("div",{className:"fhmold-group-row",children:[(0,E.jsx)("span",{className:"fhmold-group-name",title:ac(f),children:ac(f)}),(0,E.jsx)("span",{className:"fhmold-bar-track",role:"presentation",children:(0,E.jsx)("span",{className:"fhmold-bar-fill",style:{width:M+"%"}})}),(0,E.jsx)("span",{className:"fhmold-group-amount",children:pe(f.amountCny)}),(0,E.jsx)("span",{className:"fhmold-group-share",children:Si(M,1)})]},f.id)})})]}),t.breakdown.length>0?(0,E.jsxs)("div",{className:"fhmold-quote-block",children:[(0,E.jsx)(Oi,{title:"成本构成",sub:"材料 / 标准件 / 加工 / 热处理 / 试模 / 管理 / 风险 / 利润 / 税"}),(0,E.jsx)("div",{className:"fhmold-card fhmold-card-pad",children:t.breakdown.map(f=>{let M=s>0?Math.max(0,Math.min(100,f.amountCny/s*100)):0;return(0,E.jsxs)("div",{className:"fhmold-group-row",children:[(0,E.jsx)("span",{className:"fhmold-group-name",children:f.label}),(0,E.jsx)("span",{className:"fhmold-bar-track",role:"presentation",children:(0,E.jsx)("span",{className:"fhmold-bar-fill",style:{width:M+"%"}})}),(0,E.jsx)("span",{className:"fhmold-group-amount",children:pe(f.amountCny)}),(0,E.jsx)("span",{className:"fhmold-group-share",children:Si(M,1)})]},f.id)})})]}):null,o.length>0?(0,E.jsxs)("div",{className:"fhmold-quote-block",children:[(0,E.jsx)(Oi,{title:"成本驱动",sub:"共 "+o.length+" 项 · 规则估算"}),(0,E.jsx)("div",{className:"fhmold-card fhmold-card-pad",children:(0,E.jsx)("ul",{className:"fhmold-list",children:o.map(f=>(0,E.jsxs)("li",{className:"fhmold-list-item",children:[f.name,f.impact?" · 影响 "+S_(f.impact):"",f.note?"："+f.note:""]},f.id))})})]}):null,(0,E.jsxs)("div",{className:"fhmold-quote-block",children:[(0,E.jsx)(Oi,{title:"报价明细",sub:"共 "+e.length+" 行"}),(0,E.jsxs)("div",{className:"fhmold-card",style:{overflow:"hidden"},children:[e.length===0?(0,E.jsx)("div",{className:"fhmold-table-empty",children:"没有报价明细。"}):(0,E.jsx)("div",{className:"fhmold-table-scroll",children:(0,E.jsxs)("table",{className:"fhmold-table",children:[(0,E.jsx)("thead",{children:(0,E.jsxs)("tr",{children:[(0,E.jsx)("th",{className:"is-num",style:{width:40},children:"序号"}),(0,E.jsx)("th",{children:"分组"}),(0,E.jsx)("th",{children:"项目"}),(0,E.jsx)("th",{children:"规格"}),(0,E.jsx)("th",{className:"is-num",children:"数量"}),(0,E.jsx)("th",{children:"单位"}),(0,E.jsx)("th",{className:"is-num",children:"单价"}),(0,E.jsx)("th",{className:"is-num",children:"金额"}),(0,E.jsx)("th",{children:"备注"})]})}),(0,E.jsx)("tbody",{children:e.map((f,M)=>(0,E.jsxs)("tr",{children:[(0,E.jsx)("td",{className:"is-num",children:Pt(f.no||M+1,0)}),(0,E.jsx)("td",{children:(0,E.jsx)("span",{className:"fhmold-tag",children:ac({id:f.group,name:""})})}),(0,E.jsx)("td",{className:"is-strong",children:sn(f.item)}),(0,E.jsx)("td",{children:sn(f.spec)}),(0,E.jsx)("td",{className:"is-num",children:Pt(f.qty,f.qty%1===0?0:1)}),(0,E.jsx)("td",{children:sn(f.unit)}),(0,E.jsx)("td",{className:"is-num",children:pe(f.unitPriceCny)}),(0,E.jsx)("td",{className:"is-num",children:pe(f.amountCny)}),(0,E.jsx)("td",{className:"is-mono",children:sn(f.note)})]},(f.no||M+1)+"-"+f.item+"-"+M))})]})}),(0,E.jsxs)("div",{className:"fhmold-table-foot",children:[(0,E.jsxs)("span",{className:"is-left",children:["合计 ",(0,E.jsx)("strong",{children:pe(s)})]}),(0,E.jsx)("span",{children:t.exTaxCny>0?"不含税 "+pe(t.exTaxCny):"含税口径以条款为准"})]})]})]}),(0,E.jsxs)("div",{className:"fhmold-quote-block",children:[(0,E.jsx)(Oi,{title:"敏感性分析",sub:"其他条件不变时总价随参数变化"}),(0,E.jsxs)("div",{className:"fhmold-card",style:{overflow:"hidden"},children:[m?(0,E.jsxs)(E.Fragment,{children:[(0,E.jsx)(w_,{matrix:d}),(0,E.jsx)(T_,{rows:c})]}):(0,E.jsx)("div",{className:"fhmold-table-empty",children:"方案未提供敏感性分析。"}),m?(0,E.jsxs)("div",{className:"fhmold-table-foot",children:[(0,E.jsx)("span",{className:"is-left",children:"高亮为同因子下最低总价"}),(0,E.jsx)("span",{children:"仅作报价参考，实际以评审为准"})]}):null]})]}),(0,E.jsxs)("div",{className:"fhmold-quote-block",children:[(0,E.jsx)(Oi,{title:"报价条款"}),(0,E.jsxs)("div",{className:"fhmold-card fhmold-card-pad",children:[(0,E.jsxs)("div",{className:"fhmold-terms",children:[(0,E.jsx)("span",{className:"fhmold-terms-label",children:"报价有效期"}),(0,E.jsx)("span",{className:"fhmold-terms-value",children:zn(r.validityDays)}),(0,E.jsx)("span",{className:"fhmold-terms-label",children:"交付周期"}),(0,E.jsx)("span",{className:"fhmold-terms-value",children:zn(r.leadTimeDays)}),(0,E.jsx)("span",{className:"fhmold-terms-label",children:"付款方式"}),(0,E.jsx)("span",{className:"fhmold-terms-value",children:sn(r.payment)}),(0,E.jsx)("span",{className:"fhmold-terms-label",children:"条款说明"}),(0,E.jsx)("span",{className:"fhmold-terms-value",children:sn(r.note)})]}),Array.isArray(t.notes)&&t.notes.length>0?(0,E.jsx)("ul",{className:"fhmold-list",style:{marginTop:9},children:t.notes.map((f,M)=>(0,E.jsx)("li",{className:"fhmold-list-item",children:f},M))}):null]})]}),l.length>0?(0,E.jsxs)("div",{className:"fhmold-quote-block",children:[(0,E.jsx)(Oi,{title:"估算假设",sub:l.length+" 条"}),(0,E.jsxs)("div",{className:"fhmold-card fhmold-card-pad",children:[(0,E.jsx)("ul",{className:"fhmold-list",children:l.map((f,M)=>(0,E.jsx)("li",{className:"fhmold-list-item is-assume",children:f},M))}),(0,E.jsx)("div",{className:"fhmold-estimate-disclaimer",children:"以上为规则估算口径；实际价格随地区、供应商、精度与交期波动，以厂商报价为准。"})]})]}):null]})}function eu({risks:i}){let t=Array.isArray(i)?i:[],e={high:0,medium:1,low:2},n=(0,Nn.useMemo)(()=>[...t].sort((r,a)=>(e[r.severity]??3)-(e[a.severity]??3)),[t]),s=(0,Nn.useMemo)(()=>{let r={high:0,medium:0,low:0};for(let a of t)r[a.severity]!==void 0&&(r[a.severity]+=1);return r},[t]);return t.length===0?(0,E.jsx)(To,{title:"未识别到工艺风险",desc:"方案的风险清单为空，说明输入分析没有给出孔边距、折弯半径、毛刺方向等风险项；仍建议出图前人工复核。"}):(0,E.jsxs)("div",{children:[(0,E.jsxs)("div",{className:"fhmold-table-toolbar is-card",children:[(0,E.jsxs)("span",{className:"fhmold-risk-counts",children:[(0,E.jsxs)("span",{className:"fhmold-badge is-high",children:["高 ",s.high]}),(0,E.jsxs)("span",{className:"fhmold-badge is-medium",children:["中 ",s.medium]}),(0,E.jsxs)("span",{className:"fhmold-badge is-low",children:["低 ",s.low]})]}),(0,E.jsx)("span",{className:"fhmold-muted",style:{marginLeft:"auto",fontSize:12},children:"按严重程度排序"})]}),(0,E.jsx)("div",{className:"fhmold-risk-list",children:n.map(r=>(0,E.jsxs)("article",{className:"fhmold-risk is-"+r.severity,children:[(0,E.jsxs)("div",{className:"fhmold-risk-head",children:[(0,E.jsx)("span",{className:"fhmold-badge is-"+r.severity,children:Dc(r.severity)}),(0,E.jsx)("span",{className:"fhmold-risk-title",children:r.title}),(0,E.jsx)("span",{className:"fhmold-risk-code",children:r.code})]}),r.detail?(0,E.jsx)("div",{className:"fhmold-risk-detail",children:r.detail}):null,r.suggestion?(0,E.jsxs)("div",{className:"fhmold-risk-suggestion",children:[(0,E.jsx)("b",{children:"建议："}),r.suggestion]}):null]},r.code+"-"+r.title))})]})}var b=$e("react/jsx-runtime"),E_=[{id:"overview",label:"概览",icon:"grid"},{id:"3d",label:"3D",icon:"cube"},{id:"2d",label:"2D 图纸",icon:"sheet"},{id:"bom",label:"BOM",icon:"list"},{id:"process",label:"工艺",icon:"route"},{id:"quote",label:"报价",icon:"quote"},{id:"risks",label:"风险",icon:"alert"}],nu={die:(0,b.jsxs)(b.Fragment,{children:[(0,b.jsx)("path",{d:"M5 4h14v5H5zM3 13h18v7H3z"}),(0,b.jsx)("path",{d:"M9 4v5M15 4v5M8 13v7M12 13v7M16 13v7"})]}),grid:(0,b.jsxs)(b.Fragment,{children:[(0,b.jsx)("rect",{x:"3",y:"3",width:"7",height:"7",rx:"1.5"}),(0,b.jsx)("rect",{x:"14",y:"3",width:"7",height:"7",rx:"1.5"}),(0,b.jsx)("rect",{x:"3",y:"14",width:"7",height:"7",rx:"1.5"}),(0,b.jsx)("rect",{x:"14",y:"14",width:"7",height:"7",rx:"1.5"})]}),cube:(0,b.jsxs)(b.Fragment,{children:[(0,b.jsx)("path",{d:"M12 3 4 7v10l8 4 8-4V7l-8-4Z"}),(0,b.jsx)("path",{d:"M4 7l8 4 8-4M12 11v10"})]}),sheet:(0,b.jsxs)(b.Fragment,{children:[(0,b.jsx)("rect",{x:"4",y:"3",width:"16",height:"18",rx:"2"}),(0,b.jsx)("path",{d:"M8 8h8M8 12h8M8 16h5"})]}),list:(0,b.jsxs)(b.Fragment,{children:[(0,b.jsx)("path",{d:"M8 6h13M8 12h13M8 18h13"}),(0,b.jsx)("path",{d:"M3.5 6h.01M3.5 12h.01M3.5 18h.01"})]}),route:(0,b.jsxs)(b.Fragment,{children:[(0,b.jsx)("circle",{cx:"6",cy:"6",r:"2.5"}),(0,b.jsx)("circle",{cx:"18",cy:"18",r:"2.5"}),(0,b.jsx)("path",{d:"M8.5 6H14a4 4 0 0 1 4 4v5.5"})]}),quote:(0,b.jsxs)(b.Fragment,{children:[(0,b.jsx)("path",{d:"M6 3h12a1 1 0 0 1 1 1v17l-3-2-2 2-2-2-2 2-2-2-3 2V4a1 1 0 0 1 1-1Z"}),(0,b.jsx)("path",{d:"M9 8h6M9 12h6"})]}),alert:(0,b.jsxs)(b.Fragment,{children:[(0,b.jsx)("path",{d:"M12 3 2.8 20h18.4L12 3Z"}),(0,b.jsx)("path",{d:"M12 9v5M12 17v.4"})]}),info:(0,b.jsxs)(b.Fragment,{children:[(0,b.jsx)("circle",{cx:"12",cy:"12",r:"9"}),(0,b.jsx)("path",{d:"M12 11v6M12 7.5v.4"})]}),refresh:(0,b.jsxs)(b.Fragment,{children:[(0,b.jsx)("path",{d:"M20 11a8 8 0 1 0-2.3 6"}),(0,b.jsx)("path",{d:"M20 5v6h-6"})]}),clock:(0,b.jsxs)(b.Fragment,{children:[(0,b.jsx)("circle",{cx:"12",cy:"12",r:"9"}),(0,b.jsx)("path",{d:"M12 7v5l3.5 2"})]}),layers:(0,b.jsxs)(b.Fragment,{children:[(0,b.jsx)("path",{d:"M12 3 3 8l9 5 9-5-9-5Z"}),(0,b.jsx)("path",{d:"m3 13 9 5 9-5"})]}),material:(0,b.jsxs)(b.Fragment,{children:[(0,b.jsx)("circle",{cx:"12",cy:"12",r:"7.5"}),(0,b.jsx)("path",{d:"M12 4.5v15M4.5 12h15"})]}),file:(0,b.jsxs)(b.Fragment,{children:[(0,b.jsx)("path",{d:"M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5Z"}),(0,b.jsx)("path",{d:"M14 3v5h5"})]}),press:(0,b.jsx)(b.Fragment,{children:(0,b.jsx)("path",{d:"M4 4h16v5H4zM7 9v4h10V9M5 20h14M12 13v7"})}),gauge:(0,b.jsxs)(b.Fragment,{children:[(0,b.jsx)("path",{d:"M4 18a8 8 0 1 1 16 0"}),(0,b.jsx)("path",{d:"M12 18l4-5"}),(0,b.jsx)("path",{d:"M4 18h2M18 18h2"})]}),check:(0,b.jsx)("path",{d:"M20 6 9 17l-5-5"})};function He({name:i,size:t=14}){return(0,b.jsx)("svg",{width:t,height:t,viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:"1.8",strokeLinecap:"round",strokeLinejoin:"round","aria-hidden":"true",children:nu[i]||nu.info})}function _i({title:i,sub:t,side:e}){return(0,b.jsxs)("div",{className:"fhmold-section-head",children:[(0,b.jsx)("h3",{className:"fhmold-section-title",children:i}),t?(0,b.jsx)("span",{className:"fhmold-section-sub",children:t}):null,e?(0,b.jsx)("span",{className:"fhmold-section-side",children:e}):null]})}function Ae({label:i,value:t}){return(0,b.jsxs)("div",{className:"fhmold-kv-row",children:[(0,b.jsx)("span",{className:"fhmold-kv-label",children:i}),(0,b.jsx)("span",{className:"fhmold-kv-value",children:t})]})}function iu(i){return!Array.isArray(i)||i.length<3?"—":Pt(i[0],1)+" × "+Pt(i[1],1)+" × "+Pt(i[2],2)+" mm"}function A_({fit:i,fallback:t}){if(!i)return null;let e=ys[i.verdict],n=e.tone==="ok"?"is-ok":e.tone==="warn"?"is-medium":"is-bad",s=[...i.blockers.map(l=>({...l,hard:!0})),...i.cautions.map(l=>({...l,hard:!1}))],r=s.slice(0,4),a=[];i.evidence.thicknessMm!==null&&a.push("板厚 "+je(i.evidence.thicknessMm,2)),i.evidence.blankAreaCm2!==null&&a.push("展开面积 "+Pt(i.evidence.blankAreaCm2,1)+" cm²"),i.evidence.holeCount!==null&&a.push("孔数 "+Pt(i.evidence.holeCount,0));let o=i.evidence.openingCount!==null?i.evidence.openingCount:t&&t.total>0?t.total:null;if(o!==null){let l=t&&t.total>0?"（异形 "+Pt(t.profile,0)+"）":"";a.push("开口 "+Pt(o,0)+l)}return i.evidence.minHoleDiameterMm!==null&&a.push("最小孔径 "+je(i.evidence.minHoleDiameterMm,1)),i.evidence.minHoleToEdgeMm!==null&&a.push("最小孔边距 "+je(i.evidence.minHoleToEdgeMm,1)),i.evidence.bendCount!==null&&a.push("折弯 "+Pt(i.evidence.bendCount,0)+" 处"),i.evidence.quantity!==null&&a.push("订单 "+Pt(i.evidence.quantity,0)+" 件"),i.evidence.precision&&a.push("精度 "+i.evidence.precision),(0,b.jsxs)("div",{className:"fhmold-fit is-"+e.tone,"data-process-fit":i.verdict,children:[(0,b.jsxs)("div",{className:"fhmold-fit-head",children:[(0,b.jsx)("span",{className:"fhmold-badge "+n,children:e.label}),(0,b.jsx)("span",{className:"fhmold-fit-title",children:i.summary||"工艺可行性已判定，未提供判定说明。"}),i.confidence?(0,b.jsxs)("span",{className:"fhmold-fit-confidence",children:["置信度 ",Mr(i.confidence)||i.confidence]}):null]}),i.materialDisplay||i.productTypeLabel||i.supportedProcess?(0,b.jsxs)("div",{className:"fhmold-fit-meta",children:[i.materialDisplay?"材料 "+i.materialDisplay:"",i.productTypeLabel?" · 产品类型 "+i.productTypeLabel:"",i.supportedProcess?" · 适用工艺 "+i.supportedProcess:""]}):null,a.length>0?(0,b.jsx)("div",{className:"fhmold-fit-evidence",children:a.map(l=>(0,b.jsx)("span",{className:"fhmold-tag",children:l},l))}):null,r.length>0?(0,b.jsxs)("ul",{className:"fhmold-fit-list",children:[r.map((l,c)=>(0,b.jsxs)("li",{className:"fhmold-fit-item",children:[(0,b.jsxs)("b",{children:[l.hard?"硬性限制":"注意","："]}),l.title,l.detail?" — "+l.detail:""]},(l.code||"fit")+"-"+c)),s.length>r.length?(0,b.jsxs)("li",{className:"fhmold-fit-item",children:["另有 ",s.length-r.length," 条注意项，详见报告「工艺可行性」章节。"]}):null]}):null,i.alternatives.length>0?(0,b.jsxs)("div",{className:"fhmold-fit-alt",children:["替代工艺：",i.alternatives.join("、")]}):null]})}function C_(i){let t=i.stats,e=i.warnings.length;return t.riskHigh>0?{className:"is-warn",text:"含 "+t.riskHigh+" 项高风险"}:t.meshErrors>0?{className:"is-warn",text:"部分零件缺网格"}:e>0?{className:"is-warn",text:e+" 条注意事项"}:{className:"is-ready",text:"方案就绪"}}function R_(i){return i==="ok"?"is-ready":i==="warn"?"is-warn":"is-err"}function P_({scene:i}){let t=i.summary,e=i.processFit,n=e?ys[e.verdict]:null,s=C_(i);return(0,b.jsxs)("header",{className:"fhmold-head",children:[(0,b.jsx)("span",{className:"fhmold-emblem","aria-hidden":"true",children:(0,b.jsx)(He,{name:"die",size:17})}),(0,b.jsxs)("div",{className:"fhmold-head-main",children:[(0,b.jsxs)("div",{className:"fhmold-title-row",children:[(0,b.jsx)("h2",{className:"fhmold-name",title:i.name,children:i.name}),(0,b.jsx)("span",{className:"fhmold-head-brand",children:"五金模具工程"}),i.version?(0,b.jsxs)("span",{className:"fhmold-badge is-accent",children:["v",i.version]}):null,(0,b.jsx)("span",{className:"fhmold-badge",children:i.detailLabel})]}),(0,b.jsxs)("div",{className:"fhmold-meta",children:[(0,b.jsxs)("span",{className:"fhmold-meta-item",children:[(0,b.jsx)(He,{name:"material",size:12}),t.material||"材质未知"," · ",je(t.thicknessMm,2)]}),(0,b.jsx)("span",{className:"fhmold-meta-sep"}),(0,b.jsxs)("span",{className:"fhmold-meta-item",children:[(0,b.jsx)(He,{name:"layers",size:12}),t.dieType||"模具类型待定"]}),(0,b.jsx)("span",{className:"fhmold-meta-sep is-secondary"}),(0,b.jsxs)("span",{className:"fhmold-meta-item is-secondary",children:[(0,b.jsx)(He,{name:"cube",size:12}),t.dieBase||"模架待定"]}),(0,b.jsx)("span",{className:"fhmold-meta-sep is-secondary"}),(0,b.jsxs)("span",{className:"fhmold-meta-item is-secondary",children:[(0,b.jsx)(He,{name:"clock",size:12}),Bc(i.generatedAt)]})]})]}),(0,b.jsxs)("div",{className:"fhmold-head-side",children:[n?(0,b.jsxs)("span",{className:"fhmold-status "+R_(n.tone),title:"工艺可行性："+n.label+(e.summary?"。"+e.summary:""),"data-process-fit":e.verdict,children:[(0,b.jsx)("span",{className:"fhmold-status-dot"}),n.short]}):null,(0,b.jsxs)("span",{className:"fhmold-status "+s.className,children:[(0,b.jsx)("span",{className:"fhmold-status-dot"}),s.text]})]})]})}function N_({tab:i,onChange:t,scene:e}){let n=e.stats,s={"3d":n.renderableParts,"2d":n.drawingCount,bom:n.bomCount,process:n.processCount,risks:n.riskCount};return(0,b.jsxs)("nav",{className:"fhmold-tabs",children:[(0,b.jsx)("div",{className:"fhmold-tabgroup",role:"tablist","aria-label":"五金模具方案页签",children:E_.map(r=>{let a=s[r.id],o=r.id==="risks"&&n.riskHigh>0||r.id==="3d"&&n.meshErrors>0;return(0,b.jsxs)("button",{type:"button",role:"tab","aria-selected":i===r.id,className:"fhmold-tab"+(i===r.id?" is-active":"")+(o?" is-alert":""),onClick:()=>t(r.id),children:[(0,b.jsx)(He,{name:r.icon,size:13}),(0,b.jsx)("span",{children:r.label}),a!==void 0?(0,b.jsx)("span",{className:"fhmold-tab-count",children:a}):null]},r.id)})}),(0,b.jsxs)("span",{className:"fhmold-tabs-note",children:[(0,b.jsx)(He,{name:"info",size:11}),"只读五金模具方案"]})]})}function I_({scene:i}){let t=i.summary,e=i.product,n=i.design,s=n.dieBase,r=n.dieType,a=n.strip,o=n.clearance,l=n.force,c=n.press,d=i.cost,p=i.stats,h=i.manufacturing,u=t.leadTimeDays||d.terms.leadTimeDays,g=t.totalCny||d.totalCny,v=(s.seriesName||"")+(s.code?" "+s.code:""),m=s.wMm>0&&s.lMm>0?s.wMm+" × "+s.lMm+(s.hMm>0?" × "+s.hMm:"")+" mm":"",f=a.mode==="none"?"无排样":yr(a.mode)+(a.rowCount>1?" · "+a.rowCount+" 排":""),M=e.flatPattern||{},C=e.openingStats||{total:0,circle:0,profile:0},T=M.lengthMm>0&&M.widthMm>0?Pt(M.lengthMm,1)+" × "+Pt(M.widthMm,1)+" mm":"—",R=(M.modeLabel||"未标注")+(M.inferred?"（推定）":""),A=M.note||R,x=Lc(C),S=n.punches.filter(N=>N.kind==="profile").length,B=c.tonnageT>0?Ss(c.tonnageT):l.pressTonnageT>0?Ss(l.pressTonnageT):"—",I=c.model?c.model+(c.shutHeightMm>0?" · 装模高 "+je(c.shutHeightMm,0):""):l.totalKn>0?"总冲压力 "+br(l.totalKn):"压力机待定",F=(r.stationCount>1?r.stationCount+" 工位 · ":"")+(r.reason||"按订单与工序选择"),V=m||s.brand||"模架尺寸待定",K=(t.material||e.material||"材料待定")+" · "+iu(e.bboxMm);return(0,b.jsxs)("div",{children:[t.headline?(0,b.jsxs)("div",{className:"fhmold-headline",children:[(0,b.jsx)(He,{name:"check",size:13}),(0,b.jsx)("span",{children:t.headline})]}):null,(0,b.jsx)(A_,{fit:i.processFit,fallback:C}),(0,b.jsxs)("div",{className:"fhmold-cards",style:{marginBottom:12},children:[(0,b.jsxs)("div",{className:"fhmold-stat",children:[(0,b.jsx)("span",{className:"fhmold-stat-label",children:"模具类型"}),(0,b.jsx)("span",{className:"fhmold-stat-value is-accent",children:Uc(t.dieType)||r.name}),(0,b.jsx)("span",{className:"fhmold-stat-sub",title:F,children:F})]}),(0,b.jsxs)("div",{className:"fhmold-stat",children:[(0,b.jsx)("span",{className:"fhmold-stat-label",children:"模架"}),(0,b.jsx)("span",{className:"fhmold-stat-value",children:s.code||s.seriesName||"—"}),(0,b.jsx)("span",{className:"fhmold-stat-sub",title:V,children:V})]}),(0,b.jsxs)("div",{className:"fhmold-stat",children:[(0,b.jsx)("span",{className:"fhmold-stat-label",children:"压力机"}),(0,b.jsx)("span",{className:"fhmold-stat-value",children:B}),(0,b.jsx)("span",{className:"fhmold-stat-sub",title:I,children:I})]}),(0,b.jsxs)("div",{className:"fhmold-stat",children:[(0,b.jsx)("span",{className:"fhmold-stat-label",children:"板件"}),(0,b.jsx)("span",{className:"fhmold-stat-value",children:je(e.thicknessMm,2)}),(0,b.jsx)("span",{className:"fhmold-stat-sub",title:K,children:K})]}),(0,b.jsxs)("div",{className:"fhmold-stat",children:[(0,b.jsx)("span",{className:"fhmold-stat-label",children:"开口 / 展开毛坯"}),(0,b.jsxs)("span",{className:"fhmold-stat-value",children:[Pt(C.total,0)," 个"]}),(0,b.jsxs)("span",{className:"fhmold-stat-sub",title:x+" · 展开 "+T,children:["圆孔 ",Pt(C.circle,0)," · 异形 ",Pt(C.profile,0)," · ",T]})]}),(0,b.jsxs)("div",{className:"fhmold-stat",children:[(0,b.jsx)("span",{className:"fhmold-stat-label",children:"模具交期"}),(0,b.jsx)("span",{className:"fhmold-stat-value",children:zn(u)}),(0,b.jsxs)("span",{className:"fhmold-stat-sub",children:[Bi(p.totalHours)," 制造工时"]})]}),(0,b.jsxs)("div",{className:"fhmold-stat",children:[(0,b.jsx)("span",{className:"fhmold-stat-label",children:"模具总价"}),(0,b.jsx)("span",{className:"fhmold-stat-value is-accent",children:pe(g)}),(0,b.jsx)("span",{className:"fhmold-stat-sub",children:d.perPartCny>0?"单件 "+pe(d.perPartCny):"参考估算"})]}),(0,b.jsxs)("div",{className:"fhmold-stat",children:[(0,b.jsx)("span",{className:"fhmold-stat-label",children:"工艺风险"}),(0,b.jsxs)("span",{className:"fhmold-stat-value"+(p.riskHigh>0?" is-bad":""),children:[Pt(p.riskCount,0)," 项"]}),(0,b.jsxs)("span",{className:"fhmold-stat-sub",children:["高 ",p.riskHigh," · 中 ",p.riskMedium," · 低 ",p.riskLow]})]})]}),(0,b.jsxs)("div",{className:"fhmold-overview-cols",style:{marginBottom:12},children:[(0,b.jsxs)("div",{className:"fhmold-section",style:{marginBottom:0},children:[(0,b.jsx)(_i,{title:"板件参数",sub:e.material||t.material||""}),(0,b.jsx)("div",{className:"fhmold-card fhmold-card-pad",children:(0,b.jsxs)("div",{className:"fhmold-kv",children:[(0,b.jsx)(Ae,{label:"外形尺寸",value:iu(e.bboxMm)}),(0,b.jsx)(Ae,{label:"板厚",value:je(e.thicknessMm,2)}),(0,b.jsx)(Ae,{label:"展开毛坯",value:(0,b.jsxs)("span",{title:A,children:[T,M.inferred?"（推定）":""]})}),(0,b.jsx)(Ae,{label:"展开模式",value:R}),(0,b.jsx)(Ae,{label:"展开面积",value:e.flatAreaCm2>0?Pt(e.flatAreaCm2,1)+" cm²":"—"}),(0,b.jsx)(Ae,{label:"单件重量",value:Oc(e.weightG)}),(0,b.jsx)(Ae,{label:"圆孔",value:Pt(e.holeCount,0)+" 个"}),(0,b.jsx)(Ae,{label:"开口",value:(0,b.jsx)("span",{title:"圆孔 "+Pt(C.circle,0)+" / 异形 "+Pt(C.profile,0),children:x})}),(0,b.jsx)(Ae,{label:"开口周长",value:e.openingPerimeterMm>0?je(e.openingPerimeterMm,1):"—"}),(0,b.jsx)(Ae,{label:"折弯",value:Pt(e.bendCount,0)+" 处"}),(0,b.jsx)(Ae,{label:"材质",value:e.material||t.material||"—"})]})})]}),(0,b.jsxs)("div",{className:"fhmold-section",style:{marginBottom:0},children:[(0,b.jsx)(_i,{title:"模具规格"}),(0,b.jsx)("div",{className:"fhmold-card fhmold-card-pad",children:(0,b.jsxs)("div",{className:"fhmold-kv",children:[(0,b.jsx)(Ae,{label:"模架",value:v||"—"}),(0,b.jsx)(Ae,{label:"模架尺寸",value:m||"—"}),(0,b.jsx)(Ae,{label:"模板材料",value:s.material||"—"}),(0,b.jsx)(Ae,{label:"模架重量",value:Fc(s.weightKg)}),(0,b.jsx)(Ae,{label:"排样",value:f+(a.widthMm>0?" · 条宽 "+je(a.widthMm,1):"")}),(0,b.jsx)(Ae,{label:"冲裁间隙",value:o.punchingMm>0?je(o.punchingMm,3)+"（"+Pt(o.factorPct,1)+"%t）":"—"}),(0,b.jsx)(Ae,{label:"折弯间隙",value:o.bendingMm>0?je(o.bendingMm,2):"—"}),(0,b.jsx)(Ae,{label:"冲裁力 / 总力",value:l.shearingKn>0?br(l.shearingKn)+" / "+br(l.totalKn):"—"}),(0,b.jsx)(Ae,{label:"模板 / 冲头 / 外购件",value:n.plates.length+" / "+n.punches.length+" / "+n.standardParts.length+" 类"}),(0,b.jsx)(Ae,{label:"异形冲头",value:S>0?S+" 项（矩形/长槽/端子口）":"无"})]})})]})]}),(0,b.jsxs)("div",{className:"fhmold-section",children:[(0,b.jsx)(_i,{title:"关键规格",sub:n.keySpecs.length+" 条"}),(0,b.jsx)("div",{className:"fhmold-card fhmold-card-pad",children:n.keySpecs.length>0?(0,b.jsx)("ul",{className:"fhmold-list",children:n.keySpecs.map((N,W)=>(0,b.jsx)("li",{className:"fhmold-list-item",children:N},W))}):(0,b.jsx)("div",{className:"fhmold-muted",children:"方案未提供关键规格。"})})]}),h?(0,b.jsxs)("div",{className:"fhmold-section",children:[(0,b.jsx)(_i,{title:"加工级摘要",sub:_r[h.detail]||"加工级"}),(0,b.jsxs)("div",{className:"fhmold-card fhmold-card-pad",children:[(0,b.jsxs)("div",{className:"fhmold-mfg-summary",children:[(0,b.jsxs)("div",{className:"fhmold-mfg-item",children:[(0,b.jsx)("span",{className:"fhmold-mfg-item-label",children:"加工板件"}),(0,b.jsxs)("span",{className:"fhmold-mfg-item-value",children:[Pt(h.platesCount,0)," 件"]})]}),(0,b.jsxs)("div",{className:"fhmold-mfg-item",children:[(0,b.jsx)("span",{className:"fhmold-mfg-item-label",children:"板件孔数"}),(0,b.jsx)("span",{className:"fhmold-mfg-item-value",children:Pt(h.holes,0)})]}),(0,b.jsxs)("div",{className:"fhmold-mfg-item",children:[(0,b.jsx)("span",{className:"fhmold-mfg-item-label",children:"冲头 / 凹模"}),(0,b.jsx)("span",{className:"fhmold-mfg-item-value",children:Pt(h.punches,0)})]}),(0,b.jsxs)("div",{className:"fhmold-mfg-item",children:[(0,b.jsx)("span",{className:"fhmold-mfg-item-label",children:"装配零件"}),(0,b.jsxs)("span",{className:"fhmold-mfg-item-value",children:[Pt(h.partsCount,0)," / ",Pt(h.solidCount,0)," solid"]})]}),h.interference?(0,b.jsxs)("div",{className:"fhmold-mfg-item",children:[(0,b.jsx)("span",{className:"fhmold-mfg-item-label",children:"干涉检查"}),(0,b.jsxs)("span",{className:"fhmold-mfg-item-value"+(h.interference.unexpectedPairs>0?" is-bad":""),children:[h.interference.checkedPairs," 对 · 非预期 ",h.interference.unexpectedPairs]})]}):null]}),h.interference&&h.interference.summary?(0,b.jsx)("div",{className:"fhmold-muted",style:{marginTop:8,fontSize:12},children:h.interference.summary}):null]})]}):null,i.assumptions.length>0||i.boundaries.length>0?(0,b.jsxs)("div",{className:"fhmold-overview-cols",children:[(0,b.jsxs)("div",{className:"fhmold-section",style:{marginBottom:0},children:[(0,b.jsx)(_i,{title:"假设",sub:i.assumptions.length+" 条"}),(0,b.jsx)("div",{className:"fhmold-card fhmold-card-pad",children:i.assumptions.length>0?(0,b.jsx)("ul",{className:"fhmold-list",children:i.assumptions.map((N,W)=>(0,b.jsx)("li",{className:"fhmold-list-item is-assume",children:N},W))}):(0,b.jsx)("div",{className:"fhmold-muted",children:"方案未记录假设。"})})]}),(0,b.jsxs)("div",{className:"fhmold-section",style:{marginBottom:0},children:[(0,b.jsx)(_i,{title:"边界",sub:i.boundaries.length+" 条"}),(0,b.jsx)("div",{className:"fhmold-card fhmold-card-pad",children:i.boundaries.length>0?(0,b.jsx)("ul",{className:"fhmold-list",children:i.boundaries.map((N,W)=>(0,b.jsx)("li",{className:"fhmold-list-item is-bound",children:N},W))}):(0,b.jsx)("div",{className:"fhmold-muted",children:"方案未记录能力边界。"})})]})]}):null,i.warnings.length>0?(0,b.jsxs)("div",{className:"fhmold-section",style:{marginTop:12},children:[(0,b.jsx)(_i,{title:"注意事项",sub:i.warnings.length+" 条"}),(0,b.jsx)("div",{style:{display:"flex",flexDirection:"column",gap:6},children:i.warnings.map((N,W)=>(0,b.jsxs)("div",{className:"fhmold-note",children:[(0,b.jsx)(He,{name:"alert",size:13}),(0,b.jsx)("span",{children:N})]},W))})]}):null,i.artifacts.length>0?(0,b.jsxs)("div",{className:"fhmold-section",children:[(0,b.jsx)(_i,{title:"交付文件",sub:i.artifacts.length+" 个"}),(0,b.jsx)("div",{className:"fhmold-artifacts",children:i.artifacts.map(N=>(0,b.jsxs)("div",{className:"fhmold-artifact",title:N.path,children:[(0,b.jsx)(He,{name:"file",size:13}),(0,b.jsxs)("span",{className:"fhmold-artifact-main",children:[(0,b.jsx)("span",{className:"fhmold-artifact-label",children:N.label}),(0,b.jsx)("span",{className:"fhmold-artifact-path",children:Io(N.path)})]}),N.format?(0,b.jsx)("span",{className:"fhmold-badge fhmold-artifact-format",children:N.format.toUpperCase()}):null]},N.id+N.path))})]}):null]})}function L_({tab:i,scene:t,docPath:e=""}){switch(i){case"3d":return(0,b.jsx)("div",{className:"fhmold-panel is-flush",children:(0,b.jsx)(Wd,{scene:t,docPath:e})});case"2d":return(0,b.jsx)("div",{className:"fhmold-panel is-flush",children:(0,b.jsx)(Jd,{drawings:t.drawings})});case"bom":return(0,b.jsx)("div",{className:"fhmold-panel",children:(0,b.jsx)(jd,{rows:t.bom})});case"process":return(0,b.jsx)("div",{className:"fhmold-panel",children:(0,b.jsx)(Qd,{route:t.process,leadTimeDays:t.summary.leadTimeDays||t.cost.terms.leadTimeDays,fallbackPlan:t.processFromPlan})});case"quote":return(0,b.jsx)("div",{className:"fhmold-panel",children:(0,b.jsx)(tu,{cost:t.cost})});case"risks":return(0,b.jsx)("div",{className:"fhmold-panel",children:(0,b.jsx)(eu,{risks:t.risks})});default:return(0,b.jsx)("div",{className:"fhmold-panel",children:(0,b.jsx)(I_,{scene:t})})}}function su({title:i,meta:t,children:e}){return(0,b.jsxs)("div",{className:"fhmold-root",children:[(0,b.jsxs)("header",{className:"fhmold-head",children:[(0,b.jsx)("span",{className:"fhmold-emblem","aria-hidden":"true",children:(0,b.jsx)(He,{name:"die",size:17})}),(0,b.jsxs)("div",{className:"fhmold-head-main",children:[(0,b.jsxs)("div",{className:"fhmold-title-row",children:[(0,b.jsx)("h2",{className:"fhmold-name",children:i}),(0,b.jsx)("span",{className:"fhmold-head-brand",children:"五金模具工程"})]}),(0,b.jsx)("div",{className:"fhmold-meta",children:(0,b.jsxs)("span",{className:"fhmold-meta-item",children:[(0,b.jsx)(He,{name:"alert",size:12}),t]})})]})]}),(0,b.jsx)("div",{className:"fhmold-body",children:(0,b.jsx)("div",{className:"fhmold-error-body",children:e})})]})}function D_({error:i,filePath:t,onRetry:e}){let n=i.code==="schema",s=n?"不是 planb-hardware-mold 方案文件":"方案文件无法解析",r=n&&i.hint||i.message,a=n?"":i.hint;return(0,b.jsxs)("div",{className:"fhmold-error-card",role:"alert",children:[(0,b.jsxs)("div",{className:"fhmold-error-title",children:[(0,b.jsx)(He,{name:"alert",size:15}),(0,b.jsx)("span",{children:s})]}),(0,b.jsx)("div",{className:"fhmold-error-text",children:r}),a?(0,b.jsx)("div",{className:"fhmold-error-hint",children:a}):null,(0,b.jsxs)("div",{className:"fhmold-error-hint",children:["文件：",(0,b.jsx)("code",{children:Io(t,"未知路径")})]}),(0,b.jsxs)("div",{className:"fhmold-error-actions",children:[(0,b.jsxs)("button",{type:"button",className:"fhmold-btn is-primary",onClick:e,children:[(0,b.jsx)(He,{name:"refresh",size:12}),"重新解析"]}),(0,b.jsx)("span",{className:"fhmold-muted",style:{fontSize:12},children:"若文件缺失，请在方案目录重新生成五金模具方案。"})]})]})}function U_(){return(0,b.jsxs)("div",{className:"fhmold-empty",children:[(0,b.jsx)("div",{className:"fhmold-empty-icon","aria-hidden":"true",children:(0,b.jsx)(He,{name:"die",size:18})}),(0,b.jsx)("div",{className:"fhmold-empty-title",children:"未读取到方案内容"}),(0,b.jsx)("div",{className:"fhmold-empty-desc",children:"系统没有返回方案内容；文件可能已被移动、超出预览大小上限，或不是五金模具方案。请重新生成方案后再打开。"})]})}function F_(){return(0,b.jsx)("div",{className:"fhmold-body",children:(0,b.jsxs)("div",{className:"fhmold-loading",role:"status",children:[(0,b.jsx)("div",{className:"fhmold-spinner","aria-hidden":"true"}),(0,b.jsx)("div",{className:"fhmold-empty-title",children:"正在读取五金模具方案…"}),(0,b.jsx)("div",{className:"fhmold-empty-desc",children:"预览等待方案内容；若长时间没有响应，请确认文件路径是否在工作区内。"})]})})}function oc({document:i,context:t}){let[e,n]=(0,dr.useState)("overview"),[s,r]=(0,dr.useState)(0),a=i&&typeof i.content=="string"?i.content:"",o=i&&i.path||(t&&typeof t.path=="string"?t.path:""),l=(0,dr.useMemo)(()=>{try{return{scene:Cc(a)}}catch(d){return{error:d instanceof Mn?d:new Mn(d instanceof Error?d.message:String(d),"预览无法读取方案内容，请重新生成五金模具方案。","invalid")}}},[a,s]);if(!i)return(0,b.jsxs)("div",{className:"fhmold-root","data-planb-plugin":"planb-hardware-mold",children:[(0,b.jsxs)("header",{className:"fhmold-head",children:[(0,b.jsx)("span",{className:"fhmold-emblem","aria-hidden":"true",children:(0,b.jsx)(He,{name:"die",size:17})}),(0,b.jsxs)("div",{className:"fhmold-head-main",children:[(0,b.jsxs)("div",{className:"fhmold-title-row",children:[(0,b.jsx)("h2",{className:"fhmold-name",children:"五金模具方案"}),(0,b.jsx)("span",{className:"fhmold-head-brand",children:"五金模具工程"})]}),(0,b.jsx)("div",{className:"fhmold-meta",children:(0,b.jsxs)("span",{className:"fhmold-meta-item",children:[(0,b.jsx)(He,{name:"clock",size:12}),"等待宿主内容"]})})]})]}),(0,b.jsx)(F_,{})]});if(l.error)return(0,b.jsx)(su,{title:"五金模具方案",meta:"方案无法解析",children:(0,b.jsx)(D_,{error:l.error,filePath:o,onRetry:()=>r(d=>d+1)})});if(!l.scene)return(0,b.jsx)(su,{title:"五金模具方案",meta:"方案内容为空",children:(0,b.jsx)(U_,{})});let c=l.scene;return(0,b.jsxs)("div",{className:"fhmold-root","data-planb-plugin":"planb-hardware-mold",children:[(0,b.jsx)(P_,{scene:c}),(0,b.jsx)(N_,{tab:e,onChange:n,scene:c}),(0,b.jsx)("div",{className:"fhmold-body",children:(0,b.jsx)(L_,{tab:e,scene:c,docPath:o})})]})}var ru=`/* 根容器 */
.fhmold-root{
  --fhmold-canvas:var(--bg);
  --fhmold-panel:var(--surface);
  --fhmold-focus:color-mix(in srgb,var(--accent) 46%,transparent);
  display:flex;flex-direction:column;height:100%;min-height:0;
  background:var(--fhmold-canvas);color:var(--ink);
  font-family:var(--font-sans);font-size: 14px;line-height:1.5;
  container-type:inline-size;
}
.fhmold-root *{box-sizing:border-box}
.fhmold-root :where(button,select,input){font-family:inherit;font-size:inherit;color:inherit}
.fhmold-root :where(button){background:none;border:0;padding:0;margin:0;cursor:pointer}
.fhmold-root :where(button:disabled){cursor:not-allowed;opacity:.42}
.fhmold-root :focus-visible{outline:none;box-shadow:0 0 0 2px var(--fhmold-focus);border-radius: 8px}
.fhmold-root ::selection{background:color-mix(in srgb,var(--accent) 22%,transparent)}
.fhmold-root code,.fhmold-mono{font-family:var(--font-mono)}
.fhmold-muted{color:var(--ink-4)}
.fhmold-tabular{font-variant-numeric:tabular-nums}

/* 顶部标题条 */
.fhmold-head{display:flex;align-items:center;gap:10px;min-height:54px;padding:8px 14px;background:var(--fhmold-panel);border-bottom:1px solid var(--line);flex:0 0 auto}
.fhmold-emblem{display:flex;align-items:center;justify-content:center;width:32px;height:32px;flex:0 0 auto;border-radius: 10px;border:1px solid color-mix(in srgb,var(--accent) 30%,var(--line));background:linear-gradient(145deg,var(--accent-soft),color-mix(in srgb,var(--accent-soft) 42%,var(--surface)));color:var(--accent-strong)}
.fhmold-head-main{min-width:0;flex:1;display:flex;flex-direction:column;gap:2px}
.fhmold-title-row{display:flex;align-items:center;gap:8px;min-width:0}
.fhmold-name{margin:0;font-size: 16px;font-weight: 600;letter-spacing:-.015em;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
.fhmold-head-brand{display:inline-flex;align-items:center;height:18px;padding:0 6px;border-radius: 4px;border:1px solid var(--line);background:var(--surface-muted);color:var(--ink-3);font-size: 12px;white-space:nowrap;flex:0 0 auto}
.fhmold-meta{display:flex;align-items:center;gap:10px;min-width:0;color:var(--ink-3);font-size: 12px;white-space:nowrap;overflow:hidden}
.fhmold-meta-item{display:inline-flex;align-items:center;gap:4px;min-width:0}
.fhmold-meta-item svg{flex:0 0 auto;color:var(--ink-4)}
.fhmold-meta-sep{width:1px;height:9px;background:var(--line);flex:0 0 auto}
.fhmold-head-side{display:flex;align-items:center;gap:6px;flex:0 0 auto}
.fhmold-status{display:inline-flex;align-items:center;gap:5px;height:22px;padding:0 7px;border-radius: 8px;border:1px solid transparent;font-size: 12px;font-weight:600;white-space:nowrap;flex:0 0 auto}
.fhmold-status-dot{width:5px;height:5px;border-radius:50%;background:currentColor;flex:0 0 auto}
.fhmold-status.is-ready{color:var(--success);background:var(--success-soft);border-color:color-mix(in srgb,var(--success) 28%,transparent)}
.fhmold-status.is-warn{color:var(--amber);background:var(--amber-soft);border-color:color-mix(in srgb,var(--amber) 28%,transparent)}
.fhmold-status.is-err{color:var(--danger);background:var(--danger-soft);border-color:color-mix(in srgb,var(--danger) 28%,transparent)}
.fhmold-status.is-idle{color:var(--ink-3);background:var(--surface-muted);border-color:var(--line)}

/* 页签 */
.fhmold-tabs{display:flex;align-items:center;gap:12px;padding:0 12px;background:var(--fhmold-panel);border-bottom:1px solid var(--line);flex:0 0 auto;min-height:37px}
.fhmold-tabgroup{display:flex;align-items:stretch;gap:2px;min-width:0;overflow-x:auto;scrollbar-width:none;-webkit-mask-image:linear-gradient(to right,transparent 0,#000 18px,#000 calc(100% - 18px),transparent 100%);mask-image:linear-gradient(to right,transparent 0,#000 18px,#000 calc(100% - 18px),transparent 100%)}
.fhmold-tabgroup::-webkit-scrollbar{display:none}
.fhmold-tab{display:inline-flex;align-items:center;justify-content:center;gap:5px;height:36px;padding:0 8px;border-bottom:2px solid transparent;color:var(--ink-3);font-size: 14px;font-weight:500;white-space:nowrap;flex:0 0 auto;transition:color 120ms ease,border-color 120ms ease}
.fhmold-tab:hover{color:var(--ink);border-bottom-color:var(--line-strong)}
.fhmold-tab.is-active{color:var(--accent-strong);border-bottom-color:var(--accent)}
.fhmold-tab-count{display:inline-flex;align-items:center;justify-content:center;min-width:16px;height:16px;padding:0 4px;border-radius: 4px;background:var(--surface-muted);color:var(--ink-4);font-size: 12px;font-weight:600}
.fhmold-tab.is-active .fhmold-tab-count{background:var(--accent-soft);color:var(--accent-strong)}
.fhmold-tab.is-alert .fhmold-tab-count{background:var(--danger-soft);color:var(--danger)}
.fhmold-tabs-note{display:inline-flex;align-items:center;gap:4px;margin-left:auto;color:var(--ink-4);font-size: 12px;white-space:nowrap;min-width:0;overflow:hidden;text-overflow:ellipsis}

/* 内容区 */
.fhmold-body{position:relative;flex:1;min-height:0;display:flex;flex-direction:column}
.fhmold-panel{flex:1;min-height:0;overflow:auto;padding:14px 16px 26px}
.fhmold-panel.is-flush{padding:0;overflow:hidden;display:flex;flex-direction:column}
.fhmold-panel.is-plain{padding:0;overflow:auto;display:block}
.fhmold-section{margin-bottom:14px}
.fhmold-section:last-child{margin-bottom:0}
.fhmold-section-head{display:flex;align-items:center;gap:8px;margin:0 0 8px;min-width:0}
.fhmold-section-title{display:inline-flex;align-items:center;gap:6px;margin:0;font-size: 14px;font-weight: 600;color:var(--ink);white-space:nowrap}
.fhmold-section-title::before{content:"";width:3px;height:11px;border-radius: 2px;background:var(--accent);flex:0 0 auto}
.fhmold-section-sub{color:var(--ink-4);font-size: 12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
.fhmold-section-side{margin-left:auto;display:inline-flex;align-items:center;gap:6px;flex:0 0 auto}
.fhmold-card{border:1px solid var(--line);border-radius: 10px;background:var(--fhmold-panel)}
.fhmold-card-pad{padding:11px 13px}
.fhmold-cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(148px,1fr));gap:8px}
.fhmold-stat{display:flex;flex-direction:column;gap:3px;padding:9px 11px;border:1px solid var(--line);border-radius: 10px;background:var(--fhmold-panel);min-width:0}
.fhmold-stat-label{font-size: 12px;font-weight:600;color:var(--ink-4);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fhmold-stat-value{font-size: 16px;font-weight: 600;letter-spacing:-.01em;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-variant-numeric:tabular-nums}
.fhmold-stat-value.is-accent{color:var(--accent-strong)}
.fhmold-stat-value.is-bad{color:var(--danger)}
.fhmold-stat-value.is-warn{color:var(--amber)}
.fhmold-stat-sub{font-size: 12px;color:var(--ink-4);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fhmold-overview-cols{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:12px;align-items:start}
.fhmold-overview-cols.is-three{grid-template-columns:repeat(3,minmax(0,1fr))}
.fhmold-headline{display:flex;align-items:flex-start;gap:8px;padding:9px 12px;border:1px solid color-mix(in srgb,var(--accent) 22%,var(--line));border-radius: 10px;background:var(--accent-soft);color:var(--accent-strong);font-size: 12px;line-height:1.55;margin-bottom:12px}
.fhmold-headline svg{flex:0 0 auto;margin-top:1px}
.fhmold-kv{display:grid;grid-template-columns:auto minmax(0,1fr);gap:0;font-size: 12px}
.fhmold-kv-row{display:contents}
.fhmold-kv-label{padding:4px 10px 4px 0;color:var(--ink-3);white-space:nowrap;border-bottom:1px dashed color-mix(in srgb,var(--line) 72%,transparent)}
.fhmold-kv-value{padding:4px 0;color:var(--ink);text-align:right;font-variant-numeric:tabular-nums;border-bottom:1px dashed color-mix(in srgb,var(--line) 72%,transparent);overflow-wrap:anywhere}
.fhmold-kv-row:last-child .fhmold-kv-label,.fhmold-kv-row:last-child .fhmold-kv-value{border-bottom:0}
.fhmold-chips{display:flex;align-items:center;flex-wrap:wrap;gap:5px}
.fhmold-chip{display:inline-flex;align-items:center;justify-content:center;gap:4px;height:24px;padding:0 8px;border:1px solid var(--line);border-radius: 8px;background:var(--fhmold-panel);color:var(--ink-3);font-size: 12px;font-weight:500;white-space:nowrap;transition:background-color 120ms ease,border-color 120ms ease,color 120ms ease}
.fhmold-chip:hover:not(:disabled){border-color:var(--line-strong);background:var(--hover);color:var(--ink)}
.fhmold-chip.is-on{border-color:color-mix(in srgb,var(--accent) 30%,var(--line));background:var(--accent-soft);color:var(--accent-strong)}
.fhmold-chip.is-sm{height:21px;padding:0 6px;font-size: 12px}
.fhmold-badge{display:inline-flex;align-items:center;gap:4px;height:19px;padding:0 6px;border-radius: 4px;border:1px solid var(--line);background:var(--surface-muted);color:var(--ink-3);font-size: 12px;font-weight:600;white-space:nowrap;flex:0 0 auto}
.fhmold-badge.is-high{color:var(--danger);background:var(--danger-soft);border-color:color-mix(in srgb,var(--danger) 26%,transparent)}
.fhmold-badge.is-medium{color:var(--amber);background:var(--amber-soft);border-color:color-mix(in srgb,var(--amber) 26%,transparent)}
.fhmold-badge.is-low{color:var(--success);background:var(--success-soft);border-color:color-mix(in srgb,var(--success) 26%,transparent)}
.fhmold-badge.is-accent{color:var(--accent-strong);background:var(--accent-soft);border-color:color-mix(in srgb,var(--accent) 26%,transparent)}
.fhmold-badge.is-ok{color:var(--success);background:var(--success-soft);border-color:color-mix(in srgb,var(--success) 26%,transparent)}
.fhmold-badge.is-bad{color:var(--danger);background:var(--danger-soft);border-color:color-mix(in srgb,var(--danger) 26%,transparent)}
.fhmold-list{display:flex;flex-direction:column;gap:5px;margin:0;padding:0;list-style:none}
.fhmold-list-item{position:relative;padding-left:14px;font-size: 12px;line-height:1.55;color:var(--ink-2);overflow-wrap:anywhere}
.fhmold-list-item::before{content:"";position:absolute;left:3px;top:.62em;width:4px;height:4px;border-radius:50%;background:var(--ink-4)}
.fhmold-list-item.is-assume::before,.fhmold-list-item.is-bound::before{background:var(--amber);border-radius: 1px;width:5px;height:2px;top:.86em}
.fhmold-list-item.is-warn::before{background:var(--danger);border-radius: 1px;width:5px;height:2px;top:.86em}
.fhmold-note{display:flex;align-items:flex-start;gap:6px;padding:7px 10px;border-radius: 8px;border:1px solid color-mix(in srgb,var(--amber) 24%,transparent);background:var(--amber-soft);color:var(--ink-2);font-size: 12px;line-height:1.55}
.fhmold-note svg{flex:0 0 auto;margin-top:1px;color:var(--amber)}
.fhmold-note.is-danger{border-color:color-mix(in srgb,var(--danger) 24%,transparent);background:var(--danger-soft)}
.fhmold-note.is-danger svg{color:var(--danger)}
.fhmold-artifacts{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:6px}
.fhmold-artifact{display:flex;align-items:center;gap:8px;min-width:0;padding:6px 9px;border:1px solid var(--line);border-radius: 8px;background:var(--fhmold-panel)}
.fhmold-artifact-main{min-width:0;flex:1;display:flex;flex-direction:column;gap:1px}
.fhmold-artifact-label{font-size: 12px;font-weight:600;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fhmold-artifact-path{font-family:var(--font-mono);font-size: 12px;color:var(--ink-4);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fhmold-artifact-format{flex:0 0 auto}

/* 空状态 / 错误状态 / 加载状态 */
.fhmold-empty{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;min-height:180px;padding:26px 20px;text-align:center;color:var(--ink-3)}
.fhmold-empty-icon{display:flex;align-items:center;justify-content:center;width:38px;height:38px;border-radius: 10px;border:1px solid var(--line);background:var(--surface-muted);color:var(--ink-4)}
.fhmold-empty-title{font-size: 14px;font-weight: 600;color:var(--ink-2)}
.fhmold-empty-desc{max-width:420px;font-size: 12px;line-height:1.6;color:var(--ink-4);overflow-wrap:anywhere}
.fhmold-error-body{flex:1;min-height:0;display:flex;align-items:center;justify-content:center;padding:24px;overflow:auto}
.fhmold-error-card{width:100%;max-width:540px;border:1px solid var(--line);border-radius: 14px;background:var(--fhmold-panel);box-shadow:var(--shadow-sm);padding:18px 20px}
.fhmold-error-title{display:flex;align-items:center;gap:7px;font-size: 14px;font-weight: 600;color:var(--danger)}
.fhmold-error-text{margin-top:8px;font-size: 12px;line-height:1.6;color:var(--ink-3);overflow-wrap:anywhere}
.fhmold-error-hint{margin-top:6px;font-size: 12px;line-height:1.6;color:var(--ink-2);overflow-wrap:anywhere}
.fhmold-error-actions{display:flex;align-items:center;gap:6px;margin-top:14px;flex-wrap:wrap}
.fhmold-loading{display:flex;flex:1;flex-direction:column;align-items:center;justify-content:center;gap:8px;min-height:160px;padding:24px;color:var(--ink-4);font-size: 12px}
.fhmold-spinner{width:16px;height:16px;border-radius:50%;border:2px solid var(--line);border-top-color:var(--accent);animation:fhmold-spin 720ms linear infinite}
@keyframes fhmold-spin{to{transform:rotate(360deg)}}
.fhmold-btn{display:inline-flex;align-items:center;justify-content:center;gap:5px;height:28px;padding:0 10px;border:1px solid var(--line);border-radius: 8px;background:var(--fhmold-panel);color:var(--ink-2);font-size: 12px;font-weight:600;white-space:nowrap;transition:background-color 120ms ease,border-color 120ms ease,color 120ms ease}
.fhmold-btn:hover:not(:disabled){border-color:var(--line-strong);background:var(--hover);color:var(--ink)}
.fhmold-btn.is-primary{border-color:transparent;background:var(--accent);color:var(--accent-ink)}
.fhmold-btn.is-primary:hover:not(:disabled){background:var(--accent-strong)}
.fhmold-btn.is-sm{height:24px;padding:0 7px;font-size: 12px;border-radius: 8px}
.fhmold-icon-btn{display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;border-radius: 8px;color:var(--ink-4);transition:background-color 120ms ease,color 120ms ease;flex:0 0 auto}
.fhmold-icon-btn:hover:not(:disabled){background:var(--hover);color:var(--ink)}
.fhmold-icon-btn.is-on{color:var(--accent-strong);background:var(--accent-soft)}

/* 3D 视图 */
.fhmold-viewer{flex:1;min-height:0;display:grid;grid-template-columns:minmax(0,1fr) 262px;overflow:hidden}
.fhmold-native3d{display:flex;flex-direction:column;height:100%;min-height:0;background:var(--surface)}
.fhmold-native3d-main{display:flex;flex:1;min-height:0;min-width:0}
.fhmold-native3d-stage{display:flex;flex-direction:column;flex:1;min-width:0;min-height:0}
.fhmold-native3d-side{display:flex;flex-direction:column;flex:0 0 210px;min-height:0;border-left:1px solid var(--line);background:var(--surface-muted)}
.fhmold-native3d-side-head{display:flex;align-items:center;gap:8px;flex:0 0 auto;min-height:34px;padding:6px 10px;border-bottom:1px solid var(--line);font-size: 12px;font-weight:600;color:var(--ink)}
.fhmold-native3d-side-head b{margin-left:auto;font-weight:600;color:var(--ink-3);font-variant-numeric:tabular-nums}
.fhmold-native3d-side-list{flex:1;min-height:0;overflow:auto;padding:3px 0}
.fhmold-native3d-part{display:flex;align-items:center;gap:6px;min-height:23px;padding:2px 9px;font-size: 12px;color:var(--ink-2)}
.fhmold-native3d-part:hover{background:var(--hover)}
.fhmold-native3d-part-dot{width:7px;height:7px;border-radius: 2px;flex:0 0 auto}
.fhmold-native3d-part-name{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.fhmold-native3d-part-cat{margin-left:auto;flex:0 0 auto;color:var(--ink-4);font-size: 12px}
.fhmold-native3d-part-actions{display:flex;gap:2px;margin-left:auto;flex:0 0 auto}
.fhmold-native3d-part-actions button{width:20px;height:18px;border:1px solid transparent;border-radius: 4px;background:transparent;color:var(--ink-4);font-size: 12px;line-height:1;cursor:pointer}
.fhmold-native3d-part-actions button:hover{border-color:var(--line);background:var(--surface);color:var(--ink-2)}
.fhmold-native3d-part.is-hidden{opacity:.42}
.fhmold-native3d-part.is-isolated{background:var(--accent-soft)}
.fhmold-native3d-part.is-isolated .fhmold-native3d-part-name{color:var(--accent-strong)}
.fhmold-native3d-bar{display:flex;align-items:center;gap:8px;flex:0 0 auto;min-height:32px;padding:5px 10px;border-bottom:1px solid var(--line);background:var(--surface-muted);font-size: 12px;color:var(--ink-2)}
.fhmold-native3d-toolbar{display:flex;align-items:center;gap:5px;flex-wrap:wrap;flex:0 0 auto;min-height:34px;padding:5px 10px;border-bottom:1px solid var(--line);background:var(--surface-muted);font-size: 12px;color:var(--ink-2)}
.fhmold-native3d-sep{width:1px;height:16px;background:var(--line);margin:0 2px}
.fhmold-native3d-explode{display:flex;align-items:center;gap:5px;margin-left:auto;color:var(--ink-3);font-size: 12px;white-space:nowrap}
.fhmold-native3d-explode input{width:90px;accent-color:var(--accent)}
.fhmold-native3d-explode b{min-width:28px;color:var(--ink-2);font-weight:600;font-variant-numeric:tabular-nums}
.fhmold-native3d-action.is-active{background:var(--accent-soft);border-color:color-mix(in srgb,var(--accent) 40%,transparent);color:var(--accent-strong)}
.fhmold-native3d-title{font-weight:600;color:var(--ink)}
.fhmold-native3d-action{margin-left:auto;height:23px;padding:0 9px;border:1px solid var(--line-strong);border-radius: 8px;background:transparent;color:var(--accent-strong);font-size: 12px;white-space:nowrap;cursor:pointer}
.fhmold-native3d-action:hover{background:var(--accent-soft)}
.fhmold-native3d-error{color:var(--danger);font-size: 12px;overflow-wrap:anywhere}
.fhmold-native3d-body{display:flex;flex:1;min-height:0;overflow:hidden}
.fhmold-native3d-body>div{width:100%;height:100%;min-height:0}
.fhmold-viewer-stage{position:relative;display:flex;flex-direction:column;min-width:0;min-height:0;background:var(--surface-muted)}
.fhmold-viewer-toolbar{display:flex;align-items:center;gap:7px;flex-wrap:wrap;padding:6px 10px;background:var(--fhmold-panel);border-bottom:1px solid var(--line);flex:0 0 auto;min-height:38px;z-index:2}
.fhmold-motion{display:flex;align-items:center;flex-wrap:wrap;gap:6px 12px;padding:6px 10px;background:var(--fhmold-panel);border-bottom:1px solid var(--line);font-size:12px;color:var(--ink-2);font-variant-numeric:tabular-nums}
.fhmold-motion .is-warn{color:var(--warning-strong,var(--amber))}
.fhmold-motion .fhmold-field{white-space:nowrap}
.fhmold-motion .fhmold-chip{height:28px}
.fhmold-motion :focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.fhmold-field{display:inline-flex;align-items:center;gap:5px;min-width:0;flex:0 1 auto}
.fhmold-field-label{font-size: 12px;font-weight:600;color:var(--ink-4);white-space:nowrap}
.fhmold-slider{width:96px;height:16px;accent-color:var(--accent);cursor:pointer;flex:0 1 auto;min-width:64px}
.fhmold-field-value{min-width:34px;font-family:var(--font-mono);font-size: 12px;color:var(--ink-3);font-variant-numeric:tabular-nums;text-align:right}
.fhmold-toolbar-spacer{flex:1 1 8px;min-width:2px}
.fhmold-viewer-host{position:relative;flex:1;min-height:0;overflow:hidden}
.fhmold-canvas{display:block;width:100%;height:100%}
.fhmold-canvas-overlay{position:absolute;left:10px;top:10px;display:flex;align-items:center;flex-wrap:wrap;gap:5px;pointer-events:none;z-index:1;max-width:calc(100% - 20px)}
.fhmold-canvas-chip{display:inline-flex;align-items:center;gap:4px;height:21px;padding:0 7px;border-radius: 8px;border:1px solid color-mix(in srgb,var(--line) 86%,transparent);background:color-mix(in srgb,var(--fhmold-panel) 88%,transparent);color:var(--ink-2);font-size: 12px;font-weight:500;white-space:nowrap;box-shadow:var(--shadow-sm)}
.fhmold-canvas-chip.is-accent{color:var(--accent-strong);border-color:color-mix(in srgb,var(--accent) 26%,transparent)}
.fhmold-canvas-chip.is-warn{color:var(--amber);border-color:color-mix(in srgb,var(--amber) 30%,transparent);background:var(--amber-soft)}
.fhmold-canvas-hint{position:absolute;right:10px;bottom:8px;color:var(--ink-4);font-size: 12px;pointer-events:none;z-index:1;text-shadow:0 1px 0 var(--surface)}
.fhmold-canvas-fallback{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;padding:24px;text-align:center;background:var(--surface-muted);z-index:2}
.fhmold-canvas-fallback-title{display:flex;align-items:center;gap:6px;font-size: 14px;font-weight: 600;color:var(--ink-2)}
.fhmold-canvas-fallback-desc{max-width:400px;font-size: 12px;line-height:1.6;color:var(--ink-4);overflow-wrap:anywhere}
.fhmold-parts{display:flex;flex-direction:column;min-height:0;min-width:0;background:var(--fhmold-panel);border-left:1px solid var(--line)}
.fhmold-parts-head{display:flex;align-items:center;gap:6px;padding:8px 10px;border-bottom:1px solid var(--line);flex:0 0 auto;min-height:34px}
.fhmold-parts-title{font-size: 12px;font-weight: 600;color:var(--ink-2);white-space:nowrap}
.fhmold-parts-actions{margin-left:auto;display:inline-flex;align-items:center;gap:2px;flex:0 0 auto}
.fhmold-parts-list{flex:1;min-height:0;overflow:auto;padding:3px 0}
.fhmold-part-row{display:flex;align-items:center;gap:6px;padding:4px 9px 4px 10px;border-bottom:1px solid color-mix(in srgb,var(--line) 56%,transparent);min-width:0;transition:background-color 120ms ease}
.fhmold-part-row:hover{background:var(--hover)}
.fhmold-part-row.is-hidden .fhmold-part-main{opacity:.45}
.fhmold-part-row.is-isolated{background:var(--accent-soft)}
/* 定位产品时高亮条料/落料件行，与画布自发光强调同语义。 */
.fhmold-part-row.is-product{background:color-mix(in srgb,var(--amber) 10%,transparent)}
.fhmold-part-row.is-product .fhmold-part-swatch{box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--amber) 55%,transparent)}
.fhmold-part-swatch{width:9px;height:9px;border-radius: 2px;flex:0 0 auto;box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--ink) 16%,transparent)}
.fhmold-part-main{min-width:0;flex:1;display:flex;flex-direction:column;gap:0}
.fhmold-part-name{font-size: 12px;font-weight:500;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fhmold-part-cat{font-size: 12px;color:var(--ink-4);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fhmold-part-actions{display:inline-flex;align-items:center;gap:1px;flex:0 0 auto;opacity:.72;transition:opacity 120ms ease}
.fhmold-part-row:hover .fhmold-part-actions,.fhmold-part-row.is-isolated .fhmold-part-actions{opacity:1}

/* 2D 图纸 */
.fhmold-drawing{flex:1;min-height:0;display:flex;flex-direction:column;overflow:hidden}
.fhmold-drawing-toolbar{display:flex;align-items:center;gap:7px;flex-wrap:wrap;padding:7px 12px;background:var(--fhmold-panel);border-bottom:1px solid var(--line);flex:0 0 auto;min-height:40px}
.fhmold-select{height:28px;max-width:260px;min-width:0;padding:0 24px 0 8px;border:1px solid var(--line);border-radius: 8px;background:var(--fhmold-panel);color:var(--ink-2);font-size: 12px;appearance:none;background-image:linear-gradient(45deg,transparent 50%,var(--ink-4) 50%),linear-gradient(135deg,var(--ink-4) 50%,transparent 50%);background-position:calc(100% - 13px) 12px,calc(100% - 9px) 12px;background-size:4px 4px,4px 4px;background-repeat:no-repeat;transition:border-color 120ms ease,background-color 120ms ease}
.fhmold-select:hover:not(:disabled){border-color:var(--line-strong);background-color:var(--hover)}
.fhmold-select:disabled{opacity:.5}
.fhmold-drawing-meta{display:inline-flex;align-items:center;gap:8px;min-width:0;color:var(--ink-4);font-size: 12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fhmold-zoom{display:inline-flex;align-items:center;height:28px;border:1px solid var(--line);border-radius: 8px;background:var(--fhmold-panel);overflow:hidden;flex:0 0 auto}
.fhmold-zoom .fhmold-icon-btn{width:26px;height:27px;border-radius:0}
.fhmold-zoom .fhmold-icon-btn + .fhmold-icon-btn,.fhmold-zoom-value + .fhmold-icon-btn{border-left:1px solid var(--line)}
.fhmold-zoom-value{display:inline-flex;align-items:center;justify-content:center;min-width:48px;height:27px;padding:0 6px;color:var(--ink-2);font-family:var(--font-mono);font-size: 12px;font-variant-numeric:tabular-nums;white-space:nowrap}
.fhmold-drawing-stage{flex:1;min-height:0;overflow:auto;padding:16px;display:flex;align-items:flex-start;justify-content:center;background:var(--fhmold-canvas)}
.fhmold-drawing-sheet{flex:0 0 auto;min-width:280px;background:#ffffff;border:1px solid var(--line-strong);border-radius: 3px;box-shadow:var(--shadow-md);overflow:hidden;transition:width 160ms cubic-bezier(.2,.7,.2,1)}
.fhmold-drawing-sheet svg{display:block;width:100%;height:auto}
.fhmold-drawing-note{display:flex;align-items:center;justify-content:center;padding:3px 8px;background:#ffffff;border-top:1px solid color-mix(in srgb,var(--line) 70%,transparent);color:#5b6573;font-size: 12px}

/* 表格 */
.fhmold-table-toolbar{display:flex;align-items:center;gap:6px;flex-wrap:wrap;padding:7px 12px;background:var(--fhmold-panel);border-bottom:1px solid var(--line);flex:0 0 auto;min-height:40px}
.fhmold-table-toolbar.is-card{margin:0 0 10px;border:1px solid var(--line);border-radius: 10px;padding:8px 12px;background:var(--fhmold-panel)}
.fhmold-table-scroll{overflow:auto;min-width:0}
.fhmold-table{width:100%;border-collapse:collapse;font-size: 12px;font-variant-numeric:tabular-nums}
.fhmold-table th{position:sticky;top:0;z-index:1;padding:6px 9px;border-bottom:1px solid var(--line);background:var(--surface-muted);color:var(--ink-3);font-size: 12px;font-weight: 600;text-align:left;white-space:nowrap}
.fhmold-table td{padding:5px 9px;border-bottom:1px solid color-mix(in srgb,var(--line) 62%,transparent);color:var(--ink-2);vertical-align:top;line-height:1.5}
.fhmold-table tbody tr:hover td{background:var(--hover)}
.fhmold-table .is-num{text-align:right;white-space:nowrap}
.fhmold-table .is-mono{font-family:var(--font-mono);font-size: 12px}
.fhmold-table .is-strong{color:var(--ink);font-weight:600}
.fhmold-table .is-best{color:var(--accent-strong);font-weight: 600;background:var(--accent-soft)}
.fhmold-table-foot{display:flex;align-items:center;justify-content:flex-end;gap:16px;padding:8px 12px;border-top:1px solid var(--line);background:var(--surface-muted);font-size: 12px;color:var(--ink-3);flex-wrap:wrap}
.fhmold-table-foot strong{color:var(--ink);font-weight: 600;font-variant-numeric:tabular-nums}
.fhmold-table-foot .is-left{margin-right:auto}
.fhmold-stage-group{border:1px solid var(--line);border-radius: 10px;background:var(--fhmold-panel);overflow:hidden;margin-bottom:9px}
.fhmold-stage-head{display:flex;align-items:center;gap:8px;padding:7px 11px;background:var(--surface-muted);border-bottom:1px solid var(--line);min-width:0;flex-wrap:wrap}
.fhmold-stage-name{display:inline-flex;align-items:center;gap:6px;font-size: 12px;font-weight: 600;color:var(--ink)}
.fhmold-stage-index{display:inline-flex;align-items:center;justify-content:center;min-width:17px;height:17px;padding:0 4px;border-radius: 4px;background:var(--accent-soft);color:var(--accent-strong);font-size: 12px;font-weight: 600}
.fhmold-stage-meta{margin-left:auto;display:inline-flex;align-items:center;gap:10px;color:var(--ink-4);font-size: 12px;white-space:nowrap;font-variant-numeric:tabular-nums}
.fhmold-tag{display:inline-flex;align-items:center;height:17px;padding:0 5px;border-radius: 3px;background:var(--surface-muted);border:1px solid var(--line);color:var(--ink-3);font-size: 12px;font-weight:500;white-space:nowrap}
.fhmold-tag.is-self-made{color:var(--accent-strong);background:var(--accent-soft);border-color:color-mix(in srgb,var(--accent) 24%,transparent)}
.fhmold-tag.is-punch{color:var(--amber);background:var(--amber-soft);border-color:color-mix(in srgb,var(--amber) 24%,transparent)}
.fhmold-tag.is-purchased{color:var(--ink-3)}
.fhmold-table-empty{padding:8px 12px;color:var(--ink-4);font-size: 12px}

/* BOM 分组摘要 */
.fhmold-bom{display:flex;flex-direction:column;min-width:0}
.fhmold-bom-summary{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:8px;margin-bottom:10px}
.fhmold-bom-group{display:flex;flex-direction:column;gap:2px;padding:8px 11px;border:1px solid var(--line);border-radius: 10px;background:var(--fhmold-panel);min-width:0}
.fhmold-bom-group-head{display:flex;align-items:center;gap:6px;min-width:0}
.fhmold-bom-group-name{font-size: 12px;font-weight: 600;color:var(--ink-2);white-space:nowrap}
.fhmold-bom-group-count{margin-left:auto;font-size: 12px;color:var(--ink-4);white-space:nowrap}
.fhmold-bom-group-amount{font-size: 14px;font-weight: 600;color:var(--ink);font-variant-numeric:tabular-nums;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fhmold-bom-group-sub{font-size: 12px;color:var(--ink-4);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fhmold-bom-card{display:flex;flex-direction:column;overflow:hidden}

/* 报价 */
.fhmold-quote-summary{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:8px;margin-bottom:12px}
.fhmold-quote-total{display:flex;flex-direction:column;gap:2px;padding:10px 12px;border:1px solid color-mix(in srgb,var(--accent) 26%,var(--line));border-radius: 10px;background:var(--accent-soft);min-width:0}
.fhmold-quote-total-label{font-size: 12px;font-weight:600;color:var(--accent-strong)}
.fhmold-quote-total-value{font-size: 20px;font-weight: 600;letter-spacing:-.02em;color:var(--accent-strong);font-variant-numeric:tabular-nums;white-space:nowrap}
.fhmold-quote-total-sub{font-size: 12px;color:var(--ink-3)}
.fhmold-group-row{display:grid;grid-template-columns:minmax(90px,150px) minmax(0,1fr) 92px 48px;align-items:center;gap:10px;padding:4px 0}
.fhmold-group-name{font-size: 12px;color:var(--ink-2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fhmold-bar-track{height:6px;border-radius: 999px;background:var(--surface-muted);overflow:hidden;min-width:40px}
.fhmold-bar-fill{display:block;height:100%;border-radius: 999px;background:var(--accent);transition:width 180ms cubic-bezier(.2,.7,.2,1)}
.fhmold-group-amount{font-size: 12px;color:var(--ink);text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}
.fhmold-group-share{font-size: 12px;color:var(--ink-4);text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}
.fhmold-quote-block{margin-bottom:14px}
.fhmold-quote-block:last-child{margin-bottom:0}
.fhmold-terms{display:grid;grid-template-columns:auto minmax(0,1fr);gap:4px 12px;font-size: 12px;line-height:1.55}
.fhmold-terms-label{color:var(--ink-4);white-space:nowrap}
.fhmold-terms-value{color:var(--ink-2);overflow-wrap:anywhere}
.fhmold-sensitivity-scroll{overflow-x:auto}
.fhmold-delta{font-variant-numeric:tabular-nums;white-space:nowrap}
.fhmold-delta.is-up{color:var(--danger)}
.fhmold-delta.is-down{color:var(--success)}
.fhmold-estimate{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:12px;padding:11px 13px;border:1px solid color-mix(in srgb,var(--accent) 26%,var(--line));border-left:3px solid var(--accent);border-radius: 10px;background:var(--accent-soft);min-width:0}
.fhmold-estimate-main{display:flex;flex-direction:column;gap:2px;min-width:0}
.fhmold-estimate-label{font-size: 12px;font-weight:600;color:var(--accent-strong)}
.fhmold-estimate-typical{font-size: 24px;font-weight: 600;letter-spacing:-.02em;color:var(--accent-strong);font-variant-numeric:tabular-nums;white-space:nowrap}
.fhmold-estimate-range{font-size: 12px;color:var(--ink-2);font-variant-numeric:tabular-nums;overflow-wrap:anywhere}
.fhmold-estimate-note{font-size: 12px;color:var(--ink-3)}
.fhmold-estimate-side{display:flex;flex-direction:column;align-items:flex-end;gap:5px;min-width:0}
.fhmold-estimate-basis{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;font-size: 12px;color:var(--ink-3);text-align:right;max-width:360px;overflow-wrap:anywhere;line-height:1.5}
.fhmold-estimate-disclaimer{margin-top:8px;font-size: 12px;color:var(--ink-4);line-height:1.55}

/* 风险 */
.fhmold-risk-counts{display:inline-flex;align-items:center;gap:5px;flex-wrap:wrap}
.fhmold-risk-list{display:flex;flex-direction:column;gap:8px}
.fhmold-risk{border:1px solid var(--line);border-left:3px solid var(--ink-4);border-radius: 10px;background:var(--fhmold-panel);padding:9px 12px;min-width:0}
.fhmold-risk.is-high{border-left-color:var(--danger)}
.fhmold-risk.is-medium{border-left-color:var(--amber)}
.fhmold-risk.is-low{border-left-color:var(--success)}
.fhmold-risk-head{display:flex;align-items:center;gap:7px;min-width:0;flex-wrap:wrap}
.fhmold-risk-title{font-size: 14px;font-weight: 600;color:var(--ink);min-width:0;overflow-wrap:anywhere}
.fhmold-risk-code{margin-left:auto;font-family:var(--font-mono);font-size: 12px;color:var(--ink-4);white-space:nowrap;flex:0 0 auto}
.fhmold-risk-detail{margin-top:5px;font-size: 12px;line-height:1.6;color:var(--ink-2);overflow-wrap:anywhere}
.fhmold-risk-suggestion{margin-top:6px;padding:6px 9px;border-radius: 8px;background:var(--surface-muted);font-size: 12px;line-height:1.6;color:var(--ink-3);overflow-wrap:anywhere}
.fhmold-risk-suggestion b{color:var(--ink-2);font-weight:600}

/* 工艺可行性判定 */
.fhmold-fit{display:flex;flex-direction:column;gap:6px;margin-bottom:12px;padding:10px 12px;border:1px solid color-mix(in srgb,var(--accent) 20%,var(--line));border-left:3px solid var(--accent);border-radius: 10px;background:var(--accent-soft);min-width:0}
.fhmold-fit.is-warn{border-color:color-mix(in srgb,var(--amber) 26%,var(--line));border-left-color:var(--amber);background:color-mix(in srgb,var(--amber-soft) 62%,var(--surface))}
.fhmold-fit.is-bad{border-color:color-mix(in srgb,var(--danger) 26%,var(--line));border-left-color:var(--danger);background:color-mix(in srgb,var(--danger-soft) 62%,var(--surface))}
.fhmold-fit-head{display:flex;align-items:center;gap:7px;flex-wrap:wrap;min-width:0}
.fhmold-fit-title{min-width:0;flex:1;font-size: 12px;font-weight:600;color:var(--ink);overflow-wrap:anywhere}
.fhmold-fit-confidence{flex:0 0 auto;font-size: 12px;color:var(--ink-3);white-space:nowrap}
.fhmold-fit-meta{font-size: 12px;color:var(--ink-3);overflow-wrap:anywhere}
.fhmold-fit-evidence{display:flex;flex-wrap:wrap;gap:4px}
.fhmold-fit-evidence .fhmold-tag{height:18px;font-size: 12px}
.fhmold-fit-list{display:flex;flex-direction:column;gap:3px;margin:0;padding:0;list-style:none}
.fhmold-fit-item{position:relative;padding-left:12px;font-size: 12px;line-height:1.55;color:var(--ink-2);overflow-wrap:anywhere}
.fhmold-fit-item::before{content:"";position:absolute;left:2px;top:.66em;width:4px;height:4px;border-radius:50%;background:var(--amber)}
.fhmold-fit.is-bad .fhmold-fit-item::before{background:var(--danger)}
.fhmold-fit-item b{font-weight:600;color:var(--ink-2)}
.fhmold-fit-alt,.fhmold-fit-disclaimer{font-size: 12px;color:var(--ink-3);line-height:1.55;overflow-wrap:anywhere}

/* 制造摘要（加工级可选字段） */
.fhmold-mfg-summary{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:8px}
.fhmold-mfg-item{display:flex;flex-direction:column;gap:2px;padding:8px 10px;border:1px solid var(--line);border-radius: 10px;background:var(--fhmold-panel);min-width:0}
.fhmold-mfg-item-label{font-size: 12px;color:var(--ink-4);white-space:nowrap}
.fhmold-mfg-item-value{font-size: 14px;font-weight: 600;color:var(--ink);font-variant-numeric:tabular-nums;white-space:nowrap}
.fhmold-mfg-banner{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px;padding:7px 10px;border:1px solid var(--line);border-radius: 10px;background:var(--surface-muted);font-size: 12px;color:var(--ink-3)}
.fhmold-mfg-banner b{color:var(--ink-2);font-weight:600}

/* 小屏：单栏、页签横向滚动、表格横向滚动 */
@container (max-width: 840px){
  .fhmold-overview-cols,.fhmold-overview-cols.is-three{grid-template-columns:minmax(0,1fr)}
  .fhmold-viewer{grid-template-columns:minmax(0,1fr);grid-template-rows:minmax(280px,1fr) minmax(0,216px)}
  .fhmold-parts{border-left:0;border-top:1px solid var(--line)}
  .fhmold-meta-item.is-secondary,.fhmold-meta-sep.is-secondary{display:none}
  .fhmold-group-row{grid-template-columns:minmax(80px,120px) minmax(0,1fr) 78px 42px;gap:7px}
  .fhmold-estimate{flex-direction:column}
  .fhmold-estimate-side{align-items:flex-start}
  .fhmold-estimate-basis{text-align:left;max-width:none}
}
@container (max-width: 600px){
  .fhmold-head{padding:7px 10px}
  .fhmold-tabs{padding:0 8px}
  .fhmold-panel{padding:11px 10px 20px}
  .fhmold-cards{grid-template-columns:repeat(auto-fit,minmax(118px,1fr))}
  .fhmold-stat-value{font-size: 14px}
  .fhmold-quote-total-value{font-size: 18px}
  .fhmold-viewer{grid-template-rows:minmax(240px,1fr) minmax(0,190px)}
  .fhmold-viewer-toolbar{padding:5px 8px;gap:5px}
  .fhmold-slider{width:72px}
  .fhmold-drawing-stage{padding:8px}
  .fhmold-table{font-size: 12px}
  .fhmold-table th,.fhmold-table td{padding:5px 6px}
  .fhmold-group-row{grid-template-columns:minmax(72px,1fr) 78px 38px}
  .fhmold-bar-track{display:none}
  .fhmold-tabs-note{display:none}
  .fhmold-stage-meta{gap:7px}
  .fhmold-estimate{padding:9px 10px}
  .fhmold-estimate-typical{font-size: 20px}
}
@media (prefers-reduced-motion: reduce){
  .fhmold-bar-fill,.fhmold-drawing-sheet,.fhmold-chip,.fhmold-btn,.fhmold-tab,.fhmold-part-row,.fhmold-icon-btn,.fhmold-spinner{transition:none;animation:none}
}
`;var lu=$e("react/jsx-runtime"),O_="planb-hardware-mold",au="planb-hardware-mold-style";function ou(i){let t=[],e=document.getElementById(au);e||(e=document.createElement("style"),e.id=au,e.setAttribute("data-plugin",O_),e.textContent=ru,document.head.appendChild(e)),t.push(()=>{try{e&&e.parentNode&&e.parentNode.removeChild(e)}catch{}});let n=i&&i.preview;return n&&typeof n.register=="function"&&t.push(n.register({id:"hardware-mold-preview",title:"五金模具方案",kinds:["hmold"],order:10,render:(s,r)=>(0,lu.jsx)(oc,{document:s,context:r})})),i&&i.logger&&typeof i.logger.info=="function"&&i.logger.info("五金模具方案预览已注册"),()=>{for(let s of t)try{typeof s=="function"&&s()}catch{}}}var B_={apply:ou};return vu(k_);})();

    return __HMOLD_ENTRY
  },
})
