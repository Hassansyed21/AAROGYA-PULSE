import { useEffect, useState } from "react";
import { FileText, Languages, Mic, ShieldCheck, Volume2, UploadCloud } from "lucide-react";

type AbdmStatus = { mode:string; configured:boolean; baseUrlConfigured:boolean; clientIdConfigured:boolean; facilityIdConfigured:boolean; message:string };
const call = async <T,>(path:string, init?:RequestInit):Promise<T> => {
  const response=await fetch(path,{...init,headers:{"content-type":"application/json",...(init?.headers??{})}});
  if(!response.ok){const body=await response.json().catch(()=>({}));throw new Error(body.error??"Request failed");}
  return response.json() as Promise<T>;
};

export default function AdvancedTools(){
  const [language,setLanguage]=useState("Kannada");
  const [question,setQuestion]=useState("");
  const [answer,setAnswer]=useState("");
  const [thinking,setThinking]=useState(false);
  const [listening,setListening]=useState(false);
  const [ocrConsent,setOcrConsent]=useState(false);
  const [ocrBusy,setOcrBusy]=useState(false);
  const [ocrText,setOcrText]=useState("");
  const [abdm,setAbdm]=useState<AbdmStatus|null>(null);
  const [error,setError]=useState("");
  useEffect(()=>{void call<AbdmStatus>("/api/abdm/status").then(setAbdm).catch(e=>setError(e.message));},[]);
  const voice=()=>{
    const Speech=(window as any).SpeechRecognition||(window as any).webkitSpeechRecognition;
    if(!Speech){setError("Voice input is not supported in this browser. Try Chrome on Android.");return;}
    const recognition=new Speech();recognition.lang=language==="Hindi"?"hi-IN":language==="Kannada"?"kn-IN":"en-IN";recognition.interimResults=false;recognition.maxAlternatives=1;
    recognition.onstart=()=>setListening(true);recognition.onend=()=>setListening(false);recognition.onerror=()=>{setListening(false);setError("Microphone access or speech recognition failed.");};
    recognition.onresult=(event:any)=>{const spoken=event.results?.[0]?.[0]?.transcript??"";setQuestion(current=>current?current+" "+spoken:spoken);};recognition.start();
  };
  const ask=async()=>{
    if(!question.trim())return;setThinking(true);setAnswer("");setError("");
    try{const result=await call<{answer:string;disclaimer:string}>("/api/ai/ask",{method:"POST",body:JSON.stringify({question,language})});setAnswer(result.answer+"\n\n"+result.disclaimer);}
    catch(e){setError(e instanceof Error?e.message:"AI assistant unavailable");}finally{setThinking(false);}
  };
  const readAloud=()=>{
    if(!answer||!("speechSynthesis" in window))return;
    const speech=new SpeechSynthesisUtterance(answer);speech.lang=language==="Hindi"?"hi-IN":language==="Kannada"?"kn-IN":"en-IN";window.speechSynthesis.cancel();window.speechSynthesis.speak(speech);
  };
  const pages=async(file:File):Promise<string[]>=>{
    if(file.type==="application/pdf"){
      const pdfjs=await import("pdfjs-dist");
      pdfjs.GlobalWorkerOptions.workerSrc=new URL("pdfjs-dist/build/pdf.worker.min.mjs",import.meta.url).toString();
      const pdf=await pdfjs.getDocument({data:await file.arrayBuffer()}).promise;const images:string[]=[];
      for(let pageNo=1;pageNo<=Math.min(pdf.numPages,3);pageNo++){const page=await pdf.getPage(pageNo);const view=page.getViewport({scale:1.5});const canvas=document.createElement("canvas");canvas.width=view.width;canvas.height=view.height;await page.render({canvas,canvasContext:canvas.getContext("2d")!,viewport:view}).promise;images.push(canvas.toDataURL("image/jpeg",0.86));}
      return images;
    }
    const bitmap=await createImageBitmap(file);const scale=Math.min(1,1800/Math.max(bitmap.width,bitmap.height));const canvas=document.createElement("canvas");canvas.width=Math.round(bitmap.width*scale);canvas.height=Math.round(bitmap.height*scale);canvas.getContext("2d")!.drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close();return [canvas.toDataURL("image/jpeg",0.86)];
  };
  const process=async(file?:File)=>{
    if(!file)return;if(!ocrConsent){setError("Confirm that you have permission to process this document.");return;}
    if(file.size>15*1024*1024){setError("Choose a file smaller than 15 MB.");return;}
    setOcrBusy(true);setOcrText("");setError("");
    try{const images=await pages(file);const result:string[]=[];for(let i=0;i<images.length;i++){const page=await call<{text:string}>("/api/ai/ocr",{method:"POST",body:JSON.stringify({image:images[i],consent:true})});result.push("PAGE "+(i+1)+"\n"+page.text);}setOcrText(result.join("\n\n"));}
    catch(e){setError(e instanceof Error?e.message:"OCR failed");}finally{setOcrBusy(false);}
  };
  return <section className="advanced-grid">
    <article className="panel advanced-card">
      <div className="panel-heading"><div><div className="eyebrow">AI HEALTH INFORMATION</div><h2>Ask AAROGYA</h2><p>Simple health education in local languages.</p></div><Languages size={20}/></div>
      <div className="advanced-controls"><select value={language} onChange={e=>setLanguage(e.target.value)}><option>Kannada</option><option>Hindi</option><option>English</option></select><button className="subtle-button" onClick={voice}><Mic size={14}/>{listening?"Listening…":"Speak"}</button></div>
      <textarea className="advanced-textarea" value={question} onChange={e=>setQuestion(e.target.value)} placeholder="Ask about diabetes, blood pressure, prevention or warning signs…"/>
      <button className="primary-button" disabled={thinking||!question.trim()} onClick={()=>void ask()}>{thinking?"Thinking…":"Ask health question"}</button>
      {answer&&<div className="advanced-answer"><p>{answer}</p><button className="text-button" onClick={readAloud}><Volume2 size={14}/> Read aloud</button></div>}
      <small className="form-hint">Not for diagnosis, emergencies, prescriptions or personal treatment decisions.</small>
    </article>
    <article className="panel advanced-card">
      <div className="panel-heading"><div><div className="eyebrow">DOCUMENT INTAKE</div><h2>Prescription & report OCR</h2><p>Extract text from images and the first three PDF pages.</p></div><FileText size={20}/></div>
      <label className="upload-drop"><UploadCloud size={22}/><span>Choose prescription, lab report or PDF</span><small>PNG, JPG, WebP or PDF · up to 15 MB</small><input type="file" accept="image/png,image/jpeg,image/webp,application/pdf" onChange={e=>void process(e.target.files?.[0])}/></label>
      <label className="consent-line"><input type="checkbox" checked={ocrConsent} onChange={e=>setOcrConsent(e.target.checked)}/> I have permission to process this document using the AI service.</label>
      {ocrBusy&&<p className="muted">Reading document pages…</p>}
      {ocrText&&<><textarea className="advanced-textarea ocr-output" readOnly value={ocrText}/><button className="subtle-button" onClick={()=>void navigator.clipboard.writeText(ocrText)}>Copy extracted text</button><small className="form-hint">Verify every drug, strength, instruction and result against the original. OCR is not saved automatically.</small></>}
    </article>
    <article className="panel advanced-card abdm-card">
      <div className="panel-heading"><div><div className="eyebrow">DIGITAL HEALTH ECOSYSTEM</div><h2>ABDM readiness</h2><p>FHIR R4 mapping and sandbox connection status.</p></div><ShieldCheck size={20}/></div>
      <div className="abdm-line"><span>Environment</span><b>{abdm?.mode??"Checking…"}</b></div>
      <div className="abdm-line"><span>Sandbox credentials</span><b>{abdm?.configured?"Configured":"Not configured"}</b></div>
      <div className="abdm-line"><span>ABHA / consent manager</span><b>Not connected</b></div>
      <div className="abdm-line"><span>Production certification</span><b>Not obtained</b></div>
      <p className="form-hint">{abdm?.message??"Checking configuration…"}</p>
      <small className="form-hint">FHIR R4 preview is available from an individual patient record. It is not an ABDM transaction or certification.</small>
    </article>
    {error&&<div className="error-banner advanced-error">{error}</div>}
  </section>;
}
