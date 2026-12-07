import {firestore} from '../config/firebase.js';
import {FieldValue} from 'firebase-admin/firestore';
export async function writeAudit(user,accion,modulo,descripcion,entidadId=null){
 await firestore.collection('logs_actividad').add({usuario_id:user.id,usuario_nombre:user.nombre,rol:user.rol,accion,modulo,descripcion,entidad_id:entidadId?String(entidadId):'',fecha:FieldValue.serverTimestamp()});
}
export async function createNotification({titulo,mensaje,tipo='general',destinatarioId=''}){
 await firestore.collection('notificaciones').add({destinatario_id:destinatarioId,titulo,mensaje,tipo,leida:false,fecha_creacion:FieldValue.serverTimestamp()});
}
