import mongoose from 'mongoose';

const messageSchema = new mongoose.Schema({
  role: { type: String, enum: ['user', 'assistant'], required: true },
  content: { type: String, required: true, trim: true },
  createdAt: { type: Date, default: Date.now }
}, { _id: true });

const conversationSchema = new mongoose.Schema({
  title: { type: String, default: 'New conversation', trim: true, maxlength: 80 },
  messages: { type: [messageSchema], default: [] }
}, { timestamps: true });

conversationSchema.index({ updatedAt: -1 });
export default mongoose.model('Conversation', conversationSchema);
