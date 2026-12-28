import React, {
  type ChangeEvent,
  type FormEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import EmptyState from "./EmptyState";
import { SelectInput, TextAreaInput, TextInput } from "./FormFields";

export interface AdminArtist {
  id: number;
  name: string;
  slug: string;
}

export interface AdminRelease {
  id: number;
  artistId: number;
  artistName: string;
  title: string;
  slug: string;
  type: "song" | "video" | "mixtape" | "album";
  style: string | null;
  audioKey: string | null;
  coverKey: string | null;
  videoKey: string | null;
  youtubeId: string | null;
  lyrics: string | null;
  credits: string | null;
  durationSeconds: number | null;
  sizeBytes: number | null;
  videoSizeBytes: number | null;
  status: "draft" | "published";
  featured: boolean;
  plays: number;
  downloads: number;
}

interface Props {
  initialReleases: AdminRelease[];
  initialArtists: AdminArtist[];
  isDev: boolean;
}

interface FieldErrors {
  title?: string;
  newArtistName?: string;
  cover?: string;
  audio?: string;
  youtube?: string;
}

const PAGE_SIZE = 5;

const MAX_SIZES = {
  audio: 100 * 1024 * 1024,
  video: 500 * 1024 * 1024,
  cover: 5 * 1024 * 1024,
} as const;

const TYPE_OPTIONS = [
  { value: "song", label: "Song" },
  { value: "video", label: "Video / Concert" },
  { value: "mixtape", label: "Mixtape" },
  { value: "album", label: "Album" },
];

const STYLE_OPTIONS = [
  { value: "Worship", label: "Worship" },
  { value: "Praise", label: "Praise" },
  { value: "Acoustic", label: "Acoustic" },
  { value: "Highlife", label: "Highlife" },
  { value: "Choir", label: "Choir" },
  { value: "Contemporary", label: "Contemporary" },
];

const formatDuration = (seconds: number | null): string => {
  if (!seconds || seconds <= 0) return "";
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
};

const formatBytes = (bytes: number | null): string => {
  if (!bytes || bytes <= 0) return "";
  const mb = bytes / (1024 * 1024);
  return mb >= 1
    ? `${mb.toFixed(1)} MB`
    : `${Math.max(1, Math.round(bytes / 1024))} KB`;
};

const extractYoutubeIdClient = (raw: string): string | null => {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (/^[A-Za-z0-9_-]{11}$/.test(trimmed)) return trimmed;
  try {
    const u = new URL(trimmed);
    const host = u.hostname.replace(/^www\./, "");
    if (host === "youtu.be") {
      const id = u.pathname.split("/").filter(Boolean)[0];
      return id && /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null;
    }
    if (host === "youtube.com" || host === "m.youtube.com") {
      if (u.pathname === "/watch") {
        const id = u.searchParams.get("v");
        return id && /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null;
      }
      const parts = u.pathname.split("/").filter(Boolean);
      if (
        parts[0] === "live" &&
        parts[1] &&
        /^[A-Za-z0-9_-]{11}$/.test(parts[1])
      ) {
        return parts[1];
      }
    }
  } catch {
    return null;
  }
  return null;
};

const readMediaDuration = (
  file: File,
  kind: "audio" | "video",
): Promise<number | null> =>
  new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const el = document.createElement(kind);
    el.preload = "metadata";
    el.onloadedmetadata = () => {
      const d =
        Number.isFinite(el.duration) && el.duration > 0
          ? Math.round(el.duration)
          : null;
      URL.revokeObjectURL(url);
      resolve(d);
    };
    el.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(null);
    };
    el.src = url;
  });

const previewMediaUrl = (key: string | null): string | null => {
  if (!key) return null;
  if (key.startsWith("/")) return key;
  return `/media/${key}`;
};

export default function AdminDashboard({
  initialReleases,
  initialArtists,
  isDev,
}: Props) {
  const [releasesList, setReleasesList] =
    useState<AdminRelease[]>(initialReleases);
  const [artistsList, setArtistsList] = useState<AdminArtist[]>(initialArtists);
  const [filter, setFilter] = useState<"all" | "published" | "draft">("all");
  const [page, setPage] = useState(1);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [type, setType] = useState<"song" | "video" | "mixtape" | "album">(
    "song",
  );
  const [style, setStyle] = useState<string>("Worship");
  const [artistMode, setArtistMode] = useState<string>(
    initialArtists[0] ? String(initialArtists[0].id) : "__new__",
  );
  const [newArtistName, setNewArtistName] = useState<string>("");
  const [title, setTitle] = useState<string>("");
  const [audioKey, setAudioKey] = useState<string | null>(null);
  const [coverKey, setCoverKey] = useState<string | null>(null);
  const [videoKey, setVideoKey] = useState<string | null>(null);
  const [durationSeconds, setDurationSeconds] = useState<number | null>(null);
  const [sizeBytes, setSizeBytes] = useState<number | null>(null);
  const [videoSizeBytes, setVideoSizeBytes] = useState<number | null>(null);
  const [youtubeUrl, setYoutubeUrl] = useState<string>("");
  const [credits, setCredits] = useState<string>("");
  const [lyrics, setLyrics] = useState<string>("");
  const [featured, setFeatured] = useState<boolean>(false);

  const [isDirty, setIsDirty] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [uploadLabel, setUploadLabel] = useState<string>("");
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  const typeSelectRef = useRef<HTMLSelectElement>(null);
  const isUploading = uploadProgress !== null && uploadProgress < 100;

  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (isDirty || isUploading) {
        e.preventDefault();
      }
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [isDirty, isUploading]);

  const stats = useMemo(() => {
    let plays = 0;
    let downloads = 0;
    let published = 0;
    let drafts = 0;
    for (const r of releasesList) {
      plays += r.plays;
      downloads += r.downloads;
      if (r.status === "published") published += 1;
      else drafts += 1;
    }
    return { plays, downloads, published, drafts };
  }, [releasesList]);

  const filteredReleases = useMemo(() => {
    if (filter === "all") return releasesList;
    return releasesList.filter((r) => r.status === filter);
  }, [releasesList, filter]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredReleases.length / PAGE_SIZE),
  );
  const safePage = Math.min(page, totalPages);
  const paginatedReleases = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredReleases.slice(start, start + PAGE_SIZE);
  }, [filteredReleases, safePage]);

  const artistOptions = useMemo(
    () => [
      ...artistsList.map((a) => ({ value: String(a.id), label: a.name })),
      { value: "__new__", label: "+ Add new artist..." },
    ],
    [artistsList],
  );

  const parsedYoutubeId = useMemo(
    () => extractYoutubeIdClient(youtubeUrl),
    [youtubeUrl],
  );

  const guardDiscard = (): boolean => {
    if (isUploading) {
      return window.confirm(
        "An upload is still in progress. Leave and cancel it?",
      );
    }
    if (isDirty) {
      return window.confirm("You have unsaved changes. Discard them?");
    }
    return true;
  };

  const resetForm = () => {
    setEditingId(null);
    setType("song");
    setStyle("Worship");
    setArtistMode(artistsList[0] ? String(artistsList[0].id) : "__new__");
    setNewArtistName("");
    setTitle("");
    setAudioKey(null);
    setCoverKey(null);
    setVideoKey(null);
    setDurationSeconds(null);
    setSizeBytes(null);
    setVideoSizeBytes(null);
    setYoutubeUrl("");
    setCredits("");
    setLyrics("");
    setFeatured(false);
    setUploadProgress(null);
    setUploadLabel("");
    setErrorMsg(null);
    setFieldErrors({});
    setIsDirty(false);
  };

  const handleOpenNewUpload = () => {
    if (drawerOpen && !guardDiscard()) return;
    setStatusMsg(null);
    resetForm();
    setDrawerOpen(true);
    setTimeout(() => typeSelectRef.current?.focus(), 60);
  };

  const handleCloseDrawer = () => {
    if (!guardDiscard()) return;
    resetForm();
    setDrawerOpen(false);
  };

  const handleEdit = (r: AdminRelease) => {
    if (drawerOpen && editingId !== r.id && !guardDiscard()) return;
    setEditingId(r.id);
    setType(r.type);
    setStyle(r.style || "Worship");
    setArtistMode(String(r.artistId));
    setNewArtistName("");
    setTitle(r.title);
    setAudioKey(r.audioKey);
    setCoverKey(r.coverKey);
    setVideoKey(r.videoKey);
    setDurationSeconds(r.durationSeconds);
    setSizeBytes(r.sizeBytes);
    setVideoSizeBytes(r.videoSizeBytes);
    setYoutubeUrl(
      r.youtubeId ? `https://www.youtube.com/watch?v=${r.youtubeId}` : "",
    );
    setCredits(r.credits ?? "");
    setLyrics(r.lyrics ?? "");
    setFeatured(Boolean(r.featured));
    setUploadProgress(null);
    setUploadLabel("");
    setErrorMsg(null);
    setFieldErrors({});
    setStatusMsg(null);
    setIsDirty(false);
    setDrawerOpen(true);
    setTimeout(() => typeSelectRef.current?.focus(), 60);
  };

  const uploadFile = async (kind: "audio" | "cover" | "video", file: File) => {
    setErrorMsg(null);
    setStatusMsg(null);

    if (file.size <= 0 || file.size > MAX_SIZES[kind]) {
      setErrorMsg(
        `${kind.toUpperCase()} exceeds the ${formatBytes(MAX_SIZES[kind])} limit.`,
      );
      return;
    }

    const contentType = file.type;
    const allowedTypes: Record<"audio" | "cover" | "video", string[]> = {
      audio: ["audio/mpeg"],
      video: ["video/mp4"],
      cover: ["image/jpeg", "image/png", "image/webp"],
    };

    if (!allowedTypes[kind].includes(contentType)) {
      setErrorMsg(
        `Unsupported ${kind} file type (${contentType || "unknown"}).`,
      );
      return;
    }

    if (kind === "audio") {
      const dur = await readMediaDuration(file, "audio");
      if (dur) setDurationSeconds(dur);
    } else if (kind === "video" && !audioKey) {
      const dur = await readMediaDuration(file, "video");
      if (dur) setDurationSeconds(dur);
    }

    setUploadProgress(0);
    setUploadLabel(`Uploading ${kind.toUpperCase()}...`);

    try {
      const urlRes = await fetch("/api/admin/upload-url", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contentType, sizeBytes: file.size }),
      });

      if (!urlRes.ok) {
        const msg = await urlRes.text();
        throw new Error(msg || "Could not request upload URL.");
      }

      const { key, url } = (await urlRes.json()) as {
        key: string;
        url: string;
      };

      await new Promise<void>((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open("PUT", url);
        xhr.setRequestHeader("Content-Type", contentType);
        xhr.upload.onprogress = (ev) => {
          if (ev.lengthComputable) {
            setUploadProgress(Math.round((ev.loaded / ev.total) * 100));
          }
        };
        xhr.onload = () => {
          if (xhr.status >= 200 && xhr.status < 300) resolve();
          else reject(new Error(`Upload failed (${xhr.status}).`));
        };
        xhr.onerror = () => reject(new Error("Network error during upload."));
        xhr.send(file);
      });

      setUploadProgress(100);
      setIsDirty(true);

      if (kind === "audio") {
        setAudioKey(key);
        setSizeBytes(file.size);
        setFieldErrors((prev) => ({ ...prev, audio: undefined }));
        setUploadLabel(`Ready: MP3 · ${formatBytes(file.size)}`);
      } else if (kind === "video") {
        setVideoKey(key);
        setVideoSizeBytes(file.size);
        setUploadLabel(`Ready: MP4 · ${formatBytes(file.size)}`);
      } else {
        setCoverKey(key);
        setFieldErrors((prev) => ({ ...prev, cover: undefined }));
        setUploadLabel(`Ready: Cover · ${formatBytes(file.size)}`);
      }
    } catch (err) {
      setUploadProgress(null);
      setUploadLabel("");
      setErrorMsg(err instanceof Error ? err.message : "Upload failed.");
    }
  };

  const refreshCatalog = async () => {
    const res = await fetch("/api/admin/releases");
    if (res.ok) {
      const data = (await res.json()) as { releases: AdminRelease[] };
      setReleasesList(data.releases);
    }
  };

  const handleSubmit = async (targetStatus: "draft" | "published") => {
    setErrorMsg(null);
    setStatusMsg(null);

    if (isUploading) {
      setErrorMsg("Wait for the active file upload to finish.");
      return;
    }

    const nextErrors: FieldErrors = {};
    if (!title.trim()) {
      nextErrors.title = "Release title is required.";
    }

    const isNewArtist = artistMode === "__new__";
    if (isNewArtist && !newArtistName.trim()) {
      nextErrors.newArtistName = "Enter a new artist or choir name.";
    }

    if (youtubeUrl.trim() && !parsedYoutubeId) {
      nextErrors.youtube =
        "Enter a valid youtube.com/watch, youtu.be, or /live/ link.";
    }

    if (targetStatus === "published") {
      if (!coverKey) {
        nextErrors.cover = "Cover art is required to publish.";
      }
      if (
        (type === "song" || type === "album" || type === "mixtape") &&
        !audioKey
      ) {
        nextErrors.audio = "An MP3 upload is required to publish this type.";
      }
      if (type === "video" && !parsedYoutubeId) {
        nextErrors.youtube =
          "A valid YouTube link is required to publish a video.";
      }
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      setErrorMsg("Please fix the highlighted fields below.");
      return;
    }

    setFieldErrors({});
    setSaving(true);
    try {
      const payload = {
        type,
        style,
        artistId: isNewArtist ? null : Number(artistMode),
        newArtistName: isNewArtist ? newArtistName.trim() : null,
        title: title.trim(),
        audioKey,
        coverKey,
        videoKey: type === "video" ? videoKey : null,
        youtubeUrl: youtubeUrl.trim() || null,
        credits: credits.trim() || null,
        lyrics: lyrics.trim() || null,
        durationSeconds,
        status: targetStatus,
        featured,
      };

      const endpoint = editingId
        ? `/api/admin/releases/${editingId}`
        : "/api/admin/releases";
      const method = editingId ? "PUT" : "POST";

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = (await res.json()) as {
        error?: string;
        release?: AdminRelease;
      };
      if (!res.ok) {
        setErrorMsg(data.error ?? "Could not save release.");
        return;
      }

      if (isNewArtist && data.release) {
        const addedArtist: AdminArtist = {
          id: data.release.artistId,
          name: newArtistName.trim(),
          slug: "",
        };
        setArtistsList((prev) =>
          prev.some((a) => a.id === addedArtist.id)
            ? prev
            : [...prev, addedArtist].sort((a, b) =>
                a.name.localeCompare(b.name),
              ),
        );
      }

      await refreshCatalog();
      setStatusMsg(
        targetStatus === "published"
          ? editingId
            ? "Release updated and published."
            : "Release published."
          : editingId
            ? "Draft updated."
            : "Saved as draft.",
      );
      resetForm();
      setDrawerOpen(false);
    } catch {
      setErrorMsg("Network error while saving release.");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (r: AdminRelease) => {
    setErrorMsg(null);
    setStatusMsg(null);
    const nextStatus = r.status === "published" ? "draft" : "published";
    const res = await fetch(`/api/admin/releases/${r.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      setErrorMsg(data.error ?? "Could not update release status.");
      return;
    }
    await refreshCatalog();
    setStatusMsg(
      nextStatus === "published"
        ? `Published "${r.title}".`
        : `Moved "${r.title}" to drafts.`,
    );
  };

  const handleDelete = async (id: number) => {
    setErrorMsg(null);
    setStatusMsg(null);
    const res = await fetch(`/api/admin/releases/${id}`, { method: "DELETE" });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      setErrorMsg(data.error ?? "Could not delete release.");
      return;
    }
    setConfirmDeleteId(null);
    if (editingId === id) {
      resetForm();
      setDrawerOpen(false);
    }
    await refreshCatalog();
    setStatusMsg("Release and its stored media files were deleted.");
  };

  return (
    <div className="min-h-screen bg-cream text-ink">
      <header className="w-full bg-ink text-cream">
        <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between gap-4 px-4 md:px-8">
          <div className="flex items-center gap-6 md:gap-10">
            <a
              href="/admin"
              className="inline-flex items-center gap-2.5 text-cream no-underline"
            >
              <span
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-sm bg-peach text-ink"
                aria-hidden="true"
              >
                <svg width="18" height="18" viewBox="0 0 20 20" fill="none">
                  <rect
                    x="2.5"
                    y="7"
                    width="2"
                    height="6"
                    rx="1"
                    fill="currentColor"
                  />
                  <rect
                    x="6"
                    y="4.5"
                    width="2"
                    height="11"
                    rx="1"
                    fill="currentColor"
                  />
                  <rect
                    x="9.5"
                    y="2.5"
                    width="2"
                    height="15"
                    rx="1"
                    fill="currentColor"
                  />
                  <rect
                    x="13"
                    y="5.5"
                    width="2"
                    height="9"
                    rx="1"
                    fill="currentColor"
                  />
                  <rect
                    x="16.5"
                    y="7.5"
                    width="2"
                    height="5"
                    rx="1"
                    fill="currentColor"
                  />
                </svg>
              </span>
              <span className="font-serif text-[17px] leading-none text-cream md:text-[19px]">
                The Ark Place &middot; Admin
              </span>
            </a>

            <nav
              aria-label="Admin navigation"
              className="hidden items-center gap-6 md:flex"
            >
              <button
                type="button"
                onClick={handleOpenNewUpload}
                className="cursor-pointer bg-transparent text-[13px] font-bold text-peach hover:underline"
              >
                Upload Studio
              </button>
              <a
                href="#manage-catalog"
                className="text-[13px] font-bold text-cream/80 no-underline hover:text-cream"
              >
                Manage Catalog
              </a>
              <a
                href="/coming-soon?section=lyrics-gist"
                className="text-[13px] font-bold text-cream/80 no-underline hover:text-cream"
              >
                Lyrics &amp; Gist
              </a>
            </nav>
          </div>

          <div className="flex items-center gap-2">
            <a
              href="/"
              className="inline-flex h-9 items-center rounded-full border border-dark-line px-3.5 text-[12px] font-bold text-cream no-underline hover:border-peach hover:text-peach"
            >
              View Site
            </a>
            {isDev ? (
              <span className="hidden rounded-full bg-dark-line px-3 py-1 text-[11px] font-bold text-cream/75 sm:inline-block">
                Local Dev
              </span>
            ) : (
              <a
                href="/cdn-cgi/access/logout"
                className="inline-flex h-9 items-center rounded-full px-3 text-[12px] font-bold text-cream/80 no-underline hover:text-peach"
              >
                Sign Out
              </a>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1280px] px-4 py-8 md:px-8 md:py-10">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-[11px] font-bold tracking-[0.12em] uppercase text-brown">
              Content Management
            </p>
            <h1 className="mt-1 font-serif text-[32px] leading-[38px] font-normal text-ink md:text-[40px] md:leading-[46px]">
              Publishing &amp; Media Dashboard
            </h1>
          </div>

          <button
            type="button"
            onClick={handleOpenNewUpload}
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full bg-brown px-4 text-[13px] font-bold text-white transition-opacity hover:opacity-90"
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden="true"
            >
              <path d="M8 3v10M3 8h10" strokeLinecap="round" />
            </svg>
            <span>New Upload</span>
          </button>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-6 border-b border-line pb-6 lg:grid-cols-4">
          <div>
            <p className="text-[11px] font-bold tracking-[0.1em] uppercase text-muted">
              All-Time Plays
            </p>
            <p className="mt-1 font-serif text-[28px] leading-none text-ink tabular-nums">
              {stats.plays.toLocaleString()}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-bold tracking-[0.1em] uppercase text-muted">
              All-Time Downloads (MP3 + MP4)
            </p>
            <p className="mt-1 font-serif text-[28px] leading-none text-ink tabular-nums">
              {stats.downloads.toLocaleString()}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-bold tracking-[0.1em] uppercase text-muted">
              Published Releases
            </p>
            <p className="mt-1 font-serif text-[28px] leading-none text-ink tabular-nums">
              {stats.published}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-bold tracking-[0.1em] uppercase text-muted">
              Drafts
            </p>
            <p className="mt-1 font-serif text-[28px] leading-none text-ink tabular-nums">
              {stats.drafts}
            </p>
          </div>
        </div>

        {statusMsg && !drawerOpen && (
          <div
            role="status"
            className="mt-6 rounded-md border border-line bg-digest px-4 py-2.5 text-[13px] font-bold text-ink"
          >
            {statusMsg}
          </div>
        )}

        {errorMsg && !drawerOpen && (
          <div
            role="alert"
            className="mt-6 rounded-md border border-brown bg-white px-4 py-2.5 text-[13px] font-bold text-brown"
          >
            {errorMsg}
          </div>
        )}

        <section
          id="manage-catalog"
          aria-label="Manage Releases"
          className="mt-8 min-w-0"
        >
          <div className="flex flex-wrap items-end justify-between gap-3 border-b border-line pb-4">
            <div>
              <p className="text-[11px] font-bold tracking-[0.12em] uppercase text-brown">
                /Admin &middot; Releases
              </p>
              <h2 className="mt-1 font-serif text-[26px] leading-[32px] font-normal text-ink">
                Manage Releases
              </h2>
            </div>

            <div
              className="flex items-center gap-2"
              role="group"
              aria-label="Filter releases"
            >
              {(["all", "published", "draft"] as const).map((tab) => {
                const active = filter === tab;
                const label =
                  tab === "all"
                    ? "All"
                    : tab === "published"
                      ? "Published"
                      : "Drafts";
                return (
                  <button
                    key={tab}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      setFilter(tab);
                      setPage(1);
                    }}
                    className={`inline-flex h-[30px] cursor-pointer items-center rounded-full px-3.5 text-[12px] font-bold transition-colors ${
                      active
                        ? "bg-brown text-white"
                        : "border border-line bg-transparent text-ink hover:bg-tint"
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          {paginatedReleases.length > 0 ? (
            <>
              <ul className="flex flex-col divide-y divide-line">
                {paginatedReleases.map((r) => {
                  const thumb = previewMediaUrl(r.coverKey);
                  const dur = formatDuration(r.durationSeconds);
                  const size = formatBytes(r.sizeBytes ?? r.videoSizeBytes);
                  return (
                    <li
                      key={r.id}
                      className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="flex min-w-0 items-center gap-3.5">
                        {thumb ? (
                          <img
                            src={thumb}
                            alt=""
                            width={56}
                            height={56}
                            className="h-14 w-14 shrink-0 rounded-sm bg-tint object-cover"
                          />
                        ) : (
                          <div
                            className="h-14 w-14 shrink-0 rounded-sm bg-tint"
                            aria-hidden="true"
                          />
                        )}

                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2 text-[11px]">
                            <span
                              className={`rounded-sm px-2 py-0.5 font-bold tracking-wider uppercase ${
                                r.status === "published"
                                  ? "bg-digest text-brown"
                                  : "bg-tint text-muted"
                              }`}
                            >
                              {r.status}
                            </span>
                            {r.featured && (
                              <span className="rounded-sm bg-brown px-2 py-0.5 font-bold tracking-wider uppercase text-white">
                                Hero
                              </span>
                            )}
                            <span className="text-muted tabular-nums">
                              {dur && <span>{dur}</span>}
                              {dur && size && <span> &middot; </span>}
                              {size && <span>{size}</span>}
                              {r.youtubeId && <span> &middot; YouTube</span>}
                              {r.videoKey && <span> &middot; MP4</span>}
                            </span>
                          </div>

                          <p className="mt-1 truncate font-serif text-[20px] leading-[26px] text-ink">
                            {r.title}
                          </p>
                          <p className="truncate text-[13px] text-body">
                            {r.artistName} &middot; {r.type}
                            {r.style ? ` · ${r.style}` : ""}
                          </p>
                        </div>
                      </div>

                      <div className="flex shrink-0 flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => void handleToggleStatus(r)}
                          className={`inline-flex h-9 cursor-pointer items-center rounded-full px-4 text-[13px] font-bold transition-colors ${
                            r.status === "published"
                              ? "border border-line bg-white text-ink hover:bg-tint"
                              : "bg-brown text-white hover:opacity-90"
                          }`}
                        >
                          {r.status === "published" ? "Unpublish" : "Publish"}
                        </button>

                        <button
                          type="button"
                          onClick={() => handleEdit(r)}
                          className="inline-flex h-9 cursor-pointer items-center rounded-full border border-line bg-white px-4 text-[13px] font-bold text-ink hover:bg-tint"
                        >
                          Edit
                        </button>

                        {confirmDeleteId === r.id ? (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => void handleDelete(r.id)}
                              className="inline-flex h-9 cursor-pointer items-center rounded-full bg-brown px-3.5 text-[12px] font-bold text-white"
                            >
                              Confirm
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="inline-flex h-9 cursor-pointer items-center rounded-full border border-line px-3 text-[12px] font-bold text-muted"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            aria-label={`Delete ${r.title}`}
                            onClick={() => setConfirmDeleteId(r.id)}
                            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-line text-brown hover:bg-tint"
                          >
                            <svg
                              width="15"
                              height="15"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="1.8"
                              aria-hidden="true"
                            >
                              <path
                                d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              />
                            </svg>
                          </button>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
                <p className="text-[12px] text-muted tabular-nums">
                  Showing {(safePage - 1) * PAGE_SIZE + 1}&ndash;
                  {Math.min(
                    safePage * PAGE_SIZE,
                    filteredReleases.length,
                  )} of {filteredReleases.length}
                </p>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={safePage <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="inline-flex h-8 cursor-pointer items-center rounded-full border border-line bg-white px-3 text-[12px] font-bold text-ink hover:bg-tint disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Previous
                  </button>

                  {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                    (pNum) => (
                      <button
                        key={pNum}
                        type="button"
                        aria-current={pNum === safePage ? "page" : undefined}
                        onClick={() => setPage(pNum)}
                        className={`inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-[12px] font-bold tabular-nums transition-colors ${
                          pNum === safePage
                            ? "bg-brown text-white"
                            : "border border-line bg-white text-ink hover:bg-tint"
                        }`}
                      >
                        {pNum}
                      </button>
                    ),
                  )}

                  <button
                    type="button"
                    disabled={safePage >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="inline-flex h-8 cursor-pointer items-center rounded-full border border-line bg-white px-3 text-[12px] font-bold text-ink hover:bg-tint disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Next
                  </button>
                </div>
              </div>
            </>
          ) : (
            <EmptyState
              title={
                filter === "draft"
                  ? "No draft releases"
                  : filter === "published"
                    ? "No published releases"
                    : "No releases yet"
              }
              description={
                filter === "all"
                  ? "Upload your first song, video, mixtape, or album to get started."
                  : "Try switching filters or create a new release."
              }
              action={
                filter === "all" ? (
                  <button
                    type="button"
                    onClick={handleOpenNewUpload}
                    className="inline-flex h-9 cursor-pointer items-center rounded-full bg-brown px-4 text-[13px] font-bold text-white"
                  >
                    + New Upload
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setFilter("all");
                      setPage(1);
                    }}
                    className="inline-flex h-9 cursor-pointer items-center rounded-full border border-line bg-white px-4 text-[13px] font-bold text-ink hover:bg-tint"
                  >
                    Show all releases
                  </button>
                )
              }
            />
          )}
        </section>
      </main>

      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="fixed inset-0 bg-ink/45 backdrop-blur-[2px]"
            aria-hidden="true"
          />

          <aside
            role="dialog"
            aria-modal="true"
            aria-label={editingId ? "Edit Release" : "Upload Studio"}
            className="relative z-10 flex h-full w-full max-w-[520px] flex-col overflow-y-auto border-l border-line bg-digest p-5 md:p-6"
          >
            <div className="flex items-start justify-between gap-4 border-b border-line pb-4">
              <div>
                <p className="text-[11px] font-bold tracking-[0.12em] uppercase text-brown">
                  {editingId ? "Editing Release" : "Upload Studio"}
                </p>
                <h2 className="mt-1 font-serif text-[24px] leading-[30px] font-normal text-ink">
                  {editingId
                    ? "Update Release Details"
                    : "Publish Song, Video, Concert or Mixtape"}
                </h2>
              </div>

              <button
                type="button"
                aria-label="Close drawer"
                onClick={handleCloseDrawer}
                className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full border border-line bg-white text-ink hover:bg-tint"
              >
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 16 16"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  aria-hidden="true"
                >
                  <path d="M4 4l8 8M12 4l-8 8" strokeLinecap="round" />
                </svg>
              </button>
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="mt-4 rounded-md border border-brown bg-white px-3.5 py-2.5 text-[13px] font-bold text-brown"
              >
                {errorMsg}
              </div>
            )}

            <form
              className="mt-5 flex flex-1 flex-col gap-4"
              onSubmit={(e: FormEvent<HTMLFormElement>) => {
                e.preventDefault();
                void handleSubmit("published");
              }}
            >
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <SelectInput
                  id="release-type"
                  label="Type"
                  selectRef={typeSelectRef}
                  value={type}
                  options={TYPE_OPTIONS}
                  onChange={(val) => {
                    setType(val as AdminRelease["type"]);
                    setFieldErrors((prev) => ({
                      ...prev,
                      audio: undefined,
                      youtube: undefined,
                    }));
                    setIsDirty(true);
                  }}
                />

                <SelectInput
                  id="release-style"
                  label="Style / Genre"
                  value={style}
                  options={STYLE_OPTIONS}
                  onChange={(val) => {
                    setStyle(val);
                    setIsDirty(true);
                  }}
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <SelectInput
                  id="release-artist"
                  label="Artist / Choir *"
                  hint={
                    <span className="text-[11px] text-muted">Required</span>
                  }
                  value={artistMode}
                  options={artistOptions}
                  onChange={(val) => {
                    setArtistMode(val);
                    setFieldErrors((prev) => ({
                      ...prev,
                      newArtistName: undefined,
                    }));
                    setIsDirty(true);
                  }}
                />

                <TextInput
                  id="release-title"
                  label="Release Title *"
                  hint={
                    <span className="text-[11px] text-muted">Required</span>
                  }
                  error={fieldErrors.title}
                  value={title}
                  placeholder="e.g. River of Peace (Live)"
                  onInput={(val) => {
                    setTitle(val);
                    setFieldErrors((prev) => ({ ...prev, title: undefined }));
                    setIsDirty(true);
                  }}
                />
              </div>

              {artistMode === "__new__" && (
                <TextInput
                  id="new-artist-name"
                  label="New Artist / Choir Name *"
                  hint={
                    <span className="text-[11px] text-muted">Required</span>
                  }
                  error={fieldErrors.newArtistName}
                  value={newArtistName}
                  placeholder="e.g. Harbor Choir"
                  onInput={(val) => {
                    setNewArtistName(val);
                    setFieldErrors((prev) => ({
                      ...prev,
                      newArtistName: undefined,
                    }));
                    setIsDirty(true);
                  }}
                />
              )}

              <div className="flex flex-col gap-3 rounded-md border border-line bg-white/80 p-3.5">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="upload-mp3"
                      className={`flex min-h-[56px] cursor-pointer flex-col justify-center rounded-md border border-dashed bg-cream/60 px-3 py-2 text-[12px] hover:border-brown ${
                        fieldErrors.audio ? "border-brown" : "border-line"
                      }`}
                    >
                      <span className="font-bold text-ink">
                        {audioKey ? "Replace MP3" : "Upload MP3"}
                        {type !== "video" ? " *" : ""}
                      </span>
                      <span className="text-[11px] text-muted">
                        {audioKey
                          ? `${formatDuration(durationSeconds) || "Audio"} · ${formatBytes(sizeBytes) || "Attached"}`
                          : type !== "video"
                            ? "Required to publish · max 100 MB"
                            : "Optional · max 100 MB"}
                      </span>
                    </label>
                    <input
                      id="upload-mp3"
                      type="file"
                      accept="audio/mpeg,.mp3"
                      className="sr-only"
                      onChange={(e: ChangeEvent<HTMLInputElement>) => {
                        const f = e.target.files?.[0];
                        if (f) void uploadFile("audio", f);
                        e.target.value = "";
                      }}
                    />
                    {fieldErrors.audio && (
                      <p className="mt-1 text-[11px] font-bold text-brown">
                        {fieldErrors.audio}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="upload-cover"
                      className={`flex min-h-[56px] cursor-pointer flex-col justify-center rounded-md border border-dashed bg-cream/60 px-3 py-2 text-[12px] hover:border-brown ${
                        fieldErrors.cover ? "border-brown" : "border-line"
                      }`}
                    >
                      <span className="font-bold text-ink">
                        {coverKey ? "Replace Cover Art" : "Cover Art *"}
                      </span>
                      <span className="text-[11px] text-muted">
                        {coverKey
                          ? "Cover attached"
                          : "Required to publish · max 5 MB"}
                      </span>
                    </label>
                    <input
                      id="upload-cover"
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="sr-only"
                      onChange={(e: ChangeEvent<HTMLInputElement>) => {
                        const f = e.target.files?.[0];
                        if (f) void uploadFile("cover", f);
                        e.target.value = "";
                      }}
                    />
                    {fieldErrors.cover && (
                      <p className="mt-1 text-[11px] font-bold text-brown">
                        {fieldErrors.cover}
                      </p>
                    )}
                  </div>
                </div>

                {type === "video" && (
                  <div>
                    <label
                      htmlFor="upload-mp4"
                      className="flex min-h-[54px] cursor-pointer flex-col justify-center rounded-md border border-dashed border-line bg-cream/60 px-3 py-2 text-[12px] hover:border-brown"
                    >
                      <span className="font-bold text-ink">
                        {videoKey
                          ? "Replace MP4 (optional)"
                          : "Upload MP4 (optional, videos only)"}
                      </span>
                      <span className="text-[11px] text-muted">
                        {videoKey
                          ? `Video attached · ${formatBytes(videoSizeBytes) || "MP4"}`
                          : "Offered as a download · max 500 MB"}
                      </span>
                    </label>
                    <input
                      id="upload-mp4"
                      type="file"
                      accept="video/mp4,.mp4"
                      className="sr-only"
                      onChange={(e: ChangeEvent<HTMLInputElement>) => {
                        const f = e.target.files?.[0];
                        if (f) void uploadFile("video", f);
                        e.target.value = "";
                      }}
                    />
                  </div>
                )}

                {uploadProgress !== null && (
                  <div>
                    <div className="flex items-center justify-between text-[11px] font-bold text-body">
                      <span>{uploadLabel}</span>
                      <span>{uploadProgress}%</span>
                    </div>
                    <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-tint">
                      <div
                        className="h-full bg-brown transition-all"
                        style={{ width: `${uploadProgress}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>

              <TextInput
                id="release-youtube"
                type="url"
                label={
                  type === "video"
                    ? "YouTube Link (used for watching) *"
                    : "YouTube Link (used for watching)"
                }
                value={youtubeUrl}
                placeholder="https://www.youtube.com/watch?v=..."
                error={fieldErrors.youtube}
                hint={
                  parsedYoutubeId ? (
                    <span className="text-[11px] font-bold text-brown">
                      ID: {parsedYoutubeId}
                    </span>
                  ) : (
                    <span className="text-[11px] text-muted">
                      {type === "video" ? "Required to publish" : "Optional"}
                    </span>
                  )
                }
                onInput={(val) => {
                  setYoutubeUrl(val);
                  setFieldErrors((prev) => ({ ...prev, youtube: undefined }));
                  setIsDirty(true);
                }}
              />

              <TextInput
                id="release-credits"
                label="Credits"
                value={credits}
                hint={<span className="text-[11px] text-muted">Optional</span>}
                placeholder="Produced by ... · Recorded at ..."
                onInput={(val) => {
                  setCredits(val);
                  setIsDirty(true);
                }}
              />

              <TextAreaInput
                id="release-lyrics"
                label="Lyrics"
                rows={4}
                value={lyrics}
                hint={<span className="text-[11px] text-muted">Optional</span>}
                placeholder="Paste song lyrics or concert notes..."
                onInput={(val) => {
                  setLyrics(val);
                  setIsDirty(true);
                }}
              />

              <label
                htmlFor="release-featured"
                className="flex cursor-pointer items-start gap-3 rounded-md border border-line bg-white/80 px-3.5 py-2.5"
              >
                <input
                  id="release-featured"
                  type="checkbox"
                  checked={featured}
                  onChange={(e: ChangeEvent<HTMLInputElement>) => {
                    setFeatured((e.target as HTMLInputElement).checked);
                    setIsDirty(true);
                  }}
                  className="mt-0.5 h-4 w-4 accent-brown"
                />
                <span>
                  <span className="block text-[13px] font-bold text-ink">
                    Feature on homepage hero
                  </span>
                  <span className="block text-[11px] text-muted">
                    When published, displays this release as the main hero
                    banner on the homepage.
                  </span>
                </span>
              </label>

              <div className="mt-auto flex flex-wrap items-center gap-2.5 border-t border-line pt-4">
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex h-10 flex-1 cursor-pointer items-center justify-center rounded-full bg-brown px-5 text-[13px] font-bold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
                >
                  {saving ? "Saving..." : "Publish Release"}
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void handleSubmit("draft")}
                  className="inline-flex h-10 cursor-pointer items-center justify-center rounded-full border border-line bg-white px-4 text-[13px] font-bold text-ink transition-colors hover:bg-tint disabled:opacity-50"
                >
                  Save Draft
                </button>
                <button
                  type="button"
                  onClick={handleCloseDrawer}
                  className="inline-flex h-10 cursor-pointer items-center justify-center rounded-full px-3 text-[13px] font-bold text-muted hover:text-ink"
                >
                  Close
                </button>
              </div>
            </form>
          </aside>
        </div>
      )}
    </div>
  );
}
