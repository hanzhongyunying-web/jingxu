/* Workspace appearance settings are local to this browser. */
const appearanceKey27='jingxu.appearance.v28';
let appearance27={theme:'light',compact:false};
try{
 const saved=JSON.parse(localStorage.getItem(appearanceKey27)||'{}');
 if(saved.theme==='dark')appearance27.theme='dark';
 appearance27.compact=saved.compact===true;
}catch{}

function themeDescription27(){return appearance27.theme==='dark'?'切换浅色模式':'切换深色模式'}
function themeIcon27(){return appearance27.theme==='dark'?'sun':'moon'}
function themeButton27(){
 return btn('theme-toggle','',themeIcon27(),'btn appearance-toggle27',
  'title="'+themeDescription27()+'" aria-label="'+themeDescription27()+'" aria-pressed="'+(appearance27.theme==='dark')+'"');
}
function navigationButton27(overlay=false){
 const name=overlay?'打开导航':appearance27.compact?'展开导航':'收起导航';
 const glyph=overlay?'menu':appearance27.compact?'panel-left-open':'panel-left-close';
 return btn(overlay?'menu':'nav-collapse','',glyph,'iconbtn '+(overlay?'nav-overlay27':'nav-collapse27'),
  'aria-label="'+name+'" title="'+name+'" aria-controls="sidebar" aria-expanded="'+(!overlay&&!appearance27.compact)+'"');
}
function demoBadge27(){
 if(!isDemoData27())return '';
 return '<span class="demo-badge27" title="姓名与经营记录均为虚构" aria-label="当前为模拟数据">模拟数据</span>';
}
function applyAppearance27(){
 const root=document.documentElement;
 root.dataset.theme=appearance27.theme;
 root.dataset.nav=appearance27.compact?'compact':'expanded';
}
function saveAppearance27(){
 try{localStorage.setItem(appearanceKey27,JSON.stringify(appearance27))}catch{}
 applyAppearance27();
}
function appearanceAction27(key,argument,element){
 if(key==='theme-toggle'){
  appearance27.theme=appearance27.theme==='dark'?'light':'dark';
  saveAppearance27();
  for(const button of $$('[data-action="theme-toggle"]')){
   button.innerHTML=icon(themeIcon27(),17);
   button.title=themeDescription27();button.setAttribute('aria-label',button.title);
   button.setAttribute('aria-pressed',String(appearance27.theme==='dark'));
  }
  return true;
 }
 if(key==='nav-collapse'){
  appearance27.compact=!appearance27.compact;
  saveAppearance27();
  for(const button of $$('[data-action="nav-collapse"]')){
   button.innerHTML=icon(appearance27.compact?'panel-left-open':'panel-left-close',17);
   button.title=appearance27.compact?'展开导航':'收起导航';
   button.setAttribute('aria-label',button.title);
   button.setAttribute('aria-expanded',String(!appearance27.compact));
  }
  return true;
 }
 if(key==='nav-close'){setMenu(false);return true}
 if(key==='group' && appearance27.compact && !isExecutive() && !matchMedia('(max-width:900px)').matches){
  appearance27.compact=false;saveAppearance27();topbar();
 }
 return false;
}

function sidebarTitles27(){
 for(const button of $$('.nav-item', $('#sidebar'))){
  const label=$('span',button)?.textContent||button.textContent.trim();
  if(label){button.title=label;button.setAttribute('aria-label',label)}
 }
}

const periodOptions27=[
 {id:'month',label:'本月',detail:'本月初至今天',icon:'calendar-days'},
 {id:'quarter',label:'本季度',detail:'本季度初至今天',icon:'calendar-range'},
 {id:'year',label:'今年',detail:'今年初至今天',icon:'calendar'},
 {id:'all',label:'全部日期',detail:'所有已录入记录',icon:'history'},
 {id:'custom',label:'自定义',detail:'选择起止日期',icon:'sliders-horizontal'}
];
function periodDetail27(option){
 if(['all','custom'].includes(option.id))return option.detail;
 const {start,end}=boardPeriodBounds(option.id);
 return start.replaceAll('-','.')+' – '+end.replaceAll('-','.');
}
function periodRow27(option,active){
 return '<button type="button" value="'+option.id+'" aria-pressed="'+active+'">'+
  '<span class="period-icon27">'+icon(option.icon,17)+'</span><span class="period-copy27"><b>'+option.label+
  '</b><small>'+h(periodDetail27(option))+'</small></span>'+ (active?icon('check',16):'')+'</button>';
}
function boardPeriodCards27(){
 const select=$('#fld-period');
 if(!select)return;
 const cards=document.createElement('div');
 cards.className='board-period-cards27';
 cards.setAttribute('role','group');
 cards.setAttribute('aria-label','选择统计期间');
 const paint=()=>{
  for(const card of $$('button',cards))card.setAttribute('aria-pressed',String(card.value===select.value));
 };
 cards.innerHTML=periodOptions27.map(item=>periodRow27(item,item.id===select.value)).join('');
 select.closest('.field').after(cards);
 select.closest('.field').hidden=true;
 cards.addEventListener('click',event=>{
  const card=event.target.closest('button');
  if(!card)return;
  select.value=card.value;
  paint();select.dispatchEvent(new Event('change',{bubbles:true}));
 });
}

applyAppearance27();

