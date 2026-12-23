/*
 * ─────────────────────────────────────────────────────────────
 *  Bartholomew's Advent Calendar: the only file you need to edit
 * ─────────────────────────────────────────────────────────────
 *
 *  Each day has:
 *    title:        shown on the gift tag above the video
 *    description:  the little blurb under the video
 *    video:        the file name in /videos WITHOUT ".mp4"
 *                  (its picture lives in /posters with the same name + ".jpg").
 *                  Use null while the video isn't ready yet.
 *
 *  To reorder days, just swap the video/title/description lines around.
 *  Doors unlock at midnight US Eastern time on their day (or any day after).
 */
window.ADVENT_CONFIG = {
  year: 2026,
  timeZone: "America/New_York",
  recipient: "Emily",

  days: [
    { day: 1,  title: "Deck the Den!",
      description: "Bartholomew kicks off the season by wrapping his whole den (and himself) in twinkly lights. Who needs a tree when you can BE the tree?",
      video: "bartholomew_christmas_decorating" },

    { day: 2,  title: "Bear Buddies",
      description: "Bartholomew makes a new friend in the forest. He's a liiittle bit bigger than expected, but every bear needs a buddy!",
      video: "bartholomew_bear_buddies" },

    { day: 3,  title: "Chef Bartholomew",
      description: "Flour everywhere, dough on his head, and a recipe he's mostly guessing at. Bartholomew is cooking up something special!",
      video: "bartholomew_cooking_day" },

    { day: 4,  title: "Hiking Day",
      description: "Backpack on, boots laced: Bartholomew hops across streams and trails in search of the perfect mountain view.",
      video: "bartholomew_hiking_day" },

    { day: 5,  title: "Gone Fishin'",
      description: "A quiet pond, a sunny dock and one very patient bear. Will Bartholomew reel in the big one, or just a lily pad?",
      video: "bartholomew_fishing_day" },

    { day: 6,  title: "Camping Day",
      description: "Bartholomew pitches a tent under the pines. Just add a campfire, a starry sky, and maybe a marshmallow (or ten).",
      video: "bartholomew_camping_day" },

    { day: 7,  title: "Gym Day",
      description: "No pain, no gain! Bartholomew pumps iron with his gummy bear workout crew. Sweatband: on. Muscles: pending.",
      video: "bartholomew_gym_day" },

    { day: 8,  title: "Spa Day",
      description: "Cucumber eyes, green face mask, total relaxation. Bartholomew has earned a little pampering, and he's not sharing the robe.",
      video: "bartholomew_spa_day" },

    { day: 9,  title: "Beach Day",
      description: "Sun hat? Check. Striped swim trunks? Check. Bartholomew trades the snow for sand and builds the beariest sandcastle ever.",
      video: "bartholomew_beach_day" },

    { day: 10, title: "Scuba Day",
      description: "Bartholomew straps on his flippers and air tank and dives deep. Fish, coral and bubbles galore under the sea!",
      video: "bartholomew_scuba_day" },

    { day: 11, title: "Sir Bartholomew",
      description: "Hear ye, hear ye! Brave Sir Bartholomew dons his helmet and sets out on a noble quest to defend the castle.",
      video: "bartholomew_knight_day" },

    { day: 12, title: "Wizard School",
      description: "Robes on, wand ready: Bartholomew enrolls in wizard school. His first spell is going great. Probably.",
      video: "bartholomew_wizard_school" },

    { day: 13, title: "The Gumdrop Forest",
      description: "Lollipop trees, candy-cane trails and gumdrops the size of boulders. Bartholomew has found the sweetest place on Earth!",
      video: "bartholomew_gumdrop_forest" },

    { day: 14, title: "One Giant Leap for Bear-kind",
      description: "3… 2… 1… liftoff! Astronaut Bartholomew bounces across the moon in his very own space helmet.",
      video: "bartholomew_moon_day" },

    { day: 15, title: "Space Hero",
      description: "In a galaxy far, far away… Bartholomew grabs his glowing space sword to save the universe, one heroic pose at a time.",
      video: "bartholomew_space_hero" },

    { day: 16, title: "Ski Day",
      description: "Bartholomew hits the slopes! Graceful? Not exactly. A fluffy snowball by the bottom of the hill? Absolutely.",
      video: "bartholomew_ski_day" },

    { day: 17, title: "Bartholomew in the Big Apple",
      description: "The bright lights of New York City! Bartholomew takes on the big city, one sidewalk stroll at a time.",
      video: "bartholomew_new_york" },

    { day: 18, title: "Date Day",
      description: "Bow tie straightened, picnic packed, one milkshake with two straws. Bartholomew has a very special date under the blossoms. 💕",
      video: "bartholomew_date_day" },

    { day: 19, title: "Baseball Game",
      description: "Take me out to the ballgame! Bartholomew suits up in pinstripes and cheers from the stands with popcorn in one paw and cotton candy in the other.",
      video: "bartholomew_baseball_game" },

    { day: 20, title: "Laundry Day",
      description: "Bartholomew tackles a mountain of laundry… and somehow ends up inside the washing machine. Spin cycle: activated! Fluffiest bear in town, coming right up.",
      video: "bartholomew_laundry_day" },

    { day: 21, title: "Science Day",
      description: "Goggles on, lab coat buttoned! Professor Bartholomew mixes bubbling potions and fizzy experiments. Results may include balloons.",
      video: "bartholomew_science_day" },

    { day: 22, title: "Rainy Day",
      description: "Raincoat, red boots and a polka-dot umbrella. Bartholomew splashes through every puddle, then cozies up by the window with a warm drink.",
      video: "bartholomew_rainy_day" },

    { day: 23, title: "Trip to the Zoo",
      description: "Elephants, pandas, giraffes and penguins! Bartholomew makes a whole zoo full of new friends in one wild day.",
      video: "bartholomew_zoo_day" },

    { day: 24, title: "DINOSAUR",
      description: "Safari hat on, Bartholomew heads into a land before time! A trembling glass of water, an egg that hatches a brand-new baby dino, a ride on a long-neck's back… and one VERY big eye peeking through the ferns. Roar! 🦖",
      video: "bartholomew_dino_park" },

    { day: 25, title: "Merry Christmas!",
      description: "Bartholomew joins Santa for the biggest night of the year! A sleigh ride over snowy rooftops, a seat on a reindeer's back, a squeeze down the chimney… and one very special delivery. 🎅🎄❤️",
      video: "bartholomew_santa_adventure" },
  ],
};
