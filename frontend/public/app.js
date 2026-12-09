'use strict';
/* Shetty Coastal Dine storefront.
   Plain JavaScript, no build step. Talks to the API gateway through /api (nginx forwards it).
   Every value that comes from the server or the customer is escaped before it goes into the page. */
(function () {
  const API = '/api';
  const app = document.getElementById('app');

  // ---------- small helpers ----------
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ESC[c]);
  const money = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });
  const inr = (n) => money.format(Number(n) || 0);
  const when = (t) => new Date(t).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
  const first = (n) => String(n || 'there').trim().split(/\s+/)[0];
  const digits = (v, max) => String(v || '').replace(/\D/g, '').slice(0, max);

  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* storage blocked */ } },
    del(k) { try { localStorage.removeItem(k); } catch (e) { /* storage blocked */ } },
  };

  const ICON = {
    'veg-soups': '🍲', 'non-veg-soups': '🍜',
    'veg-starters': '🥦', 'chicken-starters': '🍗', 'mutton-starters': '🍢', 'egg-starters': '🍳',
    fish: '🐟', prawns: '🦐', 'crab-squid': '🦀',
    'chicken-ghee-roast': '🍛', 'mutton-ghee-roast': '🍛', 'seafood-ghee-roast': '🦐', 'egg-ghee-roast': '🍳', 'veg-ghee-roast': '🍛',
    'veg-curries': '🥘', 'chicken-curries': '🍛', 'mutton-curries': '🍖', 'egg-curries': '🍳',
    biryani: '🍚', rice: '🍚', 'dosa-appam': '🥞', combos: '🍽️', breads: '🫓',
    desserts: '🍮', drinks: '🥤',
  };
  const CAT_ICON = { soups: '🍲', starters: '🍢', seafood: '🦐', 'ghee-roast': '🍛', 'main-course': '🥘', 'biryani-rice': '🍚', 'breads-dosa': '🥞', 'desserts-drinks': '🍮' };
  const GRADS = [
    ['#fde3c8', '#f6bd86'], ['#cfe9ec', '#9fd0d8'], ['#fbd9d3', '#f2a99d'], ['#dcecd0', '#b3d79b'],
    ['#fbefc0', '#f3d878'], ['#f3dccb', '#dfb592'], ['#e1ecf5', '#b8cfe6'], ['#f5d6e0', '#e8a9bf'],
  ];
  const TYPE_PHOTO = {
    'veg-soups': 'images/soup-veg.jpg',
    'non-veg-soups': 'images/soup-nonveg.jpg',
    'veg-starters': 'images/starter-veg.jpg',
    'chicken-starters': 'images/starter-chicken.jpg',
    'mutton-starters': 'images/starter-mutton.jpg',
    'egg-starters': 'images/starter-chicken.jpg',
    fish: 'images/seafood-fish.jpg',
    prawns: 'images/seafood-prawns.jpg',
    'crab-squid': 'images/seafood-prawns.jpg',
    'chicken-ghee-roast': 'images/ghee-roast-chicken.jpg',
    'mutton-ghee-roast': 'images/ghee-roast-chicken.jpg',
    'seafood-ghee-roast': 'images/ghee-roast-seafood.jpg',
    'egg-ghee-roast': 'images/ghee-roast-veg.jpg',
    'veg-ghee-roast': 'images/ghee-roast-veg.jpg',
    'veg-curries': 'images/curry-veg.jpg',
    'chicken-curries': 'images/curry-nonveg.jpg',
    'mutton-curries': 'images/curry-nonveg.jpg',
    'egg-curries': 'images/curry-nonveg.jpg',
    biryani: 'images/course-biryani-rice.jpg',
    rice: 'images/course-biryani-rice.jpg',
    'dosa-appam': 'images/course-breads-dosa.jpg',
    combos: 'images/ghee-roast-chicken.jpg',
    breads: 'images/course-breads-dosa.jpg',
    desserts: 'images/course-desserts-drinks.jpg',
    drinks: 'images/drink-juice.jpg',
  };
  const CAT_PHOTO = {
    soups: 'images/course-soups.jpg',
    starters: 'images/course-starters.jpg',
    seafood: 'images/course-seafood.jpg',
    'ghee-roast': 'images/course-ghee-roast.jpg',
    'main-course': 'images/course-main-course.jpg',
    'biryani-rice': 'images/course-biryani-rice.jpg',
    'breads-dosa': 'images/course-breads-dosa.jpg',
    'desserts-drinks': 'images/course-desserts-drinks.jpg',
  };

  // Exact dish-accurate Indian & coastal food photography (Primary + Backup URL + Local Offline Fallback)
  const W = 'https://commons.wikimedia.org/wiki/Special:FilePath/';
  const DISH_PHOTOS = {
    // ---- Soups (12) ----
    'tomato basil soup': [
      W + 'Tomato_soup_with_basil.jpg?width=700',
      'https://images.unsplash.com/photo-1547592166-23ac45744acd?auto=format&fit=crop&w=700&q=80',
    ],
    'sweet corn vegetable soup': [
      W + 'Sweet_corn_soup.jpg?width=700',
      'https://images.unsplash.com/photo-1603105037880-880cd4edfb0d?auto=format&fit=crop&w=700&q=80',
    ],
    'hot and sour vegetable soup': [
      W + 'Hot_and_sour_soup.jpg?width=700',
      'https://images.unsplash.com/photo-1588566565463-180a5b2090d2?auto=format&fit=crop&w=700&q=80',
    ],
    'cream of mushroom soup': [
      W + 'Cream_of_mushroom_soup.jpg?width=700',
      'https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=700&q=80',
    ],
    'veg manchow soup': [
      W + 'Manchow_soup.jpg?width=700',
      'https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&w=700&q=80',
    ],
    'chicken sweet corn soup': [
      W + 'Chicken_corn_soup.jpg?width=700',
      'https://images.unsplash.com/photo-1616501268209-edfff098fdd2?auto=format&fit=crop&w=700&q=80',
    ],
    'chicken hot and sour soup': [
      W + 'Chicken_hot_and_sour_soup.jpg?width=700',
      'https://images.unsplash.com/photo-1534422298391-e4f8c172dddb?auto=format&fit=crop&w=700&q=80',
    ],
    'chicken manchow soup': [
      W + 'Chicken_Manchow_Soup.jpg?width=700',
      'https://images.unsplash.com/photo-1623341214825-9f4f963727da?auto=format&fit=crop&w=700&q=80',
    ],
    'mutton paya soup': [
      W + 'Paya_soup.jpg?width=700',
      'https://images.unsplash.com/photo-1547592166-23ac45744acd?auto=format&fit=crop&w=700&q=80',
    ],
    'prawn lemon coriander soup': [
      W + 'Tom_yum_kung.jpg?width=700',
      'https://images.unsplash.com/photo-1559847844-5315695dadae?auto=format&fit=crop&w=700&q=80',
    ],
    'crab meat soup': [
      W + 'Crab_soup.jpg?width=700',
      'https://images.unsplash.com/photo-1565299585323-38d6b0865b47?auto=format&fit=crop&w=700&q=80',
    ],
    'egg drop soup': [
      W + 'Egg_drop_soup.jpg?width=700',
      'https://images.unsplash.com/photo-1603105037880-880cd4edfb0d?auto=format&fit=crop&w=700&q=80',
    ],

    // ---- Starters (21) ----
    'gobi manchurian dry': [
      W + 'Gobi_Manchurian.jpg?width=700',
      W + 'Gobi_manchurian.jpg?width=700',
    ],
    'paneer tikka': [
      W + 'Paneer_tikka.jpg?width=700',
      'https://images.unsplash.com/photo-1567188040759-fb8a883dc6d8?auto=format&fit=crop&w=700&q=80',
    ],
    'crispy corn': [
      W + 'Crispy_corn.jpg?width=700',
      'https://images.unsplash.com/photo-1551754655-cd27e38d2076?auto=format&fit=crop&w=700&q=80',
    ],
    'hara bhara kebab': [
      W + 'Hara_Bhara_Kabab.jpg?width=700',
      W + 'Hara_bhara_kabab.jpg?width=700',
    ],
    'mushroom pepper fry': [
      W + 'Mushroom_pepper_fry.jpg?width=700',
      W + 'Kadai_mushroom.jpg?width=700',
    ],
    'veg spring rolls': [
      W + 'Spring_rolls.jpg?width=700',
      'https://images.unsplash.com/photo-1606335543042-57c525922933?auto=format&fit=crop&w=700&q=80',
    ],
    'paneer 65': [
      W + 'Paneer_65.jpg?width=700',
      W + 'Paneer_tikka.jpg?width=700',
    ],
    'baby corn chilli': [
      W + 'Chilli_baby_corn.jpg?width=700',
      W + 'Baby_corn_manchurian.jpg?width=700',
    ],
    'chicken 65': [
      W + 'Chicken_65.jpg?width=700',
      'https://images.unsplash.com/photo-1610057099443-fde8c9d50f9b?auto=format&fit=crop&w=700&q=80',
    ],
    'chicken tikka': [
      W + 'Chicken_tikka.jpg?width=700',
      'https://images.unsplash.com/photo-1599487488170-d11ec9c172f0?auto=format&fit=crop&w=700&q=80',
    ],
    'tandoori chicken (half)': [
      W + 'Tandoori_chicken.jpg?width=700',
      'https://images.unsplash.com/photo-1628294895950-9805252327bc?auto=format&fit=crop&w=700&q=80',
    ],
    'chicken lollipop': [
      W + 'Chicken_lollipop.jpg?width=700',
      'https://images.unsplash.com/photo-1562967914-608f82629710?auto=format&fit=crop&w=700&q=80',
    ],
    'pepper chicken dry': [
      W + 'Pepper_chicken.jpg?width=700',
      W + 'Chicken_sukka.jpg?width=700',
    ],
    'chicken malai tikka': [
      W + 'Chicken_malai_tikka.jpg?width=700',
      W + 'Murgh_malai_kebab.jpg?width=700',
    ],
    'mutton seekh kebab': [
      W + 'Seekh_kebab.jpg?width=700',
      'https://images.unsplash.com/photo-1529042410759-befb1204b468?auto=format&fit=crop&w=700&q=80',
    ],
    'mutton pepper fry': [
      W + 'Mutton_pepper_fry.jpg?width=700',
      W + 'Mutton_chukka.jpg?width=700',
    ],
    'egg 65': [
      W + 'Egg_65.jpg?width=700',
      W + 'Egg_pakora.jpg?width=700',
    ],
    'egg bhurji masala': [
      W + 'Egg_bhurji.jpg?width=700',
      'https://images.unsplash.com/photo-1525351484163-7529414344d8?auto=format&fit=crop&w=700&q=80',
    ],
    'boiled egg pepper fry': [
      W + 'Egg_pepper_fry.jpg?width=700',
      W + 'Egg_roast.jpg?width=700',
    ],
    'egg pakora': [
      W + 'Egg_pakora.jpg?width=700',
      W + 'Egg_bonda.jpg?width=700',
    ],
    'egg masala omelette': [
      W + 'Masala_omelette.jpg?width=700',
      'https://images.unsplash.com/photo-1510693206972-df098062cb71?auto=format&fit=crop&w=700&q=80',
    ],

    // ---- Seafood: Fish, Prawns, Crab & Squid (17) ----
    'pomfret tawa fry': [
      W + 'Pomfret_fry.jpg?width=700',
      'https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?auto=format&fit=crop&w=700&q=80',
    ],
    'surmai (kingfish) fry': [
      W + 'King_fish_fry.jpg?width=700',
      W + 'Seer_fish_fry.jpg?width=700',
    ],
    'fish tikka': [
      W + 'Fish_tikka.jpg?width=700',
      'https://images.unsplash.com/photo-1535140728325-a4d3707eee61?auto=format&fit=crop&w=700&q=80',
    ],
    'mangalorean fish curry': [
      W + 'Mangalorean_fish_curry.jpg?width=700',
      W + 'Fish_curry.jpg?width=700',
    ],
    'bangda (mackerel) fry': [
      W + 'Bangda_fry.jpg?width=700',
      W + 'Mackerel_fry.jpg?width=700',
    ],
    'crispy fish fingers': [
      W + 'Fish_fingers.jpg?width=700',
      'https://images.unsplash.com/photo-1544943910-4c1dc44aab44?auto=format&fit=crop&w=700&q=80',
    ],
    'fish pulimunchi': [
      W + 'Fish_pulimunchi.jpg?width=700',
      W + 'Fish_curry.jpg?width=700',
    ],
    'anjal rava fry': [
      W + 'Anjal_fry.jpg?width=700',
      W + 'Rava_fish_fry.jpg?width=700',
    ],
    'prawn koliwada': [
      W + 'Prawn_koliwada.jpg?width=700',
      'https://images.unsplash.com/photo-1565680018434-b513d5e5fd47?auto=format&fit=crop&w=700&q=80',
    ],
    'prawns tawa fry': [
      W + 'Prawn_fry.jpg?width=700',
      W + 'Prawns_fry.jpg?width=700',
    ],
    'prawn masala curry': [
      W + 'Prawn_curry.jpg?width=700',
      W + 'Prawn_masala.jpg?width=700',
    ],
    'butter garlic prawns': [
      W + 'Garlic_butter_shrimp.jpg?width=700',
      'https://images.unsplash.com/photo-1625943553852-781c6dd46faa?auto=format&fit=crop&w=700&q=80',
    ],
    'prawn sukka': [
      W + 'Prawn_sukka.jpg?width=700',
      W + 'Prawn_masala.jpg?width=700',
    ],
    'tiger prawn grill': [
      W + 'Grilled_prawns.jpg?width=700',
      'https://images.unsplash.com/photo-1553621042-f6e147245754?auto=format&fit=crop&w=700&q=80',
    ],
    'butter pepper garlic crab': [
      W + 'Crab_fry.jpg?width=700',
      W + 'Crab_masala.jpg?width=700',
    ],
    'crab masala': [
      W + 'Crab_curry.jpg?width=700',
      W + 'Crab_masala.jpg?width=700',
    ],
    'calamari rings': [
      W + 'Fried_calamari.jpg?width=700',
      W + 'Squid_rings.jpg?width=700',
    ],

    // ---- Ghee Roast (13) ----
    'chicken ghee roast': [
      W + 'Chicken_ghee_roast.jpg?width=700',
      W + 'Kori_rotti.jpg?width=700',
    ],
    'mutton ghee roast': [
      W + 'Mutton_ghee_roast.jpg?width=700',
      W + 'Mutton_chukka.jpg?width=700',
    ],
    'prawn ghee roast': [
      W + 'Prawn_ghee_roast.jpg?width=700',
      W + 'Prawn_masala.jpg?width=700',
    ],
    'fish ghee roast': [
      W + 'Fish_ghee_roast.jpg?width=700',
      W + 'Pomfret_fry.jpg?width=700',
    ],
    'crab ghee roast': [
      W + 'Crab_ghee_roast.jpg?width=700',
      W + 'Crab_masala.jpg?width=700',
    ],
    'squid ghee roast': [
      W + 'Squid_ghee_roast.jpg?width=700',
      W + 'Squid_masala.jpg?width=700',
    ],
    'egg ghee roast': [
      W + 'Egg_ghee_roast.jpg?width=700',
      W + 'Egg_roast.jpg?width=700',
    ],
    'boiled egg ghee roast': [
      W + 'Egg_roast.jpg?width=700',
      W + 'Kerala_egg_roast.jpg?width=700',
    ],
    'egg bhurji ghee roast': [
      W + 'Egg_masala_roast.jpg?width=700',
      W + 'Egg_bhurji.jpg?width=700',
    ],
    'paneer ghee roast': [
      W + 'Paneer_ghee_roast.jpg?width=700',
      W + 'Paneer_tikka_masala.jpg?width=700',
    ],
    'mushroom ghee roast': [
      W + 'Mushroom_ghee_roast.jpg?width=700',
      W + 'Kadai_mushroom.jpg?width=700',
    ],
    'gobi ghee roast': [
      W + 'Gobi_ghee_roast.jpg?width=700',
      W + 'Gobi_Manchurian.jpg?width=700',
    ],
    'baby corn ghee roast': [
      W + 'Baby_corn_ghee_roast.jpg?width=700',
      W + 'Chilli_baby_corn.jpg?width=700',
    ],

    // ---- Main Course (18) ----
    'paneer butter masala': [
      W + 'Paneer_butter_masala.jpg?width=700',
      W + 'Paneer_makhani.jpg?width=700',
    ],
    'kadai paneer': [
      W + 'Kadai_paneer.jpg?width=700',
      W + 'Karahi_paneer.jpg?width=700',
    ],
    'dal tadka': [
      W + 'Dal_tadka.jpg?width=700',
      'https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=700&q=80',
    ],
    'dal makhani': [
      W + 'Dal_makhani.jpg?width=700',
      'https://images.unsplash.com/photo-1585937421612-70a008356fbe?auto=format&fit=crop&w=700&q=80',
    ],
    'veg kolhapuri': [
      W + 'Veg_kolhapuri.jpg?width=700',
      W + 'Mix_veg_curry.jpg?width=700',
    ],
    'mushroom masala': [
      W + 'Mushroom_masala.jpg?width=700',
      W + 'Kadai_mushroom.jpg?width=700',
    ],
    'malai kofta': [
      W + 'Malai_kofta.jpg?width=700',
      W + 'Navratan_korma.jpg?width=700',
    ],
    'butter chicken': [
      W + 'Butter_chicken.jpg?width=700',
      'https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?auto=format&fit=crop&w=700&q=80',
    ],
    'chicken chettinad': [
      W + 'Chicken_Chettinad.jpg?width=700',
      W + 'Chicken_chettinad.jpg?width=700',
    ],
    'kundapur chicken curry': [
      W + 'Kundapur_chicken.jpg?width=700',
      W + 'Kori_gassi.jpg?width=700',
    ],
    'kori gassi (mangalorean chicken curry)': [
      W + 'Kori_gassi.jpg?width=700',
      W + 'Mangalorean_chicken_curry.jpg?width=700',
    ],
    'chicken sukka': [
      W + 'Chicken_sukka.jpg?width=700',
      W + 'Chicken_chukka.jpg?width=700',
    ],
    'mutton rogan josh': [
      W + 'Rogan_josh.jpg?width=700',
      'https://images.unsplash.com/photo-1545247181-516773cae754?auto=format&fit=crop&w=700&q=80',
    ],
    'mutton sukka': [
      W + 'Mutton_sukka.jpg?width=700',
      W + 'Mutton_chukka.jpg?width=700',
    ],
    'egg curry': [
      W + 'Egg_curry.jpg?width=700',
      W + 'Anda_curry.jpg?width=700',
    ],
    'mangalorean egg curry': [
      W + 'Mangalorean_egg_curry.jpg?width=700',
      W + 'Egg_curry.jpg?width=700',
    ],
    'egg kheema masala': [
      W + 'Egg_keema_masala.jpg?width=700',
      W + 'Egg_masala.jpg?width=700',
    ],
    'chettinad egg masala': [
      W + 'Egg_masala.jpg?width=700',
      W + 'Egg_curry.jpg?width=700',
    ],

    // ---- Biryani & Rice (16) ----
    'veg dum biryani': [
      W + 'Vegetable_biryani.jpg?width=700',
      'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=700&q=80',
    ],
    'paneer biryani': [
      W + 'Paneer_biryani.jpg?width=700',
      'https://images.unsplash.com/photo-1589302168068-964664d93dc0?auto=format&fit=crop&w=700&q=80',
    ],
    'chicken dum biryani': [
      W + 'Chicken_biryani.jpg?width=700',
      'https://images.unsplash.com/photo-1633945274405-b6c8069047b0?auto=format&fit=crop&w=700&q=80',
    ],
    'mutton dum biryani': [
      W + 'Mutton_biryani.jpg?width=700',
      'https://images.unsplash.com/photo-1642821373181-696a54913e93?auto=format&fit=crop&w=700&q=80',
    ],
    'prawn biryani': [
      W + 'Prawn_biryani.jpg?width=700',
      'https://images.unsplash.com/photo-1596797038530-2c107229654b?auto=format&fit=crop&w=700&q=80',
    ],
    'fish biryani': [
      W + 'Fish_biryani.jpg?width=700',
      'https://images.unsplash.com/photo-1631515243349-e0cb75fb8d3a?auto=format&fit=crop&w=700&q=80',
    ],
    'egg biryani': [
      W + 'Egg_biryani.jpg?width=700',
      'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=700&q=80',
    ],
    'egg dum biryani': [
      W + 'Egg_dum_biryani.jpg?width=700',
      W + 'Egg_biryani.jpg?width=700',
    ],
    'family pack chicken biryani (serves 4)': [
      W + 'Hyderabadi_Chicken_Biryani.jpg?width=700',
      'https://images.unsplash.com/photo-1633945274405-b6c8069047b0?auto=format&fit=crop&w=700&q=80',
    ],
    'ghee rice': [
      W + 'Ghee_rice.jpg?width=700',
      'https://images.unsplash.com/photo-1516684732162-798a0062be99?auto=format&fit=crop&w=700&q=80',
    ],
    'jeera rice': [
      W + 'Jeera_rice.jpg?width=700',
      'https://images.unsplash.com/photo-1536304993881-ff6e9eefa2a6?auto=format&fit=crop&w=700&q=80',
    ],
    'steamed rice': [
      W + 'Steamed_rice.jpg?width=700',
      W + 'White_rice.jpg?width=700',
    ],
    'curd rice': [
      W + 'Curd_rice.jpg?width=700',
      W + 'Thayir_sadam.jpg?width=700',
    ],
    'veg fried rice': [
      W + 'Vegetable_fried_rice.jpg?width=700',
      'https://images.unsplash.com/photo-1603133872878-684f208fb84b?auto=format&fit=crop&w=700&q=80',
    ],
    'chicken fried rice': [
      W + 'Chicken_fried_rice.jpg?width=700',
      'https://images.unsplash.com/photo-1603133872878-684f208fb84b?auto=format&fit=crop&w=700&q=80',
    ],
    'egg fried rice': [
      W + 'Egg_fried_rice.jpg?width=700',
      W + 'Egg_fried_rice_in_India.jpg?width=700',
    ],

    // ---- Breads & Dosa (12) ----
    'neer dosa (3 pieces)': [
      W + 'Neer_dosa.jpg?width=700',
      'https://images.unsplash.com/photo-1668236543090-82eba5ee5976?auto=format&fit=crop&w=700&q=80',
    ],
    'ghee roast dosa': [
      W + 'Ghee_roast_dosa.jpg?width=700',
      'https://images.unsplash.com/photo-1630383249896-424e482df921?auto=format&fit=crop&w=700&q=80',
    ],
    'masala dosa': [
      W + 'Masala_dosa.jpg?width=700',
      'https://images.unsplash.com/photo-1589301760014-d929f3979dbc?auto=format&fit=crop&w=700&q=80',
    ],
    'set dosa (3 pieces)': [
      W + 'Set_dosa.jpg?width=700',
      'https://images.unsplash.com/photo-1610192244261-3f33de3f55e4?auto=format&fit=crop&w=700&q=80',
    ],
    'appam (3 pieces)': [
      W + 'Appam.jpg?width=700',
      W + 'Palappam.jpg?width=700',
    ],
    'idli (3 pieces)': [
      W + 'Idli.jpg?width=700',
      'https://images.unsplash.com/photo-1589301760014-d929f3979dbc?auto=format&fit=crop&w=700&q=80',
    ],
    'egg dosa': [
      W + 'Egg_dosa.jpg?width=700',
      W + 'Mutta_dosa.jpg?width=700',
    ],
    'chicken ghee roast with neer dosa': [
      W + 'Chicken_ghee_roast.jpg?width=700',
      W + 'Neer_dosa.jpg?width=700',
    ],
    'butter naan': [
      W + 'Butter_naan.jpg?width=700',
      'https://images.unsplash.com/photo-1626074353765-517a681e40be?auto=format&fit=crop&w=700&q=80',
    ],
    'garlic naan': [
      W + 'Garlic_naan.jpg?width=700',
      W + 'Butter_naan.jpg?width=700',
    ],
    'tandoori roti': [
      W + 'Tandoori_roti.jpg?width=700',
      W + 'Roti.jpg?width=700',
    ],
    'malabar parotta': [
      W + 'Malabar_parotta.jpg?width=700',
      W + 'Parotta.jpg?width=700',
    ],

    // ---- Desserts & Drinks (13) ----
    'gulab jamun (2 pieces)': [
      W + 'Gulab_jamun.jpg?width=700',
      'https://images.unsplash.com/photo-1589119908995-c6837fa14848?auto=format&fit=crop&w=700&q=80',
    ],
    'rasmalai (2 pieces)': [
      W + 'Rasmalai.jpg?width=700',
      W + 'Ras_malai.jpg?width=700',
    ],
    'mysore pak': [
      W + 'Mysore_pak.jpg?width=700',
      W + 'Mysore_Pak.jpg?width=700',
    ],
    'semiya payasam': [
      W + 'Semiya_payasam.jpg?width=700',
      W + 'Payasam.jpg?width=700',
    ],
    'tender coconut ice cream': [
      W + 'Coconut_ice_cream.jpg?width=700',
      'https://images.unsplash.com/photo-1563805042-7684c019e1cb?auto=format&fit=crop&w=700&q=80',
    ],
    'hot chocolate brownie': [
      W + 'Chocolate_brownie.jpg?width=700',
      'https://images.unsplash.com/photo-1564355808539-22fda35bed7e?auto=format&fit=crop&w=700&q=80',
    ],
    'fresh lime soda': [
      W + 'Fresh_lime_soda.jpg?width=700',
      'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?auto=format&fit=crop&w=700&q=80',
    ],
    'sweet lassi': [
      W + 'Sweet_lassi.jpg?width=700',
      W + 'Lassi.jpg?width=700',
    ],
    'mango lassi': [
      W + 'Mango_lassi.jpg?width=700',
      'https://images.unsplash.com/photo-1546173159-315724a31696?auto=format&fit=crop&w=700&q=80',
    ],
    'solkadhi (kokum cooler)': [
      W + 'Solkadhi.jpg?width=700',
      W + 'Sol_kadhi.jpg?width=700',
    ],
    'tender coconut water': [
      W + 'Coconut_water.jpg?width=700',
      'https://images.unsplash.com/photo-1525385133512-2f3bdd039054?auto=format&fit=crop&w=700&q=80',
    ],
    'filter coffee': [
      W + 'Indian_filter_coffee.jpg?width=700',
      'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&w=700&q=80',
    ],
    'masala chai': [
      W + 'Masala_chai.jpg?width=700',
      'https://images.unsplash.com/photo-1561336313-0bd5e0b27ec8?auto=format&fit=crop&w=700&q=80',
    ],
  };

  function localBundledPhoto(p) {
    const n = String((p && p.name) || '').toLowerCase();
    if (/coffee|chai|tea/.test(n)) return 'images/drink-coffee.jpg';
    if (/soda|lassi|solkadhi|juice|water|cooler/.test(n)) return 'images/drink-juice.jpg';
    if (/prawn|shrimp/.test(n)) return 'images/seafood-prawns.jpg';
    if (/pomfret|surmai|fish|bangda|anjal|crab|squid|calamari/.test(n)) return 'images/seafood-fish.jpg';
    if (/ghee roast/.test(n)) {
      if (/paneer|mushroom|gobi|baby corn|egg/.test(n)) return 'images/ghee-roast-veg.jpg';
      if (/prawn|fish|crab|squid/.test(n)) return 'images/ghee-roast-seafood.jpg';
      return 'images/ghee-roast-chicken.jpg';
    }
    return (p && TYPE_PHOTO[p.type]) || (p && CAT_PHOTO[p.category]) || 'images/course-main-course.jpg';
  }

  function realDishPhotos(p) {
    const n = String((p && p.name) || '').trim().toLowerCase();
    if (DISH_PHOTOS[n]) return DISH_PHOTOS[n];
    const cat = (p && p.category) || '';
    if (cat === 'soups') return [W + 'Tomato_soup_with_basil.jpg?width=700'];
    if (cat === 'starters') return [W + 'Chicken_65.jpg?width=700'];
    if (cat === 'seafood') return [W + 'Pomfret_fry.jpg?width=700'];
    if (cat === 'ghee-roast') return [W + 'Chicken_ghee_roast.jpg?width=700'];
    if (cat === 'biryani-rice') return [W + 'Chicken_biryani.jpg?width=700'];
    if (cat === 'breads-dosa') return [W + 'Masala_dosa.jpg?width=700'];
    if (cat === 'desserts-drinks') return [W + 'Gulab_jamun.jpg?width=700'];
    return [W + 'Butter_chicken.jpg?width=700'];
  }

  const icon = (p) => ICON[p.type] || CAT_ICON[p.category] || '🍽️';
  const grad = (id) => GRADS[Math.abs(Number(id) || 0) % GRADS.length];
  // A product tile: admin-uploaded photo -> primary dish photo -> backup dish photo -> local bundled fallback -> icon tile.
  const tile = (p, cls, tag) => {
    const g = grad(p.productId || p.id);
    const urls = realDishPhotos(p);
    const localFb = localBundledPhoto(p);
    const src = p && p.image ? API + p.image : urls[0];
    const fb1 = p && p.image ? urls[0] : (urls[1] || localFb);
    const fb2 = localFb;
    const photo = src ? `<img src="${esc(src)}" data-fb1="${esc(fb1)}" data-fb2="${esc(fb2)}" alt="${esc(p.name || '')}" loading="lazy" decoding="async" data-photo="1">` : '';
    return `<div class="tile ${cls || ''}" style="--g1:${g[0]};--g2:${g[1]}" aria-hidden="true"><span class="tile-icon">${icon(p)}</span>${photo}${tag ? `<span class="tile-tag">${esc(tag)}</span>` : ''}</div>`;
  };

  // Product page picture: uploaded gallery if present, otherwise the dish-specific real photo.
  function gallery(p, tag) {
    const imgs = p.images || [];
    if (!imgs.length) return tile(p, 'big', tag);
    const g = grad(p.id);
    return `<div class="gallery">
      <div class="tile big" style="--g1:${g[0]};--g2:${g[1]}"><span class="tile-icon" aria-hidden="true">${icon(p)}</span>
        <img id="main-photo" src="${esc(API + imgs[0])}" alt="${esc(p.name)}" decoding="async" data-photo="1">${tag ? `<span class="tile-tag">${esc(tag)}</span>` : ''}</div>
      ${imgs.length > 1 ? `<div class="thumbs" role="group" aria-label="Photos of ${esc(p.name)}">${imgs.map((u, i) =>
        `<button type="button" class="thumb ${i === 0 ? 'on' : ''}" data-action="photo" data-src="${esc(API + u)}" aria-label="Show photo ${i + 1} of ${imgs.length}" aria-pressed="${i === 0}"><img src="${esc(API + u)}" alt="" loading="lazy"></button>`).join('')}</div>` : ''}
    </div>`;
  }

  // The green / red / amber mark used on Indian menus: vegetarian, non-vegetarian, contains egg.
  const DIET_LABEL = { veg: 'Vegetarian', 'non-veg': 'Non-vegetarian', egg: 'Contains egg' };
  const dietMark = (d) => (DIET_LABEL[d] ? `<span class="diet ${esc(d)}" role="img" aria-label="${DIET_LABEL[d]}" title="${DIET_LABEL[d]}"></span>` : '');
  // The only choice on a dish is its spice level; single-choice dishes ("Regular") show nothing.
  const spiceNote = (s) => (s && s !== 'Regular' ? `, ${esc(s)}` : '');

  const STATUS = {
    PENDING_PAYMENT: 'Waiting for payment', PAYMENT_FAILED: 'Payment failed', CONFIRMED: 'Order confirmed', PREPARING: 'Being prepared',
    OUT_FOR_DELIVERY: 'Out for delivery', DELIVERED: 'Delivered', CANCELLED: 'Cancelled',
  };
  const PAY_METHOD = { CREDIT_CARD: 'Credit card', DEBIT_CARD: 'Debit card', UPI: 'UPI', COD: 'Pay on delivery' };
  const PAY_STATUS = { PAID: 'Paid', COD_PENDING: 'To be paid on delivery', REFUNDED: 'Refunded', CANCELLED: 'Cancelled', FAILED: 'Failed', PENDING: 'Pending' };
  const STEPS = ['CONFIRMED', 'PREPARING', 'OUT_FOR_DELIVERY', 'DELIVERED'];
  const STATES = ['Andhra Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Delhi', 'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand',
    'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Odisha', 'Punjab', 'Rajasthan', 'Tamil Nadu', 'Telangana', 'Uttar Pradesh',
    'Uttarakhand', 'West Bengal'];

  // ---------- session ----------
  const S = { token: store.get('scd_token'), user: null, cartCount: 0, categories: null, methods: null, then: null, preferAddr: null };
  try { S.user = JSON.parse(store.get('scd_user') || 'null'); } catch (e) { S.user = null; }
  if (!S.token) S.user = null;
  const loggedIn = () => Boolean(S.token && S.user);

  function saveSession(token, user) {
    S.token = token; S.user = user;
    store.set('scd_token', token); store.set('scd_user', JSON.stringify(user));
  }

  function logout(expired) {
    S.token = null; S.user = null;
    store.del('scd_token'); store.del('scd_user');
    setCartCount(0); renderHeader();
    if (expired) toast('Your session has ended. Log in again to continue.', 'err');
    if (/^#\/(cart|checkout|orders)/.test(location.hash)) route();
    else if (!expired) { if (location.hash === '#/' || !location.hash) route(); else location.hash = '#/'; }
  }

  // ---------- API ----------
  function apiError(status, message, data) {
    const e = new Error(message); e.status = status; e.data = data || null; return e;
  }

  async function api(path, opts) {
    const o = opts || {};
    const headers = {};
    if (o.body !== undefined) headers['Content-Type'] = 'application/json';
    if (S.token && o.auth !== false) headers.Authorization = 'Bearer ' + S.token;
    let res;
    try {
      res = await fetch(API + path, { method: o.method || 'GET', headers, body: o.body !== undefined ? JSON.stringify(o.body) : undefined });
    } catch (e) {
      throw apiError(0, 'Could not reach the restaurant. Check your internet connection and try again.');
    }
    let data = null;
    try { data = await res.json(); } catch (e) { /* empty body */ }
    if (res.status === 401 && S.token && o.auth !== false) logout(true);
    if (!res.ok) throw apiError(res.status, (data && data.error) || 'Something went wrong. Please try again.', data);
    return data;
  }

  // ---------- header, toasts, modal ----------
  function renderBadge() {
    const b = $('#cart-badge');
    b.hidden = !S.cartCount;
    b.textContent = S.cartCount;
    $('#cart-link').setAttribute('aria-label', S.cartCount ? `Cart, ${S.cartCount} items` : 'Cart');
  }
  const setCartCount = (n) => { S.cartCount = Number(n) || 0; renderBadge(); };

  function renderHeader() {
    const acc = $('#account');
    if (loggedIn()) {
      acc.innerHTML = `<button class="link-btn" data-action="toggle-menu" aria-haspopup="true" aria-expanded="false" id="acc-btn">Hi, <span class="acc-name">${esc(first(S.user.name))}</span></button>
        <div class="menu" id="acc-menu" hidden><a href="#/orders">My orders</a><button type="button" data-action="logout">Log out</button></div>`;
    } else {
      acc.innerHTML = '<button class="link-btn" data-action="open-login">Log in</button>';
    }
    renderBadge();
  }

  function markNav(path, p) {
    let key = '';
    if (path === '/' && !p.q) key = p.category ? 'c:' + p.category : p.diet ? 'd:' + p.diet : 'all';
    $$('#cat-nav a').forEach((a) => a.classList.toggle('on', a.dataset.nav === key));
    const si = $('#search-input');
    if (path === '/') si.value = p.q || ''; else if (document.activeElement !== si) si.value = '';
  }

  function toast(msg, kind, link) {
    const t = document.createElement('div');
    t.className = 'toast ' + (kind || '');
    t.innerHTML = `<span>${esc(msg)}</span>${link ? `<a href="${esc(link.href)}">${esc(link.label)}</a>` : ''}`;
    $('#toasts').appendChild(t);
    setTimeout(() => t.remove(), 4200);
  }

  let lastFocus = null;
  let loginTimer = null;
  function openModal(title, inner) {
    if (!$('#modal-root .modal')) lastFocus = document.activeElement;
    $('#modal-root').innerHTML = `<div class="backdrop" data-action="backdrop"><div class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <button class="modal-x" data-action="close-modal" aria-label="Close">&times;</button><h2 id="modal-title">${esc(title)}</h2>${inner}</div></div>`;
    const f = $('#modal-root input'); if (f) f.focus();
  }
  function closeModal() {
    clearInterval(loginTimer);
    if (!$('#modal-root .modal')) return;
    $('#modal-root').innerHTML = '';
    if (lastFocus && lastFocus.isConnected) lastFocus.focus();
  }

  async function withBusy(btn, label, fn) {
    if (!btn || btn.disabled) return fn();
    const old = btn.innerHTML;
    btn.disabled = true; btn.textContent = label;
    try { return await fn(); } finally { if (btn.isConnected) { btn.disabled = false; btn.innerHTML = old; } }
  }

  // ---------- login (OTP) ----------
  function openLogin(then) {
    S.then = then || null;
    loginStepPhone('');
  }
  function requireLogin(fn) { if (loggedIn()) return fn(); openLogin(fn); }

  function loginStepPhone(prefill, error) {
    clearInterval(loginTimer);
    openModal('Log in or sign up', `
      <p class="muted">We will send a one-time code to your mobile number. No password needed.</p>
      <form data-form="otp-request" novalidate>
        <div class="field"><label for="lp">Mobile number</label>
          <div class="phone"><span>+91</span><input id="lp" name="phone" inputmode="numeric" autocomplete="tel-national" maxlength="10" value="${esc(prefill)}" placeholder="10-digit number"></div></div>
        <p class="form-error" role="alert">${esc(error || '')}</p>
        <button class="btn primary block" type="submit">Send code</button>
      </form>`);
  }

  function loginStepOtp(phone, devOtp, error) {
    openModal('Enter the code', `
      <p class="muted">We sent a 6-digit code to +91 ${esc(phone)}. It is valid for 5 minutes.</p>
      ${devOtp ? `<div class="dev-otp">Test mode: your code is <strong>${esc(devOtp)}</strong></div>` : ''}
      <form data-form="otp-verify" data-phone="${esc(phone)}" novalidate>
        <div class="field"><label for="lo">6-digit code</label><input id="lo" name="otp" inputmode="numeric" autocomplete="one-time-code" maxlength="6" value="${esc(devOtp || '')}"></div>
        <div class="field"><label for="ln">Your name <span class="hint">(only if you are new here)</span></label><input id="ln" name="name" autocomplete="name" maxlength="80"></div>
        <div class="field"><label for="le">Email <span class="hint">(optional)</span></label><input id="le" name="email" type="email" autocomplete="email" maxlength="120"></div>
        <p class="form-error" role="alert">${esc(error || '')}</p>
        <button class="btn primary block" type="submit">Verify and log in</button>
      </form>
      <div class="modal-links"><button type="button" class="link-btn" data-action="change-number">Change number</button>
        <button type="button" class="link-btn" id="resend" data-action="resend" data-phone="${esc(phone)}" disabled>Resend code</button></div>`);
    let n = 30;
    clearInterval(loginTimer);
    const tick = () => {
      const b = $('#resend');
      if (!b) { clearInterval(loginTimer); return; }
      if (n > 0) { b.disabled = true; b.textContent = `Resend code in ${n}s`; n -= 1; } else { b.disabled = false; b.textContent = 'Resend code'; clearInterval(loginTimer); }
    };
    tick(); loginTimer = setInterval(tick, 1000);
  }

  async function requestOtp(phone, isResend) {
    try {
      const r = await api('/auth/request-otp', { method: 'POST', body: { phone }, auth: false });
      loginStepOtp(phone, r.devOtp);
    } catch (e) {
      if (isResend) toast(e.message, 'err'); else loginStepPhone(phone, e.message);
    }
  }

  async function verifyOtp(form) {
    const phone = form.dataset.phone;
    const otp = digits(form.otp.value, 6);
    const err = $('.form-error', form);
    if (otp.length !== 6) { err.textContent = 'Enter the 6-digit code.'; return; }
    const body = { phone, otp };
    const nameVal = form.elements.namedItem('name').value.trim();
    const emailVal = form.elements.namedItem('email').value.trim();
    if (nameVal) body.name = nameVal;
    if (emailVal) body.email = emailVal;
    const btn = $('button[type=submit]', form);
    await withBusy(btn, 'Checking...', async () => {
      try {
        const r = await api('/auth/verify-otp', { method: 'POST', body, auth: false });
        saveSession(r.token, { id: r.user.id, name: r.user.name, email: r.user.email, phone: r.user.phone });
        closeModal(); renderHeader();
        toast(r.isNewUser ? `Welcome, ${first(r.user.name)}.` : `Welcome back, ${first(r.user.name)}.`);
        try { const c = await api(`/cart/${r.user.id}`); setCartCount(c.summary.itemCount); } catch (e) { /* cart count is optional */ }
        const then = S.then; S.then = null;
        if (then) then(); else route();
      } catch (e) { err.textContent = e.message; }
    });
  }

  // ---------- router ----------
  let routeSeq = 0;
  const paint = (seq, html) => {
    if (seq !== routeSeq) return false;
    app.innerHTML = html; app.classList.remove('is-loading'); return true;
  };

  async function route() {
    const seq = ++routeSeq;
    const raw = location.hash.slice(1) || '/';
    const qi = raw.indexOf('?');
    const path = qi < 0 ? raw : raw.slice(0, qi);
    const params = Object.fromEntries(new URLSearchParams(qi < 0 ? '' : raw.slice(qi + 1)));
    closeModal();
    markNav(path, params);
    app.classList.add('is-loading');
    let m;
    try {
      if (path === '/') await shopView(seq, params);
      else if ((m = path.match(/^\/product\/(\d+)$/))) await productView(seq, m[1]);
      else if (path === '/cart') await cartView(seq);
      else if (path === '/checkout') await checkoutView(seq);
      else if (path === '/orders') await ordersView(seq);
      else if ((m = path.match(/^\/orders\/([A-Za-z0-9]+)$/))) await orderView(seq, m[1], params);
      else paint(seq, errorView(apiError(404, 'That page does not exist.')));
    } catch (e) {
      paint(seq, errorView(e));
    }
    if (seq === routeSeq) {
      document.title = (app.dataset.title ? app.dataset.title + ' | ' : '') + 'Shetty Coastal Dine';
      window.scrollTo(0, 0);
    }
  }

  const setTitle = (t) => { app.dataset.title = t || ''; };

  function loginPrompt(msg) {
    setTitle('Log in');
    return `<div class="empty"><h1>${esc(msg)}</h1><p class="muted">Log in with the one-time code we send to your mobile number.</p>
      <button class="btn primary" data-action="open-login" data-then="route">Log in</button></div>`;
  }

  function errorView(e) {
    if (e.status === 401) return loginPrompt('Log in to continue');
    setTitle('');
    if (e.status === 404) {
      return `<div class="empty"><h1>We could not find that</h1><p class="muted">${esc(e.message)}</p><a class="btn primary" href="#/">Back to the menu</a></div>`;
    }
    return `<div class="empty"><h1>Something went wrong</h1><p class="muted">${esc(e.message)}</p><button class="btn primary" data-action="retry">Try again</button></div>`;
  }

  // ---------- shop ----------
  function hashWith(patch, p, resetPage) {
    const q = new URLSearchParams();
    const next = Object.assign({}, p, patch);
    if (patch.category !== undefined) delete next.type;
    if (resetPage !== false) delete next.page;
    for (const k of ['category', 'type', 'diet', 'sort', 'q', 'page']) if (next[k]) q.set(k, next[k]);
    const s = q.toString();
    return '#/' + (s ? '?' + s : '');
  }

  function card(p) {
    const tag = p.stock === 0 ? 'Sold out today' : p.stock <= 5 ? `Only ${p.stock} left` : '';
    return `<a class="card" href="#/product/${p.id}" aria-label="${esc(p.name)}, ${inr(p.price)}">
      ${tile(p, '', tag)}
      <div class="card-body">
        <span class="brand">${esc(p.kitchen)}</span>
        <span class="name">${dietMark(p.diet)}<span>${esc(p.name)}</span></span>
        <span class="price"><b>${inr(p.price)}</b>${p.mrp > p.price ? `<s>${inr(p.mrp)}</s><span class="off">${p.discountPercent}% off</span>` : ''}</span>
        <span class="meta">Rating ${Number(p.rating).toFixed(1)} out of 5</span>
      </div></a>`;
  }

  async function shopView(seq, p) {
    if (!S.categories) S.categories = await api('/categories', { auth: false });
    const page = Math.max(1, parseInt(p.page, 10) || 1);
    const qs = new URLSearchParams();
    for (const k of ['category', 'type', 'diet', 'sort', 'q']) if (p[k]) qs.set(k, p[k]);
    qs.set('page', page); qs.set('limit', 12);
    const data = await api('/products?' + qs.toString(), { auth: false });
    const pages = Math.max(1, Math.ceil(data.total / data.limit));
    const filtered = ['category', 'type', 'diet', 'q'].some((k) => p[k]);
    const types = p.category && S.categories[p.category] ? S.categories[p.category]
      : Array.from(new Set(Object.values(S.categories).reduce((a, b) => a.concat(b), []))).sort();
    const chip = (key, value, label) => `<a class="chip ${(p[key] || '') === value ? 'on' : ''}" href="${hashWith({ [key]: value }, p)}">${label}</a>`;
    const pretty = (t) => t.replace(/-/g, ' ').replace(/^./, (c) => c.toUpperCase());

    const hero = !filtered && page === 1 ? `
      <section class="hero" aria-labelledby="hero-h">
        <div>
          <h1 id="hero-h">From the coast to your door, piping hot.</h1>
          <p>Ghee roast, fresh catch, soups, starters, biryani and more. Veg and non-veg, cooked when you order.</p>
          <ul class="perks">
            <li>Free delivery on orders above ${inr(499)}</li>
            <li>Pay by UPI, card or cash on delivery</li>
            <li>Cancel any time before we start cooking</li>
          </ul>
        </div>
        <div class="doors">
          <a class="door" href="#/?category=seafood" style="--g1:#cfe9ec;--g2:#9fd0d8;background-image:linear-gradient(to top,rgba(10,30,36,.86) 25%,rgba(10,30,36,.15) 75%),url('https://images.unsplash.com/photo-1565680018434-b513d5e5fd47?auto=format&fit=crop&w=800&q=80'),url('images/course-seafood.jpg');background-size:cover;background-position:center;color:#fff"><span class="door-icon" aria-hidden="true">🦐</span><strong>Fish and prawns</strong><small>Tawa fry, koliwada, crab</small></a>
          <a class="door" href="#/?category=ghee-roast" style="--g1:#fde3c8;--g2:#f6bd86;background-image:linear-gradient(to top,rgba(44,16,10,.86) 25%,rgba(44,16,10,.15) 75%),url('https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?auto=format&fit=crop&w=800&q=80'),url('images/course-ghee-roast.jpg');background-size:cover;background-position:center;color:#fff"><span class="door-icon" aria-hidden="true">🍛</span><strong>Ghee roast</strong><small>Chicken, mutton, prawn, paneer</small></a>
          <a class="door" href="#/?category=biryani-rice" style="--g1:#fbefc0;--g2:#f3d878;background-image:linear-gradient(to top,rgba(36,26,12,.86) 25%,rgba(36,26,12,.15) 75%),url('https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=800&q=80'),url('images/course-biryani-rice.jpg');background-size:cover;background-position:center;color:#fff"><span class="door-icon" aria-hidden="true">🍚</span><strong>Biryani</strong><small>Dum biryani, rice, pulao</small></a>
        </div>
      </section>` : '';

    const DIET_TITLE = { veg: 'Vegetarian', 'non-veg': 'Non-vegetarian', egg: 'Egg dishes' };
    const title = p.q ? `Results for "${p.q}"` : p.type ? pretty(p.type) : p.category ? pretty(p.category) : p.diet ? (DIET_TITLE[p.diet] || 'Menu') : 'Our menu';
    setTitle(p.q || p.category || '');

    const grid = data.items.length
      ? `<div class="grid">${data.items.map(card).join('')}</div>`
      : `<div class="empty"><h2>Nothing matches those filters</h2><p class="muted">Try a different word or clear the filters.</p><a class="btn primary" href="#/">See the full menu</a></div>`;

    const pager = pages > 1 ? `<nav class="pager" aria-label="Pages">
      ${page > 1 ? `<a class="btn ghost" href="${hashWith({ page: String(page - 1) }, p, false)}">Previous</a>` : ''}
      <span>Page ${page} of ${pages}</span>
      ${page < pages ? `<a class="btn ghost" href="${hashWith({ page: String(page + 1) }, p, false)}">Next</a>` : ''}</nav>` : '';

    paint(seq, `${hero}
      <div class="section-head"><h2>${esc(title)}</h2></div>
      <div class="toolbar">
        <div class="chips" role="group" aria-label="Diet">${chip('diet', '', 'All')}${chip('diet', 'veg', 'Veg')}${chip('diet', 'non-veg', 'Non-veg')}${chip('diet', 'egg', 'Egg')}</div>
        <div class="filters">
          <select data-filter="type" aria-label="Dish type"><option value="">All types</option>${types.map((t) => `<option value="${esc(t)}" ${p.type === t ? 'selected' : ''}>${esc(pretty(t))}</option>`).join('')}</select>
          <select data-filter="sort" aria-label="Sort by">
            ${[['', 'Recommended'], ['price_asc', 'Price, low to high'], ['price_desc', 'Price, high to low'], ['discount', 'Biggest offer'], ['rating', 'Top rated']]
              .map(([v, l]) => `<option value="${v}" ${(p.sort || '') === v ? 'selected' : ''}>${l}</option>`).join('')}
          </select>
        </div>
      </div>
      <p class="result-info">${data.total} ${data.total === 1 ? 'dish' : 'dishes'}</p>
      ${grid}${pager}`);
  }

  // ---------- product ----------
  async function productView(seq, id) {
    const p = await api('/products/' + id, { auth: false });
    let more = [];
    try {
      const r = await api(`/products?category=${encodeURIComponent(p.category)}&type=${encodeURIComponent(p.type)}&limit=5`, { auth: false });
      more = r.items.filter((x) => x.id !== p.id).slice(0, 4);
    } catch (e) { /* related items are optional */ }
    const single = p.sizes.length === 1;
    const maxQty = Math.min(10, Math.max(1, p.stock));
    setTitle(p.name);
    const label = (t) => t.replace(/-/g, ' ');
    paint(seq, `
      <p class="crumbs"><a href="#/">Menu</a> / <a href="#/?category=${esc(p.category)}">${esc(label(p.category))}</a> / <a href="#/?category=${esc(p.category)}&type=${esc(p.type)}">${esc(label(p.type))}</a></p>
      <article class="product">
        ${gallery(p,p.stock === 0 ? 'Sold out today' : p.stock <= 5 ? `Only ${p.stock} left` : '')}
        <div class="product-info">
          <p class="brand">${esc(p.kitchen)}</p>
          <h1>${dietMark(p.diet)} ${esc(p.name)}</h1>
          <p class="rating">Rating ${Number(p.rating).toFixed(1)} out of 5</p>
          <p class="price"><b>${inr(p.price)}</b>${p.mrp > p.price ? `<s>${inr(p.mrp)}</s><span class="off">${p.discountPercent}% off</span>` : ''}</p>
          <p class="muted">Inclusive of all taxes</p>
          <fieldset class="sizes" ${p.stock === 0 ? 'disabled' : ''} ${single ? 'hidden' : ''}><legend class="group-label">Spice level</legend>
            ${p.sizes.map((s) => `<label class="size-opt"><input type="radio" name="size" value="${esc(s)}" ${single ? 'checked' : ''}><span>${esc(s)}</span></label>`).join('')}
          </fieldset>
          <div class="buy-row">
            <select id="qty" aria-label="Quantity" ${p.stock === 0 ? 'disabled' : ''}>${Array.from({ length: maxQty }, (_, i) => `<option>${i + 1}</option>`).join('')}</select>
            <button class="btn primary" data-action="add-to-cart" data-id="${p.id}" ${p.stock === 0 ? 'disabled' : ''}>${p.stock === 0 ? 'Sold out today' : 'Add to cart'}</button>
          </div>
          <ul class="facts">
            <li>${esc(p.description)}</li>
            <li>Free delivery above ${inr(499)}, otherwise ${inr(40)}</li>
            <li>Pay by UPI, card or on delivery</li>
            <li>Cancel before we start cooking for a full refund</li>
          </ul>
        </div>
      </article>
      ${more.length ? `<div class="section-head"><h2>More ${esc(label(p.type))}</h2></div><div class="grid">${more.map(card).join('')}</div>` : ''}`);
  }

  async function addToCart(id, size, qty, btn) {
    await withBusy(btn, 'Adding...', async () => {
      try {
        const c = await api(`/cart/${S.user.id}/items`, { method: 'POST', body: { productId: id, size, quantity: qty } });
        setCartCount(c.summary.itemCount);
        toast('Added to your cart.', '', { href: '#/cart', label: 'View cart' });
      } catch (e) { toast(e.message, 'err'); }
    });
  }

  // ---------- cart ----------
  const loadCart = () => api(`/cart/${S.user.id}`);

  function cartItem(it) {
    const name = it.name || 'This item is no longer available';
    return `<div class="cart-item">
      ${it.name ? tile(it, 'mini') : ''}
      <div class="grow">
        ${it.name ? `<a href="#/product/${it.productId}">${esc(name)}</a><div class="muted">${dietMark(it.diet)} ${esc(it.kitchen)}${spiceNote(it.size)}</div>` : `<strong>${esc(name)}</strong>`}
        ${it.issue ? `<div class="issue">${esc(it.issue)}</div>` : ''}
        <div class="item-actions">
          ${it.name ? `<div class="qty-ctl" role="group" aria-label="Quantity for ${esc(name)}">
            <button data-action="qty" data-id="${it.id}" data-q="${it.quantity - 1}" ${it.quantity <= 1 ? 'disabled' : ''} aria-label="Decrease quantity">&minus;</button>
            <output>${it.quantity}</output>
            <button data-action="qty" data-id="${it.id}" data-q="${it.quantity + 1}" ${it.quantity >= 10 ? 'disabled' : ''} aria-label="Increase quantity">+</button></div>` : ''}
          <button class="link-btn" data-action="remove-item" data-id="${it.id}" style="padding:0;min-height:36px;text-decoration:underline">Remove</button>
        </div>
      </div>
      ${it.name ? `<div class="line-total">${inr(it.lineTotal)}</div>` : ''}
    </div>`;
  }

  function summaryRows(s, coupon) {
    return `<div class="summary-row"><span>Price (${s.itemCount} ${s.itemCount === 1 ? 'item' : 'items'})</span><span>${inr(s.mrpTotal)}</span></div>
      ${s.productDiscount ? `<div class="summary-row"><span>Discount</span><span class="good">&minus;${inr(s.productDiscount)}</span></div>` : ''}
      ${s.couponDiscount ? `<div class="summary-row"><span>Coupon ${esc(coupon)}</span><span class="good">&minus;${inr(s.couponDiscount)}</span></div>` : ''}
      <div class="summary-row"><span>Delivery</span><span>${s.shipping ? inr(s.shipping) : 'Free'}</span></div>
      <div class="summary-row total"><span>Total</span><span>${inr(s.total)}</span></div>`;
  }

  async function cartView(seq) {
    setTitle('Your cart');
    if (!loggedIn()) { paint(seq, loginPrompt('Log in to see your cart')); return; }
    const cart = await loadCart();
    setCartCount(cart.summary.itemCount);
    const s = cart.summary;
    if (!cart.items.length) {
      paint(seq, `<div class="empty"><h1>Your cart is empty</h1><p class="muted">Add a dish you like and it will wait for you here.</p><a class="btn primary" href="#/">Browse the menu</a></div>`);
      return;
    }
    const saving = s.productDiscount + s.couponDiscount;
    const toFree = s.shipping ? s.freeShippingAbove - s.subtotal : 0;
    paint(seq, `<h1>Your cart</h1>
      <div class="layout-2">
        <section class="panel" aria-label="Items in your cart">${cart.items.map(cartItem).join('')}</section>
        <aside class="panel summary" aria-label="Order summary">
          <h2>Order summary</h2>
          ${summaryRows(s, cart.coupon)}
          ${saving ? `<p class="save">You save ${inr(saving)} on this order.</p>` : ''}
          ${toFree > 0 ? `<p class="muted">Add ${inr(toFree)} more for free delivery.</p>` : ''}
          ${cart.coupon
            ? `<p class="applied">Coupon <strong>${esc(cart.coupon)}</strong> is on. <button class="link-btn" data-action="remove-coupon">Remove</button></p>${s.couponNote ? `<p class="issue">${esc(s.couponNote)}</p>` : ''}`
            : `<form class="coupon" data-form="coupon"><label class="visually-hidden" for="cc">Coupon code</label><input id="cc" name="code" placeholder="Coupon code" autocomplete="off"><button class="btn ghost small" type="submit">Apply</button></form>
               <p class="hint">Try WELCOME10 (10% off) or COASTAL20 (20% off above ${inr(799)}).</p>`}
          ${cart.checkoutReady ? '<a class="btn primary block" href="#/checkout" style="margin-top:14px">Go to checkout</a>'
            : '<button class="btn primary block" disabled style="margin-top:14px">Fix the items marked above to continue</button>'}
        </aside>
      </div>`);
  }

  // ---------- checkout ----------
  function addressForm(user) {
    return `<form data-form="address">
      <div class="field-row"><div class="field"><label for="a-name">Full name</label><input id="a-name" name="name" autocomplete="name" value="${esc(user.name === 'Customer' ? '' : user.name)}" required maxlength="80"></div>
        <div class="field"><label for="a-phone">Mobile number</label><input id="a-phone" name="phone" inputmode="numeric" autocomplete="tel-national" maxlength="10" value="${esc(user.phone || '')}" required></div></div>
      <div class="field"><label for="a-l1">House, street</label><input id="a-l1" name="line1" autocomplete="address-line1" required maxlength="120"></div>
      <div class="field"><label for="a-l2">Area, landmark <span class="hint">(optional)</span></label><input id="a-l2" name="line2" autocomplete="address-line2" maxlength="120"></div>
      <div class="field-row"><div class="field"><label for="a-city">City</label><input id="a-city" name="city" autocomplete="address-level2" required maxlength="60"></div>
        <div class="field"><label for="a-state">State</label><input id="a-state" name="state" list="states" autocomplete="address-level1" required maxlength="60"><datalist id="states">${STATES.map((s) => `<option value="${esc(s)}">`).join('')}</datalist></div>
        <div class="field"><label for="a-pin">Pincode</label><input id="a-pin" name="pincode" inputmode="numeric" autocomplete="postal-code" maxlength="6" required></div></div>
      <div class="field"><label for="a-label">Save as</label><select id="a-label" name="label"><option>Home</option><option>Work</option><option>Other</option></select></div>
      <p class="form-error" role="alert"></p>
      <button class="btn primary" type="submit">Save address</button></form>`;
  }

  async function checkoutView(seq) {
    setTitle('Checkout');
    if (!loggedIn()) { paint(seq, loginPrompt('Log in to check out')); return; }
    const [cart, user, methods] = await Promise.all([
      loadCart(), api('/users/' + S.user.id), S.methods ? Promise.resolve(S.methods) : api('/payments/methods', { auth: false }),
    ]);
    S.methods = methods;
    setCartCount(cart.summary.itemCount);
    if (!cart.items.length) { location.hash = '#/cart'; return; }
    if (!cart.checkoutReady) { toast('Some items in your cart need attention first.', 'err'); location.hash = '#/cart'; return; }
    const s = cart.summary;
    const addrs = user.addresses || [];
    const chosen = addrs.find((a) => a.id === S.preferAddr) ? S.preferAddr : (addrs[0] && addrs[0].id);
    S.preferAddr = null;
    const sub = {
      CREDIT_CARD: 'Visa, Mastercard, RuPay, Amex', DEBIT_CARD: 'All major banks', UPI: 'Google Pay, PhonePe, Paytm and more',
      COD: `Pay in cash or by UPI when it arrives. Up to ${inr(5000)}.`,
    };

    paint(seq, `<h1>Checkout</h1>
      <form id="checkout-form" data-form="place-order" novalidate></form>
      <div class="layout-2">
        <div>
          <section class="panel" aria-labelledby="h-addr"><h2 id="h-addr">Delivery address</h2>
            ${addrs.length ? `<div class="choice-list">${addrs.map((a) => `<label class="choice"><input type="radio" form="checkout-form" name="addr" value="${a.id}" ${a.id === chosen ? 'checked' : ''}>
              <span><strong>${esc(a.name)}</strong> <span class="muted">(${esc(a.label)})</span><small>${esc(a.line1)}${a.line2 ? ', ' + esc(a.line2) : ''}, ${esc(a.city)}, ${esc(a.state)} ${esc(a.pincode)}</small><small>Mobile ${esc(a.phone)}</small></span></label>`).join('')}</div>` : '<p class="muted">Add a delivery address to continue.</p>'}
            <details class="add-addr" ${addrs.length ? '' : 'open'}><summary>Add a new address</summary>${addressForm(S.user)}</details>
          </section>
          <section class="panel" aria-labelledby="h-pay"><h2 id="h-pay">Payment</h2>
            <div class="choice-list" role="radiogroup" aria-label="Payment method">
              ${methods.map((m) => {
                const off = m.maxAmount && s.total > m.maxAmount;
                return `<label class="choice ${off ? 'is-off' : ''}"><input type="radio" form="checkout-form" name="pay" value="${esc(m.code)}" ${m.code === 'UPI' && !off ? 'checked' : ''} ${off ? 'disabled' : ''}>
                  <span><strong>${esc(PAY_METHOD[m.code] || m.label)}</strong><small>${off ? 'Not available for orders above ' + inr(m.maxAmount) : esc(sub[m.code] || '')}</small></span></label>`;
              }).join('')}
            </div>
            <div class="pay-panel" data-for="CREDIT_CARD DEBIT_CARD" hidden>
              <div class="field"><label for="c-num">Card number</label><input id="c-num" form="checkout-form" name="cardNumber" inputmode="numeric" autocomplete="cc-number" placeholder="1234 5678 9012 3456" maxlength="23"></div>
              <div class="field"><label for="c-name">Name on card</label><input id="c-name" form="checkout-form" name="cardName" autocomplete="cc-name" maxlength="60"></div>
              <div class="field-row"><div class="field"><label for="c-exp">Expiry</label><input id="c-exp" form="checkout-form" name="exp" inputmode="numeric" autocomplete="cc-exp" placeholder="MM/YY" maxlength="5"></div>
                <div class="field"><label for="c-cvv">CVV</label><input id="c-cvv" form="checkout-form" name="cvv" inputmode="numeric" autocomplete="cc-csc" type="password" maxlength="4"></div></div>
              <p class="hint">Test card: 4111 1111 1111 1111, any future expiry, any 3-digit CVV. A card ending in 0002 is declined.</p>
            </div>
            <div class="pay-panel" data-for="UPI">
              <div class="field"><label for="u-id">UPI ID</label><input id="u-id" form="checkout-form" name="vpa" autocomplete="off" placeholder="name@bank" maxlength="80"></div>
              <p class="hint">Test: any ID like name@okaxis works. An ID starting with "fail" is declined.</p>
            </div>
            <div class="pay-panel" data-for="COD" hidden><p class="muted" style="margin:0">Keep ${inr(s.total)} ready when your food arrives.</p></div>
          </section>
        </div>
        <aside class="panel summary" aria-label="Order summary">
          <h2>Your order</h2>
          <ul class="mini-lines">${cart.items.map((it) => `<li><span>${esc(it.name)}${spiceNote(it.size)} &times; ${it.quantity}</span><span>${inr(it.lineTotal)}</span></li>`).join('')}</ul>
          ${summaryRows(s, cart.coupon)}
          <div class="alert" id="checkout-error" role="alert" hidden></div>
          <button class="btn primary block" id="place-btn" type="submit" form="checkout-form" style="margin-top:14px">Pay ${inr(s.total)}</button>
          <p class="hint" style="margin-top:10px">Sample restaurant: no real money is charged.</p>
        </aside>
      </div>`);
    syncPayPanels();
  }

  function syncPayPanels() {
    const sel = $('input[name=pay]:checked');
    $$('.pay-panel').forEach((p) => { p.hidden = !(sel && p.dataset.for.split(' ').indexOf(sel.value) >= 0); });
  }

  function checkoutError(msg, details) {
    const box = $('#checkout-error');
    if (!box) return;
    box.innerHTML = esc(msg) + (details && details.length ? `<ul>${details.map((d) => `<li>${esc(d)}</li>`).join('')}</ul>` : '');
    box.hidden = false;
    box.scrollIntoView({ block: 'nearest' });
  }

  async function placeOrder(form) {
    const fd = new FormData(form);
    const addressId = Number(fd.get('addr'));
    const method = fd.get('pay');
    $('#checkout-error').hidden = true;
    if (!addressId) return checkoutError('Choose a delivery address first.');
    if (!method) return checkoutError('Choose how you want to pay.');
    const payment = { method };
    if (method === 'CREDIT_CARD' || method === 'DEBIT_CARD') {
      const exp = String(fd.get('exp') || '').match(/^\s*(\d{1,2})\s*\/\s*(\d{2}|\d{4})\s*$/);
      if (!exp) return checkoutError('Enter the card expiry as MM/YY.');
      payment.details = {
        cardNumber: String(fd.get('cardNumber') || '').replace(/\s/g, ''), expiryMonth: Number(exp[1]), expiryYear: Number(exp[2]),
        cvv: String(fd.get('cvv') || ''), nameOnCard: String(fd.get('cardName') || '').trim(),
      };
    } else if (method === 'UPI') {
      payment.details = { vpa: String(fd.get('vpa') || '').trim() };
    }
    const btn = $('#place-btn');
    await withBusy(btn, method === 'COD' ? 'Placing order...' : 'Processing payment...', async () => {
      try {
        const order = await api('/orders', { method: 'POST', body: { addressId, payment } });
        setCartCount(0);
        location.hash = `#/orders/${order.id}?placed=1`;
      } catch (e) {
        const cvv = $('#c-cvv'); if (cvv) cvv.value = '';
        if (e.status === 402) checkoutError(`Payment failed: ${(e.data && e.data.reason) || 'the payment was declined'}. Your cart is saved. Try another card or payment method.`);
        else if (e.status === 409 && e.data && e.data.items) checkoutError('Some items are no longer available. Update your cart and try again.');
        else checkoutError(e.message, e.data && e.data.details);
      }
    });
  }

  // ---------- orders ----------
  function statusPill(s) { return `<span class="status" data-s="${esc(s)}">${esc(STATUS[s] || s)}</span>`; }

  async function ordersView(seq) {
    setTitle('My orders');
    if (!loggedIn()) { paint(seq, loginPrompt('Log in to see your orders')); return; }
    const orders = await api('/orders');
    if (!orders.length) {
      paint(seq, `<div class="empty"><h1>No orders yet</h1><p class="muted">When you place an order, you can track it here.</p><a class="btn primary" href="#/">Order something tasty</a></div>`);
      return;
    }
    paint(seq, `<h1>My orders</h1>${orders.map((o) => `<a class="order-card" href="#/orders/${esc(o.id)}">
      <div class="order-top"><strong>${esc(o.id)}</strong>${statusPill(o.status)}</div>
      <div class="muted">${esc(when(o.createdAt))}</div>
      <p style="margin:8px 0 4px">${o.items.slice(0, 3).map((i) => `${esc(i.name)}${spiceNote(i.size)} &times; ${i.quantity}`).join(', ')}${o.items.length > 3 ? ` and ${o.items.length - 3} more` : ''}</p>
      <strong>${inr(o.summary.total)}</strong> <span class="muted">${esc(PAY_METHOD[o.paymentMethod] || o.paymentMethod)}, ${esc(PAY_STATUS[o.paymentStatus] || o.paymentStatus)}</span></a>`).join('')}`);
  }

  async function orderView(seq, id, p) {
    setTitle('Order ' + id);
    if (!loggedIn()) { paint(seq, loginPrompt('Log in to see this order')); return; }
    const o = await api('/orders/' + encodeURIComponent(id));
    const s = o.summary;
    const idx = STEPS.indexOf(o.status);
    const a = o.shipTo || {};
    const placed = p.placed && o.status === 'CONFIRMED';
    paint(seq, `
      ${placed ? `<div class="banner"><h1>Thank you, your order is confirmed</h1><p style="margin:0">Order ${esc(o.id)}. ${o.paymentStatus === 'COD_PENDING' ? `Keep ${inr(s.total)} ready for delivery.` : 'Your payment was received.'}</p></div>`
        : `<p class="crumbs"><a href="#/orders">My orders</a> / ${esc(o.id)}</p>`}
      <div class="order-top"><h1 style="margin:0">Order ${esc(o.id)}</h1>${statusPill(o.status)}</div>
      <p class="muted">Placed ${esc(when(o.createdAt))}</p>
      ${idx >= 0 ? `<ol class="tracker" aria-label="Delivery progress">${STEPS.map((st, i) => `<li class="${i <= idx ? 'done' : ''}">${esc(STATUS[st])}</li>`).join('')}</ol>` : ''}
      <div class="layout-2" style="margin-top:20px">
        <div>
          <section class="panel"><h2>Items</h2>${o.items.map((it) => `<div class="cart-item">${tile(it, 'mini')}<div class="grow"><a href="#/product/${it.productId}">${esc(it.name)}</a><div class="muted">${dietMark(it.diet)} ${esc(it.kitchen)}${spiceNote(it.size)}, quantity ${it.quantity}</div></div><div class="line-total">${inr(it.lineTotal)}</div></div>`).join('')}</section>
          <section class="panel"><h2>Progress</h2><ul class="timeline">${o.timeline.map((t) => `<li><strong>${esc(STATUS[t.status] || t.status)}</strong><br><span class="muted">${esc(when(t.at))}</span></li>`).join('')}</ul></section>
        </div>
        <aside>
          <section class="panel"><h2>Payment</h2><p style="margin:0">${esc(PAY_METHOD[o.paymentMethod] || o.paymentMethod)}<br><span class="muted">${esc(PAY_STATUS[o.paymentStatus] || o.paymentStatus)}</span></p></section>
          <section class="panel"><h2>Delivering to</h2><p style="margin:0">${esc(a.name)}<br>${esc(a.line1)}${a.line2 ? ', ' + esc(a.line2) : ''}<br>${esc(a.city)}, ${esc(a.state)} ${esc(a.pincode)}<br>Mobile ${esc(a.phone)}</p></section>
          <section class="panel"><h2>Amount</h2>${summaryRows(s, o.coupon)}</section>
          ${o.status === 'CONFIRMED' ? `<button class="btn danger block" data-action="cancel-order" data-id="${esc(o.id)}">Cancel order</button>
            <p class="hint" style="margin-top:8px">You can cancel until the kitchen starts preparing it.${o.paymentStatus === 'PAID' ? ' Your payment will be refunded.' : ''}</p>` : ''}
        </aside>
      </div>`);
  }

  // ---------- events ----------
  let busyAction = false;

  document.addEventListener('click', async (e) => {
    const menu = $('#acc-menu');
    if (menu && !menu.hidden && !e.target.closest('#account')) { menu.hidden = true; const b = $('#acc-btn'); if (b) b.setAttribute('aria-expanded', 'false'); }
    const el = e.target.closest('[data-action]');
    if (!el) return;
    const act = el.dataset.action;
    if (act === 'backdrop' && e.target !== el) return;
    if (act === 'skip') { e.preventDefault(); app.focus(); return; }
    if (busyAction && /^(qty|remove-item|remove-coupon|cancel-order)$/.test(act)) return;

    switch (act) {
      case 'backdrop': case 'close-modal': closeModal(); break;
      case 'open-login': openLogin(el.dataset.then === 'route' ? route : null); break;
      case 'change-number': loginStepPhone(''); break;
      case 'resend': requestOtp(el.dataset.phone, true); break;
      case 'toggle-menu': {
        const m = $('#acc-menu'); m.hidden = !m.hidden; el.setAttribute('aria-expanded', String(!m.hidden)); break;
      }
      case 'logout': logout(false); break;
      case 'retry': route(); break;
      case 'photo': {
        const main = $('#main-photo');
        if (main) main.src = el.dataset.src;
        $$('.thumb').forEach((t) => { const on = t === el; t.classList.toggle('on', on); t.setAttribute('aria-pressed', String(on)); });
        break;
      }
      case 'add-to-cart': {
        const size = ($('input[name=size]:checked') || {}).value;
        if (!size) { toast('Choose a spice level first.', 'err'); break; }
        const id = Number(el.dataset.id); const qty = Number($('#qty').value) || 1;
        requireLogin(() => addToCart(id, size, qty, el));
        break;
      }
      case 'qty': case 'remove-item': case 'remove-coupon': case 'cancel-order': {
        if (act === 'cancel-order' && !window.confirm('Cancel this order? Online payments are refunded.')) break;
        busyAction = true;
        try {
          if (act === 'qty') await api(`/cart/${S.user.id}/items/${el.dataset.id}`, { method: 'PATCH', body: { quantity: Number(el.dataset.q) } });
          else if (act === 'remove-item') await api(`/cart/${S.user.id}/items/${el.dataset.id}`, { method: 'DELETE' });
          else if (act === 'remove-coupon') await api(`/cart/${S.user.id}/coupon`, { method: 'DELETE' });
          else { await api(`/orders/${encodeURIComponent(el.dataset.id)}/cancel`, { method: 'POST' }); toast('Order cancelled.'); }
        } catch (err) { toast(err.message, 'err'); }
        busyAction = false;
        route();
        break;
      }
      default: break;
    }
  });

  document.addEventListener('submit', async (e) => {
    const form = e.target;
    if (form.id === 'search-form') {
      e.preventDefault();
      const q = $('#search-input').value.trim();
      location.hash = q ? '#/?q=' + encodeURIComponent(q) : '#/';
      return;
    }
    const kind = form.dataset.form;
    if (!kind) return;
    e.preventDefault();
    if (kind === 'otp-request') {
      const phone = digits(form.phone.value, 10);
      if (!/^[6-9]\d{9}$/.test(phone)) { $('.form-error', form).textContent = 'Enter a valid 10-digit mobile number.'; return; }
      await withBusy($('button[type=submit]', form), 'Sending...', () => requestOtp(phone, false));
    } else if (kind === 'otp-verify') {
      verifyOtp(form);
    } else if (kind === 'coupon') {
      const code = form.code.value.trim();
      if (!code) return;
      try { await api(`/cart/${S.user.id}/coupon`, { method: 'POST', body: { code } }); route(); } catch (err) { toast(err.message, 'err'); }
    } else if (kind === 'address') {
      const err = $('.form-error', form);
      err.textContent = '';
      const body = Object.fromEntries(new FormData(form).entries());
      await withBusy($('button[type=submit]', form), 'Saving...', async () => {
        try {
          const a = await api(`/users/${S.user.id}/addresses`, { method: 'POST', body });
          S.preferAddr = a.id; route();
        } catch (ex) { err.textContent = (ex.data && ex.data.details ? ex.data.details.join('. ') : ex.message); }
      });
    } else if (kind === 'place-order') {
      placeOrder(form);
    }
  });

  document.addEventListener('change', (e) => {
    const t = e.target;
    if (t.dataset && t.dataset.filter) {
      const raw = location.hash.slice(1);
      const qi = raw.indexOf('?');
      const p = Object.fromEntries(new URLSearchParams(qi < 0 ? '' : raw.slice(qi + 1)));
      location.hash = hashWith({ [t.dataset.filter]: t.value }, p);
    } else if (t.name === 'pay') {
      syncPayPanels();
    }
  });

  document.addEventListener('input', (e) => {
    const t = e.target;
    if (t.name === 'cardNumber') t.value = digits(t.value, 19).replace(/(.{4})/g, '$1 ').trim();
    else if (t.name === 'exp') { const d = digits(t.value, 4); t.value = d.length >= 3 ? d.slice(0, 2) + '/' + d.slice(2) : d; }
    else if (t.name === 'cvv') t.value = digits(t.value, 4);
    else if (t.name === 'phone') t.value = digits(t.value, 10);
    else if (t.name === 'pincode') t.value = digits(t.value, 6);
    else if (t.name === 'otp') t.value = digits(t.value, 6);
  });

  // Image load errors do not bubble, so listen in the capture phase. A missing photo falls back to the coloured tile.
  document.addEventListener('error', (e) => {
    const t = e.target;
    if (t && t.tagName === 'IMG' && t.dataset && t.dataset.photo) {
      if (t.dataset.fb1 && !t.dataset.triedFb1) {
        t.dataset.triedFb1 = '1';
        t.src = t.dataset.fb1;
        return;
      }
      if (t.dataset.fb2 && !t.dataset.triedFb2) {
        t.dataset.triedFb2 = '1';
        t.src = t.dataset.fb2;
        return;
      }
      t.remove();
    }
  }, true);

  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeModal(); });
  window.addEventListener('hashchange', route);

  // ---------- start ----------
  renderHeader();
  if (loggedIn()) {
    api(`/cart/${S.user.id}`).then((c) => setCartCount(c.summary.itemCount)).catch(() => {});
  }
  route();
})();
