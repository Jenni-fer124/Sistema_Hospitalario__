import {authClient} from '../config/auth.js';
import {supabaseAdmin} from '../config/supabase.js';
export function normalizeRole(role=''){
 const value=String(role).trim().toLowerCase();
 if(['admin','administrador','administrator'].includes(value))return 'administrador';
 if(['medico','médico','doctor'].includes(value))return 'medico';
 if(['recepcion','recepción','recepcionista'].includes(value))return 'recepcion';
 return value;
}
export async function authenticate(req,res,next){
 try{
  const header=req.headers.authorization||'',token=header.startsWith('Bearer ')?header.slice(7):null;
  if(!token)return res.status(401).json({error:'Inicia sesión para continuar.'});
  const {data,error}=await authClient.auth.getUser(token);
  if(error||!data?.user)return res.status(401).json({error:'La sesión no es válida o ha expirado.'});
  const {data:profile,error:pe}=await supabaseAdmin.from('usuarios').select('auth_user_id,nombre,rol,activo').eq('auth_user_id',data.user.id).maybeSingle();
  if(pe)throw pe;
  if(!profile||profile.activo!==true)return res.status(403).json({error:'La cuenta no tiene un perfil activo autorizado.'});
  req.user={id:data.user.id,email:data.user.email,nombre:profile.nombre,rol:normalizeRole(profile.rol)};
  next();
 }catch(e){console.error('Error al validar sesión:',e);res.status(500).json({error:'No fue posible validar la sesión. Revisa la configuración del servidor.'});}
}
