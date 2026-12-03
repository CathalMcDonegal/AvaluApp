(() => {
  const STORE_KEY='avaluapp-data-v1';
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[c]));
  const read=()=>{try{return JSON.parse(localStorage.getItem(STORE_KEY)||'{}')}catch{return {}}};
  const label=v=>({AE:'Assoliment excel·lent',AN:'Assoliment notable',AS:'Assoliment satisfactori',NA:'No assoliment'}[String(v||'').toUpperCase()]||'');
  const norm=v=>String(v||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\s+/g,' ').trim();
  const safe=v=>String(v||'alumne').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-zA-Z0-9_-]+/g,'_');
  function find(){
    const data=read(), title=document.querySelector('.student-head h1')?.textContent?.trim()||'';
    const target=norm(title);
    for(const c of data.courses||[]) for(const g of c.groups||[]) for(const s of g.students||[]){
      const name=norm(`${s.firstName||''} ${s.lastName||''}`);
      if(name===target || (target && name.includes(target)) || (target.includes(name)&&name)) return {c,g,s};
    }
    return null;
  }
  function rows(c,s,term){
    const rubric=c?.rubric?.[term];
    const items=rubric?.items||[];
    const vals=s.assessments?.[term]||{};
    return items.map(i=>{const value=String(vals[i.id]?.value||'').toUpperCase();const entries=Object.entries(i.descriptors||{});const descriptor=String(i.descriptors?.[value]??entries.find(([key])=>key.toUpperCase()===value)?.[1]??'').trim();return {category:i.category||'',name:i.name||'',value,descriptor}}).filter(x=>x.value);
  }
  function addButton(){
    if(document.querySelector('#enhanced-word')) return;
    const host=document.querySelector('.student-profile-summary')||document.querySelector('.assessment');
    if(!host)return;
    const b=document.createElement('button');
    b.type='button';b.id='enhanced-word';b.className='primary enhanced-word';b.textContent='📄 Generar informe Word complet';
    b.addEventListener('click',generate);
    host.appendChild(b);
  }
  async function generate(){
    const found=find();
    if(!found){alert('No he pogut identificar l’alumne actual.');return}
    if(!window.docx){alert('No s’ha pogut carregar el generador Word.');return}
    const {Document,Packer,Paragraph,TextRun,Table,TableRow,TableCell,WidthType,AlignmentType,BorderStyle}=window.docx;
    const {c,g,s}=found;
    const name=`${s.firstName||''} ${s.lastName||''}`.trim();
    const cell=(text,bold=false)=>new TableCell({children:[new Paragraph({children:[new TextRun({text:String(text||'—'),bold,size:19})]})]});
    const heading=(text)=>new Paragraph({spacing:{before:220,after:100},children:[new TextRun({text,bold:true,size:25})]});
    const p=(text,bold=false)=>new Paragraph({spacing:{after:80},children:[new TextRun({text:String(text||'—'),bold,size:20})]});
    const section=[];
    section.push(new Paragraph({alignment:AlignmentType.CENTER,spacing:{after:60},children:[new TextRun({text:'AvaluApp',bold:true,size:38})]}));
    section.push(new Paragraph({alignment:AlignmentType.CENTER,spacing:{after:220},children:[new TextRun({text:'INFORME D’AVALUACIÓ',bold:true,size:27})]}));
    section.push(p(`Alumne: ${name}`,true));
    section.push(p(`Curs: ${c.name||'—'}    Classe: ${g.name||'—'}`));
    section.push(p(`Curs acadèmic: ${c.year||'—'}`));
    section.push(heading('Resum de l’avaluació'));
    const f1=s.finalGrades?.[1]||'—',f2=s.finalGrades?.[2]||'—',f3=s.finalGrades?.[3]||'—';
    section.push(p(`1a Avaluació: ${label(f1)||'—'}`));
    section.push(p(`2a Avaluació: ${label(f2)||'—'}`));
    section.push(p(`3a Avaluació: ${label(f3)||'—'}`));
    section.push(p(`AA/PI 1a: ${s.aaPi?.[1]||'—'}    AA/PI 2a: ${s.aaPi?.[2]||'—'}    AA/PI 3a: ${s.aaPi?.[3]||'—'}`));
    for(const term of [1,2,3]){
      const rr=rows(c,s,term);
      section.push(heading(`${term===1?'1a':term===2?'2a':'3a'} Avaluació`));
      if(rr.length){
        const categories=[...new Set(rr.map(x=>String(x.category||'').trim()||'Altres'))];
        categories.forEach(category=>{
          section.push(heading(category));
          rr.filter(x=>(String(x.category||'').trim()||'Altres')===category).forEach(x=>{
            section.push(new Paragraph({spacing:{before:120,after:50},children:[new TextRun({text:String(x.name||''),bold:true,size:22})]}));
            section.push(new Paragraph({spacing:{after:100},children:[new TextRun({text:x.descriptor||'Descripció pendent de configurar per a aquest nivell.',size:20})]}));
          });
        });
      }else section.push(p('No hi ha dades de gradació registrades.'));
      section.push(heading('Observacions'));
      section.push(p(s.observations?.[term]||'Sense observacions.'));
    }
    section.push(heading('Evolució'));
    section.push(p([f1,f2,f3].filter(x=>x!=='—').length>=2?[f1,f2,f3].filter(x=>x!=='—').map(x=>label(x)||x).join(' → '):'Encara no hi ha prou dades per mostrar l’evolució.'));
    section.push(new Paragraph({spacing:{before:350},children:[new TextRun({text:'Informe generat amb AvaluApp',italics:true,size:17})]}));
    const doc=new Document({sections:[{properties:{page:{margin:{top:900,right:800,bottom:900,left:800}}},children:section}]});
    const blob=await Packer.toBlob(doc);
    const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=`AvaluApp_Informe_${safe(name)}.docx`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1200);
  }
  const observe=()=>{addButton();};
  new MutationObserver(observe).observe(document.body,{childList:true,subtree:true});
  window.addEventListener('DOMContentLoaded',observe);
})();
