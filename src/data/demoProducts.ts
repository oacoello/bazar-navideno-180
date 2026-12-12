import { Product } from '../types';

export const DEMO_PRODUCTS: Product[] = [
  {
    id: 'BN-001',
    name: 'Suéter tejido crema de invierno',
    price: 680,
    category: 'Ropa',
    description:
      'Suéter de punto grueso en tono crema cálido, talla M. Ideal para las noches frescas de diciembre. Pieza única en excelente estado.',
    photos: [
      'https://images.unsplash.com/photo-1576566588028-4147f3842f27?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1434389677669-e08b4cac3105?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?auto=format&fit=crop&w=900&q=80',
    ],
    status: 'Disponible',
  },
  {
    id: 'BN-002',
    name: 'Set de tazas artesanales navideñas',
    price: 420,
    category: 'Hogar',
    description:
      'Par de tazas de cerámica esmaltada hechas a mano con acabado mate. Perfectas para chocolate caliente o café de temporada.',
    photos: [
      'https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1577937927133-66ef06acdf18?auto=format&fit=crop&w=900&q=80',
    ],
    status: 'Disponible',
  },
  {
    id: 'BN-003',
    name: 'Vela aromática de pino y canela',
    price: 350,
    category: 'Decoración',
    description:
      'Vela de cera de soya vertida a mano en frasco de vidrio reutilizable. Aroma suave a bosque de pino, naranja y canela.',
    photos: [
      'https://images.unsplash.com/photo-1602874801007-bd458bb1b8b6?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1603006905003-be475563bc59?auto=format&fit=crop&w=900&q=80',
    ],
    status: 'Disponible',
  },
  {
    id: 'BN-004',
    name: 'Bolso estructurado azul medianoche',
    price: 950,
    category: 'Accesorios',
    description:
      'Bolso minimalista con correa ajustable y herrajes dorados. Amplio espacio interior para uso diario o eventos navideños.',
    photos: [
      'https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1590874103328-eac38a683ce7?auto=format&fit=crop&w=900&q=80',
    ],
    status: 'Disponible',
  },
  {
    id: 'BN-005',
    name: 'Corona minimalista de eucalipto',
    price: 540,
    category: 'Decoración',
    description:
      'Corona decorativa para puerta o pared elaborada con eucalipto preservado y lazo de lino natural. No requiere mantenimiento.',
    photos: [
      'https://images.unsplash.com/photo-1512389142860-9c449e58a543?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1543589077-47d81606c1bf?auto=format&fit=crop&w=900&q=80',
    ],
    status: 'Disponible',
  },
  {
    id: 'BN-006',
    name: 'Reloj clásico correa de cuero café',
    price: 1250,
    category: 'Accesorios',
    description:
      'Reloj analógico de carátula limpia con correa de piel genuina. Batería nueva instalada. Incluye cajita de regalo.',
    photos: [
      'https://images.unsplash.com/photo-1524592094714-0f0654e20314?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1522312346375-d1a52e2b99b3?auto=format&fit=crop&w=900&q=80',
    ],
    status: 'Disponible',
  },
  {
    id: 'BN-007',
    name: 'Bufanda de lana cuadros escoceses',
    price: 390,
    category: 'Ropa',
    description:
      'Bufanda suave y abrigadora con flecos terminados a mano. Combinación clásica en tonos cálidos para regalo.',
    photos: [
      'https://images.unsplash.com/photo-1520903920243-00d872a2d1c9?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1601924994987-69e26d50dc26?auto=format&fit=crop&w=900&q=80',
    ],
    status: 'Disponible',
  },
  {
    id: 'BN-008',
    name: 'Juego de adornos dorados (set x6)',
    price: 310,
    category: 'Decoración',
    description:
      'Seis esferas y estrellas en acabado dorado cepillado para árbol de Navidad. Ejemplo de pieza ya vendida.',
    photos: [
      'https://images.unsplash.com/photo-1544273677-c433136021d4?auto=format&fit=crop&w=900&q=80',
    ],
    status: 'Agotado',
  },
];
