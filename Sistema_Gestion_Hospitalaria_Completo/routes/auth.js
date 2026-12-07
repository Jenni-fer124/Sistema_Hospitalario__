import {Router} from 'express';
import {authClient} from '../config/auth.js';
import {supabaseAdmin} from '../config/supabase.js';
import {authenticate,normalizeRole} from '../middleware/auth.js';
const r=Router();
r.post('/login',async(req,res)=>{
 try{
  const {email,password}=req.body||{};
  if(!email||!password)return res.status(400).json({error:'Correo y contraseña son obligatorios.'});
  const {data,error}=await authClient.auth.signInWithPassword({email,password});
  if(error||!data?.session||!data?.user)return res.status(401).json({error:'Correo o contraseña incorrectos.'});
  const {data:p,error:pe}=await supabaseAdmin.from('usuarios').select('auth_user_id,nombre,rol,activo').eq('auth_user_id',data.user.id).maybeSingle();
  if(pe)throw pe;
  if(!p||p.activo!==true)return res.status(403).json({error:'El usuario existe en Authentication, pero no tiene un perfil activo en public.usuarios.'});
  res.json({access_token:data.session.access_token,user:{id:data.user.id,email:data.user.email,nombre:p.nombre,rol:normalizeRole(p.rol)}});
 }catch(e){console.error('Error de inicio de sesión:',e);res.status(500).json({error:'No fue posible iniciar sesión. Revisa la tabla usuarios y las credenciales de Supabase.'});}
});
r.get('/me',authenticate,(req,res)=>res.json({user:req.user}));
export default r;
