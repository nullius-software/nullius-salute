import { useMemo, useState, useEffect, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
} from "@/components/ui/dropdown-menu";
import { Separator } from "@/components/ui/separator";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import mapImage from "@/assets/map.png";
import { cn } from "@/lib/utils";
import {
  Star,
  Home,
  Navigation,
  User,
  ChevronDown,
  ShieldCheck,
  LogOut,
  Stethoscope,
  CalendarDays,
  Info,
  Clock,
  CheckCircle2,
  AlertCircle,
  Users,
  Building2,
  Activity,
  Bot,
} from "lucide-react";

// ------------------------------------------------------------
// Hardcoded sample data for prototype
// ------------------------------------------------------------
const SPECIALTIES = [
  { id: "cardio", name: "Cardiología" },
  { id: "derma", name: "Dermatología" },
  { id: "pedia", name: "Pediatría" },
  { id: "clinica", name: "Clínica Médica" },
  { id: "psico", name: "Psicología" },
];

const CLINICS = [
  { id: "cl1", name: "Clínica Central Mar del Plata", address: "Av. Independencia 1234", distanceKm: 2.1, rating: 4.6, specialties: ["clinica", "cardio", "derma"] },
  { id: "cl2", name: "Sanatorio del Puerto", address: "Diagonal Alberdi 987", distanceKm: 3.5, rating: 4.2, specialties: ["clinica", "psico"] },
  { id: "cl3", name: "Centro Integral Infantil", address: "Jujuy 2211", distanceKm: 1.4, rating: 4.8, specialties: ["pedia"] },
];

type Doctor = {
  id: string;
  name: string;
  specialty: string;
  clinicId: string;
  rating: number;
  nextSlots: string[];
};

const DOCTORS: Doctor[] = [
  { id: "d1", name: "Dra. Laura Fernández", specialty: "cardio", clinicId: "cl1", rating: 4.7, nextSlots: ["Hoy 17:30", "Hoy 19:00", "Mañana 09:30"] },
  { id: "d2", name: "Dr. Martín López", specialty: "clinica", clinicId: "cl2", rating: 4.4, nextSlots: ["Hoy 18:15", "Mañana 10:00"] },
  { id: "d3", name: "Dra. Milagros Pino", specialty: "derma", clinicId: "cl1", rating: 4.5, nextSlots: ["Mañana 11:30", "Mañana 15:00"] },
  { id: "d4", name: "Lic. Agustina Ríos", specialty: "psico", clinicId: "cl2", rating: 4.9, nextSlots: ["Hoy 20:00", "Mañana 16:30"] },
  { id: "d5", name: "Dra. Paula Sosa", specialty: "pedia", clinicId: "cl3", rating: 4.8, nextSlots: ["Mañana 12:15", "Mañana 17:45"] },
];

const APPOINTMENTS_seed: Appointment[] = [
  { id: "a1", doctorId: "d2", clinicId: "cl2", when: "Hoy 18:15", status: "Reservado" },
  { id: "a2", doctorId: "d1", clinicId: "cl1", when: "Mañana 09:30", status: "Reservado" },
];

type Clinic = (typeof CLINICS)[number];


type PatientSession = { role: "patient"; email: string };
type DoctorSession = { role: "doctor"; email: string; doctorId: string };
type ClinicSession = { role: "clinic"; email: string; clinicId: string };
type Session = PatientSession | DoctorSession | ClinicSession;

type Appointment = {
  id: string;
  doctorId: string;
  clinicId: string;
  when: string;
  status: string;
};

type ScheduleStatus = "waiting" | "in_consult" | "done" | "cancelled";

type ScheduleEntry = {
  id: string;
  doctorId: string;
  clinicId: string;
  patientName: string;
  reason: string;
  slot: string;
  status: ScheduleStatus;
  checkInMinutes: number;
  room: string;
  notes?: string;
};

type DoctorRatingStats = {
  sum: number;
  count: number;
};

const DOCTOR_DAY_SCHEDULE: ScheduleEntry[] = [
  {
    id: "sched1",
    doctorId: "d1",
    clinicId: "cl1",
    patientName: "Juan Perez",
    reason: "Control cardiologico",
    slot: "17:30",
    status: "in_consult",
    checkInMinutes: 18,
    room: "Consultorio 3",
    notes: "Prepaga plan oro",
  },
  {
    id: "sched2",
    doctorId: "d1",
    clinicId: "cl1",
    patientName: "Maria Lopez",
    reason: "Resultados laboratorio",
    slot: "18:10",
    status: "waiting",
    checkInMinutes: 9,
    room: "Consultorio 3",
    notes: "Prioridad baja",
  },
  {
    id: "sched3",
    doctorId: "d1",
    clinicId: "cl1",
    patientName: "Federico Ruiz",
    reason: "Seguimiento pos operatorio",
    slot: "18:40",
    status: "waiting",
    checkInMinutes: 0,
    room: "Consultorio 3",
    notes: "Pendiente informe cardiologo",
  },
  {
    id: "sched4",
    doctorId: "d2",
    clinicId: "cl2",
    patientName: "Laura Diaz",
    reason: "Consulta de guardia",
    slot: "18:15",
    status: "in_consult",
    checkInMinutes: 25,
    room: "Consultorio 1",
  },
  {
    id: "sched5",
    doctorId: "d2",
    clinicId: "cl2",
    patientName: "Pedro Gomez",
    reason: "Renovacion de receta",
    slot: "19:00",
    status: "waiting",
    checkInMinutes: 6,
    room: "Consultorio 1",
  },
  {
    id: "sched6",
    doctorId: "d3",
    clinicId: "cl1",
    patientName: "Malena Ortiz",
    reason: "Chequeo dermatologico",
    slot: "17:45",
    status: "done",
    checkInMinutes: 0,
    room: "Consultorio 5",
  },
];

const STATUS_LABEL: Record<ScheduleStatus, string> = {
  waiting: "En espera",
  in_consult: "En consultorio",
  done: "Finalizado",
  cancelled: "Cancelado",
};

const STATUS_BADGE_VARIANT: Record<ScheduleStatus, "default" | "secondary" | "outline" | "destructive"> = {
  waiting: "secondary",
  in_consult: "default",
  done: "outline",
  cancelled: "destructive",
};

function normalizeKey(input: string): string {
  return input.toLowerCase().replace(/[^a-z0-9]/g, "");
}

function inferDoctorIdFromEmail(email: string): string | undefined {
  const normalized = normalizeKey(email);
  return DOCTORS.find(doc => normalized.includes(normalizeKey(doc.name)))?.id;
}

function inferClinicIdFromEmail(email: string): string | undefined {
  const normalized = normalizeKey(email);
  return CLINICS.find(clinic => normalized.includes(normalizeKey(clinic.name)))?.id;
}

// ------------------------------------------------------------
// Helpers
// ------------------------------------------------------------

// ------------------------------------------------------------
// Auth Screen
// ------------------------------------------------------------
function AuthScreen({ onAuth }:{ onAuth:(args:{role:"patient"|"doctor"|"clinic";email:string})=>void }){
  const [role, setRole] = useState<"patient"|"doctor"|"clinic">("patient");
  const [email, setEmail] = useState("");
  const [pass, setPass] = useState("");

  return (
    <div className="min-h-screen grid place-items-center bg-gradient-to-b from-slate-50 to-white p-4">
      <Card className="w-full max-w-md shadow-lg rounded-2xl">
        <CardHeader><CardTitle className="text-xl">Ingresar</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-2">
            <span className="text-sm text-slate-600">Rol:</span>
            <Tabs value={role} onValueChange={(v)=>setRole(v as any)} className="w-full">
              <TabsList className="grid grid-cols-3 w-full">
                <TabsTrigger value="patient">Paciente</TabsTrigger>
                <TabsTrigger value="doctor">Doctor/a</TabsTrigger>
                <TabsTrigger value="clinic">Clínica</TabsTrigger>
              </TabsList>
            </Tabs>
          </div>
          <div className="space-y-2">
            <Input placeholder="Email" value={email} onChange={e=>setEmail(e.target.value)} />
            <Input placeholder="Contraseña" type="password" value={pass} onChange={e=>setPass(e.target.value)} />
          </div>
          <Button className="w-full" onClick={()=>onAuth({role,email})}>Ingresar</Button>
          <Separator/>
          <p className="text-xs text-slate-500">*Prototipo con datos hardcodeados.</p>
        </CardContent>
      </Card>
    </div>
  );
}

// ------------------------------------------------------------
// Patient UX — Fullscreen map + sheet
// ------------------------------------------------------------
function PatientTopNav({ route, onNavigate, defaultDoctorId }:{ route:string; onNavigate:(r:string,p?:any)=>void; defaultDoctorId?:string }){
  const firstDoctorId=defaultDoctorId ?? DOCTORS[0]?.id;
  return (
    <div className="px-4 pb-3 flex flex-wrap gap-2 items-center justify-between border-b">
      <div className="flex items-center gap-2">
        <ShieldCheck className="w-5 h-5"/><span className="font-semibold">Salud  Demo</span><Badge variant="secondary">Prototipo</Badge>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button variant={route==="home"?"default":"outline"} onClick={()=>onNavigate("home")}><Home className="w-4 h-4"/> Inicio</Button>
        <Button variant={route==="appointments"?"default":"outline"} onClick={()=>onNavigate("appointments")}><CalendarDays className="w-4 h-4"/> Mis turnos</Button>
        {firstDoctorId && (
          <Button variant={route==="checkin"?"default":"outline"} onClick={()=>onNavigate("checkin",{doctorId:firstDoctorId})}><Navigation className="w-4 h-4"/> Check-in</Button>
        )}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="sm"><User className="w-4 h-4"/> Cuenta <ChevronDown className="w-4 h-4"/></Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem><ShieldCheck className="w-4 h-4"/> Privacidad</DropdownMenuItem>
            <DropdownMenuItem onClick={()=>onNavigate("logout")}><LogOut className="w-4 h-4"/> Cerrar sesion</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
}

function PatientHome({ onNavigate, route, onAddAppointment, doctors, clinicRatings }:{ onNavigate:(r:string,p?:any)=>void; route:string; onAddAppointment:(appointment:Appointment)=>void; doctors: Doctor[]; clinicRatings: Record<string, number>; }){
  const [query,setQuery]=useState("");
  const [spec,setSpec]=useState("");
  const [sheetOpen,setSheetOpen]=useState(false);
  const [aiOpen,setAiOpen]=useState(false);
  const [aiMessage,setAiMessage]=useState("");
  const [aiError,setAiError]=useState("");

  const specName=(id:string)=>SPECIALTIES.find(s=>s.id===id)?.name||id;
  const clinicById=(id:string)=>CLINICS.find(c=>c.id===id);

  type SearchResult = { kind:"doctor"; doctor:Doctor } | { kind:"clinic"; clinic:Clinic };

  const results = useMemo<SearchResult[]>(()=>{
    const normalizedQuery=query.trim().toLowerCase();
    const doctorMatches = doctors
      .filter(d=>(spec? d.specialty===spec : true))
      .filter(d=>{
        if(!normalizedQuery){ return true; }
        const clinic=clinicById(d.clinicId);
        const clinicName=clinic?.name?.toLowerCase()||"";
        const clinicAddress=clinic?.address?.toLowerCase()||"";
        const nameMatch=d.name.toLowerCase().includes(normalizedQuery);
        const specialtyMatch=specName(d.specialty).toLowerCase().includes(normalizedQuery);
        const clinicMatch=clinicName.includes(normalizedQuery) || clinicAddress.includes(normalizedQuery);
        return nameMatch || specialtyMatch || clinicMatch;
      })
      .map(doctor=>({ kind:"doctor" as const, doctor }));

    const clinicMatches = CLINICS
      .filter(c=>(spec? c.specialties.includes(spec):true))
      .filter(c=>{
        if(!normalizedQuery){ return true; }
        const queryMatch=c.name.toLowerCase().includes(normalizedQuery) || c.address.toLowerCase().includes(normalizedQuery);
        return queryMatch;
      })
      .map(clinic=>({ kind:"clinic" as const, clinic }));

    return [...doctorMatches, ...clinicMatches];
  },[query,spec,doctors]);

  const handleAiOpenChange = (open:boolean)=>{
    setAiOpen(open);
    if(!open){
      setAiMessage("");
      setAiError("");
    }
  };

  function inferSpecialtyFromMessage(message:string): string {
    const text=message.toLowerCase();
    if(/cardio|coraz|presi|infarto|palpit/.test(text)) return "cardio";
    if(/derma|piel|mancha|granito|acn/.test(text)) return "derma";
    if(/pedi|niñ|bebe|hijo|infantil/.test(text)) return "pedia";
    if(/psico|ansie|estrés|stress|depre|emoc/.test(text)) return "psico";
    if(/guardia|general|fiebre|dolor|control/.test(text)) return "clinica";
    return "clinica";
  }

  const handleAiSubmit = ()=>{
    const msg=aiMessage.trim();
    if(!msg){
      setAiError("Contanos un poco para ayudarte");
      return;
    }
    const specialtyId=inferSpecialtyFromMessage(msg);
    setSpec(specialtyId);
    const label=specName(specialtyId);
    setQuery(label);
    setSheetOpen(true);
    handleAiOpenChange(false);
  };

  const handleBookSlot = (doctorId:string, clinicId:string, when:string)=>{
    const appt:Appointment={
      id:Math.random().toString(36).slice(2),
      doctorId,
      clinicId,
      when,
      status:"Reservado",
    };
    onAddAppointment(appt);
  };

  const dragRef=useRef(null as null|HTMLDivElement);
  useEffect(()=>{
    const el=dragRef.current; if(!el) return; let startY=0,currentY=0,dragging=false;
    const onStart=(e:any)=>{dragging=true;startY=e.touches?e.touches[0].clientY:e.clientY;};
    const onMove=(e:any)=>{if(!dragging)return;currentY=e.touches?e.touches[0].clientY:e.clientY;};
    const onEnd=()=>{if(!dragging)return;const dy=currentY-startY;if(dy<-30)setSheetOpen(true);else if(dy>30)setSheetOpen(false);dragging=false;};
    el.addEventListener('mousedown',onStart);el.addEventListener('touchstart',onStart);
    window.addEventListener('mousemove',onMove);window.addEventListener('touchmove',onMove);
    window.addEventListener('mouseup',onEnd);window.addEventListener('touchend',onEnd);
    return()=>{el.removeEventListener('mousedown',onStart);el.removeEventListener('touchstart',onStart);window.removeEventListener('mousemove',onMove);window.removeEventListener('touchmove',onMove);window.removeEventListener('mouseup',onEnd);window.removeEventListener('touchend',onEnd);};
  },[]);

  return (
    <div className="relative w-full h-[100dvh]">
      {/* MAP */}
      <div className="absolute inset-0">
        <img
          src={mapImage}
          alt="Mapa de clinicas cercanas"
          className="w-full h-full object-cover"
        />
      </div>
      {/* SHEET */}
      <div className={cn("absolute left-0 right-0 bottom-0 z-10 transition-all duration-300",sheetOpen?"h-[100dvh]":"h-[45vh]")}>
        <div className="mx-auto max-w-6xl px-4 h-full">
          <div className="bg-white rounded-t-2xl shadow-xl border h-full flex flex-col">
            <div ref={dragRef} className="w-full py-2 grid place-items-center cursor-grab">
              <div className="h-1.5 w-12 bg-slate-300 rounded-full"/>
            </div>
            <PatientTopNav route={route} onNavigate={onNavigate} defaultDoctorId={doctors[0]?.id} />
            <div className="px-4 pb-4">
              <div className="flex flex-wrap gap-2 mt-3">
                <Input
                  placeholder="Buscar médico, clínica o especialidad"
                  value={query}
                  onChange={e=>setQuery(e.target.value)}
                  className="min-w-[220px] flex-1"
                />
                <Button variant="outline" onClick={()=>handleAiOpenChange(true)} className="flex items-center gap-2">
                  <Bot className="w-4 h-4" />
                  Preguntar a la IA
                </Button>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="outline"><Stethoscope className="w-4 h-4"/> {spec?specName(spec):"Especialidad"} <ChevronDown className="w-4 h-4"/></Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onClick={()=>{ setSpec(""); setQuery(""); }}>Todas</DropdownMenuItem>
                    {SPECIALTIES.map(s=>(
                      <DropdownMenuItem key={s.id} onClick={()=>{ setSpec(s.id); setQuery(specName(s.id)); }}>
                        {s.name}
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>
                <Button variant="secondary" onClick={()=>setSheetOpen(true)}>Buscar</Button>
              </div>
            </div>
            <Dialog open={aiOpen} onOpenChange={handleAiOpenChange}>
              <DialogContent className="max-w-lg">
                <DialogHeader>
                  <DialogTitle>Preguntar a Nullius</DialogTitle>
                  <DialogDescription>Obtené una recomendación rápida de especialidad con ayuda de la IA.</DialogDescription>
                </DialogHeader>
                <div className="space-y-4">
                  <div className="rounded-md bg-muted p-3 text-sm text-muted-foreground">
                    Hola, soy Nullius, tu IA médica. Contame sobre lo que padeces o qué asistencia necesitás y te derivo al médico adecuado.
                  </div>
                  <Textarea
                    placeholder="Ejemplo: Tengo dolor en el pecho y presión alta"
                    value={aiMessage}
                    onChange={e=>{ setAiMessage(e.target.value); if(aiError) setAiError(""); }}
                    rows={4}
                  />
                  {aiError && <p className="text-xs text-destructive">{aiError}</p>}
                </div>
                <DialogFooter className="gap-2">
                  <Button variant="outline" onClick={()=>handleAiOpenChange(false)}>Cancelar</Button>
                  <Button onClick={handleAiSubmit}>Enviar y aplicar</Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
            <div className="px-4 pb-4 overflow-y-auto flex-1">
              <div className="grid md:grid-cols-2 gap-4">
                {results.map(item=>{
                  if(item.kind==="doctor"){
                    const d=item.doctor;
                    const clinic=clinicById(d.clinicId);
                    const clinicRating = clinic ? clinicRatings[clinic.id] ?? clinic.rating : undefined;
                    return(
                      <Card key={`doctor-${d.id}`} className="rounded-2xl border">
                        <CardContent className="pt-4 space-y-3">
                          <div className="flex items-start justify-between">
                            <div>
                              <div className="font-semibold">{d.name}</div>
                              <div className="text-sm text-slate-600">{specName(d.specialty)}</div>
                              <div className="text-xs text-slate-500">Clínica: {clinic?.name || "No asignada"}{clinic?.address ? ` • ${clinic.address}` : ""}</div>
                              {clinicRating !== undefined && (
                                <div className="mt-1 flex items-center gap-1 text-xs text-amber-500">
                                  <Star className="w-3 h-3" /> {clinicRating.toFixed(1)} promedio clínica
                                </div>
                              )}
                            </div>
                            <div className="flex items-center gap-1 text-amber-500"><Star className="w-4 h-4"/> {d.rating.toFixed(1)}</div>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {d.nextSlots.map((t,i)=>(<Button key={i} size="sm" variant="secondary" onClick={()=>handleBookSlot(d.id,d.clinicId,t)}>{t}</Button>))}
                            <Button size="sm" variant="outline" onClick={()=>onNavigate("doctor",{doctorId:d.id})} className="ml-auto"><Info className="w-4 h-4"/> Ver perfil</Button>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  }

                  const clinic=item.clinic;
                  return(
                    <Card key={`clinic-${clinic.id}`} className="rounded-2xl border bg-slate-50">
                      <CardContent className="pt-4 space-y-3">
                        <div className="flex items-start justify-between">
                          <div>
                            <div className="font-semibold flex items-center gap-2"><Building2 className="w-4 h-4"/> {clinic.name}</div>
                            <div className="text-sm text-slate-600">{clinic.address}</div>
                          </div>
                          <div className="flex items-center gap-1 text-amber-500"><Star className="w-4 h-4"/> {(clinicRatings[clinic.id] ?? clinic.rating).toFixed(1)}</div>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {clinic.specialties.map(specId=>(
                            <Badge key={specId} variant="outline">{specName(specId)}</Badge>
                          ))}
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}

              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function PatientAppointmentsScreen({ appointments, onNavigate, route, onCancelAppointment, doctors }:{ appointments:Appointment[]; onNavigate:(r:string,p?:any)=>void; route:string; onCancelAppointment:(id:string)=>void; doctors: Doctor[] }){
  return (
    <div className="min-h-screen bg-white">
      <div className="mx-auto max-w-5xl px-4 py-6 space-y-6">
        <PatientTopNav route={route} onNavigate={onNavigate} defaultDoctorId={doctors[0]?.id} />
        <Card className="border-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><CalendarDays className="w-5 h-5"/> Mis turnos</CardTitle>
            <CardDescription>Revisa tus turnos programados y accede al check-in cuando estes listo.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {appointments.length>0 ? (
              appointments.map(a=>{
                const doctor=doctors.find(x=>x.id===a.doctorId);
                const clinic=CLINICS.find(x=>x.id===a.clinicId);
                const specialtyName=doctor?SPECIALTIES.find(s=>s.id===doctor.specialty)?.name:undefined;
                if(!doctor || !clinic){ return null; }
                return (
                  <div key={a.id} className="border rounded-xl p-4">
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <div className="font-medium">{doctor.name} - {specialtyName ?? doctor.specialty}</div>
                        <div className="text-sm text-slate-600">{clinic.name} - {clinic.address}</div>
                      </div>
                      <Badge variant="outline">{a.when}</Badge>
                    </div>
                    <div className="flex gap-2 mt-3 flex-wrap">
                      <Button variant="outline" size="sm" onClick={()=>onNavigate("checkin",{doctorId:doctor.id})}>Check-in</Button>
                      <Button variant="ghost" size="sm" onClick={()=>onCancelAppointment(a.id)}>Cancelar</Button>
                    </div>
                  </div>
                );
              })
            ) : (
              <p className="text-sm text-slate-500">No tenes turnos reservados.</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

// ------------------------------------------------------------
// Doctor detail (for patients): profile + reviews (reads from DOCTORS)
// ------------------------------------------------------------
function DoctorDetailScreen({ doctorId, onBack, doctors, clinicRatings }:{ doctorId:string; onBack:()=>void; doctors: Doctor[]; clinicRatings: Record<string, number>; }){
  const d = doctors.find(x=>x.id===doctorId);
  if(!d){ return (<div className="p-4"><Button variant="outline" onClick={onBack}>← Volver</Button><p className="mt-3 text-sm text-slate-500">Doctor no encontrado.</p></div>); }
  const clinic = CLINICS.find(c=>c.id===d.clinicId);
  const clinicRating = clinic ? clinicRatings[clinic.id] ?? clinic.rating : undefined;
  const reviews = ({} as any)[doctorId] || [];
  const specName=(id:string)=>SPECIALTIES.find(s=>s.id===id)?.name||id;
  return (
    <div className="p-4 max-w-3xl mx-auto">
      <Button variant="outline" onClick={onBack}>← Volver</Button>
      <Card className="border-2 mt-4">
        <CardHeader><CardTitle className="flex items-center justify-between"><span>{d.name} • {specName(d.specialty)}</span><span className="flex items-center gap-1 text-amber-500 text-sm"><Star className="w-4 h-4"/>{d.rating.toFixed(1)}</span></CardTitle></CardHeader>
        <CardContent className="space-y-2 text-sm text-slate-600">
          <div>{clinic?.name} • {clinic?.address}</div>
          {clinicRating !== undefined && <div className="text-xs text-slate-500">Clínica promedio: {clinicRating.toFixed(1)}</div>}
          <Separator/>
          <div className="font-medium">Reseñas</div>
          {reviews.length===0 && <div className="text-slate-500">Aún no hay reseñas.</div>}
        </CardContent>
      </Card>
    </div>
  );
}

// ------------------------------------------------------------
// Check-in screen → modal “¿Querés calificar?”
// ------------------------------------------------------------
function CheckInScreen({ doctorId, onAskReview, onBackHome, doctors }:{ doctorId:string; onAskReview:(p:{doctorId:string})=>void; onBackHome:()=>void; doctors: Doctor[] }){
  const d = doctors.find(x=>x.id===doctorId);
  const [open,setOpen]=useState(false);
  useEffect(()=>{ setOpen(false); },[doctorId]);
  return (
    <div className="p-4 max-w-3xl mx-auto">
      <Button variant="outline" onClick={onBackHome}>← Inicio</Button>
      <Card className="border-2 mt-4">
        <CardHeader><CardTitle className="flex items-center gap-2"><Navigation className="w-5 h-5"/> Check‑in</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-slate-600">Cuando estés en la puerta, presioná el botón para avisar a tu doctor.</p>
          <Button className="gap-2" onClick={()=>setOpen(true)}><span>Ya llegué</span></Button>
          {d && <p className="text-xs text-slate-500">Turno con: <b>{d.name}</b></p>}
        </CardContent>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>¿Querés calificar a tu doctor?</DialogTitle>
            <DialogDescription>Tu opinión ayuda a mejorar la atención. Podés hacerlo ahora o más tarde.</DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={()=>{ setOpen(false); onBackHome(); }}>Después</Button>
            <Button onClick={()=>{ setOpen(false); onAskReview({ doctorId }); }}>Calificar ahora</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ------------------------------------------------------------
// Doctor dashboard
// ------------------------------------------------------------
function DoctorHome({ session, onNavigate, onSelectDoctor, onToast, doctors }:{ session:DoctorSession; onNavigate:(r:string,p?:any)=>void; onSelectDoctor:(id:string)=>void; onToast:(message:string)=>void; doctors: Doctor[] }){
  const [selectedDoctor, setSelectedDoctor] = useState(session.doctorId);

  useEffect(()=>{ setSelectedDoctor(session.doctorId); },[session.doctorId]);

  const doctor = doctors.find(d=>d.id===selectedDoctor) ?? doctors[0];
  const clinic = doctor ? CLINICS.find(c=>c.id===doctor.clinicId) : null;

  const [schedule, setSchedule] = useState(() => DOCTOR_DAY_SCHEDULE.filter(item=>item.doctorId===doctor?.id));
  useEffect(()=>{
    setSchedule(DOCTOR_DAY_SCHEDULE.filter(item=>item.doctorId===doctor?.id));
  },[doctor?.id]);

  const waitingPatients = useMemo(()=>schedule.filter(item=>item.status==='waiting'),[schedule]);
  const finishedPatients = useMemo(()=>schedule.filter(item=>item.status==='done'),[schedule]);
  const activePatient = useMemo(()=>schedule.find(item=>item.status==='in_consult') ?? null,[schedule]);
  const totalPatients = schedule.length;
  const avgWait = waitingPatients.length ? Math.round(waitingPatients.reduce((acc,item)=>acc+item.checkInMinutes,0)/waitingPatients.length) : 0;
  const occupancy = totalPatients ? Math.round(((totalPatients - waitingPatients.length)/totalPatients)*100) : 0;
  const nextWaiting = waitingPatients[0] ?? null;

  const handleSelectDoctor = (value:string)=>{
    setSelectedDoctor(value);
    onSelectDoctor(value);
  };

  const markConsultAsDone = ()=>{
    if(!activePatient){ onToast('No hay una consulta en curso'); return; }
    setSchedule(prev=>prev.map<ScheduleEntry>(item=>item.id===activePatient.id ? { ...item, status:'done' } : item));
    onToast(`Consulta de ${activePatient.patientName} finalizada`);
  };

  const callNextPatient = ()=>{
    setSchedule(prev=>{
      let updated = prev.map<ScheduleEntry>(item=>item.status==='in_consult' ? { ...item, status:'done' } : item);
      const nextIndex = updated.findIndex(item=>item.status==='waiting');
      if(nextIndex===-1){
        onToast('No hay pacientes en espera');
        return updated;
      }
      const nextEntry: ScheduleEntry = { ...updated[nextIndex], status:'in_consult' };
      updated = updated.map<ScheduleEntry>((item, idx)=> idx===nextIndex ? nextEntry : item);
      onToast(`Llamaste a ${nextEntry.patientName}`);
      return updated;
    });
  };

  const markNoShow = (id:string)=>{
    const entry = schedule.find(item=>item.id===id);
    setSchedule(prev=>prev.map<ScheduleEntry>(item=>item.id===id ? { ...item, status:'cancelled' } : item));
    if(entry){ onToast(`${entry.patientName} marcado como ausente`); }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-4">
          <div className="flex items-center gap-3">
            <div className="rounded-full bg-primary/10 p-2">
              <Stethoscope className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Agenda del día</p>
              <h1 className="text-xl font-semibold">{doctor?.name ?? 'Doctor sin asignar'}</h1>
              {clinic && <p className="text-xs text-muted-foreground">{clinic.name}</p>}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm"><User className="mr-2 h-4 w-4" />{doctor?.name ?? 'Seleccionar doctor'}</Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuRadioGroup value={selectedDoctor} onValueChange={handleSelectDoctor}>
                  {doctors.map(doc=>(
                    <DropdownMenuRadioItem key={doc.id} value={doc.id}>{doc.name}</DropdownMenuRadioItem>
                  ))}
                </DropdownMenuRadioGroup>
              </DropdownMenuContent>
            </DropdownMenu>
            <Button variant="ghost" size="sm" onClick={()=>onNavigate('logout')}>
              <LogOut className="mr-2 h-4 w-4" /> Salir
            </Button>
          </div>
        </div>
      </header>


      <main className="mx-auto max-w-6xl px-4 py-6 space-y-6">
        <section className="grid gap-4 md:grid-cols-3">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Pacientes en espera</CardTitle>
              <Clock className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-semibold">{waitingPatients.length}</div>
              <p className="text-xs text-muted-foreground">Promedio de espera {avgWait} min</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Consultas completadas</CardTitle>
              <CheckCircle2 className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-semibold">{finishedPatients.length}</div>
              <p className="text-xs text-muted-foreground">{totalPatients ? Math.round((finishedPatients.length/totalPatients)*100) : 0}% del día</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Ocupación consultorio</CardTitle>
              <Activity className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-semibold">{occupancy}%</div>
              <p className="text-xs text-muted-foreground">Total turnos hoy {totalPatients}</p>
            </CardContent>
          </Card>
        </section>

        <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
          <Card>
            <CardHeader className="flex items-center justify-between">
              <div>
                <CardTitle>Agenda de hoy</CardTitle>
                <CardDescription>Gestioná el orden de llegada y el avance de las consultas.</CardDescription>
              </div>
              <div className="flex gap-2">
                <Button variant="secondary" size="sm" onClick={callNextPatient} disabled={waitingPatients.length===0}>
                  Llamar siguiente
                </Button>
                <Button variant="outline" size="sm" onClick={markConsultAsDone}>
                  Finalizar actual
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {schedule.map(item=>(
                <div key={item.id} className="flex flex-col gap-3 rounded-lg border p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold">{item.patientName}</span>
                      <Badge variant={STATUS_BADGE_VARIANT[item.status]}>{STATUS_LABEL[item.status]}</Badge>
                    </div>
                    <p className="text-sm text-muted-foreground">{item.slot} hs • {item.reason}</p>
                    <p className="text-xs text-muted-foreground">{item.room} • espera {item.checkInMinutes} min{item.notes ? ` • ${item.notes}` : ""}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    {item.status==='in_consult' && (
                      <Button size="sm" onClick={markConsultAsDone}>Finalizar</Button>
                    )}
                    {item.status==='waiting' && (
                      <Button size="sm" variant="ghost" onClick={()=>markNoShow(item.id)}>No se presentó</Button>
                    )}
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          <div className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Consulta en curso</CardTitle>
                <CardDescription>{activePatient ? 'Paciente dentro del consultorio' : 'No hay consultas activas'}</CardDescription>
              </CardHeader>
              <CardContent>
                {activePatient ? (
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <Badge variant="default">En consultorio</Badge>
                      <span className="font-medium">{activePatient.patientName}</span>
                    </div>
                    <p className="text-sm text-muted-foreground">Motivo: {activePatient.reason}</p>
                    <p className="text-xs text-muted-foreground">Sala {activePatient.room}</p>
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">Aún no llamaste al primer paciente.</p>
                )}
              </CardContent>
              <CardFooter>
                <Button variant="outline" size="sm" className="w-full" onClick={callNextPatient}>Iniciar próxima consulta</Button>
              </CardFooter>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Próximo en fila</CardTitle>
                <CardDescription>{nextWaiting ? 'Paciente listo para ingresar' : 'Sin pacientes esperando'}</CardDescription>
              </CardHeader>
              <CardContent>
                {nextWaiting ? (
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <Users className="h-4 w-4 text-muted-foreground" />
                      <span className="font-medium">{nextWaiting.patientName}</span>
                    </div>
                    <p className="text-sm text-muted-foreground">Motivo: {nextWaiting.reason}</p>
                    <p className="text-xs text-muted-foreground">Esperando hace {nextWaiting.checkInMinutes} min</p>
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">Todos los pacientes fueron atendidos.</p>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
}

// ------------------------------------------------------------
// Clinic dashboard
// ------------------------------------------------------------
function ClinicDashboard({ session, onNavigate, onSelectClinic, onToast, doctors }:{ session:ClinicSession; onNavigate:(r:string,p?:any)=>void; onSelectClinic:(id:string)=>void; onToast:(message:string)=>void; doctors: Doctor[] }){
  const [clinics, setClinics] = useState(CLINICS);
  const [clinicId, setClinicId] = useState(session.clinicId);
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [newClinicName, setNewClinicName] = useState("");
  const [newClinicAddress, setNewClinicAddress] = useState("");
  const [formError, setFormError] = useState("");

  useEffect(()=>{ setClinicId(session.clinicId); },[session.clinicId]);

  const clinic = clinics.find(c=>c.id===clinicId) ?? clinics[0];
  const clinicDoctors = useMemo(()=> clinic ? doctors.filter(doc=>doc.clinicId===clinic.id) : [],[clinic?.id, doctors]);
  const agenda = useMemo(()=> clinic ? DOCTOR_DAY_SCHEDULE.filter(item=>item.clinicId===clinic.id) : [],[clinic?.id]);

  if(!clinic){ return null; }

  const waitingCount = agenda.filter(item=>item.status==='waiting').length;
  const inConsultCount = agenda.filter(item=>item.status==='in_consult').length;
  const doneCount = agenda.filter(item=>item.status==='done').length;
  const totalAppointments = agenda.length;
  const avgWait = waitingCount ? Math.round(agenda.filter(item=>item.status==='waiting').reduce((acc,item)=>acc+item.checkInMinutes,0)/waitingCount) : 0;
  const alerts = agenda.filter(item=>item.status==='waiting' && item.checkInMinutes>20);
  const satisfaction = clinicDoctors.length ? (clinicDoctors.reduce((acc,doc)=>acc+doc.rating,0)/clinicDoctors.length).toFixed(1) : '4.5';

  const handleSelectClinic = (value:string)=>{
    setClinicId(value);
    onSelectClinic(value);
  };

  const handleDialogChange = (open:boolean)=>{
    setIsAddDialogOpen(open);
    if(!open){
      setNewClinicName("");
      setNewClinicAddress("");
      setFormError("");
    }
  };

  const handleCreateClinic = ()=>{
    const name=newClinicName.trim();
    const address=newClinicAddress.trim();
    if(!name || !address){
      setFormError("Completa todos los campos");
      return;
    }
    setFormError("");
    const newClinicId='cl-'+Date.now().toString();
    const newClinic={
      id:newClinicId,
      name,
      address,
      distanceKm:0,
      rating:4.5,
      specialties:[],
    };
    setClinics(prev=>[...prev,newClinic]);
    setClinicId(newClinicId);
    onSelectClinic(newClinicId);
    handleDialogChange(false);
    onToast("Nueva clinica agregada");
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-4">
          <div className="flex items-center gap-3">
            <div className="rounded-full bg-primary/10 p-2">
              <Building2 className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Panel de gestión</p>
              <h1 className="text-xl font-semibold">{clinic.name}</h1>
              <p className="text-xs text-muted-foreground">{clinic.address}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={()=>handleDialogChange(true)}>
              Agregar nueva clinica
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm"><User className="mr-2 h-4 w-4" />{clinic.name}</Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-64">
                <DropdownMenuRadioGroup value={clinicId} onValueChange={handleSelectClinic}>
                  {clinics.map(cl=>(
                    <DropdownMenuRadioItem key={cl.id} value={cl.id}>{cl.name}</DropdownMenuRadioItem>
                  ))}
                </DropdownMenuRadioGroup>
              </DropdownMenuContent>
            </DropdownMenu>
            <Button variant="ghost" size="sm" onClick={()=>onNavigate('logout')}>
              <LogOut className="mr-2 h-4 w-4" /> Salir
            </Button>
          </div>
        </div>
      </header>

      <Dialog open={isAddDialogOpen} onOpenChange={handleDialogChange}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Agregar clinica</DialogTitle>
            <DialogDescription>Ingresa los datos de la nueva clinica.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <Input
              placeholder="Nombre de la clinica"
              value={newClinicName}
              onChange={e=>{ setNewClinicName(e.target.value); if(formError) setFormError(""); }}
            />
            <Input
              placeholder="Domicilio"
              value={newClinicAddress}
              onChange={e=>{ setNewClinicAddress(e.target.value); if(formError) setFormError(""); }}
            />
            {formError && <p className="text-xs text-destructive">{formError}</p>}
          </div>
          <DialogFooter className="gap-2 sm:justify-end">
            <Button variant="outline" onClick={()=>handleDialogChange(false)}>Cancelar</Button>
            <Button onClick={handleCreateClinic}>Guardar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <main className="mx-auto max-w-6xl px-4 py-6 space-y-6">
        <section className="grid gap-4 md:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Turnos hoy</CardTitle>
              <CalendarDays className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-semibold">{totalAppointments}</div>
              <p className="text-xs text-muted-foreground">{inConsultCount} en curso • {doneCount} finalizados</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Profesionales</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-semibold">{clinicDoctors.length}</div>
              <p className="text-xs text-muted-foreground">Satisfacción promedio {satisfaction}</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Espera promedio</CardTitle>
              <Clock className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-semibold">{avgWait} min</div>
              <p className="text-xs text-muted-foreground">{waitingCount} pacientes aguardando</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Alertas</CardTitle>
              <AlertCircle className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-semibold">{alerts.length}</div>
              <p className="text-xs text-muted-foreground">Pacientes con espera mayor a 20 min</p>
            </CardContent>
          </Card>
        </section>

        <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
          <Card>
            <CardHeader>
              <CardTitle>Agenda por profesional</CardTitle>
              <CardDescription>Estado de los turnos asignados en el día.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {clinicDoctors.map(doc=>{
                const docSlots = agenda.filter(item=>item.doctorId===doc.id);
                return (
                  <div key={doc.id} className="rounded-lg border p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="font-semibold">{doc.name}</p>
                        <p className="text-xs text-muted-foreground">{SPECIALTIES.find(s=>s.id===doc.specialty)?.name ?? 'Especialidad'}</p>
                      </div>
                      <Badge variant="outline">{docSlots.length} turnos</Badge>
                    </div>
                    <div className="mt-3 space-y-2">
                      {docSlots.slice(0,3).map(slot=>(
                        <div key={slot.id} className="flex flex-wrap items-center justify-between gap-2 rounded-md bg-slate-50 px-3 py-2">
                          <div>
                            <p className="text-sm font-medium">{slot.patientName}</p>
                            <p className="text-xs text-muted-foreground">{slot.slot} hs • {slot.reason}</p>
                          </div>
                          <Badge variant={STATUS_BADGE_VARIANT[slot.status]}>{STATUS_LABEL[slot.status]}</Badge>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </CardContent>
          </Card>

          <div className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Alertas de espera</CardTitle>
                <CardDescription>Priorizar pacientes con esperas elevadas.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {alerts.length===0 && <p className="text-sm text-muted-foreground">Sin alertas activas.</p>}
                {alerts.map(alert=>(
                  <div key={alert.id} className="rounded-md border border-amber-300 bg-amber-50 p-3 text-sm">
                    <div className="flex items-center gap-2 font-medium"><AlertCircle className="h-4 w-4 text-amber-500" /> {alert.patientName}</div>
                    <p className="text-xs text-muted-foreground">Esperando {alert.checkInMinutes} min • {alert.reason}</p>
                  </div>
                ))}
              </CardContent>
              <CardFooter>
                <Button variant="secondary" size="sm" className="w-full" onClick={()=>onToast('Recordatorio enviado al equipo de recepción')}>
                  Enviar recordatorio a recepción
                </Button>
              </CardFooter>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Indicadores rápidos</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <div className="flex items-center justify-between">
                  <span>Ocupación consultorios</span>
                  <span className="font-medium">{totalAppointments ? Math.min(100, inConsultCount * 33) : 0}%</span>
                </div>
                <div className="flex items-center justify-between">
                  <span>No shows hoy</span>
                  <span className="font-medium">{agenda.filter(item=>item.status==='cancelled').length}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Pacientes derivados</span>
                  <span className="font-medium">3</span>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
}

// ------------------------------------------------------------
// Rate doctor screen
// ------------------------------------------------------------
function RateDoctorScreen({ doctorId, onCancel, onSubmitted, doctors }:{ doctorId:string; onCancel:()=>void; onSubmitted:(rating:number)=>void; doctors: Doctor[] }){
  const d = doctors.find(x=>x.id===doctorId);
  const [stars,setStars]=useState(0);
  const [text,setText]=useState("");
  const [error,setError]=useState("");
  if(!d){ return (<div className="p-4"><Button variant="outline" onClick={onCancel}>← Volver</Button><p className="mt-3 text-sm text-slate-500">Doctor no encontrado.</p></div>); }
  return (
    <div className="p-4 max-w-3xl mx-auto">
      <Button variant="outline" onClick={onCancel}>← Volver</Button>
      <Card className="border-2 mt-4">
        <CardHeader><CardTitle className="flex items-center gap-2"><Star className="w-5 h-5"/> Calificar a {d.name}</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-2 items-center">
            {[1,2,3,4,5].map(n=> (
              <button key={n} onClick={()=>setStars(n)} className={cn("p-2 rounded-md border", stars>=n?"text-amber-500 border-amber-300":"text-slate-400 border-slate-200")}>
                <Star className="w-5 h-5"/>
              </button>
            ))}
            <span className="text-sm text-slate-600 ml-2">{stars? `${stars}/5` : "Seleccioná una puntuación"}</span>
          </div>
          <Textarea placeholder="Contanos tu experiencia (opcional)" value={text} onChange={e=>setText(e.target.value)} />
          <div className="flex gap-2">
            <Button variant="outline" onClick={onCancel}>Cancelar</Button>
            <Button onClick={()=>{
              if(stars===0){
                setError("Elegí una puntuación antes de enviar");
                return;
              }
              setError("");
              onSubmitted(stars);
            }}>Enviar</Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// ------------------------------------------------------------
// Root App
// ------------------------------------------------------------
export default function App(){
  const [session,setSession]=useState<Session|null>(null);
  const [route,setRoute]=useState("home");
  const [appointments,setAppointments]=useState<Appointment[]>(()=>APPOINTMENTS_seed.map(a=>({...a})));
  const [routeParams,setRouteParams]=useState<any>({});
  const [doctorRatings, setDoctorRatings] = useState<Record<string, DoctorRatingStats>>(() => {
    const initial: Record<string, DoctorRatingStats> = {};
    DOCTORS.forEach(doc => {
      initial[doc.id] = { sum: doc.rating, count: 1 };
    });
    return initial;
  });
  const doctors = useMemo(() => DOCTORS.map(doc => {
    const stats = doctorRatings[doc.id];
    if(!stats || stats.count === 0){
      return doc;
    }
    return { ...doc, rating: stats.sum / stats.count };
  }), [doctorRatings]);
  const clinicRatings = useMemo(() => {
    const totals: Record<string, { sum: number; count: number }> = {};
    doctors.forEach(doc => {
      if(!totals[doc.clinicId]){
        totals[doc.clinicId] = { sum: 0, count: 0 };
      }
      totals[doc.clinicId].sum += doc.rating;
      totals[doc.clinicId].count += 1;
    });
    const averages: Record<string, number> = {};
    Object.entries(totals).forEach(([clinicId, value]) => {
      if(value.count){
        averages[clinicId] = value.sum / value.count;
      }
    });
    return averages;
  }, [doctors]);
  const [toast,setToast]=useState("");
  const toastTimer=useRef<number|null>(null);

  useEffect(()=>{
    return ()=>{
      if(typeof window!=="undefined" && toastTimer.current){
        window.clearTimeout(toastTimer.current);
      }
    };
  },[]);

  function showToast(message:string){
    setToast(message);
    if(typeof window!=="undefined"){
      if(toastTimer.current){ window.clearTimeout(toastTimer.current); }
      toastTimer.current=window.setTimeout(()=>setToast(""),2500);
    }
  }

  function onLogout(){setSession(null);setRoute("home");setRouteParams({});setAppointments(APPOINTMENTS_seed.map(a=>({...a})));}

  function onAuth({role,email}:{role:"patient"|"doctor"|"clinic";email:string}){
    if(role==="patient"){
      setSession({role,email});
      setAppointments(APPOINTMENTS_seed.map(a=>({...a})));
    }else if(role==="doctor"){
      const fallback=DOCTORS[0]?.id ?? "d1";
      const doctorId=inferDoctorIdFromEmail(email) ?? fallback;
      setSession({role:"doctor",email,doctorId});
    }else{
      const fallback=CLINICS[0]?.id ?? "cl1";
      const clinicId=inferClinicIdFromEmail(email) ?? fallback;
      setSession({role:"clinic",email,clinicId});
    }
    setRoute("home");
    setRouteParams({});
  }

  function onNavigate(r:string,params:any={}){
    if(r==="logout"){onLogout();return;}
    setRoute(r);
    setRouteParams(params);
    if(typeof window!=="undefined"){
      window.scrollTo({top:0,behavior:"smooth"});
    }
  }

  const handleSelectDoctor = (doctorId:string)=>{
    setSession(prev=> prev && prev.role==="doctor" ? { ...prev, doctorId } : prev);
  };

  const handleSelectClinic = (clinicId:string)=>{
    setSession(prev=> prev && prev.role==="clinic" ? { ...prev, clinicId } : prev);
  };

  const handleDoctorRated = (doctorId:string, ratingValue:number)=>{
    if(!doctorId || ratingValue<=0){ return; }
    setDoctorRatings(prev=>{
      const existing = prev[doctorId];
      if(existing){
        return { ...prev, [doctorId]: { sum: existing.sum + ratingValue, count: existing.count + 1 } };
      }
      const base = DOCTORS.find(doc=>doc.id===doctorId)?.rating ?? ratingValue;
      return { ...prev, [doctorId]: { sum: base + ratingValue, count: 2 } };
    });
  };

  // runtime checks as lightweight tests
  if (typeof window!=="undefined"){
    console.assert(typeof AuthScreen === 'function', 'AuthScreen should be defined');
    console.assert(['home','checkin','doctor','appointments','rate','logout'].includes(route), 'Route should be a known value');
  }

  if(!session){return <AuthScreen onAuth={onAuth}/>;}

  return (
    <div className="min-h-screen bg-white">
      {/* simple toast */}
      {toast && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50">
          <div className="bg-slate-900 text-white text-sm px-4 py-2 rounded-full shadow-lg">{toast}</div>
        </div>
      )}

      {session.role==="patient" && route==="home" && (
        <PatientHome
          onNavigate={onNavigate}
          route={route}
          onAddAppointment={(appointment)=>setAppointments(prev=>[appointment,...prev])}
          doctors={doctors}
          clinicRatings={clinicRatings}
        />
      )}

      {session.role==="patient" && route==="appointments" && (

        <PatientAppointmentsScreen

          appointments={appointments}

          onNavigate={onNavigate}

          route={route}

          onCancelAppointment={(id)=>setAppointments(prev=>prev.filter(a=>a.id!==id))}
          doctors={doctors}
        />

      )}



      {session.role==="doctor" && route==="home" && (
        <DoctorHome session={session} onNavigate={onNavigate} onSelectDoctor={handleSelectDoctor} onToast={showToast} />
      )}

      {session.role==="clinic" && route==="home" && (
        <ClinicDashboard session={session} onNavigate={onNavigate} onSelectClinic={handleSelectClinic} onToast={showToast} />
      )}

      {session.role==="patient" && route==="doctor" && (
        <DoctorDetailScreen doctorId={routeParams?.doctorId} onBack={()=>onNavigate("home")} doctors={doctors} clinicRatings={clinicRatings} />
      )}

      {session.role==="patient" && route==="checkin" && (
        <CheckInScreen 
          doctorId={routeParams?.doctorId}
          onAskReview={({doctorId})=>onNavigate("rate", { doctorId })}
          onBackHome={()=>onNavigate("home")}
        />
      )}

      {session.role==="patient" && route==="rate" && (
        <RateDoctorScreen 
          doctorId={routeParams?.doctorId}
          onCancel={()=>onNavigate("home")}
          onSubmitted={(value)=>{ if(routeParams?.doctorId){ handleDoctorRated(routeParams.doctorId, value); } showToast("¡Gracias por calificar!"); onNavigate("home"); }}
        />
      )}
    </div>
  );
}










