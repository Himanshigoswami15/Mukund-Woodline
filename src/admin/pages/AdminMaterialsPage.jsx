import React, { useState, useEffect, useMemo } from 'react';
import {
  Plus,
  Edit,
  Trash2,
  Layers,
  X,
  Check,
  Database,
  RefreshCw,
  Eye,
  EyeOff,
  Sparkles,
  Upload
} from 'lucide-react';
import {
  MATERIAL_CATEGORIES,
  DEFAULT_MATERIALS,
  DEFAULT_HERO_MATERIAL_HEADING
} from '../../data/materials';
import {
  fetchMaterialsFromNeon,
  saveMaterialToNeon,
  deleteMaterialFromNeon
} from '../../services/neonService';
import { useShop } from '../../context/ShopContext';

const slugify = (text) =>
  (text || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40) || `item-${Date.now().toString().slice(-4)}`;

export default function AdminMaterialsPage() {
  const { setMaterials: setShopMaterials, setHeroMaterialHeading: setShopHeroHeading } = useShop();

  const [materials, setMaterials] = useState(() => {
    try {
      const saved = localStorage.getItem('mw_admin_materials');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (e) {
      console.error(e);
    }
    return DEFAULT_MATERIALS;
  });

  const [heroHeading, setHeroHeading] = useState(() => {
    try {
      return localStorage.getItem('mw_hero_material_heading') || DEFAULT_HERO_MATERIAL_HEADING;
    } catch {
      return DEFAULT_HERO_MATERIAL_HEADING;
    }
  });

  const [activeTab, setActiveTab] = useState('all'); // 'all' | 'timber' | 'mdf' | 'veneer'
  const [isLoadingNeon, setIsLoadingNeon] = useState(false);
  const [syncNotice, setSyncNotice] = useState('');

  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [editingMaterial, setEditingMaterial] = useState(null);
  const [formData, setFormData] = useState({
    category: 'timber',
    name: '',
    spec: '',
    description: '',
    image: '',
    status: 'Active',
    showInHero: true
  });

  const broadcastUpdate = (nextMaterials, nextHeading = heroHeading) => {
    try {
      localStorage.setItem('mw_admin_materials', JSON.stringify(nextMaterials));
      localStorage.setItem('mw_hero_material_heading', nextHeading);
    } catch (e) {
      console.warn('[AdminMaterialsPage] LocalStorage warning:', e);
    }
    setShopMaterials(nextMaterials);
    setShopHeroHeading(nextHeading);
    window.dispatchEvent(
      new CustomEvent('mw_materials_updated', {
        detail: { materials: nextMaterials, heading: nextHeading }
      })
    );
  };

  const loadMaterialsFromNeon = async () => {
    setIsLoadingNeon(true);
    try {
      const cloudMats = await fetchMaterialsFromNeon();
      if (cloudMats && cloudMats.length > 0) {
        setMaterials(cloudMats);
        broadcastUpdate(cloudMats);
      }
    } catch (e) {
      console.error('[AdminMaterialsPage] Failed to fetch from Neon:', e);
    } finally {
      setIsLoadingNeon(false);
    }
  };

  useEffect(() => {
    let active = true;
    fetchMaterialsFromNeon()
      .then((cloudMats) => {
        if (active && cloudMats && cloudMats.length > 0) {
          setMaterials(cloudMats);
          broadcastUpdate(cloudMats);
        }
      })
      .catch((e) => {
        console.error('[AdminMaterialsPage] Failed to fetch from Neon:', e);
      });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleHeadingChange = (val) => {
    setHeroHeading(val);
    broadcastUpdate(materials, val);
  };

  const handleOpenAdd = (categoryId = 'timber') => {
    setEditingMaterial(null);
    setFormData({
      category: categoryId === 'all' ? 'timber' : categoryId,
      name: '',
      spec: '',
      description: '',
      image: '',
      status: 'Active',
      showInHero: true
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (mat) => {
    setEditingMaterial(mat);
    setFormData({
      category: mat.category || 'timber',
      name: mat.name || '',
      spec: mat.spec || '',
      description: mat.description || '',
      image: mat.image || '',
      status: mat.status || 'Active',
      showInHero: mat.showInHero !== false
    });
    setIsModalOpen(true);
  };

  const handleImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      alert('Please choose an image file (PNG, JPG, JPEG, WEBP).');
      return;
    }
    const reader = new FileReader();
    reader.onload = (event) => {
      if (event.target?.result) {
        setFormData((prev) => ({ ...prev, image: event.target.result }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!formData.name.trim()) return;
    setIsSaving(true);

    const targetMat = editingMaterial
      ? {
          ...editingMaterial,
          category: formData.category,
          name: formData.name.trim(),
          spec: formData.spec.trim(),
          description: formData.description.trim(),
          image: formData.image.trim(),
          status: formData.status,
          showInHero: formData.showInHero
        }
      : {
          id: `mat-${formData.category}-${slugify(formData.name)}-${Date.now().toString().slice(-4)}`,
          category: formData.category,
          name: formData.name.trim(),
          spec: formData.spec.trim(),
          description: formData.description.trim(),
          image: formData.image.trim(),
          status: formData.status,
          showInHero: formData.showInHero
        };

    const nextMaterials = editingMaterial
      ? materials.map(m => (m.id === editingMaterial.id ? targetMat : m))
      : [...materials, targetMat];

    setMaterials(nextMaterials);
    broadcastUpdate(nextMaterials);

    try {
      const ok = await saveMaterialToNeon(targetMat);
      setSyncNotice(
        ok
          ? `✓ "${targetMat.name}" saved to Neon Postgres & Hero section!`
          : `✓ "${targetMat.name}" added and synced to storefront!`
      );
      setTimeout(() => setSyncNotice(''), 4000);
    } catch (err) {
      console.error('[AdminMaterialsPage] Save error:', err);
    } finally {
      setIsSaving(false);
      setIsModalOpen(false);
    }
  };

  const toggleHeroVisibility = async (mat) => {
    const updated = { ...mat, showInHero: !mat.showInHero };
    const nextMaterials = materials.map(m => (m.id === mat.id ? updated : m));
    setMaterials(nextMaterials);
    broadcastUpdate(nextMaterials);
    await saveMaterialToNeon(updated);
  };

  const toggleStatus = async (mat) => {
    const nextStatus = mat.status === 'Active' ? 'Hidden' : 'Active';
    const updated = { ...mat, status: nextStatus };
    const nextMaterials = materials.map(m => (m.id === mat.id ? updated : m));
    setMaterials(nextMaterials);
    broadcastUpdate(nextMaterials);
    await saveMaterialToNeon(updated);
  };

  const handleDelete = async (mat) => {
    if (!window.confirm(`Delete "${mat.name}" from ${mat.category.toUpperCase()}?`)) return;
    const nextMaterials = materials.filter(m => m.id !== mat.id);
    setMaterials(nextMaterials);
    broadcastUpdate(nextMaterials);
    const ok = await deleteMaterialFromNeon(mat.id);
    if (ok) {
      setSyncNotice(`✓ "${mat.name}" deleted from Neon Postgres.`);
      setTimeout(() => setSyncNotice(''), 4000);
    }
  };

  const heroPreviewItems = useMemo(
    () => materials.filter(m => m.status !== 'Hidden' && m.showInHero !== false),
    [materials]
  );

  const visibleSections =
    activeTab === 'all'
      ? MATERIAL_CATEGORIES
      : MATERIAL_CATEGORIES.filter(c => c.id === activeTab);

  return (
    <div className="space-y-6 animate-fade-in pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#E9DDCD]">
        <div>
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-700 border border-emerald-500/20">
              <Database className="w-3 h-3 text-emerald-600" />
              <span>Neon Postgres Cloud Sync</span>
            </span>
            {syncNotice && (
              <span className="text-xs font-semibold text-[#4E7A58] animate-fade-in">
                {syncNotice}
              </span>
            )}
          </div>
          <h2 className="font-serif text-2xl font-bold text-[#292724]">
            Wood &amp; Materials (Timber, MDF, Veneer, Ply)
          </h2>
          <p className="text-xs text-[#77736D] mt-0.5">
            Add materials under 1. Timber, 2. MDF, 3. Veneer, or 4. Ply — active items update the homepage showcase, Hero section, and Product form.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            onClick={loadMaterialsFromNeon}
            disabled={isLoadingNeon}
            className="flex items-center gap-1.5 px-3 py-2.5 bg-white border border-[#E9DDCD] hover:bg-[#F8F6F2] text-[#5B3826] rounded-xl text-xs font-semibold transition-all cursor-pointer disabled:opacity-60"
            title="Refresh from Neon Postgres"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoadingNeon ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Refresh</span>
          </button>

          <button
            onClick={() => handleOpenAdd(activeTab)}
            className="flex items-center gap-2 px-4 py-2.5 bg-[#5B3826] hover:bg-[#4A2E1F] text-white rounded-xl text-xs font-bold uppercase tracking-wider shadow-sm transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Material</span>
          </button>
        </div>
      </div>

      {/* Live Homepage Hero Section Preview & Heading Control */}
      <div className="bg-white rounded-3xl border border-[#E9DDCD] p-5 shadow-xs grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
        <div className="lg:col-span-7 space-y-2">
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-[#8C5835]">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Live Storefront Hero Slot</span>
          </div>
          <h3 className="font-serif text-base font-bold text-[#292724]">
            Homepage Hero Material Display
          </h3>
          <p className="text-xs text-[#77736D]">
            Customize the top title or toggle "Show in Hero" on any Timber, MDF, or Veneer item below to update this box live on the homepage.
          </p>
          <div className="pt-1 max-w-sm">
            <label className="block text-[11px] font-semibold text-[#5B3826] mb-1">
              Hero Box Heading
            </label>
            <input
              type="text"
              value={heroHeading}
              onChange={(e) => handleHeadingChange(e.target.value)}
              placeholder="e.g. 100% Solid"
              className="w-full px-3 py-2 text-xs border border-[#E9DDCD] rounded-xl focus:outline-none focus:border-[#5B3826] bg-[#FAF7F2]"
            />
          </div>
        </div>

        {/* Exact Dark-Wood Hero Preview */}
        <div className="lg:col-span-5">
          <div className="rounded-2xl bg-gradient-to-br from-[#23140A] to-[#3B2213] p-5 border border-[#5B3826] shadow-md text-left">
            <span className="text-[9px] uppercase tracking-widest text-[#CBB093]/70 block mb-2">
              Homepage Preview
            </span>
            <div className="pt-3 border-t border-white/15">
              <span className="block text-lg font-normal text-white font-serif tracking-wide">
                {heroHeading || '100% Solid'}
              </span>
              <span className="text-[11px] uppercase tracking-wider text-[#CBB093] font-medium block mt-0.5 leading-relaxed">
                {heroPreviewItems.length > 0
                  ? heroPreviewItems.map(m => m.name).join(' • ')
                  : 'Sheesham & Teak Wood'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Filter Tabs: All | 1. Timber | 2. MDF | 3. Veneer */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          onClick={() => setActiveTab('all')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer border ${
            activeTab === 'all'
              ? 'bg-[#5B3826] text-white border-[#5B3826] shadow-xs'
              : 'bg-white text-[#5B3826] border-[#E9DDCD] hover:bg-[#FAF7F2]'
          }`}
        >
          All Sections ({materials.length})
        </button>

        {MATERIAL_CATEGORIES.map((cat) => {
          const count = materials.filter(m => m.category === cat.id).length;
          const isActive = activeTab === cat.id;
          return (
            <button
              key={cat.id}
              onClick={() => setActiveTab(cat.id)}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer border flex items-center gap-2 ${
                isActive
                  ? 'bg-[#5B3826] text-white border-[#5B3826] shadow-xs'
                  : 'bg-white text-[#5B3826] border-[#E9DDCD] hover:bg-[#FAF7F2]'
              }`}
            >
              <span>{cat.label}</span>
              <span
                className={`px-1.5 py-0.5 rounded-full text-[10px] ${
                  isActive ? 'bg-white/20 text-white' : 'bg-[#F3EFEA] text-[#5B3826]'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Numbered Material Sections: 1. Timber, 2. MDF, 3. Veneer */}
      <div className="space-y-6">
        {visibleSections.map((section) => {
          const sectionItems = materials.filter(m => m.category === section.id);
          return (
            <div
              key={section.id}
              className="bg-white rounded-3xl border border-[#E9DDCD] shadow-xs overflow-hidden"
            >
              {/* Section Banner */}
              <div className="p-5 bg-[#FAF7F2] border-b border-[#E9DDCD] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="w-12 h-12 rounded-xl overflow-hidden border border-[#E9DDCD] shrink-0 bg-[#23140A]">
                    <img
                      src={section.image}
                      alt={section.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="px-2 py-0.5 rounded-md bg-[#5B3826] text-white font-bold text-[10px]">
                        #{section.number}
                      </span>
                      <h3 className="font-serif text-lg font-bold text-[#292724]">
                        {section.name}
                      </h3>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#E9DDCD]/70 text-[#5B3826]">
                        {section.badge}
                      </span>
                    </div>
                    <p className="text-xs text-[#77736D] mt-0.5">{section.description}</p>
                  </div>
                </div>

                <button
                  onClick={() => handleOpenAdd(section.id)}
                  className="flex items-center gap-1.5 px-3.5 py-2 bg-[#5B3826] hover:bg-[#4A2E1F] text-white rounded-xl text-xs font-bold transition-colors self-start sm:self-auto cursor-pointer shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add to {section.name}</span>
                </button>
              </div>

              {/* Material Items List */}
              {sectionItems.length > 0 ? (
                <div className="p-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {sectionItems.map((mat) => (
                    <div
                      key={mat.id}
                      className={`rounded-2xl border p-4 flex flex-col justify-between transition-all ${
                        mat.status === 'Hidden'
                          ? 'bg-[#F8F6F2] border-[#E9DDCD] opacity-70'
                          : 'bg-white border-[#E9DDCD] hover:border-[#8C5835]/50 hover:shadow-md'
                      }`}
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h4 className="font-serif text-base font-bold text-[#292724]">
                              {mat.name}
                            </h4>
                            {mat.spec && (
                              <span className="text-[11px] font-medium text-[#8C5835] block mt-0.5">
                                {mat.spec}
                              </span>
                            )}
                          </div>

                          <button
                            onClick={() => toggleStatus(mat)}
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold cursor-pointer shrink-0 ${
                              mat.status === 'Active'
                                ? 'bg-[#4E7A58]/15 text-[#4E7A58]'
                                : 'bg-[#77736D]/20 text-[#77736D]'
                            }`}
                            title="Toggle Active / Hidden"
                          >
                            {mat.status}
                          </button>
                        </div>

                        {mat.description && (
                          <p className="text-xs text-[#77736D] mt-2 leading-relaxed line-clamp-2">
                            {mat.description}
                          </p>
                        )}
                      </div>

                      <div className="mt-4 pt-3 border-t border-[#F3EFEA] flex items-center justify-between gap-2">
                        <button
                          onClick={() => toggleHeroVisibility(mat)}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10.5px] font-semibold transition-colors cursor-pointer ${
                            mat.showInHero !== false
                              ? 'bg-[#3B2213] text-[#FAF7F2]'
                              : 'bg-[#F3EFEA] text-[#77736D] hover:text-[#292724]'
                          }`}
                          title="Toggle visibility in homepage Hero section"
                        >
                          {mat.showInHero !== false ? (
                            <>
                              <Eye className="w-3 h-3 text-[#D4AF37]" />
                              <span>In Hero</span>
                            </>
                          ) : (
                            <>
                              <EyeOff className="w-3 h-3" />
                              <span>Hero Off</span>
                            </>
                          )}
                        </button>

                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => handleOpenEdit(mat)}
                            className="p-1.5 text-[#77736D] hover:text-[#5B3826] hover:bg-[#FAF7F2] rounded-lg transition-colors cursor-pointer"
                            title="Edit material"
                          >
                            <Edit className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDelete(mat)}
                            className="p-1.5 text-[#77736D] hover:text-[#B8433E] hover:bg-[#B8433E]/10 rounded-lg transition-colors cursor-pointer"
                            title="Delete material"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-8 text-center text-xs text-[#77736D]">
                  No items added under <strong>{section.label}</strong> yet. Click{' '}
                  <button
                    onClick={() => handleOpenAdd(section.id)}
                    className="text-[#5B3826] font-bold underline cursor-pointer"
                  >
                    + Add to {section.name}
                  </button>{' '}
                  to show it in the Hero section and Product form.
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Add / Edit Material Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fade-in">
          <div onClick={() => setIsModalOpen(false)} className="fixed inset-0" />
          <div className="relative bg-white rounded-3xl shadow-2xl max-w-lg w-full max-h-[92vh] flex flex-col z-10 border border-[#E9DDCD] overflow-hidden">
            <div className="p-5 bg-[#5B3826] text-white flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2">
                <Layers className="w-5 h-5 text-[#E9DDCD]" />
                <h3 className="font-serif text-lg font-bold">
                  {editingMaterial ? `Edit ${editingMaterial.name}` : 'Add Wood / Material Item'}
                </h3>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-5 sm:p-6 space-y-4 text-xs text-[#292724] overflow-y-auto">
              {/* Section Selection: 1. Timber, 2. MDF, 3. Veneer, 4. Ply */}
              <div>
                <label className="block font-semibold mb-1.5">Material Section *</label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 sm:gap-2">
                  {MATERIAL_CATEGORIES.map((cat) => {
                    const selected = formData.category === cat.id;
                    return (
                      <button
                        type="button"
                        key={cat.id}
                        onClick={() => setFormData({ ...formData, category: cat.id })}
                        className={`py-2.5 px-2 sm:px-3 rounded-xl border font-bold text-xs transition-all cursor-pointer ${
                          selected
                            ? 'bg-[#5B3826] text-white border-[#5B3826] shadow-xs'
                            : 'bg-[#FAF7F2] text-[#5B3826] border-[#E9DDCD] hover:bg-[#E9DDCD]/50'
                        }`}
                      >
                        {cat.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block font-semibold mb-1">Material Name *</label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder={
                    formData.category === 'timber'
                      ? 'e.g. Burma Teak Timber'
                      : formData.category === 'mdf'
                      ? 'e.g. Moisture-Resistant HDHMR MDF'
                      : formData.category === 'veneer'
                      ? 'e.g. Natural Walnut Veneer'
                      : 'e.g. BWP Marine Grade Ply'
                  }
                  className="w-full px-3 py-2.5 border border-[#E9DDCD] rounded-xl focus:outline-none focus:border-[#5B3826]"
                />
              </div>

              <div>
                <label className="block font-semibold mb-1">Card Image URL or Upload (Optional)</label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={formData.image}
                    onChange={(e) => setFormData({ ...formData, image: e.target.value })}
                    placeholder="Default section photo used if empty..."
                    className="flex-1 px-3 py-2 border border-[#E9DDCD] rounded-xl focus:outline-none focus:border-[#5B3826]"
                  />
                  <label
                    htmlFor="material-image-upload"
                    className="px-3.5 py-2 bg-[#FAF7F2] hover:bg-[#E9DDCD] text-[#5B3826] border border-[#E9DDCD] rounded-xl font-semibold flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload</span>
                  </label>
                  <input
                    id="material-image-upload"
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="hidden"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold mb-1">Grade / Specification</label>
                <input
                  type="text"
                  value={formData.spec}
                  onChange={(e) => setFormData({ ...formData, spec: e.target.value })}
                  placeholder="e.g. 100% Kiln-Seasoned / E1 Grade / 0.6mm Slice"
                  className="w-full px-3 py-2.5 border border-[#E9DDCD] rounded-xl focus:outline-none focus:border-[#5B3826]"
                />
              </div>

              <div>
                <label className="block font-semibold mb-1">Description (Optional)</label>
                <textarea
                  rows={2}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Short note on grain, finish, or durability..."
                  className="w-full px-3 py-2 border border-[#E9DDCD] rounded-xl focus:outline-none focus:border-[#5B3826]"
                />
              </div>

              <div className="flex items-center justify-between gap-4 pt-1">
                <label className="flex items-center gap-2 font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.showInHero}
                    onChange={(e) => setFormData({ ...formData, showInHero: e.target.checked })}
                    className="rounded border-[#E9DDCD] text-[#5B3826] focus:ring-[#5B3826]"
                  />
                  <span>Show in Homepage Hero Section</span>
                </label>

                <select
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                  className="px-3 py-1.5 border border-[#E9DDCD] rounded-xl bg-white font-semibold"
                >
                  <option value="Active">Active</option>
                  <option value="Hidden">Hidden</option>
                </select>
              </div>

              <div className="pt-3 border-t border-[#E9DDCD] flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 bg-white border border-[#E9DDCD] text-[#77736D] rounded-xl font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-5 py-2 bg-[#5B3826] hover:bg-[#4A2E1F] text-white rounded-xl font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  <Check className="w-4 h-4" />
                  <span>{isSaving ? 'Saving...' : editingMaterial ? 'Update Material' : 'Add Material'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
