// Hand-built structural stand-in. Names, terms, values, navigation targets and artwork are synthetic.
const {index,courses}=require('./academic.cjs');
const roster=[...courses,[5,'Creative Computing','CC-301',3],[6,'Spatial Modelling','SM-302',4]];
const paths={
  menu:'M3 5h18M3 12h18M3 19h18', grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  person:'M12 3a4 4 0 1 0 .01 0M4 21v-2a8 6 0 0 1 16 0v2', work:'M3 7h18v14H3zM8 7V3h8v4M3 13h18M12 12v3',
  tick:'M3 12l3 3 6-6M3 6h8M3 20h16M16 6h5M16 12h5',
  results:'M3 3h18v18H3zM8 16v-4M12 16V7M16 16v-6',
  bell:'M4 17h16l-2-4V9a6 6 0 0 0-12 0v4l-2 4ZM10 21h4',
  chat:'M3 4h18v13H8l-5 4zM7 9h10M7 13h6',
  notes:'M5 3h14v18H5zM9 8h6M9 12h6M9 16h4',
  date:'M3 5h18v16H3zM3 10h18M8 3v4M16 3v4',
  home:'M3 11 12 3l9 8v10H3zM10 21v-7h4v7',
  expand:'M3 8V3h5M16 3h5v5M3 16v5h5M16 21h5v-5',
  crest:'M12 2 3 5v8q1 5 9 9 8-4 9-9V5zM7 9l5 2 5-2v6l-5 2-5-2zM12 11v6'
};
const icon=name=>`<svg width="20" height="20" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" fill="none" aria-hidden="true"><path d="${paths[name]}"/></svg>`;
const avatar='<div class="thumbnail"><img alt="Sample avatar" src="data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80"><defs><linearGradient id="g" x2="1" y2="1"><stop stop-color="#9373ed"/><stop offset="1" stop-color="#209bb0"/></linearGradient></defs><rect width="80" height="80" fill="url(#g)"/><text x="40" y="51" font-family="sans-serif" font-size="32" text-anchor="middle" fill="white">AS</text></svg>')+'"></div>';
const menu=['Dashboard','Profile','Personal Information','Attendance','Results & Exams','Notifications','Enrollments','Feedback','Requests','Time Table','Student Advisory','Mess Invoices','Invoices'];
const icons=['grid','person','work','tick','results','bell','work','chat','notes','date','chat','work','work'];
function dashboard(content, title="Dashboard", parent=""){
  const css=`<style>
  *{box-sizing:border-box} body{margin:0;padding-top:88px;font:14px system-ui;color:#233451;background:#fff}
  a{text-decoration:none;color:inherit}ul{list-style:none;margin:0;padding:0}
  #header_main,#top_bar,#sidebar_main{position:fixed;background:white;z-index:10}
  #header_main{top:0;left:0;right:0;height:48px;color:white;background:#104e7c;z-index:20}
  .uk-navbar,.uk-navbar a,.uk-navbar-flip,.user_actions,#breadcrumbs,#breadcrumbs li{display:flex;align-items:center}
  .uk-navbar{height:48px;padding:0 22px;gap:20px}.uk-navbar a{height:40px;justify-content:center}
  .portal_student_logo{font-size:14px;gap:7px;font-weight:700}
  .portal_student_logo svg{width:29px;height:29px}.uk-navbar-flip{margin-left:auto}.user_actions{gap:24px}
  .thumbnail img{border-radius:50%;display:block;width:36px;height:36px}
  .uk-dropdown{display:none;position:absolute;top:47px;right:15px;background:white;padding:16px;color:#172f55}
  .uk-dropdown.open{display:block}
  #sidebar_main{top:48px;left:-240px;width:240px;bottom:0;overflow:auto;scrollbar-width:none}
  .sidebar_main_active #sidebar_main{left:0}.sidebar_main_header{text-align:center;padding:18px}
  .sidebar_main_header img{width:60px;height:60px;margin:0 auto 10px}
  .submenu_trigger>a:after{content:'›';position:absolute;right:15px;font-size:20px;line-height:1}
  .menu_section a{display:block;position:relative;padding:10px}.menu_section li ul{display:none}.menu_section li.open ul{display:block}
  #top_bar{top:48px;left:0;right:0;height:40px;padding:0 25px;z-index:8}
  #top_bar #breadcrumbs,#top_bar #breadcrumbs li:first-child a{background:#fff!important}
  #top_bar #breadcrumbs li a .material-icons{color:#112b4f!important;display:flex}
  #breadcrumbs{height:40px;gap:12px}#breadcrumbs svg{height:16px}#breadcrumbs li+li:before{content:'›';margin-right:13px;font-size:19px}
  @media(min-width:960px){.sidebar_main_active #top_bar{left:240px}.sidebar_main_active #page_content{margin-left:240px}}
  @media(max-width:700px){.portal_student_logo{font-size:0}.uk-navbar{padding:0 12px;gap:12px}.user_actions{gap:14px}}
  .md-card,.card{background:white}.hierarchical_show2{display:flex;flex-wrap:wrap}.hierarchical_show2>div{width:25%}
  .sub-heading{display:block}.card-header{background:#142445;color:white}.md-color-blue-grey-600{color:#556677!important}
  h6{font-size:14px}.d-flex{display:flex;flex-direction:column}.uk-badge{font-size:11px;color:white;background:#009688}
  </style>`;
  const header=`<header id="header_main" class="portal_student_background"><div class="header_main_content"><nav class="uk-navbar">
    <a id="sidebar_main_toggle" aria-label="Menu" href="#">${icon('menu')}</a>
    <div id="menu_top_dropdown"><div class="uk-button-dropdown"><a class="top_menu_toggle" href="#" aria-label="Apps">${icon('grid')}</a><div class="uk-dropdown"><a href="/student/attendance">Attendance</a></div></div></div>
    <a class="portal_student_logo" href="/student/dashboard">${icon('crest')}NUST Campus Management System</a>
    <div class="uk-navbar-flip"><ul class="uk-navbar-nav user_actions"><li><a id="full_screen_toggle" href="#" aria-label="Fullscreen">${icon('expand')}</a></li><li><a class="user_action_icon" href="#" aria-label="Notifications">${icon('bell')}</a></li><li><a href="#" class="user_heading_avatar" aria-label="Account">${avatar}</a><div class="uk-dropdown"><a href="#profile">Profile</a></div></li></ul></div>
    </nav></div></header>`;
  const side=`<aside id="sidebar_main"><div class="scroll-wrapper scrollbar-inner"><div class="scrollbar-inner scroll-content"><div class="sidebar_main_header uk-text-center"><div class="user_heading_avatar">${avatar}<div class="uk-text-bold uk-text-center">Avery Shah</div></div></div><div class="menu_section"><ul>${menu.map((name,i)=>{
    const sub=[6,7,8,10].includes(i);
    return '<li class="'+(!i?'current_section':sub?'submenu_trigger':'')+'"><a style="border-bottom:1px solid grey" href="'+({0:'/student/dashboard',3:'/student/attendance',4:'/student/results/'}[i]||'#')+'"><span class="menu_icon">'+icon(icons[i])+'</span><span class="menu_title">'+name+'</span></a>'+(sub?'<ul><li><a href="#details">Details</a></li></ul>':'')+'</li>'
  }).join('')}</ul></div></div></div></aside>`;
  const profile=`<div class="uk-grid hierarchical_show2" id="hierarchical_show2">
    <div style="display:none"></div>
    <div class="uk-width-large-3-10 uk-row-first"><div class="user_heading_dash"><div class="user_heading_avatar">${avatar}</div><div class="user_heading_content"><h2 class="heading_b" style="color:black"><span class="uk-text-truncate">Avery Shah</span><span class="sub-heading" style="color:grey">School of Design</span><span class="sub-heading">Student · Sample profile</span></h2></div><div><span class="uk-badge">BS Design</span><span class="uk-badge">Semester 4</span><span class="uk-badge">Section A</span></div></div></div>
    <div><div class="user_heading_content">Academic<br><span>CGPA</span> <span>3.62</span><br></div></div>
    <div><div class="user_heading_content"><div>Earned Cr : 56</div><div>Total Cr : 132</div><div>Left Cr : 76</div></div></div>
    <div><div class="user_heading_content d-flex"><strong>Classes</strong><div><span>Lecture</span><span>12 Hrs</span></div><div><span>Lab</span><span>4 Hrs</span></div><div><span>Studio</span><span>3 Hrs</span></div><div><span>Total</span><span>19 Hrs</span></div></div></div>
    <div><div class="user_heading_content d-flex"><strong>Enrollment Status</strong><span class="md-color-green-700">Active</span></div></div>
    <div><div class="user_heading_content d-flex"><div class="alert alert-warning my-3"><strong>Total Due Amount:</strong><span>0.00</span></div></div></div>
    </div>`;
  const extraRates=['87.0','85.0'];
  const grid=index('dashboard',roster).split('<div class="hierarchical_show2">')[1].split('</div></div></html>')[0]
    .replace(/undefined\.0/g,()=>extraRates.shift())
    .replaceAll('<div class="card">','<div class="card text-dark bg-light mb-1" style="max-width:22rem">')
    .replace(/<div class="card-header">([^<]+)<\/div>\s*<div class="card-body">/g,(_,name)=>'<div class="card-header bg-primary" style="background-color:#112B4F !important;color:white"><span>'+name+'</span></div><div class="card-body"><h6 class="card-title">'+['A. Kim','L. Chen','J. Brooks','S. Raza','N. Khan','M. Lee'][roster.findIndex(c=>c[1]===name)]+'</h6>')
    .replaceAll(' · Active Class','<span class="md-color-blue-grey-600">Active Class</span>')
    .replaceAll('%<span','%<span class="uk-progress uk-progress-mini uk-progress-success uk-margin-remove"></span><span');
  return `<!doctype html><html><meta charset="utf-8"><title>Dashboard · Synthetic preview</title>${css}
  <body class="sidebar_main_swipe header_full top_bar_active">${header}${side}
  <div id="page_content"><div id="top_bar"><ul id="breadcrumbs"><li><a href="/student/dashboard"><i class="material-icons">${icon('home')}</i></a></li><li><a href="/student/dashboard">${parent || title}</a></li>${parent ? '<li><a href="#">'+title+'</a></li>' : ''}</ul></div>
  ${content || `<div id="page_content_inner" style="padding:15px 4px 100px"><div class="md-card"><div class="md-card-content"><h3 class="heading_a uk-tab">Academics</h3>${profile}
  <h3 class="heading_a uk-tab">Classes, Grades and Attendance</h3><div class="uk-grid hierarchical_show2" id="hierarchical_show2">${grid}</div>
  <h3 class="heading_a uk-tab">News and Announcements</h3><span></span><div class="uk-slidenav-position"><div class="uk-slider-container"><ul class="uk-slider"></ul></div></div>
  </div></div></div>`}</div>
  <script>
  document.querySelector('#sidebar_main_toggle').onclick=e=>{e.preventDefault();document.body.classList.toggle('sidebar_main_active')};
  document.querySelectorAll('.submenu_trigger>a').forEach(a=>a.onclick=e=>{e.preventDefault();a.parentElement.classList.toggle('open')});
  document.querySelector('.user_actions .user_heading_avatar').onclick=e=>{e.preventDefault();e.currentTarget.nextElementSibling.classList.toggle('open')};
  </script></body></html>`;
}
module.exports={dashboard,roster};
