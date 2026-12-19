import React, { useEffect, useMemo, useState } from 'react';
import { Head } from '@inertiajs/react';
import axios from 'axios';
import { Toaster, toast } from 'sonner';
import {
    Search,
    ShoppingBag,
    Plus,
    Minus,
    X,
    Utensils,
    CheckCircle2,
    Clock,
    ChefHat,
    XCircle,
    MapPin,
    Phone,
    RefreshCw,
    Trash2,
} from 'lucide-react';

const formatRp = (val) =>
    new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        minimumFractionDigits: 0,
    }).format(Number(val) || 0);

export default function PublicMenuIndex({
    enabled,
    store,
    categories = [],
    products = [],
    tables = [],
    selectedTable = null,
}) {
    const themeColor = store?.theme_color || '#0059D9';
    const onlineOrderEnabled = Boolean(store?.online_order_enabled);
    const taxRate = Number(store?.tax_rate || 0);

    const [search, setSearch] = useState('');
    const [activeCategory, setActiveCategory] = useState('all');
    const [cart, setCart] = useState([]);
    const [cartOpen, setCartOpen] = useState(false);

    // Product option modal
    const [modalProduct, setModalProduct] = useState(null);
    const [selectedVariantId, setSelectedVariantId] = useState(null);
    const [selectedModifierIds, setSelectedModifierIds] = useState([]);
    const [itemNotes, setItemNotes] = useState('');
    const [itemQty, setItemQty] = useState(1);

    // Checkout form
    const [orderType, setOrderType] = useState(selectedTable ? 'dine_in' : 'dine_in');
    const [tableId, setTableId] = useState(selectedTable?.id ? String(selectedTable.id) : '');
    const [customerName, setCustomerName] = useState('');
    const [customerPhone, setCustomerPhone] = useState('');
    const [orderNotes, setOrderNotes] = useState('');
    const [submitting, setSubmitting] = useState(false);

    // Live order tracker
    const [trackedOrderCode, setTrackedOrderCode] = useState(() => {
        try {
            return localStorage.getItem('buildypos_last_qr_order') || '';
        } catch {
            return '';
        }
    });
    const [trackedOrder, setTrackedOrder] = useState(null);
    const [trackerOpen, setTrackerOpen] = useState(false);
    const [loadingStatus, setLoadingStatus] = useState(false);

    const fetchOrderStatus = async (code) => {
        if (!code) return;
        setLoadingStatus(true);
        try {
            const { data } = await axios.get(`/menu/order/${encodeURIComponent(code)}`);
            setTrackedOrder(data.order);
        } catch {
            // ignore if expired or not found
        } finally {
            setLoadingStatus(false);
        }
    };

    useEffect(() => {
        if (!trackedOrderCode) return;
        fetchOrderStatus(trackedOrderCode);
        const timer = setInterval(() => {
            fetchOrderStatus(trackedOrderCode);
        }, 8000);
        return () => clearInterval(timer);
    }, [trackedOrderCode]);

    const filteredProducts = useMemo(() => {
        const q = search.trim().toLowerCase();
        return products.filter((p) => {
            const matchCat = activeCategory === 'all' || String(p.category_id) === String(activeCategory);
            const matchQ =
                !q ||
                p.name.toLowerCase().includes(q) ||
                (p.description && p.description.toLowerCase().includes(q));
            return matchCat && matchQ;
        });
    }, [products, activeCategory, search]);

    const openProductModal = (product) => {
        if (!onlineOrderEnabled) return;
        if (!product.unlimited_stock && product.stock <= 0) {
            toast.error('Maaf, stok menu ini sedang habis.');
            return;
        }
        const hasOptions =
            (product.variants && product.variants.length > 0) ||
            (product.modifiers && product.modifiers.length > 0);

        if (!hasOptions) {
            addToCart({
                product,
                variant: null,
                modifiers: [],
                notes: '',
                quantity: 1,
            });
            toast.success(`${product.name} ditambahkan`);
            return;
        }

        setModalProduct(product);
        setSelectedVariantId(product.variants?.[0]?.id ?? null);
        setSelectedModifierIds([]);
        setItemNotes('');
        setItemQty(1);
    };

    const toggleModifierOption = (modifier, optionId) => {
        if (modifier.is_multiple) {
            setSelectedModifierIds((prev) =>
                prev.includes(optionId) ? prev.filter((id) => id !== optionId) : [...prev, optionId]
            );
        } else {
            const groupIds = modifier.options.map((o) => o.id);
            setSelectedModifierIds((prev) => [...prev.filter((id) => !groupIds.includes(id)), optionId]);
        }
    };

    const addToCart = ({ product, variant, modifiers, notes, quantity }) => {
        const basePrice = variant ? Number(variant.price) : Number(product.selling_price);
        const modTotal = modifiers.reduce((acc, m) => acc + Number(m.price || 0), 0);
        const unitPrice = basePrice + modTotal;
        const modKey = modifiers
            .map((m) => m.id)
            .sort((a, b) => a - b)
            .join(',');
        const key = `${product.id}|${variant?.id || 0}|${modKey}|${notes.trim()}`;

        setCart((prev) => {
            const idx = prev.findIndex((c) => c.key === key);
            if (idx >= 0) {
                const updated = [...prev];
                updated[idx] = { ...updated[idx], quantity: updated[idx].quantity + quantity };
                return updated;
            }
            return [
                ...prev,
                {
                    key,
                    product_id: product.id,
                    product_name: product.name,
                    image: product.image,
                    product_variant_id: variant?.id || null,
                    variant_name: variant?.name || null,
                    modifiers,
                    modifier_option_ids: modifiers.map((m) => m.id),
                    notes: notes.trim(),
                    unit_price: unitPrice,
                    quantity,
                },
            ];
        });
    };

    const confirmModalAdd = () => {
        if (!modalProduct) return;
        const variant = modalProduct.variants?.find((v) => v.id === selectedVariantId) || null;
        if (modalProduct.variants?.length > 0 && !variant) {
            toast.error('Pilih varian terlebih dahulu.');
            return;
        }
        // Check required modifiers
        for (const mod of modalProduct.modifiers || []) {
            if (mod.is_required) {
                const groupIds = mod.options.map((o) => o.id);
                if (!selectedModifierIds.some((id) => groupIds.includes(id))) {
                    toast.error(`Pilih opsi wajib untuk "${mod.name}".`);
                    return;
                }
            }
        }
        const chosenModifiers = [];
        for (const mod of modalProduct.modifiers || []) {
            for (const opt of mod.options || []) {
                if (selectedModifierIds.includes(opt.id)) {
                    chosenModifiers.push(opt);
                }
            }
        }

        addToCart({
            product: modalProduct,
            variant,
            modifiers: chosenModifiers,
            notes: itemNotes,
            quantity: itemQty,
        });
        toast.success(`${modalProduct.name} ditambahkan ke keranjang`);
        setModalProduct(null);
    };

    const updateCartQty = (key, delta) => {
        setCart((prev) =>
            prev
                .map((item) => (item.key === key ? { ...item, quantity: item.quantity + delta } : item))
                .filter((item) => item.quantity > 0)
        );
    };

    const cartCount = useMemo(() => cart.reduce((s, i) => s + i.quantity, 0), [cart]);
    const cartSubtotal = useMemo(() => cart.reduce((s, i) => s + i.unit_price * i.quantity, 0), [cart]);
    const cartTax = useMemo(() => (taxRate > 0 ? Math.round(cartSubtotal * (taxRate / 100)) : 0), [cartSubtotal, taxRate]);
    const cartTotal = cartSubtotal + cartTax;

    const handleSubmitOrder = async (e) => {
        e.preventDefault();
        if (cart.length === 0) {
            toast.error('Keranjang masih kosong.');
            return;
        }
        if (!customerName.trim()) {
            toast.error('Nama pemesan wajib diisi.');
            return;
        }
        if (orderType === 'dine_in' && tables.length > 0 && !tableId) {
            toast.error('Silakan pilih nomor meja.');
            return;
        }

        setSubmitting(true);
        try {
            const { data } = await axios.post('/menu/order', {
                customer_name: customerName.trim(),
                customer_phone: customerPhone.trim() || null,
                order_type: orderType,
                table_id: orderType === 'dine_in' && tableId ? Number(tableId) : null,
                notes: orderNotes.trim() || null,
                items: cart.map((i) => ({
                    product_id: i.product_id,
                    product_variant_id: i.product_variant_id,
                    quantity: i.quantity,
                    modifier_option_ids: i.modifier_option_ids,
                    notes: i.notes || null,
                })),
            });

            toast.success('Pesanan terkirim! Menunggu konfirmasi kasir.');
            setCart([]);
            setCartOpen(false);
            setOrderNotes('');
            setTrackedOrderCode(data.order_code);
            setTrackedOrder(data.order);
            setTrackerOpen(true);
            try {
                localStorage.setItem('buildypos_last_qr_order', data.order_code);
            } catch {
                // ignore storage errors
            }
        } catch (err) {
            const msg =
                err.response?.data?.message ||
                Object.values(err.response?.data?.errors || {})?.[0]?.[0] ||
                'Gagal mengirim pesanan. Silakan coba lagi.';
            toast.error(msg);
        } finally {
            setSubmitting(false);
        }
    };

    const renderOrderBadge = (order) => {
        if (!order) return null;
        if (order.status === 'rejected') {
            return { label: 'Ditolak Kasir', color: 'bg-red-100 text-red-700', Icon: XCircle };
        }
        if (order.status === 'pending') {
            return { label: 'Menunggu Konfirmasi Kasir', color: 'bg-amber-100 text-amber-800', Icon: Clock };
        }
        if (order.kitchen_status === 'ready' || order.kitchen_status === 'delivered') {
            return { label: 'Pesanan Siap Saji!', color: 'bg-emerald-100 text-emerald-700', Icon: CheckCircle2 };
        }
        if (order.kitchen_status === 'preparing') {
            return { label: 'Sedang Disiapkan Dapur', color: 'bg-blue-100 text-blue-700', Icon: ChefHat };
        }
        return { label: 'Diterima — Antri Dapur', color: 'bg-indigo-100 text-indigo-700', Icon: CheckCircle2 };
    };

    if (!enabled) {
        return (
            <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
                <Head title={`Menu - ${store?.name || 'Toko'}`} />
                <div className="max-w-md w-full bg-white rounded-2xl shadow-sm border border-slate-200 p-8 text-center">
                    <Utensils className="w-12 h-12 mx-auto text-slate-400 mb-3" />
                    <h1 className="text-xl font-bold text-slate-900">{store?.name}</h1>
                    <p className="text-slate-500 mt-2 text-sm">
                        Menu digital untuk toko ini sedang tidak aktif. Silakan hubungi kasir secara langsung.
                    </p>
                </div>
            </div>
        );
    }

    const badgeInfo = renderOrderBadge(trackedOrder);

    return (
        <div className="min-h-screen bg-slate-50 pb-28">
            <Head title={`Menu - ${store?.name || 'Digital Menu'}`} />
            <Toaster position="top-center" richColors />

            {/* Header Hero */}
            <header
                className="text-white px-4 pt-6 pb-8 shadow-sm"
                style={{
                    background: `linear-gradient(135deg, ${themeColor} 0%, #0A0E28 100%)`,
                }}
            >
                <div className="max-w-4xl mx-auto flex items-start justify-between gap-4">
                    <div className="flex items-center gap-3.5">
                        {store?.logo ? (
                            <img
                                src={store.logo.startsWith('http') || store.logo.startsWith('/') ? store.logo : `/storage/${store.logo}`}
                                alt={store.name}
                                className="w-14 h-14 rounded-2xl object-cover bg-white/95 p-1 shadow"
                            />
                        ) : (
                            <div className="w-14 h-14 rounded-2xl bg-white/15 backdrop-blur flex items-center justify-center font-bold text-xl">
                                {(store?.name || 'M').charAt(0).toUpperCase()}
                            </div>
                        )}
                        <div>
                            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight leading-tight">
                                {store?.name}
                            </h1>
                            {store?.slogan && (
                                <p className="text-white/80 text-xs sm:text-sm mt-0.5">{store.slogan}</p>
                            )}
                            <div className="flex flex-wrap items-center gap-3 mt-1.5 text-[11px] text-white/75">
                                {store?.address && (
                                    <span className="inline-flex items-center gap-1">
                                        <MapPin className="w-3 h-3" /> {store.address}
                                    </span>
                                )}
                                {store?.phone && (
                                    <span className="inline-flex items-center gap-1">
                                        <Phone className="w-3 h-3" /> {store.phone}
                                    </span>
                                )}
                            </div>
                        </div>
                    </div>

                    {selectedTable && (
                        <div className="shrink-0 bg-white/15 backdrop-blur border border-white/25 rounded-xl px-3 py-1.5 text-center">
                            <div className="text-[10px] uppercase tracking-wider text-white/75">Meja</div>
                            <div className="font-bold text-sm">{selectedTable.name}</div>
                        </div>
                    )}
                </div>

                {/* Active tracked order banner */}
                {trackedOrder && badgeInfo && (
                    <div className="max-w-4xl mx-auto mt-4">
                        <button
                            type="button"
                            onClick={() => setTrackerOpen(true)}
                            className="w-full flex items-center justify-between gap-3 bg-white/15 hover:bg-white/20 transition backdrop-blur border border-white/20 rounded-xl px-3.5 py-2.5 text-left"
                        >
                            <div className="flex items-center gap-2.5 min-w-0">
                                <badgeInfo.Icon className="w-5 h-5 shrink-0 text-amber-300" />
                                <div className="min-w-0">
                                    <div className="text-xs font-semibold truncate">
                                        Pesanan {trackedOrder.order_code} · {badgeInfo.label}
                                    </div>
                                    <div className="text-[11px] text-white/75">
                                        Ketuk untuk lihat status live
                                    </div>
                                </div>
                            </div>
                            <span className="text-xs font-bold underline shrink-0">Detail</span>
                        </button>
                    </div>
                )}
            </header>

            {/* Sticky Search & Category Tabs */}
            <div className="sticky top-0 z-20 bg-white/95 backdrop-blur border-b border-slate-200">
                <div className="max-w-4xl mx-auto px-4 py-3 space-y-2.5">
                    <div className="relative">
                        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Cari menu favorit..."
                            className="w-full pl-10 pr-4 py-2.5 bg-slate-100 border-0 rounded-xl text-sm focus:ring-2 focus:bg-white transition"
                            style={{ '--tw-ring-color': themeColor }}
                        />
                    </div>

                    <div className="flex items-center gap-2 overflow-x-auto pb-0.5 no-scrollbar">
                        <button
                            type="button"
                            onClick={() => setActiveCategory('all')}
                            className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-semibold transition ${
                                activeCategory === 'all'
                                    ? 'text-white shadow-sm'
                                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                            }`}
                            style={activeCategory === 'all' ? { backgroundColor: themeColor } : undefined}
                        >
                            Semua ({products.length})
                        </button>
                        {categories.map((cat) => (
                            <button
                                key={cat.id}
                                type="button"
                                onClick={() => setActiveCategory(cat.id)}
                                className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-semibold transition ${
                                    String(activeCategory) === String(cat.id)
                                        ? 'text-white shadow-sm'
                                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                }`}
                                style={
                                    String(activeCategory) === String(cat.id)
                                        ? { backgroundColor: themeColor }
                                        : undefined
                                }
                            >
                                {cat.name}
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            {/* Menu Grid */}
            <main className="max-w-4xl mx-auto px-4 py-5">
                {filteredProducts.length === 0 ? (
                    <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-slate-500">
                        <Utensils className="w-10 h-10 mx-auto text-slate-300 mb-2" />
                        <p className="text-sm font-medium">Menu tidak ditemukan.</p>
                    </div>
                ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3.5">
                        {filteredProducts.map((product) => {
                            const outOfStock = !product.unlimited_stock && product.stock <= 0;
                            const displayPrice =
                                product.has_variants && product.variants.length > 0
                                    ? Math.min(...product.variants.map((v) => v.price))
                                    : product.selling_price;

                            return (
                                <div
                                    key={product.id}
                                    onClick={() => !outOfStock && openProductModal(product)}
                                    className={`bg-white rounded-2xl border border-slate-200/80 overflow-hidden flex flex-col shadow-sm transition ${
                                        outOfStock
                                            ? 'opacity-60 cursor-not-allowed'
                                            : onlineOrderEnabled
                                            ? 'cursor-pointer hover:shadow-md active:scale-[0.99]'
                                            : ''
                                    }`}
                                >
                                    <div className="relative aspect-[4/3] bg-slate-100 overflow-hidden">
                                        {product.image ? (
                                            <img
                                                src={
                                                    product.image.startsWith('http') || product.image.startsWith('/')
                                                        ? product.image
                                                        : `/storage/${product.image}`
                                                }
                                                alt={product.name}
                                                className="w-full h-full object-cover"
                                                loading="lazy"
                                            />
                                        ) : (
                                            <div className="w-full h-full flex items-center justify-center text-slate-300">
                                                <Utensils className="w-9 h-9" />
                                            </div>
                                        )}
                                        {outOfStock && (
                                            <span className="absolute top-2 left-2 bg-red-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
                                                Habis
                                            </span>
                                        )}
                                    </div>
                                    <div className="p-3 flex flex-col flex-1 justify-between gap-2">
                                        <div>
                                            <div className="text-[10px] font-medium text-slate-400 uppercase tracking-wide">
                                                {product.category_name}
                                            </div>
                                            <h3 className="font-bold text-slate-900 text-sm leading-snug line-clamp-2 mt-0.5">
                                                {product.name}
                                            </h3>
                                            {product.description && (
                                                <p className="text-[11px] text-slate-500 line-clamp-2 mt-1">
                                                    {product.description}
                                                </p>
                                            )}
                                        </div>
                                        <div className="flex items-center justify-between pt-1">
                                            <div>
                                                {product.has_variants && product.variants.length > 0 && (
                                                    <div className="text-[10px] text-slate-400">Mulai dari</div>
                                                )}
                                                <div className="font-extrabold text-sm" style={{ color: themeColor }}>
                                                    {formatRp(displayPrice)}
                                                </div>
                                            </div>
                                            {onlineOrderEnabled && !outOfStock && (
                                                <button
                                                    type="button"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        openProductModal(product);
                                                    }}
                                                    className="w-8 h-8 rounded-xl text-white flex items-center justify-center shadow-sm"
                                                    style={{ backgroundColor: themeColor }}
                                                    aria-label={`Tambah ${product.name}`}
                                                >
                                                    <Plus className="w-4 h-4" />
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </main>

            {/* Floating Cart Bar */}
            {onlineOrderEnabled && cartCount > 0 && (
                <div className="fixed bottom-4 inset-x-0 px-4 z-30">
                    <button
                        type="button"
                        onClick={() => setCartOpen(true)}
                        className="max-w-lg mx-auto w-full text-white rounded-2xl px-4 py-3.5 shadow-xl flex items-center justify-between gap-3 transition active:scale-[0.99]"
                        style={{ backgroundColor: themeColor }}
                    >
                        <div className="flex items-center gap-3">
                            <span className="bg-white/20 px-2.5 py-1 rounded-xl text-xs font-extrabold">
                                {cartCount} item
                            </span>
                            <span className="font-bold text-sm">Lihat Keranjang</span>
                        </div>
                        <div className="flex items-center gap-2 font-extrabold text-sm">
                            <span>{formatRp(cartTotal)}</span>
                            <ShoppingBag className="w-4 h-4" />
                        </div>
                    </button>
                </div>
            )}

            {/* Variant / Modifier Modal */}
            {modalProduct && (
                <div className="fixed inset-0 z-40 bg-black/50 flex items-end sm:items-center justify-center p-0 sm:p-4">
                    <div className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl max-h-[90vh] flex flex-col overflow-hidden">
                        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
                            <div>
                                <h3 className="font-bold text-slate-900 text-base">{modalProduct.name}</h3>
                                <p className="text-xs text-slate-500">Sesuaikan pesanan Anda</p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setModalProduct(null)}
                                className="p-1.5 rounded-full hover:bg-slate-100 text-slate-500"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <div className="p-5 overflow-y-auto space-y-5">
                            {modalProduct.variants?.length > 0 && (
                                <div>
                                    <div className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                                        Pilih Varian (Wajib)
                                    </div>
                                    <div className="grid grid-cols-1 gap-2">
                                        {modalProduct.variants.map((v) => {
                                            const active = selectedVariantId === v.id;
                                            return (
                                                <button
                                                    key={v.id}
                                                    type="button"
                                                    onClick={() => setSelectedVariantId(v.id)}
                                                    className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl border text-sm transition ${
                                                        active
                                                            ? 'border-blue-600 bg-blue-50/70 font-semibold text-slate-900'
                                                            : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                                                    }`}
                                                >
                                                    <span>{v.name}</span>
                                                    <span className="font-bold">{formatRp(v.price)}</span>
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}

                            {modalProduct.modifiers?.map((mod) => (
                                <div key={mod.id}>
                                    <div className="flex items-center justify-between mb-2">
                                        <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                                            {mod.name}
                                        </span>
                                        <span className="text-[11px] text-slate-400">
                                            {mod.is_required ? 'Wajib' : 'Opsional'}
                                        </span>
                                    </div>
                                    <div className="space-y-1.5">
                                        {mod.options?.map((opt) => {
                                            const checked = selectedModifierIds.includes(opt.id);
                                            return (
                                                <button
                                                    key={opt.id}
                                                    type="button"
                                                    onClick={() => toggleModifierOption(mod, opt.id)}
                                                    className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl border text-sm transition ${
                                                        checked
                                                            ? 'border-blue-600 bg-blue-50/70 font-semibold text-slate-900'
                                                            : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                                                    }`}
                                                >
                                                    <span>{opt.name}</span>
                                                    <span className="text-xs font-bold">
                                                        {opt.price > 0 ? `+${formatRp(opt.price)}` : 'Gratis'}
                                                    </span>
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            ))}

                            <div>
                                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                                    Catatan Item (Opsional)
                                </label>
                                <input
                                    type="text"
                                    value={itemNotes}
                                    onChange={(e) => setItemNotes(e.target.value)}
                                    placeholder="Misal: less sugar, tanpa es, pedas..."
                                    className="w-full rounded-xl border-slate-200 text-sm"
                                />
                            </div>
                        </div>

                        <div className="p-4 border-t border-slate-100 flex items-center gap-3 bg-slate-50">
                            <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-xl px-2 py-1.5">
                                <button
                                    type="button"
                                    onClick={() => setItemQty((q) => Math.max(1, q - 1))}
                                    className="w-7 h-7 rounded-lg bg-slate-100 flex items-center justify-center"
                                >
                                    <Minus className="w-4 h-4" />
                                </button>
                                <span className="w-6 text-center font-bold text-sm">{itemQty}</span>
                                <button
                                    type="button"
                                    onClick={() => setItemQty((q) => Math.min(99, q + 1))}
                                    className="w-7 h-7 rounded-lg bg-slate-100 flex items-center justify-center"
                                >
                                    <Plus className="w-4 h-4" />
                                </button>
                            </div>
                            <button
                                type="button"
                                onClick={confirmModalAdd}
                                className="flex-1 text-white font-bold py-3 rounded-xl text-sm shadow-sm"
                                style={{ backgroundColor: themeColor }}
                            >
                                Tambah ke Keranjang
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Cart & Checkout Drawer */}
            {cartOpen && (
                <div className="fixed inset-0 z-40 bg-black/50 flex items-end sm:items-center justify-center p-0 sm:p-4">
                    <form
                        onSubmit={handleSubmitOrder}
                        className="bg-white w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl max-h-[92vh] flex flex-col overflow-hidden"
                    >
                        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
                            <h3 className="font-extrabold text-slate-900 text-base">Keranjang Pesanan</h3>
                            <button
                                type="button"
                                onClick={() => setCartOpen(false)}
                                className="p-1.5 rounded-full hover:bg-slate-100 text-slate-500"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <div className="p-5 overflow-y-auto space-y-5 flex-1">
                            {/* Cart Items */}
                            <div className="space-y-3">
                                {cart.map((item) => (
                                    <div
                                        key={item.key}
                                        className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100"
                                    >
                                        <div className="min-w-0">
                                            <div className="font-bold text-sm text-slate-900">
                                                {item.product_name}
                                                {item.variant_name && (
                                                    <span className="text-slate-500 font-normal"> ({item.variant_name})</span>
                                                )}
                                            </div>
                                            {item.modifiers?.length > 0 && (
                                                <div className="text-[11px] text-slate-500">
                                                    + {item.modifiers.map((m) => m.name).join(', ')}
                                                </div>
                                            )}
                                            {item.notes && (
                                                <div className="text-[11px] text-amber-700 italic">"{item.notes}"</div>
                                            )}
                                            <div className="text-xs font-bold mt-1" style={{ color: themeColor }}>
                                                {formatRp(item.unit_price * item.quantity)}
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-1.5 shrink-0">
                                            <button
                                                type="button"
                                                onClick={() => updateCartQty(item.key, -1)}
                                                className="w-7 h-7 rounded-lg bg-slate-100 flex items-center justify-center text-slate-700"
                                            >
                                                {item.quantity === 1 ? <Trash2 className="w-3.5 h-3.5 text-red-500" /> : <Minus className="w-3.5 h-3.5" />}
                                            </button>
                                            <span className="w-6 text-center text-sm font-bold">{item.quantity}</span>
                                            <button
                                                type="button"
                                                onClick={() => updateCartQty(item.key, 1)}
                                                className="w-7 h-7 rounded-lg bg-slate-100 flex items-center justify-center text-slate-700"
                                            >
                                                <Plus className="w-3.5 h-3.5" />
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>

                            {/* Order Details */}
                            <div className="space-y-3 bg-slate-50 p-4 rounded-2xl">
                                <div className="grid grid-cols-2 gap-2">
                                    <button
                                        type="button"
                                        onClick={() => setOrderType('dine_in')}
                                        className={`py-2 rounded-xl text-xs font-bold border transition ${
                                            orderType === 'dine_in'
                                                ? 'text-white border-transparent'
                                                : 'bg-white text-slate-600 border-slate-200'
                                        }`}
                                        style={orderType === 'dine_in' ? { backgroundColor: themeColor } : undefined}
                                    >
                                        Makan di Tempat
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setOrderType('takeaway')}
                                        className={`py-2 rounded-xl text-xs font-bold border transition ${
                                            orderType === 'takeaway'
                                                ? 'text-white border-transparent'
                                                : 'bg-white text-slate-600 border-slate-200'
                                        }`}
                                        style={orderType === 'takeaway' ? { backgroundColor: themeColor } : undefined}
                                    >
                                        Bawa Pulang
                                    </button>
                                </div>

                                {orderType === 'dine_in' && tables.length > 0 && (
                                    <div>
                                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                                            Nomor Meja *
                                        </label>
                                        <select
                                            value={tableId}
                                            onChange={(e) => setTableId(e.target.value)}
                                            className="w-full rounded-xl border-slate-200 text-sm bg-white"
                                            required
                                        >
                                            <option value="">-- Pilih Meja --</option>
                                            {tables.map((t) => (
                                                <option key={t.id} value={t.id}>
                                                    {t.name}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                )}

                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                                        Nama Pemesan *
                                    </label>
                                    <input
                                        type="text"
                                        required
                                        value={customerName}
                                        onChange={(e) => setCustomerName(e.target.value)}
                                        placeholder="Nama Anda"
                                        className="w-full rounded-xl border-slate-200 text-sm bg-white"
                                    />
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                                        No. WhatsApp (Opsional)
                                    </label>
                                    <input
                                        type="tel"
                                        value={customerPhone}
                                        onChange={(e) => setCustomerPhone(e.target.value)}
                                        placeholder="08xxxxxxxxxx"
                                        className="w-full rounded-xl border-slate-200 text-sm bg-white"
                                    />
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                                        Catatan Pesanan (Opsional)
                                    </label>
                                    <textarea
                                        rows={2}
                                        value={orderNotes}
                                        onChange={(e) => setOrderNotes(e.target.value)}
                                        placeholder="Catatan tambahan untuk dapur/kasir..."
                                        className="w-full rounded-xl border-slate-200 text-sm bg-white"
                                    />
                                </div>
                            </div>

                            {/* Summary */}
                            <div className="space-y-1.5 text-sm">
                                <div className="flex justify-between text-slate-600">
                                    <span>Subtotal</span>
                                    <span>{formatRp(cartSubtotal)}</span>
                                </div>
                                {cartTax > 0 && (
                                    <div className="flex justify-between text-slate-600">
                                        <span>Pajak ({taxRate}%)</span>
                                        <span>{formatRp(cartTax)}</span>
                                    </div>
                                )}
                                <div className="flex justify-between font-extrabold text-base text-slate-900 pt-2 border-t border-slate-200">
                                    <span>Total Bayar di Kasir</span>
                                    <span style={{ color: themeColor }}>{formatRp(cartTotal)}</span>
                                </div>
                            </div>
                        </div>

                        <div className="p-4 border-t border-slate-100 bg-slate-50">
                            <button
                                type="submit"
                                disabled={submitting}
                                className="w-full text-white font-bold py-3.5 rounded-xl text-sm shadow-md disabled:opacity-60"
                                style={{ backgroundColor: themeColor }}
                            >
                                {submitting ? 'Mengirim Pesanan...' : `Kirim Pesanan · ${formatRp(cartTotal)}`}
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {/* Live Order Status Tracker Modal */}
            {trackerOpen && trackedOrder && badgeInfo && (
                <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-0 sm:p-4">
                    <div className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl max-h-[90vh] flex flex-col overflow-hidden">
                        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
                            <div>
                                <div className="text-[11px] text-slate-400 uppercase font-semibold">Status Pesanan</div>
                                <h3 className="font-extrabold text-slate-900">{trackedOrder.order_code}</h3>
                            </div>
                            <div className="flex items-center gap-1">
                                <button
                                    type="button"
                                    onClick={() => fetchOrderStatus(trackedOrder.order_code)}
                                    className="p-1.5 rounded-full hover:bg-slate-100 text-slate-500"
                                    title="Refresh status"
                                >
                                    <RefreshCw className={`w-4 h-4 ${loadingStatus ? 'animate-spin' : ''}`} />
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setTrackerOpen(false)}
                                    className="p-1.5 rounded-full hover:bg-slate-100 text-slate-500"
                                >
                                    <X className="w-5 h-5" />
                                </button>
                            </div>
                        </div>

                        <div className="p-5 overflow-y-auto space-y-4">
                            <div className={`rounded-2xl p-4 flex items-center gap-3 ${badgeInfo.color}`}>
                                <badgeInfo.Icon className="w-7 h-7 shrink-0" />
                                <div>
                                    <div className="font-extrabold text-sm">{badgeInfo.label}</div>
                                    {trackedOrder.status === 'rejected' && trackedOrder.reject_reason && (
                                        <div className="text-xs mt-0.5">Alasan: {trackedOrder.reject_reason}</div>
                                    )}
                                    {trackedOrder.invoice_number && (
                                        <div className="text-xs mt-0.5">No. Nota: {trackedOrder.invoice_number}</div>
                                    )}
                                </div>
                            </div>

                            <div className="text-xs text-slate-600 flex flex-wrap gap-x-4 gap-y-1">
                                <span>Pemesan: <strong>{trackedOrder.customer_name}</strong></span>
                                {trackedOrder.table_name && (
                                    <span>Meja: <strong>{trackedOrder.table_name}</strong></span>
                                )}
                                <span>Tipe: <strong>{trackedOrder.order_type === 'dine_in' ? 'Dine In' : 'Takeaway'}</strong></span>
                            </div>

                            <div className="border-t border-slate-100 pt-3 space-y-2">
                                {trackedOrder.items?.map((item) => (
                                    <div key={item.id} className="flex justify-between text-sm">
                                        <div>
                                            <span className="font-semibold">{item.quantity}x</span> {item.product_name}
                                            {item.variant_name && <span className="text-slate-500"> ({item.variant_name})</span>}
                                        </div>
                                        <span className="font-semibold">{formatRp(item.subtotal)}</span>
                                    </div>
                                ))}
                            </div>

                            <div className="border-t border-slate-200 pt-3 flex justify-between font-extrabold text-base">
                                <span>Total</span>
                                <span style={{ color: themeColor }}>{formatRp(trackedOrder.total)}</span>
                            </div>
                        </div>

                        <div className="p-4 border-t border-slate-100 bg-slate-50">
                            <button
                                type="button"
                                onClick={() => setTrackerOpen(false)}
                                className="w-full py-2.5 rounded-xl bg-slate-900 text-white font-bold text-sm"
                            >
                                Tutup & Kembali ke Menu
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
