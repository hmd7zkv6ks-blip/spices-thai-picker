// =====================================================================
//  MENU DATA — edit this file to update dishes, prices or photos.
//  Source: restaurant's online menu (spicesthaica.blizzfull.com) and
//  its 1-12-26 PDF (spicesthai888.com). Prices checked 2026-12-16.
//  Where the PDF and online menu differ, the online (current) price is
//  used and the difference is noted in a "NOTE:" comment on the line.
//
//  Fields per dish:
//    id        unique, never change once people have ordered it
//    name      shown on cards — must match the dish name on spicesthai888.com (Jan 2026 menu PDF)
//    price     base price in dollars
//    category  one of the CATEGORIES ids below
//    desc      short description from the restaurant's menu
//    spicy     0 = not marked spicy, 1 = marked spicy on menu, 3 = "seriously spicy"
//    tags      "vegetarian" | "peanuts" | "popular"
//    photo     file name stem in public/img/t (thumb) and public/img/l (large),
//              or null for an emoji placeholder card. Only real photos of
//              that exact dish from the restaurant's own site are used.
//    proteins  optional choices; "+N" at the end is the upcharge in dollars
//    spice:false  hides the spice picker
// =====================================================================

export const RESTAURANT = {
  name: 'Spices Thai Kitchen',
  address: '402 S 1st Ave, Arcadia, CA 91006',
  phone: '(626) 446-7703',
  tel: '+16264467703',
  yelp: 'https://www.yelp.com/biz/spices-thai-kitchen-arcadia',
  site: 'https://spicesthai888.com/',
  taxRate: 0.1025, // Arcadia estimate — shown as "estimate" in the app
};

export const CATEGORIES = [
  { id: 'appetizers', name: 'Appetizers', emoji: '🥟' },
  { id: 'salads', name: 'Salads', emoji: '🥗' },
  { id: 'soup', name: 'Soup', emoji: '🍲' },
  { id: 'fried-rice', name: 'Fried Rice', emoji: '🍚' },
  { id: 'noodle', name: 'Noodle', emoji: '🍜' },
  { id: 'main', name: 'Main Courses & Curry', emoji: '🍛' },
  { id: 'all-day', name: 'All Day Special', emoji: '⭐' },
  { id: 'drinks-sides', name: 'Drinks & Sides', emoji: '🧋' },
];

export const SPICE_LEVELS = ['No spice', 'Mild', 'Medium', 'Hot', 'Thai hot'];

export const MENU = [
  { id:"206410", name:"Mixed Vegetables with Chicken", price:13.95, category:"all-day", desc:"Mixed vegetables of the season, with chicken.", spicy:0, tags:[], photo:"mixed-vegetables" },
  { id:"206411", name:"Broccoli with Choice of Meat", price:13.95, category:"all-day", desc:"Stir fried broccoli with oyster sauce.", spicy:0, tags:[], photo:"beef-broccoli", proteins:["Chicken", "Pork", "Beef +3", "Shrimp +2"] },
  { id:"206413", name:"Garlic and Pepper Chicken", price:13.95, category:"all-day", desc:"Chicken stir-fried with garlic and pepper.", spicy:0, tags:[], photo:"garlic-pepper-chicken" },
  { id:"206414", name:"Teriyaki Chicken", price:13.95, category:"all-day", desc:"Chicken stir fried with teriyaki sauce.", spicy:0, tags:[], photo:"teriyaki-chicken" },
  { id:"206415", name:"B.B.Q Pork", price:13.95, category:"all-day", desc:"Pork marinated in spices Thai secret barbecue sauce.", spicy:0, tags:[], photo:"bbq-pork" },
  { id:"206416", name:"Spicy Cashew with Choice of Meat", price:13.95, category:"all-day", desc:"Cashew nuts, fresh veggies and roasted chili.", spicy:1, tags:[], photo:"spicy-cashew", proteins:["Chicken", "Pork", "Beef +3", "Shrimp +2"] },
  { id:"206412", name:"Ginger Chicken", price:13.95, category:"all-day", desc:"Stir-fried chicken with ginger, mushroom and onion in ginger sauce.", spicy:0, tags:[], photo:"ginger-chicken" },
  { id:"206417", name:"Spicy Mint Leaves with Choice of Meat", price:13.95, category:"all-day", desc:"Choice of meat beef, pork or chicken stir fried with mint leaves and chili", spicy:1, tags:[], photo:"spicy-mint-leaves", proteins:["Chicken", "Pork", "Beef +3", "Shrimp +2"] },
  { id:"206418", name:"Spicy Eggplant with Choice of Meat", price:13.95, category:"all-day", desc:"Stir fried eggplant in black bean sauce with chili and basil sauce.", spicy:1, tags:[], photo:"spicy-eggplant", proteins:["Chicken", "Pork", "Beef +3", "Shrimp +2"] },
  { id:"206420", name:"Sweet Sour Chicken", price:13.95, category:"all-day", desc:"Pineapple, onions, carrots, and bell pepper in sweet & sour sauce", spicy:0, tags:[], photo:null },
  { id:"206419", name:"Prik Khing Curry with Choice of Meat", price:13.95, category:"all-day", desc:"Seriously spicy down home funky Thai dry red curry with green beans.", spicy:3, tags:[], photo:"prik-khing-curry" },
  { id:"206421", name:"Pepper with Choice of Meat", price:13.95, category:"all-day", desc:"Meat sauteed w/ bell pepper, tomatoes, pineapple, and onions", spicy:0, tags:[], photo:"pepper-beef", proteins:["Chicken", "Pork", "Beef +3", "Shrimp +2"] },
  { id:"206423", name:"Steamed Fish Fillet with Spicy Basil Sauce over Rice", price:13.95, category:"all-day", desc:"Steamed fish fillet with spicy basil sauce over rice.", spicy:1, tags:[], photo:"steamed-fish-basil-rice" },
  { id:"206424", name:"Garlic over Rice with Choice of Meat", price:13.95, category:"all-day", desc:"Garlic stir-fry over rice with your choice of meat.", spicy:0, tags:[], photo:"garlic-shrimp-rice", proteins:["Chicken", "Pork", "Beef +3", "Shrimp +2"] },
  { id:"206425", name:"Spicy Basil over Rice with Choice of Meat", price:13.95, category:"all-day", desc:"Spicy basil stir-fry over rice with your choice of meat.", spicy:1, tags:[], photo:"spicy-basil-rice", proteins:["Chicken", "Pork", "Beef +3", "Shrimp +2"] },
  { id:"206426", name:"Deep Fried Fish with Sweet and Sour Sauce", price:13.95, category:"all-day", desc:"Deep-fried fish with sweet and sour sauce, over rice.", spicy:0, tags:[], photo:"deep-fried-fish-sweet-sour" },
  { id:"206427", name:"Spicy Mint Leaf with Ground Chicken Over Rice", price:12.95, category:"all-day", desc:"Spicy mint leaf with ground chicken over rice.", spicy:0, tags:[], photo:"spicy-mint-ground-chicken" },
  { id:"206429", name:"Spicy Bamboo Shoot with Pork Over Rice", price:12.95, category:"all-day", desc:"Spicy bamboo shoot with pork over rice.", spicy:0, tags:[], photo:"spicy-bamboo-shoot" },
  { id:"206430", name:"Garlic Tofu with Bean Sprouts Over Rice", price:12.95, category:"all-day", desc:"Garlic tofu with bean sprouts over rice.", spicy:0, tags:["vegetarian"], photo:"garlic-tofu-bean-sprouts" },
  { id:"210221", name:"Stir Fried Pork with Fresh Chili Over Rice", price:12.95, category:"all-day", desc:"Stir-fried pork with fresh chili over rice.", spicy:0, tags:[], photo:null },
  { id:"206431", name:"Cabbage Stir Fried Pork Over Rice", price:12.95, category:"all-day", desc:"Cabbage stir-fried pork over rice.", spicy:0, tags:[], photo:"cabbage-pork" },
  { id:"206432", name:"Fried / Steamed Dumplings (10)", price:10.95, category:"appetizers", desc:"Minced chicken and veggies served with special sauce.", spicy:0, tags:[], photo:"dumplings", spice:false },
  { id:"206433", name:"Fried Tofu", price:10.95, category:"appetizers", desc:"Deep fried bean curd served with sweet sauce and crushed peanut", spicy:0, tags:["vegetarian", "peanuts"], photo:"fried-tofu", spice:false },
  { id:"206434", name:"Satay Chicken (5)", price:12.95, category:"appetizers", desc:"Chicken marinated with herbs and spices, grilled on skewer served with peanut sauce and cucumber sauce", spicy:0, tags:["peanuts"], photo:"satay-chicken", spice:false },
  { id:"206436", name:"Egg Rolls (Vegetables)", price:9.00, category:"appetizers", desc:"Mixed vegetables, bean thread, wrapped in egg roll skin, deep fried and served with sweet & sour sauce", spicy:0, tags:["vegetarian"], photo:"egg-rolls", spice:false },
  { id:"206437", name:"Chicken Egg Rolls (2 pcs)", price:6.95, category:"appetizers", desc:"Two chicken egg rolls.", spicy:0, tags:[], photo:"chicken-egg-rolls", spice:false },
  { id:"206440", name:"Tom Kha", price:15.95, category:"soup", desc:"Spices coconut soup with mushroom, galangal, lemongrass, lime, and fresh chili", spicy:1, tags:[], photo:"tom-kha", proteins:["As listed", "Shrimp +2", "Fish +2", "Beef +3"] },
  { id:"206441", name:"Tom Yum", price:14.95, category:"soup", desc:"Hot and sour soup with mushroom, lemongrass, lime, and fresh chili", spicy:1, tags:[], photo:"tom-yum", proteins:["As listed", "Shrimp +2", "Fish +2", "Beef +3"] },
  { id:"206442", name:"Seafood Soup", price:17.95, category:"soup", desc:"Hot and sour assorted seafood soup with lemongrass and fresh chili", spicy:1, tags:[], photo:"seafood-soup" },
  { id:"206443", name:"Dumpling Soup", price:15.95, category:"soup", desc:"Comes with shrimp, chicken, and vegetables", spicy:0, tags:[], photo:"dumpling-soup" },
  { id:"206444", name:"Tofu Soup", price:13.95, category:"soup", desc:"Tofu, vegetables", spicy:0, tags:["vegetarian"], photo:null },
  { id:"206445", name:"Beef Ball Noodle Soup", price:15.95, category:"soup", desc:"Thin noodle with beef ball, bean sprouts, and green onions", spicy:0, tags:[], photo:null },
  { id:"206446", name:"Rice Soup", price:13.95, category:"soup", desc:"Rice soup with pork or chicken, celery, cabbage and green onions", spicy:0, tags:[], photo:null },  // NOTE: PDF lists $13.00; online menu says $13.95.
  { id:"206447", name:"Tom Yum Noodle Soup", price:15.95, category:"soup", desc:"Thin noodle with ground chicken and shrimp", spicy:1, tags:[], photo:"tom-yum-noodle-soup" },
  { id:"206448", name:"Spicy Thai Chicken Noodle Soup", price:15.95, category:"soup", desc:"Thin noodle with coconut, chicken and shrimp", spicy:1, tags:[], photo:"spicy-thai-chicken-noodle-soup" },
  { id:"206449", name:"Udon Soup", price:15.95, category:"soup", desc:"Shrimp, chicken and vegetables", spicy:0, tags:[], photo:null },
  { id:"206450", name:"Papaya Salad", price:12.95, category:"salads", desc:"Shredded green papaya mixed with peanuts, tomatoes, green bean, fresh chili, lime juice, and dried shrimp", spicy:1, tags:["peanuts"], photo:"papaya-salad", proteins:["As listed", "Add shrimp +2"] },
  { id:"206451", name:"Spicy Thai Salad", price:15.95, category:"salads", desc:"Grilled pork or chicken or beef tossed with lettuce, tomatoes, cucumber, onion, lime juice, and chili", spicy:1, tags:[], photo:"spicy-thai-salad", proteins:["Pork", "Chicken", "Beef +3", "Shrimp +2"] },
  { id:"206452", name:"Yum Woon Sen (Glassy Noodle Salad)", price:15.95, category:"salads", desc:"Bean thread, ground chicken, shrimps, tomatoes, and onion mixed with lime juice and chili", spicy:1, tags:[], photo:"yum-woon-sen" },
  { id:"206453", name:"Larb", price:15.95, category:"salads", desc:"Thai dining traditional blends chicken with lemongrass spices in a refreshing dish, served with fresh lettuce leaves", spicy:1, tags:[], photo:"larb" },
  { id:"206454", name:"Spicy Egg Noodle Salad", price:15.95, category:"salads", desc:"Boiled egg noodle with lemongrass, spices in a refreshing dish, served w/ fresh lettuce leaves, comes w/ground chicken and shrimp", spicy:1, tags:[], photo:"spicy-egg-noodle-salad" },
  { id:"206456", name:"Thai Fried Rice", price:13.95, category:"fried-rice", desc:"Fried rice w/egg, tomato, onion and choice of chicken, pork or shrimp", spicy:0, tags:[], photo:"thai-fried-rice", proteins:["Chicken", "Pork", "Beef +3", "Shrimp +2"] },
  { id:"206457", name:"Combination Fried Rice", price:16.95, category:"fried-rice", desc:"Fried rice w/egg, tomato, onion, chicken, beef, pork", spicy:0, tags:[], photo:"combination-fried-rice" },
  { id:"206458", name:"Pineapple Fried Rice", price:15.95, category:"fried-rice", desc:"Fried rice w/shrimp, chicken, cashew nuts, onion, pineapple chunks, and Chinese sausage", spicy:0, tags:[], photo:"pineapple-fried-rice" },
  { id:"206459", name:"Spicy Fried Rice", price:13.95, category:"fried-rice", desc:"Fried rice w/choice of chicken, beet, pork or shrimp, onion and fresh chiili", spicy:1, tags:[], photo:"spicy-fried-rice", proteins:["Chicken", "Pork", "Beef +3", "Shrimp +2"] },
  { id:"206460", name:"Crab Fried Rice", price:16.95, category:"fried-rice", desc:"Fried rice w/egg, crab meat, crab claws, tomato and onion", spicy:0, tags:[], photo:"crab-fried-rice" },
  { id:"206461", name:"Seafood Fried Rice", price:17.95, category:"fried-rice", desc:"Fried rice w/egg, shrimp, scallops, squid, fish, tomato and onion", spicy:0, tags:[], photo:"seafood-fried-rice" },
  { id:"206462", name:"Garlic Fried Rice", price:13.95, category:"fried-rice", desc:"Fried rice w/stir fried garlic, black pepper, brown sauce and choice of meat", spicy:0, tags:[], photo:"garlic-fried-rice", proteins:["Chicken", "Pork", "Beef +3", "Shrimp +2"] },
  { id:"206463", name:"Chinese Broccoli & Crispy Pork Fried Rice", price:16.95, category:"fried-rice", desc:"Fried rice w/oyster sauce, Chinese broccoli and crispy pork", spicy:0, tags:[], photo:"chinese-broccoli-pork-fried-rice" },
  { id:"206464", name:"Red Curry Fried Rice", price:16.95, category:"fried-rice", desc:"Fried rice w/red curry powder, vegetable, and choice of meat", spicy:1, tags:[], photo:null, proteins:["Chicken", "Pork", "Beef +3", "Shrimp +2"] },
  { id:"206465", name:"Green Curry Fried Rice", price:16.95, category:"fried-rice", desc:"Fried rice w/ green curry powder, vegetable, and choice of meat", spicy:1, tags:[], photo:"green-curry-fried-rice", proteins:["Chicken", "Pork", "Beef +3", "Shrimp +2"] },  // NOTE: PDF (1-12-26) lists Red/Green Curry Fried Rice together at $15.95; online menu says $16.95.
  { id:"206468", name:"Prikking Curry Fried Rice", price:15.95, category:"fried-rice", desc:"Fried rice w/green bean and red curry paste.", spicy:1, tags:[], photo:"prik-khing-fried-rice" },
  { id:"206469", name:"Spicy Fried Rice with Crispy Pork", price:16.95, category:"fried-rice", desc:"Spicy fried rice with crispy pork.", spicy:1, tags:[], photo:"spicy-fried-rice-crispy-pork" },
  { id:"206471", name:"Pad Thai", price:13.95, category:"noodle", desc:"Thin noodle with egg, bean sprouts, green onions, and choice of meat.", spicy:0, tags:["popular"], photo:"pad-thai", proteins:["Chicken", "Pork", "Beef +3", "Shrimp +2", "Fish +2", "Seafood +4"] },
  { id:"206472", name:"Pad See Ew", price:13.95, category:"noodle", desc:"Flat noodle with egg, broccoli, black soy sauce, and choice of meat.", spicy:0, tags:[], photo:"pad-see-ew", proteins:["Chicken", "Pork", "Beef +3", "Shrimp +2", "Fish +2", "Seafood +4"] },
  { id:"206473", name:"Gai Khu (Chicken & Squid)", price:15.95, category:"noodle", desc:"Flat noodle with egg, chicken, squid", spicy:0, tags:[], photo:"gai-khu" },
  { id:"206474", name:"Chow Mein", price:14.95, category:"noodle", desc:"Stir fried egg noodle with assorted vegetables and choice of meat", spicy:0, tags:[], photo:null, proteins:["Chicken", "Pork", "Beef +3", "Shrimp +2", "Fish +2", "Seafood +4"] },
  { id:"206475", name:"Pad Won Sen (Glass Noodle)", price:15.95, category:"noodle", desc:"Stir fried bean thread, egg, tomato, onion, green onions, and choice of meat", spicy:0, tags:[], photo:"pad-won-sen", proteins:["Chicken", "Pork", "Beef +3", "Shrimp +2", "Fish +2", "Seafood +4"] },
  { id:"206476", name:"Drunken Noodle (Pad Kee Mao)", price:13.95, category:"noodle", desc:"Flat noodle, chili, onion, mint leaves, and choice of meat.", spicy:0, tags:[], photo:"drunken-noodle", proteins:["Chicken", "Pork", "Beef +3", "Shrimp +2", "Fish +2", "Seafood +4"] },
  { id:"206959", name:"Spaghetti Kee Mao", price:14.95, category:"noodle", desc:"Stir fried spaghetti with chili, onion, mint leaves, and choice of meat.", spicy:1, tags:[], photo:"spaghetti-kee-mao", proteins:["Chicken", "Pork", "Beef +3", "Shrimp +2", "Fish +2", "Seafood +4"] },
  { id:"206960", name:"Lad Nah", price:15.95, category:"noodle", desc:"Flat noodle topped with gravy made of broccoli and choice of meat.", spicy:0, tags:[], photo:"lad-nah", proteins:["Chicken", "Pork", "Beef +3", "Shrimp +2", "Fish +2", "Seafood +4"] },
  { id:"206962", name:"Bangkok Noodle", price:15.95, category:"noodle", desc:"Stir fried soft rice noodle, topped with egg and gravy made of tomato, onion and ground chicken or beef.", spicy:0, tags:[], photo:"bangkok-noodle" },
  { id:"206964", name:"Spaghetti with Red Curry", price:16.95, category:"noodle", desc:"Stir fried spaghetti with Red curry.", spicy:1, tags:[], photo:null },
  { id:"206965", name:"Spaghetti with Green Curry", price:16.95, category:"noodle", desc:"Stir fried spaghetti with Green curry.", spicy:1, tags:[], photo:"spaghetti-green-curry" },
  { id:"206966", name:"Green Curry", price:15.95, category:"main", desc:"Light green curry sauce with basil, vegetable, and choice of: pork, chicken or beef.", spicy:1, tags:[], photo:"green-curry", proteins:["Chicken", "Pork", "Beef +3", "Shrimp +2", "Fish +2", "Seafood +4"] },
  { id:"455585", name:"Massaman Curry", price:15.95, category:"main", desc:"In coconut milk with Massaman curry with vegetables and choice of meat", spicy:0, tags:[], photo:null, proteins:["Chicken", "Pork", "Beef +3", "Shrimp +2", "Fish +2", "Seafood +4"] },
  { id:"206967", name:"Panang Curry", price:15.95, category:"main", desc:"A delectable and smooth red pea nutty curry with vegetable and choice of: pork, chicken or beef.", spicy:1, tags:["peanuts"], photo:"panang-curry", proteins:["Chicken", "Pork", "Beef +3", "Shrimp +2", "Fish +2", "Seafood +4"] },
  { id:"206968", name:"Yellow Curry", price:15.95, category:"main", desc:"In coconut milk with potatoes, onions, carrots and choice of : pork, chicken or beef.", spicy:1, tags:[], photo:"yellow-curry", proteins:["Chicken", "Pork", "Beef +3", "Shrimp +2", "Fish +2", "Seafood +4"] },
  { id:"206969", name:"Red Curry", price:15.95, category:"main", desc:"Red curry with chicken in coconut milk and choice of : pork, chicken or beef.", spicy:1, tags:[], photo:"red-curry", proteins:["Chicken", "Pork", "Beef +3", "Shrimp +2", "Fish +2", "Seafood +4"] },
  { id:"206970", name:"Pineapple Curry", price:15.95, category:"main", desc:"Red curry with coconut milk, pineapple, Thai basil, green bean, bell pepper and tomato.", spicy:1, tags:[], photo:"pineapple-curry", proteins:["Chicken", "Pork", "Beef +3", "Shrimp +2", "Fish +2", "Seafood +4"] },
  { id:"206971", name:"Chinese Broccoli with Crispy Pork", price:16.95, category:"main", desc:"Stir fried Chinese broccoli with crispy pork in oyster sauce.", spicy:0, tags:[], photo:"chinese-broccoli-crispy-pork" },
  { id:"206972", name:"Crispy Catfish with Spicy Sauce", price:16.95, category:"main", desc:"Sliced catfish deep fried and topped with spicy chili sauce.", spicy:1, tags:[], photo:"crispy-catfish" },
  { id:"206973", name:"Fried Fish Fillet with Chili Sauce", price:16.95, category:"main", desc:"Fried fish fillet topped with red chili sauce.", spicy:1, tags:[], photo:"fried-fish-chili-sauce" },
  { id:"206975", name:"Red Sea", price:17.95, category:"main", desc:"Shrimp, scallops, crab, squid, fish, and mussels pan fried with spicy sauce.", spicy:1, tags:[], photo:"red-sea" },
  { id:"206976", name:"Deep Fried Fish Fillet W/ Mixed Vegetables", price:16.95, category:"main", desc:"Deep-fried fish fillet with mixed vegetables.", spicy:0, tags:[], photo:"deep-fried-fish-veg" },
  { id:"206977", name:"Steamed Fish Fillet W/ Mixed Vegetables", price:16.95, category:"main", desc:"Steamed fish fillet with mixed vegetables.", spicy:0, tags:[], photo:"steamed-fish-basil-rice" },
  { id:"206979", name:"Mixed Vegetables W/ Chicken, Pork, Tofu", price:15.95, category:"main", desc:"Mixed vegetables with chicken, pork or tofu.", spicy:0, tags:["vegetarian"], photo:"mixed-vegetables", proteins:["Chicken", "Pork", "Tofu"] },
  { id:"206980", name:"Spicy Garlic Shrimps", price:15.95, category:"main", desc:"Sauteed shrimp with garlic, mushrooms, and seasoning on a bed of cabbage.", spicy:1, tags:[], photo:"spicy-garlic-shrimps" },
  { id:"206981", name:"Spicy Bamboo Shoot", price:15.95, category:"main", desc:"Stir fried choice of meat with bamboo shoot. fresh basil leaves, and onion.", spicy:1, tags:[], photo:"spicy-bamboo-shoot", proteins:["Chicken", "Pork", "Beef +3", "Shrimp +2", "Fish +2", "Seafood +4"] },
  { id:"206982", name:"Cabbage Stir Fried", price:15.95, category:"main", desc:"Stir-fried cabbage dish.", spicy:0, tags:[], photo:"cabbage-pork" },
  { id:"206984", name:"Brown Rice", price:2.95, category:"drinks-sides", desc:"Brown rice.", spicy:0, tags:[], photo:null, spice:false },
  { id:"206985", name:"Coconut Rice", price:3.75, category:"drinks-sides", desc:"Coconut rice.", spicy:0, tags:[], photo:"coconut-rice", spice:false },
  { id:"351700", name:"Mango with Sticky Rice", price:12.95, category:"drinks-sides", desc:"Mango with sticky rice.", spicy:0, tags:[], photo:"mango-sticky-rice", spice:false },
  { id:"206989", name:"Thai Iced Tea", price:2.75, category:"drinks-sides", desc:"Thai iced tea.", spicy:0, tags:[], photo:"thai-iced-tea", spice:false },
  { id:"206988", name:"Soda", price:2.75, category:"drinks-sides", desc:"Soda: Coke, Fanta, Dr. Pepper or Sprite (per the 2025 menu).", spicy:0, tags:[], photo:"soda", spice:false },  // NOTE: PDF lists $2.50; online menu says $2.75.
  { id:"206983", name:"Steamed Rice (Small)", price:1.99, category:"drinks-sides", desc:"Steamed jasmine rice, small.", spicy:0, tags:[], photo:"steamed-rice", spice:false },
  { id:"206983L", name:"Steamed Rice (Large)", price:3.50, category:"drinks-sides", desc:"Steamed jasmine rice, large.", spicy:0, tags:[], photo:"steamed-rice", spice:false },  // NOTE: Large size comes from the 1-12-26 PDF; the online menu lists only small.
];

export const photoThumb = (d) => (d.photo ? `${import.meta.env.BASE_URL}img/t/${d.photo}.webp` : null);
export const photoLarge = (d) => (d.photo ? `${import.meta.env.BASE_URL}img/l/${d.photo}.webp` : null);
export const dishById = (id) => MENU.find((d) => d.id === id);
export const catEmoji = (d) => CATEGORIES.find((c) => c.id === d.category)?.emoji ?? '🍽️';
