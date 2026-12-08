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
      className="fixed inset-0 z-[60] bg-[#231B18]/45 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl bg-white border border-[#EAE0D4] rounded-3xl shadow-[0_28px_72px_rgba(62,42,30,0.24)] overflow-hidden animate-scale-in my-auto"
      >
        {/* Header */}
        <div className="px-5 py-4 bg-[#FCF8F2] border-b border-[#EFE6DA] flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h3
              id="inspect-photo-title"
              className="font-serif text-lg sm:text-xl font-semibold text-[#231B18] truncate"
            >
              {photo.caption || 'Memory Detail'}
            </h3>
            <p className="text-xs text-[#736156]">
              Tap anywhere on the photograph to place a golden name pin
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close photo inspector"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#736156] hover:bg-[#F3E9DD] hover:text-[#231B18] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body Split */}
        <div className="grid grid-cols-1 lg:grid-cols-12">
          {/* Interactive Photo Stage (Museum Mat Staging) */}
          <div className="lg:col-span-7 bg-[#FAF4EC] p-4 sm:p-6 flex items-center justify-center border-b lg:border-b-0 lg:border-r border-[#EFE6DA]">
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
              className="relative max-h-[54vh] w-full rounded-2xl museum-mat-frame overflow-hidden cursor-crosshair flex items-center justify-center"
            >
              <img
                src={photo.url}
                alt={photo.caption}
                referrerPolicy="no-referrer"
                className="max-h-[50vh] w-auto object-contain select-none rounded-lg"
              />

              {/* Existing Tags */}
              {tags.map((tag) => (
                <div
                  key={tag.id}
                  style={{ left: `${tag.x}%`, top: `${tag.y}%` }}
                  className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center pointer-events-none"
                >
                  <span className="w-3.5 h-3.5 rounded-full bg-[#D99B38] ring-2 ring-white shadow-md" />
                  <span className="mt-1 px-2 py-0.5 rounded-md bg-[#231B18]/85 text-white text-[11px] font-medium whitespace-nowrap shadow">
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
                <div className="w-7 h-7 rounded-full border-2 border-[#C96D7E] bg-[#C96D7E]/25 flex items-center justify-center shadow">
                  <MapPin className="w-3.5 h-3.5 text-[#943B4E]" />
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
                className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#F6EFE6] mb-5"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'tag'}
                  onClick={() => setActiveTab('tag')}
                  className={`min-h-[40px] flex items-center justify-center gap-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    activeTab === 'tag'
                      ? 'bg-white text-[#231B18] shadow-sm'
                      : 'text-[#6E5D53] hover:text-[#231B18]'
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
                      ? 'bg-white text-[#231B18] shadow-sm'
                      : 'text-[#6E5D53] hover:text-[#231B18]'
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
                        className="text-xs font-semibold text-[#3B2F29]"
                      >
                        Who is in this photograph?
                      </label>
                      <span className="text-[11px] font-mono text-[#8A7566] tabular-nums">
                        Pin {pinPos.x}%, {pinPos.y}%
                      </span>
                    </div>

                    <input
                      id="tag-person-name"
                      type="text"
                      value={tagName}
                      onChange={(e) => setTagName(e.target.value)}
                      placeholder="Enter your name or friend's name"
                      className="w-full min-h-[44px] bg-[#FCF9F4] border border-[#E4D8C9] rounded-xl px-3.5 py-2 text-sm text-[#231B18] focus:border-[#B87D28] outline-none"
                      required
                    />

                    <input
                      type="text"
                      value={tagNote}
                      onChange={(e) => setTagNote(e.target.value)}
                      placeholder="Optional memory note (e.g. By the rose arch)"
                      aria-label="Optional memory note"
                      className="w-full min-h-[42px] bg-[#FCF9F4] border border-[#E4D8C9] rounded-xl px-3.5 py-2 text-xs text-[#231B18] focus:border-[#B87D28] outline-none"
                    />

                    <label className="flex items-center gap-2.5 text-xs text-[#5E4E44] cursor-pointer py-1">
                      <input
                        type="checkbox"
                        checked={isSelf}
                        onChange={(e) => setIsSelf(e.target.checked)}
                        className="w-4 h-4 accent-[#B87D28] rounded"
                      />
                      <span>This is me — remember my name for this album</span>
                    </label>

                    <button
                      type="submit"
                      className="w-full min-h-[44px] flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#C08632] to-[#A66E1E] hover:from-[#CC923D] hover:to-[#B57924] text-white text-xs sm:text-sm font-semibold transition-all cursor-pointer"
                    >
                      <UserCheck className="w-4 h-4" />
                      <span>Save Name Tag</span>
                    </button>
                  </form>

                  {/* Tagged People List */}
                  <div className="pt-4 border-t border-[#EFE6DA]">
                    <h4 className="text-xs font-semibold text-[#5E4E44] mb-2.5">
                      Identified People ({tags.length})
                    </h4>
                    {tags.length === 0 ? (
                      <p className="text-xs text-[#8A7566]">
                        No one tagged yet. Tap the photo and add your name above.
                      </p>
                    ) : (
                      <ul className="divide-y divide-[#F3EBE1]">
                        {tags.map((tag) => (
                          <li
                            key={tag.id}
                            className="py-2.5 flex items-center justify-between gap-2"
                          >
                            <div className="min-w-0">
                              <p className="text-sm font-medium text-[#231B18] truncate">
                                {tag.name}
                                {tag.isSelf && (
                                  <span className="ml-2 text-xs font-normal text-[#B87D28]">
                                    · You
                                  </span>
                                )}
                              </p>
                              {tag.note && (
                                <p className="text-xs text-[#7D6B5E] truncate">
                                  {tag.note}
                                </p>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() => onRemoveTag(photo.id, tag.id)}
                              aria-label={`Remove tag for ${tag.name}`}
                              className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-[#8A7566] hover:text-[#A8384F] hover:bg-[#FDF1F3] transition-colors cursor-pointer"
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
                    <p className="text-xs font-semibold text-[#3B2F29]">
                      Choose Download Format
                    </p>
                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => setDownloadFormat('original')}
                        className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                          downloadFormat === 'original'
                            ? 'border-[#B87D28] bg-[#FBF5EA]'
                            : 'border-[#EAE0D4] hover:border-[#B87D28]/50'
                        }`}
                      >
                        <ImageIcon className="w-4 h-4 text-[#B87D28] mb-1.5" />
                        <p className="text-xs font-semibold text-[#231B18]">
                          Original Photo
                        </p>
                        <p className="text-[11px] text-[#7A675B] mt-0.5">
                          Full-res JPEG file
                        </p>
                      </button>

                      <button
                        type="button"
                        onClick={() => setDownloadFormat('keepsake')}
                        className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                          downloadFormat === 'keepsake'
                            ? 'border-[#C96D7E] bg-[#FDF2F4]'
                            : 'border-[#EAE0D4] hover:border-[#C96D7E]/50'
                        }`}
                      >
                        <Flower2 className="w-4 h-4 text-[#C96D7E] mb-1.5" />
                        <p className="text-xs font-semibold text-[#231B18]">
                          Royal Keepsake
                        </p>
                        <p className="text-[11px] text-[#7A675B] mt-0.5">
                          Mat frame &amp; names
                        </p>
                      </button>
                    </div>
                  </div>

                  {/* Identify Yourself Prompt before Downloading */}
                  {!isViewerAlreadyTagged ? (
                    <div className="p-4 rounded-2xl bg-[#FCF8F2] border border-[#EAE0D4] space-y-3">
                      <p className="text-xs font-semibold text-[#231B18]">
                        Are you in this album memory?
                      </p>
                      <p className="text-xs text-[#6E5D53] leading-relaxed">
                        Tag your name before downloading so everyone knows who appears in this photo.
                      </p>
                      <input
                        type="text"
                        value={tagName}
                        onChange={(e) => setTagName(e.target.value)}
                        placeholder="Your name (optional)"
                        aria-label="Tag your name before downloading"
                        className="w-full min-h-[42px] bg-white border border-[#E4D8C9] rounded-xl px-3 py-2 text-sm text-[#231B18] focus:border-[#B87D28] outline-none"
                      />

                      <div className="flex flex-col gap-2 pt-1">
                        <button
                          type="button"
                          disabled={isDownloading || !tagName.trim()}
                          onClick={() => executeDownload(true)}
                          className="w-full min-h-[44px] flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#C08632] to-[#A66E1E] hover:from-[#CC923D] hover:to-[#B57924] text-white text-xs sm:text-sm font-semibold disabled:opacity-45 transition-all cursor-pointer"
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
                          className="w-full min-h-[42px] flex items-center justify-center gap-2 rounded-xl border border-[#E2D6C8] hover:bg-[#F5ECE1] text-xs font-medium text-[#4A3C34] transition-colors cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Download Directly Without Tagging</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <div className="flex items-center gap-2 text-xs text-[#4C7A57]">
                        <Check className="w-4 h-4 shrink-0" />
                        <span>You are identified as {viewerName} in this photograph.</span>
                      </div>
                      <button
                        type="button"
                        disabled={isDownloading}
                        onClick={() => executeDownload(false)}
                        className="w-full min-h-[46px] flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#C08632] to-[#A66E1E] hover:from-[#CC923D] hover:to-[#B57924] text-white text-sm font-semibold disabled:opacity-50 transition-all cursor-pointer"
                      >
                        <Download className="w-4 h-4" />
                        <span>
                          {isDownloading
                            ? 'Preparing Download...'
                            : downloadFormat === 'keepsake'
                            ? 'Download Royal Keepsake Card'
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
