// OpenAI ধরনের /audio/speech
'use strict';
module.exports = {
  tasks: ['voice.line'],
  make: ({ vars: v }) => ({ path: '/audio/speech', body: { model: v.model, input: v.text, voice: v.voice, response_format: 'mp3', ...(v.speed !== undefined && { speed: v.speed }) } }),
  read: ({ res }) => ({ audio: res.body, mime: String(res.headers['content-type'] || '').split(';')[0].trim() || 'audio/mpeg' })
};
