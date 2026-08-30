'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { LayoutDashboard, Plus, LogOut, ShieldCheck, Users } from 'lucide-react';
import { useAuth } from './AuthProvider';

export default function AppShell({children}:{children:React.ReactNode}){
  const {user,loading,logout}=useAuth(); const path=usePathname(); const router=useRouter();
  if(loading) return <div className="loading">Loading SupportFlow…</div>;
  if(!user){router.replace('/login');return <div className="loading">Redirecting…</div>}
  const base=user.role==='customer'?'/customer':user.role==='admin'?'/admin':'/agent';
  return <div className="shell"><header className="topbar"><Link href={base} className="brand">Support<span>Flow</span></Link><div className="userbar"><div className="user-name">{user.role}</div><div className="avatar">{user.name.slice(0,1).toUpperCase()}</div><span>{user.name}</span><button className="btn" onClick={async()=>{await logout();router.replace('/login')}}><LogOut size={15}/></button></div></header><div className="layout"><aside className="sidebar"><nav className="nav">{user.role==='customer'?<><Link className={path==='/customer'?'active':''} href="/customer"><LayoutDashboard size={16}/> Dashboard</Link><Link className={path==='/customer/new'?'active':''} href="/customer/new"><Plus size={16}/> New ticket</Link></>:user.role==='admin'?<><Link className={path==='/admin'?'active':''} href="/admin"><LayoutDashboard size={16}/> Overview</Link><Link className={path==='/agent'?'active':''} href="/agent"><ShieldCheck size={16}/> Ticket workspace</Link><Link href="/admin#agents"><Users size={16}/> Manage agents</Link></>:<><Link className={path==='/agent'?'active':''} href="/agent"><LayoutDashboard size={16}/> Agent dashboard</Link><Link href="/agent?priority=High"><ShieldCheck size={16}/> Priority queue</Link></>}</nav></aside><main className="main">{children}</main></div></div>
}
