import {Router} from 'express';
import {supabaseAdmin} from '../config/supabase.js';
import {firestore} from '../config/firebase.js';
import {writeAudit,createNotification} from '../services/audit.js';
const r=Router();
const R={
 pacientes:{table:'pacientes',id:'id_paciente',fields:['nombres','apellidos','fecha_nacimiento','sexo','telefono','correo','direccion'],order:'created_at'},
 especialidades:{table:'especialidades',id:'id_especialidad',fields:['nombre','descripcion'],order:'nombre'},
 medicos:{table:'medicos',id:'id_medico',fields:['nombres','apellidos','cedula_profesional','correo','telefono','id_especialidad','activo'],order:'created_at'},
 citas:{table:'citas_medicas',id:'id_cita',fields:['id_paciente','id_medico','fecha_hora','motivo','estado','observaciones'],order:'fecha_hora'},
 historial:{table:'historial_clinico',id:'id_registro',fields:['id_paciente','id_medico','id_cita','fecha_registro','diagnostico','tratamiento','notas'],order:'fecha_registro'}
};
const clean=(body,fields)=>Object.fromEntries(fields.filter(k=>Object.hasOwn(body||{},k)).map(k=>[k,body[k]]));
const fail=(res,e,status=400)=>{console.error('Error API:',e);return res.status(status).json({error:e?.message||'No se pudo completar la operación.'});};
async function audit(user,a,m,d,id=null){try{await writeAudit(user,a,m,d,id)}catch(e){console.error('No se pudo guardar log en Firestore:',e)}}
r.get('/dashboard',async(_q,s)=>{try{
 const counts={};for(const [k,c] of Object.entries(R)){const {count,error}=await supabaseAdmin.from(c.table).select('*',{count:'exact',head:true});if(error)throw error;counts[k]=count??0;}
 const {data,error}=await supabaseAdmin.from('citas_medicas').select('id_cita,fecha_hora,estado,motivo').gte('fecha_hora',new Date().toISOString()).order('fecha_hora').limit(5);if(error)throw error;
 s.json({counts,upcoming:data||[]});
 }catch(e){fail(s,e,500)}});
for(const [key,c] of Object.entries(R)){
 r.get('/'+key,async(_q,s)=>{try{const {data,error}=await supabaseAdmin.from(c.table).select('*').order(c.order,{ascending:key==='especialidades'});if(error)throw error;s.json(data||[])}catch(e){fail(s,e,500)}});
 r.post('/'+key,async(q,s)=>{try{
  const p=clean(q.body,c.fields);if(key==='historial'&&!p.fecha_registro)p.fecha_registro=new Date().toISOString();
  if(!Object.keys(p).length)return s.status(400).json({error:'No se recibieron campos válidos.'});
  const {data,error}=await supabaseAdmin.from(c.table).insert(p).select('*').single();if(error)throw error;
  await audit(q.user,'CREATE',key,`Se creó un registro en ${key}.`,data[c.id]);s.status(201).json(data);
 }catch(e){fail(s,e)}});
 r.put('/'+key+'/:id',async(q,s)=>{try{
  const p=clean(q.body,c.fields);if(!Object.keys(p).length)return s.status(400).json({error:'No se recibieron campos válidos para actualizar.'});
  const {data,error}=await supabaseAdmin.from(c.table).update(p).eq(c.id,q.params.id).select('*').maybeSingle();if(error)throw error;
  if(!data)return s.status(404).json({error:'No se encontró el registro que deseas actualizar.'});
  await audit(q.user,'UPDATE',key,`Se actualizó un registro en ${key}.`,data[c.id]);s.json(data);
 }catch(e){fail(s,e)}});
 r.delete('/'+key+'/:id',async(q,s)=>{if(q.user.rol!=='administrador')return s.status(403).json({error:'Solo el administrador puede eliminar registros.'});try{
  const {data,error}=await supabaseAdmin.from(c.table).delete().eq(c.id,q.params.id).select(c.id).maybeSingle();if(error)throw error;
  if(!data)return s.status(404).json({error:'No se encontró el registro que deseas eliminar.'});
  await audit(q.user,'DELETE',key,`Se eliminó un registro de ${key}.`,data[c.id]);s.json({message:'Registro eliminado.'});
 }catch(e){fail(s,e)}});
}
r.get('/logs',async(_q,s)=>{try{const snap=await firestore.collection('logs_actividad').orderBy('fecha','desc').limit(100).get();s.json(snap.docs.map(d=>({id:d.id,...d.data()})))}catch(e){fail(s,e,500)}});
r.get('/notificaciones',async(q,s)=>{try{const snap=await firestore.collection('notificaciones').orderBy('fecha_creacion','desc').limit(100).get();s.json(snap.docs.map(d=>({id:d.id,...d.data()})).filter(x=>!x.destinatario_id||x.destinatario_id===q.user.id))}catch(e){fail(s,e,500)}});
r.post('/notificaciones',async(q,s)=>{try{const {titulo,mensaje,tipo='general',destinatario_id=''}=q.body||{};if(!String(titulo||'').trim()||!String(mensaje||'').trim())return s.status(400).json({error:'El título y el mensaje son obligatorios.'});await createNotification({titulo:String(titulo).trim(),mensaje:String(mensaje).trim(),tipo,destinatarioId:destinatario_id});await audit(q.user,'CREATE','notificaciones','Se creó una notificación.');s.status(201).json({message:'Notificación creada.'})}catch(e){fail(s,e)}});
export default r;
