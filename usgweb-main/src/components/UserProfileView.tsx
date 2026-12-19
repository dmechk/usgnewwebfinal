import React, { useState, useRef } from 'react';
import {
  Camera,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Mail,
  Phone,
  Shield,
  User as UserIcon,
  Building2,
  Upload,
} from 'lucide-react';
import { authApi, getUploadUrl } from '../services/api';
import { getRoleMeta } from '../utils/rbac';

interface UserProfileViewProps {
  user: {
    id?: string;
    name: string;
    email: string;
    role: string;
    phone?: string;
    department?: string;
    profilePhoto?: string;
  };
  onUserUpdated: (updated: any) => void;
}

export const UserProfileView: React.FC<UserProfileViewProps> = ({ user, onUserUpdated }) => {
  const [name, setName] = useState(user.name || '');
  const [phone, setPhone] = useState(user.phone || '');
  const [photoUrl, setPhotoUrl] = useState(user.profilePhoto || '');
  const [isSaving, setIsSaving] = useState(false);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const roleMeta = getRoleMeta(user.role);
  const initials =
    (name || user.name || 'US')
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() || '')
      .join('') || 'US';

  const handlePhotoFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    if (!allowed.includes(file.type)) {
      setFeedback({ type: 'error', message: 'Please choose a valid JPG, PNG, WEBP, or GIF image.' });
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setFeedback({ type: 'error', message: 'Profile photo must be smaller than 5MB.' });
      return;
    }

    const previousPhoto = photoUrl;
    setIsUploadingPhoto(true);
    setFeedback(null);
    try {
      const res = await authApi.uploadProfilePhoto(file);
      const updatedUser = res?.data?.user;
      const newUrl = res?.data?.fileUrl || updatedUser?.profilePhoto || '';
      if (newUrl) {
        setPhotoUrl(newUrl);
      }
      if (updatedUser) {
        onUserUpdated(updatedUser);
      } else if (newUrl) {
        onUserUpdated({ ...user, profilePhoto: newUrl });
      }
      setFeedback({ type: 'success', message: 'Profile photo updated and saved.' });
    } catch (err: any) {
      // Preserve existing photo on failure
      setPhotoUrl(previousPhoto);
      setFeedback({
        type: 'error',
        message: err?.message || 'Failed to upload profile photo. Your previous photo has been preserved.',
      });
    } finally {
      setIsUploadingPhoto(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setFeedback({ type: 'error', message: 'Full name is required.' });
      return;
    }

    setIsSaving(true);
    setFeedback(null);
    try {
      const res = await authApi.updateProfile({
        name: name.trim(),
        phone: phone.trim(),
      });
      const updatedUser = res?.data?.user;
      if (updatedUser) {
        onUserUpdated(updatedUser);
      } else {
        onUserUpdated({ ...user, name: name.trim(), phone: phone.trim() });
      }
      setFeedback({ type: 'success', message: 'Profile details saved successfully.' });
    } catch (err: any) {
      setFeedback({
        type: 'error',
        message: err?.message || 'Unable to update profile details.',
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-in fade-in">
      <div className="bg-gradient-to-br from-[#064e3b] via-[#047857] to-[#065f46] rounded-2xl p-6 text-white shadow-md">
        <div className="flex flex-col sm:flex-row sm:items-center gap-5">
          <div className="relative shrink-0">
            {photoUrl ? (
              <img
                src={getUploadUrl(photoUrl)}
                alt={name || user.name}
                className="w-20 h-20 rounded-2xl object-cover border-2 border-white/40 shadow-lg bg-emerald-900"
              />
            ) : (
              <div className="w-20 h-20 rounded-2xl bg-white/15 border-2 border-white/30 flex items-center justify-center text-2xl font-extrabold text-white shadow-lg">
                {initials}
              </div>
            )}
            <button
              type="button"
              disabled={isUploadingPhoto}
              onClick={() => fileInputRef.current?.click()}
              className="absolute -bottom-2 -right-2 w-8 h-8 rounded-xl bg-white text-emerald-800 hover:bg-emerald-50 flex items-center justify-center shadow-md border border-emerald-200 cursor-pointer disabled:opacity-60"
              title="Upload or Replace Profile Photo"
            >
              {isUploadingPhoto ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Camera className="w-4 h-4" />
              )}
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              onChange={handlePhotoFileChange}
              className="hidden"
            />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-extrabold tracking-tight truncate">{name || user.name}</h2>
              <span className="px-2.5 py-0.5 rounded-full bg-white/15 border border-white/25 text-[11px] font-bold font-mono">
                {user.role}
              </span>
            </div>
            <p className="text-xs text-emerald-100 mt-1">{roleMeta.department}</p>
            <p className="text-[11px] text-emerald-200/90 mt-1.5">{roleMeta.summary}</p>
          </div>
        </div>
      </div>

      {feedback && (
        <div
          className={`p-3.5 rounded-xl border text-xs font-medium flex items-center gap-2.5 ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}

      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 space-y-5">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Account Profile &amp; Photo</h3>
            <p className="text-xs text-slate-500">
              Update your display name, telephone contact, and official profile photo.
            </p>
          </div>
          <button
            type="button"
            disabled={isUploadingPhoto}
            onClick={() => fileInputRef.current?.click()}
            className="px-3.5 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>{photoUrl ? 'Replace Photo' : 'Upload Photo'}</span>
          </button>
        </div>

        <form onSubmit={handleSaveProfile} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Full Name
              </label>
              <div className="relative">
                <UserIcon className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  maxLength={120}
                  required
                  className="w-full pl-9 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Phone Number
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  maxLength={30}
                  placeholder="+250 788 000 000"
                  className="w-full pl-9 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-500 mb-1.5">
                Official Email (Read-Only)
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  value={user.email}
                  disabled
                  className="w-full pl-9 pr-3 py-2.5 bg-slate-100 border border-slate-200 rounded-xl text-xs text-slate-500 cursor-not-allowed"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-500 mb-1.5">
                Assigned Role &amp; Department
              </label>
              <div className="relative">
                <Shield className="w-4 h-4 text-emerald-600 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={`${roleMeta.label} · ${user.department || roleMeta.department}`}
                  disabled
                  className="w-full pl-9 pr-3 py-2.5 bg-slate-100 border border-slate-200 rounded-xl text-xs text-slate-600 cursor-not-allowed"
                />
              </div>
            </div>
          </div>

          <div className="pt-2 flex items-center justify-between gap-4">
            <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
              <Building2 className="w-3.5 h-3.5 text-emerald-600" />
              <span>Ubumwe SACCO Gakenke Staff Identity</span>
            </div>
            <button
              type="submit"
              disabled={isSaving}
              className="px-5 py-2.5 bg-[#047857] hover:bg-[#065f46] text-white rounded-xl text-xs font-bold transition-colors cursor-pointer disabled:opacity-60 flex items-center gap-2"
            >
              {isSaving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>{isSaving ? 'Saving...' : 'Save Profile Changes'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
