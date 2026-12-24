/* stories/jatra.js: মিনার লম্বা যাত্রা। ট্রেনের জানালায় গ্রাম-ক্ষেত-নদী-স্টেশন, বাসের জানালায় শহর, শেষে পালকিতে গ্রামের পথ।
   দৃশ্যগুলো AI বা হাতে লেখা গল্পের মতোই খসড়া (story/commands.js) থেকে তৈরি; গাড়ির অংশ ride (vehicle/story.js)। */
(function (B3) {
  'use strict';
  const b = (who, say, en, o = {}) => ({ who, say, en, do: 'talk', face: 'happy', ...o }), ride = (v, how, see = [], who = []) => ({ v, how, see, who });
  const plan = () => B3.story.run(B3.story.empty(), [
    { op: 'plan.set', title: 'মিনার লম্বা যাত্রা', music: 'river' }, { op: 'cast.add', id: 'mina', name: 'মিনা', type: 'girl' }, { op: 'cast.add', id: 'baba', name: 'বাবা', type: 'father' }, { op: 'cast.add', id: 'dadi', name: 'দাদি', type: 'grandma' },
    { op: 'scene.add', place: 'station', time: 'morning', caption: 'মিনার লম্বা যাত্রা', ride: ride('train', 'leave'), beats: [b('mina', 'বাবা, দাদির বাড়ি কত দূর?', 'Dad, how far is Grandma\'s house?', { face: 'think' }), b('baba', 'অনেক দূর! চলো, ট্রেনে উঠি।', 'Very far! Come, let us get on the train.', { do: 'point' })] },
    { op: 'scene.add', place: 'village', time: 'morning', ride: ride('train', 'journey', ['gram', 'field', 'river', 'station']), beats: [b('mina', 'দেখো বাবা, কত ধান!', 'Look Dad, so much paddy!', { do: 'point', face: 'excited' }), b('', 'ট্রেন চলল নদীর পাশ দিয়ে।', 'The train ran on beside the river.', { do: '', face: '', nar: true }), b('mina', 'বাবা, ওই যে নৌকা!', 'Dad, look, a boat!', { face: 'surprise' }), b('baba', 'এটা আমাদের নদী, মা।', 'This is our river, dear.')] },
    { op: 'scene.add', place: 'city', time: 'noon', ride: ride('bus', 'journey', ['city', 'bazar', 'city']), beats: [b('mina', 'শহরে কত মানুষ, কত দোকান!', 'So many people and shops in the city!', { face: 'surprise' }), b('baba', 'আর একটু পরেই গ্রামের পথ।', 'The village road is not far now.')] },
    { op: 'scene.add', place: 'village', time: 'evening', ride: ride('palki', 'journey', ['gram', 'field', 'gram'], ['mina']), beats: [b('mina', 'পালকি দোলে, আমার খুব মজা লাগছে!', 'The palki sways, this is so much fun!', { face: 'laugh' }), b('mina', 'ওই যে দাদির গ্রাম!', 'There is Grandma\'s village!', { do: 'point', face: 'excited' })] },
    { op: 'scene.add', place: 'village', time: 'evening', ride: ride('palki', 'arrive', [], ['mina']), beats: [b('mina', 'আসসালামু আলাইকুম দাদি!', 'Assalamu alaikum, Grandma!', { do: 'salam' }), b('dadi', 'ওয়ালাইকুম আসসালাম। আয় বুকে আয়!', 'Wa alaikum assalam. Come here, my dear!', { face: 'love' })] }
  ]).plan;
  B3.addStory({ id: 'jatra', n: ['মিনার লম্বা যাত্রা', "Mina's long journey"], d: ['ট্রেন, বাস আর পালকিতে চড়ে দাদির বাড়ি', 'By train, bus and palki to Grandma\'s house'], f: () => B3.tplKit.proj(B3.tplKit.L('মিনার লম্বা যাত্রা', "Mina's long journey"), 'river', B3.story.build(plan())) });
})(window.B3);
