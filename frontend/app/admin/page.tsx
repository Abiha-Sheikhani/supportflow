'use client';
import { useEffect, useMemo, useState } from 'react';
import { UserPlus, Users, Activity, ShieldCheck } from 'lucide-react';
import { api } from '@/lib/api';
import Protected from '@/components/Protected';
import type { User } from '@/types';

type Agent = { id:string; name:string; email:string; department?:string; role:'agent'; isActive:boolean };

type Stats = { total:number; New:number; Assigned:number; 'In Progress':number; Resolved:number; highPriority:number; resolutionRate:number };

export default function AdminPage(){return <Protected roles={['admin']}><AdminHome/></Protected>}

function AdminHome(){
  const [agents,setAgents]=useState<Agent[]>([]); const [stats,setStats]=useState<Stats|null>(null); const [loading,setLoading]=useState(true);
  const [form,setForm]=useState({name:'',email:'',password:'',department:'Billing'}); const [busy,setBusy]=useState(false); const [error,setError]=useState(''); const [success,setSuccess]=useState('');
  const load=async()=>{setLoading(true);setError('');try{const [a,s]=await Promise.all([api<{agents:Agent[]}>('/agents'),api<{stats:Stats}>('/tickets/stats')]);setAgents(a.agents);setStats(s.stats)}catch(e:any){setError(e.message)}finally{setLoading(false)}};
  useEffect(()=>{load()},[]);
  const active=useMemo(()=>agents.filter(a=>a.isActive).length,[agents]);
  const submit=async(e:React.FormEvent)=>{e.preventDefault();setBusy(true);setError('');setSuccess('');try{await api('/admin/agents',{method:'POST',body:JSON.stringify(form)});setForm({name:'',email:'',password:'',department:'Billing'});setSuccess('Agent account created successfully.');await load()}catch(e:any){setError(e.message)}finally{setBusy(false)}};
  const toggle=async(id:string)=>{setError('');try{await api(`/admin/agents/${id}/toggle`,{method:'PATCH'});await load()}catch(e:any){setError(e.message)}};
  return <>
    <div className="pagehead"><div><p className="eyebrow">Supervisor console</p><h1 className="title">Operations overview</h1><p className="subtitle">Manage support coverage, monitor the queue, and provision trusted agent accounts.</p></div></div>
    {error&&<div className="error" style={{marginBottom:16}}>{error}</div>}{success&&<div className="success" style={{marginBottom:16}}>{success}</div>}
    <div className="grid4">
      <div className="card stat"><div className="label">All tickets</div><div className="value">{stats?.total??0}</div></div>
      <div className="card stat"><div className="label">High priority</div><div className="value">{stats?.highPriority??0}</div></div>
      <div className="card stat"><div className="label">Resolved</div><div className="value">{stats?.Resolved??0}</div></div>
      <div className="card stat"><div className="label">Active agents</div><div className="value">{active}</div></div>
    </div>
    <div className="adminGrid" style={{marginTop:18}}>
      <section className="card" id="agents">
        <div className="pagehead" style={{marginBottom:12}}><div><p className="sectionTitle">Agent roster</p><p className="mini">Public signup creates customers only. Agents are provisioned here.</p></div><span className="pill status"><Users size={13}/> {agents.length} total</span></div>
        {loading?<div className="loading">Loading agents…</div>:<div className="tableWrap"><table className="table"><thead><tr><th>Name</th><th>Department</th><th>Status</th><th></th></tr></thead><tbody>{agents.map(a=><tr key={a.id}><td><strong>{a.name}</strong><div className="mini">{a.email}</div></td><td>{a.department||'General'}</td><td><span className={`pill ${a.isActive?'low':'high'}`}>{a.isActive?'Active':'Disabled'}</span></td><td><button className="btn subtle" onClick={()=>toggle(a.id)}>{a.isActive?'Disable':'Enable'}</button></td></tr>)}</tbody></table>{!agents.length&&<div className="empty">No agents have been provisioned yet.</div>}</div>}
      </section>
      <section className="card">
        <p className="sectionTitle"><UserPlus size={14}/> Provision an agent</p>
        <p className="mini" style={{marginBottom:18}}>Create a staff account with a department so new tickets can be auto-assigned.</p>
        <form className="form" onSubmit={submit}>
          <div className="field"><label>Full name</label><input required value={form.name} onChange={e=>setForm({...form,name:e.target.value})} placeholder="Sarah Ahmed"/></div>
          <div className="field"><label>Work email</label><input type="email" required value={form.email} onChange={e=>setForm({...form,email:e.target.value})} placeholder="sarah@company.com"/></div>
          <div className="field"><label>Temporary password</label><input type="password" minLength={8} required value={form.password} onChange={e=>setForm({...form,password:e.target.value})} placeholder="At least 8 characters"/></div>
          <div className="field"><label>Department</label><select value={form.department} onChange={e=>setForm({...form,department:e.target.value})}>{['Billing','Technical','Account','Order','Delivery','General'].map(x=><option key={x}>{x}</option>)}</select></div>
          <button className="btn primary" disabled={busy}><ShieldCheck size={16}/>{busy?'Creating…':'Create agent account'}</button>
        </form>
      </section>
    </div>
  </>;
}
