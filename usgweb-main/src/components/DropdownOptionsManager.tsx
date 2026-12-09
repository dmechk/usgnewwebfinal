import React, { useState } from 'react';
import {
  DropdownGroupKey,
  DropdownOptionItem,
  DropdownOptionsConfig,
} from '../types';
import { INITIAL_DROPDOWN_OPTIONS } from '../data/saccoData';
import { DROPDOWN_GROUP_META } from '../utils/dropdownOptions';
import {
  Plus,
  Edit2,
  Trash2,
  RotateCcw,
  Search,
  Check,
  X,
  ListChecks,
  ExternalLink,
} from 'lucide-react';

interface DropdownOptionsManagerProps {
  dropdownOptions: DropdownOptionsConfig;
  initialGroup?: DropdownGroupKey;
  onAddOption?: (group: DropdownGroupKey, option: Omit<DropdownOptionItem, 'id'>) => void;
  onUpdateOption?: (
    group: DropdownGroupKey,
    id: string,
    updated: Partial<DropdownOptionItem>
  ) => void;
  onDeleteOption?: (group: DropdownGroupKey, id: string) => void;
  onResetGroup?: (group: DropdownGroupKey) => void;
  onOpenRelatedTab?: (tab: 'employment-types' | 'qualifications') => void;
}

const GROUP_KEYS: DropdownGroupKey[] = [
  'productCategories',
  'announcementCategories',
  'momentCategories',
  'leaderCategories',
  'inquiryTopics',
  'sectors',
  'departments',
  'educationLevels',
  'aiCategories',
];

const slugifyKey = (label: string): string =>
  label
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '') || `opt_${Date.now()}`;

export const DropdownOptionsManager: React.FC<DropdownOptionsManagerProps> = ({
  dropdownOptions,
  initialGroup = 'productCategories',
  onAddOption,
  onUpdateOption,
  onDeleteOption,
  onResetGroup,
  onOpenRelatedTab,
}) => {
  const [selectedGroup, setSelectedGroup] = useState<DropdownGroupKey>(initialGroup);
  const [searchQuery, setSearchQuery] = useState('');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingItemId, setEditingItemId] = useState<string | null>(null);

  const [optKey, setOptKey] = useState('');
  const [optLabelEn, setOptLabelEn] = useState('');
  const [optLabelRw, setOptLabelRw] = useState('');
  const [optLabelFr, setOptLabelFr] = useState('');
  const [optDescription, setOptDescription] = useState('');
  const [optActive, setOptActive] = useState(true);

  const items: DropdownOptionItem[] =
    dropdownOptions[selectedGroup] || INITIAL_DROPDOWN_OPTIONS[selectedGroup] || [];
  const meta = DROPDOWN_GROUP_META[selectedGroup];

  const filteredItems = items.filter((item) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      item.key.toLowerCase().includes(q) ||
      item.labelEn.toLowerCase().includes(q) ||
      (item.labelRw || '').toLowerCase().includes(q) ||
      (item.labelFr || '').toLowerCase().includes(q)
    );
  });

  const openAddForm = () => {
    setEditingItemId(null);
    setOptKey('');
    setOptLabelEn('');
    setOptLabelRw('');
    setOptLabelFr('');
    setOptDescription('');
    setOptActive(true);
    setIsFormOpen(true);
  };

  const openEditForm = (item: DropdownOptionItem) => {
    setEditingItemId(item.id);
    setOptKey(item.key);
    setOptLabelEn(item.labelEn);
    setOptLabelRw(item.labelRw || '');
    setOptLabelFr(item.labelFr || '');
    setOptDescription(item.description || '');
    setOptActive(item.active !== false);
    setIsFormOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!optLabelEn.trim()) return;

    const finalKey =
      optKey.trim() ||
      (selectedGroup === 'sectors' ||
      selectedGroup === 'departments' ||
      selectedGroup === 'educationLevels'
        ? optLabelEn.trim()
        : slugifyKey(optLabelEn));

    const payload: Omit<DropdownOptionItem, 'id'> = {
      key: finalKey,
      labelEn: optLabelEn.trim(),
      labelRw: optLabelRw.trim() || optLabelEn.trim(),
      labelFr: optLabelFr.trim() || optLabelEn.trim(),
      description: optDescription.trim() || undefined,
      active: optActive,
    };

    if (editingItemId && onUpdateOption) {
      onUpdateOption(selectedGroup, editingItemId, payload);
    } else if (onAddOption) {
      onAddOption(selectedGroup, payload);
    }

    setIsFormOpen(false);
    setEditingItemId(null);
  };

  return (
    <div className="space-y-4 animate-in fade-in">
      {/* Header Banner */}
      <div className="p-4 rounded-2xl bg-slate-900 text-white border border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-emerald-400 text-xs font-extrabold uppercase tracking-wider">
            <ListChecks className="w-4 h-4" />
            <span>System-Wide Dropdown Menus Manager (CRUD)</span>
          </div>
          <p className="text-xs text-slate-300 mt-1">
            Add, edit, activate/hide, or remove options across every dropdown menu in forms, filters, and dashboards. Existing records remain safe.
          </p>
        </div>

        {onOpenRelatedTab && (
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onOpenRelatedTab('employment-types')}
              className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 flex items-center gap-1 cursor-pointer border border-slate-700"
            >
              <span>Employment Types</span>
              <ExternalLink className="w-3 h-3 text-emerald-400" />
            </button>
            <button
              type="button"
              onClick={() => onOpenRelatedTab('qualifications')}
              className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 flex items-center gap-1 cursor-pointer border border-slate-700"
            >
              <span>Qualifications</span>
              <ExternalLink className="w-3 h-3 text-emerald-400" />
            </button>
          </div>
        )}
      </div>

      {/* Group Selector Pills */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
        {GROUP_KEYS.map((groupKey) => {
          const groupMeta = DROPDOWN_GROUP_META[groupKey];
          const count = (dropdownOptions[groupKey] || []).length;
          const isSelected = selectedGroup === groupKey;
          return (
            <button
              key={groupKey}
              type="button"
              onClick={() => {
                setSelectedGroup(groupKey);
                setIsFormOpen(false);
                setEditingItemId(null);
                setSearchQuery('');
              }}
              className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                isSelected
                  ? 'bg-emerald-50 border-emerald-500 ring-2 ring-emerald-500/20'
                  : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`text-xs font-extrabold ${
                    isSelected ? 'text-emerald-900' : 'text-slate-800'
                  }`}
                >
                  {groupMeta.title}
                </span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    isSelected
                      ? 'bg-emerald-700 text-white'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {count}
                </span>
              </div>
              <p className="text-[10px] text-slate-500 mt-1 line-clamp-1">
                {groupMeta.usedIn}
              </p>
            </button>
          );
        })}
      </div>

      {/* Active Group Controls */}
      <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div>
            <h4 className="text-sm font-extrabold text-slate-900">{meta.title}</h4>
            <p className="text-[11px] text-slate-500">{meta.subtitle}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {onResetGroup && (
              <button
                type="button"
                onClick={() => {
                  if (
                    window.confirm(
                      `Restore default options for "${meta.title}"? Custom entries in this group will be replaced by system defaults.`
                    )
                  ) {
                    onResetGroup(selectedGroup);
                    setIsFormOpen(false);
                  }
                }}
                className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold flex items-center gap-1 cursor-pointer"
                title="Restore system default options for this group"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Defaults</span>
              </button>
            )}
            <button
              type="button"
              onClick={openAddForm}
              className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 shadow-xs cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Option</span>
            </button>
          </div>
        </div>

        {/* Add / Edit Option Form */}
        {isFormOpen && (
          <form
            onSubmit={handleSave}
            className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200 space-y-3"
          >
            <div className="flex items-center justify-between border-b border-emerald-200 pb-2">
              <span className="text-xs font-extrabold text-emerald-900 uppercase tracking-wider">
                {editingItemId
                  ? `Edit Option in ${meta.title}`
                  : `Add New Option to ${meta.title}`}
              </span>
              <button
                type="button"
                onClick={() => {
                  setIsFormOpen(false);
                  setEditingItemId(null);
                }}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Display Label (English) <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={optLabelEn}
                  onChange={(e) => setOptLabelEn(e.target.value)}
                  placeholder="e.g. Youth Micro-Loans"
                  className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Display Label (Kinyarwanda)
                </label>
                <input
                  type="text"
                  value={optLabelRw}
                  onChange={(e) => setOptLabelRw(e.target.value)}
                  placeholder="Optional RW label"
                  className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Display Label (French)
                </label>
                <input
                  type="text"
                  value={optLabelFr}
                  onChange={(e) => setOptLabelFr(e.target.value)}
                  placeholder="Optional FR label"
                  className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Stored Value / Key
                </label>
                <input
                  type="text"
                  value={optKey}
                  onChange={(e) => setOptKey(e.target.value)}
                  placeholder={meta.keyHint}
                  className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg font-mono"
                />
                <span className="text-[10px] text-slate-500">
                  Leave empty to auto-generate safely from English label.
                </span>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Short Note / Description
                </label>
                <input
                  type="text"
                  value={optDescription}
                  onChange={(e) => setOptDescription(e.target.value)}
                  placeholder="Optional note"
                  className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg"
                />
              </div>
              <div className="flex items-end pb-1">
                <label className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={optActive}
                    onChange={(e) => setOptActive(e.target.checked)}
                    className="rounded text-emerald-600 focus:ring-emerald-500"
                  />
                  <span>Active in Dropdown Menus</span>
                </label>
              </div>
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="submit"
                className="px-4 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                <span>{editingItemId ? 'Update Option' : 'Save Option'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsFormOpen(false);
                  setEditingItemId(null);
                }}
                className="px-3 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-800 rounded-lg text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        {/* Search Input */}
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={`Filter ${meta.title.toLowerCase()}...`}
            className="w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:outline-none focus:border-emerald-500"
          />
        </div>

        {/* Options Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          {filteredItems.map((item) => {
            const isActive = item.active !== false;
            return (
              <div
                key={item.id}
                className={`p-3 rounded-xl border flex items-start justify-between gap-2 transition-colors ${
                  isActive
                    ? 'bg-white border-slate-200'
                    : 'bg-slate-50 border-slate-200 opacity-65'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-extrabold text-slate-900">
                      {item.labelEn}
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-mono">
                      {item.key}
                    </span>
                    {!isActive && (
                      <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-bold">
                        Hidden
                      </span>
                    )}
                  </div>
                  <div className="text-[10px] text-slate-500 mt-1 flex flex-wrap gap-x-3 gap-y-0.5">
                    <span>RW: {item.labelRw || '—'}</span>
                    <span>FR: {item.labelFr || '—'}</span>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  {onUpdateOption && (
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateOption(selectedGroup, item.id, { active: !isActive })
                      }
                      className={`px-2 py-1 rounded text-[10px] font-bold cursor-pointer ${
                        isActive
                          ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                          : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
                      }`}
                      title={isActive ? 'Hide from dropdowns' : 'Show in dropdowns'}
                    >
                      {isActive ? 'Active' : 'Hidden'}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => openEditForm(item)}
                    className="p-1.5 text-slate-400 hover:text-emerald-700 rounded cursor-pointer"
                    title="Edit dropdown option"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  {onDeleteOption && (
                    <button
                      type="button"
                      onClick={() => {
                        if (items.length <= 1) {
                          alert(
                            'At least one option must remain active in this dropdown group.'
                          );
                          return;
                        }
                        if (
                          window.confirm(
                            `Delete option "${item.labelEn}" (${item.key}) from ${meta.title}?`
                          )
                        ) {
                          onDeleteOption(selectedGroup, item.id);
                        }
                      }}
                      className="p-1.5 text-slate-400 hover:text-rose-600 rounded cursor-pointer"
                      title="Delete dropdown option"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {filteredItems.length === 0 && (
          <div className="text-center py-8 text-xs text-slate-400">
            No options match your search in {meta.title}.
          </div>
        )}
      </div>
    </div>
  );
};
