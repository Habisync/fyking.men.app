'use client'

import { createClient } from '@/lib/supabase/client'

export type StorageBucket = 'avatars' | 'photos' | 'chat-media' | 'stories' | 'verification'

export interface UploadOptions {
  bucket: StorageBucket
  path: string
  file: File
  onProgress?: (progress: number) => void
  upsert?: boolean
}

export interface UploadResult {
  url: string
  path: string
  error?: string
}

// Storage utility class
class StorageManager {
  private supabase = createClient()

  // Upload a file to storage
  async upload({ bucket, path, file, upsert = true }: UploadOptions): Promise<UploadResult> {
    try {
      const { data, error } = await this.supabase.storage
        .from(bucket)
        .upload(path, file, {
          cacheControl: '3600',
          upsert,
        })

      if (error) {
        return { url: '', path: '', error: error.message }
      }

      const { data: urlData } = this.supabase.storage
        .from(bucket)
        .getPublicUrl(data.path)

      return { url: urlData.publicUrl, path: data.path }
    } catch (err: any) {
      return { url: '', path: '', error: err.message || 'Upload failed' }
    }
  }

  // Upload user avatar
  async uploadAvatar(userId: string, file: File): Promise<UploadResult> {
    const fileExt = file.name.split('.').pop()
    const path = `${userId}/avatar.${fileExt}`
    
    return this.upload({
      bucket: 'avatars',
      path,
      file,
      upsert: true,
    })
  }

  // Upload user photo (for gallery)
  async uploadPhoto(userId: string, file: File, index: number): Promise<UploadResult> {
    const fileExt = file.name.split('.').pop()
    const timestamp = Date.now()
    const path = `${userId}/photo_${index}_${timestamp}.${fileExt}`
    
    return this.upload({
      bucket: 'photos',
      path,
      file,
      upsert: false,
    })
  }

  // Upload chat media (images, videos)
  async uploadChatMedia(
    conversationId: string,
    senderId: string,
    file: File
  ): Promise<UploadResult> {
    const fileExt = file.name.split('.').pop()
    const timestamp = Date.now()
    const path = `${conversationId}/${senderId}_${timestamp}.${fileExt}`
    
    return this.upload({
      bucket: 'chat-media',
      path,
      file,
      upsert: false,
    })
  }

  // Upload story media
  async uploadStory(userId: string, file: File): Promise<UploadResult> {
    const fileExt = file.name.split('.').pop()
    const timestamp = Date.now()
    const path = `${userId}/story_${timestamp}.${fileExt}`
    
    return this.upload({
      bucket: 'stories',
      path,
      file,
      upsert: false,
    })
  }

  // Upload verification document
  async uploadVerification(userId: string, file: File, type: 'selfie' | 'id'): Promise<UploadResult> {
    const fileExt = file.name.split('.').pop()
    const timestamp = Date.now()
    const path = `${userId}/${type}_${timestamp}.${fileExt}`
    
    return this.upload({
      bucket: 'verification',
      path,
      file,
      upsert: false,
    })
  }

  // Delete a file from storage
  async delete(bucket: StorageBucket, path: string): Promise<{ error?: string }> {
    try {
      const { error } = await this.supabase.storage
        .from(bucket)
        .remove([path])

      return { error: error?.message }
    } catch (err: any) {
      return { error: err.message || 'Delete failed' }
    }
  }

  // Delete multiple files
  async deleteMany(bucket: StorageBucket, paths: string[]): Promise<{ error?: string }> {
    try {
      const { error } = await this.supabase.storage
        .from(bucket)
        .remove(paths)

      return { error: error?.message }
    } catch (err: any) {
      return { error: err.message || 'Delete failed' }
    }
  }

  // Get public URL for a file
  getPublicUrl(bucket: StorageBucket, path: string): string {
    const { data } = this.supabase.storage
      .from(bucket)
      .getPublicUrl(path)
    
    return data.publicUrl
  }

  // Get signed URL for private files
  async getSignedUrl(
    bucket: StorageBucket,
    path: string,
    expiresIn: number = 3600
  ): Promise<{ url: string; error?: string }> {
    try {
      const { data, error } = await this.supabase.storage
        .from(bucket)
        .createSignedUrl(path, expiresIn)

      if (error) {
        return { url: '', error: error.message }
      }

      return { url: data.signedUrl }
    } catch (err: any) {
      return { url: '', error: err.message || 'Failed to get signed URL' }
    }
  }

  // List files in a folder
  async listFiles(bucket: StorageBucket, folder: string): Promise<{ files: any[]; error?: string }> {
    try {
      const { data, error } = await this.supabase.storage
        .from(bucket)
        .list(folder)

      if (error) {
        return { files: [], error: error.message }
      }

      return { files: data }
    } catch (err: any) {
      return { files: [], error: err.message || 'Failed to list files' }
    }
  }

  // Download a file
  async download(bucket: StorageBucket, path: string): Promise<{ blob: Blob | null; error?: string }> {
    try {
      const { data, error } = await this.supabase.storage
        .from(bucket)
        .download(path)

      if (error) {
        return { blob: null, error: error.message }
      }

      return { blob: data }
    } catch (err: any) {
      return { blob: null, error: err.message || 'Download failed' }
    }
  }

  // Generate thumbnail URL with transformations
  getTransformedUrl(
    bucket: StorageBucket,
    path: string,
    options: {
      width?: number
      height?: number
      quality?: number
      format?: 'origin' | 'webp'
    }
  ): string {
    const { data } = this.supabase.storage
      .from(bucket)
      .getPublicUrl(path, {
        transform: {
          width: options.width,
          height: options.height,
          quality: options.quality,
          format: options.format,
        },
      })
    
    return data.publicUrl
  }
}

// Singleton instance
export const storageManager = new StorageManager()

// Helper functions
export async function uploadAvatar(userId: string, file: File) {
  return storageManager.uploadAvatar(userId, file)
}

export async function uploadPhoto(userId: string, file: File, index: number) {
  return storageManager.uploadPhoto(userId, file, index)
}

export async function uploadChatMedia(conversationId: string, senderId: string, file: File) {
  return storageManager.uploadChatMedia(conversationId, senderId, file)
}

export async function uploadStory(userId: string, file: File) {
  return storageManager.uploadStory(userId, file)
}

// Compression helper
export async function compressImage(file: File, maxWidth = 1200, quality = 0.8): Promise<File> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.readAsDataURL(file)
    reader.onload = (event) => {
      const img = new Image()
      img.src = event.target?.result as string
      img.onload = () => {
        const canvas = document.createElement('canvas')
        let width = img.width
        let height = img.height

        if (width > maxWidth) {
          height = (height * maxWidth) / width
          width = maxWidth
        }

        canvas.width = width
        canvas.height = height

        const ctx = canvas.getContext('2d')
        ctx?.drawImage(img, 0, 0, width, height)

        canvas.toBlob(
          (blob) => {
            if (blob) {
              const compressedFile = new File([blob], file.name, {
                type: 'image/jpeg',
                lastModified: Date.now(),
              })
              resolve(compressedFile)
            } else {
              reject(new Error('Compression failed'))
            }
          },
          'image/jpeg',
          quality
        )
      }
      img.onerror = reject
    }
    reader.onerror = reject
  })
}
