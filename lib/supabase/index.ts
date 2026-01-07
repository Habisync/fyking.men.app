// Re-export all Supabase utilities
export { createClient, getClient } from "./client";
export { createClient as createServerClient, createServiceClient } from "./server";

// Enhanced realtime exports
export { 
  realtimeManager, 
  useRealtimeMessages, 
  useRealtimeTyping, 
  useRealtimeNotifications,
  type RealtimeMessage,
  type TypingIndicator,
  type PresenceState
} from './realtime';

// Storage exports  
export { 
  storageManager, 
  uploadAvatar, 
  uploadPhoto, 
  uploadChatMedia, 
  uploadStory, 
  compressImage,
  type StorageBucket,
  type UploadOptions,
  type UploadResult
} from './storage';

// Realtime subscription helpers
import { createClient } from "./client";
import type { RealtimeChannel } from "@supabase/supabase-js";

export function subscribeToConversationMessages(
  conversationId: string,
  callback: (payload: { new: unknown }) => void
): RealtimeChannel {
  const supabase = createClient();
  
  return supabase
    .channel(`messages:${conversationId}`)
    .on(
      "postgres_changes",
      {
        event: "INSERT",
        schema: "public",
        table: "messages",
        filter: `conversation_id=eq.${conversationId}`,
      },
      callback
    )
    .subscribe();
}

export function subscribeToUserPresence(
  userId: string,
  callback: (payload: { online: boolean }) => void
): RealtimeChannel {
  const supabase = createClient();
  
  const channel = supabase.channel(`presence:${userId}`);
  
  channel
    .on("presence", { event: "sync" }, () => {
      const state = channel.presenceState();
      callback({ online: Object.keys(state).length > 0 });
    })
    .subscribe(async (status) => {
      if (status === "SUBSCRIBED") {
        await channel.track({ user_id: userId, online_at: new Date().toISOString() });
      }
    });
    
  return channel;
}

export function subscribeToTypingIndicator(
  conversationId: string,
  callback: (payload: { userId: string; isTyping: boolean }) => void
): RealtimeChannel {
  const supabase = createClient();
  
  return supabase
    .channel(`typing:${conversationId}`)
    .on("broadcast", { event: "typing" }, ({ payload }) => {
      callback(payload as { userId: string; isTyping: boolean });
    })
    .subscribe();
}

export async function broadcastTyping(
  conversationId: string,
  userId: string,
  isTyping: boolean
): Promise<void> {
  const supabase = createClient();
  
  await supabase.channel(`typing:${conversationId}`).send({
    type: "broadcast",
    event: "typing",
    payload: { userId, isTyping },
  });
}
