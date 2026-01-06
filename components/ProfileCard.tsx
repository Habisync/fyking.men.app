import Image from 'next/image'
import { distanceBand } from '@/lib/geo'
export type ProfileCardData = {
  id:string; name:string; bio?:string; area?:string; meters?:number; tags?:string[]; online?:boolean; avatar?:string
}
export function ProfileCard({ d }: { d: ProfileCardData }) {
  return (
    <div className="rounded-2xl overflow-hidden bg-[#13151f] shadow-card">
      <div className="relative h-44">
        <Image src={d.avatar || 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?q=80&w=800&auto=format&fit=crop'} alt={d.name} fill className="object-cover"/>
        {d.online && <span className="absolute top-3 left-3 text-xs bg-green-500 text-black px-2 py-1 rounded-full">Online</span>}
      </div>
      <div className="p-4 space-y-1">
        <div className="text-lg font-extrabold">{d.name}</div>
        <div className="text-white/70">{d.area} {distanceBand(d.meters)}</div>
        {d.bio && <p className="text-white/70 line-clamp-2">{d.bio}</p>}
        <div className="mt-2 flex flex-wrap gap-2">
          {(d.tags||[]).slice(0,3).map(t=>(<span key={t} className="px-2 py-0.5 rounded-full bg-white/10 text-sm">{t}</span>))}
        </div>
      </div>
    </div>
  )
}
