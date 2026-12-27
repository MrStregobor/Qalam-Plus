// Only synthetic records. These fixtures reproduce competing fills and layout wrappers.
const {dashboard}=require('./dashboard.cjs');
const styles=`<style>
  .card.border,.md-card,.uk-modal-dialog,.md-card-toolbar,.uk-modal-footer,.uk-modal-header,
  .uk-datepicker,.uk-datepicker a,td a,.form-control,.cd-schedule-modal__body-bg {
    background:#fff!important;color:#112b4f!important
  }
  .uk-tab,.md-card-content,.card-body{padding:20px}.card-body{color:#212529}
  .uk-table{border-collapse:collapse}.uk-table th{background:#112b4f!important;color:#fff}
  .uk-table td{padding:12px}.uk-table thead{background:#455a64}
  .uk-modal[hidden]{display:none}.uk-modal{position:fixed;inset:0;background:#101011a1;z-index:99}
  .uk-modal-dialog{padding:18px;margin:20vh auto;width:min(90%,400px)}
  .uk-modal-footer{padding-top:16px}.uk-modal-footer button{padding:8px}
  .uk-accordion-title{background:#2196f3;color:white;padding:14px}
  .form-control{display:block;margin-bottom:12px;padding:8px;width:100%}
  .form-control:disabled{background:#e9ecef}
  .cd-schedule__event a{display:block;padding:12px;background:#f6b065}
  .cd-schedule__event .uk-text-small{color:white!important}
  .uk-badge-success{background:#7cb342}.uk-badge-danger{background:#e53935}
</style>`;
const table=`<div class="uk-overflow-container"><table class="uk-table table_check"><thead class="md-bg-blue-grey-700"><tr>
  <th>Reference</th><th>Term</th><th>Type</th><th>Status</th><th>Details</th>
</tr></thead><tbody>${['Spring','Autumn','Summer'].map((term,i)=>`<tr><td>Sample ${i+1}</td><td>${term}</td>
  <td>Student services</td><td><span class="uk-badge uk-badge-${i===0?'danger':'success'}">${i===0?'Pending':'Paid'}</span></td>
  <td><a href="#example">View</a></td></tr>`).join('')}</tbody></table></div>
  <div hidden class="uk-modal"><div class="uk-modal-dialog">
  <div class="uk-modal-header"><h3 class="uk-modal-title">Invoice details</h3></div>
  <p>Sample invoice</p><div class="uk-modal-footer"><button type="button" class="md-btn uk-modal-close">Close</button></div>
  </div></div>
  <script>for(const a of document.querySelectorAll('td a'))a.onclick=e=>{e.preventDefault();document.querySelector('.uk-modal').hidden=false};
  document.querySelector('.uk-modal-close').onclick=()=>document.querySelector('.uk-modal').hidden=true;</script>`;
const fields=`<label>Session<input class="form-control" readonly value="Sample"></label>
  <label>Category<select class="form-control" disabled><option>Other</option></select></label>
  <label>Notes<textarea class="form-control"></textarea></label>`;
const schedule=`<div class="cd-schedule"><div class="cd-schedule__timeline"><ul><li><span>09:00</span></li></ul></div>
  <div class="cd-schedule__events"><ul><li class="cd-schedule__group"><div class="cd-schedule__top-info"><span>Monday</span></div>
  <ul><li class="cd-schedule__event"><a href="#"><em class="cd-schedule__name uk-text-small">Design</em></a></li></ul></li></ul></div>
  <div class="cd-schedule-modal"><div class="cd-schedule-modal__body"><div class="cd-schedule-modal__body-bg">Details</div></div></div></div>`;
const samples={
  '/student/enrollment/tracker':['Enrollment tracker','<div class="container-fluid px-0"><div class="card border rounded text-center"><div class="card-body"><h5 class="text-muted">No current entries</h5></div></div></div>'],
  '/student/invoices':['Invoices',table],
  '/student/update/record':['Personal Information',fields,'nationality_form'],
  '/student/resume/builder/home':['Résumé builder','<div class="user_heading">Sample student</div><div class="md-card-toolbar">Profile</div>'],
  '/student/project':['Projects','<h3 class="uk-accordion-title uk-accordion-title-primary">Project details</h3>'],
  '/student/class/schedule':['Time Table',schedule],
  '/load/page':['Request information',fields,'inner-page'],
  '/load/rating':['Session feedback',fields,'inner-page'],
  '/fee/installments/form':['Application status',table],
  '/scholarship/refund/requests':['Requests',table],
  '/odoocms_security_refund/security_refund':['Security Refund','<div class="uk-form-row"><select><option>Sample</option></select></div>','page_content'],
};
function service(path) {
  if(!samples[path])return;
  const [title,html,id='page_content_inner']=samples[path];
  const tag=id==='nationality_form'?'form':'div';
  const content=id==='page_content'?`<form>${html}</form>`:html;
  const block=`<div class="md-card"><div class="md-card-content">${content}</div></div>`;
  return dashboard(styles+`<${tag} id="${id}"><h3 class="heading_b">${title}</h3>${block}</${tag}>`+
    (id==='nationality_form'?'<div><div class="md-card">Other information</div></div><div class="uk-datepicker uk-dropdown"><a href="#">Sample date</a></div>':''),title);
}
module.exports={service,samples};
