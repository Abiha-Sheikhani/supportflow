import mongoose, { type Document, Schema, Types } from 'mongoose';

export const categories = ['Billing', 'Technical', 'Account', 'Order', 'Delivery', 'Other'] as const;
export const priorities = ['Low', 'Medium', 'High'] as const;
export const statuses = ['New', 'Assigned', 'In Progress', 'Resolved'] as const;
export type Category = typeof categories[number];
export type Priority = typeof priorities[number];
export type TicketStatus = typeof statuses[number];

export interface ITicket extends Document {
  ticketNumber: string;
  customerId: Types.ObjectId;
  assignedAgentId?: Types.ObjectId;
  subject: string;
  description: string;
  category?: Category;
  priority: Priority;
  status: TicketStatus;
  aiCategory?: Category;
  aiPriority?: Priority;
  aiSummary?: string;
  aiReviewed: boolean;
  aiProvider?: string;
  aiFailed?: boolean;
  resolutionNote?: string;
  lastMessageAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const ticketSchema = new Schema<ITicket>({
  ticketNumber: { type: String, required: true, unique: true, index: true },
  customerId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  assignedAgentId: { type: Schema.Types.ObjectId, ref: 'User', index: true },
  subject: { type: String, required: true, trim: true, maxlength: 160 },
  description: { type: String, required: true, trim: true, maxlength: 10000 },
  category: { type: String, enum: categories },
  priority: { type: String, enum: priorities, default: 'Medium' },
  status: { type: String, enum: statuses, default: 'New', index: true },
  aiCategory: { type: String, enum: categories },
  aiPriority: { type: String, enum: priorities },
  aiSummary: { type: String, maxlength: 500 },
  aiReviewed: { type: Boolean, default: false },
  aiProvider: { type: String },
  aiFailed: { type: Boolean, default: false },
  resolutionNote: { type: String, maxlength: 3000 },
  lastMessageAt: { type: Date, index: true }
}, { timestamps: true });

ticketSchema.index({ customerId: 1, createdAt: -1 });
ticketSchema.index({ assignedAgentId: 1, status: 1, priority: 1 });

export const Ticket = mongoose.model<ITicket>('Ticket', ticketSchema);
