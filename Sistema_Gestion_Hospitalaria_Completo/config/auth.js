import 'dotenv/config';
import {createClient} from '@supabase/supabase-js';
const url=process.env.SUPABASE_URL, publishableKey=process.env.SUPABASE_PUBLISHABLE_KEY;
if(!url||!publishableKey) throw new Error('Configura SUPABASE_URL y SUPABASE_PUBLISHABLE_KEY en .env');
export const authClient=createClient(url,publishableKey,{auth:{autoRefreshToken:false,persistSession:false}});
