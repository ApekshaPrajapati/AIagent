import { Router } from 'express';
import mongoose from 'mongoose';
import Conversation from '../models/Conversation.js';
import { generateReply } from '../services/groq.js';

const router = Router();
const contextLimit = Math.min(50, Math.max(2, Number(process.env.MAX_CONTEXT_MESSAGES) || 20));
const clean = (conversation) => ({
  id: conversation.id,
  title: conversation.title,
  messages: conversation.messages.map((message) => ({ id: message.id, role: message.role, content: message.content, createdAt: message.createdAt })),
  createdAt: conversation.createdAt,
  updatedAt: conversation.updatedAt
});
const validId = (id) => mongoose.isValidObjectId(id);

router.get('/', async (_req, res, next) => {
  try {
    const conversations = await Conversation.find().sort({ updatedAt: -1 }).limit(100).select('title messages createdAt updatedAt');
    res.json(conversations.map((conversation) => ({ ...clean(conversation), messages: undefined, messageCount: conversation.messages.length })));
  } catch (error) { next(error); }
});

router.post('/', async (_req, res, next) => {
  try {
    const conversation = await Conversation.create({});
    res.status(201).json(clean(conversation));
  } catch (error) { next(error); }
});

router.get('/:id', async (req, res, next) => {
  if (!validId(req.params.id)) return res.status(400).json({ error: 'Invalid conversation id.' });
  try {
    const conversation = await Conversation.findById(req.params.id);
    if (!conversation) return res.status(404).json({ error: 'Conversation not found.' });
    res.json(clean(conversation));
  } catch (error) { next(error); }
});

router.post('/:id/messages', async (req, res, next) => {
  if (!validId(req.params.id)) return res.status(400).json({ error: 'Invalid conversation id.' });
  const content = typeof req.body?.content === 'string' ? req.body.content.trim() : '';
  if (!content) return res.status(400).json({ error: 'Message cannot be empty.' });
  if (content.length > 12_000) return res.status(413).json({ error: 'Message is too long. Keep it under 12,000 characters.' });

  try {
    const conversation = await Conversation.findById(req.params.id);
    if (!conversation) return res.status(404).json({ error: 'Conversation not found.' });
    conversation.messages.push({ role: 'user', content });
    if (conversation.messages.length === 1) conversation.title = content.slice(0, 72) + (content.length > 72 ? '…' : '');
    await conversation.save();

    const context = conversation.messages.slice(-contextLimit).map(({ role, content: text }) => ({ role, content: text }));
    const reply = await generateReply(context);
    conversation.messages.push({ role: 'assistant', content: reply });
    await conversation.save();
    res.json({ conversation: clean(conversation), reply });
  } catch (error) { next(error); }
});

router.delete('/:id', async (req, res, next) => {
  if (!validId(req.params.id)) return res.status(400).json({ error: 'Invalid conversation id.' });
  try {
    const result = await Conversation.findByIdAndDelete(req.params.id);
    if (!result) return res.status(404).json({ error: 'Conversation not found.' });
    res.status(204).end();
  } catch (error) { next(error); }
});

export default router;
