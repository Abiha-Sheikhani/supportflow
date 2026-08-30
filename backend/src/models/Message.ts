import mongoose, { type Document, Schema, Types } from 'mongoose';

export interface IMessage extends Document {
  ticketId: Types.ObjectId;
  senderId: Types.ObjectId;
  senderRole: 'customer' | 'agent' | 'admin';
  content: string;
  createdAt: Date;
}

const messageSchema = new Schema<IMessage>({
  ticketId: { type: Schema.Types.ObjectId, ref: 'Ticket', required: true, index: true },
  senderId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  senderRole: { type: String, enum: ['customer', 'agent', 'admin'], required: true },
  content: { type: String, required: true, trim: true, maxlength: 5000 }
}, { timestamps: { createdAt: true, updatedAt: false } });

export const Message = mongoose.model<IMessage>('Message', messageSchema);
