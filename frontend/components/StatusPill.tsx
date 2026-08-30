import type { Priority, Status } from '@/types';
export function PriorityPill({value}:{value:Priority}){return <span className={`pill ${value.toLowerCase()}`}>{value}</span>}
export function StatusPill({value}:{value:Status}){return <span className="pill status">{value}</span>}
