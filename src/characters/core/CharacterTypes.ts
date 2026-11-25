
 // UNIVERSAL CHARACTER SYSTEM V1.8

export type HeadShape =
  | 'round'
  | 'oval'
  | 'square'
  | 'narrow';

export type HairStyle =
  | 'spiky'
  | 'short'
  | 'curly'
  | 'long'
  | 'ponytail'
  | 'bald';

export type EyeStyle =
  | 'confident'
  | 'round'
  | 'sleepy'
  | 'narrow';

export type EyebrowStyle =
  | 'curved'
  | 'straight'
  | 'thick'
  | 'thin';

export type OutfitStyle =
  | 'tshirt'
  | 'business'
  | 'student'
  | 'hoodie'
  | 'sports'
  | 'cardigan';

export type Personality =
  | 'confident'
  | 'friendly'
  | 'shy'
  | 'serious'
  | 'energetic'
  | 'calm';

export type CharacterConfig = {

  id: string;

  name: string;

  seed: number;

  head: {
    shape: HeadShape;
    color: string;
    size: number;
    outlineWidth: number;
  };

  hair: {
    style: HairStyle;
    color: string;
    size: number;
  };

  eyes: {
    style: EyeStyle;
    color: string;
    size: number;
    spacing: number;
  };

  eyebrows: {
    style: EyebrowStyle;
    thickness: number;
  };

  mouth: {
    size: number;
    innerColor: string;
    tongueColor: string;
  };

  body: {
    height: number;
    width: number;
    armLength: number;
    legLength: number;
    armThickness: number;
    legThickness: number;
    handSize: number;
    footSize: number;
  };

  wardrobe: {
    style: OutfitStyle;
    color: string;
    trimColor: string;
    starPocket: boolean;
  };

  accessories: {
    glasses: boolean;
    hat: boolean;
    earrings: boolean;
    beard: boolean;
    mustache: boolean;
  };

  personality: Personality;

  animation: {
    walkingSpeed: number;
    gestureIntensity: number;
    blinkFrequency: number;
    headMovement: number;
    breathingIntensity: number;
  };

};
