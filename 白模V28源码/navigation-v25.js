/* Preserve the exact source of a drill-down, including after a top-level page is repainted. */
function returnSource25(){
 const frame=drawerFrames.get(history.state?.fromLayer);
 return frame&&frame.scope===drawerScope()?frame:null;
}
function restoreTrigger25(node){
 if(node?.isConnected&&node.getClientRects().length)return node;
 const action=node?.closest?.('[data-action]')?.dataset.action;
 if(!action)return null;
 return $$('[data-action="'+CSS.escape(action)+'"]').find(el=>el.getClientRects().length&&!el.disabled&&!el.closest('#dialog'))||null;
}
function goBackFromPage25(e){
 if(e.key!=='Escape'||e.defaultPrevented||!inWorkspace()||scenarioContext()||document.fullscreenElement||$('#dialog').open)return;
 if(e.target.closest('input,textarea,select,[contenteditable=true],[role=combobox]')||!returnSource25())return;
 if(document.body.classList.contains('menu-open'))return;
 e.preventDefault();history.back();
}
function reaffirm25(el){
 if(!el||!motionFull25()||!el.animate||!el.isConnected||el.tagName==='BODY'||el.closest('[inert]'))return;
 el.animate([{boxShadow:'0 0 0 1px #08795c40'},{boxShadow:'0 0 0 5px #08795c1a',offset:.45},{boxShadow:'0 0 0 8px #08795c00'}],{duration:390,easing:'cubic-bezier(.17,.78,.27,1)'});
}
function linkDrawer25(dialog,focus,frame){
 if(!motionFull25()||!focus?.getClientRects?.().length||!inWorkspace()||focus===document.body||!focus.closest('button,[role=button],a,input'))return;
 const t=currentTier()?.id;
 if(!['b','c'].includes(t))return;
 const chip=$('.drawer-head .tileicon',dialog);
 if(!chip)return;
 const p=focus.getBoundingClientRect(),q=chip.getBoundingClientRect();
 if(q.width<2||p.width<2)return;
 // Use the stable layout box even while the sheet is moving into the viewport.
 const x=p.left+p.width*.5-dialog.offsetLeft-chip.offsetLeft-chip.offsetWidth*.5;
 const y=p.top+p.height*.5-dialog.offsetTop-chip.offsetTop-chip.offsetHeight*.5;
 const range=v=>Math.sign(v)*Math.min(Math.abs(v),t==='c'?46:23);
 const detail=['detail','board-contact','board-record','object-layer25','board-department-sheet','board-directory','search','alerts','assistant'].includes(frame.view);
 if(detail){
  chip.animate([{translate:range(x)+'px '+range(y)+'px',opacity:0,scale:'.79'}, {translate:'0 -1.5px',scale:'1.03',opacity:1,offset:.84},{translate:'0 0',scale:'1',opacity:1}],{duration:t==='c'?310:245,delay:35,fill:'backwards',easing:'cubic-bezier(.19,.74,.24,1)'});
 }
}

