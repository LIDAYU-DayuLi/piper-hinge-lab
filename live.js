(() => {
  'use strict';
  const root=document.getElementById('hinge-progress');
  const train=document.getElementById('training'), evaluation=document.getElementById('hinge-eval');
  const note=document.getElementById('live-error'), updated=document.getElementById('live-time');
  const states={not_started:'未开始',running:'进行中',paused:'已暂停',completed:'已完成',failed:'已中断'};
  const fmt=(n)=>n.toLocaleString('zh-CN');
  const value=(n)=>String(Number(n.toPrecision(5)));
  const node=(name,text,cls)=>{
    const e=document.createElement(name);
    if(text!==undefined)e.textContent=text;
    if(cls)e.className=cls;
    return e;
  };
  const phase=(obj,title)=>{
    if(!Object.hasOwn(states,obj.state))throw Error('status');
    const e=node('span',states[obj.state]);
    e.dataset.state=obj.state;
    const f=document.createDocumentFragment();
    f.append(node('h3',title),e);
    return f;
  };
  const lossFigure=(samples)=>{
    const figure=node('figure');
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    const start=samples[0].step,end=samples.at(-1).step;
    let min=Infinity,max=-Infinity;
    for(const p of samples){min=Math.min(min,p.loss);max=Math.max(max,p.loss)}
    const y=(v)=>min===max?68:8+120*(max-v)/(max-min);
    const d=samples.map(({step,loss},i)=>(i?'L':'M')+(600*(step-start)/(end-start)).toFixed(2)+' '+y(loss).toFixed(2)).join(' ');
    svg.setAttribute('viewBox','0 0 600 136');
    svg.setAttribute('role','img');
    svg.setAttribute('aria-label',fmt(start)+' 至 '+fmt(end)+' 步，损失最小 '+value(min)+'，最大 '+value(max));
    const path=(cls,d)=>{
      const p=document.createElementNS(svg.namespaceURI,'path');
      p.setAttribute('class',cls);p.setAttribute('d',d);svg.append(p);
    };
    path('plot-rule','M0 8H600 M0 68H600 M0 128H600');
    path('plot-line',d);
    const ticks=node('div',undefined,'plot-axis');
    ticks.append(node('span',fmt(start)+' 步'),node('span',fmt(end)+' 步'));
    figure.append(node('figcaption','训练损失 · '+value(min)+' – '+value(max)),svg,ticks);
    return figure;
  };
  function showTraining(t) {
    const f=phase(t,'模型训练');
    if(t.state==='not_started')return f;
    const dl=node('dl');
    function stat(label,val){
      const d=node('div');d.append(node('dt',label),node('dd',val));dl.append(d);
    }
    stat('训练步数',fmt(t.step)+(t.total_steps?' / '+fmt(t.total_steps):''));
    if(t.loss?.length)stat('最近损失',value(t.loss.at(-1).loss));
    if(t.batch_size)stat('全局批量',fmt(t.batch_size));
    if(t.learning_rate!==undefined)stat('学习率',value(t.learning_rate));
    if(t.optimizer)stat('优化器',t.optimizer);
    f.append(dl);
    if(t.loss?.length>1)f.append(lossFigure(t.loss));
    return f;
  }
  function showEvaluation(e){
    const f=phase(e,'仿真评测');
    if(!e.checkpoints?.length)return f;
    const wrap=node('div',undefined,'live-table'),table=node('table'),thead=node('thead'),body=node('tbody');
    table.setAttribute('aria-label','各训练步的开合成功率及次数');
    const header=node('tr');
    for(const label of ['权重步数','打开','关上','合计']){
      const th=node('th',label);th.scope='col';header.append(th);
    }
    thead.append(header);
    function score(result) {
      if(!result)return node('td','—');
      const td=node('td',(100*result.success/result.total).toFixed(1)+'%');
      td.append(node('span',fmt(result.success)+' / '+fmt(result.total)));
      return td;
    }
    for(const row of [...e.checkpoints].reverse()){
      const tr=node('tr');
      const o=row.open,c=row.close;
      const sum=o&&c?{success:o.success+c.success,total:o.total+c.total}:null;
      tr.append(node('td',fmt(row.step)),score(o),score(c),score(sum));body.append(tr);
    }
    table.append(thead,body);wrap.append(table);f.append(wrap);
    return f;
  }
  let last='',busy=false;
  async function refresh(){
    if(busy||document.hidden)return;
    busy=true;
    const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),12000);
    try {
      const res=await fetch('data/live.json',{cache:'no-store',signal:controller.signal,credentials:'omit'});
      if(!res.ok)throw Error('unavailable');
      const payload=await res.text();
      if(payload!==last){
        const data=JSON.parse(payload);
        if(data.project!=='piper_hinge_20261221'||data.version!==1||data.task!=='hinge_open_close')throw Error('project');
        const t=showTraining(data.training),e=showEvaluation(data.evaluation);
        let stamp='';
        if(data.updated_at)stamp='更新于 '+new Intl.DateTimeFormat('zh-CN',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Shanghai',hour12:false}).format(new Date(data.updated_at))+'（北京时间）';
        train.replaceChildren(t); evaluation.replaceChildren(e);
        updated.dateTime=data.updated_at||''; updated.hidden=!stamp;updated.textContent=stamp;
        last=payload;
      }
      note.hidden=true;
    } catch {
      if(!last){
        for(const el of root.querySelectorAll('.live-phase>span'))el.textContent='暂时无法读取';
      }
      note.textContent=last?'本次更新失败，保留上次读取的结果。':'';
      note.hidden=!last;
    } finally {clearTimeout(timeout);busy=false}
  }
  refresh();
  setInterval(refresh,60000);
  document.addEventListener('visibilitychange',refresh);
})();
