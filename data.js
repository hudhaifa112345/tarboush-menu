/* Restaurant config + menu. One file per restaurant: change this file, not the code.
   Prices in Iraqi dinar. An item either has one `price`, or `variants` (the customer picks one; each has its own price).
   price: null means the price is not on the menu yet: the item shows "السعر عند الكاشير" and cannot be ordered.
   tag: a short label after the name (e.g. 'جديد'). tall: the picture is shown whole (posters, bottles). */
window.RESTAURANT = {
  slug: 'tarboush',
  name: 'طربوش',
  place: 'الشماعية',
  tagline: 'بيتزا وفلافل · بركر وصاج وريزو',
  hours: 'يومياً من 12 الظهر إلى 12 بالليل', // TODO: مؤقت، ينتظر الأوقات الصحيحة من المطعم
  open24: false,
  address: 'الشماعية، شارع سعدي المظمد',
  phone: '07725155444',
  phoneDisplay: '0772 515 5444',
  whatsapp: '9647725155444',
  countryCode: '+964',
  currency: 'د.ع',
  logo: 'assets/logo.webp',
  cover: 'img/cover.webp',
  orderTypes: ['pickup', 'delivery'],
  // After sending, the customer can edit or cancel the order for this many minutes; after that the kitchen starts.
  cancelMinutes: 5,
  // No delivery area or fee on the menu yet: the fee is confirmed on WhatsApp.
  delivery: null,
  theme: {
    // From the logo: fez red (prices, active states), black (add, cart, confirm) with the logo's yellow on it.
    bg: '#faf7f0', card: '#fff', ink: '#17130e', ink2: '#3d362c', muted: '#6b6255', line: '#ebe4d6',
    brand: '#b50a1a', onBrand: '#fff', cta: '#17130e', onCta: '#f3ba32', ok: '#187a4f', bad: '#b42318',
    soft: '#f5eedf', tint: '#fdf3d6', logoBg: '#f3ba32'
  },
  categories: [
    {
      id: 'offers', name: 'العروض', featured: true, img: 'img/offer-newyear.webp', desc: 'عروض طربوش للّمة، وكل عرض بسعر واحد.',
      items: [
        { id: 'offer-newyear', name: 'عرض راس السنة', img: 'img/offer-newyear.webp', tall: true, qtyLabel: 'كم عرض تريد؟',
          desc: '2 بيتزا دجاج، 1 زنكر، 1 ريزو، 1 بركر، صلصات، طبق فنكر، وبطل ببسي.', price: 15000 },
        { id: 'offer-tarboush', name: 'عرض طربوش', img: 'img/offer-tarboush.webp', tall: true, qtyLabel: 'كم عرض تريد؟',
          desc: '2 تويستر، 2 بركر بالجبن، 1 زنكر بالجبن، صلصات متنوعة، و4 ببسي صغير.', price: 12000 },
        { id: 'offer-lamma', name: 'عرض اللمة', img: 'img/offer-lamma.webp', tall: true, qtyLabel: 'كم عرض تريد؟',
          desc: '2 بيتزا دجاج، 2 بركر بالجبن، صلصات، وبطل ببسي كبير.', price: 10000 }
      ]
    },
    {
      id: 'pizza', name: 'بيتزا', img: 'img/pizza-mixed.webp',
      desc: 'عرض البيتزا: ويا كل 3 قطع بيتزا ببسي كبير مجاناً، وويا كل 4 قطع القطعة الخامسة مجاناً.',
      items: [
        { id: 'pizza-tarboush', name: 'بيتزا طربوش', img: 'img/pizza-mixed.webp', price: 3000 },
        { id: 'pizza-chicken', name: 'بيتزا دجاج', img: 'img/pizza-chicken.webp', price: 3000 },
        { id: 'pizza-meat', name: 'بيتزا لحم', img: 'img/pizza-mushroom.webp', price: 4000 },
        { id: 'pizza-sausage', name: 'بيتزا صوصج', img: 'img/pizza-pepperoni.webp', price: 3000 },
        { id: 'pizza-veg', name: 'بيتزا خضار', img: 'img/pizza-veg.webp', price: 3000 },
        { id: 'pizza-pepperoni', name: 'بيتزا ببروني', img: 'img/pizza-pepperoni.webp', price: 3000 },
        { id: 'pizza-margherita', name: 'بيتزا مارغريتا', img: 'img/pizza-margherita.webp', price: 3000 },
        { id: 'pizza-bbq', name: 'بيتزا باربكيو', img: 'img/pizza-olive.webp', price: 3000 },
        { id: 'pizza-mix', name: 'بيتزا مشكل', img: 'img/pizza-olive.webp', price: 5000 },
        { id: 'pizza-seasons', name: 'بيتزا فصول الأربعة', img: 'img/pizza-mixed.webp', price: 5000 },
        { id: 'pizza-falafel', name: 'بيتزا طربوش فلافل', img: 'img/pizza-veg.webp', price: 3000 }
      ]
    },
    {
      id: 'burger', name: 'بركر', img: 'img/burger-cheese.webp', desc: 'بركر طربوش بخبز البركر، والجديد بخبز الصاج.',
      items: [
        { id: 'burger-classic', name: 'بركر طربوش كلاسك', img: 'img/burger-classic.webp', price: 1500 },
        { id: 'burger-cheese', name: 'بركر طربوش بالجبن', img: 'img/burger-cheese.webp', price: 2000 },
        { id: 'burger-double', name: 'بركر طربوش دبل', img: 'img/burger-double.webp', price: 2000 },
        { id: 'burger-double-cheese', name: 'بركر طربوش دبل بالجبن', img: 'img/burger-double.webp', price: 2500 },
        { id: 'burger-spicy', name: 'بركر طربوش سبايسي', img: 'img/burger-classic.webp', price: 1500 },
        { id: 'burger-chicken', name: 'بركر دجاج', img: 'img/zinger.webp', price: 2000 },
        { id: 'saj-burger', name: 'صاج بركر', tag: 'جديد', price: 1500 },
        { id: 'saj-burger-cheese', name: 'صاج بركر بالجبن', tag: 'جديد', price: 2000 },
        { id: 'saj-burger-double-cheese', name: 'صاج بركر دبل بالجبن', tag: 'جديد', price: 2500 }
      ]
    },
    {
      id: 'saj', name: 'صاج', img: 'img/saj.webp', desc: 'لفّات الصاج، والصحون تجي ويا ماعون مقبلات.',
      items: [
        { id: 'saj-tarboush-cheese', name: 'صاج طربوش بالجبن', tag: 'جديد', img: 'img/saj.webp', price: 2500 },
        { id: 'saj-italian-chicken', name: 'صاج ايطالي دجاج', img: 'img/saj.webp', price: 3000 },
        { id: 'saj-italian-meat', name: 'صاج ايطالي لحم', img: 'img/saj.webp', price: 4000 },
        { id: 'saj-chicken', name: 'صاج دجاج', img: 'img/saj.webp', price: 2000 },
        { id: 'saj-meat', name: 'صاج لحم', img: 'img/saj.webp', price: 2500 },
        { id: 'saj-plate-chicken', name: 'صحن صاج دجاج', desc: 'ويا ماعون مقبلات.', price: 5000 },
        { id: 'saj-plate-meat', name: 'صحن صاج لحم', desc: 'ويا ماعون مقبلات.', price: 6000 },
        { id: 'saj-plate-mix', name: 'صحن صاج مشكل', desc: 'لحم ودجاج، ويا ماعون مقبلات.', price: 8000 }
      ]
    },
    {
      id: 'rizo', name: 'ريزو', img: 'img/rizo.webp', desc: 'ريزو بحجمين: صغير وكبير.',
      items: [
        { id: 'rizo-classic', name: 'ريزو طربوش كلاسك', img: 'img/rizo.webp', variantLabel: 'اختار الحجم',
          variants: [{ name: 'صغير', price: 3000 }, { name: 'كبير', price: 4000 }] },
        { id: 'rizo-smoked', name: 'ريزو مدخن', img: 'img/rizo.webp', variantLabel: 'اختار الحجم',
          variants: [{ name: 'صغير', price: 3000 }, { name: 'كبير', price: 4000 }] },
        { id: 'rizo-spicy', name: 'ريزو سبايسي', img: 'img/rizo.webp', variantLabel: 'اختار الحجم',
          variants: [{ name: 'صغير', price: 3000 }, { name: 'كبير', price: 4000 }] },
        { id: 'rizo-cheese', name: 'ريزو بالجبن', img: 'img/rizo.webp', variantLabel: 'اختار الحجم',
          variants: [{ name: 'صغير', price: 4000 }, { name: 'كبير', price: 5000 }] },
        { id: 'rizo-chicken', name: 'ريزو كص دجاج', img: 'img/rizo.webp', desc: 'حجم كبير.', price: 4000 },
        { id: 'rizo-meat', name: 'ريزو كص لحم', img: 'img/rizo.webp', desc: 'حجم كبير.', price: 5000 }
      ]
    },
    {
      id: 'crispy', name: 'كرسبي', img: 'img/crispy.webp', desc: 'ويا كل وجبة كرسبي ببسي.',
      items: [
        { id: 'crispy', name: 'وجبة كرسبي', img: 'img/crispy.webp', desc: 'قطع دجاج كرسبي، ويا ببسي.', variantLabel: 'اختار عدد القطع',
          variants: [
            { name: '4 قطع', price: 5000 },
            { name: '6 قطع', price: 7000 },
            { name: '9 قطع', price: 10000 }
          ] }
      ]
    },
    {
      id: 'sandwich', name: 'سندويش', img: 'img/zinger.webp',
      items: [
        { id: 'zinger', name: 'زنكر', img: 'img/zinger.webp', price: 2500 },
        { id: 'zinger-cheese', name: 'زنكر بالجبن', img: 'img/zinger.webp', price: 3000 },
        { id: 'twister', name: 'تويستر', img: 'img/twister.webp', price: 2500 },
        { id: 'filler', name: 'فلر', price: 2500 }
      ]
    },
    {
      id: 'meals', name: 'الوجبات', img: 'img/saj.webp', desc: 'كل وجبة تجي ويا ببسي وفنكر وصلصة.',
      items: [
        { id: 'meal-italian-chicken', name: 'وجبة صاج ايطالي دجاج', img: 'img/saj.webp', desc: 'ببسي + فنكر + صلصة.', price: 4000 },
        { id: 'meal-italian-meat', name: 'وجبة صاج ايطالي لحم', img: 'img/saj.webp', desc: 'ببسي + فنكر + صلصة.', price: 5000 },
        { id: 'meal-chicken-cut', name: 'وجبة صاج دجاج مقطع', img: 'img/saj.webp', desc: 'ببسي + فنكر + صلصة.', price: 2500 },
        { id: 'meal-meat-cut', name: 'وجبة صاج لحم مقطع', img: 'img/saj.webp', desc: 'ببسي + فنكر + صلصة.', price: 3000 },
        { id: 'meal-falafel-cut', name: 'وجبة صاج فلافل مقطع', desc: 'ببسي + فنكر + صلصة.', price: 2000 },
        { id: 'meal-burger-cut', name: 'وجبة بركر مقطع', img: 'img/burger-cheese.webp', desc: 'ببسي + فنكر + صلصة.', price: 2000 }
      ]
    },
    {
      id: 'lagham', name: 'لغم',
      items: [
        { id: 'lagham-burger', name: 'لغم بركر', price: 4000 },
        { id: 'lagham-meat', name: 'لغم لحم', price: 6000 },
        { id: 'lagham-chicken', name: 'لغم دجاج', price: 5000 },
        { id: 'lagham-mix', name: 'لغم مشكل', price: 6000 }
      ]
    },
    {
      id: 'falafel', name: 'فلافل', desc: 'لفة وصاج وصحون، والصحن يجي ويا مقبلات.',
      items: [
        { id: 'falafel-roll', name: 'لفة فلافل', price: 500 },
        { id: 'falafel-saj', name: 'صاج فلافل', price: 1000 },
        { id: 'falafel-plate', name: 'صحن فلافل', variantLabel: 'اختار الحجم',
          variants: [
            { name: '25 حبة', note: 'ويا ماعون مقبلات', price: 3000 },
            { name: '35 حبة', note: 'ويا ماعون مقبلات', price: 4000 },
            { name: '45 حبة', note: 'ويا ماعونين مقبلات', price: 5000 }
          ] }
      ]
    },
    {
      id: 'fries', name: 'بطاطا',
      items: [
        { id: 'fries-popcorn', name: 'طبق بوب كورن', price: 4000 },
        { id: 'fries-crispy-chicken', name: 'طبق كرسبي فرايز دجاج', img: 'img/crispy.webp', price: 3000 },
        { id: 'fries-sauce', name: 'طبق فنكر بالصلصة الخاصة', price: 2000 },
        { id: 'fries-finger-crispy', name: 'طبق فنكر كرسبي دجاج', price: 3000 },
        { id: 'fries-meat', name: 'طبق فنكر باللحم', price: 3000 }
      ]
    },
    {
      id: 'drinks', name: 'مشروبات', img: 'img/pepsi.webp',
      items: [
        { id: 'pepsi', name: 'ببسي', img: 'img/pepsi.webp', tall: true, qtyLabel: 'كم تريد؟', variantLabel: 'اختار الحجم',
          variants: [{ name: 'كبير', price: 1000 }, { name: 'صغير', price: 500 }] },
        { id: 'seven', name: 'سفن', qtyLabel: 'كم تريد؟', price: 500 },
        { id: 'mirinda', name: 'ميرندا', qtyLabel: 'كم تريد؟', price: 500 },
        { id: 'laban', name: 'لبن', qtyLabel: 'كم تريد؟', price: 500 }
      ]
    }
  ]
};
