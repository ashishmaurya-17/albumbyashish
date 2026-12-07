import React, { useEffect, useState } from 'react';
import {
  Check,
  Download,
  Flower2,
  Image as ImageIcon,
  MapPin,
  Trash2,
  UserCheck,
  UserPlus,
  X,
} from 'lucide-react';
import type { PhotoItem, PhotoTag } from '../types/flipix';
import { downloadBotanicalPostcard, downloadOriginalPhoto } from '../utils/downloadHelper';

interface PhotoTagDownloadModalProps {
  photo: PhotoItem | null;
  initialMode: 'tag' | 'download';
  albumTitle: string;
  tags: PhotoTag[];
  viewerName: string;
  onClose: () => void;
  onSaveViewerName: (name: string) => void;
  onAddTag: (photoId: string, tag: Omit<PhotoTag, 'id' | 'taggedAt'>) => void;
  onRemoveTag: (photoId: string, tagId: string) => void;
  onRecordDownload: (photo: PhotoItem, format: 'original' | 'keepsake') => void;
}

export function PhotoTagDownloadModal({
  photo,
  initialMode,
  albumTitle,
  tags,
  viewerName,
  onClose,
  onSaveViewerName,
  onAddTag,
  onRemoveTag,
  onRecordDownload,
}: PhotoTagDownloadModalProps) {
  const [activeTab, setActiveTab] = useState<'tag' | 'download'>(initialMode);
  const [pinPos, setPinPos] = useState<{ x: number; y: number }>({ x: 50, y: 48 });
  const [tagName, setTagName] = useState(viewerName);
  const [tagNote, setTagNote] = useState('');
  const [isSelf, setIsSelf] = useState(true);
  const [downloadFormat, setDownloadFormat] = useState<'original' | 'keepsake'>('original');
  const [isDownloading, setIsDownloading] = useState(false);

  useEffect(() => {
    setActiveTab(initialMode);
  }, [initialMode, photo?.id]);

  useEffect(() => {
    if (viewerName && !tagName) {
      setTagName(viewerName);
    }
  }, [viewerName]);

  useEffect(() => {
    if (!photo) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [photo, onClose]);

  if (!photo) return null;

  const isViewerAlreadyTagged =
    Boolean(viewerName) &&
    tags.some((t) => t.name.toLowerCase() === viewerName.trim().toLowerCase());

  const handleImageClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.round(((e.clientX - rect.left) / rect.width) * 100);
    const y = Math.round(((e.clientY - rect.top) / rect.height) * 100);
    setPinPos({
      x: Math.max(6, Math.min(94, x)),
      y: Math.max(8, Math.min(92, y)),
    });
  };

  const handleSubmitTag = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = tagName.trim();
    if (!cleaned) return;
    if (isSelf) {
      onSaveViewerName(cleaned);
    }
    onAddTag(photo.id, {
      name: cleaned,
      x: pinPos.x,
      y: pinPos.y,
      note: tagNote.trim() || undefined,
      isSelf,
    });
    setTagNote('');
    if (!isSelf) {
      setTagName('');
    }
  };

  const executeDownload = async (tagBeforeDownload: boolean) => {
    setIsDownloading(true);
    try {
      const cleaned = tagName.trim();
      const updatedNames = tags.map((t) => t.name);

      if (tagBeforeDownload && cleaned) {
        onSaveViewerName(cleaned);
        if (!tags.some((t) => t.name.toLowerCase() === cleaned.toLowerCase())) {
          onAddTag(photo.id, {
            name: cleaned,
            x: pinPos.x,
            y: pinPos.y,
            note: 'Identified while downloading',
            isSelf: true,
          });
          updatedNames.push(cleaned);
        }
      }

      if (downloadFormat === 'keepsake') {
        await downloadBotanicalPostcard(photo, albumTitle, updatedNames);
      } else {
        await downloadOriginalPhoto(photo);
      }
      onRecordDownload(photo, downloadFormat);
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="inspect-photo-title"
      className="fixed inset-0 z-[60] bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl bg-white dark:bg-[#131117] border border-[#E5DCD0] dark:border-zinc-800 rounded-3xl shadow-2xl overflow-hidden animate-scale-in my-auto"
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#ECE4D9] dark:border-zinc-800 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h3
              id="inspect-photo-title"
              className="font-serif text-lg sm:text-xl font-semibold text-[#1F1A18] dark:text-white truncate"
            >
              {photo.caption || 'Memory Detail'}
            </h3>
            <p className="text-xs text-[#736458] dark:text-zinc-400">
              Tap anywhere on the photograph to place a name pin
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close photo inspector"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#66594E] dark:text-zinc-400 hover:bg-[#F3ECE2] dark:hover:bg-zinc-800 hover:text-[#1F1A18] dark:hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body Split */}
        <div className="grid grid-cols-1 lg:grid-cols-12">
          {/* Interactive Photo Stage (Tap to Drop Pin) */}
          <div className="lg:col-span-7 bg-[#F5EFE6] dark:bg-[#0A090C] p-4 sm:p-5 flex items-center justify-center border-b lg:border-b-0 lg:border-r border-[#ECE4D9] dark:border-zinc-800">
            <div
              onClick={handleImageClick}
              role="button"
              tabIndex={0}
              aria-label="Click to choose where to place the person tag on this photograph"
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  setPinPos({ x: 50, y: 50 });
                }
              }}
              className="relative max-h-[54vh] w-full rounded-2xl overflow-hidden bg-black/90 cursor-crosshair flex items-center justify-center"
            >
              <img
                src={photo.url}
                alt={photo.caption}
                referrerPolicy="no-referrer"
                className="max-h-[54vh] w-auto object-contain select-none"
              />

              {/* Existing Tags */}
              {tags.map((tag) => (
                <div
                  key={tag.id}
                  style={{ left: `${tag.x}%`, top: `${tag.y}%` }}
                  className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center pointer-events-none"
                >
                  <span className="w-3.5 h-3.5 rounded-full bg-amber-400 ring-2 ring-white shadow-md" />
                  <span className="mt-1 px-2 py-0.5 rounded-md bg-black/80 text-white text-[11px] font-medium whitespace-nowrap shadow">
                    {tag.name}
                  </span>
                </div>
              ))}

              {/* Active Placement Marker */}
              <div
                style={{ left: `${pinPos.x}%`, top: `${pinPos.y}%` }}
                aria-hidden="true"
                className="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none"
              >
                <div className="w-7 h-7 rounded-full border-2 border-rose-400 bg-rose-500/20 flex items-center justify-center shadow">
                  <MapPin className="w-3.5 h-3.5 text-white" />
                </div>
              </div>
            </div>
          </div>

          {/* Right Panel: Tag & Download Controls */}
          <div className="lg:col-span-5 p-5 flex flex-col justify-between gap-5 max-h-[65vh] overflow-y-auto">
            <div>
              {/* Segmented Functional Mode Switch */}
              <div
                role="tablist"
                aria-label="Photo action tabs"
                className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#F3ECE2] dark:bg-zinc-900 mb-5"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'tag'}
                  onClick={() => setActiveTab('tag')}
                  className={`min-h-[40px] flex items-center justify-center gap-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    activeTab === 'tag'
                      ? 'bg-white dark:bg-[#1E1B24] text-[#1F1A18] dark:text-white shadow-sm'
                      : 'text-[#6B5D52] dark:text-zinc-400 hover:text-[#1F1A18] dark:hover:text-zinc-200'
                  }`}
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>Identify & Tag</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'download'}
                  onClick={() => setActiveTab('download')}
                  className={`min-h-[40px] flex items-center justify-center gap-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    activeTab === 'download'
                      ? 'bg-white dark:bg-[#1E1B24] text-[#1F1A18] dark:text-white shadow-sm'
                      : 'text-[#6B5D52] dark:text-zinc-400 hover:text-[#1F1A18] dark:hover:text-zinc-200'
                  }`}
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download</span>
                </button>
              </div>

              {activeTab === 'tag' ? (
                <div className="space-y-5">
                  <form onSubmit={handleSubmitTag} className="space-y-3">
                    <div className="flex items-center justify-between">
                      <label
                        htmlFor="tag-person-name"
                        className="text-xs font-semibold text-[#3A3029] dark:text-zinc-200"
                      >
                        Who is in this photograph?
                      </label>
                      <span className="text-[11px] font-mono text-[#8A7A6C] dark:text-zinc-500 tabular-nums">
                        Pin {pinPos.x}%, {pinPos.y}%
                      </span>
                    </div>

                    <input
                      id="tag-person-name"
                      type="text"
                      value={tagName}
                      onChange={(e) => setTagName(e.target.value)}
                      placeholder="Enter your name or friend's name"
                      className="w-full min-h-[44px] bg-[#FAF7F2] dark:bg-[#0B0A0E] border border-[#DDD3C6] dark:border-zinc-800 rounded-xl px-3.5 py-2 text-sm text-[#1F1A18] dark:text-white focus:border-amber-600 outline-none"
                      required
                    />

                    <input
                      type="text"
                      value={tagNote}
                      onChange={(e) => setTagNote(e.target.value)}
                      placeholder="Optional memory note (e.g. By the rose arch)"
                      aria-label="Optional memory note"
                      className="w-full min-h-[42px] bg-[#FAF7F2] dark:bg-[#0B0A0E] border border-[#DDD3C6] dark:border-zinc-800 rounded-xl px-3.5 py-2 text-xs text-[#1F1A18] dark:text-white focus:border-amber-600 outline-none"
                    />

                    <label className="flex items-center gap-2.5 text-xs text-[#594C42] dark:text-zinc-300 cursor-pointer py-1">
                      <input
                        type="checkbox"
                        checked={isSelf}
                        onChange={(e) => setIsSelf(e.target.checked)}
                        className="w-4 h-4 accent-amber-600 rounded"
                      />
                      <span>This is me — remember my name for this album</span>
                    </label>

                    <button
                      type="submit"
                      className="w-full min-h-[44px] flex items-center justify-center gap-2 rounded-xl bg-amber-600 hover:bg-amber-700 dark:bg-amber-500 dark:hover:bg-amber-400 text-white dark:text-zinc-950 text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
                    >
                      <UserCheck className="w-4 h-4" />
                      <span>Save Name Tag</span>
                    </button>
                  </form>

                  {/* Tagged People List */}
                  <div className="pt-4 border-t border-[#ECE4D9] dark:border-zinc-800">
                    <h4 className="text-xs font-semibold text-[#5C4E43] dark:text-zinc-400 mb-2.5">
                      Identified People ({tags.length})
                    </h4>
                    {tags.length === 0 ? (
                      <p className="text-xs text-[#8A7B6E] dark:text-zinc-500">
                        No one tagged yet. Tap the photo and add your name above.
                      </p>
                    ) : (
                      <ul className="divide-y divide-[#EFE8DE] dark:divide-zinc-800/80">
                        {tags.map((tag) => (
                          <li
                            key={tag.id}
                            className="py-2.5 flex items-center justify-between gap-2"
                          >
                            <div className="min-w-0">
                              <p className="text-sm font-medium text-[#1F1A18] dark:text-zinc-100 truncate">
                                {tag.name}
                                {tag.isSelf && (
                                  <span className="ml-2 text-xs font-normal text-amber-700 dark:text-amber-400">
                                    · You
                                  </span>
                                )}
                              </p>
                              {tag.note && (
                                <p className="text-xs text-[#7D6E61] dark:text-zinc-400 truncate">
                                  {tag.note}
                                </p>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() => onRemoveTag(photo.id, tag.id)}
                              aria-label={`Remove tag for ${tag.name}`}
                              className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-[#8A7A6C] hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Format Picker */}
                  <div className="space-y-2">
                    <p className="text-xs font-semibold text-[#3A3029] dark:text-zinc-200">
                      Choose Download Format
                    </p>
                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => setDownloadFormat('original')}
                        className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                          downloadFormat === 'original'
                            ? 'border-amber-600 dark:border-amber-400 bg-amber-50/70 dark:bg-amber-500/10'
                            : 'border-[#E5DCD0] dark:border-zinc-800 hover:border-amber-500/40'
                        }`}
                      >
                        <ImageIcon className="w-4 h-4 text-amber-700 dark:text-amber-400 mb-1.5" />
                        <p className="text-xs font-semibold text-[#1F1A18] dark:text-white">
                          Original Photo
                        </p>
                        <p className="text-[11px] text-[#7A6B5E] dark:text-zinc-400 mt-0.5">
                          Full-res JPEG file
                        </p>
                      </button>

                      <button
                        type="button"
                        onClick={() => setDownloadFormat('keepsake')}
                        className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                          downloadFormat === 'keepsake'
                            ? 'border-amber-600 dark:border-amber-400 bg-amber-50/70 dark:bg-amber-500/10'
                            : 'border-[#E5DCD0] dark:border-zinc-800 hover:border-amber-500/40'
                        }`}
                      >
                        <Flower2 className="w-4 h-4 text-rose-600 dark:text-rose-400 mb-1.5" />
                        <p className="text-xs font-semibold text-[#1F1A18] dark:text-white">
                          Botanical Card
                        </p>
                        <p className="text-[11px] text-[#7A6B5E] dark:text-zinc-400 mt-0.5">
                          Framed with names
                        </p>
                      </button>
                    </div>
                  </div>

                  {/* Identify Yourself Prompt before Downloading */}
                  {!isViewerAlreadyTagged ? (
                    <div className="p-4 rounded-2xl bg-[#FAF6F0] dark:bg-[#191620] border border-[#E6DDD1] dark:border-zinc-800 space-y-3">
                      <p className="text-xs font-semibold text-[#2A221E] dark:text-zinc-100">
                        Are you in this album memory?
                      </p>
                      <p className="text-xs text-[#6E5F53] dark:text-zinc-400 leading-relaxed">
                        Tag your name before downloading so everyone knows who appears in this photo.
                      </p>
                      <input
                        type="text"
                        value={tagName}
                        onChange={(e) => setTagName(e.target.value)}
                        placeholder="Your name (optional)"
                        aria-label="Tag your name before downloading"
                        className="w-full min-h-[42px] bg-white dark:bg-[#0D0B10] border border-[#DDD3C6] dark:border-zinc-800 rounded-xl px-3 py-2 text-sm text-[#1F1A18] dark:text-white focus:border-amber-600 outline-none"
                      />

                      <div className="flex flex-col gap-2 pt-1">
                        <button
                          type="button"
                          disabled={isDownloading || !tagName.trim()}
                          onClick={() => executeDownload(true)}
                          className="w-full min-h-[44px] flex items-center justify-center gap-2 rounded-xl bg-amber-600 hover:bg-amber-700 dark:bg-amber-500 dark:hover:bg-amber-400 text-white dark:text-zinc-950 text-xs sm:text-sm font-semibold disabled:opacity-45 transition-colors cursor-pointer"
                        >
                          <UserCheck className="w-4 h-4" />
                          <span>
                            {isDownloading ? 'Preparing...' : 'Tag My Name & Download'}
                          </span>
                        </button>

                        <button
                          type="button"
                          disabled={isDownloading}
                          onClick={() => executeDownload(false)}
                          className="w-full min-h-[42px] flex items-center justify-center gap-2 rounded-xl border border-[#DDD3C6] dark:border-zinc-700 hover:bg-[#F3ECE2] dark:hover:bg-zinc-800 text-xs font-medium text-[#4A3E36] dark:text-zinc-300 transition-colors cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Download Directly Without Tagging</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <div className="flex items-center gap-2 text-xs text-emerald-700 dark:text-emerald-400">
                        <Check className="w-4 h-4 shrink-0" />
                        <span>You are identified as {viewerName} in this photograph.</span>
                      </div>
                      <button
                        type="button"
                        disabled={isDownloading}
                        onClick={() => executeDownload(false)}
                        className="w-full min-h-[46px] flex items-center justify-center gap-2 rounded-xl bg-amber-600 hover:bg-amber-700 dark:bg-amber-500 dark:hover:bg-amber-400 text-white dark:text-zinc-950 text-sm font-semibold disabled:opacity-50 transition-colors cursor-pointer"
                      >
                        <Download className="w-4 h-4" />
                        <span>
                          {isDownloading
                            ? 'Preparing Download...'
                            : downloadFormat === 'keepsake'
                            ? 'Download Botanical Card'
                            : 'Download Original Photo'}
                        </span>
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
