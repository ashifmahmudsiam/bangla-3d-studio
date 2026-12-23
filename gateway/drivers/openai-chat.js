// OpenAI ধরনের /chat/completions: FreeLLMAPI, Groq, OpenRouter, Ollama... সবাই এটা বোঝে
'use strict';
const bad = () => Object.assign(new Error('shape'), { code: 'shape' });
module.exports = {
  tasks: ['story.plan'],
  make: ({ vars: v, json }) => ({ path: '/chat/completions', body: { model: v.model, ...(v.maxOutput && { max_tokens: v.maxOutput }), messages: [...(v.system ? [{ role: 'system', content: v.system }] : []), { role: 'user', content: v.text }], ...(v.schema && json === 'schema' && { response_format: { type: 'json_schema', json_schema: { name: 'answer', schema: v.schema } } }), ...(v.schema && json === 'object' && { response_format: { type: 'json_object' } }) } }),
  read: ({ json }) => { const c = (json().choices || [])[0]; if (!c || !c.message || c.finish_reason === 'length') throw bad(); const t = c.message.content, text = Array.isArray(t) ? t.map((x) => (x && x.type === 'text' ? x.text : '')).join('') : t; if (typeof text !== 'string' || !text) throw bad(); const u = json().usage; return { text, ...(u && { use: { input: u.prompt_tokens, output: u.completion_tokens } }) }; }
};
