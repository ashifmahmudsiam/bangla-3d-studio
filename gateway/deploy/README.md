# Gateway ইন্টারনেটে চালানো (ঐচ্ছিক)

ঘরের কম্পিউটারে ব্যবহার করলে এর কিছুই লাগে না। এটা শুধু তাদের জন্য, যারা নিজের server (VPS) ভাড়া নিয়ে ফোন বা অন্য জায়গা থেকে ঢুকতে চান।

**অবস্থা:** এই পথ শুধু নকল পরিবেশে (একই কম্পিউটারে, নকল নাম ও certificate দিয়ে) পরীক্ষা হয়েছে। আসল VPS, আসল domain বা নিচের Caddy ও systemd ফাইল দিয়ে চালিয়ে দেখা হয়নি।

## যা লাগবে

- Linux server, তাতে Node.js 22.13 বা নতুন, আর [Caddy](https://caddyserver.com/docs/install)
- একটা domain, যার ঠিকানা ওই server এ ঘোরানো
- বাইরে খোলা port শুধু 80 আর 443। **5173 খুলবেন না।**

## ধাপ

1. Project রাখুন `/opt/bangla-3d-studio` এ, আর আলাদা user বানান: `sudo useradd --system b3studio`
2. `b3-gateway.service` এ নিজের ঠিকানা বসিয়ে `/etc/systemd/system/` এ রাখুন। `Caddyfile` এও ঠিকানা বদলে `/etc/caddy/` এ রাখুন।
3. Password দিন (কমপক্ষে ১২ অক্ষর; লেখার সময় পর্দায় দেখা যায় না):
   ```bash
   sudo install -d -o b3studio -m 700 /var/lib/b3-gateway
   sudo -u b3studio B3_DATA=/var/lib/b3-gateway node gateway/start.js --set-password
   ```
4. চালু করুন: `sudo systemctl enable --now b3-gateway`, তারপর `sudo systemctl reload caddy`
5. Browser এ `https://আপনার-ঠিকানা` খুলে AI বোতামে গিয়ে password দিন।

## পাহারা

- HTTPS ঠিকানা আর password ছাড়া remote চালুই হয় না। Gateway নিজে শুধু `127.0.0.1` এ শোনে; বাইরে থেকে আসে Caddy হয়ে।
- Caddy ছাড়া নিজেই HTTPS দিতে চাইলে `B3_TLS_CERT` ও `B3_TLS_KEY` (ফাইলের পথ) আর `B3_HOST=0.0.0.0` দিন।
- পাঁচবার ভুল password দিলে ওই ঠিকানা ১৫ মিনিট অপেক্ষা করে। Login ৭ দিন থাকে; password বদলালে সবাই বের হয়ে যায়।
- Remote এ gateway ঘরের বা server এর ভেতরের কোনো ঠিকানায় (`"network": "local"`) যায় না।
- অন্য proxy (nginx) দিলে সেটাকে `Host`, `X-Forwarded-Proto` আর `X-Forwarded-For` **নিজে বসাতে** হবে, আর HTTP কে HTTPS এ পাঠাতে হবে।
- Backup আর `master.key` আলাদা জায়গায় রাখুন।
