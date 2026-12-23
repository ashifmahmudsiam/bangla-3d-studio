// যে কোনো JSON API যা লেখা ফেরত দেয়; গঠন manifest এর operations এ
'use strict';
const T = require('../template');
module.exports = {
  tasks: ['story.plan'], op: true,
  make: ({ op, vars }) => ({ path: T.fillPath(op.path, vars), method: op.method, body: op.method === 'GET' ? undefined : T.fill(op.body || {}, vars) }),
  read: ({ op, json }) => { const v = T.pick(json(), op.result.path); if (v === undefined || v === null || v === '') throw Object.assign(new Error('shape'), { code: 'shape' }); return { text: typeof v === 'string' ? v : JSON.stringify(v) }; }
};
