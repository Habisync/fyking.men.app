import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
export async function POST(req: Request){
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if(!user) return NextResponse.json({ error:'unauthorized' }, { status:401 })
  const payload = await req.json()
  const { error } = await supabase.from('events').insert({ host:user.id, ...payload })
  if (error) return NextResponse.json({ error:error.message }, { status:500 })
  return NextResponse.json({ ok:true })
}
