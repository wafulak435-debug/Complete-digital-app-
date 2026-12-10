import React, { useState, useEffect, useRef } from "react";
import { 
  Play, Pause, Plus, Trash2, User, Heart, Eye, 
  Search, UploadCloud, X, MessageSquare, Calendar,
  Tv, Film, ShieldAlert, Download, Music, Mic, Users
} from "lucide-react";
import { User as AuthUser, SermonVideo, Comment } from "../types";
import { db } from "../lib/firebase";
import { 
  collection, addDoc, onSnapshot, query, deleteDoc, doc, updateDoc, increment
} from "firebase/firestore";
import { motion, AnimatePresence } from "motion/react";
import { secureApiFetch } from "../lib/aiClient";
import { isManagerForSection } from "../lib/zionRbac";
import sermonMediaImg from "../assets/images/slide_sermon_media_1795421934360.jpg";
import bibleSchoolImg from "../assets/images/slide_bible_school_1795421934851.jpg";
import leadershipImg from "../assets/images/slide_leadership_seminar_1795421934895.jpg";
import bookstoreImg from "../assets/images/slide_bookstore_volumes_1795421934714.jpg";
import computerAcademyImg from "../assets/images/slide_computer_academy_1795421934691.jpg";

interface SermonsMotivationProps {
  currentUser: AuthUser | null;
}

const PRESET_THUMBNAILS = [
  sermonMediaImg,
  bibleSchoolImg,
  leadershipImg,
  bookstoreImg,
  computerAcademyImg
];

const PRESEEDED_VIDEOS: SermonVideo[] = [
  {
    id: "evangelism_1",
    title: "Evangelism 1: The Great Commission in Bungoma",
    speaker: "Chancellor Kelvin Wafula",
    videoUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4",
    thumbnailUrl: sermonMediaImg,
    description: "Part 1 of the foundational Evangelism & Outreach training series. Aligning our local ministries with the supreme global mandate to share gospel truth.",
    category: "Evangelism",
    duration: "12:30",
    date: "2026-06-01",
    likesCount: 145,
    viewsCount: 420
  },
  {
    id: "evangelism_2",
    title: "Evangelism 2: Dynamic Open-Air Crusades & Outreach",
    speaker: "Chancellor Kelvin Wafula",
    videoUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4",
    thumbnailUrl: bibleSchoolImg,
    description: "Part 2 of our training series. Practical strategies for preparing outdoor crusades, organizing community support, and managing municipal logistics in Bungoma.",
    category: "Evangelism",
    duration: "14:15",
    date: "2026-06-05",
    likesCount: 112,
    viewsCount: 310
  },
  {
    id: "evangelism_3",
    title: "Evangelism 3: Strategic Civic Mobilization & Growth",
    speaker: "Chancellor Kelvin Wafula",
    videoUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4",
    thumbnailUrl: leadershipImg,
    description: "Part 3 of our training series. Consolidating leadership networks, structuring small bible groups, and integrating new converts into local covenant trust cells.",
    category: "Evangelism",
    duration: "11:50",
    date: "2026-06-10",
    likesCount: 130,
    viewsCount: 355
  },
  {
    id: "sermon_1",
    title: "Sovereign Grace & Steadfast Leadership",
    speaker: "Pastor Kelvin Wafula",
    videoUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
    thumbnailUrl: bibleSchoolImg,
    description: "An inspiring expository sermon on sovereign grace, building an unshakable family foundation, and developing spiritual leadership within our local community.",
    category: "Sermon",
    duration: "15:02",
    date: "2026-06-15",
    likesCount: 124,
    viewsCount: 382
  },
  {
    id: "motivation_1",
    title: "The Power of Grit & Unshakable Purpose",
    speaker: "Chancellor Kelvin Wafula",
    videoUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/Sintel.mp4",
    thumbnailUrl: leadershipImg,
    description: "A high-impact motivational address on self-discipline, persistent study, and breaking mental barriers to lay a solid educational and civic foundation.",
    category: "Motivation",
    duration: "12:45",
    date: "2026-06-20",
    likesCount: 98,
    viewsCount: 247
  },
  {
    id: "sermon_2",
    title: "Walking in Divine Light: Study & Faith",
    speaker: "Brother Opara",
    videoUrl: "https://assets.mixkit.co/videos/preview/mixkit-milky-way-galaxy-in-the-night-sky-40432-large.mp4",
    thumbnailUrl: bookstoreImg,
    description: "An exploration of combining deep biblical studies with scientific literacy to elevate the mind, honoring the Creator through diligent academic pursuits.",
    category: "Sermon",
    duration: "08:15",
    date: "2026-06-28",
    likesCount: 86,
    viewsCount: 194
  },
  {
    id: "worship_1",
    title: "Glorious Praise & Deep Worship Session",
    speaker: "Zion Worship Team",
    videoUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4",
    thumbnailUrl: sermonMediaImg,
    description: "An uplifting worship session featuring anointed praise songs, acoustic worship, and spiritual renewal for the body of Christ.",
    category: "Worship Songs",
    duration: "18:40",
    date: "2026-07-01",
    likesCount: 189,
    viewsCount: 512
  },
  {
    id: "worship_2",
    title: "Acoustic Hymns of Faith & Restoration",
    speaker: "Zion Praise Choir",
    videoUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/SubaruOutbackBranding.mp4",
    thumbnailUrl: bibleSchoolImg,
    description: "Heartfelt acoustic worship and traditional Christian hymns bringing peace, spiritual encouragement, and adoration to God.",
    category: "Worship Songs",
    duration: "16:20",
    date: "2026-07-10",
    likesCount: 156,
    viewsCount: 410
  },
  {
    id: "music_1",
    title: "Zion Choir: Be Still & Know (Worship Audio Single)",
    speaker: "Zion Worship Team",
    videoUrl: "",
    mediaType: "audio",
    thumbnailUrl: sermonMediaImg,
    description: "Peaceful choral worship anthem recorded for daily prayer, quiet devotion, and fellowship gatherings.",
    category: "Gospel Music",
    duration: "04:45",
    date: "2026-07-12",
    likesCount: 204,
    viewsCount: 530
  },
  {
    id: "podcast_1",
    title: "Zion Digital Podcast Ep. 14: Christian Ethics in Technology",
    speaker: "Zion Bible Faculty",
    videoUrl: "",
    mediaType: "audio",
    thumbnailUrl: computerAcademyImg,
    description: "Weekly roundtable conversation on faithful stewardship, digital ministry, and ethical innovation in modern Africa.",
    category: "Podcasts",
    duration: "24:10",
    date: "2026-07-14",
    likesCount: 92,
    viewsCount: 280
  },
  {
    id: "edu_1",
    title: "Old & New Testament Survey: Understanding Covenant History",
    speaker: "Zion Bible Faculty",
    videoUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4",
    thumbnailUrl: bookstoreImg,
    description: "Structured seminary lecture tracing redemptive covenants across Scripture for Bible Institute students.",
    category: "Educational",
    duration: "18:30",
    date: "2026-07-16",
    likesCount: 118,
    viewsCount: 342
  },
  {
    id: "lead_1",
    title: "Servant Governance & Church Administration Workshop",
    speaker: "Zion Leadership Institute",
    videoUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
    thumbnailUrl: leadershipImg,
    description: "Practical boardroom and ministry governance training on accountability, budgeting, and team mentorship.",
    category: "Leadership",
    duration: "19:15",
    date: "2026-07-18",
    likesCount: 134,
    viewsCount: 390
  }
];

const CREATOR_CHANNELS = [
  { name: "Chancellor Kelvin Wafula", role: "Lead Bible & Evangelism Teacher" },
  { name: "Zion Worship Team", role: "Gospel Music & Choir Recordings" },
  { name: "Zion Bible Faculty", role: "Educational Lectures & Podcasts" },
  { name: "Zion Leadership Institute", role: "Leadership & Governance Workshops" },
  { name: "Pastor Kelvin Wafula", role: "Expository Sermons & Devotion" },
];

type MediaFilterType =
  | "All"
  | "Sermon"
  | "Gospel Music"
  | "Podcasts"
  | "Educational"
  | "Leadership"
  | "Evangelism"
  | "Motivation"
  | "Worship Songs";

export default function SermonsMotivation({ currentUser }: SermonsMotivationProps) {
  const [videos, setVideos] = useState<SermonVideo[]>([]);
  const [selectedVideo, setSelectedVideo] = useState<SermonVideo | null>(null);
  const [activeFilter, setActiveFilter] = useState<MediaFilterType>("All");
  const [activeChannel, setActiveChannel] = useState<string>("All");
  const [showChannelsPanel, setShowChannelsPanel] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  // Audio player state for Gospel Music & Podcasts
  const [isAudioPlaying, setIsAudioPlaying] = useState(false);
  const [audioProgress, setAudioProgress] = useState(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const synthCtxRef = useRef<AudioContext | null>(null);
  const synthTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Comments states
  const [comments, setComments] = useState<Comment[]>([]);
  const [newCommentText, setNewCommentText] = useState("");

  // Admin upload states
  const [isAdmin, setIsAdmin] = useState(false);
  const [showUploadForm, setShowUploadForm] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newSpeaker, setNewSpeaker] = useState("");
  const [newVideoUrl, setNewVideoUrl] = useState("");
  const [newThumbnailUrl, setNewThumbnailUrl] = useState(PRESET_THUMBNAILS[0]);
  const [newDescription, setNewDescription] = useState("");
  const [newCategory, setNewCategory] = useState<SermonVideo["category"]>("Sermon");
  const [newDuration, setNewDuration] = useState("10:00");
  const [uploadError, setUploadError] = useState("");
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isUploadingFile, setIsUploadingFile] = useState(false);
  const [syncToConnect, setSyncToConnect] = useState(true);
  const [evangelismVideos, setEvangelismVideos] = useState<SermonVideo[]>([]);
  const [firestoreVideos, setFirestoreVideos] = useState<SermonVideo[]>(PRESEEDED_VIDEOS);

  // Video playback reference
  const videoRef = useRef<HTMLVideoElement | null>(null);

  // Authenticate Admin / Mission Manager level dynamically
  useEffect(() => {
    if (currentUser) {
      const canManage =
        isManagerForSection(currentUser, "mission") ||
        ["main_admin", "admin", "sub_admin", "manager"].includes(currentUser.role);
      setIsAdmin(canManage);
    } else {
      setIsAdmin(false);
    }
  }, [currentUser]);

  // Fetch Evangelism & Mission synced videos from server
  const loadEvangelismVideos = () => {
    fetch("/api/evangelism/posts")
      .then((r) => r.json())
      .then((data) => {
        if (!Array.isArray(data?.posts)) return;
        const vids: SermonVideo[] = (data.posts as any[])
          .filter((p) => Boolean(p.videoUrl))
          .map((p) => ({
            id: p.id,
            title: p.title,
            speaker: p.speaker || p.authorName || "Zion Mission Team",
            videoUrl: p.videoUrl,
            thumbnailUrl: p.imageUrl || sermonMediaImg,
            description: p.message || "",
            category: p.category === "Worship & Mission" ? "Worship Songs" : p.category === "Sermon" ? "Sermon" : "Evangelism",
            duration: p.duration || "Broadcast",
            date: String(p.createdAt || "").slice(0, 10) || "Recent",
            likesCount: Array.isArray(p.likes) ? p.likes.length : 0,
            viewsCount: p.views || 0,
          }));
        setEvangelismVideos(vids);
      })
      .catch(() => {});
  };

  useEffect(() => {
    loadEvangelismVideos();
  }, []);

  // Synchronize videos from Firestore
  useEffect(() => {
    const q = query(collection(db, "sermonVideos"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const items: SermonVideo[] = [];
      snapshot.forEach((doc) => {
        items.push({ id: doc.id, ...doc.data() } as SermonVideo);
      });
      
      if (items.length === 0) {
        setFirestoreVideos(PRESEEDED_VIDEOS);
      } else {
        items.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
        setFirestoreVideos(items);
      }
    }, (err) => {
      console.warn("Firestore sermonVideos subscription failed, falling back to preseeded data:", err);
      setFirestoreVideos(PRESEEDED_VIDEOS);
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    const seenIds = new Set<string>();
    const combined: SermonVideo[] = [];
    for (const v of [...evangelismVideos, ...firestoreVideos]) {
      if (!seenIds.has(v.id)) {
        seenIds.add(v.id);
        combined.push(v);
      }
    }
    setVideos(combined);
  }, [evangelismVideos, firestoreVideos]);

  // Stop synth audio cleanly when selected item changes
  const stopAudioPreview = () => {
    setIsAudioPlaying(false);
    if (synthTimerRef.current) {
      clearInterval(synthTimerRef.current);
      synthTimerRef.current = null;
    }
    if (synthCtxRef.current) {
      synthCtxRef.current.close().catch(() => {});
      synthCtxRef.current = null;
    }
    if (audioRef.current) {
      audioRef.current.pause();
    }
  };

  useEffect(() => {
    stopAudioPreview();
    setAudioProgress(0);
    return () => stopAudioPreview();
  }, [selectedVideo?.id]);

  const toggleAudioPlayback = () => {
    if (!selectedVideo) return;
    const directAudioSrc =
      selectedVideo.audioUrl ||
      (/\.(mp3|wav|ogg|m4a|webm)(\?|$)/i.test(selectedVideo.videoUrl || "") ? selectedVideo.videoUrl : "");

    if (directAudioSrc && audioRef.current) {
      if (isAudioPlaying) {
        audioRef.current.pause();
        setIsAudioPlaying(false);
      } else {
        audioRef.current.play().catch(() => {});
        setIsAudioPlaying(true);
      }
      return;
    }

    if (isAudioPlaying) {
      stopAudioPreview();
      return;
    }

    // Play warm harmonic acoustic worship chord preview using Web Audio API
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      synthCtxRef.current = ctx;
      const freqs = selectedVideo.category === "Gospel Music" ? [261.63, 329.63, 392.0, 523.25] : [220.0, 277.18, 329.63];
      freqs.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = idx % 2 === 0 ? "sine" : "triangle";
        osc.frequency.value = f;
        gain.gain.setValueAtTime(0.001, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.025, ctx.currentTime + 0.6);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
      });
      setIsAudioPlaying(true);
      synthTimerRef.current = setInterval(() => {
        setAudioProgress((prev) => {
          if (prev >= 100) {
            stopAudioPreview();
            return 0;
          }
          return prev + 2;
        });
      }, 300);
    } catch {
      setIsAudioPlaying((p) => !p);
    }
  };

  // Update selected video if the videos list updates (to keep views/likes synchronized)
  useEffect(() => {
    if (selectedVideo) {
      const updated = videos.find(v => v.id === selectedVideo.id);
      if (updated) {
        setSelectedVideo(updated);
      }
    } else if (videos.length > 0 && !selectedVideo) {
      setSelectedVideo(videos[0]);
    }
  }, [videos, selectedVideo]);

  // Load comments for selected video
  useEffect(() => {
    if (!selectedVideo) return;
    
    // Query comments with targetId matching selectedVideo.id
    const q = query(collection(db, "comments"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const items: Comment[] = [];
      snapshot.forEach((doc) => {
        const data = doc.data();
        if (data.targetId === selectedVideo.id) {
          items.push({ id: doc.id, ...data } as Comment);
        }
      });
      // Sort by date descending
      items.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
      setComments(items);
    }, (err) => {
      console.error("Failed to load comments:", err);
      // Fallback local storage comments
      const saved = localStorage.getItem(`WAFULA_VIDEO_COMMENTS_${selectedVideo.id}`);
      if (saved) {
        setComments(JSON.parse(saved));
      } else {
        setComments([]);
      }
    });

    return () => unsubscribe();
  }, [selectedVideo?.id]);

  const handlePostComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedVideo) return;
    if (!newCommentText.trim()) return;

    const authorName = currentUser?.name || currentUser?.email?.split("@")[0] || "Guest Scholar";
    const authorId = currentUser?.id || "guest";

    const commentData = {
      targetId: selectedVideo.id,
      userId: authorId,
      userName: authorName,
      text: newCommentText.trim(),
      date: new Date().toISOString()
    };

    try {
      await addDoc(collection(db, "comments"), commentData);
      setNewCommentText("");
    } catch (err) {
      console.warn("Could not post to Firestore comments, saving locally instead:", err);
      // Local fallback
      const localComments: Comment[] = [
        {
          id: "local_" + Date.now(),
          ...commentData
        },
        ...comments
      ];
      setComments(localComments);
      localStorage.setItem(`WAFULA_VIDEO_COMMENTS_${selectedVideo.id}`, JSON.stringify(localComments));
      setNewCommentText("");
    }
  };

  const handleLikeVideo = async (video: SermonVideo) => {
    try {
      const docRef = doc(db, "sermonVideos", video.id);
      await updateDoc(docRef, {
        likesCount: increment(1)
      });
    } catch (err) {
      // Local state update fallback
      setVideos(prev => prev.map(v => {
        if (v.id === video.id) {
          return { ...v, likesCount: (v.likesCount || 0) + 1 };
        }
        return v;
      }));
    }
  };

  const handleIncrementView = async (video: SermonVideo) => {
    try {
      const docRef = doc(db, "sermonVideos", video.id);
      await updateDoc(docRef, {
        viewsCount: increment(1)
      });
    } catch (err) {
      // Local fallback
      setVideos(prev => prev.map(v => {
        if (v.id === video.id) {
          return { ...v, viewsCount: (v.viewsCount || 0) + 1 };
        }
        return v;
      }));
    }
  };

  const handleSelectVideo = (video: SermonVideo) => {
    setSelectedVideo(video);
    handleIncrementView(video);
    // Scroll player into view
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleVideoFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 48 * 1024 * 1024) {
      setUploadError("Video file must be under 48 MB.");
      return;
    }
    setIsUploadingFile(true);
    setUploadError("");
    try {
      const fileBase64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ""));
        reader.onerror = () => reject(new Error("Could not read video file."));
        reader.readAsDataURL(file);
      });
      const res = await secureApiFetch("/api/evangelism/upload-media", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fileName: file.name, mimeType: file.type, fileBase64 }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) {
        throw new Error(json?.error || "Failed to upload video file.");
      }
      setNewVideoUrl(json.mediaUrl);
      setStatusNotice(`Uploaded "${file.name}". Ready to publish.`);
    } catch (err: any) {
      setUploadError(err?.message || "Failed to upload video file.");
    } finally {
      setIsUploadingFile(false);
    }
  };

  const handleAddVideoSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setUploadError("");

    if (!newTitle.trim()) {
      setUploadError("Video Title is required.");
      return;
    }
    if (!newSpeaker.trim()) {
      setUploadError("Speaker / Author name is required.");
      return;
    }
    if (!newVideoUrl.trim()) {
      setUploadError("Upload a video file or provide a direct MP4 stream URL.");
      return;
    }

    setIsUploading(true);
    const isAudioCat = newCategory === "Gospel Music" || newCategory === "Podcasts";
    const id = "vid_" + Date.now();
    const videoData: Omit<SermonVideo, "id"> = {
      title: newTitle.trim(),
      speaker: newSpeaker.trim(),
      videoUrl: isAudioCat ? "" : newVideoUrl.trim(),
      audioUrl: isAudioCat ? newVideoUrl.trim() : undefined,
      mediaType: isAudioCat ? "audio" : "video",
      thumbnailUrl: newThumbnailUrl,
      description: newDescription.trim() || "Gospel teaching and spiritual sermon broadcast.",
      category: newCategory,
      duration: newDuration.trim() || "10:00",
      date: new Date().toISOString().split("T")[0],
      likesCount: 0,
      viewsCount: 0
    };

    if (syncToConnect) {
      try {
        const evRes = await secureApiFetch("/api/evangelism/posts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: videoData.title,
            speaker: videoData.speaker,
            category: newCategory === "Sermon" ? "Sermon" : newCategory === "Worship Songs" ? "Worship & Mission" : "Gospel Message",
            message: videoData.description,
            videoUrl: videoData.videoUrl,
            imageUrl: typeof videoData.thumbnailUrl === "string" && videoData.thumbnailUrl.startsWith("http") ? videoData.thumbnailUrl : "",
            duration: videoData.duration,
          }),
        });
        if (evRes.ok) {
          loadEvangelismVideos();
        }
      } catch {
        // Non-blocking
      }
    }

    try {
      await addDoc(collection(db, "sermonVideos"), videoData);
      setNewTitle("");
      setNewSpeaker("");
      setNewVideoUrl("");
      setNewDescription("");
      setNewDuration("10:00");
      setShowUploadForm(false);
      setIsUploading(false);
      setStatusNotice(`Published "${videoData.title}"${syncToConnect ? " and synced to Evangelism & Zion Connect" : ""}.`);
    } catch (err: any) {
      console.warn("Could not write video sermon to Firestore, saving locally:", err);
      const localCreated: SermonVideo = {
        id,
        ...videoData
      };
      setFirestoreVideos(prev => [localCreated, ...prev]);
      setNewTitle("");
      setNewSpeaker("");
      setNewVideoUrl("");
      setNewDescription("");
      setShowUploadForm(false);
      setIsUploading(false);
      setStatusNotice(`Published "${videoData.title}"${syncToConnect ? " and synced live to Zion Connect" : " locally"}.`);
    }
  };

  const handleDeleteVideo = async (videoId: string, e: React.MouseEvent) => {
    e.stopPropagation();

    const isMainOrMissionManager = currentUser?.role === "main_admin" || isManagerForSection(currentUser, "mission");

    if (!isMainOrMissionManager) {
      const pendingRequests = JSON.parse(localStorage.getItem("WAFULA_PENDING_VIDEO_DELETIONS") || "[]");
      const targetVideo = videos.find(v => v.id === videoId);
      const newReq = {
        id: "del_vid_" + Date.now(),
        videoId,
        videoTitle: targetVideo?.title || "Video",
        requestedBy: currentUser?.name || currentUser?.email || "Secondary Admin",
        requestedEmail: currentUser?.email || "",
        date: new Date().toLocaleString()
      };
      pendingRequests.push(newReq);
      localStorage.setItem("WAFULA_PENDING_VIDEO_DELETIONS", JSON.stringify(pendingRequests));
      setStatusNotice("Deletion approval request submitted to Main Admin.");
      return;
    }

    if (videoId.startsWith("evp_")) {
      await secureApiFetch(`/api/evangelism/posts/${encodeURIComponent(videoId)}`, { method: "DELETE" }).catch(() => {});
      setEvangelismVideos((prev) => prev.filter((v) => v.id !== videoId));
    }

    try {
      await deleteDoc(doc(db, "sermonVideos", videoId));
      if (selectedVideo?.id === videoId) {
        setSelectedVideo(null);
      }
      setStatusNotice("Video removed from catalog.");
    } catch {
      setFirestoreVideos(prev => prev.filter(v => v.id !== videoId));
      if (selectedVideo?.id === videoId) {
        setSelectedVideo(null);
      }
      setStatusNotice("Video removed from active view.");
    }
  };

  const getVideoDownloadHref = (videoUrl: string) => {
    if (!videoUrl) return "";
    if (videoUrl.startsWith("/api/evangelism/media/")) {
      return videoUrl.includes("?") ? `${videoUrl}&download=1` : `${videoUrl}?download=1`;
    }
    return videoUrl;
  };

  // Filter and search videos
  const filteredVideos = videos.filter(v => {
    const matchesCategory = activeFilter === 'All' || v.category === activeFilter;
    const matchesChannel = activeChannel === 'All' || v.speaker.toLowerCase().includes(activeChannel.toLowerCase());
    const matchesSearch = 
      v.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      v.speaker.toLowerCase().includes(searchQuery.toLowerCase()) ||
      v.description.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesChannel && matchesSearch;
  });

  const isSelectedAudio = Boolean(
    selectedVideo &&
      (selectedVideo.mediaType === "audio" ||
        selectedVideo.category === "Gospel Music" ||
        selectedVideo.category === "Podcasts" ||
        (!selectedVideo.videoUrl && selectedVideo.audioUrl))
  );

  return (
    <div id="sermons_motivation_section" className="w-full max-w-7xl mx-auto p-4 md:p-6 space-y-6 font-sans">
      
      {/* 1. SECTION HEADER */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <div className="flex items-center space-x-2 text-[#155EEF] dark:text-blue-400 font-bold text-xs tracking-wider uppercase font-mono">
            <Tv className="h-4 w-4" />
            <span>Zion Digital Media Centre</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-black text-[#0B254D] dark:text-slate-50 mt-1">
            Sermons, Gospel Music, Podcasts &amp; Video Hub
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-2xl mt-1">
            Watch sermons, educational and leadership videos, listen to gospel music and podcasts, and browse ministry creator channels.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowChannelsPanel((p) => !p)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F4F8FF] dark:bg-slate-800 text-[#0B254D] dark:text-white font-bold text-xs px-4 py-2.5 cursor-pointer"
          >
            <Users className="h-4 w-4 text-[#155EEF]" />
            <span>{showChannelsPanel ? "Hide Creator Channels" : "Creator Channels"}</span>
          </button>

          {/* ADMIN UPLOAD BUTTON */}
          {isAdmin && (
            <button
              id="admin_upload_toggle"
              onClick={() => setShowUploadForm(!showUploadForm)}
              className="flex items-center justify-center space-x-2 bg-[#155EEF] hover:bg-[#0F49C7] text-white font-bold text-xs tracking-wider uppercase px-4 py-2.5 rounded-xl shadow-xs transition-all cursor-pointer"
            >
              {showUploadForm ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
              <span>{showUploadForm ? "Close Media Panel" : "Upload Media"}</span>
            </button>
          )}
        </div>
      </div>

      {showChannelsPanel && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-[#F4F8FF] dark:bg-slate-900 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#0B254D] dark:text-white">Ministry &amp; Faculty Creator Channels</h3>
            {activeChannel !== "All" && (
              <button
                type="button"
                onClick={() => setActiveChannel("All")}
                className="text-xs font-bold text-[#155EEF] hover:underline cursor-pointer"
              >
                Show All Channels
              </button>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
            {CREATOR_CHANNELS.map((ch) => {
              const selected = activeChannel === ch.name;
              const count = videos.filter((v) => v.speaker.toLowerCase().includes(ch.name.toLowerCase())).length;
              return (
                <button
                  key={ch.name}
                  type="button"
                  onClick={() => setActiveChannel(selected ? "All" : ch.name)}
                  className={`rounded-xl border p-3 text-left transition cursor-pointer ${
                    selected
                      ? "bg-[#155EEF] text-white border-[#155EEF]"
                      : "bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 hover:border-[#155EEF]"
                  }`}
                >
                  <p className="text-xs font-bold truncate">{ch.name}</p>
                  <p className={`text-[11px] truncate ${selected ? "text-blue-100" : "text-slate-500"}`}>{ch.role}</p>
                  <p className={`text-[10px] font-mono mt-1 tabular-nums ${selected ? "text-blue-100" : "text-[#155EEF]"}`}>
                    {count} items
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {statusNotice && (
        <div className="rounded-xl border border-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 px-4 py-2.5 text-xs font-semibold text-emerald-900 dark:text-emerald-300 flex items-center justify-between gap-2">
          <span>{statusNotice}</span>
          <button type="button" onClick={() => setStatusNotice(null)} className="text-emerald-700 font-bold cursor-pointer">
            Dismiss
          </button>
        </div>
      )}

      {/* 2. ADMIN UPLOAD FORM OVERLAY PANEL */}
      <AnimatePresence>
        {showUploadForm && isAdmin && (
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            id="admin_upload_form_container"
            className="p-5 sm:p-6 bg-slate-900 border border-slate-800 rounded-2xl shadow-xl space-y-4 text-left"
          >
            <div className="flex items-center space-x-2 text-amber-500 font-bold text-xs uppercase tracking-wider font-mono">
              <ShieldAlert className="h-4 w-4" />
              <span>Zion Gospel Media Center</span>
            </div>
            <h3 className="text-lg font-black text-white">Publish Sermon / Gospel Video</h3>

            {uploadError && (
              <div className="p-3 bg-red-900/30 border border-red-500/40 text-red-200 rounded-lg text-xs font-semibold">
                {uploadError}
              </div>
            )}

            <form onSubmit={handleAddVideoSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wide">Video Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Integrity & Grace in Leadership"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full bg-slate-950 text-white text-xs border border-slate-800 rounded-lg p-2.5 focus:border-blue-500 focus:outline-none font-bold"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wide">Speaker / presenter</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Pastor Kelvin Wafula"
                  value={newSpeaker}
                  onChange={(e) => setNewSpeaker(e.target.value)}
                  className="w-full bg-slate-950 text-white text-xs border border-slate-800 rounded-lg p-2.5 focus:border-blue-500 focus:outline-none font-bold"
                />
              </div>

              <div className="space-y-2 md:col-span-2">
                <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wide">
                  Upload Video File (MP4, WebM, MOV) or Paste Stream Link
                </label>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <input
                    type="file"
                    accept="video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov"
                    onChange={handleVideoFileUpload}
                    className="w-full bg-slate-950 text-slate-200 text-xs border border-slate-800 rounded-lg p-2 file:mr-2 file:rounded file:border-0 file:bg-blue-600 file:px-2.5 file:py-1 file:text-xs file:font-bold file:text-white cursor-pointer"
                  />
                  <input
                    type="text"
                    required
                    placeholder="Uploaded video path or direct MP4 URL..."
                    value={newVideoUrl}
                    onChange={(e) => setNewVideoUrl(e.target.value)}
                    className="w-full bg-slate-950 text-white text-xs border border-slate-800 rounded-lg p-2.5 focus:border-blue-500 focus:outline-none font-mono"
                  />
                </div>
                {isUploadingFile && (
                  <p className="text-[11px] text-amber-400 font-semibold">Uploading video to Zion Media Vault...</p>
                )}
              </div>

              <div className="space-y-1">
                <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wide">Duration badge</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 14:20"
                  value={newDuration}
                  onChange={(e) => setNewDuration(e.target.value)}
                  className="w-full bg-slate-950 text-white text-xs border border-slate-800 rounded-lg p-2.5 focus:border-blue-500 focus:outline-none font-bold"
                />
              </div>

              <div className="space-y-1 md:col-span-2">
                <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wide">Select Category</label>
                <div className="flex flex-wrap gap-3 mt-1">
                  {(
                    [
                      "Sermon",
                      "Gospel Music",
                      "Podcasts",
                      "Educational",
                      "Leadership",
                      "Evangelism",
                      "Motivation",
                      "Worship Songs",
                    ] as const
                  ).map((catOpt) => (
                    <label key={catOpt} className="flex items-center space-x-2 text-xs text-white font-bold cursor-pointer">
                      <input
                        type="radio"
                        name="category"
                        checked={newCategory === catOpt}
                        onChange={() => setNewCategory(catOpt)}
                        className="accent-blue-500 h-4 w-4"
                      />
                      <span>{catOpt}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="space-y-1 md:col-span-2">
                <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wide">Choose Thumbnail cover Image</label>
                <div className="grid grid-cols-5 gap-2 mt-1">
                  {PRESET_THUMBNAILS.map((url, i) => (
                    <button
                      type="button"
                      key={i}
                      onClick={() => setNewThumbnailUrl(url)}
                      className={`relative aspect-video rounded-lg overflow-hidden border-2 transition-all ${
                        newThumbnailUrl === url ? "border-blue-500 scale-105" : "border-transparent opacity-60 hover:opacity-100"
                      }`}
                    >
                      <img src={url} alt="Preset cover" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1 md:col-span-2">
                <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wide">Video description</label>
                <textarea
                  placeholder="Summarize key talking points or bible verses mentioned..."
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  rows={3}
                  className="w-full bg-slate-950 text-white text-xs border border-slate-800 rounded-lg p-2.5 focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div className="md:col-span-2 flex flex-wrap items-center justify-between gap-3 pt-2">
                <label className="inline-flex items-center gap-2 text-xs text-emerald-300 font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={syncToConnect}
                    onChange={(e) => setSyncToConnect(e.target.checked)}
                    className="accent-emerald-500 h-4 w-4"
                  />
                  <span>Also broadcast to Evangelism &amp; Zion Connect (Downloadable for all users)</span>
                </label>
                <div className="flex items-center space-x-2">
                  <button
                    type="button"
                    onClick={() => setShowUploadForm(false)}
                    className="bg-slate-800 text-slate-300 font-bold text-xs uppercase px-4 py-2 rounded-lg hover:bg-slate-700 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isUploading || isUploadingFile}
                    className="bg-blue-600 text-white font-bold text-xs uppercase px-5 py-2 rounded-lg hover:bg-blue-500 flex items-center space-x-2 shadow-lg cursor-pointer disabled:opacity-50"
                  >
                    {isUploading ? (
                      <span className="inline-block h-3 w-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <UploadCloud className="h-4 w-4" />
                    )}
                    <span>{isUploading ? "Publishing..." : "Publish Video"}</span>
                  </button>
                </div>
              </div>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 3. ACTIVE CINEMATIC VIDEO & AUDIO THEATRE PLAYER SECTION */}
      {selectedVideo && (
        <div id="active_theatre_player" className="w-full bg-[#0B254D] rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 shadow-xl flex flex-col lg:flex-row text-left">
          
          {/* Main Player Core */}
          <div className="flex-grow bg-black relative aspect-video lg:max-w-4xl flex items-center justify-center">
            {isSelectedAudio ? (
              <div className="w-full h-full relative flex flex-col items-center justify-center p-6 sm:p-10 text-white bg-gradient-to-br from-[#0B254D] via-[#123A78] to-[#155EEF]">
                <img
                  src={selectedVideo.thumbnailUrl}
                  alt={selectedVideo.title}
                  className="h-32 w-32 sm:h-40 sm:w-40 rounded-2xl object-cover border-2 border-white/25 shadow-xl mb-5"
                  referrerPolicy="no-referrer"
                />
                <div className="text-center max-w-lg space-y-1.5 mb-5">
                  <span className="text-[11px] font-mono uppercase tracking-wider text-blue-200">
                    {selectedVideo.category} &middot; {selectedVideo.duration}
                  </span>
                  <h3 className="text-lg sm:text-xl font-bold">{selectedVideo.title}</h3>
                  <p className="text-xs text-blue-100">{selectedVideo.speaker}</p>
                </div>
                {selectedVideo.audioUrl && (
                  <audio
                    ref={audioRef}
                    src={selectedVideo.audioUrl}
                    onTimeUpdate={(e) => {
                      const el = e.currentTarget;
                      if (el.duration) setAudioProgress(Math.round((el.currentTime / el.duration) * 100));
                    }}
                    onEnded={() => setIsAudioPlaying(false)}
                    className="hidden"
                  />
                )}
                <div className="w-full max-w-md space-y-3">
                  <div className="h-2 rounded-full bg-white/20 overflow-hidden">
                    <div className="h-full bg-white transition-all" style={{ width: `${audioProgress}%` }} />
                  </div>
                  <div className="flex items-center justify-between text-xs font-mono text-blue-100 tabular-nums">
                    <span>{isAudioPlaying ? "Playing Audio" : "Ready"}</span>
                    <span>{audioProgress}% &middot; {selectedVideo.duration}</span>
                  </div>
                  <div className="flex justify-center">
                    <button
                      type="button"
                      onClick={toggleAudioPlayback}
                      className="inline-flex items-center gap-2 rounded-xl bg-white hover:bg-blue-50 text-[#0B254D] font-bold text-xs px-6 py-2.5 cursor-pointer shadow-md"
                    >
                      {isAudioPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                      <span>{isAudioPlaying ? "Pause Audio" : "Play Audio"}</span>
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <video
                ref={videoRef}
                key={selectedVideo.id}
                src={selectedVideo.videoUrl}
                controls
                className="w-full h-full object-contain"
                poster={selectedVideo.thumbnailUrl}
                playsInline
              />
            )}
          </div>

          {/* Details & Live Thread Sidebar */}
          <div className="lg:w-[380px] p-4 sm:p-5 flex flex-col justify-between bg-white dark:bg-slate-900 border-t lg:border-t-0 lg:border-l border-slate-200 dark:border-slate-800 h-[480px] lg:h-auto overflow-y-auto">
            <div className="space-y-4">
              
              {/* Category, Speaker and Title */}
              <div className="space-y-1">
                <span className="inline-block text-[11px] font-mono font-bold text-[#155EEF] dark:text-blue-400">
                  {selectedVideo.category}
                </span>
                <h3 className="text-base font-black text-[#0B254D] dark:text-slate-50 leading-snug">
                  {selectedVideo.title}
                </h3>
                <div className="flex items-center space-x-1.5 text-xs text-stone-500 dark:text-stone-400">
                  <User className="h-3.5 w-3.5 shrink-0" />
                  <span className="font-bold">{selectedVideo.speaker}</span>
                </div>
              </div>

              {/* Stats Bar */}
              <div className="flex items-center justify-between text-[11px] text-stone-400 border-y border-stone-200 dark:border-stone-800 py-2">
                <span className="flex items-center space-x-1">
                  <Calendar className="h-3.5 w-3.5" />
                  <span>{selectedVideo.date}</span>
                </span>
                <span className="flex items-center space-x-1">
                  <Eye className="h-3.5 w-3.5" />
                  <span>{selectedVideo.viewsCount || 0} views</span>
                </span>
                <button 
                  onClick={() => handleLikeVideo(selectedVideo)}
                  className="flex items-center space-x-1 text-rose-500 font-bold hover:scale-105 active:scale-95 transition-all cursor-pointer"
                >
                  <Heart className="h-3.5 w-3.5 fill-rose-500" />
                  <span>{selectedVideo.likesCount || 0}</span>
                </button>
              </div>

              {/* Description */}
              <div className="text-xs text-stone-600 dark:text-stone-300 leading-relaxed font-sans max-h-24 overflow-y-auto">
                {selectedVideo.description}
              </div>

              {selectedVideo.videoUrl && (
                <a
                  href={getVideoDownloadHref(selectedVideo.videoUrl)}
                  download
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#0B254D] hover:bg-[#155EEF] text-white font-bold text-xs py-2.5 px-4 transition shadow-xs"
                >
                  <Download className="h-4 w-4" />
                  <span>Download Sermon Video</span>
                </a>
              )}

              {/* Comments Thread */}
              <div className="space-y-3 pt-2">
                <h4 className="text-xs font-black text-[#0B254D] dark:text-slate-200 uppercase tracking-wider flex items-center space-x-1.5 border-b border-slate-200 dark:border-slate-800 pb-1.5">
                  <MessageSquare className="h-3.5 w-3.5 text-[#155EEF]" />
                  <span>Sanctuary Discussion ({comments.length})</span>
                </h4>

                <div className="space-y-2.5 max-h-[160px] overflow-y-auto pr-1">
                  {comments.length === 0 ? (
                    <p className="text-[10px] text-slate-400 italic text-center py-2">No notes posted yet. Start the study conversation!</p>
                  ) : (
                    comments.map(c => (
                      <div key={c.id} className="p-2 bg-[#F4F8FF] dark:bg-slate-950/40 rounded-lg space-y-0.5">
                        <div className="flex justify-between items-center text-[9px] font-mono font-bold text-slate-500">
                          <span className="text-[#155EEF] dark:text-blue-400">{c.userName}</span>
                          <span>{new Date(c.date).toLocaleDateString()}</span>
                        </div>
                        <p className="text-[10px] text-slate-700 dark:text-slate-300 leading-normal">{c.text}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>

            </div>

            {/* Post Comment Input */}
            <form onSubmit={handlePostComment} className="mt-4 flex space-x-2 border-t border-slate-200 dark:border-slate-800 pt-3">
              <input
                type="text"
                placeholder="Share your reflection or ask a question..."
                value={newCommentText}
                onChange={(e) => setNewCommentText(e.target.value)}
                className="flex-1 bg-slate-100 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800 rounded-lg px-2.5 py-1.5 text-[10px] text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#155EEF]"
              />
              <button
                type="submit"
                className="bg-[#155EEF] hover:bg-[#0F49C7] text-white font-extrabold text-[10px] uppercase px-3 py-1.5 rounded-lg transition-colors cursor-pointer shrink-0"
              >
                Send
              </button>
            </form>

          </div>
        </div>
      )}

      {/* 4. GRID SELECTION CORE */}
      <div className="space-y-4">
        
        {/* Navigation Filters & Instant Search */}
        <div className="flex flex-col lg:flex-row items-center justify-between gap-3 bg-[#F4F8FF] dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 p-3 rounded-xl">
          
          {/* Category Tabs */}
          <div className="flex flex-wrap gap-1.5 w-full lg:w-auto">
            {([
              { id: "All", label: "All Media" },
              { id: "Sermon", label: "Sermons" },
              { id: "Gospel Music", label: "Gospel Music" },
              { id: "Podcasts", label: "Podcasts" },
              { id: "Educational", label: "Educational Videos" },
              { id: "Leadership", label: "Leadership Videos" },
              { id: "Evangelism", label: "Evangelism" },
              { id: "Motivation", label: "Motivational Videos" },
              { id: "Worship Songs", label: "Worship Songs" },
            ] as const).map(filter => (
              <button
                key={filter.id}
                onClick={() => setActiveFilter(filter.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold tracking-wide transition-all duration-150 cursor-pointer whitespace-nowrap ${
                  activeFilter === filter.id 
                    ? "bg-[#155EEF] text-white shadow-xs" 
                    : "text-[#0B254D] dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800"
                }`}
              >
                {filter.label}
              </button>
            ))}
          </div>

          {/* Quick Search Input */}
          <div className="relative w-full lg:w-64 flex items-center shrink-0">
            <Search className="absolute left-2.5 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search media & speakers..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg pl-8 pr-6 py-1.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#155EEF]"
            />
            {searchQuery && (
              <button onClick={() => setSearchQuery("")} className="absolute right-2 text-slate-400 hover:text-slate-600 cursor-pointer">
                <X className="h-3 w-3" />
              </button>
            )}
          </div>

        </div>

        {/* Media Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredVideos.length === 0 ? (
            <div className="col-span-full py-12 text-center bg-[#F4F8FF] dark:bg-slate-900/40 rounded-2xl border border-dashed border-slate-200 dark:border-slate-800">
              <Film className="h-8 w-8 text-slate-300 mx-auto mb-2" />
              <p className="text-xs text-slate-500 dark:text-slate-400 font-bold">No media items found matching your filters</p>
              <button 
                onClick={() => { setSearchQuery(""); setActiveFilter("All"); setActiveChannel("All"); }}
                className="text-xs text-[#155EEF] font-bold mt-1 hover:underline cursor-pointer"
              >
                Reset Search Filters
              </button>
            </div>
          ) : (
            filteredVideos.map(video => {
              const isSelected = selectedVideo?.id === video.id;
              const isAudioItem = video.mediaType === "audio" || video.category === "Gospel Music" || video.category === "Podcasts";
              return (
                <div
                  key={video.id}
                  onClick={() => handleSelectVideo(video)}
                  className={`group relative bg-white dark:bg-slate-900 border rounded-2xl overflow-hidden shadow-sm transition-all duration-200 hover:shadow-md cursor-pointer flex flex-col justify-between ${
                    isSelected ? "border-[#155EEF] ring-2 ring-[#155EEF]/20" : "border-slate-200 dark:border-slate-800 hover:border-[#155EEF]"
                  }`}
                >
                  <div>
                    {/* Thumbnail Preview Banner */}
                    <div className="relative aspect-video w-full overflow-hidden bg-black">
                      <img
                        src={video.thumbnailUrl}
                        alt={video.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        referrerPolicy="no-referrer"
                      />
                      
                      {/* Hover Play Button Overlay */}
                      <div className="absolute inset-0 bg-black/35 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-all">
                        <div className="h-10 w-10 bg-white/95 rounded-full flex items-center justify-center text-[#0B254D] shadow-lg scale-95 group-hover:scale-100 transition-all">
                          {isAudioItem ? <Music className="h-5 w-5" /> : <Play className="h-5 w-5 fill-[#0B254D] translate-x-0.5" />}
                        </div>
                      </div>

                      {/* Duration Indicator */}
                      <span className="absolute bottom-2 right-2 bg-[#0B254D]/90 text-white font-mono text-[10px] font-bold px-2 py-0.5 rounded tabular-nums">
                        {video.duration}
                      </span>
                    </div>

                    {/* Meta detail description body */}
                    <div className="p-4 space-y-1 text-left">
                      <div className="flex items-center gap-1.5 text-[11px] font-mono text-[#155EEF] font-semibold">
                        {isAudioItem ? (
                          video.category === "Podcasts" ? <Mic className="h-3 w-3" /> : <Music className="h-3 w-3" />
                        ) : null}
                        <span>{video.category}</span>
                      </div>
                      <h4 className="font-extrabold text-xs sm:text-sm text-[#0B254D] dark:text-slate-50 line-clamp-2 leading-snug group-hover:text-[#155EEF] dark:group-hover:text-blue-400 transition-colors">
                        {video.title}
                      </h4>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono font-bold flex items-center space-x-1">
                        <User className="h-3 w-3 inline shrink-0" />
                        <span>{video.speaker}</span>
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2 pt-1">
                        {video.description}
                      </p>
                    </div>
                  </div>

                  {/* Actions & Stats Bottom Bar */}
                  <div className="p-3.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[10px] text-slate-400 dark:text-slate-500 font-mono tabular-nums">
                    <span className="flex items-center space-x-1">
                      <Eye className="h-3 w-3" />
                      <span>{video.viewsCount || 0}</span>
                    </span>
                    <span className="flex items-center space-x-1">
                      <Heart className="h-3 w-3 text-rose-500 fill-rose-500" />
                      <span>{video.likesCount || 0}</span>
                    </span>

                    {isAdmin && (
                      <button
                        onClick={(e) => handleDeleteVideo(video.id, e)}
                        className="p-1 rounded bg-red-50 hover:bg-red-100 dark:bg-red-950/20 text-red-500 hover:text-red-600 transition-colors cursor-pointer"
                        title="Delete media item"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>

                </div>
              );
            })
          )}
        </div>

      </div>

    </div>
  );
}
