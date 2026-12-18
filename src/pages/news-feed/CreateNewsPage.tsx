import { useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { ImagePlus, Loader2, X } from 'lucide-react';
import MainLayout from '@/components/layout/MainLayout';
import { SubmitButton } from '@/components/ui/SubmitButton';
import { ROUTES } from '@/config/routes';
import { inputClass, labelClass } from '@/lib/formStyles';
import { toast } from '@/lib/toast';
import { adminNewsServices } from '@/services/adminNewsServices';
import { categoryServices, type Category } from '@/services/categoryServices';

type MediaItem = { file: File; url: string; type: 'image' | 'video' };

export function CreateNewsPage() {
  const navigate = useNavigate();
  const [categories, setCategories] = useState<Category[]>([]);
  const [loadingCategories, setLoadingCategories] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    caption: '',
    description: '',
    location: '',
    categoryIds: [] as string[],
  });
  const [media, setMedia] = useState<MediaItem[]>([]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const res = await categoryServices.list();
        if (mounted) setCategories(res.data?.categories ?? []);
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to load categories');
      } finally {
        if (mounted) setLoadingCategories(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    return () => {
      media.forEach((m) => URL.revokeObjectURL(m.url));
    };
  }, [media]);

  const canSubmit = useMemo(() => {
    return (
      form.caption.trim().length > 0 &&
      form.categoryIds.length > 0 &&
      !submitting
    );
  }, [form.caption, form.categoryIds.length, submitting]);

  const handleFiles = (files: FileList | null) => {
    if (!files || !files.length) return;
    const next: MediaItem[] = [];
    const remaining = Math.max(0, 5 - media.length);
    Array.from(files)
      .slice(0, remaining)
      .forEach((file) => {
        const isVideo = file.type.startsWith('video/');
        const isImage = file.type.startsWith('image/');
        if (!isVideo && !isImage) return;
        next.push({
          file,
          url: URL.createObjectURL(file),
          type: isVideo ? 'video' : 'image',
        });
      });
    if (next.length === 0 && files.length > 0) {
      toast.error('Select up to 5 image/video files (jpeg, png, webp, gif, mp4, mov, webm).');
    }
    setMedia((prev) => [...prev, ...next]);
  };

  const removeMedia = (index: number) => {
    setMedia((prev) => {
      const copy = [...prev];
      const [removed] = copy.splice(index, 1);
      if (removed) URL.revokeObjectURL(removed.url);
      return copy;
    });
  };

  const toggleCategory = (id: string) => {
    setForm((prev) => {
      const exists = prev.categoryIds.includes(id);
      return {
        ...prev,
        categoryIds: exists ? prev.categoryIds.filter((c) => c !== id) : [...prev.categoryIds, id],
      };
    });
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!form.caption.trim()) {
      toast.error('Caption is required');
      return;
    }
    if (form.categoryIds.length === 0) {
      toast.error('Select at least one category');
      return;
    }

    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append('caption', form.caption.trim());
      if (form.description.trim()) fd.append('description', form.description.trim());
      if (form.location.trim()) fd.append('location', form.location.trim());
      form.categoryIds.forEach((id) => fd.append('categories', id));
      media.forEach((m) => fd.append('media', m.file));

      const res = await adminNewsServices.createNews(fd);
      const created = res.data?.news as any;
      toast.success('News post created and published to all users');
      const id = created?.id || created?._id;
      if (id) {
        navigate(`${ROUTES.newsFeed}/${id}`);
      } else {
        navigate(ROUTES.newsFeed);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to create news post');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <MainLayout>
      <section className="mx-auto flex w-full max-w-[980px] flex-col gap-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <button
              type="button"
              onClick={() => navigate(ROUTES.newsFeed)}
              className="mb-2 text-sm font-medium text-[#007AFF] hover:underline font-poppins"
            >
              ← Back to News Feed
            </button>
            <h1 className="font-poppins text-[24px] font-semibold text-[#1A1A1A]">Create News Post</h1>
            <p className="mt-1 text-sm text-text-secondary font-poppins">
              Publish a news post as admin. It will be visible to all users in the app feed.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="rounded-xl border border-[#DCE5EF] bg-white p-5 shadow-sm sm:p-6">
          <div className="flex flex-col gap-5">
            <label className="flex flex-col">
              <span className={labelClass}>Caption <span className="text-red-500">*</span></span>
              <input
                className={inputClass}
                value={form.caption}
                onChange={(e) => setForm((p) => ({ ...p, caption: e.target.value }))}
                placeholder="Write a clear headline/caption"
                maxLength={300}
                required
              />
            </label>

            <label className="flex flex-col">
              <span className={labelClass}>Description</span>
              <textarea
                className={`${inputClass} min-h-[120px] resize-y py-3`}
                value={form.description}
                onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                placeholder="Add details (optional)"
                maxLength={5000}
              />
            </label>

            <label className="flex flex-col">
              <span className={labelClass}>Location</span>
              <input
                className={inputClass}
                value={form.location}
                onChange={(e) => setForm((p) => ({ ...p, location: e.target.value }))}
                placeholder="e.g. New York, USA (optional)"
                maxLength={120}
              />
            </label>

            <div className="flex flex-col">
              <span className={labelClass}>Categories <span className="text-red-500">*</span></span>
              <div className="mt-1 rounded-lg border border-[#DCE5EF] bg-[#FBFCFE] p-3">
                {loadingCategories ? (
                  <div className="flex items-center gap-2 text-sm text-text-secondary">
                    <Loader2 className="h-4 w-4 animate-spin" /> Loading categories...
                  </div>
                ) : categories.length === 0 ? (
                  <p className="text-sm text-text-secondary">
                    No categories found. Create a category first from the Categories page.
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {categories.map((cat) => {
                      const selected = form.categoryIds.includes(cat.id);
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => toggleCategory(cat.id)}
                          className={`rounded-full border px-3 py-1.5 text-sm font-medium transition-colors font-poppins ${
                            selected
                              ? 'border-[#007AFF] bg-[#007AFF] text-white'
                              : 'border-[#DCE5EF] bg-white text-text-secondary hover:border-[#007AFF]/40'
                          }`}
                        >
                          {cat.name}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
              <p className="mt-1 text-xs text-text-secondary font-poppins">Select one or more categories.</p>
            </div>

            <div className="flex flex-col">
              <span className={labelClass}>Media <span className="text-text-secondary font-normal">(optional)</span></span>
              <div className="mt-1 rounded-lg border border-dashed border-[#C9D7E6] bg-[#FBFCFE] p-4">
                <div className="flex flex-wrap items-center gap-3">
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#DCE5EF] bg-white px-4 py-2 text-sm font-medium text-text-primary hover:bg-gray-50 font-poppins">
                    <ImagePlus className="h-4 w-4 text-[#007AFF]" />
                    Add images/videos
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/quicktime,video/webm"
                      multiple
                      className="hidden"
                      onChange={(e) => {
                        handleFiles(e.target.files);
                        e.currentTarget.value = '';
                      }}
                    />
                  </label>
                  <span className="text-xs text-text-secondary font-poppins">
                    {media.length}/5 selected (optional). Supported: jpeg, png, webp, gif, mp4, mov, webm (max 200MB each).
                  </span>
                </div>

                {media.length > 0 && (
                  <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
                    {media.map((m, idx) => (
                      <div key={`${m.file.name}-${idx}`} className="group relative overflow-hidden rounded-lg border border-[#DCE5EF] bg-gray-100">
                        {m.type === 'video' ? (
                          <video src={m.url} className="h-28 w-full object-cover" />
                        ) : (
                          <img src={m.url} alt={m.file.name} className="h-28 w-full object-cover" />
                        )}
                        <button
                          type="button"
                          onClick={() => removeMedia(idx)}
                          className="absolute right-1 top-1 inline-flex h-6 w-6 items-center justify-center rounded-full bg-black/65 text-white hover:bg-black/80"
                          aria-label="Remove media"
                          title="Remove"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                        <div className="absolute bottom-0 left-0 right-0 bg-black/45 px-1.5 py-1">
                          <p className="truncate text-[10px] text-white font-poppins">{m.file.name}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 border-t border-[#EEF3F8] pt-4">
              <button
                type="button"
                onClick={() => navigate(ROUTES.newsFeed)}
                className="rounded-lg border border-[#DCE5EF] px-4 py-2.5 text-sm font-medium text-text-secondary hover:bg-gray-50 font-poppins"
                disabled={submitting}
              >
                Cancel
              </button>
              <SubmitButton type="submit" isLoading={submitting} disabled={!canSubmit}>
                Publish News
              </SubmitButton>
            </div>
          </div>
        </form>
      </section>
    </MainLayout>
  );
}

export default CreateNewsPage;
