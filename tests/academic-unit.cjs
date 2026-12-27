const test = require('node:test');
const assert = require('node:assert/strict');
require('../extension/academic-math.js');
const {attendance, attendancePlan, shares, classAge, scenario, category, marks, component, subject} = QPA;
const near = (a,b) => assert.ok(Math.abs(a-b)<1e-8, a+' vs '+b);
const lecture=(a,t)=>({name:'Lecture',record:attendance(a,t)});
const lab=(a,t)=>({name:'Lab',record:attendance(a,t)});
const single=(a,t)=>attendancePlan([lecture(a,t)],1);
test('75% boundary, no classes, invalid records and rounding', () => {
  assert.equal(single(0,0),null);
  assert.equal(single(5,4),null);
  assert.equal(single(null,4),null);
  assert.equal(single(3,4).eligible,true);
  assert.equal(single(3,4).options[0].leaves,0);
  assert.equal(single(74999,100000).eligible,false);
  assert.equal(single(3.5,5).options[0].recovery,1);
  assert.equal(single(0,5).options[0].recovery,15);
});
test('verify single-component limits through 100 classes', () => {
  for(let t=1;t<=100;t++)for(let a=0;a<=t;a++){
    const r=single(a,t).options[0];
    if(a/t>=.75){
      assert.ok(a/(t+r.leaves)>=.75 && a/(t+r.leaves+1)<.75);
      assert.equal(r.recovery,0);
    }else{
      assert.equal(r.leaves,0);
      assert.ok((a+r.recovery)/(t+r.recovery)>=.75);
      assert.ok((a+r.recovery-1)/(t+r.recovery-1)<.75);
    }
  }
});
test('simulator, unreachable targets, mixed plans and invalid entries',()=>{
  const run=(attend,miss,target)=>attendancePlan([lecture(7,10)],1,{Lecture:{attend,miss}},target);
  near(run(5,1,80).rate,75);
  assert.equal(run(5,1,80).options[0].recovery,4);
  assert.equal(run(1,0,100).options[0].recovery,null);
  assert.equal(run(-1,2,85),null);
  assert.equal(run(0,0,75).options[0].recovery,2);
  const trial=attendancePlan([lecture(18,20),lab(6,10)],4,{Lecture:{miss:2},Lab:{attend:2,miss:1}},80);
  near(trial.rate,75*18/22+25*8/13);
  assert.equal(trial.eligible,false);
});
test('whole lab missed in a four-credit course, reversed tabs, unrecognized credits',()=>{
  const parts=[lab(0,10),lecture(40,40)];
  const plan=attendancePlan(parts,4);
  assert.equal(plan.rate,75);
  assert.equal(plan.eligible,true);
  assert.equal(plan.options[0].leaves,Infinity);
  assert.equal(plan.options[1].leaves,0);
  assert.equal(attendancePlan(parts,4,{Lab:{miss:10}}).rate,75);
  assert.equal(attendancePlan(parts,4,{Lecture:{miss:1}}).eligible,false);
  const third=attendancePlan(parts.reverse(),3);
  near(third.rate,200/3);
  assert.equal(third.eligible,false);
  assert.equal(third.options[0].recovery,null);
  assert.equal(third.options[1].recovery,4);
  assert.equal(shares(parts,2),null);
  assert.equal(attendancePlan([lab(5,7)],4),null);
  assert.equal(attendancePlan([lab(0,0),lecture(10,10)],4),null);
  assert.deepEqual(shares([{name:'Course'}],3),[1]);
});
test('weighted limits verified by direct substitution across both credit splits',()=>{
  for (const credits of [3,4]) for (let a=0;a<=19;a++) for (let b=0;b<=8;b++) {
    const parts=[lecture(a,19),lab(b,8)];
    const plan=attendancePlan(parts,credits);
    for(const [i,opt] of plan.options.entries()){
      const meets=(att,miss)=>{
        const l=i?19:19+att+miss, t=i?8+att+miss:8;
        return 4*((credits-1)*(a+(i?0:att))*t+(b+(i?att:0))*l)>=3*credits*l*t;
      };
      assert.equal(plan.eligible,meets(0,0));
      if(plan.eligible) {
        if(opt.leaves===Infinity) assert.ok(meets(0,100000));
        else assert.ok(meets(0,opt.leaves)&&!meets(0,opt.leaves+1));
      } else if(opt.recovery==null) assert.ok(!meets(100000,0));
      else assert.ok(meets(opt.recovery,0)&&!meets(opt.recovery-1,0));
    }
  }
});
test('calendar days in Pakistan, midnight, leap day, invalid and future dates',()=>{
  const now=new Date('2028-02-29T19:00:00Z');
  assert.equal(classAge('2028-03-01',now),0);
  assert.equal(classAge('2028-02-29',now),1);
  assert.equal(classAge('2028-02-24',now),6);
  assert.equal(classAge('2028-02-29',new Date(+now-1)),0);
  assert.equal(classAge('2028-02-30',now),null);
  assert.equal(classAge('2028-03-02',now),null);
});
test('marks distinguish zero, missing, relative, points and bonus',()=>{
  const a=marks(8,5,20);
  near(a.gap,15); near(a.relative,60); near(a.difference,3);
  assert.equal(marks(0,5,10).me,0);
  assert.equal(marks(null,5,10).gap,null);
  assert.equal(marks(9,0,10).relative,null);
  assert.equal(marks(10,5,0),null);
  assert.equal(marks(12,10,10).me,120);
});
const row=(mine,average,max)=>({mine,average,max,consistent:true});
const group=(weight,published,...rows)=>category({name:'Work',weight,published,rows});
test('pooled maxima, normalized coverage and weighted points',()=>{
  const a=group(30,75,row(10,10,10),row(20,10,30));
  const b=group(10,50,row(5,8,10));
  const c=component([a,b,group(60,0)]);
  near(c.coverage,40); near(c.me,68.75); near(c.peer,57.5);near(c.gap,11.25);
  near(c.earned,27.5); near(c.benchmark,23);
});
test('reject ambiguous zeros, bonus, absent or zero-max outcomes',()=>{
  for(const g of [
    group(20,0,row(0,0,5)),group(5,120,row(12,8,10)),group(30,0),
    group(20,0,row(0,null,10)),group(20,0,row(null,5,10)),group(20,0,row(0,0,0))
  ]) assert.equal(component([g]),null);
  assert.equal(component([group(100,0,row(0,0,10)),group(1,80,row(4,4,5))]),null);
});
test('subject comparison uses the same available weights on both sides',()=>{
  const l={name:'Lecture',score:component([group(100,80,row(8,7,10))])};
  const b={name:'Lab',score:component([group(100,40,row(4,6,10))])};
  near(subject([l,b],4).me,70);near(subject([b,l],4).gap,2.5);
  near(subject([b,l],3).gap,0);
  b.score=component([group(50,40,row(4,6,10))]);
  near(subject([l,b],4).coverage,87.5);
  near(subject([l,b],4).me,65/87.5*100);
  b.score=null;
  near(subject([l,b],3).me,80);
  near(subject([l,b],3).peer,70);
  assert.equal(subject([l,b],2),null);
  l.score=null;assert.equal(subject([l,b],3),null);
});

test('grade scenario holds the class baseline and coverage fixed',()=>{
  const work=group(40,50,row(5,6,10));
  const l={name:'Lecture',groups:[work],score:component([work])};
  const b={name:'Lab',score:component([group(100,40,row(4,6,10))])};
  const projected=scenario([l,b],4,l,work,80);
  near(projected.me,100*(.75*32+.25*40)/55);
  near(projected.gap,projected.me-60);
  assert.equal(scenario([l,b],4,l,work,101),null);
  near(work.pair.me,50);
});

test('paired marked work excludes ambiguous placeholders on both sides',()=>{
  const g=group(20,25,row(0,0,10),row(0,3,5),row(10,8,15),row(null,5,10));
  near(g.pair.me,50);
  near(g.pair.peer,55);
  near(g.coverage,10); near(g.weightedGap,-0.5);
  assert.equal(g.reconciled,false);
  near(group(15,100,row(5,0,5)).weightedGap,15);
  assert.equal(group(15,0,{...row(5,4,5),consistent:false}).pair,null);
});
test('credit weighting does not create a zero for a missing component',()=>{
  const l={name:'Lecture',score:component([group(40,80,row(8,6,10)),group(60,0,row(0,0,60))])};
  const b={name:'Lab',score:component([group(100,40,row(4,7,10))])};
  const x=subject([b,l],4);
  near(x.coverage,55); near(x.me,34/55*100);near(x.peer,35.5/55*100);
  near(x.gap,-1.5/55*100);
  l.score=null;
  near(subject([l,b],4).gap,-30);
});

test('partial categories reserve unmatched maximum marks and preserve the sign of the weighted gap',()=>{
  const quiz=group(40,10,row(4,9,10),row(0,0,30));
  const exam=group(60,80,row(8,6,10));
  assert.equal(quiz.reconciled,true);
  near(quiz.coverage,10);
  near(quiz.weightedGap,-5);
  const score=component([quiz,exam]);
  near(score.weightedGap,7);
  near(score.coverage,70);
  near(score.gap,10);
  const part={name:'Course',groups:[quiz,exam],score};
  const forecast=scenario([part],1,part,quiz,90);
  near(forecast.change,5/70*100);
  near(forecast.gap,12/70*100);
  assert.equal(group(40,10,row(4,9,10),row(0,0,null)).pair,null);
  assert.equal(group(40,30,row(4,9,10),row(0,0,30)).reconciled,false);
});

test('independent per-item sums match both combined splits, arbitrary tab order and incomplete labs',()=>{
  for (const credits of [3,4]) for (const pending of [0,1,3,7,20]) {
    const groups=[group(15,0,row(0,3.8,5),row(7,5.2,10),row(0,0,15)),
      group(35,0,row(27,19.25,40))];
    const tasks=group(55,0,row(8.25,6.5,10),row(5,0,7),
      ...Array.from({length:pending},()=>row(0,0,8)));
    const l={name:'Lecture',groups,score:component(groups)};
    const b={name:'Lab',groups:[tasks],score:component([tasks])};
    const lecturePoints=15*(-3.8+1.8)/30+35*(27-19.25)/40;
    const labPoints=55*(1.75+5)/(17+8*pending);
    const expected=(lecturePoints*(credits-1)+labPoints)/credits;
    const covered=((15/2+35)*(credits-1)+55*17/(17+8*pending))/credits;
    for(const parts of [[l,b],[b,l]]){
      const result=subject(parts,credits);
      near(result.weightedGap,expected);
      near(result.coverage,covered);
      near(result.gap,100*expected/covered);
    }
  }
});

test('semester combines credit-weighted points and comparable weight before normalizing',()=>{
  const a={term:'A',id:'1',credits:4,score:component([group(20,80,row(8,6,10))])};
  const b={term:'A',id:'2',credits:3,score:component([group(80,50,row(5,6,10))])};
  const c={term:'A',id:'3',credits:1,score:null};
  const s=QPA.semester([a,b,c]);
  near(s.coverage,40); near(s.me,57.5); near(s.peer,60); near(s.gap,-2.5);
  assert.deepEqual([s.above,s.below,s.count,s.total],[1,1,2,3]);
  for(const set of [[],[a,c],[a,a],[a,{...b,term:'B'}],[a,b,{...c,credits:null}]]){
    assert.equal(QPA.semester(set),null);
  }
});
