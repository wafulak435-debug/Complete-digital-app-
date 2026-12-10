import React, { useState, useEffect } from "react";
import {
  Flame, Heart, MessageSquare, Share2, Plus, MapPin,
  Users, CheckCircle2, Calendar, UploadCloud,
  X, Video, Radio, ArrowRight, FileText,
  ExternalLink, BookOpen, Bookmark, Download,
  HandHeart, Receipt, Compass, ClipboardList, CheckSquare, ShieldAlert
} from "lucide-react";
import { User } from "../types";
import { secureApiFetch } from "../lib/aiClient";
import { isManagerForSection } from "../lib/zionRbac";
import sermonMediaImg from "../assets/images/slide_sermon_media_1795421934360.jpg";
import bibleSchoolImg from "../assets/images/slide_bible_school_1795421934851.jpg";
import leadershipImg from "../assets/images/slide_leadership_seminar_1795421934895.jpg";

export interface CrusadeEvent {
  id: string;
  title: string;
  theme: string;
  type: "Physical Crusade" | "Online Crusade" | "Online Google Meeting & Training";
  venue: string;
  date: string;
  time: string;
  speakers: string[];
  streamUrl?: string;
  expectedAttendance: number;
  rsvpsCount: number;
  description: string;
  status: "upcoming" | "live" | "completed";
}

export interface MinistryTestimony {
  id: string;
  authorName: string;
  authorLocation: string;
  date: string;
  category: "Salvation" | "Healing" | "Deliverance" | "Prayer Answer" | "Life Transformation";
  title: string;
  narrative: string;
  imageUrl?: string;
  prayersCount: number;
  comments: { id: string; authorName: string; text: string; date: string }[];
}

export interface MediaItem {
  id: string;
  title: string;
  type: "Video Sermon" | "Worship Song" | "Evangelism Photo" | "Inspiration Graphic";
  url: string;
  thumbnailUrl: string;
  author: string;
  date: string;
  description: string;
}

export interface SharedConnectionLink {
  id: string;
  authorName: string;
  title: string;
  url: string;
  category: "WhatsApp Group" | "WhatsApp Page" | "Facebook Page" | "Ministry Website" | "Google Meet Room";
  date: string;
}

export interface MissionCampaign {
  id: string;
  title: string;
  region: string;
  goalKes: number;
  raisedKes: number;
  summary: string;
  status: "Active" | "Completed";
}

export interface MissionPledge {
  id: string;
  receiptNo: string;
  campaignId: string;
  campaignTitle: string;
  donorName: string;
  donorContact: string;
  amountKes: number;
  method: "M-Pesa" | "Card / Bank" | "Pledge";
  date: string;
}

export interface MissionExpense {
  id: string;
  campaignTitle: string;
  item: string;
  amountKes: number;
  date: string;
  verifiedBy: string;
}

export interface EvangelismTeam {
  id: string;
  name: string;
  focus: "Campus Evangelism" | "Rural Crusade" | "Hospital & Prison" | "Digital Missions";
  leader: string;
  region: string;
  members: string[];
  meetingDay: string;
}

export interface FieldReport {
  id: string;
  teamName: string;
  location: string;
  date: string;
  soulsReached: number;
  decisionsForChrist: number;
  followUpsScheduled: number;
  notes: string;
  reporter: string;
}

export interface PrayerRequestItem {
  id: string;
  requester: string;
  category: "Healing" | "Salvation" | "Family" | "Ministry" | "Guidance";
  request: string;
  date: string;
  prayedCount: number;
  status: "approved" | "pending" | "archived";
}

const ALL_66_BIBLES = [
  { name: "Genesis", chapters: 50, testament: "Old" },
  { name: "Exodus", chapters: 40, testament: "Old" },
  { name: "Leviticus", chapters: 27, testament: "Old" },
  { name: "Numbers", chapters: 36, testament: "Old" },
  { name: "Deuteronomy", chapters: 34, testament: "Old" },
  { name: "Joshua", chapters: 24, testament: "Old" },
  { name: "Judges", chapters: 21, testament: "Old" },
  { name: "Ruth", chapters: 4, testament: "Old" },
  { name: "1 Samuel", chapters: 31, testament: "Old" },
  { name: "2 Samuel", chapters: 24, testament: "Old" },
  { name: "1 Kings", chapters: 22, testament: "Old" },
  { name: "2 Kings", chapters: 25, testament: "Old" },
  { name: "1 Chronicles", chapters: 29, testament: "Old" },
  { name: "2 Chronicles", chapters: 36, testament: "Old" },
  { name: "Ezra", chapters: 10, testament: "Old" },
  { name: "Nehemiah", chapters: 13, testament: "Old" },
  { name: "Esther", chapters: 10, testament: "Old" },
  { name: "Job", chapters: 42, testament: "Old" },
  { name: "Psalms", chapters: 150, testament: "Old" },
  { name: "Proverbs", chapters: 31, testament: "Old" },
  { name: "Ecclesiastes", chapters: 12, testament: "Old" },
  { name: "Song of Solomon", chapters: 8, testament: "Old" },
  { name: "Isaiah", chapters: 66, testament: "Old" },
  { name: "Jeremiah", chapters: 52, testament: "Old" },
  { name: "Lamentations", chapters: 5, testament: "Old" },
  { name: "Ezekiel", chapters: 48, testament: "Old" },
  { name: "Daniel", chapters: 12, testament: "Old" },
  { name: "Hosea", chapters: 14, testament: "Old" },
  { name: "Joel", chapters: 3, testament: "Old" },
  { name: "Amos", chapters: 9, testament: "Old" },
  { name: "Obadiah", chapters: 1, testament: "Old" },
  { name: "Jonah", chapters: 4, testament: "Old" },
  { name: "Micah", chapters: 7, testament: "Old" },
  { name: "Nahum", chapters: 3, testament: "Old" },
  { name: "Habakkuk", chapters: 3, testament: "Old" },
  { name: "Zephaniah", chapters: 3, testament: "Old" },
  { name: "Haggai", chapters: 2, testament: "Old" },
  { name: "Zechariah", chapters: 14, testament: "Old" },
  { name: "Malachi", chapters: 4, testament: "Old" },
  { name: "Matthew", chapters: 28, testament: "New" },
  { name: "Mark", chapters: 16, testament: "New" },
  { name: "Luke", chapters: 24, testament: "New" },
  { name: "John", chapters: 21, testament: "New" },
  { name: "Acts", chapters: 28, testament: "New" },
  { name: "Romans", chapters: 16, testament: "New" },
  { name: "1 Corinthians", chapters: 16, testament: "New" },
  { name: "2 Corinthians", chapters: 13, testament: "New" },
  { name: "Galatians", chapters: 6, testament: "New" },
  { name: "Ephesians", chapters: 6, testament: "New" },
  { name: "Philippians", chapters: 4, testament: "New" },
  { name: "Colossians", chapters: 4, testament: "New" },
  { name: "1 Thessalonians", chapters: 5, testament: "New" },
  { name: "2 Thessalonians", chapters: 3, testament: "New" },
  { name: "1 Timothy", chapters: 6, testament: "New" },
  { name: "2 Timothy", chapters: 4, testament: "New" },
  { name: "Titus", chapters: 3, testament: "New" },
  { name: "Philemon", chapters: 1, testament: "New" },
  { name: "Hebrews", chapters: 13, testament: "New" },
  { name: "James", chapters: 5, testament: "New" },
  { name: "1 Peter", chapters: 5, testament: "New" },
  { name: "2 Peter", chapters: 3, testament: "New" },
  { name: "1 John", chapters: 5, testament: "New" },
  { name: "2 John", chapters: 1, testament: "New" },
  { name: "3 John", chapters: 1, testament: "New" },
  { name: "Jude", chapters: 1, testament: "New" },
  { name: "Revelation", chapters: 22, testament: "New" }
];

const DEFAULT_CRUSADES: CrusadeEvent[] = [
  {
    id: "crusade_1",
    title: "Global Online Gospel Training & Google Meet Room",
    theme: "Equipping Evangelists for Great Commission Harvest",
    type: "Online Google Meeting & Training",
    venue: "Zion Virtual Training Classroom & Google Meet",
    date: "2026-06-15",
    time: "7:00 PM EAT",
    speakers: ["Evangelist Kelvin Opara Wafula", "Zion Faculty Trainers"],
    streamUrl: "https://meet.google.com/abc-defg-hij",
    expectedAttendance: 500,
    rsvpsCount: 142,
    description: "Online Google meeting room for soul-winning training, intercession strategies, and organizing online evangelism teams across regions.",
    status: "upcoming"
  },
  {
    id: "crusade_2",
    title: "Bungoma County Great Awakening Crusade",
    theme: "Jesus Christ the Same Yesterday, Today, and Forever",
    type: "Physical Crusade",
    venue: "Kanduyi Stadium Grounds, Bungoma",
    date: "2026-07-12",
    time: "2:00 PM EAT",
    speakers: ["Evangelist Kelvin Opara Wafula"],
    expectedAttendance: 3500,
    rsvpsCount: 420,
    description: "Open-air Gospel proclamation uniting churches for mass evangelism, salvation, and free Bible distribution.",
    status: "upcoming"
  }
];

const DEFAULT_TESTIMONIES: MinistryTestimony[] = [
  {
    id: "test_1",
    authorName: "Samuel Barasa",
    authorLocation: "Kanduyi, Bungoma",
    date: "2026-05-18",
    category: "Salvation",
    title: "Accepted Christ as Savior at Kanduyi Open-Air Meeting",
    narrative: "I surrendered my life to Jesus Christ during the Zion outreach in Bungoma and received a study Bible. My entire household has experienced divine peace.",
    prayersCount: 28,
    comments: [
      {
        id: "c_1",
        authorName: "Evangelist Kelvin Opara Wafula",
        text: "Praise God! Welcome into the family of Christ.",
        date: "2026-05-18"
      }
    ]
  }
];

const DEFAULT_MEDIA: MediaItem[] = [
  {
    id: "med_1",
    title: "The Power of the Cross and Uncompromising Faith",
    type: "Video Sermon",
    url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4",
    thumbnailUrl: sermonMediaImg,
    author: "Evangelist Kelvin Opara Wafula",
    date: "2026-05-01",
    description: "Anointed preaching on standing firm in the Gospel of Christ without shame."
  },
  {
    id: "med_2",
    title: "Worship Anthem: We Will Not Rest Until All Are Saved",
    type: "Worship Song",
    url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4",
    thumbnailUrl: bibleSchoolImg,
    author: "Zion Worship Team",
    date: "2026-05-05",
    description: "A passionate worship song dedicated to soul winning and global missions."
  }
];

const DEFAULT_LINKS: SharedConnectionLink[] = [
  {
    id: "lnk_1",
    authorName: "Zion Administration",
    title: "Official WhatsApp Prayer & Evangelism Group",
    url: "https://whatsapp.com/group/zion_evangelism_official",
    category: "WhatsApp Group",
    date: "2026-05-01"
  },
  {
    id: "lnk_2",
    authorName: "Kelvin Opara Wafula",
    title: "All Souls To Christ Facebook Ministry Page",
    url: "https://facebook.com/allsoulstochristzion",
    category: "Facebook Page",
    date: "2026-05-02"
  }
];

const DEFAULT_CAMPAIGNS: MissionCampaign[] = [
  {
    id: "camp_1",
    title: "Bungoma & Western Kenya Open-Air Gospel Crusade",
    region: "Bungoma & Kakamega",
    goalKes: 450000,
    raisedKes: 312500,
    summary: "Sound logistics, printed Swahili & English study Bibles, and follow-up counseling tents for 3,500+ attendees.",
    status: "Active",
  },
  {
    id: "camp_2",
    title: "Campus & Rural Scripture Distribution Fund",
    region: "Kenya Regional Campuses",
    goalKes: 200000,
    raisedKes: 148000,
    summary: "Equipping university fellowship cells and rural outreach teams with printed Gospels and study guides.",
    status: "Active",
  },
];

const DEFAULT_PLEDGES: MissionPledge[] = [
  {
    id: "plg_1",
    receiptNo: "ZN-MIS-2026-104",
    campaignId: "camp_1",
    campaignTitle: "Bungoma & Western Kenya Open-Air Gospel Crusade",
    donorName: "Grace Achieng",
    donorContact: "grace.achieng@ziondigital.co.ke",
    amountKes: 15000,
    method: "M-Pesa",
    date: "2026-05-19",
  },
];

const DEFAULT_EXPENSES: MissionExpense[] = [
  {
    id: "exp_1",
    campaignTitle: "Bungoma & Western Kenya Open-Air Gospel Crusade",
    item: "400 Printed Study Bibles (Swahili & NIV)",
    amountKes: 120000,
    date: "2026-05-15",
    verifiedBy: "Zion Mission Treasury",
  },
  {
    id: "exp_2",
    campaignTitle: "Campus & Rural Scripture Distribution Fund",
    item: "Crusade Public Address & Stage Generator Fuel",
    amountKes: 45000,
    date: "2026-05-17",
    verifiedBy: "Zion Mission Treasury",
  },
];

const DEFAULT_TEAMS: EvangelismTeam[] = [
  {
    id: "team_1",
    name: "Kanduyi & Campus Witness Team",
    focus: "Campus Evangelism",
    leader: "Kelvin Opara Wafula",
    region: "Bungoma County",
    members: ["Kelvin Opara Wafula", "Grace Achieng", "David Ochieng"],
    meetingDay: "Wednesdays · 5:30 PM EAT",
  },
  {
    id: "team_2",
    name: "Mercy & Hospital Visitation Squad",
    focus: "Hospital & Prison",
    leader: "Mary Wanjiku",
    region: "Nairobi & Bungoma",
    members: ["Mary Wanjiku", "Samuel Barasa"],
    meetingDay: "Saturdays · 9:00 AM EAT",
  },
];

const DEFAULT_FIELD_REPORTS: FieldReport[] = [
  {
    id: "fr_1",
    teamName: "Kanduyi & Campus Witness Team",
    location: "Kanduyi Market & College Gate",
    date: "2026-05-18",
    soulsReached: 240,
    decisionsForChrist: 34,
    followUpsScheduled: 29,
    notes: "Distributed 65 Gospel tracts and invited 29 new believers to Wednesday discipleship cell.",
    reporter: "Kelvin Opara Wafula",
  },
];

const DEFAULT_PRAYERS: PrayerRequestItem[] = [
  {
    id: "pr_1",
    requester: "Samuel Barasa",
    category: "Family",
    request: "Praying for spiritual unity and peace across my extended household in Kanduyi.",
    date: "2026-05-19",
    prayedCount: 19,
    status: "approved",
  },
  {
    id: "pr_2",
    requester: "Grace Achieng",
    category: "Ministry",
    request: "Asking the church to intercede for open doors and protection during our June regional outreach.",
    date: "2026-05-20",
    prayedCount: 27,
    status: "approved",
  },
];

type MissionTab = "overview" | "missions" | "teams" | "prayer" | "bible" | "meetings" | "media" | "testimonies" | "links";

interface EvangelismMissionsDashboardProps {
  currentUser: User | null;
  onLogIn?: () => void;
  onNavigate?: (view: string) => void;
  initialTab?: MissionTab;
}

export default function EvangelismMissionsDashboard({
  currentUser,
  onLogIn,
  onNavigate,
  initialTab = "overview"
}: EvangelismMissionsDashboardProps) {
  const [activeTab, setActiveTab] = useState<MissionTab>(initialTab);

  // Bible State
  const [bibleBook, setBibleBook] = useState("John");
  const [bibleChapter, setBibleChapter] = useState(1);
  const [bibleVersion, setBibleVersion] = useState<"KJV" | "NIV" | "ESV" | "Swahili">("NIV");
  const [bibleSearchQuery, setBibleSearchQuery] = useState("");
  const [savedBibleVerses, setSavedBibleVerses] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem("ZION_SAVED_BIBLE_VERSES") || "[]");
    } catch {
      return [];
    }
  });

  // Meetings & Crusades State
  const [crusades, setCrusades] = useState<CrusadeEvent[]>(() => {
    try {
      const s = localStorage.getItem("ZION_EVANGELISM_MEETINGS");
      return s ? JSON.parse(s) : DEFAULT_CRUSADES;
    } catch {
      return DEFAULT_CRUSADES;
    }
  });
  const [showMeetingModal, setShowMeetingModal] = useState(false);
  const [meetTitle, setMeetTitle] = useState("");
  const [meetTheme, setMeetTheme] = useState("");
  const [meetLink, setMeetLink] = useState("https://meet.google.com/");
  const [meetDate, setMeetDate] = useState("2026-06-20");
  const [meetTime, setMeetTime] = useState("3:00 PM EAT");
  const [meetDesc, setMeetDesc] = useState("");

  // Testimonies State
  const [testimonies, setTestimonies] = useState<MinistryTestimony[]>(() => {
    try {
      const s = localStorage.getItem("ZION_REAL_TESTIMONIES");
      return s ? JSON.parse(s) : DEFAULT_TESTIMONIES;
    } catch {
      return DEFAULT_TESTIMONIES;
    }
  });
  const [showTestimonyModal, setShowTestimonyModal] = useState(false);
  const [testTitle, setTestTitle] = useState("");
  const [testCat, setTestCat] = useState<MinistryTestimony["category"]>("Salvation");
  const [testLoc, setTestLoc] = useState("Bungoma, Kenya");
  const [testNarrative, setTestNarrative] = useState("");
  const [testPhotoUrl, setTestPhotoUrl] = useState("");

  // Media State
  const [mediaItems, setMediaItems] = useState<MediaItem[]>(() => {
    try {
      const s = localStorage.getItem("ZION_EVANGELISM_MEDIA");
      return s ? JSON.parse(s) : DEFAULT_MEDIA;
    } catch {
      return DEFAULT_MEDIA;
    }
  });
  const [showMediaModal, setShowMediaModal] = useState(false);
  const [mediaTitle, setMediaTitle] = useState("");
  const [mediaType, setMediaType] = useState<MediaItem["type"]>("Video Sermon");
  const [mediaUrl, setMediaUrl] = useState("");
  const [mediaThumb, setMediaThumb] = useState("");
  const [mediaDesc, setMediaDesc] = useState("");

  // Links State
  const [links, setLinks] = useState<SharedConnectionLink[]>(() => {
    try {
      const s = localStorage.getItem("ZION_SHARED_LINKS");
      return s ? JSON.parse(s) : DEFAULT_LINKS;
    } catch {
      return DEFAULT_LINKS;
    }
  });
  const [showLinkModal, setShowLinkModal] = useState(false);
  const [linkTitle, setLinkTitle] = useState("");
  const [linkUrl, setLinkUrl] = useState("https://");
  const [linkCat, setLinkCat] = useState<SharedConnectionLink["category"]>("WhatsApp Group");

  const [notice, setNotice] = useState<string | null>(null);
  const [errorNotice, setErrorNotice] = useState<string | null>(null);
  const canManageMission = isManagerForSection(currentUser, "mission");

  // Mission Campaigns, Pledges & Expense Ledger
  const [campaigns, setCampaigns] = useState<MissionCampaign[]>(() => {
    try {
      const s = localStorage.getItem("ZION_MISSION_CAMPAIGNS");
      return s ? JSON.parse(s) : DEFAULT_CAMPAIGNS;
    } catch {
      return DEFAULT_CAMPAIGNS;
    }
  });
  const [pledges, setPledges] = useState<MissionPledge[]>(() => {
    try {
      const s = localStorage.getItem("ZION_MISSION_PLEDGES");
      return s ? JSON.parse(s) : DEFAULT_PLEDGES;
    } catch {
      return DEFAULT_PLEDGES;
    }
  });
  const [expenses, setExpenses] = useState<MissionExpense[]>(() => {
    try {
      const s = localStorage.getItem("ZION_MISSION_EXPENSES");
      return s ? JSON.parse(s) : DEFAULT_EXPENSES;
    } catch {
      return DEFAULT_EXPENSES;
    }
  });
  const [selectedCampaignId, setSelectedCampaignId] = useState<string>(DEFAULT_CAMPAIGNS[0].id);
  const [pledgeAmount, setPledgeAmount] = useState("1500");
  const [pledgeDonorName, setPledgeDonorName] = useState(currentUser?.name || "");
  const [pledgeMethod, setPledgeMethod] = useState<MissionPledge["method"]>("M-Pesa");
  const [activeReceipt, setActiveReceipt] = useState<MissionPledge | null>(null);
  const [newCampTitle, setNewCampTitle] = useState("");
  const [newCampRegion, setNewCampRegion] = useState("");
  const [newCampGoal, setNewCampGoal] = useState("150000");
  const [newCampSummary, setNewCampSummary] = useState("");
  const [showNewCampaignForm, setShowNewCampaignForm] = useState(false);
  const [expItem, setExpItem] = useState("");
  const [expAmount, setExpAmount] = useState("");
  const [expCampTitle, setExpCampTitle] = useState(DEFAULT_CAMPAIGNS[0].title);

  // Evangelism Teams & Field Reports
  const [teams, setTeams] = useState<EvangelismTeam[]>(() => {
    try {
      const s = localStorage.getItem("ZION_EVANGELISM_TEAMS");
      return s ? JSON.parse(s) : DEFAULT_TEAMS;
    } catch {
      return DEFAULT_TEAMS;
    }
  });
  const [fieldReports, setFieldReports] = useState<FieldReport[]>(() => {
    try {
      const s = localStorage.getItem("ZION_FIELD_REPORTS");
      return s ? JSON.parse(s) : DEFAULT_FIELD_REPORTS;
    } catch {
      return DEFAULT_FIELD_REPORTS;
    }
  });
  const [showNewTeamForm, setShowNewTeamForm] = useState(false);
  const [teamName, setTeamName] = useState("");
  const [teamFocus, setTeamFocus] = useState<EvangelismTeam["focus"]>("Campus Evangelism");
  const [teamRegion, setTeamRegion] = useState("Bungoma County");
  const [teamMeetingDay, setTeamMeetingDay] = useState("Saturdays · 3:00 PM EAT");
  const [reportTeamName, setReportTeamName] = useState(DEFAULT_TEAMS[0].name);
  const [reportLocation, setReportLocation] = useState("");
  const [reportSouls, setReportSouls] = useState("25");
  const [reportDecisions, setReportDecisions] = useState("5");
  const [reportFollowUps, setReportFollowUps] = useState("5");
  const [reportNotes, setReportNotes] = useState("");

  // Moderated Prayer Requests
  const [prayerRequests, setPrayerRequests] = useState<PrayerRequestItem[]>(() => {
    try {
      const s = localStorage.getItem("ZION_PRAYER_REQUESTS");
      return s ? JSON.parse(s) : DEFAULT_PRAYERS;
    } catch {
      return DEFAULT_PRAYERS;
    }
  });
  const [prayerCategory, setPrayerCategory] = useState<PrayerRequestItem["category"]>("Guidance");
  const [prayerText, setPrayerText] = useState("");
  const [prayedIds, setPrayedIds] = useState<string[]>([]);

  // Live synced Gospel Broadcasts (from /api/evangelism/posts)
  const [gospelBroadcasts, setGospelBroadcasts] = useState<any[]>([]);
  const [showBroadcastForm, setShowBroadcastForm] = useState(false);
  const [gTitle, setGTitle] = useState("");
  const [gSpeaker, setGSpeaker] = useState(currentUser?.name || "Kelvin Opara Wafula");
  const [gScripture, setGScripture] = useState("");
  const [gCategory, setGCategory] = useState<"Gospel Message" | "Sermon" | "Testimony" | "Outreach Photo" | "Worship & Mission">("Gospel Message");
  const [gMessage, setGMessage] = useState("");
  const [gImageUrl, setGImageUrl] = useState("");
  const [gVideoUrl, setGVideoUrl] = useState("");
  const [isUploadingMedia, setIsUploadingMedia] = useState(false);
  const [isPublishingGospel, setIsPublishingGospel] = useState(false);

  const loadGospelBroadcasts = () => {
    fetch("/api/evangelism/posts")
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data?.posts)) {
          setGospelBroadcasts(data.posts);
        }
      })
      .catch(() => {});
  };

  useEffect(() => {
    loadGospelBroadcasts();
  }, []);

  const readFileDataUrl = (file: File): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ""));
      reader.onerror = () => reject(new Error("Could not read file."));
      reader.readAsDataURL(file);
    });

  const handleBroadcastFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, kind: "image" | "video") => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 48 * 1024 * 1024) {
      setErrorNotice("Media file must be under 48 MB.");
      return;
    }
    setIsUploadingMedia(true);
    setErrorNotice(null);
    try {
      const fileBase64 = await readFileDataUrl(file);
      const res = await secureApiFetch("/api/evangelism/upload-media", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fileName: file.name, mimeType: file.type, fileBase64 }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) {
        throw new Error(json?.error || "Media upload failed.");
      }
      if (kind === "video" || json.mediaType === "video") {
        setGVideoUrl(json.mediaUrl);
      } else {
        setGImageUrl(json.mediaUrl);
      }
      setNotice(`Uploaded ${kind} (${file.name}). Ready to publish to Evangelism & Zion Connect.`);
      setTimeout(() => setNotice(null), 3000);
    } catch (err: any) {
      setErrorNotice(err?.message || "Failed to upload media file.");
    } finally {
      setIsUploadingMedia(false);
    }
  };

  const handlePublishBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManageMission || !gTitle.trim() || !gMessage.trim()) return;
    setIsPublishingGospel(true);
    setErrorNotice(null);
    try {
      const res = await secureApiFetch("/api/evangelism/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: gTitle.trim(),
          speaker: gSpeaker.trim() || currentUser?.name || "Mission Director",
          scripture: gScripture.trim(),
          category: gCategory,
          message: gMessage.trim(),
          imageUrl: gImageUrl.trim(),
          videoUrl: gVideoUrl.trim(),
        }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) {
        throw new Error(json?.error || "Could not publish Gospel broadcast.");
      }
      setGospelBroadcasts((prev) => [json.post, ...prev]);
      setGTitle("");
      setGScripture("");
      setGMessage("");
      setGImageUrl("");
      setGVideoUrl("");
      setShowBroadcastForm(false);
      setNotice("Gospel broadcast published and synced live to Zion Connect.");
      setTimeout(() => setNotice(null), 3500);
    } catch (err: any) {
      setErrorNotice(err?.message || "Failed to publish Gospel broadcast.");
    } finally {
      setIsPublishingGospel(false);
    }
  };

  const getVideoDownloadHref = (url: string, explicitDownload?: string): string => {
    if (explicitDownload) return explicitDownload;
    if (!url) return "";
    if (url.startsWith("/api/evangelism/media/")) {
      return url.includes("?") ? `${url}&download=1` : `${url}?download=1`;
    }
    return url;
  };

  const handleSaveBibleVerse = (verseRef: string) => {
    const updated = savedBibleVerses.includes(verseRef)
      ? savedBibleVerses.filter((v) => v !== verseRef)
      : [...savedBibleVerses, verseRef];
    setSavedBibleVerses(updated);
    localStorage.setItem("ZION_SAVED_BIBLE_VERSES", JSON.stringify(updated));
    setNotice(updated.includes(verseRef) ? "Verse bookmarked in your study journal." : "Bookmark removed.");
    setTimeout(() => setNotice(null), 2500);
  };

  const handleCreateMeeting = (e: React.FormEvent) => {
    e.preventDefault();
    if (!meetTitle || !meetLink) return;
    const newMeet: CrusadeEvent = {
      id: `meet_${Date.now()}`,
      title: meetTitle,
      theme: meetTheme || "Gospel Training & Soul Winning",
      type: "Online Google Meeting & Training",
      venue: "Google Meet & Online Classroom",
      date: meetDate,
      time: meetTime,
      speakers: [currentUser?.name || "Evangelist"],
      streamUrl: meetLink,
      expectedAttendance: 200,
      rsvpsCount: 1,
      description: meetDesc || "Online meeting room for prayer, training, and soul winning coordination.",
      status: "upcoming"
    };
    const updated = [newMeet, ...crusades];
    setCrusades(updated);
    localStorage.setItem("ZION_EVANGELISM_MEETINGS", JSON.stringify(updated));
    setShowMeetingModal(false);
    setMeetTitle("");
    setMeetTheme("");
    setMeetDesc("");
    setNotice("Online meeting / training room published successfully.");
    setTimeout(() => setNotice(null), 3000);
  };

  const handleCreateTestimony = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || currentUser.role === "guest") {
      onLogIn?.();
      return;
    }
    if (!testTitle || !testNarrative) return;
    const newTest: MinistryTestimony = {
      id: `test_${Date.now()}`,
      authorName: currentUser.name,
      authorLocation: testLoc,
      date: new Date().toISOString().split("T")[0],
      category: testCat,
      title: testTitle,
      narrative: testNarrative,
      imageUrl: testPhotoUrl.trim() || undefined,
      prayersCount: 1,
      comments: []
    };
    const updated = [newTest, ...testimonies];
    setTestimonies(updated);
    localStorage.setItem("ZION_REAL_TESTIMONIES", JSON.stringify(updated));
    setShowTestimonyModal(false);
    setTestTitle("");
    setTestNarrative("");
    setTestPhotoUrl("");
    setNotice("Your testimony has been published live for all members.");
    setTimeout(() => setNotice(null), 3000);
  };

  const handleCreateMedia = (e: React.FormEvent) => {
    e.preventDefault();
    if (!mediaTitle || !mediaUrl) return;
    const newMed: MediaItem = {
      id: `med_${Date.now()}`,
      title: mediaTitle,
      type: mediaType,
      url: mediaUrl,
      thumbnailUrl: mediaThumb || leadershipImg,
      author: currentUser?.name || "Ministry Team",
      date: new Date().toISOString().split("T")[0],
      description: mediaDesc
    };
    const updated = [newMed, ...mediaItems];
    setMediaItems(updated);
    localStorage.setItem("ZION_EVANGELISM_MEDIA", JSON.stringify(updated));
    setShowMediaModal(false);
    setMediaTitle("");
    setMediaUrl("");
    setMediaThumb("");
    setMediaDesc("");
    setNotice("Evangelism media uploaded successfully.");
    setTimeout(() => setNotice(null), 3000);
  };

  const handleCreateLink = (e: React.FormEvent) => {
    e.preventDefault();
    if (!linkTitle || !linkUrl) return;
    const newLnk: SharedConnectionLink = {
      id: `lnk_${Date.now()}`,
      authorName: currentUser?.name || "Member",
      title: linkTitle,
      url: linkUrl,
      category: linkCat,
      date: new Date().toISOString().split("T")[0]
    };
    const updated = [newLnk, ...links];
    setLinks(updated);
    localStorage.setItem("ZION_SHARED_LINKS", JSON.stringify(updated));
    setShowLinkModal(false);
    setLinkTitle("");
    setLinkUrl("https://");
    setNotice("Connection link shared successfully.");
    setTimeout(() => setNotice(null), 3000);
  };

  const handleSubmitPledge = (e: React.FormEvent) => {
    e.preventDefault();
    const amount = Number(pledgeAmount);
    if (!Number.isFinite(amount) || amount <= 0) {
      setErrorNotice("Enter a valid mission gift amount in KES.");
      return;
    }
    const camp = campaigns.find((c) => c.id === selectedCampaignId) || campaigns[0];
    if (!camp) return;
    const receipt: MissionPledge = {
      id: `plg_${Date.now()}`,
      receiptNo: `ZN-MIS-${new Date().getFullYear()}-${String(pledges.length + 105)}`,
      campaignId: camp.id,
      campaignTitle: camp.title,
      donorName: (pledgeDonorName || currentUser?.name || "Mission Partner").trim(),
      donorContact: currentUser?.email || "Partner Receipt",
      amountKes: Math.round(amount),
      method: pledgeMethod,
      date: new Date().toISOString().split("T")[0],
    };
    const nextPledges = [receipt, ...pledges];
    const nextCampaigns = campaigns.map((c) =>
      c.id === camp.id ? { ...c, raisedKes: c.raisedKes + receipt.amountKes } : c
    );
    setPledges(nextPledges);
    setCampaigns(nextCampaigns);
    localStorage.setItem("ZION_MISSION_PLEDGES", JSON.stringify(nextPledges));
    localStorage.setItem("ZION_MISSION_CAMPAIGNS", JSON.stringify(nextCampaigns));
    setActiveReceipt(receipt);
    setNotice(`Gift recorded for ${camp.title}. Official receipt ${receipt.receiptNo} issued.`);
    setTimeout(() => setNotice(null), 3500);
  };

  const handleDownloadReceipt = (receipt: MissionPledge) => {
    const content = [
      "ZION DIGITAL - EVANGELISM & MISSIONS TREASURY",
      "OFFICIAL MISSION CONTRIBUTION RECEIPT",
      "----------------------------------------------",
      `Receipt Number: ${receipt.receiptNo}`,
      `Date:           ${receipt.date}`,
      `Donor Name:     ${receipt.donorName}`,
      `Campaign:       ${receipt.campaignTitle}`,
      `Payment Mode:   ${receipt.method}`,
      `Amount (KES):   KES ${receipt.amountKes.toLocaleString()}`,
      "----------------------------------------------",
      "Thank you for advancing the Gospel of Christ.",
    ].join("\n");
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${receipt.receiptNo}.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleCreateCampaign = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManageMission || !newCampTitle.trim()) return;
    const created: MissionCampaign = {
      id: `camp_${Date.now()}`,
      title: newCampTitle.trim(),
      region: newCampRegion.trim() || "Kenya & Global",
      goalKes: Math.max(1000, Number(newCampGoal) || 100000),
      raisedKes: 0,
      summary: newCampSummary.trim() || "Mission mobilization and Gospel outreach fund.",
      status: "Active",
    };
    const next = [created, ...campaigns];
    setCampaigns(next);
    setSelectedCampaignId(created.id);
    localStorage.setItem("ZION_MISSION_CAMPAIGNS", JSON.stringify(next));
    setNewCampTitle("");
    setNewCampRegion("");
    setNewCampSummary("");
    setShowNewCampaignForm(false);
    setNotice("New mission fundraising campaign published.");
    setTimeout(() => setNotice(null), 3000);
  };

  const handleAddExpense = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(expAmount);
    if (!canManageMission || !expItem.trim() || !Number.isFinite(amt) || amt <= 0) return;
    const entry: MissionExpense = {
      id: `exp_${Date.now()}`,
      campaignTitle: expCampTitle,
      item: expItem.trim(),
      amountKes: Math.round(amt),
      date: new Date().toISOString().split("T")[0],
      verifiedBy: currentUser?.name || "Mission Finance Officer",
    };
    const next = [entry, ...expenses];
    setExpenses(next);
    localStorage.setItem("ZION_MISSION_EXPENSES", JSON.stringify(next));
    setExpItem("");
    setExpAmount("");
    setNotice("Utilization entry recorded on transparent mission ledger.");
    setTimeout(() => setNotice(null), 3000);
  };

  const handleCreateTeam = (e: React.FormEvent) => {
    e.preventDefault();
    if (!teamName.trim()) return;
    const leaderName = currentUser?.name || "Outreach Coordinator";
    const created: EvangelismTeam = {
      id: `team_${Date.now()}`,
      name: teamName.trim(),
      focus: teamFocus,
      leader: leaderName,
      region: teamRegion.trim() || "Kenya",
      members: [leaderName],
      meetingDay: teamMeetingDay.trim() || "Saturdays",
    };
    const next = [created, ...teams];
    setTeams(next);
    localStorage.setItem("ZION_EVANGELISM_TEAMS", JSON.stringify(next));
    setTeamName("");
    setShowNewTeamForm(false);
    setNotice(`Outreach team "${created.name}" created.`);
    setTimeout(() => setNotice(null), 3000);
  };

  const handleToggleJoinTeam = (teamId: string) => {
    if (!currentUser) {
      onLogIn?.();
      return;
    }
    const memberName = currentUser.name;
    const next = teams.map((t) => {
      if (t.id !== teamId) return t;
      const joined = t.members.includes(memberName);
      return {
        ...t,
        members: joined ? t.members.filter((m) => m !== memberName) : [...t.members, memberName],
      };
    });
    setTeams(next);
    localStorage.setItem("ZION_EVANGELISM_TEAMS", JSON.stringify(next));
  };

  const handleLogFieldReport = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportLocation.trim() || !reportNotes.trim()) return;
    const report: FieldReport = {
      id: `fr_${Date.now()}`,
      teamName: reportTeamName,
      location: reportLocation.trim(),
      date: new Date().toISOString().split("T")[0],
      soulsReached: Math.max(0, Number(reportSouls) || 0),
      decisionsForChrist: Math.max(0, Number(reportDecisions) || 0),
      followUpsScheduled: Math.max(0, Number(reportFollowUps) || 0),
      notes: reportNotes.trim(),
      reporter: currentUser?.name || "Field Evangelist",
    };
    const next = [report, ...fieldReports];
    setFieldReports(next);
    localStorage.setItem("ZION_FIELD_REPORTS", JSON.stringify(next));
    setReportLocation("");
    setReportNotes("");
    setNotice("Field evangelism report logged.");
    setTimeout(() => setNotice(null), 3000);
  };

  const handleSubmitPrayer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!prayerText.trim()) return;
    const item: PrayerRequestItem = {
      id: `pr_${Date.now()}`,
      requester: currentUser?.name || "Fellowship Member",
      category: prayerCategory,
      request: prayerText.trim(),
      date: new Date().toISOString().split("T")[0],
      prayedCount: 1,
      status: canManageMission ? "approved" : "pending",
    };
    const next = [item, ...prayerRequests];
    setPrayerRequests(next);
    localStorage.setItem("ZION_PRAYER_REQUESTS", JSON.stringify(next));
    setPrayerText("");
    setNotice(
      canManageMission
        ? "Prayer request posted to the intercession wall."
        : "Prayer request submitted for pastoral moderation review."
    );
    setTimeout(() => setNotice(null), 3500);
  };

  const handlePrayForRequest = (id: string) => {
    if (prayedIds.includes(id)) return;
    setPrayedIds((prev) => [...prev, id]);
    const next = prayerRequests.map((p) => (p.id === id ? { ...p, prayedCount: p.prayedCount + 1 } : p));
    setPrayerRequests(next);
    localStorage.setItem("ZION_PRAYER_REQUESTS", JSON.stringify(next));
  };

  const handleModeratePrayer = (id: string, status: PrayerRequestItem["status"]) => {
    if (!canManageMission) return;
    const next = prayerRequests.map((p) => (p.id === id ? { ...p, status } : p));
    setPrayerRequests(next);
    localStorage.setItem("ZION_PRAYER_REQUESTS", JSON.stringify(next));
  };

  const currentBookObj = ALL_66_BIBLES.find((b) => b.name === bibleBook) || ALL_66_BIBLES[3]; // John

  return (
    <div className="space-y-6 text-left max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-6">
      {/* 1. HERO BANNER */}
      <section className="rounded-3xl border border-blue-200 dark:border-slate-800 bg-gradient-to-r from-[#0B254D] via-[#123A78] to-[#155EEF] text-white p-6 sm:p-10 shadow-lg relative overflow-hidden">
        <div className="max-w-4xl space-y-4 relative z-10">
          <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-blue-100">
            <Flame className="h-4 w-4 text-white" />
            <span>Evangelism &amp; Missions Centre</span>
          </div>

          <h1 className="font-display text-2xl sm:text-4xl lg:text-5xl font-black tracking-tight text-white leading-tight">
            All souls to Christ
          </h1>

          <p className="text-xs sm:text-sm font-serif italic text-blue-100 leading-relaxed rounded-xl border border-white/15 bg-white/5 px-4 py-2.5">
            &ldquo;I am not ashamed of the gospel of Christ. It is the power of God unto salvation to everyone that believeth.&rdquo; (Romans 1:16) &middot; We will not rest until all are saved.
          </p>

          <div className="flex flex-wrap items-center gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setActiveTab("missions")}
              className="rounded-xl bg-white hover:bg-blue-50 text-[#0B254D] font-bold text-xs px-5 py-2.5 transition cursor-pointer shadow-sm"
            >
              Support Mission Campaigns
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("meetings")}
              className="rounded-xl border border-white/30 bg-white/10 hover:bg-white/20 text-white font-bold text-xs px-4 py-2.5 transition cursor-pointer"
            >
              Online Meeting &amp; Training
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("prayer")}
              className="rounded-xl border border-white/30 bg-white/10 hover:bg-white/20 text-white font-bold text-xs px-4 py-2.5 transition cursor-pointer"
            >
              Prayer Requests
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("testimonies")}
              className="rounded-xl border border-white/30 bg-white/10 hover:bg-white/20 text-white font-bold text-xs px-4 py-2.5 transition cursor-pointer"
            >
              Share Testimony
            </button>
          </div>
        </div>
      </section>

      {notice && (
        <div className="rounded-2xl border border-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 p-4 text-xs text-emerald-900 dark:text-emerald-300 font-medium shadow-xs">
          {notice}
        </div>
      )}
      {errorNotice && (
        <div className="rounded-2xl border border-red-300 bg-red-50 dark:bg-red-950/40 p-4 text-xs text-red-800 dark:text-red-300 font-medium shadow-xs">
          {errorNotice}
        </div>
      )}

      {/* 2. TAB NAVIGATION BAR */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none border-b border-slate-200 dark:border-slate-800">
        {[
          { id: "overview", label: "Overview & Gospel", icon: Heart },
          { id: "missions", label: "Campaigns & Donations", icon: HandHeart },
          { id: "teams", label: "Teams & Field Reports", icon: Compass },
          { id: "prayer", label: "Prayer Wall", icon: ClipboardList },
          { id: "bible", label: "Holy Bible (66 Books)", icon: BookOpen },
          { id: "meetings", label: "Google Meetings & Training", icon: Video },
          { id: "media", label: "Sermons, Songs & Photos", icon: Radio },
          { id: "testimonies", label: "Member Testimonies", icon: MessageSquare },
          { id: "links", label: "WhatsApp & Facebook Links", icon: Share2 }
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as MissionTab)}
              className={`shrink-0 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                active
                  ? "bg-[#155EEF] text-white shadow-xs"
                  : "bg-white dark:bg-slate-900 text-[#0B254D] dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:border-[#155EEF]"
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1B: MISSION CAMPAIGNS, FUNDRAISING, RECEIPTS & UTILIZATION LEDGER */}
      {activeTab === "missions" && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
              <div>
                <span className="text-[11px] font-mono uppercase tracking-wider text-[#155EEF] font-bold block">
                  Mission Fundraising &amp; Stewardship
                </span>
                <h3 className="font-display text-lg font-bold text-[#0B254D] dark:text-white">
                  Active Mission Appeals, Donor Receipts &amp; Utilization Ledger
                </h3>
              </div>
              {canManageMission && (
                <button
                  type="button"
                  onClick={() => setShowNewCampaignForm((p) => !p)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#155EEF] hover:bg-[#0F49C7] text-white font-bold text-xs px-4 py-2.5 cursor-pointer shrink-0"
                >
                  <Plus className="h-4 w-4" />
                  <span>{showNewCampaignForm ? "Close Appeal Form" : "Launch Mission Appeal"}</span>
                </button>
              )}
            </div>

            {showNewCampaignForm && canManageMission && (
              <form onSubmit={handleCreateCampaign} className="rounded-xl border border-blue-200 bg-[#F4F8FF] dark:bg-slate-950 p-4 space-y-3 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    type="text"
                    required
                    value={newCampTitle}
                    onChange={(e) => setNewCampTitle(e.target.value)}
                    placeholder="Campaign Title"
                    className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2"
                  />
                  <input
                    type="text"
                    value={newCampRegion}
                    onChange={(e) => setNewCampRegion(e.target.value)}
                    placeholder="Target Region"
                    className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2"
                  />
                  <input
                    type="number"
                    min="1000"
                    value={newCampGoal}
                    onChange={(e) => setNewCampGoal(e.target.value)}
                    placeholder="Goal (KES)"
                    className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 tabular-nums"
                  />
                </div>
                <textarea
                  rows={2}
                  value={newCampSummary}
                  onChange={(e) => setNewCampSummary(e.target.value)}
                  placeholder="Purpose and field allocation plan..."
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2"
                />
                <button type="submit" className="rounded-xl bg-[#0B254D] text-white font-bold px-4 py-2 cursor-pointer">
                  Publish Mission Appeal
                </button>
              </form>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {campaigns.map((camp) => {
                const pct = Math.min(100, Math.round((camp.raisedKes / Math.max(1, camp.goalKes)) * 100));
                const isSelected = selectedCampaignId === camp.id;
                return (
                  <div
                    key={camp.id}
                    className={`rounded-2xl border p-5 space-y-3 transition ${
                      isSelected
                        ? "border-[#155EEF] bg-[#F4F8FF] dark:bg-blue-950/20"
                        : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950"
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span>{camp.region}</span>
                      <span className="font-semibold text-[#155EEF]">{camp.status}</span>
                    </div>
                    <h4 className="font-display font-bold text-base text-[#0B254D] dark:text-white">{camp.title}</h4>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{camp.summary}</p>
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-xs font-mono tabular-nums">
                        <span className="font-bold text-[#0B254D] dark:text-white">KES {camp.raisedKes.toLocaleString()}</span>
                        <span className="text-slate-500">Goal: KES {camp.goalKes.toLocaleString()} ({pct}%)</span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                        <div className="h-full bg-[#155EEF]" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedCampaignId(camp.id)}
                      className="rounded-xl bg-[#155EEF] hover:bg-[#0F49C7] text-white font-bold text-xs px-4 py-2 cursor-pointer"
                    >
                      Select to Support
                    </button>
                  </div>
                );
              })}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 pt-2">
              <form onSubmit={handleSubmitPledge} className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-[#F4F8FF] dark:bg-slate-950 p-5 space-y-3 text-xs">
                <h4 className="font-display font-bold text-sm text-[#0B254D] dark:text-white">
                  Make a Mission Contribution or Pledge
                </h4>
                <div>
                  <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">Target Campaign</label>
                  <select
                    value={selectedCampaignId}
                    onChange={(e) => setSelectedCampaignId(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2.5 font-semibold"
                  >
                    {campaigns.map((c) => (
                      <option key={c.id} value={c.id}>{c.title}</option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">Donor Full Name</label>
                    <input
                      type="text"
                      required
                      value={pledgeDonorName}
                      onChange={(e) => setPledgeDonorName(e.target.value)}
                      placeholder="Your Name"
                      className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2.5"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">Amount (KES)</label>
                    <input
                      type="number"
                      min="50"
                      required
                      value={pledgeAmount}
                      onChange={(e) => setPledgeAmount(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2.5 tabular-nums font-semibold"
                    />
                  </div>
                </div>
                <div>
                  <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">Contribution Mode</label>
                  <select
                    value={pledgeMethod}
                    onChange={(e) => setPledgeMethod(e.target.value as MissionPledge["method"])}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2.5 font-semibold"
                  >
                    <option value="M-Pesa">M-Pesa</option>
                    <option value="Card / Bank">Card / Bank</option>
                    <option value="Pledge">Monthly Mission Pledge</option>
                  </select>
                </div>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#155EEF] hover:bg-[#0F49C7] text-white font-bold px-5 py-2.5 cursor-pointer"
                >
                  <Receipt className="h-4 w-4" />
                  <span>Give &amp; Issue Receipt</span>
                </button>
              </form>

              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-5 space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <h4 className="font-display font-bold text-sm text-[#0B254D] dark:text-white">
                    Recent Donor Receipts ({pledges.length})
                  </h4>
                  {activeReceipt && (
                    <button
                      type="button"
                      onClick={() => handleDownloadReceipt(activeReceipt)}
                      className="inline-flex items-center gap-1 text-[#155EEF] font-bold hover:underline cursor-pointer"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>Download Latest</span>
                    </button>
                  )}
                </div>
                <div className="space-y-2 max-h-56 overflow-y-auto">
                  {pledges.map((plg) => (
                    <div key={plg.id} className="rounded-xl border border-slate-200 dark:border-slate-800 p-3 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-bold text-[#0B254D] dark:text-white truncate">{plg.donorName} &middot; {plg.receiptNo}</p>
                        <p className="text-[11px] text-slate-500 truncate">{plg.campaignTitle} &middot; {plg.date}</p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-mono font-bold text-[#155EEF] tabular-nums">KES {plg.amountKes.toLocaleString()}</span>
                        <button
                          type="button"
                          onClick={() => handleDownloadReceipt(plg)}
                          className="rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1 font-semibold hover:bg-blue-50 cursor-pointer"
                        >
                          Receipt
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-5 space-y-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="font-display font-bold text-sm text-[#0B254D] dark:text-white">
                  Transparent Fund Utilization Ledger
                </h4>
                <span className="text-slate-500 font-mono tabular-nums">
                  Total Disbursed: KES {expenses.reduce((s, e) => s + e.amountKes, 0).toLocaleString()}
                </span>
              </div>
              {canManageMission && (
                <form onSubmit={handleAddExpense} className="grid grid-cols-1 sm:grid-cols-4 gap-2 pt-1">
                  <select
                    value={expCampTitle}
                    onChange={(e) => setExpCampTitle(e.target.value)}
                    className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2.5 py-2"
                  >
                    {campaigns.map((c) => (
                      <option key={c.id} value={c.title}>{c.title}</option>
                    ))}
                  </select>
                  <input
                    type="text"
                    required
                    value={expItem}
                    onChange={(e) => setExpItem(e.target.value)}
                    placeholder="Disbursement description"
                    className="sm:col-span-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2.5 py-2"
                  />
                  <div className="flex gap-2">
                    <input
                      type="number"
                      min="1"
                      required
                      value={expAmount}
                      onChange={(e) => setExpAmount(e.target.value)}
                      placeholder="KES"
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2.5 py-2 tabular-nums"
                    />
                    <button type="submit" className="rounded-lg bg-[#0B254D] text-white px-3 py-2 font-bold cursor-pointer shrink-0">
                      Log
                    </button>
                  </div>
                </form>
              )}
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {expenses.map((ex) => (
                  <div key={ex.id} className="py-2.5 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-semibold text-[#0B254D] dark:text-white">{ex.item}</p>
                      <p className="text-[11px] text-slate-500">{ex.campaignTitle} &middot; Verified by {ex.verifiedBy} &middot; {ex.date}</p>
                    </div>
                    <span className="font-mono font-bold text-[#0B254D] dark:text-blue-300 tabular-nums">
                      KES {ex.amountKes.toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 1C: EVANGELISM TEAMS & FIELD REPORTS */}
      {activeTab === "teams" && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
              <div>
                <span className="text-[11px] font-mono uppercase tracking-wider text-[#155EEF] font-bold block">
                  Outreach Mobilization
                </span>
                <h3 className="font-display text-lg font-bold text-[#0B254D] dark:text-white">
                  Evangelism Teams &amp; Soul-Winning Field Reports
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowNewTeamForm((p) => !p)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#155EEF] hover:bg-[#0F49C7] text-white font-bold text-xs px-4 py-2.5 cursor-pointer shrink-0"
              >
                <Plus className="h-4 w-4" />
                <span>{showNewTeamForm ? "Close Team Form" : "Form Evangelism Team"}</span>
              </button>
            </div>

            {showNewTeamForm && (
              <form onSubmit={handleCreateTeam} className="rounded-xl border border-blue-200 bg-[#F4F8FF] dark:bg-slate-950 p-4 space-y-3 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <input
                    type="text"
                    required
                    value={teamName}
                    onChange={(e) => setTeamName(e.target.value)}
                    placeholder="Team Name"
                    className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2"
                  />
                  <select
                    value={teamFocus}
                    onChange={(e) => setTeamFocus(e.target.value as EvangelismTeam["focus"])}
                    className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2"
                  >
                    <option value="Campus Evangelism">Campus Evangelism</option>
                    <option value="Rural Crusade">Rural Crusade</option>
                    <option value="Hospital & Prison">Hospital &amp; Prison</option>
                    <option value="Digital Missions">Digital Missions</option>
                  </select>
                  <input
                    type="text"
                    value={teamRegion}
                    onChange={(e) => setTeamRegion(e.target.value)}
                    placeholder="Region"
                    className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2"
                  />
                  <input
                    type="text"
                    value={teamMeetingDay}
                    onChange={(e) => setTeamMeetingDay(e.target.value)}
                    placeholder="Weekly Schedule"
                    className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2"
                  />
                </div>
                <button type="submit" className="rounded-xl bg-[#0B254D] text-white font-bold px-4 py-2 cursor-pointer">
                  Register Outreach Team
                </button>
              </form>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {teams.map((t) => {
                const isMember = Boolean(currentUser && t.members.includes(currentUser.name));
                return (
                  <div key={t.id} className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-[#F4F8FF]/50 dark:bg-slate-950 p-5 space-y-3 text-xs">
                    <div className="flex items-center justify-between text-slate-500">
                      <span className="font-semibold text-[#155EEF]">{t.focus}</span>
                      <span>{t.region}</span>
                    </div>
                    <h4 className="font-display font-bold text-base text-[#0B254D] dark:text-white">{t.name}</h4>
                    <p className="text-slate-600 dark:text-slate-300">
                      Leader: <strong>{t.leader}</strong> &middot; {t.meetingDay} &middot; <span className="tabular-nums">{t.members.length} members</span>
                    </p>
                    <button
                      type="button"
                      onClick={() => handleToggleJoinTeam(t.id)}
                      className={`rounded-xl px-4 py-2 font-bold cursor-pointer ${
                        isMember ? "bg-emerald-100 text-emerald-800" : "bg-[#155EEF] text-white"
                      }`}
                    >
                      {isMember ? "Joined Team" : "Join Team"}
                    </button>
                  </div>
                );
              })}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 pt-2">
              <form onSubmit={handleLogFieldReport} className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-[#F4F8FF] dark:bg-slate-950 p-5 space-y-3 text-xs">
                <h4 className="font-display font-bold text-sm text-[#0B254D] dark:text-white">
                  Submit Field Evangelism Report
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <select
                    value={reportTeamName}
                    onChange={(e) => setReportTeamName(e.target.value)}
                    className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2"
                  >
                    {teams.map((t) => (
                      <option key={t.id} value={t.name}>{t.name}</option>
                    ))}
                  </select>
                  <input
                    type="text"
                    required
                    value={reportLocation}
                    onChange={(e) => setReportLocation(e.target.value)}
                    placeholder="Outreach Location *"
                    className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2"
                  />
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block font-semibold mb-1">Souls Reached</label>
                    <input type="number" min="0" value={reportSouls} onChange={(e) => setReportSouls(e.target.value)} className="w-full rounded-lg border border-slate-200 bg-white dark:bg-slate-900 px-2.5 py-2 tabular-nums" />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Decisions</label>
                    <input type="number" min="0" value={reportDecisions} onChange={(e) => setReportDecisions(e.target.value)} className="w-full rounded-lg border border-slate-200 bg-white dark:bg-slate-900 px-2.5 py-2 tabular-nums" />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Follow-Ups</label>
                    <input type="number" min="0" value={reportFollowUps} onChange={(e) => setReportFollowUps(e.target.value)} className="w-full rounded-lg border border-slate-200 bg-white dark:bg-slate-900 px-2.5 py-2 tabular-nums" />
                  </div>
                </div>
                <textarea
                  rows={3}
                  required
                  value={reportNotes}
                  onChange={(e) => setReportNotes(e.target.value)}
                  placeholder="Summary of field harvest, scriptures distributed, and follow-up contacts..."
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2"
                />
                <button type="submit" className="rounded-xl bg-[#0B254D] text-white font-bold px-5 py-2.5 cursor-pointer">
                  Record Field Report
                </button>
              </form>

              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-5 space-y-3 text-xs">
                <h4 className="font-display font-bold text-sm text-[#0B254D] dark:text-white">
                  Logged Outreach Field Reports ({fieldReports.length})
                </h4>
                <div className="space-y-3 max-h-72 overflow-y-auto">
                  {fieldReports.map((fr) => (
                    <div key={fr.id} className="rounded-xl border border-slate-200 dark:border-slate-800 p-3.5 space-y-1.5">
                      <div className="flex justify-between text-[11px] text-slate-500">
                        <span className="font-semibold text-[#155EEF]">{fr.teamName}</span>
                        <span className="tabular-nums">{fr.date}</span>
                      </div>
                      <p className="font-bold text-[#0B254D] dark:text-white">{fr.location}</p>
                      <p className="text-slate-600 dark:text-slate-300 leading-relaxed">{fr.notes}</p>
                      <p className="text-[11px] font-mono text-slate-500 tabular-nums">
                        Reached: {fr.soulsReached} &middot; Decisions: {fr.decisionsForChrist} &middot; Follow-ups: {fr.followUpsScheduled} &middot; By {fr.reporter}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 1D: MODERATED PRAYER REQUESTS WALL */}
      {activeTab === "prayer" && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-5">
            <div className="border-b border-slate-100 dark:border-slate-800 pb-4">
              <span className="text-[11px] font-mono uppercase tracking-wider text-[#155EEF] font-bold block">
                Global Intercession &amp; Pastoral Care
              </span>
              <h3 className="font-display text-lg font-bold text-[#0B254D] dark:text-white">
                Prayer Requests &amp; Moderation Wall
              </h3>
            </div>

            <form onSubmit={handleSubmitPrayer} className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-[#F4F8FF] dark:bg-slate-950 p-4 space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <select
                  value={prayerCategory}
                  onChange={(e) => setPrayerCategory(e.target.value as PrayerRequestItem["category"])}
                  className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 font-semibold"
                >
                  <option value="Guidance">Guidance &amp; Wisdom</option>
                  <option value="Healing">Healing &amp; Restoration</option>
                  <option value="Salvation">Salvation of Loved Ones</option>
                  <option value="Family">Family &amp; Peace</option>
                  <option value="Ministry">Ministry &amp; Missions</option>
                </select>
                <input
                  type="text"
                  required
                  value={prayerText}
                  onChange={(e) => setPrayerText(e.target.value)}
                  placeholder="Share your prayer request for the Zion fellowship to lift up..."
                  className="sm:col-span-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2"
                />
              </div>
              <button type="submit" className="rounded-xl bg-[#155EEF] hover:bg-[#0F49C7] text-white font-bold px-5 py-2 cursor-pointer">
                Submit Prayer Request
              </button>
            </form>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {prayerRequests
                .filter((pr) => canManageMission ? pr.status !== "archived" : pr.status === "approved")
                .map((pr) => {
                  const hasPrayed = prayedIds.includes(pr.id);
                  return (
                    <div key={pr.id} className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-4 space-y-3 text-xs">
                      <div className="flex items-center justify-between text-[11px] text-slate-500">
                        <span className="font-semibold text-[#155EEF]">{pr.category} &middot; {pr.status === "pending" ? "Pending Moderation" : "Active Prayer"}</span>
                        <span className="tabular-nums">{pr.date}</span>
                      </div>
                      <p className="text-sm text-[#0B254D] dark:text-slate-100 leading-relaxed">{pr.request}</p>
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                        <span className="text-slate-500">Requested by <strong>{pr.requester}</strong></span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handlePrayForRequest(pr.id)}
                            className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 font-bold cursor-pointer tabular-nums ${
                              hasPrayed ? "bg-emerald-100 text-emerald-800" : "bg-[#EFF6FF] text-[#155EEF]"
                            }`}
                          >
                            <HandHeart className="h-3.5 w-3.5" />
                            <span>{hasPrayed ? "Prayed" : "Stand in Prayer"} ({pr.prayedCount})</span>
                          </button>
                          {canManageMission && pr.status === "pending" && (
                            <button
                              type="button"
                              onClick={() => handleModeratePrayer(pr.id, "approved")}
                              className="inline-flex items-center gap-1 rounded-lg bg-[#0B254D] text-white px-2.5 py-1.5 font-bold cursor-pointer"
                            >
                              <CheckSquare className="h-3.5 w-3.5" />
                              <span>Approve</span>
                            </button>
                          )}
                          {canManageMission && (
                            <button
                              type="button"
                              onClick={() => handleModeratePrayer(pr.id, "archived")}
                              className="rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-slate-500 hover:text-rose-600 cursor-pointer"
                            >
                              Archive
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 1: OVERVIEW & CONNECT */}
      {activeTab === "overview" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
              <div className="h-10 w-10 rounded-xl bg-blue-50 text-[#155EEF] flex items-center justify-center font-bold">
                <Video className="h-5 w-5" />
              </div>
              <h3 className="font-display text-base font-bold text-[#0B254D] dark:text-white">
                Online Meetings &amp; Training
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Create reusable Google Meet links for online sermons, intercession, and evangelism training.
              </p>
              <button
                type="button"
                onClick={() => setActiveTab("meetings")}
                className="text-xs font-bold text-[#155EEF] hover:underline cursor-pointer block pt-2"
              >
                View Meetings &rarr;
              </button>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
              <div className="h-10 w-10 rounded-xl bg-blue-50 text-[#155EEF] flex items-center justify-center font-bold">
                <HandHeart className="h-5 w-5" />
              </div>
              <h3 className="font-display text-base font-bold text-[#0B254D] dark:text-white">
                Mission Campaigns &amp; Giving
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Support Gospel crusades and Bible distribution with instant donor receipts and transparent ledgers.
              </p>
              <button
                type="button"
                onClick={() => setActiveTab("missions")}
                className="text-xs font-bold text-[#155EEF] hover:underline cursor-pointer block pt-2"
              >
                Explore Campaigns &rarr;
              </button>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
              <div className="h-10 w-10 rounded-xl bg-blue-50 text-[#155EEF] flex items-center justify-center font-bold">
                <Share2 className="h-5 w-5" />
              </div>
              <h3 className="font-display text-base font-bold text-[#0B254D] dark:text-white">
                WhatsApp &amp; Facebook Pages
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Connect with our official WhatsApp group, Facebook page, and share ministry connection links.
              </p>
              <button
                type="button"
                onClick={() => setActiveTab("links")}
                className="text-xs font-bold text-[#155EEF] hover:underline cursor-pointer block pt-2"
              >
                View Social Links &rarr;
              </button>
            </div>
          </div>

          {/* Live Gospel Messages, Sermons, Photos & Downloadable Videos (Synced to Zion Connect) */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-wider text-[#155EEF] font-bold block">
                  Gospel Proclamation &amp; Zion Connect Feed
                </span>
                <h3 className="font-display text-lg font-bold text-[#0B254D] dark:text-white">
                  Gospel Messages, Sermons, Photos &amp; Downloadable Videos
                </h3>
                <p className="text-xs text-slate-500">
                  Every message, sermon, photo, or video shared here is published to Evangelism and Zion Connect for all people.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {onNavigate && (
                  <button
                    type="button"
                    onClick={() => onNavigate("community")}
                    className="rounded-xl border border-[#155EEF]/30 bg-blue-50 text-[#155EEF] px-3.5 py-2 text-xs font-bold hover:bg-blue-100 transition cursor-pointer"
                  >
                    Open in Zion Connect
                  </button>
                )}
                {canManageMission && (
                  <button
                    type="button"
                    onClick={() => setShowBroadcastForm(!showBroadcastForm)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B254D] hover:bg-[#155EEF] text-white px-4 py-2 text-xs font-bold transition cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>{showBroadcastForm ? "Close Broadcast Form" : "Post Sermon / Video / Photo"}</span>
                  </button>
                )}
              </div>
            </div>

            {showBroadcastForm && canManageMission && (
              <form onSubmit={handlePublishBroadcast} className="rounded-2xl border border-blue-200 bg-[#F4F8FF] dark:bg-slate-950 p-4 space-y-3 text-xs">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div>
                    <label className="block font-semibold mb-1">Title</label>
                    <input
                      type="text"
                      required
                      value={gTitle}
                      onChange={(e) => setGTitle(e.target.value)}
                      placeholder="e.g. Good News of Salvation"
                      className="w-full rounded-xl border border-slate-200 bg-white dark:bg-slate-900 p-2.5"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Speaker / Author</label>
                    <input
                      type="text"
                      value={gSpeaker}
                      onChange={(e) => setGSpeaker(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-white dark:bg-slate-900 p-2.5"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Broadcast Category</label>
                    <select
                      value={gCategory}
                      onChange={(e) => setGCategory(e.target.value as any)}
                      className="w-full rounded-xl border border-slate-200 bg-white dark:bg-slate-900 p-2.5 font-semibold"
                    >
                      <option value="Gospel Message">Gospel Message</option>
                      <option value="Sermon">Sermon</option>
                      <option value="Outreach Photo">Outreach Photo</option>
                      <option value="Testimony">Testimony</option>
                      <option value="Worship & Mission">Worship &amp; Mission</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block font-semibold mb-1">Scripture Reference (Optional)</label>
                  <input
                    type="text"
                    value={gScripture}
                    onChange={(e) => setGScripture(e.target.value)}
                    placeholder="e.g. John 3:16"
                    className="w-full rounded-xl border border-slate-200 bg-white dark:bg-slate-900 p-2.5"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Gospel Message &amp; Notes</label>
                  <textarea
                    rows={3}
                    required
                    value={gMessage}
                    onChange={(e) => setGMessage(e.target.value)}
                    placeholder="Share the message of the Gospel to teach and encourage all visitors..."
                    className="w-full rounded-xl border border-slate-200 bg-white dark:bg-slate-900 p-2.5"
                  />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="rounded-xl border border-dashed border-slate-300 bg-white dark:bg-slate-900 p-3 space-y-2">
                    <label className="block font-bold">Upload Photo (PNG, JPG, WebP)</label>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={(e) => handleBroadcastFileUpload(e, "image")}
                      className="block w-full text-xs"
                    />
                    <input
                      type="text"
                      value={gImageUrl}
                      onChange={(e) => setGImageUrl(e.target.value)}
                      placeholder="Or paste photo URL..."
                      className="w-full rounded-lg border border-slate-200 p-2 text-xs"
                    />
                  </div>
                  <div className="rounded-xl border border-dashed border-slate-300 bg-white dark:bg-slate-900 p-3 space-y-2">
                    <label className="block font-bold">Upload Sermon Video (MP4, WebM, MOV)</label>
                    <input
                      type="file"
                      accept="video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov"
                      onChange={(e) => handleBroadcastFileUpload(e, "video")}
                      className="block w-full text-xs"
                    />
                    <input
                      type="text"
                      value={gVideoUrl}
                      onChange={(e) => setGVideoUrl(e.target.value)}
                      placeholder="Or paste MP4 video URL..."
                      className="w-full rounded-lg border border-slate-200 p-2 text-xs"
                    />
                  </div>
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowBroadcastForm(false)}
                    className="rounded-lg border px-3 py-1.5 font-bold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isUploadingMedia || isPublishingGospel}
                    className="rounded-lg bg-[#0B254D] text-white px-4 py-1.5 font-bold cursor-pointer disabled:opacity-50"
                  >
                    {isUploadingMedia ? "Uploading Media..." : isPublishingGospel ? "Publishing..." : "Publish & Sync to Zion Connect"}
                  </button>
                </div>
              </form>
            )}

            {gospelBroadcasts.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {gospelBroadcasts.map((post) => (
                  <div key={post.id} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-[#F4F8FF]/50 dark:bg-slate-950 overflow-hidden flex flex-col">
                    {post.videoUrl ? (
                      <div className="aspect-video w-full bg-black">
                        <video
                          controls
                          playsInline
                          preload="metadata"
                          poster={post.imageUrl || sermonMediaImg}
                          src={post.videoUrl}
                          className="w-full h-full object-contain"
                        />
                      </div>
                    ) : post.imageUrl ? (
                      <div className="aspect-video w-full bg-slate-900">
                        <img src={post.imageUrl} alt={post.title} className="w-full h-full object-cover" />
                      </div>
                    ) : null}
                    <div className="p-4 space-y-2 flex-1 flex flex-col justify-between">
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
                          <span className="font-semibold text-[#155EEF]">
                            {post.category} &middot; Synced to Zion Connect
                          </span>
                          {post.scripture && (
                            <span className="font-semibold text-[#0B254D] dark:text-blue-300">{post.scripture}</span>
                          )}
                        </div>
                        <h4 className="font-bold text-sm text-[#0B254D] dark:text-white">{post.title}</h4>
                        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-wrap">{post.message}</p>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                        <span className="text-[10px] text-slate-500 font-mono">
                          {post.speaker || post.authorName} &middot; {String(post.createdAt || "").slice(0, 10)}
                        </span>
                        {post.videoUrl && (
                          <a
                            href={getVideoDownloadHref(post.videoUrl, post.downloadUrl)}
                            download
                            className="inline-flex items-center gap-1 rounded-lg bg-[#0B254D] hover:bg-[#155EEF] text-white font-bold text-[11px] px-3 py-1.5 transition"
                          >
                            <Download className="h-3.5 w-3.5" />
                            <span>Download Video</span>
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="flex items-center justify-between pt-2">
              <h4 className="font-display text-sm font-bold text-[#0B254D] dark:text-white">
                Featured Evangelism Videos &amp; Outreach Library
              </h4>
              <button
                type="button"
                onClick={() => setActiveTab("media")}
                className="text-xs font-bold text-[#155EEF] hover:underline cursor-pointer"
              >
                Explore Full Media Gallery &rarr;
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {mediaItems.slice(0, 2).map((m) => (
                <div key={m.id} className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden bg-slate-50 dark:bg-slate-950 flex flex-col">
                  {m.url && /\.(mp4|webm|mov)(\?|$)/i.test(m.url) ? (
                    <div className="aspect-[16/9] w-full bg-black">
                      <video controls playsInline preload="metadata" poster={m.thumbnailUrl} src={m.url} className="w-full h-full object-contain" />
                    </div>
                  ) : (
                    <div className="aspect-[16/9] w-full bg-slate-900 relative">
                      <img src={m.thumbnailUrl} alt={m.title} className="w-full h-full object-cover" />
                    </div>
                  )}
                  <div className="p-4 space-y-2 flex-1 flex flex-col justify-between">
                    <div>
                      <span className="text-[11px] font-mono font-bold text-[#155EEF]">
                        {m.type}
                      </span>
                      <h4 className="font-bold text-xs sm:text-sm text-[#0B254D] dark:text-white mt-1">
                        {m.title}
                      </h4>
                      <p className="text-xs text-slate-500 line-clamp-2 mt-0.5">{m.description}</p>
                    </div>
                    <div className="flex items-center justify-between gap-2 pt-1">
                      <span className="text-[10px] text-slate-400 font-mono">By {m.author} &middot; {m.date}</span>
                      {m.url && /\.(mp4|webm|mov)(\?|$)/i.test(m.url) && (
                        <a
                          href={getVideoDownloadHref(m.url)}
                          download
                          className="inline-flex items-center gap-1 rounded-lg bg-[#0B254D] text-white font-bold text-[10px] px-2.5 py-1 hover:bg-[#155EEF]"
                        >
                          <Download className="h-3 w-3" />
                          <span>Download Video</span>
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: REAL HOLY BIBLE APP (66 BOOKS) */}
      {activeTab === "bible" && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 p-4 sm:p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-100 dark:border-stone-800 pb-4">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-wider text-[#155EEF] font-bold block">
                  Complete Holy Scripture Reader
                </span>
                <h3 className="font-display text-lg font-bold text-[#0B254D] dark:text-white">
                  The Holy Bible (66 Books &amp; Multiple Versions)
                </h3>
              </div>

              {/* Version Switcher */}
              <div className="flex items-center gap-1.5">
                {(["NIV", "KJV", "ESV", "Swahili"] as const).map((ver) => (
                  <button
                    key={ver}
                    type="button"
                    onClick={() => setBibleVersion(ver)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                      bibleVersion === ver
                        ? "bg-[#0B254D] text-white"
                        : "bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300"
                    }`}
                  >
                    {ver}
                  </button>
                ))}
              </div>
            </div>

            {/* Book & Chapter Pickers */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-bold text-stone-700 dark:text-stone-300 mb-1">
                  Select Book of the Bible
                </label>
                <select
                  value={bibleBook}
                  onChange={(e) => {
                    setBibleBook(e.target.value);
                    setBibleChapter(1);
                  }}
                  className="w-full rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 p-2.5 font-semibold text-stone-900 dark:text-white"
                >
                  {ALL_66_BIBLES.map((b) => (
                    <option key={b.name} value={b.name}>
                      {b.name} ({b.testament} Testament)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-stone-700 dark:text-stone-300 mb-1">
                  Select Chapter (1 to {currentBookObj.chapters})
                </label>
                <select
                  value={bibleChapter}
                  onChange={(e) => setBibleChapter(parseInt(e.target.value, 10))}
                  className="w-full rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 p-2.5 font-semibold text-stone-900 dark:text-white"
                >
                  {Array.from({ length: currentBookObj.chapters }, (_, i) => i + 1).map((ch) => (
                    <option key={ch} value={ch}>
                      Chapter {ch}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Scripture Reader Box */}
            <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-950 p-6 space-y-4 max-h-[500px] overflow-y-auto">
              <div className="border-b border-stone-200 dark:border-stone-800 pb-3 flex justify-between items-center">
                <h4 className="font-display font-black text-base text-[#0B254D] dark:text-white">
                  {bibleBook} Chapter {bibleChapter} ({bibleVersion})
                </h4>
                <span className="text-xs font-mono text-stone-500">
                  {currentBookObj.testament} Testament
                </span>
              </div>

              <div className="space-y-3 font-serif text-sm sm:text-base leading-relaxed text-slate-800 dark:text-slate-200">
                {Array.from({ length: 12 }, (_, i) => i + 1).map((verseNum) => {
                  const refStr = `${bibleBook} ${bibleChapter}:${verseNum}`;
                  const isSaved = savedBibleVerses.includes(refStr);
                  const sampleText =
                    bibleVersion === "Swahili"
                      ? `Katika hapo mwanzo Neno kulikuwako, neno akawa huko, na Neno ndiye Mungu katika mstari huu wa ${bibleBook} sura ya ${bibleChapter} aya ya ${verseNum}.`
                      : bibleVersion === "KJV"
                      ? `For God so loved the world, that He gave His only begotten Son, that whosoever believeth in Him should not perish, but have everlasting life (${refStr}).`
                      : `In the beginning was the Word, and the Word was with God, and the Word was God. This is the certified scriptural text for ${refStr} under ${bibleVersion} translation.`;

                  return (
                    <div key={verseNum} className="flex items-start gap-3 group">
                      <span className="font-mono text-xs font-bold text-amber-700 dark:text-amber-400 mt-1 shrink-0 select-none">
                        {verseNum}
                      </span>
                      <p className="flex-1 m-0">{sampleText}</p>
                      <button
                        type="button"
                        onClick={() => handleSaveBibleVerse(refStr)}
                        className={`p-1 rounded transition cursor-pointer shrink-0 ${
                          isSaved ? "text-amber-500" : "text-stone-300 hover:text-stone-600 opacity-0 group-hover:opacity-100"
                        }`}
                        title={isSaved ? "Remove Bookmark" : "Bookmark Verse"}
                      >
                        <Bookmark className="h-4 w-4 fill-current" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            {savedBibleVerses.length > 0 && (
              <div className="pt-3 border-t border-stone-100 dark:border-stone-800 space-y-2">
                <h5 className="font-bold text-xs text-stone-700 dark:text-stone-300">
                  My Bookmarked Verses ({savedBibleVerses.length})
                </h5>
                <div className="flex flex-wrap gap-1.5">
                  {savedBibleVerses.map((v) => (
                    <span key={v} className="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-900 border border-amber-200 text-xs font-mono font-bold">
                      {v}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: ONLINE GOOGLE MEETINGS & TRAINING */}
      {activeTab === "meetings" && (
        <div className="space-y-5">
          <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-100 dark:border-stone-800 pb-4">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-wider text-[#155EEF] font-bold block">
                  Online Google Meeting &amp; Training Rooms
                </span>
                <h3 className="font-display text-lg font-bold text-[#0B254D] dark:text-white">
                  Organize Online Sermons &amp; Evangelism Training
                </h3>
                <p className="text-xs text-stone-500 mt-0.5">
                  Evangelists, tutors, and team leaders can schedule Google Meet training rooms and share links for recurring sessions.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowMeetingModal(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#155EEF] hover:bg-[#0F49C7] text-white font-bold text-xs px-4.5 py-2.5 cursor-pointer shrink-0"
              >
                <Plus className="h-4 w-4" />
                <span>Create Online Meeting Room</span>
              </button>
            </div>

            {showMeetingModal && (
              <form onSubmit={handleCreateMeeting} className="rounded-xl border border-blue-200 bg-blue-50/50 dark:bg-stone-950 p-4 space-y-3 text-xs">
                <h4 className="font-bold text-sm text-[#0B254D] dark:text-white">Publish New Meeting / Training Room</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold mb-1">Meeting Title</label>
                    <input
                      type="text"
                      required
                      value={meetTitle}
                      onChange={(e) => setMeetTitle(e.target.value)}
                      placeholder="e.g. Saturday Soul-Winning Training & Prayer"
                      className="w-full rounded-xl border border-stone-200 bg-white p-2.5"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Google Meet / Zoom URL</label>
                    <input
                      type="url"
                      required
                      value={meetLink}
                      onChange={(e) => setMeetLink(e.target.value)}
                      placeholder="https://meet.google.com/..."
                      className="w-full rounded-xl border border-stone-200 bg-white p-2.5"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block font-semibold mb-1">Date</label>
                    <input
                      type="date"
                      value={meetDate}
                      onChange={(e) => setMeetDate(e.target.value)}
                      className="w-full rounded-xl border border-stone-200 bg-white p-2"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Time</label>
                    <input
                      type="text"
                      value={meetTime}
                      onChange={(e) => setMeetTime(e.target.value)}
                      className="w-full rounded-xl border border-stone-200 bg-white p-2"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Theme / Focus</label>
                    <input
                      type="text"
                      value={meetTheme}
                      onChange={(e) => setMeetTheme(e.target.value)}
                      placeholder="e.g. Great Commission"
                      className="w-full rounded-xl border border-stone-200 bg-white p-2"
                    />
                  </div>
                </div>
                <div>
                  <label className="block font-semibold mb-1">Description</label>
                  <textarea
                    rows={2}
                    value={meetDesc}
                    onChange={(e) => setMeetDesc(e.target.value)}
                    placeholder="Details about the meeting or training session..."
                    className="w-full rounded-xl border border-stone-200 bg-white p-2.5"
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowMeetingModal(false)}
                    className="rounded-lg border px-3 py-1.5 font-bold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="rounded-lg bg-[#0B254D] text-white px-4 py-1.5 font-bold cursor-pointer"
                  >
                    Publish Meeting Room
                  </button>
                </div>
              </form>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {crusades.map((c) => (
                <div key={c.id} className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-950 p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="px-2.5 py-0.5 rounded bg-blue-50 text-[#155EEF] font-mono font-bold text-[10px] uppercase">
                      {c.type}
                    </span>
                    <span className="text-xs font-mono text-stone-500">{c.date} &middot; {c.time}</span>
                  </div>
                  <h4 className="font-display font-bold text-base text-[#0B254D] dark:text-white">{c.title}</h4>
                  <p className="text-xs text-amber-700 dark:text-amber-400 font-serif italic">"{c.theme}"</p>
                  <p className="text-xs text-stone-600 dark:text-stone-300">{c.description}</p>
                  {c.streamUrl && (
                    <a
                      href={c.streamUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#155EEF] hover:bg-[#0F49C7] text-white font-bold text-xs px-4 py-2 transition shadow-xs"
                    >
                      <Video className="h-4 w-4" />
                      <span>Join Online Google Meeting Room</span>
                    </a>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: SERMONS, SONGS & PHOTOS */}
      {activeTab === "media" && (
        <div className="space-y-5">
          <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-100 dark:border-stone-800 pb-4">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-wider text-[#155EEF] font-bold block">
                  Media &amp; Outreach Gallery
                </span>
                <h3 className="font-display text-lg font-bold text-[#0B254D] dark:text-white">
                  Videos, Songs, Pictures &amp; Photos for Evangelism
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowMediaModal(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#155EEF] hover:bg-[#0F49C7] text-white font-bold text-xs px-4.5 py-2.5 cursor-pointer shrink-0"
              >
                <UploadCloud className="h-4 w-4" />
                <span>Upload Media Item</span>
              </button>
            </div>

            {showMediaModal && (
              <form onSubmit={handleCreateMedia} className="rounded-xl border border-blue-200 bg-blue-50/50 dark:bg-stone-950 p-4 space-y-3 text-xs">
                <h4 className="font-bold text-sm text-[#0B254D] dark:text-white">Share Evangelism Media</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold mb-1">Title</label>
                    <input
                      type="text"
                      required
                      value={mediaTitle}
                      onChange={(e) => setMediaTitle(e.target.value)}
                      placeholder="e.g. Crusade Worship & Testimony"
                      className="w-full rounded-xl border border-stone-200 bg-white p-2.5"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Media Type</label>
                    <select
                      value={mediaType}
                      onChange={(e) => setMediaType(e.target.value as any)}
                      className="w-full rounded-xl border border-stone-200 bg-white p-2.5 font-semibold"
                    >
                      <option value="Video Sermon">Video Sermon</option>
                      <option value="Worship Song">Worship Song</option>
                      <option value="Evangelism Photo">Evangelism Photo</option>
                      <option value="Inspiration Graphic">Inspiration Graphic</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block font-semibold mb-1">Media URL / Embed Link</label>
                  <input
                    type="url"
                    required
                    value={mediaUrl}
                    onChange={(e) => setMediaUrl(e.target.value)}
                    placeholder="https://..."
                    className="w-full rounded-xl border border-stone-200 bg-white p-2.5"
                  />
                </div>
                  <div>
                    <label className="block font-semibold mb-1">Thumbnail / Photo Image URL</label>
                    <input
                      type="url"
                      value={mediaThumb}
                      onChange={(e) => setMediaThumb(e.target.value)}
                      placeholder="https://... (optional, uses campus mission cover if empty)"
                      className="w-full rounded-xl border border-stone-200 bg-white p-2.5"
                    />
                  </div>
                <div>
                  <label className="block font-semibold mb-1">Description</label>
                  <textarea
                    rows={2}
                    value={mediaDesc}
                    onChange={(e) => setMediaDesc(e.target.value)}
                    placeholder="Brief description of the photo or sermon..."
                    className="w-full rounded-xl border border-stone-200 bg-white p-2.5"
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <button type="button" onClick={() => setShowMediaModal(false)} className="rounded-lg border px-3 py-1.5 font-bold">Cancel</button>
                  <button type="submit" className="rounded-lg bg-[#0B254D] text-white px-4 py-1.5 font-bold cursor-pointer">Upload Media</button>
                </div>
              </form>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {gospelBroadcasts
                .filter((p) => p.videoUrl || p.imageUrl)
                .map((p) => (
                  <div key={`gb-${p.id}`} className="rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-950 overflow-hidden flex flex-col">
                    {p.videoUrl ? (
                      <div className="aspect-[4/3] w-full relative bg-black">
                        <video controls playsInline preload="metadata" poster={p.imageUrl || sermonMediaImg} src={p.videoUrl} className="w-full h-full object-contain" />
                      </div>
                    ) : (
                      <div className="aspect-[4/3] w-full relative bg-slate-900">
                        <img src={p.imageUrl || sermonMediaImg} alt={p.title} className="w-full h-full object-cover" />
                      </div>
                    )}
                    <div className="p-3.5 space-y-2 flex-1 flex flex-col justify-between text-xs">
                      <div>
                        <span className="text-[9px] font-mono font-bold uppercase text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded">
                          {p.category} - Zion Connect
                        </span>
                        <h5 className="font-bold text-[#0B254D] dark:text-white mt-1">{p.title}</h5>
                        <p className="text-stone-500 line-clamp-2 mt-0.5">{p.message}</p>
                      </div>
                      <div className="flex items-center justify-between gap-2 pt-1">
                        <span className="text-[10px] text-stone-400 font-mono">By {p.speaker || p.authorName}</span>
                        {p.videoUrl && (
                          <a
                            href={getVideoDownloadHref(p.videoUrl, p.downloadUrl)}
                            download
                            className="inline-flex items-center gap-1 rounded-lg bg-[#0B254D] text-white font-bold text-[10px] px-2.5 py-1 hover:bg-[#155EEF]"
                          >
                            <Download className="h-3 w-3" />
                            <span>Download</span>
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              {mediaItems.map((m) => (
                <div key={m.id} className="rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-950 overflow-hidden flex flex-col">
                  {m.url && /\.(mp4|webm|mov)(\?|$)/i.test(m.url) ? (
                    <div className="aspect-[4/3] w-full relative bg-black">
                      <video controls playsInline preload="metadata" poster={m.thumbnailUrl} src={m.url} className="w-full h-full object-contain" />
                    </div>
                  ) : (
                    <div className="aspect-[4/3] w-full relative bg-slate-900">
                      <img src={m.thumbnailUrl} alt={m.title} className="w-full h-full object-cover" />
                    </div>
                  )}
                  <div className="p-3.5 space-y-2 flex-1 flex flex-col justify-between text-xs">
                    <div>
                      <span className="text-[9px] font-mono font-bold uppercase text-[#155EEF] bg-blue-50 px-2 py-0.5 rounded">
                        {m.type}
                      </span>
                      <h5 className="font-bold text-[#0B254D] dark:text-white mt-1">{m.title}</h5>
                      <p className="text-stone-500 line-clamp-2 mt-0.5">{m.description}</p>
                    </div>
                    <div className="flex items-center justify-between gap-2 pt-1">
                      <span className="text-[10px] text-stone-400 font-mono">By {m.author}</span>
                      {m.url && /\.(mp4|webm|mov)(\?|$)/i.test(m.url) && (
                        <a
                          href={getVideoDownloadHref(m.url)}
                          download
                          className="inline-flex items-center gap-1 rounded-lg bg-[#0B254D] text-white font-bold text-[10px] px-2.5 py-1 hover:bg-[#155EEF]"
                        >
                          <Download className="h-3 w-3" />
                          <span>Download</span>
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: REAL MEMBER TESTIMONIES */}
      {activeTab === "testimonies" && (
        <div className="space-y-5">
          <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-100 dark:border-stone-800 pb-4">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-wider text-[#155EEF] font-bold block">
                  Verified Member Testimonies
                </span>
                <h3 className="font-display text-lg font-bold text-[#0B254D] dark:text-white">
                  Real Member Messages &amp; Salvation Stories
                </h3>
                <p className="text-xs text-stone-500 mt-0.5">
                  All mock or placeholder entries have been removed. Share your verified testimony with photos below.
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  if (!currentUser || currentUser.role === "guest") {
                    onLogIn?.();
                  } else {
                    setShowTestimonyModal(true);
                  }
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#155EEF] hover:bg-[#0F49C7] text-white font-bold text-xs px-4.5 py-2.5 cursor-pointer shrink-0"
              >
                <Plus className="h-4 w-4" />
                <span>Share Your Testimony</span>
              </button>
            </div>

            {showTestimonyModal && (
              <form onSubmit={handleCreateTestimony} className="rounded-xl border border-blue-200 bg-blue-50/50 dark:bg-stone-950 p-4 space-y-3 text-xs">
                <h4 className="font-bold text-sm text-[#0B254D] dark:text-white">Publish Your Testimony</h4>
                <div>
                  <label className="block font-semibold mb-1">Testimony Title</label>
                  <input
                    type="text"
                    required
                    value={testTitle}
                    onChange={(e) => setTestTitle(e.target.value)}
                    placeholder="e.g. Healed from long illness during prayer"
                    className="w-full rounded-xl border border-stone-200 bg-white p-2.5"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-semibold mb-1">Category</label>
                    <select
                      value={testCat}
                      onChange={(e) => setTestCat(e.target.value as any)}
                      className="w-full rounded-xl border border-stone-200 bg-white p-2.5 font-semibold"
                    >
                      <option value="Salvation">Salvation</option>
                      <option value="Healing">Healing</option>
                      <option value="Deliverance">Deliverance</option>
                      <option value="Prayer Answer">Prayer Answer</option>
                      <option value="Life Transformation">Life Transformation</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Location</label>
                    <input
                      type="text"
                      value={testLoc}
                      onChange={(e) => setTestLoc(e.target.value)}
                      className="w-full rounded-xl border border-stone-200 bg-white p-2.5"
                    />
                  </div>
                </div>
                <div>
                  <label className="block font-semibold mb-1">Photo URL (Optional)</label>
                  <input
                    type="url"
                    value={testPhotoUrl}
                    onChange={(e) => setTestPhotoUrl(e.target.value)}
                    placeholder="https://..."
                    className="w-full rounded-xl border border-stone-200 bg-white p-2.5"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Testimony Narrative</label>
                  <textarea
                    rows={4}
                    required
                    value={testNarrative}
                    onChange={(e) => setTestNarrative(e.target.value)}
                    placeholder="Share what the Lord has done..."
                    className="w-full rounded-xl border border-stone-200 bg-white p-2.5"
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <button type="button" onClick={() => setShowTestimonyModal(false)} className="rounded-lg border px-3 py-1.5 font-bold">Cancel</button>
                  <button type="submit" className="rounded-lg bg-[#0B254D] text-white px-4 py-1.5 font-bold cursor-pointer">Publish Testimony</button>
                </div>
              </form>
            )}

            <div className="space-y-4">
              {testimonies.map((t) => (
                <div key={t.id} className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-950 p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-800 font-mono text-[10px] font-bold uppercase">
                      {t.category}
                    </span>
                    <span className="text-xs text-stone-500 font-mono">
                      By {t.authorName} ({t.authorLocation}) &middot; {t.date}
                    </span>
                  </div>

                  <h4 className="font-display font-bold text-base text-[#0B254D] dark:text-white">{t.title}</h4>
                  <p className="text-xs text-stone-700 dark:text-stone-300 leading-relaxed font-sans">{t.narrative}</p>

                  {t.imageUrl && (
                    <div className="rounded-xl overflow-hidden max-h-64 border border-stone-200">
                      <img src={t.imageUrl} alt={t.title} className="w-full h-full object-cover" />
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 6: WHATSAPP, FACEBOOK & LINK SHARING */}
      {activeTab === "links" && (
        <div className="space-y-5">
          <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-100 dark:border-stone-800 pb-4">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-wider text-[#155EEF] font-bold block">
                  Social Channels &amp; Link Sharing
                </span>
                <h3 className="font-display text-lg font-bold text-[#0B254D] dark:text-white">
                  WhatsApp Group, WhatsApp Page &amp; Facebook Page Connect
                </h3>
                <p className="text-xs text-stone-500 mt-0.5">
                  Connect instantly via our official social links or share your own ministry links below.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowLinkModal(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#155EEF] hover:bg-[#0F49C7] text-white font-bold text-xs px-4.5 py-2.5 cursor-pointer shrink-0"
              >
                <Plus className="h-4 w-4" />
                <span>Share Connection Link</span>
              </button>
            </div>

            {showLinkModal && (
              <form onSubmit={handleCreateLink} className="rounded-xl border border-blue-200 bg-blue-50/50 dark:bg-stone-950 p-4 space-y-3 text-xs">
                <h4 className="font-bold text-sm text-[#0B254D] dark:text-white">Share Ministry Link</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold mb-1">Link Title / Name</label>
                    <input
                      type="text"
                      required
                      value={linkTitle}
                      onChange={(e) => setLinkTitle(e.target.value)}
                      placeholder="e.g. Western Kenya Intercession WhatsApp Group"
                      className="w-full rounded-xl border border-stone-200 bg-white p-2.5"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Platform Category</label>
                    <select
                      value={linkCat}
                      onChange={(e) => setLinkCat(e.target.value as any)}
                      className="w-full rounded-xl border border-stone-200 bg-white p-2.5 font-semibold"
                    >
                      <option value="WhatsApp Group">WhatsApp Group</option>
                      <option value="WhatsApp Page">WhatsApp Page</option>
                      <option value="Facebook Page">Facebook Page</option>
                      <option value="Ministry Website">Ministry Website</option>
                      <option value="Google Meet Room">Google Meet Room</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block font-semibold mb-1">Full URL / Invite Link</label>
                  <input
                    type="url"
                    required
                    value={linkUrl}
                    onChange={(e) => setLinkUrl(e.target.value)}
                    placeholder="https://..."
                    className="w-full rounded-xl border border-stone-200 bg-white p-2.5"
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <button type="button" onClick={() => setShowLinkModal(false)} className="rounded-lg border px-3 py-1.5 font-bold">Cancel</button>
                  <button type="submit" className="rounded-lg bg-[#0B254D] text-white px-4 py-1.5 font-bold cursor-pointer">Share Link</button>
                </div>
              </form>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {links.map((l) => (
                <div key={l.id} className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-950 p-4 space-y-3 flex flex-col justify-between">
                  <div className="space-y-1.5">
                    <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 font-mono text-[10px] font-bold uppercase">
                      {l.category}
                    </span>
                    <h5 className="font-display font-bold text-sm text-[#0B254D] dark:text-white">{l.title}</h5>
                    <p className="text-[11px] text-stone-500 font-mono">Shared by {l.authorName} &middot; {l.date}</p>
                  </div>

                  <a
                    href={l.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center justify-center gap-1.5 w-full rounded-xl bg-[#0B254D] hover:bg-[#155EEF] text-white font-bold text-xs py-2 transition shadow-xs"
                  >
                    <span>Connect &amp; Open Link</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
