// Synthetic navigation and UIkit stand-ins, with conflicting colors like Qalam's.
const {dashboard}=require('./dashboard.cjs');
const links={info:'Announcement/News',outline:'Course Outline',material:'Course Material',
  assessment:'Assessments',submission:'Submission',gradebook:'Grade Book',attendance:'Attendance',
  gradepoints:'Grade Points',assessmentlist:'Assessment List'};
const css=`<style>
  .md-card{padding:0;background:white;box-shadow:0 0 4px grey}
  .md-card-content{padding:16px}.uk-tab{display:flex;flex-wrap:wrap;border-bottom:1px solid grey}
  .uk-tab a,.md-btn{display:inline-block;background:#152d50;color:white;padding:10px}
  .md-btn-success{background:green}.uk-tab-responsive,.table-child-row,#tabs_anim1>li:not(.uk-active){display:none}
  .table-child-row.expanded{display:table-row}
  .uk-badge{position:static;display:inline-block}.md-card-hover>.uk-badge{position:absolute;bottom:0;right:0}
  .md-card-hover{position:relative}.uk-progress{height:5px}.uk-progress-bar{height:100%}
  .md-bg-blue-500,th{background:#172e50!important;color:white!important}
  .md-color-white{color:white!important}h6{padding:10px;margin:0}
  .uk-text-nowrap,.uk-table-nowrap{white-space:nowrap}
  table{width:100%;text-align:left}th,td{padding:6px}.js-toggle-children-row{cursor:pointer}
  .md-card-list ul{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr));gap:10px}
</style>`;
const controls=`<script>
document.querySelectorAll('.uk-tab a').forEach((a,i)=>a.onclick=e=>{
  e.preventDefault();
  for(const list of document.querySelectorAll('.uk-tab,#tabs_anim1'))
    Array.from(list.children).forEach((item,j)=>item.classList.toggle('uk-active',i===j));
});
</script>`;
function wrap(html,kind,course){
  const title=course?links[kind]:kind==='attendance'?'Attendance':'Results';
  let inner=html.slice(html.indexOf('<div id="page_content_inner">'),html.indexOf('</html>'));
  if(course){
    const nav=Object.entries(links).map(([route,label])=>
      '<a class="md-btn md-btn-wave md-btn-aarsol'+(kind===route?' md-btn-success':'')+'" href="/student/course/'+route+'/'+course[0]+'">'+label+'</a>').join('');
    inner=inner.replace(/<h3>.*?<\/h3>/,'<h3 class="heading_b"><div>'+nav+'</div></h3>')
      .replace('<div class="md-card">','<div class="md-card"><div class="md-card-content">')
      .replaceAll('<table class="table_tree">','<div class="uk-overflow-container"><table class="uk-table uk-table-nowrap table_tree">')
      .replaceAll('<table class="uk-table">','<div class="md-card"><table class="uk-table uk-text-nowrap">')
      .replaceAll('</table>','</table></div>')
      .replace(/<tr>(<td>\d+<\/td><td>[^<]+<\/td><td>(Present|Absent))/g,(_,text,status)=>
        '<tr style="color: '+(status==='Present'?'green':'red')+'">'+text)
      .replace('<ul class="uk-tab"><li>','<ul class="uk-tab"><li class="uk-active">')+'</div>';
  }else{
    inner=inner.replace(/<h3>.*?<\/h3>/,'<h3 class="heading_b">'+title+'</h3><div class="md-card"><div class="md-card-content"><ul class="uk-tab"><li class="uk-active"><a href="#">Current</a></li><li><a href="#">Previous</a></li></ul>')
      .replace('<li hidden>','<li>').replace('<div class="hierarchical_show2">','<div class="hierarchical_show2 uk-grid"><div style="display:none"></div>')
      .replaceAll(/<h6>([^<]+)/g,'<h6 class="heading_c md-color-white md-bg-blue-500" style="height:63px"><span class="md-list-heading">$1</span>')
      .replaceAll(' · Class in progress',' <span class="uk-badge md-bg-green-800">Class in progress</span>')
      .replaceAll("undefined.0%", "87.0%")
      .replaceAll(/Attendance: (\d+).0%<\/span>/g,'Attendance: $1.0%</span><div class="uk-progress uk-progress-success"><div class="uk-progress-bar" style="width:$1%"></div></div>')
      +'</div></div>';
  }
  return dashboard(css+inner.replace('<ul id="tabs_anim1"><li>','<ul id="tabs_anim1" class="uk-switcher"><li class="uk-active">')+controls,title,course?.[1]);
}
module.exports={wrap};
