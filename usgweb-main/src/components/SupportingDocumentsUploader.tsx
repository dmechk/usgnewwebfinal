import React, { useState } from 'react';
import { Award, Briefcase, Download, FileText, GraduationCap, Paperclip, Plus, Trash2, Upload } from 'lucide-react';
import { SupportingDocumentCategory, SupportingDocumentItem } from '../types';

export const SUPPORTING_DOC_CATEGORY_OPTIONS: Array<{
  value: SupportingDocumentCategory;
  label: string;
  shortLabel: string;
}> = [
  { value: 'degree', label: 'Academic Degree / Diploma / Transcript', shortLabel: 'Degree / Diploma' },
  { value: 'certificate', label: 'Training / Professional Certificate', shortLabel: 'Certificate' },
  { value: 'work_experience', label: 'Work Experience / Service Certificate', shortLabel: 'Work Experience' },
  { value: 'recommendation', label: 'Recommendation / Reference Letter', shortLabel: 'Recommendation' },
  { value: 'id_copy', label: 'National ID / Driving License Copy', shortLabel: 'ID / License' },
  { value: 'other', label: 'Other Supporting Document', shortLabel: 'Other Document' },
];

export function getSupportingDocCategoryLabel(category: SupportingDocumentCategory): string {
  return (
    SUPPORTING_DOC_CATEGORY_OPTIONS.find((opt) => opt.value === category)?.shortLabel || 'Other Document'
  );
}

const formatFileSize = (bytes?: number): string => {
  if (!bytes || bytes <= 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const renderCategoryIcon = (category: SupportingDocumentCategory) => {
  switch (category) {
    case 'degree':
      return <GraduationCap className="w-3.5 h-3.5 text-emerald-700 shrink-0" />;
    case 'certificate':
      return <Award className="w-3.5 h-3.5 text-amber-600 shrink-0" />;
    case 'work_experience':
      return <Briefcase className="w-3.5 h-3.5 text-emerald-600 shrink-0" />;
    default:
      return <FileText className="w-3.5 h-3.5 text-slate-600 shrink-0" />;
  }
};

interface SupportingDocumentsUploaderProps {
  documents: SupportingDocumentItem[];
  onChange: (nextDocs: SupportingDocumentItem[]) => void;
  onError?: (msg: string) => void;
  compact?: boolean;
  maxFiles?: number;
}

export const SupportingDocumentsUploader: React.FC<SupportingDocumentsUploaderProps> = ({
  documents,
  onChange,
  onError,
  compact = false,
  maxFiles = 10,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<SupportingDocumentCategory>('degree');
  const [customLabel, setCustomLabel] = useState('');

  const handleFilesSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = Array.from(e.target.files || []);
    e.target.value = '';
    if (fileList.length === 0) return;

    const remainingSlots = Math.max(0, maxFiles - documents.length);
    if (remainingSlots === 0) {
      onError?.(`Maximum of ${maxFiles} supporting documents can be attached.`);
      return;
    }

    const filesToRead = fileList.slice(0, remainingSlots);
    const oversized = filesToRead.find((f) => f.size > 10 * 1024 * 1024);
    if (oversized) {
      onError?.(`"${oversized.name}" exceeds the 10MB file limit.`);
      return;
    }

    onError?.('');

    const readOne = (file: File, index: number): Promise<SupportingDocumentItem> =>
      new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = () => {
          resolve({
            id: `sup-doc-${Date.now()}-${index}-${Math.random().toString(36).slice(2, 6)}`,
            category: selectedCategory,
            label: customLabel.trim() || getSupportingDocCategoryLabel(selectedCategory),
            fileName: file.name,
            fileData: typeof reader.result === 'string' ? reader.result : undefined,
            fileType: file.type || undefined,
            fileSize: file.size,
          });
        };
        reader.onerror = () => {
          resolve({
            id: `sup-doc-${Date.now()}-${index}`,
            category: selectedCategory,
            label: customLabel.trim() || getSupportingDocCategoryLabel(selectedCategory),
            fileName: file.name,
            fileType: file.type || undefined,
            fileSize: file.size,
          });
        };
        reader.readAsDataURL(file);
      });

    const loaded = await Promise.all(filesToRead.map((f, idx) => readOne(f, idx)));
    onChange([...documents, ...loaded]);
    setCustomLabel('');
  };

  const handleRemove = (docId: string) => {
    onChange(documents.filter((d) => d.id !== docId));
  };

  const handleCategoryChange = (docId: string, category: SupportingDocumentCategory) => {
    onChange(
      documents.map((d) =>
        d.id === docId
          ? {
              ...d,
              category,
              label:
                !d.label || SUPPORTING_DOC_CATEGORY_OPTIONS.some((o) => o.shortLabel === d.label)
                  ? getSupportingDocCategoryLabel(category)
                  : d.label,
            }
          : d
      )
    );
  };

  return (
    <div
      className={`${
        compact ? 'p-3' : 'p-4 sm:p-5'
      } bg-emerald-50/50 border border-dashed border-emerald-300 rounded-2xl space-y-3`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-bold text-emerald-950 uppercase tracking-wider flex items-center gap-1.5">
          <Paperclip className="w-4 h-4 text-emerald-700" />
          <span>Other Supporting Documents (Degree, Certificates, Work Experience, etc.)</span>
        </span>
        {documents.length > 0 && (
          <span className="text-[11px] font-bold text-emerald-800 bg-emerald-100 px-2.5 py-0.5 rounded-full border border-emerald-200">
            {documents.length} {documents.length === 1 ? 'File Attached' : 'Files Attached'}
          </span>
        )}
      </div>

      <p className="text-[11px] text-emerald-800/80">
        Attach copies of your academic degree/diploma, professional certificates, work experience / service letters, recommendation letters, or ID copy (PDF, Word, or image scans, max 10MB each, up to {maxFiles} files).
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
        <div className="sm:col-span-5">
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value as SupportingDocumentCategory)}
            className="w-full px-3 py-2 bg-white border border-emerald-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-hidden focus:border-emerald-600"
          >
            {SUPPORTING_DOC_CATEGORY_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div className="sm:col-span-4">
          <input
            type="text"
            value={customLabel}
            onChange={(e) => setCustomLabel(e.target.value)}
            placeholder="Optional title (e.g. BSc Finance)"
            className="w-full px-3 py-2 bg-white border border-emerald-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-hidden focus:border-emerald-600"
          />
        </div>

        <div className="sm:col-span-3">
          <label className="w-full cursor-pointer px-3 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold shadow-xs transition-colors flex items-center justify-center gap-1.5">
            <Plus className="w-3.5 h-3.5" />
            <Upload className="w-3.5 h-3.5" />
            <span>Add Files</span>
            <input
              type="file"
              multiple
              accept=".pdf,.doc,.docx,.png,.jpg,.jpeg,.webp,.odt,.txt,*"
              onChange={handleFilesSelected}
              className="hidden"
            />
          </label>
        </div>
      </div>

      {documents.length > 0 && (
        <div className="space-y-2 pt-1">
          {documents.map((doc) => (
            <div
              key={doc.id}
              className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 bg-white px-3 py-2 rounded-xl border border-emerald-200 text-xs shadow-2xs"
            >
              <div className="flex items-center gap-2 min-w-0 flex-1">
                {renderCategoryIcon(doc.category)}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <select
                      value={doc.category}
                      onChange={(e) => handleCategoryChange(doc.id, e.target.value as SupportingDocumentCategory)}
                      className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 focus:outline-hidden"
                    >
                      {SUPPORTING_DOC_CATEGORY_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.shortLabel}
                        </option>
                      ))}
                    </select>
                    {doc.label && doc.label !== getSupportingDocCategoryLabel(doc.category) && (
                      <span className="text-[11px] font-bold text-slate-700 truncate">{doc.label}</span>
                    )}
                  </div>
                  <div className="text-[11px] text-slate-600 truncate mt-0.5">
                    {doc.fileName}
                    {doc.fileSize ? (
                      <span className="text-slate-400 ml-1.5">({formatFileSize(doc.fileSize)})</span>
                    ) : null}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleRemove(doc.id)}
                className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer shrink-0"
                title="Remove file"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

interface SupportingDocumentsListProps {
  documents?: SupportingDocumentItem[];
  compact?: boolean;
}

export const SupportingDocumentsList: React.FC<SupportingDocumentsListProps> = ({
  documents = [],
  compact = false,
}) => {
  if (!Array.isArray(documents) || documents.length === 0) {
    return null;
  }

  return (
    <div className={compact ? 'space-y-1.5' : 'space-y-2'}>
      {documents.map((doc, idx) => (
        <div
          key={doc.id || `${doc.fileName}-${idx}`}
          className="flex items-center justify-between gap-2 text-xs bg-emerald-50/70 p-2 rounded-lg border border-emerald-200"
        >
          <div className="flex items-center gap-2 min-w-0">
            {renderCategoryIcon(doc.category)}
            <div className="min-w-0">
              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 block">
                {doc.label || getSupportingDocCategoryLabel(doc.category)}
              </span>
              <span className="truncate block text-slate-800 font-medium">{doc.fileName}</span>
            </div>
          </div>
          {doc.fileData && (
            <a
              href={doc.fileData}
              download={doc.fileName}
              className="px-2 py-1 bg-white hover:bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-md font-bold text-[10px] flex items-center gap-1 shrink-0"
            >
              <Download className="w-3 h-3" />
              <span>Download</span>
            </a>
          )}
        </div>
      ))}
    </div>
  );
};
