import React, { useState, useEffect } from 'react';
import { Language, BranchOutpost, SaccoContactInfo } from '../types';
import { TRANSLATIONS } from '../i18n/translations';
import { BRANCHES_DATA, SACCO_INFO } from '../data/saccoData';
import { MapPin, Phone, Clock, Search, Building2, Navigation, Edit2, Trash2, Plus, X, ExternalLink, Globe } from 'lucide-react';
import { ImigongoRibbon } from './ImigongoPattern';

export const GAKENKE_MAP_DIRECTIONS_URL =
  'https://www.google.com/maps/dir//Gakenke/@-1.7114734,29.617736,11z/data=!4m17!1m8!3m7!1s0x19dcf39e3202d463:0x1eceb378ea2a23e9!2sGakenke!3b1!8m2!3d-1.6924232!4d29.742604!16s%2Fm%2F02w93vh!4m7!1m0!1m5!1m1!1s0x19dcf39e3202d463:0x1eceb378ea2a23e9!2m2!1d29.742604!2d-1.6924232?entry=ttu&g_ep=EgoyMDI2MTAxMy4wIKXMDSoASAFQAw%3D%3D';

interface BranchLocatorProps {
  currentLang: Language;
  branches?: BranchOutpost[];
  saccoInfo?: SaccoContactInfo;
  isAdmin?: boolean;
  onOpenAdminConsole?: (tab?: string) => void;
  onAddBranch?: (branch: Omit<BranchOutpost, 'id'>) => void;
  onUpdateBranch?: (id: string, updated: Partial<BranchOutpost>) => void;
  onDeleteBranch?: (id: string) => void;
}

export const BranchLocator: React.FC<BranchLocatorProps> = ({
  currentLang,
  branches = BRANCHES_DATA,
  saccoInfo = SACCO_INFO,
  isAdmin = false,
  onOpenAdminConsole,
  onAddBranch,
  onUpdateBranch,
  onDeleteBranch,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [mapMode, setMapMode] = useState<'google' | 'grid'>('google');
  const [outpostModalOpen, setOutpostModalOpen] = useState(false);
  const [editingOutpost, setEditingOutpost] = useState<BranchOutpost | null>(null);
  const [outpostForm, setOutpostForm] = useState({
    name: '',
    sector: '',
    managerName: '',
    managerPhone: '',
    operatingHours: 'Mon-Fri: 7:30 AM - 5:30 PM | Sat: 8:00 AM - 2:00 PM',
    locationDetailsEn: '',
    lat: '-1.7042',
    lng: '29.7891',
  });
  const activeBranches = branches && branches.length > 0 ? branches : BRANCHES_DATA;
  const subBranchesTotal = activeBranches.reduce((acc, b) => acc + (b.subBranches?.length || 0), 0);
  const [selectedBranch, setSelectedBranch] = useState<BranchOutpost>(activeBranches[0] || BRANCHES_DATA[0]);
  const t = TRANSLATIONS[currentLang];

  const openAddOutpostModal = () => {
    setEditingOutpost(null);
    setOutpostForm({
      name: '',
      sector: '',
      managerName: '',
      managerPhone: saccoInfo.phone || '',
      operatingHours: 'Mon-Fri: 7:30 AM - 5:30 PM | Sat: 8:00 AM - 2:00 PM',
      locationDetailsEn: '',
      lat: '-1.7042',
      lng: '29.7891',
    });
    setOutpostModalOpen(true);
  };

  const openEditOutpostModal = (branch: BranchOutpost) => {
    setEditingOutpost(branch);
    setOutpostForm({
      name: branch.name || '',
      sector: branch.sector || '',
      managerName: branch.managerName || '',
      managerPhone: branch.managerPhone || saccoInfo.phone || '',
      operatingHours: branch.operatingHours || 'Mon-Fri: 7:30 AM - 5:30 PM | Sat: 8:00 AM - 2:00 PM',
      locationDetailsEn: branch.locationDetailsEn || '',
      lat: branch.coordinates ? String(branch.coordinates.lat) : '-1.7042',
      lng: branch.coordinates ? String(branch.coordinates.lng) : '29.7891',
    });
    setOutpostModalOpen(true);
  };

  const handleSaveOutpost = (e: React.FormEvent) => {
    e.preventDefault();
    const sector = outpostForm.sector.trim();
    const name = outpostForm.name.trim() || `${sector} Branch`;
    if (!sector) return;

    const parsedLat = Number.parseFloat(outpostForm.lat);
    const parsedLng = Number.parseFloat(outpostForm.lng);
    const coordinates =
      Number.isFinite(parsedLat) && Number.isFinite(parsedLng)
        ? { lat: parsedLat, lng: parsedLng }
        : undefined;

    const payload: Omit<BranchOutpost, 'id'> = {
      name,
      sector,
      managerName: outpostForm.managerName.trim() || 'Branch Manager',
      managerPhone: outpostForm.managerPhone.trim() || saccoInfo.phone || '',
      operatingHours: outpostForm.operatingHours.trim() || 'Mon-Fri: 7:30 AM - 5:30 PM | Sat: 8:00 AM - 2:00 PM',
      locationDetailsEn: outpostForm.locationDetailsEn.trim() || `Located in ${sector} sector, Gakenke District`,
      locationDetailsRw: editingOutpost?.locationDetailsRw || outpostForm.locationDetailsEn.trim() || `Iri mu murenge wa ${sector}, Akarere ka Gakenke`,
      locationDetailsFr: editingOutpost?.locationDetailsFr || outpostForm.locationDetailsEn.trim() || `Située dans le secteur de ${sector}, District de Gakenke`,
      cashService: editingOutpost?.cashService ?? true,
      momoAgent: editingOutpost?.momoAgent ?? true,
      subBranches: editingOutpost?.subBranches || [],
      ...(coordinates ? { coordinates } : {}),
    };

    if (editingOutpost) {
      if (onUpdateBranch) {
        onUpdateBranch(editingOutpost.id, payload);
      } else if (onOpenAdminConsole) {
        onOpenAdminConsole('branches');
      }
    } else if (onAddBranch) {
      onAddBranch(payload);
    } else if (onOpenAdminConsole) {
      onOpenAdminConsole('branches');
    }

    setOutpostModalOpen(false);
    setEditingOutpost(null);
  };

  const handleDeleteOutpost = (branch: BranchOutpost) => {
    if (!onDeleteBranch) {
      if (onOpenAdminConsole) onOpenAdminConsole('branches');
      return;
    }
    if (window.confirm(`Delete "${branch.name}" (${branch.sector}) from Sector Outposts?`)) {
      onDeleteBranch(branch.id);
    }
  };

  useEffect(() => {
    if (activeBranches.length > 0) {
      const updatedSelected = selectedBranch
        ? activeBranches.find((b) => b.id === selectedBranch.id)
        : undefined;
      if (updatedSelected) {
        setSelectedBranch(updatedSelected);
      } else {
        setSelectedBranch(activeBranches[0]);
      }
    }
  }, [branches]);

  const filteredBranches = activeBranches.filter(branch => {
    const q = (searchQuery || '').toLowerCase();
    const name = (branch.name || '').toLowerCase();
    const sector = (branch.sector || '').toLowerCase();
    const manager = (branch.managerName || '').toLowerCase();
    const subMatch = (branch.subBranches || []).some(
      (sub) =>
        (sub.name || '').toLowerCase().includes(q) ||
        (sub.sector || '').toLowerCase().includes(q) ||
        (sub.managerName || '').toLowerCase().includes(q) ||
        (sub.headTellerName || '').toLowerCase().includes(q)
    );
    return name.includes(q) || sector.includes(q) || manager.includes(q) || subMatch;
  });

  return (
    <section id="branches" className="py-16 lg:py-24 bg-white border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-8">
        {/* Header (Aligned to reference picture) */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-2 mb-10">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-800 tracking-wider uppercase mb-2">
              <Building2 className="w-4 h-4 text-emerald-700" />
              <span>
                {currentLang === 'fr'
                  ? `Au service des ${saccoInfo.sectorsCovered || 19} Secteurs (${activeBranches.length} Agences${subBranchesTotal > 0 ? ` · ${subBranchesTotal} Sous-Agences` : ''})`
                  : currentLang === 'rw'
                    ? `Dukorera mu Mirenge ${saccoInfo.sectorsCovered || 19} (Amashami ${activeBranches.length}${subBranchesTotal > 0 ? ` · Utubande ${subBranchesTotal}` : ''})`
                    : `Serving ${saccoInfo.sectorsCovered || 19} Sectors (${activeBranches.length} Branches${subBranchesTotal > 0 ? ` · ${subBranchesTotal} Sub-Branches` : ''})`}
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-slate-900 tracking-tight" style={{ textWrap: 'balance' }}>
              {currentLang === 'fr'
                ? 'Agences & Postes · UBUMWE SACCO GAKENKE'
                : currentLang === 'rw'
                  ? 'Amashami yacu · UBUMWE SACCO GAKENKE'
                  : 'Branches & Outposts · UBUMWE SACCO GAKENKE'}
            </h2>
            <p className="text-slate-600 mt-2 text-sm sm:text-base max-w-3xl">
              {t.branches.subtitle} · {currentLang === 'fr' ? 'Ligne Centrale :' : currentLang === 'rw' ? 'Telefone Rusange :' : 'Central Support Line:'}{' '}
              <strong className="text-slate-900 font-mono-numbers">{saccoInfo.phone}</strong>
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
            {/* Search Box */}
            <div className="relative w-full sm:w-72">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t.branches.searchPlaceholder}
                className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 shadow-2xs"
              />
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            </div>

            {isAdmin && onOpenAdminConsole && (
              <button
                type="button"
                onClick={() => onOpenAdminConsole('branches')}
                className="px-3.5 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold transition-colors cursor-pointer shadow-xs flex items-center justify-center gap-1.5 shrink-0"
              >
                <Edit2 className="w-3.5 h-3.5" />
                <span>
                  {currentLang === 'fr'
                    ? 'Gérer Agences'
                    : currentLang === 'rw'
                      ? 'Gucunga Amashami'
                      : 'Manage Branches'}
                </span>
              </button>
            )}
          </div>
        </div>

        {/* 2-Column Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Outpost List */}
          <div className="lg:col-span-5 space-y-3">
            <div className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2 flex items-center justify-between">
              <span>Available Service Outposts ({filteredBranches.length})</span>
              {isAdmin && onOpenAdminConsole && (
                <button
                  type="button"
                  onClick={() => onOpenAdminConsole('branches')}
                  className="text-[11px] text-emerald-700 hover:underline font-bold"
                >
                  + Add / Edit Branch
                </button>
              )}
            </div>

            <div className="space-y-2.5 max-h-[480px] overflow-y-auto pr-1">
              {filteredBranches.map((branch) => {
                const isSelected = selectedBranch.id === branch.id;
                return (
                  <button
                    key={branch.id}
                    type="button"
                    onClick={() => setSelectedBranch(branch)}
                    className={`w-full text-left p-4 rounded-xl border transition-all flex items-start gap-3.5 cursor-pointer ${isSelected
                      ? 'bg-emerald-50/70 border-emerald-600 shadow-xs'
                      : 'bg-white border-slate-200 hover:border-slate-300'
                      }`}
                  >
                    <div className={`p-2 rounded-lg shrink-0 mt-0.5 ${isSelected ? 'bg-emerald-700 text-white' : 'bg-slate-100 text-slate-600'}`}>
                      <MapPin className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <h4 className="text-sm font-bold text-slate-900 truncate">{branch.name}</h4>
                        <span className="text-[11px] font-semibold text-emerald-800 ml-2">{branch.sector}</span>
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5 truncate">
                        {currentLang === 'fr' ? branch.locationDetailsFr || branch.locationDetailsEn : currentLang === 'rw' ? branch.locationDetailsRw || branch.locationDetailsEn : branch.locationDetailsEn}
                      </p>
                      {branch.subBranches && branch.subBranches.length > 0 && (
                        <div className="mt-1 text-[10px] bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded inline-block font-semibold">
                          {branch.subBranches.length}{' '}
                          {currentLang === 'fr'
                            ? 'Sous-agence(s)'
                            : currentLang === 'rw'
                              ? 'Ishami rito'
                              : 'Sub-branch(es)'}
                        </div>
                      )}
                      <div className="flex items-center gap-3 text-[11px] text-slate-400 mt-2 font-mono-numbers">
                        <span className="flex items-center gap-1">
                          <Phone className="w-3 h-3 text-slate-500" />
                          <span>{branch.managerPhone || saccoInfo.phone}</span>
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Interactive Outpost Detail & Visual Map Box */}
          <div className="lg:col-span-7 bg-slate-50 border border-slate-200 rounded-3xl p-6 sm:p-8 space-y-6 shadow-xs relative overflow-hidden">

            {/* Map Mode Selector & Actions Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 mt-2">
              <div className="inline-flex p-1 bg-slate-200/80 rounded-xl text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setMapMode('google')}
                  className={`px-3 py-1 rounded-lg transition-all flex items-center gap-1.5 cursor-pointer ${mapMode === 'google'
                    ? 'bg-white text-emerald-800 shadow-xs font-bold'
                    : 'text-slate-600 hover:text-slate-900'
                    }`}
                >
                  <Globe className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Google Map</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMapMode('grid')}
                  className={`px-3 py-1 rounded-lg transition-all flex items-center gap-1.5 cursor-pointer ${mapMode === 'grid'
                    ? 'bg-white text-emerald-800 shadow-xs font-bold'
                    : 'text-slate-600 hover:text-slate-900'
                    }`}
                >
                  <MapPin className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Sector Outposts</span>
                </button>
              </div>

              {/* External Google Maps Button with Exact Route */}
              <a
                href={
                  selectedBranch?.coordinates
                    ? `https://www.google.com/maps/dir/?api=1&destination=${selectedBranch.coordinates.lat},${selectedBranch.coordinates.lng}`
                    : `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${selectedBranch?.sector || 'Gakenke'}, Gakenke District, Rwanda`)}`
                }
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer"
                title={`Get driving / walking directions to ${selectedBranch?.name || 'Gakenke'} on Google Maps`}
              >
                <Navigation className="w-3.5 h-3.5" />
                <span>Google Maps Directions</span>
                <ExternalLink className="w-3 h-3 ml-0.5" />
              </a>
            </div>

            {/* Map Display Box */}
            {mapMode === 'google' ? (
              <div className="relative rounded-2xl overflow-hidden border border-slate-300 bg-slate-100 h-72 sm:h-84 shadow-inner">
                {/* Dynamically generated Google Map embed for the selected branch using real district sector location */}
                <iframe
                  key={`map-${selectedBranch?.id || 'default'}-${selectedBranch?.sector || ''}`}
                  title={`${selectedBranch?.name || 'UBUMWE SACCO'} Location Map`}
                  src={`https://maps.google.com/maps?q=${encodeURIComponent(
                    `${selectedBranch?.sector || 'Gakenke'}, Gakenke District, Rwanda`
                  )}&t=&z=14&ie=UTF8&iwloc=&output=embed`}
                  className="w-full h-full border-0"
                  loading="lazy"
                  allowFullScreen
                />
                <div className="absolute bottom-2 left-2 right-2 bg-slate-900/95 text-white px-3.5 py-2.5 rounded-xl text-xs flex items-center justify-between pointer-events-auto border border-white/10 shadow-lg">
                  <div className="flex items-center gap-2 truncate">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse shrink-0" />
                    <div className="truncate">
                      <span className="font-bold text-white text-xs block truncate">
                        {selectedBranch?.name || 'UBUMWE SACCO GAKENKE'}
                      </span>
                      <span className="text-[11px] text-emerald-300 font-medium block truncate">
                        Sector: {selectedBranch?.sector || 'Gakenke'} · {selectedBranch?.locationDetailsEn || 'Gakenke District, Rwanda'}
                      </span>
                    </div>
                  </div>
                  <a
                    href={
                      selectedBranch?.coordinates
                        ? `https://www.google.com/maps/dir/?api=1&destination=${selectedBranch.coordinates.lat},${selectedBranch.coordinates.lng}`
                        : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${selectedBranch?.sector || 'Gakenke'}, Gakenke District, Rwanda`)}`
                    }
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-emerald-300 hover:text-white font-bold flex items-center gap-1.5 shrink-0 ml-3 text-[11px] bg-emerald-700 hover:bg-emerald-600 px-2.5 py-1.5 rounded-lg border border-emerald-600 transition-colors shadow-xs"
                  >
                    <span>Open in Google Maps</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
            ) : (
              <div className="relative rounded-2xl overflow-hidden border border-slate-300 bg-slate-900 h-64 sm:h-72 flex items-center justify-center text-white">
                <div className="absolute inset-0 bg-[radial-gradient(#10b981_1px,transparent_1px)] [background-size:16px_16px] opacity-20 pointer-events-none" />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/40 to-slate-950/80 pointer-events-none" />

                <div className="relative z-10 w-full h-full p-5 sm:p-6 flex flex-col justify-between gap-2">
                  <div className="flex flex-wrap justify-between items-center gap-2 text-xs">
                    <div className="flex items-center gap-1.5 bg-slate-900/80 px-2.5 py-1 rounded-md border border-slate-700">
                      <Navigation className="w-3.5 h-3.5 text-emerald-400" />
                      <span className="font-semibold text-slate-200">Gakenke District</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-mono-numbers text-slate-400">
                        {selectedBranch?.coordinates
                          ? `${selectedBranch.coordinates.lat.toFixed(4)}° S, ${selectedBranch.coordinates.lng.toFixed(4)}° E`
                          : ''}
                      </span>
                      {isAdmin && (onAddBranch || onOpenAdminConsole) && (
                        <button
                          type="button"
                          onClick={() => (onAddBranch ? openAddOutpostModal() : onOpenAdminConsole?.('branches'))}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold transition-colors cursor-pointer shadow-xs"
                          title="Add Sector Outpost"
                        >
                          <Plus className="w-3 h-3" />
                          <span>Add Outpost</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Sector Pins */}
                  <div className="grid grid-cols-3 gap-2 my-auto max-h-40 overflow-y-auto pr-1">
                    {activeBranches.map((b) => (
                      <div
                        key={b.id}
                        className={`relative group rounded-lg border transition-all ${selectedBranch?.id === b.id
                          ? 'bg-emerald-600/90 border-emerald-400 text-white shadow-lg'
                          : 'bg-slate-800/80 border-slate-700 text-slate-300 hover:bg-slate-700'
                          }`}
                      >
                        <button
                          type="button"
                          onClick={() => setSelectedBranch(b)}
                          className="w-full text-center p-2 cursor-pointer"
                        >
                          <MapPin className="w-3.5 h-3.5 mx-auto mb-0.5 text-emerald-300" />
                          <div className="text-[11px] font-bold truncate">{b.sector}</div>
                        </button>
                        {isAdmin && (onUpdateBranch || onDeleteBranch) && (
                          <div className="absolute top-1 right-1 flex items-center gap-0.5 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                            {onUpdateBranch && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  openEditOutpostModal(b);
                                }}
                                className="p-1 rounded bg-slate-950/80 hover:bg-emerald-700 text-emerald-300 hover:text-white cursor-pointer"
                                title={`Edit ${b.sector}`}
                              >
                                <Edit2 className="w-2.5 h-2.5" />
                              </button>
                            )}
                            {onDeleteBranch && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleDeleteOutpost(b);
                                }}
                                className="p-1 rounded bg-slate-950/80 hover:bg-rose-600 text-rose-300 hover:text-white cursor-pointer"
                                title={`Delete ${b.sector}`}
                              >
                                <Trash2 className="w-2.5 h-2.5" />
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Outpost Details */}
            {selectedBranch && (
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-200">
                  <div>
                    <h3 className="text-xl font-extrabold text-slate-900">{selectedBranch.name}</h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {currentLang === 'fr' ? selectedBranch.locationDetailsFr || selectedBranch.locationDetailsEn : currentLang === 'rw' ? selectedBranch.locationDetailsRw || selectedBranch.locationDetailsEn : selectedBranch.locationDetailsEn}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {isAdmin && onOpenAdminConsole && (
                      <button
                        type="button"
                        onClick={() => onOpenAdminConsole('branches')}
                        className="inline-flex items-center gap-1.5 px-3 py-2 bg-emerald-100 hover:bg-emerald-200 text-emerald-800 rounded-lg text-xs font-bold transition-colors cursor-pointer border border-emerald-300"
                        title="Edit this branch in Admin Console"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                        <span>
                          {currentLang === 'fr'
                            ? "Modifier l'Agence"
                            : currentLang === 'rw'
                              ? 'Hindura Ishami'
                              : 'Edit Branch'}
                        </span>
                      </button>
                    )}
                    <a
                      href={`tel:${selectedBranch.managerPhone || saccoInfo.phone}`}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-xs font-bold transition-colors shrink-0 font-mono-numbers"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      <span>Call {selectedBranch.managerPhone || saccoInfo.phone}</span>
                    </a>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div className="p-3 bg-white rounded-xl border border-slate-200">
                    <span className="text-slate-500 block">{t.branches.manager}</span>
                    <span className="font-bold text-slate-900 text-sm mt-0.5 block">{selectedBranch.managerName}</span>
                    <span className="text-emerald-700 font-mono-numbers mt-1 block">Help: {selectedBranch.managerPhone || saccoInfo.phone}</span>
                  </div>

                  <div className="p-3 bg-white rounded-xl border border-slate-200">
                    <span className="text-slate-500 block">{t.branches.workingHours}</span>
                    <span className="font-semibold text-slate-800 mt-0.5 block flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-slate-400" />
                      <span>{selectedBranch.operatingHours}</span>
                    </span>
                  </div>
                </div>

                {/* Sub-branches list */}
                {((selectedBranch.subBranches && selectedBranch.subBranches.length > 0) || isAdmin) && (
                  <div className="p-4 bg-white rounded-2xl border border-emerald-200 space-y-2.5">
                    <div className="text-xs font-extrabold text-emerald-900 uppercase tracking-wider flex flex-wrap items-center justify-between gap-2">
                      <span>Registered Sub-branches &amp; Registration Points</span>
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded-full text-[10px]">
                          {selectedBranch.subBranches?.length || 0} Outposts
                        </span>
                        {isAdmin && onOpenAdminConsole && (
                          <button
                            type="button"
                            onClick={() => onOpenAdminConsole('branches')}
                            className="px-2 py-0.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-full text-[10px] font-bold cursor-pointer transition-colors"
                          >
                            + Manage Sub-branches
                          </button>
                        )}
                      </div>
                    </div>
                    {selectedBranch.subBranches && selectedBranch.subBranches.length > 0 ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {selectedBranch.subBranches.map((sub) => (
                          <div key={sub.id} className="p-2.5 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-1">
                            <div className="font-bold text-slate-900">{sub.name}</div>
                            <div className="text-slate-500 text-[11px]">
                              Sector: {sub.sector} · Mgr: {sub.managerName}
                            </div>
                            {sub.headTellerName && (
                              <div className="text-emerald-800 font-semibold text-[11px]">
                                Head Teller: {sub.headTellerName}
                              </div>
                            )}
                            {sub.phone && (
                              <div className="text-slate-500 font-mono-numbers text-[11px]">
                                Tel: {sub.phone}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-slate-500">No sub-branches registered for this branch yet.</p>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Add / Edit Sector Outpost Modal (Admin IT Only) */}
      {isAdmin && outpostModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-lg w-full overflow-hidden">
            <div className="bg-slate-900 text-white px-5 py-4 flex items-center justify-between border-b border-emerald-500/30">
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-emerald-400" />
                <h3 className="text-sm font-extrabold tracking-wide">
                  {editingOutpost ? `Edit Sector Outpost — ${editingOutpost.sector}` : 'Add New Sector Outpost'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setOutpostModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveOutpost} className="p-5 space-y-3.5 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Sector Name *</label>
                  <input
                    type="text"
                    required
                    value={outpostForm.sector}
                    onChange={(e) => setOutpostForm((p) => ({ ...p, sector: e.target.value }))}
                    placeholder="e.g. Gakenke"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:border-emerald-600 focus:outline-none text-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Branch / Outpost Name</label>
                  <input
                    type="text"
                    value={outpostForm.name}
                    onChange={(e) => setOutpostForm((p) => ({ ...p, name: e.target.value }))}
                    placeholder="e.g. Gakenke Branch"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:border-emerald-600 focus:outline-none text-slate-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Branch Manager</label>
                  <input
                    type="text"
                    value={outpostForm.managerName}
                    onChange={(e) => setOutpostForm((p) => ({ ...p, managerName: e.target.value }))}
                    placeholder="Full name"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:border-emerald-600 focus:outline-none text-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Phone Number</label>
                  <input
                    type="text"
                    value={outpostForm.managerPhone}
                    onChange={(e) => setOutpostForm((p) => ({ ...p, managerPhone: e.target.value }))}
                    placeholder="e.g. 0786422080"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:border-emerald-600 focus:outline-none text-slate-900 font-mono-numbers"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Location Details</label>
                <input
                  type="text"
                  value={outpostForm.locationDetailsEn}
                  onChange={(e) => setOutpostForm((p) => ({ ...p, locationDetailsEn: e.target.value }))}
                  placeholder="e.g. Located in Gakenke commercial centre"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:border-emerald-600 focus:outline-none text-slate-900"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Working Hours</label>
                <input
                  type="text"
                  value={outpostForm.operatingHours}
                  onChange={(e) => setOutpostForm((p) => ({ ...p, operatingHours: e.target.value }))}
                  placeholder="Mon-Fri: 7:30 AM - 5:30 PM | Sat: 8:00 AM - 2:00 PM"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:border-emerald-600 focus:outline-none text-slate-900"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Latitude</label>
                  <input
                    type="text"
                    value={outpostForm.lat}
                    onChange={(e) => setOutpostForm((p) => ({ ...p, lat: e.target.value }))}
                    placeholder="-1.7042"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:border-emerald-600 focus:outline-none text-slate-900 font-mono-numbers"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Longitude</label>
                  <input
                    type="text"
                    value={outpostForm.lng}
                    onChange={(e) => setOutpostForm((p) => ({ ...p, lng: e.target.value }))}
                    placeholder="29.7891"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:border-emerald-600 focus:outline-none text-slate-900 font-mono-numbers"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setOutpostModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 font-bold hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-bold shadow-xs cursor-pointer"
                >
                  {editingOutpost ? 'Save Changes' : 'Add Outpost'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
};
