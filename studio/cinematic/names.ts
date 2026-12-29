// The names a scene file may use. A studio asset is named by its real file and part: 'places/mexico#Basket' is Basket in parts/places/mexico.tsx.
// Names that start with 'v4:' are drawn by the V4 engine's own code. world.tsx, props.tsx and v4.tsx must draw every name listed here (the type check makes sure).
// scan.mjs compares these lists with the real files, so a name whose file or part is gone is found at once.
export const PLACES = ['places/kitchen#Kitchen', 'places/mexico#Plaza', 'places/champorado#RainyKitchen', 'places/champorado#MexicoMarket', 'places/galleon#Galleon', 'props/road#Roads',
  'props/city#Street', 'props/nature#Room', 'props/nature#Ground', 'set#Room', 'places/dining#DiningRoom', 'places/dining#DoorOpens', 'places/dining#HouseFront', 'places/kitchen#LolaKitchen'] as const;
export const PROPS = [
  'places/kitchen#Table', 'places/kitchen#Chair', 'places/mexico#Stall', 'places/mexico#Basket', 'places/mexico#Crate', 'places/mexico#Sack', 'places/mexico#Jar', 'places/mexico#Barrel', 'places/mexico#Pod',
  'places/champorado#RainWindow', 'places/champorado#Table', 'places/champorado#Pod', 'places/champorado#Basket', 'places/champorado#Galleon',
  'food/halohalo#Champorado', 'food/halohalo#Heap', 'food/halohalo#HaloBowl', 'food/halohalo#IceBlock', 'food/halohalo#Crushed', 'food/halohalo#MongoStall', 'food/halohalo#Beans', 'food/halohalo#Tin', 'food/halohalo#IcePlant',
  'food/adobo#AdoboBowl', 'food/adobo#Palayok', 'food/adobo#OldBook', 'food/adobo#Morion', 'food/adobo#HaloHalo',
  'food/banana#Saba', 'food/banana#BananaCue', 'food/banana#Board', 'food/dishes#Slice', 'food/dishes#Turron', 'food/dishes#Lumpia', 'food/dishes#Monggo',
  'food/food#LeafPlate', 'food/food#Table', 'food/food#TuronPile', 'food/food#BananaCueTray', 'food/food#Maruya', 'food/food#Puto',
  'food/turon#Turon', 'food/turon#TuronHalf', 'food/turon#BananaLeaf', 'food/turon#BambooTray', 'food/turon#TuronPlate',
  'props/brgy#House', 'props/brgy#Tricycle', 'props/brgy#Jeepney', 'props/brgy#Banderitas', 'props/brgy#Wire', 'props/brgy#Post', 'props/brgy#Cone', 'props/cars#RoadCar',
  'props/city#Building', 'props/city#StreetLamp', 'props/city#Tree', 'props/city#Car', 'props/city#Truck', 'props/city#StreetSign', 'props/city#StopSign', 'props/city#Ship', 'props/city#Spire', 'props/city#BankFront', 'props/city#Fish', 'props/city#Weed',
  'props/life#LeafTree', 'props/nature#Hut', 'props/nature#Palm', 'props/nature#Banana', 'props/nature#Grass', 'props/nature#Rocks', 'props/nature#Basket', 'props/nature#Jar', 'props/nature#Sack', 'props/nature#Crate', 'props/nature#Fence',
  'props/nature#Washing', 'props/nature#DuckEgg', 'props/nature#Hammer', 'props/nature#Lamp', 'props/nature#Counter',
  'props/office#Desk', 'props/office#Monitor', 'props/office#Keyboard', 'props/office#Tower', 'props/office#ServerRack', 'props/office#Chair', 'props/office#Cabinet', 'props/office#Printer', 'props/office#Mug', 'props/office#Clock',
  'props/office#Binders', 'props/office#Poster', 'props/office#Plant', 'props/office#Window', 'props/office#CeilingLamp', 'props/office#DeskLamp', 'props/office#Can', 'props/office#PizzaBox', 'props/office#Papers', 'props/office#Phone', 'props/office#Donut',
  'props/road#TrafficLight', 'props/road#Sign',
  'props/store#CandyJar', 'props/store#Bottle', 'props/store#Sachets', 'props/store#Store', 'props/store#Counter', 'props/store#RipeSaba', 'props/store#SabaBunch', 'props/store#Knife', 'props/store#SugarBowl', 'props/store#Langka', 'props/store#Stove',
  'props/store#PlaceMap', 'props/store#Stall', 'props/store#School',
  'props/things#MapBoard', 'props/things#Calendar', 'props/things#Conveyor', 'props/things#Beacon', 'props/things#CasinoTable', 'props/things#Roulette', 'props/things#Chips', 'props/things#Cards', 'props/things#SlotMachine', 'props/things#Chandelier',
  'props/things#Curtain', 'props/things#LawBook', 'props/things#Smartphone', 'props/things#Firecrackers',
  'props/vault#VaultDoor', 'props/vault#BoxWall', 'props/vault#Cash', 'props/vault#Pile', 'props/vault#MoneyBag', 'props/vault#GoldBars', 'props/vault#Ropes', 'props/vault#SecurityCam', 'props/vault#Column', 'props/vault#FloorSeal', 'set#Lantern',
  'places/dining#FeastTable', 'food/handa#Pancit', 'food/handa#Spaghetti', 'food/handa#FriedChicken', 'food/handa#PlaceSetting',
  'props/newyear#PhoneMessage', 'props/newyear#PhoneReply', 'props/newyear#PhoneBack', 'props/newyear#Fireworks', 'props/newyear#WindowFireworks', 'props/newyear#Neighbours', 'food/handa#TubPancit', 'food/handa#TubSpaghetti', 'food/handa#TubChicken', 'food/handa#TubLid', 'food/handa#TubsClosed'] as const;
/** Pictures painted in code that cover things: wood grain, tiles, cloth. Lib files are named with their folder. */
export const TEXTURES = ['lib/tex#wood', 'lib/tex#bamboo', 'lib/tex#thatch', 'lib/tex#weave', 'lib/tex#earth', 'lib/tex#meadow', 'lib/tex#sackcloth', 'lib/tex#shell', 'lib/tex#leaf', 'lib/tex#ripples', 'lib/tex#sky',
  'places/kit3d#planks', 'places/kit3d#plaster', 'places/kit3d#cobbles', 'places/kit3d#floorTiles', 'places/kit3d#sailcloth', 'places/kit3d#striped'] as const;
/** The ones that can be laid on the studio floor. */
export const PATTERNS = ['lib/tex#wood', 'lib/tex#bamboo', 'lib/tex#weave', 'lib/tex#earth', 'lib/tex#meadow', 'lib/tex#sackcloth', 'lib/tex#ripples',
  'places/kit3d#planks', 'places/kit3d#plaster', 'places/kit3d#cobbles', 'places/kit3d#floorTiles', 'places/kit3d#striped'] as const satisfies readonly (typeof TEXTURES[number])[];
export const MATERIALS = ['props/base#Mat', 'v4:toon/soft', 'v4:toon/classic', 'v4:toon/dramatic', 'v4:toon/flat'] as const;
export const LIGHTS = ['day', 'golden', 'workshop', 'indoor', 'night'] as const;

export const V4_PLACES = ['v4:flood', 'v4:riverbank', 'v4:classroom', 'v4:bedroom', 'v4:home', 'v4:livingroom', 'v4:park', 'v4:gift', 'v4:shop', 'v4:desk', 'v4:mind',
  /** V4's grey room, which it draws for any place it does not know */ 'v4:plain'] as const;
export const V4_LIGHTS = ['v4:storm', 'v4:warm', 'v4:cool', 'v4:memory', 'v4:neutral', 'v4:dramatic', 'v4:hopeful',
  /** V4 chooses from the mood */ 'v4:auto'] as const;
/** V4's own objects: its object library, small details, things to hold and furniture. */
export const V4_PROPS = ['v4:object/money', 'v4:object/coin', 'v4:object/receipt', 'v4:object/clock', 'v4:object/book', 'v4:object/phone', 'v4:object/laptop', 'v4:object/shoppingBag', 'v4:object/gift', 'v4:object/coffee', 'v4:object/plant', 'v4:object/question',
  'v4:detail/keyboard', 'v4:detail/mouse', 'v4:detail/remote', 'v4:detail/envelope', 'v4:detail/tissue', 'v4:detail/bottle', 'v4:detail/slippers', 'v4:detail/outlet', 'v4:detail/trash', 'v4:detail/paper', 'v4:detail/photo', 'v4:detail/charger',
  'v4:hold/wallet', 'v4:hold/bag', 'v4:hold/phone', 'v4:hold/money',
  'v4:furniture/Bed', 'v4:furniture/Nightstand', 'v4:furniture/TableLamp', 'v4:furniture/Bookshelf', 'v4:furniture/Plant', 'v4:furniture/StudentDesk', 'v4:furniture/StudentChair'] as const;
export const V4_CAST = ['v4:sam', 'v4:mia', 'v4:alex', 'v4:emma', 'v4:james'] as const;

/** Real 3D: these can be seen from any side. */
export const CAST_3D = ['migo', 'ramon', 'lupita', 'kapitan', 'nanay', 'bunso', 'lolo', 'mateo', 'rosa', 'pepe', 'marino', 'kusinero', 'bosun', 'mira', 'pilar', 'dodong', 'charm', 'kapben'] as const;
/** Flat drawings: these only look right from the front. */
export const CAST_FLAT = ['noa', 'hacker', 'empleyado', 'guwardiya', 'dealer', 'amo', 'nena', 'bata', 'tala', 'kenji', 'buboy', 'kikay', 'lola', 'lolaHanda', 'apo'] as const;
/** The ones of Ang Huling Handaan, drawn by videos/handaan. */
export const CAST_HANDAAN = ['lola', 'lolaHanda', 'apo'] as const satisfies readonly (typeof CAST_FLAT[number])[];
export const FACES = ['happy', 'smug', 'shocked', 'sweat', 'angry', 'think', 'laugh', 'sleep', 'sad', 'tear', 'weep'] as const;

export type StudioPlace = typeof PLACES[number];
export type StudioProp = typeof PROPS[number];
export type StudioLight = typeof LIGHTS[number];
export type Cast3D = typeof CAST_3D[number];
export type CastFlat = typeof CAST_FLAT[number];
export type TextureName = typeof TEXTURES[number];
export type PatternName = typeof PATTERNS[number];
export type MaterialName = typeof MATERIALS[number];
export type V4Prop = typeof V4_PROPS[number];
