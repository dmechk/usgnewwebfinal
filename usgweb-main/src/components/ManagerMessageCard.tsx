import React, { useRef, useState, useMemo } from 'react';
import { ManagerMessage, Language } from '../types';
import { Quote, Edit2, User, Camera } from 'lucide-react';

interface ManagerMessageCardProps {
  message?: ManagerMessage;
  messages?: ManagerMessage[];
  currentLang: Language;
  isAdmin?: boolean;
  onEdit?: (messageId?: string) => void;
  onUpdateImage?: ((newUrl: string) => void) | ((messageId: string, newUrl: string) => void);
  variant?: 'home' | 'about';
}

export const ManagerMessageCard: React.FC<ManagerMessageCardProps> = ({
  message,
  messages,
  currentLang,
  isAdmin = false,
  onEdit,
  onUpdateImage,
  variant = 'home',
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [activeUploadId, setActiveUploadId] = useState<string | null>(null);

  // Normalize list of messages and prioritize Board Chair first, General Manager second
  const allMessages = useMemo(() => {
    const list = messages && messages.length > 0 ? [...messages] : message ? [message] : [];
    return list.sort((a, b) => {
      const aIsChair = a.authorRole.toLowerCase().includes('chair') || a.titleEn.toLowerCase().includes('chair');
      const bIsChair = b.authorRole.toLowerCase().includes('chair') || b.titleEn.toLowerCase().includes('chair');
      if (aIsChair && !bIsChair) return -1;
      if (!aIsChair && bIsChair) return 1;
      return 0;
    });
  }, [messages, message]);

  const handleFileSelect = (msgId: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string' && onUpdateImage) {
        try {
          (onUpdateImage as any)(msgId, reader.result);
        } catch {
          (onUpdateImage as any)(reader.result);
        }
      }
    };
    reader.readAsDataURL(file);
  };

  const getLocalizedTitle = (msg: ManagerMessage) =>
    currentLang === 'fr'
      ? msg.titleFr || msg.titleEn
      : currentLang === 'rw'
        ? msg.titleRw || msg.titleEn
        : msg.titleEn;

  const getLocalizedBody = (msg: ManagerMessage) =>
    currentLang === 'fr'
      ? msg.bodyFr || msg.bodyEn
      : currentLang === 'rw'
        ? msg.bodyRw || msg.bodyEn
        : msg.bodyEn;

  const renderLeadershipSplitGrid = () => (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
      {allMessages.map((msg) => {
        const title = getLocalizedTitle(msg);
        const body = getLocalizedBody(msg);
        return (
          <article
            key={msg.id}
            className="bg-slate-800/95 rounded-2xl border border-slate-700/80 shadow-xl p-4 sm:p-5 backdrop-blur-md flex flex-col sm:flex-row items-center gap-4 sm:gap-5 hover:border-emerald-500/50 transition-all group"
          >
            {/* Left Passport-Size Portrait */}
            <div className="w-32 h-36 sm:w-36 sm:h-44 shrink-0 self-center rounded-xl overflow-hidden border-2 border-emerald-500/60 shadow-md bg-slate-900 relative">
              {msg.imageUrl ? (
                <img
                  src={msg.imageUrl}
                  alt={msg.authorName}
                  className="w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-slate-400">
                  <User className="w-14 h-14" />
                </div>
              )}

              {isAdmin && (
                <div className="absolute top-2 left-2 flex items-center gap-1 z-20">
                  {onEdit && (
                    <button
                      type="button"
                      onClick={() => onEdit(msg.id)}
                      className="px-2 py-1 bg-slate-950/80 hover:bg-emerald-700 text-white rounded-lg text-[10px] font-bold backdrop-blur-md border border-white/20 flex items-center gap-1 transition-colors cursor-pointer shadow-sm"
                      title="Edit Message"
                    >
                      <Edit2 className="w-2.5 h-2.5" />
                      <span>Edit</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setActiveUploadId(msg.id);
                      fileInputRef.current?.click();
                    }}
                    className="p-1 bg-emerald-600/90 hover:bg-emerald-500 text-white rounded-lg text-[10px] font-bold backdrop-blur-md flex items-center transition-colors cursor-pointer shadow-sm"
                    title="Upload / Change Portrait Picture"
                  >
                    <Camera className="w-2.5 h-2.5" />
                  </button>
                </div>
              )}
            </div>

            {/* Right Leadership Word Content */}
            <div className="flex-1 min-w-0 flex flex-col justify-center space-y-2">
              <div>
                <h4 className="text-base sm:text-lg font-extrabold text-white tracking-tight leading-snug">
                  {msg.authorName}
                </h4>
                <p className="text-xs font-semibold text-emerald-400 mt-0.5">{msg.authorRole}</p>
              </div>

              <div className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-300">
                <Quote className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span className="truncate">{title}</span>
              </div>

              <blockquote className="text-xs sm:text-sm text-slate-200 leading-relaxed italic border-l-2 border-emerald-500/60 pl-3 py-0.5">
                "{body}"
              </blockquote>
            </div>
          </article>
        );
      })}
    </div>
  );

  if (variant === 'home') {
    if (allMessages.length === 0) return null;
    return (
      <section className="relative py-12 lg:py-16 bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900 text-white overflow-hidden border-y border-slate-700/60">
        {/* Hidden file input for uploads */}
        <input
          type="file"
          ref={fileInputRef}
          accept="image/*"
          onChange={(e) => {
            if (activeUploadId) {
              handleFileSelect(activeUploadId, e);
            }
          }}
          className="hidden"
        />
        <div className="max-w-7xl mx-auto px-4 sm:px-8 relative z-10 space-y-8">
          <div className="flex items-center justify-between">
            <h3 className="text-2xl sm:text-3xl font-extrabold text-white">
              {currentLang === 'fr'
                ? 'Paroles de Notre Direction'
                : currentLang === 'rw'
                  ? "Ijambo ry'Ubuyobozi Bukuru"
                  : 'Words from Our Leadership'}
            </h3>
          </div>
          {renderLeadershipSplitGrid()}
        </div>
      </section>
    );
  }

  return renderLeadershipSplitGrid();
};
