import 'dotenv/config';
import {createClient} from '@supabase/supabase-js';
const url=process.env.SUPABASE_URL, secretKey=process.env.SUPABASE_SECRET_KEY;
if(!url||!secretKey) throw new Error('Configura SUPABASE_URL y SUPABASE_SECRET_KEY en .env');
export const supabaseAdmin=createClient(url,secretKey,{auth:{autoRefreshToken:false,persistSession:false}});
