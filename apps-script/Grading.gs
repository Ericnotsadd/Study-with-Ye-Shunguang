(function(root){
function normalize(s,caseSensitive=false){let v=String(s??'').trim().replace(/\s+/g,' ');return caseSensitive?v:v.toLocaleLowerCase('vi')}
function number(s){let t=normalize(s).replace(',','.');return t!==''&&/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(t)?Number(t):NaN}
function grade(q,a){
 if(q.type==='truefalse'){if(!Array.isArray(a)||!q.statements?.length)return 0;let weights=q.statements.map(s=>Number(s.points)>0?Number(s.points):1),total=weights.reduce((a,b)=>a+b,0),earned=q.statements.reduce((n,s,i)=>n+(typeof a[i]==='boolean'&&a[i]===s.correct?weights[i]:0),0);return q.scoring==='all'?(earned===total?1:0):earned/total}
 if(q.type==='short'){if(typeof a!=='string'||!normalize(a))return 0;let clean=v=>{let s=normalize(v,q.caseSensitive);let unit=normalize(q.unit||'',q.caseSensitive);return unit&&s.endsWith(unit)?s.slice(0,-unit.length).trim():s};return (q.accepted||[]).some(v=>{let x=number(clean(a)),y=number(clean(v));return clean(a)===clean(v)||(Number.isFinite(x)&&Number.isFinite(y)&&Math.abs(x-y)<=Number(q.tolerance||0))})?1:0}
 return Number.isInteger(a)&&a===q.correct?1:0
}
function score(qs,answers){let weight=q=>Number(q.points)>0?Number(q.points):1,total=qs.reduce((n,q)=>n+weight(q),0);return total?Number((10*qs.reduce((n,q,i)=>n+weight(q)*grade(q,answers?.[i]),0)/total).toFixed(1)):null}
function validate(q){if(!q||typeof q.text!=='string'||!q.text.trim())return false;
 if(q.type==='truefalse')return Array.isArray(q.statements)&&q.statements.length>0&&q.statements.every(s=>typeof s.text==='string'&&s.text.trim()&&typeof s.correct==='boolean');
 if(q.type==='short')return Array.isArray(q.accepted)&&q.accepted.length>0&&q.accepted.every(s=>typeof s==='string'&&s.trim())&&Number.isFinite(Number(q.tolerance||0))&&Number(q.tolerance||0)>=0;
 return (!q.type||q.type==='choice')&&Array.isArray(q.options)&&q.options.length>=2&&q.options.every(o=>typeof o==='string'&&o.trim())&&Number.isInteger(q.correct)&&q.correct>=0&&q.correct<q.options.length
}
function review(qs,answers){return qs.map((q,i)=>({text:q.text,credit:grade(q,answers?.[i]),answer:answers?.[i]??null,expected:q.type==='truefalse'?q.statements.map(s=>({text:s.text,correct:s.correct})):q.type==='short'?q.accepted:q.options[q.correct],explanation:q.explanation||''}))}
const api={grade,score,validate,review};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.StudyGrading=api
})(typeof globalThis!=='undefined'?globalThis:this);



