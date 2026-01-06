import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
export async function GET(req: Request){
  const supabase = await createClient()
  const { searchParams } = new URL(req.url)
  const cursor = searchParams.get('cursor')
  const limit = 20
  let q = supabase.from('profiles')
    .select('id, display_name, bio, city, region, country, location, incognito, tribes, practices, updated_at')
    .order('updated_at', { ascending: false })
    .limit(limit)
  if (cursor) q = q.lt('updated_at', cursor)
  const { data, error } = await q
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  const items = (data||[]).map((p:any)=>({
    id: p.id, name: p.display_name || 'User', bio: p.bio || '',
    area: [p.city,p.region].filter(Boolean).join(', '),
    meters: undefined, tags: (p.tribes||[]).slice(0,2), online: false
  }))
  const nextCursor = data?.length===limit ? data[data.length-1].updated_at : undefined
  return NextResponse.json({ items, nextCursor })
}
