export type CategoryId =
  | 'THE_STORY'
  | 'EVERYWHERE'
  | 'SPORTSWEAR'
  | 'TRANSPORTATION'
  | 'ELECTRONICS'
  | 'HYGIENE'
  | 'CONSUMER';

export interface HotspotSpec {
  label: string;
  value: string;
}

export interface CameraYawPitchState {
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  fov?: number;
}

export interface HotspotDefinition {
  id: string;
  kind: 'waypoint' | 'anchor' | 'circle-arrow';
  label: string;
  zoneId?: string;
  /** Exact 3D world coordinates (computed from GLB parent node transforms) */
  position: [number, number, number];
  /** Target camera state when clicked (First-Person yaw/pitch for GLB showroom, or Orbit position/lookAt) */
  fpTarget?: CameraYawPitchState;
  orbitTarget?: {
    position: [number, number, number];
    lookAt: [number, number, number];
    fov?: number;
  };
  /** Optional callout card revealed when clicked (includes original 3DVista callout image) */
  callout?: {
    title: string;
    subtitle: string;
    code: string;
    imageUrl?: string;
    description: string;
    specs: HotspotSpec[];
    linkLabel: string;
    linkUrl: string;
  };
}

export interface ZonePreset {
  id: string;
  label: string;
  shortLabel: string;
  fpTarget?: CameraYawPitchState;
  orbitTarget?: {
    position: [number, number, number];
    lookAt: [number, number, number];
    fov?: number;
  };
}

export interface BannerSlide {
  id: CategoryId;
  title: string;
  image?: string;
}

export interface ShowroomExperience {
  id: CategoryId;
  title: string;
  chineseTitle: string;
  mode: 'first-person-glb' | 'orbit-glb' | 'orbit-procedural';
  sceneType:
    | 'story'
    | 'sportswear'
    | 'everywhere'
    | 'transportation'
    | 'electronics'
    | 'hygiene'
    | 'consumer';
  glbUrl?: string;
  glbChunks?: string[];
  glbTotalBytes?: number;
  envUrl?: string;
  bgUrl?: string;
  initialFpCamera?: CameraYawPitchState & {
    minX: number;
    maxX: number;
    minY: number;
    maxY: number;
    minZ: number;
    maxZ: number;
  };
  initialOrbitCamera?: {
    position: [number, number, number];
    lookAt: [number, number, number];
    fov: number;
    minDistance?: number;
    maxDistance?: number;
  };
  /** Optional floating 3D card position (e.g. 足球-懸浮卡01) */
  floatingCard?: {
    position: [number, number, number];
    imageUrl: string;
    label: string;
    linkUrl: string;
  };
  walkConfig?: {
    floorY: number;
    eyeY: number;
    minX: number;
    maxX: number;
    minZ: number;
    maxZ: number;
    speed: number;
    reticleRadius: number;
  };
  zones: ZonePreset[];
  hotspots: HotspotDefinition[];
}

export const BANNER_SLIDES: BannerSlide[] = [
  {
    id: 'THE_STORY',
    title: 'THE STORY',
    image: import.meta.env.BASE_URL + 'src/assets/images/banner_the_story_1797402284506.jpg',
  },
  {
    id: 'EVERYWHERE',
    title: 'WE ARE EVERYWHERE',
    image: import.meta.env.BASE_URL + 'src/assets/images/banner_everywhere_1797402283608.jpg',
  },
  {
    id: 'SPORTSWEAR',
    title: 'SPORTSWEAR',
    image: import.meta.env.BASE_URL + 'src/assets/images/banner_sportswear_1797402283907.jpg',
  },
  {
    id: 'TRANSPORTATION',
    title: 'TRANSPORTATION',
    image: import.meta.env.BASE_URL + 'src/assets/images/banner_transportation_1797402283106.jpg',
  },
  {
    id: 'ELECTRONICS',
    title: 'ELECTRONICS',
    image: import.meta.env.BASE_URL + 'src/assets/images/banner_electronics_1797402285100.jpg',
  },
  {
    id: 'HYGIENE',
    title: 'HYGIENE & MEDICAL',
    image: import.meta.env.BASE_URL + 'src/assets/images/banner_hygiene_medical_1797402284150.jpg',
  },
  {
    id: 'CONSUMER',
    title: 'CONSUMER PRODUCT',
  },
];

/**
 * Helper: convert 3DVista yaw/pitch (deg) + distance to an Orbit camera position around target
 */
function orbitFrom3DVista(
  tx: number,
  ty: number,
  tz: number,
  yawDeg: number,
  pitchDeg: number,
  distance: number
): [number, number, number] {
  const yaw = (yawDeg * Math.PI) / 180;
  const pitch = (pitchDeg * Math.PI) / 180;
  // Camera looks along (sin(yaw)*cos(pitch), sin(pitch), -cos(yaw)*cos(pitch)),
  // so camera sits at target - forward * distance
  return [
    tx - distance * Math.sin(yaw) * Math.cos(pitch),
    ty - distance * Math.sin(pitch),
    tz + distance * Math.cos(yaw) * Math.cos(pitch),
  ];
}

export const SHOWROOM_EXPERIENCES: Record<CategoryId, ShowroomExperience> = {
  THE_STORY: {
    id: 'THE_STORY',
    title: 'THE STORY',
    chineseTitle: 'PAIHO Brand Story Pavilion',
    mode: 'orbit-glb',
    sceneType: 'story',
    glbUrl: import.meta.env.BASE_URL + '3dvista/media/model_0B8C9E2B_189D_9F6E_41B3_0B7AB32BB602/scene.glb',
    envUrl:
      import.meta.env.BASE_URL + '3dvista/media/model_0B8C9E2B_189D_9F6E_41B3_0B7AB32BB602/bg_F956BA19_EB78_2C2C_4120_13F429798898.jpg',
    bgUrl:
      import.meta.env.BASE_URL + '3dvista/media/model_0B8C9E2B_189D_9F6E_41B3_0B7AB32BB602/bg_F2FEBA77_EB59_ECE3_41E2_B265C48BFE7E.jpg',
    initialOrbitCamera: {
      position: orbitFrom3DVista(0.48, 13.2, 0.8, -179.59, 0.03, 48.38),
      lookAt: [0.48, 13.2, 0.8],
      fov: 50,
      minDistance: 16.88,
      maxDistance: 135.03,
    },
    walkConfig: {
      floorY: -5.0,
      eyeY: 9.0,
      minX: -48,
      maxX: 48,
      minZ: -48,
      maxZ: 48,
      speed: 14,
      reticleRadius: 1.35,
    },
    zones: [
      {
        id: 'story-overview',
        label: 'Overview',
        shortLabel: 'Overview',
        orbitTarget: {
          position: orbitFrom3DVista(0.48, 13.2, 0.8, -179.59, 0.03, 48.38),
          lookAt: [0.48, 13.2, 0.8],
          fov: 50,
        },
      },
      {
        id: 'story-left',
        label: 'Callout 01',
        shortLabel: 'Point 01',
        orbitTarget: {
          position: [-14, 12, -26],
          lookAt: [-9.116, 6.806, -0.537],
          fov: 46,
        },
      },
      {
        id: 'story-right',
        label: 'Callout 02',
        shortLabel: 'Point 02',
        orbitTarget: {
          position: [20, 16, -28],
          lookAt: [14.763, 11.07, -2.241],
          fov: 46,
        },
      },
    ],
    hotspots: [
      {
        id: 'circle-arrow-01',
        kind: 'anchor',
        label: 'PAIHO Brand Story',
        position: [-9.116, 6.806, -0.537],
        orbitTarget: {
          position: [-14, 12, -26],
          lookAt: [-9.116, 6.806, -0.537],
          fov: 46,
        },
        callout: {
          title: 'Point 01 · PAIHO Brand Story',
          subtitle: 'Precision Weaving & Technical Materials',
          code: 'STORY-01',
          imageUrl: import.meta.env.BASE_URL + '3dvista/media/res_F9465F88_EEAA_3E66_41D6_ECA7D2B2695F_0.webp',
          description:
            'Explore PAIHO precision webbing and sustainable yarn craftsmanship through interactive 3D hotspots. Click empty space to dismiss this card.',
          specs: [
            { label: 'Founded', value: '1979' },
            { label: 'Core Patents', value: '420+' },
            { label: 'Recycled Yarn', value: '68%' },
          ],
          linkLabel: 'Visit Official Website',
          linkUrl: 'https://www.paiho.com',
        },
      },
      {
        id: 'circle-arrow-02',
        kind: 'anchor',
        label: 'Circular Textile Innovation',
        position: [14.763, 11.07, -2.241],
        orbitTarget: {
          position: [20, 16, -28],
          lookAt: [14.763, 11.07, -2.241],
          fov: 46,
        },
        callout: {
          title: 'Point 02 · Circular Textile Innovation',
          subtitle: 'Circular Textile Architecture',
          code: 'STORY-02',
          imageUrl: import.meta.env.BASE_URL + '3dvista/media/res_F410A707_EEAA_4E52_41DF_7D79F5CD4FBD_0.webp',
          description:
            'Low-carbon dyeing and mono-material recyclable structures spanning activewear, automotive cabins, and wearable technology.',
          specs: [
            { label: 'Water Saved', value: '-74%' },
            { label: 'GRS Certified', value: '100%' },
            { label: 'Flex Endurance', value: '50,000 cycles' },
          ],
          linkLabel: 'View Sustainability Report',
          linkUrl: 'https://www.paiho.com',
        },
      },
    ],
  },

  SPORTSWEAR: {
    id: 'SPORTSWEAR',
    title: 'SPORTSWEAR',
    chineseTitle: 'gym31 Activewear 3D Showroom',
    mode: 'first-person-glb',
    sceneType: 'sportswear',
    glbChunks: [
      import.meta.env.BASE_URL + '3dvista/media/model_810267EA_8FC6_D2BA_41A2_69EE24EB6935/scene.part00.bin',
      import.meta.env.BASE_URL + '3dvista/media/model_810267EA_8FC6_D2BA_41A2_69EE24EB6935/scene.part01.bin',
      import.meta.env.BASE_URL + '3dvista/media/model_810267EA_8FC6_D2BA_41A2_69EE24EB6935/scene.part02.bin',
      import.meta.env.BASE_URL + '3dvista/media/model_810267EA_8FC6_D2BA_41A2_69EE24EB6935/scene.part03.bin',
      import.meta.env.BASE_URL + '3dvista/media/model_810267EA_8FC6_D2BA_41A2_69EE24EB6935/scene.part04.bin',
      import.meta.env.BASE_URL + '3dvista/media/model_810267EA_8FC6_D2BA_41A2_69EE24EB6935/scene.part05.bin',
      import.meta.env.BASE_URL + '3dvista/media/model_810267EA_8FC6_D2BA_41A2_69EE24EB6935/scene.part06.bin',
    ],
    glbTotalBytes: 55189364,
    envUrl:
      import.meta.env.BASE_URL + '3dvista/media/model_810267EA_8FC6_D2BA_41A2_69EE24EB6935/bg_CF7AF7C7_D4FE_3604_41EA_8D4AE10EDB4C.jpg',
    bgUrl:
      import.meta.env.BASE_URL + '3dvista/media/model_810267EA_8FC6_D2BA_41A2_69EE24EB6935/bg_CF7AF7C7_D4FE_3604_41EA_8D4AE10EDB4C.jpg',
    initialFpCamera: {
      x: 3.54,
      y: -15.04,
      z: 6.71,
      yaw: 55.84,
      pitch: 3.98,
      fov: 85,
      minX: 3.54,
      maxX: 13.05,
      minY: -15.78,
      maxY: -11.98,
      minZ: -4.7,
      maxZ: 7.58,
    },
    walkConfig: {
      floorY: -15.878,
      eyeY: -14.72,
      minX: 3.54,
      maxX: 13.05,
      minZ: -4.7,
      maxZ: 7.58,
      speed: 3.4,
      reticleRadius: 0.24,
    },
    floatingCard: {
      position: [12.245, -14.683, -0.49],
      imageUrl: import.meta.env.BASE_URL + '3dvista/media/res_3BCA81D9_198C_A52B_41AA_3533E96025E3_0.webp',
      label: 'Football Feature Card',
      linkUrl: 'https://www.paiho.com',
    },
    zones: [
      {
        id: 'overview',
        label: 'Overview',
        shortLabel: 'Overview',
        fpTarget: { x: 3.54, y: -15.04, z: 6.71, yaw: 55.84, pitch: 3.98, fov: 85 },
      },
      {
        id: 'mountaineering',
        label: 'Mountaineering',
        shortLabel: 'Hiking',
        fpTarget: {
          x: 7.81799,
          y: -14.64789,
          z: 0.25497,
          yaw: 2.14,
          pitch: -0.25,
          fov: 80,
        },
      },
      {
        id: 'football',
        label: 'Football',
        shortLabel: 'Football',
        fpTarget: {
          x: 8.75319,
          y: -14.61363,
          z: -1.3061,
          yaw: 89.78,
          pitch: 0.86,
          fov: 80,
        },
      },
      {
        id: 'yoga',
        label: 'Yoga',
        shortLabel: 'Yoga',
        fpTarget: {
          x: 5.6135,
          y: -14.70124,
          z: 4.7786,
          yaw: 90.59,
          pitch: 0.94,
          fov: 80,
        },
      },
      {
        id: 'trail',
        label: 'Trail',
        shortLabel: 'Trail',
        fpTarget: {
          x: 6.57173,
          y: -14.65719,
          z: 3.52338,
          yaw: -177.94,
          pitch: -0.69,
          fov: 80,
        },
      },
    ],
    hotspots: [
      // 4 Zone Waypoints (clockwise perimeter order matching zones: Hiking -> Football -> Yoga -> Trail)
      {
        id: 'wp-mountaineering',
        kind: 'waypoint',
        label: 'Hiking',
        zoneId: 'mountaineering',
        position: [8.065, -15.878, -2.753],
        fpTarget: {
          x: 7.81799,
          y: -14.64789,
          z: 0.25497,
          yaw: 2.14,
          pitch: -0.25,
          fov: 80,
        },
      },
      {
        id: 'wp-football',
        kind: 'waypoint',
        label: 'Football',
        zoneId: 'football',
        position: [11.527, -15.878, -1.242],
        fpTarget: {
          x: 8.75319,
          y: -14.61363,
          z: -1.3061,
          yaw: 89.78,
          pitch: 0.86,
          fov: 80,
        },
      },
      {
        id: 'wp-yoga',
        kind: 'waypoint',
        label: 'Yoga',
        zoneId: 'yoga',
        position: [8.405, -15.878, 4.819],
        fpTarget: {
          x: 5.6135,
          y: -14.70124,
          z: 4.7786,
          yaw: 90.59,
          pitch: 0.94,
          fov: 80,
        },
      },
      {
        id: 'wp-trail',
        kind: 'waypoint',
        label: 'Trail',
        zoneId: 'trail',
        position: [6.514, -15.878, 6.131],
        fpTarget: {
          x: 6.57173,
          y: -14.65719,
          z: 3.52338,
          yaw: -177.94,
          pitch: -0.69,
          fov: 80,
        },
      },
      // 5 Product Anchor Hotspots (clockwise order matching zones)
      {
        id: 'hiking-anchor-01',
        kind: 'anchor',
        label: 'Hiking · High-Tenacity Webbing',
        zoneId: 'mountaineering',
        position: [7.91, -14.941, -3.269],
        fpTarget: {
          x: 7.43937,
          y: -14.93021,
          z: -2.98738,
          yaw: 56.15,
          pitch: -4.05,
          fov: 65,
        },
        callout: {
          title: 'High-Tenacity Nylon Webbing & Boot Lace',
          subtitle: 'High-Tenacity Nylon Webbing & Cordura Lace',
          code: 'SW-MT-01',
          imageUrl: import.meta.env.BASE_URL + '3dvista/media/res_F9465F88_EEAA_3E66_41D6_ECA7D2B2695F_0.webp',
          description:
            'Multi-strand nylon 66 weave with hydrophobic UV protection engineered for expedition packs, climbing harnesses, and waterproof alpine boots.',
          specs: [
            { label: 'Breaking Load', value: '3,200 N' },
            { label: 'Abrasion', value: '120,000 cycles' },
            { label: 'Water Repel', value: 'Grade 4' },
          ],
          linkLabel: 'View Hiking Webbing Specs',
          linkUrl: 'https://www.paiho.com',
        },
      },
      {
        id: 'football-anchor-01',
        kind: 'anchor',
        label: 'Football · 3D Fly-Knit Upper',
        zoneId: 'football',
        position: [12.364, -14.332, -1.047],
        fpTarget: {
          x: 12.31296,
          y: -14.33617,
          z: -0.74042,
          yaw: 12.41,
          pitch: -10.46,
          fov: 65,
        },
        callout: {
          title: '3D Engineered Fly-Knit Upper & Lock Lace',
          subtitle: 'Engineered Fly-Knit Upper & Anti-Slip Lace',
          code: 'SW-FB-01',
          imageUrl: import.meta.env.BASE_URL + '3dvista/media/res_F9465F88_EEAA_3E66_41D6_ECA7D2B2695F_0.webp',
          description:
            'High-containment monofilament jacquard mesh paired with silicone-grip flat laces for responsive touch and arch lockdown on wet turf.',
          specs: [
            { label: 'Tensile', value: '480 N' },
            { label: 'Porosity', value: '38%' },
            { label: 'Weight', value: '185 g/m²' },
          ],
          linkLabel: 'View Football Specs',
          linkUrl: 'https://www.paiho.com',
        },
      },
      {
        id: 'yoga-anchor-01',
        kind: 'anchor',
        label: 'Yoga · 4-Way Stretch Elastic',
        zoneId: 'yoga',
        position: [8.761, -14.403, 4.829],
        fpTarget: {
          x: 8.49866,
          y: -14.37486,
          z: 4.82799,
          yaw: 90.55,
          pitch: -9.39,
          fov: 65,
        },
        callout: {
          title: '4-Way Stretch Jacquard Elastic & Bonding Tape',
          subtitle: '4-Way Stretch Jacquard Elastic & Bonding Tape',
          code: 'SW-YG-01',
          imageUrl: import.meta.env.BASE_URL + '3dvista/media/res_F9465F88_EEAA_3E66_41D6_ECA7D2B2695F_0.webp',
          description:
            'Ultra-fine nylon blended with high-recovery elastane and low-temp seamless bonding tape for pinch-free, breathable motion support.',
          specs: [
            { label: 'Recovery', value: '98.5%' },
            { label: 'Elongation', value: '220%' },
            { label: 'Skin Safety', value: 'OEKO-TEX 100' },
          ],
          linkLabel: 'Explore Yoga Fabrics',
          linkUrl: 'https://www.paiho.com',
        },
      },
      {
        id: 'trail-anchor-01',
        kind: 'anchor',
        label: 'Trail · Micro-Hook Gaiter Closure',
        zoneId: 'trail',
        position: [6.38, -14.476, 6.084],
        fpTarget: {
          x: 6.11574,
          y: -14.41599,
          z: 5.79771,
          yaw: 139.22,
          pitch: -6.85,
          fov: 65,
        },
        callout: {
          title: 'Quick-Release Micro-Hook & Debris Guard',
          subtitle: 'Micro-Hook Gaiter Closure & TPU Film',
          code: 'SW-TR-01',
          imageUrl: import.meta.env.BASE_URL + '3dvista/media/res_F9465F88_EEAA_3E66_41D6_ECA7D2B2695F_0.webp',
          description:
            'Ultra-thin molded hooks paired with stitchless TPU reinforcement block gravel and mud while enabling fast one-handed tension adjustment.',
          specs: [
            { label: 'Hook Height', value: '0.45 mm' },
            { label: 'Peel Strength', value: '1.8 N/cm' },
            { label: 'Cycle Life', value: '10,000+ cycles' },
          ],
          linkLabel: 'View Trail Fasteners',
          linkUrl: 'https://www.paiho.com',
        },
      },
      {
        id: 'trail-anchor-02',
        kind: 'anchor',
        label: 'Trail · 3D Spacer Mesh & Heel Loop',
        zoneId: 'trail',
        position: [6.659, -14.635, 6.458],
        fpTarget: {
          x: 7.23793,
          y: -14.52406,
          z: 6.17693,
          yaw: -108.72,
          pitch: -15.36,
          fov: 65,
        },
        callout: {
          title: '3D Spacer Mesh & Reflective Heel Loop',
          subtitle: '3D Spacer Mesh & Reflective Heel Webbing',
          code: 'SW-TR-02',
          imageUrl: import.meta.env.BASE_URL + '3dvista/media/res_F9465F88_EEAA_3E66_41D6_ECA7D2B2695F_0.webp',
          description:
            'Breathable 3D spacer knit rapidly vents heat and moisture, while high-visibility reflective yarn woven into the heel pull boosts night safety.',
          specs: [
            { label: 'Reflectivity', value: '450 cd/lx/m²' },
            { label: 'Airflow', value: '1,450 mm/s' },
            { label: 'Thickness', value: '3.2 mm' },
          ],
          linkLabel: 'Explore Trail Materials',
          linkUrl: 'https://www.paiho.com',
        },
      },
    ],
  },

  EVERYWHERE: {
    id: 'EVERYWHERE',
    title: 'WE ARE EVERYWHERE',
    chineseTitle: 'Global Applications & Sustainability Matrix',
    mode: 'orbit-procedural',
    sceneType: 'everywhere',
    initialOrbitCamera: {
      position: [0, 3.6, 11.2],
      lookAt: [0, 1.7, 0],
      fov: 48,
    },
    walkConfig: {
      floorY: 0,
      eyeY: 1.72,
      minX: -12,
      maxX: 12,
      minZ: -12,
      maxZ: 12,
      speed: 4.5,
      reticleRadius: 0.34,
    },
    zones: [
      {
        id: 'ew-center',
        label: 'Global Matrix',
        shortLabel: 'Matrix',
        orbitTarget: { position: [0, 3.6, 11.2], lookAt: [0, 1.7, 0], fov: 48 },
      },
      {
        id: 'ew-supply',
        label: 'Production Hubs',
        shortLabel: 'Production',
        orbitTarget: { position: [-6.2, 3.0, 6.2], lookAt: [-1.2, 1.8, 0], fov: 42 },
      },
    ],
    hotspots: [
      {
        id: 'ew-hotspot-01',
        kind: 'anchor',
        label: 'Global R&D · Taiwan & Asia Hubs',
        position: [-2.1, 2.5, 0.9],
        orbitTarget: { position: [-4.8, 2.8, 5.2], lookAt: [-1.8, 2.1, 0.5], fov: 42 },
        callout: {
          title: 'Global Manufacturing & R&D Network',
          subtitle: 'Taiwan, Vietnam, Indonesia & North America Hubs',
          code: 'PH-GLB-01',
          description:
            'Vertically integrated from yarn extrusion and weaving to dyeing and lamination, supporting rapid prototyping and mass production worldwide.',
          specs: [
            { label: 'Global Sites', value: '8 Hubs' },
            { label: 'Brand Partners', value: '300+' },
            { label: 'Annual Output', value: '1.2B m' },
          ],
          linkLabel: 'View Global Footprint',
          linkUrl: 'https://www.paiho.com',
        },
      },
      {
        id: 'ew-hotspot-02',
        kind: 'anchor',
        label: 'Daily Touchpoints',
        position: [2.2, 1.85, 1.1],
        orbitTarget: { position: [5.0, 2.6, 5.4], lookAt: [1.8, 1.8, 0.6], fov: 42 },
        callout: {
          title: 'Everywhere Functional Materials',
          subtitle: 'From Running Shoes to Smart Cabin Interiors',
          code: 'PH-GLB-02',
          description:
            'PAIHO technical materials power everyday apparel, wearables, mobility cabins, and protective gear with micro-engineered precision.',
          specs: [
            { label: 'Industries', value: '6 Sectors' },
            { label: 'SKU Library', value: '15,000+' },
            { label: 'Quality Cert', value: 'ISO 9001 / IATF' },
          ],
          linkLabel: 'Explore Application Map',
          linkUrl: 'https://www.paiho.com',
        },
      },
    ],
  },

  TRANSPORTATION: {
    id: 'TRANSPORTATION',
    title: 'TRANSPORTATION',
    chineseTitle: 'Mobility & Smart Cabin Zone',
    mode: 'orbit-procedural',
    sceneType: 'transportation',
    initialOrbitCamera: {
      position: [0, 3.0, 10.6],
      lookAt: [0, 1.5, 0],
      fov: 46,
    },
    walkConfig: {
      floorY: 0,
      eyeY: 1.72,
      minX: -12,
      maxX: 12,
      minZ: -12,
      maxZ: 12,
      speed: 4.5,
      reticleRadius: 0.34,
    },
    zones: [
      {
        id: 'tr-cabin',
        label: 'Cabin Rig',
        shortLabel: 'Cabin',
        orbitTarget: { position: [0, 3.0, 10.6], lookAt: [0, 1.5, 0], fov: 46 },
      },
      {
        id: 'tr-harness',
        label: 'Safety Webbing',
        shortLabel: 'Webbing',
        orbitTarget: { position: [4.8, 2.6, 5.4], lookAt: [1.2, 1.6, 0.2], fov: 40 },
      },
    ],
    hotspots: [
      {
        id: 'tr-anchor-02',
        kind: 'anchor',
        label: 'Acoustic & Seat 3D Mesh',
        position: [-1.45, 1.55, 0.9],
        orbitTarget: { position: [-4.4, 2.2, 4.8], lookAt: [-1.2, 1.4, 0.5], fov: 40 },
        callout: {
          title: 'EV Smart Cabin 3D Knit Trim Mesh',
          subtitle: 'Acoustic Transparency & Breathable Cushion',
          code: 'TR-MS-402',
          description:
            'Stain-resistant finish with acoustically transparent knit pores designed for door speaker grilles, ventilated seats, and lightweight pockets.',
          specs: [
            { label: 'Weight Saved', value: '-32%' },
            { label: 'Sound Loss', value: '< 0.4 dB' },
            { label: 'Colorfastness', value: 'Grade 4.5' },
          ],
          linkLabel: 'Download Trim Swatch Card',
          linkUrl: 'https://www.paiho.com',
        },
      },
      {
        id: 'tr-anchor-01',
        kind: 'anchor',
        label: 'Automotive Safety Webbing',
        position: [1.35, 1.9, 0.8],
        orbitTarget: { position: [4.2, 2.4, 4.6], lookAt: [1.1, 1.6, 0.4], fov: 40 },
        callout: {
          title: 'Flame-Retardant Automotive Webbing',
          subtitle: 'IATF 16949 Certified High-Load Webbing',
          code: 'TR-WB-901',
          description:
            'Low elongation, UV heat resistance, and FMVSS 302 flame retardancy for EV seatbelts, cargo nets, and battery module retention straps.',
          specs: [
            { label: 'Max Load', value: '26 kN' },
            { label: 'Temp Range', value: '-40°C ~ 125°C' },
            { label: 'Flame Std', value: 'FMVSS 302' },
          ],
          linkLabel: 'View Automotive Test Data',
          linkUrl: 'https://www.paiho.com',
        },
      },
    ],
  },

  ELECTRONICS: {
    id: 'ELECTRONICS',
    title: 'ELECTRONICS',
    chineseTitle: 'Consumer Electronics & Wearables',
    mode: 'orbit-procedural',
    sceneType: 'electronics',
    initialOrbitCamera: {
      position: [0, 2.8, 10.0],
      lookAt: [0, 1.5, 0],
      fov: 46,
    },
    walkConfig: {
      floorY: 0,
      eyeY: 1.72,
      minX: -12,
      maxX: 12,
      minZ: -12,
      maxZ: 12,
      speed: 4.5,
      reticleRadius: 0.34,
    },
    zones: [
      {
        id: 'el-overview',
        label: 'Overview',
        shortLabel: 'Overview',
        orbitTarget: { position: [0, 2.8, 10.0], lookAt: [0, 1.5, 0], fov: 46 },
      },
    ],
    hotspots: [
      {
        id: 'el-anchor-02',
        kind: 'anchor',
        label: 'Smart Strap & Acoustic Mesh',
        position: [-1.8, 1.4, 1.1],
        orbitTarget: { position: [-4.2, 2.1, 4.6], lookAt: [-1.5, 1.3, 0.6], fov: 40 },
        callout: {
          title: 'Braided Watch Loop & Acoustic Fabric',
          subtitle: 'Precision Braided Loop & Acoustic Fabric',
          code: 'EL-AC-205',
          description:
            'Water-repellent, anti-static fine yarn fabric engineered for distortion-free high-frequency audio transmission and refined tactile feel.',
          specs: [
            { label: 'Acoustic Pass', value: '98.7%' },
            { label: 'Oil Repel', value: 'Grade 5' },
            { label: 'Stretch Loss', value: '< 0.8%' },
          ],
          linkLabel: 'View Electronics Specs',
          linkUrl: 'https://www.paiho.com',
        },
      },
      {
        id: 'el-anchor-01',
        kind: 'anchor',
        label: 'Ergonomic VR Headstrap',
        position: [0.2, 2.3, 0.9],
        orbitTarget: { position: [3.6, 2.6, 4.5], lookAt: [0, 1.8, 0.2], fov: 40 },
        callout: {
          title: 'XR / VR Ergonomic Knit Headstrap',
          subtitle: '3D Knit Comfort Strap & Micro-Velcro',
          code: 'EL-VR-301',
          description:
            'Single-piece 3D cushioned knit strap with ultra-thin soft micro-hook closure for balanced weight distribution and millimeter adjustment.',
          specs: [
            { label: 'Load Spread', value: '+44%' },
            { label: 'Antibacterial', value: '99.2%' },
            { label: 'Cycle Life', value: '20,000 cycles' },
          ],
          linkLabel: 'Explore Wearable Textiles',
          linkUrl: 'https://www.paiho.com',
        },
      },
    ],
  },

  HYGIENE: {
    id: 'HYGIENE',
    title: 'HYGIENE & MEDICAL',
    chineseTitle: 'Medical Care & Hygiene Zone',
    mode: 'orbit-procedural',
    sceneType: 'hygiene',
    initialOrbitCamera: {
      position: [0, 3.0, 10.4],
      lookAt: [0, 1.55, 0],
      fov: 46,
    },
    walkConfig: {
      floorY: 0,
      eyeY: 1.72,
      minX: -12,
      maxX: 12,
      minZ: -12,
      maxZ: 12,
      speed: 4.5,
      reticleRadius: 0.34,
    },
    zones: [
      {
        id: 'hy-overview',
        label: 'Medical Lab',
        shortLabel: 'Medical',
        orbitTarget: { position: [0, 3.0, 10.4], lookAt: [0, 1.55, 0], fov: 46 },
      },
    ],
    hotspots: [
      {
        id: 'hy-anchor-01',
        kind: 'anchor',
        label: 'Medical Soft Hook Closure',
        position: [0.3, 2.15, 0.85],
        orbitTarget: { position: [3.8, 2.4, 4.4], lookAt: [0.2, 1.8, 0.3], fov: 40 },
        callout: {
          title: 'Biocompatible Soft Hook & Breathable Loop',
          subtitle: 'ISO 10993 Biocompatible Fastening System',
          code: 'HM-MD-110',
          description:
            'Skin-friendly rounded micro-hooks developed for orthopedic braces, spinal supports, and baby care—gentle on skin and surgical fabrics.',
          specs: [
            { label: 'Biocompat', value: 'ISO 10993' },
            { label: 'Shear Force', value: '92 N/cm²' },
            { label: 'MVTR', value: '6,800 g/m²/24h' },
          ],
          linkLabel: 'Download Medical Certifications',
          linkUrl: 'https://www.paiho.com',
        },
      },
    ],
  },

  CONSUMER: {
    id: 'CONSUMER',
    title: 'CONSUMER PRODUCT',
    chineseTitle: 'Lifestyle & Outdoor Gear Zone',
    mode: 'orbit-procedural',
    sceneType: 'consumer',
    initialOrbitCamera: {
      position: [0, 3.0, 10.2],
      lookAt: [0, 1.5, 0],
      fov: 46,
    },
    walkConfig: {
      floorY: 0,
      eyeY: 1.72,
      minX: -12,
      maxX: 12,
      minZ: -12,
      maxZ: 12,
      speed: 4.5,
      reticleRadius: 0.34,
    },
    zones: [
      {
        id: 'cs-overview',
        label: 'Lifestyle Rig',
        shortLabel: 'Overview',
        orbitTarget: { position: [0, 3.0, 10.2], lookAt: [0, 1.5, 0], fov: 46 },
      },
    ],
    hotspots: [
      {
        id: 'cs-anchor-01',
        kind: 'anchor',
        label: 'Modular Pack Webbing & Buckle',
        position: [0.45, 2.1, 0.8],
        orbitTarget: { position: [4.0, 2.5, 4.5], lookAt: [0.2, 1.7, 0.2], fov: 40 },
        callout: {
          title: 'Recycled Luggage Webbing & Modular Loops',
          subtitle: 'Recycled CORDURA Webbing & Quick Buckle',
          code: 'CP-BG-508',
          description:
            'Woven from 100% ocean-bound recycled nylon fishing nets and paired with anodized aluminum quick-release buckles for rugged everyday packs.',
          specs: [
            { label: 'Load Rating', value: '2,400 N' },
            { label: 'Recycled Yarn', value: '100%' },
            { label: 'Salt Spray', value: '72 hrs' },
          ],
          linkLabel: 'Browse Consumer Webbing',
          linkUrl: 'https://www.paiho.com',
        },
      },
    ],
  },
};
