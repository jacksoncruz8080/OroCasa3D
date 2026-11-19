import React, { useEffect, useRef, useState } from 'react';
import { useApp } from '../../context/AppContext.tsx';
import { 
  Shield, 
  Package, 
  Users, 
  FileText, 
  Settings, 
  Plus, 
  Trash2, 
  Edit3, 
  Check, 
  X, 
  Layers, 
  Building2,
  Eye,
  EyeOff,
  UserCheck,
  UserX,
  Search,
  DollarSign,
  TrendingUp,
  Sliders,
  ExternalLink,
  RefreshCw,
  AlertCircle,
  Box,
  Upload,
  FileCode,
  Sparkles,
  Download,
  Image as ImageIcon,
  Link2,
  Star
} from 'lucide-react';
import { 
  CategoryInfo, 
  Manufacturer, 
  Product, 
  ProductCategory, 
  QuoteStatus, 
  UserProfile, 
  UserRole 
} from '../../types/index.ts';
import { 
  applyPriceAdjustment, 
  calculateAdminKpis, 
  filterAdminProducts, 
  filterAdminUsers, 
  formatBRL, 
  formatDimensions 
} from '../../utils/calculations.ts';
import { FurnitureViewer3D } from '../3d/FurnitureViewer3D.tsx';
import { registerModelFile, downloadProductSkpFile } from '../3d/modelStore.ts';
import { upload3DAsset, uploadImageAsset } from '../../lib/storageService.ts';
import { getThumbnailUrl } from '../../lib/imageUtils.ts';
import { ConfirmDialog } from '../common/ConfirmDialog.tsx';

type AdminTab = 'dashboard' | 'products' | 'users' | 'quotes' | 'categories' | 'manufacturers' | 'settings';

export const AdminPanel: React.FC = () => {
  const { 
    currentUser,
    products, 
    addProduct, 
    updateProduct, 
    deleteProduct, 
    togglePublishProduct,
    bulkUpdatePrices,
    users, 
    approveUser, 
    blockUser, 
    createUser,
    updateUserRole,
    quotes, 
    updateQuoteStatus, 
    categories, 
    addCategory,
    updateCategory,
    deleteCategory,
    manufacturers, 
    addManufacturer,
    updateManufacturer,
    deleteManufacturer,
    operationalSettings,
    updateOperationalSettings,
    setCurrentView,
    navigateToProduct,
    navigateToQuote,
    showToast
  } = useApp();

  const [activeTab, setActiveTab] = useState<AdminTab>('dashboard');

  // Filter states
  const [productSearch, setProductSearch] = useState('');
  const [productCategoryFilter, setProductCategoryFilter] = useState('all');
  const [productStatusFilter, setProductStatusFilter] = useState<'all' | 'published' | 'hidden' | 'inStock'>('all');
  const [filterWith3d, setFilterWith3d] = useState(false);
  const [filterWithout3d, setFilterWithout3d] = useState(false);
  const [filterWithSkp, setFilterWithSkp] = useState(false);
  const [filterWithoutSkp, setFilterWithoutSkp] = useState(false);

  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('all');
  const [userStatusFilter, setUserStatusFilter] = useState('all');

  const [quoteSearch, setQuoteSearch] = useState('');
  const [quoteStatusFilter, setQuoteStatusFilter] = useState('all');

  // Product Form Modal state
  const [productModalOpen, setProductModalOpen] = useState(false);
  const productModalBodyRef = useRef<HTMLDivElement>(null);
  const productModalBackdropDownRef = useRef(false);
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [confirmState, setConfirmState] = useState<{
    title: string;
    message: string;
    confirmLabel?: string;
    variant?: 'danger' | 'default';
    onConfirm: () => void | Promise<void>;
  } | null>(null);

  useEffect(() => {
    if (productModalOpen && productModalBodyRef.current) {
      productModalBodyRef.current.scrollTop = 0;
    }
  }, [productModalOpen, editingProductId]);
  const [prodCode, setProdCode] = useState('');
  const [prodName, setProdName] = useState('');
  const [prodCategory, setProdCategory] = useState<ProductCategory>('sofas-poltronas');
  const [prodManufacturerId, setProdManufacturerId] = useState(manufacturers[0]?.id || '');
  const [prodShortDesc, setProdShortDesc] = useState('');
  const [prodFullDesc, setProdFullDesc] = useState('');
  const [prodWidth, setProdWidth] = useState(200);
  const [prodHeight, setProdHeight] = useState(75);
  const [prodDepth, setProdDepth] = useState(90);
  const [prodSeatHeight, setProdSeatHeight] = useState<number | undefined>(42);
  const [prodPrice, setProdPrice] = useState(15000);
  const [prodMaterials, setProdMaterials] = useState('Nogueira Maciça, Couro Soleta');
  const [prodFinishes, setProdFinishes] = useState('Natural, Ébano, Pinhão');
  const [prodImagesList, setProdImagesList] = useState<string[]>([]);
  const [prodNewImageUrl, setProdNewImageUrl] = useState('');
  const [prodImageLoadErrors, setProdImageLoadErrors] = useState<Record<number, boolean>>({});
  const [isDraggingProdImages, setIsDraggingProdImages] = useState(false);
  const [prodSkpName, setProdSkpName] = useState('');
  const [prodSkpSize, setProdSkpSize] = useState('');
  const [prodSkpUrl, setProdSkpUrl] = useState('');
  const [prodLeadTime, setProdLeadTime] = useState(4);
  const [prodInStock, setProdInStock] = useState(true);
  const [prodModel3dUrl, setProdModel3dUrl] = useState('');
  const [prodModel3dFormat, setProdModel3dFormat] = useState<'glb' | 'gltf' | 'procedural'>('glb');
  const [prodModel3dStatus, setProdModel3dStatus] = useState<'ready' | 'processing' | 'none'>('none');
  const [isUploadingProdImages, setIsUploadingProdImages] = useState(false);
  const [isUploadingProdSkp, setIsUploadingProdSkp] = useState(false);
  const [isUploadingProd3d, setIsUploadingProd3d] = useState(false);
  const [isConvertingProdSkp, setIsConvertingProdSkp] = useState(false);
  const [prodSkpConvertProgress, setProdSkpConvertProgress] = useState(0);
  const [prodSkpConvertStage, setProdSkpConvertStage] = useState('');
  const [prodSkpConvertElapsed, setProdSkpConvertElapsed] = useState(0);
  const prodSkpConvertAbortRef = useRef<AbortController | null>(null);
  const [prodMediaError, setProdMediaError] = useState<{ images?: string; skp?: string; model3d?: string }>({});
  const prodImagesSectionRef = useRef<HTMLDivElement | null>(null);

  // 3D Live Preview Modal State
  const [preview3dModalOpen, setPreview3dModalOpen] = useState(false);
  const [previewProduct, setPreviewProduct] = useState<Product | null>(null);

  // Bulk Price Adjustment Modal
  const [priceModalOpen, setPriceModalOpen] = useState(false);
  const [pricePercentage, setPricePercentage] = useState(5);
  const [priceCategoryTarget, setPriceCategoryTarget] = useState('all');

  // User Create / Edit Modal
  const [userModalOpen, setUserModalOpen] = useState(false);
  const [userName, setUserName] = useState('');
  const [userEmail, setUserEmail] = useState('');
  const [userPhone, setUserPhone] = useState('');
  const [userRole, setUserRole] = useState<UserRole>('sales');
  const [userCompany, setUserCompany] = useState('');
  const [userCau, setUserCau] = useState('');

  // Category Modal
  const [categoryModalOpen, setCategoryModalOpen] = useState(false);
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null);
  const [catName, setCatName] = useState('');
  const [catSubtitle, setCatSubtitle] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [catImage, setCatImage] = useState('');
  const [isUploadingCatImage, setIsUploadingCatImage] = useState(false);
  const [catImageError, setCatImageError] = useState<string | null>(null);

  // Manufacturer Modal
  const [manufacturerModalOpen, setManufacturerModalOpen] = useState(false);
  const [editingManufacturerId, setEditingManufacturerId] = useState<string | null>(null);
  const [mfgName, setMfgName] = useState('');
  const [mfgCountry, setMfgCountry] = useState('Brasil');
  const [mfgCity, setMfgCity] = useState('');
  const [mfgBadge, setMfgBadge] = useState('');
  const [mfgDesc, setMfgDesc] = useState('');

  // Settings local state
  const [settingsRt, setSettingsRt] = useState(operationalSettings.defaultRtPercentage);
  const [settingsMaxDiscount, setSettingsMaxDiscount] = useState(operationalSettings.maxSalesDiscount);
  const [settingsAddress, setSettingsAddress] = useState(operationalSettings.companyAddress);
  const [settingsCnpj, setSettingsCnpj] = useState(operationalSettings.companyCnpj);
  const [settingsPhone, setSettingsPhone] = useState(operationalSettings.showroomPhone);
  const [settingsEmail, setSettingsEmail] = useState(operationalSettings.showroomEmail);
  const [settingsBank, setSettingsBank] = useState(operationalSettings.bankDetails);

  // KPIs
  const kpis = calculateAdminKpis(products, users, quotes);
  const pendingUsers = users.filter((u) => u.status === 'pending_approval');

  // Filtered lists
  const filteredProducts = filterAdminProducts(products, {
    query: productSearch,
    category: productCategoryFilter,
    status: productStatusFilter,
  }).filter((p) => {
    const has3D = p.model_3d_status === 'ready' || Boolean(p.model_3d_url);
    const hasSkp = Boolean(p.sketchUpUrl || p.sketchUpFileName);
    if (filterWith3d && !has3D) return false;
    if (filterWithout3d && has3D) return false;
    if (filterWithSkp && !hasSkp) return false;
    if (filterWithoutSkp && hasSkp) return false;
    return true;
  });

  const filteredUsers = filterAdminUsers(users, {
    query: userSearch,
    role: userRoleFilter,
    status: userStatusFilter,
  });

  const filteredQuotes = quotes.filter((q) => {
    if (quoteSearch.trim()) {
      const qLower = quoteSearch.toLowerCase().trim();
      const matchCode = q.code.toLowerCase().includes(qLower);
      const matchClient = q.clientName.toLowerCase().includes(qLower);
      const matchArch = q.architectName.toLowerCase().includes(qLower);
      if (!matchCode && !matchClient && !matchArch) return false;
    }
    if (quoteStatusFilter !== 'all' && q.status !== quoteStatusFilter) {
      return false;
    }
    return true;
  });

  // Modal Openers
  const openNewProductModal = () => {
    setEditingProductId(null);
    setProdCode(`ORO-MOV-${Math.floor(Math.random() * 900 + 100)}`);
    setProdName('');
    setProdCategory('sofas-poltronas');
    setProdManufacturerId(manufacturers[0]?.id || '');
    setProdShortDesc('');
    setProdFullDesc('');
    setProdWidth(220);
    setProdHeight(76);
    setProdDepth(95);
    setProdSeatHeight(42);
    setProdPrice(18000);
    setProdMaterials('Nogueira Americana, Linho Belga');
    setProdFinishes('Cru, Areia, Tabaco');
    setProdImagesList([]);
    setProdNewImageUrl('');
    setProdImageLoadErrors({});
    setProdSkpName('');
    setProdSkpSize('');
    setProdSkpUrl('');
    setProdModel3dUrl('');
    setProdModel3dFormat('glb');
    setProdModel3dStatus('none');
    setProdMediaError({});
    setProdLeadTime(4);
    setProdInStock(true);
    setProductModalOpen(true);
  };

  const openEditProductModal = (product: Product) => {
    setEditingProductId(product.id);
    setProdCode(product.code);
    setProdName(product.name);
    setProdCategory(product.category);
    setProdManufacturerId(product.manufacturerId);
    setProdShortDesc(product.shortDescription);
    setProdFullDesc(product.fullDescription);
    setProdWidth(product.dimensions.widthCm);
    setProdHeight(product.dimensions.heightCm);
    setProdDepth(product.dimensions.depthCm);
    setProdSeatHeight(product.dimensions.seatHeightCm);
    setProdPrice(product.price);
    setProdMaterials(product.materials.join(', '));
    setProdFinishes(product.finishes.join(', '));
    setProdImagesList(Array.isArray(product.images) ? product.images.map((u) => u.trim()).filter(Boolean) : []);
    setProdNewImageUrl('');
    setProdImageLoadErrors({});
    setProdSkpName(product.sketchUpFileName || '');
    setProdSkpSize(product.sketchUpFileSize || '');
    setProdSkpUrl(product.sketchUpUrl || '');
    setProdModel3dUrl(product.model_3d_url || '');
    setProdModel3dFormat(product.model_3d_format || 'glb');
    setProdModel3dStatus(product.model_3d_status || (product.model_3d_url ? 'ready' : 'none'));
    setProdMediaError({});
    setProdLeadTime(product.leadTimeWeeks);
    setProdInStock(product.inStock);
    setProductModalOpen(true);
  };

  // 3D Live Preview Handler
  const handleOpen3dPreview = (product: Product) => {
    setPreviewProduct(product);
    setPreview3dModalOpen(true);
  };

  const handleProdModalFileUploadSKP = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.skp')) {
      const msg = 'Por favor, selecione um arquivo com extensão .skp.';
      setProdMediaError((prev) => ({ ...prev, skp: msg }));
      showToast(msg);
      e.target.value = '';
      return;
    }

    setIsUploadingProdSkp(true);
    setProdMediaError((prev) => ({ ...prev, skp: undefined }));
    const sizeMb = Math.max(0.1, file.size / (1024 * 1024)).toFixed(1) + ' MB';
    const blobUrl = URL.createObjectURL(file);
    registerModelFile(blobUrl + '_skp', file);
    if (editingProductId) {
      registerModelFile(editingProductId + '_skp', file);
    }
    setProdSkpName(file.name);
    setProdSkpSize(sizeMb);
    setProdSkpUrl(blobUrl);

    try {
      const res = await upload3DAsset(file, 'sketchup_skp');
      setProdSkpUrl(res.url);
      registerModelFile(res.url + '_skp', file);
      if (editingProductId) {
        registerModelFile(editingProductId + '_skp', file);
      }
      showToast(`Arquivo SketchUp "${file.name}" salvo com sucesso!`);
    } catch (err: any) {
      const msg = err?.message || 'Erro ao enviar o arquivo .SKP para o servidor.';
      setProdMediaError((prev) => ({ ...prev, skp: msg }));
      showToast(msg);
    } finally {
      setIsUploadingProdSkp(false);
      e.target.value = '';
    }
  };

  const handleProdModalFileUpload3D = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const isGlb = file.name.toLowerCase().endsWith('.glb');
    const isGltf = file.name.toLowerCase().endsWith('.gltf');
    if (!isGlb && !isGltf) {
      const msg = 'Por favor, selecione um arquivo no formato .glb ou .gltf.';
      setProdMediaError((prev) => ({ ...prev, model3d: msg }));
      showToast(msg);
      e.target.value = '';
      return;
    }

    setIsUploadingProd3d(true);
    setProdMediaError((prev) => ({ ...prev, model3d: undefined }));
    const blobUrl = URL.createObjectURL(file);
    registerModelFile(blobUrl, file);
    if (editingProductId) {
      registerModelFile(editingProductId, file);
    }
    setProdModel3dUrl(blobUrl);
    setProdModel3dFormat(isGltf ? 'gltf' : 'glb');
    setProdModel3dStatus('ready');

    try {
      const res = await upload3DAsset(file, 'models_3d');
      setProdModel3dUrl(res.url);
      registerModelFile(res.url, file);
      if (editingProductId) {
        registerModelFile(editingProductId, file);
      }
      showToast(`Arquivo 3D "${file.name}" salvo permanentemente!`);
    } catch (err: any) {
      const msg = err?.message || 'Erro ao enviar arquivo 3D para o servidor.';
      setProdMediaError((prev) => ({ ...prev, model3d: msg }));
      showToast(msg);
    } finally {
      setIsUploadingProd3d(false);
      e.target.value = '';
    }
  };

  const handleConvertProdModalSkpToGlb = async () => {
    const skpUrl = prodSkpUrl.trim();
    if (!skpUrl) {
      const msg = 'Envie ou informe um arquivo .SKP na Seção 2 antes de converter.';
      setProdMediaError((prev) => ({ ...prev, model3d: msg }));
      showToast(msg);
      return;
    }
    if (isUploadingProdSkp) {
      showToast('Aguarde o envio do arquivo .SKP terminar antes de converter.');
      return;
    }

    const sourceFileName = prodSkpName.trim() || skpUrl.split('/').pop()?.split('?')[0] || 'modelo.skp';
    const controller = new AbortController();
    prodSkpConvertAbortRef.current = controller;

    setIsConvertingProdSkp(true);
    setProdSkpConvertProgress(10);
    setProdSkpConvertElapsed(0);
    setProdSkpConvertStage('Lendo arquivo .SKP importado...');
    setProdMediaError((prev) => ({ ...prev, model3d: undefined }));

    const startedAt = Date.now();
    const progressTimer = window.setInterval(() => {
      const elapsedSec = Math.floor((Date.now() - startedAt) / 1000);
      setProdSkpConvertElapsed(elapsedSec);
      setProdSkpConvertProgress((prev) => {
        if (prev < 28) return Math.min(28, prev + 6);
        if (prev < 62) return Math.min(62, prev + 3);
        if (prev < 88) return Math.min(88, prev + 1.5);
        if (prev < 94) return Math.min(94, prev + 0.4);
        return prev;
      });
      if (elapsedSec < 3) {
        setProdSkpConvertStage('Enviando arquivo .SKP para a API de conversão 3D...');
      } else if (elapsedSec < 12) {
        setProdSkpConvertStage('Convertendo geometria e texturas de .SKP para .GLB...');
      } else {
        setProdSkpConvertStage('Finalizando otimização do modelo 3D na API (aguarde alguns instantes)...');
      }
    }, 650);

    try {
      let response: Response;
      if (skpUrl.startsWith('blob:')) {
        const blobRes = await fetch(skpUrl);
        const skpBlob = await blobRes.blob();
        const queryName = encodeURIComponent(sourceFileName);
        response = await fetch(`/api/convert-skp-render?filename=${queryName}&format=json`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/octet-stream',
            Accept: 'application/json',
          },
          body: skpBlob,
          signal: controller.signal,
        });
      } else {
        response = await fetch('/api/convert-skp-render-from-url', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify({
            skpUrl,
            filename: sourceFileName,
          }),
          signal: controller.signal,
        });
      }

      const data = await response.json().catch(() => null);
      if (!response.ok || !data || !data.success || !data.url) {
        const errorMsg =
          data?.error || 'Não foi possível converter o arquivo .SKP. Verifique se o arquivo é válido e tente novamente.';
        setProdMediaError((prev) => ({ ...prev, model3d: errorMsg }));
        showToast('Falha na conversão do arquivo .SKP para .GLB.');
        return;
      }

      setProdSkpConvertProgress(96);
      setProdSkpConvertStage('Salvando modelo .GLB e preparando visualização 3D...');

      // Pre-register the converted .glb blob in memory so "Testar Prévia 3D Agora" opens instantaneously
      try {
        const glbRes = await fetch(data.url);
        if (glbRes.ok) {
          const glbBlob = await glbRes.blob();
          registerModelFile(data.url, glbBlob);
          if (editingProductId) {
            registerModelFile(editingProductId, glbBlob);
          }
        }
      } catch {
        // Non-blocking: FurnitureViewer3D can still load directly from data.url
      }

      setProdModel3dUrl(data.url);
      setProdModel3dFormat('glb');
      setProdModel3dStatus('ready');
      setProdSkpConvertProgress(100);
      setProdSkpConvertStage('Modelo .GLB convertido e aplicado com sucesso!');

      await new Promise((r) => window.setTimeout(r, 380));
      const outputName = data.fileName || sourceFileName.replace(/\.skp$/i, '.glb');
      showToast(`Arquivo "${outputName}" convertido e aplicado na visualização 3D!`);
    } catch (err: any) {
      if (err?.name === 'AbortError') {
        showToast('Conversão cancelada.');
      } else {
        const msg = err?.message || 'Erro de comunicação com a API de conversão 3D.';
        setProdMediaError((prev) => ({ ...prev, model3d: msg }));
        showToast('Erro ao converter o arquivo .SKP para .GLB.');
      }
    } finally {
      window.clearInterval(progressTimer);
      prodSkpConvertAbortRef.current = null;
      setIsConvertingProdSkp(false);
    }
  };

  const handleCancelProdSkpConversion = () => {
    if (prodSkpConvertAbortRef.current) {
      prodSkpConvertAbortRef.current.abort();
    }
  };

  const uploadProductImageFiles = async (files: File[]) => {
    if (files.length === 0) return;

    setIsUploadingProdImages(true);
    setProdMediaError((prev) => ({ ...prev, images: undefined }));
    try {
      const uploadedUrls: string[] = [];
      for (const file of files) {
        if (!file.type.startsWith('image/') && !/\.(jpg|jpeg|jfif|png|webp|avif|gif|svg|bmp)$/i.test(file.name)) {
          showToast(`Arquivo ignorado (não é imagem válida): ${file.name}`);
          continue;
        }
        const res = await uploadImageAsset(file);
        uploadedUrls.push(res.url);
      }

      if (uploadedUrls.length > 0) {
        setProdImagesList((prev) => {
          const next = [...prev];
          for (const url of uploadedUrls) {
            if (!next.includes(url)) next.push(url);
          }
          return next;
        });
        showToast(
          uploadedUrls.length === 1
            ? 'Foto adicionada com sucesso!'
            : `${uploadedUrls.length} fotos adicionadas com sucesso!`
        );
      }
    } catch (err: any) {
      const msg = err?.message || 'Erro ao enviar imagem para o servidor.';
      setProdMediaError((prev) => ({ ...prev, images: msg }));
      showToast(msg);
    } finally {
      setIsUploadingProdImages(false);
    }
  };

  const handleProdModalImagesUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    await uploadProductImageFiles(files);
  };

  const handleDropProdImages = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDraggingProdImages(false);
    const files = Array.from(e.dataTransfer.files || []);
    await uploadProductImageFiles(files);
  };

  const parseImageUrlsInput = (raw: string): string[] =>
    raw
      .split(/[\n,]+/)
      .map((u) => u.trim())
      .filter(Boolean);

  const handleAddProdImageUrl = () => {
    const candidates = parseImageUrlsInput(prodNewImageUrl);
    if (candidates.length === 0) {
      setProdMediaError((prev) => ({
        ...prev,
        images: 'Cole o link (URL) da foto antes de clicar em Adicionar.',
      }));
      return;
    }

    setProdMediaError((prev) => ({ ...prev, images: undefined }));
    setProdImagesList((prev) => {
      const next = [...prev];
      for (const url of candidates) {
        if (!next.includes(url)) next.push(url);
      }
      return next;
    });
    setProdNewImageUrl('');
    showToast(candidates.length === 1 ? 'Foto adicionada à galeria!' : `${candidates.length} fotos adicionadas à galeria!`);
  };

  const handleSetProdImageAsCover = (indexToPromote: number) => {
    if (indexToPromote <= 0) return;
    setProdImagesList((prev) => {
      const target = prev[indexToPromote];
      if (!target) return prev;
      return [target, ...prev.filter((_, idx) => idx !== indexToPromote)];
    });
    setProdImageLoadErrors({});
    showToast('Foto definida como capa principal.');
  };

  const handleRemoveProdImageUrl = (indexToRemove: number) => {
    setProdImagesList((prev) => prev.filter((_, idx) => idx !== indexToRemove));
    setProdImageLoadErrors({});
  };

  const handleCatModalImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploadingCatImage(true);
    setCatImageError(null);
    try {
      const res = await uploadImageAsset(file);
      setCatImage(res.url);
      showToast('Imagem da categoria carregada com sucesso!');
    } catch (err: any) {
      const msg = err?.message || 'Erro ao enviar imagem da categoria.';
      setCatImageError(msg);
      showToast(msg);
    } finally {
      setIsUploadingCatImage(false);
      e.target.value = '';
    }
  };

  const handleProductSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isUploadingProdImages || isUploadingProdSkp || isUploadingProd3d || isConvertingProdSkp) {
      showToast('Aguarde o término do envio ou conversão dos arquivos antes de salvar.');
      return;
    }

    const materialsArr = prodMaterials.split(',').map((m) => m.trim()).filter(Boolean);
    const finishesArr = prodFinishes.split(',').map((f) => f.trim()).filter(Boolean);

    const pendingUrls = parseImageUrlsInput(prodNewImageUrl);
    const imagesArr = [...prodImagesList];
    for (const url of pendingUrls) {
      if (!imagesArr.includes(url)) imagesArr.push(url);
    }

    if (imagesArr.length === 0) {
      setProdMediaError((prev) => ({
        ...prev,
        images: 'Envie ou adicione pelo menos uma foto do produto antes de salvar.',
      }));
      showToast('Adicione pelo menos uma foto do produto antes de salvar.');
      prodImagesSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }

    const dims = {
      widthCm: Number(prodWidth),
      heightCm: Number(prodHeight),
      depthCm: Number(prodDepth),
      seatHeightCm: prodSeatHeight ? Number(prodSeatHeight) : undefined,
    };

    const finalImages = imagesArr;

    if (editingProductId) {
      updateProduct(editingProductId, {
        code: prodCode,
        name: prodName,
        category: prodCategory,
        manufacturerId: prodManufacturerId,
        shortDescription: prodShortDesc,
        fullDescription: prodFullDesc,
        dimensions: dims,
        price: Number(prodPrice),
        materials: materialsArr,
        finishes: finishesArr,
        images: finalImages,
        sketchUpFileName: prodSkpName.trim(),
        sketchUpFileSize: prodSkpSize.trim(),
        sketchUpUrl: prodSkpUrl.trim(),
        model_3d_url: prodModel3dUrl.trim(),
        model_3d_format: prodModel3dFormat,
        model_3d_status: prodModel3dUrl.trim() ? prodModel3dStatus : 'none',
        leadTimeWeeks: Number(prodLeadTime),
        inStock: prodInStock,
      });
    } else {
      addProduct({
        code: prodCode,
        name: prodName,
        category: prodCategory,
        manufacturerId: prodManufacturerId,
        shortDescription: prodShortDesc,
        fullDescription: prodFullDesc,
        dimensions: dims,
        price: Number(prodPrice),
        materials: materialsArr,
        finishes: finishesArr,
        images: finalImages,
        sketchUpFileName: prodSkpName.trim() || undefined,
        sketchUpFileSize: prodSkpSize.trim() || undefined,
        sketchUpUrl: prodSkpUrl.trim() || undefined,
        model_3d_url: prodModel3dUrl.trim() || undefined,
        model_3d_format: prodModel3dUrl.trim() ? prodModel3dFormat : undefined,
        model_3d_status: prodModel3dUrl.trim() ? prodModel3dStatus : 'none',
        environment: 'living',
        style: 'contemporary',
        inStock: prodInStock,
        leadTimeWeeks: Number(prodLeadTime),
        published: true,
        featured: false,
      });
    }
    setProductModalOpen(false);
  };

  const handleBulkPriceSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    bulkUpdatePrices(Number(pricePercentage), priceCategoryTarget);
    setPriceModalOpen(false);
  };

  const handleUserSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createUser({
      name: userName,
      email: userEmail,
      phone: userPhone,
      role: userRole,
      company: userCompany || (userRole === 'sales' ? 'ORO casa Showroom Cuiabá' : undefined),
      caurcau: userCau || undefined,
      status: 'active',
    });
    setUserModalOpen(false);
    setUserName('');
    setUserEmail('');
    setUserPhone('');
    setUserCompany('');
    setUserCau('');
  };

  const openNewCategoryModal = () => {
    setEditingCategoryId(null);
    setCatName('');
    setCatSubtitle('');
    setCatDesc('');
    setCatImage('');
    setCatImageError(null);
    setCategoryModalOpen(true);
  };

  const openEditCategoryModal = (cat: CategoryInfo) => {
    setEditingCategoryId(cat.id);
    setCatName(cat.name);
    setCatSubtitle(cat.subtitle);
    setCatDesc(cat.description);
    setCatImage(cat.image || '');
    setCatImageError(null);
    setCategoryModalOpen(true);
  };

  const handleCategorySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isUploadingCatImage) {
      showToast('Aguarde o envio da imagem terminar antes de salvar.');
      return;
    }

    const trimmedImage = catImage.trim();

    if (editingCategoryId) {
      updateCategory(editingCategoryId, {
        name: catName.trim(),
        subtitle: catSubtitle.trim(),
        description: catDesc.trim(),
        image: trimmedImage,
      });
    } else {
      const baseSlug =
        catName
          .trim()
          .toLowerCase()
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-+|-+$/g, '') || 'categoria';
      const isDuplicate = categories.some((c) => c.id === baseSlug);
      const generatedId = (isDuplicate ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug) as ProductCategory;

      addCategory({
        id: generatedId,
        name: catName.trim(),
        subtitle: catSubtitle.trim(),
        description: catDesc.trim(),
        image: trimmedImage,
      });
    }
    setCategoryModalOpen(false);
  };

  const openNewManufacturerModal = () => {
    setEditingManufacturerId(null);
    setMfgName('');
    setMfgCountry('Brasil');
    setMfgCity('');
    setMfgBadge('Marcenaria Nobre');
    setMfgDesc('');
    setManufacturerModalOpen(true);
  };

  const openEditManufacturerModal = (m: Manufacturer) => {
    setEditingManufacturerId(m.id);
    setMfgName(m.name);
    setMfgCountry(m.country);
    setMfgCity(m.city);
    setMfgBadge(m.badge);
    setMfgDesc(m.description);
    setManufacturerModalOpen(true);
  };

  const handleManufacturerSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingManufacturerId) {
      updateManufacturer(editingManufacturerId, {
        name: mfgName,
        country: mfgCountry,
        city: mfgCity,
        badge: mfgBadge,
        description: mfgDesc,
      });
    } else {
      addManufacturer({
        id: `mfg-${Date.now()}`,
        name: mfgName,
        country: mfgCountry,
        city: mfgCity,
        badge: mfgBadge,
        description: mfgDesc,
      });
    }
    setManufacturerModalOpen(false);
  };

  const handleSettingsSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateOperationalSettings({
      defaultRtPercentage: Number(settingsRt),
      maxSalesDiscount: Number(settingsMaxDiscount),
      companyAddress: settingsAddress,
      companyCnpj: settingsCnpj,
      showroomPhone: settingsPhone,
      showroomEmail: settingsEmail,
      bankDetails: settingsBank,
    });
  };

  // Strict production access control: only the official admin account can view or operate the Admin Panel
  const isAdmin = currentUser?.role === 'admin';

  if (!isAdmin) {
    return (
      <div className="py-20 lg:py-28 bg-[#F7F6F2] min-h-[75vh] px-6 flex items-center justify-center">
        <div className="max-w-md w-full bg-white p-8 lg:p-10 rounded border border-[#D9D1C5]/80 shadow-xs text-center space-y-6">
          <div className="w-14 h-14 rounded-full bg-[#242424] text-[#A58A60] flex items-center justify-center mx-auto">
            <Shield className="w-6 h-6" />
          </div>

          <div className="space-y-2">
            <span className="text-[11px] uppercase tracking-[0.25em] text-[#8C734B] font-semibold">
              Área Restrita
            </span>
            <h1 className="font-serif text-2xl sm:text-3xl text-[#242424] font-normal">
              Acesso Exclusivo do Administrador
            </h1>
            <p className="text-sm text-[#5A5752] leading-relaxed">
              O Painel Administrativo da ORO CASA é restrito à conta oficial de administração. Faça login com as credenciais autorizadas para continuar.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => setCurrentView('login')}
              className="w-full sm:w-auto px-5 py-2.5 bg-[#242424] hover:bg-[#A58A60] text-white text-xs uppercase tracking-wider font-medium rounded transition-colors cursor-pointer"
            >
              Entrar como Administrador
            </button>
            <button
              type="button"
              onClick={() => setCurrentView('home')}
              className="w-full sm:w-auto px-5 py-2.5 border border-[#D9D1C5] hover:bg-[#F7F6F2] text-[#242424] text-xs uppercase tracking-wider font-medium rounded transition-colors cursor-pointer"
            >
              Voltar ao Início
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="py-8 lg:py-12 bg-[#F7F6F2] min-h-screen">
      <div className="max-w-7xl mx-auto px-6 space-y-6">

        {/* Top Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded border border-[#D9D1C5]/60 shadow-xs">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="p-1 rounded bg-[#242424] text-white">
                <Shield className="w-3.5 h-3.5" />
              </span>
              <span className="text-[10px] tracking-[0.25em] uppercase text-[#A58A60] font-semibold">
                Painel Administrativo ORO CASA
              </span>
            </div>
            <h1 className="font-serif text-3xl text-[#242424] font-normal">
              Controle Operacional & Curadoria
            </h1>
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            <button
              onClick={() => setCurrentView('admin-converter')}
              className="px-4 py-2 bg-[#A58A60] hover:bg-[#8F744D] text-white text-xs uppercase tracking-wider rounded font-medium flex items-center gap-2 shadow-xs transition-colors cursor-pointer"
              title="Abrir página do Conversor de Arquivos .SKP para .GLB"
            >
              <Box className="w-3.5 h-3.5" />
              <span>Conversor SKP → GLB</span>
            </button>
            <button
              onClick={() => setCurrentView('portal-dashboard')}
              className="px-4 py-2 border border-[#D9D1C5] hover:bg-[#F7F6F2] text-xs text-[#242424] rounded transition-colors cursor-pointer"
            >
              Ver como Arquiteto
            </button>
            <button
              onClick={() => setCurrentView('home')}
              className="px-4 py-2 bg-[#242424] text-white text-xs uppercase tracking-wider rounded font-medium hover:bg-[#A58A60] transition-colors cursor-pointer"
            >
              Ir ao Site Público
            </button>
          </div>
        </div>

        {/* Layout: Sidebar + Main Content */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Lateral Menu (3 cols) */}
          <div className="lg:col-span-3 bg-white p-4 rounded border border-[#D9D1C5]/60 shadow-xs space-y-1 text-xs">
            <button
              onClick={() => setActiveTab('dashboard')}
              className={`w-full text-left px-3.5 py-2.5 rounded font-medium transition-colors flex items-center justify-between cursor-pointer ${
                activeTab === 'dashboard' ? 'bg-[#242424] text-white' : 'text-[#77746F] hover:bg-[#F7F6F2]'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Building2 className="w-4 h-4" />
                <span>Visão Geral</span>
              </div>
            </button>

            <button
              onClick={() => setActiveTab('products')}
              className={`w-full text-left px-3.5 py-2.5 rounded font-medium transition-colors flex items-center justify-between cursor-pointer ${
                activeTab === 'products' ? 'bg-[#242424] text-white' : 'text-[#77746F] hover:bg-[#F7F6F2]'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Package className="w-4 h-4" />
                <span>Produtos & Tabela</span>
              </div>
              <span className="font-mono text-[10px] opacity-75">{products.length}</span>
            </button>

            <button
              onClick={() => setCurrentView('admin-converter')}
              className="w-full text-left px-3.5 py-2.5 rounded font-medium transition-colors flex items-center justify-between cursor-pointer text-[#A58A60] bg-[#FAF8F5] hover:bg-[#F2EDE4] border border-[#D9D1C5]/70"
              title="Abrir página do Conversor de Arquivos .SKP para .GLB"
            >
              <div className="flex items-center gap-2.5">
                <Sparkles className="w-4 h-4 text-[#A58A60]" />
                <span className="font-semibold">Conversor SKP → GLB</span>
              </div>
              <span className="px-1.5 py-0.5 rounded bg-[#A58A60] text-white font-mono text-[9px] uppercase tracking-wide">
                API
              </span>
            </button>

            <button
              onClick={() => setActiveTab('users')}
              className={`w-full text-left px-3.5 py-2.5 rounded font-medium transition-colors flex items-center justify-between cursor-pointer ${
                activeTab === 'users' ? 'bg-[#242424] text-white' : 'text-[#77746F] hover:bg-[#F7F6F2]'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Users className="w-4 h-4" />
                <span>Arquitetos & Equipe</span>
              </div>
              {pendingUsers.length > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-amber-500 text-white font-mono text-[9px]">
                  {pendingUsers.length}
                </span>
              )}
            </button>

            <button
              onClick={() => setActiveTab('quotes')}
              className={`w-full text-left px-3.5 py-2.5 rounded font-medium transition-colors flex items-center justify-between cursor-pointer ${
                activeTab === 'quotes' ? 'bg-[#242424] text-white' : 'text-[#77746F] hover:bg-[#F7F6F2]'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <FileText className="w-4 h-4" />
                <span>Supervisão Propostas</span>
              </div>
              <span className="font-mono text-[10px] opacity-75">{quotes.length}</span>
            </button>

            <button
              onClick={() => setActiveTab('categories')}
              className={`w-full text-left px-3.5 py-2.5 rounded font-medium transition-colors flex items-center justify-between cursor-pointer ${
                activeTab === 'categories' ? 'bg-[#242424] text-white' : 'text-[#77746F] hover:bg-[#F7F6F2]'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Layers className="w-4 h-4" />
                <span>Categorias de Linha</span>
              </div>
              <span className="font-mono text-[10px] opacity-75">{categories.length}</span>
            </button>

            <button
              onClick={() => setActiveTab('manufacturers')}
              className={`w-full text-left px-3.5 py-2.5 rounded font-medium transition-colors flex items-center justify-between cursor-pointer ${
                activeTab === 'manufacturers' ? 'bg-[#242424] text-white' : 'text-[#77746F] hover:bg-[#F7F6F2]'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Building2 className="w-4 h-4" />
                <span>Fabricantes & Ateliers</span>
              </div>
              <span className="font-mono text-[10px] opacity-75">{manufacturers.length}</span>
            </button>

            <button
              onClick={() => setActiveTab('settings')}
              className={`w-full text-left px-3.5 py-2.5 rounded font-medium transition-colors flex items-center justify-between cursor-pointer ${
                activeTab === 'settings' ? 'bg-[#242424] text-white' : 'text-[#77746F] hover:bg-[#F7F6F2]'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Settings className="w-4 h-4" />
                <span>Diretrizes & Políticas</span>
              </div>
            </button>
          </div>

          {/* Main Workspace (9 cols) */}
          <div className="lg:col-span-9 bg-white p-6 lg:p-8 rounded border border-[#D9D1C5]/60 shadow-xs space-y-6">
            {/* TAB: DASHBOARD */}
            {activeTab === 'dashboard' && (
              <div className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#F7F6F2] pb-4">
                  <div>
                    <h2 className="font-serif text-2xl text-[#242424]">Resumo da Operação</h2>
                    <p className="text-xs text-[#77746F]">Visão consolidada do catálogo de luxo, arquitetos credenciados e pipeline.</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={openNewProductModal}
                      className="px-3.5 py-2 bg-[#242424] hover:bg-[#A58A60] text-white text-xs uppercase tracking-wider rounded font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Novo Móvel</span>
                    </button>
                    <button
                      onClick={() => setPriceModalOpen(true)}
                      className="px-3.5 py-2 border border-[#D9D1C5] hover:border-[#242424] text-[#242424] text-xs uppercase tracking-wider rounded font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <DollarSign className="w-3.5 h-3.5 text-[#A58A60]" />
                      <span>Reajuste Tabela</span>
                    </button>
                  </div>
                </div>

                {/* KPI Metrics */}
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                  <div className="p-4 bg-[#F7F6F2] rounded border border-[#D9D1C5]/40 space-y-1">
                    <span className="text-[10px] uppercase tracking-wider text-[#77746F]">Catálogo</span>
                    <div className="font-serif text-2xl text-[#242424] font-normal">{kpis.totalProducts} peças</div>
                    <div className="text-[11px] text-[#A58A60]">{kpis.activeProducts} ativas na vitrine</div>
                  </div>

                  <div className="p-4 bg-[#F7F6F2] rounded border border-[#D9D1C5]/40 space-y-1">
                    <span className="text-[10px] uppercase tracking-wider text-[#77746F]">Profissionais</span>
                    <div className="font-serif text-2xl text-[#242424] font-normal">{kpis.totalUsers} parceiros</div>
                    <div className="text-[11px] text-amber-700">{kpis.pendingApprovals} pendentes CAU</div>
                  </div>

                  <div className="p-4 bg-[#F7F6F2] rounded border border-[#D9D1C5]/40 space-y-1">
                    <span className="text-[10px] uppercase tracking-wider text-[#77746F]">Pipeline Emitido</span>
                    <div className="font-serif text-2xl text-[#242424] font-normal font-mono">{formatBRL(kpis.pipelineValue)}</div>
                    <div className="text-[11px] text-emerald-700">{kpis.totalQuotes} propostas ativas</div>
                  </div>

                  <div className="p-4 bg-[#F7F6F2] rounded border border-[#D9D1C5]/40 space-y-1">
                    <span className="text-[10px] uppercase tracking-wider text-[#77746F]">Ticket Médio</span>
                    <div className="font-serif text-2xl text-[#242424] font-normal font-mono">{formatBRL(kpis.averageTicket)}</div>
                    <div className="text-[11px] text-[#77746F]">Por especificação</div>
                  </div>
                </div>

                {/* Pending approvals alert */}
                {pendingUsers.length > 0 && (
                  <div className="p-5 bg-amber-50/70 border border-amber-200 rounded space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-amber-900 flex items-center gap-1.5">
                        <UserCheck className="w-4 h-4 text-amber-700" />
                        {pendingUsers.length} Arquiteto(s) aguardando validação cadastral de CAU/CREA
                      </span>
                      <button
                        onClick={() => setActiveTab('users')}
                        className="text-xs text-amber-900 underline font-medium cursor-pointer"
                      >
                        Avaliar Todos
                      </button>
                    </div>
                    <div className="divide-y divide-amber-200/50 text-xs">
                      {pendingUsers.map((u) => (
                        <div key={u.id} className="py-2.5 flex items-center justify-between gap-4">
                          <div>
                            <strong className="text-amber-950">{u.name}</strong> ({u.company || 'Autônomo'}) · Registro:{' '}
                            <span className="font-mono font-medium">{u.caurcau || 'Não informado'}</span>
                            <div className="text-[11px] text-amber-800">{u.email} · {u.phone}</div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              onClick={() => approveUser(u.id)}
                              className="px-3 py-1 bg-emerald-700 text-white rounded text-[11px] font-medium hover:bg-emerald-800 cursor-pointer"
                            >
                              Aprovar Credenciamento
                            </button>
                            <button
                              onClick={() => blockUser(u.id)}
                              className="px-3 py-1 bg-stone-300 text-stone-800 rounded text-[11px] hover:bg-stone-400 cursor-pointer"
                            >
                              Recusar
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Recent Quotes Quick Table */}
                <div className="space-y-3 pt-2">
                  <div className="flex items-center justify-between">
                    <h3 className="font-serif text-lg text-[#242424]">Últimos Orçamentos Emitidos</h3>
                    <button
                      onClick={() => setActiveTab('quotes')}
                      className="text-xs text-[#A58A60] hover:underline cursor-pointer"
                    >
                      Ver todos ({quotes.length})
                    </button>
                  </div>
                  <div className="overflow-x-auto border border-[#D9D1C5]/40 rounded">
                    <table className="w-full text-xs">
                      <thead>
                        <tr className="bg-[#F7F6F2] text-[#77746F] uppercase text-[10px] tracking-wider border-b border-[#D9D1C5]/40">
                          <th className="p-2.5 text-left">Código</th>
                          <th className="p-2.5 text-left">Cliente</th>
                          <th className="p-2.5 text-left">Arquiteto</th>
                          <th className="p-2.5 text-right">Valor Líquido</th>
                          <th className="p-2.5 text-center">Status</th>
                          <th className="p-2.5 text-center">Ações</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#F7F6F2]">
                        {quotes.slice(0, 4).map((q) => (
                          <tr key={q.id} className="hover:bg-[#F7F6F2]/30">
                            <td className="p-2.5 font-mono font-semibold text-[#242424]">{q.code}</td>
                            <td className="p-2.5 text-[#242424]">{q.clientName}</td>
                            <td className="p-2.5 text-[#77746F]">{q.architectName}</td>
                            <td className="p-2.5 text-right font-mono font-semibold text-[#242424]">{formatBRL(q.grandTotal)}</td>
                            <td className="p-2.5 text-center">
                              <span className="px-2 py-0.5 rounded text-[10px] uppercase bg-stone-100 text-[#242424] font-medium">
                                {q.status}
                              </span>
                            </td>
                            <td className="p-2.5 text-center">
                              <button
                                onClick={() => navigateToQuote(q.id)}
                                className="text-[11px] text-[#A58A60] hover:underline cursor-pointer"
                              >
                                Visualizar
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* TAB: PRODUCTS */}
            {activeTab === 'products' && (
              <div className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#F7F6F2] pb-4">
                  <div>
                    <h2 className="font-serif text-2xl text-[#242424]">Mobiliário Solto & Tabela de Preços</h2>
                    <p className="text-xs text-[#77746F]">Gerencie preços de tabela, especificações técnicas, modelos 3D (.SKP) e publicação.</p>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      onClick={() => setPriceModalOpen(true)}
                      className="px-3.5 py-2.5 border border-[#D9D1C5] hover:border-[#242424] text-[#242424] text-xs uppercase tracking-wider rounded font-medium transition-colors flex items-center gap-1.5 cursor-pointer"
                      title="Reajuste percentual de tabela por categoria ou global"
                    >
                      <DollarSign className="w-3.5 h-3.5 text-[#A58A60]" />
                      <span>Reajustar Tabela</span>
                    </button>
                    <button
                      onClick={openNewProductModal}
                      className="px-4 py-2.5 bg-[#242424] hover:bg-[#A58A60] text-white text-xs uppercase tracking-wider rounded font-medium transition-colors flex items-center gap-2 cursor-pointer shadow-xs"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Cadastrar Novo Móvel</span>
                    </button>
                  </div>
                </div>

                {/* Search & Filters */}
                <div className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#77746F]" />
                      <input
                        type="text"
                        value={productSearch}
                        onChange={(e) => setProductSearch(e.target.value)}
                        placeholder="Buscar por nome, código ou material..."
                        className="w-full pl-9 pr-3 py-2 bg-[#F7F6F2] border border-[#D9D1C5] rounded text-xs text-[#242424]"
                      />
                    </div>

                    <div>
                      <select
                        value={productCategoryFilter}
                        onChange={(e) => setProductCategoryFilter(e.target.value)}
                        className="w-full p-2 bg-[#F7F6F2] border border-[#D9D1C5] rounded text-xs text-[#242424]"
                      >
                        <option value="all">Todas as Categorias</option>
                        {categories.map((c) => (
                          <option key={c.id} value={c.id}>{c.name}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <select
                        value={productStatusFilter}
                        onChange={(e) => setProductStatusFilter(e.target.value as any)}
                        className="w-full p-2 bg-[#F7F6F2] border border-[#D9D1C5] rounded text-xs text-[#242424]"
                      >
                        <option value="all">Todos os Status</option>
                        <option value="published">Apenas Publicados</option>
                        <option value="hidden">Apenas Ocultos / Rascunhos</option>
                        <option value="inStock">Apenas Pronta Entrega</option>
                      </select>
                    </div>
                  </div>

                  {/* Checkboxes de 3D e .SKP */}
                  <div className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-2.5 bg-[#F7F6F2]/80 border border-[#D9D1C5]/70 rounded text-xs">
                    <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                      <span className="text-[10px] uppercase tracking-wider font-semibold text-[#77746F]">
                        Arquivos 3D:
                      </span>

                      <label className="inline-flex items-center gap-2 cursor-pointer text-[#242424] select-none">
                        <input
                          type="checkbox"
                          checked={filterWith3d}
                          onChange={(e) => {
                            const checked = e.target.checked;
                            setFilterWith3d(checked);
                            if (checked) setFilterWithout3d(false);
                          }}
                          className="w-3.5 h-3.5 rounded border-[#D9D1C5] accent-[#242424] cursor-pointer"
                        />
                        <span>Com visualização 3D</span>
                      </label>

                      <label className="inline-flex items-center gap-2 cursor-pointer text-[#242424] select-none">
                        <input
                          type="checkbox"
                          checked={filterWithout3d}
                          onChange={(e) => {
                            const checked = e.target.checked;
                            setFilterWithout3d(checked);
                            if (checked) setFilterWith3d(false);
                          }}
                          className="w-3.5 h-3.5 rounded border-[#D9D1C5] accent-[#242424] cursor-pointer"
                        />
                        <span>Sem visualização 3D</span>
                      </label>

                      <span className="hidden sm:inline-block h-3.5 w-px bg-[#D9D1C5]" />

                      <label className="inline-flex items-center gap-2 cursor-pointer text-[#242424] select-none">
                        <input
                          type="checkbox"
                          checked={filterWithSkp}
                          onChange={(e) => {
                            const checked = e.target.checked;
                            setFilterWithSkp(checked);
                            if (checked) setFilterWithoutSkp(false);
                          }}
                          className="w-3.5 h-3.5 rounded border-[#D9D1C5] accent-[#242424] cursor-pointer"
                        />
                        <span>Com arquivo .SKP</span>
                      </label>

                      <label className="inline-flex items-center gap-2 cursor-pointer text-[#242424] select-none">
                        <input
                          type="checkbox"
                          checked={filterWithoutSkp}
                          onChange={(e) => {
                            const checked = e.target.checked;
                            setFilterWithoutSkp(checked);
                            if (checked) setFilterWithSkp(false);
                          }}
                          className="w-3.5 h-3.5 rounded border-[#D9D1C5] accent-[#242424] cursor-pointer"
                        />
                        <span>Sem arquivo .SKP</span>
                      </label>
                    </div>

                    <div className="flex items-center gap-3 text-[11px] text-[#77746F]">
                      <span>
                        {filteredProducts.length} de {products.length} móveis
                      </span>
                      {(filterWith3d || filterWithout3d || filterWithSkp || filterWithoutSkp) && (
                        <button
                          type="button"
                          onClick={() => {
                            setFilterWith3d(false);
                            setFilterWithout3d(false);
                            setFilterWithSkp(false);
                            setFilterWithoutSkp(false);
                          }}
                          className="text-[#8C734B] hover:text-[#242424] font-medium underline cursor-pointer"
                        >
                          Limpar
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Table */}
                <div className="overflow-x-auto border border-[#D9D1C5]/40 rounded">
                  <table className="w-full text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-[#D9D1C5]/50 bg-[#F7F6F2]/70 text-[#77746F] uppercase text-[10px] tracking-wider">
                        <th className="p-3 text-left">Foto & Móvel</th>
                        <th className="p-3 text-left">Código</th>
                        <th className="p-3 text-left">Categoria</th>
                        <th className="p-3 text-right">Preço de Tabela</th>
                        <th className="p-3 text-center">Disponibilidade</th>
                        <th className="p-3 text-center">Visibilidade</th>
                        <th className="p-3 text-center">Ações</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F7F6F2]">
                      {filteredProducts.map((p) => {
                        const cat = categories.find((c) => c.id === p.category);
                        const has3D = p.model_3d_status === 'ready' || Boolean(p.model_3d_url);
                        const hasSkp = Boolean(p.sketchUpUrl || p.sketchUpFileName);
                        return (
                          <tr key={p.id} className="hover:bg-[#F7F6F2]/30 transition-colors">
                            <td className="p-3">
                              <div className="flex items-center gap-3">
                                <img
                                  src={getThumbnailUrl(p.images[0], 'card')}
                                  alt={p.name}
                                  referrerPolicy="no-referrer"
                                  loading="lazy"
                                  decoding="async"
                                  className="w-12 h-12 rounded object-cover bg-[#EFECE6] shrink-0 border border-[#D9D1C5]/40"
                                />
                                <div className="space-y-0.5">
                                  <div className="font-semibold text-[#242424]">{p.name}</div>
                                  <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-[#77746F]">
                                    <span>{formatDimensions(p.dimensions)}</span>
                                    {has3D && (
                                      <span className="px-1.5 py-0.5 rounded bg-[#FAF8F5] text-[#8C734B] border border-[#D9D1C5] font-medium">
                                        3D {p.model_3d_format ? p.model_3d_format.toUpperCase() : ''}
                                      </span>
                                    )}
                                    {hasSkp && (
                                      <span className="px-1.5 py-0.5 rounded bg-stone-100 text-[#5A5752] border border-stone-200 font-mono">
                                        .SKP
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </div>
                            </td>

                            <td className="p-3 font-mono text-[#77746F]">{p.code}</td>

                            <td className="p-3 text-[#242424]">{cat?.name || p.category}</td>

                            <td className="p-3 text-right font-mono font-semibold text-[#242424] tabular-nums">
                              {formatBRL(p.price)}
                            </td>

                            <td className="p-3 text-center">
                              {p.inStock ? (
                                <span className="px-2 py-0.5 rounded text-[10px] bg-emerald-50 text-emerald-800 border border-emerald-200">
                                  Pronta Entrega
                                </span>
                              ) : (
                                <span className="px-2 py-0.5 rounded text-[10px] bg-stone-100 text-stone-600">
                                  {p.leadTimeWeeks} sem. produção
                                </span>
                              )}
                            </td>

                            <td className="p-3 text-center">
                              <button
                                onClick={() => togglePublishProduct(p.id)}
                                className={`px-2.5 py-1 rounded text-[10px] uppercase tracking-wider font-medium cursor-pointer transition-colors flex items-center gap-1 mx-auto ${
                                  p.published
                                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100'
                                    : 'bg-stone-100 text-stone-600 border border-stone-200 hover:bg-stone-200'
                                }`}
                                title={p.published ? 'Clique para ocultar da vitrine pública' : 'Clique para publicar na vitrine'}
                              >
                                {p.published ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                                <span>{p.published ? 'Publicado' : 'Oculto'}</span>
                              </button>
                            </td>

                            <td className="p-3 text-center">
                              <div className="flex items-center justify-center gap-1.5">
                                {has3D && (
                                  <button
                                    onClick={() => handleOpen3dPreview(p)}
                                    className="p-1.5 text-[#A58A60] hover:text-[#242424] rounded hover:bg-[#F7F6F2] cursor-pointer"
                                    title="Visualizar prévia 3D"
                                  >
                                    <Box className="w-3.5 h-3.5" />
                                  </button>
                                )}
                                <button
                                  onClick={() => navigateToProduct(p.id)}
                                  className="p-1.5 text-[#77746F] hover:text-[#242424] rounded hover:bg-[#F7F6F2] cursor-pointer"
                                  title="Ver no catálogo"
                                >
                                  <ExternalLink className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() => openEditProductModal(p)}
                                  className="p-1.5 text-[#77746F] hover:text-[#242424] rounded hover:bg-[#F7F6F2] cursor-pointer"
                                  title="Editar produto, fotos, .SKP e 3D"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() => {
                                    setConfirmState({
                                      title: 'Excluir produto do catálogo',
                                      message: `Tem certeza que deseja remover o móvel "${p.name}" (${p.code}) do catálogo?`,
                                      confirmLabel: 'Excluir Produto',
                                      variant: 'danger',
                                      onConfirm: async () => {
                                        await deleteProduct(p.id);
                                        setConfirmState(null);
                                      },
                                    });
                                  }}
                                  className="p-1.5 text-gray-400 hover:text-red-600 rounded hover:bg-red-50 cursor-pointer"
                                  title="Excluir produto"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                      {filteredProducts.length === 0 && (
                        <tr>
                          <td colSpan={7} className="p-8 text-center text-xs text-[#77746F]">
                            Nenhum móvel encontrado com os filtros selecionados.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* TAB: USERS & ARCHITECTS */}
            {activeTab === 'users' && (
              <div className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#F7F6F2] pb-4">
                  <div>
                    <h2 className="font-serif text-2xl text-[#242424]">Arquitetos, Vendedores & Permissões</h2>
                    <p className="text-xs text-[#77746F]">Aprovação de credenciamentos profissionais, concessão de papéis e controle de acesso.</p>
                  </div>
                  <button
                    onClick={() => setUserModalOpen(true)}
                    className="px-4 py-2.5 bg-[#242424] hover:bg-[#A58A60] text-white text-xs uppercase tracking-wider rounded font-medium transition-colors flex items-center gap-2 cursor-pointer shadow-xs"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Cadastrar Usuário</span>
                  </button>
                </div>

                {/* Filters */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#77746F]" />
                    <input
                      type="text"
                      value={userSearch}
                      onChange={(e) => setUserSearch(e.target.value)}
                      placeholder="Buscar por nome, e-mail ou CAU..."
                      className="w-full pl-9 pr-3 py-2 bg-[#F7F6F2] border border-[#D9D1C5] rounded text-xs text-[#242424]"
                    />
                  </div>

                  <div>
                    <select
                      value={userRoleFilter}
                      onChange={(e) => setUserRoleFilter(e.target.value)}
                      className="w-full p-2 bg-[#F7F6F2] border border-[#D9D1C5] rounded text-xs text-[#242424]"
                    >
                      <option value="all">Todos os Papéis</option>
                      <option value="architect">Arquitetos Credenciados</option>
                      <option value="sales">Vendedores & Consultores</option>
                      <option value="admin">Administradores</option>
                    </select>
                  </div>

                  <div>
                    <select
                      value={userStatusFilter}
                      onChange={(e) => setUserStatusFilter(e.target.value)}
                      className="w-full p-2 bg-[#F7F6F2] border border-[#D9D1C5] rounded text-xs text-[#242424]"
                    >
                      <option value="all">Todos os Status</option>
                      <option value="active">Ativos</option>
                      <option value="pending_approval">Pendentes de Aprovação</option>
                      <option value="blocked">Bloqueados</option>
                    </select>
                  </div>
                </div>

                <div className="overflow-x-auto border border-[#D9D1C5]/40 rounded">
                  <table className="w-full text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-[#D9D1C5]/50 bg-[#F7F6F2]/70 text-[#77746F] uppercase text-[10px] tracking-wider">
                        <th className="p-3 text-left">Nome / Contato</th>
                        <th className="p-3 text-left">Empresa / CAU</th>
                        <th className="p-3 text-left">Papel Atual</th>
                        <th className="p-3 text-center">Status</th>
                        <th className="p-3 text-center">Ações de Acesso</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F7F6F2]">
                      {filteredUsers.map((u) => (
                        <tr key={u.id} className="hover:bg-[#F7F6F2]/30">
                          <td className="p-3">
                            <div className="font-semibold text-[#242424]">{u.name}</div>
                            <div className="text-[11px] text-[#77746F]">{u.email} · {u.phone}</div>
                          </td>

                          <td className="p-3">
                            <div className="text-[#242424]">{u.company || 'Autônomo'}</div>
                            {u.caurcau && (
                              <div className="text-[10px] text-[#A58A60] font-mono">{u.caurcau}</div>
                            )}
                          </td>

                          <td className="p-3">
                            {u.role === 'admin' ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#242424] text-[#F7F6F2] text-[10px] uppercase tracking-wider font-medium">
                                <Shield className="w-3 h-3 text-[#A58A60]" />
                                Administrador
                              </span>
                            ) : (
                              <select
                                value={u.role}
                                onChange={(e) => updateUserRole(u.id, e.target.value as UserRole)}
                                disabled={u.id === currentUser?.id}
                                className="p-1 bg-[#F7F6F2] border border-[#D9D1C5] rounded text-[11px] text-[#242424] cursor-pointer"
                                title="Alterar permissão do usuário"
                              >
                                <option value="architect">Arquiteto</option>
                                <option value="sales">Vendedor</option>
                              </select>
                            )}
                          </td>

                          <td className="p-3 text-center">
                            {u.status === 'active' && (
                              <span className="px-2 py-0.5 rounded text-[10px] uppercase bg-emerald-50 text-emerald-800 border border-emerald-200">
                                Ativo
                              </span>
                            )}
                            {u.status === 'pending_approval' && (
                              <span className="px-2 py-0.5 rounded text-[10px] uppercase bg-amber-50 text-amber-800 border border-amber-200 font-medium">
                                Pendente CAU
                              </span>
                            )}
                            {u.status === 'blocked' && (
                              <span className="px-2 py-0.5 rounded text-[10px] uppercase bg-red-50 text-red-800 border border-red-200">
                                Bloqueado
                              </span>
                            )}
                          </td>

                          <td className="p-3 text-center">
                            <div className="flex items-center justify-center gap-2">
                              {u.status === 'pending_approval' && (
                                <button
                                  onClick={() => approveUser(u.id)}
                                  className="px-2.5 py-1 bg-emerald-700 hover:bg-emerald-800 text-white rounded text-[11px] font-medium cursor-pointer"
                                >
                                  Aprovar
                                </button>
                              )}
                              {u.status === 'active' && u.role !== 'admin' && (
                                <button
                                  onClick={() => blockUser(u.id)}
                                  className="p-1 text-gray-400 hover:text-red-600 rounded hover:bg-red-50 cursor-pointer"
                                  title="Bloquear usuário"
                                >
                                  <UserX className="w-3.5 h-3.5" />
                                </button>
                              )}
                              {u.status === 'blocked' && (
                                <button
                                  onClick={() => approveUser(u.id)}
                                  className="p-1 text-gray-400 hover:text-emerald-700 rounded hover:bg-emerald-50 cursor-pointer"
                                  title="Reativar usuário"
                                >
                                  <UserCheck className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* TAB: SUPERVISION OF QUOTES */}
            {activeTab === 'quotes' && (
              <div className="space-y-6">
                <div className="border-b border-[#F7F6F2] pb-4">
                  <h2 className="font-serif text-2xl text-[#242424]">Supervisão de Orçamentos Comerciais</h2>
                  <p className="text-xs text-[#77746F]">Auditoria de propostas emitidas por escritórios parceiros e consultoria de vendas ORO CASA.</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#77746F]" />
                    <input
                      type="text"
                      value={quoteSearch}
                      onChange={(e) => setQuoteSearch(e.target.value)}
                      placeholder="Buscar por código, cliente ou arquiteto..."
                      className="w-full pl-9 pr-3 py-2 bg-[#F7F6F2] border border-[#D9D1C5] rounded text-xs text-[#242424]"
                    />
                  </div>

                  <div>
                    <select
                      value={quoteStatusFilter}
                      onChange={(e) => setQuoteStatusFilter(e.target.value)}
                      className="w-full p-2 bg-[#F7F6F2] border border-[#D9D1C5] rounded text-xs text-[#242424]"
                    >
                      <option value="all">Todos os Status</option>
                      <option value="draft">Rascunho</option>
                      <option value="sent">Enviado</option>
                      <option value="negotiation">Em Negociação</option>
                      <option value="approved">Aprovado / Fechado</option>
                      <option value="rejected">Recusado</option>
                    </select>
                  </div>
                </div>

                <div className="overflow-x-auto border border-[#D9D1C5]/40 rounded">
                  <table className="w-full text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-[#D9D1C5]/50 bg-[#F7F6F2]/70 text-[#77746F] uppercase text-[10px] tracking-wider">
                        <th className="p-3 text-left">Código</th>
                        <th className="p-3 text-left">Cliente / Projeto</th>
                        <th className="p-3 text-left">Arquiteto</th>
                        <th className="p-3 text-left">Status da Proposta</th>
                        <th className="p-3 text-right">Total Líquido</th>
                        <th className="p-3 text-center">Ações</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F7F6F2]">
                      {filteredQuotes.map((q) => (
                        <tr key={q.id} className="hover:bg-[#F7F6F2]/30">
                          <td className="p-3 font-mono font-semibold text-[#242424]">{q.code}</td>
                          <td className="p-3">
                            <div className="text-[#242424] font-medium">{q.clientName}</div>
                            {q.projectName && <div className="text-[10px] text-[#77746F]">{q.projectName}</div>}
                          </td>
                          <td className="p-3 text-[#77746F]">{q.architectName}</td>
                          <td className="p-3">
                            <select
                              value={q.status}
                              onChange={(e) => updateQuoteStatus(q.id, e.target.value as QuoteStatus)}
                              className="p-1 bg-[#F7F6F2] border border-[#D9D1C5] rounded text-[11px] text-[#242424] uppercase tracking-wider cursor-pointer"
                            >
                              <option value="draft">Rascunho</option>
                              <option value="sent">Enviado</option>
                              <option value="negotiation">Negociação</option>
                              <option value="approved">Aprovado</option>
                              <option value="rejected">Recusado</option>
                            </select>
                          </td>
                          <td className="p-3 text-right font-mono font-semibold text-[#242424] tabular-nums">
                            {formatBRL(q.grandTotal)}
                          </td>
                          <td className="p-3 text-center">
                            <button
                              onClick={() => navigateToQuote(q.id)}
                              className="px-3 py-1 bg-[#242424] hover:bg-[#A58A60] text-white rounded text-[11px] transition-colors cursor-pointer"
                            >
                              Ver Proposta
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* TAB: CATEGORIES */}
            {activeTab === 'categories' && (
              <div className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#F7F6F2] pb-4">
                  <div>
                    <h2 className="font-serif text-2xl text-[#242424]">Categorias Principais</h2>
                    <p className="text-xs text-[#77746F]">Estrutura taxonômica do catálogo ORO CASA.</p>
                  </div>
                  <button
                    onClick={openNewCategoryModal}
                    className="px-4 py-2.5 bg-[#242424] hover:bg-[#A58A60] text-white text-xs uppercase tracking-wider rounded font-medium transition-colors flex items-center gap-2 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Nova Categoria</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {categories.map((c) => {
                    const count = products.filter((p) => p.category === c.id).length;
                    return (
                      <div key={c.id} className="p-5 rounded border border-[#D9D1C5]/50 bg-[#F7F6F2] space-y-3 relative group">
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex items-start gap-3 min-w-0">
                            {c.image ? (
                              <div className="w-14 h-14 rounded overflow-hidden border border-[#D9D1C5] bg-[#EFECE6] shrink-0">
                                <img
                                  src={c.image}
                                  alt={c.name}
                                  referrerPolicy="no-referrer"
                                  className="w-full h-full object-cover"
                                />
                              </div>
                            ) : (
                              <div className="w-14 h-14 rounded border border-dashed border-[#D9D1C5] bg-[#EFECE6] shrink-0 flex items-center justify-center text-[10px] text-[#77746F]">
                                Sem foto
                              </div>
                            )}
                            <div className="min-w-0">
                              <span className="text-[10px] uppercase tracking-wider text-[#A58A60] font-mono">
                                {count} {count === 1 ? 'móvel' : 'móveis'} cadastrados
                              </span>
                              <h4 className="font-serif text-lg text-[#242424] truncate">{c.name}</h4>
                              <p className="text-xs text-[#77746F] font-light">{c.subtitle}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              onClick={() => openEditCategoryModal(c)}
                              className="p-1 text-[#77746F] hover:text-[#242424] cursor-pointer"
                              title="Editar Categoria"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            {categories.length > 1 && (
                              <button
                                onClick={() => {
                                  setConfirmState({
                                    title: 'Excluir categoria',
                                    message: `Tem certeza que deseja remover a categoria "${c.name}"?`,
                                    confirmLabel: 'Excluir Categoria',
                                    variant: 'danger',
                                    onConfirm: async () => {
                                      await deleteCategory(c.id);
                                      setConfirmState(null);
                                    },
                                  });
                                }}
                                className="p-1 text-gray-400 hover:text-red-600 cursor-pointer"
                                title="Excluir Categoria"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                        <p className="text-[11px] text-[#77746F] leading-relaxed">{c.description}</p>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* TAB: MANUFACTURERS */}
            {activeTab === 'manufacturers' && (
              <div className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#F7F6F2] pb-4">
                  <div>
                    <h2 className="font-serif text-2xl text-[#242424]">Fabricantes & Ateliers Parceiros</h2>
                    <p className="text-xs text-[#77746F]">Oficinas artesanais de alta marcenaria, mármores e estofaria sob medida.</p>
                  </div>
                  <button
                    onClick={openNewManufacturerModal}
                    className="px-4 py-2.5 bg-[#242424] hover:bg-[#A58A60] text-white text-xs uppercase tracking-wider rounded font-medium transition-colors flex items-center gap-2 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Novo Atelier Parceiro</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {manufacturers.map((m) => {
                    const count = products.filter((p) => p.manufacturerId === m.id).length;
                    return (
                      <div key={m.id} className="p-5 rounded border border-[#D9D1C5]/50 bg-[#F7F6F2] space-y-2 flex flex-col justify-between">
                        <div className="space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[10px] uppercase tracking-wider text-[#A58A60] font-semibold">{m.badge}</span>
                            <div className="flex items-center gap-1">
                              <button
                                onClick={() => openEditManufacturerModal(m)}
                                className="p-1 text-[#77746F] hover:text-[#242424] cursor-pointer"
                                title="Editar"
                              >
                                <Edit3 className="w-3 h-3" />
                              </button>
                              {manufacturers.length > 1 && (
                                <button
                                  onClick={() => {
                                    setConfirmState({
                                      title: 'Excluir fabricante',
                                      message: `Tem certeza que deseja remover o fabricante "${m.name}"?`,
                                      confirmLabel: 'Excluir Fabricante',
                                      variant: 'danger',
                                      onConfirm: async () => {
                                        await deleteManufacturer(m.id);
                                        setConfirmState(null);
                                      },
                                    });
                                  }}
                                  className="p-1 text-gray-400 hover:text-red-600 cursor-pointer"
                                  title="Excluir"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              )}
                            </div>
                          </div>
                          <h4 className="font-serif text-lg text-[#242424]">{m.name}</h4>
                          <div className="text-[11px] text-[#77746F]">{m.city}, {m.country}</div>
                          <p className="text-xs text-[#77746F] font-light leading-relaxed">{m.description}</p>
                        </div>
                        <div className="pt-3 border-t border-[#D9D1C5]/40 text-[10px] text-[#A58A60] font-mono">
                          {count} {count === 1 ? 'móvel associado' : 'móveis associados'}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* TAB: OPERATIONAL SETTINGS & POLICIES */}
            {activeTab === 'settings' && (
              <div className="space-y-6">
                <div className="border-b border-[#F7F6F2] pb-4">
                  <h2 className="font-serif text-2xl text-[#242424]">Diretrizes & Políticas Comerciais</h2>
                  <p className="text-xs text-[#77746F]">Regras de reserva técnica (RT), teto de descontos comerciais e dados cadastrais da flagship.</p>
                </div>

                <form onSubmit={handleSettingsSubmit} className="space-y-5 text-xs max-w-2xl">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="block uppercase text-[#77746F] font-medium tracking-wider">
                        Comissão Padrão de RT do Arquiteto (%) *
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={30}
                        required
                        value={settingsRt}
                        onChange={(e) => setSettingsRt(Number(e.target.value))}
                        className="w-full p-2.5 bg-[#F7F6F2] border border-[#D9D1C5] rounded font-mono text-[#242424]"
                      />
                      <span className="text-[10px] text-[#77746F]">
                        Percentual padrão calculado sobre o valor líquido faturado.
                      </span>
                    </div>

                    <div className="space-y-1">
                      <label className="block uppercase text-[#77746F] font-medium tracking-wider">
                        Desconto Máximo Autorizado para Vendedores (%) *
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={40}
                        required
                        value={settingsMaxDiscount}
                        onChange={(e) => setSettingsMaxDiscount(Number(e.target.value))}
                        className="w-full p-2.5 bg-[#F7F6F2] border border-[#D9D1C5] rounded font-mono text-[#242424]"
                      />
                      <span className="text-[10px] text-[#77746F]">
                        Descontos acima deste teto requerem aprovação da diretoria.
                      </span>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="block uppercase text-[#77746F] font-medium tracking-wider">
                      Endereço da Flagship ORO CASA *
                    </label>
                    <input
                      type="text"
                      required
                      value={settingsAddress}
                      onChange={(e) => setSettingsAddress(e.target.value)}
                      className="w-full p-2.5 bg-[#F7F6F2] border border-[#D9D1C5] rounded text-[#242424]"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="space-y-1">
                      <label className="block uppercase text-[#77746F] font-medium tracking-wider">CNPJ *</label>
                      <input
                        type="text"
                        required
                        value={settingsCnpj}
                        onChange={(e) => setSettingsCnpj(e.target.value)}
                        className="w-full p-2.5 bg-[#F7F6F2] border border-[#D9D1C5] rounded text-[#242424] font-mono"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="block uppercase text-[#77746F] font-medium tracking-wider">Telefone Showroom *</label>
                      <input
                        type="text"
                        required
                        value={settingsPhone}
                        onChange={(e) => setSettingsPhone(e.target.value)}
                        className="w-full p-2.5 bg-[#F7F6F2] border border-[#D9D1C5] rounded text-[#242424]"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="block uppercase text-[#77746F] font-medium tracking-wider">E-mail Corporativo *</label>
                      <input
                        type="email"
                        required
                        value={settingsEmail}
                        onChange={(e) => setSettingsEmail(e.target.value)}
                        className="w-full p-2.5 bg-[#F7F6F2] border border-[#D9D1C5] rounded text-[#242424]"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="block uppercase text-[#77746F] font-medium tracking-wider">
                      Dados Bancários & Chave PIX da Empresa (Impresso no PDF das Propostas) *
                    </label>
                    <textarea
                      rows={2}
                      required
                      value={settingsBank}
                      onChange={(e) => setSettingsBank(e.target.value)}
                      className="w-full p-2.5 bg-[#F7F6F2] border border-[#D9D1C5] rounded text-[#242424]"
                    />
                  </div>

                  <div className="pt-2">
                    <button
                      type="submit"
                      className="px-6 py-2.5 bg-[#242424] hover:bg-[#A58A60] text-white uppercase tracking-wider font-medium rounded transition-colors cursor-pointer"
                    >
                      Salvar Diretrizes Operacionais
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* MODAL 1: Product Create/Edit */}
      {productModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-3 sm:p-5"
          onMouseDown={(e) => {
            productModalBackdropDownRef.current = e.target === e.currentTarget;
          }}
          onClick={(e) => {
            if (productModalBackdropDownRef.current && e.target === e.currentTarget) {
              setProductModalOpen(false);
            }
            productModalBackdropDownRef.current = false;
          }}
        >
          <div className="bg-white rounded-xl max-w-2xl w-full max-h-[90vh] flex flex-col border border-[#D9D1C5] shadow-2xl overflow-hidden">
            <div className="px-6 py-4 flex items-center justify-between border-b border-[#D9D1C5]/60 shrink-0 bg-white">
              <h3 className="font-serif text-xl sm:text-2xl text-[#242424]">
                {editingProductId ? 'Editar Móvel Solto' : 'Cadastrar Novo Móvel no Catálogo'}
              </h3>
              <button
                type="button"
                onClick={() => setProductModalOpen(false)}
                className="p-1.5 text-[#77746F] hover:text-[#242424] rounded-full hover:bg-[#F7F6F2] transition-colors cursor-pointer"
                aria-label="Fechar"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleProductSubmit} className="flex-1 flex flex-col min-h-0 overflow-hidden text-xs">
              <div ref={productModalBodyRef} className="flex-1 overflow-y-auto p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block uppercase text-[#77746F] mb-1 font-medium">Nome do Produto *</label>
                  <input
                    type="text"
                    required
                    value={prodName}
                    onChange={(e) => setProdName(e.target.value)}
                    placeholder="Ex: Sofá Bellagio"
                    className="w-full p-2.5 bg-[#F7F6F2] border border-[#D9D1C5] rounded text-[#242424]"
                  />
                </div>

                <div>
                  <label className="block uppercase text-[#77746F] mb-1 font-medium">Código de Referência *</label>
                  <input
                    type="text"
                    required
                    value={prodCode}
                    onChange={(e) => setProdCode(e.target.value)}
                    className="w-full p-2.5 bg-[#F7F6F2] border border-[#D9D1C5] rounded text-[#242424]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block uppercase text-[#77746F] mb-1 font-medium">Categoria</label>
                  <select
                    value={prodCategory}
                    onChange={(e) => setProdCategory(e.target.value as ProductCategory)}
                    className="w-full p-2.5 bg-[#F7F6F2] border border-[#D9D1C5] rounded text-[#242424]"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block uppercase text-[#77746F] mb-1 font-medium">Fabricante / Atelier</label>
                  <select
                    value={prodManufacturerId}
                    onChange={(e) => setProdManufacturerId(e.target.value)}
                    className="w-full p-2.5 bg-[#F7F6F2] border border-[#D9D1C5] rounded text-[#242424]"
                  >
                    {manufacturers.map((m) => (
                      <option key={m.id} value={m.id}>{m.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                <div>
                  <label className="block uppercase text-[#77746F] mb-1 font-medium">Largura (cm)</label>
                  <input
                    type="number"
                    value={prodWidth}
                    onChange={(e) => setProdWidth(Number(e.target.value))}
                    className="w-full p-2 bg-[#F7F6F2] border border-[#D9D1C5] rounded text-xs"
                  />
                </div>
                <div>
                  <label className="block uppercase text-[#77746F] mb-1 font-medium">Altura (cm)</label>
                  <input
                    type="number"
                    value={prodHeight}
                    onChange={(e) => setProdHeight(Number(e.target.value))}
                    className="w-full p-2 bg-[#F7F6F2] border border-[#D9D1C5] rounded text-xs"
                  />
                </div>
                <div>
                  <label className="block uppercase text-[#77746F] mb-1 font-medium">Profund. (cm)</label>
                  <input
                    type="number"
                    value={prodDepth}
                    onChange={(e) => setProdDepth(Number(e.target.value))}
                    className="w-full p-2 bg-[#F7F6F2] border border-[#D9D1C5] rounded text-xs"
                  />
                </div>
                <div>
                  <label className="block uppercase text-[#77746F] mb-1 font-medium">Assento (cm)</label>
                  <input
                    type="number"
                    value={prodSeatHeight || ''}
                    onChange={(e) => setProdSeatHeight(e.target.value ? Number(e.target.value) : undefined)}
                    placeholder="Opcional"
                    className="w-full p-2 bg-[#F7F6F2] border border-[#D9D1C5] rounded text-xs"
                  />
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <label className="block uppercase text-[#77746F] mb-1 font-medium">Preço (R$)</label>
                  <input
                    type="number"
                    value={prodPrice}
                    onChange={(e) => setProdPrice(Number(e.target.value))}
                    className="w-full p-2 bg-[#F7F6F2] border border-[#D9D1C5] rounded text-xs font-mono font-semibold"
                  />
                </div>
              </div>

              <div>
                <label className="block uppercase text-[#77746F] mb-1 font-medium">Descrição Resumida</label>
                <input
                  type="text"
                  required
                  value={prodShortDesc}
                  onChange={(e) => setProdShortDesc(e.target.value)}
                  placeholder="Linhas orgânicas em bouclé cru..."
                  className="w-full p-2.5 bg-[#F7F6F2] border border-[#D9D1C5] rounded text-[#242424]"
                />
              </div>

              <div>
                <label className="block uppercase text-[#77746F] mb-1 font-medium">Descrição Completa</label>
                <textarea
                  rows={2}
                  value={prodFullDesc}
                  onChange={(e) => setProdFullDesc(e.target.value)}
                  className="w-full p-2.5 bg-[#F7F6F2] border border-[#D9D1C5] rounded text-[#242424]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block uppercase text-[#77746F] mb-1 font-medium">Materiais (separados por vírgula)</label>
                  <input
                    type="text"
                    value={prodMaterials}
                    onChange={(e) => setProdMaterials(e.target.value)}
                    className="w-full p-2.5 bg-[#F7F6F2] border border-[#D9D1C5] rounded text-[#242424]"
                  />
                </div>
                <div>
                  <label className="block uppercase text-[#77746F] mb-1 font-medium">Acabamentos (separados por vírgula)</label>
                  <input
                    type="text"
                    value={prodFinishes}
                    onChange={(e) => setProdFinishes(e.target.value)}
                    className="w-full p-2.5 bg-[#F7F6F2] border border-[#D9D1C5] rounded text-[#242424]"
                  />
                </div>
              </div>

              {/* SEÇÃO 1: Fotos do Produto */}
              <div
                ref={prodImagesSectionRef}
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDraggingProdImages(true);
                }}
                onDragLeave={(e) => {
                  if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                    setIsDraggingProdImages(false);
                  }
                }}
                onDrop={handleDropProdImages}
                className={`p-4 rounded-lg border space-y-3 transition-colors ${
                  prodMediaError.images
                    ? 'bg-red-50/40 border-red-300 ring-1 ring-red-200'
                    : isDraggingProdImages
                      ? 'bg-[#EFECE6] border-[#A58A60] ring-2 ring-[#A58A60]/30'
                      : 'bg-[#F7F6F2] border-[#D9D1C5]/80'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="w-5 h-5 rounded-full bg-[#242424] text-white text-[10px] font-bold flex items-center justify-center shrink-0">
                        1
                      </span>
                      <ImageIcon className="w-4 h-4 text-[#A58A60]" />
                      <h4 className="font-semibold text-[#242424] uppercase text-[11px] tracking-wider">
                        Fotos do Produto
                      </h4>
                      <span
                        className={`px-2 py-0.5 rounded border text-[10px] font-medium ${
                          prodImagesList.length === 0
                            ? prodMediaError.images
                              ? 'bg-red-50 border-red-300 text-red-700'
                              : 'bg-amber-50 border-amber-200 text-amber-800'
                            : 'bg-emerald-50 border-emerald-200 text-emerald-800'
                        }`}
                      >
                        {prodImagesList.length === 0
                          ? 'Obrigatório · mín. 1 foto'
                          : prodImagesList.length === 1
                            ? '1 foto'
                            : `${prodImagesList.length} fotos`}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#5A5752] pl-7">
                      A primeira foto (Capa) aparece no catálogo. Envie arquivos ou adicione links novos sem apagar os anteriores.
                    </p>
                  </div>

                  <label className="px-3.5 py-2 bg-[#242424] hover:bg-[#A58A60] text-white rounded cursor-pointer font-medium text-xs flex items-center justify-center gap-1.5 transition-colors shrink-0 shadow-xs">
                    <Upload className={`w-3.5 h-3.5 ${isUploadingProdImages ? 'animate-pulse' : ''}`} />
                    <span>{isUploadingProdImages ? 'Enviando fotos...' : 'Enviar Fotos do Dispositivo'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      disabled={isUploadingProdImages}
                      onChange={handleProdModalImagesUpload}
                      className="hidden"
                    />
                  </label>
                </div>

                {/* Adicionar nova foto por URL sem apagar as existentes */}
                <div className="bg-white p-2.5 rounded border border-[#D9D1C5]/80 space-y-1.5">
                  <label className="block text-[10px] uppercase tracking-wider text-[#77746F] font-semibold">
                    Ou adicionar foto por link (URL)
                  </label>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <div className="relative flex-1">
                      <Link2 className="w-3.5 h-3.5 text-[#77746F] absolute left-2.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={prodNewImageUrl}
                        onChange={(e) => {
                          setProdNewImageUrl(e.target.value);
                          if (prodMediaError.images) {
                            setProdMediaError((prev) => ({ ...prev, images: undefined }));
                          }
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddProdImageUrl();
                          }
                        }}
                        placeholder="Cole aqui o link (https://...) e clique em Adicionar"
                        className="w-full pl-8 pr-3 py-2 bg-[#F7F6F2] border border-[#D9D1C5] rounded text-[#242424] text-xs"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={handleAddProdImageUrl}
                      className="px-4 py-2 bg-white border border-[#242424] text-[#242424] hover:bg-[#242424] hover:text-white rounded font-medium text-xs flex items-center justify-center gap-1.5 transition-colors shrink-0 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Adicionar Link</span>
                    </button>
                  </div>
                </div>

                {prodMediaError.images && (
                  <div className="p-2.5 rounded bg-red-50 border border-red-200 text-red-700 text-[11px] flex items-center gap-2">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{prodMediaError.images}</span>
                  </div>
                )}

                {prodImagesList.length > 0 ? (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
                    {prodImagesList.map((imgUrl, idx) => (
                      <div
                        key={`${imgUrl}-${idx}`}
                        className={`bg-white rounded-md border overflow-hidden flex flex-col shadow-2xs ${
                          idx === 0 ? 'border-[#A58A60] ring-1 ring-[#A58A60]/40' : 'border-[#D9D1C5]'
                        }`}
                      >
                        <div className="relative h-24 bg-[#EFECE6]">
                          {prodImageLoadErrors[idx] ? (
                            <div className="w-full h-full flex flex-col items-center justify-center text-center p-2 text-[10px] text-[#77746F]">
                              <AlertCircle className="w-4 h-4 text-amber-600 mb-1" />
                              <span>Imagem indisponível</span>
                            </div>
                          ) : (
                            <img
                              src={imgUrl}
                              alt={`Foto ${idx + 1}`}
                              onError={() =>
                                setProdImageLoadErrors((prev) => ({ ...prev, [idx]: true }))
                              }
                              className="w-full h-full object-cover"
                            />
                          )}
                          <span
                            className={`absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider ${
                              idx === 0
                                ? 'bg-[#242424] text-white'
                                : 'bg-white/90 text-[#242424] border border-[#D9D1C5]'
                            }`}
                          >
                            {idx === 0 ? 'Capa' : `Foto ${idx + 1}`}
                          </span>
                        </div>

                        <div className="p-1.5 flex items-center justify-between gap-1 bg-white border-t border-[#D9D1C5]/60">
                          {idx > 0 ? (
                            <button
                              type="button"
                              onClick={() => handleSetProdImageAsCover(idx)}
                              title="Definir como foto principal do produto"
                              className="flex-1 px-1.5 py-1 rounded text-[10px] font-medium text-[#5A5752] hover:bg-[#F7F6F2] hover:text-[#242424] flex items-center justify-center gap-1 cursor-pointer transition-colors"
                            >
                              <Star className="w-3 h-3 text-[#A58A60]" />
                              <span>Capa</span>
                            </button>
                          ) : (
                            <span className="flex-1 px-1.5 py-1 text-[10px] font-medium text-[#A58A60] text-center">
                              Principal
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => handleRemoveProdImageUrl(idx)}
                            title="Remover esta foto"
                            className="px-2 py-1 rounded text-[10px] font-medium text-red-700 hover:bg-red-50 flex items-center gap-1 cursor-pointer transition-colors"
                          >
                            <Trash2 className="w-3 h-3" />
                            <span>Remover</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-4 rounded border border-dashed border-[#D9D1C5] bg-white/70 text-center text-[11px] text-[#77746F]">
                    Nenhuma foto adicionada ainda. Clique em <strong>Enviar Fotos do Dispositivo</strong> ou cole um link acima.
                  </div>
                )}
              </div>

              {/* SEÇÃO 2: Arquivo .SKP para Download */}
              <div className="p-4 bg-[#F7F6F2] rounded-lg border border-[#D9D1C5]/80 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="w-5 h-5 rounded-full bg-[#242424] text-white text-[10px] font-bold flex items-center justify-center shrink-0">
                        2
                      </span>
                      <FileCode className="w-4 h-4 text-[#A58A60]" />
                      <h4 className="font-semibold text-[#242424] uppercase text-[11px] tracking-wider">
                        Arquivo .SKP para Download
                      </h4>
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-medium border ${
                          prodSkpUrl || prodSkpName
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            : 'bg-white text-[#77746F] border-[#D9D1C5]'
                        }`}
                      >
                        {prodSkpUrl ? 'Arquivo pronto para download' : prodSkpName ? 'Nome informado' : 'Opcional'}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#5A5752] pl-7">
                      Arquivo original do SketchUp que os arquitetos irão baixar para usar nos projetos.
                    </p>
                  </div>

                  <label className="px-3.5 py-2 bg-white border border-[#D9D1C5] hover:border-[#242424] text-[#242424] rounded cursor-pointer font-medium text-xs flex items-center justify-center gap-1.5 transition-colors shrink-0 shadow-xs">
                    <Upload className={`w-3.5 h-3.5 text-[#A58A60] ${isUploadingProdSkp ? 'animate-pulse' : ''}`} />
                    <span>{isUploadingProdSkp ? 'Enviando .SKP...' : prodSkpUrl ? 'Trocar Arquivo .SKP' : 'Enviar Arquivo .SKP'}</span>
                    <input
                      type="file"
                      accept=".skp"
                      disabled={isUploadingProdSkp}
                      onChange={handleProdModalFileUploadSKP}
                      className="hidden"
                    />
                  </label>
                </div>

                {prodMediaError.skp && (
                  <div className="p-2.5 rounded bg-red-50 border border-red-200 text-red-700 text-[11px] flex items-center gap-2">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{prodMediaError.skp}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block uppercase text-[10px] text-[#77746F] mb-1 font-semibold">
                      Nome do Arquivo (.SKP)
                    </label>
                    <input
                      type="text"
                      value={prodSkpName}
                      onChange={(e) => setProdSkpName(e.target.value)}
                      placeholder="Ex: Aparador_Siena_ORO.skp"
                      className="w-full p-2 bg-white border border-[#D9D1C5] rounded text-[#242424] text-xs"
                    />
                  </div>
                  <div>
                    <label className="block uppercase text-[10px] text-[#77746F] mb-1 font-semibold">
                      Link do Arquivo .SKP (preenchido no upload ou cole um link)
                    </label>
                    <input
                      type="text"
                      value={prodSkpUrl}
                      onChange={(e) => setProdSkpUrl(e.target.value)}
                      placeholder="Ex: /uploads/... ou https://..."
                      className="w-full p-2 bg-white border border-[#D9D1C5] rounded text-[#242424] font-mono text-xs"
                    />
                  </div>
                </div>

                {(prodSkpUrl || prodSkpName) && (
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#D9D1C5]/50 text-[11px] text-[#5A5752]">
                    <span>
                      {prodSkpSize ? `Tamanho: ${prodSkpSize}` : 'Arquivo configurado'} · Disponível no botão Baixar .SKP
                    </span>
                    <div className="flex items-center gap-2">
                      {prodSkpUrl && (
                        <button
                          type="button"
                          onClick={() =>
                            downloadProductSkpFile({
                              id: editingProductId || 'temp-skp',
                              code: prodCode || 'ORO',
                              name: prodName || 'Movel_ORO',
                              sketchUpFileName: prodSkpName || 'Movel_ORO.skp',
                              sketchUpFileSize: prodSkpSize || undefined,
                              sketchUpUrl: prodSkpUrl,
                            })
                          }
                          className="px-2.5 py-1 bg-white border border-[#D9D1C5] hover:border-[#242424] text-[#242424] rounded font-medium flex items-center gap-1 cursor-pointer transition-colors"
                        >
                          <Download className="w-3 h-3 text-[#A58A60]" />
                          <span>Testar Download</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setProdSkpName('');
                          setProdSkpSize('');
                          setProdSkpUrl('');
                        }}
                        className="px-2.5 py-1 text-red-700 hover:bg-red-50 rounded font-medium flex items-center gap-1 cursor-pointer transition-colors"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>Remover .SKP</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* SEÇÃO 3: Arquivo de Visualização 3D */}
              <div className="p-4 bg-[#F7F6F2] rounded-lg border border-[#D9D1C5]/80 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="w-5 h-5 rounded-full bg-[#242424] text-white text-[10px] font-bold flex items-center justify-center shrink-0">
                        3
                      </span>
                      <Box className="w-4 h-4 text-[#A58A60]" />
                      <h4 className="font-semibold text-[#242424] uppercase text-[11px] tracking-wider">
                        Arquivo de Visualização 3D (360° no Site)
                      </h4>
                    </div>
                    <p className="text-[11px] text-[#5A5752] pl-7">
                      Modelo leve (.GLB ou .GLTF) para o visitante girar o móvel direto na tela do catálogo.
                    </p>
                  </div>

                  <label className="flex items-center gap-2 cursor-pointer text-xs bg-white px-3 py-1.5 rounded border border-[#D9D1C5] shrink-0">
                    <input
                      type="checkbox"
                      checked={prodModel3dStatus === 'ready'}
                      onChange={(e) => setProdModel3dStatus(e.target.checked ? 'ready' : 'none')}
                      className="rounded border-[#D9D1C5]"
                    />
                    <span className="text-[#242424] font-medium">Mostrar 3D no site</span>
                  </label>
                </div>

                {prodMediaError.model3d && (
                  <div className="p-2.5 rounded bg-red-50 border border-red-200 text-red-700 text-[11px] flex items-center gap-2">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{prodMediaError.model3d}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block uppercase text-[10px] text-[#77746F] mb-1 font-semibold">
                      Arquivo ou Link do Modelo 3D
                    </label>
                    <input
                      type="text"
                      value={prodModel3dUrl}
                      onChange={(e) => {
                        const val = e.target.value;
                        setProdModel3dUrl(val);
                        if (val.trim() && prodModel3dStatus === 'none') {
                          setProdModel3dStatus('ready');
                        }
                      }}
                      placeholder="Envie um arquivo .GLB/.GLTF abaixo ou cole um link"
                      className="w-full p-2 bg-white border border-[#D9D1C5] rounded text-xs text-[#242424] font-mono"
                    />
                  </div>

                  <div>
                    <label className="block uppercase text-[10px] text-[#77746F] mb-1 font-semibold">Formato 3D</label>
                    <select
                      value={prodModel3dFormat}
                      onChange={(e) => setProdModel3dFormat(e.target.value as any)}
                      className="w-full p-2 bg-white border border-[#D9D1C5] rounded text-xs text-[#242424]"
                    >
                      <option value="glb">GLB (Recomendado)</option>
                      <option value="gltf">GLTF (JSON + texturas)</option>
                      <option value="procedural">Procedural ORO PBR</option>
                    </select>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#D9D1C5]/50 text-xs text-[#77746F]">
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="px-3.5 py-2 bg-white border border-[#D9D1C5] hover:border-[#242424] text-[#242424] rounded cursor-pointer font-medium flex items-center gap-1.5 transition-colors shadow-xs">
                      <Upload className={`w-3.5 h-3.5 text-[#A58A60] ${isUploadingProd3d ? 'animate-pulse' : ''}`} />
                      <span>{isUploadingProd3d ? 'Enviando 3D...' : 'Enviar Arquivo .GLB / .GLTF'}</span>
                      <input
                        type="file"
                        accept=".glb,.gltf"
                        disabled={isUploadingProd3d || isConvertingProdSkp}
                        onChange={handleProdModalFileUpload3D}
                        className="hidden"
                      />
                    </label>

                    {prodSkpUrl.trim() && (
                      <button
                        type="button"
                        onClick={handleConvertProdModalSkpToGlb}
                        disabled={isUploadingProdSkp || isConvertingProdSkp || isUploadingProd3d}
                        className="px-3.5 py-2 bg-[#A58A60] hover:bg-[#8C734B] disabled:opacity-60 disabled:cursor-not-allowed text-white rounded font-medium flex items-center gap-1.5 transition-colors shadow-xs cursor-pointer"
                        title="Converter automaticamente o arquivo .SKP da Seção 2 para .GLB via API e aplicar no visualizador 3D"
                      >
                        <RefreshCw className={`w-3.5 h-3.5 ${isConvertingProdSkp ? 'animate-spin' : ''}`} />
                        <span>Converter .SKP para .GLB e Utilizar</span>
                      </button>
                    )}
                  </div>

                  {prodModel3dUrl && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setProdModel3dUrl('');
                          setProdModel3dStatus('none');
                        }}
                        className="px-2.5 py-1.5 text-red-700 hover:bg-red-50 rounded font-medium flex items-center gap-1 cursor-pointer transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Remover 3D</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          handleOpen3dPreview({
                            id: editingProductId || 'temp-preview',
                            code: prodCode,
                            name: prodName || 'Móvel em Edição',
                            category: prodCategory,
                            manufacturerId: prodManufacturerId,
                            shortDescription: prodShortDesc,
                            fullDescription: prodFullDesc,
                            dimensions: {
                              widthCm: Number(prodWidth) || 0,
                              heightCm: Number(prodHeight) || 0,
                              depthCm: Number(prodDepth) || 0,
                            },
                            materials: prodMaterials.split(',').map((m) => m.trim()),
                            finishes: prodFinishes.split(',').map((f) => f.trim()),
                            images: prodImagesList,
                            price: Number(prodPrice) || 0,
                            model_3d_url: prodModel3dUrl,
                            model_3d_format: prodModel3dFormat,
                            model_3d_status: prodModel3dStatus,
                            environment: 'living',
                            style: 'contemporary',
                            inStock: prodInStock,
                            leadTimeWeeks: Number(prodLeadTime) || 4,
                            published: true,
                            createdAt: new Date().toISOString(),
                          });
                        }}
                        className="px-3 py-1.5 bg-[#242424] hover:bg-[#A58A60] text-white rounded font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Box className="w-3.5 h-3.5 text-[#A58A60]" />
                        <span>Testar Prévia 3D Agora</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-6 pt-2">
                <label className="flex items-center gap-2 text-xs text-[#242424] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={prodInStock}
                    onChange={(e) => setProdInStock(e.target.checked)}
                    className="rounded border-[#D9D1C5]"
                  />
                  <span>Disponível em Pronta Entrega</span>
                </label>

                <div className="flex items-center gap-2 text-xs text-[#77746F]">
                  <span>Prazo Produção (semanas):</span>
                  <input
                    type="number"
                    min={1}
                    value={prodLeadTime}
                    onChange={(e) => setProdLeadTime(Number(e.target.value))}
                    className="w-16 p-1 bg-[#F7F6F2] border border-[#D9D1C5] rounded"
                  />
                </div>
              </div>

              </div>

              <div className="px-6 py-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#D9D1C5]/60 shrink-0 bg-[#F7F6F2]/60">
                <div className="text-[11px] text-[#77746F]">
                  {prodImagesList.length === 0 && parseImageUrlsInput(prodNewImageUrl).length === 0 ? (
                    <span className="text-amber-800 font-medium">
                      Adicione pelo menos 1 foto do produto para salvar.
                    </span>
                  ) : null}
                </div>
                <div className="flex items-center gap-3 ml-auto">
                  <button
                    type="button"
                    onClick={() => setProductModalOpen(false)}
                    className="px-4 py-2 text-xs text-[#77746F] hover:text-[#242424] cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={isUploadingProdImages || isUploadingProdSkp || isUploadingProd3d || isConvertingProdSkp}
                    className="px-6 py-2.5 bg-[#242424] hover:bg-[#A58A60] disabled:opacity-60 disabled:cursor-not-allowed text-white text-xs uppercase tracking-wider rounded font-medium transition-colors cursor-pointer"
                  >
                    {isConvertingProdSkp
                      ? 'Convertendo .SKP...'
                      : isUploadingProdImages || isUploadingProdSkp || isUploadingProd3d
                        ? 'Aguarde o envio...'
                        : editingProductId
                          ? 'Salvar Alterações'
                          : 'Publicar Produto'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* OVERLAY: Progresso da Conversão .SKP -> .GLB */}
      {isConvertingProdSkp && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Convertendo arquivo SketchUp para GLB"
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/70 backdrop-blur-xs p-4"
        >
          <div className="bg-white rounded-xl max-w-md w-full p-6 border border-[#D9D1C5] shadow-2xl space-y-5">
            <div className="flex items-start gap-3.5">
              <div className="w-11 h-11 rounded-lg bg-[#242424] text-[#A58A60] flex items-center justify-center shrink-0">
                <RefreshCw className="w-5 h-5 animate-spin" />
              </div>
              <div className="min-w-0 flex-1 space-y-1">
                <span className="text-[10px] uppercase tracking-[0.18em] text-[#8C734B] font-semibold">
                  Conversão 3D Automática
                </span>
                <h3 className="font-serif text-xl text-[#242424] leading-snug">
                  Convertendo .SKP para .GLB...
                </h3>
                <p className="text-xs text-[#5A5752] truncate font-mono" title={prodSkpName || prodSkpUrl}>
                  {prodSkpName || prodSkpUrl.split('/').pop()}
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#242424] font-medium">{prodSkpConvertStage}</span>
                <span className="font-mono text-[#8C734B] font-semibold tabular-nums shrink-0 ml-2">
                  {Math.round(prodSkpConvertProgress)}%
                </span>
              </div>
              <div className="w-full h-2.5 bg-[#EFECE6] rounded-full overflow-hidden border border-[#D9D1C5]/60">
                <div
                  className="h-full bg-gradient-to-r from-[#8C734B] to-[#A58A60] transition-all duration-500 ease-out rounded-full"
                  style={{ width: `${Math.min(100, Math.max(5, prodSkpConvertProgress))}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-[11px] text-[#77746F]">
                <span>Não feche esta janela durante a conversão.</span>
                <span className="font-mono tabular-nums">{prodSkpConvertElapsed}s</span>
              </div>
            </div>

            <div className="p-3 rounded bg-[#F7F6F2] border border-[#D9D1C5]/70 text-[11px] text-[#5A5752] leading-relaxed">
              O modelo convertido será salvo automaticamente e preenchido na seção <strong>Arquivo de Visualização 3D</strong> pronto para uso.
            </div>

            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={handleCancelProdSkpConversion}
                className="px-4 py-2 text-xs font-medium text-[#5A5752] hover:text-red-700 hover:bg-red-50 rounded transition-colors cursor-pointer"
              >
                Cancelar Conversão
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: 3D Live Interactive Preview */}
      {preview3dModalOpen && previewProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-xs p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-xl max-w-4xl w-full p-4 sm:p-6 space-y-3 sm:space-y-4 border border-[#D9D1C5] shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200 max-h-[95vh] flex flex-col my-auto">
            <div className="flex items-center justify-between border-b border-[#F7F6F2] pb-3 shrink-0">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs text-[#77746F]">{previewProduct.code}</span>
                  <span className="text-[10px] uppercase tracking-wider bg-[#F7F6F2] px-2 py-0.5 rounded text-[#A58A60] font-medium">
                    {previewProduct.model_3d_format || 'GLB'}
                  </span>
                </div>
                <h3 className="font-serif text-xl sm:text-2xl text-[#242424]">
                  Prévia 3D: {previewProduct.name}
                </h3>
              </div>
              <button 
                onClick={() => setPreview3dModalOpen(false)} 
                className="p-1.5 hover:bg-[#F7F6F2] text-[#77746F] hover:text-[#242424] rounded-full cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* 3D Viewer in Modal */}
            <div className="w-full h-[400px] sm:h-[480px] flex-1 min-h-[300px]">
              <FurnitureViewer3D
                productId={previewProduct.id}
                modelUrl={previewProduct.model_3d_url}
                modelFormat={previewProduct.model_3d_format}
                productName={previewProduct.name}
                productCategory={previewProduct.category}
                initialFinishName={previewProduct.finishes[0]}
                availableFinishes={previewProduct.finishes}
                className="h-full"
              />
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-between pt-2 border-t border-[#F7F6F2] text-xs text-[#77746F] gap-2 shrink-0">
              <p>
                Visualização idêntica à apresentada no catálogo público e portal do arquiteto.
              </p>
              <button
                onClick={() => setPreview3dModalOpen(false)}
                className="px-5 py-2 bg-[#242424] hover:bg-[#A58A60] text-white rounded text-xs uppercase tracking-wider font-medium transition-colors cursor-pointer w-full sm:w-auto"
              >
                Fechar Prévia
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: Bulk Price Adjustment */}
      {priceModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded max-w-md w-full p-6 space-y-4 border border-[#D9D1C5] shadow-xl max-h-[90vh] overflow-y-auto my-auto">
            <div className="flex items-center justify-between border-b border-[#F7F6F2] pb-3">
              <h3 className="font-serif text-xl text-[#242424]">Reajuste Geral de Tabela</h3>
              <button onClick={() => setPriceModalOpen(false)} className="text-gray-400 hover:text-black cursor-pointer">
                ✕
              </button>
            </div>

            <form onSubmit={handleBulkPriceSubmit} className="space-y-4 text-xs">
              <p className="text-[#77746F]">
                Aplique uma variação percentual sobre os preços de tabela cadastrados (ex: reajuste anual de insumos ou promoção de linha).
              </p>

              <div>
                <label className="block uppercase text-[#77746F] mb-1 font-medium">Escopo do Reajuste</label>
                <select
                  value={priceCategoryTarget}
                  onChange={(e) => setPriceCategoryTarget(e.target.value)}
                  className="w-full p-2.5 bg-[#F7F6F2] border border-[#D9D1C5] rounded text-[#242424]"
                >
                  <option value="all">Todo o Catálogo ({products.length} peças)</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block uppercase text-[#77746F] mb-1 font-medium">Percentual de Ajuste (%) *</label>
                <div className="flex items-center gap-3">
                  <input
                    type="number"
                    step="1"
                    required
                    value={pricePercentage}
                    onChange={(e) => setPricePercentage(Number(e.target.value))}
                    className="w-full p-2.5 bg-[#F7F6F2] border border-[#D9D1C5] rounded font-mono text-base font-semibold text-[#242424]"
                  />
                  <div className="text-xs text-[#77746F] whitespace-nowrap">
                    {pricePercentage > 0 ? `+${pricePercentage}% (Aumento)` : `${pricePercentage}% (Redução)`}
                  </div>
                </div>
              </div>

              <div className="p-3 bg-[#F7F6F2] rounded border border-[#D9D1C5]/50 text-[11px] text-[#77746F]">
                Exemplo: um móvel de <strong>R$ 20.000,00</strong> passará para{' '}
                <strong className="text-[#242424] font-mono">
                  {formatBRL(applyPriceAdjustment(20000, Number(pricePercentage)))}
                </strong>.
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#F7F6F2]">
                <button
                  type="button"
                  onClick={() => setPriceModalOpen(false)}
                  className="px-4 py-2 text-xs text-[#77746F] cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-[#242424] hover:bg-[#A58A60] text-white text-xs uppercase tracking-wider rounded font-medium cursor-pointer transition-colors"
                >
                  Aplicar Reajuste
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: User Create */}
      {userModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded max-w-md w-full p-6 space-y-4 border border-[#D9D1C5] shadow-xl max-h-[90vh] overflow-y-auto my-auto">
            <div className="flex items-center justify-between border-b border-[#F7F6F2] pb-3">
              <h3 className="font-serif text-xl text-[#242424]">Cadastrar Novo Usuário</h3>
              <button onClick={() => setUserModalOpen(false)} className="text-gray-400 hover:text-black cursor-pointer">
                ✕
              </button>
            </div>

            <form onSubmit={handleUserSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block uppercase text-[#77746F] mb-1 font-medium">Nome Completo *</label>
                <input
                  type="text"
                  required
                  value={userName}
                  onChange={(e) => setUserName(e.target.value)}
                  placeholder="Ex: Gabriela Toledo"
                  className="w-full p-2.5 bg-[#F7F6F2] border border-[#D9D1C5] rounded"
                />
              </div>

              <div>
                <label className="block uppercase text-[#77746F] mb-1 font-medium">E-mail *</label>
                <input
                  type="email"
                  required
                  value={userEmail}
                  onChange={(e) => setUserEmail(e.target.value)}
                  placeholder="gabriela@toledo.arq.br"
                  className="w-full p-2.5 bg-[#F7F6F2] border border-[#D9D1C5] rounded"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block uppercase text-[#77746F] mb-1 font-medium">Telefone</label>
                  <input
                    type="tel"
                    value={userPhone}
                    onChange={(e) => setUserPhone(e.target.value)}
                    placeholder="(11) 98111-2222"
                    className="w-full p-2.5 bg-[#F7F6F2] border border-[#D9D1C5] rounded"
                  />
                </div>

                <div>
                  <label className="block uppercase text-[#77746F] mb-1 font-medium">Papel / Perfil</label>
                  <select
                    value={userRole}
                    onChange={(e) => setUserRole(e.target.value as UserRole)}
                    className="w-full p-2.5 bg-[#F7F6F2] border border-[#D9D1C5] rounded"
                  >
                    <option value="architect">Arquiteto</option>
                    <option value="sales">Vendedor</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block uppercase text-[#77746F] mb-1 font-medium">Escritório / Empresa</label>
                  <input
                    type="text"
                    value={userCompany}
                    onChange={(e) => setUserCompany(e.target.value)}
                    placeholder="Toledo Arquitetura"
                    className="w-full p-2.5 bg-[#F7F6F2] border border-[#D9D1C5] rounded"
                  />
                </div>

                <div>
                  <label className="block uppercase text-[#77746F] mb-1 font-medium">CAU / CREA</label>
                  <input
                    type="text"
                    value={userCau}
                    onChange={(e) => setUserCau(e.target.value)}
                    placeholder="CAU A89211-4"
                    className="w-full p-2.5 bg-[#F7F6F2] border border-[#D9D1C5] rounded font-mono"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#F7F6F2]">
                <button
                  type="button"
                  onClick={() => setUserModalOpen(false)}
                  className="px-4 py-2 text-xs text-[#77746F] cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-[#242424] hover:bg-[#A58A60] text-white text-xs uppercase tracking-wider rounded font-medium cursor-pointer transition-colors"
                >
                  Confirmar Cadastro
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 4: Category Create/Edit */}
      {categoryModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded max-w-md w-full p-6 space-y-4 border border-[#D9D1C5] shadow-xl max-h-[90vh] overflow-y-auto my-auto">
            <div className="flex items-center justify-between border-b border-[#F7F6F2] pb-3">
              <h3 className="font-serif text-xl text-[#242424]">
                {editingCategoryId ? 'Editar Categoria' : 'Nova Categoria de Linha'}
              </h3>
              <button onClick={() => setCategoryModalOpen(false)} className="text-gray-400 hover:text-black cursor-pointer">
                ✕
              </button>
            </div>

            <form onSubmit={handleCategorySubmit} className="space-y-4 text-xs">
              <div>
                <label className="block uppercase text-[#77746F] mb-1 font-medium">Nome da Categoria *</label>
                <input
                  type="text"
                  required
                  value={catName}
                  onChange={(e) => setCatName(e.target.value)}
                  placeholder="Ex: Iluminação & Abajures"
                  className="w-full p-2.5 bg-[#F7F6F2] border border-[#D9D1C5] rounded"
                />
              </div>

              <div>
                <label className="block uppercase text-[#77746F] mb-1 font-medium">Subtítulo Editorial</label>
                <input
                  type="text"
                  value={catSubtitle}
                  onChange={(e) => setCatSubtitle(e.target.value)}
                  placeholder="Luminárias esculturais em latão e alabastro"
                  className="w-full p-2.5 bg-[#F7F6F2] border border-[#D9D1C5] rounded"
                />
              </div>

              <div>
                <label className="block uppercase text-[#77746F] mb-1 font-medium">Descrição</label>
                <textarea
                  rows={2}
                  value={catDesc}
                  onChange={(e) => setCatDesc(e.target.value)}
                  className="w-full p-2.5 bg-[#F7F6F2] border border-[#D9D1C5] rounded"
                />
              </div>

              <div>
                <label className="block uppercase text-[#77746F] mb-1 font-medium">Imagem de Capa (Envie uma foto ou informe URL)</label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={catImage}
                    onChange={(e) => {
                      setCatImage(e.target.value);
                      setCatImageError(null);
                    }}
                    placeholder="Envie uma foto ao lado ou cole uma URL..."
                    className="flex-1 p-2.5 bg-[#F7F6F2] border border-[#D9D1C5] rounded text-[#242424] font-mono text-xs"
                  />
                  <label className="px-3 py-2.5 bg-white border border-[#D9D1C5] hover:border-[#242424] text-[#242424] rounded cursor-pointer font-medium text-xs flex items-center gap-1.5 transition-colors shrink-0 shadow-xs">
                    <Upload className={`w-3.5 h-3.5 text-[#A58A60] ${isUploadingCatImage ? 'animate-pulse' : ''}`} />
                    <span>{isUploadingCatImage ? 'Enviando...' : 'Upload Foto'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      disabled={isUploadingCatImage}
                      onChange={handleCatModalImageUpload}
                      className="hidden"
                    />
                  </label>
                </div>
                {catImageError && (
                  <p className="mt-1.5 text-[11px] text-red-700 bg-red-50 border border-red-200 rounded px-2.5 py-1.5">
                    {catImageError}
                  </p>
                )}
                {catImage ? (
                  <div className="mt-2 flex items-center gap-3">
                    <div className="w-24 h-16 rounded border border-[#D9D1C5] overflow-hidden bg-[#F7F6F2] shrink-0">
                      <img src={catImage} alt="Prévia da categoria" className="w-full h-full object-cover" />
                    </div>
                    <button
                      type="button"
                      onClick={() => setCatImage('')}
                      className="text-xs text-red-600 hover:underline cursor-pointer"
                    >
                      Remover imagem
                    </button>
                  </div>
                ) : (
                  <p className="mt-1.5 text-[11px] text-[#77746F]">
                    Nenhuma imagem selecionada. Clique em <strong>Upload Foto</strong> para escolher uma imagem do seu computador.
                  </p>
                )}
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#F7F6F2]">
                <button
                  type="button"
                  onClick={() => setCategoryModalOpen(false)}
                  className="px-4 py-2 text-xs text-[#77746F] cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isUploadingCatImage}
                  className="px-5 py-2.5 bg-[#242424] hover:bg-[#A58A60] text-white text-xs uppercase tracking-wider rounded font-medium cursor-pointer disabled:opacity-50"
                >
                  {isUploadingCatImage ? 'Enviando Foto...' : 'Salvar Categoria'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 5: Manufacturer Create/Edit */}
      {manufacturerModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded max-w-md w-full p-6 space-y-4 border border-[#D9D1C5] shadow-xl max-h-[90vh] overflow-y-auto my-auto">
            <div className="flex items-center justify-between border-b border-[#F7F6F2] pb-3">
              <h3 className="font-serif text-xl text-[#242424]">
                {editingManufacturerId ? 'Editar Fabricante' : 'Novo Atelier Parceiro'}
              </h3>
              <button onClick={() => setManufacturerModalOpen(false)} className="text-gray-400 hover:text-black cursor-pointer">
                ✕
              </button>
            </div>

            <form onSubmit={handleManufacturerSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block uppercase text-[#77746F] mb-1 font-medium">Nome do Atelier *</label>
                <input
                  type="text"
                  required
                  value={mfgName}
                  onChange={(e) => setMfgName(e.target.value)}
                  placeholder="Ex: Atelier Toscano"
                  className="w-full p-2.5 bg-[#F7F6F2] border border-[#D9D1C5] rounded"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block uppercase text-[#77746F] mb-1 font-medium">País</label>
                  <input
                    type="text"
                    value={mfgCountry}
                    onChange={(e) => setMfgCountry(e.target.value)}
                    className="w-full p-2.5 bg-[#F7F6F2] border border-[#D9D1C5] rounded"
                  />
                </div>
                <div>
                  <label className="block uppercase text-[#77746F] mb-1 font-medium">Cidade</label>
                  <input
                    type="text"
                    value={mfgCity}
                    onChange={(e) => setMfgCity(e.target.value)}
                    placeholder="Ex: Florença / Curitiba"
                    className="w-full p-2.5 bg-[#F7F6F2] border border-[#D9D1C5] rounded"
                  />
                </div>
              </div>

              <div>
                <label className="block uppercase text-[#77746F] mb-1 font-medium">Selo / Especialidade</label>
                <input
                  type="text"
                  value={mfgBadge}
                  onChange={(e) => setMfgBadge(e.target.value)}
                  placeholder="Ex: Marcenaria de Precisão FSC"
                  className="w-full p-2.5 bg-[#F7F6F2] border border-[#D9D1C5] rounded"
                />
              </div>

              <div>
                <label className="block uppercase text-[#77746F] mb-1 font-medium">Descrição Institucional</label>
                <textarea
                  rows={2}
                  value={mfgDesc}
                  onChange={(e) => setMfgDesc(e.target.value)}
                  placeholder="Tradição e excelência artesanal..."
                  className="w-full p-2.5 bg-[#F7F6F2] border border-[#D9D1C5] rounded"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#F7F6F2]">
                <button
                  type="button"
                  onClick={() => setManufacturerModalOpen(false)}
                  className="px-4 py-2 text-xs text-[#77746F] cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-[#242424] hover:bg-[#A58A60] text-white text-xs uppercase tracking-wider rounded font-medium cursor-pointer"
                >
                  Salvar Atelier
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      <ConfirmDialog
        open={Boolean(confirmState)}
        title={confirmState?.title || ''}
        message={confirmState?.message || ''}
        confirmLabel={confirmState?.confirmLabel}
        variant={confirmState?.variant}
        onConfirm={() => {
          if (confirmState) {
            return confirmState.onConfirm();
          }
        }}
        onCancel={() => setConfirmState(null)}
      />
    </div>
  );
};
