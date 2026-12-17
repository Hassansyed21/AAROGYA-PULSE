import { useCallback, useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import AdvancedTools from "./AdvancedTools";
import { Activity, AlertCircle, ArrowUpRight, Bell, CalendarDays, Check, ChevronRight, ClipboardList, HeartPulse, Languages, Plus, Search, ShieldCheck, Users, X } from "lucide-react";

type Flag = {code:string;severity:"review"|"urgent";title:string;explanation:string};
type Patient = {id:string;patient_code:string;full_name:string;age:number;sex:string;phone:string|null;preferred_language:string;village_or_area:string|null;flags:Flag[];openTasks:number;latestObservation?:{kind:string;value:number;unit:string;observed_at:string}|null};
type Task = {id:string;patient_id:string;patient_code:string;full_name:string;title:string;due_date:string;status:string;priority:string;notes?:string|null};
type Summary = {patients:number;openTasks:number;overdue:number;reviewCount:number};
const api = async <T,>(path:string, init?:RequestInit):Promise<T> => {
  const res = await fetch(path,{...init,headers:{"content-type":"application/json",...(init?.headers ?? {})}});
  if (!res.ok) { const data = await res.json().catch(()=>({})); throw new Error(data.error ?? "Request failed"); }
  return res.json() as Promise<T>;
};
const fmtDate = (value:string) => new Date(value+"T00:00:00").toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric"});
const greeting = () => { const h = new Date().getHours(); return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening"; };
const initials = (name:string) => name.split(" ").map(x=>x[0]).slice(0,2).join("").toUpperCase();

export default function App() {
  const [patients,setPatients] = useState<Patient[]>([]);
  const [tasks,setTasks] = useState<Task[]>([]);
  const [summary,setSummary] = useState<Summary>({patients:0,openTasks:0,overdue:0,reviewCount:0});
  const [query,setQuery] = useState("");
  const [selected,setSelected] = useState<Patient|null>(null);
  const [detail,setDetail] = useState<any>(null);
  const [modal,setModal] = useState<"patient"|"task"|null>(null);
  const [loading,setLoading] = useState(true);
  const [error,setError] = useState("");
  const [notice,setNotice] = useState("");
  const [form,setForm] = useState({full_name:"",age:"",sex:"Female",phone:"",preferred_language:"Kannada",village_or_area:""});
  const [taskForm,setTaskForm] = useState({patient_id:"",title:"Clinical follow-up",due_date:new Date(Date.now()+7*86400000).toISOString().slice(0,10),priority:"routine",notes:""});
  const [obsForm,setObsForm] = useState({kind:"systolic_bp",value:"",observed_at:new Date().toISOString().slice(0,10)});
  const [fhirPreview,setFhirPreview] = useState("");
  const [demo,setDemo] = useState(false);
  useEffect(()=>{void api<{demo:boolean}>("/api/me").then(m=>setDemo(Boolean(m.demo))).catch(()=>setDemo(false));},[]);

  const refresh = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const [p,t,s] = await Promise.all([api<Patient[]>("/api/patients"),api<Task[]>("/api/tasks"),api<Summary>("/api/summary")]);
      setPatients(p); setTasks(t); setSummary(s);
    } catch(e) { setError(e instanceof Error ? e.message : "Unable to load dashboard"); }
    finally { setLoading(false); }
  },[]);
  useEffect(()=>{void refresh();},[refresh]);
  useEffect(()=>{if(!notice)return;const t=setTimeout(()=>setNotice(""),3500);return()=>clearTimeout(t);},[notice]);
  const filtered = useMemo(()=>patients.filter(p=>(p.full_name+" "+p.patient_code+" "+(p.phone??"")).toLowerCase().includes(query.toLowerCase())),[patients,query]);
  const priorityPatients = useMemo(()=>[...patients].filter(p=>p.flags.length||p.openTasks>0).sort((a,b)=>Number(b.flags.some(f=>f.severity==="urgent"))-Number(a.flags.some(f=>f.severity==="urgent"))||b.flags.length-a.flags.length||b.openTasks-a.openTasks),[patients]);

  const openPatient = async (p:Patient) => {
    setSelected(p); setDetail(null);
    try { setDetail(await api<any>("/api/patients/"+p.id)); } catch(e) { setError(e instanceof Error?e.message:"Unable to load patient"); }
  };
  const createPatient = async (e:FormEvent) => {
    e.preventDefault();
    try {
      await api("/api/patients",{method:"POST",body:JSON.stringify({...form,age:Number(form.age)})});
      setModal(null);setForm({full_name:"",age:"",sex:"Female",phone:"",preferred_language:"Kannada",village_or_area:""});
      setNotice("Patient registered successfully.");await refresh();
    } catch(e) {setError(e instanceof Error?e.message:"Could not register patient");}
  };
  const addObservation = async (e:FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    const units: Record<string,string> = {systolic_bp:"mmHg",diastolic_bp:"mmHg",fasting_glucose:"mg/dL",hba1c:"%",bmi:"kg/m²"};
    try {
      await api("/api/patients/"+selected.id+"/observations",{method:"POST",body:JSON.stringify({...obsForm,value:Number(obsForm.value),unit:units[obsForm.kind],source:"manual"})});
      setObsForm(v=>({...v,value:""}));
      setNotice("Observation saved for clinician verification.");
      await refresh();
      await openPatient(selected);
    } catch(e) {
      setError(e instanceof Error?e.message:"Could not save observation");
    }
  };
  const createTask = async (e:FormEvent) => {
    e.preventDefault();
    try {
      await api("/api/tasks",{method:"POST",body:JSON.stringify(taskForm)});
      setModal(null);setNotice("Follow-up task created.");await refresh();
    } catch(e) {setError(e instanceof Error?e.message:"Could not create task");}
  };
  const previewFhir = async () => { if(!selected)return; try { const data=await api<any>("/api/abdm/fhir/patient/"+selected.id); setFhirPreview(JSON.stringify(data,null,2)); } catch(e) { setError(e instanceof Error?e.message:"FHIR preview failed"); } };
  const completeTask = async (id:string) => {
    try {await api("/api/tasks/"+id+"/complete",{method:"POST"});setNotice("Follow-up marked complete.");await refresh();if(selected)await openPatient(selected);}
    catch(e){setError(e instanceof Error?e.message:"Could not update task");}
  };

  return <div className="app-shell">
    <aside className="sidebar">
      <div className="brand"><div className="brand-mark"><Activity size={21}/></div><div><strong>AAROGYA<span> PULSE</span></strong><small>CARE INTELLIGENCE</small></div></div>
      <div className="workspace-label">WORKSPACE</div>
      <button className="nav-item active"><HeartPulse size={17}/> Command centre</button>
      <button className="nav-item" onClick={()=>setModal("patient")}><Users size={17}/> Patient registry</button>
      <button className="nav-item" onClick={()=>setModal("task")}><ClipboardList size={17}/> Follow-up tasks</button>
      <div className="sidebar-bottom"><div className="secure-note"><ShieldCheck size={16}/><span>Demo environment<br/><b>Synthetic data only</b></span></div><div className="user-chip"><div className="avatar">DR</div><div><b>Clinic workspace</b><small>Clinician demo</small></div></div></div>
    </aside>
    <main className="main-content">
      <header className="topbar"><div className="breadcrumb">Workspace <ChevronRight size={14}/> <b>Command centre</b></div><div className="top-actions"><span className="date-label"><CalendarDays size={15}/> {new Date().toLocaleDateString("en-IN",{weekday:"short",day:"numeric",month:"short"})}</span><button className="icon-button" aria-label="Notifications"><Bell size={18}/></button><div className="avatar small">DR</div></div></header>
      <div className="page-wrap">
        <section className="welcome-row"><div><div className="eyebrow">PREVENTIVE CARE / OVERVIEW</div><h1>{greeting()}, Doctor<span>.</span></h1><p>Here’s what needs your attention across the clinic today.</p></div><button className="primary-button" onClick={()=>setModal("patient")}><Plus size={17}/> Register patient</button></section>
        {demo&&<div className="demo-banner" role="note"><ShieldCheck size={17}/><span><b>Public demo.</b> All patients here are fictional. Please don’t enter real names, phone numbers or health records.</span></div>}
        {error&&<div className="error-banner"><AlertCircle size={17}/>{error}<button onClick={()=>setError("")}><X size={16}/></button></div>}
        {notice&&<div className="notice-banner"><Check size={17}/>{notice}</div>}
        <section className="stats-grid">
          <Stat icon={<Users/>} label="Registered patients" value={summary.patients} note="Across this clinic" tone="green"/>
          <Stat icon={<Activity/>} label="Needs clinical review" value={summary.reviewCount} note="Based on latest observations" tone="amber"/>
          <Stat icon={<ClipboardList/>} label="Open follow-ups" value={summary.openTasks} note="Tasks awaiting action" tone="blue"/>
          <Stat icon={<CalendarDays/>} label="Overdue follow-ups" value={summary.overdue} note="Past their due date" tone="rose"/>
        </section>
        <AdvancedTools />
        <section className="content-grid">
          <div className="panel priority-panel"><div className="panel-heading"><div><div className="eyebrow">ACTION QUEUE</div><h2>Patients to review</h2><p>Prioritised by clinical flags and open follow-ups.</p></div><span className="count-pill">{priorityPatients.length} patients</span></div>
            {loading?<div className="empty-state">Loading patient worklist…</div>:priorityPatients.length===0?<div className="empty-state">No patients currently require review.</div>:<div className="priority-list">{priorityPatients.slice(0,6).map(p=><button className="priority-row" key={p.id} onClick={()=>void openPatient(p)}><div className="avatar patient-avatar">{initials(p.full_name)}</div><div className="patient-main"><b>{p.full_name}</b><small>{p.patient_code} · {p.age} yrs · {p.village_or_area??"Location not recorded"}</small><div className="flag-line">{p.flags.slice(0,2).map(f=><span key={f.code} className={"flag "+f.severity}>{f.title}</span>)}{p.openTasks>0&&<span className="flag task-flag">{p.openTasks} open task{p.openTasks>1?"s":""}</span>}</div></div><ChevronRight size={17} className="row-chevron"/></button>)}</div>}
          </div>
          <div className="panel insights-panel"><div className="eyebrow">CARE CONTINUITY</div><h2>Follow-up overview</h2><p className="panel-subtitle">Keep every next step visible.</p><div className="insight-number">{summary.openTasks}<span> open tasks</span></div><div className="progress-track"><div style={{width:summary.openTasks?Math.min(100,summary.overdue/summary.openTasks*100)+"%":"0%"}}/></div><div className="legend-row"><span><i className="dot amber"/> Overdue</span><b>{summary.overdue}</b></div><div className="legend-row"><span><i className="dot green"/> Upcoming / due</span><b>{Math.max(0,summary.openTasks-summary.overdue)}</b></div><button className="text-button" onClick={()=>setModal("task")}>Create follow-up task <ArrowUpRight size={15}/></button></div>
        </section>
        <section className="panel registry-panel"><div className="panel-heading"><div><div className="eyebrow">PATIENT DIRECTORY</div><h2>Patient registry</h2><p>Search by name, patient ID or mobile number.</p></div><div className="search-box"><Search size={16}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search patients…"/></div></div>
          <div className="table-wrap"><table><thead><tr><th>PATIENT</th><th>AGE / SEX</th><th>AREA</th><th>LANGUAGE</th><th>STATUS</th><th/></tr></thead><tbody>{filtered.map(p=><tr key={p.id} onClick={()=>void openPatient(p)}><td><div className="table-person"><div className="avatar patient-avatar">{initials(p.full_name)}</div><div><b>{p.full_name}</b><small>{p.patient_code}</small></div></div></td><td>{p.age} / {p.sex}</td><td>{p.village_or_area??"—"}</td><td><span className="language-tag"><Languages size={13}/>{p.preferred_language}</span></td><td>{p.flags.length?<span className={"status-tag "+(p.flags.some(f=>f.severity==="urgent")?"urgent":"review")}>{p.flags.length} review flag{p.flags.length>1?"s":""}</span>:<span className="status-tag stable">No current flag</span>}</td><td><ChevronRight size={16}/></td></tr>)}</tbody></table>{filtered.length===0&&<div className="empty-state">No matching patients. Try another search or register a patient.</div>}</div>
        </section>
        <section className="bottom-grid"><div className="panel"><div className="panel-heading"><div><div className="eyebrow">NEXT STEPS</div><h2>Follow-up tasks</h2></div><button className="subtle-button" onClick={()=>setModal("task")}>+ Add task</button></div><div className="task-list">{tasks.filter(t=>t.status==="open").slice(0,5).map(t=><div className="task-row" key={t.id}><div className={"task-priority "+t.priority}/><div className="task-copy"><b>{t.title}</b><small>{t.full_name} · Due {fmtDate(t.due_date)}</small></div><button className="complete-button" title="Mark complete" onClick={()=>void completeTask(t.id)}><Check size={15}/></button></div>)}</div></div><div className="clinical-note"><div className="note-icon"><ShieldCheck size={20}/></div><div><b>Clinical decision support, not diagnosis</b><p>Flags are based on configurable thresholds and recorded values. Verify measurements and context; a qualified clinician decides the next step.</p></div></div></section>
        <footer> AAROGYA PULSE <span>·</span> From screening to action <span className="footer-right">Synthetic demonstration environment</span></footer>
      </div>
    </main>
    {selected&&<div className="drawer-backdrop" onClick={()=>{setSelected(null);setDetail(null);}}><aside className="patient-drawer" onClick={e=>e.stopPropagation()}><div className="drawer-head"><div><div className="eyebrow">PATIENT RECORD</div><h2>{selected.full_name}</h2><p>{selected.patient_code} · {selected.age} years</p></div><button className="icon-button" onClick={()=>{setSelected(null);setDetail(null);}}><X size={18}/></button></div>{!detail?<div className="empty-state">Loading record…</div>:<><div className="drawer-section"><div className="section-title-row"><h3>Patient details</h3><button className="text-button" onClick={()=>void previewFhir()}>FHIR preview</button></div><div className="detail-grid"><span>Sex<b>{detail.sex}</b></span><span>Language<b>{detail.preferred_language}</b></span><span>Mobile<b>{detail.phone??"Not recorded"}</b></span><span>Area<b>{detail.village_or_area??"Not recorded"}</b></span></div>{fhirPreview&&<textarea className="advanced-textarea fhir-preview" readOnly value={fhirPreview}/>}</div><div className="drawer-section"><h3>Clinical review flags</h3>{detail.flags.length?detail.flags.map((f:Flag)=><div className={"clinical-flag "+f.severity} key={f.code}><b>{f.title}</b><p>{f.explanation}</p></div>):<p className="muted">No current rule-based flags.</p>}</div><div className="drawer-section"><h3>Observation history</h3>{detail.observations.map((o:any)=><div className="observation-row" key={o.id}><div><b>{o.kind.replaceAll("_"," ")}</b><small>{fmtDate(o.observed_at)} · {o.verified?"Verified":"Unverified"}</small></div><strong>{o.value} <small>{o.unit}</small></strong></div>)}<form className="observation-form" onSubmit={addObservation}><label>Record a new measurement<select value={obsForm.kind} onChange={e=>setObsForm({...obsForm,kind:e.target.value})}><option value="systolic_bp">Systolic BP</option><option value="diastolic_bp">Diastolic BP</option><option value="fasting_glucose">Fasting glucose</option><option value="hba1c">HbA1c</option><option value="bmi">BMI</option></select></label><div className="observation-input-row"><input required type="number" step="0.1" value={obsForm.value} onChange={e=>setObsForm({...obsForm,value:e.target.value})} placeholder="Value"/><input required type="date" value={obsForm.observed_at} onChange={e=>setObsForm({...obsForm,observed_at:e.target.value})}/><button className="primary-button"><Plus size={14}/> Save</button></div><small className="form-hint">New measurements are saved as unverified and require clinician confirmation.</small></form></div><div className="drawer-section"><div className="section-title-row"><h3>Follow-up tasks</h3><button className="text-button" onClick={()=>{setTaskForm(v=>({...v,patient_id:selected.id}));setModal("task");}}>+ Add</button></div>{detail.tasks.map((t:Task)=><div className="observation-row" key={t.id}><div><b>{t.title}</b><small>{fmtDate(t.due_date)} · {t.status}</small></div>{t.status==="open"&&<button className="complete-button" onClick={()=>void completeTask(t.id)}><Check size={15}/></button>}</div>)}</div></>}</aside></div>}
    {modal&&<div className="modal-backdrop" onClick={()=>setModal(null)}><div className="modal" onClick={e=>e.stopPropagation()}><div className="modal-head"><div><div className="eyebrow">{modal==="patient"?"PATIENT REGISTRY":"CARE CONTINUITY"}</div><h2>{modal==="patient"?"Register a patient":"Create follow-up task"}</h2></div><button className="icon-button" onClick={()=>setModal(null)}><X size={18}/></button></div>{modal==="patient"?<form onSubmit={createPatient}><label>Full name<input required value={form.full_name} onChange={e=>setForm({...form,full_name:e.target.value})}/></label><div className="form-row"><label>Age<input required type="number" min="0" max="120" value={form.age} onChange={e=>setForm({...form,age:e.target.value})}/></label><label>Sex<select value={form.sex} onChange={e=>setForm({...form,sex:e.target.value})}><option>Female</option><option>Male</option><option>Other</option><option>Prefer not to say</option></select></label></div><label>Mobile number<input value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})}/></label><div className="form-row"><label>Preferred language<select value={form.preferred_language} onChange={e=>setForm({...form,preferred_language:e.target.value})}><option>Kannada</option><option>Hindi</option><option>English</option><option>Tamil</option><option>Telugu</option></select></label><label>Area<input value={form.village_or_area} onChange={e=>setForm({...form,village_or_area:e.target.value})}/></label></div><button className="primary-button full-button"><Plus size={16}/> Register patient</button></form>:<form onSubmit={createTask}><label>Patient<select required value={taskForm.patient_id} onChange={e=>setTaskForm({...taskForm,patient_id:e.target.value})}><option value="">Select patient</option>{patients.map(p=><option value={p.id} key={p.id}>{p.full_name} · {p.patient_code}</option>)}</select></label><label>Task title<input required value={taskForm.title} onChange={e=>setTaskForm({...taskForm,title:e.target.value})}/></label><div className="form-row"><label>Due date<input required type="date" value={taskForm.due_date} onChange={e=>setTaskForm({...taskForm,due_date:e.target.value})}/></label><label>Priority<select value={taskForm.priority} onChange={e=>setTaskForm({...taskForm,priority:e.target.value})}><option value="routine">Routine</option><option value="review">Review</option><option value="urgent">Urgent</option></select></label></div><label>Notes<textarea value={taskForm.notes} onChange={e=>setTaskForm({...taskForm,notes:e.target.value})}/></label><button className="primary-button full-button"><Plus size={16}/> Create task</button></form>}</div></div>}
  </div>;
}

function Stat({icon,label,value,note,tone}:{icon:ReactNode;label:string;value:number;note:string;tone:string}) {
  return <div className="stat-card"><div className={"stat-icon "+tone}>{icon}</div><div className="stat-label">{label}</div><div className="stat-value">{value}</div><div className="stat-note">{note}</div></div>;
}