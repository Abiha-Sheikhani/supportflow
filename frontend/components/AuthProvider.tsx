'use client';
import { createContext, useContext, useEffect, useState } from 'react';
import { api } from '@/lib/api';
import type { User } from '@/types';

type AuthContextType = { user: User|null; loading:boolean; refresh:()=>Promise<void>; logout:()=>Promise<void> };
const AuthContext = createContext<AuthContextType>({user:null,loading:true,refresh:async()=>{},logout:async()=>{}});
export function AuthProvider({children}:{children:React.ReactNode}){
  const [user,setUser]=useState<User|null>(null); const [loading,setLoading]=useState(true);
  const refresh=async()=>{try{const d=await api<{user:User}>('/auth/me');setUser(d.user)}catch{setUser(null)}finally{setLoading(false)}};
  useEffect(()=>{refresh()},[]);
  const logout=async()=>{try{await api('/auth/logout',{method:'POST'})}finally{setUser(null)}};
  return <AuthContext.Provider value={{user,loading,refresh,logout}}>{children}</AuthContext.Provider>
}
export const useAuth=()=>useContext(AuthContext);
