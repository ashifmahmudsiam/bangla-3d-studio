// Google Gemini, Interactions API। দেখা: ২৪ ডিসেম্বর ২০২৬, https://aistudio.google.com/api-reference/interactions-api
// store: false = Google এ কথোপকথন জমা থাকে না (ফ্রি account এর লেখা Google তবু নিজের পণ্যের উন্নতিতে ব্যবহার করতে পারে)
'use strict';
const bad = () => Object.assign(new Error('shape'), { code: 'shape' });
module.exports = {
  tasks: ['story.plan'],
  make: ({ vars: v, json }) => ({ path: '/interactions', body: { model: v.model, store: false, ...(v.system && { system_instruction: v.system }), input: v.text, ...(v.schema && json === 'schema' && { response_format: { type: 'text', mime_type: 'application/json', schema: v.schema } }) } }),
  read: ({ json }) => { const j = json(), text = (Array.isArray(j.steps) ? j.steps : []).filter((s) => s && s.type === 'model_output').flatMap((s) => s.content || []).filter((c) => c && c.type === 'text').map((c) => c.text).join(''); if ((j.status && j.status !== 'completed') || !text) throw bad(); return { text }; }
};
