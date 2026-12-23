const assert=require('node:assert/strict'),g=require('./grading');
const q=[{type:'choice',text:'A?',options:['A','B'],correct:1},{type:'truefalse',text:'B?',statements:[{text:'a',correct:true},{text:'b',correct:false}]},{type:'short',text:'C?',accepted:['3.14'],tolerance:0.01}];
assert(q.every(g.validate));assert.equal(g.score(q,[1,[true,false],'3,14']),10);
assert.equal(g.grade(q[1],[true,true]),0.5);assert.equal(g.grade(q[2],'3,15'),1);
assert.equal(g.grade({type:'short',accepted:['Hello world']},'  HELLO  world '),1);
assert.equal(g.grade(q[0],0),0);assert.equal(g.grade(q[2],''),0);
console.log('PASS: 3 dạng câu hỏi, điểm từng ý, đáp án ngắn và sai số');
