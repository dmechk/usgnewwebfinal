import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Edit2,
  Eye,
  EyeOff,
  ExternalLink,
  Megaphone,
  Plus,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import { HeaderAdvertItem, HeaderAdvertsConfig } from '../types';

interface HeaderAdvertsManagerProps {
  config: HeaderAdvertsConfig;
  onUpdateConfig: (next: HeaderAdvertsConfig) => void;
  onResetDefault?: () => void;
}

const DESTINATION_OPTIONS = [
  { value: '', label: 'No Link (Announcement Only)' },
  { value: 'products', label: 'Our Services / Products' },
  { value: 'calculator', label: 'Loan Calculator' },
  { value: 'careers', label: 'Careers & Vacancies' },
  { value: 'branches', label: 'Branches & Outposts' },
  { value: 'announcements', label: 'News & Bulletins' },
  { value: 'contact', label: 'Contact Us' },
];

export const HeaderAdvertsManager: React.FC<HeaderAdvertsManagerProps> = ({
  config,
  onUpdateConfig,
  onResetDefault,
}) => {
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [titleEn, setTitleEn] = useState('');
  const [titleRw, setTitleRw] = useState('');
  const [titleFr, setTitleFr] = useState('');
  const [badgeEn, setBadgeEn] = useState('NOTICE');
  const [badgeRw, setBadgeRw] = useState('ITANGAZO');
  const [badgeFr, setBadgeFr] = useState('AVIS');
  const [linkSection, setLinkSection] = useState('products');
  const [externalUrl, setExternalUrl] = useState('');
  const [isHidden, setIsHidden] = useState(false);

  const items = Array.isArray(config?.items) ? config.items : [];
  const visibleCount = items.filter((item) => !item.hidden).length;
  const speedSeconds = config?.speedSeconds || 28;

  const openCreateForm = () => {
    setEditingId(null);
    setTitleEn('');
    setTitleRw('');
    setTitleFr('');
    setBadgeEn('PROMO');
    setBadgeRw('AMAKURU');
    setBadgeFr('INFO');
    setLinkSection('products');
    setExternalUrl('');
    setIsHidden(false);
    setIsFormOpen(true);
  };

  const openEditForm = (item: HeaderAdvertItem) => {
    setEditingId(item.id);
    setTitleEn(item.titleEn || '');
    setTitleRw(item.titleRw || '');
    setTitleFr(item.titleFr || '');
    setBadgeEn(item.badgeEn || 'NOTICE');
    setBadgeRw(item.badgeRw || 'ITANGAZO');
    setBadgeFr(item.badgeFr || '');
    setLinkSection(item.linkSection || '');
    setExternalUrl(item.externalUrl || '');
    setIsHidden(Boolean(item.hidden));
    setIsFormOpen(true);
  };

  const handleSaveItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!titleEn.trim()) return;

    const payload: HeaderAdvertItem = {
      id: editingId || `adv-${Date.now()}`,
      titleEn: titleEn.trim(),
      titleRw: titleRw.trim() || titleEn.trim(),
      titleFr: titleFr.trim() || titleEn.trim(),
      badgeEn: badgeEn.trim() || 'NOTICE',
      badgeRw: badgeRw.trim() || badgeEn.trim() || 'ITANGAZO',
      badgeFr: badgeFr.trim() || badgeEn.trim() || 'AVIS',
      linkSection: linkSection || undefined,
      externalUrl: externalUrl.trim() || undefined,
      hidden: isHidden,
    };

    const nextItems = editingId
      ? items.map((item) => (item.id === editingId ? payload : item))
      : [payload, ...items];

    onUpdateConfig({
      ...config,
      items: nextItems,
    });
    setIsFormOpen(false);
    setEditingId(null);
  };

  const handleToggleGlobal = () => {
    onUpdateConfig({
      ...config,
      enabled: !config.enabled,
    });
  };

  const handleToggleItemHidden = (id: string) => {
    onUpdateConfig({
      ...config,
      items: items.map((item) =>
        item.id === id ? { ...item, hidden: !item.hidden } : item
      ),
    });
  };

  const handleDeleteItem = (item: HeaderAdvertItem) => {
    if (!window.confirm(`Delete header advert "${item.titleEn}"?`)) return;
    onUpdateConfig({
      ...config,
      items: items.filter((entry) => entry.id !== item.id),
    });
  };

  const handleMoveItem = (index: number, direction: -1 | 1) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= items.length) return;
    const reordered = [...items];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIdx, 0, moved);
    onUpdateConfig({
      ...config,
      items: reordered,
    });
  };

  return (
    <div className="space-y-5 animate-in fade-in">
      {/* Header Banner & Global Controls */}
      <div className="p-5 bg-gradient-to-r from-slate-900 via-slate-800 to-emerald-950 text-white rounded-2xl border border-slate-700/60 shadow-lg">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <Megaphone className="w-4 h-4 text-emerald-400" />
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-widest bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                Header Marquee Adverts (CRUD)
              </span>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                  config.enabled && visibleCount > 0
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40'
                    : 'bg-amber-500/20 text-amber-200 border-amber-400/40'
                }`}
              >
                {config.enabled && visibleCount > 0
                  ? `Live · ${visibleCount} Visible`
                  : config.enabled
                    ? 'No Visible Adverts'
                    : 'Hidden from Header'}
              </span>
            </div>
            <h3 className="text-lg font-extrabold">Header Scrolling Marquee &amp; Promotions</h3>
            <p className="text-xs text-slate-300 max-w-2xl mt-0.5">
              Create, edit, reorder, hide, or delete promotional messages displayed in the scrolling marquee strip inside the website header.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleToggleGlobal}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer border ${
                config.enabled
                  ? 'bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 border-amber-400/40'
                  : 'bg-emerald-600 hover:bg-emerald-500 text-white border-emerald-500'
              }`}
            >
              {config.enabled ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              <span>{config.enabled ? 'Hide Marquee Strip' : 'Show Marquee Strip'}</span>
            </button>

            <button
              type="button"
              onClick={openCreateForm}
              className="px-3.5 py-2 bg-emerald-700 hover:bg-emerald-600 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Advert</span>
            </button>

            {onResetDefault && (
              <button
                type="button"
                onClick={onResetDefault}
                className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-600 rounded-xl text-xs font-semibold flex items-center gap-1 cursor-pointer"
                title="Restore default SACCO adverts"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Defaults</span>
              </button>
            )}
          </div>
        </div>

        {/* Speed Selector */}
        <div className="mt-4 pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs">
          <span className="text-slate-300 font-semibold">Scroll Speed:</span>
          <div className="flex items-center gap-1.5">
            {[
              { label: 'Slow (42s)', value: 42 },
              { label: 'Normal (28s)', value: 28 },
              { label: 'Fast (18s)', value: 18 },
            ].map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => onUpdateConfig({ ...config, speedSeconds: opt.value })}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer transition-colors ${
                  speedSeconds === opt.value
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Add / Edit Form */}
      {isFormOpen && (
        <form
          onSubmit={handleSaveItem}
          className="p-5 bg-emerald-50/40 border border-emerald-200 rounded-2xl space-y-4 animate-in fade-in"
        >
          <div className="flex items-center justify-between border-b border-emerald-200 pb-2">
            <span className="text-xs font-bold text-emerald-950 uppercase tracking-wider">
              {editingId ? 'Edit Header Advert' : 'Create New Header Advert'}
            </span>
            <button
              type="button"
              onClick={() => setIsFormOpen(false)}
              className="text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Badge Tag (English)</label>
              <input
                type="text"
                value={badgeEn}
                onChange={(e) => setBadgeEn(e.target.value)}
                placeholder="e.g. PROMO, USSD *541#, NEW"
                className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Badge Tag (Kinyarwanda)</label>
              <input
                type="text"
                value={badgeRw}
                onChange={(e) => setBadgeRw(e.target.value)}
                placeholder="e.g. ITANGAZO, AMAKURU"
                className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Badge Tag (French)</label>
              <input
                type="text"
                value={badgeFr}
                onChange={(e) => setBadgeFr(e.target.value)}
                placeholder="e.g. INFO, AVIS"
                className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div className="space-y-3 text-xs">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Advert Message (English) *</label>
              <input
                type="text"
                required
                value={titleEn}
                onChange={(e) => setTitleEn(e.target.value)}
                placeholder="Enter scrolling advert or important announcement..."
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Advert Message (Kinyarwanda)</label>
                <input
                  type="text"
                  value={titleRw}
                  onChange={(e) => setTitleRw(e.target.value)}
                  placeholder="Andika itangazo mu Kinyarwanda..."
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Advert Message (French)</label>
                <input
                  type="text"
                  value={titleFr}
                  onChange={(e) => setTitleFr(e.target.value)}
                  placeholder="Texte de l'annonce en français..."
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs items-end">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Click Action (Page Section)</label>
              <select
                value={linkSection}
                onChange={(e) => setLinkSection(e.target.value)}
                className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg"
              >
                {DESTINATION_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Or External URL (Optional)</label>
              <input
                type="url"
                value={externalUrl}
                onChange={(e) => setExternalUrl(e.target.value)}
                placeholder="https://..."
                className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg"
              />
            </div>

            <label className="flex items-center gap-2 px-3 py-2 bg-white border border-slate-300 rounded-lg cursor-pointer select-none">
              <input
                type="checkbox"
                checked={isHidden}
                onChange={(e) => setIsHidden(e.target.checked)}
                className="rounded text-emerald-700 focus:ring-emerald-600"
              />
              <span className="font-bold text-slate-700">Hide this advert from public header</span>
            </label>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-emerald-200">
            <button
              type="button"
              onClick={() => setIsFormOpen(false)}
              className="px-3.5 py-1.5 bg-white border border-slate-300 text-slate-700 rounded-lg text-xs font-bold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-xs"
            >
              <Check className="w-3.5 h-3.5" />
              <span>{editingId ? 'Save Changes' : 'Publish Advert'}</span>
            </button>
          </div>
        </form>
      )}

      {/* Adverts List */}
      {items.length === 0 ? (
        <div className="p-10 text-center bg-white border border-dashed border-slate-300 rounded-2xl text-xs text-slate-500 space-y-2">
          <Megaphone className="w-8 h-8 text-slate-300 mx-auto" />
          <p className="font-bold text-slate-700">No header adverts configured yet.</p>
          <p>Click "Add Advert" above to publish announcements in the header marquee.</p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {items.map((item, idx) => (
            <div
              key={item.id}
              className={`p-4 rounded-2xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                item.hidden
                  ? 'bg-amber-50/40 border-amber-200'
                  : 'bg-white border-slate-200 hover:border-emerald-300 shadow-2xs'
              }`}
            >
              <div className="space-y-1 min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-emerald-100 text-emerald-800 border border-emerald-200">
                    {item.badgeEn || 'NOTICE'}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                      item.hidden
                        ? 'bg-amber-100 text-amber-800 border-amber-200'
                        : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    }`}
                  >
                    {item.hidden ? 'Hidden' : 'Visible'}
                  </span>
                  {item.linkSection && (
                    <span className="text-[10px] text-slate-500 font-semibold">
                      → Links to #{item.linkSection}
                    </span>
                  )}
                  {item.externalUrl && (
                    <span className="text-[10px] text-emerald-700 font-semibold inline-flex items-center gap-0.5">
                      <ExternalLink className="w-2.5 h-2.5" /> External Link
                    </span>
                  )}
                </div>
                <p className="text-xs sm:text-sm font-bold text-slate-900">{item.titleEn}</p>
                {item.titleRw && item.titleRw !== item.titleEn && (
                  <p className="text-[11px] text-slate-500">RW: {item.titleRw}</p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => handleMoveItem(idx, -1)}
                  disabled={idx === 0}
                  className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 disabled:opacity-40 text-slate-700 cursor-pointer"
                  title="Move up"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleMoveItem(idx, 1)}
                  disabled={idx === items.length - 1}
                  className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 disabled:opacity-40 text-slate-700 cursor-pointer"
                  title="Move down"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>

                <button
                  type="button"
                  onClick={() => handleToggleItemHidden(item.id)}
                  className="px-2.5 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer"
                  title={item.hidden ? 'Show in header marquee' : 'Hide from header marquee'}
                >
                  {item.hidden ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                  <span>{item.hidden ? 'Unhide' : 'Hide'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => openEditForm(item)}
                  className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                  <span>Edit</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleDeleteItem(item)}
                  className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                  title="Delete advert"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
