export interface Env {
  DB: D1Database;
  ASSETS: Fetcher;
}

type Patient = {
  id: string; patient_code: string; full_name: string; age: number; sex: string;
  phone: string | null; preferred_language: string; village_or_area: string | null;
  created_at: string;
};

type Observation = {
  id: string; patient_id: string; kind: string; value: number; unit: string;
  observed_at: string; source: string; verified: number;
};

type Task = {
  id: string; patient_id: string; title: string; due_date: string; status: string;
  priority: string; notes: string | null; completed_at: string | null;
};

const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), {
  status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }
});
const id = (prefix: string) => prefix + "-" + crypto.randomUUID();
const today = () => new Date().toISOString().slice(0, 10);

async function audit(db: D1Database, action: string, type: string, resourceId?: string) {
  await db.prepare("INSERT INTO audit_events (id, actor, action, resource_type, resource_id) VALUES (?, 'demo', ?, ?, ?)")
    .bind(id("evt"), action, type, resourceId ?? null).run();
}

function clinicalFlags(observations: Observation[]) {
  const latest = new Map<string, Observation>();
  for (const item of observations.sort((a,b) => b.observed_at.localeCompare(a.observed_at))) {
    if (!latest.has(item.kind)) latest.set(item.kind, item);
  }
  const flags: Array<{code:string; severity:"review"|"urgent"; title:string; explanation:string}> = [];
  const sys = latest.get("systolic_bp")?.value;
  const dia = latest.get("diastolic_bp")?.value;
  const glucose = latest.get("fasting_glucose")?.value;
  if ((sys !== undefined && sys >= 180) || (dia !== undefined && dia >= 120)) {
    flags.push({code:"bp_very_high",severity:"urgent",title:"Very high blood-pressure reading",explanation:"A recorded systolic value of at least 180 mmHg or diastolic value of at least 120 mmHg requires prompt clinical assessment and repeat measurement. Assess symptoms and follow local emergency protocols."});
  } else if ((sys !== undefined && sys >= 140) || (dia !== undefined && dia >= 90)) {
    flags.push({code:"bp_elevated",severity:"review",title:"Blood-pressure reading above review threshold",explanation:"The latest recorded reading is at or above 140 systolic or 90 diastolic. Confirm technique, repeat as appropriate and review in clinical context; one reading does not diagnose hypertension."});
  }
  if (glucose !== undefined && glucose >= 126) {
    flags.push({code:"glucose_review",severity:"review",title:"Fasting glucose above review threshold",explanation:"The recorded fasting glucose is at or above 126 mg/dL. Verify fasting status, laboratory source and clinical context; confirmatory assessment is a clinician's responsibility."});
  }
  return flags;
}

async function api(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/$/, "") || "/";
  const db = env.DB;
  try {
    if (request.method === "GET" && path === "/api/health") return json({ok:true,service:"aarogya-pulse-api",date:today()});

    if (request.method === "GET" && path === "/api/summary") {
      const [patients, openTasks, overdue, flagsRows] = await Promise.all([
        db.prepare("SELECT COUNT(*) AS count FROM patients").first<{count:number}>(),
        db.prepare("SELECT COUNT(*) AS count FROM follow_up_tasks WHERE status='open'").first<{count:number}>(),
        db.prepare("SELECT COUNT(*) AS count FROM follow_up_tasks WHERE status='open' AND due_date < ?").bind(today()).first<{count:number}>(),
        db.prepare("SELECT p.id,p.full_name,p.patient_code,o.kind,o.value,o.unit,o.observed_at FROM patients p JOIN observations o ON o.patient_id=p.id WHERE o.observed_at=(SELECT MAX(o2.observed_at) FROM observations o2 WHERE o2.patient_id=p.id AND o2.kind=o.kind)").all()
      ]);
      const grouped = new Map<string, Observation[]>();
      for (const row of flagsRows.results as any[]) {
        const arr = grouped.get(row.id) ?? [];
        arr.push({id:"",patient_id:row.id,kind:row.kind,value:row.value,unit:row.unit,observed_at:row.observed_at,source:"",verified:1});
        grouped.set(row.id,arr);
      }
      let reviewCount = 0;
      for (const items of grouped.values()) if (clinicalFlags(items).length) reviewCount++;
      return json({patients:patients?.count ?? 0,openTasks:openTasks?.count ?? 0,overdue:overdue?.count ?? 0,reviewCount});
    }

    if (request.method === "GET" && path === "/api/patients") {
      const q = (url.searchParams.get("q") ?? "").trim();
      const rows = q
        ? await db.prepare("SELECT * FROM patients WHERE full_name LIKE ? OR patient_code LIKE ? OR phone LIKE ? ORDER BY full_name LIMIT 100").bind("%"+q+"%","%"+q+"%","%"+q+"%").all<Patient>()
        : await db.prepare("SELECT * FROM patients ORDER BY full_name LIMIT 100").all<Patient>();
      const result = [];
      for (const p of rows.results) {
        const obs = await db.prepare("SELECT * FROM observations WHERE patient_id=? ORDER BY observed_at DESC").bind(p.id).all<Observation>();
        const tasks = await db.prepare("SELECT * FROM follow_up_tasks WHERE patient_id=? AND status='open' ORDER BY due_date").bind(p.id).all<Task>();
        result.push({...p, flags:clinicalFlags(obs.results), openTasks:tasks.results.length, latestObservation:obs.results[0] ?? null});
      }
      return json(result);
    }

    if (request.method === "POST" && path === "/api/patients") {
      const body = await request.json() as Partial<Patient>;
      const name = body.full_name?.trim();
      const age = body.age;
      const sex = body.sex;
      if (!name || typeof age !== "number" || !Number.isInteger(age) || age < 0 || age > 120 || !sex) return json({error:"Valid name, age and sex are required."},400);
      const patientId = id("pat");
      const code = "AP-" + crypto.randomUUID().slice(0,8).toUpperCase();
      await db.prepare("INSERT INTO patients (id,patient_code,full_name,age,sex,phone,preferred_language,village_or_area) VALUES (?,?,?,?,?,?,?,?)")
        .bind(patientId,code,name,age,sex,body.phone ?? null,body.preferred_language ?? "English",body.village_or_area ?? null).run();
      await audit(db,"patient.created","patient",patientId);
      return json({id:patientId,patient_code:code},201);
    }

    const patientMatch = path.match(/^\/api\/patients\/([^/]+)$/);
    if (request.method === "GET" && patientMatch) {
      const patientId = patientMatch[1];
      const patient = await db.prepare("SELECT * FROM patients WHERE id=?").bind(patientId).first<Patient>();
      if (!patient) return json({error:"Patient not found."},404);
      const [observations,tasks] = await Promise.all([
        db.prepare("SELECT * FROM observations WHERE patient_id=? ORDER BY observed_at DESC").bind(patientId).all<Observation>(),
        db.prepare("SELECT * FROM follow_up_tasks WHERE patient_id=? ORDER BY due_date").bind(patientId).all<Task>()
      ]);
      return json({...patient,observations:observations.results,tasks:tasks.results,flags:clinicalFlags(observations.results)});
    }

    const observationsMatch = path.match(/^\/api\/patients\/([^/]+)\/observations$/);
    if (request.method === "POST" && observationsMatch) {
      const patientId = observationsMatch[1];
      const body = await request.json() as Partial<Observation>;
      const allowed = ["systolic_bp","diastolic_bp","fasting_glucose","hba1c","bmi"];
      const kind = body.kind;
      const value = body.value;
      const unit = body.unit;
      const observedAt = body.observed_at;
      if (!kind || !allowed.includes(kind) || typeof value !== "number" || !Number.isFinite(value) || !unit || !observedAt) return json({error:"Valid observation kind, numeric value, unit and date are required."},400);
      const exists = await db.prepare("SELECT id FROM patients WHERE id=?").bind(patientId).first();
      if (!exists) return json({error:"Patient not found."},404);
      const observationId = id("obs");
      await db.prepare("INSERT INTO observations (id,patient_id,kind,value,unit,observed_at,source,verified) VALUES (?,?,?,?,?,?,?,0)")
        .bind(observationId,patientId,kind,value,unit,observedAt,body.source ?? "manual").run();
      await audit(db,"observation.created","observation",observationId);
      return json({id:observationId,verified:false},201);
    }

    if (request.method === "GET" && path === "/api/tasks") {
      const rows = await db.prepare("SELECT t.*,p.full_name,p.patient_code FROM follow_up_tasks t JOIN patients p ON p.id=t.patient_id ORDER BY CASE t.priority WHEN 'urgent' THEN 0 WHEN 'review' THEN 1 ELSE 2 END,t.due_date").all();
      return json(rows.results);
    }

    if (request.method === "POST" && path === "/api/tasks") {
      const body = await request.json() as Partial<Task>;
      const patientId = body.patient_id;
      const title = body.title?.trim();
      const dueDate = body.due_date;
      if (!patientId || !title || !dueDate) return json({error:"Patient, task title and due date are required."},400);
      const taskId = id("task");
      await db.prepare("INSERT INTO follow_up_tasks (id,patient_id,title,due_date,priority,notes) VALUES (?,?,?,?,?,?)")
        .bind(taskId,patientId,title,dueDate,body.priority ?? "routine",body.notes ?? null).run();
      await audit(db,"task.created","follow_up_task",taskId);
      return json({id:taskId,status:"open"},201);
    }

    const taskMatch = path.match(/^\/api\/tasks\/([^/]+)\/complete$/);
    if (request.method === "POST" && taskMatch) {
      const result = await db.prepare("UPDATE follow_up_tasks SET status='completed',completed_at=datetime('now') WHERE id=? AND status='open'").bind(taskMatch[1]).run();
      if (!result.meta.changes) return json({error:"Open task not found."},404);
      await audit(db,"task.completed","follow_up_task",taskMatch[1]);
      return json({ok:true});
    }

    return json({error:"API route not found."},404);
  } catch (error) {
    console.error("AAROGYA API error",error);
    return json({error:"The request could not be completed."},500);
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname.startsWith("/api/")) return api(request,env);
    return env.ASSETS.fetch(request);
  }
};