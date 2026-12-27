// Invented labels, counts and scores. No portal exports or individual identifiers.
const courses = [
  [1,'Design Systems','DS-101',4],
  [2,'Applied Geometry','MA-203',3],
  [3,'Visual Culture','VC-110',2],
  [4,'Research Methods','RM-201',3],
];
const term = 'Spring 2030';
const code = c => c[2]+'-Spring-30-EX/B-1';
const url = (kind,i) => '/student/course/'+kind+'/'+i;
function shell(body) {
  return `<!doctype html><html lang="en"><meta charset="utf-8"><title>Sanitized course fixtures</title>
  <style>
    *{box-sizing:border-box}body{background:#eff3fa;color:#1c2d4b;font:14px system-ui;margin:0}
    #page_content_inner{max-width:1720px;padding:26px;margin:auto}
    .hierarchical_show2{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(255px,100%),1fr));gap:18px;align-items:start}
    .card,.md-card-hover{background:white;border-radius:6px;box-shadow:0 2px 6px #0b214213;position:relative;border:1px solid #dfe4ed}
    .card-header,h6{background:#112b4f;padding:12px 14px;color:white;font-weight:600;border-radius:6px 6px 0 0}
    .card-body,.md-card-content,.info{padding:12px 14px} .sub-heading{display:block;font-size:12px;margin-top:5px;font-weight:400}
    h6{font-size:15px;margin:0;background:#205da3}a{color:inherit;text-decoration:none}
    .uk-badge{position:absolute;bottom:0;right:0;padding:2px 8px;font-size:11px;background:#e7efff}
    .uk-text-small{font-size:12px}ul{padding:0;list-style:none}
    .card-body .uk-text-small span.uk-text-small{float:right}
    .card-text{margin-bottom:6px}.card-text .sub-heading{margin:0 0 5px}
    .md-card:not(.md-card-hover){padding:18px;background:white;border:1px solid #dfe4ed;border-radius:6px}
    .md-card:not(.md-card-hover) .uk-badge{position:static;display:inline-block}
    .js-toggle-children-row{cursor:pointer}
    .table-child-row.expanded{display:table-row}
    .uk-tab{display:flex;gap:20px}
    .md-card #tabs_anim1>li:not(:first-child),.table-child-row,.uk-tab-responsive{display:none}
    table{border-collapse:collapse;width:100%}th,td{text-align:left;padding:7px;border-bottom:1px solid #dde3ed}
    th{background:#152d50;color:#fff}
    @media(max-width:600px){#page_content_inner{padding:14px}}
  </style><div id="page_content_inner">${body}</div></html>`;
}
function index(kind, rows=courses) {
  const home = kind==='dashboard', att=kind==='attendance';
  const html=rows.map(c=>{
    const [i,name,short,credits]=c;
    const attendancePct=[83,80,80,87][i-1];
    if(home)return `<div><a href="${url('info',i)}"><div class="card"><div class="card-header">${name}</div>
      <div class="card-body"><div class="card-text"><span class="sub-heading">${short}</span>
      <b class="uk-text-small">Credits :</b> <span class="md-list-heading">${credits}.0</span> · Active Class</div>
      <div class="uk-text-small">Attendance: <span>${attendancePct}.0</span>%<span class="uk-text-small">${term}</span></div></div></div></a></div>`;
    return `<div><div class="md-card md-card-hover" ${att?'':'style="height:122px"'}><div class="uk-badge">${term}</div>
      <a href="${url(att?'attendance':'gradebook',i)}"><h6>${name}<span class="sub-heading">${att?code(c):short}</span></h6></a>
      ${att?'<div class="md-card-content"><span class="uk-text-small">Attendance: '+attendancePct+'.0%</span></div>':
        '<div class="info"><b class="uk-text-small">Credit Hours :</b> <span class="md-list-heading">'+credits+'.0</span> · Class in progress</div>'}</div></div>`;
  }).join('');
  const grid='<div class="hierarchical_show2">'+html+'</div>';
  return shell('<h3>'+(home?'Classes, Grades and Attendance':att?'Attendance':'Results')+'</h3>'+
    (home?grid:'<ul id="tabs_anim1"><li>'+grid+'</li><li hidden>Previous courses</li></ul>'));
}
function attendance(c,name,boundary) {
  const t=name==='Lab'?10:20;
  const a=(boundary?[20,0]:c[0]===1?[18,6]:c[0]===2?[15,9]:[16,10])[name==='Lab'?1:0];
  const rows=[['Course',c[1]],['Course Code',code(c)+(c[0]===3?'':'-'+name)],['Number of classes Conducted',t],
    ['Number of classes Attended',a],['Academic Term',term],['Attendance Percentage',100*a/t]];
  return '<div class="md-card-list"><ul>'+rows.map(([k,v])=>'<li><b>'+k+' :</b><span>'+v+'</span></li>').join('')+
    '</ul></div><table class="uk-table"><thead><tr><th>Sr. no</th><th>Date</th><th>Status</th><th>Fine</th></tr></thead><tbody>'+
    Array.from({length:t},(_,i)=>'<tr><td>'+(i+1)+'</td><td>2030-05-'+String(1+Math.floor(i/2)).padStart(2,'0')+'</td><td>'+(i<a?'Present':'Absent')+'</td><td></td></tr>').join('')+'</tbody></table>';
}
function grades(c,name) {
  const group=(title,w,score,mine,average)=>`<tr class="table-parent-row"><td><a class="js-toggle-children-row">${title} <div class="uk-badge">${w}.0 %</div></a></td><td>${score}</td></tr>
    <tr class="table-child-row"><th>Assessment</th><th>Max Mark</th><th>Obtained Marks</th><th>Class Average</th><th>Percentage</th></tr>
    <tr class="table-child-row"><td>${title} 1</td><td>10.0</td><td>${mine}</td><td>${average}</td><td>${mine*10}</td></tr>`;
  const lab=name==='Lab';
  const more = c[0]===1 ? group('Assignments',20,90,9,7)+group('Mid Term',20,50,5,7)+
    group('Final Term',20,70,7,7) : group('Project',60,c[0]===3?0:70,c[0]===3?0:7,c[0]===3?0:7);
  return '<table class="table_tree"><thead><tr><th>Assessment Type</th><th>Obtained Percentage</th></tr></thead><tbody>'+
    (c[0]===4 && lab?'':group('Quiz',40,lab?40:80,lab?4:8,c[0]===2?9:6)+
    more)+'</tbody></table>';
}
function detail(kind,c,boundary=false) {
  const att=kind==='attendance';
  const parts=c[0]===3?['Lecture']:c[0]===1?['Lab','Lecture']:['Lecture','Lab'];
  const controls = att ? '' : `<script>
    document.addEventListener('click', e=>{
      const toggle=e.target.closest('.js-toggle-children-row');
      if(!toggle)return;
      let r=toggle.closest('tr').nextElementSibling;
      while(r?.classList.contains('table-child-row')){
        r.classList.toggle('expanded');r=r.nextElementSibling;
      }
    });
  </script>`;
  return shell(controls+'<h3><a href="'+url(kind,c[0])+'">'+(att?'Attendance':'Grade Book')+'</a></h3>'+
    '<div class="md-card"><ul class="uk-tab">'+parts.map(n=>'<li><a>'+(att?n:c[1]+' ('+code(c)+(c[0]===3?'':'-'+n)+')')+'</a></li>').join('')+
    '<li class="uk-tab-responsive"><a>Mobile</a></li></ul><ul id="tabs_anim1">'+parts.map(n=>'<li>'+(att?attendance(c,n,boundary):grades(c,n))+'</li>').join('')+'</ul></div>');
}
module.exports={index,detail,courses};
