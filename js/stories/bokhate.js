/* stories/bokhate.js: বখাটে ছেলে রনি বদলে যায়। নিরাপদ নীতিশিক্ষামূলক গল্প। */
(function (B3) {
  'use strict';
  const { ch, pr, tx, shots, sc, snd, proj, L } = B3.tplKit, PI = Math.PI;

  const roni = (x, z, ry, o) => ch('teenBoy', x, z, ry, { name: 'রনি', ...o });
  const milon = (x, z, ry, o) => ch('studentBoy', x, z, ry, { name: 'মিলন', ...o });
  const chacha = (x, z, ry, o) => ch('shop', x, z, ry, { name: 'চাচা', ...o });
  const madam = (x, z, ry, o) => ch('madam', x, z, ry, { name: 'ম্যাডাম', ...o });
  const ma = (x, z, ry, o) => ch('villageWife', x, z, ry, { name: 'মা', ...o });

  const part1 = () => [
    sc('road', 10, {
      time: 'morning', amb: 'a:birds', trans: 'circle',
      texts: [tx(0.3, 2.4, 'বখাটে ছেলে', { style: 'art', size: 1.5, y: 0.16, color: '#fff7e6', bg: '#b33a2b', anim: 'pop' })],
      objs: [
        roni(0.2, 0.7, 0, {
          acts: [['akimbo', 0, 2], ['callOut', 2.2, 3], ['laugh', 5.4, 3.8]],
          faces: [['sly', 0, 2.2], ['excited', 2.2, 3], ['laugh', 5.2, 4.8]],
          says: [[5.2, 2.8, 'আমি যা চাই তাই করি!', 'I do whatever I want!']]
        }),
        milon(-1.4, 0.6, 0.5, {
          acts: [['point', 1.8, 2.8], ['crossArms', 5, 5]],
          faces: [['worried', 0, 5], ['angry', 5, 5]],
          says: [[2.0, 2.6, 'রনি, পথ ছাড় না ভাই!', 'Rony, move out of the way!']]
        }),
        pr('teastall', 2.6, -2.2, -0.2, 0.9)
      ],
      cam: shots(10, [0, 'wide'], [2.0, 'mid', -1.2, 0.6], [5.0, 'two', -0.5, 0.6])
    }),

    sc('road', 10, {
      time: 'morning', amb: 'a:city', trans: 'slide',
      objs: [
        pr('teastall', 0, -2.8, 0),
        chacha(0, -3.2, 0, {
          acts: [['no', 1.2, 2.8], ['explain', 4.5, 3.2], ['crossArms', 8, 2]],
          faces: [['angry', 0, 4.5], ['worried', 4.5, 5.5]],
          says: [
            [1.4, 2.8, 'রনি, আগে লাইনে দাঁড়াও।', 'Rony, stand in line first.'],
            [8.0, 1.8, 'এভাবে চলে না।', 'This is not right.']
          ]
        }),
        roni(-0.9, -1.4, 0.8, {
          acts: [['shrug', 4.4, 2.6], ['akimbo', 7.2, 2.8]],
          faces: [['normal', 0, 4.2], ['sly', 4.2, 5.8]],
          says: [[4.6, 2.6, 'আমার তাড়া আছে চাচা!', 'I am in a hurry, uncle!']]
        }),
        milon(1.2, -0.8, -0.8, {
          acts: [['facepalm', 5, 2.5], ['no', 7.8, 2.2]],
          faces: [['worried', 0, 10]]
        })
      ],
      cam: shots(10, [0, 'wide'], [1.3, 'mid', 0, -2.2], [4.5, 'two', -0.4, -1.6], [8.0, 'mid', 0, -2.2])
    }),

    sc('classroom', 10, {
      time: 'noon', trans: 'fade',
      objs: [
        madam(0.8, -2.2, 0.2, {
          acts: [['point', 0.8, 2.6], ['explain', 4, 3], ['talk', 8, 2]],
          faces: [['angry', 0, 2], ['normal', 2, 4], ['happy', 6, 4]],
          says: [
            [1.0, 2.8, 'রনি, চুপ করে পড়া শোনো।', 'Rony, be quiet and listen.'],
            [8.0, 1.8, 'ভালো ব্যবহারই শক্তি।', 'Good manners are strength.']
          ]
        }),
        roni(-1.2, 0.3, 2.8, {
          acts: [['sit', 0, 3.5], ['scratchHead', 3.5, 2.2], ['sitTalk', 5.8, 3.5]],
          faces: [['sly', 0, 3.5], ['worried', 3.5, 2.5], ['normal', 6, 4]],
          says: [[5.8, 2.2, 'আচ্ছা ম্যাডাম, আমি বসছি।', 'Okay madam, I am sitting.']]
        }),
        milon(2.8, 0.9, PI, { acts: [['sit', 0, 10]], faces: [['normal', 0, 10]] })
      ],
      cam: shots(10, [0, 'wide'], [0.9, 'mid', 0.6, -1.8], [5.6, 'close', -1.0, 0.3], [8.0, 'mid', 0.6, -1.8])
    })
  ];

  const part2 = () => [
    sc('road', 10, {
      time: 'evening', amb: 'a:birds', trans: 'slide',
      objs: [
        roni(-2.5, 0.8, PI / 2, {
          path: [[0, -2.8, 0.8, PI / 2], [2.0, 0.2, 0.8, PI / 2], [2.4, 0.4, 0.8, PI / 2]],
          acts: [['run', 0, 2], ['fall', 2.2, 2.2], ['scared', 4.4, 5.6]],
          faces: [['excited', 0, 2], ['surprise', 2.0, 2.2], ['sad', 4.2, 5.8]],
          says: [[4.2, 2.4, 'উফ, পড়ে গেলাম! কেউ আছো?', 'Ouch, I fell! Is anyone there?']]
        }),
        milon(2.2, 0.6, -0.8, {
          acts: [['stopHand', 2.5, 2.5], ['shrug', 6.8, 3.0]],
          faces: [['surprise', 0, 2.5], ['worried', 2.5, 7.5]],
          says: [[6.8, 3.0, 'তুমি তো সবার সাথে খারাপ করো।', 'You behave badly with everyone.']]
        })
      ],
      audio: [snd('s:boing', 2.1, 1, 0.6)],
      cam: shots(10, [0, 'wide'], [2.0, 'close', 0.3, 0.8], [4.8, 'mid', 0.2, 0.8], [5.8, 'mid', 2.0, 0.6])
    }),

    sc('home', 10, {
      time: 'evening', trans: 'fade',
      objs: [
        ma(0.8, -0.8, -0.7, {
          acts: [['explain', 0.8, 4.2], ['talk', 5.5, 4.5]],
          faces: [['normal', 0, 1], ['happy', 1, 9]],
          says: [[1.0, 3.6, 'ভালো ব্যবহার করলে সবাই পাশে থাকে।', 'When you behave well, everyone stays with you.']]
        }),
        roni(-1.0, -0.6, 0.8, {
          acts: [['sit', 0, 4.5], ['handsFold', 4.8, 5.2]],
          faces: [['sad', 0, 4.8], ['worried', 4.8, 5.2]],
          says: [[5.2, 3.8, 'মা, আমি বুঝেছি, আমি ভুল করেছি।', 'Mom, I understand, I made a mistake.']]
        }),
        pr('books', 3.1, -3.0, 0.2, 1, {}, { y: 0.79, name: 'বই' })
      ],
      cam: shots(10, [0, 'wide'], [1.0, 'mid', 0.7, -0.8], [5.0, 'two', -0.1, -0.7])
    }),

    sc('village', 10, {
      time: 'morning', amb: 'a:birds', trans: 'circle', weather: 'confetti', wAmt: 0.2,
      texts: [tx(7.8, 2.0, 'ভালো ব্যবহার সবাইকে কাছে আনে', { style: 'box', bg: '#1f7a6a', size: 0.72, y: 0.16, anim: 'up', color: '#ffffff' })],
      objs: [
        pr('teastall', -2.4, -3.2, 0.1),
        chacha(-2.4, -3.6, 0.4, {
          acts: [['idle', 0, 2], ['clap', 5.5, 3.5]],
          faces: [['normal', 0, 2], ['happy', 2, 8]],
          says: [[5.2, 2.6, 'ঠিক আছে রনি, ভালো হয়েছে।', 'Alright Rony, that is good.']]
        }),
        roni(-1.0, -1.5, -0.5, {
          acts: [['namaskar', 1.0, 2.8], ['yes', 4.2, 2], ['cheer', 7.2, 2.8]],
          faces: [['happy', 0, 10]],
          says: [[1.4, 3.0, 'চাচা, আমাকে মাফ করে দিন।', 'Uncle, please forgive me.']]
        }),
        milon(1.2, -0.6, -1.0, {
          acts: [['clap', 2.5, 3], ['cheer', 6.5, 3.5]],
          faces: [['happy', 0, 10]],
          says: [[8.2, 1.6, 'এই তো ভালো রনি!', 'That is the good Rony!']]
        })
      ],
      audio: [snd('s:tada', 7.6, 2, 0.5)],
      cam: shots(10, [0, 'wide'], [1.2, 'two', -1.6, -2.2], [5.0, 'mid', -2.2, -2.8], [8.0, 'wide'])
    })
  ];

  B3.addStory({
    id: 'bokhate', n: ['বখাটে ছেলে', 'The naughty boy'], d: ['ভালো ব্যবহারের গল্প', 'A story about good manners'],
    meta: {
      title: 'বখাটে ছেলে | নীতিশিক্ষামূলক বাংলা কার্টুন | Bangla Moral Story',
      description: 'বখাটে ছেলে রনি সবার সাথে খারাপ ব্যবহার করত। একদিন সে বুঝতে পারে—ভালো ব্যবহারই আসল শক্তি।\n\nA naughty boy named Rony learns that good manners and kindness bring people closer.\n\nMade with Bangla 3D Studio.',
      tags: 'বখাটে ছেলে, bangla cartoon, moral story, bangla golpo, kids story, bangla animation, নীতিশিক্ষা, good manners, educational cartoon, বাংলা কার্টুন',
      hashtags: '#বখাটে_ছেলে #BanglaCartoon #MoralStory #BanglaGolpo #KidsStory #BanglaAnimation #নীতিশিক্ষা #GoodManners'
    },
    f: () => proj(L('বখাটে ছেলে', 'The naughty boy'), 'kids', [...part1(), ...part2()])
  });
})(window.B3);
