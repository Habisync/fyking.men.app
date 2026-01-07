'use client'

import { useState, useRef, useCallback } from 'react'
import { useProfile, type ProfilePhoto } from '@/lib/hooks/use-profile'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Plus,
  X,
  Star,
  Trash2,
  GripVertical,
  Upload,
  Camera,
} from 'lucide-react'

interface PhotoUploaderProps {
  userId: string
  maxPhotos?: number
}

export function PhotoUploader({ userId, maxPhotos = 6 }: PhotoUploaderProps) {
  const {
    photos,
    isSaving,
    addPhoto,
    deletePhoto,
    setPrimaryPhoto,
    reorderPhotos,
  } = useProfile(userId)

  const [draggedIndex, setDraggedIndex] = useState<number | null>(null)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [photoToDelete, setPhotoToDelete] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (!files) return

    for (let i = 0; i < files.length && photos.length + i < maxPhotos; i++) {
      await addPhoto(files[i])
    }

    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const handleDragStart = (index: number) => {
    setDraggedIndex(index)
  }

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault()
    if (draggedIndex === null || draggedIndex === index) return

    const newOrder = [...photos]
    const [removed] = newOrder.splice(draggedIndex, 1)
    newOrder.splice(index, 0, removed)

    reorderPhotos(newOrder.map((p) => p.id))
    setDraggedIndex(index)
  }

  const handleDragEnd = () => {
    setDraggedIndex(null)
  }

  const confirmDelete = (photoId: string) => {
    setPhotoToDelete(photoId)
    setDeleteDialogOpen(true)
  }

  const handleDelete = async () => {
    if (photoToDelete) {
      await deletePhoto(photoToDelete)
      setDeleteDialogOpen(false)
      setPhotoToDelete(null)
    }
  }

  const canAddMore = photos.length < maxPhotos

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold">Photos ({photos.length}/{maxPhotos})</h3>
        <p className="text-sm text-muted-foreground">
          Drag to reorder • First photo is main
        </p>
      </div>

      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={handleFileSelect}
      />

      {/* Photo grid */}
      <div className="grid grid-cols-3 gap-3">
        {photos.map((photo, index) => (
          <div
            key={photo.id}
            draggable
            onDragStart={() => handleDragStart(index)}
            onDragOver={(e) => handleDragOver(e, index)}
            onDragEnd={handleDragEnd}
            className={`relative aspect-[3/4] rounded-lg overflow-hidden border-2 ${
              draggedIndex === index ? 'border-primary opacity-50' : 'border-transparent'
            } ${index === 0 ? 'ring-2 ring-primary' : ''}`}
          >
            <img
              src={photo.photo_url}
              alt={`Photo ${index + 1}`}
              className="w-full h-full object-cover"
            />

            {/* Drag handle */}
            <div className="absolute top-2 left-2 p-1 bg-black/50 rounded cursor-grab active:cursor-grabbing">
              <GripVertical className="h-4 w-4 text-white" />
            </div>

            {/* Primary badge */}
            {photo.is_primary && (
              <Badge className="absolute top-2 right-2 bg-primary">
                <Star className="h-3 w-3 mr-1" /> Main
              </Badge>
            )}

            {/* Actions */}
            <div className="absolute bottom-2 left-2 right-2 flex justify-between">
              {!photo.is_primary && (
                <Button
                  size="sm"
                  variant="secondary"
                  className="h-8"
                  onClick={() => setPrimaryPhoto(photo.id)}
                  disabled={isSaving}
                >
                  <Star className="h-4 w-4 mr-1" /> Main
                </Button>
              )}
              <Button
                size="sm"
                variant="destructive"
                className="h-8 ml-auto"
                onClick={() => confirmDelete(photo.id)}
                disabled={isSaving}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          </div>
        ))}

        {/* Add photo button */}
        {canAddMore && (
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={isSaving}
            className="aspect-[3/4] rounded-lg border-2 border-dashed border-muted-foreground/30 flex flex-col items-center justify-center gap-2 hover:border-primary hover:bg-accent transition-colors"
          >
            {isSaving ? (
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary" />
            ) : (
              <>
                <Plus className="h-8 w-8 text-muted-foreground" />
                <span className="text-sm text-muted-foreground">Add Photo</span>
              </>
            )}
          </button>
        )}
      </div>

      {/* Tips */}
      <div className="bg-accent rounded-lg p-4 space-y-2">
        <h4 className="font-medium flex items-center gap-2">
          <Camera className="h-4 w-4" />
          Photo Tips
        </h4>
        <ul className="text-sm text-muted-foreground space-y-1">
          <li>• Use clear, well-lit photos of yourself</li>
          <li>• Include at least one full-body photo</li>
          <li>• Smile! Profiles with smiles get more matches</li>
          <li>• Avoid group photos as your main picture</li>
        </ul>
      </div>

      {/* Delete confirmation dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Photo?</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete this photo? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-3 mt-4">
            <Button variant="outline" onClick={() => setDeleteDialogOpen(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDelete} disabled={isSaving}>
              {isSaving ? (
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white" />
              ) : (
                <>
                  <Trash2 className="h-4 w-4 mr-2" />
                  Delete
                </>
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
