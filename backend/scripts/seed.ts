import 'dotenv/config';
import mongoose from 'mongoose';
import { connectDB } from '../src/config/db';
import { User } from '../src/models/User';
import { Ticket } from '../src/models/Ticket';
import { Message } from '../src/models/Message';
import { hashPassword } from '../src/services/auth.service';

async function seed() {
  await connectDB();
  await Message.deleteMany({});
  await Ticket.deleteMany({});
  await User.deleteMany({});

  const [admin, customer, agent, secondAgent] = await User.create([
    { name: 'SupportFlow Admin', email: 'admin@supportflow.local', passwordHash: await hashPassword('Admin123!'), role: 'admin' },
    { name: 'Ayesha Khan', email: 'customer@supportflow.local', passwordHash: await hashPassword('Customer123!'), role: 'customer' },
    { name: 'Ali Raza', email: 'agent@supportflow.local', passwordHash: await hashPassword('Agent123!'), role: 'agent', department: 'Billing' },
    { name: 'Sara Ahmed', email: 'agent2@supportflow.local', passwordHash: await hashPassword('Agent123!'), role: 'agent', department: 'Technical' }
  ]);

  const ticket = await Ticket.create({
    ticketNumber: 'SF-1001', customerId: customer.id, assignedAgentId: agent.id,
    subject: 'Charged twice for my order',
    description: 'I was charged twice for the same order and need one payment refunded.',
    category: 'Billing', priority: 'High', status: 'In Progress',
    aiCategory: 'Billing', aiPriority: 'High', aiSummary: 'Possible duplicate payment reported by customer.', aiReviewed: true,
    aiProvider: 'seed', lastMessageAt: new Date()
  });
  await Message.create([
    { ticketId: ticket.id, senderId: customer.id, senderRole: 'customer', content: 'I was charged twice for the same order. Can you please help?' },
    { ticketId: ticket.id, senderId: agent.id, senderRole: 'agent', content: 'Thanks for reporting this. I am checking the duplicate payment now.' }
  ]);

  console.log('Seed complete');
  console.log('Admin:', admin.email, 'Admin123!');
  console.log('Customer:', customer.email, 'Customer123!');
  console.log('Agent:', agent.email, 'Agent123!');
  console.log('Second agent:', secondAgent.email, 'Agent123!');
  await mongoose.disconnect();
}
seed().catch(async (e) => { console.error(e); await mongoose.disconnect(); process.exit(1); });
