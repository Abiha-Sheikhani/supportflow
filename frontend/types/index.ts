export type Role = 'customer' | 'agent' | 'admin';
export type Category = 'Billing' | 'Technical' | 'Account' | 'Order' | 'Delivery' | 'Other';
export type Priority = 'Low' | 'Medium' | 'High';
export type Status = 'New' | 'Assigned' | 'In Progress' | 'Resolved';
export type User = { id:string; name:string; email:string; role:Role; department?:string; isActive?:boolean };
export type Ticket = {_id:string; id?:string; ticketNumber:string; customerId:any; assignedAgentId?:any; subject:string; description:string; category?:Category; priority:Priority; status:Status; aiCategory?:Category; aiPriority?:Priority; aiSummary?:string; aiReviewed:boolean; aiFailed?:boolean; resolutionNote?:string; updatedAt:string; createdAt:string};
export type Message = {_id:string; content:string; createdAt:string; senderRole:Role; senderId:any};
