// Default classic-style 40 spaces arranged for an 11×11 grid

const DEFAULT_BOARD = [
  { id: 0,  name: "GO", type: "go", price: 0, rent: 0, mortgage: 0, color: "" },
  { id: 1,  name: "Mediterranean Avenue", type: "property", price: 60, rent: 2, mortgage: 30, color: "brown" },
  { id: 2,  name: "Community Chest", type: "chest", price: 0, rent: 0, mortgage: 0, color: "" },
  { id: 3,  name: "Baltic Avenue", type: "property", price: 60, rent: 4, mortgage: 30, color: "brown" },
  { id: 4,  name: "Income Tax", type: "tax", price: 200, rent: 0, mortgage: 0, color: "" },
  { id: 5,  name: "Reading Railroad", type: "railroad", price: 200, rent: 25, mortgage: 100, color: "" },
  { id: 6,  name: "Oriental Avenue", type: "property", price: 100, rent: 6, mortgage: 50, color: "lightblue" },
  { id: 7,  name: "Chance", type: "chance", price: 0, rent: 0, mortgage: 0, color: "" },
  { id: 8,  name: "Vermont Avenue", type: "property", price: 100, rent: 6, mortgage: 50, color: "lightblue" },
  { id: 9,  name: "Connecticut Avenue", type: "property", price: 120, rent: 8, mortgage: 60, color: "lightblue" },
  { id: 10, name: "Jail / Just Visiting", type: "corner", price: 0, rent: 0, mortgage: 0, color: "" },

  { id: 11, name: "St. Charles Place", type: "property", price: 140, rent: 10, mortgage: 70, color: "pink" },
  { id: 12, name: "Electric Company", type: "utility", price: 150, rent: 0, mortgage: 75, color: "" },
  { id: 13, name: "States Avenue", type: "property", price: 140, rent: 10, mortgage: 70, color: "pink" },
  { id: 14, name: "Virginia Avenue", type: "property", price: 160, rent: 12, mortgage: 80, color: "pink" },
  { id: 15, name: "Pennsylvania Railroad", type: "railroad", price: 200, rent: 25, mortgage: 100, color: "" },
  { id: 16, name: "St. James Place", type: "property", price: 180, rent: 14, mortgage: 90, color: "orange" },
  { id: 17, name: "Community Chest", type: "chest", price: 0, rent: 0, mortgage: 0, color: "" },
  { id: 18, name: "Tennessee Avenue", type: "property", price: 180, rent: 14, mortgage: 90, color: "orange" },
  { id: 19, name: "New York Avenue", type: "property", price: 200, rent: 16, mortgage: 100, color: "orange" },

  { id: 20, name: "Free Parking", type: "corner", price: 0, rent: 0, mortgage: 0, color: "" },
  { id: 21, name: "Kentucky Avenue", type: "property", price: 220, rent: 18, mortgage: 110, color: "red" },
  { id: 22, name: "Chance", type: "chance", price: 0, rent: 0, mortgage: 0, color: "" },
  { id: 23, name: "Indiana Avenue", type: "property", price: 220, rent: 18, mortgage: 110, color: "red" },
  { id: 24, name: "Illinois Avenue", type: "property", price: 240, rent: 20, mortgage: 120, color: "red" },
  { id: 25, name: "B. & O. Railroad", type: "railroad", price: 200, rent: 25, mortgage: 100, color: "" },
  { id: 26, name: "Atlantic Avenue", type: "property", price: 260, rent: 22, mortgage: 130, color: "yellow" },
  { id: 27, name: "Ventnor Avenue", type: "property", price: 260, rent: 22, mortgage: 130, color: "yellow" },
  { id: 28, name: "Water Works", type: "utility", price: 150, rent: 0, mortgage: 75, color: "" },
  { id: 29, name: "Marvin Gardens", type: "property", price: 280, rent: 24, mortgage: 140, color: "yellow" },
  { id: 30, name: "Go To Jail", type: "corner", price: 0, rent: 0, mortgage: 0, color: "" },

  { id: 31, name: "Pacific Avenue", type: "property", price: 300, rent: 26, mortgage: 150, color: "green" },
  { id: 32, name: "North Carolina Avenue", type: "property", price: 300, rent: 26, mortgage: 150, color: "green" },
  { id: 33, name: "Community Chest", type: "chest", price: 0, rent: 0, mortgage: 0, color: "" },
  { id: 34, name: "Pennsylvania Avenue", type: "property", price: 320, rent: 28, mortgage: 160, color: "green" },
  { id: 35, name: "Short Line", type: "railroad", price: 200, rent: 25, mortgage: 100, color: "" },
  { id: 36, name: "Chance", type: "chance", price: 0, rent: 0, mortgage: 0, color: "" },
  { id: 37, name: "Park Place", type: "property", price: 350, rent: 35, mortgage: 175, color: "darkblue" },
  { id: 38, name: "Luxury Tax", type: "tax", price: 100, rent: 0, mortgage: 0, color: "" },
  { id: 39, name: "Boardwalk", type: "property", price: 400, rent: 50, mortgage: 200, color: "darkblue" }
];

const DEFAULT_CHANCE = [
  { text: "Advance to GO. Collect $200.", money: 200, moveTo: 0 },
  { text: "Bank pays you dividend of $50.", money: 50 },
  { text: "Go back 3 spaces.", money: 0, moveRel: -3 },
  { text: "Pay poor tax of $15.", money: -15 },
  { text: "Your building loan matures. Collect $150.", money: 150 },
  { text: "You have won a crossword competition. Collect $100.", money: 100 },
  { text: "Take a trip to Reading Railroad. If you pass GO, collect $200.", money: 0, moveTo: 5 },
  { text: "Advance to Illinois Avenue. If you pass GO, collect $200.", money: 0, moveTo: 24 },
  { text: "Go to Jail. Do not pass GO.", money: 0, goToJail: true },
  { text: "Make general repairs on all your property. Pay $25.", money: -25 }
];

const DEFAULT_CHEST = [
  { text: "Advance to GO. Collect $200.", money: 200, moveTo: 0 },
  { text: "Bank error in your favor. Collect $200.", money: 200 },
  { text: "Doctor's fee. Pay $50.", money: -50 },
  { text: "From sale of stock you get $50.", money: 50 },
  { text: "Get out of Jail Free. This card may be kept until needed.", money: 0, getOutOfJail: true },
  { text: "Go to Jail. Do not pass GO.", money: 0, goToJail: true },
  { text: "Holiday fund matures. Receive $100.", money: 100 },
  { text: "Income tax refund. Collect $20.", money: 20 },
  { text: "Life insurance matures. Collect $100.", money: 100 },
  { text: "Pay hospital fees of $100.", money: -100 },
  { text: "Pay school fees of $50.", money: -50 },
  { text: "Receive $25 consultancy fee.", money: 25 },
  { text: "You inherit $100.", money: 100 }
];

function getGridPos(index) {
  if (index <= 10) {
    return { row: 10, col: 10 - index };
  } else if (index <= 20) {
    return { row: 10 - (index - 10), col: 0 };
  } else if (index <= 30) {
    return { row: 0, col: index - 20 };
  } else {
    return { row: index - 30, col: 10 };
  }
}
