import { C } from './builder.js';

// deterministic pseudo random so models are identical on every load
function rng(seed) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}

export const MODELS = [
  {
    id: 'canard',
    num: '01',
    name: 'Le Canard',
    tagline: 'Le classique qui flotte',
    desc: "Un hommage au tout premier jouet en bois devenu icône. Corps trapu, bec orange, regard un peu insolent : il tient dans une main et se monte en dix minutes chrono.",
    bg: '#FFC627',
    ink: '#1E1E1E',
    accent: '#F57C20',
    level: 'Débutant',
    time: '10 min',
    build(v) {
      v.box(2, 0, 0, 3, 0, 1, C.orange).box(2, 0, 4, 3, 0, 5, C.orange);
      v.box(0, 1, 0, 8, 3, 5, C.yellow);
      v.box(0, 4, 1, 1, 4, 4, C.yellow).box(-1, 3, 2, -1, 4, 3, C.yellow);
      v.box(2, 3, -1, 5, 3, -1, C.yellow).box(2, 3, 6, 5, 3, 6, C.yellow);
      v.box(5, 4, 0, 8, 7, 5, C.yellow);
      v.box(9, 5, 1, 10, 5, 4, C.orange).box(9, 4, 2, 9, 4, 3, C.orange);
      v.set(7, 6, 0, C.black).set(7, 6, 5, C.black);
      v.set(6, 6, 0, C.white).set(6, 6, 5, C.white);
    },
  },
  {
    id: 'fusee',
    num: '02',
    name: 'Fusée Orbit',
    tagline: 'Destination : la chambre',
    desc: "Trois étages, quatre ailerons et un hublot pour saluer la Lune. Une fusée verticale pensée pour la pose sur une étagère… ou pour un décollage imaginaire.",
    bg: '#1F5FBF',
    ink: '#F4F4F0',
    accent: '#FFC627',
    level: 'Intermédiaire',
    time: '25 min',
    build(v) {
      v.disc(0, 0, 0, 1.6, C.dgray).disc(0, 0, 1, 2.1, C.dgray);
      for (let y = 2; y <= 15; y++) v.ring(0, 0, y, 2.9, y === 6 || y === 12 ? C.red : C.white, 1.4);
      v.disc(0, 0, 16, 2.6, C.red).disc(0, 0, 17, 2.1, C.red).disc(0, 0, 18, 1.5, C.red).disc(0, 0, 19, 0.8, C.red);
      v.set(0, 20, 0, C.yellow);
      // porthole
      v.box(-1, 9, -3, 0, 10, -3, C.azure).box(-1, 9, 2, 0, 10, 2, C.azure);
      // fins
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        for (let k = 3; k <= 5; k++) {
          const h = 6 - k;
          v.box(dx * k, 2, dz * k, dx * k, 2 + h, dz * k, C.red);
        }
      }
    },
  },
  {
    id: 'maison',
    num: '03',
    name: 'La Petite Maison',
    tagline: 'Toit rouge, porte ouverte',
    desc: "Murs crème, fenêtres translucides, cheminée qui fume dans ta tête. Le décor parfait pour toutes les histoires — et la première brique de ta ville.",
    bg: '#F49AC1',
    ink: '#1E1E1E',
    accent: '#D7261E',
    level: 'Intermédiaire',
    time: '35 min',
    build(v) {
      v.box(0, 0, 0, 13, 0, 11, C.green);
      v.box(5, 0, -1, 7, 0, -1, C.tan);
      v.walls(1, 1, 1, 12, 6, 10, C.white);
      // door
      v.box(5, 1, 1, 7, 4, 1, C.brown).set(7, 3, 1, C.yellow);
      // windows
      v.box(2, 3, 1, 3, 4, 1, C.glass).box(9, 3, 1, 10, 4, 1, C.glass);
      v.box(1, 3, 4, 1, 4, 7, C.glass).box(12, 3, 4, 12, 4, 7, C.glass);
      v.box(4, 3, 10, 8, 4, 10, C.glass);
      // roof (gable)
      for (let k = 0; k <= 6; k++) v.box(0, 7 + k, k, 13, 7 + k, 11 - k, C.red);
      for (let k = 0; k <= 5; k++) v.box(1, 7 + k, k + 1, 12, 7 + k, 10 - k, null);
      for (let k = 0; k <= 5; k++) {
        v.box(1, 7 + k, k + 1, 1, 7 + k, 10 - k, C.white);
        v.box(12, 7 + k, k + 1, 12, 7 + k, 10 - k, C.white);
      }
      v.box(9, 9, 3, 10, 13, 4, C.dgray);
      // bushes
      v.box(1, 1, -1, 3, 1, -1, C.lime).box(9, 1, -1, 11, 1, -1, C.lime);
    },
  },
  {
    id: 'bolide',
    num: '04',
    name: 'Le Bolide',
    tagline: '0 à 100 en un clic',
    desc: "Profil bas, aileron arrière et bande blanche au milieu du capot. Un petit monstre de vitesse taillé pour les courses sur parquet.",
    bg: '#D7261E',
    ink: '#F4F4F0',
    accent: '#FFC627',
    level: 'Débutant',
    time: '15 min',
    build(v) {
      // wheels
      for (const x of [2, 11]) for (const z of [0, 7]) v.box(x, 0, z, x + 1, 1, z, C.black).box(x, 0, z === 0 ? -1 : 8, x + 1, 1, z === 0 ? -1 : 8, C.lgray);
      v.box(1, 1, 1, 13, 1, 6, C.dgray);
      v.box(0, 2, 1, 14, 2, 6, C.red);
      v.box(2, 3, 1, 12, 3, 6, C.red);
      v.box(15, 2, 2, 15, 2, 5, C.red);
      v.box(0, 3, 3, 14, 3, 4, C.white);
      v.box(13, 3, 3, 13, 3, 4, C.white);
      // cockpit
      v.box(6, 4, 2, 9, 4, 5, C.glass).box(7, 4, 3, 8, 4, 4, C.black);
      v.box(7, 5, 3, 8, 5, 4, C.yellow);
      // spoiler
      v.box(1, 4, 2, 1, 4, 2, C.black).box(1, 4, 5, 1, 4, 5, C.black);
      v.box(0, 5, 0, 2, 5, 7, C.black);
      // lights
      v.set(15, 2, 1, C.yellow).set(15, 2, 6, C.yellow);
      v.set(0, 2, 1, C.orange).set(0, 2, 6, C.orange);
    },
  },
  {
    id: 'robot',
    num: '05',
    name: 'Robo-Bob',
    tagline: 'Bip, boup, câlin',
    desc: "Un robot rétro aux yeux bleus et à l'antenne rouge. Bras articulés dans ton imagination, panneau de contrôle sur le torse, cœur en plastique ABS.",
    bg: '#4FB3E8',
    ink: '#1E1E1E',
    accent: '#D7261E',
    level: 'Avancé',
    time: '40 min',
    build(v) {
      v.box(0, 0, 0, 2, 0, 4, C.dgray).box(5, 0, 0, 7, 0, 4, C.dgray);
      v.box(1, 1, 1, 2, 4, 3, C.lgray).box(5, 1, 1, 6, 4, 3, C.lgray);
      v.box(0, 5, 0, 7, 10, 4, C.blue);
      v.box(2, 7, -1, 5, 9, -1, C.white);
      v.set(2, 8, -1, C.red).set(3, 8, -1, C.yellow).set(4, 8, -1, C.lime).set(5, 8, -1, C.red);
      v.box(-2, 7, 1, -1, 10, 3, C.lgray).box(8, 7, 1, 9, 10, 3, C.lgray);
      v.box(-2, 5, 1, -1, 6, 3, C.yellow).box(8, 5, 1, 9, 6, 3, C.yellow);
      v.box(3, 11, 1, 4, 11, 3, C.dgray);
      v.box(1, 12, 0, 6, 15, 4, C.white);
      v.box(2, 14, -1, 2, 14, -1, C.azure).box(5, 14, -1, 5, 14, -1, C.azure);
      v.box(3, 12, -1, 4, 12, -1, C.black);
      v.box(0, 13, 1, 0, 14, 3, C.red).box(7, 13, 1, 7, 14, 3, C.red);
      v.box(3, 16, 2, 3, 17, 2, C.dgray).set(3, 18, 2, C.red);
    },
  },
  {
    id: 'arbre',
    num: '06',
    name: "L'Arbre à Pommes",
    tagline: 'Pousse en 300 briques',
    desc: "Un tronc solide, un feuillage rond et quelques pommes rouges à cueillir. Un modèle organique qui prouve qu'avec des cubes on peut faire des courbes.",
    bg: '#1E8E3E',
    ink: '#F4F4F0',
    accent: '#F49AC1',
    level: 'Avancé',
    time: '45 min',
    build(v) {
      const r = rng(42);
      v.disc(0, 0, 0, 6.5, C.green);
      v.ring(0, 0, 0, 6.5, C.lime, 5.6);
      v.box(-1, 1, -1, 0, 8, 0, C.brown);
      v.box(-2, 1, -1, -2, 1, 0, C.brown).box(1, 1, -1, 1, 1, 0, C.brown);
      v.sphere(0, 11, 0, 5.2, (x, y, z, d) => {
        if (d < 3.6) return null; // hollow inside
        if (d > 4.6 && r() < 0.08) return C.red;
        return r() < 0.22 ? C.lime : C.green;
      });
      v.set(4, 1, 3, C.red).set(-3, 1, 4, C.red);
      v.box(-4, 1, -4, -4, 2, -4, C.lgray);
    },
  },
];
