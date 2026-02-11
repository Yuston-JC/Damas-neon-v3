
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.7';
import { Room, RoomStatus, UserProfile, ChatMessage } from '../types';

const SUPABASE_URL = 'https://valvwakqeiogbajbhdyh.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_2uuNd9JiNXumM7ykrd9X1w_WOSl2D4S';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// --- Auth Functions ---

export const signUpUser = async (email: string, password: string, name: string, avatar: string): Promise<UserProfile | null> => {
  const { data: authData, error: authError } = await supabase.auth.signUp({
    email,
    password,
  });

  if (authError) throw authError;
  if (!authData.user) return null;

  const profile: UserProfile = {
    id: authData.user.id,
    name,
    avatar,
    rating: 1200,
    wins: 0,
    losses: 0,
    draws: 0
  };

  const { error: profileError } = await supabase
    .from('profiles')
    .upsert(profile);

  if (profileError) throw profileError;

  saveUserToLocal(profile);
  return profile;
};

export const signInUser = async (email: string, password: string): Promise<UserProfile | null> => {
  const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (authError) throw authError;
  if (!authData.user) return null;

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', authData.user.id)
    .single();

  if (profileError) {
    const fallbackProfile: UserProfile = {
      id: authData.user.id,
      name: email.split('@')[0],
      avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${authData.user.id}`,
      rating: 1200,
      wins: 0,
      losses: 0,
      draws: 0
    };
    await supabase.from('profiles').upsert(fallbackProfile);
    saveUserToLocal(fallbackProfile);
    return fallbackProfile;
  }

  saveUserToLocal(profile);
  return profile;
};

export const signOutUser = async () => {
  await supabase.auth.signOut();
  localStorage.removeItem('neon_user');
};

// --- Profile & Stats Updates ---

export const updatePlayerStats = async (userId: string, type: 'wins' | 'losses' | 'draws') => {
  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single();

  if (profile) {
    const newVal = (profile[type] || 0) + 1;
    const { error } = await supabase
      .from('profiles')
      .update({ [type]: newVal })
      .eq('id', userId);
    
    if (error) console.error(`Error updating player stats (${type}):`, error);
  }
};

const saveUserToLocal = (user: UserProfile) => {
  localStorage.setItem('neon_user', JSON.stringify(user));
};

export const getCurrentUser = (): UserProfile | null => {
  const saved = localStorage.getItem('neon_user');
  if (saved) return JSON.parse(saved);
  return null;
};

export const saveUser = (user: UserProfile) => {
  saveUserToLocal(user);
};

// --- Room Functions ---

export const getRooms = async (): Promise<Room[]> => {
  const { data, error } = await supabase
    .from('rooms')
    .select('*')
    .order('id', { ascending: false });
  
  if (error) {
    console.error('Error fetching rooms:', error);
    return [];
  }
  return data || [];
};

export const saveRoom = async (room: Room): Promise<void> => {
  const { error } = await supabase
    .from('rooms')
    .upsert(room);
  
  if (error) {
    console.error('Error saving room:', error);
  }
};

export const deleteRoom = async (roomId: string): Promise<void> => {
  const { error } = await supabase
    .from('rooms')
    .delete()
    .eq('id', roomId);
  
  if (error) {
    console.error('Error deleting room:', error);
  }
};

export const createMockRoom = async (name: string, isPrivate: boolean, ownerId: string): Promise<Room> => {
  const room: Room = {
    id: Math.random().toString(36).substr(2, 9),
    name,
    isPrivate,
    ownerId,
    players: [],
    spectators: [],
    status: RoomStatus.WAITING,
    turn: 'WHITE',
    timer: 10,
    increment: 2,
    theme: 'neon',
    history: [],
    messages: []
  };
  
  const { error } = await supabase
    .from('rooms')
    .insert(room);

  if (error) {
    console.error('Error creating room:', error);
  }
  
  return room;
};
