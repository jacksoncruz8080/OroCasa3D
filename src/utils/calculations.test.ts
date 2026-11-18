import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyPriceAdjustment,
  calculateAdminKpis,
  calculateItemTotal,
  calculateQuoteAggregate,
  canAddProductToCompare,
  filterAdminProducts,
  filterAdminUsers,
  filterProducts,
  formatBRL,
  formatDimensions,
  generateProposalCode,
} from './calculations.ts';
import { Product, Quote, QuoteItem, UserProfile } from '../types/index.ts';

test('calculateItemTotal computes base subtotal and discount correctly', () => {
  const res1 = calculateItemTotal(2, 5000, 10);
  assert.equal(res1.subtotal, 10000);
  assert.equal(res1.discountAmount, 1000);
  assert.equal(res1.netTotal, 9000);

  const resZero = calculateItemTotal(0, 5000, 10);
  assert.equal(resZero.netTotal, 0);

  const resOverDiscount = calculateItemTotal(1, 1000, 150);
  assert.equal(resOverDiscount.discountAmount, 1000);
  assert.equal(resOverDiscount.netTotal, 0);
});

test('calculateQuoteAggregate sums multiple items and counts total pieces', () => {
  const items: QuoteItem[] = [
    {
      id: 'item-1',
      productId: 'p1',
      quantity: 2,
      unitPrice: 12000,
      discountPercentage: 5,
    },
    {
      id: 'item-2',
      productId: 'p2',
      quantity: 4,
      unitPrice: 3500,
      discountPercentage: 10,
    },
  ];

  // item 1: 2 * 12000 = 24000. 5% discount = 1200. net = 22800.
  // item 2: 4 * 3500 = 14000. 10% discount = 1400. net = 12600.
  // total subtotal: 38000
  // total discount: 2600
  // grand total: 35400
  // total pieces: 6
  const aggregate = calculateQuoteAggregate(items);
  assert.equal(aggregate.subtotal, 38000);
  assert.equal(aggregate.totalDiscount, 2600);
  assert.equal(aggregate.grandTotal, 35400);
  assert.equal(aggregate.totalPieces, 6);
});

test('canAddProductToCompare enforces max 4 limit and prevents duplicates', () => {
  const list = ['prod-1', 'prod-2', 'prod-3'];
  
  // Can add 4th
  const allow4th = canAddProductToCompare(list, 'prod-4');
  assert.equal(allow4th.canAdd, true);

  // Duplicate rejected
  const dupCheck = canAddProductToCompare(list, 'prod-2');
  assert.equal(dupCheck.canAdd, false);
  assert.match(dupCheck.reason || '', /já está/);

  // 5th rejected
  const list4 = ['prod-1', 'prod-2', 'prod-3', 'prod-4'];
  const allow5th = canAddProductToCompare(list4, 'prod-5');
  assert.equal(allow5th.canAdd, false);
  assert.match(allow5th.reason || '', /Máximo de 4/);
});

test('formatBRL formats Brazilian Real currency', () => {
  const formatted = formatBRL(18500);
  assert.match(formatted, /18\.500,00/);
});

test('formatDimensions formats L x A x P correctly', () => {
  const dim1 = { widthCm: 280, heightCm: 76, depthCm: 110, seatHeightCm: 42 };
  const str1 = formatDimensions(dim1);
  assert.equal(str1, '280 × 76 × 110 cm (Assento: 42 cm)');

  const dim2 = { widthCm: 240, heightCm: 75, depthCm: 120 };
  const str2 = formatDimensions(dim2);
  assert.equal(str2, '240 × 75 × 120 cm');
});

test('filterProducts filters by search query and category', () => {
  const sampleProducts: Product[] = [
    {
      id: 'p1',
      code: 'ORO-SOF-001',
      name: 'Sofá Verona',
      category: 'sofas-poltronas',
      manufacturerId: 'm1',
      shortDescription: 'Sofá orgânico em linho belga.',
      fullDescription: '...',
      dimensions: { widthCm: 320, heightCm: 74, depthCm: 115 },
      materials: ['Linho Belga', 'Espuma D33'],
      finishes: ['Cru'],
      images: ['/img1.jpg'],
      price: 28900,
      environment: 'living',
      style: 'contemporary',
      inStock: true,
      leadTimeWeeks: 4,
      published: true,
      createdAt: '2026-01-01',
    },
    {
      id: 'p2',
      code: 'ORO-CAD-002',
      name: 'Cadeira Toscana',
      category: 'mesas-cadeiras',
      manufacturerId: 'm2',
      shortDescription: 'Cadeira em nogueira maciça.',
      fullDescription: '...',
      dimensions: { widthCm: 56, heightCm: 82, depthCm: 58 },
      materials: ['Nogueira Americana', 'Couro Soleta'],
      finishes: ['Caramelo'],
      images: ['/img2.jpg'],
      price: 4200,
      environment: 'dining',
      style: 'minimalist',
      inStock: false,
      leadTimeWeeks: 6,
      published: true,
      createdAt: '2026-01-02',
    },
    {
      id: 'p3',
      code: 'ORO-HID-003',
      name: 'Rascunho Oculto',
      category: 'sofas-poltronas',
      manufacturerId: 'm1',
      shortDescription: 'Item não publicado',
      fullDescription: '...',
      dimensions: { widthCm: 100, heightCm: 100, depthCm: 100 },
      materials: [],
      finishes: [],
      images: [],
      price: 1000,
      environment: 'living',
      style: 'contemporary',
      inStock: true,
      leadTimeWeeks: 1,
      published: false, // NOT published
      createdAt: '2026-01-03',
    },
  ];

  // Search by text
  const searchResults = filterProducts(sampleProducts, { searchQuery: 'Verona' });
  assert.equal(searchResults.length, 1);
  assert.equal(searchResults[0].id, 'p1');

  // Unpublished items never returned
  const allFiltered = filterProducts(sampleProducts, {});
  assert.equal(allFiltered.length, 2);

  // Category filter
  const catFiltered = filterProducts(sampleProducts, { category: 'mesas-cadeiras' });
  assert.equal(catFiltered.length, 1);
  assert.equal(catFiltered[0].name, 'Cadeira Toscana');

  // Stock filter
  const inStockOnly = filterProducts(sampleProducts, { onlyInStock: true });
  assert.equal(inStockOnly.length, 1);
  assert.equal(inStockOnly[0].id, 'p1');
});

test('generateProposalCode formats consistent reference sequence', () => {
  const code = generateProposalCode(42);
  const year = new Date().getFullYear();
  assert.equal(code, `ORO-${year}-0042`);
});

test('applyPriceAdjustment computes positive and negative price percentage adjustments', () => {
  // +10% on 15,000 -> 16,500
  assert.equal(applyPriceAdjustment(15000, 10), 16500);

  // -5% on 20,000 -> 19,000
  assert.equal(applyPriceAdjustment(20000, -5), 19000);

  // 0% change
  assert.equal(applyPriceAdjustment(12340, 0), 12340);

  // Negative price clamped to 0
  assert.equal(applyPriceAdjustment(-100, 10), 0);
});

test('filterAdminProducts filters products including unpublished items', () => {
  const prods: Product[] = [
    {
      id: 'p1',
      code: 'ORO-001',
      name: 'Sofá Verona',
      category: 'sofas-poltronas',
      manufacturerId: 'm1',
      shortDescription: '...',
      fullDescription: '...',
      dimensions: { widthCm: 100, heightCm: 100, depthCm: 100 },
      materials: ['Couro Soleta'],
      finishes: ['Preto'],
      images: ['/img1.jpg'],
      price: 15000,
      environment: 'living',
      style: 'contemporary',
      inStock: true,
      leadTimeWeeks: 4,
      published: true,
      createdAt: '2026-01-01',
    },
    {
      id: 'p2',
      code: 'ORO-002',
      name: 'Mesa Ravello',
      category: 'mesas-cadeiras',
      manufacturerId: 'm2',
      shortDescription: '...',
      fullDescription: '...',
      dimensions: { widthCm: 200, heightCm: 75, depthCm: 100 },
      materials: ['Nogueira'],
      finishes: ['Natural'],
      images: ['/img2.jpg'],
      price: 22000,
      environment: 'dining',
      style: 'minimalist',
      inStock: false,
      leadTimeWeeks: 6,
      published: false, // Hidden / draft
      createdAt: '2026-01-02',
    },
  ];

  // In admin view, all items returned by default (unlike public filterProducts)
  const all = filterAdminProducts(prods, {});
  assert.equal(all.length, 2);

  // Filter only hidden
  const hiddenOnly = filterAdminProducts(prods, { status: 'hidden' });
  assert.equal(hiddenOnly.length, 1);
  assert.equal(hiddenOnly[0].id, 'p2');

  // Filter only published
  const publishedOnly = filterAdminProducts(prods, { status: 'published' });
  assert.equal(publishedOnly.length, 1);
  assert.equal(publishedOnly[0].id, 'p1');

  // Search by material
  const cueroSearch = filterAdminProducts(prods, { query: 'soleta' });
  assert.equal(cueroSearch.length, 1);
  assert.equal(cueroSearch[0].id, 'p1');
});

test('filterAdminUsers filters users by query, role, and approval status', () => {
  const users: UserProfile[] = [
    {
      id: 'u1',
      name: 'Camila Drummond',
      email: 'camila@drummond.arq.br',
      phone: '(11) 98888-1111',
      role: 'architect',
      company: 'Drummond Arquitetura',
      caurcau: 'CAU A123456-7',
      status: 'active',
      createdAt: '2026-01-01',
    },
    {
      id: 'u2',
      name: 'Roberto Valadares',
      email: 'roberto@valadares.com',
      phone: '(11) 97777-2222',
      role: 'architect',
      company: 'Valadares Interiores',
      caurcau: 'CAU B987654-3',
      status: 'pending_approval',
      createdAt: '2026-01-02',
    },
    {
      id: 'u3',
      name: 'Henrique Valente',
      email: 'henrique@orocasa.com.br',
      phone: '(11) 99999-0000',
      role: 'admin',
      status: 'active',
      createdAt: '2026-01-03',
    },
  ];

  // Filter pending approvals
  const pending = filterAdminUsers(users, { status: 'pending_approval' });
  assert.equal(pending.length, 1);
  assert.equal(pending[0].name, 'Roberto Valadares');

  // Filter by role
  const admins = filterAdminUsers(users, { role: 'admin' });
  assert.equal(admins.length, 1);
  assert.equal(admins[0].name, 'Henrique Valente');

  // Query search by CAU
  const cauSearch = filterAdminUsers(users, { query: 'A123456' });
  assert.equal(cauSearch.length, 1);
  assert.equal(cauSearch[0].id, 'u1');
});

test('calculateAdminKpis calculates pipeline total, counts and average ticket', () => {
  const prods = [
    { id: 'p1', published: true },
    { id: 'p2', published: false },
    { id: 'p3', published: true },
  ] as Product[];

  const users = [
    { id: 'u1', status: 'active' },
    { id: 'u2', status: 'pending_approval' },
  ] as UserProfile[];

  const quotes = [
    { id: 'q1', grandTotal: 50000 },
    { id: 'q2', grandTotal: 30000 },
  ] as Quote[];

  const kpis = calculateAdminKpis(prods, users, quotes);
  assert.equal(kpis.totalProducts, 3);
  assert.equal(kpis.activeProducts, 2);
  assert.equal(kpis.totalUsers, 2);
  assert.equal(kpis.pendingApprovals, 1);
  assert.equal(kpis.totalQuotes, 2);
  assert.equal(kpis.pipelineValue, 80000);
  assert.equal(kpis.averageTicket, 40000);
});
