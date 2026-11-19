import { DatabaseSync } from 'node:sqlite';
import path from 'path';
import fs from 'fs';
import { hashPassword } from './auth.ts';

const OFFICIAL_ADMIN_EMAIL = 'admin@orocasa.com.br';
const OFFICIAL_ADMIN_INITIAL_PASSWORD = process.env.ADMIN_INITIAL_PASSWORD?.trim() || 'OroCasa#@$123';

export type DbProfessionalType = 'architect' | 'seller';
export type DbSystemRole = 'user' | 'admin';
export type DbLibraryVisibility = 'public' | 'private';

export interface DbAvatarPosition {
  x: number;
  y: number;
  scale: number;
}

export interface DbUserRow {
  id: string;
  name: string;
  email: string;
  photo_url: string | null;
  photo_position?: string | null;
  phone: string | null;
  professional_type: DbProfessionalType;
  role: DbSystemRole;
  company: string | null;
  caurcau: string | null;
  city: string | null;
  state: string | null;
  status: 'active' | 'pending_approval' | 'blocked';
  password_hash?: string | null;
  created_at: string;
}

export interface DbLibraryRow {
  id: string;
  user_id: string;
  name: string;
  description: string;
  cover_image: string;
  owner_photo_url?: string | null;
  owner_photo_position?: string | null;
  visibility: DbLibraryVisibility;
  created_at: string;
  updated_at: string;
}

export interface DbLibraryProductRow {
  id: string;
  library_id: string;
  product_id: string;
  position: number;
  added_at: string;
}

export interface DbProductRow {
  id: string;
  code: string;
  name: string;
  category: string;
  manufacturer_id: string;
  designer: string | null;
  short_description: string;
  full_description: string;
  dimensions_json: string;
  materials_json: string;
  finishes_json: string;
  images_json: string;
  price: number;
  sketchup_file_name: string | null;
  sketchup_file_size: string | null;
  sketchup_url: string | null;
  model_3d_url: string | null;
  model_3d_format: string | null;
  model_3d_preview: string | null;
  model_3d_status: string | null;
  environment: string;
  style: string;
  in_stock: number;
  lead_time_weeks: number;
  featured: number;
  published: number;
  created_at: string;
}

let dbInstance: DatabaseSync | null = null;

export function getDb(storageDir: string): DatabaseSync {
  if (dbInstance) return dbInstance;

  if (!fs.existsSync(storageDir)) {
    fs.mkdirSync(storageDir, { recursive: true });
  }

  const dbPath = path.join(storageDir, 'orocasa.db');
  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec('PRAGMA journal_mode = WAL;');

  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      photo_url TEXT,
      photo_position TEXT,
      phone TEXT,
      professional_type TEXT NOT NULL CHECK(professional_type IN ('architect', 'seller')),
      role TEXT NOT NULL DEFAULT 'user' CHECK(role IN ('user', 'admin')),
      company TEXT,
      caurcau TEXT,
      city TEXT,
      state TEXT,
      status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active', 'pending_approval', 'blocked')),
      password_hash TEXT,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
    CREATE INDEX IF NOT EXISTS idx_users_professional_type ON users(professional_type);

    CREATE TABLE IF NOT EXISTS password_reset_tokens (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      token_hash TEXT NOT NULL UNIQUE,
      code_hash TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      used_at TEXT,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_password_reset_user ON password_reset_tokens(user_id);
    CREATE INDEX IF NOT EXISTS idx_password_reset_token_hash ON password_reset_tokens(token_hash);

    CREATE TABLE IF NOT EXISTS products (
      id TEXT PRIMARY KEY,
      code TEXT NOT NULL,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      manufacturer_id TEXT NOT NULL,
      designer TEXT,
      short_description TEXT NOT NULL,
      full_description TEXT NOT NULL,
      dimensions_json TEXT NOT NULL,
      materials_json TEXT NOT NULL,
      finishes_json TEXT NOT NULL,
      images_json TEXT NOT NULL,
      price REAL NOT NULL,
      sketchup_file_name TEXT,
      sketchup_file_size TEXT,
      sketchup_url TEXT,
      model_3d_url TEXT,
      model_3d_format TEXT,
      model_3d_preview TEXT,
      model_3d_status TEXT,
      environment TEXT NOT NULL DEFAULT 'living',
      style TEXT NOT NULL DEFAULT 'contemporary',
      in_stock INTEGER NOT NULL DEFAULT 1,
      lead_time_weeks INTEGER NOT NULL DEFAULT 4,
      featured INTEGER NOT NULL DEFAULT 0,
      published INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_products_category ON products(category);
    CREATE INDEX IF NOT EXISTS idx_products_published ON products(published);

    CREATE TABLE IF NOT EXISTS libraries (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      cover_image TEXT NOT NULL,
      owner_photo_url TEXT,
      owner_photo_position TEXT,
      visibility TEXT NOT NULL DEFAULT 'private' CHECK(visibility IN ('public', 'private')),
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_libraries_user_id ON libraries(user_id);
    CREATE INDEX IF NOT EXISTS idx_libraries_visibility ON libraries(visibility);
    CREATE INDEX IF NOT EXISTS idx_libraries_updated_at ON libraries(updated_at);

    CREATE TABLE IF NOT EXISTS library_products (
      id TEXT PRIMARY KEY,
      library_id TEXT NOT NULL REFERENCES libraries(id) ON DELETE CASCADE,
      product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
      position INTEGER NOT NULL DEFAULT 0,
      added_at TEXT NOT NULL,
      UNIQUE(library_id, product_id)
    );

    CREATE INDEX IF NOT EXISTS idx_library_products_library_id ON library_products(library_id, position);
    CREATE INDEX IF NOT EXISTS idx_library_products_product_id ON library_products(product_id);
  `);

  const userCols = db.prepare('PRAGMA table_info(users)').all() as Array<{ name: string }>;
  if (!userCols.some((c) => c.name === 'password_hash')) {
    db.exec('ALTER TABLE users ADD COLUMN password_hash TEXT;');
  }
  if (!userCols.some((c) => c.name === 'photo_position')) {
    db.exec('ALTER TABLE users ADD COLUMN photo_position TEXT;');
  }

  const libCols = db.prepare('PRAGMA table_info(libraries)').all() as Array<{ name: string }>;
  if (!libCols.some((c) => c.name === 'owner_photo_url')) {
    db.exec('ALTER TABLE libraries ADD COLUMN owner_photo_url TEXT;');
  }
  if (!libCols.some((c) => c.name === 'owner_photo_position')) {
    db.exec('ALTER TABLE libraries ADD COLUMN owner_photo_position TEXT;');
  }

  seedInitialData(db);
  ensureProductionAdmin(db);
  dbInstance = db;
  return db;
}

function ensureProductionAdmin(db: DatabaseSync): void {
  // Enforce single exclusive admin: demote any other account that previously held admin privileges
  db.prepare("UPDATE users SET role = 'user' WHERE role = 'admin' AND LOWER(email) != LOWER(?)").run(
    OFFICIAL_ADMIN_EMAIL
  );

  const existingAdmin = db
    .prepare('SELECT * FROM users WHERE LOWER(email) = LOWER(?)')
    .get(OFFICIAL_ADMIN_EMAIL) as DbUserRow | undefined;

  if (!existingAdmin) {
    const now = new Date().toISOString();
    db.prepare(`
      INSERT INTO users (
        id, name, email, photo_url, phone, professional_type, role, company, caurcau, city, state, status, password_hash, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, 'admin', ?, ?, ?, ?, 'active', ?, ?)
    `).run(
      'usr-admin-official',
      'Administrador ORO CASA',
      OFFICIAL_ADMIN_EMAIL,
      null,
      '(65) 99911-6685',
      'seller',
      'ORO CASA',
      null,
      'Cuiabá',
      'MT',
      hashPassword(OFFICIAL_ADMIN_INITIAL_PASSWORD),
      now
    );
  } else {
    const passwordHash = existingAdmin.password_hash || hashPassword(OFFICIAL_ADMIN_INITIAL_PASSWORD);
    db.prepare(
      "UPDATE users SET role = 'admin', status = 'active', password_hash = ? WHERE id = ?"
    ).run(passwordHash, existingAdmin.id);
  }
}

function seedInitialData(db: DatabaseSync): void {
  const userCountRow = db.prepare('SELECT COUNT(*) as count FROM users').get() as { count: number };
  if (userCountRow.count === 0) {
    const insertUser = db.prepare(`
      INSERT INTO users (id, name, email, photo_url, phone, professional_type, role, company, caurcau, city, state, status, password_hash, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    insertUser.run(
      'usr-admin-official',
      'Administrador ORO CASA',
      OFFICIAL_ADMIN_EMAIL,
      null,
      '(65) 99911-6685',
      'seller',
      'admin',
      'ORO CASA',
      null,
      'Cuiabá',
      'MT',
      'active',
      hashPassword(OFFICIAL_ADMIN_INITIAL_PASSWORD),
      '2026-01-01T08:00:00Z'
    );
    insertUser.run(
      'usr-arq-01',
      'Camila Drummond',
      'camila@drummondarq.com.br',
      null,
      '+55 11 98877-6655',
      'architect',
      'user',
      'Camila Drummond Arquitetura',
      'CAU A142980-4',
      'São Paulo',
      'SP',
      'active',
      null,
      '2026-01-05T10:00:00Z'
    );
    insertUser.run(
      'usr-arq-02',
      'Guilherme Sampaio',
      'guilherme@vertice.arq.br',
      null,
      '+55 11 97711-2233',
      'architect',
      'user',
      'Studio Vértice Arquitetos',
      'CAU A89751-2',
      'São Paulo',
      'SP',
      'active',
      null,
      '2026-01-12T11:20:00Z'
    );
    insertUser.run(
      'usr-sales-01',
      'Lucas Santoro',
      'lucas.santoro@orocasa.com.br',
      null,
      '(65) 99911-6685',
      'seller',
      'user',
      'ORO casa Showroom Cuiabá',
      null,
      'Cuiabá',
      'MT',
      'active',
      null,
      '2026-01-02T09:00:00Z'
    );
  }

  const productCountRow = db.prepare('SELECT COUNT(*) as count FROM products').get() as { count: number };
  if (productCountRow.count === 0) {
    const seedProducts = [
      {
        id: 'prod-sofa-verona',
        code: 'ORO-SOF-001',
        name: 'Sofá Verona',
        category: 'sofas-poltronas',
        manufacturerId: 'mfg-bassano',
        designer: 'Atelier Oro & Bassano',
        shortDescription: 'Sofá modular de linhas orgânicas estofado em bouclé e linho cru natural.',
        fullDescription: 'O Sofá Verona é uma celebração da forma escultural fluida. Desenvolvido para áreas sociais amplas e integradas, sua silhueta curvilínea favorece o diálogo e proporciona uma sensação de acolhimento sem peso visual.',
        dimensions: { widthCm: 340, heightCm: 76, depthCm: 160, seatHeightCm: 42 },
        materials: ['Madeira Maciça de Eucalipto Tratado', 'Molas Ensacadas', 'Bouclé Italiano Cru', 'Plumas Naturais'],
        finishes: ['Bouclé Cru Natural', 'Linho Rústico Areia', 'Veludo Seda Grafite'],
        images: ['/src/assets/images/oro_sofa_verona_1794251819128.jpg', '/src/assets/images/oro_hero_living_1794251818175.jpg'],
        price: 36800,
        sketchUpFileName: 'ORO_Sofa_Verona_2026.skp',
        sketchUpFileSize: '14.2 MB',
        sketchUpUrl: '#download-skp-verona',
        model_3d_url: '/models/sheen_chair.glb',
        model_3d_format: 'glb',
        model_3d_preview: '/src/assets/images/oro_sofa_verona_1794251819128.jpg',
        model_3d_status: 'ready',
        environment: 'living',
        style: 'organic',
        inStock: true,
        leadTimeWeeks: 4,
        featured: true,
        published: true,
        createdAt: '2026-01-10T10:00:00Z',
      },
      {
        id: 'prod-poltrona-milano',
        code: 'ORO-POL-002',
        name: 'Poltrona Milano',
        category: 'sofas-poltronas',
        manufacturerId: 'mfg-bassano',
        designer: 'Marco Vianna',
        shortDescription: 'Poltrona lounge em couro soleta conhaque com estrutura fluida em nogueira maciça.',
        fullDescription: 'Inspirada nos mestres do modernismo italiano dos anos 50, a Poltrona Milano equilibra a precisão do trabalho em marcenaria sólida e a nobreza do couro atanado com pespontos manuais.',
        dimensions: { widthCm: 84, heightCm: 78, depthCm: 92, seatHeightCm: 39 },
        materials: ['Nogueira Americana Maciça', 'Couro Soleta 3.5mm Curtimento Vegetal', 'Ferragens em Latão Maciço Escovado'],
        finishes: ['Nogueira Natural + Couro Conhaque', 'Nogueira Ébano + Couro Preto', 'Freijó + Couro Pinhão'],
        images: ['/src/assets/images/oro_armchair_milano_1794251819210.jpg', '/src/assets/images/oro_hero_living_1794251818175.jpg'],
        price: 18400,
        sketchUpFileName: 'ORO_Poltrona_Milano_2026.skp',
        sketchUpFileSize: '8.7 MB',
        sketchUpUrl: '#download-skp-milano',
        model_3d_url: 'procedural-milano',
        model_3d_format: 'procedural',
        model_3d_preview: '/src/assets/images/oro_armchair_milano_1794251819210.jpg',
        model_3d_status: 'ready',
        environment: 'living',
        style: 'contemporary',
        inStock: true,
        leadTimeWeeks: 5,
        featured: true,
        published: true,
        createdAt: '2026-01-12T14:30:00Z',
      },
      {
        id: 'prod-mesa-firenze',
        code: 'ORO-MES-003',
        name: 'Mesa de Jantar Firenze',
        category: 'mesas-cadeiras',
        manufacturerId: 'mfg-bertolucci',
        designer: 'Studio Bertolucci',
        shortDescription: 'Mesa monobloco com tampo circular e base estriada em mármore Calacatta Vagli.',
        fullDescription: 'Uma presença monumental que ancora o ambiente de jantar com calma e prestígio. A base colunar canelada é esculpida a partir de um bloco único de mármore italiano.',
        dimensions: { widthCm: 200, heightCm: 75, depthCm: 200 },
        materials: ['Mármore Calacatta Vagli Italiano', 'Alma Interna em Aço Carbono Estrutural'],
        finishes: ['Mármore Calacatta Vagli (Branco com veios dourados)', 'Mármore Nero Marquina', 'Travertino Romano Navona'],
        images: ['/src/assets/images/oro_dining_firenze_1794251819710.jpg', '/src/assets/images/oro_sofa_verona_1794251819128.jpg'],
        price: 64500,
        sketchUpFileName: 'ORO_Mesa_Firenze_200.skp',
        sketchUpFileSize: '18.4 MB',
        sketchUpUrl: '#download-skp-firenze',
        model_3d_url: 'procedural-firenze',
        model_3d_format: 'procedural',
        model_3d_preview: '/src/assets/images/oro_dining_firenze_1794251819710.jpg',
        model_3d_status: 'ready',
        environment: 'dining',
        style: 'minimalist',
        inStock: false,
        leadTimeWeeks: 8,
        featured: true,
        published: true,
        createdAt: '2026-01-15T09:15:00Z',
      },
      {
        id: 'prod-aparador-siena',
        code: 'ORO-APA-004',
        name: 'Aparador Siena',
        category: 'aparadores-complementos',
        manufacturerId: 'mfg-modena',
        designer: 'Elena Rossi',
        shortDescription: 'Aparador baixo com portas ripadas em carvalho e tampo em mármore Calacatta.',
        fullDescription: 'O Aparador Siena propõe uma volumetria pura com ritmo vertical rigoroso e tampo em mármore ultrafino com detalhe em latão acetinado.',
        dimensions: { widthCm: 240, heightCm: 72, depthCm: 50 },
        materials: ['Carvalho Europeu Enegrecido', 'Mármore Calacatta', 'Puxador e Detalhe em Latão Banhado'],
        finishes: ['Carvalho Enegrecido + Calacatta', 'Nogueira Natural + Travertino', 'Laca Fosca Areia + Mármore Gris'],
        images: ['/src/assets/images/oro_sideboard_siena_1794251819525.jpg', '/src/assets/images/oro_dining_firenze_1794251819710.jpg'],
        price: 29800,
        sketchUpFileName: 'ORO_Aparador_Siena_240.skp',
        sketchUpFileSize: '11.1 MB',
        sketchUpUrl: '#download-skp-siena',
        model_3d_url: 'procedural-siena',
        model_3d_format: 'procedural',
        model_3d_preview: '/src/assets/images/oro_sideboard_siena_1794251819525.jpg',
        model_3d_status: 'ready',
        environment: 'dining',
        style: 'contemporary',
        inStock: true,
        leadTimeWeeks: 4,
        featured: true,
        published: true,
        createdAt: '2026-01-18T16:00:00Z',
      },
      {
        id: 'prod-cadeira-toscana',
        code: 'ORO-CAD-005',
        name: 'Cadeira Toscana',
        category: 'mesas-cadeiras',
        manufacturerId: 'mfg-modena',
        designer: 'Atelier Oro',
        shortDescription: 'Cadeira ergonômica em nogueira maciça com espaldar envolvente e linho bouclé.',
        fullDescription: 'Criada para acompanhar longas refeições com extremo conforto e leveza espacial.',
        dimensions: { widthCm: 56, heightCm: 81, depthCm: 58, seatHeightCm: 47 },
        materials: ['Nogueira Maciça', 'Linho Belga Cru', 'Espuma D33 Soft'],
        finishes: ['Nogueira Natural + Linho Areia', 'Nogueira Ébano + Bouclé Off-White', 'Freijó + Couro Fendi'],
        images: ['/src/assets/images/oro_dining_firenze_1794251819710.jpg', '/src/assets/images/oro_armchair_milano_1794251819210.jpg'],
        price: 5200,
        sketchUpFileName: 'ORO_Cadeira_Toscana.skp',
        sketchUpFileSize: '6.2 MB',
        sketchUpUrl: '#download-skp-toscana',
        model_3d_url: null,
        model_3d_format: null,
        model_3d_preview: null,
        model_3d_status: null,
        environment: 'dining',
        style: 'classic-modern',
        inStock: true,
        leadTimeWeeks: 3,
        featured: false,
        published: true,
        createdAt: '2026-01-20T11:00:00Z',
      },
      {
        id: 'prod-mesa-capri',
        code: 'ORO-CEN-006',
        name: 'Mesa de Centro Capri',
        category: 'aparadores-complementos',
        manufacturerId: 'mfg-bertolucci',
        designer: 'Studio Bertolucci',
        shortDescription: 'Mesa de centro orgânica com corte monolítico em travertino bruto com borda rústica.',
        fullDescription: 'Uma escultura para o centro do estar com bordas orgânicas preservadas da rocha matriz de travertino.',
        dimensions: { widthCm: 150, heightCm: 32, depthCm: 110 },
        materials: ['Travertino Romano Bruto Maciço'],
        finishes: ['Travertino Navona Acetinado', 'Mármore Nero Fossil', 'Granito Exótico Michelangelo'],
        images: ['/src/assets/images/oro_hero_living_1794251818175.jpg', '/src/assets/images/oro_sofa_verona_1794251819128.jpg'],
        price: 24600,
        sketchUpFileName: 'ORO_MesaCentro_Capri.skp',
        sketchUpFileSize: '9.8 MB',
        sketchUpUrl: '#download-skp-capri',
        model_3d_url: null,
        model_3d_format: null,
        model_3d_preview: null,
        model_3d_status: null,
        environment: 'living',
        style: 'organic',
        inStock: true,
        leadTimeWeeks: 5,
        featured: false,
        published: true,
        createdAt: '2026-01-22T13:40:00Z',
      },
      {
        id: 'prod-poltrona-bellagio',
        code: 'ORO-POL-007',
        name: 'Poltrona Giratória Bellagio',
        category: 'sofas-poltronas',
        manufacturerId: 'mfg-bassano',
        designer: 'Carlo Colombo Studio',
        shortDescription: 'Poltrona giratória casulo com base oculta em bronze e revestimento em shearling e lã.',
        fullDescription: 'Um refúgio de leitura intimista com mecanismo giratório 360 graus e retorno suave.',
        dimensions: { widthCm: 90, heightCm: 84, depthCm: 88, seatHeightCm: 41 },
        materials: ['Lã Natural Tufada', 'Couro Flor Integral', 'Base Giratória em Aço com Amortecimento'],
        finishes: ['Lã Off-White + Couro Argila', 'Bouclé Cinza Claro + Couro Tabaco'],
        images: ['/src/assets/images/oro_armchair_milano_1794251819210.jpg', '/src/assets/images/oro_sofa_verona_1794251819128.jpg'],
        price: 22800,
        sketchUpFileName: 'ORO_Poltrona_Bellagio.skp',
        sketchUpFileSize: '8.4 MB',
        sketchUpUrl: '#download-skp-bellagio',
        model_3d_url: null,
        model_3d_format: null,
        model_3d_preview: null,
        model_3d_status: null,
        environment: 'living',
        style: 'contemporary',
        inStock: false,
        leadTimeWeeks: 6,
        featured: false,
        published: true,
        createdAt: '2026-01-25T15:20:00Z',
      },
      {
        id: 'prod-banco-ravello',
        code: 'ORO-BAN-008',
        name: 'Banco Ravello',
        category: 'aparadores-complementos',
        manufacturerId: 'mfg-modena',
        designer: 'Atelier Oro',
        shortDescription: 'Banco escultural em nogueira maciça com almofada solta presa por tiras de couro.',
        fullDescription: 'Versátil e atemporal, funciona como pé de cama, apoio em halls de entrada ou assento complementar.',
        dimensions: { widthCm: 180, heightCm: 44, depthCm: 48 },
        materials: ['Nogueira Maciça', 'Almofada em Linho Italiano', 'Tiras de Couro Soleta'],
        finishes: ['Nogueira Natural + Linho Crú', 'Nogueira Enegrecida + Couro Preto'],
        images: ['/src/assets/images/oro_sideboard_siena_1794251819525.jpg', '/src/assets/images/oro_hero_living_1794251818175.jpg'],
        price: 11500,
        sketchUpFileName: 'ORO_Banco_Ravello.skp',
        sketchUpFileSize: '5.6 MB',
        sketchUpUrl: '#download-skp-ravello',
        model_3d_url: null,
        model_3d_format: null,
        model_3d_preview: null,
        model_3d_status: null,
        environment: 'living',
        style: 'minimalist',
        inStock: true,
        leadTimeWeeks: 3,
        featured: false,
        published: true,
        createdAt: '2026-01-28T10:00:00Z',
      },
      {
        id: 'prod-chaise-portofino',
        code: 'ORO-EXT-009',
        name: 'Chaise Longue Portofino',
        category: 'mobiliario-externo',
        manufacturerId: 'mfg-bassano',
        designer: 'Gianni Bertoni',
        shortDescription: 'Chaise externa com trama manual em corda náutica e almofadas impermeáveis Sunbrella.',
        fullDescription: 'Desenhada para resistir ao sol pleno e à maresia mantendo o conforto de living.',
        dimensions: { widthCm: 92, heightCm: 75, depthCm: 195, seatHeightCm: 38 },
        materials: ['Alumínio Naval Termolacado', 'Corda Náutica com Proteção UV', 'Tecido Sunbrella Hidrorrepelente'],
        finishes: ['Areia Fendi + Corda Taupe', 'Preto Fosco + Corda Grafite', 'Terracota + Corda Palha'],
        images: ['/src/assets/images/oro_armchair_milano_1794251819210.jpg', '/src/assets/images/oro_hero_living_1794251818175.jpg'],
        price: 21200,
        sketchUpFileName: 'ORO_Chaise_Portofino.skp',
        sketchUpFileSize: '10.5 MB',
        sketchUpUrl: '#download-skp-portofino',
        model_3d_url: null,
        model_3d_format: null,
        model_3d_preview: null,
        model_3d_status: null,
        environment: 'outdoor',
        style: 'contemporary',
        inStock: true,
        leadTimeWeeks: 4,
        featured: false,
        published: true,
        createdAt: '2026-02-01T08:30:00Z',
      },
      {
        id: 'prod-mesa-lateral-como',
        code: 'ORO-LAT-010',
        name: 'Mesa Lateral Como',
        category: 'aparadores-complementos',
        manufacturerId: 'mfg-bertolucci',
        designer: 'Studio Bertolucci',
        shortDescription: 'Mesa lateral duo-material com fuste cônico em mármore e bandeja superior em latão torneado.',
        fullDescription: 'Equilíbrio sutil entre a solidez mineral e o brilho discreto do metal usinado.',
        dimensions: { widthCm: 48, heightCm: 56, depthCm: 48 },
        materials: ['Base em Mármore Verde Guatemala', 'Haste e Bandeja em Latão Torneado Acetinado'],
        finishes: ['Verde Guatemala + Latão', 'Nero Marquina + Bronze', 'Calacatta + Ouro Velho'],
        images: ['/src/assets/images/oro_hero_living_1794251818175.jpg', '/src/assets/images/oro_sideboard_siena_1794251819525.jpg'],
        price: 8900,
        sketchUpFileName: 'ORO_MesaLateral_Como.skp',
        sketchUpFileSize: '4.8 MB',
        sketchUpUrl: '#download-skp-como',
        model_3d_url: null,
        model_3d_format: null,
        model_3d_preview: null,
        model_3d_status: null,
        environment: 'living',
        style: 'minimalist',
        inStock: true,
        leadTimeWeeks: 2,
        featured: false,
        published: true,
        createdAt: '2026-02-03T17:15:00Z',
      },
      {
        id: 'prod-buffet-torino',
        code: 'ORO-BUF-011',
        name: 'Buffet Torino',
        category: 'aparadores-complementos',
        manufacturerId: 'mfg-modena',
        designer: 'Elena Rossi',
        shortDescription: 'Buffet para sala de jantar com quatro portas em lâmina natural de pau-ferro e pés metálicos.',
        fullDescription: 'Textura gráfica da madeira pau-ferro em paginação espelhada com corrediças invisíveis.',
        dimensions: { widthCm: 220, heightCm: 78, depthCm: 52 },
        materials: ['Lâmina Natural de Pau-Ferro', 'Pés em Aço Carbono com Banho Titânio', 'Gavetas em Cedro'],
        finishes: ['Pau-Ferro Natural Alto Brilho', 'Freijó Natural Mate', 'Nogueira Lavada'],
        images: ['/src/assets/images/oro_sideboard_siena_1794251819525.jpg', '/src/assets/images/oro_dining_firenze_1794251819710.jpg'],
        price: 33400,
        sketchUpFileName: 'ORO_Buffet_Torino.skp',
        sketchUpFileSize: '12.3 MB',
        sketchUpUrl: '#download-skp-torino',
        model_3d_url: null,
        model_3d_format: null,
        model_3d_preview: null,
        model_3d_status: null,
        environment: 'dining',
        style: 'contemporary',
        inStock: false,
        leadTimeWeeks: 6,
        featured: false,
        published: true,
        createdAt: '2026-02-05T12:00:00Z',
      },
      {
        id: 'prod-poltrona-tulum',
        code: 'ORO-EXT-012',
        name: 'Poltrona Tulum Outdoor',
        category: 'mobiliario-externo',
        manufacturerId: 'mfg-bassano',
        designer: 'Atelier Oro Outdoor',
        shortDescription: 'Poltrona externa em madeira teca certificada com encosto trançado em fibra sintética.',
        fullDescription: 'O aconchego do design de interiores transportado para varandas, decks e gazebos.',
        dimensions: { widthCm: 86, heightCm: 76, depthCm: 88, seatHeightCm: 40 },
        materials: ['Madeira Teca de Manejo Sustentável', 'Trama Sintética Termofixada', 'Almofadas com Drenagem Rápida'],
        finishes: ['Teca Natural + Trama Areia', 'Teca Enegrecida + Trama Carvão'],
        images: ['/src/assets/images/oro_armchair_milano_1794251819210.jpg', '/src/assets/images/oro_sofa_verona_1794251819128.jpg'],
        price: 15600,
        sketchUpFileName: 'ORO_Poltrona_Tulum.skp',
        sketchUpFileSize: '7.9 MB',
        sketchUpUrl: '#download-skp-tulum',
        model_3d_url: null,
        model_3d_format: null,
        model_3d_preview: null,
        model_3d_status: null,
        environment: 'outdoor',
        style: 'organic',
        inStock: true,
        leadTimeWeeks: 4,
        featured: false,
        published: true,
        createdAt: '2026-02-08T14:10:00Z',
      },
    ];

    const insertProd = db.prepare(`
      INSERT INTO products (
        id, code, name, category, manufacturer_id, designer, short_description, full_description,
        dimensions_json, materials_json, finishes_json, images_json, price,
        sketchup_file_name, sketchup_file_size, sketchup_url,
        model_3d_url, model_3d_format, model_3d_preview, model_3d_status,
        environment, style, in_stock, lead_time_weeks, featured, published, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    for (const p of seedProducts) {
      insertProd.run(
        p.id,
        p.code,
        p.name,
        p.category,
        p.manufacturerId,
        p.designer,
        p.shortDescription,
        p.fullDescription,
        JSON.stringify(p.dimensions),
        JSON.stringify(p.materials),
        JSON.stringify(p.finishes),
        JSON.stringify(p.images),
        p.price,
        p.sketchUpFileName,
        p.sketchUpFileSize,
        p.sketchUpUrl,
        p.model_3d_url,
        p.model_3d_format,
        p.model_3d_preview,
        p.model_3d_status,
        p.environment,
        p.style,
        p.inStock ? 1 : 0,
        p.leadTimeWeeks,
        p.featured ? 1 : 0,
        p.published ? 1 : 0,
        p.createdAt
      );
    }
  }

  const libCountRow = db.prepare('SELECT COUNT(*) as count FROM libraries').get() as { count: number };
  if (libCountRow.count === 0) {
    const insertLib = db.prepare(`
      INSERT INTO libraries (id, user_id, name, description, cover_image, visibility, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const insertLibProd = db.prepare(`
      INSERT INTO library_products (id, library_id, product_id, position, added_at)
      VALUES (?, ?, ?, ?, ?)
    `);

    const now = '2026-03-01T14:00:00Z';

    insertLib.run(
      'lib-living-organico',
      'usr-arq-01',
      'Living Orgânico & Materiais Naturais',
      'Seleção de peças com silhuetas fluidas, bouclé cru, travertino bruto e nogueira maciça para residências contemporâneas.',
      '/src/assets/images/oro_hero_living_1794251818175.jpg',
      'public',
      '2026-02-18T10:00:00Z',
      now
    );
    insertLibProd.run('lp-1', 'lib-living-organico', 'prod-sofa-verona', 0, now);
    insertLibProd.run('lp-2', 'lib-living-organico', 'prod-poltrona-milano', 1, now);
    insertLibProd.run('lp-3', 'lib-living-organico', 'prod-mesa-capri', 2, now);
    insertLibProd.run('lp-4', 'lib-living-organico', 'prod-mesa-lateral-como', 3, now);

    insertLib.run(
      'lib-jantar-editorial',
      'usr-sales-01',
      'Curadoria Showroom Cuiabá — Jantar & Recepção',
      'Composições em pronta entrega no showroom da Av. São Sebastião para salas de jantar formais e halls de alto padrão.',
      '/src/assets/images/oro_dining_firenze_1794251819710.jpg',
      'public',
      '2026-02-22T11:30:00Z',
      now
    );
    insertLibProd.run('lp-5', 'lib-jantar-editorial', 'prod-mesa-firenze', 0, now);
    insertLibProd.run('lp-6', 'lib-jantar-editorial', 'prod-cadeira-toscana', 1, now);
    insertLibProd.run('lp-7', 'lib-jantar-editorial', 'prod-aparador-siena', 2, now);

    insertLib.run(
      'lib-varandas-teca',
      'usr-arq-02',
      'Varandas & Áreas Externas em Teca',
      'Mobiliário de resistência intempérica com corda náutica, alumínio naval e madeira teca certificada.',
      '/src/assets/images/oro_armchair_milano_1794251819210.jpg',
      'public',
      '2026-02-26T09:15:00Z',
      now
    );
    insertLibProd.run('lp-8', 'lib-varandas-teca', 'prod-chaise-portofino', 0, now);
    insertLibProd.run('lp-9', 'lib-varandas-teca', 'prod-poltrona-tulum', 1, now);

    insertLib.run(
      'lib-privada-camila',
      'usr-arq-01',
      'Estudo Privado — Cobertura Itaim',
      'Pasta privada de trabalho para apresentação reservada ao cliente.',
      '/src/assets/images/oro_sideboard_siena_1794251819525.jpg',
      'private',
      '2026-03-02T16:00:00Z',
      now
    );
    insertLibProd.run('lp-10', 'lib-privada-camila', 'prod-buffet-torino', 0, now);
    insertLibProd.run('lp-11', 'lib-privada-camila', 'prod-banco-ravello', 1, now);
  }
}

export function serializeProductRow(row: DbProductRow, includePrice: boolean) {
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    category: row.category,
    manufacturerId: row.manufacturer_id,
    designer: row.designer || undefined,
    shortDescription: row.short_description,
    fullDescription: row.full_description,
    dimensions: JSON.parse(row.dimensions_json),
    materials: JSON.parse(row.materials_json),
    finishes: JSON.parse(row.finishes_json),
    images: JSON.parse(row.images_json),
    price: includePrice ? row.price : 0,
    priceRestricted: !includePrice,
    sketchUpFileName: row.sketchup_file_name || undefined,
    sketchUpFileSize: row.sketchup_file_size || undefined,
    sketchUpUrl: row.sketchup_url || undefined,
    model_3d_url: row.model_3d_url || undefined,
    model_3d_format: (row.model_3d_format as 'glb' | 'gltf' | 'procedural') || undefined,
    model_3d_preview: row.model_3d_preview || undefined,
    model_3d_status: (row.model_3d_status as 'ready' | 'processing' | 'none') || undefined,
    environment: row.environment,
    style: row.style,
    inStock: Boolean(row.in_stock),
    leadTimeWeeks: row.lead_time_weeks,
    featured: Boolean(row.featured),
    published: Boolean(row.published),
    createdAt: row.created_at,
  };
}

export function sanitizeAvatarPosition(input: unknown): DbAvatarPosition | undefined {
  if (!input || typeof input !== 'object') return undefined;
  const obj = input as { x?: unknown; y?: unknown; scale?: unknown };
  const rawX = Number(obj.x);
  const rawY = Number(obj.y);
  const rawScale = Number(obj.scale);
  if (!Number.isFinite(rawX) && !Number.isFinite(rawY) && !Number.isFinite(rawScale)) {
    return undefined;
  }
  const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
  return {
    x: Number.isFinite(rawX) ? Math.round(clamp(rawX, 0, 100) * 10) / 10 : 50,
    y: Number.isFinite(rawY) ? Math.round(clamp(rawY, 0, 100) * 10) / 10 : 50,
    scale: Number.isFinite(rawScale) ? Math.round(clamp(rawScale, 1, 2.5) * 100) / 100 : 1,
  };
}

export function parseAvatarPosition(raw: string | null | undefined): DbAvatarPosition | undefined {
  if (!raw || typeof raw !== 'string') return undefined;
  try {
    return sanitizeAvatarPosition(JSON.parse(raw));
  } catch {
    return undefined;
  }
}

export function serializeUserRow(row: DbUserRow) {
  const uiRole =
    row.role === 'admin'
      ? 'admin'
      : row.professional_type === 'seller'
        ? 'sales'
        : 'architect';

  return {
    id: row.id,
    name: row.name,
    email: row.email,
    phone: row.phone || '',
    role: uiRole,
    professionalType: row.professional_type,
    systemRole: row.role,
    avatarUrl: row.photo_url || undefined,
    avatarPosition: parseAvatarPosition(row.photo_position),
    company: row.company || undefined,
    caurcau: row.caurcau || undefined,
    city: row.city || undefined,
    state: row.state || undefined,
    status: row.status,
    createdAt: row.created_at,
  };
}
