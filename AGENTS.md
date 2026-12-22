# AI সহকারীর জন্য (OpenCode, Claude...)

কাজ শুরুর আগে [PROJECT_BRIEF.md](PROJECT_BRIEF.md) পড়ুন, বিশেষ করে ৭ (যে নিয়ম ভাঙা যাবে না), ৮ (কোথায় কী রাখবেন) আর ৯ (কাজের নিয়ম)। সংক্ষেপে:

1. আগে `git checkout main` আর `git pull origin main`।
2. ফাইল পড়ে তারপর ছোট বদল; আন্দাজে নাম নয়, পুরো ফাইল নতুন করে লেখা নয়।
3. নতুন কার্টুনের দল = `js/packs/` এ নতুন ফাইল। দলের নাম না বললে চরিত্র যাবে "সাধারণ মানুষ" এ (`js/character.js`)।
   নতুন ভিডিও = `js/stories/` এ নতুন ফাইল; আগে [STORY_GUIDE.md](STORY_GUIDE.md) পুরোটা পড়ুন।
4. `node --check` চালান, `dev/check.html` সব সবুজ হতে হবে। ব্রাউজার খুলতে না পারলে মালিককে দেখতে বলুন, উত্তরের আগে push নয়।
5. ফাইলের নাম ধরে commit, `git add .` নয়। মালিকের অনুমতি ছাড়া force push, hard reset বা মোছা নয়।
6. উত্তর সহজ বাংলায়। যা পরীক্ষা করেননি তা "হয়েছে" বলবেন না।
7. পাসওয়ার্ড, key বা মালিকের ইমেইল কোথাও লিখবেন না।

English: read PROJECT_BRIEF.md (sections 7 to 9 and the English summary) before changing anything.
