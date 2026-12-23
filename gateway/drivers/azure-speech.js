// Microsoft Azure Speech: লেখা যায় SSML (XML) হয়ে। দেখা: ২৪ ডিসেম্বর ২০২৬, learn.microsoft.com/azure/ai-services/speech-service/rest-text-to-speech
// প্রতিটা region এর আলাদা ঠিকানা, তাই provider ও আলাদা: baseUrl = https://<region>.tts.speech.microsoft.com
'use strict';
const esc = (t) => String(t).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, ' ').replace(/[<>&'"]/g, (c) => `&#${c.charCodeAt(0)};`);
module.exports = {
  tasks: ['voice.line'],
  make: ({ vars: v }) => ({ path: '/cognitiveservices/v1', headers: { 'content-type': 'application/ssml+xml', 'X-Microsoft-OutputFormat': 'audio-24khz-96kbitrate-mono-mp3' }, body: `<speak version='1.0' xmlns='http://www.w3.org/2001/10/synthesis' xml:lang='${esc(String(v.voice).split('-').slice(0, 2).join('-'))}'><voice name='${esc(v.voice)}'><prosody rate='${Number(v.speed) || 1}'>${esc(v.text)}</prosody></voice></speak>` }),
  read: ({ res }) => ({ audio: res.body, mime: 'audio/mpeg' })
};
