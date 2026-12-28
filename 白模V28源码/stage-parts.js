/* Each role gets its own labels and each physical subject has its own hotspots.
   They are descriptions of work, never records, readings, or conformity results. */
const roleSteps25={
 'sales-rep':['样品资料','检测需求','询盘与报价'],
 'order-coordinator':['铭牌与规格书','送样清单','交期核对'],
 'geo-operator':['内容选题','审核与分发','AI 提及监测'],
 'sales-lead':['询盘分配','报价审核','签约跟踪'],
 'engineer':['安规与 EMC','检测记录','报告与复测'],
 'equipment-keeper':['设备点检','校准记录','维修与报警'],
 'test-lead':['任务派工','工位负荷','报告复核'],
 'certifier':['资料核对','证书编号','登记归档'],
 'audit-lead':['报告复核','签发条件','到期监管'],
 'sample-keeper':['确认实收','领用追溯','留样与退回'],
 'quality-specialist':['资质版本','投诉处理','整改验证'],
 'quality-lead':['异常汇总','整改跟进','风险复核'],
 'finance-specialist':['核对应收','收付款','开票与核销'],
 'finance-lead':['签约与回款','项目成本','财务审批'],
 'admin-buyer':['采购申请','供应商与委外','到货入库'],
 'training-specialist':['入职档案','课程与题库','培训考核'],
 'new-hire':['学习路径','分级测验','模拟对练'],
 'admin-lead':['人员与组织','办公审批','培训进度'],
 'executive':['签约与回款','部门协作','经营风险']
};
function roleLabels25(role,kind){return roleSteps25[role.id]||LOGIN_SCENES[kind].layers}
function pointerLabel25(actor,dot,pair,pos){
 const a=actor.clientWidth,h=actor.clientHeight;
 if(!a||!h||!pos||!pair){dot.hidden=true;return}
 const x=clamp25(pos[0]*a,13,a-13),y=clamp25(pos[1]*h,13,h-13);
 const text=$('.focus-caption25',dot),line=$('path',dot);
 const title=pair.filter(Boolean).join(' · ');
 if(text.textContent!==title)text.textContent=title;
 dot.hidden=false;
 const tw=text.offsetWidth,th=text.offsetHeight;
 // Draw in actual CSS pixels so neither resizing nor a narrow phone can push text over login.
 const right=x<a*.5,sign=right?1:-1,below=y<th+(a<430?34:62);
 const tx=clamp25(x+sign*(a<430?25:48)-(right?0:tw),4,a-tw-4);
 const ty=clamp25(y+(below?1:-1)*(a<430?31:54)-th/2,3,h-th-3);
 const dy=ty+th/2-y,dx=(right?tx:tx+tw)-x,ex=sign*Math.min(14,Math.abs(dx)*.39);
 dot.style.left=x+'px';dot.style.top=y+'px';
 text.style.left=(tx-x)+'px';text.style.top=(ty-y)+'px';
 line.setAttribute('d','M0 0 L'+(dx-ex)+' '+dy+' H'+dx);
}
function fallbackPart25(actor,hit){
 const shape=actor.querySelector('[data-part="'+hit+'"]');
 if(!shape)return null;
 const r=shape.getBoundingClientRect(),p=actor.getBoundingClientRect();
 return [(r.x+r.width*.52-p.x)/p.width,(r.y+r.height*.33-p.y)/p.height];
}
function paperFallback25(role,labels){
 return '<div class="still-layers25">'+[2,1,0].map(i=>`<div class="still-layer25" data-part="${i}" style="--slot:${i}">${i===0?roleArt25(role):'<div class="still-page25">'+icon(['file-text','clipboard-check','folders'][i],32)+'<b>'+h(labels[i])+'</b><i></i><i></i><i></i></div>'}</div>`).join('')+'</div>';
}
