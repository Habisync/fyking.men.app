'use client'

import { useState } from 'react'
import { useGifts, type VirtualGift } from '@/lib/hooks/use-gifts'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Coins, Gift, Sparkles, Send, Check } from 'lucide-react'

interface GiftModalProps {
  userId: string
  recipientId: string
  recipientName: string
  isOpen: boolean
  onClose: () => void
}

export function GiftModal({
  userId,
  recipientId,
  recipientName,
  isOpen,
  onClose,
}: GiftModalProps) {
  const {
    availableGifts,
    credits,
    sendGift,
    getGiftsByCategory,
  } = useGifts(userId)

  const [selectedGift, setSelectedGift] = useState<VirtualGift | null>(null)
  const [message, setMessage] = useState('')
  const [isAnonymous, setIsAnonymous] = useState(false)
  const [isSending, setIsSending] = useState(false)
  const [sent, setSent] = useState(false)

  const categories: VirtualGift['category'][] = ['flowers', 'drinks', 'romantic', 'fun', 'premium']

  const handleSend = async () => {
    if (!selectedGift) return

    setIsSending(true)
    const result = await sendGift(selectedGift.id, recipientId, {
      message: message.trim() || undefined,
      isAnonymous,
    })

    setIsSending(false)

    if (result) {
      setSent(true)
      setTimeout(() => {
        onClose()
        setSent(false)
        setSelectedGift(null)
        setMessage('')
        setIsAnonymous(false)
      }, 2000)
    }
  }

  const canAfford = (gift: VirtualGift) => (credits?.coins || 0) >= gift.price

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Gift className="h-5 w-5 text-rose-500" />
            Send a Gift to {recipientName}
          </DialogTitle>
          <DialogDescription>
            Express yourself with a virtual gift
          </DialogDescription>
        </DialogHeader>

        {sent ? (
          <div className="flex flex-col items-center justify-center py-12">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mb-4">
              <Check className="h-8 w-8 text-green-600" />
            </div>
            <h3 className="text-lg font-semibold">Gift Sent!</h3>
            <p className="text-muted-foreground">
              {isAnonymous ? 'Anonymously' : 'Your gift'} was delivered to {recipientName}
            </p>
          </div>
        ) : (
          <>
            {/* Balance */}
            <div className="flex items-center justify-between bg-accent rounded-lg p-3">
              <div className="flex items-center gap-2">
                <Coins className="h-5 w-5 text-amber-500" />
                <span className="font-medium">Your Balance</span>
              </div>
              <Badge variant="secondary" className="text-base">
                {credits?.coins || 0} coins
              </Badge>
            </div>

            {/* Gift selection */}
            <Tabs defaultValue="flowers" className="w-full">
              <TabsList className="w-full">
                {categories.map((category) => (
                  <TabsTrigger key={category} value={category} className="flex-1 capitalize">
                    {category}
                  </TabsTrigger>
                ))}
              </TabsList>

              {categories.map((category) => (
                <TabsContent key={category} value={category}>
                  <div className="grid grid-cols-4 gap-3 py-2">
                    {getGiftsByCategory(category).map((gift) => (
                      <button
                        key={gift.id}
                        onClick={() => setSelectedGift(gift)}
                        disabled={!canAfford(gift)}
                        className={`flex flex-col items-center p-3 rounded-lg border-2 transition-all ${
                          selectedGift?.id === gift.id
                            ? 'border-primary bg-primary/5'
                            : 'border-border hover:border-primary/50'
                        } ${!canAfford(gift) ? 'opacity-50 cursor-not-allowed' : ''}`}
                      >
                        <div className="relative">
                          {gift.icon_url ? (
                            <img src={gift.icon_url} alt={gift.name} className="w-10 h-10" />
                          ) : (
                            <Gift className="w-10 h-10 text-muted-foreground" />
                          )}
                          {gift.is_animated && (
                            <Sparkles className="absolute -top-1 -right-1 h-4 w-4 text-amber-500" />
                          )}
                        </div>
                        <span className="text-xs font-medium mt-1 truncate max-w-full">
                          {gift.name}
                        </span>
                        <span className="text-xs text-muted-foreground flex items-center gap-0.5">
                          <Coins className="h-3 w-3" />
                          {gift.price}
                        </span>
                      </button>
                    ))}
                  </div>
                </TabsContent>
              ))}
            </Tabs>

            {/* Selected gift info */}
            {selectedGift && (
              <div className="bg-accent rounded-lg p-4">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-3">
                    {selectedGift.icon_url ? (
                      <img src={selectedGift.icon_url} alt={selectedGift.name} className="w-12 h-12" />
                    ) : (
                      <Gift className="w-12 h-12" />
                    )}
                    <div>
                      <h4 className="font-semibold">{selectedGift.name}</h4>
                      <p className="text-sm text-muted-foreground">
                        {selectedGift.description}
                      </p>
                    </div>
                  </div>
                  <Badge className="flex items-center gap-1">
                    <Coins className="h-3 w-3" />
                    {selectedGift.price}
                  </Badge>
                </div>

                <Input
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Add a message (optional)"
                  maxLength={200}
                />

                <label className="flex items-center gap-2 mt-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isAnonymous}
                    onChange={(e) => setIsAnonymous(e.target.checked)}
                    className="rounded border-border"
                  />
                  <span className="text-sm">Send anonymously</span>
                </label>
              </div>
            )}

            {/* Send button */}
            <Button
              onClick={handleSend}
              disabled={!selectedGift || isSending || !canAfford(selectedGift)}
              className="w-full"
            >
              {isSending ? (
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white" />
              ) : (
                <>
                  <Send className="h-4 w-4 mr-2" />
                  Send Gift {selectedGift && `(${selectedGift.price} coins)`}
                </>
              )}
            </Button>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
