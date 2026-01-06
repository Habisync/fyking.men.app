import { NextResponse } from 'next/server'
import { revalidateTag, revalidatePath } from 'next/cache'

// Next.js 16: Advanced cache invalidation API
export async function POST(req: Request) {
  try {
    const { tag, path, secret } = await req.json()
    
    // Verify secret for security
    if (secret !== process.env.REVALIDATE_SECRET) {
      return NextResponse.json({ error: 'Invalid secret' }, { status: 401 })
    }
    
    const results: string[] = []
    
    // Revalidate by tag
    if (tag) {
      if (Array.isArray(tag)) {
        tag.forEach(t => revalidateTag(t, 'cache'))
        results.push(`Tags revalidated: ${tag.join(', ')}`)
      } else {
        revalidateTag(tag, 'cache')
        results.push(`Tag revalidated: ${tag}`)
      }
    }
    
    // Revalidate by path
    if (path) {
      if (Array.isArray(path)) {
        path.forEach(p => revalidatePath(p, 'layout'))
        results.push(`Paths revalidated: ${path.join(', ')}`)
      } else {
        revalidatePath(path, 'layout')
        results.push(`Path revalidated: ${path}`)
      }
    }
    
    return NextResponse.json({
      success: true,
      message: 'Cache revalidated successfully',
      results,
      timestamp: new Date().toISOString()
    })
    
  } catch (error) {
    console.error('Revalidation error:', error)
    return NextResponse.json(
      { error: 'Failed to revalidate cache' },
      { status: 500 }
    )
  }
}

// GET method for checking revalidation status
export async function GET() {
  return NextResponse.json({
    status: 'Revalidation API ready',
    version: '1.0.0',
    timestamp: new Date().toISOString()
  })
}
