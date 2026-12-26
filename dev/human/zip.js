// zip.js: বড় zip থেকে শুধু দরকারি ফাইল পড়া (node এর নিজের zlib, আলাদা কিছু লাগে না)
const fs = require('fs'), zlib = require('zlib');
module.exports = (file) => {
  const fd = fs.openSync(file, 'r'), size = fs.fstatSync(fd).size, rd = (o, n) => { const b = Buffer.alloc(n); fs.readSync(fd, b, 0, n, o); return b; };
  const tail = rd(Math.max(0, size - 66000), Math.min(size, 66000)), e = tail.lastIndexOf(Buffer.from([0x50, 0x4b, 5, 6])); if (e < 0) throw new Error('not a complete zip: ' + file);
  const cd = rd(tail.readUInt32LE(e + 16), tail.readUInt32LE(e + 12)), M = new Map(); let p = 0;
  while (p < cd.length && cd.readUInt32LE(p) === 0x02014b50) { const nl = cd.readUInt16LE(p + 28); M.set(cd.toString('utf8', p + 46, p + 46 + nl), { how: cd.readUInt16LE(p + 10), z: cd.readUInt32LE(p + 20), n: cd.readUInt32LE(p + 24), at: cd.readUInt32LE(p + 42) }); p += 46 + nl + cd.readUInt16LE(p + 30) + cd.readUInt16LE(p + 32); }
  const get = (name) => { const i = M.get(name); if (!i) throw new Error('missing in zip: ' + name); const h = rd(i.at, 30), b = rd(i.at + 30 + h.readUInt16LE(26) + h.readUInt16LE(28), i.z); return i.how ? zlib.inflateRawSync(b) : b; };
  return { names: [...M.keys()], get, find: (end) => { const n = [...M.keys()].find((k) => k.endsWith(end)); if (!n) throw new Error('missing in zip: ' + end); return get(n); } };
};
