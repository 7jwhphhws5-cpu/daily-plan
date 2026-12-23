// Calories and protein are rounded estimates for one home-cooked portion.
// diet: v = vegetarian, e = contains egg, n = fish or chicken
// has: allergens / foods the user can choose to avoid
const M = (id, name, portion, kcal, p, diet, has, how) => ({ id, name, portion, kcal, p, diet, has, how });
export const MEALS = {
  breakfast: [
    M('b1','Puttu with kadala curry','1 small piece puttu, 1 cup kadala curry',380,15,'v',['coconut'],'Go easy on the coconut layers. Make the kadala the bigger half of the plate.'),
    M('b2','Idli with sambar','3 idli, 1½ cups sambar with vegetables',320,13,'v',[],'Steamed, so almost no oil. Drink the sambar and keep chutney to a spoon.'),
    M('b3','Appam with egg roast','2 appam, 1 egg in tomato-onion masala',370,14,'e',['egg','coconut'],'Cook the masala in 1 teaspoon of oil and add an extra tomato for volume.'),
    M('b4','Idiyappam with egg curry','2 idiyappam, 1 egg, light gravy',360,14,'e',['egg','coconut'],'Use thin second-press coconut milk instead of thick.'),
    M('b5','Cherupayar with puttu','1 cup green gram curry, 1 small piece puttu',350,17,'v',['coconut'],'Pressure cook the cherupayar the night before.'),
    M('b6','Ragi puttu with green gram','1 piece ragi puttu, 1 cup green gram',350,16,'v',['coconut'],'Ragi keeps you full for longer than white rice flour.'),
    M('b7','Vegetable omelette with toast','2 eggs, onion, tomato, chilli, 1 wholemeal toast',330,20,'e',['egg','gluten'],'Use a non-stick pan and 1 teaspoon of oil.'),
    M('b8','Oats upma with vegetables','1½ cups oats upma with carrot and beans',310,11,'v',['gluten'],'Roast the oats dry first so they stay separate.'),
    M('b9','Dosa with sambar','2 thin dosa, 1½ cups sambar',340,12,'v',[],'Brush the pan with oil. Skip the potato filling.'),
    M('b10','Kanji with cherupayar','1 bowl matta rice kanji, 1 cup green gram',340,15,'v',[],'Comforting and easy on the stomach. Keep the pappadam roasted, not fried.')
  ],
  lunch: [
    M('l1','Matta rice with meen curry','1 cup matta rice, 1 piece fish in kudampuli gravy, cabbage thoran',500,32,'n',['fish','coconut'],'Choose the red kudampuli gravy over the coconut milk one.'),
    M('l2','Matta rice, sambar and thoran','1 cup matta rice, 1 cup sambar, 1 cup beans thoran',450,15,'v',['coconut'],'Fill half the plate with thoran before you add rice.'),
    M('l3','Nadan chicken curry with rice','1 cup matta rice, 120 g skinless chicken, salad',520,36,'n',['coconut'],'Take the pieces and leave most of the gravy.'),
    M('l4','Avial with rice and moru','1 cup matta rice, 1½ cups avial, 1 glass moru',470,14,'v',['coconut','dairy'],'More vegetables and curd, less coconut in the avial.'),
    M('l5','Sardine (mathi) mulakittathu with rice','1 cup matta rice, 3 sardines in red gravy, thoran',520,33,'n',['fish','coconut'],'Mathi is affordable and high in omega-3.'),
    M('l6','Parippu curry with rice and mezhukkupuratti','1 cup matta rice, 1 cup dal, 1 cup beans stir-fry',470,18,'v',[],'Use 1 teaspoon of oil in the stir-fry and temper the dal lightly.'),
    M('l7','Egg curry with rice and spinach','1 cup matta rice, 2 eggs, cheera stir-fry',500,22,'e',['egg'],'Tomato-onion gravy instead of coconut milk.'),
    M('l8','Kadala curry with rice and salad','1 cup matta rice, 1 cup kadala, cucumber salad',490,19,'v',[],'Thicken by mashing a few chickpeas, no coconut needed.'),
    M('l9','Chapati with chicken stew','2 chapati, 1½ cups chicken and vegetable stew',500,35,'n',['gluten','coconut'],'Thin coconut milk, plenty of carrot and beans.'),
    M('l10','Curd rice with beetroot pachadi','1 cup rice with curd, 1 cup beetroot, roasted chana',450,17,'v',['dairy'],'Use low-fat curd and add the chana for protein.')
  ],
  dinner: [
    M('d1','Grilled karimeen or any fish','1 fish in masala, 1 chapati, large salad',420,34,'n',['fish','gluten'],'Tawa grill in banana leaf with 1 teaspoon of oil.'),
    M('d2','Chapati with kadala curry','2 chapati, 1 cup kadala, cucumber',430,17,'v',['gluten'],'Skip ghee on the chapati.'),
    M('d3','Chicken thoran with vegetables','150 g chicken, cabbage and carrot, ½ cup rice',430,38,'n',['coconut'],'Two spoons of grated coconut is enough for flavour.'),
    M('d4','Vegetable stew with appam','1½ cups stew, 2 appam',400,10,'v',['coconut'],'Add green peas for extra protein.'),
    M('d5','Kanji with payar and thoran','1 bowl kanji, 1 cup payar, 1 cup thoran',400,17,'v',['coconut'],'A light, early dinner that sits well at night.'),
    M('d6','Egg bhurji with chapati','2 eggs, onion, tomato, 1½ chapati, salad',420,21,'e',['egg','gluten'],'Add capsicum and spinach to double the volume.'),
    M('d7','Grilled chicken with salad','150 g chicken, big salad, 1 chapati',430,42,'n',['gluten'],'Marinate in lemon, pepper, ginger and garlic.'),
    M('d8','Dal with vegetable stir-fry','1½ cups dal, 1½ cups vegetables, ½ cup rice',420,20,'v',[],'Treat rice as the side dish at night.'),
    M('d9','Paneer and vegetable masala','80 g paneer, vegetables, 1 chapati',440,22,'v',['dairy','gluten'],'Grill the paneer instead of frying.'),
    M('d10','Idli with cherupayar curry','2 idli, 1½ cups green gram curry',400,20,'v',[],'A good use for leftover batter.')
  ],
  snack: [
    M('s1','Steamed nendran banana','1 small banana, steamed',150,2,'v',[],'Steam it in the skin. No pazham pori today.'),
    M('s2','Roasted chana','1 handful (35 g)',130,7,'v',[],'Keep a jar where you used to keep mixture.'),
    M('s3','Sambharam','1 tall glass spiced buttermilk',60,4,'v',['dairy'],'Ginger, chilli and curry leaf. Good in the evening craving hour.'),
    M('s4','Papaya or guava','1 large bowl',110,2,'v',[],'Add chilli and a little salt if you like.'),
    M('s5','Boiled eggs','2 eggs with pepper',150,12,'e',['egg'],'Boil a few at once for two days.'),
    M('s6','Sundal','1 small bowl chickpeas with curry leaf',150,7,'v',[],'Temper with mustard and 1 teaspoon of oil.'),
    M('s7','Curd with cucumber','1 bowl',110,6,'v',['dairy'],'Plain curd, no sugar.'),
    M('s8','Peanuts','1 small handful (25 g)',150,6,'v',['nuts'],'Roasted, not fried. Measure it once so you know the size.')
  ]
};
export const DRINKS = ['Fresh lime soda, no sugar','Sambharam (spiced buttermilk)','Ginger and mint sulaimani tea','Jeera or pathimugam water','Tender coconut water','Sparkling water with crushed curry leaf'];
export const TIPS = [
  'Fill half your plate with thoran or salad before the rice goes on.',
  'Eat dinner before the time you usually drank. Hunger makes cravings stronger.',
  'Take a different route home if the usual one passes the bar or shop.',
  'Measure rice with the same cup every day. It is the easiest calorie to control.',
  'Tell one person that you are not drinking. It makes saying no simpler.',
  'Cravings rise and fall. Most ease if you give them ten minutes and something to do.',
  'A 10 minute walk after lunch and dinner counts toward your steps.',
  'Measure cooking oil with a teaspoon. Coconut oil has about 40 calories each.',
  'Keep no alcohol at home. Deciding once is easier than deciding nightly.',
  'Weight jumps day to day with salt and water. Watch the weekly average.',
  'Have a line ready: “Not tonight, I have an early start.”',
  'Sleep can be rough for a while after you cut alcohol. Keep the same bedtime.',
  'Tea three times a day with two sugars is about 100 calories. Try halving it.',
  'Plan weekends first. That is when most plans slip.'
];
