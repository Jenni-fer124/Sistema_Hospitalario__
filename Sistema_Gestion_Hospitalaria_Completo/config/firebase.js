import 'dotenv/config';
import {readFileSync} from 'node:fs';
import {resolve, dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {getApps, initializeApp, cert} from 'firebase-admin/app';
import {getFirestore} from 'firebase-admin/firestore';
if (!process.env.FIREBASE_SERVICE_ACCOUNT) throw new Error('Configura FIREBASE_SERVICE_ACCOUNT en .env');
const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const serviceAccountPath = resolve(projectRoot, process.env.FIREBASE_SERVICE_ACCOUNT);
let serviceAccount;
try { serviceAccount = JSON.parse(readFileSync(serviceAccountPath, 'utf8')); }
catch (e) { throw new Error(`No se pudo cargar la cuenta de servicio Firebase (${serviceAccountPath}). Verifica la ruta y el JSON. ${e.message}`); }
const app = getApps().length ? getApps()[0] : initializeApp({credential: cert(serviceAccount)});
export const firestore = getFirestore(app);
