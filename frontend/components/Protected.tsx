'use client';
import { useAuth } from './AuthProvider';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
export default function Protected({children,roles}:{children:React.ReactNode;roles?:string[]}){const {user,loading}=useAuth();const router=useRouter();useEffect(()=>{if(!loading&&!user)router.replace('/login');if(!loading&&user&&roles&&!roles.includes(user.role))router.replace(user.role==='customer'?'/customer':user.role==='admin'?'/admin':'/agent')},[loading,user,roles,router]);if(loading||!user)return <div className="loading">Loading…</div>;return <>{children}</>}
