import hoodieImg from '../assets/images/goodie_hoodie_obsidian_1796577564525.jpg';
import keycapImg from '../assets/images/goodie_keycap_set_1796577565193.jpg';
import bottleImg from '../assets/images/goodie_tech_bottle_1796577565504.jpg';
import notebookImg from '../assets/images/goodie_dsa_notebook_1796577565376.jpg';
import stickerImg from '../assets/images/goodie_sticker_pack_1796577566111.jpg';
import toteImg from '../assets/images/goodie_tech_tote_1796577567389.jpg';

export type GoodieCategory = 'All' | 'Apparel' | 'Hardware' | 'Desk Gear' | 'Study' | 'Carry';

export interface GoodieItem {
  id: string;
  title: string;
  category: Exclude<GoodieCategory, 'All'>;
  priceCoins: number;
  image: string;
  tag: string;
  description: string;
  specs: string;
  variants: string[];
}

export const GOODIES_CATEGORIES: GoodieCategory[] = [
  'All',
  'Apparel',
  'Hardware',
  'Desk Gear',
  'Study',
  'Carry',
];

export const GOODIES_CATALOG: GoodieItem[] = [
  {
    id: 'goodie-sticker-pack',
    title: 'Polyglot Sticker & Enamel Pin Pack',
    category: 'Desk Gear',
    priceCoins: 60,
    image: stickerImg,
    tag: 'Quick Unlock',
    description:
      '10 weatherproof die-cut matte vinyl laptop stickers plus 2 brushed brass geometric developer pins.',
    specs: 'Matte UV vinyl · 2 metal pins',
    variants: ['Standard Pack'],
  },
  {
    id: 'goodie-dsa-notebook',
    title: 'Hardcover Algorithm Field Notebook',
    category: 'Study',
    priceCoins: 140,
    image: notebookImg,
    tag: 'Lab Essential',
    description:
      'Lay-flat thread-bound 192-page dot-grid hardcover built for dry-running recursion trees, DP tables, and system diagrams.',
    specs: '120gsm archival paper · A5',
    variants: ['Dot Grid (Obsidian)', 'Graph Grid (Obsidian)'],
  },
  {
    id: 'goodie-tech-bottle',
    title: 'Matte Obsidian Insulated Flask',
    category: 'Desk Gear',
    priceCoins: 180,
    image: bottleImg,
    tag: 'Hackathon Ready',
    description:
      'Double-wall vacuum-insulated 750ml stainless flask with matte powder coat and emerald anodized carry ring.',
    specs: '750ml · 24h cold / 12h hot',
    variants: ['750ml Matte Black'],
  },
  {
    id: 'goodie-tech-tote',
    title: 'Campus Tech Commuter Tote',
    category: 'Carry',
    priceCoins: 220,
    image: toteImg,
    tag: 'Campus Carry',
    description:
      'Structured 16oz heavy canvas commuter tote with padded 16-inch laptop divider, charger pocket, and crossbody strap.',
    specs: '16" laptop sleeve · 16oz canvas',
    variants: ['Charcoal Black'],
  },
  {
    id: 'goodie-keycap-set',
    title: 'DSA Shortcut Mechanical Keycap Set',
    category: 'Hardware',
    priceCoins: 320,
    image: keycapImg,
    tag: 'Limited Batch',
    description:
      'Thick dye-sublimated PBT keycaps featuring crisp emerald and amber C/Python syntax legends for Cherry MX switches.',
    specs: 'Double-shot PBT · MX Stem',
    variants: ['Full 108-Key Set', '65% Compact Kit'],
  },
  {
    id: 'goodie-hoodie-obsidian',
    title: 'PolyglotMesh Heavyweight Hoodie',
    category: 'Apparel',
    priceCoins: 450,
    image: hoodieImg,
    tag: 'Flagship Drop',
    description:
      '420gsm combed cotton fleece pullover in matte obsidian with tonal emerald geometric embroidery.',
    specs: '420gsm cotton · Relaxed fit',
    variants: ['Size S', 'Size M', 'Size L', 'Size XL'],
  },
];

export interface GoodieOrderRecord {
  orderId: string;
  userId: string;
  goodieId: string;
  goodieTitle: string;
  category: string;
  variant: string;
  priceCoins: number;
  fullName: string;
  collegeName: string;
  branchAndYear: string;
  email: string;
  shippingAddress: string;
  pincode: string;
  status: string;
  createdAt: string;
}
